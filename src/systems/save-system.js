/* ---- Save local versionado ---- */
var SAVE_KEY = "fronteira-vermelha-save";
/* ultima versao boa conhecida: gravada antes de sobrescrever um save
   valido; se o principal corromper, a carga recupera daqui (aditivo,
   mesma versao/schema — save antigo nao tem a chave e segue igual) */
var SAVE_BACKUP_KEY = SAVE_KEY + "-backup";
var SAVE_VERSION = 1;
var SAVE = null;
var SAVE_NOTICE = "";
var BOT_INPUT = null; /* só para simulação de teste (bot declarado) */

function defaultSave() {
  return {
    version: SAVE_VERSION, createdAt: new Date().toISOString(), updatedAt: null,
    settings: { muted: false, reducedFx: null, character: "peao", weapon: "facao", ability: "grito",
      musicVol: 0.7, sfxVol: 0.9, quality: "auto",
      touchSize: "normal", joySens: 1, hudMode: "compacto",
      /* altura da câmera (aditivo v1: save antigo entra no padrão Alta) */
      cameraHeight: "alta", cameraZoom: 1,
      /* controle Xbox (migração aditiva: save antigo entra no padrão) */
      padDeadzone: 0.18, padVibrate: true, padInvertY: false, phoneVibrate: true,
      /* Brawl-aplicado + paisagem (aditivo v1) */
      tutorialDone: false, landscapeLock: true },
    campaign: { unlocked: 1, completed: [], prologueDone: false },
    meta: { dust: 0, totalDust: 0, unlocks: [] },
    characters: { unlocked: ["peao"] },
    achievements: {},
    stats: { runs: 0, wins: 0, losses: 0, kills: 0, elites: 0, tornadoKills: 0,
             nodes: 0, optionals: 0, bosses: 0, playTime: 0, dailyRuns: 0,
             dailyWins: 0, bestScore: 0,
             /* Fase 4 (migração aditiva no save v1: save antigo entra com 0) */
             sideDone: 0, sideFailed: 0, sideExpired: 0, secrets: 0,
             /* Estudo 40 Mundos (aditivo v1) */
             itemsUsed: 0, cursesTaken: 0 },
    dailyBest: {}, history: [], run: null,
    /* exploração livre (aditivo: save antigo entra vazio, sem perder nada) */
    explore: {},
    /* piloto 2.5D (aditivo v1, separado da exploração atual) */
    explore25: {}
  };
}
/* Estado de exploração por mapa: pequeno, só ids/bitmask/marcador.
   Sanitiza na carga (antes do script de exploração existir) p/ export/import
   e migração de save antigo preservarem as descobertas. */
