import bpy,bmesh,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
def cam_render(center,size,dirs,out,res=640,light=1):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=24; s.cycles.use_denoising=False
    s.render.resolution_x=s.render.resolution_y=res; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.88,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
    l=bpy.data.lights.new('s','SUN'); l.energy=2.6; l.angle=.3; lo=bpy.data.objects.new('s',l); s.collection.objects.link(lo); lo.rotation_euler=(.7,-.35,-.5)
    c=bpy.data.cameras.new('c'); c.type='ORTHO'; c.ortho_scale=size; c.clip_end=size*20; c.clip_start=size/1000; co=bpy.data.objects.new('c',c); s.collection.objects.link(co); s.camera=co
    for i,d in enumerate(dirs):
        d=Vector(d).normalized(); co.location=Vector(center)+d*size*3; co.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        s.render.filepath=f'{out}_{i}.png'; bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    import os; os.chdir('/home/claude/sculta/run/blender-2')
    for n,cen,sz,dirs in [('engranaje',(0,0,5),66,[(0,-.001,1),(.5,-1,.9)]),('soporte',(0,45,45),150,[(1,-1.2,.7),(1,0,0),(-1,1.2,.5)])]:
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.wm.stl_import(filepath=n+'.stl',forward_axis='Y',up_axis='Z')
        o=bpy.context.object; bm=bmesh.new(); bm.from_mesh(o.data)
        bad=sum(len(e.link_faces)!=2 for e in bm.edges); noncont=sum(not e.is_contiguous for e in bm.edges)
        seen=set(); isl=0
        for v in bm.verts:
            if v in seen: continue
            isl+=1; st=[v]; seen.add(v)
            while st:
                for e in st.pop().link_edges:
                    for x in e.verts:
                        if x not in seen: seen.add(x); st.append(x)
        chi=len(bm.verts)-len(bm.edges)+len(bm.faces)
        co=[v.co for v in bm.verts]
        print(n,'min',[round(min(c[i] for c in co),3) for i in range(3)],'max',[round(max(c[i] for c in co),3) for i in range(3)],'malas',bad,noncont,'islas',isl,'genus',1-chi/2,'vol',bm.calc_volume(signed=True),'deg',sum(f.calc_area()<1e-7 for f in bm.faces))
        cam_render(cen,sz,dirs,'rev_'+n)
