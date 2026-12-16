// Regressao headless da refatoracao (simulacao declarada: bot/hooks de debug,
// nao substitui jogar no aparelho). Uso: node tools/refatoracao-regressao.mjs [pasta]
// Requer Chrome/Chromium headless (variavel CHROME aponta o binario).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.argv[2] || process.cwd();
const chromeBin = process.env.CHROME || (fs.existsSync(process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell') ? process.env.HOME+'/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell' : 'chromium');
const mime = {'.html':'text/html','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.css':'text/css'};
const server = http.createServer((req,res)=>{
  const p = path.join(root, decodeURIComponent(new URL(req.url,'http://x').pathname === '/' ? '/index.html' : new URL(req.url,'http://x').pathname));
  fs.readFile(p,(e,d)=>{ if(e){res.writeHead(404);res.end('nf');} else {res.writeHead(200,{'content-type':mime[path.extname(p)]||'application/octet-stream'});res.end(d);} });
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port = server.address().port;
const profile = fs.mkdtempSync('/tmp/fv-profile-');
const chrome = spawn(chromeBin,['--headless=new','--disable-gpu','--no-sandbox','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:['ignore','pipe','pipe']});
let wsUrl = await new Promise((resolve,reject)=>{
  let buf=''; const to=setTimeout(()=>reject(new Error('chrome timeout '+buf)),20000);
  chrome.stderr.on('data',d=>{buf+=d; const m=buf.match(/DevTools listening on (ws:\/\/\S+)/); if(m){clearTimeout(to);resolve(m[1]);}});
});
const ws = new WebSocket(wsUrl);
await new Promise((r,j)=>{ws.onopen=r; ws.onerror=j;});
let id=0; const pending=new Map(); const events=[];
ws.onmessage = ev=>{ const m=JSON.parse(ev.data); if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);} else events.push(m); };
function send(method,params={},sessionId){ return new Promise(res=>{ const i=++id; pending.set(i,res); ws.send(JSON.stringify({id:i,method,params,sessionId})); }); }
const target = await send('Target.createTarget',{url:'about:blank'});
const targetId = target.result.targetId;
const att = await send('Target.attachToTarget',{targetId,flatten:true});
const sid = att.result.sessionId;
const S=(m,p)=>send(m,p,sid);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function evalJs(expr){
  const r=await S('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true,timeout:60000});
  if(r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,2000));
  return r.result?.result?.value;
}
async function viewport(w,h,mobile=true){
  await S('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:2,mobile});
  await S('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:5});
}
async function nav(){
  await S('Page.navigate',{url:`http://127.0.0.1:${port}/index.html`});
  for(let i=0;i<100;i++){ await sleep(200); try{ if(await evalJs('!!(window.__game && document.getElementById("startScreen"))')) break; }catch(e){} }
  await sleep(800);
}
const results=[];
function check(name,cond,detail){ results.push({name,ok:!!cond,detail}); console.log((cond?'PASS':'FAIL'),name,detail??''); }

await viewport(844,390,true); await nav();
let boot = await evalJs(`({title:document.title,state:__game.state,menu:!document.getElementById('startScreen').classList.contains('hidden'),save:__game.save.version,keys:Object.keys(localStorage)})`);
check('boot menu paisagem',boot.menu&&boot.state==='menu',JSON.stringify(boot));
// jornada + campanha + mapas
let journey = await evalJs(`(async()=>{ document.getElementById('newJourneyBtn').click(); await new Promise(r=>setTimeout(r,300));
 const j=!document.getElementById('journeyScreen').classList.contains('hidden');
 document.getElementById('campaignBtn').click(); await new Promise(r=>setTimeout(r,400));
 const cards=document.querySelectorAll('#campaignGrid .camp-card, .campaign-grid > *').length;
 const campText=document.getElementById('campaignScreen').innerText.slice(0,120);
 return {j,cards,campText,overflow:document.documentElement.scrollWidth>innerWidth+1}; })()`);
check('jornada+campanha 15 mapas',journey.j&&journey.cards>=15,JSON.stringify(journey));
// settings + sprite toggle (3 estados) + save
let settings = await evalJs(`(async()=>{ __game.goToMenu(); __game.openSettings(); await new Promise(r=>setTimeout(r,300));
 const btn=document.getElementById('setSpritesBtn'); const seq=[btn.textContent];
 for(let i=0;i<3;i++){btn.click(); await new Promise(r=>setTimeout(r,120)); seq.push(btn.textContent);}
 return {seq,stored:JSON.parse(localStorage.getItem('fronteira-vermelha-save')).settings.spriteStyle}; })()`);
check('configuracoes toggle sprites',settings.seq.length===4,JSON.stringify(settings));
// build + run classica combate
let run = await evalJs(`(async()=>{ __game.goToMenu(); __game.openBuild('normal'); await new Promise(r=>setTimeout(r,300));
 const buildVisible=!document.getElementById('buildScreen').classList.contains('hidden');
 __game.startRun('normal',12345); await new Promise(r=>setTimeout(r,300));
 const snap0=__game.snapshot();
 __game.gotoWave(1); await new Promise(r=>setTimeout(r,600));
 __game.setBotInput(1,0); for(let i=0;i<30;i++) __game.step(1/30); __game.setBotInput(null);
 __game.botAttack(); for(let i=0;i<10;i++) __game.step(1/30);
 const snap=__game.snapshot();
 return {buildVisible,mode:snap0.run&&snap0.run.mode,seed:snap0.run&&snap0.run.seed,state:snap.state,enemies:snap.enemies.length+ snap.queue,hp:snap.player.hp}; })()`);
check('build+run+combate',run.buildVisible&&run.state==='playing'&&run.enemies>0,JSON.stringify(run));
// chefe
let boss = await evalJs(`(async()=>{ __game.gotoWave(6); await new Promise(r=>setTimeout(r,1200)); for(let i=0;i<60;i++) __game.step(1/30); const s=__game.snapshot(); return {boss:s.boss,state:s.state}; })()`);
check('chefe',!!boss.boss,JSON.stringify(boss));
// campanha mapa 1
let camp = await evalJs(`(async()=>{ const m=__game.startCampaignMap(1,777); await new Promise(r=>setTimeout(r,500)); let s=__game.snapshot(); const first=s.run&&s.run.available[0]; if(first) __game.chooseNode(first); await new Promise(r=>setTimeout(r,600)); s=__game.snapshot(); return {m,mode:s.run&&s.run.mode,node:s.node,state:s.state}; })()`);
check('campanha mapa1 jogavel',camp.m===1&&camp.state==='playing',JSON.stringify(camp));
// exploracao + mapa + chunks
let explore = await evalJs(`(async()=>{ __game.explore.enter(1); await new Promise(r=>setTimeout(r,900));
 for(let i=0;i<60;i++) __game.step(1/30);
 const s=__game.explore.snapshot(); const opened=__game.explore.openMap(); await new Promise(r=>setTimeout(r,200)); __game.explore.closeMap();
 return {active:s.active,mapIdx:s.mapIdx,records:s.records,chunks:s.chunks,opened,state:s.state}; })()`);
check('exploracao+chunks+mapa',explore.active&&explore.records>0&&explore.opened,JSON.stringify(explore));
// 2.5D
let e25 = await evalJs(`(async()=>{ __game.goToMenu(); __explore25.start(1); await new Promise(r=>setTimeout(r,900));
 for(let i=0;i<30;i++) __game.step(1/30); const s=__explore25.state(); return s; })()`);
check('explorar 2.5D',e25.active&&e25.zones>0,JSON.stringify(e25));
// colheita arena
let colh = await evalJs(`(async()=>{ __game.goToMenu(); document.getElementById('newJourneyBtn').click(); await new Promise(r=>setTimeout(r,200));
 document.getElementById('colheitaBtn').click(); await new Promise(r=>setTimeout(r,400));
 const buildTxt=document.getElementById('buildModeNote').textContent.slice(0,60);
 __game.confirmBuild(); await new Promise(r=>setTimeout(r,600));
 let s=__colheita.state(); if(__colheita.skipIntro) s=__colheita.skipIntro();
 for(let i=0;i<90;i++) __game.step(1/30);
 s=__colheita.state();
 return {buildTxt,phase:s.phase,rivals:(s.rivals||[]).length,arenaMode:s.arenaMode,state:__game.state}; })()`);
check('colheita arena',colh.state==='playing'&&(colh.phase==='play'||colh.rivals>0),JSON.stringify(colh));
// save export/import + corrompido nao apaga valido (import invalido)
let save = await evalJs(`(async()=>{ const code=__game.exportSave(); const before=__game.save.meta.dust;
 const bad=__game.importSave('FV1.lixo!!!'); const afterBad=__game.save.meta.dust;
 const good=__game.importSave(code);
 return {prefix:code.slice(0,4),len:code.length,badOk:bad.ok,before,afterBad,goodOk:good.ok,backup:!!localStorage.getItem('fronteira-vermelha-save-backup')}; })()`);
check('save export/import',save.prefix==='FV1.'&&!save.badOk&&save.goodOk&&save.before===save.afterBad,JSON.stringify(save));
// estresse/perf: 40 inimigos, mede workMs medio via PERF apos frames reais
let perf = await evalJs(`(async()=>{ __game.goToMenu(); __game.startRun('normal',999); __game.gotoWave(1);
 const n=__game.stress(40); __game.resetPerf(); await new Promise(r=>setTimeout(r,3000));
 const p=__game.perf; return {n,fps:Math.round(p.fps*10)/10,workMs:Math.round(p.workMs*100)/100,workMax:Math.round(p.workMax*100)/100,frames:p.frames,long:p.longFrames}; })()`);
check('estresse 40 inimigos (headless)',perf.n>=40&&perf.frames>30,JSON.stringify(perf));
// retrato
await viewport(390,844,true); await nav();
let portrait = await evalJs(`({menu:!document.getElementById('startScreen').classList.contains('hidden'),overflow:document.documentElement.scrollWidth>innerWidth+1,rotate:__colheita.rotateVisible()})`);
check('retrato menu sem overflow',portrait.menu&&!portrait.overflow,JSON.stringify(portrait));
// save corrompido: grava lixo e recarrega -> jogo abre, copia guardada
await evalJs(`__game.grantDust(37); __game.grantDust(1); localStorage.setItem('fronteira-vermelha-save','{lixo'); true`);
await nav();
let corrupt = await evalJs(`({state:__game.state,corrompido:!!localStorage.getItem('fronteira-vermelha-save-corrompido'),backup:!!localStorage.getItem('fronteira-vermelha-save-backup'),dust:__game.save.meta.dust})`);
check('save corrompido recupera backup',corrupt.state==='menu'&&corrupt.corrompido&&corrupt.backup&&corrupt.dust>=37,JSON.stringify(corrupt));

const consoleErrors = events.filter(e=>!(e.params?.entry?.url||'').includes('fonts.g')).filter(e=>e.method==='Runtime.exceptionThrown'||(e.method==='Log.entryAdded'&&e.params?.entry?.level==='error'&&e.params?.entry?.source!=='intervention')||(e.method==='Runtime.consoleAPICalled'&&e.params?.type==='error'))
  .map(e=>JSON.stringify(e.params).slice(0,300));
check('zero erros de console',consoleErrors.length===0,consoleErrors.join(' | '));
const failed=results.filter(r=>!r.ok);
console.log(JSON.stringify({total:results.length,passed:results.length-failed.length,failed:failed.map(f=>f.name),perf},null,1));
ws.close(); chrome.kill(); server.close();
process.exit(failed.length?1:0);
