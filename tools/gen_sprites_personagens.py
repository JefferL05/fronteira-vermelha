#!/usr/bin/env python3
"""Pixel art autoral Fronteira Vermelha — poses seguindo manequim nb3 studio_64 topdown4.
Celula 64x64, footY=58. Linhas: dir S,E,N,W x (idle4, walk8, run8) = 12 linhas x 8 colunas."""
import math, os, json
from PIL import Image, ImageDraw

OUT = "/tmp/sprites"; os.makedirs(OUT, exist_ok=True)
CELL, FOOT = 64, 58
OUTLINE = (26, 14, 8, 255)

def hx(c):
    c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) for i in (0, 2, 4)) + (255,)
def shade(c, f):
    return tuple(max(0, min(255, int(v * f))) for v in c[:3]) + (255,)

CHARS = {
 "peao": dict(kind="poncho", poncho="#b93a2b", light="#d14a38", dark="#8e2a1e", arm="#9c3226",
   stripe="#e8a13a", pants="#2e4a5a", pantsD="#243d4b", skin="#d99a68", hat="#e8c87a",
   hatTop="#dcb968", band="#b93a2b", scarf="#1f6f66", hair="#3a2415", boot="#3a2415"),
 "benzedeira": dict(kind="skirt", poncho="#2e6b4f", light="#3d8a66", dark="#1f4d37", arm="#2e6b4f",
   stripe="#f0e2c8", pants="#5a4a8a", pantsD="#4a3d73", skin="#c98a5e", hat="#f0e2c8",
   hatTop="#e2d2ae", band="#2e6b4f", scarf="#d96b8a", hair="#cfcfcf", boot="#3a2415"),
 "cacador": dict(kind="poncho", slim=1, poncho="#1f5a6b", light="#2b7a8f", dark="#14404d", arm="#1f5a6b",
   stripe="#ffd166", pants="#4a3826", pantsD="#382a1c", skin="#8a5a3a", hat="#5b3a22",
   hatTop="#4a2f1a", band="#ffd166", scarf="#e8a13a", hair="#170d06", boot="#241408"),
 "cida": dict(kind="dress", poncho="#5a4a8a", light="#6d5ba3", dark="#4a3d73", arm="#5a4a8a",
   stripe="#d96b8a", pants="#4a3d73", pantsD="#3a2f5c", skin="#c98a5e", hat="#cfcfcf",
   hatTop="#bdbdbd", band="#d96b8a", scarf="#d96b8a", hair="#cfcfcf", boot="#3a2415"),
 "firmino": dict(kind="vest", poncho="#7a4a26", light="#96602f", dark="#5b3719", arm="#e8dcc0",
   stripe="#b93a2b", pants="#3d4a3a", pantsD="#2e382c", skin="#c98a5e", hat="#8a6a3a",
   hatTop="#75582e", band="#5a2e1e", scarf="#b93a2b", hair="#6b5a4a", boot="#2e1c0e"),
}
for c in CHARS.values():
    for k in list(c):
        if isinstance(c[k], str) and c[k].startswith('#'): c[k] = hx(c[k])

def R(d, x, y, w, h, col): d.rectangle([x, y, x + w - 1, y + h - 1], fill=col)
def P(d, pts, col): d.polygon(pts, fill=col)
def E(d, x, y, w, h, col): d.ellipse([x, y, x + w - 1, y + h - 1], fill=col)
def L(d, pts, col, w=3): d.line(pts, fill=col, width=w)

def outline(im):
    a = im.split()[3]
    sil = Image.new('RGBA', im.size, OUTLINE)
    mask = Image.new('L', im.size, 0)
    for dx, dy in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)]:
        m = Image.new('L', im.size, 0); m.paste(a, (dx, dy))
        mask = Image.composite(Image.new('L', im.size, 255), mask, m)
    out = Image.new('RGBA', im.size, (0,0,0,0))
    out.paste(sil, (0,0), mask); out.alpha_composite(im)
    return out

