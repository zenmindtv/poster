/**
 * Headless check for V8 design rules: every mode and layout, fonts, 2x PNG export, no console errors.
 * Run: node test/browser-v8.mjs
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const shotDir = '/tmp/poster-shots-v8';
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
const samples=[];
for(let i=0;i<7;i++){const f=path.join(shotDir,'sample'+i+'.png');fs.writeFileSync(f,pngBuffer(2400+i*40,3000-i*60));samples.push(f);}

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

const userDir = '/tmp/chrome-poster-v8-'+Date.now();
const chrome = spawn('google-chrome', [
  '--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
  '--remote-debugging-port=9335','--user-data-dir='+userDir, 'about:blank'
], {stdio:'ignore'});

let ws;
try{
  let ver;
  for(let i=0;i<50;i++){
    try{ const r=await fetch('http://127.0.0.1:9335/json/version'); if(r.ok){ver=await r.json(); break;} }catch(e){}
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
  await send('Log.enable',{},sid);
  await send('DOM.enable',{},sid);
  await sleep(400);
  async function ev(expression){
    const out = await send('Runtime.evaluate',{expression, awaitPromise:true, returnByValue:true}, sid);
    if(out.exceptionDetails) throw new Error(JSON.stringify(out.exceptionDetails));
    return out.result.value;
  }
  await ev(`document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))`);

  const summary = await ev(`({title:document.title, sub:document.querySelector('.sub').textContent, modes:[...document.querySelectorAll('#modes button')].map(b=>b.dataset.mode)})`);
  console.log('SUMMARY', JSON.stringify(summary));
  if(summary.title!=='海报设计 · Poster V8') throw new Error('title '+summary.title);
  if(!/试用版 V8/.test(summary.sub)) throw new Error('sub '+summary.sub);
  if(summary.modes.join(',')!=='style,hero,cover,split,stack,type,film,collage,swiss') throw new Error('modes '+summary.modes);

  // token fonts load (self-hosted base64 woff2)
  const fonts = await ev(`DesignTokens.ready().then(r=>Promise.all([document.fonts.load('700 40px "V3 NotoSerifSC"','标题'),document.fonts.load('500 40px "V3 NotoSansSC"','正文'),document.fonts.load('400 40px "V8 Inter"','2026'),document.fonts.load('700 40px "V8 Inter"','ABC')]).then(()=>({r, serifBold:document.fonts.check('700 40px "V3 NotoSerifSC"','标题'), sansMed:document.fonts.check('500 40px "V3 NotoSansSC"','正文'), inter:document.fonts.check('400 40px "V8 Inter"','2026'), faces:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight)})))`);
  console.log('FONTS', JSON.stringify(fonts));
  if(fonts.r.loaded!==4||fonts.r.failed!==0) throw new Error('token fonts did not load '+JSON.stringify(fonts.r));
  if(!fonts.faces.some(f=>/NotoSerifSC 600 900/.test(f))||!fonts.faces.some(f=>/V8 Inter 400/.test(f))) throw new Error('font faces missing');

  const doc = await send('DOM.getDocument',{depth:0},sid);
  const q = await send('DOM.querySelector',{nodeId:doc.root.nodeId, selector:'#file'},sid);
  await send('DOM.setFileInputFiles',{nodeId:q.nodeId, files:samples},sid);
  await ev(`document.getElementById('file').dispatchEvent(new Event('change',{bubbles:true}))`);
  let imported={n:0};
  for(let i=0;i<60;i++){
    imported = await ev(`({n:document.querySelectorAll('#photos button').length})`);
    if(imported.n>=7) break;
    await sleep(150);
  }
  if(imported.n<7) throw new Error('photo import failed '+imported.n);

  const report = await ev(`(async()=>{
    const out=[];const ratios=['4:5','1:1','16:9','3:4','9:16','A4'];
    for(const [mode] of modes){
      const list=layoutListFor(mode)||[[null]];
      for(const [lay] of list){
        const rs=mode==='style'?[null]:ratios;
        for(const r of rs){
          const sc=mode==='style'?makeScene('style','4:5',undefined,lay):makeScene(mode,r,undefined,lay);
          state.mode=mode;state.scenes[mode]=sc;
          render();
          const a=DesignTokens.audit(sc,{measure:o=>textBlockHeight(o)});
          const imgs=sc.objects.filter(o=>o.type==='image');
          const main=imgs.length?Math.max(...imgs.map(o=>o.w*o.h))/(sc.w*sc.h):0;
          out.push({mode,lay,r:r||sc.ratio,fonts:a.fonts,accent:+a.accentShare.toFixed(4),photo:+a.photoShare.toFixed(3),main:+main.toFixed(3),issues:a.issues,bg:sc.bg,frames:[...new Set(imgs.map(o=>o.frame))]});
        }
      }
    }
    return out;
  })()`);
  fs.writeFileSync(path.join(shotDir,'audit.json'), JSON.stringify(report,null,1));
  const bad = report.filter(r=>r.issues.length);
  console.log('AUDIT scenes', report.length, 'with issues', bad.length);
  bad.slice(0,40).forEach(b=>console.log('  ISSUE', b.mode, b.lay, b.r, b.issues.join(' | ')));
  const fontsUsed=new Set(report.flatMap(r=>r.fonts));
  console.log('FONTS USED', [...fontsUsed].join(', '));
  if(fontsUsed.size>3) throw new Error('more than 3 fonts in default layouts');
  if(report.some(r=>r.accent>0.1)) throw new Error('accent over 10%');
  if(report.some(r=>r.bg!=='#F7F5F0'&&r.bg!=='#141414')) throw new Error('non-token background');
  if(report.some(r=>r.frames.some(f=>!['none','paper','line'].includes(f)))) throw new Error('legacy frame');
  if(bad.length) throw new Error('design audit failed for '+bad.length+' scenes');
  const style = report.filter(r=>r.mode==='style');
  style.forEach(s=>console.log('STYLE', s.lay, 'main photo', s.main));
  for(const id of ['easel','crt','book']){const s=style.find(x=>x.lay===id); if(!(s.main>=0.58)) throw new Error(id+' photo share '+s.main);}

  // screenshots of every layout at 4:5 (style at its own ratio)
  async function shot(name){
    const url = await ev(`waitFonts().then(()=>{render(); return art.toDataURL('image/png');})`);
    const buf=Buffer.from(url.slice('data:image/png;base64,'.length),'base64');
    fs.writeFileSync(path.join(shotDir, name+'.png'), buf);
  }
  const list = await ev(`modes.map(([m])=>[m,(layoutListFor(m)||[]).map(l=>l[0])])`);
  for(const [mode, lays] of list){
    for(const lay of lays){
      const extra=(process.env.SHOTS_ALL&&mode!=='style')?['16:9','9:16','1:1']:[];
      for(const r of ['4:5',...extra]){
        await ev(`(()=>{state.mode='${mode}';state.scenes['${mode}']=makeScene('${mode}','${r}',undefined,'${lay}');refresh();})()`);
        await shot(mode+'-'+lay+(r==='4:5'?'':'-'+r.replace(':','x')));
      }
    }
  }
  console.log('SHOTS', list.reduce((n,[m,l])=>n+l.length,0));

  // frames: three border styles on every outer shape still render
  const frameCheck = await ev(`(()=>{state.mode='hero';state.scenes.hero=makeScene('hero','4:5',undefined,'bottom');refresh();const o=scene().objects.find(x=>x.type==='image');selectedId=o.id;const res=[];for(const sh of ['square','landscape','portrait','circle','diamond']){for(const fr of ['none','paper','line']){applyOuterShape(o,sh);o.frame=fr;render();res.push(sh+'/'+fr+'/'+o.frame+'/'+(o.clip||'rect'))}}return res;})()`);
  console.log('FRAMES', frameCheck.join(' '));
  if(frameCheck.some(x=>{const [sh,fr,got]=x.split('/');return fr!==got;})) throw new Error('frame lost on shape');
  const opts = await ev(`[...document.getElementById('photoFrame').options].map(o=>o.value).join(',')`);
  if(opts!=='none,paper,line') throw new Error('frame options '+opts);

  // export: 2x PNG through the real button, fonts awaited
  const exp = await ev(`(async()=>{state.mode='style';state.scenes.style=makeScene('style','4:5',undefined,'book');refresh();
    let got=null;window.download=(blob,name)=>{got={size:blob.size,type:blob.type,name}};
    document.getElementById('export').click();
    for(let i=0;i<200&&!got;i++)await new Promise(r=>setTimeout(r,50));
    if(!got)return null;
    return {...got,status:document.getElementById('status').textContent};
  })()`);
  console.log('EXPORT', JSON.stringify(exp));
  if(!exp||exp.type!=='image/png'||exp.size<10000) throw new Error('export failed');
  if(!/1500 × 4000|3000 × 4000/.test(exp.status)) throw new Error('not 2x: '+exp.status);

  // old project with legacy frames still opens
  const legacy = await ev(`(()=>{const s=JSON.parse(snapshot());for(const sc of Object.values(s.scenes))for(const o of sc.objects)if(o.type==='image')o.frame='polaroid';const v=validateProject(s);return [...new Set(Object.values(v.scenes).flatMap(sc=>sc.objects.filter(o=>o.type==='image').map(o=>o.frame)))].join(',')})()`);
  console.log('LEGACY', legacy);
  if(legacy!=='paper') throw new Error('legacy frame mapping '+legacy);

  const errs = events.filter(e=>e.method==='Runtime.exceptionThrown'||e.method==='Runtime.consoleAPICalled'&&e.params?.type==='error'||e.method==='Log.entryAdded'&&e.params?.entry?.level==='error'&&!/favicon\.ico/.test(e.params.entry.url||''));
  if(errs.length){
    console.log('PAGE ERRORS', JSON.stringify(errs).slice(0,2000));
    throw new Error('page errors '+errs.length);
  }
  console.log('BROWSER V8 OK');
}finally{
  try{chrome.kill('SIGKILL');}catch(e){}
  server.close();
}
