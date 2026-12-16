"use strict";
/* =====================================================================
   COLHEITA ESTILO ARENA — rodada "parecido com arena mobile" (método e
   sensação apenas: nenhuma arte, personagem, mapa, nome ou marca de
   outro jogo; identidade Fronteira Vermelha, arte e código nossos).
   A Colheita vira partida de arena de verdade:
   1) mapa fechado e simétrico (180°) em paisagem, chão quadriculado
      vivo, paredes altas com face lateral e sombra, CAPIM ALTO que
      esconde quem está dentro, mina de cristais no centro soltando
      cristal a cada poucos segundos, bases nos lados;
   2) controles de arena: joystick move; ATAQUE arrastado mostra a mira
      (setor/linha de alcance) e soltar atira, toque rápido = auto-mira
      no rival mais perto; SUPER grande carrega ACERTANDO, brilha cheia,
      arrastar mostra a área e soltar solta; esquiva continua. Teclado
      (mouse mira, clique ataca, L super) e Xbox (analógico direito
      mira, X/RT ataca, Y/RB super) equivalentes;
   3) personagens maiores e chunky na arena, sombra marcada, anel de
      facção, vida+nome em barra grossa, dano grande que pula, morte
      com explosão de partículas e RENASCIMENTO na base em 3s (caiu =
      espalha os cristais, não acaba a partida);
   4) cara de partida: tela VS, contagem 3-2-1, placar grande no topo,
      avisos centrais curtos, VITÓRIA/DERROTA grande com recompensa,
      apito/contagem/vitória sintetizados;
   5) time rival com papéis vindos da base deles: atirador que mantém
      distância e telegrafa a mira, tanque lento de pancada em área,
      flanqueador rápido que vem pelo capim, investidor e vespa depois;
      dificuldade sobe com o tempo;
   6) leitura geral: telegrafia de mira dos atiradores também nos nós.
   Run clássica/campanha/exploração/save/valores: preservados — tudo
   aqui só vale com a Colheita ativa (guardas em cada encaixe).
   ===================================================================== */
var ARENA = { x: 110, y: 170, w: 1380, h: 860, cx: 800, cy: 600,
  baseYou: { x: 255, y: 600 }, baseFoe: { x: 1345, y: 600 } };
var ARENA_BUSHES = [
  { x: 580, y: 238, w: 200, h: 80 }, { x: 820, y: 882, w: 200, h: 80 },
  { x: 580, y: 882, w: 200, h: 80 }, { x: 820, y: 238, w: 200, h: 80 },
  { x: 210, y: 380, w: 150, h: 90 }, { x: 1240, y: 730, w: 150, h: 90 },
  { x: 210, y: 730, w: 150, h: 90 }, { x: 1240, y: 380, w: 150, h: 90 },
  { x: 620, y: 478, w: 110, h: 64 }, { x: 870, y: 658, w: 110, h: 64 },
  { x: 620, y: 658, w: 110, h: 64 }, { x: 870, y: 478, w: 110, h: 64 }
];
var ARENA_ROLES = {
  atirador:    { type: "slinger", name: "Atirador",    hp: 56,  speed: 152, dmg: 11, r: 16, scale: 1.34 },
  tanque:      { type: "brute",   name: "Tanque",      hp: 205, speed: 94,  dmg: 18, r: 24, scale: 1.42 },
  flanqueador: { type: "dog",     name: "Flanqueador", hp: 50,  speed: 208, dmg: 10, r: 15, scale: 1.34 },
  investidor:  { type: "boar",    name: "Investidor",  hp: 88,  speed: 138, dmg: 14, r: 18, scale: 1.36 },
  vespa:       { type: "wasp",    name: "Vespa",       hp: 38,  speed: 218, dmg: 8,  r: 13, scale: 1.3 }
};
var arenaAim = { active: false, kind: null, id: null, ang: 0, dist: 0,
  startX: 0, startY: 0, startT: 0, dragged: false, holdFired: false };
var arenaMouse = { x: 0, y: 0, seen: false, down: false };
var arenaSavedZoom = null, arenaFlashTimer = null;

function arenaOn() { return colheitaActive(); }
function arenaC() { return G && G.colheita; }
function arenaInBush(x, y) {
  for (var i = 0; i < ARENA_BUSHES.length; i++) {
    var b = ARENA_BUSHES[i];
    if (x > b.x + 6 && x < b.x + b.w - 6 && y > b.y + 8 && y < b.y + b.h - 4)
      return b;
  }
  return null;
}
function arenaPlayerHidden() {
  var c = arenaC(), p = G.player;
  return !!(c && !p.dead && c.playerRevealT <= 0 && arenaInBush(p.x, p.y));
}
function arenaEnemyHidden(e) {
  var c = arenaC(), p = G.player;
  if (!c || e.dead || e.state === "spawn") return false;
  if (e.revealT > 0 || e.state === "windup" || e.state === "strike") return false;
  if (!arenaInBush(e.x, e.y)) return false;
  return Math.hypot(e.x - p.x, e.y - p.y) > 205;
}
function arenaVisibleEnemies() {
  return G.enemies.filter(function (e) {
    return !e.dead && e.state !== "spawn" && !arenaEnemyHidden(e);
  });
}
function arenaNearestEnemy(maxDist) {
  var p = G.player, best = null, bestD = maxDist;
  arenaVisibleEnemies().forEach(function (e) {
    var d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bestD) { bestD = d; best = e; }
  });
  return best;
}
function arenaWeaponRange() {
  var W = WEAPONS[G.player.weapon];
  return W.kind === "ranged" ? W.range : G.player.atkRange + 14;
}

/* ---------- sons da partida (sintetizados, sem sample) ---------- */
function arenaWhistle(long) {
  if (!AudioSys.ctx || AudioSys.muted) return;
  var n = long ? 7 : 3;
  for (var i = 0; i < n; i++) {
    (function (i) {
      setTimeout(function () {
        AudioSys.tone(i % 2 ? 2350 : 2050, 0.09, "square", 0.028);
      }, i * 62);
    })(i);
  }
  if (AudioSys.noise) AudioSys.noise(long ? 0.5 : 0.22, 0.02, 3200);
}
function arenaCountBeep(final) {
  AudioSys.tone(final ? 1320 : 880, final ? 0.34 : 0.16, "square", 0.05,
    final ? 1760 : null);
}
function arenaSuperReadySound() {
  [880, 1174, 1568].forEach(function (f, i) {
    setTimeout(function () { AudioSys.tone(f, 0.16, "triangle", 0.055); }, i * 70);
  });
}

/* ---------- aviso curto: pilula sob o placar; so a contagem
   3-2-1/VAI (fora do combate ativo) fica central e grande ---------- */
function arenaFlash(main, sub, ms) {
  var el = $("arenaFlash");
  if (!el) return;
  el.classList.toggle("flash-count", /^[0-9]$/.test(main) || main === "VAI!");
  el.innerHTML = main + (sub ? "<small>" + sub + "</small>" : "");
  el.classList.add("show");
  if (arenaFlashTimer) clearTimeout(arenaFlashTimer);
  arenaFlashTimer = setTimeout(function () {
    el.classList.remove("show");
  }, ms || 1500);
}

/* ---------- construção da arena (simétrica, bases, mina) ---------- */
function arenaBuildObstacles() {
  obstacles = [];
  var A = ARENA;
  /* perímetro alto */
  addOb("arenaFence", A.x, A.y, A.w, 38);
  addOb("arenaFence", A.x, A.y + A.h - 38, A.w, 38);
  addOb("arenaFence", A.x, A.y, 38, A.h);
  addOb("arenaFence", A.x + A.w - 38, A.y, 38, A.h);
  function wall(x, y, w, h) { addOb("arenaWall", x, y, w, h); }
  function rot(x, y, w, h) { return [1600 - x - w, 1200 - y - h, w, h]; }
  function pair(x, y, w, h) {
    wall(x, y, w, h);
    var r = rot(x, y, w, h); wall(r[0], r[1], r[2], r[3]);
  }
  pair(700, 300, 44, 180);          /* gargalo central norte/sul */
  pair(430, 392, 200, 44);          /* paredes das pistas */
  pair(430, 764, 200, 44);
  pair(330, 300, 64, 64);           /* blocos perto das bases */
  pair(330, 836, 64, 64);
  pair(600, 564, 56, 72);           /* cobertura ao lado da mina */
  /* mina de cristais no centro (indestrutível) */
  addOb("arenaMine", 762, 562, 76, 76);
  /* caixas e barris destrutíveis (cobertura que some) */
  [[500, 520], [500, 626]].forEach(function (pt) {
    addOb("crate", pt[0], pt[1], 54, 54);
    var r = rot(pt[0], pt[1], 54, 54); addOb("crate", r[0], r[1], 54, 54);
  });
  [[640, 820], [640, 340]].forEach(function (pt) {
    addOb("barrel", pt[0], pt[1], 40, 40);
    var r = rot(pt[0], pt[1], 40, 40); addOb("barrel", r[0], r[1], 40, 40);
  });
  /* árvores chunky nos cantos internos */
  [[232, 272], [232, 896]].forEach(function (pt) {
    addOb("tree", pt[0], pt[1], 26, 22);
    var r = rot(pt[0], pt[1], 26, 22); addOb("tree", r[0], r[1], 26, 22);
  });
  buildObstacleGrid();
}

function arenaSetCamera() {
  if (arenaSavedZoom === null) arenaSavedZoom = CAMERA.userZoom;
  var target = window.innerHeight > window.innerWidth ? 0.64 : 0.94;
  CAMERA.userZoom = Math.max(CAMERA.minUser,
    Math.min(CAMERA.maxUser, target / camPresetZoom()));
  CAMERA.target = camTargetZoom();
}
function arenaRestoreCamera() {
  if (arenaSavedZoom !== null) {
    CAMERA.userZoom = arenaSavedZoom;
    arenaSavedZoom = null;
    CAMERA.target = camTargetZoom();
  }
}
function arenaSetModeUI(on) {
  document.body.classList.toggle("arena-mode", !!on);
  if (!on) document.body.classList.remove("arena-intro");
  var lbl = ui.btnAbility.querySelector(".tbtn-label");
  if (lbl) lbl.textContent = on ? "SUPER" : "HABIL.";
  ui.btnAbility.classList.toggle("super-ready", false);
  if (!on) {
    $("vsScreen").classList.remove("show");
    $("respawnCount").classList.remove("show");
    $("arenaFlash").classList.remove("show");
    $("holdCount").classList.add("hidden");
  }
}

