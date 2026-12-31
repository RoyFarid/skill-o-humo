import bpy, bmesh, math, sys
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
from math import sin,cos,tan,pi,radians,acos,sqrt

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)

def finish(bm,name):
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if bm.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me)
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
    bpy.ops.wm.stl_export(filepath=f'{name}.stl',export_selected_objects=True,global_scale=1,use_scene_unit=False,forward_axis='Y',up_axis='Z')

def cap(bm,loops):          # loops: listas de BMVert (exterior + agujeros)
    flat=[v for l in loops for v in l]
    for t in tessellate_polygon([[v.co for v in l] for l in loops]):
        bm.faces.new([flat[i] for i in t])
def wall(bm,a,b):
    n=len(a)
    for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))

def engranaje():
    reset(); z=24; m=2; rp=24; ra=26; rf=21.5; al=radians(20); rb=rp*cos(al)
    inv=lambda a: tan(a)-a
    half=lambda r: pi/(2*z)+inv(al)-inv(acos(min(1,rb/r)))
    # flanco: redondeo de raiz, tramo radial y evolvente
    hb=half(rb); q=.8                       # radio del redondeo de raiz
    flank=[]
    cr=rf+q; ca=hb+math.asin(q/cr)          # centro del redondeo, tangente a raiz y linea radial
    c=Vector((cr*cos(ca),cr*sin(ca)))
    a0=ca+pi; a1=hb-pi/2+2*pi               # del fondo a la linea radial
    for i in range(7):
        t=a0+(a1-a0)*i/6; p=c+q*Vector((cos(t),sin(t))); flank.append((p.length,math.atan2(p.y,p.x)))
    for i in range(15):
        r=rb+(ra-rb)*(i/14)**1.5; flank.append((r,half(r)))
    pts=[]
    for k in range(z):
        c0=2*pi*k/z
        for r,a in flank: pts.append((r,c0-a))
        ha=half(ra)
        for i in range(1,6): pts.append((ra,c0-ha+2*ha*i/6))
        for r,a in reversed(flank): pts.append((r,c0+a))
        e0=c0+flank[0][1]; e1=c0+2*pi/z-flank[0][1]
        for i in range(1,4): pts.append((rf,e0+(e1-e0)*i/4))
    loops=[[(r*cos(a),r*sin(a)) for r,a in pts]]
    circ=lambda x,y,r,n:[(x+r*cos(2*pi*i/n),y+r*sin(2*pi*i/n)) for i in range(n)]
    loops.append(circ(0,0,6,128))
    for k in range(6): loops.append(circ(15*cos(k*pi/3),15*sin(k*pi/3),3,72))
    bm=bmesh.new()
    B=[[bm.verts.new((*p,0)) for p in l] for l in loops]; T=[[bm.verts.new((*p,10)) for p in l] for l in loops]
    cap(bm,B); cap(bm,T)
    for b,t in zip(B,T): wall(bm,b,t)
    finish(bm,'engranaje')

def soporte():
    reset(); A=radians(70); W=40; h=5/sin(A); y5=22   # separacion labio-respaldo = 17
    F=lambda zz:y5+(zz-5)/tan(A)
    prof=[(0,0),(90,0),(90,5),(F(5)+h,5),(F(100)+h,100),(F(100),100),(F(5),5),(5,5),(5,15),(0,15)]
    bm=bmesh.new()
    L=[bm.verts.new((-W,*p)) for p in prof]; R=[bm.verts.new((W,*p)) for p in prof]
    
    for S in (L,R):   # tapas por zonas convexas, sin triangulos degenerados
        for t in ((0,1,2),(0,2,3),(0,3,6),(0,6,7),(0,7,8),(0,8,9),(6,3,4),(6,4,5)): bm.faces.new([S[i] for i in t])
    d=Vector((0,cos(A),sin(A))); n=Vector((0,sin(A),-cos(A)))
    c=Vector((0,F(40)+h/2,40)); N=128
    ring=lambda s:[bm.verts.new(c+s*2.5*n+7*(cos(2*pi*i/N)*Vector((1,0,0))+sin(2*pi*i/N)*d)) for i in range(N)]
    fr,bk=ring(-1),ring(1)
    for i in range(len(prof)):
        j=(i+1)%len(prof); quad=[L[i],L[j],R[j],R[i]]
        if i==3: cap(bm,[quad,bk])
        elif i==5: cap(bm,[quad,fr])
        else: bm.faces.new(quad)
    wall(bm,fr,bk); finish(bm,'soporte')
engranaje(); soporte()
