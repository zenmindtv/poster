/* 海报设计 Poster V9 · 编辑器界面与交互 */
'use strict';
const $=id=>document.getElementById(id);
const art=$('art'),actx=art.getContext('2d'),ov=$('ov'),octx=ov.getContext('2d'),stage=$('stage'),cwrap=$('cwrap');
const SEL_COLOR='#d9472b',GUIDE='#ff2d87';
let DEMO=[];
const st={photos:[],scene:null};
let textEditId=null,sel=null,hover=null,crop=false,drag=null,guides=[],hist=[],fut=[],editing=null,tab='tpl',cat='all';
const view={k:1};
const allPhotos=()=>st.photos.concat(DEMO);
const S=()=>st.scene;
const obj=id=>id&&S().objects.find(o=>o.id===id);
const cur=()=>obj(sel);
const isDemo=id=>typeof id==='string'&&id.startsWith('demo-');
const photoById=id=>allPhotos().find(p=>p.id===id);
const isDeco=o=>o&&o.type==='shape'&&o.shape==='motif';
const isBlock=o=>o&&o.type==='shape'&&o.block;
const slotNo=o=>+(String(o.slot||'').split('-')[1])||99;

/* ---------- 小工具 ---------- */
function h(tag,attrs,...kids){const e=document.createElement(tag);if(attrs)for(const k in attrs){const v=attrs[k];if(v==null||v===false)continue;if(k==='class')e.className=v;else if(k==='style')e.style.cssText=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='html')e.innerHTML=v;else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v)}for(const c of kids.flat())if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(c));return e}
const ICON={
 copy:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="5" y="5" width="8.5" height="8.5" rx="1.5"/><path d="M3 10.5V3.8C3 3.3 3.3 3 3.8 3h6.7"/></svg>',
 del:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/></svg>',
 up:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M4 7l4-4 4 4"/></svg>',
 down:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v10M4 9l4 4 4-4"/></svg>',
 al:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 4h11M2.5 8h7M2.5 12h9"/></svg>',
 ac:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 4h11M4.5 8h7M3.5 12h9"/></svg>',
 ar:'<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2.5 4h11M6.5 8h7M4.5 12h9"/></svg>'};
let toastT=0;
function toast(msg,err,action){clearTimeout(toastT);$('toastMsg').textContent=msg;$('toast').className='on'+(err?' err':'');const b=$('toastBtn');b.textContent=action?action[0]:'';b.onclick=action?()=>{$('toast').className='';action[1]()}:null;toastT=setTimeout(()=>$('toast').className='',action?7000:err?6000:3200)}
function hint(t){$('hint').textContent=t||''}

/* ---------- 历史 ---------- */
function remember(){hist.push(JSON.stringify(S()));if(hist.length>60)hist.shift();fut=[];syncHistory()}
function beginEdit(key){if(editing!==key){remember();editing=key}}
function endEdit(){editing=null}
function syncHistory(){$('undo').disabled=!hist.length;$('redo').disabled=!fut.length}
function undo(){if(TE.o){finishTextEdit();return}if(!hist.length)return;fut.push(JSON.stringify(S()));st.scene=JSON.parse(hist.pop());endEdit();if(!cur())sel=null;changed(true)}
function redo(){if(!fut.length)return;hist.push(JSON.stringify(S()));st.scene=JSON.parse(fut.pop());endEdit();if(!cur())sel=null;changed(true)}

/* ---------- 刷新 ---------- */
let raf=0,thumbsDirty=true;
function render(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;renderNow()})}
let printT=0;
/* 预览按屏幕实际像素绘制（导出另外按原尺寸画），网点不会因为缩放产生摩尔纹，编辑也更快 */
function paintPreview(opt){const s=S(),d=window.devicePixelRatio||1,W=Math.max(1,Math.round(s.w*view.k*d)),H=Math.max(1,Math.round(s.h*view.k*d));
  if(art.width!==W||art.height!==H){art.width=W;art.height=H}actx.setTransform(W/s.w,0,0,H/s.h,0,0);paintScene(actx,s,allPhotos(),opt);actx.setTransform(1,0,0,1,0,0)}
function renderNow(){const s=S();fit();
  const whole=s.print&&s.print.on;paintPreview({noPrint:whole,skip:textEditId});drawOverlay();if(TE.o)teStyleBox();
  /* 整张印刷要逐像素算一遍，先显示原样，停手 0.25 秒后再算印刷版 */
  clearTimeout(printT);if(whole){hint('印刷效果计算中…');printT=setTimeout(()=>{if(drag&&drag.moved)return;paintPreview({skip:textEditId});drawOverlay();if($('hint').textContent==='印刷效果计算中…')hint(crop?'拖动照片调整取景 · 滚轮缩放 · 按 Esc 或点外面结束':'')},250)}}
function changed(structural){render();syncHistory();if(structural){buildInspector();refreshPanes()}else liveInspector();thumbsDirty=true;scheduleThumbs();scheduleSave();syncDoc()}
function syncDoc(){const s=S(),t=TEMPLATES[s.layout];$('docTpl').textContent=t?t.name:'自定义版面';$('docSize').textContent=(RATIO_LABEL[s.ratio]||s.ratio)+' · '+s.w+'×'+s.h}
function fit(){const s=S(),r=stage.getBoundingClientRect(),pad=r.width<600?24:64,k=Math.max(.02,Math.min((r.width-pad)/s.w,(r.height-pad)/s.h)),w=Math.round(s.w*k),hh=Math.round(s.h*k),d=window.devicePixelRatio||1;
  art.style.width=w+'px';art.style.height=hh+'px';cwrap.style.width=w+'px';cwrap.style.height=hh+'px';ov.style.width=w+'px';ov.style.height=hh+'px';
  if(ov.width!==Math.round(w*d)||ov.height!==Math.round(hh*d)){ov.width=Math.round(w*d);ov.height=Math.round(hh*d)}view.k=w/s.w}
new ResizeObserver(()=>{if(S())renderNow()}).observe(stage);

/* ---------- 选框与参考线 ---------- */
function handles(o){const b=bounds(o);if(isBlock(o))return[['nw',b.x,b.y],['n',b.x+b.w/2,b.y],['ne',b.x+b.w,b.y],['w',b.x,b.y+b.h/2],['e',b.x+b.w,b.y+b.h/2],['sw',b.x,b.y+b.h],['s',b.x+b.w/2,b.y+b.h],['se',b.x+b.w,b.y+b.h]];if(o.type==='image'||isDeco(o))return[['nw',b.x,b.y],['ne',b.x+b.w,b.y],['sw',b.x,b.y+b.h],['se',b.x+b.w,b.y+b.h]];return[['e',b.x+b.w,b.y+b.h/2],['se',b.x+b.w,b.y+b.h]]}
function drawOverlay(){
  const d=window.devicePixelRatio||1,k=view.k*d,px=1/k,s=S();octx.setTransform(1,0,0,1,0,0);octx.clearRect(0,0,ov.width,ov.height);octx.setTransform(k,0,0,k,0,0);
  octx.strokeStyle=GUIDE;octx.lineWidth=d*px;for(const g of guides){octx.beginPath();if(g.x!=null){octx.moveTo(g.x,0);octx.lineTo(g.x,s.h)}else{octx.moveTo(0,g.y);octx.lineTo(s.w,g.y)}octx.stroke()}
  const hv=hover&&hover!==sel&&obj(hover);if(hv){const b=bounds(hv);octx.strokeStyle=SEL_COLOR;octx.globalAlpha=.6;octx.lineWidth=1.2*d*px;octx.strokeRect(b.x,b.y,b.w,b.h);octx.globalAlpha=1}
  const o=cur();if(!o)return;const b=bounds(o);
  if(crop&&o.type==='image'){const g=imageGeometry(o,allPhotos());if(g){octx.save();octx.fillStyle='rgba(20,18,16,.45)';octx.beginPath();octx.rect(g.x,g.y,g.w,g.h);octx.rect(o.x,o.y,o.w,o.h);octx.fill('evenodd');octx.restore();
    octx.globalAlpha=.25;octx.drawImage(g.img,g.x,g.y,g.w,g.h);octx.globalAlpha=1;octx.setLineDash([6*d*px,4*d*px]);octx.strokeStyle='#fff';octx.lineWidth=1.2*d*px;octx.strokeRect(g.x,g.y,g.w,g.h);octx.setLineDash([])}}
  octx.lineWidth=3.5*d*px;octx.strokeStyle='rgba(255,255,255,.85)';octx.strokeRect(b.x,b.y,b.w,b.h);octx.lineWidth=1.6*d*px;octx.strokeStyle=SEL_COLOR;octx.strokeRect(b.x,b.y,b.w,b.h);
  if(crop)return;
  for(const[n,x,y]of handles(o)){const r=5*d*px;octx.fillStyle='#fff';octx.shadowColor='rgba(0,0,0,.25)';octx.shadowBlur=3*d;octx.beginPath();if(n==='e'||n==='w')octx.roundRect?octx.roundRect(x-r*.7,y-r*1.8,r*1.4,r*3.6,r*.7):octx.rect(x-r*.7,y-r*1.8,r*1.4,r*3.6);else if(n==='n'||n==='s')octx.roundRect?octx.roundRect(x-r*1.8,y-r*.7,r*3.6,r*1.4,r*.7):octx.rect(x-r*1.8,y-r*.7,r*3.6,r*1.4);else octx.rect(x-r,y-r,2*r,2*r);octx.fill();octx.shadowBlur=0;octx.lineWidth=1.5*d*px;octx.strokeStyle=SEL_COLOR;octx.stroke()}
}

