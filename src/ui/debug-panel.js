/* ================= Modo de teste (Fase 0) =================
   Discreto: abre com ?debug (ou #debug) no endereço, tecla F2 ou ` ,
   ou 5 toques rápidos no selo da onda no HUD. Jogador normal nunca vê.
   Serve para pular ondas/chefe, dar relíquia, curar/matar, estressar
   40 inimigos e efeitos, e ler FPS/custo por quadro. Nada aqui é
   conteúdo de jogo: é ferramenta de auditoria. */
var debugOn = false;
var debugPanel = $("debugPanel"), debugStats = $("debugStats");
function setDebug(on) {
  debugOn = !!on;
  debugPanel.classList.toggle("hidden", !debugOn);
  if (debugOn) updateDebugPanel();
}
function debugEnsurePlaying() {
  if (G.state === "menu" || G.state === "victory" || G.state === "defeat") startGame();
  ui.start.classList.add("hidden"); ui.end.classList.add("hidden");
  ui.pause.classList.add("hidden"); ui.relic.classList.add("hidden");
  ui.build.classList.add("hidden"); ui.merchant.classList.add("hidden");
  ui.map.classList.add("hidden"); ui.choice.classList.add("hidden"); ui.result.classList.add("hidden");
  ui.dialogue.classList.add("hidden"); ui.hud.classList.remove("hidden");
  if (G.player.dead) { G.player.dead = false; G.player.hp = G.player.maxHp; }
  G.state = "playing"; setControls(true);
}
function debugGotoWave(n) {
  debugEnsurePlaying();
  clearEnemies(); G.queue = []; G.waveActive = false; G.intermission = null;
  G.tornado = null; G.blackoutT = 0; G.projectiles = []; G.firePatches = []; G.explosions = [];
  ui.bossWrap.classList.add("hidden");
  G.npc.talked = true;
  startWave(n);
  updateHUD();
}
function debugGiveRelic(id) {
  debugEnsurePlaying();
  if (id && FUSION_BY_ID[id]) {
    FUSION_BY_ID[id].pair.forEach(function (rid) { applyRelic(rid); });
    applyFusion(id);
    floater(G.player.x, G.player.y - 44, FUSION_BY_ID[id].name, "#ffd166");
    updateHUD();
    return FUSION_BY_ID[id].name;
  }
  if (id && WEAPON_EVOS.some(function (e) { return e.id === id; })) {
    applyEvo(id); updateHUD(); return id;
  }
  var r = (id && RELIC_BY_ID[id]) || null;
  if (!r) {
    var pool = relicPool();
    if (!pool.length) return null;
    r = pool[Math.floor(Math.random() * pool.length)];
  }
  applyRelic(r.id);
  floater(G.player.x, G.player.y - 44, r.name, "#ffd166");
  fxRelic(r.id);
  updateHUD();
  return r.name;
}
function debugSetWeapon(id) {
  debugEnsurePlaying();
  if (WEAPONS[id]) { G.build.weapon = id; recomputeBuild(); }
  floater(G.player.x, G.player.y - 44, WEAPONS[G.build.weapon].name, "#57c7b8");
  return G.build.weapon;
}
function debugSetAbility(id) {
  debugEnsurePlaying();
  if (ABILITIES[id]) { G.build.ability = id; G.player.abilityCd = 0; recomputeBuild(); }
  return G.build.ability;
}
function debugHeal() {
  debugEnsurePlaying();
  G.player.hp = G.player.maxHp;
  floater(G.player.x, G.player.y - 44, "Vida cheia", "#7dd87d");
  fxHealWave();
  updateHUD();
}
function debugKillPlayer() {
  debugEnsurePlaying();
  G.player.iframes = 0;
  damagePlayer(9999, 0);
}
/* Estresse de horda (simulação de teste, não é onda do jogo): n inimigos
   em anel ao redor do jogador para medir o custo com 40 simultâneos. */
