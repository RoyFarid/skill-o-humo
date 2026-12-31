import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comun import *
from mathutils.geometry import delaunay_2d_cdt
D=os.path.dirname(os.path.abspath(__file__))
def cap(loops):
    """Triangula contorno exterior (antihorario) + agujeros, sin crear vertices."""
    pts=[Vector(p) for l in loops for p in l]; ed=[]; fs=[]; k=0
    for l in loops: n=len(l); ed+=[(k+i,k+(i+1)%n) for i in range(n)]; k+=n
    v,e,f,ov,_,_=delaunay_2d_cdt(pts,ed,[],1,1e-7)
    assert len(v)==len(pts); m=[o[0] for o in ov]
    def dentro(q,l):
        r=False
        for i in range(len(l)):
            a,b=l[i-1],l[i]
            if (a[1]>q[1])!=(b[1]>q[1]) and q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0]: r=not r
        return r
    out=[]
    for t in f:
        c=sum((v[i] for i in t),Vector((0,0)))/3
        if dentro(c,loops[0]) and not any(dentro(c,h) for h in loops[1:]):
            a,b,d=(v[i] for i in t); t=[m[i] for i in t]
            out.append(t if (b-a).cross(d-a)>0 else t[::-1])
    return out
circ=lambda x,y,r,n:[(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n)) for i in range(n)]
def guardar(o,n):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.wm.stl_export(filepath=f'{D}/{n}.stl',export_selected_objects=True,global_scale=1,forward_axis='Y',up_axis='Z')
def revisar(n,*a,**k):
    reset(); bpy.ops.wm.stl_import(filepath=f'{D}/{n}.stl',forward_axis='Y',up_axis='Z'); check(bpy.context.object); render(f'{D}/rev_{n}',*a,**k)
# --- engranaje: evolvente, angulo de presion 20
reset(); N,mod,H=24,2,10; rp=N*mod/2; ra=rp+mod; rf=rp-1.25*mod; al=math.radians(20); rb=rp*math.cos(al)
inv=lambda r:(lambda t:math.tan(t)-t)(math.acos(min(1,rb/r)))
half=lambda r: math.pi/(2*N)-0.0015+inv(rp/1)-inv(max(r,rb))   # semiangulo del diente a radio r
rs=[rf]+list(np.linspace(rb,ra,12)); ext=[]
for i in range(N):
    c=2*math.pi*i/N
    P=[(r,c-half(r)) for r in rs]; h=half(ra)
    P+=[(ra,c+h*t) for t in(-.5,0,.5)]+[(r,c+half(r)) for r in rs[::-1]]
    a0=c+half(rf); a1=c+2*math.pi/N-half(rf); P+=[(rf,a0+(a1-a0)*t) for t in(.25,.5,.75)]
    ext+=[(r*math.cos(a),r*math.sin(a)) for r,a in P]
loops=[ext,circ(0,0,6,128)]+[circ(15*math.cos(k*math.pi/3),15*math.sin(k*math.pi/3),3,64) for k in range(6)]
p2=[p for l in loops for p in l]; n=len(p2); T=cap(loops)
V=[(*p,0) for p in p2]+[(*p,H) for p in p2]; F=[[a+n for a in t] for t in T]+[t[::-1] for t in T]; k=0
for j,l in enumerate(loops):
    m=len(l)
    for i in range(m):
        a,b=k+i,k+(i+1)%m; q=[a,b,b+n,a+n]; F.append(q if j==0 else q[::-1])
    k+=m
guardar(obj('engranaje',V,F),'engranaje')
# --- soporte
reset(); W=40; th=math.radians(70); yf=20.; dy=95/math.tan(th); e=5/math.sin(th)
prof=[(0,0),(90,0),(90,5),(yf+e,5),(yf+e+dy,100),(yf+dy,100),(yf,5),(5,5),(5,15),(0,15)]; n=len(prof)
V=[(-W,*p) for p in prof]+[(W,*p) for p in prof]; T=cap([prof])   # (y,z) antihorario -> normal +X
F=[[a+n for a in t] for t in T]+[t[::-1] for t in T]
for i in range(n):
    if i in(3,5): continue
    j=(i+1)%n; F.append([i,j,j+n,i+n])
u=np.array([0,math.cos(th),math.sin(th)]); nb=np.array([0,math.sin(th),-math.cos(th)])
C=np.array([0,yf+35/math.tan(th)+e/2,40.])                          # centro en el plano medio
M=128; c2=circ(0,0,7,M); base=len(V)
for s in(-2.5,2.5): V+=[tuple(C+nb*s+np.array([x,0,0])+u*y) for x,y in c2]
def cara(idx,off,flip):
    q=[((V[i][0]),float(np.dot(np.array(V[i])-C,u))) for i in idx]
    mp=list(idx)+[off+i for i in range(M)]
    for t in cap([q,c2]): t=[mp[i] for i in t]; F.append(t[::-1] if flip else t)
cara([6,6+n,5+n,5],base,False)        # frente (normal -Y,+Z)
cara([3,3+n,4+n,4],base+M,True)       # espalda
for i in range(M): j=(i+1)%M; F.append([base+i,base+M+i,base+M+j,base+j][::-1])
guardar(obj('soporte',V,F),'soporte')
revisar('engranaje',[(-60,50),(-90,89)],(0,0,5),130,mat=(.25,.4,.7,1))
revisar('soporte',[(-60,25),(0,5),(120,25)],(0,45,48),290,mat=(.8,.3,.15,1))
