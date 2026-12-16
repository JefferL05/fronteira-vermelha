/* ---- Poeira, desbloqueios e personagens ---- */
function hasUnlock(id) { return SAVE.meta.unlocks.indexOf(id) >= 0; }
/* bônus meta valem na run normal; no Desafio do Dia, não (igual p/ todos) */
function runMeta(id) {
  return !!(G && G.run && G.run.mode !== "daily" && hasUnlock(id));
}
function charUnlocked(id) { return SAVE.characters.unlocked.indexOf(id) >= 0; }
function awardDust(n, why) {
  n = Math.max(0, Math.round(n));
  if (!n) return 0;
  SAVE.meta.dust += n;
  SAVE.meta.totalDust += n;
  if (G) G.dustRun = (G.dustRun || 0) + n;
  if (SAVE.meta.totalDust >= 200) unlockAchievement("poeira200");
  persistSave();
  return n;
}
function buyUnlock(id) {
  var u = META_BY_ID[id];
  if (!u || hasUnlock(id)) return false;
  if (SAVE.meta.dust < u.cost) { AudioSys.denied(); return false; }
  SAVE.meta.dust -= u.cost;
  SAVE.meta.unlocks.push(id);
  persistSave();
  AudioSys.buy();
  toast("✦ <b>" + u.name + "</b> desbloqueado para sempre neste aparelho.");
  renderMeta(); refreshStartScreen();
  return true;
}
function unlockCharacter(id, how) {
  if (!CHARACTERS[id] || charUnlocked(id)) return false;
  SAVE.characters.unlocked.push(id);
  persistSave();
  AudioSys.relic();
  toast("☾ <b>" + CHARACTERS[id].name + "</b> entrou para a turma! " +
    (how || "Escolha na tela de build."));
  if (SAVE.characters.unlocked.length >= 3) unlockAchievement("personagem_todos");
  renderMeta(); refreshStartScreen();
  return true;
}
function buyCharacter(id) {
  var c = CHARACTERS[id];
  if (!c || charUnlocked(id) || !c.dustCost) return false;
  if (SAVE.meta.dust < c.dustCost) { AudioSys.denied(); return false; }
  SAVE.meta.dust -= c.dustCost;
  persistSave();
  return unlockCharacter(id, "Comprado com Poeira de Estrada.");
}

/* ---- Conquistas e avisos ---- */
var toastQueue = [], toastBusy = false;
function toast(html) {
  toastQueue.push(html);
  if (!toastBusy) nextToast();
}
function nextToast() {
  var el = $("toast");
  if (!toastQueue.length) { toastBusy = false; el.classList.remove("show"); return; }
  toastBusy = true;
  el.innerHTML = toastQueue.shift();
  /* toast mora no canto superior direito; com minimapa visivel
     (exploracao 2.5D) ele desvia para nao cobrir o mapa */
  var mm = $("minimap25");
  el.classList.toggle("toast-mini-shift",
    !!(mm && !mm.classList.contains("hidden")));
  el.classList.add("show");
  setTimeout(nextToast, 3400);
}
function unlockAchievement(id) {
  if (!ACH_BY_ID[id] || SAVE.achievements[id]) return false;
  SAVE.achievements[id] = new Date().toISOString();
  if (G && G.run) (G.newAchievements = G.newAchievements || []).push(id);
  persistSave();
  AudioSys.objective();
  toast(glyphIco(ACH_BY_ID[id].icon) + " <b>Conquista: " + ACH_BY_ID[id].name + "</b><br>" + ACH_BY_ID[id].desc);
  return true;
}

