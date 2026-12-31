import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from comun import *
reset(); bpy.ops.import_scene.gltf(filepath='pato.glb')
for o in bpy.data.objects:
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bm.to_mesh(o.data); check(o)
    if o.name=='cuerpo':
        for e in bm.edges:
            if len(e.link_faces)==2 and e.calc_face_angle(0)>.6: print('arista viva',(e.verts[0].co[:]),e.calc_face_angle())
render('rev_z2',[(60,25),(90,30)],(0,-5,38),110,mat=(.5,.5,.5,1),res=600,samples=48)
