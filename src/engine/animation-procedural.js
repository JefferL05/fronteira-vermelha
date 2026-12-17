/* ===== Animação procedural (método dos vídeos do t3ssel8r) =====
   Só movimento visual: nenhum número de gameplay (dano/vida/velocidade/
   cooldown/preço/save) muda aqui. Personalidade = parâmetros de um
   sistema de 2ª ordem por canal: f (frequência, Hz), ζ (amortecimento:
   <1 passa do ponto e oscila, ≈1 assenta sem passar) e r (resposta
   inicial: >1 avança demais, <0 recua antes — antecipação).
   Integração semi-implícita com subpassos e clamp de dt: frame lento
   nunca explode nem gera NaN. Estado mora na entidade (pool reaproveita,
   zero alocação por quadro nos canais). */
function SecondOrder(f, zeta, r, x0) {
  this.set(f, zeta, r);
  this.y = x0 || 0; this.yd = 0; this.xPrev = x0 || 0;
}
SecondOrder.prototype.set = function (f, zeta, r) {
  this.f = Math.max(0.05, f || 1);
  this.zeta = Math.max(0.01, zeta === undefined ? 1 : zeta);
  this.r = r || 0;
  var w = 2 * Math.PI * this.f;
  this.k1 = this.zeta / (Math.PI * this.f);
  this.k2 = 1 / (w * w);
  this.k3 = this.r * this.zeta / w;
  return this;
};
SecondOrder.prototype.reset = function (v) {
  this.y = v || 0; this.yd = 0; this.xPrev = v || 0; return this;
};
SecondOrder.prototype.impulse = function (v) { this.yd += v || 0; return this; };
SecondOrder.prototype.update = function (x, dt) {
  if (!isFinite(x)) x = this.y;
  if (!isFinite(dt) || dt <= 0) { this.xPrev = x; return this.y; }
  dt = Math.min(dt, 0.25); /* clamp de estabilidade: engasgo não explode */
  var xd = (x - this.xPrev) / dt;
  if (xd > 4000) xd = 4000; else if (xd < -4000) xd = -4000;
  var maxStep = Math.min(1 / 60, 0.35 / (Math.PI * this.f));
  var n = Math.ceil(dt / maxStep);
  if (n > 24) n = 24;
  var h = dt / n;
  for (var i = 0; i < n; i++) {
    this.y += h * this.yd;
    this.yd += h * (x + this.k3 * xd - this.y - this.k1 * this.yd) / this.k2;
    if (!isFinite(this.y) || !isFinite(this.yd) ||
        Math.abs(this.y) > 10000 || Math.abs(this.yd) > 100000) {
      this.y = x; this.yd = 0; break; /* rede de segurança, nunca NaN */
    }
  }
  this.xPrev = x;
  return this.y;
};

/* Personalidades em tabela: f/ζ/r + amplitudes por canal.
   lean = inclinação, bob = sobe-e-desce da caminhada (px),
   squash = achata/estica, app = atraso de apêndice (chapéu/cauda/asa),
   breath = respiração idle, anticip = recuo do preparo, feet = pivô. */
