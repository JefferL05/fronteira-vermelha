/* ===== Sprites Fase 2 (pixel art original por código) ===== */
function telegraphBand(e, len, wid, prog) {
  /* forma além da cor: contorno tracejado + setas na direção do golpe,
     legível para quem não distingue vermelho/verde */
  ctx.save(); ctx.translate(e.x, e.y + 8); ctx.rotate(e.lockAng);
  ctx.fillStyle = "rgba(214,58,47," + (0.13 + prog * 0.2) + ")";
  ctx.fillRect(14, -wid / 2, len, wid);
  ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 2.5; ctx.setLineDash([10, 7]);
  ctx.strokeRect(14, -wid / 2, len, wid); ctx.setLineDash([]);
  ctx.fillStyle = "rgba(255,120,100,.9)";
  ctx.fillRect(14, -wid / 2, len * prog, 3); ctx.fillRect(14, wid / 2 - 3, len * prog, 3);
  ctx.fillStyle = "rgba(255,220,200,.95)";
  for (var cxp = 44; cxp < 14 + len - 16; cxp += 46) {
    ctx.beginPath(); ctx.moveTo(cxp, -7); ctx.lineTo(cxp + 13, 0); ctx.lineTo(cxp, 7);
    ctx.lineTo(cxp + 4, 0); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawWasp(e) {
  if (e.state === "windup") telegraphBand(e, 62, 20, 1 - Math.max(0, e.stateT) / e.windupMax);
  shadow(e.x, e.y + 10, 15);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.45;
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, 1)) { ctx.restore(); hpBar(e, 30, -42); return; }
  for (var i = 0; i < 3; i++) { /* enxame: três marimbondos orbitando */
    var a = G.time * 9 + e.phase + i * 2.1;
    var ox = Math.cos(a) * 13, oy = Math.sin(a) * 8 - 16 + Math.sin(G.time * 13 + i) * 3;
    var flap = Math.sin(G.time * 40 + i * 2) > 0 ? 1 : 0;
    R(ox - 3 + animAppX(e) * 0.6, oy - 9 - flap * 3 + animAppY(e) * 0.6, 9, 4, "rgba(240,240,255,.75)"); /* asa com atraso */
    R(ox - 8, oy - 4, 16, 9, C("#e8b81e"));
    R(ox - 3, oy - 4, 4, 9, C("#241a10")); R(ox + 3, oy - 4, 3, 9, C("#241a10"));
    R(ox + 7, oy - 3, 5, 5, C("#241a10")); /* ferrão/cabeça */
  }
  ctx.restore();
  hpBar(e, 30, -42);
}
function drawBoar(e) {
  if (e.state === "windup") telegraphBand(e, 215, 34, 1 - Math.max(0, e.stateT) / e.windupMax);
  var bob = Math.abs(Math.sin(e.walk)) * 3;
  shadow(e.x, e.y + 14, 22);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.45;
  ctx.scale((Math.cos(e.facing) < 0 ? -1 : 1) * (e.state === "strike" ? 1.12 : 1), 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); hpBar(e, 42, -38); return; }
  var trot = Math.sin(e.walk) * 6;
  R(-15 + trot * 0.5, 3, 6, 12, C("#4a3428")); R(10 - trot * 0.5, 3, 6, 12, C("#4a3428"));
  R(-7 - trot * 0.5, 3, 6, 12, C("#5a4030")); R(16 + trot * 0.5, 3, 6, 12, C("#5a4030"));
  R(-23, -15 - bob, 44, 20, C("#5f4634"));           /* corpo */
  R(-23, -15 - bob, 44, 6, C("#75573f"));
  for (var i = 0; i < 5; i++) R(-18 + i * 8, -21 - bob, 4, 7, C("#3d2c20")); /* cerdas */
  R(-31 + animAppX(e), -16 - bob + animAppY(e), 9, 5, C("#4a3428")); /* rabo com atraso */
  R(18, -17 - bob, 18, 17, C("#6b4e38"));             /* cabeça */
  R(32, -10 - bob, 10, 10, C("#8a6a4e"));             /* focinho */
  R(38, -8 - bob, 4, 4, C("#241a10"));
  R(30, -4 - bob, 4, 8, C("#f0e2c8"));                /* presa */
  R(20 + animAppX(e) * 0.7, -24 - bob + animAppY(e) * 0.7, 7, 9, C("#4a3428")); /* orelha */
  R(27, -13 - bob, 4, 4, e.state === "windup" ? "#ff3b2f" : "#241a10");
  ctx.restore();
  hpBar(e, 42, -38);
}
function drawSlinger(e) {
  if (e.state === "windup") { /* linha de mira: saia dela ou role */
    var prog = 1 - Math.max(0, e.stateT) / e.windupMax;
    ctx.save(); ctx.translate(e.x, e.y - 14); ctx.rotate(e.lockAng);
    ctx.strokeStyle = "rgba(255,120,100," + (0.35 + prog * 0.55) + ")";
    ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(16 + 330 * prog, 0); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  var bob = Math.abs(Math.sin(e.walk)) * 2.6;
  shadow(e.x, e.y + 16, 17);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.45;
  ctx.scale(Math.cos(e.facing) < 0 ? -1 : 1, 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); hpBar(e, 36, -52); return; }
  var leg = Math.sin(e.walk) * 6;
  R(-8 + leg * 0.6, 4 - bob, 7, 12, C("#3d4a3a")); R(2 - leg * 0.6, 4 - bob, 7, 12, C("#323e30"));
  R(-10 + leg * 0.6, 14 - bob, 10, 5, C("#3a2415")); R(1 - leg * 0.6, 14 - bob, 10, 5, C("#3a2415"));
  R(-12, -15 - bob, 24, 20, C("#6d7a35"));            /* camisa verde-mato */
  R(-12, -15 - bob, 24, 6, C("#7d8a3e"));
  R(-12, 0 - bob, 24, 5, C("#5b3a22"));
  R(-16, -11 - bob, 6, 15, C("#5d6b2e")); R(-16, 2 - bob, 6, 6, C("#c98a5e"));
  /* braço do estilingue: gira na preparação, solta no tiro */
  var armA = e.state === "windup" ? G.time * 14 : -0.5;
  ctx.save(); ctx.translate(11, -12 - bob); ctx.rotate(armA);
  R(0, -3, 15, 6, C("#c98a5e"));
  R(13, -2, 4, 4, C("#5b3a22"));
  ctx.strokeStyle = C("#8d7a63"); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(19, 0, 7, 0, Math.PI * 2); ctx.stroke();
  R(24, -3, 6, 6, C("#7d7468"));                      /* pedra */
  ctx.restore();
  R(-7, -29 - bob, 15, 14, C("#c98a5e"));             /* cabeça */
  R(3, -23 - bob, 4, 4, C("#241a10"));
  R(-13 + animAppX(e), -33 - bob + animAppY(e) * 0.6, 27, 6, C("#8a5f34")); /* chapéu com atraso */
  R(-8 + animAppX(e), -41 - bob + animAppY(e) * 0.6, 17, 9, C("#7a4f2c"));
  R(-7, -17 - bob, 15, 4, C("#b93a2b"));              /* lenço */
  ctx.restore();
  hpBar(e, 36, -52);
}
function drawCarcara(e) {
  /* sombra no chão mostra onde ele está; o corpo voa acima */
  shadow(e.x, e.y + 14, e.state === "strike" ? 24 : 17);
  if (e.state === "windup") { /* faixa do rasante + alvo */
    var prog = 1 - Math.max(0, e.stateT) / e.windupMax;
    ctx.save(); ctx.translate(e.x, e.y + 10); ctx.rotate(e.lockAng);
    ctx.fillStyle = "rgba(214,58,47," + (0.12 + prog * 0.2) + ")";
    ctx.fillRect(10, -20, 300, 40);
    ctx.fillStyle = "rgba(255,120,100,.9)";
    ctx.fillRect(10, -20, 300 * prog, 3); ctx.fillRect(10, 17, 300 * prog, 3);
    ctx.restore();
    ctx.strokeStyle = "rgba(255,120,100,.95)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(e.diveX, e.diveY + 10, 26, 12, 0, 0, Math.PI * 2); ctx.stroke();
  }
  var alt = e.alt || 0;
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y - alt)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.45;
  ctx.scale(Math.cos(e.facing) < 0 ? -1 : 1, 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); hpBar(e, 38, -alt - 30); return; }
  var flap = Math.sin(e.walk * 1.6) * (e.state === "strike" ? 3 : 11);
  /* asas */
  var wingLag = animAppY(e);
  R(-30 + animAppX(e) * 0.5, -14 - flap + wingLag, 30, 9, C("#4a3a2c"));
  R(-34 + animAppX(e) * 0.8, -10 - flap + wingLag * 1.3, 12, 7, C("#3a2c20"));
  R(2 + animAppX(e) * 0.5, -16 - flap * 0.7 + wingLag, 30, 9, C("#5a4634"));
  R(26 + animAppX(e) * 0.8, -12 - flap * 0.7 + wingLag * 1.3, 12, 7, C("#4a3a2c"));
  R(-16, -10, 34, 17, C("#6b5138"));                  /* corpo */
  R(-16, -10, 34, 6, C("#7d6142"));
  R(-28 + animAppX(e), -6 + animAppY(e), 14, 8, C("#3a2c20")); /* cauda com atraso */
  R(14, -16, 15, 14, C("#e8dcc4"));                   /* cabeça clara */
  R(14, -16, 15, 6, C("#241a10"));                    /* capuz preto */
  R(27, -10, 11, 6, C("#e8a13a"));                    /* bico */
  R(34, -6, 5, 5, C("#c97e1e"));
  R(21, -9, 4, 4, e.state === "windup" ? "#ff3b2f" : "#241a10");
  R(-4, 5, 5, 9, C("#e8a13a")); R(6, 5, 5, 9, C("#e8a13a")); /* garras */
  ctx.restore();
  hpBar(e, 38, -alt - 30);
}
function drawFire(e) {
  if (e.state === "windup") telegraphBand(e, 70, 26, 1 - Math.max(0, e.stateT) / e.windupMax);
  var bob = Math.abs(Math.sin(e.walk)) * 3.4;
  shadow(e.x, e.y + 13, 19);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.45;
  ctx.scale(Math.cos(e.facing) < 0 ? -1 : 1, 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); hpBar(e, 38, -46); return; }
  var trot = Math.sin(e.walk) * 7;
  R(-15 + trot * 0.5, 2, 6, 12, C("#7a2c14")); R(10 - trot * 0.5, 2, 6, 12, C("#7a2c14"));
  R(-7 - trot * 0.5, 2, 6, 12, C("#8e3b1a")); R(16 + trot * 0.5, 2, 6, 12, C("#8e3b1a"));
  R(-21, -14 - bob, 42, 19, C("#a33a14"));            /* corpo de brasa */
  R(-21, -14 - bob, 42, 6, C("#c94e1e"));
  /* crina de fogo tremulando */
  for (var i = 0; i < 6; i++) {
    var fh = 9 + Math.sin(G.time * 16 + i * 1.7 + e.phase) * 5;
    R(-19 + i * 7, -14 - bob - fh, 6, fh, i % 2 ? C("#ff8a3d") : C("#ffd166"));
  }
  R(-31, -20 - bob, 12, 6, C("#ff8a3d"));             /* rabo de chama */
  R(-34, -24 - bob + Math.sin(G.time * 12) * 3, 8, 6, C("#ffd166"));
  R(17, -20 - bob, 17, 15, C("#b94a1e"));             /* cabeça */
  R(30, -13 - bob, 11, 8, C("#8e3b1a"));
  R(37, -15 - bob, 5, 5, C("#241a10"));
  R(19, -28 - bob, 7, 10, C("#ff8a3d"));              /* orelha de fogo */
  R(27, -16 - bob, 4, 4, "#ffd166");                  /* olho aceso */
  ctx.restore();
  hpBar(e, 38, -46);
}
function drawHorn(e) {
  /* marcador de alvo prioritário: anel pulsante + exclamação */
  var pulse = 0.6 + Math.sin(G.time * 6) * 0.35;
  ctx.strokeStyle = "rgba(255,209,102," + pulse + ")"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(e.x, e.y + 15, 30, 13, 0, 0, Math.PI * 2); ctx.stroke();
  if (e.state === "windup") { /* anel enchendo enquanto sopra */
    var prog = 1 - Math.max(0, e.stateT) / e.windupMax;
    ctx.strokeStyle = "rgba(255,138,61,.95)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(e.x, e.y - 58, 15, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); ctx.stroke();
  }
  var bob = Math.abs(Math.sin(e.walk)) * 2.6;
  shadow(e.x, e.y + 16, 18);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.45;
  ctx.scale(Math.cos(e.facing) < 0 ? -1 : 1, 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); hpBar(e, 40, -50); return; }
  var leg = Math.sin(e.walk) * 6;
  R(-8 + leg * 0.6, 4 - bob, 8, 12, C("#4a3b5a")); R(2 - leg * 0.6, 4 - bob, 8, 12, C("#3d3049"));
  R(-10 + leg * 0.6, 14 - bob, 11, 5, C("#3a2415")); R(1 - leg * 0.6, 14 - bob, 11, 5, C("#3a2415"));
  R(-13, -16 - bob, 26, 21, C("#8a4a7a"));            /* camisa roxa */
  R(-13, -16 - bob, 26, 6, C("#9c5a8a"));
  R(-13, 0 - bob, 26, 5, C("#5b3a22"));
  R(-17, -12 - bob, 6, 15, C("#7a3f6b")); R(-17, 1 - bob, 6, 6, C("#8a5a3a"));
  R(-7, -30 - bob, 15, 14, C("#8a5a3a"));             /* cabeça */
  R(3, -24 - bob, 4, 4, C("#241a10"));
  R(-14 + animAppX(e), -34 - bob + animAppY(e) * 0.6, 29, 6, C("#e8c87a")); /* chapéu com atraso */
  R(-8 + animAppX(e), -42 - bob + animAppY(e) * 0.6, 17, 9, C("#dcb968"));
  /* berrante: na boca soprando, ou pendurado no ombro */
  if (e.state === "windup") {
    R(6, -22 - bob, 16, 6, C("#8a5a3a"));
    ctx.save(); ctx.translate(16, -20 - bob); ctx.rotate(-0.25);
    R(0, -3, 26, 6, C("#e8dcc4")); R(24, -9, 10, 18, C("#d9c49c")); R(24, -9, 4, 18, C("#b93a2b"));
    ctx.restore();
  } else {
    ctx.save(); ctx.translate(10, -14 - bob); ctx.rotate(0.9);
    R(0, -3, 22, 6, C("#e8dcc4")); R(20, -8, 9, 16, C("#d9c49c"));
    ctx.restore();
    R(9, -12 - bob, 7, 14, C("#7a3f6b")); R(9, 0 - bob, 7, 6, C("#8a5a3a"));
  }
  ctx.restore();
  ctx.fillStyle = "#ffd166"; ctx.font = "800 18px Sora, sans-serif"; ctx.textAlign = "center";
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(13,7,4,.9)";
  ctx.strokeText("!", e.x, e.y - 56 - bob); ctx.fillText("!", e.x, e.y - 56 - bob);
  hpBar(e, 40, -50);
}
function drawEliteMark(e) {
  if (!e.elite) return;
  var M = ELITES[e.elite];
  if (e.elite === "leader") { /* aura visível */
    ctx.fillStyle = "rgba(255,209,102,.10)";
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 12, 165, 70, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,209,102,.4)"; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 12, 165, 70, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = M.color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, e.r + 12, (e.r + 12) * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.font = "800 15px Sora, sans-serif"; ctx.textAlign = "center";
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(13,7,4,.9)";
  var iy = e.y - e.r - 34 - (e.type === "carcara" ? (e.alt || 0) : 0);
  ctx.strokeText(M.icon, e.x, iy);
  ctx.fillStyle = M.color; ctx.fillText(M.icon, e.x, iy);
}