def legs_front(d, c, ph, amp, bob, skirt=False):
    s = math.sin(ph)
    for side, sg in [(-1, s), (1, -s)]:
        lift = max(0.0, sg) * amp * 0.62
        x = 32 + side * 6 - 3 + int(round(sg * amp * 0.55))
        top = 40 - bob
        if skirt:
            R(d, x, 50 - int(lift), 6, 6, c['pantsD'])
            R(d, x - 1, 55 - int(lift), 8, 3, c['boot'])
        else:
            R(d, x, top, 7, 13 - int(lift), c['pants'] if side < 0 else c['pantsD'])
            R(d, x, top, 2, 13 - int(lift), shade(c['pants'], 1.25))
            R(d, x - 1, 53 - int(lift), 9, 5, c['boot'])
            R(d, x - 1, 53 - int(lift), 9, 2, shade(c['boot'], 1.5))

def arms_front(d, c, ph, amp, bob, back=False):
    s = math.sin(ph)
    for side in (-1, 1):
        sw = int(round(-s * amp * 0.78)) * (1 if side < 0 else -1)
        x = 32 + side * 13 - (3 if side < 0 else 3)
        y = 27 - bob + sw
        P(d, [(x, y), (x + 6, y + 1), (x + 6 + side, y + 13), (x + side, y + 13)], shade(c['arm'], 0.82))
        R(d, x + (0 if side < 0 else 1), y + 12, 6, 5, c['skin'])
        R(d, x + (0 if side < 0 else 1), y + 12, 6, 2, shade(c['skin'], 1.15))

def torso_front(d, c, bob, back=False, name=""):
    y = 24 - bob; slim = c.get('slim', 0) * 2
    if c['kind'] == 'skirt':
        P(d, [(23, y), (41, y), (46, 52 - bob), (18, 52 - bob)], c['pants'])
        P(d, [(23, y), (32, y), (30, 52 - bob), (18, 52 - bob)], shade(c['pants'], 1.12))
        R(d, 18, 49 - bob, 28, 3, c['pantsD'])
        for i in range(7): R(d, 20 + i * 4, 45 - bob, 2, 3, c['stripe'])
        P(d, [(21, y), (43, y), (45, y + 13), (19, y + 13)], c['poncho'])  # xale/blusa
        P(d, [(21, y), (32, y), (31, y + 13), (19, y + 13)], c['light'])
        R(d, 19, y + 11, 26, 2, c['dark'])
    elif c['kind'] == 'dress':
        P(d, [(22, y), (42, y), (47, 54 - bob), (17, 54 - bob)], c['poncho'])
        P(d, [(22, y), (32, y), (30, 54 - bob), (17, 54 - bob)], c['light'])
        R(d, 17, 51 - bob, 30, 3, c['dark'])
        if not back:
            P(d, [(25, y + 6), (39, y + 6), (41, 50 - bob), (23, 50 - bob)], hx('#f0e2c8'))
            R(d, 25, y + 6, 14, 3, hx('#e2d2ae')); R(d, 28, 42 - bob, 8, 6, hx('#e2d2ae'))
        R(d, 20, y, 24, 5, c['scarf'])
        for i in range(6): R(d, 21 + i * 4, y + 5, 2, 4, shade(c['scarf'], 0.8))
    elif c['kind'] == 'vest':
        if back:  # mochila de mascate
            R(d, 20, y - 2, 24, 22, hx('#6b4426')); R(d, 20, y - 2, 24, 5, hx('#8a5f34'))
            R(d, 22, y - 7, 20, 6, c['scarf']); R(d, 22, y - 7, 20, 2, shade(c['scarf'], 1.25))
            R(d, 24, y + 8, 7, 9, hx('#a97744')); R(d, 34, y + 8, 7, 9, hx('#96602f'))
            E(d, 38, y + 2, 7, 7, hx('#9aa4ac'))
        R(d, 21, y, 22, 18, hx('#e8dcc0'))
        P(d, [(21, y), (29, y), (28, y + 18), (20, y + 18)], c['poncho'])
        P(d, [(35, y), (43, y), (44, y + 18), (36, y + 18)], c['poncho'])
        R(d, 21, y, 3, 18, c['light']); R(d, 40, y, 3, 18, c['dark'])
        if not back:
            for i in range(3): R(d, 30, y + 4 + i * 5, 4, 2, c['stripe'])
        R(d, 20, y + 18, 24, 4, hx('#3a2415')); R(d, 29, y + 18, 6, 4, hx('#ffd166'))
        R(d, 21, y + 22, 7, 6, hx('#8a5f34')); R(d, 37, y + 22, 7, 6, hx('#8a5f34'))
    else:  # poncho
        P(d, [(22 + slim, y), (42 - slim, y), (46 - slim, y + 20), (18 + slim, y + 20)], c['poncho'])
        P(d, [(22 + slim, y), (32, y), (31, y + 20), (18 + slim, y + 20)], c['light'])
        P(d, [(38 - slim, y + 4), (42 - slim, y), (46 - slim, y + 20), (40 - slim, y + 20)], c['dark'])
        R(d, 30, y + 2, 4, 18, c['stripe'])
        R(d, 19 + slim, y + 15, 26 - slim * 2, 3, c['stripe'])
        R(d, 19 + slim, y + 18, 26 - slim * 2, 2, c['dark'])
        for i in range(7):  # franja
            fx = 19 + slim + i * (4 if not slim else 3)
            P(d, [(fx, y + 20), (fx + 3, y + 20), (fx + 1, y + 25)], c['dark'])
        if back:  # losango nas costas
            P(d, [(32, y + 5), (37, y + 11), (32, y + 17), (27, y + 11)], c['stripe'])
            P(d, [(32, y + 8), (34, y + 11), (32, y + 14), (30, y + 11)], c['dark'])

