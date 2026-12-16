/* ---------------- Combate ---------------- */
function burst(x, y, n, colors, speed, life, size) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
    var pt = particlePool.pop() || {};
    pt.x = x; pt.y = y; pt.vx = Math.cos(a) * v; pt.vy = Math.sin(a) * v - 40;
    pt.life = life * (0.5 + Math.random() * 0.8); pt.maxLife = life;
    pt.color = colors[Math.floor(Math.random() * colors.length)];
    pt.size = size * (0.6 + Math.random() * 0.9);
    G.particles.push(pt);
  }
  // teto de partículas (menor com horda cheia): efeito não custa gameplay
  var pCap = Math.min(QUALITY.particleCap,
    G.enemies.length > 40 ? 260 : 420);
  if (CAMERA.zoom < 0.7) pCap = Math.min(pCap, 320); /* área visível ~3x */
  if (G.particles.length > pCap)
    G.particles.splice(0, G.particles.length - pCap).forEach(function (o) { particlePool.push(o); });
}
function floater(x, y, text, color, size) {
  var fl = floaterPool.pop() || {};
  fl.x = x; fl.y = y; fl.text = text; fl.color = color || "#ffe9c4";
  fl.life = 0.9; fl.maxLife = 0.9; fl.size = size || 16; fl.pop = 1;
  fl.refUid = 0; fl.value = 0;
  G.floaters.push(fl);
  if (G.floaters.length > 28)
    G.floaters.splice(0, G.floaters.length - 28).forEach(function (o) { floaterPool.push(o); });
  return fl;
}
/* Número de dano: golpes seguidos no mesmo bicho somam num número só,
   que cresce — legível mesmo com a tela cheia (Fase 1). */
