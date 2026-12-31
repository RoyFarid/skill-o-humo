"""Filma una pieza girando, con la misma cámara, luz y calidad para ambos lados.
Uso: python filmar.py pieza.(stl|glb) carpeta_salida gris|naranja [cuadros] [tamaño] [solo_cuadro]"""
import bpy, math, sys, os
from mathutils import Vector
src, out, color = sys.argv[1:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 72; T = int(sys.argv[5]) if len(sys.argv) > 5 else 640
solo = int(sys.argv[6]) if len(sys.argv) > 6 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; os.makedirs(out, exist_ok=True)
glb = src.endswith('.glb')
(bpy.ops.import_scene.gltf if glb else bpy.ops.wm.stl_import)(filepath=src)
obs = [o for o in S.objects if o.type == 'MESH']; bpy.context.view_layer.update()
if not glb:
    m = bpy.data.materials.new('p'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (.30, .33, .37, 1) if color == 'gris' else (1, .105, .013, 1)
    b.inputs['Roughness'].default_value = .34; b.inputs['Metallic'].default_value = .15
    for o in obs: o.data.materials.clear(); o.data.materials.append(m)
pts = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
lo, hi = [Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max)]; c = (lo+hi)/2; R = max((p-c).length for p in pts)
eje = bpy.data.objects.new('eje', None); S.collection.objects.link(eje); bpy.context.view_layer.update()
for o in [o for o in S.objects if o.parent is None and o is not eje and o.type in ('MESH', 'EMPTY')]:
    w = o.matrix_world.copy(); o.parent = eje; o.matrix_world = w
eje.scale = (1/R,)*3
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.lens = 92
co.location = (0, -4.35, 2.15); co.rotation_euler = (-co.location).to_track_quat('-Z', 'Y').to_euler()
def luz(p, e, s):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = s; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = p; o.rotation_euler = (-Vector(p)).to_track_quat('-Z', 'Y').to_euler()
luz((-3, -3, 4), 210, 2.2); luz((4, -2, 1.5), 90, 3); luz((1, 4, 3), 200, 2)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .78, .82, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
r = S.render; r.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = 8; S.cycles.use_denoising = True; S.cycles.max_bounces = 3
r.film_transparent = True; r.resolution_x = r.resolution_y = T; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.use_persistent_data = True
S.view_settings.view_transform = 'Standard'
for i in ([solo] if solo is not None else range(N)):
    a = 2*math.pi*i/N; eje.rotation_euler = (0, 0, a)
    q = c/R; eje.location = (-(q.x*math.cos(a)-q.y*math.sin(a)), -(q.x*math.sin(a)+q.y*math.cos(a)), -q.z)
    r.filepath = f'{out}/{i:03d}.png'; bpy.ops.render.render(write_still=True)
