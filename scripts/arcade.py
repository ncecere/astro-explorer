"""Opening shot, a forgotten cabinet receives a transmission."""

from mathutils import Vector
import random
import runpy

globals().update(
    {
        k: v
        for k, v in runpy.run_path("scripts/ship.py").items()
        if not k.startswith("__")
    }
)
sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 2
sc.cycles.max_bounces = 1
sc.cycles.use_denoising = True
sc.render.resolution_x = 1280
sc.render.resolution_y = 720
sc.render.resolution_percentage = 100
sc.render.fps = 24
sc.frame_end = 84
sc.render.filepath = "/tmp/echofall-cabinet/f"
sc.render.use_persistent_data = True
sc.world = bpy.data.worlds.new("Midnight")
sc.world.node_tree.nodes.get("Background").inputs[0].default_value = (
    0.008,
    0.003,
    0.022,
    1,
)
sc.view_settings.look = "AgX - Medium High Contrast"


def neon(name, c, power):
    m = material(name, c)
    n = m.node_tree.nodes.get("Principled BSDF")
    n.inputs["Emission Color"].default_value = (*c, 1)
    n.inputs["Emission Strength"].default_value = power
    return m


blue = neon("Ice", (0.06, 0.75, 1), 3)
pink = neon("Cherry", (1, 0.02, 0.21), 4)
purple = neon("Violet", (0.19, 0.026, 0.83), 2)
gold = neon("Sun", (1, 0.42, 0.05), 3)
screen = neon("Cathode", (0.003, 0.016, 0.042), 0.7)


def text(s, h, z, m, y=-0.133):
    bpy.ops.object.text_add(location=(0, y, z), rotation=(pi / 2, 0, 0))
    o = bpy.context.object
    t = o.data
    t.body = s
    t.align_x = "CENTER"
    t.align_y = "CENTER"
    t.space_character = 1.25
    t.size = h
    t.extrude = 0.001
    t.bevel_depth = 0.0004
    t.materials.append(m)
    return o


box((0, 0.49, 0), (2.55, 1.05, 5.6), black, 0.13)
box((0, -0.06, 0.52), (2.32, 0.12, 1.84), screen, 0.055)
box((0, -0.14, 1.82), (2.52, 0.42, 0.57), black, 0.08)
text("ECHOFALL", 0.32, 1.82, pink, -0.36).data.shear = 0.23
box((0, -0.32, -0.62), (2.64, 1, 0.31), black, 0.075)
for x in [-1.28, 1.28]:
    box((x, 0.25, 0.2), (0.11, 1, 4.4), black, 0.04)
    box((x, -0.262, 0.3), (0.034, 0.022, 3.84), purple, 0.01)
for i in range(3):
    box(
        (0, -0.824, -0.58 - 0.06 * i),
        (2.43, 0.015, 0.018),
        [pink, purple, blue][i],
        0.004,
    )
for x in [0.23, 0.53, 0.83, -0.63]:
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=32, radius=0.115, depth=0.082, location=(x, -0.56, -0.45)
    )
    finish(metal)
    if x < 0:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=32, radius=0.042, depth=0.37, location=(x, -0.56, -0.27)
        )
        finish(metal)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.141, location=(x, -0.56, -0.073))
        bpy.context.object.data.materials.append(red)
        bpy.ops.object.shade_smooth()
    else:
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=32, radius=0.091, depth=0.046, location=(x, -0.56, -0.394)
        )
        finish(pink if x < 0.6 else blue)
rng = random.Random(89)
for i in range(104):
    x = rng.uniform(-1.06, 1.06)
    z = rng.uniform(-0.25, 1.32)
    if abs(z - 0.53) > 0.4 or abs(x) > 0.87:
        box((x, -0.124, z), (0.009, 0.002, 0.009), blue, 0.001)
for i in range(6):
    for s in [-1, 1]:
        box(
            (s * (0.82 + 0.032 * i), -0.126, 0.54),
            (0.014, 0.002, 0.35 - 0.048 * i),
            purple,
            0.001,
        )
text("HIGH SCORE", 0.102, 0.99, gold)
text("999  990", 0.205, 0.732, blue)
for s, z, h, m, first, last in [
    ("INSERT COIN", 0.31, 0.105, pink, 1, 35),
    ("SIGNAL RECEIVED", 0.39, 0.095, pink, 36, 84),
    ("PILOT LINK  /  ONLINE", 0.19, 0.078, blue, 43, 84),
]:
    o = text(s, h, z, m)
    for f, visible in [(1, first == 1), (first, True), (last + 1, False)]:
        o.hide_render = not visible
        o.keyframe_insert(data_path="hide_render", frame=f)
for side, m in [(-1, pink), (1, blue)]:
    for j in range(5):
        box((side * (2 + j * 0.41), 0.54, 0), (0.035, 0.04, 7), m, 0.01)
    bpy.ops.object.light_add(type="AREA", location=(side * 2, -1.7, 1.6))
    o = bpy.context.object
    o.data.energy = 68
    o.data.color = (0.09, 0.36, 1) if side == 1 else (1, 0.04, 0.27)
    o.rotation_euler = (-o.location).to_track_quat("-Z", "Y").to_euler()
bpy.ops.object.camera_add()
cam = sc.camera = bpy.context.object
cam.data.lens = 42
for f, p, z in [
    (1, (1.45, -6.1, 1.24), 0.7),
    (37, (0.43, -4, 1), 0.55),
    (75, (0, -2.73, 0.55), 0.55),
    (84, (0, -0.62, 0.46), 0.46),
]:
    cam.location = p
    cam.rotation_euler = (
        (Vector((0, 0, z)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    )
    for k in ["location", "rotation_euler"]:
        cam.keyframe_insert(data_path=k, frame=f)
runpy.run_path("scripts/lens.py")
