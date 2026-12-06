# Garrafa ORLA Gota modelada por código no Blender (só geometria nossa, nada copiado).
# Uso: blender -b -P garrafa.py -- PASTA_DE_SAIDA
# Sai: sombra.png (tudo branco, luz e sombra reais, Cycles) e mascara-PARTE.png (corpo, tampa, acento) para recolorir na página.
import bpy, bmesh, math, sys, os
from mathutils import Vector

saida = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.getcwd()
os.makedirs(saida, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene

def material(nome, rug, brilho=0.5, coat=0.0):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (0.8, 0.8, 0.8, 1)
    p.inputs['Roughness'].default_value = rug
    if 'Specular IOR Level' in p.inputs: p.inputs['Specular IOR Level'].default_value = brilho
    if 'Coat Weight' in p.inputs: p.inputs['Coat Weight'].default_value = coat
    return m

MAT = { 'corpo': material('corpo', 0.42, 0.5, 0.25), 'tampa': material('tampa', 0.55, 0.4), 'acento': material('acento', 0.25, 0.6, 0.4) }

def torneado(nome, perfil, parte, passos=96, sub=2):
    """Gira um perfil (r, z) em volta do eixo Z."""
    me = bpy.data.meshes.new(nome); bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in perfil]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=passos, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(nome, me); cena.collection.objects.link(ob)
    ob.data.materials.append(MAT[parte]); ob['parte'] = parte
    for p in ob.data.polygons: p.use_smooth = True
    if sub: ob.modifiers.new('sub', 'SUBSURF').levels = sub; ob.modifiers['sub'].render_levels = sub
    return ob

# Corpo: ombro suave, cintura reta, pé arredondado
torneado('corpo', [(0, 0.036), (0.030, 0.036), (0.0385, 0.040), (0.0400, 0.048), (0.0400, 0.150), (0.0400, 0.188), (0.0392, 0.200),
                   (0.0360, 0.212), (0.0310, 0.220), (0.0285, 0.226), (0.0280, 0.229), (0, 0.229)], 'corpo')
# Base de silicone (luva no pé)
torneado('base', [(0, 0.0), (0.034, 0.0), (0.0405, 0.002), (0.0418, 0.008), (0.0418, 0.040), (0.0412, 0.044), (0.0398, 0.046), (0.0396, 0.040), (0, 0.040)], 'tampa')
# Anel de destaque entre corpo e tampa
torneado('anel', [(0.0250, 0.227), (0.0296, 0.2272), (0.0302, 0.2300), (0.0302, 0.2350), (0.0296, 0.2378), (0.0250, 0.238)], 'acento')
# Tampa com topo arredondado
torneado('tampa', [(0, 0.238), (0.0288, 0.238), (0.0296, 0.241), (0.0296, 0.266), (0.0288, 0.272), (0.0262, 0.2755), (0.020, 0.2770), (0, 0.2772)], 'tampa')
# Frisos da tampa (pega)
for i in range(28):
    a = i / 28 * math.tau
    bpy.ops.mesh.primitive_cube_add(size=1, location=(math.cos(a) * 0.0296, math.sin(a) * 0.0296, 0.2535), rotation=(0, 0, a))
    f = bpy.context.object; f.scale = (0.0016, 0.0022, 0.022); f.data.materials.append(MAT['tampa']); f['parte'] = 'tampa'
    bv = f.modifiers.new('bv', 'BEVEL'); bv.width = 0.0006; bv.segments = 3
# Alça em arco por cima da tampa
bpy.ops.mesh.primitive_torus_add(major_radius=0.0175, minor_radius=0.0042, major_segments=96, minor_segments=24, location=(0, 0, 0.274), rotation=(math.radians(90), 0, 0))
al = bpy.context.object; al.data.materials.append(MAT['tampa']); al['parte'] = 'tampa'
bpy.ops.object.shade_smooth()
# Selo na frente do corpo
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.0402, 0.128))
s = bpy.context.object; s.scale = (0.026, 0.002, 0.0085); s.data.materials.append(MAT['acento']); s['parte'] = 'acento'
bv = s.modifiers.new('bv', 'BEVEL'); bv.width = 0.0035; bv.segments = 6
bpy.ops.object.shade_smooth()

# Chão que só recebe sombra
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 0)); chao = bpy.context.object; chao.is_shadow_catcher = True; chao['parte'] = 'chao'

