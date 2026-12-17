// Testes headless da Expansao Mundial aplicada aos 15 mapas: territorio
// maior, geometria exclusiva, subterraneo, torre, portais entre vizinhos,
// persistencia, escala, save v1 antigo, regressao 15 mapas, mobile/desktop.
// Uso: node tools/expansao-mundial-test.mjs [pasta]   (CHROME aponta o binario)
// Simulacao declarada (hooks de debug); nao substitui jogar no aparelho.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.argv[2] || process.cwd();
const shotsDir = path.join(root, 'docs', 'expansao-mundial');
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

/* ---------- save v1 antigo migra sem perder nada ---------- */
await viewport(844, 390, true); await nav();
await evalJs(`(()=>{ const old = __game.save; old.campaign.unlocked = 3;
  old.meta.dust = 123; old.explore = {1:{regions:5,chests:["bau_base"],
  shortcuts:[],rests:["descanso_base"],lore:[],miniboss:false,boss:false,
  marker:{x:7000,y:5000},lastRest:"descanso_base"}}; delete old.explore25;
  localStorage.setItem("fronteira-vermelha-save", JSON.stringify(old)); })()`);
await nav();
let mig = await evalJs(`({unlocked:__game.save.campaign.unlocked,
  dust:__game.save.meta.dust, regions:__game.save.explore[1].regions,
  chests:__game.save.explore[1].chests, marker:__game.save.explore[1].marker,
  fase3:__game.save.explore[1].fase3})`);
check('save v1 antigo migra aditivo', mig.unlocked === 3 && mig.dust === 123 &&
  mig.regions === 5 && mig.chests[0] === 'bau_base' &&
  mig.marker.x === 7000 && mig.fase3 && mig.fase3.tower === false,
  JSON.stringify(mig));

/* ---------- 15 mapas: dimensões reais, regiões, flood completo ---------- */
let maps = await evalJs(`(async()=>{ const out=[];
  for(let idx=1; idx<=15; idx++){ __game.goToMenu();
    __game.explore.enter(idx); await new Promise(r=>setTimeout(r,160));
    for(let i=0;i<8;i++) __game.step(1/30);
    const st=__fase3.state(); const flood=__game.explore.floodFill();
    const badChests=Object.entries(flood.chests).filter(([k,v])=>k!=='bau_secreto'&&!v).map(([k])=>k);
    const badRegions=Object.entries(flood.regions).filter(([k,v])=>!v).map(([k])=>k);
    const badRests=Object.entries(flood.rests).filter(([k,v])=>!v).map(([k])=>k);
    const badLore=Object.entries(flood.lore).filter(([k,v])=>k!=='lore_secreto'&&!v).map(([k])=>k);
    const def=EXPLORE.def, lay=def.frontier, W=def.w, H=def.h;
    const norm=p=>p?[+(p.x/W).toFixed(3),+(p.y/H).toFixed(3)]:[-1,-1];
    const sig=[lay.tower,lay.caveEntry,lay.portalNext,lay.portalPrev,
      lay.passageE,lay.passageS].map(norm)
      .concat(lay.chests.map(norm),lay.rests.map(norm),lay.lore.map(norm),
        lay.records.map(norm)).flat();
    const modes=lay.records.map(r=>r.mode[0]).join('');
    const geoRects=obstacles.filter(o=>!o.dead&&(o.x>=def.coreW-60||o.y>=def.coreH-60))
      .map(o=>[o.type,Math.round(o.x/W*400),Math.round(o.y/H*400),
        Math.round(o.w/20),Math.round(o.h/20)].join(':')).sort().join('|');
    let geoHash=0; for(let i=0;i<geoRects.length;i++)
      geoHash=(geoHash*31+geoRects.charCodeAt(i))>>>0;
    out.push({idx, world:st.exploreWorld, core:st.core, regions:st.regions,
      records:st.records, obstacles:st.obstacles, scale:st.scale.label,
      badChests, badRegions, badRests, badLore,
      spawnInObstacle:flood.spawnInObstacle,
      reachable:flood.reachableCells, total:flood.totalCells,
      tower:st.tower, cave:st.caveEntry, caveName:st.caveName,
      portalNext:!!st.portalNext, portalPrev:!!st.portalPrev,
      sig, modes, geoHash, geoPieces:geoRects.split('|').length,
      geoKinds:EXPLORE_FRONTIER_LAYOUTS[idx].geo.map(g=>g[0]).sort().join(','),
      roads:lay.roads.length}); }
  return out; })()`);