def head_front(d, c, bob, back=False, name="", sway=0):
    y = 9 - bob; x = 24 + sway
    if name in ('benzedeira', 'cida'):  # coque
        E(d, x + 11, y - 3, 9, 9, c['hair']); E(d, x + 12, y - 3, 5, 4, shade(c['hair'], 1.12))
    R(d, x, y, 16, 15, c['skin'])
    R(d, x, y, 4, 15, shade(c['skin'], 1.12)); R(d, x + 13, y, 3, 15, shade(c['skin'], 0.82))
    R(d, x - 2, y + 6, 3, 5, c['skin']); R(d, x + 15, y + 6, 3, 5, c['skin'])
    if back:
        R(d, x, y, 16, 12, c['hair']); R(d, x, y, 5, 12, shade(c['hair'], 1.3))
        for i in range(4): R(d, x + 2 + i * 4, y + 10, 2, 4, c['hair'])
    else:
        R(d, x, y, 16, 4, c['hair'])  # franja sob o chapeu
        R(d, x + 3, y + 8, 3, 3, hx('#241a10')); R(d, x + 10, y + 8, 3, 3, hx('#241a10'))
        R(d, x + 4, y + 8, 1, 1, hx('#ffffff')); R(d, x + 11, y + 8, 1, 1, hx('#ffffff'))
        R(d, x + 2, y + 6, 4, 2, c['hair']); R(d, x + 10, y + 6, 4, 2, c['hair'])
        R(d, x + 7, y + 11, 2, 3, shade(c['skin'], 0.8))
        R(d, x + 6, y + 14, 4, 2, shade(c['skin'], 0.7))
        R(d, x + 1, y + 12, 3, 2, shade(c['skin'], 0.9)); R(d, x + 12, y + 12, 3, 2, shade(c['skin'], 0.9))
        if name == 'firmino':  # barba
            P(d, [(x + 1, y + 10), (x + 15, y + 10), (x + 13, y + 19), (x + 3, y + 19)], c['hair'])
            R(d, x + 5, y + 13, 6, 2, shade(c['skin'], 0.7))
            for i in range(4): R(d, x + 3 + i * 3, y + 15, 2, 4, shade(c['hair'], 0.8))
    # chapeu / lenco
    if name in ('benzedeira', 'cida'):
        P(d, [(x - 2, y + 3), (x + 2, y - 5), (x + 14, y - 5), (x + 18, y + 3)], c['hat'])
        R(d, x - 2, y + 2, 20, 3, c['band'] if name == 'benzedeira' else c['hair'])
        R(d, x + 2, y - 5, 6, 3, shade(c['hat'], 1.06))
    else:
        brim = 13 if name == 'cacador' else 16
        E(d, 32 - brim + sway, y - 2, brim * 2, 7, c['hat'])
        E(d, 32 - brim + sway, y - 2, brim, 4, shade(c['hat'], 1.12))
        P(d, [(x + 1, y), (x + 3, y - 8), (x + 13, y - 8), (x + 15, y)], c['hatTop'])
        R(d, x + 3, y - 8, 5, 8, shade(c['hatTop'], 1.15))
        R(d, x + 1, y - 3, 14, 3, c['band'])
        if name == 'cacador':  # pena
            P(d, [(x + 13, y - 6), (x + 19, y - 13), (x + 15, y - 4)], c['stripe'])

