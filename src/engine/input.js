/* ---------------- Entrada: teclado ---------------- */
var keys = {};
var attackHeld = false;
window.addEventListener("keydown", function (ev) {
  var k = ev.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].indexOf(k) >= 0) ev.preventDefault();
  if (ev.repeat) return;
  keys[k] = true;
  AudioSys.init();
  if (k === "f2" || k === "`") { ev.preventDefault(); setDebug(!debugOn); return; }
  if (typeof phase5Key === "function" && phase5Key(k, ev)) return;
  if (typeof phase4Key === "function" && phase4Key(k, ev)) return;
  if (typeof exploreKey === "function" && exploreKey(k, ev)) return;
  if (G.state === "build") {
    if (k === "escape") { goToMenu(); return; }
    var wk = ["facao", "laco", "estilingue", "enxada"], ak = ["grito", "redemoinho", "benzimento"];
    var ck = ["peao", "benzedeira", "cacador"];
    if (k >= "1" && k <= "4") selectBuild("weapon", wk[+k - 1]);
    else if (k >= "5" && k <= "7") selectBuild("ability", ak[+k - 5]);
    else if (k === "8" || k === "9" || k === "0") selectBuild("character", ck[k === "0" ? 2 : +k - 8]);
    else if (k === "enter" || k === " ") confirmBuild();
    return;
  }
  if (G.state === "dialogue" && (k === "e" || k === " " || k === "enter")) { advanceDialogue(); return; }
  if (k === "escape" && !ui.end.classList.contains("hidden")) { goToMenu(); return; }
  if ((k === "p" || k === "escape")) { togglePause(); return; }
  if (G.state !== "playing") return;
  if (k === "j" || k === " ") tryAttack();
  if (k === "k" || k === "shift") tryDodge();
  if (k === "l" || k === "u") tryAbility();
  if (k === "e") tryTalk();
  if (k === "q") useItem();
  if (k === "r") cycleItem();
});
window.addEventListener("keyup", function (ev) { keys[ev.key.toLowerCase()] = false; });
window.addEventListener("blur", function () { keys = {}; attackHeld = false; });

/* ---------------- Entrada: toque ---------------- */
var joy = { active: false, id: null, dx: 0, dy: 0 };
if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) document.body.classList.add("has-touch");
window.addEventListener("touchstart", function () { document.body.classList.add("has-touch"); }, { passive: true });
document.addEventListener("touchmove", function (ev) {
  /* painéis de seleção e campos de texto rolam no toque; o resto da página, não */
  if (ev.target && ev.target.closest &&
      ev.target.closest(".panel, #debugPanel, textarea, select")) return;
  ev.preventDefault();
}, { passive: false });
document.addEventListener("gesturestart", function (ev) { ev.preventDefault(); });

function joyCenter() {
  var r = ui.joyBase.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, rad: r.width / 2 };
}
ui.joyZone.addEventListener("pointerdown", function (ev) {
  ev.preventDefault(); AudioSys.init();
  joy.active = true; joy.id = ev.pointerId;
  ui.joyBase.classList.add("active");
  try { ui.joyZone.setPointerCapture(ev.pointerId); } catch (e) {}
  joyMove(ev);
});
ui.joyZone.addEventListener("pointermove", function (ev) { if (joy.active && ev.pointerId === joy.id) joyMove(ev); });
function joyEnd(ev) {
  if (ev.pointerId !== joy.id) return;
  joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
  ui.joyBase.classList.remove("active");
  ui.joyKnob.style.transform = "translate(0px,0px)";
}
ui.joyZone.addEventListener("pointerup", joyEnd);
ui.joyZone.addEventListener("pointercancel", joyEnd);
function joyMove(ev) {
  var c = joyCenter();
  var dx = ev.clientX - c.x, dy = ev.clientY - c.y;
  var len = Math.hypot(dx, dy), max = c.rad - 8;
  if (len > max) { dx = dx / len * max; dy = dy / len * max; len = max; }
  ui.joyKnob.style.transform = "translate(" + dx + "px," + dy + "px)";
  var dead = 10;
  var sens = (typeof SAVE !== "undefined" && SAVE && SAVE.settings.joySens) || 1;
  if (len < dead) { joy.dx = 0; joy.dy = 0; }
  else {
    joy.dx = Math.max(-1, Math.min(1, dx / max * sens));
    joy.dy = Math.max(-1, Math.min(1, dy / max * sens));
  }
}
function bindHold(btn, onDown, onUp) {
  btn.addEventListener("pointerdown", function (ev) {
    ev.preventDefault(); AudioSys.init(); btn.classList.add("active");
    try { btn.setPointerCapture(ev.pointerId); } catch (e) {}
    onDown();
  });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
    btn.addEventListener(t, function () { btn.classList.remove("active"); if (onUp) onUp(); });
  });
  btn.addEventListener("contextmenu", function (ev) { ev.preventDefault(); });
}
bindHold(ui.btnAttack, function () { attackHeld = true; if (G.state === "playing") tryAttack(); },
  function () { attackHeld = false; });
bindHold(ui.btnDodge, function () { if (G.state === "playing") tryDodge(); });
bindHold(ui.btnTalk, function () { if (G.state === "playing") tryTalk(); });
bindHold(ui.btnAbility, function () { if (G.state === "playing") tryAbility(); });
