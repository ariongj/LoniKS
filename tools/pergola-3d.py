"""The 3D film in the "Brenda pergoles" section, rendered with Blender Cycles.

    pip install bpy                                   (Blender as a Python module)
    python pergola-3d.py n=127 w=1600 s=44 o=wide      127 wide frames for computers
    python pergola-3d.py n=79 w=720 s=44 o=tall tall=1    79 tall frames for phones

Each run writes f00.png, f01.png ... and pts.json, the place of every part in
each frame. tools/pergola-pack.py turns them into assets/pergola and js/pergola-3d.js.
A simplified model after Loni's catalogue render, not a construction drawing.
"""
import bpy, math, sys, json, random
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
arg=dict(a.split('=') for a in sys.argv[1:])
W,D,H=4.0,3.8,2.55          # louvres run along x
BW,BH=.12,.24               # beam
P=.13                       # post
N=24
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection

def mat(name,base,rough,metal=0,noise=0,emit=None,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    b.inputs['Base Color'].default_value=(*base,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.25
    if emit: b.inputs['Emission Color'].default_value=(*emit[0],1); b.inputs['Emission Strength'].default_value=emit[1]
    if noise:   # fine powder-coat texture
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=900; t.inputs['Detail'].default_value=2
        c=n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'],t.inputs['Vector'])
        u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=noise; u.inputs['Distance'].default_value=.0006
        l.new(t.outputs['Fac'],u.inputs['Height']); l.new(u.outputs['Normal'],b.inputs['Normal'])
    return m
RAL=mat('ral7016',(.040,.050,.058),.42,0,.35)
RAW=mat('alu',(.78,.78,.77),.32,1)
BLK=mat('black',(.012,.012,.013),.45)
LED=mat('led',(1,.86,.62),.4,0,0,((1,.72,.38),9))
RED=mat('red',(.62,.018,.025),.4)
FLR=mat('floor',(.80,.775,.735),.75)

def extr(name,loops,length,m,bev=.0025,capm=None):
    """2D loops (outer first, then holes) extruded along local z, centred."""
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'
    for lp in loops:
        s=c.splines.new('POLY'); s.points.add(len(lp)-1); s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,lp): p.co=(x,y,0,1)
    c.extrude=length/2-bev; c.bevel_depth=bev; c.bevel_resolution=1; c.offset=-bev
    c.materials.append(m)
    o=bpy.data.objects.new(name,c); col.objects.link(o); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    for p in me.polygons: p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(22))
    o=bpy.data.objects.new(name,me); col.objects.link(o); return o
def box(name,s,m,bev=.004):
    import bmesh
    me=bpy.data.meshes.new(name); b=bmesh.new(); bmesh.ops.create_cube(b,size=1); bmesh.ops.scale(b,vec=s,verts=b.verts)
    if bev: bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=2,affect='EDGES')
    b.to_mesh(me); b.free(); me.materials.append(m); o=bpy.data.objects.new(name,me); col.objects.link(o); return o
def cyl(name,r,L,m,axis='X'):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=L); o=bpy.context.object; o.name=name; o.data.materials.append(m)
    b=o.modifiers.new('b','BEVEL'); b.width=min(.003,r/5); b.segments=2; b.limit_method='ANGLE'
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    if axis=='X': o.rotation_euler=(0,math.pi/2,0)
    if axis=='Y': o.rotation_euler=(math.pi/2,0,0)
    return o
rect=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
t=.005
# Beam section: hollow box with an inner web and a gutter lip on the inside (+x = inside)
def beamloops(s=1):
    out=[(-BW/2,-BH/2),(BW/2+.075,-BH/2),(BW/2+.075,-BH/2+.05),(BW/2+.069,-BH/2+.05),(BW/2+.069,-BH/2+.007),(BW/2,-BH/2+.007),(BW/2,BH/2),(-BW/2,BH/2)]
    holes=[rect(-BW/2+t,-BH/2+t,BW/2-t,-.012),rect(-BW/2+t,-.006,BW/2-t,BH/2-t)]
    lo=[out]+holes
    return [[(x*s,y) for x,y in L][::(1 if s>0 else -1)] for L in lo]
