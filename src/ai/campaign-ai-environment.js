/* ---- layout de obstáculos/destrutíveis por bioma ---- */
function buildCampaignWorld(idx, node) {
  var m = campaignMap(idx);
  if (!m) return;
  var bossNode = node && (node.type === "boss" || node.type === "miniboss");
  var extra = { c1: m.prop, c2: m.prop2, c3: m.accent };
  function P(type, x, y, w, h) { return addOb(type, x, y, w, h, extra); }
  var main = m.propType, second = m.propType2;
  if (bossNode) {
    /* arena do chefe: anel de estruturas destrutíveis ao redor do centro */
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2 + idx * 0.2;
      var x = 800 + Math.cos(a) * 430 - 35, y = 600 + Math.sin(a) * 330 - 35;
      P(i % 2 ? second : main, x, y, 70, 70);
    }
    P("crate", 430, 300, 44, 44); P("crate", 1130, 860, 44, 44);
    P(second === "depot" || second === "crystal" ? second : "barrel", 1130, 300, 40, 40);
    P("barrel", 430, 860, 36, 36);
  } else {
    var pattern = idx % 5;
    if (pattern === 0) { /* cruz com passagens */
      P(main, 380, 560, 240, 44); P(main, 980, 560, 240, 44);
      P(main, 778, 240, 44, 220); P(main, 778, 760, 44, 220);
      P(second, 300, 260, 64, 64); P(second, 1236, 260, 64, 64);
      P(second, 300, 880, 64, 64); P(second, 1236, 880, 64, 64);
    } else if (pattern === 1) { /* anel de pilares/coberturas */
      for (var j = 0; j < 8; j++) {
        var a2 = j / 8 * Math.PI * 2 + 0.4;
        P(j % 2 ? second : main, 800 + Math.cos(a2) * 380 - 32,
          600 + Math.sin(a2) * 300 - 32, 64, 64);
      }
      P(main, 240, 240, 120, 40); P(main, 1240, 920, 120, 40);
    } else if (pattern === 2) { /* corredores alternados */
      P(main, 430, 180, 46, 420); P(main, 430, 820, 46, 260);
      P(main, 1124, 180, 46, 260); P(main, 1124, 600, 46, 420);
      P(second, 740, 330, 120, 52); P(second, 740, 820, 120, 52);
      P("crate", 640, 560, 44, 44); P("crate", 920, 560, 44, 44);
    } else if (pattern === 3) { /* espalhado (semente do mapa) */
      for (var k = 0; k < 10; k++) {
        var sx = 220 + seeded(idx * 31 + k * 7) * 1160;
        var sy = 200 + seeded(idx * 17 + k * 11) * 800;
        if (Math.hypot(sx - 800, sy - 600) < 170) continue;
        P(k % 3 === 2 ? second : main, sx, sy, k % 2 ? 84 : 56, k % 2 ? 48 : 64);
      }
    } else { /* fortaleza em U */
      P(main, 360, 300, 880, 46); P(main, 360, 300, 46, 420);
      P(main, 1194, 300, 46, 420); P(second, 620, 560, 64, 64);
      P(second, 916, 560, 64, 64); P(main, 560, 920, 480, 46);
    }
    P("crate", 520, 430, 44, 44); P("crate", 1036, 740, 44, 44);
    P(second === "depot" || second === "crystal" ? second : "barrel", 700, 470, 40, 40);
    P("barrel", 866, 700, 36, 36);
    if (idx === 1) { P("depot", 300, 560, 72, 72); P("depot", 1230, 560, 72, 72); }
  }
  /* perigos persistentes do bioma (zonas seguras mudam de verdade) */
  if (typeof G !== "undefined" && G) {
    G.hazards = []; G.debris = [];
    if (m.mech === "lava") {
      addHazard(520, 600, 95, "lava", 9999, 9); addHazard(1080, 600, 95, "lava", 9999, 9);
      addHazard(800, 300, 75, "lava", 9999, 9);
    } else if (m.mech === "gas") {
      addHazard(520, 480, 100, "acid", 9999, 7); addHazard(1080, 720, 100, "acid", 9999, 7);
    } else if (m.mech === "avalanche") {
      addHazard(600, 600, 150, "ice", 9999, 0); addHazard(1020, 420, 120, "ice", 9999, 0);
    } else if (m.mech === "current") {
      addHazard(800, 420, 190, "current", 9999, 0); addHazard(800, 820, 190, "current", 9999, 0);
    } else if (m.mech === "conveyor") {
      addHazard(800, 470, 210, "conveyor", 9999, 0); addHazard(800, 740, 210, "conveyor", 9999, 0);
    } else if (m.mech === "portal") {
      addHazard(330, 600, 52, "portalA", 9999, 0); addHazard(1270, 600, 52, "portalB", 9999, 0);
    }
    G.env = { mech: m.mech, mapIdx: idx, t: 7, zones: [], gustT: 0,
      gustDir: 1, rock: null, shrinkR: 900, portalCd: 0, announced: false };
  }
}

