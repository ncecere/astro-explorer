import bpy, math, os
from math import pi
bpy.ops.wm.read_factory_settings(use_empty=True)
def material(name,c,metal=.25):
 m=bpy.data.materials.new(name); m.diffuse_color=(*c,1);m.metallic=metal;m.roughness=.36
 n=m.node_tree.nodes.get("Principled BSDF"); n.inputs["Base Color"].default_value=(*c,1); n.inputs["Metallic"].default_value=metal; n.inputs["Roughness"].default_value=.36
 return m
ivory=material('Ceramic',(.8,.86,.89)); black=material('Carbon',(.026,.044,.075),.65);metal=material('Titanium',(.21,.26,.32),.8);red=material('Vermilion',(1,.105,.018));glass=material('Canopy',(.014,.107,.18),.65);light=material('Plasma',(.25,.85,1))
def finish(m,b=.025):
 o=bpy.context.object;o.data.materials.append(m)
 mod=o.modifiers.new('Chamfer','BEVEL');mod.width=b;mod.segments=4
 return o
def box(p,d,m,b=.025,rot=(0,0,0)):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.dimensions=d;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.rotation_euler=rot;return finish(m,b)
def tube(x,y,z,r,l,m,n=48):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=l,location=(x,y,z),rotation=(pi/2,0,0));finish(m,.012)
def hull(x,z,sections,m):
 v=[];f=[]
 for i,(y,w,h) in enumerate(sections):
  for j in range(32):
   a=(j+.5)*pi/16;v.append((x+w*math.cos(a),y,z+h*math.sin(a)))
   if i:
    k=i*32+j;l=i*32+(j+1)%32;f.append((k-32,k,l,l-32))
 f+=[tuple(range(32)),tuple(reversed(range(len(v)-32,len(v))))]
 mesh=bpy.data.meshes.new('Panel');mesh.from_pydata(v,[],f);o=bpy.data.objects.new('Panel',mesh);bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o;finish(m)
def build_ship():
 hull(0,0,[(-1.5,.56,.33),(-.5,.77,.49),(1,.55,.41),(2.65,.15,.13)],ivory)
 hull(0,.33,[(-.55,.38,.08),(.1,.44,.43),(.65,.36,.36),(1.62,.19,.04)],black)
 hull(0,.37,[(-.37,.37,.09),(.12,.41,.42),(.62,.34,.34),(1.55,.16,.04)],glass)
 box((0,-1.03,.39),(.65,.88,.14),red)
 for i in range(5):box((0,-.82-i*.12,.465),(.45,.066,.03),black)
 box((0,-1.52,0),(.88,.1,.45),black)
 for s in (-1,1):
  for x,y,w,d,h,m in [(1.18,-.2,1.58,1.14,.21,metal),(1.87,-.47,2.8,.85,.16,ivory),(2.04,-.99,2.34,.27,.14,red),(2.76,-1.07,.82,.89,.19,red)]:
   box((s*x,y,0),(w,d,h),m,.035,(0,.07*s,-.51*s))
  x=s*1.04
  tube(x,-.42,.035,.405,2.58,black)
  hull(x,.04,[(-1.39,.49,.49),(-.92,.53,.53),(.54,.44,.44),(1.32,.23,.23)],ivory)
  tube(x,-.95,.04,.505,.26,red)
  for y,r,l,m in [(-1.51,.447,.24,metal),(-1.7,.398,.23,black),(-1.83,.35,.09,metal),(-1.89,.30,.055,black),(-1.93,.236,.04,light)]:tube(x,y,.04,r,l,m)
  box((s*.87,-.89,.68),(.105,.77,.98),ivory,.035,(-.45,s*.36,0))
  box((s*.995,-1.06,1.025),(.114,.78,.17),red,.018,(-.45,s*.36,0))
  box((s*3.03,-1.19,-.05),(.16,1.26,.23),black)
  box((s*3.03,-1.83,-.05),(.12,.05,.10),light)
  box((s*.26,-1.59,.04),(.26,.04,.06),light)
  for j in range(16):
   a=2*pi*j/16
   box((x+.409*math.sin(a),-1.68,.04+.409*math.cos(a)),(.056,.24,.044),metal,.009,(0,a,0))
  for j in range(3):
   tube(x,-1.42-j*.065,.04,.458,.026,black)
  for j in range(4):
   box((s*(1.65+j*.16),-.53-j*.091,.098),(.055,.55,.036),metal,.008,(0,0,-.51*s))
  box((s*.87,-1.26,.8),(.11,.038,.043),light,.008)
  tube(x,-1.952,.04,.143,.022,metal)
  tube(x,-1.969,.04,.117,.023,light)

if __name__=='__main__':
 build_ship()
 bpy.ops.export_scene.gltf(filepath=os.path.abspath('public/skiff.glb'),export_apply=True)