/* ===== Expansão Fase 2 — sprites originais por código =====
   Silhueta + cor + símbolo por classe: batedor fino com antenas, guerreiro
   de lâmina, atiradores de canhão de plasma, tanque blindado largo,
   comandante com capa e crista. Preparo sempre telegrafado no chão/linha. */
function drawAlien(e) {
  var kind = e.type;
  var big = kind === "alien_tank" || kind === "alien_commander";
  var scale = kind === "alien_tank" ? 1.45 : kind === "alien_commander" ? 1.3
    : kind === "alien_scout" ? 0.88 : 1;
  /* telegrafia do preparo */
  if (e.state === "windup") {
    var prog = 1 - Math.max(0, e.stateT) / Math.max(0.01, e.windupMax);
    if (kind === "alien_soldier" || kind === "alien_plasma" ||
        (kind === "alien_commander" && e.atkKind === "plasma")) {
      ctx.save();
      ctx.strokeStyle = "rgba(125,255,203," + (0.35 + prog * 0.55) + ")";
      ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - 16);
      ctx.lineTo(e.x + Math.cos(e.lockAng) * 300, e.y - 16 + Math.sin(e.lockAng) * 300);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    } else if (kind === "alien_tank") {
      ctx.fillStyle = "rgba(214,58,47," + (0.12 + prog * 0.22) + ")";
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, 98, 45, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, 98, 45, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.save(); ctx.translate(e.x, e.y + 8); ctx.rotate(e.lockAng);
      ctx.fillStyle = "rgba(214,58,47," + (0.14 + prog * 0.2) + ")";
      ctx.fillRect(14, -14, 96, 28);
      ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 2.5; ctx.setLineDash([10, 7]);
      ctx.strokeRect(14, -14, 96, 28); ctx.setLineDash([]);
      ctx.restore();
    }
  }
  var bob = Math.abs(Math.sin(e.walk)) * (big ? 2 : 3.5);
  shadow(e.x, e.y + 16 * scale, 17 * scale);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.5;
  ctx.scale((Math.cos(e.facing) < 0 ? -1 : 1) * scale, scale);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, scale, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); if (kind === "alien_commander") {
      label(e.x, e.y - 86, "◍ COMANDANTE"); hpBar(e, 64, -72);
    } else if (kind === "alien_tank") hpBar(e, 54, -62);
    else hpBar(e, 38, -54); return; }
  var skin = kind === "alien_tank" ? "#5f8f6a" : kind === "alien_commander" ? "#7ac74f" : "#69b96b";
  var suit = kind === "alien_commander" ? "#3d2b63" : kind === "alien_tank" ? "#37474f"
    : kind === "alien_warrior" ? "#5b3a6e" : "#2e5e63";
  var trim = kind === "alien_commander" ? "#ffd166" : "#7dffcb";
  var leg = Math.sin(e.walk) * 6;
  if (kind === "alien_commander") { /* capa atrás */
    R(-20, -24 - bob, 12, 38, C("#6e2b4f"));
    R(-20, 8 - bob, 12, 6, C("#ffd166"));
  }
  R(-8 + leg * 0.6, 4 - bob, 7, 12, C(suit)); R(2 - leg * 0.6, 4 - bob, 7, 12, C(suit));
  R(-10 + leg * 0.6, 14 - bob, 10, 5, C("#263238")); R(1 - leg * 0.6, 14 - bob, 10, 5, C("#263238"));
  var torsoW = kind === "alien_tank" ? 38 : 24;
  R(-torsoW / 2, -17 - bob, torsoW, 22, C(suit));
  R(-torsoW / 2, -17 - bob, torsoW, 6, C(trim));
  R(-4, -9 - bob, 8, 8, C("#b388ff")); /* núcleo no peito */
  if (kind === "alien_tank") {
    R(-24, -22 - bob, 12, 26, C("#546e7a")); R(12, -22 - bob, 12, 26, C("#546e7a"));
    R(-24, -22 - bob, 12, 6, C("#7dffcb")); R(12, -22 - bob, 12, 6, C("#7dffcb"));
  }
  /* braços e arma por classe */
  var raise = e.state === "windup" ? -12 : 0;
  R(-torsoW / 2 - 6, -13 - bob, 6, 15, C(skin));
  if (kind === "alien_warrior" || kind === "alien_commander") {
    R(torsoW / 2, -14 - bob + raise, 6, 14, C(skin));
    ctx.save(); ctx.translate(torsoW / 2 + 4, -12 - bob + raise);
    ctx.rotate(e.state === "strike" ? 0.9 : e.state === "windup" ? -0.9 : 0.25);
    R(0, -2, 26, 5, C("#cfd8dd")); R(22, -4, 8, 9, C("#7dffcb"));
    ctx.restore();
  } else if (kind === "alien_soldier" || kind === "alien_plasma") {
    R(torsoW / 2, -12 - bob, 14, 7, C("#37474f"));
    R(torsoW / 2 + 12, -14 - bob, 8, 11, C("#263238"));
    var charge = e.state === "windup"
      ? 3 + (1 - Math.max(0, e.stateT) / Math.max(0.01, e.windupMax)) * 6 : 3;
    ctx.fillStyle = e.flash > 0 ? flashColor() : "#7dffcb";
    ctx.beginPath(); ctx.arc(torsoW / 2 + 22, -9 - bob, charge, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "alien_tank") {
    R(18, -16 - bob + raise, 10, 24, C("#546e7a"));
    R(16, 6 - bob + raise, 14, 8, C("#37474f"));
  } else { /* batedor: garras */
    R(torsoW / 2, -12 - bob + raise, 6, 13, C(skin));
    R(torsoW / 2 + 4, -2 - bob + raise, 9, 3, C("#eafff5"));
    R(torsoW / 2 + 4, 3 - bob + raise, 9, 3, C("#eafff5"));
  }
  /* cabeça alongada, olhos grandes, antenas */
  R(-7, -34 - bob, 16, 17, C(skin));
  R(2, -22 - bob, 9, 6, C(skin));
  R(3, -29 - bob, 6, 7, C("#12241a"));
  R(4, -28 - bob, 3, 3, C("#7dffcb"));
  ctx.strokeStyle = C(skin); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-3, -34 - bob); ctx.lineTo(-9, -46 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -34 - bob); ctx.lineTo(6, -47 - bob); ctx.stroke();
  ctx.fillStyle = C(trim);
  ctx.beginPath(); ctx.arc(-9, -47 - bob, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(6, -48 - bob, 3.5, 0, Math.PI * 2); ctx.fill();
  if (kind === "alien_commander") { /* crista dourada */
    R(-8, -42 - bob, 18, 6, C("#ffd166"));
    R(-4, -50 - bob, 5, 9, C("#ffd166")); R(3, -52 - bob, 5, 11, C("#ffd166"));
  }
  if (kind === "alien_tank") R(-10, -38 - bob, 22, 7, C("#546e7a"));
  ctx.restore();
  if (kind === "alien_commander") {
    label(e.x, e.y - 86, "◍ COMANDANTE");
    hpBar(e, 64, -72);
  } else if (kind === "alien_tank") hpBar(e, 54, -62);
  else hpBar(e, 38, -54);
}
function drawRobot(e) {
  if (e.state === "windup") {
    var prog = 1 - Math.max(0, e.stateT) / Math.max(0.01, e.windupMax);
    ctx.fillStyle = "rgba(214,58,47," + (0.12 + prog * 0.22) + ")";
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, 80, 37, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, 80, 37, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  var bob = Math.abs(Math.sin(e.walk)) * 2;
  shadow(e.x, e.y + 18, 22);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.5;
  ctx.scale(Math.cos(e.facing) < 0 ? -1 : 1, 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); hpBar(e, 46, -58); return; }
  var leg = Math.sin(e.walk) * 7;
  R(-13 + leg * 0.6, 6 - bob, 10, 13, C("#455a64")); R(4 - leg * 0.6, 6 - bob, 10, 13, C("#37474f"));
  R(-15 + leg * 0.6, 17 - bob, 13, 5, C("#263238")); R(3 - leg * 0.6, 17 - bob, 13, 5, C("#263238"));
  R(-17, -20 - bob, 34, 27, C("#546e7a"));
  R(-17, -20 - bob, 34, 7, C("#78909c"));
  R(-6, -10 - bob, 12, 10, C("#263238"));
  ctx.fillStyle = C("#b388ff");
  ctx.beginPath(); ctx.arc(0, -5 - bob, 4.5, 0, Math.PI * 2); ctx.fill();
  var raise = e.state === "windup" ? -16 : 0;
  R(-24, -17 - bob, 8, 22, C("#455a64")); R(-26, 3 - bob, 12, 8, C("#37474f"));
  R(16, -17 - bob + raise, 8, 22, C("#455a64")); R(14, 3 - bob + raise, 12, 8, C("#37474f"));
  R(-11, -38 - bob, 22, 17, C("#607d8b"));
  R(-11, -38 - bob, 22, 5, C("#78909c"));
  R(0, -31 - bob, 9, 5, C("#ff3b2f")); /* olho único vermelho */
  ctx.strokeStyle = C("#90a4ae"); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-6, -38 - bob); ctx.lineTo(-12, -50 - bob); ctx.stroke();
  ctx.fillStyle = C("#7dd8ff");
  ctx.beginPath(); ctx.arc(-12, -51 - bob, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  hpBar(e, 46, -58);
}