def scarf_front(d, c, bob, back=False, name=""):
    if name in ('cida',): return
    y = 23 - bob
    R(d, 24, y, 16, 5, c['scarf']); R(d, 24, y, 16, 2, shade(c['scarf'], 1.25))
    if back:
        P(d, [(29, y + 5), (35, y + 5), (33, y + 13), (30, y + 13)], shade(c['scarf'], 0.85))
    elif name == 'benzedeira':  # terco
        for i in range(7):
            bx = 25 + i * 2; by = y + 6 + (3 - abs(i - 3))
            R(d, bx, by, 2, 2, hx('#f0e2c8'))
        R(d, 31, y + 11, 2, 5, hx('#f0e2c8')); R(d, 29, y + 13, 6, 2, hx('#f0e2c8'))
    else:
        P(d, [(35, y + 4), (39, y + 4), (38, y + 10), (35, y + 9)], shade(c['scarf'], 0.85))

def frame_front(c, name, ph, amp, bob, back=False):
    im = Image.new('RGBA', (CELL, CELL), (0,0,0,0)); d = ImageDraw.Draw(im)
    skirt = c['kind'] in ('skirt', 'dress')
    legs_front(d, c, ph, amp, bob, skirt)
    arms_front(d, c, ph, amp, bob, back)
    torso_front(d, c, bob, back, name)
    scarf_front(d, c, bob, back, name)
    head_front(d, c, bob, back, name)
    return outline(im)

