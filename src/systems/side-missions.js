/* ===== Expansão Fase 4 — MissionManager =====
   Uma secundária ativa por vez, ligada ao evento dinâmico em cena; a
   missão principal do nó nunca é interrompida (se ela terminar antes, a
   secundária expira sem recompensa e sem travar nada). Progresso real
   lido do estado do evento/jogador, recompensa creditada uma única vez
   na resolução (cumprida/falhada/expirada é terminal), registro da run
   para o resumo de nó/fim de run e estatísticas reais no save. */
function newMissionManagerState() {
  return { active: null, log: [], seq: 0, lastResult: null,
    lastDecision: "sem missão secundária" };
}
function newSecretTrack() {
  return { dodges: 0, tornadoKills: 0, smashed: 0, destructibles: 0 };
}
function missionManager() {
  if (!G.missionManager) G.missionManager = newMissionManagerState();
  if (!G.secretTrack) G.secretTrack = newSecretTrack();
  return G.missionManager;
}
function missionNodeKey() {
  return G.node ? G.node.id : "onda-" + (G.wave || 0);
}
function missionNodeLabel() {
  if (G.node) return "Cap. " + G.node.chapter + " · " +
    (typeof nodeTitle === "function" ? nodeTitle(G.node) : G.node.type);
  return "Praça · onda " + Math.max(1, G.wave || 1);
}
function missionRewardText(reward) {
  if (!reward) return "sem recompensa";
  var parts = [];
  if (reward.relic) parts.push("escolha de relíquia no fim do nó");
  if (reward.coins) parts.push(reward.coins + " moedas");
  if (reward.heal) parts.push("cura " + reward.heal);
  if (reward.dust) parts.push(reward.dust + " de Poeira de Estrada");
  return parts.length ? parts.join(" · ") : "sem recompensa";
}
function sideMissionEligible(def, ev) {
  if (!def || !ev) return false;
  if (def.events.indexOf(ev.id) < 0) return false;
  if (def.chapters.indexOf(G.chapter) < 0) return false;
  if (def.requiresDefense &&
      !(G.defense && G.mission &&
        (G.mission.kind === "defend" || G.mission.kind === "escort")))
    return false;
  return true;
}
function missionSeedHash(str) {
  var h = 2166136261;
  for (var i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i); h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function pickSideMission(ev, forcedId) {
  var eligible = SIDE_MISSIONS.filter(function (def) {
    return sideMissionEligible(def, ev);
  });
  if (!eligible.length) return null;
  if (forcedId) {
    for (var i = 0; i < eligible.length; i++)
      if (eligible[i].id === forcedId) return eligible[i];
    return null;
  }
  /* determinístico: semente do nó/onda + semente do plano do evento.
     No Desafio do Dia todo mundo recebe a mesma secundária no mesmo nó. */
  var rng = rngFromSeed((eventContextSeed() ^ (ev.seed || 0) ^
    missionSeedHash(ev.id) ^ 0x6d697373) >>> 0);
  return eligible[Math.floor(rng() * eligible.length)];
}
function startSideMissionForEvent(ev, opts) {
  opts = opts || {};
  var mm = missionManager();
  if (mm.active) expireSideMission("substituída por novo evento");
  var def = pickSideMission(ev, opts.missionId || null);
  if (!def) {
    mm.lastDecision = "sem secundária elegível para " + ev.id;
    updateMissionPill();
    return null;
  }
  var m = {
    instanceId: def.id + "-" + (++mm.seq), defId: def.id, def: def,
    kind: def.kind, eventId: ev.id, eventInstanceId: ev.instanceId,
    state: "active", progress: 0, target: def.target || 0,
    nodeKey: missionNodeKey(), nodeLabel: missionNodeLabel(),
    flags: { hit: false, portalHit: false, colossusHit: false,
      colossusSeen: false, splits: 0, skyKills: 0, charges: 0,
      defenseHp0: G.defense ? G.defense.hp : 0,
      defenseThreshold: G.defense ? G.defense.hp * 0.7 : 0 },
    startedAt: G.time
  };
  mm.active = m;
  mm.lastDecision = "secundária ativa: " + def.id + " (" + ev.id + ")";
  missionPillState.expandedUntil = performance.now() + MISSION_RULES.pillExpandMs;
  missionPillState.resultUntil = 0;
  floater(G.player.x, G.player.y - 66,
    "◆ Missão secundária: " + def.name, def.color, 15);
  AudioSys.objective();
  updateMissionPill();
  return m;
}
function spawnTechCharges(ev) {
  var mm = missionManager(), m = mm.active;
  if (!m || m.defId !== "cargas_tecnologicas" ||
      m.eventInstanceId !== ev.instanceId || m.flags.chargesSpawned) return;
  m.flags.chargesSpawned = true;
  var rng = rngFromSeed(((ev.seed || 424242) ^ 0x7ec4a9) >>> 0);
  for (var i = 0; i < m.target; i++) {
    var pos = null;
    for (var tr = 0; tr < 24 && !pos; tr++) {
      var a = (i / m.target) * Math.PI * 2 + rng() * 1.1 + tr * 0.37;
      var d = 130 + rng() * 160;
      var x = clampWorld(ev.x + Math.cos(a) * d, 40);
      var y = clampWorldY(ev.y + Math.sin(a) * d * 0.78, 40);
      if (!collides(x, y, 20) &&
          Math.hypot(x - G.player.x, y - G.player.y) > 90) pos = { x: x, y: y };
    }
    if (!pos) pos = { x: clampWorld(ev.x + 140 + i * 60, 40),
      y: clampWorldY(ev.y + 80, 40) };
    addPickup("tech", pos.x, pos.y, 1);
    var pk = G.pickups[G.pickups.length - 1];
    if (pk) { pk.life = ev.duration + 15; pk.missionInstanceId = m.instanceId; }
  }
  floater(ev.x, ev.y - ev.radius * 0.45 - 52,
    "⚡ 3 cargas tecnológicas no chão!", "#7dd8ff", 15);
}
function creditMissionReward(def) {
  var reward = def.reward || {};
  var parts = [];
  if (reward.coins) {
    var gained = gainCoins(reward.coins);
    parts.push("+" + gained + " moedas");
  }
  if (reward.dust && typeof awardDust === "function") {
    var dust = awardDust(reward.dust, "missão");
    if (dust) parts.push("+" + dust + " de Poeira");
  }
  if (reward.heal) {
    var heal = Math.round(reward.heal *
      (G.player.mods ? G.player.mods.healMult : 1) *
      (G.run && G.run.healMult ? G.run.healMult : 1));
    var healed = Math.min(heal, G.player.maxHp - G.player.hp);
    G.player.hp += healed;
    parts.push("+" + Math.round(healed) + " de vida");
  }
  if (reward.relic) {
    G.pendingMissionRelic = true;
    parts.push("escolha de relíquia no fim do nó");
  }
  return parts.length ? parts.join(" · ") : "sem recompensa";
}
function recordMissionLog(entry) {
  var mm = missionManager();
  mm.log.push(entry);
  if (mm.log.length > 60) mm.log.splice(0, mm.log.length - 60);
  mm.lastResult = entry;
  return entry;
}
function resolveSideMission(result, reason) {
  var mm = missionManager(), m = mm.active;
  if (!m || m.state !== "active") return null;
  m.state = result;
  mm.active = null;
  /* cargas tecnológicas restantes somem com a missão (sem drop órfão) */
  for (var i = G.pickups.length - 1; i >= 0; i--)
    if (G.pickups[i].kind === "tech" &&
        G.pickups[i].missionInstanceId === m.instanceId)
      G.pickups.splice(i, 1);
  var rewardText = "sem recompensa";
  if (result === "cumprida") rewardText = creditMissionReward(m.def);
  var entry = recordMissionLog({
    id: m.defId, name: m.def.name, kind: m.kind, result: result,
    reason: reason || "", rewardText: rewardText,
    eventId: m.eventId, nodeKey: m.nodeKey, nodeLabel: m.nodeLabel,
    progress: m.progress, target: m.target
  });
  if (typeof SAVE !== "undefined" && SAVE) {
    if (result === "cumprida") {
      SAVE.stats.sideDone = (SAVE.stats.sideDone || 0) + 1;
      if (typeof unlockAchievement === "function") {
        unlockAchievement("secundaria1");
        if (SAVE.stats.sideDone >= 10) unlockAchievement("missoes10");
      }
    } else if (result === "falhada") {
      SAVE.stats.sideFailed = (SAVE.stats.sideFailed || 0) + 1;
    } else {
      SAVE.stats.sideExpired = (SAVE.stats.sideExpired || 0) + 1;
    }
    if (typeof persistSave === "function") persistSave();
  }
  mm.lastDecision = "secundária " + result + ": " + m.defId +
    (reason ? " (" + reason + ")" : "");
  missionPillState.resultEntry = entry;
  missionPillState.resultUntil = performance.now() + MISSION_RULES.pillResultMs;
  if (result === "cumprida") {
    floater(G.player.x, G.player.y - 70,
      "◆ Missão cumprida: " + m.def.name, "#7dd87d", 16);
    floater(G.player.x, G.player.y - 48, rewardText, "#ffd166", 14);
    burst(G.player.x, G.player.y - 10, SETTINGS.reducedFx ? 8 : 20,
      [m.def.color, "#ffd166", "#fff3dd"], 130, 0.7, 4);
    AudioSys.relic();
  } else if (result === "falhada") {
    floater(G.player.x, G.player.y - 66,
      "◆ Missão falhou: " + m.def.name, "#ff8a75", 15);
    AudioSys.denied();
  }
  updateMissionPill();
  updateHUD();
  return entry;
}
function completeSideMission(reason) {
  return resolveSideMission("cumprida", reason || "objetivo cumprido");
}
function failSideMission(reason) {
  return resolveSideMission("falhada", reason || "condição de falha");
}
function expireSideMission(reason) {
  var mm = missionManager();
  if (!mm.active) return null;
  return resolveSideMission("expirada", reason || "evento encerrado antes");
}
function resolveSideMissionAtEventEnd(ev, success, reason) {
  /* segredo: deixar o portal fechar sozinho (sem destruir o núcleo) */
  if (ev.id === "portal_dimensional" && success &&
      reason === "portal fechou sozinho")
    revealSecret("paciencia_dimensional");
  var mm = missionManager(), m = mm.active;
  if (!m || m.eventInstanceId !== ev.instanceId) return null;
  var f = m.flags;
  switch (m.defId) {
    case "nucleo_intacto":
      return success && reason === "núcleo destruído" && !f.portalHit
        ? completeSideMission("núcleo destruído sem dano de descarga")
        : failSideMission(f.portalHit ? "dano de descarga do portal"
          : "o portal fechou sem o núcleo cair");
    case "comandante_rapido":
      return success && ev.groupIdx < ev.def.params.groups.length
        ? completeSideMission("comandante derrubado antes da última cápsula")
        : failSideMission("as cápsulas acabaram com o comandante de pé");
    case "proteger_estrutura":
      return success && G.defense && G.defense.hp >= f.defenseThreshold
        ? completeSideMission("estrutura segurada durante a invasão")
        : failSideMission("a estrutura apanhou demais na invasão");
    case "colosso_sem_acertar":
      return success && f.colossusSeen && !f.colossusHit
        ? completeSideMission("infecção contida sem apanhar do Colosso")
        : failSideMission(f.colossusHit ? "o Colosso te acertou"
          : "a infecção não foi contida");
    case "manada_exterminada":
      return success && f.splits >= m.target
        ? completeSideMission("manada exterminada com " + f.splits + " divisões")
        : failSideMission(success ? "acabou sem " + m.target + " divisões"
          : "a manada escapou");
    case "cargas_tecnologicas":
      return f.charges >= m.target
        ? completeSideMission("3 cargas coletadas")
        : failSideMission("o evento acabou com carga faltando (" +
            f.charges + "/" + m.target + ")");
    case "sem_dano_evento":
      return success && !f.hit
        ? completeSideMission("evento terminado sem dano")
        : failSideMission(f.hit ? "tomou dano durante o evento"
          : "o evento não foi vencido");
    case "chuva_a_favor":
      return f.skyKills >= m.target
        ? completeSideMission("o céu derrubou " + f.skyKills + " por você")
        : failSideMission("o céu derrubou só " + f.skyKills + "/" + m.target);
    case "fora_da_area":
      return success
        ? completeSideMission("marcados derrubados de fora da área")
        : failSideMission("os marcados não caíram a tempo");
    case "limpar_tesouro":
      return failSideMission("o baú abriu (ou o tempo acabou) com guarda de pé");
    case "lendario_vencido":
      return success
        ? completeSideMission("evento lendário vencido")
        : failSideMission("o evento lendário venceu no tempo");
    default:
      return success ? completeSideMission("evento vencido")
        : failSideMission("evento perdido");
  }
}
function onPlayerHitMissions(source) {
  var mm = missionManager(), m = mm.active;
  if (!m) return;
  m.flags.hit = true;
  if (source && source.eventKind === "portal_dimensional")
    m.flags.portalHit = true;
  if (source && source.type === "zombie_colossus")
    m.flags.colossusHit = true;
  if (m.defId === "sem_dano_evento")
    failSideMission("tomou dano durante o evento");
  else if (m.defId === "nucleo_intacto" && m.flags.portalHit)
    failSideMission("dano de descarga do portal");
  else if (m.defId === "colosso_sem_acertar" && m.flags.colossusHit)
    failSideMission("o Colosso te acertou");
  else updateMissionPill();
}
function onEnemyKilledMissions(e, source) {
  if (source === "tornado") {
    missionManager();
    G.secretTrack.tornadoKills++;
    var def = SECRET_MISSION_BY_ID.vento_vingador;
    if (G.secretTrack.tornadoKills >= def.target)
      revealSecret("vento_vingador");
  }
  var mm = missionManager(), m = mm.active;
  if (!m) return;
  if (m.defId === "chuva_a_favor" && source === "dynamic_event" &&
      e.dynamicEventId !== m.eventInstanceId) {
    m.flags.skyKills++;
    m.progress = m.flags.skyKills;
    floater(e.x, e.y - 52, "☄ O céu derrubou " + m.flags.skyKills + "/" +
      m.target, "#ff9a3d", 14);
    if (m.flags.skyKills >= m.target)
      completeSideMission("o céu derrubou " + m.target + " por você");
    else updateMissionPill();
  }
}
function onBullSplitMissions() {
  var mm = missionManager(), m = mm.active;
  if (m && m.defId === "manada_exterminada") {
    m.flags.splits++;
    m.progress = m.flags.splits;
    updateMissionPill();
  }
}
function onBullSmashMissions(n) {
  if (!n) return;
  missionManager();
  G.secretTrack.smashed += n;
  var cercadoTarget = Math.min(SECRET_MISSION_BY_ID.cercado_quebrado.target,
    G.secretTrack.destructibles || 0);
  if (cercadoTarget > 0 && G.secretTrack.smashed >= cercadoTarget)
    revealSecret("cercado_quebrado");
}
function revealSecret(id) {
  var def = SECRET_MISSION_BY_ID[id];
  if (!def || G.secretsDoneRun.indexOf(id) >= 0) return null;
  G.secretsDoneRun.push(id);
  var rewardText = creditMissionReward(def);
  var entry = recordMissionLog({
    id: def.id, name: def.name, kind: "secreta", result: "cumprida",
    reason: def.objective, rewardText: rewardText,
    eventId: null, nodeKey: missionNodeKey(), nodeLabel: missionNodeLabel(),
    progress: def.target, target: def.target
  });
  if (typeof SAVE !== "undefined" && SAVE) {
    SAVE.stats.secrets = (SAVE.stats.secrets || 0) + 1;
    if (typeof unlockAchievement === "function")
      unlockAchievement(def.achievement);
    if (typeof persistSave === "function") persistSave();
  }
  missionPillState.secretEntry = entry;
  missionPillState.secretUntil = performance.now() + MISSION_RULES.secretPillMs;
  floater(G.player.x, G.player.y - 78, "★ SEGREDO REVELADO!", "#ffd166", 18);
  floater(G.player.x, G.player.y - 54, def.name + " · " + rewardText,
    "#ffe9c4", 14);
  burst(G.player.x, G.player.y - 12, SETTINGS.reducedFx ? 10 : 26,
    ["#ffd166", "#fff3dd", "#57c7b8"], 150, 0.8, 5);
  AudioSys.relic();
  updateMissionPill();
  updateHUD();
  return entry;
}
function sideMissionProgress(m, ev) {
  var f = m.flags;
  switch (m.defId) {
    case "nucleo_intacto": {
      var core = ev && ev.core;
      return { text: core ? "núcleo " + Math.max(0, Math.ceil(core.hp)) +
          "/" + core.maxHp : "núcleo —",
        frac: core ? 1 - Math.max(0, core.hp) / core.maxHp : 0 };
    }
    case "comandante_rapido": {
      var chief = ev ? (ev.bossRef || ev.commander) : null;
      var groups = ev ? ev.def.params.groups.length : 4;
      return { text: (chief && !chief.dead
          ? "comandante " + Math.max(0, Math.ceil(chief.hp)) + "/" + chief.maxHp + " · "
          : "comandante vem aí · ") +
          "cápsulas " + (ev ? ev.groupIdx : 0) + "/" + groups,
        frac: ev ? ev.groupIdx / groups : 0 };
    }
    case "proteger_estrutura": {
      var pct = G.defense && f.defenseHp0
        ? Math.round(G.defense.hp / f.defenseHp0 * 100) : 0;
      return { text: "estrutura " + pct + "% (mínimo 70%)",
        frac: Math.max(0, Math.min(1, pct / 100)) };
    }
    case "colosso_sem_acertar":
      return { text: f.colossusSeen ? "Colosso em cena — não apanhe dele"
          : "o Colosso ainda vem aí",
        frac: ev ? eventProgress(ev) : 0 };
    case "manada_exterminada":
      return { text: "divisões " + f.splits + "/" + m.target +
          " · touros vivos " + bullAliveCount(),
        frac: Math.min(1, f.splits / m.target) };
    case "cargas_tecnologicas":
      return { text: "cargas ⚡ " + f.charges + "/" + m.target,
        frac: f.charges / m.target };
    case "sem_dano_evento":
      return { text: f.hit ? "já tomou dano" : "sem dano até agora",
        frac: ev ? eventProgress(ev) : 0 };
    case "chuva_a_favor":
      return { text: "abates do céu " + f.skyKills + "/" + m.target,
        frac: Math.min(1, f.skyKills / m.target) };
    case "fora_da_area": {
      var left = ev ? eventEnemyCount(ev.instanceId) + ev.pendingSpawns : 0;
      return { text: "marcados restam " + left + " · fora do círculo!",
        frac: ev && ev.targetTotal ? 1 - left / ev.targetTotal : 0 };
    }
    case "limpar_tesouro": {
      var alive = ev ? eventEnemyCount(ev.instanceId) : 0;
      var down = ev ? Math.max(0, ev.spawnedTotal - alive) : 0;
      return { text: "guardas derrubados " + down + "/" +
          (ev ? ev.targetTotal : 0),
        frac: ev && ev.targetTotal ? down / ev.targetTotal : 0 };
    }
    default:
      return { text: ev ? Math.max(0, Math.ceil(ev.t)) + "s restantes" : "",
        frac: ev ? eventProgress(ev) : 0 };
  }
}
function updateSideMission(dt) {
  var mm = missionManager(), m = mm.active;
  if (!m || G.state !== "playing") return;
  var ev = G.eventDirector ? G.eventDirector.active : null;
  if (!ev || ev.instanceId !== m.eventInstanceId) return;
  if (ev.phase !== "active") return;
  var f = m.flags;
  if (m.defId === "colosso_sem_acertar" && !f.colossusSeen) {
    for (var i = 0; i < G.enemies.length; i++)
      if (G.enemies[i].type === "zombie_colossus" &&
          G.enemies[i].dynamicEventId === ev.instanceId) {
        f.colossusSeen = true;
        floater(G.player.x, G.player.y - 66,
          "◆ O Colosso chegou — não deixe ele te acertar!", "#ff8a75", 14);
        break;
      }
  }
  if (m.defId === "comandante_rapido") {
    var chief = ev.bossRef || ev.commander;
    if (ev.groupIdx >= ev.def.params.groups.length &&
        !(chief && chief.dead)) {
      failSideMission("a última cápsula desceu com o comandante de pé");
      return;
    }
  } else if (m.defId === "proteger_estrutura") {
    if (G.defense && G.defense.hp < f.defenseThreshold) {
      failSideMission("a estrutura caiu abaixo de 70%");
      return;
    }
  } else if (m.defId === "fora_da_area") {
    if (Math.hypot(G.player.x - ev.x, G.player.y - ev.y) < ev.radius) {
      failSideMission("pisou na área contaminada");
      return;
    }
  } else if (m.defId === "limpar_tesouro") {
    if (ev.spawnedTotal >= ev.targetTotal &&
        eventEnemyCount(ev.instanceId) <= 0 && !ev.pendingSpawns) {
      completeSideMission("todos os guardas derrubados antes do baú abrir");
      return;
    }
  }
  var prog = sideMissionProgress(m, ev);
  if (m.def.target) m.progress = Math.min(m.def.target,
    m.defId === "cargas_tecnologicas" ? f.charges
    : m.defId === "chuva_a_favor" ? f.skyKills
    : m.defId === "manada_exterminada" ? f.splits : m.progress);
  if (hudCache.missionProgText !== prog.text) updateMissionPill();
}
/* Catálogo unificado (principal/secundária/secreta) em dados: a principal
   é lida de MISSION_DEFS sem duplicar valores. */
function missionCatalog() {
  var list = [];
  if (typeof MISSION_DEFS !== "undefined") {
    Object.keys(MISSION_DEFS).forEach(function (id) {
      var d = MISSION_DEFS[id];
      list.push({ id: id, kind: "principal", name: d.title,
        objective: "Objetivo do nó (" + d.kind + ") — ver pílula do capítulo",
        reward: { coins: d.reward, heal: 0, dust: 0, relic: !!d.relic },
        fail: "jogador cair; em defender/escoltar, a estrutura/carroça cair" });
    });
  }
  SIDE_MISSIONS.forEach(function (d) {
    list.push({ id: d.id, kind: d.kind, name: d.name, objective: d.objective,
      events: d.events.slice(), reward: d.reward, fail: d.fail });
  });
  SECRET_MISSIONS.forEach(function (d) {
    list.push({ id: d.id, kind: d.kind, name: d.name, objective: d.objective,
      hint: d.hint, reward: d.reward, fail: d.fail });
  });
  return list;
}
function missionLogEntries(nodeKey) {
  var mm = missionManager();
  return nodeKey ? mm.log.filter(function (e) { return e.nodeKey === nodeKey; })
    : mm.log.slice();
}
function missionSummaryHTML(nodeKey) {
  var entries = missionLogEntries(nodeKey);
  if (!entries.length) return "";
  var done = entries.filter(function (e) { return e.result === "cumprida"; });
  var failed = entries.filter(function (e) { return e.result === "falhada"; });
  var expired = entries.filter(function (e) { return e.result === "expirada"; });
  var lines = entries.map(function (e) {
    var mark = e.result === "cumprida" ? "✓" : e.result === "falhada" ? "✕" : "◷";
    var kind = e.kind === "secreta" ? "★ Secreta" : "◆ Secundária";
    return mark + " " + kind + " <b>" + e.name + "</b> — " + e.result +
      (e.result === "cumprida" ? " (" + e.rewardText + ")"
        : e.reason ? " (" + e.reason + ")" : "");
  });
  return "<b>Missões:</b> " + done.length + " cumprida(s) · " +
    failed.length + " falhada(s)" +
    (expired.length ? " · " + expired.length + " expirada(s)" : "") +
    "<br>" + lines.join("<br>");
}
function missionSnapshot() {
  var mm = missionManager();
  var ev = G.eventDirector ? G.eventDirector.active : null;
  return {
    active: mm.active ? {
      id: mm.active.defId, name: mm.active.def.name, kind: mm.active.kind,
      state: mm.active.state, eventId: mm.active.eventId,
      progress: mm.active.progress, target: mm.active.target,
      progressText: sideMissionProgress(mm.active,
        ev && ev.instanceId === mm.active.eventInstanceId ? ev : null).text,
      objective: mm.active.def.objective,
      reward: mm.active.def.reward, fail: mm.active.def.fail,
      flags: JSON.parse(JSON.stringify(mm.active.flags))
    } : null,
    log: JSON.parse(JSON.stringify(mm.log)),
    lastResult: mm.lastResult, lastDecision: mm.lastDecision,
    pendingRelic: !!G.pendingMissionRelic,
    secretsDoneRun: G.secretsDoneRun.slice(),
    secretTrack: JSON.parse(JSON.stringify(G.secretTrack || {}))
  };
}
/* Pílula de missão no canto (mesmo padrão da notificação de evento):
   expandida ao surgir/resolver, mínima depois; toque alterna. */
var missionPillState = { expandedUntil: 0, resultUntil: 0, resultEntry: null,
  secretUntil: 0, secretEntry: null };
function toggleMissionPill() {
  if (!ui.missionPill || ui.missionPill.classList.contains("hidden")) return;
  if (performance.now() < missionPillState.expandedUntil)
    missionPillState.expandedUntil = 0;
  else missionPillState.expandedUntil = performance.now() + 4200;
  updateMissionPill();
}
if (ui.missionPill) {
  ui.missionPill.addEventListener("pointerdown", function (ev) {
    ev.preventDefault(); ev.stopPropagation(); toggleMissionPill();
  });
  ui.missionPill.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault(); toggleMissionPill();
    }
  });
}
function setMissionPill(cls, color, name, meta, objective, reward, frac, expanded) {
  var pillState = cls + "|" + (expanded ? "1" : "0");
  if (hudCache.missionPillState !== pillState) {
    hudCache.missionPillState = pillState;
    ui.missionPill.classList.remove("hidden", "done", "failed", "secret");
    if (cls) ui.missionPill.classList.add(cls);
    ui.missionPill.classList.toggle("mini", !expanded);
    ui.missionPill.setAttribute("aria-expanded", expanded ? "true" : "false");
  }
  if (hudCache.missionColor !== color) {
    hudCache.missionColor = color;
    ui.missionPill.style.setProperty("--mission-color", color);
  }
  if (hudCache.missionName !== name) {
    hudCache.missionName = name; ui.missionName.textContent = name;
  }
  if (hudCache.missionMeta !== meta) {
    hudCache.missionMeta = meta; ui.missionMeta.textContent = meta;
  }
  if (hudCache.missionObjective !== objective) {
    hudCache.missionObjective = objective;
    ui.missionObjective.textContent = objective;
  }
  if (hudCache.missionReward !== reward) {
    hudCache.missionReward = reward; ui.missionReward.textContent = reward;
  }
  var pct = Math.round(Math.max(0, Math.min(1, frac || 0)) * 100);
  if (hudCache.missionProgress !== pct) {
    hudCache.missionProgress = pct;
    ui.missionProgressFill.style.width = pct + "%";
  }
  hudCache.missionProgText = meta;
}
function updateMissionPill() {
  if (!ui.missionPill || !G) return;
  var now = performance.now();
  if (G.state === "menu" || G.state === "victory" || G.state === "defeat" ||
      G.state === "result" || G.state === "map" || G.state === "build") {
    if (hudCache.missionPillState !== "hidden") {
      hudCache.missionPillState = "hidden";
      ui.missionPill.classList.add("hidden");
    }
    return;
  }
  var mm = missionManager();
  var pillKey = missionPillState.secretEntry && now < missionPillState.secretUntil
    ? "secret:" + missionPillState.secretEntry.id
    : mm.active ? "active:" + mm.active.defId + ":" + mm.active.eventInstanceId
    : missionPillState.resultEntry && now < missionPillState.resultUntil
      ? "result:" + missionPillState.resultEntry.id + ":" +
        missionPillState.resultEntry.result : null;
  if (pillKey && missionPillState.popKey !== pillKey) {
    missionPillState.popKey = pillKey;
    if (typeof uiPop === "function") uiPop(ui.missionPill, "missionPill");
  } else if (!pillKey) missionPillState.popKey = null;
  if (missionPillState.secretEntry && now < missionPillState.secretUntil) {
    var se = missionPillState.secretEntry;
    var sdef = SECRET_MISSION_BY_ID[se.id];
    setMissionPill("secret", "#ffd166", "★ SEGREDO REVELADO", "✓",
      se.name + " — " + (sdef ? sdef.objective : se.reason),
      "Recompensa: " + se.rewardText, 1, true);
    return;
  }
  if (mm.active) {
    var m = mm.active;
    var ev = G.eventDirector ? G.eventDirector.active : null;
    var prog = sideMissionProgress(m,
      ev && ev.instanceId === m.eventInstanceId ? ev : null);
    var expanded = now < missionPillState.expandedUntil;
    setMissionPill("", m.def.color,
      expanded ? "◆ SECUNDÁRIA · " + m.def.name.toUpperCase()
        : "◆ " + (m.def.short || m.def.name),
      expanded ? prog.text : prog.text + " ▾",
      m.def.objective,
      "Recompensa: " + missionRewardText(m.def.reward) +
        " · Falha se: " + m.def.fail,
      prog.frac, expanded);
    return;
  }
  if (missionPillState.resultEntry && now < missionPillState.resultUntil) {
    var re = missionPillState.resultEntry;
    var ok = re.result === "cumprida";
    setMissionPill(ok ? "done" : "failed", ok ? "#7dd87d" : "#ff8a75",
      (ok ? "✓ MISSÃO CUMPRIDA" : re.result === "expirada"
        ? "◷ MISSÃO EXPIRADA" : "✕ MISSÃO FALHOU"),
      ok ? "✓" : "✕",
      re.name + (re.reason ? " — " + re.reason : ""),
      ok ? "Recompensa: " + re.rewardText
        : "Sem recompensa — a run segue normal",
      ok ? 1 : 0, true);
    return;
  }
  if (hudCache.missionPillState !== "hidden") {
    hudCache.missionPillState = "hidden";
    ui.missionPill.classList.add("hidden");
  }
}

