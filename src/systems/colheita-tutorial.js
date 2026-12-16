"use strict";
/* =====================================================================
   Brawl-aplicado + TELA VIRADA (paisagem principal) — método apenas,
   nenhuma arte/nome/marca de outro jogo. Camada aditiva sobre o motor:
   1) nome+vida sobre a cabeça (jogador/aliado) e anel de facção no chão
      (aliado verde/dourado, inimigo vermelho, neutro cinza), com teto
      para a horda não poluir; elite/mini-chefe/chefe já têm nome no
      mundo — aqui ganham anel + número de vida legível na câmera alta.
   2) HABIL. enche de dourado e muda de cor inteira quando pronta (CSS).
   3) Objetivo em 1 frase fixa no topo (CSS) + tutorial em frases curtas
      contextuais na 1ª vez, dispensável e salvo.
   4) COLHEITA DA FRONTEIRA: modo curto de objetivo único (juntar 8
      cristais e segurar a contagem de 15s; dano forte derruba cristal),
      2–3 min, recompensa real em moedas/Poeira, sem fingir multiplayer.
   5) Paisagem: layouts largos (CSS), aviso "vire o celular" em retrato
      durante o combate (sem travar) e trava de orientação via Screen
      Orientation API em tela cheia onde o navegador permite.
   Valores/save/controles/HUD compacto/câmera alta/menu: preservados.
   ===================================================================== */
var COLH = { pending: false, build: null };
var COLHEITA_NEED = 8, COLHEITA_HOLD = 15, COLHEITA_TIME = 180;

function fvSettings() {
  return (typeof SAVE !== "undefined" && SAVE && SAVE.settings) || {};
}
function fvCoarse() {
  return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
}
function fvPortrait() { return window.innerHeight > window.innerWidth; }

/* ---------- 5) trava de paisagem (onde o navegador permite) ---------- */
function tryLandscapeLock() {
  try {
    if (fvSettings().landscapeLock === false) return;
    if (!fvCoarse()) return; /* desktop continua normal */
    var el = document.documentElement;
    var lock = function () {
      try {
        if (screen.orientation && screen.orientation.lock) {
          var p = screen.orientation.lock("landscape");
          if (p && p.catch) p.catch(function () {});
        }
      } catch (e) {}
    };
    if (document.fullscreenElement) { lock(); return; }
    if (el.requestFullscreen) {
      var fp = el.requestFullscreen({ navigationUI: "hide" });
      if (fp && fp.then) fp.then(lock).catch(function () {});
      else lock();
    }
  } catch (e) {}
}

/* ---------- 5) aviso amigável de virar (retrato jogável) ---------- */
var rotateDismissed = false;
function syncRotateHint() {
  var el = $("rotateHint");
  if (!el) return;
  var show = !rotateDismissed && fvCoarse() && fvPortrait() &&
    typeof G !== "undefined" && G && G.state === "playing";
  el.classList.toggle("hidden", !show);
}
$("rotateClose").addEventListener("click", function () {
  rotateDismissed = true; syncRotateHint();
});
window.addEventListener("resize", syncRotateHint);
window.addEventListener("orientationchange", function () {
  setTimeout(syncRotateHint, 80);
});

