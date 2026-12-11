"""The evacuation fleet and the Warden at the mouth of the Veil."""

import runpy, os

globals().update(
    {
        k: v
        for k, v in runpy.run_path("scripts/intro.py").items()
        if not k.startswith("__")
    }
)
sc.render.filepath = "/tmp/echofall-distress/f"
sc.frame_end = 288
sc.render.fps = 18
sc.cycles.samples = 6
sc.cycles.use_denoising = False
cam.animation_data_clear()
for o in ship.children:
    o.hide_render = True


def animate(o, f, p, rotation):
    o.location = p
    o.rotation_euler = rotation
    for k in ["location", "rotation_euler"]:
        o.keyframe_insert(data_path=k, frame=f)


def asset(name):
    bpy.ops.import_scene.gltf(
        filepath=os.path.join("/tmp/echofall-models", name + ".glb")
    )
    ob = bpy.context.selected_objects[0]
    for m in ob.data.materials:
        if m.name.startswith("Plasma"):
            emit(m, (1, 0.045, 0.02), 8)
    return ob


def duplicate(o):
    copy = o.copy()
    copy.animation_data_clear()
    sc.collection.objects.link(copy)
    return copy


# Freighters have ceramic cargo pods and three blue ion drives.
convoy = bpy.data.collections.new("Rescue ships")
parts = []
for j in range(5):
    for side in [-1, 1]:
        parts.append(
            box(
                (side * 0.61, j * 1.2, 0),
                (1.12, 1.05, 1.12),
                ivory if j % 3 else red,
                0.17,
            )
        )
parts.append(box((0, 2.9, -0.28), (0.61, 8, 1.04), black, 0.18))
parts.append(box((0, 6, 0.12), (1.44, 1.9, 1.16), ivory, 0.29))
parts.append(box((0, 6.78, 0.31), (1.28, 0.47, 0.48), glass, 0.1))
for j in [-1, 0, 1]:
    parts.append(box((j * 0.67, -0.67, 0.06), (0.51, 0.14, 0.5), light, 0.07))
bpy.ops.object.select_all(action="DESELECT")
for ob in parts:
    ob.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.convert(target="MESH")
bpy.ops.object.join()
hauler = bpy.context.object
for j in range(9):
    o = hauler if not j else duplicate(hauler)
    x = [-3, 3, 1, -6, 6, 0, -5, 4, -1][j]
    z = [0, 3, -4, 4, -2, 4, -3, -5, 0][j]
    for f, y in [(1, -8 + j * 4), (144, 14 + j * 4), (288, 70 + j * 4)]:
        animate(o, f, (x, y, z), (0.02, 0.07 * math.sin(j), 0))
# Drone camera turns from the convoy to the pursuing ships.
fighter = asset("shrike")
for i in range(9):
    o = fighter if not i else duplicate(fighter)
    o.scale = (0.35,) * 3
    x = (1 if i % 2 else -1) * (3.8 + (i % 4) * 1.1)
    for f, y in [(1, 180), (104 + i * 6, 34), (143 + i * 6, -20), (288, -195)]:
        animate(
            o,
            f,
            (x, y, math.sin(i * 4) * 4),
            (0.01, 0.45 * math.cos(i + f * 0.022), pi),
        )
warden = empty()
hub = asset("iris")
hub.parent = warden
blade = asset("fin0")
for i in range(6):
    o = blade if not i else duplicate(blade)
    o.parent = warden
    o.rotation_mode = "XYZ"
    o.rotation_euler.y = pi * i / 3
for f, y in [(1, 210), (120, 104), (181, 50), (288, 2)]:
    animate(warden, f, (0, y, 0), (0, f * 0.021, 0))
# The gate dies as the Warden approaches.
for m in [cyan, amber]:
    strength = m.node_tree.nodes.get("Principled BSDF").inputs["Emission Strength"]
    for f, value in [
        (1, 6),
        (124, 6),
        (130, 0),
        (135, 5),
        (143, 0.07),
        (218, 0.03),
        (238, 4),
    ]:
        strength.default_value = value
        strength.keyframe_insert(data_path="default_value", frame=f)
for f, p, look in [
    (1, (11, -17, 7), (0, 7, 0)),
    (108, (3, -9, 1), (0, 15, 0)),
    (109, (-2, -8, 0), (1, 20, 0)),
    (180, (4, -10, 3), (1, 26, 0)),
    (181, (-4, 9, 1), (0, 50, 0)),
    (250, (1, -10, 2), (0, 14, 0)),
    (288, (0, -13, 0), (0, 2, 0)),
]:
    cam.location = p
    point(cam, look)
    for k in ["location", "rotation_euler"]:
        cam.keyframe_insert(data_path=k, frame=f)
