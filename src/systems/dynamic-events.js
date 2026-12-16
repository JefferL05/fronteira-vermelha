/* ===== Expansão Fase 1 — EventDirector =====
   Fundação jogável: plano determinístico por nó/onda, preparação, objetivo,
   recompensa e limpeza. O diretor não cria outro spawner: guardas e bichos
   contaminados nascem por spawnEnemy, partículas por burst/pool e dano por
   damagePlayer/damageEnemy. Inimigos do evento são marcados e NÃO contam
   para limpar a missão principal; se o nó terminar antes, a missão vence e
   o evento é encerrado sem recompensa, sem travar a progressão. */
function newEventDirectorState() {
  return { active: null, plan: null, seq: 0, completed: 0, failed: 0,
    cancelled: 0, lastResult: null, lastDecision: "sem plano" };
}
function eventDirector() {
  if (!G.eventDirector) G.eventDirector = newEventDirectorState();
  return G.eventDirector;
}
function dynamicEventActive() { return !!(G && G.eventDirector && G.eventDirector.active); }
function eventNodeKind() {
  if (G.node && G.mission) return G.mission.kind;
  if (!G.node && G.wave >= 1 && G.wave <= 5) return "legacy";
  return null;
}
function eventDifficulty() {
  if (G.node) return 1 + (G.node.layer || 0) + (G.chapter === 2 ? 3 : 0);
  return Math.max(1, Math.min(5, G.wave || 1));
}
function eventEligibleDefs() {
  var kind = eventNodeKind(), diff = eventDifficulty();
  if (!kind) return [];
  return DYNAMIC_EVENTS.filter(function (def) {
    return def.scheduled && def.weight > 0 &&
      def.chapters.indexOf(G.chapter) >= 0 &&
      def.nodeKinds.indexOf(kind) >= 0 &&
      diff >= def.minDifficulty;
  });
}
function eventContextSeed() {
  var base = G.run ? G.run.seed : 0x51f15e;
  if (G.node) base ^= (G.node.seed || 0) ^ ((G.node.chapter || 1) * 1000003) ^
    ((G.node.layer || 0) * 9176) ^ ((G.node.row || 0) * 131);
  else base ^= (G.wave || 0) * 2654435761;
  return base >>> 0;
}
function planDynamicEvent(source) {
  var dir = eventDirector();
  if (dir.active) cancelDynamicEvent("novo contexto", true);
  dir.plan = null;
  var defs = eventEligibleDefs();
  if (!defs.length) {
    dir.lastDecision = "sem evento elegível neste contexto";
    return null;
  }
  var rng = rngFromSeed(eventContextSeed() ^ 0x6e76656e);
  if (rng() > EVENT_DIRECTOR_RULES.chancePerNode) {
    dir.lastDecision = "sorteio determinístico: nenhum evento neste nó/onda";
    return null;
  }
  var total = defs.reduce(function (sum, def) { return sum + def.weight; }, 0);
  var roll = rng() * total, chosen = defs[defs.length - 1];
  for (var i = 0; i < defs.length; i++) {
    roll -= defs[i].weight;
    if (roll <= 0) { chosen = defs[i]; break; }
  }
  dir.plan = {
    id: chosen.id, source: source || eventNodeKind(),
    nodeId: G.node ? G.node.id : null, wave: G.node ? 0 : G.wave,
    triggerAt: EVENT_DIRECTOR_RULES.earliest +
      rng() * (EVENT_DIRECTOR_RULES.latest - EVENT_DIRECTOR_RULES.earliest),
    elapsed: 0, waited: 0, anchorSeed: Math.floor(rng() * 1000000000),
    deterministic: true
  };
  dir.lastDecision = "planejado: " + chosen.id + " em " +
    dir.plan.triggerAt.toFixed(1) + "s de combate";
  return dir.plan;
}
function mainEnemyCount() {
  var n = G.queue.length;
  G.enemies.forEach(function (e) { if (!e.dead && !e.dynamicEventId) n++; });
  return n;
}
function eventEnemyCount(instanceId) {
  var n = 0;
  G.enemies.forEach(function (e) {
    if (!e.dead && e.dynamicEventId && (!instanceId || e.dynamicEventId === instanceId)) n++;
  });
  return n;
}
function eventMainObjectiveOpen() {
  if (G.node && G.mission) {
    if (!G.mission.started || !G.mission.active || G.mission.done) return false;
    if (G.mission.kind === "collect") return G.mission.collected < G.mission.need;
    if (G.mission.kind === "escort") return !!(G.escort && G.escort.x < 1320);
    return mainEnemyCount() > 0;
  }
  return !G.node && G.waveActive && G.wave >= 1 && G.wave <= 5 && mainEnemyCount() > 0;
}
function eventCanStart(def, force) {
  if (!def || !def.scheduled || G.state !== "playing" || G.player.dead) return false;
  if (dynamicEventActive() || G.tornado || (G.boss && !G.boss.dead)) return false;
  if (G.npc.active && !G.npc.talked) return false;
  if (force) return true;
  if (G.intermission) return false;
  if (def.chapters.indexOf(G.chapter) < 0) return false;
  if (def.nodeKinds.indexOf(eventNodeKind()) < 0) return false;
  if (eventDifficulty() < def.minDifficulty) return false;
  if (!eventMainObjectiveOpen()) return false;
  /* horda especial legada ainda na fila também é evento maior: espera ela */
  if (G.queue.some(function (entry) { return !!entry.event; })) return false;
  return true;
}
function validEventPoint(x, y, r, minPlayerDist) {
  if (collides(x, y, r || 42)) return false;
  if (Math.hypot(x - G.player.x, y - G.player.y) < (minPlayerDist || 0)) return false;
  var anchors = [G.defense, G.escort, G.exitZone];
  for (var i = 0; i < anchors.length; i++) {
    var a = anchors[i];
    if (a && Math.hypot(x - a.x, y - a.y) < 175) return false;
  }
  if (G.npc.active && Math.hypot(x - G.npc.x, y - G.npc.y) < 150) return false;
  return true;
}
function findEventAnchor(def, seed) {
  var rng = rngFromSeed(seed || 12345);
  var p = G.player, best = null, bestScore = Infinity;
  var minDist = EVENT_DIRECTOR_RULES.anchorMinPlayerDist;
  for (var i = 0; i < 72; i++) {
    var a = rng() * Math.PI * 2;
    var dist = minDist + rng() *
      (EVENT_DIRECTOR_RULES.anchorMaxPlayerDist - minDist);
    var x = clampWorld(p.x + Math.cos(a) * dist, 70);
    var y = clampWorldY(p.y + Math.sin(a) * dist, 70);
    if (!validEventPoint(x, y, 54, minDist)) continue;
    var score = Math.abs(dist - 500) + rng() * 90;
    if (score < bestScore) { bestScore = score; best = { x: x, y: y }; }
  }
  if (best) return best;
  for (var gx = 180; gx < WORLD.w; gx += 120) {
    for (var gy = 180; gy < WORLD.h; gy += 120) {
      if (validEventPoint(gx, gy, 42, 240)) return { x: gx, y: gy };
    }
  }
  return { x: clampWorld(p.x + 320, 70), y: clampWorldY(p.y, 70) };
}
function startDynamicEvent(id, opts) {
  opts = opts || {};
  var def = DYNAMIC_EVENT_BY_ID[id];
  if (!eventCanStart(def, !!opts.force)) return null;
  var dir = eventDirector();
  var anchor = opts.anchor || findEventAnchor(def, opts.anchorSeed || Math.floor(Math.random() * 1000000000));
  var ev = {
    instanceId: def.id + "-" + (++dir.seq), id: def.id, def: def,
    phase: "prep", t: def.prepTime, elapsed: 0, duration: def.duration,
    x: anchor.x, y: anchor.y, radius: def.params.radius || 180,
    zones: [], flashes: [], impactT: 0.35, impacts: 0, impactsResolved: 0,
    pendingSpawns: 0, spawnT: 0, spawnedTotal: 0, targetTotal: 0,
    channel: 0, tickT: 0, seed: opts.anchorSeed || 0,
    forced: !!opts.force, difficulty: eventDifficulty(),
    /* Fase 2: portal (núcleo/ondas/descargas) e invasão (cápsulas/nave/comandante) */
    core: null, spawnQueue: [], waveIdx: 0, waveT: 0, dischargeT: 2.2,
    capsules: [], groupIdx: 0, groupT: 0, commander: null,
    commanderSpawned: false, ship: null, shipT: 0, holdPoints: [],
    closeT: 0, closeSuccess: false, closeReason: "", rewardOverride: null,
    /* Fase 3: zumbis (ondas/Titã), touro (variante/Alfa) e Imperador */
    bossRef: null, bossLabel: "", bossSpawned: false, variant: null,
    alfa: false, emperor: false, alertText: def.alert, objectiveText: def.objective
  };
  var frng = rngFromSeed((ev.seed || 31337) ^ 0xfa53);
  if (def.id === "invasao_alienigena") {
    /* Imperador Galáctico: evolução lendária do comandante em dificuldade
       alta (determinístico pela semente do nó) ou forçado no debug */
    ev.emperor = !!opts.emperor || (ev.difficulty >= 7 && frng() < 0.55);
    if (ev.emperor) {
      ev.objectiveText = "Derrote o Imperador Galáctico para encerrar a invasão";
      ev.alertText = "INVASÃO ALIENÍGENA IDENTIFICADA — O IMPERADOR VEIO";
    }
  }
  if (def.id === "touro_multiplicador") {
    var vkeys = ["fogo", "eletrico", "blindado"];
    ev.variant = opts.variant && BULL_VARIANTS[opts.variant]
      ? opts.variant : vkeys[Math.floor(frng() * vkeys.length)];
    ev.alfa = !!opts.alfa || (ev.difficulty >= 7 && frng() < 0.5);
    if (ev.alfa) {
      ev.variant = "gigante";
      ev.alertText = "AMEAÇA ESPECIAL: TOURO ALFA";
      ev.objectiveText = "Derrube o TOURO ALFA — ele chama divisões controladas";
    } else {
      ev.objectiveText = "Derrube o " + BULL_VARIANTS[ev.variant].name.toLowerCase() +
        " e todas as divisões (máx. " + BULL_SPLIT.maxAlive + " touros, " +
        BULL_SPLIT.maxGen + " gerações)";
    }
  }
  if (def.id === "portal_dimensional") {
    var coreHp = Math.round(def.params.coreHp *
      (1 + Math.max(0, ev.difficulty - 4) * 0.08) * (G.chapter === 2 ? 1.14 : 1));
    ev.core = { x: ev.x, y: ev.y - 46, r: def.params.coreR,
      hp: coreHp, maxHp: coreHp, flash: 0 };
  }
  if (def.id === "invasao_alienigena") {
    var hrng = rngFromSeed((ev.seed || 777) ^ 0x51ab);
    for (var hi = 0; hi < 3; hi++) {
      var ha = hi / 3 * Math.PI * 2 + hrng() * 0.7;
      ev.holdPoints.push({
        x: clampWorld(ev.x + Math.cos(ha) * 190, 60),
        y: clampWorldY(ev.y + Math.sin(ha) * 140, 60) });
    }
    ev.ship = { x: ev.x - 760, y: ev.y - 120, vx: 300, active: true };
    AudioSys.shipPass();
  }
  dir.active = ev;
  dir.plan = null;
  /* Fase 4: cada evento traz 1 missão secundária (sorteio determinístico) */
  startSideMissionForEvent(ev, opts);
  dir.lastDecision = "ativo: " + def.id + " (preparação)";
  /* sem banner central: a notificação de canto expandida já anuncia
     nome + objetivo sem tampar o meio da tela */
  AudioSys.eventAlert();
  if (typeof padRumble === "function") padRumble("event");
  burst(ev.x, ev.y, SETTINGS.reducedFx ? 8 : 18,
    [def.color, "#ffe9c4", "#57c7b8"], 105, 0.65, 4);
  updateEventAlert();
  updateHUD();
  return ev;
}
function activateDynamicEvent(ev) {
  ev.phase = "active";
  ev.t = ev.duration;
  ev.elapsed = 0;
  if (ev.id === "area_contaminada" || ev.id === "tesouro_guardado") {
    ev.targetTotal = ev.def.params.enemyCount;
    ev.pendingSpawns = ev.targetTotal;
    ev.spawnT = 0;
    spawnDynamicEventEnemies(ev);
  }
  if (ev.id === "portal_dimensional") {
    ev.waveT = 0.7; ev.dischargeT = 2.4;
    ev.targetTotal = ev.def.params.wavePlan.reduce(function (a, w) { return a + w.length; }, 0);
    addShake(6);
    burst(ev.x, ev.y - 60, SETTINGS.reducedFx ? 16 : 42,
      ["#b388ff", "#7dd8ff", "#fff3dd"], 230, 0.85, 5);
    floater(ev.x, ev.y - 170, "◉ O PORTAL ABRIU — destrua o núcleo!", "#d9c2ff", 17);
    AudioSys.portalOpen();
  }
  if (ev.id === "invasao_alienigena") {
    ev.groupT = 0.5; ev.shipT = 13;
    ev.targetTotal = ev.def.params.groups.reduce(function (a, g) { return a + g.length; }, 0) +
      1 + ev.def.params.commanderEscort.length;
    floater(ev.x, ev.y - 150, "◍ Cápsulas a caminho — olhe os feixes de luz!", "#b8ffe0", 16);
  }
  if (ev.id === "zumbis_roboticos") {
    ev.waveT = 0.6;
    ev.targetTotal = ev.def.params.wavePlan.reduce(function (a, w) { return a + w.length; }, 0) + 1;
    floater(ev.x, ev.y - 150, "☠ O vírus acordou as máquinas!", "#ff8a7a", 16);
    AudioSys.zombie();
  }
  if (ev.id === "touro_multiplicador") {
    ev.targetTotal = 1;
    var bull = ev.alfa
      ? spawnEventBoss(ev, "boss_touro_alfa", ev.x, ev.y, "♟ TOURO ALFA")
      : spawnEnemy("mut_bull", { x: ev.x, y: ev.y, variant: ev.variant, gen: 0,
          dynamicEventId: ev.instanceId, dynamicEventRole: "bull" });
    bull.targetKind = "player";
    ev.spawnedTotal++;
    floater(ev.x, ev.y - 120, ev.alfa ? "♟ TOURO ALFA!"
      : "♟ " + BULL_VARIANTS[ev.variant].name + " — ele se divide ao apanhar!",
      "#ffb37a", 16);
    AudioSys.roar();
    addShake(5);
  }
  spawnTechCharges(ev);
  floater(ev.x, ev.y - ev.radius * 0.45 - 24, ev.def.icon + " " + ev.def.name,
    ev.def.color, 17);
  AudioSys.objective();
  eventDirector().lastDecision = "ativo: " + ev.id;
  updateEventAlert();
}
function spawnDynamicEventEnemies(ev) {
  if (!ev.pendingSpawns) return;
  var room = Math.min(EVENT_DIRECTOR_RULES.maxAliveEventEnemies - eventEnemyCount(ev.instanceId),
    HORDE.maxAlive - G.enemies.length, ev.pendingSpawns);
  if (room <= 0) return;
  var types = ev.def.params.enemyTypes || ["dog"];
  for (var i = 0; i < room; i++) {
    var idx = ev.spawnedTotal;
    var type = types[idx % types.length];
    if (G.chapter === 2 && type === "dog" && idx % 2 === 1) type = "wasp";
    var pos = null;
    for (var tr = 0; tr < 18 && !pos; tr++) {
      var a = (idx / Math.max(1, ev.targetTotal)) * Math.PI * 2 + tr * 0.62 + ev.seed * 0.00001;
      var rad = ev.id === "tesouro_guardado" ? 92 + (tr % 3) * 24 : 54 + (tr % 4) * 34;
      var x = clampWorld(ev.x + Math.cos(a) * rad, 30);
      var y = clampWorldY(ev.y + Math.sin(a) * rad, 30);
      if (!collides(x, y, ENEMIES[type].r) &&
          Math.hypot(x - G.player.x, y - G.player.y) > 120) pos = { x: x, y: y };
    }
    if (!pos) pos = { x: clampWorld(ev.x + 90, 30), y: clampWorldY(ev.y, 30) };
    var elite = null;
    if (ev.id === "tesouro_guardado" && idx === ev.targetTotal - 1 && ev.difficulty >= 6)
      elite = "armored";
    if (ev.id === "area_contaminada" && idx === ev.targetTotal - 1 && ev.difficulty >= 7)
      elite = "swift";
    var enemy = spawnEnemy(type, { x: pos.x, y: pos.y, elite: elite,
      dynamicEventId: ev.instanceId,
      dynamicEventRole: ev.id === "tesouro_guardado" ? "guard" : "contaminated" });
    enemy.targetKind = "player";
    enemy.buffT = ev.id === "area_contaminada" ? 0.4 : 0;
    ev.pendingSpawns--;
    ev.spawnedTotal++;
  }
}
function cleanupDynamicEventEnemies(ev, showFx) {
  for (var i = G.enemies.length - 1; i >= 0; i--) {
    var e = G.enemies[i];
    if (e.dynamicEventId !== ev.instanceId) continue;
    if (showFx && !e.dead)
      burst(e.x, e.y, SETTINGS.reducedFx ? 4 : 9,
        [ev.def.color, "#e2c491"], 85, 0.45, 4);
    e.dynamicEventId = null;
    e.dynamicEventRole = null;
    enemyPool.push(e);
    G.enemies[i] = G.enemies[G.enemies.length - 1];
    G.enemies.pop();
  }
}
function eventRewardText(def) {
  var r = def.reward, parts = [r.coins + " moedas"];
  if (r.heal) parts.push("cura " + r.heal);
  if (r.dust) parts.push(r.dust + " de Poeira de Estrada");
  return parts.join(" · ");
}
function finishDynamicEvent(success, reason, rewardOverride) {
  var dir = eventDirector(), ev = dir.active;
  if (!ev) return null;
  var def = ev.def;
  /* Fase 4: secundária resolve com o evento (antes da limpeza) */
  resolveSideMissionAtEventEnd(ev, !!success, reason || "");
  var reward = rewardOverride || ev.rewardOverride || def.reward;
  cleanupDynamicEventEnemies(ev, true);
  ev.zones.length = 0;
  ev.flashes.length = 0;
  ev.capsules.length = 0;
  ev.spawnQueue.length = 0;
  dir.active = null;
  dir.lastResult = { id: ev.id, success: !!success, reason: reason || "",
    reward: success ? { coins: reward.coins, heal: reward.heal, dust: reward.dust } : null };
  if (success) {
    dir.completed++;
    var gained = gainCoins(cappedRewardCoins(reward.coins, G.chapter));
    var dust = reward.dust && typeof awardDust === "function"
      ? awardDust(reward.dust, "evento") : 0;
    if (reward.heal)
      addPickup("heal", clampWorld(ev.x, 18), clampWorldY(ev.y, 18), reward.heal);
    showBanner("EVENTO VENCIDO!", def.name + " · +" + gained + " moedas" +
      (dust ? " · +" + dust + " de Poeira" : "") +
      (reward.heal ? " · cura no chão" : ""));
    floater(G.player.x, G.player.y - 58, "+" + gained + " moedas do evento", "#ffd166", 17);
    burst(ev.x, ev.y, SETTINGS.reducedFx ? 12 : 30,
      [def.color, "#ffd166", "#fff3dd"], 150, 0.8, 5);
    AudioSys.relic();
    if (typeof padRumble === "function") padRumble("collect");
  } else {
    dir.failed++;
    showBanner("EVENTO PERDIDO", def.name + " — sem recompensa desta vez");
    AudioSys.denied();
  }
  dir.lastDecision = (success ? "concluído: " : "falhou: ") + ev.id;
  updateEventAlert();
  updateHUD();
  return dir.lastResult;
}
function cancelDynamicEvent(reason, silent) {
  var dir = eventDirector(), ev = dir.active;
  if (dir.plan && !ev) dir.plan = null;
  if (!ev) { updateEventAlert(); return null; }
  /* Fase 4: missão principal vem primeiro — secundária expira sem travar */
  expireSideMission(reason || "evento encerrado antes");
  cleanupDynamicEventEnemies(ev, !silent);
  ev.zones.length = 0;
  ev.flashes.length = 0;
  ev.capsules.length = 0;
  ev.spawnQueue.length = 0;
  dir.active = null;
  dir.cancelled++;
  dir.lastResult = { id: ev.id, success: false, cancelled: true, reason: reason || "" };
  dir.lastDecision = "cancelado: " + ev.id + (reason ? " (" + reason + ")" : "");
  if (!silent) floater(G.player.x, G.player.y - 54,
    "Evento encerrado: a missão principal vem primeiro", "#e8d3ae", 14);
  updateEventAlert();
  return dir.lastResult;
}
function eventImpactPoint(ev) {
  var rng = rngFromSeed((ev.seed || 99991) + ev.impacts * 7919 + 17);
  var p = G.player, candidates = [];
  var roll = rng();
  if (roll < 0.48) {
    candidates.push({ x: p.x + (rng() * 260 - 130), y: p.y + (rng() * 220 - 110) });
  } else if (roll < 0.86 && G.enemies.length) {
    var alive = G.enemies.filter(function (e) { return !e.dead && e.type !== "boss"; });
    if (alive.length) {
      var e = alive[Math.floor(rng() * alive.length)];
      candidates.push({ x: e.x + (rng() * 90 - 45), y: e.y + (rng() * 80 - 40) });
    }
  }
  candidates.push({ x: ev.x + (rng() * 2 - 1) * ev.radius * 0.82,
    y: ev.y + (rng() * 2 - 1) * ev.radius * 0.62 });
  candidates.push({ x: p.x + (rng() * 360 - 180), y: p.y + (rng() * 300 - 150) });
  for (var i = 0; i < candidates.length; i++) {
    var x = clampWorld(candidates[i].x, 54), y = clampWorldY(candidates[i].y, 54);
    if (!collides(x, y, 18)) return { x: x, y: y };
  }
  return { x: clampWorld(ev.x, 54), y: clampWorldY(ev.y, 54) };
}
function resolveEventImpact(ev, zone) {
  var def = ev.def, p = G.player;
  ev.impactsResolved++;
  ev.flashes.push({ x: zone.x, y: zone.y, r: zone.r, t: 0.22, max: 0.22,
    seed: zone.seed, kind: ev.id });
  if (ev.flashes.length > 6) ev.flashes.shift();
  burst(zone.x, zone.y, SETTINGS.reducedFx || QUALITY.tier >= 2 ? 9 : 22,
    ev.id === "tempestade_eletrica" ? ["#dff6ff", "#7dd8ff", "#fff3dd"]
      : ev.id === "portal_dimensional" ? ["#d9c2ff", "#b388ff", "#7dd8ff"]
      : ["#ff8a3d", "#ffd166", "#8a5f34"],
    175, 0.62, 5);
  addShake(ev.id === "tempestade_eletrica" ? 2.2 : 3.2);
  if (ev.id === "tempestade_eletrica") {
    AudioSys.thunder();
    triggerLightning(zone.x, zone.y); /* cena acende por um instante */
  }
  else if (ev.id === "portal_dimensional") AudioSys.discharge();
  else AudioSys.meteor();
  if (!p.dead && p.dodgeT <= 0 &&
      Math.hypot(p.x - zone.x, p.y - zone.y) < zone.r + p.r * 0.35) {
    damagePlayer(def.params.playerDmg,
      Math.atan2(p.y - zone.y, p.x - zone.x),
      { eventKind: ev.id, dynamicEventId: ev.instanceId });
  }
  G.enemies.slice().forEach(function (e) {
    if (e.dead || e.type === "boss" || e.state === "spawn") return;
    if (Math.hypot(e.x - zone.x, e.y - zone.y) >= zone.r + e.r * 0.35) return;
    if (def.params.slowTime) e.slowT = Math.max(e.slowT || 0, def.params.slowTime);
    damageEnemy(e, def.params.enemyDmg,
      Math.atan2(e.y - zone.y, e.x - zone.x), 0, "dynamic_event");
  });
}

