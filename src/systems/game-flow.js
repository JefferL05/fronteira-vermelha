"use strict";
/* ---------------- Fluxo da partida ---------------- */
function showBanner(main, sub) {
  var token = ++G.bannerToken;
  ui.banner.innerHTML = main + (sub ? "<small>" + sub + "</small>" : "");
  ui.banner.classList.add("show");
  setTimeout(function () { if (G.bannerToken === token) ui.banner.classList.remove("show"); }, 1900);
}
function setControls(on) { ui.controls.classList.toggle("on", !!on); }

var pendingBuild = { character: "peao", weapon: "facao", ability: "grito" };
var pendingMode = "normal";
var pendingCampaignMap = 0;
function openBuildScreen(mode, campaignMapIdx) {
  AudioSys.init();
  if (typeof exploreTeardown === "function") exploreTeardown();
  pendingMode = mode === "daily" ? "daily" : mode === "campaign" ? "campaign"
    : mode === "explore" ? "explore" : mode === "explore25" ? "explore25" : "normal";
  pendingCampaignMap = (pendingMode === "campaign" || pendingMode === "explore" ||
    pendingMode === "explore25")
    ? (campaignMapIdx || 1) : 0;
  if (pendingMode === "daily") {
    var dinfo = dailyInfo();
    /* desafio igual para todo mundo: Peão, arma/habilidade do dia, sem meta */
    pendingBuild = { character: "peao", weapon: dinfo.weapon, ability: dinfo.ability };
  } else if (typeof SAVE !== "undefined" && SAVE) {
    pendingBuild = { character: SAVE.settings.character,
      weapon: SAVE.settings.weapon, ability: SAVE.settings.ability };
  }
  clearTransientFx();
  resetGame();
  buildWorld(1); groundCache = null;
  G.state = "build";
  $("buildModeNote").textContent = pendingMode === "explore25"
    ? "EXPLORAR 2.5D (piloto) — Mapa " + pendingCampaignMap + ": " +
      campaignMap(pendingCampaignMap).name + " em perspectiva inclinada, com " +
      "alturas (platô, ponte, vale/caverna), oclusão atrás de copas e paredes, " +
      "minimapa e o mesmo mundo/regiões da exploração livre. Progresso próprio " +
      "deste modo (posição, descobertas e baús ficam salvos); chefe aqui NÃO " +
      "desbloqueia o próximo mapa. Combate e controles são os mesmos."
    : pendingMode === "explore"
    ? "Exploração livre — Mapa " + pendingCampaignMap + ": " +
      campaignMap(pendingCampaignMap).name + ", " +
      (typeof exploreRegionCount === "function"
        ? exploreRegionCount(pendingCampaignMap) : 5) +
      " regiões num mundo amplo. Sem nós e sem pressa: descubra, descanse, abra baús e " +
      "enfrente " + campaignMap(pendingCampaignMap).boss + " no território dele. " +
      "Morrer devolve ao último descanso e perde as moedas da sessão; descobertas, " +
      "Poeira e progresso da campanha ficam. Derrotar o chefe aqui NÃO desbloqueia " +
      "o próximo mapa — isso segue na run de nós da campanha. Mecânica do bioma: " +
      campaignMap(pendingCampaignMap).mechName + "."
    : pendingMode === "campaign"
    ? "Campanha, mapa " + pendingCampaignMap + " de 15: " +
      campaignMap(pendingCampaignMap).name + ". Inimigos exclusivos: " +
      campaignMap(pendingCampaignMap).enemies.map(function (e) { return e[0]; }).join(", ") +
      ". Chefe: " + campaignMap(pendingCampaignMap).boss + ". " +
      campaignMap(pendingCampaignMap).mechDesc
    : pendingMode === "daily"
    ? "Desafio de " + dailyInfo().label + ": Peão, arma, habilidade, rota e modificadores são os mesmos para todo mundo hoje (bônus de poeira não valem aqui). " +
      dailyInfo().modifiers.map(function(m){return m.name + " — " + m.desc;}).join(" · ")
    : "Run normal: rota sorteada no mapa, 2 capítulos. Personagem, arma e habilidade à sua escolha — o personagem sugere arma e habilidade, sem travar.";
  ui.start.classList.add("hidden");
  ui.end.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.hud.classList.add("hidden");
  $("campaignScreen").classList.add("hidden");
  setControls(false);
  renderBuildScreen();
  ui.map.classList.add("hidden"); ui.choice.classList.add("hidden"); ui.result.classList.add("hidden");
  ui.defenseWrap.classList.add("hidden"); ui.bossWrap.classList.add("hidden");
  if (typeof hideMetaScreens === "function") hideMetaScreens();
  ui.build.classList.remove("hidden");
  if (typeof updateScrollHints === "function") updateScrollHints();
}
/* Voltar ao menu inicial sem iniciar run e sem tocar no save: a run salva
   (SAVE.run, gravada ao abrir o mapa) continua lá para o CONTINUAR. */