/* ---- Continuar run (salva ao chegar no mapa e ao vencer um nó) ---- */
function serializeChapters() {
  return G.run.chapters.map(function (ch) {
    return ch.nodes.map(function (n) {
      return { id: n.id, chapter: n.chapter, layer: n.layer, row: n.row,
        type: n.type, mission: n.mission, bossKind: n.bossKind,
        x: n.x, y: n.y, next: n.next.slice(), optional: n.optional, seed: n.seed };
    });
  });
}
function persistRunSnapshot() {
  if (!G || !G.run || G.endRecorded) return;
  /* exploração nunca grava por cima da run salva de nós */
  if (G.run.mode === "explore") return;
  var node = G.node;
  var available = G.run.available.slice();
  var chapterIndex = G.run.chapterIndex, chapter = G.chapter;
  var hp = G.player.hp, finishedWin = false;
  if (node && G.run.completed.indexOf(node.id) >= 0) {
    if (node.type === "boss" && G.run.campaignMap) { finishedWin = true; available = []; }
    else if (node.type === "boss" && node.chapter === 2) { finishedWin = true; available = []; }
    else if (node.type === "boss" && node.chapter === 1) {
      chapterIndex = 1; chapter = 2;
      available = G.run.chapters[1].layers[0].map(function (n) { return n.id; });
      hp = Math.min(G.player.maxHp, hp + Math.round(G.player.maxHp * 0.35 * G.run.healMult));
    } else available = node.next.slice();
  }
  SAVE.stats.playTime += Math.max(0, G.time - (G.statsTimeSaved || 0));
  G.statsTimeSaved = G.time;
  SAVE.run = {
    v: 1, savedAt: new Date().toISOString(), mode: G.run.mode,
    campaignMap: G.run.campaignMap || 0,
    dailyKey: G.run.mode === "daily" ? dailyDateKey() : null,
    seed: G.run.seed,
    modifiers: G.run.modifiers.map(function (m) { return m.id; }),
    chapters: serializeChapters(),
    chapterIndex: chapterIndex, chapter: chapter,
    available: available, completed: G.run.completed.slice(),
    optionalDone: G.run.optionalDone, optionalTotal: G.run.optionalTotal,
    build: { character: G.build.character, weapon: G.build.weapon, ability: G.build.ability,
      relics: G.build.relics.slice(), fusions: G.build.fusions.slice(),
      evos: G.build.evos.slice(), banned: G.build.banned.slice(),
      origins: Object.assign({}, G.build.origins || {}),
      coinsEarned: G.build.coinsEarned, coinsSpent: G.build.coinsSpent,
      rerollsUsed: G.build.rerollsUsed, weaponUpgrades: G.build.weaponUpgrades,
      relicUpgrades: G.build.relicUpgrades },
    coins: G.coins, hp: hp, kills: G.kills, eliteKills: G.eliteKills,
    tornadoKills: G.tornadoKills, time: G.time,
    damageTakenTotal: G.damageTakenTotal, dustRun: G.dustRun || 0,
    reportNodes: G.reportNodes.slice(), finishedWin: finishedWin,
    missionLog: missionManager().log.slice(),
    items: Object.assign({}, G.items), itemSel: G.itemSel,
    rewardLedger: G.run.rewardLedger
      ? { total: G.run.rewardLedger.total,
          byChapter: Object.assign({}, G.run.rewardLedger.byChapter) }
      : { total: 0, byChapter: {} },
    pendingMissionRelic: !!G.pendingMissionRelic,
    secretsDoneRun: G.secretsDoneRun.slice(),
    startRelicPending: !!G.startRelicPending
  };
  persistSave();
  refreshStartScreen();
}
function clearSavedRun() {
  if (SAVE.run) { SAVE.run = null; persistSave(); }
  refreshStartScreen();
}
function savedRunSummary() {
  var r = SAVE.run;
  if (!r) return "";
  return (r.mode === "daily" ? "Desafio do Dia"
      : r.mode === "campaign" ? "Campanha · mapa " + r.campaignMap + " de 15"
      : "Run normal (prólogo)") +
    " · " + charDef(r.build.character).name +
    (r.mode === "campaign" ? "" : " · capítulo " + r.chapter) +
    " · " + r.completed.length + " nós vencidos" +
    " · vida " + Math.ceil(r.hp) +
    " · " + r.coins + " moedas" +
    " · " + r.build.relics.length + " relíquias";
}
function continueSavedRun() {
  var r = SAVE.run;
  if (!r) return false;
  AudioSys.init();
  clearTransientFx();
  resetGame();
  pendingMode = r.mode;
  G.build = { character: r.build.character, weapon: r.build.weapon, ability: r.build.ability,
    relics: r.build.relics.slice(), fusions: r.build.fusions.slice(),
    evos: r.build.evos.slice(), banned: r.build.banned.slice(),
    origins: Object.assign({}, r.build.origins || {}),
    coinsEarned: r.build.coinsEarned || 0, coinsSpent: r.build.coinsSpent || 0,
    rerollsUsed: r.build.rerollsUsed || 0, weaponUpgrades: r.build.weaponUpgrades || 0,
    relicUpgrades: r.build.relicUpgrades || 0 };
  var modifiers = (r.modifiers || []).map(function (id) {
    var found = null;
    DAILY_MODIFIERS.forEach(function (m) { if (m.id === id) found = m; });
    return found;
  }).filter(Boolean);
  var chapters = r.chapters.map(function (nodes, ci) {
    var layers = [];
    nodes.forEach(function (n) {
      (layers[n.layer] = layers[n.layer] || []).push(n);
    });
    layers.forEach(function (layer) { layer.sort(function (a, b) { return a.row - b.row; }); });
    return { chapter: nodes[0] ? nodes[0].chapter : ci + 1,
      nodes: nodes, layers: layers };
  });
  G.rng = rngFromSeed((r.seed ^ 0x9e3779b9) >>> 0);
  G.campaignMap = r.campaignMap || 0;
  pendingCampaignMap = r.campaignMap || 0;
  G.run = { mode: r.mode, seed: r.seed, modifiers: modifiers,
    campaignMap: r.campaignMap || 0, chapters: chapters,
    chapterIndex: r.chapterIndex, currentId: null,
    available: r.available.slice(), completed: r.completed.slice(),
    optionalDone: r.optionalDone || 0, optionalTotal: r.optionalTotal || 0,
    coinMult: 1, enemyMult: 1, healMult: 1, rewardMult: 1, eliteBonus: 0,
    tornadoEvery: 0, flyerBoost: false, startedAt: 0,
    rewardLedger: r.rewardLedger || { total: 0, byChapter: {} } };
  modifiers.forEach(function (m) {
    if (m.coinMult) G.run.coinMult *= m.coinMult;
    if (m.enemyMult) G.run.enemyMult *= m.enemyMult;
    if (m.healMult) G.run.healMult *= m.healMult;
    if (m.rewardMult) G.run.rewardMult *= m.rewardMult;
    if (m.eliteBonus) G.run.eliteBonus += m.eliteBonus;
    if (m.tornadoEvery) G.run.tornadoEvery = m.tornadoEvery;
    if (m.flyerBoost) G.run.flyerBoost = true;
  });
  if (r.items) { G.items = sanitizeItems(r.items); G.itemSel = r.itemSel || "bomba"; }
  G.chapter = r.chapter;
  G.coins = r.coins || 0;
  G.kills = r.kills || 0; G.eliteKills = r.eliteKills || 0;
  G.tornadoKills = r.tornadoKills || 0;
  G.time = r.time || 0; G.statsTimeSaved = G.time;
  G.damageTakenTotal = r.damageTakenTotal || 0;
  G.dustRun = r.dustRun || 0;
  G.reportNodes = (r.reportNodes || []).slice();
  missionManager().log = (r.missionLog || []).slice();
  G.pendingMissionRelic = !!r.pendingMissionRelic;
  G.secretsDoneRun = (r.secretsDoneRun || []).slice();
  G.npc.talked = r.completed.length > 0;
  buildWorld(CHAPTERS[G.chapter - 1].biome); groundCache = null;
  setScene(r.campaignMap ? "camp" + r.campaignMap
      : r.chapterIndex === 1 ? "mata_rio" : "praca_estrada",
    "entardecer", 0);
  recomputeBuild();
  G.player.hp = Math.max(1, Math.min(G.player.maxHp, r.hp));
  hideMetaScreens();
  ui.start.classList.add("hidden"); ui.end.classList.add("hidden");
  ui.pause.classList.add("hidden"); ui.build.classList.add("hidden");
  ui.hud.classList.remove("hidden");
  setControls(false);
  if (r.finishedWin) { endGame(true); return true; }
  if (r.startRelicPending && runMeta("reliquia_inicial")) {
    G.startRelicPending = true;
    G.afterRelic = "mapStart";
    openRelics();
    showBanner("DE VOLTA À ESTRADA", "Escolha sua relíquia de partida");
    updateHUD();
    return true;
  }
  openMap("Run restaurada do save deste aparelho. " + savedRunSummary() + ".");
  showBanner("DE VOLTA À ESTRADA", charDef(G.build.character).name +
    (r.campaignMap ? " · mapa " + r.campaignMap + " de 15"
      : " · capítulo " + G.chapter));
  updateHUD();
  return true;
}
/* nova run nunca apaga a salva sem o jogador escolher */
var pendingNewMode = "normal";
var pendingNewCampaignMap = 0;
function requestNewRun(mode, campaignMapIdx) {
  AudioSys.init();
  /* exploração não apaga nem sobrescreve a run salva: entra direto na build */
  if (mode === "explore") { openBuildScreen("explore", campaignMapIdx || 1); return; }
  if (mode === "explore25") { openBuildScreen("explore25", campaignMapIdx || 1); return; }
  pendingNewMode = mode === "daily" ? "daily" : mode === "campaign" ? "campaign" : "normal";
  pendingNewCampaignMap = pendingNewMode === "campaign" ? (campaignMapIdx || 1) : 0;
  if (SAVE.run) {
    $("confirmText").textContent = "Você tem uma run salva neste aparelho: " +
      savedRunSummary() + ". Começar uma nova apaga essa run salva (poeira, desbloqueios e conquistas ficam).";
    $("confirmScreen").classList.remove("hidden");
    $("confirmContinueBtn").focus();
    return;
  }
  openBuildScreen(pendingNewMode, pendingNewCampaignMap);
}

