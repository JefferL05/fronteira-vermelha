"use strict";
/* ---- Arena e missões dos nós ---- */
function setupArena(node) {
  cancelDynamicEvent("troca de nó", true);
  if (typeof clearTempWeapons === "function") clearTempWeapons(true);
  var ch = CHAPTERS[node.chapter - 1];
  if (!ch.campaign) { G.hazards = []; G.debris = []; G.env = null; }
  buildWorld(ch.biome, node);
  setSceneForNode(node);
  /* Fase 4: rastreio de secretas recomeça a cada nó */
  missionManager();
  G.secretTrack = newSecretTrack();
  G.secretTrack.destructibles = obstacles.filter(function (o) {
    return BULL_SPLIT.destructible.indexOf(o.type) >= 0;
  }).length;
  groundCache = null;
  clearEnemies();
  G.queue = []; G.projectiles = []; G.shots = []; G.firePatches = [];
  G.explosions = []; G.pickups = []; G.tornado = null; G.miniTornado = null;
  G.blackoutT = 0; G.intermission = null; G.waveActive = false;
  G.defense = null; G.escort = null; G.exitZone = null; G.collectItems = [];
  ui.bossWrap.classList.add("hidden");
  ui.defenseWrap.classList.add("hidden");
  var p = G.player;
  p.kx = 0; p.ky = 0; p.lungeX = 0; p.lungeY = 0; p.atkT = 0; p.dodgeT = 0;
  p.iframes = Math.max(p.iframes, 0.6);
  if (node.mission === "escort" || node.mission === "flee") { p.x = 300; p.y = 690; }
  else if ((node.mission === "boss" || node.mission === "miniboss") && node.chapter === 2) { p.x = 1150; p.y = 720; }
  else if (node.mission === "boss" || node.mission === "miniboss") { p.x = 800; p.y = 720; }
  else if (node.chapter === 2) { p.x = 360; p.y = 600; }
  else { p.x = 800; p.y = 820; }
  p.facing = -Math.PI / 2;
  G.npc.active = node.chapter === 1 && node.layer === 0;
  if (G.npc.active) { G.npc.x = 858; G.npc.y = 748; }
  clampCam(true);
}
function queueForBudget(budget, chapterId, eliteChance) {
  budget = Math.max(1, Math.round(budget * TWEAK.budget));
  var ch = CHAPTERS[chapterId - 1];
  var weights = {};
  for (var k in ch.weights) weights[k] = ch.weights[k];
  if (G.run && G.run.flyerBoost) {
    if (weights.carcara) weights.carcara *= 2.2;
    if (weights.wasp) weights.wasp *= 1.8;
  }
  var types = Object.keys(weights);
  var totalW = types.reduce(function (a, t) { return a + weights[t]; }, 0);
  var q = [], spent = 0, guard = 0;
  while (spent < budget && guard++ < 80) {
    var roll = gameRandom() * totalW, type = types[0];
    for (var i = 0; i < types.length; i++) {
      roll -= weights[types[i]];
      if (roll <= 0) { type = types[i]; break; }
    }
    var cost = ENEMIES[type].cost;
    if (spent + cost > budget + 1 && q.length) {
      type = types.reduce(function (a, t) {
        return ENEMIES[t].cost < ENEMIES[a].cost ? t : a;
      }, types[0]);
      cost = ENEMIES[type].cost;
    }
    spent += cost;
    var elite = null;
    var chance = (eliteChance || 0) + (G.run ? G.run.eliteBonus : 0);
    if (gameRandom() < chance) {
      var mods = Object.keys(ELITES);
      elite = mods[Math.floor(gameRandom() * mods.length)];
    }
    q.push({ type: type, elite: elite,
      formation: type === "carcara" || ENEMIES[type].arch === "flyer"
        ? "flock" : (gameRandom() < 0.18 ? "ring" : "edge"),
      interval: 0.42, event: null, pack: 0 });
  }
  /* encontro de orçamento alto na campanha: 1 elite exclusivo do mapa
     substitui o último comum (dificuldade por combinação, não por massa) */
  if (ch.campaign && budget >= 15 && q.length > 2 && gameRandom() < 0.55) {
    var emap = campaignMap(ch.campaign);
    q[q.length - 1] = { type: emap.eliteIds[Math.floor(gameRandom() * 2)],
      elite: null, formation: "edge", interval: 0.6, event: null, pack: 9 };
  }
  return q;
}
function nodeWaveBudgets(node) {
  var def = MISSION_DEFS[node.mission];
  var mult = CHAPTERS[node.chapter - 1].budgetMult;
  return def.waves.map(function (w) { return Math.max(4, Math.round(w * mult)); });
}
function startMissionNode(node) {
  setupArena(node);
  var def = MISSION_DEFS[node.mission];
  G.mission = {
    kind: def.kind, def: def, active: false, started: false,
    collected: 0, need: def.need || 0, targetDead: false, target: null,
    calls: 0, waveIdx: 0, progressStage: 0, done: false
  };
  G.nodeStats = {
    t: 0, damageTaken: 0, tornadoKills0: G.tornadoKills,
    defenseHp0: 0, optional: node.optional
  };
  G.missionT = 0; G.reinforceT = 16; G.tornadoT = 12;
  G.state = "playing";
  ui.hud.classList.remove("hidden");
  setControls(true);
  var p = G.player;
  var campM = CHAPTERS[node.chapter - 1].campaign
    ? campaignMap(CHAPTERS[node.chapter - 1].campaign) : null;
  if (def.kind === "destroy") {
    G.mission.structuresLeft = def.structures || 3;
    var spotsD = [[420, 320], [1180, 320], [800, 880]];
    spotsD.forEach(function (sp) {
      var ob = addOb(campM && campM.idx === 12 ? "machine" : "struct",
        sp[0] - 42, sp[1] - 42, 84, 84,
        { c1: campM ? campM.prop : "#4c4f3d", c2: campM ? campM.prop2 : "#6e7257",
          c3: campM ? campM.accent : "#ffb37a", missionTarget: true, hpMult: 1.5 });
      ob.label = "gerador";
    });
    buildObstacleGrid();
    p.x = 800; p.y = 760;
  } else if (def.kind === "defend") {
    var hp = Math.round((def.defenseHp || 340) * (node.chapter === 2 ? 1.15 : 1) *
      (campM ? 1 + campM.idx * 0.05 : 1));
    G.defense = campM
      ? { x: 800, y: 500, r: 44, hp: hp, maxHp: hp,
          name: "Posto de " + campM.short, kind: "gate", flash: 0 }
      : node.chapter === 2
      ? { x: 800, y: 600, r: 42, hp: hp, maxHp: hp, name: "Porteira da ponte", kind: "gate", flash: 0 }
      : { x: 800, y: 425, r: 46, hp: hp, maxHp: hp, name: "Barracas da quermesse", kind: "stalls", flash: 0 };
    G.nodeStats.defenseHp0 = hp;
    /* nasce fora de obstáculo: cap.1 ao sul das barracas (antes caía na
       borda do poço), cap.2 na ponte a oeste da porteira (antes, no rio) */
    if (campM) { p.x = G.defense.x; p.y = G.defense.y + 110; }
    else if (node.chapter === 2) { p.x = 620; p.y = 600; }
    else { p.x = G.defense.x; p.y = G.defense.y + 95; }
  } else if (def.kind === "collect") {
    G.mission.need = def.need + (node.chapter === 2 || campM ? 1 : 0);
    var spots = campM
      ? [[340, 320], [1260, 320], [800, 600], [420, 880], [1180, 880], [800, 300]]
      : node.chapter === 2
      ? [[340, 300], [560, 860], [800, 600], [1040, 470], [1300, 850], [1180, 760]]
      : [[360, 430], [1240, 430], [800, 430], [360, 760], [1240, 760]];
    spots.slice(0, G.mission.need).forEach(function (sp) {
      addPickup("item", sp[0], sp[1], 1);
      G.pickups[G.pickups.length - 1].life = 9999;
    });
  } else if (def.kind === "escort") {
    var ehp = Math.round((def.defenseHp || 300) * (node.chapter === 2 ? 1.15 : 1));
    G.escort = { x: 270, y: 600, r: 38, hp: ehp, maxHp: ehp,
      name: campM ? "Transporte de " + campM.short : "Carroça da Dona Cida",
      kind: "cart", flash: 0, walk: 0, moving: false };
    G.defense = G.escort;
    G.nodeStats.defenseHp0 = ehp;
    p.x = 270; p.y = 700;
  } else if (def.kind === "flee") {
    G.exitZone = { x: 1440, y: 360, r: 72 }; /* fora do muro leste: saída alcançável sem contorno escondido */
    p.x = 300; p.y = 600;
  }
  clampCam(true);
  var sub = sceneTime().name + " · " + missionObjectiveText() +
    (node.optional ? " · Opcional: " + OPTIONAL_DEFS[node.optional].text : "");
  showBanner(nodeTitle(node).toUpperCase(), sub);
  if (G.npc.active && !G.npc.talked) {
    /* primeiro nó: conversa com Dona Cida antes da horda (Fase 0 preservada) */
    G.mission.started = false;
  } else {
    beginNodeCombat();
  }
  updateHUD();
}
function beginNodeCombat() {
  var node = G.node, m = G.mission;
  if (!node || !m || m.started) return;
  m.started = true; m.active = true;
  G.npc.active = false;
  planDynamicEvent(m.kind);
  var def = m.def;
  if (def.kind === "boss" || def.kind === "miniboss") {
    if (node.bossKind === "elite" && CHAPTERS[node.chapter - 1].campaign) {
      /* mini-chefe próprio do mapa (barra/nome/moveset/fases) + escolta */
      var mmb = campaignMap(CHAPTERS[node.chapter - 1].campaign);
      var mini = spawnEnemy(mmb.minibossId, { x: 1150, y: 450 });
      m.target = mini;
      G.queue = queueForBudget(7, node.chapter, 0.05);
      G.queue.push({ type: mmb.eliteIds[0], elite: null, formation: "edge",
        interval: 2.5, event: null, pack: 9 });
      showBanner(mini.ficha.name.toUpperCase(), mini.ficha.title +
        " · mini-chefe de " + mmb.short);
      AudioSys.roar();
    } else if (node.bossKind === "elite") {
      var gch = CHAPTERS[node.chapter - 1];
      var guardType = "brute";
      var guard = spawnEnemy(guardType, { x: 1150, y: 450, elite: "leader", hpMult: 2.4 });
      guard.isHuntTarget = true;
      guard.huntName = gch.campaign
        ? "Guardião de " + campaignMap(gch.campaign).short : "Guardião da ponte";
      m.target = guard; m.kind = "hunt";
      G.queue = queueForBudget(9, node.chapter, 0.1);
      showBanner(guard.huntName.toUpperCase(),
        "Elite Líder: derrube ele e os reforços perdem o rumo");
      AudioSys.grunt();
    } else {
      var boss = spawnEnemy("boss", { bossKind: node.bossKind,
        x: node.chapter === 2 ? 1150 : 800, y: node.chapter === 2 ? 450 : 380 });
      m.target = boss;
      if (node.bossKind === "carcRei") AudioSys.king();
      else if (node.bossKind === "boitata") AudioSys.boitata();
      else AudioSys.roar();
      var bossDef2 = BOSSES[node.bossKind];
      showBanner(bossDef2.name.toUpperCase(),
        bossDef2.campaign
          ? campaignMap(bossDef2.campaign).mechName +
            " · ele destrói a arena em fases — saia dos círculos"
          : node.bossKind === "carcRei" ? "Rasantes em sequência — quando ele pousar, bata sem dó"
          : node.bossKind === "boitata" ? "Cuidado com o rastro e a baforada em cone"
          : "Quando ele baixar a cabeça, saia da frente!");
    }
    G.waveActive = true;
    updateHUD();
    return;
  }
  if (def.kind === "hunt") {
    var hch = CHAPTERS[node.chapter - 1];
    var kinds = hch.campaign
      ? campaignMap(hch.campaign).commonIds.concat(campaignMap(hch.campaign).eliteIds)
      : node.chapter === 2 ? ["horn", "fire", "brute"] : ["horn", "boar", "brute"];
    var tType = kinds[Math.floor(gameRandom() * kinds.length)];
    var target = spawnEnemy(tType, {
      x: node.chapter === 2 || hch.campaign ? 1250 : 800, y: 260,
      elite: ENEMIES[tType].category === "elite" ? null
        : gameRandom() < 0.5 ? "leader" : "armored",
      hpMult: ENEMIES[tType].category === "elite" ? 1 : 1.15, huntTarget: true,
      huntName: hch.campaign ? ENEMIES[tType].name + " marcado"
        : tType === "horn" ? "Tocador marcado" : tType === "fire" ? "Fogo marcado" : "Elite marcado"
    });
    m.target = target;
    G.queue = queueForBudget(nodeWaveBudgets(node)[0], node.chapter, 0.03);
  } else {
    startNodeWave(0);
    return;
  }
  G.waveActive = true;
  G.spawnT = 0.5;
  updateHUD();
}
function startNodeWave(idx) {
  var node = G.node, m = G.mission;
  if (!node || !m) return;
  var budgets = nodeWaveBudgets(node);
  m.waveIdx = idx;
  G.nodeWave = idx + 1;
  G.nodeWavesTotal = budgets.length;
  G.queue = queueForBudget(budgets[idx] || 8, node.chapter,
    m.kind === "elite" ? 0.16 : 0.035 + node.layer * 0.008);
  if (m.kind === "elite" && idx === budgets.length - 1) {
    var ech = CHAPTERS[node.chapter - 1];
    if (ech.campaign) {
      var em = campaignMap(ech.campaign);
      em.eliteIds.forEach(function (eid) {
        G.queue.push({ type: eid, elite: null, formation: "edge",
          interval: 0.8, event: null, pack: 9 });
      });
      showBanner("ELITES DE " + em.short.toUpperCase(),
        ENEMIES[em.eliteIds[0]].name + " e " + ENEMIES[em.eliteIds[1]].name);
    } else {
      G.queue.push({ type: "brute", elite: "armored", formation: "edge",
        interval: 0.5, event: null, pack: 9 });
    }
  }
  G.waveActive = true;
  G.intermission = null;
  G.spawnT = 0.45;
  if (G.player.flags.waveShield) G.player.shield = Math.max(G.player.shield, G.player.flags.waveShield);
  if (G.player.charShield) G.player.shield = Math.max(G.player.shield, G.player.charShield);
  if (idx > 0) showBanner("REFORÇOS!", missionObjectiveText());
  updateHUD();
}
function nodeWaveCleared() {
  var node = G.node, m = G.mission;
  if (!node || !m || m.done) return;
  if (m.kind === "destroy" && (m.structuresLeft || 0) > 0) {
    /* horda limpa mas estruturas de pé: reforço leve e objetivo segue */
    G.queue = queueForBudget(5, node.chapter, 0.04);
    G.waveActive = true; G.spawnT = 1.2;
    showBanner("ESTRUTURAS AINDA DE PÉ",
      "Derrube os geradores marcados — restam " + m.structuresLeft);
    updateHUD();
    return;
  }
  var budgets = nodeWaveBudgets(node);
  if ((m.kind === "survive" || m.kind === "defend" || m.kind === "elite" ||
       m.kind === "destroy") &&
      m.waveIdx < budgets.length - 1) {
    dropWaveRewards(1);
    showBanner("RESPIRO", "Pegue moedas e cura — a próxima leva vem aí");
    G.intermission = { t: 4, next: m.waveIdx + 1 };
    updateHUD();
    return;
  }
  completeMissionNode();
}
function missionObjectiveText() {
  var node = G.node, m = G.mission;
  if (!node) return "Escolha o caminho no mapa";
  if (G.npc.active && !G.npc.talked) return "Fale com Dona Cida";
  if (!m) return nodeTitle(node);
  var remain = mainEnemyCount();
  switch (m.kind) {
    case "defend": return "Defenda: " + (G.defense ? G.defense.name : "estrutura") +
      " · " + Math.max(0, Math.ceil(G.defense ? G.defense.hp : 0)) + " de vida";
    case "hunt": return m.target && !m.target.dead
      ? "◎ Derrube " + (m.target.huntName || "o alvo marcado") + " (" +
        Math.max(0, Math.ceil(m.target.hp)) + "/" + m.target.maxHp + ")"
      : "Alvo derrubado!";
    case "destroy": return "✸ Derrube as estruturas marcadas · restam " +
      (m.structuresLeft || 0) + " · cobertura destrutível protege você";
    case "collect": return "Colete as cargas ▣ " + m.collected + "/" + m.need + " sob pressão";
    case "escort": return G.escort
      ? "Escolte " + G.escort.name + " até a saída · " + Math.round(Math.max(0, Math.min(100,
          (G.escort.x - 270) / (1320 - 270) * 100))) + "% do caminho" +
        (G.escort.moving ? "" : " · fique perto dela para andar")
      : "Escolte o transporte";
    case "flee": return "Atravesse até a saída verde 🌪";
    case "boss": case "miniboss": return "Derrube " +
      (node.bossKind === "elite" ? nodeTitle(node).replace(" (mini-chefe)", "")
        : BOSSES[node.bossKind].name) +
      (G.boss && !G.boss.dead ? " · fase " + (G.boss.bossPhase || 1) + "/3" : "");
    default: return "Sobreviva: derrote todos · leva " + (m.waveIdx + 1) + "/" +
      Math.max(1, nodeWaveBudgets(node).length) + " · restam " + remain;
  }
}
function enemyTarget(e) {
  if (e.targetKind === "defense" && G.defense && G.defense.hp > 0 &&
      G.mission && (G.mission.kind === "defend" || G.mission.kind === "escort"))
    return G.defense;
  return G.player;
}
function hitTarget(e, amount, angle) {
  var tgt = enemyTarget(e);
  if (tgt === G.defense) {
    if (Math.hypot(e.x - tgt.x, e.y - tgt.y) < e.r + tgt.r + 24) damageDefense(amount, e);
    return;
  }
  damagePlayer(amount, angle, e);
}
function damageDefense(amount, source) {
  var d = G.defense;
  if (!d || d.hp <= 0 || !G.mission || G.mission.done) return;
  amount = Math.max(1, Math.round(amount * 0.5)); /* estrutura tem armadura própria */
  d.hp -= amount;
  d.flash = 0.18;
  floater(d.x, d.y - d.r - 26, d.name + " -" + amount, "#ff8a75", 15);
  burst(d.x, d.y - 10, 8, ["#c9a06b", "#8a5f34", "#e2c491"], 100, 0.45, 4);
  addShake(2.5);
  AudioSys.slam();
  updateHUD();
  if (d.hp <= 0) {
    d.hp = 0;
    G.mission.done = true;
    burst(d.x, d.y, 40, ["#c93a2b", "#e2c491", "#5b3a22"], 190, 0.9, 6);
    endGame(false, G.mission.kind === "escort"
      ? "A carroça da Dona Cida quebrou no caminho e a carga se perdeu. Na próxima rota, fique entre ela e a horda."
      : d.name + " caiu para a horda. Na próxima, derrube primeiro quem mira na estrutura — o anel da defesa mostra o perigo.");
  }
}
function updateMission(dt) {
  var node = G.node, m = G.mission, p = G.player;
  if (!node || !m || m.done) return;
  G.missionT += dt;
  if (G.nodeStats) G.nodeStats.t += dt;
  if (G.defense) G.defense.flash = Math.max(0, (G.defense.flash || 0) - dt);
  /* tornados de nó: fuga tem vento periódico; desafio Vento forte também */
  var tornadoEvery = m.kind === "flee" ? 16 : (G.run && G.run.tornadoEvery ? G.run.tornadoEvery : 0);
  if (TWEAK.tornado <= 0) tornadoEvery = 0;
  else if (tornadoEvery) tornadoEvery = tornadoEvery / TWEAK.tornado;
  if (tornadoEvery && m.started && !G.tornado && !dynamicEventActive()) {
    G.tornadoT -= dt;
    if (G.tornadoT <= 0) {
      G.tornadoT = tornadoEvery;
      startTornado(node.chapter === 2 ? "tornado" : "whirl");
    }
  }
  if (m.kind === "collect" && m.started) {
    G.reinforceT -= dt;
    if (G.reinforceT <= 0 && m.collected < m.need && (m.reinforceCount || 0) < 2) {
      m.reinforceCount = (m.reinforceCount || 0) + 1;
      G.reinforceT = 20;
      G.queue = G.queue.concat(queueForBudget(4, node.chapter, 0.04));
      floater(p.x, p.y - 54, "Mais bichos chegando!", "#ff9a3d", 15);
    }
  }
  if (m.kind === "escort" && G.escort && m.started) {
    var cart = G.escort;
    var near = Math.hypot(p.x - cart.x, p.y - cart.y) < 300;
    cart.moving = near && cart.x < 1320;
    if (cart.moving) {
      cart.x += 36 * dt;
      cart.walk += dt * 7;
      if (Math.random() < 0.25) burst(cart.x - 34, cart.y + 18, 1, ["#c9a06b"], 45, 0.4, 3);
    }
    var progress = (cart.x - 270) / (1320 - 270);
    var stage = progress > 0.66 ? 2 : progress > 0.33 ? 1 : 0;
    if (stage > m.progressStage) {
      m.progressStage = stage;
      G.queue = G.queue.concat(queueForBudget(nodeWaveBudgets(node)[stage] || 7, node.chapter, 0.05));
      showBanner("EMBOSCADA NA ESTRADA!", "Proteja a carroça");
      AudioSys.bark();
    }
  }
}
function checkMissionComplete() {
  var node = G.node, m = G.mission, p = G.player;
  if (!node || !m || !m.active || m.done || p.dead) return;
  var clear = !G.queue.length && mainEnemyCount() === 0 && !G.explosions.length;
  if (m.kind === "collect" && m.collected >= m.need) { completeMissionNode(); return; }
  if (m.kind === "hunt" && m.targetDead) { completeMissionNode(); return; }
  if (m.kind === "escort" && G.escort && G.escort.x >= 1320) { completeMissionNode(); return; }
  if (m.kind === "flee" && G.exitZone &&
      Math.hypot(p.x - G.exitZone.x, p.y - G.exitZone.y) < G.exitZone.r) { completeMissionNode(); return; }
  if ((m.kind === "boss" || m.kind === "miniboss") && m.target && m.target.dead && clear) {
    completeMissionNode(); return;
  }
  if (m.kind === "destroy" && (m.structuresLeft || 0) <= 0) {
    completeMissionNode(); return;
  }
  if ((m.kind === "survive" || m.kind === "defend" || m.kind === "elite" ||
       m.kind === "destroy") && clear && !G.intermission) {
    G.waveActive = false;
    nodeWaveCleared();
  }
}
function optionalResult(node) {
  if (!node.optional) return null;
  var st = G.nodeStats || { damageTaken: 0, t: 0, tornadoKills0: G.tornadoKills };
  var ok = false;
  if (node.optional === "noDamage") ok = st.damageTaken <= 0;
  else if (node.optional === "fast") ok = st.t < 80;
  else if (node.optional === "tornado") ok = G.tornadoKills - st.tornadoKills0 >= 2;
  else if (node.optional === "defense")
    ok = G.defense && G.defense.hp >= G.defense.maxHp * 0.85;
  else if (node.optional === "huntFast") ok = (G.mission ? G.mission.calls : 0) < 2;
  return { kind: node.optional, ok: ok, reward: OPTIONAL_DEFS[node.optional].reward };
}
function completeMissionNode() {
  var node = G.node, m = G.mission;
  if (!node || !m || m.done) return;
  m.done = true; m.active = false;
  cancelDynamicEvent("missão principal concluída");
  G.waveActive = false;
  G.queue = []; G.tornado = null; G.projectiles = [];
  G.enemies.slice().forEach(function (e) {
    burst(e.x, e.y, 10, ["#e2c491", "#c9a06b"], 90, 0.5, 4);
    e.dead = true;
  });
  G.enemies.length = 0;
  G.boss = null;
  ui.bossWrap.classList.add("hidden");
  if (G.run.completed.indexOf(node.id) < 0) G.run.completed.push(node.id);
  var opt = optionalResult(node);
  var reward = cappedRewardCoins(Math.round(m.def.reward *
    CHAPTERS[node.chapter - 1].budgetMult *
    (G.run.rewardMult || 1) * (G.player.nodeCoinMult || 1)), node.chapter);
  var gained = gainCoins(reward);
  var optLine = "";
  var extraRelic = false;
  if (opt) {
    G.run.optionalTotal++;
    if (opt.ok) {
      G.run.optionalDone++;
      if (!m.def.relic) extraRelic = true;
      else gained += gainCoins(cappedRewardCoins(opt.reward, node.chapter));
      optLine = "Objetivo opcional cumprido: " + OPTIONAL_DEFS[opt.kind].text +
        (extraRelic ? " — recompensa: escolha de relíquia extra!" : " — +" + opt.reward + " moedas.");
      AudioSys.objective();
    } else {
      optLine = "Objetivo opcional não cumprido: " + OPTIONAL_DEFS[opt.kind].text + ". Sem recompensa extra.";
    }
  }
  var heal = Math.round(20 * G.run.healMult * (G.player.mods ? G.player.mods.healMult : 1));
  G.player.hp = Math.min(G.player.maxHp, G.player.hp + heal);
  var dustGain = 0;
  if (typeof awardDust === "function") {
    dustGain = awardDust(node.type === "boss" ? META_EARN.boss
      : node.type === "miniboss" ? META_EARN.miniboss : META_EARN.node, "nó");
    if (opt && opt.ok) dustGain += awardDust(META_EARN.optional, "opcional");
  }
  if (typeof SAVE !== "undefined" && SAVE) {
    SAVE.stats.nodes++;
    if (node.type === "boss") SAVE.stats.bosses++;
    if (opt && opt.ok) {
      SAVE.stats.optionals++;
      if (opt.kind === "noDamage") unlockAchievement("sem_dano");
      if (opt.kind === "defense") unlockAchievement("defesa_firme");
      if (opt.kind === "huntFast") unlockAchievement("cacada_rapida");
    }
    if (SAVE.stats.nodes >= 50) unlockAchievement("nos50");
    persistSave();
  }
  /* Fase 4: segredo pé no chão + relíquia pendente de missão secundária */
  missionManager();
  if (G.secretTrack.dodges === 0) revealSecret("pe_no_chao");
  var relicChoices = (m.def.relic ? 1 : 0) + (extraRelic ? 1 : 0);
  if (G.pendingMissionRelic) {
    G.pendingMissionRelic = false;
    relicChoices++;
    optLine = (optLine ? optLine + " " : "") +
      "Relíquia da missão secundária liberada para escolher.";
  }
  var text = nodeTitle(node) + " vencido. +" + gained + " moedas, +" + heal +
    " de vida no respiro e +" + dustGain + " de Poeira de Estrada.";
  showNodeResult(node, text, optLine, function () {
    if (relicChoices > 0) {
      G.relicQueue = relicChoices - 1;
      G.afterRelic = "map";
      openRelics();
    } else advanceAfterNode();
  });
  updateHUD();
}
function showNodeResult(node, text, optLine, onContinue) {
  G.state = "result";
  if (typeof persistRunSnapshot === "function") persistRunSnapshot();
  setControls(false);
  ui.map.classList.add("hidden");
  ui.choice.classList.add("hidden");
  $("resultKicker").textContent = node
    ? "CAPÍTULO " + node.chapter + " · " + NODE_TYPES[node.type].label.toUpperCase()
    : "RUN";
  $("resultTitle").textContent = node ? nodeTitle(node).toUpperCase() : "SEGUIU VIAGEM";
  $("resultText").textContent = text;
  var missionLines = typeof missionSummaryHTML === "function"
    ? missionSummaryHTML(node ? node.id : null) : "";
  $("resultLines").innerHTML =
    (optLine ? "<b>Opcional:</b> " + optLine + "<br>" : "") +
    (missionLines ? missionLines + "<br>" : "") +
    "<b>Vida:</b> " + Math.ceil(G.player.hp) + "/" + G.player.maxHp +
    " · <b>Moedas:</b> " + G.coins +
    " · <b>Nós vencidos:</b> " + G.run.completed.length +
    " · <b>Tempo:</b> " + fmtTime(G.time) +
    "<br><b>Build:</b> " + WEAPONS[G.build.weapon].name + " · " +
    G.build.relics.length + " relíquias · " + G.build.fusions.length + " fusões";
  ui.result.classList.remove("hidden");
  var btn = $("resultContinueBtn");
  btn.onclick = function () {
    ui.result.classList.add("hidden");
    AudioSys.mapPick();
    if (onContinue) onContinue();
  };
  btn.focus();
}

