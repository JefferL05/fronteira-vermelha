"use strict";
/* ================= Exploração livre — os 15 mapas =================
   Modo ao lado da run de nós: cada mapa da campanha desbloqueado vira um
   mundo amplo (~4800×3600 ou 3600×4800 conforme a orientação do bioma),
   com 5–6 regiões nomeadas, registros dormentes, chão em chunks LRU,
   mapa com névoa e save aditivo por mapa (SAVE.explore[idx]).
   A run de nós continua sendo a progressão oficial: derrotar o chefe
   aqui NÃO desbloqueia o próximo mapa (declarado na tela).
   Motor único orientado a dados: EXPLORE_MAP_CONTENT traz o conteúdo de
   cada mapa (regiões, lore, limites, nomes) e o molde geométrico
   canônico validado no piloto do Mapa 1 é transformado por mapa
   (rotação/espelho + variação de regiões, props, perigos do bioma e
   composição de patrulhas), sem 14 cópias de código. O Mapa 1 mantém
   exatamente o layout, os ids de save e os textos do piloto aprovado. */
var exploreActive = false;
var exploreMapOpen = false;
var EXPLORE_W = 4800, EXPLORE_H = 3600;
var EXPLORE_REGIONS = [];
var EXPLORE_CHESTS = [];
var EXPLORE_RESTS = [];
var EXPLORE_LORE = [];
var EXPLORE = null; /* estado da sessão de exploração */
var exploreChunks = {}; /* cache LRU de chão: chave -> {canvas, used} */
var exploreChunkOrder = [];
var exploreSavedDecor = null;
var explorePropsCache = null;
var exploreDefCache = {};

/* ---- molde canônico (coordenadas do piloto, 4800×3600) ----
   papéis: home (arena original) · side (emboscada + segredo) ·
   mini (opcional, mini-chefe + baú raro) · elite (2 elites + atalho) ·
   boss (chefe territorial) · extra (desdobramento opcional) */
var EXPLORE_CANON_W = 4800, EXPLORE_CANON_H = 3600;
var EXPLORE_ROLE_RECT = {
  home: [1500, 1750, 1850, 1850], side: [0, 1450, 1780, 1900],
  mini: [0, 0, 1780, 1780], elite: [3020, 600, 1780, 1900],
  boss: [1350, 0, 2100, 1200]
};
var EXPLORE_ROLE_LABEL = {
  home: [2400, 2620], side: [820, 2620], mini: [820, 760],
  elite: [3900, 1620], boss: [2400, 560]
};
var EXPLORE_CHEST_CANON = [
  { id: "bau_base", x: 2850, y: 2980, kind: "coins", coins: 40, item: "bomba" },
  { id: "bau_hangar", x: 680, y: 2310, kind: "relic", item: "garrafa" },
  { id: "bau_secreto", x: 445, y: 1395, kind: "coinsDust", coins: 60, dust: 2, item: "bomba" },
  { id: "bau_arsenal", x: 820, y: 470, kind: "relicDust", dust: 3, item: "pimenta" },
  { id: "bau_campo", x: 4080, y: 1500, kind: "coinsHealDust", coins: 80, heal: 40, dust: 2, item: "veu" },
  { id: "bau_patio", x: 2400, y: 300, kind: "coinsDust", coins: 70, dust: 2, item: "garrafa" },
  { id: "bau_vala", x: 4320, y: 2720, kind: "coinsHeal", coins: 45, heal: 35, item: "pimenta" },
  { id: "bau_oeste", x: 330, y: 3260, kind: "coinsDust", coins: 35, dust: 1, item: "bomba" }
];
var EXPLORE_REST_CANON = [
  { id: "descanso_base", x: 2400, y: 3140 },
  { id: "descanso_arsenal", x: 1230, y: 1560 },
  { id: "descanso_campo", x: 3380, y: 2280 },
  { id: "descanso_patio", x: 2400, y: 1300 }
];
var EXPLORE_LORE_CANON = [
  { id: "lore_estrada", x: 2260, y: 3060 },
  { id: "lore_hangar", x: 1040, y: 2560 },
  { id: "lore_secreto", x: 545, y: 1395 },
  { id: "lore_arsenal", x: 610, y: 1060 },
  { id: "lore_campo", x: 3620, y: 2080 },
  { id: "lore_patio", x: 1980, y: 880 }
];
/* registros dormentes canônicos: [papel, x, y, modo, extra]
   papel: e0..e4 (5 comuns, com rotação por mapa), x0/x1 (elites),
   m0 (mini-chefe), boss (chefe), rare (elite reforçado noturno) */
