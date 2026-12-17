"use strict";
/* ===== Expansão Mundial — aplicada aos 15 mapas =====
   O protótipo da Fase 3 (Mapa 1) virou o sistema de mundo aberto de
   todos os mapas: território físico maior (núcleo original intacto +
   fronteira leste/sul com regiões/POIs/patrulhas próprios), geometria
   exclusiva por mapa, subterrâneo com camada própria e identidade do
   bioma, torre de observação que revela névoa + POIs, portais de
   passagem caminhando entre mapas vizinhos desbloqueados,
   persistência fina (posição exata, destrutíveis, torre, caverna) e
   escala configurável por mapa com coordenadas.
   Save: aditivo no v1 (SAVE.explore[idx].fase3 / explore25[idx].fase3),
   ids existentes intactos, save antigo migra com padrões vazios.
   Os nomes fase3* ficam por compatibilidade com os hooks já ligados. */

/* ---- escala configurável: unidades internas x km conceitual ---- */
var EXPLORE_SCALE_DEFAULT = { unitsPerKm: 800 };
var EXPLORE_SCALE = {};
function exploreScale(idx) {
  var def = exploreMapDef(idx);
  var cfg = EXPLORE_SCALE[idx] || EXPLORE_SCALE_DEFAULT;
  var upk = cfg.unitsPerKm > 0 ? cfg.unitsPerKm : 800;
  function km(v) {
    return (v / upk).toFixed(2).replace(/0$/, "").replace(".", ",");
  }
  return { idx: idx, w: def.w, h: def.h, coreW: def.coreW, coreH: def.coreH,
    unitsPerKm: upk, kmW: def.w / upk, kmH: def.h / upk,
    label: cfg.label || (km(def.w) + " × " + km(def.h) + " km conceituais") };
}
function exploreUnitsToKm(idx, units) {
  return units / exploreScale(idx).unitsPerKm;
}
function exploreKmToUnits(idx, km) {
  return km * exploreScale(idx).unitsPerKm;
}
function exploreCoordText(idx, x, y) {
  var s = exploreScale(idx);
  return (x / s.unitsPerKm).toFixed(2).replace(".", ",") + " km E · " +
    (y / s.unitsPerKm).toFixed(2).replace(".", ",") + " km S";
}

/* ---- POIs do sistema (por mapa, via def.frontier) ---- */
var FASE3_TOWER_REVEAL_R = 1700;
function fase3Tower() {
  var t = EXPLORE.def.frontier.tower;
  return { x: t.x, y: t.y, name: "TORRE DE OBSERVAÇÃO" };
}
function fase3CaveEntry() {
  var e = EXPLORE.def.frontier.caveEntry;
  return { x: e.x, y: e.y, name: EXPLORE.def.frontier.caveName };
}
/* geometria exclusiva original do Mapa 1 (preservada) */
var FASE3_SURFACE_GEO = [
  [1, "wall", 1480, 2880, 360, 36], [1, "wall", 1480, 2880, 36, 300],
  [1, "wall", 1804, 3020, 36, 300],
  [0, "cover", 1620, 3020, 90, 54], [0, "crate", 1560, 3120, 44, 44],
  [0, "barrel", 1720, 2940, 34, 34],
  [0, "cover", 3450, 2850, 110, 54], [0, "cover", 3650, 2850, 110, 54],
  [0, "cover", 3450, 3250, 110, 54], [0, "cover", 3980, 3250, 110, 54],
  [0, "boom", 4200, 3050, 72, 72], [0, "crate", 4050, 3120, 44, 44],
  [1, "struct", 3735, 3035, 90, 90],
  [1, "rock", 1210, 3110, 70, 110], [1, "rock", 1360, 3110, 70, 110],
  [1, "rock", 1250, 3070, 140, 44],
  [1, "pillar", 1900, 1280, 56, 90], [1, "pillar", 2840, 1280, 56, 90],
  [0, "cover", 2150, 1520, 90, 54], [0, "cover", 2560, 1520, 90, 54],
  [1, "wall", 1050, 1850, 36, 300],
  [1, "wall", 3350, 1750, 36, 420],
  [0, "crate", 3220, 1900, 44, 44], [0, "barrel", 1180, 2000, 34, 34]
];
var FASE3_ROADS = [
  [1320, 3180, 1320, 3360, 70], [3780, 3080, 3780, 3360, 70],
  [1650, 3030, 1650, 3360, 64]
];

/* ---- subterrâneo por mapa: 3 plantas + espelho, identidade do bioma ---- */
var FASE3_CAVE_WALLS = [
  [[240, 980, 520, 40], [1160, 980, 520, 40],
   [240, 640, 460, 40], [1220, 640, 460, 40],
   [700, 320, 180, 40], [1040, 320, 180, 40],
   [620, 360, 40, 240], [1260, 360, 40, 240],
   [300, 300, 64, 90], [1556, 300, 64, 90],
   [300, 1120, 64, 90], [1556, 1120, 64, 90],
   [860, 760, 200, 36]],
  [[240, 820, 640, 40], [1040, 820, 640, 40],
   [480, 480, 40, 340], [1400, 480, 40, 340],
   [700, 300, 520, 40],
   [300, 1120, 64, 90], [1556, 1120, 64, 90],
   [860, 620, 200, 36]],
  [[420, 980, 40, 300], [1460, 980, 40, 300],
   [240, 640, 520, 40], [1160, 640, 520, 40],
   [620, 360, 40, 280], [1260, 360, 40, 280],
   [760, 300, 400, 40],
   [300, 300, 64, 90], [1556, 300, 64, 90]]
];
/* deslocamentos autorais de cristais/guardioes por mapa (Mapa 1 = 0,
   planta original aprovada); flood do subterraneo prova o alcance */