/* ---------- 画布指针交互 ---------- */
function pt(e){const r=ov.getBoundingClientRect();return{x:(e.clientX-r.left)/view.k,y:(e.clientY-r.top)/view.k}}
/* 铺在最底下的背景装饰（彩纸屑、细雨、远山）不参与画布点选，免得点空白处选中它们；从右侧列表选 */
function hitTest(p){return paintOrder(S().objects).filter(o=>o.type!=='shape'||(isDeco(o)&&o.overlay)||isBlock(o)).reverse().find(o=>{const b=bounds(o);return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h})}
function hitImage(p){return paintOrder(S().objects).filter(o=>o.type==='image').reverse().find(o=>{const b=bounds(o);return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h})}
function handleAt(p){const o=cur();if(!o||crop)return null;const t=11/view.k;return handles(o).find(hd=>Math.abs(p.x-hd[1])<t&&Math.abs(p.y-hd[2])<t)||null}
const CURSOR={nw:'nwse-resize',se:'nwse-resize',ne:'nesw-resize',sw:'nesw-resize',e:'ew-resize',w:'ew-resize',n:'ns-resize',s:'ns-resize'};
function snap(o,a,dx,dy){
  const s=S(),thr=7/view.k,b0=bounds(Object.assign({},o,{x:a.x+dx,y:a.y+dy})),xs=[0,s.w/2,s.w],ys=[0,s.h/2,s.h];
  for(const q of s.objects){if(q.id===o.id||(q.type==='shape'&&!isDeco(q)&&!isBlock(q))||q.hidden)continue;const b=bounds(q);xs.push(b.x,b.x+b.w/2,b.x+b.w);ys.push(b.y,b.y+b.h/2,b.y+b.h)}
  const best=(edges,targets)=>{let r=null;for(const e of edges)for(const t of targets){const d=t-e;if(Math.abs(d)<thr&&(!r||Math.abs(d)<Math.abs(r.d)))r={d,t}}return r};
  const bx=best([b0.x,b0.x+b0.w/2,b0.x+b0.w],xs),by=best([b0.y,b0.y+b0.h/2,b0.y+b0.h],ys);guides=[];
  if(bx){dx+=bx.d;guides.push({x:bx.t})}if(by){dy+=by.d;guides.push({y:by.t})}return[dx,dy]}
ov.addEventListener('pointerdown',e=>{if(e.button!==0)return;if(TE.o)finishTextEdit();ov.focus();const p=pt(e),hd=handleAt(p);let o=hd?cur():hitTest(p);
  if(crop&&cur()&&cur().type==='image'&&(!o||o.id!==sel)){const c=cur(),b=bounds(c);if(!(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)){crop=false;hint('')}else o=c}
  if(!o){if(sel){sel=null;crop=false;hint('');changed(true)}return}
  if(o.id!==sel){sel=o.id;crop=false;hint('');buildInspector();refreshPanes()}
  drag={start:p,orig:JSON.parse(JSON.stringify(o)),act:hd?hd[0]:(crop&&o.type==='image'?'pan':'move'),moved:false};try{ov.setPointerCapture(e.pointerId)}catch(_){}render()});
ov.addEventListener('pointermove',e=>{const p=pt(e);
  if(!drag){const hd=handleAt(p),o=hd?null:hitTest(p);ov.style.cursor=hd?CURSOR[hd[0]]:o?(crop&&o.id===sel?'grab':'move'):'default';const nh=o&&o.id;if(nh!==hover){hover=nh;drawOverlay()}return}
  const dx=p.x-drag.start.x,dy=p.y-drag.start.y;if(!drag.moved&&Math.hypot(dx,dy)*view.k<3)return;if(!drag.moved){remember();drag.moved=true}
  const o=cur(),a=drag.orig;if(!o)return;
  if(drag.act==='move'){const[sx,sy]=e.altKey?(guides=[],[dx,dy]):snap(o,a,dx,dy);o.x=a.x+sx;o.y=a.y+sy;ov.style.cursor='move'}
  else if(drag.act==='pan'){const g=imageGeometry(a,allPhotos());if(g){const spx=Math.max(1,g.w-a.w),spy=Math.max(1,g.h-a.h);o.panX=clamp(a.panX+dx/(spx/2),-1,1);o.panY=clamp(a.panY+dy/(spy/2),-1,1)}ov.style.cursor='grabbing'}
  else if(o.type==='text'){if(drag.act==='e')o.w=Math.max(40,a.w+dx);else{const f=Math.max(.15,(a.w+dx)/a.w);o.size=clamp(Math.round(a.size*f),8,600);o.w=a.w*f}}
  else{/* 照片四角缩放；方/圆/菱或按住 Shift 保持比例 */
    const lock=(e.shiftKey&&!(isBlock(o)&&drag.act.length===1))||isDeco(o)||['square','circle','diamond','landscape','portrait','heart','arch'].includes(o.outerShape);let x0=a.x,y0=a.y,x1=a.x+a.w,y1=a.y+a.h;const n=drag.act;
    if(n.includes('w'))x0+=dx;if(n.includes('e'))x1+=dx;if(n.includes('n'))y0+=dy;if(n.includes('s'))y1+=dy;
    const mn=isBlock(o)?8:40;let w=Math.max(mn,x1-x0),hh=Math.max(mn,y1-y0);if(lock){const f=Math.max(w/a.w,hh/a.h);w=a.w*f;hh=a.h*f}
    o.w=w;o.h=hh;o.x=n.includes('w')?a.x+a.w-w:a.x;o.y=n.includes('n')?a.y+a.h-hh:a.y}
  render();liveInspector()});
function endDrag(){if(!drag)return;const moved=drag.moved;drag=null;guides=[];if(moved)changed(false);else render()}
ov.addEventListener('pointerup',endDrag);ov.addEventListener('pointercancel',endDrag);
ov.addEventListener('pointerleave',()=>{if(hover&&!drag){hover=null;drawOverlay()}});
ov.addEventListener('dblclick',e=>{const o=hitTest(pt(e));if(!o)return;sel=o.id;
  if(o.type==='text'){startTextEdit(o)}
  else toggleCrop()});
let wheelT=0;ov.addEventListener('wheel',e=>{const o=cur();if(!o||o.type!=='image')return;e.preventDefault();if(!wheelT)remember();clearTimeout(wheelT);wheelT=setTimeout(()=>{wheelT=0;changed(false)},300);o.zoom=clamp((o.zoom||1)*Math.exp(-e.deltaY*.0015),1,5);render();liveInspector()},{passive:false});
function toggleCrop(){const o=cur();if(!o||o.type!=='image')return;crop=!crop;hint(crop?'拖动照片调整取景 · 滚轮缩放 · 按 Esc 或点外面结束':'');buildInspector();render()}

/* ---------- 拖放：文件 / 素材库照片 ---------- */
let dragDepth=0;
const dtKind=e=>{const t=[...(e.dataTransfer&&e.dataTransfer.types||[])];return t.includes('application/x-poster-block')?'block':t.includes('application/x-poster-motif')?'motif':t.includes('application/x-poster-photo')?'lib':t.includes('Files')?'file':null};
stage.addEventListener('dragenter',e=>{if(!dtKind(e))return;e.preventDefault();dragDepth++;stage.classList.add('drop-on')});
stage.addEventListener('dragleave',()=>{if(--dragDepth<=0){dragDepth=0;stage.classList.remove('drop-on');hover=null;drawOverlay()}});
stage.addEventListener('dragover',e=>{if(!dtKind(e))return;e.preventDefault();e.dataTransfer.dropEffect='copy';const t=hitImage(pt(e));const nh=t&&t.id;if(nh!==hover){hover=nh;drawOverlay()}});
stage.addEventListener('drop',e=>{const k=dtKind(e);if(!k)return;e.preventDefault();dragDepth=0;stage.classList.remove('drop-on');hover=null;const p=pt(e),t=hitImage(p);
  if(k==='block'){const kind=e.dataTransfer.getData('application/x-poster-block');if(BLOCK_KINDS[kind])addBlock(kind,p);return}
  if(k==='motif'){const kind=e.dataTransfer.getData('application/x-poster-motif');if(MOTIFS[kind])addMotif(kind,p);return}
  if(k==='lib'){const pid=e.dataTransfer.getData('application/x-poster-photo');if(!photoById(pid))return;remember();if(t){t.photoId=pid;sel=t.id;toast('已替换照片')}else{addPhotoObject(pid,p);toast('已把照片放到画布上')}changed(true)}
  else loadFiles([...e.dataTransfer.files],t)});
window.addEventListener('dragover',e=>{if(dtKind(e))e.preventDefault()});window.addEventListener('drop',e=>{if(dtKind(e))e.preventDefault()});

/* ---------- 照片 ---------- */
function shrinkRead(f){return new Promise((ok,no)=>{const r=new FileReader();r.onerror=()=>no(new Error('读取失败'));r.onload=()=>{const im=new Image();im.onerror=()=>no(new Error('浏览器打不开这张图'));im.onload=()=>{const k=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight));if(k===1&&/jpeg|png|webp/.test(f.type)){ok(r.result);return}
  const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL(f.type==='image/png'?'image/png':'image/jpeg',.9))};im.src=r.result};r.readAsDataURL(f)})}