/* ---- Campanha: conclusão, desbloqueio sequencial e tela dos 15 mapas ---- */
function completeCampaignMap(idx) {
  if (!SAVE.campaign) SAVE.campaign = { unlocked: 1, completed: [], prologueDone: false };
  var first = SAVE.campaign.completed.indexOf(idx) < 0;
  if (first) SAVE.campaign.completed.push(idx);
  SAVE.campaign.completed.sort(function (a, b) { return a - b; });
  SAVE.campaign.unlocked = Math.max(SAVE.campaign.unlocked,
    Math.min(15, idx + 1));
  var dust = awardDust(first ? 8 + idx * 2 : 4, "campanha");
  G.campaignReward = { map: idx, first: first, dust: dust,
    next: idx < 15 ? idx + 1 : 0 };
  if (SAVE.campaign.completed.length >= 1) unlockAchievement("campanha1");
  if (SAVE.campaign.completed.length >= 8) unlockAchievement("campanha8");
  if (SAVE.campaign.completed.length >= 15) unlockAchievement("campanha15");
  persistSave();
  return G.campaignReward;
}
function renderCampaignScreen() {
  var camp = SAVE.campaign || { unlocked: 1, completed: [], prologueDone: false };
  $("campaignIntro").innerHTML =
    "Progresso salvo neste aparelho: <b>" + camp.completed.length +
    " de 15 mapas vencidos</b>" +
    (camp.prologueDone ? " · prólogo vencido ✓" : " · prólogo ainda aberto na Run Clássica") +
    "<span class='camp-intro-short'> · toque num mapa liberado para jogar; " +
    "EXPLORAR e EXPLORAR 2.5D abrem a exploração livre do mapa.</span>" +
    "<span class='camp-intro-long'>. Cada mapa tem bioma, mecânica ambiental, 5 comuns, 2 elites, 1 mini-chefe e um chefe " +
    "que destrói a arena em fases. Vença o chefe para desbloquear o próximo; " +
    "mapas liberados podem ser revisitados por recompensa menor. " +
    "<b>" + uiIco("mapa", "", "🗺") + "Exploração livre:</b> todo mapa desbloqueado também pode ser " +
    "<b>explorado livremente</b> (botão EXPLORAR) — mundo amplo com 5–6 regiões, " +
    "ao lado da run de nós, sem apagar sua run salva. Derrotar o chefe na " +
    "exploração rende Poeira, mas <b>não desbloqueia o próximo mapa</b>. " +
    "<b>" + uiIco("portal", "", "◆") + "EXPLORAR 2.5D (piloto):</b> o mesmo mundo em perspectiva inclinada, " +
    "com alturas, ponte, oclusão e minimapa — progresso próprio, ao lado dos outros modos.</span>";
  var grid = $("campaignGrid");
  grid.innerHTML = "";
  CAMPAIGN_MAPS.forEach(function (m) {
    var done = camp.completed.indexOf(m.idx) >= 0;
    var locked = m.idx > camp.unlocked;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "camp-card" + (done ? " done" : !locked ? " next" : "");
    b.disabled = locked;
    b.setAttribute("aria-label", "Mapa " + m.idx + ": " + m.name +
      (locked ? " (bloqueado — vença o mapa " + (m.idx - 1) + ")"
        : done ? " (vencido, revisitar)" : " (jogar)"));
    b.innerHTML =
      "<div class='camp-swatch' style='background:linear-gradient(90deg," +
        m.ground + "," + m.accent + "," + m.glow + ")'></div>" +
      "<span class='camp-num'>MAPA " + m.idx + " DE 15</span>" +
      "<h3>" + m.name + "</h3>" +
      "<p class='camp-boss'>" + uiIco("boss", "", "♛") + m.boss + "</p>" +
      "<p class='camp-detail'><b>Inimigos:</b> " + m.enemies.map(function (e) { return e[0]; }).join(" · ") + "</p>" +
      "<p class='camp-detail'><b>" + m.mechName + ".</b> " + m.mechDesc + "</p>" +
      "<div class='camp-state'>" + (locked
        ? uiIco("cadeado", "", "🔒") + "Vença o mapa " + (m.idx - 1) + " para desbloquear"
        : done ? uiIco("check", "", "✓") + "Vencido — tocar para revisitar"
        : uiIco("play", "", "▶") + "Jogar este mapa") + "</div>";
    b.addEventListener("click", function () {
      AudioSys.init();
      $("campaignScreen").classList.add("hidden");
      requestNewRun("campaign", m.idx);
    });
    if (!locked) {
      /* exploração livre: todo mapa desbloqueado, ao lado da run de nós */
      var wrap = document.createElement("div");
      wrap.className = "camp-wrap";
      wrap.appendChild(b);
      var ex = document.createElement("button");
      ex.type = "button";
      ex.className = "camp-explore-btn";
      ex.id = "exploreMap" + m.idx + "Btn";
      var regionTotal = typeof exploreRegionCount === "function"
        ? exploreRegionCount(m.idx) : 5;
      ex.setAttribute("aria-label",
        "Explorar livremente o Mapa " + m.idx + ", " + m.name);
      var exSave = (SAVE.explore && SAVE.explore[m.idx]) || null;
      var found = exSave ? [1, 2, 4, 8, 16, 32].filter(function (bit) {
        return exSave.regions & bit; }).length : 0;
      ex.innerHTML = uiIco("mapa", "", "🗺") + "EXPLORAR" +
        "<small>Mapa " + m.idx + " · exploração livre · " + regionTotal + " regiões" +
        (found ? " · " + found + "/" + regionTotal + " descobertas" : "") +
        (exSave && exSave.boss ? " · " + m.boss + " derrotado ✓" : "") + "</small>";
      (function (mapIdx) {
        ex.addEventListener("click", function () {
          AudioSys.init();
          $("campaignScreen").classList.add("hidden");
          requestNewRun("explore", mapIdx);
        });
      })(m.idx);
      wrap.appendChild(ex);
      var ex25 = document.createElement("button");
      ex25.type = "button";
      ex25.className = "camp-explore-btn camp-explore25-btn";
      ex25.id = "explore25Map" + m.idx + "Btn";
      ex25.setAttribute("aria-label",
        "Explorar o Mapa " + m.idx + ", " + m.name + ", no piloto 2.5D");
      var ex25Save = (SAVE.explore25 && SAVE.explore25[m.idx]) || null;
      var found25 = ex25Save ? [1, 2, 4, 8, 16, 32].filter(function (bit) {
        return ex25Save.regions & bit; }).length : 0;
      ex25.innerHTML = uiIco("portal", "", "◆") + "<span class='camp-explore-label'>EXPLORAR </span>2.5D" +
        "<small>Mapa " + m.idx + " · piloto inclinado · alturas, ponte e minimapa" +
        (found25 ? " · " + found25 + "/" + (m.idx === 4 ? 6 : regionTotal) + " regiões" : "") +
        (ex25Save && ex25Save.boss ? " · " + m.boss + " derrotado ✓" : "") + "</small>";
      (function (mapIdx) {
        ex25.addEventListener("click", function () {
          AudioSys.init();
          $("campaignScreen").classList.add("hidden");
          requestNewRun("explore25", mapIdx);
        });
      })(m.idx);
      wrap.appendChild(ex25);
      grid.appendChild(wrap);
    } else {
      grid.appendChild(b);
    }
  });
}
function openCampaignScreen() {
  AudioSys.init();
  hideMetaScreens();
  renderCampaignScreen();
  $("campaignScreen").classList.remove("hidden");
  $("campaignBackBtn").focus();
  if (typeof updateScrollHints === "function") updateScrollHints();
}