var FASE3_CAVE_OFFSETS = {
  1: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]],
  2: [[-80, 50], [90, -40], [-110, -50], [70, 40], [-90, -10], [10, 60], [-10, -70], [80, 40]],
  3: [[90, -40], [-70, 60], [100, 40], [-100, -40], [80, 40], [-25, -60], [30, 50], [-80, -30]],
  4: [[-90, -50], [60, 70], [-50, 60], [110, -40], [-80, 30], [20, -60], [-30, 70], [50, -50]],
  5: [[70, 60], [-90, -50], [80, -60], [-60, 40], [100, -10], [-10, 50], [10, -70], [-50, 40]],
  6: [[-60, 70], [90, 20], [-100, 30], [80, -40], [-50, -40], [30, 60], [-25, -50], [90, -30]],
  7: [[40, 20], [-80, -60], [60, 70], [-110, 40], [50, -40], [-30, -50], [20, 60], [-90, 30]],
  8: [[-90, -30], [80, 60], [-70, -60], [100, 30], [-110, 40], [10, -60], [-10, 70], [70, -60]],
  9: [[80, -60], [-90, 40], [90, 20], [-70, -40], [90, 40], [-30, -50], [20, 60], [-60, -50]],
  10: [[-70, 60], [90, -60], [-100, -30], [60, 40], [-90, -40], [30, 40], [-25, 50], [80, 30]],
  11: [[90, -20], [-60, 70], [80, 50], [-90, -10], [70, 30], [-10, -70], [10, -50], [-90, -40]],
  12: [[-80, 40], [70, -60], [-60, 70], [90, -40], [-100, 20], [25, 60], [-30, -60], [60, 50]],
  13: [[60, -70], [-90, 50], [100, -50], [-80, 40], [90, -40], [-25, 60], [20, 40], [-80, -30]],
  14: [[-90, 50], [80, 30], [-70, -60], [110, -10], [-60, 40], [10, -60], [-10, -50], [80, -20]],
  15: [[80, 50], [-70, -70], [90, 60], [-100, -40], [80, -30], [-30, 60], [25, -70], [-50, 60]]
};
function fase3CaveDef() {
  var idx = EXPLORE.mapIdx, mir = idx % 2 === 0;
  var off = FASE3_CAVE_OFFSETS[idx] || FASE3_CAVE_OFFSETS[1];
  function mx(x, o) { return (mir ? 1920 - x : x) + (mir ? -o[0] : o[0]); }
  var walls = FASE3_CAVE_WALLS[(idx - 1) % 3].map(function (w) { /* Mapa 1 = planta original */
    return [mir ? 1920 - w[0] - w[2] : w[0], w[1], w[2], w[3]];
  });
  return { w: 1920, h: 1440,
    entry: { x: 960, y: 1260 }, spawn: { x: 960, y: 1120 },
    chest: { x: 960 + off[7][0], y: 215 + Math.abs(off[7][1]) / 2, id: "bau_tunel",
      label: "Baú de " + EXPLORE.def.frontier.caveName.toLowerCase() },
    crystals: [
      { id: "caverna:cristal_oeste", x: mx(420, off[0]), y: 430 + off[0][1] },
      { id: "caverna:cristal_leste", x: mx(1500, off[1]), y: 430 + off[1][1] },
      { id: "caverna:cristal_centro", x: 960 + off[2][0], y: 880 + off[2][1] }
    ],
    guards: [
      { id: "caverna:guarda1", slot: 0, x: mx(560, off[3]), y: 900 + off[3][1] },
      { id: "caverna:guarda2", slot: 1, x: mx(1360, off[4]), y: 900 + off[4][1] },
      { id: "caverna:guarda3", slot: 2, x: mx(560, off[5]), y: 540 + off[5][1] },
      { id: "caverna:guarda4", slot: 3, x: mx(1360, off[6]), y: 540 + off[6][1] },
      { id: "caverna:guardiao", elite: idx % 2, x: 960 + off[7][0] / 2,
        y: 440 + off[7][1], hpMult: 1.25 }
    ],
    walls: walls };
}

function fase3On() {
  return !!(exploreActive && EXPLORE);
}
function fase3InCave() {
  return !!(fase3On() && EXPLORE.layer === "cave");
}
function fase3State(sv) {
  sv = sv || exploreSave(EXPLORE ? EXPLORE.mapIdx : 1);
  if (!sv.fase3 || typeof sv.fase3 !== "object") sv.fase3 = {};
  var f = sv.fase3;
  if (!Array.isArray(f.destroyed)) f.destroyed = [];
  if (!Array.isArray(f.caveDefeated)) f.caveDefeated = [];
  if (!Array.isArray(f.revealedPois)) f.revealedPois = [];
  f.tower = !!f.tower; f.caveFound = !!f.caveFound; f.caveChest = !!f.caveChest;
  if (f.layer !== "cave") f.layer = "surface";
  return f;
}

/* ids estáveis p/ destrutíveis da exploração (ordem de construção) */
function fase3TagObstacles() {
  if (!EXPLORE) return;
  obstacles.forEach(function (o, i) {
    if (!o.exploreId)
      o.exploreId = "m" + EXPLORE.mapIdx + ":" + i + ":" + o.type +
        ":" + Math.round(o.x) + "," + Math.round(o.y);
  });
}
function fase3ApplyDestroyed() {
  fase3TagObstacles();
  var destroyed = fase3State().destroyed;
  obstacles.forEach(function (o) {
    if (destroyed.indexOf(o.exploreId) >= 0) { o.dead = true; o.hp = 0; }
  });
  buildObstacleGrid();
}
/* passagens do núcleo para a fronteira: abre vão no perímetro antigo
   (leste e sul) sem tocar portão do atalho nem passagem secreta */