/* ---- IA por arquétipo (45 inimigos exclusivos) ---- */
function archSound(e) {
  var fam = e.def.shape;
  if (fam === "machine") AudioSys.servoCue();
  else if (fam === "ghost") AudioSys.layered([
    { k: "hum", role: "body", f: 880, f2: 440, dur: 0.2, vol: 0.04 }], 1);
  else if (fam === "flyer" || fam === "dino") AudioSys.screech();
  else AudioSys.grunt();
}
function updateArchEnemy(e, dt, dist, ang) {
  var p = G.player, tgt = enemyTarget(e), def = e.def;
  var arch = def.arch;
  if (def.trait === "trail" && e.state !== "spawn") {
    e.fireTrailT -= dt;
    if (e.fireTrailT <= 0) {
      e.fireTrailT = 0.34;
      addHazard(e.x, e.y + 10, 30, def.mapIdx === 10 ? "acid" : "fire", 2.6, 5);
    }
  }
  if (def.trait === "aura") {
    e.auraT -= dt;
    if (e.auraT <= 0) {
      e.auraT = 0.4;
      G.enemies.forEach(function (o) {
        if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 170) o.buffT = 0.55;
      });
    }
  }
  if (def.trait === "blink" && e.state === "chase" && dist > 260 && dist < 520 &&
      e.atkCd <= 0) {
    burst(e.x, e.y - 10, 12, [def.colors[3], def.colors[2]], 110, 0.4, 4);
    var ba = ang + (Math.random() < 0.5 ? 0.7 : -0.7);
    e.x = clampWorld(tgt.x + Math.cos(ba) * 130, 24);
    e.y = clampWorldY(tgt.y + Math.sin(ba) * 130, 24);
    burst(e.x, e.y - 10, 12, [def.colors[3], def.colors[2]], 110, 0.4, 4);
    e.atkCd = 2.6; archSound(e);
    return;
  }
  if (arch === "exploder") {
    if (e.state === "windup") {
      e.stateT -= dt;
      if (Math.random() < 0.7) burst(e.x, e.y - e.r, 2, [def.colors[2], "#ffd166"], 70, 0.3, 4);
      if (e.stateT <= 0) {
        e.dead = true; e.fuseDone = true;
        AudioSys.explosion(); addShake(5);
        burst(e.x, e.y, 34, [def.colors[2], "#ff8a3d", "#ffd166"], 220, 0.7, 6);
        addHazard(e.x, e.y, 62, "fire", 2.4, 6);
        if (dist < 105 + p.r * 0.4) damagePlayer(e.dmg, ang, e);
        damageObstaclesInRadius(e.x, e.y, 95, 80, e);
        G.enemies.slice().forEach(function (o) {
          if (o !== e && !o.dead && o.type !== "boss" &&
              Math.hypot(o.x - e.x, o.y - e.y) < 95)
            damageEnemy(o, 30, Math.atan2(o.y - e.y, o.x - e.x), 0, "explosion");
        });
      }
      return;
    }
    e.facing = ang;
    if (dist < e.atkRange + tgt.r && e.state === "chase") {
      e.state = "windup"; e.stateT = e.windupMax; archSound(e); return;
    }
    steerMove(e, ang + Math.sin(G.time * 3 + e.phase) * 0.25, esp(e), dt);
    e.walk += dt * 15;
    return;
  }
  if (arch === "shooter" || arch === "summoner") {
    e.facing = ang;
    if (e.state === "windup") {
      if (e.stateT > e.windupMax * 0.3) e.lockAng = ang;
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "recover"; e.stateT = 0.45; e.atkCd = e.cdMax;
        archSound(e);
        if (arch === "summoner") {
          var m = campaignMap(def.mapIdx);
          var alive = G.enemies.filter(function (o) { return !o.dead; }).length;
          for (var si = 0; si < 2 && alive < HORDE.maxAlive; si++) {
            var sa = Math.random() * Math.PI * 2;
            spawnEnemy(m.enemyIds[si % 2], {
              x: clampWorld(e.x + Math.cos(sa) * 90, 24),
              y: clampWorldY(e.y + Math.sin(sa) * 90, 24) });
            alive++;
          }
          floater(e.x, e.y - e.r - 30, "✦ " + def.name + " chama reforço!",
            def.colors[3], 14);
        } else {
          var shots = def.mapIdx >= 10 ? 2 : 1;
          for (var qi = 0; qi < shots; qi++) {
            var qa = e.lockAng + (qi - (shots - 1) / 2) * 0.14;
            G.projectiles.push({ x: e.x + Math.cos(qa) * 20,
              y: e.y - 14 + Math.sin(qa) * 20,
              vx: Math.cos(qa) * 360, vy: Math.sin(qa) * 360,
              dmg: e.dmg, life: 1.7, source: e, targetKind: e.targetKind,
              kind: def.shape === "machine" || def.shape === "ghost" ? "plasma" : "stone" });
          }
        }
      }
      return;
    }
    var keepNear = arch === "summoner" ? 250 : 230, keepFar = arch === "summoner" ? 390 : 360;
    if (dist < keepNear) steerMove(e, ang + Math.PI, esp(e), dt);
    else if (dist > keepFar) steerMove(e, ang, esp(e), dt);
    else steerMove(e, ang + e.orbitDir * Math.PI / 2, esp(e) * 0.55, dt);
    e.walk += dt * 11;
    e.orbitT -= dt;
    if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2 + Math.random() * 2; }
    if (dist < 430 && dist > 110 && e.atkCd <= 0 &&
        !lineBlocked(e.x, e.y, tgt.x, tgt.y, 5)) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    }
    return;
  }
  if (arch === "flyer") {
    if (e.state === "windup") {
      e.stateT -= dt;
      e.alt = Math.max(26, (e.alt || 46) - dt * 40);
      if (e.stateT > e.windupMax * 0.35) { e.lockAng = ang; e.facing = ang; }
      if (e.stateT <= 0) {
        e.state = "strike"; e.stateT = 0.6; e.strikeHit = false;
        e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
        archSound(e);
      }
      return;
    }
    if (e.state === "strike") {
      e.stateT -= dt;
      e.alt = Math.max(6, (e.alt || 46) - dt * 90);
      e.x = clampWorld(e.x + e.strikeDx * 530 * dt, e.r);
      e.y = clampWorldY(e.y + e.strikeDy * 530 * dt, e.r);
      e.walk += dt * 16;
      if (!e.strikeHit && dist < e.r + tgt.r + 12) {
        e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng);
      }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.7; e.atkCd = e.cdMax; }
      return;
    }
    e.alt = Math.min(50, (e.alt || 46) + dt * 55);
    e.facing = ang;
    var want = dist > 260 ? ang : dist < 170 ? ang + Math.PI * 0.8
      : ang + e.orbitDir * 1.15;
    e.x = clampWorld(e.x + Math.cos(want) * esp(e) * dt, e.r);
    e.y = clampWorldY(e.y + Math.sin(want) * esp(e) * dt, e.r);
    e.walk += dt * 10;
    e.orbitT -= dt;
    if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2.4 + Math.random() * 2; }
    if (dist > 120 && dist < 350 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    }
    return;
  }
  if (arch === "burrower") {
    if (e.mode === "under") {
      e.modeT -= dt;
      e.burrowed = true;
      if (Math.random() < 0.5)
        burst(e.x, e.y + 8, 2, [def.colors[1], def.colors[0]], 60, 0.4, 4);
      if (e.modeT <= 0) {
        e.mode = "emergeTele"; e.modeT = 0.65;
        e.diveX = tgt.x; e.diveY = tgt.y;
      }
      return;
    }
    if (e.mode === "emergeTele") {
      e.modeT -= dt;
      if (e.modeT > 0.25) { e.diveX = tgt.x; e.diveY = tgt.y; }
      if (e.modeT <= 0) {
        e.burrowed = false; e.mode = "chase";
        e.x = clampWorld(e.diveX, 24); e.y = clampWorldY(e.diveY, 24);
        burst(e.x, e.y, 26, [def.colors[1], def.colors[0], def.colors[2]], 170, 0.6, 5);
        addShake(4); archSound(e);
        if (Math.hypot(p.x - e.x, p.y - e.y) < 78 + p.r * 0.4)
          damagePlayer(e.dmg + 3, Math.atan2(p.y - e.y, p.x - e.x), e);
        damageObstaclesInRadius(e.x, e.y, 80, 60, e);
        e.state = "recover"; e.stateT = 0.6; e.atkCd = e.cdMax;
      }
      return;
    }
    e.facing = ang;
    if (dist > 220 && dist < 560 && e.atkCd <= 0) {
      e.mode = "under"; e.modeT = 1.1; archSound(e); return;
    }
    if (e.state === "windup") {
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
      moveEntity(e, e.strikeDx * 420 * dt, e.strikeDy * 420 * dt);
      if (!e.strikeHit && dist < e.r + tgt.r + 10) {
        e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng);
      }
      if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.5; e.atkCd = e.cdMax; }
      return;
    }
    if (dist < e.atkRange + tgt.r && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    steerMove(e, ang, esp(e), dt); e.walk += dt * 13;
    return;
  }
  if (arch === "charger" || arch === "tank") {
    if (e.mode === "telegraph") {
      e.modeT -= dt;
      if (e.modeT > 0.3) { e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang); e.facing = ang; }
      if (Math.random() < 0.6) burst(e.x - e.chargeDx * 24, e.y + 18, 2, [def.colors[1]], 60, 0.4, 4);
      if (e.modeT <= 0) {
        e.mode = "charge"; e.modeT = 0.55; e.chargeHit = false; archSound(e);
      }
      return;
    }
    if (e.mode === "charge") {
      e.modeT -= dt;
      e.hitWall = false;
      moveEntity(e, e.chargeDx * (arch === "tank" ? 400 : 510) * dt,
        e.chargeDy * (arch === "tank" ? 400 : 510) * dt);
      e.walk += dt * 17;
      smashObstacles(e, arch === "tank" ? 130 : 75, 14);
      if (!e.chargeHit && dist < e.r + tgt.r + 8) {
        e.chargeHit = true; hitTarget(e, e.dmg + 4, Math.atan2(e.chargeDy, e.chargeDx));
      }
      if (e.hitWall || e.modeT <= 0) {
        e.mode = "stunned"; e.modeT = e.hitWall ? 1.0 : 0.5; e.atkCd = e.cdMax;
        if (e.hitWall) { addShake(4); AudioSys.slam(); }
      }
      return;
    }
    if (e.mode === "stunned") {
      e.modeT -= dt;
      if (e.modeT <= 0) e.mode = "chase";
      return;
    }
    e.facing = ang;
    if (e.state === "windup") { /* pancada em área telegrafada */
      if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
      e.stateT -= dt;
      if (e.stateT <= 0) {
        e.state = "recover"; e.stateT = 0.65; e.atkCd = e.cdMax;
        AudioSys.slam(); addShake(dist < 300 ? 6 : 2);
        burst(e.x + Math.cos(e.lockAng) * 44, e.y + 22, 18,
          [def.colors[1], def.colors[0], "#e2c491"], 150, 0.55, 5);
        if (dist < (arch === "tank" ? 112 : 92) + tgt.r * 0.4)
          hitTarget(e, e.dmg, ang);
        damageObstaclesInRadius(e.x + Math.cos(e.lockAng) * 50,
          e.y + Math.sin(e.lockAng) * 50, 85, 70, e);
      }
      return;
    }
    var chargeMin = arch === "tank" ? 230 : 165;
    if (dist > chargeMin && dist < 450 && e.atkCd <= 0 &&
        !lineBlocked(e.x, e.y, tgt.x, tgt.y, 14)) {
      e.mode = "telegraph"; e.modeT = arch === "tank" ? 0.75 : 0.6;
      e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang);
      return;
    }
    if (dist < e.atkRange + tgt.r + 26 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
    }
    if (dist > e.r + tgt.r - 2) {
      steerMove(e, ang, esp(e), dt); e.walk += dt * (arch === "tank" ? 8 : 13);
      if (arch === "tank") smashObstacles(e, 45, 8);
    }
    return;
  }
  /* chaser: persegue e dá bote telegrafado */
  if (e.state === "windup") {
    if (e.stateT > e.windupMax * 0.45) { e.lockAng = ang; e.facing = ang; }
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = "strike"; e.stateT = 0.17; e.strikeHit = false;
      e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
      archSound(e);
    }
    return;
  }
  if (e.state === "strike") {
    e.stateT -= dt;
    moveEntity(e, e.strikeDx * 450 * dt, e.strikeDy * 450 * dt);
    e.walk += dt * 18;
    if (!e.strikeHit && dist < e.r + tgt.r + 9) {
      e.strikeHit = true; hitTarget(e, e.dmg, e.lockAng);
    }
    if (e.stateT <= 0) { e.state = "recover"; e.stateT = 0.45; e.atkCd = e.cdMax; }
    return;
  }
  e.facing = ang;
  if (dist < e.atkRange + tgt.r + 18 && e.atkCd <= 0) {
    e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
  }
  steerMove(e, ang + Math.sin(G.time * 2.6 + e.phase) * 0.22, esp(e), dt);
  e.walk += dt * 15;
}