# Câmera e luz
cam = bpy.data.cameras.new('cam'); cam.lens = 85; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24
co = bpy.data.objects.new('cam', cam); cena.collection.objects.link(co); cena.camera = co
co.location = (0.36, -1.18, 0.40)
alvo = Vector((0, 0, 0.142)); co.rotation_euler = (alvo - co.location).to_track_quat('-Z', 'Y').to_euler()
def luz(nome, loc, energia, tam, cor=(1, 1, 1), sombra=True):
    l = bpy.data.lights.new(nome, 'AREA'); l.energy = energia; l.size = tam; l.color = cor; l.use_shadow = sombra
    o = bpy.data.objects.new(nome, l); cena.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 0.14)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
luz('chave', (-0.35, -0.45, 0.95), 4.5, 0.9)
luz('recorte', (0.5, 0.35, 0.40), 6, 0.12, sombra=False)
luz('topo', (0.0, -0.1, 0.9), 0.8, 0.9)
luz('faixa', (0.45, -0.5, 0.25), 2.5, 0.06, sombra=False)
mundo = bpy.data.worlds.new('mundo'); cena.world = mundo; mundo.use_nodes = True
mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (0.5, 0.5, 0.5, 1); mundo.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.05

r = cena.render; r.resolution_x = 520; r.resolution_y = 780; r.film_transparent = True
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
cena.view_settings.view_transform = 'Standard'

# 1) Sombra: tudo branco, Cycles
r.engine = 'CYCLES'; cena.cycles.samples = 96; cena.cycles.use_denoising = True
r.filepath = os.path.join(saida, 'sombra.png'); bpy.ops.render.render(write_still=True)
# Separa luz (multiplica a cor) e brilho (soma por cima), normalizando pela parte clara do corpo
import numpy as np
img = bpy.data.images.load(os.path.join(saida, 'sombra.png')); W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)
L = 0.2126 * px[..., 0] + 0.7152 * px[..., 1] + 0.0722 * px[..., 2]; A = px[..., 3]
ref = np.percentile(L[A > 0.99], 82)
luzv = np.clip(L / ref, 0, 1)
# Sombra do chão (alfa parcial) some antes da borda: elipse em volta do pé da garrafa
yy, xx = np.mgrid[0:H, 0:W]
queda = np.clip(1 - (((xx - W / 2) / (W * 0.42)) ** 2 + ((yy - H * 0.12) / (H * 0.16)) ** 2), 0, 1) ** 0.8
no_chao = A < 0.995
A = np.where(no_chao, A * queda, A)
out = np.zeros_like(px); out[..., 0] = out[..., 1] = out[..., 2] = luzv; out[..., 3] = A
lz = bpy.data.images.new('luz', W, H, alpha=True); lz.pixels = out.ravel(); lz.filepath_raw = os.path.join(saida, 'luz.png'); lz.file_format = 'PNG'; lz.save()
bv = (np.clip((L - 0.86) / 0.14, 0, 1) ** 1.5) * 0.75
out2 = np.ones_like(px); out2[..., 3] = bv * A
br = bpy.data.images.new('brilho', W, H, alpha=True); br.pixels = out2.ravel(); br.filepath_raw = os.path.join(saida, 'brilho.png'); br.file_format = 'PNG'; br.save()
print('REF', ref, 'pct', [round(float(np.percentile(L[A > 0.99], q)),3) for q in (5,25,50,82,98)])

# 2) Máscaras: emissão branca na parte, holdout no resto (bordas iguais às do render)
cena.cycles.samples = 16; cena.cycles.use_denoising = False
emis = bpy.data.materials.new('emis'); emis.use_nodes = True; nt = emis.node_tree; nt.nodes.clear()
e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Strength'].default_value = 1; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
hold = bpy.data.materials.new('hold'); hold.use_nodes = True; nt = hold.node_tree; nt.nodes.clear()
h = nt.nodes.new('ShaderNodeHoldout'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(h.outputs[0], o.inputs[0])
chao.hide_render = True
for parte in ('corpo', 'tampa', 'acento'):
    for ob in cena.objects:
        if ob.type == 'MESH' and ob.get('parte') in ('corpo', 'tampa', 'acento'):
            ob.data.materials.clear(); ob.data.materials.append(emis if ob['parte'] == parte else hold)
    r.filepath = os.path.join(saida, f'mascara-{parte}.png'); bpy.ops.render.render(write_still=True)
print('GARRAFA OK', saida)