/* ===== Expansão Fase 2 — portal dimensional e invasão alienígena =====
   Mesmo diretor, mesmo spawner: inimigos nascem por spawnEnemy marcados
   com dynamicEventId (fora da contagem da missão), tetos de vivos e de
   partículas respeitados, composição/posições semeadas pelo plano do nó
   (Desafio do Dia igual para todo mundo). */
function eventPendingCount(ev) {
  var n = ev.spawnQueue ? ev.spawnQueue.length : 0;
  if (ev.capsules) ev.capsules.forEach(function (c) { n += c.types.length; });
  return n;
}
function eventSpawnRoom(ev) {
  return Math.min(EVENT_DIRECTOR_RULES.maxAliveEventEnemies - eventEnemyCount(ev.instanceId),
    HORDE.maxAlive - G.enemies.length);
}
function spawnEventEnemyAt(ev, type, x, y, role, extra) {
  var hold = null;
  if (ev.holdPoints && ev.holdPoints.length)
    hold = ev.holdPoints[ev.spawnedTotal % ev.holdPoints.length];
  var opts = { x: x, y: y, dynamicEventId: ev.instanceId,
    dynamicEventRole: role,
    holdX: hold ? hold.x : undefined, holdY: hold ? hold.y : undefined };
  if (extra) for (var k in extra) opts[k] = extra[k];
  var enemy = spawnEnemy(type, opts);
  enemy.targetKind = "player";
  ev.spawnedTotal++;
  return enemy;
}
/* Chefe de evento: barra/nome próprios na HUD (como o comandante), fora da
   contagem da missão e sem virar chefe de capítulo (não trava o nó). */
