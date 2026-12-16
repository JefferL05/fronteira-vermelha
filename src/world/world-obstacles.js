/* ---------------- Mundo / obstáculos ---------------- */
function seeded(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
var obstacles = [];
var currentBiome = 1;
var obstacleGrid = {}, obstacleStamp = 0;
/* ===== Destruição de cenário (plano 15 mapas, etapa 2) =====
   Todo obstáculo sólido tem vida estrutural e 4 estados derivados dela:
   0 intacto · 1 danificado (<=66%) · 2 muito danificado (<=33%, aviso de
   colapso) · 3 destruído (sem colisão: cobertura some e a rota abre).
   Consequências táticas reais por tipo: barril/depósito/cristal explodem
   (dano nos dois lados + cadeia), estrutura/pilar viram destroço que
   machuca quem pisa (hazard), caixa pode render moeda. Jogador (arco e
   estilingue), inimigos pesados/investidores e chefes danificam. O nó
   recomeça com o cenário restaurado (buildWorld a cada setupArena). */
var DESTRUCTIBLE_DEFS = {
  crate:  { hp: 34,  label: "caixa",     coinChance: 0.45 },
  barrel: { hp: 26,  label: "barril",    explosive: 92,  explDmg: 20, explEnemyDmg: 40 },
  depot:  { hp: 90,  label: "depósito",  explosive: 150, explDmg: 26, explEnemyDmg: 70 },
  crystal:{ hp: 55,  label: "cristal",   explosive: 110, explDmg: 18, explEnemyDmg: 55 },
  struct: { hp: 150, label: "estrutura", rubble: true },
  pillar: { hp: 190, label: "pilar",     rubble: true },
  machine:{ hp: 170, label: "máquina",   rubble: true },
  root:   { hp: 110, label: "raiz",      rubble: false },
  iceblock:{ hp: 120, label: "bloco de gelo", rubble: false },
  wall:   { hp: 170, label: "muro",      rubble: true },
  stall:  { hp: 140, label: "barraca",   rubble: true },
  tree:   { hp: 120, label: "árvore",    rubble: false },
  log:    { hp: 95,  label: "tronco",    rubble: false },
  rock:   { hp: 210, label: "pedra",     rubble: true },
  cactus: { hp: 45,  label: "cacto",     rubble: false },
  well:   { hp: 260, label: "poço",      rubble: true }
};
function destructState(o) {
  if (!o.maxHp) return 0;
  if (o.hp <= 0) return 3;
  var f = o.hp / o.maxHp;
  return f <= 0.33 ? 2 : f <= 0.66 ? 1 : 0;
}
function addOb(type, x, y, w, h, extra) {
  var o = { type: type, x: x, y: y, w: w, h: h };
  var def = DESTRUCTIBLE_DEFS[type];
  if (def) { o.maxHp = o.hp = def.hp; o.destructible = true; }
  if (extra) for (var k in extra) o[k] = extra[k];
  if (o.hpMult && o.maxHp) o.maxHp = o.hp = Math.round(o.maxHp * o.hpMult);
  obstacles.push(o);
  return o;
}
function obstacleAt(x, y, r) {
  for (var i = 0; i < obstacles.length; i++) {
    var o = obstacles[i];
    if (o.dead || o.type === "water") continue;
    var nx = Math.max(o.x, Math.min(x, o.x + o.w));
    var ny = Math.max(o.y, Math.min(y, o.y + o.h));
    if (Math.hypot(x - nx, y - ny) < (r || 4)) return o;
  }
  return null;
}
var DEBRIS_CAP = 42;
function damageObstacle(o, dmg, source) {
  if (!o || o.dead || !o.destructible || dmg <= 0) return false;
  var before = destructState(o);
  o.hp -= dmg;
  o.flash = 0.16;
  var cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  if (o.hp > 0) {
    if (typeof AudioSys !== "undefined" && AudioSys.hitObstacle)
      AudioSys.hitObstacle(o.type);
    var after = destructState(o);
    if (typeof burst === "function")
      burst(cx, cy, after > before ? 12 : 5,
        [o.c2 || "#c9a06b", o.c1 || "#8a5f34", "#e2c491"], 110, 0.45, 4);
    if (after === 2 && before < 2 && typeof floater === "function") {
      floater(cx, o.y - 18, "⚠ " + (DESTRUCTIBLE_DEFS[o.type].label) +
        " vai cair!", "#ffb37a", 14);
      if (typeof AudioSys !== "undefined") AudioSys.tone(220, 0.16, "sawtooth", 0.05, 140);
    }
    return false;
  }
  /* destruído: colisão some na hora (collides ignora o.dead) */
  o.hp = 0; o.dead = true;
  if (typeof fase3OnObstacleDestroyed === "function")
    fase3OnObstacleDestroyed(o);
  var def = DESTRUCTIBLE_DEFS[o.type];
  if (G) {
    G.debris = G.debris || [];
    G.debris.push({ x: o.x, y: o.y, w: o.w, h: o.h, type: o.type,
      c1: o.c1, c2: o.c2, seed: Math.random() * 9 });
    while (G.debris.length > DEBRIS_CAP) G.debris.shift();
    if (def.rubble) addHazard(cx, cy + o.h * 0.2, Math.max(o.w, o.h) * 0.52,
      "rubble", 9999, 4);
  }
  if (typeof burst === "function")
    burst(cx, cy, 26, [o.c2 || "#c9a06b", o.c1 || "#8a5f34", "#e2c491", "#5b3a22"],
      180, 0.7, 5);
  if (typeof addShake === "function") addShake(def.explosive ? 7 : 3.5);
  if (typeof AudioSys !== "undefined") AudioSys.slam();
  if (typeof floater === "function")
    floater(cx, o.y - 16, "✸ " + def.label + " destruído — caminho aberto",
      "#ffd166", 13);
  if (def.coinChance && Math.random() < def.coinChance &&
      typeof addPickup === "function")
    addPickup("coin", cx, cy, 1);
  if (o.missionTarget && G && G.mission) {
    G.mission.structuresLeft = Math.max(0, (G.mission.structuresLeft || 1) - 1);
    if (typeof floater === "function")
      floater(cx, o.y - 40, "Estrutura derrubada! Restam " +
        G.mission.structuresLeft, "#7dd8ff", 16);
    if (typeof AudioSys !== "undefined") AudioSys.objective();
  }
  if (def.explosive) explodeObstacle(o, def);
  if (typeof updateHUD === "function") updateHUD();
  return true;
}
function explodeObstacle(o, def) {
  var cx = o.x + o.w / 2, cy = o.y + o.h / 2, r = def.explosive;
  if (typeof AudioSys !== "undefined") AudioSys.explosion();
  if (typeof burst === "function")
    burst(cx, cy, 40, ["#ff8a3d", "#e06a1e", "#ffd166", "#5b3a22"], 250, 0.8, 6);
  if (G) addHazard(cx, cy, r * 0.55, "fire", 3.2, 6);
  var p = G && G.player;
  if (p && !p.dead && Math.hypot(p.x - cx, p.y - cy) < r + p.r * 0.4 &&
      typeof damagePlayer === "function")
    damagePlayer(def.explDmg, Math.atan2(p.y - cy, p.x - cx), null);
  if (G && typeof damageEnemy === "function")
    G.enemies.slice().forEach(function (e) {
      if (!e.dead && Math.hypot(e.x - cx, e.y - cy) < r + e.r * 0.4)
        damageEnemy(e, e.type === "boss" ? Math.round(def.explEnemyDmg * 0.6)
          : def.explEnemyDmg, Math.atan2(e.y - cy, e.x - cx), 0, "explosion");
    });
  /* cadeia: explosão danifica o cenário vizinho (depósitos em sequência) */
  obstacles.slice().forEach(function (o2) {
    if (o2 === o || o2.dead || !o2.destructible) return;
    var d = Math.hypot(o2.x + o2.w / 2 - cx, o2.y + o2.h / 2 - cy);
    if (d < r + Math.max(o2.w, o2.h) * 0.4)
      damageObstacle(o2, Math.round(70 * (1 - d / (r * 1.4))), "explosion");
  });
}
/* inimigo pesado/investidor/chefe atropelando: dano estrutural em área */
function smashObstacles(e, power, radiusAdd) {
  var smashed = 0;
  obstacles.slice().forEach(function (o) {
    if (o.dead || !o.destructible) return;
    var nx = Math.max(o.x, Math.min(e.x, o.x + o.w));
    var ny = Math.max(o.y, Math.min(e.y, o.y + o.h));
    if (Math.hypot(e.x - nx, e.y - ny) < e.r + (radiusAdd || 12)) {
      if (damageObstacle(o, power, e)) smashed++;
    }
  });
  return smashed;
}
function damageObstaclesInRadius(x, y, r, dmg, source) {
  var n = 0;
  obstacles.slice().forEach(function (o) {
    if (o.dead || !o.destructible) return;
    var d = Math.hypot(o.x + o.w / 2 - x, o.y + o.h / 2 - y);
    if (d < r + Math.max(o.w, o.h) * 0.35)
      if (damageObstacle(o, dmg, source)) n++;
  });
  return n;
}
/* zonas de perigo persistentes do nó (lava, ácido, gás, destroço, gelo...) */
function addHazard(x, y, r, kind, life, dps) {
  if (!G) return null;
  G.hazards = G.hazards || [];
  var hz = { x: x, y: y, r: r, kind: kind, life: life, maxLife: life,
    dps: dps || 6, seed: Math.random() * 9, tickT: 0 };
  G.hazards.push(hz);
  while (G.hazards.length > 48) G.hazards.shift();
  return hz;
}
function buildWorld(biome, node) {
  currentBiome = biome || 1;
  obstacles = [];
  if (currentBiome >= 11 && typeof buildCampaignWorld === "function") {
    buildCampaignWorld(currentBiome - 10, node);
    buildObstacleGrid();
    return;
  }
  if (currentBiome === 2) {
    /* Mata e Rio: rio vertical com ponte central; troncos, pedras e árvores */
    addOb("water", 728, 44, 144, 476); addOb("water", 728, 680, 144, 476);
    addOb("tree", 210, 220, 26, 22); addOb("tree", 430, 350, 26, 22); addOb("tree", 250, 820, 26, 22);
    addOb("tree", 520, 940, 26, 22); addOb("tree", 1050, 260, 26, 22); addOb("tree", 1330, 430, 26, 22);
    addOb("tree", 1080, 880, 26, 22); addOb("tree", 1360, 940, 26, 22); addOb("tree", 610, 180, 26, 22);
    addOb("tree", 960, 1010, 26, 22);
    addOb("log", 330, 540, 150, 34); addOb("log", 1120, 620, 150, 34);
    addOb("log", 470, 720, 34, 150); addOb("log", 1090, 330, 34, 140);
    addOb("rock", 560, 430, 52, 34); addOb("rock", 990, 760, 52, 34);
    addOb("rock", 180, 980, 52, 34); addOb("rock", 1390, 170, 52, 34);
    addOb("crate", 350, 250, 44, 44); addOb("crate", 1190, 950, 44, 44);
    addOb("barrel", 620, 820, 34, 34); addOb("barrel", 940, 430, 34, 34);
    buildObstacleGrid();
    return;
  }
  // barracas de feira e muros de adobe
  addOb("stall", 300, 250, 150, 54); addOb("stall", 1150, 250, 150, 54);
  addOb("stall", 300, 900, 150, 54); addOb("stall", 1150, 900, 150, 54);
  addOb("wall", 545, 210, 150, 34); addOb("wall", 905, 210, 150, 34);
  addOb("wall", 545, 960, 150, 34); addOb("wall", 905, 960, 150, 34);
  addOb("wall", 180, 520, 34, 170); addOb("wall", 1386, 520, 34, 170);
  // caixas e barris
  addOb("crate", 520, 420, 44, 44); addOb("crate", 564, 428, 38, 38); addOb("crate", 1036, 420, 44, 44);
  addOb("crate", 520, 740, 44, 44); addOb("crate", 1036, 740, 44, 44); addOb("crate", 1080, 748, 38, 38);
  addOb("barrel", 700, 470, 34, 34); addOb("barrel", 866, 470, 34, 34);
  addOb("barrel", 700, 700, 34, 34); addOb("barrel", 866, 700, 34, 34);
  // poço central
  addOb("well", 756, 556, 88, 72);
  // árvores, cactos e pedras (colisão no tronco/base)
  addOb("tree", 240, 400, 26, 22); addOb("tree", 1334, 400, 26, 22);
  addOb("tree", 240, 790, 26, 22); addOb("tree", 1334, 790, 26, 22);
  addOb("tree", 800, 330, 26, 22);
  addOb("cactus", 470, 600, 22, 20); addOb("cactus", 1108, 600, 22, 20);
  addOb("cactus", 620, 830, 22, 20); addOb("cactus", 958, 350, 22, 20);
  addOb("rock", 492, 168, 46, 30); addOb("rock", 1062, 1002, 46, 30);
  addOb("rock", 1062, 168, 46, 30); addOb("rock", 492, 1002, 46, 30);
  buildObstacleGrid();
}
buildWorld();

var decor = [];
(function () {
  for (var i = 0; i < 260; i++) {
    decor.push({
      x: 60 + seeded(i * 3 + 1) * (WORLD.w - 120),
      y: 60 + seeded(i * 3 + 2) * (WORLD.h - 120),
      kind: Math.floor(seeded(i * 3 + 3) * 4), s: 0.7 + seeded(i * 7) * 0.8
    });
  }
})();

/* Obstáculos são fixos: grade própria para a colisão (chamada centenas de
   vezes por quadro na navegação dos inimigos) só testar o que está perto. */
function buildObstacleGrid() {
  obstacleGrid = {};
  var cell = 128;
  obstacles.forEach(function (o) {
    o._stamp = 0;
    var x0 = Math.floor(o.x / cell), x1 = Math.floor((o.x + o.w) / cell);
    var y0 = Math.floor(o.y / cell), y1 = Math.floor((o.y + o.h) / cell);
    for (var cx = x0; cx <= x1; cx++) for (var cy = y0; cy <= y1; cy++) {
      var k = cx + "," + cy;
      (obstacleGrid[k] || (obstacleGrid[k] = [])).push(o);
    }
  });
}
function collides(x, y, r, ignoreWater) {
  if (x < WORLD.margin + r || x > WORLD.w - WORLD.margin - r ||
      y < WORLD.margin + r || y > WORLD.h - WORLD.margin - r) return true;
  var cell = 128, stamp = ++obstacleStamp;
  var x0 = Math.floor((x - r) / cell), x1 = Math.floor((x + r) / cell);
  var y0 = Math.floor((y - r) / cell), y1 = Math.floor((y + r) / cell);
  for (var cx = x0; cx <= x1; cx++) for (var cy = y0; cy <= y1; cy++) {
    var list = obstacleGrid[cx + "," + cy];
    if (!list) continue;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o.dead) continue; /* destruído: sem colisão, rota aberta */
      if (ignoreWater && o.type === "water") continue;
      if (o._stamp === stamp) continue;
      o._stamp = stamp;
      var nx = Math.max(o.x, Math.min(x, o.x + o.w));
      var ny = Math.max(o.y, Math.min(y, o.y + o.h));
      var dx = x - nx, dy = y - ny;
      if (dx * dx + dy * dy < r * r) return true;
    }
  }
  return false;
}
/* Linha de visão livre entre dois pontos (amostragem a cada ~28px):
   investida/tiro não deve disparar através de poço, muro ou barraca. */