def frame_side(c, name, ph, amp, bob, run=False):
    im = Image.new('RGBA', (CELL, CELL), (0,0,0,0)); d = ImageDraw.Draw(im)
    s = math.sin(ph); lean = 3 if run else 1
    skirt = c['kind'] in ('skirt', 'dress')
    # perna de tras / frente (passada horizontal)
    for sg, col, boot in [(-s, c['pantsD'], shade(c['boot'], 0.8)), (s, c['pants'], c['boot'])]:
        fx = 32 + int(round(sg * amp * 1.32)); lift = max(0.0, -sg) * amp * 0.52
        fy = 55 - int(lift)
        if skirt:
            R(d, fx - 3, fy, 8, 3, boot)
        else:
            L(d, [(31, 42 - bob), (fx, fy - 2)], col, 7)
            R(d, fx - 2, fy, 10, 4, boot); R(d, fx - 2, fy, 10, 2, shade(boot, 1.5))
    # braco de tras
    ax = 30 + lean + int(round(s * amp * 1.02))
    L(d, [(30 + lean, 29 - bob), (ax, 40 - bob)], shade(c['arm'], 0.75), 6)
    R(d, ax - 2, 39 - bob, 6, 5, shade(c['skin'], 0.85))
    # torso perfil
    y = 24 - bob
    if skirt:
        P(d, [(25 + lean, y), (39 + lean, y), (44, 53 - bob), (20, 53 - bob)], c['pants'] if c['kind']=='skirt' else c['poncho'])
        P(d, [(25 + lean, y), (33 + lean, y), (32, 53 - bob), (20, 53 - bob)], shade(c['pants'] if c['kind']=='skirt' else c['poncho'], 1.12))
        if c['kind'] == 'dress':
            P(d, [(33 + lean, y + 6), (40 + lean, y + 6), (42, 50 - bob), (34, 50 - bob)], hx('#f0e2c8'))
        P(d, [(24 + lean, y), (40 + lean, y), (41 + lean, y + 12), (23 + lean, y + 12)], c['poncho'] if c['kind']=='skirt' else c['scarf'])
    elif c['kind'] == 'vest':
        R(d, 18, y - 4, 12, 20, hx('#6b4426')); R(d, 18, y - 9, 12, 6, c['scarf'])  # mochila
        P(d, [(27 + lean, y), (40 + lean, y), (41, y + 18), (26, y + 18)], hx('#e8dcc0'))
        P(d, [(34 + lean, y), (40 + lean, y), (41, y + 18), (35, y + 18)], c['poncho'])
        R(d, 26, y + 18, 15, 4, hx('#3a2415'))
    else:
        P(d, [(25 + lean, y), (39 + lean, y), (43, y + 20), (21, y + 20)], c['poncho'])
        P(d, [(25 + lean, y), (33 + lean, y), (32, y + 20), (21, y + 20)], c['light'])
        R(d, 22, y + 15, 20, 3, c['stripe']); R(d, 22, y + 18, 20, 2, c['dark'])
        for i in range(5): P(d, [(23 + i * 4, y + 20), (26 + i * 4, y + 20), (24 + i * 4, y + 25)], c['dark'])
        if name == 'cacador':  # lenco voando atras
            fl = int(round(math.sin(ph * 2) * 2))
            P(d, [(26 + lean, y + 1), (12, y + 4 + fl), (13, y + 9 + fl), (26 + lean, y + 6)], c['scarf'])
    # braco da frente (oposito a perna da frente)
    ax2 = 33 + lean + int(round(-s * amp * 1.05))
    L(d, [(34 + lean, 29 - bob), (ax2, 41 - bob)], c['arm'], 6)
    R(d, ax2 - 2, 40 - bob, 6, 5, c['skin'])
    # pescoco/lenco + cabeca perfil
    if name != 'cida':
        R(d, 27 + lean, 22 - bob, 13, 5, c['scarf']); R(d, 27 + lean, 22 - bob, 13, 2, shade(c['scarf'], 1.25))
    hy = 9 - bob; hx0 = 25 + lean
    if name in ('benzedeira', 'cida'): E(d, hx0 - 4, hy - 2, 9, 9, c['hair'])
    R(d, hx0, hy, 15, 15, c['skin']); R(d, hx0, hy, 4, 15, shade(c['skin'], 0.85))
    R(d, hx0 + 14, hy + 8, 3, 4, c['skin'])  # nariz
    R(d, hx0, hy, 15, 4, c['hair']); R(d, hx0, hy, 5, 12, c['hair'])
    R(d, hx0 + 10, hy + 8, 3, 3, hx('#241a10')); R(d, hx0 + 11, hy + 8, 1, 1, hx('#ffffff'))
    R(d, hx0 + 11, hy + 14, 4, 2, shade(c['skin'], 0.62))
    if name == 'firmino':
        P(d, [(hx0 + 8, hy + 10), (hx0 + 16, hy + 10), (hx0 + 14, hy + 19), (hx0 + 9, hy + 19)], c['hair'])
    if name in ('benzedeira', 'cida'):
        P(d, [(hx0 - 2, hy + 3), (hx0 + 2, hy - 5), (hx0 + 13, hy - 5), (hx0 + 17, hy + 3)], c['hat'])
        R(d, hx0 - 2, hy + 2, 19, 3, c['band'] if name == 'benzedeira' else c['hair'])
    else:
        brim = 12 if name == 'cacador' else 15
        E(d, hx0 + 7 - brim, hy - 2, brim * 2, 7, c['hat'])
        P(d, [(hx0 + 1, hy), (hx0 + 3, hy - 8), (hx0 + 12, hy - 8), (hx0 + 14, hy)], c['hatTop'])
        R(d, hx0 + 1, hy - 3, 13, 3, c['band'])
        if name == 'cacador': P(d, [(hx0 + 2, hy - 6), (hx0 - 4, hy - 13), (hx0 + 4, hy - 4)], c['stripe'])
    return outline(im)

