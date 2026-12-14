#!/usr/bin/env python3
"""Pixel art autoral dos inimigos — Fronteira Vermelha (todos: 135 da
campanha + prólogo + eventos = 167 criaturas).

Método: poses topdown4 (S/E/N/W; W espelhado de E em runtime, como o
assemble_sheet do nb3) seguindo os manequins CC0 do
nb3-pixel-character-craft; arte desenhada por código/PIL, orientada a
dados: forma + comportamento + traço + nome (acessórios) + cores do
mapa + categoria. Molde paramétrico por forma (10 formas), não desenho
único por criatura — silhueta/paleta/acessórios/padrão variam por ficha.

Layout por criatura: célula 56x56, footY=50; bloco 4 colunas x 9 linhas
(dir S,E,N x idle 2f / walk 4f / atk 2f preparo+golpe = 24 frames
armazenados, 32 com o espelho W). Atlases WebP lossless em data-URI:
1 por mapa (9 criaturas) + prólogo/alienígenas/zumbis/touro.
Uso: python3 tools/gen_sprites_inimigos.py [index.html] [pasta_saida]
"""
import math, os, re, json, hashlib, base64, io, colorsys, unicodedata, sys
from PIL import Image, ImageDraw, ImageFont

CELL, FOOT = 56, 50
OUTLINE = (24, 13, 8, 255)
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    os.path.dirname(os.path.abspath(__file__)), '..', 'index.html')
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/enemygen/out'
os.makedirs(OUT, exist_ok=True)

def hx(c):
    c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) for i in (0, 2, 4)) + (255,)
def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3]) + (255,)
def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)
def hue_shift(c, dh, ds=0.0, dl=0.0):
    r, g, b = [v / 255 for v in c[:3]]
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    h = (h + dh) % 1.0; s = max(0.0, min(1.0, s + ds)); l = max(0.05, min(0.92, l + dl))
    r, g, b = colorsys.hls_to_rgb(h, l, s)
    return (int(r*255), int(g*255), int(b*255), 255)
def lum(c): return (0.299*c[0] + 0.587*c[1] + 0.114*c[2]) / 255
def norm(s):
    return ''.join(ch for ch in unicodedata.normalize('NFD', s.lower())
                   if unicodedata.category(ch) != 'Mn')
def seed_of(s): return int(hashlib.md5(s.encode()).hexdigest()[:8], 16)

# ---------------- inventário (lido do index.html) ----------------
def inventory():
    src = open(SRC, encoding='utf-8').read()
    start = src.index('var CAMPAIGN_MAPS = ['); block = src[start:src.index('];', start)]
    maps = []
    for p in re.split(r'\n \{ name:', block)[1:]:
        def f(pat, p=p):
            m = re.search(pat, p); return m.group(1) if m else ''
        maps.append(dict(name=f(r'^"([^"]+)"'), boss=f(r'boss:"([^"]+)"'),
            bossArch=f(r'bossArch:"(\w+)"'), bossShape=f(r'bossShape:"(\w+)"'),
            ground=f(r'ground:"(#[0-9a-f]+)"'), accent=f(r'accent:"(#[0-9a-f]+)"'),
            prop=f(r'prop:"(#[0-9a-f]+)"'), prop2=f(r'prop2:"(#[0-9a-f]+)"'),
            glow=f(r'glow:"(#[0-9a-f]+)"'),
            enemies=re.findall(r'\["([^"]+)","(\w+)","(\w+)","([^"]*)"\]',
                               p.split('enemies:')[1])))
    start = src.index('var ECO_MAP_CONTENT = [')
    block = src[start:src.index('\n];', start)]
    eco = []
    for p in re.split(r'\n \{ el:', block)[1:]:
        def sec(name, nxt=None, p=p):
            s = p.split(name + ':')[1]
            return s.split(nxt + ':')[0] if nxt else s
        eco.append(dict(el=re.match(r' "(\w+)"', p).group(1),
            commons=re.findall(r'\["([^"]+)", "(\w+)", "(\w+)", "([^"]*)"\]',
                               sec('commons', 'elites')),
            elites=re.findall(r'\["([^"]+)", "(\w+)", "(\w+)", "(\w+)", "(\w+)"\]',
                              sec('elites', 'mini')),
            mini=re.findall(r'\["([^"]+)", "([^"]+)", "(\w+)", "(\w+)", "(\w+)", "(\w+)"\]',
                            sec('mini'))[0]))
    entries = []
    for i, (m, e) in enumerate(zip(maps, eco), 1):
        cols = [m['prop2'], m['prop'], m['accent'], m['glow']]
        base = dict(map=i, mapName=m['name'], ground=m['ground'], el=e['el'])
        for slot, en in enumerate(m['enemies']):
            entries.append(dict(key=f"camp{i}_e{slot}", name=en[0], arch=en[1],
                shape=en[2], trait=en[3], cat='comum', colors=cols, **base))
        for slot, en in enumerate(e['commons']):
            entries.append(dict(key=f"camp{i}_e{3+slot}", name=en[0], arch=en[1],
                shape=en[2], trait=en[3], cat='comum', colors=cols, **base))
        for slot, en in enumerate(e['elites']):
            entries.append(dict(key=f"camp{i}_x{slot}", name=en[0], arch=en[1],
                shape=en[2], trait='', cat='elite',
                colors=[m['prop'], m['accent'], m['glow'], '#ffd166'],
                abilities=[en[3], en[4]], **base))
        mn = e['mini']
        entries.append(dict(key=f"camp{i}_m0", name=mn[0], arch=mn[2], shape=mn[3],
            trait='', cat='miniboss',
            colors=[m['accent'], m['prop'], m['glow'], '#ff8a7a'],
            abilities=[mn[4], mn[5]], **base))
        entries.append(dict(key=f"camp{i}", name=m['boss'], arch=m['bossArch'],
            shape=m['bossShape'], trait='', cat='chefe', colors=cols, **base))
    return maps, entries

