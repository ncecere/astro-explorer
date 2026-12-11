"""Blender hero prop for the cinematic. Y is depth, Z is height."""
import bpy, math, os
from math import pi, sin, cos
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={}
def mat(name,color,metal=0,rough=.44):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*color,1)
    n=m.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=(*color,1)
    n.inputs['Metallic'].default_value=metal
    n.inputs['Roughness'].default_value=rough
    mats[name]=m
    return m
case=mat('Laminate',(.031,.029,.052),.1)
trim=mat('Edging',(.045,.052,.066),.37,.27)
black=mat('Rubber',(.006,.007,.012))
chrome=mat('Chrome',(.39,.4,.43),.79,.18)
red=mat('Candy',(.85,.022,.017),.08,.2)
cream=mat('Cream',(.95,.73,.33),.05,.25)
blue=mat('Blue',(.01,.38,.55),.1,.22)
orange=mat('T molding',(.87,.203,.048),.28,.29)
coin=mat('Insert',(.89,.07,.007))
def finish(m,b):
    o=bpy.context.object
    o.name=m.name
    o.data.materials.append(m)
    if b:
        mod=o.modifiers.new('Edge radius','BEVEL')
        mod.width=b
        mod.segments=3
    return o
def box(x,y,z,w,d,h,m,b=.009,angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    o=bpy.context.object
    o.dimensions=(w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler.x=angle
    return finish(m,b)
def drum(x,y,z,r,l,m,front=False):
    bpy.ops.mesh.primitive_cylinder_add(vertices=36,radius=r,depth=l,location=(x,y,z),rotation=(pi/2 if front else 0,0,0))
    return finish(m,.005)
def side(x,poly,m,depth):
    n=len(poly)
    verts=[(x+k*depth,y,z) for k in (-.5,.5) for y,z in poly]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces.extend((i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n))
    g=bpy.data.meshes.new('Routed side')
    g.from_pydata(verts,[],faces)
    o=bpy.data.objects.new('Routed side',g)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o
    finish(m,.022)
profile=[(-.83,.09),(1.04,.09),(1.04,5.56),(.88,5.73),(-.92,5.73),(-1.03,5.62),(-1.03,5.07),(-.65,4.74),(-.87,3.36),(-1.34,3.1),(-1.34,2.72),(-.92,2.44)]
for s in [-1,1]:
    side(1.17*s,profile,case,.115)
    for a,b in zip(profile,profile[1:]+profile[:1]):
        dy,dz=b[0]-a[0],b[1]-a[1]
        box(1.17*s,(a[0]+b[0])/2,(a[1]+b[1])/2,.127,math.hypot(dy,dz)+.027,.059,orange,.024,math.atan2(dz,dy))
box(0,.18,1.32,2.26,2,2.45,case,.04)
box(0,.73,4.02,2.25,.54,3.21,case)
box(0,.01,.155,2.4,1.88,.235,black,.038)
box(0,-.11,5.37,2.29,1.83,.62,trim,.045)
for z in [5.075,5.681]:
    box(0,-1.046,z,2.33,.091,.065,black,.014)
    for x in [-1,-.62,.62,1]:drum(x,-1.097,z,.015,.024,chrome,True)
box(0,-.437,4.097,2.25,.42,1.88,black,.09,-.126)
for s in [-1,1]:
    box(1.065*s,-.683,4.084,.115,.145,1.76,trim,.039,-.126)
    for i in range(11):
        box(s*(.54+i*.042),-.854,4.95,.022,.23,.03,black,.008,.57)
    for z in [3.48,4.7]:drum(s*1.045,-.816+(z-3.5)*.126,z,.018,.025,chrome,True)
box(0,-.795,3.29,2.28,.185,.24,trim,.026)
box(0,-.529,2.7,2.34,1.59,.56,case,.08)
box(0,-.976,2.987,2.32,.888,.199,trim,.042)
box(0,-1.415,2.944,2.33,.049,.13,black,.016)
box(0,-1.446,2.972,2.29,.012,.025,chrome,.005)
for x in [-1.04,1.04,-.2,.2]:
    for y in [-1.342,-.841]:drum(x,y,3.094,.019,.016,chrome)
for x,y,m in [(.34,-1.183,red),(.596,-1.068,cream),(.87,-1.008,blue),(.73,-.735,cream),(.94,-.735,cream)]:
    r=.109 if y<-.8 else .069
    drum(x,y,3.099,r+.023,.037,black)
    drum(x,y,3.12,r+.004,.041,m)
    drum(x,y,3.14,r-.019,.043,m)
for r,z,h,m in [(.212,3.108,.038,black),(.15,3.134,.032,trim),(.089,3.157,.05,black),(.038,3.342,.393,chrome)]:
    drum(-.57,-1.099,z,r,h,m)
bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=40,radius=.155,location=(-.57,-1.099,3.586))
bpy.ops.object.shade_smooth()
finish(red,0)
box(0,-.843,1.662,1.169,.097,1.255,black,.046)
box(0,-.907,1.664,1.046,.077,1.128,trim,.04)
for x in [-.26,.26]:
    box(x,-.966,1.93,.326,.095,.397,black,.036)
    box(x,-1.025,1.928,.246,.076,.287,coin,.029)
    box(x,-1.073,1.927,.035,.027,.223,black,.006)
    box(x,-.99,1.383,.318,.118,.251,black,.037)
    box(x,-1.049,1.415,.251,.021,.145,chrome)
    for z in [1.186,2.139]:drum(1.62*x,-.964,z,.024,.017,chrome,True)
drum(0,-.968,1.666,.072,.072,chrome,True)
box(0,-1.009,1.666,.017,.017,.078,black)
# Merge by finish once, keeping a small number of draws for background props.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.export_scene.gltf(filepath='/tmp/echofall-cabinet.glb',export_apply=True)