/* ---------- 3) tutorial em frases curtas (1ª vez, salvo) ---------- */
var TUT = { step: 0, shownAt: 0, base: null };
var TUT_STEPS = [
  { id: "mover", txt: function () {
      return fvCoarse() ? "Arraste o <b>joystick</b> para mover"
                        : "Mova com <b>WASD</b> ou as setas"; },
    done: function (p) { return !!p.moving; } },
  { id: "atacar", txt: function () {
      return fvCoarse() ? "Toque em <b>ATAQUE</b> perto dos bichos"
                        : "Ataque com <b>J</b> ou <b>Espaço</b>"; },
    done: function (p) { return p.atkT > 0 || G.kills > (TUT.base ? TUT.base.kills : 0); } },
  { id: "esquiva", txt: function () {
      return fvCoarse() ? "<b>ESQUIVA</b> rola e atravessa o golpe"
                        : "Esquive com <b>K</b> ou <b>Shift</b> — rola e atravessa o golpe"; },
    done: function (p) { return p.dodgeT > 0; } },
  { id: "habilidade", txt: function () {
      var n = (typeof ABILITIES !== "undefined" && ABILITIES[G.player.ability])
        ? ABILITIES[G.player.ability].name : "Habilidade";
      return "Botão <b>dourado</b> = " + n + " pronta. Use!"; },
    done: function (p) { return p.abilityCd > 0; } },
  { id: "mochila", txt: function () {
      return fvCoarse() ? "Toque num item da <b>mochila</b> para usar"
                        : "<b>Q</b> usa o item da mochila · <b>R</b> troca"; },
    done: function (p) {
      var total = 0, k;
      for (k in G.items) total += G.items[k] || 0;
      return total < (TUT.base ? TUT.base.items : 99) || p.buffT > 0 || p.veilT > 0;
    } }
];
function tutorialActive() {
  return fvSettings().tutorialDone !== true && TUT.step < TUT_STEPS.length;
}
function tutorialFinish() {
  if (typeof SAVE !== "undefined" && SAVE && SAVE.settings) {
    SAVE.settings.tutorialDone = true;
    if (typeof persistSave === "function") persistSave();
  }
  var el = $("tutorialPill");
  if (el) el.classList.add("hidden");
}
$("tutorialClose").addEventListener("click", tutorialFinish);
function tutorialTick(dt) {
  var el = $("tutorialPill");
  if (!el) return;
  if (!tutorialActive() || !G || G.state !== "playing" || G.player.dead) {
    el.classList.add("hidden"); return;
  }
  if (!TUT.base) {
    var total = 0, k;
    for (k in G.items) total += G.items[k] || 0;
    TUT.base = { kills: G.kills, items: total };
  }
  var step = TUT_STEPS[TUT.step];
  var txt = step.txt();
  if (TUT.shownTxt !== txt) {
    TUT.shownTxt = txt; TUT.shownAt = G.time;
    $("tutorialTxt").innerHTML = txt;
  }
  el.classList.remove("hidden");
  /* só avança depois de a frase ficar legível por um instante */
  if (G.time - TUT.shownAt > 1.1 && step.done(G.player)) {
    TUT.step++; TUT.shownTxt = null;
    if (TUT.step >= TUT_STEPS.length) tutorialFinish();
  }
}

