"use strict";
/* ================= Fase 4 — Missões, mapa e chefes =================
   Conteúdo em tabelas: capítulos, nós, missões, chefes e modificadores.
   Capítulos 3 e 4 existem só em dados (preparados, NÃO jogáveis nesta fase).
   Decisão documentada: Touro Bravo vira mini-chefe obrigatório do capítulo 1;
   Carcará-Rei fecha o capítulo 1 e Boitatá fecha o capítulo 2. */
var CHAPTERS = [
  { id: 1, name: "Praça e Estrada de Terra", short: "Praça/Estrada", playable: true, biome: 1,
    boss: "carcRei", miniBoss: "touro", budgetMult: 1, enemyHpMult: 1,
    weights: { dog: 34, wasp: 14, boar: 14, slinger: 10, carcara: 8, brute: 8, fire: 5, horn: 7 } },
  { id: 2, name: "Mata e Rio", short: "Mata/Rio", playable: true, biome: 2,
    boss: "boitata", miniBoss: "elite", budgetMult: 1.28, enemyHpMult: 1.14,
    weights: { dog: 22, wasp: 20, boar: 16, slinger: 8, carcara: 12, brute: 7, fire: 10, horn: 5 } },
  { id: 3, name: "Cidadezinha", short: "Cidadezinha", playable: false, biome: 3,
    boss: "boitata", note: "preparado em dados; entra em fase futura" },
  { id: 4, name: "Céu da Supercélula", short: "Supercélula", playable: false, biome: 4,
    boss: "redemoinhoVivo", note: "preparado em dados; supercélula fica para fase futura" }
];
var BOSSES = {
  touro:   { id: "touro", name: "Touro Bravo", role: "mini-chefe do capítulo 1",
             hp: 420, speed: 102, dmg: 20, chargeDmg: 24, r: 40, atkRange: 76, windup: 0.5, cd: 1.15, reward: 45 },
  carcRei: { id: "carcRei", name: "Carcará-Rei", role: "chefe do capítulo 1",
             hp: 850, speed: 205, dmg: 16, diveDmg: 18, r: 34, atkRange: 80, windup: 0.62, cd: 1.4, reward: 65 },
  boitata: { id: "boitata", name: "Boitatá", role: "chefe do capítulo 2",
             hp: 950, speed: 118, dmg: 20, lungeDmg: 24, breathDmg: 16, r: 34, atkRange: 86, windup: 0.7, cd: 1.5, reward: 80 }
};
var NODE_TYPES = {
  combat:   { icon: "⚔", ico: "combate", label: "Combate" },
  defend:   { icon: "🛡", ico: "escudo", label: "Defender" },
  hunt:     { icon: "◎", ico: "cacar", label: "Caçar" },
  collect:  { icon: "▣", ico: "coletar", label: "Coletar" },
  escort:   { icon: "🐂", ico: "escoltar", label: "Escoltar" },
  flee:     { icon: "🌪", ico: "vento", label: "Fugir" },
  elite:    { icon: "★", ico: "elite", label: "Elite" },
  merchant: { icon: "◉", ico: "comerciante", label: "Firmino" },
  rest:     { icon: "☾", ico: "descanso", label: "Descanso" },
  event:    { icon: "?", ico: "evento", label: "Evento" },
  miniboss: { icon: "♟", ico: "miniboss", label: "Mini-chefe" },
  boss:     { icon: "♛", ico: "boss", label: "Chefe" }
};
/* Orçamentos de ameaça por nó (hipóteses de balanceamento da Fase 4):
   nó comum 12–16 no cap.1 e ~16–21 no cap.2, bem mais curto que a praça
   antiga (122 de orçamento somando as 5 ondas). Relíquia após combate,
   elite, defesa, caça, mini-chefe e chefe; coletar/escoltar/fugir pagam
   moedas e dão relíquia extra se o objetivo opcional for cumprido. */
