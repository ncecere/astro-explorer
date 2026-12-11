"""Render with blender -b -P scripts/intro.py -a, then encode the PNGs as H.264."""

from mathutils import Vector
import random

# Build the original full-resolution model, without overwriting the compressed game asset.
import runpy

globals().update(
    {
        k: v
        for k, v in runpy.run_path("scripts/ship.py").items()
        if not k.startswith("__")
    }
)
build_ship()
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 3
sc.cycles.max_bounces = 1
sc.cycles.use_denoising = True
sc.render.resolution_x = 1280
sc.render.resolution_y = 720
sc.render.resolution_percentage = 100
sc.render.fps = 24
sc.frame_start = 1
sc.frame_end = 120
sc.render.filepath = "/tmp/echofall-intro/f"
sc.render.image_settings.file_format = "PNG"
sc.render.use_persistent_data = True
sc.world = bpy.data.worlds.new("Void")
sc.world.node_tree.nodes.get("Background").inputs[0].default_value = (
    0.002,
    0.004,
    0.018,
    1,
)
sc.view_settings.look = "AgX - Medium High Contrast"


def empty():
    o = bpy.data.objects.new("Flight", None)
    sc.collection.objects.link(o)
    return o


ship = empty()
for o in list(sc.objects):
    if o.type == "MESH":
        o.parent = ship
        if len(o.data.vertices) > 40:
            for poly in o.data.polygons:
                poly.use_smooth = len(poly.vertices) == 4
            for mod in o.modifiers:
                mod.harden_normals = True


def emit(m, c, p):
    n = m.node_tree.nodes.get("Principled BSDF")
    n.inputs["Emission Color"].default_value = (*c, 1)
    n.inputs["Emission Strength"].default_value = p
    return m


emit(light, (0.05, 0.55, 1), 14)
amber = emit(material("Amber", (1, 0.2, 0.04)), (1, 0.23, 0.055), 6)
cyan = emit(material("Ice", (0.03, 0.45, 0.88)), (0.09, 0.54, 1), 4)
# Translucent ion plumes with a bright core and fading tips.
plume = bpy.data.materials.new("Exhaust")
nodes = plume.node_tree.nodes
link = plume.node_tree.links.new
coord = nodes.new("ShaderNodeTexCoord")
axis = nodes.new("ShaderNodeSeparateXYZ")
link(coord.outputs["Generated"], axis.inputs[0])
fall = nodes.new("ShaderNodeMath")
fall.operation = "POWER"
fall.inputs[1].default_value = 0.33
link(axis.outputs[2], fall.inputs[0])
mix = nodes.new("ShaderNodeMixShader")
trans = nodes.new("ShaderNodeBsdfTransparent")
hot = nodes.new("ShaderNodeEmission")
hot.inputs[0].default_value = (0.025, 0.46, 1, 1)
hot.inputs[1].default_value = 7
link(fall.outputs[0], mix.inputs[0])
link(hot.outputs[0], mix.inputs[1])
link(trans.outputs[0], mix.inputs[2])
link(mix.outputs[0], nodes.get("Material Output").inputs[0])
for s in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=40,
        ring_count=20,
        location=(1.04 * s, -2.36, 0.04),
        rotation=(pi / 2, 0, 0),
    )
    jet = bpy.context.object
    jet.data.materials.append(plume)
    jet.parent = ship
    bpy.ops.object.shade_smooth()
    for i in range(1, 122, 3):
        length = 0.74 + 0.1 * math.sin(i * 3.4) + max(0, i - 90) * 0.084
        jet.scale = (0.18, 0.18, length)
        jet.location.y = -1.93 - 0.65 * length
        for k in ["scale", "location"]:
            jet.keyframe_insert(data_path=k, frame=i)
for frame, y, x, z, bank in [
    (1, -3, -1, 0, -0.3),
    (42, 5, 0.4, 1, 0.28),
    (78, 19, 0, 0.3, -0.13),
    (96, 32, 0, 0, 0.08),
    (120, 128, 1, 1, -0.42),
]:
    ship.location = (x, y, z)
    ship.rotation_euler = (0, bank, 0)
    for k in ["location", "rotation_euler"]:
        ship.keyframe_insert(data_path=k, frame=frame)


def point(o, p):
    o.rotation_euler = (Vector(p) - o.location).to_track_quat("-Z", "Y").to_euler()