function fase3CarvePassages() {
  var lay = EXPLORE.def.frontier;
  var bands = [
    [lay.coreW - 280, lay.passageE.y - 115, 340, 230],
    [lay.passageS.x - 115, lay.coreH - 280, 230, 340]
  ];
  obstacles.forEach(function (o) {
    if (o.exploreGate || o.exploreSecret) return;
    bands.forEach(function (b) {
      if (o.x < b[0] + b[2] && o.x + o.w > b[0] &&
          o.y < b[1] + b[3] && o.y + o.h > b[1]) {
        o.dead = true; o.hp = 0; o.carvedPassage = true;
      }
    });
  });
}
/* geometria exclusiva do mapa + estado destruído persistido */
function fase3BuildSurface() {
  if (!fase3On()) return;
  fase3TagObstacles();
  fase3CarvePassages();
  var def = EXPLORE.def, m = def.map, lay = def.frontier;
  function addGeo(g) {
    var extra = { c1: m.prop, c2: m.prop2, c3: m.accent };
    if (g[0]) { extra.destructible = false; extra.maxHp = 0; extra.hp = 0; }
    var type = g[1] === "cover" ? "struct" : explorePropType(m, g[1]);
    addOb(type, g[2], g[3], g[4], g[5], extra);
  }
  if (EXPLORE.mapIdx === 1) FASE3_SURFACE_GEO.forEach(addGeo);
  exploreFrontierGeometry(EXPLORE.mapIdx, def).forEach(addGeo);
  if (EXPLORE.mapIdx > 1) {
    /* base da torre + boca do subterrâneo identificável */
    addGeo([1, "struct", lay.tower.x - 45, lay.tower.y - 45, 90, 90]);
    addGeo([1, "rock", lay.caveEntry.x - 110, lay.caveEntry.y - 70, 70, 110]);
    addGeo([1, "rock", lay.caveEntry.x + 40, lay.caveEntry.y - 70, 70, 110]);
    addGeo([1, "rock", lay.caveEntry.x - 70, lay.caveEntry.y - 110, 140, 44]);
  }
  /* pilares dos portais de passagem */
  [lay.portalNext, lay.portalPrev].forEach(function (pt) {
    if (!pt) return;
    addGeo([1, "pillar", pt.x - 96, pt.y - 90, 44, 120]);
    addGeo([1, "pillar", pt.x + 52, pt.y - 90, 44, 120]);
  });
  fase3ApplyDestroyed();
}
/* chamado por damageObstacle ao destruir (hook aditivo) */
function fase3OnObstacleDestroyed(o) {
  if (!fase3On() || !o.exploreId) return;
  var f = fase3State();
  if (f.destroyed.indexOf(o.exploreId) < 0) {
    f.destroyed.push(o.exploreId);
    explorePersist();
  }
  if (o.caveCrystal) {
    var coins = exploreCappedCoins(25);
    gainCoins(coins);
    var dust = awardDust(1, "exploracao-caverna");
    floater(o.x + o.w / 2, o.y - 20,
      "✦ Cristal do subterrâneo: +" + coins + " moedas · +" + dust + " Poeira",
      "#7dd8ff", 15);
    updateHUD();
  }
}

/* ---- persistência de posição exata + camada ---- */
function fase3PersistPos() {
  if (!fase3On()) return;
  var sv = exploreSave(EXPLORE.mapIdx), f = fase3State(sv), p = G.player;
  sv.pos = { x: Math.round(p.x), y: Math.round(p.y) };
  sv.layer = EXPLORE.layer || "surface";
  f.layer = sv.layer;
  if (sv.layer === "cave") f.cavePos = sv.pos;
  else f.surfacePos = sv.pos;
  explorePersist();
}
function fase3PostUpdate(dt) {
  if (!fase3On()) return;
  EXPLORE.fase3SaveT = (EXPLORE.fase3SaveT || 0) - dt;
  if (EXPLORE.fase3SaveT <= 0) { EXPLORE.fase3SaveT = 4; fase3PersistPos(); }
}