# prólogo + eventos: ficha manual (cores do desenho clássico)
EXTRA = [
 ("dog","Cão do mato","chaser","quad","fast","comum",["#8a5f3a","#6e4a2f","#b93a2b","#ffd166"],1.0,"prologo"),
 ("wasp","Marimbondos","flyer","flyer","swarm","comum",["#e8b81e","#241a10","#f5d76e","#fff3dd"],0.9,"prologo"),
 ("boar","Queixada","charger","quad","armor","comum",["#5f4634","#4a3428","#f0e2c8","#ff8a7a"],1.05,"prologo"),
 ("slinger","Capanga de estilingue","shooter","biped","","comum",["#7a5a34","#5b3a22","#57c7b8","#ffd166"],1.0,"prologo"),
 ("carcara","Carcará","flyer","flyer","","comum",["#5a4634","#3a2c20","#e8a13a","#f0e2c8"],1.0,"prologo"),
 ("brute","Brutamontes","tank","biped","heavy","comum",["#c98a2e","#8a5a1e","#b93a2b","#ffd166"],1.35,"prologo"),
 ("fire","Fogo-corredor","chaser","biped","trail","comum",["#a8320e","#5c1e08","#ff8a3d","#ffd166"],1.0,"prologo"),
 ("horn","Tocador de berrante","summoner","biped","aura","comum",["#4a6b5a","#2e4a3a","#e8c87a","#57c7b8"],1.05,"prologo"),
 ("touro","Touro Bravo","charger","quad","heavy","miniboss",["#6e3f24","#4a2c1c","#f0e2c8","#ffd166"],1.9,"prologo"),
 ("carcRei","Carcará-Rei","flyer","flyer","","chefe",["#5a4634","#2a2018","#ffd166","#f0e2c8"],1.85,"prologo"),
 ("boitata","Boitatá","charger","serpent","trail","chefe",["#a33a14","#5c1e0e","#ff8a3d","#ffd166"],1.8,"prologo"),
 ("alien_scout","Batedor alienígena","stalker","biped","fast","comum",["#3d8a7a","#1f4d44","#7dffcb","#b8ffe0"],0.95,"alien"),
 ("alien_soldier","Soldado alienígena","shooter","biped","","comum",["#4a7a8a","#2c4a5c","#7dffcb","#7dd8ff"],1.0,"alien"),
 ("alien_warrior","Guerreiro alienígena","duelist","biped","","comum",["#5a4a8a","#3d3352","#b388ff","#7dffcb"],1.05,"alien"),
 ("alien_plasma","Atirador de plasma","sniper","biped","","comum",["#3d6b8a","#24404d","#b388ff","#7dd8ff"],1.0,"alien"),
 ("combat_robot","Robô de combate","tank","machine","armor","comum",["#6b7a84","#3d4a52","#ff3b2f","#7dd8ff"],1.15,"alien"),
 ("alien_tank","Tanque alienígena","tank","machine","heavy","elite",["#4a5a6b","#2c3844","#7dffcb","#ffd166"],1.5,"alien"),
 ("alien_commander","Comandante extraterrestre","duelist","biped","","miniboss",["#6b3d8a","#3d2452","#ffd166","#b388ff"],1.4,"alien"),
 ("boss_imperador","Imperador Galáctico","caster","biped","","chefe",["#7a2c5c","#4d1a3a","#ffd166","#b388ff"],1.65,"alien"),
 ("zombie_basic","Zumbi robótico","chaser","biped","","comum",["#5a7a5c","#3a4d3c","#ff3b2f","#a8ff7a"],1.0,"zumbi"),
 ("zombie_crawler","Robô rastejante","swarmer","crab","fast","comum",["#6b7a6e","#424d44","#ff3b2f","#a8ff7a"],0.9,"zumbi"),
 ("zombie_fast","Zumbi veloz","stalker","biped","fast","comum",["#7a9a5c","#4d6638","#ff8a3d","#d8ff7a"],0.95,"zumbi"),
 ("zombie_explosive","Infectado explosivo","exploder","blob","","comum",["#8aa84d","#5c7030","#ff8a3d","#ffd166"],1.0,"zumbi"),
 ("zombie_armored","Zumbi blindado","tank","biped","armor","elite",["#546e7a","#33424a","#ff3b2f","#b9c4cc"],1.28,"zumbi"),
 ("zombie_colossus","Colosso Mecânico","tank","machine","heavy","miniboss",["#4a5a52","#2c3830","#ff3b2f","#a8ff7a"],1.68,"zumbi"),
 ("boss_tita","Titã Infectado","slam","biped","heavy","chefe",["#5c7030","#38441e","#a8ff7a","#ff3b2f"],1.95,"zumbi"),
 ("mut_bull","Touro mutante","charger","quad","","miniboss",["#7a4a2c","#4d2c18","#a8e83d","#d8ff7a"],1.55,"touro"),
 ("mut_bull_fogo","Touro de fogo","charger","quad","trail","miniboss",["#7a3418","#4d1e0c","#ff8a3d","#ffd166"],1.55,"touro"),
 ("mut_bull_eletrico","Touro elétrico","charger","quad","","miniboss",["#4a5a7a","#2c384d","#7dd8ff","#e8fbff"],1.55,"touro"),
 ("mut_bull_blindado","Touro blindado","charger","quad","armor","miniboss",["#6b7a84","#424d54","#b9c4cc","#ffd166"],1.55,"touro"),
 ("mut_bull_gigante","Touro gigante","charger","quad","heavy","miniboss",["#8a3a2c","#5c2418","#e2574c","#ffd166"],1.75,"touro"),
 ("boss_touro_alfa","Touro Alfa","charger","quad","","chefe",["#5b2418","#38140c","#ffd166","#ff3b2f"],2.0,"touro"),
]
EL_COLOR = dict(ferro="#b9c4cc", fogo="#ff8a3d", vento="#bfe8dd", poeira="#e8c87a",
  benzimento="#ffd166", gelo="#a8e8ff", veneno="#a8ff7a", eletrico="#7dd8ff",
  espectral="#b388ff", terra="#c98a5e", agua="#57c7e8", fisico="#e8dcc4")