def make_frames(name):
    c = CHARS[name]; rows = []
    for direction in ('S', 'E', 'N'):
        for anim, n, amp in (('idle', 4, 0), ('walk', 8, 8.5), ('run', 8, 11)):
            frames = []
            for i in range(n):
                if anim == 'idle':
                    ph = i / n * math.pi * 2
                    bob = [0, 1, 1, 0][i]; a = 0
                else:
                    ph = i / n * math.pi * 2
                    bob = int(round(abs(math.cos(ph)) * (3 if anim == 'walk' else 4)))
                    a = amp
                if direction == 'S': f = frame_front(c, name, ph, a, bob)
                elif direction == 'N': f = frame_front(c, name, ph, a, bob, back=True)
                else: f = frame_side(c, name, ph, a, bob, run=(anim == 'run'))
                frames.append(f)
            rows.append((direction, anim, frames))
    # W = espelho de E (assemble_sheet topdown4)
    wrows = [(('W', anim, [f.transpose(Image.FLIP_LEFT_RIGHT) for f in frames]))
             for (d, anim, frames) in rows if d == 'E']
    order = []
    for d in ('S', 'E', 'N', 'W'):
        src = rows if d != 'W' else wrows
        for anim in ('idle', 'walk', 'run'):
            order.append([r for r in src if r[0] == d and r[1] == anim][0])
    return order

meta = {}
for name in CHARS:
    rows = make_frames(name)
    sheet = Image.new('RGBA', (CELL * 8, CELL * 12), (0,0,0,0))
    for r, (d, anim, frames) in enumerate(rows):
        for i, f in enumerate(frames):
            sheet.alpha_composite(f, (i * CELL, r * CELL))
        # tira p/ ferramentas nb3 (stabilize/assemble)
        strip = Image.new('RGBA', (CELL * len(frames), CELL), (0,0,0,0))
        for i, f in enumerate(frames): strip.alpha_composite(f, (i * CELL, 0))
        strip.save(f"{OUT}/{name}_{d}_{anim}.png")
    sheet.save(f"{OUT}/{name}_sheet.png", optimize=True)
    meta[name] = os.path.getsize(f"{OUT}/{name}_sheet.png")
    # preview ampliado idle/walk S,E,N
    prev = Image.new('RGBA', (CELL * 8, CELL * 3), (58, 74, 52, 255))
    for j, r in enumerate([1, 4, 7]):
        prev.alpha_composite(sheet.crop((0, r * CELL, CELL * 8, r * CELL + CELL)), (0, j * CELL))
    prev.resize((CELL * 8 * 2, CELL * 3 * 2), Image.NEAREST).convert('RGB').save(f"{OUT}/prev_{name}.png")
print(json.dumps(meta, indent=1))