/* ---- chefes da campanha: fases 66/33 + destruição da arena ---- */
function campaignBossDef(e) { return BOSSES[e.bossKind]; }
function bossArenaAttack(e, x, y) {
  var def = campaignBossDef(e), m = campaignMap(def.campaign);
  addShake(9); AudioSys.slam();
  burst(x, y, 42, [m.accent, m.prop2, "#e2c491", "#5b3a22"], 230, 0.8, 6);
  var destroyed = damageObstaclesInRadius(x, y, 165, 320, e);
  var hzKind = m.mech === "lava" ? "lava" : m.mech === "gas" ? "acid"
    : m.mech === "avalanche" ? "ice" : "rubble";
  addHazard(x, y, 105, hzKind, hzKind === "rubble" ? 9999 : 14,
    hzKind === "ice" ? 0 : 7);
  var p = G.player;
  if (!p.dead && Math.hypot(p.x - x, p.y - y) < 150 + p.r * 0.4)
    damagePlayer(Math.round(e.dmg * 1.15), Math.atan2(p.y - y, p.x - x), e);
  floater(x, y - 70, destroyed > 0
    ? "✸ " + def.name + " transformou a arena!"
    : "✸ O golpe marcou o chão!", m.glow, 15);
  return destroyed;
}
function updateCampaignBoss(e, dt, dist, ang) {
  var p = G.player, def = campaignBossDef(e), m = campaignMap(def.campaign);
  var phase = e.bossPhase || 1;
  if (typeof ecoSupremeTick === "function" && ecoSupremeTick(e, dt, dist, ang)) return;
  e.specialCd = Math.max(0, (e.specialCd === undefined ? 3.2 : e.specialCd) - dt);
  e.arenaCd = Math.max(0, (e.arenaCd === undefined ? 9 : e.arenaCd) - dt);
  e.chargeCd = Math.max(0, e.chargeCd - dt);
  if (e.mode === "arenaTele") {
    e.modeT -= dt;
    if (e.modeT <= 0) {
      e.zones.forEach(function (z) { bossArenaAttack(e, z.x, z.y); });
      e.zones = [];
      e.mode = "stunned"; e.modeT = 0.8;
      e.arenaCd = phase === 3 ? 8.5 : phase === 2 ? 11 : 14;
    }
    return;
  }
  if (e.mode === "telegraph") {
    e.modeT -= dt;
    if (e.modeT > 0.32) { e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang); e.facing = ang; }
    if (Math.random() < 0.7) burst(e.x - e.chargeDx * 34, e.y + 28, 2, [m.prop2], 65, 0.4, 4);
    if (e.modeT <= 0) { e.mode = "charge"; e.modeT = 0.62; e.chargeHit = false; AudioSys.roar(); addShake(5); }
    return;
  }
  if (e.mode === "charge") {
    e.modeT -= dt;
    e.hitWall = false;
    moveEntity(e, e.chargeDx * 540 * dt, e.chargeDy * 540 * dt);
    e.walk += dt * 17;
    smashObstacles(e, 240, 18); /* chefe derruba estrutura no caminho */
    if (!e.chargeHit && dist < e.r + p.r + 8) {
      e.chargeHit = true;
      damagePlayer(def.chargeDmg, Math.atan2(e.chargeDy, e.chargeDx), e);
    }
    if (e.hitWall || e.modeT <= 0) {
      if (e.chargeChain > 1) { /* suprema: investidas em cadeia */
        e.chargeChain--;
        e.mode = "telegraph"; e.modeT = 0.55;
        e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang);
        floater(e.x, e.y - e.r - 50, "⚠ Ele vem de novo!", "#ff9a3d", 15);
        return;
      }
      if (e.chargeChain === 1) { /* fim da suprema: recuperação vulnerável */
        e.chargeChain = 0;
        e.mode = "recover"; e.modeT = def.supreme ? def.supreme.recover : 1.6;
        floater(e.x, e.y - e.r - 56, "Exausto! Bata agora — dano +50%", "#ffd166", 16);
        return;
      }
      e.mode = "stunned"; e.modeT = e.hitWall ? 1.4 : 0.8;
      e.chargeCd = phase === 3 ? 1.9 : 2.7;
      if (e.hitWall) { addShake(10); AudioSys.slam(); }
    }
    return;
  }
  if (e.mode === "under") {
    e.modeT -= dt; e.burrowed = true;
    if (Math.random() < 0.8) burst(e.x, e.y + 16, 3, [m.prop2, m.accent], 80, 0.5, 5);
    if (e.modeT <= 0) { e.mode = "emergeTele"; e.modeT = 0.8; e.diveX = p.x; e.diveY = p.y; }
    return;
  }
  if (e.mode === "emergeTele") {
    e.modeT -= dt;
    if (e.modeT > 0.3) { e.diveX = p.x; e.diveY = p.y; }
    if (e.modeT <= 0) {
      e.burrowed = false; e.mode = "stunned"; e.modeT = 0.9;
      e.x = clampWorld(e.diveX, 40); e.y = clampWorldY(e.diveY, 40);
      bossArenaAttack(e, e.x, e.y);
      AudioSys.roar();
    }
    return;
  }
  if (e.mode === "diveTele") {
    e.modeT -= dt;
    e.alt = Math.max(42, (e.alt || 80) - dt * 55);
    if (e.modeT > 0.24) { e.lockAng = ang; e.facing = ang; }
    if (e.modeT <= 0) {
      e.mode = "dive"; e.modeT = 0.58; e.chargeHit = false;
      e.chargeDx = Math.cos(e.lockAng); e.chargeDy = Math.sin(e.lockAng);
      AudioSys.screech();
    }
    return;
  }
  if (e.mode === "dive") {
    e.modeT -= dt;
    e.alt = Math.max(8, (e.alt || 80) - dt * 130);
    e.x = clampWorld(e.x + e.chargeDx * 580 * dt, e.r);
    e.y = clampWorldY(e.y + e.chargeDy * 580 * dt, e.r);
    e.walk += dt * 15;
    if (!e.chargeHit && dist < e.r + p.r + 12) {
      e.chargeHit = true;
      damagePlayer(def.chargeDmg, Math.atan2(e.chargeDy, e.chargeDx), e);
    }
    if (e.modeT <= 0) {
      e.diveCount--;
      if (e.diveCount > 0) { e.mode = "diveTele"; e.modeT = phase === 3 ? 0.45 : 0.58; }
      else {
        e.mode = "landed"; e.modeT = 2.6; e.alt = 0;
        floater(e.x, e.y - 80, "Pousou! Bata agora", "#ffd166", 16);
        damageObstaclesInRadius(e.x, e.y, 120, 200, e);
        addShake(7); AudioSys.slam();
      }
    }
    return;
  }
  if (e.mode === "landed" || e.mode === "stunned") {
    e.modeT -= dt;
    if (e.modeT <= 0) { e.mode = "chase"; e.specialCd = Math.min(e.specialCd, 1.6); }
    return;
  }
  if (e.state === "windup") { /* pancada em área */
    if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = "chase"; e.atkCd = e.cdMax;
      AudioSys.slam(); addShake(dist < 320 ? 8 : 3);
      burst(e.x + Math.cos(e.lockAng) * 58, e.y + 26, 24,
        [m.accent, m.prop2, "#e2c491"], 185, 0.6, 6);
      if (dist < 132 + p.r * 0.4) damagePlayer(e.dmg, ang, e);
      damageObstaclesInRadius(e.x + Math.cos(e.lockAng) * 58,
        e.y + Math.sin(e.lockAng) * 58, 95, 150, e);
    }
    return;
  }
  e.facing = ang;
  if (typeof ecoSupremeReady === "function" && ecoSupremeReady(e)) {
    ecoStartSupreme(e); return;
  }
  /* ataque que transforma a arena (telegrafado, marca persistente) */
  if (e.arenaCd <= 0 && dist > 120) {
    e.mode = "arenaTele"; e.modeT = 0.95;
    e.zones = [{ x: p.x, y: p.y, r: 150 }];
    if (phase >= 2) {
      var best = null, bestD = 1e9;
      obstacles.forEach(function (o) {
        if (o.dead || !o.destructible) return;
        var d = Math.hypot(o.x + o.w / 2 - e.x, o.y + o.h / 2 - e.y);
        if (d < bestD) { bestD = d; best = o; }
      });
      if (best) e.zones.push({ x: best.x + best.w / 2, y: best.y + best.h / 2, r: 150 });
    }
    showBanner(def.name.toUpperCase() + " VAI TRANSFORMAR A ARENA!",
      "Saia dos círculos — o chão vai mudar de verdade");
    AudioSys.tone(98, 0.5, "sawtooth", 0.09, 55);
    return;
  }
  if (e.specialCd <= 0) {
    e.specialCd = phase === 3 ? 4.6 : phase === 2 ? 5.8 : 7.2;
    if (def.arch === "charger" || def.arch === "slam") {
      if (dist > 190 && dist < 520 && !lineBlocked(e.x, e.y, p.x, p.y, 18)) {
        e.mode = "telegraph"; e.modeT = phase === 3 ? 0.6 : 0.78;
        e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang);
        AudioSys.tone(140, 0.3, "sawtooth", 0.06, 80);
        return;
      }
      e.specialCd = 1.2;
    } else if (def.arch === "burrower") {
      e.mode = "under"; e.modeT = 1.3; AudioSys.roar(); return;
    } else if (def.arch === "flyer") {
      e.diveCount = phase === 3 ? 4 : 3;
      e.mode = "diveTele"; e.modeT = 0.62; e.alt = 80; AudioSys.screech(); return;
    } else if (def.arch === "blink") {
      burst(e.x, e.y - 20, 26, [m.glow, m.accent], 160, 0.6, 5);
      var ba = ang + (Math.random() < 0.5 ? 0.9 : -0.9);
      e.x = clampWorld(p.x + Math.cos(ba) * 240, 40);
      e.y = clampWorldY(p.y + Math.sin(ba) * 240, 40);
      burst(e.x, e.y - 20, 26, [m.glow, m.accent], 160, 0.6, 5);
      var n = phase === 3 ? 10 : phase === 2 ? 8 : 6;
      for (var qi = 0; qi < n; qi++) {
        var qa = qi / n * Math.PI * 2 + Math.random() * 0.2;
        G.projectiles.push({ x: e.x, y: e.y - 18,
          vx: Math.cos(qa) * 300, vy: Math.sin(qa) * 300,
          dmg: Math.round(e.dmg * 0.8), life: 1.8, source: e,
          targetKind: "player", kind: "plasma" });
      }
      floater(e.x, e.y - e.r - 44, "✦ " + def.name + " rasgou o espaço!", m.glow, 15);
      return;
    } else if (def.arch === "shooter") {
      var shots = phase === 3 ? 5 : 3;
      for (var si = 0; si < shots; si++) {
        var sa = ang + (si - (shots - 1) / 2) * 0.17;
        G.projectiles.push({ x: e.x + Math.cos(sa) * 30,
          y: e.y - 18 + Math.sin(sa) * 30,
          vx: Math.cos(sa) * 380, vy: Math.sin(sa) * 380,
          dmg: e.dmg, life: 1.8, source: e, targetKind: "player", kind: "plasma" });
      }
      AudioSys.sling();
      return;
    } else if (def.arch === "summoner") {
      var alive = G.enemies.filter(function (o) { return !o.dead; }).length;
      var count = phase === 3 ? 3 : 2;
      for (var mi = 0; mi < count && alive < HORDE.maxAlive; mi++) {
        var ma = mi / count * Math.PI * 2 + 0.5;
        spawnEnemy(m.enemyIds[mi % 3], {
          x: clampWorld(e.x + Math.cos(ma) * 130, 30),
          y: clampWorldY(e.y + Math.sin(ma) * 100, 30) });
        alive++;
      }
      floater(e.x, e.y - e.r - 48, "✦ " + def.name + " chama os seus!", m.glow, 15);
      AudioSys.roar();
      return;
    }
  }
  if (def.arch === "flyer") e.alt = Math.min(84, (e.alt || 0) + dt * 60);
  if (dist < e.atkRange + p.r && e.atkCd <= 0) {
    e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang; return;
  }
  if (dist > e.r + p.r - 2) {
    if (def.arch === "flyer") {
      e.x = clampWorld(e.x + Math.cos(ang) * e.speed * dt, e.r);
      e.y = clampWorldY(e.y + Math.sin(ang) * e.speed * dt, e.r);
    } else steerMove(e, ang, e.speed, dt);
    e.walk += dt * 8;
  }
}
function campaignBossPhase(e, phase) {
  var def = campaignBossDef(e), m = campaignMap(def.campaign);
  AudioSys.roar();
  if (phase === 2) {
    showBanner(def.name.toUpperCase() + " — FASE 2!",
      m.mechName + ": a arena começa a ceder");
    /* derruba as duas estruturas mais próximas: marca permanente */
    var sorted = obstacles.filter(function (o) { return !o.dead && o.destructible; })
      .sort(function (a, b) {
        return Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y);
      });
    sorted.slice(0, 2).forEach(function (o) { damageObstacle(o, 999, e); });
    e.arenaCd = Math.min(e.arenaCd || 9, 3);
  } else {
    showBanner(def.name.toUpperCase() + " — FASE FINAL!",
      "Ataques mais rápidos e a arena transformada");
    e.speed = Math.round(e.speed * 1.14);
    addHazard(e.x, e.y, 130, m.mech === "lava" ? "lava" : "rubble", 9999, 6);
    var alive = G.enemies.filter(function (o) { return !o.dead; }).length;
    for (var i = 0; i < 2 && alive < HORDE.maxAlive; i++) {
      spawnEnemy(m.enemyIds[i % 3], {
        x: clampWorld(e.x + (i ? 150 : -150), 30), y: clampWorldY(e.y + 60, 30) });
      alive++;
    }
    e.arenaCd = Math.min(e.arenaCd || 9, 2);
  }
}