def palette(en):
    cols = [hx(c) for c in en['colors']]
    sd = seed_of(en['key'] + en['name'])
    body = hue_shift(cols[0], ((sd % 11) - 5) * 0.014,
                     0.10 + (sd % 3) * 0.05, ((sd // 11) % 5 - 2) * 0.03)
    ground = hx(en['ground']) if en.get('ground') else (90, 80, 60, 255)
    if abs(lum(body) - lum(ground)) < 0.16:  # contraste com o chão do mapa
        body = hue_shift(body, 0, 0.05, 0.16 if lum(ground) < 0.5 else -0.16)
    el = hx(EL_COLOR.get(en.get('el', 'fisico'), '#e8dcc4'))
    return dict(body=body, dark=shade(body, 0.58), darker=shade(body, 0.4),
        light=hue_shift(body, 0, -0.02, 0.14),
        belly=mix(body, (240, 226, 200, 255), 0.55),
        head=mix(body, (240, 226, 200, 255), 0.38),
        accent=cols[2], glow=cols[3], el=el, eye=(255, 90, 60, 255))

KEYWORDS = [
 (r'cristal|gelo|glacial|geada|nevasca|avalanche|granizo', 'crystals'),
 (r'fogo|brasa|lava|caldeira|magma|cinza|escoria|forjador|soprador', 'flames'),
 (r'raiz|cipo|esporo|orvalho|vagalume|brejo|lodo|podre|bolha', 'leaves'),
 (r'drone|robo|maquina|fabrica|linha|prensa|guindaste|soldador|sucata|ferrao|trincheira|nucleo|ancora|inspetor', 'antenna'),
 (r'espectral|eco|fenda|vazio|miragem|chorona|almas|morte|mortos|nada|duplo', 'ghostly'),
 (r'rei|imperador|general|farao|capitao|sargento|comandante|chanceler|executor|matriarca|tirano|arquiteto|entidade|kraken|leviata|colosso|tita|mae|sindico|zelador|gerente', 'crown'),
 (r'cao|lobo|raptor|touro|queixada|farejador', 'ears'),
 (r'aranha|escaravelho|caranguejo|escorpiao|besouro|mosquito|vespa|marimbondo', 'manyeyes'),
 (r'enguia|sanguessuga|hidra|boitata|larva|salamandra', 'fangs'),
 (r'faroleiro|lanterna|olho|vigia|sentinela|arqueiro|arpoador|artilheiro', 'lantern'),
 (r'chaveiro', 'key'),
 (r'escriba|cantor|cantora|arauto|berrante', 'horn'),
 (r'enfermeira|curandeira|costureira', 'cross'),
 (r'muralha|carapaca|sarcofago|blindad|concreto|obsidiana|pedra|areia', 'plates'),
 (r'capanga|catador|ladrao|dinamitador|explosiv|bombardeiro|sapo', 'pack'),
 (r'tecela|tecel|cartografo|escriba', 'scroll'),
 (r'barqueiro|pastor', 'staff'),
 (r'ceifador|carrasco|cobrador|porteiro|guarda|duelista|guerreiro', 'blade'),
 (r'falcao|pterossauro|manta|medusa|nimbus|tempestade|corrente|rajada|carcara', 'wings'),
 (r'parasita|esporo|semeadora|semeador|ourico', 'spores'),
 (r'escavador|broca|ossos|tumulos|trilho|mina', 'drill'),
 (r'pressao|abismo|afogado|kraken', 'fins'),
 (r'corredor|veloz|saltador|patinador|mergulhador|rastejante|cuspidora', 'sleek'),
]
ARCH_WEAPON = dict(shooter='gun', sniper='longgun', spitter='spit', caster='staff',
  summoner='staff', mender='cross', trapper='pack', shieldbearer='shield',
  duelist='blade', stalker='claw', leaper='claw', charger='horns', tank='plates',
  exploder='core', burrower='drill', flyer='wings', chaser='claw', swarmer='claw',
  slam='fists', blink='ghostly')
def features(en):
    n = norm(en['name']); sd = seed_of(en['key'])
    feats = set()
    for pat, f in KEYWORDS:
        if re.search(pat, n): feats.add(f)
    w = ARCH_WEAPON.get(en['arch'])
    if w: feats.add(w)
    trait = en.get('trait') or ''
    if trait == 'armor': feats.add('plates')
    if trait == 'aura': feats.add('halo')
    if trait == 'trail': feats.add('trailfx')
    if trait == 'ambush': feats.add('hood')
    if trait in ('fast', 'swarm'): feats.add('sleek')
    if trait == 'swarm': feats.add('stripes')
    if trait == 'heavy': feats.add('bulk')
    if en['cat'] in ('elite', 'miniboss', 'chefe'): feats.add('trim')
    if en['cat'] == 'chefe': feats.add('crown'); feats.add('cape')
    if en['cat'] == 'miniboss': feats.add('crest')
    feats.add(['stripes', 'spots', 'rings', 'plain'][sd % 4])
    feats.add(['crest', 'horns', 'antenna', 'ears', 'none'][(sd // 4) % 5])
    return feats

# ---------------- primitivas ----------------
class D:
    def __init__(self, im): self.d = ImageDraw.Draw(im)
    def r(self, x, y, w, h, c): self.d.rectangle([x, y, x+w-1, y+h-1], fill=c)
    def e(self, x, y, w, h, c): self.d.ellipse([x, y, x+w-1, y+h-1], fill=c)
    def p(self, pts, c): self.d.polygon(pts, fill=c)
    def l(self, pts, c, w=3): self.d.line(pts, fill=c, width=w)
    def rr(self, x, y, w, h, c, rad=4):
        self.d.rounded_rectangle([x, y, x+w-1, y+h-1], radius=rad, fill=c)

def outline(im):
    a = im.split()[3]
    mask = Image.new('L', im.size, 0)
    for dx, dy in [(1,0),(-1,0),(0,1),(0,-1)]:
        m = Image.new('L', im.size, 0); m.paste(a, (dx, dy))
        mask = Image.composite(Image.new('L', im.size, 255), mask, m)
    out = Image.new('RGBA', im.size, (0,0,0,0))
    out.paste(Image.new('RGBA', im.size, OUTLINE), (0,0), mask)
    out.alpha_composite(im); return out

def pattern(d, pal, feats, x, y, w, h, sd):
    c = shade(pal['body'], 0.78)
    if 'stripes' in feats:
        for i in range(3): d.r(x+3+i*(w//3), y+2, 3, h-4, c)
    elif 'spots' in feats:
        for i in range(5):
            px = x + 3 + (sd >> (i*3)) % max(4, w-8)
            py = y + 3 + (sd >> (i*2+1)) % max(4, h-8)
            d.e(px, py, 4, 3, c)
    elif 'rings' in feats:
        d.e(x+w//2-6, y+h//2-5, 12, 10, c)
        d.e(x+w//2-3, y+h//2-2, 6, 5, pal['light'])

def headgear(d, pal, feats, cx, top, w, back=False):
    if 'crown' in feats:
        d.r(cx-w//2, top-2, w, 5, (255, 209, 102, 255))
        for i in range(4):
            d.p([(cx-w//2+i*(w//3), top-2), (cx-w//2+i*(w//3)+3, top-9),
                 (cx-w//2+i*(w//3)+6, top-2)], (232, 161, 58, 255))
        d.r(cx-2, top-1, 4, 3, pal['accent'])
    elif 'crystals' in feats:
        for i, dx in enumerate([-8, 0, 8]):
            d.p([(cx+dx-3, top+3), (cx+dx, top-8-(i==1)*4), (cx+dx+3, top+3)], pal['glow'])
    elif 'flames' in feats:
        for i, dx in enumerate([-8, -2, 4, 9]):
            d.p([(cx+dx-3, top+4), (cx+dx, top-7-(i%2)*4), (cx+dx+3, top+4)],
                pal['accent'] if i % 2 else pal['glow'])
    elif 'leaves' in feats:
        for dx in (-9, -3, 4, 10):
            d.e(cx+dx-4, top-6, 8, 7, shade(pal['accent'], 0.8))
        d.e(cx-3, top-8, 7, 6, pal['glow'])
    elif 'horns' in feats:
        d.p([(cx-w//2, top+4), (cx-w//2-6, top-6), (cx-w//2+4, top-1)], (240, 226, 200, 255))
        d.p([(cx+w//2, top+4), (cx+w//2+6, top-6), (cx+w//2-4, top-1)], (240, 226, 200, 255))
    elif 'antenna' in feats:
        d.l([(cx-6, top+2), (cx-10, top-8)], pal['dark'], 2); d.e(cx-13, top-12, 6, 6, pal['glow'])
        d.l([(cx+6, top+2), (cx+10, top-8)], pal['dark'], 2); d.e(cx+7, top-12, 6, 6, pal['accent'])
    elif 'ears' in feats:
        d.p([(cx-w//2+1, top+3), (cx-w//2+3, top-7), (cx-w//2+8, top+2)], pal['dark'])
        d.p([(cx+w//2-1, top+3), (cx+w//2-3, top-7), (cx+w//2-8, top+2)], pal['dark'])
    elif 'crest' in feats:
        for i in range(4):
            d.p([(cx-9+i*6, top+3), (cx-6+i*6, top-7), (cx-3+i*6, top+3)], pal['accent'])
    elif 'hood' in feats:
        d.e(cx-w//2-3, top-4, w+6, 12, pal['dark'])
    if 'halo' in feats:
        d.d.ellipse([cx-13, top-14, cx+12, top-6], outline=pal['glow'], width=2)

def weapon(d, pal, feats, x, y, side=1, atk=0):
    lift = -8 if atk == 1 else 4 if atk == 2 else 0
    if 'gun' in feats or 'longgun' in feats:
        ln = 20 if 'longgun' in feats else 14
        if side > 0: d.r(x, y+lift, ln, 4, (40,32,28,255))
        else: d.r(x-ln, y+lift, ln, 4, (40,32,28,255))
        d.r(x+(ln-4)*side-(0 if side > 0 else 4), y+lift-2, 4, 3, pal['glow'])
        d.r(x+2*side-(0 if side > 0 else 3), y+lift+4, 3, 6, pal['dark'])
    elif 'blade' in feats:
        d.l([(x, y+6+lift), (x+13*side, y-8+lift)], (220,228,232,255), 3)
        d.l([(x, y+6+lift), (x+4*side, y+2+lift)], (90,58,34,255), 3)
    elif 'staff' in feats or 'cross' in feats:
        d.l([(x, y+14), (x+3*side, y-16+lift)], (90,58,34,255), 3)
        if 'cross' in feats:
            d.r(x+3*side-2, y-20+lift, 5, 12, (240,240,240,255))
            d.r(x+3*side-5, y-17+lift, 11, 4, (240,240,240,255))
        else:
            d.e(x+3*side-4, y-22+lift, 9, 9, pal['glow'])
            d.e(x+3*side-2, y-20+lift, 4, 4, (255,255,255,255))
    elif 'shield' in feats:
        d.p([(x, y-8), (x+12*side, y-6), (x+11*side, y+10), (x+5*side, y+17), (x, y+10)], pal['accent'])
        d.p([(x+2*side, y-5), (x+10*side, y-4), (x+9*side, y+9), (x+5*side, y+14), (x+2*side, y+9)], shade(pal['accent'], 1.2))
        d.e(x+4*side-2, y, 5, 5, pal['glow'])
    elif 'horn' in feats:
        d.p([(x, y+lift), (x+16*side, y-6+lift), (x+16*side, y+8+lift)], (232,200,122,255))
        d.e(x+13*side-2, y-6+lift, 6, 14, shade((232,200,122,255), 0.85))
    elif 'claw' in feats:
        for i in range(3):
            d.l([(x, y+i*4), (x+9*side, y-3+i*5+lift)], (240,226,200,255), 2)
    elif 'pack' in feats:
        d.rr(x-2, y-4, 12, 15, shade(pal['accent'], 0.75), 3)
        d.r(x+1, y-8, 6, 5, pal['glow'])
    elif 'drill' in feats:
        d.p([(x, y-3+lift), (x+18*side, y+2+lift), (x, y+8+lift)], (185,196,204,255))
        d.l([(x+5*side, y-1+lift), (x+8*side, y+5+lift)], pal['dark'], 2)
    elif 'lantern' in feats:
        d.r(x, y-2+lift, 8, 11, (58,42,28,255)); d.r(x+2, y+lift, 4, 7, pal['glow'])
    elif 'key' in feats:
        d.d.ellipse([x-2, y-8+lift, x+7, y+1+lift], outline=(255,209,102,255), width=3)
        d.l([(x+4, y+lift), (x+4, y+14+lift)], (255,209,102,255), 3)
        d.l([(x+4, y+10+lift), (x+10, y+10+lift)], (255,209,102,255), 3)
    elif 'scroll' in feats:
        d.r(x, y-4+lift, 11, 15, (240,226,200,255)); d.r(x, y-4+lift, 11, 3, pal['accent'])
        d.l([(x+2, y+3+lift), (x+9, y+3+lift)], pal['dark'], 1)
    elif 'spit' in feats:
        d.e(x, y+lift, 8, 8, pal['el']); d.e(x+2, y+2+lift, 3, 3, (255,255,255,255))

def face(d, pal, feats, cx, cy, w=16, back=False):
    if back:
        d.r(cx-w//2, cy-4, w, 10, shade(pal['body'], 0.8)); return
    if 'manyeyes' in feats:
        for dx, dy in [(-7,-2),(0,-4),(7,-2),(-4,3),(4,3)]:
            d.e(cx+dx-2, cy+dy-2, 5, 5, pal['eye'])
            d.r(cx+dx-1, cy+dy-1, 2, 2, (20,12,8,255))
    elif 'lantern' in feats:
        d.e(cx-6, cy-4, 12, 12, pal['glow']); d.e(cx-3, cy-1, 6, 6, (20,12,8,255))
        d.r(cx-1, cy+1, 2, 2, (255,255,255,255))
    else:
        for s in (-1, 1):
            d.e(cx+s*6-3, cy-3, 6, 7, (255,243,221,255))
            d.e(cx+s*6-2, cy-1, 4, 5, pal['eye'])
            d.r(cx+s*6-1, cy, 2, 3, (20,12,8,255))
        d.l([(cx-9, cy-6), (cx-3, cy-4)], pal['darker'], 2)
        d.l([(cx+9, cy-6), (cx+3, cy-4)], pal['darker'], 2)
    d.r(cx-5, cy+7, 10, 3, pal['darker'])
    if 'fangs' in feats or 'claw' in feats:
        d.p([(cx-5, cy+7), (cx-3, cy+12), (cx-1, cy+7)], (255,255,255,255))
        d.p([(cx+5, cy+7), (cx+3, cy+12), (cx+1, cy+7)], (255,255,255,255))

def trim(d, pal, feats, x, y, w):
    if 'trim' in feats:
        d.r(x, y, w, 3, (255, 209, 102, 255))
        d.e(x+w//2-3, y-1, 6, 6, pal['glow'])

def motion(anim, ph):
    if anim == 'walk': return abs(math.sin(ph*math.pi*2))*2.2, math.sin(ph*math.pi*2)
    if anim == 'atk': return (2.0 if ph == 0 else -1.0), 0
    return math.sin(ph*math.pi*2)*1.0, 0

# ---------------- formas ----------------
def draw_biped(d, en, pal, feats, dirn, anim, ph, sd):
    bob, sw = motion(anim, ph); bob = int(round(bob))
    bulk = 4 if 'bulk' in feats else 0
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    if dirn == 'E':
        cx = 26 + (4 if atk == 2 else -2 if atk == 1 else 0)
        for s, c in [(1, pal['dark']), (-1, pal['darker'])]:
            lx = cx + int(sw*6*s) - 3
            lift = max(0, int(sw*3*s)) if anim == 'walk' else 0
            d.r(lx, 36-bob, 7, 12-lift, c); d.r(lx-1, 47-lift, 10, 4, pal['darker'])
        if 'cape' in feats:
            d.p([(cx-8,16-bob),(cx-20,44),(cx-4,46),(cx-2,20-bob)], shade(pal['accent'], 0.7))
        if 'wings' in feats:
            flap = int(math.sin(ph*math.pi*4)*5)
            d.p([(cx-6,20-bob),(cx-24,6-bob-flap),(cx+2,10-bob-flap),(cx+4,20-bob)], pal['dark'])
        if 'pack' in feats: d.rr(cx-16, 20-bob, 10, 16, shade(pal['accent'], 0.75), 3)
        d.rr(cx-10-bulk//2, 18-bob, 20+bulk, 20, pal['body'], 5)
        d.r(cx-10-bulk//2, 18-bob, 20+bulk, 6, pal['light'])
        pattern(d, pal, feats, cx-8, 24-bob, 16, 12, sd)
        trim(d, pal, feats, cx-10-bulk//2, 34-bob, 20+bulk)
        d.r(cx-13, 21-bob+int(-sw*3), 6, 15, pal['dark'])
        d.e(cx-13, 34-bob+int(-sw*3), 7, 7, pal['belly'])
        hy = 4-bob+(2 if atk == 1 else 0)
        d.rr(cx-2, hy, 17, 16, pal['head'], 5); d.r(cx-2, hy, 17, 5, pal['light'])
        d.r(cx+12, hy+9, 7, 6, pal['belly'])
        d.e(cx+7, hy+5, 6, 7, (255,243,221,255)); d.e(cx+9, hy+7, 4, 5, pal['eye'])
        headgear(d, pal, feats, cx+6, hy, 16)
        ay = 21-bob+int(sw*3) - (6 if atk else 0)
        d.r(cx+8, ay, 7, 15, pal['body']); d.e(cx+8, ay+13, 8, 8, pal['belly'])
        weapon(d, pal, feats, cx+14, ay+12, 1, atk)
        return
    back = dirn == 'N'; cx = 28
    for s in (-1, 1):
        lx = cx + s*7 - 4 + int(sw*3*s)
        lift = max(0, int(sw*3*s)) if anim == 'walk' else 0
        d.r(lx, 36-bob, 8, 12-lift, pal['dark'] if s < 0 else pal['darker'])
        d.r(lx-1, 47-lift, 11, 4, pal['darker'])
    if 'cape' in feats:
        d.p([(cx-14,16-bob),(cx+14,16-bob),(cx+18,47),(cx-18,47)], shade(pal['accent'], 0.7))
    if 'wings' in feats:
        flap = int(math.sin(ph*math.pi*4)*4) if anim == 'walk' else 0
        d.p([(cx-10,20-bob),(cx-26,10-bob-flap),(cx-22,28-bob),(cx-10,30-bob)], pal['dark'])
        d.p([(cx+10,20-bob),(cx+26,10-bob-flap),(cx+22,28-bob),(cx+10,30-bob)], pal['dark'])
    for s in (-1, 1):
        ay = 21-bob+int(sw*3*s) - (7 if atk and s > 0 else 0)
        d.r(cx+s*14-3, ay, 7, 16, pal['dark'] if s < 0 else pal['body'])
        d.e(cx+s*14-3, ay+14, 8, 8, pal['belly'])
    d.rr(cx-13-bulk//2, 18-bob, 26+bulk, 20, pal['body'], 6)
    d.r(cx-13-bulk//2, 18-bob, 26+bulk, 6, pal['light'])
    if back:
        pattern(d, pal, feats, cx-10, 24-bob, 20, 12, sd)
        if 'pack' in feats:
            d.rr(cx-8, 21-bob, 16, 16, shade(pal['accent'], 0.75), 3)
            d.r(cx-3, 25-bob, 6, 6, pal['glow'])
        if 'plates' in feats:
            for i in range(3): d.r(cx-11, 22-bob+i*6, 22, 4, shade(pal['accent'], 0.8))
    else:
        d.rr(cx-8, 25-bob, 16, 12, pal['belly'], 4)
        pattern(d, pal, feats, cx-12, 20-bob, 6, 14, sd)
        pattern(d, pal, feats, cx+7, 20-bob, 6, 14, sd)
        if 'core' in feats:
            d.e(cx-5, 27-bob, 10, 10, pal['glow']); d.e(cx-2, 30-bob, 4, 4, (255,255,255,255))
        if 'plates' in feats:
            d.r(cx-13-bulk//2, 19-bob, 26+bulk, 5, shade(pal['accent'], 0.85))
            d.r(cx-13-bulk//2, 30-bob, 26+bulk, 4, shade(pal['accent'], 0.7))
    trim(d, pal, feats, cx-13-bulk//2, 35-bob, 26+bulk)
    hy = 3-bob+(2 if atk == 1 else 0)
    d.rr(cx-10, hy, 20, 17, pal['head'], 6); d.r(cx-10, hy, 20, 5, pal['light'])
    face(d, pal, feats, cx, hy+8, 16, back)
    headgear(d, pal, feats, cx, hy, 18, back)
    if not back: weapon(d, pal, feats, cx+16, 32-bob, 1, atk)
    elif 'shield' in feats: weapon(d, pal, feats, cx-18, 30-bob, -1, atk)

def draw_quad(d, en, pal, feats, dirn, anim, ph, sd, dino=False):
    bob, sw = motion(anim, ph); bob = int(round(bob))
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    if dirn in ('S', 'N'):
        back = dirn == 'N'; cx = 28
        for s in (-1, 1):
            lx = cx+s*10-4
            lift = max(0, int(sw*3*s)) if anim == 'walk' else 0
            d.r(lx, 34-bob, 8, 13-lift, pal['dark']); d.r(lx-1, 46-lift, 11, 4, pal['darker'])
        d.rr(cx-16, 20-bob, 32, 18, pal['body'], 7); d.r(cx-16, 20-bob, 32, 6, pal['light'])
        pattern(d, pal, feats, cx-13, 27-bob, 26, 9, sd)
        if dino:
            for i in range(4):
                d.p([(cx-14+i*8,22-bob),(cx-10+i*8,12-bob),(cx-6+i*8,22-bob)], pal['accent'])
        if back:
            d.rr(cx-10, 6-bob, 20, 16, pal['dark'], 6)
            headgear(d, pal, feats, cx, 8-bob, 18, True)
            d.l([(cx,24-bob),(cx+8,36-bob+int(math.sin(ph*6)*3))], pal['dark'], 4)
            d.e(cx+5, 34-bob, 8, 8, pal['darker'])
        else:
            hy = 5-bob+(3 if atk == 1 else 0)
            d.rr(cx-12, hy, 24, 19, pal['head'], 7); d.r(cx-12, hy, 24, 6, pal['light'])
            d.rr(cx-7, hy+12, 14, 8, pal['belly'], 3)
            d.e(cx-3, hy+14, 3, 3, pal['darker']); d.e(cx+2, hy+14, 3, 3, pal['darker'])
            face(d, pal, feats, cx, hy+7, 18)
            headgear(d, pal, feats, cx, hy, 20)
            if 'horns' in feats or en['arch'] == 'charger':
                d.p([(cx-13,hy+6),(cx-22,hy-4),(cx-8,hy-2)], (240,226,200,255))
                d.p([(cx+13,hy+6),(cx+22,hy-4),(cx+8,hy-2)], (240,226,200,255))
        trim(d, pal, feats, cx-14, 34-bob, 28)
        return
    cx = 26 + (5 if atk == 2 else -2 if atk == 1 else 0)
    for i, (dx, s) in enumerate([(-13,1),(-6,-1),(8,-1),(15,1)]):
        lx = cx+dx+int(sw*5*s)
        lift = max(0, int(sw*3*s)) if anim == 'walk' else 0
        d.r(lx, 34-bob, 7, 13-lift, pal['dark'] if i % 2 else pal['darker'])
        d.r(lx-1, 46-lift, 10, 4, pal['darker'])
    wag = int(math.sin(ph*math.pi*4)*3)
    d.p([(cx-16,24-bob),(cx-27,16-bob+wag),(cx-24,30-bob)], pal['dark'])
    if 'flames' in feats: d.e(cx-30, 12-bob+wag, 9, 9, pal['accent'])
    d.rr(cx-18, 19-bob, 36, 18, pal['body'], 7); d.r(cx-18, 19-bob, 36, 6, pal['light'])
    d.rr(cx-12, 30-bob, 26, 7, pal['belly'], 3)
    pattern(d, pal, feats, cx-15, 22-bob, 30, 9, sd)
    if dino:
        for i in range(5):
            d.p([(cx-16+i*8,21-bob),(cx-12+i*8,10-bob),(cx-8+i*8,21-bob)], pal['accent'])
    if 'plates' in feats:
        for i in range(3): d.r(cx-14+i*11, 20-bob, 9, 12, shade(pal['accent'], 0.8))
    if 'pack' in feats: d.rr(cx-8, 12-bob, 15, 11, shade(pal['accent'], 0.75), 3)
    if 'wings' in feats:
        flap = int(math.sin(ph*math.pi*4)*5)
        d.p([(cx-4,20-bob),(cx-20,4-bob-flap),(cx+4,8-bob-flap),(cx+8,20-bob)], pal['dark'])
    trim(d, pal, feats, cx-16, 33-bob, 32)
    hy = 10-bob+(4 if atk == 1 else -1 if atk == 2 else 0)
    d.rr(cx+12, hy, 18, 16, pal['head'], 6); d.r(cx+12, hy, 18, 5, pal['light'])
    d.rr(cx+25, hy+8, 10, 8, pal['belly'], 3); d.e(cx+31, hy+10, 3, 3, pal['darker'])
    d.e(cx+19, hy+5, 6, 7, (255,243,221,255)); d.e(cx+21, hy+7, 4, 5, pal['eye'])
    if atk:
        d.r(cx+27, hy+14, 8, 3, pal['darker'])
        d.p([(cx+28,hy+14),(cx+30,hy+19),(cx+32,hy+14)], (255,255,255,255))
    headgear(d, pal, feats, cx+20, hy, 16)
    if 'horns' in feats or en['arch'] == 'charger':
        d.p([(cx+14,hy+2),(cx+6,hy-8),(cx+19,hy-3)], (240,226,200,255))
        d.p([(cx+26,hy+1),(cx+30,hy-9),(cx+31,hy+2)], (240,226,200,255))

def draw_serpent(d, en, pal, feats, dirn, anim, ph, sd):
    bob, sw = motion(anim, ph); bob = int(round(bob))
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    cx = 28
    for i in range(4):
        y = 42 - i*6; w = 38 - i*6
        off = int(math.sin(ph*math.pi*2 + i*1.2)*3) if anim == 'walk' \
            else int(math.sin(ph*math.pi*2+i)*1.5)
        d.rr(cx-w//2+off, y-6, w, 10,
             pal['body'] if i % 2 == 0 else shade(pal['body'], 0.85), 5)
        d.r(cx-w//2+off+3, y-6, w-6, 3, pal['light'])
    pattern(d, pal, feats, cx-14, 30, 28, 14, sd)
    back = dirn == 'N'
    hx = cx + (10 if dirn == 'E' else 0) + (6 if atk == 2 else -3 if atk == 1 else 0)
    hy = 6-bob+(4 if atk == 1 else 0)
    d.rr(hx-7, 16-bob, 14, 16, pal['body'], 5)
    d.r(hx-7, 16-bob, 14, 12, pal['belly'] if not back else pal['dark'])
    for i in range(3): d.r(hx-7, 20-bob+i*5, 14, 2, shade(pal['body'], 0.75))
    d.rr(hx-11, hy, 22, 16, pal['head'], 7); d.r(hx-11, hy, 22, 5, pal['light'])
    if dirn == 'E':
        d.rr(hx+7, hy+8, 11, 7, pal['belly'], 3)
        d.e(hx+2, hy+5, 6, 7, (255,243,221,255)); d.e(hx+4, hy+7, 4, 5, pal['eye'])
        if atk:
            d.l([(hx+17,hy+11),(hx+25,hy+9)], (214,58,47,255), 2)
            d.l([(hx+25,hy+9),(hx+28,hy+6)], (214,58,47,255), 2)
    else:
        face(d, pal, feats, hx, hy+7, 16, back)
        if not back and atk: d.l([(hx,hy+14),(hx,hy+21)], (214,58,47,255), 2)
    headgear(d, pal, feats, hx, hy, 18, back)
    if 'fins' in feats:
        d.p([(hx-11,hy+8),(hx-19,hy+2),(hx-17,hy+14)], pal['accent'])
        d.p([(hx+11,hy+8),(hx+19,hy+2),(hx+17,hy+14)], pal['accent'])
    trim(d, pal, feats, cx-12, 40, 24)

def draw_flyer(d, en, pal, feats, dirn, anim, ph, sd):
    bob, sw = motion(anim, ph)
    flap = int(math.sin(ph*math.pi*4)*(7 if anim == 'walk' else 4))
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    cy = 26 - int(bob) - (4 if atk == 2 else 0)
    if dirn == 'E':
        cx = 27 + (5 if atk == 2 else 0)
        d.p([(cx-6,cy-4),(cx-24,cy-18-flap),(cx-8,cy+2)], pal['dark'])
        d.p([(cx-16,cy+2),(cx-27,cy+8),(cx-14,cy+10)], pal['dark'])
        d.rr(cx-15, cy-8, 30, 17, pal['body'], 8); d.r(cx-15, cy-8, 30, 6, pal['light'])
        d.rr(cx-8, cy+3, 20, 7, pal['belly'], 3)
        pattern(d, pal, feats, cx-12, cy-5, 22, 8, sd)
        d.p([(cx-2,cy-6),(cx-16,cy-24-flap),(cx+10,cy-14-flap),(cx+8,cy-2)],
            shade(pal['body'], 0.8))
        d.l([(cx-2,cy-6),(cx-12,cy-20-flap)], pal['accent'], 2)
        d.rr(cx+10, cy-13, 16, 15, pal['head'], 6)
        d.p([(cx+24,cy-8),(cx+34,cy-4),(cx+24,cy-1)], pal['accent'])
        d.e(cx+16, cy-9, 6, 7, (255,243,221,255)); d.e(cx+18, cy-7, 4, 5, pal['eye'])
        headgear(d, pal, feats, cx+17, cy-13, 14)
        d.l([(cx+2,cy+9),(cx,cy+17)], pal['accent'], 3)
        d.l([(cx+9,cy+9),(cx+11,cy+17)], pal['accent'], 3)
        return
    back = dirn == 'N'; cx = 28
    d.p([(cx-8,cy-6),(cx-27,cy-20-flap),(cx-25,cy+4),(cx-8,cy+6)], pal['dark'])
    d.p([(cx+8,cy-6),(cx+27,cy-20-flap),(cx+25,cy+4),(cx+8,cy+6)], pal['dark'])
    d.p([(cx-20,cy-14-flap),(cx-8,cy-4),(cx-20,cy)], pal['accent'])
    d.p([(cx+20,cy-14-flap),(cx+8,cy-4),(cx+20,cy)], pal['accent'])
    d.rr(cx-13, cy-10, 26, 24, pal['body'], 9); d.r(cx-13, cy-10, 26, 7, pal['light'])
    if not back: d.rr(cx-8, cy+2, 16, 12, pal['belly'], 5)
    pattern(d, pal, feats, cx-11, cy-6, 22, 12, sd)
    d.rr(cx-10, cy-24, 20, 17, pal['head'], 7)
    if back:
        d.r(cx-10, cy-24, 20, 6, pal['dark'])
    else:
        face(d, pal, feats, cx, cy-16, 15)
        d.p([(cx-4,cy-9),(cx,cy-3),(cx+4,cy-9)], pal['accent'])
    headgear(d, pal, feats, cx, cy-24, 16, back)
    d.l([(cx-5,cy+14),(cx-7,cy+21)], pal['accent'], 3)
    d.l([(cx+5,cy+14),(cx+7,cy+21)], pal['accent'], 3)
    trim(d, pal, feats, cx-10, cy+10, 20)

def draw_blob(d, en, pal, feats, dirn, anim, ph, sd):
    bob, sw = motion(anim, ph)
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    sq = 1 + (math.sin(ph*math.pi*4)*0.10 if anim == 'walk'
              else math.sin(ph*math.pi*2)*0.05)
    if atk == 1: sq = 1.18
    if atk == 2: sq = 0.82
    w = int(34*sq); h = int(32/sq); cx = 28; top = FOOT-h-2
    if 'wings' in feats or en['arch'] == 'flyer': top -= 8
    for i in range(4):
        x = cx-w//2+4+i*(w//4); wig = int(math.sin(ph*math.pi*4+i*1.6)*2)
        d.rr(x, FOOT-8+wig//2, 7, 8, pal['dark'], 3)
    d.e(cx-w//2, top, w, h, pal['body'])
    d.e(cx-w//2+3, top+2, w-8, h//2, pal['light'])
    d.e(cx-w//2+6, top+4, 10, 6, mix(pal['light'], (255,255,255,255), 0.5))
    pattern(d, pal, feats, cx-w//2+5, top+10, w-10, h-16, sd)
    back = dirn == 'N'
    ex = cx + (8 if dirn == 'E' else 0)
    if not back:
        if 'manyeyes' in feats or 'spores' in feats:
            for dx in (-9, 0, 9):
                d.l([(ex+dx, top+8),(ex+dx, top-2)], pal['dark'], 2)
                d.e(ex+dx-4, top-9, 9, 9, pal['glow'])
                d.e(ex+dx-2, top-6, 4, 4, (20,12,8,255))
        face(d, pal, feats, ex, top+h//2-2, 18)
        if 'core' in feats or en['arch'] == 'exploder':
            d.e(cx-6, top+h-16, 12, 12, pal['glow'])
            d.e(cx-3, top+h-13, 6, 6, (255,255,255,255))
    else:
        d.e(cx-8, top+8, 16, 12, shade(pal['body'], 0.8))
    headgear(d, pal, feats, cx, top+2, 20, back)
    if 'spores' in feats:
        for dx, dy in [(-14,6),(13,4),(-11,16),(12,15)]:
            d.e(cx+dx-3, top+dy, 7, 7, pal['accent'])
    trim(d, pal, feats, cx-11, top+h-6, 22)

def draw_crab(d, en, pal, feats, dirn, anim, ph, sd):
    bob, sw = motion(anim, ph); bob = int(round(bob))
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    cx = 28 + (4 if dirn == 'E' and atk == 2 else 0)
    for s in (-1, 1):
        for i in range(3):
            y = 32+i*5
            lift = int(abs(math.sin(ph*math.pi*2+i))*3) if anim == 'walk' else 0
            d.l([(cx+s*13, y-bob),(cx+s*23, y-6-lift),(cx+s*25, FOOT-2-lift)],
                pal['dark'], 4)
    raise_ = -9 if atk else 0
    for s in (-1, 1):
        if dirn == 'E' and s < 0: continue
        gx = cx+s*19; gy = 24-bob+raise_+(int(sw*2*s) if anim == 'walk' else 0)
        d.l([(cx+s*12,30-bob),(gx,gy+6)], pal['body'], 6)
        d.e(gx-7, gy-7, 15, 14, pal['body']); d.e(gx-7, gy-7, 15, 6, pal['light'])
        d.p([(gx,gy-6),(gx+s*10,gy-13),(gx+s*4,gy-1)], pal['accent'])
        d.p([(gx,gy+4),(gx+s*11,gy+3),(gx+s*3,gy-3)], pal['dark'])
    d.rr(cx-17, 20-bob, 34, 20, pal['body'], 8); d.r(cx-17, 20-bob, 34, 7, pal['light'])
    pattern(d, pal, feats, cx-14, 27-bob, 28, 10, sd)
    if 'plates' in feats:
        for i in range(3): d.r(cx-15+i*11, 21-bob, 9, 16, shade(pal['accent'], 0.75))
    if 'spores' in feats or 'leaves' in feats:
        for dx in (-11, 0, 11): d.e(cx+dx-4, 13-bob, 9, 9, pal['glow'])
    back = dirn == 'N'
    for s in (-1, 1):
        ex = cx+s*7 + (6 if dirn == 'E' else 0)
        d.l([(ex,22-bob),(ex,13-bob)], pal['dark'], 3)
        d.e(ex-4, 6-bob, 9, 9, pal['glow'] if back else (255,243,221,255))
        if not back: d.e(ex-2, 8-bob, 5, 5, pal['eye'])
    if not back:
        d.r(cx-6+(6 if dirn == 'E' else 0), 33-bob, 12, 3, pal['darker'])
        if 'fangs' in feats:
            d.p([(cx-5,36-bob),(cx-3,41-bob),(cx-1,36-bob)], (255,255,255,255))
            d.p([(cx+5,36-bob),(cx+3,41-bob),(cx+1,36-bob)], (255,255,255,255))
    headgear(d, pal, feats, cx, 18-bob, 20, back)
    trim(d, pal, feats, cx-13, 37-bob, 26)

def draw_machine(d, en, pal, feats, dirn, anim, ph, sd):
    bob, sw = motion(anim, ph); bob = int(round(bob))
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    back = dirn == 'N'; cx = 28 + (3 if dirn == 'E' and atk == 2 else 0)
    if 'bulk' in feats or en['arch'] == 'tank':
        d.rr(cx-19, 40-bob, 38, 10, pal['darker'], 5)
        for i in range(4):
            d.e(cx-15+i*10, 42-bob, 7, 7, pal['dark'])
            d.e(cx-13+i*10, 44-bob, 3, 3, pal['accent'])
    else:
        for s in (-1, 1):
            lx = cx+s*8-4+int(sw*3*s)
            lift = max(0, int(sw*3*s)) if anim == 'walk' else 0
            d.r(lx, 36-bob, 8, 11-lift, pal['dark'])
            d.r(lx-2, 46-lift, 12, 4, pal['darker'])
            d.e(lx+1, 38-bob, 5, 5, pal['accent'])
    for s in (-1, 1):
        if dirn == 'E' and s < 0: continue
        ay = 22-bob - (8 if atk and s > 0 else 0) + \
            (int(sw*2*s) if anim == 'walk' else 0)
        d.r(cx+s*16-3, ay, 7, 15, pal['dark'])
        d.e(cx+s*16-4, ay+13, 9, 9, pal['accent'])
    d.rr(cx-16, 17-bob, 32, 23, pal['body'], 5); d.r(cx-16, 17-bob, 32, 7, pal['light'])
    d.r(cx-16, 35-bob, 32, 5, pal['dark'])
    for dx in (-13, 10): d.e(cx+dx, 19-bob, 4, 4, pal['darker'])
    if back:
        d.rr(cx-10, 21-bob, 20, 15, pal['dark'], 3)
        for i in range(3): d.r(cx-7, 24-bob+i*5, 14, 2, pal['accent'])
        if 'pack' in feats: d.r(cx-6, 12-bob, 12, 8, shade(pal['accent'], 0.7))
    else:
        d.e(cx-7, 25-bob, 14, 14, pal['glow']); d.e(cx-4, 28-bob, 8, 8, (255,255,255,255))
        pattern(d, pal, feats, cx-15, 26-bob, 7, 10, sd)
        pattern(d, pal, feats, cx+9, 26-bob, 7, 10, sd)
        if 'plates' in feats: d.r(cx-16, 18-bob, 32, 4, shade(pal['accent'], 0.85))
    hy = 3-bob
    d.rr(cx-11, hy, 22, 15, pal['body'], 4); d.r(cx-11, hy, 22, 5, pal['light'])
    if back:
        d.r(cx-8, hy+6, 16, 6, pal['dark'])
    elif dirn == 'E':
        d.r(cx-2, hy+6, 13, 5, (20,12,8,255)); d.r(cx+4, hy+7, 6, 3, pal['eye'])
    else:
        d.r(cx-9, hy+6, 18, 5, (20,12,8,255))
        d.r(cx-7, hy+7, 5, 3, pal['eye']); d.r(cx+2, hy+7, 5, 3, pal['eye'])
    headgear(d, pal, feats, cx, hy, 18, back)
    if en['arch'] == 'flyer':  # rotor do drone
        rx = int(math.sin(ph*math.pi*8)*3)
        d.l([(cx,hy),(cx,hy-6)], pal['dark'], 3)
        d.l([(cx-16+rx,hy-7),(cx+16-rx,hy-7)], pal['accent'], 3)
        d.e(cx-3, hy-9, 6, 5, pal['glow'])
    if not back: weapon(d, pal, feats, cx+18, 30-bob, 1, atk)
    trim(d, pal, feats, cx-14, 38-bob, 28)

def draw_plant(d, en, pal, feats, dirn, anim, ph, sd):
    bob, sw = motion(anim, ph); bob = int(round(bob))
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    back = dirn == 'N'; cx = 28
    for s in (-1, 1):
        lx = cx+s*7-3+int(sw*3*s)
        lift = max(0, int(sw*3*s)) if anim == 'walk' else 0
        d.p([(lx,34-bob),(lx+7,34-bob),(lx+5,FOOT-lift),(lx+1,FOOT-lift)], pal['dark'])
        d.l([(lx+3,FOOT-lift),(lx-2,FOOT-lift)], pal['dark'], 3)
        d.l([(lx+3,FOOT-lift),(lx+9,FOOT-lift)], pal['dark'], 3)
    for s in (-1, 1):
        ay = 24-bob - (9 if atk and s > 0 else 0) + \
            (int(sw*3*s) if anim == 'walk' else 0)
        d.p([(cx+s*10,ay),(cx+s*24,ay-6),(cx+s*22,ay+9),(cx+s*11,ay+8)],
            shade(pal['accent'], 0.8))
        d.l([(cx+s*11,ay+2),(cx+s*22,ay)], pal['glow'], 2)
    d.rr(cx-12, 20-bob, 24, 18, pal['body'], 7); d.r(cx-12, 20-bob, 24, 6, pal['light'])
    for i in range(3): d.l([(cx-8+i*8,26-bob),(cx-10+i*8,36-bob)], pal['dark'], 2)
    if not back:
        d.e(cx-5, 27-bob, 10, 10, pal['glow']); d.e(cx-2, 30-bob, 4, 4, (255,255,255,255))
    pattern(d, pal, feats, cx-11, 22-bob, 22, 8, sd)
    hy = 4-bob+(2 if atk == 1 else 0)
    for i in range(6):
        a = i/6*math.pi*2 + (0.3 if anim == 'walk' else 0)
        px = cx+int(math.cos(a)*13); py = hy+8+int(math.sin(a)*9)
        d.e(px-6, py-5, 12, 10, pal['accent'] if i % 2 else shade(pal['accent'], 0.8))
    d.e(cx-11, hy, 22, 19, pal['head']); d.e(cx-8, hy+2, 12, 7, pal['light'])
    if back:
        d.e(cx-6, hy+5, 12, 10, shade(pal['body'], 0.8))
    elif dirn == 'E':
        d.e(cx+2, hy+6, 6, 7, (255,243,221,255)); d.e(cx+4, hy+8, 4, 5, pal['eye'])
        d.r(cx+6, hy+13, 7, 3, pal['darker'])
    else:
        face(d, pal, feats, cx, hy+8, 15)
    if 'spores' in feats:
        for dx, dy in [(-16,-2),(14,-4),(0,-8)]:
            d.e(cx+dx-3, hy+dy, 7, 7, pal['glow'])
    headgear(d, pal, feats, cx, hy, 16, back)
    if not back: weapon(d, pal, feats, cx+20, 34-bob, 1, atk)
    trim(d, pal, feats, cx-11, 36-bob, 22)

def draw_ghost(d, en, pal, feats, dirn, anim, ph, sd):
    bob, sw = motion(anim, ph)
    atk = 1 if anim == 'atk' and ph == 0 else 2 if anim == 'atk' else 0
    back = dirn == 'N'; cx = 28 + (5 if dirn == 'E' and atk == 2 else 0)
    top = 5 - int(bob)
    pts = [(cx-15, top+12)]
    for i in range(5):
        x = cx-15+i*7.5; y = FOOT-4+int(math.sin(ph*math.pi*4+i*1.4)*3)
        pts.append((x, y))
    pts += [(cx+15, top+12)]
    d.p(pts, pal['body'])
    d.e(cx-15, top, 30, 26, pal['body']); d.e(cx-12, top+2, 18, 10, pal['light'])
    for i in range(3):
        x = cx-11+i*9
        d.p([(x,FOOT-10),(x+4,FOOT-1+int(math.sin(ph*math.pi*4+i)*2)),(x+8,FOOT-10)],
            shade(pal['body'], 0.75))
    for s in (-1, 1):
        ay = top+20 - (8 if atk and s > 0 else 0)
        d.p([(cx+s*12,ay),(cx+s*24,ay+6),(cx+s*13,ay+12)], shade(pal['body'], 0.85))
        d.e(cx+s*21-3, ay+3, 8, 8, pal['belly'])
    pattern(d, pal, feats, cx-12, top+18, 24, 16, sd)
    if back:
        d.e(cx-9, top+4, 18, 16, shade(pal['body'], 0.8))
        if 'cape' in feats:
            d.p([(cx-13,top+14),(cx+13,top+14),(cx+16,FOOT-6),(cx-16,FOOT-6)],
                shade(pal['accent'], 0.65))
    elif dirn == 'E':
        d.e(cx+3, top+9, 7, 9, pal['glow']); d.e(cx+6, top+12, 3, 4, (20,12,8,255))
        d.e(cx+8, top+19, 6, 8, pal['darker'])
    else:
        for s in (-1, 1):
            d.e(cx+s*7-4, top+8, 8, 10, pal['glow'])
            d.e(cx+s*7-2, top+11, 4, 5, (20,12,8,255))
        d.e(cx-4, top+19, 8, 10, pal['darker'])
        if 'manyeyes' in feats: d.e(cx-3, top+2, 7, 7, pal['glow'])
    headgear(d, pal, feats, cx, top+2, 18, back)
    if not back: weapon(d, pal, feats, cx+22, top+26, 1, atk)
    trim(d, pal, feats, cx-11, top+30, 22)

SHAPES = dict(biped=draw_biped, quad=draw_quad, serpent=draw_serpent,
    flyer=draw_flyer, blob=draw_blob, crab=draw_crab, machine=draw_machine,
    plant=draw_plant, ghost=draw_ghost)

def render_frame(en, dirn, anim, ph):
    pal = palette(en); feats = features(en); sd = seed_of(en['key'])
    im = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    d = D(im)
    if en['shape'] == 'dino':
        draw_quad(d, en, pal, feats, dirn, anim, ph, sd, dino=True)
    else:
        SHAPES.get(en['shape'], draw_biped)(d, en, pal, feats, dirn, anim, ph, sd)
    im = outline(im)
    if 'halo' in feats or en.get('trait') == 'aura':
        glow_im = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow_im)
        gd.ellipse([6, FOOT-7, CELL-7, FOOT+3],
                   outline=pal['glow'][:3]+(160,), width=2)
        glow_im.alpha_composite(im); im = glow_im
    return im

def render_creature(en):
    """Bloco 4 colunas x 9 linhas: dir S,E,N x (idle,walk,atk)."""
    block = Image.new('RGBA', (CELL*4, CELL*9), (0, 0, 0, 0))
    for di, dirn in enumerate(['S', 'E', 'N']):
        for ai, (anim, frames) in enumerate([('idle', 2), ('walk', 4), ('atk', 2)]):
            for fi in range(frames):
                ph = fi/frames if anim != 'atk' else fi
                block.alpha_composite(render_frame(en, dirn, anim, ph),
                                      (fi*CELL, (di*3+ai)*CELL))
    return block

SCALE_CAT = dict(comum=1.12, elite=1.3, miniboss=1.55, chefe=2.15)

def build():
    maps, entries = inventory()
    for en in entries:
        en['scale'] = SCALE_CAT[en['cat']]; en['group'] = f"map{en['map']}"
    for key, name, arch, shape, trait, cat, colors, scale, group in EXTRA:
        entries.append(dict(key=key, name=name, arch=arch, shape=shape,
            trait=trait, cat=cat, map=0, mapName=group, colors=colors,
            ground='#6b5a44', el='fisico', scale=scale, group=group))
    groups = {}
    for en in entries: groups.setdefault(en['group'], []).append(en)
    meta = {}; total = 0; atlas_js = []
    order = [f'map{i}' for i in range(1, 16)] + ['prologo', 'alien', 'zumbi', 'touro']
    for gname in order:
        items = groups[gname]
        cols = 3 if len(items) <= 9 else 4
        rows = math.ceil(len(items)/cols)
        atlas = Image.new('RGBA', (cols*CELL*4, rows*CELL*9), (0, 0, 0, 0))
        for i, en in enumerate(items):
            bx, by = (i % cols)*CELL*4, (i//cols)*CELL*9
            atlas.alpha_composite(render_creature(en), (bx, by))
            meta[en['key']] = [gname, bx, by, en['scale']]
        buf = io.BytesIO(); atlas.save(buf, 'WEBP', lossless=True, method=6)
        data = buf.getvalue(); total += len(data)
        open(os.path.join(OUT, f'atlas_{gname}.webp'), 'wb').write(data)
        atlas.save(os.path.join(OUT, f'atlas_{gname}.png'))
        b64 = base64.b64encode(data).decode()
        lines = [b64[i:i+110] for i in range(0, len(b64), 110)]
        atlas_js.append(f'ENEMY_ATLAS.{gname} = "data:image/webp;base64," +\n  ' +
            ' +\n  '.join(json.dumps(x) for x in lines) + ';')
        print(gname, len(items), atlas.size, len(data))
    # folhas de contato (QC visual) por grupo
    try:
        font = ImageFont.truetype(
            '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    except Exception:
        font = None
    for gname in order:
        items = groups[gname]
        cols = 3; rows = math.ceil(len(items)/cols)
        sheet = Image.new('RGBA', (cols*150, rows*120), (38, 32, 28, 255))
        dr = ImageDraw.Draw(sheet)
        for i, en in enumerate(items):
            x, y = (i % cols)*150, (i//cols)*120
            ground = hx(en['ground']) if en.get('ground') else (90, 80, 60, 255)
            dr.rectangle([x+4, y+4, x+146, y+92], fill=ground)
            for di, dirn in enumerate(['S', 'E', 'N']):
                fr = render_frame(en, dirn, 'walk', 0.25)
                sheet.alpha_composite(fr, (x+14+di*44, y+30))
            dr.text((x+6, y+96), en['name'][:26],
                    fill=(255, 233, 196, 255), font=font)
            dr.text((x+6, y+107), f"{en['cat']} · {en['shape']}/{en['arch']}",
                    fill=(190, 175, 150, 255), font=font)
        sheet.convert('RGB').save(os.path.join(OUT, f'contato_{gname}.png'))
    js = ("var ENEMY_ATLAS = {};\n" + "\n".join(atlas_js) +
          "\nvar ENEMY_SPRITE_META = " +
          json.dumps(meta, separators=(',', ':')) + ";\n")
    open(os.path.join(OUT, 'enemy_sprites.js'), 'w').write(js)
    json.dump(entries, open(os.path.join(OUT, 'entries.json'), 'w'),
              ensure_ascii=False, indent=1)
    from collections import Counter
    print('entries', len(entries), 'atlases', len(order), 'webp bytes', total,
          'js bytes', len(js), 'frames armazenados', len(entries)*24)
    print(Counter(e['cat'] for e in entries))
    print(Counter(e['shape'] for e in entries))

if __name__ == '__main__':
    build()