function goToMenu() {
  AudioSys.init();
  if (typeof clearTempWeapons === "function") clearTempWeapons(true);
  if (typeof exploreTeardown === "function") exploreTeardown();
  clearTransientFx();
  resetGame();
  buildWorld(1); groundCache = null;
  G.state = "menu";
  ui.build.classList.add("hidden");
  $("campaignScreen").classList.add("hidden");
  ui.map.classList.add("hidden");
  ui.choice.classList.add("hidden");
  ui.result.classList.add("hidden");
  ui.relic.classList.add("hidden");
  ui.merchant.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.end.classList.add("hidden");
  ui.dialogue.classList.add("hidden");
  ui.hud.classList.add("hidden");
  ui.defenseWrap.classList.add("hidden");
  ui.bossWrap.classList.add("hidden");
  if (typeof hideMetaScreens === "function") hideMetaScreens();
  setControls(false);
  if (typeof refreshStartScreen === "function") refreshStartScreen();
  if (typeof refreshDailyInfo === "function") refreshDailyInfo();
  ui.start.classList.remove("hidden");
  if (AudioSys.setMood) AudioSys.setMood("menu");
  if (typeof updateScrollHints === "function") updateScrollHints();
  var cont = $("continueBtn");
  (cont && !cont.disabled ? cont : $("newJourneyBtn")).focus();
}
function selectBuild(kind, id) {
  if (pendingMode === "daily") { AudioSys.denied(); return; }
  if (kind === "character") {
    if (typeof charUnlocked === "function" && !charUnlocked(id)) {
      AudioSys.denied();
      if (typeof toast === "function")
        toast("🔒 <b>" + CHARACTERS[id].name + "</b> ainda não liberou: " +
          CHARACTERS[id].unlockText + ".");
      return;
    }
    pendingBuild.character = id;
    /* sugestão do personagem, sem travar: dá para trocar logo abaixo */
    pendingBuild.weapon = CHARACTERS[id].weapon;
    pendingBuild.ability = CHARACTERS[id].ability;
  } else pendingBuild[kind] = id;
  AudioSys.talk();
  renderBuildScreen();
}
function renderBuildScreen() {
  var charGrid = $("charGrid");
  charGrid.innerHTML = "";
  Object.keys(CHARACTERS).forEach(function (id, i) {
    var C = CHARACTERS[id], locked = !charUnlocked(id);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "build-card char-card" + (pendingBuild.character === id ? " sel" : "") +
      (locked ? " locked" : "");
    b.disabled = pendingMode === "daily";
    b.setAttribute("aria-pressed", pendingBuild.character === id ? "true" : "false");
    b.innerHTML = spritePortraitHTML(id, portraitSVG(C)) + "<h3>" + (i === 2 ? "0" : 8 + i) + " · " + C.name + "</h3>" +
      "<p>" + C.desc + "</p>" +
      (C.trivia ? "<div class='trivia'>“" + C.trivia + "”</div>" : "") +
      "<div class='nums'>vida " + C.hp + " · vel. " + C.speed + " · esquiva " +
      String(C.dodgeCd).replace(".", ",") + "s</div>" +
      (locked ? "<div class='lock-line'>" + uiIco("cadeado", "", "🔒") + C.unlockText + "</div>"
              : "<div class='nums'>sugere " + WEAPONS[C.weapon].name + " + " +
                ABILITIES[C.ability].name + "</div>");
    b.addEventListener("click", function () { selectBuild("character", id); });
    charGrid.appendChild(b);
  });
  if (typeof applySpritePortraits === "function") applySpritePortraits(charGrid);
  ui.weaponGrid.innerHTML = "";
  Object.keys(WEAPONS).forEach(function (id, i) {
    var W = WEAPONS[id], b = document.createElement("button");
    b.type = "button";
    b.className = "build-card" + (pendingBuild.weapon === id ? " sel" : "");
    b.disabled = pendingMode === "daily";
    b.setAttribute("aria-pressed", pendingBuild.weapon === id ? "true" : "false");
    b.innerHTML = cardIco(W.icon) + "<h3>" + (i + 1) + " · " + W.name + "</h3><p>" + W.desc + "</p>" +
      "<div class='nums'>dano " + W.dmg + " · recarga " + W.cd.toFixed(2).replace(".", ",") + "s · alcance " + W.range + "</div>";
    b.addEventListener("click", function () { selectBuild("weapon", id); });
    ui.weaponGrid.appendChild(b);
  });
  ui.abilityGrid.innerHTML = "";
  Object.keys(ABILITIES).forEach(function (id, i) {
    var A = ABILITIES[id], b = document.createElement("button");
    b.type = "button";
    b.className = "build-card" + (pendingBuild.ability === id ? " sel" : "");
    b.disabled = pendingMode === "daily";
    b.setAttribute("aria-pressed", pendingBuild.ability === id ? "true" : "false");
    b.innerHTML = cardIco(A.icon) + "<h3>" + (i + 5) + " · " + A.name + "</h3><p>" + A.desc + "</p>" +
      "<div class='nums'>recarga " + A.cd + "s</div>";
    b.addEventListener("click", function () { selectBuild("ability", id); });
    ui.abilityGrid.appendChild(b);
  });
}
function confirmBuild() {
  ui.build.classList.add("hidden");
  if (pendingMode !== "daily" && typeof savePrefs === "function") savePrefs();
  $("campaignScreen").classList.add("hidden");
  startGame(pendingBuild);
}
function startGame(buildChoice) {
  AudioSys.init();
  if (pendingMode === "explore25" && typeof startExplore25 === "function") {
    startExplore25(buildChoice, pendingCampaignMap);
    return;
  }
  if (pendingMode === "explore" && typeof startExplore === "function") {
    startExplore(buildChoice, pendingCampaignMap);
    return;
  }
  clearTransientFx();
  resetGame();
  buildWorld(1); groundCache = null;
  if (buildChoice) {
    G.build.character = buildChoice.character || "peao";
    G.build.weapon = buildChoice.weapon; G.build.ability = buildChoice.ability;
  }
  recomputeBuild();
  if (!buildChoice || !buildChoice.legacy) {
    startRun(pendingMode, buildChoice);
    return;
  }
  G.state = "playing";
  ui.start.classList.add("hidden");
  ui.end.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.relic.classList.add("hidden");
  ui.build.classList.add("hidden");
  ui.merchant.classList.add("hidden");
  ui.map.classList.add("hidden"); ui.choice.classList.add("hidden"); ui.result.classList.add("hidden");
  ui.dialogue.classList.add("hidden");
  ui.hud.classList.remove("hidden");
  setControls(true);
  showBanner("PRAÇA DA FRONTEIRA", WEAPONS[G.build.weapon].name + " na mão — fale com Dona Cida");
  updateHUD();
}

function nearNPC() {
  var p = G.player, n = G.npc;
  return Math.hypot(p.x - n.x, p.y - n.y) < 78;
}
function tryTalk() {
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreInteract === "function") { exploreInteract(); return; }
  if (G.npc.talked || !nearNPC()) return;
  G.state = "dialogue"; G.dlgIdx = 0;
  ui.dialogue.classList.remove("hidden");
  ui.dlgText.textContent = (typeof dialogueLines === "function" ? dialogueLines() : DIALOGUE)[0];
  setControls(false);
  AudioSys.talk();
}
function advanceDialogue() {
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreAdvanceLore === "function" && exploreAdvanceLore()) return;
  G.dlgIdx++;
  AudioSys.talk();
  var lines = (typeof dialogueLines === "function" ? dialogueLines() : DIALOGUE);
  if (G.dlgIdx >= lines.length) {
    ui.dialogue.classList.add("hidden");
    G.npc.talked = true;
    G.state = "playing";
    setControls(true);
    if (G.node) beginNodeCombat();
    else startWave(1);
  } else {
    ui.dlgText.textContent = lines[G.dlgIdx];
  }
}
ui.dialogue.addEventListener("click", function () { if (G.state === "dialogue") advanceDialogue(); });