check('15 mapas com território maior (núcleo +2400 leste +1800 sul)',
  maps.every(m => m.world[0] === m.core[0] + 2400 && m.world[1] === m.core[1] + 1800 &&
    (m.world.join('x') === '7200x5400' || m.world.join('x') === '6000x6600')),
  JSON.stringify(maps.map(m => m.idx + ':' + m.world.join('x'))));
check('15 mapas com 8-9 regiões, 69 registros e geometria própria',
  maps.every(m => m.regions >= 8 && m.records === 71 && m.obstacles > 180),
  JSON.stringify(maps.map(m => m.idx + ':r' + m.regions + '/rec' + m.records + '/obs' + m.obstacles)));
check('flood alcança regiões/baús/descansos/lore nos 15 mapas',
  maps.every(m => !m.badChests.length && !m.badRegions.length &&
    !m.badRests.length && !m.badLore.length && !m.spawnInObstacle.length),
  JSON.stringify(maps.filter(m => m.badChests.length || m.badRegions.length ||
    m.badRests.length || m.badLore.length || m.spawnInObstacle.length)));
check('torre, subterrâneo e portais presentes nos 15 mapas',
  maps.every(m => m.tower && m.cave && m.caveName &&
    m.portalNext === (m.idx < 15) && m.portalPrev === (m.idx > 1)),
  JSON.stringify(maps.map(m => m.idx + ':' + m.caveName)));

/* layouts autorais distintos: assinatura de POIs/patrulhas/passagens
   normalizada, geometria da fronteira e composicao de modos */
let minDist = 9, minPair = '';
for (let i = 0; i < maps.length; i++) for (let j = i + 1; j < maps.length; j++) {
  let d = 0;
  for (let k = 0; k < maps[i].sig.length; k++)
    d += Math.abs(maps[i].sig[k] - maps[j].sig[k]);
  d /= maps[i].sig.length;
  if (d < minDist) { minDist = d; minPair = maps[i].idx + 'x' + maps[j].idx; }
}
check('15 layouts distintos (POIs/patrulhas/passagens autorais por mapa)',
  minDist > 0.04, 'menor distancia media ' + minDist.toFixed(3) +
  ' entre mapas ' + minPair + '; torres ' +
  JSON.stringify(maps.map(m => m.idx + ':' + m.tower.x + ',' + m.tower.y)));
check('geometria da fronteira distinta nos 15 mapas (sem molde repetido)',
  new Set(maps.map(m => m.geoHash)).size === 15 &&
  maps.every(m => m.geoPieces >= 60 && m.roads >= 6),
  JSON.stringify(maps.map(m => m.idx + ':pecas' + m.geoPieces +
    '/estradas' + m.roads + '/' + m.geoKinds)));
check('composicao de patrulhas varia por mapa',
  new Set(maps.map(m => m.modes)).size >= 12,
  JSON.stringify(maps.map(m => m.idx + ':' + m.modes)));

/* ---------- torre + caverna num mapa que não é o 1 (Mapa 7) ---------- */
let m7 = await evalJs(`(async()=>{ __game.goToMenu(); __game.explore.enter(7);
  await new Promise(r=>setTimeout(r,350));
  const st0=__fase3.state();
  const kindT=__fase3.teleport(st0.tower.x, st0.tower.y+90)[2];
  __fase3.interact(); await new Promise(r=>setTimeout(r,250));
  const st1=__fase3.state();
  const kindC=__fase3.teleport(st0.caveEntry.x, st0.caveEntry.y+80)[2];
  __fase3.interact(); await new Promise(r=>setTimeout(r,400));
  for(let i=0;i<15;i++) __game.step(1/30);
  const st2=__fase3.state(); const flood=__fase3.caveFlood();
  return {kindT, kindC, cells0:st0.cells, cells1:st1.cells,
    pois:st1.fase3.revealedPois.length, tower:st1.fase3.tower,
    layer:st2.layer, world:st2.world, enemies:st2.enemies, flood,
    caveName:st0.caveName}; })()`);
check('Mapa 7: torre revela névoa+POIs', m7.kindT === 'tower' && m7.tower &&
  m7.cells1 > m7.cells0 + 20 && m7.pois >= 2, JSON.stringify(m7));
check('Mapa 7: subterrâneo próprio com guardiões e flood completo',
  m7.kindC === 'caveEntry' && m7.layer === 'cave' && m7.enemies >= 5 &&
  m7.flood.chest && m7.flood.exit &&
  Object.values(m7.flood.crystals).every(Boolean) &&
  Object.values(m7.flood.guards).every(Boolean), JSON.stringify(m7));
