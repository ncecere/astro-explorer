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
# Closed tapered armor plates, including vertical and canted surfaces.
def plate3(points,offset,m,b=.012):
 from mathutils import Vector
 a=[Vector(p) for p in points]
 d=Vector(offset)
 if (a[1]-a[0]).cross(a[2]-a[0]).dot(d)<0:a.reverse()
 n=len(a)
 faces=[list(reversed(range(n))),list(range(n,2*n))]
 faces.extend((j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n))
 geo=bpy.data.meshes.new('Armor')
 geo.from_pydata([tuple(p+d*k) for k in [-.5,.5] for p in a],[],faces)
 o=bpy.data.objects.new('Armor',geo)
 bpy.context.collection.objects.link(o)
 bpy.context.view_layer.objects.active=o
 finish(m,b).modifiers[-1].segments=2

def conduit(points,r,m,n=8):
 from mathutils import Vector
 path=[Vector(p) for p in points]
 axis=(path[1]-path[0]).normalized().orthogonal().normalized()
 verts=[];faces=[]
 for i,p in enumerate(path):
  tangent=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
  side=tangent.cross(axis).normalized()
  axis=side.cross(tangent).normalized()
  for j in range(n):
   a=2*pi*j/n
   verts.append(tuple(p+r*(axis*math.cos(a)+side*math.sin(a))))
   if i:
    k=i*n+j;l=i*n+(j+1)%n
    faces.append((k-n,l-n,l,k))
 faces.extend([list(reversed(range(n))),list(range(len(verts)-n,len(verts)))])
 geo=bpy.data.meshes.new('Manifold')
 geo.from_pydata(verts,[],faces)
 geo.materials.append(m)
 bpy.context.collection.objects.link(bpy.data.objects.new('Manifold',geo))

# Faceted fuselage loft with broad planar decks and a narrow keel.
def chine(sections,m):
 verts=[];faces=[]
 for i,(y,w,b,t) in enumerate(sections):
  for j,(u,h) in enumerate([(1,.46),(.91,.71),(.55,1),(-.55,1),(-.91,.71),(-1,.46),(-.61,.07),(0,0),(.61,.07)]):
   verts.append((u*w,y,b+h*(t-b)))
   if i:
    k=i*9+j;l=i*9+(j+1)%9;faces.append((k-9,k,l,l-9))
 faces.extend([tuple(range(9)),tuple(reversed(range(len(verts)-9,len(verts))))])
 geo=bpy.data.meshes.new('Chine')
 geo.from_pydata(verts,[],faces)
 o=bpy.data.objects.new('Chine',geo)
 bpy.context.collection.objects.link(o)
 bpy.context.view_layer.objects.active=o
 finish(m,.018).modifiers[-1].segments=2
