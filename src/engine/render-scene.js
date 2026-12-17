"use strict";
/* ---------------- Desenho (pixel art por código) ---------------- */
var RC = { x: 0, y: 0 }; // câmera efetiva do quadro
var drawItems = [], drawItemPool = [], vignetteCache = null, lowHpGradCache = null, blackoutHaloCache = null;
function drawItemCmp(a, b) { return a.y - b.y; }
var floaterFonts = {};
function floaterFont(sz) {
  return floaterFonts[sz] || (floaterFonts[sz] = "800 " + sz + "px Sora, sans-serif");
}
function pushDrawItem(y, kind, ref) {
  var it = drawItemPool.pop() || {};
  it.y = y; it.kind = kind; it.ref = ref;
  drawItems.push(it);
}
function R(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
/* cor de flash sem closure por entidade/quadro: quem desenha aponta
   FLASH_ENT para si e usa C(cor) como antes (sem desenho aninhado) */
var FLASH_ENT = null;
function C(c) { return FLASH_ENT && FLASH_ENT.flash > 0 ? flashColor() : c; }
function shadow(x, y, rx, lift) {
  /* lift 0..1 (bob/altura): sombra encolhe e clareia quando o corpo sobe */
  var lf = Math.max(0, Math.min(1, lift || 0));
  rx = rx * (1 - lf * 0.28);
  ctx.fillStyle = "rgba(43,24,10," + (0.35 * (1 - lf * 0.45)).toFixed(3) + ")";
  /* 2.5D: sombra fica no chão (compensa o z do sprite) e achata com k */
  if (proj25On()) {
    ctx.beginPath();
    ctx.ellipse(x, y + (PROJ25.curZ || 0), rx, rx * 0.6, 0, 0, Math.PI * 2);
    ctx.fill(); return;
  }
  ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.34, 0, 0, Math.PI * 2); ctx.fill();
}
function label(x, y, text, screenSpace) {
  /* rótulo de mundo compensa parte do zoom (câmera alta: ~10px na tela
     em vez de 7); rótulo de tela (seta fora da tela) fica como era */
  var f = screenSpace ? 1 : Math.pow(1 / CAMERA.zoom, 0.65);
  var fs = Math.round(12 * f);
  ctx.font = "800 " + fs + "px Sora, sans-serif"; ctx.textAlign = "center";
  var w = ctx.measureText(text).width + 14 * f;
  ctx.fillStyle = "rgba(24,13,7,.78)";
  ctx.fillRect(x - w / 2, y - 11 * f, w, 19 * f);
  ctx.fillStyle = "#ffe9c4"; ctx.fillText(text, x, y + 3 * f);
}


/* ===== Cenários em camadas + iluminação dinâmica por partículas =====
   Adaptação DECLARADA ao Canvas 2D top-down (não é 3D nem shader):
   diorama em camadas — fundo distante com parallax leve (serra/mata/
   cidadezinha em silhueta), chão pixel detalhado em cache, props com
   altura e sombra projetada ordenados por profundidade, primeiro plano
   ocasional nas bordas — e luz dinâmica por partículas: fontes reais do
   cenário (fogueira, lamparinas, portal, fogo, raios) projetam brilho
   radial aditivo no chão e tingem quem está perto; partículas luminosas
   vagam (poeira dourada de dia, brasas no entardecer, vaga-lumes à
   noite) com teto por qualidade. Dia/entardecer/noite sorteados pela
   semente do nó (Desafio do Dia determinístico); noite legível — a
   telegrafia forma+cor continua clara, o véu nunca esconde inimigo. */
var TIME_OF_DAY = {
  dia: { id: "dia", name: "Dia", sky: ["#8fd0e8", "#cfe8d8"],
    groundTint: null, screenTint: "rgba(255,220,160,.04)",
    lightStrength: 0.35, fogAlpha: 0.03, particle: "poeira",
    particleColor: "255,220,150",
    palette: { bands: ["rgba(143,208,232,.05)", "rgba(255,225,160,.03)",
      "rgba(255,220,160,.02)", "rgba(214,140,80,.03)",
      "rgba(160,90,50,.045)", "rgba(90,50,30,.06)"] } },
  entardecer: { id: "entardecer", name: "Entardecer", sky: ["#7a4a7a", "#e88a4d"],
    groundTint: "rgba(214,110,47,.14)", screenTint: "rgba(214,110,47,.10)",
    lightStrength: 0.75, fogAlpha: 0.06, particle: "brasas",
    particleColor: "255,170,90",
    palette: { bands: ["rgba(122,74,122,.09)", "rgba(190,90,90,.07)",
      "rgba(232,138,77,.06)", "rgba(214,110,47,.05)",
      "rgba(140,60,50,.06)", "rgba(60,30,50,.09)"] } },
  noite: { id: "noite", name: "Noite", sky: ["#101736", "#24304f"],
    groundTint: "rgba(16,24,58,.30)", screenTint: "rgba(14,20,48,.14)",
    lightStrength: 1, fogAlpha: 0.09, particle: "vagalumes",
    particleColor: "190,255,150",
    palette: { bands: ["rgba(16,23,54,.11)", "rgba(24,36,74,.09)",
      "rgba(30,48,86,.07)", "rgba(24,40,72,.06)",
      "rgba(16,28,58,.08)", "rgba(8,12,34,.12)"] } }
};
var SCENERY_PRESETS = {
  praca_estrada: { id: "praca_estrada", name: "Praça e Estrada de Terra",
    chapter: 1, playable: true, backdrop: "serra_cidade",
    props: "feira_postes", fog: false,
    lights: ["fogueira", "lamparinas_feira", "postes"] },
  mata_rio: { id: "mata_rio", name: "Mata e Rio",
    chapter: 2, playable: true, backdrop: "mata_serra",
    props: "arvores_camadas", fog: true,
    lights: ["lamparinas_ponte", "vagalumes", "cogumelos"] },
  /* Mapas da Fase 5: SÓ dados/preset preparados — não são jogáveis ainda */
  base_abandonada: { id: "base_abandonada", name: "Base Abandonada",
    chapter: 3, playable: false, backdrop: "instalacoes", props: "militar",
    fog: false, lights: ["refletores", "portal"] },
  deserto_alienigena: { id: "deserto_alienigena", name: "Deserto Alienígena",
    chapter: 4, playable: false, backdrop: "dunas_nave", props: "crateras",
    fog: false, lights: ["nave", "cristais"] },
  cidade_infectada: { id: "cidade_infectada", name: "Cidade Infectada",
    chapter: 5, playable: false, backdrop: "predios", props: "ruas",
    fog: true, lights: ["postes_quebrados", "olhos_vermelhos"] },
  floresta_mutante: { id: "floresta_mutante", name: "Floresta Mutante",
    chapter: 6, playable: false, backdrop: "mata_gigante", props: "vegetacao_hostil",
    fog: true, lights: ["esporos", "toxico"] },
  complexo_subterraneo: { id: "complexo_subterraneo", name: "Complexo Subterrâneo",
    chapter: 7, playable: false, backdrop: "tuneis", props: "minas",
    fog: true, lights: ["portais_instaveis", "lamparinas_mina"] },
  planeta_dimensional: { id: "planeta_dimensional", name: "Planeta Dimensional",
    chapter: 8, playable: false, backdrop: "terreno_alienigena", props: "cristais",
    fog: false, lights: ["fendas", "cristais"] },
  fortaleza_final: { id: "fortaleza_final", name: "Fortaleza Final",
    chapter: 9, playable: false, backdrop: "fortaleza", props: "exercito_alienigena",
    fog: true, lights: ["feixes", "nave_mae"] }
};
/* presets dos 15 mapas da campanha: paleta/clima próprios no mesmo
   sistema de cenários em camadas + luz dinâmica */
