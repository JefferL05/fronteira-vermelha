/* ---------------- HUD ----------------
   updateHUD roda todo quadro; só escreve no DOM quando o valor muda
   (auditoria Fase 0: textContent/width repetidos custavam layout à toa). */
var hudCache = {};
/* Fase 2 HUD mobile: feedback de dano nas bordas + tremida da barra de vida.
   Só apresentação — nenhum valor de dano muda. reducedFx = véu fraco, sem tremida. */
var hurtFxT = 0;
function hudHurtFx(kind, amt) {
  var v = ui.hurtVignette;
  if (!v) return;
  v.classList.toggle("shield-hit", kind === "shield");
  v.style.transition = "none";
  v.style.opacity = String(SETTINGS.reducedFx ? 0.35
    : Math.min(1, 0.45 + (amt || 0) / 40));
  void v.offsetWidth;
  v.style.transition = "";
  clearTimeout(hurtFxT);
  hurtFxT = setTimeout(function () { v.style.opacity = "0"; }, SETTINGS.reducedFx ? 60 : 110);
  if (kind === "hurt" && typeof SAVE !== "undefined" && SAVE &&
      SAVE.settings.phoneVibrate !== false && navigator.vibrate) {
    try { navigator.vibrate(SETTINGS.reducedFx ? 12 : 35); } catch (e) {}
  }
  if (kind === "hurt" && !SETTINGS.reducedFx && ui.hpBar) {
    ui.hpBar.classList.remove("hurt-shake"); void ui.hpBar.offsetWidth;
    ui.hpBar.classList.add("hurt-shake");
  }
}
function hudText(el, key, val) { if (hudCache[key] !== val) { hudCache[key] = val; el.textContent = val; } }
function hudWidth(el, key, pct) {
  var v = Math.round(Math.max(0, Math.min(100, pct)) * 10) / 10;
  if (hudCache[key] !== v) { hudCache[key] = v; el.style.width = v + "%"; }
}
/* Polimento HUD: região/objetivo são transitórios no modo compacto —
   aparecem quando o texto muda (números ignorados: "restam 4"→"restam 3"
   não reabre) e somem sozinhos; tocar no selo reexibe. Completo = sempre. */