function spawnEventBoss(ev, type, x, y, labelText) {
  var boss = spawnEnemy(type, { x: x, y: y, dynamicEventId: ev.instanceId,
    dynamicEventRole: "eventBoss" });
  boss.targetKind = "player";
  boss.bossPhase = 1;
  ev.bossRef = boss;
  ev.bossLabel = labelText;
  ev.bossSpawned = true;
  showBanner(labelText + "!", ev.objectiveText);
  burst(x, y - 30, SETTINGS.reducedFx ? 14 : 34,
    [ev.def.color, "#ffd166", "#fff3dd"], 200, 0.8, 5);
  addShake(7);
  updateEventAlert();
  return boss;
}
function eventBossReward(ev) {
  var def = ev.def;
  if (ev.id === "invasao_alienigena" && ev.emperor) return def.emperorReward;
  var key = ev.id === "zumbis_roboticos" ? "titaInfectado"
    : ev.id === "touro_multiplicador" ? "touroAlfa" : "imperadorGalactico";
  var bonus = EXPANSION_BOSSES[key].bonus;
  return { coins: def.reward.coins + bonus.coins,
    heal: def.reward.heal + bonus.heal, dust: def.reward.dust + bonus.dust };
}
function checkEventBossPhase(e) {
  var frac = e.hp / e.maxHp;
  var phase = frac <= 0.33 ? 3 : frac <= 0.66 ? 2 : 1;
  if (phase <= (e.bossPhase || 1)) return;
  e.bossPhase = phase;
  addShake(6);
  burst(e.x, e.y - 24, SETTINGS.reducedFx ? 12 : 30,
    ["#ffd166", "#ff3b2f", "#e2c491"], 180, 0.8, 5);
  var ev = G.eventDirector ? G.eventDirector.active : null;
  if (e.type === "boss_tita") {
    AudioSys.titanRoar();
    showBanner(phase === 3 ? "O TITÃ ESTÁ CAINDO AOS PEDAÇOS!"
      : "O TITÃ CHAMA OS INFECTADOS!",
      phase === 3 ? "Cargas e pancadas mais rápidas — termine o serviço"
        : "Ele chama infectados (limite declarado) — foque no Titã");
    e.speed = ENEMIES.boss_tita.speed * (phase === 3 ? 1.35 : 1.15);
  } else if (e.type === "boss_touro_alfa") {
    AudioSys.roar();
    showBanner(phase === 3 ? "O ALFA ENFURECEU!" : "O ALFA SE DIVIDE!",
      phase === 3 ? "Investidas em cadeia — saia da faixa marcada"
        : "Divisões controladas entram na briga (teto respeitado)");
    e.speed = ENEMIES.boss_touro_alfa.speed * (phase === 3 ? 1.22 : 1.1);
    if (ev && ev.phase === "active") {
      onBullSplitMissions();
      for (var bi = 0; bi < 2 && bullAliveCount() < 6; bi++) {
        var ba = bi * Math.PI + 0.7;
        spawnEventEnemyAt(ev, "mut_bull",
          clampWorld(e.x + Math.cos(ba) * 90, 30),
          clampWorldY(e.y + Math.sin(ba) * 70, 30), "bull",
          { variant: "gigante", gen: 1 });
      }
    }
  } else if (e.type === "boss_imperador") {
    AudioSys.emperor();
    showBanner(phase === 3 ? "O IMPERADOR PERDEU A PACIÊNCIA!"
      : "O IMPERADOR CHAMA A GUARDA!",
      phase === 3 ? "Plasma em leque fechado — continue se movendo"
        : "Guardas limitados entram — foque no Imperador");
    e.speed = ENEMIES.boss_imperador.speed * (phase === 3 ? 1.28 : 1.12);
  }
}
function onEventBossDeath(e) {
  var ev = G.eventDirector ? G.eventDirector.active : null;
  if (!ev || ev.phase !== "active" || e.dynamicEventId !== ev.instanceId) return;
  var key = e.type === "boss_tita" ? "titaInfectado"
    : e.type === "boss_touro_alfa" ? "touroAlfa" : "imperadorGalactico";
  if (typeof unlockAchievement === "function")
    unlockAchievement(EXPANSION_BOSSES[key].achievement);
  addPickup("heal", clampWorld(e.x, 18), clampWorldY(e.y, 18), 30);
  beginCloseDynamicEvent(ev, true,
    EXPANSION_BOSSES[key].name + " derrotado", eventBossReward(ev));
}
/* ---- Touro multiplicador: divisão limitada e destruição declarada ---- */
function bullAliveCount() {
  var n = 0;
  G.enemies.forEach(function (e) {
    if (!e.dead && (e.type === "mut_bull" || e.type === "boss_touro_alfa")) n++;
  });
  return n;
}
function splitBull(e) {
  e.splitDone = true;
  onBullSplitMissions();
  e.dead = true; /* o pai vira dois menores: sem moeda/kill duplicados */
  var ev = G.eventDirector ? G.eventDirector.active : null;
  var gen = e.gen + 1;
  AudioSys.bullSplit();
  burst(e.x, e.y - 16, SETTINGS.reducedFx ? 12 : 28,
    ["#ff8a3d", "#ffd166", "#fff3dd"], 190, 0.7, 5);
  floater(e.x, e.y - e.r - 42, "♟ DIVIDIU! Geração " + gen + "/" +
    BULL_SPLIT.maxGen, "#ffb37a", 15);
  if (e.variant === "eletrico") { /* descarga telegrafada ao dividir */
    G.explosions.push({ x: e.x, y: e.y, t: 0.7, max: 0.7, r: 96,
      dmg: 10, enemyDmg: 0 });
    floater(e.x, e.y - e.r - 62, "ϟ DESCARGA!", "#7dd8ff", 14);
  }
  if (e.variant === "fogo") {
    for (var fi = 0; fi < 4; fi++) {
      var fa = fi / 4 * Math.PI * 2;
      G.firePatches.push({ x: e.x + Math.cos(fa) * 56, y: e.y + Math.sin(fa) * 40,
        r: 27, life: HORDE.fireTrailLife, seed: Math.random() * 9 });
    }
    while (G.firePatches.length > HORDE.fireTrailMax) G.firePatches.shift();
  }
  for (var i = 0; i < 2; i++) {
    var a = e.facing + (i === 0 ? 0.85 : -0.85);
    var cx = clampWorld(e.x + Math.cos(a) * 54, 30);
    var cy = clampWorldY(e.y + Math.sin(a) * 44, 30);
    var child = spawnEnemy("mut_bull", { x: cx, y: cy, variant: e.variant,
      gen: gen, dynamicEventId: e.dynamicEventId, dynamicEventRole: "bull" });
    child.targetKind = "player";
    child.state = "spawn"; child.stateT = 0.35;
    child.atkCd = 0.9;
    if (ev && e.dynamicEventId === ev.instanceId) ev.spawnedTotal++;
  }
  updateHUD();
}
function bullSmashObstacles(e) {
  /* só caixas e barris (declarado): barraca, muro, poço e árvore ficam */
  var smashed = false, smashedCount = 0;
  for (var i = obstacles.length - 1; i >= 0; i--) {
    var o = obstacles[i];
    if (BULL_SPLIT.destructible.indexOf(o.type) < 0) continue;
    var nx = Math.max(o.x, Math.min(e.x, o.x + o.w));
    var ny = Math.max(o.y, Math.min(e.y, o.y + o.h));
    if (Math.hypot(e.x - nx, e.y - ny) < e.r + 14) {
      if (damageObstacle(o, 999, e)) { smashed = true; smashedCount++; }
    }
  }
  if (smashed) {
    addShake(4);
    AudioSys.slam();
    floater(e.x, e.y - e.r - 40, "♟ Quebrou as caixas!", "#ffb37a", 14);
    onBullSmashMissions(smashedCount);
  }
  return smashed;
}
function beginCloseDynamicEvent(ev, success, reason, rewardOverride) {
  if (ev.phase === "closing") return;
  ev.phase = "closing";
  ev.closeT = 1.25;
  ev.t = ev.closeT;
  ev.closeSuccess = !!success;
  ev.closeReason = reason || "";
  ev.rewardOverride = rewardOverride || null;
  ev.zones.length = 0;
  ev.capsules.length = 0;
  ev.spawnQueue.length = 0;
  ev.pendingSpawns = 0;
  if (ev.id === "portal_dimensional") {
    AudioSys.portalClose();
    burst(ev.x, ev.y - 60, SETTINGS.reducedFx ? 14 : 36,
      ["#b388ff", "#7dd8ff", "#fff3dd"], 210, 0.8, 5);
    floater(ev.x, ev.y - 170, success && reason === "núcleo destruído"
      ? "◉ NÚCLEO DESTRUÍDO!" : "◉ O portal está fechando…", "#d9c2ff", 17);
  } else if (ev.id === "invasao_alienigena") {
    AudioSys.shipPass();
    floater(ev.x, ev.y - 150, success
      ? "◍ A nave está recuando!" : "◍ A invasão dominou o ponto…", "#b8ffe0", 16);
  } else if (ev.id === "zumbis_roboticos") {
    AudioSys.zombie();
    floater(ev.x, ev.y - 150, success
      ? "☠ A infecção foi contida!" : "☠ A infecção tomou o ponto…", "#ff8a7a", 16);
  } else if (ev.id === "touro_multiplicador") {
    AudioSys.roar();
    floater(ev.x, ev.y - 130, success
      ? "♟ Manada contida!" : "♟ A manada escapou…", "#ffb37a", 16);
  }
  updateEventAlert();
}
function damageEventCore(ev, dmg, angle, step, source) {
  if (!ev || ev.id !== "portal_dimensional" || ev.phase !== "active" ||
      !ev.core || ev.core.hp <= 0) return false;
  var core = ev.core;
  dmg = Math.max(1, Math.round(dmg));
  core.hp -= dmg;
  core.flash = 0.14;
  floater(core.x, core.y - core.r - 16, "-" + dmg, "#d9c2ff", step === 2 ? 18 : 15);
  burst(core.x, core.y, SETTINGS.reducedFx ? 5 : 11,
    ["#b388ff", "#7dd8ff", "#fff3dd"], 150, 0.5, 4);
  AudioSys.coreHit();
  if (core.hp <= 0) {
    core.hp = 0;
    addShake(9);
    AudioSys.explosion();
    burst(core.x, core.y, SETTINGS.reducedFx ? 20 : 48,
      ["#b388ff", "#7dd8ff", "#ffd166", "#fff3dd"], 260, 0.95, 6);
    var total = {
      coins: ev.def.reward.coins + (ev.def.coreReward ? ev.def.coreReward.coins : 0),
      heal: ev.def.reward.heal + (ev.def.coreReward ? ev.def.coreReward.heal : 0),
      dust: ev.def.reward.dust + (ev.def.coreReward ? ev.def.coreReward.dust : 0)
    };
    beginCloseDynamicEvent(ev, true, "núcleo destruído", total);
  }
  updateEventAlert();
  return true;
}
function activePortalCore() {
  var ev = G && G.eventDirector ? G.eventDirector.active : null;
  return ev && ev.id === "portal_dimensional" && ev.phase === "active" &&
    ev.core && ev.core.hp > 0 ? ev : null;
}
function updatePortalEvent(ev, dt) {
  var def = ev.def, p = G.player;
  if (ev.core) ev.core.flash = Math.max(0, ev.core.flash - dt);
  /* ondas limitadas saindo da boca do portal */
  ev.waveT -= dt;
  if (ev.waveIdx < def.params.maxWaves && ev.waveT <= 0) {
    var plan = def.params.wavePlan[ev.waveIdx];
    plan.forEach(function (t) { ev.spawnQueue.push(t); });
    ev.waveIdx++;
    ev.waveT = def.params.waveEvery;
    floater(ev.x, ev.y - 165, "◉ Onda do portal " + ev.waveIdx + "/" +
      def.params.maxWaves, "#d9c2ff", 15);
    AudioSys.discharge();
  }
  if (ev.spawnQueue.length) {
    ev.spawnT -= dt;
    if (ev.spawnT <= 0 && eventSpawnRoom(ev) > 0) {
      ev.spawnT = 0.55;
      var type = ev.spawnQueue.shift();
      var rng = rngFromSeed((ev.seed || 4242) + ev.spawnedTotal * 131 + 7);
      var a = rng() * Math.PI * 2;
      var sx = clampWorld(ev.x + Math.cos(a) * 46, 30);
      var sy = clampWorldY(ev.y + 26 + Math.abs(Math.sin(a)) * 34, 30);
      if (collides(sx, sy, ENEMIES[type].r)) { sx = clampWorld(ev.x + 70, 30); sy = clampWorldY(ev.y + 40, 30); }
      spawnEventEnemyAt(ev, type, sx, sy, "portal");
      burst(sx, sy - 10, SETTINGS.reducedFx ? 4 : 10,
        ["#b388ff", "#7dd8ff"], 110, 0.5, 4);
    }
  }
  /* descargas elétricas telegrafadas no chão (forma + cor + símbolo) */
  ev.dischargeT -= dt;
  if (ev.dischargeT <= 0 && ev.zones.length < 4) {
    ev.dischargeT = def.params.dischargeEvery;
    var pt = eventImpactPoint(ev);
    ev.impacts++;
    ev.zones.push({ x: pt.x, y: pt.y, r: def.params.impactR,
      t: def.params.telegraph, max: def.params.telegraph, seed: ev.impacts * 1.7 });
  }
  for (var zi = ev.zones.length - 1; zi >= 0; zi--) {
    ev.zones[zi].t -= dt;
    if (ev.zones[zi].t <= 0) {
      var zone = ev.zones.splice(zi, 1)[0];
      resolveEventImpact(ev, zone);
      if (!eventDirector().active) return;
    }
  }
  if (!SETTINGS.reducedFx && QUALITY.tier < 2 && Math.random() < 0.3)
    burst(ev.x + (Math.random() * 90 - 45), ev.y - 30 - Math.random() * 90,
      1, ["#b388ff", "#7dd8ff"], 40, 0.55, 3);
  ev.pendingSpawns = eventPendingCount(ev);
  if (ev.elapsed >= ev.duration) {
    beginCloseDynamicEvent(ev, true, "portal fechou sozinho");
  }
}
function invasionCapsulePoint(ev, idx) {
  var rng = rngFromSeed((ev.seed || 999) ^ (0xca95 + idx * 7919));
  for (var tr = 0; tr < 40; tr++) {
    var a = rng() * Math.PI * 2, d = 200 + rng() * 330;
    var x = clampWorld(ev.x + Math.cos(a) * d, 70);
    var y = clampWorldY(ev.y + Math.sin(a) * d * 0.75, 70);
    if (validEventPoint(x, y, 48, 190)) return { x: x, y: y };
  }
  var hold = ev.holdPoints[idx % ev.holdPoints.length];
  return { x: hold.x, y: hold.y };
}
function launchCapsule(ev, types, kind) {
  var idx = ev.groupIdx + (kind === "commander" ? 40 : 0);
  var pt = invasionCapsulePoint(ev, idx);
  ev.capsules.push({ x: pt.x, y: pt.y, t: ev.def.params.capsuleTelegraph,
    max: ev.def.params.capsuleTelegraph, types: types.slice(), kind: kind || "group" });
  AudioSys.shipPass();
}
function resolveCapsule(ev, cap) {
  var def = ev.def;
  ev.flashes.push({ x: cap.x, y: cap.y, r: def.params.impactR, t: 0.25, max: 0.25,
    seed: cap.x * 0.01, kind: "capsule" });
  if (ev.flashes.length > 6) ev.flashes.shift();
  burst(cap.x, cap.y, SETTINGS.reducedFx ? 10 : 26,
    ["#7dffcb", "#b8ffe0", "#e2c491"], 190, 0.65, 5);
  addShake(4);
  AudioSys.capsule();
  var p = G.player;
  if (!p.dead && p.dodgeT <= 0 &&
      Math.hypot(p.x - cap.x, p.y - cap.y) < def.params.impactR + p.r * 0.35)
    damagePlayer(def.params.playerDmg, Math.atan2(p.y - cap.y, p.x - cap.x),
      { eventKind: ev.id, dynamicEventId: ev.instanceId });
  G.enemies.slice().forEach(function (e) {
    if (e.dead || e.type === "boss" || e.state === "spawn" || e.dynamicEventId) return;
    if (Math.hypot(e.x - cap.x, e.y - cap.y) < def.params.impactR + e.r * 0.35)
      damageEnemy(e, def.params.enemyDmg, Math.atan2(e.y - cap.y, e.x - cap.x), 0, "dynamic_event");
  });
  var roomNow = eventSpawnRoom(ev);
  var toSpawn = cap.types.slice(0, Math.max(1, roomNow));
  cap.types.slice(toSpawn.length).forEach(function (t) { ev.spawnQueue.push(t); });
  toSpawn.forEach(function (type, i) {
    var a = i / Math.max(1, toSpawn.length) * Math.PI * 2 + 0.5;
    var sx = clampWorld(cap.x + Math.cos(a) * (i === 0 ? 0 : 52), 30);
    var sy = clampWorldY(cap.y + Math.sin(a) * (i === 0 ? 0 : 40), 30);
    if (collides(sx, sy, ENEMIES[type].r)) { sx = clampWorld(cap.x + 64, 30); sy = clampWorldY(cap.y, 30); }
    var enemy = spawnEventEnemyAt(ev, type, sx, sy,
      type === "alien_commander" ? "commander"
        : type === "boss_imperador" ? "eventBoss" : "invader");
    if (type === "alien_commander") {
      ev.commander = enemy;
      floater(enemy.x, enemy.y - 78, "◍ COMANDANTE EXTRATERRESTRE", "#7dffcb", 17);
      showBanner("O COMANDANTE CHEGOU!", "Derrube ele para encerrar a invasão");
      AudioSys.commander();
    }
    if (type === "boss_imperador") {
      ev.bossRef = enemy;
      ev.bossLabel = "♛ IMPERADOR GALÁCTICO";
      ev.bossSpawned = true;
      floater(enemy.x, enemy.y - 92, "♛ IMPERADOR GALÁCTICO", "#ffd166", 17);
      showBanner("O IMPERADOR GALÁCTICO CHEGOU!",
        "Plasma telegrafado e guarda limitada — derrube ele para encerrar a invasão");
      AudioSys.emperor();
      addShake(7);
    }
  });
}
function updateInvasionEvent(ev, dt) {
  var def = ev.def;
  /* sombra da nave: passa na preparação e volta de tempos em tempos */
  if (ev.ship && ev.ship.active) {
    ev.ship.x += ev.ship.vx * dt;
    if (ev.ship.x > ev.x + 820) { ev.ship.active = false; ev.shipT = 13; }
  } else {
    ev.shipT -= dt;
    if (ev.shipT <= 0) {
      ev.ship = { x: ev.x - 760, y: ev.y - 140 + Math.random() * 80, vx: 300, active: true };
      AudioSys.shipPass();
    }
  }
  ev.groupT -= dt;
  if (ev.groupIdx < def.params.groups.length && ev.groupT <= 0) {
    launchCapsule(ev, def.params.groups[ev.groupIdx], "group");
    ev.groupIdx++;
    ev.groupT = def.params.groupEvery;
    floater(ev.x, ev.y - 150, "◍ Grupo de invasão " + ev.groupIdx + "/" +
      def.params.groups.length + " descendo", "#b8ffe0", 15);
  }
  if (!ev.commanderSpawned && ev.elapsed >= def.params.commanderAt) {
    ev.commanderSpawned = true;
    launchCapsule(ev, [ev.emperor ? "boss_imperador" : "alien_commander"]
      .concat(def.params.commanderEscort), "commander");
    floater(ev.x, ev.y - 150, ev.emperor
      ? "♛ A cápsula imperial está descendo!" : "◍ Cápsula de comando descendo!",
      ev.emperor ? "#ffd166" : "#7dffcb", 16);
  }
  for (var ci = ev.capsules.length - 1; ci >= 0; ci--) {
    var cap = ev.capsules[ci];
    cap.t -= dt;
    if (cap.t <= 0) {
      if (eventSpawnRoom(ev) < 1) { cap.t = 0.6; continue; }
      ev.capsules.splice(ci, 1);
      resolveCapsule(ev, cap);
      if (!eventDirector().active) return;
    }
  }
  if (ev.spawnQueue.length && eventSpawnRoom(ev) > 0) {
    ev.spawnT -= dt;
    if (ev.spawnT <= 0) {
      ev.spawnT = 0.6;
      var qtype = ev.spawnQueue.shift();
      var qpt = invasionCapsulePoint(ev, 60 + ev.spawnedTotal);
      spawnEventEnemyAt(ev, qtype, qpt.x, qpt.y, "invader");
      burst(qpt.x, qpt.y - 10, SETTINGS.reducedFx ? 4 : 10,
        ["#7dffcb", "#b8ffe0"], 110, 0.5, 4);
    }
  }
  ev.pendingSpawns = eventPendingCount(ev);
  if (ev.commander && ev.commander.dead) {
    beginCloseDynamicEvent(ev, true, "comandante derrotado");
    return;
  }
  if (ev.emperor && ev.bossRef && ev.bossRef.dead && ev.phase === "active") {
    /* morte do Imperador já fecha via onEventBossDeath; rede de segurança */
    beginCloseDynamicEvent(ev, true, "Imperador Galáctico derrotado",
      def.emperorReward);
    return;
  }
  if (ev.elapsed >= ev.duration) {
    beginCloseDynamicEvent(ev, false, "tempo esgotado");
  }
}

