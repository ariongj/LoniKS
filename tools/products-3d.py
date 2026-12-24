"""Studio pictures of every product, in every colour, rendered with Blender Cycles.

    pip install bpy                                          (Blender as a Python module)
    python products-3d.py scene=standard a=0,5,10 w=1200 o=out      louvres turned by 0, 5, 10 degrees
    python products-3d.py scene=kaseta c=7016,9016 f=ecru,stripe w=960 o=out
    python products-3d.py scene=pergola c=all night=1 o=out         evening, LED on

Pergolas: standard dyshe modulare varur dyshe-varur modulare-varur. Others use the product ids of
js/config.js. tools/products-pack.py turns the pictures into assets/3d. The floor, light and look are those of
tools/pergola-3d.py. Simplified models after Loni's catalogue, not construction drawings.
"""
import bpy, bmesh, math, sys, os, time
from mathutils import Vector, Matrix
arg=dict(a.split('=') for a in sys.argv[1:])
SC=arg['scene']; OUT=arg.get('o','out'); os.makedirs(OUT,exist_ok=True)
rad=math.radians; V=lambda *a:Vector(a)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection

# ---------------------------------------------------------------- materials
def mat(name,base,rough,metal=0,noise=0,emit=None,scale=900):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    b.inputs['Base Color'].default_value=(*base,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if emit: b.inputs['Emission Color'].default_value=(*emit[0],1); b.inputs['Emission Strength'].default_value=emit[1]
    if noise:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=3
        c=n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'],t.inputs['Vector'])
        u=n.new('ShaderNodeBump'); u.inputs['Strength'].default_value=noise; u.inputs['Distance'].default_value=.0006*900/scale
        l.new(t.outputs['Fac'],u.inputs['Height']); l.new(u.outputs['Normal'],b.inputs['Normal'])
    return m
RAL={'7016':(.040,.050,.058),'9016':(.80,.80,.765),'9005':(.0065,.0065,.0075),'8019':(.048,.036,.032),'wood':(.27,.125,.052)}
FRAME=mat('frame',RAL['7016'],.42,0,.35)
def wood():     # printed wood effect: grain along the length of every profile
    n=FRAME.node_tree.nodes; l=FRAME.node_tree.links
    c=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(34,34,1.1); l.new(c.outputs['Object'],mp.inputs['Vector'])
    t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1; t.inputs['Detail'].default_value=7; t.inputs['Distortion'].default_value=.7; l.new(mp.outputs[0],t.inputs['Vector'])
    r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.34; r.color_ramp.elements[0].color=(.10,.040,.016,1); r.color_ramp.elements[1].position=.66; r.color_ramp.elements[1].color=(.36,.175,.075,1)
    l.new(t.outputs['Fac'],r.inputs[0]); return r.outputs[0]
WOOD=wood()
def frame_colour(c):
    b=FRAME.node_tree.nodes['Principled BSDF'].inputs['Base Color']
    for k in list(b.links): FRAME.node_tree.links.remove(k)
    if c=='wood': FRAME.node_tree.links.new(WOOD,b)
    else: b.default_value=(*RAL[c],1)
    k=.70 if c=='9016' else 1; FLR.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.80*k,.775*k,.735*k,1)      # a darker floor behind white