/* Fila da onda montada a partir dos pacotes em dados: cada entrada guarda
   tipo, elite sorteado, formação, cadência e evento especial do pacote. */
function buildWaveQueue(def) {
  var q = [];
  def.packs.forEach(function (pack, pi) {
    var first = true;
    pack.units.forEach(function (u) {
      for (var i = 0; i < u[1]; i++) {
        var elite = null;
        if (def.eliteChance && u[0] !== "boss" && gameRandom() < def.eliteChance) {
          var mods = Object.keys(ELITES);
          elite = mods[Math.floor(gameRandom() * mods.length)];
        }
        q.push({ type: u[0], elite: elite, formation: pack.formation || "edge",
                 interval: pack.interval || BALANCE.spawnInterval,
                 event: first ? (pack.event || null) : null, pack: pi });
        first = false;
      }
    });
  });
  return q;
}
function startWave(n) {
  /* Fase 2: evento maior em andamento atravessa a virada de onda legada
     (portal/invasão duram mais que uma onda curta); ele pausa nas telas
     de relíquia/comerciante e só encerra no fim da run ou com chefe. */
  G.wave = n; G.waveActive = true; G.spawnT = 0.4; G.intermission = null;
  if (n === 1) setScene("praca_estrada", "dia", 1);
  missionManager();
  G.secretTrack = newSecretTrack();
  G.secretTrack.destructibles = obstacles.filter(function (o) {
    return BULL_SPLIT.destructible.indexOf(o.type) >= 0;
  }).length;
  var chWave = (typeof CHAPTERS !== "undefined" && G.chapter) ? CHAPTERS[G.chapter - 1] : null;
  if (chWave && chWave.campaign && G.env) G.env.announced = false;
  if (G.player.flags.waveShield) {
    G.player.shield = Math.max(G.player.shield, G.player.flags.waveShield);
    floater(G.player.x, G.player.y - 48, "Escudo " + G.player.flags.waveShield, "#bfe8e0", 15);
  }
  G.waveEventFired = {}; G.tornadoFired = false;
  if (n <= 5) {
    G.queue = buildWaveQueue(WAVE_DEFS[n - 1]);
    G.waveTotal = G.queue.length;
    showBanner(n === 5 ? "ONDA 5 — A GRANDE" : "ONDA " + n + "/5",
      n === 1 ? "Derrote todos os bichos" :
      n === 5 ? "Segure a praça!" : "Eles voltaram com reforço");
  } else {
    G.queue = [{ type: "boss", elite: null, formation: "edge", interval: 0, event: null, pack: 0, bossKind: "touro" }];
    showBanner("TOURO BRAVO", "Quando ele baixar a cabeça, saia da frente!");
    AudioSys.roar();
  }
  if (!dynamicEventActive()) planDynamicEvent("legacy");
  updateHUD();
}
function startIntermission(nextWave) {
  G.waveActive = false;
  G.intermission = { t: HORDE.intermission, next: nextWave };
  updateHUD();
}

var SPAWN_POINTS = [
  { x: 800, y: 110 }, { x: 800, y: 1090 }, { x: 110, y: 600 }, { x: 1490, y: 600 },
  { x: 220, y: 160 }, { x: 1380, y: 160 }, { x: 220, y: 1040 }, { x: 1380, y: 1040 }
];
var spawnSeq = 0;
function spawnPosition(entry) {
  var p = G.player;
  spawnSeq++;
  if (entry.formation === "ring") { /* cerco: anel ao redor do jogador, longe o bastante p/ reagir */
    var a = spawnSeq * 2.39996; /* ângulo dourado: espalha sem repetir */
    var rad = 430 + (spawnSeq % 3) * 40;
    return { x: clampWorld(p.x + Math.cos(a) * rad, 30), y: clampWorldY(p.y + Math.sin(a) * rad, 30) };
  }
  if (entry.formation === "line") { /* muralha: linha no norte da praça */
    return { x: 620 + (spawnSeq % 3) * 180, y: 150 };
  }
  if (entry.formation === "flock") { /* revoada: entram voando pelo norte */
    return { x: 420 + (spawnSeq % 4) * 240, y: 110 };
  }
  var best = null, bestD = -1;
  for (var i = 0; i < SPAWN_POINTS.length; i++) {
    var sp = SPAWN_POINTS[(i + Math.floor(gameRandom() * SPAWN_POINTS.length)) % SPAWN_POINTS.length];
    var d = Math.hypot(sp.x - p.x, sp.y - p.y);
    if (d > 340 && d > bestD) { bestD = d; best = sp; }
  }
  if (!best) best = SPAWN_POINTS[0];
  return { x: best.x + (gameRandom() * 50 - 25), y: best.y + (gameRandom() * 50 - 25) };
}
function clampWorld(x, r) { return Math.max(WORLD.margin + r, Math.min(WORLD.w - WORLD.margin - r, x)); }
function clampWorldY(y, r) { return Math.max(WORLD.margin + r, Math.min(WORLD.h - WORLD.margin - r, y)); }

