"""Eight-second chase, keyframed banking and a paired interception."""

import runpy

globals().update(
    {
        k: v
        for k, v in runpy.run_path("scripts/distress.py").items()
        if not k.startswith("__")
    }
)
sc.render.filepath = "/tmp/echofall-sortie/f"
sc.frame_end = 192
sc.render.fps = 24
sc.cycles.samples = 12
for o in list(sc.objects):
    if o.parent == ship:
        o.hide_render = False
    if o.type == "MESH" and (
        o.data == fighter.data or o.data == hauler.data or o.parent == warden
    ):
        o.hide_render = True
cam.animation_data_clear()
ship.animation_data_clear()


def key(o, prop, f, value):
    setattr(o, prop, value)
    o.keyframe_insert(data_path=prop, frame=f)


def interval(o, start, end):
    for f, hidden in [(1, True), (start, False), (end + 1, True)]:
        key(o, "hide_render", f, hidden)


def fly(f):
    return 78 + f * 0.48


def pilot(f):
    x = 4 * math.sin(f * 0.047) - 1.2 * math.sin(f * 0.089)
    z = 1.6 * math.sin(0.062 * f)
    return Vector((x, fly(f), z))


def threat(f):
    return Vector(
        (4.5 * math.cos(f * 0.051), fly(f) + 26, 2.7 + math.sin(f * 0.071) * 2)
    )


for f in range(1, 194):
    pos = pilot(f)
    bank = -0.66 * math.cos(f * 0.047)
    animate(
        ship, f, pos, (0.09 * math.cos(f * 0.062), bank, -0.18 * math.cos(f * 0.047))
    )
    cam.location = pilot(f - 4) + Vector((1.6 * math.cos(0.036 * f), -10, 2.9))
    point(cam, pos + Vector((0, 11, 2.2)))
    cam.rotation_euler.rotate_axis("Z", bank * 0.19)
    for k in ["location", "rotation_euler"]:
        cam.keyframe_insert(data_path=k, frame=f)
for i in range(5):
    o = duplicate(hauler)
    o.hide_render = False
    o.scale = (1.38,) * 3
    for f in [1, 48, 96, 144, 192]:
        animate(
            o,
            f,
            (
                (1 if i % 2 else -1) * (9 + i),
                113 + i * 7 + 0.14 * f,
                3 * math.cos(i * 1.3),
            ),
            (0.03, 0.23 * math.sin(f * 0.03 + i), 0),
        )
target = duplicate(fighter)
target.scale = (0.51,) * 3
interval(target, 1, 119)
for f in range(1, 121):
    animate(
        target,
        f,
        threat(f),
        (0.08, 0.72 * math.sin(f * 0.051), -0.13 * math.sin(0.051 * f)),
    )
for i in range(6):
    o = duplicate(fighter)
    o.hide_render = False
    side = (-1) ** i
    for f in [1, 56, 115, 165, 192]:
        animate(
            o,
            f,
            (side * (6 + i), 125 + 21 * i - f * 0.63, 2 + math.sin(i + f * 0.021) * 3),
            (0.04, side * 0.6, pi),
        )
redshot = emit(material("Ruby", (1, 0, 0.03)), (1, 0.008, 0.04), 12)


def tracer(a, b, start, end, m):
    d = b - a
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
    o = bpy.context.object
    o.data.materials.append(m)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    o.scale = (0.065, 0.065, 1.52)
    interval(o, start, end)
    for f in range(start, end + 1):
        key(o, "location", f, a.lerp(b, (f - start) / (end - start)))


for f in [11, 20, 43, 51, 74, 93]:
    for side in [-1, 1]:
        tracer(
            threat(f) + Vector((side, 0, 0)),
            pilot(f + 11) + Vector((side * 4, -14, 1.1)),
            f,
            f + 15,
            redshot,
        )
for f in [67, 79, 95, 110]:
    for side in [-1, 1]:
        tracer(
            pilot(f) + Vector((side * 1.5, 1, 0)),
            threat(f + 10) + Vector((0 if f == 110 else side * 4, 0, 0)),
            f,
            f + 10,
            light,
        )
# Eject fragments with ballistic trajectories and a rapidly decaying core.
origin = threat(120)
bpy.ops.object.light_add(type="POINT", location=origin)
flare = bpy.context.object
flare.data.color = (1, 0.28, 0.045)
for f, n in [(119, 0), (121, 5400), (130, 400), (146, 0)]:
    key(flare.data, "energy", f, n)
for j in range(125):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
    o = bpy.context.object
    o.data.materials.append(amber if j % 3 else metal)
    vel = Vector([rng.uniform(-1, 1) for _ in range(3)]).normalized() * rng.uniform(
        0.18, 0.84
    )
    size = rng.uniform(0.045, 0.24)
    interval(o, 120, 170)
    for f in [120, 124, 136, 155, 171]:
        key(o, "location", f, origin + vel * (f - 120))
        key(o, "scale", f, Vector((size, size, size * 2.4)) * ((171 - f) / 51))
        key(o, "rotation_euler", f, (f * 0.11 + j, f * 0.08, f * 0.24))
for j in range(19):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1)
    o = bpy.context.object
    o.data.materials.append(light if j % 3 == 0 else amber)
    interval(o, 120, 138)
    v = Vector([rng.uniform(-1, 1) for _ in range(3)])
    for f, r in [(120, 0.1), (123, 1.6), (128, 0.86), (139, 0)]:
        key(o, "location", f, origin + v * (f - 120) * 0.39)
        key(o, "scale", f, (r,) * 3)
