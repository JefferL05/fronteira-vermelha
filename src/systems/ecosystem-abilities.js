/* ---- Runtime: inicialização por entidade ---- */
function ecoInitEnemy(e, opts) {
  var f = ecoFicha(e);
  e.ficha = f;
  e.ecoCat = f ? f.category : "comum";
  e.ecoAb = (e.def && e.def.abilities ? e.def.abilities : []).map(function (k, i) {
    return { key: k, cdLeft: 2.2 + i * 2.6 };
  });
  e.ecoTele = null; e.ecoCasting = null; e.ecoPoise = f ? f.stats.poise : 30;
  e.ecoPoiseBlock = false; e.ecoToken = false; e.ecoAcc = 0;
  e.ecoAnchorX = e.x; e.ecoAnchorY = e.y;
  e.ecoReactCd = 0; e.ecoShieldT = 0; e.ecoThornT = 0; e.ecoVeilT = 0;
  e.ecoEnrageT = 0; e.ecoFleeT = 0; e.ecoPhase = 1; e.ecoSupremeCd = 6;
  e.ecoHidden = !!(e.def && e.def.trait === "ambush");
  if (e.ecoCat === "elite" || e.ecoCat === "miniboss") {
    /* HP/dano da ficha já trazem a escala do mapa: desfaz a escala de
       capítulo do spawn para não inflar além da faixa da spec */
    var def = ENEMIES[e.type];
    if (def && !opts.hpMult) {
      e.hp = e.maxHp = Math.round(def.hp * TWEAK.enemyHp);
      e.dmg = def.dmg;
    }
    if (e.ecoCat === "miniboss") {
      G.boss = e; /* barra destacada de mini-chefe (HUD Etapa 9) */
      ui.bossWrap.classList.remove("hidden");
      ui.bossWrap.classList.add("miniboss");
      ecoSetBossBar(e);
    }
  }
  if (e.type === "boss") { ui.bossWrap.classList.remove("miniboss"); ecoSetBossBar(e); }
}
function ecoSetBossBar(e) {
  var f = ecoFicha(e);
  if (!f) return;
  ui.bossName.textContent = f.name.toUpperCase();
  var t = document.getElementById("bossTitle");
  if (t) t.textContent = f.title || "";
  ecoSetPhasePips(e);
}
function ecoSetPhasePips(e) {
  var el = document.getElementById("bossPhase");
  if (!el) return;
  var ph = e.type === "boss" ? (e.bossPhase || 1) : (e.ecoPhase || 1);
  el.textContent = "FASE " + ph + "/3 " +
    (ph >= 1 ? "●" : "○") + (ph >= 2 ? "●" : "○") + (ph >= 3 ? "●" : "○");
}
/* elemento do golpe do jogador: família dominante das relíquias
   (queimadura ativa = fogo). Sem relíquia, golpe físico neutro. */
function ecoPlayerElement(source) {
  if (source === "burn") return "fogo";
  if (!G || !G.build) return "fisico";
  var counts = {}, best = "fisico", bestN = 0;
  (G.build.relics || []).forEach(function (id) {
    var r = typeof RELIC_BY_ID !== "undefined" ? RELIC_BY_ID[id] : null;
    if (!r) return;
    counts[r.family] = (counts[r.family] || 0) + 1;
    if (counts[r.family] > bestN) { bestN = counts[r.family]; best = r.family; }
  });
  return bestN >= 2 ? best : "fisico";
}
/* Etapa 9/2: fraqueza/resistência, escudo frontal, ponto fraco, poise.
   Retorna o dano ajustado ou null se o golpe foi anulado (véu de fase). */