/* ---- Descanso e evento: escolha com consequência declarada ---- */
function openChoice(kicker, title, text, options) {
  G.state = "choice";
  setControls(false);
  ui.map.classList.add("hidden");
  $("choiceKicker").textContent = kicker;
  $("choiceTitle").textContent = title;
  $("choiceText").textContent = text;
  $("choiceOutcome").classList.add("hidden");
  $("choiceContinueBtn").classList.add("hidden");
  var grid = $("choiceGrid");
  grid.innerHTML = "";
  grid.classList.remove("hidden");
  options.forEach(function (opt, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "choice-card";
    b.disabled = !!opt.disabled;
    b.innerHTML = "<span class='ico'>" + glyphIco(opt.icon) + "</span><h3>" + (i + 1) + " · " + opt.title + "</h3>" +
      "<p>" + opt.desc + "</p><div class='risk'>" + opt.risk + "</div>";
    b.addEventListener("click", function () { opt.pick(); });
    grid.appendChild(b);
  });
  ui.choice.classList.remove("hidden");
}
function choiceOutcome(text, onContinue) {
  $("choiceGrid").classList.add("hidden");
  var out = $("choiceOutcome");
  out.textContent = text;
  out.classList.remove("hidden");
  var btn = $("choiceContinueBtn");
  btn.classList.remove("hidden");
  btn.onclick = function () {
    ui.choice.classList.add("hidden");
    if (onContinue) onContinue();
    else completeChoiceNode(text);
  };
  btn.focus();
}
function openRest(node) {
  AudioSys.restCue(); /* fogueira acendendo */
  var redeBoa = (typeof runMeta === "function" && runMeta("descanso"));
  var healAmt = Math.round(G.player.maxHp * 0.5 * G.run.healMult *
    (G.player.mods ? G.player.mods.healMult : 1) * (redeBoa ? 1.25 : 1));
  var costArma = redeBoa ? 32 : 40, costBuild = redeBoa ? 44 : 55;
  openChoice("DESCANSO · FOGUEIRA DE ESTRADA", "RESPIRAR OU FORTALECER?",
    "Você só pode escolher uma coisa neste descanso. Curar é grátis; fortalecer custa moedas e vale pela run inteira.",
    [
      { icon: "☾", title: "Dormir e curar", desc: "Recupera " + healAmt + " de vida agora.",
        risk: "Grátis · sem fortalecimento",
        pick: function () {
          G.player.hp = Math.min(G.player.maxHp, G.player.hp + healAmt);
          AudioSys.bless(); fxHealWave();
          choiceOutcome("Você dormiu ouvindo o rio e acordou com +" + healAmt + " de vida.");
        } },
      { icon: "⚔", title: "Afiar a arma", desc: WEAPONS[G.build.weapon].name + " causa +12% de dano pelo resto da run.",
        risk: "Custa " + costArma + " moedas · sem cura", disabled: G.coins < costArma,
        pick: function () {
          if (!spendCoins(costArma)) { AudioSys.denied(); return; }
          G.build.weaponUpgrades++;
          recomputeBuild(); AudioSys.buy();
          choiceOutcome("A lâmina/pedra/corda ficou no ponto: dano da arma agora é " + G.player.dmg + ".");
        } },
      { icon: "✦", title: "Fortalecer a build", desc: "+12 de vida máxima e +4% de velocidade pelo resto da run.",
        risk: "Custa " + costBuild + " moedas · sem cura", disabled: G.coins < costBuild,
        pick: function () {
          if (!spendCoins(costBuild)) { AudioSys.denied(); return; }
          G.build.relicUpgrades++;
          recomputeBuild(); AudioSys.relic();
          choiceOutcome("Benzimento e treino: vida máxima " + G.player.maxHp + " e passo mais leve.");
        } }
    ]);
}
function openEvent(node) {
  var events = [
    {
      kicker: "EVENTO · CAIXA NA ESTRADA", title: "UMA CAIXA LACRADA",
      text: "Uma caixa de carga caiu da carroça de alguém. O lacre está intacto — e o mato ao redor, quieto demais.",
      options: [
        { icon: "▣", title: "Abrir a caixa", desc: "60% de chance de +70 moedas. 40% de emboscada com relíquia no fim.",
          risk: "Risco declarado: 60/40",
          pick: function () {
            if (gameRandom() < 0.6) {
              var g = gainCoins(cappedRewardCoins(70, node.chapter));
              AudioSys.chestCue(); AudioSys.buy();
              choiceOutcome("Dentro havia troco de feira bem guardado: +" + g + " moedas. Ninguém viu, ninguém perdeu.");
            } else {
              ui.choice.classList.add("hidden");
              node.mission = "ambush";
              startMissionNode(node);
              showBanner("EMBOSCADA!", "Era isca — vença e fique com a relíquia");
            }
          } },
        { icon: "➤", title: "Seguir viagem", desc: "Ignora a caixa e ganha +18 moedas de quem paga pela pressa.",
          risk: "Seguro · recompensa menor",
          pick: function () {
            var g = gainCoins(cappedRewardCoins(18, node.chapter)); AudioSys.coin();
            choiceOutcome("Você seguiu viagem e ainda rendeu +" + g + " moedas guiando um viajante perdido.");
          } }
      ]
    },
    {
      kicker: "EVENTO · MORADOR NA HORA ERRADA", title: "SALVAR O MORADOR",
      text: "Um morador ficou preso entre as barracas com a horda chegando. Ajudar custa tempo e moedas — mas a fronteira lembra.",
      options: [
        { icon: "♥", title: "Ajudar o morador", desc: "Paga 25 moedas de mantimento e recebe uma escolha de relíquia da família dele.",
          risk: "Custa 25 moedas · relíquia garantida", disabled: G.coins < 25,
          pick: function () {
            if (!spendCoins(25)) { AudioSys.denied(); return; }
            if (G.run.completed.indexOf(node.id) < 0) G.run.completed.push(node.id);
            ui.choice.classList.add("hidden");
            G.afterRelic = "map";
            showBanner("MORADOR SALVO!", "A família dele abre o baú de relíquias");
            openRelics();
          } },
        { icon: "☾", title: "Descansar escondido", desc: "Recupera 35 de vida longe do barulho.",
          risk: "Seguro · sem relíquia",
          pick: function () {
            var h = Math.round(35 * G.run.healMult);
            G.player.hp = Math.min(G.player.maxHp, G.player.hp + h);
            AudioSys.bless();
            choiceOutcome("Você descansou à sombra e recuperou " + h + " de vida.");
          } }
      ]
    },
    {
      kicker: "EVENTO · GARRAFADA DO FIRMINO", title: "PROVAR A GARRAFADA",
      text: "Seu Firmino deixou uma garrafada “das boas” com um bilhete: “metade cura, metade ensina”. A outra metade do bilhete sumiu.",
      options: [
        { icon: "✦", title: "Beber a garrafada", desc: "50% de curar 60 de vida. 50% de perder 18 de vida na hora.",
          risk: "Risco declarado: 50/50",
          pick: function () {
            if (gameRandom() < 0.5) {
              var h = Math.round(60 * G.run.healMult);
              G.player.hp = Math.min(G.player.maxHp, G.player.hp + h);
              AudioSys.bless(); fxHealWave();
              choiceOutcome("Era das boas mesmo: +" + h + " de vida e um calor no peito.");
            } else {
              G.player.hp = Math.max(1, G.player.hp - 18);
              AudioSys.hurt();
              choiceOutcome("Era a metade que ensina: −18 de vida e uma lição sobre bilhetes incompletos.");
            }
          } },
        { icon: "◉", title: "Vender de volta", desc: "Seu Firmino recompra por 28 moedas, rindo.",
          risk: "Seguro · moedas certas",
          pick: function () {
            var g = gainCoins(cappedRewardCoins(28, node.chapter)); AudioSys.buy();
            choiceOutcome("Ele pagou +" + g + " moedas e disse que a próxima é por conta da casa. Não era.");
          } }
      ]
    }
  ];
  var ev = events[Math.floor(gameRandom() * events.length)];
  openChoice(ev.kicker, ev.title, ev.text, ev.options);
}