function decodeSrc(src){if(imageCache.has(src))return Promise.resolve(imageCache.get(src));return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{imageCache.set(src,im);ok(im)};im.onerror=()=>no(new Error('图片损坏'));im.src=src})}
async function loadFiles(files,target){
  const ok=[],bad=[];if(!files.length)return;toast('正在读取 '+files.length+' 张照片…');
  for(const f of files){if(/heic|heif/i.test(f.type)||/\.(heic|heif)$/i.test(f.name)){bad.push(f.name+'（HEIC 请先导出为 JPG）');continue}if(!/^image\//.test(f.type)){bad.push(f.name);continue}
    try{const src=await shrinkRead(f);await decodeSrc(src);ok.push({id:uid(),name:f.name.replace(/\.[^.]+$/,''),src})}catch(e){bad.push(f.name)}}
  if(!ok.length){toast('没有可用的图片'+(bad.length?'：'+bad.join('、'):''),true);return}
  remember();st.photos.push(...ok);const q=ok.map(p=>p.id),s=S();
  if(target&&obj(target.id)){target.photoId=q.shift();sel=target.id}
  /* 空照片框和示例照片按顺序换成你的照片；剩下的示例照片清空成占位 */
  s.objects.filter(o=>o.type==='image'&&(!o.photoId||isDemo(o.photoId))).sort((a,b)=>slotNo(a)-slotNo(b)).forEach(o=>{o.photoId=q.length?q.shift():null});
  changed(true);toast('已导入 '+ok.length+' 张照片'+(bad.length?'，'+bad.length+' 张未导入（'+bad.join('、')+'）':'')+'。把照片拖到画布上的框里即可替换。',!!bad.length)}
function addPhotoObject(pid,p){const s=S(),ph=photoById(pid),im=ph&&imageCache.get(ph.src),side=Math.min(s.w,s.h)*.42,asp=im?im.naturalHeight/im.naturalWidth:1,w=asp>1?side/asp:side,hh=w*asp;
  const o=photoObject(pid,(p?p.x:s.w/2)-w/2,(p?p.y:s.h/2)-hh/2,w,hh,'照片');o.custom=true;s.objects.push(o);sel=o.id;return o}
function usePhoto(pid){const o=cur();remember();if(o&&o.type==='image'){o.photoId=pid;toast('已替换照片')}else{const empty=S().objects.filter(o=>o.type==='image'&&(!o.photoId||isDemo(o.photoId))).sort((a,b)=>slotNo(a)-slotNo(b))[0];if(empty){empty.photoId=pid;sel=empty.id;toast('已放进 '+empty.role)}else{addPhotoObject(pid);toast('已把照片放到画布上')}}changed(true)}
function removePhoto(pid){const used=S().objects.filter(o=>o.photoId===pid).length;if(used&&!confirm('这张照片正在画布上使用，移除后那个位置会变成空框。确定移除吗？'))return;remember();st.photos=st.photos.filter(p=>p.id!==pid);S().objects.forEach(o=>{if(o.photoId===pid)o.photoId=null});changed(true)}

/* ---------- 模板、比例、配色 ---------- */
function carryFor(s){const c=collectCarry(s,st.photos.length?st.photos:DEMO);if(st.photos.length)c.photos=c.photos.filter(id=>!isDemo(id));return c}
async function ensureFonts(s){const need=[...new Set(s.objects.filter(o=>o.type==='text').flatMap(textFonts))].filter(f=>{try{return!document.fonts.check('40px "'+f+'"','字')}catch(e){return false}});if(!need.length)return false;await Promise.all(need.map(f=>document.fonts.load('40px "'+f+'"','字Aa').catch(()=>{})));return true}
async function applyTemplate(id){const s=S(),t=TEMPLATES[id];remember();const carry=carryFor(s);let next=buildTemplateScene(id,s.ratio,null,carry);if(await ensureFonts(next))next=buildTemplateScene(id,s.ratio,null,carry);
  const swp=printMap(PALETTES[s.palette],PALETTES[next.palette]);next.print=s.print;remapPrint(next.print,swp);next.objects.forEach(o=>{if(o.print&&o.type==='image')remapPrint(o.print,swp)});st.scene=next;sel=null;crop=false;hint('');changed(true);const need=t.photos-carry.photos.length;
  toast('已换成「'+t.name+'」'+(need>0&&st.photos.length?'，还差 '+need+' 张照片，可以从左侧「照片」拖进来':'，改过的文字和照片都保留了'))}
async function setRatio(r){const s=S();if(s.ratio===r)return;remember();
  if(s.layout){const carry=carryFor(s);let n=buildTemplateScene(s.layout,r,s.palette,carry);if(await ensureFonts(n))n=buildTemplateScene(s.layout,r,s.palette,carry);n.bg=s.bg;n.print=s.print;st.scene=n}
  else{const[W,H]=SIZES[r],fx=W/s.w,fy=H/s.h,f=Math.min(fx,fy);s.objects.forEach(o=>{o.x*=fx;o.y*=fy;if(o.type==='text'){o.w*=fx;o.size=clamp(o.size*f,8,600)}else{o.w*=f;o.h*=f}});Object.assign(s,{ratio:r,w:W,h:H})}
  sel=null;crop=false;changed(true)}
/* 按配色角色换颜色（深→深、强调→强调）；不在旧配色里的颜色（自己挑的）保持不变 */
function colorMap(oldP,newP){const map={};if(oldP&&newP)['bg','ink','accent','muted','soft'].forEach(k=>{if(!(oldP[k].toLowerCase() in map))map[oldP[k].toLowerCase()]=newP[k]});return c=>(typeof c==='string'&&map[c.toLowerCase()])||c}
/* 印刷按深浅对应：旧配色里较深的 → 新配色里较深的，较浅的 → 较浅的，强调色 → 强调色 */
function printMap(oldP,newP){if(!oldP||!newP)return c=>c;const dl=p=>lum(p.bg)>=lum(p.ink)?[p.ink,p.bg]:[p.bg,p.ink],[od,ol]=dl(oldP),[nd,nl]=dl(newP),map={};
  [[od,nd],[ol,nl],[oldP.accent,newP.accent],[oldP.muted,newP.muted],[oldP.soft,newP.soft]].forEach(([a,b])=>{if(!(a.toLowerCase() in map))map[a.toLowerCase()]=b});return c=>(typeof c==='string'&&map[c.toLowerCase()])||c}
function remapPrint(c,sw){if(c){c.inks=c.inks.map(sw);c.paper=sw(c.paper);if(lum(c.paper)<.55)c.paper='#f2eee5'}}
function setPalette(id){const s=S(),nw=PALETTES[id],old=PALETTES[s.palette];remember();
  if(old){const map={};['bg','ink','accent','muted','soft'].forEach(k=>{if(!(old[k].toLowerCase() in map))map[old[k].toLowerCase()]=nw[k]});const sw=c=>(typeof c==='string'&&map[c.toLowerCase()])||c;s.bg=sw(s.bg);const pm=printMap(old,nw),rp=c=>remapPrint(c,pm);rp(s.print);s.objects.forEach(o=>{if(o.color)o.color=sw(o.color);if(o.tint)o.tint=sw(o.tint);if(Array.isArray(o.colors))o.colors=o.colors.map(sw);rp(o.print)})}
  else{s.bg=nw.bg}s.palette=id;changed(true)}
async function relayout(){const s=S();if(!s.layout){toast('这个版面来自旧版项目，请先在「模板」里选一个模板',true);return}if(!confirm('恢复模板原来的位置和字号？文字内容、照片和配色会保留。可以撤销。'))return;remember();const carry=carryFor(s);carry.textStyle={};st.scene=buildTemplateScene(s.layout,s.ratio,s.palette,carry);st.scene.bg=s.bg;st.scene.print=s.print;sel=null;changed(true)}

/* ---------- 对象操作 ---------- */
function addText(){remember();const s=S(),P=PALETTES[s.palette]||PALETTES.paper,o=textObject('双击这里修改文字',s.w*.1,s.h*.45,s.w*.8,Math.min(s.w,s.h)*.06,P.ink,700,'V3 NotoSansSC','left','文字');o.custom=true;s.objects.push(o);sel=o.id;changed(true);const ta=$('iText');if(ta){ta.focus();ta.select()}}
function duplicate(){const o=cur();if(!o)return;remember();const n=JSON.parse(JSON.stringify(o));n.id=uid();n.x+=Math.min(S().w,S().h)*.03;n.y+=Math.min(S().w,S().h)*.03;n.custom=true;delete n.slot;delete n.def;S().objects.push(n);sel=n.id;changed(true)}
function removeSel(){const o=cur();if(!o)return;remember();S().objects=S().objects.filter(q=>q.id!==o.id);sel=null;crop=false;hint('');changed(true)}
function reorder(d){const a=S().objects,o=cur();if(!o)return;const same=a.filter(q=>isBlock(o)?isBlock(q)&&q.lay===o.lay:q.type===o.type&&!isBlock(q)),i=same.indexOf(o),j=i+d;if(j<0||j>=same.length)return;remember();const ai=a.indexOf(o),aj=a.indexOf(same[j]);[a[ai],a[aj]]=[a[aj],a[ai]];changed(true)}

/* ---------- 左侧面板 ---------- */
document.querySelectorAll('#rail button').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
function setTab(t){tab=t;document.querySelectorAll('#rail button').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));document.querySelectorAll('.pane').forEach(p=>p.hidden=p.dataset.pane!==t);refreshPanes();if(t==='tpl')scheduleThumbs(0)}
function refreshPanes(){if(tab==='deco')buildDecoPane();if(tab==='shapes')buildShapePane();if(tab==='photos')buildLib();if(tab==='text')buildTextList();if(tab==='canvas')buildCanvasPane();if(tab==='tpl')markTpl()}
/* 模板 */
$('tplCats').append(...TEMPLATE_CATS.map(([id,n])=>h('button',{class:id===cat?'on':'',onclick:e=>{cat=id;[...$('tplCats').children].forEach(c=>c.classList.toggle('on',c===e.currentTarget));buildTplGrid()}},n)));
const thumbCv={};
function buildTplGrid(){const list=TEMPLATE_LIST.filter(t=>cat==='all'||t.cat===cat);$('tplCount').textContent=list.length+' 个';
  $('tplGrid').replaceChildren(...list.map(t=>{if(!thumbCv[t.id])thumbCv[t.id]=h('canvas');return h('button',{class:'tcard'+(S().layout===t.id?' on':''),'data-id':t.id,title:t.tip,onclick:()=>applyTemplate(t.id)},h('div',{class:'tv'},thumbCv[t.id]),h('div',{class:'tn'},t.name,h('em',{},t.photos?t.photos+' 张图':'纯文字')))}));scheduleThumbs(0)}
