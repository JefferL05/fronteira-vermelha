"use strict";
/* ================= Fronteira Vermelha — protótipo roguelike ================= */
var canvas = document.getElementById("cv");
var ctx = canvas.getContext("2d");
var mainCtx = ctx; /* ctx da tela: caches de chão/chunk/atmosfera trocam o
   global ctx temporariamente; se algo falhar no meio, recoverRender()
   volta para cá em vez de desenhar para sempre fora da tela */
var $ = function (id) { return document.getElementById(id); };
var ui = {
  hud: $("hud"), hpFill: $("hpFill"), hpNum: $("hpNum"), dodgeFill: $("dodgeFill"), dodgeLabel: $("dodgeLabel"),
  wavePill: $("wavePill"), objective: $("objective"), bossWrap: $("bossWrap"), bossFill: $("bossFill"),
  banner: $("banner"), controls: $("touchControls"), joyZone: $("joyZone"), joyBase: $("joyBase"), joyKnob: $("joyKnob"),
  comboRow: $("comboRow"), comboBar: $("comboBarFill"), comboPips: document.querySelectorAll("#comboRow .pip"),
  comboTxt: $("comboTxt"), hpBar: $("hpBar"), shieldRow: $("shieldRow"),
  shieldFill: $("shieldFill"), shieldNum: $("shieldNum"), hurtVignette: $("hurtVignette"),
  cdDodge: $("cdDodge"), cdAbility: $("cdAbility"),
  coinNum: $("coinNum"), abilityRow: $("abilityRow"), btnAbility: $("btnAbility"),
  itemSlots: document.querySelectorAll("#itemBar .item-slot"),
  btnAttack: $("btnAttack"), attackLabel: $("attackLabel"), btnDodge: $("btnDodge"), btnTalk: $("btnTalk"),
  tempHud: $("tempWeaponHud"), tempName: $("tempWeaponName"), tempTime: $("tempWeaponTime"),
  tempMeta: $("tempWeaponMeta"), tempBar: $("tempWeaponBar"),
  dialogue: $("dialogue"), dlgText: $("dlgText"),
  start: $("startScreen"), relic: $("relicScreen"), relicGrid: $("relicGrid"), relicKicker: $("relicKicker"),
  pause: $("pauseScreen"), end: $("endScreen"), mute: $("muteBtn"),
  build: $("buildScreen"), weaponGrid: $("weaponGrid"), abilityGrid: $("abilityGrid"),
  merchant: $("merchantScreen"), merchantGrid: $("merchantGrid"), merchantSay: $("merchantSay"),
  bossName: $("bossName"), defenseWrap: $("defenseWrap"), defenseName: $("defenseName"), defenseFill: $("defenseFill"),
  eventAlert: $("eventAlert"), eventName: $("eventName"), eventMeta: $("eventMeta"),
  eventObjective: $("eventObjective"), eventReward: $("eventReward"),
  eventProgressFill: $("eventProgressFill"),
  missionPill: $("missionPill"), missionName: $("missionName"), missionMeta: $("missionMeta"),
  missionObjective: $("missionObjective"), missionReward: $("missionReward"),
  missionProgressFill: $("missionProgressFill"),
  map: $("mapScreen"), choice: $("choiceScreen"), result: $("resultScreen"),
  merchantCoins: $("merchantCoins"), relicCoins: $("relicCoins"),
  abilityIco: $("abilityIco"), abilityBtnIco: $("abilityBtnIco"),
  attackBtnIco: $("attackBtnIco"), abilityTxt: $("abilityTxt"),
  dustNum: $("dustNum"), tempWeaponIco: $("tempWeaponIco")
};

var WORLD = { w: 1600, h: 1200, margin: 44 };
/* ===== RPG 2.5D (piloto nos 15 mapas): projeção top-down inclinada
   sx=x, sy=y*k-z (k=0,75), SÓ visual — coordenadas lógicas, combate,
   mira, controles e save v1 intactos. Flag desligada = jogo atual,
   caminho de desenho idêntico (equivalência testada). Zoom discreto
   adaptável declarado: 0,92 em tela estreita, 1,08 em tela larga. */
var PROJ25 = { active: false, k: 0.75, zoom: 1, mapIdx: 0, curZ: 0,
  zones: [], tallProps: [], saveT: 0, miniT: 0, astarBudget: 0 };