/* ---- Fim de run: estatísticas, histórico, poeira e desbloqueios ---- */
function recordRunEnd(won, score) {
  if (!G.run || G.endRecorded) return;
  if (G.run.mode === "explore") return; /* exploração não é fim de run */
  G.endRecorded = true;
  var st = SAVE.stats;
  st.runs++; if (won) st.wins++; else st.losses++;
  st.playTime += Math.max(0, G.time - (G.statsTimeSaved || 0));
  G.statsTimeSaved = G.time;
  if (score > st.bestScore) st.bestScore = score;
  if (G.run.mode === "daily") {
    st.dailyRuns++; if (won) st.dailyWins++;
    awardDust(META_EARN.dailyFinish + (won ? META_EARN.dailyWinExtra : 0), "desafio");
    unlockAchievement("desafio1");
    if (won) unlockAchievement("desafio_vitoria");
  }
  if (won && G.run.mode !== "campaign") {
    awardDust(META_EARN.win, "vitória");
    unlockAchievement("primeira_vitoria");
    unlockCharacter("cacador", "Venceu uma run completa.");
  } else if (won && G.run.mode === "campaign") {
    awardDust(6, "mapa da campanha");
  }
  unlockAchievement("primeira_run");
  SAVE.history.unshift({
    date: new Date().toISOString(), mode: G.run.mode,
    campaignMap: G.run.campaignMap || 0,
    character: G.build.character, weapon: G.build.weapon, ability: G.build.ability,
    relics: G.build.relics.length, fusions: G.build.fusions.length,
    nodes: G.run.completed.length, chapter: G.chapter,
    result: won ? "vitória" : "derrota", score: score,
    time: Math.round(G.time), kills: G.kills, dust: G.dustRun || 0,
    sideDone: missionManager().log.filter(function (e) {
      return e.kind === "secundaria" && e.result === "cumprida"; }).length,
    sideFailed: missionManager().log.filter(function (e) {
      return e.kind === "secundaria" && e.result === "falhada"; }).length,
    secrets: missionManager().log.filter(function (e) {
      return e.kind === "secreta" && e.result === "cumprida"; }).length
  });
  SAVE.history = SAVE.history.slice(0, 10);
  SAVE.run = null;
  persistSave();
  refreshStartScreen();
}