function spawnEnemy(type, opts) {
  opts = opts || {};
  var p = G.player;
  var entry = { type: type, elite: opts.elite || null, formation: opts.formation || "edge" };
  var pos = opts.x !== undefined ? { x: opts.x, y: opts.y } : spawnPosition(entry);
  if (type !== "carcara" && ENEMIES[type].arch !== "flyer" &&
      collides(pos.x, pos.y, ENEMIES[type].r)) {
    for (var tr = 0; tr < 16; tr++) {
      var ta = tr * 0.7, trad = 46 + tr * 14;
      var tx2 = clampWorld(pos.x + Math.cos(ta) * trad, 24);
      var ty2 = clampWorldY(pos.y + Math.sin(ta) * trad, 24);
      if (!collides(tx2, ty2, ENEMIES[type].r)) { pos = { x: tx2, y: ty2 }; break; }
    }
  }
  var B = ENEMIES[type], e = enemyPool.pop() || {};
  e.type = type; e.uid = ++enemyUid; e.elite = entry.elite;
  e.def = B; e.burrowed = false; e.zones = []; e.specialCd = undefined; e.arenaCd = undefined;
  e.bossKind = opts.bossKind || entry.bossKind || (type === "boss" ? "touro" : null);
  e.isHuntTarget = !!opts.huntTarget; e.huntName = opts.huntName || null;
  e.dynamicEventId = opts.dynamicEventId || null;
  e.dynamicEventRole = opts.dynamicEventRole || null;
  e.armorMult = ENEMIES[type].armor || 1;
  e.holdX = opts.holdX; e.holdY = opts.holdY;
  e.atkKind = null; e.cmdPhase = 1; e.plasmaCd = 2.4;
  e.gen = opts.gen || 0; e.variant = opts.variant || null;
  e.fuseT = 0; e.stumbleT = 0; e.chargeChain = 0; e.atkT = 0;
  e.summonsLeft = 3; e.guardsLeft = 2; e.splitDone = false; e.fuseDone = false;
  e.mode = "chase"; e.modeT = 0;
  e.targetKind = "player";
  if (G.mission && (G.mission.kind === "defend" || G.mission.kind === "escort") &&
      type !== "boss" && gameRandom() < 0.4) e.targetKind = "defense";
  if (e.dynamicEventId) e.targetKind = "player"; /* guarda de evento não ataca a estrutura da missão */
  if (type === "boss" && typeof BOSSES !== "undefined" && BOSSES[e.bossKind]) {
    var BD = BOSSES[e.bossKind];
    e.hp = e.maxHp = BD.hp; e.speed = BD.speed; e.dmg = BD.dmg; e.r = BD.r;
    e.atkRange = BD.atkRange; e.windupMax = BD.windup; e.cdMax = BD.cd;
  } else {
    e.hp = B.hp; e.maxHp = B.hp; e.speed = B.speed; e.dmg = B.dmg; e.r = B.r;
    e.atkRange = B.atkRange; e.windupMax = B.windup; e.cdMax = B.cd;
  }
  var scaleHp = 1, scaleDmg = 1;
  if (G.run) {
    var chDef = CHAPTERS[G.chapter - 1];
    if (chDef && type !== "boss") {
      scaleHp *= chDef.enemyHpMult || 1;
      scaleDmg *= chDef.enemyDmgMult || 1;
    }
    if (G.run.enemyMult) { scaleHp *= G.run.enemyMult; scaleDmg *= 1 + (G.run.enemyMult - 1) * 0.6; }
  }
  if (opts.hpMult) scaleHp *= opts.hpMult;
  scaleHp *= TWEAK.enemyHp;
  e.hp = e.maxHp = Math.round(e.hp * scaleHp);
  e.dmg = Math.round(e.dmg * scaleDmg);
  if (e.elite) {
    /* multiplicador do elite sobre os valores JÁ escalados (capítulo,
       desafio do dia e hpMult do nó): antes ele sobrescrevia a escala e o
       alvo da caça/guardião nascia bem mais fraco que o projetado */
    var M = ELITES[e.elite];
    e.hp = e.maxHp = Math.round(e.maxHp * M.hpMult);
    e.speed = B.speed * M.speedMult;
    e.dmg = Math.round(e.dmg * M.dmgMult);
    e.r = Math.round(B.r * M.scale);
  }
  e.mode = type === "boss" && e.bossKind === "carcRei" ? "circle" : "chase";
  e.modeT = type === "boss" && e.bossKind === "carcRei" ? 1.6 : 0;
  e.bossPhase = 1; e.diveCount = 0; e.featherZones = []; e.trail = []; e.breathT = 0;
  e.chargeCd = 2.2; e.chargeDx = 0; e.chargeDy = 0; e.chargeHit = false;
  e.enraged = false; e.lockAng = 0; e.strikeDx = 0; e.strikeDy = 0; e.strikeHit = false; e.hitStopT = 0;
  e.orbitDir = Math.random() < 0.5 ? -1 : 1;
  e.orbitT = 1.5 + Math.random() * 2; e.orbitT = 1.5 + Math.random() * 2.5;
  e.anchorX = undefined; e.anchorT = 0; e.detourT = 0; e.detourDir = 1; e.dustT = 0;
  e.phase = Math.random() * Math.PI * 2; e.buffT = 0; e.auraT = 0;
  e.summonCd = 3.2; e.fireTrailT = 0; e.fireTickT = 0; e.tornadoTickT = 0;
  e.burnT = 0; e.burnDps = 0; e.burnTickT = 0; e.slowT = 0; e.tempStunT = 0;
  e.alt = type === "carcara" || (B && B.arch === "flyer") ? 46
    : (e.bossKind === "carcRei" ? 78 : 0); e.diveX = 0; e.diveY = 0;
  if (type === "mut_bull") { /* geração/variante escalam os valores da tabela */
    var BV = BULL_VARIANTS[e.variant] || {};
    e.hp = e.maxHp = Math.max(18, Math.round(e.maxHp *
      Math.pow(BULL_SPLIT.hpMultPerGen, e.gen) * (BV.hpMult || 1)));
    e.speed = (B.speed + BULL_SPLIT.speedAddPerGen * e.gen) * (BV.speedMult || 1);
    e.r = Math.max(14, B.r - BULL_SPLIT.radiusSubPerGen * e.gen + (BV.radiusAdd || 0));
    e.dmg = Math.max(8, B.dmg - BULL_SPLIT.dmgSubPerGen * e.gen);
    if (BV.armor) e.armorMult = BV.armor;
  }
  e.x = pos.x; e.y = pos.y;
  if (type === "boss") { e.x = opts.x !== undefined ? opts.x : 800; e.y = opts.y !== undefined ? opts.y : 300; }
  e.facing = Math.atan2(p.y - e.y, p.x - e.x);
  e.walk = Math.random() * 6; e.flash = 0; e.kx = 0; e.ky = 0;
  e.state = "spawn"; e.stateT = 0.45; e.atkCd = 0.6; e.hitWall = false; e.dead = false;
  animSpawnPop(e, animKeyForEnemy(e)); /* surge com pop elástico (visual) */
  G.enemies.push(e);
  if (type === "boss") {
    G.boss = e; ui.bossWrap.classList.remove("hidden");
    if (typeof padRumble === "function") padRumble("boss");
    ui.bossName.textContent = (typeof BOSSES !== "undefined" && BOSSES[e.bossKind])
      ? BOSSES[e.bossKind].name.toUpperCase() : "TOURO BRAVO";
  }
  if (typeof ecoInitEnemy === "function") ecoInitEnemy(e, opts);
  if (e.isHuntTarget) floater(e.x, e.y - e.r - 44, "◎ " + (e.huntName || "Alvo marcado"), "#ffd166", 16);
  burst(e.x, e.y, 12, ["#c9a06b", "#a97e4c", "#e2c491"], 90, 0.5, 4);
  fxSpawn(e);
  if (e.elite) floater(e.x, e.y - e.r - 30, ELITES[e.elite].icon + " " + ELITES[e.elite].name,
    ELITES[e.elite].color, 15);
  updateHUD();
  return e;
}

