"use strict";
/* ---- Alvo da caça: foge e chama reforço ---- */
function updateHuntTarget(e, dt, dist, ang) {
  var p = G.player;
  var pd = Math.hypot(p.x - e.x, p.y - e.y);
  var pang = Math.atan2(p.y - e.y, p.x - e.x);
  e.summonCd -= dt;
  if (e.state === "windup" && e.type === "horn") return false; /* soprando: lógica do tocador */
  if (e.summonCd <= 0 && G.mission && G.mission.kind === "hunt") {
    e.summonCd = 7;
    G.mission.calls++;
    G.queue = G.queue.concat(queueForBudget(5, G.chapter, 0.03));
    floater(e.x, e.y - e.r - 44, "O alvo chamou reforços!", "#ff9a3d", 15);
    AudioSys.horn();
  }
  if (pd < 250) {
    /* foge do jogador, contornando obstáculos; encurralar é a tática */
    e.facing = pang + Math.PI;
    steerMove(e, pang + Math.PI + Math.sin(G.time * 2.2 + e.phase) * 0.5, esp(e) * 1.08, dt);
    e.walk += dt * 13;
    return true;
  }
  return false;
}

/* ---- Chefes novos: fases a 66%/33% com comportamento novo ---- */
function checkBossPhase(e) {
  var frac = e.hp / e.maxHp;
  var phase = typeof ecoBossPhaseFor === "function"
    ? ecoBossPhaseFor(e, frac) : (frac <= 0.33 ? 3 : frac <= 0.66 ? 2 : 1);
  if (phase <= (e.bossPhase || 1)) return;
  e.bossPhase = phase;
  addShake(6);
  burst(e.x, e.y - 20, 30, ["#ffd166", "#c93a2b", "#e2c491"], 170, 0.8, 5);
  if (typeof ecoBossPhaseHook === "function") ecoBossPhaseHook(e, phase);
  if (BOSSES[e.bossKind] && BOSSES[e.bossKind].campaign) {
    campaignBossPhase(e, phase);
    return;
  }
  if (e.bossKind === "carcRei") {
    AudioSys.king();
    if (phase === 2) {
      showBanner("O CARCARÁ-REI CHAMA A REVOADA!", "Carcarás menores entram — ele pousa depois dos rasantes");
      for (var i = 0; i < 3; i++)
        spawnEnemy("carcara", { x: 500 + i * 300, y: 180 });
      e.mode = "circle"; e.modeT = 1.2;
    } else {
      showBanner("CÉU FECHADO!", "Chuva de penas telegrafada e rasantes mais rápidos");
      e.speed = 245;
      e.mode = "feather"; e.modeT = 0.9; e.featherZones = [];
    }
  } else if (e.bossKind === "boitata") {
    AudioSys.boitata();
    if (phase === 2) {
      showBanner("A BOITATÁ ACENDE O RASTRO!", "Baforada em cone — saia da frente da boca dela");
      e.mode = "breathTele"; e.modeT = 0.85;
    } else {
      showBanner("FOGO NA MATA!", "Ela avança duas vezes e deixa o chão queimando");
      e.speed = 148;
      for (var j = 0; j < 8; j++) {
        var a = j / 8 * Math.PI * 2;
        G.firePatches.push({ x: e.x + Math.cos(a) * 120, y: e.y + Math.sin(a) * 90,
          r: 30, life: 3.4, seed: Math.random() * 9 });
      }
      e.mode = "coil"; e.modeT = 0.7;
    }
  }
}
function updateKing(e, dt, dist, ang) {
  var p = G.player;
  e.modeT -= dt;
  if (e.mode === "circle") {
    e.alt = Math.min(82, e.alt + dt * 70);
    var want = dist > 300 ? ang : ang + e.orbitDir * 1.25;
    e.facing = want;
    e.x = clampWorld(e.x + Math.cos(want) * e.speed * dt, e.r);
    e.y = clampWorldY(e.y + Math.sin(want) * e.speed * dt, e.r);
    e.walk += dt * 9;
    e.orbitT -= dt;
    if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2.4; }
    if (e.modeT <= 0) {
      e.diveCount = e.bossPhase >= 3 ? 4 : 3;
      e.mode = "diveTele"; e.modeT = 0.62;
      e.diveX = p.x; e.diveY = p.y; e.lockAng = ang; e.facing = ang;
      AudioSys.king();
    }
    return;
  }
  if (e.mode === "diveTele") {
    e.alt = Math.max(42, e.alt - dt * 55);
    if (e.modeT > 0.24) { e.diveX = p.x; e.diveY = p.y; e.lockAng = ang; e.facing = ang; }
    if (e.modeT <= 0) {
      e.mode = "dive"; e.modeT = 0.58; e.chargeHit = false;
      e.chargeDx = Math.cos(e.lockAng); e.chargeDy = Math.sin(e.lockAng);
      AudioSys.screech();
    }
    return;
  }
  if (e.mode === "dive") {
    e.alt = Math.max(8, e.alt - dt * 130);
    e.x = clampWorld(e.x + e.chargeDx * 580 * dt, e.r);
    e.y = clampWorldY(e.y + e.chargeDy * 580 * dt, e.r);
    e.walk += dt * 16;
    if (!e.chargeHit && dist < e.r + p.r + 12) {
      e.chargeHit = true;
      damagePlayer(BOSSES.carcRei.diveDmg, Math.atan2(e.chargeDy, e.chargeDx), e);
    }
    if (e.modeT <= 0) {
      e.diveCount--;
      if (e.diveCount > 0) {
        e.mode = "diveTele"; e.modeT = e.bossPhase >= 3 ? 0.42 : 0.55;
        e.diveX = p.x; e.diveY = p.y; e.lockAng = Math.atan2(p.y - e.y, p.x - e.x);
      } else {
        /* pousa vulnerável: janela de punição com dano +50% */
        e.mode = "landed"; e.modeT = 2.8; e.alt = 0;
        floater(e.x, e.y - 70, "Pousou! Bata agora — dano +50%", "#ffd166", 16);
        burst(e.x, e.y + 16, 18, ["#c9a06b", "#e2c491"], 120, 0.55, 5);
        AudioSys.slam();
      }
    }
    return;
  }
  if (e.mode === "landed" || e.mode === "recover") {
    e.alt = 0;
    if (Math.random() < 0.3) burst(e.x, e.y - 30, 1, ["#e8dcc4"], 55, 0.45, 4);
    if (e.modeT <= 0) {
      if (e.bossPhase >= 2 && gameRandom() < 0.55) {
        e.mode = "feather"; e.modeT = 0.9; e.featherZones = [];
        showBanner("CHUVA DE PENAS!", "Saia dos círculos no chão");
      } else { e.mode = "circle"; e.modeT = 1.5; }
      AudioSys.king();
    }
    return;
  }
  if (e.mode === "feather") {
    e.alt = Math.min(92, e.alt + dt * 80);
    e.facing = ang;
    e.x = clampWorld(e.x + Math.cos(ang + e.orbitDir * 1.4) * 150 * dt, e.r);
    e.y = clampWorldY(e.y + Math.sin(ang + e.orbitDir * 1.4) * 150 * dt, e.r);
    if (!e.featherZones.length) {
      for (var i = 0; i < 6; i++) {
        var a = i / 6 * Math.PI * 2 + gameRandom() * 0.5;
        var rad = i === 0 ? 0 : 120 + gameRandom() * 130;
        e.featherZones.push({
          x: clampWorld(p.x + Math.cos(a) * rad, 50),
          y: clampWorldY(p.y + Math.sin(a) * rad, 50),
          r: 62, t: 0.95
        });
      }
    }
    var alive = false;
    e.featherZones.forEach(function (z) {
      z.t -= dt;
      if (z.t > 0) alive = true;
      else if (!z.hit) {
        z.hit = true;
        burst(z.x, z.y, 14, ["#e8dcc4", "#4a3a2c", "#c9a06b"], 130, 0.55, 5);
        if (Math.hypot(p.x - z.x, p.y - z.y) < z.r) damagePlayer(12, Math.atan2(p.y - z.y, p.x - z.x), e);
      }
    });
    if (!alive || e.modeT <= -0.4) { e.featherZones = []; e.mode = "circle"; e.modeT = 1.3; }
    return;
  }
  e.mode = "circle"; e.modeT = 1;
}
function updateBoitata(e, dt, dist, ang) {
  var p = G.player;
  updateBoitataChain(e, dt); /* corpo/cauda por cadeia de molas */
  e.modeT -= dt;
  e.trail = e.trail || [];
  e.trail.unshift({ x: e.x, y: e.y });
  if (e.trail.length > 90) e.trail.pop();
  /* rastro que queima nas fases 2–3 */
  if (e.bossPhase >= 2) {
    e.fireTrailT -= dt;
    if (e.fireTrailT <= 0) {
      e.fireTrailT = 0.42;
      G.firePatches.push({ x: e.x, y: e.y + 12, r: 30, life: 3.2, seed: Math.random() * 9 });
      while (G.firePatches.length > HORDE.fireTrailMax) G.firePatches.shift();
    }
  }
  if (e.mode === "coil") {
    if (e.modeT > 0.3) { e.lockAng = ang; e.facing = ang; }
    if (Math.random() < 0.6) burst(e.x, e.y + 18, 1, ["#ff8a3d", "#c9a06b"], 60, 0.4, 4);
    if (e.modeT <= 0) {
      e.mode = "lunge"; e.modeT = 0.5; e.chargeHit = false;
      e.chargeDx = Math.cos(e.lockAng); e.chargeDy = Math.sin(e.lockAng);
      AudioSys.boitata();
    }
    return;
  }
  if (e.mode === "lunge") {
    moveEntity(e, e.chargeDx * 560 * dt, e.chargeDy * 560 * dt);
    e.walk += dt * 18;
    if (!e.chargeHit && dist < e.r + p.r + 10) {
      e.chargeHit = true;
      damagePlayer(BOSSES.boitata.lungeDmg, Math.atan2(e.chargeDy, e.chargeDx), e);
    }
    if (e.modeT <= 0) {
      if (e.bossPhase >= 3 && !e.secondLunge) {
        e.secondLunge = true;
        e.mode = "coil"; e.modeT = 0.5;
      } else {
        e.secondLunge = false;
        e.mode = "recover"; e.modeT = 1.7;
        floater(e.x, e.y - 72, "Ela enrolou — bata agora, dano +50%", "#ffd166", 15);
      }
    }
    return;
  }
  if (e.mode === "breathTele") {
    if (e.modeT > 0.3) { e.lockAng = ang; e.facing = ang; }
    if (e.modeT <= 0) { e.mode = "breath"; e.modeT = 0.85; e.breathT = 0; AudioSys.boitata(); }
    return;
  }
  if (e.mode === "breath") {
    e.breathT -= dt;
    var coneLen = 300, coneHalf = 0.42;
    if (e.breathT <= 0) {
      e.breathT = 0.14;
      var spread = (gameRandom() - 0.5) * coneHalf * 2;
      var d = 70 + gameRandom() * (coneLen - 70);
      G.firePatches.push({
        x: clampWorld(e.x + Math.cos(e.lockAng + spread) * d, 30),
        y: clampWorldY(e.y + Math.sin(e.lockAng + spread) * d, 30),
        r: 30, life: 2.8, seed: Math.random() * 9
      });
      while (G.firePatches.length > HORDE.fireTrailMax) G.firePatches.shift();
      burst(e.x + Math.cos(e.lockAng) * 44, e.y - 18 + Math.sin(e.lockAng) * 44,
        5, ["#ff8a3d", "#ffd166", "#e06a1e"], 150, 0.45, 5);
    }
    if (dist < coneLen && Math.abs(angleDiff(ang, e.lockAng)) < coneHalf && p.fireCd <= 0) {
      p.fireCd = 0.8;
      var saved = p.iframes; p.iframes = 0;
      damagePlayer(BOSSES.boitata.breathDmg, e.lockAng, e);
      p.iframes = Math.max(p.iframes, Math.min(saved, 0.25));
    }
    if (e.modeT <= 0) { e.mode = "recover"; e.modeT = 1.5; }
    return;
  }
  if (e.mode === "recover") {
    if (e.modeT <= 0) e.mode = "chase";
    return;
  }
  /* perseguição serpenteando */
  e.facing = ang;
  var slither = Math.sin(G.time * 4.2 + e.phase) * 0.55;
  steerMove(e, ang + slither, e.speed, dt);
  e.walk += dt * 11;
  e.chargeCd -= dt;
  if (dist > 170 && dist < 460 && e.chargeCd <= 0) {
    e.chargeCd = e.bossPhase >= 3 ? 2.6 : 3.4;
    if (e.bossPhase >= 2 && gameRandom() < 0.5) { e.mode = "breathTele"; e.modeT = 0.8; }
    else { e.mode = "coil"; e.modeT = 0.72; }
    e.lockAng = ang;
  } else if (dist < e.atkRange + p.r && e.atkCd <= 0) {
    e.atkCd = e.cdMax;
    damagePlayer(e.dmg, ang, e);
    addShake(4); AudioSys.slam();
  }
}

