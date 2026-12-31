import bpy, bmesh, math
from mathutils import Vector
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def obj(name,v,f):
    m=bpy.data.meshes.new(name); m.from_pydata(v,[],f); m.validate(); m.update()
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o); return o
def fix(o):
    b=bmesh.new(); b.from_mesh(o.data)
    bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-4)
    bmesh.ops.recalc_face_normals(b,faces=b.faces)
    bmesh.ops.triangulate(b,faces=b.faces)
    if b.calc_volume(signed=True)<0: bmesh.ops.reverse_faces(b,faces=b.faces)
    b.to_mesh(o.data); b.free()
def report(o):
    b=bmesh.new(); b.from_mesh(o.data)
    seen=set(); n=0
    for v in b.verts:
        if v in seen: continue
        n+=1; st=[v]; seen.add(v)
        while st:
            for e in st.pop().link_edges:
                for w in e.verts:
                    if w not in seen: seen.add(w); st.append(w)
    lo=[round(min(v.co[i] for v in b.verts),4) for i in range(3)]
    hi=[round(max(v.co[i] for v in b.verts),4) for i in range(3)]
    print(o.name,'bbox',lo,hi,'verts',len(b.verts),'open/nonmanifold',sum(not e.is_manifold for e in b.edges),
     'badwinding',sum(not e.is_contiguous for e in b.edges),'degenerate',sum(f.calc_area()<1e-7 for f in b.faces),
     'islands',n,'genus',1-(len(b.verts)-len(b.edges)+len(b.faces))/2,'vol',round(b.calc_volume(signed=True),2))
    b.free()
def stl(o,p):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.wm.stl_export(filepath=p,export_selected_objects=True,global_scale=1,forward_axis='Y',up_axis='Z')
def render(views,target,dist,path,res=420,color=None):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=24
    s.cycles.use_denoising=False
    s.render.resolution_x=s.render.resolution_y=res; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    bg=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value=(.75,.85,.95,1); bg.inputs[1].default_value=.6
    L=bpy.data.lights.new('s','SUN'); L.energy=2.5; L.angle=.3; lo=bpy.data.objects.new('s',L); s.collection.objects.link(lo); lo.rotation_euler=(.7,-.3,-.5)
    c=bpy.data.cameras.new('c'); c.lens=70; c.clip_end=5000; co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co
    for i,d in enumerate(views):
        d=Vector(d).normalized(); co.location=Vector(target)+d*dist
        co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
        s.render.filepath=f'{path}_{i}.png'; bpy.ops.render.render(write_still=True)