function debugStress(n) {
  debugEnsurePlaying();
  G.npc.talked = true; G.queue = []; G.waveActive = false;
  var p = G.player;
  var mix = ["dog", "dog", "wasp", "boar", "dog", "slinger", "carcara", "fire", "dog", "brute"];
  for (var i = 0; i < n; i++) {
    spawnEnemy(mix[i % mix.length], i % 11 === 10 ? { elite: "leader" } : null);
    var e = G.enemies[G.enemies.length - 1];
    for (var t = 0; t < 8; t++) {
      var a = (i / n) * Math.PI * 2 + t * 0.4;
      var rad = 150 + (i % 4) * 55 - t * 12;
      var x = Math.max(WORLD.margin + e.r, Math.min(WORLD.w - WORLD.margin - e.r, p.x + Math.cos(a) * rad));
      var y = Math.max(WORLD.margin + e.r, Math.min(WORLD.h - WORLD.margin - e.r, p.y + Math.sin(a) * rad));
      if (!collides(x, y, e.r)) { e.x = x; e.y = y; break; }
      e.x = x; e.y = y;
    }
    e.state = "chase"; e.stateT = 0;
  }
  updateHUD();
  return G.enemies.length;
}
/* Estresse de efeitos: enche o teto do pixelfx ao redor do jogador. */
function debugFxBurst() {
  debugEnsurePlaying();
  var p = G.player, names = ["slash", "critHit", "poof", "hitSpark", "dirt", "blessing", "doubleSlash", "heal"];
  for (var i = 0; i < FX_MAX; i++) {
    var a = (i / FX_MAX) * Math.PI * 2;
    spawnFx(names[i % names.length], p.x + Math.cos(a) * 90, p.y + 17 + Math.sin(a) * 60,
      { scale: 0.9, angle: a, layer: "both", stopAfter: 2.5 });
  }
  return fxList.length;
}
function debugForceTornado(kind) {
  debugEnsurePlaying();
  G.npc.talked = true;
  if (G.tornado) G.tornado = null;
  return startTornado(kind || (G.wave >= 5 ? "tornado" : "whirl"));
}
var SPECIAL_ORDER = ["estouro", "cerco", "revoada", "muralha", "apagao", "redemoinho"];
function debugForceSpecial(name) {
  debugEnsurePlaying();
  G.npc.talked = true;
  name = name || SPECIAL_ORDER[G.specialIdx++ % SPECIAL_ORDER.length];
  var packs = {
    estouro:    { units: [["dog", 16]], formation: "edge", interval: 0.2 },
    cerco:      { units: [["dog", 10]], formation: "ring", interval: 0.15 },
    revoada:    { units: [["carcara", 6]], formation: "flock", interval: 0.35 },
    muralha:    { units: [["brute", 4]], formation: "line", interval: 0.45 },
    apagao:     { units: [["dog", 6], ["wasp", 2]], formation: "edge", interval: 0.4 },
    redemoinho: { units: [["dog", 8], ["boar", 2], ["fire", 1]], formation: "ring", interval: 0.35 }
  };
  var pack = packs[name];
  if (!pack) return null;
  G.waveActive = true;
  fireSpecialEvent(name);
  var q = buildWaveQueue({ budget: 0, eliteChance: 0.08, packs: [pack] });
  G.queue = q.concat(G.queue);
  G.spawnT = 0.1;
  updateHUD();
  return name;
}
function debugForceDynamicEvent(id, opts) {
  debugEnsurePlaying();
  G.npc.talked = true;
  if (dynamicEventActive()) cancelDynamicEvent("debug trocou o evento", true);
  G.tornado = null;
  var startOpts = { force: true,
    anchorSeed: Math.floor(Math.random() * 1000000000) };
  if (opts) for (var k in opts) startOpts[k] = opts[k];
  var ev = startDynamicEvent(id, startOpts);
  updateDebugPanel();
  return ev ? dynamicEventSnapshot() : null;
}
function debugEndDynamicEvent() {
  var result = cancelDynamicEvent("debug encerrou");
  updateDebugPanel();
  return result;
}
/* Fase 4 — debug de missões: força secundária (com o evento dela),
   cumpre/falha a ativa e revela segredo, para teste no aparelho. */
