"use strict";
/* ===== EXPLORAR 2.5D — piloto nos 15 mapas (top-down inclinada) =====
   Reaproveita mundo, regiões, registros, caravana, portal, ciclo e
   mecânica do EXPLORAR de cada mapa; adiciona projeção k=0,75 só
   visual, altura discreta (platô 1/2, vale/caverna -1, ponte, rampas/
   escadas), props altos com fade de oclusão, A* com altura, minimapa
   com névoa por célula e persistência própria SAVE.explore25[idx].
   Geometria: molde canônico transformado por mapa (como o EXPLORAR) +
   camada de altura/props autoral por bioma; Mapa 4 é a referência
   (props extras, começa no entardecer). Reverter = remover botão +
   flag PROJ25; save explore25 órfão é ignorado pelo jogo atual. */
var HEIGHT25_PX = 48; /* px visuais por nível de altura */
var ZONES25_CANON = [
  /* [rect canônico, nível, tipo, transição?] */
  [[3520, 2050, 760, 520], 1, "plato", 0],
  [[3800, 2540, 240, 110], 1, "rampa", 1],
  [[3850, 2140, 360, 250], 2, "plato2", 0],
  [[3980, 2360, 150, 90], 2, "escada", 1],
  [[250, 1750, 520, 240], -1, "vale", 0],
  [[740, 1820, 110, 130], 0, "rampa", 1],
  [[1440, 1750, 180, 700], -1, "vale", 0],
  [[1410, 2050, 240, 110], 1, "ponte", 1]
];
var TALL25_SPOTS = [[1950, 1750], [2900, 1750], [1350, 2900], [3300, 2900],
  [1000, 1650], [3400, 650], [1450, 650], [300, 900], [4400, 900],
  [1750, 3200], [3050, 3200], [3650, 2900]];
var TALL25_SPOTS_MAP4 = [[2100, 1500], [2700, 1500], [600, 1500],
  [1500, 2700], [3300, 1500], [2400, 1050]];
