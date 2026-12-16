"use strict";
/* ===== Expansão Mundial — Fase 3 (protótipo no Mapa 1) =====
   Zona Militar Abandonada ganha geometria exclusiva (trincheiras,
   pátio de veículos, corredores alternativos), caverna subterrânea
   com camada própria (colisão/iluminação/inimigos/recompensa),
   torre de observação que revela névoa + POIs, persistência fina
   (posição exata, destrutíveis, torre, caverna) e escala
   configurável por mapa. Os outros 14 mapas não mudam de geometria
   nem de comportamento; só ganham a tabela de escala (metadado).
   Save: aditivo no v1 (SAVE.explore[1].fase3 / explore25[1].fase3),
   ids existentes intactos, save antigo migra com padrões vazios. */

/* ---- escala configurável: unidades internas x km conceitual ----
   w/h internos derivam do molde canônico (4800x3600 ou invertido);
   unitsPerKm é a conversão conceitual (não infla a área jogável).
   Mapa 1: 4800/800 = 6,0 km x 4,5 km conceituais. */
var EXPLORE_SCALE_DEFAULT = { unitsPerKm: 800 };
var EXPLORE_SCALE = {
  1: { unitsPerKm: 800, label: "6,0 × 4,5 km conceituais" }
};
function exploreScale(idx) {
  var def = exploreMapDef(idx);
  var cfg = EXPLORE_SCALE[idx] || EXPLORE_SCALE_DEFAULT;
  var upk = cfg.unitsPerKm > 0 ? cfg.unitsPerKm : 800;
  return { idx: idx, w: def.w, h: def.h, unitsPerKm: upk,
    kmW: def.w / upk, kmH: def.h / upk,
    label: cfg.label || ((def.w / upk).toFixed(1).replace(".", ",") +
      " × " + (def.h / upk).toFixed(1).replace(".", ",") +
      " km conceituais") };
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

/* ---- POIs e geometria exclusiva do Mapa 1 (superfície) ---- */
var FASE3_CAVE_ENTRY = { x: 1320, y: 3180, name: "TÚNEL DE SUPRIMENTOS" };
var FASE3_TOWER = { x: 3780, y: 3080, name: "TORRE DE OBSERVAÇÃO" };
var FASE3_TOWER_REVEAL_R = 1500;
/* [sólido?, tipo, x, y, w, h] — sólidos preservam a identidade;
   destrutíveis ganham id estável e persistem destruídos. */
var FASE3_SURFACE_GEO = [
  /* corredor das trincheiras (sudoeste): caminho alternativo em L */
  [1, "wall", 1480, 2880, 360, 36], [1, "wall", 1480, 2880, 36, 300],
  [1, "wall", 1804, 3020, 36, 300],
  [0, "cover", 1620, 3020, 90, 54], [0, "crate", 1560, 3120, 44, 44],
  [0, "barrel", 1720, 2940, 34, 34],
  /* pátio de veículos (sudeste): fileiras de cobertura + torre */
  [0, "cover", 3450, 2850, 110, 54], [0, "cover", 3650, 2850, 110, 54],
  [0, "cover", 3450, 3250, 110, 54], [0, "cover", 3980, 3250, 110, 54],
  [0, "boom", 4200, 3050, 72, 72], [0, "crate", 4050, 3120, 44, 44],
  [1, "struct", 3735, 3035, 90, 90],
  /* boca do túnel: arco de pedra identificável (centro livre p/ interagir) */
  [1, "rock", 1210, 3110, 70, 110], [1, "rock", 1360, 3110, 70, 110],
  [1, "rock", 1250, 3070, 140, 44],
  /* aproximação norte: pilares flanqueando o caminho do pátio do chefe */
  [1, "pillar", 1900, 1280, 56, 90], [1, "pillar", 2840, 1280, 56, 90],
  [0, "cover", 2150, 1520, 90, 54], [0, "cover", 2560, 1520, 90, 54],
  /* corredores alternativos oeste (hangares) e leste (campo) */
  [1, "wall", 1050, 1850, 36, 300],
  [1, "wall", 3350, 1750, 36, 420],
  [0, "crate", 3220, 1900, 44, 44], [0, "barrel", 1180, 2000, 34, 34]
];
var FASE3_ROADS = [
  [1320, 3180, 1320, 3360, 70], [3780, 3080, 3780, 3360, 70],
  [1650, 3030, 1650, 3360, 64]
];

/* ---- caverna: camada subterrânea própria (1920x1440) ---- */
var FASE3_CAVE = { w: 1920, h: 1440,
  entry: { x: 960, y: 1260 }, spawn: { x: 960, y: 1120 },
  chest: { x: 960, y: 215, id: "bau_tunel", label: "Baú do Túnel de Suprimentos" },
  crystals: [
    { id: "caverna:cristal_oeste", x: 420, y: 430 },
    { id: "caverna:cristal_leste", x: 1500, y: 430 },
    { id: "caverna:cristal_centro", x: 960, y: 880 }
  ],
  guards: [
    { id: "caverna:guarda1", slot: 0, x: 560, y: 900 },
    { id: "caverna:guarda2", slot: 1, x: 1360, y: 900 },
    { id: "caverna:guarda3", slot: 2, x: 560, y: 540 },
    { id: "caverna:guarda4", slot: 3, x: 1360, y: 540 },
    { id: "caverna:guardiao", elite: 0, x: 960, y: 440, hpMult: 1.25 }
  ],
  walls: [
    [240, 980, 520, 40], [1160, 980, 520, 40],
    [240, 640, 460, 40], [1220, 640, 460, 40],
    [700, 320, 180, 40], [1040, 320, 180, 40],
    [620, 360, 40, 240], [1260, 360, 40, 240],
    [300, 300, 64, 90], [1556, 300, 64, 90],
    [300, 1120, 64, 90], [1556, 1120, 64, 90],
    [860, 760, 200, 36]
  ]
};

function fase3On() {
  return !!(exploreActive && EXPLORE && EXPLORE.mapIdx === 1);
}
function fase3InCave() {
  return !!(fase3On() && EXPLORE.layer === "cave");
}
function fase3State(sv) {
  sv = sv || exploreSave(1);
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
/* geometria exclusiva + estado destruído persistido (só Mapa 1) */
function fase3BuildSurface() {
  fase3TagObstacles();
  if (!fase3On()) return;
  var m = EXPLORE.def.map;
  FASE3_SURFACE_GEO.forEach(function (g) {
    var extra = { c1: m.prop, c2: m.prop2, c3: m.accent };
    if (g[0]) { extra.destructible = false; extra.maxHp = 0; extra.hp = 0; }
    addOb(g[1] === "cover" ? "struct" : g[1], g[2], g[3], g[4], g[5], extra);
  });
  fase3TagObstacles();
  var destroyed = fase3State().destroyed;
  obstacles.forEach(function (o) {
    if (destroyed.indexOf(o.exploreId) >= 0) { o.dead = true; o.hp = 0; }
  });
  buildObstacleGrid();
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
      "✦ Cristal de suprimento: +" + coins + " moedas · +" + dust + " Poeira",
      "#7dd8ff", 15);
    updateHUD();
  }
}

