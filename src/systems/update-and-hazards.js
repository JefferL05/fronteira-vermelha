/* ---------------- Atualização ---------------- */
function update(dt) {
  CAM_DT = dt; /* câmera com mola usa o dt real do quadro */
  updateLightning(dt);
  updateGrass(dt);
  updateSmears(dt);
  updateLassoRope(dt);
  /* hit-stop (Fase 1) é por ator: quem bateu e quem apanhou quase param
     por 45–120ms; partículas, efeitos e os outros bichos seguem normais */
  if (G.hitStop > 0) G.hitStop = Math.max(0, G.hitStop - dt);
  // partículas e textos flutuantes animam em quase todos os estados
  for (var i = G.particles.length - 1; i >= 0; i--) {
    var pt = G.particles[i];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 260 * dt; pt.vx *= (1 - 2.4 * dt);
    if (pt.life <= 0) { particlePool.push(pt); G.particles[i] = G.particles[G.particles.length - 1]; G.particles.pop(); }
  }
  for (var f = G.floaters.length - 1; f >= 0; f--) {
    var fl = G.floaters[f];
    fl.life -= dt; fl.y -= 42 * dt; fl.pop = Math.max(0, fl.pop - dt * 5);
    if (fl.life <= 0) { floaterPool.push(fl); G.floaters[f] = G.floaters[G.floaters.length - 1]; G.floaters.pop(); }
  }
  shake = Math.max(0, shake - (26 + shake * 3.2) * dt);
  updateSceneParticles(dt);
  if (G.state !== "paused") updateFx(dt);
  if (G.state !== "playing") {
    if (G.state !== "paused") { /* idle vivo no menu/diálogo */
      updateAnim(G.player, G.build.character, dt);
      if (G.npc.active) updateAnim(G.npc, "npc_cida", dt);
      updateCorpses(dt);
    }
    clampCam(false); return;
  }
  G.time += dt;

  var p = G.player;
  var dtP = dt;
  if (p.hitStopT > 0) { p.hitStopT -= dt; dtP = dt * 0.08; }
  p.atkCd = Math.max(0, p.atkCd - dtP);
  var dodgeWasCd = p.dodgeCd;
  p.dodgeCd = Math.max(0, p.dodgeCd - dtP);
  if (dodgeWasCd > 0 && p.dodgeCd <= 0 && !p.dead) { /* esquiva pronta: pulso no botão */
    ui.btnDodge.classList.remove("ready"); void ui.btnDodge.offsetWidth;
    ui.btnDodge.classList.add("ready");
  }
  p.iframes = Math.max(0, p.iframes - dtP);
  p.flash = Math.max(0, p.flash - dtP);
  if (p.comboTimer > 0) {
    p.comboTimer -= dtP;
    if (p.comboTimer <= 0) { p.comboStep = 0; p.comboShown = 0; }
  }
  p.tornadoCd = Math.max(0, (p.tornadoCd || 0) - dt);
  p.fireCd = Math.max(0, (p.fireCd || 0) - dt);
  var abilityWasCd = p.abilityCd;
  p.abilityCd = Math.max(0, p.abilityCd - dt);
  if (abilityWasCd > 0 && p.abilityCd <= 0 && !p.dead) {
    ui.btnAbility.classList.remove("ready"); void ui.btnAbility.offsetWidth;
    ui.btnAbility.classList.add("ready");
    floater(p.x, p.y - 52, ABILITIES[p.ability].name + " pronta!", "#e3b8d8", 14);
  }
  p.afterDodgeT = Math.max(0, (p.afterDodgeT || 0) - dt);
  G.itemCd = Math.max(0, (G.itemCd || 0) - dt);
  if (p.buffT > 0) {
    p.buffT -= dt;
    if (Math.random() < 0.35)
      burst(p.x + (Math.random() * 24 - 12), p.y - 10, 1,
        ["#e0382a", "#ff8a3d"], 40, 0.35, 3);
    if (p.buffT <= 0) {
      p.buffT = 0; recomputeBuild();
      floater(p.x, p.y - 52, "A pimenta acabou", "#e8d3ae", 13);
    }
  }
  if (p.veilT > 0) {
    p.veilT = Math.max(0, p.veilT - dt);
    if (Math.random() < 0.6)
      burst(p.x + (Math.random() * 36 - 18), p.y + 10, 1,
        ["#e2c491", "#c9a06b"], 55, 0.5, 4);
  }
  p.ropeT = Math.max(0, (p.ropeT || 0) - dt);
  if (!p.dead && p.mods && p.mods.regen > 0 && p.hp > 0)
    p.hp = Math.min(p.maxHp, p.hp + p.mods.regen * dt);
  p.shieldRegenT = Math.max(0, (p.shieldRegenT || 0) - dt);
  if (!p.dead && p.mods && p.mods.shieldMax > 0 && p.shieldRegenT <= 0)
    p.shield = Math.min(p.mods.shieldMax, p.shield + 6 * dt);
  if (!p.dead && p.flags.fireTrail && p.moving) {
    p.fireTrailT -= dt;
    if (p.fireTrailT <= 0) {
      p.fireTrailT = 0.34;
      G.firePatches.push({ x: p.x, y: p.y + 12, r: 26, life: 2.6,
        seed: Math.random() * 9, friendly: true });
      while (G.firePatches.length > HORDE.fireTrailMax) G.firePatches.shift();
    }
  }
  if (typeof updateTempWeapons === "function") updateTempWeapons(dt);
  p.atkBuffer = Math.max(0, p.atkBuffer - dtP);
  p.dodgeBuffer = Math.max(0, p.dodgeBuffer - dtP);
  if (p.dodgeBuffer > 0 && p.dodgeCd <= 0 && p.dodgeT <= 0) tryDodge();
  else if (p.atkBuffer > 0 && p.atkCd <= 0 && p.dodgeT <= 0) tryAttack();
  else if ((attackHeld || keys["j"] || keys[" "] ||
      (typeof PAD !== "undefined" && PAD.attackHeld)) && p.atkCd <= 0) tryAttack();
  rebuildGrid();

  var v = inputVector();
  p.moving = v.len > 0.1 && p.dodgeT <= 0 && !p.dead;
  if (p.dead) {
    // só o empurrão do golpe final
  } else if (p.dodgeT > 0) {
    p.dodgeT -= dtP;
    moveEntity(p, p.dodgeDx * BALANCE.player.dodgeSpeed * dtP, p.dodgeDy * BALANCE.player.dodgeSpeed * dtP);
    if (Math.random() < 0.75) {
      var tp = particlePool.pop() || {};
      tp.x = p.x; tp.y = p.y + 8; tp.vx = 0; tp.vy = -14; tp.life = 0.3; tp.maxLife = 0.3;
      tp.color = "#57c7b8"; tp.size = 5;
      G.particles.push(tp);
    }
    p.ghostT = (p.ghostT || 0) - dtP;
    if (p.ghostT <= 0 && ghosts.length < 10) {
      p.ghostT = 0.035;
      ghosts.push({ x: p.x, y: p.y, facing: p.facing, life: 0.32, max: 0.32 });
    }
  } else if (p.moving) {
    p.facing = Math.atan2(v.y, v.x);
    var sp = p.speed * (p.atkT > 0 ? 0.55 : 1);
    moveEntity(p, v.x * sp * dtP, v.y * sp * dtP);
    p.walk += dtP * 11;
  }
  /* analógico direito: encarar segue a mira mesmo andando para outro lado
     (andar de costas/lado atirando); sem inclinar, nada muda */
  if (!p.dead && p.dodgeT <= 0 && typeof PAD !== "undefined" && PAD.aimActive)
    p.facing = PAD.aimAng;
  if (Math.abs(p.kx) > 4 || Math.abs(p.ky) > 4) {
    moveEntity(p, p.kx * dtP, p.ky * dtP);
    p.kx *= (1 - 9 * dtP); p.ky *= (1 - 9 * dtP);
  }
  if ((Math.abs(p.lungeX) > 6 || Math.abs(p.lungeY) > 6) && p.dodgeT <= 0 && !p.dead) {
    moveEntity(p, p.lungeX * dtP, p.lungeY * dtP);
    var lf = Math.max(0, 1 - 11 * dtP);
    p.lungeX *= lf; p.lungeY *= lf;
  }

  // golpe corpo a corpo em arco (vizinhos pela grade espacial)
  if (p.atkT > 0) {
    p.atkT -= dtP;
    var meleeCoreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
    if (meleeCoreEv && p.hitSet.indexOf(meleeCoreEv.core) < 0) {
      var mdx = meleeCoreEv.core.x - p.x, mdy = meleeCoreEv.core.y - p.y;
      var md = Math.hypot(mdx, mdy);
      if (md < p.curRange + meleeCoreEv.core.r &&
          Math.abs(angleDiff(Math.atan2(mdy, mdx), p.facing)) < p.curArc / 2) {
        p.hitSet.push(meleeCoreEv.core);
        p.swingHits++;
        damageEventCore(meleeCoreEv, p.curDmg, Math.atan2(mdy, mdx), p.atkStep, "player");
      }
    }
    /* sem slice/closure por quadro: damageObstacle marca dead, nunca
       remove do array; pre-check AABB evita hypot/atan2 longe do arco */
    for (var obi2 = 0; obi2 < obstacles.length; obi2++) {
      var o = obstacles[obi2];
      if (o.dead || !o.destructible || p.hitSet.indexOf(o) >= 0) continue;
      var ocx = o.x + o.w / 2, ocy = o.y + o.h / 2;
      var reach = p.curRange + Math.max(o.w, o.h) * 0.45;
      if (Math.abs(ocx - p.x) > reach || Math.abs(ocy - p.y) > reach) continue;
      var od = Math.hypot(ocx - p.x, ocy - p.y);
      if (od < reach &&
          Math.abs(angleDiff(Math.atan2(ocy - p.y, ocx - p.x), p.facing)) < p.curArc / 2) {
        p.hitSet.push(o);
        damageObstacle(o, p.curDmg, p);
      }
    }
    queryGrid(p.x, p.y, p.curRange + 48, function (e) {
      if (e.dead || e.state === "spawn" || p.hitSet.indexOf(e) >= 0) return;
      var dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (d < p.curRange + e.r && Math.abs(angleDiff(Math.atan2(dy, dx), p.facing)) < p.curArc / 2) {
        p.hitSet.push(e);
        p.swingHits++;
        damageEnemy(e, p.curDmg, Math.atan2(dy, dx), p.atkStep);
        if (p.weapon === "laco" && p.atkStep === 2 && !e.dead &&
            (p.flags.lassoAll || p.swingHits === 1)) {
          var pullA = Math.atan2(p.y - e.y, p.x - e.x);
          var mass2 = e.type === "boss" ? 0.08 : e.type === "brute" ? 0.35 : 1;
          e.kx += Math.cos(pullA) * 620 * mass2; e.ky += Math.sin(pullA) * 620 * mass2;
          if (e.type !== "boss") {
            e.state = "recover";
            e.stateT = Math.max(e.stateT, p.flags.lassoHold ? 1.5 : 0.85);
            floater(e.x, e.y - e.r - 36, "Laçado!", "#e8c87a", 15);
          }
          p.ropeX = e.x; p.ropeY = e.y; p.ropeT = 0.3;
          if (e.type !== "boss") p.ropeTarget = e; /* corda Verlet segura */
        }
      }
    });
  }

  // respiro entre ondas: jogador livre para pegar drops
  if (G.intermission) {
    G.intermission.t -= dt;
    if (G.intermission.t <= 0) {
      if (G.node) startNodeWave(G.intermission.next);
      else startWave(G.intermission.next);
    }
  }
  // surgimento de inimigos da onda (teto de 40 simultâneos; resto na fila)
  if (G.queue.length && G.enemies.length < HORDE.maxAlive) {
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      var entry = G.queue.shift();
      if (entry.event && !G.waveEventFired[entry.event]) {
        G.waveEventFired[entry.event] = true;
        fireSpecialEvent(entry.event);
      }
      spawnEnemy(entry.type, entry);
      G.spawnT = entry.interval;
    }
  }
  /* tornado programado da onda: entra quando a horda já está na praça */
  if (!G.node && G.wave >= 1 && G.wave <= 5 && WAVE_DEFS[G.wave - 1].tornado && !G.tornadoFired &&
      G.waveActive && G.queue.length <= Math.max(4, (G.waveTotal || 10) * 0.55) && !G.tornado &&
      !dynamicEventActive()) {
    G.tornadoFired = true;
    startTornado(WAVE_DEFS[G.wave - 1].tornado);
  }
  if (G.blackoutT > 0) G.blackoutT = Math.max(0, G.blackoutT - dt);
  updateTornado(dt);
  updateMiniTornado(dt);
  updateShots(dt);
  updateAlly(dt);
  updatePickups(dt);
  if (typeof updateTempPickups === "function") updateTempPickups();
  updateProjectiles(dt);
  updateFirePatches(dt);
  updateExplosions(dt);
  if (G.node && G.mission && G.mission.active) updateMission(dt);
  updateCampaignEnvironment(dt);
  updateDynamicEvent(dt);
  updateSideMission(dt);

  // inimigos (exploração: acordar/dormir/patrulha antes da IA)
  if (typeof explorePreUpdate === "function") explorePreUpdate(dt);
  if (typeof ecoUpdateEnemies === "function") ecoUpdateEnemies(dt);
  else for (var uei = 0; uei < G.enemies.length; uei++) updateEnemy(G.enemies[uei], dt);
  /* separação pela grade espacial: cada par de vizinhos é resolvido uma vez
     (uid menor manda), sem empilhar bicho em cima de bicho */
  rebuildGrid();
  for (var si2 = 0; si2 < G.enemies.length; si2++) {
    var e1 = G.enemies[si2];
    if (e1.dead) continue;
    var qr = e1.r + 46;
    var qx0 = Math.floor((e1.x - qr) / GRID_CELL), qx1 = Math.floor((e1.x + qr) / GRID_CELL);
    var qy0 = Math.floor((e1.y - qr) / GRID_CELL), qy1 = Math.floor((e1.y + qr) / GRID_CELL);
    for (var qcx = qx0; qcx <= qx1; qcx++) for (var qcy = qy0; qcy <= qy1; qcy++) {
      var qcell = grid[gridKey(qcx, qcy)];
      if (!qcell) continue;
      for (var qi = 0; qi < qcell.length; qi++) {
        var e2 = qcell[qi];
        if (e2.dead || e2.uid <= e1.uid) continue;
        var sx = e2.x - e1.x, sy = e2.y - e1.y, min = e1.r + e2.r + 2;
        var sd2 = sx * sx + sy * sy;
        if (sd2 > 0.0001 && sd2 < min * min) {
          var sd = Math.sqrt(sd2), push = (min - sd) / 2 / sd;
          moveEntity(e1, -sx * push, -sy * push);
          moveEntity(e2, sx * push, sy * push);
        }
      }
    }
    /* ninguém fica dentro do jogador: empurrão suave mantém a leitura */
    if (!p.dead && e1.state !== "strike" && !(e1.type === "boss" && e1.mode === "charge")) {
      var px = e1.x - p.x, py = e1.y - p.y, pd = Math.hypot(px, py), pmin = e1.r + p.r - 3;
      if (pd > 0.01 && pd < pmin) moveEntity(e1, px / pd * (pmin - pd), py / pd * (pmin - pd));
    }
  }
  for (var di = G.enemies.length - 1; di >= 0; di--) {
    if (G.enemies[di].dead) {
      enemyPool.push(G.enemies[di]);
      G.enemies[di] = G.enemies[G.enemies.length - 1];
      G.enemies.pop();
    }
  }

  /* animação procedural por entidade (visual; depois do gameplay) */
  if (p.aimT > 0) { p.aimT -= dt; if (p.aimT <= 0) { p.aimUid = null; p.aimRef = null; } }
  updateAimTrack(dt); /* fricção/adesão do estilingue (rodada 2) */
  updateAnim(p, G.build.character, dt);
  if (G.npc.active) updateAnim(G.npc, "npc_cida", dt);
  if (G.ally) updateAnim(G.ally, "ally_dog", dt);
  for (var ai = 0; ai < G.enemies.length; ai++)
    updateAnim(G.enemies[ai], animKeyForEnemy(G.enemies[ai]), dt);
  updateCorpses(dt);
  clampCam(false);
  if (typeof explorePostUpdate === "function") explorePostUpdate(dt);
  var talkVis = !!(G.npc.active && !G.npc.talked && nearNPC());
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreTalkVis === "function") talkVis = exploreTalkVis();
  if (hudCache.talkVis !== talkVis) {
    hudCache.talkVis = talkVis;
    ui.btnTalk.classList.toggle("hidden", !talkVis);
  }
  updateHUD();

  if (G.node && G.mission && G.mission.active) checkMissionComplete();
  else if (G.waveActive && mainEnemyCount() === 0 &&
      !G.explosions.length && !p.dead) waveCleared();
}

