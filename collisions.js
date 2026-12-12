import { Box3, Matrix4, Vector3, Line3, Sphere } from 'three'
import { MeshBVH, ExtendedTriangle } from 'three-mesh-bvh'

// Time of first contact along a bolt path. Infinity means the sphere is
// outside the path or behind its origin. Compare against the scenery sweep.
export function contactTime(from, velocity, center, radius) {
  const x = center.x - from.x,
    y = center.y - from.y,
    z = center.z - from.z
  const outside = x * x + y * y + z * z - radius * radius
  if (outside <= 0) return 0
  const projection = x * velocity.x + y * velocity.y + z * velocity.z
  if (projection <= 0) return Infinity
  const discriminant = projection * projection - velocity.lengthSq() * outside
  return discriminant < 0
    ? Infinity
    : outside / (projection + Math.sqrt(discriminant))
}

// Sweep the Skiff's shield envelope against the rendered triangles. Keep the
// original asteroid instances: the renderer compacts its visible list each frame.
const radius = 2.85
export function solidWorld(rocks) {
  const trees = new WeakMap(),
    fields = new WeakMap()
  const instance = new Matrix4()
  function solid(mesh, local, rock = false) {
    const geometry = mesh.geometry
    if (!trees.has(geometry))
      trees.set(geometry, new MeshBVH(geometry, { indirect: true }))
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    return {
      mesh,
      local,
      rock,
      world: new Matrix4(),
      prev: new Matrix4(),
      inverse: new Matrix4(),
      bounds: new Sphere(),
      fresh: true,
    }
  }
  function transform(s) {
    if (!s.fresh) s.prev.copy(s.inverse)
    s.world.copy(s.mesh.matrixWorld)
    if (s.local) s.world.multiply(s.local)
    s.inverse.copy(s.world).invert()
    if (s.fresh) s.prev.copy(s.inverse)
    s.fresh = false
    s.bounds.copy(s.mesh.geometry.boundingSphere).applyMatrix4(s.world)
  }
  let objects = []
  function collect(map) {
    let parts = fields.get(map)
    if (!parts) {
      parts = []
      map.traverse((m) => {
        if (!m.isMesh || m.userData.nonSolid) return
        if (m.isInstancedMesh) {
          for (let i = 0; i < m.count; i++) {
            m.getMatrixAt(i, instance)
            parts.push(solid(m, instance.clone()))
          }
        } else parts.push(solid(m))
      })
      fields.set(map, parts)
    }
    return parts
  }
  let gates = []
  function select(map, gate) {
    objects = [...collect(map)]
    gates = gate ? collect(gate) : []
    objects.push(...gates)
    map.updateWorldMatrix(true, true)
    for (const part of objects) if (!gates.includes(part)) transform(part)
    for (const part of gates) part.fresh = true
    for (const { batch, transforms } of rocks) {
      batch.updateMatrixWorld(true)
      for (const { matrix, bounds } of transforms) {
        if (bounds.radius < 0.1) continue
        const s = solid(batch, matrix, true)
        transform(s)
        objects.push(s)
      }
    }
  }
  const start = new Vector3(),
    end = new Vector3(),
    localStart = new Vector3(),
    localEnd = new Vector3()
  const segment = new Line3(),
    tri = new ExtendedTriangle(),
    box = new Box3()
  const closest = new Vector3(),
    center = new Vector3(),
    normal = new Vector3(),
    hit = new Vector3()
  let probing = false,
    obstacle,
    fraction,
    clearance,
    source
  const query = {
    intersectsBounds: (bounds) => box.intersectsBox(bounds),
    intersectsTriangle: (face) => {
      tri.copy(face)
      for (const point of [tri.a, tri.b, tri.c])
        point.applyMatrix4(obstacle.world)
      tri.needsUpdate = true
      segment.end.copy(end)
      if (tri.closestPointToSegment(segment) > clearance) return false
      if (segment.start.distanceToSquared(end) < 1e-12) {
        if (probing) {
          fraction = 0
          hit.copy(end)
          return true
        }
        return false
      }
      // Resolve the first contact, including faces crossed entirely in one tick.
      let low = 0,
        high = 1
      for (let i = 0; i < 13; i++) {
        const mid = (low + high) * 0.5
        segment.end.lerpVectors(segment.start, end, mid)
        if (tri.closestPointToSegment(segment) <= clearance) high = mid
        else low = mid
      }
      if (high >= fraction) return false
      center.lerpVectors(segment.start, end, low)
      tri.closestPointToPoint(center, closest)
      normal.subVectors(center, closest).normalize()
      if (normal.lengthSq() < 0.5) return false
      // An initial overlap with the back face must not push a departing
      // object farther inside the closed mesh.
      if (low === 0 && tri.plane.distanceToPoint(center) < -0.001) return false
      if (
        low === 0 &&
        normal.dot(segment.end.subVectors(end, segment.start)) >= 0
      )
        return false
      fraction = high
      result.fraction = high
      hit.copy(closest).addScaledVector(normal, clearance + 0.035)
      result.normal.copy(normal)
      result.rock = obstacle.rock
      result.surface = normal.dot(segment.start) - normal.dot(source)
      result.speed = Math.max(
        0,
        -normal.dot(segment.end.subVectors(end, segment.start)),
      )
      return false
    },
  }
  const result = { normal: new Vector3(), rock: false, speed: 0 }
  function sweep(from, to, r, moving) {
    source = from
    clearance = r
    fraction = 2
    end.copy(to)
    const reach = from.distanceTo(to) + r + (moving ? 4 : 0)
    for (const s of objects) {
      if (s.fresh) continue
      if (
        s.bounds.center.distanceToSquared(from) >
        (s.bounds.radius + reach) ** 2
      )
        continue
      obstacle = s
      localStart.copy(from).applyMatrix4(moving && !s.rock ? s.prev : s.inverse)
      localEnd.copy(to).applyMatrix4(s.inverse)
      box
        .makeEmpty()
        .expandByPoint(localStart)
        .expandByPoint(localEnd)
        .expandByScalar(r * s.inverse.getMaxScaleOnAxis())
      const geo = s.mesh.geometry
      if (!geo.boundingBox) geo.computeBoundingBox()
      if (!box.intersectsBox(geo.boundingBox)) continue
      segment.start.copy(localStart).applyMatrix4(s.world)

      trees.get(geo).shapecast(query)
    }
    if (fraction > 1) return null
    to.copy(hit)
    return result
  }
  const slide = new Vector3(),
    ahead = new Vector3()
  const sight = new Vector3(),
    side = new Vector3(),
    vertical = new Vector3(),
    option = new Vector3()
  const playerHit = { normal: new Vector3() }
  return {
    select,
    slide(from, to, r) {
      slide.subVectors(to, from)
      const contact = sweep(from, to, r, true)
      if (!contact) return false
      slide
        .multiplyScalar(1 - fraction)
        .projectOnPlane(contact.normal)
        .add(to)
      sweep(to, slide, r, false)
      to.copy(slide)
      return true
    },
    block(from, to, r = 0.12) {
      return sweep(from, to, r, true)
    },
    clear(from, to, r) {
      ahead.copy(to)
      probing = true
      const free = !sweep(from, ahead, r, false)
      probing = false
      return free
    },
    // Search for a reachable firing lane around cover. The caller holds
    // the waypoint between checks to avoid oscillating near a corner.
    flank(from, target, r, waypoint) {
      sight.subVectors(target, from).normalize()
      side.set(-sight.z, 0, sight.x)
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0)
      side.normalize()
      vertical.crossVectors(sight, side)
      for (const reach of [36, 78, 144, 240]) {
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4
          option
            .copy(from)
            .addScaledVector(side, reach * Math.cos(angle))
            .addScaledVector(vertical, reach * Math.sin(angle))
          if (this.clear(from, option, r) && this.clear(option, target, 0.2)) {
            waypoint.copy(option)
            return true
          }
        }
      }
      return false
    },
    approach(pos, v) {
      if (v.lengthSq() < 144) return false
      ahead.copy(pos).addScaledVector(v, 0.78)
      return !!sweep(pos, ahead, radius, false)
    },
    move(map, position, travel, velocity, dt, gate, enemies = []) {
      map.updateWorldMatrix(true, true)
      if (gate?.visible) gate.updateWorldMatrix(true, true)
      for (const s of objects) {
        if (s.rock) continue
        if (gates.includes(s) && (!gate?.visible || !s.mesh.parent.visible))
          s.fresh = true
        else transform(s)
      }
      start.subVectors(position, travel)
      const impact = sweep(start, position, radius, true)
      // Stop at the first hull or scenery contact, including a boost step
      // that would otherwise carry the pilot beyond the far side.
      let ship = null
      for (const e of enemies) {
        const t = contactTime(
          start,
          travel,
          e.group.position,
          radius + (e.boss ? 21 : 5.2),
        )
        if (
          t <= 1 &&
          t < fraction &&
          (t > 0 || ahead.subVectors(start, e.group.position).dot(travel) < 0)
        ) {
          fraction = t
          ship = e
        }
      }
      playerHit.ship = !!ship
      if (ship) {
        position.copy(start).addScaledVector(travel, fraction)
        const n = playerHit.normal
          .subVectors(position, ship.group.position)
          .normalize()
        playerHit.rock = false
        playerHit.speed = Math.max(0, -n.dot(travel) / dt)
        velocity.addScaledVector(n, Math.max(0, -velocity.dot(n)) * 1.4)
        travel.subVectors(position, start)
        return playerHit
      }
      if (!impact) return null
      playerHit.normal.copy(impact.normal)
      playerHit.rock = impact.rock
      playerHit.speed = impact.speed / dt
      const surface = impact.surface / dt
      // Preserve tangential travel, then sweep it too so corners stop the slide.
      slide
        .copy(travel)
        .multiplyScalar(1 - fraction)
        .projectOnPlane(playerHit.normal)
      if (slide.lengthSq() > 0.00001) {
        slide.add(position)
        sweep(position, slide, radius, false)
        position.copy(slide)
      }
      travel.subVectors(position, start)
      const inward = velocity.dot(playerHit.normal) - surface
      if (inward < 0) velocity.addScaledVector(playerHit.normal, -1.38 * inward)
      return playerHit
    },
    camera(from, to) {
      sweep(from, to, 0.46, false)
    },
  }
}
