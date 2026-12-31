import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comun import *
D=os.path.dirname(os.path.abspath(__file__))
def ell(p,c,r,R=None):
    q=p-np.array(c,float)
    if R is not None: q=q@R
    r=np.array(r,float); k0=np.linalg.norm(q/r,axis=1); k1=np.linalg.norm(q/r**2,axis=1)+1e-9
    return k0*(k0-1)/k1
def cono(p,a,b,ra,rb):
    a,b=np.array(a,float),np.array(b,float); d=b-a; t=np.clip((p-a)@d/(d@d),0,1)
    return np.linalg.norm(p-a-t[:,None]*d,axis=1)-(ra+(rb-ra)*t)
def su(a,b,k): h=np.maximum(k-abs(a-b),0)/k; return np.minimum(a,b)-h*h*k/4
def rot(ax,g):
    a=math.radians(g); c,s=math.cos(a),math.sin(a)
    return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
HC=np.array([0,-13,51.]); HR=np.array([18.5,18.5,17.5])
def cuerpo(p):
    s=p.copy(); s[:,0]=abs(s[:,0])
    d=ell(s,(0,4,20),(25.5,32,20.5))
    d=su(d,ell(s,(0,-12,25),(20,18,18)),10)                      # pecho
    cola=su(cono(s,(0,24,25),(0,35,35),12,6),cono(s,(0,35,35),(0,39,43),6,2.2),6)
    d=su(d,cola,12)
    d=su(d,ell(s,HC,HR),9)                                       # cabeza
    # ala: tres plumas escalonadas
    ala=1e3
    for c,r,g in (((22.5,6,29),(5.5,18,8.5),14),((23,10,24),(5.2,15,6.5),12),((22.5,11,19),(4.8,11,5.5),10)):
        ala=su(ala,ell(s,c,r,rot('x',g)@rot('z',-9)),1.2) if not np.isscalar(ala) else ell(s,c,r,rot('x',g)@rot('z',-9))
    d=su(d,ala,1.8)
    # copete
    d=su(d,su(cono(s,(0,-10,66),(0,-5,72.5),3.2,1.5),cono(s,(0,-6,66),(0,1,70),3,1.3),1.5),4)
    return -su(-d,(s[:,2]-1.2),3)                                # base plana
def pico(p):
    s=p.copy(); x=abs(s[:,0]); s[:,0]=x
    s[:,2]-=.022*x**2                                             # sonrisa
    s[:,2]-=.02*np.maximum(-31-s[:,1],0)**2                        # punta respingada
    a=ell(s,(0,-31,47.6),(10.5,11.5,3.6)); b=ell(s,(0,-29.5,44),(8.2,9.3,2.9))
    d=su(a,b,.8)
    return -su(-d,ell(p*[0,1,1]+np.c_[x,0*x,0*x],(3,-35.5,52.2),(1,1.6,1.3)),.6)   # narinas
def malla(name,fn,lo,hi,paso,col,rough):
    """Superficie de fn=0 por 'surface nets' + proyeccion de Newton."""
    ax=[np.arange(l,h+paso,paso) for l,h in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); S=G.shape[:3]
    f=np.concatenate([fn(q) for q in np.array_split(G.reshape(-1,3),40)]).reshape(S); ins=f<0
    n=np.zeros([k-1 for k in S],int)
    for i in(0,1):
        for j in(0,1):
            for k in(0,1): n+=ins[i:S[0]-1+i,j:S[1]-1+j,k:S[2]-1+k]
    act=(n>0)&(n<8); idx=-np.ones(act.shape,int); idx[act]=np.arange(act.sum())
    v=(np.argwhere(act)+.5)*paso+np.array(lo); F=[]
    for a in range(3):
        b,c=(a+1)%3,(a+2)%3; s0=[slice(None)]*3; s1=s0[:]; s0[a]=slice(0,-1); s1[a]=slice(1,None)
        A,B=ins[tuple(s0)],ins[tuple(s1)]
        for m,fl in((A&~B,0),(~A&B,1)):
            e=np.argwhere(m); eb=np.eye(3,dtype=int)[b]; ec=np.eye(3,dtype=int)[c]
            q=np.stack([idx[tuple((e-o).T)] for o in(eb+ec,ec,0*eb,eb)],1); F.append(q[:,::-1] if fl else q)
    F=np.concatenate(F)
    E=np.unique(np.sort(np.concatenate([F[:,[i,(i+1)%4]] for i in range(4)]),1),axis=0); deg=np.bincount(E.ravel(),minlength=len(v))[:,None]
    def grad(v): h=.02; return np.stack([(fn(v+h*u)-fn(v-h*u))/(2*h) for u in np.eye(3)],1)
    def proy(v,n):
        for _ in range(n): g=grad(v); v=v-np.clip(fn(v)[:,None]*g/np.maximum((g*g).sum(1,keepdims=True),.2),-paso,paso)
        return v
    for _ in range(8):
        s=np.zeros_like(v); np.add.at(s,E[:,0],v[E[:,1]]); np.add.at(s,E[:,1],v[E[:,0]]); v=proy(v+.6*(s/deg-v),1)
    v=proy(v,4); o=obj(name,v,F,True); o.data.materials.append(mat(name,col,rough)); return o
