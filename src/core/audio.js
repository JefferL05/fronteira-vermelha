/* ---------------- Áudio (WebAudio, gerado) ---------------- */
/* Fase 6 — áudio original por código: SFX no barramento de efeitos,
   trilha/ambiência no de música; volumes separados e persistentes.
   Nada é criado nem toca antes da primeira interação (init é chamado
   por toque/tecla/clique). Sem nenhum arquivo ou som de terceiros. */
var AudioSys = {
  ctx: null, muted: false, musicVol: 0.7, sfxVol: 0.9,
  sfxGain: null, musicGain: null, ambGain: null, duck: 1,
  mood: null, pendingMood: null, musicTimer: null, step: 0, nextStepAt: 0,
  init: function () {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
      if (this.ctx) {
        /* compressor master: as camadas somam sem estourar no fone */
        var master = this.ctx.destination;
        if (this.ctx.createDynamicsCompressor) {
          var comp = this.ctx.createDynamicsCompressor();
          comp.threshold.value = -18; comp.ratio.value = 6;
          comp.attack.value = 0.003; comp.release.value = 0.24;
          comp.connect(this.ctx.destination); master = comp;
        }
        this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(master);
        this.musicGain = this.ctx.createGain(); this.musicGain.connect(master);
        this.ambGain = this.ctx.createGain(); this.ambGain.connect(master);
        this.applyVolumes(0.01);
        this.startAmbience();
        this.startMusicClock();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  applyVolumes: function (ramp) {
    if (!this.ctx) return;
    var t = this.ctx.currentTime, r = ramp || 0.25;
    var m = this.muted ? 0 : 1;
    this.sfxGain.gain.cancelScheduledValues(t);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol * m, t, r / 3);
    this.musicGain.gain.cancelScheduledValues(t);
    this.musicGain.gain.setTargetAtTime(this.musicVol * 0.9 * this.duck * m, t, r / 3);
    this.ambGain.gain.cancelScheduledValues(t);
    this.ambGain.gain.setTargetAtTime(this.musicVol * this.ambLevel() * this.duck * m, t, 0.8);
  },
  ambLevel: function () {
    return this.mood === "cap2" ? 0.16 : this.mood === "boss" ? 0.05 : 0.085;
  },
  setMuted: function (v) { this.muted = !!v; this.applyVolumes(0.15); },
  setVolumes: function (music, sfx) {
    if (typeof music === "number") this.musicVol = Math.max(0, Math.min(1, music));
    if (typeof sfx === "number") this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.applyVolumes(0.12);
  },
  /* ambiência: vento da praça / água do rio = ruído filtrado em loop,
     com o filtro respirando devagar (LFO). Volume baixo de propósito. */
  startAmbience: function () {
    var len = this.ctx.sampleRate * 2;
    var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { /* ruído marrom suave, sem chiado */
      var w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2;
    }
    var src = this.ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    var f = this.ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420;
    var lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07;
    var lfoG = this.ctx.createGain(); lfoG.gain.value = 180;
    lfo.connect(lfoG); lfoG.connect(f.frequency);
    src.connect(f); f.connect(this.ambGain);
    src.start(); lfo.start();
    this.ambFilter = f;
  },
  /* ---- trilha gerada: viola dedilhada + baixo + percussão seca ----
     Padrões de 16 colcheias por clima; troca só na virada do compasso,
     com mergulho de volume (crossfade simples). Notas em MIDI. */
  TRACKS: {
    menu: { bpm: 84,  bass: [45,0,0,52, 0,0,48,0, 43,0,0,50, 0,0,47,0],
      arp:  [69,0,72,76, 0,72,0,69, 67,0,71,74, 0,71,0,67], perc: 0.35 },
    cap1: { bpm: 104, bass: [45,0,45,0, 52,0,45,0, 43,0,43,0, 50,0,47,0],
      arp:  [69,72,76,72, 69,0,76,79, 67,71,74,71, 67,0,74,76], perc: 0.7 },
    cap2: { bpm: 78,  bass: [42,0,0,49, 0,0,45,0, 40,0,0,47, 0,0,44,0],
      arp:  [66,0,69,0, 73,0,69,0, 64,0,68,0, 71,0,68,0], perc: 0.3 },
    boss: { bpm: 128, bass: [45,45,0,45, 46,0,45,45, 45,45,0,48, 47,0,46,0],
      arp:  [69,0,68,0, 69,0,72,0, 69,0,68,0, 76,74,72,71], perc: 1 }
  },
  setMood: function (mood) {
    if (!this.TRACKS[mood] || mood === this.mood || mood === this.pendingMood) return;
    if (!this.mood) { this.mood = mood; this.applyVolumes(0.6); return; }
    this.pendingMood = mood;
  },
  startMusicClock: function () {
    var self = this;
    this.nextStepAt = this.ctx.currentTime + 0.1;
    this.musicTimer = setInterval(function () { self.scheduleMusic(); }, 90);
  },
  scheduleMusic: function () {
    if (!this.ctx || !this.mood) return;
    if (this.nextStepAt < this.ctx.currentTime - 0.3)
      this.nextStepAt = this.ctx.currentTime + 0.05; /* aba dormiu: sem rajada */
    var ahead = this.ctx.currentTime + 0.28;
    while (this.nextStepAt < ahead) {
      if (this.pendingMood && this.step % 16 === 0) {
        this.mood = this.pendingMood; this.pendingMood = null;
        if (this.ambFilter)
          this.ambFilter.frequency.setTargetAtTime(
            this.mood === "cap2" ? 900 : 420, this.ctx.currentTime, 1.2);
        this.applyVolumes(0.7); /* crossfade: novo clima entra suave */
      }
      var tr = this.TRACKS[this.mood];
      var stepDur = 60 / tr.bpm / 2;
      if (!this.muted && this.musicVol > 0.01)
        this.playStep(tr, this.step % 16, this.nextStepAt);
      this.step++;
      this.nextStepAt += stepDur;
    }
  },
  noteAt: function (midi, at, dur, type, vol, dest) {
    var o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(dest || this.musicGain);
    o.start(at); o.stop(at + dur + 0.05);
  },
  playStep: function (tr, i, at) {
    if (tr.bass[i]) this.noteAt(tr.bass[i], at, 0.42, "triangle", 0.16);
    if (tr.arp[i]) { /* viola: dois osciladores levemente desafinados */
      this.noteAt(tr.arp[i], at, 0.34, "triangle", 0.075);
      this.noteAt(tr.arp[i] + 12, at, 0.16, "sine", 0.022);
    }
    if (tr.perc > 0) {
      if (i % 8 === 0) this.drumAt(at, 110, 0.1 * tr.perc);       /* bumbo */
      if (i % 8 === 4) this.shakerAt(at, 1800, 0.045 * tr.perc);  /* caixa seca */
      if (i % 2 === 1) this.shakerAt(at, 5200, 0.016 * tr.perc);  /* chocalho */
    }
  },
  drumAt: function (at, freq, vol) {
    var o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(freq, at);
    o.frequency.exponentialRampToValueAtTime(42, at + 0.16);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    o.connect(g); g.connect(this.musicGain); o.start(at); o.stop(at + 0.2);
  },
  shakerAt: function (at, freq, vol) {
    if (!this.noiseBuf && this.ensureNoiseBuf) this.ensureNoiseBuf();
    if (!this.noiseBuf) return;
    var src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
    var f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    src.connect(f); f.connect(g); g.connect(this.musicGain);
    src.start(at); src.stop(at + 0.09);
  },
  /* ============================================================
     Sound design em camadas (método do reel de foley analisado):
     cada som é montado como TRANSIENTE (o estalo do contato) +
     CORPO (o peso/material) + CAUDA/TEXTURA (faísca, destroço,
     brilho), disparado no frame em que a ação toca. Servo/whoosh
     acompanha o movimento, metal pesado marca o contato, crackle
     elétrico + hum vestem a arma de energia. Tudo sintetizado por
     código (osciladores + ruído filtrado), nenhum sample.
     Regras do motor:
     - variação leve de pitch por camada (não repete igual);
     - teto de vozes simultâneas por qualidade, com prioridade
       (3 chefe/contato grande > 2 combate > 1 ambiente/UI);
       voz nova de prioridade alta rouba a mais fraca, nunca
       passa do teto — horda não estoura nem vira chiado;
     - ducking leve da música no impacto grande;
     - qualidade baixa corta caudas e reduz crackle;
     - "tremida e clarões" reduzidos também suaviza transientes.
     ============================================================ */
  voices: [], duckTimer: null, lastWindupAt: -9, lastObstacleAt: -9,
  voiceCap: function () {
    var tier = (typeof QUALITY !== "undefined" && QUALITY) ? QUALITY.tier : 0;
    return tier >= 2 ? 10 : tier === 1 ? 16 : 24;
  },
  softFx: function () {
    return !!(typeof SETTINGS !== "undefined" && SETTINGS && SETTINGS.reducedFx);
  },
  claimVoice: function (prio, dur) {
    if (!this.ctx) return null;
    var now = this.ctx.currentTime, cap = this.voiceCap();
    this.voices = this.voices.filter(function (v) { return v.end > now; });
    if (this.voices.length >= cap) {
      /* rouba a voz mais fraca (e mais antiga) se a nova importa mais */
      var weak = null;
      for (var i = 0; i < this.voices.length; i++)
        if (!weak || this.voices[i].prio < weak.prio) weak = this.voices[i];
      if (!weak || prio <= weak.prio) return null;
      weak.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
      this.voices.splice(this.voices.indexOf(weak), 1);
    }
    var voice = { prio: prio || 1, end: now + Math.max(0.05, dur || 0.2), nodes: [] };
    this.voices.push(voice);
    return voice;
  },
  duckMusic: function (depth, hold) {
    if (!this.ctx || this.muted) return;
    this.duck = Math.min(this.duck, depth);
    this.applyVolumes(0.05);
    var self = this;
    if (this.duckTimer) clearTimeout(this.duckTimer);
    this.duckTimer = setTimeout(function () {
      self.duck = 1; self.applyVolumes(0.45);
    }, Math.round((hold || 0.35) * 1000));
  },
  ensureNoiseBuf: function () {
    if (!this.ctx || this.noiseBuf) return this.noiseBuf;
    var len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var d = this.noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    return this.noiseBuf;
  },
  /* Uma camada. kind: osc | noise | metal | crackle | servo | hum | sub.
     role: transient | body | tail (cauda cai na qualidade baixa). */
  layer: function (L, prio, varyAmt) {
    if (!this.ctx || this.muted) return false;
    var tier = (typeof QUALITY !== "undefined" && QUALITY) ? QUALITY.tier : 0;
    if (L.role === "tail" && tier >= 2) return false;
    var voice = this.claimVoice(prio, (L.at || 0) + (L.dur || 0.2) + 0.1);
    if (!voice) return false;
    var soft = this.softFx();
    var vary = L.exact ? 1 : 1 + (Math.random() * 2 - 1) * (varyAmt === undefined ? 0.035 : varyAmt);
    var t = this.ctx.currentTime + (L.at || 0);
    var dur = Math.max(0.02, L.dur || 0.2);
    var vol = L.vol || 0.05;
    if (L.role === "transient" && soft) vol *= 0.55;
    var attack = Math.max(L.attack || 0.004, soft && L.role === "transient" ? 0.01 : 0.002);
    var dest = this.sfxGain || this.ctx.destination, self = this;
    function env(g, peak, at, d) {
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), at + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    }
    function osc(type, f, f2, peak, at, d) {
      var o = self.ctx.createOscillator(), g = self.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(Math.max(20, f * vary), at);
      if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2 * vary), at + d);
      env(g, peak, at, d);
      o.connect(g); g.connect(dest);
      o.start(at); o.stop(at + d + 0.05);
      voice.nodes.push(o);
    }
    function noiseBurst(ft, f, f2, q, peak, at, d) {
      if (!self.ensureNoiseBuf()) return;
      var src = self.ctx.createBufferSource(); src.buffer = self.noiseBuf;
      src.playbackRate.value = 0.8 + Math.random() * 0.5;
      var flt = self.ctx.createBiquadFilter();
      flt.type = ft || "bandpass";
      flt.frequency.setValueAtTime(Math.max(40, f * vary), at);
      if (f2) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f2 * vary), at + d);
      flt.Q.value = q || 0.9;
      var g = self.ctx.createGain();
      env(g, peak, at, d);
      src.connect(flt); flt.connect(g); g.connect(dest);
      src.start(at, Math.random() * 0.4); src.stop(at + d + 0.05);
      voice.nodes.push(src);
    }
    var f = L.f || 440, i;
    if (L.k === "osc") osc(L.type || "triangle", f, L.f2, vol, t, dur);
    else if (L.k === "noise") noiseBurst(L.ft, f, L.f2, L.q, vol, t, dur);
    else if (L.k === "sub") osc("sine", f, Math.max(24, f * 0.55), vol, t, dur);
    else if (L.k === "hum") { /* energia: fundamental + harmônico respirando */
      osc("sine", f, L.f2, vol, t, dur);
      osc("sine", f * 2.01, L.f2 ? L.f2 * 2.01 : null, vol * 0.45, t, dur * 0.9);
      osc("triangle", f * 3.02, null, vol * 0.16, t, dur * 0.7);
    } else if (L.k === "metal") { /* parciais inarmônicos = chapa/arma batendo */
      var parts = [1, 2.76, 5.4, 8.9], gains = [1, 0.55, 0.3, 0.16];
      var n = tier >= 2 ? 2 : tier === 1 ? 3 : 4;
      for (i = 0; i < n; i++)
        osc("sine", f * parts[i], f * parts[i] * 0.985, vol * gains[i], t,
          dur * (1 - i * 0.18));
      noiseBurst("highpass", 2600, null, 0.7, vol * 0.5, t, Math.min(0.05, dur));
    } else if (L.k === "crackle") { /* faísca/destroço: grãos curtos espalhados */
      var grains = Math.max(1, Math.round((L.n || 5) *
        (tier >= 2 ? 0.35 : tier === 1 ? 0.65 : 1) * (soft ? 0.6 : 1)));
      for (i = 0; i < grains; i++) {
        var at = t + Math.random() * dur;
        noiseBurst(L.ft || "highpass", (L.f || 3200) * (0.7 + Math.random() * 0.7),
          null, 0.8, vol * (0.5 + Math.random() * 0.7), at, 0.02 + Math.random() * 0.035);
      }
    } else if (L.k === "servo") { /* motorzinho: glide + chiado de engrenagem + clique */
      osc("square", f, L.f2 || f * 1.8, vol * 0.55, t, dur);
      osc("sawtooth", f * 2.02, (L.f2 || f * 1.8) * 2.02, vol * 0.22, t, dur);
      noiseBurst("bandpass", f * 4, (L.f2 || f * 1.8) * 4, 2.2, vol * 0.5, t, dur);
      noiseBurst("highpass", 2400, null, 0.7, vol * 0.7, t + dur * 0.92, 0.025);
    }
    return true;
  },
  /* Receita em camadas: [transiente, corpo, cauda]. prio 1..3. */
  layered: function (layers, prio, varyAmt) {
    if (!this.ctx || this.muted) return 0;
    var played = 0;
    for (var i = 0; i < layers.length; i++)
      if (this.layer(layers[i], prio || 1, varyAmt)) played++;
    return played;
  },
  /* material do alvo decide o contato: metal+faísca, madeira, carne */
  materialOf: function (type) {
    if (!type) return "flesh";
    var def = (typeof ENEMIES !== "undefined" && ENEMIES) ? ENEMIES[type] : null;
    if (def && def.shape === "machine") return "metal";
    if (def && def.shape === "ghost") return "ghost";
    if (type === "combat_robot" || type === "boss_imperador" ||
        type === "boss_tita" || type.indexOf("alien_") === 0 ||
        type.indexOf("zombie_") === 0) return "metal";
    if (type === "horn" || type === "slinger") return "wood";
    return "flesh";
  },
  uiClick: function () { /* clique de madeira/metal discreto */
    this.layered([
      { k: "noise", role: "transient", ft: "bandpass", f: 920, q: 6, dur: 0.035, vol: 0.045 },
      { k: "osc", role: "body", type: "triangle", f: 640, f2: 500, dur: 0.055, vol: 0.028 }
    ], 1);
  },
  uiHover: function () { /* roçar de madeira, quase sussurro (só mouse) */
    this.layered([
      { k: "noise", role: "transient", ft: "bandpass", f: 1500, q: 5, dur: 0.025, vol: 0.016 }
    ], 1);
  },
  uiConfirm: function () { /* confirmação: clique + nota dourada curta */
    this.layered([
      { k: "noise", role: "transient", ft: "bandpass", f: 920, q: 6, dur: 0.035, vol: 0.045 },
      { k: "osc", role: "body", type: "triangle", f: 660, f2: 880, dur: 0.11, vol: 0.034 },
      { k: "osc", role: "tail", type: "sine", f: 1320, dur: 0.09, vol: 0.016, at: 0.045 }
    ], 1);
  },
  uiBack: function () {
    this.layered([
      { k: "noise", role: "transient", ft: "bandpass", f: 640, q: 6, dur: 0.04, vol: 0.04 },
      { k: "osc", role: "body", type: "triangle", f: 470, f2: 350, dur: 0.07, vol: 0.026 }
    ], 1);
  },
  tone: function (freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    if (!this.claimVoice(1, dur)) return;
    var t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || "square"; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.06, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.sfxGain || this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    this.voices[this.voices.length - 1].nodes.push(o);
  },
  noiseBuf: null,
  noise: function (dur, vol, freq) {
    if (!this.ctx || this.muted || !this.ensureNoiseBuf()) return;
    if (!this.claimVoice(1, dur)) return;
    var t = this.ctx.currentTime;
    var src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
    src.playbackRate.value = Math.min(2.5, Math.max(0.5, 0.55 / Math.max(0.05, dur)));
    var f = this.ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq || 900;
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxGain || this.ctx.destination);
    src.start(t); src.stop(t + dur + 0.02);
    this.voices[this.voices.length - 1].nodes.push(src);
  },
  /* ---- combate: whoosh por arma, no frame do golpe ---- */
  swing: function (step) { /* facão: lâmina corta o ar, 3º pesa */
    var heavy = step === 2;
    this.layered([
      { k: "noise", role: "transient", ft: "highpass", f: 3400, dur: 0.03, vol: 0.016 },
      { k: "noise", role: "body", ft: "bandpass", q: 1.4,
        f: heavy ? 520 : step === 1 ? 820 : 700,
        f2: heavy ? 1500 : step === 1 ? 3000 : 2600,
        dur: heavy ? 0.2 : 0.14, vol: heavy ? 0.085 : 0.052 },
      heavy ? { k: "osc", role: "body", type: "triangle", f: 175, f2: 82, dur: 0.16, vol: 0.055 }
            : { k: "noise", role: "tail", ft: "bandpass", f: 1800, f2: 900, dur: 0.1, vol: 0.018, at: 0.05 }
    ], 2);
  },
  lasso: function () { /* corda girando: whoosh largo + rangido */
    this.layered([
      { k: "noise", role: "body", ft: "bandpass", q: 2, f: 620, f2: 1900, dur: 0.22, vol: 0.055 },
      { k: "osc", role: "body", type: "sine", f: 430, f2: 780, dur: 0.18, vol: 0.02 },
      { k: "noise", role: "tail", ft: "bandpass", f: 1500, f2: 800, dur: 0.12, vol: 0.02, at: 0.1 }
    ], 2);
  },
  shot: function () { /* estilingue: estalo da borracha + pedra voando */
    this.layered([
      { k: "noise", role: "transient", ft: "highpass", f: 2800, dur: 0.04, vol: 0.06 },
      { k: "noise", role: "body", ft: "bandpass", q: 1.6, f: 1700, f2: 650, dur: 0.11, vol: 0.045 },
      { k: "osc", role: "body", type: "square", f: 840, f2: 390, dur: 0.09, vol: 0.032 }
    ], 2);
  },
  hoe: function (step) { /* enxada: madeira pesada cortando, 3º é pancada */
    var heavy = step === 2;
    this.layered([
      { k: "noise", role: "body", ft: "bandpass", q: 1.1,
        f: heavy ? 380 : 520, f2: heavy ? 820 : 1150,
        dur: heavy ? 0.22 : 0.16, vol: heavy ? 0.09 : 0.058 },
      { k: "osc", role: "body", type: "triangle",
        f: heavy ? 125 : 170, f2: 68, dur: 0.18, vol: 0.06 },
      heavy ? { k: "crackle", role: "tail", ft: "lowpass", f: 700, n: 6, dur: 0.22, vol: 0.04, at: 0.04 }
            : { k: "noise", role: "tail", ft: "lowpass", f: 600, dur: 0.1, vol: 0.02, at: 0.06 }
    ], 2);
  },
  lastHitAt: 0,
  hit: function (type, step) { /* contato no frame em que acerta, por material */
    if (!this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    var boss = type === "boss" || (type && type.indexOf("boss_") === 0);
    var gap = boss || step === 2 ? 0.03 : 0.05; /* horda não vira metralhadora */
    if (now - this.lastHitAt < gap) return;
    this.lastHitAt = now;
    var mat = this.materialOf(type), heavy = step === 2 || boss;
    var base = boss ? 150 : (type === "brute" || type === "horn") ? 205 :
      (type === "wasp" || type === "carcara") ? 450 : 320;
    var layers;
    if (mat === "metal") layers = [
      { k: "metal", role: "transient", f: heavy ? 520 : 680, dur: heavy ? 0.24 : 0.16, vol: heavy ? 0.075 : 0.055 },
      { k: "osc", role: "body", type: "square", f: 240, f2: 115, dur: 0.1, vol: 0.04 },
      { k: "crackle", role: "tail", f: 3600, n: heavy ? 8 : 5, dur: 0.1, vol: 0.032, at: 0.01 }
    ];
    else if (mat === "wood") layers = [
      { k: "noise", role: "transient", ft: "bandpass", f: 390, q: 7, dur: 0.07, vol: 0.1 },
      { k: "osc", role: "body", type: "triangle", f: 195, f2: 92, dur: 0.12, vol: 0.07 },
      { k: "crackle", role: "tail", ft: "bandpass", f: 1100, n: 4, dur: 0.09, vol: 0.03, at: 0.02 }
    ];
    else if (mat === "ghost") layers = [
      { k: "osc", role: "transient", type: "sine", f: 920, f2: 460, dur: 0.14, vol: 0.045 },
      { k: "hum", role: "body", f: 440, f2: 330, dur: 0.18, vol: 0.03 }
    ];
    else layers = [ /* carne: impacto surdo, sem brilho */
      { k: "noise", role: "transient", ft: "lowpass", f: 520, dur: 0.06, vol: 0.09 },
      { k: "osc", role: "body", type: "sine", f: base, f2: base * 0.45,
        dur: heavy ? 0.16 : 0.11, vol: heavy ? 0.11 : 0.085 },
      { k: "noise", role: "tail", ft: "lowpass", f: 320, dur: 0.12, vol: 0.035, at: 0.03 }
    ];
    if (heavy) layers.push({ k: "sub", role: "body", f: 82, dur: 0.18, vol: 0.07 });
    this.layered(layers, boss ? 3 : 2);
    if (step === 2) this.duckMusic(0.82, 0.22);
  },
  hitObstacle: function (type) { /* cenário também tem material */
    if (!this.ctx || this.muted) return;
    var now = this.ctx.currentTime;
    if (now - this.lastObstacleAt < 0.07) return;
    this.lastObstacleAt = now;
    var wood = { crate: 1, stall: 1, log: 1, tree: 1, root: 1, cactus: 1 };
    var metal = { machine: 1, depot: 1, barrel: 1, crystal: 1 };
    if (metal[type]) this.layered([
      { k: "metal", role: "transient", f: type === "crystal" ? 1180 : 560, dur: 0.2, vol: 0.05 },
      { k: "crackle", role: "tail", f: 3400, n: 4, dur: 0.08, vol: 0.025 }
    ], 2);
    else if (wood[type]) this.layered([
      { k: "noise", role: "transient", ft: "bandpass", f: 360, q: 6, dur: 0.08, vol: 0.085 },
      { k: "osc", role: "body", type: "triangle", f: 175, f2: 88, dur: 0.12, vol: 0.055 },
      { k: "crackle", role: "tail", ft: "bandpass", f: 1000, n: 4, dur: 0.09, vol: 0.028 }
    ], 2);
    else this.layered([ /* pedra/muro/gelo */
      { k: "noise", role: "transient", ft: "bandpass", f: 750, q: 3, dur: 0.06, vol: 0.07 },
      { k: "osc", role: "body", type: "triangle", f: 140, f2: 75, dur: 0.13, vol: 0.06 },
      { k: "crackle", role: "tail", ft: "highpass", f: 2200, n: 5, dur: 0.1, vol: 0.03 }
    ], 2);
  },
  crit: function () { /* camada extra por cima do contato */
    this.layered([
      { k: "metal", role: "transient", f: 1560, dur: 0.18, vol: 0.045 },
      { k: "osc", role: "body", type: "square", f: 1320, f2: 1760, dur: 0.1, vol: 0.04 },
      { k: "crackle", role: "tail", f: 4200, n: 6, dur: 0.09, vol: 0.03 }
    ], 3);
  },
  hurt: function () { /* transiente claro, contido pelo compressor */
    this.layered([
      { k: "noise", role: "transient", ft: "highpass", f: 2100, dur: 0.035, vol: 0.065 },
      { k: "osc", role: "body", type: "sawtooth", f: 225, f2: 108, dur: 0.17, vol: 0.075 },
      { k: "sub", role: "body", f: 72, dur: 0.14, vol: 0.05 }
    ], 3);
    this.duckMusic(0.8, 0.25);
  },
  shieldHit: function () {
    this.layered([
      { k: "metal", role: "transient", f: 980, dur: 0.16, vol: 0.04 },
      { k: "hum", role: "body", f: 494, f2: 370, dur: 0.16, vol: 0.032 }
    ], 3);
  },
  dodge: function () { /* tecido/vento da esquiva */
    this.layered([
      { k: "noise", role: "body", ft: "bandpass", q: 1.2, f: 950, f2: 380, dur: 0.2, vol: 0.045 },
      { k: "noise", role: "tail", ft: "bandpass", f: 520, f2: 300, dur: 0.16, vol: 0.02, at: 0.06 }
    ], 2);
  },
  die: function (type) { /* morte pelo material do bicho */
    var boss = type === "boss" || (type && type.indexOf("boss_") === 0);
    var mat = this.materialOf(type);
    if (boss) {
      this.layered([
        { k: "osc", role: "body", type: "sawtooth", f: 112, f2: 38, dur: 0.85, vol: 0.11 },
        { k: "sub", role: "body", f: 54, dur: 0.7, vol: 0.12 },
        { k: "noise", role: "tail", ft: "lowpass", f: 420, f2: 120, dur: 0.7, vol: 0.07, at: 0.05 },
        { k: "crackle", role: "tail", ft: "lowpass", f: 800, n: 10, dur: 0.5, vol: 0.045, at: 0.08 }
      ], 3);
      this.duckMusic(0.55, 0.6);
    } else if (mat === "metal") this.layered([
      { k: "servo", role: "body", f: 520, f2: 72, dur: 0.42, vol: 0.05 },
      { k: "metal", role: "transient", f: 470, dur: 0.3, vol: 0.06, at: 0.05 },
      { k: "crackle", role: "tail", f: 3300, n: 8, dur: 0.3, vol: 0.035, at: 0.04 },
      { k: "noise", role: "tail", ft: "lowpass", f: 380, dur: 0.3, vol: 0.04, at: 0.1 }
    ], 2);
    else if (type === "brute" || type === "horn") this.layered([
      { k: "osc", role: "body", type: "sawtooth", f: 152, f2: 54, dur: 0.36, vol: 0.08 },
      { k: "noise", role: "tail", ft: "lowpass", f: 330, dur: 0.26, vol: 0.055, at: 0.04 }
    ], 2);
    else if (type === "wasp" || type === "carcara") this.layered([
      { k: "osc", role: "body", type: "square", f: 980, f2: 235, dur: 0.19, vol: 0.04 },
      { k: "noise", role: "tail", ft: "bandpass", f: 1600, f2: 700, dur: 0.14, vol: 0.025 }
    ], 2);
    else this.layered([
      { k: "osc", role: "body", type: "square", f: 620, f2: 175, dur: 0.17, vol: 0.045 },
      { k: "noise", role: "tail", ft: "lowpass", f: 420, dur: 0.14, vol: 0.035, at: 0.03 }
    ], 2);
  },
  /* ---- armas temporárias ---- */
  tempDrop: function (id) { /* caiu no mapa: brilho + hum de energia */
    this.layered([
      { k: "osc", role: "body", type: "triangle", f: 587, f2: 880, dur: 0.17, vol: 0.055, exact: true },
      { k: "osc", role: "body", type: "triangle", f: 880, f2: 1174, dur: 0.2, vol: 0.05, at: 0.11, exact: true },
      { k: "hum", role: "tail", f: id === "total" ? 110 : 220, dur: 0.4, vol: 0.03, at: 0.05 }
    ], 2, 0);
  },
  tempEquip: function (id) { /* pegou: carga subindo (servo/hum) */
    this.layered([
      { k: "servo", role: "body", f: 300, f2: id === "total" ? 620 : 880, dur: 0.24, vol: 0.045 },
      { k: "osc", role: "body", type: "square", f: 440, f2: 880, dur: 0.15, vol: 0.04, exact: true },
      { k: "osc", role: "tail", type: "square", f: 880, f2: 1320, dur: 0.18, vol: 0.035, at: 0.09, exact: true },
      { k: "crackle", role: "tail", f: 3800, n: 5, dur: 0.16, vol: 0.025, at: 0.06 }
    ], 3, 0);
  },
  tempExpire: function () { /* acabou: energia desligando */
    this.layered([
      { k: "servo", role: "body", f: 660, f2: 240, dur: 0.26, vol: 0.04 },
      { k: "osc", role: "body", type: "triangle", f: 660, f2: 392, dur: 0.17, vol: 0.04, exact: true }
    ], 2, 0);
  },
  laserTick: function () { /* feixe contínuo: hum + crackle sobrepostos */
    var soft = this.softFx();
    this.layered([
      { k: "hum", role: "body", f: 590, f2: 660, dur: 0.24, vol: soft ? 0.016 : 0.028 },
      { k: "osc", role: "body", type: "sawtooth", f: 1180, f2: 1470, dur: 0.2, vol: soft ? 0.012 : 0.022 },
      { k: "crackle", role: "tail", f: 3600, n: 4, dur: 0.18, vol: 0.016 }
    ], 2);
  },
  shockArc: function (jumps) { /* arco saltando: um estalo por salto, no tempo do salto */
    var layers = [
      { k: "noise", role: "transient", ft: "highpass", f: 3000, dur: 0.05, vol: 0.08 },
      { k: "osc", role: "body", type: "square", f: 1420, f2: 260, dur: 0.2, vol: 0.04 },
      { k: "hum", role: "tail", f: 120, dur: 0.3, vol: 0.035, at: 0.03 }
    ];
    var n = Math.max(1, Math.min(6, jumps || 1));
    for (var i = 0; i < n; i++)
      layers.push({ k: "crackle", role: "tail", f: 3800, n: 3,
        dur: 0.05, vol: 0.045 * (1 - i * 0.11), at: i * 0.045 });
    this.layered(layers, 3);
  },
  grenadeLaunch: function (total) { /* thump do tubo + assobio do voo */
    this.layered([
      { k: "noise", role: "transient", ft: "lowpass", f: 900, dur: 0.09, vol: 0.08 },
      { k: "osc", role: "body", type: "triangle",
        f: total ? 180 : 320, f2: total ? 68 : 140, dur: 0.24, vol: 0.07 },
      { k: "osc", role: "tail", type: "sine",
        f: total ? 420 : 560, f2: total ? 980 : 1450, dur: 0.5, vol: 0.022, at: 0.06 }
    ], 3);
  },
  explosion: function (intensity) { /* sub + corpo + destroços, ducking */
    var k = intensity || 1;
    this.layered([
      { k: "noise", role: "transient", ft: "highpass", f: 2400, dur: 0.05, vol: 0.07 * k },
      { k: "noise", role: "body", ft: "lowpass", f: 950, f2: 130, dur: 0.46 * k, vol: 0.15 * k },
      { k: "sub", role: "body", f: 60, dur: 0.52 * k, vol: 0.15 * k },
      { k: "crackle", role: "tail", ft: "lowpass", f: 900, n: 9, dur: 0.45, vol: 0.05, at: 0.06 },
      { k: "metal", role: "tail", f: 390, dur: 0.35, vol: 0.035, at: 0.04 }
    ], 3);
    this.duckMusic(k > 1.1 ? 0.45 : 0.58, 0.55);
  },
  grenadeBlast: function (total) { this.explosion(total ? 1.3 : 1); },
  slam: function () {
    this.layered([
      { k: "noise", role: "transient", ft: "lowpass", f: 700, dur: 0.07, vol: 0.09 },
      { k: "sub", role: "body", f: 57, dur: 0.34, vol: 0.13 },
      { k: "crackle", role: "tail", ft: "lowpass", f: 750, n: 7, dur: 0.3, vol: 0.045, at: 0.04 }
    ], 3);
    this.duckMusic(0.72, 0.35);
  },
  /* ---- inimigos e chefes ---- */
  servoCue: function () { this.layered([
    { k: "servo", role: "body", f: 420, f2: 760, dur: 0.16, vol: 0.04 } ], 1); },
  windupCue: function (e) { /* preparo: tensão subindo até o golpe */
    if (!this.ctx || this.muted || !e) return;
    var now = this.ctx.currentTime;
    if (now - this.lastWindupAt < 0.09) return; /* horda preparando junta não vira coro */
    var vol = 0.03, prio = 1;
    if (typeof G !== "undefined" && G && G.player) {
      var d = Math.hypot(e.x - G.player.x, e.y - G.player.y);
      if (d > 760) return;
      vol = 0.012 + 0.026 * Math.max(0, 1 - d / 760);
    }
    var boss = e.type === "boss" || (e.type && e.type.indexOf("boss_") === 0);
    if (boss) { vol = Math.max(vol, 0.045); prio = 3; }
    this.lastWindupAt = now;
    var dur = Math.max(0.22, Math.min(0.75, e.windupMax || 0.5));
    var mat = this.materialOf(e.type);
    var layers = [
      { k: "osc", role: "body", type: "sawtooth",
        f: boss ? 92 : 185, f2: boss ? 210 : 430, dur: dur, vol: vol }
    ];
    if (mat === "metal") layers.push(
      { k: "servo", role: "body", f: 340, f2: 690, dur: dur * 0.9, vol: vol * 0.9 });
    else if (mat === "ghost") layers.push(
      { k: "hum", role: "body", f: 523, f2: 784, dur: dur, vol: vol * 0.8 });
    this.layered(layers, prio);
  },
  supremeCharge: function (prep) { /* carga da suprema: riser + hum + faísca */
    var dur = Math.max(0.5, Math.min(1.4, prep || 1.1));
    this.layered([
      { k: "osc", role: "body", type: "sawtooth", f: 68, f2: 196, dur: dur, vol: 0.085 },
      { k: "hum", role: "body", f: 98, f2: 147, dur: dur, vol: 0.05 },
      { k: "crackle", role: "tail", f: 3000, n: 7, dur: dur * 0.8, vol: 0.03, at: dur * 0.15 }
    ], 3);
    this.duckMusic(0.68, dur);
  },
  supremeRelease: function () { /* descarga: rugido + arco + sub */
    this.roar();
    this.layered([
      { k: "crackle", role: "transient", f: 3400, n: 9, dur: 0.22, vol: 0.05 },
      { k: "sub", role: "body", f: 50, dur: 0.6, vol: 0.12 }
    ], 3);
    this.duckMusic(0.5, 0.6);
  },
  roar: function () {
    this.layered([
      { k: "osc", role: "body", type: "sawtooth", f: 86, f2: 52, dur: 0.72, vol: 0.115 },
      { k: "sub", role: "body", f: 46, dur: 0.6, vol: 0.07 },
      { k: "noise", role: "tail", ft: "lowpass", f: 300, dur: 0.55, vol: 0.05, at: 0.05 }
    ], 3);
  },
  titanRoar: function () {
    this.layered([
      { k: "osc", role: "body", type: "sawtooth", f: 73, f2: 40, dur: 0.95, vol: 0.12 },
      { k: "sub", role: "body", f: 42, dur: 0.8, vol: 0.1 },
      { k: "noise", role: "tail", ft: "lowpass", f: 340, dur: 0.7, vol: 0.06, at: 0.05 },
      { k: "crackle", role: "tail", ft: "lowpass", f: 700, n: 6, dur: 0.5, vol: 0.04, at: 0.1 }
    ], 3);
    this.duckMusic(0.62, 0.6);
  },
  grunt: function () { this.layered([
    { k: "osc", role: "body", type: "sawtooth", f: 116, f2: 70, dur: 0.3, vol: 0.065 },
    { k: "noise", role: "tail", ft: "lowpass", f: 380, dur: 0.2, vol: 0.03, at: 0.03 } ], 1); },
  bark: function () { this.layered([
    { k: "osc", role: "body", type: "square", f: 460, f2: 300, dur: 0.07, vol: 0.04 },
    { k: "osc", role: "body", type: "square", f: 525, f2: 320, dur: 0.07, vol: 0.04, at: 0.085 },
    { k: "noise", role: "transient", ft: "bandpass", f: 1200, dur: 0.03, vol: 0.03 } ], 1); },
  zombie: function () { this.layered([
    { k: "osc", role: "body", type: "sawtooth", f: 98, f2: 60, dur: 0.42, vol: 0.05 },
    { k: "servo", role: "tail", f: 260, f2: 180, dur: 0.3, vol: 0.028, at: 0.05 },
    { k: "noise", role: "tail", ft: "bandpass", f: 900, dur: 0.22, vol: 0.03 } ], 1); },
  screech: function () { this.layered([
    { k: "osc", role: "body", type: "sawtooth", f: 1480, f2: 820, dur: 0.28, vol: 0.04 },
    { k: "noise", role: "tail", ft: "bandpass", f: 2400, f2: 1200, dur: 0.2, vol: 0.028 } ], 1); },
  sting: function () { this.layered([
    { k: "osc", role: "body", type: "square", f: 920, f2: 620, dur: 0.08, vol: 0.03 },
    { k: "noise", role: "transient", ft: "highpass", f: 3200, dur: 0.03, vol: 0.025 } ], 1); },
  squeal: function () { this.layered([
    { k: "osc", role: "body", type: "sawtooth", f: 740, f2: 980, dur: 0.22, vol: 0.045 },
    { k: "noise", role: "tail", ft: "bandpass", f: 1800, dur: 0.14, vol: 0.02 } ], 1); },
  sling: function () { this.layered([
    { k: "noise", role: "body", ft: "bandpass", q: 1.6, f: 2100, f2: 900, dur: 0.15, vol: 0.05 } ], 1); },
  horn: function () { var s = this; [196, 262, 330].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "triangle", f: f, dur: 0.36,
      vol: 0.085, at: i * 0.12, exact: true },
      { k: "hum", role: "tail", f: f / 2, dur: 0.3, vol: 0.03, at: i * 0.12, exact: true }], 2, 0);
  }); },
  shout: function () { this.layered([
    { k: "osc", role: "body", type: "sawtooth", f: 340, f2: 620, dur: 0.34, vol: 0.1 },
    { k: "noise", role: "body", ft: "bandpass", f: 800, f2: 1400, dur: 0.3, vol: 0.055 },
    { k: "sub", role: "tail", f: 90, dur: 0.3, vol: 0.05 } ], 3); this.duckMusic(0.75, 0.35); },
  boitata: function () { this.layered([
    { k: "noise", role: "body", ft: "bandpass", f: 1500, f2: 700, dur: 0.72, vol: 0.07 },
    { k: "osc", role: "body", type: "sawtooth", f: 92, f2: 57, dur: 0.72, vol: 0.09 },
    { k: "crackle", role: "tail", ft: "bandpass", f: 1800, n: 8, dur: 0.6, vol: 0.035 } ], 2); },
  king: function () { var s = this; [1180, 880, 1320].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "sawtooth", f: f, f2: f * 0.62,
      dur: 0.25, vol: 0.048, at: i * 0.11, exact: true }], 2, 0); }); },
  emperor: function () { var s = this; [196, 262, 330, 392, 523].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "square", f: f, dur: 0.3,
      vol: 0.048, at: i * 0.12, exact: true },
      { k: "hum", role: "tail", f: f, dur: 0.34, vol: 0.028, at: i * 0.12, exact: true }], 3, 0); }); },
  commander: function () { var s = this; [262, 262, 392, 523].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "square", f: f, dur: 0.27,
      vol: 0.048, at: i * 0.13, exact: true },
      { k: "servo", role: "tail", f: 380, f2: 560, dur: 0.14, vol: 0.022, at: i * 0.13 }], 3, 0); }); },
  bullSplit: function () { var s = this; [392, 523, 659].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "triangle", f: f, dur: 0.19,
      vol: 0.058, at: i * 0.07, exact: true }], 2, 0); });
    s.layered([{ k: "noise", role: "tail", ft: "lowpass", f: 700, dur: 0.3, vol: 0.05 }], 2); },
  /* ---- eventos: portal/invasão com hum + glitch ---- */
  portalOpen: function () { var s = this;
    [196, 294, 440, 587].forEach(function (f, i) {
      s.layered([{ k: "osc", role: "body", type: "sawtooth", f: f, f2: f * 1.5,
        dur: 0.36, vol: 0.042, at: i * 0.095, exact: true }], 3, 0); });
    this.layered([
      { k: "hum", role: "body", f: 98, f2: 147, dur: 0.85, vol: 0.05 },
      { k: "noise", role: "body", ft: "bandpass", q: 2, f: 500, f2: 2600, dur: 0.6, vol: 0.05 },
      { k: "crackle", role: "tail", f: 3400, n: 9, dur: 0.55, vol: 0.032, at: 0.1 } ], 3);
    this.duckMusic(0.7, 0.7); },
  portalClose: function () { var s = this;
    [587, 440, 294, 196].forEach(function (f, i) {
      s.layered([{ k: "osc", role: "body", type: "sawtooth", f: f, f2: f * 0.66,
        dur: 0.32, vol: 0.042, at: i * 0.09, exact: true }], 3, 0); });
    this.layered([
      { k: "hum", role: "body", f: 147, f2: 82, dur: 0.7, vol: 0.045 },
      { k: "noise", role: "body", ft: "bandpass", q: 2, f: 2200, f2: 420, dur: 0.5, vol: 0.05 },
      { k: "crackle", role: "tail", f: 3000, n: 7, dur: 0.4, vol: 0.03, at: 0.08 } ], 3); },
  discharge: function () { this.layered([
    { k: "crackle", role: "transient", f: 3600, n: 10, dur: 0.24, vol: 0.05 },
    { k: "osc", role: "body", type: "square", f: 1240, f2: 235, dur: 0.24, vol: 0.038 },
    { k: "hum", role: "tail", f: 130, f2: 90, dur: 0.35, vol: 0.04 } ], 3); },
  plasma: function () { this.layered([
    { k: "osc", role: "body", type: "sawtooth", f: 980, f2: 320, dur: 0.16, vol: 0.04 },
    { k: "hum", role: "tail", f: 490, f2: 300, dur: 0.18, vol: 0.028 },
    { k: "crackle", role: "tail", f: 3400, n: 3, dur: 0.1, vol: 0.022 } ], 1); },
  spark: function () { this.layered([
    { k: "crackle", role: "transient", f: 3600, n: 4, dur: 0.08, vol: 0.04 } ], 1); },
  coreHit: function () { this.layered([
    { k: "metal", role: "transient", f: 820, dur: 0.18, vol: 0.05 },
    { k: "hum", role: "body", f: 330, f2: 247, dur: 0.16, vol: 0.035 },
    { k: "crackle", role: "tail", f: 3800, n: 5, dur: 0.1, vol: 0.03 } ], 2); },
  capsule: function () { this.layered([
    { k: "noise", role: "body", ft: "lowpass", f: 650, f2: 180, dur: 0.42, vol: 0.1 },
    { k: "osc", role: "body", type: "triangle", f: 92, f2: 46, dur: 0.42, vol: 0.1 },
    { k: "metal", role: "tail", f: 440, dur: 0.3, vol: 0.04, at: 0.05 } ], 3); this.duckMusic(0.7, 0.45); },
  shipPass: function () { this.layered([
    { k: "noise", role: "body", ft: "bandpass", q: 1.4, f: 380, f2: 820, dur: 1.25, vol: 0.045 },
    { k: "hum", role: "body", f: 140, f2: 212, dur: 1.15, vol: 0.042 },
    { k: "servo", role: "tail", f: 300, f2: 470, dur: 0.7, vol: 0.024, at: 0.2 } ], 2); },
  eventAlert: function () { var s = this; [392, 392, 587].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "square", f: f, dur: 0.17,
      vol: 0.044, at: i * 0.12, exact: true }], 2, 0); });
    s.layered([{ k: "hum", role: "tail", f: 196, dur: 0.5, vol: 0.03, at: 0.1 }], 2); },
  thunder: function () { this.layered([
    { k: "crackle", role: "transient", ft: "highpass", f: 2800, n: 6, dur: 0.12, vol: 0.05 },
    { k: "noise", role: "body", ft: "lowpass", f: 620, f2: 140, dur: 0.55, vol: 0.105 },
    { k: "sub", role: "body", f: 64, dur: 0.5, vol: 0.09 } ], 3); this.duckMusic(0.68, 0.5); },
  meteor: function () { this.layered([
    { k: "noise", role: "body", ft: "bandpass", q: 1.5, f: 1400, f2: 300, dur: 0.36, vol: 0.085 },
    { k: "osc", role: "body", type: "sawtooth", f: 185, f2: 52, dur: 0.34, vol: 0.055 },
    { k: "crackle", role: "tail", ft: "bandpass", f: 1600, n: 6, dur: 0.28, vol: 0.035 } ], 2); },
  wind: function (strong) { this.layered([
    { k: "noise", role: "body", ft: "bandpass", q: 0.8,
      f: strong ? 420 : 620, f2: strong ? 760 : 480,
      dur: strong ? 1.15 : 0.85, vol: strong ? 0.07 : 0.046 } ], 1); },
  /* ---- coleta, relíquia, baú, descanso, UI ---- */
  coin: function () { this.layered([
    { k: "osc", role: "body", type: "square", f: 1180, dur: 0.09, vol: 0.033, exact: true },
    { k: "osc", role: "body", type: "square", f: 1560, dur: 0.13, vol: 0.028, at: 0.055, exact: true },
    { k: "metal", role: "tail", f: 2340, dur: 0.14, vol: 0.014, at: 0.02, exact: true } ], 1, 0); },
  pickupHeal: function () { this.layered([
    { k: "osc", role: "body", type: "triangle", f: 659, dur: 0.17, vol: 0.055, exact: true },
    { k: "osc", role: "body", type: "triangle", f: 880, dur: 0.2, vol: 0.05, at: 0.08, exact: true },
    { k: "hum", role: "tail", f: 440, dur: 0.35, vol: 0.026, at: 0.04, exact: true } ], 2, 0); },
  relic: function () { /* cerimonial: sino + harmônicos + brilho */
    var s = this; [523, 659, 784].forEach(function (f, i) {
      s.layered([{ k: "osc", role: "body", type: "triangle", f: f, dur: 0.26,
        vol: 0.065, at: i * 0.09, exact: true }], 3, 0); });
    this.layered([
      { k: "hum", role: "body", f: 261, dur: 0.65, vol: 0.04, exact: true },
      { k: "metal", role: "tail", f: 1568, dur: 0.4, vol: 0.022, at: 0.18, exact: true },
      { k: "crackle", role: "tail", f: 4200, n: 5, dur: 0.3, vol: 0.018, at: 0.12 } ], 3, 0); },
  bless: function () { var s = this; [659, 784, 988].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "sine", f: f, dur: 0.28,
      vol: 0.075, at: i * 0.1, exact: true }], 2, 0); });
    s.layered([{ k: "hum", role: "tail", f: 329, dur: 0.55, vol: 0.032, exact: true }], 2, 0); },
  buy: function () { var s = this; [880, 1174, 1568].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "square", f: f, dur: 0.15,
      vol: 0.038, at: i * 0.065, exact: true }], 2, 0); });
    s.layered([{ k: "metal", role: "tail", f: 1760, dur: 0.2, vol: 0.02, at: 0.1, exact: true }], 2, 0); },
  chestCue: function () { /* baú/caixa: madeira rangendo + fecho de metal */
    this.layered([
      { k: "osc", role: "body", type: "sawtooth", f: 145, f2: 88, dur: 0.34, vol: 0.035 },
      { k: "noise", role: "body", ft: "bandpass", q: 4, f: 720, f2: 480, dur: 0.3, vol: 0.04 },
      { k: "metal", role: "transient", f: 880, dur: 0.2, vol: 0.045, at: 0.3 },
      { k: "osc", role: "tail", type: "triangle", f: 1046, dur: 0.24, vol: 0.04, at: 0.38, exact: true },
      { k: "crackle", role: "tail", f: 4000, n: 5, dur: 0.25, vol: 0.02, at: 0.4 } ], 2, 0); },
  restCue: function () { /* fogueira do descanso: estalo de lenha + acorde macio */
    this.layered([
      { k: "noise", role: "body", ft: "lowpass", f: 420, dur: 1.3, vol: 0.028 },
      { k: "crackle", role: "tail", ft: "bandpass", f: 1400, n: 11, dur: 1.2, vol: 0.026 },
      { k: "osc", role: "body", type: "triangle", f: 392, dur: 0.7, vol: 0.04, exact: true },
      { k: "osc", role: "body", type: "triangle", f: 523, dur: 0.7, vol: 0.032, at: 0.14, exact: true } ], 2, 0); },
  talk: function () { this.layered([
    { k: "noise", role: "transient", ft: "bandpass", f: 800, q: 5, dur: 0.03, vol: 0.03 },
    { k: "osc", role: "body", type: "triangle", f: 660, dur: 0.075, vol: 0.042 } ], 1); },
  denied: function () { this.layered([
    { k: "osc", role: "body", type: "square", f: 196, f2: 147, dur: 0.18, vol: 0.048 },
    { k: "noise", role: "tail", ft: "lowpass", f: 380, dur: 0.1, vol: 0.03 } ], 2); },
  mapPick: function () { var s = this; [523, 784].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "triangle", f: f, dur: 0.17,
      vol: 0.058, at: i * 0.08, exact: true }], 2, 0); }); },
  objective: function () { var s = this; [659, 880, 1046].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "triangle", f: f, dur: 0.21,
      vol: 0.065, at: i * 0.095, exact: true }], 2, 0); });
    s.layered([{ k: "metal", role: "tail", f: 2093, dur: 0.25, vol: 0.018, at: 0.19, exact: true }], 2, 0); },
  win: function () { var s = this; [392, 523, 659, 784].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "triangle", f: f, dur: 0.32,
      vol: 0.075, at: i * 0.13, exact: true }], 3, 0); });
    s.layered([{ k: "hum", role: "tail", f: 196, dur: 0.9, vol: 0.04, at: 0.2, exact: true }], 3, 0); },
  lose: function () { var s = this; [330, 262, 196].forEach(function (f, i) {
    s.layered([{ k: "osc", role: "body", type: "triangle", f: f, dur: 0.36,
      vol: 0.075, at: i * 0.17, exact: true }], 3, 0); });
    s.layered([{ k: "noise", role: "tail", ft: "lowpass", f: 360, dur: 0.7, vol: 0.04, at: 0.15 }], 3, 0); }
};