function proj25On() { return !!(PROJ25 && PROJ25.active); }
function proj25Zoom() { return view.w < 520 ? 0.92 : view.w > 1150 ? 1.08 : 1; }
/* ===== Altura da câmera (câmera alta tipo roguelite de horda) =====
   Zoom só visual: coordenadas lógicas, combate, mira, controles, valores
   e save v1 intactos. Presets Perto/Média/Alta (padrão Alta: zoom 0,58,
   ~1,72x mais mundo em cada eixo que o enquadramento antigo no celular);
   pinça (2 dedos) e roda do mouse multiplicam userZoom dentro de limites
   sãos. Vale em nós, EXPLORAR e EXPLORAR 2.5D (k=0,75 mantido; o fator
   discreto do 2.5D multiplica o preset). HUD é DOM: não encolhe. */
var CAMERA = { preset: "alta", userZoom: 1, zoom: 0.58, target: 0.58,
  presets: { perto: 1, media: 0.78, alta: 0.58 },
  names: { perto: "PERTO", media: "MÉDIA", alta: "ALTA" },
  minZoom: 0.42, maxZoom: 1.3, minUser: 0.72, maxUser: 1.9,
  badgeT: 0, persistT: 0 };
var GROUND_BUILD = false; /* cache de chão/chunk: view vira o tamanho do cache */
function camPresetZoom() { return CAMERA.presets[CAMERA.preset] || 0.58; }
function camTargetZoom() {
  var z = camPresetZoom() * CAMERA.userZoom * (proj25On() ? proj25Zoom() : 1);
  return Math.max(CAMERA.minZoom, Math.min(CAMERA.maxZoom, z));
}
function camZoom() { return CAMERA.zoom; }
function camViewW() { return GROUND_BUILD ? view.w : view.w / CAMERA.zoom; }
function camViewH() {
  if (GROUND_BUILD) return view.h;
  return view.h / ((proj25On() ? PROJ25.k : 1) * CAMERA.zoom);
}
function proj25ViewW() { return camViewW(); }
function proj25ViewH() { return camViewH(); }
/* mundo -> tela (px CSS): a conversão única dos indicadores/halos/efeitos
   de tela; no 2.5D entra o k e a altura z do ponto */