/* ---- Telas de progressão ---- */
/* de onde cada tela foi aberta, para o "voltar" cair no lugar certo:
   campanha volta para a Nova Jornada; poeira/conquistas voltam para o Guia */
var screenReturn = { campaign: null, meta: null, ach: null, settings: null };
function hideMetaScreens() {
  ["metaScreen", "achScreen", "settingsScreen", "confirmScreen", "campaignScreen",
   "journeyScreen", "guideScreen", "creditsScreen"].forEach(function (id) {
    $(id).classList.add("hidden");
  });
}
/* fecha uma tela sobreposta e devolve o jogador (e o foco) à origem */
function closeMetaScreen(id) {
  $(id).classList.add("hidden");
  refreshStartScreen();
  var back = id === "campaignScreen" ? screenReturn.campaign
    : id === "metaScreen" ? screenReturn.meta
    : id === "achScreen" ? screenReturn.ach
    : id === "settingsScreen" ? screenReturn.settings : null;
  if (back === "journey") {
    $("journeyScreen").classList.remove("hidden");
    $("campaignBtn").focus();
  } else if (back === "guide") {
    $("guideScreen").classList.remove("hidden");
    $(id === "achScreen" ? "achBtn" : "metaBtn").focus();
  } else if (id === "settingsScreen") $("settingsBtn").focus();
  else if (id === "campaignScreen")
    $(back === "menu" ? "mapsBtn" : "newJourneyBtn").focus();
  if (typeof updateScrollHints === "function") updateScrollHints();
}
function refreshStartScreen() {
  if (!SAVE) return;
  var cont = $("continueBtn"), sub = $("continueSub");
  var contLabel = cont.querySelector(".menu-label");
  if (SAVE.run) {
    cont.disabled = false;
    if (contLabel) contLabel.firstChild.textContent = "Continuar";
    if (sub) sub.textContent = savedRunSummary();
    cont.setAttribute("aria-label", "Continuar a run salva: " + savedRunSummary());
  } else {
    cont.disabled = true;
    if (contLabel) contLabel.firstChild.textContent = "Continuar";
    if (sub) sub.textContent = "nenhuma run salva neste aparelho";
    cont.setAttribute("aria-label", "Continuar (nenhuma run salva neste aparelho)");
  }
  var jc = $("journeyCampaignInfo");
  if (jc) {
    var camp = SAVE.campaign || { unlocked: 1, completed: [] };
    jc.textContent = camp.completed.length + " de 15 mapas vencidos" +
      (camp.completed.length >= 15 ? " — a fortaleza caiu. Revisite quando quiser."
        : " — próximo: mapa " + camp.unlocked + ", " +
          (typeof campaignMap === "function" && campaignMap(camp.unlocked)
            ? campaignMap(camp.unlocked).name : ""));
  }
  $("saveNotice").textContent = SAVE_NOTICE || "";
}
function portraitSVG(c) {
  var P = c.palette;
  var hat = c.id === "benzedeira"
    ? "<rect x='14' y='2' width='16' height='8' fill='" + P.hair + "'/>" +
      "<rect x='26' y='0' width='10' height='9' fill='" + P.hair + "'/>"
    : c.id === "cacador"
    ? "<rect x='9' y='8' width='26' height='5' fill='" + P.hat + "'/>" +
      "<rect x='14' y='1' width='16' height='8' fill='" + P.hatTop + "'/>" +
      "<rect x='14' y='7' width='16' height='3' fill='" + P.hatBand + "'/>"
    : "<rect x='5' y='9' width='34' height='6' fill='" + P.hat + "'/>" +
      "<rect x='12' y='1' width='20' height='9' fill='" + P.hatTop + "'/>" +
      "<rect x='12' y='8' width='20' height='4' fill='" + P.hatBand + "'/>";
  var legs = c.id === "benzedeira"
    ? "<rect x='10' y='40' width='24' height='10' fill='" + P.pants + "'/>" +
      "<rect x='7' y='47' width='30' height='5' fill='" + P.pantsDark + "'/>"
    : "<rect x='13' y='40' width='8' height='10' fill='" + P.pants + "'/>" +
      "<rect x='24' y='40' width='8' height='10' fill='" + P.pantsDark + "'/>";
  return "<svg class='portrait' viewBox='0 0 44 52' aria-hidden='true'>" +
    "<rect x='7' y='27' width='31' height='16' fill='rgba(13,7,4,.85)'/>" +
    "<rect x='12' y='11' width='21' height='17' fill='rgba(13,7,4,.85)'/>" + hat +
    "<rect x='14' y='13' width='17' height='13' fill='" + P.skin + "'/>" +
    "<rect x='24' y='18' width='4' height='4' fill='#241a10'/>" +
    "<rect x='13' y='25' width='19' height='5' fill='" + P.scarf + "'/>" +
    "<rect x='9' y='29' width='27' height='13' fill='" + P.poncho + "'/>" +
    "<rect x='9' y='29' width='27' height='4' fill='" + P.ponchoLight + "'/>" +
    "<rect x='20' y='29' width='5' height='13' fill='" + P.stripe + "'/>" + legs + "</svg>";
}
function renderMeta() {
  $("metaDustLine").innerHTML = uiIco("poeira", "", "✦") + SAVE.meta.dust +
    " DE POEIRA · " + SAVE.meta.totalDust + " JUNTADAS NO TOTAL";
  $("metaEarnTable").innerHTML = "<b>Como ganha:</b> nó de missão vencido +" + META_EARN.node +
    " · comerciante/descanso/evento +" + META_EARN.choiceNode +
    " · mini-chefe +" + META_EARN.miniboss + " · chefe +" + META_EARN.boss +
    " · objetivo opcional +" + META_EARN.optional +
    " · vencer a run +" + META_EARN.win +
    " · terminar o Desafio do Dia +" + META_EARN.dailyFinish +
    " (+" + META_EARN.dailyWinExtra + " se vencer)" +
    " · missões secundárias ◆ e secretas ★ pagam conforme a pílula do canto. Uma run vencida rende cerca de 60–80; " +
    "o primeiro desbloqueio cai em 1–2 runs.";
  var grid = $("unlockGrid");
  grid.innerHTML = "";
  META_UNLOCKS.forEach(function (u) {
    var owned = hasUnlock(u.id);
    var card = document.createElement("div");
    card.className = "unlock-card" + (owned ? " owned" : "");
    card.innerHTML = "<h3>" + u.name + "</h3><p>" + u.desc + "</p>";
    var b = document.createElement("button");
    b.type = "button"; b.className = "buy-btn";
    b.innerHTML = owned ? uiIco("check", "", "✓") + "Desbloqueado"
      : uiIco("poeira", "", "✦") + "Desbloquear por " + u.cost + " de poeira" +
        (SAVE.meta.dust < u.cost ? " (faltam " + (u.cost - SAVE.meta.dust) + ")" : "");
    b.disabled = owned || SAVE.meta.dust < u.cost;
    b.addEventListener("click", function () { buyUnlock(u.id); });
    card.appendChild(b);
    grid.appendChild(card);
  });
  var cg = $("metaCharGrid");
  cg.innerHTML = "";
  Object.keys(CHARACTERS).forEach(function (id) {
    var c = CHARACTERS[id], owned = charUnlocked(id);
    var card = document.createElement("div");
    card.className = "unlock-card" + (owned ? " owned" : "");
    card.innerHTML = portraitSVG(c) + "<h3 style='text-align:center'>" + c.name + "</h3>" +
      "<p>" + c.desc + "</p><p style='margin-top:6px'><b style='color:#ffd166'>Vida " + c.hp +
      " · velocidade " + c.speed + " · esquiva " + String(c.dodgeCd).replace(".", ",") + "s</b>" +
      " · sugere " + WEAPONS[c.weapon].name + " + " + ABILITIES[c.ability].name + ".</p>" +
      (owned ? "" : "<p style='margin-top:6px;color:#ffd166'><b>Como libera:</b> " + c.unlockText + ".</p>");
    var b = document.createElement("button");
    b.type = "button"; b.className = "buy-btn";
    b.innerHTML = owned ? uiIco("check", "", "✓") + "Na turma"
      : uiIco("poeira", "", "✦") + "Liberar por " + c.dustCost + " de poeira" +
        (SAVE.meta.dust < c.dustCost ? " (faltam " + (c.dustCost - SAVE.meta.dust) + ")" : "");
    b.disabled = owned || SAVE.meta.dust < c.dustCost;
    b.addEventListener("click", function () { buyCharacter(id); });
    card.appendChild(b);
    cg.appendChild(card);
  });
}
function renderAchievements() {
  var st = SAVE.stats;
  var cells = [
    [st.runs, "Runs"], [st.wins, "Vitórias"], [st.kills, "Abates no total"],
    [st.nodes, "Nós vencidos"], [st.elites, "Elites"], [st.tornadoKills, "Abates no vento"],
    [st.optionals, "Opcionais"], [st.sideDone || 0, "Secundárias ◆"],
    [st.secrets || 0, "Segredos ★"], [fmtTime(st.playTime), "Tempo de jogo"],
    [st.bestScore, "Melhor pontuação"]
  ];
  $("achStats").innerHTML = cells.map(function (c) {
    return "<div class='stat'><b>" + c[0] + "</b><span>" + c[1] + "</span></div>";
  }).join("");
  $("achList").innerHTML = ACHIEVEMENTS.map(function (a) {
    var when = SAVE.achievements[a.id];
    var hiddenSecret = a.secret && !when;
    return "<div class='ach-item" + (when ? "" : " locked") + "'><span class='ico'>" +
      (when ? glyphIco(a.icon) : hiddenSecret ? uiIco("estrela", "", "★")
        : uiIco("cadeado", "", "🔒")) + "</span><div><h3>" +
      (hiddenSecret ? "??? · segredo da fronteira" : a.name) + "</h3><p>" +
      (hiddenSecret ? a.hint : a.desc) + "</p>" +
      (when ? "<span class='when'>" + uiIco("check", "", "✓") + when.slice(0, 10).split("-").reverse().join("/") + "</span>" : "") +
      "</div></div>";
  }).join("");
  $("histList").innerHTML = SAVE.history.length ? SAVE.history.map(function (h) {
    return "<div class='hist-item'><b>" + (h.result === "vitória"
        ? uiIco("boss", "", "♛") + "Vitória" : uiIco("maldicao", "", "✝") + "Derrota") +
      "</b> · " + (h.mode === "daily" ? "Desafio do Dia" : "Run normal") +
      " · " + charDef(h.character).name + " de " + (WEAPONS[h.weapon] ? WEAPONS[h.weapon].name : h.weapon) +
      " + " + (ABILITIES[h.ability] ? ABILITIES[h.ability].name : h.ability) +
      "<br>" + h.nodes + " nós · cap. " + h.chapter + " · " + h.relics + " relíquias" +
      (h.fusions ? " · " + h.fusions + " fusões" : "") +
      " · " + h.kills + " abates" +
      (h.sideDone || h.sideFailed
        ? " · ◆ " + (h.sideDone || 0) + "/" +
          ((h.sideDone || 0) + (h.sideFailed || 0)) + " secundárias" : "") +
      (h.secrets ? " · ★ " + h.secrets + " segredo(s)" : "") +
      " · " + fmtTime(h.time || 0) +
      " · <b>" + h.score + " pontos</b> · +" + (h.dust || 0) + " de poeira" +
      "<br><span style='opacity:.75'>" + String(h.date || "").slice(0, 10).split("-").reverse().join("/") + "</span></div>";
  }).join("") : "<div class='hist-item'>Nenhuma run terminada ainda neste aparelho. A primeira entra aqui.</div>";
}
function fillSelect(sel, options, value) {
  sel.innerHTML = "";
  options.forEach(function (o) {
    var opt = document.createElement("option");
    opt.value = o.id; opt.textContent = o.name; opt.disabled = !!o.disabled;
    sel.appendChild(opt);
  });
  sel.value = value;
}
function renderSettings() {
  $("setMuteBtn").innerHTML = uiIco(AudioSys.muted ? "som_off" : "som", "", "♪") +
    "Som: " + (AudioSys.muted ? "desligado" : "ligado");
  $("musicVol").value = Math.round(SAVE.settings.musicVol * 100);
  $("musicVolOut").textContent = Math.round(SAVE.settings.musicVol * 100) + "%";
  $("sfxVol").value = Math.round(SAVE.settings.sfxVol * 100);
  $("sfxVolOut").textContent = Math.round(SAVE.settings.sfxVol * 100) + "%";
  $("setFxBtn").textContent = SETTINGS.reducedFx ? "Reduzidos" : "Normais";
  $("setSpritesBtn").textContent = SETTINGS.spriteStyle === "detalhado"
    ? "Detalhado (16/32-bit)" : SETTINGS.spriteStyle === "novos"
    ? "Novos (pixel art)" : "Clássicos";
  $("setQualitySel").value = SAVE.settings.quality || "auto";
  if (typeof syncCameraUI === "function") syncCameraUI();
  $("setTouchSizeSel").value = SAVE.settings.touchSize || "normal";
  $("setHudSel").value = SAVE.settings.hudMode || "compacto";
  $("joySens").value = Math.round((SAVE.settings.joySens || 1) * 100);
  $("joySensOut").textContent = Math.round((SAVE.settings.joySens || 1) * 100) + "%";
  fillSelect($("setCharSel"), Object.keys(CHARACTERS).map(function (id) {
    return { id: id, name: CHARACTERS[id].name + (charUnlocked(id) ? "" : " 🔒"),
             disabled: !charUnlocked(id) };
  }), SAVE.settings.character);
  fillSelect($("setWeaponSel"), Object.keys(WEAPONS).map(function (id) {
    return { id: id, name: WEAPONS[id].name };
  }), SAVE.settings.weapon);
  fillSelect($("setAbilitySel"), Object.keys(ABILITIES).map(function (id) {
    return { id: id, name: ABILITIES[id].name };
  }), SAVE.settings.ability);
  if (typeof padSyncSettingsUI === "function") padSyncSettingsUI();
  if (typeof syncMenuSettingsUI === "function") syncMenuSettingsUI();
}
function openMetaScreen(which, from) {
  AudioSys.init();
  hideMetaScreens();
  if (which === "meta") { screenReturn.meta = from || null; renderMeta(); $("metaScreen").classList.remove("hidden"); $("metaBackBtn").focus(); }
  else if (which === "ach") { screenReturn.ach = from || null; renderAchievements(); $("achScreen").classList.remove("hidden"); $("achBackBtn").focus(); }
  else if (which === "settings") { screenReturn.settings = from || null; renderSettings(); $("settingsScreen").classList.remove("hidden"); $("setMuteBtn").focus(); }
  updateScrollHints();
}
function phase5Key(k, ev) {
  if (k === "escape") {
    if (!$("confirmScreen").classList.contains("hidden")) {
      $("confirmScreen").classList.add("hidden"); return true;
    }
    var ids = ["metaScreen", "achScreen", "settingsScreen", "campaignScreen",
               "guideScreen", "creditsScreen", "journeyScreen"];
    for (var i = 0; i < ids.length; i++) {
      if (!$(ids[i]).classList.contains("hidden")) {
        if (typeof closeDarkScreen === "function" &&
            (ids[i] === "guideScreen" || ids[i] === "creditsScreen" ||
             ids[i] === "journeyScreen")) closeDarkScreen(ids[i]);
        else closeMetaScreen(ids[i]);
        return true;
      }
    }
  }
  return false;
}
/* dica de rolagem: aparece só quando há conteúdo abaixo — no painel
   inteiro ou na grade interna (loja/relíquias rolam só a grade) */
