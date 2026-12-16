"use strict";
/* ================= Controle Xbox (Bluetooth/USB) — Gamepad API =================
   Mapping "standard" (Xbox One/Series no Chrome/Android/PC); mapping vazio
   também é aceito com os mesmos índices, e Xbox sem mapping com 6 eixos usa
   o layout clássico (direito 3/4, gatilhos 2/5). Toque e teclado continuam
   valendo: o último dispositivo usado manda nos prompts e nos controles de
   toque visíveis. Gameplay, valores e save de progresso não mudam — só a
   entrada. Polling: uma leitura de navigator.getGamepads() por quadro, no
   laço existente, sem alocação no caminho quente. */
var PAD = {
  connected: false, index: -1, id: "", name: "", mapping: "",
  active: false, /* último dispositivo usado foi o controle */
  moveX: 0, moveY: 0, aimX: 0, aimY: 0, aimActive: false, aimAng: 0,
  attackHeld: false, mapView: false,
  btn: [], prev: [], btnVal: [],
  navDir: "", navT: 0, focusEl: null, lastOvId: "",
  promptKey: "", testKey: "", lastRumble: 0,
  rawLX: 0, rawLY: 0, rawRX: 0, rawRY: 0,
  _sx: 0, _sy: 0, _smag: 0, overlays: []
};
for (var _pi = 0; _pi < 20; _pi++) { PAD.btn.push(false); PAD.prev.push(false); PAD.btnVal.push(0); }
var PAD_BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7,
  VIEW: 8, MENU: 9, L3: 10, R3: 11, DUP: 12, DDOWN: 13, DLEFT: 14, DRIGHT: 15 };
["startScreen", "journeyScreen", "guideScreen", "creditsScreen", "campaignScreen",
 "buildScreen", "merchantScreen", "relicScreen",
 "mapScreen", "choiceScreen", "resultScreen", "pauseScreen", "endScreen",
 "metaScreen", "achScreen", "settingsScreen", "confirmScreen",
 "exploreMapScreen"].forEach(function (id) {
  var el = $(id);
  if (el) PAD.overlays.push({ el: el, id: id,
    z: parseInt(window.getComputedStyle(el).zIndex, 10) || 40 });
});

function padCfg() {
  var s = (typeof SAVE !== "undefined" && SAVE && SAVE.settings) || {};
  return {
    deadzone: typeof s.padDeadzone === "number"
      ? Math.max(0.05, Math.min(0.4, s.padDeadzone)) : 0.18,
    vibrate: s.padVibrate !== false,
    invertY: !!s.padInvertY
  };
}
function padEscape(t) {
  return String(t || "").replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function padPrettyName(id) {
  var clean = String(id || "Controle").replace(/\s*\([^)]*\)\s*/g, " ").trim()
    .replace(/^microsoft\s+/i, "");
  if (/xbox/i.test(clean)) return clean;
  if (/045e/i.test(id || "")) return "Xbox" + (clean ? " · " + clean : "");
  return clean || "Controle";
}
var padToastTimer = 0;
function padToast(html) {
  var el = $("padToast");
  el.innerHTML = html;
  el.classList.add("show");
  clearTimeout(padToastTimer);
  padToastTimer = setTimeout(function () { el.classList.remove("show"); }, 4200);
}
/* zona morta radial com reescala + curva suave; resultado em PAD._sx/_sy/_smag
   (sem alocar objeto por quadro) */
function padShape(x, y, dz) {
  var r = Math.hypot(x, y);
  if (r <= dz || r === 0) { PAD._sx = 0; PAD._sy = 0; PAD._smag = 0; return; }
  var scaled = Math.min(1, (r - dz) / (1 - dz));
  var mag = Math.pow(scaled, 1.25);
  PAD._sx = x / r * mag; PAD._sy = y / r * mag; PAD._smag = mag;
}
function padPressed(i) { return PAD.btn[i] && !PAD.prev[i]; }

