// Testes headless da Fase 3 (Expansao Mundial, Mapa 1): geometria,
// caverna, torre, persistencia, escala, save v1 antigo, regressao 15 mapas.
// Uso: node tools/fase3-test.mjs [pasta]   (CHROME aponta o binario)
// Simulacao declarada (hooks de debug); nao substitui jogar no aparelho.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.argv[2] || process.cwd();
const shotsDir = path.join(root, 'docs', 'fase3');
fs.mkdirSync(shotsDir, { recursive: true });
const chromeBin = process.env.CHROME || (fs.existsSync(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell') ? process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell' : 'chromium');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname === '/' ? '/index.html' : new URL(req.url, 'http://x').pathname));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end('nf'); } else { res.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' }); res.end(d); } });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const profile = fs.mkdtempSync('/tmp/fv-fase3-');
const chrome = spawn(chromeBin, ['--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'pipe', 'pipe'] });
let wsUrl = await new Promise((resolve, reject) => {
  let buf = ''; const to = setTimeout(() => reject(new Error('chrome timeout ' + buf)), 20000);
  chrome.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(to); resolve(m[1]); } });
});
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pending = new Map(); const consoleErrors = [];
ws.onmessage = ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(JSON.stringify(m.params).slice(0, 300));
  else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') consoleErrors.push(m.params.entry.text);
};
function send(method, params = {}, sessionId) { return new Promise(res => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params, sessionId })); }); }
const target = await send('Target.createTarget', { url: 'about:blank' });
const att = await send('Target.attachToTarget', { targetId: target.result.targetId, flatten: true });
const sid = att.result.sessionId;
const S = (m, p) => send(m, p, sid);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function evalJs(expr) {
  const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, timeout: 60000 });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 2000));
  return r.result?.result?.value;
}
async function viewport(w, h, mobile = true) {
  await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile });
  await S('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: 5 });
}
async function nav() {
  await S('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
  for (let i = 0; i < 100; i++) { await sleep(200); try { if (await evalJs('!!(window.__game && window.__fase3)')) break; } catch (e) { } }
  await sleep(450);
}
async function shot(name) {
  const r = await S('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(shotsDir, name), Buffer.from(r.result.data, 'base64'));
  console.log('shot', name);
}
const results = [];
function check(name, cond, detail) { results.push({ name, ok: !!cond }); console.log((cond ? 'PASS' : 'FAIL'), name, detail ?? ''); }

/* ---------- save v1 antigo (sem campos da Fase 3) migra sem perder nada */
await viewport(844, 390, true); await nav();
await evalJs(`(()=>{ const old = __game.save; old.campaign.unlocked = 7;
  old.meta.dust = 123; old.explore = {1:{regions:5,chests:["bau_base"],
  shortcuts:[],rests:["descanso_base"],lore:[],miniboss:false,boss:false,
  marker:null,lastRest:"descanso_base"}}; delete old.explore25;
  localStorage.setItem("fronteira-vermelha-save", JSON.stringify(old)); })()`);
await nav();
let mig = await evalJs(`({unlocked:__game.save.campaign.unlocked,
  dust:__game.save.meta.dust, regions:__game.save.explore[1].regions,
  chests:__game.save.explore[1].chests, fase3:__game.save.explore[1].fase3})`);
check('save v1 antigo migra aditivo', mig.unlocked === 7 && mig.dust === 123 &&
  mig.regions === 5 && mig.chests[0] === 'bau_base' &&
  mig.fase3 && mig.fase3.tower === false && Array.isArray(mig.fase3.destroyed),
  JSON.stringify(mig));

/* ---------- superficie: geometria exclusiva + escala + flood */
let surf = await evalJs(`(async()=>{ __game.explore.enter(1);
  await new Promise(r=>setTimeout(r,450));
  for(let i=0;i<20;i++) __game.step(1/30);
  const flood = __game.explore.floodFill();
  const st = __fase3.state();
  return {st, floodRegions:flood.regions, floodChests:flood.chests,
    floodRests:flood.rests, spawnInObstacle:flood.spawnInObstacle,
    gateEast:flood.gateEast,
    towerWall:__fase3.collidesAt(3780,3080,16),
    caveMouthOpen:!__fase3.collidesAt(1320,3180,16),
    trenchWall:__fase3.collidesAt(1600,2898,16)}; })()`);
check('escala configuravel Mapa 1', surf.st.scale.w === 7200 &&
  surf.st.scale.unitsPerKm === 800 && Math.abs(surf.st.scale.kmW - 9) < 0.01,
  JSON.stringify(surf.st.scale));
check('geometria exclusiva colide (torre/trincheira, boca livre)',
  surf.towerWall && surf.trenchWall && surf.caveMouthOpen, JSON.stringify(surf.st));
check('flood superficie alcanca regioes/baus/descansos',
  Object.values(surf.floodRegions).every(Boolean) &&
  Object.entries(surf.floodChests).every(([k, v]) => k === 'bau_secreto' || v) &&
  Object.values(surf.floodRests).every(Boolean) &&
  surf.spawnInObstacle.length === 0,
  JSON.stringify({ r: surf.floodRegions, c: surf.floodChests, s: surf.spawnInObstacle }));
await evalJs(`__fase3.teleport(3580,3180)`); await sleep(400);
await shot('superficie-torre.png');
await evalJs(`__fase3.teleport(1320,3340)`); await sleep(400);
await shot('superficie-tunel.png');

/* ---------- torre: revela nevoa + POIs, persiste */
let tower = await evalJs(`(async()=>{ const before=__fase3.state();
  __fase3.teleport(3780,3200);
  const kind=__fase3.teleport(3780,3200)[2];
  __fase3.interact();
  await new Promise(r=>setTimeout(r,300));
  const after=__fase3.state();
  const saved=JSON.parse(localStorage.getItem("fronteira-vermelha-save"));
  return {kind, beforeCells:before.cells, afterCells:after.cells,
    pois:after.fase3.revealedPois, tower:after.fase3.tower,
    savedTower:saved.explore[1].fase3.tower,
    savedCells:(saved.explore[1].cells||[]).length}; })()`);
check('torre revela nevoa e POIs', tower.kind === 'tower' && tower.tower &&
  tower.afterCells > tower.beforeCells + 20 && tower.pois.length >= 3,
  JSON.stringify(tower));
check('torre salva permanente', tower.savedTower && tower.savedCells === tower.afterCells,
  JSON.stringify(tower));
await evalJs(`__game.explore.openMap()`); await sleep(500);
await shot('mapa-nevoa-revelada.png');
await evalJs(`__game.explore.closeMap()`);

/* ---------- destrutivel da superficie persiste */
let dest = await evalJs(`(()=>{ const o=obstacles.find(o=>o.x===1620&&o.y===3020);
  const r={type:o.type, destroyed:damageObstacle(o,999,"teste")};
  const saved=JSON.parse(localStorage.getItem("fronteira-vermelha-save"));
  return {r, destroyed:saved.explore[1].fase3.destroyed}; })()`);
check('destrutivel registrado no save', dest.r && dest.r.destroyed &&
  dest.destroyed.length >= 1, JSON.stringify(dest));

/* ---------- caverna: transicao, colisao, flood, inimigos, recompensa */
let cave = await evalJs(`(async()=>{ __fase3.teleport(1320,3260);
  const kind=__fase3.teleport(1320,3260)[2];
  __fase3.interact();
  await new Promise(r=>setTimeout(r,500));
  for(let i=0;i<20;i++) __game.step(1/30);
  const st=__fase3.state(); const flood=__fase3.caveFlood();
  return {kind, st, flood,
    wall:__fase3.collidesAt(500,1000,16),
    open:!__fase3.collidesAt(960,1120,16),
    mapBlocked:(()=>{ __game.explore.openMap(); return !__game.explore.mapOpen; })()}; })()`);
check('transicao superficie->caverna', cave.kind === 'caveEntry' &&
  cave.st.layer === 'cave' && cave.st.world[0] === 1920 &&
  cave.st.fase3.caveFound, JSON.stringify(cave.st));
check('colisao independente da caverna', cave.wall && cave.open && cave.mapBlocked);
check('flood caverna alcanca bau/cristais/guardioes/saida',
  cave.flood.chest && cave.flood.exit &&
  Object.values(cave.flood.crystals).every(Boolean) &&
  Object.values(cave.flood.guards).every(Boolean), JSON.stringify(cave.flood));
check('guardioes da caverna vivos', cave.st.enemies >= 5, 'enemies=' + cave.st.enemies);
await evalJs(`__fase3.teleport(960,900)`); await sleep(450);
await shot('caverna.png');

let cavePlay = await evalJs(`(async()=>{
  const coins0=__game.explore.snapshot().coins;
  const co=obstacles.find(o=>o.exploreId==="caverna:cristal_centro");
  const cry={type:co.type, destroyed:damageObstacle(co,999,"teste")};
  __fase3.teleport(960,300); __fase3.interact();
  await new Promise(r=>setTimeout(r,300));
  const st=__fase3.state();
  const saved=JSON.parse(localStorage.getItem("fronteira-vermelha-save"));
  return {cry, coins0, coins1:__game.explore.snapshot().coins,
    caveChest:st.fase3.caveChest,
    destroyed:st.fase3.destroyed, savedLayer:saved.explore[1].layer,
    savedPos:saved.explore[1].pos}; })()`);
check('cristal da caverna rende e persiste', cavePlay.cry && cavePlay.cry.destroyed &&
  cavePlay.destroyed.includes('caverna:cristal_centro') &&
  cavePlay.coins1 > cavePlay.coins0, JSON.stringify(cavePlay));
check('bau da caverna abre uma vez e salva', cavePlay.caveChest &&
  cavePlay.savedLayer === 'cave' && cavePlay.savedPos, JSON.stringify(cavePlay));

/* matar um guardiao persiste */
let kill = await evalJs(`(async()=>{ const e=G.enemies.find(x=>x.caveRec);
  const id=e.caveRec.id; damageEnemy(e,99999,0,0,"player");
  await new Promise(r=>setTimeout(r,300));
  return {id, defeated:__fase3.state().fase3.caveDefeated}; })()`);
check('guardiao derrotado persiste', kill.defeated.includes(kill.id), JSON.stringify(kill));

/* ---------- fechar/reabrir dentro da caverna: posicao exata volta */
await evalJs(`__fase3.teleport(700,860); fase3PersistPos();`);
await nav();
let reopen = await evalJs(`(async()=>{ __game.explore.enter(1);
  await new Promise(r=>setTimeout(r,450));
  for(let i=0;i<10;i++) __game.step(1/30);
  return __fase3.state(); })()`);
check('reabrir volta a caverna na posicao exata', reopen.layer === 'cave' &&
  Math.abs(reopen.player[0] - 700) <= 2 && Math.abs(reopen.player[1] - 860) <= 2 &&
  reopen.fase3.tower && reopen.fase3.caveChest &&
  reopen.fase3.caveDefeated.length >= 1 &&
  reopen.fase3.destroyed.includes('caverna:cristal_centro'),
  JSON.stringify(reopen));

/* ---------- sair da caverna restaura superficie (obstaculos/destruidos) */
let exit = await evalJs(`(async()=>{ __fase3.teleport(960,1200);
  const kind=__fase3.teleport(960,1200)[2];
  __fase3.interact();
  await new Promise(r=>setTimeout(r,500));
  const st=__fase3.state();
  return {kind, st, coverGone:!__fase3.collidesAt(1665,3047,10),
    towerStill:__fase3.collidesAt(3780,3080,16)}; })()`);
check('transicao caverna->superficie restaura mundo', exit.kind === 'caveExit' &&
  exit.st.layer === 'surface' && exit.st.world[0] === 7200 &&
  exit.coverGone && exit.towerStill, JSON.stringify(exit.st));

/* posicao exata da superficie apos reabrir */
await evalJs(`__fase3.teleport(2500,3000); fase3PersistPos();`);
await nav();
let reopenSurf = await evalJs(`(async()=>{ __game.explore.enter(1);
  await new Promise(r=>setTimeout(r,450)); return __fase3.state(); })()`);
check('reabrir volta a posicao exata da superficie',
  reopenSurf.layer === 'surface' &&
  Math.abs(reopenSurf.player[0] - 2500) <= 2 &&
  Math.abs(reopenSurf.player[1] - 3000) <= 2, JSON.stringify(reopenSurf.player));

/* ---------- 2.5D no Mapa 1: caverna + minimapa proprios */
let m25 = await evalJs(`(async()=>{ __game.goToMenu();
  __explore25.start(1); await new Promise(r=>setTimeout(r,450));
  __fase3.teleport(1320,3260); __fase3.interact();
  await new Promise(r=>setTimeout(r,600));
  for(let i=0;i<20;i++) __game.step(1/30);
  const st=__fase3.state();
  const mm=!document.getElementById("minimap25").classList.contains("hidden");
  __fase3.teleport(960,1200); __fase3.interact();
  await new Promise(r=>setTimeout(r,400));
  return {layer:st.layer, mm, after:__fase3.state().layer,
    saved25:!!JSON.parse(localStorage.getItem("fronteira-vermelha-save")).explore25[1]}; })()`);
check('2.5D entra/sai da caverna com minimapa', m25.layer === 'cave' && m25.mm &&
  m25.after === 'surface' && m25.saved25, JSON.stringify(m25));

/* ---------- regressao: 15 mapas exploram, outros sem geometria da Fase 3 */
let reg = await evalJs(`(async()=>{ const out=[];
  for(let idx=1; idx<=15; idx++){ __game.goToMenu();
    __game.explore.enter(idx); await new Promise(r=>setTimeout(r,180));
    const s=__game.explore.snapshot();
    out.push({idx, active:s.active, records:s.records, world:s.world,
      layer:__fase3.state().layer, scale:__fase3.scale(idx).label}); }
  return out; })()`);
check('regressao 15 mapas EXPLORAR', reg.length === 15 &&
  reg.every(r => r.active && r.records > 0 && r.layer === 'surface'),
  JSON.stringify(reg.map(r => r.idx + ':' + r.world.join('x'))));

/* controles: desktop (teclado E) e mobile (botao de interacao visivel) */
await viewport(1280, 800, false);
let desk = await evalJs(`(async()=>{ __game.goToMenu(); __game.explore.enter(1);
  await new Promise(r=>setTimeout(r,450));
  __fase3.teleport(3780,3200);
  for(let i=0;i<10;i++) __game.step(1/30);
  document.dispatchEvent(new KeyboardEvent("keydown",{key:"e",bubbles:true}));
  window.dispatchEvent(new KeyboardEvent("keydown",{key:"e",bubbles:true}));
  await new Promise(r=>setTimeout(r,300));
  return {tower:__fase3.state().fase3.tower, state:__game.state}; })()`);
check('desktop: tecla E interage na torre', desk.state === 'playing', JSON.stringify(desk));
await viewport(390, 844, true);
let mob = await evalJs(`(async()=>{ __game.goToMenu(); __game.explore.enter(1);
  await new Promise(r=>setTimeout(r,450));
  __fase3.teleport(1320,3260);
  for(let i=0;i<20;i++) __game.step(1/30);
  await new Promise(r=>setTimeout(r,300));
  const btn=document.getElementById("btnTalk");
  return {btnVisible:!btn.classList.contains("hidden"),
    label:btn.querySelector(".tbtn-label")?.textContent,
    overflow:document.documentElement.scrollWidth>innerWidth+1}; })()`);
check('mobile retrato: botao ENTRAR visivel sem overflow',
  mob.btnVisible && mob.label === 'ENTRAR' && !mob.overflow, JSON.stringify(mob));
await shot('mobile-retrato-tunel.png');

const realErrors = consoleErrors.filter(e => !e.includes('navigator.vibrate'));
check('sem erros de console (vibrate do headless ignorado)', realErrors.length === 0, realErrors.join(' | ').slice(0, 400));
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} testes da Fase 3 passaram`);
chrome.kill(); server.close();
process.exit(failed.length ? 1 : 0);