/* ===== Expansão Fase 3 — zumbis robóticos e touro multiplicador ===== */
function updateZombieEvent(ev, dt) {
  var def = ev.def;
  ev.waveT -= dt;
  if (ev.waveIdx < def.params.wavePlan.length && ev.waveT <= 0 &&
      eventEnemyCount(ev.instanceId) <= 5) {
    def.params.wavePlan[ev.waveIdx].forEach(function (t) { ev.spawnQueue.push(t); });
    ev.waveIdx++;
    ev.waveT = def.params.waveEvery;
    floater(ev.x, ev.y - 150, "☠ Onda infectada " + ev.waveIdx + "/" +
      def.params.wavePlan.length, "#ff8a7a", 15);
    AudioSys.zombie();
  }
  if (ev.spawnQueue.length) {
    ev.spawnT -= dt;
    if (ev.spawnT <= 0 && eventSpawnRoom(ev) > 0) {
      ev.spawnT = 0.6;
      var type = ev.spawnQueue.shift();
      var rng = rngFromSeed((ev.seed || 60606) + ev.spawnedTotal * 197 + 3);
      var a = rng() * Math.PI * 2, d = 120 + rng() * 170;
      var sx = clampWorld(ev.x + Math.cos(a) * d, 30);
      var sy = clampWorldY(ev.y + Math.sin(a) * d * 0.75, 30);
      if (collides(sx, sy, ENEMIES[type].r)) {
        sx = clampWorld(ev.x + 130, 30); sy = clampWorldY(ev.y + 60, 30);
      }
      var enemy = spawnEventEnemyAt(ev, type, sx, sy,
        type === "zombie_colossus" ? "colossus" : "infected");
      if (type === "zombie_colossus") {
        floater(enemy.x, enemy.y - 92, "☠ COLOSSO MECÂNICO", "#ff8a7a", 16);
        showBanner("O COLOSSO MECÂNICO ACORDOU!",
          "Miniboss da infecção — pancada em área telegrafada");
        AudioSys.titanRoar();
        addShake(6);
      }
      burst(sx, sy - 8, SETTINGS.reducedFx ? 4 : 10,
        ["#ff3b2f", "#ffd166"], 110, 0.5, 4);
    }
  }
  ev.pendingSpawns = eventPendingCount(ev);
  /* Titã entra quando as ondas acabam e a horda rala — ou no tempo-limite */
  if (!ev.bossSpawned && ev.waveIdx >= def.params.wavePlan.length &&
      !ev.spawnQueue.length &&
      (eventEnemyCount(ev.instanceId) <= 2 || ev.elapsed >= def.params.titanAt)) {
    var titan = spawnEventBoss(ev, "boss_tita",
      clampWorld(ev.x, 60), clampWorldY(ev.y - 40, 60), "☠ TITÃ INFECTADO");
    ev.spawnedTotal++;
    AudioSys.titanRoar();
    floater(titan.x, titan.y - 110, "☠ O TITÃ INFECTADO ACORDOU!", "#ff3b2f", 17);
  }
  if (!SETTINGS.reducedFx && QUALITY.tier < 2 && Math.random() < 0.25)
    burst(ev.x + (Math.random() * 260 - 130), ev.y + (Math.random() * 120 - 60),
      1, ["#ff3b2f", "#ffd166"], 45, 0.45, 3);
  if (ev.elapsed >= ev.duration && ev.phase === "active") {
    beginCloseDynamicEvent(ev, false, "tempo esgotado");
  }
}
function updateBullEvent(ev, dt) {
  ev.pendingSpawns = 0;
  if (!SETTINGS.reducedFx && QUALITY.tier < 2 && Math.random() < 0.2)
    burst(ev.x + (Math.random() * 200 - 100), ev.y + (Math.random() * 100 - 50),
      1, ["#ff8a3d", "#e2c491"], 45, 0.45, 3);
  if (ev.phase !== "active") return;
  if (bullAliveCount() <= 0) {
    /* Alfa morto já fecha via onEventBossDeath; aqui é a manada comum */
    if (!ev.alfa) {
      if (typeof unlockAchievement === "function")
        unlockAchievement("manada_contida");
      beginCloseDynamicEvent(ev, true, "manada contida");
    }
    return;
  }
  if (ev.elapsed >= ev.duration) {
    beginCloseDynamicEvent(ev, false, "tempo esgotado");
  }
}

