/* ---- desenho: inimigos/chefes da campanha por forma + paleta ---- */
function drawCampaignCreature(e, isBoss) {
  var def = isBoss ? campaignBossDef(e) : e.def;
  var shape = def.shape, cols = def.colors;
  var s = isBoss ? 2.1 : 1;
  var bob = Math.abs(Math.sin(e.walk)) * 3 * s;
  var alt = e.alt || 0;
  shadow(e.x, e.y + e.r * 0.75, e.r * 1.05, Math.max(0, Math.min(1,
    alt / 60 + (e.anim ? Math.max(0, e.anim.bob.y) /
      Math.max(1, e.anim.pers.bob) * 0.5 : 0))));
  if (e.burrowed) {
    R(e.x - 30 * s, e.y - 8 * s, 60 * s, 16 * s, cols[1]);
    R(e.x - 18 * s, e.y - 16 * s, 36 * s, 12 * s, cols[0]);
    R(e.x - 6 * s, e.y - 22 * s, 12 * s, 8 * s, cols[2]);
    if (e.mode === "emergeTele" || e.mode === "under")
      label(e.x, e.y - 44 * s, "⚠ embaixo!");
    return;
  }
  ctx.save();
  ctx.translate(Math.round(e.x), Math.round(e.y - alt));
  animApply(e, 14 * s);
  ctx.scale((Math.cos(e.facing) < -0.15 ? -1 : 1) * s, s);
  FLASH_ENT = e;
  var wind = e.state === "windup" || e.mode === "telegraph" || e.mode === "arenaTele";
  if (wind) { /* telegrafia forma+cor: anel de aviso no corpo */
    ctx.strokeStyle = "rgba(255,90,60,.9)"; ctx.lineWidth = 2.5 / s;
    ctx.beginPath(); ctx.ellipse(0, 2, e.r / s + 10, (e.r / s + 10) * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (drawEnemySpriteBody(e, s, (Math.cos(e.facing) < -0.15 ? -1 : 1))) {
    ctx.restore();
    if (e.mode === "emergeTele")
      label(e.x, e.y - e.r - 30, "⚠ " + def.name + " emergindo!");
    return;
  }
  var leg = Math.sin(e.walk) * 5;
  if (shape === "quad" || shape === "dino") {
    R(-14 + leg * 0.5, 2, 6, 13, C(cols[1])); R(8 - leg * 0.5, 2, 6, 13, C(cols[1]));
    R(-18, -12 - bob, 36, 17, C(cols[0])); R(-18, -12 - bob, 36, 6, C(cols[2]));
    R(-27, -16 - bob, 11, 6, C(cols[1])); /* cauda */
    R(14, -20 - bob, 15, 14, C(cols[0])); R(25, -13 - bob, 9, 7, C(cols[1]));
    R(19, -16 - bob, 4, 4, C("#fff3dd")); R(28, -11 - bob, 3, 3, C("#241a10"));
    if (shape === "dino") {
      for (var di = 0; di < 4; di++)
        R(-14 + di * 9, -22 - bob, 6, 11, C(cols[3]));
      R(12, -27 - bob, 8, 8, C(cols[3]));
    } else {
      R(13, -27 - bob, 6, 9, C(cols[1])); R(21, -26 - bob, 6, 8, C(cols[1]));
    }
  } else if (shape === "serpent") {
    for (var si2 = 0; si2 < 4; si2++) {
      var sx2 = -si2 * 11, sy2 = Math.sin(e.walk * 1.4 + si2 * 1.2) * 4;
      R(sx2 - 9, -9 - bob * 0.4 + sy2, 18, 15, C(si2 % 2 ? cols[1] : cols[0]));
      R(sx2 - 9, -9 - bob * 0.4 + sy2, 18, 5, C(cols[2]));
    }
    R(6, -22 - bob, 17, 15, C(cols[0])); R(19, -15 - bob, 9, 7, C(cols[1]));
    R(13, -18 - bob, 4, 4, C("#ff3b2f")); R(26, -12 - bob, 7, 3, C(cols[3]));
    R(8, -30 - bob, 5, 9, C(cols[3])); R(16, -29 - bob, 5, 8, C(cols[3]));
  } else if (shape === "flyer") {
    var flap = Math.sin(e.walk * 2.2) * 10;
    R(-26, -20 - bob - flap, 24, 9, C(cols[1])); R(4, -20 - bob - flap, 24, 9, C(cols[1]));
    R(-12, -13 - bob, 24, 16, C(cols[0])); R(-12, -13 - bob, 24, 6, C(cols[2]));
    R(8, -19 - bob, 13, 12, C(cols[0])); R(19, -14 - bob, 10, 5, C(cols[3]));
    R(13, -15 - bob, 4, 4, C("#241a10"));
    R(-20, -6 - bob, 10, 6, C(cols[3]));
  } else if (shape === "blob") {
    var squash = 1 + Math.sin(e.walk * 1.8) * 0.12;
    ctx.scale(squash, 2 - squash > 0 ? 1 / squash : 1);
    R(-16, -16 - bob, 32, 26, C(cols[0])); R(-16, -16 - bob, 32, 8, C(cols[2]));
    R(-10, -24 - bob, 20, 10, C(cols[0]));
    R(-8, -14 - bob, 5, 6, C("#fff3dd")); R(4, -14 - bob, 5, 6, C("#fff3dd"));
    R(-6, -12 - bob, 3, 3, C("#241a10")); R(6, -12 - bob, 3, 3, C("#241a10"));
    R(-4, -4 - bob, 9, 4, C(cols[1]));
    R(-13, -20 - bob, 5, 5, C(cols[3])); R(9, -21 - bob, 5, 5, C(cols[3]));
  } else if (shape === "crab") {
    R(-20 + leg * 0.4, 0, 6, 12, C(cols[1])); R(-8 - leg * 0.4, 2, 6, 11, C(cols[1]));
    R(6 + leg * 0.4, 2, 6, 11, C(cols[1])); R(16 - leg * 0.4, 0, 6, 12, C(cols[1]));
    R(-19, -15 - bob, 38, 19, C(cols[0])); R(-19, -15 - bob, 38, 7, C(cols[2]));
    R(16, -24 - bob, 14, 12, C(cols[0])); R(26, -28 - bob, 10, 8, C(cols[3]));
    R(-30, -22 - bob, 13, 11, C(cols[0])); R(-36, -26 - bob, 9, 7, C(cols[3]));
    R(-6, -21 - bob, 4, 7, C(cols[1])); R(5, -21 - bob, 4, 7, C(cols[1]));
    R(-6, -24 - bob, 4, 4, C("#ff3b2f")); R(5, -24 - bob, 4, 4, C("#ff3b2f"));
  } else if (shape === "machine") {
    R(-13 + leg * 0.4, 2, 7, 13, C(cols[1])); R(7 - leg * 0.4, 2, 7, 13, C(cols[1]));
    R(-16, -18 - bob, 32, 22, C(cols[0])); R(-16, -18 - bob, 32, 7, C(cols[2]));
    R(-6, -12 - bob, 12, 9, C(cols[3])); /* núcleo */
    R(-22, -14 - bob, 7, 16, C(cols[1])); R(15, -14 - bob, 7, 16, C(cols[1]));
    R(-9, -31 - bob, 18, 14, C(cols[0]));
    R(-5, -26 - bob, 10, 5, C("#ff3b2f")); /* visor */
    R(6, -38 - bob, 3, 8, C(cols[1])); R(4, -41 - bob, 7, 5, C(cols[3]));
  } else if (shape === "plant") {
    R(-6, -4, 12, 18, C(cols[1]));
    for (var pi = 0; pi < 5; pi++) {
      var pa = -0.9 + pi * 0.45 + Math.sin(e.walk + pi) * 0.12;
      R(Math.cos(pa) * 16 - 4, -18 - bob + Math.sin(pa) * 12, 9, 16, C(pi % 2 ? cols[0] : cols[2]));
    }
    R(-13, -26 - bob, 26, 20, C(cols[0])); R(-13, -26 - bob, 26, 7, C(cols[2]));
    R(-7, -18 - bob, 5, 6, C(cols[3])); R(4, -18 - bob, 5, 6, C(cols[3]));
    R(-3, -9 - bob, 8, 4, C(cols[1]));
  } else if (shape === "ghost") {
    ctx.globalAlpha = 0.88;
    R(-14, -28 - bob, 28, 34, C(cols[0])); R(-14, -28 - bob, 28, 9, C(cols[2]));
    for (var gi = 0; gi < 4; gi++)
      R(-14 + gi * 8, 4 - bob + Math.sin(e.walk * 2 + gi * 1.6) * 3, 7, 9, C(cols[1]));
    R(-9, -20 - bob, 6, 8, C(cols[3])); R(4, -20 - bob, 6, 8, C(cols[3]));
    R(-3, -9 - bob, 7, 9, C("#140d1f"));
    R(-21, -16 - bob, 7, 18, C(cols[1])); R(14, -16 - bob, 7, 18, C(cols[1]));
    ctx.globalAlpha = 1;
  } else { /* biped */
    R(-9 + leg * 0.5, 2, 7, 13, C(cols[1])); R(3 - leg * 0.5, 2, 7, 13, C(cols[1]));
    R(-13, -17 - bob, 26, 21, C(cols[0])); R(-13, -17 - bob, 26, 7, C(cols[2]));
    R(-19, -14 - bob, 7, 16, C(cols[1])); R(12, -14 - bob, 7, 16, C(cols[1]));
    R(-8, -31 - bob, 17, 15, C(cols[0]));
    R(-4, -25 - bob, 4, 4, C("#ff3b2f")); R(4, -25 - bob, 4, 4, C("#ff3b2f"));
    R(-9, -36 - bob, 19, 6, C(cols[3])); /* crista/capacete do bioma */
    R(14, -10 - bob, 12, 5, C(cols[3])); /* arma/garra */
  }
  if (isBoss) {
    R(-16, -46 - bob, 32, 7, C(cols[3]));
    for (var ci = 0; ci < 4; ci++) R(-15 + ci * 9, -55 - bob, 6, 10, C(cols[3]));
  }
  ctx.restore();
  if (e.mode === "emergeTele")
    label(e.x, e.y - e.r - 30, "⚠ " + def.name + " emergindo!");
}
function drawHazardsAndEnv() {
  if (G.debris) G.debris.forEach(function (d) {
    if (d.x < RC.x - 90 || d.x > RC.x + camViewW() + 90 ||
        d.y < RC.y - 90 || d.y > RC.y + camViewH() + 90) return;
    ctx.globalAlpha = 0.85;
    R(d.x + 4, d.y + d.h - 12, d.w - 8, 12, d.c1 || "#5c4a3a");
    R(d.x + 10, d.y + d.h - 20, d.w * 0.4, 10, d.c2 || "#75604c");
    R(d.x + d.w * 0.55, d.y + d.h - 17, d.w * 0.3, 8, d.c1 || "#5c4a3a");
    ctx.globalAlpha = 1;
  });
  if (G.hazards) G.hazards.forEach(function (hz) {
    if (hz.x < RC.x - 240 || hz.x > RC.x + camViewW() + 240 ||
        hz.y < RC.y - 240 || hz.y > RC.y + camViewH() + 240) return;
    var fade = hz.maxLife > 900 ? 1 : Math.min(1, hz.life / 1.2);
    var col = hz.kind === "lava" ? "255,110,40" : hz.kind === "acid" ? "140,230,60"
      : hz.kind === "gas" ? "170,220,90" : hz.kind === "ice" ? "170,225,250"
      : hz.kind === "current" || hz.kind === "conveyor" ? "87,199,216"
      : hz.kind === "portalA" || hz.kind === "portalB" ? "179,136,255"
      : hz.kind === "fire" ? "255,138,61" : "150,125,95";
    ctx.globalAlpha = (hz.kind === "rubble" ? 0.4 : 0.34) * fade;
    ctx.fillStyle = "rgb(" + col + ")";
    ctx.beginPath(); ctx.ellipse(hz.x, hz.y, hz.r, hz.r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.75 * fade;
    ctx.strokeStyle = "rgb(" + col + ")"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(hz.x, hz.y, hz.r, hz.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    if (hz.kind === "lava" || hz.kind === "fire") {
      for (var fi = 0; fi < 4; fi++) {
        var fx = hz.x + Math.sin(hz.seed + fi * 2.2) * hz.r * 0.55;
        var fh = 12 + Math.sin(G.time * 13 + hz.seed + fi * 1.7) * 6;
        R(fx - 3, hz.y - fh, 7, fh, fi % 2 ? "#ff8a3d" : "#ffd166");
      }
    } else if (hz.kind === "portalA" || hz.kind === "portalB") {
      var pulse = 1 + Math.sin(G.time * 5 + hz.seed) * 0.08;
      ctx.strokeStyle = "rgba(179,136,255,.95)"; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(hz.x, hz.y - 34, 30 * pulse, 46 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(125,216,255,.8)"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(hz.x, hz.y - 34, 19 * pulse, 34 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      label(hz.x, hz.y - 96, "✦ PORTAL");
    } else if (hz.kind === "current" || hz.kind === "conveyor") {
      var pdx = hz.pushX || (hz.y < 600 ? 1 : -1), pdy = hz.pushY || 0;
      ctx.fillStyle = "rgba(230,250,255,.8)";
      for (var ai = 0; ai < 4; ai++) {
        var off = ((G.time * 90 + ai * hz.r * 0.5) % (hz.r * 1.6)) - hz.r * 0.8;
        var ax = hz.x + pdx * off, ay = hz.y + pdy * off;
        ctx.beginPath();
        ctx.moveTo(ax - pdy * 8, ay + pdx * 8);
        ctx.lineTo(ax + pdx * 16, ay + pdy * 16);
        ctx.lineTo(ax + pdy * 8, ay - pdx * 8);
        ctx.closePath(); ctx.fill();
      }
    }
  });
  var env = G.env;
  if (env && env.zones) env.zones.forEach(function (z) {
    var prog = 1 - Math.max(0, z.t) / z.max;
    ctx.fillStyle = "rgba(255,80,40," + (0.13 + prog * 0.2) + ")";
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,120,70,.95)"; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    label(z.x, z.y - z.r * 0.5 - 12, "⚠");
  });
  if (G.boss && !G.boss.dead && G.boss.mode === "arenaTele" && G.boss.zones)
    G.boss.zones.forEach(function (z) {
      ctx.fillStyle = "rgba(255,60,40,.22)";
      ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,90,60,.98)"; ctx.lineWidth = 4; ctx.setLineDash([14, 8]);
      ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      label(z.x, z.y - z.r * 0.5 - 14, "⚠ ARENA");
    });
  if (G.boss && !G.boss.dead && G.boss.mode === "emergeTele") {
    ctx.strokeStyle = "rgba(255,90,60,.95)"; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.ellipse(G.boss.diveX, G.boss.diveY, 110, 55, 0, 0, Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (env && env.rock) {
    var rk = env.rock;
    shadow(rk.x, rk.y + 30, 36);
    ctx.save(); ctx.translate(rk.x, rk.y); ctx.rotate(rk.rot);
    R(-32, -32, 64, 64, "#6b5a44"); R(-32, -32, 64, 18, "#8a7557");
    R(-14, -10, 22, 16, "#574735"); R(8, 12, 18, 14, "#7d6a4f");
    ctx.restore();
    label(rk.x, rk.y - 52, "⚠");
  }
  if (env && env.mech === "shrink" && (G.node || env.explore)) {
    var dcx = env.explore ? env.centerX : 800;
    var dcy = env.explore ? env.centerY : 600;
    ctx.strokeStyle = "rgba(255,59,47,.9)"; ctx.lineWidth = 5; ctx.setLineDash([18, 12]);
    ctx.beginPath();
    ctx.ellipse(dcx, dcy, env.shrinkR, env.shrinkR * 0.75, 0, 0, Math.PI * 2);
    ctx.stroke(); ctx.setLineDash([]);
    label(dcx, dcy - env.shrinkR * 0.75 - 16, "⚠ ANEL SEGURO");
  }
  if (env && env.gustT > 0 && env.mech === "sandstorm") {
    ctx.fillStyle = "rgba(201,168,106,.20)";
    ctx.fillRect(RC.x, RC.y, view.w, view.h);
  }
}