function fireSpecialEvent(name) {
  var ev = SPECIAL_EVENTS[name];
  if (ev) showBanner(ev.title, ev.sub);
  if (name === "apagao") { G.blackoutT = 13; AudioSys.wind(true); }
  if (name === "redemoinho" && !G.tornado) { G.tornadoFired = true; startTornado("tornado"); }
  if (name === "revoada") AudioSys.screech();
  if (name === "estouro") AudioSys.bark();
  if (name === "muralha") AudioSys.grunt();
}

/* ===== Tornados (Fase 2) =====
   Aviso de 3s com trajeto no chão e céu escurecendo; nunca nasce em cima
   do jogador; pega inimigos também; esquiva escapa do puxão. */
function startTornado(kind) {
  if (G.tornado) return null;
  var p = G.player, def = TORNADO_DEF[kind];
  var best = null, bestD = -1;
  for (var i = 0; i < 8; i++) {
    var a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
    var sx = clampWorld(800 + Math.cos(a) * 640, 60), sy = clampWorldY(600 + Math.sin(a) * 460, 60);
    var d = Math.hypot(sx - p.x, sy - p.y);
    if (d > bestD) { bestD = d; best = { x: sx, y: sy, a: a }; }
  }
  /* trajeto atravessa a praça mirando a região do jogador: o aviso de 3s
     é o tempo de sair da frente — ou de atrair a horda para dentro */
  var tx = clampWorld(p.x + (Math.random() * 160 - 80), 60);
  var ty = clampWorldY(p.y + (Math.random() * 140 - 70), 60);
  var ang = Math.atan2(ty - best.y, tx - best.x);
  G.tornado = {
    kind: kind, phase: "warn", t: TORNADO_DEF.warnTime, age: 0,
    x: best.x, y: best.y, sx: best.x, sy: best.y,
    vx: Math.cos(ang) * def.speed, vy: Math.sin(ang) * def.speed,
    radius: def.radius, dur: def.dur, dustT: 0, windT: 0, seed: Math.random() * 10
  };
  showBanner(kind === "tornado" ? "TORNADO!" : "REDEMOINHO!",
    kind === "tornado" ? "Ele puxa tudo — jogue a horda nele e role para escapar"
                       : "Vento forte na praça — ele empurra os bichos também");
  AudioSys.wind(kind === "tornado");
  return G.tornado;
}
function updateTornado(dt) {
  var t = G.tornado;
  if (!t) return;
  var p = G.player, def = TORNADO_DEF[t.kind];
  t.age += dt;
  t.windT -= dt;
  if (t.windT <= 0) { t.windT = 1.6; AudioSys.wind(t.kind === "tornado"); }
  if (t.phase === "warn") {
    t.t -= dt;
    if (t.t <= 0) { t.phase = "active"; t.t = t.dur; addShake(t.kind === "tornado" ? 5 : 2.5); }
    return;
  }
  t.t -= dt;
  /* caminho levemente sinuoso atravessando o mapa */
  var wob = Math.sin(t.age * 0.9 + t.seed) * 0.35;
  var baseAng = Math.atan2(t.vy, t.vx);
  var sp = Math.hypot(t.vx, t.vy);
  t.x += Math.cos(baseAng + wob * dt) * sp * dt;
  t.y += Math.sin(baseAng + wob * dt) * sp * dt;
  t.x = clampWorld(t.x, 40); t.y = clampWorldY(t.y, 40);
  /* poeira com teto próprio: ~26 partículas vivas no máximo */
  t.dustT -= dt;
  if (t.dustT <= 0 && G.particles.length < 300) {
    t.dustT = 0.045;
    var pa = Math.random() * Math.PI * 2, pr = t.radius * (0.35 + Math.random() * 0.75);
    var pt = particlePool.pop() || {};
    pt.x = t.x + Math.cos(pa) * pr; pt.y = t.y + Math.sin(pa) * pr * 0.55;
    pt.vx = -Math.sin(pa) * 190; pt.vy = -60 - Math.random() * 90;
    pt.life = 0.55; pt.maxLife = 0.55;
    pt.color = ["#c9a06b", "#a97e4c", "#e2c491", "#8d7a63"][Math.floor(Math.random() * 4)];
    pt.size = 4 + Math.random() * 5;
    G.particles.push(pt);
  }
  /* jogador: redemoinho empurra; tornado puxa e machuca. Esquiva escapa. */
  if (!p.dead && p.dodgeT <= 0) {
    var pdx = t.x - p.x, pdy = t.y - p.y, pd = Math.hypot(pdx, pdy);
    if (pd < t.radius + 30 && pd > 1) {
      var pf = (1 - pd / (t.radius + 30)) * (1 - (p.mods ? p.mods.windResist : 0));
      if (t.kind === "whirl") {
        moveEntity(p, -pdx / pd * def.push * pf * dt, -pdy / pd * def.push * pf * dt);
      } else {
        var tang = 0.65;
        moveEntity(p, (pdx / pd * def.pull + -pdy / pd * def.pull * tang) * pf * dt,
                      (pdy / pd * def.pull + pdx / pd * def.pull * tang) * pf * dt);
        if (pd < t.radius * 0.72 && p.tornadoCd <= 0) {
          p.tornadoCd = def.tick;
          p.iframes = 0; /* dano do vento tem recarga própria */
          damagePlayer(Math.max(1, Math.round(def.dmg * (1 - (p.mods ? p.mods.windResist : 0)))), Math.atan2(-pdy, -pdx), null);
          p.iframes = Math.max(p.iframes, 0.3);
        }
      }
    }
  }
  /* inimigos: a tática recompensada — atrair a horda para o vento */
  G.enemies.forEach(function (e) {
    if (e.dead || e.state === "spawn") return;
    var dx = t.x - e.x, dy = t.y - e.y, d = Math.hypot(dx, dy);
    if (d > t.radius + 24 || d < 1) return;
    var f = 1 - d / (t.radius + 24);
    var mass = e.type === "boss" ? 0.12 : e.type === "brute" ? 0.45 : e.elite === "armored" ? 0.4 : 1;
    if (t.kind === "whirl") {
      moveEntity(e, -dx / d * def.push * f * mass * dt, -dy / d * def.push * f * mass * dt);
    } else {
      moveEntity(e, (dx / d * def.pull + -dy / d * def.pull * 0.8) * f * mass * dt,
                    (dy / d * def.pull + dx / d * def.pull * 0.8) * f * mass * dt);
      e.tornadoTickT -= dt;
      if (d < t.radius * 0.78 && e.tornadoTickT <= 0) {
        e.tornadoTickT = def.tick;
        /* arremessa bicho leve para fora do centro */
        if (mass >= 1) { e.kx += -dy / d * 330; e.ky += dx / d * 330 - 60; }
        damageEnemy(e, e.type === "boss" ? 4 : def.enemyDmg,
          Math.atan2(-dy, -dx), 0, "tornado");
      }
    }
  });
  if (t.t <= 0) G.tornado = null;
}