var ANIM_PERSONALITIES = {
  peao:      { f: 3.2, zeta: 0.55, r: 1.25, lean: 1.0, bob: 2.0, squash: 1.0, app: 1.0, breath: 0.012, anticip: 1.0, feet: 16 },
  benzedeira:{ f: 2.4, zeta: 0.70, r: 0.8,  lean: 0.8, bob: 1.5, squash: 0.8, app: 1.15, breath: 0.016, anticip: 0.8, feet: 16 },
  cacador:   { f: 4.0, zeta: 0.45, r: 1.5,  lean: 1.2, bob: 2.6, squash: 1.15, app: 1.3, breath: 0.010, anticip: 1.1, feet: 16 },
  npc_cida:  { f: 1.8, zeta: 0.80, r: 0.5,  lean: 0.5, bob: 0.6, squash: 0.5, app: 0.8, breath: 0.020, anticip: 0.4, feet: 16 },
  ally_dog:  { f: 3.8, zeta: 0.50, r: 1.3,  lean: 1.0, bob: 3.2, squash: 1.0, app: 1.4, breath: 0.014, anticip: 1.0, feet: 10 },
  dog:       { f: 3.8, zeta: 0.48, r: 1.35, lean: 1.0, bob: 3.4, squash: 1.05, app: 1.4, breath: 0.012, anticip: 1.15, feet: 12 },
  wasp:      { f: 7.5, zeta: 0.38, r: 1.6,  lean: 1.3, bob: 2.2, squash: 0.8, app: 1.5, breath: 0.008, anticip: 1.2, feet: 0, float: 1 },
  boar:      { f: 2.6, zeta: 0.62, r: -0.4, lean: 1.0, bob: 2.4, squash: 1.0, app: 1.0, breath: 0.014, anticip: 1.5, feet: 13 },
  slinger:   { f: 3.0, zeta: 0.60, r: 1.0,  lean: 0.9, bob: 1.9, squash: 0.9, app: 1.1, breath: 0.012, anticip: 1.0, feet: 15 },
  carcara:   { f: 3.4, zeta: 0.55, r: 1.1,  lean: 1.15, bob: 2.6, squash: 0.85, app: 1.35, breath: 0.008, anticip: 1.25, feet: 0, float: 1 },
  brute:     { f: 1.5, zeta: 0.85, r: 0.4,  lean: 0.75, bob: 1.1, squash: 0.75, app: 0.6, breath: 0.016, anticip: 1.2, feet: 21 },
  fire:      { f: 3.6, zeta: 0.50, r: 1.3,  lean: 1.05, bob: 3.0, squash: 1.05, app: 1.3, breath: 0.010, anticip: 1.1, feet: 12 },
  horn:      { f: 2.7, zeta: 0.65, r: 0.8,  lean: 0.85, bob: 1.8, squash: 0.85, app: 1.1, breath: 0.018, anticip: 1.0, feet: 15 },
  alien:     { f: 2.2, zeta: 0.75, r: 0.7,  lean: 0.85, bob: 2.4, squash: 0.8, app: 1.0, breath: 0.016, anticip: 0.9, feet: 14, float: 1 },
  alien_fast:{ f: 3.6, zeta: 0.55, r: 1.2,  lean: 1.1, bob: 3.0, squash: 0.95, app: 1.2, breath: 0.012, anticip: 1.1, feet: 13, float: 1 },
  alien_heavy:{ f: 1.4, zeta: 0.90, r: 0.3, lean: 0.7, bob: 1.2, squash: 0.7, app: 0.6, breath: 0.014, anticip: 1.15, feet: 20 },
  robot:     { f: 2.0, zeta: 1.0,  r: 1.0,  lean: 0.55, bob: 0.9, squash: 0.5, app: 0.45, breath: 0.004, anticip: 0.7, feet: 17 },
  zombie:    { f: 1.9, zeta: 1.0,  r: 1.0,  lean: 0.5, bob: 0.8, squash: 0.45, app: 0.4, breath: 0.003, anticip: 0.65, feet: 15 },
  zombie_fast:{ f: 3.0, zeta: 0.95, r: 1.0, lean: 0.7, bob: 1.6, squash: 0.6, app: 0.55, breath: 0.004, anticip: 0.8, feet: 13 },
  zombie_heavy:{ f: 1.2, zeta: 1.0, r: 0.9, lean: 0.45, bob: 0.6, squash: 0.4, app: 0.35, breath: 0.003, anticip: 0.8, feet: 20 },
  bull:      { f: 2.0, zeta: 0.70, r: -0.8, lean: 1.0, bob: 2.2, squash: 0.95, app: 0.9, breath: 0.014, anticip: 1.7, feet: 34 },
  boss_bull: { f: 1.6, zeta: 0.80, r: -0.7, lean: 0.9, bob: 1.8, squash: 0.85, app: 0.8, breath: 0.016, anticip: 1.7, feet: 38 },
  boss_king: { f: 2.4, zeta: 0.60, r: 1.0,  lean: 1.1, bob: 3.0, squash: 0.9, app: 1.3, breath: 0.010, anticip: 1.4, feet: 0, float: 1 },
  boss_boitata:{ f: 1.9, zeta: 0.65, r: 0.8, lean: 1.0, bob: 2.2, squash: 1.0, app: 1.2, breath: 0.018, anticip: 1.3, feet: 16, float: 1 },
  boss_tita: { f: 1.25, zeta: 1.0, r: 0.9,  lean: 0.5, bob: 0.8, squash: 0.5, app: 0.4, breath: 0.004, anticip: 1.0, feet: 36 },
  boss_alfa: { f: 1.8, zeta: 0.75, r: -0.8, lean: 1.0, bob: 2.0, squash: 0.95, app: 0.85, breath: 0.015, anticip: 1.8, feet: 38 },
  boss_emperor:{ f: 2.0, zeta: 0.70, r: 0.6, lean: 0.85, bob: 2.4, squash: 0.8, app: 1.1, breath: 0.018, anticip: 1.1, feet: 20, float: 1 },
  boss_commander:{ f: 2.1, zeta: 0.72, r: 0.7, lean: 0.85, bob: 2.0, squash: 0.8, app: 1.0, breath: 0.014, anticip: 1.1, feet: 18, float: 1 }
};
function animKeyForEnemy(e) {
  if (e.type === "boss") return e.bossKind === "carcRei" ? "boss_king"
    : e.bossKind === "boitata" ? "boss_boitata" : "boss_bull";
  if (e.type === "boss_tita") return "boss_tita";
  if (e.type === "boss_touro_alfa") return "boss_alfa";
  if (e.type === "boss_imperador") return "boss_emperor";
  if (e.type === "mut_bull") return "bull";
  if (e.type === "combat_robot") return "robot";
  if (e.type === "alien_commander") return "boss_commander";
  if (e.type === "alien_tank") return "alien_heavy";
  if (e.type === "alien_scout") return "alien_fast";
  if (e.type.indexOf("alien_") === 0) return "alien";
  if (e.type === "zombie_fast" || e.type === "zombie_crawler") return "zombie_fast";
  if (e.type === "zombie_armored" || e.type === "zombie_colossus") return "zombie_heavy";
  if (e.type.indexOf("zombie_") === 0) return "zombie";
  return ANIM_PERSONALITIES[e.type] ? e.type : "dog";
}
function animAmp() { /* reduced-motion/toggle e qualidade reduzem o exagero */
  if (SETTINGS.reducedFx) return 0.32;
  return QUALITY.tier >= 2 ? 0.55 : QUALITY.tier === 1 ? 0.8 : 1;
}
function animEnsure(ent, key) {
  var pers = ANIM_PERSONALITIES[key] || ANIM_PERSONALITIES.peao;
  var eliteKey = ent.elite || "";
  if (!ent.anim) {
    ent.anim = {
      key: "", elite: "", pers: pers, clock: Math.random() * 10,
      lean: new SecondOrder(pers.f, pers.zeta, pers.r, 0),
      squash: new SecondOrder(pers.f * 1.3, Math.max(0.3, pers.zeta * 0.9), pers.r, 0),
      bob: new SecondOrder(pers.f * 1.15, Math.max(0.35, pers.zeta * 0.95), pers.r * 0.7, 0),
      appX: new SecondOrder(pers.f * 0.72, Math.max(0.3, pers.zeta * 0.8), pers.r * 0.5, 0),
      appY: new SecondOrder(pers.f * 0.72, Math.max(0.3, pers.zeta * 0.8), pers.r * 0.5, 0),
      breath: new SecondOrder(0.9, 0.9, 0, 0),
      pop: new SecondOrder(pers.f * 1.1, Math.min(pers.zeta, 0.55), pers.r, 1),
      weapon: new SecondOrder(7, 0.5, -0.7, 0),
      prevX: null, prevY: 0, velX: 0, velY: 0, prevVelX: 0, prevVelY: 0,
      speed: 0, bobPhase: Math.random() * 6.28,
      squashTarget: 0, squashT: 0, leanKick: 0, tumble: 0,
      dying: false, weaponInit: false,
      /* volume 3D (pixel-art-3d): facing visual suavizado, passada por
         distância e direção com histerese — só leitura visual */
      faceVis: null, dirVis: -1, stride: Math.random(), turnVel: 0
    };
  }
  var a = ent.anim;
  if (a.key !== key || a.elite !== eliteKey) {
    a.key = key; a.elite = eliteKey; a.pers = pers;
    var ef = eliteKey ? 0.92 : 1; /* elite: um pouco mais pesado */
    a.lean.set(pers.f * ef, pers.zeta, pers.r);
    a.squash.set(pers.f * 1.3 * ef, Math.max(0.3, pers.zeta * 0.9), pers.r);
    a.bob.set(pers.f * 1.15 * ef, Math.max(0.35, pers.zeta * 0.95), pers.r * 0.7);
    a.appX.set(pers.f * 0.72, Math.max(0.3, pers.zeta * 0.8), pers.r * 0.5);
    a.appY.set(pers.f * 0.72, Math.max(0.3, pers.zeta * 0.8), pers.r * 0.5);
    /* zumbi/robô (ζ≈1) surge sem overshoot: pop também mecânico */
    a.pop.set(pers.f * 1.1, pers.zeta >= 0.95 ? 1 : Math.min(pers.zeta, 0.55), pers.r);
  }
  return a;
}
function animSpawnPop(ent, key) {
  var a = animEnsure(ent, key);
  a.dying = false; a.tumble = 0;
  a.pop.reset(0.22); a.squash.reset(-0.18); a.lean.reset(0);
  a.appX.reset(0); a.appY.reset(0); a.bob.reset(0);
  a.prevX = ent.x; a.prevY = ent.y;
  a.velX = a.velY = a.prevVelX = a.prevVelY = 0;
  return a;
}
function animSquashHold(ent, value, time) {
  if (!ent.anim) return;
  ent.anim.squashTarget = value;
  ent.anim.squashT = Math.max(ent.anim.squashT, time || 0.08);
}
function animHurt(ent, angle, strength) {
  if (!ent.anim) return;
  var s = (strength || 1) * animAmp();
  animSquashHold(ent, -0.17 * s, 0.07);       /* achata e volta passando do ponto */
  ent.anim.lean.impulse(Math.cos(angle || 0) * 1.5 * s);
  ent.anim.appX.impulse(Math.cos(angle || 0) * 26 * s);
  ent.anim.appY.impulse(Math.sin(angle || 0) * 12 * s);
}
function animWindupProg(ent) {
  if (ent.state === "windup" && ent.windupMax)
    return Math.max(0, Math.min(1, 1 - Math.max(0, ent.stateT) / ent.windupMax));
  if (ent.mode === "telegraph")
    return Math.max(0, Math.min(1, 1 - Math.max(0, ent.modeT || 0) / 0.8));
  return 0;
}
function updateAnim(ent, key, dt) {
  var a = animEnsure(ent, key), pers = a.pers;
  if (dt <= 0) return a;
  a.clock += dt;
  /* velocidade/aceleração medidas da posição (só visual) */
  if (a.prevX === null || Math.hypot(ent.x - a.prevX, ent.y - a.prevY) > 320) {
    a.prevX = ent.x; a.prevY = ent.y; a.velX = a.velY = 0;
  }
  var rawVx = (ent.x - a.prevX) / dt, rawVy = (ent.y - a.prevY) / dt;
  /* passada por distância percorrida: o pé não patina quando a
     velocidade cai (ataque, analógico parcial, parede) */
  a.stride += Math.hypot(ent.x - a.prevX, ent.y - a.prevY) /
    (7.5 * (pers.feet || 16));
  a.prevX = ent.x; a.prevY = ent.y;
  a.prevVelX = a.velX; a.prevVelY = a.velY;
  a.velX += (rawVx - a.velX) * 0.55;
  a.velY += (rawVy - a.velY) * 0.55;
  var accX = Math.max(-2600, Math.min(2600, (a.velX - a.prevVelX) / dt));
  a.speed = Math.hypot(a.velX, a.velY);
  var speedF = Math.min(1, a.speed / 185);
  /* virada suave: o facing visual persegue o alvo com taxa por peso
     (pesado vira devagar); turnVel alimenta squash de virada/smear */
  var faceTarget = a.speed > 25 ? Math.atan2(a.velY, a.velX) : (ent.facing || 0);
  if (a.faceVis === null || a.faceVis === undefined) a.faceVis = faceTarget;
  var faceDelta = angleDiff(faceTarget, a.faceVis);
  var faceStep = faceDelta * Math.min(1, dt * pers.f * 2.4);
  a.faceVis += faceStep;
  a.turnVel += ((dt > 0 ? faceStep / dt : 0) - a.turnVel) * 0.35;
  var prog = typeof animWindupVisual === "function"
    ? animWindupVisual(ent) : animWindupProg(ent); /* timing por peso */
  var facing = ent.facing || 0;
  /* inclinação: entra na aceleração, recua no preparo, avança no golpe */
  var leanTarget = Math.max(-0.22, Math.min(0.22,
    a.velX * 0.00042 + accX * 0.000038)) * pers.lean;
  if (prog > 0) leanTarget += -Math.cos(facing) * 0.15 * prog * pers.anticip;
  if (ent.state === "strike" || ent.mode === "charge")
    leanTarget += Math.cos(facing) * 0.11 * pers.anticip;
  leanTarget += a.leanKick;
  a.leanKick *= Math.max(0, 1 - 7 * dt);
  a.lean.update(leanTarget, dt);
  /* bob de caminhada proporcional à velocidade; flutuante balança suave */
  a.bobPhase += dt * (3.5 + a.speed * 0.055);
  var bobTarget = pers.float
    ? Math.sin(a.bobPhase * 0.62) * pers.bob * (0.45 + speedF * 0.55)
    : Math.abs(Math.sin(a.bobPhase)) * pers.bob * speedF;
  a.bob.update(bobTarget, dt);
  /* squash & stretch: preparo achata, golpe estica, eventos seguram alvo */
  if (a.squashT > 0) a.squashT -= dt; else a.squashTarget = 0;
  var squashTarget = a.squashTarget;
  if (prog > 0) squashTarget -= 0.16 * prog * pers.squash * pers.anticip;
  if (ent.state === "strike" || ent.mode === "charge" || ent.mode === "lunge")
    squashTarget += 0.11 * pers.squash *
      (typeof animWeight === "function" ? 0.75 + animWeight(ent) * 0.4 : 1);
  a.squash.update(Math.max(-0.34, Math.min(0.4, squashTarget)), dt);
  a.pop.update(a.dying ? 0 : 1, dt);
  /* canais caros (apêndice/respiração) são os primeiros a sair:
     qualidade reduzida ou horda cheia desliga, gameplay nunca paga */
  var cheap = QUALITY.tier >= 2 ||
    (typeof G !== "undefined" && G && G.enemies && G.enemies.length > 40 &&
     ent !== G.player && ent.type !== "boss" &&
     !(ent.type && ent.type.indexOf("boss_") === 0));
  if (cheap) {
    a.appX.y *= 0.85; a.appY.y *= 0.85; a.breath.y *= 0.85;
  } else {
    var swing = Math.sin(a.clock * (2.2 + speedF * 5.5) + a.bobPhase) *
      1.6 * pers.app * (0.25 + speedF);
    a.appX.update(Math.max(-8, Math.min(8,
      -a.velX * 0.024 * pers.app + swing)), dt);
    a.appY.update(Math.max(-6, Math.min(6,
      -a.velY * 0.013 * pers.app - a.bob.y * 0.55)), dt);
    a.breath.update(a.speed < 28
      ? Math.sin(a.clock * 2.1) * pers.breath : 0, dt);
  }
  /* arma do jogador: canal com r<0 (recua antes) + follow-through */
  if (typeof G !== "undefined" && G && ent === G.player) {
    var p = ent, desired;
    /* arma com peso próprio: enxada lenta/pesada, estilingue rápido */
    if (a.weaponKind !== p.weapon) {
      a.weaponKind = p.weapon;
      var wp = { facao: [8, 0.5, -0.7], laco: [6.4, 0.55, -0.9],
                 estilingue: [9.5, 0.6, -0.4], enxada: [4.8, 0.45, -1.15] }[p.weapon]
        || [7, 0.5, -0.7];
      a.weapon.set(wp[0], wp[1], wp[2]);
    }
    a.weaponPrev = a.weapon.y;
    if (p.atkT > 0) {
      var atkProg = 1 - p.atkT / Math.max(0.01, p.atkDur);
      desired = p.facing - p.atkArc / 2 + p.atkArc * atkProg;
    } else desired = p.facing + 0.35;
    if (!a.weaponInit) { a.weapon.reset(desired); a.weaponInit = true; }
    desired = a.weapon.y + angleDiff(desired, a.weapon.y);
    a.weapon.update(desired, dt);
  }
  return a;
}
/* Aplica inclinação/bob/squash (volume preservado: achatou → alargou)
   ao redor dos pés. Chamado logo após o translate de cada sprite,
   antes do flip — telegrafias e sombras (desenhadas fora) não deformam. */
