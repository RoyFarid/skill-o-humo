# f=frente, s=lado, z=arriba (mm). Al final mira a -Y y se normaliza a 80 de largo.
import bpy, numpy as np, math
from mathutils import Matrix
bpy.utils.expose_bundled_modules()
import openvdb as vdb
bpy.ops.wm.read_factory_settings(use_empty=True)
def rot(p,ax,deg):
    a=math.radians(deg); c,s=math.cos(a),math.sin(a); x,y,z=p
    return {'x':(x,c*y+s*z,-s*y+c*z),'y':(c*x-s*z,y,s*x+c*z),'z':(c*x+s*y,-s*x+c*y,z)}[ax]
def ell(p,c,r,rots=()):
    q=tuple(p[i]-c[i] for i in range(3))
    for ax,d in rots: q=rot(q,ax,d)
    k0=np.sqrt(sum((q[i]/r[i])**2 for i in range(3))); k1=np.sqrt(sum((q[i]/r[i]**2)**2 for i in range(3)))
    return k0*(k0-1)/np.maximum(k1,1e-6)
def smin(a,b,k):
    h=np.maximum(k-abs(a-b),0)/k; return np.minimum(a,b)-h*h*h*k/6
def smax(a,b,k): return -smin(-a,-b,k)
def cone(p,a,b,ra,rb):
    a=np.array(a,float); b=np.array(b,float); d=b-a
    t=np.clip(sum((p[i]-a[i])*d[i] for i in range(3))/d.dot(d),0,1)
    return np.sqrt(sum((p[i]-a[i]-t*d[i])**2 for i in range(3)))-(ra+(rb-ra)*t)