var hudInfoKey = null, hudInfoTimer = 0;
function hudShowInfo(ms) {
  document.body.classList.add("hud-info-show");
  clearTimeout(hudInfoTimer);
  hudInfoTimer = setTimeout(function () {
    document.body.classList.remove("hud-info-show");
  }, ms || 4200);
}
var hudInfoLastPill = null, hudInfoLastObj = null;
function hudTransientInfo(pill, obj) {
  if (pill === hudInfoLastPill && obj === hudInfoLastObj) return;
  hudInfoLastPill = pill; hudInfoLastObj = obj;
  var key = (pill + "|" + obj).replace(/[0-9]+/g, "#");
  if (key === hudInfoKey) return;
  hudInfoKey = key;
  hudShowInfo(4200);
}
(function () {
  var pill = $("wavePill");
  if (pill) pill.addEventListener("click", function () { hudShowInfo(6000); });
  var mm = $("minimap25");
  if (mm) {
    var toggleMini = function () { mm.classList.toggle("expanded"); };
    mm.addEventListener("click", toggleMini);
    mm.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggleMini(); }
    });
  }
})();
function updateHUD() {
  if (!G) return;
  var p = G.player;
  hudWidth(ui.hpFill, "hp", p.hp / p.maxHp * 100);
  hudText(ui.hpNum, "hpNum", Math.ceil(p.hp) + "/" + p.maxHp);
  var hpLow = !p.dead && p.hp <= p.maxHp * 0.28;
  if (hudCache.hpLow !== hpLow) { hudCache.hpLow = hpLow; ui.hpFill.classList.toggle("low", hpLow); }
  /* escudo em barra própria (escala 0–60, número exato ao lado) */
  hudWidth(ui.shieldFill, "shield", Math.min(100, p.shield / 60 * 100));
  hudText(ui.shieldNum, "shieldNum", String(Math.max(0, Math.ceil(p.shield))));
  var shieldEmpty = p.shield <= 0.5;
  if (hudCache.shieldEmpty !== shieldEmpty) {
    hudCache.shieldEmpty = shieldEmpty;
    ui.shieldRow.classList.toggle("empty", shieldEmpty);
  }
  var dpct = p.dodgeCdMax ? (1 - p.dodgeCd / p.dodgeCdMax) * 100 : 100;
  hudWidth(ui.dodgeFill, "dodge", dpct);
  hudText(ui.dodgeLabel, "dodgeLabel", p.dodgeCd <= 0
    ? "Esquiva pronta" + ((typeof PAD !== "undefined" && PAD.active) ? " (A)" : "")
    : "Esquiva...");
  var cd = Math.round(100 - dpct);
  if (hudCache.cd !== cd) { hudCache.cd = cd; ui.btnDodge.style.setProperty("--cd", String(cd)); }
  hudText(ui.cdDodge, "cdDodge", p.dodgeCd > 0.05
    ? (Math.ceil(p.dodgeCd * 10) / 10).toFixed(1).replace(".", ",") : "");
  var acd = p.abilityCdMax ? Math.round(p.abilityCd / p.abilityCdMax * 100) : 0;
  if (hudCache.acd !== acd) { hudCache.acd = acd; ui.btnAbility.style.setProperty("--cd", String(acd)); }
  hudText(ui.cdAbility, "cdAbility", p.abilityCd > 0 ? Math.ceil(p.abilityCd) + "s" : "");
  /* anel do ataque acompanha a recarga do golpe (só leitura, sem mudar valor) */
  var atkCdMax = p.comboStep === 0 && p.comboShown === 3 ? p.atkCdMax * 1.45 : p.atkCdMax;
  var kcd = atkCdMax ? Math.round(Math.max(0, Math.min(1, p.atkCd / atkCdMax)) * 100) : 0;
  if (hudCache.kcd !== kcd) { hudCache.kcd = kcd; ui.btnAttack.style.setProperty("--cd", String(kcd)); }
  var compactHud = view.w < 640 || view.h <= 480;
  var abilityName = ABILITIES[p.ability] ? ABILITIES[p.ability].name : "Habilidade";
  setElIco(ui.abilityIco, ABILITY_ICO[p.ability] || "grito", "✦");
  setElIco(ui.abilityBtnIco, ABILITY_ICO[p.ability] || "grito", "✦");
  setElIco(ui.attackBtnIco,
    G.tempWeapon ? WEAPON_ICO[G.tempWeapon.id] : WEAPON_ICO[G.build.weapon] || "facao", "⚔");
  hudText(ui.abilityTxt, "abilityRow",
    (compactHud ? abilityName.split(" ")[0] : abilityName) +
    (p.abilityCd <= 0 ? (compactHud ? " pronta"
        : " pronta (" + ((typeof PAD !== "undefined" && PAD.active) ? "Y" : "L") + ")")
      : " em " + Math.ceil(p.abilityCd) + "s"));
  if (hudCache.comboShown !== p.comboShown) {
    hudCache.comboShown = p.comboShown;
    ui.comboRow.classList.toggle("off", p.comboShown === 0);
    hudText(ui.comboTxt, "comboTxt", p.comboShown === 3 ? "COMBO ×1,6"
      : "COMBO " + Math.max(1, p.comboShown) + "/3");
    for (var ci = 0; ci < 3; ci++) {
      ui.comboPips[ci].className = "pip" + (ci < p.comboShown ? " on" + (ci === 2 ? " big" : "") : "");
    }
  }
  var cbar = p.comboShown ? Math.round(Math.max(0, p.comboTimer / BALANCE.player.comboWindow) * 20) / 20 : 0;
  if (hudCache.cbar !== cbar) { hudCache.cbar = cbar; ui.comboBar.style.transform = "scaleX(" + cbar + ")"; }
  var remaining = mainEnemyCount();
  /* retrato estreito: selo/objetivo curtos para não invadir vida e botões
     (a fonte pixel é larga); no chefe o objetivo some — o nome do chefe
     na barra já diz tudo e não pode ficar atrás do objetivo (Fase 0). */
  hudText(ui.coinNum, "coins", String(G.coins));
  hudText(ui.dustNum, "dust", String(typeof SAVE !== "undefined" && SAVE && SAVE.meta ? SAVE.meta.dust : 0));
  var abReady = p.abilityCd <= 0 && !p.dead;
  if (hudCache.abReady !== abReady) { hudCache.abReady = abReady;
    ui.btnAbility.classList.toggle("is-ready", abReady); }
  /* mochila: quantidade, selecionado e efeito ativo (pimenta/véu) */
  if (ui.itemSlots) {
    var itemKey = "";
    for (var iki = 0; iki < CONSUMABLE_IDS.length; iki++)
      itemKey += itemCount(CONSUMABLE_IDS[iki]) + "/";
    itemKey += "|" + G.itemSel + "|" + (p.buffT > 0 ? Math.ceil(p.buffT) : 0) +
      "|" + (p.veilT > 0 ? 1 : 0);
    if (hudCache.itemKey !== itemKey) {
      hudCache.itemKey = itemKey;
      ui.itemSlots.forEach(function (slot) {
        var id = slot.getAttribute("data-item"), def = CONSUMABLES[id];
        var n = itemCount(id);
        var active = (id === "pimenta" && p.buffT > 0) || (id === "veu" && p.veilT > 0);
        slot.className = "item-slot" + (G.itemSel === id ? " sel" : "") +
          (n <= 0 ? " empty" : "") + (active ? " active" : "");
        slot.querySelector(".item-n").textContent =
          id === "pimenta" && p.buffT > 0 ? Math.ceil(p.buffT) + "s" : "×" + n;
        slot.setAttribute("aria-label", "Usar " + def.name + " (" + n + " na mochila" +
          (G.itemSel === id ? ", selecionado" : "") + ")");
        slot.title = def.name + " ×" + n + "/" + def.cap + " — " + def.desc;
      });
    }
  }
  /* arma temporária: nome + contagem + barra (só aparece nos 10s) */
  if (ui.tempHud) {
    var twHud = G.tempWeapon, twDefHud = twHud ? TEMP_WEAPONS[twHud.id] : null;
    var tempKey = twHud ? twHud.id + "|" + Math.ceil(twHud.t * 10) + "|" +
      (twHud.shotsLeft === Infinity ? "-" : twHud.shotsLeft) : "";
    if (hudCache.tempKey !== tempKey) {
      hudCache.tempKey = tempKey;
      ui.tempHud.classList.toggle("hidden", !twHud);
      if (twHud) {
        ui.tempHud.style.setProperty("--temp-color", twDefHud.color);
        setElIco(ui.tempWeaponIco, WEAPON_ICO[twHud.id] || "explosao", twDefHud.icon);
        ui.tempName.textContent = twDefHud.name.toUpperCase();
        ui.tempMeta.textContent =
          twHud.id === "laser" ? "Segure o ataque · feixe perfurante"
          : twHud.id === "choque" ? "Ataque · arco que salta e atordoa"
          : twHud.id === "granada" ? "Ataque · explosão em área telegrafada"
          : twHud.shotsLeft > 0 ? "Ataque · " + twHud.shotsLeft +
              (twHud.shotsLeft === 1 ? " tiro enorme restante" : " tiros enormes restantes")
          : "Sem tiros · sua arma volta já";
        if (ui.attackLabel) ui.attackLabel.textContent = twDefHud.short;
        ui.btnAttack.setAttribute("aria-label",
          "Atacar com " + twDefHud.name);
      } else {
        if (ui.attackLabel) ui.attackLabel.textContent = "ATAQUE";
        ui.btnAttack.setAttribute("aria-label", "Atacar");
      }
    }
    if (twHud) {
      var tTxt = Math.max(0, twHud.t).toFixed(1).replace(".", ",") + "s";
      if (hudCache.tempTime !== tTxt) {
        hudCache.tempTime = tTxt;
        ui.tempTime.textContent = tTxt;
        ui.tempHud.classList.toggle("urgent", twHud.t <= 3);
      }
      var tFrac = Math.max(0, Math.min(1, twHud.t / twHud.dur));
      var tBar = Math.round(tFrac * 100) / 100;
      if (hudCache.tempBar !== tBar) {
        hudCache.tempBar = tBar;
        ui.tempBar.style.transform = "scaleX(" + tBar + ")";
      }
    }
  }
  var narrow = view.w < 640;
  if (G.defense && G.mission && (G.mission.kind === "defend" || G.mission.kind === "escort")) {
    if (ui.defenseWrap.classList.contains("hidden")) ui.defenseWrap.classList.remove("hidden");
    hudText(ui.defenseName, "defName", G.defense.name.toUpperCase() + " · " +
      Math.max(0, Math.ceil(G.defense.hp)) + "/" + G.defense.maxHp);
    hudWidth(ui.defenseFill, "defense", G.defense.hp / G.defense.maxHp * 100);
  } else if (!ui.defenseWrap.classList.contains("hidden")) ui.defenseWrap.classList.add("hidden");
  if (typeof exploreActive !== "undefined" && exploreActive &&
      typeof exploreHudText === "function") {
    var exHud = exploreHudText(narrow);
    hudText(ui.wavePill, "pill", exHud.pill);
    hudText(ui.objective, "obj", exHud.objective);
  } else if (G.node && G.mission) {
    var hudCh = CHAPTERS[G.chapter - 1];
    if (hudCh && hudCh.campaign) {
      var cmHud = campaignMap(hudCh.campaign);
      hudText(ui.wavePill, "pill", narrow
        ? "MAPA " + cmHud.idx + "/15 · RESTAM " + remaining
        : "MAPA " + cmHud.idx + "/15 · " + cmHud.name.toUpperCase() +
          " · RESTAM " + remaining);
    } else {
      var chName = G.chapter === 2 ? "MATA E RIO" : "PRAÇA E ESTRADA";
      hudText(ui.wavePill, "pill", narrow
        ? "CAP." + G.chapter + " " + (G.chapter === 2 ? "MATA/RIO" : "PRAÇA") + " · RESTAM " + remaining
        : "CAP. " + G.chapter + " " + chName + " · RESTAM " + remaining);
    }
    hudText(ui.objective, "obj", missionObjectiveText());
  } else if (G.wave === 0) {
    hudText(ui.wavePill, "pill", narrow ? "A PRAÇA" : "PRAÇA DA FRONTEIRA");
    hudText(ui.objective, "obj", "Fale com Dona Cida");
  } else if (G.intermission) {
    var secs = Math.max(1, Math.ceil(G.intermission.t));
    hudText(ui.wavePill, "pill", "RESPIRO · " + secs + "s");
    hudText(ui.objective, "obj", G.intermission.next >= 6
      ? "O Touro Bravo vem aí — pegue as moedas!"
      : "Pegue moedas e cura · onda " + G.intermission.next + "/5 em " + secs + "s");
  } else if (G.wave >= 6) {
    hudText(ui.wavePill, "pill", "CAP.1 · CHEFE FINAL");
    hudText(ui.objective, "obj", "Derrube o Touro Bravo!");
  } else {
    hudText(ui.wavePill, "pill", narrow
      ? "CAP.1 · ONDA " + G.wave + "/5 · RESTAM " + remaining
      : "CAP. 1 · ONDA " + G.wave + "/5 · RESTAM " + remaining);
    hudText(ui.objective, "obj", G.tornado
      ? (G.tornado.phase === "warn" ? "Vento vindo — olhe o trajeto no chão!"
         : G.tornado.kind === "tornado" ? "Atraia a horda para o tornado!" : "Use o redemoinho a seu favor!")
      : G.blackoutT > 0 ? "Apagão de poeira — fique perto!"
      : narrow ? "Derrote os bichos" : "Derrote todos os bichos");
  }
  var objVis = ((typeof exploreActive !== "undefined" && exploreActive) ||
    !(!G.node && G.wave >= 6 && !G.intermission)) ? "visible" : "hidden";
  if (hudCache.objVis !== objVis) { hudCache.objVis = objVis; ui.objective.style.visibility = objVis; }
  hudTransientInfo(ui.wavePill.textContent, ui.objective.textContent);
  if (G.boss && !G.boss.dead) hudWidth(ui.bossFill, "boss", G.boss.hp / G.boss.maxHp * 100);
  updateEventAlert();
  updateMissionPill();
}