/* ---- transição superfície <-> subterrâneo ---- */
function fase3StashSurface() {
  EXPLORE.surfaceStash = {
    obstacles: obstacles, hazards: G.hazards, enemies: G.enemies,
    projectiles: G.projectiles, shots: G.shots, pickups: G.pickups,
    debris: G.debris, decor: decor, w: EXPLORE_W, h: EXPLORE_H
  };
}
function fase3BuildCave() {
  var f = fase3State(), m = EXPLORE.def.map, cave = fase3CaveDef();
  obstacles = [];
  cave.walls.forEach(function (w) {
    addOb(explorePropType(m, "rock"), w[0], w[1], w[2], w[3],
      { c1: m.prop, c2: m.prop2, c3: m.accent,
        destructible: false, maxHp: 0, hp: 0 });
  });
  cave.crystals.forEach(function (cr) {
    var o = addOb("crystal", cr.x - 32, cr.y - 32, 64, 64,
      { c1: m.prop, c2: m.accent, c3: m.glow });
    o.exploreId = cr.id; o.caveCrystal = true;
    if (f.destroyed.indexOf(cr.id) >= 0) { o.dead = true; o.hp = 0; }
  });
  [[760, 1180], [1120, 1180], [420, 760], [1460, 760]].forEach(function (s, i) {
    var o = addOb("crate", s[0], s[1], 44, 44,
      { c1: m.prop, c2: m.prop2, c3: m.accent });
    o.exploreId = "caverna:caixa" + i;
    if (f.destroyed.indexOf(o.exploreId) >= 0) { o.dead = true; o.hp = 0; }
  });
  buildObstacleGrid();
  G.hazards = []; G.projectiles = []; G.shots = []; G.pickups = [];
  G.debris = []; decor = [];
  G.enemies = [];
  cave.guards.forEach(function (gd) {
    if (f.caveDefeated.indexOf(gd.id) >= 0) return;
    var type = gd.elite !== undefined ? m.eliteIds[gd.elite]
      : m.commonIds[gd.slot % m.commonIds.length];
    var e = spawnEnemy(type, { x: gd.x, y: gd.y, hpMult: gd.hpMult || 1 });
    if (e) {
      e.caveRec = gd; e.state = "chase";
      e.ecoAnchorX = gd.x; e.ecoAnchorY = gd.y;
    }
  });
}
function fase3EnterCave(opts) {
  opts = opts || {};
  if (!fase3On() || EXPLORE.layer === "cave") return false;
  var sv = exploreSave(EXPLORE.mapIdx), f = fase3State(sv);
  var cave = fase3CaveDef(), entry = fase3CaveEntry();
  if (G.eventDirector && G.eventDirector.active &&
      typeof cancelDynamicEvent === "function")
    cancelDynamicEvent("entrou no subterrâneo", true);
  fase3StashSurface();
  EXPLORE.layer = "cave";
  EXPLORE_W = cave.w; EXPLORE_H = cave.h;
  WORLD.w = cave.w; WORLD.h = cave.h;
  groundCache = null; exploreChunks = {}; exploreChunkOrder = [];
  fase3BuildCave();
  var dest = opts.at || (f.cavePos && opts.restore ? f.cavePos : cave.spawn);
  G.player.x = dest.x; G.player.y = dest.y;
  if (collides(G.player.x, G.player.y, G.player.r)) {
    G.player.x = cave.spawn.x; G.player.y = cave.spawn.y;
  }
  cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
  clampCam(true);
  var first = !f.caveFound;
  f.caveFound = true;
  fase3PersistPos();
  if (!opts.silent) {
    showBanner("▼ " + entry.name,
      first ? "Subterrâneo descoberto · cristais brilham no escuro"
            : "O ar muda aqui embaixo · a saída é a luz atrás de você");
    AudioSys.tone(196, 0.5, "sine", 0.06, 147);
  }
  updateHUD();
  return true;
}
function fase3RestoreSurface() {
  var st = EXPLORE.surfaceStash;
  if (st) {
    obstacles = st.obstacles; G.hazards = st.hazards; G.enemies = st.enemies;
    G.projectiles = st.projectiles; G.shots = st.shots;
    G.pickups = st.pickups; G.debris = st.debris; decor = st.decor;
    EXPLORE_W = st.w; EXPLORE_H = st.h;
  } else {
    EXPLORE_W = EXPLORE.def.w; EXPLORE_H = EXPLORE.def.h;
  }
  WORLD.w = EXPLORE_W; WORLD.h = EXPLORE_H;
  EXPLORE.layer = "surface";
  EXPLORE.surfaceStash = null;
  buildObstacleGrid();
  groundCache = null; exploreChunks = {}; exploreChunkOrder = [];
}
function fase3ExitCave(opts) {
  opts = opts || {};
  if (!fase3InCave()) return false;
  var entry = fase3CaveEntry();
  if (G.eventDirector && G.eventDirector.active &&
      typeof cancelDynamicEvent === "function")
    cancelDynamicEvent("saiu do subterrâneo", true);
  G.enemies.slice().forEach(function (e) { enemyPool.push(e); });
  fase3RestoreSurface();
  if (!opts.keepPlayerPos) {
    G.player.x = entry.x; G.player.y = entry.y + 115;
    if (collides(G.player.x, G.player.y, G.player.r)) {
      G.player.x = entry.x; G.player.y = entry.y + 160;
    }
  }
  cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
  clampCam(true);
  fase3PersistPos();
  if (!opts.silent) {
    showBanner("☀ SUPERFÍCIE", "Você sai de " +
      entry.name.toLowerCase() + " de volta a " +
      EXPLORE.def.map.short);
    AudioSys.tone(523, 0.35, "sine", 0.05, 784);
  }
  exploreDiscoverRegion(true);
  updateHUD();
  return true;
}
/* ao entrar no EXPLORAR: posição exata/camada salvas voltam */
function fase3OnExploreStart() {
  if (!fase3On()) return;
  EXPLORE.layer = "surface";
  var sv = exploreSave(EXPLORE.mapIdx), f = fase3State(sv);
  if (f.layer === "cave" || sv.layer === "cave") {
    fase3EnterCave({ restore: true, silent: true });
    return;
  }
  if (sv.pos && sv.pos.x < EXPLORE_W && sv.pos.y < EXPLORE_H &&
      !collides(sv.pos.x, sv.pos.y, G.player.r)) {
    G.player.x = sv.pos.x; G.player.y = sv.pos.y;
    cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
    clampCam(true);
    exploreDiscoverRegion(true);
  }
}

/* ---- torre de observação: revela névoa + POIs, salvo permanente ---- */
function fase3RevealFromTower() {
  var sv = exploreSave(EXPLORE.mapIdx), f = fase3State(sv);
  var tower = fase3Tower(), lay = EXPLORE.def.frontier;
  if (!Array.isArray(sv.cells)) sv.cells = [];
  var seen = {};
  sv.cells.forEach(function (c) { seen[c] = 1; });
  var added = 0;
  for (var gx = Math.floor((tower.x - FASE3_TOWER_REVEAL_R) / 200);
       gx <= Math.floor((tower.x + FASE3_TOWER_REVEAL_R) / 200); gx++)
    for (var gy = Math.floor((tower.y - FASE3_TOWER_REVEAL_R) / 200);
         gy <= Math.floor((tower.y + FASE3_TOWER_REVEAL_R) / 200); gy++) {
      if (gx < 0 || gy < 0 || gx * 200 > EXPLORE_W || gy * 200 > EXPLORE_H)
        continue;
      var cx = gx * 200 + 100, cy = gy * 200 + 100;
      if (Math.hypot(cx - tower.x, cy - tower.y) >
          FASE3_TOWER_REVEAL_R) continue;
      var id = gy * 64 + gx;
      if (!seen[id]) { sv.cells.push(id); seen[id] = 1; added++; }
    }
  var pois = [];
  EXPLORE_CHESTS.forEach(function (ch) { pois.push(["chest:" + ch.id, ch.x, ch.y]); });
  EXPLORE_RESTS.forEach(function (r) { pois.push(["rest:" + r.id, r.x, r.y]); });
  EXPLORE_LORE.forEach(function (l) { pois.push(["lore:" + l.id, l.x, l.y]); });
  var entry = fase3CaveEntry();
  pois.push(["cave:tunel", entry.x, entry.y]);
  pois.push(["gate:" + EXPLORE.def.shortcutId,
    EXPLORE.def.gatePoint.x, EXPLORE.def.gatePoint.y]);
  if (lay.portalNext) pois.push(["portal:next", lay.portalNext.x, lay.portalNext.y]);
  if (lay.portalPrev) pois.push(["portal:prev", lay.portalPrev.x, lay.portalPrev.y]);
  var newPois = 0;
  pois.forEach(function (poi) {
    if (Math.hypot(poi[1] - tower.x, poi[2] - tower.y) <=
        FASE3_TOWER_REVEAL_R + 200 &&
        f.revealedPois.indexOf(poi[0]) < 0) {
      f.revealedPois.push(poi[0]); newPois++;
    }
  });
  return { cells: added, pois: newPois };
}
function fase3ActivateTower() {
  var f = fase3State(), tower = fase3Tower();
  var first = !f.tower;
  f.tower = true;
  var rev = fase3RevealFromTower();
  fase3PersistPos();
  burst(tower.x, tower.y - 150, 30,
    ["#ffd166", "#57c7b8", "#fff3dd"], 170, 0.9, 5);
  AudioSys.objective();
  if (first) {
    var dust = awardDust(2, "exploracao-torre");
    showBanner("▲ " + tower.name,
      "Névoa revelada ao redor · " + rev.pois +
      " pontos de interesse marcados no mapa · +" + dust + " de Poeira");
  } else {
    showBanner("▲ " + tower.name,
      "A vista continua a mesma: névoa e pontos já revelados no mapa 🗺");
  }
  updateHUD();
}