bpy.ops.object.camera_add()
cam = sc.camera = bpy.context.object
cam.data.lens = 39
cam.data.clip_end = 1500
for frame, p, look in [
    (1, (6, 2, 2.7), (-1, -3, 0)),
    (42, (6, -2, 3), (0.4, 5, 1)),
    (78, (1, 8, 2), (0, 19, 1)),
    (96, (0, 18, 1), (0, 32, 0.6)),
    (120, (0, 34, 0.7), (0, 128, 1)),
]:
    cam.location = p
    point(cam, look)
    for k in ["location", "rotation_euler"]:
        cam.keyframe_insert(data_path=k, frame=frame)
for p, c, w in [
    ((5, -6, 8), (0.54, 0.79, 1), 3.7),
    ((-2, 5, 2), (1, 0.31, 0.12), 6),
    ((-5, -2, -1), (0.13, 0.42, 1), 2),
]:
    bpy.ops.object.light_add(type="SUN", location=p)
    o = bpy.context.object
    point(o, (0, 0, 0))
    o.data.energy = w
    o.data.color = c
    o.data.angle = 0.23
rng = random.Random(66)
for y, r in [(15, 12), (30, 14), (60, 20), (67, 20), (74, 20)]:
    for dr, m, t in [(0, metal, 1.05), (-0.93, cyan, 0.083), (1.05, amber, 0.14)]:
        bpy.ops.mesh.primitive_torus_add(
            major_radius=r + dr,
            minor_radius=t,
            major_segments=128,
            minor_segments=10,
            location=(0, y, 0),
            rotation=(pi / 2, 0, 0),
        )
        bpy.context.object.data.materials.append(m)
    for i in range(48):
        a = i * pi / 24
        box(
            (r * math.sin(a), y, r * math.cos(a)),
            (r * 0.1, 2.3, 1.55 if i % 4 else 4),
            black,
            0.08,
            (0, a, 0),
        )
        box(
            (r * math.sin(a), y - 1.17, r * math.cos(a)),
            (0.14, 0.04, 1 if i % 4 else 3.6),
            amber,
            0.01,
            (0, a, 0),
        )
# Star field, one mesh.
v = []
faces = []
for i in range(11500):
    d = Vector([rng.gauss(0, 1) for _ in range(3)]).normalized()
    p = d * 640
    u = d.orthogonal().normalized() * rng.uniform(0.13, 0.78)
    w = d.cross(u)
    j = len(v)
    v.extend([p + u, p + w, p - u, p - w])
    faces.append((j, j + 1, j + 2, j + 3))
me = bpy.data.meshes.new("Stars")
me.from_pydata(v, [], faces)
o = bpy.data.objects.new("Stars", me)
sc.collection.objects.link(o)
me.materials.append(emit(material("Starlight", (0.8, 0.9, 1)), (0.59, 0.8, 1), 4))
for pos, r in [((-126, 290, -99), 150), ((-155, -88, -48), 121)]:
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=128, ring_count=80, radius=r, location=pos
    )
    o = bpy.context.object
    bpy.ops.object.shade_smooth()
    m = material("Atmosphere", (0.009, 0.025, 0.09), 0.1)
    o.data.materials.append(m)
    nodes = m.node_tree.nodes
    link = m.node_tree.links.new
    surface = nodes.get("Principled BSDF")
    rim = nodes.new("ShaderNodeLayerWeight")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.002, 0.005, 0.024, 1)
    ramp.color_ramp.elements[1].color = (0.16, 0.7, 1, 1)
    ramp.color_ramp.elements[0].position = 0.72
    link(rim.outputs["Facing"], ramp.inputs[0])
    link(ramp.outputs[0], surface.inputs["Emission Color"])
    surface.inputs["Emission Strength"].default_value = 2
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 12
    noise.inputs["Detail"].default_value = 7
    color = nodes.new("ShaderNodeValToRGB")
    c = color.color_ramp.elements
    c[0].color = (0.004, 0.01, 0.035, 1)
    c[0].position = 0.48
    c[1].color = (0.15, 0.34, 0.6, 1)
    c[1].position = 0.66
    link(noise.outputs["Fac"], color.inputs[0])
    link(color.outputs[0], surface.inputs["Base Color"])
runpy.run_path("scripts/lens.py")
