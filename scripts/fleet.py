"""Generate the interceptor and rotating guardian assemblies in background Blender."""
from pathlib import Path
import bpy,math,os
from math import pi,cos,sin
source=Path('scripts/ship.py').read_text()
exec(source[:source.index('def build_ship')].replace('mod.segments=4','mod.segments=2').replace('n=48','n=24'))
tint=material('Enamel',(.58,.029,.055),.46)
bronze=material('Alloy',(.58,.31,.15),.85)
def turbine(x,y,z,r):
 # Scalloped intake lip with a deep inset hub and swept turbine blades.
 for offset,size,m in [(0,1,metal),(-.13,.89,bronze),(-.19,.79,black),(-.24,.51,light),(-.29,.38,black),(-.34,.19,light)]:
  tube(x,y+r*offset,z,r*size,r*.14,m,20)
 for j in range(10):
  a=j*pi/5
  def p(t,k):return (x+r*k*sin(t),y-.28*r,z+r*k*cos(t))
  conduit([p(a,.51),p(a+.24,.78)],.052*r,ivory,5)

def flank(s,x,z,y):
 # Layered shoulder blade, interrupted by an exposed dark cooling slot.
 def shell(poly,m,d):
  plate3([(s*(x+u),y+v,z+h) for u,v,h in poly],(0,0,d),m,.028)
 shell([(-.78,2,.22),(.35,2,.55),(.86,.4,.24),(.17,-1.32,.01),(-.68,-.75,.05)],black,.31)
 shell([(-.71,1.9,.42),(.22,1.9,.74),(.62,.42,.5),(.08,-1.18,.16),(-.69,-.72,.23)],ivory,.15)
 shell([(-.49,1.51,.591),(.087,1.65,.811),(.33,.49,.605),(-.19,-.3,.425)],tint,.095)
 for j in range(3):
  conduit([(s*(x-.38),y+.52+j*.26,z+.596+j*.051),(s*(x+.23),y+.38+j*.26,z+.66+j*.051)],.045,black,6)

def crescent(s):
 # Wrap two separated radiator panels around a hollow inlet.
 for sign in [-1,1]:
  def p(a,y,r=1):
   return (s*(2.19+r*3.53*cos(a)),y,sign*r*3.91*sin(a))
  for j in range(8):
   a=j*.154;b=a+.154
   def skin(y1,y2,r,m):
    plate3([p(a,y1,r),p(b,y1,r),p(b,y2,r),p(a,y2,r)],(.19*s*cos(a+.077),0,.19*sign*sin(a+.077)),m,.018)
   skin(-1.55,1.94,1,metal)
   skin(-1.53,-.97,1.044,tint)
   skin(-.91,1.51,1.043,ivory if j in [0,1,6,7] else tint)
   skin(-1.64,1.95,.96,black)
   conduit([p(a,-1.6),p(b,-1.6)],.055,light,6)
  end=p(1.232,0)
  plate3([(s*1.11,-1.35,sign*.31),p(.23,-1.42),p(.92,-.64),p(.89,1.83),(s*1.12,1.4,sign*.25)],(0,0,.24),metal,.04)
  for a in [.28,.52,.78]:
   conduit([(s*1.32,-1.34,sign*.36),p(a,-1.51)],.116,bronze)
  x,_,z=end
  hull(x,z,[(-2.92,.16,.19),(-1.34,.476,.5),(1.93,.44,.39),(2.6,.18,.15)],ivory)
  tube(x,-2.49,z,.33,.53,black,16)
  tube(x,-2.78,z,.249,.12,light,16)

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
 bpy.ops.export_scene.gltf(filepath=os.path.abspath(os.path.join(os.environ.get('ECHOFALL_MODELS','models'),name+'.glb')),export_apply=True,export_texcoords=False)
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
 for j in range(3):
  box((side*(5.1+j*.48),-.48,.99),(.21,1.62,.125),bronze,.027,(0,0,.23*side))
 tube(x,-3.07,0,.19,.1,light)
 turbine(x,-3.17,0,.69)
 flank(side,2.56,.74,-.61)
 # Drooped, forked wing tips bracket the recessed fin.
 plate3([(side*u,y,z) for u,y,z in [(5.19,-2.14,.86),(7.8,-3.53,.92),(7.44,-2.77,-.44),(6.14,-1.4,-1.47)]],(.14*side,0,.22),ivory,.038)
 conduit([(side*5.23,-2.24,.78),(side*7.66,-3.61,.92),(side*7.31,-2.85,-.37)],.081,tint)
 plate3([(side*u,y,z) for u,y,z in [(1.17,-.75,.58),(1.85,.27,2.51),(2.31,1.17,2.96),(1.94,1.75,.61)]],(.24,0,0),tint,.032)