function ecoDamageAdjust(e, dmg, angle, step, source) {
  var f = e.ficha || ecoFicha(e);
  if (!f) return dmg;
  if (e.ecoHidden) { e.ecoHidden = false;
    floater(e.x, e.y - e.r - 36, "Emboscada revelada!", "#ffd166", 14); }
  if ((e.ecoVeilT || 0) > 0 && source === "player") {
    floater(e.x, e.y - e.r - 34, "Atravessou o véu!", "#b388ff", 13);
    return null;
  }
  var el = ecoPlayerElement(source);
  if (el !== "fisico") {
    if (f.weaknesses.indexOf(el) >= 0) {
      dmg = Math.round(dmg * ECO_BALANCE.weakMult);
      floater(e.x, e.y - e.r - 40, "Fraqueza: " + ECO_ELEMENTS[el] + "!",
        "#ffd166", 14);
    } else if (f.resistances.indexOf(el) >= 0) {
      dmg = Math.max(1, Math.round(dmg * ECO_BALANCE.resistMult));
      floater(e.x, e.y - e.r - 40, "Resistiu a " + ECO_ELEMENTS[el],
        "#9fb6c4", 13);
    }
  }
  /* escudo frontal: bater de frente no shieldbearer/muralha rende pouco;
     flanquear é a resposta (vantagem real de posicionamento) */
  var frontal = (e.def && e.def.arch === "shieldbearer") || (e.ecoShieldT || 0) > 0;
  if (frontal && source === "player") {
    var facingDiff = Math.abs(Math.atan2(Math.sin(angle - e.facing),
      Math.cos(angle - e.facing)));
    if (facingDiff < 1.05) {
      dmg = Math.max(1, Math.round(dmg * ECO_BALANCE.frontalBlockMult));
      floater(e.x, e.y - e.r - 34, "Bloqueado! Flanqueie", "#bfe8e0", 13);
      AudioSys.tone(920, 0.08, "square", 0.04, 700);
    }
  }
  /* ponto fraco: núcleo exposto na recuperação de elite/mini-chefe */
  if ((e.ecoCat === "elite" || e.ecoCat === "miniboss") &&
      (e.state === "recover" || e.mode === "stunned" || e.ecoRecoverT > 0) &&
      source === "player") {
    dmg = Math.round(dmg * ECO_BALANCE.weakPointMult);
    floater(e.x, e.y - e.r - 46, "Núcleo exposto +50%!", "#ffd166", 14);
  }
  /* poise: elite/mini-chefe só interrompe quando a postura quebra */
  e.ecoPoiseBlock = false;
  if (source === "player" && (e.ecoCat === "elite" || e.ecoCat === "miniboss")) {
    e.ecoPoise -= dmg * (step === 2 ? 1.6 : 1);
    if (e.ecoPoise > 0) e.ecoPoiseBlock = true;
    else {
      e.ecoPoise = f.stats.poise;
      e.ecoPoiseBlock = false;
      floater(e.x, e.y - e.r - 52, "Postura quebrada!", "#57c7b8", 15);
      if (e.ecoCasting && ECO_ABILITIES[e.ecoCasting.key] &&
          ECO_ABILITIES[e.ecoCasting.key].interruptible) {
        e.ecoCasting = null; e.ecoTele = null;
        floater(e.x, e.y - e.r - 36, "Habilidade interrompida!", "#57c7b8", 14);
      }
    }
  }
  if ((e.ecoThornT || 0) > 0 && source === "player" && !e.dead) {
    var refl = Math.max(1, Math.round(dmg * ECO_ABILITIES.thornSkin.dmgMult));
    setTimeout(function () {
      if (G.state === "playing" && !G.player.dead)
        damagePlayer(refl, Math.atan2(G.player.y - e.y, G.player.x - e.x), e);
    }, 70);
  }
  return dmg;
}
/* crítico do inimigo (ficha) aplicado no dano ao jogador */
function ecoPlayerDamageAdjust(amount, source) {
  if (!source || !source.ficha) return amount;
  if (Math.random() < source.ficha.stats.critChance) {
    floater(G.player.x, G.player.y - 52, "CRÍTICO DO INIMIGO!", "#ff8a75", 15);
    return Math.round(amount * source.ficha.stats.critMult);
  }
  return amount;
}
function ecoOnDamaged(e) {
  /* reação: duelista/elite esquiva lateral ao apanhar (com recarga) */
  if (!e.dead && e.ecoReactCd <= 0 &&
      ((e.def && e.def.arch === "duelist") || e.ecoCat === "elite") &&
      Math.random() < 0.4) {
    e.ecoReactCd = 2.6;
    var a = e.facing + (Math.random() < 0.5 ? 1.5 : -1.5);
    e.kx += Math.cos(a) * 340; e.ky += Math.sin(a) * 340;
    floater(e.x, e.y - e.r - 34, "Esquivou!", "#57c7b8", 13);
  }
  /* fases do mini-chefe (limiares próprios, moveset muda) */
  if (e.ecoCat === "miniboss" && !e.dead) {
    var frac = e.hp / e.maxHp;
    var ph = frac <= 0.3 ? 3 : frac <= 0.6 ? 2 : 1;
    if (ph > (e.ecoPhase || 1)) {
      e.ecoPhase = ph;
      AudioSys.roar(); addShake(6);
      burst(e.x, e.y - 20, 28, ["#ffd166", "#c93a2b", "#e2c491"], 170, 0.8, 5);
      if (ph === 2) {
        showBanner(e.ficha.name.toUpperCase() + " — FASE 2!",
          "Ele acelera e usa as habilidades com mais frequência");
        e.speed = Math.round(e.speed * 1.12);
        e.ecoAb.forEach(function (a) { a.cdLeft = Math.min(a.cdLeft, 1.2); });
      } else {
        showBanner(e.ficha.name.toUpperCase() + " — FASE FINAL!",
          "Fúria total: cuidado com o golpe em área");
        e.speed = Math.round(e.speed * 1.12);
        e.ecoEnrageT = 999;
        var m = campaignMap(e.def.mapIdx);
        var alive = G.enemies.filter(function (o) { return !o.dead; }).length;
        if (m && alive < HORDE.maxAlive)
          spawnEnemy(m.commonIds[0], { x: clampWorld(e.x + 140, 30),
            y: clampWorldY(e.y + 60, 30) });
      }
      ecoSetPhasePips(e);
    }
  }
}
function ecoOnDeath(e) {
  if (e.ecoCat === "elite") {
    var r = ECO_BALANCE.rewards.elite;
    for (var i = 0; i < r.coins; i++)
      addPickup("coin", clampWorld(e.x + (Math.random() * 90 - 45), 16),
        clampWorldY(e.y + (Math.random() * 90 - 45), 16), 1);
    addPickup("heal", e.x, e.y, r.heal);
    if (typeof awardDust === "function") awardDust(r.dust, "elite");
    floater(e.x, e.y - 56, "★ Elite derrotado! +" + r.dust + " de Poeira",
      "#ffd166", 15);
    unlockAchievement("elite_arquetipo");
    G.eliteKills++;
  } else if (e.ecoCat === "miniboss") {
    var r2 = ECO_BALANCE.rewards.miniboss;
    for (var j = 0; j < r2.coins; j++)
      addPickup("coin", clampWorld(e.x + (Math.random() * 120 - 60), 16),
        clampWorldY(e.y + (Math.random() * 120 - 60), 16), 1);
    addPickup("heal", e.x, e.y, r2.heal);
    if (typeof awardDust === "function") awardDust(r2.dust, "miniboss");
    floater(e.x, e.y - 64, "♟ Mini-chefe derrotado! +" + r2.dust + " de Poeira",
      "#ffd166", 16);
    unlockAchievement("miniboss_mapa");
    if (G.boss === e) { G.boss = null; ui.bossWrap.classList.add("hidden"); }
  }
  if (typeof exploreOnEnemyDeath === "function") exploreOnEnemyDeath(e);
}

