function updateEnemy(e, dt) {
  if (e.hitStopT > 0) { e.hitStopT -= dt; dt *= 0.08; } /* só este ator congela */
  var p = G.player;
  e.flash = Math.max(0, e.flash - dt);
  e.atkCd = Math.max(0, e.atkCd - dt);
  e.slowT = Math.max(0, (e.slowT || 0) - dt);
  if ((e.burnT || 0) > 0 && !e.dead) {
    e.burnT -= dt; e.burnTickT -= dt;
    if (Math.random() < 0.35)
      burst(e.x, e.y - e.r, 1, ["#ff8a3d", "#ffd166"], 45, 0.4, 4);
    if (e.burnTickT <= 0) {
      e.burnTickT = 0.5;
      damageEnemy(e, Math.max(1, Math.round((e.burnDps || 0) * 0.5)), e.facing, 0, "burn");
      if (e.dead) return;
    }
  }
  if (Math.abs(e.kx) > 4 || Math.abs(e.ky) > 4) {
    var kbSpeed = Math.hypot(e.kx, e.ky);
    e.hitWall = false;
    moveEntity(e, e.kx * dt, e.ky * dt);
    if (e.hitWall && kbSpeed > 300 && G.player.flags.wallSlam && !e.dead && e.type !== "boss") {
      e.kx = 0; e.ky = 0;
      floater(e.x, e.y - e.r - 34, "Na parede! +14", "#b9c4cc", 14);
      damageEnemy(e, 14, e.facing, 0, "wall");
      if (e.dead) return;
    }
    e.kx *= (1 - 8 * dt); e.ky *= (1 - 8 * dt);
  }
  if (e.state === "spawn") { e.stateT -= dt; if (e.stateT <= 0) e.state = "chase"; return; }
  /* som do preparo: tensão subindo no frame em que o golpe é armado */
  if (e.state === "windup") {
    if (!e._windupCue) { e._windupCue = true; AudioSys.windupCue(e); }
  } else e._windupCue = false;
  if ((e.tempStunT || 0) > 0 && e.type !== "boss") {
    /* atordoamento do Choque do Cercado: vale p/ todo arquétipo */
    e.tempStunT -= dt;
    e.state = "recover"; e.stateT = Math.max(e.stateT || 0, e.tempStunT);
    return;
  }
  e.buffT = Math.max(0, (e.buffT || 0) - dt);
  if (e.type !== "carcara" && !(e.def && e.def.arch === "flyer") &&
      !e.burrowed && collides(e.x, e.y, e.r)) {
    /* preso em obstáculo: empurra p/ o centro da arena (na exploração,
       p/ perto do jogador — nunca p/ o canto noroeste do mundo) */
    var inExplore = typeof exploreActive !== "undefined" && exploreActive;
    var cx2 = (inExplore ? G.player.x : 800) - e.x;
    var cy2 = (inExplore ? G.player.y : 600) - e.y;
    var cl = Math.hypot(cx2, cy2) || 1;
    e.x += cx2 / cl * 130 * dt; e.y += cy2 / cl * 130 * dt;
  }
  if (e.elite === "leader") { /* aura: vizinhos +25% velocidade e dano */
    e.auraT -= dt;
    if (e.auraT <= 0) {
      e.auraT = 0.4;
      G.enemies.forEach(function (o) {
        if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 165) o.buffT = 0.55;
      });
    }
  }
  if (p.dead) return;
  var tgt = enemyTarget(e);
  var dx = tgt.x - e.x, dy = tgt.y - e.y, dist = Math.hypot(dx, dy);
  var ang = Math.atan2(dy, dx);

  if (typeof ecoPreUpdate === "function" && ecoPreUpdate(e, dt, dist, ang)) return;
  if (e.type === "boss") { updateBoss(e, dt, dist, ang); return; }
  if (e.def && e.def.arch) {
    if (e.isHuntTarget && G.mission && G.mission.kind === "hunt" &&
        Math.hypot(p.x - e.x, p.y - e.y) < 250 && e.state !== "windup") {
      var pang2 = Math.atan2(p.y - e.y, p.x - e.x);
      e.facing = pang2 + Math.PI;
      steerMove(e, pang2 + Math.PI + Math.sin(G.time * 2.2 + e.phase) * 0.5,
        esp(e) * 1.08, dt);
      e.walk += dt * 13;
      e.summonCd -= dt;
      if (e.summonCd <= 0) {
        e.summonCd = 7;
        G.mission.calls++;
        G.queue = G.queue.concat(queueForBudget(5, G.chapter, 0.03));
        floater(e.x, e.y - e.r - 44, "O alvo chamou reforços!", "#ff9a3d", 15);
      }
      return;
    }
    if (e.state === "recover") {
      e.stateT -= dt;
      if (e.stateT <= 0) e.state = "chase";
      return;
    }
    updateArchEnemy(e, dt, dist, ang);
    return;
  }
  if (e.isHuntTarget && updateHuntTarget(e, dt, dist, ang)) return;

  /* recuperação: depois do bote/pancada (ou de ser interrompido) o bicho
     fica exposto — é a janela para o jogador punir */
  if (e.state === "recover") {
    e.stateT -= dt;
    if (e.stateT <= 0) e.state = "chase";
    return;
  }

  if (e.type === "dog") {
    if (e.state === "windup") {
      /* preparo do bote: acompanha o jogador só no começo, depois trava a
         direção — sair da linha (ou rolar) escapa de verdade */
      if (e.stateT > e.windupMax * 0.45) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (Math.random() < 0.6) burst(e.x - Math.cos(e.lockAng) * 16, e.y + 12, 1, ["#c9a06b"], 55, 0.35, 3);
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.17; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
        e.facing = e.lockAng;
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      moveEntity(e, e.strikeDx * 385 * dt, e.strikeDy * 385 * dt);
      e.walk += dt * 20;
      if (!e.strikeHit && dist < e.r + tgt.r + 9) {
        e.strikeHit = true;
        hitTarget(e, e.dmg, e.lockAng);
      }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.42; e.atkCd = e.cdMax; }
      return;
    }
    e.facing = ang;
    if (dist < e.atkRange + p.r + 26 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
      AudioSys.bark();
      return;
    }
    if (dist > e.r + tgt.r - 2) {
      /* cerca o jogador em arco antes de atacar, em vez de vir em fila:
         kitear em linha reta deixa de resolver a onda sozinho */
      e.orbitT -= dt;
      if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2.2 + Math.random() * 2.2; }
      if (dist > 92 && dist < 245 && e.atkCd > 0.3) {
        steerMove(e, ang + e.orbitDir * 0.92, esp(e) * 0.86, dt);
      } else {
        var wob = Math.sin(G.time * 2.6 + e.walk * 3) * 0.14;
        steerMove(e, ang + wob, esp(e), dt);
      }
      e.walk += dt * 14;
    }
    return;
  }

  if (e.type === "wasp") { /* enxame em zigue-zague, ferroada curta */
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.14; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
        AudioSys.sting();
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      moveEntity(e, e.strikeDx * 430 * dt, e.strikeDy * 430 * dt);
      if (!e.strikeHit && dist < e.r + tgt.r + 8) { e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng); }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.35; e.atkCd = e.cdMax; }
      return;
    }
    e.facing = ang;
    if (dist < e.atkRange + p.r + 22 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    var zig = Math.sin(G.time * 7 + e.phase * 3) * 0.85;
    steerMove(e, ang + (dist > 70 ? zig * 0.55 : zig), esp(e), dt);
    e.walk += dt * 22;
    return;
  }

  if (e.type === "boar") { /* queixada: cisca o chão e investe em bando */
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.35) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (Math.random() < 0.7) burst(e.x - Math.cos(e.lockAng) * 18, e.y + 13, 1, ["#c9a06b"], 60, 0.35, 3);
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.48; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
        AudioSys.squeal();
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      e.hitWall = false;
      moveEntity(e, e.strikeDx * 445 * dt, e.strikeDy * 445 * dt);
      e.walk += dt * 20;
      if (!e.strikeHit && dist < e.r + tgt.r + 8) { e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng); }
      if (e.hitWall || e.stateT <= 0) {
        e.state = "recover"; e.stateT = e.hitWall ? 0.9 : 0.55; e.atkCd = e.cdMax;
        if (e.hitWall) { addShake(3); burst(e.x, e.y, 10, ["#e2c491", "#a97e4c"], 110, 0.5, 4); }
      }
      return;
    }
    e.facing = ang;
    if (dist > 130 && dist < 330 && e.atkCd <= 0 && !lineBlocked(e.x, e.y, tgt.x, tgt.y, 10)) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    if (dist < e.r + tgt.r + 14 && e.atkCd <= 0) { /* mordida de perto */
      e.state = "windup"; e.stateT = 0.32; e.lockAng = ang; return;
    }
    if (dist > e.r + tgt.r - 2) { steerMove(e, ang, esp(e), dt); e.walk += dt * 13; }
    return;
  }

  if (e.type === "slinger") { /* mantém distância e atira pedra telegrafada */
    e.facing = ang;
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.3) e.lockAng = ang;
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "recover"; e.stateT = 0.4; e.atkCd = e.cdMax;
        AudioSys.sling();
        G.projectiles.push({
          x: e.x + Math.cos(e.lockAng) * 20, y: e.y - 14 + Math.sin(e.lockAng) * 20,
          vx: Math.cos(e.lockAng) * 345, vy: Math.sin(e.lockAng) * 345,
          dmg: e.dmg, life: 1.6, source: e, targetKind: e.targetKind
        });
      }
      return;
    }
    if (dist < 235) steerMove(e, ang + Math.PI, esp(e), dt);       /* foge se colar */
    else if (dist > 355) steerMove(e, ang, esp(e), dt);            /* aproxima se longe */
    else steerMove(e, ang + e.orbitDir * Math.PI / 2, esp(e) * 0.55, dt); /* circula */
    e.walk += dt * 11;
    e.orbitT -= dt;
    if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2 + Math.random() * 2; }
    if (dist < 400 && dist > 120 && e.atkCd <= 0 && !lineBlocked(e.x, e.y, tgt.x, tgt.y, 5)) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    }
    return;
  }

  if (e.type === "carcara") { /* voa em círculo e dá rasante telegrafado */
    if (e.state === "windup") {
      e.stateT -= dt;
      e.alt = Math.max(26, e.alt - dt * 40);
      if (e.stateT > e.windupMax * 0.35) { /* mira acompanha só no começo */
        e.diveX = tgt.x; e.diveY = tgt.y;
        e.lockAng = Math.atan2(p.y - e.y, p.x - e.x); e.facing = e.lockAng;
      }
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.62; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
        AudioSys.screech();
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      e.alt = Math.max(6, e.alt - dt * 90);
      /* voa por cima de obstáculos: só respeita a cerca */
      e.x = clampWorld(e.x + e.strikeDx * 540 * dt, e.r);
      e.y = clampWorldY(e.y + e.strikeDy * 540 * dt, e.r);
      e.walk += dt * 16;
      if (!e.strikeHit && dist < e.r + tgt.r + 12) { e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng); }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.7; e.atkCd = e.cdMax; }
      return;
    }
    e.alt = Math.min(48, e.alt + dt * 55);
    e.facing = ang;
    var orbitA = ang + e.orbitDir * 1.15;
    var want = dist > 250 ? ang : dist < 165 ? ang + Math.PI * 0.8 : orbitA;
    e.x = clampWorld(e.x + Math.cos(want) * esp(e) * dt, e.r);
    e.y = clampWorldY(e.y + Math.sin(want) * esp(e) * dt, e.r);
    e.walk += dt * 9;
    e.orbitT -= dt;
    if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2.4 + Math.random() * 2; }
    if (dist > 120 && dist < 340 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.diveX = tgt.x; e.diveY = tgt.y;
      e.lockAng = ang;
    }
    return;
  }

  if (e.type === "fire") { /* corre deixando rastro de fogo */
    e.fireTrailT -= dt;
    if (e.fireTrailT <= 0 && e.state !== "spawn") {
      e.fireTrailT = 0.3;
      G.firePatches.push({ x: e.x, y: e.y + 10, r: 27, life: HORDE.fireTrailLife, seed: Math.random() * 9 });
      while (G.firePatches.length > HORDE.fireTrailMax) G.firePatches.shift();
    }
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.16; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      moveEntity(e, e.strikeDx * 400 * dt, e.strikeDy * 400 * dt);
      if (!e.strikeHit && dist < e.r + tgt.r + 9) { e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng); }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.45; e.atkCd = e.cdMax; }
      return;
    }
    e.facing = ang;
    if (dist < e.atkRange + p.r + 24 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    var fwob = Math.sin(G.time * 3.4 + e.phase) * 0.3;
    steerMove(e, ang + fwob, esp(e), dt);
    e.walk += dt * 15;
    return;
  }

  if (e.type === "horn") { /* chama reforços: alvo prioritário */
    e.facing = ang;
    if (e.state === "windup") { /* soprando o berrante */
      e.stateT -= dt;
      if (Math.random() < 0.5) burst(e.x, e.y - 34, 1, ["#ffd166"], 45, 0.5, 3);
      if (e.stateT <= 0) {
        e.state = "recover"; e.stateT = 0.6; e.atkCd = e.cdMax; e.summonsLeft--;
        var summoned = 0;
        for (var si = 0; si < 2; si++) {
          if (G.enemies.length >= HORDE.maxAlive) { /* excedente espera na fila */
            G.queue.unshift({ type: "dog", elite: null, formation: "edge", interval: 0.5, event: null, pack: 99 });
          } else {
            var sa = Math.random() * Math.PI * 2;
            spawnEnemy(si === 0 ? "dog" : "wasp", {
              x: clampWorld(e.x + Math.cos(sa) * 85, 20),
              y: clampWorldY(e.y + Math.sin(sa) * 85, 20)
            });
            summoned++;
          }
        }
        floater(e.x, e.y - 52, "Reforços!", "#ffd166", 16);
      }
      return;
    }
    if (dist < 250) steerMove(e, ang + Math.PI, esp(e), dt);
    else if (dist > 380) steerMove(e, ang, esp(e), dt);
    else steerMove(e, ang + e.orbitDir * Math.PI / 2, esp(e) * 0.5, dt);
    e.walk += dt * 10;
    e.summonCd -= dt;
    if (e.summonCd <= 0 && e.summonsLeft > 0 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.summonCd = e.cdMax;
      AudioSys.horn();
      floater(e.x, e.y - 52, "Ele vai chamar reforços!", "#ff9a3d", 15);
    }
    return;
  }


  /* ===== Expansão Fase 2 — IA dos invasores e do portal =====
     Invasor longe do jogador ocupa o ponto de domínio da cápsula; perto,
     cada classe luta do seu jeito, sempre com preparo telegrafado. */
  if (e.dynamicEventRole === "invader" && dist > 460 &&
      e.holdX !== undefined && e.state !== "windup" && e.state !== "strike") {
    var hdx = e.holdX - e.x, hdy = e.holdY - e.y, hd = Math.hypot(hdx, hdy);
    e.facing = ang;
    if (hd > 26) { steerMove(e, Math.atan2(hdy, hdx), esp(e) * 0.8, dt); e.walk += dt * 11; }
    else e.walk += dt * 3; /* de guarda no ponto, olhando o jogador */
    return;
  }
  if (e.type === "alien_scout") { /* batedor: zigue-zague e bote curto */
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.16; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      moveEntity(e, e.strikeDx * 460 * dt, e.strikeDy * 460 * dt);
      e.walk += dt * 22;
      if (!e.strikeHit && dist < e.r + tgt.r + 9) { e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng); }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.34; e.atkCd = e.cdMax; }
      return;
    }
    e.facing = ang;
    if (dist < e.atkRange + p.r + 24 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    var szig = Math.sin(G.time * 6.4 + e.phase * 3) * 0.7;
    steerMove(e, ang + (dist > 120 ? szig * 0.5 : szig), esp(e), dt);
    e.walk += dt * 19;
    return;
  }
  if (e.type === "alien_warrior") { /* guerreiro: avanço e corte em arco curto */
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.2; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
        AudioSys.swing(1);
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      moveEntity(e, e.strikeDx * 330 * dt, e.strikeDy * 330 * dt);
      e.walk += dt * 17;
      if (!e.strikeHit && dist < e.r + tgt.r + 16) { e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng); }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.42; e.atkCd = e.cdMax; }
      return;
    }
    e.facing = ang;
    if (dist < e.atkRange + p.r + 30 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    if (dist > e.r + tgt.r - 2) {
      var worb = dist > 110 && dist < 240 && e.atkCd > 0.3
        ? ang + e.orbitDir * 0.8 : ang;
      steerMove(e, worb, esp(e), dt);
      e.walk += dt * 14;
    }
    return;
  }
  if (e.type === "alien_soldier" || e.type === "alien_plasma") {
    /* atiradores: mantêm distância e disparam plasma telegrafado */
    e.facing = ang;
    var keepNear = e.type === "alien_plasma" ? 250 : 215;
    var keepFar = e.type === "alien_plasma" ? 375 : 335;
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.3) e.lockAng = ang;
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "recover"; e.stateT = 0.42; e.atkCd = e.cdMax;
        AudioSys.plasma();
        var pspd = e.type === "alien_plasma" ? 430 : 390;
        G.projectiles.push({
          x: e.x + Math.cos(e.lockAng) * 22, y: e.y - 16 + Math.sin(e.lockAng) * 22,
          vx: Math.cos(e.lockAng) * pspd, vy: Math.sin(e.lockAng) * pspd,
          dmg: e.dmg, life: 1.5, source: e, targetKind: "player", kind: "plasma"
        });
      }
      return;
    }
    if (dist < keepNear) steerMove(e, ang + Math.PI, esp(e), dt);
    else if (dist > keepFar) steerMove(e, ang, esp(e), dt);
    else steerMove(e, ang + e.orbitDir * Math.PI / 2, esp(e) * 0.55, dt);
    e.walk += dt * 11;
    e.orbitT -= dt;
    if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2 + Math.random() * 2; }
    if (dist < e.atkRange + 60 && dist > 110 && e.atkCd <= 0 &&
        !lineBlocked(e.x, e.y, tgt.x, tgt.y, 5)) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    }
    return;
  }
  if (e.type === "combat_robot" || e.type === "alien_tank") {
    /* pesados: pancada em área com preparo longo e recuperação longa */
    var slamR = e.type === "alien_tank" ? 98 : 80;
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (Math.random() < 0.4)
        burst(e.x, e.y - e.r - 8, 1, ["#7dd8ff", "#ffd166"], 60, 0.35, 3);
      if (e.stateT <= 0) {
        e.state = "recover"; e.stateT = e.type === "alien_tank" ? 0.75 : 0.6;
        e.atkCd = e.cdMax;
        AudioSys.slam();
        addShake(dist < 220 ? 5 : 2);
        burst(e.x + Math.cos(e.lockAng) * 34, e.y + 20, 15,
          ["#7dd8ff", "#c9a06b", "#e2c491"], 150, 0.55, 5);
        if (dist < slamR + p.r * 0.4)
          hitTarget(e, e.dmg, Math.atan2(tgt.y - e.y, tgt.x - e.x));
      }
      return;
    }
    e.facing = ang;
    if (dist < slamR - 8 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
      AudioSys.grunt();
      return;
    }
    if (dist > e.r + tgt.r - 2) { steerMove(e, ang, esp(e), dt); e.walk += dt * 8; }
    return;
  }
  if (e.type === "alien_commander") {
    /* miniboss do evento: fases simples por vida, sem virar chefe de capítulo */
    var frac = e.hp / e.maxHp;
    var phase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
    if (phase !== e.cmdPhase) {
      e.cmdPhase = phase;
      e.speed = ENEMIES.alien_commander.speed * (phase === 3 ? 1.3 : phase === 2 ? 1.14 : 1);
      floater(e.x, e.y - 84, phase === 3 ? "◍ O COMANDANTE ENFURECEU!"
        : "◍ O comandante mudou de tática!", "#7dffcb", 16);
      AudioSys.commander();
      burst(e.x, e.y - 20, SETTINGS.reducedFx ? 10 : 24,
        ["#7dffcb", "#b388ff", "#fff3dd"], 170, 0.6, 5);
    }
    e.plasmaCd = Math.max(0, (e.plasmaCd || 0) - dt);
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.35) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        if (e.atkKind === "plasma") {
          e.state = "recover"; e.stateT = 0.55; e.atkCd = e.cdMax;
          e.plasmaCd = phase === 3 ? 2.6 : phase === 2 ? 3.4 : 4.2;
          AudioSys.plasma();
          var shots = phase === 1 ? 3 : 5;
          for (var psi = 0; psi < shots; psi++) {
            var pa = e.lockAng + (psi - (shots - 1) / 2) * 0.17;
            G.projectiles.push({
              x: e.x + Math.cos(pa) * 26, y: e.y - 20 + Math.sin(pa) * 26,
              vx: Math.cos(pa) * 410, vy: Math.sin(pa) * 410,
              dmg: 11, life: 1.5, source: e, targetKind: "player", kind: "plasma"
            });
          }
        } else {
          e.state = "strike"; e.stateT = 0.22; e.strikeHit = false;
          e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
          AudioSys.swing(2);
        }
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      moveEntity(e, e.strikeDx * 380 * dt, e.strikeDy * 380 * dt);
      e.walk += dt * 16;
      if (!e.strikeHit && dist < e.r + tgt.r + 18) { e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng); }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.5; e.atkCd = e.cdMax; }
      return;
    }
    e.facing = ang;
    if (dist > 190 && dist < 430 && e.plasmaCd <= 0 && e.atkCd <= 0 &&
        !lineBlocked(e.x, e.y, tgt.x, tgt.y, 6)) {
      e.state = "windup"; e.stateT = 0.7; e.windupMax = 0.7;
      e.atkKind = "plasma"; e.lockAng = ang;
      floater(e.x, e.y - 84, "◍ Rajada de plasma!", "#7dffcb", 14);
      return;
    }
    if (dist < e.atkRange + p.r + 34 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = ENEMIES.alien_commander.windup;
      e.windupMax = ENEMIES.alien_commander.windup;
      e.atkKind = "slash"; e.lockAng = ang;
      return;
    }
    if (dist > e.r + tgt.r - 2) {
      var corb = dist > 150 && dist < 300 && e.atkCd > 0.4
        ? ang + e.orbitDir * 0.75 : ang;
      steerMove(e, corb, esp(e), dt);
      e.walk += dt * 12;
    }
    return;
  }


  /* ===== Expansão Fase 3 — IA dos zumbis robóticos =====
     Olhos vermelhos, partes mecânicas expostas, faíscas e movimento
     irregular; cada classe luta do seu jeito, sempre telegrafado. */
  if (e.type.indexOf("zombie_") === 0 || e.type === "boss_tita" ||
      e.type === "mut_bull" || e.type === "boss_touro_alfa" ||
      e.type === "boss_imperador") {
    if (Math.random() < (SETTINGS.reducedFx ? 0.04 : 0.12))
      burst(e.x + (Math.random() * 24 - 12), e.y - e.r - 6, 1,
        ["#ffd166", "#ff3b2f"], 70, 0.3, 3); /* faíscas do vírus */
  }
  if (e.type === "boss_tita") { updateTitan(e, dt, dist, ang); return; }
  if (e.type === "boss_touro_alfa") { updateAlfa(e, dt, dist, ang); return; }
  if (e.type === "boss_imperador") { updateEmperor(e, dt, dist, ang); return; }
  if (e.type === "mut_bull") { updateMutBull(e, dt, dist, ang); return; }
  if (e.type === "zombie_explosive") {
    /* corre até colar, acende o pavio telegrafado e explode */
    e.facing = ang;
    if (e.state === "windup") {
      e.stateT -= dt;
      if (Math.random() < 0.7)
        burst(e.x, e.y - e.r - 10, 1, ["#ff3b2f", "#ffd166"], 80, 0.3, 4);
      if (e.stateT <= 0 && !e.dead) {
        e.fuseDone = true;
        G.explosions.push({ x: e.x, y: e.y, t: 0.12, max: 0.12, r: 92,
          dmg: 16, enemyDmg: 30 });
        damageEnemy(e, 9999, ang, 0, "explosion");
      }
      return;
    }
    if (dist < e.atkRange + p.r && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax;
      floater(e.x, e.y - e.r - 36, "☠ VAI EXPLODIR — saia do círculo!", "#ff3b2f", 14);
      AudioSys.spark();
      return;
    }
    steerMove(e, ang + Math.sin(G.time * 5 + e.phase) * 0.25, esp(e), dt);
    e.walk += dt * 16;
    return;
  }
  if (e.type === "zombie_crawler" || e.type === "zombie_fast") {
    /* rastejante baixo/rápido e veloz de investidas curtas */
    var dashSpd = e.type === "zombie_fast" ? 520 : 440;
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = e.type === "zombie_fast" ? 0.2 : 0.16;
        e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      moveEntity(e, e.strikeDx * dashSpd * dt, e.strikeDy * dashSpd * dt);
      e.walk += dt * 24;
      if (!e.strikeHit && dist < e.r + tgt.r + 9) {
        e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng);
      }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.36; e.atkCd = e.cdMax; }
      return;
    }
    e.facing = ang;
    var reach = e.type === "zombie_fast" ? 150 : 86;
    if (dist < reach && dist > e.r + tgt.r && e.atkCd <= 0 &&
        !lineBlocked(e.x, e.y, tgt.x, tgt.y, 8)) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    if (dist < e.atkRange + p.r + 18 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    var jink = e.type === "zombie_fast"
      ? Math.sin(G.time * 4.2 + e.phase * 2) * 0.55
      : Math.sin(G.time * 7 + e.phase * 3) * 0.4;
    steerMove(e, ang + jink, esp(e), dt);
    e.walk += dt * (e.type === "zombie_fast" ? 20 : 22);
    return;
  }
  if (e.type === "zombie_armored" || e.type === "zombie_colossus") {
    /* blindado e colosso: pancada em área lenta e pesada */
    var zSlamR = e.type === "zombie_colossus" ? 112 : 84;
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "recover";
        e.stateT = e.type === "zombie_colossus" ? 0.8 : 0.65;
        e.atkCd = e.cdMax;
        AudioSys.slam();
        addShake(dist < 240 ? 6 : 2);
        burst(e.x + Math.cos(e.lockAng) * 40, e.y + 22, 16,
          ["#ff3b2f", "#c9a06b", "#e2c491"], 155, 0.55, 5);
        if (dist < zSlamR + p.r * 0.4)
          hitTarget(e, e.dmg, Math.atan2(tgt.y - e.y, tgt.x - e.x));
      }
      return;
    }
    e.facing = ang;
    if (dist < zSlamR - 10 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
      AudioSys.grunt();
      return;
    }
    if (dist > e.r + tgt.r - 2) { steerMove(e, ang, esp(e), dt); e.walk += dt * 7; }
    return;
  }
  if (e.type === "zombie_basic") {
    /* básico: anda torto, tropeça, faísca e morde de perto */
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.45) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.18; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
        AudioSys.zombie();
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      moveEntity(e, e.strikeDx * 330 * dt, e.strikeDy * 330 * dt);
      e.walk += dt * 15;
      if (!e.strikeHit && dist < e.r + tgt.r + 9) {
        e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng);
      }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.45; e.atkCd = e.cdMax; }
      return;
    }
    e.facing = ang;
    if (dist < e.atkRange + p.r + 22 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    e.stumbleT -= dt;
    if (e.stumbleT <= -2.6 - (e.uid % 5) * 0.4) e.stumbleT = 0.45; /* tropeço */
    if (e.stumbleT > 0) { e.walk += dt * 3; return; }
    var wob2 = Math.sin(G.time * 2.1 + e.phase * 4) * 0.5;
    var pulse = 0.75 + Math.abs(Math.sin(G.time * 1.7 + e.phase)) * 0.5;
    steerMove(e, ang + wob2, esp(e) * pulse, dt);
    e.walk += dt * 10;
    return;
  }

  /* brutamontes: avança sem pressa e bate forte em área, com preparo longo
     e recuperação longa — o perigo é o cerco, não a velocidade */
  if (e.state === "windup") {
    if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = "recover"; e.stateT = 0.62; e.atkCd = e.cdMax;
      AudioSys.slam();
      addShake(dist < 200 ? 5.5 : 2);
      burst(e.x + Math.cos(e.lockAng) * 30, e.y + 18, 16, ["#c9a06b", "#a97e4c", "#e2c491"], 150, 0.55, 5);
      fxDirt(e.x + Math.cos(e.lockAng) * 34, e.y + 34, 0.6, true);
      if (dist < BALANCE.brute.slamR + p.r * 0.4)
        hitTarget(e, e.dmg, Math.atan2(tgt.y - e.y, tgt.x - e.x));
    }
    return;
  }
  e.facing = ang;
  if (dist < BALANCE.brute.slamR - 6 && e.atkCd <= 0) {
    e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    AudioSys.grunt();
    return;
  }
  if (dist > e.r + tgt.r - 2) {
    steerMove(e, ang, esp(e), dt);
    e.walk += dt * 8;
  }
}