/* respiro na exploração: regiões cheias vizinhas não acordam/agarram
   todas ao mesmo tempo — teto de acordados e de aggro simultâneo
   (chefe/mini-chefe/elite/rara e dano do jogador sempre agarram). */
var EXPLORE_GEN_RULES = { maxAwake: 16, maxAggro: 10, wakeRadius: 900 };
var EXPLORE_RECORD_CANON = [
  ["e0", 2130, 2220, "patrol", { route: [[2130, 2220], [2670, 2220], [2670, 2680], [2130, 2680]] }],
  ["e2", 2190, 2300, "patrol", { route: [[2190, 2300], [2610, 2300], [2610, 2620], [2190, 2620]], phase: 0.25 }],
  ["e0", 2670, 2680, "patrol", { route: [[2670, 2680], [2130, 2680], [2130, 2220], [2670, 2220]], phase: 0.5 }],
  ["e3", 2400, 2280, "territory", {}],
  ["e1", 2680, 2620, "territory", {}],
  ["e4", 2130, 2660, "ambush", {}],
  ["e2", 2880, 2320, "territory", {}],
  ["e0", 1920, 2620, "territory", {}],
  ["e2", 2400, 2920, "night", {}],
  ["e0", 2050, 2950, "night", {}],
  ["e4", 600, 2240, "ambush", {}],
  ["e2", 760, 2240, "ambush", {}],
  ["e2", 680, 2380, "ambush", {}],
  ["e0", 1180, 2220, "territory", {}],
  ["e3", 1390, 2620, "territory", {}],
  ["e1", 680, 2960, "territory", {}],
  ["e0", 520, 3060, "territory", {}],
  ["e2", 840, 3060, "territory", {}],
  ["e2", 320, 2620, "solitary", { route: [[320, 2620], [320, 1980], [900, 1980], [900, 2620]] }],
  ["e4", 1080, 3020, "ambush", {}],
  ["e3", 470, 1760, "territory", {}],
  ["e0", 900, 1760, "territory", {}],
  ["e2", 620, 2620, "night", {}],
  ["m0", 820, 820, "miniboss", {}],
  ["e3", 650, 700, "territory", {}],
  ["e0", 990, 700, "territory", {}],
  ["e1", 820, 560, "territory", {}],
  ["e4", 560, 980, "ambush", {}],
  ["e2", 1230, 1330, "territory", {}],
  ["e0", 1080, 1180, "territory", {}],
  ["e1", 520, 420, "territory", {}],
  ["x0", 3920, 1420, "elite", {}],
  ["x1", 3920, 1600, "elite", {}],
  ["e4", 3680, 1320, "ambush", {}],
  ["e4", 4180, 1680, "ambush", {}],
  ["e0", 3600, 1560, "territory", {}],
  ["e1", 4250, 1280, "territory", {}],
  ["e2", 3800, 1900, "territory", {}],
  ["e3", 4050, 2150, "territory", {}],
  ["e0", 3520, 980, "territory", {}],
  ["e2", 4380, 2100, "solitary", { route: [[4380, 2100], [4380, 1180], [3720, 1180], [3720, 2100]] }],
  ["e2", 3900, 1750, "night", {}],
  ["boss", 2400, 620, "boss", {}],
  ["e3", 2050, 620, "territory", {}],
  ["e0", 2750, 620, "territory", {}],
  ["e1", 2400, 420, "territory", {}],
  ["e2", 2220, 820, "territory", {}],
  ["e0", 1720, 380, "territory", {}],
  ["e0", 3080, 380, "territory", {}],
  ["e2", 1500, 2560, "solitary", { route: [[1500, 2560], [1500, 2050], [1750, 2050], [1750, 2560]] }],
  ["e1", 2400, 1620, "territory", {}],
  ["e4", 3650, 2720, "ambush", {}],
  ["e0", 4050, 2920, "territory", {}],
  ["e2", 1450, 3220, "territory", {}],
  ["rare", 4280, 2380, "rare", { hpMult: 1.35 }],
  ["e1", 3350, 3220, "night", {}]
];
/* estradas canônicas [x1,y1,x2,y2,largura] */
var EXPLORE_ROAD_CANON = [
  [300, 3360, 4500, 3360, 110], [2400, 1150, 2400, 3360, 110],
  [700, 2550, 2400, 2550, 90], [2400, 2450, 4320, 2450, 90],
  [4320, 1100, 4320, 3360, 90], [1230, 1720, 2400, 1720, 80],
  [1230, 1420, 1230, 1720, 80], [3800, 980, 4320, 980, 80]
];
/* geometria canônica: [sólido?, tipo, x, y, w, h, flag]
   tipos: wall (parede do bioma), pillar, rock, water, cover (cobertura
   destrutível), boom (explosivo do bioma), crate, barrel, secret, gate */