function sanitizeExploreSave(raw) {
  var out = {};
  if (!isObj(raw)) return out;
  var idList = function (v, max) {
    if (!Array.isArray(v)) return [];
    var seen = {}, list = [];
    v.forEach(function (id) {
      if (typeof id === "string" && id.length <= 40 && !seen[id] &&
          list.length < (max || 64)) { seen[id] = 1; list.push(id); }
    });
    return list;
  };
  for (var k in raw) {
    var idx = Math.floor(+k);
    if (!(idx >= 1 && idx <= 15) || !isObj(raw[k])) continue;
    var e = raw[k], marker = null;
    if (isObj(e.marker) && isFinite(+e.marker.x) && isFinite(+e.marker.y))
      marker = { x: Math.max(0, Math.min(7600, +e.marker.x)),
                 y: Math.max(0, Math.min(7000, +e.marker.y)) };
    out[idx] = {
      regions: Math.max(0, Math.min(511, Math.floor(+e.regions || 0))),
      chests: idList(e.chests, 32), shortcuts: idList(e.shortcuts, 16),
      rests: idList(e.rests, 24), lore: idList(e.lore, 32),
      miniboss: !!e.miniboss, boss: !!e.boss, marker: marker,
      lastRest: typeof e.lastRest === "string" && e.lastRest.length <= 40
        ? e.lastRest : null,
      /* Estudo 40 Mundos: mochila da exploração (save antigo = null) */
      items: isObj(e.items) && typeof sanitizeItems === "function"
        ? sanitizeItems(e.items) : null,
      itemSel: typeof e.itemSel === "string" &&
        typeof CONSUMABLES !== "undefined" && CONSUMABLES[e.itemSel]
        ? e.itemSel : "bomba",
      /* Fase 3 (aditivo v1): posicao exata, camada, celulas de nevoa
         reveladas e estado do prototipo do Mapa 1; save antigo = vazio */
      pos: (isObj(e.pos) && isFinite(+e.pos.x) && isFinite(+e.pos.y))
        ? { x: Math.max(0, Math.min(7600, +e.pos.x)),
            y: Math.max(0, Math.min(7000, +e.pos.y)) } : null,
      layer: e.layer === "cave" ? "cave" : "surface",
      cells: Array.isArray(e.cells)
        ? e.cells.filter(function (v) { return typeof v === "number" && v >= 0 && v < 100000; })
            .map(function (v) { return Math.floor(v); }).slice(0, 4000) : [],
      fase3: sanitizeFase3Save(e.fase3)
    };
  }
  return out;
}
function sanitizeFase3Save(raw) {
  var out = { tower: false, caveFound: false, caveChest: false,
    layer: "surface", destroyed: [], caveDefeated: [], revealedPois: [],
    surfacePos: null, cavePos: null };
  if (!isObj(raw)) return out;
  var ids = function (v, max) {
    if (!Array.isArray(v)) return [];
    var seen = {}, list = [];
    v.forEach(function (id) {
      if (typeof id === "string" && id.length <= 64 && !seen[id] &&
          list.length < max) { seen[id] = 1; list.push(id); }
    });
    return list;
  };
  var pt = function (v) {
    return (isObj(v) && isFinite(+v.x) && isFinite(+v.y))
      ? { x: Math.max(0, Math.min(7600, +v.x)),
          y: Math.max(0, Math.min(7000, +v.y)) } : null;
  };
  out.tower = !!raw.tower; out.caveFound = !!raw.caveFound;
  out.caveChest = !!raw.caveChest;
  out.layer = raw.layer === "cave" ? "cave" : "surface";
  out.destroyed = ids(raw.destroyed, 1024);
  out.caveDefeated = ids(raw.caveDefeated, 64);
  out.revealedPois = ids(raw.revealedPois, 256);
  out.surfacePos = pt(raw.surfacePos); out.cavePos = pt(raw.cavePos);
  return out;
}
/* Save do piloto 2.5D: mesma base da exploração + posição, células
   descobertas (chunks/minimapa), inimigos comuns derrotados e eventos.
   Save antigo sem o campo migra vazio; export/import FV1. preservam. */