function animApply(ent, feet) {
  var a = ent.anim;
  if (!a) return;
  var amp = animAmp();
  var sq = Math.max(-0.38, Math.min(0.45, a.squash.y)) * amp;
  var pop = 1 + (Math.max(0.02, Math.min(1.35, a.pop.y)) - 1) * amp;
  var sy = (1 + sq + a.breath.y * amp) * pop;
  var sx = (1 / Math.max(0.55, 1 + sq)) * pop;
  var f = feet === undefined ? (a.pers.feet || 14) : feet;
  ctx.translate(0, f - a.bob.y * amp);
  ctx.rotate(a.lean.y * amp + a.tumble);
  ctx.scale(sx, sy);
  ctx.translate(0, -f);
}
function animAppX(ent) { /* apêndice em espaço local (já considera o flip) */
  if (!ent.anim) return 0;
  var v = Math.max(-7, Math.min(7, ent.anim.appX.y));
  return v * (Math.cos(ent.facing || 0) < 0 ? -1 : 1) * animAmp();
}
function animAppY(ent) {
  if (!ent.anim) return 0;
  return Math.max(-5, Math.min(5, ent.anim.appY.y)) * animAmp();
}

/* Mortes visuais: o corpo tomba e encolhe com overshoot por ~0,45s.
   Sem colisão, sem dano, sem save — só desenho, com teto próprio. */
