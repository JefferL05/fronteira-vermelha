#!/usr/bin/env python3
"""Sprites DETALHADOS 16/32-bit — REDESENHO procedural (arte autoral).

O estilo "Detalhado" nao e upscale/filtro sobre os pixels antigos:
personagens e criaturas sao REDESENHADOS por codigo em maior
resolucao (personagem celula 128, criatura celula 112), com detalhe
incorporado ao desenho — rosto/cabelo/chapeu, roupa com dobras e
costura, cinto/fivela, ombreira, arma detalhada, botas; criaturas
com anatomia por familia (olhos, chifres, escamas/pelo, placas,
garras, brilho) e variacao parametrica por ficha (forma, tracos,
paleta, categoria). Sombreamento pintado POR FORMA (faixas de luz
em cada peca), nao filtro global.

Fonte da verdade: o pintor embutido no index.html (secao
"Estilo DETALHADO"), que roda em runtime e cacheia folha/atlas
(embalar as folhas 2x custaria varios MB no arquivo unico).
Esta ferramenta extrai esse pintor + as fichas DET_ENEMY do
index.html, renderiza no Chromium headless e exporta:
  - detalhado_<personagem>.png  (folha completa 1024x1536)
  - sprites-detalhados-contato.png (antes/depois ampliado, PIL)

Uso: python3 tools/gen_sprites_detalhados.py [index.html] [pasta_saida]
Requer Chromium (env CHROME, cache do Playwright ou PATH) e PIL.
"""
import base64, glob, io, json, os, re, shutil, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'index.html')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'docs', 'img-sprites')
os.makedirs(OUT, exist_ok=True)
CHARS = ['peao', 'benzedeira', 'cacador', 'cida', 'firmino']
CHAR_NAMES = {'peao': 'Peao', 'benzedeira': 'Benzedeira', 'cacador': 'Cacador',
              'cida': 'Dona Cida', 'firmino': 'Firmino'}
SAMPLES = ['camp1_e0', 'camp1_e1', 'camp1_e2', 'camp2_e0', 'camp2_e1',
           'camp2_e4', 'camp3_e2', 'camp4_e2', 'camp14_e0',
           'zombie_explosive', 'camp1', 'boitata']

src = open(SRC, encoding='utf-8').read()

def extract_js(start_marker, end_marker):
    a = src.index(start_marker)
    b = src.index(end_marker, a)
    return src[a:b]

PAINTER = extract_js('/* ===== Estilo DETALHADO', 'function spriteSheet(id) {')
META = extract_js('var ENEMY_SPRITE_META = ', '\n')
DET = extract_js('var DET_ENEMY = ', '\n')

def extract_image(marker):
    i = src.index(marker)
    m = re.search(r'";\n', src[i:])
    seg = src[i:i + m.start() + 1]
    chunks = [c for c in re.findall(r'"([^"]*)"', seg)
              if not c.startswith('data:')]
    return Image.open(io.BytesIO(base64.b64decode(''.join(chunks))))

def find_chrome():
    cand = [os.environ.get('CHROME', '')]
    for pat in ('~/.cache/ms-playwright/chromium_headless_shell-*/'
                'chrome-headless-shell-linux64/chrome-headless-shell',
                '~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome'):
        cand += sorted(glob.glob(os.path.expanduser(pat)))
    cand += [shutil.which(n) or '' for n in
             ('chromium', 'chromium-browser', 'google-chrome', 'chrome')]
    for c in cand:
        if c and os.path.exists(c):
            return c
    raise SystemExit('Chromium nao encontrado (defina CHROME=...)')

CHROME = find_chrome()
TMP = tempfile.mkdtemp(prefix='det_sprites_')

def render(html, w, h, out_png):
    page = os.path.join(TMP, 'harness.html')
    open(page, 'w', encoding='utf-8').write(html)
    subprocess.run([CHROME, '--headless', '--disable-gpu', '--no-sandbox',
                    '--disable-cache', '--hide-scrollbars',
                    '--window-size=%d,%d' % (w, h),
                    '--screenshot=' + out_png,
                    '--virtual-time-budget=15000',
                    'file://' + page],
                   check=True, capture_output=True, timeout=120)
    return Image.open(out_png).convert('RGBA')

HEAD = ('<!doctype html><meta charset="utf-8">'
        '<body style="margin:0;background:#3a4a34">')
SCRIPT = '<script>\n%s\n%s\n%s\n</script>\n' % (PAINTER, META, DET)

for name in CHARS:
    html = HEAD + '<canvas id="cv" width="1024" height="1536"></canvas>' + \
        SCRIPT + '''<script>
        buildDetailedCharSheet(%s, function (cv) {
          if (cv) document.getElementById('cv').getContext('2d')
            .drawImage(cv, 0, 0);
        });
        </script></body>''' % json.dumps(name)
    img = render(html, 1024, 1536, os.path.join(TMP, name + '.png'))
    img.save(os.path.join(OUT, 'detalhado_%s.png' % name))
    print('folha', name, img.size)

