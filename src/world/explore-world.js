"use strict";
/* ---- transformação do molde canônico por mapa ---- */
function exploreXformPoint(c, x, y) {
  if (c.mir) x = EXPLORE_CANON_W - x;
  if (c.rot === 1) return [EXPLORE_CANON_H - y, x];
  if (c.rot === 2) return [EXPLORE_CANON_W - x, EXPLORE_CANON_H - y];
  if (c.rot === 3) return [y, EXPLORE_CANON_W - x];
  return [x, y];
}
function exploreXformInverse(c, x, y) {
  var px, py;
  if (c.rot === 1) { px = y; py = EXPLORE_CANON_H - x; }
  else if (c.rot === 2) { px = EXPLORE_CANON_W - x; py = EXPLORE_CANON_H - y; }
  else if (c.rot === 3) { px = EXPLORE_CANON_W - y; py = x; }
  else { px = x; py = y; }
  if (c.mir) px = EXPLORE_CANON_W - px;
  return [px, py];
}
function exploreXformRect(c, r) {
  var a = exploreXformPoint(c, r[0], r[1]);
  var b = exploreXformPoint(c, r[0] + r[2], r[1] + r[3]);
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]),
    Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])];
}
function exploreCanonRegionRole(c, x, y) {
  if (y < 1200 && x >= 1350 && x <= 3450) return "boss";
  if (x < 1780 && y < 1780) return "mini";
  if (x >= 3020 && y < 2500) return (c.split === 1 && y >= 1750) ? "extra" : "elite";
  if (x < 1780) return (c.split === 2 && y >= 2650) ? "extra" : "side";
  return "home";
}
function exploreFillNames(idx, text) {
  var m = campaignMap(idx);
  var mini = ENEMIES[m.minibossId] ? ENEMIES[m.minibossId].name : "mini-chefe";
  return String(text)
    .replace(/\{mini\}/g, mini).replace(/\{boss\}/g, m.boss)
    .replace(/\{elite0\}/g, ENEMIES[m.eliteIds[0]].name)
    .replace(/\{elite1\}/g, ENEMIES[m.eliteIds[1]].name);
}
/* perigos persistentes do bioma em coordenadas canônicas:
   [kind, x, y, r, dps, pushX, pushY] */