function updatePickups(dt) {
  var p = G.player;
  for (var i = G.pickups.length - 1; i >= 0; i--) {
    var pk = G.pickups[i];
    pk.t += dt; pk.life -= dt; pk.age = (pk.age || 0) + dt;
    if (pk.life <= 0) { G.pickups.splice(i, 1); continue; }
    if (p.dead) continue;
    var dx = p.x - pk.x, dy = p.y - pk.y, d = Math.hypot(dx, dy);
    if (pk.kind === "item") {
      if (d < 46 && !p.dead) {
        G.pickups.splice(i, 1);
        if (G.mission) G.mission.collected++;
        AudioSys.objective();
        if (typeof padRumble === "function") padRumble("collect");
        floater(pk.x, pk.y - 34, "Carga " + (G.mission ? G.mission.collected : 0) + "/" +
          (G.mission ? G.mission.need : 0), "#57c7b8", 16);
        burst(pk.x, pk.y - 8, 14, ["#57c7b8", "#ffd166"], 100, 0.5, 4);
        updateHUD();
      }
      continue;
    }
    if (pk.kind === "tech") { /* carga tecnológica da missão secundária */
      if (d < 120 && d > 1) {
        pk.x += dx / d * 170 * dt; pk.y += dy / d * 170 * dt;
      }
      if (d < 38) {
        G.pickups.splice(i, 1);
        var mm = missionManager(), sm = mm.active;
        if (sm && sm.defId === "cargas_tecnologicas" &&
            pk.missionInstanceId === sm.instanceId) {
          sm.flags.charges++;
          sm.progress = sm.flags.charges;
          AudioSys.objective();
          if (typeof padRumble === "function") padRumble("collect");
          floater(pk.x, pk.y - 36, "⚡ Carga tecnológica " +
            sm.flags.charges + "/" + sm.target, "#7dd8ff", 16);
          burst(pk.x, pk.y - 8, 14, ["#7dd8ff", "#ffd166"], 100, 0.5, 4);
          if (sm.flags.charges >= sm.target)
            completeSideMission("3 cargas tecnológicas coletadas");
          else updateMissionPill();
        }
        updateHUD();
      }
      continue;
    }
    var magnetR = 92 + (p.mods ? p.mods.magnetAdd : 0);
    if (d < magnetR && d > 1) { /* ímã suave: pegar drop não pode ser caça ao pixel */
      var pull = (pk.kind === "coin" ? 300 : 170) * dt;
      pk.x += dx / d * pull; pk.y += dy / d * pull;
    }
    if (d < 34) {
      G.pickups.splice(i, 1);
      if (p.anim) { p.anim.pop.impulse(1.6 * animAmp()); animSquashHold(p, 0.10, 0.06); }
      if (pk.kind === "consumable") {
        var cdef = CONSUMABLES[pk.value];
        if (cdef && addItem(pk.value, 1) > 0) {
          AudioSys.pickupHeal();
          if (typeof padRumble === "function") padRumble("collect");
          floater(p.x, p.y - 44, cdef.icon + " " + cdef.name + " ×" +
            itemCount(pk.value) + " na mochila", cdef.color, 15);
          burst(pk.x, pk.y - 8, 10, [cdef.color, "#fff3dd"], 90, 0.45, 3);
        } else {
          var conv = gainCoins(12);
          AudioSys.coin();
          floater(p.x, p.y - 44, "Mochila cheia — virou +" + conv + " moedas",
            "#ffd166", 14);
        }
      } else if (pk.kind === "coin") {
        var gained = gainCoins(pk.value * (p.mods ? p.mods.coinMult : 1));
        AudioSys.coin();
        floater(p.x, p.y - 40, "+" + gained + " moeda" + (gained > 1 ? "s" : ""), "#ffd166", 14);
        burst(pk.x, pk.y - 8, 6, ["#ffd166", "#e8a13a"], 80, 0.4, 3);
      } else {
        var healed = Math.min(pk.value * (p.mods ? p.mods.healMult : 1) *
          (G.run && G.run.healMult ? G.run.healMult : 1), p.maxHp - p.hp);
        p.hp += healed;
        AudioSys.pickupHeal();
        if (typeof padRumble === "function") padRumble("collect");
        floater(p.x, p.y - 40, "+" + Math.round(healed) + " de vida", "#7dd87d", 16);
        fxHealWave();
      }
      updateHUD();
    }
  }
}