var debugMissionIdx = -1;
function debugCycleTimeOfDay() {
  var order = ["dia", "entardecer", "noite"];
  var cur = sceneState();
  var next = order[(order.indexOf(cur.timeOfDay) + 1) % 3];
  setScene(cur.presetId, next, cur.seed);
  toast("Cenário: " + sceneTime().name + " · " + scenePreset().name);
  return next;
}
function debugForceSideMission(id) {
  debugEnsurePlaying();
  G.npc.talked = true;
  var def = id ? SIDE_MISSION_BY_ID[id] : null;
  if (!def) {
    debugMissionIdx = (debugMissionIdx + 1) % SIDE_MISSIONS.length;
    def = SIDE_MISSIONS[debugMissionIdx];
  } else debugMissionIdx = SIDE_MISSIONS.indexOf(def);
  if (def.requiresDefense && !G.defense) debugGotoNode("defend");
  var ev = G.eventDirector ? G.eventDirector.active : null;
  if (ev && sideMissionEligible(def, ev)) {
    expireSideMission("debug trocou a missão");
    startSideMissionForEvent(ev, { missionId: def.id });
    if (ev.phase === "active") spawnTechCharges(ev);
  } else {
    debugForceDynamicEvent(def.events[0], { missionId: def.id });
  }
  updateDebugPanel();
  return missionSnapshot();
}
function debugCompleteSideMission() {
  var entry = completeSideMission("debug cumpriu a missão");
  updateDebugPanel();
  return entry;
}
function debugFailSideMission() {
  var entry = failSideMission("debug falhou a missão");
  updateDebugPanel();
  return entry;
}
function debugRevealSecret(id) {
  debugEnsurePlaying();
  var next = id || SECRET_MISSIONS.filter(function (d) {
    return G.secretsDoneRun.indexOf(d.id) < 0;
  })[0];
  var entry = next ? revealSecret(next.id || next) : null;
  updateDebugPanel();
  return entry;
}
function debugStartRun(mode, seed) {
  pendingMode = mode === "daily" ? "daily" : "normal";
  if (pendingMode === "daily") {
    var d = dailyInfo();
    pendingBuild = { character: "peao", weapon: d.weapon, ability: d.ability };
  }
  if (seed !== undefined) {
    resetGame(); buildWorld(1); groundCache = null;
    G.build.character = pendingBuild.character || "peao";
    G.build.weapon = pendingBuild.weapon; G.build.ability = pendingBuild.ability;
    recomputeBuild(); startRun(pendingMode, pendingBuild, seed);
  } else startGame(pendingBuild);
  return G.state;
}
function debugGotoNode(type) {
  if (!G.run) debugStartRun("normal");
  var node = null;
  for (var c = 0; c < G.run.chapters.length && !node; c++)
    for (var i = 0; i < G.run.chapters[c].nodes.length; i++)
      if (G.run.chapters[c].nodes[i].type === type) { node = G.run.chapters[c].nodes[i]; break; }
  if (!node) return null;
  G.run.chapterIndex = G.run.campaignMap ? 0 : node.chapter - 1;
  G.run.available = [node.id];
  G.npc.talked = true;
  chooseNode(node.id);
  return node.id;
}
function debugGotoBoss(kind) {
  if (!G.run) debugStartRun("normal");
  var node = null;
  for (var c = 0; c < G.run.chapters.length && !node; c++)
    for (var i = 0; i < G.run.chapters[c].nodes.length; i++)
      if (G.run.chapters[c].nodes[i].bossKind === kind) { node = G.run.chapters[c].nodes[i]; break; }
  if (!node) return null;
  G.run.chapterIndex = G.run.campaignMap ? 0 : node.chapter - 1;
  G.run.available = [node.id];
  G.npc.talked = true;
  chooseNode(node.id);
  return node.id;
}
function updateDebugPanel() {
  if (!debugOn || !G) return;
  var alive = G.enemies.filter(function (e) { return !e.dead; }).length;
  debugStats.textContent =
    "DEBUG · " + Math.round(PERF.fps) + " fps · quadro " + PERF.frameMs.toFixed(1) + "ms" +
    " · trabalho " + PERF.workMs.toFixed(2) + "ms (máx " + PERF.workMax.toFixed(1) + ")" +
    " · estado " + G.state + " · cap " + G.chapter +
    " · nó " + (G.node ? G.node.type + "/" + (G.mission ? G.mission.kind : "-") : "-") +
    " · onda " + G.wave +
    " · inimigos " + alive + "+" + G.queue.length + " na fila" +
    " · efeitos " + fxList.length + "/" + FX_MAX + " (+" + ambientFx.length + " ambiente)" +
    " · moedas " + G.coins + " · drops " + G.pickups.length +
    " · fogo " + G.firePatches.length + "/" + HORDE.fireTrailMax +
    " · tornado " + (G.tornado ? G.tornado.kind + "/" + G.tornado.phase : "—") +
    " · partículas " + G.particles.length + " · números " + G.floaters.length +
    " · vida " + Math.ceil(G.player.hp) + "/" + G.player.maxHp +
    " · combo " + G.player.comboShown + "/3" +
    " · arma " + G.build.weapon + " · hab " + G.build.ability +
    " (" + G.player.abilityCd.toFixed(1) + "s) · relíquias " + G.build.relics.length +
    " · fusões " + G.build.fusions.length + " · escudo " + Math.ceil(G.player.shield) +
    " · evento " + (dynamicEventActive()
      ? G.eventDirector.active.id + "/" + G.eventDirector.active.phase + " " +
        Math.ceil(G.eventDirector.active.t) + "s"
      : G.eventDirector.plan ? "planejado " + G.eventDirector.plan.id + " em " +
        Math.max(0, G.eventDirector.plan.triggerAt - G.eventDirector.plan.elapsed).toFixed(1) + "s"
      : "—") +
    " · diretor " + G.eventDirector.lastDecision +
    " · missão ◆ " + (missionManager().active
      ? missionManager().active.defId + " " +
        sideMissionProgress(missionManager().active,
          G.eventDirector.active).text
      : "—") +
    " · log " + missionManager().log.length +
    " · arma temp " + (G.tempWeapon
      ? G.tempWeapon.id + " " + G.tempWeapon.t.toFixed(1) + "s"
      : G.tempDrops.length ? "no mapa ×" + G.tempDrops.length : "—") +
    " (pressão " + (G.tempDirector && G.tempDirector.lastPressure
      ? G.tempDirector.lastPressure.score.toFixed(1) : "-") +
    ", recarga " + (G.tempDirector ? G.tempDirector.cooldown.toFixed(0) : "-") + "s)";
}
debugPanel.addEventListener("click", function (ev) {
  var btn = ev.target.closest ? ev.target.closest("[data-dbg]") : null;
  if (!btn) return;
  AudioSys.init();
  var a = btn.getAttribute("data-dbg");
  if (a === "wave1") debugGotoWave(1);
  else if (a === "wave2") debugGotoWave(2);
  else if (a === "wave3") debugGotoWave(3);
  else if (a === "wave4") debugGotoWave(4);
  else if (a === "wave5") debugGotoWave(5);
  else if (a === "boss") debugGotoWave(6);
  else if (a === "tornado") debugForceTornado();
  else if (a === "special") debugForceSpecial();
  else if (a === "eventMeteor") debugForceDynamicEvent("chuva_meteoros");
  else if (a === "eventStorm") debugForceDynamicEvent("tempestade_eletrica");
  else if (a === "eventContaminated") debugForceDynamicEvent("area_contaminada");
  else if (a === "eventTreasure") debugForceDynamicEvent("tesouro_guardado");
  else if (a === "eventPortal") debugForceDynamicEvent("portal_dimensional");
  else if (a === "eventInvasion") debugForceDynamicEvent("invasao_alienigena");
  else if (a === "eventZombies") debugForceDynamicEvent("zumbis_roboticos");
  else if (a === "eventBull") debugForceDynamicEvent("touro_multiplicador");
  else if (a === "bossAlfa") debugForceDynamicEvent("touro_multiplicador", { alfa: true });
  else if (a === "bossEmperor") debugForceDynamicEvent("invasao_alienigena", { emperor: true });
  else if (a === "eventEnd") debugEndDynamicEvent();
  else if (a === "missionNext") debugForceSideMission();
  else if (a === "timeOfDay") debugCycleTimeOfDay();
  else if (a === "missionWin") debugCompleteSideMission();
  else if (a === "missionFail") debugFailSideMission();
  else if (a === "missionSecret") debugRevealSecret();
  else if (a === "relic") debugGiveRelic();
  else if (a === "merchant") { debugEnsurePlaying(); G.npc.talked = true; openMerchant(G.wave >= 5 ? 6 : 4); }
  else if (a === "choice") { debugEnsurePlaying(); G.npc.talked = true; if (!G.wave) G.wave = 2; openRelics(); }
  else if (a === "ability") { debugEnsurePlaying(); G.player.abilityCd = 0; tryAbility(); }
  else if (a === "coins") { debugEnsurePlaying(); gainCoins(100); updateHUD(); }
  else if (a === "weapon") {
    var order = ["facao", "laco", "estilingue", "enxada"];
    debugSetWeapon(order[(order.indexOf(G.build.weapon) + 1) % 4]);
  }
  else if (a === "tempLaser") debugForceTempWeapon("laser", true);
  else if (a === "tempShock") debugForceTempWeapon("choque", true);
  else if (a === "tempGrenade") debugForceTempWeapon("granada", true);
  else if (a === "tempTotal") debugForceTempWeapon("total", true);
  else if (a === "tempDrop") debugDropTempWeapon();
  else if (a === "tempHorde") debugTriggerTempHorde();
  else if (a === "heal") debugHeal();
  else if (a === "kill") debugKillPlayer();
  else if (a === "stress40") debugStress(40);
  else if (a === "stress60") debugStress(60);
  else if (a === "stress80") debugStress(80);
  else if (a === "fx") debugFxBurst();
  else if (a === "map") { if (!G.run) debugStartRun("normal"); else openMap(); }
  else if (a === "chapter2") {
    if (!G.run) debugStartRun("normal");
    G.run.chapterIndex = 1; G.chapter = 2; buildWorld(2); groundCache = null;
    G.run.available = G.run.chapters[1].layers[0].map(function(n){return n.id;});
    openMap("Debug: capítulo 2");
  }
  else if (a === "defend") debugGotoNode("defend");
  else if (a === "hunt") debugGotoNode("hunt");
  else if (a === "collect") debugGotoNode("collect");
  else if (a === "escort") debugGotoNode("escort");
  else if (a === "flee") debugGotoNode("flee");
  else if (a === "ecoCommons") ecoDebugSpawn("commons");
  else if (a === "ecoElite") ecoDebugSpawn("elite");
  else if (a === "ecoMiniboss") ecoDebugSpawn("miniboss");
  else if (a === "ecoSupreme") ecoDebugSpawn("supreme");
  else if (a === "explore1" && typeof exploreDebugEnter === "function") exploreDebugEnter();
  else if (a === "exploreMap" && typeof exploreOpenMap === "function") exploreOpenMap();
  else if (a === "exploreNight" && typeof exploreDebugNight === "function") exploreDebugNight();
  else if (a === "explorePortal" && typeof exploreDebugPortal === "function") exploreDebugPortal();
  else if (a === "king") debugGotoBoss("carcRei");
  else if (a === "boitata") debugGotoBoss("boitata");
  else if (a === "daily") debugStartRun("daily");
  else if (a === "aimIndicator") SETTINGS.aimIndicator = SETTINGS.aimIndicator === false;
  else if (a === "lightning") triggerLightning(G.player.x + 120, G.player.y - 60);
  else if (a === "close") setDebug(false);
  updateDebugPanel();
});
/* Painel de ajuste fino: sliders ligados ao TWEAK, aplicados ao vivo.
   Dano recalcula a build na hora; vida/orçamento valem para os próximos
   surgimentos; tornado/moedas valem a partir do próximo evento. */
