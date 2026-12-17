"""Astral court • metre coordinates in runtime Y-up space."""
from pathlib import Path
from math import sin, cos, tau, pi, sqrt
from mathutils import Vector
import random
import json
import bpy

root = Path(__file__).resolve().parents[2]
spec = json.loads((root/'assets/briefs/astral.json').read_text(encoding='utf8'))
assert bpy.app.background and Path(bpy.data.filepath).name == 'future_courtyard_v004_export.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(spec['seed'])
rand = random.uniform
palette = dict(
    shell='fff0cf', pale='e2c49a', jade='267879', deep='113643', sea='23616c',
    ink='132635', leaf='338879', bud='92c78c', ivory='fff5dd', brass='be7734',
    gold='ffbd54', light='ffdf82', star='ffefb4', cyan='64ffea', rose='e55663',
    petal='ff9891', peach='ffcec0', wine='a63155', bark='653641', amber='ff9d26',
    orbit='ffe197', axis='7dfbf1', flame='ffffce', tile='d5c3ae', water='2d978e')
# One static mesh per finish. Moving parts have independent pivots.
parts = {key:([],[]) for key in palette}
V = Vector
def mesh(k, pts, polys):
    vs, fs = parts[k]
    n = len(vs)
    vs.extend(pts)
    fs.extend(tuple(n+i for i in f) for f in polys)

def strip(k, rows, closed=False):
    m = len(rows[0])
    mesh(k, [v for row in rows for v in row],
         [(i*m+j, i*m+(j+1)%m, (i+1)*m+(j+1)%m, (i+1)*m+j)
          for i in range(len(rows)-1) for j in range(m if closed else m-1)])

def beam(k, a, b, r, end=None, n=7):
    a, b = V(a), V(b)
    t = (b-a).normalized()
    u = t.orthogonal().normalized()
    v = t.cross(u)
    strip(k, [[p+(u*cos(i*tau/n)+v*sin(i*tau/n))*s for i in range(n)]
              for p,s in [(a,r),(b,r if end is None else end)]], True)

def polar(x,y,z,r,a):
    return V((x+cos(a)*r, y, z+sin(a)*r))

def lathe(k,x,z,profile,n=64,a=0,arc=tau):
    strip(k, [[polar(x,h,z,r,a+i*arc/n) for i in range(n+1)] for r,h in profile])

def rim(k,x,y,z,r,w,h,n=64,a=0,arc=tau):
    lathe(k,x,z,[(r-w,y),(r,y),(r,y+h),(r-w,y+h),(r-w,y)],n,a,arc)

def deck(x,z,r):
    lathe('deep',x,z,[(r-.75,-1),(r,-.23),(r,-.03)])
    rim('gold',x,-.18,z,r+.03,.12,.055)
    rim('light',x,-.085,z,r+.03,.1,.035)
    rim('brass',x,-.02,z,r,.43,.04)
    rim('cyan',x,.02,z,r-.24,.055,.01)
    for j in range(32):
        lathe('shell' if j%2 else 'tile',x,z,[(.1,0),(r-.42,0)],3,j*pi/16,pi/16)
    rim('jade',x,.007,z,r-1,.26,.014)
    rim('gold',x,.025,z,r-1.08,.045,.01)

def block(k,x,y,z,w,h,d):
    pts = [(x+i*w/2,y+j*h,z+l*d/2) for j in [0,1] for i,l in [(-1,-1),(-1,1),(1,1),(1,-1)]]
    mesh(k,pts,[(4,5,6,7),(3,2,1,0)]+[(i,(i+1)%4,4+(i+1)%4,i+4) for i in range(4)])

def jewel(k,x,y,z,w,h,d=None,n=7):
    d = w if d is None else d
    # Faceted crown, triangulated offsets
    rows = []
    for j,(level,r) in enumerate([(-1,.02),(-.45,.88),(.39,1),(1,.04)]):
        rows.append([(x+w*r*cos(i*tau/n+j*.46),y+h*level,z+d*r*sin(i*tau/n+j*.46)) for i in range(n)])
    strip(k,rows,True)