function zone25Label(kind) {
  if (PROJ25.mapIdx === 4) {
    if (kind === "plato" || kind === "plato2") return "TERRAÇO DE RAÍZES";
    if (kind === "ponte") return "PONTE DE RAÍZES";
    if (kind === "vale") return "CAVERNA DAS RAÍZES";
  }
  return kind === "plato" ? "PLATÔ" : kind === "plato2" ? "PLATÔ ALTO"
    : kind === "ponte" ? "PONTE" : kind === "vale" ? "VALE / CAVERNA"
    : kind === "escada" ? "ESCADA" : "RAMPA";
}
function height25ZoneAt(x, y) {
  if (!proj25On()) return null;
  if (typeof fase3InCave === "function" && fase3InCave()) return null;
  var found = null;
  for (var i = 0; i < PROJ25.zones.length; i++) {
    var z = PROJ25.zones[i], r = z.rect;
    if (x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]) {
      if (z.trans) return z; /* transição vence: é a porta entre níveis */
      found = z; /* última zona comum vence (platô alto sobre o platô) */
    }
  }
  return found;
}
function height25LevelAt(x, y) {
  var z = height25ZoneAt(x, y);
  return z ? z.level : 0;
}
function height25ZAt(x, y) { return height25LevelAt(x, y) * HEIGHT25_PX; }
function height25StepOk(e, nx, ny) {
  var cur = height25ZoneAt(e.x, e.y), dest = height25ZoneAt(nx, ny);
  if ((cur && cur.trans) || (dest && dest.trans)) return true;
  var cl = cur ? cur.level : 0, dl = dest ? dest.level : 0;
  return dl <= cl; /* sobe só por rampa/escada/ponte; cair é permitido */
}
function height25ZForItem(it) {
  var r = it.ref || {};
  if (it.kind === "obstacle") return height25ZAt(r.x + r.w / 2, r.y + r.h - 4);
  if (it.kind === "explore") return height25ZAt(r.ref.x, r.ref.y);
  if (typeof r.x === "number") return height25ZAt(r.x, r.y);
  return 0;
}
function occlusion25Alpha(it) {
  /* jogador atrás de copa/parede/prop alto: fade p/ nunca sumir */
  var p = G.player, base = p.y + 16;
  if (base >= it.y || p.y < it.y - 210) return 1;
  var x0, x1;
  if (it.kind === "tall25") { x0 = it.ref.x - 78; x1 = it.ref.x + 78; }
  else if (it.kind === "obstacle" && it.ref.h >= 40) {
    x0 = it.ref.x - 6; x1 = it.ref.x + it.ref.w + 6;
  } else if (it.kind === "prop") { x0 = it.ref.x - 62; x1 = it.ref.x + 62; }
  else return 1;
  return (p.x > x0 && p.x < x1) ? 0.45 : 1;
}
function draw25TallProp(tp) {
  var m = campaignMap(PROJ25.mapIdx), x = tp.x, y = tp.y, h = tp.h;
  shadow(x, y + 4, 52);
  var kind = tp.kind;
  if (kind === "tree" || kind === "root") {
    R(x - 9, y - h * 0.52, 18, h * 0.52, "#4a3220");
    R(x - 9, y - h * 0.52, 6, h * 0.52, "#5f4128");
    R(x - 34, y - h * 0.62, 26, 9, "#4a3220");
    R(x + 10, y - h * 0.7, 28, 9, "#4a3220");
    var blobs = [[-58, -h, 116, 62], [-74, -h + 44, 148, 58],
      [-46, -h + 88, 92, 46]];
    blobs.forEach(function (b, i) {
      R(x + b[0], y + b[1], b[2], b[3], i % 2 ? m.prop : m.prop2);
      R(x + b[0], y + b[1], b[2], 10, m.accent);
    });
    for (var i = 0; i < 7; i++)
      R(x - 56 + seeded(tp.seed + i * 3.1) * 112,
        y - h + 12 + seeded(tp.seed + i * 5.7) * 96, 6, 6, m.glow);
  } else if (kind === "struct" || kind === "machine" || kind === "depot") {
    R(x - 46, y - h, 92, h, m.prop);            /* face frontal */
    R(x - 46, y - h, 92, 16, m.prop2);          /* topo */
    R(x - 46, y - h + 16, 92, 6, m.accent);
    R(x - 34, y - h + 34, 20, 26, m.glow);
    R(x + 12, y - h + 34, 20, 26, "#14100c");
    R(x - 14, y - 52, 28, 52, "#14100c");
    R(x - 52, y - 8, 104, 8, m.prop2);
  } else { /* pillar/crystal/iceblock/rock: espira do bioma */
    R(x - 30, y - h * 0.55, 60, h * 0.55, m.prop);
    R(x - 20, y - h * 0.82, 40, h * 0.3, m.prop2);
    R(x - 9, y - h, 18, h * 0.22, m.accent);
    R(x - 30, y - h * 0.55, 12, h * 0.55, m.glow);
    R(x - 38, y - 10, 76, 10, m.prop);
  }
}
function draw25GroundZones() {
  /* desenhado na camada de chão (scale(1,k)): faces e decks projetados */
  PROJ25.zones.forEach(function (z) {
    var r = z.rect;
    if (r[0] + r[2] < RC.x - 80 || r[0] > RC.x + proj25ViewW() + 80 ||
        r[1] + r[3] < RC.y - 80 || r[1] > RC.y + proj25ViewH() + 80) return;
    if (z.kind === "ponte") {
      R(r[0], r[1], r[2], r[3], "#8a613c");
      for (var px = r[0] + 8; px < r[0] + r[2] - 8; px += 34)
        R(px, r[1] + 6, 5, r[3] - 12, "rgba(58,36,21,.65)");
      R(r[0], r[1], r[2], 9, "#5f4128");
      R(r[0], r[1] + r[3] - 9, r[2], 9, "#5f4128");
      return;
    }
    if (z.trans) { /* rampa/escada: degraus visíveis */
      R(r[0], r[1], r[2], r[3], "rgba(255,233,196,.20)");
      var horiz = r[2] >= r[3];
      for (var s = 0; s < 5; s++) {
        if (horiz) R(r[0] + 6, r[1] + (s + 0.5) * r[3] / 5 - 3, r[2] - 12, 6,
          "rgba(20,14,8,.5)");
        else R(r[0] + (s + 0.5) * r[2] / 5 - 3, r[1] + 6, 6, r[3] - 12,
          "rgba(20,14,8,.5)");
      }
      return;
    }
    if (z.level > 0) {
      R(r[0], r[1], r[2], r[3],
        z.level === 2 ? "rgba(255,233,196,.26)" : "rgba(255,233,196,.16)");
      /* face sul do penhasco (altura visual do nível) */
      R(r[0], r[1] + r[3], r[2], HEIGHT25_PX * z.level, "rgba(24,14,7,.55)");
      R(r[0], r[1] + r[3], r[2], 7, "rgba(255,209,102,.75)");
      R(r[0], r[1], r[2], 5, "rgba(255,209,102,.45)");
    } else if (z.level < 0) {
      R(r[0], r[1], r[2], r[3], "rgba(8,10,18,.42)");
      R(r[0], r[1], r[2], 7, "rgba(10,8,6,.7)"); /* sombra da borda norte */
      /* boca de caverna na ponta oeste do vale largo */
      if (r[2] > r[3]) {
        ctx.fillStyle = "rgba(5,4,8,.9)";
        ctx.beginPath();
        ctx.ellipse(r[0] + 66, r[1] + r[3] / 2, 58, r[3] * 0.34, 0, 0,
          Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,209,102,.5)"; ctx.lineWidth = 4;
        ctx.stroke();
      }
    }
  });
}
/* ---- A* em grade 40px com altura (orçamento + fallback steering) ---- */
var astar25Calls = [];
function astar25(sx, sy, gx, gy, maxExpand) {
  var cell = 40, gw = Math.floor(EXPLORE_W / cell),
    gh = Math.floor(EXPLORE_H / cell);
  function idx(cx, cy) { return cy * gw + cx; }
  function walk(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) return false;
    return !collides(cx * cell + 20, cy * cell + 20, 15);
  }
  var sCx = Math.max(0, Math.min(gw - 1, Math.floor(sx / cell)));
  var sCy = Math.max(0, Math.min(gh - 1, Math.floor(sy / cell)));
  var gCx = Math.max(0, Math.min(gw - 1, Math.floor(gx / cell)));
  var gCy = Math.max(0, Math.min(gh - 1, Math.floor(gy / cell)));
  var open = [[0, sCx, sCy]], came = {}, gScore = {}, closed = {};
  gScore[idx(sCx, sCy)] = 0;
  var expand = 0, limit = maxExpand || 2600;
  while (open.length && expand < limit) {
    var bi = 0;
    for (var i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    var cur = open.splice(bi, 1)[0], cx = cur[1], cy = cur[2];
    var ci = idx(cx, cy);
    if (closed[ci]) continue;
    closed[ci] = 1; expand++;
    if (cx === gCx && cy === gCy) {
      var path = [], node = ci;
      while (node !== undefined && node !== idx(sCx, sCy)) {
        path.push([(node % gw) * cell + 20, Math.floor(node / gw) * cell + 20]);
        node = came[node];
      }
      path.reverse();
      return path;
    }
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (var d = 0; d < dirs.length; d++) {
      var nx = cx + dirs[d][0], ny = cy + dirs[d][1];
      if (!walk(nx, ny) && !(nx === gCx && ny === gCy)) continue;
      /* altura: mesmo degrau do moveEntity entre centros de célula */
      var fake = { x: cx * cell + 20, y: cy * cell + 20 };
      if (!height25StepOk(fake, nx * cell + 20, ny * cell + 20)) continue;
      var ni = idx(nx, ny);
      if (closed[ni]) continue;
      var ng = gScore[ci] + (dirs[d][0] && dirs[d][1] ? 1.414 : 1);
      if (gScore[ni] === undefined || ng < gScore[ni]) {
        gScore[ni] = ng; came[ni] = ci;
        var h = Math.hypot(gCx - nx, gCy - ny);
        open.push([ng + h, nx, ny]);
      }
    }
  }
  return null;
}
function path25Steer(e, ang, speed, dt) {
  var p = G.player;
  var dist = Math.hypot(p.x - e.x, p.y - p.y);
  if (dist < 170 || !lineBlocked(e.x, e.y, p.x, p.y, 10)) {
    e.path25 = null; return false;
  }
  e.path25T = (e.path25T || 0) - dt;
  if (!e.path25 || !e.path25.length || e.path25T <= 0) {
    var now = performance.now();
    astar25Calls = astar25Calls.filter(function (t) { return now - t < 120; });
    if (astar25Calls.length >= 2) return false; /* orçamento: steering */
    astar25Calls.push(now);
    e.path25 = astar25(e.x, e.y, p.x, p.y);
    e.path25T = 1.4;
    if (!e.path25 || !e.path25.length) return false;
  }
  var wp = e.path25[0];
  while (wp && Math.hypot(wp[0] - e.x, wp[1] - e.y) < 28) {
    e.path25.shift(); wp = e.path25[0];
  }
  if (!wp) { e.path25 = null; return false; }
  var a = Math.atan2(wp[1] - e.y, wp[0] - e.x), step = speed * dt;
  moveEntity(e, Math.cos(a) * step, Math.sin(a) * step);
  e.facing = a;
  return true;
}
/* ---- persistência + minimapa ---- */
function proj25PersistPos(force) {
  if (!proj25On() || !EXPLORE) return;
  if (typeof fase3On === "function" && fase3On()) { fase3PersistPos(); return; }
  var sv = exploreSave();
  sv.pos = { x: Math.round(G.player.x), y: Math.round(G.player.y) };
  explorePersist();
}
function proj25DiscoverCells() {
  if (typeof fase3InCave === "function" && fase3InCave()) return false;
  var sv = exploreSave(), p = G.player, added = false;
  if (!sv.cells) sv.cells = [];
  var seen = {};
  sv.cells.forEach(function (c) { seen[c] = 1; });
  for (var gx = Math.floor((p.x - 420) / 200);
       gx <= Math.floor((p.x + 420) / 200); gx++)
    for (var gy = Math.floor((p.y - 420) / 200);
         gy <= Math.floor((p.y + 420) / 200); gy++) {
      if (gx < 0 || gy < 0 || gx * 200 > EXPLORE_W || gy * 200 > EXPLORE_H)
        continue;
      var id = gy * 64 + gx;
      if (!seen[id]) { sv.cells.push(id); seen[id] = 1; added = true; }
    }
  return added;
}
function draw25Minimap() {
  var cv = $("minimap25");
  if (!cv || !proj25On() || !EXPLORE) return;
  if (typeof fase3InCave === "function" && fase3InCave()) {
    fase3DrawCaveMinimap(cv); return;
  }
  var g = cv.getContext("2d"), W = cv.width, H = cv.height;
  var m = campaignMap(PROJ25.mapIdx), sv = exploreSave();
  g.fillStyle = "rgba(14,10,6,.92)"; g.fillRect(0, 0, W, H);
  var sx = W / EXPLORE_W, sy = H / EXPLORE_H;
  g.fillStyle = m.ground;
  (sv.cells || []).forEach(function (id) {
    var gx = id % 64, gy = Math.floor(id / 64);
    g.globalAlpha = 0.85;
    g.fillRect(gx * 200 * sx, gy * 200 * sy, 200 * sx + 1, 200 * sy + 1);
  });
  g.globalAlpha = 1;
  EXPLORE_REGIONS.forEach(function (r) {
    if (!(sv.regions & r.bit)) return;
    g.fillStyle = r.color; g.globalAlpha = 0.35;
    g.fillRect(r.rect[0] * sx, r.rect[1] * sy, r.rect[2] * sx, r.rect[3] * sy);
    g.globalAlpha = 1;
  });
  g.fillStyle = "#ffb37a";
  EXPLORE_RESTS.forEach(function (r) {
    if (sv.rests.indexOf(r.id) < 0) return;
    g.beginPath(); g.arc(r.x * sx, r.y * sy, 5, 0, Math.PI * 2); g.fill();
  });
  if (sv.fase3 && sv.fase3.revealedPois) {
    g.fillStyle = "#7dd8ff";
    var poiPts = {};
    EXPLORE_CHESTS.forEach(function (ch) { poiPts["chest:" + ch.id] = ch; });
    EXPLORE_RESTS.forEach(function (r) { poiPts["rest:" + r.id] = r; });
    EXPLORE_LORE.forEach(function (l) { poiPts["lore:" + l.id] = l; });
    if (typeof fase3CaveEntry === "function")
      poiPts["cave:tunel"] = fase3CaveEntry();
    if (EXPLORE.def.frontier.portalNext)
      poiPts["portal:next"] = EXPLORE.def.frontier.portalNext;
    if (EXPLORE.def.frontier.portalPrev)
      poiPts["portal:prev"] = EXPLORE.def.frontier.portalPrev;
    sv.fase3.revealedPois.forEach(function (id) {
      var pt = poiPts[id]; if (!pt) return;
      g.beginPath(); g.arc(pt.x * sx, pt.y * sy, 4, 0, Math.PI * 2); g.fill();
    });
    if (sv.fase3.tower && typeof fase3Tower === "function") {
      var tw25 = fase3Tower();
      g.fillStyle = "#ffd166"; g.font = "800 15px Sora, sans-serif";
      g.fillText("▲", tw25.x * sx - 6, tw25.y * sy + 5);
    }
  }
  if (sv.marker) {
    g.strokeStyle = "#ffd166"; g.lineWidth = 3;
    var mx = sv.marker.x * sx, my = sv.marker.y * sy;
    g.beginPath();
    g.moveTo(mx - 6, my - 6); g.lineTo(mx + 6, my + 6);
    g.moveTo(mx + 6, my - 6); g.lineTo(mx - 6, my + 6);
    g.stroke();
  }
  /* área visível da câmera alta no minimapa */
  g.strokeStyle = "rgba(255,233,196,.75)"; g.lineWidth = 2;
  g.strokeRect(Math.max(0, cam.x * sx), Math.max(0, cam.y * sy),
    Math.min(W, camViewW() * sx), Math.min(H, camViewH() * sy));
  var p = G.player;
  g.fillStyle = "#fff3dd";
  g.beginPath(); g.arc(p.x * sx, p.y * sy, 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#c93a2b"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#ffe9c4"; g.font = "800 17px Sora, sans-serif";
  g.textAlign = "left"; g.fillText("N↑ 2.5D", 8, 22);
}
function proj25PostUpdate(dt) {
  var sv = exploreSave(), p = G.player;
  PROJ25.saveT -= dt; PROJ25.miniT -= dt;
  if (proj25DiscoverCells() && PROJ25.saveT <= 0) proj25PersistPos();
  if (PROJ25.saveT <= 0) { PROJ25.saveT = 4; proj25PersistPos(); }
  if (PROJ25.miniT <= 0) { PROJ25.miniT = 0.25; draw25Minimap(); }
  /* eventos persistidos */
  if (!sv.events) sv.events = {};
  var dyn = G.eventDirector && G.eventDirector.active;
  if (dyn && dyn.id === "portal_dimensional") sv.events.portal = 1;
  if (EXPLORE.secretOpen) sv.events.secret = 1;
  if (EXPLORE.gateOpen) sv.events.gate = 1;
  if (PROJ25.mapIdx === 4 && EXPLORE_REGIONS.length > 5) {
    var cav = EXPLORE_REGIONS[5];
    if (!(sv.regions & cav.bit) &&
        height25ZoneAt(p.x, p.y) && height25ZoneAt(p.x, p.y).kind === "vale" &&
        height25ZoneAt(p.x, p.y).rect[2] > height25ZoneAt(p.x, p.y).rect[3]) {
      sv.regions |= cav.bit; explorePersist();
      showBanner("✦ CAVERNA DAS RAÍZES", cav.sub + " · região descoberta");
      AudioSys.objective();
    }
  }
  /* aviso de altura ao entrar em zona nomeada */
  var z = height25ZoneAt(p.x, p.y);
  var key = z ? z.kind + z.level : "";
  if (key !== PROJ25.zoneKey) {
    if (z && PROJ25.zoneKey !== undefined && G.state === "playing")
      floater(p.x, p.y - 92,
        (z.level > 0 ? "▲ " : z.level < 0 ? "▼ " : "◆ ") +
        zone25Label(z.kind) + " · nível " + z.level,
        z.level < 0 ? "#b8c8ff" : "#ffd166", 15);
    PROJ25.zoneKey = key;
  }
}
/* ---- entrada do modo ---- */
function startExplore25(buildChoice, mapIdx) {
  var idx = Math.max(1, Math.min(15,
    Math.floor(mapIdx || pendingCampaignMap || 1)));
  PROJ25.active = true;
  PROJ25.mapIdx = idx;
  snapCameraZoom(); /* preset da câmera x fator discreto do 2.5D, k=0,75 */
  PROJ25.zoneKey = undefined;
  PROJ25.saveT = 4; PROJ25.miniT = 0;
  startExplore(buildChoice, idx);
  if (G.run) G.run.mode25 = true;
  var def = EXPLORE.def, c = def.content, m = def.map;
  PROJ25.zones = ZONES25_CANON.map(function (z) {
    return { rect: exploreXformRect(c, z[0]), level: z[1], kind: z[2],
      trans: !!z[3] };
  });
  /* props altos autorais do bioma (tronco colide, copa oculta com fade) */
  var spots = TALL25_SPOTS.concat(idx === 4 ? TALL25_SPOTS_MAP4 : []);
  var pois = def.chests.concat(def.rests).concat(def.lore).concat(
    [{ x: def.entry.x, y: def.entry.y },
     { x: def.gatePoint.x, y: def.gatePoint.y },
     { x: def.secretRoom.x, y: def.secretRoom.y }]);
  PROJ25.tallProps = [];
  spots.forEach(function (s, i) {
    var pt = exploreXformPoint(c, s[0], s[1]), x = pt[0], y = pt[1];
    if (collides(x, y, 34)) return;
    if (pois.some(function (q) { return Math.hypot(q.x - x, q.y - y) < 150; }))
      return;
    if (height25ZoneAt(x, y) && height25ZoneAt(x, y).trans) return;
    PROJ25.tallProps.push({ x: x, y: y, kind: m.propType2 || m.propType,
      h: 150 + seeded(idx * 31 + i * 7.3) * 44, seed: idx * 100 + i });
    addOb("tree25", x - 13, y - 22, 26, 22,
      { destructible: false, maxHp: 0, hp: 0 });
  });
  buildObstacleGrid();
  /* derrotados persistem (comuns inclusos) neste modo */
  var sv = exploreSave();
  if (sv.defeated && sv.defeated.length)
    EXPLORE.records.forEach(function (rec) {
      if (sv.defeated.indexOf(rec.idx) >= 0) rec.alive = false;
    });
  if (sv.events && sv.events.secret) EXPLORE.secretOpen = true;
  /* posição salva volta (se ainda for válida); a Expansão Mundial já
     restaurou posição/camada em startExplore (inclusive subterrâneo) */
  if (!(typeof fase3On === "function" && fase3On()) &&
      sv.pos && !collides(sv.pos.x, sv.pos.y, G.player.r)) {
    G.player.x = sv.pos.x; G.player.y = sv.pos.y;
    cam.x = G.player.x - proj25ViewW() / 2;
    cam.y = G.player.y - proj25ViewH() / 2;
    clampCam(true);
    exploreDiscoverRegion(true);
  }
  if (idx === 4) { /* referência: Floresta, entardecer, 6ª região */
    EXPLORE.tod = "entardecer"; EXPLORE.todT = 0;
    setScene("camp4", "entardecer", 4);
    EXPLORE_REGIONS = def.regions.slice();
    var vale = PROJ25.zones.filter(function (z) {
      return z.kind === "vale" && z.rect[2] > z.rect[3];
    })[0] || PROJ25.zones[4];
    EXPLORE_REGIONS.push({ id: "caverna25", role: "extra25", bit: 32,
      name: "CAVERNA DAS RAÍZES",
      sub: "o vale escuro sob o bosque — nível -1, boca de caverna e rampa de volta",
      rect: vale.rect,
      labelAt: [vale.rect[0] + vale.rect[2] / 2, vale.rect[1] + vale.rect[3] / 2],
      color: "#57ffd8" });
  }
  proj25DiscoverCells();
  var mm = $("minimap25");
  if (mm) mm.classList.remove("hidden");
  draw25Minimap();
  showBanner("◆ EXPLORAR 2.5D — " + m.name.toUpperCase(),
    "Platô, ponte e vale · passe atrás das copas · minimapa no canto · mapa 🗺/M");
  updateHUD();
}
/* ---- ganchos de teste (declarados) ---- */
function flood25() {
  var def = EXPLORE.def, cell = 40;
  var gw = Math.floor(EXPLORE_W / cell), gh = Math.floor(EXPLORE_H / cell);
  var seen = new Uint8Array(gw * gh), queue = [];
  function passable(gx, gy) {
    return !collides(gx * cell + 20, gy * cell + 20, 16);
  }
  var sx = Math.floor(def.entry.x / cell), sy = Math.floor(def.entry.y / cell);
  queue.push([sx, sy]); seen[sy * gw + sx] = 1;
  while (queue.length) {
    var cur = queue.pop(), cx = cur[0], cy = cur[1];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
      var nx = cx + d[0], ny = cy + d[1];
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) return;
      if (seen[ny * gw + nx] || !passable(nx, ny)) return;
      var fake = { x: cx * cell + 20, y: cy * cell + 20 };
      if (!height25StepOk(fake, nx * cell + 20, ny * cell + 20)) return;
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
  var gateEastPt = exploreXformPoint(def.content, 3220, 2450);
  var out = { mapIdx: EXPLORE.mapIdx, regions: {}, chests: {}, rests: {},
    lore: {}, records: {}, zones: {},
    gateEast: reach(gateEastPt[0], gateEastPt[1]),
    secretRoom: reach(def.secretRoom.x, def.secretRoom.y),
    spawnInObstacle: [] };
  EXPLORE_REGIONS.forEach(function (r) {
    out.regions[r.id] = reach(r.labelAt[0], r.labelAt[1]);
  });
  EXPLORE_CHESTS.forEach(function (ch) { out.chests[ch.id] = reach(ch.x, ch.y); });
  EXPLORE_RESTS.forEach(function (r) { out.rests[r.id] = reach(r.x, r.y); });
  EXPLORE_LORE.forEach(function (l) { out.lore[l.id] = reach(l.x, l.y); });
  EXPLORE.records.forEach(function (rec) {
    out.records[rec.idx + ":" + rec.mode] = reach(rec.homeX, rec.homeY);
    if (collides(rec.homeX, rec.homeY, 16))
      out.spawnInObstacle.push(rec.idx + ":" + rec.mode);
  });
  PROJ25.zones.forEach(function (z, i) {
    out.zones[z.kind + z.level + "#" + i] =
      reach(z.rect[0] + z.rect[2] / 2, z.rect[1] + z.rect[3] / 2);
  });
  var total = 0;
  for (var i = 0; i < seen.length; i++) total += seen[i];
  out.reachableCells = total; out.totalCells = gw * gh;
  return out;
}
window.__explore25 = {
  start: function (idx) {
    startExplore25({ character: "peao", weapon: "facao", ability: "grito" }, idx);
    return PROJ25.mapIdx;
  },
  state: function () {
    return { active: PROJ25.active, mapIdx: PROJ25.mapIdx, k: PROJ25.k,
      zoom: PROJ25.zoom, camera: cameraSnapshot(), zones: PROJ25.zones.length,
      tallProps: PROJ25.tallProps.length,
      player: { x: G.player.x, y: G.player.y,
        level: height25LevelAt(G.player.x, G.player.y) },
      tod: EXPLORE ? EXPLORE.tod : null,
      regions: EXPLORE ? EXPLORE_REGIONS.length : 0 };
  },
  heightAt: height25LevelAt,
  stepOk: function (x1, y1, x2, y2) {
    return height25StepOk({ x: x1, y: y1 }, x2, y2);
  },
  astar: function (x1, y1, x2, y2) {
    var p = astar25(x1, y1, x2, y2);
    return p ? p.length : null;
  },
  flood: flood25,
  teleport: function (x, y) {
    G.player.x = x; G.player.y = y; clampCam(true);
    return { x: x, y: y, level: height25LevelAt(x, y) };
  },
  zoneCenter: function (kind) {
    var z = PROJ25.zones.filter(function (q) { return q.kind === kind; })[0];
    return z ? { x: z.rect[0] + z.rect[2] / 2, y: z.rect[1] + z.rect[3] / 2,
      level: z.level } : null;
  },
  tallProp: function () {
    var tp = PROJ25.tallProps[0];
    return tp ? { x: tp.x, y: tp.y, kind: tp.kind } : null;
  }
};
