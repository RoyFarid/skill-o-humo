from common import *
import numpy as np
D='/home/claude/sculta/run/blender-3/'
reset()
A=np.array
def ell(p,c,r,rx=0,ry=0,rz=0):
    q=p-A(c,float)
    from mathutils import Euler
    R=A(Euler([math.radians(a) for a in(rx,ry,rz)]).to_matrix()); q=q@R
    r=A(r,float); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/r**2,axis=-1)+1e-9
    return np.where(k0<1e-6,-r.min(),k0*(k0-1)/k1)
def cone(p,a,b,ra,rb):
    a,b=A(a,float),A(b,float); h=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1)
    return np.linalg.norm(p-a-h[...,None]*(b-a),axis=-1)-(ra+(rb-ra)*h)
def su(a,b,k): h=np.maximum(k-abs(a-b),0)/k; return np.minimum(a,b)-h*h*k/4
def ss(a,b,k): return -su(-a,b,k)
def sym(p): q=p.copy(); q[...,0]=abs(q[...,0]); return q
def body(p):
    q=sym(p)
    d=ell(p,(0,5,19),(25.5,33,20))
    d=su(d,ell(p,(0,-8,24),(21,19,18)),10)                 # pecho
    # cola levantada, aplanada
    t=p.copy(); t[...,0]*=.62
    d=su(d,cone(t,(0,27,25),(0,41,42),9.5,2.2),12)
    # ala en relieve: silueta lateral (y,z) sobre una capa desplazada del cuerpo
    yz=q[...,1:]
    def cap(a,b,ra,rb):
        a,b=A(a,float),A(b,float); h=np.clip(((yz-a)@(b-a))/((b-a)@(b-a)),0,1)
        return np.linalg.norm(yz-a-h[...,None]*(b-a),axis=-1)-(ra+(rb-ra)*h)
    w=cap((-3,23),(9,24),8.5,8)
    for a,b,r in(((5,25),(26.5,31),5.8),((5,22),(23.5,23.8),5.2),((4,18.5),(18.5,17),4.6)):
        w=su(w,cap(a,b,r,2.3),1.0)
    capa=d-(2.2+.03*np.clip(q[...,1]+5,0,40))
    w=ss(ss(w,-capa,2.2),q[...,0]-9,2)
    d=su(d,w,1.6)
    h=ell(p,(0,-12,54),(18.3,18,17.5))
    d=su(d,h,9)
    # mechon
    c=lambda t:A((0,-11,68.))*(1-t)**2+A((0,-9.5,77.5))*2*t*(1-t)+A((0,-1.5,77.))*t*t
    m=np.min([cone(p,c(i/10),c((i+1)/10),3.2-.21*i,3.2-.21*(i+1)) for i in range(10)],0)
    d=su(d,m,5)
    return ss(d,p[...,2],3)                          # base plana suave
def bend(p,k,y0):
    q=p.copy(); q[...,2]-=k*np.maximum(y0-q[...,1],0)**2; return q
def bill(p):
    u=ell(bend(p,.035,-29),(0,-31,49.6),(10.2,11.5,3.3))
    u=su(u,ell(p,(0,-28,51.2),(6.0,7,4.2)),5)               # puente
    l=ell(bend(p,.022,-28),(0,-29.5,45.6),(8.4,9.6,2.3))
    d=su(u,l,1.0)
    return ss(d,ell(sym(p),(2.6,-34.0,54.6),(.75,1.3,1.5)),.5)   # narinas
def mesh(f,lo,hi,h,name):
    ax=[np.arange(lo[i],hi[i]+h,h) for i in range(3)]
    G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); S=f(G); I=S<0
    n=I.shape; c=tuple(k-1 for k in n)
    cor=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)]
    sl=lambda a:tuple(slice(o,o+m) for o,m in zip(a,c))
    acc=np.zeros(c+(3,)); cnt=np.zeros(c)
    for a in cor:
        for d in range(3):
            if a[d]: continue
            b=list(a); b[d]=1; sa,sb=S[sl(a)],S[sl(b)]; x=(sa<0)!=(sb<0)
            t=np.where(x,sa/np.where(x,sa-sb,1),0)
            P=np.zeros(c+(3,)); P[...]=A(a,float); P[...,d]=t
            acc+=P*x[...,None]; cnt+=x
    act=cnt>0; idx=-np.ones(c,int); idx[act]=np.arange(act.sum())
    V=(np.argwhere(act)+acc[act]/cnt[act][:,None])*h+A(lo,float)
    F=[]
    for d in range(3):
        u,v=(d+1)%3,(d+2)%3
        a=np.moveaxis(I,d,0)
        x=np.moveaxis(a[:-1]!=a[1:],0,d)
        for e in np.argwhere(x):
            e=tuple(e); g=lambda du,dv:idx[tuple(e[i]-(du if i==u else dv if i==v else 0) for i in range(3))]
            q=[g(0,0),g(1,0),g(1,1),g(0,1)]
            F.append(q if I[e] else q[::-1])
    def grad(V):
        e=.02; return np.stack([(f(V+e*np.eye(3)[i])-f(V-e*np.eye(3)[i]))/(2*e) for i in range(3)],-1)
    E=np.array([(q[i],q[(i+1)%4]) for q in F for i in range(4)])
    deg=np.bincount(E.ravel(),minlength=len(V))[:,None]
    for it in range(6):
        s=np.zeros_like(V); np.add.at(s,E[:,0],V[E[:,1]]); np.add.at(s,E[:,1],V[E[:,0]])
        if it<5: V=V+.5*(s/deg-V)
        for _ in range(2):
            g=grad(V); V=V-np.clip(f(V)/np.maximum((g*g).sum(-1),.2),-h,h)[:,None]*g
    o=obj(name,V.tolist(),[list(map(int,q)) for q in F])
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free()
    return o
