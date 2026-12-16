function drawEnemyDispatch(e) {
  if (e.mode === "supremeTele" || e.mode === "supremeExec")
    drawAura("circulo_roxo", e.x, e.y + e.r * 0.4, e.r * 2.1,
      e.mode === "supremeTele" ? 0.75 : 0.5, -G.time * 1.8, 0.45);
  else if (e.elite === "leader" && !e.dead)
    drawAura("raio", e.x, e.y + 12, 90, 0.28, G.time * 0.7, 0.42);
  drawEntityOutline(e); /* silhueta/contorno seletivo por ameaça */
  var aimShow = G.player.aimRef === e && G.player.aimT > 0 &&
    ((typeof debugOn !== "undefined" && debugOn) ||
     (SETTINGS.aimIndicator !== false && G.player.weapon === "estilingue"));
  if (aimShow) { /* indicador discreto do alvo assistido */
    var strong = typeof debugOn !== "undefined" && debugOn;
    ctx.strokeStyle = "rgba(87,199,184," + (strong ? 0.9 : 0.55) + ")";
    ctx.lineWidth = 2 / Math.sqrt(CAMERA.zoom);
    var bobA = SETTINGS.reducedFx ? 0 : Math.sin(G.time * 6) * 2.5;
    var ay = e.y - e.r - 26 + bobA, as = strong ? 7 : 5.5;
    ctx.beginPath();
    ctx.moveTo(e.x, ay - as); ctx.lineTo(e.x + as, ay);
    ctx.lineTo(e.x, ay + as); ctx.lineTo(e.x - as, ay);
    ctx.closePath(); ctx.stroke();
    ctx.fillStyle = "rgba(87,199,184," + (strong ? 0.9 : 0.55) + ")";
    ctx.fillRect(e.x - 1.5, ay - 1.5, 3, 3);
  }
  if (e.state === "spawn") { /* surgindo: anel tracejado avisa onde nasce */
    ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.lineWidth = 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, e.r + 14, (e.r + 14) * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (e.isHuntTarget) {
    var hpulse = 0.65 + Math.sin(G.time * 6) * 0.3;
    ctx.strokeStyle = "rgba(255,209,102," + hpulse + ")"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, e.r + 20, (e.r + 20) * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
    label(e.x, e.y - e.r - 48, "◎ " + (e.huntName || "Alvo"));
  }
  drawEliteMark(e);
  if (e.ecoHidden && typeof ecoDrawAmbush === "function") { ecoDrawAmbush(e); return; }
  if (typeof ecoDrawOverlays === "function") ecoDrawOverlays(e);
  if (e.type === "dog") drawDog(e);
  else if (e.type === "brute") drawBrute(e);
  else if (e.type === "wasp") drawWasp(e);
  else if (e.type === "boar") drawBoar(e);
  else if (e.type === "slinger") drawSlinger(e);
  else if (e.type === "carcara") drawCarcara(e);
  else if (e.type === "fire") drawFire(e);
  else if (e.type === "horn") drawHorn(e);
  else if (e.type === "combat_robot") drawRobot(e);
  else if (e.type.indexOf("zombie_") === 0) drawZombie(e);
  else if (e.type === "boss_tita") drawTitan(e);
  else if (e.type === "mut_bull" || e.type === "boss_touro_alfa") drawMutBull(e);
  else if (e.type === "boss_imperador") drawEmperor(e);
  else if (e.type.indexOf("alien_") === 0) drawAlien(e);
  else if (e.bossKind === "carcRei") drawKing(e);
  else if (e.bossKind === "boitata") drawBoitata(e);
  else if (e.type === "boss" && BOSSES[e.bossKind] && BOSSES[e.bossKind].campaign)
    drawCampaignCreature(e, true);
  else if (e.def && e.def.arch) drawCampaignCreature(e, false);
  else drawBoss(e);
}

/* chão: rastros de fogo, explosões telegrafadas, drops, projéteis, tornado */
function drawFirePatches() {
  G.firePatches.forEach(function (fp) {
    if (fp.x < RC.x - 60 || fp.x > RC.x + camViewW() + 60 || fp.y < RC.y - 60 || fp.y > RC.y + camViewH() + 60) return;
    var fade = Math.min(1, fp.life / 0.8);
    ctx.globalAlpha = 0.5 * fade;
    ctx.fillStyle = "#a33a14";
    ctx.beginPath(); ctx.ellipse(fp.x, fp.y, fp.r, fp.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = fade;
    for (var i = 0; i < 4; i++) {
      var fx = fp.x + Math.sin(fp.seed + i * 2.4) * fp.r * 0.55;
      var fh = 10 + Math.sin(G.time * 14 + fp.seed + i * 1.9) * 5;
      R(fx - 3, fp.y - fh, 7, fh, i % 2 ? "#ff8a3d" : "#ffd166");
    }
    ctx.globalAlpha = 1;
  });
}
function drawExplosions() {
  G.explosions.forEach(function (ex) {
    if (ex.x < RC.x - ex.r - 40 || ex.x > RC.x + camViewW() + ex.r + 40 ||
        ex.y < RC.y - ex.r - 40 || ex.y > RC.y + camViewH() + ex.r + 40) return;
    var prog = 1 - Math.max(0, ex.t) / ex.max;
    ctx.fillStyle = "rgba(255,110,40," + (0.14 + prog * 0.22) + ")";
    ctx.beginPath(); ctx.ellipse(ex.x, ex.y + 10, ex.r, ex.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,80,30,.35)";
    ctx.beginPath(); ctx.ellipse(ex.x, ex.y + 10, ex.r * prog, ex.r * 0.45 * prog, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,210,170,.95)"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.ellipse(ex.x, ex.y + 10, ex.r, ex.r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    var swell = 14 + prog * 22 + Math.sin(G.time * 30) * 3;
    R(ex.x - swell / 2, ex.y - swell, swell, swell, prog > 0.7 ? "#ffd166" : "#ff8a3d");
    R(ex.x - swell / 4, ex.y - swell * 0.8, swell / 2, swell / 2, "#fff3dd");
    if (ex.bomb) {
      ctx.fillStyle = "#2a1608"; ctx.font = "800 17px Sora, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("✸", ex.x, ex.y - swell - 6);
    }
  });
}
function drawPickups() {
  G.pickups.forEach(function (pk) {
    if (proj25On()) {
      ctx.save();
      ctx.translate(0, (PROJ25.k - 1) * (pk.y + 8) -
        (typeof height25ZAt === "function" ? height25ZAt(pk.x, pk.y) : 0));
      drawPickupOne(pk);
      ctx.restore();
      return;
    }
    drawPickupOne(pk);
  });
}
function drawPickupOne(pk) {
  {
    if (pk.x < RC.x - 60 || pk.x > RC.x + camViewW() + 60 || pk.y < RC.y - 80 || pk.y > RC.y + camViewH() + 60) return;
    if (pk.life < 4 && Math.floor(G.time * 6) % 2 === 0) return; /* piscando: vai sumir */
    var bobY = Math.sin(pk.t * 4) * 3;
    shadow(pk.x, pk.y + 8, 11);
    /* surge com pop elástico (overshoot) e assenta */
    var popAge = Math.min(1, (pk.age || 0) / 0.28);
    var popS = 1 + (1 - popAge) * (1 - popAge) * -0.55 +
      Math.sin(popAge * Math.PI) * 0.22 * animAmp();
    ctx.save(); ctx.translate(pk.x, pk.y - 4 + bobY); ctx.scale(popS, popS);
    ctx.translate(-pk.x, -(pk.y - 4 + bobY));
    if (pk.kind === "coin") {
      var sq = Math.abs(Math.cos(pk.t * 3.2));
      ctx.fillStyle = "#8a5a10";
      ctx.beginPath(); ctx.ellipse(pk.x, pk.y - 6 + bobY, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e8a13a";
      ctx.beginPath(); ctx.ellipse(pk.x, pk.y - 6 + bobY, 3 + sq * 5, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.beginPath(); ctx.ellipse(pk.x - 2, pk.y - 9 + bobY, 2 + sq * 2, 4, 0, 0, Math.PI * 2); ctx.fill();
    } else if (pk.kind === "tech") { /* carga tecnológica: losango + raio */
      ctx.strokeStyle = "rgba(125,216,255,.95)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(pk.x, pk.y + 8, 26 + Math.sin(pk.t * 5) * 3, 11, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#123a4d";
      ctx.beginPath();
      ctx.moveTo(pk.x, pk.y - 24 + bobY); ctx.lineTo(pk.x + 16, pk.y - 6 + bobY);
      ctx.lineTo(pk.x, pk.y + 12 + bobY); ctx.lineTo(pk.x - 16, pk.y - 6 + bobY);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#7dd8ff"; ctx.lineWidth = 2.5; ctx.stroke();
      if (!drawUiIcon("choque", pk.x, pk.y - 6 + bobY, 30)) {
        ctx.fillStyle = "#ffe9c4"; ctx.font = "800 16px Sora, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("⚡", pk.x, pk.y + 1 + bobY);
      }
    } else if (pk.kind === "item") { /* carga da missão coletar */
      ctx.strokeStyle = "rgba(87,199,184,.9)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(pk.x, pk.y + 8, 27 + Math.sin(pk.t * 5) * 3, 12, 0, 0, Math.PI * 2); ctx.stroke();
      R(pk.x - 17, pk.y - 20 + bobY, 34, 28, "#8a5f34");
      R(pk.x - 17, pk.y - 20 + bobY, 34, 8, "#a97744");
      R(pk.x - 4, pk.y - 20 + bobY, 8, 28, "#57c7b8");
      if (!drawUiIcon("bau", pk.x, pk.y - 8 + bobY, 34)) {
        ctx.fillStyle = "#ffe9c4"; ctx.font = "800 15px Sora, sans-serif"; ctx.textAlign = "center";
        ctx.fillText("▣", pk.x, pk.y - 28 + bobY);
      }
    } else if (pk.kind === "consumable") { /* saquinho do consumível */
      var cdef2 = CONSUMABLES[pk.value] || CONSUMABLES.bomba;
      ctx.strokeStyle = cdef2.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(pk.x, pk.y + 8, 24 + Math.sin(pk.t * 5) * 3, 10, 0, 0, Math.PI * 2); ctx.stroke();
      if (!drawUiIcon(cdef2.id, pk.x, pk.y - 4 + bobY, 34)) {
        R(pk.x - 12, pk.y - 14 + bobY, 24, 22, "#3a2415");
        R(pk.x - 12, pk.y - 14 + bobY, 24, 6, cdef2.color);
        ctx.fillStyle = cdef2.color; ctx.font = "800 16px Sora, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(cdef2.icon, pk.x, pk.y - 20 + bobY);
      }
    } else { /* cuia de mate da cura */
      R(pk.x - 10, pk.y - 12 + bobY, 20, 15, "#6b4426");
      R(pk.x - 10, pk.y - 12 + bobY, 20, 5, "#7dd87d");
      R(pk.x - 6, pk.y + 3 + bobY, 12, 4, "#4a2c1c");
      ctx.strokeStyle = "#cfd8dd"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pk.x + 4, pk.y - 12 + bobY); ctx.lineTo(pk.x + 13, pk.y - 24 + bobY); ctx.stroke();
      ctx.fillStyle = "#7dd87d"; ctx.font = "800 15px Sora, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("+", pk.x, pk.y - 20 + bobY);
    }
    ctx.restore();
  }
}
function drawProjectiles(only) {
  G.projectiles.forEach(function (pr) {
    if (only && pr !== only) return;
    if (pr.x < RC.x - 80 || pr.x > RC.x + camViewW() + 80 ||
        pr.y < RC.y - 80 || pr.y > RC.y + camViewH() + 80) return;
    shadow(pr.x, pr.y + 16, 7);
    if (pr.kind === "plasma") {
      ctx.strokeStyle = "rgba(125,255,203,.75)"; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(pr.x - pr.vx * 0.07, pr.y - pr.vy * 0.07);
      ctx.lineTo(pr.x, pr.y); ctx.stroke();
      ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx));
      ctx.scale(1.35, 0.78);
      ctx.fillStyle = "#b388ff";
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#eafff5";
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 4, 0, Math.PI * 2); ctx.fill();
      return;
    }
    ctx.save(); ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.scale(1.3, 0.78); /* stretch na direção do voo */
    R(-5, -5, 10, 10, "#7d7468"); R(-5, -5, 10, 4, "#a39a8c");
    ctx.restore();
    ctx.strokeStyle = "rgba(255,233,196,.55)"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pr.x - pr.vx * 0.05, pr.y - pr.vy * 0.05);
    ctx.lineTo(pr.x, pr.y); ctx.stroke();
  });
}
function drawShots(only) {
  G.shots.forEach(function (sh) {
    if (only && sh !== only) return;
    if (sh.x < RC.x - 80 || sh.x > RC.x + camViewW() + 80 ||
        sh.y < RC.y - 80 || sh.y > RC.y + camViewH() + 80) return;
    shadow(sh.x, sh.y + 18, 6);
    ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(Math.atan2(sh.vy, sh.vx));
    ctx.scale(1.35, 0.75); /* pedra esticada na direção do tiro */
    R(-5, -5, 10, 10, "#8d8478"); R(-5, -5, 10, 4, "#c4b8a8");
    ctx.restore();
    ctx.strokeStyle = "rgba(255,233,196,.6)"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sh.x - sh.vx * 0.045, sh.y - sh.vy * 0.045);
    ctx.lineTo(sh.x, sh.y); ctx.stroke();
  });
}
function drawAlly() {
  var a = G.ally;
  if (!a) return;
  var count = G.player.flags.ally || 1;
  for (var i = 0; i < count; i++) {
    var ox = i === 0 ? 0 : -34, oy = i === 0 ? 0 : 16;
    var bob = Math.abs(Math.sin(a.walk + i * 2)) * 3;
    shadow(a.x + ox, a.y + oy + 10, 15);
    ctx.save(); ctx.translate(Math.round(a.x + ox), Math.round(a.y + oy)); animApply(a, 10);
    if (i > 0) ctx.globalAlpha = 0.75;
    ctx.scale(Math.cos(a.facing) < 0 ? -1 : 1, 1);
    var trot = Math.sin(a.walk + i * 2) * 5;
    R(-12 + trot * 0.5, 1, 5, 10, "#a97e4c"); R(7 - trot * 0.5, 1, 5, 10, "#a97e4c");
    R(-16, -11 - bob, 32, 15, "#c98a2e");
    R(-16, -11 - bob, 32, 5, "#dda53e");
    R(-24 + animAppX(a), -15 - bob + Math.sin(G.time * 10 + i) * 3 + animAppY(a), 10, 5, "#a97e4c"); /* rabo */
    R(13, -17 - bob, 14, 13, "#dda53e");
    R(24, -11 - bob, 9, 7, "#c98a2e");
    R(30, -13 - bob, 4, 4, "#241a10");
    R(15 + animAppX(a) * 0.7, -24 - bob + animAppY(a) * 0.7, 6, 9, "#a97e4c"); /* orelha */
    R(21, -13 - bob, 4, 4, "#241a10");
    R(10, -9 - bob, 5, 10, "#57c7b8");
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function drawMiniTornado() {
  var t = G.miniTornado;
  if (!t) return;
  ctx.fillStyle = "rgba(87,199,184,.16)";
  ctx.beginPath(); ctx.ellipse(t.x, t.y + 8, t.radius, t.radius * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(191,232,224,.75)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(t.x, t.y + 8, t.radius, t.radius * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.globalAlpha = 0.66;
  for (var i = 0; i < 8; i++) {
    var f = i / 7, y = t.y + 4 - f * 165;
    var w = 34 + f * 62;
    var sway = Math.sin(t.age * 4 + f * 5) * (6 + f * 18);
    var spin = Math.sin(t.age * 12 + i * 1.4);
    ctx.fillStyle = i % 2 ? "rgba(191,232,224,.85)" : "rgba(120,190,180,.85)";
    ctx.beginPath();
    ctx.ellipse(t.x + sway + spin * w * 0.14, y, w * (0.8 + Math.abs(spin) * 0.25), 10 + f * 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawTornadoGround() {
  var t = G.tornado;
  if (!t) return;
  if (t.phase === "warn") { /* trajeto marcado no chão durante o aviso */
    var len = Math.hypot(t.vx, t.vy) * t.dur;
    var ang = Math.atan2(t.vy, t.vx);
    ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(ang);
    ctx.fillStyle = "rgba(87,199,184,.16)";
    ctx.fillRect(0, -t.radius, len, t.radius * 2);
    ctx.strokeStyle = "rgba(191,232,224,.85)"; ctx.lineWidth = 3; ctx.setLineDash([16, 12]);
    ctx.strokeRect(0, -t.radius, len, t.radius * 2);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(191,232,224,.9)";
    for (var i = 0; i < 5; i++) {
      var cxp = 90 + i * (len / 5);
      ctx.beginPath(); ctx.moveTo(cxp, -22); ctx.lineTo(cxp + 30, 0); ctx.lineTo(cxp, 22);
      ctx.lineTo(cxp + 9, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = "rgba(255,209,102,.95)"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(t.x, t.y, t.radius, t.radius * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    label(t.x, t.y - t.radius * 0.5 - 14,
      (t.kind === "tornado" ? "Tornado em " : "Redemoinho em ") + Math.max(1, Math.ceil(t.t)) + "s");
    return;
  }
  ctx.fillStyle = "rgba(90,70,50,.35)";
  ctx.beginPath(); ctx.ellipse(t.x, t.y + 8, t.radius, t.radius * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(226,196,145,.6)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(t.x, t.y + 8, t.radius, t.radius * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
}
function drawTornadoColumn() {
  var t = G.tornado;
  if (!t || t.phase !== "active") return;
  var fade = Math.min(1, t.t / 1.2, (t.dur - t.t) / 0.8 + 0.2);
  var H = t.kind === "tornado" ? 300 : 215;
  var baseW = t.radius * 0.62, topW = t.radius * 1.25;
  ctx.save();
  ctx.globalAlpha = 0.62 * fade; /* translúcido: jogador e telegrafia seguem visíveis */
  var bands = 11;
  for (var i = 0; i < bands; i++) {
    var f = i / (bands - 1);
    var y = t.y + 6 - f * H;
    var w = baseW + (topW - baseW) * Math.pow(f, 1.4);
    var sway = Math.sin(t.age * 3.2 + f * 5 + t.seed) * (8 + f * 26);
    var spin = Math.sin(t.age * 11 + i * 1.35);
    ctx.fillStyle = i % 2 ? "rgba(201,178,140,.85)" : "rgba(160,132,98,.85)";
    ctx.beginPath();
    ctx.ellipse(t.x + sway + spin * w * 0.14, y, w * (0.82 + Math.abs(spin) * 0.25), 13 + f * 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(246,232,212,.5)";
    ctx.beginPath();
    ctx.ellipse(t.x + sway - w * 0.3, y - 4, w * 0.42, 7 + f * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  /* destroços orbitando */
  for (var d = 0; d < 9; d++) {
    var da = t.age * 6.5 + d * 2.4;
    var df = (d % 5) / 5;
    var dw = baseW + (topW - baseW) * df;
    var dx = t.x + Math.cos(da) * dw + Math.sin(t.age * 3.2 + df * 5) * 14;
    var dy = t.y - df * H + Math.sin(da) * 12;
    R(dx - 4, dy - 3, 8, 6, d % 3 ? "#7a5a38" : "#b93a2b");
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawBoss(e) {
  // faixa telegrafada da investida
  if (e.mode === "telegraph") {
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.rotate(Math.atan2(e.chargeDy, e.chargeDx));
    var pulse = 0.22 + Math.sin(G.time * 16) * 0.09;
    ctx.fillStyle = "rgba(214,58,47," + pulse + ")";
    ctx.fillRect(30, -44, 470, 88);
    ctx.strokeStyle = "rgba(255,120,100,.9)"; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
    ctx.strokeRect(30, -44, 470, 88);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,180,160,.95)";
    for (var ci = 0; ci < 4; ci++) {
      var cxp = 110 + ci * 105;
      ctx.beginPath(); ctx.moveTo(cxp, -20); ctx.lineTo(cxp + 26, 0); ctx.lineTo(cxp, 20); ctx.lineTo(cxp + 8, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  var headDown = e.mode === "telegraph" || e.mode === "charge";
  var bob = Math.abs(Math.sin(e.walk)) * 4;
  shadow(e.x, e.y + 38, 58);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.5;
  ctx.scale(Math.cos(e.facing) < 0 ? -1 : 1, 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); if (e.mode === "stunned") {
      for (var si2 = 0; si2 < 3; si2++) {
        var sa2 = G.time * 4.4 + si2 * 2.1;
        ctx.fillStyle = "#ffd166"; ctx.font = "800 17px Sora, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("★", e.x + Math.cos(sa2) * 34, e.y - 66 + Math.sin(sa2) * 9);
      }
      label(e.x, e.y - 92, "Atordoado — ataque!");
    } return; }
  var gallop = Math.sin(e.walk) * 10;
  // patas
  R(-42 + gallop * 0.6, 16, 13, 26, C("#4a2c1c")); R(26 - gallop * 0.6, 16, 13, 26, C("#4a2c1c"));
  R(-28 - gallop * 0.6, 18, 13, 24, C("#5b3822")); R(40 + gallop * 0.6, 18, 13, 24, C("#5b3822"));
  R(-44 + gallop * 0.6, 40, 16, 7, C("#241a10")); R(38 + gallop * 0.6, 40, 16, 7, C("#241a10"));
  // corpo e cupim
  R(-58, -34 - bob, 112, 54, C("#6e3f24"));
  R(-58, -34 - bob, 112, 15, C("#7f4c2c"));
  R(8, -52 - bob, 44, 24, C("#5b3320"));
  R(-58, 8 - bob, 112, 12, C("#59331f"));
  // manchas
  R(-40, -22 - bob, 24, 16, C("#59331f")); R(-6, -8 - bob, 18, 13, C("#7f4c2c"));
  // rabo
  var tw = Math.sin(G.time * 6) * 7;
  R(-66 + animAppX(e) * 0.6, -30 - bob, 9, 34, C("#4a2c1c"));
  R(-69 + animAppX(e), 2 - bob + tw * 0.4 + animAppY(e), 14, 13, C("#2e1c10")); /* rabo com atraso */
  // cabeça
  var hy = headDown ? 2 : -26 - bob;
  R(46, hy, 42, 38, C("#7f4c2c"));
  R(72, hy + 18, 22, 22, C("#96603a"));
  R(80, hy + 26, 6, 6, C("#3a2114")); R(88, hy + 26, 5, 6, C("#3a2114"));
  if (headDown && Math.random() < 0.4) { /* vapor das narinas vira partícula no update */ }
  // argola no focinho
  ctx.strokeStyle = C("#ffd166"); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(84, hy + 46, 9, 0, Math.PI * 2); ctx.stroke();
  // chifres
  ctx.strokeStyle = C("#f0e2c8"); ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(52, hy + 2); ctx.quadraticCurveTo(38, hy - 22, 52, hy - 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(76, hy); ctx.quadraticCurveTo(88, hy - 26, 104, hy - 30); ctx.stroke();
  // olho furioso
  R(58, hy + 10, 7, 7, e.mode === "stunned" ? "#241a10" : "#ff3b2f");
  R(54, hy + 4, 14, 5, C("#3a2114"));
  ctx.restore();
  if (e.mode === "stunned") {
    for (var si = 0; si < 3; si++) {
      var sa = G.time * 4.4 + si * 2.1;
      var sxp = e.x + Math.cos(sa) * 34, syp = e.y - 66 + Math.sin(sa) * 9;
      ctx.fillStyle = "#ffd166"; ctx.font = "800 17px Sora, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("★", sxp, syp);
    }
    label(e.x, e.y - 92, "Atordoado — ataque!");
  }
}

function drawArrow(cx, cy, a, color, count, labelText, shape) {
  /* Fase 2: forma + cor — losango atrás da seta marca elite/chefe fora da
     tela (não depende só da cor); "!" marca grupo já preparando golpe. */
  if (shape === "diamond") {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "rgba(24,13,7,.92)"; ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.rect(-15, -15, 30, 30); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
  ctx.fillStyle = color; ctx.strokeStyle = "rgba(13,7,4,.85)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-9, -10); ctx.lineTo(-4, 0); ctx.lineTo(-9, 10); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
  if (shape === "danger") {
    ctx.fillStyle = "#ff3b2f"; ctx.font = "800 18px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(13,7,4,.9)";
    ctx.strokeText("!", cx, cy - 20); ctx.fillText("!", cx, cy - 20);
  }
  if (count > 1) { /* selo com a quantidade daquele lado (horda legível) */
    ctx.fillStyle = "rgba(24,13,7,.92)";
    ctx.beginPath(); ctx.arc(cx + 13, cy - 13, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffe9c4"; ctx.font = "800 11px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(String(count), cx + 13, cy - 9);
  }
  if (labelText) label(Math.max(48, Math.min(view.w - 48, cx)), cy - 22, labelText, true);
}
function offscreenPos(x, y) {
  var sp = worldToScreen(x, y), sx = sp.x, sy = sp.y, m = 34;
  if (sx > -20 && sx < view.w + 20 && sy > -20 && sy < view.h + 20) return null;
  /* Fase 2: seta nunca nasce atrás da HUD do topo nem dos controles de baixo */
  var topM = view.w < 640 ? 156 : (view.h <= 480 ? 104 : 96);
  if (G.boss && !G.boss.dead) topM += 56; /* seta abaixo da barra do chefe */
  else if (G.defense && G.mission && (G.mission.kind === "defend" || G.mission.kind === "escort")) topM += 42;
  var botM = view.w < 640 ? 176 : (view.h <= 480 ? 152 : (view.w <= 860 ? 132 : 40));
  var cx = Math.max(m, Math.min(view.w - m, sx));
  var cy = Math.max(topM, Math.min(view.h - botM, sy));
  return { cx: cx, cy: cy, a: Math.atan2(sy - cy, sx - cx), d: Math.hypot(sx - cx, sy - cy) };
}
/* Desenho dos eventos dinâmicos: arte original por código, telegrafia por
   forma + cor + rótulo. Qualidade reduzida corta decoração, nunca o aviso. */
function drawDynamicEventGround() {
  var ev = G.eventDirector && G.eventDirector.active;
  if (!ev) return;
  var def = ev.def, pulse = SETTINGS.reducedFx ? 0 : Math.sin(G.time * 6) * 0.035;
  var prep = ev.phase === "prep";
  ctx.save();
  ctx.globalAlpha = prep ? 0.16 : 0.13;
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.ellipse(ev.x, ev.y + 8, ev.radius * (1 + pulse), ev.radius * 0.46 * (1 + pulse),
    0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = def.color;
  ctx.lineWidth = prep ? 4 : 3;
  ctx.setLineDash(prep ? [16, 10] : [10, 12]);
  ctx.beginPath();
  ctx.ellipse(ev.x, ev.y + 8, ev.radius * (1 + pulse), ev.radius * 0.46 * (1 + pulse),
    0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (prep) {
    var frac = 1 - Math.max(0, ev.t) / def.prepTime;
    ctx.strokeStyle = "#fff3dd"; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(ev.x, ev.y + 8, ev.radius * frac, ev.radius * 0.46 * frac,
      0, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    label(ev.x, ev.y - ev.radius * 0.46 - 18,
      def.icon + " " + def.name + " em " + Math.max(1, Math.ceil(ev.t)) + "s");
  }
  if (ev.id === "area_contaminada") {
    var dots = SETTINGS.reducedFx || QUALITY.tier >= 2 ? 7 : 18;
    for (var i = 0; i < dots; i++) {
      var a = i * 2.39996 + ev.seed * 0.0001;
      var rr = ev.radius * (0.22 + (i % 5) * 0.16);
      var x = ev.x + Math.cos(a) * rr;
      var y = ev.y + Math.sin(a) * rr * 0.46 + Math.sin(G.time * 2.4 + i) * 3;
      R(x - 4, y - 4, 8, 8, i % 3 ? "#9be15d" : "#d8ff9a");
      if (i % 4 === 0) {
        R(x - 3, y - 18, 6, 15, "#6d9a3e");
        R(x - 6, y - 22, 12, 6, "#9be15d");
      }
    }
    if (!prep) label(ev.x, ev.y - ev.radius * 0.46 - 18, "☣ ÁREA CONTAMINADA");
  }
  if (ev.id === "zumbis_roboticos") {
    var zn = SETTINGS.reducedFx || QUALITY.tier >= 2 ? 6 : 14;
    for (var zi2 = 0; zi2 < zn; zi2++) {
      var za = zi2 * 2.39996 + ev.seed * 0.0001;
      var zr = ev.radius * (0.25 + (zi2 % 4) * 0.18);
      var zx = ev.x + Math.cos(za) * zr;
      var zy = ev.y + Math.sin(za) * zr * 0.46;
      R(zx - 5, zy - 3, 10, 6, zi2 % 3 ? "#546e7a" : "#8a5a3a"); /* sucata */
      if (zi2 % 4 === 0) {
        ctx.fillStyle = "#ff3b2f"; ctx.font = "800 13px Sora, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("☠", zx, zy - 8);
      }
    }
    if (!prep && ev.phase !== "closing")
      label(ev.x, ev.y - ev.radius * 0.46 - 18, "☠ ZONA DE INFECÇÃO");
  }
  if (ev.id === "touro_multiplicador") {
    ctx.strokeStyle = "rgba(255,138,61,.85)"; ctx.lineWidth = 3;
    for (var bi2 = 0; bi2 < 8; bi2++) {
      var ba2 = bi2 / 8 * Math.PI * 2;
      var bx2 = ev.x + Math.cos(ba2) * ev.radius * 0.82;
      var by2 = ev.y + 8 + Math.sin(ba2) * ev.radius * 0.38;
      R(bx2 - 3, by2 - 14, 6, 16, "#8a5f34"); /* estacas do cercado */
      R(bx2 - 6, by2 - 16, 12, 5, "#a97744");
    }
    if (!prep && ev.phase !== "closing")
      label(ev.x, ev.y - ev.radius * 0.46 - 18,
        ev.alfa ? "♟ ARENA DO TOURO ALFA" : "♟ CERCADO DO TOURO MUTANTE");
  }
  if (ev.id === "tesouro_guardado") {
    ctx.strokeStyle = "rgba(255,209,102,.9)"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(ev.x, ev.y + 14, def.params.channelR, def.params.channelR * 0.45,
      0, 0, Math.PI * 2);
    ctx.stroke();
    if (!prep) label(ev.x, ev.y - 76, "▣ TESOURO GUARDADO");
  }

  if (ev.id === "portal_dimensional") {
    /* rachaduras luminosas + símbolos tecnológicos no chão */
    var crackN = SETTINGS.reducedFx || QUALITY.tier >= 2 ? 5 : 9;
    ctx.strokeStyle = prep ? "rgba(179,136,255,.75)" : "rgba(179,136,255,.95)";
    ctx.lineWidth = 3;
    for (var ci2 = 0; ci2 < crackN; ci2++) {
      var ca = ci2 / crackN * Math.PI * 2 + (ev.seed % 10) * 0.13;
      var cx0 = ev.x + Math.cos(ca) * 34, cy0 = ev.y + 16 + Math.sin(ca) * 16;
      ctx.beginPath(); ctx.moveTo(cx0, cy0);
      var seg = prep ? 2 : 3;
      for (var cs = 1; cs <= seg; cs++) {
        var cr = 34 + cs * 34;
        var jitter = Math.sin(ev.seed * 0.001 + ci2 * 7.3 + cs * 2.1) * 14;
        ctx.lineTo(ev.x + Math.cos(ca) * cr + jitter * 0.4,
          ev.y + 16 + Math.sin(ca) * cr * 0.46 + jitter * 0.25);
      }
      ctx.stroke();
    }
    var symN = SETTINGS.reducedFx ? 4 : 8;
    ctx.strokeStyle = "rgba(125,216,255,.85)"; ctx.lineWidth = 2.5;
    for (var si3 = 0; si3 < symN; si3++) {
      var sa2 = si3 / symN * Math.PI * 2 + G.time * (SETTINGS.reducedFx ? 0 : 0.25);
      var sx2 = ev.x + Math.cos(sa2) * 118, sy2 = ev.y + 14 + Math.sin(sa2) * 54;
      if (si3 % 2) {
        ctx.beginPath();
        ctx.moveTo(sx2, sy2 - 9); ctx.lineTo(sx2 + 8, sy2 + 7); ctx.lineTo(sx2 - 8, sy2 + 7);
        ctx.closePath(); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(sx2, sy2, 7, 0, Math.PI * 2); ctx.stroke();
        R(sx2 - 2, sy2 - 2, 4, 4, "#7dd8ff");
      }
    }
    if (!prep && ev.phase !== "closing")
      label(ev.x, ev.y - 178, "◉ NÚCLEO DO PORTAL — destrua!");
  }
  if (ev.id === "invasao_alienigena") {
    /* sombra da nave atravessando o terreno */
    if (ev.ship && ev.ship.active) {
      ctx.fillStyle = "rgba(10,18,24,.42)";
      ctx.beginPath();
      ctx.ellipse(ev.ship.x, ev.ship.y + 150, 210, 62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(10,18,24,.30)";
      ctx.beginPath();
      ctx.ellipse(ev.ship.x, ev.ship.y + 150, 300, 88, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    /* pontos de domínio: triângulos marcados no chão */
    ev.holdPoints.forEach(function (h, hi2) {
      ctx.strokeStyle = "rgba(125,255,203,.8)"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x, h.y - 26); ctx.lineTo(h.x + 24, h.y + 16); ctx.lineTo(h.x - 24, h.y + 16);
      ctx.closePath(); ctx.stroke();
      ctx.fillStyle = "#7dffcb"; ctx.font = "800 13px Sora, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("◍", h.x, h.y + 8);
    });
    /* cápsulas: anel de impacto + feixe de luz */
    ev.capsules.forEach(function (cap) {
      var cprog = 1 - Math.max(0, cap.t) / cap.max;
      ctx.fillStyle = "rgba(125,255,203," + (0.10 + cprog * 0.16) + ")";
      ctx.beginPath();
      ctx.ellipse(cap.x, cap.y + 10, def.params.impactR, def.params.impactR * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(125,255,203,.30)";
      ctx.beginPath();
      ctx.ellipse(cap.x, cap.y + 10, def.params.impactR * cprog,
        def.params.impactR * 0.46 * cprog, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cap.kind === "commander" ? "#ffd166" : "#7dffcb";
      ctx.lineWidth = 3.5; ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.ellipse(cap.x, cap.y + 10, def.params.impactR, def.params.impactR * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(184,255,224,.16)";
      ctx.beginPath();
      ctx.moveTo(cap.x - 16, cap.y - 300); ctx.lineTo(cap.x + 16, cap.y - 300);
      ctx.lineTo(cap.x + 44, cap.y + 12); ctx.lineTo(cap.x - 44, cap.y + 12);
      ctx.closePath(); ctx.fill();
      label(cap.x, cap.y - def.params.impactR * 0.46 - 16,
        cap.kind === "commander" ? "◍ CÁPSULA DE COMANDO!" : "◍ Cápsula descendo!");
    });
    if (!prep && ev.phase !== "closing")
      label(ev.x, ev.y - 178, "◍ ZONA DE INVASÃO");
  }
  ev.zones.forEach(function (z) {
    var prog = 1 - Math.max(0, z.t) / z.max;
    ctx.fillStyle = ev.id === "tempestade_eletrica"
      ? "rgba(125,216,255,.18)"
      : ev.id === "portal_dimensional" ? "rgba(179,136,255,.20)"
      : "rgba(255,138,61,.20)";
    ctx.beginPath(); ctx.ellipse(z.x, z.y + 8, z.r, z.r * 0.46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = ev.id === "tempestade_eletrica"
      ? "rgba(125,216,255,.34)"
      : ev.id === "portal_dimensional" ? "rgba(179,136,255,.36)"
      : "rgba(255,80,30,.34)";
    ctx.beginPath();
    ctx.ellipse(z.x, z.y + 8, z.r * prog, z.r * 0.46 * prog, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 3; ctx.setLineDash([11, 8]);
    ctx.beginPath(); ctx.ellipse(z.x, z.y + 8, z.r, z.r * 0.46, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#fff3dd"; ctx.font = "800 18px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(ev.id === "tempestade_eletrica" ? "ϟ"
      : ev.id === "portal_dimensional" ? "◉" : "!", z.x, z.y + 2);
    if (ev.id === "chuva_meteoros") {
      var mx = z.x + 90 * (1 - prog), my = z.y - 150 * (1 - prog) - 24;
      ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(mx + 42, my - 54); ctx.lineTo(mx, my); ctx.stroke();
      R(mx - 9, my - 9, 18, 18, "#8a5f34");
      R(mx - 5, my - 13, 10, 8, "#ff8a3d");
    }
  });
  ctx.restore();
}
function drawDynamicEventFront() {
  var ev = G.eventDirector && G.eventDirector.active;
  if (!ev) return;
  var def = ev.def;
  if (ev.id === "tesouro_guardado") {
    var bob = SETTINGS.reducedFx ? 0 : Math.sin(G.time * 3) * 2;
    shadow(ev.x, ev.y + 24, 48);
    R(ev.x - 38, ev.y - 18 + bob, 76, 42, "#263238");
    R(ev.x - 38, ev.y - 18 + bob, 76, 10, "#455a64");
    R(ev.x - 30, ev.y - 34 + bob, 60, 18, "#37474f");
    R(ev.x - 30, ev.y - 34 + bob, 60, 6, "#ffd166");
    R(ev.x - 7, ev.y - 22 + bob, 14, 28, "#ffd166");
    R(ev.x - 3, ev.y - 14 + bob, 6, 10, "#263238");
    R(ev.x - 34, ev.y + 8 + bob, 10, 10, "#7dd8ff");
    R(ev.x + 24, ev.y + 8 + bob, 10, 10, "#7dd8ff");
    if (ev.phase === "active") {
      var w = 92, frac = Math.min(1, ev.channel / def.params.channelTime);
      R(ev.x - w / 2 - 2, ev.y - 58, w + 4, 12, "rgba(13,7,4,.9)");
      R(ev.x - w / 2, ev.y - 56, w * frac, 8, "#ffd166");
      label(ev.x, ev.y - 68, "Abrindo " + Math.round(frac * 100) + "%");
    }
  }

  if (ev.id === "portal_dimensional") {
    /* portal circular pseudo-3D: anel vertical, redemoinho interno,
       distorção, raios azuis/roxos e núcleo cristalino destrutível */
    var openFrac = ev.phase === "prep"
      ? Math.max(0.08, 1 - Math.max(0, ev.t) / def.prepTime)
      : ev.phase === "closing" ? Math.max(0.05, ev.closeT / 1.25) : 1;
    var pcx = ev.x, pcy = ev.y - 78;
    var prx = 56 * openFrac, pry = 88 * openFrac;
    shadow(ev.x, ev.y + 24, 62 * openFrac);
    ctx.save();
    ctx.globalAlpha = 0.30 + openFrac * 0.4;
    ctx.fillStyle = "#3d2b63";
    ctx.beginPath(); ctx.ellipse(pcx, pcy, prx, pry, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = "#241a4a";
    ctx.beginPath(); ctx.ellipse(pcx, pcy, prx * 0.78, pry * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    var arcs = SETTINGS.reducedFx || QUALITY.tier >= 2 ? 3 : 6;
    for (var ai = 0; ai < arcs; ai++) {
      var a0 = G.time * (SETTINGS.reducedFx ? 0.6 : 2.2) + ai / arcs * Math.PI * 2;
      ctx.strokeStyle = ai % 2 ? "rgba(125,216,255,.85)" : "rgba(217,194,255,.9)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(pcx, pcy, prx * (0.55 + ai * 0.07), pry * (0.55 + ai * 0.07),
        0, a0, a0 + 1.5);
      ctx.stroke();
    }
    ctx.strokeStyle = "#b388ff"; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(pcx, pcy, prx, pry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#7dd8ff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(pcx, pcy, prx + 8, pry + 8, 0, 0, Math.PI * 2); ctx.stroke();
    /* estrutura holográfica: pilares de luz nas laterais */
    ctx.fillStyle = "rgba(125,216,255,.35)";
    R(pcx - prx - 14, ev.y - 120 * openFrac, 7, 128 * openFrac, "rgba(125,216,255,.35)");
    R(pcx + prx + 7, ev.y - 120 * openFrac, 7, 128 * openFrac, "rgba(125,216,255,.35)");
    R(pcx - prx - 20, ev.y + 2, 19, 9, "#455a64");
    R(pcx + prx + 1, ev.y + 2, 19, 9, "#455a64");
    /* raios do anel para o chão */
    if (ev.phase === "active" && !SETTINGS.reducedFx) {
      var bolts = QUALITY.tier >= 2 ? 2 : 4;
      for (var bi = 0; bi < bolts; bi++) {
        var ba = G.time * 3.1 + bi * 1.9;
        var bx = pcx + Math.cos(ba) * prx, by = pcy + Math.sin(ba) * pry;
        var gx = bx + Math.sin(G.time * 17 + bi * 5) * 26, gy = ev.y + 22;
        ctx.strokeStyle = bi % 2 ? "rgba(125,216,255,.9)" : "rgba(217,194,255,.95)";
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(bx, by);
        ctx.lineTo((bx + gx) / 2 + Math.sin(G.time * 23 + bi) * 16, (by + gy) / 2);
        ctx.lineTo(gx, gy); ctx.stroke();
      }
    }
    /* núcleo cristalino com vida própria */
    if (ev.core && ev.core.hp > 0 && ev.phase !== "prep") {
      var core = ev.core;
      var pulse2 = SETTINGS.reducedFx ? 0 : Math.sin(G.time * 5) * 3;
      var cs = (core.r + pulse2) * openFrac;
      ctx.save(); ctx.translate(core.x, core.y);
      ctx.fillStyle = core.flash > 0 ? flashColor() : "#b388ff";
      ctx.beginPath();
      ctx.moveTo(0, -cs); ctx.lineTo(cs * 0.62, 0); ctx.lineTo(0, cs); ctx.lineTo(-cs * 0.62, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = core.flash > 0 ? flashColor() : "#e6d7ff";
      ctx.beginPath();
      ctx.moveTo(0, -cs * 0.55); ctx.lineTo(cs * 0.34, 0); ctx.lineTo(0, cs * 0.55);
      ctx.lineTo(-cs * 0.34, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      var cw = 96;
      R(core.x - cw / 2 - 2, core.y - core.r - 30, cw + 4, 13, "rgba(13,7,4,.9)");
      R(core.x - cw / 2, core.y - core.r - 28,
        cw * Math.max(0, core.hp / core.maxHp), 9, "#b388ff");
      label(core.x, core.y - core.r - 40, "◉ NÚCLEO " +
        Math.max(0, Math.ceil(core.hp)) + "/" + core.maxHp);
    } else if (ev.phase === "prep") {
      label(ev.x, ev.y - 178, "◉ Anomalia se formando…");
    }
  }
  if (ev.id === "invasao_alienigena") {
    /* nave-mãe cruzando alto (silhueta) + cápsulas caindo no feixe */
    if (ev.ship && ev.ship.active) {
      var shx2 = ev.ship.x, shy2 = ev.ship.y - 60;
      ctx.save(); ctx.globalAlpha = 0.92;
      ctx.fillStyle = "#263238";
      ctx.beginPath(); ctx.ellipse(shx2, shy2, 190, 42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#37474f";
      ctx.beginPath(); ctx.ellipse(shx2, shy2 - 22, 96, 34, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#7dffcb";
      for (var li = -3; li <= 3; li++) {
        ctx.beginPath();
        ctx.arc(shx2 + li * 48, shy2 + 16 + Math.abs(li) * 3, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#b388ff";
      ctx.beginPath(); ctx.ellipse(shx2, shy2 - 34, 40, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ev.capsules.forEach(function (cap) {
      var cprog2 = 1 - Math.max(0, cap.t) / cap.max;
      var cy2 = cap.y - 290 * (1 - cprog2 * cprog2);
      shadow(cap.x, cap.y + 14, 20 + cprog2 * 14);
      R(cap.x - 17, cy2 - 30, 34, 46, cap.kind === "commander" ? "#3d2b63" : "#37474f");
      R(cap.x - 17, cy2 - 30, 34, 9, cap.kind === "commander" ? "#ffd166" : "#7dffcb");
      R(cap.x - 6, cy2 - 14, 12, 16, "#12241a");
      R(cap.x - 3, cy2 - 10, 6, 6, "#7dffcb");
      R(cap.x - 22, cy2 + 8, 8, 14, "#263238");
      R(cap.x + 14, cy2 + 8, 8, 14, "#263238");
      if (!SETTINGS.reducedFx && QUALITY.tier < 2)
        burst(cap.x, cy2 + 18, 1, ["#7dffcb", "#e2c491"], 55, 0.4, 3);
    });
  }
  G.enemies.forEach(function (e) {
    if (e.dead || e.dynamicEventId !== ev.instanceId) return;
    var y = e.y - e.r - 34 + (SETTINGS.reducedFx ? 0 : Math.sin(G.time * 6 + e.uid) * 2);
    ctx.fillStyle = "rgba(24,13,7,.9)";
    ctx.beginPath(); ctx.arc(e.x, y, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = def.color; ctx.font = "800 14px Sora, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(ev.id === "area_contaminada" ? "☣"
      : ev.id === "portal_dimensional" ? "◉"
      : ev.id === "invasao_alienigena" ? "◍"
      : ev.id === "zumbis_roboticos" ? "☠"
      : ev.id === "touro_multiplicador" ? "♟" : "▣", e.x, y + 5);
  });
  ev.flashes.forEach(function (f) {
    var alpha = Math.max(0, f.t / f.max);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (f.kind === "portal_dimensional" || f.kind === "capsule") {
      ctx.strokeStyle = f.kind === "capsule" ? "#b8ffe0" : "#e6d7ff";
      ctx.lineWidth = SETTINGS.reducedFx ? 3 : 5;
      ctx.beginPath();
      ctx.moveTo(f.x + 14, f.y - 170);
      ctx.lineTo(f.x - 10, f.y - 104);
      ctx.lineTo(f.x + 10, f.y - 96);
      ctx.lineTo(f.x - 8, f.y - 30);
      ctx.lineTo(f.x, f.y + 4);
      ctx.stroke();
      ctx.fillStyle = f.kind === "capsule"
        ? "rgba(125,255,203,.4)" : "rgba(179,136,255,.45)";
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 6, f.r, f.r * 0.46, 0, 0, Math.PI * 2); ctx.fill();
    } else if (f.kind === "tempestade_eletrica") {
      ctx.strokeStyle = "#dff6ff"; ctx.lineWidth = SETTINGS.reducedFx ? 3 : 5;
      ctx.beginPath();
      ctx.moveTo(f.x + 18, f.y - 190);
      ctx.lineTo(f.x - 8, f.y - 118);
      ctx.lineTo(f.x + 12, f.y - 112);
      ctx.lineTo(f.x - 14, f.y - 34);
      ctx.lineTo(f.x + 4, f.y - 28);
      ctx.lineTo(f.x, f.y + 4);
      ctx.stroke();
      if (!SETTINGS.reducedFx && QUALITY.tier < 2) {
        ctx.strokeStyle = "#7dd8ff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(f.x - 8, f.y - 118); ctx.lineTo(f.x - 42, f.y - 82); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(f.x - 14, f.y - 34); ctx.lineTo(f.x + 34, f.y - 58); ctx.stroke();
      }
    } else {
      ctx.fillStyle = "rgba(255,209,102,.55)";
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 6, f.r, f.r * 0.46, 0, 0, Math.PI * 2); ctx.fill();
      R(f.x - 18, f.y - 34, 36, 30, "#ff8a3d");
      R(f.x - 10, f.y - 42, 20, 18, "#ffd166");
    }
    ctx.restore();
  });
}

function drawIndicators() {
  var dynEv = G.eventDirector && G.eventDirector.active;
  if (dynEv) {
    var evp = offscreenPos(dynEv.x, dynEv.y);
    if (evp) drawArrow(evp.cx, evp.cy, evp.a, dynEv.def.color, 1,
      dynEv.def.icon + " EVENTO", "diamond");
    if (dynEv.commander && !dynEv.commander.dead) {
      var cmp = offscreenPos(dynEv.commander.x, dynEv.commander.y);
      if (cmp) drawArrow(cmp.cx, cmp.cy, cmp.a, "#7dffcb", 1, "◍ COMANDANTE", "diamond");
    }
    if (dynEv.bossRef && !dynEv.bossRef.dead) {
      var bmp = offscreenPos(dynEv.bossRef.x, dynEv.bossRef.y);
      if (bmp) drawArrow(bmp.cx, bmp.cy, bmp.a, dynEv.def.color, 1,
        dynEv.bossLabel, "diamond");
    }
  }
  if (G.npc.active && !G.npc.talked) {
    var np = offscreenPos(G.npc.x, G.npc.y);
    if (np) drawArrow(np.cx, np.cy, np.a, "#ffd166", 1, "Dona Cida");
  }
  if (G.mission && G.mission.kind === "collect") {
    G.pickups.forEach(function (pk) {
      if (pk.kind !== "item") return;
      var ip = offscreenPos(pk.x, pk.y);
      if (ip) drawArrow(ip.cx, ip.cy, ip.a, "#57c7b8", 1, "Carga");
    });
  }
  if (G.exitZone) {
    var ep = offscreenPos(G.exitZone.x, G.exitZone.y);
    if (ep) drawArrow(ep.cx, ep.cy, ep.a, "#7dd87d", 1, "Saída");
  }
  if (G.defense && (G.mission && (G.mission.kind === "defend" || G.mission.kind === "escort"))) {
    var dp = offscreenPos(G.defense.x, G.defense.y);
    if (dp) drawArrow(dp.cx, dp.cy, dp.a, "#57c7b8", 1, G.defense.name);
  }
  /* inimigos fora da tela agrupados em 8 direções: no máximo 8 setas,
     cada uma com a contagem — nada de poluir a borda com 40 setas */
  var sectors = {};
  G.enemies.forEach(function (e) {
    /* exploração: patrulha dormente/distante não vira seta (não revela o mapa) */
    if (typeof exploreIndicatorSkip === "function" && exploreIndicatorSkip(e)) return;
    var pos = offscreenPos(e.x, e.y);
    if (!pos) return;
    if (e.type === "boss") { drawArrow(pos.cx, pos.cy, pos.a, "#ff3b2f", 1, "CHEFE", "diamond"); return; }
    if (e.elite) {
      var M = ELITES[e.elite];
      drawArrow(pos.cx, pos.cy, pos.a, M.color, 1, M.icon + " " + M.name, "diamond");
      return;
    }
    if (e.type === "horn") { drawArrow(pos.cx, pos.cy, pos.a, "#ffd166", 1, "Berrante!"); return; }
    var sector = Math.round(((pos.a + Math.PI) / (Math.PI * 2)) * 8) % 8;
    var g = sectors[sector];
    if (!g) g = sectors[sector] = { count: 0, danger: 0, best: pos };
    g.count++;
    if (e.state === "windup") g.danger++;
    if (pos.d < g.best.d) g.best = pos;
  });
  for (var k in sectors) {
    var g2 = sectors[k];
    drawArrow(g2.best.cx, g2.best.cy, g2.best.a,
      g2.danger > 0 ? "#ff3b2f" : "#e2574c", g2.count, null,
      g2.danger > 0 ? "danger" : null);
  }
}