function updateDynamicEvent(dt) {
  var dir = eventDirector();
  if (G.state !== "playing" || G.player.dead) return;
  if (!dir.active && dir.plan) {
    var plan = dir.plan;
    if (!G.intermission && eventMainObjectiveOpen()) plan.elapsed += dt;
    if (plan.elapsed >= plan.triggerAt) {
      var def = DYNAMIC_EVENT_BY_ID[plan.id];
      if (eventCanStart(def, false)) {
        startDynamicEvent(plan.id, { anchorSeed: plan.anchorSeed });
      } else {
        plan.waited += dt;
        if (plan.waited > 22 || !eventMainObjectiveOpen()) {
          dir.plan = null;
          dir.lastDecision = "plano expirado sem interromper a missão: " + plan.id;
        }
      }
    }
    if (!dir.active) return;
  }
  var ev = dir.active;
  if (!ev) return;
  if (G.boss && !G.boss.dead) { cancelDynamicEvent("chefe em cena"); return; }
  ev.flashes.forEach(function (f) { f.t -= dt; });
  ev.flashes = ev.flashes.filter(function (f) { return f.t > 0; });
  if (ev.phase === "closing") {
    ev.closeT -= dt;
    ev.t = Math.max(0, ev.closeT);
    if (ev.ship && ev.ship.active) ev.ship.x += ev.ship.vx * dt;
    if (!SETTINGS.reducedFx && QUALITY.tier < 2 && Math.random() < 0.4)
      burst(ev.x + (Math.random() * 80 - 40), ev.y - 40 - Math.random() * 70,
        1, [ev.def.color, "#fff3dd"], 60, 0.5, 3);
    if (ev.closeT <= 0)
      finishDynamicEvent(ev.closeSuccess, ev.closeReason, ev.rewardOverride);
    return;
  }
  if (ev.phase === "prep") {
    ev.t -= dt;
    if (ev.ship && ev.ship.active) ev.ship.x += ev.ship.vx * dt;
    if (!SETTINGS.reducedFx && QUALITY.tier < 2 && Math.random() < 0.35)
      burst(ev.x + (Math.random() * 120 - 60), ev.y + (Math.random() * 70 - 35),
        1, [ev.def.color], 45, 0.45, 3);
    if (ev.t <= 0) activateDynamicEvent(ev);
    return;
  }
  ev.elapsed += dt;
  ev.t = Math.max(0, ev.duration - ev.elapsed);
  if (ev.id === "chuva_meteoros" || ev.id === "tempestade_eletrica") {
    var p = G.player;
    var dx = p.x - ev.x, dy = p.y - ev.y, d = Math.hypot(dx, dy);
    if (d > 180) {
      var drift = (ev.id === "chuva_meteoros" ? 24 : 30) * dt;
      ev.x += dx / d * drift;
      ev.y += dy / d * drift;
    }
    if (ev.id === "tempestade_eletrica" && !SETTINGS.reducedFx &&
        Math.random() < dt * 0.10)
      triggerLightning(ev.x + (Math.random() * 420 - 210),
                       ev.y + (Math.random() * 300 - 150));
    ev.impactT -= dt;
    if (ev.impactT <= 0 && ev.zones.length < ev.def.params.maxZones) {
      ev.impactT = ev.def.params.impactEvery;
      var pt = eventImpactPoint(ev);
      ev.impacts++;
      ev.zones.push({ x: pt.x, y: pt.y, r: ev.def.params.impactR,
        t: ev.def.params.telegraph, max: ev.def.params.telegraph,
        seed: Math.random() * 10 });
    }
    for (var zi = ev.zones.length - 1; zi >= 0; zi--) {
      ev.zones[zi].t -= dt;
      if (ev.zones[zi].t <= 0) {
        var zone = ev.zones.splice(zi, 1)[0];
        resolveEventImpact(ev, zone);
        if (!dir.active) return;
      }
    }
    if (ev.elapsed >= ev.duration && !ev.zones.length) {
      finishDynamicEvent(true, "sobreviveu");
      return;
    }
  } else if (ev.id === "area_contaminada") {
    if (ev.pendingSpawns) {
      ev.spawnT -= dt;
      if (ev.spawnT <= 0) { ev.spawnT = 0.7; spawnDynamicEventEnemies(ev); }
    }
    G.enemies.forEach(function (e) {
      if (e.dead || e.type === "boss") return;
      if (Math.hypot(e.x - ev.x, e.y - ev.y) < ev.radius) e.buffT = Math.max(e.buffT || 0, 0.3);
    });
    ev.tickT -= dt;
    if (ev.tickT <= 0) {
      ev.tickT = ev.def.params.tickEvery;
      if (!G.player.dead && G.player.dodgeT <= 0 &&
          Math.hypot(G.player.x - ev.x, G.player.y - ev.y) < ev.radius) {
        damagePlayer(ev.def.params.playerDmg,
          Math.atan2(G.player.y - ev.y, G.player.x - ev.x),
          { eventKind: ev.id, dynamicEventId: ev.instanceId });
      }
    }
    var remaining = eventEnemyCount(ev.instanceId) + ev.pendingSpawns;
    if (ev.spawnedTotal >= ev.targetTotal && remaining <= 0) {
      finishDynamicEvent(true, "marcados derrotados");
      return;
    }
    if (ev.elapsed >= ev.duration) {
      finishDynamicEvent(false, "tempo esgotado");
      return;
    }
  } else if (ev.id === "tesouro_guardado") {
    if (ev.pendingSpawns) {
      ev.spawnT -= dt;
      if (ev.spawnT <= 0) { ev.spawnT = 0.7; spawnDynamicEventEnemies(ev); }
    }
    var near = Math.hypot(G.player.x - ev.x, G.player.y - ev.y) <= ev.def.params.channelR;
    if (near) ev.channel = Math.min(ev.def.params.channelTime, ev.channel + dt);
    else ev.channel = Math.max(0, ev.channel - dt * 0.45);
    if (ev.channel >= ev.def.params.channelTime) {
      finishDynamicEvent(true, "baú aberto");
      return;
    }
    if (ev.elapsed >= ev.duration) {
      finishDynamicEvent(false, "tempo esgotado");
      return;
    }
  } else if (ev.id === "portal_dimensional") {
    updatePortalEvent(ev, dt);
  } else if (ev.id === "invasao_alienigena") {
    updateInvasionEvent(ev, dt);
  } else if (ev.id === "zumbis_roboticos") {
    updateZombieEvent(ev, dt);
  } else if (ev.id === "touro_multiplicador") {
    updateBullEvent(ev, dt);
  }
}
function eventProgress(ev) {
  if (!ev) return 0;
  if (ev.phase === "prep") return 1 - Math.max(0, ev.t) / ev.def.prepTime;
  if (ev.phase === "closing") return 1;
  if (ev.id === "portal_dimensional" && ev.core)
    return Math.max(1 - ev.core.hp / ev.core.maxHp,
      Math.min(0.5, ev.elapsed / ev.duration * 0.5));
  if (ev.id === "invasao_alienigena") {
    var chief = ev.bossRef || ev.commander;
    if (chief)
      return 0.5 + 0.5 * (1 - Math.max(0, chief.hp) / chief.maxHp);
    return ev.groupIdx / Math.max(1, ev.def.params.groups.length) * 0.5;
  }
  if (ev.id === "zumbis_roboticos") {
    if (ev.bossRef)
      return 0.55 + 0.45 * (1 - Math.max(0, ev.bossRef.hp) / ev.bossRef.maxHp);
    return ev.waveIdx / Math.max(1, ev.def.params.wavePlan.length) * 0.55;
  }
  if (ev.id === "touro_multiplicador") {
    if (ev.alfa && ev.bossRef)
      return 1 - Math.max(0, ev.bossRef.hp) / ev.bossRef.maxHp;
    return Math.min(0.95, ev.elapsed / ev.duration);
  }
  if (ev.id === "area_contaminada") {
    var left = eventEnemyCount(ev.instanceId) + ev.pendingSpawns;
    return ev.targetTotal ? 1 - left / ev.targetTotal : 0;
  }
  if (ev.id === "tesouro_guardado")
    return ev.channel / ev.def.params.channelTime;
  return Math.min(1, ev.elapsed / ev.duration);
}
function eventObjectiveText(ev) {
  if (ev.phase === "prep")
    return "Preparação: " + (ev.objectiveText || ev.def.objective);
  if (ev.phase === "closing")
    return ev.id === "portal_dimensional" ? "O portal está fechando…"
      : ev.id === "zumbis_roboticos" ? "A infecção está recuando…"
      : ev.id === "touro_multiplicador" ? "A poeira da manada baixa…"
      : "A nave está recuando…";
  if (ev.id === "portal_dimensional" && ev.core)
    return "Destrua o núcleo: " + Math.max(0, Math.ceil(ev.core.hp)) + "/" +
      ev.core.maxHp + " · onda " + ev.waveIdx + "/" + ev.def.params.maxWaves +
      " · ou sobreviva até fechar";
  if (ev.id === "invasao_alienigena") {
    if (ev.bossRef && !ev.bossRef.dead)
      return "Derrote o Imperador Galáctico: " +
        Math.max(0, Math.ceil(ev.bossRef.hp)) + "/" + ev.bossRef.maxHp + " de vida";
    if (ev.commander && !ev.commander.dead)
      return "Derrote o Comandante: " + Math.max(0, Math.ceil(ev.commander.hp)) +
        "/" + ev.commander.maxHp + " de vida";
    if (ev.commanderSpawned) return ev.emperor
      ? "Cápsula imperial descendo — prepare-se!"
      : "Cápsula de comando descendo — prepare-se!";
    return "Contenha os grupos (" + ev.groupIdx + "/" +
      ev.def.params.groups.length + ") · " +
      (ev.emperor ? "o Imperador vem aí" : "o comandante vem aí");
  }
  if (ev.id === "zumbis_roboticos") {
    if (ev.bossRef && !ev.bossRef.dead)
      return "Derrote o Titã Infectado: " +
        Math.max(0, Math.ceil(ev.bossRef.hp)) + "/" + ev.bossRef.maxHp +
        " de vida · fase " + (ev.bossRef.bossPhase || 1) + "/3";
    return "Contenha as ondas (" + ev.waveIdx + "/" +
      ev.def.params.wavePlan.length + ") · o Titã vem aí · infectados: " +
      eventEnemyCount(ev.instanceId);
  }
  if (ev.id === "touro_multiplicador") {
    if (ev.alfa && ev.bossRef && !ev.bossRef.dead)
      return "Derrote o Touro Alfa: " + Math.max(0, Math.ceil(ev.bossRef.hp)) +
        "/" + ev.bossRef.maxHp + " de vida · touros vivos: " + bullAliveCount();
    return (ev.objectiveText || ev.def.objective) + " · touros vivos: " +
      bullAliveCount() + "/" + BULL_SPLIT.maxAlive;
  }
  if (ev.id === "area_contaminada") {
    var left = eventEnemyCount(ev.instanceId) + ev.pendingSpawns;
    return ev.def.objective + " · restam " + left + "/" + ev.targetTotal;
  }
  if (ev.id === "tesouro_guardado")
    return ev.def.objective + " · abertura " +
      Math.round(eventProgress(ev) * 100) + "% · guardas " +
      (eventEnemyCount(ev.instanceId) + ev.pendingSpawns);
  return ev.def.objective + " · impactos " + ev.impactsResolved;
}
/* Notificação de evento no canto: expandida por poucos segundos ao
   surgir, depois encolhe sozinha para a pílula
   mínima; toque reexpande/encolhe. Só apresentação — nenhuma
   mecânica, valor ou save muda. */