/* ---- persistência de posição exata + camada ---- */
function fase3PersistPos() {
  if (!fase3On()) return;
  var sv = exploreSave(1), f = fase3State(sv), p = G.player;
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

/* ---- transição superfície <-> caverna ---- */
function fase3StashSurface() {
  EXPLORE.surfaceStash = {
    obstacles: obstacles, hazards: G.hazards, enemies: G.enemies,
    projectiles: G.projectiles, shots: G.shots, pickups: G.pickups,
    debris: G.debris, decor: decor, w: EXPLORE_W, h: EXPLORE_H
  };
}
function fase3BuildCave() {
  var f = fase3State(), m = EXPLORE.def.map;
  obstacles = [];
  FASE3_CAVE.walls.forEach(function (w) {
    addOb("rock", w[0], w[1], w[2], w[3],
      { c1: "#4a4038", c2: "#66584a", c3: m.accent,
        destructible: false, maxHp: 0, hp: 0 });
  });
  FASE3_CAVE.crystals.forEach(function (cr) {
    var o = addOb("crystal", cr.x - 32, cr.y - 32, 64, 64,
      { c1: "#2c5c66", c2: "#57c7b8", c3: "#b8fff2" });
    o.exploreId = cr.id; o.caveCrystal = true;
    if (f.destroyed.indexOf(cr.id) >= 0) { o.dead = true; o.hp = 0; }
  });
  /* caixas de suprimento do túnel (destrutíveis, ids próprios) */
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
  FASE3_CAVE.guards.forEach(function (gd) {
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
  var sv = exploreSave(1), f = fase3State(sv);
  if (G.eventDirector && G.eventDirector.active &&
      typeof cancelDynamicEvent === "function")
    cancelDynamicEvent("entrou no túnel", true);
  fase3StashSurface();
  EXPLORE.layer = "cave";
  EXPLORE_W = FASE3_CAVE.w; EXPLORE_H = FASE3_CAVE.h;
  WORLD.w = FASE3_CAVE.w; WORLD.h = FASE3_CAVE.h;
  groundCache = null; exploreChunks = {}; exploreChunkOrder = [];
  fase3BuildCave();
  var dest = opts.at || (f.cavePos && opts.restore ? f.cavePos : FASE3_CAVE.spawn);
  G.player.x = dest.x; G.player.y = dest.y;
  if (collides(G.player.x, G.player.y, G.player.r)) {
    G.player.x = FASE3_CAVE.spawn.x; G.player.y = FASE3_CAVE.spawn.y;
  }
  cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
  clampCam(true);
  var first = !f.caveFound;
  f.caveFound = true;
  fase3PersistPos();
  if (!opts.silent) {
    showBanner("▼ " + FASE3_CAVE_ENTRY.name,
      first ? "Subterrâneo descoberto · cristais de suprimento brilham no escuro"
            : "O ar fica frio e úmido · a saída é a luz atrás de você");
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
  if (G.eventDirector && G.eventDirector.active &&
      typeof cancelDynamicEvent === "function")
    cancelDynamicEvent("saiu do túnel", true);
  /* inimigos vivos da caverna somem com a camada; derrotados já salvos */
  G.enemies.slice().forEach(function (e) { enemyPool.push(e); });
  fase3RestoreSurface();
  if (!opts.keepPlayerPos) {
    G.player.x = FASE3_CAVE_ENTRY.x; G.player.y = FASE3_CAVE_ENTRY.y + 115;
    if (collides(G.player.x, G.player.y, G.player.r)) {
      G.player.x = FASE3_CAVE_ENTRY.x; G.player.y = FASE3_CAVE_ENTRY.y + 160;
    }
  }
  cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
  clampCam(true);
  fase3PersistPos();
  if (!opts.silent) {
    showBanner("☀ SUPERFÍCIE", "Você sai do " +
      FASE3_CAVE_ENTRY.name.toLowerCase() + " de volta à Zona Militar");
    AudioSys.tone(523, 0.35, "sine", 0.05, 784);
  }
  exploreDiscoverRegion(true);
  updateHUD();
  return true;
}
/* ao entrar no EXPLORAR do Mapa 1: posição exata/camada salvas voltam */
function fase3OnExploreStart() {
  if (!fase3On()) return;
  EXPLORE.layer = "surface";
  var sv = exploreSave(1), f = fase3State(sv);
  if (f.layer === "cave" || sv.layer === "cave") {
    fase3EnterCave({ restore: true, silent: true });
    return;
  }
  if (sv.pos && !collides(sv.pos.x, sv.pos.y, G.player.r)) {
    G.player.x = sv.pos.x; G.player.y = sv.pos.y;
    cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
    clampCam(true);
    exploreDiscoverRegion(true);
  }
}

/* ---- torre de observação: revela névoa + POIs, salvo permanente ---- */
function fase3RevealFromTower() {
  var sv = exploreSave(1), f = fase3State(sv);
  if (!Array.isArray(sv.cells)) sv.cells = [];
  var seen = {};
  sv.cells.forEach(function (c) { seen[c] = 1; });
  var added = 0;
  for (var gx = Math.floor((FASE3_TOWER.x - FASE3_TOWER_REVEAL_R) / 200);
       gx <= Math.floor((FASE3_TOWER.x + FASE3_TOWER_REVEAL_R) / 200); gx++)
    for (var gy = Math.floor((FASE3_TOWER.y - FASE3_TOWER_REVEAL_R) / 200);
         gy <= Math.floor((FASE3_TOWER.y + FASE3_TOWER_REVEAL_R) / 200); gy++) {
      if (gx < 0 || gy < 0 || gx * 200 > EXPLORE_W || gy * 200 > EXPLORE_H)
        continue;
      var cx = gx * 200 + 100, cy = gy * 200 + 100;
      if (Math.hypot(cx - FASE3_TOWER.x, cy - FASE3_TOWER.y) >
          FASE3_TOWER_REVEAL_R) continue;
      var id = gy * 64 + gx;
      if (!seen[id]) { sv.cells.push(id); seen[id] = 1; added++; }
    }
  var pois = [];
  EXPLORE_CHESTS.forEach(function (ch) { pois.push(["chest:" + ch.id, ch.x, ch.y]); });
  EXPLORE_RESTS.forEach(function (r) { pois.push(["rest:" + r.id, r.x, r.y]); });
  EXPLORE_LORE.forEach(function (l) { pois.push(["lore:" + l.id, l.x, l.y]); });
  pois.push(["cave:tunel", FASE3_CAVE_ENTRY.x, FASE3_CAVE_ENTRY.y]);
  pois.push(["gate:" + EXPLORE.def.shortcutId,
    EXPLORE.def.gatePoint.x, EXPLORE.def.gatePoint.y]);
  var newPois = 0;
  pois.forEach(function (poi) {
    if (Math.hypot(poi[1] - FASE3_TOWER.x, poi[2] - FASE3_TOWER.y) <=
        FASE3_TOWER_REVEAL_R + 200 &&
        f.revealedPois.indexOf(poi[0]) < 0) {
      f.revealedPois.push(poi[0]); newPois++;
    }
  });
  return { cells: added, pois: newPois };
}
function fase3ActivateTower() {
  var f = fase3State();
  var first = !f.tower;
  f.tower = true;
  var rev = fase3RevealFromTower();
  fase3PersistPos();
  burst(FASE3_TOWER.x, FASE3_TOWER.y - 150, 30,
    ["#ffd166", "#57c7b8", "#fff3dd"], 170, 0.9, 5);
  AudioSys.objective();
  if (first) {
    var dust = awardDust(2, "exploracao-torre");
    showBanner("▲ " + FASE3_TOWER.name,
      "Névoa revelada ao redor · " + rev.pois +
      " pontos de interesse marcados no mapa · +" + dust + " de Poeira");
  } else {
    showBanner("▲ " + FASE3_TOWER.name,
      "A vista continua a mesma: névoa e pontos já revelados no mapa 🗺");
  }
  updateHUD();
}

/* ---- interação (superfície e caverna) ---- */
function fase3NearestInteract(consider) {
  if (!fase3On()) return;
  if (EXPLORE.layer === "cave") {
    consider("caveExit", null, FASE3_CAVE.entry.x, FASE3_CAVE.entry.y, "SAIR");
    if (!fase3State().caveChest)
      consider("caveChest", FASE3_CAVE.chest, FASE3_CAVE.chest.x,
        FASE3_CAVE.chest.y, "ABRIR");
    return;
  }
  consider("caveEntry", null, FASE3_CAVE_ENTRY.x, FASE3_CAVE_ENTRY.y, "ENTRAR");
  consider("tower", null, FASE3_TOWER.x, FASE3_TOWER.y + 55, "OBSERVAR");
}
function fase3Interact(it) {
  if (!fase3On() || !it) return false;
  if (it.kind === "caveEntry") { fase3EnterCave(); return true; }
  if (it.kind === "caveExit") { fase3ExitCave(); return true; }
  if (it.kind === "tower") { fase3ActivateTower(); return true; }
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
    burst(FASE3_CAVE.chest.x, FASE3_CAVE.chest.y - 10, 30,
      ["#ffd166", "#57c7b8", "#fff3dd"], 160, 0.9, 5);
    showBanner("▣ " + FASE3_CAVE.chest.label.toUpperCase(),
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
    toast("♟ <b>Guardião do túnel derrotado.</b> O baú de suprimentos está livre — e ele não volta.");
  return true;
}

/* ---- desenho: superfície ---- */
function fase3DrawChunkOverlay(cx, cy) {
  if (!EXPLORE || EXPLORE.mapIdx !== 1) return;
  var x1 = cx + EXPLORE_CHUNK_W, y1 = cy + EXPLORE_CHUNK_H;
  function near(x, y, r) {
    return x > cx - r && x < x1 + r && y > cy - r && y < y1 + r;
  }
  /* trincheiras: faixas de terra remexida */
  if (near(1650, 3050, 420)) {
    R(1440, 2840, 440, 470, "rgba(70,48,28,.35)");
    for (var i = 0; i < 14; i++)
      R(1460 + seeded(i * 3.3) * 400, 2860 + seeded(i * 7.1) * 420,
        46, 8, "rgba(40,26,14,.5)");
  }
  /* pátio de veículos: vagas marcadas no concreto */
  if (near(3850, 3080, 560)) {
    R(3380, 2780, 980, 560, "rgba(52,54,58,.30)");
    ctx.strokeStyle = "rgba(255,233,196,.35)"; ctx.lineWidth = 4;
    for (var vx = 3420; vx < 4320; vx += 150) {
      ctx.beginPath(); ctx.moveTo(vx, 2800); ctx.lineTo(vx, 3320); ctx.stroke();
    }
  }
  /* boca do túnel: sombra da entrada no chão */
  if (near(FASE3_CAVE_ENTRY.x, FASE3_CAVE_ENTRY.y, 260)) {
    ctx.fillStyle = "rgba(8,6,10,.85)";
    ctx.beginPath();
    ctx.ellipse(FASE3_CAVE_ENTRY.x, FASE3_CAVE_ENTRY.y - 6, 74, 40, 0, 0,
      Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.55)"; ctx.lineWidth = 4; ctx.stroke();
  }
}
function fase3PushDrawItems(vis) {
  if (!fase3On()) return;
  if (EXPLORE.layer === "cave") {
    if (vis(FASE3_CAVE.entry.x, FASE3_CAVE.entry.y))
      pushDrawItem(FASE3_CAVE.entry.y + 14, "explore",
        { kind: "caveExit", ref: FASE3_CAVE.entry });
    if (vis(FASE3_CAVE.chest.x, FASE3_CAVE.chest.y))
      pushDrawItem(FASE3_CAVE.chest.y + 14, "explore",
        { kind: "caveChest", ref: FASE3_CAVE.chest,
          opened: fase3State().caveChest });
    return;
  }
  if (vis(FASE3_CAVE_ENTRY.x, FASE3_CAVE_ENTRY.y))
    pushDrawItem(FASE3_CAVE_ENTRY.y + 30, "explore",
      { kind: "caveEntry", ref: FASE3_CAVE_ENTRY });
  if (vis(FASE3_TOWER.x, FASE3_TOWER.y))
    pushDrawItem(FASE3_TOWER.y + 46, "explore",
      { kind: "tower", ref: FASE3_TOWER, active: fase3State().tower });
}
function fase3DrawItem(it) {
  var t = G.time, p = G.player;
  if (it.kind === "tower") {
    var x = it.ref.x, y = it.ref.y;
    shadow(x, y + 48, 70);
    /* pernas + plataforma + cabine + farol */
    R(x - 44, y - 120, 12, 168, "#5b3a22"); R(x + 32, y - 120, 12, 168, "#5b3a22");
    R(x - 44, y - 60, 88, 9, "#6b4426"); R(x - 44, y + 4, 88, 9, "#6b4426");
    ctx.strokeStyle = "#4a2f1a"; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 38, y + 44); ctx.lineTo(x + 38, y - 116);
    ctx.moveTo(x + 38, y + 44); ctx.lineTo(x - 38, y - 116);
    ctx.stroke();
    R(x - 58, y - 138, 116, 14, "#7a4f2c");
    R(x - 48, y - 196, 96, 60, "#8a8f6a");
    R(x - 48, y - 196, 96, 12, "#6e7257");
    R(x - 34, y - 176, 26, 24, it.active ? "#ffd166" : "#14100c");
    R(x + 8, y - 176, 26, 24, "#14100c");
    R(x - 56, y - 214, 112, 16, "#a84a33");
    R(x - 3, y - 238, 6, 26, "#5b3a22");
    var blink = it.active && Math.sin(t * 4) > 0;
    R(x - 7, y - 250, 14, 14, blink ? "#fff3dd" : "#ffd166");
    if (Math.hypot(p.x - x, p.y - y) < 420)
      label(x, y - 272, "▲ " + FASE3_TOWER.name +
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
      label(ex, ey - 128, "▼ " + FASE3_CAVE_ENTRY.name + " — entrar");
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
    R(ch.x - 28, ch.y - 12, 56, 28, it.opened ? "#5c4a3a" : "#4a5c66");
    R(ch.x - 28, ch.y - 23, 56, 12, it.opened ? "#4a3a2c" : "#2c5c66");
    R(ch.x - 4, ch.y - 16, 8, 16, it.opened ? "#8d8478" : "#7dd8ff");
    if (!it.opened && Math.hypot(p.x - ch.x, p.y - ch.y) < 360)
      label(ch.x, ch.y - 44, "▣ " + ch.label.toUpperCase());
    return true;
  }
  return false;
}

/* ---- desenho: caverna (chão, escuridão, minimapa) ---- */
function fase3DrawCaveGround() {
  R(RC.x - 400, RC.y - 400, proj25ViewW() + 800, proj25ViewH() + 800, "#17131c");
  R(0, 0, FASE3_CAVE.w, FASE3_CAVE.h, "#2a2432");
  var t = 64;
  var tx0 = Math.max(0, Math.floor(RC.x / t) * t);
  var ty0 = Math.max(0, Math.floor(RC.y / t) * t);
  for (var tx = tx0; tx < Math.min(FASE3_CAVE.w, RC.x + proj25ViewW() + t); tx += t)
    for (var ty = ty0; ty < Math.min(FASE3_CAVE.h, RC.y + proj25ViewH() + t); ty += t) {
      if (((tx / t) + (ty / t)) % 2 === 0) R(tx, ty, t, t, "#332b3d");
      var s1 = seeded(tx * 1.3 + ty * 0.7);
      R(tx + 10 + s1 * 40, ty + 14 + seeded(ty) * 36, 7, 4, "rgba(120,105,140,.45)");
    }
  /* trilho de suprimento da entrada até a câmara do baú */
  R(FASE3_CAVE.w / 2 - 46, 240, 92, FASE3_CAVE.h - 240, "rgba(90,70,50,.45)");
  for (var ry = 260; ry < FASE3_CAVE.h - 60; ry += 56) {
    R(FASE3_CAVE.w / 2 - 40, ry, 80, 8, "rgba(40,28,16,.6)");
  }
  /* estalagmites decorativas fora das rotas */
  for (var i = 0; i < 36; i++) {
    var gx = 90 + seeded(i * 5.1) * (FASE3_CAVE.w - 180);
    var gy = 90 + seeded(i * 9.3) * (FASE3_CAVE.h - 180);
    if (gx < RC.x - 60 || gx > RC.x + proj25ViewW() + 60 ||
        gy < RC.y - 60 || gy > RC.y + proj25ViewH() + 60) continue;
    R(gx - 10, gy - 26, 20, 26, "#453a52");
    R(gx - 5, gy - 40, 10, 16, "#57496b");
  }
}
function fase3DrawCaveDarkness() {
  var p = G.player;
  var sp = worldToScreen(p.x, p.y);
  var rad = Math.max(view.w, view.h) * 0.62;
  var grad = ctx.createRadialGradient(sp.x, sp.y, rad * 0.22, sp.x, sp.y, rad);
  grad.addColorStop(0, "rgba(6,4,12,0)");
  grad.addColorStop(0.55, "rgba(6,4,12,.42)");
  grad.addColorStop(1, "rgba(6,4,12,.88)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  /* brilho dos cristais vivos atravessa o escuro */
  FASE3_CAVE.crystals.forEach(function (cr) {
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
  var g = cv.getContext("2d"), W = cv.width, H = cv.height;
  var sx = W / FASE3_CAVE.w, sy = H / FASE3_CAVE.h;
  g.fillStyle = "rgba(14,10,18,.94)"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#453a52";
  FASE3_CAVE.walls.forEach(function (w) {
    g.fillRect(w[0] * sx, w[1] * sy, w[2] * sx, Math.max(3, w[3] * sy));
  });
  g.fillStyle = "#7dd8ff";
  FASE3_CAVE.crystals.forEach(function (cr) {
    if (fase3State().destroyed.indexOf(cr.id) >= 0) return;
    g.beginPath(); g.arc(cr.x * sx, cr.y * sy, 5, 0, Math.PI * 2); g.fill();
  });
  if (!fase3State().caveChest) {
    g.fillStyle = "#ffd166";
    g.fillRect(FASE3_CAVE.chest.x * sx - 6, FASE3_CAVE.chest.y * sy - 5, 12, 10);
  }
  g.fillStyle = "#ffe9c4"; g.font = "800 17px Sora, sans-serif";
  g.textAlign = "left"; g.fillText("▼ TÚNEL", 8, 22);
  var p = G.player;
  g.fillStyle = "#fff3dd";
  g.beginPath(); g.arc(p.x * sx, p.y * sy, 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#c93a2b"; g.lineWidth = 3; g.stroke();
}
function fase3AddLights(add) {
  if (!fase3On()) return false;
  if (EXPLORE.layer === "cave") {
    add(G.player.x, G.player.y - 30, 300, "255,190,110", 0.9, 210);
    FASE3_CAVE.crystals.forEach(function (cr, i) {
      if (fase3State().destroyed.indexOf(cr.id) < 0)
        add(cr.x, cr.y - 20, 190, "125,216,255", 0.85, 220 + i);
    });
    add(FASE3_CAVE.entry.x, FASE3_CAVE.entry.y - 40, 220,
      "255,233,196", 0.8, 230);
    return true;
  }
  if (fase3State().tower)
    add(FASE3_TOWER.x, FASE3_TOWER.y - 240, 200, "255,209,102", 0.8, 240);
  return false;
}

/* ---- hooks de teste declarados ---- */
window.__fase3 = {
  state: function () {
    if (!EXPLORE) return { active: false };
    var sv = exploreSave(EXPLORE.mapIdx);
    return { active: fase3On(), mapIdx: EXPLORE.mapIdx,
      layer: EXPLORE.layer || "surface",
      world: [WORLD.w, WORLD.h], exploreWorld: [EXPLORE_W, EXPLORE_H],
      player: [Math.round(G.player.x), Math.round(G.player.y)],
      obstacles: obstacles.length,
      enemies: G.enemies.filter(function (e) { return !e.dead; }).length,
      scale: exploreScale(EXPLORE.mapIdx),
      fase3: fase3On() ? JSON.parse(JSON.stringify(fase3State())) : null,
      cells: (sv.cells || []).length,
      pos: sv.pos || null };
  },
  enterCave: function () { return fase3EnterCave(); },
  exitCave: function () { return fase3ExitCave(); },
  activateTower: function () { fase3ActivateTower(); return fase3State().tower; },
  teleport: function (x, y) {
    G.player.x = x; G.player.y = y; clampCam(true);
    exploreUpdateInteract();
    return [x, y, EXPLORE.interact ? EXPLORE.interact.kind : null];
  },
  interact: function () { exploreUpdateInteract(); exploreInteract();
    return EXPLORE.layer || "surface"; },
  collidesAt: function (x, y, r) { return collides(x, y, r || 16); },
  scale: exploreScale,
  caveFlood: function () {
    var cell = 40, gw = Math.floor(FASE3_CAVE.w / cell),
      gh = Math.floor(FASE3_CAVE.h / cell);
    var seen = new Uint8Array(gw * gh), queue = [];
    var sx = Math.floor(FASE3_CAVE.spawn.x / cell),
      sy = Math.floor(FASE3_CAVE.spawn.y / cell);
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
    var out = { chest: reach(FASE3_CAVE.chest.x, FASE3_CAVE.chest.y),
      exit: reach(FASE3_CAVE.entry.x, FASE3_CAVE.entry.y),
      crystals: {}, guards: {} };
    FASE3_CAVE.crystals.forEach(function (cr) {
      out.crystals[cr.id] = reach(cr.x, cr.y);
    });
    FASE3_CAVE.guards.forEach(function (gd) {
      out.guards[gd.id] = reach(gd.x, gd.y);
    });
    return out;
  }
};