function exploreCanonHazards(mech) {
  if (mech === "lava") return [["lava", 3900, 1900, 110, 9], ["lava", 2400, 1000, 90, 9],
    ["lava", 700, 2900, 90, 9]];
  if (mech === "gas") return [["acid", 3900, 1900, 110, 7], ["acid", 820, 1000, 90, 7],
    ["acid", 2400, 2900, 90, 7]];
  if (mech === "avalanche") return [["ice", 2400, 2450, 170, 0], ["ice", 3900, 1500, 140, 0],
    ["ice", 820, 820, 120, 0]];
  if (mech === "current") return [["current", 3900, 1500, 190, 0, 1, 0],
    ["current", 1500, 2550, 170, 0, -1, 0], ["current", 2400, 1000, 150, 0, 1, 0]];
  if (mech === "conveyor") return [["conveyor", 2400, 2450, 200, 0, 1, 0],
    ["conveyor", 3900, 1500, 180, 0, -1, 0], ["conveyor", 820, 820, 140, 0, 1, 0]];
  if (mech === "portal") return [["portalA", 1950, 2900, 52, 0],
    ["portalB", 2850, 900, 52, 0]];
  return [];
}
function exploreFrontierHazards(mech, lay) {
  var kind = { lava: ["lava", 9], gas: ["acid", 7], avalanche: ["ice", 0],
    current: ["current", 0], conveyor: ["conveyor", 0],
    portal: ["portalA", 0] }[mech];
  if (!kind) return [];
  /* posicoes autorais por mapa (layout da fronteira) */
  var pts = lay.hazardPts && lay.hazardPts.length === 2 ? lay.hazardPts
    : [{ x: lay.coreW + 1250, y: Math.round(lay.coreH * 0.68) },
       { x: Math.round(lay.coreW * 0.55), y: lay.coreH + 1350 }];
  return [
    { kind: kind[0], x: pts[0].x, y: pts[0].y,
      r: 120, dps: kind[1], push: kind[0] === "current" || kind[0] === "conveyor"
        ? { x: 1, y: 0 } : null },
    { kind: kind[0] === "portalA" ? "portalB" : kind[0],
      x: pts[1].x, y: pts[1].y,
      r: 110, dps: kind[1], push: kind[0] === "current" || kind[0] === "conveyor"
        ? { x: -1, y: 0 } : null }
  ];
}
function exploreMapDef(idx) {
  if (exploreDefCache[idx]) return exploreDefCache[idx];
  var c = EXPLORE_MAP_CONTENT[idx], m = campaignMap(idx);
  var portrait = c.rot % 2 === 1;
  var roles = ["home", "side", "mini", "elite", "boss"];
  if (c.split) roles.push("extra");
  var palette = c.regionColors || [m.accent, m.prop2, m.glow, m.accent, m.glow, m.prop2];
  var regions = roles.map(function (role, i) {
    var rect = EXPLORE_ROLE_RECT[role], label = EXPLORE_ROLE_LABEL[role];
    if (role === "extra" && c.split === 1) { rect = [3020, 1750, 1780, 750]; label = [3900, 2150]; }
    if (role === "extra" && c.split === 2) { rect = [0, 2650, 1780, 950]; label = [820, 3050]; }
    if (role === "elite" && c.split === 1) { rect = [3020, 600, 1780, 1150]; label = [3900, 1400]; }
    if (role === "side" && c.split === 2) { rect = [0, 1450, 1780, 1200]; label = [820, 2300]; }
    var lp = exploreXformPoint(c, label[0], label[1]);
    return { id: role, role: role, bit: 1 << i,
      name: c.regions[i][0], sub: exploreFillNames(idx, c.regions[i][1]),
      rect: exploreXformRect(c, rect), labelAt: lp, color: palette[i] };
  });
  function pt(x, y) { var p = exploreXformPoint(c, x, y); return { x: p[0], y: p[1] }; }
  /* Expansão Mundial: território físico novo a leste/sul do núcleo
     (núcleo nas mesmas coordenadas — save antigo continua válido) */
  var coreW = portrait ? EXPLORE_CANON_H : EXPLORE_CANON_W;
  var coreH = portrait ? EXPLORE_CANON_W : EXPLORE_CANON_H;
  var frontier = exploreFrontierLayout(idx, coreW, coreH);
  var frontierColors = [m.accent, m.glow, m.prop2];
  frontier.regions.forEach(function (r, i) { r.color = frontierColors[i]; });
  regions = regions.concat(frontier.regions);
  var def = {
    idx: idx, content: c, map: m,
    w: frontier.w, h: frontier.h, coreW: coreW, coreH: coreH,
    frontier: frontier,
    regions: regions,
    chests: EXPLORE_CHEST_CANON.map(function (ch, i) {
      var p = pt(ch.x, ch.y);
      return { id: ch.id, x: p.x, y: p.y, kind: ch.kind, coins: ch.coins,
        dust: ch.dust, heal: ch.heal, item: ch.item, label: c.chests[i] };
    }).concat(frontier.chests),
    rests: EXPLORE_REST_CANON.map(function (r, i) {
      var p = pt(r.x, r.y);
      return { id: r.id, x: p.x, y: p.y, name: c.rests[i] };
    }).concat(frontier.rests),
    lore: EXPLORE_LORE_CANON.map(function (l, i) {
      var p = pt(l.x, l.y);
      return { id: l.id, x: p.x, y: p.y, title: c.lore[i][0],
        lines: [exploreFillNames(idx, c.lore[i][1]),
          exploreFillNames(idx, c.lore[i][2])] };
    }).concat(frontier.lore),
    roads: EXPLORE_ROAD_CANON.map(function (r) {
      var a = pt(r[0], r[1]), b = pt(r[2], r[3]);
      return [a.x, a.y, b.x, b.y, r[4]];
    }).concat(frontier.roads)
      .concat(idx === 1 && typeof FASE3_ROADS !== "undefined"
        ? FASE3_ROADS : []),
    hazards: exploreCanonHazards(m.mech).map(function (hz) {
      var p = pt(hz[1], hz[2]);
      var push = null;
      if (hz[5] || hz[6]) {
        var q = exploreXformPoint(c, hz[1] + hz[5] * 100, hz[2] + hz[6] * 100);
        push = { x: (q[0] - p.x) / 100, y: (q[1] - p.y) / 100 };
      }
      return { kind: hz[0], x: p.x, y: p.y, r: hz[3], dps: hz[4], push: push };
    }).concat(exploreFrontierHazards(m.mech, frontier)),
    gatePoint: pt(3160, 2450), gateLever: pt(3152, 2422),
    secretRoom: pt(470, 1400), entry: pt(2400, 3230),
    portalAnchor: pt(1350, 1720), bossCenter: pt(2400, 620),
    miniCenter: pt(820, 820), homeCenter: pt(2400, 2450),
    shortcutId: c.shortcutId || "atalho"
  };
  exploreDefCache[idx] = def;
  return def;
}
function exploreSave(idx) {
  var k = idx || (EXPLORE ? EXPLORE.mapIdx : 1);
  /* piloto 2.5D tem progresso próprio (SAVE.explore25), sem misturar */
  var store = proj25On() ? (SAVE.explore25 || (SAVE.explore25 = {}))
                         : (SAVE.explore || (SAVE.explore = {}));
  if (!store[k]) store[k] = { regions: 0, chests: [], shortcuts: [],
    rests: [], lore: [], miniboss: false, boss: false, marker: null, lastRest: null,
    pos: null, layer: "surface", cells: [], defeated: [], events: {},
    items: null, itemSel: "bomba",
    fase3: { tower: false, caveFound: false, caveChest: false,
      layer: "surface", destroyed: [], caveDefeated: [], revealedPois: [],
      surfacePos: null, cavePos: null } };
  return store[k];
}
function explorePersist() { if (typeof persistSave === "function") persistSave(); }
/* teto de recompensa da sessão de exploração (baú/chefe/rara) */
function exploreCappedCoins(amount) {
  if (!EXPLORE) return amount;
  EXPLORE.rewardCoins = EXPLORE.rewardCoins || 0;
  var cap = (typeof GEN_RULES !== "undefined")
    ? GEN_RULES.exploreRewardCapSession : 500;
  var allowed = Math.max(0, Math.min(amount, cap - EXPLORE.rewardCoins));
  EXPLORE.rewardCoins += allowed;
  return allowed;
}
/* densidade de registros por região (auditoria do respiro, testes) */
function exploreDensityAudit() {
  var counts = {};
  EXPLORE_RECORD_CANON.forEach(function (r) {
    var role = exploreCanonRegionRole(EXPLORE_MAP_CONTENT[1], r[1], r[2]);
    counts[role] = (counts[role] || 0) + 1;
  });
  return counts;
}
function exploreRegionAt(x, y) {
  var def = EXPLORE.def;
  if (x >= def.coreW || y >= def.coreH) {
    for (var fi = 0; fi < def.regions.length; fi++) {
      var fr = def.regions[fi];
      if (fr.role.indexOf("frontier") === 0 &&
          x >= fr.rect[0] && x < fr.rect[0] + fr.rect[2] &&
          y >= fr.rect[1] && y < fr.rect[1] + fr.rect[3]) return fr;
    }
  }
  var cp = exploreXformInverse(def.content, x, y);
  var role = exploreCanonRegionRole(def.content, cp[0], cp[1]);
  for (var i = 0; i < def.regions.length; i++)
    if (def.regions[i].role === role) return def.regions[i];
  return def.regions[0];
}
function exploreRestById(id) {
  for (var i = 0; i < EXPLORE_RESTS.length; i++)
    if (EXPLORE_RESTS[i].id === id) return EXPLORE_RESTS[i];
  return EXPLORE_RESTS[0];
}
function exploreCurrentMapName() {
  return EXPLORE ? campaignMap(EXPLORE.mapIdx).name : "";
}
function exploreCaravanPos(cv) {
  var p = exploreXformPoint(EXPLORE.def.content, cv.t, 3360);
  var q = exploreXformPoint(EXPLORE.def.content, cv.t + cv.dir * 10, 3360);
  cv.x = p[0]; cv.y = p[1];
  cv.angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
}