function markTpl(){[...$('tplGrid').children].forEach(c=>c.classList.toggle('on',c.dataset.id===S().layout))}
let thumbT=0;
function scheduleThumbs(ms){clearTimeout(thumbT);thumbT=setTimeout(renderThumbs,ms==null?500:ms)}
function renderThumbs(){if(tab!=='tpl'||!thumbsDirty)return;thumbsDirty=false;const s=S(),carry=collectCarry(s,allPhotos()),d=window.devicePixelRatio||1;
  const cards=[...$('tplGrid').children];let i=0;
  (function step(){const t0=performance.now();while(i<cards.length&&performance.now()-t0<24){const id=cards[i++].dataset.id,t=TEMPLATES[id],sc=buildTemplateScene(id,s.ratio,null,carry),cv=thumbCv[id],tw=Math.round(cv.parentNode.clientWidth||130);
    cv.width=Math.round(tw*d);cv.height=Math.round(tw*d*sc.h/sc.w);const g=cv.getContext('2d');g.setTransform(cv.width/sc.w,0,0,cv.width/sc.w,0,0);paintScene(g,sc,allPhotos())}if(i<cards.length)requestAnimationFrame(step)})()}
/* 照片库 */
$('drop').onclick=()=>$('file').click();$('file').onchange=e=>{const f=[...e.target.files];e.target.value='';loadFiles(f)};
['dragenter','dragover'].forEach(n=>$('drop').addEventListener(n,e=>{if(dtKind(e)==='file'){e.preventDefault();$('drop').classList.add('on')}}));
['dragleave','drop'].forEach(n=>$('drop').addEventListener(n,()=>$('drop').classList.remove('on')));
$('drop').addEventListener('drop',e=>{if(dtKind(e)!=='file')return;e.preventDefault();loadFiles([...e.dataTransfer.files])});
function buildLib(){const used=new Set(S().objects.map(o=>o.photoId));$('libCount').textContent=st.photos.length?st.photos.length+' 张':'';
  $('lib').replaceChildren(...st.photos.map(p=>h('div',{class:'it'+(used.has(p.id)?' used':''),draggable:true,title:p.name+'（点一下放进画布，或拖到某个照片框）',
    ondragstart:e=>{e.dataTransfer.setData('application/x-poster-photo',p.id);e.dataTransfer.effectAllowed='copy'},onclick:()=>usePhoto(p.id)},
    h('img',{src:p.src,alt:p.name}),h('button',{class:'x',title:'从素材里移除',onclick:e=>{e.stopPropagation();removePhoto(p.id)}},'×'))));
  $('libNote').innerHTML=st.photos.length?'<span style="color:var(--acc)">●</span> 表示正在画布上使用。点一下照片：选中了照片框就替换它，否则放进下一个空位。':'现在画布上是程序生成的<b>示例风景</b>。导入你的照片后，会按顺序自动替换。照片只在你的浏览器里处理，不会上传。'}
/* 文字 */
function buildTextList(){const items=S().objects.filter(o=>o.type==='text').sort((a,b)=>a.y-b.y);
  $('tlist').replaceChildren(...items.map(o=>{const ta=h('textarea',{value:o.text,rows:Math.min(5,Math.max(1,o.text.split('\n').length)),'data-id':o.id,
    onfocus:()=>{if(sel!==o.id){sel=o.id;buildInspector();render()}},oninput:()=>{beginEdit('t'+o.id);o.text=ta.value;render();const it=$('iText');if(it&&sel===o.id)it.value=ta.value},onchange:()=>{endEdit();changed(false)}});
    CardMd.bindKeys(ta);return h('div',{},h('label',{},o.role+(o.vertical?'（竖排，每行一个字）':'')),ta)}));
  if(!items.length)$('tlist').append(h('p',{class:'note'},'这个画面还没有文字。'))}
$('addText').onclick=addText;

/* 画布 */
function buildCanvasPane(){const s=S();
  $('ratios').replaceChildren(...Object.keys(SIZES).map(r=>{const[W,H]=SIZES[r],k=28/Math.max(W,H);return h('button',{class:s.ratio===r?'on':'',onclick:()=>setRatio(r)},h('i',{style:`width:${W*k}px;height:${H*k}px`}),RATIO_LABEL[r])}));
  const palBtn=([id,p])=>h('button',{class:s.palette===id?'on':'',onclick:()=>setPalette(id),title:p.name},h('div',{class:'sw',style:'background:'+p.bg},h('span',{style:'background:'+p.ink}),h('span',{style:'background:'+p.accent})),p.name);
  $('pals').replaceChildren(...PALETTE_GROUPS.flatMap(([g,ids])=>[h('div',{class:'pgh'},g),...ids.map(id=>palBtn([id,PALETTES[id]]))]));
  $('bg').value=HEX.test(s.bg)?s.bg:'#ffffff';$('scenePrint').replaceChildren(printControls(()=>S().print,v=>{S().print=v},'scene'))}
$('bg').oninput=()=>{beginEdit('bg');S().bg=$('bg').value;render()};$('bg').onchange=()=>{endEdit();changed(false)};
$('relayout').onclick=relayout;

/* ---------- 右侧属性栏 ---------- */
function row(label,ctl,val){return h('div',{class:'row'},h('div',{class:'rl'},label,val?h('b',{},val):null),ctl)}
function range(key,min,max,step,get,set,fmt){const b=h('b',{},fmt(get()));const r=h('input',{type:'range',min,max,step,value:get(),oninput:()=>{beginEdit(key);set(+r.value);b.textContent=fmt(+r.value);render()},onchange:()=>{endEdit();changed(false)}});r.dataset.live=key;return{el:r,val:b}}
function rangeRow(label,...a){const r=range(...a);return h('div',{class:'row'},h('div',{class:'rl'},label,r.val),r.el)}
function seg(items,value,on){return h('div',{class:'seg'},...items.map(([v,lab,ttl])=>{const b=h('button',{class:v===value?'on':'',title:ttl||'',onclick:()=>on(v)});if(typeof lab==='string'&&lab.startsWith('<svg'))b.innerHTML=lab;else b.textContent=lab;return b}))}
function numBox(label,key,get,set){const i=h('input',{type:'number',value:Math.round(get()),oninput:()=>{const v=+i.value;if(!Number.isFinite(v))return;beginEdit(key);set(v);render()},onchange:()=>{endEdit();changed(false)}});i.dataset.num=key;return h('div',{},h('label',{},label),i)}
function headActions(){return[h('button',{title:'上移一层',html:ICON.up,onclick:()=>reorder(1)}),h('button',{title:'下移一层',html:ICON.down,onclick:()=>reorder(-1)}),h('button',{title:'复制 (Ctrl+D)',html:ICON.copy,onclick:duplicate}),h('button',{class:'del',title:'删除 (Delete)',html:ICON.del,onclick:removeSel})]}
function buildInspector(){const I=$('insp'),o=cur();I.replaceChildren();if(!o){emptyInspector(I);return}if(o.type==='text')textInspector(I,o);else if(isDeco(o))decoInspector(I,o);else if(isBlock(o))blockInspector(I,o);else imageInspector(I,o)}
function emptyInspector(I){const s=S(),t=TEMPLATES[s.layout];
  I.append(h('div',{class:'ih'},h('h2',{},t?t.name:'自定义版面')));
  if(t)I.append(h('div',{class:'tip'},t.tip));
  I.append(h('div',{class:'sub'},'画面里的内容'),h('div',{class:'layers'},...paintOrder(s.objects).filter(o=>o.type!=='shape'||isDeco(o)||isBlock(o)).reverse().map(o=>{const p=o.type==='image'&&photoById(o.photoId);
    return h('button',{onclick:()=>{sel=o.id;crop=false;changed(true)},onmouseenter:()=>{hover=o.id;drawOverlay()},onmouseleave:()=>{hover=null;drawOverlay()}},h('span',{class:'k'},p?h('img',{src:p.src}):isDeco(o)?motifThumb(o.motif,o.colors,30):isBlock(o)?blockThumb(o.kind,30,o.color):(o.type==='image'?'▢':'字')),h('span',{class:'t'},h('b',{},o.role||'对象'),h('span',{},o.type==='text'?o.text.replace(/\s+/g,' ').slice(0,24):isDeco(o)?'装饰':isBlock(o)?'形状 · '+(BLOCK_LAYERS.find(l=>l[0]===o.lay)||[0,''])[1]:(p?p.name:'空照片框'))))})));
  I.append(h('div',{class:'sub'},'快捷操作'),h('div',{class:'keys',html:'<span>拖动</span><span>移动，自动对齐（按住 Alt 不吸附）</span><span>双击文字</span><span>直接改字</span><span>双击照片</span><span>调整取景</span><span><kbd>←↑→↓</kbd></span><span>微调，Shift 每次 10</span><span><kbd>Ctrl</kbd> <kbd>D</kbd></span><span>复制</span><span><kbd>Delete</kbd></span><span>删除</span><span><kbd>Ctrl</kbd> <kbd>Z</kbd></span><span>撤销</span>'}))}
