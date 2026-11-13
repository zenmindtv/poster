/**
 * Headless check: V7 UI, five layouts, text rotate, fx toggles, PNG export.
 * Run: node test/browser-v7.mjs
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const shotDir = '/tmp/poster-shots';
fs.mkdirSync(shotDir, {recursive:true});

function pngBuffer(w, h){
  const raw = Buffer.alloc((w*4+1)*h);
  for(let y=0;y<h;y++){
    const row = y*(w*4+1);
    raw[row]=0;
    for(let x=0;x<w;x++){
      const i=row+1+x*4;
      raw[i]=Math.round(40+180*x/w);
      raw[i+1]=Math.round(30+80*y/h);
      raw[i+2]=Math.round(160-80*x/w);
      raw[i+3]=255;
    }
  }
  const sig=Buffer.from([137,80,78,71,13,10,26,10]);
  const chunk=(type,data)=>{
    const len=Buffer.alloc(4); len.writeUInt32BE(data.length,0);
    const td=Buffer.concat([Buffer.from(type), data]);
    const crc=Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td)>>>0,0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr=Buffer.alloc(13);
  ihdr.writeUInt32BE(w,0); ihdr.writeUInt32BE(h,4);
  ihdr[8]=8; ihdr[9]=6;
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const samplePng = path.join(shotDir, 'sample.png');
fs.writeFileSync(samplePng, pngBuffer(640, 800));

const server = http.createServer((req,res)=>{
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(root, url==='/'?'index.html':url);
  if(!file.startsWith(root)){res.writeHead(403);res.end();return;}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404);res.end('no');return;}
    const ext=path.extname(file);
    const type=ext==='.html'?'text/html':ext==='.js'?'text/javascript':ext==='.woff2'?'font/woff2':'application/octet-stream';
    res.writeHead(200,{'content-type':type,'cache-control':'no-store'});
    res.end(data);
  });
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port = server.address().port;
const pageUrl = `http://127.0.0.1:${port}/index.html`;

const userDir = '/tmp/chrome-poster-v7-'+Date.now();
const chrome = spawn('google-chrome', [
  '--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
  '--remote-debugging-port=9334','--user-data-dir='+userDir, 'about:blank'
], {stdio:'ignore'});

let ws;
try{
  let ver;
  for(let i=0;i<50;i++){
    try{ const r=await fetch('http://127.0.0.1:9334/json/version'); if(r.ok){ver=await r.json(); break;} }catch(e){}
    await sleep(100);
  }
  if(!ver) throw new Error('chrome did not start');
  ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((res,rej)=>{ws.addEventListener('open',res); ws.addEventListener('error',rej);});
  let seq=0; const pending=new Map(); const events=[];
  ws.addEventListener('message',ev=>{
    const msg=JSON.parse(ev.data);
    if(msg.id&&pending.has(msg.id)){const p=pending.get(msg.id); pending.delete(msg.id); msg.error?p.rej(new Error(JSON.stringify(msg.error))):p.res(msg.result);}
    else if(msg.method) events.push(msg);
  });
  function send(method,params,sessionId){
    const id=++seq;
    const payload={id,method,params:params||{}};
    if(sessionId) payload.sessionId=sessionId;
    ws.send(JSON.stringify(payload));
    return new Promise((res,rej)=>pending.set(id,{res,rej}));
  }
  const created = await send('Target.createTarget',{url:pageUrl});
  const attached = await send('Target.attachToTarget',{targetId:created.targetId,flatten:true});
  const sid = attached.sessionId;
  await send('Page.enable',{},sid);
  await send('Runtime.enable',{},sid);
  await send('DOM.enable',{},sid);
  await sleep(400);
  async function ev(expression){
    const out = await send('Runtime.evaluate',{expression, awaitPromise:true, returnByValue:true}, sid);
    if(out.exceptionDetails) throw new Error(JSON.stringify(out.exceptionDetails));
    return out.result.value;
  }
  await ev(`document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))`);
  const summary = await ev(`(()=>{
    const modes=[...document.querySelectorAll('#modes button')].map(b=>b.dataset.mode+':'+b.textContent.replace(/\\s+/g,''));
    const active=document.querySelector('#modes button.active');
    const title=document.title;
    const sub=document.querySelector('.sub').textContent;
    return {modes, active:active&&active.dataset.mode, title, sub, art:[art.width, art.height], layout:document.querySelector('#layoutButtons button.active')?.dataset.layout||''};
  })()`);
  console.log('SUMMARY', JSON.stringify(summary));
  if(summary.active!=='style') throw new Error('style mode not active');
  if(!summary.modes[0].startsWith('style:')) throw new Error('style not first: '+summary.modes[0]);
  const v6=['hero','cover','split','stack','type','film','collage','swiss'];
  v6.forEach((id,i)=>{ if(!summary.modes[i+1].startsWith(id+':')) throw new Error('v6 order '+id); });
  if(!/Poster V7/.test(summary.title)||!/V7/.test(summary.sub)) throw new Error('version label');

  async function saveShot(name){
    const url = await ev(`document.fonts.ready.then(()=>{render(); return art.toDataURL('image/png');})`);
    if(!url||!url.startsWith('data:image/png;base64,')) throw new Error('png export failed for '+name);
    const buf=Buffer.from(url.slice('data:image/png;base64,'.length),'base64');
    if(buf.length<8||buf[0]!==137||buf.toString('ascii',1,4)!=='PNG') throw new Error('bad png '+name);
    fs.writeFileSync(path.join(shotDir, name+'.png'), buf);
    console.log('shot', name, buf.length);
  }
  await saveShot('01-cd-empty');
  const layouts=['cd','stadium','easel','crt','book'];
  for(const id of layouts){
    await ev(`document.querySelector('#layoutButtons button[data-layout="${id}"]').click()`);
    await ev(`document.fonts.ready`);
    const got = await ev(`document.querySelector('#layoutButtons button.active').dataset.layout`);
    if(got!==id) throw new Error('layout not selected '+id+' got '+got);
    await saveShot('layout-'+id);
  }
  await ev(`document.querySelector('#layoutButtons button[data-layout="stadium"]').click()`);
  await ev(`(()=>{
    const b=[...document.querySelectorAll('#layers button')].find(el=>el.textContent.includes('看台横幅'));
    if(!b) throw new Error('no banner layer');
    b.click();
  })()`);
  const before = await ev(`document.getElementById('textRot').value`);
  await ev(`(()=>{
    const el=document.getElementById('textRot');
    el.value='25';
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
    const size=document.getElementById('fontSize');
    size.value=String(Math.min(120, (+size.value||40)+12));
    size.dispatchEvent(new Event('input',{bubbles:true}));
    size.dispatchEvent(new Event('change',{bubbles:true}));
    const tx=document.getElementById('textContent');
    tx.value='改过的横幅';
    tx.dispatchEvent(new Event('input',{bubbles:true}));
    tx.dispatchEvent(new Event('change',{bubbles:true}));
  })()`);
  const after = await ev(`({rot:document.getElementById('textRot').value, size:document.getElementById('fontSize').value, text:document.getElementById('textContent').value})`);
  console.log('TEXT', before, JSON.stringify(after));
  if(String(after.rot)!=='25') throw new Error('rotate field did not stick '+after.rot+' from '+before);
  if(after.text!=='改过的横幅') throw new Error('text edit failed');
  await saveShot('stadium-edited');

  await ev(`document.querySelector('#layoutButtons button[data-layout="easel"]').click()`);
  const oil1 = await ev(`document.getElementById('fxOil').checked && !document.getElementById('stylePanel').hidden`);
  if(!oil1) throw new Error('oil panel not shown');
  await ev(`(()=>{const el=document.getElementById('fxOil'); el.checked=false; el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await saveShot('easel-oil-off');
  await ev(`(()=>{const el=document.getElementById('fxOil'); el.checked=true; el.dispatchEvent(new Event('change',{bubbles:true})); const a=document.getElementById('fxOilAmt'); a.value='80'; a.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await saveShot('easel-oil-on');

  await ev(`document.querySelector('#layoutButtons button[data-layout="crt"]').click()`);
  const crtShown = await ev(`document.getElementById('fxCrt').checked && !document.getElementById('styleCrtBox').hidden`);
  if(!crtShown) throw new Error('crt panel not shown');
  await ev(`(()=>{const el=document.getElementById('fxCrt'); el.checked=false; el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await saveShot('crt-off');
  await ev(`(()=>{const el=document.getElementById('fxCrt'); el.checked=true; el.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await saveShot('crt-on');

  const doc = await send('DOM.getDocument',{depth:0},sid);
  const q = await send('DOM.querySelector',{nodeId:doc.root.nodeId, selector:'#file'},sid);
  await send('DOM.setFileInputFiles',{nodeId:q.nodeId, files:[samplePng]},sid);
  await ev(`document.getElementById('file').dispatchEvent(new Event('change',{bubbles:true}))`);
  let imported={n:0,status:''};
  for(let i=0;i<30;i++){
    imported = await ev(`({n:document.querySelectorAll('#photos button').length, status:document.getElementById('status').textContent})`);
    if(imported && imported.n>0) break;
    await sleep(100);
  }
  console.log('PHOTOS', JSON.stringify(imported));
  if(!imported || imported.n<1) throw new Error('photo import failed');
  await ev(`document.querySelector('#layoutButtons button[data-layout="cd"]').click()`);
  await ev(`document.fonts.ready`);
  await saveShot('cd-with-photo');
  for(const id of ['stadium','easel','crt','book']){
    await ev(`document.querySelector('#layoutButtons button[data-layout="${id}"]').click()`);
    await saveShot('photo-'+id);
  }
  await ev(`document.querySelector('[data-mode="hero"]').click()`);
  const hero = await ev(`({title:document.getElementById('modeTitle').textContent, w:art.width, h:art.height, layouts:[...document.querySelectorAll('#layoutButtons button')].map(b=>b.dataset.layout).join(',')})`);
  console.log('HERO', JSON.stringify(hero));
  if(hero.title!=='满版海报'||hero.w!==1600||hero.h!==2000) throw new Error('hero scene changed');
  if(hero.layouts!=='bottom,topbar,leftrail,center,corners') throw new Error('hero layouts changed');
  await saveShot('hero');
  const errs = events.filter(e=>e.method==='Runtime.exceptionThrown'||e.method==='Runtime.consoleAPICalled'&&e.params?.type==='error');
  if(errs.length){
    console.log('PAGE ERRORS', JSON.stringify(errs).slice(0,2000));
    throw new Error('page errors '+errs.length);
  }
  console.log('BROWSER OK');
}finally{
  try{chrome.kill('SIGKILL');}catch(e){}
  server.close();
}