/* ===== Expansão Fase 3 — arte por código: zumbis, touros e chefes =====
   Olhos vermelhos + forma própria por classe (telegrafia forma+cor). */
function drawZombie(e) {
  var kind = e.type;
  if (e.state === "windup") {
    var prog = 1 - Math.max(0, e.stateT) / Math.max(0.01, e.windupMax);
    if (kind === "zombie_explosive") {
      ctx.fillStyle = "rgba(255,59,47," + (0.12 + prog * 0.24) + ")";
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 12, 92, 43, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 12, 92, 43, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      label(e.x, e.y - 58, "☠ VAI EXPLODIR!");
    } else if (kind === "zombie_armored" || kind === "zombie_colossus") {
      var sr = kind === "zombie_colossus" ? 112 : 84;
      ctx.fillStyle = "rgba(255,59,47," + (0.12 + prog * 0.22) + ")";
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, sr, sr * 0.46, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.ellipse(e.x, e.y + 14, sr, sr * 0.46, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.save(); ctx.translate(e.x, e.y + 8); ctx.rotate(e.lockAng);
      ctx.fillStyle = "rgba(255,59,47," + (0.14 + prog * 0.2) + ")";
      ctx.fillRect(12, -13, kind === "zombie_fast" ? 130 : 82, 26);
      ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 2.5; ctx.setLineDash([10, 7]);
      ctx.strokeRect(12, -13, kind === "zombie_fast" ? 130 : 82, 26); ctx.setLineDash([]);
      ctx.restore();
    }
  }
  var scale = kind === "zombie_colossus" ? 1.55 : kind === "zombie_armored" ? 1.18
    : kind === "zombie_crawler" ? 0.85 : kind === "zombie_fast" ? 0.92 : 1;
  var bob = Math.abs(Math.sin(e.walk)) * (kind === "zombie_crawler" ? 1.5 : 3);
  var tilt = kind === "zombie_basic" ? Math.sin(G.time * 2.1 + e.phase * 4) * 0.09 : 0;
  shadow(e.x, e.y + 16 * scale, 17 * scale);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.5;
  ctx.rotate(tilt);
  ctx.scale((Math.cos(e.facing) < 0 ? -1 : 1) * scale, scale);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, scale, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); if (kind === "zombie_colossus") {
      label(e.x, e.y - 96, "☠ COLOSSO MECÂNICO"); hpBar(e, 66, -82);
    } else if (kind === "zombie_armored") hpBar(e, 48, -58);
    else hpBar(e, 38, -52); return; }
  var metal = kind === "zombie_armored" || kind === "zombie_colossus" ? "#546e7a" : "#607d8b";
  var dark = "#37474f", rust = "#8a5a3a";
  var leg = Math.sin(e.walk) * (kind === "zombie_crawler" ? 9 : 6);
  if (kind === "zombie_crawler") { /* baixo, quatro apoios, cabeça à frente */
    R(-16 + leg * 0.5, 2 - bob, 7, 11, C(dark)); R(8 - leg * 0.5, 2 - bob, 7, 11, C(dark));
    R(-20, -10 - bob, 38, 15, C(metal));
    R(-20, -10 - bob, 38, 5, C(rust));
    R(-6, -16 - bob, 12, 8, C(dark)); /* mochila de bateria */
    ctx.fillStyle = C("#ff3b2f");
    ctx.beginPath(); ctx.arc(0, -12 - bob, 3, 0, Math.PI * 2); ctx.fill();
    R(16, -14 - bob, 16, 14, C(metal));
    R(24, -10 - bob, 7, 4, C("#ff3b2f")); /* olhos vermelhos */
    R(28, -3 - bob, 8, 3, C("#cfd8dd")); /* garra */
    ctx.strokeStyle = C("#90a4ae"); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-18, -8 - bob); ctx.lineTo(-30, -16 - bob); ctx.stroke();
  } else {
    R(-8 + leg * 0.6, 4 - bob, 7, 12, C(dark)); R(2 - leg * 0.6, 4 - bob, 7, 12, C(dark));
    R(-10 + leg * 0.6, 14 - bob, 10, 5, C("#263238")); R(1 - leg * 0.6, 14 - bob, 10, 5, C("#263238"));
    var torsoW = kind === "zombie_colossus" ? 36 : kind === "zombie_armored" ? 30 : 23;
    R(-torsoW / 2, -17 - bob, torsoW, 22, C(metal));
    R(-torsoW / 2, -17 - bob, torsoW, 6, C(rust)); /* ferrugem */
    R(-5, -9 - bob, 10, 10, C("#263238")); /* peito aberto */
    ctx.fillStyle = C("#ff3b2f"); /* núcleo infectado */
    ctx.beginPath(); ctx.arc(0, -4 - bob, 4, 0, Math.PI * 2); ctx.fill();
    if (kind === "zombie_armored" || kind === "zombie_colossus") {
      R(-torsoW / 2 - 7, -22 - bob, 11, 24, C("#78909c"));
      R(torsoW / 2 - 4, -22 - bob, 11, 24, C("#78909c"));
      R(-torsoW / 2 - 7, -22 - bob, 11, 5, C("#ff3b2f"));
      R(torsoW / 2 - 4, -22 - bob, 11, 5, C("#ff3b2f"));
    }
    var raise = e.state === "windup" ? -13 : 0;
    var reach = kind === "zombie_fast" ? 16 : 6; /* braços esticados */
    R(-torsoW / 2 - 6, -13 - bob, 6, 15, C(metal));
    R(torsoW / 2, -13 - bob + raise, 6 + reach, 6, C(metal));
    R(torsoW / 2 + 4 + reach, -15 - bob + raise, 9, 3, C("#cfd8dd"));
    R(torsoW / 2 + 4 + reach, -9 - bob + raise, 9, 3, C("#cfd8dd"));
    if (kind === "zombie_explosive") { /* tanque nas costas, inchando */
      var swell = e.state === "windup"
        ? 1 + (1 - Math.max(0, e.stateT) / Math.max(0.01, e.windupMax)) * 0.5 : 1;
      R(-24, -20 - bob, 13 * swell, 24 * swell, C("#b03a2e"));
      R(-24, -20 - bob, 13 * swell, 6, C("#ffd166"));
      ctx.fillStyle = C("#fff3dd"); ctx.font = "800 11px Sora, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("☠", -17, -4 - bob);
    }
    /* cabeça torta, olhos vermelhos, fios expostos */
    R(-7, -33 - bob, 16, 16, C(metal));
    R(1, -28 - bob, 8, 4, C("#ff3b2f"));
    R(4, -27 - bob, 3, 3, C("#ffd9d4"));
    R(2, -20 - bob, 9, 3, C(dark)); /* mandíbula */
    ctx.strokeStyle = C("#b03a2e"); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-6, -30 - bob); ctx.lineTo(-14, -20 - bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -18 - bob); ctx.lineTo(-12, -8 - bob); ctx.stroke();
    if (kind === "zombie_colossus") { /* chaminés de fumaça */
      R(-14, -44 - bob, 8, 12, C(dark)); R(6, -46 - bob, 8, 14, C(dark));
      R(-14, -44 - bob, 8, 4, C("#ff3b2f")); R(6, -46 - bob, 8, 4, C("#ff3b2f"));
    }
  }
  ctx.restore();
  if (kind === "zombie_colossus") {
    label(e.x, e.y - 96, "☠ COLOSSO MECÂNICO");
    hpBar(e, 66, -82);
  } else if (kind === "zombie_armored") hpBar(e, 48, -58);
  else hpBar(e, 38, -52);
}
function drawTitan(e) {
  if (e.mode === "telegraph") {
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.rotate(Math.atan2(e.chargeDy, e.chargeDx));
    ctx.fillStyle = "rgba(255,59,47,.26)";
    ctx.fillRect(36, -52, 440, 104);
    ctx.strokeStyle = "rgba(255,150,130,.95)"; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
    ctx.strokeRect(36, -52, 440, 104); ctx.setLineDash([]);
    ctx.restore();
  }
  if (e.state === "windup") {
    var prog = 1 - Math.max(0, e.stateT) / Math.max(0.01, e.windupMax);
    ctx.fillStyle = "rgba(255,59,47," + (0.12 + prog * 0.24) + ")";
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 18, 128, 59, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 3.5; ctx.setLineDash([14, 9]);
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 18, 128, 59, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  var bob = Math.abs(Math.sin(e.walk)) * 3;
  shadow(e.x, e.y + 34, 52);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.55;
  ctx.scale(Math.cos(e.facing) < 0 ? -1 : 1, 1);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); label(e.x, e.y - 122, "☠ TITÃ INFECTADO · fase " + (e.bossPhase || 1) + "/3");
    if (e.mode === "stunned") label(e.x, e.y - 100, "Atordoado — ataque!"); return; }
  var leg = Math.sin(e.walk) * 11;
  R(-26 + leg * 0.6, 12 - bob, 17, 30, C("#37474f"));
  R(10 - leg * 0.6, 12 - bob, 17, 30, C("#455a64"));
  R(-30 + leg * 0.6, 38 - bob, 22, 8, C("#263238"));
  R(7 - leg * 0.6, 38 - bob, 22, 8, C("#263238"));
  R(-38, -46 - bob, 76, 62, C("#546e7a")); /* tronco colossal */
  R(-38, -46 - bob, 76, 13, C("#8a5a3a"));
  R(-16, -28 - bob, 32, 30, C("#263238"));
  ctx.fillStyle = C("#ff3b2f"); /* coração do vírus */
  ctx.beginPath(); ctx.arc(0, -13 - bob, 11 + Math.sin(G.time * 6) * 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C("#ffd9d4");
  ctx.beginPath(); ctx.arc(0, -13 - bob, 5, 0, Math.PI * 2); ctx.fill();
  var raise = e.state === "windup" ? -26 : 0;
  R(-56, -42 - bob, 18, 52, C("#455a64"));
  R(-60, 6 - bob, 24, 16, C("#37474f"));
  R(38, -42 - bob + raise, 18, 52, C("#455a64"));
  R(34, 6 - bob + raise, 26, 17, C("#37474f")); /* punho de demolição */
  R(-52, -52 - bob, 20, 16, C("#78909c")); R(32, -52 - bob, 20, 16, C("#78909c"));
  R(-52, -52 - bob, 20, 6, C("#ff3b2f")); R(32, -52 - bob, 20, 6, C("#ff3b2f"));
  R(-17, -76 - bob, 34, 30, C("#607d8b")); /* cabeça */
  R(-17, -76 - bob, 34, 8, C("#8a5a3a"));
  R(-2, -64 - bob, 17, 7, C("#ff3b2f")); /* olhos */
  R(4, -63 - bob, 5, 5, C("#ffd9d4"));
  R(-6, -52 - bob, 24, 6, C("#263238"));
  R(-20, -96 - bob, 10, 22, C("#37474f")); R(12, -98 - bob, 10, 24, C("#37474f"));
  R(-20, -96 - bob, 10, 6, C("#ff3b2f")); R(12, -98 - bob, 10, 6, C("#ff3b2f"));
  ctx.strokeStyle = C("#b03a2e"); ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-34, -40 - bob); ctx.lineTo(-52, -14 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -36 - bob); ctx.lineTo(50, -8 - bob); ctx.stroke();
  ctx.restore();
  label(e.x, e.y - 122, "☠ TITÃ INFECTADO · fase " + (e.bossPhase || 1) + "/3");
  if (e.mode === "stunned") label(e.x, e.y - 100, "Atordoado — ataque!");
}
function drawMutBull(e) {
  var alfa = e.type === "boss_touro_alfa";
  var scale = alfa ? 1.18 : Math.max(0.52, 1 - e.gen * 0.16) *
    (e.variant === "gigante" ? 1.15 : 1);
  if (e.mode === "telegraph") {
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.rotate(Math.atan2(e.chargeDy, e.chargeDx));
    var pulse = 0.22 + Math.sin(G.time * 16) * 0.09;
    ctx.fillStyle = "rgba(214,58,47," + pulse + ")";
    ctx.fillRect(26 * scale, -40 * scale, 450, 80 * scale);
    ctx.strokeStyle = "rgba(255,120,100,.9)"; ctx.lineWidth = 3; ctx.setLineDash([14, 10]);
    ctx.strokeRect(26 * scale, -40 * scale, 450, 80 * scale);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,180,160,.95)";
    for (var ci = 0; ci < 4; ci++) {
      var cxp = 100 + ci * 100;
      ctx.beginPath(); ctx.moveTo(cxp, -18); ctx.lineTo(cxp + 24, 0);
      ctx.lineTo(cxp, 18); ctx.lineTo(cxp + 8, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  if (e.state === "windup") {
    var prog = 1 - Math.max(0, e.stateT) / Math.max(0.01, e.windupMax);
    ctx.fillStyle = "rgba(214,58,47," + (0.12 + prog * 0.22) + ")";
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 16, 104, 48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,190,170,.95)"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.ellipse(e.x, e.y + 16, 104, 48, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  var headDown = e.mode === "telegraph" || e.mode === "charge";
  var bob = Math.abs(Math.sin(e.walk)) * 4;
  shadow(e.x, e.y + 34 * scale, 52 * scale);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.55;
  ctx.scale((Math.cos(e.facing) < 0 ? -1 : 1) * scale, scale);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, scale, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); if (alfa) {
      label(e.x, e.y - 108, "♟ TOURO ALFA · fase " + (e.bossPhase || 1) + "/3");
      if (e.mode === "stunned") label(e.x, e.y - 86, "Atordoado — ataque!");
    } else {
      label(e.x, e.y - e.r - 34, "♟ " + (BULL_VARIANTS[e.variant]
        ? BULL_VARIANTS[e.variant].name : "Touro mutante") + " · ger. " + e.gen);
      hpBar(e, 52, -e.r - 22);
    } return; }
  var body = alfa ? "#5b2418" : e.variant === "fogo" ? "#7a3418"
    : e.variant === "eletrico" ? "#3d4a63" : e.variant === "blindado" ? "#5a4a3a" : "#6e3f24";
  var bodyHi = alfa ? "#7a3320" : e.variant === "fogo" ? "#a34a1e"
    : e.variant === "eletrico" ? "#54678a" : "#7f4c2c";
  var gallop = Math.sin(e.walk) * 10;
  R(-42 + gallop * 0.6, 16, 13, 26, C("#3a2114")); R(26 - gallop * 0.6, 16, 13, 26, C("#3a2114"));
  R(-28 - gallop * 0.6, 18, 13, 24, C("#4a2c1c")); R(40 + gallop * 0.6, 18, 13, 24, C("#4a2c1c"));
  R(-58, -34 - bob, 112, 54, C(body));
  R(-58, -34 - bob, 112, 15, C(bodyHi));
  R(8, -52 - bob, 44, 24, C(body));
  if (e.variant === "blindado" || alfa) { /* placas de blindagem */
    R(-46, -30 - bob, 34, 40, C("#78909c"));
    R(-46, -30 - bob, 34, 8, C("#b9c4cc"));
    R(-6, -26 - bob, 30, 36, C("#607d8b"));
    R(-6, -26 - bob, 30, 8, C("#b9c4cc"));
  }
  if (e.variant === "fogo" || alfa) { /* chamas no lombo */
    for (var fi = 0; fi < 5; fi++) {
      var fx = -44 + fi * 22;
      var fh = 16 + Math.sin(G.time * 13 + fi * 1.8) * 7;
      R(fx, -34 - bob - fh, 11, fh, C(fi % 2 ? "#ff8a3d" : "#ffd166"));
    }
  }
  if (e.variant === "eletrico") { /* bobinas e arcos */
    R(-30, -52 - bob, 12, 20, C("#37474f")); R(2, -56 - bob, 12, 24, C("#37474f"));
    ctx.fillStyle = C("#7dd8ff");
    ctx.beginPath(); ctx.arc(-24, -56 - bob, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -60 - bob, 6, 0, Math.PI * 2); ctx.fill();
    if (!SETTINGS.reducedFx) {
      ctx.strokeStyle = "rgba(125,216,255,.9)"; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-24, -56 - bob);
      ctx.lineTo(-10, -66 - bob + Math.sin(G.time * 21) * 6);
      ctx.lineTo(8, -60 - bob); ctx.stroke();
    }
  }
  var tw = Math.sin(G.time * 6) * 7;
  R(-66 + animAppX(e) * 0.6, -30 - bob, 9, 34, C("#3a2114"));
  R(-69 + animAppX(e), 2 - bob + tw * 0.4 + animAppY(e), 14, 13, C("#241a10")); /* rabo com atraso */
  var hy = headDown ? 2 : -26 - bob;
  R(46, hy, 42, 38, C(bodyHi));
  R(72, hy + 18, 22, 22, C(body));
  R(80, hy + 26, 6, 6, C("#241a10")); R(88, hy + 26, 5, 6, C("#241a10"));
  ctx.strokeStyle = C(alfa ? "#ffd166" : "#f0e2c8");
  ctx.lineWidth = alfa ? 11 : 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(52, hy + 2); ctx.quadraticCurveTo(36, hy - 26, 50, hy - 40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(76, hy); ctx.quadraticCurveTo(90, hy - 30, 108, hy - 34); ctx.stroke();
  R(58, hy + 10, 7, 7, e.mode === "stunned" ? "#241a10" : "#ff3b2f");
  R(54, hy + 4, 14, 5, C("#241a10"));
  if (alfa) { /* marca do alfa: estrela no cupim */
    ctx.fillStyle = C("#ffd166"); ctx.font = "800 22px Sora, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("♟", 26, -56 - bob);
  }
  ctx.restore();
  if (alfa) {
    label(e.x, e.y - 108, "♟ TOURO ALFA · fase " + (e.bossPhase || 1) + "/3");
    if (e.mode === "stunned") label(e.x, e.y - 86, "Atordoado — ataque!");
  } else {
    label(e.x, e.y - e.r - 34, "♟ " + (BULL_VARIANTS[e.variant]
      ? BULL_VARIANTS[e.variant].name : "Touro mutante") + " · ger. " + e.gen);
    hpBar(e, 52, -e.r - 22);
  }
}
function drawEmperor(e) {
  if (e.state === "windup" && e.atkKind === "plasma") {
    var prog = 1 - Math.max(0, e.stateT) / Math.max(0.01, e.windupMax);
    ctx.save();
    ctx.strokeStyle = "rgba(255,209,102," + (0.35 + prog * 0.55) + ")";
    ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    for (var li = -2; li <= 2; li++) {
      var la = e.lockAng + li * 0.15;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - 24);
      ctx.lineTo(e.x + Math.cos(la) * 330, e.y - 24 + Math.sin(la) * 330);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
  var bob = Math.abs(Math.sin(e.walk)) * 2.5;
  shadow(e.x, e.y + 22, 26);
  ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y)); animApply(e);
  if (e.state === "spawn") ctx.globalAlpha = 0.55;
  ctx.scale((Math.cos(e.facing) < 0 ? -1 : 1) * 1.45, 1.45);
  FLASH_ENT = e;
  if (drawEnemySpriteBody(e, 1.45, (Math.cos(e.facing) < 0 ? -1 : 1))) { ctx.restore(); label(e.x, e.y - 104, "♛ IMPERADOR GALÁCTICO · fase " + (e.bossPhase || 1) + "/3"); return; }
  R(-24, -26 - bob, 14, 44, C("#4a1030")); /* manto imperial */
  R(-24, 12 - bob, 14, 7, C("#ffd166"));
  var leg = Math.sin(e.walk) * 6;
  R(-8 + leg * 0.6, 4 - bob, 7, 12, C("#2b1a4a")); R(2 - leg * 0.6, 4 - bob, 7, 12, C("#2b1a4a"));
  R(-13, -18 - bob, 27, 23, C("#3d2b63"));
  R(-13, -18 - bob, 27, 6, C("#ffd166"));
  R(-4, -9 - bob, 9, 9, C("#b388ff"));
  var raise = e.state === "windup" ? -13 : 0;
  R(-19, -14 - bob, 6, 15, C("#7ac74f"));
  R(13, -15 - bob + raise, 6, 14, C("#7ac74f"));
  ctx.save(); ctx.translate(17, -13 - bob + raise);
  ctx.rotate(e.state === "strike" ? 0.9 : e.state === "windup" ? -0.9 : 0.25);
  R(0, -2, 30, 5, C("#cfd8dd")); R(26, -5, 9, 11, C("#ffd166"));
  ctx.restore();
  R(-7, -35 - bob, 16, 17, C("#7ac74f"));
  R(2, -23 - bob, 9, 6, C("#7ac74f"));
  R(3, -30 - bob, 6, 7, C("#12241a"));
  R(4, -29 - bob, 3, 3, C("#ffd166"));
  /* coroa imperial alta */
  R(-9, -44 - bob, 20, 7, C("#ffd166"));
  R(-8, -56 - bob, 5, 13, C("#ffd166"));
  R(-1, -60 - bob, 5, 17, C("#ffd166"));
  R(6, -56 - bob, 5, 13, C("#ffd166"));
  ctx.fillStyle = C("#b388ff");
  ctx.beginPath(); ctx.arc(1, -52 - bob, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  label(e.x, e.y - 104, "♛ IMPERADOR GALÁCTICO · fase " + (e.bossPhase || 1) + "/3");
}

