"use strict";
/* ================= Efeitos pixelfx (patch-gg, MIT) =================
   Cada efeito roda no buffer de pixels da biblioteca (assets/pixelfx.js) e é
   composto num canvas pequeno, desenhado pixelado no canvas do jogo seguindo
   a câmera. Atores customizados (silhuetas dos nossos sprites) são passados
   aos efeitos "on body" — o boneco padrão da biblioteca nunca aparece. */
var PF = window.Pixelfx || null;
var fxList = [], ambientFx = [], ghosts = [], fxPool = {};
var FX_MAX = 14;

function buildActor(w, h, rects) {
  var data = new Uint8Array(w * h), pixels = new Uint32Array(w * h);
  rects.forEach(function (r) {
    var v = parseInt(r[4].slice(1), 16);
    var packed = (255 << 24) | ((v & 255) << 16) | (((v >> 8) & 255) << 8) | ((v >> 16) & 255);
    for (var j = r[1]; j < r[1] + r[3]; j++)
      for (var i = r[0]; i < r[0] + r[2]; i++)
        if (i >= 0 && j >= 0 && i < w && j < h) { data[j * w + i] = 1; pixels[j * w + i] = packed; }
  });
  return { mask: { w: w, h: h, data: data }, pixels: pixels, x: -Math.floor(w / 2), y: -h,
           w: w, h: h, k: 2, head: [0, -h], chest: [0, -Math.round(h * 0.62)] };
}
var ACTORS = {
  hero: buildActor(26, 42, [
    [4, 0, 18, 4, "#dcb968"], [0, 4, 26, 4, "#e8c87a"], [8, 8, 11, 9, "#d99a68"],
    [5, 17, 16, 4, "#1f6f66"], [3, 21, 20, 13, "#b93a2b"], [11, 21, 4, 13, "#e8a13a"],
    [1, 22, 4, 11, "#9c3226"], [21, 22, 4, 11, "#9c3226"],
    [7, 34, 5, 6, "#2e4a5a"], [15, 34, 5, 6, "#2e4a5a"],
    [5, 40, 8, 2, "#3a2415"], [14, 40, 8, 2, "#3a2415"]
  ]),
  brute: buildActor(32, 46, [
    [8, 0, 17, 6, "#b93a2b"], [9, 6, 15, 11, "#c98a5e"], [10, 13, 13, 6, "#3a2a1c"],
    [4, 19, 24, 15, "#c98a2e"], [0, 20, 6, 16, "#b97a26"], [26, 20, 6, 16, "#b97a26"],
    [0, 34, 7, 6, "#c98a5e"], [25, 34, 7, 6, "#c98a5e"],
    [4, 32, 24, 4, "#5b3a22"], [8, 36, 6, 8, "#4a3b2c"], [19, 36, 6, 8, "#3d3023"],
    [6, 44, 9, 2, "#241a10"], [18, 44, 9, 2, "#241a10"]
  ]),
  boss: buildActor(58, 36, [
    [44, 0, 4, 8, "#f0e2c8"], [52, 0, 4, 8, "#f0e2c8"], [42, 6, 15, 13, "#7f4c2c"],
    [50, 14, 8, 8, "#96603a"], [6, 4, 38, 20, "#6e3f24"], [24, 0, 16, 8, "#5b3320"],
    [2, 8, 6, 16, "#4a2c1c"], [10, 24, 6, 10, "#4a2c1c"], [20, 24, 6, 10, "#5b3822"],
    [34, 24, 6, 10, "#4a2c1c"], [42, 24, 6, 10, "#5b3822"],
    [8, 34, 9, 2, "#241a10"], [40, 34, 9, 2, "#241a10"]
  ])
};

function fxBuffer(w, h) {
  var key = w + "x" + h, pool = fxPool[key];
  if (pool && pool.length) return pool.pop();
  var cnv = document.createElement("canvas");
  cnv.width = w; cnv.height = h;
  return { frame: PF.createFrame(w, h), img: new ImageData(w, h), cnv: cnv, cctx: cnv.getContext("2d") };
}
function fxRelease(inst) {
  inst.bufs.forEach(function (b) {
    var key = inst.w + "x" + inst.h;
    (fxPool[key] = fxPool[key] || []).push(b.buf);
  });
  inst.bufs = [];
}
/* Composite rápido (mesma matemática do composite do pixelfx sobre fundo
   transparente): pixels sem luz são copiados como um único Uint32. */