/* ---- Etapa 3: motor genérico de habilidades ---- */
function ecoAbilityCond(e, ab, dist) {
  var alive = G.enemies.filter(function (o) { return !o.dead; }).length;
  var frac = e.hp / e.maxHp;
  switch (ab.cond) {
    case "dist<190": return dist < 190;
    case "dist<200": return dist < 200;
    case "dist<270": return dist < 270;
    case "dist<420": return dist < 420;
    case "dist<580": return dist < 580;
    case "dist>110&&dist<340": return dist > 110 && dist < 340;
    case "dist>140&&dist<480": return dist > 140 && dist < 480;
    case "dist>150&&dist<460": return dist > 150 && dist < 460;
    case "dist>170&&dist<560": return dist > 170 && dist < 560;
    case "dist>220&&dist<660": return dist > 220 && dist < 660;
    case "dist>120&&dist<380": return dist > 120 && dist < 380;
    case "dist>130&&dist<450": return dist > 130 && dist < 450;
    case "alive<34": return alive < 34;
    case "alive<32": return alive < 32;
    case "hp<0.75": return frac < 0.75;
    case "hp<0.8": return frac < 0.8;
    case "hp<0.7": return frac < 0.7;
    case "hp<0.6": return frac < 0.6;
    case "hp<0.55": return frac < 0.55;
    case "allyHurt": return G.enemies.some(function (o) {
      return o !== e && !o.dead && o.hp < o.maxHp * 0.7 &&
        Math.hypot(o.x - e.x, o.y - e.y) < 340; });
    default: return true;
  }
}
function ecoZoneDamage(e, x, y, r, dmg, destroy) {
  var p = G.player;
  burst(x, y, 30, ["#ff8a3d", "#ffd166", "#e2c491", "#5b3a22"], 200, 0.7, 6);
  addShake(5); AudioSys.slam();
  if (destroy) damageObstaclesInRadius(x, y, r + 40, 260, e);
  if (!p.dead && Math.hypot(p.x - x, p.y - y) < r + p.r * 0.4)
    damagePlayer(dmg, Math.atan2(p.y - y, p.x - x), e);
}
function ecoExecuteAbility(e, key) {
  var ab = ECO_ABILITIES[key], p = G.player;
  var dmg = Math.max(1, Math.round(e.dmg * ab.dmgMult));
  var ang = Math.atan2(p.y - e.y, p.x - e.x);
  var m = e.def && e.def.mapIdx ? campaignMap(e.def.mapIdx) : null;
  AudioSys.tone(ab.sound, 0.28, "sawtooth", 0.06, ab.sound * 0.6);
  floater(e.x, e.y - e.r - 48, "✦ " + ab.name, "#ffd166", 14);
  switch (key) {
    case "comboDash": case "blinkStrike": {
      if (key === "blinkStrike") {
        burst(e.x, e.y - 14, 18, ["#b388ff", "#7dd8ff"], 140, 0.5, 5);
        e.x = clampWorld(p.x - Math.cos(ang) * 120, 30);
        e.y = clampWorldY(p.y - Math.sin(ang) * 120, 30);
        ang = Math.atan2(p.y - e.y, p.x - e.x);
      }
      e.state = "strike"; e.stateT = 0.34; e.strikeHit = false;
      e.strikeDx = Math.cos(ang); e.strikeDy = Math.sin(ang);
      e.ecoStrikeDmg = dmg; e.ecoStrikeSpeed = 620;
      break; }
    case "slamRing": case "novaKnock":
      ecoZoneDamage(e, e.x, e.y, ab.area, dmg, true);
      if (key === "novaKnock" && Math.hypot(p.x - e.x, p.y - e.y) < ab.area + 60) {
        p.kx += Math.cos(ang) * 420; p.ky += Math.sin(ang) * 420;
      }
      break;
    case "leapSlam":
      e.x = clampWorld(p.x, 30); e.y = clampWorldY(p.y, 30);
      ecoZoneDamage(e, e.x, e.y, ab.area, dmg, true);
      break;
    case "fanShot": case "snipePierce": {
      var n = key === "fanShot" ? 5 : 1;
      for (var i = 0; i < n; i++) {
        var a = ang + (i - (n - 1) / 2) * 0.16;
        G.projectiles.push({ x: e.x + Math.cos(a) * 24,
          y: e.y - 16 + Math.sin(a) * 24,
          vx: Math.cos(a) * (key === "snipePierce" ? 560 : 380),
          vy: Math.sin(a) * (key === "snipePierce" ? 560 : 380),
          dmg: dmg, life: 1.8, source: e, targetKind: "player",
          kind: "plasma" });
      }
      break; }
    case "zoneRain": case "trapField": {
      var count = key === "zoneRain" ? 4 : 3;
      e.ecoZones = e.ecoZones || [];
      for (var zi = 0; zi < count; zi++) {
        var zx = clampWorld(p.x + (zi === 0 ? 0 : (Math.random() * 340 - 170)), 40);
        var zy = clampWorldY(p.y + (zi === 0 ? 0 : (Math.random() * 260 - 130)), 40);
        e.ecoZones.push({ x: zx, y: zy, r: ab.area, t: key === "zoneRain" ? 0.85 : 1.1,
          max: key === "zoneRain" ? 0.85 : 1.1, dmg: dmg,
          hazard: key === "trapField" });
      }
      break; }
    case "breathZone":
      e.ecoZones = e.ecoZones || [];
      for (var bi = 1; bi <= 3; bi++)
        e.ecoZones.push({ x: clampWorld(e.x + Math.cos(ang) * 80 * bi, 40),
          y: clampWorldY(e.y + Math.sin(ang) * 80 * bi, 40),
          r: 78, t: 0.55 + bi * 0.12, max: 0.55 + bi * 0.12, dmg: dmg,
          hazard: true });
      break;
    case "summonPack": case "swarmCall": {
      if (!m) break;
      var alive = G.enemies.filter(function (o) { return !o.dead; }).length;
      var cnt = key === "swarmCall" ? 3 : 2;
      for (var si = 0; si < cnt && alive < HORDE.maxAlive; si++) {
        var sa = si / cnt * Math.PI * 2 + 0.6;
        spawnEnemy(m.commonIds[si % m.commonIds.length], {
          x: clampWorld(e.x + Math.cos(sa) * 120, 30),
          y: clampWorldY(e.y + Math.sin(sa) * 90, 30) });
        alive++;
      }
      break; }
    case "pullVortex": case "cursePull": {
      var d = Math.hypot(p.x - e.x, p.y - e.y);
      if (d < ab.range + 80 && !p.dead) {
        p.kx += Math.cos(ang + Math.PI) * 380;
        p.ky += Math.sin(ang + Math.PI) * 380;
        damagePlayer(dmg, ang, e);
      }
      burst(e.x, e.y - 10, 26, ["#b388ff", "#57c7b8"], 170, 0.6, 5);
      break; }
    case "shieldWall": e.ecoShieldT = ab.dur; break;
    case "thornSkin": e.ecoThornT = ab.dur; break;
    case "phaseVeil": e.ecoVeilT = ab.dur; break;
    case "enrageRoar":
      e.ecoEnrageT = ab.dur;
      G.enemies.forEach(function (o) {
        if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < ab.area)
          o.buffT = Math.max(o.buffT || 0, 3);
      });
      break;
    case "mendAllies":
      G.enemies.forEach(function (o) {
        if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < ab.area) {
          o.hp = Math.min(o.maxHp, o.hp + Math.round(o.maxHp * 0.14));
          floater(o.x, o.y - o.r - 30, "+cura", "#7dd87d", 13);
        }
      });
      break;
    case "regenPulse":
      e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.1));
      floater(e.x, e.y - e.r - 40, "+regeneração", "#7dd87d", 14);
      break;
  }
}
/* tick de habilidades de elite/mini-chefe: preparação telegrafada →
   execução → recuperação (janela de contra-ataque, núcleo exposto) */