await evalJs(`__fase3.teleport(960,900)`); await sleep(450);
await shot('mapa7-subterraneo.png');
let m7exit = await evalJs(`(async()=>{ __fase3.teleport(960,1200);
  __fase3.interact(); await new Promise(r=>setTimeout(r,400));
  return __fase3.state(); })()`);
check('Mapa 7: sair restaura superfície expandida',
  m7exit.layer === 'surface' && m7exit.exploreWorld[0] === 6000 && m7exit.exploreWorld[1] === 6600,
  JSON.stringify(m7exit.exploreWorld));

/* cavernas de todos os mapas: flood (plantas/espelhos variados) */
let caves = await evalJs(`(async()=>{ const out=[];
  for(let idx=1; idx<=15; idx++){ __game.goToMenu();
    __game.explore.enter(idx); await new Promise(r=>setTimeout(r,140));
    __fase3.enterCave(); await new Promise(r=>setTimeout(r,160));
    const f=__fase3.caveFlood(); const st=__fase3.state();
    const cave=fase3CaveDef();
    const badSpawn=cave.guards.concat([cave.chest])
      .filter(p=>__fase3.collidesAt(p.x,p.y,16)).map(p=>p.id);
    out.push({idx, ok:f.chest&&f.exit&&
      Object.values(f.crystals).every(Boolean)&&
      Object.values(f.guards).every(Boolean), enemies:st.enemies, badSpawn});
    __fase3.exitCave(); await new Promise(r=>setTimeout(r,80)); }
  return out; })()`);
check('subterrâneo alcançável nos 15 mapas, spawn livre de parede',
  caves.every(c => c.ok && c.enemies >= 5 && !c.badSpawn.length),
  JSON.stringify(caves));

/* ---------- portais: fechado sem desbloqueio, aberto caminhando ---------- */
let portal = await evalJs(`(async()=>{ __game.goToMenu();
  SAVE.campaign.unlocked = 2;
  __game.explore.enter(2); await new Promise(r=>setTimeout(r,350));
  const st=__fase3.state();
  const kind=__fase3.teleport(st.portalNext.x-80, st.portalNext.y)[2];
  __fase3.interact(); await new Promise(r=>setTimeout(r,300));
  const lockedMap=__fase3.state().mapIdx;
  SAVE.campaign.unlocked = 15;
  __fase3.teleport(st.portalNext.x-80, st.portalNext.y);
  __fase3.interact(); await new Promise(r=>setTimeout(r,500));
  for(let i=0;i<10;i++) __game.step(1/30);
  const arrived=__fase3.state();
  const backKind=__fase3.teleport(arrived.portalPrev.x+80, arrived.portalPrev.y)[2];
  __fase3.interact(); await new Promise(r=>setTimeout(r,500));
  const back=__fase3.state();
  return {kind, lockedMap, arrivedMap:arrived.mapIdx,
    arrivedPlayer:arrived.player, arrivedRegion:arrived.region,
    backKind, backMap:back.mapIdx}; })()`);
check('portal fechado para mapa não desbloqueado',
  portal.kind === 'mapNext' && portal.lockedMap === 2, JSON.stringify(portal));
check('portal atravessa a pé para o vizinho e volta',
  portal.arrivedMap === 3 && portal.backKind === 'mapPrev' &&
  portal.backMap === 2, JSON.stringify(portal));

/* capturas representativas: fronteira leste + portal + mapa grande */
await evalJs(`(async()=>{ __game.goToMenu(); __game.explore.enter(2);
  await new Promise(r=>setTimeout(r,400));
  const st=__fase3.state();
  __fase3.teleport(st.tower.x-260, st.tower.y+180); })()`);
await sleep(500); await shot('mapa2-fronteira-torre.png');
await evalJs(`(async()=>{ const st=__fase3.state();
  __fase3.teleport(st.portalNext.x-320, st.portalNext.y+120); })()`);
await sleep(500); await shot('mapa2-portal-passagem.png');
await evalJs(`__game.explore.openMap()`); await sleep(500);
await shot('mapa-grande-expandido.png');
await evalJs(`__game.explore.closeMap()`);

/* ---------- persistência: posição na fronteira + destrutível, reabrir ---------- */
let persist = await evalJs(`(async()=>{ __game.goToMenu();
  __game.explore.enter(5); await new Promise(r=>setTimeout(r,350));
  const st=__fase3.state();
  __fase3.teleport(st.tower.x-300, st.tower.y+300);
  const o=obstacles.find(o=>o.destructible && !o.dead && o.exploreId &&
    Math.hypot(o.x-G.player.x,o.y-G.player.y)<900);
  const destroyedId=o ? o.exploreId : null;
  if(o) damageObstacle(o,999,"teste");
  fase3PersistPos();
  return {player:__fase3.state().player, destroyedId,
    region:__fase3.state().region}; })()`);