function worldToScreen(x, y, z) {
  return { x: (x - RC.x) * CAMERA.zoom,
    y: proj25On() ? (y * PROJ25.k - (z || 0) - RC.y * PROJ25.k) * CAMERA.zoom
                  : (y - RC.y) * CAMERA.zoom };
}
function screenToWorld(sx, sy) {
  return { x: RC.x + sx / CAMERA.zoom,
    y: RC.y + sy / ((proj25On() ? PROJ25.k : 1) * CAMERA.zoom) };
}
function camZoomPct() { /* % em relação ao enquadramento antigo (zoom 1) */
  return Math.round(camTargetZoom() / (proj25On() ? proj25Zoom() : 1) * 100);
}
function showCamBadge() {
  var el = document.getElementById("camBadge");
  if (!el) return;
  el.textContent = "CÂMERA " + (CAMERA.names[CAMERA.preset] || "ALTA") +
    " · " + camZoomPct() + "%";
  el.classList.remove("hidden");
  void el.offsetWidth;
  el.classList.add("show");
  if (CAMERA.badgeT) clearTimeout(CAMERA.badgeT);
  CAMERA.badgeT = setTimeout(function () {
    el.classList.remove("show");
    setTimeout(function () { el.classList.add("hidden"); }, 240);
  }, 1300);
  var out = document.getElementById("camZoomOut");
  if (out) out.textContent = camZoomPct() + "%";
}
function persistCameraSettings() {
  if (typeof SAVE === "undefined" || !SAVE || !SAVE.settings) return;
  SAVE.settings.cameraHeight = CAMERA.preset;
  SAVE.settings.cameraZoom = Math.round(CAMERA.userZoom * 1000) / 1000;
  if (typeof persistSave === "function") persistSave();
}
function persistCameraSoon() {
  if (CAMERA.persistT) clearTimeout(CAMERA.persistT);
  CAMERA.persistT = setTimeout(persistCameraSettings, 400);
}
function syncCameraUI() {
  var sel = document.getElementById("setCameraSel");
  if (sel) sel.value = CAMERA.preset;
  var out = document.getElementById("camZoomOut");
  if (out) out.textContent = camZoomPct() + "%";
}
function setCameraHeight(preset, opts) {
  opts = opts || {};
  if (!CAMERA.presets[preset]) preset = "alta";
  CAMERA.preset = preset;
  if (opts.resetUser) CAMERA.userZoom = 1;
  if (typeof opts.userZoom === "number" && isFinite(opts.userZoom))
    CAMERA.userZoom = Math.max(CAMERA.minUser,
      Math.min(CAMERA.maxUser, opts.userZoom));
  CAMERA.target = camTargetZoom();
  if (opts.snap) CAMERA.zoom = CAMERA.target;
  PROJ25.zoom = CAMERA.zoom;
  syncCameraUI();
  if (opts.badge) showCamBadge();
  if (opts.persist) persistCameraSettings();
  if (typeof G !== "undefined" && G && G.player &&
      typeof clampCam === "function") clampCam(!!opts.snap);
  return CAMERA.preset;
}
function setCameraUserZoom(z, opts) {
  opts = opts || {};
  if (!isFinite(z)) return CAMERA.userZoom;
  CAMERA.userZoom = Math.max(CAMERA.minUser, Math.min(CAMERA.maxUser, z));
  CAMERA.target = camTargetZoom();
  /* se o teto/piso do zoom efetivo cortou, userZoom acompanha o corte:
     pinçar de volta responde na hora, sem zona morta */
  var base = camPresetZoom() * (proj25On() ? proj25Zoom() : 1);
  CAMERA.userZoom = Math.max(CAMERA.minUser,
    Math.min(CAMERA.maxUser, CAMERA.target / base));
  if (opts.snap) CAMERA.zoom = CAMERA.target;
  syncCameraUI();
  if (opts.badge) showCamBadge();
  if (opts.persist) persistCameraSoon();
  return CAMERA.userZoom;
}
function snapCameraZoom() {
  CAMERA.target = camTargetZoom();
  CAMERA.zoom = CAMERA.target;
  PROJ25.zoom = CAMERA.zoom;
}
/* pinça com 2 dedos (só sobre o canvas livre: joystick e botões têm
   captura própria e nunca entram) + roda do mouse no PC */
var CAM_PINCH = { pts: {}, dist: 0, user0: 1, active: false };
function camInputAllowed() {
  return typeof G !== "undefined" && G &&
    (G.state === "playing" || G.state === "dialogue");
}
canvas.addEventListener("pointerdown", function (ev) {
  if (ev.pointerType !== "touch" || !camInputAllowed()) return;
  CAM_PINCH.pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
  var ids = Object.keys(CAM_PINCH.pts);
  if (ids.length === 2) {
    var a = CAM_PINCH.pts[ids[0]], b = CAM_PINCH.pts[ids[1]];
    CAM_PINCH.dist = Math.max(24, Math.hypot(a.x - b.x, a.y - b.y));
    CAM_PINCH.user0 = CAMERA.userZoom;
    CAM_PINCH.active = true;
    showCamBadge();
  }
});
window.addEventListener("pointermove", function (ev) {
  if (!CAM_PINCH.pts[ev.pointerId]) return;
  CAM_PINCH.pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
  if (!CAM_PINCH.active) return;
  var ids = Object.keys(CAM_PINCH.pts);
  if (ids.length < 2) return;
  var a = CAM_PINCH.pts[ids[0]], b = CAM_PINCH.pts[ids[1]];
  var d = Math.max(24, Math.hypot(a.x - b.x, a.y - b.y));
  setCameraUserZoom(CAM_PINCH.user0 * d / CAM_PINCH.dist, { badge: true });
}, { passive: true });
function camPinchEnd(ev) {
  if (!CAM_PINCH.pts[ev.pointerId]) return;
  delete CAM_PINCH.pts[ev.pointerId];
  if (CAM_PINCH.active && Object.keys(CAM_PINCH.pts).length < 2) {
    CAM_PINCH.active = false;
    persistCameraSettings();
  }
}
window.addEventListener("pointerup", camPinchEnd);
window.addEventListener("pointercancel", camPinchEnd);
canvas.addEventListener("wheel", function (ev) {
  if (!camInputAllowed()) return;
  ev.preventDefault();
  var dy = ev.deltaY * (ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 400 : 1);
  setCameraUserZoom(CAMERA.userZoom * Math.exp(-dy * 0.0012),
    { badge: true, persist: true });
}, { passive: false });
var view = { w: 960, h: 600 };
var cam = { x: 0, y: 0 };
var shake = 0;
/* Fase 1: opção de reduzir tremida/clarões (pausa). Começa reduzido se o
   aparelho pede menos movimento. Vale só nesta sessão, nada é salvo. */