function ecoAbilityTick(e, dt, dist) {
  e.ecoReactCd = Math.max(0, (e.ecoReactCd || 0) - dt);
  e.ecoShieldT = Math.max(0, (e.ecoShieldT || 0) - dt);
  e.ecoThornT = Math.max(0, (e.ecoThornT || 0) - dt);
  e.ecoVeilT = Math.max(0, (e.ecoVeilT || 0) - dt);
  e.ecoRecoverT = Math.max(0, (e.ecoRecoverT || 0) - dt);
  if (e.ecoEnrageT > 0 && e.ecoEnrageT < 900) e.ecoEnrageT -= dt;
  /* zonas telegrafadas pendentes */
  if (e.ecoZones && e.ecoZones.length) {
    for (var i = e.ecoZones.length - 1; i >= 0; i--) {
      var z = e.ecoZones[i];
      z.t -= dt;
      if (z.t <= 0) {
        e.ecoZones.splice(i, 1);
        ecoZoneDamage(e, z.x, z.y, z.r, z.dmg, true);
        if (z.hazard) addHazard(z.x, z.y, Math.round(z.r * 0.8),
          e.def && e.def.mapIdx === 10 ? "acid" : "fire", 3.2, 6);
      }
    }
  }
  if (!e.ecoAb || !e.ecoAb.length) return false;
  if (e.ecoCasting) {
    e.ecoCasting.t -= dt;
    if (Math.random() < 0.6)
      burst(e.x, e.y - e.r - 8, 2, ["#ffd166", "#ff8a3d"], 80, 0.4, 4);
    if (e.ecoCasting.t <= 0) {
      var key = e.ecoCasting.key;
      e.ecoCasting = null; e.ecoTele = null;
      ecoExecuteAbility(e, key);
      e.ecoRecoverT = 0.9;
      e.atkCd = Math.max(e.atkCd, 0.7);
    }
    return true; /* parado preparando: telegrafia legível */
  }
  var speedMult = (e.ecoPhase >= 2 ? 0.78 : 1) * (e.ecoEnrageT > 0 ? 0.7 : 1);
  for (var ai = 0; ai < e.ecoAb.length; ai++) {
    var slot = e.ecoAb[ai];
    slot.cdLeft -= dt;
    if (slot.cdLeft <= 0 && e.state === "chase" && !e.burrowed &&
        ecoAbilityCond(e, ECO_ABILITIES[slot.key], dist)) {
      var ab = ECO_ABILITIES[slot.key];
      slot.cdLeft = ab.cd * speedMult;
      e.ecoCasting = { key: slot.key, t: ab.prep, max: ab.prep };
      e.ecoTele = { key: slot.key, r: ab.area || 70 };
      e.facing = Math.atan2(G.player.y - e.y, G.player.x - e.x);
      AudioSys.tone(160, 0.35, "sawtooth", 0.07, 90);
      floater(e.x, e.y - e.r - 52, "⚠ " + ab.name + "!", "#ff9a3d", 14);
      return true;
    }
  }
  return false;
}

/* ---- Etapa 7: suprema exclusiva por chefe principal ----
   Preparação (banner + telegrafia) → execução → recuperação vulnerável.
   Dano limitado a 32% da vida máxima do jogador: perigosa, nunca injusta. */
