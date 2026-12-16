"use strict";

/* Gancho de depuração (testes automatizados; partida de bot é simulação) */
window.__game = {
  get state() { return G.state; },
  get wave() { return G.wave; },
  get kills() { return G.kills; },
  get enemies() { return G.enemies.length + G.queue.length; },
  get playerHp() { return G.player.hp; },
  get relics() { return G.build.relics.slice(); },
  get build() {
    return { character: G.build.character, weapon: G.build.weapon, ability: G.build.ability,
      relics: G.build.relics.slice(), fusions: G.build.fusions.slice(),
      evos: G.build.evos.slice(), banned: G.build.banned.slice(),
      coinsEarned: G.build.coinsEarned, coinsSpent: G.build.coinsSpent,
      familyCounts: familyCounts() };
  },
  get perf() {
    return { fps: PERF.fps, frameMs: PERF.frameMs, workMs: PERF.workMs,
             workMax: PERF.workMax, frames: PERF.frames, longFrames: PERF.longFrames };
  },
  resetPerf: function () { PERF.workMax = 0; PERF.frames = 0; PERF.longFrames = 0; },
  camera: function () { return cameraSnapshot(); },
  setCameraHeight: function (preset) {
    setCameraHeight(preset, { resetUser: true, snap: true, persist: true });
    return cameraSnapshot();
  },
  setCameraUserZoom: function (z) {
    setCameraUserZoom(z, { snap: true, persist: true });
    return cameraSnapshot();
  },
  worldToScreen: function (x, y) { return worldToScreen(x, y); },
  screenToWorld: function (x, y) { return screenToWorld(x, y); },
  snapshot: function () {
    return {
      state: G.state, wave: G.wave, kills: G.kills, time: G.time,
      player: { x: G.player.x, y: G.player.y, hp: G.player.hp, maxHp: G.player.maxHp,
                dmg: G.player.dmg, speed: G.player.speed, dead: G.player.dead,
                combo: G.player.comboShown, dodgeCd: G.player.dodgeCd,
                iframes: G.player.iframes, facing: G.player.facing },
      npc: { x: G.npc.x, y: G.npc.y, talked: G.npc.talked },
      queue: G.queue.length,
      coins: G.coins, tornadoKills: G.tornadoKills, eliteKills: G.eliteKills,
      intermission: G.intermission ? { t: G.intermission.t, next: G.intermission.next } : null,
      tornado: G.tornado ? { kind: G.tornado.kind, phase: G.tornado.phase,
                             x: G.tornado.x, y: G.tornado.y, t: G.tornado.t } : null,
      blackoutT: G.blackoutT,
      dynamicEvent: dynamicEventSnapshot(),
      missions: missionSnapshot(), scene: sceneSnapshot(),
      pickups: G.pickups.map(function (pk) { return { kind: pk.kind, x: pk.x, y: pk.y, value: pk.value }; }),
      projectiles: G.projectiles.length, firePatches: G.firePatches.length,
      explosions: G.explosions.length,
      enemies: G.enemies.map(function (e) {
        return { type: e.type, elite: e.elite || null, x: e.x, y: e.y, hp: e.hp, maxHp: e.maxHp,
                 state: e.state, mode: e.mode || null,
                 dynamicEventId: e.dynamicEventId || null,
        dynamicEventRole: e.dynamicEventRole || null };
      }),
      boss: G.boss && !G.boss.dead ? { hp: G.boss.hp, maxHp: G.boss.maxHp, mode: G.boss.mode,
        kind: G.boss.bossKind, phase: G.boss.bossPhase, x: G.boss.x, y: G.boss.y, alt: G.boss.alt } : null,
      fx: fxList.length, ambientFx: ambientFx.length, particles: G.particles.length,
      relics: G.build.relics.slice(),
      items: Object.assign({}, G.items), itemSel: G.itemSel,
      tempWeapons: tempWeaponSnapshot(),
      buffT: G.player.buffT, veilT: G.player.veilT,
      build: { character: G.build.character, weapon: G.build.weapon, ability: G.build.ability,
        relics: G.build.relics.slice(), fusions: G.build.fusions.slice(),
        origins: Object.assign({}, G.build.origins || {}),
        evos: G.build.evos.slice(), banned: G.build.banned.slice(),
        coinsEarned: G.build.coinsEarned, coinsSpent: G.build.coinsSpent,
        familyCounts: familyCounts(),
        playerDmg: G.player.dmg, playerSpeed: G.player.speed,
        atkCdMax: G.player.atkCdMax, dodgeCdMax: G.player.dodgeCdMax,
        armor: G.player.armor, shield: G.player.shield,
        abilityCd: G.player.abilityCd, mods: G.player.mods, flags: G.player.flags },
      shots: G.shots.length, ally: !!G.ally, miniTornado: !!G.miniTornado,
      chapter: G.chapter,
      run: G.run ? { mode: G.run.mode, seed: G.run.seed, chapterIndex: G.run.chapterIndex,
        available: G.run.available.slice(), completed: G.run.completed.slice(),
        optionalDone: G.run.optionalDone, optionalTotal: G.run.optionalTotal,
        modifiers: G.run.modifiers.map(function(m){return m.id;}),
        rewardLedger: G.run.rewardLedger || null,
        route: G.run.chapters.map(function(c){return c.nodes.map(function(n){
          return { id:n.id, type:n.type, mission:n.mission, bossKind:n.bossKind, next:n.next.slice() }; }); }) } : null,
      node: G.node ? { id: G.node.id, type: G.node.type, mission: G.node.mission,
        chapter: G.node.chapter, optional: G.node.optional } : null,
      mission: G.mission ? { kind: G.mission.kind, active: G.mission.active, done: G.mission.done,
        collected: G.mission.collected, need: G.mission.need, calls: G.mission.calls,
        waveIdx: G.mission.waveIdx, targetDead: G.mission.targetDead,
        target: G.mission.target ? { hp: G.mission.target.hp, maxHp: G.mission.target.maxHp,
          x: G.mission.target.x, y: G.mission.target.y, dead: G.mission.target.dead } : null } : null,
      defense: G.defense ? { name: G.defense.name, hp: G.defense.hp, maxHp: G.defense.maxHp,
        x: G.defense.x, y: G.defense.y } : null,
      escort: G.escort ? { x: G.escort.x, y: G.escort.y, hp: G.escort.hp, moving: G.escort.moving } : null,
      exitZone: G.exitZone, score: computeScore(G.state === "victory"),
      daily: dailyInfo(), dailyBest: readDailyBest()
    };
  },
  start: startGame,
  openBuild: openBuildScreen,
  goToMenu: goToMenu,
  confirmBuild: confirmBuild,
  talk: function () { G.player.x = G.npc.x - 40; G.player.y = G.npc.y; tryTalk(); },
  advance: advanceDialogue,
  killAll: function () { G.queue = []; G.enemies.slice().forEach(function (e) { damageEnemy(e, 9999, 0); }); },
  killMainEnemies: function () {
    G.queue = [];
    G.enemies.slice().forEach(function (e) {
      if (!e.dynamicEventId) damageEnemy(e, 9999, 0);
    });
  },
  hurtEventCore: function (n) {
    var ev = activePortalCore();
    return ev ? damageEventCore(ev, n || 9999, 0, 0, "debug") : false;
  },
  hurtDynamicEventEnemies: function (n) {
    G.enemies.slice().forEach(function (e) {
      if (e.dynamicEventId) damageEnemy(e, n || 9999, 0, 0, "debug");
    });
  },
  hurtPlayer: function (n) { G.player.iframes = 0; damagePlayer(n, 0); },
  gotoWave: debugGotoWave,
  forceTornado: debugForceTornado,
  forceSpecial: debugForceSpecial,
  forceDynamicEvent: debugForceDynamicEvent,
  endDynamicEvent: debugEndDynamicEvent,
  dynamicEventsData: DYNAMIC_EVENTS,
  eventRaritiesData: EVENT_RARITIES,
  /* Fase 4 — MissionManager */
  sideMissionsData: SIDE_MISSIONS, secretMissionsData: SECRET_MISSIONS,
  missionRulesData: MISSION_RULES, missionsCatalog: missionCatalog,
  get missions() { return missionSnapshot(); },
  forceSideMission: debugForceSideMission,
  completeSideMission: debugCompleteSideMission,
  failSideMission: debugFailSideMission,
  revealSecret: debugRevealSecret,
  /* Cenários + iluminação dinâmica */
  sceneryPresetsData: SCENERY_PRESETS, timeOfDayData: TIME_OF_DAY,
  get scene() { return sceneSnapshot(); },
  setTimeOfDay: function (t) {
    var cur = sceneState(); setScene(cur.presetId, t, cur.seed);
    return sceneSnapshot();
  },
  cycleTimeOfDay: debugCycleTimeOfDay,
  get dynamicEvent() { return dynamicEventSnapshot(); },
  spawn: function (type, opts) { debugEnsurePlaying(); G.npc.talked = true; return spawnEnemy(type, opts || {}).uid; },
  get coins() { return G.coins; },
  get tornadoKills() { return G.tornadoKills; },
  enemiesData: ENEMIES, waveDefs: WAVE_DEFS, elitesData: ELITES,
  giveRelic: debugGiveRelic,
  setWeapon: debugSetWeapon,
  setAbility: debugSetAbility,
  useAbility: function () { G.player.abilityCd = 0; tryAbility(); },
  openMerchant: function (n) { debugEnsurePlaying(); G.npc.talked = true; openMerchant(n || 4); },
  openRelics: function () { debugEnsurePlaying(); G.npc.talked = true; openRelics(); },
  addCoins: function (n) { gainCoins(n); updateHUD(); return G.coins; },
  weaponsData: WEAPONS, abilitiesData: ABILITIES, relicsData: RELICS,
  /* Estudo 40 Mundos */
  consumablesData: CONSUMABLES, genRulesData: GEN_RULES,
  tempWeaponsData: TEMP_WEAPONS, tempRulesData: TEMP_RULES,
  get tempWeapon() { return tempWeaponSnapshot(); },
  forceTempWeapon: debugForceTempWeapon,
  dropTempWeapon: debugDropTempWeapon,
  triggerTempHorde: debugTriggerTempHorde,
  clearTempWeapons: function () { clearTempWeapons(true); return tempWeaponSnapshot(); },
  tempPressure: tempPressure,
  rollTempWeapon: function (n) {
    var counts = { laser: 0, choque: 0, granada: 0, total: 0 };
    for (var i = 0; i < (n || 1000); i++) counts[tempRollWeaponId(null)]++;
    return counts;
  },
  sealEffectsData: SEAL_EFFECTS, biomeSeal: biomeSeal,
  currentBiomeKey: currentBiomeKey, genAudit: genAudit,
  cappedRewardCoins: cappedRewardCoins,
  get items() { return Object.assign({}, G.items); },
  get itemSel() { return G.itemSel; },
  giveItem: function (id, n) { return addItem(id, n || 1); },
  useItem: useItem, cycleItem: cycleItem,
  familiesData: FAMILIES, fusionsData: FUSIONS, evosData: WEAPON_EVOS, shopData: SHOP,
  heal: debugHeal,
  killPlayer: debugKillPlayer,
  stress: debugStress,
  fxBurst: debugFxBurst,
  setDebug: setDebug,
  get debugOn() { return debugOn; },
  get combo() { return G.player.comboShown; },
  get hitStop() { return G.hitStop; },
  get reducedFx() { return SETTINGS.reducedFx; },
  setReducedFx: function (v) { SETTINGS.reducedFx = !!v; syncFxToggle(); },
  balance: BALANCE,
  chaptersData: CHAPTERS, bossesData: BOSSES, missionsData: MISSION_DEFS,
  campaignData: CAMPAIGN_MAPS,
  openCampaign: openCampaignScreen,
  startCampaignMap: function (idx, seed) {
    pendingCampaignMap = idx;
    pendingMode = "campaign";
    startRun("campaign", { character: "peao" }, seed);
    return G.run.campaignMap;
  },
  get campaign() {
    return JSON.parse(JSON.stringify(SAVE.campaign || null));
  },
  completeCampaignMap: completeCampaignMap,
  damageObstacleAt: function (x, y, dmg) {
    var o = obstacleAt(x, y, 30);
    return o ? { type: o.type, destroyed: damageObstacle(o, dmg || 999, "debug"),
      state: destructState(o), hp: o.hp } : null;
  },
  obstaclesSnapshot: function () {
    return obstacles.map(function (o) {
      return { type: o.type, x: o.x, y: o.y, w: o.w, h: o.h,
        hp: o.hp, maxHp: o.maxHp, state: destructState(o), dead: !!o.dead,
        destructible: !!o.destructible, missionTarget: !!o.missionTarget };
    });
  },
  get hazards() { return (G.hazards || []).map(function (h) {
    return { kind: h.kind, x: h.x, y: h.y, r: h.r };
  }); },
  get env() { return G.env ? { mech: G.env.mech, mapIdx: G.env.mapIdx,
    zones: G.env.zones.length, shrinkR: G.env.shrinkR } : null; },
  nodeTypesData: NODE_TYPES, dailyModifiersData: DAILY_MODIFIERS,
  startRun: debugStartRun,
  openMap: function () { if (!G.run) debugStartRun("normal"); else openMap(); },
  chooseNode: chooseNode,
  gotoNode: debugGotoNode,
  gotoBoss: debugGotoBoss,
  dailyInfo: dailyInfo,
  makeChapterMap: makeChapterMap,
  rngFromSeed: rngFromSeed,
  completeNode: function () { if (G.mission) completeMissionNode(); },
  hurtDefense: function (n) { damageDefense(n, null); },
  playtestReport: buildPlaytestReport,
  copyReport: copyPlaytestReport,
  get tweak() { return { dmg: TWEAK.dmg, enemyHp: TWEAK.enemyHp, budget: TWEAK.budget,
    tornado: TWEAK.tornado, coins: TWEAK.coins }; },
  setTweak: function (key, value) { applyTweak(key, value); renderTweakPanel(); return TWEAK[key]; },
  get quality() { return { mode: QUALITY.mode, tier: QUALITY.tier, dprCap: QUALITY.dprCap, particleCap: QUALITY.particleCap }; },
  setQuality: function (mode) {
    var m = setQualityMode(mode);
    if (typeof SAVE !== "undefined" && SAVE) { SAVE.settings.quality = m; persistSave(); }
    return m;
  },
  teleport: function (x, y) { G.player.x = x; G.player.y = y; clampCam(true); },
  /* Fase 5: save/meta/personagens/conquistas + passo de simulação */
  charactersData: CHARACTERS, metaUnlocksData: META_UNLOCKS, metaEarnData: META_EARN,
  achievementsData: ACHIEVEMENTS,
  get save() { return JSON.parse(JSON.stringify(SAVE)); },
  get dust() { return SAVE.meta.dust; },
  grantDust: function (n) { return awardDust(n, "debug"); },
  buyUnlock: buyUnlock, buyCharacter: buyCharacter,
  unlockCharacter: unlockCharacter, charUnlocked: charUnlocked,
  hasUnlock: hasUnlock, unlockAchievement: unlockAchievement,
  exportSave: exportSaveCode, importSave: importSaveCode, eraseSave: eraseSave,
  continueRun: continueSavedRun, requestNewRun: requestNewRun,
  get hasSavedRun() { return !!SAVE.run; },
  savedRunSummary: savedRunSummary,
  openJourney: function () { openDarkScreen("journeyScreen", "campaignBtn"); },
  openGuide: function (tab) { openDarkScreen("guideScreen", null); if (tab) renderGuideTab(tab); },
  openCredits: function () { openDarkScreen("creditsScreen", "creditsBackBtn"); },
  get guideTab() { return guideTabAtual; },
  openMeta: function () { openMetaScreen("meta"); },
  openAchievements: function () { openMetaScreen("ach"); },
  openSettings: function () { openMetaScreen("settings"); },
  setCharacter: function (id) {
    if (CHARACTERS[id]) { G.build.character = id; recomputeBuild(); }
    return G.build.character;
  },
  step: function (dt) { update(dt || 1 / 30); },
  anim: {
    SecondOrder: SecondOrder,
    personalities: ANIM_PERSONALITIES,
    aimAssist: AIM_ASSIST,
    chooseAimTarget: chooseAimTarget,
    aimThreatBonus: aimThreatBonus,
    VerletRope: VerletRope,
    windAt: windAt,
    animWeight: animWeight,
    animWindupVisual: animWindupVisual,
    triggerLightning: triggerLightning,
    get rodada2() { return rodada2Snapshot(); },
    get camera() { return cameraSnapshot(); },
    get aimIndicator() { return SETTINGS.aimIndicator !== false; },
    setAimIndicator: function (v) { SETTINGS.aimIndicator = !!v; return SETTINGS.aimIndicator; },
    get corpses() { return ANIM_CORPSES.length; },
    get playerAnim() {
      var a = G.player.anim;
      return a ? { key: a.key, lean: a.lean.y, squash: a.squash.y,
        bob: a.bob.y, appX: a.appX.y, pop: a.pop.y,
        aimUid: G.player.aimUid, aimCorrection: G.player.aimCorrection || 0 } : null;
    },
    enemyAnim: function (i) {
      var e = G.enemies[i || 0];
      return e && e.anim ? { type: e.type, key: e.anim.key,
        lean: e.anim.lean.y, squash: e.anim.squash.y, bob: e.anim.bob.y,
        appX: e.anim.appX.y, pop: e.anim.pop.y } : null;
    }
  },
  setBotInput: function (x, y) {
    BOT_INPUT = (x === null || x === undefined) ? null : { x: x, y: y };
  },
  botAttack: function () { tryAttack(); },
  botDodge: function () { tryDodge(); },
  botAbility: function () { tryAbility(); },
  /* Fase 6: estado do áudio p/ auditoria (sem tocar nada sozinho) */
  get audio() {
    return { started: !!AudioSys.ctx, muted: AudioSys.muted,
      musicVol: AudioSys.musicVol, sfxVol: AudioSys.sfxVol,
      mood: AudioSys.mood, pendingMood: AudioSys.pendingMood,
      tracks: Object.keys(AudioSys.TRACKS) };
  },
  setAudioVolumes: function (m, f) {
    AudioSys.setVolumes(m, f);
    if (typeof m === "number") SAVE.settings.musicVol = AudioSys.musicVol;
    if (typeof f === "number") SAVE.settings.sfxVol = AudioSys.sfxVol;
    persistSave();
    return { musicVol: AudioSys.musicVol, sfxVol: AudioSys.sfxVol };
  }
};
