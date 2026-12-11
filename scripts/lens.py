import bpy

sc = bpy.context.scene
tree = sc.compositing_node_group = bpy.data.node_groups.new(
    "Lens", "CompositorNodeTree"
)
tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
a = tree.nodes.new("CompositorNodeRLayers")
b = tree.nodes.new("CompositorNodeGlare")
b.inputs["Type"].default_value = "Fog Glow"
b.inputs["Strength"].default_value = 0.55
c = tree.nodes.new("NodeGroupOutput")
tree.links.new(a.outputs[0], b.inputs[0])
tree.links.new(b.outputs[0], c.inputs[0])
# Prefer the Mac GPU for high sample counts on the final shots.
import sys

if sys.platform == "darwin":
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.refresh_devices()
    if any(d.type == "METAL" for d in prefs.devices):
        for device in prefs.devices:
            device.use = device.type == "METAL"
        sc.cycles.device = "GPU"
sc.cycles.samples = 16
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_min_samples = 3
sc.cycles.adaptive_threshold = 0.075
