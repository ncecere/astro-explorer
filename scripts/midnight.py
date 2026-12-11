"""Opening dolly through a closed arcade. Render the cabinet before using this shot."""

import runpy

globals().update(
    {
        k: v
        for k, v in runpy.run_path("scripts/arcade.py").items()
        if not k.startswith("__")
    }
)
sc.render.filepath = "/tmp/echofall-midnight/f"
sc.frame_end = 144
sc.cycles.samples = 2
cam.animation_data_clear()
for ob in list(sc.objects):
    if ob.type == "FONT" and ob.animation_data:
        ob.animation_data_clear()
        ob.hide_render = ob.data.body != "INSERT COIN"
# Rows of unpowered cabinets flanking the only one still listening.
floor = material("Linoleum", (0.023, 0.014, 0.052), 0.7)
box((0, 0, -2.32), (34, 42, 0.2), floor)
for x in range(-8, 9):
    box((x, 0, -2.21), (0.012, 34, 0.01), purple, 0.001)
for y in range(-15, 9):
    box((0, y, -2.21), (18, 0.012, 0.01), purple, 0.001)
for side in [-1, 1]:
    for i in range(5):
        x = side * 3.64
        y = -2.2 * i - 1.2
        box((x, y, 0), (1.5, 1.98, 4.5), black, 0.1)
        box((x - side * 0.79, y, 0.3), (0.1, 1.74, 1.7), screen, 0.04)
        box((x - side * 0.88, y, -0.72), (0.84, 2.04, 0.24), black, 0.06)
        box(
            (x - side * 1.31, y, -0.71),
            (0.04, 1.91, 0.035),
            blue if i % 2 else pink,
            0.005,
        )
        box((x - side * 0.79, y, 1.58), (0.18, 1.84, 0.38), black, 0.03)
        for j in range(5):
            box((x - side * 0.9, y + 0.19 * j, 1.6), (0.01, 0.064, 0.22), purple, 0.001)
        box((side * 2.5, y, 3.6), (0.05, 2, 0.08), pink, 0.005)
for f, p, z in [
    (1, (-1.68, -13.6, -1.66), 0.84),
    (74, (-0.15, -10.3, -0.1), 0.78),
    (144, (1.45, -6.1, 1.24), 0.7),
]:
    cam.location = p
    cam.rotation_euler = (
        (Vector((0, 0, z)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    )
    for k in ["location", "rotation_euler"]:
        cam.keyframe_insert(data_path=k, frame=f)
