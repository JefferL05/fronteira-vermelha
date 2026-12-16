// Teste headless: loja do Firmino + relíquia + escolha, paisagem/retrato.
// Uso: node tools/loja-sobreposicao-test.mjs [pasta-do-repo] [pasta-capturas]
// Mede sobreposição por retângulos (filhos dentro do card e entre si,
// cards x cabeçalho/rodapé, moedas/botões visíveis, ícone no eixo do
// nome), rola a grade até o fim e confere comprar/sair. Chrome headless
// via CHROME ou o chromium do Playwright, como a regressão.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = process.argv[2] || process.cwd();
const shotsDir = process.argv[3] || '/tmp/fv-shots';
fs.mkdirSync(shotsDir, { recursive: true });
const chromeBin = process.env.CHROME || (fs.existsSync(process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell')
  ? process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell' : 'chromium');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.css': 'text/css', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname === '/' ? '/index.html' : new URL(req.url, 'http://x').pathname));
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end('nf'); } else { res.writeHead(200, { 'content-type': mime[path.extname(p)] || 'application/octet-stream' }); res.end(d); } });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const profile = fs.mkdtempSync('/tmp/fv-profile-');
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
  else if (m.method === 'Runtime.exceptionThrown') consoleErrors.push('exception: ' + JSON.stringify(m.params.exceptionDetails?.exception?.description || m.params).slice(0, 300));
  else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') consoleErrors.push('log: ' + m.params.entry.text.slice(0, 300));
  else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push('console: ' + m.params.args.map(a => a.value || a.description || '').join(' ').slice(0, 300));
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
async function viewport(w, h) {
  await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
}
async function nav() {
  await S('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
  for (let i = 0; i < 100; i++) { await sleep(200); try { if (await evalJs('!!(window.__game && document.getElementById("startScreen"))')) break; } catch (e) {} }
  await sleep(400);
}
async function shot(name) {
  const r = await S('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(shotsDir, name + '.png'), Buffer.from(r.result.data, 'base64'));
  console.log('shot', name);
}
const results = [];
function check(name, cond, detail) { results.push({ name, ok: !!cond }); console.log((cond ? 'PASS' : 'FAIL'), name, detail ?? ''); }

// Medição de sobreposição rodando na página: devolve problemas encontrados.
const MEASURE = `(function(screenId){
  var scr=document.getElementById(screenId);
  var panel=scr.querySelector('.panel');
  var grid=panel.querySelector('.relic-grid,.choice-grid');
  function R(el){var r=el.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom};}
  function inter(a,b){var x=Math.max(0,Math.min(a.r,b.r)-Math.max(a.x,b.x));var y=Math.max(0,Math.min(a.b,b.b)-Math.max(a.y,b.y));return x*y;}
  function clip(a,c){var x=Math.max(a.x,c.x),y=Math.max(a.y,c.y),r=Math.min(a.r,c.r),b=Math.min(a.b,c.b);
    return r>x&&b>y?{x:x,y:y,r:r,b:b,w:r-x,h:b-y}:null;}
  var problems=[];
  var pr=R(panel), gr=grid?R(grid):null;
  var cards=grid?Array.from(grid.querySelectorAll(':scope > *')):[];
  var cardRects=cards.map(R);
  // filhos dentro do card (nome, desc, tags, set, preço, ícone, banir)
  cards.forEach(function(c,ci){
    var cr=R(c);
    c.querySelectorAll('h3,p,.relic-meta,.set-line,.price-tag,.ui-ico,.risk,.ban-btn,.ico').forEach(function(el){
      if(el.closest('.relic-meta')&&!el.classList.contains('relic-meta'))return;
      var er=R(el);
      if(er.x<cr.x-1.5||er.r>cr.r+1.5||er.y<cr.y-1.5||er.b>cr.b+1.5)
        problems.push('card'+ci+' filho '+el.className+' fora do card: '+JSON.stringify({el:[er.x,er.y,er.r,er.b].map(Math.round),card:[cr.x,cr.y,cr.r,cr.b].map(Math.round)}));
    });
    // filhos do card não se sobrepõem entre si
    var kids=Array.from(c.querySelectorAll(':scope > .ui-ico, :scope > h3, :scope > p, :scope > .relic-meta, :scope > .set-line, :scope > .price-tag, :scope > .ico, :scope > .risk, :scope .relic-card > .ui-ico, :scope .relic-card > h3, :scope .relic-card > p, :scope .relic-card > .relic-meta, :scope .relic-card > .set-line'));
    for(var x=0;x<kids.length;x++)for(var y=x+1;y<kids.length;y++){
      var a2=R(kids[x]),b2=R(kids[y]);
      if(inter(a2,b2)>4)problems.push('card'+ci+' filhos sobrepostos '+kids[x].className+' x '+kids[y].className+' area='+Math.round(inter(a2,b2)));
    }
    // ícone centrado com o nome: mesmo centro X (ícone em cima) ou mesmo centro Y (ícone ao lado)
    var ico=c.querySelector(':scope > .ui-ico, :scope .relic-card > .ui-ico, :scope > .ico, :scope .choice-card > .ico');
    var h3=c.querySelector('h3');
    if(ico&&h3){var ir=R(ico),hr=R(h3);
      var dx=Math.abs((ir.x+ir.w/2)-(cr.x+cr.w/2)), dy=Math.abs((ir.y+ir.h/2)-(hr.y+hr.h/2));
      if(dx>3&&dy>3)problems.push('card'+ci+' icone fora do eixo do nome dx='+Math.round(dx)+' dy='+Math.round(dy));
    }
  });
  // cards não se sobrepõem
  for(var i=0;i<cardRects.length;i++)for(var j=i+1;j<cardRects.length;j++)
    if(inter(cardRects[i],cardRects[j])>4)problems.push('cards '+i+' e '+j+' sobrepostos area='+Math.round(inter(cardRects[i],cardRects[j])));
  // parte visível dos cards (recortada pela grade) não invade cabeçalho/ações/moedas
  var fixed=[];
  panel.querySelectorAll(':scope > .kicker, :scope > h2, :scope > .merchant-say, :scope > .sub, :scope > .choice-footer, :scope > .big-btn').forEach(function(el){
    if(el.classList.contains('hidden'))return; fixed.push({name:el.id||el.className,r:R(el)});
  });
  if(gr)cardRects.forEach(function(cr,ci){
    var vis=clip(cr,gr); if(!vis)return;
    fixed.forEach(function(f){ if(inter(vis,f.r)>4)problems.push('card'+ci+' visivel invade '+f.name+' area='+Math.round(inter(vis,f.r))); });
  });
  // cabeçalho/ações/moedas dentro do painel e da viewport, sem se sobrepor
  fixed.forEach(function(f){
    if(f.r.x<pr.x-1.5||f.r.r>pr.r+1.5||f.r.y<pr.y-1.5||f.r.b>pr.b+1.5)
      problems.push(f.name+' fora do painel '+JSON.stringify([f.r.x,f.r.y,f.r.r,f.r.b].map(Math.round))+' painel '+JSON.stringify([pr.x,pr.y,pr.r,pr.b].map(Math.round)));
    if(f.r.b>innerHeight+1.5||f.r.y<-1.5)problems.push(f.name+' fora da viewport h='+innerHeight+' '+JSON.stringify([f.r.y,f.r.b].map(Math.round)));
  });
  for(var a=0;a<fixed.length;a++)for(var b=a+1;b<fixed.length;b++)
    if(inter(fixed[a].r,fixed[b].r)>4)problems.push(fixed[a].name+' sobre '+fixed[b].name+' area='+Math.round(inter(fixed[a].r,fixed[b].r)));
  // grade sem rolagem interna não pode ter card vazando dela
  if(grid&&getComputedStyle(grid).overflowY==='visible')cardRects.forEach(function(cr,ci){
    if(cr.y<gr.y-1.5||cr.b>gr.b+1.5||cr.x<gr.x-1.5||cr.r>gr.r+1.5)
      problems.push('card'+ci+' vaza da grade sem rolagem');
  });
  // moedas e botões do rodapé dentro do painel/viewport
  panel.querySelectorAll('.choice-footer .choice-coins, .choice-footer .choice-actions button').forEach(function(el){
    var er=R(el);
    if(er.y<pr.y-1.5||er.b>pr.b+1.5||er.b>innerHeight+1.5)
      problems.push((el.id||el.className)+' fora do painel/viewport '+JSON.stringify([er.y,er.b].map(Math.round)));
  });
  var say=panel.querySelector('.merchant-say');
  return {problems:problems, cards:cards.length,
    panel:[pr.x,pr.y,pr.w,pr.h].map(Math.round),
    grid:gr?[gr.x,gr.y,gr.w,gr.h].map(Math.round):null,
    gridScroll: grid?{sh:grid.scrollHeight,ch:grid.clientHeight,sw:grid.scrollWidth,cw:grid.clientWidth}:null,
    panelScroll:{sh:panel.scrollHeight,ch:panel.clientHeight},
    sayLines: say?Math.round(say.getBoundingClientRect().height/parseFloat(getComputedStyle(say).lineHeight)):null,
    titleH: panel.querySelector('h2')?Math.round(panel.querySelector('h2').getBoundingClientRect().height):null,
    coinsTxt:(panel.querySelector('.choice-coins')||{}).textContent||null};
})`;

async function openAndCheck(label, screenId, setupExpr) {
  await evalJs(setupExpr);
  await sleep(280);
  const m = await evalJs(`${MEASURE}(${JSON.stringify(screenId)})`);
  check(label, m.problems.length === 0, JSON.stringify(m));
  await shot(label.replace(/[^a-z0-9]+/gi, '-'));
  return m;
}

const SETUP_MERCHANT_EXPLORE = `(async()=>{ exploreDebugEnter(1); G.coins=999; G.player.hp=Math.max(1,G.player.maxHp-30);
  G.afterMerchant='explore'; openMerchant(4); })()`;
const SETUP_MERCHANT_NODE = `(async()=>{ document.getElementById('merchantScreen').classList.add('hidden');
  exploreActive=false; G.node=G.node||{type:'merchant'}; G.afterMerchant='map'; G.coins=999; openMerchant(4); })()`;
const SETUP_RELIC = `(async()=>{ document.getElementById('merchantScreen').classList.add('hidden');
  exploreActive=false; G.node=null; G.coins=999; openRelics(); })()`;
const SETUP_CHOICE = `(async()=>{ document.getElementById('relicScreen').classList.add('hidden');
  openRest(null); })()`;

for (const [w, h, tag] of [[915, 412, 'paisagem-915x412'], [844, 390, 'paisagem-844x390'], [740, 360, 'paisagem-740x360'], [390, 844, 'retrato-390x844'], [360, 640, 'retrato-360x640']]) {
  await viewport(w, h); await nav();
  await openAndCheck(`loja-exploracao ${tag}`, 'merchantScreen', SETUP_MERCHANT_EXPLORE);
  // rolar a grade até o fim: último card e preço visíveis, sem sobrepor rodapé
  await evalJs(`(async()=>{ var g=document.getElementById('merchantGrid'); g.scrollTop=g.scrollHeight;
    await new Promise(r=>setTimeout(r,350)); })()`);
  const mBot = await evalJs(`${MEASURE}('merchantScreen')`);
  const lastVisible = await evalJs(`(()=>{ var cards=document.querySelectorAll('#merchantGrid .relic-card');
    var last=cards[cards.length-1], price=last.querySelector('.price-tag');
    var gr=document.getElementById('merchantGrid').getBoundingClientRect();
    var pr=price.getBoundingClientRect();
    return {priceInGrid: pr.top>=gr.top-1 && pr.bottom<=gr.bottom+1,
      hintShown: document.querySelector('#merchantScreen .scroll-hint').classList.contains('show')}; })()`);
  check(`loja grade rolada ate o fim ${tag}`, mBot.problems.length === 0 && lastVisible.priceInGrid && !lastVisible.hintShown,
    JSON.stringify({ problems: mBot.problems, ...lastVisible }));
  await shot(`loja-rolada-${tag}`);
  await openAndCheck(`loja-no ${tag}`, 'merchantScreen', SETUP_MERCHANT_NODE);
  await openAndCheck(`reliquia ${tag}`, 'relicScreen', SETUP_RELIC);
  await openAndCheck(`escolha-descanso ${tag}`, 'choiceScreen', SETUP_CHOICE);
}
// desktop
await viewport(1280, 800); await nav();
await openAndCheck('loja-exploracao desktop-1280x800', 'merchantScreen', SETUP_MERCHANT_EXPLORE);
await openAndCheck('reliquia desktop-1280x800', 'relicScreen', SETUP_RELIC);

// tela de build (outra tela de cards): filhos dentro do card, botão visível
for (const [w, h, tag] of [[915, 412, 'paisagem-915x412'], [390, 844, 'retrato-390x844']]) {
  await viewport(w, h); await nav();
  const b = await evalJs(`(async()=>{ openBuildScreen('normal');
    await new Promise(r=>setTimeout(r,450));
    var problems=[];
    document.querySelectorAll('#buildScreen .build-card').forEach(function(c,ci){
      var cr=c.getBoundingClientRect();
      c.querySelectorAll('h3,p,.nums,.lock-line,.trivia').forEach(function(el){
        var er=el.getBoundingClientRect();
        if(er.width&& (er.left<cr.left-1.5||er.right>cr.right+1.5||er.top<cr.top-1.5||er.bottom>cr.bottom+1.5))
          problems.push('build card'+ci+' filho '+el.className+' fora');
      });
    });
    var btn=document.getElementById('buildStartBtn').getBoundingClientRect();
    return {problems, cards:document.querySelectorAll('#buildScreen .build-card').length,
      btnVisible: btn.top>=0 && btn.bottom<=innerHeight+1}; })()`);
  check(`build ${tag}`, b.problems.length === 0 && b.btnVisible && b.cards > 0, JSON.stringify(b));
  await shot(`build-${tag}`);
}

// interação: comprar continua funcionando (preço/saldo), sair fecha
await viewport(915, 412); await nav();
let buy = await evalJs(`(async()=>{ exploreDebugEnter(1); G.afterMerchant='explore';
  G.coins=999; openMerchant(4); await new Promise(r=>setTimeout(r,300));
  var before=G.coins; var card=document.querySelector('#merchantGrid .relic-card:not(:disabled)');
  var priceTxt=card.querySelector('.price-tag').textContent; card.click();
  await new Promise(r=>setTimeout(r,200));
  var afterBuy=G.coins; var soldTxt=document.querySelector('#merchantGrid .relic-card .price-tag').textContent;
  document.getElementById('merchantLeaveBtn').click(); await new Promise(r=>setTimeout(r,200));
  return {before,afterBuy,priceTxt,soldTxt,closed:document.getElementById('merchantScreen').classList.contains('hidden'),state:G.state}; })()`);
check('comprar e sair (paisagem)', buy.afterBuy < buy.before && buy.closed, JSON.stringify(buy));

check('zero erro de console', consoleErrors.length === 0, consoleErrors.join(' | '));
const fails = results.filter(r => !r.ok);
console.log(`\n${results.length - fails.length}/${results.length} PASS`);
chrome.kill(); server.close();
process.exit(fails.length ? 1 : 0);