await nav();
let reopen = await evalJs(`(async()=>{ __game.explore.enter(5);
  await new Promise(r=>setTimeout(r,450));
  const st=__fase3.state();
  const gone=obstacles.some(o=>o.exploreId===${JSON.stringify('__ID__')} && o.dead);
  return {player:st.player, region:st.region, gone,
    destroyed:st.fase3.destroyed}; })()`.replace('__ID__', persist.destroyedId || ''));
check('reabrir volta à posição exata na fronteira, destrutível persiste',
  Math.abs(reopen.player[0] - persist.player[0]) <= 2 &&
  Math.abs(reopen.player[1] - persist.player[1]) <= 2 && reopen.gone,
  JSON.stringify({ persist, reopen }));

/* ---------- 2.5D num mapa expandido: minimapa + caverna + portal ---------- */
let m25 = await evalJs(`(async()=>{ __game.goToMenu();
  __explore25.start(4); await new Promise(r=>setTimeout(r,450));
  const st0=__fase3.state();
  __fase3.teleport(st0.caveEntry.x, st0.caveEntry.y+80);
  __fase3.interact(); await new Promise(r=>setTimeout(r,500));
  for(let i=0;i<15;i++) __game.step(1/30);
  const inCave=__fase3.state().layer;
  const mm=!document.getElementById("minimap25").classList.contains("hidden");
  __fase3.teleport(960,1200); __fase3.interact();
  await new Promise(r=>setTimeout(r,400));
  const st1=__fase3.state();
  __fase3.teleport(st1.portalNext.x-80, st1.portalNext.y);
  __fase3.interact(); await new Promise(r=>setTimeout(r,600));
  const after=__fase3.state();
  return {world:st0.exploreWorld, inCave, mm, outLayer:st1.layer,
    mapAfterPortal:after.mapIdx,
    saved25:!!JSON.parse(localStorage.getItem("fronteira-vermelha-save")).explore25[4]}; })()`);
check('2.5D expandido: caverna, minimapa e portal entre mapas',
  m25.inCave === 'cave' && m25.mm && m25.outLayer === 'surface' &&
  m25.mapAfterPortal === 5 && m25.saved25, JSON.stringify(m25));

/* ---------- controles desktop + mobile ---------- */
await viewport(1280, 800, false);
let desk = await evalJs(`(async()=>{ __game.goToMenu(); __game.explore.enter(6);
  await new Promise(r=>setTimeout(r,450));
  const st=__fase3.state();
  __fase3.teleport(st.tower.x, st.tower.y+90);
  for(let i=0;i<10;i++) __game.step(1/30);
  document.dispatchEvent(new KeyboardEvent("keydown",{key:"e",bubbles:true}));
  window.dispatchEvent(new KeyboardEvent("keydown",{key:"e",bubbles:true}));
  await new Promise(r=>setTimeout(r,300));
  return {tower:__fase3.state().fase3.tower, state:__game.state}; })()`);
check('desktop: tecla E ativa torre do Mapa 6', desk.tower && desk.state === 'playing',
  JSON.stringify(desk));
await viewport(390, 844, true);
let mob = await evalJs(`(async()=>{ __game.goToMenu(); __game.explore.enter(6);
  await new Promise(r=>setTimeout(r,450));
  const st=__fase3.state();
  __fase3.teleport(st.caveEntry.x, st.caveEntry.y+80);
  for(let i=0;i<20;i++) __game.step(1/30);
  await new Promise(r=>setTimeout(r,300));
  const btn=document.getElementById("btnTalk");
  return {btnVisible:!btn.classList.contains("hidden"),
    label:btn.querySelector(".tbtn-label")?.textContent,
    overflow:document.documentElement.scrollWidth>innerWidth+1,
    caveName:st.caveName}; })()`);
check('mobile retrato: botão ENTRAR no subterrâneo sem overflow',
  mob.btnVisible && mob.label === 'ENTRAR' && !mob.overflow, JSON.stringify(mob));
await shot('mobile-retrato-subterraneo.png');

const realErrors = consoleErrors.filter(e => !e.includes('navigator.vibrate'));
check('sem erros de console (vibrate do headless ignorado)', realErrors.length === 0, realErrors.join(' | ').slice(0, 400));
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} testes da Expansão Mundial passaram`);
chrome.kill(); server.close();
process.exit(failed.length ? 1 : 0);
