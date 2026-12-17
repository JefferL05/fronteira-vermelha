/* ---------------- Relatório da partida (playtest) ----------------
   Resumo exportável ao fim da run: build, rota, números reais da partida.
   Sem servidor: copia para a área de transferência do aparelho. */
function buildPlaytestReport() {
  var lines = [];
  var won = G.endWon === true;
  lines.push("FRONTEIRA VERMELHA — relatório da partida");
  lines.push("Resultado: " + (won ? "VITÓRIA" : G.endWon === false ? "DERROTA" : "partida em andamento") +
    " · capítulo " + G.chapter + " · tempo " + fmtTime(G.time) + " · pontuação " + computeScore(won));
  if (G.run) lines.push("Modo: " + (G.run.mode === "daily"
    ? "Desafio do dia (" + G.run.modifiers.map(function (m) { return m.name; }).join(" + ") + ")"
    : "Run normal") + " · semente " + G.run.seed);
  lines.push("Personagem: " + charDef(G.build.character).name +
    " · Arma: " + WEAPONS[G.build.weapon].name + " · Habilidade: " + ABILITIES[G.build.ability].name);
  if (G.tempDirector && (G.tempDirector.spawned || G.tempDirector.picked))
    lines.push("Armas temporárias: " + G.tempDirector.spawned +
      " surgiram · " + G.tempDirector.picked + " pegas · " +
      G.tempDirector.kills + " abates com elas");
  lines.push("Poeira de Estrada nesta run: +" + (G.dustRun || 0) +
    (typeof SAVE !== "undefined" && SAVE ? " · saldo " + SAVE.meta.dust : ""));
  lines.push("Relíquias (" + G.build.relics.length + "): " +
    (G.build.relics.length ? G.build.relics.map(function (id) { return RELIC_BY_ID[id].name; }).join(", ") : "nenhuma"));
  if (G.build.fusions.length)
    lines.push("Fusões: " + G.build.fusions.map(function (id) { return FUSION_BY_ID[id].name; }).join(", "));
  if (G.build.evos.length)
    lines.push("Evoluções: " + G.build.evos.map(function (id) {
      var n = id; WEAPON_EVOS.forEach(function (e) { if (e.id === id) n = e.name; }); return n;
    }).join(", "));
  var counts = familyCounts(), famTxt = [];
  for (var fam in FAMILIES) if (counts[fam]) famTxt.push(FAMILIES[fam].name + " " + counts[fam] + "/4");
  if (famTxt.length) lines.push("Famílias: " + famTxt.join(" · "));
  if (G.reportNodes.length)
    lines.push("Rota (" + G.reportNodes.length + " nós): " + G.reportNodes.map(function (n) {
      return "Cap." + n.chapter + " " + n.title;
    }).join(" → "));
  if (G.run) lines.push("Nós vencidos: " + G.run.completed.length +
    " · objetivos opcionais: " + G.run.optionalDone + "/" + G.run.optionalTotal);
  lines.push("Derrotados: " + G.kills + " · elites: " + G.eliteKills +
    " · abates no vento: " + G.tornadoKills);
  lines.push("Dano sofrido: " + Math.round(G.damageTakenTotal) +
    " · vida final: " + Math.max(0, Math.ceil(G.player.hp)) + "/" + G.player.maxHp);
  if (G.eventDirector)
    lines.push("Eventos dinâmicos: " + G.eventDirector.completed + " vencidos · " +
      G.eventDirector.failed + " perdidos · " + G.eventDirector.cancelled + " encerrados pela missão");
  lines.push("Moedas: ganhas " + G.build.coinsEarned + " · gastas " + G.build.coinsSpent +
    " · sobraram " + G.coins);
  return lines.join("\n");
}
function copyPlaytestReport() {
  var text = buildPlaytestReport();
  var status = $("copyReportStatus");
  function done(ok) {
    status.textContent = ok ? "Relatório copiado! Cole onde quiser (chat, bloco de notas...)."
      : "Não consegui copiar automaticamente neste aparelho.";
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(); });
  } else fallbackCopy();
  function fallbackCopy() {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      done(!!ok);
    } catch (e) { done(false); }
  }
  return text;
}