function waveCleared() {
  G.waveActive = false;
  if (G.node) { nodeWaveCleared(); return; }
  if (G.wave >= 6) cancelDynamicEvent("onda principal concluída");
  if (G.wave >= 6) { endGame(true); return; }
  if (G.wave === 3) { /* Seu Firmino monta a banca no respiro da onda 3 */
    dropWaveRewards(G.wave);
    openMerchant(4);
    return;
  }
  if (G.wave === 2 || G.wave === 5) {
    if (G.pendingMissionRelic) { G.pendingMissionRelic = false; G.relicQueue = 1; }
    openRelics(); return;
  }
  if (G.pendingMissionRelic && G.wave !== 3) {
    /* relíquia de missão secundária entregue no respiro, sem interromper */
    G.pendingMissionRelic = false;
    dropWaveRewards(G.wave);
    openRelics(); return;
  }
  /* ondas 1, 3 e 4: moedas e cura caem no chão + respiro de 5s */
  dropWaveRewards(G.wave);
  showBanner("ONDA " + G.wave + " VENCIDA!",
    "Pegue as moedas e a cura — respiro de " + HORDE.intermission + "s");
  AudioSys.relic();
  startIntermission(G.wave + 1);
}
function dropWaveRewards(wave) {
  var p = G.player, i;
  var coins = 7 + wave * 3;
  for (i = 0; i < coins; i++) {
    var a = (i / coins) * Math.PI * 2 + Math.random() * 0.5;
    var rad = 70 + Math.random() * 90;
    addPickup("coin", clampWorld(p.x + Math.cos(a) * rad, 16), clampWorldY(p.y + Math.sin(a) * rad, 16), 1);
  }
  addPickup("heal", clampWorld(p.x + 40, 16), clampWorldY(p.y - 60, 16), HORDE.healAmount);
  if (wave >= 3) addPickup("heal", clampWorld(p.x - 90, 16), clampWorldY(p.y + 50, 16), HORDE.healAmount);
}
function addPickup(kind, x, y, value) {
  if (G.pickups.length > 90) return;
  G.pickups.push({ kind: kind, x: x, y: y, value: value, t: Math.random() * 6, life: 26, age: 0 });
}
/* Escolha de relíquia (Fase 3): 3 opções com família/raridade/conjunto,
   1 troca grátis por escolha (depois 15 moedas), banir tira a relíquia da
   run e sorteia outra no lugar, pular rende moedas. Pool vazio não trava. */