function updateBoss(e, dt, dist, ang) {
  var p = G.player;
  if (BOSSES[e.bossKind] && BOSSES[e.bossKind].campaign) {
    updateCampaignBoss(e, dt, dist, ang); return;
  }
  if (e.bossKind === "carcRei") { updateKing(e, dt, dist, ang); return; }
  if (e.bossKind === "boitata") { updateBoitata(e, dt, dist, ang); return; }
  e.chargeCd = Math.max(0, e.chargeCd - dt);
  if (e.mode === "telegraph") {
    e.modeT -= dt;
    if (e.modeT > 0.38) { e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang); e.facing = ang; }
    if (Math.random() < 0.5) burst(e.x - e.chargeDx * 30, e.y + 26, 2, ["#c9a06b", "#a97e4c"], 60, 0.4, 4);
    if (e.modeT <= 0) {
      e.mode = "charge"; e.modeT = 0.62; e.chargeHit = false;
      AudioSys.roar(); addShake(4);
    }
    return;
  }
  if (e.mode === "charge") {
    e.modeT -= dt;
    e.hitWall = false;
    moveEntity(e, e.chargeDx * 540 * dt, e.chargeDy * 540 * dt);
    e.walk += dt * 18;
    smashObstacles(e, 160, 16);
    if (Math.random() < 0.8) burst(e.x, e.y + 30, 2, ["#c9a06b"], 70, 0.4, 5);
    e.dustT = (e.dustT || 0) - dt;
    if (e.dustT <= 0) { e.dustT = 0.2; fxDirt(e.x - e.chargeDx * 34, e.y + 40, 0.45, true); }
    if (!e.chargeHit && dist < e.r + p.r + 6) {
      e.chargeHit = true;
      damagePlayer(BALANCE.boss.chargeDmg, Math.atan2(e.chargeDy, e.chargeDx), e);
    }
    if (e.hitWall || e.modeT <= 0) {
      e.mode = "stunned"; e.modeT = e.hitWall ? 1.5 : 0.85; e.chargeCd = e.enraged ? 1.9 : 2.6;
      if (e.hitWall) { addShake(10); AudioSys.slam(); burst(e.x + e.chargeDx * 40, e.y, 18, ["#e2c491", "#a97e4c"], 150, 0.6, 5); fxDirt(e.x + e.chargeDx * 46, e.y + 40, 0.95, false); }
    }
    return;
  }
  if (e.mode === "stunned") {
    e.modeT -= dt;
    if (e.modeT <= 0) e.mode = "chase";
    return;
  }
  // perseguição + golpe de perto
  e.facing = ang;
  if (e.state === "windup") {
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = "chase"; e.atkCd = e.cdMax;
      if (dist < e.atkRange + p.r + 26) damagePlayer(e.dmg, ang, e);
      addShake(5); AudioSys.slam();
      burst(e.x + Math.cos(ang) * 52, e.y + Math.sin(ang) * 52, 12, ["#c9a06b", "#a97e4c"], 130, 0.5, 5);
    }
    return;
  }
  if (dist > 190 && dist < 430 && e.chargeCd <= 0 && !lineBlocked(e.x, e.y, p.x, p.y, 18)) {
    e.mode = "telegraph"; e.modeT = 0.78;
    e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang);
    AudioSys.tone(160, 0.3, "sawtooth", 0.06, 90);
    return;
  }
  if (dist < e.atkRange + p.r && e.atkCd <= 0) { e.state = "windup"; e.stateT = e.windupMax; return; }
  if (dist > e.r + p.r - 2) {
    steerMove(e, ang, e.speed, dt);
    e.walk += dt * 9;
  }
}