function updateProjectiles(dt) {
  var p = G.player;
  for (var i = G.projectiles.length - 1; i >= 0; i--) {
    var pr = G.projectiles[i];
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    var dead = pr.life <= 0;
    if (!dead && collides(pr.x, pr.y, 4, true)) {
      var prOb = obstacleAt(pr.x, pr.y, 6);
      if (prOb && prOb.destructible) damageObstacle(prOb, pr.dmg, pr.source);
      dead = true;
    }
    if (!dead && pr.targetKind === "defense" && G.defense && G.defense.hp > 0 &&
        Math.hypot(G.defense.x - pr.x, G.defense.y - pr.y) < G.defense.r + 7) {
      damageDefense(pr.dmg, pr.source);
      dead = true;
    }
    if (!dead && !p.dead && Math.hypot(p.x - pr.x, p.y - pr.y) < p.r + 7) {
      damagePlayer(pr.dmg, Math.atan2(pr.vy, pr.vx), pr.source);
      dead = true;
    }
    if (dead) {
      burst(pr.x, pr.y, 5, pr.kind === "plasma"
        ? ["#7dffcb", "#b388ff", "#fff3dd"] : ["#c9a06b", "#8d7a63"], 70, 0.3, 3);
      G.projectiles.splice(i, 1);
    }
  }
}