def build_ship():
 red=material('Cobalt',(.024,.135,.46),.34)
 chine([(-1.52,.57,-.28,.34),(-.46,1.43,-.42,.48),(.57,1.47,-.37,.51),(1.44,.77,-.30,.43),(2.49,.52,-.22,.32),(3.62,.281,-.132,.165),(3.93,.11,-.054,.03)],ivory)
 chine([(1.21,.76,-.315,.18),(2.58,.51,-.25,.107),(3.64,.28,-.159,.046),(3.99,.087,-.06,.017)],black)
 chine([(.26,.51,.36,.51),(.89,.483,.36,.705),(1.83,.39,.29,.578),(2.47,.284,.286,.313)],black)
 chine([(.45,.454,.47,.544),(.935,.431,.46,.729),(1.84,.35,.39,.59),(2.395,.239,.317,.348)],glass)
 for y,w,z in [(.91,.431,.728),(1.73,.371,.614)]:
  conduit([(-w,y,.448),(-w*.56,y,z),(w*.56,y,z),(w,y,.448)],.021,metal)
 chine([(2.65,.49,-.214,.307),(2.93,.429,-.196,.267)],red)
 chine([(2.99,.414,-.189,.258),(3.034,.406,-.18,.251)],red)
 for s in [-1,1]:
  def armor(poly,m,d=.05):plate3([(s*u,v,h) for u,v,h in poly],(0,0,d),m)
  armor([(.34,.71,.502),(.78,.96,.424),(.416,2.36,.304),(.215,2.47,.315)],ivory)
  armor([(.49,.22,.51),(1.34,.44,.36),(1.62,.08,.219),(1.24,1.1,.22),(.64,1.57,.331)],ivory)
  armor([(.46,.31,.513),(.94,.21,.476),(.744,1.02,.456),(.495,1.29,.421)],red)
  armor([(.41,1.6,.406),(.61,1.64,.337),(.349,2.1,.363)],black,.026)
  armor([(.66,.67,.475),(1.19,.55,.399),(1.09,.794,.344),(.743,1.061,.433)],black,.04)
  for j in range(3):
   u=.77+.10*j
   conduit([(s*u,.625,.495-j*.017),(s*(u-.024),.9-j*.052,.458-j*.02)],.017,metal)
  # Forward swept outriggers with a stepped ceramic casing.
  hull(s*2.92,-.122,[(-1.66,.127,.13),(-.95,.209,.194),(.09,.18,.133),(.59,.116,.093)],ivory)
  tube(s*2.92,.54,-.122,.13,.23,red,24)
  tube(s*2.92,.67,-.122,.092,.047,black,20)
  tube(s*2.92,.71,-.122,.047,.03,light,16)
  armor([(2.73,-.92,.06),(2.84,.132,.013),(3.02,.132,.014),(3.11,-1.1,.051)],red)
  armor([(1.27,.741,.152),(2.81,-.194,-.04),(2.82,-.86,-.076),(1.34,.11,.14)],ivory,.105)
  armor([(1.46,.575,.209),(2.8,-.283,.021),(2.8,-.401,.021),(1.46,.445,.211)],red,.024)
  armor([(1.46,-.39,.156),(1.87,-.56,.128),(1.86,-.65,.126),(1.46,-.493,.163)],red,.023)
  armor([(.36,-.28,.484),(.69,-.17,.472),(.64,.59,.481),(.331,.94,.506)],ivory)
  armor([(.27,-.63,.455),(.314,.291,.526),(.18,.445,.516),(.14,-.61,.47)],metal)
 for r,h,z,m in [(.286,.088,.509,black),(.235,.064,.558,metal),(.191,.032,.599,black),(.137,.016,.618,light),(.108,.024,.63,metal)]:
  bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=r,depth=h,location=(0,-.066,z))
  finish(m,.007)
 box((0,-1.03,.39),(.65,.88,.14),red)
 for i in range(5):box((0,-.82-i*.12,.465),(.45,.066,.03),black)
 box((0,-1.52,0),(.88,.1,.45),black)
 for s in (-1,1):
  # Swept torque box, stepped leading edge and independent outboard flaps.
  def foil(outline,z,d,m):
   plate3([(s*u,v,z-.105*(u-1.45)) for u,v in outline],(0,0,d),m)
  foil([(.48,1.02),(1.39,.79),(3.18,-.92),(3.1,-1.69),(2.26,-1.48),(.58,-.82)],0,.165,black)
  foil([(.69,1),(1.39,.725),(3.13,-.92),(2.98,-1.03),(1.36,.32),(.79,.42)],.071,.105,metal)
  foil([(1.25,.32),(2.35,-.56),(2.14,-1.07),(1.28,-.79)],.116,.083,ivory)
  foil([(2.41,-.61),(3.08,-1.12),(3,-1.49),(2.23,-1.11)],.11,.082,red)
  foil([(1.32,-.85),(2.16,-1.123),(2.05,-1.45),(1.32,-1.34)],.071,.105,red)
  foil([(2.2,-1.14),(2.97,-1.53),(2.95,-1.87),(2.13,-1.52)],.046,.12,ivory)
  for j in range(5):
   u=1.58+.118*j
   v=-.19-.099*j
   h=.163-.105*(u-1.45)
   box((s*u,v,h),(.062,.42,.038),black,.006,(0,.105*s,-.30*s))
   box((s*u,v-.07,h+.022),(.031,.25,.022),metal,.003,(0,.105*s,-.30*s))
  # Twin rails surround a recessed gap behind each hinge.
  for u in [1.63,2.14,2.68]:
   v=-1.14-(u-1.63)*.33
   box((s*u,v,.113-.105*(u-1.45)),(.068,.49,.062),metal,.009,(0,.105*s,0))
  # Raked wingtip sails rise clear of the trailing edge.
  def sail(coords,m,d):
   plate3([(s*(3.055+.44*z),y,z) for y,z in coords],(d,0,0),m)
  sail([(-.73,-.17),(-1.16,.15),(-1.84,.51),(-2.09,.51),(-1.69,-.18)],metal,.09)
  sail([(-.91,-.095),(-1.74,.423),(-1.975,.427),(-1.63,-.093)],red,.105)
  sail([(-1.51,.26),(-1.75,.43),(-1.82,.43),(-1.59,.26)],ivory,.114)
  hull(s*3.02,-.138,[(-2.02,.081,.081),(-1.67,.143,.15),(-.86,.117,.112),(-.47,.047,.041)],metal)
  tube(s*3.02,-2.01,-.138,.094,.1,black,20)
  tube(s*3.02,-2.071,-.138,.065,.036,light,16)
  x=s*1.04
  tube(x,-.42,.035,.405,2.58,black)
  hull(x,.04,[(-1.39,.49,.49),(-.92,.53,.53),(.34,.443,.434),(.82,.317,.264)],ivory)
  tube(x,-.95,.04,.505,.26,red)
  for y,r,l,m in [(-1.51,.447,.24,metal),(-1.7,.398,.23,black),(-1.83,.35,.09,metal),(-1.89,.30,.055,black),(-1.93,.236,.04,light)]:tube(x,y,.04,r,l,m)
  plate3([(s*(.68+z*.38),y,z) for y,z in [(-.06,.428),(-.96,1.03),(-1.45,1.05),(-1.32,.375)]],(.115,0,0),ivory)
  box((s*.995,-1.06,1.025),(.114,.78,.17),red,.018,(-.45,s*.36,0))
  box((s*.26,-1.59,.04),(.26,.04,.06),light)
  for j in range(16):
   a=2*pi*j/16
   box((x+.409*math.sin(a),-1.68,.04+.409*math.cos(a)),(.056,.24,.044),metal,.009,(0,a,0))
  for j in range(3):
   tube(x,-1.42-j*.065,.04,.458,.026,black)
  box((s*.87,-1.26,.8),(.11,.038,.043),light,.008)
  tube(x,-1.952,.04,.143,.022,metal)
  tube(x,-1.969,.04,.117,.023,light)

 brass=material('Copper',(.77,.32,.058),.69)
 for s in [-1,1]:
  x=s*1.04
  # Removable nacelle shells with open service channels down both flanks.
  for face in [-1,1]:
   def shell(poly,mat,depth=.046):
    plate3([(x+face*(.491+.049*(-y-.64)-.24*abs(z-.04)),y,z) for y,z in poly],(depth,0,0),mat)
   shell([(-1.32,.11),(-1.25,.3),(-.72,.36),(-.27,.24),(-.39,.12)],ivory)
   shell([(-.32,.11),(-.19,.26),(.45,.22),(.72,.096)],red)
   for j in range(2):
    z=.168+j*.067
    conduit([(x+face*r,y,z+dz) for r,y,dz in [(.32,-1.78,-.08),(.48,-1.44,.0),(.51,-1.18,.01),(.482,-.79,.015),(.463,-.46,.0),(.37,-.31,-.06)]],.022,brass if j==0 else metal)
   for y in [-1.21,-.84,-.54]:
    box((x+face*(.48-.059*(y+.8)),y,.205),(.073,.049,.171),black,.009)
  # Split thermal shields leave the copper ignition ring visible.
  for k in range(8):
   a=k*pi/4
   def arc(y,r,t):return (x+r*math.sin(a+t),y,.04+r*math.cos(a+t))
   plate3([arc(-1.44,.476,-.32),arc(-1.44,.476,.32),arc(-1.82,.43,.23),arc(-1.82,.43,-.23)],(.033*math.sin(a),0,.033*math.cos(a)),ivory if k%2==0 else metal,.007)
   conduit([arc(-1.45,.492,0),arc(-1.77,.455,0),arc(-1.907,.37,0)],.014,brass)
  # Reinforced cheeks and trailing cockpit fairing.
  conduit([(s*.445,-1.52,.24),(s*.455,-1.02,.356),(s*.38,-.42,.419),(s*.36,-.08,.51)],.034,brass)
  plate3([(s*.374,-.4,.385),(s*.354,-1.52,.30),(s*.325,-1.66,.145),(s*.55,-1.39,.235)],(0,0,.077),ivory)
  # Turbine bell, articulated nozzle leaves and an annular ignition strip.
  for j in range(18):
   a=2*pi*j/18
   box((x+.337*math.sin(a),-1.892,.04+.337*math.cos(a)),(.092,.232,.048),metal if j%3 else brass,.009,(0,a,0))
   box((x+.282*math.sin(a),-1.948,.04+.282*math.cos(a)),(.05,.026,.022),light,.004,(0,a,0))
  for j in range(2):
   tube(x,-1.58-.19*j,.04,.434,.032,brass,48)
  # Intake vanes, service hatches and inspection stripes.
  for j in range(7):
   box((x,-.64+j*.083,.54-j*.003),(.34,.056,.059),black,.009,(.12,0,0))
   box((x,-.64+j*.083,.574-j*.003),(.31,.018,.012),metal,.003)
  for j in [-1,1]:
   box((x+j*.214,-.34,.527),(.037,.79,.062),brass,.008)
   box((x+j*.31,-.4,.452),(.057,.89,.066),metal,.012)
  for j in range(3):
   tube(x,.26+j*.085,.04,.465-.005*j,.021,red if j==1 else black,36)
  tube(x,.82,.04,.21,.12,metal,32)
  tube(x,.89,.04,.159,.04,black,32)
  tube(x,.917,.04,.087,.018,brass,24)
  # Aft heat exchangers and slotted stabilizers.
  for j in range(5):
   box((s*.996,-1.18+j*.065,.899+j*.005),(.125,.034,.058),black,.006,(-.48,.34*s,0))
  box((s*.507,-1.543,.038),(.12,.19,.426),metal,.028)
  for j in range(4):box((s*.507,-1.643,-.10+j*.09),(.08,.023,.036),brass,.005)

 box((0,-1.562,.035),(.71,.086,.23),metal,.028)
 for i in range(7):box((-.25+.083*i,-1.615,.04),(.053,.036,.13),light if i in (1,5) else black,.008)

if __name__=='__main__':
 build_ship()
 bpy.ops.export_scene.gltf(filepath=os.path.join(os.environ.get('ECHOFALL_MODELS',os.path.abspath('models')),'skiff.glb'),export_apply=True)