/* ---------- vibração (dual-rumble; respeita toggle e tremida reduzida) ---------- */
var PAD_RUMBLE = {
  connect: [90, 0.35, 0.55], collect: [110, 0.30, 0.55], shield: [90, 0.35, 0.20],
  combo: [70, 0.45, 0.25], kill: [150, 0.65, 0.40], hurt: [190, 0.85, 0.50],
  death: [420, 1.0, 0.70], event: [260, 0.70, 0.45], boss: [380, 1.0, 0.65],
  bossDown: [420, 1.0, 0.70], test: [320, 0.85, 0.60]
};
function padRumble(kind) {
  if (!PAD.connected || !padCfg().vibrate) return false;
  var now = performance.now();
  if (now - PAD.lastRumble < 55 && kind !== "hurt" && kind !== "death" &&
      kind !== "boss" && kind !== "bossDown") return false;
  var pads = navigator.getGamepads ? navigator.getGamepads() : [];
  var pad = pads && pads[PAD.index];
  if (!pad || !pad.connected) return false;
  var p = PAD_RUMBLE[kind] || PAD_RUMBLE.collect;
  var scale = SETTINGS.reducedFx ? 0.35 : 1;
  var dur = Math.round(p[0] * (SETTINGS.reducedFx ? 0.6 : 1));
  try {
    if (pad.vibrationActuator && pad.vibrationActuator.playEffect) {
      var pr = pad.vibrationActuator.playEffect("dual-rumble", {
        duration: dur, startDelay: 0,
        strongMagnitude: Math.min(1, p[1] * scale),
        weakMagnitude: Math.min(1, p[2] * scale) });
      if (pr && pr.catch) pr.catch(function () {});
    } else if (pad.hapticActuators && pad.hapticActuators[0] &&
               pad.hapticActuators[0].pulse) {
      pad.hapticActuators[0].pulse(Math.min(1, p[1] * scale), dur);
    } else return false;
  } catch (e) { return false; }
  PAD.lastRumble = now;
  return true;
}

/* ---------- prompts: último dispositivo usado manda ---------- */
function padChip(letter) {
  return "<span class='xb xb-" + letter.toLowerCase() + "'>" + letter + "</span>";
}
function padPill(t) { return "<span class='xb-pill'>" + t + "</span>"; }
function padActiveOverlay() {
  var best = null;
  for (var i = 0; i < PAD.overlays.length; i++) {
    var o = PAD.overlays[i];
    if (!o.el.classList.contains("hidden") && (!best || o.z >= best.z)) best = o;
  }
  return best;
}
function padRefreshPrompts(force) {
  if (!PAD.active) return;
  var ov = padActiveOverlay();
  var talk = !ui.btnTalk.classList.contains("hidden");
  var key = (PAD.mapView ? "mapview" : ov ? ov.id
    : G.state === "dialogue" ? "dialogue"
    : G.state === "playing" ? "playing" + (talk ? "+talk" : "") : G.state);
  if (!force && key === PAD.promptKey) return;
  PAD.promptKey = key;
  var pp = function (s) { return "<span class='pp'>" + s + "</span>"; };
  var html;
  if (PAD.mapView) {
    html = pp(padPill("⧉") + "/" + padChip("B") + " voltar à luta") +
      pp(padChip("A") + " no botão do topo: menu (run salva)");
  } else if (key === "dialogue") {
    html = pp(padChip("A") + " continuar a conversa");
  } else if (key.indexOf("playing") === 0) {
    html = pp(padChip("X") + "/" + padPill("RT") + " atacar") +
      pp(padChip("A") + "/" + padPill("LT") + " esquiva") +
      pp(padChip("Y") + "/" + padPill("RB") + " habilidade") +
      pp(padChip("B") + (talk ? " <b>falar</b>" : " falar")) +
      pp(padPill("L3") + " item · " + padPill("R3") + " troca") +
      pp(padPill("☰") + " pausa") +
      (G.run ? pp(padPill("⧉") + " mapa") : "");
  } else if (ov && ov.id === "mapScreen") {
    html = pp("D-pad/analógico escolhe o nó") + pp(padChip("A") + " entrar") +
      pp(padChip("B") + " menu (run salva)");
  } else if (ov && ov.id === "relicScreen") {
    html = pp(padChip("A") + " escolher") + pp(padChip("B") + " pular pelas moedas") +
      pp(padPill("LB") + "/" + padPill("RB") + " página");
  } else if (ov && ov.id === "merchantScreen") {
    html = pp(padChip("A") + " comprar/confirmar") + pp(padChip("B") + " sair da banca");
  } else if (ov && ov.id === "pauseScreen") {
    html = pp(padChip("A") + " confirmar") +
      pp(padChip("B") + "/" + padPill("☰") + " continuar a luta");
  } else {
    html = pp(padChip("A") + " confirmar") + pp(padChip("B") + " voltar") +
      pp(padPill("LB") + "/" + padPill("RB") + " página/ajustar");
  }
  $("padPrompts").innerHTML = html;
}
function padSetActive(on) {
  if (PAD.active === on) { if (on) padRefreshPrompts(false); return; }
  PAD.active = on;
  document.body.classList.toggle("pad-active", on);
  $("dlgHint").textContent = on ? "A PARA CONTINUAR ▸" : "TOQUE PARA CONTINUAR ▸";
  if (!on && PAD.focusEl) PAD.focusEl.classList.remove("pad-focus");
  if (on) {
    AudioSys.init();
    PAD.promptKey = "";
    padRefreshPrompts(true);
    padEnsureFocus();
  }
  if (typeof updateHUD === "function" && G) updateHUD();
}
/* tocar/teclar devolve prompts e controles de toque na hora */
window.addEventListener("pointerdown", function () { if (PAD.active) padSetActive(false); },
  { passive: true });
