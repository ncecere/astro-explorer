"""Generate the interceptor and rotating guardian assemblies in background Blender."""
from pathlib import Path
import bpy,math,os
from math import pi,cos,sin
source=Path('scripts/ship.py').read_text()
exec(source[:source.index('def build_ship')].replace('mod.segments=4','mod.segments=2').replace('n=48','n=24'))
tint=material('Enamel',(.58,.029,.055),.46)
bronze=material('Alloy',(.58,.31,.15),.85)
def wing(coords,thick,m,b=.065):
 verts=[(x,y,z+d*thick/2) for d in [-1,1] for x,y,z in coords]
 n=len(coords)
 faces=[list(reversed(range(n))),list(range(n,2*n))]
 for i in range(n):faces.append((i,(i+1)%n,n+(i+1)%n,n+i))
 geo=bpy.data.meshes.new('Blade');geo.from_pydata(verts,[],faces)
 o=bpy.data.objects.new('Blade',geo);bpy.context.collection.objects.link(o)
 bpy.context.view_layer.objects.active=o;finish(m,b)
def export(name):
 bpy.ops.object.select_all(action='SELECT')
 bpy.ops.object.convert(target='MESH')
 bpy.ops.object.join()
 bpy.ops.export_scene.gltf(filepath=os.path.abspath(os.path.join(os.environ.get('ECHOFALL_MODELS','public'),name+'.glb')),export_apply=True,export_texcoords=False)
 bpy.ops.object.delete()
hull(0,0,[(-4,.22,.3),(-2,1.7,1.12),(.2,2.02,1.56),(2.9,1.3,1.05),(3.5,.63,.6)],black)
hull(0,.63,[(-3,.2,.11),(-1.2,1.42,.87),(1,1.55,1.17),(3,.46,.28)],tint)
hull(0,.88,[(-2.5,.14,.1),(-1.52,.88,.67),(.2,1.16,1.19),(1.75,.38,.61)],glass)
for side in [-1,1]:
 def plate(points,h,m):wing([(side*x,y,z) for x,y,z in points][::side],h,m)
 plate([(1,-1,.1),(4,-1.5,.42),(8,-3.75,.86),(6.6,1.1,.72),(2,2.1,.21)],.62,metal)
 plate([(1.3,-1.22,.38),(4.1,-1.62,.72),(7.87,-3.66,1.14),(6,0,1.01),(3.2,1,.68)],.25,tint)
 plate([(1,-1.36,.02),(4,-1.84,.42),(7.66,-3.65,.89),(4,-1.64,.42)],.18,light)
 plate([(2,-1.42,-.25),(5.1,-2.36,-1.92),(4,1.58,-1.42),(2,1.39,-.23)],.34,black)
 plate([(3,-1.94,-.64),(5.2,-2.64,-1.88),(4.7,-1,-1.57)],.16,tint)
 x=side*2.55
 hull(x,0,[(-3.44,.16,.24),(-1.8,.72,.92),(.3,.89,1.17),(2.78,.6,.68)],metal)
 for j in range(5):tube(x,.4+.32*j,0,.91-.05*j,.14,black)
 for y,r,m in [(-2.5,.64,black),(-2.74,.57,bronze),(-2.86,.49,black),(-2.95,.39,light),(-3,.19,ivory)]:tube(x,y,0,r,.19,m)
 for j in range(6):
  box((side*(3.6+.32*j),-.64-.15*j,.85+.036*j),(.13,.75,.16),black,.02,(0,0,-.4*side))
 box((side*.77,-2.97,.35),(1.45,.21,.18),light,.05,(0,-.24*side,-.46*side))
export('shrike')
for y,r,l,m in [(0,3.3,4,black),(-1.2,3.55,1.22,metal),(-1.72,3.43,.52,bronze),(-2.1,3.14,.62,black),(-2.43,2.98,.12,light),(-2.73,2.74,.63,metal),(-3,2.48,.6,black),(-3.3,2.14,.52,tint),(-3.56,1.74,.52,bronze),(-3.86,1.58,.33,black),(-4.06,1.32,.23,light),(-4.24,.98,.24,black),(-4.46,.74,.35,light)]:
 tube(0,y,0,r,l,m,64)
for j in range(32):
 a=2*pi*j/32
 def tile(radius,y,w,h,d,m):
  box((radius*sin(a),y,radius*cos(a)),(w,h,d),m,.032,(0,a,0))
 tile(3.28,-1.93,.48,1.53,.54,metal if j%2 else bronze)
 tile(2.58,-3.05,.32,.44,.66,black)
 tile(2.61,-3.32,.12,.18,.43,light if j%4==0 else metal)
 if j%4==0:tile(3.8,0,.73,3.2,1.32,tint)
export('iris')
for i in range(3):
 reach=[11,12,14][i]
 tip=[.2,3,-2][i]
 wing([(-1.27,1,2.8),(1.24,1,2.8),(1.58,-1,7.4),(tip,-3,reach),(-1.7,-1,8)],1.08,metal)
 for j in range(5):
  z=4+j*1.13
  box((0,-.38*j,z),(3-j*.23,2.1,1.06),black,.12,(.21,0,0))
  box((0,-.38*j-1.12,z),(2.71-j*.23,.31,.89),tint if j%2 else bronze,.08,(.21,0,0))
  box((0,-.38*j-1.31,z),(.37,.24,.7),light,.055,(.21,0,0))
 for s in [-1,1]:
  box((s*1.24,-1.16,6.8),(.26,1.16,6.7),metal,.08,(.36,-s*.06,0))
  tube(s*.77,-2.74,7.1,.34,1.52,black)
  tube(s*.77,-3.53,7.1,.24,.22,light)
 wing([(-1.13,-1.5,8.9),(1.1,-1.5,8.9),(tip,-5,reach+1)],.68,tint)
 export('fin'+str(i))
