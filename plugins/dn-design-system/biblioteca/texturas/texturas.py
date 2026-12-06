# Texturas de relevo do DN Design System, modeladas por código no Blender (só geometria nossa, nada copiado).
# Cada textura é um relevo 3D de verdade (malha de alturas), iluminado de lado e renderizado no Cycles com câmera
# ortográfica, num quadro que repete sem emenda. A imagem sai em cinza neutro (50% = plano): na página ela entra por
# cima da cor do design system com background-blend-mode, então é sempre tom sobre tom, sem cor nova.
# Uso: blender -b -P texturas.py -- PASTA_DE_SAIDA [nome ...]
# Depois, para a biblioteca: python normalizar.py PASTA_DE_SAIDA . (vira só luz e sombra translúcidas, pico de 0,03)
# e a lista com nome e tamanho do quadro de cada uma fica em texturas.json.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
saida = os.path.abspath(args[0]) if args else os.getcwd()
so = set(args[1:])
os.makedirs(saida, exist_ok=True)

M = 640            # pontos por lado de um quadro (a função de altura é periódica nele)
PX = 512           # lado da imagem
frac = lambda t: t - np.floor(t)

def suave(h, vezes=2):
    """Borra de leve, dando a volta nas bordas (o quadro continua repetindo sem emenda)."""
    for _ in range(vezes):
        h = (h + np.roll(h, 1, 0) + np.roll(h, -1, 0) + np.roll(h, 1, 1) + np.roll(h, -1, 1)) / 5
    return h

def carbono(u, v):
    n = 16; i = np.floor(u * n); j = np.floor(v * n); fu = frac(u * n); fv = frac(v * n)
    m = np.mod(i - j, 4)
    deitado = m < 2
    ao_longo = np.where(deitado, (m + fu) / 2, ((3 - m) + fv) / 2)
    atraves = np.where(deitado, fv, fu)
    h = 0.55 * np.sin(np.pi * atraves) ** 0.5 + 0.45 * np.sin(np.pi * ao_longo) ** 0.6
    h += 0.035 * np.sin(2 * np.pi * atraves * 6)          # os fios dentro de cada cabo
    return suave(0.011 * h, 1)

def trama(u, v):
    n = 16; i = np.floor(u * n); j = np.floor(v * n); fu = frac(u * n); fv = frac(v * n)
    deitado = np.mod(i + j, 2) == 0
    atraves = np.where(deitado, fv, fu); ao_longo = np.where(deitado, fu, fv)
    return suave(0.011 * np.sin(np.pi * atraves) ** 0.7 * (0.55 + 0.45 * np.sin(np.pi * ao_longo)), 2)

def _grade_alternada(u, v, n):
    lin = np.floor(v * n)
    x = frac(u * n + 0.5 * np.mod(lin, 2)) - 0.5; y = frac(v * n) - 0.5
    return np.sqrt(x * x + y * y)

def pontos(u, v):
    d = _grade_alternada(u, v, 10); r = 0.2
    return suave(0.016 * np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1)), 2)

def furos(u, v):
    d = _grade_alternada(u, v, 8); r = 0.19
    return suave(-0.016 * np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1)), 2)

def diamante(u, v):
    n = 8; tri = lambda t: 1 - np.abs(2 * frac(t) - 1)
    return suave(0.012 * np.minimum(tri(n * (u + v)), tri(n * (u - v))), 8)

def ondas(u, v):
    return 0.0035 * np.sin(2 * np.pi * (10 * v + 0.3 * np.sin(2 * np.pi * u)))

# (relevo, rugosidade do material, pico de contraste na imagem: quanto menor, mais discreta)
TEXTURAS = { 'carbono': (carbono, 0.32, 0.038), 'trama': (trama, 0.6, 0.028), 'pontos': (pontos, 0.5, 0.042), 'furos': (furos, 0.5, 0.042), 'diamante': (diamante, 0.42, 0.028), 'ondas': (ondas, 0.45, 0.026) }