/* Rastro de fogo: machuca quem pisa — jogador E inimigos (menos o próprio
   fogo-corredor). Atrair bicho para o rastro é tática, igual ao tornado. */
function updateFirePatches(dt) {
  var p = G.player, i, fp;
  for (i = G.firePatches.length - 1; i >= 0; i--) {
    fp = G.firePatches[i];
    fp.life -= dt;
    if (fp.life <= 0) G.firePatches.splice(i, 1);
  }
  if (!G.firePatches.length) return;
  function inFire(x, y) {
    for (var j = 0; j < G.firePatches.length; j++) {
      var f = G.firePatches[j];
      if (Math.hypot(x - f.x, y - f.y) < f.r) return true;
    }
    return false;
  }
  function inHostileFire(x, y) {
    for (var j = 0; j < G.firePatches.length; j++) {
      var f = G.firePatches[j];
      if (!f.friendly && Math.hypot(x - f.x, y - f.y) < f.r) return true;
    }
    return false;
  }
  if (!p.dead && p.fireCd <= 0 && inHostileFire(p.x, p.y)) {
    p.fireCd = 0.75;
    var savedIframes = p.iframes;
    p.iframes = 0;
    damagePlayer(HORDE.fireTickDmg, Math.atan2(p.y - 600, p.x - 800), null);
    p.iframes = Math.max(p.iframes, Math.min(savedIframes, 0.25));
  }
  G.enemies.forEach(function (e) {
    if (e.dead || e.type === "fire" || e.type === "boss" || e.state === "spawn") return;
    e.fireTickT -= dt;
    if (e.fireTickT <= 0 && inFire(e.x, e.y)) {
      e.fireTickT = 0.75;
      damageEnemy(e, HORDE.fireTickEnemyDmg, e.facing, 0, "fire");
    }
  });
}