zb=H-BH/2
parts={}; SIDE={}
def reg(o,group,loc,rot=None):
    if rot is not None: o.rotation_mode='XYZ'; o.rotation_euler=rot
    o.location=loc; parts.setdefault(group,[]).append((o,Vector(loc),Vector(o.rotation_euler))); return o
# beams along y (left/right)
for s in(-1,1):
    o=extr('by%d'%s,beamloops(-s),D-2*BW,RAL); reg(o,'frame',(s*(W/2-BW/2),0,zb),(math.pi/2,0,0)); SIDE[o.name]=('x',s)
for s in(-1,1):
    o=extr('bx%d'%s,beamloops(1),W,RAL); reg(o,'frame',(0,s*(D/2-BW/2),zb),(math.pi/2,0,-s*math.pi/2)); SIDE[o.name]=('y',s)
    for e in(-1,1):
        c=box('cap',(.004,BW,BH),RAL,.0015); reg(c,'frame',(e*(W/2+.001),s*(D/2-BW/2),zb)); SIDE[c.name]=('y',s)
# posts
for sx in(-1,1):
    for sy in(-1,1):
        q=P/2
        o=extr('post',[rect(-q,-q,q,q),rect(-q+t,-q+t,-.003,-.003),rect(.003,-q+t,q-t,-.003),rect(-q+t,.003,-.003,q-t),rect(.003,.003,q-t,q-t)],H-BH-.012,RAL)
        x,y=sx*(W/2-q),sy*(D/2-q)
        reg(o,'post',(x,y,(H-BH)/2+.006)); SIDE[o.name]=(sx,sy)
        b=box('base',(P+.03,P+.03,.012),RAL,.002); reg(b,'post',(x,y,.006)); SIDE[b.name]=(sx,sy)
# louvres: flat top, curved belly
bw=.176; prof=[]
for i in range(13): a=i/12; prof.append((-bw/2+a*bw,.010-.004*math.cos((a-.5)*math.pi)*-1))
for i in range(1,12): a=i/12; prof.append((bw/2-a*bw,.006-.030*math.sin(a*math.pi)**.8))
prof=prof[::-1]
Lw=W-2*BW-.09; y0=-(D/2-BW-.17); y1=D/2-BW-.30; pitch=(y1-y0)/(N-1)
louv=[]
for i in range(N):
    o=extr('l%d'%i,[prof],Lw,RAL,.0015); reg(o,'louvre',(0,y0+i*pitch,H-.075),(math.pi/2,0,math.pi/2)); louv.append(o)
# motor on the back beam (y+), parallel to the louvres
my=D/2-BW-.09; mz=H-.095
def M(o,dx,dy=0,dz=0,rot=None): reg(o,'motor',(dx,my+dy,mz+dz),rot if rot is not None else o.rotation_euler)
M(cyl('tube',.050,.66,BLK),0); M(cyl('capA',.054,.06,RAW),-.35); M(cyl('capB',.054,.06,RAW),.35)
M(cyl('rod',.015,.40,RAW),.57); M(cyl('eye',.026,.035,RAW,'Y'),.78); M(box('ring',(.014,.098,.098),RED,.004),-.20)
M(box('br1',(.04,.10,.012),RAW,.002),-.22,0,-.043); M(box('br2',(.04,.10,.012),RAW,.002),.22,0,-.043)
# LED strips under the beams' inside edge
zl=H-BH-.004
for s in(-1,1):
    for ax in'xy':
        L=(D-2*BW-.24) if ax=='x' else (W-2*BW-.24)
        sz=(.046,L,.016) if ax=='x' else (L,.046,.016)
        pos=(s*(W/2-BW-.05),0,zl) if ax=='x' else (0,s*(D/2-BW-.05),zl)
        a=box('ch',sz,RAW,.002); reg(a,'led',pos)
        e=box('le',(.030,L-.02,.006) if ax=='x' else (L-.02,.030,.006),LED,0); reg(e,'led',(pos[0],pos[1],pos[2]-.0085))
        e2=box('le2',(.026,L-.02,.006) if ax=='x' else (L-.02,.026,.006),LED,0); reg(e2,'led',(pos[0],pos[1],pos[2]+.0085))