/* ---------- 4) COLHEITA DA FRONTEIRA (modo curto) ---------- */
function colheitaActive() { return !!(G && G.colheita && G.colheita.active); }
function colheitaCrystal(x, y, delay) {
  return { x: x, y: y, t: Math.random() * 6, delay: delay || 0 };
}
function startColheita(buildChoice) {
  AudioSys.init();
  if (typeof exploreTeardown === "function") exploreTeardown();
  clearTransientFx();
  resetGame();
  buildWorld(1); groundCache = null;
  if (buildChoice) {
    G.build.character = buildChoice.character || "peao";
    G.build.weapon = buildChoice.weapon || "facao";
    G.build.ability = buildChoice.ability || "grito";
  }
  COLH.build = { character: G.build.character, weapon: G.build.weapon,
                 ability: G.build.ability };
  G.run = null; G.node = null; G.mission = null;
  G.wave = 0; G.waveActive = false; G.queue = [];
  G.npc.active = false; G.npc.talked = true;
  G.chapter = 1;
  recomputeBuild();
  G.player.hp = G.player.maxHp;
  G.player.x = 800; G.player.y = 860; G.player.facing = -Math.PI / 2;
  if (G.player.charShield) G.player.shield = Math.max(G.player.shield, G.player.charShield);
  G.colheita = {
    active: true, carried: 0, need: COLHEITA_NEED,
    holdT: COLHEITA_HOLD, holding: false, t: 0, timeLeft: COLHEITA_TIME,
    mine: { x: 800, y: 560 }, mineT: 5, spawnT: 1.2, kills0: 0,
    crystals: [colheitaCrystal(560, 420), colheitaCrystal(1040, 420),
               colheitaCrystal(560, 740), colheitaCrystal(1040, 740),
               colheitaCrystal(800, 560)]
  };
  G.state = "playing";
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
  $("journeyScreen").classList.add("hidden");
  $("colheitaEnd").classList.add("hidden");
  ui.hud.classList.remove("hidden");
  setControls(true);
  if (typeof clampCam === "function") clampCam(true);
  showBanner("COLHEITA DA FRONTEIRA",
    "Junte " + COLHEITA_NEED + " cristais e segure a contagem!");
  tryLandscapeLock();
  updateHUD();
  syncRotateHint();
}
function colheitaObjectiveText() {
  var c = G.colheita;
  if (!c) return "";
  if (c.holding && c.carried >= c.need)
    return "SEGURE! Contagem " + Math.ceil(c.holdT) + "s — não caia!";
  if (c.holding)
    return "Contagem pausada: volte a " + c.need + " cristais (" +
      c.carried + "/" + c.need + ")";
  return "Junte os cristais ◆ " + c.carried + "/" + c.need +
    " · depois segure " + COLHEITA_HOLD + "s";
}
function colheitaDropCrystals(n) {
  var c = G.colheita, p = G.player;
  n = Math.min(n, c.carried);
  if (n <= 0) return;
  c.carried -= n;
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 70;
    c.crystals.push(colheitaCrystal(
      clampWorld(p.x + Math.cos(a) * d, 30),
      clampWorldY(p.y + Math.sin(a) * d, 30), 0.9));
  }
  floater(p.x, p.y - 58, "◆ -" + n + (n > 1 ? " cristais!" : " cristal!"),
    "#7dd8ff", 17);
  burst(p.x, p.y - 10, 14, ["#7dd8ff", "#ffd166"], 130, 0.5, 4);
  if (c.holding && c.carried < c.need)
    showBanner("CONTAGEM PAUSADA",
      "Recupere o cristal para retomar de " + Math.ceil(c.holdT) + "s");
  updateHUD();
}
function colheitaSpawnEnemy(c) {
  var types = ["dog", "dog", "wasp", "boar", "slinger", "horn", "carcara", "fire"];
  if (c.t > 55) types.push("brute", "boar");
  var type = types[Math.floor(Math.random() * types.length)];
  var elite = null;
  if (c.t > 60 && Math.random() < 0.08) {
    var mods = Object.keys(ELITES);
    elite = mods[Math.floor(Math.random() * mods.length)];
  }
  spawnEnemy(type, { elite: elite, formation: Math.random() < 0.3 ? "ring" : "edge" });
}
function colheitaTick(dt) {
  var c = G.colheita, p = G.player;
  if (!c || !c.active || G.state !== "playing" || p.dead) return;
  c.t += dt;
  c.timeLeft -= dt;
  if (c.timeLeft <= 0) { finishColheita(false, "tempo"); return; }
  /* mina brota cristal novo enquanto faltar para fechar a conta */
  c.mineT -= dt;
  if (c.mineT <= 0) {
    c.mineT = 7;
    if (c.carried + c.crystals.length < c.need + 2 && c.crystals.length < 4) {
      c.crystals.push(colheitaCrystal(c.mine.x + (Math.random() * 60 - 30),
        c.mine.y + (Math.random() * 50 - 25)));
      burst(c.mine.x, c.mine.y - 12, 10, ["#7dd8ff", "#fff3dd"], 90, 0.45, 3);
      floater(c.mine.x, c.mine.y - 44, "◆ cristal brotou na mina", "#7dd8ff", 14);
    }
  }
  /* coleta por encostar (cristal derrubado tem respiro p/ não voltar sozinho) */
  for (var i = c.crystals.length - 1; i >= 0; i--) {
    var cr = c.crystals[i];
    cr.t += dt;
    if (cr.delay > 0) { cr.delay -= dt; continue; }
    if (Math.hypot(p.x - cr.x, p.y - cr.y) < 46) {
      c.crystals.splice(i, 1);
      c.carried++;
      AudioSys.objective();
      if (typeof padRumble === "function") padRumble("collect");
      floater(cr.x, cr.y - 36, "◆ " + c.carried + "/" + c.need, "#7dd8ff", 17);
      burst(cr.x, cr.y - 10, 14, ["#7dd8ff", "#ffd166", "#fff3dd"], 120, 0.5, 4);
      if (c.carried >= c.need && !c.holding) {
        c.holding = true;
        showBanner("SEGURE OS CRISTAIS!",
          "Sobreviva à contagem de " + COLHEITA_HOLD + "s com a horda vindo");
        AudioSys.roar();
      } else if (c.carried >= c.need && c.holding) {
        floater(p.x, p.y - 62, "Contagem retomada!", "#ffd166", 16);
      }
      updateHUD();
    }
  }
  /* contagem de segurar (pausa se cair abaixo da meta, retoma de onde parou) */
  var holdEl = $("holdCount");
  if (c.holding) {
    if (c.carried >= c.need) {
      var before = Math.ceil(c.holdT);
      c.holdT -= dt;
      if (Math.ceil(c.holdT) !== before && c.holdT > 0 && c.holdT <= 5)
        AudioSys.objective();
      if (c.holdT <= 0) { finishColheita(true); return; }
    }
    holdEl.classList.remove("hidden");
    holdEl.classList.toggle("paused", c.carried < c.need);
    $("holdNum").textContent = String(Math.max(0, Math.ceil(c.holdT)));
    $("holdSub").textContent = c.carried >= c.need
      ? "SEGURE OS CRISTAIS!" : "PAUSADA — RECUPERE O CRISTAL";
  } else {
    holdEl.classList.add("hidden");
  }
  /* horda crescente, com teto vivo (legível na câmera alta) */
  c.spawnT -= dt;
  var cap = Math.min(16, 7 + Math.floor(c.t / 18) + (c.holding ? 3 : 0));
  if (c.spawnT <= 0) {
    c.spawnT = Math.max(1.05, 2.7 - c.t * 0.012 - (c.holding ? 0.5 : 0));
    if (G.enemies.length < cap) {
      colheitaSpawnEnemy(c);
      if (c.t > 70 && G.enemies.length < cap - 1) colheitaSpawnEnemy(c);
    }
  }
}
function finishColheita(won, reason) {
  var c = G.colheita;
  if (!c || !c.active) return;
  c.active = false;
  G.endWon = !!won;
  G.state = won ? "victory" : "defeat";
  setControls(false);
  $("holdCount").classList.add("hidden");
  ui.bossWrap.classList.add("hidden");
  ui.defenseWrap.classList.add("hidden");
  var timeBonus = won ? Math.min(90, Math.max(0, Math.round(c.timeLeft))) : 0;
  var coins = won ? 120 + timeBonus : c.carried * 8 + Math.floor(G.kills / 2);
  var dust = won ? 12 : Math.floor(c.carried / 2);
  var gainedCoins = gainCoins(coins, true);
  var gainedDust = dust > 0 && typeof awardDust === "function"
    ? awardDust(dust, "colheita") : 0;
  $("colheitaKicker").textContent = "COLHEITA DA FRONTEIRA · MODO RÁPIDO";
  $("colheitaTitle").textContent = won ? "COLHEITA FEITA!"
    : reason === "tempo" ? "O SOL SE PÔS" : "A HORDA LEVOU";
  $("colheitaText").textContent = won
    ? "Você juntou os " + c.need + " cristais e segurou a contagem inteira. A fronteira paga quem aguenta."
    : reason === "tempo"
      ? "O tempo acabou com " + c.carried + "/" + c.need +
        " cristais na mão. A recompensa parcial é sua — tente de novo, a mina continua lá."
      : "Você caiu com " + c.carried + "/" + c.need +
        " cristais. Dano forte derruba cristal: esquive dos golpes pesados.";
  var mm = Math.floor(c.t / 60), ss = Math.floor(c.t % 60);
  $("colheitaStats").innerHTML =
    "<div class='stat'><b>◆ " + Math.min(c.carried, c.need) + "/" + c.need + "</b><span>Cristais</span></div>" +
    "<div class='stat'><b>" + G.kills + "</b><span>Derrotados</span></div>" +
    "<div class='stat'><b>" + mm + ":" + (ss < 10 ? "0" : "") + ss + "</b><span>Tempo</span></div>" +
    "<div class='stat'><b>" + Math.max(0, Math.ceil(G.player.hp)) + "</b><span>Vida restante</span></div>";
  $("colheitaReward").textContent = "Recompensa: +" + gainedCoins + " moedas" +
    (gainedDust ? " · +" + gainedDust + " de Poeira de Estrada" : "") +
    (won && timeBonus ? " (inclui +" + timeBonus + " pelo tempo que sobrou)" : "");
  $("colheitaEnd").classList.remove("hidden");
  if (won) { AudioSys.win(); if (typeof fxVictory === "function") fxVictory(); }
  else { AudioSys.lose(); if (typeof fxDefeat === "function") fxDefeat(); }
  updateHUD();
}
$("colheitaAgainBtn").addEventListener("click", function () {
  $("colheitaEnd").classList.add("hidden");
  startColheita(COLH.build);
});
$("colheitaMenuBtn").addEventListener("click", function () {
  $("colheitaEnd").classList.add("hidden");
  goToMenu();
});
$("colheitaBtn").addEventListener("click", function () {
  requestNewRun("colheita");
});
if (typeof PAD_PREFERRED !== "undefined" && PAD_PREFERRED.journeyScreen &&
    PAD_PREFERRED.journeyScreen.indexOf("#colheitaBtn") < 0)
  PAD_PREFERRED.journeyScreen.splice(2, 0, "#colheitaBtn");