function openRelics() {
  G.state = "relic";
  setControls(false);
  ui.map.classList.add("hidden");
  var healAmt = (G.node || G.startRelicPending) ? 0 : BALANCE.healBetweenWaves;
  if (!(G.run && G.run.healMult)) {} else healAmt = Math.round(healAmt * G.run.healMult);
  if (healAmt > 0) {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + healAmt);
    floater(G.player.x, G.player.y - 40, "+" + healAmt + " de vida", "#7dd87d", 17);
    fxHealWave();
  }
  updateHUD();
  ui.relicKicker.textContent = G.startRelicPending
    ? "RELÍQUIA DE PARTIDA · DESBLOQUEIO DA POEIRA"
    : G.node
    ? nodeTitle(G.node) + " VENCIDO · ESCOLHA DA BUILD"
    : "ONDA " + G.wave + " VENCIDA" + (G.wave === 5 ? " · DEPOIS, SEU FIRMINO E O CHEFE" : "");
  G.relicChoice = { picks: drawRelicOptions(3),
    freeRerolls: 1 + ((typeof runMeta === "function" && runMeta("troca")) ? 1 : 0) };
  renderRelicChoice();
  ui.relic.classList.remove("hidden");
  if (typeof updateScrollHints === "function")
    requestAnimationFrame(updateScrollHints);
}
function renderRelicChoice() {
  var ch = G.relicChoice;
  ui.relicGrid.innerHTML = "";
  if (!ch.picks.length) {
    ui.relicGrid.innerHTML = "<p class='sub'>Não sobrou relíquia nova para oferecer — " +
      "pule e fique com as moedas.</p>";
  }
  ch.picks.forEach(function (opt, idx) {
    var info = optionInfo(opt);
    var wrap = document.createElement("div");
    var b = document.createElement("button");
    b.type = "button"; b.className = "relic-card";
    b.style.borderColor = info.color;
    b.innerHTML = cardIco(info.icon) + "<h3>" + info.name + "</h3><p>" + info.desc + "</p>" +
      "<div class='relic-meta'>" + info.meta.map(function (m, mi) {
        return "<span style='color:" + info.metaColors[mi] + "'>" + m + "</span>";
      }).join("") + "</div><div class='set-line'>" + info.setTxt + "</div>";
    b.addEventListener("click", function () { chooseRelicOption(opt); });
    wrap.appendChild(b);
    if (opt.kind === "relic") {
      var ban = document.createElement("button");
      ban.type = "button"; ban.className = "ban-btn";
      ban.textContent = "Banir " + info.name + " desta partida";
      ban.addEventListener("click", function () {
        G.build.banned.push(opt.id);
        AudioSys.denied();
        var fresh = drawRelicOptions(3).filter(function (o) {
          return !ch.picks.some(function (p2) { return p2.id === o.id && p2.kind === o.kind; });
        });
        if (fresh.length) ch.picks[idx] = fresh[0];
        else ch.picks.splice(idx, 1);
        renderRelicChoice();
      });
      wrap.appendChild(ban);
    }
    ui.relicGrid.appendChild(wrap);
  });
  var rerollBtn = $("relicRerollBtn"), skipBtn = $("relicSkipBtn");
  var skipReward = SHOP.skipReward +
    ((typeof runMeta === "function" && runMeta("mochila")) ? 15 : 0);
  rerollBtn.innerHTML = uiIco("fusao", "", "↻") + (ch.freeRerolls > 0
    ? "Trocar as 3 (" + ch.freeRerolls + " grátis)"
    : "Trocar as 3 (" + SHOP.rerollRelicPrice + " moedas)");
  rerollBtn.disabled = ch.freeRerolls <= 0 && G.coins < SHOP.rerollRelicPrice;
  skipBtn.innerHTML = uiIco("moeda", "", "●") + "Pular e ganhar " + skipReward + " moedas";
  ui.relicCoins.innerHTML = uiIco("moeda", "", "●") + "SUAS MOEDAS: " + G.coins;
}
function closeRelicChoice(nextLabel) {
  ui.relic.classList.add("hidden");
  G.relicChoice = null;
  if (G.afterRelic === "explore") {
    G.afterRelic = null;
    G.state = "playing";
    setControls(true);
    showBanner("EXPLORAÇÃO", nextLabel || ("O mapa continua aberto — " +
        (typeof exploreCurrentMapName === "function" ? exploreCurrentMapName() : "")));
    updateHUD();
    return;
  }
  if (G.afterRelic === "mapStart") {
    G.afterRelic = null; G.startRelicPending = false;
    if (typeof persistRunSnapshot === "function") persistRunSnapshot();
    openMap("Relíquia de partida na build. Escolha o primeiro nó.");
    return;
  }
  if (G.afterRelic === "map") {
    if (G.relicQueue > 0) { /* relíquia extra de missão/opcional em fila */
      G.relicQueue--;
      openRelics(); return;
    }
    G.afterRelic = null;
    if (typeof persistRunSnapshot === "function") persistRunSnapshot();
    advanceAfterNode(); return;
  }
  if (G.relicQueue > 0 && !G.node) {
    G.relicQueue--;
    openRelics(); return;
  }
  if (G.wave === 5) { openMerchant(6); return; }
  G.state = "playing";
  setControls(true);
  showBanner("RESPIRO", nextLabel || "A próxima onda vem aí");
  startIntermission(G.wave + 1);
  updateHUD();
}
function chooseRelicOption(opt) {
  AudioSys.init(); AudioSys.relic();
  if (typeof padRumble === "function") padRumble("collect");
  var info = optionInfo(opt);
  takeOption(opt);
  burst(G.player.x, G.player.y - 10, 22, ["#ffd166", "#57c7b8", "#fff3dd"], 130, 0.7, 4);
  fxRelic(opt.kind === "relic" ? opt.id : "blessing");
  floater(G.player.x, G.player.y - 48, info.name, info.color, 17);
  closeRelicChoice(info.name + " na build!");
}
$("relicRerollBtn").addEventListener("click", function () {
  var ch = G.relicChoice;
  if (!ch) return;
  if (ch.freeRerolls > 0) ch.freeRerolls--;
  else if (!spendCoins(SHOP.rerollRelicPrice)) { AudioSys.denied(); return; }
  G.build.rerollsUsed++;
  AudioSys.coin();
  ch.picks = drawRelicOptions(3);
  renderRelicChoice();
  updateHUD();
});
$("relicSkipBtn").addEventListener("click", function () {
  if (!G.relicChoice) return;
  var skipReward = SHOP.skipReward +
    ((typeof runMeta === "function" && runMeta("mochila")) ? 15 : 0);
  gainCoins(skipReward);
  AudioSys.coin();
  floater(G.player.x, G.player.y - 48, "+" + skipReward + " moedas", "#ffd166", 16);
  closeRelicChoice("Moedas guardadas para Seu Firmino");
});

/* Comerciante (Fase 3): Seu Firmino, mascate original da fronteira. Aparece
   após a onda 3 e após a relíquia da onda 5 (antes do chefe). Vende 3
   relíquias/evoluções/fusão com preço por raridade, cura, troca a banca por
   moedas; sair sem comprar é sempre possível. Preços em SHOP/RARITIES. */