def lamp(x,z,s=1):
    for k,h,r,t,b in [('ink',0,.25,.45,.18),('gold',.45,.21,.12,.23),('light',.57,.16,.52,.14),
                      ('brass',1.09,.26,.12,.17),('gold',1.21,.12,.23,.009)]:
        beam(k,(x,h*s,z),(x,(h+t)*s,z),r*s,b*s,8)

def road(x,z,w,length,along=True):
    def slab(k,u,h,v,a,b,c):
        if along:
            block(k,x+u,h,z+v,a,b,c)
        else:
            block(k,x+v,h,z+u,c,b,a)
    slab('deep',0,-.48,0,w,.44,length)
    for sign in [-1,1]:
        slab('brass',sign*(w/2-.25),-.12,0,.5,.12,length)
        slab('light',sign*(w/2-.36),0,0,.064,.009,length)
        slab('gold',sign*(w/2-.65),-.04,0,.06,.036,length)
        slab('jade',sign*(w/2-.88),-.04,0,.3,.039,length)
    for i in range(length):
        slab('shell' if i%3 else 'tile',0,-.045,i-length/2+.5,w-.98,.036,.978)
    for i in range(1,length,4):
        for sign in [-1,1]:
            u,v = sign*(w/2-.16),i-length/2
            lamp(x+(u if along else v),z+(v if along else u),.8)

road(0,24,6,32)
road(0,-3,5,10)
for s in [-1,1]:
    road(13*s,6,4,12,False)
    road(13*s,-12,4,12,False)
    road(22*s,-4,4,10)
    deck(22*s,6,7)
    deck(22*s,-12,5)
deck(0,6,8)
deck(0,-12,8)
# Compass rose
for r in [1.6,2,3.9,4.4,5.2]:
    rim('jade',0,.015,6,r,.18,.008)
    rim('gold',0,.024,6,r,.052,.008)
for i in range(32):
    a=i*tau/32
    mesh('brass' if i%2 else 'deep',[polar(0,.026,6,r,a+o) for o,r in
         [(0,1.9),(.09,2.6),(0,3.6 if i%2 else 5),(-.09,2.6)]],[(0,1,2,3)])
for i in range(8):
    a=i*tau/8
    beam('cyan',polar(0,.035,6,2.3,a),polar(0,.035,6,4.7,a),.05,.001,4)
# The heliostat
Z = -12
for j in range(5):
    r=4.6-j*.42
    rim('deep' if j%2 else 'pale',0,j*.32,Z,r,2.4,.32)
    rim('gold',0,j*.32+.26,Z,r+.01,.1,.06)
lathe('jade',0,Z,[(2.55,1.6),(1.22,4.6),(1.07,7),(1.44,8),(2.9,9.4),(2.95,9.6),(.04,10)])
for y,r in [(1.6,2.56),(4.57,1.26),(7.2,1.24),(8,1.51),(9.35,3),(10.45,3.43),(11.05,3.16)]:
    rim('gold',0,y,Z,r,.18,.11)
    rim('light',0,y+.11,Z,r,.13,.043)
# Swept lancets and curved flying buttresses
def blade(x,z,a,stages,finish):
    rows=[]
    for r,y,w,d in stages:
        rows.append([polar(x,y,z,r+t*d,a+o*w/max(.1,r)) for o,t in [(0,1),(1,0),(0,-1),(-1,0)]])
    strip(finish,rows,True)
    for p,q in zip(rows,rows[1:]):
        beam('gold',p[0],q[0],.058,.043,5)
        beam('light',p[2],q[2],.045,.036,5)