/* ---------- encaixes no motor (sem mudar valores) ---------- */
var _fvRequestNewRun = requestNewRun;
requestNewRun = function (mode, campaignMapIdx) {
  if (mode === "colheita" || colheitaActive()) {
    openBuildScreen("colheita");
    return;
  }
  return _fvRequestNewRun(mode, campaignMapIdx);
};
var _fvOpenBuildScreen = openBuildScreen;
openBuildScreen = function (mode, campaignMapIdx) {
  COLH.pending = mode === "colheita";
  var r = _fvOpenBuildScreen(COLH.pending ? "normal" : mode, campaignMapIdx);
  var btn = $("buildStartBtn");
  if (COLH.pending) {
    $("buildModeNote").textContent =
      "COLHEITA DA FRONTEIRA (modo rápido, 2–3 min) — junte " + COLHEITA_NEED +
      " cristais que brotam na mina e segure a contagem de " + COLHEITA_HOLD +
      "s com a horda vindo. Dano forte derruba cristal da sua mão. " +
      "Recompensa em moedas e Poeira; sua run salva não é apagada.";
    btn.innerHTML = "<span data-ico=\"coletar\">◆</span>COMEÇAR A COLHEITA";
    if (typeof hydrateStaticIcons === "function") hydrateStaticIcons();
  } else if (btn && /COLHEITA/.test(btn.textContent)) {
    btn.innerHTML = "<span data-ico=\"mapa\">▶</span>ABRIR O MAPA";
    if (typeof hydrateStaticIcons === "function") hydrateStaticIcons();
  }
  return r;
};
var _fvStartGame = startGame;
startGame = function (buildChoice) {
  if (COLH.pending) {
    COLH.pending = false;
    startColheita(buildChoice || (typeof pendingBuild !== "undefined" ? pendingBuild : null));
    return;
  }
  tryLandscapeLock();
  return _fvStartGame(buildChoice);
};
if (typeof chooseNode === "function") {
  var _fvChooseNode = chooseNode;
  chooseNode = function (id) {
    tryLandscapeLock();
    return _fvChooseNode(id);
  };
}
var _fvEndGame = endGame;
endGame = function (won, reason) {
  if (colheitaActive()) { finishColheita(!!won, won ? null : "morte"); return; }
  return _fvEndGame(won, reason);
};
var _fvGoToMenu = goToMenu;
goToMenu = function () {
  if (G) G.colheita = null;
  COLH.pending = false;
  $("colheitaEnd").classList.add("hidden");
  $("holdCount").classList.add("hidden");
  var r = _fvGoToMenu();
  syncRotateHint();
  return r;
};
var _fvDamagePlayer = damagePlayer;
damagePlayer = function (amount, fromAngle, source) {
  var hpBefore = G && G.player ? G.player.hp : 0;
  var r = _fvDamagePlayer(amount, fromAngle, source);
  if (colheitaActive() && G.player && !G.player.dead) {
    var lost = hpBefore - G.player.hp;
    if (lost >= 22) colheitaDropCrystals(2);
    else if (lost >= 10) colheitaDropCrystals(1);
  }
  return r;
};
var _fvUpdateHUD = updateHUD;
updateHUD = function () {
  if (!colheitaActive() && COLH.hudForced) {
    COLH.hudForced = false;
    if (typeof hudCache !== "undefined") { delete hudCache.obj; delete hudCache.pill; }
  }
  var r = _fvUpdateHUD();
  if (colheitaActive()) {
    var c = G.colheita;
    var mm = Math.floor(Math.max(0, c.timeLeft) / 60);
    var ss = Math.floor(Math.max(0, c.timeLeft) % 60);
    ui.wavePill.textContent = "◆ COLHEITA · " + mm + ":" + (ss < 10 ? "0" : "") + ss;
    ui.objective.textContent = colheitaObjectiveText();
    ui.objective.style.visibility = "visible";
    COLH.hudForced = true;
  }
  return r;
};
var _fvUpdate = update;
update = function (dt) {
  var r = _fvUpdate(dt);
  if (typeof G !== "undefined" && G && G.state === "playing") {
    if (colheitaActive()) colheitaTick(dt);
    tutorialTick(dt);
  } else {
    var el = $("tutorialPill");
    if (el) el.classList.add("hidden");
  }
  return r;
};
setInterval(syncRotateHint, 700);