/* Navegação simples: testa direções ao redor da desejada e escolhe a livre
   que mais aproxima do jogador, para contornar caixas, muros e barracas. */
function steerMove(e, ang, speed, dt) {
  /* 2.5D: A* em grade 40px com altura quando a linha está bloqueada;
     sem caminho ou orçamento estourado, cai no steering abaixo. */
  if (proj25On() && typeof path25Steer === "function" &&
      path25Steer(e, ang, speed, dt)) return;
  var step = speed * dt, p = G.player;
  // anti-travamento: se em 0,8s quase não saiu do lugar longe do jogador,
  // desvia de lado por um tempo para sair de trás de barracas e muros
  if (e.anchorT === undefined) { e.anchorX = e.x; e.anchorY = e.y; e.anchorT = 0; e.detourT = 0; e.detourDir = 1; }
  e.anchorT += dt;
  if (e.detourT > 0) {
    e.detourT -= dt;
    ang += e.detourDir * 1.45;
  } else if (e.anchorT > 0.8) {
    var net = Math.hypot(e.x - e.anchorX, e.y - e.anchorY);
    if (net < 20 && Math.hypot(p.x - e.x, p.y - e.y) > 95) {
      var s1 = Math.hypot(p.x - (e.x + Math.cos(ang + 1.45) * 130), p.y - (e.y + Math.sin(ang + 1.45) * 130));
      var s2 = Math.hypot(p.x - (e.x + Math.cos(ang - 1.45) * 130), p.y - (e.y + Math.sin(ang - 1.45) * 130));
      e.detourDir = s1 < s2 ? 1 : -1;
      e.detourT = 0.9;
    }
    e.anchorX = e.x; e.anchorY = e.y; e.anchorT = 0;
  }
  /* obstáculo logo à frente (ex.: poço entre o Touro e o jogador): desvia
     de lado sempre para o mesmo lado até o caminho abrir, em vez de oscilar
     encostado no obstáculo — o anti-travamento acima sozinho não bastava
     para corpos grandes (r=40) */
  var bullLike = e.type === "mut_bull" || e.type === "boss_touro_alfa";
  var steerCollides = bullLike ? collidesExceptDestructible : collides;
  if (steerCollides(e.x + Math.cos(ang) * (e.r + 26), e.y + Math.sin(ang) * (e.r + 26), e.r)) {
    ang += (e.detourDir || 1) * 1.15;
  }
  var offs = [0, 0.55, -0.55, 1.1, -1.1, 1.7, -1.7, 2.4, -2.4];
  var best = null, bestScore = Infinity;
  for (var i = 0; i < offs.length; i++) {
    var a = ang + offs[i];
    var px = e.x + Math.cos(a) * (step + 14), py = e.y + Math.sin(a) * (step + 14);
    if (steerCollides(px, py, e.r)) continue;
    var nx = e.x + Math.cos(a) * step, ny = e.y + Math.sin(a) * step;
    var score = Math.hypot(p.x - nx, p.y - ny) + Math.abs(offs[i]) * 30;
    if (score < bestScore) { bestScore = score; best = { dx: Math.cos(a) * step, dy: Math.sin(a) * step }; }
  }
  if (best) moveEntity(e, best.dx, best.dy);
  else moveEntity(e, Math.cos(ang) * step, Math.sin(ang) * step);
}

function esp(e) {
  var v = e.speed * (e.buffT > 0 ? 1.25 : 1);
  if (e.slowT > 0) v *= 0.55;
  if ((e.burnT || 0) > 0 && G.player.flags.burnSlow) v *= 0.75;
  return v;
}