var TWEAK_DEFS = [
  { key: "dmg", label: "Dano do jogador", min: 0.5, max: 2 },
  { key: "enemyHp", label: "Vida dos inimigos", min: 0.5, max: 2 },
  { key: "budget", label: "Orçamento de ameaça", min: 0.5, max: 2 },
  { key: "tornado", label: "Frequência de tornado", min: 0, max: 3 },
  { key: "coins", label: "Moedas ganhas", min: 0.5, max: 2 }
];
function applyTweak(key, value) {
  TWEAK[key] = value;
  if (key === "dmg" && G) recomputeBuild();
  updateHUD();
}
function renderTweakPanel() {
  var wrap = $("tweakRows");
  wrap.innerHTML = "";
  TWEAK_DEFS.forEach(function (def) {
    var row = document.createElement("div");
    row.className = "tweak-row";
    var lab = document.createElement("label");
    lab.textContent = def.label;
    lab.htmlFor = "tweak-" + def.key;
    var input = document.createElement("input");
    input.type = "range"; input.id = "tweak-" + def.key;
    input.min = def.min; input.max = def.max; input.step = 0.05;
    input.value = TWEAK[def.key];
    input.setAttribute("aria-label", def.label);
    var out = document.createElement("output");
    out.textContent = "×" + Number(TWEAK[def.key]).toFixed(2).replace(".", ",");
    input.addEventListener("input", function () {
      var v = parseFloat(input.value);
      out.textContent = "×" + v.toFixed(2).replace(".", ",");
      applyTweak(def.key, v);
    });
    row.appendChild(lab); row.appendChild(input); row.appendChild(out);
    wrap.appendChild(row);
  });
}
$("tweakResetBtn").addEventListener("click", function () {
  TWEAK_DEFS.forEach(function (def) { TWEAK[def.key] = 1; });
  if (G) recomputeBuild();
  renderTweakPanel();
  updateHUD();
});
renderTweakPanel();

/* gesto escondido no celular: 5 toques rápidos no selo da onda */
var pillTaps = [];
ui.wavePill.addEventListener("pointerdown", function () {
  var now = performance.now();
  pillTaps = pillTaps.filter(function (t) { return now - t < 2000; });
  pillTaps.push(now);
  if (pillTaps.length >= 5) { pillTaps = []; setDebug(!debugOn); }
});
if (/[?&#]debug\b/.test(window.location.search + window.location.hash)) setDebug(true);