def mat(name,col,rough):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; m.diffuse_color=(*col,1); return m
def disco(name,c,R,r,mt):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20); o=bpy.context.object; o.name=o.data.name=name
    v=np.array([q.co[:] for q in o.data.vertices])*r@R.T+c
    o.data.vertices.foreach_set('co',v.ravel().astype(np.float32)); o.data.update(); o.data.shade_smooth(); o.data.materials.append(mt); return o
reset()
malla('cuerpo',cuerpo,(-32,-36,-2),(32,46,78),.9,(1,.62,.015),.28)
malla('pico',pico,(-14,-46,38),(14,-16,58),.45,(1,.17,.01),.3)
bl,ng,br=mat('ojo_blanco',(.95,.95,.95),.2),mat('ojo_negro',(.008,.008,.012),.08),mat('ojo_brillo',(1,1,1),.2)
for s,l in((-1,'der'),(1,'izq')):
    n=np.array([s*.62,-.72,.27]); n/=np.linalg.norm(n)
    t=.0; P=HC.copy()
    for _ in range(60): P=P-n*cuerpo(P[None])[0]                 # avanza hasta la superficie
    g=np.array([(cuerpo((P+.05*u)[None])-cuerpo((P-.05*u)[None]))[0] for u in np.eye(3)]); w=g/np.linalg.norm(g)
    u=np.cross([0,0,1],w); u/=np.linalg.norm(u); R=np.stack([u,np.cross(w,u),w],1); L=lambda a,b,c:P+R@np.array([a,b,c])
    disco('ojo_blanco_'+l,L(0,0,-.3),R,(4.7,5.9,1.7),bl)
    disco('pupila_'+l,L(-s*.7,-.4,.75),R,(3.3,4.4,1.25),ng)
    disco('brillo_'+l,L(-s*.7+1.0,1.4,1.72),R,(1.15,1.35,.45),br)
# escala exacta: largo 80 en Y, apoyado en Z=0
O=[o for o in bpy.data.objects]; A=np.concatenate([[v.co[:] for v in o.data.vertices] for o in O]); lo,hi=A.min(0),A.max(0); k=80/(hi[1]-lo[1])
print('antes',lo,hi)
for o in O:
    v=(np.array([q.co[:] for q in o.data.vertices])-[0,(lo[1]+hi[1])/2,lo[2]])*k
    o.data.vertices.foreach_set('co',v.ravel().astype(np.float32)); o.data.update()
bpy.ops.export_scene.gltf(filepath=D+'/pato.glb',export_format='GLB',export_yup=True)
reset(); bpy.ops.import_scene.gltf(filepath=D+'/pato.glb')
B=[]
for o in bpy.data.objects:
    if o.type=='MESH': B+=[tuple(o.matrix_world@v.co) for v in o.data.vertices]
    print(o.name,[m.name for m in o.data.materials] if o.data else '')
print('final',np.min(B,0),np.max(B,0))
render(D+'/rev_pato',[(-50,18),(0,8),(-90,8),(130,30)],(0,0,34),260,res=520,samples=32)