function pal(){return PALETTES[S().palette]||PALETTES.paper}
function textInspector(I,o){const P=pal(),ch=(k,v)=>{remember();o[k]=v;o.styled=true;changed(true)};
  I.append(h('div',{class:'ih'},h('span',{class:'tag'},'文字'),h('h2',{},o.role||'文字'),...headActions()));
  const ta=h('textarea',{id:'iText',value:o.text,rows:Math.min(7,Math.max(2,o.text.split('\n').length)),oninput:()=>{beginEdit('it'+o.id);o.text=ta.value;render();const t2=document.querySelector('#tlist textarea[data-id="'+o.id+'"]');if(t2)t2.value=ta.value},onchange:()=>{endEdit();changed(false)}});CardMd.bindKeys(ta);
  I.append(row(o.vertical?'内容（竖排：每行一个字）':'内容',ta));
  I.append(h('div',{class:'row'},h('button',{class:'toggle',title:'也可以直接双击画布上的文字',onclick:()=>startTextEdit(o)},'在画布上编辑 · 选字改样式（双击文字）')));
  if(/<span/i.test(o.text))I.append(h('p',{class:'note',style:'margin:-6px 0 12px'},'这段文字里有局部样式（<span …> 标记）。在画布上编辑最直观；在这里改时别删掉标记。'));
  const fg={};FONT_LIST.forEach(f=>(fg[f[2]]=fg[f[2]]||[]).push(f));
  const fs=h('select',{onchange:()=>{if(fs.value==='__lf'){fs.value=o.font;LocalFonts.openManager({onAdd:e=>{remember();o.font=e.family;o.styled=true;changed(true)}});return}remember();o.font=fs.value;o.styled=true;document.fonts.load('40px "'+fs.value+'"','字Aa').then(()=>changed(true))}},...Object.keys(fg).map(g=>h('optgroup',{label:g},...fg[g].map(f=>h('option',{value:f[0],selected:o.font===f[0]},f[1])))),
    h('optgroup',{label:'本机字体'},h('option',{value:'__lf'},'＋ 导入 / 管理本机字体…')));
  if(isLocalFont(o.font)&&!FONT_OK.includes(o.font))I.append(h('p',{class:'note',style:'margin:-6px 0 12px'},'这段文字用的本机字体不在这台电脑上，暂时用默认字体显示。'));
  I.append(row('字体',fs));
  I.lastChild.append(h('button',{type:'button',class:'lfbtn',title:'导入自己电脑上的字体文件（TTF / OTF / WOFF），只存在这个浏览器里，不上传',onclick:()=>LocalFonts.openManager({onAdd:e=>{remember();o.font=e.family;o.styled=true;changed(true)}})},'＋ 导入本机字体'+(LocalFonts.list().length?'（已有 '+LocalFonts.list().length+' 款）':'')));
  I.append(rangeRow('字号','size'+o.id,8,600,1,()=>Math.round(o.size),v=>o.size=v,v=>Math.round(v)+' px'));
  I.append(row('粗细',seg([[400,'常规'],[600,'中粗'],[700,'粗'],[900,'特粗']],o.weight,v=>ch('weight',v))));
  I.append(row('对齐',seg([['left',ICON.al,'左对齐'],['center',ICON.ac,'居中'],['right',ICON.ar,'右对齐']],o.align,v=>ch('align',v))));
  const cols=[...new Set([P.ink,P.accent,P.muted,P.bg,'#ffffff','#1a1a18'])],ci=h('input',{type:'color',value:HEX.test(o.color)?o.color:'#000000',title:'自定义颜色',oninput:()=>{beginEdit('c'+o.id);o.color=ci.value;o.styled=true;render()},onchange:()=>{endEdit();changed(true)}});
  I.append(row('颜色',h('div',{class:'swatches'},...cols.map(c=>h('button',{class:o.color.toLowerCase()===c.toLowerCase()?'on':'',style:'background:'+c,title:c,onclick:()=>ch('color',c)})),ci)));
  I.append(rangeRow('行距','lh'+o.id,.8,2.5,.05,()=>o.lineHeight||1.25,v=>{o.lineHeight=v;o.styled=true},v=>v.toFixed(2)));
  I.append(rangeRow('字距','ls'+o.id,-.1,1,.01,()=>o.ls||0,v=>{o.ls=Math.abs(v)<.005?0:v;o.styled=true},v=>(v>0?'+':'')+v.toFixed(2)+' 字'));
  I.append(row('排列',seg([['h','横排'],['v','竖排']],o.vertical?'v':'h',v=>{if((v==='v')===!!o.vertical)return;remember();toggleVertical(o);changed(true)})));
  const sc=h('input',{type:'color',value:HEX.test(o.stroke)?o.stroke:(luminance(o.color)>.5?'#1a1a18':'#ffffff'),title:'描边颜色',oninput:()=>{beginEdit('sc'+o.id);o.stroke=sc.value;if(!o.strokeW)o.strokeW=.04;o.styled=true;render()},onchange:()=>{endEdit();changed(true)}});
  I.append(row('描边',h('div',{class:'swatches'},h('button',{class:!o.strokeW?'on':'',title:'无描边',style:'background:linear-gradient(135deg,#fff 45%,#d9472b 45%,#d9472b 55%,#fff 55%)',onclick:()=>{remember();o.strokeW=0;changed(true)}}),...[...new Set([P.bg,'#ffffff','#1a1a18',P.accent])].map(c=>h('button',{class:o.strokeW&&o.stroke&&o.stroke.toLowerCase()===c.toLowerCase()?'on':'',style:'background:'+c,title:c,onclick:()=>{remember();o.stroke=c;if(!o.strokeW)o.strokeW=.04;o.styled=true;changed(true)}})),sc)));
  if(o.strokeW)I.append(rangeRow('描边粗细','sw'+o.id,.01,.2,.005,()=>o.strokeW,v=>{o.strokeW=v;o.styled=true},v=>Math.round(v*100)+'%'));
  I.append(row('阴影',seg([['','无'],...Object.entries(SHADOWS).map(([k,v])=>[k,v.n])],o.shadow||'',v=>{remember();if(v)o.shadow=v;else delete o.shadow;o.styled=true;changed(true)})));
  if(o.shadow){const shc=h('input',{type:'color',value:HEX.test(o.shadowColor)?o.shadowColor:(o.shadow==='glow'?'#ffffff':'#000000'),oninput:()=>{beginEdit('shc'+o.id);o.shadowColor=shc.value;render()},onchange:()=>{endEdit();changed(true)}});
    I.append(row('阴影颜色',h('div',{class:'swatches'},...[...new Set(['#000000','#ffffff',P.accent,P.ink])].map(c=>h('button',{class:(o.shadowColor||'').toLowerCase()===c.toLowerCase()?'on':'',style:'background:'+c,onclick:()=>{remember();o.shadowColor=c;changed(true)}})),shc)))}
  I.append(rangeRow('不透明度','op'+o.id,10,100,1,()=>Math.round((o.opacity==null?1:o.opacity)*100),v=>o.opacity=v/100,v=>Math.round(v)+'%'));
  I.append(h('details',{class:'more'},h('summary',{},'位置与文字框宽度'),h('div',{class:'in grid3'},numBox('X','x'+o.id,()=>o.x,v=>o.x=v),numBox('Y','y'+o.id,()=>o.y,v=>o.y=v),numBox('宽','w'+o.id,()=>o.w,v=>o.w=Math.max(40,v)))))}
function imageInspector(I,o){const p=photoById(o.photoId);
  I.append(h('div',{class:'ih'},h('span',{class:'tag'},'照片'),h('h2',{},o.role||'照片'),...headActions()));
  I.append(row('换一张',h('div',{class:'strip'},h('button',{class:'imp',title:'导入新照片放进这个框',onclick:()=>{$('file1').onchange=e=>{const f=[...e.target.files];e.target.value='';loadFiles(f,o)};$('file1').click()}},'＋'),
    ...st.photos.map(q=>h('button',{class:q.id===o.photoId?'on':'',title:q.name,onclick:()=>{remember();o.photoId=q.id;changed(true)}},h('img',{src:q.src}))))));
  if(!st.photos.length)I.append(h('p',{class:'note',style:'margin:-6px 0 14px'},'点「＋」导入照片，或把文件直接拖到这个框上。'));
  I.append(h('div',{class:'row'},h('button',{class:'toggle'+(crop?' on':''),onclick:toggleCrop},crop?'完成取景':'调整取景（拖动照片内部）')));
  I.append(row('显示',seg([['cover','填满'],['contain','完整']],o.fit||'cover',v=>{remember();o.fit=v;changed(true)})));
  I.append(rangeRow('放大','zoom'+o.id,1,5,.01,()=>o.zoom||1,v=>o.zoom=v,v=>v.toFixed(2)+'×'));
  I.append(row('外框形状',seg([['free','自由'],['square','方'],['landscape','横'],['portrait','竖'],['circle','圆'],['diamond','菱'],['heart','心'],['arch','拱']],inferOuterShape(o),v=>{remember();applyOuterShape(o,v);changed(true)})));
  if(!['circle','diamond','heart','arch'].includes(o.clip))I.append(row('边框',h('div',{class:'frames'},...FRAMES.map(([k,n])=>h('button',{class:frameOk(o.frame)===k?'on':'',onclick:()=>{remember();o.frame=k;changed(true)}},n.replace('＋','+'))))));
  const fl=h('div',{class:'filters'},...FILTERS.map(([k,n])=>{const c=h('canvas',{width:96,height:96});drawFilterThumb(c,o,k,p);return h('button',{class:(o.filter||'none')===k?'on':'',onclick:()=>{remember();o.filter=k;changed(true)}},c,n)}));
  I.append(row('滤镜',fl));
  if(o.filter&&o.filter!=='none')I.append(rangeRow('滤镜强度','fa'+o.id,0,100,1,()=>o.filterAmount==null?100:o.filterAmount,v=>o.filterAmount=v,v=>Math.round(v)+'%'));
  const P=pal(),tc=h('input',{type:'color',value:o.tint||P.accent,oninput:()=>{beginEdit('tc'+o.id);o.tint=tc.value;render()},onchange:()=>{endEdit();changed(true)}});
  I.append(row('叠色',h('div',{class:'swatches'},h('button',{class:!o.tint?'on':'',style:'background:linear-gradient(135deg,#fff 45%,#d33 46%,#d33 54%,#fff 55%)',title:'不叠色',onclick:()=>{remember();o.tint=null;changed(true)}}),
    ...[...new Set([P.accent,P.ink,P.bg,'#2c64c9','#c8432b'])].map(c=>h('button',{class:o.tint&&o.tint.toLowerCase()===c.toLowerCase()?'on':'',style:'background:'+c,onclick:()=>{remember();o.tint=c;if(!o.blend||o.blend==='source-over')o.blend='multiply';changed(true)}})),tc)));
  if(o.tint)I.append(row('叠色方式',seg([['multiply','正片叠底'],['screen','滤色'],['overlay','叠加'],['source-over','半透明']],o.blend||'multiply',v=>{remember();o.blend=v;changed(true)})));
  I.append(h('div',{class:'sub'},'印刷'),printControls(()=>o.print,v=>{o.print=v},'photo'));
  I.append(rangeRow('旋转','rot'+o.id,-45,45,1,()=>Math.round(o.rot||0),v=>o.rot=v,v=>Math.round(v)+'°'));
  I.append(h('details',{class:'more'},h('summary',{},'位置与尺寸'),h('div',{class:'in grid2'},numBox('X','x'+o.id,()=>o.x,v=>o.x=v),numBox('Y','y'+o.id,()=>o.y,v=>o.y=v),numBox('宽','w'+o.id,()=>o.w,v=>o.w=Math.max(40,v)),numBox('高','h'+o.id,()=>o.h,v=>o.h=Math.max(40,v))),
    h('button',{class:'toggle',style:'margin-top:10px',onclick:()=>{remember();Object.assign(o,{fit:'cover',zoom:1,panX:0,panY:0,filter:'none',filterAmount:100,tint:null,blend:'source-over',rot:0});delete o.print;changed(true)}},'重置取景、滤镜、叠色与印刷')))}
