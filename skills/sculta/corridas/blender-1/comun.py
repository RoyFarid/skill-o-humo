import bpy, bmesh, numpy as np, math
from mathutils import Vector
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name,v,f,smooth=False):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(map(float,p)) for p in v],[],[tuple(map(int,q)) for q in f]); m.update()
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o)
    if smooth: m.shade_smooth()
    return o
def check(o):
    bm=bmesh.new(); bm.from_mesh(o.data)
    bad=sum(not e.is_manifold or not e.is_contiguous for e in bm.edges)
    seen=set(); n=0
    for v in bm.verts:
        if v in seen: continue
        n+=1; st=[v]; seen.add(v)
        while st:
            for e in st.pop().link_edges:
                for w in e.verts:
                    if w not in seen: seen.add(w); st.append(w)
    c=np.array([v.co[:] for v in bm.verts])
    chi=len(bm.verts)-len(bm.edges)+len(bm.faces)
    print(o.name,'malos',bad,'partes',n,'genero',(2*n-chi)/2,'vol',round(bm.calc_volume(signed=True),2),'min',c.min(0).round(3),'max',c.max(0).round(3),'caras',len(bm.faces),'degeneradas',sum(f.calc_area()<1e-6 for f in bm.faces))
    bm.free()
def render(path,views,target,dist,mat=None,res=420,samples=24,floor=0):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=samples
    sc.cycles.use_denoising=False
    sc.render.resolution_x=sc.render.resolution_y=res; sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
    bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value=(.75,.85,1,1); bg.inputs[1].default_value=.55
    if mat:
        m=bpy.data.materials.new('rev'); m.use_nodes=True
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=mat
        for o in list(sc.objects):
            if o.type=='MESH': o.data.materials.clear(); o.data.materials.append(m)
    s=dist*5; fl=obj('piso',[(-s,-s,floor),(s,-s,floor),(s,s,floor),(-s,s,floor)],[(0,1,2,3)])
    l=bpy.data.lights.new('sol','SUN'); l.energy=2.6; l.angle=.3; lo=bpy.data.objects.new('sol',l); sc.collection.objects.link(lo); lo.rotation_euler=(.7,-.5,.0)
    cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.lens=60; cam.clip_end=5000
    ims=[]
    for i,(az,el) in enumerate(views):
        a,e=math.radians(az),math.radians(el); d=Vector((math.cos(a)*math.cos(e),math.sin(a)*math.cos(e),math.sin(e)))
        co.location=Vector(target)+d*dist; co.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        fl.hide_render=el<0
        p=f'{path}_{i}.png'; sc.render.filepath=p; bpy.ops.render.render(write_still=True)
        im=bpy.data.images.load(p); ims.append(np.array(im.pixels[:]).reshape(res,res,-1))
    a=np.concatenate(ims,1); im=bpy.data.images.new('t',a.shape[1],res); im.pixels=a.astype(np.float32).ravel(); im.filepath_raw=path+'.png'; im.file_format='PNG'; im.save()
    import os
    for i in range(len(views)): os.remove(f'{path}_{i}.png')