function fxComposite(frame, img) {
  var n = frame.w * frame.h, C = frame.color, L = frame.light;
  var out32 = img._u32 || (img._u32 = new Uint32Array(img.data.buffer));
  for (var i = 0; i < n; i++) {
    var c = C[i], l = L[i] & 0xffffff;
    if (!l) { out32[i] = c; continue; }
    var a = c >>> 24, r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
    var lr = l & 255, lg = (l >>> 8) & 255, lb = (l >>> 16) & 255;
    if (a < 255) {
      var pa = a / 255, pr = r * pa + lr, pg = g * pa + lg, pb = b * pa + lb;
      var na = Math.min(1, Math.max(pa, Math.max(lr, lg, lb) / 255));
      if (na > 0) { r = Math.min(255, pr / na); g = Math.min(255, pg / na); b = Math.min(255, pb / na); a = na * 255; }
    } else { r = Math.min(255, r + lr); g = Math.min(255, g + lg); b = Math.min(255, b + lb); }
    out32[i] = ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
  }
}
function renderFx(inst) {
  for (var i = 0; i < inst.bufs.length; i++) {
    var b = inst.bufs[i];
    PF.clearFrame(b.buf.frame);
    inst.fx.draw(b.buf.frame, b.layer);
    fxComposite(b.buf.frame, b.buf.img);
    b.buf.cctx.putImageData(b.buf.img, 0, 0);
  }
}
function fxOnScreen(inst) {
  if (inst.screen) return true;
  var x = inst.x, y = inst.y;
  if (inst.follow) { var pos = inst.follow(); x = pos.x; y = pos.y; }
  var r = Math.max(inst.w, inst.h) * inst.scale * 0.8;
  return x > RC.x - r && x < RC.x + camViewW() + r && y > RC.y - r && y < RC.y + camViewH() + r;
}
function spawnFx(name, x, y, o) {
  if (!PF || !PF.fx[name]) return null;
  o = o || {};
  if (!o.ambient) {
    var minor = !!o.minor;
    /* Teto adaptativo (Fase 0): medido nesta VM, 40–80 inimigos custam
       ~3–4ms/quadro, mas saturar o pixelfx (buffers grandes, 2 camadas)
       passa de 12ms. Em aparelho lento o teto cai e efeitos menores são
       descartados antes de custar fps — gameplay nunca paga pelo efeito. */
    var work = (window.PERF && window.PERF.workMs) || 0;
    var cap = work > 6 ? 8 : work > 4.5 ? 11 : FX_MAX;
    if (minor && work > 5 && fxList.length >= 4) return null;
    if (fxList.length >= cap) {
      if (minor) return null;
      var idx = -1;
      for (var i = 0; i < fxList.length; i++) if (fxList[i].minor) { idx = i; break; }
      var old = fxList.splice(idx >= 0 ? idx : 0, 1)[0];
      fxRelease(old);
    }
  }
  var mod = PF.fx[name], size = mod.meta.size, origin = mod.meta.origin;
  var opts = { x: origin[0], y: origin[1], seed: 1 + Math.floor(Math.random() * 9999), actor: ACTORS.hero };
  if (o.fxOpts) for (var k in o.fxOpts) opts[k] = o.fxOpts[k];
  var layer = o.layer || "front";
  var layers = layer === "both" ? ["back", "front"] : [layer === "item" ? "front" : layer];
  var inst = {
    fx: PF.createFx(mod, opts), name: name, x: x, y: y, w: size[0], h: size[1],
    ox: origin[0], oy: origin[1], scale: o.scale || 1, angle: o.angle || 0,
    flipY: !!o.flipY, layer: layer, screen: !!o.screen, follow: o.follow || null,
    tScale: o.tScale || 1, fps: o.fps || 30, acc: 0, age: 0,
    stopAfter: o.stopAfter || 0, stopped: false, minor: !!o.minor,
    cropBottom: o.cropBottom || 0, sortY: o.sortY || y, ambient: !!o.ambient,
    bufs: layers.map(function (l) { return { layer: l, buf: fxBuffer(size[0], size[1]) }; })
  };
  renderFx(inst);
  (inst.ambient ? ambientFx : fxList).push(inst);
  return inst;
}
function clearTransientFx() {
  fxList.forEach(fxRelease);
  fxList = []; ghosts = [];
}
function updateFx(dt) {
  if (!PF) return;
  /* Ambiente (fogueira/vaga-lumes) renderiza a 10-12fps: atualizar a
     simulação dele na mesma cadência, acumulando dt, dá o mesmo visual
     sem pagar update+composite a 60fps. Efeitos de combate seguem por
     quadro (o fim deles libera o buffer e acompanha o golpe). */
  for (var ai = 0; ai < ambientFx.length; ai++) {
    var ainst = ambientFx[ai];
    ainst.acc += dt; ainst.age += dt;
    if (ainst.acc >= 1 / ainst.fps) {
      var adt = ainst.acc; ainst.acc = 0;
      ainst.fx.update(adt * ainst.tScale);
      if (fxOnScreen(ainst)) renderFx(ainst);
    }
  }
  for (var i = 0; i < fxList.length; i++) {
    var inst = fxList[i];
    inst.fx.update(dt * inst.tScale);
    inst.age += dt;
    if (inst.stopAfter && !inst.stopped && inst.age >= inst.stopAfter) { inst.fx.stop(); inst.stopped = true; }
    inst.acc += dt;
    if (inst.acc >= 1 / inst.fps) { inst.acc = 0; if (fxOnScreen(inst)) renderFx(inst); }
  }
  for (var j = fxList.length - 1; j >= 0; j--)
    if (fxList[j].fx.done()) { fxRelease(fxList[j]); fxList.splice(j, 1); }
  for (var g = ghosts.length - 1; g >= 0; g--) {
    ghosts[g].life -= dt;
    if (ghosts[g].life <= 0) ghosts.splice(g, 1);
  }
}
function drawFxInst(inst, layer) {
  if (inst.follow) { var pos = inst.follow(); inst.x = pos.x; inst.y = pos.y; }
  if (!inst.screen) {
    var r = Math.max(inst.w, inst.h) * inst.scale * 0.8;
    if (inst.x < RC.x - r || inst.x > RC.x + camViewW() + r ||
        inst.y < RC.y - r || inst.y > RC.y + camViewH() + r) return;
  }
  var srcH = inst.h - inst.cropBottom;
  for (var bi = 0; bi < inst.bufs.length; bi++) {
    var b = inst.bufs[bi];
    if (b.layer !== layer) continue;
    ctx.save();
    ctx.translate(Math.round(inst.x), Math.round(inst.y));
    if (inst.angle) ctx.rotate(inst.angle);
    ctx.scale(inst.scale, inst.flipY ? -inst.scale : inst.scale);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(b.buf.cnv, 0, 0, inst.w, srcH, -inst.ox, -inst.oy, inst.w, srcH);
    ctx.restore();
  }
}
function drawFxLayer(layer) {
  if (!PF) return;
  for (var s = 0; s < 2; s++) {
    var all = s === 0 ? ambientFx : fxList;
    for (var i = 0; i < all.length; i++) {
      var inst = all[i];
      if (inst.screen || inst.layer === "item") continue;
      if (inst.layer === layer || inst.layer === "both") {
        if (proj25On() && layer === "front") {
          ctx.save();
          ctx.translate(0, (PROJ25.k - 1) * (inst.y || 0));
          drawFxInst(inst, layer);
          ctx.restore();
        } else drawFxInst(inst, layer);
      }
    }
  }
}
function drawScreenFx() {
  if (!PF) return;
  fxList.forEach(function (inst) { if (inst.screen) drawFxInst(inst, "front"); });
}
function drawGhosts() {
  ghosts.forEach(function (g) {
    var a = Math.max(0, g.life / g.max) * 0.55;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(Math.round(g.x), Math.round(g.y));
    ctx.scale(Math.cos(g.facing) < -0.15 ? -1 : 1, 1);
    R(-15, -34, 31, 6, "#bfe8e0"); R(-9, -44, 19, 11, "#8fd8cc");
    R(-8, -30, 17, 15, "#bfe8e0");
    R(-14, -16, 28, 22, "#2a9a8c"); R(-3, -16, 6, 22, "#bfe8e0");
    R(-9, 4, 8, 13, "#1f6f66"); R(2, 4, 8, 13, "#1f6f66");
    ctx.restore();
  });
  ctx.globalAlpha = 1;
}