/* ---- Desenho Fase 4: defesa, carroça, saída, chefes ---- */
function drawMissionGround() {
  if (G.exitZone) {
    var z = G.exitZone, pulse = 1 + Math.sin(G.time * 5) * 0.06;
    ctx.fillStyle = "rgba(125,216,125,.20)";
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r * pulse, z.r * 0.55 * pulse, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(125,216,125,.95)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r * pulse, z.r * 0.55 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    label(z.x, z.y - z.r * 0.55 - 18, "SAÍDA →");
    R(z.x + 42, z.y - 72, 8, 78, "#5b3a22");
    R(z.x + 50, z.y - 72, 42, 26, "#1f6f66");
    ctx.fillStyle = "#ffe9c4"; ctx.font = "800 17px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("→", z.x + 71, z.y - 53);
  }
  if (G.escort && G.mission && G.mission.kind === "escort") {
    ctx.strokeStyle = "rgba(255,233,196,.55)"; ctx.lineWidth = 4; ctx.setLineDash([14, 12]);
    ctx.beginPath(); ctx.moveTo(G.escort.x + 50, 600); ctx.lineTo(1320, 600); ctx.stroke();
    ctx.setLineDash([]);
    label(1320, 520, "Destino da carroça");
  }
}
function defenseHpBar(d) {
  var w = 104;
  R(d.x - w / 2 - 2, d.y - d.r - 34, w + 4, 11, "rgba(13,7,4,.88)");
  R(d.x - w / 2, d.y - d.r - 32, w * Math.max(0, d.hp / d.maxHp), 7, "#57c7b8");
  label(d.x, d.y - d.r - 44, d.name);
}
function drawDefense(d) {
  shadow(d.x, d.y + d.r * 0.7, d.r + 14);
  FLASH_ENT = d;
  if (d.kind === "gate") {
    R(d.x - 58, d.y - 58, 14, 104, C("#5b3a22")); R(d.x + 44, d.y - 58, 14, 104, C("#5b3a22"));
    for (var i = 0; i < 5; i++) R(d.x - 44 + i * 19, d.y - 34, 13, 72, C(i % 2 ? "#8a5f34" : "#75502c"));
    R(d.x - 58, d.y - 44, 116, 12, C("#6b4426")); R(d.x - 58, d.y + 18, 116, 12, C("#6b4426"));
    R(d.x - 66, d.y - 76, 132, 16, C("#1f6f66"));
    ctx.fillStyle = "#ffe9c4"; ctx.font = "800 13px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("PONTE", d.x, d.y - 64);
  } else {
    for (var s2 = -1; s2 <= 1; s2++) {
      var x = d.x + s2 * 62;
      R(x - 30, d.y - 6, 60, 44, C("#7a4f2c"));
      R(x - 30, d.y - 6, 60, 9, C("#96693b"));
      for (var gi = 0; gi < 4; gi++)
        R(x - 22 + gi * 14, d.y - 18 + (gi % 2) * 4, 11, 10,
          C(["#d63a2f", "#e8a13a", "#6d9a3e", "#d96b8a"][gi]));
      for (var si = 0; si < 4; si++)
        R(x - 34 + si * 17, d.y - 44, 17, 28, C(si % 2 ? "#f0e2c8" : "#b93a2b"));
      R(x - 34, d.y - 48, 68, 6, C("#6b4426"));
    }
  }
  defenseHpBar(d);
}
function drawEscort(cart) {
  shadow(cart.x, cart.y + 30, 58);
  FLASH_ENT = cart;
  var bob = cart.moving ? Math.abs(Math.sin(cart.walk)) * 2.5 : 0;
  /* boi puxando */
  ctx.save(); ctx.translate(Math.round(cart.x + 74), Math.round(cart.y + 6));
  R(-34, -24 - bob, 62, 34, C("#8a6a4e")); R(-34, -24 - bob, 62, 10, C("#9c7d5c"));
  R(24, -30 - bob, 26, 26, C("#9c7d5c")); R(42, -18 - bob, 14, 14, C("#b08d66"));
  ctx.strokeStyle = C("#f0e2c8"); ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(28, -30 - bob); ctx.quadraticCurveTo(20, -46 - bob, 30, -52 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(44, -30 - bob); ctx.quadraticCurveTo(52, -46 - bob, 62, -48 - bob); ctx.stroke();
  R(34, -22 - bob, 5, 5, "#241a10");
  var trot = cart.moving ? Math.sin(cart.walk) * 6 : 0;
  R(-28 + trot * 0.5, 8, 9, 20, C("#75573f")); R(14 - trot * 0.5, 8, 9, 20, C("#75573f"));
  ctx.restore();
  /* carroça com carga e Dona Cida na boleia */
  R(cart.x - 62, cart.y - 34 - bob, 104, 52, C("#8a5f34"));
  R(cart.x - 62, cart.y - 34 - bob, 104, 10, C("#a97744"));
  R(cart.x - 52, cart.y - 58 - bob, 34, 26, C("#c9a06b"));
  R(cart.x - 12, cart.y - 54 - bob, 30, 22, C("#b98d58"));
  R(cart.x - 44, cart.y - 66 - bob, 18, 12, C("#57c7b8"));
  var wheelA = cart.moving ? cart.walk : 0;
  [-38, 24].forEach(function (ox) {
    ctx.strokeStyle = C("#5b3a22"); ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cart.x + ox, cart.y + 24, 19, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    for (var sp = 0; sp < 3; sp++) {
      var a = wheelA + sp * Math.PI / 3;
      ctx.beginPath();
      ctx.moveTo(cart.x + ox - Math.cos(a) * 17, cart.y + 24 - Math.sin(a) * 17);
      ctx.lineTo(cart.x + ox + Math.cos(a) * 17, cart.y + 24 + Math.sin(a) * 17);
      ctx.stroke();
    }
  });
  R(cart.x + 30, cart.y - 62 - bob, 22, 30, C("#5a4a8a"));
  R(cart.x + 33, cart.y - 80 - bob, 16, 16, C("#c98a5e"));
  R(cart.x + 32, cart.y - 85 - bob, 18, 7, C("#cfcfcf"));
  defenseHpBar(cart);
}
function drawKing(e) {
  shadow(e.x, e.y + 18, e.mode === "dive" ? 42 : 34);
  if (e.mode === "diveTele" || e.mode === "dive") {
    ctx.save(); ctx.translate(e.x, e.y + 12); ctx.rotate(e.lockAng);
    ctx.fillStyle = "rgba(214,58,47,.20)";
    ctx.fillRect(16, -34, 420, 68);
    ctx.strokeStyle = "rgba(255,120,100,.9)"; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
    ctx.strokeRect(16, -34, 420, 68); ctx.setLineDash([]);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,120,100,.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(e.diveX, e.diveY + 12, 34, 16, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (e.featherZones) e.featherZones.forEach(function (z) {
    var prog = 1 - Math.max(0, z.t) / 0.95;
    ctx.fillStyle = "rgba(214,58,47," + (0.14 + prog * 0.22) + ")";
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#e8dcc4"; ctx.font = "800 20px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("🪶", z.x, z.y - 30 + prog * 34);
  });
  var alt = e.alt || 0;
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y - alt)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.5;
  ctx.scale((Math.cos(e.facing) < 0 ? -1 : 1) * 1.55, 1.55);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1.55, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); if (e.mode === "landed") label(e.x, e.y - 86, "Pousado — vulnerável!"); return; }
  var flap = Math.sin(e.walk * 1.6) * (e.mode === "dive" ? 3 : e.mode === "landed" ? 1 : 11);
  R(-34, -15 - flap, 34, 10, C("#3a2c20")); R(-40, -11 - flap, 14, 8, C("#2a2018"));
  R(2, -17 - flap * 0.7, 34, 10, C("#4a3a2c")); R(30, -13 - flap * 0.7, 14, 8, C("#3a2c20"));
  R(-18, -11, 38, 19, C("#5a4634")); R(-18, -11, 38, 7, C("#6b5138"));
  R(-32, -7, 16, 9, C("#241a10"));
  R(16, -18, 17, 16, C("#f0e2c8")); R(16, -18, 17, 7, C("#241a10"));
  R(31, -11, 13, 7, C("#e8a13a")); R(40, -7, 6, 6, C("#c97e1e"));
  R(24, -10, 5, 5, e.mode === "diveTele" ? "#ff3b2f" : "#241a10");
  /* coroa de penas douradas */
  R(17, -27, 5, 10, C("#ffd166")); R(23, -31, 5, 14, C("#e8a13a")); R(29, -27, 5, 10, C("#ffd166"));
  R(-5, 6, 6, 11, C("#e8a13a")); R(7, 6, 6, 11, C("#e8a13a"));
  ctx.restore();
  if (e.mode === "landed") label(e.x, e.y - 86, "Pousado — vulnerável!");
}
function drawBoitata(e) {
  if (e.mode === "coil") {
    ctx.save(); ctx.translate(e.x, e.y + 10); ctx.rotate(e.lockAng);
    ctx.fillStyle = "rgba(255,110,40,.20)";
    ctx.fillRect(18, -30, 340, 60);
    ctx.strokeStyle = "rgba(255,150,80,.95)"; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
    ctx.strokeRect(18, -30, 340, 60); ctx.setLineDash([]);
    ctx.restore();
  }
  if (e.mode === "breathTele" || e.mode === "breath") {
    ctx.save(); ctx.translate(e.x, e.y - 8); ctx.rotate(e.lockAng);
    ctx.fillStyle = e.mode === "breath" ? "rgba(255,110,40,.30)" : "rgba(255,110,40,.16)";
    ctx.beginPath(); ctx.moveTo(24, 0);
    ctx.lineTo(24 + 300, -300 * 0.42); ctx.lineTo(24 + 300, 300 * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,150,80,.9)"; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  /* corpo por cadeia de molas: segmentos seguem a cabeça com atraso
     elástico e ondulação; chama inclina com a velocidade do segmento */
  if (!enemySpriteReady(e)) {
  var chain = boitataChainEnsure(e);
  for (var i = chain.length - 1; i >= 0; i--) {
    var seg = chain[i], f = i / chain.length;
    var r = 26 * (1 - f * 0.64);
    shadow(seg.x, seg.y + 14, r);
    ctx.fillStyle = "rgba(13,7,4,.4)";
    ctx.beginPath(); ctx.ellipse(seg.x, seg.y, r + 3, (r + 3) * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = e.flash > 0 ? flashColor() : (i % 2 === 0 ? "#a33a14" : "#7a2c14");
    ctx.beginPath(); ctx.ellipse(seg.x, seg.y, r, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 2 === 0 ? "#ff8a3d" : "#c94e1e";
    ctx.beginPath(); ctx.ellipse(seg.x, seg.y - r * 0.32, r * 0.72, r * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    if (Math.sin(G.time * 14 + i * 1.7) > 0.1) {
      var lean = Math.max(-9, Math.min(9, (seg.vx || 0) * 0.045));
      R(seg.x - 3 + lean, seg.y - r - 10, 7, 12, "#ffd166");
      R(seg.x - 1 + lean * 1.3, seg.y - r - 15, 4, 7, "#ff8a3d");
    }
  }
  }
  shadow(e.x, e.y + 18, 38);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.5;
  ctx.scale(Math.cos(e.facing) < 0 ? -1 : 1, 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); if (e.mode === "recover") label(e.x, e.y - 82, "Enrolada — vulnerável!"); return; }
  var coil = e.mode === "coil" ? 7 : 0;
  R(-30 + coil, -24, 58, 42, C("#8e3b1a"));
  R(-30 + coil, -24, 58, 13, C("#b94a1e"));
  R(20, -20, 34, 30, C("#a33a14"));
  R(44, -10, 20, 16, C("#c94e1e"));
  R(58, -6, 7, 7, C("#241a10"));
  R(34, -14, 7, 7, "#ffd166");
  R(30, -22, 13, 5, C("#5c1e0e"));
  for (var fi = 0; fi < 5; fi++) {
    var fh = 13 + Math.sin(G.time * 16 + fi * 1.8) * 6;
    R(-24 + fi * 13, -24 - fh, 8, fh, fi % 2 ? C("#ff8a3d") : C("#ffd166"));
  }
  if (e.mode === "breath" || e.mode === "breathTele") {
    R(52, 2, 20, 6, C("#5c1e0e"));
    R(56, 7, 5, 9, "#ffffff"); R(66, 7, 5, 9, "#ffffff");
  }
  ctx.restore();
  if (e.mode === "recover") label(e.x, e.y - 82, "Enrolada — vulnerável!");
}

/* ---- Teclado do mapa/escolhas ---- */
function phase4Key(k, ev) {
  if (!G) return false;
  if (G.state === "map") {
    if (k === "escape") { goToMenu(); return true; }
    var avail = G.run.available.map(nodeById).filter(Boolean);
    if (k === "arrowleft" || k === "a") { mapSelIdx = (mapSelIdx + avail.length - 1) % avail.length; renderMap(); return true; }
    if (k === "arrowright" || k === "d") { mapSelIdx = (mapSelIdx + 1) % avail.length; renderMap(); return true; }
    if (k === "enter" || k === " ") {
      if (avail[mapSelIdx]) chooseNode(avail[mapSelIdx].id);
      return true;
    }
    if (k >= "1" && k <= "9" && avail[+k - 1]) { chooseNode(avail[+k - 1].id); return true; }
    return false;
  }
  if (G.state === "choice" && k >= "1" && k <= "3") {
    var btns = $("choiceGrid").querySelectorAll("button:not(:disabled)");
    if (btns[+k - 1]) { btns[+k - 1].click(); return true; }
  }
  if (G.state === "result" && (k === "enter" || k === " ")) {
    $("resultContinueBtn").click();
    return true;
  }
  return false;
}
$("choiceContinueBtn").addEventListener("click", function () {});