function sanitizeExplore25Save(raw) {
  var out = sanitizeExploreSave(raw);
  if (!isObj(raw)) return out;
  for (var k in out) {
    var e = isObj(raw[k]) ? raw[k] : {};
    out[k].pos = (isObj(e.pos) && isFinite(+e.pos.x) && isFinite(+e.pos.y))
      ? { x: Math.max(0, Math.min(7600, +e.pos.x)),
          y: Math.max(0, Math.min(7000, +e.pos.y)) } : null;
    out[k].cells = Array.isArray(e.cells)
      ? e.cells.filter(function (v) { return typeof v === "number" && v >= 0 && v < 100000; })
          .map(function (v) { return Math.floor(v); }).slice(0, 4000) : [];
    out[k].defeated = Array.isArray(e.defeated)
      ? e.defeated.filter(function (v) { return typeof v === "number" && v >= 0 && v < 200; })
          .map(function (v) { return Math.floor(v); }).slice(0, 200) : [];
    out[k].events = {};
    if (isObj(e.events)) ["portal", "secret", "gate", "rare"].forEach(function (id) {
      if (e.events[id]) out[k].events[id] = 1;
    });
  }
  return out;
}
function isObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
function sanitizeSave(raw) {
  var s = defaultSave();
  if (!isObj(raw)) return null;
  if (typeof raw.version === "number" && raw.version > SAVE_VERSION) return null;
  s.createdAt = typeof raw.createdAt === "string" ? raw.createdAt : s.createdAt;
  if (isObj(raw.settings)) {
    s.settings.muted = !!raw.settings.muted;
    if (typeof raw.settings.musicVol === "number")
      s.settings.musicVol = Math.max(0, Math.min(1, raw.settings.musicVol));
    if (typeof raw.settings.sfxVol === "number")
      s.settings.sfxVol = Math.max(0, Math.min(1, raw.settings.sfxVol));
    s.settings.reducedFx = raw.settings.reducedFx === null || raw.settings.reducedFx === undefined
      ? null : !!raw.settings.reducedFx;
    if (["auto", "alta", "media", "baixa"].indexOf(raw.settings.quality) >= 0)
      s.settings.quality = raw.settings.quality;
    if (["pequeno", "normal", "grande"].indexOf(raw.settings.touchSize) >= 0)
      s.settings.touchSize = raw.settings.touchSize;
    if (["compacto", "completo"].indexOf(raw.settings.hudMode) >= 0)
      s.settings.hudMode = raw.settings.hudMode;
    if (typeof raw.settings.joySens === "number")
      s.settings.joySens = Math.max(0.6, Math.min(1.6, raw.settings.joySens));
    if (["perto", "media", "alta"].indexOf(raw.settings.cameraHeight) >= 0)
      s.settings.cameraHeight = raw.settings.cameraHeight;
    if (typeof raw.settings.cameraZoom === "number" &&
        isFinite(raw.settings.cameraZoom))
      s.settings.cameraZoom = Math.max(0.72,
        Math.min(1.9, raw.settings.cameraZoom));
    if (typeof raw.settings.padDeadzone === "number")
      s.settings.padDeadzone = Math.max(0.05, Math.min(0.4, raw.settings.padDeadzone));
    if (typeof raw.settings.padVibrate === "boolean")
      s.settings.padVibrate = raw.settings.padVibrate;
    if (typeof raw.settings.padInvertY === "boolean")
      s.settings.padInvertY = raw.settings.padInvertY;
    if (typeof raw.settings.phoneVibrate === "boolean")
      s.settings.phoneVibrate = raw.settings.phoneVibrate;
    /* aditivas v1 ja gravadas pela UI: sem copiar aqui, o sanitize da
       carga derrubava sprite/tutorial/paisagem a cada abertura */
    if (["detalhado", "novos", "classicos"].indexOf(raw.settings.spriteStyle) >= 0)
      s.settings.spriteStyle = raw.settings.spriteStyle;
    if (typeof raw.settings.spritesNew === "boolean")
      s.settings.spritesNew = raw.settings.spritesNew;
    if (typeof raw.settings.tutorialDone === "boolean")
      s.settings.tutorialDone = raw.settings.tutorialDone;
    if (typeof raw.settings.landscapeLock === "boolean")
      s.settings.landscapeLock = raw.settings.landscapeLock;
    if (CHARACTERS[raw.settings.character]) s.settings.character = raw.settings.character;
    if (WEAPONS[raw.settings.weapon]) s.settings.weapon = raw.settings.weapon;
    if (ABILITIES[raw.settings.ability]) s.settings.ability = raw.settings.ability;
  }
  if (isObj(raw.meta)) {
    s.meta.dust = Math.max(0, Math.floor(+raw.meta.dust || 0));
    s.meta.totalDust = Math.max(s.meta.dust, Math.floor(+raw.meta.totalDust || 0));
    if (Array.isArray(raw.meta.unlocks))
      s.meta.unlocks = raw.meta.unlocks.filter(function (id) { return !!META_BY_ID[id]; });
  }
  if (isObj(raw.characters) && Array.isArray(raw.characters.unlocked)) {
    s.characters.unlocked = raw.characters.unlocked.filter(function (id) { return !!CHARACTERS[id]; });
    if (s.characters.unlocked.indexOf("peao") < 0) s.characters.unlocked.unshift("peao");
  }
  if (isObj(raw.achievements)) {
    for (var aid in raw.achievements)
      if (ACH_BY_ID[aid]) s.achievements[aid] = String(raw.achievements[aid]);
  }
  if (isObj(raw.stats)) {
    for (var k in s.stats) s.stats[k] = Math.max(0, +raw.stats[k] || 0);
  }
  if (isObj(raw.campaign)) {
    s.campaign.unlocked = Math.max(1, Math.min(15,
      Math.floor(+raw.campaign.unlocked || 1)));
    if (Array.isArray(raw.campaign.completed))
      s.campaign.completed = raw.campaign.completed
        .map(function (n) { return Math.floor(+n); })
        .filter(function (n, i, a) {
          return n >= 1 && n <= 15 && a.indexOf(n) === i;
        }).sort(function (a, b) { return a - b; });
    s.campaign.prologueDone = !!raw.campaign.prologueDone;
    /* desbloqueio nunca fica atrás do que já foi vencido */
    s.campaign.completed.forEach(function (n) {
      s.campaign.unlocked = Math.max(s.campaign.unlocked, Math.min(15, n + 1));
    });
  }
  if (isObj(raw.dailyBest)) {
    for (var d in raw.dailyBest) {
      var v = Math.max(0, Math.floor(+raw.dailyBest[d] || 0));
      if (v > 0) s.dailyBest[d] = v;
    }
  }
  if (Array.isArray(raw.history)) s.history = raw.history.filter(isObj).slice(0, 10);
  s.run = sanitizeRunSnapshot(raw.run);
  s.explore = sanitizeExploreSave(raw.explore);
  s.explore25 = sanitizeExplore25Save(raw.explore25);
  if (s.characters.unlocked.indexOf(s.settings.character) < 0)
    s.settings.character = "peao";
  return s;
}
function sanitizeRunSnapshot(r) {
  if (!isObj(r) || !Array.isArray(r.chapters) ||
      (r.chapters.length !== 1 && r.chapters.length !== 2)) return null;
  r.campaignMap = Math.max(0, Math.min(15, Math.floor(+r.campaignMap || 0)));
  if (r.mode === "campaign" && !r.campaignMap) return null;
  if (!isObj(r.build) || !CHARACTERS[r.build.character] || !WEAPONS[r.build.weapon] ||
      !ABILITIES[r.build.ability]) return null;
  for (var c = 0; c < r.chapters.length; c++) {
    if (!Array.isArray(r.chapters[c]) || !r.chapters[c].length) return null;
    for (var i = 0; i < r.chapters[c].length; i++) {
      var n = r.chapters[c][i];
      if (!isObj(n) || typeof n.id !== "string" || !NODE_TYPES[n.type] ||
          !Array.isArray(n.next)) return null;
      if (n.mission && !MISSION_DEFS[n.mission]) n.mission = null;
      if (n.bossKind && n.bossKind !== "elite" && !BOSSES[n.bossKind]) n.bossKind = null;
      if (n.optional && !OPTIONAL_DEFS[n.optional]) n.optional = null;
    }
  }
  if (!Array.isArray(r.available) || !Array.isArray(r.completed)) return null;
  /* Fase 4: registro de missões da run (snapshot antigo sem o campo = vazio) */
  r.missionLog = (Array.isArray(r.missionLog) ? r.missionLog : [])
    .filter(function (e) {
      return isObj(e) && (SIDE_MISSION_BY_ID[e.id] || SECRET_MISSION_BY_ID[e.id]) &&
        ["cumprida", "falhada", "expirada"].indexOf(e.result) >= 0;
    }).slice(-60).map(function (e) {
      return { id: e.id, name: String(e.name || e.id),
        kind: e.kind === "secreta" ? "secreta" : "secundaria",
        result: e.result, reason: String(e.reason || ""),
        rewardText: String(e.rewardText || ""),
        eventId: e.eventId || null, nodeKey: String(e.nodeKey || ""),
        nodeLabel: String(e.nodeLabel || ""),
        progress: +e.progress || 0, target: +e.target || 0 };
    });
  r.pendingMissionRelic = !!r.pendingMissionRelic;
  r.secretsDoneRun = (Array.isArray(r.secretsDoneRun) ? r.secretsDoneRun : [])
    .filter(function (id) { return !!SECRET_MISSION_BY_ID[id]; });
  var b = r.build;
  b.relics = (Array.isArray(b.relics) ? b.relics : []).filter(function (id) { return !!RELIC_BY_ID[id]; });
  b.fusions = (Array.isArray(b.fusions) ? b.fusions : []).filter(function (id) { return !!FUSION_BY_ID[id]; });
  b.evos = (Array.isArray(b.evos) ? b.evos : []).filter(function (id) {
    return WEAPON_EVOS.some(function (e) { return e.id === id; });
  });
  b.banned = (Array.isArray(b.banned) ? b.banned : []).filter(function (id) { return !!RELIC_BY_ID[id]; });
  /* Estudo 40 Mundos (aditivo: snapshot antigo entra vazio/padrão) */
  var rawOrigins = isObj(b.origins) ? b.origins : {};
  b.origins = {};
  for (var oid in rawOrigins)
    if (RELIC_BY_ID[oid] && SEAL_EFFECTS[rawOrigins[oid]])
      b.origins[oid] = rawOrigins[oid];
  r.items = typeof sanitizeItems === "function" ? sanitizeItems(r.items) : null;
  r.itemSel = typeof CONSUMABLES !== "undefined" && CONSUMABLES[r.itemSel]
    ? r.itemSel : "bomba";
  r.rewardLedger = isObj(r.rewardLedger)
    ? { total: Math.max(0, Math.floor(+r.rewardLedger.total || 0)),
        byChapter: isObj(r.rewardLedger.byChapter) ? r.rewardLedger.byChapter : {} }
    : { total: 0, byChapter: {} };
  return r;
}
/* um texto so conta como save bom se parseia, e da versao conhecida e
   passa pelo sanitize (objeto vazio/lixo nunca vira "backup bom") */