/* ---- ganchos de gameplay ---- */
var PAL_SLASH = ["#3a2a1c", "#7a5a34", "#c9973f", "#ffd166", "#fff3dd", "#ffffff", "#ffffff"];
var PAL_DOUBLE = ["#2a0a08", "#5e140e", "#a01f16", "#e0382a", "#ff8a5a", "#ffd2b8", "#ffffff"];
var PAL_POOF = ["#4a3421", "#7a5a38", "#a9825a", "#cfa878", "#ecd9b8", "#fff6e0"];
var PAL_EMBER = ["#2a0f08", "#5c1e0e", "#a33a14", "#e06a1e", "#ffa03d", "#ffd166", "#fff3dd", "#ffffff"];
function fxSlash(p, combo) {
  if (combo % 3 === 0) {
    spawnFx("doubleSlash", p.x, p.y + 17, { scale: 1.02, angle: p.facing, fxOpts: { palette: PAL_DOUBLE } });
    if (!SETTINGS.reducedFx)
      spawnFx("dirt", p.x + Math.cos(p.facing) * 52, p.y + 26 + Math.sin(p.facing) * 20,
        { scale: 0.8, tScale: 1.4, fps: 20 });
  }
  else
    spawnFx("slash", p.x, p.y + 17, { scale: 1.05, angle: p.facing, flipY: combo % 2 === 0,
      fxOpts: { palette: PAL_SLASH, radius: 46 } });
}
function fxHit(e, angle, killed) {
  var s = e.type === "boss" ? 0.85 : e.type === "brute" ? 0.7 : 0.55;
  /* com a tela cheia, número de dano + partículas já contam o acerto;
     a faísca é o primeiro efeito a sair para proteger o fps */
  if (G.enemies.length <= 28)
    spawnFx("hitSpark", e.x, e.y + e.r, { scale: s, angle: angle, minor: true, fps: 24 });
  if (killed)
    spawnFx("critHit", e.x, e.y + e.r + 6, { scale: e.type === "boss" ? 0.95 : e.type === "brute" ? 0.7 : 0.55, angle: angle, fps: 24 });
}
function fxDeath(e) {
  if (e.type === "boss") {
    spawnFx("disintegrate", e.x, e.y + 42, { scale: 2.1, layer: "both", tScale: 1.5, fps: 20,
      fxOpts: { actor: ACTORS.boss, palette: PAL_EMBER, accent: ["#b93a2b", "#ff8a5a", "#ffe2c4"] } });
    spawnFx("dirt", e.x, e.y + 44, { scale: 1.0, layer: "both", tScale: 1.6, fps: 20 });
  } else if (e.type === "dog" || e.type === "wasp" || e.type === "boar" ||
             e.type === "carcara" || e.type === "slinger") {
    spawnFx("poof", e.x, e.y + 14, { scale: 0.85, layer: "both", fps: 24, minor: G.enemies.length > 24,
      fxOpts: { palette: PAL_POOF } });
  } else { /* brutamontes, fogo-corredor e tocador desintegram em brasas */
    spawnFx("disintegrate", e.x, e.y + 26, { scale: 1.5, layer: "both", tScale: 1.7, fps: 20,
      minor: G.enemies.length > 32,
      fxOpts: { actor: ACTORS.brute, palette: PAL_EMBER, accent: ["#b93a2b", "#ff8a5a", "#ffe2c4"] } });
  }
}
function fxHurt(amount, fromAngle) {
  var p = G.player;
  if (SETTINGS.reducedFx) return; /* sem clarão: o anel/piscar já avisa */
  spawnFx("hitFlash", p.x, p.y + 17, { scale: 1.5, follow: function () { return { x: G.player.x, y: G.player.y + 17 }; },
    fxOpts: { actor: ACTORS.hero, side: Math.cos(fromAngle) >= 0 ? 1 : -1 } });
  if (amount >= 20)
    spawnFx("bluntHit", p.x, p.y + 17, { scale: 0.9, minor: true,
      fxOpts: { palette: ["#2a0a08", "#5e140e", "#a01f16", "#d63a2f", "#ff8a5a", "#ffd2b8", "#ffffff"], warm: "#ff9a6a" } });
}
function fxSpawn(e) {
  if (e.type === "boss") {
    spawnFx("dirt", e.x, e.y + 44, { scale: 0.85, layer: "both", tScale: 1.7 });
    spawnFx("poof", e.x, e.y + 30, { scale: 1.3, layer: "both", fps: 24, fxOpts: { palette: PAL_POOF } });
  } else {
    spawnFx("poof", e.x, e.y + 14, { scale: e.type === "brute" ? 0.7 : 0.55, layer: "both", minor: true, fps: 24,
      fxOpts: { palette: PAL_POOF } });
  }
}
function fxDirt(x, y, scale, minor) {
  spawnFx("dirt", x, y, { scale: scale, layer: "both", tScale: 2.0, minor: !!minor, fps: 20 });
}
function fxHealWave() {
  spawnFx("heal", G.player.x, G.player.y + 17, { scale: 1.15, layer: "both", fps: 20,
    follow: function () { return { x: G.player.x, y: G.player.y + 17 }; } });
}
function fxRelic(id) {
  var follow = function () { return { x: G.player.x, y: G.player.y + 17 }; };
  var r = RELIC_BY_ID[id];
  if (id === "garrafada" || (r && r.family === "benzimento"))
    spawnFx("heal", G.player.x, G.player.y + 17, { scale: 1.35, layer: "both", fps: 20, follow: follow });
  else
    spawnFx("blessing", G.player.x, G.player.y + 17, { scale: 1.15, layer: "both", stopAfter: 1.7, follow: follow, fps: 18 });
}
function fxVictory() {
  var s = Math.max(0.9, Math.min(2.0, view.w / 260));
  spawnFx("confetti", view.w * 0.16, view.h - 4, { scale: s, screen: true, layer: "both",
    fxOpts: { palette: ["#d63a2f", "#e8a13a", "#ffd166", "#57c7b8", "#f0e2c8", "#d96b8a", "#6d9a3e"] } });
  spawnFx("confetti", view.w * 0.84, view.h - 4, { scale: s, screen: true, layer: "both",
    fxOpts: { palette: ["#57c7b8", "#ffd166", "#d63a2f", "#f0e2c8", "#e8a13a", "#6d9a3e", "#d96b8a"] } });
  if (SETTINGS.reducedFx) return;
  setTimeout(function () {
    if (G.state !== "victory") return;
    spawnFx("firework", view.w * 0.5, view.h * 0.4, { screen: true,
      scale: Math.max(0.8, Math.min(1.6, view.w / 300)),
      fxOpts: { palette: ["#3d1408", "#701f0e", "#b03a14", "#e06a1e", "#ffa03d", "#ffd9a0", "#ffffff"] } });
  }, 550);
}
function fxDefeat() {
  spawnFx("poof", G.player.x, G.player.y + 14, { scale: 0.95, layer: "both", fps: 24,
    fxOpts: { palette: ["#2a2422", "#4a4038", "#6e6055", "#96887a", "#c4b8a8", "#ece2d2"] } });
}
/* ambiente da praça: fogueira perto do poço + vaga-lumes ao entardecer */
function initAmbientFx() {
  if (!PF || ambientFx.length) return;
  spawnFx("campfire", 800, 466, { scale: 0.85, layer: "item", sortY: 472, ambient: true, fps: 12 });
  spawnFx("fireflies", 800, 705, { scale: 2.4, layer: "front", ambient: true, fps: 10,
    cropBottom: 18, fxOpts: { light: 0.75 } });
}
initAmbientFx();