function startExplore(buildChoice, mapIdx) {
  var idx = Math.max(1, Math.min(15, Math.floor(mapIdx || pendingCampaignMap || 1)));
  var def = exploreMapDef(idx), m = def.map, c = def.content;
  AudioSys.init();
  clearTransientFx();
  resetGame();
  exploreActive = true;
  exploreMapOpen = false;
  EXPLORE_W = def.w; EXPLORE_H = def.h;
  EXPLORE_REGIONS = def.regions;
  EXPLORE_CHESTS = def.chests;
  EXPLORE_RESTS = def.rests;
  EXPLORE_LORE = def.lore;
  WORLD.w = EXPLORE_W; WORLD.h = EXPLORE_H;
  currentBiome = 10 + idx;
  var sv = exploreSave(idx);
  EXPLORE = {
    mapIdx: idx, def: def, time: 0, tod: m.tod, todT: 0, todDur: 240,
    region: null, regionRole: null, sessionRegions: {}, interact: null,
    lore: null, loreIdx: 0, records: [], shellT: 3.5, shellZones: [],
    portalT: 70, portalAnnounced: false,
    caravan: { t: 1500, x: 0, y: 0, dir: 1, speed: 52, bellT: 4,
      stopped: false, angle: 0 },
    gateOpen: sv.shortcuts.indexOf(def.shortcutId) >= 0,
    secretOpen: false, deaths: 0, killsSession: 0,
    layer: "surface", surfaceStash: null, fase3SaveT: 4,
    lastRestId: sv.lastRest || "descanso_base",
    hudT: 0, regionBannerT: 0
  };
  exploreCaravanPos(EXPLORE.caravan);
  exploreBuildWorld();
  /* mecânica ambiental do bioma presente na exploração (o Mapa 1 mantém
     o bombardeio do piloto, restrito ao Campo Minado) */
  if (idx > 1) {
    G.env = { mech: m.mech, mapIdx: idx, t: 9, zones: [], gustT: 0,
      gustDir: 1, rock: null, shrinkR: 900, portalCd: 0, announced: true,
      explore: true, centerX: def.bossCenter.x, centerY: def.bossCenter.y };
  }
  if (!exploreSavedDecor) exploreSavedDecor = decor;
  decor = [];
  for (var di = 0; di < 2000; di++) {
    decor.push({ x: 60 + seeded(di * 3.1 + idx * 17) * (EXPLORE_W - 120),
      y: 60 + seeded(di * 3.7 + idx * 23) * (EXPLORE_H - 120),
      kind: Math.floor(seeded(di * 4.3 + 3) * 4), s: 0.7 + seeded(di * 7.1) * 0.8 });
  }
  GRASS.tufts = null;
  groundCache = null;
  exploreChunks = {}; exploreChunkOrder = [];
  explorePropsCache = null;
  setScene("camp" + idx, m.tod, idx);
  if (buildChoice) {
    G.build.character = buildChoice.character || "peao";
    G.build.weapon = buildChoice.weapon; G.build.ability = buildChoice.ability;
  }
  G.run = { mode: "explore", seed: idx, modifiers: [], campaignMap: idx,
    chapters: [], chapterIndex: 0, currentId: null, available: [], completed: [],
    optionalDone: 0, optionalTotal: 0, coinMult: 1, enemyMult: 1, healMult: 1,
    rewardMult: 1, eliteBonus: 0, tornadoEvery: 0, flyerBoost: false, startedAt: 0 };
  G.campaignMap = idx;
  G.chapter = idx + 2;
  G.node = null; G.mission = null; G.wave = 0; G.waveActive = false;
  G.intermission = null; G.queue = [];
  G.npc.active = false; G.npc.talked = true;
  G.dustRun = 0; G.endRecorded = false; G.statsTimeSaved = 0; G.newAchievements = [];
  if (typeof runMeta === "function" && runMeta("bolso")) gainCoins(40, true);
  if (sv.items) { G.items = sanitizeItems(sv.items); G.itemSel = sv.itemSel || "bomba"; }
  else { G.items = starterItems(); G.itemSel = "bomba"; syncExploreItems(); }
  recomputeBuild();
  var rest = exploreRestById(EXPLORE.lastRestId);
  G.player.x = rest.x; G.player.y = rest.y + 90;
  if (collides(G.player.x, G.player.y, G.player.r)) {
    G.player.x = rest.x; G.player.y = rest.y;
  }
  G.player.hp = G.player.maxHp;
  cam.x = G.player.x - camViewW() / 2; cam.y = G.player.y - camViewH() / 2;
  clampCam(true);
  /* registros dormentes (mini-chefe/chefe já derrotados não voltam);
     comuns rotacionam por mapa e ganham jitter validado contra colisão */
  var slotOff = idx === 1 ? 0 : idx % 5;
  EXPLORE.records = EXPLORE_RECORD_CANON.map(function (r, i) {
    var extra = r[4] || {}, role = r[0], type, bossKind = null;
    if (role === "boss") { type = "boss"; bossKind = campaignBossKind(idx); }
    else if (role === "m0") type = m.minibossId;
    else if (role === "x0") type = m.eliteIds[0];
    else if (role === "x1") type = m.eliteIds[1];
    else if (role === "rare") type = m.eliteIds[0];
    else type = m.commonIds[(parseInt(role.slice(1), 10) + slotOff) % 5];
    var p = exploreXformPoint(c, r[1], r[2]);
    var hx = p[0], hy = p[1];
    if (idx > 1 && r[3] !== "boss" && r[3] !== "miniboss" && r[3] !== "elite") {
      var jx = hx + (seeded(idx * 131 + i * 7.3) - 0.5) * 72;
      var jy = hy + (seeded(idx * 197 + i * 11.1) - 0.5) * 72;
      if (!collides(jx, jy, 26)) { hx = jx; hy = jy; }
    }
    var route = null;
    if (extra.route) {
      route = extra.route.map(function (wp) {
        var q = exploreXformPoint(c, wp[0], wp[1]);
        return [q[0], q[1]];
      });
    }
    var rec = { idx: i, type: type, x: hx, y: hy, homeX: hx, homeY: hy,
      mode: r[3], route: route, routeIdx: 0,
      routePhase: extra.phase || 0, bossKind: bossKind,
      hpMult: extra.hpMult || 0, hp: null, maxHp: null, alive: true,
      awake: false, aggro: false, entity: null, lastSeenT: 0 };
    if (rec.mode === "miniboss" && sv.miniboss) rec.alive = false;
    if (rec.mode === "boss" && sv.boss) rec.alive = false;
    return rec;
  });
  /* patrulhas do território expandido (mesmos tetos de respiro) */
  def.frontier.records.forEach(function (fr, fi) {
    var type = fr.mode === "elite" ? m.eliteIds[fr.slot % m.eliteIds.length]
      : m.commonIds[fr.slot % m.commonIds.length];
    EXPLORE.records.push({ idx: EXPLORE.records.length, type: type,
      x: fr.x, y: fr.y, homeX: fr.x, homeY: fr.y, mode: fr.mode,
      route: fr.route, routeIdx: 0, routePhase: fi * 0.17, bossKind: null,
      hpMult: fr.mode === "elite" ? 1.1 : 0, hp: null, maxHp: null,
      alive: true, awake: false, aggro: false, entity: null, lastSeenT: 0 });
  });
  ui.start.classList.add("hidden");
  ui.end.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.relic.classList.add("hidden");
  ui.build.classList.add("hidden");
  ui.merchant.classList.add("hidden");
  ui.map.classList.add("hidden");
  ui.choice.classList.add("hidden");
  ui.result.classList.add("hidden");
  ui.dialogue.classList.add("hidden");
  $("campaignScreen").classList.add("hidden");
  $("exploreMapScreen").classList.add("hidden");
  if (typeof hideMetaScreens === "function") hideMetaScreens();
  ui.hud.classList.remove("hidden");
  ui.bossWrap.classList.add("hidden");
  $("exploreMapBtn").classList.remove("hidden");
  $("desktopKeys").innerHTML = "<kbd>WASD</kbd> move · <kbd>J</kbd>/<kbd>Espaço</kbd> ataca · " +
    "<kbd>K</kbd>/<kbd>Shift</kbd> esquiva · <kbd>L</kbd> habilidade · <kbd>E</kbd> interage · " +
    "<kbd>Q</kbd> usa item · <kbd>R</kbd> troca item · " +
    "<kbd>M</kbd>/<kbd>Tab</kbd> mapa · <kbd>P</kbd>/<kbd>Esc</kbd> pausa";
  G.state = "playing";
  setControls(true);
  exploreDiscoverRegion(true);
  /* Fase 3 (Mapa 1): posicao exata/camada salvas voltam */
  if (typeof fase3OnExploreStart === "function") fase3OnExploreStart();
  showBanner(m.name.toUpperCase(),
    "Exploração livre · " + def.regions.length + " regiões · território " +
    def.w + "×" + def.h + " · mapa 🗺/M/View · descanse no ☾");
  if (AudioSys.setMood) AudioSys.setMood("explore");
  updateHUD();
  if (typeof runMeta === "function" && runMeta("reliquia_inicial")) {
    G.afterRelic = "explore";
    openRelics();
  }
}
function exploreTeardown() {
  if (typeof fase3PersistPos === "function") fase3PersistPos();
  if (proj25On() && exploreActive && EXPLORE &&
      typeof proj25PersistPos === "function") proj25PersistPos(true);
  if (!exploreActive && WORLD.w === 1600) {
    PROJ25.active = false;
    var mm0 = $("minimap25"); if (mm0) mm0.classList.add("hidden");
    return;
  }
  PROJ25.active = false; PROJ25.zones = []; PROJ25.tallProps = [];
  CAMERA.target = camTargetZoom();
  var mm = $("minimap25"); if (mm) mm.classList.add("hidden");
  exploreActive = false;
  exploreMapOpen = false;
  EXPLORE = null;
  WORLD.w = 1600; WORLD.h = 1200;
  if (G && G.env && G.env.explore) G.env = null;
  if (exploreSavedDecor) { decor = exploreSavedDecor; exploreSavedDecor = null; }
  GRASS.tufts = null;
  groundCache = null;
  exploreChunks = {}; exploreChunkOrder = [];
  explorePropsCache = null;
  var btn = $("exploreMapBtn"); if (btn) btn.classList.add("hidden");
  var scr = $("exploreMapScreen"); if (scr) scr.classList.add("hidden");
  var info = $("explorePauseInfo"); if (info) info.classList.add("hidden");
  var menuBtn = $("pauseMenuBtn");
  if (menuBtn) menuBtn.textContent = "Voltar ao menu (run salva no mapa)";
  var rst = $("restartBtn");
  if (rst) rst.textContent = "Recomeçar a partida";
  var dk = $("desktopKeys");
  if (dk) dk.innerHTML = "<kbd>WASD</kbd> move · <kbd>J</kbd>/<kbd>Espaço</kbd> ataca · " +
    "<kbd>K</kbd>/<kbd>Shift</kbd> esquiva · <kbd>L</kbd> habilidade · <kbd>E</kbd> fala · " +
    "<kbd>Q</kbd> usa item · <kbd>R</kbd> troca item · " +
    "<kbd>P</kbd>/<kbd>Esc</kbd> pausa · <kbd>M</kbd> som";
  ui.bossWrap.classList.add("hidden");
}
function explorePauseSync() {
  var info = $("explorePauseInfo");
  if (!exploreActive || !EXPLORE) { if (info) info.classList.add("hidden"); return; }
  var sv = exploreSave(), def = EXPLORE.def, m = def.map;
  var found = EXPLORE_REGIONS.filter(function (r) { return sv.regions & r.bit; }).length;
  info.innerHTML = "<b>" + (proj25On() ? "◆ Exploração 2.5D (piloto) do Mapa "
      : "🗺 Exploração do Mapa ") + EXPLORE.mapIdx + " — " + m.name + "</b><br>" +
    "Regiões descobertas: <b>" + found + "/" + EXPLORE_REGIONS.length + "</b> · baús abertos: <b>" +
    sv.chests.length + "/" + EXPLORE_CHESTS.length + "</b> · descansos: <b>" +
    sv.rests.length + "/" + EXPLORE_RESTS.length + "</b><br>" +
    "Morrer devolve ao último descanso e perde as moedas da sessão (" +
    G.coins + " agora). Descobertas, Poeira e campanha ficam. " +
    "Derrotar " + m.boss + " aqui <b>não desbloqueia o próximo mapa</b>.<br>" +
    "Mapa: botão 🗺, <b>M</b>/<b>Tab</b> ou <b>View</b> do controle. " +
    "Sair para o menu é sempre possível e não apaga a run salva." +
    (typeof exploreScale === "function"
      ? "<br>Escala da região: <b>" + exploreScale(EXPLORE.mapIdx).label +
        "</b> · você está em <b>" +
        exploreCoordText(EXPLORE.mapIdx, G.player.x, G.player.y) + "</b>" +
        (typeof fase3State === "function"
          ? " · ▲ torre " + (fase3State().tower ? "ativada ✓" : "não ativada") +
            " · ▼ " + def.frontier.caveName.toLowerCase() + " " +
            (fase3State().caveFound ? "descoberto ✓" : "não descoberto") +
            (EXPLORE.layer === "cave" ? " · <b>subterrâneo</b>" : "") +
            "<br>Território: <b>" + def.w + "×" + def.h +
            "</b> (núcleo " + def.coreW + "×" + def.coreH +
            " + fronteira leste/sul) · portais de passagem ligam os mapas vizinhos desbloqueados"
          : "")
      : "");
  info.classList.remove("hidden");
  $("pauseMenuBtn").textContent = "Voltar ao menu (descobertas salvas)";
  $("restartBtn").textContent = "Recomeçar a exploração (nova build)";
}