function drawFilterThumb(c,o,k,p){const g=c.getContext('2d'),im=p&&imageCache.get(p.src);if(!im){g.fillStyle='#d9d5cc';g.fillRect(0,0,96,96);return}const s=Math.max(96/im.naturalWidth,96/im.naturalHeight),w=im.naturalWidth*s,hh=im.naturalHeight*s;g.filter=filterCss(k,100);g.drawImage(im,(96-w)/2,(96-hh)/2,w,hh);g.filter='none'}
/* ---------- 装饰图案 ---------- */
const motifThumbCache={};
function motifThumb(kind,colors,size){const m=MOTIFS[kind];if(!m)return '';const key=kind+(colors||[]).join()+size,d=window.devicePixelRatio||1;
  const cv=h('canvas',{width:Math.round(size*d),height:Math.round(size*d)});cv.style.width=cv.style.height=size+'px';const g=cv.getContext('2d'),ar=m.ar,w=ar>=1?size*.86:size*.86*ar,hh=w/ar;
  g.scale(d,d);const cs=colors||m.colors;if(cs.every(c=>lum(c)>.82)){g.fillStyle='#3a4a42';g.beginPath();g.roundRect?g.roundRect(2,2,size-4,size-4,size*.18):g.rect(2,2,size-4,size-4);g.fill()}
  drawMotif(g,{motif:kind,x:(size-w)/2,y:(size-hh)/2,w,h:hh,colors:cs,seed:7});return cv}
function addMotif(kind,p){const s=S(),m=MOTIFS[kind],w=Math.min(s.w,s.h)*(m.ar>2?.6:.26),hh=w/m.ar;remember();
  const o={id:uid(),type:'shape',shape:'motif',motif:kind,role:m.name,x:(p?p.x:s.w/2)-w/2,y:(p?p.y:s.h/2)-hh/2,w,h:hh,colors:m.colors.slice(),opacity:1,rot:0,seed:(Math.random()*1e6)|0,overlay:true,deco:true,custom:true};
  s.objects.push(o);sel=o.id;changed(true);toast('已添加「'+m.name+'」，拖动摆放，四角缩放')}
function buildDecoPane(){if($('decoGroups').childElementCount)return;
  $('decoGroups').replaceChildren(...MOTIF_GROUPS.flatMap(([g,keys])=>[h('div',{class:'sub'},g),h('div',{class:'decos'},...keys.map(k=>h('button',{title:MOTIFS[k].name+'（点一下加到画面中间，或拖到画布上）',draggable:true,
    ondragstart:e=>{e.dataTransfer.setData('application/x-poster-motif',k);e.dataTransfer.effectAllowed='copy'},onclick:()=>addMotif(k)},motifThumb(k,null,56),h('span',{},MOTIFS[k].name))))]))}
function decoInspector(I,o){const P=pal(),m=MOTIFS[o.motif];
  I.append(h('div',{class:'ih'},h('span',{class:'tag'},'装饰'),h('h2',{},m?m.name:'装饰'),...headActions()));
  const cand=[...new Set([P.ink,P.accent,P.bg,P.muted,'#ffffff','#d8352a','#e9bd5c','#2f6b45','#f07a8a','#5cb8c9','#f5b83d'].map(c=>c.toLowerCase()))];
  (o.colors&&o.colors.length?o.colors:m.colors.slice()).forEach((col,i)=>{if(!o.colors||!o.colors.length)o.colors=m.colors.slice();
    const ci=h('input',{type:'color',value:HEX.test(o.colors[i])?o.colors[i]:'#000000',oninput:()=>{beginEdit('mc'+i+o.id);o.colors[i]=ci.value;render()},onchange:()=>{endEdit();changed(true)}});
    I.append(row(m.colors.length>1?'颜色 '+(i+1):'颜色',h('div',{class:'swatches'},...cand.slice(0,9).map(c=>h('button',{class:(o.colors[i]||'').toLowerCase()===c?'on':'',style:'background:'+c,onclick:()=>{remember();o.colors[i]=c;changed(true)}})),ci)))});
  I.append(rangeRow('不透明度','mop'+o.id,10,100,1,()=>Math.round((o.opacity==null?1:o.opacity)*100),v=>o.opacity=v/100,v=>Math.round(v)+'%'));
  I.append(rangeRow('旋转','mrot'+o.id,-180,180,1,()=>Math.round(o.rot||0),v=>o.rot=v,v=>Math.round(v)+'°'));
  I.append(h('div',{class:'row'},h('button',{class:'toggle',onclick:()=>{remember();o.seed=(Math.random()*1e6)|0;changed(true)}},'换一种随机排布')));
  I.append(h('details',{class:'more'},h('summary',{},'位置与尺寸'),h('div',{class:'in grid3'},numBox('X','x'+o.id,()=>o.x,v=>o.x=v),numBox('Y','y'+o.id,()=>o.y,v=>o.y=v),numBox('宽','w'+o.id,()=>o.w,v=>{const k=Math.max(20,v)/o.w;o.w*=k;o.h*=k}))))}
/* ---------- 印刷效果控件（照片和整张共用） ---------- */
function printControls(get,set,kind){
  const cfg=get(),P=pal(),box=h('div',{class:'printbox'});
  box.append(row(kind==='scene'?'整张印刷':'印刷效果',seg([['off','关'],['mono','单色'],['duo','双色'],['tri','三色'],['news','报纸']],cfg&&cfg.on?cfg.preset:'off',v=>{remember();
    set(v==='off'?undefined:Object.assign(printDefaults(v,P,kind==='photo'),cfg&&cfg.preset===v?{}:{}));changed(true)})));
  if(!cfg||!cfg.on){box.append(h('p',{class:'note',style:'margin:-6px 0 14px'},kind==='scene'?'把整张海报做成网点印刷的质感，文字和色块也会一起印。':'只把这张照片做成网点印刷，文字和其他部分不受影响。'));return box}
  const k=cfg.inks.length,cand=[...new Set([P.ink,P.accent,P.bg,P.muted,...PRINT_RISO,'#1a1a18'].map(c=>c.toLowerCase()))];
  cfg.inks.forEach((ink,i)=>{const ci=h('input',{type:'color',value:ink,title:'自定义油墨颜色',oninput:()=>{beginEdit('ink'+i);cfg.inks[i]=ci.value;render()},onchange:()=>{endEdit();changed(true)}});
    box.append(row(k>1?'油墨 '+(i+1)+(i===0?'（暗部）':''):'油墨',h('div',{class:'swatches'},...cand.filter(c=>c!==cfg.paper.toLowerCase()).slice(0,8).map(c=>h('button',{class:ink.toLowerCase()===c?'on':'',style:'background:'+c,title:c,onclick:()=>{remember();cfg.inks[i]=c;changed(true)}})),ci)))});
  const pc=h('input',{type:'color',value:cfg.paper,title:'自定义纸色',oninput:()=>{beginEdit('paper');cfg.paper=pc.value;render()},onchange:()=>{endEdit();changed(true)}});
  box.append(row('纸色',h('div',{class:'swatches'},...[...new Set([P.bg,P.ink,'#f2eee5','#ffffff','#e8e2d4','#f6e7d3'].map(c=>c.toLowerCase()))].filter(c=>lum(c)>.55).map(c=>h('button',{class:cfg.paper.toLowerCase()===c?'on':'',style:'background:'+c,title:c,onclick:()=>{remember();cfg.paper=c;changed(true)}})),pc)));
  const R=(lab,key,min,max,fmt)=>rangeRow(lab,'pr'+key+kind,min,max,1,()=>cfg[key],v=>cfg[key]=v,fmt);
  box.append(R('网点大小','dot',1,10,v=>v+''),R('浓淡','tone',-50,50,v=>(v>0?'+':'')+v),R('套印错位','misreg',0,10,v=>v+''),R('墨斑与纸纹','grain',0,10,v=>v+''));
  if(kind==='scene')box.append(h('label',{class:'chk'},h('input',{type:'checkbox',checked:cfg.keepText,onchange:e=>{remember();cfg.keepText=e.target.checked;changed(true)}}),'文字不加网点（更清晰）'));
  box.append(h('details',{class:'more'},h('summary',{},'网点角度 · 换一种错位'),h('div',{class:'in'},...cfg.inks.map((_,i)=>rangeRow('油墨 '+(i+1)+' 角度','ang'+i+kind,0,90,1,()=>cfg.angles[i],v=>cfg.angles[i]=v,v=>v+'°')),
    h('button',{class:'toggle',onclick:()=>{remember();cfg.seed=(Math.random()*1e6)|0;changed(true)}},'换一种错位和墨斑'))));
  return box;
}
/* 拖动时只刷新数值，不重建面板 */
function liveInspector(){const o=cur();if(!o)return;document.querySelectorAll('#insp [data-num]').forEach(i=>{if(document.activeElement===i)return;const k=i.dataset.num[0];const v={x:o.x,y:o.y,w:o.w,h:o.h}[k];if(v!=null)i.value=Math.round(v)});
  const z=document.querySelector('#insp [data-live^="zoom"]');if(z&&o.type==='image'){z.value=o.zoom||1;z.previousSibling.querySelector('b').textContent=(o.zoom||1).toFixed(2)+'×'}
  const sz=document.querySelector('#insp [data-live^="size"]');if(sz&&o.type==='text'){sz.value=Math.round(o.size);sz.previousSibling.querySelector('b').textContent=Math.round(o.size)+' px'}}