RAW=mat('alu',(.78,.78,.77),.32,1); BLK=mat('black',(.012,.012,.013),.45); RED=mat('red',(.62,.018,.025),.4)
LED=mat('led',(1,.86,.62),.4,0,0,((1,.72,.38),9)); FLR=mat('floor',(.80,.775,.735),.75)
WALL=mat('wall',(.60,.555,.49),.9,0,.55,None,70); STONE=mat('stone',(.50,.485,.46),.7,0,.3,None,60)
FAB=mat('fabric',(.56,.53,.48),.95,0,1.4); TEAK=mat('teak',(.30,.17,.085),.55,0,.4); PLA=mat('pillow',(.10,.115,.12),.95,0,1.4)
ROOM=mat('room',(.05,.048,.045),.9)
def glass():
    m=bpy.data.materials.new('glass'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    o=n.new('ShaderNodeOutputMaterial'); x=n.new('ShaderNodeMixShader'); t=n.new('ShaderNodeBsdfTransparent'); g=n.new('ShaderNodeBsdfGlossy'); f=n.new('ShaderNodeFresnel')
    t.inputs[0].default_value=(.80,.875,.865,1); g.inputs['Roughness'].default_value=.015; f.inputs[0].default_value=1.85
    l.new(f.outputs[0],x.inputs[0]); l.new(t.outputs[0],x.inputs[1]); l.new(g.outputs[0],x.inputs[2]); l.new(x.outputs[0],o.inputs[0]); return m
GLASS=glass()
CLOTH={'ecru':(.74,.655,.50),'grey':(.30,.30,.29),'anthr':(.050,.055,.060),'stripe':(.36,.335,.29)}
def cloth():    # woven acrylic: light comes through it; UV x is metres across, for the stripes
    m=bpy.data.materials.new('cloth'); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear()
    o=n.new('ShaderNodeOutputMaterial'); mx=n.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.34
    d=n.new('ShaderNodeBsdfDiffuse'); t=n.new('ShaderNodeBsdfTranslucent'); c=n.new('ShaderNodeMix'); c.data_type='RGBA'; c.name='pick'
    uv=n.new('ShaderNodeUVMap'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(uv.outputs[0],sp.inputs[0])
    a=n.new('ShaderNodeMath'); a.operation='FRACT'; k=n.new('ShaderNodeMath'); k.operation='MULTIPLY'; k.inputs[1].default_value=1/.30; l.new(sp.outputs[0],k.inputs[0]); l.new(k.outputs[0],a.inputs[0])
    g=n.new('ShaderNodeMath'); g.operation='GREATER_THAN'; g.inputs[1].default_value=.5; l.new(a.outputs[0],g.inputs[0])
    s=n.new('ShaderNodeMath'); s.operation='MULTIPLY'; s.name='on'; l.new(g.outputs[0],s.inputs[0]); l.new(s.outputs[0],c.inputs[0])
    cols=[i for i in c.inputs if i.type=='RGBA']; cols[1].default_value=(.80,.74,.62,1)
    out=[i for i in c.outputs if i.type=='RGBA'][0]; l.new(out,d.inputs[0]); l.new(out,t.inputs[0])
    w=n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value=420; tc=n.new('ShaderNodeTexCoord'); l.new(tc.outputs['Object'],w.inputs['Vector'])
    b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.35; b.inputs['Distance'].default_value=.001; l.new(w.outputs['Fac'],b.inputs['Height']); l.new(b.outputs[0],d.inputs['Normal'])
    l.new(d.outputs[0],mx.inputs[1]); l.new(t.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],o.inputs[0]); m['c']=0; return m,cols[0],s
CLO,CLO_IN,CLO_ON=cloth()
def cloth_colour(f): CLO_IN.default_value=(*CLOTH[f],1); CLO_ON.inputs[1].default_value=1 if f=='stripe' else 0

# ---------------------------------------------------------------- shapes
def extr(loops,length,m,bev=.0025):
    c=bpy.data.curves.new('e','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'
    for lp in loops:
        s=c.splines.new('POLY'); s.points.add(len(lp)-1); s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,lp): p.co=(x,y,0,1)
    c.extrude=length/2-bev; c.bevel_depth=bev; c.bevel_resolution=1; c.offset=-bev; c.materials.append(m)
    o=bpy.data.objects.new('e',c); col.objects.link(o); bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    for p in me.polygons: p.use_smooth=True
    me.set_sharp_from_angle(angle=rad(22)); o=bpy.data.objects.new('e',me); col.objects.link(o); return o
rect=lambda x0,y0,x1,y1:[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
def rrect(w,h,r,k=6):
    out=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(k+1): a=rad(a0+90*i/k); out.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return out
def aim(o,a,b,up=V(0,0,1)):
    """Local z along a->b, local y as close to `up` as it can be."""
    z=(b-a).normalized(); up=V(0,1,0) if abs(z.dot(up))>.99 else up; x=up.cross(z).normalized(); y=z.cross(x)
    o.rotation_mode='QUATERNION'; o.rotation_quaternion=Matrix((x,y,z)).transposed().to_quaternion(); o.location=(a+b)/2; return o
def bar(a,b,w,h,m=None,r=0,up=V(0,0,1),bev=.0025):
    a,b=Vector(a),Vector(b); return aim(extr([rrect(w,h,r) if r else rect(-w/2,-h/2,w/2,h/2)],(b-a).length,m or FRAME,bev),a,b,up)
def rod(a,b,r,m=None): return bar(a,b,2*r,2*r,m,r*.98,bev=min(.002,r/6))
def box(s,loc,m,bev=.004,rot=(0,0,0)):
    me=bpy.data.meshes.new('b'); b=bmesh.new(); bmesh.ops.create_cube(b,size=1); bmesh.ops.scale(b,vec=s,verts=b.verts)
    if bev: bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=2,affect='EDGES')
    b.to_mesh(me); b.free(); me.materials.append(m); o=bpy.data.objects.new('b',me); col.objects.link(o); o.location=loc; o.rotation_euler=rot; return o
def cush(s,loc,m=FAB,bev=.055,rot=(0,0,0)):
    o=box(s,loc,m,0,rot); w=o.modifiers.new('w','BEVEL'); w.width=min(bev,min(s)*.42); w.segments=6; w.limit_method='NONE'
    for p in o.data.polygons: p.use_smooth=True
    if bev>.05: o.modifiers.new('n','WEIGHTED_NORMAL')
    return o
def sheet(fn,nu,nv,m,width):
    """A cloth surface: fn(u,v)->point, u across (stripes), v along."""
    me=bpy.data.meshes.new('s'); vs=[fn(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]
    fs=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
    me.from_pydata(vs,[],fs); uv=me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        p.use_smooth=True
        for li in p.loop_indices: k=me.loops[li].vertex_index; uv.data[li].uv=((k%(nu+1))/nu*width,(k//(nu+1))/nv)
    me.materials.append(m); o=bpy.data.objects.new('s',me); col.objects.link(o); return o
def pane(a,b,c,d): 
    me=bpy.data.meshes.new('g'); me.from_pydata([a,b,c,d],[],[(0,1,2,3)]); me.materials.append(GLASS); o=bpy.data.objects.new('g',me); col.objects.link(o); return o

# ---------------------------------------------------------------- surroundings
def sofa(dx=0,dy=0):
    n0=len(col.objects)
    cush((2.5,.84,.10),(-.15,1.12,.13),TEAK,.012); cush((.84,1.45,.10),(-.98,-.02,.13),TEAK,.012)
    for i in range(3): cush((.80,.80,.19),(-.98+i*.83,1.10,.28)); cush((.78,.20,.40),(-.98+i*.83,1.44,.54),FAB,.075,(rad(-9),0,0))
    for i in range(2): cush((.80,.69,.19),(-.98,.34-i*.71,.28)); cush((.20,.67,.40),(-1.30,.34-i*.71,.54),FAB,.075,(0,rad(-9),0))
    cush((.44,.13,.42),(.62,1.24,.56),PLA,.06,(rad(-16),0,.12)); cush((.13,.42,.42),(-1.12,-.30,.56),PLA,.06,(0,rad(-16),.1))
    table(.38,-.02,1.0,.62,.33); rod((.30,0,.35),(.30,0,.42),.10,BLK)
    for o in list(col.objects)[n0:]: o.location.x+=dx; o.location.y+=dy
def table(x,y,w,d,h):
    cush((w,d,.035),(x,y,h),TEAK,.008)
    for sx in(-1,1):
        for sy in(-1,1): cush((.04,.04,h-.02),(x+sx*(w/2-.08),y+sy*(d/2-.07),h/2-.01),BLK,.004)
def chair(x,y,rot):
    n0=len(col.objects)
    cush((.50,.48,.07),(0,0,.44),FAB,.03); cush((.48,.06,.36),(0,.235,.70),FAB,.028,(rad(-10),0,0))
    for sx in(-1,1):
        rod((sx*.22,-.20,0),(sx*.22,-.20,.42),.013,BLK); rod((sx*.22,.21,0),(sx*.22,.27,.86),.013,BLK); rod((sx*.22,-.20,.41),(sx*.22,.23,.41),.012,BLK)
    M=Matrix.Translation((x,y,0))@Matrix.Rotation(rot,4,'Z')
    bpy.context.view_layer.update()
    for o in list(col.objects)[n0:]: o.matrix_world=M@o.matrix_world
def dining(x,y,w=1.9,n=3):
    table(x,y,w,.95,.74)
    for i in range(n):
        cx=x+(i-(n-1)/2)*(w/n); chair(cx,y-.72,math.pi); chair(cx,y+.72,0)
    rod((x-.12,y,.757),(x-.12,y,.85),.085,BLK)
def wall(y,x0,x1,h,hole=None,sill=None):
    """Plastered wall whose face is at y; hole=(x0,x1,z0,z1) is a dark glazed opening."""
    t=.28; X=lambda a,b,z0,z1: box((b-a,t,z1-z0),((a+b)/2,y+t/2,(z0+z1)/2),WALL,.004) if b-a>.01 and z1-z0>.01 else None
    if not hole: X(x0,x1,0,h); return
    a,b,z0,z1=hole
    # one bevel-free body, so the joints do not show
    me=bpy.data.meshes.new('w'); vs=[]; fs=[]
    P=lambda x,yy,z:(vs.append((x,yy,z)),len(vs)-1)[1]
    def quad(*p): fs.append([P(*q) for q in p])
    for xa,xb,za,zb in((x0,a,0,h),(b,x1,0,h),(a,b,z1,h),(a,b,0,z0)):
        if zb-za>.001: quad((xa,y,za),(xb,y,za),(xb,y,zb),(xa,y,zb))
    quad((x0,y,h),(x1,y,h),(x1,y+t,h),(x0,y+t,h)); quad((x1,y,0),(x1,y+t,0),(x1,y+t,h),(x1,y,h)); quad((x0,y+t,0),(x0,y,0),(x0,y,h),(x0,y+t,h)); quad((x1,y+t,0),(x0,y+t,0),(x0,y+t,h),(x1,y+t,h))
    d=.13; quad((a,y,z0),(a,y+d,z0),(a,y+d,z1),(a,y,z1)); quad((b,y+d,z0),(b,y,z0),(b,y,z1),(b,y+d,z1)); quad((a,y+d,z1),(b,y+d,z1),(b,y,z1),(a,y,z1)); quad((a,y,z0),(b,y,z0),(b,y+d,z0),(a,y+d,z0))
    me.from_pydata(vs,[],fs); me.materials.append(WALL); o=bpy.data.objects.new('w',me); col.objects.link(o)
    n=2 if b-a<2 else 3; f=.055; yy=y+.10
    box((b-a,.01,z1-z0),((a+b)/2,y+.27,(z0+z1)/2),ROOM,0)
    for z in(z0+f/2,z1-f/2): box((b-a,.05,f),((a+b)/2,yy,z),BLK,.002)
    for i in range(n+1): box((f if i in(0,n) else .075,.05,z1-z0-2*f),(a+f/2+(b-a-f)*i/n,yy,(z0+z1)/2),BLK,.002)
    pane((a,yy,z0),(b,yy,z0),(b,yy,z1),(a,yy,z1))
    if sill: box((b-a+.12,.20,.035),((a+b)/2,y-.03,z0-.017),STONE,.004)

# ---------------------------------------------------------------- pergola
W,D,H,BW,BH,PO,N=4.0,3.8,2.55,.12,.24,.13,24
LOUV=[]
def pergola(nx=1,ny=1,walled=False,floorplan='sofa'):
    PX,PY=W-BW,D-BW; X,Y=nx*PX,ny*PY; xs=[-X/2+i*PX for i in range(nx+1)]; ys=[-Y/2+j*PY for j in range(ny+1)]; zb=H-BH/2
    for y in ys: bar((xs[0]-BW/2,y,zb),(xs[-1]+BW/2,y,zb),BW,BH)
    for x in xs:
        for j in range(ny): bar((x,ys[j]+BW/2,zb),(x,ys[j+1]-BW/2,zb),BW,BH)
    if walled: wall(ys[-1]+BW/2,xs[0]-1.0,xs[-1]+1.0,3.25)
    for i,x in enumerate(xs):
        for j,y in enumerate(ys):
            if walled and j==ny: continue
            bar((x,y,.012),(x,y,H-BH),PO,PO); box((PO+.03,PO+.03,.012),(x,y,.006),FRAME,.002)
    bw=.176; prof=[(-bw/2+i/12*bw,.010+.004*math.cos((i/12-.5)*math.pi)) for i in range(13)]+[(bw/2-i/12*bw,.006-.030*math.sin(i/12*math.pi)**.8) for i in range(1,12)]
    prof=prof[::-1]; L=PX-BW-.09; first=None
    for i in range(nx):
        for j in range(ny):
            cx,cy=(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2; y0=cy-(D/2-BW-.17); y1=cy+D/2-BW-.30
            for k in range(N):
                if first is None: o=first=extr([prof],L,FRAME,.0015)
                else: o=bpy.data.objects.new('l',first.data); col.objects.link(o)
                o.location=(cx,y0+k*(y1-y0)/(N-1),H-.075); LOUV.append(o)
            my,mz=cy+D/2-BW-.09,H-.095
            for a,b,r,m in((-.33,.33,.05,BLK),(-.38,-.32,.054,RAW),(.32,.38,.054,RAW),(.37,.77,.015,RAW)): rod((cx+a,my,mz),(cx+b,my,mz),r,m)
            box((.014,.098,.098),(cx-.2,my,mz),RED)
            z=H-BH-.004
            for s in(-1,1):
                for a,b in(((cx+s*(PX/2-BW/2-.05),cy-PY/2+.18),(cx+s*(PX/2-BW/2-.05),cy+PY/2-.18)),((cx-PX/2+.18,cy+s*(PY/2-BW/2-.05)),(cx+PX/2-.18,cy+s*(PY/2-BW/2-.05)))):
                    a,b=V(*a,z),V(*b,z); bar(a,b,.046,.016,RAW,bev=.001); d=V(0,0,.0085); bar(a-d,b-d,.030,.006,LED,bev=.0005); bar(a+d,b+d,.026,.006,LED,bev=.0005)
    cx,cy=(xs[0]+xs[1])/2,(ys[0]+ys[1])/2
    if floorplan: sofa(cx,cy)
    if nx>1: dining((xs[1]+xs[2])/2,cy-.1)
    elif ny>1: dining(cx,(ys[1]+ys[2])/2)
    if nx>1 and ny>1: sofa((xs[1]+xs[2])/2,(ys[1]+ys[2])/2); dining((xs[0]+xs[1])/2,(ys[1]+ys[2])/2)
    louvres(-34); return X,Y
def louvres(deg):
    q=(Matrix.Rotation(rad(-2+deg),3,'X')@Matrix.Rotation(math.pi/2,3,'Z')@Matrix.Rotation(math.pi/2,3,'X')).to_quaternion()
    for o in LOUV: o.rotation_mode='QUATERNION'; o.rotation_quaternion=q

# ---------------------------------------------------------------- the other products
def glassroof(w=4.4,d=3.2,zw=2.95,zf=2.42,bays=5):
    yw=d/2; yf=-d/2; wall(yw,-w/2-1,w/2+1,3.55,(-1.25,1.25,.02,2.25))
    bar((-w/2,yw-.05,zw),(w/2,yw-.05,zw),.10,.17); bar((-w/2-.03,yf,zf),(w/2+.03,yf,zf),.15,.18,r=.02)
    for x in(-w/2+.07,0,w/2-.07): bar((x,yf,.012),(x,yf,zf-.09),.12,.12); box((.16,.16,.012),(x,yf,.006),FRAME,.002)
    a,b=V(0,yw-.09,zw+.02),V(0,yf+.05,zf+.05); nrm=(b-a).cross(V(1,0,0)).normalized(); nrm=nrm if nrm.z>0 else -nrm
    for i in range(bays+1):
        x=V(-w/2+.035+(w-.07)*i/bays,0,0); bar(x+a,x+b,.06,.11,up=nrm); bar(x+a+nrm*.062,x+b+nrm*.062,.07,.012,up=nrm)
    e=nrm*.05; pane(V(-w/2+.04,0,0)+a+e,V(w/2-.04,0,0)+a+e,V(w/2-.04,0,0)+b+e,V(-w/2+.04,0,0)+b+e)
    for i in range(1,bays):   # LED lines under the rafters
        x=V(-w/2+.035+(w-.07)*i/bays,0,0); q=(b-a)*.08; bar(x+a+q-nrm*.058,x+b-q-nrm*.058,.022,.006,LED,up=nrm,bev=.0005)
    return w,a,b,nrm
def roof_awning():
    w,a,b,n=glassroof(); a=a+n*.17; b=b+n*.17; d=(b-a).normalized(); x=V(w/2-.05,0,0)
    bar(-x+a+d*.06,x+a+d*.06,.20,.17,r=.055,up=n)
    for s in(-1,1): bar(x*s+a+d*.12,x*s+b,.055,.06,up=n); 
    for s in(-1,1):
        for t in(.25,.9): q=a.lerp(b,t)+x*s; bar(q-n*.03,q-n*.12,.05,.03,RAW)
    L=(b-a).length; k=.74; f=lambda u,v:-x*.97+x*1.94*u+a+d*(.1+(L*k-.1)*v)+n*(.012-.02*math.sin(math.pi*v))
    sheet(f,4,24,CLO,w); e=a+d*L*k; bar(-x*.975+e,x*.975+e,.05,.08,r=.015,up=n)
def arms(xs,za,ya,zf,yf,bend=.30):
    for s in(-1,1):
        sh=V(s*xs,ya,za); hd=V(s*(xs-.05),yf,zf); mid=(sh+hd)/2+V(-s*bend,0,-.01)
        bar(sh,mid,.045,.075,r=.018); bar(mid,hd,.036,.060,r=.015); rod(mid+V(0,0,-.05),mid+V(0,0,.05),.036); rod(sh+V(0,0,-.06),sh+V(0,0,.06),.040); rod(hd+V(0,0,-.03),hd+V(0,0,.03),.028)
        box((.10,.10,.16),(s*xs,ya+.05,za),FRAME,.008)
def awning(kind,w=4.2,p=2.7,z=2.72,drop=.62):
    yw=1.35; wall(yw,-w/2-1.0,w/2+1.0,3.45,(-1.35,1.35,.02,2.2)); yf=yw-p; zf=z-drop
    if kind=='kaseta':
        bar((-w/2,yw-.125,z),(w/2,yw-.125,z),.25,.19,r=.07)
        for s in(-1,1): box((.022,.262,.202),(s*(w/2+.006),yw-.125,z),FRAME,.045)
        st=V(0,yw-.23,z-.015); fr=V(0,yf,zf); bar((-w/2+.03,yf,zf),(w/2-.03,yf,zf),.10,.15,r=.035)
    else:
        rod((-w/2+.05,yw-.13,z),(w/2-.05,yw-.13,z),.062,CLO); rod((-w/2,yw-.13,z),(-w/2+.05,yw-.13,z),.030,RAW); rod((w/2-.05,yw-.13,z),(w/2,yw-.13,z),.030,RAW)
        bar((-w/2+.02,yw-.05,z-.20),(w/2-.02,yw-.05,z-.20),.05,.05)
        for x in(-w/2-.01,w/2+.01,0): bar((x,yw,z-.03),(x,yw-.20,z-.03),.014 if x else .05,.24 if x else .05)
        st=V(0,yw-.17,z+.045); fr=V(0,yf,zf); bar((-w/2+.03,yf,zf),(w/2-.03,yf,zf),.075,.085,r=.02)
    arms(w/2-.32,z-.13 if kind=='kaseta' else z-.20,yw-.17,zf-.02,yf+.06)
    top=fr+V(0,.0,.05); f=lambda u,v:V(-w/2+.07+(w-.14)*u,0,0)+st.lerp(top,v)+V(0,0,-.035*math.sin(math.pi*v)); sheet(f,6,24,CLO,w-.14)
    if kind=='klasike':     # scalloped valance
        wv=.30; g=lambda u,v:V(-w/2+.07+(w-.14)*u,yf-.042,zf+.02-v*(.17+.045*abs(math.sin(math.pi*u*(w-.14)/wv)))); sheet(g,280,3,CLO,w-.14)
    dining(0,-.15)
def window_awning(w=2.0):
    yw=.6; z0,z1=.95,2.15; wall(yw,-2.3,2.3,3.15,(-w/2+.12,w/2-.12,z0,z1),True); z=2.34; yf=yw-.92; zf=1.62
    bar((-w/2,yw-.07,z),(w/2,yw-.07,z),.14,.13,r=.045)
    for s in(-1,1):
        box((.018,.148,.138),(s*(w/2+.004),yw-.07,z),FRAME,.03); px=s*(w/2-.03); bar((px,yw-.035,zf-.03),(px,yf,zf),.030,.045,r=.01); box((.05,.05,.13),(px,yw-.025,zf-.03),FRAME,.006)
    bar((-w/2,yf,zf),(w/2,yf,zf),.05,.06,r=.018); a,b=V(0,yw-.12,z+.035),V(0,yf-.02,zf+.03)
    sheet(lambda u,v:V(-w/2+.04+(w-.08)*u,0,0)+a.lerp(b,v)+V(0,0,-.012*math.sin(math.pi*v)),4,16,CLO,w-.08)
    g=.16; sheet(lambda u,v:V(-w/2+.04+(w-.08)*u,yf-.028,zf+.03-v*g),4,3,CLO,w-.08)
    cush((1.5,.42,.05),(0,-.05,.44),TEAK,.01)
    for s in(-1,1): cush((.05,.36,.42),(s*.6,-.05,.21),BLK,.004)
def double_awning(w=4.4,p=2.5,z=2.75):
    for s in(-1,1):
        bar((s*(w/2-.45),0,.02),(s*(w/2-.45),0,z-.1),.14,.14); box((.34,.9,.02),(s*(w/2-.45),0,.01),FRAME,.004)
    bar((-w/2,0,z),(w/2,0,z),.42,.20,r=.08)
    for s in(-1,1): box((.022,.432,.212),(s*(w/2+.006),0,z),FRAME,.05)
    for q in(-1,1):
        yf=q*(p+.2); zf=z-.50; bar((-w/2+.03,yf,zf),(w/2-.03,yf,zf),.09,.13,r=.03)
        arms(w/2-.34,z-.13,q*.16,zf-.02,yf-q*.05); a,b=V(0,q*.2,z-.01),V(0,yf,zf+.055)
        sheet(lambda u,v:V(-w/2+.07+(w-.14)*u,0,0)+a.lerp(b,v)+V(0,0,-.03*math.sin(math.pi*v)),6,24,CLO,w-.14)
    dining(-.0,-1.35); dining(0,1.45)
def parasol(s=3.8,z=2.45,rise=.62):
    rod((0,0,.05),(0,0,z+rise+.10),.036); rod((0,0,z+rise+.10),(0,0,z+rise+.17),.03,RAW)
    box((.95,.95,.07),(0,0,.035),STONE,.012); rod((0,0,.07),(0,0,.36),.052)
    h=s/2; pts=[]
    for i in range(8): pts.append([V(h,-h,0),V(h,0,0),V(h,h,0),V(0,h,0),V(-h,h,0),V(-h,0,0),V(-h,-h,0),V(0,-h,0)][i])
    hub=V(0,0,z+rise-.02); run=V(0,0,z-.02)
    for p in pts:
        e=p*.985+V(0,0,z); bar(hub,e,.018,.030); m=hub.lerp(e,.50); rod(run,m,.009)
    rod(run-V(0,0,.05),run+V(0,0,.05),.055); rod(hub-V(0,0,.04),hub+V(0,0,.05),.055)
    for i in range(4):      # each side is its own cloth, sagging a little between the ribs
        R=Matrix.Rotation(i*math.pi/2,3,'Z'); t0=.13
        def f(u,v,R=R):
            t=t0+(1-t0)*v; y=(u-.5)*2; sag=.030*math.sin(math.pi*((abs(y))%1))*t; return R@V(h*t,h*t*y,z+.022+rise*(1-t)-sag)
        sheet(f,24,14,CLO,s); 
        def g(u,v,R=R): y=(u-.5)*2; return R@V(h,h*y,z+.022-.17*v)
        sheet(g,24,2,CLO,s)
        def c(u,v,R=R): t=.19*v; y=(u-.5)*2; return R@V(h*t,h*t*y,z+rise+.085-.125*v)
        sheet(c,6,3,CLO,.7)
    table(0,0,1.25,1.25,.74)
    for i in range(4): a=i*math.pi/2; chair(.92*math.sin(a),-.92*math.cos(a),math.pi+a)
def front(kind):
    """Closing systems shown in the front of a pergola."""
    X,Y=pergola(); y=-Y/2; x0,x1=-X/2+PO/2,X/2-PO/2; z1=H-BH
    if kind=='gijot':
        for x in(x0+.045,x1-.045): bar((x,y,.0),(x,y,z1),.09,.12)
        bar((x0,y,z1-.10),(x1,y,z1-.10),.125,.20); bar((x0+.09,y,.035),(x1-.09,y,.035),.10,.07)
        a,b=x0+.09,x1-.09; ph=(z1-.27)/3; f=.045
        for k,(zb,yy) in enumerate(((.07,y+.034),(.07+ph*.52,y),(.07+ph*1.30,y-.034))):
            for z in(zb+f/2,zb+ph-f/2): bar((a,yy,z),(b,yy,z),.028,f)
            for x in(a+f/2,b-f/2): bar((x,yy,zb+f),(x,yy,zb+ph-f),.028,f,up=V(1,0,0))
            pane((a,yy,zb),(b,yy,zb),(b,yy,zb+ph),(a,yy,zb+ph))
    if kind=='slide':
        bar((x0,y,z1-.035),(x1,y,z1-.035),.14,.07); bar((x0,y,.02),(x1,y,.02),.14,.04)
        for x in(x0+.02,x1-.02): bar((x,y,.04),(x,y,z1-.07),.12,.04,up=V(1,0,0))
        a,b=x0+.04,x1-.04; w=(b-a+.15)/4; f=.055
        for k,xa in enumerate((a,a+(w-.05)*.86,a+(w-.05)*2,a+(w-.05)*3)):
            yy=y-.045+.03*k; zb,zt=.045,z1-.075
            for z in(zb+f/2,zt-f/2): bar((xa,yy,z),(xa+w,yy,z),.026,f)
            for x in(xa+f/2,xa+w-f/2): bar((x,yy,zb+f),(x,yy,zt-f),.026,f,up=V(1,0,0))
            pane((xa,yy,zb),(xa+w,yy,zb),(xa+w,yy,zt),(xa,yy,zt))
            if k in(0,3): hx=xa+f/2 if k==3 else xa+w-f/2; rod((hx,yy-.045,.98),(hx,yy-.045,1.22),.011,BLK)
    if kind=='zip':
        def scr(p,q,low):
            p,q=Vector(p),Vector(q); d=(q-p).normalized(); n=V(-d.y,d.x,0); up=V(0,0,1)
            for e,s in((p,1),(q,-1)): c=e+d*s*.022; bar(c,c+up*z1,.05,.044,up=d)
            bar(p+up*(z1-.075),q+up*(z1-.075),.13,.15); a,b=p+d*.03,q-d*.03
            sheet(lambda u,v:a.lerp(b,u)+up*((z1-.15)*(1-v)+low*v),4,8,CLO,(b-a).length); bar(a+up*low,b+up*low,.035,.06,r=.01)
        scr((x0,y,0),(x1,y,0),.92); scr((X/2,-Y/2+PO/2,0),(X/2,Y/2-PO/2,0),.06)

# ---------------------------------------------------------------- scenes: build, camera azimuth, elevation, distance, target
P6={'detail':(1,1,0),'standard':(1,1,0),'pergola':(1,1,0),'dyshe-p':(2,1,0),'modulare':(2,2,0),'varur':(1,1,1),'dyshe-varur':(2,1,1),'modulare-varur':(1,2,1)}
CAM={'detail':(-40,-12,3.4,(1.25,-1.15,2.42)),'standard':(-57,31,16.2,(.05,.1,1.12)),'pergola':(-57,23,16.6,(.05,.1,1.12)),'dyshe-p':(-57,32,23.6,(.1,.15,1.0)),'modulare':(-57,33,28.5,(.1,.2,.75)),
 'varur':(-52,30,19.2,(-.1,.35,1.35)),'dyshe-varur':(-52,31,26.5,(-.1,.3,1.3)),'modulare-varur':(-50,32,26.5,(.1,.55,1.15)),
 'mbuloja':(-56,20,19.8,(-.05,.15,1.5)),'mbixham':(-56,25,19.8,(-.05,.2,1.55)),'gijot':(-68,15,16.0,(0,0,1.18)),'slide':(-68,15,16.0,(0,0,1.18)),'zip':(-56,15,16.4,(0,0,1.18)),
 'kaseta':(-62,14,18.4,(-.05,.3,1.52)),'klasike':(-62,14,18.4,(-.05,.3,1.52)),'dritaresh':(-60,13,12.6,(0,.35,1.5)),'dyshe':(-60,19,19.4,(0,0,1.22)),'cadra':(-60,15,14.6,(0,0,1.40))}
if SC in P6: a=P6[SC]; pergola(a[0],a[1],bool(a[2]))
elif SC=='mbuloja': glassroof(); dining(0,-.1)
elif SC=='mbixham': roof_awning(); dining(0,-.1)
elif SC in('gijot','slide','zip'): front(SC)
elif SC in('kaseta','klasike'): awning(SC)
elif SC=='dritaresh': window_awning()
elif SC=='dyshe': double_awning()
elif SC=='cadra': parasol()
bpy.ops.mesh.primitive_plane_add(size=3000); bpy.context.object.data.materials.append(FLR)

w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; BG=w.node_tree.nodes['Background']
sun=bpy.data.lights.new('sun','SUN'); sun.angle=rad(1.2); so=bpy.data.objects.new('sun',sun); col.objects.link(so); so.rotation_euler=(rad(27),rad(-20),0)
def area(loc,size,e,c,target=(0,0,1.8)):
    a=bpy.data.lights.new('a','AREA'); a.shape='RECTANGLE'; a.size,a.size_y=size; a.energy=e; a.color=c; o=bpy.data.objects.new('a',a); col.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_glossy=False; return a
big=1.7 if SC in('dyshe-p','modulare','dyshe-varur','modulare-varur') else 1
AR=[area((7*big,-7*big,3.2*big),(1.2*big,5*big),420*big*big,(1,.97,.93)),area((-8*big,-3*big,4*big),(1.5*big,6*big),380*big*big,(.9,.95,1))]
def light(n):
    sun.energy=4.2*(1-n); sun.color=(1,.93,.83)
    BG.inputs[0].default_value=(.16,.27,.62,1) if n else (.86,.92,1,1); BG.inputs[1].default_value=.19 if n else .55
    for a_,e in zip(AR,(420,380)): a_.energy=34 if n else e*big*big
    LED.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=34 if n else 9
def dusk():     # an evening sky, warm at the horizon, for the close-up from below
    n=w.node_tree.nodes; l=w.node_tree.links; c=n.new('ShaderNodeTexCoord'); x=n.new('ShaderNodeSeparateXYZ'); r_=n.new('ShaderNodeValToRGB'); l.new(c.outputs['Generated'],x.inputs[0]); l.new(x.outputs[2],r_.inputs[0])
    e=r_.color_ramp.elements; e[0].position=.02; e[0].color=(1.0,.50,.24,1); e[1].position=.62; e[1].color=(.10,.17,.44,1)
    for q,k in((.16,(.72,.42,.36,1)),(.32,(.30,.30,.50,1))): e.new(q).color=k
    l.new(r_.outputs[0],BG.inputs[0]); BG.inputs[1].default_value=.30
az,el,R,tg=CAM[SC]; az,el,R=float(arg.get('az',az)),float(arg.get('el',el)),float(arg.get('r',R)); tg=Vector(tg)
cam=bpy.data.cameras.new('c'); cam.lens=float(arg.get('lens',62)); cam.sensor_width=36; cam.sensor_fit='HORIZONTAL'; co=bpy.data.objects.new('c',cam); col.objects.link(co); sc.camera=co
co.location=tg+R*V(math.cos(rad(el))*math.cos(rad(az)),math.cos(rad(el))*math.sin(rad(az)),math.sin(rad(el))); co.rotation_euler=(tg-co.location).to_track_quat('-Z','Y').to_euler()
def fit(cover=(.84,.80),lift=.015):
    """Move the camera and shift the lens until everything but the floor fills the picture evenly."""
    from bpy_extras.object_utils import world_to_camera_view as wc
    pts=[o.matrix_world@Vector(c) for o in col.objects if o.type=='MESH' and o.data.materials and o.data.materials[0]!=FLR for c in o.bound_box]
    d=(co.location-tg).normalized(); dist=R
    for _ in range(12):
        co.location=tg+d*dist; bpy.context.view_layer.update(); q=[wc(sc,co,p) for p in pts]
        x0,x1,y0,y1=min(v.x for v in q),max(v.x for v in q),min(v.y for v in q),max(v.y for v in q)
        cam.shift_x+=(x0+x1)/2-.5; cam.shift_y+=((y0+y1)/2-.5-lift)*.75; dist*=max((x1-x0)/cover[0],(y1-y0)/cover[1])
r=sc.render; r.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=int(arg.get('s',40)); sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'
sc.cycles.max_bounces=7; sc.cycles.transparent_max_bounces=12; sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=.02; r.use_persistent_data=True
if 't' in arg: r.threads_mode='FIXED'; r.threads=int(arg['t'])
r.resolution_x=int(arg.get('w',960)); r.resolution_y=int(arg.get('h',r.resolution_x*.75)); r.image_settings.file_format='PNG'
if SC!='detail': fit()
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(arg.get('ev',.35))
night=int(arg.get('night',0)); light(night)
if SC=='detail' and night: dusk()
def shot(name):
    f=f'{OUT}/{name}.png'
    if os.path.exists(f) and 'force' not in arg: return
    r.filepath=f; t0=time.time(); bpy.ops.render.render(write_still=True); print('SHOT',name,round(time.time()-t0,1),flush=True)
if 'a' in arg:
    so.rotation_euler=(rad(38),rad(-20),0)      # a lower sun, so the stripes on the floor follow the louvres
    for d in arg['a'].split(','): louvres(-float(d)); shot(f'{SC}-{int(d):02d}')
else:
    cs=list(RAL) if arg.get('c','7016')=='all' else arg.get('c','7016').split(',')
    fs=(list(CLOTH) if arg.get('f')=='all' else arg['f'].split(',')) if 'f' in arg else [None]
    if night and LOUV: louvres(-34)
    for c in cs:
        frame_colour(c)
        for f in fs:
            if f: cloth_colour(f)
            shot('-'.join(x for x in(SC,c,f,'night' if night else None) if x))