for i in range(12):
    a=tau*(i+.5)/12
    blade(0,Z,a,[(4.4,.3,.72,.48),(3,2,.72,.51),(2,5,.48,.31),(2.1,7,.38,.41),
                 (3.1,9,.57,.5),(4.45,10.8,.53,.47),(5.45,14,.015,.01)],'shell')
    if i%3==1:
        continue
    blade(0,Z,a,[(6.85,0,.54,.6),(6,2,.55,.36),(4.1,4.4,.28,.26),(3,6.2,.21,.11),(2.29,7.5,.01,.01)],'ivory')
for i in range(8):
    a=tau*(i+.5)/8
    blade(0,Z,a,[(1.2,24,.01,.01),(2.6,26,.64,.35),(2.1,28,.55,.31),(.94,31,.27,.28),(.22,36,.02,.015)],'ivory')
    blade(0,Z,a,[(3,25,.04,.03),(3.9,27,.36,.27),(4.4,30,.01,.01)],'jade')
for y,r in [(25,2),(26.7,3.8),(27,3.5),(30,1.87),(32,1),(35,.54)]:
    rim('gold',0,y,Z,r,.19,.125)
    rim('light',0,y+.13,Z,r,.11,.055)
jewel('flame',0,19,Z,2.54,2.54,n=26)
jewel('star',0,36.65,Z,.21,.77)
for k,rad,tilt,angle in [('orbit',7.9,1.09,.57),('brass',7.65,1.09,.57),
                         ('axis',6.43,1.14,-.73),('gold',6.12,1.14,-.73),('light',4,.52,1.26)]:
    def point(t,r):
        u,v = r*cos(t),r*sin(t)
        return (cos(angle)*u-sin(angle)*v*cos(tilt),19+sin(angle)*u+cos(angle)*v*cos(tilt),Z+v*sin(tilt))
    for j in range(96):
        beam(k,point(j*tau/96,rad),point((j+1)*tau/96,rad),.088 if k in ('axis','orbit','light') else .113,n=6)
        if k=='orbit' and j%4==0:
            beam(k,point(j*tau/96,rad),point(j*tau/96,rad+.48),.063,.021,4)
        if k=='axis' and j%16==0:
            jewel(k,*point(j*tau/96,rad),.29,.29)