/* ---------- configurações: paisagem + tutorial ---------- */
function syncFvSettings() {
  var lb = $("setLandscapeBtn"), tb = $("setTutorialBtn");
  if (lb) lb.textContent = fvSettings().landscapeLock === false
    ? "Desligada (retrato livre)" : "Automática (tela cheia)";
  if (tb) tb.textContent = fvSettings().tutorialDone === true
    ? "Rever na próxima partida" : "Ativo na próxima partida";
}
$("setLandscapeBtn").addEventListener("click", function () {
  if (typeof SAVE !== "undefined" && SAVE && SAVE.settings) {
    SAVE.settings.landscapeLock = SAVE.settings.landscapeLock === false;
    if (typeof persistSave === "function") persistSave();
  }
  syncFvSettings();
});
$("setTutorialBtn").addEventListener("click", function () {
  if (typeof SAVE !== "undefined" && SAVE && SAVE.settings) {
    SAVE.settings.tutorialDone = false;
    if (typeof persistSave === "function") persistSave();
  }
  TUT.step = 0; TUT.base = null; TUT.shownTxt = null;
  syncFvSettings();
});
syncFvSettings();

/* ---------- 1) nome+vida sobre a cabeça e anel de facção ----------
   Desenho em espaço de tela (tamanho mínimo legível na câmera alta),
   depois do mundo. Teto: comuns só com dano, no máximo 10 anéis/números
   (os mais perto); relevantes sempre. */