if (typeof CAMPAIGN_MAPS !== "undefined") CAMPAIGN_MAPS.forEach(function (m) {
  SCENERY_PRESETS["camp" + m.idx] = { id: "camp" + m.idx, name: m.name,
    chapter: m.idx + 2, playable: true, backdrop: "campanha",
    props: "campanha", fog: m.tod === "noite", lights: ["bioma"] };
});
function sceneState() {
  if (!G.scene) G.scene = { presetId: "praca_estrada",
    timeOfDay: "entardecer", seed: 0 };
  return G.scene;
}
function scenePreset() {
  return SCENERY_PRESETS[sceneState().presetId] || SCENERY_PRESETS.praca_estrada;
}
function sceneTime() {
  return TIME_OF_DAY[sceneState().timeOfDay] || TIME_OF_DAY.dia;
}
function setScene(presetId, timeOfDay, seed) {
  G.scene = { presetId: SCENERY_PRESETS[presetId] ? presetId : "praca_estrada",
    timeOfDay: TIME_OF_DAY[timeOfDay] ? timeOfDay : "dia",
    seed: seed || 0 };
  if (typeof groundCache !== "undefined") groundCache = null;
  sceneParticles.length = 0;
  return G.scene;
}
function timeOfDayForNode(node) {
  var rng = rngFromSeed(((node.seed || 0) ^ (node.chapter * 7919) ^
    0x7e57a) >>> 0);
  var roll = rng();
  return roll < 0.45 ? "dia" : roll < 0.75 ? "entardecer" : "noite";
}
function setSceneForNode(node) {
  var ch = CHAPTERS[node.chapter - 1];
  if (ch && ch.campaign) {
    var m = campaignMap(ch.campaign);
    /* clima do bioma com variação pela semente do nó */
    var tod = timeOfDayForNode(node);
    return setScene("camp" + ch.campaign,
      tod === "dia" && m.tod === "noite" ? "entardecer" : tod, node.seed || 0);
  }
  return setScene(node.chapter === 2 ? "mata_rio" : "praca_estrada",
    timeOfDayForNode(node), node.seed || 0);
}
/* ---- props decorativos com altura (sem colisão nova, declarados) ---- */
var SCENE_PROPS_MATA = null, SCENE_PROPS_PRACA = null;
function sceneProps() {
  var preset = scenePreset().id;
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreProps === "function") return exploreProps();
  if (preset.indexOf("camp") === 0) {
    var idx = parseInt(preset.slice(4), 10);
    var cacheKey = "_camp" + idx;
    if (sceneProps[cacheKey]) return sceneProps[cacheKey];
    var list = [];
    for (var i = 0; i < 12; i++) {
      list.push({ kind: "bioma_glow", mapIdx: idx,
        x: 120 + seeded(idx * 41 + i * 13) * 1360,
        y: 110 + seeded(idx * 29 + i * 17) * 980,
        s: 0.8 + seeded(i * 7 + idx) * 0.7 });
    }
    return (sceneProps[cacheKey] = list);
  }
  if (preset === "mata_rio") {
    if (SCENE_PROPS_MATA) return SCENE_PROPS_MATA;
    return (SCENE_PROPS_MATA = [
      { kind: "arvore_fundo", x: 110, y: 90, s: 1.5 },
      { kind: "arvore_fundo", x: 1490, y: 110, s: 1.6 },
      { kind: "arvore_fundo", x: 130, y: 1090, s: 1.45 },
      { kind: "arvore_fundo", x: 1470, y: 1070, s: 1.55 },
      { kind: "arbusto", x: 300, y: 180 }, { kind: "arbusto", x: 1240, y: 240 },
      { kind: "arbusto", x: 260, y: 980 }, { kind: "arbusto", x: 1320, y: 920 },
      { kind: "cogumelos", x: 470, y: 330 }, { kind: "cogumelos", x: 1130, y: 860 },
      { kind: "cogumelos", x: 360, y: 760 }, { kind: "pedras", x: 980, y: 300 },
      { kind: "pedras", x: 560, y: 1010 }
    ]);
  }
  if (SCENE_PROPS_PRACA) return SCENE_PROPS_PRACA;
  return (SCENE_PROPS_PRACA = [
    { kind: "poste", x: 600, y: 430 }, { kind: "poste", x: 1000, y: 430 },
    { kind: "poste", x: 600, y: 786 }, { kind: "poste", x: 1000, y: 786 },
    { kind: "poste", x: 700, y: 170 }, { kind: "poste", x: 900, y: 1030 },
    { kind: "cerca", x: 250, y: 470, w: 150 }, { kind: "cerca", x: 1200, y: 730, w: 150 },
    { kind: "arbusto", x: 420, y: 300 }, { kind: "arbusto", x: 1180, y: 880 },
    { kind: "pedras", x: 330, y: 840 }, { kind: "pedras", x: 1270, y: 360 }
  ]);
}
function drawSceneProp(p) {
  var x = p.x, y = p.y;
  if (p.kind === "bioma_glow") {
    var m = campaignMap(p.mapIdx);
    if (!m) return;
    var s2 = p.s || 1, pulse = 0.75 + Math.sin(G.time * 2.4 + x * 0.01) * 0.25;
    shadow(x, y + 4, 24 * s2);
    R(x - 5 * s2, y - 34 * s2, 10 * s2, 36 * s2, m.prop);
    R(x - 14 * s2, y - 22 * s2, 8 * s2, 24 * s2, m.prop2);
    R(x + 7 * s2, y - 26 * s2, 8 * s2, 28 * s2, m.prop2);
    ctx.globalAlpha = pulse;
    R(x - 4 * s2, y - 42 * s2, 9 * s2, 10 * s2, m.glow);
    R(x - 12 * s2, y - 28 * s2, 6 * s2, 7 * s2, m.accent);
    R(x + 9 * s2, y - 32 * s2, 6 * s2, 7 * s2, m.accent);
    ctx.globalAlpha = 1;
    return;
  }
  if (p.kind === "poste") {
    shadow(x + 14, y + 4, 26);
    R(x - 4, y - 92, 8, 96, "#5b3a22"); R(x - 4, y - 92, 3, 96, "#6b4426");
    R(x - 4, y - 92, 30, 7, "#5b3a22");
    R(x + 16, y - 86, 4, 12, "#3a2415");
    R(x + 9, y - 76, 18, 20, "#3a2415");
    R(x + 13, y - 72, 10, 12, "#ffd166");
    R(x + 15, y - 70, 6, 8, "#fff3dd");
    drawFlag(x - 4, y - 96, 17, 12, "#d63a2f", x * 0.01 + y * 0.013);
  } else if (p.kind === "cerca") {
    shadow(x + p.w / 2, y + 6, p.w * 0.5);
    R(x, y - 26, p.w, 6, "#7a4f2c"); R(x, y - 12, p.w, 6, "#6b4426");
    for (var fx = x; fx <= x + p.w; fx += 30) R(fx - 4, y - 34, 8, 38, "#5b3a22");
    drawVaral(x + 6, y - 36, p.w - 12, Math.floor(x / 90)); /* varal no vento */
  } else if (p.kind === "arvore_fundo") {
    var s = p.s || 1.4;
    shadow(x, y + 8, 58 * s);
    R(x - 9 * s, y - 62 * s, 18 * s, 66 * s, "#3d2a18");
    var blobs = [[-64, -150, 88, 62], [-20, -176, 96, 74], [30, -142, 74, 58],
      [-42, -118, 104, 54]];
    blobs.forEach(function (b) {
      R(x + b[0] * s - 3, y + b[1] * s - 3, b[2] * s + 6, b[3] * s + 6, "#16301e");
    });
    blobs.forEach(function (b, bi) {
      R(x + b[0] * s, y + b[1] * s, b[2] * s, b[3] * s,
        bi % 2 ? "#245434" : "#2e6b40");
      R(x + (b[0] + 8) * s, y + (b[1] + 6) * s, (b[2] - 24) * s, 13 * s, "#3d8a52");
    });
  } else if (p.kind === "arbusto") {
    shadow(x, y + 4, 34);
    R(x - 34, y - 26, 68, 30, "#2e5a34"); R(x - 24, y - 38, 48, 24, "#3a6e40");
    R(x - 14, y - 34, 22, 10, "#4c8a52");
    R(x - 20, y - 20, 6, 6, "#d96b8a"); R(x + 12, y - 28, 6, 6, "#ffd166");
  } else if (p.kind === "cogumelos") {
    shadow(x, y + 3, 26);
    [[-18, 0, 1], [0, -6, 1.3], [18, 2, 0.8]].forEach(function (m) {
      R(x + m[0] - 3, y + m[1] - 12 * m[2], 6, 13 * m[2], "#e8dcc0");
      ctx.fillStyle = "#57c7b8";
      ctx.beginPath();
      ctx.ellipse(x + m[0], y + m[1] - 13 * m[2], 11 * m[2], 7 * m[2],
        0, Math.PI, Math.PI * 2);
      ctx.fill();
      R(x + m[0] - 2, y + m[1] - 17 * m[2], 4, 4, "#b8ffe0");
    });
  } else if (p.kind === "pedras") {
    shadow(x, y + 4, 36);
    R(x - 30, y - 16, 42, 20, "#7d7468"); R(x + 4, y - 26, 34, 30, "#8d8478");
    R(x + 10, y - 22, 16, 8, "#a39a8c"); R(x - 22, y - 12, 14, 6, "#655c50");
  }
}
/* ---- fundo distante com parallax leve (silhuetas pixel) ---- */
var skyGradCache = null;
function groundCoversView() {
  return RC.x >= 0 && RC.y >= 0 &&
    RC.x + camViewW() <= WORLD.w && RC.y + camViewH() <= WORLD.h;
}
function drawBackdrop() {
  if (groundCoversView()) return; /* chão em cache cobre tudo: zero overdraw */
  var time = sceneTime(), preset = scenePreset();
  var skyKey = view.h + "|" + time.id;
  if (!skyGradCache || skyGradCache.key !== skyKey) {
    var sky = ctx.createLinearGradient(0, 0, 0, view.h);
    sky.addColorStop(0, time.sky[0]); sky.addColorStop(1, time.sky[1]);
    skyGradCache = { key: skyKey, grad: sky };
  }
  ctx.fillStyle = skyGradCache.grad; ctx.fillRect(0, 0, view.w, view.h);
  var night = time.id === "noite", dusk = time.id === "entardecer";
  if (night) { /* estrelas + lua */
    ctx.fillStyle = "rgba(255,243,221,.85)";
    for (var si = 0; si < 70; si++) {
      var sx = seeded(si * 3 + 1) * view.w, sy = seeded(si * 7 + 2) * view.h * 0.55;
      if (seeded(si * 11) > 0.4) ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.fillStyle = "#f0e2c8";
    ctx.beginPath(); ctx.arc(view.w - 90, 74, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = time.sky[0];
    ctx.beginPath(); ctx.arc(view.w - 102, 66, 20, 0, Math.PI * 2); ctx.fill();
  } else { /* sol baixo no entardecer, alto de dia */
    var sunY = dusk ? view.h * 0.34 : 84;
    ctx.fillStyle = dusk ? "rgba(255,150,80,.9)" : "rgba(255,225,150,.95)";
    ctx.beginPath(); ctx.arc(view.w - 110, sunY, dusk ? 34 : 26, 0, Math.PI * 2);
    ctx.fill();
  }
  /* duas camadas de silhueta, parallax 0.05 / 0.11 sobre a câmera */
  for (var li = 0; li < 2; li++) {
    var layer = li === 0
      ? { par: 0.05, base: 0.52, color: night ? "#1a2440" : dusk ? "#6b4460" : "#7a9a8a", amp: 90, step: 150 }
      : { par: 0.11, base: 0.62, color: night ? "#121c30" : dusk ? "#4a3049" : "#4a6e52", amp: 64, step: 110 };
    var off = -(RC.x * layer.par) % layer.step;
    var baseY = view.h * layer.base - RC.y * layer.par * 0.35;
    ctx.fillStyle = layer.color;
    for (var x = off - layer.step; x < view.w + layer.step; x += layer.step) {
      var idx = Math.floor((x - off) / layer.step) + li * 40;
      var h = layer.amp * (0.55 + seeded(idx * 3 + li) * 0.7);
      if (preset.backdrop === "mata_serra" && li === 1) {
        /* copas da mata distante: blocos pixel empilhados (altura só até
           a base: abaixo dela a faixa da camada já pinta a mesma cor) */
        ctx.fillRect(x, baseY - h * 0.55, layer.step * 0.92, h * 0.55);
        ctx.fillRect(x + 12, baseY - h * 0.8, layer.step * 0.6, h * 0.3);
        ctx.fillRect(x + 30, baseY - h, layer.step * 0.34, h * 0.28);
      } else {
        /* serra em degraus pixel */
        var steps = 5;
        for (var st = 0; st < steps; st++) {
          var w = layer.step * (1 - st / (steps + 1));
          ctx.fillRect(x + (layer.step - w) / 2, baseY - h * (st + 1) / steps,
            w, h / steps + 1);
        }
      }
    }
    ctx.fillRect(0, baseY, view.w, view.h - baseY);
  }
  if (preset.backdrop === "serra_cidade") {
    /* cidadezinha distante: casinhas com janela acesa à noite */
    var off2 = -(RC.x * 0.16) % 190;
    var baseY2 = view.h * 0.66 - RC.y * 0.05;
    for (var hx = off2 - 190; hx < view.w + 190; hx += 190) {
      var hi = Math.floor((hx - off2) / 190);
      var hw = 64 + seeded(hi * 5) * 40, hh = 44 + seeded(hi * 7) * 30;
      ctx.fillStyle = night ? "#0e1626" : dusk ? "#3a2740" : "#3d5a44";
      ctx.fillRect(hx, baseY2 - hh, hw, hh + view.h * 0.4 - (baseY2 - view.h * 0.62));
      ctx.beginPath();
      ctx.moveTo(hx - 6, baseY2 - hh); ctx.lineTo(hx + hw / 2, baseY2 - hh - 24);
      ctx.lineTo(hx + hw + 6, baseY2 - hh); ctx.closePath(); ctx.fill();
      if (night || dusk) {
        ctx.fillStyle = "#ffd166";
        if (seeded(hi * 13) > 0.3) ctx.fillRect(hx + 12, baseY2 - hh + 16, 8, 10);
        if (seeded(hi * 17) > 0.45) ctx.fillRect(hx + hw - 24, baseY2 - hh + 24, 8, 10);
      }
    }
  }
}
/* ---- luz dinâmica: sprite radial pré-renderizado por cor ---- */
var lightSpriteCache = {};
function lightSprite(rgb) {
  if (lightSpriteCache[rgb]) return lightSpriteCache[rgb];
  var c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  var g = c.getContext("2d");
  var grad = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, "rgba(" + rgb + ",.85)");
  grad.addColorStop(0.35, "rgba(" + rgb + ",.38)");
  grad.addColorStop(1, "rgba(" + rgb + ",0)");
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  lightSpriteCache[rgb] = c;
  return c;
}
var lightSourcePool = [], lightSourceList = [], staticLightsCache = null;
function lightCmp(a, b) { return a._d2 - b._d2; }
function sceneLightSources() {
  var preset = scenePreset().id;
  var time = sceneTime();
  var n = 0;
  function add(x, y, r, rgb, strength, flickerSeed) {
    var l = lightSourcePool[n] || (lightSourcePool[n] = {});
    l.x = x; l.y = y; l.r = r; l.rgb = rgb; l.strength = strength;
    l.flicker = flickerSeed || 0;
    lightSourceList[n++] = l;
  }
  /* fontes fixas do cenário: só mudam com preset/obstáculos do nó */
  if (!staticLightsCache || staticLightsCache.preset !== preset ||
      staticLightsCache.obstacles !== obstacles ||
      staticLightsCache.obCount !== obstacles.length) {
    var fixed = [];
    if (preset === "mata_rio") {
      fixed.push([716, 494, 150, "255,190,90", 0.8, 1], [884, 494, 150, "255,190,90", 0.8, 2],
        [716, 708, 150, "255,190,90", 0.8, 3], [884, 708, 150, "255,190,90", 0.8, 4],
        [470, 320, 90, "87,230,200", 0.5, 5], [1130, 850, 90, "87,230,200", 0.5, 6],
        [360, 750, 80, "87,230,200", 0.45, 7]);
    } else {
      if (!(typeof exploreActive !== "undefined" && exploreActive))
        fixed.push([800, 452, 210, "255,150,60", 1, 11]); /* fogueira perto do poço */
      var props = sceneProps();
      for (var pi = 0; pi < props.length; pi++)
        if (props[pi].kind === "poste")
          fixed.push([props[pi].x + 18, props[pi].y - 66, 150, "255,190,90", 0.75, 20 + pi]);
      for (var oi = 0; oi < obstacles.length; oi++)
        if (obstacles[oi].type === "stall")
          fixed.push([obstacles[oi].x + obstacles[oi].w - 10, obstacles[oi].y - 23, 110, "255,190,90", 0.6, 40 + oi]);
    }
    staticLightsCache = { preset: preset, obstacles: obstacles, obCount: obstacles.length, fixed: fixed };
  }
  var fixedList = staticLightsCache.fixed;
  for (var fi2 = 0; fi2 < fixedList.length; fi2++) {
    var f = fixedList[fi2];
    add(f[0], f[1], f[2], f[3], f[4], f[5]);
  }
  /* jogador sempre legível à noite: lamparina própria discreta */
  if (time.id !== "dia" && !G.player.dead)
    add(G.player.x, G.player.y - 18, 150, "255,205,130", 0.55, 99);
  /* fontes dinâmicas de evento/chefe/fogo */
  var ev = G.eventDirector ? G.eventDirector.active : null;
  if (ev && ev.phase !== "prep") {
    if (ev.id === "portal_dimensional")
      add(ev.x, ev.y - 60, 280, "160,110,255", 1, 51);
    else if (ev.id === "invasao_alienigena") {
      add(ev.x, ev.y - 40, 240, "110,255,200", 0.7, 52);
      var caps = ev.capsules || [];
      for (var ci = 0; ci < caps.length; ci++)
        add(caps[ci].x, caps[ci].y - 30, 170, "140,255,215", 0.9, 60 + ci);
    } else if (ev.id === "tesouro_guardado")
      add(ev.x, ev.y - 16, 180, "255,209,102", 0.85, 53);
    else if (ev.id === "area_contaminada")
      add(ev.x, ev.y, 200, "140,230,90", 0.55, 54);
    else if (ev.id === "zumbis_roboticos")
      add(ev.x, ev.y - 30, 210, "255,80,60", 0.5, 55);
    var zones = ev.zones || [];
    for (var zi = 0; zi < zones.length; zi++)
      add(zones[zi].x, zones[zi].y, zones[zi].r * 1.7,
        ev.id === "tempestade_eletrica" ? "140,210,255" : "255,160,70",
        0.9, 70 + zi);
  }
  if (G.boss && !G.boss.dead && G.boss.bossKind === "boitata")
    add(G.boss.x, G.boss.y - 26, 260, "255,140,50", 1, 81);
  for (var ei = 0; ei < G.enemies.length; ei++) {
    var e = G.enemies[ei];
    if (e.dead) continue;
    if (e.type === "mut_bull" && e.variant === "fogo")
      add(e.x, e.y - 16, 150, "255,150,60", 0.8, 82);
    else if (e.type === "boss_tita" || e.type === "boss_imperador")
      add(e.x, e.y - 30, 220, e.type === "boss_tita" ? "255,80,60" : "255,209,102",
        0.8, 83);
  }
  if (typeof LIGHTNING !== "undefined" && LIGHTNING.t > 0)
    add(LIGHTNING.x, LIGHTNING.y - 30, 430, "190,225,255", 1.25, 97);
  var fireShown = 0;
  for (var fi = 0; fi < G.firePatches.length && fireShown < 6; fi += 3) {
    var fp = G.firePatches[fi];
    add(fp.x, fp.y - 8, 110, "255,150,60", 0.7, 90 + fi);
    fireShown++;
  }
  if (typeof exploreAddLights === "function") exploreAddLights(add);
  /* culling por viewport + mais próximas primeiro (distância ao quadrado,
     sem hypot), teto por qualidade: 24 alta / 16 média / 10 baixa */
  var cx = RC.x + camViewW() / 2, cy = RC.y + camViewH() / 2, m = 0;
  for (var i = 0; i < n; i++) {
    var l = lightSourceList[i];
    if (l.x <= RC.x - l.r || l.x >= RC.x + camViewW() + l.r ||
        l.y <= RC.y - l.r || l.y >= RC.y + camViewH() + l.r) continue;
    var dx = l.x - cx, dy = l.y - cy;
    l._d2 = dx * dx + dy * dy;
    lightSourceList[m++] = l;
  }
  lightSourceList.length = m;
  lightSourceList.sort(lightCmp);
  var cap = QUALITY.tier >= 2 ? 10 : QUALITY.tier === 1 ? 16 : 24;
  if (lightSourceList.length > cap) lightSourceList.length = cap;
  return lightSourceList;
}
function drawLightPools(sources) {
  /* brilho projetado no chão (achatado, pseudo-3D) */
  var strength = sceneTime().lightStrength;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (var i = 0; i < sources.length; i++) {
    var l = sources[i];
    var flick = SETTINGS.reducedFx ? 1
      : 0.92 + Math.sin(G.time * 9 + l.flicker * 7.3) * 0.08;
    ctx.globalAlpha = Math.min(0.5, 0.34 * strength * l.strength * flick);
    ctx.drawImage(lightSprite(l.rgb), l.x - l.r, l.y - l.r * 0.42,
      l.r * 2, l.r * 0.84);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
function drawLightHalos(sources) {
  /* halo aditivo sobre entidades + bloom falso (núcleo + faísca) */
  var strength = sceneTime().lightStrength;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (var li = 0; li < sources.length; li++) {
    var l = sources[li];
    var flick = SETTINGS.reducedFx ? 1
      : 0.92 + Math.sin(G.time * 11 + l.flicker * 5.1) * 0.08;
    ctx.globalAlpha = Math.min(0.55, 0.4 * strength * l.strength * flick);
    var lScr = worldToScreen(l.x, l.y), sx = lScr.x, sy = lScr.y;
    var lr = l.r * CAMERA.zoom; /* raio da luz é do mundo: escala junto */
    ctx.drawImage(lightSprite(l.rgb), sx - lr, sy - lr, lr * 2, lr * 2);
    if (l.strength >= 0.7 && strength > 0.4) {
      var coreR = lr * 0.36;
      ctx.globalAlpha = Math.min(0.65, 0.5 * strength * l.strength * flick);
      ctx.drawImage(lightSprite(l.rgb), sx - coreR, sy - coreR,
        coreR * 2, coreR * 2);
      if (QUALITY.tier < 2 && li < 7 && !SETTINGS.reducedFx) {
        var sp = 15 + Math.sin(G.time * 7 + l.flicker * 3.3) * 4;
        ctx.strokeStyle = "rgba(" + l.rgb + ",.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx - sp, sy); ctx.lineTo(sx + sp, sy);
        ctx.moveTo(sx, sy - sp * 0.7); ctx.lineTo(sx, sy + sp * 0.7);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
/* ---- partículas luminosas ambiente (teto por qualidade) ---- */
var sceneParticles = [];
function sceneParticleCap() {
  var base = QUALITY.tier >= 2 ? 18 : QUALITY.tier === 1 ? 40 : 70;
  if (SETTINGS.reducedFx) base = Math.min(base, 12);
  if (sceneTime().id === "noite" && scenePreset().id === "mata_rio")
    base = Math.round(base * 1.3);
  return base;
}
function updateSceneParticles(dt) {
  if (!G || dt <= 0) return;
  var cap = sceneParticleCap();
  var time = sceneTime();
  while (sceneParticles.length < cap) {
    sceneParticles.push({
      x: cam.x + Math.random() * camViewW(), y: cam.y + Math.random() * camViewH(),
      vx: 0, vy: 0, phase: Math.random() * Math.PI * 2,
      seed: Math.random() * 100, size: 2 + Math.random() * 2.5
    });
  }
  if (sceneParticles.length > cap) sceneParticles.length = cap;
  for (var spi = 0; spi < sceneParticles.length; spi++) {
    var pt = sceneParticles[spi];
    var t = G.time + pt.seed;
    if (time.particle === "vagalumes") {
      pt.vx = Math.sin(t * 0.7 + pt.phase) * 16;
      pt.vy = Math.cos(t * 0.9 + pt.phase * 1.7) * 12 - 3;
    } else if (time.particle === "brasas") {
      pt.vx = 14 + Math.sin(t * 1.3 + pt.phase) * 10;
      pt.vy = -16 - Math.sin(t * 2 + pt.phase) * 6;
    } else { /* poeira dourada */
      pt.vx = 22 + Math.sin(t * 0.8 + pt.phase) * 8;
      pt.vy = Math.sin(t * 1.1 + pt.phase * 2) * 7;
    }
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    /* recicla dentro da vista (margem) */
    if (pt.x < cam.x - 60) pt.x = cam.x + camViewW() + 40;
    if (pt.x > cam.x + camViewW() + 60) pt.x = cam.x - 40;
    if (pt.y < cam.y - 60) pt.y = cam.y + camViewH() + 40;
    if (pt.y > cam.y + camViewH() + 60) pt.y = cam.y - 40;
  }
}
function drawSceneParticles(sources) {
  var time = sceneTime();
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  var coreColor = "rgba(" + time.particleColor + ",1)";
  var glowSprite = lightSprite(time.particleColor);
  for (var spi = 0; spi < sceneParticles.length; spi++) {
    var pt = sceneParticles[spi];
    var ptScr = worldToScreen(pt.x, pt.y), sx = ptScr.x, sy = ptScr.y;
    if (sx < -30 || sx > view.w + 30 || sy < -30 || sy > view.h + 30) continue;
    var alpha;
    if (time.particle === "vagalumes") {
      var blink = Math.max(0, Math.sin(G.time * 1.8 + pt.phase * 3));
      alpha = blink * blink * blink * 0.95;
    } else if (time.particle === "brasas") {
      alpha = 0.35 + Math.max(0, Math.sin(G.time * 3 + pt.phase * 4)) * 0.45;
    } else {
      alpha = 0.22 + Math.max(0, Math.sin(G.time * 1.4 + pt.phase * 2)) * 0.25;
    }
    /* perto de fonte de luz, a partícula acende mais (iluminação real);
       distância ao quadrado e para quando o alpha satura */
    for (var i = 0; i < sources.length && alpha < 1; i++) {
      var l = sources[i];
      var dx = pt.x - l.x, dy = pt.y - l.y, d2 = dx * dx + dy * dy;
      if (d2 < l.r * l.r)
        alpha = Math.min(1, alpha + (1 - Math.sqrt(d2) / l.r) * 0.55);
    }
    if (alpha <= 0.02) continue;
    ctx.globalAlpha = alpha * 0.55;
    var glowR = pt.size * 5;
    ctx.drawImage(glowSprite, sx - glowR, sy - glowR, glowR * 2, glowR * 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = coreColor;
    ctx.fillRect(Math.round(sx - pt.size / 2), Math.round(sy - pt.size / 2),
      Math.round(pt.size), Math.round(pt.size));
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
/* névoa leve sobre o rio (cap.2) + faixas de névoa na tela */
function drawRiverMist() {
  if (!scenePreset().fog || QUALITY.tier >= 2) return;
  var alpha = sceneTime().fogAlpha;
  ctx.save();
  ctx.fillStyle = "rgba(220,240,235," + alpha + ")";
  for (var i = 0; i < 7; i++) {
    var my = ((i * 190 + G.time * 9) % (WORLD.h + 160)) - 80;
    var mx = 800 + Math.sin(G.time * 0.24 + i * 1.7) * 36;
    ctx.beginPath();
    ctx.ellipse(mx, my, 150, 26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
function drawForegroundFrame() {
  if (QUALITY.tier >= 2) return;
  var preset = scenePreset().id;
  ctx.save();
  if (preset === "mata_rio") {
    /* galhos desfocados nos cantos superiores (primeiro plano) */
    ctx.globalAlpha = SETTINGS.reducedFx ? 0.1 : 0.17;
    ctx.fillStyle = "#10241a";
    [[0, 0, 1], [view.w, 0, -1]].forEach(function (corner) {
      var cx = corner[0], dir = corner[2];
      for (var i = 0; i < 6; i++) {
        var bx = cx + dir * (i * 34), by = i * 13;
        ctx.beginPath();
        ctx.ellipse(bx, by, 74 - i * 7, 30 - i * 2.4, dir * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  } else {
    /* cerca desfocada na borda inferior (diorama), sem tampar botões */
    ctx.globalAlpha = SETTINGS.reducedFx ? 0.07 : 0.12;
    ctx.fillStyle = "#2a1a0e";
    var baseY = view.h - 6;
    ctx.fillRect(0, baseY - 34, view.w, 7);
    ctx.fillRect(0, baseY - 16, view.w, 7);
    for (var fx = 18; fx < view.w; fx += 92) ctx.fillRect(fx, baseY - 46, 11, 48);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
function sceneSnapshot() {
  var s = sceneState();
  return { presetId: s.presetId, presetName: scenePreset().name,
    playable: scenePreset().playable, timeOfDay: s.timeOfDay,
    timeName: sceneTime().name, seed: s.seed,
    particles: sceneParticles.length, particleCap: sceneParticleCap(),
    lightSources: sceneLightSources().length };
}

/* Chão estático em cache (Fase 0): a praça inteira é pintada uma única vez
   num canvas fora da tela; por quadro só recortamos a parte visível.
   Antes eram centenas de fillRect de ladrilho/decoração/cerca por quadro —
   o maior custo fixo do desenho e o primeiro gargalo para hordas futuras. */
var groundCache = null, groundCacheKey = "";
function buildGroundCache() {
  var c = document.createElement("canvas");
  c.width = WORLD.w; c.height = WORLD.h;
  var mainRCx = RC.x, mainRCy = RC.y, mainVw = view.w, mainVh = view.h;
  ctx = c.getContext("2d");
  RC.x = 0; RC.y = 0; view.w = WORLD.w; view.h = WORLD.h;
  GROUND_BUILD = true;
  try { drawGround(); }
  finally { /* mesmo com falha, ctx/view voltam para a tela */
    GROUND_BUILD = false;
    ctx = mainCtx; RC.x = mainRCx; RC.y = mainRCy; view.w = mainVw; view.h = mainVh;
  }
  groundCache = c;
}
function drawGroundCached() {
  /* exploração: chão em chunks LRU (mundo 4800×3600 sem canvas gigante) */
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreDrawGroundChunks === "function") {
    exploreDrawGroundChunks();
    return;
  }
  var cacheKey = currentBiome + "|" + sceneState().presetId + "|" +
    sceneState().timeOfDay;
  if (!groundCache || groundCacheKey !== cacheKey) {
    buildGroundCache(); groundCacheKey = cacheKey;
  }
  /* fora do mundo quem aparece é o fundo distante (serra/mata/cidade);
     com o chão cobrindo a tela os tufos ficariam sob o cache: pula */
  if (!groundCoversView()) {
    var gx0 = Math.floor(RC.x / 72) * 72, gy0 = Math.floor(RC.y / 72) * 72;
    for (var x = gx0; x < RC.x + camViewW() + 72; x += 72) for (var y = gy0; y < RC.y + camViewH() + 72; y += 72) {
      var h = seeded(x * 0.13 + y * 0.71);
      if (h > 0.45) { R(x + h * 40, y + h * 30, 5, 12, "#41542f"); R(x + h * 40 - 5, y + h * 30 + 5, 4, 8, "#374a29"); R(x + h * 40 + 6, y + h * 30 + 4, 4, 9, "#4a5f36"); }
    }
  }
  var sx = Math.max(0, RC.x), sy = Math.max(0, RC.y);
  var ex = Math.min(WORLD.w, RC.x + camViewW()), ey = Math.min(WORLD.h, RC.y + camViewH());
  if (ex > sx && ey > sy) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(groundCache, sx, sy, ex - sx, ey - sy, sx, sy, ex - sx, ey - sy);
  }
}

function drawGround() {
  // mato fora da praça
  var gx0 = Math.floor(RC.x / 72) * 72, gy0 = Math.floor(RC.y / 72) * 72;
  for (var x = gx0; x < RC.x + camViewW() + 72; x += 72) for (var y = gy0; y < RC.y + camViewH() + 72; y += 72) {
    var h = seeded(x * 0.13 + y * 0.71);
    if (h > 0.45) { R(x + h * 40, y + h * 30, 5, 12, "#41542f"); R(x + h * 40 - 5, y + h * 30 + 5, 4, 8, "#374a29"); R(x + h * 40 + 6, y + h * 30 + 4, 4, 9, "#4a5f36"); }
  }
  var cap2 = currentBiome === 2;
  var campM = typeof campaignMapByBiome === "function"
    ? campaignMapByBiome(currentBiome) : null;
  // chão do capítulo/bioma
  R(0, 0, WORLD.w, WORLD.h, campM ? campM.ground : cap2 ? "#3d5a34" : "#c08a4e");
  var t = 64, tx0 = Math.max(0, Math.floor(RC.x / t) * t), ty0 = Math.max(0, Math.floor(RC.y / t) * t);
  for (var tx = tx0; tx < Math.min(WORLD.w, RC.x + camViewW() + t); tx += t)
    for (var ty = ty0; ty < Math.min(WORLD.h, RC.y + camViewH() + t); ty += t) {
      if (((tx / t) + (ty / t)) % 2 === 0)
        R(tx, ty, t, t, campM ? campM.ground2 : cap2 ? "#46663a" : "#c79457");
      var s1 = seeded(tx * 1.7 + ty * 0.3), s2 = seeded(tx * 0.4 + ty * 2.3);
      R(tx + 8 + s1 * 44, ty + 10 + s2 * 40, 6, 4, "rgba(122,79,38,.5)");
      R(tx + 14 + s2 * 38, ty + 18 + s1 * 34, 4, 3, "rgba(232,196,145,.55)");
    }
  /* Fase 6: manchas de poeira vermelha (cap.1) / sombra de copa (cap.2) */
  for (var di = 0; di < 46; di++) {
    var dx = 70 + seeded(di * 5 + (cap2 ? 900 : 0)) * (WORLD.w - 140);
    var dy = 70 + seeded(di * 5 + 2 + (cap2 ? 900 : 0)) * (WORLD.h - 140);
    ctx.fillStyle = campM ? campM.prop : cap2 ? "rgba(24,46,26,.35)" : "rgba(160,74,44,.28)";
    if (campM) ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(dx, dy, 46 + seeded(di * 3) * 80, 20 + seeded(di * 7) * 34,
      seeded(di) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  if (campM) {
    /* textura do bioma: brilhos, rachaduras e marcas na cor do mapa */
    for (var bi = 0; bi < 130; bi++) {
      var bx = 60 + seeded(bi * 3.1 + campM.idx * 97) * (WORLD.w - 120);
      var by = 60 + seeded(bi * 5.7 + campM.idx * 57) * (WORLD.h - 120);
      var pick2 = seeded(bi * 7.3);
      if (pick2 > 0.82) R(bx, by, 7, 5, campM.glow);
      else if (pick2 > 0.55) R(bx, by, 18, 3, campM.prop);
      else R(bx, by, 6, 4, campM.accent);
    }
    if (!(typeof exploreActive !== "undefined" && exploreActive)) {
      ctx.strokeStyle = campM.accent; ctx.globalAlpha = 0.5; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(800, 600, 215, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  if (campM) {
    /* arena do bioma: círculo central na paleta do mapa (na exploração o
       círculo da Base é desenhado no overlay do chunk, no lugar certo) */
    if (!(typeof exploreActive !== "undefined" && exploreActive)) {
      ctx.fillStyle = campM.ground2; ctx.globalAlpha = 0.65;
      ctx.beginPath(); ctx.arc(800, 600, 215, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else if (cap2) {
    /* rio com ponte central + trilha da mata */
    R(0, 548, WORLD.w, 104, "#6b5138");
    R(716, 0, 12, WORLD.h, "#8a7a52"); R(872, 0, 12, WORLD.h, "#8a7a52"); /* barranco */
    R(728, 0, 144, WORLD.h, "#1d5a6b");
    R(728, 0, 26, WORLD.h, "#17505f"); R(846, 0, 26, WORLD.h, "#22707f");
    for (var ry = 30; ry < WORLD.h; ry += 54) {
      R(748 + seeded(ry) * 70, ry, 34, 6, "rgba(140,220,230,.55)");
      R(760 + seeded(ry * 2) * 56, ry + 24, 24, 5, "rgba(87,199,184,.45)");
    }
    /* vitórias-régias e espuma nas margens (fora da ponte) */
    for (var li = 0; li < 14; li++) {
      var lx = 742 + seeded(li * 11 + 4) * 112, ly = 50 + seeded(li * 13 + 7) * 1080;
      if (ly > 500 && ly < 700) continue;
      ctx.fillStyle = "#3d8a4f";
      ctx.beginPath(); ctx.ellipse(lx, ly, 15, 9, 0, 0, Math.PI * 2); ctx.fill();
      R(lx - 3, ly - 7, 7, 7, li % 3 ? "#d96b8a" : "#f0e2c8");
    }
    for (var fy2 = 36; fy2 < WORLD.h; fy2 += 68) {
      R(724, fy2, 9, 5, "rgba(220,245,240,.75)");
      R(867, fy2 + 30, 9, 5, "rgba(220,245,240,.75)");
    }
    R(700, 528, 200, 144, "#8a5f34");
    for (var px2 = 706; px2 < 894; px2 += 24) {
      R(px2, 528, 5, 144, "#6b4426");
      R(px2 + 8, 542, 4, 4, "#3a2415"); R(px2 + 8, 652, 4, 4, "#3a2415"); /* pregos */
    }
    R(700, 528, 200, 10, "#5b3a22"); R(700, 662, 200, 10, "#5b3a22");
    R(700, 536, 200, 6, "#a97744"); R(700, 650, 200, 6, "#a97744");
    /* postes da ponte com lamparina (marco visual, sem colisão nova) */
    [712, 880].forEach(function (qx) {
      R(qx, 500, 8, 34, "#5b3a22"); R(qx - 4, 486, 16, 16, "#3a2415");
      R(qx - 1, 490, 10, 9, "#ffd166");
      R(qx, 668, 8, 34, "#5b3a22"); R(qx - 4, 700, 16, 16, "#3a2415");
      R(qx - 1, 704, 10, 9, "#ffd166");
    });
  } else {
    /* estrada de terra cortando a praça, com trilho de carroça */
    R(736, 0, 128, WORLD.h, "#ab7c44"); R(0, 536, WORLD.w, 128, "#ab7c44");
    R(736, 0, 10, WORLD.h, "rgba(160,74,44,.5)"); R(854, 0, 10, WORLD.h, "rgba(160,74,44,.5)");
    R(0, 536, WORLD.w, 10, "rgba(160,74,44,.5)"); R(0, 654, WORLD.w, 10, "rgba(160,74,44,.5)");
    for (var rx2 = 40; rx2 < WORLD.w; rx2 += 90) { R(rx2, 586, 42, 7, "rgba(90,58,34,.55)"); R(rx2, 612, 42, 7, "rgba(90,58,34,.55)"); }
    for (var ry2 = 40; ry2 < WORLD.h; ry2 += 90) { R(786, ry2, 7, 42, "rgba(90,58,34,.5)"); R(812, ry2, 7, 42, "rgba(90,58,34,.5)"); }
    /* calçamento da praça central */
    ctx.strokeStyle = "rgba(122,79,38,.4)"; ctx.lineWidth = 3;
    for (var gx = 620; gx <= 980; gx += 45) {
      ctx.beginPath(); ctx.moveTo(gx, 440); ctx.lineTo(gx, 760); ctx.stroke();
    }
    for (var gy = 440; gy <= 760; gy += 45) {
      ctx.beginPath(); ctx.moveTo(620, gy); ctx.lineTo(980, gy); ctx.stroke();
    }
  }
  if (!campM) {
  ctx.fillStyle = cap2 ? "rgba(107,81,56,.75)" : "#b98d58"; ctx.beginPath(); ctx.arc(800, 600, 215, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(122,79,38,.65)"; ctx.lineWidth = 5;
  [215, 160, 105].forEach(function (r) { ctx.beginPath(); ctx.arc(800, 600, r, 0, Math.PI * 2); ctx.stroke(); });
  for (var i = 0; i < 26; i++) {
    var a = i / 26 * Math.PI * 2;
    R(800 + Math.cos(a) * 186 - 7, 600 + Math.sin(a) * 186 - 5, 14, 10, i % 2 ? "#9a6c39" : "#cfa668");
  }
  }
  // decoração do chão
  decor.forEach(function (d) {
    if (d.x < RC.x - 30 || d.x > RC.x + camViewW() + 30 || d.y < RC.y - 30 || d.y > RC.y + camViewH() + 30) return;
    if (d.kind === 0) {
      var g1 = campM ? campM.prop2 : cap2 ? "#2e6b4f" : "#6d7a35";
      var g2 = campM ? campM.accent : cap2 ? "#3d8a66" : "#7d8a3e";
      R(d.x, d.y, 4, 11 * d.s, g1); R(d.x - 6, d.y + 4, 4, 8 * d.s, g2); R(d.x + 6, d.y + 3, 4, 9 * d.s, g1);
      if (campM) R(d.x - 2, d.y - 4, 8, 4, campM.glow);
      else if (cap2) R(d.x - 2, d.y - 4, 8, 4, "#57c7b8");
    }
    else if (d.kind === 1) { R(d.x - 6, d.y, 12, 7, "#8d7a63"); R(d.x - 3, d.y - 4, 7, 5, "#a08a6e"); }
    else if (d.kind === 2) { R(d.x, d.y, 3, 9, campM ? campM.prop2 : "#6d7a35"); R(d.x - 3, d.y - 5, 9, 7, campM ? campM.accent : "#d96b8a"); R(d.x, d.y - 3, 3, 3, campM ? campM.glow : "#ffd166"); }
    else { R(d.x - 8, d.y, 16, 5, "rgba(122,79,38,.45)"); R(d.x - 4, d.y - 4, 9, 4, "rgba(122,79,38,.35)"); }
  });
  // cerca da praça
  ctx.strokeStyle = "#5b3a22"; ctx.lineWidth = 7;
  ctx.strokeRect(WORLD.margin - 14, WORLD.margin - 14, WORLD.w - (WORLD.margin - 14) * 2, WORLD.h - (WORLD.margin - 14) * 2);
  ctx.strokeStyle = "#7a4f2c"; ctx.lineWidth = 3;
  ctx.strokeRect(WORLD.margin - 14, WORLD.margin - 22, WORLD.w - (WORLD.margin - 14) * 2, WORLD.h - (WORLD.margin - 14) * 2);
  for (var fx = 30; fx <= WORLD.w - 30; fx += 64) {
    if (Math.abs(fx - 800) > 70) { R(fx - 5, 16, 10, 30, "#6b4426"); R(fx - 5, WORLD.h - 46, 10, 30, "#6b4426"); }
  }
  for (var fy = 30; fy <= WORLD.h - 30; fy += 64) {
    if (Math.abs(fy - 600) > 70) { R(16, fy - 5, 30, 10, "#6b4426"); R(WORLD.w - 46, fy - 5, 30, 10, "#6b4426"); }
  }
  /* detalhe pixel do chão (em cache): grão, pedrinhas, folhas/rachaduras */
  for (var gi2 = 0; gi2 < 900; gi2++) {
    var gx2 = 40 + seeded(gi2 * 3.7 + (cap2 ? 500 : 0)) * (WORLD.w - 80);
    var gy2 = 40 + seeded(gi2 * 5.3 + 9 + (cap2 ? 500 : 0)) * (WORLD.h - 80);
    var pick = seeded(gi2 * 7.9);
    if (cap2) {
      R(gx2, gy2, 5, 3, pick > 0.6 ? "rgba(87,199,184,.28)" :
        pick > 0.3 ? "rgba(24,46,26,.5)" : "rgba(140,190,90,.35)");
    } else {
      R(gx2, gy2, 5, 3, pick > 0.65 ? "rgba(232,196,145,.6)" :
        pick > 0.35 ? "rgba(122,79,38,.45)" : "rgba(160,74,44,.4)");
      if (pick > 0.92) R(gx2, gy2 + 4, 16, 2, "rgba(90,58,34,.5)");
    }
  }
  /* paleta do horário assada no cache do chão */
  var tint = sceneTime().groundTint;
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, WORLD.w, WORLD.h); }
}

function drawObstacle(o) {
  var x = o.x, y = o.y, w = o.w, h = o.h;
  if (o.type === "water") return; /* rio já está no chão em cache */
  if (o.flash > 0) o.flash = Math.max(0, o.flash - 0.016);
  if (o.dead) { /* destruído: só destroço baixo, sem colisão */
    ctx.globalAlpha = 0.8;
    R(x + 4, y + h - 12, w - 8, 12, o.c1 || "#5c4a3a");
    R(x + 10, y + h - 19, w * 0.42, 9, o.c2 || "#75604c");
    R(x + w * 0.55, y + h - 16, w * 0.3, 7, o.c1 || "#5c4a3a");
    ctx.globalAlpha = 1;
    return;
  }
  if (o.type === "struct" || o.type === "pillar" || o.type === "machine" ||
      o.type === "depot" || o.type === "crystal" || o.type === "root" ||
      o.type === "iceblock") {
    var c1 = o.c1 || "#4c4f3d", c2 = o.c2 || "#6e7257", c3 = o.c3 || "#ffb37a";
    var tall = o.type === "pillar" ? 54 : o.type === "crystal" ? 44
      : o.type === "machine" ? 34 : o.type === "root" ? 26 : 30;
    shadow(x + w / 2, y + h + 5, w * 0.55);
    if (o.type === "crystal") {
      R(x + w * 0.3, y - tall, w * 0.4, h + tall, c2);
      R(x + w * 0.38, y - tall, w * 0.16, h + tall, c3);
      R(x + 4, y - tall * 0.55, w * 0.26, h + tall * 0.55, c1);
      R(x + w * 0.7, y - tall * 0.7, w * 0.26, h + tall * 0.7, c1);
      var cpulse = 0.7 + Math.sin(G.time * 3.4 + x * 0.02) * 0.3;
      ctx.globalAlpha = cpulse;
      R(x + w * 0.42, y - tall - 8, 10, 10, c3);
      ctx.globalAlpha = 1;
    } else if (o.type === "root") {
      R(x + w * 0.32, y - tall, w * 0.36, h + tall, c1);
      R(x + 2, y - tall * 0.5, w * 0.3, h * 0.7, c2);
      R(x + w * 0.68, y - tall * 0.62, w * 0.3, h * 0.8, c2);
      R(x + w * 0.4, y - tall - 6, 9, 9, c3);
      R(x + 6, y + h - 8, w - 12, 7, c1);
    } else if (o.type === "iceblock") {
      R(x, y - tall, w, h + tall, c2);
      R(x + 6, y - tall + 6, w - 18, 12, "#e8fbff");
      R(x + w * 0.55, y - tall * 0.4, 8, h * 0.7, c1);
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 10, y - tall + 16); ctx.lineTo(x + w * 0.45, y + h - 12);
      ctx.moveTo(x + w - 12, y - tall + 22); ctx.lineTo(x + w * 0.6, y + h - 8);
      ctx.stroke();
    } else {
      R(x, y - tall, w, h + tall, c1);
      R(x, y - tall, w, 10, c2);
      R(x + 5, y - tall + 16, w - 10, Math.max(8, h - 6), c2);
      ctx.globalAlpha = 0.55;
      R(x + 5, y - tall + 16, w - 10, 6, c1);
      ctx.globalAlpha = 1;
      if (o.type === "depot") {
        R(x + w * 0.32, y - tall - 14, w * 0.36, 16, c2);
        R(x + w / 2 - 7, y - 6, 14, 14, "#ff8a3d");
        label(x + w / 2, y - tall - 24, "⚠ EXPLOSIVO");
      } else if (o.type === "machine") {
        R(x + w * 0.36, y - tall * 0.55, w * 0.28, 16, c3);
        R(x + 8, y - tall - 12, 6, 14, c1); R(x + w - 14, y - tall - 12, 6, 14, c1);
        var blink2 = Math.floor(G.time * 2.4 + x) % 2 === 0;
        R(x + 7, y - tall - 17, 8, 7, blink2 ? "#ff3b2f" : "#7a1d14");
      } else if (o.type === "pillar") {
        R(x - 4, y - tall - 8, w + 8, 12, c2);
        R(x + w * 0.42, y - tall + 14, w * 0.16, h + tall - 26, c3);
      }
    }
    drawDestructCracks(o);
    return;
  }
  if (o.type === "log") {
    shadow(x + w / 2, y + h + 4, Math.max(w, h) * 0.5);
    if (w >= h) {
      R(x, y - 8, w, h + 8, "#6b4426"); R(x, y - 8, w, 9, "#8a5f34");
      ctx.fillStyle = "#c9a06b"; ctx.beginPath(); ctx.ellipse(x + 8, y + h / 2 - 4, 8, h / 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#c9a06b"; ctx.beginPath(); ctx.ellipse(x + w - 8, y + h / 2 - 4, 8, h / 2, 0, 0, Math.PI * 2); ctx.fill();
      R(x + 24, y - 18, 8, 14, "#5b3a22"); R(x + w - 42, y - 16, 7, 12, "#5b3a22");
    } else {
      R(x - 4, y, w + 8, h, "#6b4426"); R(x - 4, y, 10, h, "#8a5f34");
      ctx.fillStyle = "#c9a06b"; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 8, w / 2, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (o.type === "crate") {
    shadow(x + w / 2, y + h + 4, w * 0.55);
    R(x, y - 12, w, h + 12, "#8a5f34"); R(x, y - 12, w, 8, "#a97744");
    R(x + 4, y - 4, w - 8, h - 2, "#96693b");
    ctx.strokeStyle = "#6b4426"; ctx.lineWidth = 4;
    ctx.strokeRect(x + 3, y - 9, w - 6, h + 6);
    ctx.beginPath(); ctx.moveTo(x + 3, y - 9); ctx.lineTo(x + w - 3, y + h - 3);
    ctx.moveTo(x + w - 3, y - 9); ctx.lineTo(x + 3, y + h - 3); ctx.stroke();
  } else if (o.type === "barrel") {
    shadow(x + w / 2, y + h + 3, w * 0.55);
    R(x, y - 14, w, h + 14, "#7a4f2c"); R(x + 4, y - 14, w - 8, h + 14, "#8a5f34");
    ctx.fillStyle = "#a97744"; ctx.beginPath(); ctx.ellipse(x + w / 2, y - 14, w / 2, 8, 0, 0, Math.PI * 2); ctx.fill();
    R(x - 1, y - 2, w + 2, 5, "#3d3d44"); R(x - 1, y + h - 12, w + 2, 5, "#3d3d44");
  } else if (o.type === "wall") {
    shadow(x + w / 2, y + h + 5, w * 0.52);
    R(x, y - 26, w, h + 26, "#b07a4a"); R(x, y - 26, w, 9, "#c9905c");
    ctx.strokeStyle = "rgba(122,79,38,.7)"; ctx.lineWidth = 3;
    for (var bx = x + 24; bx < x + w; bx += 30) { ctx.beginPath(); ctx.moveTo(bx, y - 16); ctx.lineTo(bx, y + h); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.lineTo(x + w, y + 2); ctx.stroke();
    R(x - 3, y - 32, w + 6, 8, "#8a5f34");
  } else if (o.type === "stall") {
    shadow(x + w / 2, y + h + 6, w * 0.55);
    R(x + 6, y + 6, 8, h + 18, "#5b3a22"); R(x + w - 14, y + 6, 8, h + 18, "#5b3a22");
    R(x, y + 22, w, h - 8, "#7a4f2c"); R(x, y + 22, w, 9, "#96693b");
    var goods = ["#d63a2f", "#e8a13a", "#6d9a3e", "#d96b8a", "#e8d44d", "#57c7b8"];
    for (var gi = 0; gi < 9; gi++) R(x + 12 + gi * (w - 24) / 8 - 5, y + 12 + (gi % 2) * 5, 11, 10, goods[gi % goods.length]);
    for (var si = 0; si < 6; si++) R(x - 8 + si * (w + 16) / 6, y - 34, (w + 16) / 6, 30, si % 2 ? "#f0e2c8" : "#b93a2b");
    R(x - 8, y - 8, w + 16, 7, "rgba(0,0,0,.28)");
    R(x - 8, y - 38, w + 16, 6, "#6b4426");
    /* bandeirinhas da feira no vento/tornado + lamparina no canto */
    drawVaral(x + 4, y - 6, w - 8, Math.floor(x / 100) + Math.floor(y / 100));
    R(x + w - 16, y - 30, 12, 14, "#3a2415"); R(x + w - 13, y - 27, 7, 8, "#ffd166");
  } else if (o.type === "well") {
    shadow(x + w / 2, y + h + 5, w * 0.58);
    R(x, y + 8, w, h - 8, "#8d7a63"); R(x + 6, y + 14, w - 12, h - 20, "#7a6852");
    ctx.fillStyle = "#1d3a42"; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 18, w / 2 - 10, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(87,199,184,.5)"; ctx.beginPath(); ctx.ellipse(x + w / 2 - 10, y + 14, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    R(x + 4, y - 52, 8, 66, "#5b3a22"); R(x + w - 12, y - 52, 8, 66, "#5b3a22");
    for (var wi = 0; wi < 5; wi++) R(x - 6 + wi * (w + 12) / 5, y - 66, (w + 12) / 5, 18, wi % 2 ? "#8e3b2a" : "#a84a33");
    R(x + w / 2 - 2, y - 48, 4, 34, "#3a2415"); R(x + w / 2 - 9, y - 16, 18, 15, "#7a4f2c");
  } else if (o.type === "tree") {
    var cx = x + w / 2, by = y + h;
    shadow(cx, by + 5, 42);
    R(cx - 7, by - 46, 14, 48, "#5b3a22"); R(cx - 7, by - 46, 5, 48, "#6b4426");
    R(cx - 24, by - 62, 10, 22, "#5b3a22"); R(cx + 14, by - 66, 10, 26, "#5b3a22");
    var blobs = [[-46, -108, 62, 46], [-14, -126, 68, 54], [22, -104, 52, 42], [-30, -86, 72, 40]];
    var campTree = typeof campaignMapByBiome === "function"
      ? campaignMapByBiome(currentBiome) : null;
    var canopyDark = campTree ? campTree.prop : currentBiome === 2 ? "#1f4d2c" : "#33511f";
    var sway = windAt(cx, by - 90).x * 5 * animAmp(); /* copa no vento */
    blobs.forEach(function (b) { /* contorno escuro: copa legível nos 2 chãos */
      R(cx + sway + b[0] - 3, by + b[1] - 3, b[2] + 6, b[3] + 6, canopyDark);
    });
    blobs.forEach(function (b, bi) {
      R(cx + sway + b[0], by + b[1], b[2], b[3],
        campTree ? (bi % 2 ? campTree.prop2 : campTree.accent)
          : bi % 2 ? "#3f6128" : "#4c7231");
      R(cx + sway + b[0] + 6, by + b[1] + 5, b[2] - 18, 12,
        campTree ? campTree.glow : "#5d8a3a");
    });
    [[-30, -96], [8, -112], [34, -88], [-6, -78]].forEach(function (f) { R(cx + f[0], by + f[1], 7, 7, "#e8a13a"); });
  } else if (o.type === "cactus") {
    var ccx = x + w / 2, cby = y + h;
    shadow(ccx, cby + 4, 20);
    R(ccx - 9, cby - 58, 18, 60, "#3e7a4a"); R(ccx - 9, cby - 58, 6, 60, "#4c8f58");
    R(ccx - 24, cby - 44, 9, 24, "#3e7a4a"); R(ccx - 24, cby - 44, 24, 9, "#3e7a4a");
    R(ccx + 15, cby - 34, 9, 20, "#3e7a4a"); R(ccx + 6, cby - 34, 18, 9, "#3e7a4a");
    R(ccx - 4, cby - 66, 9, 9, "#d96b8a");
  } else if (o.type === "rock") {
    shadow(x + w / 2, y + h + 4, w * 0.55);
    R(x, y - 8, w, h + 8, o.c1 || "#7d7468"); R(x + 6, y - 20, w - 16, 16, o.c2 || "#8d8478");
    R(x + 10, y - 16, 16, 8, "#a39a8c"); R(x + w - 18, y + 4, 12, 8, "#655c50");
  }
  drawDestructCracks(o);
}

/* estados de destruição legíveis: rachaduras + aviso no estado 2 */
function drawDestructCracks(o) {
  if (!o.destructible || o.dead) return;
  var st = destructState(o);
  if (o.flash > 0) {
    ctx.globalAlpha = Math.min(0.55, o.flash * 3);
    ctx.fillStyle = "#fff3dd";
    ctx.fillRect(o.x, o.y - 30, o.w, o.h + 30);
    ctx.globalAlpha = 1;
  }
  if (st === 0) return;
  ctx.strokeStyle = "rgba(20,12,6,.85)"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(o.x + o.w * 0.2, o.y - 18);
  ctx.lineTo(o.x + o.w * 0.45, o.y + o.h * 0.35);
  ctx.lineTo(o.x + o.w * 0.3, o.y + o.h - 4);
  if (st === 2) {
    ctx.moveTo(o.x + o.w * 0.8, o.y - 22);
    ctx.lineTo(o.x + o.w * 0.55, o.y + o.h * 0.4);
    ctx.lineTo(o.x + o.w * 0.75, o.y + o.h - 2);
    ctx.moveTo(o.x + 4, o.y + o.h * 0.5);
    ctx.lineTo(o.x + o.w - 4, o.y + o.h * 0.62);
  }
  ctx.stroke();
  if (st === 2) {
    var warn = Math.floor(G.time * 3) % 2 === 0;
    label(o.x + o.w / 2, o.y - 40, warn ? "⚠ VAI CAIR" : "⚠");
    if (Math.random() < 0.25)
      burst(o.x + o.w / 2, o.y - 8, 1, [o.c2 || "#c9a06b"], 45, 0.4, 3);
  }
  /* barrinha estrutural discreta quando danificado */
  var frac = Math.max(0, o.hp / o.maxHp);
  R(o.x + 4, o.y + o.h + 6, o.w - 8, 5, "rgba(13,7,4,.7)");
  R(o.x + 5, o.y + o.h + 7, (o.w - 10) * frac, 3,
    st === 2 ? "#ff6b4a" : "#ffd166");
}
