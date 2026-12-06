# Deixa as texturas renderizadas pelo texturas.py prontas para a biblioteca. O render sai em cinza neutro (50% = plano);
# aqui ele vira só luz e sombra: branco translúcido onde o relevo clareia, preto translúcido onde escurece, nada onde é
# plano. É a mesma conta de misturar o cinza por cima da cor (hard-light), mas funciona sobre qualquer fundo, inclusive
# cartão transparente. O pico de contraste fica em 0,03: a textura é tom sobre tom e MUITO discreta.
# Uso: python normalizar.py PASTA_DO_RENDER PASTA_DA_BIBLIOTECA [pico]
import sys, os, glob
from PIL import Image

origem, destino = sys.argv[1], sys.argv[2]
pico = float(sys.argv[3]) if len(sys.argv) > 3 else 0.03
for arq in sorted(glob.glob(os.path.join(origem, '*.png'))):
    im = Image.open(arq).convert('L')
    px = list(im.tobytes())
    media = sum(px) / len(px)
    maior = max(max(px) - media, media - min(px)) or 1
    k = min(1.0, pico * 255 / maior)
    luz = bytes(255 if p > media else 0 for p in px)
    alfa = bytes(min(255, round(2 * abs(p - media) * k)) for p in px)
    sai = Image.merge('LA', (Image.frombytes('L', im.size, luz), Image.frombytes('L', im.size, alfa)))
    sai.save(os.path.join(destino, os.path.basename(arq)), optimize=True)
    print(os.path.basename(arq), 'pico', round(maior / 255, 3), '->', round(maior * k / 255, 3), 'alfa max', max(alfa))