/* ---- geometria do mundo a partir do molde + bioma ---- */
function explorePropType(m, kind) {
  if (kind === "wall") {
    return { struct: "struct", rock: "rock", root: "root", pillar: "pillar",
      iceblock: "iceblock", tree: "root", machine: "machine",
      crystal: "crystal" }[m.propType] || "struct";
  }
  if (kind === "pillar") {
    return { depot: "struct", crystal: "crystal", pillar: "pillar",
      rock: "rock", tree: "root", barrel: "struct", machine: "machine",
      struct: "struct" }[m.propType2] || "pillar";
  }
  if (kind === "cover") return explorePropType(m, "wall");
  if (kind === "boom" || kind === "secret") {
    if (m.propType2 === "crystal") return "crystal";
    if (kind === "secret") {
      if (m.propType === "iceblock") return "iceblock";
      if (m.propType === "root" || m.propType === "tree") return "root";
      if (m.propType === "rock") return "rock";
    }
    return "depot";
  }
  return kind; /* rock, water, crate, barrel */
}
function exploreBuildWorld() {
  var def = EXPLORE.def, m = def.map, c = def.content;
  obstacles = [];
  var C1 = m.prop, C2 = m.prop2, C3 = m.accent;
  var geo = exploreCanonGeometry();
  if (def.idx > 1) geo = geo.concat(EXPLORE_DRESSING[def.idx % 3]);
  geo.forEach(function (g) {
    var r = exploreXformRect(c, [g[2], g[3], g[4], g[5]]);
    var type = explorePropType(m, g[1]);
    var extra = { c1: C1, c2: C2, c3: C3 };
    if (g[0]) { extra.destructible = false; extra.maxHp = 0; extra.hp = 0; }
    if (g[1] === "secret") { extra.exploreSecret = true; extra.hpMult = 0.5; }
    var o = addOb(type, r[0], r[1], r[2], r[3], extra);
    if (g[6] === "gate") {
      EXPLORE.gate = o; o.exploreGate = true;
      if (EXPLORE.gateOpen) o.dead = true;
    }
    if (g[6] === "secret") EXPLORE.secretDepot = o;
  });
  buildObstacleGrid();
  /* Fase 3: ids estaveis + geometria exclusiva/destruidos do Mapa 1 */
  if (typeof fase3BuildSurface === "function") fase3BuildSurface();
  /* perigos persistentes do bioma (lava, gelo, corrente, esteira, portais) */
  G.hazards = [];
  def.hazards.forEach(function (hz) {
    var h = addHazard(hz.x, hz.y, hz.r, hz.kind, 9999, hz.dps);
    if (h && hz.push) { h.pushX = hz.push.x; h.pushY = hz.push.y; }
  });
  /* props destrutíveis espalhados (semente do mapa), só onde há folga:
     longe de paredes, POIs e postos — nunca selam rota nem nascem em cima */
  if (def.idx > 1) {
    var pois = def.chests.concat(def.rests).concat(def.lore)
      .concat([{ x: def.gatePoint.x, y: def.gatePoint.y },
        { x: def.secretRoom.x, y: def.secretRoom.y },
        { x: def.entry.x, y: def.entry.y },
        def.frontier.tower, def.frontier.caveEntry,
        def.frontier.portalNext || def.entry,
        def.frontier.portalPrev || def.entry]);
    EXPLORE_RECORD_CANON.forEach(function (r) {
      var p = exploreXformPoint(c, r[1], r[2]);
      pois.push({ x: p[0], y: p[1] });
    });
    def.frontier.records.forEach(function (r) { pois.push({ x: r.x, y: r.y }); });
    var scatterTypes = ["crate", "barrel", explorePropType(m, "pillar"),
      explorePropType(m, "boom")];
    var placed = 0;
    for (var si = 0; si < 420 && placed < 44; si++) {
      var sx = 180 + seeded(def.idx * 977 + si * 13.7) * (EXPLORE_W - 360);
      var sy = 180 + seeded(def.idx * 613 + si * 17.3) * (EXPLORE_H - 360);
      if (collides(sx, sy, 64)) continue;
      var nearPoi = pois.some(function (p) {
        return Math.hypot(p.x - sx, p.y - sy) < 150;
      });
      if (nearPoi) continue;
      var st = scatterTypes[si % scatterTypes.length];
      var sz = st === "barrel" ? 34 : st === "crate" ? 44 : 56;
      addOb(st, sx - sz / 2, sy - sz / 2, sz, sz, { c1: C1, c2: C2, c3: C3 });
      placed++;
    }
    buildObstacleGrid();
  }
  /* destrutíveis espalhados também ganham id estável + persistência */
  if (typeof fase3ApplyDestroyed === "function") fase3ApplyDestroyed();
}