function ecoSupremeReady(e) {
  var def = BOSSES[e.bossKind];
  return def && def.supreme && (e.bossPhase || 1) >= 3 &&
    (e.ecoSupremeCd === undefined || e.ecoSupremeCd <= 0) &&
    e.mode === "chase" && e.state !== "windup";
}
function ecoStartSupreme(e) {
  var def = BOSSES[e.bossKind], s = def.supreme, p = G.player;
  e.mode = "supremeTele"; e.modeT = s.prep;
  e.ecoZones = [];
  var i, a;
  if (s.kind === "rain" || s.kind === "rootSummon" || s.kind === "diveZones") {
    for (i = 0; i < s.count; i++)
      e.ecoZones.push({ x: clampWorld(p.x + (i === 0 ? 0 : (Math.random() * 560 - 280)), 50),
        y: clampWorldY(p.y + (i === 0 ? 0 : (Math.random() * 420 - 210)), 50),
        r: s.radius, t: s.prep + i * 0.16, max: s.prep + i * 0.16,
        dmg: 0, supreme: true });
  } else if (s.kind === "pullRing" || s.kind === "shrinkRing") {
    for (i = 0; i < s.count; i++) {
      a = i / s.count * Math.PI * 2;
      e.ecoZones.push({ x: clampWorld(e.x + Math.cos(a) * 300, 50),
        y: clampWorldY(e.y + Math.sin(a) * 230, 50),
        r: s.radius, t: s.prep + 0.3, max: s.prep + 0.3, dmg: 0, supreme: true });
    }
  } else if (s.kind === "rings") {
    for (i = 0; i < s.count; i++)
      e.ecoZones.push({ x: e.x, y: e.y, r: s.radius * (0.55 + i * 0.45),
        t: s.prep + i * 0.45, max: s.prep + i * 0.45, dmg: 0, supreme: true, ring: true });
  }
  showBanner("⚠ " + s.name.toUpperCase() + "!",
    def.name + " prepara o golpe supremo — saia das marcas!");
  AudioSys.supremeCharge(s.prep);
  addShake(4);
}
function ecoSupremeTick(e, dt, dist, ang) {
  e.ecoSupremeCd = Math.max(0, (e.ecoSupremeCd === undefined ? 6 : e.ecoSupremeCd) - dt);
  if (e.mode !== "supremeTele" && e.mode !== "supremeExec") return false;
  var def = BOSSES[e.bossKind], s = def.supreme, p = G.player;
  var dmg = Math.min(Math.round(e.dmg * s.dmgMult),
    Math.round(p.maxHp * ECO_BALANCE.supremeDmgCapPct));
  e.modeT -= dt;
  if (e.mode === "supremeTele") {
    if (Math.random() < 0.8)
      burst(e.x, e.y - 30, 3, ["#ffd166", "#ff3b2f"], 120, 0.5, 5);
    if (e.modeT <= 0) {
      e.mode = "supremeExec"; e.modeT = 1.6;
      floater(e.x, e.y - e.r - 60, "✸ " + s.name + "!", "#ff8a7a", 17);
      AudioSys.supremeRelease(); addShake(9);
      if (s.kind === "spiral" || s.kind === "blinkRing") {
        if (s.kind === "blinkRing") {
          burst(e.x, e.y - 20, 30, ["#b388ff", "#7dd8ff"], 180, 0.6, 5);
          e.x = clampWorld(p.x + 260, 50); e.y = clampWorldY(p.y, 50);
        }
        for (var i = 0; i < s.count; i++) {
          var a = i / s.count * Math.PI * 2;
          G.projectiles.push({ x: e.x, y: e.y - 20,
            vx: Math.cos(a) * 290, vy: Math.sin(a) * 290,
            dmg: Math.round(dmg * 0.8), life: 2.0, source: e,
            targetKind: "player", kind: "plasma" });
        }
      } else if (s.kind === "fanWaves") {
        e.ecoFanLeft = s.count; e.ecoFanT = 0;
      } else if (s.kind === "chargeChain") {
        e.mode = "telegraph"; e.modeT = 0.55; e.chargeChain = s.count;
        e.chargeDx = Math.cos(ang); e.chargeDy = Math.sin(ang);
        e.ecoSupremeCd = 17;
        return true;
      } else if (s.kind === "summonElite") {
        var m = campaignMap(def.campaign);
        var alive = G.enemies.filter(function (o) { return !o.dead; }).length;
        if (m && alive < HORDE.maxAlive)
          spawnEnemy(m.eliteIds[0], { x: clampWorld(e.x + 170, 40),
            y: clampWorldY(e.y + 70, 40) });
        for (var si = 0; si < s.count - 1 && alive < HORDE.maxAlive; si++) {
          spawnEnemy(m.commonIds[si % m.commonIds.length], {
            x: clampWorld(e.x - 150 + si * 90, 40),
            y: clampWorldY(e.y + 110, 40) });
          alive++;
        }
      } else if (s.kind === "pullRing" || s.kind === "shrinkRing") {
        var d = Math.hypot(p.x - e.x, p.y - e.y);
        if (d > 130 && !p.dead) {
          p.kx += (e.x - p.x) / d * 460; p.ky += (e.y - p.y) / d * 460;
          floater(p.x, p.y - 48, "Puxado para o centro!", "#ff9a3d", 14);
        }
      } else if (s.kind === "rootSummon") {
        var m2 = campaignMap(def.campaign);
        var alive2 = G.enemies.filter(function (o) { return !o.dead; }).length;
        if (m2 && alive2 < HORDE.maxAlive)
          spawnEnemy(m2.commonIds[1], { x: clampWorld(e.x - 160, 40),
            y: clampWorldY(e.y + 80, 40) });
      }
    }
    return true;
  }
  /* execução: zonas detonam em sequência; leques em ondas */
  if (e.ecoZones && e.ecoZones.length) {
    for (var zi = e.ecoZones.length - 1; zi >= 0; zi--) {
      var z = e.ecoZones[zi];
      z.t -= dt;
      if (z.t <= 0) {
        e.ecoZones.splice(zi, 1);
        if (z.ring) {
          var pd = Math.hypot(p.x - z.x, p.y - z.y);
          burst(z.x, z.y, 36, ["#e2c491", "#ff8a3d"], 240, 0.7, 6);
          addShake(7); AudioSys.slam();
          damageObstaclesInRadius(z.x, z.y, z.r, 300, e);
          if (!p.dead && pd > z.r - 62 && pd < z.r + 62)
            damagePlayer(dmg, Math.atan2(p.y - z.y, p.x - z.x), e);
        } else {
          ecoZoneDamage(e, z.x, z.y, z.r, dmg, true);
          var mm = campaignMap(def.campaign);
          addHazard(z.x, z.y, Math.round(z.r * 0.75),
            mm && mm.mech === "lava" ? "lava" : mm && mm.mech === "gas" ? "acid"
            : mm && mm.mech === "avalanche" ? "ice" : "rubble",
            mm && mm.mech === "lava" ? 12 : 8,
            mm && mm.mech === "avalanche" ? 0 : 6);
        }
      }
    }
  }
  if (e.ecoFanLeft > 0) {
    e.ecoFanT -= dt;
    if (e.ecoFanT <= 0) {
      e.ecoFanT = 0.55; e.ecoFanLeft--;
      var base = Math.atan2(p.y - e.y, p.x - e.x);
      for (var fi = 0; fi < 7; fi++) {
        var fa = base + (fi - 3) * 0.15;
        G.projectiles.push({ x: e.x + Math.cos(fa) * 30,
          y: e.y - 18 + Math.sin(fa) * 30,
          vx: Math.cos(fa) * 370, vy: Math.sin(fa) * 370,
          dmg: Math.round(dmg * 0.85), life: 1.8, source: e,
          targetKind: "player", kind: "plasma" });
      }
      AudioSys.sling();
    }
  }
  if (e.modeT <= 0 && !(e.ecoZones && e.ecoZones.length) && !(e.ecoFanLeft > 0)) {
    /* recuperação: janela de contra-ataque com dano +50% (mode recover) */
    e.mode = "recover"; e.modeT = s.recover;
    e.ecoSupremeCd = 17;
    floater(e.x, e.y - e.r - 56, "Exausto! Bata agora — dano +50%", "#ffd166", 16);
    unlockAchievement("suprema_vista");
  }
  return true;
}
function ecoBossPhaseHook(e, phase) {
  ecoSetPhasePips(e);
  var def = BOSSES[e.bossKind];
  if (phase === 3 && def && def.supreme) {
    e.ecoSupremeCd = Math.min(e.ecoSupremeCd === undefined ? 6 : e.ecoSupremeCd, 3.5);
    floater(e.x, e.y - e.r - 64, "⚠ Ele prepara " + def.supreme.name + "…",
      "#ff9a3d", 15);
  }
}
function ecoBossPhaseFor(e, frac) {
  var def = BOSSES[e.bossKind];
  var at = def && def.phaseAt ? def.phaseAt : [0.66, 0.33];
  return frac <= at[1] ? 3 : frac <= at[0] ? 2 : 1;
}