/* ---------- partida: início com VS + contagem ---------- */
var _arenaStartColheita = startColheita;
startColheita = function (buildChoice) {
  _arenaStartColheita(buildChoice);
  var c = arenaC(), p = G.player;
  if (typeof setScene === "function") setScene("praca_estrada", "dia", 7);
  arenaBuildObstacles();
  groundCache = null;
  p.x = ARENA.baseYou.x; p.y = ARENA.baseYou.y; p.facing = 0;
  p.abilityCd = 0;
  c.mine = { x: ARENA.cx, y: ARENA.cy };
  c.mineT = 4.5;
  c.crystals = [colheitaCrystal(800, 486), colheitaCrystal(800, 714)];
  c.phase = "intro";            /* intro -> play -> end */
  c.introT = 3.55; c.introStep = -1;
  c.superCharge = 0; c.deaths = 0; c.respawnT = 0; c.wasDead = false;
  c.spawnT = 999; c.spawnSeq = 0; c.playerRevealT = 0;
  c.lastKnown = { x: p.x, y: p.y };
  c.announcedHold = false; c.announcedFull = false;
  /* time rival inicial já em campo na base deles (tela VS mostra quem é) */
  arenaSpawnRival("atirador", 0);
  arenaSpawnRival("flanqueador", 1);
  arenaSpawnRival("tanque", 2);
  G.enemies.forEach(function (e) { e.state = "chase"; e.stateT = 0; });
  arenaSetCamera();
  arenaSetModeUI(true);
  var charName = (typeof charDef === "function")
    ? charDef(G.build.character).name : "Viajante";
  var weapName = WEAPONS[G.build.weapon] ? WEAPONS[G.build.weapon].name : "";
  var abName = ABILITIES[G.build.ability] ? ABILITIES[G.build.ability].name : "";
  $("vsYou").innerHTML = charName + "<br>" + weapName + "<br>SUPER: " + abName;
  $("vsModeSub").textContent = "Junte " + c.need +
    " cristais da mina e segure a contagem de " + COLHEITA_HOLD + "s";
  $("vsScreen").classList.add("show");
  document.body.classList.add("arena-intro");
  ui.banner.classList.remove("show");
  if (typeof clampCam === "function") clampCam(true);
  arenaSyncScore();
  updateHUD();
};

function arenaIntroTick(dt) {
  var c = arenaC();
  c.introT -= dt;
  var step = c.introT > 2.45 ? 0            /* VS */
    : c.introT > 1.9 ? 1                    /* 3 */
    : c.introT > 1.35 ? 2                   /* 2 */
    : c.introT > 0.8 ? 3                    /* 1 */
    : 4;                                    /* VAI! */
  if (step !== c.introStep) {
    c.introStep = step;
    if (step >= 1 && step <= 3) {
      $("vsScreen").classList.remove("show");
      document.body.classList.remove("arena-intro");
      arenaFlash(String(4 - step), step === 1 ? "Prepare-se…" : "", 520);
      arenaCountBeep(false);
    } else if (step === 4) {
      arenaFlash("VAI!", "Arraste o ATAQUE pra mirar · toque rápido = auto-mira", 1100);
      arenaCountBeep(true);
      arenaWhistle(false);
    }
  }
  if (c.introT <= 0) {
    c.phase = "play";
    c.spawnT = 3.2;
    $("vsScreen").classList.remove("show");
    document.body.classList.remove("arena-intro");
  }
}

/* ---------- time rival: papéis vindos da base deles ---------- */
function arenaSpawnRival(role, slot) {
  var c = arenaC(), def = ARENA_ROLES[role];
  var offs = [[0, 0], [-30, -86], [-30, 86], [36, -52], [36, 52],
              [-74, 0], [0, -130], [0, 130]];
  var o = offs[(slot || 0) % offs.length];
  var hpScale = 1 + (c ? c.t : 0) / 380;
  var dmgScale = 1 + (c ? c.t : 0) / 650;
  var e = spawnEnemy(def.type, {
    x: ARENA.baseFoe.x + o[0], y: ARENA.baseFoe.y + o[1]
  });
  e.role = role; e.roleName = def.name;
  e.hp = e.maxHp = Math.round(def.hp * hpScale);
  e.speed = def.speed; e.dmg = Math.round(def.dmg * dmgScale);
  e.r = def.r; e.revealT = 0; e.atkCd = 0.9 + Math.random() * 0.7;
  e.flankSide = Math.random() < 0.5 ? -1 : 1;
  e.orbitDir = Math.random() < 0.5 ? -1 : 1;
  e.orbitT = 1.5 + Math.random() * 2;
  burst(e.x, e.y, 16, ["#ff8a75", "#ffd166", "#fff3dd"], 130, 0.5, 4);
  return e;
}
function arenaRoleForSpawn(c) {
  var alive = {};
  G.enemies.forEach(function (e) { if (!e.dead && e.role) alive[e.role] = true; });
  var pool = ["flanqueador", "atirador", "flanqueador", "tanque"];
  if (c.t > 35) pool.push("investidor", "atirador");
  if (c.t > 70) pool.push("vespa", "investidor", "tanque");
  if (c.holding) pool.push("flanqueador", "investidor");
  /* mantém variedade: papel ausente tem prioridade */
  var missing = pool.filter(function (r) { return !alive[r]; });
  var from = missing.length && Math.random() < 0.75 ? missing : pool;
  return from[Math.floor(Math.random() * from.length)];
}

/* IA dos rivais (substitui a IA de horda só na arena).
   Alvo: jogador visível; escondido no capim longe = última posição
   conhecida, depois a mina. Atacar revela quem está no capim. */
function arenaRivalAI(e, dt) {
  var c = arenaC(), p = G.player;
  if (e.hitStopT > 0) { e.hitStopT -= dt; dt *= 0.08; }
  e.flash = Math.max(0, e.flash - dt);
  e.atkCd = Math.max(0, e.atkCd - dt);
  e.revealT = Math.max(0, (e.revealT || 0) - dt);
  e.slowT = Math.max(0, (e.slowT || 0) - dt);
  if ((e.burnT || 0) > 0 && !e.dead) {
    e.burnT -= dt; e.burnTickT -= dt;
    if (e.burnTickT <= 0) {
      e.burnTickT = 0.5;
      damageEnemy(e, Math.round((e.burnDps || 6) * 0.5), e.facing, 0, "fire");
      if (e.dead) return;
    }
  }
  if (Math.abs(e.kx) > 4 || Math.abs(e.ky) > 4) {
    moveEntity(e, e.kx * dt, e.ky * dt);
    e.kx *= (1 - 9 * dt); e.ky *= (1 - 9 * dt);
  }
  if (e.state === "spawn") {
    e.stateT -= dt;
    if (e.stateT <= 0) e.state = "chase";
    return;
  }
  if (e.state === "recover") {
    e.stateT -= dt;
    if (e.stateT <= 0) e.state = "chase";
    return;
  }
  var hidden = arenaPlayerHidden();
  var distP = Math.hypot(p.x - e.x, p.y - e.y);
  var sees = !p.dead && (!hidden || distP < 235);
  var tx, ty;
  if (sees) { tx = p.x; ty = p.y; }
  else if (p.dead || c.respawnT > 0) { tx = ARENA.cx; ty = ARENA.cy; }
  else {
    var dk = Math.hypot(c.lastKnown.x - e.x, c.lastKnown.y - e.y);
    if (dk > 70) { tx = c.lastKnown.x; ty = c.lastKnown.y; }
    else { tx = ARENA.cx; ty = ARENA.cy; }
  }
  var dist = Math.hypot(tx - e.x, ty - e.y);
  var ang = Math.atan2(ty - e.y, tx - e.x);
  var sp = e.speed * (e.slowT > 0 ? 0.55 : 1);
  e.walk += dt * (e.role === "vespa" ? 20 : 12);

  if (e.state === "windup") {
    e.stateT -= dt;
    if (e.role === "atirador" && e.stateT > e.windupMax * 0.35 && sees) {
      e.lockAng = Math.atan2(p.y - e.y, p.x - e.x);
      e.facing = e.lockAng;
    }
    if (e.stateT > 0) return;
    e.revealT = Math.max(e.revealT, 1.1);
    if (e.role === "atirador") {
      e.state = "recover"; e.stateT = 0.42; e.atkCd = 2.05;
      AudioSys.sling();
      G.projectiles.push({
        x: e.x + Math.cos(e.lockAng) * 22, y: e.y - 16 + Math.sin(e.lockAng) * 22,
        vx: Math.cos(e.lockAng) * 445, vy: Math.sin(e.lockAng) * 445,
        dmg: e.dmg, life: 1.15, source: e, targetKind: "player"
      });
    } else if (e.role === "tanque") {
      e.state = "recover"; e.stateT = 0.75; e.atkCd = 1.7;
      AudioSys.slam(); addShake(4);
      burst(e.slamX, e.slamY, 24, ["#c9a06b", "#8a5f34", "#e2c491"], 190, 0.55, 5);
      if (!p.dead && Math.hypot(p.x - e.slamX, p.y - e.slamY) < 108)
        damagePlayer(e.dmg, Math.atan2(p.y - e.y, p.x - e.x), e);
    } else if (e.role === "investidor") {
      e.state = "strike"; e.stateT = 0.5; e.strikeHit = false;
      e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
      AudioSys.squeal();
    } else { /* flanqueador / vespa: bote */
      e.state = "strike"; e.stateT = 0.2; e.strikeHit = false;
      e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
    }
    return;
  }
  if (e.state === "strike") {
    e.stateT -= dt;
    var dashSp = e.role === "investidor" ? 470 : 430;
    e.hitWall = false;
    moveEntity(e, e.strikeDx * dashSp * dt, e.strikeDy * dashSp * dt);
    if (!e.strikeHit && !p.dead && distP < e.r + p.r + 12) {
      e.strikeHit = true;
      damagePlayer(e.dmg, Math.atan2(e.strikeDy, e.strikeDx), e);
    }
    if (e.hitWall || e.stateT <= 0) {
      e.state = "recover";
      e.stateT = e.hitWall ? 0.85 : 0.5;
      e.atkCd = e.role === "investidor" ? 1.9 : 1.05;
      if (e.hitWall) {
        addShake(2.5);
        burst(e.x, e.y, 10, ["#e2c491", "#a97e4c"], 110, 0.4, 4);
      }
    }
    return;
  }

  /* perseguição por papel */
  e.facing = ang;
  if (e.role === "atirador") {
    if (sees && distP < 235) steerMove(e, Math.atan2(e.y - p.y, e.x - p.x), sp, dt);
    else if (dist > 350) steerMove(e, ang, sp, dt);
    else if (sees) {
      steerMove(e, ang + e.orbitDir * Math.PI / 2, sp * 0.55, dt);
      e.orbitT -= dt;
      if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2 + Math.random() * 2; }
    } else steerMove(e, ang, sp * 0.85, dt);
    if (sees && distP < 410 && distP > 110 && e.atkCd <= 0 &&
        !lineBlocked(e.x, e.y, p.x, p.y, 5)) {
      e.state = "windup"; e.windupMax = 0.65; e.stateT = 0.65;
      e.lockAng = Math.atan2(p.y - e.y, p.x - e.x);
      e.revealT = Math.max(e.revealT, 1.2);
    }
    return;
  }
  if (e.role === "tanque") {
    if (dist > 74) steerMove(e, ang, sp, dt);
    if (sees && distP < 118 && e.atkCd <= 0) {
      e.state = "windup"; e.windupMax = 0.72; e.stateT = 0.72;
      e.slamX = p.x; e.slamY = p.y;
      e.revealT = Math.max(e.revealT, 1.2);
    }
    return;
  }
  if (e.role === "investidor") {
    if (sees && distP > 150 && distP < 360 && e.atkCd <= 0 &&
        !lineBlocked(e.x, e.y, p.x, p.y, 10)) {
      e.state = "windup"; e.windupMax = 0.55; e.stateT = 0.55;
      e.lockAng = Math.atan2(p.y - e.y, p.x - e.x);
      e.revealT = Math.max(e.revealT, 1.2);
      return;
    }
    if (dist > e.r + p.r - 2) steerMove(e, ang, sp, dt);
    if (sees && distP < e.r + p.r + 16 && e.atkCd <= 0) {
      e.state = "windup"; e.windupMax = 0.34; e.stateT = 0.34;
      e.lockAng = Math.atan2(p.y - e.y, p.x - e.x);
    }
    return;
  }
  /* flanqueador e vespa: longe, miram um ponto de flanco (pelo capim);
     perto, vão direto e mordem */
  var gx = tx, gy = ty;
  if (dist > 260 && sees) {
    gx = tx + Math.cos(ang + e.flankSide * 1.9) * 190;
    gy = ty + Math.sin(ang + e.flankSide * 1.9) * 190;
    gx = Math.max(ARENA.x + 60, Math.min(ARENA.x + ARENA.w - 60, gx));
    gy = Math.max(ARENA.y + 60, Math.min(ARENA.y + ARENA.h - 60, gy));
  }
  var gang = Math.atan2(gy - e.y, gx - e.x);
  if (e.role === "vespa" && dist > 80)
    gang += Math.sin(G.time * 7 + e.phase * 3) * 0.5;
  if (dist > e.r + p.r - 2 || !sees) steerMove(e, gang, sp, dt);
  e.facing = dist < 200 ? ang : gang;
  if (sees && distP < e.r + p.r + 26 && e.atkCd <= 0) {
    e.state = "windup";
    e.windupMax = e.role === "vespa" ? 0.3 : 0.34;
    e.stateT = e.windupMax;
    e.lockAng = Math.atan2(p.y - e.y, p.x - e.x);
    e.revealT = Math.max(e.revealT, 1.1);
  }
}
var _arenaUpdateEnemy = updateEnemy;
updateEnemy = function (e, dt) {
  if (arenaOn() && e.role) { arenaRivalAI(e, dt); return; }
  return _arenaUpdateEnemy(e, dt);
};