function damageFloater(e, dmg, big, killed) {
  var crowded = G.floaters.length >= 10;
  for (var i = G.floaters.length - 1; i >= 0; i--) {
    var fl = G.floaters[i];
    var sameEnemy = fl.refUid === e.uid;
    /* tela cheia de números: o dano novo soma no número recente mais perto,
       em vez de nascer outro — total legível, caos sob controle */
    var nearMerge = crowded && fl.refUid !== 0 && fl.life > fl.maxLife - 0.32 &&
      Math.abs(fl.x - e.x) < 110 && Math.abs(fl.y - (e.y - e.r - 18)) < 70;
    if ((sameEnemy || nearMerge) && fl.life > fl.maxLife - 0.32) {
      fl.value += dmg; fl.text = String(fl.value); fl.pop = 1;
      fl.x = e.x; fl.y = Math.min(fl.y, e.y - e.r - 18);
      if (big || killed) { fl.size = Math.max(fl.size, killed ? 25 : 22); fl.color = killed ? "#ff6b4a" : "#ff9a3d"; }
      fl.life = Math.max(fl.life, 0.62);
      return;
    }
  }
  var nf = floater(e.x, e.y - e.r - 18, String(dmg),
    killed ? "#ff6b4a" : big ? "#ff9a3d" : "#ffd166", killed ? 25 : big ? 22 : 16);
  nf.refUid = e.uid; nf.value = dmg;
}
function angleDiff(a, b) {
  var d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function inputVector() {
  if (typeof BOT_INPUT !== "undefined" && BOT_INPUT)
    return { x: BOT_INPUT.x, y: BOT_INPUT.y,
             len: Math.min(1, Math.hypot(BOT_INPUT.x, BOT_INPUT.y)) };
  var dx = 0, dy = 0;
  if (keys["a"] || keys["arrowleft"]) dx -= 1;
  if (keys["d"] || keys["arrowright"]) dx += 1;
  if (keys["w"] || keys["arrowup"]) dy -= 1;
  if (keys["s"] || keys["arrowdown"]) dy += 1;
  /* controle Xbox: analógico esquerdo (magnitude = velocidade) ou D-pad.
     Teclado apertado manda; sem teclado, o controle; sem controle, o toque. */
  if (dx === 0 && dy === 0 && typeof PAD !== "undefined" && PAD.connected &&
      (PAD.moveX !== 0 || PAD.moveY !== 0)) { dx = PAD.moveX; dy = PAD.moveY; }
  if (dx === 0 && dy === 0 && (joy.dx !== 0 || joy.dy !== 0)) { dx = joy.dx; dy = joy.dy; }
  var len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  return { x: dx, y: dy, len: Math.min(1, len) };
}
function tryAttack() {
  var p = G.player;
  if (p.dead) return;
  if (G.tempWeapon) {
    if (p.dodgeT > 0) { p.atkBuffer = BALANCE.player.inputBuffer; return; }
    if (G.tempWeapon.id !== "laser" && G.tempWeapon.cd > 0) {
      p.atkBuffer = Math.max(BALANCE.player.inputBuffer,
        Math.min(0.4, G.tempWeapon.cd + 0.06));
      return;
    }
    tempTryAttack();
    return;
  }
  if (p.atkCd > 0 || p.dodgeT > 0) {
    p.atkBuffer = Math.max(BALANCE.player.inputBuffer, Math.min(0.4, p.atkCd + 0.06));
    return;
  }
  p.atkBuffer = 0;
  var W = WEAPONS[p.weapon], B = BALANCE.player;
  /* mira assistida transparente (cone + score + stickiness): direção
     pedida = joystick se estiver empurrando, senão para onde encara.
     Nunca mira atrás; correção limitada; sem alvo, vai reto. */
  var iv = inputVector();
  /* analógico direito inclinado manda na mira; senão, movimento/encarar */
  var desiredAng = (typeof PAD !== "undefined" && PAD.aimActive) ? PAD.aimAng
    : iv.len > 0.25 ? Math.atan2(iv.y, iv.x) : p.facing;
  var ranged = W.kind === "ranged";
  var aimMaxDist = ranged ? W.range : 118 + (W.range - 74);
  var aimCone = ranged ? AIM_ASSIST.rangedCone : AIM_ASSIST.meleeCone;
  var stickyUid = (p.aimT > 0) ? p.aimUid : null;
  var best = chooseAimTarget(G.enemies, p.x, p.y, desiredAng, aimMaxDist, aimCone, stickyUid);
  var coreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
  if (coreEv) {
    var coreCand = { x: coreEv.core.x, y: coreEv.core.y, r: coreEv.core.r, uid: -1 };
    var corePick = chooseAimTarget([coreCand], p.x, p.y, desiredAng,
      ranged ? W.range : 170, aimCone, stickyUid);
    if (corePick && (!best ||
        Math.hypot(coreCand.x - p.x, coreCand.y - p.y) <
        Math.hypot(best.x - p.x, best.y - p.y))) best = coreCand;
  }
  /* rodada 2: estilingue com fricção/adesão — se a mira aderida está
     fresca e dentro do cone declarado, o tiro sai nela (com lead) */
  var aimOverrideAng = null;
  if (ranged && p.aimTrackT > 0 && p.aimTrackRef && !p.aimTrackRef.dead &&
      Math.abs(angleDiff(p.aimTrackAng, desiredAng)) <= AIM_ASSIST.rangedCone &&
      Math.hypot(p.aimTrackRef.x - p.x, p.aimTrackRef.y - p.y) <= W.range + 70) {
    best = p.aimTrackRef;
    aimOverrideAng = p.aimTrackAng;
  }
  p.aimRef = best; p.aimUid = best ? best.uid : null;
  p.aimT = best ? AIM_ASSIST.memory : 0;
  p.aimCorrection = 0;
  if (best) {
    var targetAng = aimOverrideAng !== null ? aimOverrideAng
      : Math.atan2(best.y - p.y, best.x - p.x);
    var maxCorr = ranged ? AIM_ASSIST.rangedMaxCorrection : AIM_ASSIST.meleeMaxCorrection;
    var corr = Math.max(-maxCorr, Math.min(maxCorr, angleDiff(targetAng, desiredAng)));
    p.aimCorrection = corr;
    p.facing = desiredAng + corr;
  } else {
    p.facing = desiredAng;
  }
  /* antecipação visual do golpe: arma recua (r<0) e corpo estica;
     timing/dano do golpe não mudam */
  if (p.anim) {
    p.anim.weapon.impulse(-2.4 * animAmp());
    animSquashHold(p, 0.13, 0.07);
    p.anim.leanKick = Math.cos(p.facing) * 0.07;
  }
  var step = p.comboStep;
  p.atkStep = step;
  var dmg = p.dmg * W.combo[step];
  if (step === 2) dmg *= (p.mods ? p.mods.thirdMult : 1);
  if (p.afterDodgeT > 0) { dmg *= 1 + (p.mods ? p.mods.afterDodge : 0); p.afterDodgeT = 0; }
  p.curDmg = Math.round(dmg);
  p.curRange = p.atkRange + (step === 2 && p.weapon === "facao" ? 16 : 0);
  p.curArc = p.atkArc + (step === 2 && p.weapon === "facao" ? 0.35 : 0);
  p.atkCd = step === 2 ? p.atkCdMax * 1.45 : p.atkCdMax;
  p.atkT = p.atkDur; p.hitSet.length = 0; p.swingHits = 0;
  var lunge = W.lunge[step];
  p.lungeX = Math.cos(p.facing) * lunge; p.lungeY = Math.sin(p.facing) * lunge;
  p.comboShown = step + 1;
  p.comboStep = (step + 1) % 3;
  p.comboTimer = B.comboWindow * (p.flags.comboLong ? 1.5 : 1);
  if (p.weapon === "laco") AudioSys.lasso();
  else if (p.weapon === "estilingue") AudioSys.shot();
  else if (p.weapon === "enxada") AudioSys.hoe(step);
  else AudioSys.swing(step);
  if (W.kind === "ranged") {
    var angles = [p.facing];
    if (step === 2 && p.flags.tripleShot) angles = [p.facing - 0.16, p.facing, p.facing + 0.16];
    angles.forEach(function (a) {
      G.shots.push({ x: p.x + Math.cos(a) * 22, y: p.y - 14 + Math.sin(a) * 22,
        vx: Math.cos(a) * W.projSpeed, vy: Math.sin(a) * W.projSpeed,
        dmg: p.curDmg, step: step, traveled: 0, life: 0.85 });
    });
    p.atkT = 0; /* sem arco corpo a corpo */
    burst(p.x + Math.cos(p.facing) * 24, p.y - 14 + Math.sin(p.facing) * 24, 4,
      ["#e2c491"], 60, 0.25, 3);
  } else {
    fxSlash(p, step + 1);
    if (p.weapon === "laco") { p.ropeT = 0.22; p.ropeTarget = null;
      p.ropeX = p.x + Math.cos(p.facing) * p.curRange;
      p.ropeY = p.y + Math.sin(p.facing) * p.curRange; }
    if (p.weapon === "enxada" && step === 2) {
      /* pancada em área ao redor: resolve já, com tremida e poeira */
      addShake(5);
      AudioSys.slam();
      var areaR = p.flags.hoeArea ? 152 : 122;
      burst(p.x, p.y + 10, 26, ["#c9a06b", "#a97e4c", "#e2c491"], 190, 0.6, 5);
      fxDirt(p.x, p.y + 26, 0.85, false);
      var hoeCoreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
      if (hoeCoreEv && Math.hypot(hoeCoreEv.core.x - p.x, hoeCoreEv.core.y - p.y) <
          areaR + hoeCoreEv.core.r) {
        p.hitSet.push(hoeCoreEv.core); p.swingHits++;
        damageEventCore(hoeCoreEv, p.curDmg,
          Math.atan2(hoeCoreEv.core.y - p.y, hoeCoreEv.core.x - p.x), 2, "player");
      }
      damageObstaclesInRadius(p.x, p.y, areaR, p.curDmg, p);
      G.enemies.slice().forEach(function (e) {
        if (e.dead || e.state === "spawn") return;
        var d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < areaR + e.r) {
          p.hitSet.push(e); p.swingHits++;
          damageEnemy(e, p.curDmg, Math.atan2(e.y - p.y, e.x - p.x), 2);
          if (p.flags.hoeStun && !e.dead && e.type !== "boss") {
            e.state = "recover"; e.stateT = Math.max(e.stateT, 0.9);
          }
        }
      });
      p.atkT = 0;
    }
    if (step === 2 && p.flags.miniWhirl3) { /* Vento 4/4 */
      burst(p.x, p.y, 18, ["#bfe8e0", "#57c7b8", "#e2c491"], 200, 0.5, 4);
      G.enemies.slice().forEach(function (e) {
        if (e.dead || e.state === "spawn" || p.hitSet.indexOf(e) >= 0) return;
        var d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < 132 + e.r) {
          var a = Math.atan2(e.y - p.y, e.x - p.x);
          e.kx += Math.cos(a) * 320; e.ky += Math.sin(a) * 320;
          damageEnemy(e, 10, a, 0, "wind");
        }
      });
    }
  }
}
/* Habilidade ativa (1 por run): botão HABIL. no celular, tecla L/U. */
function tryAbility() {
  var p = G.player;
  if (p.dead || G.state !== "playing") return;
  if (p.abilityCd > 0) { AudioSys.denied(); return; }
  var A = ABILITIES[p.ability];
  p.abilityCd = A.cd;
  if (p.ability === "grito") {
    AudioSys.shout(); addShake(4);
    burst(p.x, p.y - 10, 30, ["#ffd166", "#ffe9c4", "#e2c491"], 260, 0.55, 5);
    floater(p.x, p.y - 56, "GRITO DE FRONTEIRA!", "#ffd166", 17);
    var shoutCoreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
    if (shoutCoreEv && Math.hypot(shoutCoreEv.core.x - p.x, shoutCoreEv.core.y - p.y) <
        A.radius + shoutCoreEv.core.r)
      damageEventCore(shoutCoreEv, A.dmg,
        Math.atan2(shoutCoreEv.core.y - p.y, shoutCoreEv.core.x - p.x), 0, "ability");
    G.enemies.slice().forEach(function (e) {
      if (e.dead || e.state === "spawn") return;
      var d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < A.radius + e.r) {
        var a = Math.atan2(e.y - p.y, e.x - p.x);
        var mass = e.type === "boss" ? 0.15 : e.type === "brute" ? 0.45 : 1;
        e.kx += Math.cos(a) * 460 * mass; e.ky += Math.sin(a) * 460 * mass;
        damageEnemy(e, A.dmg, a, 0, "ability");
        if (!e.dead && e.type !== "boss") { e.state = "recover"; e.stateT = Math.max(e.stateT, A.stun); }
      }
    });
  } else if (p.ability === "redemoinho") {
    AudioSys.wind(true);
    G.miniTornado = { x: p.x + Math.cos(p.facing) * 90, y: p.y + Math.sin(p.facing) * 90,
      t: A.dur, dur: A.dur, radius: A.radius, tickT: 0, age: 0 };
    floater(p.x, p.y - 56, "REDEMOINHO DE BOLSO!", "#57c7b8", 17);
  } else { /* benzimento (Benzedeira benze mais forte: blessMult) */
    AudioSys.bless();
    var healAmt2 = Math.round(A.heal * (p.blessMult || 1) * (p.mods ? p.mods.healMult : 1));
    var shieldAmt = Math.round(A.shield * (p.blessMult || 1));
    p.hp = Math.min(p.maxHp, p.hp + healAmt2);
    p.shield = Math.max(p.shield, shieldAmt);
    fxHealWave();
    floater(p.x, p.y - 56, "+" + healAmt2 + " de vida · escudo " + shieldAmt, "#7dd87d", 16);
  }
  updateHUD();
}
function updateShots(dt) {
  var W = WEAPONS.estilingue;
  for (var i = G.shots.length - 1; i >= 0; i--) {
    var sh = G.shots[i];
    var stepLen = Math.hypot(sh.vx, sh.vy) * dt;
    sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.traveled += stepLen; sh.life -= dt;
    var dead = sh.life <= 0;
    if (!dead && collides(sh.x, sh.y, 4, true)) {
      var hitOb = obstacleAt(sh.x, sh.y, 6);
      if (hitOb && hitOb.destructible) damageObstacle(hitOb, sh.dmg, G.player);
      dead = true;
    }
    if (!dead) {
      var shotCoreEv = typeof activePortalCore === "function" ? activePortalCore() : null;
      if (shotCoreEv && Math.hypot(shotCoreEv.core.x - sh.x, shotCoreEv.core.y - sh.y) <
          shotCoreEv.core.r + 8) {
        var shotP = G.player;
        var shotF = shotP.flags.noFalloff ? 1
          : sh.traveled < 150 ? W.nearBonus
          : sh.traveled > 330 ? W.farMult : 1;
        damageEventCore(shotCoreEv, Math.round(sh.dmg * shotF),
          Math.atan2(sh.vy, sh.vx), sh.step, "player");
        dead = true;
      }
    }
    if (!dead) {
      for (var j = 0; j < G.enemies.length; j++) {
        var e = G.enemies[j];
        if (e.dead || e.state === "spawn") continue;
        if (Math.hypot(e.x - sh.x, e.y - 10 - sh.y) < e.r + 8) {
          var p = G.player;
          var distF = p.flags.noFalloff ? 1
            : sh.traveled < 150 ? W.nearBonus
            : sh.traveled > 330 ? W.farMult : 1;
          damageEnemy(e, Math.round(sh.dmg * distF), Math.atan2(sh.vy, sh.vx), sh.step);
          dead = true;
          break;
        }
      }
    }
    if (dead) {
      burst(sh.x, sh.y, 5, ["#c9a06b", "#8d7a63"], 70, 0.3, 3);
      G.shots.splice(i, 1);
    }
  }
}
function updateMiniTornado(dt) {
  var t = G.miniTornado;
  if (!t) return;
  t.t -= dt; t.age += dt; t.tickT -= dt;
  if (G.particles.length < 300 && Math.random() < 0.8) {
    var pa = Math.random() * Math.PI * 2, pr = t.radius * (0.3 + Math.random() * 0.7);
    var pt = particlePool.pop() || {};
    pt.x = t.x + Math.cos(pa) * pr; pt.y = t.y + Math.sin(pa) * pr * 0.55;
    pt.vx = -Math.sin(pa) * 170; pt.vy = -70;
    pt.life = 0.5; pt.maxLife = 0.5; pt.color = "#bfe8e0"; pt.size = 4;
    G.particles.push(pt);
  }
  G.enemies.forEach(function (e) {
    if (e.dead || e.state === "spawn") return;
    var dx = t.x - e.x, dy = t.y - e.y, d = Math.hypot(dx, dy);
    if (d > t.radius + 20 || d < 1) return;
    var f = 1 - d / (t.radius + 20);
    var mass = e.type === "boss" ? 0.1 : e.type === "brute" ? 0.4 : 1;
    moveEntity(e, (dx / d * 430 + -dy / d * 300) * f * mass * dt,
                  (dy / d * 430 + dx / d * 300) * f * mass * dt);
  });
  if (t.tickT <= 0) {
    t.tickT = 0.7;
    G.enemies.slice().forEach(function (e) {
      if (!e.dead && e.state !== "spawn" &&
          Math.hypot(e.x - t.x, e.y - t.y) < t.radius * 0.8)
        damageEnemy(e, e.type === "boss" ? 3 : ABILITIES.redemoinho.tickDmg,
          Math.atan2(e.y - t.y, e.x - t.x), 0, "ability");
    });
  }
  if (t.t <= 0) G.miniTornado = null;
}
function updateAlly(dt) {
  var a = G.ally, p = G.player;
  if (!a || p.dead) return;
  var count = p.flags.ally || 1;
  var tx = p.x - Math.cos(p.facing) * 46, ty = p.y - Math.sin(p.facing) * 30 + 18;
  var d = Math.hypot(tx - a.x, ty - a.y);
  if (d > 26) {
    var sp = d > 260 ? 430 : 255;
    a.facing = Math.atan2(ty - a.y, tx - a.x);
    moveEntity({ x: a.x, y: a.y, r: 12 }, 0, 0); /* mantém colisão simples abaixo */
    var nx = a.x + Math.cos(a.facing) * sp * dt, ny = a.y + Math.sin(a.facing) * sp * dt;
    if (!collides(nx, a.y, 12)) a.x = nx;
    if (!collides(a.x, ny, 12)) a.y = ny;
    a.walk += dt * 15;
  }
  a.biteCd -= dt;
  if (a.biteCd <= 0) {
    var best = null, bestD = 175;
    G.enemies.forEach(function (e) {
      if (e.dead || e.state === "spawn") return;
      var dd = Math.hypot(e.x - a.x, e.y - a.y);
      if (dd < bestD) { bestD = dd; best = e; }
    });
    if (best) {
      a.biteCd = 1.15;
      a.facing = Math.atan2(best.y - a.y, best.x - a.x);
      damageEnemy(best, 11 * count, a.facing, 0, "ally");
      burst(best.x, best.y - 6, 5, ["#e8c87a", "#c98a2e"], 80, 0.35, 3);
    } else a.biteCd = 0.25;
  }
}
function tryDodge() {
  var p = G.player;
  if (p.dead) return;
  if (p.dodgeCd > 0 || p.dodgeT > 0) { p.dodgeBuffer = 0.14; return; }
  p.dodgeBuffer = 0;
  missionManager(); G.secretTrack.dodges++;
  var v = inputVector();
  if (v.len > 0.1) { p.dodgeDx = v.x / (v.len || 1); p.dodgeDy = v.y / (v.len || 1); p.facing = Math.atan2(p.dodgeDy, p.dodgeDx); }
  else { p.dodgeDx = Math.cos(p.facing); p.dodgeDy = Math.sin(p.facing); }
  /* esquiva cancela a recuperação do golpe (e preserva o combo): bater e
     rolar para fora do bote é o ritmo que a Fase 1 quer ensinar */
  if (p.atkT > 0 || p.atkCd > 0.14) {
    p.atkT = 0; p.atkCd = Math.min(p.atkCd, 0.14);
    if (p.comboShown > 0) p.comboTimer = Math.max(p.comboTimer, 0.6);
  }
  p.lungeX = 0; p.lungeY = 0;
  p.dodgeT = BALANCE.player.dodgeDur; p.dodgeCd = p.dodgeCdMax;
  if (p.anim) { /* stretch na direção da esquiva (visual) */
    animSquashHold(p, 0.24, 0.13);
    p.anim.appX.impulse(-p.dodgeDx * 34 * animAmp());
    p.anim.appY.impulse(-p.dodgeDy * 16 * animAmp());
    p.anim.leanKick = p.dodgeDx * 0.10;
  }
  p.afterDodgeT = 1.1;
  if (p.flags.dodgeGust || p.flags.dustDodge) {
    burst(p.x, p.y + 6, 16, p.flags.dodgeGust ? ["#bfe8e0", "#57c7b8"] : ["#e2c491", "#c9a06b"], 170, 0.5, 4);
    G.enemies.slice().forEach(function (e) {
      if (e.dead || e.state === "spawn") return;
      var d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d > 128 + e.r) return;
      var a = Math.atan2(e.y - p.y, e.x - p.x);
      if (p.flags.dodgeGust) {
        var mass = e.type === "boss" ? 0.12 : e.type === "brute" ? 0.45 : 1;
        e.kx += Math.cos(a) * 380 * mass; e.ky += Math.sin(a) * 380 * mass;
        if (p.flags.gustBurn) { e.burnT = Math.max(e.burnT || 0, 2.5); e.burnDps = Math.max(e.burnDps || 0, 9); }
      }
      if (p.flags.dustDodge) {
        e.slowT = Math.max(e.slowT || 0, p.flags.dustBlind ? 2.2 : 1.4);
        if (p.flags.dustBlind && e.state === "windup" && e.type !== "boss") {
          e.state = "recover"; e.stateT = Math.max(e.stateT, 0.7);
        }
      }
    });
    if (p.flags.dustDodge && familyCounts().poeira >= 4) gainCoins(1);
  }
  p.iframes = Math.max(p.iframes, BALANCE.player.dodgeIframes + (p.dodgeIframesAdd || 0));
  AudioSys.dodge();
  burst(p.x, p.y + 12, 8, ["#e2c491", "#c9a06b"], 70, 0.4, 4);
}
function damagePlayer(amount, fromAngle, source) {
  var p = G.player;
  if (p.dead || p.iframes > 0 || G.state !== "playing") return;
  /* Fase 4: golpe que conecta conta para secundárias (mesmo no escudo) */
  onPlayerHitMissions(source);
  if (source && source.buffT > 0) amount = Math.round(amount * 1.25); /* aura do Líder */
  if (typeof ecoPlayerDamageAdjust === "function") amount = ecoPlayerDamageAdjust(amount, source);
  var dmg = Math.max(1, Math.round(amount * (1 - p.armor)));
  if (p.shield > 0) {
    var absorbed = Math.min(p.shield, dmg);
    p.shield -= absorbed; dmg -= absorbed;
    floater(p.x, p.y - 44, "Escudo -" + absorbed, "#bfe8e0", 14);
    burst(p.x, p.y - 8, 8, ["#bfe8e0", "#57c7b8"], 100, 0.4, 3);
    if (dmg <= 0) {
      p.flash = 0.1; p.iframes = BALANCE.player.hurtIframes;
      p.shieldRegenT = 5;
      AudioSys.shieldHit();
      if (typeof padRumble === "function") padRumble("shield");
      if (typeof hudHurtFx === "function") hudHurtFx("shield", absorbed);
      updateHUD();
      return;
    }
  }
  p.hp -= dmg; p.flash = 0.18; p.iframes = BALANCE.player.hurtIframes;
  animHurt(p, fromAngle, 1);
  if (G.nodeStats) G.nodeStats.damageTaken += dmg;
  G.damageTakenTotal += dmg;
  p.shieldRegenT = 5;
  if (source && !source.dead && typeof source.hp === "number" &&
      p.mods && p.mods.thorns > 0) {
    var reflected = Math.max(1, Math.round(amount * p.mods.thorns));
    setTimeout(function () {
      if (G.state === "playing" && !source.dead)
        damageEnemy(source, reflected, fromAngle + Math.PI, 0, "thorns");
    }, 60);
  }
  p.kx += Math.cos(fromAngle) * 260; p.ky += Math.sin(fromAngle) * 260;
  addShake(4 + dmg * 0.22);
  var phs = SETTINGS.reducedFx ? 0.04 : 0.07;
  p.hitStopT = Math.max(p.hitStopT || 0, phs);
  if (source) source.hitStopT = Math.max(source.hitStopT || 0, phs);
  G.hitStop = Math.max(G.hitStop, phs);
  floater(p.x, p.y - 36, "-" + dmg, "#ff8a75", 19);
  burst(p.x, p.y, 10, ["#c93a2b", "#8e1f1f"], 120, 0.45, 4);
  AudioSys.hurt();
  if (typeof padRumble === "function") padRumble(p.hp <= 0 ? "death" : "hurt");
  fxHurt(amount, fromAngle);
  if (typeof hudHurtFx === "function") hudHurtFx("hurt", dmg);
  updateHUD();
  if (p.hp <= 0 && p.flags.revive && !p.reviveUsed) {
    p.reviveUsed = true;
    p.hp = Math.round(p.maxHp * 0.4);
    p.iframes = 2; p.shield = Math.max(p.shield, 30);
    showBanner("A ERVA-CIDREIRA SEGUROU!", "Você levanta com 40% da vida — uma vez só");
    AudioSys.bless(); fxHealWave();
    burst(p.x, p.y, 30, ["#7dd87d", "#ffd166", "#fff3dd"], 170, 0.8, 5);
    G.enemies.forEach(function (e) {
      var d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < 170) { var a = Math.atan2(e.y - p.y, e.x - p.x); e.kx += Math.cos(a) * 380; e.ky += Math.sin(a) * 380; }
    });
    updateHUD();
    return;
  }
  if (p.hp <= 0) {
    p.hp = 0; p.dead = true;
    if (p.anim) { p.anim.pop.reset(1.15); animSquashHold(p, -0.25, 0.3); }
    burst(p.x, p.y, 30, ["#c93a2b", "#ffe9c4", "#8e1f1f"], 170, 0.9, 5);
    setTimeout(function () { if (G.player.dead) endGame(false); }, 750);
  }
}
function damageEnemy(e, dmg, angle, step, source) {
  if (e && e.burrowed) return; /* escavador/chefe embaixo da terra */
  if (e.dead) return;
  if (e.bossKind === "carcRei" && (e.alt || 0) > 48 && source === "player" &&
      G.player.weapon !== "estilingue") {
    floater(e.x, e.y - (e.alt || 0) - 44, "Alto demais!", "#bfe8e0", 14);
    return;
  }
  if (e.type === "boss" && e.bossKind !== "touro" &&
      (e.mode === "landed" || e.mode === "recover")) dmg = Math.round(dmg * 1.5);
  step = step || 0;
  source = source || "player";
  /* armas temporárias: "temp" (tiro discreto) e "tempTick" (feixe
     contínuo) contam como jogador p/ combo/queimadura/empurrão, mas
     crítico e hit-stop não disparam a cada tick do laser */
  var byPlayer = source === "player" || source === "temp" ||
    source === "tempTick";
  var crit = false;
  if (byPlayer && source !== "tempTick" && G.player.mods &&
      Math.random() < G.player.mods.crit) {
    crit = true;
    dmg = Math.round(dmg * (1.7 + G.player.mods.critMultAdd));
    if (source === "player") AudioSys.crit(); /* área temporária: sem coro de críticos */
    floater(e.x, e.y - e.r - 40, "CRÍTICO!", "#ffd166", 16);
  }
  if (byPlayer && G.player.mods && G.player.mods.burnDps > 0) {
    var burnResist = e.ficha ? 1 - e.ficha.stats.statusResist : 1;
    e.burnT = Math.max(e.burnT || 0, (G.player.mods.burnDur || 2.5) * burnResist);
    e.burnDps = Math.max(e.burnDps || 0, G.player.mods.burnDps * G.player.mods.burnMult);
  }
  if (e.armorMult && e.armorMult < 1) dmg = Math.max(1, Math.round(dmg * e.armorMult));
  if (typeof ecoDamageAdjust === "function") {
    var ecoDmg = ecoDamageAdjust(e, dmg, angle, step, source);
    if (ecoDmg === null) return;
    dmg = ecoDmg;
  }
  e.hp -= dmg; e.flash = 0.14;
  animHurt(e, angle, e.type === "boss" ? 0.45 : 1);
  var killed = e.hp <= 0;
  /* knockback consistente: cão voa, brutamontes recua, chefe mal se mexe;
     o 3º golpe empurra 70% mais */
  var kbBase = e.type === "boss" ? (e.mode === "landed" || e.mode === "recover" ? 55 : 22)
    : (e.type === "brute" || e.type === "combat_robot" || e.type === "alien_commander") ? 95
    : (e.type === "boss_tita" || e.type === "boss_touro_alfa" || e.type === "zombie_colossus") ? 30
    : (e.type === "alien_tank" || e.type === "zombie_armored" || e.type === "mut_bull" ||
       e.type === "boss_imperador") ? 45
    : (e.type === "boar" || e.type === "horn") ? 130 : 170;
  if (e.elite === "armored") kbBase *= 0.35;
  var kb = kbBase * (step === 2 ? 1.7 : 1) * (byPlayer ? 1 : 0.45) *
    (byPlayer && G.player.mods ? G.player.mods.knockMult : 1) *
    (source === "tempTick" ? 0.1 : 1); /* feixe contínuo empurra de leve */
  e.kx += Math.cos(angle) * kb; e.ky += Math.sin(angle) * kb;
  damageFloater(e, dmg, step === 2 || crit, killed);
  burst(e.x, e.y, source === "tempTick" ? 2 : step === 2 ? 13 : 9,
    ["#c93a2b", "#8e1f1f", "#e2574c"], 135, 0.45, 4);
  /* Hit-stop por tier, só nos atores envolvidos (jogador + bicho atingido);
     o resto do mundo continua andando — congelar tudo punia quem estava
     cercado. Golpe comum ~45ms, 3º golpe ~85ms, morte 70–120ms. */
  var hs = source !== "player" ? 0
         : killed ? (e.type === "boss" ? 0.12 : e.type === "brute" ? 0.1 : 0.07)
         : step === 2 ? 0.085 : 0.045;
  if (e.type === "boss" && !killed) hs = Math.min(hs, 0.045);
  if (hs > 0) { /* hit-stop só quando o jogador bate */ }
  if (SETTINGS.reducedFx) hs *= 0.55;
  e.hitStopT = Math.max(e.hitStopT || 0, hs);
  G.player.hitStopT = Math.max(G.player.hitStopT || 0, hs);
  G.hitStop = Math.max(G.hitStop, hs); /* espelho p/ debug/testes */
  var hits = G.player.swingHits || 0;
  if (source === "player") addShake((killed ? (e.type === "boss" ? 12 : e.type === "brute" ? 4.5 : 3)
            : step === 2 ? 2.6 : 1.2) / (1 + hits * 0.6));
  /* vibração do controle: 3º golpe sente, morte de chefe/brutamontes mais */
  if (byPlayer && typeof padRumble === "function") {
    if (killed && (e.type === "boss" || e.type.indexOf("boss_") === 0 ||
        e.dynamicEventRole === "eventBoss")) padRumble("bossDown");
    else if (killed && (e.type === "brute" || e.elite)) padRumble("kill");
    else if (!killed && step === 2) padRumble("combo");
  }
  /* agressão recompensada com medida: só o 3º golpe do combo interrompe o
     preparo do bote/pancada — colar no bicho batendo sem esquivar apanha */
  if (!killed && byPlayer && e.state === "windup" && step === 2 && e.type !== "boss" && !e.ecoPoiseBlock) {
    e.state = "recover"; e.stateT = e.type === "dog" ? 0.35 : 0.5;
    e.atkCd = Math.max(e.atkCd, 0.65);
    floater(e.x, e.y - e.r - 34, "Interrompido!", "#57c7b8", 14);
  }
  /* Touro mutante: ao cair à fração declarada, divide em 2 menores em vez
     de morrer — só até maxGen e até o teto de touros vivos (provado em
     teste). Na última geração, ou com o teto cheio, morre normalmente. */
  if (e.type === "mut_bull" && !e.splitDone && e.gen < BULL_SPLIT.maxGen &&
      e.hp <= e.maxHp * BULL_SPLIT.splitFrac &&
      bullAliveCount() < BULL_SPLIT.maxAlive) {
    splitBull(e);
    return;
  }
  if (killed) {
    e.dead = true; G.kills++;
    if ((source === "temp" || source === "tempTick") && G.tempDirector)
      G.tempDirector.kills++;
    onEnemyKilledMissions(e, source);
    animCorpse(e); /* tomba/encolhe visualmente; gameplay já resolveu */
    if (typeof SAVE !== "undefined" && SAVE) SAVE.stats.kills++;
    if (source === "tornado") {
      G.tornadoKills++;
      if (typeof SAVE !== "undefined" && SAVE) {
        SAVE.stats.tornadoKills++;
        if (G.tornadoKills >= 5) unlockAchievement("vento_run");
        if (SAVE.stats.tornadoKills >= 25) unlockAchievement("vento_total");
      }
      if (G.player.mods && G.player.mods.tornadoCoin) {
        gainCoins(G.player.mods.tornadoCoin);
        floater(e.x, e.y - 44, "+" + G.player.mods.tornadoCoin + " moedas do vento", "#57c7b8", 13);
      }
    }
    var wasBurning = (e.burnT || 0) > 0;
    if (e.type !== "boss" && ((wasBurning && G.player.flags.burnExplode) ||
        (byPlayer && G.player.mods && Math.random() < G.player.mods.explodeChance))) {
      G.explosions.push({ x: e.x, y: e.y, t: 0.45, max: 0.45, r: 86, friendly: true });
      floater(e.x, e.y - 46, "EXPLODIU!", "#ff8a3d", 15);
    }
    if (e.elite) {
      G.eliteKills++;
      if (typeof SAVE !== "undefined" && SAVE) {
        SAVE.stats.elites++;
        if (SAVE.stats.elites >= 25) unlockAchievement("elites25");
      }
    }
    dropFromEnemy(e);
    if (typeof ecoOnDeath === "function") ecoOnDeath(e);
    if (e.elite === "explosive") { /* explode com telegrafia: saia do círculo! */
      G.explosions.push({ x: e.x, y: e.y, t: 0.75, max: 0.75, r: HORDE.explosionR });
      floater(e.x, e.y - 40, "VAI EXPLODIR!", "#ff8a3d", 16);
    }
    if (e.type === "zombie_explosive" && !e.fuseDone) {
      G.explosions.push({ x: e.x, y: e.y, t: 0.75, max: 0.75, r: 92,
        dmg: 16, enemyDmg: 30 });
      floater(e.x, e.y - 40, "☠ VAI EXPLODIR!", "#ff3b2f", 16);
    }
    if (e.dynamicEventRole === "eventBoss") onEventBossDeath(e);
    burst(e.x, e.y, e.type === "boss" ? 60 : 24,
      ["#c93a2b", "#8e1f1f", "#e2c491", "#5b3a22"], e.type === "boss" ? 230 : 160, 0.85, 5);
    AudioSys.hit(e.type, step);
    AudioSys.die(e.type);
    fxHit(e, angle, true);
    fxDeath(e);
    if (e.type === "boss") { ui.bossWrap.classList.add("hidden"); }
    if (e.isHuntTarget && G.mission) G.mission.targetDead = true;
    updateHUD();
  } else {
    if (source !== "tempTick") AudioSys.hit(e.type, step);
    fxHit(e, angle, false);
    if (e.dynamicEventRole === "eventBoss") checkEventBossPhase(e);
    if (e.type === "boss" && e.bossKind !== "touro") checkBossPhase(e);
    if (typeof ecoOnDamaged === "function") ecoOnDamaged(e);
    if (e.type === "boss" && e.bossKind === "touro" && !e.enraged && e.hp < e.maxHp * 0.35) {
      if (!G.bossTornadoFired) { G.bossTornadoFired = true; setTimeout(function () {
        if (G.state === "playing" && G.boss && !G.boss.dead) startTornado("whirl");
      }, 1400); }
      e.enraged = true; e.speed = 112;
      AudioSys.roar(); addShake(6);
      showBanner("O TOURO ENFURECEU!", "Investidas mais frequentes — fique de olho no chão");
      burst(e.x, e.y - 20, 26, ["#c93a2b", "#e2c491"], 150, 0.7, 5);
    }
  }
}