export('shrike')
# Interceptor variants have their own hulls, planforms and engine layouts.
for i,name in enumerate(['dart','wraith','hornet']):
 length=[6.4,3.9,2.9][i]
 hull(0,0,[(-length,.14,.24),(-2,1.14,.93),(.4,1.47,1.06),(2.6,.76,.69)],metal)
 hull(0,.54,[(-length*.8,.1,.14),(-1.8,.86,.67),(.2,.92,1),(2,.32,.33)],tint)
 hull(0,.99,[(-2.6,.14,.12),(-1,.53,.7),(.51,.41,.49)],glass)
 for s in [-1,1]:
  outline=[
    [(1,-2.5,0),(3,1,.3),(5,5,1.3),(1.3,2,.18)],
    [(.8,-2,0),(2,-1,.3),(7,-4,.4),(5,2,.5),(1,1,.2)],
    [(1,-1,0),(4,-3,1.5),(6,-1,2.3),(3,2,1.1),(1,1,.1)]
  ][i]
  def fin(h,m,scale=1):
   wing([(s*x*scale,y,z+h) for x,y,z in outline][::s],.34,m,.041)
  if i==2:crescent(s)
  else:
   fin(0,black);fin(.22,tint,.91)
   if i==0:
    plate3([(s*u,y,z) for u,y,z in [(1.26,-2.99,.28),(2.07,-1.74,.43),(3.23,2.08,.62),(1.97,.75,.49)]],(0,0,.21),ivory)
    plate3([(s*u,y,z) for u,y,z in [(1.25,-2.16,0),(2.67,-.4,-1.6),(3.92,2.86,-2.68),(1.1,1.53,-.34)]],(0,0,.23),tint)
    conduit([(s*1.41,-2.18,0),(s*2.83,-.36,-1.66),(s*3.94,2.86,-2.67)],.095,ivory)
   else:
    plate3([(s*u,y,z) for u,y,z in [(1.52,-.81,.56),(5.11,-2.67,.74),(6.74,-3.68,.59),(4.71,.27,.72)]],(0,0,.18),ivory)
    for k in range(3):
     conduit([(s*(4.32+.54*k),-.99-.49*k,.69),(s*(4.79+.53*k),-1.17-.49*k,1.57),(s*(5.29+.55*k),-.53-.49*k,1.69)],.121,tint)
    conduit([(s*2.7,-1.7,.44),(s*6.89,-4,.44)],.083,light)
  x=s*[1.48,3.7,2.73][i]
  tube(x,.05,0,.57,4.1,black)
  for j in range(4):tube(x,-1.55+j*.31,0,.65,.17,metal)
  tube(x,-2.04,0,.49,.18,bronze)
  turbine(x,-2.14,0,.67)
  flank(s,abs(x),.43,-.45)
  conduit([(s*.42,-length*.79,.31),(s*.96,-1.97,.54),(s*1.18,-.25,.62),(s*.91,1.42,.57)],.084,bronze)
  box((s*.72,-2.18,.58),(.86,.16,.12),light,.025,(0,0,-s*.52))
  box((x,1,.77),(.18,1.6,1.24),tint,.04,(-.52,s*.45,0))
  for j in range(4):box((s*1.18,-.51+j*.24,.61),(.31,.091,.25),black,.016)
 for j in range(5):
  y=-length*(.58+.067*j)
  box((0,y,.427-.045*j),(.62-.088*j,.12,.12),bronze,.016)
 export(name)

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
 if j%2==0:
  tile(2.05,-3.73,.2,.29,.64,bronze)
  tile(3.51,-2.76,.16,.38,.45,light)
  tile(3.75,-2.13,.28,.93,.25,black)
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
 for side in [-1,1]:
  for j in range(5):
   box((side*.85,-1.5-.38*j,4.14+j*1.13),(.44,.23,.18),black,.018,(.21,0,0))
   box((side*.85,-1.63-.38*j,4.14+j*1.13),(.32,.05,.088),light if not j%3 else bronze,.012)
 export('fin'+str(i))