window.addEventListener("keydown", function () { if (PAD.active) padSetActive(false); });

/* ---------- conexão / desconexão ---------- */
function padOnConnect(pad, announce) {
  var isNew = !PAD.connected || PAD.index !== pad.index || PAD.id !== pad.id;
  PAD.connected = true; PAD.index = pad.index; PAD.id = pad.id || "";
  PAD.name = padPrettyName(pad.id); PAD.mapping = pad.mapping || "";
  padSyncSettingsUI();
  if (isNew && announce) {
    padToast("🎮 <b>Controle conectado:</b> " + padEscape(PAD.name));
    padSetActive(true);
    padRumble("connect");
  }
}
function padOnDisconnect() {
  if (!PAD.connected) return;
  PAD.connected = false;
  PAD.moveX = 0; PAD.moveY = 0; PAD.aimActive = false; PAD.attackHeld = false;
  for (var i = 0; i < 20; i++) { PAD.btn[i] = false; PAD.prev[i] = false; }
  padToast("🎮 <b>Controle desconectado.</b>" +
    (G.state === "playing" ? " Jogo pausado — reconecte e aperte um botão, ou siga no toque/teclado." : ""));
  padSetActive(false);
  padSyncSettingsUI();
  if (G.state === "playing") togglePause(); /* nunca apanhar sem controle na mão */
}
window.addEventListener("gamepadconnected", function (ev) { padOnConnect(ev.gamepad, true); });
window.addEventListener("gamepaddisconnected", function (ev) {
  if (ev.gamepad && ev.gamepad.index === PAD.index) padOnDisconnect();
});

/* ---------- mapa-consulta (⧉ durante a run) ---------- */
function padOpenMapView() {
  /* exploração: View abre o mapa de exploração, não o de nós */
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreOpenMap === "function") {
    if (G.state === "playing") { exploreOpenMap(); return true; }
    return false;
  }
  if (!G.run || G.state !== "playing" || PAD.mapView) return false;
  PAD.mapView = true;
  G.state = "paused"; /* congela a luta como a pausa; nós ficam só para consulta */
  setControls(false);
  renderMap("Mapa da run (consulta) — a luta está pausada. ⧉ ou B volta para a luta.");
  ui.map.querySelectorAll(".map-node").forEach(function (b) { b.disabled = true; });
  ui.map.classList.remove("hidden");
  PAD.promptKey = ""; padRefreshPrompts(true);
  padEnsureFocus();
  return true;
}
function padCloseMapView(resume) {
  if (!PAD.mapView) return;
  PAD.mapView = false;
  ui.map.classList.add("hidden");
  if (resume && G.state === "paused") { G.state = "playing"; setControls(true); }
  PAD.promptKey = ""; padRefreshPrompts(true);
}