function openMerchant(nextWave) {
  G.state = "merchant";
  G.merchantNext = nextWave;
  setControls(false);
  ui.map.classList.add("hidden");
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + 10);
  $("merchantKicker").textContent = G.node
    ? "SEU FIRMINO · BANCA NO CAMINHO" : nextWave >= 6
    ? "SEU FIRMINO · ÚLTIMA BANCA ANTES DO TOURO" : "SEU FIRMINO · MASCATE DA FRONTEIRA";
  var greet = (typeof charDef === "function") ? charDef(G.build.character).firmino : "“Chega mais, viajante! ";
  if (typeof exploreActive !== "undefined" && exploreActive)
    $("merchantKicker").textContent = "SEU FIRMINO · CARAVANA DA EXPLORAÇÃO";
  ui.merchantSay.innerHTML = (typeof exploreActive !== "undefined" && exploreActive)
    ? greet + "A caravana cruza " +
      (typeof exploreCurrentMapName === "function" ? exploreCurrentMapName() : "o mapa") +
      " o dia todo. Compra com calma, " +
      "descansa a vista — <b>sem fiado, mas com conversa</b>.”"
    : G.node
    ? greet + "Chegou pelo mapa? Então merece ver a banca. Relíquia boa, cura " +
      "caprichada e preço de fronteira: <b>sem fiado, mas com conversa</b>.”"
    : nextWave >= 6
    ? greet + "O Touro Bravo já está bufando ali adiante. <b>Leva o que falta</b> — " +
      "depois dele eu não vendo fiado nem para compadre.”"
    : greet + "Sobreviveu à terceira onda? Então merece ver a banca. Relíquia boa, cura " +
      "caprichada e preço de fronteira: <b>sem fiado, mas com conversa</b>.”";
  G.merchantOffers = drawRelicOptions(3).map(function (o) { return { opt: o, sold: false }; });
  G.merchantItems = drawMerchantItems();
  renderMerchant();
  ui.merchant.classList.remove("hidden");
  if (typeof updateScrollHints === "function")
    requestAnimationFrame(updateScrollHints);
  AudioSys.talk();
}
/* 2 consumíveis por banca (estoque de 1 cada), sorteados sem repetir */
function drawMerchantItems() {
  var ids = CONSUMABLE_IDS.slice(), picks = [];
  while (picks.length < 2 && ids.length) {
    var id = ids.splice(Math.floor(gameRandom() * ids.length), 1)[0];
    picks.push({ id: id, sold: false });
  }
  return picks;
}
function merchantPrice(base) {
  return (typeof runMeta === "function" && runMeta("desconto"))
    ? Math.max(1, Math.round(base * 0.8)) : base;
}
function renderMerchant() {
  ui.merchantGrid.innerHTML = "";
  if (!G.merchantOffers.length)
    ui.merchantGrid.innerHTML = "<p class='sub'>A banca esvaziou — só restou a conversa.</p>";
  G.merchantOffers.forEach(function (offer) {
    var info = optionInfo(offer.opt);
    var price = merchantPrice(info.price);
    var b = document.createElement("button");
    b.type = "button"; b.className = "relic-card";
    b.style.borderColor = info.color;
    b.disabled = offer.sold || G.coins < price;
    b.innerHTML = cardIco(info.icon) + "<h3>" + info.name + "</h3><p>" + info.desc + "</p>" +
      "<div class='relic-meta'>" + info.meta.map(function (m, mi) {
        return "<span style='color:" + info.metaColors[mi] + "'>" + m + "</span>";
      }).join("") + "</div><div class='set-line'>" + info.setTxt + "</div>" +
      "<span class='price-tag'>" + (offer.sold ? "VENDIDO"
        : (price < info.price ? info.price + " → " + price : price) + " moedas") + "</span>";
    b.addEventListener("click", function () {
      if (offer.sold || !spendCoins(price)) { AudioSys.denied(); return; }
      offer.sold = true;
      takeOption(offer.opt);
      AudioSys.buy();
      floater(G.player.x, G.player.y - 48, info.name, info.color, 17);
      burst(G.player.x, G.player.y - 10, 18, ["#ffd166", "#e8a13a"], 110, 0.6, 4);
      renderMerchant();
      updateHUD();
    });
    ui.merchantGrid.appendChild(b);
  });
  (G.merchantItems || []).forEach(function (offer) {
    var def = CONSUMABLES[offer.id];
    var price = merchantPrice(def.price);
    var full = itemCount(offer.id) >= def.cap;
    var b = document.createElement("button");
    b.type = "button"; b.className = "relic-card";
    b.style.borderColor = def.color;
    b.disabled = offer.sold || full || G.coins < price;
    b.innerHTML = uiIco(def.id, "card-ico", def.icon) +
      "<h3>" + def.name + "</h3><p>" + def.desc + "</p>" +
      "<div class='relic-meta'><span style='color:" + def.color + "'>Consumível</span>" +
      "<span>uso único</span></div>" +
      "<div class='set-line'>Na mochila: " + itemCount(offer.id) + "/" + def.cap +
      " · toque no slot, Q ou L3 usa</div>" +
      "<span class='price-tag'>" + (offer.sold ? "VENDIDO"
        : full ? "MOCHILA CHEIA"
        : (price < def.price ? def.price + " → " + price : price) + " moedas") + "</span>";
    b.addEventListener("click", function () {
      if (offer.sold || itemCount(offer.id) >= def.cap ||
          !spendCoins(price)) { AudioSys.denied(); return; }
      offer.sold = true;
      addItem(offer.id, 1);
      AudioSys.buy();
      floater(G.player.x, G.player.y - 48,
        def.icon + " " + def.name + " na mochila", def.color, 16);
      burst(G.player.x, G.player.y - 10, 14, [def.color, "#fff3dd"], 100, 0.55, 4);
      renderMerchant();
      updateHUD();
    });
    ui.merchantGrid.appendChild(b);
  });
  var healBtn = $("merchantHealBtn"), rerollBtn = $("merchantRerollBtn");
  healBtn.innerHTML = uiIco("coracao", "", "♥") + "Cura caprichada +" + SHOP.healAmount + " (" + merchantPrice(SHOP.healPrice) + " moedas)";
  healBtn.disabled = G.coins < merchantPrice(SHOP.healPrice) || G.player.hp >= G.player.maxHp;
  rerollBtn.innerHTML = uiIco("fusao", "", "↻") + "Trocar a banca (" + merchantPrice(SHOP.rerollPrice) + " moedas)";
  rerollBtn.disabled = G.coins < merchantPrice(SHOP.rerollPrice);
  ui.merchantCoins.innerHTML = uiIco("moeda", "", "●") + "SUAS MOEDAS: " + G.coins;
}
$("merchantHealBtn").addEventListener("click", function () {
  if (!spendCoins(merchantPrice(SHOP.healPrice))) { AudioSys.denied(); return; }
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + SHOP.healAmount);
  AudioSys.buy(); fxHealWave();
  floater(G.player.x, G.player.y - 44, "+" + SHOP.healAmount + " de vida", "#7dd87d", 17);
  renderMerchant(); updateHUD();
});
$("merchantRerollBtn").addEventListener("click", function () {
  if (!spendCoins(merchantPrice(SHOP.rerollPrice))) { AudioSys.denied(); return; }
  G.build.rerollsUsed++;
  AudioSys.coin();
  G.merchantOffers = drawRelicOptions(3).map(function (o) { return { opt: o, sold: false }; });
  G.merchantItems = drawMerchantItems();
  renderMerchant(); updateHUD();
});
$("merchantLeaveBtn").addEventListener("click", function () {
  ui.merchant.classList.add("hidden");
  if (G.afterMerchant === "explore") {
    G.afterMerchant = null;
    G.state = "playing";
    setControls(true);
    showBanner("CARAVANA", "Seu Firmino segue pela estrada");
    updateHUD();
    return;
  }
  if (G.afterMerchant === "map") { G.afterMerchant = null; completeChoiceNode("Você saiu da banca do Seu Firmino e seguiu viagem."); return; }
  G.state = "playing";
  setControls(true);
  showBanner(G.merchantNext >= 6 ? "PREPARE-SE..." : "RESPIRO",
    G.merchantNext >= 6 ? "O Touro Bravo se aproxima" : "A onda " + G.merchantNext + " vem aí");
  startIntermission(G.merchantNext);
  updateHUD();
});

