"use strict";
/* ---- exploração: chão em chunks LRU + desenho próprio ---- */
var EXPLORE_CHUNK_W = 800, EXPLORE_CHUNK_H = 600, EXPLORE_CHUNK_MAX = 8;
function exploreChunkCanvas(cx, cy) {
  var key = EXPLORE.mapIdx + "|" + cx + "," + cy + "|" + sceneState().timeOfDay;
  var hit = exploreChunks[key];
  if (hit) {
    var oi = exploreChunkOrder.indexOf(key);
    if (oi >= 0) { exploreChunkOrder.splice(oi, 1); exploreChunkOrder.push(key); }
    return hit;
  }
  var c = document.createElement("canvas");
  c.width = EXPLORE_CHUNK_W; c.height = EXPLORE_CHUNK_H;
  var mainRCx = RC.x, mainRCy = RC.y, mainVw = view.w, mainVh = view.h;
  ctx = c.getContext("2d");
  RC.x = cx; RC.y = cy; view.w = EXPLORE_CHUNK_W; view.h = EXPLORE_CHUNK_H;
  GROUND_BUILD = true;
  try {
    ctx.save();
    ctx.translate(-cx, -cy);
    drawGround();
    exploreDrawChunkOverlay(cx, cy);
    ctx.restore();
  } finally { /* mesmo com falha, ctx/view voltam para a tela */
    GROUND_BUILD = false;
    ctx = mainCtx; RC.x = mainRCx; RC.y = mainRCy; view.w = mainVw; view.h = mainVh;
  }
  exploreChunks[key] = c;
  exploreChunkOrder.push(key);
  /* teto do LRU pela área visível: câmera alta no desktop enxerga mais
     chunks que o teto antigo e reconstruía chão todo quadro */
  var chunkCap = Math.max(EXPLORE_CHUNK_MAX, Math.min(18,
    (Math.ceil(camViewW() / EXPLORE_CHUNK_W) + 1) *
    (Math.ceil(camViewH() / EXPLORE_CHUNK_H) + 1)));
  while (exploreChunkOrder.length > chunkCap) {
    var old = exploreChunkOrder.shift();
    delete exploreChunks[old];
  }
  return c;
}
function exploreDrawGroundChunks() {
  if (typeof fase3InCave === "function" && fase3InCave()) {
    fase3DrawCaveGround(); return;
  }
  var x0 = Math.max(0, Math.floor(RC.x / EXPLORE_CHUNK_W) * EXPLORE_CHUNK_W);
  var y0 = Math.max(0, Math.floor(RC.y / EXPLORE_CHUNK_H) * EXPLORE_CHUNK_H);
  ctx.imageSmoothingEnabled = false;
  for (var cx = x0; cx < RC.x + proj25ViewW() && cx < EXPLORE_W; cx += EXPLORE_CHUNK_W) {
    for (var cy = y0; cy < RC.y + proj25ViewH() && cy < EXPLORE_H; cy += EXPLORE_CHUNK_H) {
      ctx.drawImage(exploreChunkCanvas(cx, cy), cx, cy);
    }
  }
}
function exploreHexA(hex, a) {
  var n = parseInt(hex.slice(1), 16);
  return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," +
    (n & 255) + "," + a + ")";
}
/* estradas, tints de região e limites naturais assados no chunk */
function exploreDrawChunkOverlay(cx, cy) {
  var def = EXPLORE.def, m = def.map, c = def.content;
  var x1 = cx + EXPLORE_CHUNK_W, y1 = cy + EXPLORE_CHUNK_H;
  function clipRect(r, color) {
    var ix = Math.max(r[0], cx), iy = Math.max(r[1], cy);
    var iw = Math.min(r[0] + r[2], x1) - ix, ih = Math.min(r[1] + r[3], y1) - iy;
    if (iw > 0 && ih > 0) R(ix, iy, iw, ih, color);
  }
  /* tints por região (identidade do bioma sem trocar o chão base) */
  def.regions.forEach(function (reg) {
    if (reg.role === "home") return;
    clipRect(reg.rect, exploreHexA(reg.color, reg.role === "boss" ? 0.16 : 0.24));
  });
  /* placas/juntas nas regiões side e boss */
  function slabs(r, step, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    for (var gx = Math.max(r[0], Math.floor(cx / step) * step);
         gx < Math.min(r[0] + r[2], x1); gx += step) {
      ctx.beginPath(); ctx.moveTo(gx, Math.max(r[1], cy));
      ctx.lineTo(gx, Math.min(r[1] + r[3], y1)); ctx.stroke();
    }
    for (var gy = Math.max(r[1], Math.floor(cy / step) * step);
         gy < Math.min(r[1] + r[3], y1); gy += step) {
      ctx.beginPath(); ctx.moveTo(Math.max(r[0], cx), gy);
      ctx.lineTo(Math.min(r[0] + r[2], x1), gy); ctx.stroke();
    }
  }
  def.regions.forEach(function (reg) {
    if (reg.role === "side" || reg.role === "extra")
      slabs(reg.rect, 190, "rgba(20,14,8,.28)");
    if (reg.role === "boss") slabs(reg.rect, 220, "rgba(20,14,8,.24)");
  });
  /* círculo da arena original no centro da região home */
  var hc = def.homeCenter;
  if (hc.x > cx - 260 && hc.x < x1 + 260 && hc.y > cy - 260 && hc.y < y1 + 260) {
    ctx.fillStyle = m.ground2; ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.arc(hc.x, hc.y, 215, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = m.accent; ctx.lineWidth = 4; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.arc(hc.x, hc.y, 215, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  /* estradas que ligam as regiões (leitura de viagem) */
  def.roads.forEach(function (r) {
    var horiz = r[1] === r[3], w = r[4];
    var rx = horiz ? Math.min(r[0], r[2]) : r[0] - w / 2;
    var ry = horiz ? r[1] - w / 2 : Math.min(r[1], r[3]);
    var rw = horiz ? Math.abs(r[2] - r[0]) : w;
    var rh = horiz ? w : Math.abs(r[3] - r[1]);
    clipRect([rx, ry, rw, rh], exploreHexA(m.prop2, 0.5));
    if (horiz) {
      clipRect([rx, ry, rw, 5], exploreHexA(m.accent, 0.4));
      clipRect([rx, ry + rh - 5, rw, 5], exploreHexA(m.accent, 0.4));
    } else {
      clipRect([rx, ry, 5, rh], exploreHexA(m.accent, 0.4));
      clipRect([rx + rw - 5, ry, 5, rh], exploreHexA(m.accent, 0.4));
    }
  });
  /* faixa intransponível do leste canônico (vala/rio/abismo do bioma) */
  var strip = exploreXformRect(c, [4520, 0, 280, EXPLORE_CANON_H]);
  clipRect(strip, c.strip);
  var stripEdge = exploreXformRect(c, [4496, 0, 24, EXPLORE_CANON_H]);
  clipRect(stripEdge, m.ground2);
  for (var wi = 0; wi < 60; wi++) {
    var wp = exploreXformPoint(c, 4560 + seeded(wi * 7.1 + def.idx) * 170,
      wi * 60 + 20);
    if (wp[0] < cx - 50 || wp[0] > x1 + 50 || wp[1] < cy - 50 || wp[1] > y1 + 50)
      continue;
    R(wp[0], wp[1], 42, 6, exploreHexA(m.glow, 0.35));
  }
  /* encosta do oeste canônico: blocos do bioma */
  for (var ei = 0; ei < 40; ei++) {
    var ep = exploreXformPoint(c, 60 + seeded(ei * 3.7 + def.idx) * 90, ei * 90 + 30);
    if (ep[0] < cx - 90 || ep[0] > x1 + 90 || ep[1] < cy - 90 || ep[1] > y1 + 90)
      continue;
    R(ep[0], ep[1], 70, 34, m.prop);
    R(ep[0] + 10, ep[1] - 14, 46, 18, m.prop2);
    R(ep[0] + 18, ep[1] + 6, 18, 8, m.accent);
  }
  /* marcas do território elite (crateras/pegadas/cinza conforme o bioma) */
  var elite = def.regions.filter(function (r) { return r.role === "elite"; })[0];
  if (elite) {
    for (var ci = 0; ci < 26; ci++) {
      var mx = elite.rect[0] + 130 + seeded(ci * 13.7 + def.idx * 3) *
        Math.max(100, elite.rect[2] - 260);
      var my = elite.rect[1] + 130 + seeded(ci * 7.9 + def.idx * 5) *
        Math.max(100, elite.rect[3] - 260);
      if (mx < cx - 90 || mx > x1 + 90 || my < cy - 90 || my > y1 + 90) continue;
      ctx.fillStyle = "rgba(20,14,8,.32)";
      ctx.beginPath();
      ctx.ellipse(mx, my, 52 + seeded(ci) * 40, 26 + seeded(ci * 2) * 18,
        0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  /* cerca do sul canônico + muralha do norte canônico (detalhe) */
  var south = exploreXformRect(c, [0, 3440, EXPLORE_CANON_W, 60]);
  clipRect(south, "rgba(20,14,8,.22)");
  var north = exploreXformRect(c, [0, 0, EXPLORE_CANON_W, 60]);
  clipRect(north, "rgba(20,14,8,.26)");
  if (typeof fase3DrawChunkOverlay === "function")
    fase3DrawChunkOverlay(cx, cy);
}
function exploreDrawGroundFx() {
  if (!exploreActive || !EXPLORE) return;
  if (typeof fase3InCave === "function" && fase3InCave()) return;
  if (proj25On() && typeof draw25GroundZones === "function") draw25GroundZones();
  var p = G.player, t = G.time, def = EXPLORE.def;
  EXPLORE.shellZones.forEach(function (z) {
    var frac = 1 - z.t / z.maxT;
    ctx.strokeStyle = "rgba(255,59,47,.9)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,59,47,.16)";
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r * frac, z.r * 0.55 * frac, 0, 0, Math.PI * 2); ctx.fill();
    label(z.x, z.y - z.r * 0.55 - 12, "⚠ ARTILHARIA");
  });
  EXPLORE_RESTS.forEach(function (r) {
    if (r.x < RC.x - 160 || r.x > RC.x + camViewW() + 160 ||
        r.y < RC.y - 160 || r.y > RC.y + camViewH() + 160) return;
    var pulse = 0.65 + Math.sin(t * 3 + r.x * 0.01) * 0.25;
    ctx.strokeStyle = "rgba(255,179,122," + pulse + ")"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 14, 58, 30, 0, 0, Math.PI * 2); ctx.stroke();
  });
  var sv = exploreSave();
  EXPLORE_CHESTS.forEach(function (ch) {
    if (sv.chests.indexOf(ch.id) >= 0) return;
    if (ch.x < RC.x - 120 || ch.x > RC.x + camViewW() + 120 ||
        ch.y < RC.y - 120 || ch.y > RC.y + camViewH() + 120) return;
    var tw = 0.5 + Math.sin(t * 4 + ch.x * 0.02) * 0.5;
    ctx.globalAlpha = 0.35 + tw * 0.5;
    R(ch.x - 3, ch.y - 52 - tw * 8, 6, 14, "#ffd166");
    R(ch.x - 8, ch.y - 46 - tw * 8, 16, 4, "#ffd166");
    ctx.globalAlpha = 1;
  });
  if (sv.marker) {
    var mk = sv.marker;
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(mk.x, mk.y + 8, 30, 16, 0, 0, Math.PI * 2); ctx.stroke();
    R(mk.x - 2, mk.y - 44, 4, 44, "#ffd166");
    R(mk.x + 2, mk.y - 44, 20, 12, "#c93a2b");
  }
  if (!EXPLORE.gateOpen) {
    var lv = def.gateLever;
    R(lv.x - 5, lv.y - 6, 10, 34, "#5b3a22");
    R(lv.x - 11, lv.y - 18, 22, 14, "#ffd166");
    if (Math.hypot(p.x - def.gatePoint.x, p.y - def.gatePoint.y) < 340)
      label(def.gatePoint.x, def.gatePoint.y - 58, "⚿ ALAVANCA DO ATALHO");
  }
}
function explorePushDrawItems() {
  if (!exploreActive || !EXPLORE) return;
  function vis(x, y) {
    return x >= RC.x - 180 && x <= RC.x + camViewW() + 180 &&
      y >= RC.y - 220 && y <= RC.y + camViewH() + 140;
  }
  var sv = exploreSave();
  if (typeof fase3InCave === "function" && fase3InCave()) {
    fase3PushDrawItems(vis); return;
  }
  if (typeof fase3PushDrawItems === "function") fase3PushDrawItems(vis);
  EXPLORE_CHESTS.forEach(function (ch) {
    if (vis(ch.x, ch.y)) pushDrawItem(ch.y + 14, "explore",
      { kind: "chest", ref: ch, opened: sv.chests.indexOf(ch.id) >= 0 });
  });
  EXPLORE_RESTS.forEach(function (r) {
    if (vis(r.x, r.y)) pushDrawItem(r.y + 16, "explore", { kind: "rest", ref: r });
  });
  EXPLORE_LORE.forEach(function (l) {
    if (vis(l.x, l.y)) pushDrawItem(l.y + 12, "explore",
      { kind: "lore", ref: l, read: sv.lore.indexOf(l.id) >= 0 });
  });
  var cv = EXPLORE.caravan;
  if (vis(cv.x, cv.y)) pushDrawItem(cv.y + 20, "explore", { kind: "caravan", ref: cv });
  if (proj25On()) PROJ25.tallProps.forEach(function (tp) {
    if (vis(tp.x, tp.y)) pushDrawItem(tp.y, "tall25", tp);
  });
}
function exploreDrawItem(it) {
  if (typeof fase3DrawItem === "function" && fase3DrawItem(it)) return;
  var t = G.time;
  if (it.kind === "chest") {
    var ch = it.ref;
    shadow(ch.x, ch.y + 16, 34);
    R(ch.x - 26, ch.y - 12, 52, 28, it.opened ? "#5c4a3a" : "#7a4f2c");
    R(ch.x - 26, ch.y - 22, 52, 12, it.opened ? "#4a3a2c" : "#96693b");
    R(ch.x - 4, ch.y - 16, 8, 16, it.opened ? "#8d8478" : "#ffd166");
    R(ch.x - 26, ch.y - 2, 52, 4, "#3a2415");
    if (!it.opened && Math.hypot(G.player.x - ch.x, G.player.y - ch.y) < 300)
      label(ch.x, ch.y - 40, "▣ " + ch.label.toUpperCase());
    return;
  }
  if (it.kind === "rest") {
    var r = it.ref;
    shadow(r.x, r.y + 16, 40);
    for (var i = 0; i < 7; i++) {
      var a = i / 7 * Math.PI * 2;
      R(r.x + Math.cos(a) * 30 - 6, r.y + 10 + Math.sin(a) * 13 - 5, 12, 9, "#7d7468");
    }
    R(r.x - 16, r.y + 6, 32, 7, "#5b3a22");
    R(r.x - 4, r.y - 2, 8, 12, "#6b4426");
    var fl = Math.sin(t * 9 + r.x) * 3;
    R(r.x - 11, r.y - 26 + fl * 0.4, 22, 26, "#ff8a3d");
    R(r.x - 7, r.y - 34 + fl, 14, 22, "#ffb37a");
    R(r.x - 4, r.y - 26 + fl * 0.6, 8, 14, "#fff3dd");
    if (Math.hypot(G.player.x - r.x, G.player.y - r.y) < 320)
      label(r.x, r.y - 58, "☾ " + r.name.toUpperCase());
    return;
  }
  if (it.kind === "lore") {
    var l = it.ref;
    shadow(l.x, l.y + 14, 26);
    R(l.x - 4, l.y - 6, 8, 22, "#5b3a22");
    R(l.x - 24, l.y - 34, 48, 30, it.read ? "#8d8478" : "#e8d3ae");
    R(l.x - 24, l.y - 34, 48, 6, "#7a4f2c");
    R(l.x - 17, l.y - 22, 34, 4, "#5c4a3a");
    R(l.x - 17, l.y - 14, 26, 4, "#5c4a3a");
    if (!it.read) R(l.x + 14, l.y - 44, 8, 8, "#ffd166");
    if (Math.hypot(G.player.x - l.x, G.player.y - l.y) < 300)
      label(l.x, l.y - 54, "✎ " + l.title);
    return;
  }
  if (it.kind === "caravan") {
    var cv = it.ref;
    shadow(cv.x, cv.y + 24, 78);
    ctx.save();
    ctx.translate(cv.x, cv.y);
    ctx.rotate(cv.angle || 0);
    /* carroça do Seu Firmino (frente = +x local, gira com a estrada) */
    R(-62, -34, 124, 52, "#7a4f2c");
    R(-62, -34, 124, 10, "#96693b");
    R(-54, -72, 108, 42, "#e8d3ae");
    R(-54, -72, 108, 10, "#c93a2b");
    for (var s = 0; s < 5; s++)
      R(-44 + s * 22, -62, 12, 30, s % 2 ? "#d9c49c" : "#e8d3ae");
    var goods = ["#d63a2f", "#e8a13a", "#6d9a3e", "#57c7b8", "#ffd166"];
    for (var g = 0; g < 5; g++) R(-48 + g * 22, -24, 14, 14, goods[g]);
    var wr = cv.stopped ? 0 : (t * 6) % (Math.PI * 2);
    [-42, 42].forEach(function (ox) {
      ctx.fillStyle = "#3a2415";
      ctx.beginPath(); ctx.arc(ox, 22, 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#a97744"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(wr) * 14, 22 + Math.sin(wr) * 14);
      ctx.lineTo(ox - Math.cos(wr) * 14, 22 - Math.sin(wr) * 14);
      ctx.stroke();
    });
    R(66, -58, 6, 30, "#5b3a22");
    R(60, -72, 18, 16, "#3a2415");
    R(63, -69, 12, 10, "#ffd166");
    R(25, -62, 18, 26, "#1f6f66");
    R(27, -78, 14, 16, "#c98a5a");
    R(21, -84, 26, 7, "#5b3a22");
    R(26, -92, 16, 9, "#7a4f2c");
    ctx.restore();
    label(cv.x, cv.y - 108, "🛒 CARAVANA DO SEU FIRMINO");
    return;
  }
}
function exploreDrawScreenFx() {
  if (!exploreActive || !EXPLORE) return;
  if (G.state !== "playing" && G.state !== "dialogue") return;
  if (typeof fase3InCave === "function" && fase3InCave()) {
    fase3DrawCaveDarkness(); return;
  }
  var dyn = G.eventDirector && G.eventDirector.active;
  if (dyn && dyn.id === "portal_dimensional") {
    var sx = worldToScreen(dyn.x, dyn.y).x,
      pulse = 0.75 + Math.sin(G.time * 5) * 0.25;
    var grad = ctx.createLinearGradient(sx - 34, 0, sx + 34, 0);
    grad.addColorStop(0, "rgba(179,136,255,0)");
    grad.addColorStop(0.5, "rgba(200,165,255," + (0.5 * pulse) + ")");
    grad.addColorStop(1, "rgba(179,136,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(sx - 34, 0, 68, view.h);
    ctx.fillStyle = "rgba(240,230,255," + (0.65 * pulse) + ")";
    ctx.fillRect(sx - 3, 0, 6, view.h);
  }
  var sv = exploreSave();
  function arrowTo(x, y, color, text) {
    var pos = offscreenPos(x, y);
    if (pos) drawArrow(pos.cx, pos.cy, pos.a, color, 1, text, "diamond");
  }
  if (sv.marker) arrowTo(sv.marker.x, sv.marker.y, "#ffd166", "✕ MARCADOR");
  var rest = exploreRestById(EXPLORE.lastRestId);
  if (Math.hypot(rest.x - G.player.x, rest.y - G.player.y) > 700)
    arrowTo(rest.x, rest.y, "#ffb37a", "☾ DESCANSO");
  var cv = EXPLORE.caravan;
  if (Math.hypot(cv.x - G.player.x, cv.y - G.player.y) < 1600)
    arrowTo(cv.x, cv.y, "#57c7b8", "🛒 CARAVANA");
  /* alerta de evento dinâmico na borda + passagem para o vizinho */
  var dynEv = G.eventDirector && G.eventDirector.active;
  if (dynEv && dynEv.x !== undefined)
    arrowTo(dynEv.x, dynEv.y, "#d9c2ff", "◉ EVENTO");
  var lay = EXPLORE.def.frontier;
  if (lay.portalNext && SAVE.campaign.unlocked >= EXPLORE.mapIdx + 1 &&
      (sv.regions & exploreRegionAt(lay.portalNext.x, lay.portalNext.y).bit))
    arrowTo(lay.portalNext.x, lay.portalNext.y, "#7dd8ff",
      "◉ MAPA " + (EXPLORE.mapIdx + 1));
  if (!fase3State().tower &&
      (sv.regions & exploreRegionAt(lay.tower.x, lay.tower.y).bit))
    arrowTo(lay.tower.x, lay.tower.y, "#ffd166", "▲ TORRE");
}
function exploreAddLights(add) {
  if (!exploreActive || !EXPLORE) return;
  if (typeof fase3AddLights === "function" && fase3AddLights(add)) return;
  EXPLORE_RESTS.forEach(function (r, i) {
    add(r.x, r.y - 24, 190, "255,160,80", 0.95, 120 + i);
  });
  var cv = EXPLORE.caravan;
  add(cv.x, cv.y - 64, 170, "255,190,90", 0.85, 130);
  var sv = exploreSave();
  EXPLORE_CHESTS.forEach(function (ch, i) {
    if (sv.chests.indexOf(ch.id) < 0) add(ch.x, ch.y - 18, 90, "255,209,102", 0.5, 140 + i);
  });
}
function exploreProps() {
  if (typeof fase3InCave === "function" && fase3InCave()) return [];
  if (explorePropsCache) return explorePropsCache;
  var def = EXPLORE.def, c = def.content;
  var spots = [[2100, 2050], [2750, 2850], [700, 1900], [1250, 2900],
    [700, 1000], [1150, 600], [3700, 1400], [4200, 1800], [2050, 450],
    [2800, 450], [2400, 3200], [900, 3300], [3900, 3100], [1500, 1500]];
  var list = spots.map(function (s, i) {
    var p = exploreXformPoint(c, s[0], s[1]);
    return { kind: "bioma_glow", mapIdx: def.idx, x: p[0], y: p[1],
      s: 0.8 + seeded(i * 7 + def.idx) * 0.7 };
  });
  /* brilho do bioma também no território expandido */
  for (var fi = 0; fi < 10; fi++) {
    list.push({ kind: "bioma_glow", mapIdx: def.idx,
      x: 200 + seeded(fi * 11.3 + def.idx * 7) * (def.w - 400),
      y: 200 + seeded(fi * 5.9 + def.idx * 13) * (def.h - 400),
      s: 0.8 + seeded(fi * 3 + def.idx) * 0.7 });
  }
  explorePropsCache = list;
  return list;
}