var SETTINGS = {
  spritesNew: true, /* legado: espelho de spriteStyle !== "classicos" */
  spriteStyle: "detalhado", /* detalhado (16/32-bit) | novos | classicos */
  reducedFx: !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches),
  aimIndicator: true /* indicador discreto do alvo do estilingue (debug desliga) */
};
/* Painel de ajuste fino (ferramenta de teste, método Game Studios):
   multiplicadores aplicados ao vivo, só acessíveis pelo painel de debug.
   Fora do debug valem sempre ×1 — a partida normal não é afetada. */
var TWEAK = { dmg: 1, enemyHp: 1, budget: 1, tornado: 1, coins: 1 };
function addShake(n) { shake = Math.min(14, shake + n * (SETTINGS.reducedFx ? 0.3 : 1)); }
function flashColor() { return SETTINGS.reducedFx ? "#ffd9c9" : "#ffffff"; }

/* Qualidade gráfica (otimização): escada adaptativa com histerese.
   tier 0 = alta (visual completo), 1 = média (menos partículas/sombras/
   halos, DPR ≤1,5), 2 = baixa (sem reflexo/god rays/dithering/grão,
   sombras só de especiais, DPR ≤1,25). Modo manual nas configurações
   (Automática/Alta/Média/Baixa, persistido no save); padrão Automática.
   Gameplay, valores e save nunca mudam — só custo de desenho. */
var QUALITY = { mode: "auto", tier: 0, dprCap: 2, particleCap: 420,
  checkT: 0, slowChecks: 0, fastChecks: 0 };
var QUALITY_TIERS = [
  { dprCap: 2, particleCap: 420 },
  { dprCap: 1.5, particleCap: 300 },
  { dprCap: 1.25, particleCap: 200 }
];
function applyQualityTier(tier) {
  tier = Math.max(0, Math.min(2, tier | 0));
  if (tier === QUALITY.tier && QUALITY.dprCap === QUALITY_TIERS[tier].dprCap) return;
  QUALITY.tier = tier;
  QUALITY.dprCap = QUALITY_TIERS[tier].dprCap;
  QUALITY.particleCap = QUALITY_TIERS[tier].particleCap;
  if (typeof resize === "function") resize();
}
function setQualityMode(mode) {
  if (mode !== "alta" && mode !== "media" && mode !== "baixa") mode = "auto";
  QUALITY.mode = mode;
  QUALITY.slowChecks = 0; QUALITY.fastChecks = 0; QUALITY.checkT = 0;
  if (mode === "alta") applyQualityTier(0);
  else if (mode === "media") applyQualityTier(1);
  else if (mode === "baixa") applyQualityTier(2);
  return QUALITY.mode;
}
/* Automática: desce um degrau por vez só com lentidão SUSTENTADA
   (2 checagens seguidas ≈2s abaixo de ~50fps com trabalho alto) e sobe
   um degrau só com folga sustentada maior (6 checagens ≈6s) — a
   histerese evita o ioiô de resolução que a versão anterior fazia ao
   pular direto entre tiers a cada 180 quadros. */
