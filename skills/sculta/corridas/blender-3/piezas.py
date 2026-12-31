from common import *
from mathutils.geometry import delaunay_2d_cdt
D='/home/claude/sculta/run/blender-3/'
reset()
# --- engranaje
z,m,pa=24,2,math.radians(20); rp=z*m/2; rb=rp*math.cos(pa); ro=26; rr=rp-1.25*m
inv=lambda a: math.tan(a)-a
half=lambda r: math.pi/(2*z)-0.04/rp+inv(pa)-inv(math.acos(min(1,rb/r)))   # juego leve
P=lambda r,a: Vector((r*math.cos(a),r*math.sin(a)))
out=[]; rs=[rb+(ro-rb)*(i/14)**1.5 for i in range(15)]
hb=half(rb); pitch=2*math.pi/z; rf=0.55 # redondeo del pie
for k in range(z):
    c=k*pitch
    # pie: Bezier entre circulo de raiz y flanco radial
    def foot(sg):
        p0=P(rr,c+sg*(hb+rf/rr)); p1=P(rr,c+sg*hb); p2=P(rr+rf,c+sg*hb)
        return [p0*(1-t)**2+p1*2*t*(1-t)+p2*t*t for t in [i/6 for i in range(7)]]
    out+=foot(-1)+[P(r,c-half(r)) for r in rs]
    h=half(ro); out+=[P(ro,c+h*t) for t in(-.5,0,.5)]
    out+=[P(r,c+half(r)) for r in reversed(rs)]+foot(1)[::-1]
    a0=c+hb+rf/rr; a1=c+pitch-hb-rf/rr; out+=[P(rr,a0+(a1-a0)*t) for t in(.25,.5,.75)]
loops=[out]; circ=lambda x,y,r,n:[Vector((x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n))) for i in range(n)]
holes=[(0,0,6,128)]+[(15*math.cos(i*math.pi/3),15*math.sin(i*math.pi/3),3,96) for i in range(6)]
loops+=[circ(*h) for h in holes]
pts=[p for l in loops for p in l]; ed=[];s=0
for l in loops: ed+=[(s+i,s+(i+1)%len(l)) for i in range(len(l))]; s+=len(l)
V,_,F,_,_,_=delaunay_2d_cdt(pts,ed,[],1,1e-7)
assert len(V)==len(pts)
def keep(f):
    c=sum((V[i] for i in f),Vector((0,0)))/len(f)
    # dentro del poligono exterior (paridad) y fuera de agujeros
    ins=False
    for i in range(len(out)):
        a,b=out[i],out[i-1]
        if (a.y>c.y)!=(b.y>c.y) and c.x<(b.x-a.x)*(c.y-a.y)/(b.y-a.y)+a.x: ins=not ins
    return ins and all((c-Vector(h[:2])).length>h[2]*math.cos(math.pi/h[3])-1e-6 for h in holes)
F=[f for f in F if keep(f)]
n=len(V); cnt={}
for f in F:
    for a,b in zip(f,f[1:]+f[:1]): cnt[(a,b)]=1
side=[(a,b,b+n,a+n) for a,b in cnt if (b,a) not in cnt]
g=obj('engranaje',[(*p,0) for p in V]+[(*p,10) for p in V],[f[::-1] for f in F]+[tuple(i+n for i in f) for f in F]+side)
fix(g); stl(g,D+'engranaje.stl')
# --- soporte
t=math.radians(70); ct=1/math.tan(t); th=5/math.sin(t)
y5=20.0                       # cara frontal del respaldo en Z=5 -> separacion 15
f=lambda Z:y5+(Z-5)*ct
prof=[(0,0),(90,0),(90,5),(f(5)+th,5),(f(100)+th,100),(f(100),100),(f(5),5),(5,5),(5,15),(0,15)]
k=len(prof)
s=obj('soporte',[(-40,*p) for p in prof]+[(40,*p) for p in prof],[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)])
b=bmesh.new(); b.from_mesh(s.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(s.data); b.free()
nrm=Vector((0,-math.sin(t),math.cos(t)))
bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=7,depth=14,location=(0,f(40)+th/2,40),rotation=nrm.to_track_quat('Z','X').to_euler())
c=bpy.context.object
md=s.modifiers.new('b','BOOLEAN'); md.object=c; md.operation='DIFFERENCE'; md.solver='EXACT'
bpy.context.view_layer.objects.active=s; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(c)
fix(s); stl(s,D+'soporte.stl')
# --- verificar releyendo
reset()
for nme,tg,ds,vw in(('engranaje',(0,0,5),150,[(0,0,1),(1,-1.5,1.6)]),('soporte',(0,42,48),330,[(1,-1.4,.8),(1,0,0),(-1,1.4,.6)])):
    reset(); bpy.ops.wm.stl_import(filepath=D+nme+'.stl'); o=bpy.context.object
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); b.to_mesh(o.data); b.free()
    report(o)
    if nme=='soporte':
        c0=Vector((0,f(40)+th/2,40)); r=[]
        for v in o.data.vertices:
            d=v.co-c0; a=d.dot(nrm); q=(d-nrm*a).length
            if q<8 : r.append((round(q,3),round(a,3)))
        print('agujero radios/axial',sorted(set(r)), 'gap',f(5)-5)
        print('angulo',[round(math.degrees(math.acos(abs(p.normal.z))),3) for p in o.data.polygons if 0.05<abs(p.normal.z)<.9 and abs(p.normal.x)<1e-4 and p.area>50])
    render(vw,tg,ds,D+'rev_'+nme)