def tree(x,z,s,warm=False):
    def pos(dx,h,dz):
        return V((x+s*dx,s*h,z+s*dz))
    trunk=[pos(0,0,0),pos(-.15,1,0),pos(.25,1.8,.14),pos(.1,2.65,.04)]
    for i in range(3):
        beam('bark',trunk[i],trunk[i+1],s*(.32-i*.065),s*(.26-i*.065))
    for j in range(8):
        a=j*2.4
        radius=rand(1.6,2.35)*(1-j*.087)
        h=2.18+j*.31+rand(-.18,.17)
        end=polar(x,h*s,z,radius*s,a)
        knot=polar(x,(h-.81)*s,z,radius*s*.77,a+.25)
        beam('bark',trunk[1+j//4],knot,.14*s,.091*s,5)
        beam('bark',knot,end,.095*s,.052*s,5)
        for i in range(4):
            pt=end+V((rand(-.77,.77),rand(-.17,.33),rand(-.65,.65)))*s
            size=s*rand(.47,.98)
            key=random.choice(('gold','amber','pale') if warm else ('rose','peach','petal','petal','wine'))
            jewel(key,*pt,size,size*.57,size*.81,5)

def pinnacle(x,z,s):
    for i in range(5):
        a=i*tau/5
        blade(x,z,a,[(r*s,y*s,w*s,d*s) for r,y,w,d in
             [(3,-1,1.8,.5),(2.3,3,1.5,.52),(1.59,10,1.1,.58),(1.19,14,.62,.37),(.21,19,.012,.01)]],'shell')
    for j in range(5):
        a=(j+.5)*tau/5
        beam('jade',polar(x,-1,z,2.8*s,a),polar(x,14*s,z,1.05*s,a),.66*s,.16*s)
        beam('cyan',polar(x,-1,z,3.5*s,a),polar(x,14*s,z,1.24*s,a),.068*s,.037*s)
    for h,r in [(1,3.5),(10,2.5),(13,2.16),(14,2.08)]:
        rim('brass',x,h*s,z,r*s,.32*s,.17*s,24)
    jewel('cyan',x,19*s,z,.22*s,1.21*s)
for sign in [-1,1]:
    X=sign*22
    # Open lotus pavilions
    for j in range(8):
        a=tau*(j+.5)/8
        pt=polar(X,0,6,5.81,a)
        beam('jade',pt,pt+V((0,5.5,0)),.31,.148)
        for y in [.09,.53,4.8,5.3]:
            beam('gold',pt+V((0,y,0)),pt+V((0,y+.14,0)),.36,.32)
        blade(X,6,a,[(.35,11,.1,.06),(2.1,7.44,.84,.47),(4,6,1.63,.63),
                     (6,5.55,2.44,.62),(7.48,6,1.94,.38),(9.25,8.1,.02,.02)],'jade' if j%2 else 'shell')
        beam('brass',pt+V((0,3.41,0)),polar(X,5.63,6,3.67,a),.1,.28)
    for y,r in [(5.25,6.17),(5.52,6.55),(6.8,3.6),(8.24,1.97)]:
        rim('brass',X,y,6,r,.26,.18,40)
        rim('light',X,y+.18,6,r,.14,.057,40)
    jewel('star',X,11,6,.35,1.46)
    tree(X+sign*2,7,.96,sign<0)
    tree(X+sign*2,-13,1.38,sign>0)
    for x,z,s in [(10,22,1.25),(9,1,1.11),(18,-20,1.61),(28,15,1.56),(11,-26,1.46),(32,-6,1.1)]:
        x*=sign
        lathe('jade',x,z,[(2,-1),(3,.24),(.02,.24)],26)
        rim('brass',x,.16,z,3.06,.32,.22,26)
        tree(x,z,s,sign<0 and z<5)
    for x,z,s in [(35,-21,1.42),(17,-38,.79),(33,24,.88),(47,6,1.04),(7,-47,.93)]:
        pinnacle(sign*x,z,s)
    # Elevated arcade in perspective
    for j in range(9):
        z=-32+6*j
        pt=V((sign*32,-1,z))
        beam('shell',pt,pt+V((0,9,0)),.79,.34)
        for i in [-1,1]:
            prev=pt+V((0,5,0))
            for f in range(1,7):
                a=f*pi/12
                cur=pt+V((0,4.22*sin(a)+5,i*3*(1-cos(a))))
                beam('pale',prev,cur,.43,.43,5)
                prev=cur
    block('jade',32*sign,8.2,-8,3,.65,54)
    block('gold',32*sign,8.83,-8,3.1,.2,54)
    for j in range(60):
        x=sign*rand(4,18)
        z=rand(11,34)
        for i in range(3):
            jewel(random.choice(('leaf','bud','jade')),x+rand(-.33,.33),-.46,z+rand(-.33,.33),.42,.046,.32,5)
        if j%2:
            jewel('petal',x,-.3,z,.24,.22,.21,6)
            jewel('light',x,-.2,z,.13,.17,.13,5)
# A pair of open, swept solar sails bridges the skyline behind the gardens.
for sign in [-1,1]:
    for layer in range(2):
        prev=None
        for j in range(33):
            u=j/32
            h=1+sin(pi*u)**.72*(12+layer*4)+6*u
            x=sign*(5+u*26+layer*3)
            z=-19-5*sin(pi*u)-5*layer
            q=[(x,h,z+1),(x,h+.74,z),(x,h,z-1),(x,h-.48,z)]
            if prev:
                strip('shell' if not layer else 'jade',[prev,q],True)
                beam('gold',q[0],prev[0],.12,n=5)
                beam('light',q[3],prev[3],.074,n=4)
            if j%3==0:
                beam('gold',(x,h-.34,z),(x,h-1.42,z),.033,n=4)
                jewel('star',x,h-1.58,z,.11,.31,n=4)
            prev=q
        if layer==0:
            beam('jade',(x,-1,z),(x,h,z),1.22,.69)
    for i in range(20):
        a=rand(-pi,pi)
        r=rand(62,110)
        x=sign*abs(r*cos(a))
        z=r*sin(a)
        h=rand(5,24)
        w=rand(1.3,3.4)
        beam('sea',(x,-2,z),(x,h,z),w,w*.67,6)
        beam('pale',(x,h,z),(x,h+w*1.7,z),w*.69,.012,6)
        for j in range(3):
            rim('light',x,h-j*.86,z,w*.76,.3,.16,7)
# Faceted foothills, concentric lake edge, and lotus leaves on the planters.
for j in range(70):
    a=j*tau/70
    pt=polar(0,-3,0,rand(102,130),a)
    peak=pt+V((rand(-9,9),rand(13,41),rand(-14,14)))
    beam(random.choice(('sea','deep','jade')),pt,peak,rand(14,32),.02,7)
for sign in [-1,1]:
    for x,z in [(10,22),(9,1),(18,-20),(28,15),(11,-26),(32,-6)]:
        x*=sign
        for j in range(38):
            a=j*2.4
            p=polar(x,.22,z,rand(.65,2.64),a)
            q=p+V((cos(a)*.53,rand(.32,.97),sin(a)*.53))
            beam(random.choice(('leaf','bud','jade')),p,q,.24,.01,4)
            if j%4==0:
                jewel('rose' if j%8 else 'peach',*q,.26,.18,n=4)
# Fine petals at the canopy edge, clustered by branch.
for vs,fs in [parts[k] for k in ('wine','rose','petal','amber')]:
    crowns=vs[10::40]
    for p in crowns:
        for i in range(3):
            x,y,z=p
            jewel(random.choice(('peach','petal','rose') if vs is not parts['amber'][0] else ('amber','gold')),
                  x+rand(-.34,.34),y+rand(.03,.31),z+rand(-.25,.25),rand(.14,.39),.17,.25,4)
block('water',0,-.6,0,360,.1,360)
for name,(vs,fs) in parts.items():
    if not vs:
        continue
    origin=V((0,19,Z)) if name in ['orbit','axis','flame'] else V((0,0,0))
    data=bpy.data.meshes.new('ENV_'+name)
    data.from_pydata([(x,-z,y) for x,y,z in (V(p)-origin for p in vs)],[],fs)
    data.update()
    if name in {'orbit','axis','light','brass','gold','flame','cyan'}:
        for polygon in data.polygons:
            polygon.use_smooth=True
    ob=bpy.data.objects.new(data.name,data)
    ob.location=(origin.x,-origin.z,origin.y)
    bpy.context.collection.objects.link(ob)
    material=bpy.data.materials.new(name)
    rgb=bytes.fromhex(palette[name])
    material.diffuse_color=tuple((c/255)**2.2 for c in rgb)+(1,)
    material.use_nodes=True
    shader=next(node for node in material.node_tree.nodes if node.type=='BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value=material.diffuse_color
    shader.inputs['Roughness'].default_value=.55
    data.materials.append(material)
out=root/'build/candidates'
out.mkdir(parents=True,exist_ok=True)
(out/'.gdignore').touch()
number=1
while (out/f'astral_v{number:03}.blend').exists():
    number+=1
bpy.ops.wm.save_as_mainfile(filepath=str(out/f'astral_v{number:03}.blend'))
bpy.ops.export_scene.gltf(filepath=str(out/'astral.glb'),export_format='GLB',export_yup=True,
                          export_cameras=False,export_lights=False,export_animations=False)
print('MODEL', sum(sum(len(face)-2 for face in fs) for vs,fs in parts.values()),
      (out/'astral.glb').stat().st_size)