/* ---------------- Laço principal e botões ----------------
   PERF mede o custo real por quadro (update+draw) para a auditoria da
   Fase 0 e para o painel de teste; não afeta o gameplay. */
var PERF = { fps: 0, frameMs: 0, workMs: 0, workMax: 0, frames: 0, longFrames: 0 };
var lastTs = 0, debugPanelT = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  var rawDt = (ts - lastTs) / 1000;
  var dt = Math.min(0.033, rawDt);
  lastTs = ts;
  if (rawDt > 0 && rawDt < 1) {
    PERF.frames++;
    PERF.fps += (1 / rawDt - PERF.fps) * 0.06;
    PERF.frameMs += (rawDt * 1000 - PERF.frameMs) * 0.06;
    if (rawDt > 0.034) PERF.longFrames++;
  }
  if (G) {
    if (AudioSys.ctx) { /* trilha segue o jogo: menu/capítulo/chefe */
      var mood = (G.boss && !G.boss.dead && G.state === "playing") ? "boss"
        : (G.state === "playing" || G.state === "dialogue" || G.state === "paused")
          ? (G.chapter === 2 ? "cap2" : "cap1") : "menu";
      AudioSys.setMood(mood);
      var duck = G.state === "paused" ? 0.45 : 1;
      if (duck !== AudioSys.duck) { AudioSys.duck = duck; AudioSys.applyVolumes(0.4); }
    }
    var t0 = performance.now();
    if (typeof padPoll === "function") padPoll(dt); /* controle: 1 leitura/quadro */
    if (typeof menuBgFrame === "function") menuBgFrame(dt);
    /* falha num quadro não pode matar a sessão (tela preta/HUD vivo):
       update e draw isolados; erro de desenho recupera o render */
    try { update(dt); } catch (e) { RENDER_ERR.lastReason = "update:" + e.message; }
    try {
      draw();
      if (++RENDER_ERR.goodFrames > 600) RENDER_ERR.count = 0;
    } catch (e) { recoverRender("draw:" + e.message); }
    /* vigia de canvas em branco (contexto perdido sem aviso, ctx preso
       fora da tela): chão/fundo sempre cobrem a tela com alpha total;
       3 pontos transparentes = render quebrado -> recupera. Leitura de
       1px a cada ~3s, só com a aba visível. */
    if ((PERF.frames % 180) === 0 && !document.hidden &&
        canvas.width > 4 && canvas.height > 4) {
      try {
        var pts = [[canvas.width >> 1, canvas.height >> 1],
                   [8, 8], [canvas.width - 9, canvas.height - 9]];
        var blank = true;
        for (var pi = 0; pi < pts.length; pi++)
          if (mainCtx.getImageData(pts[pi][0], pts[pi][1], 1, 1).data[3] > 0)
            blank = false;
        if (blank) recoverRender("canvas-em-branco");
      } catch (e) { recoverRender("vigia:" + e.message); }
    }
    var work = performance.now() - t0;
    PERF.workMs += (work - PERF.workMs) * 0.06;
    if (work > PERF.workMax) PERF.workMax = work;
  }
  if (debugOn && ts - debugPanelT > 250) { debugPanelT = ts; updateDebugPanel(); }
  /* qualidade adaptativa com histerese (ver QUALITY): aparelho lento
     perde partícula/sombra/reflexo/DPR em degraus, nunca gameplay */
  updateAdaptiveQuality();
}
resetGame();
requestAnimationFrame(frame);
/* Fase 6: áudio só nasce na primeira interação; botões de menu clicam */
["pointerdown", "keydown"].forEach(function (t) {
  window.addEventListener(t, function () { AudioSys.init(); AudioSys.setMood("menu"); },
    { once: true, passive: true });
});
hydrateStaticIcons();
document.addEventListener("click", function (ev) {
  var b = ev.target.closest ? ev.target.closest("button") : null;
  if (!b || b.disabled || b.classList.contains("tbtn") || b.id === "dialogue" ||
      b.id === "muteBtn" || b.id === "setMuteBtn") return;
  AudioSys.init();
  if (/voltar|sair|fechar/i.test(b.textContent)) AudioSys.uiBack();
  else if (b.classList.contains("big-btn") || b.classList.contains("menu-item") ||
           b.classList.contains("journey-opt") || b.classList.contains("relic-card") ||
           b.classList.contains("choice-card") || b.classList.contains("map-node"))
    AudioSys.uiConfirm();
  else AudioSys.uiClick();
});
/* hover só com mouse fino, com teto de frequência (não vira metralhadora) */
var uiHoverLast = 0, uiHoverEl = null;
document.addEventListener("pointerover", function (ev) {
  if (ev.pointerType !== "mouse" || !AudioSys.ctx) return;
  var b = ev.target.closest ? ev.target.closest("button") : null;
  if (!b || b.disabled || b === uiHoverEl || b.classList.contains("tbtn")) return;
  uiHoverEl = b;
  var now = performance.now();
  if (now - uiHoverLast < 110) return;
  uiHoverLast = now;
  AudioSys.uiHover();
}, { passive: true });