/* ---------- placar ---------- */
function arenaSyncScore() {
  var c = arenaC();
  if (!c) return;
  var mm = Math.floor(Math.max(0, c.timeLeft) / 60);
  var ss = Math.floor(Math.max(0, c.timeLeft) % 60);
  $("asCrystals").textContent = Math.min(c.carried, c.need) + "/" + c.need;
  var tEl = $("asTime");
  tEl.textContent = mm + ":" + (ss < 10 ? "0" : "") + ss;
  tEl.classList.toggle("low", c.timeLeft <= 30 && c.phase === "play");
  $("asFoes").textContent = "RIVAIS " +
    G.enemies.filter(function (e) { return !e.dead; }).length;
  $("asSub").textContent = c.phase === "intro" ? "PREPARE-SE"
    : c.respawnT > 0 ? "RENASCENDO…"
    : c.holding
      ? (c.carried >= c.need ? "SEGURE! " + Math.ceil(c.holdT) + "s"
                             : "CONTAGEM PAUSADA")
      : "JUNTE OS CRISTAIS";
  $("arenaScore").classList.toggle("holding",
    !!(c.holding && c.carried >= c.need));
}

/* ---------- cristais derrubados / morte / renascimento ---------- */
var _arenaDropCrystals = colheitaDropCrystals;
colheitaDropCrystals = function (n) {
  var c = arenaC(), p = G.player;
  if (!c) return;
  n = Math.min(n, c.carried);
  if (n <= 0) return;
  c.carried -= n;
  for (var i = 0; i < n; i++) {
    var a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.7;
    var d = 78 + Math.random() * 85;
    var nx = Math.max(ARENA.x + 56, Math.min(ARENA.x + ARENA.w - 56,
      p.x + Math.cos(a) * d));
    var ny = Math.max(ARENA.y + 56, Math.min(ARENA.y + ARENA.h - 56,
      p.y + Math.sin(a) * d));
    if (collides(nx, ny, 12)) { nx = p.x + Math.cos(a) * 46; ny = p.y + Math.sin(a) * 46; }
    c.crystals.push(colheitaCrystal(nx, ny, 0.85));
  }
  floater(p.x, p.y - 66, "◆ -" + n + (n > 1 ? " cristais!" : " cristal!"),
    "#7dd8ff", 19);
  burst(p.x, p.y - 12, 16, ["#7dd8ff", "#ffd166"], 150, 0.55, 4);
  if (c.holding && c.carried < c.need && !p.dead)
    arenaFlash("CONTAGEM PAUSADA", "Recupere os cristais ◆", 1400);
  arenaSyncScore();
  updateHUD();
};
function arenaOnPlayerDeath() {
  var c = arenaC(), p = G.player;
  c.deaths++;
  c.respawnT = 3;
  if (c.carried > 0) colheitaDropCrystals(c.carried);
  arenaFlash("VOCÊ CAIU!", "Cristais espalhados ◆", 950);
  arenaWhistle(false);
  burst(p.x, p.y - 10, 42, ["#ffd166", "#7dd8ff", "#fff3dd", "#d63a2f"],
    230, 0.9, 6);
  addShake(6);
  $("respawnCount").classList.add("show");
  arenaSyncScore();
}
function arenaRespawn() {
  var c = arenaC(), p = G.player;
  p.dead = false;
  p.hp = p.maxHp;
  p.x = ARENA.baseYou.x; p.y = ARENA.baseYou.y; p.facing = 0;
  p.kx = 0; p.ky = 0; p.lungeX = 0; p.lungeY = 0;
  p.iframes = 1.6; p.flash = 0;
  if (p.charShield) p.shield = Math.max(p.shield, p.charShield);
  c.respawnT = 0; c.wasDead = false;
  c.lastKnown = { x: p.x, y: p.y };
  $("respawnCount").classList.remove("show");
  burst(p.x, p.y - 10, 34, ["#9df0b8", "#ffd166", "#fff3dd"], 190, 0.8, 5);
  floater(p.x, p.y - 70, "DE VOLTA!", "#9df0b8", 20);
  AudioSys.bless();
  if (typeof clampCam === "function") clampCam(true);
  arenaSyncScore();
  updateHUD();
}