/* ---------- navegação de menus (foco espacial, sem prender) ---------- */
function padFocusables(container) {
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
function padSetFocus(el) {
  if (!el) return;
  if (PAD.focusEl && PAD.focusEl !== el) PAD.focusEl.classList.remove("pad-focus");
  PAD.focusEl = el;
  el.classList.add("pad-focus");
  try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
  try { el.scrollIntoView({ block: "nearest", inline: "nearest" }); } catch (e3) {}
}
var PAD_PREFERRED = {
  startScreen: ["#continueBtn:not(:disabled)", "#newJourneyBtn"],
  journeyScreen: ["#campaignBtn", "#playBtn", "#journeyBackBtn"],
  guideScreen: [".guide-tab[aria-selected='true']", "#guideBackBtn"],
  creditsScreen: ["#creditsBackBtn"],
  campaignScreen: [".camp-card.next:not(:disabled)", ".camp-card:not(:disabled)", "#campaignBackBtn"],
  buildScreen: [".char-card.sel", "#buildStartBtn", "#buildBackBtn"],
  merchantScreen: ["#merchantGrid button:not(:disabled)", "#merchantLeaveBtn"],
  relicScreen: ["#relicGrid .relic-card", "#relicSkipBtn"],
  mapScreen: [".map-node.sel", ".map-node.avail", "#mapBackBtn"],
  choiceScreen: ["#choiceGrid button:not(:disabled)", "#choiceContinueBtn:not(.hidden)"],
  resultScreen: ["#resultContinueBtn"],
  pauseScreen: ["#resumeBtn"],
  endScreen: ["#againBtn", "#endMenuBtn"],
  metaScreen: ["#unlockGrid button:not(:disabled)", "#metaBackBtn"],
  achScreen: ["#achBackBtn"],
  settingsScreen: ["#setMuteBtn", "#settingsBackBtn"],
  confirmScreen: ["#confirmContinueBtn", "#confirmBackBtn"]
};
function padPreferred(container, list) {
  var sels = PAD_PREFERRED[container.id] || [];
  for (var i = 0; i < sels.length; i++) {
    var el = container.querySelector(sels[i]);
    if (el && list.indexOf(el) >= 0) return el;
  }
  return list[0] || null;
}
function padEnsureFocus() {
  if (!PAD.active || G.state === "dialogue") return;
  var ov = padActiveOverlay();
  if (!ov) return;
  var list = padFocusables(ov.el);
  if (!list.length) return;
  if (document.activeElement && list.indexOf(document.activeElement) >= 0 &&
      document.activeElement !== PAD.focusEl) { padSetFocus(document.activeElement); return; }
  if (PAD.focusEl && list.indexOf(PAD.focusEl) >= 0) { padSetFocus(PAD.focusEl); return; }
  /* tela nova: foco nasce no item principal dela (não no "voltar" que o
     clique/toque deixou focado) */
  padSetFocus(padPreferred(ov.el, list));
}
/* depois de confirmar: tela nova foca o item principal; mesma tela
   re-renderizada (build, banca, configurações) mantém a posição do foco */
function padRefocusAfterConfirm(prevOvId, prevIndex) {
  if (!PAD.active) return;
  var ov = padActiveOverlay();
  if (!ov) { if (PAD.focusEl) PAD.focusEl.classList.remove("pad-focus"); PAD.focusEl = null; return; }
  var list = padFocusables(ov.el);
  if (!list.length) return;
  if (ov.id === prevOvId && prevIndex >= 0) {
    if (PAD.focusEl && list.indexOf(PAD.focusEl) >= 0) { padSetFocus(PAD.focusEl); return; }
    padSetFocus(list[Math.min(prevIndex, list.length - 1)]);
    return;
  }
  padSetFocus(padPreferred(ov.el, list));
}
function padAdjustFocused(el, delta) {
  if (!el) return false;
  if (el.tagName === "SELECT") {
    var opts = el.options, i = el.selectedIndex, guard = 0;
    do { i = (i + delta + opts.length) % opts.length; guard++; }
    while (opts[i] && opts[i].disabled && guard <= opts.length);
    if (opts[i] && !opts[i].disabled && i !== el.selectedIndex) {
      el.selectedIndex = i;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return true;
  }
  if (el.tagName === "INPUT" && el.type === "range") {
    var step = parseFloat(el.step) || 1;
    var min = parseFloat(el.min), max = parseFloat(el.max);
    var v = parseFloat(el.value) + delta * step;
    if (!isNaN(min)) v = Math.max(min, v);
    if (!isNaN(max)) v = Math.min(max, v);
    if (v !== parseFloat(el.value)) {
      el.value = v;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return true;
  }
  return false;
}
function padNav(dir) {
  var ov = padActiveOverlay();
  if (!ov) return;
  /* mapa de nós: navega entre os nós disponíveis (mesma seleção do teclado) */
  if (ov.id === "mapScreen" && !PAD.mapView && G.run) {
    var avail = G.run.available.map(nodeById).filter(Boolean);
    if (avail.length) {
      var step = (dir === "right" || dir === "down") ? 1 : -1;
      mapSelIdx = (mapSelIdx + step + avail.length) % avail.length;
      renderMap();
      PAD.promptKey = ""; padRefreshPrompts(true);
      var sel = ov.el.querySelector(".map-node.sel") || ov.el.querySelector(".map-node.avail");
      if (sel) padSetFocus(sel);
      return;
    }
  }
  var list = padFocusables(ov.el);
  if (!list.length) return;
  var cur = (document.activeElement && list.indexOf(document.activeElement) >= 0)
      ? document.activeElement
    : (PAD.focusEl && list.indexOf(PAD.focusEl) >= 0) ? PAD.focusEl : null;
  if (!cur) { padSetFocus(padPreferred(ov.el, list)); return; }
  if ((dir === "left" || dir === "right") && padAdjustFocused(cur, dir === "right" ? 1 : -1))
    return;
  var cr = cur.getBoundingClientRect();
  var cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
  var best = null, bestScore = Infinity, wrap = null, wrapScore = Infinity;
  for (var i = 0; i < list.length; i++) {
    var el = list[i];
    if (el === cur) continue;
    var r = el.getBoundingClientRect();
    var dx = (r.left + r.width / 2) - cx, dy = (r.top + r.height / 2) - cy;
    var primary = dir === "right" ? dx : dir === "left" ? -dx
      : dir === "down" ? dy : -dy;
    var perp = (dir === "left" || dir === "right") ? Math.abs(dy) : Math.abs(dx);
    if (primary > 6) {
      var score = primary + perp * 2.6;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    /* volta pelo outro lado: foco nunca fica preso numa ponta */
    var wScore = -primary + perp * 2.6;
    if (primary < -6 && wScore < wrapScore) { wrapScore = wScore; wrap = el; }
  }
  padSetFocus(best || wrap || cur);
}
function padPage(delta) {
  var ov = padActiveOverlay();
  if (!ov) return;
  if (ov.id === "buildScreen") {
    /* LB/RB pula entre personagem → arma → habilidade → abrir o mapa */
    var groups = ["#charGrid button:not(:disabled)", "#weaponGrid button:not(:disabled)",
      "#abilityGrid button:not(:disabled)", "#buildStartBtn"];
    var cur = PAD.focusEl, gi = 0;
    for (var i = 0; i < groups.length; i++) {
      var els = ov.el.querySelectorAll(groups[i]);
      for (var j = 0; j < els.length; j++) if (els[j] === cur) gi = i;
    }
    var next = (gi + delta + groups.length) % groups.length;
    var target = ov.el.querySelector(groups[next]);
    if (target) padSetFocus(target);
    return;
  }
  if (ov.id === "mapScreen" && !PAD.mapView) { padNav(delta > 0 ? "right" : "left"); return; }
  if (ov.id === "guideScreen" && typeof guideStepTab === "function") {
    guideStepTab(delta);
    var tab = ov.el.querySelector(".guide-tab[aria-selected='true']");
    if (tab) padSetFocus(tab);
    return;
  }
  var curEl = PAD.focusEl;
  if (curEl && (curEl.tagName === "SELECT" ||
      (curEl.tagName === "INPUT" && curEl.type === "range"))) {
    padAdjustFocused(curEl, delta);
    return;
  }
  var panel = ov.el.querySelector(".panel") || ov.el;
  panel.scrollTop += delta * Math.max(160, panel.clientHeight * 0.7);
  /* foco acompanha a página: primeiro item visível depois da rolagem */
  var list = padFocusables(ov.el);
  var pr = panel.getBoundingClientRect();
  for (var k = 0; k < list.length; k++) {
    var r = list[k].getBoundingClientRect();
    if (r.bottom > pr.top + 8 && r.top < pr.bottom - 8) { padSetFocus(list[k]); return; }
  }
  if (list.length) padSetFocus(delta > 0 ? list[list.length - 1] : list[0]);
}
function padConfirm() {
  var ov = padActiveOverlay();
  if (!ov) return;
  var list = padFocusables(ov.el);
  var cur = (document.activeElement && list.indexOf(document.activeElement) >= 0)
      ? document.activeElement
    : (PAD.focusEl && list.indexOf(PAD.focusEl) >= 0) ? PAD.focusEl : null;
  if (!cur) { padSetFocus(padPreferred(ov.el, list)); return; }
  var idx = list.indexOf(cur);
  if (cur.tagName === "SELECT") { padAdjustFocused(cur, 1); return; }
  if (cur.tagName === "INPUT" && cur.type === "range") return; /* ←/→ ou LB/RB ajusta */
  if (cur.tagName === "TEXTAREA" || cur.tagName === "INPUT") { padSetFocus(cur); return; }
  AudioSys.init();
  cur.click();
  padRefocusAfterConfirm(ov.id, idx);
  PAD.promptKey = ""; padRefreshPrompts(true);
}
function padBack() {
  var ov = padActiveOverlay();
  if (!ov) return;
  var id = ov.id;
  if (id === "confirmScreen") {
    $("confirmScreen").classList.add("hidden");
  } else if (id === "guideScreen" || id === "creditsScreen" || id === "journeyScreen") {
    if (typeof closeDarkScreen === "function") closeDarkScreen(id);
    else { $(id).classList.add("hidden"); refreshStartScreen(); }
  } else if (id === "metaScreen" || id === "achScreen" || id === "settingsScreen" ||
      id === "campaignScreen") {
    closeMetaScreen(id);
  } else if (id === "buildScreen" || id === "mapScreen" || id === "endScreen") {
    goToMenu();
  } else if (id === "exploreMapScreen") {
    if (typeof exploreCloseMap === "function") exploreCloseMap();
  } else if (id === "pauseScreen") {
    togglePause();
  } else if (id === "merchantScreen") {
    $("merchantLeaveBtn").click();
  } else if (id === "relicScreen") {
    $("relicSkipBtn").click();
  } else if (id === "choiceScreen") {
    var cont = $("choiceContinueBtn");
    if (!cont.classList.contains("hidden")) cont.click();
    else return; /* escolha obrigatória: B não pula decisão */
  } else if (id === "resultScreen") {
    $("resultContinueBtn").click();
  } else return; /* tela inicial: nada para voltar */
  PAD.promptKey = ""; padRefreshPrompts(true);
  padRefocusAfterConfirm(id, -1);
}

/* ---------- configurações do controle ---------- */
function padSyncSettingsUI() {
  var status = $("padStatus");
  if (!status) return;
  var cfg = padCfg();
  status.innerHTML = PAD.connected
    ? "🎮 <b>Conectado:</b> " + padEscape(PAD.name) +
      (PAD.mapping === "standard" ? " · mapeamento padrão (standard)"
        : " · mapeamento alternativo aceito (mesmos botões)") +
      "<br>Aperte os botões no teste abaixo para conferir."
    : "Nenhum controle detectado ainda. Pareie no Bluetooth, abra o jogo e " +
      "<b>aperte qualquer botão</b> do controle — ele aparece aqui na hora.";
  $("padDeadzone").value = Math.round(cfg.deadzone * 100);
  $("padDeadzoneOut").textContent = Math.round(cfg.deadzone * 100) + "%";
  $("padVibrateBtn").textContent = cfg.vibrate ? "Ligada" : "Desligada";
  $("padInvertBtn").textContent = cfg.invertY ? "Invertida" : "Normal";
}
$("padDeadzone").addEventListener("input", function () {
  SAVE.settings.padDeadzone = this.value / 100;
  $("padDeadzoneOut").textContent = this.value + "%";
  persistSave();
});
$("padVibrateBtn").addEventListener("click", function () {
  SAVE.settings.padVibrate = !padCfg().vibrate;
  persistSave(); padSyncSettingsUI();
  if (SAVE.settings.padVibrate) padRumble("test");
});
$("padInvertBtn").addEventListener("click", function () {
  SAVE.settings.padInvertY = !padCfg().invertY;
  persistSave(); padSyncSettingsUI();
});
$("padTestRumbleBtn").addEventListener("click", function () {
  if (!PAD.connected) {
    $("settingsStatus").textContent =
      "Nenhum controle conectado ainda — pareie no Bluetooth e aperte um botão dele.";
    return;
  }
  if (!padCfg().vibrate) {
    $("settingsStatus").textContent = "A vibração está desligada aqui nas configurações.";
    return;
  }
  $("settingsStatus").textContent = padRumble("test")
    ? "Vibrando… se não sentiu nada, confira a bateria e o pareamento."
    : "Este controle/navegador não expôs vibração (dual-rumble). O resto funciona igual.";
});
function padUpdateTestUI() {
  var ov = $("settingsScreen");
  if (!ov || ov.classList.contains("hidden")) return;
  var key = "";
  for (var i = 0; i < 16; i++) key += PAD.btn[i] ? "1" : "0";
  key += "|" + PAD.rawLX.toFixed(2) + "," + PAD.rawLY.toFixed(2) + "," +
    PAD.rawRX.toFixed(2) + "," + PAD.rawRY.toFixed(2) + "|" +
    PAD.moveX.toFixed(2) + "," + PAD.moveY.toFixed(2);
  if (key === PAD.testKey) return;
  PAD.testKey = key;
  var chips = ov.querySelectorAll("[data-padbtn]");
  for (var c = 0; c < chips.length; c++)
    chips[c].classList.toggle("on", !!PAD.btn[+chips[c].getAttribute("data-padbtn")]);
  $("padTestAxes").textContent = PAD.connected
    ? "esquerdo " + PAD.rawLX.toFixed(2) + ", " + PAD.rawLY.toFixed(2) +
      " → movimento " + PAD.moveX.toFixed(2) + ", " + PAD.moveY.toFixed(2) +
      " · direito (mira) " + PAD.rawRX.toFixed(2) + ", " + PAD.rawRY.toFixed(2) +
      (PAD.aimActive ? " · mirando" : "")
    : "analógicos: — (conecte e aperte um botão)";
}

/* ---------- leitura por quadro (chamada do laço principal) ---------- */
function padPick() {
  if (!navigator.getGamepads) return null;
  var pads = navigator.getGamepads();
  if (!pads) return null;
  var first = null;
  for (var i = 0; i < pads.length; i++) {
    var p = pads[i];
    if (!p || !p.connected) continue;
    if (PAD.connected && p.index === PAD.index && p.id === PAD.id) return p;
    if (p.mapping === "standard") return p;
    if (!first && p.buttons && p.buttons.length >= 10 && p.axes && p.axes.length >= 2)
      first = p;
  }
  return first;
}
function padPoll(dt) {
  var pad = padPick();
  if (!pad) {
    if (PAD.connected) padOnDisconnect();
    return;
  }
  if (!PAD.connected || PAD.index !== pad.index || PAD.id !== pad.id)
    padOnConnect(pad, true);
  var cfg = padCfg();
  var axes = pad.axes || [], buttons = pad.buttons || [];
  var fallback6 = pad.mapping !== "standard" && /xbox|045e/i.test(pad.id || "") &&
    axes.length >= 6;
  PAD.rawLX = axes[0] || 0; PAD.rawLY = axes[1] || 0;
  PAD.rawRX = (fallback6 ? axes[3] : axes[2]) || 0;
  PAD.rawRY = (fallback6 ? axes[4] : axes[3]) || 0;
  for (var i = 0; i < 20; i++) {
    var b = buttons[i];
    PAD.btnVal[i] = b ? (b.value || 0) : 0;
    PAD.btn[i] = !!(b && (b.pressed || b.value > 0.35));
  }
  if (fallback6) {
    var lt = axes[2] || 0, rt = axes[5] || 0;
    lt = lt < 0 ? (lt + 1) / 2 : lt;
    rt = rt < 0 ? (rt + 1) / 2 : rt;
    if (lt > 0.35) PAD.btn[PAD_BTN.LT] = true;
    if (rt > 0.35) PAD.btn[PAD_BTN.RT] = true;
  }
  /* mover: analógico de verdade; D-pad digital manda quando apertado */
  padShape(PAD.rawLX, PAD.rawLY, cfg.deadzone);
  PAD.moveX = PAD._sx; PAD.moveY = PAD._sy;
  var ddx = (PAD.btn[PAD_BTN.DRIGHT] ? 1 : 0) - (PAD.btn[PAD_BTN.DLEFT] ? 1 : 0);
  var ddy = (PAD.btn[PAD_BTN.DDOWN] ? 1 : 0) - (PAD.btn[PAD_BTN.DUP] ? 1 : 0);
  if (ddx || ddy) {
    var dl = Math.hypot(ddx, ddy);
    PAD.moveX = ddx / dl; PAD.moveY = ddy / dl;
  }
  /* mirar: analógico direito (inverter Y é opção salva) */
  padShape(PAD.rawRX, cfg.invertY ? -PAD.rawRY : PAD.rawRY, cfg.deadzone);
  PAD.aimX = PAD._sx; PAD.aimY = PAD._sy;
  PAD.aimActive = PAD._smag > 0.08;
  if (PAD.aimActive) PAD.aimAng = Math.atan2(PAD.aimY, PAD.aimX);
  PAD.attackHeld = !!(PAD.btn[PAD_BTN.X] || PAD.btn[PAD_BTN.RT]);

  var anyBtn = false;
  for (var k = 0; k < 17; k++) if (PAD.btn[k]) { anyBtn = true; break; }
  var stickPushed = Math.hypot(PAD.rawLX, PAD.rawLY) > 0.4 ||
    Math.hypot(PAD.rawRX, PAD.rawRY) > 0.4;
  if ((anyBtn || stickPushed) && !PAD.active) padSetActive(true);

  var ov = padActiveOverlay();
  /* tela trocou (pausa abriu, mapa abriu…): foco visível nasce nela;
     re-render que apagou o elemento focado também refoca. Só nesses
     momentos consulta o DOM — nada por quadro no caminho quente. */
  var ovId = ov ? ov.id : "";
  if (ovId !== PAD.lastOvId) {
    PAD.lastOvId = ovId;
    if (ov && PAD.active) padEnsureFocus();
  } else if (ov && PAD.active && PAD.focusEl && !document.contains(PAD.focusEl)) {
    padEnsureFocus();
  }
  if (PAD.mapView) {
    if (padPressed(PAD_BTN.B) || padPressed(PAD_BTN.VIEW)) padCloseMapView(true);
    else if (padPressed(PAD_BTN.MENU)) { padCloseMapView(true); togglePause(); }
    else if (padPressed(PAD_BTN.A)) padConfirm();
  } else if (G.state === "dialogue") {
    if (padPressed(PAD_BTN.A) || padPressed(PAD_BTN.B) || padPressed(PAD_BTN.LB))
      advanceDialogue();
  } else if (ov) {
    /* menus: foco espacial com repetição (D-pad ou analógico esquerdo) */
    var dir = "";
    if (PAD.btn[PAD_BTN.DLEFT]) dir = "left";
    else if (PAD.btn[PAD_BTN.DRIGHT]) dir = "right";
    else if (PAD.btn[PAD_BTN.DUP]) dir = "up";
    else if (PAD.btn[PAD_BTN.DDOWN]) dir = "down";
    else if (Math.abs(PAD.rawLX) > 0.55 || Math.abs(PAD.rawLY) > 0.55)
      dir = Math.abs(PAD.rawLX) >= Math.abs(PAD.rawLY)
        ? (PAD.rawLX > 0 ? "right" : "left") : (PAD.rawLY > 0 ? "down" : "up");
    if (dir !== PAD.navDir) { PAD.navDir = dir; PAD.navT = 0; if (dir) padNav(dir); }
    else if (dir) {
      PAD.navT += dt;
      if (PAD.navT > 0.42) { PAD.navT = 0.29; padNav(dir); }
    }
    if (padPressed(PAD_BTN.A)) padConfirm();
    else if (padPressed(PAD_BTN.B)) padBack();
    else if (padPressed(PAD_BTN.VIEW) && ov.id === "exploreMapScreen" &&
        typeof exploreCloseMap === "function") exploreCloseMap();
    else if (padPressed(PAD_BTN.LB) || padPressed(PAD_BTN.LT)) padPage(-1);
    else if (padPressed(PAD_BTN.RB) || padPressed(PAD_BTN.RT)) padPage(1);
    else if (padPressed(PAD_BTN.MENU) && G.state === "paused") togglePause();
  } else if (G.state === "playing") {
    PAD.navDir = "";
    if (padPressed(PAD_BTN.X) || padPressed(PAD_BTN.RT)) tryAttack();
    if (padPressed(PAD_BTN.A) || padPressed(PAD_BTN.LT)) tryDodge();
    if (padPressed(PAD_BTN.Y) || padPressed(PAD_BTN.RB)) tryAbility();
    if (padPressed(PAD_BTN.B) || padPressed(PAD_BTN.LB)) tryTalk();
    if (padPressed(PAD_BTN.L3)) useItem();
    if (padPressed(PAD_BTN.R3)) cycleItem();
    if (padPressed(PAD_BTN.MENU)) togglePause();
    else if (padPressed(PAD_BTN.VIEW)) padOpenMapView();
  } else {
    PAD.navDir = "";
    if (padPressed(PAD_BTN.MENU)) togglePause();
  }
  for (var j = 0; j < 20; j++) PAD.prev[j] = PAD.btn[j];
  padRefreshPrompts(false);
  padUpdateTestUI();
}
padSyncSettingsUI();