# Support vessel with two hollow induction wheels, a vertical folding foil
# interceptor, and a heavy carrier with twin booms around an open nose.
for name in ['weaver','phantom','lancer']:
 long=name=='lancer'
 hull(0,0,[(-4 if long else -3,.33,.49),(-1.2,1.55,1.15),(1,1.29,1.41),(3,.65,.61)],metal)
 hull(0,.69,[(-2.67,.29,.28),(-.5,1.02,1),(1.6,.86,.83),(2.52,.32,.31)],tint)
 hull(0,1.08,[(-2.13,.1,.14),(-.55,.62,.62),(.7,.45,.43)],glass)
 turbine(0,-2.77,0,.79)
 for s in [-1,1]:
  def panel(points,d,m):
   wing([(x*s,y,z) for x,y,z in points][::s],d,m,.045)
  if name=='weaver':
   panel([(.65,-1.4,0),(2.64,-.84,.15),(2.88,1.92,.15),(1,2.54,0)],.63,ivory)
   for j in range(12):
    a=j*pi/6
    for y,r,w,h,m in [(0,3,.96,1.62,black),(-.62,3.1,.74,.64,tint),(-1,3.1,.37,.19,ivory),(-1.12,2.72,.15,.21,light)]:
     box((4.7*s+r*sin(a),y,r*cos(a)),(r*.53,h,w),m,.055,(0,a,0))
   for j in range(3):
    a=j*2*pi/3
    conduit([(4.7*s,0,0),(4.7*s+2.8*sin(a),0,2.8*cos(a))],.16,bronze)
   turbine(s*4.7,-.65,0,.95)
  elif name=='phantom':
   for d in [-1,1]:
    def sail(points,mat,width):
     plate3([(s*x,y,d*z) for x,y,z in points],(.32*s*width,0,0),mat,.04)
    sail([(1,-1.5,.4),(3.4,-3.8,6.65),(2.3,1.82,4.02),(1,2.5,.42)],metal,1.7)
    sail([(1.34,-1.4,.6),(3.66,-3.57,6.46),(2.54,.44,4.28),(1.56,1.6,1)],tint,1)
    conduit([(1.14*s,-1.54,.4*d),(3.5*s,-3.88,6.68*d)],.104,light)
    for j in range(3):
     conduit([(s*(1.45+.22*j),-1.55-j*.2,d*(1.12+.58*j)),(s*(1.33+.22*j),.97-j*.2,d*(1.08+.58*j))],.13,bronze)
   turbine(s*1.56,-1.8,0,.72)
  else:
   panel([(.61,-2,.1),(4.38,-.94,.3),(5.62,2.76,.11),(.98,1.9,.1)],.87,black)
   panel([(1.05,-1.65,.57),(4.25,-.73,.76),(5.3,2.33,.62),(1.04,1.77,.61)],.3,ivory)
   x=s*3.9
   hull(x,0,[(-7.62,.37,.35),(-5,.83,.85),(-1.7,1.46,1.26),(2.82,1.18,1.25),(4,.83,.85)],tint)
   hull(x,.75,[(-5,.24,.18),(-1.88,.98,.81),(2.4,.87,.78),(3.6,.38,.19)],metal)
   for j in range(6):
    box((x,-2.14+j*.55,1.54),(1.29,.28,.18),ivory if j%3 else bronze,.035)
   turbine(x,-7.39,0,.63)
   conduit([(s*3.2,-5,.54),(s*2.6,-2,.62),(s*2.61,2.22,.69)],.11,light)
   panel([(4.33,-1.1,.3),(7.38,1.7,1.72),(6.42,3.13,1.42),(4.15,2.74,.28)],.48,metal)
   panel([(4.81,-.48,.73),(7.16,1.76,2),(5.23,1.42,1.2)],.18,tint)
  for j in range(4):box((s*1.26,-1.05+j*.45,.81),(.45,.23,.27),bronze,.026)
 export(name)