var ANIM_CORPSES = [];
function animCorpse(e) {
  var cap = QUALITY.tier >= 2 ? 10 : 24;
  if (ANIM_CORPSES.length >= cap) ANIM_CORPSES.shift();
  var c = {};
  for (var k in e) c[k] = e[k];
  c.anim = null; c.dead = false; c.state = "corpse"; c.mode = "corpse";
  c.flash = 0; c.hp = c.maxHp; c.elite = null; c.isHuntTarget = false;
  c.featherZones = []; c.corpseT = 0; c.corpseDur = 0.45;
  var a = animEnsure(c, animKeyForEnemy(e));
  a.dying = true; a.pop.reset(1.12); a.squash.reset(0.12);
  a.tumble = (Math.cos(e.facing || 0) < 0 ? -1 : 1) * 0.25 * animAmp();
  a.prevX = c.x; a.prevY = c.y;
  ANIM_CORPSES.push(c);
}
function updateCorpses(dt) {
  for (var i = ANIM_CORPSES.length - 1; i >= 0; i--) {
    var c = ANIM_CORPSES[i];
    c.corpseT += dt;
    if (c.corpseT >= c.corpseDur) { ANIM_CORPSES.splice(i, 1); continue; }
    var a = c.anim, f = c.corpseT / c.corpseDur;
    a.tumble += ((Math.cos(c.facing || 0) < 0 ? -1 : 1) * 1.15 * animAmp() - a.tumble) * Math.min(1, dt * 9);
    a.pop.update(0, dt);
    a.squash.update(-0.22 * f, dt);
    a.lean.update(0, dt);
  }
}
function drawCorpses(only) {
  for (var i = 0; i < ANIM_CORPSES.length; i++) {
    var c = ANIM_CORPSES[i];
    if (only && c !== only) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - c.corpseT / c.corpseDur);
    drawEnemyDispatch(c);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/* ===== Mira assistida 2D transparente =====
   Ajuda sem tirar o controle: só considera alvo dentro de um cone na
   direção pedida (joystick ou para onde encara), nunca atrás; pontua
   por ângulo + distância; stickiness segura o alvo atual (outro só
   rouba se for claramente melhor); a correção de ângulo é limitada
   (declarado em AIM_ASSIST) — sem alvo válido, o golpe vai reto na
   direção pedida. Dano e alcance não mudam. */
var AIM_ASSIST = {
  meleeCone: 1.15,        /* meio-ângulo do cone corpo a corpo (rad) */
  rangedCone: 0.78,       /* meio-ângulo do cone do estilingue */
  meleeMaxCorrection: 0.9,
  rangedMaxCorrection: 0.78,
  stickiness: 0.12,       /* bônus de score do alvo atual */
  memory: 0.9,            /* segundos segurando o alvo entre golpes */
  leadFactor: 0.85,       /* adesão: fração do lead p/ alvo em movimento */
  threatPriority: true    /* chefe/elite/berrante vencem comum no score */
};
function chooseAimTarget(cands, px, py, desiredAng, maxDist, cone, stickyUid) {
  var best = null, bestScore = Infinity;
  for (var i = 0; i < cands.length; i++) {
    var c = cands[i];
    if (!c || c.dead || c.state === "spawn" || c.state === "corpse") continue;
    var dx = c.x - px, dy = c.y - py;
    var dist = Math.hypot(dx, dy);
    if (dist > maxDist + (c.r || 0)) continue;
    var diff = Math.abs(angleDiff(Math.atan2(dy, dx), desiredAng));
    if (diff > cone) continue; /* atrás ou fora do cone: nunca mira */
    var score = (dist / Math.max(1, maxDist)) * 0.55 + (diff / cone) * 0.75;
    if (AIM_ASSIST.threatPriority && typeof aimThreatBonus === "function")
      score -= aimThreatBonus(c); /* prioridade por ameaça (rodada 2) */
    if (stickyUid !== null && stickyUid !== undefined && c.uid === stickyUid)
      score -= AIM_ASSIST.stickiness;
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return best;
}


/* ===== Rodada 2 dos vídeos — procedural/iluminação/pixel (só visual) =====
   Câmera com mola + look-ahead, pop elástico de UI, corda Verlet, cadeia
   da Boitatá, vento nas bandeirinhas/varal, grama que entorta, smear,
   timing por peso, mira do estilingue com fricção/adesão/prioridade,
   sombras projetadas com oclusão, reflexo no rio, god rays, bloom falso,
   relâmpago, dithering, paleta quantizada e vinheta por clima.
   NENHUM número de gameplay muda: dano/vida/velocidade/cooldown/preço/
   save intactos. Tetos por qualidade: o caro (reflexo, god rays, grão,
   sombras de horda) sai primeiro no tier reduzido; reduced-motion/
   toggle de tremida e clarões reduz amplitudes e flashes. WebGL NÃO
   entra nesta rodada (opção futura declarada em docs/rodada2-videos.md). */
var CAM_DT = 1 / 60;
var CAM_SPRING = {
  x: new SecondOrder(2.4, 0.88, 0.35, 0),
  y: new SecondOrder(2.4, 0.88, 0.35, 0),
  lookX: new SecondOrder(1.6, 0.9, 0, 0),
  lookY: new SecondOrder(1.6, 0.9, 0, 0),
  prevPx: null, prevPy: 0, velX: 0, velY: 0,
  targetX: 0, targetY: 0, init: false
};
function camBounds(tx, ty) {
  var vw = proj25ViewW(), vh = proj25ViewH();
  if (vw >= WORLD.w) tx = (WORLD.w - vw) / 2;
  else tx = Math.max(0, Math.min(WORLD.w - vw, tx));
  if (vh >= WORLD.h) ty = (WORLD.h - vh) / 2;
  else ty = Math.max(0, Math.min(WORLD.h - vh, ty));
  return { x: tx, y: ty };
}
function updateCameraSpring(snap) {
  var p = G.player, dt = Math.min(0.25, Math.max(0.001, CAM_DT || 1 / 60));
  /* altura da câmera: zoom persegue o alvo com amortecimento (pinça/roda/
     preset sem salto); snap (teleporte/início) crava na hora */
  CAMERA.target = camTargetZoom();
  if (snap) CAMERA.zoom = CAMERA.target;
  else {
    var zRate = SETTINGS.reducedFx ? 16 : 8.5;
    CAMERA.zoom += (CAMERA.target - CAMERA.zoom) *
      (1 - Math.exp(-zRate * dt));
    if (Math.abs(CAMERA.target - CAMERA.zoom) < 0.0015)
      CAMERA.zoom = CAMERA.target;
  }
  PROJ25.zoom = CAMERA.zoom;
  if (CAM_SPRING.prevPx === null ||
      Math.hypot(p.x - CAM_SPRING.prevPx, p.y - CAM_SPRING.prevPy) > 240) {
    CAM_SPRING.prevPx = p.x; CAM_SPRING.prevPy = p.y;
    CAM_SPRING.velX = 0; CAM_SPRING.velY = 0; snap = snap || !CAM_SPRING.init;
  }
  var rvx = (p.x - CAM_SPRING.prevPx) / dt, rvy = (p.y - CAM_SPRING.prevPy) / dt;
  CAM_SPRING.prevPx = p.x; CAM_SPRING.prevPy = p.y;
  CAM_SPRING.velX += (rvx - CAM_SPRING.velX) * 0.35;
  CAM_SPRING.velY += (rvy - CAM_SPRING.velY) * 0.35;
  /* look-ahead suave na direção do movimento (nunca perde o jogador:
     teto pequeno + trava de visibilidade abaixo) */
  var amp = SETTINGS.reducedFx ? 0.3 : 1;
  /* look-ahead em px de tela: compensa parte do zoom p/ a sensação não
     sumir na câmera alta (teto continua pequeno em relação à vista) */
  var lookScale = 1 / Math.sqrt(CAMERA.zoom);
  var lx = Math.max(-92, Math.min(92, CAM_SPRING.velX * 0.24)) * amp * lookScale;
  var ly = Math.max(-64, Math.min(64, CAM_SPRING.velY * 0.24)) * amp * lookScale;
  if (snap) {
    CAM_SPRING.lookX.reset(lx); CAM_SPRING.lookY.reset(ly);
  } else {
    CAM_SPRING.lookX.update(lx, dt); CAM_SPRING.lookY.update(ly, dt);
  }
  var t = camBounds(p.x + CAM_SPRING.lookX.y - proj25ViewW() / 2,
                    p.y + CAM_SPRING.lookY.y - proj25ViewH() / 2);
  CAM_SPRING.targetX = t.x; CAM_SPRING.targetY = t.y;
  if (snap || !CAM_SPRING.init) {
    CAM_SPRING.x.reset(t.x); CAM_SPRING.y.reset(t.y);
    cam.x = t.x; cam.y = t.y; CAM_SPRING.init = true;
    return;
  }
  cam.x = CAM_SPRING.x.update(t.x, dt);
  cam.y = CAM_SPRING.y.update(t.y, dt);
  var b = camBounds(cam.x, cam.y); /* retorno elástico sem sair do mapa */
  cam.x = b.x; cam.y = b.y;
  CAM_SPRING.x.y = cam.x; CAM_SPRING.y.y = cam.y;
  /* trava de visibilidade: jogador sempre dentro da tela com margem */
  var lockW = proj25ViewW(), lockH = proj25ViewH();
  /* margem de visibilidade em px de tela (44px), convertida p/ mundo */
  var marginX = Math.min(44 / CAMERA.zoom, lockW * 0.3);
  var marginY = Math.min(44 / ((proj25On() ? PROJ25.k : 1) * CAMERA.zoom),
    lockH * 0.3);
  if (view.w > 160) {
    if (p.x - cam.x < marginX) cam.x = p.x - marginX;
    if (p.x - cam.x > lockW - marginX) cam.x = p.x - lockW + marginX;
  }
  if (view.h > 160) {
    if (p.y - cam.y < marginY) cam.y = p.y - marginY;
    if (p.y - cam.y > lockH - marginY) cam.y = p.y - lockH + marginY;
  }
  b = camBounds(cam.x, cam.y); cam.x = b.x; cam.y = b.y;
}
function cameraSnapshot() {
  var ps = (typeof G !== "undefined" && G && G.player)
    ? worldToScreen(G.player.x, G.player.y) : null;
  return { x: cam.x, y: cam.y, targetX: CAM_SPRING.targetX,
    targetY: CAM_SPRING.targetY, lookX: CAM_SPRING.lookX.y,
    lookY: CAM_SPRING.lookY.y, velX: CAM_SPRING.velX, velY: CAM_SPRING.velY,
    preset: CAMERA.preset, zoom: CAMERA.zoom, targetZoom: CAMERA.target,
    userZoom: CAMERA.userZoom, zoomPct: camZoomPct(),
    viewW: camViewW(), viewH: camViewH(),
    screenW: view.w, screenH: view.h,
    playerScreen: ps, proj25: proj25On(), k: PROJ25.k };
}

/* pop elástico de UI (moedas/pílulas): CSS com overshoot, sem layout */
var uiPopLast = {};
function uiPop(el, key) {
  if (!el || SETTINGS.reducedFx) return;
  var now = performance.now();
  if (key && uiPopLast[key] && now - uiPopLast[key] < 140) return;
  if (key) uiPopLast[key] = now;
  el.classList.remove("ui-pop");
  void el.offsetWidth;
  el.classList.add("ui-pop");
}

/* ---- corda do Laço com Verlet (catenária viva) ---- */
function VerletRope(n) {
  this.n = n || 11;
  this.pts = [];
  for (var i = 0; i < this.n; i++) this.pts.push({ x: 0, y: 0, px: 0, py: 0 });
  this.seg = 12;
}
VerletRope.prototype.init = function (ax, ay, bx, by, sag) {
  var d = Math.hypot(bx - ax, by - ay);
  this.seg = Math.max(7, d / (this.n - 1) * 1.14);
  for (var i = 0; i < this.n; i++) {
    var f = i / (this.n - 1), p = this.pts[i];
    p.x = p.px = ax + (bx - ax) * f;
    p.y = p.py = ay + (by - ay) * f + Math.sin(f * Math.PI) * (sag || 18);
  }
  return this;
};
VerletRope.prototype.step = function (ax, ay, bx, by, dt, opts) {
  opts = opts || {};
  dt = Math.min(1 / 30, Math.max(0.001, dt || 1 / 60));
  var d = Math.hypot(bx - ax, by - ay);
  var wantSeg = Math.max(7, d / (this.n - 1) * (opts.slack || 1.14));
  this.seg += (wantSeg - this.seg) * 0.5;
  var gravity = opts.gravity === undefined ? 620 : opts.gravity;
  var windX = opts.windX || 0, windY = opts.windY || 0;
  var iterations = opts.iterations || 4;
  var sub = dt > 1 / 45 ? 3 : 2, h = dt / sub, i, j, p;
  for (var s = 0; s < sub; s++) {
    for (i = 1; i < this.n; i++) {
      if (i === this.n - 1 && opts.pinEnd !== false) continue;
      p = this.pts[i];
      var vx = (p.x - p.px) * 0.982, vy = (p.y - p.py) * 0.982;
      p.px = p.x; p.py = p.y;
      p.x += vx + windX * h * h * 60;
      p.y += vy + (gravity + windY * 60) * h * h;
      if (!isFinite(p.x) || !isFinite(p.y)) { this.init(ax, ay, bx, by, 14); return this; }
    }
    for (j = 0; j < iterations; j++) {
      this.pts[0].x = ax; this.pts[0].y = ay;
      if (opts.pinEnd !== false) {
        this.pts[this.n - 1].x = bx; this.pts[this.n - 1].y = by;
      }
      for (i = 0; i < this.n - 1; i++) {
        var a = this.pts[i], b = this.pts[i + 1];
        var dx = b.x - a.x, dy = b.y - a.y;
        var dist = Math.hypot(dx, dy) || 0.0001;
        var diff = (dist - this.seg) / dist;
        var aPin = i === 0, bPin = i + 1 === this.n - 1 && opts.pinEnd !== false;
        if (!aPin && !bPin) {
          a.x += dx * 0.5 * diff; a.y += dy * 0.5 * diff;
          b.x -= dx * 0.5 * diff; b.y -= dy * 0.5 * diff;
        } else if (aPin && !bPin) {
          b.x -= dx * diff; b.y -= dy * diff;
        } else if (!aPin && bPin) {
          a.x += dx * diff; a.y += dy * diff;
        }
      }
    }
  }
  this.pts[0].px = ax; this.pts[0].py = ay;
  return this;
};
var LASSO_ROPE = { sim: new VerletRope(11), active: false, fade: 0 };
function updateLassoRope(dt) {
  if (!G) return;
  var p = G.player;
  if (p.ropeTarget && (p.ropeTarget.dead || p.ropeTarget.state !== "recover" ||
      Math.hypot(p.ropeTarget.x - p.x, p.ropeTarget.y - p.y) > 300))
    p.ropeTarget = null;
  var held = p.weapon === "laco" && !!p.ropeTarget;
  var flying = p.weapon === "laco" && p.ropeT > 0;
  var hx = p.x + Math.cos(p.facing) * 20, hy = p.y - 8 + Math.sin(p.facing) * 12;
  if ((held || flying) && G.state === "playing" && !p.dead) {
    var ex = held ? p.ropeTarget.x : p.ropeX;
    var ey = (held ? p.ropeTarget.y : p.ropeY) - 8;
    var end = LASSO_ROPE.sim.pts[LASSO_ROPE.sim.n - 1];
    if (!LASSO_ROPE.active || Math.hypot(end.x - ex, end.y - ey) > 170)
      LASSO_ROPE.sim.init(hx, hy, ex, ey, held ? 10 : 22);
    LASSO_ROPE.active = true; LASSO_ROPE.fade = 1;
    var w = windAt((hx + ex) / 2, (hy + ey) / 2);
    LASSO_ROPE.sim.step(hx, hy, ex, ey, dt, {
      slack: held ? 1.05 : 1.16,
      gravity: held ? 380 : 620,
      windX: w.x * w.s * 26, windY: w.y * w.s * 10,
      iterations: QUALITY.tier >= 2 ? 3 : 4
    });
  } else if (LASSO_ROPE.active) {
    LASSO_ROPE.fade -= dt * 4.5;
    if (LASSO_ROPE.fade <= 0) { LASSO_ROPE.active = false; LASSO_ROPE.fade = 0; }
    else {
      var e2 = LASSO_ROPE.sim.pts[LASSO_ROPE.sim.n - 1];
      LASSO_ROPE.sim.step(hx, hy, e2.x, e2.y, dt,
        { pinEnd: false, gravity: 700, iterations: 2 });
    }
  }
}
function drawLassoRope(hx, hy) {
  if (!LASSO_ROPE.active) return;
  var pts = LASSO_ROPE.sim.pts, p = G.player;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, LASSO_ROPE.fade));
  ctx.strokeStyle = "rgba(160,120,70,.9)"; ctx.lineCap = "round";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hx, hy);
  for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(232,200,145,.98)"; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(hx, hy);
  for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
  ctx.stroke();
  var end = pts[pts.length - 1];
  var loopR = p.ropeTarget ? Math.max(16, p.ropeTarget.r + 7) : 15;
  ctx.strokeStyle = "rgba(201,160,107,.98)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(end.x, end.y, loopR, loopR * 0.82, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