function lineBlocked(x1, y1, x2, y2, r) {
  var d = Math.hypot(x2 - x1, y2 - y1), steps = Math.max(1, Math.floor(d / 28));
  for (var i = 1; i < steps; i++) {
    var f = i / steps;
    if (collides(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, r || 6)) return true;
  }
  return false;
}
/* Fase 4: touro mutante/Alfa investem ATRAVÉS de caixas e barris (eles
   quebram no caminho) — só obstáculo de verdade bloqueia a investida.
   Sem isso o segredo do cercado seria quase impossível de descobrir. */
function lineBlockedExceptDestructible(x1, y1, x2, y2, r) {
  var d = Math.hypot(x2 - x1, y2 - y1), steps = Math.max(1, Math.floor(d / 24));
  r = r || 6;
  for (var i = 1; i < steps; i++) {
    var f = i / steps;
    var x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f;
    if (x < WORLD.margin + r || x > WORLD.w - WORLD.margin - r ||
        y < WORLD.margin + r || y > WORLD.h - WORLD.margin - r) return true;
    for (var j = 0; j < obstacles.length; j++) {
      var o = obstacles[j];
      if (o.dead) continue;
      if (o.type === "crate" || o.type === "barrel") continue;
      var nx = Math.max(o.x, Math.min(x, o.x + o.w));
      var ny = Math.max(o.y, Math.min(y, o.y + o.h));
      var dx = x - nx, dy = y - ny;
      if (dx * dx + dy * dy < r * r) return true;
    }
  }
  return false;
}
function collidesExceptDestructible(x, y, r) {
  if (x < WORLD.margin + r || x > WORLD.w - WORLD.margin - r ||
      y < WORLD.margin + r || y > WORLD.h - WORLD.margin - r) return true;
  for (var i = 0; i < obstacles.length; i++) {
    var o = obstacles[i];
    if (o.dead) continue;
    if (o.type === "crate" || o.type === "barrel") continue;
    var nx = Math.max(o.x, Math.min(x, o.x + o.w));
    var ny = Math.max(o.y, Math.min(y, o.y + o.h));
    var dx = x - nx, dy = y - ny;
    if (dx * dx + dy * dy < r * r) return true;
  }
  return false;
}
function moveEntity(e, dx, dy) {
  /* 2.5D: altura discreta — não sobe penhasco fora de rampa/escada/ponte;
     cair/descer é permitido. Flag desligada: caminho idêntico ao atual. */
  var hOk = (!proj25On() || typeof height25StepOk !== "function")
    ? null : height25StepOk;
  if (!collides(e.x + dx, e.y, e.r) && (!hOk || hOk(e, e.x + dx, e.y))) e.x += dx;
  else e.hitWall = true;
  if (!collides(e.x, e.y + dy, e.r) && (!hOk || hOk(e, e.x, e.y + dy))) e.y += dy;
  else e.hitWall = true;
}