function updateScrollHints() {
  document.querySelectorAll(".panel").forEach(function (panel) {
    var hint = panel.querySelector(".scroll-hint");
    if (!hint) return;
    var grid = panel.querySelector(".relic-grid, .choice-grid");
    var scroller = (grid && grid.scrollHeight > grid.clientHeight + 4)
      ? grid : panel;
    var more = scroller.scrollHeight - scroller.clientHeight -
      scroller.scrollTop > 24;
    hint.classList.toggle("show", more);
  });
}
document.querySelectorAll(".panel").forEach(function (panel) {
  panel.addEventListener("scroll", updateScrollHints, { passive: true });
});
document.querySelectorAll(".relic-grid, .choice-grid").forEach(function (grid) {
  grid.addEventListener("scroll", updateScrollHints, { passive: true });
});
window.addEventListener("resize", updateScrollHints);

/* ---- Ligações das telas novas ---- */
$("continueBtn").addEventListener("click", function () { continueSavedRun(); });
$("metaBtn").addEventListener("click", function () { openMetaScreen("meta", "guide"); });
$("achBtn").addEventListener("click", function () { openMetaScreen("ach", "guide"); });
$("settingsBtn").addEventListener("click", function () { openMetaScreen("settings"); });
$("metaBackBtn").addEventListener("click", function () { closeMetaScreen("metaScreen"); });
$("achBackBtn").addEventListener("click", function () { closeMetaScreen("achScreen"); });
$("settingsBackBtn").addEventListener("click", function () { closeMetaScreen("settingsScreen"); });
$("confirmContinueBtn").addEventListener("click", function () {
  hideMetaScreens(); continueSavedRun();
});
$("confirmNewBtn").addEventListener("click", function () {
  hideMetaScreens(); clearSavedRun();
  openBuildScreen(pendingNewMode, pendingNewCampaignMap);
});
$("confirmBackBtn").addEventListener("click", function () { $("confirmScreen").classList.add("hidden"); });
$("setMuteBtn").addEventListener("click", function () {
  AudioSys.init();
  AudioSys.setMuted(!AudioSys.muted);
  SAVE.settings.muted = AudioSys.muted;
  persistSave(); applySettingsFromSave(); renderSettings();
});
$("musicVol").addEventListener("input", function () {
  AudioSys.init();
  SAVE.settings.musicVol = this.value / 100;
  $("musicVolOut").textContent = this.value + "%";
  AudioSys.setVolumes(SAVE.settings.musicVol, null);
  persistSave();
});
$("sfxVol").addEventListener("input", function () {
  AudioSys.init();
  SAVE.settings.sfxVol = this.value / 100;
  $("sfxVolOut").textContent = this.value + "%";
  AudioSys.setVolumes(null, SAVE.settings.sfxVol);
  persistSave();
});
$("sfxVol").addEventListener("change", function () { AudioSys.coin(); });
$("setSpritesBtn").addEventListener("click", function () {
  var order = ["detalhado", "novos", "classicos"];
  SETTINGS.spriteStyle = order[(order.indexOf(SETTINGS.spriteStyle) + 1) % 3];
  SETTINGS.spritesNew = SETTINGS.spriteStyle !== "classicos";
  SAVE.settings.spriteStyle = SETTINGS.spriteStyle;
  SAVE.settings.spritesNew = SETTINGS.spritesNew;
  persistSave(); renderSettings();
  if (typeof applySpritePortraits === "function") applySpritePortraits(document);
  if (typeof renderBuildScreen === "function") renderBuildScreen();
});
$("setFxBtn").addEventListener("click", function () {
  SETTINGS.reducedFx = !SETTINGS.reducedFx;
  SAVE.settings.reducedFx = SETTINGS.reducedFx;
  persistSave(); applySettingsFromSave(); renderSettings();
});
$("setQualitySel").addEventListener("change", function () {
  SAVE.settings.quality = setQualityMode(this.value);
  persistSave(); renderSettings();
});
$("setCameraSel").addEventListener("change", function () {
  /* preset novo volta ao enquadramento dele (pinça/roda zeram) */
  setCameraHeight(this.value, { resetUser: true, badge: true, persist: true });
  renderSettings();
});
$("setCharSel").addEventListener("change", function () {
  SAVE.settings.character = this.value;
  pendingBuild.character = this.value;
  persistSave(); refreshStartScreen();
});
$("setWeaponSel").addEventListener("change", function () {
  SAVE.settings.weapon = this.value;
  pendingBuild.weapon = this.value;
  persistSave();
});
$("setAbilitySel").addEventListener("change", function () {
  SAVE.settings.ability = this.value;
  pendingBuild.ability = this.value;
  persistSave();
});
$("exportBtn").addEventListener("click", function () {
  $("exportCode").value = exportSaveCode();
  $("settingsStatus").textContent = "Código gerado. Copie e guarde onde quiser (chat, bloco de notas) — ele restaura este save em outro aparelho.";
});
$("copySaveBtn").addEventListener("click", function () {
  if (!$("exportCode").value) $("exportCode").value = exportSaveCode();
  var ta = $("exportCode");
  ta.select();
  function done(ok) {
    $("settingsStatus").textContent = ok
      ? "Código copiado! Cole onde quiser guardar."
      : "Não consegui copiar automaticamente — selecione o código e copie na mão.";
  }
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(ta.value).then(function () { done(true); },
      function () { try { done(document.execCommand("copy")); } catch (e) { done(false); } });
  else { try { done(document.execCommand("copy")); } catch (e) { done(false); } }
});
var importArmed = false;
$("importBtn").addEventListener("click", function () {
  var btn = this;
  if (!importArmed) {
    importArmed = true;
    btn.textContent = "Tem certeza? Importar substitui o save atual — toque de novo";
    btn.classList.add("danger-btn", "armed");
    setTimeout(function () {
      importArmed = false;
      btn.textContent = "Importar (substitui o save atual)";
      btn.classList.remove("danger-btn", "armed");
    }, 6000);
    return;
  }
  importArmed = false;
  btn.textContent = "Importar (substitui o save atual)";
  btn.classList.remove("danger-btn", "armed");
  var res = importSaveCode($("importCode").value);
  $("settingsStatus").textContent = res.msg;
  if (res.ok) { $("importCode").value = ""; refreshDailyInfo(); }
});
var eraseArmed = false;
$("eraseBtn").addEventListener("click", function () {
  var btn = this;
  if (!eraseArmed) {
    eraseArmed = true;
    btn.textContent = "Apagar tudo mesmo? Toque de novo para confirmar";
    btn.classList.add("armed");
    setTimeout(function () {
      eraseArmed = false;
      btn.textContent = "Apagar save…";
      btn.classList.remove("armed");
    }, 6000);
    return;
  }
  eraseArmed = false;
  btn.textContent = "Apagar save…";
  btn.classList.remove("armed");
  eraseSave();
  $("settingsStatus").textContent = "Save apagado. Progresso, desbloqueios, conquistas e histórico zerados neste aparelho.";
});

/* ---- Inicialização da Fase 5 ---- */
loadSave();
applySettingsFromSave();
refreshStartScreen();