function updateAdaptiveQuality() {
  if (QUALITY.mode !== "auto") return;
  if (++QUALITY.checkT < 60) return;
  QUALITY.checkT = 0;
  /* câmera alta mostra ~3x a área: o degrau de qualidade desce um pouco
     antes (trabalho sustentado menor já conta como lento) */
  var slow = PERF.frameMs > 20 &&
    PERF.workMs > (CAMERA.zoom < 0.7 ? 6 : 7);
  var fast = PERF.frameMs < 13.5 && PERF.workMs < 5;
  if (slow) { QUALITY.slowChecks++; QUALITY.fastChecks = 0; }
  else if (fast) { QUALITY.fastChecks++; QUALITY.slowChecks = 0; }
  else { QUALITY.slowChecks = 0; QUALITY.fastChecks = 0; }
  if (QUALITY.slowChecks >= 2 && QUALITY.tier < 2) {
    QUALITY.slowChecks = 0;
    applyQualityTier(QUALITY.tier + 1);
  } else if (QUALITY.fastChecks >= 6 && QUALITY.tier > 0) {
    QUALITY.fastChecks = 0;
    applyQualityTier(QUALITY.tier - 1);
  }
}
function resize() {
  /* pixel nítido (adaptação do shader de upscale ao Canvas 2D, sem
     shader): escala inteira quando couber sem cortar o HUD — dpr
     arredonda para inteiro se estiver perto ou acima do teto; posições
     de sprite já são arredondadas no desenho (menos shimmer). */
  var rawDpr = Math.min(window.devicePixelRatio || 1, QUALITY.dprCap);
  var intDpr = Math.max(1, Math.round(rawDpr));
  var dpr = (Math.abs(rawDpr - intDpr) < 0.14 || rawDpr >= 2) ? intDpr : rawDpr;
  view.w = Math.max(1, window.innerWidth);
  view.h = Math.max(1, window.innerHeight);
  var bw = Math.round(view.w * dpr), bh = Math.round(view.h * dpr);
  /* realocar o canvas apaga o quadro: só quando o tamanho muda de
     verdade (a barra do navegador dispara resize repetido sem mudar) */
  if (canvas.width !== bw) canvas.width = bw;
  if (canvas.height !== bh) canvas.height = bh;
  mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mainCtx.imageSmoothingEnabled = false;
  mainCtx.globalAlpha = 1;
}
/* Recuperação de render (tela preta com HUD vivo): uma falha no meio do
   desenho — erro ao montar cache de chão/chunk, contexto de GPU perdido,
   transformação vazada — não pode condenar a sessão. Volta o ctx para a
   tela, restaura view/transformação, invalida os caches de desenho e,
   se a falha insistir, desce a qualidade nesta sessão (sem salvar). */
var RENDER_ERR = { count: 0, goodFrames: 0, lastReason: "" };
function recoverRender(reason) {
  RENDER_ERR.count++;
  RENDER_ERR.goodFrames = 0;
  RENDER_ERR.lastReason = String(reason || "");
  ctx = mainCtx;
  GROUND_BUILD = false;
  if (mainCtx.reset) { try { mainCtx.reset(); } catch (e) { /* segue */ } }
  if (typeof groundCache !== "undefined") { groundCache = null; groundCacheKey = ""; }
  if (typeof exploreChunks !== "undefined") { exploreChunks = {}; exploreChunkOrder = []; }
  if (typeof atmoCache !== "undefined") atmoCache = null;
  if (typeof vignetteCache !== "undefined") vignetteCache = null;
  if (typeof skyGradCache !== "undefined") skyGradCache = null;
  if (typeof blackoutHaloCache !== "undefined") blackoutHaloCache = null;
  if (typeof lowHpGradCache !== "undefined") lowHpGradCache = null;
  if (typeof ditherPattern !== "undefined") ditherPattern = null;
  if (typeof grainPattern !== "undefined") grainPattern = null;
  resize();
  if (RENDER_ERR.count >= 3 && QUALITY.tier < 2) applyQualityTier(2);
  if (RENDER_ERR.count >= 6) SETTINGS.reducedFx = true;
}
/* resize coalescido: a barra do navegador mobile dispara vários eventos
   seguidos; realocar o canvas (e invalidar caches) uma vez só no fim */
var resizeTimer = 0;
function scheduleResize() {
  if (resizeTimer) return;
  resizeTimer = setTimeout(function () { resizeTimer = 0; resize(); }, 90);
}
window.addEventListener("resize", scheduleResize);
window.addEventListener("orientationchange", function () {
  resize(); setTimeout(resize, 60); setTimeout(resize, 300);
});
/* barra do navegador mobile / banner do shell: a altura útil muda sem
   resize da janela em alguns aparelhos — visualViewport avisa */
if (window.visualViewport)
  window.visualViewport.addEventListener("resize", scheduleResize);
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) scheduleResize();
});
/* GPU/contexto perdido (memória, troca de app): sem isto o canvas fica
   em branco para sempre com o HUD vivo; ao restaurar, redesenha tudo */
canvas.addEventListener("contextlost", function (ev) {
  ev.preventDefault();
  RENDER_ERR.lastReason = "contextlost";
});
canvas.addEventListener("contextrestored", function () {
  recoverRender("contextrestored");
});
resize();