/* ===== Expansão Fase 3 — IA do touro mutante e dos chefes de evento ===== */
function updateMutBull(e, dt, dist, ang) {
  var p = G.player;
  e.chargeCd = Math.max(0, e.chargeCd - dt);
  if (e.variant === "fogo" && e.mode === "charge") {
    e.fireTrailT -= dt;
    if (e.fireTrailT <= 0) {
      e.fireTrailT = 0.22;
      G.firePatches.push({ x: e.x, y: e.y + 12, r: 27,
        life: HORDE.fireTrailLife, seed: Math.random() * 9 });
      while (G.firePatches.length > HORDE.fireTrailMax) G.firePatches.shift();
    }
  }
  if (e.mode === "telegraph") {
    e.modeT -= dt;
    if (e.modeT > 0.3) { e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang); e.facing = ang; }
    if (Math.random() < 0.6)
      burst(e.x - e.chargeDx * 26, e.y + 20, 1, ["#c9a06b"], 55, 0.35, 3);
    if (e.modeT <= 0) {
      e.mode = "charge"; e.modeT = 0.55; e.chargeHit = false;
      AudioSys.roar();
    }
    return;
  }
  if (e.mode === "charge") {
    e.modeT -= dt;
    e.hitWall = false;
    moveEntity(e, e.chargeDx * (500 + e.gen * 35) * dt,
      e.chargeDy * (500 + e.gen * 35) * dt);
    e.walk += dt * 18;
    bullSmashObstacles(e); /* atropela caixas e barris (declarado) */
    if (!e.chargeHit && dist < e.r + p.r + 6) {
      e.chargeHit = true;
      damagePlayer(e.dmg + 4, Math.atan2(e.chargeDy, e.chargeDx), e);
    }
    if (e.hitWall || e.modeT <= 0) {
      e.mode = "stunned"; e.modeT = e.hitWall ? 1.1 : 0.55;
      e.chargeCd = 2.1;
      if (e.hitWall) { addShake(5); AudioSys.slam(); }
    }
    return;
  }
  if (e.mode === "stunned") {
    e.modeT -= dt;
    if (e.modeT <= 0) e.mode = "chase";
    return;
  }
  e.facing = ang;
  if (dist > 170 && dist < 440 && e.chargeCd <= 0 &&
      !lineBlockedExceptDestructible(e.x, e.y, p.x, p.y, 14)) {
    e.mode = "telegraph"; e.modeT = 0.62;
    e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang);
    AudioSys.tone(150, 0.28, "sawtooth", 0.05, 90);
    return;
  }
  if (e.state === "windup") { /* cabeçada telegrafada de perto */
    if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = "strike"; e.stateT = 0.18; e.strikeHit = false;
      e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
    }
    return;
  }
  if (e.state === "strike") {
    e.stateT -= dt;
    moveEntity(e, e.strikeDx * 380 * dt, e.strikeDy * 380 * dt);
    e.walk += dt * 16;
    bullSmashObstacles(e);
    if (!e.strikeHit && dist < e.r + p.r + 10) {
      e.strikeHit = true; damagePlayer(e.dmg, e.lockAng, e);
    }
    if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.5; e.atkCd = e.cdMax; }
    return;
  }
  if (dist > e.r + p.r - 2) {
    steerMove(e, ang, esp(e), dt); e.walk += dt * 13;
    bullSmashObstacles(e); /* perseguindo também atropela caixa/barril */
  }
  else if (e.atkCd <= 0) {
    e.state = "windup"; e.stateT = 0.45; e.windupMax = 0.45; e.lockAng = ang;
  }
}
function updateTitan(e, dt, dist, ang) {
  var p = G.player, phase = e.bossPhase || 1;
  e.chargeCd = Math.max(0, e.chargeCd - dt);
  e.summonCd = Math.max(0, e.summonCd - dt);
  if (e.mode === "telegraph") { /* carga telegrafada */
    e.modeT -= dt;
    if (e.modeT > 0.35) { e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang); e.facing = ang; }
    if (e.modeT <= 0) {
      e.mode = "charge"; e.modeT = 0.6; e.chargeHit = false;
      AudioSys.titanRoar(); addShake(5);
    }
    return;
  }
  if (e.mode === "charge") {
    e.modeT -= dt;
    e.hitWall = false;
    moveEntity(e, e.chargeDx * 470 * dt, e.chargeDy * 470 * dt);
    e.walk += dt * 14;
    if (!e.chargeHit && dist < e.r + p.r + 8) {
      e.chargeHit = true;
      damagePlayer(24, Math.atan2(e.chargeDy, e.chargeDx), e);
    }
    if (e.hitWall || e.modeT <= 0) {
      e.mode = "stunned"; e.modeT = e.hitWall ? 1.4 : 0.8;
      e.chargeCd = phase === 3 ? 2.4 : 3.4;
      if (e.hitWall) { addShake(9); AudioSys.slam(); }
    }
    return;
  }
  if (e.mode === "stunned") {
    e.modeT -= dt;
    if (e.modeT <= 0) e.mode = "chase";
    return;
  }
  if (e.state === "windup") { /* pancada em área */
    if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = "recover"; e.stateT = 0.75; e.atkCd = e.cdMax;
      AudioSys.slam(); addShake(dist < 300 ? 8 : 3);
      burst(e.x + Math.cos(e.lockAng) * 52, e.y + 26, 22,
        ["#ff3b2f", "#c9a06b", "#e2c491"], 180, 0.6, 6);
      if (dist < 128 + p.r * 0.4)
        damagePlayer(e.dmg, Math.atan2(p.y - e.y, p.x - e.x), e);
    }
    return;
  }
  e.facing = ang;
  var ev = G.eventDirector ? G.eventDirector.active : null;
  if (phase >= 2 && e.summonsLeft > 0 && e.summonCd <= 0 && ev &&
      eventEnemyCount(ev.instanceId) < EVENT_DIRECTOR_RULES.maxAliveEventEnemies - 1) {
    e.summonsLeft--; e.summonCd = 9;
    floater(e.x, e.y - 110, "☠ O Titã chama infectados!", "#ff8a7a", 15);
    AudioSys.zombie();
    ["zombie_basic", "zombie_crawler"].forEach(function (t, i) {
      var a = i * Math.PI + 0.6;
      spawnEventEnemyAt(ev, t, clampWorld(e.x + Math.cos(a) * 110, 30),
        clampWorldY(e.y + Math.sin(a) * 84, 30), "infected");
    });
    return;
  }
  if (dist > 210 && dist < 460 && e.chargeCd <= 0 &&
      !lineBlocked(e.x, e.y, p.x, p.y, 18)) {
    e.mode = "telegraph"; e.modeT = phase === 3 ? 0.62 : 0.8;
    e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang);
    AudioSys.tone(82, 0.4, "sawtooth", 0.08, 55);
    return;
  }
  if (dist < 118 && e.atkCd <= 0) {
    e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    AudioSys.grunt();
    return;
  }
  if (dist > e.r + p.r - 2) { steerMove(e, ang, esp(e), dt); e.walk += dt * 7; }
}
function updateAlfa(e, dt, dist, ang) {
  var p = G.player, phase = e.bossPhase || 1;
  e.chargeCd = Math.max(0, e.chargeCd - dt);
  if (e.mode === "telegraph") {
    e.modeT -= dt;
    if (e.modeT > 0.32) { e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang); e.facing = ang; }
    if (Math.random() < 0.7)
      burst(e.x - e.chargeDx * 38, e.y + 30, 2, ["#c9a06b", "#a97e4c"], 65, 0.4, 4);
    if (e.modeT <= 0) {
      e.mode = "charge"; e.modeT = 0.62; e.chargeHit = false;
      AudioSys.roar(); addShake(5);
    }
    return;
  }
  if (e.mode === "charge") {
    e.modeT -= dt;
    e.hitWall = false;
    moveEntity(e, e.chargeDx * 560 * dt, e.chargeDy * 560 * dt);
    e.walk += dt * 18;
    bullSmashObstacles(e);
    if (!e.chargeHit && dist < e.r + p.r + 7) {
      e.chargeHit = true;
      damagePlayer(26, Math.atan2(e.chargeDy, e.chargeDx), e);
    }
    if (e.hitWall || e.modeT <= 0) {
      e.chargeChain = Math.max(0, (e.chargeChain || 0) - 1);
      if (e.chargeChain > 0 && !e.hitWall) { /* investida em cadeia */
        e.mode = "telegraph"; e.modeT = 0.5;
        floater(e.x, e.y - e.r - 52, "♟ Ele vem de novo!", "#ffb37a", 15);
      } else {
        e.mode = "stunned"; e.modeT = e.hitWall ? 1.5 : 0.85;
        e.chargeCd = phase === 3 ? 1.8 : 2.6;
        if (e.hitWall) { addShake(10); AudioSys.slam(); }
      }
    }
    return;
  }
  if (e.mode === "stunned") {
    e.modeT -= dt;
    if (e.modeT <= 0) e.mode = "chase";
    return;
  }
  e.facing = ang;
  if (e.state === "windup") { /* coice em área de perto */
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = "recover"; e.stateT = 0.6; e.atkCd = e.cdMax;
      AudioSys.slam(); addShake(6);
      burst(e.x, e.y + 30, 18, ["#c9a06b", "#e2c491"], 160, 0.55, 5);
      if (dist < 104 + p.r * 0.4)
        damagePlayer(e.dmg, Math.atan2(p.y - e.y, p.x - e.x), e);
    }
    return;
  }
  if (dist > 190 && dist < 470 && e.chargeCd <= 0 &&
      !lineBlockedExceptDestructible(e.x, e.y, p.x, p.y, 18)) {
    e.mode = "telegraph"; e.modeT = 0.72;
    e.chargeChain = phase === 3 ? 3 : phase === 2 ? 2 : 1;
    e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang);
    AudioSys.tone(140, 0.35, "sawtooth", 0.07, 80);
    return;
  }
  if (dist < 96 && e.atkCd <= 0) {
    e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    return;
  }
  if (dist > e.r + p.r - 2) {
    steerMove(e, ang, esp(e), dt); e.walk += dt * 10;
    bullSmashObstacles(e);
  }
}
function updateEmperor(e, dt, dist, ang) {
  var p = G.player, phase = e.bossPhase || 1;
  e.plasmaCd = Math.max(0, (e.plasmaCd || 0) - dt);
  e.summonCd = Math.max(0, e.summonCd - dt);
  if (e.state === "windup") {
    if (e.stateT > e.windupMax * 0.35) { e.lockAng = ang; e.facing = ang; }
    e.stateT -= dt;
    if (e.stateT <= 0) {
      if (e.atkKind === "plasma") {
        e.state = "recover"; e.stateT = 0.55; e.atkCd = e.cdMax;
        e.plasmaCd = phase === 3 ? 2.4 : phase === 2 ? 3.1 : 3.9;
        AudioSys.plasma();
        var shots = phase === 1 ? 5 : phase === 2 ? 7 : 9;
        for (var psi = 0; psi < shots; psi++) {
          var pa = e.lockAng + (psi - (shots - 1) / 2) * 0.15;
          G.projectiles.push({
            x: e.x + Math.cos(pa) * 30, y: e.y - 24 + Math.sin(pa) * 30,
            vx: Math.cos(pa) * 430, vy: Math.sin(pa) * 430,
            dmg: 12, life: 1.5, source: e, targetKind: "player", kind: "plasma"
          });
        }
      } else {
        e.state = "strike"; e.stateT = 0.22; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
        AudioSys.swing(2);
      }
    }
    return;
  }
  if (e.state === "strike") {
    e.stateT -= dt;
    moveEntity(e, e.strikeDx * 400 * dt, e.strikeDy * 400 * dt);
    e.walk += dt * 16;
    if (!e.strikeHit && dist < e.r + p.r + 18) {
      e.strikeHit = true; damagePlayer(e.dmg, e.lockAng, e);
    }
    if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.5; e.atkCd = e.cdMax; }
    return;
  }
  e.facing = ang;
  var ev = G.eventDirector ? G.eventDirector.active : null;
  if (phase >= 2 && e.guardsLeft > 0 && e.summonCd <= 0 && ev &&
      eventEnemyCount(ev.instanceId) < EVENT_DIRECTOR_RULES.maxAliveEventEnemies - 1) {
    e.guardsLeft--; e.summonCd = 11;
    floater(e.x, e.y - 104, "♛ A guarda imperial entra!", "#ffd166", 15);
    AudioSys.commander();
    ["alien_scout", "alien_warrior"].forEach(function (t, i) {
      var a = i * Math.PI + 0.9;
      spawnEventEnemyAt(ev, t, clampWorld(e.x + Math.cos(a) * 105, 30),
        clampWorldY(e.y + Math.sin(a) * 80, 30), "invader");
    });
    return;
  }
  if (dist > 180 && dist < 450 && e.plasmaCd <= 0 && e.atkCd <= 0 &&
      !lineBlocked(e.x, e.y, p.x, p.y, 6)) {
    e.state = "windup"; e.stateT = 0.75; e.windupMax = 0.75;
    e.atkKind = "plasma"; e.lockAng = ang;
    floater(e.x, e.y - 104, "♛ Leque de plasma imperial!", "#ffd166", 14);
    return;
  }
  if (dist < e.atkRange + p.r + 36 && e.atkCd <= 0) {
    e.state = "windup"; e.stateT = ENEMIES.boss_imperador.windup;
    e.windupMax = ENEMIES.boss_imperador.windup;
    e.atkKind = "slash"; e.lockAng = ang;
    return;
  }
  if (dist > e.r + p.r - 2) {
    var eorb = dist > 160 && dist < 320 && e.atkCd > 0.4
      ? ang + e.orbitDir * 0.75 : ang;
    steerMove(e, eorb, esp(e), dt);
    e.walk += dt * 12;
  }
}