$("playBtn").addEventListener("click", function () { requestNewRun("normal"); });
$("campaignBtn").addEventListener("click", function () {
  screenReturn.campaign = "journey";
  openCampaignScreen();
});
$("campaignBackBtn").addEventListener("click", function () {
  closeMetaScreen("campaignScreen");
});
$("setTouchSizeSel").addEventListener("change", function () {
  SAVE.settings.touchSize = this.value;
  persistSave(); applySettingsFromSave();
});
$("setHudSel").addEventListener("change", function () {
  SAVE.settings.hudMode = this.value;
  persistSave(); applySettingsFromSave();
  if (typeof hudShowInfo === "function") hudShowInfo(3000);
});
$("joySens").addEventListener("input", function () {
  SAVE.settings.joySens = this.value / 100;
  $("joySensOut").textContent = this.value + "%";
  persistSave(); applySettingsFromSave();
});
$("dailyBtn").addEventListener("click", function () { requestNewRun("daily"); });
refreshDailyInfo();
refreshStartScreen();
$("buildStartBtn").addEventListener("click", confirmBuild);
$("buildBackBtn").addEventListener("click", goToMenu);
$("mapBackBtn").addEventListener("click", goToMenu);
$("pauseMenuBtn").addEventListener("click", goToMenu);
$("endMenuBtn").addEventListener("click", goToMenu);
$("againBtn").addEventListener("click", function () { requestNewRun(pendingMode); });
$("copyReportBtn").addEventListener("click", function () { AudioSys.init(); copyPlaytestReport(); });
$("restartBtn").addEventListener("click", function () {
  if (typeof exploreActive !== "undefined" && exploreActive && EXPLORE)
    requestNewRun(proj25On() ? "explore25" : "explore", EXPLORE.mapIdx);
  else requestNewRun(pendingMode);
});
$("resumeBtn").addEventListener("click", togglePause);
function syncFxToggle() {
  $("fxToggleBtn").textContent = "Tremida e clarões: " + (SETTINGS.reducedFx ? "reduzidos" : "normais");
  document.body.classList.toggle("reduced-fx", !!SETTINGS.reducedFx);
}
$("fxToggleBtn").addEventListener("click", function () {
  SETTINGS.reducedFx = !SETTINGS.reducedFx;
  if (typeof SAVE !== "undefined" && SAVE) {
    SAVE.settings.reducedFx = SETTINGS.reducedFx;
    persistSave();
  }
  syncFxToggle();
});
syncFxToggle();
$("pauseBtn").addEventListener("click", function () { AudioSys.init(); togglePause(); });
ui.mute.addEventListener("click", function () {
  AudioSys.init();
  AudioSys.setMuted(!AudioSys.muted);
  setElIco($("muteIco"), AudioSys.muted ? "som_off" : "som", "♪");
  $("muteTxt").textContent = AudioSys.muted ? "MUDO" : "SOM";
  ui.mute.setAttribute("aria-label", AudioSys.muted ? "Ligar o som" : "Desligar o som");
  if (typeof SAVE !== "undefined" && SAVE) {
    SAVE.settings.muted = AudioSys.muted;
    persistSave();
  }
});
window.addEventListener("contextmenu", function (ev) { if (ev.target === canvas) ev.preventDefault(); });