function saveTextIsValid(text) {
  if (!text || typeof text !== "string") return false;
  try {
    var parsed = JSON.parse(text);
    return isObj(parsed) && parsed.version === SAVE_VERSION &&
      isObj(parsed.settings) && isObj(parsed.meta) && !!sanitizeSave(parsed);
  } catch (e) { return false; }
}
function persistSave() {
  /* nunca sobrescrever save valido com vazio/invalido */
  if (!SAVE || !isObj(SAVE.settings) || !isObj(SAVE.meta)) return false;
  SAVE.updatedAt = new Date().toISOString();
  var json = null;
  try { json = JSON.stringify(SAVE); } catch (e) { json = null; }
  if (!saveTextIsValid(json)) return false;
  try {
    var prev = null;
    try { prev = localStorage.getItem(SAVE_KEY); } catch (e) {}
    if (prev && prev !== json && saveTextIsValid(prev)) {
      try { localStorage.setItem(SAVE_BACKUP_KEY, prev); } catch (e) {}
    }
    localStorage.setItem(SAVE_KEY, json);
    return true;
  } catch (e) {
    SAVE_NOTICE = "Não consegui gravar o save neste navegador (armazenamento cheio ou bloqueado). " +
      "O progresso vale só enquanto esta aba estiver aberta.";
    refreshStartScreen();
    return false;
  }
}
function legacyDailyKeys() {
  var keys = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf("fronteira-vermelha-desafio-") === 0) keys.push(k);
    }
  } catch (e) {}
  return keys;
}
function loadSave() {
  var raw = null, hadSave = false;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
  if (raw) {
    hadSave = true;
    var parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) { parsed = null; }
    SAVE = sanitizeSave(parsed);
    if (!SAVE) {
      /* save corrompido não trava o jogo: guarda cópia, tenta o backup
         da última versão boa e só então começa um novo */
      try {
        if (!localStorage.getItem(SAVE_KEY + "-corrompido"))
          localStorage.setItem(SAVE_KEY + "-corrompido", raw);
      } catch (e) {}
      var backupText = null;
      try { backupText = localStorage.getItem(SAVE_BACKUP_KEY); } catch (e) {}
      if (saveTextIsValid(backupText)) {
        SAVE = sanitizeSave(JSON.parse(backupText));
        SAVE_NOTICE = "Seu save principal estava corrompido e foi recuperado " +
          "da última cópia boa guardada neste aparelho.";
      } else {
        SAVE = defaultSave();
        SAVE_NOTICE = "Seu save estava corrompido e não pôde ser lido. Começamos um save novo " +
          "(uma cópia do antigo ficou guardada neste aparelho).";
      }
    }
  } else {
    /* principal ausente mas backup bom presente: recupera em vez de zerar */
    var orphanBackup = null;
    try { orphanBackup = localStorage.getItem(SAVE_BACKUP_KEY); } catch (e) {}
    if (saveTextIsValid(orphanBackup)) {
      SAVE = sanitizeSave(JSON.parse(orphanBackup));
      hadSave = true;
      SAVE_NOTICE = "Seu save foi recuperado da cópia de segurança deste aparelho.";
    } else SAVE = defaultSave();
  }
  /* migração: melhor pontuação do Desafio guardada pela Fase 4 em chaves
     separadas entra no save novo; as chaves antigas ficam como reserva */
  var imported = 0;
  legacyDailyKeys().forEach(function (k) {
    var date = k.replace("fronteira-vermelha-desafio-", "");
    var v = 0;
    try { v = parseInt(localStorage.getItem(k) || "0", 10) || 0; } catch (e) {}
    if (v > (SAVE.dailyBest[date] || 0)) { SAVE.dailyBest[date] = v; imported++; }
  });
  if (imported && !hadSave && !SAVE_NOTICE)
    SAVE_NOTICE = "A melhor pontuação do Desafio do Dia de antes foi trazida para o save novo.";
  /* run de desafio de outro dia não continua (a semente mudou) */
  if (SAVE.run && SAVE.run.mode === "daily" && SAVE.run.dailyKey !== dailyDateKey()) {
    SAVE.run = null;
    SAVE_NOTICE = "A run salva era do Desafio de outro dia e foi encerrada (cada dia tem sua semente).";
  }
  persistSave();
}
function exportSaveCode() {
  var json = JSON.stringify(SAVE);
  return "FV1." + btoa(unescape(encodeURIComponent(json)));
}
function importSaveCode(code) {
  code = String(code || "").trim();
  if (!code) return { ok: false, msg: "Cole o código do save primeiro." };
  var json = null;
  try {
    if (code.indexOf("FV1.") === 0)
      json = decodeURIComponent(escape(atob(code.slice(4).replace(/\s+/g, ""))));
    else json = code;
    var parsed = JSON.parse(json);
    var clean = sanitizeSave(parsed);
    if (!clean) return { ok: false, msg: "Esse código não é um save válido do Fronteira Vermelha (ou é de uma versão mais nova)." };
    SAVE = clean;
    if (SAVE.run && SAVE.run.mode === "daily" && SAVE.run.dailyKey !== dailyDateKey())
      SAVE.run = null;
    persistSave();
    applySettingsFromSave();
    refreshStartScreen(); renderMeta(); renderAchievements(); renderSettings();
    return { ok: true, msg: "Save importado! Poeira, desbloqueios, conquistas e histórico foram restaurados neste aparelho." };
  } catch (e) {
    return { ok: false, msg: "Não consegui ler esse código. Confira se copiou ele inteiro, sem faltar pedaço." };
  }
}
function eraseSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_BACKUP_KEY);
    localStorage.removeItem(SAVE_KEY + "-corrompido");
    legacyDailyKeys().forEach(function (k) { localStorage.removeItem(k); });
  } catch (e) {}
  SAVE = defaultSave();
  SAVE_NOTICE = "Save apagado. Começando do zero, como na primeira viagem.";
  persistSave();
  applySettingsFromSave();
  refreshStartScreen(); renderMeta(); renderAchievements(); renderSettings(); refreshDailyInfo();
}