function fvRing(sx, sy, rx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width || 2.5;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, rx * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
}
function fvPlate(sx, sy, name, hp, maxHp, color) {
  ctx.font = "800 11.5px Sora, sans-serif";
  ctx.textAlign = "center";
  var label = name + "  " + Math.max(0, Math.ceil(hp));
  var w = Math.max(52, ctx.measureText(label).width + 12);
  var x = sx - w / 2, y = sy - 30;
  ctx.fillStyle = "rgba(13,7,4,.72)";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, 22, 7); else ctx.rect(x, y, w, 22);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(label, sx, y + 10);
  ctx.fillStyle = "rgba(255,243,221,.28)";
  ctx.fillRect(x + 5, y + 14, w - 10, 4);
  ctx.fillStyle = hp <= maxHp * 0.28 ? "#ff8a75" : color;
  ctx.fillRect(x + 5, y + 14, (w - 10) * Math.max(0, Math.min(1, hp / maxHp)), 4);
}
function fvShortName() {
  var n = (typeof charDef === "function" && G.build)
    ? charDef(G.build.character).name : "Viajante";
  return n.split(" ")[0];
}
function drawNameplates() {
  if (!G || (G.state !== "playing" && G.state !== "dialogue")) return;
  var dpr = canvas.width / Math.max(1, view.w);
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var zoom = CAMERA.zoom, p = G.player;
  /* cristais da Colheita + mina + setas fora da tela */
  if (colheitaActive()) {
    var c = G.colheita;
    var ms = worldToScreen(c.mine.x, c.mine.y);
    if (ms.x > -80 && ms.x < view.w + 80 && ms.y > -80 && ms.y < view.h + 80) {
      fvRing(ms.x, ms.y + 10 * zoom, Math.max(26, 54 * zoom),
        "rgba(125,216,255,.55)", 2.5);
      ctx.font = "800 11px Sora, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "rgba(13,7,4,.7)";
      var mw = ctx.measureText("MINA DE CRISTAL").width + 14;
      ctx.fillRect(ms.x - mw / 2, ms.y - 52, mw, 18);
      ctx.fillStyle = "#bfeaff";
      ctx.fillText("MINA DE CRISTAL", ms.x, ms.y - 39);
    }
    c.crystals.forEach(function (cr) {
      var s = worldToScreen(cr.x, cr.y);
      var bob = Math.sin(cr.t * 4) * 4;
      if (s.x < -30 || s.x > view.w + 30 || s.y < -30 || s.y > view.h + 30) {
        /* seta na borda apontando o cristal fora da tela */
        var ax = Math.max(26, Math.min(view.w - 26, s.x));
        var ay = Math.max(70, Math.min(view.h - 90, s.y));
        var ang = Math.atan2(s.y - ay, s.x - ax);
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
        ctx.fillStyle = "rgba(125,216,255,.92)";
        ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-7, -8);
        ctx.lineTo(-3, 0); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
        ctx.restore();
        return;
      }
      var sz = Math.max(11, 17 * zoom) * (cr.delay > 0 ? 0.8 : 1);
      fvRing(s.x, s.y + 8, sz * 1.15, "rgba(125,216,255,.65)", 2);
      ctx.save(); ctx.translate(s.x, s.y - 12 + bob);
      ctx.fillStyle = "#7dd8ff";
      ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.62, 0);
      ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.62, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.62, 0);
      ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(13,7,4,.8)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.62, 0);
      ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.62, 0); ctx.closePath(); ctx.stroke();
      ctx.restore();
    });
    /* cristais na mão orbitando o jogador */
    if (!p.dead) {
      var ps0 = worldToScreen(p.x, p.y);
      for (var oi = 0; oi < c.carried; oi++) {
        var oa = G.time * 2.2 + oi * (Math.PI * 2 / Math.max(1, c.carried));
        var ox = ps0.x + Math.cos(oa) * 34, oy = ps0.y - 26 + Math.sin(oa) * 10;
        ctx.fillStyle = "#7dd8ff";
        ctx.beginPath(); ctx.moveTo(ox, oy - 7); ctx.lineTo(ox + 4.5, oy);
        ctx.lineTo(ox, oy + 7); ctx.lineTo(ox - 4.5, oy); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "rgba(13,7,4,.75)"; ctx.lineWidth = 1.2; ctx.stroke();
      }
    }
  }
  /* inimigos: anel vermelho + número (relevantes sempre; comuns com dano, teto) */
  var commons = [];
  G.enemies.forEach(function (e) {
    if (e.dead || e.state === "spawn" || e.state === "corpse" || e.burrowed) return;
    var s = worldToScreen(e.x, e.y - (e.alt || 0));
    if (s.x < -70 || s.x > view.w + 70 || s.y < -90 || s.y > view.h + 70) return;
    var relevant = e.type === "boss" || e.ecoCat === "elite" ||
      e.ecoCat === "miniboss" || e.elite || e.isHuntTarget;
    if (relevant) {
      fvRing(s.x, s.y + Math.max(10, (e.r + 8) * zoom * 0.9),
        Math.max(20, (e.r + 12) * zoom),
        e.type === "boss" || e.ecoCat === "miniboss"
          ? "rgba(255,90,60,.95)" : "rgba(255,140,70,.9)", 3);
      ctx.font = "800 12px Sora, sans-serif"; ctx.textAlign = "center";
      var hpTxt = String(Math.max(0, Math.ceil(e.hp)));
      var hw = ctx.measureText(hpTxt).width + 12;
      var hy = s.y - Math.max(52, (e.r + 44) * zoom);
      ctx.fillStyle = "rgba(13,7,4,.72)";
      ctx.fillRect(s.x - hw / 2, hy - 13, hw, 18);
      ctx.fillStyle = "#ffb59a";
      ctx.fillText(hpTxt, s.x, hy);
    } else if (e.hp < e.maxHp) {
      commons.push({ e: e, s: s, d: Math.hypot(e.x - p.x, e.y - p.y) });
    }
  });
  commons.sort(function (a, b) { return a.d - b.d; });
  commons.slice(0, 10).forEach(function (it) {
    fvRing(it.s.x, it.s.y + Math.max(9, (it.e.r + 6) * zoom * 0.9),
      Math.max(17, (it.e.r + 9) * zoom), "rgba(214,58,47,.75)", 2.2);
    ctx.font = "800 11px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(13,7,4,.65)";
    var t = String(Math.max(0, Math.ceil(it.e.hp)));
    var w = ctx.measureText(t).width + 10;
    var y = it.s.y - Math.max(40, (it.e.r + 34) * zoom);
    ctx.fillRect(it.s.x - w / 2, y - 12, w, 16);
    ctx.fillStyle = "#ffc9b8";
    ctx.fillText(t, it.s.x, y);
  });
  /* neutro: Dona Cida com anel cinza (nome já desenhado no mundo) */
  if (G.npc && G.npc.active) {
    var ns = worldToScreen(G.npc.x, G.npc.y);
    if (ns.x > -60 && ns.x < view.w + 60 && ns.y > -60 && ns.y < view.h + 60)
      fvRing(ns.x, ns.y + Math.max(10, 22 * zoom), Math.max(20, 30 * zoom),
        "rgba(200,200,200,.8)", 2.5);
  }
  /* aliado: nome + anel verde (o cão não tem HP próprio no motor) */
  if (G.ally) {
    var as = worldToScreen(G.ally.x, G.ally.y);
    if (as.x > -70 && as.x < view.w + 70 && as.y > -70 && as.y < view.h + 70) {
      fvRing(as.x, as.y + Math.max(9, 18 * zoom), Math.max(19, 27 * zoom),
        "rgba(125,216,125,.9)", 2.5);
      ctx.font = "800 11.5px Sora, sans-serif"; ctx.textAlign = "center";
      var aw = ctx.measureText("Cão da Estrada").width + 14;
      ctx.fillStyle = "rgba(13,7,4,.72)";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(as.x - aw / 2, as.y - 52, aw, 19, 7);
      else ctx.rect(as.x - aw / 2, as.y - 52, aw, 19);
      ctx.fill();
      ctx.fillStyle = "#b8f0b8";
      ctx.fillText("Cão da Estrada", as.x, as.y - 39);
    }
  }
  /* jogador: nome + vida sobre a cabeça, anel dourado/verde */
  if (!p.dead) {
    var ps = worldToScreen(p.x, p.y);
    fvRing(ps.x, ps.y + Math.max(11, 24 * zoom), Math.max(23, 34 * zoom),
      "rgba(255,209,102,.95)", 3);
    fvRing(ps.x, ps.y + Math.max(11, 24 * zoom), Math.max(18, 27 * zoom),
      "rgba(125,216,125,.75)", 2);
    fvPlate(ps.x, ps.y - Math.max(34, 52 * zoom), fvShortName(),
      p.hp, p.maxHp, "#b8f0b8");
  }
  ctx.restore();
}
var _fvDraw = draw;
draw = function () {
  var r = _fvDraw();
  try { drawNameplates(); } catch (e) {}
  return r;
};

