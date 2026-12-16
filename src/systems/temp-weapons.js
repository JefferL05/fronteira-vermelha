/* ===== Armas temporárias de horda =====
   Quando a pressão da horda cruza o limiar declarado, 1–2 armas surgem
   no mapa (feixe + ícone + seta fora da tela). Passar por cima troca a
   arma da build por EXATOS 10s de jogo; depois ela volta sozinha.
   Não entra na mochila, não salva, não muda relíquia/evolução: combo,
   crítico, queimadura, empurrão e maldições continuam valendo pela
   build (o dano escala com p.dmg, com teto declarado). Toque, teclado
   e Xbox usam o mesmo botão de ataque segurado; mira assistida é a
   mesma do estilingue (cone + correção limitada + analógico direito).
   Valores = hipóteses de balanceamento para teste no aparelho. */
var TEMP_WEAPONS = {
  laser: { id: "laser", name: "Laser do Farol", short: "LASER", icon: "⌁",
    color: "#ff4d6d", color2: "#ffd166", weight: 34, dur: 10,
    range: 560, dps: 118, tick: 0.1, pulse: 0.45, width: 17,
    bossMult: 0.55, eliteMult: 0.8, cd: 0.12,
    desc: "Segure o ataque: feixe contínuo perfurante na mira, dano por segundo em tudo que cruzar a linha. Parede corta o feixe; chefe recebe menos." },
  choque: { id: "choque", name: "Choque do Cercado", short: "CHOQUE", icon: "⚡",
    color: "#7dd8ff", color2: "#fff3dd", weight: 30, dur: 10,
    range: 450, chainRange: 198, maxTargets: 6, dmg: 56, cd: 0.62,
    stun: 0.55, bossSlow: 0.9,
    desc: "Arco elétrico que salta entre até 6 inimigos próximos, com dano caindo a cada salto e atordoamento breve (chefe só fica lento)." },
  granada: { id: "granada", name: "Lança-granada do Mascate", short: "GRANADA", icon: "✸",
    color: "#ff8a3d", color2: "#ffd166", weight: 32, dur: 10,
    range: 520, radius: 136, dmg: 96, obstacleDmg: 160, playerDmg: 10,
    cd: 0.78, flight: 0.62,
    desc: "Granada em arco até o alvo mirado, com círculo telegrafado no chão e explosão em área. Fique fora do círculo: ela também machuca você um pouco." },
  total: { id: "total", name: "Explosão Total da Fronteira", short: "TOTAL", icon: "☀",
    color: "#ffd166", color2: "#ff6b4a", weight: 4, dur: 10,
    range: 580, radius: 312, dmg: 248, obstacleDmg: 270, playerDmg: 0,
    cd: 1.05, flight: 0.78, shots: 3,
    desc: "Raríssima: só 3 tiros de explosão enorme que limpa a tela próxima. Não machuca você; a tremida respeita o ajuste de tremida e clarões." }
};
var TEMP_WEAPON_IDS = Object.keys(TEMP_WEAPONS);
var TEMP_RULES = {
  duration: 10, dropLife: 18, pickupRadius: 44, spawnGrace: 0.35,
  cooldown: 42, initialCooldown: 5, checkEvery: 0.25,
  maxDrops: 2, maxPerContext: 2, secondDropChance: 0.45,
  nodeAlive: 8, nodeTotal: 12, nodeScore: 11, nodeSecondScore: 18,
  exploreAggro: 6, exploreScore: 7.5, exploreSecondAggro: 9,
  rearmFrac: 0.62, dmgScaleMin: 0.75, dmgScaleMax: 1.65,
  totalWeight: 4 /* em 100: Explosão Total é ~4% dos surgimentos */
};
function newTempWeaponDirector() {
  return { cooldown: TEMP_RULES.initialCooldown, checkT: 0.4, armed: true,
    contextKey: "", contextSpawns: 0, spawned: 0, picked: 0, kills: 0,
    expiredDrops: 0, lastId: null, lastReason: "aguardando horda",
    lastPressure: null, seq: 0 };
}
function tempDirector() {
  if (!G.tempDirector) G.tempDirector = newTempWeaponDirector();
  return G.tempDirector;
}
function tempRandom() {
  return (typeof gameRandom === "function") ? gameRandom() : Math.random();
}
function tempInExplore() {
  return typeof exploreActive !== "undefined" && exploreActive &&
    typeof EXPLORE !== "undefined" && !!EXPLORE;
}
function tempContextKey() {
  if (tempInExplore())
    return "explore" + EXPLORE.mapIdx + ":" + (EXPLORE.region || "-") +
      (typeof proj25On === "function" && proj25On() ? ":25" : "");
  if (G.node) return "node:" + G.node.id + ":w" + (G.nodeWave || 0);
  if (G.wave) return "wave:" + G.wave;
  return "arena";
}
function tempPressure() {
  var alive = 0, elites = 0, bosses = 0;
  G.enemies.forEach(function (e) {
    if (e.dead) return;
    alive++;
    if (e.elite || e.ecoCat === "elite" || e.ecoCat === "miniboss") elites++;
    if (e.type === "boss" || (e.type && e.type.indexOf("boss_") === 0) ||
        e.dynamicEventRole === "eventBoss") bosses++;
  });
  var queue = G.queue ? G.queue.length : 0;
  var special = G.queue ? G.queue.filter(function (q) { return !!q.event; }).length : 0;
  var eventOn = typeof dynamicEventActive === "function" && dynamicEventActive();
  if (tempInExplore()) {
    var awake = 0, aggro = 0;
    EXPLORE.records.forEach(function (r) {
      if (!r.alive) return;
      if (r.awake) awake++;
      if (r.aggro) aggro++;
    });
    var exScore = aggro + awake * 0.2 + bosses * 1.5 + (eventOn ? 1.5 : 0);
    return { mode: proj25On() ? "explore25" : "explore", alive: alive,
      queue: queue, total: alive + queue, awake: awake, aggro: aggro,
      elites: elites, bosses: bosses, score: exScore,
      high: aggro >= TEMP_RULES.exploreAggro || exScore >= TEMP_RULES.exploreScore,
      second: aggro >= TEMP_RULES.exploreSecondAggro };
  }
  var score = alive + queue * 0.55 + elites * 1.2 + bosses * 4 +
    special * 2 + (eventOn ? 2.5 : 0);
  return { mode: G.node ? "node" : "wave", alive: alive, queue: queue,
    total: alive + queue, awake: alive, aggro: alive, elites: elites,
    bosses: bosses, score: score,
    high: alive >= TEMP_RULES.nodeAlive || alive + queue >= TEMP_RULES.nodeTotal ||
      score >= TEMP_RULES.nodeScore,
    second: score >= TEMP_RULES.nodeSecondScore || alive >= 16 };
}
function tempRollWeaponId(excludeId) {
  var total = 0, id;
  TEMP_WEAPON_IDS.forEach(function (k) {
    if (k !== excludeId) total += TEMP_WEAPONS[k].weight;
  });
  var roll = tempRandom() * total;
  for (var i = 0; i < TEMP_WEAPON_IDS.length; i++) {
    id = TEMP_WEAPON_IDS[i];
    if (id === excludeId) continue;
    roll -= TEMP_WEAPONS[id].weight;
    if (roll <= 0) return id;
  }
  return "laser";
}
function tempReachable(x, y) {
  /* BFS local em grade de 40px a partir do jogador: o ponto precisa ser
     alcançável a pé (parede/água/altura 2.5D contam), não só livre. */
  var p = G.player, cell = 40, R = 760;
  var x0 = Math.max(WORLD.margin, Math.floor((p.x - R) / cell) * cell);
  var y0 = Math.max(WORLD.margin, Math.floor((p.y - R) / cell) * cell);
  var x1 = Math.min(WORLD.w - WORLD.margin, p.x + R);
  var y1 = Math.min(WORLD.h - WORLD.margin, p.y + R);
  var gw = Math.max(1, Math.ceil((x1 - x0) / cell));
  var gh = Math.max(1, Math.ceil((y1 - y0) / cell));
  function gxOf(wx) { return Math.floor((wx - x0) / cell); }
  function gyOf(wy) { return Math.floor((wy - y0) / cell); }
  var sx = gxOf(p.x), sy = gyOf(p.y), tx = gxOf(x), ty = gyOf(y);
  if (tx < 0 || ty < 0 || tx >= gw || ty >= gh) return false;
  var seen = {}, queue = [[sx, sy]];
  seen[sx + "," + sy] = 1;
  var guard = 0;
  while (queue.length && guard++ < 2600) {
    var cur = queue.shift(), cx = cur[0], cy = cur[1];
    if (Math.abs(cx - tx) <= 1 && Math.abs(cy - ty) <= 1) return true;
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var d = 0; d < 4; d++) {
      var nx = cx + dirs[d][0], ny = cy + dirs[d][1];
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
      var key = nx + "," + ny;
      if (seen[key]) continue;
      var wx = x0 + nx * cell + cell / 2, wy = y0 + ny * cell + cell / 2;
      if (collides(wx, wy, 15)) { seen[key] = 1; continue; }
      if (typeof proj25On === "function" && proj25On() &&
          typeof height25StepOk === "function" &&
          !height25StepOk({ x: x0 + cx * cell + 20, y: y0 + cy * cell + 20 }, wx, wy)) {
        seen[key] = 1; continue;
      }
      seen[key] = 1;
      queue.push([nx, ny]);
    }
  }
  return false;
}
function tempPointScore(x, y, avoid) {
  var p = G.player;
  if (collides(x, y, 18)) return -Infinity;
  var d = Math.hypot(x - p.x, y - p.y);
  var minD = tempInExplore() ? 210 : 180, maxD = tempInExplore() ? 560 : 470;
  if (d < minD || d > maxD) return -Infinity;
  if (avoid && Math.hypot(x - avoid.x, y - avoid.y) < 230) return -Infinity;
  for (var i = 0; i < G.tempDrops.length; i++)
    if (Math.hypot(x - G.tempDrops[i].x, y - G.tempDrops[i].y) < 200)
      return -Infinity;
  var score = 100 - Math.abs(d - 300) * 0.12;
  if (!lineBlocked(p.x, p.y, x, y, 12)) score += 34; /* visível/alcançável reto */
  G.enemies.forEach(function (e) {
    if (e.dead) return;
    var ed = Math.hypot(x - e.x, y - e.y);
    if (ed < 62) score -= 90;
    else if (ed < 120) score -= 22;
  });
  (G.firePatches || []).forEach(function (fp) {
    if (Math.hypot(x - fp.x, y - fp.y) < fp.r + 42) score -= 70;
  });
  (G.hazards || []).forEach(function (hz) {
    if (Math.hypot(x - hz.x, y - hz.y) < (hz.r || 40) + 42) score -= 70;
  });
  (G.explosions || []).forEach(function (ex) {
    if (Math.hypot(x - ex.x, y - ex.y) < ex.r + 50) score -= 90;
  });
  if (G.tornado && Math.hypot(x - G.tornado.x, y - G.tornado.y) < G.tornado.radius + 80)
    score -= 90;
  if (G.defense && Math.hypot(x - G.defense.x, y - G.defense.y) < G.defense.r + 56)
    score -= 60;
  if (G.npc && G.npc.active && Math.hypot(x - G.npc.x, y - G.npc.y) < 80)
    score -= 60;
  if (typeof proj25On === "function" && proj25On() &&
      typeof height25LevelAt === "function" &&
      height25LevelAt(x, y) !== height25LevelAt(p.x, p.y)) score -= 26;
  return score;
}
function tempFindDropPoint(avoid) {
  var p = G.player, cands = [];
  for (var i = 0; i < 56; i++) {
    var a = tempRandom() * Math.PI * 2;
    var dist = 190 + tempRandom() * (tempInExplore() ? 350 : 280);
    var x = clampWorld(p.x + Math.cos(a) * dist, 30);
    var y = clampWorldY(p.y + Math.sin(a) * dist, 30);
    var sc = tempPointScore(x, y, avoid);
    if (sc > -Infinity) cands.push({ x: x, y: y, score: sc });
  }
  /* anéis de reserva ao redor do jogador (mapa apertado não trava o drop) */
  [240, 320, 410, 500].forEach(function (dist) {
    for (var k = 0; k < 12; k++) {
      var a2 = k / 12 * Math.PI * 2 + dist * 0.01;
      var x2 = clampWorld(p.x + Math.cos(a2) * dist, 30);
      var y2 = clampWorldY(p.y + Math.sin(a2) * dist, 30);
      var sc2 = tempPointScore(x2, y2, avoid);
      if (sc2 > -Infinity) cands.push({ x: x2, y: y2, score: sc2 - 8 });
    }
  });
  cands.sort(function (a, b) { return b.score - a.score; });
  for (var j = 0; j < Math.min(10, cands.length); j++)
    if (tempReachable(cands[j].x, cands[j].y)) return cands[j];
  return null;
}
function tempSpawnDrop(id, opts) {
  opts = opts || {};
  if (!TEMP_WEAPONS[id] || G.tempDrops.length >= TEMP_RULES.maxDrops) return null;
  var pt = (opts.x !== undefined) ? { x: opts.x, y: opts.y }
    : tempFindDropPoint(opts.avoid || null);
  if (!pt) return null;
  var dir = tempDirector();
  var drop = { id: id, x: pt.x, y: pt.y, t: tempRandom() * 6, age: 0,
    life: TEMP_RULES.dropLife, grace: TEMP_RULES.spawnGrace,
    seq: ++dir.seq, forced: !!opts.forced };
  G.tempDrops.push(drop);
  dir.spawned++;
  dir.lastId = id;
  var def = TEMP_WEAPONS[id];
  burst(pt.x, pt.y - 10, SETTINGS.reducedFx ? 10 : 24,
    [def.color, def.color2, "#fff3dd"], 150, 0.7, 4);
  floater(G.player.x, G.player.y - 74,
    def.icon + " " + def.short + " NO MAPA — 10s ao pegar", def.color, 16);
  floater(pt.x, pt.y - 58, def.icon + " " + def.name + " · 10s", def.color, 15);
  if (typeof AudioSys !== "undefined") AudioSys.tempDrop(id);
  if (typeof padRumble === "function") padRumble("collect");
  updateHUD();
  return drop;
}
function tempTriggerHorde(force) {
  var dir = tempDirector(), pr = tempPressure();
  dir.lastPressure = pr;
  if (!force) {
    if (G.state !== "playing" || G.player.dead || G.intermission) return null;
    if (G.npc.active && !G.npc.talked) return null;
    if (!pr.high || dir.cooldown > 0) return null;
    if (G.tempWeapon || G.tempDrops.length >= TEMP_RULES.maxDrops) return null;
    var key = tempContextKey();
    if (dir.contextKey !== key) { dir.contextKey = key; dir.contextSpawns = 0; }
    if (dir.contextSpawns >= TEMP_RULES.maxPerContext) return null;
  }
  var firstId = tempRollWeaponId(null);
  var first = tempSpawnDrop(firstId, { forced: !!force });
  if (!first) { dir.lastReason = "sem ponto válido alcançável"; return null; }
  dir.contextSpawns++;
  dir.cooldown = TEMP_RULES.cooldown;
  dir.armed = false;
  dir.lastReason = force ? "gatilho forçado (debug)"
    : "horda " + pr.alive + " vivos + " + pr.queue + " na fila";
  var made = [first];
  if ((force || pr.second) && tempRandom() < TEMP_RULES.secondDropChance &&
      dir.contextSpawns < TEMP_RULES.maxPerContext) {
    var second = tempSpawnDrop(tempRollWeaponId(firstId),
      { avoid: first, forced: !!force });
    if (second) { made.push(second); dir.contextSpawns++; }
  }
  updateHUD();
  return made;
}
function tempDamageScale() {
  var p = G.player;
  return Math.max(TEMP_RULES.dmgScaleMin,
    Math.min(TEMP_RULES.dmgScaleMax, (p.dmg || 24) / 24));
}
function tempComboMult(step) {
  var W = WEAPONS[G.build.weapon] || WEAPONS.facao;
  var m = W.combo[step] || 1;
  if (step === 2 && G.player.mods) m *= G.player.mods.thirdMult || 1;
  return m;
}
function tempAdvanceCombo() {
  var p = G.player, step = p.comboStep;
  p.atkStep = step;
  p.comboShown = step + 1;
  p.comboStep = (step + 1) % 3;
  p.comboTimer = BALANCE.player.comboWindow * (p.flags.comboLong ? 1.5 : 1);
  var bonus = 1;
  if (p.afterDodgeT > 0) {
    bonus = 1 + (p.mods ? p.mods.afterDodge : 0);
    p.afterDodgeT = 0;
  }
  if (step === 2 && p.flags.miniWhirl3) {
    burst(p.x, p.y, 16, ["#bfe8e0", "#57c7b8", "#e2c491"], 190, 0.5, 4);
    G.enemies.slice().forEach(function (e) {
      if (e.dead || e.state === "spawn") return;
      var d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < 132 + e.r) {
        var a = Math.atan2(e.y - p.y, e.x - p.x);
        e.kx += Math.cos(a) * 320; e.ky += Math.sin(a) * 320;
        damageEnemy(e, 10, a, 0, "wind");
      }
    });
  }
  return { step: step, mult: tempComboMult(step) * bonus };
}
function equipTempWeapon(id, opts) {
  opts = opts || {};
  var def = TEMP_WEAPONS[id];
  if (!def || !G || G.player.dead) return null;
  var p = G.player;
  G.tempWeapon = { id: id, t: def.dur, dur: def.dur, cd: 0, tickT: 0,
    pulseT: 0, comboMult: 1, comboStep: 0, beam: null, beamGrace: 0,
    soundT: 0, shotsLeft: def.shots || Infinity, fired: 0,
    pickedAt: G.time, forced: !!opts.forced };
  p.atkCd = Math.min(p.atkCd, 0.12);
  p.atkCdMax = def.cd;
  p.atkT = 0; p.lungeX = 0; p.lungeY = 0;
  tempDirector().picked++;
  burst(p.x, p.y - 14, SETTINGS.reducedFx ? 12 : 28,
    [def.color, def.color2, "#fff3dd"], 190, 0.65, 4);
  floater(p.x, p.y - 66, def.icon + " " + def.short + " · 10s!", def.color, 18);
  floater(p.x, p.y - 44,
    id === "laser" ? "Segure o ataque — feixe perfurante"
    : id === "choque" ? "Ataque: arco que salta e atordoa"
    : id === "granada" ? "Ataque: granada em área telegrafada"
    : "Só 3 tiros enormes — mire na horda", "#fff3dd", 13);
  if (typeof AudioSys !== "undefined") AudioSys.tempEquip(id);
  if (typeof padRumble === "function") padRumble("collect");
  if (p.anim) { p.anim.pop.impulse(2.2 * animAmp()); animSquashHold(p, 0.12, 0.08); }
  updateHUD();
  return G.tempWeapon;
}
function expireTempWeapon(reason, silent) {
  if (!G || !G.tempWeapon) return false;
  var def = TEMP_WEAPONS[G.tempWeapon.id], p = G.player;
  G.tempWeapon = null;
  if (typeof recomputeBuild === "function" && G.build) recomputeBuild();
  p.atkCd = Math.min(p.atkCd, 0.18);
  if (!silent && !p.dead) {
    floater(p.x, p.y - 58,
      def.icon + " acabou — voltou " + WEAPONS[G.build.weapon].name,
      "#e8d3ae", 14);
    burst(p.x, p.y - 12, 12, [def.color, "#e2c491"], 110, 0.45, 3);
    if (typeof AudioSys !== "undefined") AudioSys.tempExpire();
  }
  updateHUD();
  return true;
}
function clearTempWeapons(silent) {
  if (!G) return;
  if (G.tempWeapon) expireTempWeapon("limpeza", silent !== false);
  G.tempDrops = []; G.tempShots = []; G.tempFx = [];
  updateHUD();
}
function tempDesiredAngle() {
  var p = G.player, iv = inputVector();
  return (typeof PAD !== "undefined" && PAD.aimActive) ? PAD.aimAng
    : iv.len > 0.25 ? Math.atan2(iv.y, iv.x) : p.facing;
}
function tempAim(range, cone) {
  var p = G.player, desired = tempDesiredAngle();
  var sticky = p.aimT > 0 ? p.aimUid : null;
  var best = chooseAimTarget(G.enemies, p.x, p.y, desired, range, cone, sticky);
  var coreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
  if (coreEv) {
    var cand = { x: coreEv.core.x, y: coreEv.core.y, r: coreEv.core.r, uid: -1 };
    var pick = chooseAimTarget([cand], p.x, p.y, desired, range, cone, sticky);
    if (pick && (!best || Math.hypot(cand.x - p.x, cand.y - p.y) <
        Math.hypot(best.x - p.x, best.y - p.y))) best = cand;
  }
  var ang = desired;
  if (best) {
    var targetAng = Math.atan2(best.y - p.y, best.x - p.x);
    var corr = Math.max(-AIM_ASSIST.rangedMaxCorrection,
      Math.min(AIM_ASSIST.rangedMaxCorrection, angleDiff(targetAng, desired)));
    ang = desired + corr;
    p.aimRef = best; p.aimUid = best.uid; p.aimT = AIM_ASSIST.memory;
    p.aimCorrection = corr;
  }
  p.facing = ang;
  p.tempAimAng = ang;
  p.tempAimRef = best;
  return { ang: ang, target: best, desired: desired };
}
function tempAttackHeld() {
  return !!((typeof attackHeld !== "undefined" && attackHeld) ||
    (typeof keys !== "undefined" && (keys["j"] || keys[" "])) ||
    (typeof PAD !== "undefined" && PAD.attackHeld));
}
function tempPushFx(fx) {
  G.tempFx.push(fx);
  if (G.tempFx.length > 14) G.tempFx.splice(0, G.tempFx.length - 14);
}
function tempLaserFire(dt, combo) {
  var tw = G.tempWeapon, def = TEMP_WEAPONS.laser, p = G.player;
  var range = def.range + (p.mods ? p.mods.rangeAdd || 0 : 0);
  var aim = tempAim(range, AIM_ASSIST.rangedCone);
  var ox = p.x, oy = p.y - 14;
  var dx = Math.cos(aim.ang), dy = Math.sin(aim.ang);
  var endD = range, hitOb = null;
  for (var d = 34; d <= range; d += 18) {
    var sx = ox + dx * d, sy = oy + dy * d;
    if (collides(sx, sy, 4, true)) { endD = Math.max(30, d - 10); hitOb = obstacleAt(sx, sy, 8); break; }
  }
  var hits = [];
  G.enemies.forEach(function (e) {
    if (e.dead || e.state === "spawn" || e.burrowed) return;
    var ex = e.x - ox, ey = (e.y - 10) - oy;
    var t = ex * dx + ey * dy;
    if (t < 0 || t > endD + e.r) return;
    var perp = Math.abs(ex * dy - ey * dx);
    if (perp < e.r + def.width) hits.push({ e: e, t: t });
  });
  hits.sort(function (a, b) { return a.t - b.t; });
  hits = hits.slice(0, 14);
  tw.beam = { x1: ox, y1: oy, x2: ox + dx * endD, y2: oy + dy * endD,
    t: 0.14, hits: hits.map(function (h) { return { x: h.e.x, y: h.e.y - 12 }; }) };
  tw.beamGrace = 0.18;
  var tick = Math.min(dt, 0.12);
  var base = def.dps * tempDamageScale() * (combo ? combo.mult : tw.comboMult);
  hits.forEach(function (h) {
    var e = h.e;
    var boss = e.type === "boss" || (e.type && e.type.indexOf("boss_") === 0);
    var mult = boss ? def.bossMult : e.elite ? def.eliteMult : 1;
    damageEnemy(e, Math.max(1, Math.round(base * mult * tick)),
      aim.ang, combo ? combo.step : tw.comboStep, "tempTick");
    if (G.particles.length < 260 && Math.random() < 0.7)
      burst(e.x, e.y - 12, 1, [def.color, def.color2], 80, 0.28, 3);
  });
  var coreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
  if (coreEv) {
    var cx = coreEv.core.x - ox, cy = coreEv.core.y - oy;
    var ct = cx * dx + cy * dy, cp = Math.abs(cx * dy - cy * dx);
    if (ct > 0 && ct < endD && cp < coreEv.core.r + def.width)
      damageEventCore(coreEv, Math.max(1, Math.round(base * tick)),
        aim.ang, combo ? combo.step : tw.comboStep, "player");
  }
  if (hitOb && hitOb.destructible)
    damageObstacle(hitOb, Math.max(1, Math.round(base * 0.5 * tick)), p);
  tw.soundT -= dt;
  if (tw.soundT <= 0) {
    tw.soundT = 0.19;
    if (typeof AudioSys !== "undefined") AudioSys.laserTick();
  }
  return hits.length;
}
function tempShockFire(combo) {
  var def = TEMP_WEAPONS.choque, p = G.player;
  var range = def.range + (p.mods ? p.mods.rangeAdd || 0 : 0);
  var aim = tempAim(range, 1.05);
  var chain = [], visited = {};
  var cur = (aim.target && aim.target.uid !== -1) ? aim.target : null;
  var from = { x: p.x, y: p.y - 14 };
  var coreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
  if (!cur && aim.target && aim.target.uid === -1 && coreEv) {
    damageEventCore(coreEv,
      Math.round(def.dmg * tempDamageScale() * combo.mult),
      aim.ang, combo.step, "player");
    chain.push({ x: coreEv.core.x, y: coreEv.core.y });
  }
  while (cur && chain.length < def.maxTargets) {
    chain.push(cur);
    visited[cur.uid] = 1;
    var next = null, bestD = def.chainRange;
    G.enemies.forEach(function (e) {
      if (e.dead || e.state === "spawn" || e.burrowed || visited[e.uid]) return;
      var d = Math.hypot(e.x - cur.x, e.y - cur.y);
      if (d < bestD) { bestD = d; next = e; }
    });
    cur = next;
  }
  var pts = [{ x: from.x, y: from.y }];
  var fall = [1, 0.82, 0.68, 0.56, 0.46, 0.38];
  chain.forEach(function (e, i) {
    pts.push({ x: e.x, y: e.y - 14 });
    if (e.uid === undefined) return;
    var boss = e.type === "boss" || (e.type && e.type.indexOf("boss_") === 0);
    var dmg = Math.round(def.dmg * tempDamageScale() * combo.mult *
      (fall[i] || 0.38) * (boss ? 0.62 : 1));
    damageEnemy(e, dmg, Math.atan2(e.y - p.y, e.x - p.x), combo.step, "temp");
    if (!e.dead) {
      if (boss) e.slowT = Math.max(e.slowT || 0, def.bossSlow);
      else {
        e.tempStunT = Math.max(e.tempStunT || 0, def.stun);
        e.slowT = Math.max(e.slowT || 0, def.stun + 0.25);
        e.state = "recover";
        e.stateT = Math.max(e.stateT || 0, def.stun);
        e.atkCd = Math.max(e.atkCd || 0, 0.7);
      }
      burst(e.x, e.y - 16, 7, [def.color, "#fff3dd"], 120, 0.35, 3);
    }
  });
  if (!chain.length)
    pts.push({ x: p.x + Math.cos(aim.ang) * 190, y: p.y - 14 + Math.sin(aim.ang) * 190 });
  tempPushFx({ kind: "shock", pts: pts, t: 0.24, max: 0.24,
    color: def.color, seed: Math.random() * 100 });
  if (typeof AudioSys !== "undefined") AudioSys.shockArc(chain.length);
  addShake(1.6);
  if (typeof padRumble === "function") padRumble("combo");
  return chain.length;
}
function tempLaunchExplosive(id, combo) {
  var tw = G.tempWeapon, def = TEMP_WEAPONS[id], p = G.player;
  var range = def.range + (p.mods ? p.mods.rangeAdd || 0 : 0);
  var aim = tempAim(range, AIM_ASSIST.rangedCone);
  var tx, ty;
  if (aim.target) {
    var lead = def.flight * 0.55;
    var vx = aim.target.anim ? Math.max(-300, Math.min(300, aim.target.anim.velX || 0)) : 0;
    var vy = aim.target.anim ? Math.max(-300, Math.min(300, aim.target.anim.velY || 0)) : 0;
    tx = aim.target.x + vx * lead;
    ty = aim.target.y + vy * lead;
    var dd = Math.hypot(tx - p.x, ty - p.y);
    if (dd > range) {
      tx = p.x + (tx - p.x) / dd * range;
      ty = p.y + (ty - p.y) / dd * range;
    }
  } else {
    var dist = id === "total" ? 390 : 350;
    tx = p.x + Math.cos(aim.ang) * dist;
    ty = p.y + Math.sin(aim.ang) * dist;
  }
  tx = clampWorld(tx, 24); ty = clampWorldY(ty, 24);
  var shot = { id: id, sx: p.x, sy: p.y - 16, tx: tx, ty: ty,
    x: p.x, y: p.y - 16, gx: p.x, gy: p.y, t: 0, dur: def.flight,
    height: Math.min(180, 82 + Math.hypot(tx - p.x, ty - p.y) * 0.2),
    dmg: Math.round(def.dmg * tempDamageScale() * combo.mult),
    radius: def.radius, step: combo.step };
  G.tempShots.push(shot);
  if (G.tempShots.length > 6) G.tempShots.splice(0, G.tempShots.length - 6);
  tw.fired++;
  if (id === "total") tw.shotsLeft = Math.max(0, tw.shotsLeft - 1);
  if (typeof AudioSys !== "undefined") AudioSys.grenadeLaunch(id === "total");
  burst(p.x + Math.cos(aim.ang) * 24, p.y - 14 + Math.sin(aim.ang) * 24,
    8, [def.color, "#e2c491"], 90, 0.35, 3);
  updateHUD();
  return shot;
}
function tempExplodeShot(shot) {
  var def = TEMP_WEAPONS[shot.id], p = G.player;
  var total = shot.id === "total";
  if (typeof AudioSys !== "undefined") AudioSys.grenadeBlast(total);
  addShake(total ? 10 : 5);
  burst(shot.tx, shot.ty - 8, SETTINGS.reducedFx ? 22 : total ? 64 : 36,
    [def.color, def.color2, "#fff3dd", "#5b3a22"], total ? 300 : 225,
    total ? 0.95 : 0.7, total ? 6 : 5);
  if (typeof fxDirt === "function") fxDirt(shot.tx, shot.ty + 18, total ? 1.25 : 0.85, false);
  tempPushFx({ kind: "blast", x: shot.tx, y: shot.ty, r: shot.radius,
    t: total ? 0.55 : 0.42, max: total ? 0.55 : 0.42,
    color: def.color, color2: def.color2 });
  var coreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
  if (coreEv && Math.hypot(coreEv.core.x - shot.tx, coreEv.core.y - shot.ty) <
      shot.radius + coreEv.core.r)
    damageEventCore(coreEv, Math.round(shot.dmg * 0.7),
      Math.atan2(coreEv.core.y - shot.ty, coreEv.core.x - shot.tx),
      shot.step, "player");
  G.enemies.slice().forEach(function (e) {
    if (e.dead || e.state === "spawn" || e.burrowed) return;
    var d = Math.hypot(e.x - shot.tx, e.y - shot.ty);
    if (d >= shot.radius + e.r * 0.4) return;
    var fall = 1 - 0.45 * Math.min(1, d / shot.radius);
    var boss = e.type === "boss" || (e.type && e.type.indexOf("boss_") === 0);
    damageEnemy(e, Math.max(1, Math.round(shot.dmg * fall * (boss ? 0.62 : 1))),
      Math.atan2(e.y - shot.ty, e.x - shot.tx), shot.step, "temp");
  });
  damageObstaclesInRadius(shot.tx, shot.ty, shot.radius,
    def.obstacleDmg, "tempWeapon");
  if (def.playerDmg > 0 && !p.dead &&
      Math.hypot(p.x - shot.tx, p.y - shot.ty) < shot.radius + p.r * 0.4)
    damagePlayer(def.playerDmg, Math.atan2(p.y - shot.ty, p.x - shot.tx), null);
  if (typeof padRumble === "function") padRumble(total ? "bossDown" : "kill");
}
function tempTryAttack() {
  var tw = G.tempWeapon, p = G.player;
  if (!tw || p.dead || p.dodgeT > 0) return false;
  var def = TEMP_WEAPONS[tw.id];
  p.atkBuffer = 0;
  if (tw.id === "laser") {
    tw.beamGrace = 0.18;
    if (tw.pulseT <= 0) {
      var combo = tempAdvanceCombo();
      tw.comboMult = combo.mult; tw.comboStep = combo.step;
      tw.pulseT = def.pulse;
      tempLaserFire(def.tick, combo);
    } else {
      tempAim(def.range + (p.mods ? p.mods.rangeAdd || 0 : 0),
        AIM_ASSIST.rangedCone);
    }
    tw.cd = 0.08; p.atkCd = 0.08; p.atkCdMax = def.cd; p.atkT = 0.1;
    return true;
  }
  if (tw.cd > 0) {
    p.atkBuffer = Math.max(BALANCE.player.inputBuffer,
      Math.min(0.4, tw.cd + 0.06));
    return false;
  }
  if (tw.id === "total" && tw.shotsLeft <= 0) {
    if (typeof AudioSys !== "undefined") AudioSys.denied();
    floater(p.x, p.y - 56, "Explosão Total sem tiros", "#ffd166", 14);
    tw.cd = 0.35; p.atkCd = 0.35;
    return false;
  }
  var combo2 = tempAdvanceCombo();
  tw.comboMult = combo2.mult; tw.comboStep = combo2.step;
  var cdMult = p.mods ? p.mods.atkCdMult : 1;
  tw.cd = Math.max(0.3, def.cd * cdMult);
  p.atkCd = tw.cd; p.atkCdMax = tw.cd; p.atkT = 0.16; p.atkDur = 0.16;
  p.curDmg = Math.round((def.dmg || def.dps || 0) * tempDamageScale() * combo2.mult);
  p.lungeX = Math.cos(p.facing) * 34;
  p.lungeY = Math.sin(p.facing) * 34;
  if (p.anim) {
    p.anim.weapon.impulse(-2.8 * animAmp());
    animSquashHold(p, 0.13, 0.07);
  }
  if (tw.id === "choque") tempShockFire(combo2);
  else tempLaunchExplosive(tw.id, combo2);
  updateHUD();
  return true;
}
function updateTempWeapons(dt) {
  if (!G || G.state !== "playing") return;
  var dir = tempDirector(), p = G.player;
  dir.cooldown = Math.max(0, dir.cooldown - dt);
  dir.checkT -= dt;
  if (dir.checkT <= 0) {
    dir.checkT = TEMP_RULES.checkEvery;
    var pr = tempPressure();
    dir.lastPressure = pr;
    var thresh = tempInExplore() ? TEMP_RULES.exploreScore : TEMP_RULES.nodeScore;
    if (pr.score < thresh * TEMP_RULES.rearmFrac) dir.armed = true;
    tempTriggerHorde(false);
  }
  /* drops no chão: vida própria, sem ímã (pegar é decisão de rota) */
  for (var i = G.tempDrops.length - 1; i >= 0; i--) {
    var drop = G.tempDrops[i];
    drop.t += dt; drop.age += dt;
    drop.grace = Math.max(0, drop.grace - dt);
    drop.life -= dt;
    if (drop.life <= 0) {
      G.tempDrops.splice(i, 1);
      dir.expiredDrops++;
      floater(drop.x, drop.y - 42,
        TEMP_WEAPONS[drop.id].icon + " a arma temporária sumiu",
        "#e8d3ae", 13);
      updateHUD();
    }
  }
  /* projéteis em arco + telegrafia */
  for (var s = G.tempShots.length - 1; s >= 0; s--) {
    var shot = G.tempShots[s];
    shot.t += dt;
    var f = Math.min(1, shot.t / shot.dur);
    shot.gx = shot.sx + (shot.tx - shot.sx) * f;
    shot.gy = shot.sy + 16 + (shot.ty - (shot.sy + 16)) * f;
    shot.x = shot.gx;
    shot.y = shot.gy - Math.sin(f * Math.PI) * shot.height - 8;
    if (G.particles.length < 280 && Math.random() < 0.65)
      burst(shot.x, shot.y, 1, [TEMP_WEAPONS[shot.id].color, "#e2c491"],
        35, 0.32, 3);
    if (f >= 1) {
      G.tempShots.splice(s, 1);
      tempExplodeShot(shot);
    }
  }
  for (var fx = G.tempFx.length - 1; fx >= 0; fx--) {
    G.tempFx[fx].t -= dt;
    if (G.tempFx[fx].t <= 0) G.tempFx.splice(fx, 1);
  }
  var tw = G.tempWeapon;
  if (!tw) return;
  var def = TEMP_WEAPONS[tw.id];
  tw.t -= dt;
  tw.cd = Math.max(0, tw.cd - dt);
  tw.pulseT = Math.max(0, tw.pulseT - dt);
  tw.beamGrace = Math.max(0, tw.beamGrace - dt);
  if (tw.beam) {
    tw.beam.t -= dt;
    if (tw.beam.t <= 0) tw.beam = null;
  }
  if (p.dead) { expireTempWeapon("morte", true); return; }
  if (tw.t <= 0) { expireTempWeapon("tempo", false); return; }
  if (tw.id === "laser" && p.dodgeT <= 0 &&
      (tempAttackHeld() || tw.beamGrace > 0)) {
    tw.tickT -= dt;
    if (tw.pulseT <= 0 && tempAttackHeld()) {
      var combo = tempAdvanceCombo();
      tw.comboMult = combo.mult; tw.comboStep = combo.step;
      tw.pulseT = def.pulse;
    }
    if (tw.tickT <= 0) {
      tw.tickT = def.tick;
      tempLaserFire(def.tick, null);
    } else {
      tempAim(def.range + (p.mods ? p.mods.rangeAdd || 0 : 0),
        AIM_ASSIST.rangedCone);
      if (tw.beam) {
        var ox = p.x, oy = p.y - 14;
        var len = Math.hypot(tw.beam.x2 - tw.beam.x1, tw.beam.y2 - tw.beam.y1);
        tw.beam.x1 = ox; tw.beam.y1 = oy;
        tw.beam.x2 = ox + Math.cos(p.tempAimAng) * len;
        tw.beam.y2 = oy + Math.sin(p.tempAimAng) * len;
        tw.beam.t = Math.max(tw.beam.t, 0.08);
      }
    }
    p.atkCd = Math.min(p.atkCd, 0.08);
  }
  updateHUD();
}
function updateTempPickups() {
  if (!G || G.state !== "playing" || G.player.dead) return;
  var p = G.player;
  for (var i = G.tempDrops.length - 1; i >= 0; i--) {
    var drop = G.tempDrops[i];
    if (drop.grace > 0) continue;
    if (Math.hypot(p.x - drop.x, p.y - drop.y) < TEMP_RULES.pickupRadius) {
      G.tempDrops.splice(i, 1);
      equipTempWeapon(drop.id, { forced: drop.forced });
      return;
    }
  }
}
function tempWeaponSnapshot() {
  var dir = G && G.tempDirector ? G.tempDirector : null;
  var tw = G && G.tempWeapon ? G.tempWeapon : null;
  return {
    active: tw ? { id: tw.id, name: TEMP_WEAPONS[tw.id].name,
      t: Math.max(0, tw.t), dur: tw.dur, cd: tw.cd,
      shotsLeft: tw.shotsLeft === Infinity ? null : tw.shotsLeft,
      fired: tw.fired } : null,
    drops: G ? G.tempDrops.map(function (d) {
      return { id: d.id, x: Math.round(d.x), y: Math.round(d.y),
        life: Math.max(0, d.life), forced: !!d.forced };
    }) : [],
    shots: G ? G.tempShots.length : 0,
    director: dir ? { cooldown: dir.cooldown, armed: dir.armed,
      contextKey: dir.contextKey, contextSpawns: dir.contextSpawns,
      spawned: dir.spawned, picked: dir.picked, kills: dir.kills,
      expiredDrops: dir.expiredDrops, lastId: dir.lastId,
      lastReason: dir.lastReason, pressure: dir.lastPressure } : null,
    pressure: G ? tempPressure() : null,
    buildWeapon: G ? G.build.weapon : null
  };
}
function debugForceTempWeapon(id, equip) {
  if (typeof debugEnsurePlaying === "function") debugEnsurePlaying();
  G.npc.talked = true;
  if (!TEMP_WEAPONS[id]) id = tempRollWeaponId(null);
  if (equip === false) {
    var drop = tempSpawnDrop(id, { forced: true });
    return drop ? tempWeaponSnapshot() : null;
  }
  equipTempWeapon(id, { forced: true });
  return tempWeaponSnapshot();
}
function debugDropTempWeapon(id) {
  return debugForceTempWeapon(id, false);
}
function debugTriggerTempHorde() {
  if (typeof debugEnsurePlaying === "function") debugEnsurePlaying();
  G.npc.talked = true;
  var made = tempTriggerHorde(true);
  return made ? tempWeaponSnapshot() : null;
}
/* ---- desenho por código: drop, arma na mão, feixe/arco/explosão ---- */
function drawTempWeaponIcon(id, x, y, scale, ang) {
  var def = TEMP_WEAPONS[id];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang || 0);
  ctx.scale(scale || 1, scale || 1);
  if (id === "laser") {
    R(-16, -6, 30, 12, "#2a1608"); R(-12, -9, 18, 5, def.color);
    R(12, -4, 10, 8, "#5b3a22"); R(20, -3, 7, 6, def.color2);
    R(-8, 6, 8, 9, "#3a2415"); R(-14, -3, 5, 6, "#fff3dd");
  } else if (id === "choque") {
    R(-15, -6, 28, 12, "#123a4d"); R(-11, -10, 16, 5, def.color);
    R(11, -3, 12, 6, "#cfd8dd"); R(21, -7, 5, 14, def.color);
    R(-7, 6, 8, 9, "#2a1608");
    ctx.strokeStyle = def.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(2, -14); ctx.lineTo(-3, -4);
    ctx.lineTo(3, -4); ctx.lineTo(-2, 5); ctx.stroke();
  } else if (id === "granada") {
    R(-18, -7, 34, 14, "#3a2a18"); R(12, -10, 14, 20, "#5b3a22");
    R(22, -7, 7, 14, "#241a10"); R(-12, -12, 16, 6, def.color);
    R(-6, 7, 9, 10, "#2a1608"); R(2, -4, 7, 8, def.color2);
  } else {
    R(-19, -9, 38, 18, "#3a1608"); R(-14, -14, 24, 7, def.color);
    R(16, -12, 13, 24, "#6d1a10"); R(26, -8, 8, 16, "#241a10");
    R(-8, 9, 10, 11, "#2a1608");
    ctx.fillStyle = def.color2;
    ctx.beginPath(); ctx.arc(2, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3dd";
    ctx.beginPath(); ctx.arc(2, 0, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
function drawTempDrops() {
  if (!G.tempDrops) return;
  G.tempDrops.forEach(function (drop) {
    var def = TEMP_WEAPONS[drop.id];
    var proj = typeof proj25On === "function" && proj25On();
    if (drop.x < RC.x - 90 || drop.x > RC.x + proj25ViewW() + 90 ||
        drop.y < RC.y - 180 || drop.y > RC.y + proj25ViewH() + 90) return;
    if (drop.life < 4 && Math.floor(G.time * 6) % 2 === 0 &&
        !SETTINGS.reducedFx) return;
    ctx.save();
    if (proj) ctx.translate(0, (PROJ25.k - 1) * (drop.y + 10) -
      (typeof height25ZAt === "function" ? height25ZAt(drop.x, drop.y) : 0));
    var bob = SETTINGS.reducedFx ? 0 : Math.sin(drop.t * 4.2) * 4;
    var pulse = SETTINGS.reducedFx ? 0 : Math.sin(drop.t * 5) * 3;
    /* feixe de luz: legível de longe, sem depender só da cor */
    var beamH = 150 + pulse * 3;
    var grad = ctx.createLinearGradient(drop.x, drop.y - beamH, drop.x, drop.y);
    grad.addColorStop(0, "rgba(255,243,221,0)");
    grad.addColorStop(1, def.color);
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(drop.x - 7, drop.y + 6);
    ctx.lineTo(drop.x - 20, drop.y - beamH);
    ctx.lineTo(drop.x + 20, drop.y - beamH);
    ctx.lineTo(drop.x + 7, drop.y + 6);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = def.color; ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y + 10, 34 + pulse, 14 + pulse * 0.4,
      0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,243,221,.9)"; ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.ellipse(drop.x, drop.y + 10, 43 + pulse, 18 + pulse * 0.4,
      0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    shadow(drop.x, drop.y + 12, 20);
    drawAura(drop.id === "choque" ? "raio" : "chama", drop.x, drop.y + 8,
      52, 0.4, G.time * 1.2, 0.45);
    if (drawUiIcon(WEAPON_ICO[drop.id] || "explosao", drop.x, drop.y - 16 + bob, 40)) {
      /* ícone próprio flutuando sobre a caixa da arma */
    }
    R(drop.x - 25, drop.y - 8 + bob, 50, 22, "rgba(18,10,6,.92)");
    ctx.strokeStyle = def.color; ctx.lineWidth = 2.5;
    ctx.strokeRect(drop.x - 25, drop.y - 8 + bob, 50, 22);
    drawTempWeaponIcon(drop.id, drop.x, drop.y + 3 + bob, 0.92, -0.12);
    if (typeof label === "function")
      label(drop.x, drop.y - 34 + bob,
        def.icon + " " + def.short + " · 10s");
    ctx.restore();
  });
}
function drawTempShotsAndFx() {
  var proj = typeof proj25On === "function" && proj25On();
  function groundY(y) { return proj ? y * PROJ25.k -
    (typeof height25ZAt === "function" ? height25ZAt(G.player.x, y) : 0) : y; }
  (G.tempShots || []).forEach(function (shot) {
    var def = TEMP_WEAPONS[shot.id];
    var f = Math.min(1, shot.t / shot.dur);
    ctx.save();
    if (proj) ctx.translate(0, (PROJ25.k - 1) * (shot.ty + 10));
    ctx.fillStyle = "rgba(255,110,40," + (0.13 + f * 0.2) + ")";
    ctx.beginPath();
    ctx.ellipse(shot.tx, shot.ty + 10, shot.radius, shot.radius * 0.45,
      0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 3.5; ctx.setLineDash([13, 9]);
    ctx.beginPath();
    ctx.ellipse(shot.tx, shot.ty + 10, shot.radius, shot.radius * 0.45,
      0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,243,221,.95)"; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(shot.tx, shot.ty + 10, shot.radius * f,
      shot.radius * 0.45 * f, 0, 0, Math.PI * 2); ctx.stroke();
    if (typeof label === "function")
      label(shot.tx, shot.ty - shot.radius * 0.45 - 12,
        def.icon + " " + def.short);
    ctx.restore();
    ctx.save();
    if (proj) ctx.translate(0, (PROJ25.k - 1) * (shot.gy + 8) -
      (typeof height25ZAt === "function" ? height25ZAt(shot.gx, shot.gy) : 0));
    shadow(shot.gx, shot.gy + 10, shot.id === "total" ? 15 : 10);
    var spin = SETTINGS.reducedFx ? 0 : G.time * 9;
    ctx.translate(shot.x, shot.y);
    ctx.rotate(spin);
    R(-8, -8, 16, 16, shot.id === "total" ? "#6d1a10" : "#3a2a18");
    R(-8, -8, 16, 5, def.color);
    R(-3, -3, 6, 6, def.color2);
    ctx.restore();
  });
  (G.tempFx || []).forEach(function (fx) {
    var prog = 1 - Math.max(0, fx.t) / fx.max;
    ctx.save();
    if (fx.kind === "shock") {
      ctx.globalAlpha = Math.max(0, 1 - prog);
      for (var pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass ? "#fff3dd" : fx.color;
        ctx.lineWidth = pass ? 2.2 : 5;
        ctx.beginPath();
        fx.pts.forEach(function (pt, i) {
          var y = proj ? pt.y * PROJ25.k -
            (typeof height25ZAt === "function" ? height25ZAt(pt.x, pt.y) : 0)
            : pt.y;
          if (i === 0) { ctx.moveTo(pt.x, y); return; }
          var prev = fx.pts[i - 1];
          var py = proj ? prev.y * PROJ25.k -
            (typeof height25ZAt === "function" ? height25ZAt(prev.x, prev.y) : 0)
            : prev.y;
          for (var seg = 1; seg <= 4; seg++) {
            var ff = seg / 4;
            var jitter = SETTINGS.reducedFx ? 0 :
              Math.sin(fx.seed + i * 17 + seg * 29 + prog * 40) * 13;
            var mx = prev.x + (pt.x - prev.x) * ff +
              (seg < 4 ? jitter * 0.55 : 0);
            var my = py + (y - py) * ff + (seg < 4 ? jitter : 0);
            ctx.lineTo(mx, my);
          }
        });
        ctx.stroke();
      }
    } else if (fx.kind === "blast") {
      if (proj) ctx.translate(0, (PROJ25.k - 1) * (fx.y + 10));
      ctx.globalAlpha = Math.max(0, 0.5 * (1 - prog));
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y + 10, fx.r * (0.35 + prog * 0.75),
        fx.r * 0.45 * (0.35 + prog * 0.75), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = Math.max(0, 1 - prog);
      ctx.strokeStyle = fx.color2; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(fx.x, fx.y + 10, fx.r * (0.3 + prog * 0.85),
        fx.r * 0.45 * (0.3 + prog * 0.85), 0, 0, Math.PI * 2);
      ctx.stroke();
      var swell = (SETTINGS.reducedFx ? 34 : 52) * (1 - prog * 0.45);
      R(fx.x - swell / 2, fx.y - swell, swell, swell, fx.color);
      R(fx.x - swell / 4, fx.y - swell * 0.82, swell / 2, swell / 2, "#fff3dd");
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  });
  var tw = G.tempWeapon;
  if (tw && tw.id === "laser" && tw.beam) {
    var b = tw.beam, def2 = TEMP_WEAPONS.laser;
    ctx.save();
    ctx.lineCap = "round";
    var passes = SETTINGS.reducedFx
      ? [[9, "rgba(255,77,109,.5)"], [4, "#fff3dd"]]
      : [[17, "rgba(255,77,109,.28)"], [9, def2.color], [4, "#fff3dd"]];
    passes.forEach(function (ps) {
      ctx.strokeStyle = ps[1]; ctx.lineWidth = ps[0];
      ctx.beginPath();
      ctx.moveTo(b.x1, groundY(b.y1));
      ctx.lineTo(b.x2, groundY(b.y2));
      ctx.stroke();
    });
    (b.hits || []).forEach(function (h) {
      ctx.strokeStyle = def2.color2; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(h.x, groundY(h.y), 13 + Math.sin(G.time * 24) * 2,
        0, Math.PI * 2); ctx.stroke();
    });
    ctx.fillStyle = "#fff3dd";
    ctx.beginPath(); ctx.arc(b.x2, groundY(b.y2), 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
function drawTempIndicators() {
  if (!G.tempDrops || typeof offscreenPos !== "function") return;
  G.tempDrops.forEach(function (drop) {
    var def = TEMP_WEAPONS[drop.id];
    var pos = offscreenPos(drop.x, drop.y);
    if (pos && typeof drawArrow === "function")
      drawArrow(pos.cx, pos.cy, pos.a, def.color, 1,
        def.icon + " " + def.short, "diamond");
  });
}

/* ===== Estudo 40 Mundos — selo de origem do bioma =====
   A relíquia carrega a identidade de onde caiu: nome/cor do bioma no
   cartão e na build + efeito menor real (uma vez por bioma distinto na
   build, sem empilhar o mesmo selo). Origem é gravada ao pegar e vai
   no save da run (campo aditivo). */
var SEAL_EFFECTS = {
  praca: { name: "Praça e Estrada", color: "#e8a13a", desc: "+5% de moedas",
    mods: { coinMult: 1.05 } },
  mata:  { name: "Mata e Rio", color: "#57c7b8", desc: "regenera +0,15 de vida/s",
    mods: { regen: 0.15 } },
  camp1: { name: null, desc: "+5% de moedas", mods: { coinMult: 1.05 } },
  camp2: { name: null, desc: "+3% de velocidade", mods: { speedMult: 1.03 } },
  camp3: { name: null, desc: "regenera +0,15 de vida/s", mods: { regen: 0.15 } },
  camp4: { name: null, desc: "regenera +0,15 de vida/s", mods: { regen: 0.15 } },
  camp5: { name: null, desc: "+3% de armadura", mods: { armorAdd: 0.03 } },
  camp6: { name: null, desc: "esquiva recarrega 6% mais rápido", mods: { dodgeCdMult: 0.94 } },
  camp7: { name: null, desc: "queimadura +2/s", mods: { burnDps: 2, burnDur: 2.5 } },
  camp8: { name: null, desc: "+3% de velocidade", mods: { speedMult: 1.03 } },
  camp9: { name: null, desc: "+3% de crítico", mods: { crit: 0.03 } },
  camp10:{ name: null, desc: "queimadura +2/s", mods: { burnDps: 2, burnDur: 2.5 } },
  camp11:{ name: null, desc: "esquiva recarrega 6% mais rápido", mods: { dodgeCdMult: 0.94 } },
  camp12:{ name: null, desc: "+5% de moedas", mods: { coinMult: 1.05 } },
  camp13:{ name: null, desc: "+3% de crítico", mods: { crit: 0.03 } },
  camp14:{ name: null, desc: "+3% de armadura", mods: { armorAdd: 0.03 } },
  camp15:{ name: null, desc: "+3% de armadura", mods: { armorAdd: 0.03 } }
};
function currentBiomeKey() {
  if (G && G.campaignMap) return "camp" + G.campaignMap;
  if (G && G.chapter === 2) return "mata";
  return "praca";
}
function biomeSeal(key) {
  var fx = SEAL_EFFECTS[key] || SEAL_EFFECTS.praca;
  var name = fx.name, color = fx.color || "#ffd166";
  if (!name && typeof campaignMap === "function") {
    var m = campaignMap(parseInt(String(key).replace("camp", ""), 10));
    if (m) { name = m.short; color = m.accent; }
  }
  return { key: key, name: name || key, color: color, desc: fx.desc, mods: fx.mods };
}

/* 30 relíquias: 6 por família. mods multiplicativos terminam em Mult;
   os demais somam. flags ligam comportamento nos hooks. */
function mkRelic(id, name, fam, rarity, desc, mods, flags, healNow) {
  return { id: id, name: name, family: fam, rarity: rarity, desc: desc,
           mods: mods || {}, flags: flags || {}, healNow: healNow || 0 };
}
var RELICS = [
  /* Vento — velocidade, esquiva, tornado */
  mkRelic("catavento", "Cata-vento", "vento", "comum", "+9% de velocidade de movimento.", { speedMult: 1.09 }),
  mkRelic("poncho", "Poncho Solto", "vento", "comum", "A esquiva recarrega 28% mais rápido.", { dodgeCdMult: 0.72 }),
  mkRelic("rajada", "Rajada", "vento", "rara", "Ataca 22% mais rápido e empurra 25% mais.", { atkCdMult: 0.78, knockMult: 1.25 }),
  mkRelic("olho_ventania", "Olho da Ventania", "vento", "rara", "O vento (redemoinho/tornado) te empurra e machuca metade.", { windResist: 0.5 }),
  mkRelic("pe_de_vento", "Pé de Vento", "vento", "rara", "+15% de velocidade; abates no vento rendem +2 moedas.", { speedMult: 1.15, tornadoCoin: 2 }),
  mkRelic("chamador", "Chamador de Chuva", "vento", "lendaria", "Cada esquiva solta uma rajada que empurra os bichos perto.", {}, { dodgeGust: 1 }),
  /* Fogo — dano contínuo, explosão, rastro */
  mkRelic("brasa", "Brasa Viva", "fogo", "comum", "Seus golpes ateiam fogo: 7 de dano/s por 2,5s.", { burnDps: 7, burnDur: 2.5 }),
  mkRelic("lamparina", "Lamparina", "fogo", "comum", "Queimadura dura o dobro e machuca +3/s.", { burnDps: 3, burnDur: 2.5 }),
  mkRelic("pimenta", "Pimenta Braba", "fogo", "rara", "+14% de dano em todos os golpes.", { dmgMult: 1.14 }),
  mkRelic("rojao", "Rojão de Festa", "fogo", "rara", "18% de chance de um bicho abatido explodir nos vizinhos.", { explodeChance: 0.18 }),
  mkRelic("chaleira", "Chaleira Fervendo", "fogo", "rara", "Você deixa um rastro de fogo que machuca só os bichos.", {}, { fireTrail: 1 }),
  mkRelic("fogo_de_chao", "Fogo de Chão", "fogo", "lendaria", "Queimadura +10/s e bicho queimando anda 25% mais devagar.", { burnDps: 10 }, { burnSlow: 1 }),
  /* Ferro — vida, armadura, knockback */
  mkRelic("fivela", "Fivela de Prata", "ferro", "comum", "+28 de vida máxima (e cura 28).", { maxHpAdd: 28 }),
  mkRelic("gibao", "Gibão de Couro", "ferro", "comum", "Recebe 14% menos dano.", { armorAdd: 0.14 }),
  mkRelic("espora", "Espora", "ferro", "rara", "Empurrão dos golpes +60%; bicho empurrado na parede leva +14.", { knockMult: 1.6 }, { wallSlam: 1 }),
  mkRelic("ferradura", "Ferradura da Sorte", "ferro", "rara", "Escudo de 30 que se refaz fora de combate.", { shieldMax: 30 }),
  mkRelic("troco", "Troco Guardado", "ferro", "rara", "Devolve 18% do dano a quem te acertou.", { thorns: 0.18 }),
  mkRelic("marreta", "Marreta", "ferro", "lendaria", "O 3º golpe do combo causa +45% de dano.", { thirdMult: 1.45 }),
  /* Poeira — moedas, crítico, sorte */
  mkRelic("lenco", "Lenço da Poeira", "poeira", "comum", "+12% de chance de crítico (dano ×1,7).", { crit: 0.12 }),
  mkRelic("olho_vivo", "Olho Vivo", "poeira", "comum", "+26 de alcance e crítico machuca ×2,1.", { rangeAdd: 26, critMultAdd: 0.4 }),
  mkRelic("bota_gasta", "Bota Gasta", "poeira", "rara", "Moedas e curas voam para você de muito mais longe.", { magnetAdd: 120 }),
  mkRelic("nuvem_po", "Nuvem de Pó", "poeira", "rara", "Esquivar deixa poeira que atrasa os bichos perto.", {}, { dustDodge: 1 }),
  mkRelic("bote", "Bote Certeiro", "poeira", "rara", "O golpe logo depois da esquiva causa +55% de dano.", { afterDodge: 0.55 }),
  mkRelic("moeda_sorte", "Moeda da Sorte", "poeira", "lendaria", "+40% de moedas de tudo que você coleta.", { coinMult: 1.4 }),
  /* Benzimento — cura, escudo, revivência */
  mkRelic("arruda", "Ramo de Arruda", "benzimento", "comum", "Curas do chão curam +60%.", { healMult: 1.6 }),
  mkRelic("figa", "Figa de Guiné", "benzimento", "comum", "Começa cada onda com escudo de 35.", {}, { waveShield: 35 }),
  mkRelic("garrafada", "Garrafada", "benzimento", "rara", "Cura 45 agora e regenera 0,7 de vida/s.", { regen: 0.7 }, {}, 45),
  mkRelic("vira_lata", "Vira-lata Caramelo", "benzimento", "rara", "Um cachorro fiel morde os bichos perto de você.", {}, { ally: 1 }),
  mkRelic("reza_forte", "Reza Forte", "benzimento", "rara", "Regenera 1,1 de vida/s e curas +25%.", { regen: 1.1, healMult: 1.25 }),
  mkRelic("erva_cidreira", "Erva-Cidreira", "benzimento", "lendaria", "Uma vez por partida, em vez de cair você levanta com 40% da vida.", {}, { revive: 1 }),
  /* Estudo 40 Mundos — 3 maldições extremas, raras e opcionais (banir/pular
     continua valendo). Combinam com a família e com o conjunto normalmente.
     São hipóteses de variância para sentir no teste, não balanceamento fino. */
  mkRelic("pacto_redemoinho", "Pacto do Redemoinho", "vento", "maldicao",
    "MALDIÇÃO: dano pela metade, mas você ataca 3× mais rápido. O vento cobra em força o que paga em giro.",
    { dmgMult: 0.5, atkCdMult: 0.34 }),
  mkRelic("marreta_juizo", "Marreta do Juízo", "ferro", "maldicao",
    "MALDIÇÃO: dano ×2,5, mas passo pesado (−38% de velocidade) e golpe lento (+45% de recarga).",
    { dmgMult: 2.5, speedMult: 0.62, atkCdMult: 1.45 }),
  mkRelic("coracao_vidro", "Coração de Vidro", "poeira", "maldicao",
    "MALDIÇÃO: vida máxima pela metade, mas +45% de crítico e crítico machuca ×2,3.",
    { maxHpMult: 0.5, crit: 0.45, critMultAdd: 0.6 })
];
RELICS.forEach(function (r) { if (r.rarity === "maldicao") r.curse = true; });
var RELIC_BY_ID = {};
RELICS.forEach(function (r) { RELIC_BY_ID[r.id] = r; });

/* Fusões: pares específicos. Com as duas na build, a fusão aparece na próxima
   escolha/comerciante, substitui as duas e conta 1 para cada família. */
var FUSIONS = [
  { id: "fus_tempestade", name: "Tempestade de Brasas", pair: ["catavento", "brasa"],
    desc: "Velocidade +18%, queimadura 12/s e a esquiva espalha brasas que ateiam fogo.",
    mods: { speedMult: 1.18, burnDps: 12, burnDur: 3 }, flags: { dodgeGust: 1, gustBurn: 1 } },
  { id: "fus_moinho", name: "Moinho de Lâminas", pair: ["poncho", "marreta"],
    desc: "Esquiva recarrega 40% mais rápido e o 3º golpe causa +70% e empurra o dobro.",
    mods: { dodgeCdMult: 0.6, thirdMult: 1.7, knockMult: 2 }, flags: {} },
  { id: "fus_cortina", name: "Cortina de Fumaça", pair: ["lamparina", "nuvem_po"],
    desc: "Queimadura longa e forte; esquivar cega e atrasa a horda ao redor.",
    mods: { burnDps: 8, burnDur: 5 }, flags: { dustDodge: 1, dustBlind: 1 } },
  { id: "fus_corpo_fechado", name: "Corpo Fechado", pair: ["gibao", "figa"],
    desc: "22% menos dano, escudo de 60 no início de cada onda e escudo que se refaz.",
    mods: { armorAdd: 0.22, shieldMax: 40 }, flags: { waveShield: 60 } },
  { id: "fus_matilha", name: "Matilha Fantasma", pair: ["moeda_sorte", "vira_lata"],
    desc: "Dois vira-latas espectrais lutando com você e +50% de moedas.",
    mods: { coinMult: 1.5 }, flags: { ally: 2 } }
];
var FUSION_BY_ID = {};
FUSIONS.forEach(function (f) { FUSION_BY_ID[f.id] = f; });

function defaultMods() {
  return { dmgMult: 1, speedMult: 1, atkCdMult: 1, dodgeCdMult: 1, coinMult: 1,
    healMult: 1, knockMult: 1, burnMult: 1, thirdMult: 1, maxHpMult: 1,
    maxHpAdd: 0, armorAdd: 0, rangeAdd: 0, crit: 0.05, critMultAdd: 0, magnetAdd: 0,
    burnDps: 0, burnDur: 0, explodeChance: 0, thorns: 0, shieldMax: 0, regen: 0,
    windResist: 0, afterDodge: 0, tornadoCoin: 0 };
}
function mergeMods(mods, add) {
  if (!add) return;
  for (var k in add) {
    if (/Mult$/.test(k)) mods[k] = (mods[k] || 1) * add[k];
    else if (k === "burnDur") mods[k] = Math.max(mods[k] || 0, add[k]);
    else mods[k] = (mods[k] || 0) + add[k];
  }
}
function familyCounts() {
  var c = { vento: 0, fogo: 0, ferro: 0, poeira: 0, benzimento: 0 };
  G.build.relics.forEach(function (id) { c[RELIC_BY_ID[id].family]++; });
  G.build.fusions.forEach(function (id) {
    FUSION_BY_ID[id].pair.forEach(function (rid) { c[RELIC_BY_ID[rid].family]++; });
  });
  return c;
}
/* Recalcula os números derivados do jogador a partir de arma + relíquias +
   conjuntos + fusões + evoluções. Fonte única da verdade da build. */
function recomputeBuild() {
  var p = G.player, B = BALANCE.player, W = WEAPONS[G.build.weapon];
  var C = (typeof charDef === "function") ? charDef(G.build.character)
    : { hp: B.hp, speed: B.speed, dodgeCd: B.dodgeCd, healMult: 1, critAdd: 0,
        nodeShield: 0, blessMult: 1, blessCdMult: 1, dustDodge: 0,
        dodgeIframesAdd: 0, nodeCoinMult: 1 };
  var mods = defaultMods(), flags = {};
  function take(src) {
    mergeMods(mods, src.mods);
    if (src.flags) for (var k in src.flags) flags[k] = Math.max(flags[k] || 0, src.flags[k]);
  }
  G.build.relics.forEach(function (id) { take(RELIC_BY_ID[id]); });
  G.build.fusions.forEach(function (id) { take(FUSION_BY_ID[id]); });
  G.build.evos.forEach(function (id) {
    WEAPON_EVOS.forEach(function (e) { if (e.id === id) take(e); });
  });
  var counts = familyCounts();
  for (var fam in FAMILIES) {
    if (counts[fam] >= 2) take({ mods: FAMILIES[fam].set2Mods, flags: FAMILIES[fam].set2Flags });
    if (counts[fam] >= 4) take({ mods: FAMILIES[fam].set4Mods, flags: FAMILIES[fam].set4Flags });
  }
  /* selo de origem: efeito menor uma vez por bioma distinto na build
     (relíquias fundidas mantêm o selo das duas que viraram fusão) */
  var sealSeen = {};
  var sealIds = G.build.relics.slice();
  G.build.fusions.forEach(function (fid) {
    FUSION_BY_ID[fid].pair.forEach(function (rid) { sealIds.push(rid); });
  });
  sealIds.forEach(function (rid) {
    var key = G.build.origins && G.build.origins[rid];
    if (!key || sealSeen[key]) return;
    sealSeen[key] = 1;
    mergeMods(mods, biomeSeal(key).mods);
  });
  /* pimenta do mato ativa entra nos números derivados (fonte única) */
  if (p.buffT > 0) {
    mods.dmgMult *= CONSUMABLES.pimenta.dmgMult;
    mods.speedMult *= CONSUMABLES.pimenta.speedMult;
    mods.atkCdMult *= CONSUMABLES.pimenta.atkCdMult;
  }
  mods.healMult *= C.healMult;
  mods.dmgMult *= (C.dmgMult || 1);
  mods.crit += C.critAdd;
  if (C.dustDodge) flags.dustDodge = Math.max(flags.dustDodge || 0, 1);
  p.mods = mods; p.flags = flags;
  p.weapon = G.build.weapon; p.ability = G.build.ability;
  p.charShield = C.nodeShield; p.blessMult = C.blessMult;
  p.dodgeIframesAdd = C.dodgeIframesAdd; p.nodeCoinMult = C.nodeCoinMult;
  p.abilityCdMax = ABILITIES[G.build.ability].cd *
    (G.build.ability === "benzimento" ? C.blessCdMult : 1);
  var oldMax = p.maxHp;
  p.maxHp = Math.max(20, Math.round((C.hp + mods.maxHpAdd +
    12 * (G.build.relicUpgrades || 0)) * (mods.maxHpMult || 1)));
  if (p.maxHp > oldMax) p.hp = Math.min(p.maxHp, p.hp + (p.maxHp - oldMax));
  p.hp = Math.min(p.hp, p.maxHp);
  p.dmg = Math.round(W.dmg * mods.dmgMult * (1 + 0.12 * (G.build.weaponUpgrades || 0)) * TWEAK.dmg);
  p.speed = C.speed * W.speedMult * mods.speedMult * (1 + 0.04 * (G.build.relicUpgrades || 0));
  p.atkCdMax = W.cd * mods.atkCdMult;
  p.dodgeCdMax = C.dodgeCd * mods.dodgeCdMult;
  p.atkRange = W.range + mods.rangeAdd;
  p.atkArc = W.arc + (mods.rangeAdd > 0 ? 0.15 : 0);
  p.armor = Math.min(0.65, mods.armorAdd);
  if (flags.ally && !G.ally) G.ally = { x: p.x - 40, y: p.y + 20, walk: 0, biteCd: 0, facing: 0 };
  if (!flags.ally) G.ally = null;
  /* arma temporária ativa: a build recalcula por baixo, o anel de
     recarga continua sendo o da arma de 10s até ela acabar */
  if (G.tempWeapon && TEMP_WEAPONS[G.tempWeapon.id])
    p.atkCdMax = Math.max(TEMP_WEAPONS[G.tempWeapon.id].cd, G.tempWeapon.cd || 0);
  updateHUD();
}
function gainCoins(n, raw) {
  if (!raw && G && G.run && G.run.coinMult) n = n * G.run.coinMult;
  if (!raw) n = n * TWEAK.coins;
  n = Math.max(0, Math.round(n));
  G.coins += n; G.build.coinsEarned += n;
  if (n > 0 && typeof uiPop === "function")
    uiPop(document.getElementById("coinRow"), "coins");
  return n;
}
function spendCoins(n) {
  if (G.coins < n) return false;
  G.coins -= n; G.build.coinsSpent += n;
  return true;
}
function applyRelic(id) {
  var r = RELIC_BY_ID[id];
  if (!r || G.build.relics.indexOf(id) >= 0) return null;
  G.build.relics.push(id);
  if (!G.build.origins) G.build.origins = {};
  if (!G.build.origins[id]) G.build.origins[id] = currentBiomeKey();
  if (r.curse) {
    if (typeof SAVE !== "undefined" && SAVE && SAVE.stats)
      SAVE.stats.cursesTaken = (SAVE.stats.cursesTaken || 0) + 1;
    if (typeof unlockAchievement === "function") unlockAchievement("maldicao1");
  }
  recomputeBuild();
  checkSetAchievement();
  if (r.healNow) G.player.hp = Math.min(G.player.maxHp, G.player.hp + r.healNow);
  return r;
}
function applyFusion(id) {
  var f = FUSION_BY_ID[id];
  if (!f || G.build.fusions.indexOf(id) >= 0) return null;
  f.pair.forEach(function (rid) {
    var i = G.build.relics.indexOf(rid);
    if (i >= 0) G.build.relics.splice(i, 1);
  });
  G.build.fusions.push(id);
  recomputeBuild();
  if (typeof unlockAchievement === "function") unlockAchievement("fusao1");
  checkSetAchievement();
  return f;
}
function checkSetAchievement() {
  if (typeof unlockAchievement !== "function" || !G.run) return;
  var counts = familyCounts();
  for (var fam in counts) if (counts[fam] >= 4) { unlockAchievement("conjunto4"); return; }
}
function applyEvo(id) {
  if (G.build.evos.indexOf(id) >= 0) return null;
  G.build.evos.push(id);
  recomputeBuild();
  return id;
}
function availableFusions() {
  return FUSIONS.filter(function (f) {
    return G.build.fusions.indexOf(f.id) < 0 &&
      f.pair.every(function (rid) { return G.build.relics.indexOf(rid) >= 0; });
  });
}
function relicPool() {
  return RELICS.filter(function (r) {
    return G.build.relics.indexOf(r.id) < 0 && G.build.banned.indexOf(r.id) < 0 &&
      !G.build.fusions.some(function (fid) { return FUSION_BY_ID[fid].pair.indexOf(r.id) >= 0; });
  });
}
/* Sorteio ponderado por raridade; evoluções da arma entram como opção extra. */
function curseEligible() {
  if (typeof exploreActive !== "undefined" && exploreActive) return true;
  if (G.node) return G.node.layer >= 2;
  return G.wave >= 3;
}
function drawRelicOptions(n) {
  var counts = familyCounts();
  var pool = relicPool().filter(function (r) {
    return !r.curse || curseEligible();
  }).map(function (r) {
    /* viés de sinergia (declarado): família já na build e par de fusão
       aparecem mais, para conjunto de 4 e fusão serem alcançáveis numa run */
    var w = RARITIES[r.rarity].weight;
    if (counts[r.family] >= 2) w *= 2.2;
    else if (counts[r.family] >= 1) w *= 1.8;
    var pairMate = FUSIONS.some(function (f) {
      return f.pair.indexOf(r.id) >= 0 && f.pair.some(function (rid) {
        return rid !== r.id && G.build.relics.indexOf(rid) >= 0;
      });
    });
    if (pairMate) w *= 2.5;
    return { kind: "relic", id: r.id, weight: w };
  });
  WEAPON_EVOS.forEach(function (e) {
    if (e.weapon === G.build.weapon && G.build.evos.indexOf(e.id) < 0)
      pool.push({ kind: "evo", id: e.id, weight: 6 });
  });
  var picks = [];
  var fus = availableFusions();
  if (fus.length && n > 0) { picks.push({ kind: "fusion", id: fus[0].id }); }
  while (picks.length < n && pool.length) {
    var total = pool.reduce(function (a, o) { return a + o.weight; }, 0);
    var roll = gameRandom() * total, idx = 0;
    while (idx < pool.length - 1 && roll > pool[idx].weight) { roll -= pool[idx].weight; idx++; }
    picks.push(pool.splice(idx, 1)[0]);
  }
  return picks;
}
function optionInfo(opt) {
  if (opt.kind === "relic") {
    var r = RELIC_BY_ID[opt.id], fam = FAMILIES[r.family];
    var counts = familyCounts(), now = counts[r.family];
    var setTxt = now + 1 >= 4 && now < 4 ? fam.name + " 4/4: " + fam.set4 + "!"
      : now + 1 >= 2 && now < 2 ? fam.name + " 2/4: " + fam.set2 + "!"
      : fam.name + " " + now + "/4 · com 2: " + fam.set2 + " · com 4: " + fam.set4;
    var seal = biomeSeal(currentBiomeKey());
    var meta = [fam.name, RARITIES[r.rarity].name, "⟡ " + seal.name];
    var metaColors = [fam.color, RARITIES[r.rarity].color, seal.color];
    if (r.curse) { meta.unshift("☠ MALDIÇÃO"); metaColors.unshift("#e3a8d8"); }
    return { name: (r.curse ? "☠ " : "") + r.name,
             desc: r.desc + " ⟡ Selo de " + seal.name + ": " + seal.desc + ".",
             icon: fam.icon, color: r.curse ? "#e3a8d8" : fam.color,
             meta: meta, metaColors: metaColors,
             setTxt: setTxt, price: RARITIES[r.rarity].price };
  }
  if (opt.kind === "fusion") {
    var f = FUSION_BY_ID[opt.id];
    var names = f.pair.map(function (rid) { return RELIC_BY_ID[rid].name; }).join(" + ");
    return { name: "FUSÃO: " + f.name, desc: f.desc, icon: "fusion", color: "#ffd166",
             meta: ["Fusão", names], metaColors: ["#ffd166", "#e8d3ae"],
             setTxt: "Substitui as duas relíquias e conta para as duas famílias.", price: 110 };
  }
  var e = null;
  WEAPON_EVOS.forEach(function (x) { if (x.id === opt.id) e = x; });
  return { name: e.name, desc: e.desc, icon: "evo", color: "#57c7b8",
           meta: ["Evolução", WEAPONS[e.weapon].name], metaColors: ["#57c7b8", "#e8d3ae"],
           setTxt: "Melhora sua arma pelo resto da partida.", price: 85 };
}
function takeOption(opt) {
  if (opt.kind === "relic") return applyRelic(opt.id);
  if (opt.kind === "fusion") return applyFusion(opt.id);
  return applyEvo(opt.id);
}
function buildSummaryHTML() {
  var counts = familyCounts(), lines = [];
  if (typeof charDef === "function")
    lines.push("<b>Personagem:</b> " + charDef(G.build.character).name);
  lines.push("<b>Arma:</b> " + WEAPONS[G.build.weapon].name +
    (G.build.evos.length ? " (" + G.build.evos.map(function (id) {
      var n = id; WEAPON_EVOS.forEach(function (e) { if (e.id === id) n = e.name; }); return n;
    }).join(", ") + ")" : "") +
    " · <b>Habilidade:</b> " + ABILITIES[G.build.ability].name);
  var famLines = [];
  for (var fam in FAMILIES) {
    if (!counts[fam]) continue;
    var bonus = counts[fam] >= 4 ? "bônus 2 e 4 ativos" : counts[fam] >= 2 ? "bônus de 2 ativo" : "sem bônus ainda";
    famLines.push("<span style='color:" + FAMILIES[fam].color + "'><b>" + FAMILIES[fam].name +
      " " + counts[fam] + "/4</b></span> (" + bonus + ")");
  }
  lines.push("<b>Relíquias:</b> " + (G.build.relics.length
    ? G.build.relics.map(function (id) {
        var sealKey = G.build.origins && G.build.origins[id];
        var seal = sealKey ? biomeSeal(sealKey) : null;
        return (RELIC_BY_ID[id].curse ? "☠ " : "") + RELIC_BY_ID[id].name +
          (seal ? " <span style='color:" + seal.color + "'>⟡" + seal.name + "</span>" : "");
      }).join(" · ") : "nenhuma ainda"));
  lines.push("<b>Mochila:</b> " + CONSUMABLE_IDS.map(function (id) {
    return CONSUMABLES[id].icon + " " + CONSUMABLES[id].name + " ×" + itemCount(id);
  }).join(" · "));
  if (G.tempWeapon) {
    var twDef = TEMP_WEAPONS[G.tempWeapon.id];
    lines.push("<b>Arma temporária:</b> " + twDef.icon + " " + twDef.name +
      " · " + Math.max(0, G.tempWeapon.t).toFixed(1).replace(".", ",") +
      "s restantes (não salva; depois volta " + WEAPONS[G.build.weapon].name + ")");
  } else if (G.tempDrops && G.tempDrops.length) {
    lines.push("<b>Arma temporária no mapa:</b> " + G.tempDrops.map(function (d) {
      return TEMP_WEAPONS[d.id].icon + " " + TEMP_WEAPONS[d.id].name;
    }).join(" · ") + " — passe por cima para pegar por 10s");
  }
  if (famLines.length) lines.push(famLines.join(" · "));
  if (G.build.fusions.length)
    lines.push("<b>Fusões:</b> " + G.build.fusions.map(function (id) { return FUSION_BY_ID[id].name; }).join(" · "));
  if (G.build.banned.length)
    lines.push("<b>Banidas:</b> " + G.build.banned.map(function (id) { return RELIC_BY_ID[id].name; }).join(" · "));
  lines.push("<b>Moedas:</b> ganhas " + G.build.coinsEarned + " · gastas " + G.build.coinsSpent +
    " · na bolsa " + G.coins + " · <b>Abates no vento:</b> " + G.tornadoKills);
  var poss = FUSIONS.filter(function (f) {
    return G.build.fusions.indexOf(f.id) < 0 &&
      f.pair.some(function (rid) { return G.build.relics.indexOf(rid) >= 0; });
  }).map(function (f) {
    return f.name + " (" + f.pair.map(function (rid) {
      return (G.build.relics.indexOf(rid) >= 0 ? "✓ " : "falta ") + RELIC_BY_ID[rid].name;
    }).join(" + ") + ")";
  });
  if (poss.length) lines.push("<b>Fusões possíveis:</b> " + poss.join(" · "));
  if (G.run) lines.push("<b>Run:</b> capítulo " + G.chapter + " · nós vencidos " + G.run.completed.length +
    " · objetivos opcionais " + G.run.optionalDone + "/" + G.run.optionalTotal +
    (G.build.weaponUpgrades ? " · arma fortalecida ×" + G.build.weaponUpgrades : "") +
    (G.build.relicUpgrades ? " · build fortalecida ×" + G.build.relicUpgrades : "") +
    (G.run.mode === "daily" ? " · <b>Desafio do dia:</b> " + G.run.modifiers.map(function(m){return m.name;}).join(" + ") : ""));
  return lines.join("<br>");
}