var MISSION_DEFS = {
  survive: { kind: "survive", title: "Poeira no caminho", waves: [7, 9], reward: 12, relic: true },
  defend:  { kind: "defend", title: "Segure a barraca", waves: [7, 9], reward: 14, relic: true, defenseHp: 520 },
  hunt:    { kind: "hunt", title: "Caça ao chamador", waves: [7], reward: 16, relic: true },
  collect: { kind: "collect", title: "Carga perdida", waves: [8], need: 5, reward: 18, relic: false },
  escort:  { kind: "escort", title: "A carroça da Dona Cida", waves: [6, 7, 7], reward: 18, relic: false, defenseHp: 440 },
  flee:    { kind: "flee", title: "Travessia sob o vento", waves: [7], reward: 16, relic: false },
  elite:   { kind: "elite", title: "Território do elite", waves: [8, 10], reward: 20, relic: true },
  miniboss:{ kind: "miniboss", title: "O Touro da estrada", waves: [], reward: 40, relic: true },
  boss:    { kind: "boss", title: "Chefe do capítulo", waves: [], reward: 60, relic: true },
  ambush:  { kind: "survive", title: "Emboscada!", waves: [11], reward: 28, relic: true }
};
var DAILY_MODIFIERS = [
  { id: "vento", name: "Vento forte", desc: "redemoinhos e tornados aparecem com frequência nos combates",
    tornadoEvery: 16 },
  { id: "moedas", name: "Moedas em dobro", desc: "moedas ×2, mas inimigos com +20% de vida",
    coinMult: 2, enemyMult: 1.2 },
  { id: "poeira", name: "Poeira braba", desc: "inimigos +12% de vida e recompensas de nó +50%",
    enemyMult: 1.12, rewardMult: 1.5 },
  { id: "mate", name: "Mate forte", desc: "curas +50%, mas elites aparecem mais",
    healMult: 1.5, eliteBonus: 0.08 },
  { id: "seca", name: "Seca", desc: "curas −40%, mas recompensas de nó +60%",
    healMult: 0.6, rewardMult: 1.6 },
  { id: "revoada", name: "Céu cheio", desc: "mais carcarás e marimbondos nos pacotes",
    flyerBoost: true }
];
var OPTIONAL_DEFS = {
  noDamage: { text: "Terminar sem perder vida", reward: 20 },
  fast:     { text: "Terminar em menos de 80s", reward: 20 },
  tornado:  { text: "Abater 2 inimigos no vento", reward: 24 },
  defense:  { text: "Proteger com pelo menos 85% da vida", reward: 24 },
  huntFast: { text: "Derrubar o alvo antes do 2º chamado de reforço", reward: 24 }
};