# furniture, for scale
FAB=mat('fabric',(.56,.53,.48),.95,0,1.4); TEAK=mat('teak',(.30,.17,.085),.55,0,.4); PLA=mat('pillow',(.10,.115,.12),.95,0,1.4)
def cush(s,loc,m=FAB,bev=.055,rot=(0,0,0)):
    import bmesh
    me=bpy.data.meshes.new('cu'); b=bmesh.new(); bmesh.ops.create_cube(b,size=1); bmesh.ops.scale(b,vec=s,verts=b.verts); b.to_mesh(me); b.free()
    me.materials.append(m); o=bpy.data.objects.new('cu',me); col.objects.link(o); o.location=loc; o.rotation_euler=rot
    w=o.modifiers.new('w','BEVEL'); w.width=min(bev,min(s)*.42); w.segments=6; w.limit_method='NONE'; w.harden_normals=False
    for p in me.polygons: p.use_smooth=True
    if bev>.05:   # soft, slightly filled cushions
        q=o.modifiers.new('n','WEIGHTED_NORMAL')
    return o
# L-shaped sofa along the back and the left side
cush((2.5,.84,.10),(-.15,1.12,.13),TEAK,.012); cush((.84,1.45,.10),(-.98,-.02,.13),TEAK,.012)
for i in range(3): cush((.80,.80,.19),(-.98+i*.83,1.10,.28)); cush((.78,.20,.40),(-.98+i*.83,1.44,.54),FAB,.075,(math.radians(-9),0,0))
for i in range(2): cush((.80,.69,.19),(-.98,.34-i*.71,.28)); cush((.20,.67,.40),(-1.30,.34-i*.71,.54),FAB,.075,(0,math.radians(-9),0))
cush((.44,.13,.42),(.62,1.24,.56),PLA,.06,(math.radians(-16),0,.12)); cush((.13,.42,.42),(-1.12,-.30,.56),PLA,.06,(0,math.radians(-16),.1))
cush((1.0,.62,.035),(.38,-.02,.33),TEAK,.008)
for x in(-.42,.42):
    for y in(-.24,.24): cush((.04,.04,.31),(.38+x,-.02+y,.16),BLK,.004)
bow=cyl('bowl',.10,.07,BLK,'Z'); bow.location=(.30,0,.385)
# floor
bpy.ops.mesh.primitive_plane_add(size=3000); bpy.context.object.data.materials.append(FLR)
# light: sun through the louvres, big soft sky
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.86,.92,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
sun=bpy.data.lights.new('sun','SUN'); sun.energy=4.2; sun.angle=math.radians(1.2); sun.color=(1,.93,.83); so=bpy.data.objects.new('sun',sun); col.objects.link(so); so.rotation_euler=(math.radians(27),math.radians(-20),0)
def area(loc,size,e,c,target=(0,0,1.8)):
    a=bpy.data.lights.new('a','AREA'); a.shape='RECTANGLE'; a.size,a.size_y=size; a.energy=e; a.color=c; o=bpy.data.objects.new('a',a); col.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
AR=[area((7,-7,3.2),(1.2,5),420,(1,.97,.93)),area((-8,-3,4),(1.5,6),380,(.9,.95,1))]
cam=bpy.data.cameras.new('c'); cam.lens=62; cam.sensor_width=36; co=bpy.data.objects.new('c',cam); col.objects.link(co); sc.camera=co; cam.sensor_fit='HORIZONTAL'; TALL='tall' in arg
if TALL: cam.lens=74; cam.shift_x=-.03
else: cam.shift_x=-.065