function exploreCanonGeometry() {
  var list = [], x, y;
  function S(type, x, y, w, h, flag) { list.push([1, type, x, y, w, h, flag || ""]); }
  function D(type, x, y, w, h, flag) { list.push([0, type, x, y, w, h, flag || ""]); }
  /* limites naturais: muralha (N), encosta (O), faixa intransponível (L),
     cerca (S) — nomes e cores mudam por bioma, a colisão é a mesma */
  for (x = 44; x < EXPLORE_CANON_W - 44; x += 220) S("wall", x, 30, 224, 66);
  for (x = 300; x < EXPLORE_CANON_W - 200; x += 800) S("pillar", x, 22, 64, 84);
  for (y = 60; y < EXPLORE_CANON_H - 60; y += 240)
    S("rock", 30 + (Math.floor(y / 240) % 2) * 36, y, 120, 246);
  for (y = 44; y < EXPLORE_CANON_H - 44; y += 300)
    S("water", 4520, y, 236, 304);
  for (x = 44; x < EXPLORE_CANON_W - 44; x += 200) {
    if (x > 2180 && x < 2820) continue;
    S("wall", x, 3470, 204, 44);
  }
  S("pillar", 2240, 3440, 56, 80); S("pillar", 2700, 3440, 56, 80);
  S("wall", 2296, 3470, 408, 44);
  /* home: arena original preservada (anel de coberturas + explosivos) */
  [[-380, -300], [0, -330], [380, -300], [-430, 0], [430, 0],
   [-380, 300], [0, 330], [380, 300]].forEach(function (o) {
    D("cover", 2400 + o[0] - 45, 2450 + o[1] - 30, 90, 60);
  });
  D("crate", 2050, 2280, 44, 44); D("crate", 2710, 2280, 44, 44);
  D("crate", 2050, 2620, 44, 44); D("crate", 2710, 2620, 44, 44);
  D("boom", 1864, 2414, 72, 72); D("boom", 2864, 2414, 72, 72);
  D("barrel", 2280, 2180, 34, 34); D("barrel", 2490, 2720, 34, 34);
  S("wall", 1750, 1880, 500, 44); S("wall", 2550, 1880, 500, 44);
  S("wall", 1680, 2050, 44, 400); S("wall", 1680, 2650, 44, 400);
  S("wall", 3080, 1950, 44, 400); S("wall", 3080, 2560, 44, 690);
  S("wall", 3072, 2350, 60, 210, "gate");
  /* side: dois recintos em U, corredores e anexo secreto */
  S("wall", 420, 2050, 520, 70); S("wall", 420, 2050, 60, 430);
  S("wall", 880, 2050, 60, 430);
  D("crate", 560, 2180, 44, 44); D("boom", 800, 2180, 72, 72);
  S("wall", 420, 2780, 520, 70); S("wall", 420, 2780, 60, 380);
  S("wall", 880, 2780, 60, 380);
  D("barrel", 600, 2920, 34, 34); D("crate", 760, 2920, 44, 44);
  S("wall", 1100, 1900, 44, 500); S("wall", 1280, 2320, 44, 530);
  D("boom", 1180, 2560, 72, 72); D("crate", 1420, 2150, 44, 44);
  S("wall", 180, 1250, 580, 44);
  S("wall", 180, 1250, 44, 330); S("wall", 716, 1250, 44, 330);
  S("wall", 180, 1540, 118, 44); S("wall", 374, 1540, 386, 44);
  D("secret", 298, 1506, 76, 76, "secret");
  /* mini: entrada estreita, arena interna ampla */
  S("wall", 850, 1420, 330, 44); S("wall", 1280, 1420, 320, 44);
  S("wall", 1600, 350, 44, 450); S("wall", 1600, 920, 44, 500);
  D("boom", 520, 760, 72, 72); D("boom", 1050, 760, 72, 72);
  D("crate", 760, 980, 44, 44); D("crate", 880, 980, 44, 44);
  D("barrel", 640, 560, 34, 34); D("barrel", 970, 560, 34, 34);
  S("pillar", 380, 380, 56, 70); S("pillar", 1200, 380, 56, 70);
  /* elite: cobertura espalhada e explosivos */
  D("boom", 3560, 1240, 72, 72); D("boom", 4280, 1560, 72, 72);
  D("crate", 3820, 1180, 44, 44); D("crate", 3980, 1820, 44, 44);
  D("crate", 3460, 1760, 44, 44); D("barrel", 4120, 1240, 34, 34);
  D("barrel", 3660, 1980, 34, 34); D("cover", 4200, 1960, 110, 54);
  S("wall", 3350, 820, 300, 44); S("wall", 3950, 820, 300, 44);
  /* boss: muralha rompida, torres e explosivos */
  S("wall", 1500, 1120, 550, 48); S("wall", 2750, 1120, 550, 48);
  S("pillar", 1620, 280, 72, 96); S("pillar", 3110, 280, 72, 96);
  D("boom", 1864, 464, 72, 72); D("boom", 2864, 464, 72, 72);
  D("boom", 2364, 914, 72, 72);
  D("crate", 2050, 760, 44, 44); D("crate", 2710, 760, 44, 44);
  D("barrel", 2280, 300, 34, 34); D("barrel", 2490, 300, 34, 34);
  S("wall", 1500, 350, 44, 410);
  S("wall", 3256, 350, 44, 770);
  return list;
}
/* variações de cenário por mapa (idx % 3), em áreas abertas do molde */
var EXPLORE_DRESSING = [
  [[1, "pillar", 3350, 1050, 56, 90, ""], [1, "pillar", 4180, 1050, 56, 90, ""],
   [1, "pillar", 3600, 2250, 56, 90, ""], [1, "pillar", 4180, 2250, 56, 90, ""]],
  [[1, "wall", 1050, 2850, 300, 44, ""], [1, "pillar", 1500, 1750, 56, 90, ""],
   [1, "pillar", 1500, 3100, 56, 90, ""]],
  [[1, "wall", 1900, 3050, 260, 44, ""], [1, "wall", 2640, 3050, 260, 44, ""],
   [1, "pillar", 2400, 1750, 56, 90, ""]]
];