CELL_C, CELL_E = 256, 224
grid_h = len(CHARS) * CELL_C + len(SAMPLES) * CELL_E
html = HEAD + ('<canvas id="cv" width="512" height="%d"></canvas>' % grid_h) + \
    SCRIPT + '''<script>
    var g = document.getElementById('cv').getContext('2d');
    %s.forEach(function (id, r) {
      [[0,0,0],[1,1,2]].forEach(function (cfg, ci) {
        g.save(); g.translate(ci * 256, r * 256); g.scale(2, 2);
        paintDetailedChar(g, id, cfg[0], cfg[1], cfg[2]); g.restore();
      });
    });
    %s.forEach(function (key, r) {
      [[0,0,0],[0,2,1]].forEach(function (cfg, ci) {
        g.save(); g.translate(ci * 224 + 16, %d + r * 224); g.scale(2, 2);
        paintDetailedEnemy(g, DET_ENEMY[key], cfg[0], cfg[1], cfg[2]);
        g.restore();
      });
    });
    </script></body>''' % (json.dumps(CHARS), json.dumps(SAMPLES),
                           len(CHARS) * CELL_C)
grid = render(html, 512, grid_h, os.path.join(TMP, 'grid.png'))

meta = json.loads(META.split('=', 1)[1].strip().rstrip(';'))
try:
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 21)
    font_s = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 17)
except Exception:
    font = font_s = ImageFont.load_default()

LABEL_W, HEAD_H = 190, 64
W = LABEL_W + 4 * CELL_C
H = HEAD_H + len(CHARS) * CELL_C + HEAD_H + len(SAMPLES) * CELL_E
sheet = Image.new('RGBA', (W, H), (46, 58, 44, 255))
dr = ImageDraw.Draw(sheet)
def header(y, text):
    dr.rectangle([0, y, W, y + HEAD_H], fill=(30, 22, 16, 255))
    dr.text((18, y + 18), text, fill=(255, 233, 196, 255), font=font)
def label(x, y, text, sub=''):
    dr.text((x, y), text, fill=(255, 233, 196, 255), font=font_s)
    if sub:
        dr.text((x, y + 24), sub, fill=(200, 185, 160, 255), font=font_s)
def cell_bg(x, y, w, h, alt):
    dr.rectangle([x, y, x + w, y + h],
                 fill=(58, 74, 52, 255) if alt else (52, 66, 47, 255))

header(0, 'PERSONAGENS - antes (Novos 64) x depois (Detalhado 128, redesenho)')
for r, name in enumerate(CHARS):
    y = HEAD_H + r * CELL_C
    label(14, y + 96, CHAR_NAMES[name], 'idle S / andar E')
    base = extract_image('SPRITE_SHEETS.%s =' % name)
    for ci, (row, col) in enumerate([(0, 0), (4, 2)]):
        x = LABEL_W + ci * 2 * CELL_C
        cell_bg(x, y, CELL_C, CELL_C, (r + ci) % 2)
        fr = base.crop((col * 64, row * 64, col * 64 + 64, row * 64 + 64))
        sheet.alpha_composite(fr.resize((CELL_C, CELL_C), Image.NEAREST), (x, y))
        x2 = x + CELL_C
        cell_bg(x2, y, CELL_C, CELL_C, (r + ci + 1) % 2)
        sheet.alpha_composite(
            grid.crop((ci * CELL_C, r * CELL_C,
                       ci * CELL_C + CELL_C, r * CELL_C + CELL_C)), (x2, y))
    dr.text((LABEL_W + 10, y + 8), 'antes', fill=(255, 220, 170, 255), font=font_s)
    dr.text((LABEL_W + CELL_C + 10, y + 8), 'depois', fill=(170, 255, 200, 255), font=font_s)

y0 = HEAD_H + len(CHARS) * CELL_C
header(y0, 'CRIATURAS (amostra por familia) - antes (56) x depois (112, redesenho)')
for r, key in enumerate(SAMPLES):
    y = y0 + HEAD_H + r * CELL_E
    atlas_name, bx, by, _scale = meta[key]
    label(14, y + 80, key, atlas_name)
    atlas = extract_image('ENEMY_ATLAS.%s =' % atlas_name)
    for ci, (row, col) in enumerate([(0, 0), (2, 1)]):
        x = LABEL_W + ci * 2 * CELL_C + 16
        cell_bg(x, y, CELL_E, CELL_E, (r + ci) % 2)
        fr = atlas.crop((bx + col * 56, by + row * 56,
                         bx + col * 56 + 56, by + row * 56 + 56))
        sheet.alpha_composite(fr.resize((CELL_E, CELL_E), Image.NEAREST), (x, y))
        x2 = x + CELL_C
        cell_bg(x2, y, CELL_E, CELL_E, (r + ci + 1) % 2)
        gy = len(CHARS) * CELL_C + r * CELL_E
        sheet.alpha_composite(
            grid.crop((ci * CELL_E + 16, gy, ci * CELL_E + 16 + CELL_E,
                       gy + CELL_E)), (x2, y))
    dr.text((LABEL_W + 26, y + 8), 'antes', fill=(255, 220, 170, 255), font=font_s)
    dr.text((LABEL_W + CELL_C + 26, y + 8), 'depois', fill=(170, 255, 200, 255), font=font_s)

out_path = os.path.join(OUT, 'sprites-detalhados-contato.png')
sheet.convert('RGB').save(out_path)
print('contato', out_path, sheet.size)
print('OK - folhas em', OUT)