/* ---- mecânica ambiental de cada mapa + zonas de perigo ---- */
function envZone(x, y, r, t, kind) {
  G.env.zones.push({ x: x, y: y, r: r, t: t, max: t, kind: kind });
}
function updateCampaignEnvironment(dt) {
  if (!G.hazards) G.hazards = [];
  var p = G.player;
  /* hazards: dano por tick, empurrão, lentidão, portais */
  for (var i = G.hazards.length - 1; i >= 0; i--) {
    var hz = G.hazards[i];
    hz.life -= dt;
    if (hz.life <= 0) { G.hazards.splice(i, 1); continue; }
    var inP = !p.dead && Math.hypot(p.x - hz.x, p.y - hz.y) < hz.r;
    if (hz.kind === "ice" && inP && p.dodgeT <= 0) {
      moveEntity(p, (p.kx || 0) * 0.4 * dt + Math.cos(p.facing) * 26 * dt,
        Math.sin(p.facing) * 26 * dt);
    }
    if ((hz.kind === "current" || hz.kind === "conveyor") && inP) {
      if (hz.pushX || hz.pushY)
        moveEntity(p, hz.pushX * 120 * dt, hz.pushY * 120 * dt);
      else moveEntity(p, (hz.y < 600 ? 1 : -1) * 120 * dt, 0);
    }
    if ((hz.kind === "portalA" || hz.kind === "portalB") && inP &&
        G.env && G.env.portalCd <= 0) {
      var other = G.hazards.filter(function (o) {
        return o.kind === (hz.kind === "portalA" ? "portalB" : "portalA");
      })[0];
      if (other) {
        burst(p.x, p.y - 10, 20, ["#b388ff", "#7dd8ff"], 150, 0.5, 5);
        var dests = [[0, 70], [0, -70], [70, 0], [-70, 0]];
        for (var di2 = 0; di2 < dests.length; di2++) {
          if (!collides(other.x + dests[di2][0], other.y + dests[di2][1], p.r)) {
            p.x = other.x + dests[di2][0]; p.y = other.y + dests[di2][1];
            break;
          }
        }
        G.env.portalCd = 1.6;
        burst(p.x, p.y - 10, 20, ["#b388ff", "#7dd8ff"], 150, 0.5, 5);
        floater(p.x, p.y - 54, "✦ Portal!", "#b388ff", 15);
        AudioSys.tone(660, 0.2, "sine", 0.05, 990);
        clampCam(true);
      }
    }
    if (hz.dps > 0) {
      hz.tickT -= dt;
      if (hz.tickT <= 0) {
        hz.tickT = 0.75;
        if (inP && p.dodgeT <= 0) {
          var saved = p.iframes; p.iframes = 0;
          damagePlayer(hz.dps, Math.atan2(p.y - hz.y, p.x - hz.x), null);
          p.iframes = Math.max(p.iframes, Math.min(saved, 0.25));
        }
        G.enemies.slice().forEach(function (e) {
          if (!e.dead && e.type !== "boss" && e.state !== "spawn" &&
              Math.hypot(e.x - hz.x, e.y - hz.y) < hz.r)
            damageEnemy(e, hz.dps + 3, e.facing, 0, "hazard");
        });
      }
    }
  }
  var env = G.env;
  if (!env || G.state !== "playing") return;
  var inNode = G.node && G.mission && G.mission.started;
  if (!inNode && !env.explore) return;
  env.portalCd = Math.max(0, (env.portalCd || 0) - dt);
  var m = campaignMap(env.mapIdx);
  if (!m) return;
  if (!env.announced) {
    env.announced = true;
    floater(p.x, p.y - 84, "◆ " + m.mechName, m.glow, 15);
  }
  /* zonas telegrafadas pendentes */
  for (var zi = env.zones.length - 1; zi >= 0; zi--) {
    var z = env.zones[zi];
    z.t -= dt;
    if (z.t > 0) continue;
    env.zones.splice(zi, 1);
    addShake(6); AudioSys.slam();
    burst(z.x, z.y, 30, [m.accent, m.prop2, "#e2c491"], 200, 0.65, 6);
    if (!p.dead && Math.hypot(p.x - z.x, p.y - z.y) < z.r + p.r * 0.4)
      damagePlayer(z.dmg || 14, Math.atan2(p.y - z.y, p.x - z.x), null);
    G.enemies.slice().forEach(function (e) {
      if (!e.dead && e.type !== "boss" &&
          Math.hypot(e.x - z.x, e.y - z.y) < z.r)
        damageEnemy(e, 26, Math.atan2(e.y - z.y, e.x - z.x), 0, "env");
    });
    if (z.kind === "collapse" || z.kind === "quake" || z.kind === "shelling" ||
        z.kind === "traps" || z.kind === "press") {
      damageObstaclesInRadius(z.x, z.y, z.r, 190, "env");
      addHazard(z.x, z.y, z.r * 0.7, "rubble", env.explore ? 60 : 9999, 4);
    } else if (z.kind === "lava") {
      addHazard(z.x, z.y, z.r * 0.85, "lava", env.explore ? 45 : 9999, 9);
      damageObstaclesInRadius(z.x, z.y, z.r, 160, "env");
    } else if (z.kind === "roots") {
      var rootOb = addOb("root", z.x - 30, z.y - 30, 60, 60,
        { c1: m.prop, c2: m.prop2 });
      if (env.explore) rootOb.exploreTempT = 18; /* não sela rota p/ sempre */
      buildObstacleGrid();
      addHazard(z.x, z.y, 90, "gas", 6, 3);
    } else if (z.kind === "gas") {
      addHazard(z.x, z.y, z.r, "gas", 9, 6);
    } else if (z.kind === "wind") {
      if (!p.dead && Math.hypot(p.x - z.x, p.y - z.y) < z.r + 30) {
        p.kx += env.gustDir * 520; p.ky -= 160;
      }
    }
  }
  /* rocha rolando (Vale dos Colossos) */
  if (env.rock) {
    var rk = env.rock;
    rk.x += rk.vx * dt; rk.y += rk.vy * dt; rk.rot += dt * 6;
    if (Math.random() < 0.7) burst(rk.x, rk.y + 26, 2, [m.prop2], 70, 0.4, 4);
    smashObstacles({ x: rk.x, y: rk.y, r: 34 }, 200, 10);
    if (!rk.hit && !p.dead && Math.hypot(p.x - rk.x, p.y - rk.y) < 52) {
      rk.hit = true;
      damagePlayer(18, Math.atan2(p.y - rk.y, p.x - rk.x), null);
      p.kx += rk.vx * 0.9;
    }
    G.enemies.slice().forEach(function (e) {
      if (!e.dead && e.type !== "boss" && Math.hypot(e.x - rk.x, e.y - rk.y) < 50)
        damageEnemy(e, 40, Math.atan2(e.y - rk.y, e.x - rk.x), 0, "env");
    });
    if (rk.x < -80 || rk.x > WORLD.w + 80 || rk.y > WORLD.h + 80) env.rock = null;
  }
  /* rajadas (tempestade de areia / vento / inundação) */
  if (env.gustT > 0) {
    env.gustT -= dt;
    var force = env.mech === "sandstorm" ? 150 : env.mech === "wind" ? 190 : 130;
    if (!p.dead && p.dodgeT <= 0) moveEntity(p, env.gustDir * force * dt, 0);
    G.enemies.forEach(function (e) {
      if (!e.dead && e.type !== "boss") moveEntity(e, env.gustDir * force * 0.7 * dt, 0);
    });
    if (Math.random() < 0.8)
      burst(p.x - env.gustDir * 320, p.y + (Math.random() * 300 - 150), 3,
        [m.accent, m.prop2], 160, 0.5, 4);
  }
  /* arena encolhendo (Fortaleza do Fim) */
  if (env.mech === "shrink") {
    var bossNode = G.node && G.node.type === "boss";
    var target = (bossNode || env.explore) && G.boss && !G.boss.dead
      ? 900 - (1 - G.boss.hp / G.boss.maxHp) * 480
      : env.explore ? 900
      : Math.max(430, 900 - G.missionT * 4.5);
    env.shrinkR += (target - env.shrinkR) * Math.min(1, dt * 0.25);
    var scx = env.explore ? env.centerX : 800;
    var scy = env.explore ? env.centerY : 600;
    var dCenter = Math.hypot(p.x - scx, p.y - scy);
    if (!p.dead && dCenter > env.shrinkR &&
        (!env.explore || dCenter < 1150)) {
      env.outT = (env.outT || 0) - dt;
      if (env.outT <= 0) {
        env.outT = 0.8;
        var sv = p.iframes; p.iframes = 0;
        damagePlayer(7, Math.atan2(scy - p.y, scx - p.x), null);
        p.iframes = Math.max(p.iframes, Math.min(sv, 0.25));
        floater(p.x, p.y - 54, "⚠ Fora do anel seguro!", "#ff8a7a", 15);
      }
    }
  }
  env.t -= dt;
  if (env.t > 0) return;
  var hard = 1 + env.mapIdx * 0.02;
  switch (env.mech) {
    case "shelling":
      env.t = 9 / hard;
      envZone(p.x + (Math.random() * 160 - 80), p.y + (Math.random() * 140 - 70), 105, 1.0, "shelling");
      floater(p.x, p.y - 84, "⚠ Artilharia!", "#ffb37a", 15);
      break;
    case "sandstorm":
      env.t = 11; env.gustT = 3.2; env.gustDir = Math.random() < 0.5 ? -1 : 1;
      showBanner("TEMPESTADE DE AREIA!", "A rajada empurra todo mundo — use a cobertura");
      AudioSys.wind(true);
      break;
    case "collapse":
      env.t = 10 / hard;
      envZone(p.x, p.y, 115, 1.05, "collapse");
      envZone(env.explore ? p.x + (Math.random() * 700 - 350)
        : 300 + Math.random() * 1000,
        env.explore ? p.y + (Math.random() * 500 - 250)
        : 260 + Math.random() * 680, 115, 1.3, "collapse");
      floater(p.x, p.y - 84, "⚠ O prédio vai desabar!", "#a8ff7a", 15);
      break;
    case "roots":
      env.t = 9;
      envZone(p.x + (Math.random() * 220 - 110), p.y + (Math.random() * 180 - 90), 70, 0.9, "roots");
      floater(p.x, p.y - 84, "◆ Raízes rompem o solo!", m.glow, 15);
      break;
    case "quake":
      env.t = 10 / hard; addShake(5);
      envZone(p.x, p.y, 110, 1.0, "quake");
      showBanner("TREMOR!", "O teto da mina está cedendo — saia do círculo");
      AudioSys.slam();
      break;
    case "avalanche":
      env.t = 11; env.gustT = 1.6; env.gustDir = 0;
      envZone(p.x, env.explore ? p.y - 320 : 240, 150, 1.1, "collapse");
      envZone(p.x, p.y, 120, 1.25, "collapse");
      showBanner("AVALANCHE!", "Neve e gelo descendo — cuidado com o chão escorregadio");
      AudioSys.wind(true);
      break;
    case "lava":
      env.t = 9.5 / hard;
      envZone(p.x + (Math.random() * 200 - 100), p.y + (Math.random() * 160 - 80), 95, 1.05, "lava");
      floater(p.x, p.y - 84, "⚠ Erupção!", "#ff8a3d", 15);
      break;
    case "current":
      env.t = 12; env.gustT = 2.6; env.gustDir = Math.random() < 0.5 ? -1 : 1;
      showBanner("SURTO DE INUNDAÇÃO!", "A corrente varre a arena");
      AudioSys.wind(false);
      break;
    case "traps":
      env.t = 8.5 / hard;
      envZone(p.x, p.y, 88, 0.85, "traps");
      envZone(env.explore ? p.x + (Math.random() * 640 - 320)
        : 360 + Math.random() * 880,
        env.explore ? p.y + (Math.random() * 460 - 230)
        : 300 + Math.random() * 600, 88, 1.1, "traps");
      floater(p.x, p.y - 84, "⚠ Armadilha antiga!", "#ffd166", 15);
      break;
    case "gas":
      env.t = 10;
      envZone(p.x + (Math.random() * 260 - 130), p.y + (Math.random() * 200 - 100), 110, 0.9, "gas");
      floater(p.x, p.y - 84, "◆ Nuvem de gás!", m.glow, 15);
      break;
    case "wind":
      env.t = 10; env.gustT = 2.8; env.gustDir = Math.random() < 0.5 ? -1 : 1;
      envZone(p.x, p.y, 110, 1.0, "wind");
      showBanner("RAJADA!", "Segure-se — a beirada é queda");
      AudioSys.wind(true);
      break;
    case "conveyor":
      env.t = 8.5 / hard;
      envZone(p.x, p.y, 100, 0.95, "press");
      floater(p.x, p.y - 84, "⚠ Prensa descendo!", "#ffb37a", 15);
      break;
    case "portal":
      env.t = 13;
      G.enemies.forEach(function (e) {
        if (!e.dead && e.type !== "boss" && Math.random() < 0.4 &&
            (!env.explore || Math.hypot(e.x - p.x, e.y - p.y) < 1000)) {
          var nx = clampWorld(WORLD.w - e.x, 30);
          var ny = clampWorldY(WORLD.h - e.y, 30);
          if (collides(nx, ny, e.r)) return;
          burst(e.x, e.y - 10, 10, ["#b388ff"], 110, 0.4, 4);
          e.x = nx; e.y = ny;
          if (e.exploreRec) { e.exploreRec.x = nx; e.exploreRec.y = ny; }
          burst(e.x, e.y - 10, 10, ["#b388ff"], 110, 0.4, 4);
        }
      });
      floater(p.x, p.y - 84, "✦ A dimensão reposicionou os bichos!", "#b388ff", 15);
      break;
    case "rockroll":
      env.t = 10.5;
      var fromLeft = Math.random() < 0.5;
      env.rock = { x: fromLeft ? 60 : WORLD.w - 60,
        y: env.explore
          ? Math.max(200, Math.min(WORLD.h - 200, p.y + (Math.random() * 700 - 350)))
          : 240 + Math.random() * 720,
        vx: (fromLeft ? 1 : -1) * 265, vy: 34, rot: 0, hit: false };
      showBanner("ROCHA ROLANDO!", "Ela derruba cobertura e quem estiver no caminho");
      AudioSys.slam();
      break;
    case "shrink":
      env.t = 12;
      floater(p.x, p.y - 84, "⚠ O anel seguro encolheu!", "#ff8a7a", 15);
      break;
    default:
      env.t = 10;
  }
}