/* ---- corpo/cauda da Boitatá por cadeia de molas ---- */
function boitataChainEnsure(e) {
  if (e.chain && e.chain.length === 13) return e.chain;
  e.chain = [];
  for (var i = 0; i < 13; i++) {
    var bx = e.x - Math.cos(e.facing || 0) * (26 + i * 24);
    var by = e.y - Math.sin(e.facing || 0) * (26 + i * 24);
    e.chain.push({ x: bx, y: by, vx: 0, vy: 0 });
  }
  return e.chain;
}
function updateBoitataChain(e, dt) {
  var chain = boitataChainEnsure(e);
  dt = Math.min(0.05, Math.max(0.001, dt || 1 / 60));
  var px = e.x, py = e.y;
  for (var i = 0; i < chain.length; i++) {
    var s = chain[i];
    var dx = s.x - px, dy = s.y - py;
    var d = Math.hypot(dx, dy) || 0.0001;
    var spacing = 24;
    var slither = Math.sin((G ? G.time : 0) * 5 - i * 0.72) * 5 * (i / chain.length);
    var tx = px + dx / d * spacing + (-dy / d) * slither;
    var ty = py + dy / d * spacing + (dx / d) * slither;
    var k = 46 - i * 1.6; /* mola mais mole na ponta da cauda */
    s.vx += (tx - s.x) * k * dt; s.vy += (ty - s.y) * k * dt;
    var damp = Math.max(0, 1 - 7.5 * dt);
    s.vx *= damp; s.vy *= damp;
    s.x += s.vx * dt; s.y += s.vy * dt;
    /* trava de distância: a cadeia nunca estica nem colapsa */
    dx = s.x - px; dy = s.y - py; d = Math.hypot(dx, dy) || 0.0001;
    var maxD = spacing * 1.18, minD = spacing * 0.55;
    if (d > maxD) { s.x = px + dx / d * maxD; s.y = py + dy / d * maxD; }
    else if (d < minD) { s.x = px + dx / d * minD; s.y = py + dy / d * minD; }
    if (!isFinite(s.x) || !isFinite(s.y)) { s.x = px - 24; s.y = py; s.vx = s.vy = 0; }
    px = s.x; py = s.y;
  }
}

/* ---- vento: brisa + tornado (bandeirinhas, varal, grama, corda) ---- */
function windAt(x, y) {
  var t = G ? G.time : 0;
  var ang = Math.sin(t * 0.13) * 0.7 + 0.25;
  var s = SETTINGS.reducedFx ? 0.12 : 0.28 + Math.sin(t * 0.9 + x * 0.004) * 0.14;
  var wx = Math.cos(ang) * s, wy = Math.sin(ang) * s * 0.5;
  function vortex(vx, vy, radius, power) {
    var dx = x - vx, dy = y - vy, d = Math.hypot(dx, dy) || 1;
    var fall = Math.max(0, 1 - d / (radius * 2.7));
    if (fall <= 0) return;
    var tang = power * fall * fall;
    wx += (-dy / d) * tang - (dx / d) * tang * 0.38;
    wy += (dx / d) * tang * 0.7 - (dy / d) * tang * 0.38;
  }
  if (G && G.tornado)
    vortex(G.tornado.x, G.tornado.y, G.tornado.radius,
      G.tornado.phase === "warn" ? 0.8 : 2.6);
  if (G && G.miniTornado) vortex(G.miniTornado.x, G.miniTornado.y, 90, 1.1);
  return { x: wx, y: wy, s: Math.hypot(wx, wy) };
}
function drawFlag(x, y, w, h, color, phase) {
  var wind = windAt(x, y);
  var amp = SETTINGS.reducedFx ? 0.35 : 1;
  var flutter = Math.sin((G ? G.time : 0) * (6 + wind.s * 11) + phase) *
    (1.6 + wind.s * 4.5) * amp;
  var tipX = x + w + wind.x * 13 * amp;
  var tipY = y + 2 + wind.y * 9 * amp + flutter * 0.45;
  var midX = x + w * 0.55 + wind.x * 6 * amp;
  var midY = y + 1 + wind.y * 4 * amp + flutter * 0.25;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.lineTo(tipX - 2, tipY + h);
  ctx.quadraticCurveTo(midX, midY + h + flutter * 0.3, x, y + h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(13,7,4,.22)";
  ctx.beginPath();
  ctx.moveTo(x, y + h - 3);
  ctx.quadraticCurveTo(midX, midY + h - 3 + flutter * 0.3, tipX - 2, tipY + h - 3);
  ctx.lineTo(tipX - 2, tipY + h);
  ctx.quadraticCurveTo(midX, midY + h + flutter * 0.3, x, y + h);
  ctx.closePath(); ctx.fill();
}
function drawVaral(x, y, w, phase) {
  /* varal de bandeirinhas entre dois pontos, catenária leve + vento */
  var wind = windAt(x + w / 2, y);
  var sag = 10 + Math.min(14, wind.s * 5);
  ctx.strokeStyle = "rgba(58,36,21,.9)"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w / 2 + wind.x * 8, y + sag, x + w, y);
  ctx.stroke();
  var colors = ["#d63a2f", "#ffd166", "#57c7b8", "#d96b8a", "#f0e2c8"];
  var n = Math.max(4, Math.floor(w / 26));
  for (var i = 0; i < n; i++) {
    var f = (i + 0.5) / n;
    var fx = x + w * f + wind.x * 8 * Math.sin(f * Math.PI);
    var fy = y + sag * 2 * f * (1 - f) * 2 * 0.5 + 1;
    drawFlag(fx - 5, fy, 11, 13, colors[(i + phase) % colors.length],
      phase * 1.7 + i * 1.31);
  }
}