/* ---- Etapa 4: IA coordenada + comportamentos novos ---- */
var ECO_TOKENS = { used: 0 };
function ecoUpdateEnemies(dt) {
  /* token de ataque: conta preparos simultâneos de comuns/especializados */
  var used = 0;
  G.enemies.forEach(function (e) {
    if (!e.dead && e.ecoToken &&
        (e.state === "windup" || e.state === "strike")) used++;
    else e.ecoToken = false;
  });
  ECO_TOKENS.used = used;
  var p = G.player;
  for (var i = 0; i < G.enemies.length; i++) {
    var e = G.enemies[i];
    /* IA por distância: longe = atualiza em passos maiores (FPS Android) */
    var far = !e.dead && e.type !== "boss" && e.ecoCat !== "miniboss" &&
      e.ecoCat !== "elite" &&
      Math.hypot(e.x - p.x, e.y - p.y) > ECO_BALANCE.farAiDist;
    if (far) {
      e.ecoAcc = (e.ecoAcc || 0) + dt;
      if (e.ecoAcc < ECO_BALANCE.farAiStep) continue;
      var step = e.ecoAcc; e.ecoAcc = 0;
      updateEnemy(e, step);
    } else updateEnemy(e, dt);
  }
}
/* retorna true se consumiu o quadro (habilidade/overlay/comportamento novo) */
function ecoPreUpdate(e, dt, dist, ang) {
  var p = G.player;
  if (e.type === "boss") return false; /* chefe: suprema tratada no update dele */
  /* token de ataque: nem todos preparam ao mesmo tempo */
  if ((e.ecoCat === "comum" || e.ecoCat === "especializado") &&
      e.state === "windup" && !e.ecoToken) {
    if (ECO_TOKENS.used >= ECO_BALANCE.attackTokens &&
        e.stateT > e.windupMax * 0.5) {
      e.state = "chase"; e.atkCd = Math.max(e.atkCd, 0.3 + Math.random() * 0.35);
      /* cerca enquanto espera o token (posicionamento, não fila) */
      steerMove(e, ang + e.orbitDir * 1.1, esp(e) * 0.8, dt);
      e.walk += dt * 12;
      return true;
    }
    e.ecoToken = true; ECO_TOKENS.used++;
  }
  /* emboscada: escondido até o jogador chegar perto */
  if (e.ecoHidden) {
    if (dist < 285) {
      e.ecoHidden = false;
      burst(e.x, e.y, 22, ["#e2c491", "#c9a06b"], 160, 0.6, 5);
      floater(e.x, e.y - e.r - 40, "⚠ Emboscada!", "#ff9a3d", 15);
      AudioSys.tone(200, 0.25, "sawtooth", 0.07, 110);
    } else {
      e.facing = ang;
      /* exploração: emboscada fica escondida no posto, sem rastejar até você */
      if (!(typeof exploreActive !== "undefined" && exploreActive && e.exploreRec) &&
          dist > 340) steerMove(e, ang, esp(e) * 0.45, dt);
      e.walk += dt * 6;
      return true;
    }
  }
  /* habilidades de elite/mini-chefe (preparação consome o quadro) */
  if ((e.ecoCat === "elite" || e.ecoCat === "miniboss") &&
      ecoAbilityTick(e, dt, dist)) return true;
  /* golpe em avanço de habilidade (vale p/ qualquer arquétipo) */
  if (e.state === "strike" && e.ecoStrikeSpeed) {
    e.stateT -= dt;
    moveEntity(e, e.strikeDx * e.ecoStrikeSpeed * dt,
      e.strikeDy * e.ecoStrikeSpeed * dt);
    e.walk += dt * 18;
    var tgtS = enemyTarget(e);
    if (!e.strikeHit && dist < e.r + tgtS.r + 12) {
      e.strikeHit = true;
      hitTarget(e, e.ecoStrikeDmg || e.dmg, Math.atan2(e.strikeDy, e.strikeDx));
    }
    if (e.stateT <= 0) {
      e.ecoStrikeSpeed = 0; e.ecoStrikeDmg = 0;
      e.state = "recover"; e.stateT = 0.55; e.atkCd = Math.max(e.atkCd, 0.6);
    }
    return true;
  }
  var arch = e.def && e.def.arch;
  /* recuar/fugir enfraquecido: especializados preservam a própria vida */
  var frail = arch === "mender" || arch === "sniper" || arch === "trapper" ||
    arch === "spitter" || arch === "caster" || arch === "summoner" ||
    arch === "shooter";
  if (frail && e.hp < e.maxHp * 0.3 && dist < 300 && e.state === "chase") {
    e.facing = ang + Math.PI;
    steerMove(e, ang + Math.PI + Math.sin(G.time * 3 + e.phase) * 0.5,
      esp(e) * 1.12, dt);
    e.walk += dt * 14;
    return true;
  }
  /* proteger aliados: shieldbearer/mender ficam entre o aliado ferido
     e o jogador */
  if ((arch === "shieldbearer" || arch === "mender") && e.state === "chase") {
    var hurt = null, hurtFrac = 0.75;
    G.enemies.forEach(function (o) {
      if (o !== e && !o.dead && o.hp / o.maxHp < hurtFrac &&
          Math.hypot(o.x - e.x, o.y - e.y) < 460) {
        hurt = o; hurtFrac = o.hp / o.maxHp;
      }
    });
    if (hurt && dist > 150) {
      var gx = hurt.x + (p.x - hurt.x) * 0.35;
      var gy = hurt.y + (p.y - hurt.y) * 0.35;
      var ga = Math.atan2(gy - e.y, gx - e.x);
      if (Math.hypot(gx - e.x, gy - e.y) > 36) {
        e.facing = ang;
        steerMove(e, ga, esp(e), dt);
        e.walk += dt * 11;
        return true;
      }
    }
  }
  /* defender território: elite/mini-chefe volta ao posto se o jogador
     se afastar demais (não persegue pelo mapa inteiro) */
  if ((e.ecoCat === "elite" || e.ecoCat === "miniboss") &&
      e.state === "chase" && dist > 640) {
    var da = Math.atan2(e.ecoAnchorY - e.y, e.ecoAnchorX - e.x);
    if (Math.hypot(e.ecoAnchorX - e.x, e.ecoAnchorY - e.y) > 70) {
      steerMove(e, da, esp(e) * 0.9, dt);
      e.walk += dt * 10;
      return true;
    }
    e.facing = ang;
    return true;
  }
  /* cercar: caçadores ocupam um ângulo próprio ao redor do jogador
     enquanto o ataque recarrega */
  if ((arch === "stalker" || arch === "swarmer" || arch === "duelist" ||
       arch === "chaser") && e.state === "chase" && e.atkCd > 0.25 &&
      dist > 120 && dist < 320) {
    var slot = (e.uid * 2.39996) % (Math.PI * 2);
    var sx = p.x + Math.cos(slot) * 155, sy = p.y + Math.sin(slot) * 125;
    var sa = Math.atan2(sy - e.y, sx - e.x);
    if (Math.hypot(sx - e.x, sy - e.y) > 30) {
      e.facing = ang;
      steerMove(e, sa, esp(e) * 0.95, dt);
      e.walk += dt * 14;
      return true;
    }
  }
  /* comportamentos novos têm motor próprio */
  if (arch && ECO_ARCH_DEFS[arch]) {
    if (e.state === "recover") {
      e.stateT -= dt;
      if (e.stateT <= 0) e.state = "chase";
      return true;
    }
    ecoArchUpdate(e, dt, dist, ang);
    return true;
  }
  return false;
}
function ecoArchUpdate(e, dt, dist, ang) {
  var p = G.player, tgt = enemyTarget(e), def = e.def, arch = def.arch;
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
        if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 170)
          o.buffT = 0.55;
      });
    }
  }
  if (def.trait === "blink" && e.state === "chase" && dist > 260 &&
      dist < 520 && e.atkCd <= 0) {
    burst(e.x, e.y - 10, 12, [def.colors[3], def.colors[2]], 110, 0.4, 4);
    var ba = ang + (Math.random() < 0.5 ? 0.7 : -0.7);
    e.x = clampWorld(tgt.x + Math.cos(ba) * 130, 24);
    e.y = clampWorldY(tgt.y + Math.sin(ba) * 130, 24);
    burst(e.x, e.y - 10, 12, [def.colors[3], def.colors[2]], 110, 0.4, 4);
    e.atkCd = 2.6; archSound(e);
    return;
  }
  /* golpe em avanço (bote/combo/habilidade) compartilhado */
  if (e.state === "strike") {
    e.stateT -= dt;
    moveEntity(e, e.strikeDx * (e.ecoStrikeSpeed || 470) * dt,
      e.strikeDy * (e.ecoStrikeSpeed || 470) * dt);
    e.walk += dt * 18;
    if (!e.strikeHit && dist < e.r + tgt.r + 12) {
      e.strikeHit = true;
      hitTarget(e, e.ecoStrikeDmg || e.dmg, Math.atan2(e.strikeDy, e.strikeDx));
    }
    if (e.stateT <= 0) {
      /* duelista/stalker encadeia o segundo golpe do combo */
      if ((arch === "duelist" || arch === "stalker") && !e.ecoCombo2 &&
          dist < 190) {
        e.ecoCombo2 = true;
        e.state = "windup"; e.stateT = e.windupMax * 0.7;
        e.lockAng = ang; e.facing = ang;
      } else {
        e.ecoCombo2 = false; e.ecoStrikeDmg = 0; e.ecoStrikeSpeed = 0;
        e.state = "recover"; e.stateT = 0.5; e.atkCd = e.cdMax;
      }
    }
    return;
  }
  if (e.state === "windup") {
    if (e.stateT > e.windupMax * 0.4) { e.lockAng = ang; e.facing = ang; }
    e.stateT -= dt;
    if (e.stateT > 0) return;
    archSound(e);
    if (arch === "spitter" || arch === "caster" || arch === "trapper" ||
        arch === "mender") {
      e.state = "recover"; e.stateT = 0.5; e.atkCd = e.cdMax;
      if (arch === "spitter") {
        e.ecoZones = e.ecoZones || [];
        e.ecoZones.push({ x: clampWorld(tgt.x, 40), y: clampWorldY(tgt.y, 40),
          r: 72, t: 0.8, max: 0.8, dmg: e.dmg, hazard: true });
      } else if (arch === "caster") {
        e.ecoZones = e.ecoZones || [];
        for (var ci = 0; ci < 3; ci++)
          e.ecoZones.push({ x: clampWorld(tgt.x + (ci - 1) * 130, 40),
            y: clampWorldY(tgt.y + (ci % 2 ? 70 : -70), 40),
            r: 68, t: 0.9 + ci * 0.15, max: 0.9 + ci * 0.15,
            dmg: e.dmg, hazard: false });
      } else if (arch === "trapper") {
        addHazard(clampWorld(tgt.x, 40), clampWorldY(tgt.y, 40), 54,
          def.mapIdx === 10 ? "acid" : "fire", 5, 6);
        addHazard(e.x, e.y + 16, 54, "rubble", 5, 5);
      } else { /* mender: cura o aliado mais ferido (ou a si) */
        var hurt = e, hf = e.hp / e.maxHp;
        G.enemies.forEach(function (o) {
          if (!o.dead && o.hp / o.maxHp < hf &&
              Math.hypot(o.x - e.x, o.y - e.y) < 360) {
            hurt = o; hf = o.hp / o.maxHp;
          }
        });
        hurt.hp = Math.min(hurt.maxHp, hurt.hp + Math.round(hurt.maxHp * 0.12));
        floater(hurt.x, hurt.y - hurt.r - 30, "+cura", "#7dd87d", 13);
        burst(hurt.x, hurt.y - 14, 10, ["#7dd87d", "#b8ffe0"], 90, 0.5, 4);
      }
      return;
    }
    if (arch === "sniper") {
      e.state = "recover"; e.stateT = 0.6; e.atkCd = e.cdMax;
      G.projectiles.push({ x: e.x + Math.cos(e.lockAng) * 22,
        y: e.y - 16 + Math.sin(e.lockAng) * 22,
        vx: Math.cos(e.lockAng) * 580, vy: Math.sin(e.lockAng) * 580,
        dmg: e.dmg, life: 1.6, source: e, targetKind: e.targetKind,
        kind: "plasma" });
      return;
    }
    if (arch === "leaper") {
      e.x = clampWorld(tgt.x, 30); e.y = clampWorldY(tgt.y, 30);
      ecoZoneDamage(e, e.x, e.y, 92, e.dmg, false);
      e.state = "recover"; e.stateT = 0.65; e.atkCd = e.cdMax;
      return;
    }
    if (arch === "shieldbearer") {
      e.state = "recover"; e.stateT = 0.6; e.atkCd = e.cdMax;
      AudioSys.slam();
      if (dist < 104 + tgt.r * 0.4) {
        hitTarget(e, e.dmg, ang);
        if (tgt === p) { p.kx += Math.cos(ang) * 320; p.ky += Math.sin(ang) * 320; }
      }
      return;
    }
    /* stalker/duelist/swarmer: bote */
    e.state = "strike"; e.stateT = 0.2; e.strikeHit = false;
    e.strikeDx = Math.cos(e.lockAng); e.strikeDy = Math.sin(e.lockAng);
    return;
  }
  /* chase por comportamento */
  e.facing = ang;
  var keep = { spitter: [230, 380], caster: [260, 420], trapper: [240, 400],
    mender: [260, 420], sniper: [380, 600] }[arch];
  if (keep) {
    if (dist < keep[0]) steerMove(e, ang + Math.PI, esp(e), dt);
    else if (dist > keep[1]) steerMove(e, ang, esp(e), dt);
    else steerMove(e, ang + e.orbitDir * Math.PI / 2, esp(e) * 0.55, dt);
    e.walk += dt * 11;
    e.orbitT -= dt;
    if (e.orbitT <= 0) { e.orbitDir *= -1; e.orbitT = 2 + Math.random() * 2; }
    var inRange = arch === "mender"
      ? G.enemies.some(function (o) { return o !== e && !o.dead &&
          o.hp < o.maxHp * 0.85 && Math.hypot(o.x - e.x, o.y - e.y) < 360; })
      : dist > 110 && dist < e.atkRange + 160 &&
        !lineBlocked(e.x, e.y, tgt.x, tgt.y, 5);
    if (inRange && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    }
    return;
  }
  if (arch === "leaper") {
    if (dist > 170 && dist < 430 && e.atkCd <= 0) {
      e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
      floater(e.x, e.y - e.r - 36, "⚠ Salto!", "#ff9a3d", 13);
      return;
    }
    steerMove(e, ang, esp(e), dt); e.walk += dt * 12;
    return;
  }
  /* stalker/duelist/swarmer/shieldbearer: aproxima e ataca de perto */
  var reach = arch === "shieldbearer" ? e.atkRange + tgt.r + 30
    : e.atkRange + tgt.r + 20;
  if (dist < reach && e.atkCd <= 0) {
    e.state = "windup"; e.stateT = e.windupMax; e.lockAng = ang;
    return;
  }
  if (dist > e.r + tgt.r - 2) {
    var wob = arch === "swarmer" ? Math.sin(G.time * 6 + e.phase) * 0.45
      : Math.sin(G.time * 2.6 + e.phase) * 0.18;
    steerMove(e, ang + wob, esp(e), dt);
    e.walk += dt * (arch === "shieldbearer" ? 8 : 15);
  }
}

