"use strict";
/* ================= Tela inicial cinematográfica + Guia do Viajante =================
   Redesign da entrada: paisagem sombria da fronteira desenhada por código
   (serra, ruínas, cerca, árvores mortas e o sol vermelho do emblema), menu
   enxuto e todas as explicações no Guia, geradas dos dados reais do jogo
   (armas, relíquias, personagens, eventos, missões) — nenhuma regra nova.
   Navegação: toque, teclado (setas/WASD + Enter/Espaço/Esc) e controle Xbox
   (foco espacial já existente). Animação barata: camadas pré-renderizadas,
   névoa e partículas com teto por qualidade, pausa com a aba oculta (rAF)
   e quadro parado com movimento reduzido. */
var MENU_BG = { canvas: null, ctx: null, w: 0, h: 0, dpr: 1, layers: null,
  fog: null, particles: [], t: 0, px: 0, py: 0, tx: 0, ty: 0, built: false,
  staticDrawn: false };
function menuSeeded(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function menuLayer(w, h) {
  var c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h));
  return c;
}
/* silhueta de serra/chapada: crista irregular determinística */
function ridgePath(g, w, baseY, amp, seed, plateau) {
  var rnd = menuSeeded(seed), pts = [], n = 26, i, x, y;
  for (i = 0; i <= n; i++) {
    x = (i / n) * w;
    var p = plateau ? Math.round(rnd() * 5) / 5 * 0.7 + rnd() * 0.3 : rnd();
    y = baseY - p * amp - Math.sin(i * 1.7 + seed) * amp * 0.18;
    pts.push([x, y]);
  }
  g.beginPath(); g.moveTo(-4, baseY + 4);
  for (i = 0; i < pts.length; i++) {
    if (i === 0) g.lineTo(pts[i][0], pts[i][1]);
    else if (plateau) { g.lineTo(pts[i][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); }
    else {
      var mx = (pts[i - 1][0] + pts[i][0]) / 2, my = (pts[i - 1][1] + pts[i][1]) / 2;
      g.quadraticCurveTo(pts[i - 1][0], pts[i - 1][1], mx, my);
    }
  }
  g.lineTo(w + 4, baseY + 4); g.closePath();
}
function deadTree(g, x, y, s, color, rnd) {
  g.strokeStyle = color; g.lineCap = "round";
  g.lineWidth = Math.max(2, s * 0.09);
  g.beginPath(); g.moveTo(x, y);
  g.quadraticCurveTo(x + s * 0.08, y - s * 0.55, x - s * 0.05, y - s);
  g.stroke();
  var branches = 4 + Math.floor(rnd() * 3);
  for (var i = 0; i < branches; i++) {
    var t = 0.45 + rnd() * 0.5, dir = rnd() < 0.5 ? -1 : 1;
    var bx = x + (rnd() - 0.5) * s * 0.1, by = y - s * t;
    g.lineWidth = Math.max(1, s * 0.045 * (1 - t * 0.5));
    g.beginPath(); g.moveTo(bx, by);
    g.quadraticCurveTo(bx + dir * s * 0.22, by - s * 0.16,
      bx + dir * s * (0.3 + rnd() * 0.22), by - s * (0.24 + rnd() * 0.2));
    g.stroke();
  }
}
function ruinedTower(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y); g.lineTo(x + w * 0.06, y - h * 0.82);
  g.lineTo(x + w * 0.3, y - h); g.lineTo(x + w * 0.52, y - h * 0.9);
  g.lineTo(x + w * 0.78, y - h * 0.97); g.lineTo(x + w, y - h * 0.7);
  g.lineTo(x + w * 0.94, y); g.closePath(); g.fill();
  /* janela vazia acesa pelo horizonte */
  g.fillStyle = "rgba(232,180,90,.5)";
  g.fillRect(x + w * 0.4, y - h * 0.72, w * 0.16, h * 0.2);
}
function watchTower(g, x, y, w, h, color) {
  g.strokeStyle = color; g.fillStyle = color; g.lineCap = "round";
  var topY = y - h, cabinH = h * 0.2, legTop = topY + cabinH;
  g.lineWidth = Math.max(2.5, w * 0.07);
  g.beginPath();
  g.moveTo(x, y); g.lineTo(x + w * 0.24, legTop);
  g.moveTo(x + w, y); g.lineTo(x + w * 0.76, legTop);
  g.moveTo(x + w * 0.1, y - h * 0.34); g.lineTo(x + w * 0.88, y - h * 0.62);
  g.moveTo(x + w * 0.9, y - h * 0.34); g.lineTo(x + w * 0.12, y - h * 0.62);
  g.moveTo(x + w * 0.05, y - h * 0.34); g.lineTo(x + w * 0.95, y - h * 0.34);
  g.stroke();
  g.fillRect(x + w * 0.14, legTop, w * 0.72, cabinH * 0.78);
  g.beginPath();
  g.moveTo(x + w * 0.02, legTop + 2); g.lineTo(x + w * 0.5, topY);
  g.lineTo(x + w * 0.98, legTop + 2); g.closePath(); g.fill();
  g.fillStyle = "rgba(232,180,90,.55)";
  g.fillRect(x + w * 0.42, legTop + cabinH * 0.22, w * 0.16, cabinH * 0.4);
}
function brokenArch(g, x, y, w, h, color) {
  g.fillStyle = color;
  g.fillRect(x, y - h, w * 0.14, h);
  g.fillRect(x + w * 0.82, y - h * 0.78, w * 0.14, h * 0.78);
  g.beginPath();
  g.moveTo(x - w * 0.04, y - h); g.lineTo(x + w * 0.72, y - h);
  g.lineTo(x + w * 0.62, y - h * 0.82); g.lineTo(x + w * 0.16, y - h * 0.82);
  g.closePath(); g.fill();
}
function fenceLine(g, w, y, postH, color, seed, gapCenter) {
  var rnd = menuSeeded(seed);
  g.strokeStyle = color; g.fillStyle = color;
  var xs = [], x = -10;
  while (x < w + 10) { xs.push(x); x += 46 + rnd() * 30; }
  g.lineWidth = Math.max(1.5, postH * 0.07);
  [0.42, 0.78].forEach(function (f) {
    g.beginPath();
    var started = false;
    xs.forEach(function (px) {
      if (gapCenter && Math.abs(px - gapCenter) < w * 0.09) { started = false; return; }
      var py = y - postH * f + Math.sin(px * 0.01 + seed) * 2;
      if (!started) { g.moveTo(px, py); started = true; } else g.lineTo(px, py);
    });
    g.stroke();
  });
  xs.forEach(function (px) {
    if (gapCenter && Math.abs(px - gapCenter) < w * 0.07) return;
    var lean = (rnd() - 0.5) * 0.16, hh = postH * (0.85 + rnd() * 0.3);
    g.save(); g.translate(px, y); g.rotate(lean);
    g.fillRect(-postH * 0.05, -hh, postH * 0.1, hh);
    g.restore();
  });
}
function buildMenuLayers() {
  var cv = MENU_BG.canvas;
  if (!cv) return;
  var w = cv.clientWidth || window.innerWidth, h = cv.clientHeight || window.innerHeight;
  var tier = (typeof QUALITY !== "undefined") ? QUALITY.tier : 0;
  var dpr = Math.min(window.devicePixelRatio || 1, tier === 0 ? 1.5 : tier === 1 ? 1.25 : 1);
  MENU_BG.w = w; MENU_BG.h = h; MENU_BG.dpr = dpr;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  var horizon = h * 0.66, portrait = h > w, shortLand = !portrait && h < 500;
  var sunX = w * (portrait ? 0.74 : shortLand ? 0.36 : 0.7);
  var sunY = h * (portrait ? 0.44 : shortLand ? 0.58 : 0.52);
  var sunR = portrait ? w * 0.21 : h * 0.24;
  var L = {};
  /* céu + estrelas + sol vermelho com as faixas do emblema */
  L.sky = menuLayer(w * dpr, h * dpr);
  (function () {
    var g = L.sky.getContext("2d"); g.scale(dpr, dpr);
    var grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#07050e"); grad.addColorStop(0.34, "#1c0f1e");
    grad.addColorStop(0.55, "#3d1a20"); grad.addColorStop(0.66, "#6e2f1c");
    grad.addColorStop(0.72, "#2a140f"); grad.addColorStop(1, "#0d0806");
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    var rnd = menuSeeded(7101), i;
    for (i = 0; i < 130; i++) {
      var sx = rnd() * w, sy = rnd() * h * 0.42, a = 0.12 + rnd() * 0.5;
      g.fillStyle = "rgba(240,226,196," + (a * (1 - sy / (h * 0.5))).toFixed(3) + ")";
      g.fillRect(sx, sy, rnd() < 0.12 ? 2 : 1.2, rnd() < 0.12 ? 2 : 1.2);
    }
    var glow = g.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 5.2);
    glow.addColorStop(0, "rgba(240,120,60,.55)");
    glow.addColorStop(0.4, "rgba(201,80,50,.18)");
    glow.addColorStop(1, "rgba(201,80,50,0)");
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    g.beginPath(); g.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    var sg = g.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sg.addColorStop(0, "#e2574c"); sg.addColorStop(0.6, "#c93a2b");
    sg.addColorStop(1, "#8e2a1e");
    g.fillStyle = sg; g.fill();
    g.save(); g.beginPath(); g.arc(sunX, sunY, sunR, 0, Math.PI * 2); g.clip();
    g.fillStyle = "rgba(20,10,12,.85)";
    g.fillRect(sunX - sunR, sunY + sunR * 0.18, sunR * 2, sunR * 0.1);
    g.fillRect(sunX - sunR, sunY + sunR * 0.48, sunR * 2, sunR * 0.14);
    g.fillRect(sunX - sunR, sunY + sunR * 0.8, sunR * 2, sunR * 0.2);
    g.restore();
    g.strokeStyle = "rgba(236,217,168,.35)"; g.lineWidth = 1;
    g.beginPath(); g.arc(sunX, sunY, sunR + 1, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    /* nuvens do entardecer atravessando o sol */
    var crnd = menuSeeded(331), ci, cj;
    for (ci = 0; ci < 6; ci++) {
      var cx2 = w * (0.1 + crnd() * 0.84), cy2 = h * (0.32 + crnd() * 0.3);
      var cw = w * (0.2 + crnd() * 0.22), ch = 7 + crnd() * 11;
      for (cj = 0; cj < 5; cj++) {
        var ox = (cj - 2) * cw * 0.17, oy = Math.sin(cj * 1.7 + ci) * ch * 0.35;
        g.fillStyle = "rgba(38,13,18," + (0.1 + crnd() * 0.1).toFixed(2) + ")";
        g.beginPath();
        g.ellipse(cx2 + ox, cy2 + oy, cw * (0.2 + crnd() * 0.12), ch, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = "rgba(232,120,70,.1)";
      g.beginPath(); g.ellipse(cx2, cy2 - ch * 0.7, cw * 0.3, ch * 0.45, 0, 0, Math.PI * 2); g.fill();
    }
    /* passaros voltando para o ninho, silhueta diante do sol */
    g.strokeStyle = "rgba(16,7,10,.85)"; g.lineCap = "round";
    var brnd = menuSeeded(777);
    for (ci = 0; ci < 6; ci++) {
      var bx = sunX - sunR * (0.15 + brnd() * 0.85);
      var by = sunY - sunR * (0.1 + brnd() * 0.55), bs = 4 + brnd() * 5;
      g.lineWidth = Math.max(1.2, bs * 0.24);
      g.beginPath();
      g.moveTo(bx - bs, by);
      g.quadraticCurveTo(bx - bs * 0.4, by - bs * 0.62, bx, by);
      g.quadraticCurveTo(bx + bs * 0.4, by - bs * 0.62, bx + bs, by);
      g.stroke();
    }
  })();
  /* serra distante + ruínas */
  L.far = menuLayer(w * dpr, h * dpr);
  (function () {
    var g = L.far.getContext("2d"); g.scale(dpr, dpr);
    g.fillStyle = "#251627";
    ridgePath(g, w, horizon + 2, h * 0.125, 4102, false); g.fill();
    g.fillStyle = "rgba(232,170,100,.08)";
    ridgePath(g, w, horizon + 2, h * 0.125, 4102, false); g.fill();
    ruinedTower(g, w * 0.09, horizon - h * 0.02, Math.min(56, w * 0.08), h * 0.15, "#1e1220");
    brokenArch(g, w * 0.84, horizon - h * 0.015, Math.min(104, w * 0.15), h * 0.1, "#1e1220");
    watchTower(g, w * 0.855, horizon + h * 0.01,
      Math.min(92, Math.max(46, w * 0.13)), h * (portrait ? 0.2 : 0.3), "#180d18");
    var rnd = menuSeeded(910);
    for (var i = 0; i < 7; i++)
      deadTree(g, w * (0.04 + rnd() * 0.92), horizon - rnd() * h * 0.02,
        h * (0.05 + rnd() * 0.04), "#241426", rnd);
  })();
  /* colinas do meio + cerca distante */
  L.mid = menuLayer(w * dpr, h * dpr);
  (function () {
    var g = L.mid.getContext("2d"); g.scale(dpr, dpr);
    g.fillStyle = "#1a0f16";
    ridgePath(g, w, h * 0.8, h * 0.1, 6207, false); g.fill();
    fenceLine(g, w, h * 0.745, h * 0.045, "#150b10", 3301, w * 0.5);
    var rnd = menuSeeded(515);
    deadTree(g, w * 0.16, h * 0.76, h * 0.17, "#120a10", rnd);
    deadTree(g, w * 0.88, h * 0.75, h * 0.13, "#120a10", rnd);
    deadTree(g, w * 0.3, h * 0.79, h * 0.09, "#120a10", rnd);
  })();
  /* chão próximo: estrada de poeira, cerca grande, capim */
  L.near = menuLayer(w * dpr, h * dpr);
  (function () {
    var g = L.near.getContext("2d"); g.scale(dpr, dpr);
    var grad = g.createLinearGradient(0, h * 0.78, 0, h);
    grad.addColorStop(0, "#170d0a"); grad.addColorStop(1, "#050303");
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(0, h * 0.82);
    g.quadraticCurveTo(w * 0.5, h * 0.76, w, h * 0.83);
    g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    /* estrada de terra vermelha fugindo para o horizonte */
    var road = g.createLinearGradient(0, h * 0.8, 0, h);
    road.addColorStop(0, "rgba(142,42,30,.16)"); road.addColorStop(1, "rgba(110,34,24,.34)");
    g.fillStyle = road;
    g.beginPath();
    g.moveTo(w * 0.485, h * 0.8); g.lineTo(w * 0.515, h * 0.8);
    g.lineTo(w * 0.66, h); g.lineTo(w * 0.34, h); g.closePath(); g.fill();
    fenceLine(g, w, h * 0.9, h * 0.085, "#0b0608", 7703, w * 0.5);
    var rnd = menuSeeded(2024), i;
    g.strokeStyle = "#0b0608"; g.lineCap = "round";
    for (i = 0; i < 90; i++) {
      var gx = rnd() * w, gy = h * (0.84 + rnd() * 0.16), gs = 6 + rnd() * 16;
      g.lineWidth = 1.4;
      for (var b = -2; b <= 2; b++) {
        g.beginPath(); g.moveTo(gx, gy);
        g.quadraticCurveTo(gx + b * 3, gy - gs * 0.7, gx + b * 5.5, gy - gs);
        g.stroke();
      }
    }
    deadTree(g, w * 0.04, h * 0.94, h * 0.22, "#070405", rnd);
    deadTree(g, w * 0.97, h * 0.92, h * 0.18, "#070405", rnd);
  })();
  /* sprite de névoa reutilizável */
  MENU_BG.fog = menuLayer(360, 90);
  (function () {
    var g = MENU_BG.fog.getContext("2d");
    var fg = g.createRadialGradient(180, 45, 8, 180, 45, 175);
    fg.addColorStop(0, "rgba(216,196,168,.55)");
    fg.addColorStop(0.6, "rgba(190,160,140,.22)");
    fg.addColorStop(1, "rgba(190,160,140,0)");
    g.fillStyle = fg;
    g.save(); g.translate(180, 45); g.scale(1, 0.26); g.translate(-180, -45);
    g.beginPath(); g.arc(180, 45, 178, 0, Math.PI * 2); g.fill(); g.restore();
  })();
  MENU_BG.layers = L;
  MENU_BG.built = true;
  MENU_BG.staticDrawn = false;
  /* partículas douradas: teto por qualidade */
  var cap = tier === 0 ? 56 : tier === 1 ? 34 : 16;
  var rnd2 = menuSeeded(4242);
  MENU_BG.particles = [];
  for (var i = 0; i < cap; i++) {
    MENU_BG.particles.push({ x: rnd2() * w, y: rnd2() * h,
      r: 0.8 + rnd2() * 2.1, sp: 4 + rnd2() * 11, ph: rnd2() * 6.28,
      a: 0.25 + rnd2() * 0.6, ember: rnd2() < 0.5 });
  }
}
function drawMenuBg(dt) {
  var cv = MENU_BG.canvas, g = MENU_BG.ctx;
  if (!cv || !g) return;
  if (!MENU_BG.built) buildMenuLayers();
  var w = MENU_BG.w, h = MENU_BG.h, L = MENU_BG.layers;
  var reduced = (typeof SETTINGS !== "undefined" && SETTINGS.reducedFx);
  MENU_BG.t += dt;
  var t = reduced ? 0 : MENU_BG.t;
  MENU_BG.px += (MENU_BG.tx - MENU_BG.px) * Math.min(1, dt * 2.2);
  MENU_BG.py += (MENU_BG.ty - MENU_BG.py) * Math.min(1, dt * 2.2);
  var drift = reduced ? 0 : Math.sin(t * 0.045) * 6;
  var px = reduced ? 0 : MENU_BG.px, py = reduced ? 0 : MENU_BG.py;
  g.setTransform(MENU_BG.dpr, 0, 0, MENU_BG.dpr, 0, 0);
  g.drawImage(L.sky, 0, 0, w, h);
  g.drawImage(L.far, drift * 0.35 + px * -5, py * -2, w, h);
  /* névoa entre as camadas */
  var fogBands = [[0.655, 0.24, 1.5, 9], [0.72, 0.32, 2.1, -6], [0.8, 0.4, 2.8, 4.5]];
  for (var f = 0; f < fogBands.length; f++) {
    var band = fogBands[f], fw = w * band[2], fh = h * 0.16;
    var fx = ((t * band[3]) % (fw * 0.5)) - fw * 0.25;
    g.globalAlpha = band[1];
    g.drawImage(MENU_BG.fog, fx - fw * 0.25, h * band[0] - fh / 2, fw, fh);
    g.drawImage(MENU_BG.fog, fx + fw * 0.72, h * band[0] - fh / 2, fw, fh);
  }
  g.globalAlpha = 1;
  g.drawImage(L.mid, drift * 0.7 + px * -10, py * -3.5, w, h);
  g.drawImage(L.near, drift + px * -16, py * -5, w, h);
  /* partículas douradas subindo devagar */
  if (!reduced) {
    for (var i = 0; i < MENU_BG.particles.length; i++) {
      var p = MENU_BG.particles[i];
      p.y -= p.sp * dt;
      p.x += Math.sin(t * 0.7 + p.ph) * 7 * dt;
      if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
      var tw = 0.55 + 0.45 * Math.sin(t * 1.6 + p.ph * 3);
      g.fillStyle = p.ember
        ? "rgba(255,138,66," + (p.a * tw).toFixed(3) + ")"
        : "rgba(236,205,140," + (p.a * tw).toFixed(3) + ")";
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
    }
  }
  MENU_BG.staticDrawn = reduced;
}
function menuBgFrame(dt) {
  var start = $("startScreen");
  if (!start || start.classList.contains("hidden")) return;
  if (document.hidden) return; /* rAF já pausa; cinto e suspensório */
  var reduced = (typeof SETTINGS !== "undefined" && SETTINGS.reducedFx);
  if (reduced && MENU_BG.staticDrawn && MENU_BG.built) return;
  drawMenuBg(Math.min(dt || 0.016, 0.05));
}
function initMenuBg() {
  MENU_BG.canvas = $("menuBg");
  if (!MENU_BG.canvas) return;
  MENU_BG.ctx = MENU_BG.canvas.getContext("2d");
  buildMenuLayers();
  drawMenuBg(0.016);
  var resizeT = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () { buildMenuLayers(); drawMenuBg(0.016); }, 120);
  });
  /* parallax discreto do mouse no PC (toque não mexe) */
  $("startScreen").addEventListener("pointermove", function (ev) {
    if (ev.pointerType !== "mouse") return;
    MENU_BG.tx = (ev.clientX / window.innerWidth - 0.5) * 2;
    MENU_BG.ty = (ev.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
}

/* ---------- abrir/fechar jornada, guia e créditos ---------- */
function openDarkScreen(id, focusId) {
  AudioSys.init();
  hideMetaScreens();
  $(id).classList.remove("hidden");
  if (id === "journeyScreen") { refreshStartScreen(); refreshDailyInfo(); }
  if (id === "guideScreen") renderGuideTab(guideTabAtual);
  var f = focusId && $(focusId);
  if (f) f.focus();
  updateScrollHints();
}
function closeDarkScreen(id) {
  $(id).classList.add("hidden");
  refreshStartScreen();
  var back = id === "journeyScreen" ? "newJourneyBtn"
    : id === "guideScreen" ? "guideBtn" : "creditsBtn";
  if ($(back)) $(back).focus();
}

/* ---------- Guia do Viajante: conteúdo dos dados reais ---------- */
var guideTabAtual = "controles";
function guideEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function guideCards(items) {
  return "<div class='guide-grid'>" + items.map(function (it) {
    return "<div class='guide-card'><h4>" + it[0] + "</h4><p>" + it[1] + "</p></div>";
  }).join("") + "</div>";
}
function guideControles() {
  return "<h3>Celular</h3>" +
    "<p>Joystick virtual à esquerda move o personagem (inclinar pouco anda devagar). " +
    "À direita ficam <b>ATAQUE</b>, <b>ESQUIVA</b> e <b>HABIL.</b> (habilidade, que " +
    "pulsa quando está pronta); a <b>mochila</b> discreta na lateral esquerda guarda " +
    "consumíveis de uso único — <b>toque num slot " +
    "para usar</b> (bomba, garrafa, pimenta, véu). O botão " +
    "<b>FALAR</b> aparece perto de quem tem conversa. O anel ao redor do botão mostra a " +
    "recarga, com os segundos no canto. Região e objetivo aparecem só quando mudam " +
    "(toque no selo para rever; no minimapa, toque amplia). Tamanho dos botões, " +
    "sensibilidade do joystick e <b>HUD compacto/completo</b> ficam nas " +
    "<b>Configurações</b>.</p>" +
    "<h3>Teclado</h3>" +
    "<p><kbd>WASD</kbd> ou <kbd>setas</kbd> move · <kbd>J</kbd> ou <kbd>Espaço</kbd> ataca " +
    "(segurar repete) · <kbd>K</kbd> ou <kbd>Shift</kbd> esquiva · <kbd>L</kbd> habilidade · " +
    "<kbd>E</kbd> fala e interage · <kbd>Q</kbd> usa o consumível selecionado · " +
    "<kbd>R</kbd> troca o selecionado · <kbd>P</kbd> ou <kbd>Esc</kbd> pausa.</p>" +
    "<p>Nos menus: <kbd>setas</kbd>/<kbd>WASD</kbd> navega, <kbd>Enter</kbd> ou " +
    "<kbd>Espaço</kbd> confirma, <kbd>Esc</kbd> volta. Na tela de build, as teclas " +
    "<kbd>8</kbd>–<kbd>0</kbd> escolhem o personagem, <kbd>1</kbd>–<kbd>4</kbd> a arma e " +
    "<kbd>5</kbd>–<kbd>7</kbd> a habilidade. No mapa da run, <kbd>←</kbd>/<kbd>→</kbd> " +
    "escolhe o nó e <kbd>Enter</kbd> entra.</p>" +
    "<h3>Controle Xbox (Bluetooth ou USB)</h3>" +
    "<p>No Android, abra <b>Configurações → Bluetooth</b>, segure o botão de pareamento " +
    "do controle até o logo piscar e toque no controle na lista. Depois volte ao jogo e " +
    "<b>aperte qualquer botão</b> — ele é detectado na hora. No PC, pareie pelo Bluetooth " +
    "do sistema ou ligue no cabo USB. Se desconectar no meio da luta, o jogo pausa sozinho.</p>" +
    "<p>Analógico esquerdo move (a força controla a velocidade) · analógico direito mira · " +
    "D-pad move · <span class='xb xb-x'>X</span> ou <span class='xb-pill'>RT</span> ataca " +
    "(segurar repete) · <span class='xb xb-a'>A</span> ou <span class='xb-pill'>LT</span> " +
    "esquiva · <span class='xb xb-y'>Y</span> ou <span class='xb-pill'>RB</span> habilidade · " +
    "<span class='xb xb-b'>B</span> ou <span class='xb-pill'>LB</span> fala/interage · " +
    "<span class='xb-pill'>L3</span> usa consumível · <span class='xb-pill'>R3</span> troca · " +
    "<span class='xb-pill'>☰</span> pausa · <span class='xb-pill'>⧉</span> mapa da run.</p>" +
    "<p>Nos menus: D-pad/analógico move o foco, <span class='xb xb-a'>A</span> confirma, " +
    "<span class='xb xb-b'>B</span> volta, <span class='xb-pill'>LB</span>/" +
    "<span class='xb-pill'>RB</span> troca de página ou ajusta o item focado (neste guia, " +
    "troca de aba). Zona morta, vibração, inverter mira e teste de botões ao vivo ficam " +
    "nas <b>Configurações</b>. Tocar na tela ou teclar devolve os prompts de toque/teclado " +
    "na hora.</p>";
}
function guideJornada() {
  var nodes = Object.keys(NODE_TYPES).map(function (id) {
    return "<b>" + uiIco(NODE_TYPES[id].ico, "", NODE_TYPES[id].icon) + NODE_TYPES[id].label + "</b>";
  }).join(" · ");
  var events = DYNAMIC_EVENTS.filter(function (e) { return e.scheduled; })
    .map(function (e) {
      return [glyphIco(e.icon) + guideEsc(e.name),
        guideEsc(e.objective) + " <span class='guide-note'>(" +
        EVENT_RARITIES[e.rarity].name.toLowerCase() + ")</span>"];
    });
  var maps = CAMPAIGN_MAPS.map(function (m) {
    var done = SAVE && SAVE.campaign.completed.indexOf(m.idx) >= 0;
    var locked = SAVE && m.idx > SAVE.campaign.unlocked;
    return "<li><b>" + m.idx + ". " + guideEsc(m.name) + "</b> — chefe " +
      guideEsc(m.boss) + " · " + guideEsc(m.mechName.toLowerCase()) +
      (done ? " · <b>✓ vencido</b>" : locked ? " · 🔒 bloqueado" : " · liberado") + "</li>";
  }).join("");
  return "<h3>Como funciona uma run</h3>" +
    "<p>Você monta a build (personagem, arma e habilidade) e entra no <b>mapa da run</b>: " +
    "cada capítulo é uma rota com <b>bifurcações</b> — você escolhe o próximo nó entre os " +
    "caminhos abertos, e nó vencido não se repete. A run salva sozinha ao chegar no mapa: " +
    "dá para fechar o jogo e <b>Continuar</b> depois, neste aparelho.</p>" +
    "<p>Tipos de nó: " + nodes + ".</p>" +
    "<p>A rota é gerada com <b>respiro</b>: nó pesado (elite, mini-chefe) nunca aponta só " +
    "para outro pesado havendo descanso, Firmino ou evento ao lado, o chefe fica sempre " +
    "no fim do capítulo e as recompensas de moeda têm <b>teto por capítulo</b> — nenhuma " +
    "run fica abundante demais nem punitiva por azar.</p>" +
    "<p>Cada nó de missão tem um <b>objetivo principal</b> (sempre no alto da tela) e, " +
    "muitas vezes, um <b>objetivo opcional</b> que paga recompensa extra — falhar no " +
    "opcional não trava nada. Combate, elite, mini-chefe e chefe pagam <b>escolha de " +
    "relíquia</b>; coletar, escoltar e fugir pagam moedas (e relíquia extra se o opcional " +
    "for cumprido).</p>" +
    "<h3>Os três caminhos</h3>" +
    guideCards([
      ["Campanha · 15 mapas", "Depois do prólogo, quinze biomas em sequência: cada um com " +
        "mecânica ambiental própria, 5 inimigos comuns, 2 elites, 1 mini-chefe e um chefe que destrói a arena " +
        "em fases. Vença o chefe para desbloquear o próximo; mapa liberado pode ser " +
        "revisitado por recompensa menor. Abre direto pelo <b>MAPAS</b> do menu principal " +
        "(ou por Nova Jornada → Campanha)."],
      ["Run clássica · Prólogo", "Dois capítulos: Praça e Estrada de Terra, depois Mata e " +
        "Rio. No caminho, o Touro Bravo guarda a estrada, o Carcará-Rei manda no céu da " +
        "praça e a Boitatá acende a mata."],
      ["Desafio do Dia", "Rota, arma, habilidade e modificadores iguais para todo mundo " +
        "naquele dia (bônus de Poeira não valem aqui, para ser justo). A melhor pontuação " +
        "fica só neste aparelho, sem ranking online."]
    ]) +
    "<h3>Descanso e comerciante</h3>" +
    "<p>No <b>descanso</b> (☾) você escolhe: curar <b>ou</b> fortalecer a build — não os " +
    "dois. O <b>Seu Firmino</b> (◉), mascate da fronteira, vende relíquias, cura e troca " +
    "da banca por moedas da run. Moeda não gasta não vira nada no fim: gaste.</p>" +
    "<h3>Eventos</h3>" +
    "<p>De vez em quando o céu fecha e um evento maior toma o nó — sempre com aviso e " +
    "tempo de preparo. Se o vento uivar, é redemoinho: ele também pega os bichos, então " +
    "atraia a horda para dentro dele. Os eventos que podem aparecer:</p>" +
    guideCards(events) +
    "<h3>🗺 Exploração livre (15 mapas)</h3>" +
    "<p>Na tela da campanha, todo mapa <b>desbloqueado</b> tem o botão <b>EXPLORAR</b>: " +
    "o bioma vira um mundo amplo com <b>5–6 regiões nomeadas</b> — a arena original, " +
    "região de emboscada com passagem secreta, território opcional do mini-chefe com " +
    "baú raro, território dos 2 elites com atalho que abre por dentro e a arena " +
    "aberta do chefe. Patrulhas, territórios, emboscadas, baús, registros de " +
    "história, caravana do Seu Firmino, portal dimensional e criatura rara que só " +
    "aparece à noite. O dia passa enquanto você explora (dia → entardecer → noite) " +
    "e a <b>mecânica ambiental do bioma</b> continua valendo (gelo, lava, corrente, " +
    "gás, vento, esteira, portais, anel que encolhe…).</p>" +
    "<p><b>Descansos ☾</b> curam e viram seu ponto de retorno: morrer na exploração " +
    "devolve ao último descanso, perde as moedas da sessão e mantém descobertas, " +
    "Poeira e progresso da campanha. Derrotar o chefe no território dele rende " +
    "Poeira e conquista, mas <b>não desbloqueia o próximo mapa</b> — isso continua " +
    "sendo na run de nós. Mapa da exploração: botão 🗺, tecla <b>M</b>/<b>Tab</b> ou " +
    "<b>View</b> no controle Xbox; toque no mapa para marcar um ponto seu. Cada mapa " +
    "guarda suas descobertas separadas neste aparelho.</p>" +
    "<h3>Os 15 mapas da campanha</h3><ul>" + maps + "</ul>";
}
function guideCombate() {
  var weapons = Object.keys(WEAPONS).map(function (id) {
    var w = WEAPONS[id];
    return [uiIco(WEAPON_ICO[w.id] || "facao", "", "⚔") + guideEsc(w.name), guideEsc(w.desc)];
  });
  var abilities = Object.keys(ABILITIES).map(function (id) {
    var a = ABILITIES[id];
    return [uiIco(ABILITY_ICO[a.id] || "grito", "", "✦") + guideEsc(a.name) + " <span class='guide-note'>(recarga " + a.cd + "s)</span>",
      guideEsc(a.desc)];
  });
  return "<h3>Ataque e combo</h3>" +
    "<p>O ataque é um <b>combo de 3 golpes</b>: os marcadores sob a barra de esquiva " +
    "mostram em qual golpe você está e quanto tempo resta da janela. O <b>3º golpe</b> é " +
    "o forte de cada arma — interrompe preparo de inimigo e muda conforme a arma. Segurar " +
    "o botão repete o ataque; mirar é na direção do movimento (ou do analógico direito).</p>" +
    guideCards(weapons) +
    "<p class='guide-note'>Cada arma tem 2 evoluções que podem aparecer nas escolhas de " +
    "relíquia durante a run.</p>" +
    "<h3>Esquiva</h3>" +
    "<p>A esquiva rola na direção do movimento (parado, rola para onde você olha) e dá " +
    "<b>invencibilidade curta</b> — atravessa golpe, projétil e até o redemoinho. A barra " +
    "azul-esverdeada e o anel do botão mostram a recarga. Esquivar no instante certo vale " +
    "mais que vida cheia: o preparo do inimigo (o brilho e a pausa antes do golpe) é o " +
    "sinal para rolar.</p>" +
    "<h3>Habilidades</h3>" + guideCards(abilities) +
    "<h3>Armas temporárias de horda · 10 segundos</h3>" +
    "<p>Quando a horda cresce demais (muito bicho vivo e na fila, evento " +
    "junto, ou muita patrulha em fúria na exploração), <b>1 ou 2 armas " +
    "temporárias</b> surgem no mapa com <b>feixe de luz, nome e seta na " +
    "borda</b> se estiverem fora da tela. Passe por cima para pegar: ela " +
    "troca sua arma por <b>exatos 10 segundos</b> (nome e contagem no " +
    "alto da tela) e depois sua arma da build volta sozinha. Não vai " +
    "para a mochila, não salva e não aparece toda hora — tem recarga " +
    "entre surgimentos. O ataque é o mesmo botão segurado (toque, " +
    "<kbd>J</kbd>/Espaço ou <span class='xb-pill'>X</span>/<span class='xb-pill'>RT</span>), " +
    "com a mesma mira assistida; combo, crítico, queimadura e maldições " +
    "da build continuam valendo.</p>" +
    guideCards(TEMP_WEAPON_IDS.map(function (id) {
      var d = TEMP_WEAPONS[id];
      return [glyphIco(d.icon) + guideEsc(d.name) +
        " <span class='guide-note'>(10s" +
        (id === "total" ? " · raríssima · 3 tiros" : "") + ")</span>",
        guideEsc(d.desc)];
    })) +
    "<h3>Mochila — consumíveis de uso único</h3>" +
    "<p>Item guardado é decisão guardada: cada um tem teto de carga e some ao usar. " +
    "Você começa com <b>1 bomba</b>; o resto vem de baús da exploração, da banca/caravana " +
    "do Seu Firmino e de drop raro de elite. Toque no slot, <kbd>Q</kbd> ou " +
    "<span class='xb-pill'>L3</span> usa; <kbd>R</kbd>/<span class='xb-pill'>R3</span> troca.</p>" +
    guideCards(CONSUMABLE_IDS.map(function (id) {
      var d = CONSUMABLES[id];
      return [glyphIco(d.icon) + guideEsc(d.name) + " <span class='guide-note'>(máx. " +
        d.cap + " · " + d.price + " moedas no Firmino)</span>", guideEsc(d.desc)];
    })) +
    "<h3>Inimigos especiais</h3>" +
    "<p><b>Elites</b> (★) são versões maiores e mais bravas, com recompensa maior. " +
    "<b>Voadores</b> (carcarás, marimbondos) se leem pela sombra no chão. Quem <b>atira</b> " +
    "precisa de linha de visão — cobertura destrutível bloqueia o tiro, mas some com o " +
    "dano. Caixas e barris quebram: barril explode e machuca todo mundo, inclusive você. " +
    "Na campanha, cada mapa tem 5 comuns, 2 elites, 1 mini-chefe, 1 chefe e estruturas que desabam, explodem " +
    "em cadeia ou abrem rota — o cenário é arma e armadilha ao mesmo tempo.</p>" +
    "<h3>Contra chefes</h3>" +
    "<p>Chefe anuncia o golpe antes de bater: círculo ou faixa no chão é onde o dano vai " +
    "cair — saia, espere, e bata na recuperação. Na campanha, o chefe <b>destrói a arena " +
    "em fases</b> (cobertura some, rota abre, o anel seguro encolhe), então não se " +
    "acostume com o terreno. Guarde a habilidade para a janela depois do ataque grande, " +
    "e não tenha vergonha de usar o vento, os barris e os destroços contra ele.</p>";
}
function guideProgressao() {
  var chars = Object.keys(CHARACTERS).map(function (id) {
    var c = CHARACTERS[id], owned = charUnlocked(id);
    return [guideEsc(c.name) + (owned ? "" : " " + uiIco("cadeado", "", "🔒")),
      guideEsc(c.desc) +
      (c.trivia ? "<br><i>“" + guideEsc(c.trivia) + "”</i>" : "") +
      "<br><span class='guide-note'>Vida " + c.hp + " · velocidade " +
      c.speed + " · esquiva " + String(c.dodgeCd).replace(".", ",") + "s · sugere " +
      WEAPONS[c.weapon].name + " + " + ABILITIES[c.ability].name +
      (owned ? "." : ". Como libera: " + guideEsc(c.unlockText) + ".") + "</span>"];
  });
  var families = Object.keys(FAMILIES).map(function (id) {
    var f = FAMILIES[id];
    var names = RELICS.filter(function (r) { return r.family === id; })
      .map(function (r) { return r.name; }).join(", ");
    return [uiIco(ICON_KEY[f.icon] || "vento", "", "◆") + guideEsc(f.name),
      "2 da família: " + guideEsc(f.set2) + ". 4 da família: " + guideEsc(f.set4) +
      ".<br><span class='guide-note'>" + guideEsc(names) + ".</span>"];
  });
  var unlocks = META_UNLOCKS.map(function (u) {
    return "<li><b>" + guideEsc(u.name) + "</b> (" + u.cost + " de Poeira" +
      (hasUnlock(u.id) ? " · ✓ seu" : "") + ") — " + guideEsc(u.desc) + "</li>";
  }).join("");
  var achDone = SAVE ? Object.keys(SAVE.achievements).length : 0;
  return "<h3>Poeira de Estrada</h3>" +
    "<p>Você tem <b>" + uiIco("poeira", "", "✦") + (SAVE ? SAVE.meta.dust : 0) + " de Poeira</b> (" +
    (SAVE ? SAVE.meta.totalDust : 0) + " juntadas no total). Poeira é a moeda entre " +
    "runs: nó vencido rende +" + META_EARN.node + ", mini-chefe +" + META_EARN.miniboss +
    ", chefe +" + META_EARN.boss + ", objetivo opcional +" + META_EARN.optional +
    ", vencer a run +" + META_EARN.win + " e terminar o Desafio do Dia +" +
    META_EARN.dailyFinish + ". Gaste em vantagens permanentes leves — nada aqui vence " +
    "chefe por você, e nada custa dinheiro de verdade.</p>" +
    "<ul>" + unlocks + "</ul>" +
    "<h3>Personagens</h3>" + guideCards(chars) +
    "<h3>Relíquias</h3>" +
    "<p>São <b>" + RELICS.length + " relíquias em " + Object.keys(FAMILIES).length +
    " famílias</b>, escolhidas depois de combates e elites (ou compradas do Seu Firmino). " +
    "Juntar a mesma família fecha conjunto; pares específicos viram <b>fusão</b> — as duas " +
    "se fundem numa só, mais forte, contando para as duas famílias.</p>" +
    "<p>Toda relíquia carrega o <b>⟡ selo de origem</b> do bioma onde caiu (nome e cor " +
    "no cartão e na build) com um efeito menor próprio — um por bioma distinto. E de vez " +
    "em quando aparece uma <b>☠ maldição</b>: relíquia extrema e opcional que troca uma " +
    "coisa pela outra (dano pela metade atacando 3× mais rápido, dano ×2,5 andando " +
    "pesado, vida pela metade com crítico alto). Dá para banir ou pular — aceitar é pacto.</p>" +
    guideCards(families) +
    "<h3>Conquistas e histórico</h3>" +
    "<p>Você já abriu <b>" + achDone + " de " + ACHIEVEMENTS.length + " conquistas</b>. " +
    "Estatísticas, últimas runs e a lista completa ficam nos botões abaixo — só números " +
    "reais deste aparelho.</p>";
}
function guideSegredos() {
  var side = SIDE_MISSIONS.map(function (m) {
    return [glyphIco(m.icon) + guideEsc(m.name),
      guideEsc(m.objective) + ". <span class='guide-note'>Falha se: " +
      guideEsc(m.fail) + ".</span>"];
  });
  var secrets = SECRET_MISSIONS.map(function (m) {
    var done = SAVE && SAVE.achievements[m.achievement];
    return ["★ " + (done ? guideEsc(m.name) : "???"),
      done ? "Você já fez: " + guideEsc(m.objective.toLowerCase()) + "."
           : "<span class='guide-note'>" + guideEsc(m.hint) + "</span>"];
  });
  return "<h3>Portais e eventos lendários</h3>" +
    "<p>Se um <b>portal roxo</b> abrir, destruir o núcleo paga recompensa maior que só " +
    "sobreviver até ele fechar — mas o núcleo revida com descargas marcadas no chão. Se " +
    "cápsulas descerem dos feixes de luz, derrube o Comandante (ou o Imperador) para " +
    "encerrar a invasão. Olhos vermelhos no mato são zumbis robóticos: contenha as ondas " +
    "e derrube o Titã Infectado. E cuidado com o touro mutante: ao apanhar, ele se divide " +
    "em dois menores, até o limite — derrube a manada inteira.</p>" +
    "<h3>Missões secundárias ◆</h3>" +
    "<p>Cada evento maior pode trazer uma missão extra na pílula <b>◆</b> do canto — uma " +
    "por vez, com objetivo, progresso e recompensa declarados (moedas, Poeira, cura ou " +
    "até escolha de relíquia). Falhar ou deixar expirar <b>não trava a run</b>: só perde " +
    "a recompensa extra. As que podem aparecer:</p>" +
    guideCards(side) +
    "<h3>Segredos ★</h3>" +
    "<p>Há segredos escondidos na fronteira, revelados só quando você os faz sem saber — " +
    "pagam moedas e Poeira na hora e viram conquista. As pistas são só estas:</p>" +
    guideCards(secrets) +
    "<p class='guide-note'>Recompensas especiais também moram nos objetivos opcionais de " +
    "nó e nos eventos lendários: quem arrisca declarado, colhe declarado.</p>";
}
var GUIDE_RENDER = { controles: guideControles, jornada: guideJornada,
  combate: guideCombate, progressao: guideProgressao, segredos: guideSegredos };
function renderGuideTab(tab) {
  if (!GUIDE_RENDER[tab]) tab = "controles";
  guideTabAtual = tab;
  document.querySelectorAll(".guide-tab").forEach(function (b) {
    b.setAttribute("aria-selected", b.getAttribute("data-guide-tab") === tab ? "true" : "false");
  });
  var body = $("guideBody");
  body.innerHTML = GUIDE_RENDER[tab]();
  body.style.animation = "none"; void body.offsetWidth; body.style.animation = "";
  var panel = $("guideScreen").querySelector(".panel");
  if (panel) panel.scrollTop = 0;
  updateScrollHints();
}
function guideStepTab(delta) {
  var tabs = ["controles", "jornada", "combate", "progressao", "segredos"];
  var i = tabs.indexOf(guideTabAtual);
  renderGuideTab(tabs[(i + delta + tabs.length) % tabs.length]);
}

/* ---------- configurações: tela cheia + vibração do celular ---------- */
function syncMenuSettingsUI() {
  var fs = $("fullscreenBtn"), pv = $("phoneVibrateBtn");
  if (fs) {
    var supported = !!(document.documentElement.requestFullscreen ||
      document.documentElement.webkitRequestFullscreen);
    fs.disabled = !supported;
    fs.textContent = !supported ? "Não suportado neste navegador"
      : (document.fullscreenElement || document.webkitFullscreenElement)
        ? "Sair da tela cheia" : "Entrar em tela cheia";
  }
  if (pv && SAVE) pv.textContent = SAVE.settings.phoneVibrate !== false ? "Ligada" : "Desligada";
}
function toggleFullscreen() {
  var el = document.documentElement;
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else if (el.requestFullscreen) {
      var p = el.requestFullscreen();
      if (p && p.catch) p.catch(function () {
        $("settingsStatus").textContent =
          "O navegador não deixou entrar em tela cheia agora — tente de novo ou use o menu do navegador.";
      });
    } else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } catch (e) {
    $("settingsStatus").textContent =
      "Tela cheia não disponível aqui — o jogo continua igual, só sem ocupar a tela toda.";
  }
}

/* ---------- teclado nos menus (setas/WASD + Espaço; Enter é nativo) ---------- */
function kbMenuOverlay() {
  var ids = ["confirmScreen", "settingsScreen", "metaScreen", "achScreen",
    "guideScreen", "creditsScreen", "campaignScreen", "journeyScreen", "startScreen"];
  for (var i = 0; i < ids.length; i++) {
    var el = $(ids[i]);
    if (el && !el.classList.contains("hidden")) return el;
  }
  return null;
}
function kbFocusables(container) {
  var nodes = container.querySelectorAll(
    "button:not(:disabled), input:not(:disabled), select:not(:disabled), " +
    "textarea:not(:disabled), [tabindex='0']");
  var out = [];
  for (var i = 0; i < nodes.length; i++) {
    var el = nodes[i];
    if (el.classList.contains("hidden")) continue;
    var r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    out.push(el);
  }
  return out;
}
function kbNav(dir) {
  var ov = kbMenuOverlay();
  if (!ov) return false;
  var list = kbFocusables(ov);
  if (!list.length) return false;
  var cur = list.indexOf(document.activeElement) >= 0 ? document.activeElement : null;
  if (!cur) {
    var pref = ov.id === "startScreen"
      ? (!$("continueBtn").disabled ? $("continueBtn") : $("newJourneyBtn"))
      : list[0];
    pref.focus();
    return true;
  }
  var cr = cur.getBoundingClientRect();
  var cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
  var best = null, bestScore = Infinity, wrap = null, wrapScore = Infinity;
  list.forEach(function (el) {
    if (el === cur) return;
    var r = el.getBoundingClientRect();
    var dx = (r.left + r.width / 2) - cx, dy = (r.top + r.height / 2) - cy;
    var primary = dir === "right" ? dx : dir === "left" ? -dx
      : dir === "down" ? dy : -dy;
    var perp = (dir === "left" || dir === "right") ? Math.abs(dy) : Math.abs(dx);
    if (primary > 6) {
      var score = primary + perp * 2.6;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    var wScore = -primary + perp * 2.6;
    if (primary < -6 && wScore < wrapScore) { wrapScore = wScore; wrap = el; }
  });
  var target = best || wrap || cur;
  target.focus();
  try { target.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e) {}
  return true;
}
window.addEventListener("keydown", function (ev) {
  if (ev.repeat || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  var k = ev.key.toLowerCase();
  var ov = kbMenuOverlay();
  if (!ov) return;
  /* fora do menu (luta, build, mapa…), o teclado continua sendo do jogo */
  if (typeof G !== "undefined" && G.state !== "menu") return;
  var ae = document.activeElement;
  var typing = ae && (ae.tagName === "TEXTAREA" ||
    (ae.tagName === "INPUT" && ae.type !== "range"));
  if (typing) return;
  var dirs = { arrowup: "up", w: "up", arrowdown: "down", s: "down",
    arrowleft: "left", a: "left", arrowright: "right", d: "right" };
  if (dirs[k]) {
    /* slider/select: ←/→ (e A/D) ajustam o valor, ↑/↓ (e W/S) navegam */
    if (ae && (ae.tagName === "SELECT" ||
        (ae.tagName === "INPUT" && ae.type === "range")) &&
        (dirs[k] === "left" || dirs[k] === "right")) return;
    if (kbNav(dirs[k])) ev.preventDefault();
    return;
  }
  if (k === " " && ae && ae.tagName === "BUTTON" && !ae.disabled &&
      ov.contains(ae)) {
    ev.preventDefault();
    ae.click();
  }
});

/* ---------- ligações ---------- */
$("newJourneyBtn").addEventListener("click", function () {
  openDarkScreen("journeyScreen", "campaignBtn");
});
/* MAPAS: atalho direto para a mesma tela da campanha (Nova Jornada ->
   Campanha), sem duplicar logica; o voltar devolve o foco ao MAPAS */
$("mapsBtn").addEventListener("click", function () {
  screenReturn.campaign = "menu";
  openCampaignScreen();
});
$("guideBtn").addEventListener("click", function () {
  openDarkScreen("guideScreen", null);
  var tab = document.querySelector(".guide-tab[aria-selected='true']");
  if (tab) tab.focus();
});
$("creditsBtn").addEventListener("click", function () {
  openDarkScreen("creditsScreen", "creditsBackBtn");
});
$("journeyBackBtn").addEventListener("click", function () { closeDarkScreen("journeyScreen"); });
$("guideBackBtn").addEventListener("click", function () { closeDarkScreen("guideScreen"); });
$("creditsBackBtn").addEventListener("click", function () { closeDarkScreen("creditsScreen"); });
document.querySelectorAll(".guide-tab").forEach(function (b) {
  b.addEventListener("click", function () {
    renderGuideTab(b.getAttribute("data-guide-tab"));
  });
});
$("fullscreenBtn").addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", syncMenuSettingsUI);
document.addEventListener("webkitfullscreenchange", syncMenuSettingsUI);
$("phoneVibrateBtn").addEventListener("click", function () {
  SAVE.settings.phoneVibrate = SAVE.settings.phoneVibrate === false;
  persistSave(); syncMenuSettingsUI();
  if (SAVE.settings.phoneVibrate && navigator.vibrate) {
    try { navigator.vibrate(35); } catch (e) {}
  }
});
initMenuBg();
refreshStartScreen();
