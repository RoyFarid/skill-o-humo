import bpy
from revisar import cam_render
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath='pato.glb')
import numpy as np
P=np.array([(o.matrix_world@v.co)[:] for o in bpy.data.objects if o.type=='MESH' for v in o.data.vertices]); print('REIMPORT',P.min(0),P.max(0))
cam_render((0,0,.036),.105,[(.8,-1,.35),(1,-.15,.3),(0,-1,.1),(-.8,1,.6)],'rev_pato',560)