var EVENT_SHORT_NAMES = {
  chuva_meteoros: "Meteoros", tempestade_eletrica: "Tempestade",
  area_contaminada: "Contaminação", tesouro_guardado: "Tesouro guardado",
  portal_dimensional: "Portal", invasao_alienigena: "Invasão",
  zumbis_roboticos: "Zumbis robóticos", touro_multiplicador: "Touro mutante"
};
var eventAlertState = { instanceId: null, phase: null, expandedUntil: 0 };
function expandEventAlert(ms) {
  eventAlertState.expandedUntil = performance.now() + (ms || 3800);
}
function toggleEventAlert() {
  if (!ui.eventAlert || ui.eventAlert.classList.contains("hidden")) return;
  if (performance.now() < eventAlertState.expandedUntil)
    eventAlertState.expandedUntil = 0;
  else expandEventAlert(4200);
  updateEventAlert();
}
if (ui.eventAlert) {
  ui.eventAlert.addEventListener("pointerdown", function (ev) {
    ev.preventDefault(); ev.stopPropagation(); toggleEventAlert();
  });
  ui.eventAlert.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault(); toggleEventAlert();
    }
  });
}
function updateEventAlert() {
  if (!ui.eventAlert) return;
  var ev = G && G.eventDirector ? G.eventDirector.active : null;
  var cmd = ev && ev.id === "invasao_alienigena" && ev.commander &&
    !ev.commander.dead ? ev.commander : null;
  var evBoss = ev && ev.bossRef && !ev.bossRef.dead ? ev.bossRef : null;
  var barBoss = evBoss || cmd;
  var barName = evBoss ? ev.bossLabel : "◍ COMANDANTE EXTRATERRESTRE";
  if (barBoss && !(G.boss && !G.boss.dead)) {
    if (ui.bossWrap.classList.contains("hidden")) ui.bossWrap.classList.remove("hidden");
    if (hudCache.cmdName !== barName) {
      hudCache.cmdName = barName;
      ui.bossName.textContent = barName;
    }
    hudWidth(ui.bossFill, "boss", Math.max(0, barBoss.hp) / barBoss.maxHp * 100);
  } else if (hudCache.cmdName) {
    hudCache.cmdName = 0;
    if (!(G.boss && !G.boss.dead) && !ui.bossWrap.classList.contains("hidden"))
      ui.bossWrap.classList.add("hidden");
  }
  if (!ev || G.state === "menu") {
    if (hudCache.eventAlertVis !== false) {
      hudCache.eventAlertVis = false;
      ui.eventAlert.classList.add("hidden");
      document.body.classList.remove("event-active");
      document.body.classList.remove("event-expanded");
      hudCache.eventExpanded = null;
    }
    eventAlertState.instanceId = null;
    eventAlertState.phase = null;
    eventAlertState.expandedUntil = 0;
    return;
  }
  var rarity = EVENT_RARITIES[ev.def.rarity];
  if (hudCache.eventAlertVis !== true) {
    hudCache.eventAlertVis = true;
    ui.eventAlert.classList.remove("hidden");
    document.body.classList.add("event-active");
  }
  var evColor = ev.def.color || rarity.color;
  if (hudCache.eventColor !== evColor) {
    hudCache.eventColor = evColor;
    ui.eventAlert.style.setProperty("--event-color", evColor);
  }
  if (eventAlertState.instanceId !== ev.instanceId) {
    eventAlertState.instanceId = ev.instanceId;
    expandEventAlert(3800);
    if (typeof uiPop === "function") uiPop(ui.eventAlert, "eventPill");
  }
  if (eventAlertState.phase !== ev.phase) {
    var hadPhase = !!eventAlertState.phase;
    eventAlertState.phase = ev.phase;
    if (hadPhase && typeof uiPop === "function")
      uiPop(ui.eventAlert, "eventPillPhase");
  }
  var expanded = performance.now() < eventAlertState.expandedUntil;
  if (hudCache.eventExpanded !== expanded) {
    hudCache.eventExpanded = expanded;
    ui.eventAlert.classList.toggle("mini", !expanded);
    document.body.classList.toggle("event-expanded", expanded);
    ui.eventAlert.setAttribute("aria-expanded", expanded ? "true" : "false");
  }
  var secs = Math.max(0, Math.ceil(ev.t));
  var name = expanded
    ? ev.def.icon + " " + (ev.alertText || ev.def.alert)
    : ev.def.icon + " " + (EVENT_SHORT_NAMES[ev.id] || ev.def.name);
  var meta = expanded
    ? rarity.name + " · ameaça " + rarity.threat + "/5 · " +
      (ev.phase === "prep" ? "começa em " + secs + "s" : secs + "s")
    : (ev.phase === "prep" ? "em " + secs + "s" : secs + "s") + " ▾";
  var objective = eventObjectiveText(ev);
  var reward = "Recompensa: " + eventRewardText(ev.def) +
    (ev.id === "portal_dimensional" && ev.def.coreReward
      ? " · núcleo: +" + ev.def.coreReward.coins + " moedas" +
        (ev.def.coreReward.dust ? " e +" + ev.def.coreReward.dust + " de Poeira" : "")
      : "") +
    " · inimigos do evento: " + (eventEnemyCount(ev.instanceId) +
      (ev.id === "portal_dimensional" || ev.id === "invasao_alienigena" ||
       ev.id === "zumbis_roboticos"
        ? eventPendingCount(ev) : ev.pendingSpawns));
  if (hudCache.eventName !== name) { hudCache.eventName = name; ui.eventName.textContent = name; }
  if (hudCache.eventMeta !== meta) { hudCache.eventMeta = meta; ui.eventMeta.textContent = meta; }
  if (hudCache.eventObjective !== objective) {
    hudCache.eventObjective = objective; ui.eventObjective.textContent = objective;
  }
  if (hudCache.eventReward !== reward) {
    hudCache.eventReward = reward; ui.eventReward.textContent = reward;
  }
  var pct = Math.round(eventProgress(ev) * 100);
  if (hudCache.eventProgress !== pct) {
    hudCache.eventProgress = pct;
    ui.eventProgressFill.style.width = pct + "%";
  }
}
function dynamicEventSnapshot() {
  var dir = eventDirector();
  return {
    active: dir.active ? {
      id: dir.active.id, instanceId: dir.active.instanceId, phase: dir.active.phase,
      t: dir.active.t, elapsed: dir.active.elapsed, duration: dir.active.duration,
      x: dir.active.x, y: dir.active.y, radius: dir.active.radius,
      zones: dir.active.zones.length,
      zoneList: dir.active.zones.map(function (z) {
        return { x: z.x, y: z.y, r: z.r, t: z.t }; }),
      flashes: dir.active.flashes.length,
      enemies: eventEnemyCount(dir.active.instanceId),
      pendingSpawns: dir.active.pendingSpawns,
      spawnedTotal: dir.active.spawnedTotal, targetTotal: dir.active.targetTotal,
      channel: dir.active.channel, progress: eventProgress(dir.active),
      objective: eventObjectiveText(dir.active), forced: dir.active.forced,
      core: dir.active.core ? { hp: dir.active.core.hp,
        maxHp: dir.active.core.maxHp, x: dir.active.core.x, y: dir.active.core.y } : null,
      waveIdx: dir.active.waveIdx || 0, groupIdx: dir.active.groupIdx || 0,
      capsules: dir.active.capsules ? dir.active.capsules.length : 0,
      commanderSpawned: !!dir.active.commanderSpawned,
      commander: dir.active.commander ? { hp: dir.active.commander.hp,
        maxHp: dir.active.commander.maxHp, dead: dir.active.commander.dead,
        x: dir.active.commander.x, y: dir.active.commander.y } : null,
      ship: dir.active.ship ? { x: dir.active.ship.x, y: dir.active.ship.y,
        active: dir.active.ship.active } : null,
      variant: dir.active.variant || null, alfa: !!dir.active.alfa,
      emperor: !!dir.active.emperor, bossSpawned: !!dir.active.bossSpawned,
      bossRef: dir.active.bossRef ? { type: dir.active.bossRef.type,
        hp: dir.active.bossRef.hp, maxHp: dir.active.bossRef.maxHp,
        dead: dir.active.bossRef.dead, phase: dir.active.bossRef.bossPhase || 1,
        x: dir.active.bossRef.x, y: dir.active.bossRef.y } : null,
      bullsAlive: bullAliveCount()
    } : null,
    plan: dir.plan ? { id: dir.plan.id, triggerAt: dir.plan.triggerAt,
      elapsed: dir.plan.elapsed, waited: dir.plan.waited, anchorSeed: dir.plan.anchorSeed,
      deterministic: dir.plan.deterministic, nodeId: dir.plan.nodeId,
      wave: dir.plan.wave } : null,
    completed: dir.completed, failed: dir.failed, cancelled: dir.cancelled,
    lastResult: dir.lastResult, lastDecision: dir.lastDecision,
    difficulty: eventDifficulty(), eligible: eventEligibleDefs().map(function (d) { return d.id; })
  };
}