function fmtTime(s) {
  var m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return m + ":" + (ss < 10 ? "0" : "") + ss;
}
function endGame(won, reason) {
  /* exploração nunca encerra run: morte volta ao descanso (exploreOnDeath) */
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreOnDeath === "function") { exploreOnDeath(); return; }
  cancelDynamicEvent(won ? "run vencida" : "run encerrada", true);
  if (typeof clearTempWeapons === "function") clearTempWeapons(true);
  /* Fase 4: relíquia de missão não entregue vira moedas declaradas */
  G.missionRelicConverted = 0;
  if (G.pendingMissionRelic) {
    G.pendingMissionRelic = false;
    G.missionRelicConverted = gainCoins(MISSION_RULES.relicFallbackCoins);
  }
  G.endWon = !!won;
  G.state = won ? "victory" : "defeat";
  setControls(false);
  ui.bossWrap.classList.add("hidden");
  ui.defenseWrap.classList.add("hidden");
  ui.map.classList.add("hidden"); ui.choice.classList.add("hidden"); ui.result.classList.add("hidden");
  var score = computeScore(won);
  G.score = score;
  var dailyLine = "";
  if (G.run && G.run.mode === "daily") {
    var best = saveDailyBest(score);
    dailyLine = " Desafio do dia: " + score + " pontos · melhor pontuação de hoje neste aparelho: " + best + ".";
  }
  var campRun = G.run && G.run.campaignMap ? campaignMap(G.run.campaignMap) : null;
  $("endKicker").textContent = campRun
    ? (won ? "MAPA " + campRun.idx + " DE 15 VENCIDO" : "O MAPA " + campRun.idx + " VENCEU DESTA VEZ")
    : won ? "A FRONTEIRA ESTÁ ABERTA" : "A FRONTEIRA VENCEU DESTA VEZ";
  $("endTitle").textContent = won ? "VITÓRIA!" : "VOCÊ CAIU";
  $("endText").textContent = (campRun && won
    ? campRun.boss + " caiu e " + campRun.name + " ficou para trás, com a arena transformada pela luta." +
      (G.campaignReward && G.campaignReward.next
        ? " Mapa " + G.campaignReward.next + " desbloqueado: " +
          campaignMap(G.campaignReward.next).name + " — abra a CAMPANHA no menu."
        : " Era o último mapa: a Fortaleza do Fim silenciou. Campanha completa!")
    : campRun
      ? (reason || campRun.boss + " segue dono de " + campRun.name +
          ". O progresso da campanha fica salvo — tente outra rota e outra build.")
      : won
        ? "O Carcará-Rei perdeu o céu, a Boitatá apagou na mata e o caminho entre os dois lados está aberto. Dona Cida já pôs a água do mate para ferver. A campanha de 15 mapas espera no menu."
        : (reason || "Os bichos seguem donos do caminho... por enquanto. Levante, ajuste o lenço e tente outra rota.")) + dailyLine;
  $("statKills").textContent = G.kills;
  $("statTime").textContent = fmtTime(G.time);
  $("statWave").textContent = G.run ? String(G.run.completed.length)
    : (G.wave >= 6 ? "Chefe" : Math.max(1, G.wave) + "/5");
  $("statWaveLabel").textContent = G.run ? "Nós vencidos" : "Onda";
  $("statCoins").textContent = G.coins;
  $("statTornado").textContent = G.tornadoKills;
  $("statElites").textContent = G.eliteKills;
  $("statScore").textContent = score;
  $("endRelics").textContent = G.run
    ? (G.run.campaignMap
        ? "Campanha · mapa " + G.run.campaignMap + " de 15 · " +
          campaignMap(G.run.campaignMap).name
        : "Capítulo " + G.chapter) +
      " · " + (G.node ? nodeTitle(G.node) : "mapa") +
      (G.run.mode === "daily" ? " · Desafio do dia (" + G.run.modifiers.map(function(m){return m.name;}).join(" + ") + ")"
        : G.run.mode === "campaign" ? " · Campanha" : " · Run normal (prólogo)")
    : "";
  $("endBuild").innerHTML = buildSummaryHTML();
  var endMissionHTML = typeof missionSummaryHTML === "function"
    ? missionSummaryHTML(null) : "";
  $("endMissions").innerHTML = endMissionHTML
    ? endMissionHTML +
      (G.missionRelicConverted
        ? "<br>Relíquia de missão não entregue virou +" +
          G.missionRelicConverted + " moedas."
        : "")
    : (G.missionRelicConverted
        ? "Relíquia de missão não entregue virou +" +
          G.missionRelicConverted + " moedas."
        : "");
  if (typeof recordRunEnd === "function") recordRunEnd(won, score);
  $("endMeta").textContent = (typeof SAVE !== "undefined" && SAVE)
    ? "✦ +" + (G.dustRun || 0) + " DE POEIRA NESTA RUN · SALDO " + SAVE.meta.dust +
      ((G.newAchievements && G.newAchievements.length)
        ? " · " + G.newAchievements.length + " CONQUISTA(S) NOVA(S)" : "")
    : "";
  ui.end.classList.remove("hidden");
  if (typeof updateScrollHints === "function") updateScrollHints();
  if (won) { AudioSys.win(); fxVictory(); } else { AudioSys.lose(); fxDefeat(); }
}

function togglePause() {
  /* mapa de exploração aberto: pausar/despausar fecha o mapa */
  if (typeof exploreMapOpen !== "undefined" && exploreMapOpen &&
      typeof exploreCloseMap === "function") { exploreCloseMap(); return; }
  /* mapa-consulta do controle (⧉) aberto: pausar/despausar fecha a consulta */
  if (typeof PAD !== "undefined" && PAD.mapView) { padCloseMapView(true); return; }
  if (G.state === "playing") {
    G.state = "paused"; $("buildSummary").innerHTML = buildSummaryHTML();
    if (typeof explorePauseSync === "function") explorePauseSync();
    ui.pause.classList.remove("hidden"); setControls(false);
  } else if (G.state === "paused") {
    G.state = "playing"; ui.pause.classList.add("hidden"); setControls(true);
  }
}
document.addEventListener("visibilitychange", function () {
  if (document.hidden && G && G.state === "playing") togglePause();
});