/* ---------- tick da partida ---------- */
colheitaTick = function (dt) {
  var c = arenaC(), p = G.player;
  if (!c || !c.active || G.state !== "playing") return;
  if (c.phase === "intro") { arenaIntroTick(dt); arenaSyncScore(); return; }
  if (c.phase !== "play") return;
  c.t += dt;
  c.timeLeft -= dt;
  c.playerRevealT = Math.max(0, c.playerRevealT - dt);
  if (!arenaPlayerHidden() && !p.dead)
    c.lastKnown = { x: p.x, y: p.y };
  if (c.timeLeft <= 0) { finishColheita(false, "tempo"); return; }

  /* morte -> renascimento na base (partida continua) */
  if (p.dead && !c.wasDead) { c.wasDead = true; arenaOnPlayerDeath(); }
  if (c.respawnT > 0) {
    c.respawnT -= dt;
    $("rcNum").textContent = String(Math.max(1, Math.ceil(c.respawnT)));
    if (c.respawnT <= 0) arenaRespawn();
  }

  /* mina solta cristal a cada poucos segundos */
  c.mineT -= dt;
  if (c.mineT <= 0) {
    c.mineT = 5.5;
    if (c.carried + c.crystals.length < c.need + 3 && c.crystals.length < 5) {
      var a = Math.random() * Math.PI * 2;
      var nx = c.mine.x + Math.cos(a) * 96, ny = c.mine.y + Math.sin(a) * 96;
      if (collides(nx, ny, 12)) { nx = c.mine.x; ny = c.mine.y - 104; }
      c.crystals.push(colheitaCrystal(nx, ny));
      burst(c.mine.x, c.mine.y - 34, 16, ["#7dd8ff", "#fff3dd"], 120, 0.5, 4);
      floater(c.mine.x, c.mine.y - 92, "◆ cristal na mina!", "#7dd8ff", 16);
      AudioSys.tone(1568, 0.14, "triangle", 0.04);
    }
  }
  /* coleta por encostar */
  if (!p.dead) {
    for (var i = c.crystals.length - 1; i >= 0; i--) {
      var cr = c.crystals[i];
      cr.t += dt;
      if (cr.delay > 0) { cr.delay -= dt; continue; }
      if (Math.hypot(p.x - cr.x, p.y - cr.y) < 50) {
        c.crystals.splice(i, 1);
        c.carried++;
        AudioSys.objective();
        if (typeof padRumble === "function") padRumble("collect");
        floater(cr.x, cr.y - 44, "◆ " + Math.min(c.carried, c.need) + "/" + c.need,
          "#7dd8ff", 20);
        burst(cr.x, cr.y - 12, 18, ["#7dd8ff", "#ffd166", "#fff3dd"], 140, 0.55, 4);
        if (c.carried >= c.need && !c.holding) {
          c.holding = true;
          arenaFlash("CRISTAIS COMPLETOS!",
            "SEGURE a contagem de " + COLHEITA_HOLD + "s — o time rival vem!", 1900);
          arenaWhistle(false);
          AudioSys.roar();
        } else if (c.carried >= c.need && c.holding) {
          arenaFlash("SEGURE!", "Contagem retomada: " + Math.ceil(c.holdT) + "s", 1300);
        }
        arenaSyncScore();
        updateHUD();
      }
    }
  } else {
    c.crystals.forEach(function (cr) {
      cr.t += dt;
      if (cr.delay > 0) cr.delay -= dt;
    });
  }
  /* contagem de segurar */
  var holdEl = $("holdCount");
  if (c.holding) {
    if (c.carried >= c.need && !p.dead) {
      var before = Math.ceil(c.holdT);
      c.holdT -= dt;
      if (Math.ceil(c.holdT) !== before && c.holdT > 0 && c.holdT <= 5)
        arenaCountBeep(false);
      if (c.holdT <= 0) { finishColheita(true); return; }
    }
    holdEl.classList.remove("hidden");
    holdEl.classList.toggle("paused", c.carried < c.need || p.dead);
    $("holdNum").textContent = String(Math.max(0, Math.ceil(c.holdT)));
    $("holdSub").textContent = p.dead ? "PAUSADA — VOCÊ CAIU"
      : c.carried >= c.need ? "SEGURE OS CRISTAIS!"
      : "PAUSADA — RECUPERE O CRISTAL";
  } else {
    holdEl.classList.add("hidden");
  }
  /* reforços do time rival vindos da base deles */
  c.spawnT -= dt;
  var cap = Math.min(8, 4 + Math.floor(c.t / 42) + (c.holding ? 1 : 0));
  var alive = G.enemies.filter(function (e) { return !e.dead; }).length;
  if (c.spawnT <= 0) {
    c.spawnT = Math.max(2.4, 4.6 - c.t * 0.011 - (c.holding ? 0.7 : 0));
    if (alive < cap) {
      c.spawnSeq++;
      arenaSpawnRival(arenaRoleForSpawn(c), c.spawnSeq);
    }
  }
  /* capim balança com quem está dentro (folha voando = alguém ali) */
  if (!SETTINGS.reducedFx && Math.random() < dt * 2.2) {
    var ents = [p].concat(G.enemies);
    for (var bi = 0; bi < ents.length; bi++) {
      var ent = ents[bi];
      if (ent.dead || !arenaInBush(ent.x, ent.y)) continue;
      if (ent !== p && arenaEnemyHidden(ent) && Math.random() < 0.55) continue;
      burst(ent.x + (Math.random() * 30 - 15), ent.y - 6, 2,
        ["#7dd87d", "#4c9a34"], 55, 0.5, 3);
      break;
    }
  }
  arenaSyncScore();
};
colheitaObjectiveText = function () {
  var c = arenaC();
  if (!c) return "";
  if (c.phase === "intro") return "Prepare-se…";
  if (c.respawnT > 0) return "Renascendo na base…";
  if (c.holding && c.carried >= c.need)
    return "SEGURE! " + Math.ceil(c.holdT) + "s";
  if (c.holding) return "Recupere os cristais ◆ " + c.carried + "/" + c.need;
  return "Junte os cristais ◆ " + c.carried + "/" + c.need;
};

/* ---------- fim da partida: VITÓRIA / DERROTA grande ---------- */
finishColheita = function (won, reason) {
  var c = arenaC();
  if (!c || !c.active) return;
  c.active = false;
  c.phase = "end";
  G.endWon = !!won;
  G.state = won ? "victory" : "defeat";
  setControls(false);
  $("holdCount").classList.add("hidden");
  $("respawnCount").classList.remove("show");
  $("vsScreen").classList.remove("show");
  ui.bossWrap.classList.add("hidden");
  ui.defenseWrap.classList.add("hidden");
  arenaWhistle(true);
  var timeBonus = won ? Math.min(90, Math.max(0, Math.round(c.timeLeft))) : 0;
  var coins = won ? 120 + timeBonus
    : Math.min(c.carried, c.need) * 8 + Math.floor(G.kills / 2);
  var dust = won ? 12 : Math.floor(Math.min(c.carried, c.need) / 2);
  var gainedCoins = gainCoins(coins, true);
  var gainedDust = dust > 0 && typeof awardDust === "function"
    ? awardDust(dust, "colheita") : 0;
  var endEl = $("colheitaEnd");
  endEl.classList.toggle("won", !!won);
  endEl.classList.toggle("lost", !won);
  $("colheitaKicker").textContent = "COLHEITA DA FRONTEIRA · ARENA";
  $("colheitaTitle").textContent = won ? "VITÓRIA!" : "DERROTA";
  $("colheitaText").textContent = won
    ? "Você juntou os " + c.need + " cristais e segurou a contagem inteira contra o time rival. A fronteira paga quem aguenta."
    : "O tempo acabou com " + Math.min(c.carried, c.need) + "/" + c.need +
      " cristais na mão. A recompensa parcial é sua — a mina continua lá, tente de novo.";
  var mm = Math.floor(c.t / 60), ss = Math.floor(c.t % 60);
  $("colheitaStats").innerHTML =
    "<div class='stat'><b>◆ " + Math.min(c.carried, c.need) + "/" + c.need + "</b><span>Cristais</span></div>" +
    "<div class='stat'><b>" + G.kills + "</b><span>Rivais derrubados</span></div>" +
    "<div class='stat'><b>" + mm + ":" + (ss < 10 ? "0" : "") + ss + "</b><span>Tempo</span></div>" +
    "<div class='stat'><b>" + c.deaths + "</b><span>Quedas suas</span></div>";
  $("colheitaReward").textContent = "Recompensa: +" + gainedCoins + " moedas" +
    (gainedDust ? " · +" + gainedDust + " de Poeira de Estrada" : "") +
    (won && timeBonus ? " (inclui +" + timeBonus + " pelo tempo que sobrou)" : "");
  endEl.classList.remove("hidden");
  if (won) {
    AudioSys.win();
    if (typeof fxVictory === "function") fxVictory();
    for (var i = 0; i < 5; i++) {
      (function (i) {
        setTimeout(function () {
          burst(G.player.x + (Math.random() * 260 - 130),
            G.player.y - 60 - Math.random() * 90, 26,
            ["#ffd166", "#7dd8ff", "#9df0b8", "#ff8a75"], 210, 0.95, 5);
        }, i * 180);
      })(i);
    }
  } else {
    AudioSys.lose();
    if (typeof fxDefeat === "function") fxDefeat();
  }
  arenaSyncScore();
  updateHUD();
};

/* ---------- SUPER: carrega acertando, solta na área mirada ---------- */
function arenaGainSuper(amount) {
  var c = arenaC();
  if (!c || c.phase !== "play" || c.superCharge >= 100) return;
  var before = c.superCharge;
  c.superCharge = Math.min(100, c.superCharge + amount);
  if (before < 100 && c.superCharge >= 100) {
    arenaFlash("SUPER PRONTA!", "Arraste o botão dourado pra mirar a área", 1300);
    arenaSuperReadySound();
    if (typeof padRumble === "function") padRumble("collect");
    burst(G.player.x, G.player.y - 24, 26, ["#ffc93d", "#fff3b0", "#e88a1a"],
      170, 0.7, 5);
  }
  updateHUD();
}
function arenaCastSuper(aimAng, aimDist) {
  var c = arenaC(), p = G.player;
  if (!c || p.dead || c.phase !== "play") return false;
  if (c.superCharge < 100) {
    AudioSys.denied();
    floater(p.x, p.y - 72, "SUPER " + Math.floor(c.superCharge) +
      "% — acerte rivais pra carregar", "#e3b8d8", 15);
    return false;
  }
  c.superCharge = 0;
  p.abilityCd = 0;
  c.playerRevealT = Math.max(c.playerRevealT, 1.1);
  var A = ABILITIES[p.ability];
  var tx = p.x, ty = p.y;
  if (aimAng !== null && aimAng !== undefined) {
    var d = Math.max(0, Math.min(340, aimDist || 0));
    tx = p.x + Math.cos(aimAng) * d;
    ty = p.y + Math.sin(aimAng) * d;
    p.facing = aimAng;
  } else {
    var near = arenaNearestEnemy(390);
    if (near && p.ability !== "benzimento") { tx = near.x; ty = near.y; }
    else if (p.ability !== "benzimento") {
      tx = p.x + Math.cos(p.facing) * 170;
      ty = p.y + Math.sin(p.facing) * 170;
    }
  }
  tx = Math.max(ARENA.x + 50, Math.min(ARENA.x + ARENA.w - 50, tx));
  ty = Math.max(ARENA.y + 50, Math.min(ARENA.y + ARENA.h - 50, ty));
  if (p.ability === "grito") {
    AudioSys.shout(); addShake(7);
    burst(tx, ty - 14, 52, ["#ffd166", "#ffe9c4", "#ff8a3d"], 330, 0.7, 6);
    floater(tx, ty - 84, "SUPER: GRITO DE FRONTEIRA!", "#ffd166", 21);
    G.enemies.slice().forEach(function (e) {
      if (e.dead || e.state === "spawn") return;
      var dd = Math.hypot(e.x - tx, e.y - ty);
      if (dd < 258 + e.r) {
        var a = Math.atan2(e.y - ty, e.x - tx);
        var mass = e.role === "tanque" ? 0.4 : 1;
        e.kx += Math.cos(a) * 580 * mass;
        e.ky += Math.sin(a) * 580 * mass;
        e.revealT = Math.max(e.revealT || 0, 1.6);
        damageEnemy(e, 38, a, 2, "ability");
        if (!e.dead) { e.state = "recover"; e.stateT = Math.max(e.stateT, 1.7); }
      }
    });
    damageObstaclesInRadius(tx, ty, 258, 60, p);
  } else if (p.ability === "redemoinho") {
    AudioSys.wind(true);
    G.miniTornado = { x: tx, y: ty, t: 5.5, dur: 5.5, radius: 178,
      tickT: 0, age: 0 };
    floater(tx, ty - 84, "SUPER: REDEMOINHO!", "#57c7b8", 21);
    burst(tx, ty, 36, ["#bfe8e0", "#57c7b8", "#e2c491"], 240, 0.7, 5);
  } else {
    AudioSys.bless();
    var healAmt = Math.round(58 * (p.blessMult || 1) *
      (p.mods ? p.mods.healMult : 1));
    p.hp = Math.min(p.maxHp, p.hp + healAmt);
    p.shield = Math.max(p.shield, 62);
    if (typeof fxHealWave === "function") fxHealWave();
    floater(p.x, p.y - 84, "SUPER: +" + healAmt + " de vida · escudo 62",
      "#9df0b8", 19);
    burst(p.x, p.y - 14, 40, ["#9df0b8", "#ffd166", "#fff3dd"], 220, 0.8, 5);
    G.enemies.slice().forEach(function (e) {
      if (e.dead || e.state === "spawn") return;
      var dd = Math.hypot(e.x - p.x, e.y - p.y);
      if (dd < 205 + e.r) {
        var a = Math.atan2(e.y - p.y, e.x - p.x);
        e.kx += Math.cos(a) * 460;
        e.ky += Math.sin(a) * 460;
        damageEnemy(e, 14, a, 0, "ability");
      }
    });
  }
  if (typeof padRumble === "function") padRumble("kill");
  updateHUD();
  return true;
}