/* ---- Configurações persistentes ---- */
function applySettingsFromSave() {
  var st = SAVE.settings;
  AudioSys.setVolumes(st.musicVol, st.sfxVol);
  AudioSys.setMuted(!!st.muted);
  setElIco($("muteIco"), AudioSys.muted ? "som_off" : "som", "♪");
  $("muteTxt").textContent = AudioSys.muted ? "MUDO" : "SOM";
  ui.mute.setAttribute("aria-label", AudioSys.muted ? "Ligar o som" : "Desligar o som");
  SETTINGS.spriteStyle = (st.spriteStyle === "novos" || st.spriteStyle === "classicos" ||
    st.spriteStyle === "detalhado") ? st.spriteStyle
    : (st.spritesNew === false ? "classicos" : "detalhado");
  SETTINGS.spritesNew = SETTINGS.spriteStyle !== "classicos";
  SETTINGS.reducedFx = st.reducedFx === null
    ? !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    : !!st.reducedFx;
  document.body.classList.toggle("reduced-fx", !!SETTINGS.reducedFx);
  if (typeof syncFxToggle === "function") syncFxToggle();
  if (typeof setQualityMode === "function") setQualityMode(st.quality || "auto");
  document.body.classList.toggle("touch-grande", st.touchSize === "grande");
  document.body.classList.toggle("touch-pequeno", st.touchSize === "pequeno");
  document.body.classList.toggle("hud-completo", st.hudMode === "completo");
  document.body.classList.toggle("hud-compacto", st.hudMode !== "completo");
  window.__joySens = st.joySens || 1;
  if (typeof setCameraHeight === "function")
    setCameraHeight(st.cameraHeight || "alta",
      { userZoom: st.cameraZoom || 1, snap: true });
  pendingBuild = { character: st.character, weapon: st.weapon, ability: st.ability };
}
function savePrefs() {
  SAVE.settings.character = pendingBuild.character;
  SAVE.settings.weapon = pendingBuild.weapon;
  SAVE.settings.ability = pendingBuild.ability;
  persistSave();
}