ease=lambda x:(lambda v:v*v*(3-2*v))(min(1,max(0,x)))
mix=lambda a,b,k:a+(b-a)*k
def pose(T):
    # louvres open (0-.18) | apart (.18-.52) | hold (-.62) | together again (-.86) while dusk falls (.66-1)
    op=ease(T/.17); X=(T-.18)/.36 if T<.58 else 1-(T-.63)/.24; e=ease(X); n=ease((T-.66)/.32)
    ang=math.radians(-4-70*op+(26*n))
    sun.energy=mix(4.2,0,ease(n*1.25)); sun.color=(1,mix(.93,.55,min(1,n*1.6)),mix(.83,.30,min(1,n*1.6)))
    bg=w.node_tree.nodes['Background']; bg.inputs[0].default_value=(mix(.86,.16,n),mix(.92,.27,n),mix(1,.62,n),1); bg.inputs[1].default_value=mix(.55,.19,n)
    for o_,E0 in zip(AR,(420,380)): o_.data.energy=mix(E0,34,ease(n*1.2))
    LED.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=mix(9,34,n)
    for g,items in parts.items():
        for k,(o,l,r) in enumerate(items):
            p=l.copy(); s=SIDE.get(o.name)
            if g=='louvre':
                f=k/(N-1); lift=ease(X*1.18-.18*(1-f)); p.z+=1.36*lift; p.y+=(k-(N-1)/2)*.018*lift
                o.rotation_mode='XYZ'; o.rotation_euler=(math.pi/2+0,0,math.pi/2)
                o.rotation_mode='QUATERNION'; o.rotation_quaternion=(Matrix.Rotation(ang,3,'X')@Matrix.Rotation(math.pi/2,3,'Z')@Matrix.Rotation(math.pi/2,3,'X')).to_quaternion()
            if g=='motor': p.z+=.50*e; p.y+=.95*e; p.x+=1.05*e
            if g=='frame': p.z+=.42*e; p[0 if s[0]=='x' else 1]+=s[1]*.20*e
            if g=='led': p.z-=.06*e
            if g=='post': p.x+=s[0]*.20*e; p.y+=s[1]*.20*e
            o.location=p
    az=math.radians(-65+13*T); el=math.radians(24); R=17.0+3.2*e; tgt=Vector((.25+.1*e,.25,1.15+.72*e))
    co.location=tgt+R*Vector((math.cos(el)*math.cos(az),math.cos(el)*math.sin(az),math.sin(el)))
    co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.view_layer.update()
    beam=lambda ax,sd: next(o for o,_,_ in parts['frame'] if SIDE[o.name]==(ax,sd)).matrix_world.translation
    A={'louvre':louv[0].matrix_world.translation+Vector((-Lw*.36,0,0)),'motor':parts['motor'][0][0].matrix_world.translation+Vector((.12,0,.03)),
       'frame':beam('y',-1)+Vector((-W*.27,-BW/2,0)),'led':parts['led'][3][0].matrix_world.translation+Vector((-W*.24,0,0)),
       'post':next(o for o,_,_ in parts['post'] if SIDE[o.name]==(1,1)).matrix_world.translation+Vector((P/2,0,.1))}
    return {k:[round(world_to_camera_view(sc,co,v).x,4),round(1-world_to_camera_view(sc,co,v).y,4)] for k,v in A.items()}
r=sc.render; r.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=int(arg.get('s',48)); sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'
sc.cycles.max_bounces=6; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.02; r.use_persistent_data=True
r.resolution_x=int(arg.get('w',800)); r.resolution_y=int(r.resolution_x*(1.7778 if TALL else .625)); r.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(arg.get('ev',.35))
F=int(arg.get('n',48)); frames=[int(x) for x in arg['f'].split(',') if x] if 'f' in arg else range(F)
pts=[pose(i/(F-1)) for i in range(F)]; json.dump(pts,open(arg.get('o','r3d')+'/pts.json','w'))
import time
for i in frames:
    pose(i/(F-1)); r.filepath=f"{arg.get('o','r3d')}/f{i:02d}.png"; a=time.time(); bpy.ops.render.render(write_still=True); print('FRAME',i,round(time.time()-a,1),flush=True)