def mat(name,hexa,rough,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    c=[int(hexa[i:i+2],16)/255 for i in(0,2,4)]; c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
    p.inputs['Base Color'].default_value=(*c,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=0
    m.diffuse_color=(*c,1); return m
Y=mat('Amarillo_goma','FFCB12',.32); O=mat('Naranja_pico','FF6F0F',.35); W=mat('Blanco_ojo','FFFFFF',.25); K=mat('Negro_pupila','0B0B10',.12); R=mat('Rubor','FFA51F',.45)
parts=[(mesh(body,(-34,-33,-3),(34,49,84),.7,'Cuerpo'),Y),(mesh(bill,(-14,-47,38),(14,-16,66),.45,'Pico'),O)]
# ojos: discos abombados apoyados sobre la cabeza
def hit(x,z):
    a,b=-60.,-12.
    for _ in range(50):
        m=(a+b)/2
        if body(A([[x,m,z]],float))[0]<0: b=m
        else: a=m
    p=A([[x,a,z]]); g=A([(body(p+.05*np.eye(3)[i])-body(p-.05*np.eye(3)[i]))[0] for i in range(3)])
    return Vector(p[0]),Vector(g).normalized()
def disc(name,x,z,r,m,lift=0,n0=None,p0=None):
    p,n=(p0,n0) if p0 is not None else hit(x,z)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,radius=1); o=bpy.context.object; o.name=name
    up=Vector((0,0,1)); ex=up.cross(n).normalized(); ey=n.cross(ex)
    for v in o.data.vertices: c=v.co.copy(); v.co=p+n*(c.z*r[2]+lift)+ex*c.x*r[0]+ey*c.y*r[1]
    o.data.update(); parts.append((o,m)); return p,n,ex,ey
for s,nm in((1,'izq'),(-1,'der')):
    p,n,ex,ey=disc('Ojo_'+nm,s*8.2,58.2,(4.3,5.3,1.7),W)
    q=p-ex*s*.7-ey*.3
    disc('Pupila_'+nm,0,0,(2.9,3.7,1.2),K,1.0,n,q)
    disc('Brillo_'+nm,0,0,(1.05,1.25,.5),W,1.95,n,q+ex*.9+ey*1.4)
for o,m in parts:
    o.data.materials.clear(); o.data.materials.append(m)
    for f in o.data.polygons: f.use_smooth=True
# escala exacta: 80 de largo (Y), centrado, apoyado en Z=0
co=np.array([v.co[:] for o,_ in parts for v in o.data.vertices]); lo,hi=co.min(0),co.max(0); k=80/(hi[1]-lo[1])
print('escala',k)
off=Vector((0,-(lo[1]+hi[1])/2,-lo[2]))
root=bpy.data.objects.new('Pato',None); bpy.context.collection.objects.link(root)
for o,_ in parts:
    for v in o.data.vertices: v.co=(v.co+off)*k
    o.data.update(); o.parent=root
bpy.ops.export_scene.gltf(filepath=D+'pato.glb',export_format='GLB',export_yup=True,export_apply=True)
reset(); bpy.ops.import_scene.gltf(filepath=D+'pato.glb')
al=[]
for o in list(bpy.data.objects):
    if o.type!='MESH': continue
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); b.to_mesh(o.data); b.free()
    report(o); al+=[(o.matrix_world@v.co)[:] for v in o.data.vertices]
al=np.array(al); print('TOTAL',al.min(0),al.max(0),np.ptp(al,0),[m.name for m in bpy.data.materials])
render([(.75,-1,.35),(1,0,.1),(0,-1,.08),(-.8,1,.6)],(0,0,37),215,D+'rev_pato',res=560)
