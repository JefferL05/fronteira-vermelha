function draw() {
  RC.x = cam.x; RC.y = cam.y;
  if (G.state === "menu") {
    if (view.w > 860) RC.x -= camViewW() * 0.17;
    else RC.y += camViewH() * 0.17;
  }
  var shx = shake ? (Math.random() - 0.5) * shake : 0;
  var shy = shake ? (Math.random() - 0.5) * shake : 0;
  drawBackdrop();
  var lightSources = sceneLightSources();
  var proj = proj25On();
  ctx.save();
  if (proj) {
    /* 2.5D: tela = zoom*(x-cam.x, y*k-cam.y*k-z); chão com scale(1,k)
       (telegrafia vira elipse honesta ry=r*k), sprites sem escala
       ancorados nos pés via translação por item. O zoom é o da altura
       da câmera (preset × pinça/roda × fator discreto do 2.5D). */
    ctx.translate(shx, shy);
    ctx.scale(CAMERA.zoom, CAMERA.zoom);
    ctx.translate(-Math.round(RC.x), -Math.round(RC.y * PROJ25.k));
    ctx.save();
    ctx.scale(1, PROJ25.k);
  } else {
    /* câmera alta: tremida em px de tela, mundo escalado pelo zoom */
    ctx.translate(shx, shy);
    ctx.scale(CAMERA.zoom, CAMERA.zoom);
    ctx.translate(-Math.round(RC.x), -Math.round(RC.y));
  }
  try { drawGroundCached(); }
  catch (e) { /* chão de reserva: nunca tela preta por falha do cache */
    groundCache = null; groundCacheKey = "";
    ctx.fillStyle = "#8a5f34";
    ctx.fillRect(RC.x - 80, RC.y - 80, camViewW() + 160, camViewH() + 160);
  }
  drawLightPools(lightSources);
  drawProjectedShadows(lightSources); /* direção/comprimento pela luz */
  drawRiverReflections(lightSources);
  drawGrass(); /* entorta quando entidade passa */
  drawRiverMist();
  if (typeof drawHazardsAndEnv === "function") drawHazardsAndEnv();
  drawFirePatches();
  drawMissionGround();
  drawDynamicEventGround();
  drawTornadoGround();
  drawExplosions();
  if (!proj) { drawPickups(); if (typeof drawTempDrops === "function") drawTempDrops(); }
  if (typeof exploreDrawGroundFx === "function") exploreDrawGroundFx();
  drawFxLayer("back");
  drawSmears(); /* rastro de golpe/investida sob as entidades */
  drawGhosts();
  if (proj) { ctx.restore(); drawPickups();
    if (typeof drawTempDrops === "function") drawTempDrops(); }

  drawItems.length = 0;
  for (var afi = 0; afi < ambientFx.length; afi++) {
    var ainst = ambientFx[afi];
    if (ainst.layer === "item" && currentBiome === 1) pushDrawItem(ainst.sortY, "fx", ainst);
  }
  for (var obi = 0; obi < obstacles.length; obi++) {
    var ob = obstacles[obi];
    if (proj && ob.type === "tree25") continue; /* copa alta: item próprio */
    if (ob.x + ob.w < RC.x - 90 || ob.x > RC.x + proj25ViewW() + 90 || ob.y + ob.h < RC.y - 150 || ob.y > RC.y + proj25ViewH() + 90) continue;
    pushDrawItem(ob.y + ob.h, "obstacle", ob);
  }
  var propsNow = sceneProps();
  for (var pri = 0; pri < propsNow.length; pri++) {
    var prp = propsNow[pri];
    if (prp.x < RC.x - 160 || prp.x > RC.x + proj25ViewW() + 160 ||
        prp.y < RC.y - 220 || prp.y > RC.y + proj25ViewH() + 120) continue;
    pushDrawItem(prp.y, "prop", prp);
  }
  if (G.npc.active) pushDrawItem(G.npc.y + 16, "npc", G.npc);
  if (G.defense && G.mission && G.mission.kind !== "escort") pushDrawItem(G.defense.y + G.defense.r, "defense", G.defense);
  if (G.escort) pushDrawItem(G.escort.y + 22, "escort", G.escort);
  for (var eni = 0; eni < G.enemies.length; eni++) {
    var ene = G.enemies[eni];
    if (ene.x < RC.x - 150 || ene.x > RC.x + proj25ViewW() + 150 || ene.y < RC.y - 190 || ene.y > RC.y + proj25ViewH() + 150) continue;
    pushDrawItem(ene.y + ene.r, "enemy", ene);
  }
  pushDrawItem(G.player.y + 16, "player", G.player);
  if (typeof explorePushDrawItems === "function") explorePushDrawItems();
  if (proj) {
    /* profundidade completa: cadáveres, projéteis, tiros, aliado e
       mini-tornado entram no sort pela base (atrás de parede some) */
    ANIM_CORPSES.forEach(function (c) { pushDrawItem(c.y + (c.r || 14), "corpse", c); });
    G.projectiles.forEach(function (pr) { pushDrawItem(pr.y + 16, "proj", pr); });
    G.shots.forEach(function (sh) { pushDrawItem(sh.y + 18, "shot", sh); });
    if (G.ally) pushDrawItem(G.ally.y + 10, "ally", G.ally);
    if (G.miniTornado) pushDrawItem(G.miniTornado.y + 8, "minitornado", G.miniTornado);
  }
  drawItems.sort(drawItemCmp);
  for (var di2 = 0; di2 < drawItems.length; di2++) {
    var it = drawItems[di2];
    if (proj) {
      var z25 = typeof height25ZForItem === "function" ? height25ZForItem(it) : 0;
      PROJ25.curZ = z25;
      ctx.save();
      ctx.translate(0, (PROJ25.k - 1) * it.y - z25);
      if ((it.kind === "player" || it.kind === "enemy" || it.kind === "npc" ||
           it.kind === "ally" || it.kind === "escort") && it.ref) {
        var depthS = 1 + Math.max(-0.5, Math.min(0.5,
          (it.y - RC.y) / Math.max(1, proj25ViewH()))) * 0.07;
        ctx.translate(it.ref.x, it.y);
        ctx.scale(depthS, depthS);
        ctx.translate(-it.ref.x, -it.y);
      }
      if (typeof occlusion25Alpha === "function") {
        var oa = occlusion25Alpha(it);
        if (oa < 1) ctx.globalAlpha = oa;
      }
    }
    if (it.kind === "fx") drawFxInst(it.ref, "front");
    else if (it.kind === "obstacle") drawObstacle(it.ref);
    else if (it.kind === "prop") drawSceneProp(it.ref);
    else if (it.kind === "npc") drawNPC(it.ref);
    else if (it.kind === "defense") drawDefense(it.ref);
    else if (it.kind === "escort") drawEscort(it.ref);
    else if (it.kind === "player") drawPlayer(it.ref);
    else if (it.kind === "explore") exploreDrawItem(it.ref);
    else if (it.kind === "tall25") draw25TallProp(it.ref);
    else if (it.kind === "corpse") drawCorpses(it.ref);
    else if (it.kind === "proj") drawProjectiles(it.ref);
    else if (it.kind === "shot") drawShots(it.ref);
    else if (it.kind === "ally") drawAlly();
    else if (it.kind === "minitornado") drawMiniTornado();
    else drawEnemyDispatch(it.ref);
    if (proj) { ctx.restore(); PROJ25.curZ = 0; }
    drawItemPool.push(it);
  }
  drawItems.length = 0;
  if (!proj) {
    drawCorpses();
    drawAimGuide();
    drawProjectiles();
    drawShots();
    if (typeof drawTempShotsAndFx === "function") drawTempShotsAndFx();
    drawAlly();
    drawMiniTornado();
  } else {
    ctx.save(); ctx.scale(1, PROJ25.k); drawAimGuide(); ctx.restore();
    if (typeof drawTempShotsAndFx === "function") drawTempShotsAndFx();
  }
  if (proj && G.tornado) {
    ctx.save();
    ctx.translate(0, (PROJ25.k - 1) * (G.tornado.y + 8));
    drawTornadoColumn();
    ctx.restore();
  } else drawTornadoColumn();
  drawFxLayer("front");
  drawDynamicEventFront();

  var lastParticleColor = null;
  for (var pti = 0; pti < G.particles.length; pti++) {
    var pt = G.particles[pti];
    if (pt.x < RC.x - 24 || pt.x > RC.x + proj25ViewW() + 24 ||
        pt.y < RC.y - 24 || pt.y > RC.y + proj25ViewH() + 24) continue;
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife * 1.6));
    if (pt.color !== lastParticleColor) {
      lastParticleColor = pt.color; ctx.fillStyle = pt.color;
    }
    ctx.fillRect(Math.round(pt.x - pt.size / 2),
      Math.round((proj ? pt.y * PROJ25.k -
        (typeof height25ZAt === "function" ? height25ZAt(pt.x, pt.y) : 0)
        : pt.y) - pt.size / 2),
      Math.round(pt.size), Math.round(pt.size));
  }
  ctx.globalAlpha = 1;
  if (G.floaters.length) {
    ctx.textAlign = "center";
    /* número de dano compensa parte do zoom: lê na horda sem virar cartaz */
    var flComp = Math.pow(1 / CAMERA.zoom, 0.55);
    ctx.lineWidth = 5 * flComp; ctx.strokeStyle = "rgba(13,7,4,.9)";
    for (var fli = 0; fli < G.floaters.length; fli++) {
      var fl = G.floaters[fli];
      if (fl.x < RC.x - 90 || fl.x > RC.x + proj25ViewW() + 90 ||
          fl.y < RC.y - 40 || fl.y > RC.y + proj25ViewH() + 40) continue;
      var sz = Math.round(fl.size * (1 + fl.pop * 0.3) * flComp);
      ctx.font = floaterFont(sz);
      ctx.globalAlpha = Math.max(0, Math.min(1, fl.life / 0.28));
      var flY = proj ? fl.y * PROJ25.k -
        (typeof height25ZAt === "function" ? height25ZAt(fl.x, fl.y) : 0) : fl.y;
      ctx.strokeText(fl.text, fl.x, flY);
      ctx.fillStyle = fl.color; ctx.fillText(fl.text, fl.x, flY);
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  /* atmosfera do horário: véu de cor + halos de luz + partículas
     luminosas + primeiro plano nas bordas (indicadores vêm depois) */
  try {
    drawAtmosphere(); /* tint + paleta quantizada + dithering (cache) */
    drawLightHalos(lightSources);
    drawGodRays();      /* raios falsos entre árvores no entardecer */
    drawSceneParticles(lightSources);
    drawLightning();    /* flash contido da tempestade */
    drawForegroundFrame();
  } catch (e) { atmoCache = null; /* atmosfera é enfeite: jogo segue sem ela */ }

  /* céu escurece no aviso do tornado e no apagão — sem esconder o jogo */
  var dark = 0;
  if (G.tornado) dark = Math.max(dark, G.tornado.phase === "warn"
    ? 0.16 + (1 - G.tornado.t / TORNADO_DEF.warnTime) * 0.16 : 0.24);
  if (G.blackoutT > 0) dark = Math.max(dark, 0.34 * Math.min(1, G.blackoutT / 1.5));
  if (dark > 0) {
    ctx.fillStyle = "rgba(18,16,34," + (SETTINGS.reducedFx ? dark * 0.6 : dark) + ")";
    ctx.fillRect(0, 0, view.w, view.h);
    if (G.blackoutT > 0) { /* halo de luz ao redor do jogador (gradiente
       em cache; centro quantizado a 16px, indistinguível no véu) */
      var pScr = worldToScreen(G.player.x, G.player.y);
      var px = Math.round(pScr.x / 16) * 16;
      var py = Math.round(pScr.y / 16) * 16;
      var haloKey = px + "," + py;
      if (!blackoutHaloCache || blackoutHaloCache.key !== haloKey) {
        var halo = ctx.createRadialGradient(px, py, 60, px, py, 300);
        halo.addColorStop(0, "rgba(255,209,102,.20)");
        halo.addColorStop(1, "rgba(10,8,20,.38)");
        blackoutHaloCache = { key: haloKey, grad: halo };
      }
      ctx.fillStyle = blackoutHaloCache.grad; ctx.fillRect(0, 0, view.w, view.h);
    }
  }
  if (G.state === "playing" || G.state === "dialogue") {
    drawIndicators();
    if (typeof drawTempIndicators === "function") drawTempIndicators();
  }
  if (typeof exploreDrawScreenFx === "function") exploreDrawScreenFx();
  /* vinheta por clima + banho de cor do capítulo pré-renderizados num
     canvas (cache por tamanho/horário/bioma): 1 blend em vez de 2 */
  var vigKey = view.w + "x" + view.h + "|" + sceneTime().id + "|" + currentBiome;
  if (!vignetteCache || vignetteCache.key !== vigKey) {
    var vTime = sceneTime().id;
    var vc = document.createElement("canvas");
    vc.width = Math.max(2, view.w); vc.height = Math.max(2, view.h);
    var vg = vc.getContext("2d");
    var grad = vg.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * 0.42, view.w / 2, view.h / 2, Math.max(view.w, view.h) * 0.78);
    grad.addColorStop(0, vTime === "noite" ? "rgba(80,110,190,0.04)"
      : vTime === "entardecer" ? "rgba(255,150,80,0.06)" : "rgba(255,220,160,0.04)");
    grad.addColorStop(1, vTime === "noite" ? "rgba(4,6,20,0.52)"
      : vTime === "entardecer" ? "rgba(36,12,20,0.44)" : "rgba(24,10,4,0.30)");
    vg.fillStyle = grad; vg.fillRect(0, 0, view.w, view.h);
    /* Fase 6: banho de cor por capítulo — entardecer quente na praça,
       verde-azulado fresco na mata. Véu leve, nunca sobre a telegrafia. */
    vg.fillStyle = currentBiome === 2 ? "rgba(29,90,107,.05)" : "rgba(214,90,47,.04)";
    vg.fillRect(0, 0, view.w, view.h);
    vignetteCache = { key: vigKey, canvas: vc };
  }
  ctx.drawImage(vignetteCache.canvas, 0, 0, view.w, view.h);
  if (!G.player.dead && G.player.hp <= G.player.maxHp * 0.28 &&
      (G.state === "playing" || G.state === "dialogue")) {
    var pulse = SETTINGS.reducedFx ? 0.16 : 0.13 + Math.sin(G.time * 5) * 0.07;
    var lowKey = view.w + "x" + view.h;
    if (!lowHpGradCache || lowHpGradCache.key !== lowKey) {
      var low = ctx.createRadialGradient(view.w / 2, view.h / 2,
        Math.min(view.w, view.h) * 0.34, view.w / 2, view.h / 2,
        Math.max(view.w, view.h) * 0.72);
      low.addColorStop(0, "rgba(160,20,10,0)");
      low.addColorStop(1, "rgba(160,20,10,1)");
      lowHpGradCache = { key: lowKey, grad: low };
    }
    ctx.globalAlpha = pulse;
    ctx.fillStyle = lowHpGradCache.grad; ctx.fillRect(0, 0, view.w, view.h);
    ctx.globalAlpha = 1;
  }
  drawGrain(); /* grão sutil (só tier alto, sem reduced-motion) */
  drawScreenFx();
}

