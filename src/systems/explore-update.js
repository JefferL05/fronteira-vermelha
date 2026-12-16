"use strict";
/* ---- exploração: update (dormentes, patrulha, ciclo, eventos) ---- */
function exploreDiscoverRegion(silent) {
  if (!EXPLORE) return;
  var p = G.player, reg = exploreRegionAt(p.x, p.y);
  if (EXPLORE.region === reg.id) return;
  EXPLORE.region = reg.id;
  EXPLORE.regionRole = reg.role;
  var sv = exploreSave(), first = !(sv.regions & reg.bit);
  if (first) {
    sv.regions |= reg.bit;
    explorePersist();
    var found = EXPLORE_REGIONS.filter(function (r) { return sv.regions & r.bit; }).length;
    if (found >= EXPLORE_REGIONS.length) {
      unlockAchievement("explorar_regioes");
      if (EXPLORE.mapIdx === 1) unlockAchievement("explorar_regioes1");
    }
    if (!silent) {
      showBanner("🗺 " + reg.name,
        reg.sub + " · região " + found + "/" + EXPLORE_REGIONS.length + " descoberta");
      AudioSys.objective();
    }
  } else if (!silent && !EXPLORE.sessionRegions[reg.id]) {
    floater(p.x, p.y - 64, "🗺 " + reg.name, "#ffd166", 16);
  }
  EXPLORE.sessionRegions[reg.id] = true;
}
function exploreWake(rec) {
  if (!rec.alive || rec.awake) return;
  if (G.enemies.length >= HORDE.maxAlive) return;
  /* respiro: região cheia vizinha espera — comum não acorda acima do teto */
  if (rec.mode !== "boss" && rec.mode !== "miniboss" &&
      rec.mode !== "elite" && rec.mode !== "rare") {
    var awake = 0;
    EXPLORE.records.forEach(function (r) { if (r.awake) awake++; });
    if (awake >= EXPLORE_GEN_RULES.maxAwake) return;
  }
  var p = G.player;
  var d = Math.hypot(rec.x - p.x, rec.y - p.y);
  var sx = rec.x, sy = rec.y;
  if (d < 260) {
    var ang = Math.atan2(rec.y - p.y, rec.x - p.x);
    if (d < 1) ang = Math.random() * Math.PI * 2;
    for (var tr = 0; tr < 8; tr++) {
      var ta = ang + tr * 0.8;
      var tx = clampWorld(p.x + Math.cos(ta) * 320, 30);
      var ty = clampWorldY(p.y + Math.sin(ta) * 320, 30);
      if (!collides(tx, ty, 24)) { sx = tx; sy = ty; break; }
    }
  }
  var opts = { x: sx, y: sy };
  if (rec.bossKind) opts.bossKind = rec.bossKind;
  if (rec.hpMult) opts.hpMult = rec.hpMult;
  var e = spawnEnemy(rec.type, opts);
  if (!e) return;
  rec.awake = true; rec.entity = e; e.exploreRec = rec;
  e.ecoAnchorX = rec.homeX; e.ecoAnchorY = rec.homeY;
  if (rec.hp !== null && rec.maxHp) {
    e.maxHp = rec.maxHp;
    e.hp = Math.max(1, Math.min(rec.maxHp, rec.hp));
  } else { rec.maxHp = e.maxHp; rec.hp = e.hp; }
  e.state = "recover"; e.stateT = 0.6; e.atkCd = Math.max(e.atkCd, 0.8);
  if (rec.mode === "ambush") e.ecoHidden = true;
  if (rec.mode === "boss" || rec.mode === "miniboss") {
    ui.bossWrap.classList.add("hidden");
    if (rec.mode === "boss") { e.mode = "stunned"; e.modeT = 0.5; }
  }
  if (rec.mode === "rare")
    floater(e.x, e.y - e.r - 52, "☾ Criatura rara noturna!", "#b8c8ff", 16);
}
function exploreSleep(rec) {
  var e = rec.entity;
  if (!e) { rec.awake = false; return; }
  rec.x = e.x; rec.y = e.y; rec.hp = e.hp; rec.maxHp = e.maxHp;
  var i = G.enemies.indexOf(e);
  if (i >= 0) { G.enemies.splice(i, 1); enemyPool.push(e); }
  if (G.boss === e) { G.boss = null; ui.bossWrap.classList.add("hidden"); }
  rec.awake = false; rec.entity = null; rec.aggro = false;
}
function exploreAggro(rec, why) {
  if (rec.aggro || !rec.entity) return;
  rec.aggro = true;
  var e = rec.entity, m = EXPLORE.def.map;
  if (rec.mode === "boss") {
    e.mode = "chase"; e.state = "chase";
    e.arenaCd = Math.max(e.arenaCd || 0, 6);
    e.specialCd = Math.max(e.specialCd || 0, 2.5);
    e.ecoSupremeCd = Math.max(e.ecoSupremeCd || 0, 6);
    G.boss = e; ecoSetBossBar(e);
    ui.bossWrap.classList.remove("hidden", "miniboss");
    var bd = BOSSES[rec.bossKind];
    showBanner("♛ " + m.boss.toUpperCase(),
      (bd && bd.title ? bd.title + " — " : "") + "arena aberta");
    AudioSys.roar();
    if (typeof padRumble === "function") padRumble("boss");
  } else if (rec.mode === "miniboss") {
    e.state = "chase";
    G.boss = e; ecoSetBossBar(e);
    ui.bossWrap.classList.remove("hidden");
    ui.bossWrap.classList.add("miniboss");
    var md = ENEMIES[m.minibossId];
    showBanner("♟ " + md.name.toUpperCase(),
      (md.title ? md.title + " — " : "") + "guarda o baú raro");
    AudioSys.roar();
  } else {
    if (e.state === "recover") e.state = "chase";
    if (rec.mode === "elite")
      floater(e.x, e.y - e.r - 48, "★ " + (e.def.name || "Elite"), "#ffd166", 15);
  }
}
function exploreDeaggro(rec) {
  rec.aggro = false;
  var e = rec.entity;
  if (!e) return;
  if (rec.mode === "boss" || rec.mode === "miniboss") {
    if (G.boss === e) { G.boss = null; ui.bossWrap.classList.add("hidden"); }
  }
}
function explorePreUpdate(dt) {
  if (!exploreActive || !EXPLORE || G.state !== "playing") return;
  /* caverna: registros da superficie dormem; guardioes sao da camada */
  if (typeof fase3InCave === "function" && fase3InCave()) return;
  var p = G.player, night = EXPLORE.tod === "noite";
  for (var si = G.enemies.length - 1; si >= 0; si--) {
    var se = G.enemies[si];
    if (!se.exploreRec && !se.dynamicEventId && !se.dead &&
        Math.hypot(se.x - p.x, se.y - p.y) > 1400) {
      G.enemies.splice(si, 1); enemyPool.push(se);
    }
  }
  EXPLORE.records.forEach(function (rec) {
    if (!rec.alive) return;
    var dx = rec.x - p.x, dy = rec.y - p.y;
    var dist = Math.hypot(dx, dy);
    var nightOnly = rec.mode === "night" || rec.mode === "rare";
    if (!rec.awake) {
      if (nightOnly && !night) return;
      if (dist < EXPLORE_GEN_RULES.wakeRadius) exploreWake(rec);
      return;
    }
    var e = rec.entity;
    if (!e || e.dead) return;
    rec.x = e.x; rec.y = e.y;
    dist = Math.hypot(e.x - p.x, e.y - p.y);
    if (!rec.aggro && e.hp < rec.maxHp - 0.5) exploreAggro(rec, "dano");
    var aggroR = rec.mode === "boss" ? 620 : rec.mode === "miniboss" ? 560
      : rec.mode === "elite" || rec.mode === "rare" ? 540
      : rec.mode === "ambush" ? 300 : 460;
    if (!rec.aggro && dist < aggroR && !e.ecoHidden) {
      /* respiro: aggro por proximidade tem teto (dano sempre agarra) */
      var aggroNow = 0;
      EXPLORE.records.forEach(function (r) { if (r.aggro) aggroNow++; });
      if (aggroNow < EXPLORE_GEN_RULES.maxAggro ||
          rec.mode === "boss" || rec.mode === "miniboss" ||
          rec.mode === "elite" || rec.mode === "rare")
        exploreAggro(rec, "perto");
    }
    if (rec.aggro) {
      rec.lastSeenT = 0;
      var leash = rec.mode === "boss" || rec.mode === "miniboss" ? 1050 : 900;
      if (dist > leash) {
        exploreDeaggro(rec);
        if (rec.mode !== "patrol" && rec.mode !== "territory" &&
            rec.mode !== "ambush" && rec.mode !== "solitary" &&
            rec.mode !== "night") {
          e.hp = e.maxHp; rec.hp = e.hp;
        }
      }
    }
    if (!rec.aggro) {
      if (rec.mode === "boss") {
        e.mode = "stunned"; e.modeT = 0.5; e.state = "chase";
        e.arenaCd = Math.max(e.arenaCd || 0, 2);
        e.specialCd = Math.max(e.specialCd || 0, 2);
        e.ecoSupremeCd = Math.max(e.ecoSupremeCd || 0, 2);
        e.facing = Math.atan2(p.y - e.y, p.x - e.x);
      } else {
        e.state = "recover"; e.stateT = Math.max(e.stateT, 0.4);
        e.atkCd = Math.max(e.atkCd, 0.5);
        if (rec.route && (rec.mode === "patrol" || rec.mode === "solitary")) {
          var wp = rec.route[rec.routeIdx % rec.route.length];
          var wx = wp[0] - e.x, wy = wp[1] - e.y, wd = Math.hypot(wx, wy);
          if (wd < 36) rec.routeIdx++;
          else {
            var sp = (e.speed || 90) * 0.42;
            moveEntity(e, wx / wd * sp * dt, wy / wd * sp * dt);
            e.facing = Math.atan2(wy, wx);
            e.walk += dt * 8;
            rec.x = e.x; rec.y = e.y;
          }
        } else if (rec.mode !== "ambush") {
          var hx = rec.homeX - e.x, hy = rec.homeY - e.y, hd = Math.hypot(hx, hy);
          if (hd > 90) {
            var sp2 = (e.speed || 90) * 0.55;
            moveEntity(e, hx / hd * sp2 * dt, hy / hd * sp2 * dt);
            e.facing = Math.atan2(hy, hx);
            e.walk += dt * 8;
            rec.x = e.x; rec.y = e.y;
          }
        }
      }
    }
    var sleepR = rec.aggro ? 1500 : 1200;
    if (dist > sleepR) exploreSleep(rec);
    else if (nightOnly && !night && !rec.aggro && dist > 700) exploreSleep(rec);
  });
}
function explorePostUpdate(dt) {
  if (!exploreActive || !EXPLORE || G.state !== "playing") return;
  var p = G.player, def = EXPLORE.def, m = def.map, c = def.content;
  EXPLORE.time += dt;
  if (typeof fase3InCave === "function" && fase3InCave()) {
    /* subterraneo: sem caravana/portal/artilharia/ciclo; so interagir+salvar */
    fase3PostUpdate(dt);
    exploreUpdateInteract();
    return;
  }
  if (typeof fase3PostUpdate === "function") fase3PostUpdate(dt);
  exploreDiscoverRegion(false);
  /* passagem secreta aberta (bloqueador destruído) */
  if (!EXPLORE.secretOpen && EXPLORE.secretDepot && EXPLORE.secretDepot.dead) {
    EXPLORE.secretOpen = true;
    toast("✸ <b>Passagem secreta aberta:</b> " + c.secretName + ".");
    AudioSys.objective();
  }
  /* raízes temporárias da mecânica ambiental não selam rota para sempre */
  obstacles.forEach(function (o) {
    if (o.exploreTempT && !o.dead) {
      o.exploreTempT -= dt;
      if (o.exploreTempT <= 0) o.dead = true;
    }
  });
  /* ciclo dia → entardecer → noite (~4 min por fase) */
  EXPLORE.todT += dt;
  if (EXPLORE.todT >= EXPLORE.todDur) {
    EXPLORE.todT = 0;
    var order = ["dia", "entardecer", "noite"];
    var next = order[(order.indexOf(EXPLORE.tod) + 1) % 3];
    EXPLORE.tod = next;
    setScene("camp" + EXPLORE.mapIdx, next, EXPLORE.mapIdx);
    var label = next === "noite" ? "☾ A noite caiu em " + m.short
      : next === "dia" ? "☀ Amanheceu em " + m.short
      : "🌇 Entardecer em " + m.short;
    floater(p.x, p.y - 84, label, next === "noite" ? "#b8c8ff" : "#ffd166", 16);
    if (next === "noite") {
      AudioSys.wind(true);
      toast("☾ <b>Noite:</b> patrulhas extras acordam e algo raro anda " +
        c.rarePlace + ".");
    } else AudioSys.tone(523, 0.3, "sine", 0.05, 784);
    updateHUD();
  }
  /* bombardeio ambiental do Mapa 1 (piloto, só no Campo Minado) */
  if (EXPLORE.mapIdx === 1 && EXPLORE.regionRole === "elite" && !p.dead) {
    EXPLORE.shellT -= dt;
    if (EXPLORE.shellT <= 0) {
      EXPLORE.shellT = 2.6 + Math.random() * 1.6;
      var a = Math.random() * Math.PI * 2, rr = 60 + Math.random() * 260;
      EXPLORE.shellZones.push({ x: clampWorld(p.x + Math.cos(a) * rr, 60),
        y: clampWorldY(p.y + Math.sin(a) * rr, 60), r: 92, t: 1.15, maxT: 1.15 });
      AudioSys.tone(180, 0.35, "sawtooth", 0.05, 90);
    }
  }
  for (var zi = EXPLORE.shellZones.length - 1; zi >= 0; zi--) {
    var z = EXPLORE.shellZones[zi];
    z.t -= dt;
    if (z.t <= 0) {
      EXPLORE.shellZones.splice(zi, 1);
      burst(z.x, z.y, SETTINGS.reducedFx ? 14 : 30,
        ["#ff8a3d", "#ffd166", "#e2c491", "#5b3a22"], 220, 0.7, 6);
      AudioSys.explosion();
      if (Math.hypot(p.x - z.x, p.y - z.y) < z.r + p.r * 0.4)
        damagePlayer(13, Math.atan2(p.y - z.y, p.x - z.x), null);
      G.enemies.slice().forEach(function (e) {
        if (!e.dead && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r * 0.4)
          damageEnemy(e, 46, Math.atan2(e.y - z.y, e.x - z.x), 0, "ambiente");
      });
      if (typeof damageObstaclesInRadius === "function")
        damageObstaclesInRadius(z.x, z.y, z.r, 120, null);
      addShake(4);
    }
  }
  /* caravana do Seu Firmino cruzando a estrada do mapa */
  var cv = EXPLORE.caravan;
  var cvDist = Math.hypot(cv.x - p.x, cv.y - p.y);
  cv.stopped = cvDist < 270;
  if (!cv.stopped) {
    cv.t += cv.dir * cv.speed * dt;
    if (cv.t > 4150) { cv.t = 4150; cv.dir = -1; }
    if (cv.t < 650) { cv.t = 650; cv.dir = 1; }
    exploreCaravanPos(cv);
  }
  cv.bellT -= dt;
  if (cv.bellT <= 0) {
    cv.bellT = 5;
    if (cvDist < 950) AudioSys.tone(1318, 0.22, "sine", 0.045, 1174);
  }
  /* portal dimensional: coluna de luz visível de longe, evento real */
  var dyn = G.eventDirector && G.eventDirector.active;
  if (!dyn) {
    EXPLORE.portalT -= dt;
    if (EXPLORE.portalT <= 0) {
      var anchor = def.portalAnchor;
      var aDist = Math.hypot(anchor.x - p.x, anchor.y - p.y);
      var bossAwake = EXPLORE.records.some(function (r) {
        return r.aggro && (r.mode === "boss" || r.mode === "miniboss"); });
      if (aDist > 520 && !bossAwake && !p.dead) {
        var ev = startDynamicEvent("portal_dimensional",
          { force: true, anchor: anchor,
            anchorSeed: EXPLORE.mapIdx * 100000 + 13501720 });
        if (ev) {
          EXPLORE.portalT = 260;
          toast("◉ <b>Coluna de luz roxa</b> " + c.portalPlace +
            " — um portal abriu. Destruir o núcleo paga recompensa maior.");
        } else EXPLORE.portalT = 20;
      } else EXPLORE.portalT = 15;
    }
  }
  exploreUpdateInteract();
  if (proj25On() && typeof proj25PostUpdate === "function") proj25PostUpdate(dt);
}
function exploreNearestInteract() {
  if (!EXPLORE) return null;
  var p = G.player, best = null, bestD = 104;
  function consider(kind, ref, x, y, label) {
    var d = Math.hypot(x - p.x, y - p.y);
    if (d < bestD) { bestD = d; best = { kind: kind, ref: ref, x: x, y: y, label: label }; }
  }
  var sv = exploreSave();
  if (typeof fase3InCave === "function" && fase3InCave()) {
    fase3NearestInteract(consider);
    return best;
  }
  if (typeof fase3NearestInteract === "function") fase3NearestInteract(consider);
  EXPLORE_CHESTS.forEach(function (ch) {
    if (sv.chests.indexOf(ch.id) < 0) consider("chest", ch, ch.x, ch.y, "ABRIR");
  });
  EXPLORE_RESTS.forEach(function (r) { consider("rest", r, r.x, r.y, "DESCANSAR"); });
  EXPLORE_LORE.forEach(function (l) { consider("lore", l, l.x, l.y, "LER"); });
  var cv = EXPLORE.caravan;
  consider("caravan", cv, cv.x, cv.y, "COMPRAR");
  if (!EXPLORE.gateOpen) {
    /* alavanca só do lado de dentro (coordenada canônica do molde) */
    var cp = exploreXformInverse(EXPLORE.def.content, p.x, p.y);
    if (cp[0] > 3132)
      consider("gate", null, EXPLORE.def.gatePoint.x, EXPLORE.def.gatePoint.y,
        "ABRIR ATALHO");
  }
  return best;
}
function exploreUpdateInteract() {
  EXPLORE.interact = exploreNearestInteract();
}
function exploreTalkVis() {
  if (!exploreActive || !EXPLORE) return false;
  var it = EXPLORE.interact;
  if (it) {
    var lbl = ui.btnTalk.querySelector(".tbtn-label");
    if (lbl && lbl.textContent !== it.label) lbl.textContent = it.label;
    ui.btnTalk.setAttribute("aria-label", it.label.toLowerCase());
  }
  return !!it && G.state === "playing";
}
function exploreInteract() {
  if (!exploreActive || !EXPLORE || G.state !== "playing") return;
  var it = EXPLORE.interact || exploreNearestInteract();
  if (!it) return;
  var p = G.player, sv = exploreSave(), def = EXPLORE.def, c = def.content;
  if (typeof fase3Interact === "function" && fase3Interact(it)) return;
  if (it.kind === "chest") {
    var ch = it.ref;
    if (sv.chests.indexOf(ch.id) >= 0) return;
    sv.chests.push(ch.id);
    explorePersist();
    AudioSys.relic();
    burst(ch.x, ch.y - 10, 26, ["#ffd166", "#57c7b8", "#fff3dd"], 150, 0.8, 5);
    var parts = [];
    if (ch.coins) {
      var chestCoins = exploreCappedCoins(ch.coins);
      gainCoins(chestCoins); parts.push("+" + chestCoins + " moedas");
    }
    if (ch.item && CONSUMABLES[ch.item]) {
      if (addItem(ch.item, 1) > 0)
        parts.push(CONSUMABLES[ch.item].icon + " " + CONSUMABLES[ch.item].name);
      else { gainCoins(15); parts.push("+15 moedas (mochila cheia)"); }
    }
    if (ch.dust) { awardDust(ch.dust, "exploracao"); parts.push("+" + ch.dust + " de Poeira"); }
    if (ch.heal) {
      p.hp = Math.min(p.maxHp, p.hp + ch.heal);
      parts.push("+" + ch.heal + " de vida");
      if (typeof fxHealWave === "function") fxHealWave();
    }
    showBanner("▣ " + ch.label.toUpperCase(),
      parts.length ? parts.join(" · ") : "relíquia à escolha");
    if (ch.kind === "relic" || ch.kind === "relicDust") {
      G.afterRelic = "explore";
      openRelics();
    }
    updateHUD();
    return;
  }
  if (it.kind === "rest") {
    var r = it.ref;
    var first = sv.rests.indexOf(r.id) < 0;
    if (first) sv.rests.push(r.id);
    sv.lastRest = r.id;
    EXPLORE.lastRestId = r.id;
    explorePersist();
    p.hp = p.maxHp;
    p.shield = Math.max(p.shield, 20);
    AudioSys.bless();
    if (typeof fxHealWave === "function") fxHealWave();
    burst(r.x, r.y - 16, 24, ["#ffb37a", "#ffd166", "#fff3dd"], 120, 0.8, 5);
    showBanner("☾ " + r.name.toUpperCase(),
      "Vida restaurada · se morrer, volta aqui" +
      (first ? " · descanso marcado no mapa" : ""));
    updateHUD();
    return;
  }
  if (it.kind === "lore") {
    var l = it.ref;
    if (sv.lore.indexOf(l.id) < 0) { sv.lore.push(l.id); explorePersist(); }
    EXPLORE.lore = l; EXPLORE.loreIdx = 0;
    G.state = "dialogue";
    document.getElementById("dlgName").textContent = l.title;
    ui.dlgText.textContent = l.lines[0];
    ui.dialogue.classList.remove("hidden");
    setControls(false);
    AudioSys.talk();
    return;
  }
  if (it.kind === "caravan") {
    G.afterMerchant = "explore";
    openMerchant(4);
    return;
  }
  if (it.kind === "gate") {
    EXPLORE.gateOpen = true;
    if (EXPLORE.gate) EXPLORE.gate.dead = true;
    if (sv.shortcuts.indexOf(def.shortcutId) < 0) sv.shortcuts.push(def.shortcutId);
    explorePersist();
    unlockAchievement("explorar_atalho");
    if (EXPLORE.mapIdx === 1) unlockAchievement("explorar_atalho1");
    AudioSys.slam(); addShake(5);
    burst(def.gatePoint.x, def.gatePoint.y, 30,
      ["#e2c491", def.map.accent, "#ffd166"], 170, 0.8, 6);
    showBanner("⚿ ATALHO ABERTO",
      "O " + c.shortcutName + " liga direto de volta — fica aberto");
    updateHUD();
    return;
  }
}
function exploreAdvanceLore() {
  if (!EXPLORE || !EXPLORE.lore) return false;
  EXPLORE.loreIdx++;
  AudioSys.talk();
  if (EXPLORE.loreIdx >= EXPLORE.lore.lines.length) {
    EXPLORE.lore = null;
    ui.dialogue.classList.add("hidden");
    document.getElementById("dlgName").textContent = "DONA CIDA";
    G.state = "playing";
    setControls(true);
  } else {
    ui.dlgText.textContent = EXPLORE.lore.lines[EXPLORE.loreIdx];
  }
  return true;
}
function exploreOnEnemyDeath(e) {
  if (!exploreActive || !EXPLORE) return;
  EXPLORE.killsSession++;
  if (typeof fase3OnEnemyDeath === "function" && fase3OnEnemyDeath(e)) return;
  var rec = e.exploreRec;
  if (rec) {
    rec.alive = false; rec.awake = false; rec.entity = null; rec.aggro = false;
    if (proj25On()) { /* 2.5D persiste derrotados (comuns inclusos) */
      var sv25 = exploreSave();
      if (sv25.defeated && sv25.defeated.indexOf(rec.idx) < 0) {
        sv25.defeated.push(rec.idx); explorePersist();
      }
      if (rec.mode === "rare" && sv25.events) sv25.events.rare = 1;
    }
    var sv = exploreSave(), m = EXPLORE.def.map, c = EXPLORE.def.content;
    if (rec.mode === "miniboss") {
      sv.miniboss = true; explorePersist();
      toast("♟ <b>" + ENEMIES[m.minibossId].name + " derrotado.</b> " +
        "O baú raro está livre — e ele não volta nesta exploração.");
    }
    if (rec.mode === "boss") {
      var first = !sv.boss;
      sv.boss = true; explorePersist();
      var dust = awardDust(first ? 10 : 4, "exploracao-chefe");
      gainCoins(exploreCappedCoins(80));
      addPickup("heal", e.x, e.y, 45);
      unlockAchievement("explorar_chefe");
      if (EXPLORE.mapIdx === 1) unlockAchievement("explorar_general1");
      showBanner("♛ " + m.boss.toUpperCase() + " DERROTADO",
        "+" + dust + " de Poeira · +80 moedas · o território é seu. " +
        (EXPLORE.mapIdx < 15
          ? "Mapa " + (EXPLORE.mapIdx + 1) + " continua sendo pela run de nós."
          : "A campanha continua sendo pela run de nós."));
      AudioSys.win();
      if (typeof fxVictory === "function") fxVictory();
    }
    if (rec.mode === "rare") {
      var rd = awardDust(4, "exploracao-raro");
      gainCoins(exploreCappedCoins(60));
      addPickup("heal", e.x, e.y, 35);
      unlockAchievement("explorar_raro");
      if (EXPLORE.mapIdx === 1) unlockAchievement("explorar_raro1");
      showBanner("☾ CRIATURA RARA DERROTADA",
        "+" + rd + " de Poeira · +60 moedas · a noite fica mais quieta " +
        c.rarePlace);
    }
    if (G.boss === e) { G.boss = null; ui.bossWrap.classList.add("hidden"); }
  }
}
function exploreOnDeath() {
  if (!exploreActive || !EXPLORE) return;
  /* morrer no tunel acorda no descanso da superficie */
  if (typeof fase3InCave === "function" && fase3InCave())
    fase3ExitCave({ silent: true, keepPlayerPos: true });
  var p = G.player;
  EXPLORE.deaths++;
  var lost = G.coins;
  G.coins = 0;
  cancelDynamicEvent("morte na exploração", true);
  if (typeof clearTempWeapons === "function") clearTempWeapons(true);
  EXPLORE.shellZones = [];
  EXPLORE.records.forEach(function (rec) {
    if (!rec.alive) return;
    exploreDeaggro(rec);
    if (rec.entity && (rec.mode === "boss" || rec.mode === "miniboss" ||
        rec.mode === "elite" || rec.mode === "rare")) {
      rec.entity.hp = rec.entity.maxHp;
      rec.hp = rec.entity.hp;
    }
    if (rec.awake && rec.entity &&
        Math.hypot(rec.entity.x - p.x, rec.entity.y - p.y) < 700)
      exploreSleep(rec);
  });
  var rest = exploreRestById(EXPLORE.lastRestId);
  p.dead = false;
  p.hp = p.maxHp;
  p.x = rest.x; p.y = rest.y + 90;
  if (collides(p.x, p.y, p.r)) { p.x = rest.x; p.y = rest.y; }
  p.kx = 0; p.ky = 0; p.iframes = 2;
  p.shield = Math.max(p.shield, 20);
  G.projectiles = [];
  ui.pause.classList.add("hidden");
  $("exploreMapScreen").classList.add("hidden");
  exploreMapOpen = false;
  G.state = "playing";
  setControls(true);
  cam.x = p.x - camViewW() / 2; cam.y = p.y - camViewH() / 2;
  clampCam(true);
  exploreDiscoverRegion(true);
  showBanner("☾ VOCÊ ACORDA NO DESCANSO",
    "Perdeu " + lost + " moedas da sessão · descobertas, Poeira e campanha intactas");
  AudioSys.bless();
  updateHUD();
}
function exploreHudText(narrow) {
  var sv = exploreSave(), def = EXPLORE.def, m = def.map, c = def.content;
  var reg = EXPLORE_REGIONS.filter(function (r) { return r.id === EXPLORE.region; })[0] ||
    EXPLORE_REGIONS[0];
  var found = EXPLORE_REGIONS.filter(function (r) { return sv.regions & r.bit; }).length;
  var total = EXPLORE_REGIONS.length;
  var todIcon = EXPLORE.tod === "noite" ? "☾" : EXPLORE.tod === "dia" ? "☀" : "🌇";
  var it = EXPLORE.interact;
  var objective;
  if (typeof fase3InCave === "function" && fase3InCave() && !it)
    objective = def.frontier.caveName + " · cristais ✦ e baú ao norte · saída ao sul";
  else if (it) objective = it.kind === "caveEntry" ? "E / botão: entrar em " + def.frontier.caveName.toLowerCase()
    : it.kind === "caveExit" ? "E / botão: sair para a superfície"
    : it.kind === "tower" ? "E / botão: observar da torre (revela névoa e POIs)"
    : it.kind === "mapNext" ? "E / botão: atravessar para " + campaignMap(EXPLORE.mapIdx + 1).name
    : it.kind === "mapPrev" ? "E / botão: voltar para " + campaignMap(EXPLORE.mapIdx - 1).name
    : it.kind === "caveChest" ? "E / botão: abrir o baú do subterrâneo"
    : it.kind === "chest" ? "E / botão: abrir o baú"
    : it.kind === "rest" ? "E / botão: descansar (cura e vira retorno)"
    : it.kind === "lore" ? "E / botão: ler o registro"
    : it.kind === "caravan" ? "E / botão: comprar com Seu Firmino"
    : "E / botão: abrir o atalho";
  else if (EXPLORE.mapIdx === 1 && EXPLORE.regionRole === "elite")
    objective = "Campo Minado: saia dos círculos da artilharia";
  else if (EXPLORE.tod === "noite")
    objective = "Noite em " + m.short + " — patrulhas extras e a rara " + c.rarePlace;
  else objective = narrow ? "Explore · 🗺 mapa"
    : "Explore livre · " + reg.name + " · " +
      exploreCoordText(EXPLORE.mapIdx, G.player.x, G.player.y) +
      " · mapa 🗺/M/View · descanse no ☾";
  if (typeof fase3InCave === "function" && fase3InCave())
    return { pill: narrow ? "▼ " + def.frontier.caveName
        : "▼ EXPLORAÇÃO · " + def.frontier.caveName + " (SUBTERRÂNEO)",
      objective: objective };
  return {
    pill: narrow
      ? (proj25On() ? "◆2.5D " : "🗺 ") + (reg.name.length > 17 ? reg.name.slice(0, 16) + "…" : reg.name) +
        " " + todIcon + " " + found + "/" + total
      : (proj25On() ? "◆ EXPLORAÇÃO 2.5D · " : "🗺 EXPLORAÇÃO · ") + reg.name + " " + todIcon + " · REGIÕES " + found + "/" + total,
    objective: objective
  };
}
function exploreIndicatorSkip(e) {
  if (!exploreActive || !EXPLORE) return false;
  var rec = e.exploreRec;
  if (!rec) return false;
  if (rec.aggro) return false;
  var d = Math.hypot(e.x - G.player.x, e.y - G.player.y);
  return d > 620;
}
function exploreKey(k, ev) {
  if (!exploreActive) return false;
  if (k === "m" || k === "tab") {
    ev.preventDefault();
    if (exploreMapOpen) exploreCloseMap();
    else if (G.state === "playing") exploreOpenMap();
    return true;
  }
  if (exploreMapOpen && (k === "escape" || k === "p")) {
    ev.preventDefault();
    exploreCloseMap();
    return true;
  }
  return false;
}