/* ---- grama que entorta quando entidade passa ---- */
var GRASS = { tufts: null };
function grassEnsure() {
  if (GRASS.tufts) return GRASS.tufts;
  GRASS.tufts = [];
  function addTuft(x, y, s, seed) {
    if (x > 712 && x < 888) return; /* fora do rio */
    GRASS.tufts.push({ x: x, y: y, s: s, phase: seed * 6.28,
      bendX: new SecondOrder(3.1, 0.42, 0.6, 0),
      bendY: new SecondOrder(3.1, 0.42, 0.6, 0) });
  }
  if (typeof decor !== "undefined")
    decor.forEach(function (d, i) { if (d.kind === 0) addTuft(d.x, d.y, d.s, i * 0.37); });
  for (var i = 0; i < 110; i++)
    addTuft(70 + seeded(i * 3.1 + 41) * (WORLD.w - 140),
            70 + seeded(i * 5.7 + 43) * (WORLD.h - 140),
            0.8 + seeded(i * 7.3) * 0.7, i * 0.61);
  return GRASS.tufts;
}
var grassPush = { x: 0, y: 0, tx: 0, ty: 0, amp: 1 };
function grassPushEnt(ent) {
  if (!ent || ent.dead) return;
  var dx = grassPush.x - ent.x, dy = grassPush.y - (ent.y + 12);
  var d2 = dx * dx + dy * dy;
  if (d2 > 2916 || d2 < 0.01) return;
  var d = Math.sqrt(d2);
  var speedF = ent.anim ? Math.min(1.25, 0.4 + ent.anim.speed / 190) : 0.7;
  var mag = (1 - d / 54) * 17 * speedF * grassPush.amp;
  grassPush.tx += dx / d * mag; grassPush.ty += dy / d * mag * 0.55;
}
function updateGrass(dt) {
  if (!G || dt <= 0) return;
  var tufts = grassEnsure();
  var amp = animAmp();
  var baseWind = windAt(G.player.x, G.player.y);
  var hasVortex = !!(G.tornado || G.miniTornado);
  grassPush.amp = amp;
  for (var i = 0; i < tufts.length; i++) {
    var t = tufts[i];
    if (t.x < cam.x - 70 || t.x > cam.x + camViewW() + 70 ||
        t.y < cam.y - 70 || t.y > cam.y + camViewH() + 70) continue;
    var wind = hasVortex ? windAt(t.x, t.y) : baseWind;
    grassPush.x = t.x; grassPush.y = t.y;
    grassPush.tx = wind.x * 4.5 * amp; grassPush.ty = wind.y * 2.5 * amp;
    grassPushEnt(G.player);
    if (QUALITY.tier < 2 && typeof queryGrid === "function")
      queryGrid(t.x, t.y, 54, grassPushEnt);
    if (G.npc.active) grassPushEnt(G.npc);
    t.bendX.update(Math.max(-20, Math.min(20, grassPush.tx)), dt);
    t.bendY.update(Math.max(-12, Math.min(12, grassPush.ty)), dt);
  }
}
var grassVisible = [];
function drawGrass() {
  var tufts = grassEnsure();
  var cap = QUALITY.tier >= 2 ? 42 : QUALITY.tier === 1 ? 84 : 140;
  var drawn = 0;
  var night = typeof sceneTime === "function" && sceneTime().id === "noite";
  var c1 = currentBiome === 2 ? (night ? "#1f4d2c" : "#2e6b4f")
                               : (night ? "#4a5527" : "#6d7a35");
  var c2 = currentBiome === 2 ? (night ? "#2e6b40" : "#3d8a66")
                               : (night ? "#5a662f" : "#7d8a3e");
  ctx.save();
  ctx.lineCap = "round";
  var visible = grassVisible;
  visible.length = 0;
  for (var i = 0; i < tufts.length && drawn < cap; i++) {
    var t = tufts[i];
    if (t.x < RC.x - 40 || t.x > RC.x + camViewW() + 40 ||
        t.y < RC.y - 40 || t.y > RC.y + camViewH() + 40) continue;
    drawn++; visible.push(t);
  }
  ctx.strokeStyle = c1; ctx.lineWidth = 3.4;
  ctx.beginPath();
  for (var vi = 0; vi < visible.length; vi++) {
    var vt = visible[vi];
    var bx = vt.bendX.y, by = vt.bendY.y, hgt = 17 * vt.s;
    ctx.moveTo(vt.x, vt.y + 6);
    ctx.quadraticCurveTo(vt.x + bx * 0.4, vt.y + 6 - hgt * 0.6,
      vt.x + bx, vt.y + 6 - hgt + by);
  }
  ctx.stroke();
  ctx.strokeStyle = c2; ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (var vj = 0; vj < visible.length; vj++) {
    var wt = visible[vj];
    var wx = wt.bendX.y, wy = wt.bendY.y, wh = 17 * wt.s;
    ctx.moveTo(wt.x - 6, wt.y + 7);
    ctx.quadraticCurveTo(wt.x - 7 + wx * 0.35, wt.y + 7 - wh * 0.45,
      wt.x - 8 + wx * 0.85, wt.y + 7 - wh * 0.78 + wy * 0.8);
    ctx.moveTo(wt.x + 6, wt.y + 7);
    ctx.quadraticCurveTo(wt.x + 7 + wx * 0.35, wt.y + 7 - wh * 0.5,
      wt.x + 9 + wx * 0.9, wt.y + 7 - wh * 0.86 + wy * 0.85);
  }
  ctx.stroke();
  ctx.restore();
}