/* ---------- ataque com mira (arrastar) e auto-mira (toque) ---------- */
var arenaForcedAng = null;
var _arenaInputVector = inputVector;
inputVector = function () {
  if (arenaForcedAng !== null) return { x: 0, y: 0, len: 0 };
  return _arenaInputVector();
};
function arenaFireAttack(ang) {
  var p = G.player;
  arenaForcedAng = ang;
  p.facing = ang;
  var padWas = (typeof PAD !== "undefined") ? PAD.aimActive : false;
  if (typeof PAD !== "undefined") PAD.aimActive = false;
  try { tryAttack(); } finally {
    arenaForcedAng = null;
    if (typeof PAD !== "undefined") PAD.aimActive = padWas;
  }
}
function arenaAutoAimAng() {
  var p = G.player;
  var near = arenaNearestEnemy(arenaWeaponRange() + 46);
  if (near) return Math.atan2(near.y - p.y, near.x - p.x);
  return p.facing;
}
var _arenaTryAttack = tryAttack;
tryAttack = function () {
  if (arenaOn()) {
    var c = arenaC(), p = G.player;
    if (c.phase !== "play" || p.dead) return;
    c.playerRevealT = Math.max(c.playerRevealT, 1.0);
    if (G.tempWeapon) return _arenaTryAttack();
    if (arenaForcedAng !== null) return _arenaTryAttack();
    /* Xbox: analógico direito mirando manda; sem mirar, auto-mira.
       Teclado/mouse: mouse visto mira; sem mouse, auto-mira. */
    if (typeof PAD !== "undefined" && PAD.aimActive)
      return arenaFireAttack(PAD.aimAng);
    if (arenaMouse.seen && !fvCoarse()) {
      var w = screenToWorld(arenaMouse.x, arenaMouse.y);
      return arenaFireAttack(Math.atan2(w.y - p.y, w.x - p.x));
    }
    return arenaFireAttack(arenaAutoAimAng());
  }
  return _arenaTryAttack();
};
var _arenaTryAbility = tryAbility;
tryAbility = function () {
  if (arenaOn()) {
    var c = arenaC();
    if (c.phase !== "play" || G.player.dead) return;
    if (typeof PAD !== "undefined" && PAD.aimActive)
      return arenaCastSuper(PAD.aimAng, 300);
    if (arenaMouse.seen && !fvCoarse()) {
      var p = G.player;
      var w = screenToWorld(arenaMouse.x, arenaMouse.y);
      return arenaCastSuper(Math.atan2(w.y - p.y, w.x - p.x),
        Math.hypot(w.x - p.x, w.y - p.y));
    }
    return arenaCastSuper(null, 0);
  }
  return _arenaTryAbility();
};
var _arenaTryDodge = tryDodge;
tryDodge = function () {
  if (arenaOn() && (arenaC().phase !== "play" || G.player.dead)) return;
  return _arenaTryDodge();
};

/* dano: SUPER carrega acertando; morte de rival explode em partículas;
   quem apanha no capim é revelado */
var _arenaDamageEnemy = damageEnemy;
damageEnemy = function (e, dmg, angle, step, source) {
  var wasDead = e && e.dead;
  var hpBefore = e ? e.hp : 0;
  var r = _arenaDamageEnemy(e, dmg, angle, step, source);
  if (arenaOn() && e && !wasDead) {
    var dealt = Math.max(0, hpBefore - Math.max(0, e.hp));
    if (dealt > 0) {
      e.revealT = Math.max(e.revealT || 0, 1.6);
      if (source === "player" || source === "temp" || source === "tempTick" ||
          !source)
        arenaGainSuper(dealt * 0.55 + (e.dead ? 9 : 0));
    }
    if (e.dead) {
      burst(e.x, e.y - 14, 40,
        ["#ff8a75", "#ffd166", "#fff3dd", "#d63a2f"], 250, 0.85, 6);
      floater(e.x, e.y - 76, (e.roleName || "Rival") + " caiu!",
        "#ffd166", 17);
      if (typeof padRumble === "function") padRumble("kill");
    }
  }
  return r;
};
var _arenaFloater = floater;
floater = function (x, y, text, color, size) {
  var fl = _arenaFloater(x, y, text, color, size);
  if (arenaOn() && /^\d+$/.test(String(text))) {
    fl.size = Math.round((size || 16) * 1.5);
    fl.life = fl.maxLife = 1.05;
  }
  return fl;
};

/* ---------- entrada de arena: arrastar ATAQUE / SUPER ---------- */
function arenaBtnDrag(btn, kind) {
  btn.addEventListener("pointerdown", function (ev) {
    if (!arenaOn()) return;
    ev.preventDefault();
    ev.stopPropagation();
    AudioSys.init();
    var r = btn.getBoundingClientRect();
    arenaAim.active = true;
    arenaAim.kind = kind;
    arenaAim.id = ev.pointerId;
    arenaAim.startX = r.left + r.width / 2;
    arenaAim.startY = r.top + r.height / 2;
    arenaAim.startT = performance.now();
    arenaAim.dragged = false;
    arenaAim.holdFired = false;
    arenaAim.ang = G.player.facing;
    arenaAim.dist = 0;
    btn.classList.add("active");
    try { btn.setPointerCapture(ev.pointerId); } catch (e) {}
  }, true);
  btn.addEventListener("pointermove", function (ev) {
    if (!arenaAim.active || arenaAim.kind !== kind ||
        ev.pointerId !== arenaAim.id) return;
    var dx = ev.clientX - arenaAim.startX;
    var dy = ev.clientY - arenaAim.startY;
    var len = Math.hypot(dx, dy);
    if (len > 16) {
      arenaAim.dragged = true;
      arenaAim.ang = Math.atan2(dy, dx);
      arenaAim.dist = Math.min(1, len / 110);
      if (arenaOn() && !G.player.dead) G.player.facing = arenaAim.ang;
    }
  }, true);
  function end(ev, cancelled) {
    if (!arenaAim.active || arenaAim.kind !== kind ||
        ev.pointerId !== arenaAim.id) return;
    var wasDrag = arenaAim.dragged;
    var wasHold = arenaAim.holdFired;
    var ang = arenaAim.ang, distFrac = arenaAim.dist;
    arenaAim.active = false;
    arenaAim.kind = null;
    btn.classList.remove("active");
    if (cancelled || !arenaOn()) return;
    var c = arenaC();
    if (c.phase !== "play" || G.player.dead) return;
    if (kind === "attack") {
      if (wasDrag) arenaFireAttack(ang);
      else if (!wasHold) arenaFireAttack(arenaAutoAimAng());
    } else {
      if (wasDrag) arenaCastSuper(ang, 60 + distFrac * 280);
      else arenaCastSuper(null, 0);
    }
  }
  btn.addEventListener("pointerup", function (ev) {
    if (arenaOn()) { ev.preventDefault(); ev.stopPropagation(); }
    end(ev, false);
  }, true);
  btn.addEventListener("pointercancel", function (ev) { end(ev, true); }, true);
}
arenaBtnDrag(ui.btnAttack, "attack");
arenaBtnDrag(ui.btnAbility, "super");

/* mouse no PC: mira onde aponta, clique ataca, botão direito = SUPER */
canvas.addEventListener("pointermove", function (ev) {
  if (ev.pointerType !== "mouse") return;
  arenaMouse.x = ev.clientX; arenaMouse.y = ev.clientY;
  arenaMouse.seen = true;
  if (arenaOn() && arenaC().phase === "play" && !G.player.dead &&
      G.state === "playing") {
    var w = screenToWorld(ev.clientX, ev.clientY);
    G.player.facing = Math.atan2(w.y - G.player.y, w.x - G.player.x);
  }
});
canvas.addEventListener("pointerdown", function (ev) {
  if (ev.pointerType !== "mouse" || !arenaOn()) return;
  if (G.state !== "playing" || arenaC().phase !== "play") return;
  arenaMouse.x = ev.clientX; arenaMouse.y = ev.clientY;
  arenaMouse.seen = true;
  if (ev.button === 2) { ev.preventDefault(); tryAbility(); }
  else if (ev.button === 0) { arenaMouse.down = true; tryAttack(); }
});
window.addEventListener("pointerup", function (ev) {
  if (ev.pointerType === "mouse") arenaMouse.down = false;
});
canvas.addEventListener("contextmenu", function (ev) {
  if (arenaOn()) ev.preventDefault();
});