/* ---- interconexão: passagem caminhando entre mapas vizinhos ---- */
function fase3Travel(targetIdx) {
  if (!fase3On() || targetIdx < 1 || targetIdx > 15) return false;
  var from = EXPLORE.mapIdx;
  if (SAVE.campaign.unlocked < targetIdx) {
    showBanner("⚿ PASSAGEM FECHADA",
      campaignMap(targetIdx).name +
      " ainda não foi desbloqueado — o caminho continua sendo a run de nós");
    AudioSys.tone(160, 0.3, "sawtooth", 0.05, 110);
    return false;
  }
  fase3PersistPos();
  var build = { character: G.build.character, weapon: G.build.weapon,
    ability: G.build.ability };
  var goingNext = targetIdx > from;
  if (proj25On() && typeof startExplore25 === "function")
    startExplore25(build, targetIdx);
  else startExplore(build, targetIdx);
  var lay = EXPLORE.def.frontier;
  var arrive = goingNext ? lay.portalPrev : lay.portalNext;
  if (arrive) {
    G.player.x = arrive.x + (goingNext ? 170 : -170);
    G.player.y = arrive.y;
    if (collides(G.player.x, G.player.y, G.player.r)) {
      G.player.x = arrive.x; G.player.y = arrive.y + 150;
    }
    cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
    clampCam(true);
    exploreDiscoverRegion(true);
    fase3PersistPos();
  }
  showBanner("◉ " + EXPLORE.def.map.name.toUpperCase(),
    "Você atravessou a passagem a pé · território " +
    EXPLORE.def.w + "×" + EXPLORE.def.h + " · descobertas salvas");
  AudioSys.objective();
  updateHUD();
  return true;
}

/* ---- interação (superfície e subterrâneo) ---- */
function fase3NearestInteract(consider) {
  if (!fase3On()) return;
  var cave = fase3CaveDef(), entry = fase3CaveEntry(), tower = fase3Tower();
  var lay = EXPLORE.def.frontier;
  if (EXPLORE.layer === "cave") {
    consider("caveExit", null, cave.entry.x, cave.entry.y, "SAIR");
    if (!fase3State().caveChest)
      consider("caveChest", cave.chest, cave.chest.x, cave.chest.y, "ABRIR");
    return;
  }
  consider("caveEntry", null, entry.x, entry.y, "ENTRAR");
  consider("tower", null, tower.x, tower.y + 55, "OBSERVAR");
  if (lay.portalNext)
    consider("mapNext", null, lay.portalNext.x, lay.portalNext.y, "ATRAVESSAR");
  if (lay.portalPrev)
    consider("mapPrev", null, lay.portalPrev.x, lay.portalPrev.y, "VOLTAR");
}
function fase3Interact(it) {
  if (!fase3On() || !it) return false;
  var cave = fase3CaveDef();
  if (it.kind === "caveEntry") { fase3EnterCave(); return true; }
  if (it.kind === "caveExit") { fase3ExitCave(); return true; }
  if (it.kind === "tower") { fase3ActivateTower(); return true; }
  if (it.kind === "mapNext") { fase3Travel(EXPLORE.mapIdx + 1); return true; }
  if (it.kind === "mapPrev") { fase3Travel(EXPLORE.mapIdx - 1); return true; }
  if (it.kind === "caveChest") {
    var f = fase3State();
    if (f.caveChest) return true;
    f.caveChest = true;
    var coins = exploreCappedCoins(90);
    gainCoins(coins);
    var dust = awardDust(3, "exploracao-caverna");
    var p = G.player;
    p.hp = Math.min(p.maxHp, p.hp + 40);
    var itemTxt = "";
    if (addItem("garrafa", 1) > 0)
      itemTxt = " · " + CONSUMABLES.garrafa.icon + " " + CONSUMABLES.garrafa.name;
    fase3PersistPos();
    AudioSys.relic();
    burst(cave.chest.x, cave.chest.y - 10, 30,
      ["#ffd166", "#57c7b8", "#fff3dd"], 160, 0.9, 5);
    showBanner("▣ " + cave.chest.label.toUpperCase(),
      "+" + coins + " moedas · +" + dust + " de Poeira · +40 de vida" + itemTxt);
    updateHUD();
    return true;
  }
  return false;
}
function fase3OnEnemyDeath(e) {
  if (!fase3On() || !e.caveRec) return false;
  var f = fase3State();
  if (f.caveDefeated.indexOf(e.caveRec.id) < 0) {
    f.caveDefeated.push(e.caveRec.id);
    explorePersist();
  }
  if (e.caveRec.id === "caverna:guardiao")
    toast("♟ <b>Guardião do subterrâneo derrotado.</b> O baú está livre — e ele não volta.");
  return true;
}