/* ---------- 键盘 ---------- */
document.addEventListener('keydown',e=>{const tag=e.target.tagName,typing=/INPUT|TEXTAREA|SELECT/.test(tag)||e.target.isContentEditable,mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(mod&&k==='s'){e.preventDefault();saveProject();return}if(mod&&k==='o'){e.preventDefault();$('projectFile').click();return}
  if(typing)return;
  if(mod&&k==='z'){e.preventDefault();e.shiftKey?redo():undo();return}if(mod&&k==='y'){e.preventDefault();redo();return}
  if(mod&&k==='d'){e.preventDefault();duplicate();return}
  if(e.key==='Escape'){if(crop){crop=false;hint('');buildInspector();render()}else if(sel){sel=null;changed(true)}return}
  const o=cur();if(!o)return;
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSel();return}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();beginEdit('nudge');const step=e.shiftKey?10:1;o.x+=d[0]*step;o.y+=d[1]*step;render();liveInspector();clearTimeout(nudgeT);nudgeT=setTimeout(()=>{endEdit();changed(false)},500)}});
let nudgeT=0;
$('undo').onclick=undo;$('redo').onclick=redo;

/* ---------- 文件：保存 / 打开 / 导出 / 新建 ---------- */
function stamp(){const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())}
function download(blob,name){const a=h('a',{href:URL.createObjectURL(blob),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
function projectData(){const used=new Set(S().objects.map(o=>o.photoId));return{app:'poster',version:9,photos:st.photos.concat(DEMO.filter(p=>used.has(p.id))),scenes:{poster:S()}}}
function saveProject(){$('fileMenu').open=false;download(new Blob([JSON.stringify(projectData())],{type:'application/json'}),'poster-'+stamp()+'.json');toast('项目文件已保存（含照片），以后用「文件 → 打开项目」继续编辑')}
async function openProject(f){try{const v=validateProject(JSON.parse(await f.text()));for(const p of v.photos)await decodeSrc(p.src);
  remember();st.photos=v.photos.filter(p=>!isDemo(p.id));st.scene=v.scene;sel=null;crop=false;changed(true);
  toast(v.fromOld?'已打开旧版项目。在左侧「模板」里点一个新模板，文字和照片会自动带过去。':'项目已打开')}catch(err){toast('打不开这个文件：'+(err.message||err),true)}}
$('projectFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openProject(f)};
async function exportImage(type){$('fileMenu').open=false;const s=S(),empty=s.objects.filter(o=>o.type==='image'&&!o.hidden&&!photoById(o.photoId)).length;
  if(empty&&!confirm('还有 '+empty+' 个照片框是空的，导出后会是灰色占位。仍然导出吗？'))return;
  await Promise.all([...new Set(s.objects.filter(o=>o.type==='text').flatMap(textFonts))].map(f=>document.fonts.load('40px "'+f+'"','字Aa').catch(()=>{})));
  const c=document.createElement('canvas');c.width=s.w;c.height=s.h;paintScene(c.getContext('2d'),s,allPhotos());
  const jpg=type==='jpg';c.toBlob(b=>{if(!b){toast('导出失败，请减少照片后再试',true);return}download(b,'poster-'+stamp()+(jpg?'.jpg':'.png'));toast('已导出 '+s.w+'×'+s.h+(jpg?' JPG':' PNG'))},jpg?'image/jpeg':'image/png',.92)}
/* 复制到剪贴板（V9.5）：小 / 中 / 原尺寸，和写信 Letter 一样 */
const COPY_SIZES=[['s','小图',1080,'发微信、聊天'],['m','中图',1600,'清楚，适合文档'],['l','原尺寸',0,'最清楚']];
let copySize='m';try{copySize=localStorage.getItem('poster-copy-size')||'m'}catch(e){}
function copyDims(k){const s=S(),cs=COPY_SIZES.find(c=>c[0]===k)||COPY_SIZES[1],long=Math.max(s.w,s.h),r=cs[2]?Math.min(1,cs[2]/long):1;return{w:Math.round(s.w*r),h:Math.round(s.h*r),r}}
function buildCopyPop(){$('copyPop').replaceChildren(...COPY_SIZES.map(([k,n,_,d])=>{const m=copyDims(k);return h('button',{class:k===copySize?'cur':'',onclick:()=>copyImage(k)},n,h('span',{},m.w+'×'+m.h+' · '+d))}))}
$('copyMenu').addEventListener('toggle',()=>{if($('copyMenu').open){$('fileMenu').open=false;buildCopyPop()}});
document.addEventListener('click',e=>{const m=$('copyMenu');if(m.open&&!m.contains(e.target))m.open=false});
async function copyImage(k){$('copyMenu').open=false;copySize=k;try{localStorage.setItem('poster-copy-size',k)}catch(e){}
  if(!navigator.clipboard||!window.ClipboardItem){toast('这个浏览器不支持把图片放进剪贴板，请用「导出 PNG」',true);return}
  const s=S(),d=copyDims(k);
  const make=(async()=>{await Promise.all([...new Set(s.objects.filter(o=>o.type==='text').flatMap(textFonts))].map(f=>document.fonts.load('40px "'+f+'"','字Aa').catch(()=>{})));
    const c=document.createElement('canvas');c.width=d.w;c.height=d.h;const g=c.getContext('2d');g.scale(d.w/s.w,d.h/s.h);paintScene(g,s,allPhotos());
    return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('blob')),'image/png'))})();
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':make})]);toast('已复制 '+d.w+'×'+d.h+'，可以直接粘贴（Ctrl+V / ⌘V）')}
  catch(e){toast('复制没成功：浏览器可能没给剪贴板权限，请用「导出 PNG」',true)}}
$('export').onclick=()=>exportImage('png');$('mPng2').onclick=()=>exportImage('png');$('mJpg').onclick=()=>exportImage('jpg');
/* 重新开始（V9.8）：清空文字、上传的照片、形状、装饰，回到初始模板；不能撤销 */
$('restart').onclick=()=>{if(!confirm('重新开始？\n\n会清空所有文字、上传的照片、形状和装饰，回到初始模板和示例照片。\n这一步不能撤销。需要的话先用「文件 → 保存项目文件」存一份。'))return;
  if(TE.o)finishTextEdit();st.photos=[];st.scene=buildTemplateScene('hero',S().ratio,null,{photos:DEMO.map(p=>p.id)});
  hist.length=0;fut.length=0;sel=null;crop=false;hover=null;syncHistory();setTab('tpl');changed(true);toast('已重新开始')};
$('mSave').onclick=saveProject;$('mOpen').onclick=()=>{$('fileMenu').open=false;$('projectFile').click()};
$('mNew').onclick=()=>{$('fileMenu').open=false;if(!confirm('新建一张海报？当前画面会被替换（可以撤销），照片素材保留。'))return;remember();st.scene=buildTemplateScene('hero',S().ratio,null,{photos:(st.photos.length?st.photos:DEMO).map(p=>p.id)});sel=null;changed(true)};
document.addEventListener('click',e=>{const m=$('fileMenu');if(m.open&&!m.contains(e.target))m.open=false});
$('fileMenu').addEventListener('toggle',()=>{if($('fileMenu').open)$('copyMenu').open=false});

/* ---------- 自动保存（IndexedDB，只存在本机浏览器里） ---------- */
const DB={db:null,open(){if(this.db)return Promise.resolve(this.db);return new Promise((ok,no)=>{const r=indexedDB.open('poster-v9',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{this.db=r.result;ok(r.result)};r.onerror=()=>no(r.error)})},
  async put(v){const db=await this.open();return new Promise((ok,no)=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(v,'doc');t.oncomplete=ok;t.onerror=()=>no(t.error);t.onabort=()=>no(t.error)})},
  async get(){const db=await this.open();return new Promise((ok,no)=>{const r=db.transaction('kv').objectStore('kv').get('doc');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}};
let saveT=0,savePending=false,saveBroken=false;
function scheduleSave(){savePending=true;$('saveState').textContent='保存中…';$('saveState').className='';clearTimeout(saveT);saveT=setTimeout(async()=>{try{await DB.put(projectData());savePending=false;saveBroken=false;$('saveState').textContent='已自动保存'}catch(e){saveBroken=true;$('saveState').textContent='自动保存失败，请用「文件 → 保存项目」';$('saveState').className='warn'}},800)}
window.addEventListener('beforeunload',e=>{if(savePending||saveBroken){e.preventDefault();e.returnValue=''}});

/* ---------- 启动 ---------- */
(async function init(){
  try{await Promise.race([Promise.all(['V3 NotoSansSC','V3 NotoSerifSC'].map(f=>document.fonts.load('40px "'+f+'"','字Aa'))),new Promise(r=>setTimeout(r,6000))])}catch(e){}
  DEMO=demoPhotos();for(const p of DEMO)await decodeSrc(p.src);
  let restored=false;
  try{const d=await DB.get();if(d&&d.scenes){const v=validateProject(d);for(const p of v.photos)await decodeSrc(p.src);st.photos=v.photos.filter(p=>!isDemo(p.id));st.scene=v.scene;restored=true}}catch(e){}
  if(!restored)st.scene=buildTemplateScene('hero','4:5',null,{photos:DEMO.map(p=>p.id)});
  await ensureFonts(st.scene);
  buildTplGrid();changed(true);savePending=false;$('saveState').textContent=restored?'已恢复上次的作品':'已自动保存';
  $('loading').classList.add('done');
  if(restored)toast('已恢复你上次的作品',false,['新建一张',()=>$('mNew').click()]);
  /* 手写字体比较大，后台慢慢加载，好了以后刷新缩略图 */
  Promise.all(['Pen LongCang','Pen Xiaolai'].map(f=>document.fonts.load('40px "'+f+'"','字'))).then(()=>{thumbsDirty=true;scheduleThumbs(0)}).catch(()=>{});
})();

/* 竖排（V9.3）：和模板里的竖排一样，每行一个字；局部样式跟着字走 */
function toggleVertical(o){const ch=RT.parse(o.text);let out;
  if(o.vertical){out=ch.filter(c=>c.ch!=='\n');delete o.vertical}
  else{out=[];ch.filter(c=>c.ch!=='\n'&&c.ch.trim()).forEach((c,i)=>{if(i)out.push({ch:'\n',st:{}});out.push(c)});o.vertical=true;o.w=Math.max(40,Math.round(o.size*1.3));if(o.align!=='center')o.align='center'}
  o.text=RT.serialize(out);o.styled=true}

/* 本机字体（V9.4）：导入后加进字体菜单的「本机字体」组 */
LocalFonts.onChange(l=>{
  for(let i=FONT_LIST.length-1;i>=0;i--)if(isLocalFont(FONT_LIST[i][0]))FONT_LIST.splice(i,1);
  for(let i=FONT_OK.length-1;i>=0;i--)if(isLocalFont(FONT_OK[i]))FONT_OK.splice(i,1);
  l.forEach(e=>{FONT_LIST.push([e.family,e.name,'本机字体']);FONT_OK.push(e.family);FONT_NAME[e.family]=e.name});
  if(!S())return;if(!TE.o)buildInspector();render()});
LocalFonts.init();

/* ---------- 形状色块（V9.6） ---------- */
function blockColor(){const P=pal();return P.accent||'#d9472b'}
function addBlock(kind,p){const s=S(),size=Math.min(s.w,s.h)*.3,o=newBlock(kind,p?p.x:s.w/2,p?p.y:s.h/2,size,blockColor());remember();s.objects.push(o);sel=o.id;changed(true);toast('已添加「'+o.role+'」：拖动摆放，四边改宽高，四角缩放（Shift 等比）')}
function buildShapePane(){const box=$('shapeGroups');const col=blockColor();if(box.dataset.col===col&&box.childElementCount)return;box.dataset.col=col;
  box.replaceChildren(...BLOCK_GROUPS.flatMap(g=>[h('div',{class:'sub'},g),h('div',{class:'decos'},...Object.keys(BLOCK_KINDS).filter(k=>BLOCK_KINDS[k].g===g).map(k=>h('button',{title:BLOCK_KINDS[k].n+'（点一下加到画面中间，或拖到画布上）',draggable:true,
    ondragstart:e=>{e.dataTransfer.setData('application/x-poster-block',k);e.dataTransfer.effectAllowed='copy'},onclick:()=>addBlock(k)},blockThumb(k,56,col),h('span',{},BLOCK_KINDS[k].n))))]))}
function blockInspector(I,o){const P=pal(),ch=(f)=>{remember();f();changed(true)},b=blockBase(o);
  I.append(h('div',{class:'ih'},h('span',{class:'tag'},'形状'),h('h2',{},o.role||'形状'),...headActions()));
  /* 换形状 */
  const kinds=h('div',{class:'bkinds'},...Object.keys(BLOCK_KINDS).map(k=>h('button',{class:k===o.kind?'on':'',title:BLOCK_KINDS[k].n,onclick:()=>ch(()=>{const K=BLOCK_KINDS[k];o.kind=k;o.role=K.n;['r','sides','points','inner','angle','ring'].forEach(q=>{if(K[q]!=null)o[q]=K[q]});if(k==='blob'&&!o.seed)o.seed=(Math.random()*1e6)|0;if(k==='square'||k==='circle'){const m=Math.max(o.w,o.h),cx=o.x+o.w/2,cy=o.y+o.h/2;o.w=o.h=m;o.x=cx-m/2;o.y=cy-m/2}})},blockThumb(k,24,'#55504a'))));
  I.append(row('形状',kinds));
  const cand=[...new Set([P.accent,P.ink,P.bg,P.muted,'#ffffff','#1a1a18','#d8352a','#e9bd5c','#2f6b45','#5cb8c9','#f07a8a','#7a5cc9'].map(c=>c.toLowerCase()))];
  const picker=(key,label)=>{const ci=h('input',{type:'color',value:HEX.test(o[key])?o[key]:'#ffffff',oninput:()=>{beginEdit(key+o.id);o[key]=ci.value;render()},onchange:()=>{endEdit();changed(true)}});
    return row(label,h('div',{class:'swatches'},...cand.slice(0,10).map(c=>h('button',{class:(o[key]||'').toLowerCase()===c?'on':'',style:'background:'+c,title:c,onclick:()=>ch(()=>o[key]=c)})),ci))};
  I.append(picker('color',o.fill==='grad'?'颜色 1':'颜色'));
  I.append(row('填充',seg([['solid','纯色'],['grad','渐变'],['line','线框']],o.fill||'solid',v=>ch(()=>{o.fill=v;if(v==='grad'&&!HEX.test(o.color2))o.color2=lum(o.color)>.6?P.ink:'#ffffff';if(v==='line'&&!o.lw)o.lw=.04}))));
  if(o.fill==='grad'){I.append(picker('color2','颜色 2'));I.append(row('渐变方向',seg([['v','上下'],['h','左右'],['d','斜向'],['radial','放射']],o.gdir||'v',v=>ch(()=>o.gdir=v))))}
  if(o.fill==='line')I.append(rangeRow('线条粗细','blw'+o.id,.5,30,.5,()=>(o.lw||.04)*100,v=>o.lw=v/100,v=>v.toFixed(1)+'%'));
  /* 形状参数 */
  if(b==='rect'||b==='bubble')I.append(rangeRow('圆角','br'+o.id,0,50,1,()=>Math.round((o.r||0)*100),v=>o.r=v/100,v=>Math.round(v)+'%'));
  if(b==='poly')I.append(rangeRow('边数','bs'+o.id,3,12,1,()=>o.sides||6,v=>{o.sides=v;o.role=({3:'三角形',4:'菱形',5:'五边形',6:'六边形',7:'七边形',8:'八边形'})[v]||v+' 边形'},v=>v+' 边'));
  if(b==='star'){I.append(rangeRow('角数','bp'+o.id,3,24,1,()=>o.points||5,v=>o.points=v,v=>v+' 个角'));I.append(rangeRow('胖瘦','bi'+o.id,10,95,1,()=>Math.round((o.inner||.42)*100),v=>o.inner=v/100,v=>Math.round(v)+'%'))}
  if(b==='sector')I.append(rangeRow('张开角度','ba'+o.id,5,360,5,()=>o.angle||120,v=>o.angle=v,v=>Math.round(v)+'°'));
  if(b==='ring')I.append(rangeRow('环宽','bg'+o.id,3,48,1,()=>Math.round((o.ring||.22)*100),v=>o.ring=v/100,v=>Math.round(v)+'%'));
  if(b==='blob')I.append(h('div',{class:'row'},h('button',{class:'toggle',onclick:()=>ch(()=>o.seed=(Math.random()*1e6)|0)},'换一个形状')));
  /* 尺寸 */
  const sz=h('div',{class:'in grid3'},numBox('宽','w'+o.id,()=>o.w,v=>{const cx=o.x+o.w/2;o.w=Math.max(8,v);o.x=cx-o.w/2}),numBox('高','h'+o.id,()=>o.h,v=>{const cy=o.y+o.h/2;o.h=Math.max(8,v);o.y=cy-o.h/2}),
    h('div',{},h('label',{},' '),h('button',{class:'toggle',title:'宽高相等',onclick:()=>ch(()=>{const m=Math.sqrt(o.w*o.h),cx=o.x+o.w/2,cy=o.y+o.h/2;o.w=o.h=m;o.x=cx-m/2;o.y=cy-m/2})},'等宽高')));
  I.append(h('div',{class:'row'},h('div',{class:'rl'},'宽和高'),sz));
  let base=null;const zr=rangeRow('大小','bz'+o.id,10,300,1,()=>100,v=>{if(!base)base={w:o.w,h:o.h,cx:o.x+o.w/2,cy:o.y+o.h/2};o.w=Math.max(8,base.w*v/100);o.h=Math.max(8,base.h*v/100);o.x=base.cx-o.w/2;o.y=base.cy-o.h/2},v=>Math.round(v)+'%');
  zr.lastChild.addEventListener('change',()=>{base=null;setTimeout(buildInspector)});I.append(zr);
  I.append(rangeRow('不透明度','bo'+o.id,5,100,1,()=>Math.round((o.opacity==null?1:o.opacity)*100),v=>o.opacity=v/100,v=>Math.round(v)+'%'));
  I.append(rangeRow('旋转','brt'+o.id,-180,180,1,()=>Math.round(o.rot||0),v=>o.rot=v,v=>Math.round(v)+'°'));
  I.append(row('层级',seg(BLOCK_LAYERS.map(([k,n])=>[k,n]),o.lay||'mid',v=>ch(()=>o.lay=v))));
  I.append(h('p',{class:'note',style:'margin:-6px 0 12px'},'同一层里谁在上面，用右上角的 ↑ ↓ 调。'));
  I.append(row('阴影',seg([['','无'],['soft','柔和'],['drop','硬投影']],o.shadow||'',v=>ch(()=>{if(v)o.shadow=v;else delete o.shadow}))));
  I.append(row('叠加方式',seg([['','正常'],['multiply','正片叠底'],['screen','滤色']],o.blend||'',v=>ch(()=>{if(v)o.blend=v;else delete o.blend}))));
  I.append(h('details',{class:'more'},h('summary',{},'位置'),h('div',{class:'in grid3'},numBox('X','x'+o.id,()=>o.x,v=>o.x=v),numBox('Y','y'+o.id,()=>o.y,v=>o.y=v))))}