/* ---------- desenho da arena ---------- */
var _arenaDrawGroundCached = drawGroundCached;
drawGroundCached = function () {
  if (!arenaOn()) return _arenaDrawGroundCached();
  var A = ARENA;
  var vx0 = RC.x - 40, vy0 = RC.y - 40;
  var vx1 = RC.x + camViewW() + 40, vy1 = RC.y + camViewH() + 40;
  /* fora da arena: mato escuro */
  R(vx0, vy0, vx1 - vx0, vy1 - vy0, "#2c4a24");
  var t = 80;
  var tx0 = Math.max(A.x, Math.floor(vx0 / t) * t);
  var ty0 = Math.max(A.y, Math.floor(vy0 / t) * t);
  for (var tx = tx0; tx < Math.min(A.x + A.w, vx1); tx += t) {
    for (var ty = ty0; ty < Math.min(A.y + A.h, vy1); ty += t) {
      var odd = ((tx / t) + (ty / t)) % 2 === 0;
      var inLane = ty + t > 552 && ty < 648;
      var col = inLane ? (odd ? "#d29a55" : "#c48c46")
                       : (odd ? "#63c24a" : "#4da337");
      R(tx, ty, t, t, col);
      var s1 = seeded(tx * 0.71 + ty * 1.37);
      var s2 = seeded(tx * 1.93 + ty * 0.41);
      if (inLane) {
        R(tx + 10 + s1 * 52, ty + 12 + s2 * 48, 9, 5, "rgba(122,79,38,.45)");
        R(tx + 16 + s2 * 44, ty + 20 + s1 * 40, 6, 4, "rgba(255,233,196,.5)");
      } else {
        R(tx + 8 + s1 * 56, ty + 10 + s2 * 52, 5, 11, "rgba(34,96,30,.55)");
        R(tx + 20 + s2 * 46, ty + 24 + s1 * 42, 4, 8, "rgba(140,230,110,.5)");
        if (s1 > 0.86) R(tx + 30 + s2 * 30, ty + 30 + s1 * 26, 7, 7,
          s2 > 0.5 ? "#ffd166" : "#ff9ecb");
      }
    }
  }
  /* trilhas de terra ligando as bases à mina */
  ctx.globalAlpha = 0.55;
  R(A.x + 38, 576, A.w - 76, 48, "#c48c46");
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(255,243,221,.5)"; ctx.lineWidth = 4;
  ctx.setLineDash([22, 18]);
  ctx.beginPath();
  ctx.moveTo(A.x + 60, 600); ctx.lineTo(A.x + A.w - 60, 600);
  ctx.stroke(); ctx.setLineDash([]);
  /* círculo central da mina */
  ctx.fillStyle = "#b7a37e";
  ctx.beginPath(); ctx.arc(A.cx, A.cy, 138, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(90,58,34,.75)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(A.cx, A.cy, 138, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,243,221,.65)"; ctx.lineWidth = 4;
  ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.arc(A.cx, A.cy, 116, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  /* bases: sua (verde) e rival (vermelha) */
  [[A.baseYou, "#1d7a44", "#9df0b8", "SUA BASE"],
   [A.baseFoe, "#a8231a", "#ffb59a", "BASE RIVAL"]].forEach(function (b) {
    ctx.fillStyle = b[1];
    ctx.globalAlpha = 0.82;
    ctx.beginPath(); ctx.ellipse(b[0].x, b[0].y + 16, 104, 78, 0, 0,
      Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = b[2]; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(b[0].x, b[0].y + 16, 104, 78, 0, 0,
      Math.PI * 2); ctx.stroke();
    ctx.font = "800 17px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(13,7,4,.55)";
    ctx.fillText(b[3], b[0].x + 2, b[0].y + 84);
    ctx.fillStyle = b[2];
    ctx.fillText(b[3], b[0].x, b[0].y + 82);
  });
  /* base do capim alto (a copa vem por cima das entidades) */
  ARENA_BUSHES.forEach(function (b) {
    if (b.x + b.w < vx0 || b.x > vx1 || b.y + b.h < vy0 || b.y > vy1) return;
    ctx.fillStyle = "#2e7a2c";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, 26);
    else ctx.rect(b.x, b.y, b.w, b.h);
    ctx.fill();
    ctx.strokeStyle = "rgba(20,64,24,.8)"; ctx.lineWidth = 4; ctx.stroke();
  });
};

var _arenaDrawObstacle = drawObstacle;
drawObstacle = function (o) {
  if (!arenaOn() ||
      (o.type !== "arenaWall" && o.type !== "arenaFence" &&
       o.type !== "arenaMine"))
    return _arenaDrawObstacle(o);
  var x = o.x, y = o.y, w = o.w, h = o.h;
  if (o.type === "arenaMine") {
    var cx = x + w / 2, cy = y + h / 2;
    shadow(cx, y + h + 8, 58);
    /* monte de pedra */
    R(x - 8, y + 22, w + 16, h - 14, "#6e5a44");
    R(x, y + 6, w, h - 2, "#857052");
    R(x + 8, y - 6, w - 16, 30, "#9a8464");
    ctx.strokeStyle = "rgba(13,7,4,.85)"; ctx.lineWidth = 4;
    ctx.strokeRect(x, y + 6, w, h - 2);
    /* cristais grandes pulsando */
    var pulse = 0.75 + Math.sin(G.time * 3.2) * 0.25;
    function crystal(px, py, s, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(px, py - s); ctx.lineTo(px + s * 0.55, py);
      ctx.lineTo(px, py + s * 0.72); ctx.lineTo(px - s * 0.55, py);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.beginPath();
      ctx.moveTo(px, py - s); ctx.lineTo(px + s * 0.55, py);
      ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(13,7,4,.8)"; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px, py - s); ctx.lineTo(px + s * 0.55, py);
      ctx.lineTo(px, py + s * 0.72); ctx.lineTo(px - s * 0.55, py);
      ctx.closePath(); ctx.stroke();
    }
    crystal(cx, cy - 30, 44 * pulse + 8, "#39b6e8");
    crystal(cx - 34, cy - 8, 28, "#7dd8ff");
    crystal(cx + 34, cy - 12, 32, "#54c8f2");
    crystal(cx - 16, cy + 16, 20, "#bfeaff");
    crystal(cx + 20, cy + 20, 17, "#7dd8ff");
    return;
  }
  /* parede alta chunky: sombra, face lateral, topo com contorno grosso */
  var tall = o.type === "arenaFence" ? 46 : 42;
  ctx.fillStyle = "rgba(20,40,18,.4)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + 8, y + h + 10, w * 0.54, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  var front = o.type === "arenaFence" ? "#6e3f1e" : "#7c4520";
  var top = o.type === "arenaFence" ? "#c07c3e" : "#e8b06a";
  var topLight = o.type === "arenaFence" ? "#d99a55" : "#f6cd8d";
  R(x, y - tall + 18, w, h + tall - 18, front);           /* face lateral */
  R(x, y + h - 12, w, 12, "rgba(40,22,10,.45)");          /* pé na sombra */
  R(x, y - tall, w, Math.max(18, h * 0.5), top);          /* topo */
  R(x + 4, y - tall + 4, Math.max(0, w - 8), 9, topLight);
  ctx.strokeStyle = "rgba(58,36,21,.95)"; ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, y - tall + 2, w - 4, h + tall - 4);
  ctx.strokeStyle = "rgba(90,58,34,.65)"; ctx.lineWidth = 3;
  var horiz = w >= h;
  var step = 46;
  ctx.beginPath();
  if (horiz) {
    for (var px = x + step; px < x + w - 6; px += step) {
      ctx.moveTo(px, y - tall + 6); ctx.lineTo(px, y + h - 4);
    }
    ctx.moveTo(x + 4, y + h - 14); ctx.lineTo(x + w - 4, y + h - 14);
  } else {
    for (var py = y + step; py < y + h - 6; py += step) {
      ctx.moveTo(x + 4, py - tall + 16); ctx.lineTo(x + w - 4, py - tall + 16);
    }
    ctx.moveTo(x + w - 14, y - tall + 6); ctx.lineTo(x + w - 14, y + h - 4);
  }
  ctx.stroke();
  /* postes nos cantos da cerca */
  if (o.type === "arenaFence") {
    var posts = horiz
      ? [[x + 8, y + h / 2], [x + w - 8, y + h / 2]]
      : [[x + w / 2, y + 8], [x + w / 2, y + h - 8]];
    posts.forEach(function (pt) {
      R(pt[0] - 8, pt[1] - tall - 8, 16, tall + 18, "#5b3a22");
      R(pt[0] - 10, pt[1] - tall - 14, 20, 10, "#8a5f34");
    });
  }
};

var _arenaDrawPlayer = drawPlayer;
drawPlayer = function (p) {
  if (!arenaOn()) return _arenaDrawPlayer(p);
  if (p.dead && arenaC().respawnT > 0) return;
  var s = 1.34;
  ctx.save();
  if (arenaInBush(p.x, p.y) && !p.dead) ctx.globalAlpha = 0.62;
  ctx.translate(p.x, p.y + 16);
  ctx.scale(s, s);
  ctx.translate(-p.x, -(p.y + 16));
  _arenaDrawPlayer(p);
  ctx.restore();
};
var _arenaDrawEnemyDispatch = drawEnemyDispatch;
drawEnemyDispatch = function (e) {
  if (!arenaOn() || !e.role) return _arenaDrawEnemyDispatch(e);
  if (arenaEnemyHidden(e)) return;
  var def = ARENA_ROLES[e.role];
  var s = def ? def.scale : 1.34;
  /* sombra elíptica marcada */
  ctx.fillStyle = "rgba(20,40,18,.42)";
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + e.r + 8, e.r * 1.55, e.r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(e.x, e.y + e.r);
  ctx.scale(s, s);
  ctx.translate(-e.x, -(e.y + e.r));
  _arenaDrawEnemyDispatch(e);
  ctx.restore();
};
var _arenaSceneProps = sceneProps;
sceneProps = function () {
  if (arenaOn()) return [];
  return _arenaSceneProps();
};
var _arenaDrawGrass = drawGrass;
drawGrass = function () {
  if (arenaOn()) return;
  return _arenaDrawGrass();
};
var _arenaDrawIndicators = drawIndicators;
drawIndicators = function () {
  if (arenaOn()) return; /* rival fora da tela/no capim não vira seta */
  return _arenaDrawIndicators();
};

/* ---------- overlay da arena: telegrafia, capim, mira, placas ---------- */
function arenaPlate(sx, sy, name, hp, maxHp, color, barColor) {
  ctx.font = "800 13px Sora, sans-serif";
  ctx.textAlign = "center";
  var label = name + "  " + Math.max(0, Math.ceil(hp));
  var w = Math.max(76, ctx.measureText(label).width + 18);
  var x = sx - w / 2, y = sy;
  ctx.fillStyle = "rgba(13,7,4,.78)";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, 30, 9); else ctx.rect(x, y, w, 30);
  ctx.fill();
  ctx.strokeStyle = "rgba(13,7,4,.95)"; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(label, sx, y + 14);
  ctx.fillStyle = "rgba(255,243,221,.3)";
  ctx.fillRect(x + 6, y + 19, w - 12, 7);
  ctx.fillStyle = hp <= maxHp * 0.28 ? "#ff8a75" : barColor;
  ctx.fillRect(x + 6, y + 19,
    (w - 12) * Math.max(0, Math.min(1, hp / maxHp)), 7);
  ctx.strokeStyle = "rgba(13,7,4,.9)"; ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 6, y + 19, w - 12, 7);
}
function arenaDrawBushCanopy() {
  var zoom = CAMERA.zoom;
  ARENA_BUSHES.forEach(function (b, bi) {
    var tl = worldToScreen(b.x, b.y);
    var bw = b.w * zoom, bh = b.h * zoom;
    if (tl.x + bw < -30 || tl.x > view.w + 30 ||
        tl.y + bh < -30 || tl.y > view.h + 30) return;
    var occupied = false;
    var ents = [G.player].concat(G.enemies);
    for (var i = 0; i < ents.length; i++) {
      if (!ents[i].dead && arenaInBush(ents[i].x, ents[i].y) === b) {
        occupied = true; break;
      }
    }
    var rustle = occupied && !SETTINGS.reducedFx
      ? Math.sin(G.time * 9 + bi * 2.1) * 2.2 : 0;
    var cols = ["#256b26", "#2f8430", "#3d9a38", "#1f5c22"];
    var rows = Math.max(3, Math.round(b.h / 24));
    var colsN = Math.max(4, Math.round(b.w / 27));
    for (var r = 0; r < rows; r++) {
      for (var q = 0; q < colsN; q++) {
        var sd = seeded(bi * 37 + r * 11 + q * 5);
        var cxp = tl.x + (q + 0.5) * (bw / colsN) + (sd - 0.5) * 12 + rustle;
        var cyp = tl.y + (r + 0.5) * (bh / rows) + (seeded(sd * 91) - 0.5) * 10;
        var rad = (15 + sd * 7) * Math.max(0.62, zoom);
        ctx.fillStyle = "rgba(14,44,18,.95)";
        ctx.beginPath(); ctx.arc(cxp, cyp + 3, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = cols[Math.floor(sd * 4) % 4];
        ctx.beginPath(); ctx.arc(cxp, cyp, rad, 0, Math.PI * 2); ctx.fill();
        /* lâminas de capim */
        ctx.strokeStyle = "rgba(140,230,110,.8)"; ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cxp - rad * 0.4, cyp + rad * 0.3);
        ctx.lineTo(cxp - rad * 0.55, cyp - rad * 0.55);
        ctx.moveTo(cxp, cyp + rad * 0.35);
        ctx.lineTo(cxp + rad * 0.12, cyp - rad * 0.7);
        ctx.moveTo(cxp + rad * 0.4, cyp + rad * 0.3);
        ctx.lineTo(cxp + rad * 0.6, cyp - rad * 0.45);
        ctx.stroke();
        ctx.fillStyle = "rgba(165,240,140,.5)";
        ctx.beginPath();
        ctx.arc(cxp - rad * 0.3, cyp - rad * 0.38, rad * 0.22, 0, Math.PI * 2);
        ctx.fill();
        if (sd > 0.88) {
          ctx.fillStyle = sd > 0.94 ? "#ffd166" : "#ff9ecb";
          ctx.fillRect(cxp - 3, cyp - rad * 0.5, 6, 6);
        }
      }
    }
  });
}
function arenaDrawTelegraphs() {
  var zoom = CAMERA.zoom;
  G.enemies.forEach(function (e) {
    if (e.dead || e.state !== "windup") return;
    var s = worldToScreen(e.x, e.y - 14);
    var prog = 1 - Math.max(0, e.stateT) / (e.windupMax || 0.6);
    if (e.role === "tanque" || (arenaOn() && e.slamX !== undefined &&
        e.role === "tanque")) {
      var ts = worldToScreen(e.slamX, e.slamY);
      ctx.fillStyle = "rgba(214,58,47," + (0.14 + prog * 0.2) + ")";
      ctx.beginPath();
      ctx.ellipse(ts.x, ts.y, 108 * zoom, 108 * zoom * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,120,90,.95)"; ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.ellipse(ts.x, ts.y, 108 * zoom, 108 * zoom * 0.82, 0, 0, Math.PI * 2);
      ctx.stroke(); ctx.setLineDash([]);
      return;
    }
    var isShooter = e.role === "atirador" || e.type === "slinger" ||
      e.type === "alien_plasma";
    var isCharger = e.role === "investidor";
    if (!isShooter && !isCharger) return;
    var len = (isCharger ? 340 : 430) * zoom;
    var ex = s.x + Math.cos(e.lockAng) * len;
    var ey = s.y + Math.sin(e.lockAng) * len;
    if (isCharger) {
      ctx.save();
      ctx.translate(s.x, s.y + 14 * zoom);
      ctx.rotate(e.lockAng);
      ctx.fillStyle = "rgba(214,58,47," + (0.13 + prog * 0.18) + ")";
      ctx.fillRect(10, -24 * zoom, len, 48 * zoom);
      ctx.strokeStyle = "rgba(255,170,140,.9)"; ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.strokeRect(10, -24 * zoom, len, 48 * zoom);
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }
    /* linha fina de mira do atirador (arena e nós) */
    ctx.strokeStyle = "rgba(255,70,50," + (0.35 + prog * 0.55) + ")";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,120,90,.95)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(ex, ey, 9 + prog * 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,120,90,.95)";
    ctx.fillRect(ex - 2, ey - 2, 4, 4);
  });
}
function arenaDrawAim() {
  var c = arenaC(), p = G.player;
  if (!c || c.phase !== "play" || p.dead || G.state !== "playing") return;
  var zoom = CAMERA.zoom;
  var ps = worldToScreen(p.x, p.y - 10);
  var showAttack = false, ang = p.facing;
  if (arenaAim.active && arenaAim.kind === "attack" && arenaAim.dragged) {
    showAttack = true; ang = arenaAim.ang;
  } else if (arenaMouse.seen && !fvCoarse()) {
    showAttack = true;
    var w = screenToWorld(arenaMouse.x, arenaMouse.y);
    ang = Math.atan2(w.y - p.y, w.x - p.x);
  } else if (typeof PAD !== "undefined" && PAD.aimActive) {
    showAttack = true; ang = PAD.aimAng;
  }
  if (showAttack) {
    var W = WEAPONS[p.weapon];
    var range = arenaWeaponRange() * zoom;
    if (W.kind === "ranged") {
      var ex = ps.x + Math.cos(ang) * range;
      var ey = ps.y + Math.sin(ang) * range;
      ctx.strokeStyle = "rgba(255,243,221,.85)"; ctx.lineWidth = 3.5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(ps.x, ps.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,209,102,.95)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ex, ey, 13, 0, Math.PI * 2); ctx.stroke();
    } else {
      var arc = p.atkArc;
      ctx.fillStyle = "rgba(255,243,221,.20)";
      ctx.beginPath();
      ctx.moveTo(ps.x, ps.y);
      ctx.arc(ps.x, ps.y, range, ang - arc / 2, ang + arc / 2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,243,221,.9)"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ps.x, ps.y, range, ang - arc / 2, ang + arc / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ps.x, ps.y);
      ctx.lineTo(ps.x + Math.cos(ang - arc / 2) * range,
                 ps.y + Math.sin(ang - arc / 2) * range);
      ctx.moveTo(ps.x, ps.y);
      ctx.lineTo(ps.x + Math.cos(ang + arc / 2) * range,
                 ps.y + Math.sin(ang + arc / 2) * range);
      ctx.stroke();
    }
    /* alvo da auto-mira destacado */
    var near = arenaNearestEnemy(arenaWeaponRange() + 46);
    if (near && Math.abs(angleDiff(
        Math.atan2(near.y - p.y, near.x - p.x), ang)) < 0.65) {
      var ns = worldToScreen(near.x, near.y - 18);
      ctx.strokeStyle = "rgba(255,209,102,.98)"; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(ns.x, ns.y + 26, 34, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (arenaAim.active && arenaAim.kind === "super" && arenaAim.dragged) {
    var d = (60 + arenaAim.dist * 280) * zoom;
    var ax = ps.x + Math.cos(arenaAim.ang) * d;
    var ay = ps.y + Math.sin(arenaAim.ang) * d;
    var rad = (p.ability === "grito" ? 258
      : p.ability === "redemoinho" ? 178 : 205) * zoom;
    if (p.ability === "benzimento") { ax = ps.x; ay = ps.y; }
    ctx.fillStyle = c.superCharge >= 100
      ? "rgba(255,201,61,.22)" : "rgba(227,168,216,.18)";
    ctx.beginPath();
    ctx.ellipse(ax, ay, rad, rad * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c.superCharge >= 100 ? "#ffc93d" : "#e3a8d8";
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 9]);
    ctx.beginPath();
    ctx.ellipse(ax, ay, rad, rad * 0.84, 0, 0, Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,243,221,.8)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ps.x, ps.y); ctx.lineTo(ax, ay); ctx.stroke();
  }
}
var _arenaDrawNameplates = drawNameplates;
drawNameplates = function () {
  if (!G || (G.state !== "playing" && G.state !== "dialogue")) return;
  if (!arenaOn()) {
    _arenaDrawNameplates();
    /* telegrafia de mira dos atiradores também nos nós/campanha */
    var dpr0 = canvas.width / Math.max(1, view.w);
    ctx.save();
    ctx.setTransform(dpr0, 0, 0, dpr0, 0, 0);
    try { arenaDrawTelegraphs(); } catch (e) {}
    ctx.restore();
    return;
  }
  var c = arenaC(), p = G.player;
  var dpr = canvas.width / Math.max(1, view.w);
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var zoom = CAMERA.zoom;
  /* cristais + mina + setas */
  var ms = worldToScreen(c.mine.x, c.mine.y);
  if (ms.x > -90 && ms.x < view.w + 90 && ms.y > -90 && ms.y < view.h + 90) {
    fvRing(ms.x, ms.y + 16 * zoom, Math.max(34, 66 * zoom),
      "rgba(125,216,255,.6)", 3);
    ctx.font = "800 12px Sora, sans-serif"; ctx.textAlign = "center";
    var mw = ctx.measureText("MINA DE CRISTAL").width + 16;
    ctx.fillStyle = "rgba(13,7,4,.72)";
    ctx.fillRect(ms.x - mw / 2, ms.y - 118 * zoom - 12, mw, 20);
    ctx.fillStyle = "#bfeaff";
    ctx.fillText("MINA DE CRISTAL", ms.x, ms.y - 118 * zoom + 2);
  }
  c.crystals.forEach(function (cr) {
    var s = worldToScreen(cr.x, cr.y);
    var bob = Math.sin(cr.t * 4) * 5;
    if (s.x < -30 || s.x > view.w + 30 || s.y < -30 || s.y > view.h + 30) {
      var ax = Math.max(28, Math.min(view.w - 28, s.x));
      var ay = Math.max(84, Math.min(view.h - 96, s.y));
      var ang = Math.atan2(s.y - ay, s.x - ax);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
      ctx.fillStyle = "rgba(125,216,255,.95)";
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -9);
      ctx.lineTo(-3, 0); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
      ctx.restore();
      return;
    }
    var sz = Math.max(15, 21 * zoom) * (cr.delay > 0 ? 0.82 : 1);
    fvRing(s.x, s.y + 9, sz * 1.25, "rgba(125,216,255,.7)", 2.5);
    ctx.save(); ctx.translate(s.x, s.y - 14 + bob);
    ctx.fillStyle = "#39b6e8";
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.62, 0);
    ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.62, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.62, 0);
    ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(13,7,4,.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.62, 0);
    ctx.lineTo(0, sz); ctx.lineTo(-sz * 0.62, 0); ctx.closePath(); ctx.stroke();
    ctx.restore();
  });
  /* anéis de facção */
  G.enemies.forEach(function (e) {
    if (e.dead || e.state === "spawn" || arenaEnemyHidden(e)) return;
    var s = worldToScreen(e.x, e.y);
    if (s.x < -80 || s.x > view.w + 80 || s.y < -100 || s.y > view.h + 80) return;
    fvRing(s.x, s.y + Math.max(14, (e.r + 10) * zoom),
      Math.max(26, (e.r + 16) * zoom), "rgba(255,70,50,.95)", 3.5);
  });
  if (!p.dead) {
    var ps0 = worldToScreen(p.x, p.y);
    fvRing(ps0.x, ps0.y + Math.max(15, 26 * zoom),
      Math.max(30, 40 * zoom), "rgba(80,230,140,.98)", 4);
    fvRing(ps0.x, ps0.y + Math.max(15, 26 * zoom),
      Math.max(24, 32 * zoom), "rgba(255,209,102,.9)", 2.5);
    /* cristais na mão orbitando */
    for (var oi = 0; oi < c.carried; oi++) {
      var oa = G.time * 2.4 + oi * (Math.PI * 2 / Math.max(1, c.carried));
      var ox = ps0.x + Math.cos(oa) * 42, oy = ps0.y - 34 + Math.sin(oa) * 12;
      ctx.fillStyle = "#39b6e8";
      ctx.beginPath(); ctx.moveTo(ox, oy - 9); ctx.lineTo(ox + 6, oy);
      ctx.lineTo(ox, oy + 9); ctx.lineTo(ox - 6, oy); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(13,7,4,.8)"; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  arenaDrawBushCanopy();
  arenaDrawTelegraphs(); /* mira telegrafada lê por cima do capim */
  arenaDrawAim();
  /* placas grossas vida+nome */
  G.enemies.forEach(function (e) {
    if (e.dead || e.state === "spawn" || arenaEnemyHidden(e)) return;
    var s = worldToScreen(e.x, e.y);
    if (s.x < -90 || s.x > view.w + 90 || s.y < -110 || s.y > view.h + 90) return;
    var scale = ARENA_ROLES[e.role] ? ARENA_ROLES[e.role].scale : 1.34;
    arenaPlate(s.x, s.y - Math.max(76, (e.r + 58) * zoom * scale),
      e.roleName || "Rival", e.hp, e.maxHp, "#ffc9b8", "#e23a2a");
  });
  if (!p.dead) {
    var ps = worldToScreen(p.x, p.y);
    arenaPlate(ps.x, ps.y - Math.max(92, 96 * zoom), fvShortName(),
      p.hp, p.maxHp, "#b8f0b8", "#2ecc71");
    if (arenaPlayerHidden()) {
      ctx.font = "800 12px Sora, sans-serif"; ctx.textAlign = "center";
      ctx.fillStyle = "rgba(13,7,4,.72)";
      var hw = ctx.measureText("ESCONDIDO NO CAPIM").width + 16;
      ctx.fillRect(ps.x - hw / 2, ps.y + 34, hw, 20);
      ctx.fillStyle = "#9df0b8";
      ctx.fillText("ESCONDIDO NO CAPIM", ps.x, ps.y + 48);
    }
  }
  ctx.restore();
};

/* ---------- encaixes no motor ---------- */
var _arenaUpdate = update;
update = function (dt) {
  if (arenaOn() && G.state === "playing" && arenaC().phase === "intro") {
    CAM_DT = dt;
    colheitaTick(dt);
    clampCam(false);
    arenaSyncScore();
    return;
  }
  if (arenaOn() && G.state === "playing" && arenaC().phase === "play" &&
      !G.player.dead) {
    /* segurar ATAQUE sem arrastar: auto-mira repetida; mouse segurado idem */
    if (arenaAim.active && arenaAim.kind === "attack" && !arenaAim.dragged &&
        performance.now() - arenaAim.startT > 380 &&
        G.player.atkCd <= 0) {
      arenaAim.holdFired = true;
      arenaFireAttack(arenaAutoAimAng());
    } else if (arenaMouse.down && !fvCoarse() && G.player.atkCd <= 0) {
      tryAttack();
    }
  }
  return _arenaUpdate(dt);
};
var _arenaEndGame = endGame;
endGame = function (won, reason) {
  if (arenaOn()) {
    if (!won && G.player.dead) return; /* renasce na base, não acaba */
    finishColheita(!!won, won ? null : "tempo");
    return;
  }
  return _arenaEndGame(won, reason);
};
var _arenaGoToMenu = goToMenu;
goToMenu = function () {
  arenaSetModeUI(false);
  arenaRestoreCamera();
  return _arenaGoToMenu();
};
var _arenaStartGame = startGame;
startGame = function (buildChoice) {
  if (!COLH.pending) {
    arenaSetModeUI(false);
    arenaRestoreCamera();
  }
  return _arenaStartGame(buildChoice);
};
var _arenaOpenBuildScreen = openBuildScreen;
openBuildScreen = function (mode, campaignMapIdx) {
  var r = _arenaOpenBuildScreen(mode, campaignMapIdx);
  if (mode === "colheita") {
    $("buildModeNote").textContent =
      "COLHEITA DA FRONTEIRA · ARENA (partida rápida) — a mina no centro " +
      "solta cristais: junte " + COLHEITA_NEED + " e segure a contagem de " +
      COLHEITA_HOLD + "s contra o time rival. Arraste o ATAQUE pra mirar " +
      "(toque rápido = auto-mira), acerte rivais pra carregar a SUPER e " +
      "use o capim alto pra se esconder. Caiu? Renace na base e espalha " +
      "os cristais. Recompensa em moedas e Poeira; sua run salva fica intacta.";
  }
  return r;
};
var _arenaUpdateHUD = updateHUD;
updateHUD = function () {
  var r = _arenaUpdateHUD();
  if (arenaOn()) {
    var c = arenaC();
    var charge = Math.floor(c.superCharge || 0);
    ui.btnAbility.style.setProperty("--cd", String(100 - charge));
    ui.btnAbility.classList.toggle("super-ready", charge >= 100);
    ui.btnAbility.classList.toggle("is-ready", false);
    ui.cdAbility.textContent = charge >= 100 ? "PRONTA!" : charge + "%";
    arenaSyncScore();
  }
  return r;
};
/* saturação/contraste do combate um pouco mais vivos (véu quente leve) */
var _arenaDraw = draw;
draw = function () {
  var r = _arenaDraw();
  if (G && (G.state === "playing" || G.state === "dialogue")) {
    var dpr = canvas.width / Math.max(1, view.w);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "overlay";
    ctx.fillStyle = arenaOn() ? "rgba(255,160,80,.16)" : "rgba(255,150,80,.09)";
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }
  return r;
};
window.addEventListener("resize", function () {
  if (arenaOn()) arenaSetCamera();
});

/* hooks de teste da arena (mesmo espírito do __colheita) */
if (window.__colheita) {
  var _arenaColhState = window.__colheita.state;
  window.__colheita.state = function () {
    var s = _arenaColhState();
    var c = arenaC();
    if (c) {
      s.phase = c.phase;
      s.superCharge = c.superCharge;
      s.deaths = c.deaths;
      s.respawnT = c.respawnT;
      s.playerHidden = arenaPlayerHidden();
      s.rivals = G.enemies.filter(function (e) { return !e.dead; })
        .map(function (e) {
          return { role: e.role, x: Math.round(e.x), y: Math.round(e.y),
            hp: e.hp, state: e.state, hidden: arenaEnemyHidden(e) };
        });
      s.playerPos = { x: Math.round(G.player.x), y: Math.round(G.player.y) };
      s.zoom = CAMERA.zoom;
      s.arenaMode = document.body.classList.contains("arena-mode");
    }
    return s;
  };
  window.__colheita.skipIntro = function () {
    var c = arenaC();
    if (c && c.phase === "intro") { c.introT = 0; arenaIntroTick(0); }
    return window.__colheita.state();
  };
  window.__colheita.setSuper = function (n) {
    var c = arenaC();
    if (c) { c.superCharge = Math.max(0, Math.min(100, n)); updateHUD(); }
    return window.__colheita.state();
  };
  window.__colheita.castSuper = function () {
    arenaCastSuper(null, 0);
    return window.__colheita.state();
  };
  window.__colheita.teleport = function (x, y) {
    G.player.x = x; G.player.y = y;
    if (typeof clampCam === "function") clampCam(true);
    return window.__colheita.state();
  };
  window.__colheita.hurt = function (n) {
    G.player.iframes = 0;
    damagePlayer(n || 999, 0, null);
    return window.__colheita.state();
  };
  window.__colheita.spawnRival = function (role) {
    arenaSpawnRival(role || "flanqueador", 0);
    return window.__colheita.state();
  };
}