/* RNG com semente (mulberry32): mesma semente = mesma rota/modificadores. */
function rngFromSeed(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function gameRandom() {
  if (G && G.rng) return G.rng();
  return Math.random();
}
function hashSeed(str) {
  var h = 2166136261;
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function dailyDateKey(d) {
  d = d || new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}
function dailyInfo(dateKey) {
  var key = dateKey || dailyDateKey();
  var seed = hashSeed("fronteira-vermelha-" + key);
  var rng = rngFromSeed(seed);
  var mods = DAILY_MODIFIERS.slice();
  var picked = [];
  while (picked.length < 2) picked.push(mods.splice(Math.floor(rng() * mods.length), 1)[0]);
  var weapons = Object.keys(WEAPONS), abilities = Object.keys(ABILITIES);
  return {
    key: key, seed: seed,
    label: key.split("-").reverse().join("/"),
    modifiers: picked,
    weapon: weapons[Math.floor(rng() * weapons.length)],
    ability: abilities[Math.floor(rng() * abilities.length)]
  };
}
function dailyBestKey(key) { return "fronteira-vermelha-desafio-" + (key || dailyDateKey()); }
function readDailyBest(key) {
  var k = key || dailyDateKey(), best = 0;
  if (typeof SAVE !== "undefined" && SAVE) best = SAVE.dailyBest[k] || 0;
  try {
    best = Math.max(best, parseInt(localStorage.getItem(dailyBestKey(k)) || "0", 10) || 0);
  } catch (e) {}
  return best;
}
function saveDailyBest(score) {
  var best = Math.max(readDailyBest(), score);
  if (typeof SAVE !== "undefined" && SAVE) {
    SAVE.dailyBest[dailyDateKey()] = best;
    persistSave();
  }
  try { localStorage.setItem(dailyBestKey(), String(best)); } catch (e) {}
  return best;
}
function refreshDailyInfo() {
  var el = $("dailyInfo");
  if (!el) return;
  var info = dailyInfo(), best = readDailyBest();
  el.innerHTML = "<b>Hoje (" + info.label + "):</b> " +
    info.modifiers.map(function (m) { return m.name + " — " + m.desc; }).join(" · ") +
    ". Arma do dia: " + WEAPONS[info.weapon].name + " · habilidade: " + ABILITIES[info.ability].name +
    (best ? ". Melhor pontuação de hoje neste aparelho: <b>" + best + "</b>." : ". Sem ranking online: a melhor pontuação fica só neste aparelho.");
}

/* ===== Estudo 40 Mundos — geração com respiro (regras em dados) =====
   Sala cheia não colada em outra cheia sem escolha de respiro, distância
   mínima até o chefe e teto de recompensa por capítulo/run. O reparo é
   determinístico (sem RNG): o Desafio do Dia continua igual para todos.
   Exceção declarada: mini-chefe → chefe é o par de clímax; entre eles há
   escolha de relíquia + cura do nó vencido (o respiro é a recompensa). */
var GEN_RULES = {
  heavyTypes: ["elite", "miniboss", "boss"],
  breatherTypes: ["rest", "merchant", "event"],
  minBossLayer: 7,          /* chefe só na camada 7+ (8 camadas/capítulo) */
  breatherByLayer: 3,       /* até a camada 3, toda rota pode respirar */
  rewardCapPerChapter: 340, /* moedas de recompensa base por capítulo (×budgetMult) */
  rewardCapPerRun: 780,     /* teto da run de 2 capítulos (campanha: = capítulo) */
  exploreRewardCapSession: 500 /* moedas de baú/chefe/rara por sessão de exploração */
};
function genIsHeavy(node) { return GEN_RULES.heavyTypes.indexOf(node.type) >= 0; }
function genIsBreather(node) { return GEN_RULES.breatherTypes.indexOf(node.type) >= 0; }
/* garante escolha de respiro: nó pesado nunca só aponta para outro pesado
   havendo respiro na camada seguinte; e até a camada 3 toda rota alcança
   um respiro. Só ADICIONA aresta — nenhuma rota existente é removida. */
function applyBreatherRules(byLayer) {
  for (var li = 0; li < byLayer.length - 1; li++) {
    var nxt = byLayer[li + 1];
    var breathers = nxt.filter(genIsBreather);
    if (!breathers.length) continue;
    byLayer[li].forEach(function (node) {
      var nextNodes = node.next.map(function (id) {
        return nxt.filter(function (n) { return n.id === id; })[0];
      }).filter(Boolean);
      var hasBreather = nextNodes.some(genIsBreather);
      var allHeavy = nextNodes.length > 0 && nextNodes.every(genIsHeavy);
      if ((genIsHeavy(node) && allHeavy) ||
          (li <= GEN_RULES.breatherByLayer && !hasBreather)) {
        var target = breathers[node.row % breathers.length];
        if (node.next.indexOf(target.id) < 0) node.next.push(target.id);
      }
    });
  }
  return byLayer;
}
/* auditoria das regras (testes): devolve lista de violações, vazia = ok */
function genAudit(map) {
  var issues = [], byId = {};
  map.nodes.forEach(function (n) { byId[n.id] = n; });
  map.nodes.forEach(function (node) {
    if (node.type === "boss" && node.layer < GEN_RULES.minBossLayer)
      issues.push("chefe cedo demais: camada " + node.layer);
    var nextNodes = node.next.map(function (id) { return byId[id]; }).filter(Boolean);
    if (genIsHeavy(node) && nextNodes.length &&
        nextNodes.every(genIsHeavy) &&
        !(node.type === "miniboss" && nextNodes[0].type === "boss"))
      issues.push("pesado só aponta para pesado: " + node.id);
    if (node.layer <= GEN_RULES.breatherByLayer && nextNodes.length &&
        map.layers[node.layer + 1] &&
        map.layers[node.layer + 1].some(genIsBreather) &&
        !nextNodes.some(genIsBreather))
      issues.push("sem respiro alcançável: " + node.id);
  });
  return issues;
}
/* teto de recompensa: corta o excesso de moedas de nó/opcional/evento
   (recompensa base, antes dos multiplicadores de moeda da build/dia) */
function cappedRewardCoins(amount, chapterId) {
  amount = Math.max(0, Math.round(amount || 0));
  if (!G.run || G.run.mode === "explore") return amount;
  if (!G.run.rewardLedger) G.run.rewardLedger = { total: 0, byChapter: {} };
  var chId = chapterId || G.chapter;
  var ch = CHAPTERS[chId - 1];
  var capChapter = Math.round(GEN_RULES.rewardCapPerChapter *
    (ch ? ch.budgetMult : 1));
  var capRun = G.run.campaignMap ? capChapter : GEN_RULES.rewardCapPerRun;
  var usedChapter = G.run.rewardLedger.byChapter[chId] || 0;
  var allowed = Math.max(0, Math.min(amount,
    capChapter - usedChapter, capRun - G.run.rewardLedger.total));
  G.run.rewardLedger.byChapter[chId] = usedChapter + allowed;
  G.run.rewardLedger.total += allowed;
  return allowed;
}

/* ---- Geração do mapa: 8 camadas por capítulo, bifurcações de verdade ---- */
function makeChapterMap(chapterId, rng) {
  var ch = CHAPTERS[chapterId - 1];
  var layers;
  if (chapterId === 1) {
    layers = [
      [{ type: "combat", mission: "survive" }],
      [{ type: "defend", mission: "defend" }, { type: "collect", mission: "collect" }],
      [{ type: "hunt", mission: "hunt" }, { type: "merchant", mission: null }],
      [{ type: "rest", mission: null }, { type: "event", mission: null }],
      [{ type: "escort", mission: "escort" }, { type: "elite", mission: "elite" }],
      [{ type: "merchant", mission: null }, { type: "flee", mission: "flee" }],
      [{ type: "miniboss", mission: "miniboss", bossKind: "touro" }],
      [{ type: "boss", mission: "boss", bossKind: ch.boss }]
    ];
  } else if (ch.campaign) {
    /* campanha: missões variadas do plano — eliminar, defender, coletar,
       destruir estruturas, caçar, escoltar, escapar, mini-chefe e chefe */
    var rot = ch.campaign % 3;
    layers = [
      [{ type: "combat", mission: "survive" }],
      rot === 0
        ? [{ type: "destroy", mission: "destroy" }, { type: "collect", mission: "collect" }]
        : rot === 1
          ? [{ type: "defend", mission: "defend" }, { type: "destroy", mission: "destroy" }]
          : [{ type: "collect", mission: "collect" }, { type: "hunt", mission: "hunt" }],
      [{ type: "event", mission: null }, { type: "hunt", mission: "hunt" }],
      [{ type: "merchant", mission: null }, { type: "rest", mission: null }],
      rot === 2
        ? [{ type: "destroy", mission: "destroy" }, { type: "elite", mission: "elite" }]
        : [{ type: "escort", mission: "escort" }, { type: "elite", mission: "elite" }],
      [{ type: "merchant", mission: null }, { type: "flee", mission: "flee" }],
      [{ type: "miniboss", mission: "miniboss", bossKind: "elite" }],
      [{ type: "boss", mission: "boss", bossKind: ch.boss }]
    ];
  } else {
    layers = [
      [{ type: "combat", mission: "survive" }],
      [{ type: "collect", mission: "collect" }, { type: "defend", mission: "defend" }],
      [{ type: "event", mission: null }, { type: "hunt", mission: "hunt" }],
      [{ type: "merchant", mission: null }, { type: "rest", mission: null }],
      /* respiro (estudo 40 Mundos): elite longe do mini-chefe, com
         fuga/Firmino entre os dois pesados */
      [{ type: "elite", mission: "elite" }, { type: "escort", mission: "escort" }],
      [{ type: "flee", mission: "flee" }, { type: "merchant", mission: null }],
      [{ type: "miniboss", mission: "miniboss", bossKind: "elite" }],
      [{ type: "boss", mission: "boss", bossKind: ch.boss }]
    ];
  }
  var nodes = [], byLayer = [];
  layers.forEach(function (layer, li) {
    byLayer[li] = layer.map(function (spec, ri) {
      var node = {
        id: "c" + chapterId + "-n" + li + "-" + ri,
        chapter: chapterId, layer: li, row: ri,
        type: spec.type, mission: spec.mission, bossKind: spec.bossKind || null,
        x: 7 + li * (86 / (layers.length - 1)),
        y: layer.length === 1 ? 50 : (ri === 0 ? 27 : 73),
        next: [], optional: null, seed: Math.floor(rng() * 1e9)
      };
      if (spec.mission) {
        var kinds = spec.mission === "defend" || spec.mission === "escort" ? ["defense", "noDamage"]
          : spec.mission === "hunt" ? ["huntFast", "fast"]
          : spec.mission === "flee" ? ["tornado", "fast"]
          : ["noDamage", "fast", "tornado"];
        node.optional = kinds[Math.floor(rng() * kinds.length)];
      }
      nodes.push(node);
      return node;
    });
  });
  for (var li = 0; li < byLayer.length - 1; li++) {
    var cur = byLayer[li], nxt = byLayer[li + 1];
    cur.forEach(function (node, ri) {
      if (nxt.length === 1) node.next = [nxt[0].id];
      else if (cur.length === 1) node.next = nxt.map(function (n) { return n.id; });
      else {
        /* bifurcação com consequência: um lado abre os dois caminhos,
           o outro segue reto — o lado aberto alterna pela semente */
        var openRow = Math.floor(rng() * 2);
        node.next = ri === openRow ? nxt.map(function (n) { return n.id; }) : [nxt[ri].id];
      }
    });
  }
  applyBreatherRules(byLayer);
  return { chapter: chapterId, nodes: nodes, layers: byLayer };
}
function nodeById(id) {
  if (!G.run) return null;
  for (var c = 0; c < G.run.chapters.length; c++) {
    var list = G.run.chapters[c].nodes;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  }
  return null;
}
function nodeTitle(node) {
  if (!node) return "Mapa";
  if (node.type === "boss") return BOSSES[node.bossKind].name;
  if (node.type === "miniboss") {
    var mch = CHAPTERS[node.chapter - 1];
    if (mch && mch.campaign)
      return "Guardião de " + campaignMap(mch.campaign).short + " (mini-chefe)";
    return node.bossKind === "touro" ? "Touro Bravo (mini-chefe)" : "Guardião da ponte (mini-chefe)";
  }
  if (node.mission) return MISSION_DEFS[node.mission].title;
  return NODE_TYPES[node.type].label;
}
function startRun(mode, buildChoice, seedOverride) {
  if (typeof exploreTeardown === "function") exploreTeardown();
  var seed, modifiers = [], dinfo = null;
  if (mode === "daily") {
    dinfo = dailyInfo();
    seed = dinfo.seed;
    modifiers = dinfo.modifiers;
    G.build.weapon = dinfo.weapon;
    G.build.ability = dinfo.ability;
  } else {
    seed = seedOverride !== undefined ? seedOverride >>> 0 : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  }
  var rng = rngFromSeed(seed);
  G.rng = rng;
  var campIdx = mode === "campaign" ? (pendingCampaignMap || 1) : 0;
  G.campaignMap = campIdx;
  G.run = {
    mode: mode, seed: seed, modifiers: modifiers, campaignMap: campIdx,
    chapters: campIdx ? [makeChapterMap(campIdx + 2, rng)]
      : [makeChapterMap(1, rng), makeChapterMap(2, rng)],
    chapterIndex: 0, currentId: null,
    available: [], completed: [], optionalDone: 0, optionalTotal: 0,
    coinMult: 1, enemyMult: 1, healMult: 1, rewardMult: 1, eliteBonus: 0,
    tornadoEvery: 0, flyerBoost: false, startedAt: 0,
    rewardLedger: { total: 0, byChapter: {} }
  };
  modifiers.forEach(function (m) {
    if (m.coinMult) G.run.coinMult *= m.coinMult;
    if (m.enemyMult) G.run.enemyMult *= m.enemyMult;
    if (m.healMult) G.run.healMult *= m.healMult;
    if (m.rewardMult) G.run.rewardMult *= m.rewardMult;
    if (m.eliteBonus) G.run.eliteBonus += m.eliteBonus;
    if (m.tornadoEvery) G.run.tornadoEvery = m.tornadoEvery;
    if (m.flyerBoost) G.run.flyerBoost = true;
  });
  G.run.available = G.run.chapters[0].layers[0].map(function (n) { return n.id; });
  G.chapter = campIdx ? campIdx + 2 : 1;
  if (mode === "daily") G.build.character = "peao";
  else if (buildChoice && buildChoice.character) G.build.character = buildChoice.character;
  G.dustRun = 0; G.endRecorded = false; G.statsTimeSaved = 0; G.newAchievements = [];
  if (typeof runMeta === "function" && runMeta("bolso")) gainCoins(40, true);
  recomputeBuild();
  ui.start.classList.add("hidden");
  ui.end.classList.add("hidden");
  ui.pause.classList.add("hidden");
  ui.relic.classList.add("hidden");
  ui.build.classList.add("hidden");
  ui.merchant.classList.add("hidden");
  ui.dialogue.classList.add("hidden");
  ui.hud.classList.remove("hidden");
  setControls(false);
  if (typeof runMeta === "function" && runMeta("reliquia_inicial")) {
    G.startRelicPending = true;
    G.afterRelic = "mapStart";
    if (typeof persistRunSnapshot === "function") persistRunSnapshot();
    openRelics();
  } else {
    openMap(mode === "daily"
      ? "Desafio do dia: mesma rota e modificadores para todo mundo hoje."
      : campIdx
        ? "Mapa " + campIdx + " de 15 · " + campaignMap(campIdx).name +
          " — " + campaignMap(campIdx).mechName + ". Chefe no fim: " +
          campaignMap(campIdx).boss + "."
        : "Escolha o primeiro nó. Vermelho é caminho aberto; verde já foi vencido.");
  }
  updateHUD();
}
function computeScore(won) {
  if (!G.run) return Math.max(0, G.kills * 10 + G.tornadoKills * 50);
  var score = G.run.completed.length * 1000 + G.kills * 10 + G.tornadoKills * 50 +
    G.eliteKills * 60 + G.run.optionalDone * 250 + Math.round(G.player.hp) * 5 -
    Math.round(G.time) * 2 + (won ? 2500 : 0);
  return Math.max(0, score);
}

/* ---- Tela do mapa ---- */
var mapSelIdx = 0;
function openMap(hint) {
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreOpenMap === "function") { exploreOpenMap(); return; }
  G.state = "map";
  if (typeof persistRunSnapshot === "function") persistRunSnapshot();
  setControls(false);
  ui.choice.classList.add("hidden");
  ui.result.classList.add("hidden");
  ui.relic.classList.add("hidden");
  ui.merchant.classList.add("hidden");
  ui.dialogue.classList.add("hidden");
  renderMap(hint);
  ui.map.classList.remove("hidden");
  updateHUD();
}
function renderMap(hint) {
  var run = G.run, ch = CHAPTERS[run.chapterIndex];
  var map = run.chapters[run.chapterIndex];
  $("mapKicker").textContent = run.mode === "daily" ? "DESAFIO DO DIA · MAPA DA RUN"
    : run.campaignMap ? "CAMPANHA · MAPA " + run.campaignMap + " DE 15" : "MAPA DA RUN · PRÓLOGO";
  $("mapTitle").textContent = run.campaignMap
    ? ch.name.toUpperCase()
    : "CAPÍTULO " + ch.id + " · " + ch.name.toUpperCase();
  $("mapMeta").innerHTML =
    "<b>" + WEAPONS[G.build.weapon].name + "</b> · " + ABILITIES[G.build.ability].name +
    " · vida " + Math.ceil(G.player.hp) + "/" + G.player.maxHp + " · moedas " + G.coins +
    " · relíquias " + G.build.relics.length + " · nós " + run.completed.length +
    (run.mode === "daily"
      ? "<br><b>Modificadores:</b> " + run.modifiers.map(function (m) { return m.name; }).join(" + ") +
        " · melhor de hoje neste aparelho: " + readDailyBest()
      : run.campaignMap
        ? "<br><b>" + campaignMap(run.campaignMap).mechName + "</b> · chefe: " +
          campaignMap(run.campaignMap).boss
        : "<br>Run normal · semente " + run.seed);
  if (run.campaignMap) {
    var camp = (typeof SAVE !== "undefined" && SAVE && SAVE.campaign) ||
      { unlocked: 1, completed: [] };
    $("chapterTabs").innerHTML = CAMPAIGN_MAPS.map(function (mm) {
      var done = camp.completed.indexOf(mm.idx) >= 0;
      var cls = mm.idx === run.campaignMap ? "on"
        : mm.idx > camp.unlocked ? "locked" : done ? "done" : "";
      return "<span class='" + cls + "'>" + mm.idx + " " + mm.short +
        (done ? " ✓" : mm.idx > camp.unlocked ? " 🔒" : "") + "</span>";
    }).join("");
  } else {
    $("chapterTabs").innerHTML = CHAPTERS.slice(0, 2).map(function (c, i) {
      var cls = i === run.chapterIndex ? "on" : (!c.playable ? "locked" : "");
      return "<span class='" + cls + "'>Cap. " + c.id + " " + c.short +
        (c.playable ? "" : " · em breve") + "</span>";
    }).join("") + "<span>🗺 Campanha: 15 mapas no menu</span>";
  }
  var board = $("mapBoard");
  board.className = ch.id === 2 ? "cap2" : ch.campaign ? "camp" : "";
  if (ch.campaign) {
    var cm = campaignMap(ch.campaign);
    board.style.background = "linear-gradient(160deg," + cm.ground + "," + cm.prop + ")";
  } else board.style.background = "";
  board.id = "mapBoard";
  var portrait = view.w < 640;
  function mapPos(node) {
    if (!portrait) return { x: node.x, y: node.y };
    var layerCount = map.layers[node.layer].length;
    return {
      x: layerCount === 1 ? 50 : (node.row === 0 ? 28 : 72),
      y: 7 + node.layer * (86 / (map.layers.length - 1))
    };
  }
  var lines = "";
  map.nodes.forEach(function (node) {
    node.next.forEach(function (nid) {
      var t = nodeById(nid);
      var a = mapPos(node), b = mapPos(t);
      var done = run.completed.indexOf(node.id) >= 0;
      var open = run.available.indexOf(nid) >= 0 && (done || !run.currentId);
      lines += "<line x1='" + a.x * 10 + "' y1='" + a.y * 5.2 + "' x2='" + b.x * 10 +
        "' y2='" + b.y * 5.2 + "' stroke='" + (open ? "#ffd166" : done ? "#57c7b8" : "rgba(246,232,212,.45)") +
        "' stroke-width='" + (open ? 7 : 5) + "' stroke-dasharray='" + (open ? "0" : "12 9") + "'/>";
    });
  });
  $("mapLines").innerHTML = lines;
  var wrap = $("mapNodes");
  wrap.innerHTML = "";
  var availNodes = run.available.map(nodeById).filter(Boolean);
  if (mapSelIdx >= availNodes.length) mapSelIdx = 0;
  map.nodes.forEach(function (node) {
    var done = run.completed.indexOf(node.id) >= 0;
    var avail = run.available.indexOf(node.id) >= 0;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "map-node" + (node.type === "boss" || node.type === "miniboss" ? " boss" : "") +
      (done ? " done" : avail ? " avail" : " locked") +
      (run.currentId === node.id ? " current" : "") +
      (avail && availNodes[mapSelIdx] && availNodes[mapSelIdx].id === node.id ? " sel" : "");
    var pos = mapPos(node);
    b.style.left = pos.x + "%";
    b.style.top = pos.y + "%";
    b.disabled = !avail;
    b.setAttribute("aria-label", nodeTitle(node) + (done ? " (vencido)" : avail ? " (disponível)" : " (bloqueado)"));
    b.title = nodeTitle(node) + (node.optional
      ? ((typeof runMeta === "function" && runMeta("olho"))
          ? " · opcional: " + OPTIONAL_DEFS[node.optional].text
          : " · tem objetivo opcional (revelado ao entrar; Olho no Opcional mostra aqui)")
      : "");
    b.innerHTML = "<span class='ico'>" + (done ? uiIco("check", "", "✓")
      : uiIco(NODE_TYPES[node.type].ico, "", NODE_TYPES[node.type].icon)) + "</span>" +
      "<span class='lbl'>" + NODE_TYPES[node.type].label +
      (avail && node.optional && typeof runMeta === "function" && runMeta("olho") ? " ✦" : "") +
      "</span>";
    b.addEventListener("click", function () { chooseNode(node.id); });
    wrap.appendChild(b);
  });
  $("mapHint").textContent = hint ||
    ((typeof PAD !== "undefined" && PAD.active)
      ? "Controle: D-pad/analógico escolhe o nó, A entra, B volta ao menu (run salva)."
      : "Toque num nó vermelho ou use ← → e Enter. Passe o dedo/mouse para ver o objetivo opcional.");
}
function chooseNode(id) {
  if (!G.run || G.run.available.indexOf(id) < 0) { AudioSys.denied(); return false; }
  var node = nodeById(id);
  G.reportNodes.push({ chapter: node.chapter, type: node.type, title: nodeTitle(node),
    optional: node.optional ? OPTIONAL_DEFS[node.optional].text : null });
  G.run.currentId = id;
  G.node = node;
  G.chapter = node.chapter;
  AudioSys.mapPick();
  ui.map.classList.add("hidden");
  if (node.type === "merchant") {
    setupArena(node);
    G.afterMerchant = "map";
    openMerchant(0);
    return true;
  }
  if (node.type === "rest") { setupArena(node); openRest(node); return true; }
  if (node.type === "event") { setupArena(node); openEvent(node); return true; }
  startMissionNode(node);
  return true;
}
function advanceAfterNode() {
  cancelDynamicEvent("avanço no mapa", true);
  if (typeof clearTempWeapons === "function") clearTempWeapons(true);
  var run = G.run, node = G.node;
  G.node = null; G.mission = null; G.defense = null; G.escort = null; G.exitZone = null;
  ui.defenseWrap.classList.add("hidden");
  ui.bossWrap.classList.add("hidden");
  if (node && node.type === "boss" && run.campaignMap) {
    completeCampaignMap(run.campaignMap);
    endGame(true);
    return;
  }
  if (node && node.type === "boss" && node.chapter === 2) {
    if (typeof SAVE !== "undefined" && SAVE && SAVE.campaign) {
      SAVE.campaign.prologueDone = true;
      persistSave();
    }
    endGame(true);
    return;
  }
  if (node && node.type === "boss" && node.chapter === 1) {
    if (typeof unlockAchievement === "function") unlockAchievement("primeiro_capitulo");
    if (typeof unlockCharacter === "function")
      unlockCharacter("benzedeira", "Venceu o capítulo 1.");
    run.chapterIndex = 1;
    G.chapter = 2;
    var heal = Math.round(G.player.maxHp * 0.35 * run.healMult);
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + heal);
    buildWorld(2); groundCache = null;
    setScene("mata_rio", "entardecer", 0);
    run.available = run.chapters[1].layers[0].map(function (n) { return n.id; });
    openMap("Capítulo 1 vencido! +" + heal + " de vida no acampamento. Agora: Mata e Rio — a ponte é o caminho.");
    showBanner("CAPÍTULO 2", "Mata e Rio");
    return;
  }
  run.available = node ? node.next.slice() : [];
  openMap("Escolha o próximo nó da rota.");
}
function completeChoiceNode(text) {
  var node = G.node;
  if (node && G.run.completed.indexOf(node.id) < 0) {
    G.run.completed.push(node.id);
    if (typeof awardDust === "function") {
      var dust = awardDust(META_EARN.choiceNode, "nó");
      text += " +" + dust + " de Poeira de Estrada.";
    }
    if (typeof SAVE !== "undefined" && SAVE) {
      SAVE.stats.nodes++;
      if (SAVE.stats.nodes >= 50) unlockAchievement("nos50");
      persistSave();
    }
  }
  showNodeResult(node, text, null, function () { advanceAfterNode(); });
}