def montar_cena():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    c = bpy.context.scene
    c.render.engine = 'CYCLES'; c.cycles.device = 'CPU'; c.cycles.samples = 256; c.cycles.use_denoising = True
    c.render.resolution_x = c.render.resolution_y = PX; c.render.resolution_percentage = 100
    c.render.image_settings.file_format = 'PNG'; c.render.image_settings.color_mode = 'RGB'
    c.view_settings.view_transform = 'Standard'; c.view_settings.look = 'None'
    c.render.filter_size = 1.0
    mundo = bpy.data.worlds.new('mundo'); mundo.use_nodes = True; c.world = mundo
    mundo.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
    mundo.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.45
    cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.ortho_scale = 1.0
    oc = bpy.data.objects.new('cam', cam); oc.location = (0.5, 0.5, 5); c.collection.objects.link(oc); c.camera = oc
    sol = bpy.data.lights.new('sol', 'SUN'); sol.energy = 2.6; sol.angle = math.radians(32)   # sol largo: sombra macia, o relevo ganha volume sem linha dura
    os_ = bpy.data.objects.new('sol', sol); c.collection.objects.link(os_)
    # luz de cima à esquerda, a uns 38 graus do plano
    direcao = Vector((1, -1, -1.1)).normalized()
    os_.rotation_euler = direcao.to_track_quat('-Z', 'Y').to_euler()
    return c

def malha(nome, fn, rug):
    lado = int(M * 1.5)                      # o quadro e um quarto de sobra de cada lado, para a luz e a sombra fecharem
    idx = np.arange(lado) - M // 4
    cs = idx / M
    u, v = np.meshgrid(np.arange(M) / M, np.arange(M) / M, indexing='xy')
    h1 = fn(u, v)
    h = h1[np.ix_(np.mod(idx, M), np.mod(idx, M))]
    xx, yy = np.meshgrid(cs, cs, indexing='xy')
    verts = np.stack([xx, yy, h], axis=-1).reshape(-1, 3).astype(np.float32)
    a = (np.arange(lado - 1)[None, :] + np.arange(lado - 1)[:, None] * lado).reshape(-1)
    faces = np.stack([a, a + 1, a + 1 + lado, a + lado], axis=-1).astype(np.int32)
    me = bpy.data.meshes.new(nome)
    me.vertices.add(len(verts)); me.vertices.foreach_set('co', verts.reshape(-1))
    me.loops.add(faces.size); me.loops.foreach_set('vertex_index', faces.reshape(-1))
    me.polygons.add(len(faces)); me.polygons.foreach_set('loop_start', np.arange(0, faces.size, 4, dtype=np.int32)); me.polygons.foreach_set('loop_total', np.full(len(faces), 4, dtype=np.int32))
    me.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
    me.update(); me.validate()
    mat = bpy.data.materials.new(nome); mat.use_nodes = True
    p = mat.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value = (0.5, 0.5, 0.5, 1); p.inputs['Roughness'].default_value = rug
    me.materials.append(mat)
    o = bpy.data.objects.new(nome, me); bpy.context.scene.collection.objects.link(o)
    return o

def neutro(arq, alvo):
    """Põe o plano em 50% de cinza e segura o contraste: relevo discreto, nada estoura."""
    img = bpy.data.images.load(arq); img.colorspace_settings.name = 'Non-Color'
    px = np.array(img.pixels[:], dtype=np.float32).reshape(PX, PX, 4)
    g = px[..., :3].mean(axis=-1)
    g = g - np.median(g)
    pico = max(np.percentile(np.abs(g), 99.5), 1e-4)
    g = np.clip(0.5 + g * (alvo / pico), 0.5 - 1.6 * alvo, 0.5 + 1.6 * alvo)
    px[..., 0] = px[..., 1] = px[..., 2] = g; px[..., 3] = 1
    img.pixels.foreach_set(px.reshape(-1)); img.filepath_raw = arq; img.file_format = 'PNG'; img.save()
    emenda = float(max(np.abs(g[:, 0] - g[:, -1]).mean(), np.abs(g[0, :] - g[-1, :]).mean()))
    print(f'TEXTURA {os.path.basename(arq)} emenda={emenda:.4f} min={g.min():.2f} max={g.max():.2f}')
    bpy.data.images.remove(img)

for nome, (fn, rug, alvo) in TEXTURAS.items():
    if so and nome not in so: continue
    cena = montar_cena()
    malha(nome, fn, rug)
    cena.render.filepath = os.path.join(saida, f'{nome}.png')
    bpy.ops.render.render(write_still=True)
    neutro(cena.render.filepath, alvo)