/* ---- smear/rastro de golpe e investidas ---- */
var SMEARS = [];
var SMEAR_COLORS = {
  dog: "#8a5f3a", brute: "#a06a42", wasp: "#e8a13a", boar: "#6e5138",
  slinger: "#7a6a4a", carcara: "#5a4634", fire: "#ff8a3d", horn: "#8a7a52",
  boss: "#7f4c2c", mut_bull: "#8a5a34", boss_touro_alfa: "#96603a"
};
function smearCap() { return QUALITY.tier >= 2 ? 8 : QUALITY.tier === 1 ? 16 : 26; }
function pushSmear(kind, x, y, facing, r, color, life) {
  if (SETTINGS.reducedFx && kind !== "player") return;
  if (SMEARS.length >= smearCap()) SMEARS.shift();
  SMEARS.push({ kind: kind, x: x, y: y, facing: facing, r: r,
    color: color, life: life || 0.16, max: life || 0.16 });
}
function updateSmears(dt) {
  for (var i = SMEARS.length - 1; i >= 0; i--) {
    SMEARS[i].life -= dt;
    if (SMEARS[i].life <= 0) SMEARS.splice(i, 1);
  }
  if (!G || G.state !== "playing") return;
  var p = G.player;
  p._smearT = (p._smearT || 0) - dt;
  if (p.atkT > 0 && !G.tempWeapon && p.weapon !== "estilingue" && p._smearT <= 0) {
    p._smearT = 0.03;
    pushSmear("player", p.x, p.y, p.facing, p.curRange || 74,
      p.weapon === "enxada" ? "#c4ccd2" : "#ffe9c4", 0.15);
  }
  var spawned = 0;
  for (var j = 0; j < G.enemies.length && spawned < 6; j++) {
    var e = G.enemies[j];
    var charging = e.state === "strike" || e.mode === "charge" ||
      e.mode === "lunge" || e.mode === "dive" ||
      (e.type === "mut_bull" && e.anim && e.anim.speed > 330);
    if (!charging || e.dead) continue;
    e._smearT = (e._smearT || 0) - dt;
    if (e._smearT > 0) continue;
    e._smearT = 0.035; spawned++;
    pushSmear("enemy", e.x, e.y - (e.alt || 0), e.facing, e.r,
      SMEAR_COLORS[e.type] || (e.type.indexOf("zombie_") === 0 ? "#7dd87d"
        : e.type.indexOf("alien_") === 0 ? "#57c7b8" : "#c9a06b"), 0.17);
  }
}
function drawSmears() {
  if (!SMEARS.length) return;
  var amp = animAmp();
  for (var si = 0; si < SMEARS.length; si++) {
    var s = SMEARS[si];
    var f = Math.max(0, s.life / s.max);
    ctx.globalAlpha = f * (s.kind === "player" ? 0.30 : 0.34) * amp;
    ctx.fillStyle = s.color;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.facing);
    if (s.kind === "player") {
      /* leque do golpe: arma descreve arco, não linha */
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.arc(0, 0, s.r * 0.94, -0.62, 0.62);
      ctx.closePath(); ctx.fill();
    } else {
      /* silhueta esticada na direção da investida */
      ctx.beginPath();
      ctx.ellipse(-s.r * 0.7, 0, s.r * 1.9, s.r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(s.r * 0.5, 0, s.r * 1.05, s.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/* ---- timing visual por peso (preparo/impacto, sem tocar no gameplay) ---- */
var ANIM_WEIGHT = {
  brute: 1.45, boss: 1.6, alien_tank: 1.5, zombie_armored: 1.4,
  zombie_colossus: 1.45, mut_bull: 1.3, boss_touro_alfa: 1.45,
  boss_tita: 1.55, boss_imperador: 1.25, boar: 1.15, combat_robot: 1.25,
  dog: 0.72, wasp: 0.62, carcara: 0.7, alien_scout: 0.66,
  zombie_fast: 0.68, zombie_crawler: 0.8, fire: 0.85, horn: 1.1
};
function animWeight(ent) {
  var w = ANIM_WEIGHT[ent.type] || 1;
  if (ent.elite) w *= 1.1;
  if (ent.bossKind) w = Math.max(w, 1.45);
  return w;
}
function animWindupVisual(ent) {
  var prog = animWindupProg(ent);
  if (prog <= 0) return 0;
  var w = animWeight(ent);
  /* pesado: pose extrema chega tarde e rápido (lento→impacto);
     leve: antecipação rápida e solta. Só a pose, nunca o stateT. */
  var exp = w >= 1 ? 1 + (w - 1) * 1.45 : 0.4 + w * 0.55;
  return Math.pow(prog, exp);
}

/* ---- mira do estilingue: fricção + adesão + prioridade por ameaça ---- */
function aimThreatBonus(c) {
  if (!c || !c.type) return 0.20; /* núcleo do portal */
  if (c.type === "boss" || c.type.indexOf("boss_") === 0) return 0.40;
  if (c.type === "alien_commander") return 0.34;
  if (c.type === "zombie_colossus") return 0.30;
  if (c.elite) return 0.26;
  if (c.type === "horn") return 0.23;
  if (c.type === "slinger" || c.type === "alien_plasma") return 0.07;
  return 0;
}
function updateAimTrack(dt) {
  if (!G) return;
  var p = G.player;
  var tempDef = G.tempWeapon ? TEMP_WEAPONS[G.tempWeapon.id] : null;
  if (G.state !== "playing" || p.dead ||
      (!tempDef && p.weapon !== "estilingue")) {
    p.aimTrackT = 0; p.aimTrackRef = null; return;
  }
  var W = tempDef ? { range: tempDef.range +
      (p.mods ? p.mods.rangeAdd || 0 : 0), projSpeed: 900 }
    : WEAPONS[p.weapon];
  var iv = inputVector();
  var desired = (typeof PAD !== "undefined" && PAD.aimActive) ? PAD.aimAng
    : iv.len > 0.25 ? Math.atan2(iv.y, iv.x) : p.facing;
  var sticky = p.aimT > 0 ? p.aimUid : null;
  var best = chooseAimTarget(G.enemies, p.x, p.y, desired,
    W.range, AIM_ASSIST.rangedCone, sticky);
  if (!best) {
    p.aimTrackT = Math.max(0, (p.aimTrackT || 0) - dt);
    if (p.aimTrackT <= 0) p.aimTrackRef = null;
    return;
  }
  /* adesão: mira no ponto futuro do alvo em movimento (lead limitado),
     correção total limitada ao declarado em AIM_ASSIST */
  var dist = Math.hypot(best.x - p.x, best.y - p.y);
  var vx = best.anim ? Math.max(-330, Math.min(330, best.anim.velX)) : 0;
  var vy = best.anim ? Math.max(-330, Math.min(330, best.anim.velY)) : 0;
  var lead = (dist / Math.max(200, W.projSpeed || 640)) * AIM_ASSIST.leadFactor;
  var targetAng = Math.atan2(best.y + vy * lead - p.y,
                             best.x + vx * lead - p.x);
  var corr = Math.max(-AIM_ASSIST.rangedMaxCorrection,
    Math.min(AIM_ASSIST.rangedMaxCorrection, angleDiff(targetAng, desired)));
  var trackGoal = desired + corr;
  if (!p.aimTrackT || p.aimTrackT <= 0 || p.aimTrackAng === undefined)
    p.aimTrackAng = desired; /* nasce na direção pedida e adere */
  var diff = angleDiff(trackGoal, p.aimTrackAng);
  /* fricção: perto do alvo a mira desacelera (não passa do ponto) */
  var rate = 4.5 + 11 * Math.min(1, Math.abs(diff) / 0.5);
  var step = Math.max(-rate * dt, Math.min(rate * dt, diff));
  p.aimTrackAng += step;
  p.aimTrackRef = best;
  p.aimTrackT = 0.3;
  p.aimRef = best; p.aimUid = best.uid;
  p.aimT = Math.max(p.aimT || 0, 0.3);
  p.aimCorrection = angleDiff(p.aimTrackAng, desired);
}
function drawAimGuide() {
  var p = G.player;
  if ((!G.tempWeapon && p.weapon !== "estilingue") ||
      !p.aimTrackRef || p.aimTrackRef.dead ||
      !(p.aimTrackT > 0)) return;
  if (!(typeof attackHeld !== "undefined" && attackHeld) &&
      !(typeof PAD !== "undefined" && PAD.attackHeld) &&
      !(typeof keys !== "undefined" && (keys["j"] || keys[" "]))) return;
  var t = p.aimTrackRef;
  ctx.save();
  ctx.fillStyle = "rgba(87,199,184,.5)";
  for (var i = 1; i <= 7; i++) {
    var f = i / 8;
    var x = p.x + (t.x - p.x) * f, y = p.y - 10 + (t.y - 10 - p.y) * f;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* ---- contorno seletivo / silhueta legível por ameaça ---- */
function drawEntityOutline(e) {
  if (e.state === "corpse") return;
  var boss = e.type === "boss" || (e.type && e.type.indexOf("boss_") === 0);
  var special = boss || e.elite || e.type === "horn" ||
    e.type === "alien_commander" || e.type === "zombie_colossus";
  if (QUALITY.tier >= 2 && !special) return;
  var night = typeof sceneTime === "function" && sceneTime().id !== "dia";
  var cy = e.y - (e.alt || 0) - e.r * 0.55;
  ctx.fillStyle = "rgba(13,7,4," + (night ? 0.34 : 0.22) + ")";
  ctx.beginPath();
  ctx.ellipse(e.x, cy, e.r + 7, (e.r + 7) * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  if (special) {
    ctx.strokeStyle = boss ? "rgba(255,209,102,.75)"
      : e.elite ? "rgba(196,140,255,.7)" : "rgba(87,199,184,.7)";
    ctx.lineWidth = (boss ? 3.4 : 2.6) / Math.sqrt(CAMERA.zoom);
    if (e.type === "horn") ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 13, e.r + 11, (e.r + 11) * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

/* ---- sombras projetadas das luzes + oclusão simples ---- */
var CASTER_HEIGHT = {
  stall: 74, wall: 62, well: 78, tree: 118, crate: 52, barrel: 48,
  rock: 40, log: 34, cactus: 62, poste: 96, arvore_fundo: 150,
  arbusto: 38, cerca: 34, cogumelos: 22, pedras: 30
};
var TALL_OBSTACLES = { stall: 1, wall: 1, well: 1, tree: 1, log: 1 };
function lightOccluded(lx, ly, x, y, ignore) {
  var d = Math.hypot(x - lx, y - ly);
  var steps = Math.max(2, Math.floor(d / 56));
  for (var i = 1; i < steps; i++) {
    var f = i / steps;
    if (f < 0.12 || f > 0.9) continue;
    var px = lx + (x - lx) * f, py = ly + (y - ly) * f;
    for (var j = 0; j < obstacles.length; j++) {
      var o = obstacles[j];
      if (o === ignore || !TALL_OBSTACLES[o.type]) continue;
      if (px > o.x - 3 && px < o.x + o.w + 3 &&
          py > o.y - 3 && py < o.y + o.h + 3) return true;
    }
  }
  return false;
}
var shadowCasterPool = [], shadowCasters = [];
function drawProjectedShadows(sources) {
  if (!sources.length) return;
  var time = sceneTime();
  var strength = time.lightStrength;
  var maxSources = Math.min(sources.length,
    QUALITY.tier >= 2 ? 2 : QUALITY.tier === 1 ? 4 : 5);
  var cn = 0;
  function addCaster(x, y, w, h, ob) {
    var c = shadowCasterPool[cn] || (shadowCasterPool[cn] = {});
    c.x = x; c.y = y; c.w = w; c.h = h; c.ob = ob;
    shadowCasters[cn++] = c;
  }
  for (var oi = 0; oi < obstacles.length; oi++) {
    var o = obstacles[oi];
    if (o.type === "water") continue;
    if (o.x + o.w < RC.x - 80 || o.x > RC.x + camViewW() + 80 ||
        o.y + o.h < RC.y - 80 || o.y > RC.y + camViewH() + 80) continue;
    addCaster(o.x + o.w / 2, o.y + o.h, Math.max(o.w, 26),
      CASTER_HEIGHT[o.type] || 44, o);
  }
  var props = sceneProps();
  for (var pi = 0; pi < props.length; pi++) {
    var pr = props[pi];
    if (pr.x < RC.x - 120 || pr.x > RC.x + camViewW() + 120 ||
        pr.y < RC.y - 120 || pr.y > RC.y + camViewH() + 120) continue;
    addCaster(pr.x, pr.y + 4, pr.kind === "cerca" ? pr.w : 40,
      CASTER_HEIGHT[pr.kind] || 40, null);
  }
  if (!G.player.dead)
    addCaster(G.player.x, G.player.y + 16, 30, 52, null);
  if (G.npc.active)
    addCaster(G.npc.x, G.npc.y + 16, 30, 52, null);
  for (var ei = 0; ei < G.enemies.length; ei++) {
    var e = G.enemies[ei];
    if (e.dead || e.state === "spawn") continue;
    if (QUALITY.tier >= 2 && !(e.type === "boss" || e.elite ||
        (e.type && e.type.indexOf("boss_") === 0))) continue;
    if (e.x < RC.x - 90 || e.x > RC.x + camViewW() + 90 ||
        e.y < RC.y - 90 || e.y > RC.y + camViewH() + 90) continue;
    addCaster(e.x, e.y + e.r * 0.8, e.r * 1.7, 34 + e.r * 1.15, null);
  }
  var cap = QUALITY.tier >= 2 ? 30 : QUALITY.tier === 1 ? 48 : 68;
  if (cn > cap) cn = cap;
  ctx.save();
  for (var ci = 0; ci < cn; ci++) {
    var c = shadowCasters[ci];
    var best = null, bestScore = 0, bestD = 0;
    for (var li = 0; li < maxSources; li++) {
      var l0 = sources[li];
      var ddx = c.x - l0.x, ddy = c.y - l0.y, d2 = ddx * ddx + ddy * ddy;
      var maxD = l0.r * 1.18;
      if (d2 > maxD * maxD || d2 < 676) continue;
      var d0 = Math.sqrt(d2);
      var score = l0.strength * (1 - d0 / maxD);
      if (score > bestScore) { bestScore = score; best = l0; bestD = d0; }
    }
    if (!best) continue;
    var l = best, d = bestD;
    var dx = (c.x - l.x) / d, dy = (c.y - l.y) / d;
    var len = Math.max(16, Math.min(165,
      c.h * (0.5 + (d / Math.max(60, l.r)) * 0.95)));
    var occ = d > 130 && lightOccluded(l.x, l.y, c.x, c.y, c.ob);
    var alpha = 0.30 * strength * bestScore * (occ ? 0.22 : 1);
    if (time.id === "dia") alpha *= 0.4;
    if (alpha < 0.015) continue;
    var px = -dy, py = dx;
    var hw = c.w / 2, tw = hw * 0.34;
    var tipX = c.x + dx * len, tipY = c.y + dy * len * 0.62;
    ctx.fillStyle = time.id === "noite"
      ? "rgba(8,10,26," + alpha + ")" : "rgba(43,24,10," + alpha + ")";
    ctx.beginPath();
    ctx.moveTo(c.x - px * hw, c.y - py * hw * 0.4);
    ctx.lineTo(c.x + px * hw, c.y + py * hw * 0.4);
    ctx.lineTo(tipX + px * tw, tipY + py * tw * 0.4);
    ctx.lineTo(tipX - px * tw, tipY - py * tw * 0.4);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/* ---- reflexo das luzes no rio (cap. 2) ---- */
function drawRiverReflections(sources) {
  if (currentBiome !== 2 || QUALITY.tier >= 2) return;
  var time = sceneTime();
  ctx.save();
  ctx.beginPath();
  ctx.rect(728, 0, 144, 528); ctx.rect(728, 672, 144, WORLD.h - 672);
  ctx.clip();
  ctx.globalCompositeOperation = "lighter";
  var shown = 0;
  sources.forEach(function (l) {
    if (shown >= 6 || Math.abs(l.x - 800) > 360) return;
    shown++;
    var rx = Math.max(742, Math.min(858, l.x));
    var alpha = 0.20 * time.lightStrength * l.strength;
    ctx.globalAlpha = alpha;
    ctx.drawImage(lightSprite(l.rgb), rx - 26, l.y - 110, 52, 240);
    /* cintilação segmentada: a água quebra o reflexo */
    ctx.fillStyle = "rgba(" + l.rgb + ",.85)";
    for (var i = 0; i < 8; i++) {
      var yy = l.y - 92 + i * 27;
      var wob = Math.sin((G ? G.time : 0) * 3.1 + i * 1.9 + l.flicker) * 7;
      var ww = 30 - Math.abs(i - 3.5) * 4.4;
      ctx.globalAlpha = alpha * (0.5 + 0.5 * Math.abs(
        Math.sin((G ? G.time : 0) * 2.3 + i * 2.7 + l.flicker)));
      ctx.fillRect(rx - ww / 2 + wob, yy, ww, 4);
    }
  });
  /* coluna da lua (noite) / do sol baixo (entardecer) */
  if (time.id !== "dia") {
    var mx = time.id === "noite" ? 812 : 838;
    ctx.fillStyle = time.id === "noite" ? "rgba(240,226,200,.9)"
                                        : "rgba(255,150,80,.9)";
    for (var j = 0; j < 16; j++) {
      var my = RC.y + j * (view.h / 15) + Math.sin(j * 3.7) * 18;
      if (my > 520 && my < 680) continue; /* ponte */
      var mw = 22 + Math.sin(j * 5.1) * 9;
      ctx.globalAlpha = 0.10 + 0.07 * Math.abs(Math.sin(
        (G ? G.time : 0) * 1.8 + j * 2.2));
      ctx.fillRect(mx - mw / 2 + Math.sin((G ? G.time : 0) * 2 + j) * 5,
        my, mw, 4);
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

/* ---- relâmpago da tempestade (flash contido, respeita o toggle) ---- */
var LIGHTNING = { t: 0, max: 0.32, x: 0, y: 0, seed: 0 };
function triggerLightning(x, y) {
  LIGHTNING.t = LIGHTNING.max;
  LIGHTNING.x = x; LIGHTNING.y = y;
  LIGHTNING.seed = Math.random() * 100;
}
function updateLightning(dt) {
  if (LIGHTNING.t > 0) LIGHTNING.t = Math.max(0, LIGHTNING.t - dt);
}
function drawLightning() {
  if (LIGHTNING.t <= 0) return;
  var f = LIGHTNING.t / LIGHTNING.max; /* 1 → 0 */
  var env = SETTINGS.reducedFx ? f * 0.5
    : Math.min(1, (1 - f) * 5) * (0.55 + 0.45 * Math.abs(Math.sin(f * Math.PI * 2.2)));
  var flash = (SETTINGS.reducedFx ? 0.07 : 0.21) * env;
  ctx.fillStyle = "rgba(198,224,255," + flash + ")";
  ctx.fillRect(0, 0, view.w, view.h);
  var lScr2 = worldToScreen(LIGHTNING.x, LIGHTNING.y);
  var sx = lScr2.x, sy = lScr2.y;
  if (sx < -80 || sx > view.w + 80) return;
  var rng = rngFromSeed(Math.floor(LIGHTNING.seed * 997) + 13);
  var pts = [], cx = sx + 46, cy = -24;
  pts.push([cx, cy]);
  var segs = 9;
  for (var i = 1; i <= segs; i++) {
    var fr = i / segs;
    cx = sx + 46 * (1 - fr) + (rng() - 0.5) * 44 * (1 - fr * 0.6);
    cy = -24 + (sy + 24) * fr;
    pts.push([cx, cy]);
  }
  ctx.save();
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(140,200,255," + (0.4 * env) + ")";
  ctx.lineWidth = 8;
  ctx.beginPath(); pts.forEach(function (pt, pi) {
    if (pi === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
  }); ctx.stroke();
  ctx.strokeStyle = "rgba(240,250,255," + (0.92 * env) + ")";
  ctx.lineWidth = 3;
  ctx.beginPath(); pts.forEach(function (pt, pi) {
    if (pi === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
  }); ctx.stroke();
  ctx.restore();
}

/* ---- pixel nítido: dithering, paleta quantizada, grão, god rays ---- */
var ditherPattern = null, grainPattern = null;
function makeDitherPattern() {
  var bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  var c = document.createElement("canvas");
  c.width = 8; c.height = 8;
  var g = c.getContext("2d");
  g.fillStyle = "rgba(8,10,30,.62)";
  for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++)
    if (bayer[y % 4][x % 4] < 7) g.fillRect(x, y, 1, 1);
  return ctx.createPattern(c, "repeat");
}
function drawDither() {
  var time = sceneTime();
  if (time.id === "dia" || QUALITY.tier >= 2) return;
  if (!ditherPattern) ditherPattern = makeDitherPattern();
  ctx.save();
  ctx.globalAlpha = (time.id === "noite" ? 0.20 : 0.11) *
    (SETTINGS.reducedFx ? 0.7 : 1);
  ctx.fillStyle = ditherPattern;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.restore();
  ctx.globalAlpha = 1;
}
var atmoCache = null;
function drawAtmosphere() {
  /* tint do horário + paleta quantizada + dithering pré-renderizados
     por tamanho/clima: 1 blend de tela cheia em vez de 3 por quadro */
  var key = view.w + "x" + view.h + "|" + sceneTime().id + "|" +
    (SETTINGS.reducedFx ? "r" : "n") + "|" + QUALITY.tier;
  if (!atmoCache || atmoCache.key !== key) {
    var c = document.createElement("canvas");
    c.width = Math.max(2, view.w); c.height = Math.max(2, view.h);
    ctx = c.getContext("2d");
    try {
      ctx.fillStyle = sceneTime().screenTint;
      ctx.fillRect(0, 0, view.w, view.h);
      drawPaletteBands();
      ditherPattern = null; /* pattern nasce no ctx do cache */
      drawDither();
    } finally { /* mesmo com falha, ctx volta para a tela */
      ctx = mainCtx;
      ditherPattern = null;
    }
    atmoCache = { key: key, canvas: c };
  }
  ctx.drawImage(atmoCache.canvas, 0, 0, view.w, view.h);
}
function drawPaletteBands() {
  var pal = sceneTime().palette;
  if (!pal) return;
  var bands = pal.bands, bh = view.h / bands.length;
  ctx.save();
  for (var i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    ctx.fillRect(0, Math.floor(i * bh), view.w, Math.ceil(bh) + 1);
  }
  ctx.restore();
}
function drawGrain() {
  if (QUALITY.tier > 0 || SETTINGS.reducedFx) return;
  if (!grainPattern) {
    var c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    var g = c.getContext("2d");
    var img = g.createImageData(128, 128);
    for (var i = 0; i < img.data.length; i += 4) {
      var v = Math.random() > 0.5 ? 255 : 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 14;
    }
    g.putImageData(img, 0, 0);
    grainPattern = ctx.createPattern(c, "repeat");
  }
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.translate(-Math.floor(Math.random() * 128),
                -Math.floor(Math.random() * 128));
  ctx.fillStyle = grainPattern;
  ctx.fillRect(0, 0, view.w + 128, view.h + 128);
  ctx.restore();
  ctx.globalAlpha = 1;
}
var godRayGradCache = null;
function drawGodRays() {
  if (sceneTime().id !== "entardecer" || QUALITY.tier >= 2) return;
  var t = G ? G.time : 0;
  if (!godRayGradCache || godRayGradCache.h !== view.h) {
    var gg = ctx.createLinearGradient(0, 0, -view.h * 0.42, view.h);
    gg.addColorStop(0, "rgba(255,170,90,1)");
    gg.addColorStop(1, "rgba(255,140,70,0)");
    godRayGradCache = { h: view.h, grad: gg };
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = godRayGradCache.grad;
  var rays = QUALITY.tier === 1 ? 3 : 5;
  for (var i = 0; i < rays; i++) {
    var drift = Math.sin(t * 0.11 + i * 1.9) * 26;
    var x0 = view.w * (0.42 + i * 0.15) + drift;
    var wTop = 26 + i * 9, wBot = 90 + i * 22;
    ctx.globalAlpha = (SETTINGS.reducedFx ? 0.028 : 0.062) *
      (0.7 + 0.3 * Math.sin(t * 0.23 + i * 2.4));
    ctx.save();
    ctx.translate(x0, 0);
    ctx.beginPath();
    ctx.moveTo(-wTop / 2, -10);
    ctx.lineTo(wTop / 2, -10);
    ctx.lineTo(-view.h * 0.42 + wBot / 2, view.h + 10);
    ctx.lineTo(-view.h * 0.42 - wBot / 2, view.h + 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
function rodada2Snapshot() {
  return {
    camera: cameraSnapshot(),
    rope: { active: LASSO_ROPE.active, fade: LASSO_ROPE.fade,
      points: LASSO_ROPE.sim.pts.map(function (p) {
        return { x: Math.round(p.x), y: Math.round(p.y) }; }),
      seg: LASSO_ROPE.sim.seg },
    smears: SMEARS.length,
    grass: GRASS.tufts ? GRASS.tufts.length : 0,
    lightning: LIGHTNING.t,
    aimTrack: G && G.player.aimTrackRef
      ? { uid: G.player.aimTrackRef.uid, type: G.player.aimTrackRef.type,
          ang: G.player.aimTrackAng, correction: G.player.aimCorrection || 0 }
      : null,
    aimIndicator: SETTINGS.aimIndicator !== false
  };
}