/* ---- Etapa 9: HUD de combate por categoria (desenho no mundo) ----
   Comum: barra só ao apanhar (hpBar existente). Elite: nome + barra
   compacta sempre. Mini-chefe: barra destacada no HUD + coroa/núcleo.
   Chefe: barra cinematográfica inferior com nome, título e fase. */
function ecoDrawAmbush(e) {
  shadow(e.x, e.y + 12, e.r + 8);
  R(e.x - e.r - 6, e.y - 6, (e.r + 6) * 2, 14, "rgba(90,64,40,.85)");
  R(e.x - e.r + 2, e.y - 13, (e.r - 2) * 2, 9, "rgba(120,88,54,.85)");
  if (Math.sin(G.time * 3 + e.phase) > 0.55)
    R(e.x - 3, e.y - 20, 6, 6, "#ffd166"); /* olho espiando */
}
function ecoDrawOverlays(e) {
  /* zonas telegrafadas (habilidades/suprema): círculo que enche */
  if (e.ecoZones && e.ecoZones.length) {
    e.ecoZones.forEach(function (z) {
      var prog = 1 - Math.max(0, z.t) / z.max;
      ctx.fillStyle = "rgba(255,60,40," + (0.12 + prog * 0.22) + ")";
      ctx.beginPath();
      ctx.ellipse(z.x, z.y + 8, z.r, z.r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(z.x, z.y + 8, z.r, z.r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(255,90,60,.9)"; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(z.x, z.y + 8, z.r * prog, z.r * 0.45 * prog, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  if (e.ecoTele && e.ecoCasting) {
    var cp = 1 - Math.max(0, e.ecoCasting.t) / e.ecoCasting.max;
    ctx.strokeStyle = "rgba(255,209,102,.95)"; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 12, (e.r + 26) * (0.6 + cp * 0.4),
      (e.r + 26) * 0.42 * (0.6 + cp * 0.4), 0, 0, Math.PI * 2);
    ctx.stroke();
    label(e.x, e.y - e.r - 58, "⚠ " + ECO_ABILITIES[e.ecoCasting.key].name);
  }
  if ((e.ecoShieldT || 0) > 0 || (e.def && e.def.arch === "shieldbearer")) {
    ctx.strokeStyle = (e.ecoShieldT || 0) > 0
      ? "rgba(125,216,255,.95)" : "rgba(185,196,204,.8)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(e.x, e.y - 8, e.r + 12, e.facing - 1.05, e.facing + 1.05);
    ctx.stroke();
  }
  if ((e.ecoVeilT || 0) > 0) {
    ctx.strokeStyle = "rgba(179,136,255,.8)"; ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(e.x, e.y - 6, e.r + 14, e.r + 20, 0, 0, Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (e.ecoCat === "elite") {
    var w = 74, y = e.y - e.r - 34 - (e.alt || 0);
    label(e.x, y - 8, "★ " + e.ficha.name);
    R(e.x - w / 2 - 1, y - 1, w + 2, 8, "rgba(13,7,4,.88)");
    R(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 6, "#e8a13a");
    /* núcleo exposto na recuperação */
    if (e.state === "recover" || e.ecoRecoverT > 0)
      R(e.x - 5, e.y - 22 - (e.alt || 0), 10, 10,
        Math.sin(G.time * 10) > 0 ? "#ffd166" : "#fff3dd");
  }
  if (e.ecoCat === "miniboss") {
    label(e.x, e.y - e.r - 52, "♟ " + e.ficha.name);
    if (e.state === "recover" || e.ecoRecoverT > 0 || e.mode === "stunned")
      R(e.x - 7, e.y - 30, 14, 14,
        Math.sin(G.time * 10) > 0 ? "#ffd166" : "#fff3dd");
  }
}
/* ---- Debug: forçar elite/mini-chefe/suprema do mapa atual ---- */
function ecoDebugMapIdx() {
  var ch = CHAPTERS[G.chapter - 1];
  return ch && ch.campaign ? ch.campaign : 1;
}
function ecoDebugSpawn(kind) {
  if (typeof debugEnsurePlaying === "function") debugEnsurePlaying();
  var idx = ecoDebugMapIdx(), m = campaignMap(idx), p = G.player;
  if (kind === "elite") {
    var e1 = spawnEnemy(m.eliteIds[0], { x: clampWorld(p.x + 300, 40),
      y: clampWorldY(p.y - 80, 40) });
    spawnEnemy(m.eliteIds[1], { x: clampWorld(p.x - 300, 40),
      y: clampWorldY(p.y - 80, 40) });
    showBanner("DEBUG: ELITES DO MAPA " + idx, e1.ficha.name + " e companhia");
  } else if (kind === "miniboss") {
    var mb = spawnEnemy(m.minibossId, { x: clampWorld(p.x + 340, 50),
      y: clampWorldY(p.y - 60, 50) });
    showBanner(mb.ficha.name.toUpperCase(), mb.ficha.title);
    AudioSys.roar();
  } else if (kind === "supreme") {
    var boss = spawnEnemy("boss", { bossKind: campaignBossKind(idx),
      x: clampWorld(p.x + 360, 60), y: clampWorldY(p.y - 80, 60) });
    boss.hp = Math.round(boss.maxHp * 0.3);
    boss.bossPhase = 3;
    boss.ecoSupremeCd = 0.6;
    ecoSetBossBar(boss);
    showBanner("DEBUG: SUPREMA", BOSSES[boss.bossKind].supreme.name +
      " em instantes — saia das marcas!");
  } else if (kind === "commons") {
    m.commonIds.forEach(function (id, i) {
      spawnEnemy(id, { x: clampWorld(p.x - 320 + i * 160, 40),
        y: clampWorldY(p.y - 260, 40) });
    });
    showBanner("DEBUG: 5 COMUNS DO MAPA " + idx, m.name);
  }
  updateHUD();
}