/* ---- desenho: superfície ---- */
function fase3DrawChunkOverlay(cx, cy) {
  if (!EXPLORE) return;
  var x1 = cx + EXPLORE_CHUNK_W, y1 = cy + EXPLORE_CHUNK_H;
  function near(x, y, r) {
    return x > cx - r && x < x1 + r && y > cy - r && y < y1 + r;
  }
  if (EXPLORE.mapIdx === 1) {
    if (near(1650, 3050, 420)) {
      R(1440, 2840, 440, 470, "rgba(70,48,28,.35)");
      for (var i = 0; i < 14; i++)
        R(1460 + seeded(i * 3.3) * 400, 2860 + seeded(i * 7.1) * 420,
          46, 8, "rgba(40,26,14,.5)");
    }
    if (near(3850, 3080, 560)) {
      R(3380, 2780, 980, 560, "rgba(52,54,58,.30)");
      ctx.strokeStyle = "rgba(255,233,196,.35)"; ctx.lineWidth = 4;
      for (var vx = 3420; vx < 4320; vx += 150) {
        ctx.beginPath(); ctx.moveTo(vx, 2800); ctx.lineTo(vx, 3320); ctx.stroke();
      }
    }
  }
  /* clareiras da torre, da boca do subterrâneo e dos portais */
  var lay = EXPLORE.def.frontier, m = EXPLORE.def.map;
  [lay.tower, lay.caveEntry, lay.portalNext, lay.portalPrev].forEach(function (pt) {
    if (!pt || !near(pt.x, pt.y, 300)) return;
    ctx.fillStyle = exploreHexA(m.ground2, 0.55);
    ctx.beginPath(); ctx.ellipse(pt.x, pt.y + 20, 190, 110, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = exploreHexA(m.accent, 0.5); ctx.lineWidth = 4; ctx.stroke();
  });
  var entry = fase3CaveEntry();
  if (near(entry.x, entry.y, 260)) {
    ctx.fillStyle = "rgba(8,6,10,.85)";
    ctx.beginPath();
    ctx.ellipse(entry.x, entry.y - 6, 74, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.55)"; ctx.lineWidth = 4; ctx.stroke();
  }
}
function fase3PushDrawItems(vis) {
  if (!fase3On()) return;
  var cave = fase3CaveDef(), entry = fase3CaveEntry(), tower = fase3Tower();
  var lay = EXPLORE.def.frontier;
  if (EXPLORE.layer === "cave") {
    if (vis(cave.entry.x, cave.entry.y))
      pushDrawItem(cave.entry.y + 14, "explore",
        { kind: "caveExit", ref: cave.entry });
    if (vis(cave.chest.x, cave.chest.y))
      pushDrawItem(cave.chest.y + 14, "explore",
        { kind: "caveChest", ref: cave.chest,
          opened: fase3State().caveChest });
    return;
  }
  if (vis(entry.x, entry.y))
    pushDrawItem(entry.y + 30, "explore", { kind: "caveEntry", ref: entry });
  if (vis(tower.x, tower.y))
    pushDrawItem(tower.y + 46, "explore",
      { kind: "tower", ref: tower, active: fase3State().tower });
  if (lay.portalNext && vis(lay.portalNext.x, lay.portalNext.y))
    pushDrawItem(lay.portalNext.y + 30, "explore",
      { kind: "mapPortal", ref: lay.portalNext, target: EXPLORE.mapIdx + 1 });
  if (lay.portalPrev && vis(lay.portalPrev.x, lay.portalPrev.y))
    pushDrawItem(lay.portalPrev.y + 30, "explore",
      { kind: "mapPortal", ref: lay.portalPrev, target: EXPLORE.mapIdx - 1 });
}
function fase3DrawItem(it) {
  var t = G.time, p = G.player;
  if (it.kind === "mapPortal") {
    var px = it.ref.x, py = it.ref.y;
    var locked = SAVE.campaign.unlocked < it.target;
    var pulse = 0.7 + Math.sin(t * 4 + px * 0.01) * 0.3;
    shadow(px, py + 34, 72);
    ctx.fillStyle = locked ? "rgba(90,80,70,.35)"
      : "rgba(125,216,255," + (0.30 * pulse) + ")";
    ctx.beginPath(); ctx.ellipse(px, py - 62, 52, 92, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = locked ? "#8d8478" : "#7dd8ff"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(px, py - 62, 52, 92, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = locked ? "rgba(141,132,120,.6)" : "rgba(255,243,221,.8)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(px, py - 62, 34 * pulse, 70, 0, 0, Math.PI * 2); ctx.stroke();
    R(px - 66, py - 168, 132, 16, EXPLORE.def.map.prop);
    if (Math.hypot(p.x - px, p.y - py) < 460)
      label(px, py - 192, (locked ? "⚿ " : "◉ PASSAGEM → ") +
        campaignMap(it.target).name.toUpperCase() +
        (locked ? " (fechada)" : ""));
    return true;
  }
  if (it.kind === "tower") {
    var x = it.ref.x, y = it.ref.y;
    shadow(x, y + 48, 70);
    R(x - 44, y - 120, 12, 168, "#5b3a22"); R(x + 32, y - 120, 12, 168, "#5b3a22");
    R(x - 44, y - 60, 88, 9, "#6b4426"); R(x - 44, y + 4, 88, 9, "#6b4426");
    ctx.strokeStyle = "#4a2f1a"; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 38, y + 44); ctx.lineTo(x + 38, y - 116);
    ctx.moveTo(x + 38, y + 44); ctx.lineTo(x - 38, y - 116);
    ctx.stroke();
    R(x - 58, y - 138, 116, 14, "#7a4f2c");
    R(x - 48, y - 196, 96, 60, EXPLORE.def.map.prop2);
    R(x - 48, y - 196, 96, 12, EXPLORE.def.map.prop);
    R(x - 34, y - 176, 26, 24, it.active ? "#ffd166" : "#14100c");
    R(x + 8, y - 176, 26, 24, "#14100c");
    R(x - 56, y - 214, 112, 16, EXPLORE.def.map.accent);
    R(x - 3, y - 238, 6, 26, "#5b3a22");
    var blink = it.active && Math.sin(t * 4) > 0;
    R(x - 7, y - 250, 14, 14, blink ? "#fff3dd" : "#ffd166");
    if (Math.hypot(p.x - x, p.y - y) < 420)
      label(x, y - 272, "▲ " + it.ref.name +
        (it.active ? " ✓" : " — suba e observe"));
    return true;
  }
  if (it.kind === "caveEntry") {
    var ex = it.ref.x, ey = it.ref.y;
    ctx.fillStyle = "rgba(5,4,8,.95)";
    ctx.beginPath();
    ctx.ellipse(ex, ey - 26, 62, 74, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.6)"; ctx.lineWidth = 5; ctx.stroke();
    R(ex - 70, ey - 108, 140, 14, "#5b3a22");
    R(ex - 52, ey - 102, 104, 20, "#e8d3ae");
    if (Math.hypot(p.x - ex, p.y - ey) < 420)
      label(ex, ey - 128, "▼ " + it.ref.name + " — entrar");
    return true;
  }
  if (it.kind === "caveExit") {
    var sx = it.ref.x, sy = it.ref.y;
    ctx.fillStyle = "rgba(255,233,196,.20)";
    ctx.beginPath(); ctx.ellipse(sx, sy, 84, 44, 0, 0, Math.PI * 2); ctx.fill();
    R(sx - 8, sy - 120, 16, 120, "rgba(255,233,196,.28)");
    if (Math.hypot(p.x - sx, p.y - sy) < 420)
      label(sx, sy - 140, "☀ SAÍDA — voltar à superfície");
    return true;
  }
  if (it.kind === "caveChest") {
    var ch = it.ref;
    shadow(ch.x, ch.y + 16, 36);
    R(ch.x - 28, ch.y - 12, 56, 28, it.opened ? "#5c4a3a" : EXPLORE.def.map.prop2);
    R(ch.x - 28, ch.y - 23, 56, 12, it.opened ? "#4a3a2c" : EXPLORE.def.map.prop);
    R(ch.x - 4, ch.y - 16, 8, 16, it.opened ? "#8d8478" : "#7dd8ff");
    if (!it.opened && Math.hypot(p.x - ch.x, p.y - ch.y) < 360)
      label(ch.x, ch.y - 44, "▣ " + ch.label.toUpperCase());
    return true;
  }
  return false;
}

/* ---- desenho: subterrâneo (chão, escuridão, minimapa) ---- */
function fase3DrawCaveGround() {
  var cave = fase3CaveDef(), m = EXPLORE.def.map;
  R(RC.x - 400, RC.y - 400, proj25ViewW() + 800, proj25ViewH() + 800, "#100d14");
  R(0, 0, cave.w, cave.h, m.prop);
  ctx.globalAlpha = 0.55;
  R(0, 0, cave.w, cave.h, "#17131c");
  ctx.globalAlpha = 1;
  var t = 64;
  var tx0 = Math.max(0, Math.floor(RC.x / t) * t);
  var ty0 = Math.max(0, Math.floor(RC.y / t) * t);
  for (var tx = tx0; tx < Math.min(cave.w, RC.x + proj25ViewW() + t); tx += t)
    for (var ty = ty0; ty < Math.min(cave.h, RC.y + proj25ViewH() + t); ty += t) {
      if (((tx / t) + (ty / t)) % 2 === 0) {
        ctx.globalAlpha = 0.35; R(tx, ty, t, t, m.prop2); ctx.globalAlpha = 1;
      }
      var s1 = seeded(tx * 1.3 + ty * 0.7 + EXPLORE.mapIdx);
      R(tx + 10 + s1 * 40, ty + 14 + seeded(ty) * 36, 7, 4, exploreHexA(m.glow, 0.35));
    }
  R(cave.w / 2 - 46, 240, 92, cave.h - 240, "rgba(90,70,50,.45)");
  for (var ry = 260; ry < cave.h - 60; ry += 56)
    R(cave.w / 2 - 40, ry, 80, 8, "rgba(40,28,16,.6)");
  for (var i = 0; i < 36; i++) {
    var gx = 90 + seeded(i * 5.1 + EXPLORE.mapIdx) * (cave.w - 180);
    var gy = 90 + seeded(i * 9.3) * (cave.h - 180);
    if (gx < RC.x - 60 || gx > RC.x + proj25ViewW() + 60 ||
        gy < RC.y - 60 || gy > RC.y + proj25ViewH() + 60) continue;
    R(gx - 10, gy - 26, 20, 26, m.prop2);
    R(gx - 5, gy - 40, 10, 16, m.accent);
  }
}
function fase3DrawCaveDarkness() {
  var p = G.player, cave = fase3CaveDef();
  var sp = worldToScreen(p.x, p.y);
  var rad = Math.max(view.w, view.h) * 0.62;
  var grad = ctx.createRadialGradient(sp.x, sp.y, rad * 0.22, sp.x, sp.y, rad);
  grad.addColorStop(0, "rgba(6,4,12,0)");
  grad.addColorStop(0.55, "rgba(6,4,12,.42)");
  grad.addColorStop(1, "rgba(6,4,12,.88)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  cave.crystals.forEach(function (cr) {
    if (fase3State().destroyed.indexOf(cr.id) >= 0) return;
    var cp = worldToScreen(cr.x, cr.y);
    var pulse = 0.5 + Math.sin(G.time * 3 + cr.x) * 0.2;
    var g2 = ctx.createRadialGradient(cp.x, cp.y, 4, cp.x, cp.y, 120);
    g2.addColorStop(0, "rgba(125,216,255," + (0.35 * pulse) + ")");
    g2.addColorStop(1, "rgba(125,216,255,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(cp.x - 120, cp.y - 120, 240, 240);
  });
}
function fase3DrawCaveMinimap(cv) {
  var cave = fase3CaveDef();
  var g = cv.getContext("2d"), W = cv.width, H = cv.height;
  var sx = W / cave.w, sy = H / cave.h;
  g.fillStyle = "rgba(14,10,18,.94)"; g.fillRect(0, 0, W, H);
  g.fillStyle = EXPLORE.def.map.prop2;
  cave.walls.forEach(function (w) {
    g.fillRect(w[0] * sx, w[1] * sy, w[2] * sx, Math.max(3, w[3] * sy));
  });
  g.fillStyle = "#7dd8ff";
  cave.crystals.forEach(function (cr) {
    if (fase3State().destroyed.indexOf(cr.id) >= 0) return;
    g.beginPath(); g.arc(cr.x * sx, cr.y * sy, 5, 0, Math.PI * 2); g.fill();
  });
  if (!fase3State().caveChest) {
    g.fillStyle = "#ffd166";
    g.fillRect(cave.chest.x * sx - 6, cave.chest.y * sy - 5, 12, 10);
  }
  g.fillStyle = "#ffe9c4"; g.font = "800 17px Sora, sans-serif";
  g.textAlign = "left";
  g.fillText("▼ " + EXPLORE.def.frontier.caveName, 8, 22);
  var p = G.player;
  g.fillStyle = "#fff3dd";
  g.beginPath(); g.arc(p.x * sx, p.y * sy, 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#c93a2b"; g.lineWidth = 3; g.stroke();
}
function fase3AddLights(add) {
  if (!fase3On()) return false;
  var cave = fase3CaveDef(), lay = EXPLORE.def.frontier;
  if (EXPLORE.layer === "cave") {
    add(G.player.x, G.player.y - 30, 300, "255,190,110", 0.9, 210);
    cave.crystals.forEach(function (cr, i) {
      if (fase3State().destroyed.indexOf(cr.id) < 0)
        add(cr.x, cr.y - 20, 190, "125,216,255", 0.85, 220 + i);
    });
    add(cave.entry.x, cave.entry.y - 40, 220, "255,233,196", 0.8, 230);
    return true;
  }
  if (fase3State().tower)
    add(lay.tower.x, lay.tower.y - 240, 200, "255,209,102", 0.8, 240);
  if (lay.portalNext)
    add(lay.portalNext.x, lay.portalNext.y - 70, 190, "125,216,255", 0.8, 241);
  if (lay.portalPrev)
    add(lay.portalPrev.x, lay.portalPrev.y - 70, 190, "125,216,255", 0.8, 242);
  return false;
}

/* ---- hooks de teste declarados ---- */
window.__fase3 = {
  state: function () {
    if (!EXPLORE) return { active: false };
    var sv = exploreSave(EXPLORE.mapIdx), lay = EXPLORE.def.frontier;
    return { active: fase3On(), mapIdx: EXPLORE.mapIdx,
      layer: EXPLORE.layer || "surface",
      world: [WORLD.w, WORLD.h], exploreWorld: [EXPLORE_W, EXPLORE_H],
      core: [EXPLORE.def.coreW, EXPLORE.def.coreH],
      player: [Math.round(G.player.x), Math.round(G.player.y)],
      region: EXPLORE.region, regions: EXPLORE_REGIONS.length,
      obstacles: obstacles.length,
      enemies: G.enemies.filter(function (e) { return !e.dead; }).length,
      records: EXPLORE.records.length,
      scale: exploreScale(EXPLORE.mapIdx),
      tower: lay.tower, caveEntry: lay.caveEntry, caveName: lay.caveName,
      portalNext: lay.portalNext, portalPrev: lay.portalPrev,
      fase3: JSON.parse(JSON.stringify(fase3State())),
      cells: (sv.cells || []).length,
      pos: sv.pos || null };
  },
  enterCave: function () { return fase3EnterCave(); },
  exitCave: function () { return fase3ExitCave(); },
  activateTower: function () { fase3ActivateTower(); return fase3State().tower; },
  travel: function (idx) { return fase3Travel(idx); },
  teleport: function (x, y) {
    G.player.x = x; G.player.y = y; clampCam(true);
    exploreDiscoverRegion(true);
    exploreUpdateInteract();
    return [x, y, EXPLORE.interact ? EXPLORE.interact.kind : null];
  },
  interact: function () { exploreUpdateInteract(); exploreInteract();
    return EXPLORE ? (EXPLORE.layer || "surface") : null; },
  collidesAt: function (x, y, r) { return collides(x, y, r || 16); },
  scale: exploreScale,
  caveFlood: function () {
    var cave = fase3CaveDef();
    var cell = 40, gw = Math.floor(cave.w / cell),
      gh = Math.floor(cave.h / cell);
    var seen = new Uint8Array(gw * gh), queue = [];
    var sx = Math.floor(cave.spawn.x / cell),
      sy = Math.floor(cave.spawn.y / cell);
    queue.push([sx, sy]); seen[sy * gw + sx] = 1;
    while (queue.length) {
      var cur = queue.pop(), cx = cur[0], cy = cur[1];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cx + d[0], ny = cy + d[1];
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) return;
        if (seen[ny * gw + nx]) return;
        if (collides(nx * cell + 20, ny * cell + 20, 16)) return;
        seen[ny * gw + nx] = 1; queue.push([nx, ny]);
      });
    }
    function reach(x, y) {
      var gx = Math.floor(x / cell), gy = Math.floor(y / cell);
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
        var nx = gx + dx, ny = gy + dy;
        if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && seen[ny * gw + nx])
          return true;
      }
      return false;
    }
    var out = { chest: reach(cave.chest.x, cave.chest.y),
      exit: reach(cave.entry.x, cave.entry.y),
      crystals: {}, guards: {} };
    cave.crystals.forEach(function (cr) {
      out.crystals[cr.id] = reach(cr.x, cr.y);
    });
    cave.guards.forEach(function (gd) {
      out.guards[gd.id] = reach(gd.x, gd.y);
    });
    return out;
  }
};