def mesh(name,fn,lo,hi,h,mat):
    ax=[np.arange(lo[i],hi[i]+h,h,dtype=np.float32) for i in range(3)]
    d=fn(np.meshgrid(*ax,indexing='ij',sparse=True)).astype(np.float32)
    g=vdb.FloatGrid(10.0); g.copyFromArray(np.clip(d,-9,9)); g.transform=vdb.createLinearTransform(h)
    v,q=g.convertToQuads(isovalue=0)
    v=v+np.array(lo)
    v=np.stack([v[:,1],-v[:,0],v[:,2]],1)      # f->-Y, s->X
    me=bpy.data.meshes.new(name); me.from_pydata(v.tolist(),[],q.tolist()); me.update()
    if sum((f.center.dot(f.normal)-0)*f.area for f in me.polygons)<0: me.flip_normals()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); me.materials.append(mat)
    bpy.context.view_layer.objects.active=ob
    m=ob.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=4; bpy.ops.object.modifier_apply(modifier='s')
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); return ob
def mat(n,hexa,rough,coat=0):
    c=[((int(hexa[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4)]
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat
    m.diffuse_color=(*c,1); return m
AM=mat('Amarillo','FFC814',.32,.3); NA=mat('Naranja','FF7A0A',.35,.3); BL=mat('Blanco','FFFFFF',.2); NE=mat('Negro','0B0B10',.08,.5); RO=mat('Rubor','FF9A3C',.45)

HC=(15,0,52); HR=17.5
def cabeza(p): return ell(p,HC,(HR,HR*1.02,HR*.97))
def cuerpo(p):
    f,s,z=p; sa=(f,abs(s),z)
    d=ell(p,(-1,0,19),(33,25.5,20.5))
    d=smin(d,ell(p,(14,0,23),(20,20,18)),10)                  # pecho
    # cola: cono curvo aplanado y respingado
    q=(f,s*.62,z)
    t=smin(cone(q,(-22,0,24),(-35,0,33),11,6.5),cone(q,(-35,0,33),(-41,0,44),6.5,2.2),6)
    d=smin(d,t,10)
    d=smax(d,-z+1.2,5)                                        # fondo plano
    d=smin(d,cabeza(p),9)
    # copete
    d=smin(d,cone(p,(13,0,66),(9,0,71.5),4.6,3),4); d=smin(d,cone(p,(9,0,71.5),(3.5,0,75),3,1.3),3)
    # alas: gota con punta levantada y tres plumas
    w=ell(sa,(1,23.2,24.5),(16,5.6,11),(('y',-12),('z',-6)))
    for a,b,r in (((-5,23,29),(-24,20.5,35.5),5.6),((-5,24,23.5),(-20.5,22.2,27),5.4),((-4,24,18.5),(-15.5,23.4,19.5),4.8)):
        w=smin(w,cone(sa,a,b,r,r*.58),1.2)
    return smin(d,w,1.8)
def pico(p):
    f,s,z=p; sa=(f,abs(s),z)
    # el pico se ensancha al frente y se curva hacia arriba en la punta y comisuras
    lift=.012*np.maximum(f-30,0)**2+.018*s*s
    q=(f,s,z-lift)
    sup=smin(ell(q,(36,0,49.6),(12,11,3.3)),ell(q,(30,0,51),(8,7.5,5.2)),5)
    inf=ell(q,(31.5,0,45.9),(9.5,7.8,2.3),(('y',10),))
    d=smin(sup,inf,1.2)
    nar=ell(sa,(37.5,3.1,54.3),(1.6,.8,1.0))
    return smax(d,-nar,.8)
B=mesh('Cuerpo',cuerpo,(-52,-36,-4),(42,36,82),.8,AM)
K=mesh('Pico',pico,(16,-16,36),(54,16,64),.45,NA)

from mathutils import Vector
from mathutils.bvhtree import BVHTree
def dir_(az,el):
    a,e=math.radians(az),math.radians(el); return Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))
bv=BVHTree.FromObject(B,bpy.context.evaluated_depsgraph_get())
C=Vector((HC[1],-HC[0],HC[2]))
def boton(name,o,d,rx,ry,rz,m,seg=40):
    """disco abombado apoyado en o, eje d"""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=seg//2)
    ob=bpy.context.object; ob.name=ob.data.name=name
    ob.data.transform(Matrix.Translation(o)@d.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((rx,ry,rz,1)))
    ob.data.materials.append(m); ob.data.polygons.foreach_set('use_smooth',[True]*len(ob.data.polygons)); return ob
for sg,n in ((1,'Izq'),(-1,'Der')):
    d=dir_(36*sg,20); hit,_,_,_=bv.ray_cast(C+d*60,-d)
    boton('Ojo_blanco_'+n,hit-d*.5,d,4.7,5.8,2.2,BL)
    d2=(d+Vector((-.035*sg,0,-.005))).normalized(); o=hit+d*.55
    ob=boton('Pupila_'+n,o+Vector((-.5*sg,-.2,-.2)),d2,3.4,4.4,1.75,NE)
    r=Vector((0,0,1)).cross(d).normalized(); u=d.cross(r)
    boton('Brillo_'+n,o+d*1.45+r*(.55)+u*1.7,d,1.15,1.35,.55,BL,20)
    d3=dir_(56*sg,-9); h3,nn,_,_=bv.ray_cast(C+d3*60,-d3)
    boton('Mejilla_'+n,h3-nn*.25,nn,3.6,2.7,.6,RO,32)
# normalizar a 80 de largo, base en z=0, centrado
obs=[o for o in bpy.data.objects if o.type=='MESH']
P=np.concatenate([np.array([v.co for v in o.data.vertices]) for o in obs]); lo,hi=P.min(0),P.max(0); k=80/(hi[1]-lo[1])
M=Matrix.Scale(k,4)@Matrix.Translation((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2]))
for o in obs: o.data.transform(M)
print('dims',(hi-lo)*k,'k',k,'caras',{o.name:len(o.data.polygons) for o in obs})
from revisar import cam_render
import sys
bpy.ops.wm.save_as_mainfile(filepath='/tmp/pato_tmp.blend') if 0 else None
# glTF usa metros: 80 mm = 0.08
for o in obs: o.data.transform(Matrix.Scale(.001,4))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='pato.glb',export_format='GLB',export_yup=True,use_selection=True)
