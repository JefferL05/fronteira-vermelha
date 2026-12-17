"use strict";
/* ---- exploração: mapa com névoa de descoberta + marcador pessoal ---- */
function exploreOpenMap() {
  if (!exploreActive || !EXPLORE || exploreMapOpen) return;
  if (typeof fase3InCave === "function" && fase3InCave()) {
    toast("▼ No subterrâneo o mapa da superfície não abre — a saída é a luz ao sul.");
    return;
  }
  if (G.state !== "playing" && G.state !== "paused") return;
  exploreMapOpen = true;
  G.state = "paused";
  setControls(false);
  ui.pause.classList.add("hidden");
  exploreRenderMap();
  $("exploreMapScreen").classList.remove("hidden");
  AudioSys.talk();
  if (typeof padRefreshPrompts === "function") padRefreshPrompts(true);
}
function exploreCloseMap() {
  if (!exploreMapOpen) return;
  exploreMapOpen = false;
  $("exploreMapScreen").classList.add("hidden");
  if (exploreActive && G.state === "paused") {
    G.state = "playing";
    setControls(true);
  }
  AudioSys.talk();
  if (typeof padRefreshPrompts === "function") padRefreshPrompts(true);
}
function exploreRenderMap() {
  var def = EXPLORE.def, m = def.map, c = def.content;
  var cv = $("exploreMapCanvas");
  var portrait = EXPLORE_H > EXPLORE_W;
  var tw = portrait ? 720 : 960, th = portrait ? 960 : 720;
  if (cv.width !== tw || cv.height !== th) { cv.width = tw; cv.height = th; }
  var kicker = $("exploreMapKicker"), title = $("exploreMapTitle");
  if (kicker) kicker.textContent = "EXPLORAÇÃO · MAPA " + EXPLORE.mapIdx + " DE 15";
  if (title) title.textContent = m.name.toUpperCase();
  cv.setAttribute("aria-label",
    "Mapa de " + m.name + ": toque para marcar um ponto");
  var g = cv.getContext("2d");
  var W = cv.width, H = cv.height, sx = W / EXPLORE_W, sy = H / EXPLORE_H;
  var sv = exploreSave();
  g.fillStyle = "#14100c"; g.fillRect(0, 0, W, H);
  var cell = 100;
  var revealedCells = {};
  (sv.cells || []).forEach(function (id) { revealedCells[id] = 1; });
  for (var gy = 0; gy < EXPLORE_H / cell; gy++) {
    for (var gx = 0; gx < EXPLORE_W / cell; gx++) {
      var reg = exploreRegionAt(gx * cell + cell / 2, gy * cell + cell / 2);
      /* celula de nevoa e 200px (id gy*64+gx); mapa desenha 100px */
      var cellId = Math.floor(gy / 2) * 64 + Math.floor(gx / 2);
      if (sv.regions & reg.bit) {
        g.fillStyle = reg.color; g.globalAlpha = 0.55;
      } else if (revealedCells[cellId]) {
        g.fillStyle = reg.color; g.globalAlpha = 0.30;
      } else {
        g.fillStyle = "#241a10"; g.globalAlpha = 1;
      }
      g.fillRect(gx * cell * sx, gy * cell * sy, cell * sx + 1, cell * sy + 1);
    }
  }
  g.globalAlpha = 1;
  EXPLORE_REGIONS.forEach(function (r) {
    var lx = r.labelAt[0] * sx, ly = r.labelAt[1] * sy;
    g.textAlign = "center";
    if (sv.regions & r.bit) {
      g.font = "800 19px Sora, sans-serif";
      var twd = g.measureText(r.name).width + 22;
      g.fillStyle = "rgba(20,12,6,.78)";
      g.fillRect(lx - twd / 2, ly - 22, twd, 32);
      g.strokeStyle = "rgba(255,209,102,.7)"; g.lineWidth = 2;
      g.strokeRect(lx - twd / 2, ly - 22, twd, 32);
      g.fillStyle = "#fff3dd";
      g.fillText(r.name, lx, ly);
    } else {
      g.fillStyle = "rgba(232,211,174,.4)";
      g.font = "800 26px Sora, sans-serif";
      g.fillText("?", lx, ly);
    }
  });
  /* estradas só onde já pisou */
  g.strokeStyle = "rgba(255,243,221,.5)"; g.lineWidth = 4;
  def.roads.forEach(function (r) {
    var mid = exploreRegionAt((r[0] + r[2]) / 2, (r[1] + r[3]) / 2);
    if (!(sv.regions & mid.bit)) return;
    g.beginPath(); g.moveTo(r[0] * sx, r[1] * sy);
    g.lineTo(r[2] * sx, r[3] * sy); g.stroke();
  });
  /* limites naturais nomeados (lados canônicos transformados) */
  var strip = exploreXformRect(c, [4520, 0, 280, EXPLORE_CANON_H]);
  g.fillStyle = exploreHexA(c.strip, 0.9);
  g.fillRect(strip[0] * sx, strip[1] * sy, strip[2] * sx, strip[3] * sy);
  g.fillStyle = "rgba(255,243,221,.8)";
  g.font = "700 13px Sora, sans-serif"; g.textAlign = "center";
  function boundLabel(canonRect, text) {
    var r = exploreXformRect(c, canonRect);
    var cxp = (r[0] + r[2] / 2) * sx, cyp = (r[1] + r[3] / 2) * sy;
    var vertical = r[3] > r[2];
    g.save(); g.translate(cxp, cyp);
    if (vertical) g.rotate(-Math.PI / 2);
    g.fillText(text, 0, 4);
    g.restore();
  }
  boundLabel([0, 0, EXPLORE_CANON_W, 70], c.bounds[0]);
  boundLabel([0, 0, 130, EXPLORE_CANON_H], c.bounds[1]);
  boundLabel([4520, 0, 280, EXPLORE_CANON_H], c.bounds[2]);
  boundLabel([0, EXPLORE_CANON_H - 70, EXPLORE_CANON_W, 70], c.bounds[3]);
  g.font = "800 19px Sora, sans-serif";
  /* POIs revelados pela torre (Fase 3) aparecem em azul mesmo sem visitar */
  var revealedPois = (sv.fase3 && sv.fase3.revealedPois) || [];
  function poiKnown(kind, id) {
    return revealedPois.indexOf(kind + ":" + id) >= 0;
  }
  EXPLORE_RESTS.forEach(function (r) {
    if (sv.rests.indexOf(r.id) < 0 && !poiKnown("rest", r.id)) return;
    g.fillStyle = sv.rests.indexOf(r.id) >= 0 ? "#ffb37a" : "#7dd8ff";
    g.fillText("☾", r.x * sx, r.y * sy + 7);
  });
  EXPLORE_LORE.forEach(function (l) {
    if (sv.lore.indexOf(l.id) < 0 && !poiKnown("lore", l.id)) return;
    g.fillStyle = sv.lore.indexOf(l.id) >= 0 ? "#e8d3ae" : "#7dd8ff";
    g.font = "800 15px Sora, sans-serif";
    g.fillText("✎", l.x * sx, l.y * sy + 5);
    g.font = "800 19px Sora, sans-serif";
  });
  EXPLORE_CHESTS.forEach(function (ch) {
    var opened = sv.chests.indexOf(ch.id) >= 0;
    if (!opened && !poiKnown("chest", ch.id)) return;
    g.fillStyle = opened ? "#ffd166" : "#7dd8ff";
    g.font = "800 15px Sora, sans-serif";
    g.fillText(opened ? "▣" : "▣?", ch.x * sx, ch.y * sy + 5);
    g.font = "800 19px Sora, sans-serif";
  });
  if (typeof fase3Tower === "function") {
    var f3 = sv.fase3 || {}, tw = fase3Tower(), ce = fase3CaveEntry();
    var lay = def.frontier;
    if (f3.tower || poiKnown("tower", "torre") ||
        (sv.regions & exploreRegionAt(tw.x, tw.y).bit)) {
      g.fillStyle = f3.tower ? "#ffd166" : "#7dd8ff";
      g.fillText("▲", tw.x * sx, tw.y * sy + 7);
    }
    if (f3.caveFound || poiKnown("cave", "tunel")) {
      g.fillStyle = f3.caveFound ? "#b8c8ff" : "#7dd8ff";
      g.fillText("▼", ce.x * sx, ce.y * sy + 7);
    }
    [[lay.portalNext, "next", EXPLORE.mapIdx + 1],
     [lay.portalPrev, "prev", EXPLORE.mapIdx - 1]].forEach(function (pp) {
      if (!pp[0]) return;
      if (!(sv.regions & exploreRegionAt(pp[0].x, pp[0].y).bit) &&
          !poiKnown("portal", pp[1])) return;
      g.fillStyle = SAVE.campaign.unlocked >= pp[2] ? "#7dd8ff" : "#8d8478";
      g.font = "800 15px Sora, sans-serif";
      g.fillText("◉→" + pp[2], pp[0].x * sx, pp[0].y * sy + 5);
      g.font = "800 19px Sora, sans-serif";
    });
  }
  if (sv.shortcuts.indexOf(def.shortcutId) >= 0) {
    g.fillStyle = "#7dd87d";
    g.fillText("⚿", def.gatePoint.x * sx, def.gatePoint.y * sy + 7);
  }
  if (sv.miniboss) {
    g.fillStyle = "#ff8a7a";
    g.fillText("♟✓", def.miniCenter.x * sx, def.miniCenter.y * sy);
  }
  if (sv.boss) {
    g.fillStyle = "#ff8a7a";
    g.fillText("♛✓", def.bossCenter.x * sx, def.bossCenter.y * sy);
  }
  var cvv = EXPLORE.caravan;
  g.fillStyle = "#57c7b8"; g.fillText("🛒", cvv.x * sx, cvv.y * sy + 7);
  var dyn = G.eventDirector && G.eventDirector.active;
  if (dyn && dyn.id === "portal_dimensional") {
    g.fillStyle = "#d9c2ff"; g.fillText("◉", dyn.x * sx, dyn.y * sy + 7);
  }
  if (sv.marker) {
    g.strokeStyle = "#ffd166"; g.lineWidth = 3.5;
    var mx = sv.marker.x * sx, my = sv.marker.y * sy;
    g.beginPath();
    g.moveTo(mx - 11, my - 11); g.lineTo(mx + 11, my + 11);
    g.moveTo(mx + 11, my - 11); g.lineTo(mx - 11, my + 11);
    g.stroke();
  }
  var px = G.player.x * sx, py = G.player.y * sy;
  g.fillStyle = "#fff3dd";
  g.beginPath(); g.arc(px, py, 9, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#c93a2b"; g.lineWidth = 3.5;
  g.beginPath(); g.arc(px, py, 13, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#fff3dd"; g.font = "800 14px Sora, sans-serif";
  g.fillText("VOCÊ", px, py - 20);
  var found = EXPLORE_REGIONS.filter(function (r) { return sv.regions & r.bit; }).length;
  var todName = EXPLORE.tod === "noite" ? "☾ noite"
    : EXPLORE.tod === "dia" ? "☀ dia" : "🌇 entardecer";
  $("exploreMapMeta").innerHTML =
    "Regiões <b>" + found + "/" + EXPLORE_REGIONS.length + "</b> · baús <b>" +
    sv.chests.length + "/" + EXPLORE_CHESTS.length + "</b> · descansos <b>" +
    sv.rests.length + "/" + EXPLORE_RESTS.length + "</b><br>" + todName +
    " · moedas da sessão: <b>" + G.coins + "</b>" +
    (sv.boss ? " · " + m.boss + " derrotado ✓" : "") +
    (typeof exploreScale === "function"
      ? "<br>Escala: <b>" + exploreScale(EXPLORE.mapIdx).label +
        "</b> · você: <b>" +
        exploreCoordText(EXPLORE.mapIdx, G.player.x, G.player.y) + "</b>"
      : "") +
    (sv.fase3
      ? " · ▲ torre " + (sv.fase3.tower ? "✓" : "—") +
        " · ▼ " + def.frontier.caveName.toLowerCase() + " " +
        (sv.fase3.caveFound ? "✓" : "—") +
        "<br>Território <b>" + def.w + "×" + def.h + "</b> · ◉ portais ligam mapas vizinhos desbloqueados"
      : "");
}
function exploreMapTap(clientX, clientY) {
  var cv = $("exploreMapCanvas"), r = cv.getBoundingClientRect();
  var wx = (clientX - r.left) / r.width * EXPLORE_W;
  var wy = (clientY - r.top) / r.height * EXPLORE_H;
  var sv = exploreSave();
  if (sv.marker && Math.hypot(sv.marker.x - wx, sv.marker.y - wy) < 260) {
    sv.marker = null;
    toast("✕ Marcador removido.");
  } else {
    sv.marker = { x: Math.round(wx), y: Math.round(wy) };
    toast("✕ Marcador colocado — a seta dourada aponta o caminho.");
  }
  explorePersist();
  AudioSys.mapPick();
  exploreRenderMap();
}
$("exploreMapCanvas").addEventListener("pointerdown", function (ev) {
  ev.preventDefault();
  exploreMapTap(ev.clientX, ev.clientY);
});
$("exploreMapCloseBtn").addEventListener("click", function () { exploreCloseMap(); });
$("exploreMarkerClearBtn").addEventListener("click", function () {
  var sv = exploreSave();
  sv.marker = null;
  explorePersist();
  exploreRenderMap();
  toast("✕ Marcador removido.");
});
$("exploreMapMenuBtn").addEventListener("click", function () {
  exploreMapOpen = false;
  $("exploreMapScreen").classList.add("hidden");
  goToMenu();
});
$("exploreMapBtn").addEventListener("click", function () {
  AudioSys.init();
  if (exploreMapOpen) exploreCloseMap(); else exploreOpenMap();
});
/* ---- debug + hooks de teste (sem atalho visível ao jogador comum) ---- */
function exploreDebugEnter(idx) {
  var k = Math.max(1, Math.min(15, Math.floor(idx || 1)));
  pendingMode = "explore"; pendingCampaignMap = k;
  startExplore({ character: SAVE.settings.character,
    weapon: SAVE.settings.weapon, ability: SAVE.settings.ability }, k);
}
function exploreDebugNight() {
  if (!exploreActive || !EXPLORE) { exploreDebugEnter(1); }
  EXPLORE.tod = "noite"; EXPLORE.todT = 0;
  setScene("camp" + EXPLORE.mapIdx, "noite", EXPLORE.mapIdx);
  updateHUD();
}
function exploreDebugPortal() {
  if (!exploreActive || !EXPLORE) exploreDebugEnter(1);
  EXPLORE.portalT = 0;
  G.player.x = EXPLORE.def.homeCenter.x;
  G.player.y = EXPLORE.def.homeCenter.y;
  clampCam(true);
}
if (window.__game) {
  window.__game.explore = {
    get active() { return exploreActive; },
    get mapOpen() { return exploreMapOpen; },
    enter: function (idx) { exploreDebugEnter(idx || 1); return exploreActive; },
    density: exploreDensityAudit, genRules: EXPLORE_GEN_RULES,
    data: function (idx) {
      var def = exploreMapDef(idx);
      return { idx: idx, w: def.w, h: def.h, rot: def.content.rot,
        mir: def.content.mir, split: def.content.split,
        regions: def.regions.map(function (r) { return r.name; }),
        rests: def.rests.map(function (r) { return r.name; }),
        chests: def.chests.length, lore: def.lore.length,
        bounds: def.content.bounds, mech: def.map.mech,
        hazards: def.hazards.map(function (hz) { return hz.kind; }) };
    },
    snapshot: function () {
      if (!exploreActive || !EXPLORE) return { active: false };
      var sv = exploreSave();
      return { active: true, mapIdx: EXPLORE.mapIdx,
        world: [WORLD.w, WORLD.h], region: EXPLORE.region,
        regionRole: EXPLORE.regionRole,
        regionsTotal: EXPLORE_REGIONS.length,
        tod: EXPLORE.tod, player: [Math.round(G.player.x), Math.round(G.player.y)],
        hp: Math.ceil(G.player.hp), coins: G.coins, state: G.state,
        records: EXPLORE.records.length,
        aliveRecords: EXPLORE.records.filter(function (r) { return r.alive; }).length,
        awake: EXPLORE.records.filter(function (r) { return r.awake; }).length,
        aggro: EXPLORE.records.filter(function (r) { return r.aggro; }).length,
        enemiesAlive: G.enemies.filter(function (e) { return !e.dead; }).length,
        chunks: exploreChunkOrder.length, gateOpen: EXPLORE.gateOpen,
        secretOpen: EXPLORE.secretOpen, items: Object.assign({}, G.items),
        rewardCoins: EXPLORE.rewardCoins || 0,
        env: G.env ? G.env.mech : null,
        hazards: (G.hazards || []).length,
        caravan: [Math.round(EXPLORE.caravan.x), Math.round(EXPLORE.caravan.y)],
        save: JSON.parse(JSON.stringify(sv)) };
    },
    teleport: function (x, y) {
      G.player.x = x; G.player.y = y; clampCam(true);
      exploreDiscoverRegion(true);
      return [G.player.x, G.player.y];
    },
    teleportRole: function (role) {
      var def = EXPLORE.def;
      var pts = { home: def.homeCenter, mini: def.miniCenter,
        boss: def.bossCenter, gate: def.gatePoint, secret: def.secretRoom,
        entry: def.entry, portal: def.portalAnchor };
      var reg = def.regions.filter(function (r) { return r.role === role; })[0];
      var p = pts[role] || (reg ? { x: reg.labelAt[0], y: reg.labelAt[1] } : def.entry);
      G.player.x = p.x; G.player.y = p.y; clampCam(true);
      exploreDiscoverRegion(true);
      return [Math.round(p.x), Math.round(p.y), EXPLORE.region];
    },
    setTod: function (tod) {
      EXPLORE.tod = tod; EXPLORE.todT = 0;
      setScene("camp" + EXPLORE.mapIdx, tod, EXPLORE.mapIdx);
      return EXPLORE.tod;
    },
    interact: function () { exploreUpdateInteract(); exploreInteract(); },
    openMap: function () { exploreOpenMap(); return exploreMapOpen; },
    closeMap: function () { exploreCloseMap(); return exploreMapOpen; },
    killPlayer: function () { G.player.hp = 1; G.player.iframes = 0; G.player.shield = 0; damagePlayer(999, 0, null); },
    damageRecord: function (mode, dmg) {
      var rec = EXPLORE.records.filter(function (r) { return r.mode === mode && r.alive; })[0];
      if (!rec) return null;
      if (!rec.awake) exploreWake(rec);
      if (rec.entity) damageEnemy(rec.entity, dmg || 99999, 0, 0, "player");
      return rec.alive;
    },
    aggroRecord: function (mode) {
      var rec = EXPLORE.records.filter(function (r) { return r.mode === mode && r.alive; })[0];
      if (!rec) return null;
      G.player.x = rec.homeX + 200; G.player.y = rec.homeY;
      clampCam(true);
      if (!rec.awake) exploreWake(rec);
      exploreAggro(rec, "teste");
      return { type: rec.type, aggro: rec.aggro,
        bossBar: !ui.bossWrap.classList.contains("hidden") };
    },
    floodFill: function () {
      var def = EXPLORE.def;
      var cell = 40, gw = Math.floor(EXPLORE_W / cell), gh = Math.floor(EXPLORE_H / cell);
      var seen = new Uint8Array(gw * gh), queue = [];
      function passable(gx, gy) {
        var x = gx * cell + cell / 2, y = gy * cell + cell / 2;
        return !collides(x, y, 16);
      }
      var sx = Math.floor(def.entry.x / cell), sy = Math.floor(def.entry.y / cell);
      queue.push([sx, sy]); seen[sy * gw + sx] = 1;
      while (queue.length) {
        var cur = queue.pop(), cx = cur[0], cy = cur[1];
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var nx = cx + d[0], ny = cy + d[1];
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) return;
          if (seen[ny * gw + nx] || !passable(nx, ny)) return;
          seen[ny * gw + nx] = 1; queue.push([nx, ny]);
        });
      }
      function reach(x, y) {
        var gx = Math.floor(x / cell), gy = Math.floor(y / cell);
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
          var nx = gx + dx, ny = gy + dy;
          if (nx >= 0 && ny >= 0 && nx < gw && ny < gh && seen[ny * gw + nx])
            return true;
        }
        return false;
      }
      var gateEastPt = exploreXformPoint(def.content, 3220, 2450);
      var out = { mapIdx: EXPLORE.mapIdx, regions: {}, chests: {}, rests: {},
        lore: {}, records: {}, gateEast: reach(gateEastPt[0], gateEastPt[1]),
        secretRoom: reach(def.secretRoom.x, def.secretRoom.y),
        spawnInObstacle: [] };
      EXPLORE_REGIONS.forEach(function (r) {
        out.regions[r.id] = reach(r.labelAt[0], r.labelAt[1]);
      });
      EXPLORE_CHESTS.forEach(function (ch) { out.chests[ch.id] = reach(ch.x, ch.y); });
      EXPLORE_RESTS.forEach(function (r) { out.rests[r.id] = reach(r.x, r.y); });
      EXPLORE_LORE.forEach(function (l) { out.lore[l.id] = reach(l.x, l.y); });
      EXPLORE.records.forEach(function (rec) {
        out.records[rec.idx + ":" + rec.type + ":" + rec.mode] =
          reach(rec.homeX, rec.homeY);
        if (collides(rec.homeX, rec.homeY, 16))
          out.spawnInObstacle.push(rec.idx + ":" + rec.type + ":" + rec.mode);
      });
      var total = 0;
      for (var i = 0; i < seen.length; i++) total += seen[i];
      out.reachableCells = total; out.totalCells = gw * gh;
      return out;
    }
  };
}
