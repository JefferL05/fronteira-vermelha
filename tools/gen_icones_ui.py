#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Fronteira Vermelha — kit de ícones de UI PRÓPRIOS (arte original por código).

Contexto: os pacotes Unity do Jefferson (GUI Casual Fantasy, Heat UI,
Character Auras 3) não baixam pelo navegador e a EULA não permite arquivo
cru em repositório público. Este gerador desenha um kit original no mesmo
clima (fantasia casual: moldura de madeira/dourada, brilho, sombra),
adaptado à fronteira — nenhum pixel copiado dos pacotes, licença limpa.

Saída: atlas PNG (grade 8x6, células 48x48) + atlas de auras (5x1, 128x128),
embutidos no index.html como data-URI enxuto. Rode e cole os blocos
impressos (UI_ICON_ORDER / UI_ATLAS_B64 / UI_AURA_B64) no index.html,
ou use --inject para injetar direto entre os marcadores.

Uso:
  python3 tools/gen_icones_ui.py            # gera /tmp/icones_ui_preview.png e imprime tamanhos
  python3 tools/gen_icones_ui.py --inject index.html
"""
import base64
import io
import json
import math
import sys

from PIL import Image, ImageDraw, ImageFilter

SS = 4            # supersampling: desenha 192 e reduz p/ 48 (visual pintado)
CELL = 48
COLS = 8

# paleta da fronteira
INK = (26, 15, 8, 255)
WOOD_D = (74, 44, 22, 255)
WOOD = (122, 79, 44, 255)
WOOD_L = (168, 116, 66, 255)
GOLD = (255, 209, 102, 255)
GOLD_D = (160, 110, 32, 255)
CREAM = (255, 243, 221, 255)
RED = (201, 58, 43, 255)
RED_D = (109, 26, 16, 255)
TEAL = (87, 199, 184, 255)
GREEN = (125, 216, 125, 255)
GREEN_D = (38, 110, 52, 255)
ORANGE = (255, 138, 61, 255)
PURPLE = (178, 136, 255, 255)
STEEL = (185, 196, 204, 255)
STEEL_D = (92, 106, 116, 255)
SAND = (232, 200, 122, 255)
BROWN = (91, 58, 34, 255)


def S(v):
    return int(round(v * SS))


def frame(d, tint):
    """Moldura casual: madeira escura, fio dourado, brilho de vidro, rebites."""
    # fundo com leve degradê vertical (faixas)
    top = tuple(min(255, c + 26) for c in tint[:3]) + (255,)
    bot = tuple(max(0, c - 30) for c in tint[:3]) + (255,)
    for y in range(S(48)):
        t = y / S(48)
        c = tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)) + (255,)
        d.line([(0, y), (S(48), y)], fill=c)
    # sombra interna inferior + brilho superior
    d.rounded_rectangle([S(1), S(1), S(47), S(47)], S(7), outline=INK, width=S(2))
    d.rounded_rectangle([S(3.4), S(3.4), S(44.6), S(44.6)], S(5.4),
                        outline=GOLD_D, width=S(1.4))
    d.rounded_rectangle([S(4.6), S(4.6), S(43.4), S(43.4)], S(4.6),
                        outline=GOLD, width=S(1))
    d.polygon([(S(6), S(6)), (S(42), S(6)), (S(30), S(20)), (S(10), S(20))],
              fill=(255, 255, 255, 34))
    for cx, cy in ((7.5, 7.5), (40.5, 7.5), (7.5, 40.5), (40.5, 40.5)):
        d.ellipse([S(cx - 1.7), S(cy - 1.7), S(cx + 1.7), S(cy + 1.7)],
                  fill=GOLD, outline=GOLD_D, width=S(0.7))


def shadow(d, cx=24, cy=40, rx=13, ry=3.4):
    d.ellipse([S(cx - rx), S(cy - ry), S(cx + rx), S(cy + ry)],
              fill=(0, 0, 0, 90))


def poly(d, pts, fill, outline=INK, w=1.6):
    d.polygon([(S(x), S(y)) for x, y in pts], fill=fill)
    d.line([(S(x), S(y)) for x, y in pts] + [(S(pts[0][0]), S(pts[0][1]))],
           fill=outline, width=S(w), joint="curve")


def ell(d, box, fill, outline=INK, w=1.6):
    d.ellipse([S(v) for v in box], fill=fill, outline=outline, width=S(w))


def line(d, pts, fill, w=2.4):
    d.line([(S(x), S(y)) for x, y in pts], fill=fill, width=S(w), joint="curve")
    for x, y in (pts[0], pts[-1]):
        r = w / 2
        d.ellipse([S(x - r), S(y - r), S(x + r), S(y + r)], fill=fill)


def star_pts(cx, cy, r_out, r_in, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        r = r_out if i % 2 == 0 else r_in
        a = math.radians(rot + i * 180 / n)
        pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def flame(d, cx, cy, s, outer=ORANGE, inner=GOLD):
    pts = [(cx, cy - 15 * s), (cx + 4 * s, cy - 7 * s), (cx + 9 * s, cy - 2 * s),
           (cx + 10 * s, cy + 5 * s), (cx + 6 * s, cy + 12 * s),
           (cx - 6 * s, cy + 12 * s), (cx - 10 * s, cy + 5 * s),
           (cx - 9 * s, cy - 3 * s), (cx - 4 * s, cy - 8 * s),
           (cx - 3 * s, cy - 3 * s), (cx, cy - 6 * s)]
    poly(d, pts, outer)
    pts2 = [(cx, cy - 4 * s), (cx + 5 * s, cy + 2 * s), (cx + 4 * s, cy + 9 * s),
            (cx - 4 * s, cy + 9 * s), (cx - 5 * s, cy + 1 * s)]
    poly(d, pts2, inner, outline=(160, 80, 10, 255), w=1.1)


def shield_shape(d, cx, cy, s, fill, trim=GOLD):
    pts = [(cx, cy - 14 * s), (cx + 11 * s, cy - 10 * s), (cx + 11 * s, cy + 2 * s),
           (cx + 6 * s, cy + 10 * s), (cx, cy + 14 * s), (cx - 6 * s, cy + 10 * s),
           (cx - 11 * s, cy + 2 * s), (cx - 11 * s, cy - 10 * s)]
    poly(d, pts, fill)
    pts2 = [(cx, cy - 11 * s), (cx + 8.4 * s, cy - 8 * s), (cx + 8.4 * s, cy + 1.6 * s),
            (cx + 4.6 * s, cy + 8 * s), (cx, cy + 11.4 * s), (cx - 4.6 * s, cy + 8 * s),
            (cx - 8.4 * s, cy + 1.6 * s), (cx - 8.4 * s, cy - 8 * s)]
    d.line([(S(x), S(y)) for x, y in pts2] + [(S(pts2[0][0]), S(pts2[0][1]))],
           fill=trim, width=S(1.5), joint="curve")


def heart(d, cx, cy, s, fill=RED):
    pts = []
    for i in range(40):
        t = i / 40 * 2 * math.pi
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * 0.82 * s, cy - y * 0.82 * s))
    poly(d, pts, fill)
    ell(d, [cx - 8 * s, cy - 9 * s, cx - 2.4 * s, cy - 4 * s],
        (255, 255, 255, 150), outline=(255, 255, 255, 0), w=0.5)


def coin(d, cx, cy, r):
    ell(d, [cx - r, cy - r, cx + r, cy + r], GOLD, outline=GOLD_D, w=1.8)
    ell(d, [cx - r * 0.72, cy - r * 0.72, cx + r * 0.72, cy + r * 0.72],
        (255, 224, 138, 255), outline=GOLD_D, w=1.1)
    poly(d, star_pts(cx, cy, r * 0.42, r * 0.18), GOLD_D, outline=GOLD_D, w=0.6)
    ell(d, [cx - r * 0.62, cy - r * 0.78, cx - r * 0.18, cy - r * 0.42],
        (255, 255, 255, 170), outline=(255, 255, 255, 0), w=0.5)


def bolt(d, cx, cy, s, fill=GOLD):
    pts = [(cx + 3 * s, cy - 15 * s), (cx - 7 * s, cy + 2 * s), (cx - 1 * s, cy + 2 * s),
           (cx - 4 * s, cy + 15 * s), (cx + 8 * s, cy - 3 * s), (cx + 2 * s, cy - 3 * s)]
    poly(d, pts, fill)


def crown(d, cx, cy, s, fill=GOLD):
    pts = [(cx - 13 * s, cy + 9 * s), (cx - 13 * s, cy - 6 * s), (cx - 6 * s, cy + 1 * s),
           (cx, cy - 11 * s), (cx + 6 * s, cy + 1 * s), (cx + 13 * s, cy - 6 * s),
           (cx + 13 * s, cy + 9 * s)]
    poly(d, pts, fill)
    d.rectangle([S(cx - 13 * s), S(cy + 5.4 * s), S(cx + 13 * s), S(cy + 9 * s)],
                fill=GOLD_D)
    for dx, c in ((-7, RED), (0, TEAL), (7, RED)):
        ell(d, [cx + (dx - 2.2) * s, cy + (0.4) * s, cx + (dx + 2.2) * s, cy + 4.8 * s], c, w=1)


def skull(d, cx, cy, s):
    ell(d, [cx - 10 * s, cy - 13 * s, cx + 10 * s, cy + 6 * s], CREAM)
    d.rectangle([S(cx - 6 * s), S(cy + 3 * s), S(cx + 6 * s), S(cy + 11 * s)], fill=CREAM)
    d.rectangle([S(cx - 6 * s), S(cy + 3 * s), S(cx + 6 * s), S(cy + 11 * s)],
                outline=INK, width=S(1.4))
    ell(d, [cx - 7.4 * s, cy - 5 * s, cx - 1.6 * s, cy + 2.4 * s], INK, outline=INK, w=0.5)
    ell(d, [cx + 1.6 * s, cy - 5 * s, cx + 7.4 * s, cy + 2.4 * s], INK, outline=INK, w=0.5)
    poly(d, [(cx, cy + 1 * s), (cx - 2 * s, cy + 5.4 * s), (cx + 2 * s, cy + 5.4 * s)], INK, outline=INK, w=0.5)
    for dx in (-3.6, 0, 3.6):
        line(d, [(cx + dx * s, cy + 6.4 * s), (cx + dx * s, cy + 10.6 * s)], INK, 1.1)


# ---------------------------------------------------------------- ícones
# nome -> (tinta do fundo, função de desenho)
def ic_bomba(d):
    shadow(d)
    ell(d, [12, 16, 36, 40], (52, 44, 48, 255))
    ell(d, [15.5, 19.5, 24, 27], (255, 255, 255, 120), outline=(255, 255, 255, 0), w=0.5)
    d.rectangle([S(20.5), S(11), S(27.5), S(17)], fill=STEEL_D, outline=INK, width=S(1.4))
    line(d, [(24, 11), (28, 6.5), (33, 7.5)], SAND, 1.8)
    poly(d, star_pts(35.5, 8, 5.4, 2.2, n=6), GOLD, outline=ORANGE, w=1)
    poly(d, star_pts(24, 28, 6.4, 2.6, n=6), ORANGE, outline=GOLD, w=0.9)


def ic_garrafa(d):
    shadow(d)
    poly(d, [(20, 8), (28, 8), (28, 15), (33, 21), (33, 39), (15, 39), (15, 21), (20, 15)],
         (46, 140, 84, 255))
    poly(d, [(17.5, 27), (30.5, 27), (30.5, 36.5), (17.5, 36.5)], GREEN, outline=GREEN_D, w=1)
    d.rectangle([S(20.5), S(5.5), S(27.5), S(9)], fill=BROWN, outline=INK, width=S(1.2))
    line(d, [(24, 29.5), (24, 34.5)], CREAM, 2.6)
    line(d, [(21.5, 32), (26.5, 32)], CREAM, 2.6)
    line(d, [(19, 18), (19, 34)], (255, 255, 255, 130), 2)


def ic_pimenta(d):
    shadow(d)
    pts = [(17, 12), (27, 15), (33, 24), (32, 34), (25, 40), (16, 39), (20, 34),
           (25, 30), (24, 21), (19, 17)]
    poly(d, pts, RED)
    line(d, [(21, 19), (26, 26), (24, 33)], (255, 150, 120, 255), 2.2)
    line(d, [(17, 12), (14, 7), (18, 5.5)], GREEN_D, 3)
    poly(d, [(13, 13), (21, 10), (23, 15), (16, 17)], GREEN)


def ic_veu(d):
    shadow(d)
    for box, c in [([8, 25, 26, 40], (214, 182, 110, 255)),
                   ([16, 15, 36, 33], SAND),
                   ([24, 24, 41, 39], (240, 216, 156, 255))]:
        ell(d, box, c, outline=(140, 108, 54, 255), w=1.4)
    d.arc([S(18), S(18), S(34), S(32)], start=200, end=520,
          fill=(140, 108, 54, 255), width=S(1.8))
    for x, y in ((15, 18), (36, 14), (30, 34)):
        poly(d, star_pts(x, y, 2.8, 1.2, n=4), CREAM, outline=SAND, w=0.6)


def ic_moeda(d):
    shadow(d)
    coin(d, 18, 30, 9.5)
    coin(d, 30, 21, 11)


def ic_poeira(d):
    shadow(d)
    poly(d, [(14, 20), (34, 20), (37, 39), (11, 39)], (150, 104, 58, 255))
    line(d, [(14, 20), (24, 12), (34, 20)], SAND, 3)
    ell(d, [20, 8, 28, 15], GOLD, outline=GOLD_D, w=1.2)
    poly(d, star_pts(24, 30, 6, 2.5, n=4), GOLD, outline=GOLD_D, w=0.8)


def ic_coracao(d):
    shadow(d)
    heart(d, 24, 25, 1.15)


def ic_escudo(d):
    shadow(d)
    shield_shape(d, 24, 24, 1.05, (31, 111, 102, 255))
    poly(d, star_pts(24, 23, 6, 2.5), GOLD, outline=GOLD_D, w=0.8)


def ic_facao(d):
    shadow(d)
    poly(d, [(13, 35), (30, 10), (39, 7), (37, 16), (20, 38)], STEEL)
    line(d, [(17, 33), (33, 13)], CREAM, 1.8)
    poly(d, [(9, 30), (16, 37), (12, 42), (6, 35)], BROWN)
    line(d, [(13, 33), (18, 38)], GOLD_D, 2.4)


def ic_laco(d):
    shadow(d)
    d.ellipse([S(10), S(7), S(34), S(29)], outline=SAND, width=S(3.4))
    d.ellipse([S(10), S(7), S(34), S(29)], outline=(140, 108, 54, 255), width=S(1))
    line(d, [(29, 25), (36, 33), (34, 41)], SAND, 3)
    ell(d, [26, 23, 33, 30], BROWN, w=1.2)


def ic_estilingue(d):
    shadow(d)
    line(d, [(24, 41), (24, 26)], BROWN, 4.4)
    line(d, [(24, 28), (13, 12)], BROWN, 4)
    line(d, [(24, 28), (35, 12)], BROWN, 4)
    line(d, [(13, 12), (24, 19), (35, 12)], RED, 1.8)
    ell(d, [20.5, 15.5, 27.5, 22.5], STEEL_D, w=1.2)
    ell(d, [34, 6, 40, 12], STEEL, w=1.1)


def ic_enxada(d):
    shadow(d)
    line(d, [(13, 41), (32, 13)], BROWN, 4.2)
    poly(d, [(24, 7), (41, 7), (41, 17), (30, 17), (27, 12)], STEEL)
    line(d, [(28, 10), (39, 10)], CREAM, 1.6)


def ic_laser(d):
    shadow(d)
    poly(d, [(9, 32), (24, 20), (31, 27), (18, 39)], STEEL_D)
    d.rectangle([S(11), S(33), S(17), S(41)], fill=BROWN, outline=INK, width=S(1.2))
    line(d, [(29, 24), (41, 12)], (125, 216, 255, 255), 4.6)
    line(d, [(29, 24), (41, 12)], CREAM, 1.8)
    poly(d, star_pts(41, 11, 5, 2, n=4), (125, 216, 255, 255), outline=CREAM, w=0.7)
    ell(d, [24, 19, 31, 26], (125, 216, 255, 255), w=1.2)


def ic_choque(d):
    shadow(d)
    bolt(d, 24, 24, 1.1)
    for x, y in ((11, 13), (37, 15), (13, 35), (36, 34)):
        poly(d, star_pts(x, y, 3, 1.2, n=4), (125, 216, 255, 255), outline=TEAL, w=0.6)


def ic_granada(d):
    shadow(d)
    ell(d, [14, 18, 34, 40], (74, 96, 52, 255))
    for x in (19, 24, 29):
        line(d, [(x, 20), (x, 38)], (46, 64, 34, 255), 1.6)
    line(d, [(15, 28), (33, 28)], (46, 64, 34, 255), 1.6)
    d.rectangle([S(20), S(12), S(28), S(18)], fill=STEEL_D, outline=INK, width=S(1.3))
    d.ellipse([S(27), S(6), S(36), S(15)], outline=STEEL, width=S(2.2))
    line(d, [(28, 13), (24, 12)], STEEL, 2)


def ic_explosao(d):
    shadow(d)
    poly(d, star_pts(24, 24, 16, 8.5, n=9), ORANGE, outline=RED_D, w=1.6)
    poly(d, star_pts(24, 24, 10.5, 5.4, n=9), GOLD, outline=ORANGE, w=1.1)
    ell(d, [19.5, 19.5, 28.5, 28.5], CREAM, outline=GOLD_D, w=1)


def ic_vento(d):
    shadow(d)
    for y, x2, c in ((15, 34, TEAL), (24, 39, CREAM), (33, 30, TEAL)):
        line(d, [(9, y), (x2, y)], c, 3.2)
        d.arc([S(x2 - 4), S(y - 7), S(x2 + 7), S(y + 4)], start=270, end=90,
              fill=c, width=S(3))
    poly(d, [(11, 38), (17, 31), (19, 38)], GREEN)


def ic_fogo(d):
    shadow(d)
    flame(d, 24, 25, 1.12)


def ic_ferro(d):
    shadow(d)
    shield_shape(d, 24, 24, 1.05, STEEL_D, trim=STEEL)
    line(d, [(24, 12), (24, 36)], STEEL, 3)
    for x, y in ((16, 16), (32, 16), (16, 30), (32, 30)):
        ell(d, [x - 1.8, y - 1.8, x + 1.8, y + 1.8], GOLD, outline=GOLD_D, w=0.7)


def ic_poeira_fam(d):
    shadow(d)
    for i, (w_, y) in enumerate(((30, 13), (24, 21), (17, 29), (10, 36))):
        ell(d, [24 - w_ / 2, y - 4.4, 24 + w_ / 2, y + 4.4],
            SAND if i % 2 == 0 else (214, 182, 110, 255),
            outline=(140, 108, 54, 255), w=1.3)


def ic_benzimento(d):
    shadow(d)
    line(d, [(24, 41), (24, 24)], GREEN_D, 3.4)
    poly(d, [(24, 26), (11, 24), (10, 11), (22, 13), (24, 20)], GREEN)
    poly(d, [(24, 22), (31, 10), (39, 9), (37, 20), (28, 25)], (84, 190, 96, 255))
    line(d, [(13, 14), (22, 23)], GREEN_D, 1.4)
    poly(d, star_pts(35, 32, 4, 1.6, n=4), GOLD, outline=GOLD_D, w=0.6)


def ic_maldicao(d):
    shadow(d)
    skull(d, 24, 24, 1.05)
    ell(d, [17.8, 20.4, 21.4, 24], PURPLE, outline=PURPLE, w=0.5)
    ell(d, [26.6, 20.4, 30.2, 24], PURPLE, outline=PURPLE, w=0.5)


def ic_fusao(d):
    shadow(d)
    d.ellipse([S(8), S(13), S(30), S(35)], outline=TEAL, width=S(3.6))
    d.ellipse([S(18), S(13), S(40), S(35)], outline=GOLD, width=S(3.6))
    poly(d, star_pts(24, 24, 5.4, 2.2, n=4), CREAM, outline=GOLD_D, w=0.7)


def ic_evolucao(d):
    shadow(d)
    poly(d, [(24, 7), (35, 20), (28.5, 20), (28.5, 33), (19.5, 33), (19.5, 20), (13, 20)],
         TEAL)
    d.rectangle([S(11), S(37), S(37), S(41)], fill=GOLD, outline=GOLD_D, width=S(1.2))


def ic_grito(d):
    shadow(d)
    poly(d, [(9, 20), (15, 20), (27, 10), (27, 38), (15, 28), (9, 28)], GOLD)
    d.rectangle([S(13), S(28), S(18), S(39)], fill=BROWN, outline=INK, width=S(1.2))
    for r in (6, 10.5):
        d.arc([S(27 - r), S(24 - r), S(27 + r), S(24 + r)], start=-55, end=55,
              fill=CREAM, width=S(2.4))


def ic_redemoinho(d):
    shadow(d)
    for i, (w_, y) in enumerate(((32, 12), (25, 20), (17, 28), (10, 35))):
        ell(d, [24 - w_ / 2, y - 4.6, 24 + w_ / 2, y + 4.6],
            TEAL if i % 2 == 0 else (160, 232, 222, 255),
            outline=(31, 111, 102, 255), w=1.3)
    poly(d, [(13, 16), (9, 11), (16, 11)], GREEN)


def ic_cura_hab(d):
    shadow(d)
    d.ellipse([S(9), S(9), S(39), S(39)], outline=GREEN, width=S(2.6))
    line(d, [(24, 15), (24, 33)], GREEN, 5)
    line(d, [(15, 24), (33, 24)], GREEN, 5)
    poly(d, star_pts(36, 11, 3.6, 1.5, n=4), GOLD, outline=GOLD_D, w=0.6)


def ic_mapa(d):
    shadow(d)
    poly(d, [(9, 11), (18, 8), (30, 11), (39, 8), (39, 37), (30, 40), (18, 37), (9, 40)],
         (240, 222, 178, 255))
    line(d, [(18, 8), (18, 37)], (190, 160, 105, 255), 1.4)
    line(d, [(30, 11), (30, 40)], (190, 160, 105, 255), 1.4)
    line(d, [(13, 33), (20, 25), (27, 28), (34, 17)], RED, 2)
    ell(d, [11.5, 31.5, 16.5, 36.5], TEAL, w=1)
    line(d, [(32, 14), (37, 19)], RED_D, 2.2)
    line(d, [(37, 14), (32, 19)], RED_D, 2.2)


def ic_descanso(d):
    shadow(d)
    pts = []
    for i in range(41):
        a = math.radians(-115 + i * 230 / 40)
        pts.append((23 + 14.5 * math.cos(a), 21 + 14.5 * math.sin(a)))
    for i in range(41):
        a = math.radians(115 - i * 230 / 40)
        pts.append((29.5 + 11.5 * math.cos(a), 21 + 11.5 * math.sin(a)))
    poly(d, pts, GOLD)
    poly(d, star_pts(34, 12, 4.4, 1.8, n=4), CREAM, outline=GOLD_D, w=0.6)
    line(d, [(13, 39), (35, 39)], BROWN, 3.4)
    flame(d, 24, 33, 0.42)


def ic_comerciante(d):
    shadow(d)
    poly(d, [(9, 20), (39, 20), (36, 11), (12, 11)], RED)
    for x in (16, 24, 32):
        line(d, [(x - 2, 11.5), (x - 1, 19.5)], CREAM, 3)
    d.rectangle([S(12), S(20), S(36), S(39)], fill=WOOD, outline=INK, width=S(1.5))
    line(d, [(12, 27), (36, 27)], WOOD_D, 1.6)
    coin(d, 19, 33, 4.6)
    coin(d, 29, 33, 4.6)


def ic_bau(d):
    shadow(d)
    d.pieslice([S(10), S(8), S(38), S(30)], start=180, end=360,
               fill=WOOD_L, outline=INK, width=S(1.6))
    d.rectangle([S(10), S(21), S(38), S(39)], fill=WOOD, outline=INK, width=S(1.6))
    d.rectangle([S(10), S(21), S(38), S(25.5)], fill=GOLD_D, outline=INK, width=S(1.1))
    d.rectangle([S(21), S(22), S(27), S(31)], fill=GOLD, outline=GOLD_D, width=S(1.2))
    ell(d, [22.6, 24.6, 25.4, 27.4], INK, outline=INK, w=0.5)
    for x in (14, 34):
        d.rectangle([S(x - 1.6), S(21), S(x + 1.6), S(39)], fill=GOLD_D, outline=INK, width=S(0.9))


def ic_conquista(d):
    shadow(d)
    poly(d, [(16, 9), (32, 9), (32, 18), (28, 25), (20, 25), (16, 18)], GOLD)
    d.arc([S(9), S(10), S(19), S(21)], start=90, end=270, fill=GOLD_D, width=S(2.6))
    d.arc([S(29), S(10), S(39), S(21)], start=270, end=90, fill=GOLD_D, width=S(2.6))
    d.rectangle([S(22), S(25), S(26), S(32)], fill=GOLD_D, outline=INK, width=S(1))
    d.rectangle([S(16), S(32), S(32), S(37)], fill=BROWN, outline=INK, width=S(1.3))
    poly(d, star_pts(24, 16, 4.6, 1.9), CREAM, outline=GOLD_D, w=0.6)


def ic_config(d):
    shadow(d)
    for i in range(8):
        a = math.radians(i * 45)
        x, y = 24 + 12.5 * math.cos(a), 24 + 12.5 * math.sin(a)
        ell(d, [x - 4, y - 4, x + 4, y + 4], STEEL_D, w=1.1)
    ell(d, [13, 13, 35, 35], STEEL)
    ell(d, [19.5, 19.5, 28.5, 28.5], WOOD_D, outline=STEEL_D, w=1.4)


def ic_som(d):
    shadow(d)
    poly(d, [(10, 20), (16, 20), (27, 11), (27, 37), (16, 28), (10, 28)], CREAM)
    for r in (6.5, 11):
        d.arc([S(27 - r), S(24 - r), S(27 + r), S(24 + r)], start=-55, end=55,
              fill=GOLD, width=S(2.6))


def ic_som_off(d):
    shadow(d)
    poly(d, [(10, 20), (16, 20), (27, 11), (27, 37), (16, 28), (10, 28)], STEEL_D)
    line(d, [(31, 18), (39, 30)], RED, 3.2)
    line(d, [(39, 18), (31, 30)], RED, 3.2)


def ic_pausa(d):
    shadow(d)
    d.rounded_rectangle([S(14), S(11), S(21.5), S(37)], S(2), fill=CREAM, outline=INK, width=S(1.5))
    d.rounded_rectangle([S(26.5), S(11), S(34), S(37)], S(2), fill=CREAM, outline=INK, width=S(1.5))


def ic_voltar(d):
    shadow(d)
    poly(d, [(13, 24), (26, 12), (26, 19), (38, 19), (38, 29), (26, 29), (26, 36)], GOLD)


def ic_play(d):
    shadow(d)
    poly(d, [(16, 10), (37, 24), (16, 38)], GREEN)
    line(d, [(19, 15), (31, 24)], (190, 245, 190, 255), 2.2)


def ic_cadeado(d):
    shadow(d)
    d.arc([S(16), S(8), S(32), S(26)], start=180, end=360, fill=STEEL, width=S(4))
    d.rounded_rectangle([S(12), S(20), S(36), S(40)], S(3), fill=GOLD,
                        outline=GOLD_D, width=S(1.6))
    ell(d, [21.4, 25.4, 26.6, 30.6], INK, outline=INK, w=0.5)
    line(d, [(24, 29), (24, 35)], INK, 2.6)


def ic_combate(d):
    shadow(d)
    poly(d, [(12, 36), (31, 11), (37, 8), (35, 15), (17, 38)], STEEL)
    poly(d, [(36, 36), (17, 11), (11, 8), (13, 15), (31, 38)], (160, 175, 188, 255))
    line(d, [(10, 31), (16, 37)], GOLD_D, 2.6)
    line(d, [(38, 31), (32, 37)], GOLD_D, 2.6)
    poly(d, star_pts(24, 24, 4.4, 1.8, n=4), GOLD, outline=GOLD_D, w=0.6)


def ic_cacar(d):
    shadow(d)
    for r, c in ((14, RED), (10, CREAM), (6, RED)):
        ell(d, [24 - r, 24 - r, 24 + r, 24 + r], c, w=1.3)
    ell(d, [22.2, 22.2, 25.8, 25.8], GOLD, outline=GOLD_D, w=0.8)
    line(d, [(33, 15), (40, 8)], BROWN, 2.4)
    poly(d, [(40, 8), (34, 8.5), (39.5, 14)], TEAL)


def ic_coletar(d):
    shadow(d)
    poly(d, [(11, 18), (24, 12), (37, 18), (37, 37), (11, 37)], (196, 146, 84, 255))
    poly(d, [(11, 18), (24, 24), (37, 18), (24, 12)], (222, 178, 112, 255))
    line(d, [(24, 24), (24, 37)], WOOD_D, 1.8)
    poly(d, star_pts(24, 30, 4.2, 1.7, n=4), GOLD, outline=GOLD_D, w=0.6)


def ic_escoltar(d):
    shadow(d)
    ell(d, [13, 15, 35, 37], (150, 100, 62, 255))
    poly(d, [(13, 18), (7, 11), (15, 12)], CREAM)
    poly(d, [(35, 18), (41, 11), (33, 12)], CREAM)
    ell(d, [17, 28, 31, 38], (196, 146, 104, 255), w=1.3)
    ell(d, [19.6, 31.6, 22.4, 34.4], INK, outline=INK, w=0.5)
    ell(d, [25.6, 31.6, 28.4, 34.4], INK, outline=INK, w=0.5)
    ell(d, [17.6, 20.6, 21.4, 24.4], INK, outline=INK, w=0.5)
    ell(d, [26.6, 20.6, 30.4, 24.4], INK, outline=INK, w=0.5)
    d.arc([S(20), S(6), S(28), S(14)], start=180, end=360, fill=GOLD, width=S(2.2))


def ic_elite(d):
    shadow(d)
    poly(d, star_pts(24, 24, 15, 6.4), GOLD)
    poly(d, star_pts(24, 24, 9.5, 4), (255, 224, 138, 255), outline=GOLD_D, w=0.8)
    ell(d, [21.8, 21.8, 26.2, 26.2], RED, w=1)


def ic_evento(d):
    shadow(d)
    d.arc([S(16), S(10), S(33), S(27)], start=180, end=380, fill=GOLD, width=S(5))
    line(d, [(24.5, 26), (24.5, 31)], GOLD, 5)
    ell(d, [21.6, 35, 27.4, 40.8], GOLD, outline=GOLD_D, w=1.1)


def ic_miniboss(d):
    shadow(d)
    ell(d, [19, 8, 29, 18], STEEL)
    poly(d, [(17, 20), (31, 20), (34, 34), (14, 34)], (150, 130, 170, 255))
    d.rectangle([S(13), S(34), S(35), S(39)], fill=BROWN, outline=INK, width=S(1.3))
    ell(d, [21.8, 11.8, 26.2, 16.2], RED, w=0.9)


def ic_boss(d):
    shadow(d)
    crown(d, 24, 24, 1.12)
    skull(d, 24, 31, 0.42)


def ic_chave(d):
    shadow(d)
    d.ellipse([S(9), S(15), S(25), S(31)], outline=GOLD, width=S(4))
    line(d, [(23, 27), (38, 40)], GOLD, 4)
    line(d, [(33, 35), (38, 31)], GOLD, 3.4)
    line(d, [(37, 39), (41, 35)], GOLD, 3.4)


def ic_portal(d):
    shadow(d)
    for r, c in ((15, PURPLE), (11, (125, 216, 255, 255)), (7, CREAM)):
        d.ellipse([S(24 - r * 0.72), S(24 - r), S(24 + r * 0.72), S(24 + r)],
                  outline=c, width=S(2.8))
    poly(d, star_pts(24, 24, 4.6, 1.9, n=4), PURPLE, outline=CREAM, w=0.6)


def ic_check(d):
    shadow(d)
    ell(d, [10, 10, 38, 38], GREEN_D, outline=GREEN, w=1.8)
    line(d, [(16, 25), (22, 31), (33, 17)], CREAM, 4.4)


def ic_estrela(d):
    shadow(d)
    poly(d, star_pts(24, 24, 15, 6.4), GOLD)
    ell(d, [17, 15, 22, 20], (255, 255, 255, 150), outline=(255, 255, 255, 0), w=0.5)


ICONS = [
    ("bomba", (64, 34, 26, 255), ic_bomba),
    ("garrafa", (26, 62, 40, 255), ic_garrafa),
    ("pimenta", (84, 30, 22, 255), ic_pimenta),
    ("veu", (96, 74, 40, 255), ic_veu),
    ("moeda", (92, 64, 20, 255), ic_moeda),
    ("poeira", (96, 70, 34, 255), ic_poeira),
    ("coracao", (84, 28, 30, 255), ic_coracao),
    ("escudo", (22, 66, 62, 255), ic_escudo),
    ("facao", (58, 62, 68, 255), ic_facao),
    ("laco", (96, 70, 40, 255), ic_laco),
    ("estilingue", (70, 50, 30, 255), ic_estilingue),
    ("enxada", (64, 52, 34, 255), ic_enxada),
    ("laser", (24, 52, 84, 255), ic_laser),
    ("choque", (28, 44, 92, 255), ic_choque),
    ("granada", (44, 64, 34, 255), ic_granada),
    ("explosao", (92, 40, 20, 255), ic_explosao),
    ("vento", (24, 70, 66, 255), ic_vento),
    ("fogo", (92, 44, 20, 255), ic_fogo),
    ("ferro", (54, 62, 70, 255), ic_ferro),
    ("poeira_fam", (96, 74, 40, 255), ic_poeira_fam),
    ("benzimento", (30, 74, 40, 255), ic_benzimento),
    ("maldicao", (58, 34, 80, 255), ic_maldicao),
    ("fusao", (40, 54, 74, 255), ic_fusao),
    ("evolucao", (24, 70, 66, 255), ic_evolucao),
    ("grito", (84, 52, 66, 255), ic_grito),
    ("redemoinho", (24, 70, 66, 255), ic_redemoinho),
    ("cura_hab", (30, 74, 40, 255), ic_cura_hab),
    ("mapa", (110, 84, 44, 255), ic_mapa),
    ("descanso", (34, 38, 84, 255), ic_descanso),
    ("comerciante", (96, 62, 30, 255), ic_comerciante),
    ("bau", (84, 54, 28, 255), ic_bau),
    ("conquista", (96, 70, 24, 255), ic_conquista),
    ("config", (54, 58, 66, 255), ic_config),
    ("som", (40, 54, 84, 255), ic_som),
    ("som_off", (62, 44, 40, 255), ic_som_off),
    ("pausa", (58, 44, 30, 255), ic_pausa),
    ("voltar", (70, 50, 28, 255), ic_voltar),
    ("play", (30, 74, 44, 255), ic_play),
    ("cadeado", (84, 64, 26, 255), ic_cadeado),
    ("combate", (84, 34, 30, 255), ic_combate),
    ("cacar", (84, 40, 30, 255), ic_cacar),
    ("coletar", (96, 70, 40, 255), ic_coletar),
    ("escoltar", (84, 58, 34, 255), ic_escoltar),
    ("elite", (96, 70, 24, 255), ic_elite),
    ("evento", (70, 44, 84, 255), ic_evento),
    ("miniboss", (62, 44, 70, 255), ic_miniboss),
    ("boss", (92, 30, 26, 255), ic_boss),
    ("chave", (96, 74, 30, 255), ic_chave),
    ("portal", (48, 34, 92, 255), ic_portal),
    ("check", (30, 74, 44, 255), ic_check),
    ("estrela", (96, 70, 24, 255), ic_estrela),
]


def build_atlas():
    rows = math.ceil(len(ICONS) / COLS)
    atlas = Image.new("RGBA", (COLS * CELL, rows * CELL), (0, 0, 0, 0))
    for i, (name, tint, fn) in enumerate(ICONS):
        big = Image.new("RGBA", (S(48), S(48)), (0, 0, 0, 0))
        d = ImageDraw.Draw(big, "RGBA")
        frame(d, tint)
        fn(d)
        cell = big.resize((CELL, CELL), Image.LANCZOS)
        atlas.alpha_composite(cell, ((i % COLS) * CELL, (i // COLS) * CELL))
    return atlas


# ------------------------------------------------------------------ auras
# Texturas próprias p/ blend aditivo no Canvas: círculo mágico (verde =
# benzimento/escudo, roxo = maldição/suprema), chama (buff da pimenta),
# raio (choque) e poeira (véu). Desenhadas por código, sem asset externo.
AURA = 128


def _glow_line(d, pts, color, widths=(9, 5, 2.4)):
    for w, a in zip(widths, (46, 96, 220)):
        d.line(pts, fill=color[:3] + (a,), width=int(w), joint="curve")


def aura_circle(color, rune_color):
    img = Image.new("RGBA", (AURA, AURA), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    cx = cy = AURA / 2
    for r, w in ((56, 3.2), (47, 1.8), (34, 2.4)):
        for ww, a in ((w * 3.2, 40), (w * 1.8, 95), (w, 225)):
            d.ellipse([cx - r, cy - r, cx + r, cy + r],
                      outline=color[:3] + (a,), width=max(1, int(ww)))
    for i in range(12):  # runas: tracinhos radiais entre os anéis
        a = i * math.pi / 6
        p1 = (cx + 49.5 * math.cos(a), cy + 49.5 * math.sin(a))
        p2 = (cx + 54 * math.cos(a + 0.16), cy + 54 * math.sin(a + 0.16))
        _glow_line(d, [p1, p2], rune_color, (6, 3.4, 1.7))
    for i in range(5):  # pentagrama interno
        a1 = -math.pi / 2 + i * 4 * math.pi / 5
        a2 = -math.pi / 2 + (i + 1) * 4 * math.pi / 5
        _glow_line(d, [(cx + 33 * math.cos(a1), cy + 33 * math.sin(a1)),
                       (cx + 33 * math.cos(a2), cy + 33 * math.sin(a2))],
                   color, (5, 3, 1.5))
    return img


def aura_flame():
    img = Image.new("RGBA", (AURA, AURA), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    cx = cy = AURA / 2
    for i in range(14):
        a = i * 2 * math.pi / 14
        bx, by = cx + 44 * math.cos(a), cy + 44 * math.sin(a)
        tx, ty = cx + 62 * math.cos(a + 0.34), cy + 62 * math.sin(a + 0.34)
        mx, my = cx + 50 * math.cos(a + 0.1), cy + 50 * math.sin(a + 0.1)
        for w, col in ((13, (255, 110, 30, 52)), (8, (255, 150, 50, 110)),
                       (4, (255, 205, 100, 200))):
            d.line([(bx, by), (mx, my), (tx, ty)], fill=col, width=w, joint="curve")
    for r, a in ((46, 60), (42, 130)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r],
                  outline=(255, 150, 50, a), width=5)
    return img


def aura_bolt():
    img = Image.new("RGBA", (AURA, AURA), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    cx = cy = AURA / 2
    for r, a, w in ((52, 55, 8), (52, 150, 3.4), (40, 90, 2.4)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r],
                  outline=(125, 216, 255, a), width=int(w))
    for i in range(8):
        a = i * math.pi / 4
        pts = []
        for j, r in enumerate((34, 44, 40, 54)):
            aa = a + (0.14 if j % 2 else -0.1)
            pts.append((cx + r * math.cos(aa), cy + r * math.sin(aa)))
        _glow_line(d, pts, (170, 235, 255, 255), (7, 4, 2))
    return img


def aura_dust():
    img = Image.new("RGBA", (AURA, AURA), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, "RGBA")
    cx = cy = AURA / 2
    for k in range(3):
        pts = []
        for i in range(60):
            t = i / 59
            a = k * 2.1 + t * 4.4
            r = 12 + t * 44
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a) * 0.92))
        for w, a in ((11, 34), (6.5, 72), (3.2, 140)):
            d.line(pts, fill=(232, 200, 122, a), width=int(w), joint="curve")
    return img


AURA_ORDER = ["circulo_verde", "circulo_roxo", "chama", "raio", "poeira"]


def build_auras():
    tiles = [
        aura_circle((125, 216, 125, 255), (255, 209, 102, 255)),
        aura_circle((190, 130, 255, 255), (255, 150, 220, 255)),
        aura_flame(),
        aura_bolt(),
        aura_dust(),
    ]
    atlas = Image.new("RGBA", (AURA * len(tiles), AURA), (0, 0, 0, 0))
    for i, t in enumerate(tiles):
        atlas.alpha_composite(t, (i * AURA, 0))
    return atlas


def png_b64(img, colors=200):
    q = img.quantize(colors=colors, method=Image.FASTOCTREE)
    buf = io.BytesIO()
    q.save(buf, "PNG", optimize=True)
    return base64.b64encode(buf.getvalue()).decode(), len(buf.getvalue())


def main():
    atlas = build_atlas()
    auras = build_auras()
    names = [n for n, _, _ in ICONS]
    b64, size = png_b64(atlas)
    ab64, asize = png_b64(auras, colors=160)
    print(f"ícones: {len(names)}  atlas {atlas.size}  png {size} bytes  b64 {len(b64)} chars")
    print(f"auras:  {AURA_ORDER}  atlas {auras.size}  png {asize} bytes  b64 {len(ab64)} chars")
    preview = atlas.resize((atlas.width * 3, atlas.height * 3), Image.NEAREST)
    bg = Image.new("RGBA", preview.size, (24, 16, 10, 255))
    bg.alpha_composite(preview)
    bg.save("/tmp/icones_ui_preview.png")
    ap = auras.resize((auras.width * 2, auras.height * 2), Image.NEAREST)
    bg2 = Image.new("RGBA", ap.size, (10, 8, 14, 255))
    bg2.alpha_composite(ap)
    bg2.save("/tmp/auras_ui_preview.png")
    print("previews: /tmp/icones_ui_preview.png /tmp/auras_ui_preview.png")
    if "--inject" in sys.argv:
        path = sys.argv[sys.argv.index("--inject") + 1]
        src = open(path, encoding="utf-8").read()
        block = (
            "/* == ICONES-UI: gerado por tools/gen_icones_ui.py — não editar à mão == */\n"
            f"var UI_ICON_ORDER = {json.dumps(names)};\n"
            f"var UI_AURA_ORDER = {json.dumps(AURA_ORDER)};\n"
            f'var UI_ATLAS_B64 = "{b64}";\n'
            f'var UI_AURA_B64 = "{ab64}";\n'
            "/* == /ICONES-UI == */"
        )
        start = src.index("/* == ICONES-UI")
        end = src.index("/* == /ICONES-UI == */") + len("/* == /ICONES-UI == */")
        open(path, "w", encoding="utf-8").write(src[:start] + block + src[end:])
        print(f"injetado em {path}")


if __name__ == "__main__":
    main()