/* hooks declarados de teste (mesmo espírito do __game) */
window.__colheita = {
  start: function (build) {
    startColheita(build || { character: "peao", weapon: "facao", ability: "grito" });
    return window.__colheita.state();
  },
  state: function () {
    var c = G && G.colheita;
    return c ? { active: c.active, carried: c.carried, need: c.need,
      holding: c.holding, holdT: c.holdT, timeLeft: c.timeLeft,
      crystals: c.crystals.length, enemies: G.enemies.length,
      state: G.state, hp: G.player.hp, coins: G.coins }
      : { active: false, state: G ? G.state : null };
  },
  give: function (n) {
    if (!colheitaActive()) return null;
    var c = G.colheita;
    c.carried = Math.min(c.need + 2, c.carried + (n || 1));
    if (c.carried >= c.need && !c.holding) c.holding = true;
    updateHUD();
    return window.__colheita.state();
  },
  drop: function (n) { colheitaDropCrystals(n || 1); return window.__colheita.state(); },
  setHold: function (s) {
    if (G && G.colheita) G.colheita.holdT = s;
    return window.__colheita.state();
  },
  tutorial: function () {
    return { done: fvSettings().tutorialDone === true, step: TUT.step,
      visible: !$("tutorialPill").classList.contains("hidden"),
      text: $("tutorialTxt").textContent };
  },
  rotateVisible: function () {
    return !$("rotateHint").classList.contains("hidden");
  }
};
syncRotateHint();