function dropFromEnemy(e) {
  if (e.type === "boss") return;
  var base = ENEMIES[e.type].coins;
  if (e.elite) {
    var n = base * HORDE.eliteCoinMult;
    for (var i = 0; i < n; i++)
      addPickup("coin", clampWorld(e.x + (Math.random() * 70 - 35), 16),
        clampWorldY(e.y + (Math.random() * 70 - 35), 16), 1);
    addPickup("heal", e.x, e.y, HORDE.healAmount);
    /* drop raro: elite tem 30% de largar um consumível de uso único */
    if (Math.random() < 0.30)
      addPickup("consumable", e.x + 26, e.y + 10,
        CONSUMABLE_IDS[Math.floor(Math.random() * CONSUMABLE_IDS.length)]);
    return;
  }
  if (Math.random() < 0.012)
    addPickup("consumable", e.x, e.y,
      CONSUMABLE_IDS[Math.floor(Math.random() * CONSUMABLE_IDS.length)]);
  if (Math.random() < HORDE.coinDropChance)
    addPickup("coin", e.x + (Math.random() * 36 - 18), e.y + (Math.random() * 36 - 18),
      base >= 4 ? 3 : base >= 2 ? 2 : 1);
  if (Math.random() < HORDE.healDropChance)
    addPickup("heal", e.x, e.y, HORDE.healAmount);
}
function updateExplosions(dt) {
  for (var i = G.explosions.length - 1; i >= 0; i--) {
    var ex = G.explosions[i];
    ex.t -= dt;
    if (ex.t > 0) continue;
    G.explosions.splice(i, 1);
    AudioSys.explosion();
    addShake(6);
    burst(ex.x, ex.y, 34, ["#ff8a3d", "#e06a1e", "#ffd166", "#5b3a22"], 220, 0.7, 6);
    fxDirt(ex.x, ex.y + 20, 0.8, false);
    var p = G.player;
    if (!ex.friendly && !p.dead && Math.hypot(p.x - ex.x, p.y - ex.y) < ex.r + p.r * 0.4)
      damagePlayer(ex.dmg || HORDE.explosionDmg, Math.atan2(p.y - ex.y, p.x - ex.x), null);
    G.enemies.slice().forEach(function (e) {
      if (!e.dead && (e.type !== "boss" || ex.bomb) &&
          Math.hypot(e.x - ex.x, e.y - ex.y) < ex.r + e.r * 0.4)
        damageEnemy(e, e.type === "boss"
          ? Math.round((ex.enemyDmg || HORDE.explosionEnemyDmg) * 0.6)
          : (ex.enemyDmg || HORDE.explosionEnemyDmg),
          Math.atan2(e.y - ex.y, e.x - ex.x), 0, "explosion");
    });
    /* bomba de pólvora derruba bloqueador e abre a passagem secreta */
    damageObstaclesInRadius(ex.x, ex.y, ex.r,
      ex.bomb ? CONSUMABLES.bomba.obstacleDmg : 90, ex.bomb ? "bomb" : "explosion");
  }
}

