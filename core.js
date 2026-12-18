/* 海报设计 Poster V9 · 渲染核心
   绘制、滤镜、边框、文字排版（共用 card-md.js / photo-frames.js）、项目校验与旧版导入。
   普通 <script>，file:// 可用。 */
'use strict';
const SIZES={'4:5':[1600,2000],'3:4':[1500,2000],'1:1':[1800,1800],'9:16':[1080,1920],'16:9':[1920,1080],A4:[1654,2339]};
const RATIO_LABEL={'4:5':'竖版 4:5','3:4':'竖版 3:4','1:1':'方形 1:1','9:16':'手机 9:16','16:9':'横版 16:9',A4:'A4 竖版'};
/* 字体（V9.3 起加上 写信 Letter 的全部字体，族名前缀 LT）：[族名, 显示名, 分组] */
const FONT_LIST=[
 ['V3 NotoSansSC','思源黑体','中文'],['V3 NotoSerifSC','思源宋体','中文'],['V3 LXGWWenKai','霞鹜文楷','中文'],['V3 ZCOOLXiaoWei','站酷小薇','中文'],['V3 ZCOOLKuaiLe','站酷快乐','中文'],
 ['LT ChironGoRound','昭源甜圆','中文'],['LT LXGWMarker','霞鹜漫黑','中文'],['LT SmileySans','得意黑','中文'],['LT ChillRound','寒蝉全圆体','中文'],['LT MaoKen','猫啃糖圆','中文'],['LT YouShe','优设标题黑','中文'],['LT Xuandong','玄冬楷书','中文'],
 ['Pen LongCang','龙藏行书','手写'],['Pen Yozai','悠哉钢笔','手写'],['Pen Xiaolai','小赖手写','手写'],['Pen Caveat','Caveat 手写','手写'],['LT Dancing','Dancing 花体','手写'],
 ['LT Lora','Lora 衬线','英文'],['LT Crimson','Crimson 书卷','英文'],['LT EBGaramond','EB Garamond 古典','英文'],['LT Playfair','Playfair 优雅','英文'],['LT Cormorant','Cormorant 雅致','英文'],['LT Baskerville','Baskerville 书信','英文'],['LT CourierPrime','Courier Prime 打字机','英文'],['LT Anonymous','Anonymous 等宽','英文'],['LT SpecialElite','Special Elite 打字机','英文']];
const FONT_OK=FONT_LIST.map(f=>f[0]);
const FONT_NAME=Object.fromEntries(FONT_LIST.map(f=>[f[0],f[1]]));
const FONT_FALLBACK='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const FILTERS=[['none','原图'],['bw','黑白'],['film','胶片'],['warm','暖调'],['cool','冷调'],['vintage','复古'],['fade','褪色'],['soft','柔光'],['contrast','高对比'],['tealorange','青橙']];
const FILTER_KEYS=FILTERS.map(f=>f[0]);
const BLENDS=['source-over','multiply','screen','overlay','soft-light','hard-light','darken','lighten'];
const SHAPE_OK=['rect','circle','triangle','star','heart','diamond','diag','arch','motif'];
const CLIP_OK=['rect','none','circle','triangle','diamond','diag','heart','arch'];
const OUTER_OK=['free','square','landscape','portrait','circle','diamond','heart','arch'];
const FRAMES=(typeof PhotoFrames!=='undefined'&&PhotoFrames.FRAMES)?PhotoFrames.FRAMES:[['none','无边框']];
const FRAME_KEYS=FRAMES.map(f=>f[0]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const uid=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const newSeed=()=>(Math.random()*1e9)|0;
const frameOk=f=>FRAME_KEYS.includes(f)?f:'none';
const clipOk=v=>CLIP_OK.includes(v)?v:'rect';
const outerOk=v=>OUTER_OK.includes(v)?v:'free';
const HEX=/^#[0-9a-fA-F]{6}$/;
const imageCache=new Map(); // src → HTMLImageElement
const measure=document.createElement('canvas').getContext('2d');

/* ---------- 对象 ---------- */
function textObject(text,x,y,w,size,color,weight,font,align,role){return{id:uid(),type:'text',role:role||'文字',text:String(text),x,y,w,size:clamp(size,8,600),color:color||'#1a1a18',weight:weight||400,font:font||'V3 NotoSansSC',align:align||'left',lineHeight:1.25}}
function photoObject(photoId,x,y,w,h,role,extra){return Object.assign({id:uid(),type:'image',role:role||'照片',photoId:photoId||null,x,y,w:Math.max(40,w),h:Math.max(40,h),fit:'cover',zoom:1,panX:0,panY:0,filter:'none',filterAmount:100,blend:'source-over',tint:null,rot:0,frame:'none',seed:newSeed()},extra||{})}

/* ---------- 文字 ---------- */
function mdFont(o){return '"'+o.font+'", '+FONT_FALLBACK}
function textRows(o,c){c=c||measure;return CardMd.layout(c,CardMd.parse(o.text),Math.max(20,o.w),o.size,o.lineHeight||1.25,String(o.weight||400),mdFont(o),{ls:o.ls||0})}
/* 本机字体（V9.4）：族名以 "ZM Local " 开头，只在这台电脑的浏览器里；这台电脑没有时自动退回默认字体 */
const isLocalFont=f=>/^ZM Local [\w]+$/.test(String(f||''));
const fontAllowed=f=>FONT_OK.includes(f)||isLocalFont(f);
function textFonts(o){const f=new Set([o.font]);String(o.text).replace(/<span[^>]*\sf="([^"]+)"/gi,(m,x)=>{if(fontAllowed(x))f.add(x);return m});return[...f]}
function textBlockHeight(o,c){return Math.max(o.size*(o.lineHeight||1.25),CardMd.height(textRows(o,c)))}
function textInkWidth(o,c){return CardMd.width(textRows(o,c))}
/* 单行最宽处正好铺满 w（不换行）时的字号 */
function sizeToFillWidth(o,w){const t=Object.assign({},o,{size:100,w:1e6});const lw=Math.max(1,textInkWidth(t));return clamp(Math.floor(100*w/lw),8,600)}
/* 在高度上限内尽量保持字号：先不缩，超了每次缩 6% */
function fitText(o,maxH,minSize){minSize=minSize||Math.max(10,o.size*.35);let guard=0;while(guard++<40&&o.size>minSize&&textBlockHeight(o)>maxH)o.size=Math.max(minSize,Math.round(o.size*.94));return o}

/* ---------- 几何 ---------- */
function bounds(o){
  if(o.type==='shape'||o.type==='image'&&frameOk(o.frame)==='none')return{x:o.x,y:o.y,w:o.w,h:o.h};
  if(o.type==='text')return{x:o.x,y:o.y,w:o.w,h:textBlockHeight(o)};
  const b=PhotoFrames.box(o.frame,o.w,o.h,o.bw),oh=PhotoFrames.overhang(o.frame,o.w,o.h);
  return{x:o.x+o.w/2+b[0],y:o.y+o.h/2+b[1]-oh,w:b[2]-b[0],h:b[3]-b[1]+oh};
}
function imageGeometry(o,photos){const p=photos.find(p=>p.id===o.photoId),img=p&&imageCache.get(p.src);if(!img||!img.naturalWidth)return null;
  const base=(o.fit==='contain'?Math.min:Math.max)(o.w/img.naturalWidth,o.h/img.naturalHeight),s=base*(o.zoom||1),w=img.naturalWidth*s,h=img.naturalHeight*s;
  return{img,s,w,h,x:o.x+(o.w-w)/2+(o.panX||0)*Math.max(0,(w-o.w)/2),y:o.y+(o.h-h)/2+(o.panY||0)*Math.max(0,(h-o.h)/2)}}
function filterCss(name,amount){
  const a=clamp((amount==null?100:amount)/100,0,1);if(!name||name==='none'||a<=0)return 'none';const mix=v=>1+(v-1)*a;
  switch(name){
    case 'bw':return `grayscale(${100*a}%) contrast(${mix(1.08)})`;
    case 'vintage':return `sepia(${55*a}%) contrast(${mix(1.05)}) brightness(${mix(.96)})`;
    case 'warm':return `sepia(${25*a}%) saturate(${mix(1.15)}) hue-rotate(${-8*a}deg)`;
    case 'cool':return `saturate(${mix(1.05)}) hue-rotate(${18*a}deg) brightness(${mix(1.02)})`;
    case 'film':return `contrast(${mix(1.18)}) saturate(${mix(.85)}) brightness(${mix(.95)})`;
    case 'soft':return `brightness(${mix(1.08)}) contrast(${mix(.9)}) saturate(${mix(.95)})`;
    case 'contrast':return `contrast(${mix(1.35)}) saturate(${mix(1.1)})`;
    case 'fade':return `contrast(${mix(.85)}) brightness(${mix(1.1)}) saturate(${mix(.75)})`;
    case 'tealorange':return `sepia(${20*a}%) saturate(${mix(1.25)}) hue-rotate(${-12*a}deg) contrast(${mix(1.08)})`;
    default:return 'none';}
}
function shapePath(c,shape,x,y,w,h){
  const cx=x+w/2,cy=y+h/2;c.beginPath();
  if(shape==='circle'){c.ellipse(cx,cy,Math.abs(w/2),Math.abs(h/2),0,0,Math.PI*2)}
  else if(shape==='triangle'){c.moveTo(cx,y);c.lineTo(x+w,y+h);c.lineTo(x,y+h);c.closePath()}
  else if(shape==='diamond'){c.moveTo(cx,y);c.lineTo(x+w,cy);c.lineTo(cx,y+h);c.lineTo(x,cy);c.closePath()}
  else if(shape==='diag'){c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x,y+h);c.closePath()}
  else if(shape==='arch'){const r=Math.min(w/2,h);c.moveTo(x,y+h);c.lineTo(x,y+r);c.arc(cx,y+r,w/2,Math.PI,0);c.lineTo(x+w,y+h);c.closePath()}
  else if(shape==='star'){const ro=Math.min(w,h)/2,ri=ro*.42;for(let i=0;i<10;i++){const r=i%2?ri:ro,a=-Math.PI/2+i*Math.PI/5;i?c.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r):c.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}c.closePath()}
  else if(shape==='heart'){c.moveTo(cx,y+h*.32);c.bezierCurveTo(cx,y+h*.08,x+w*.08,y-h*.02,x+w*.08,y+h*.28);c.bezierCurveTo(x+w*.08,y+h*.52,cx,y+h*.72,cx,y+h*.95);c.bezierCurveTo(cx,y+h*.72,x+w*.92,y+h*.52,x+w*.92,y+h*.28);c.bezierCurveTo(x+w*.92,y-h*.02,cx,y+h*.08,cx,y+h*.32);c.closePath()}
  else c.rect(x,y,w,h);
}
function drawShape(c,o){
  if(o.block){drawBlock(c,o);return}
  if(o.shape==='motif'){if(typeof drawMotif==='function')drawMotif(c,o);return}
  c.globalAlpha=o.opacity==null?1:o.opacity;
  /* 描边线框（节日模板的边框）：line = 线宽，dash = 虚线，r = 圆角 */
  if(o.line>0){c.strokeStyle=o.color||'#000';c.lineWidth=o.line;if(Array.isArray(o.dash))c.setLineDash(o.dash);if(o.r>0&&(o.shape||'rect')==='rect'){c.beginPath();c.roundRect?c.roundRect(o.x,o.y,o.w,o.h,o.r):c.rect(o.x,o.y,o.w,o.h)}else shapePath(c,SHAPE_OK.includes(o.shape)?o.shape:'rect',o.x,o.y,o.w,o.h);c.stroke();c.setLineDash([]);return}
  if(Array.isArray(o.grad)&&o.grad.length>=2){const g=o.gradDir==='h'?c.createLinearGradient(o.x,0,o.x+o.w,0):c.createLinearGradient(0,o.y,0,o.y+o.h);o.grad.forEach((col,i)=>g.addColorStop(i/(o.grad.length-1),col));c.fillStyle=g}
  else c.fillStyle=o.color||'#000';
  shapePath(c,SHAPE_OK.includes(o.shape)?o.shape:'rect',o.x,o.y,o.w,o.h);c.fill();
}
function drawPlaceholder(c,x,y,w,h,label,dark){
  c.fillStyle=dark?'#2a2a2a':'#d9d5cc';c.fillRect(x,y,w,h);
  const s=Math.min(w,h);c.strokeStyle=dark?'rgba(255,255,255,.28)':'rgba(0,0,0,.18)';c.lineWidth=Math.max(2,s*.008);
  const cx=x+w/2,cy=y+h/2-s*.04,r=s*.09;
  c.beginPath();c.rect(cx-r*1.3,cy-r,r*2.6,r*2);c.stroke();
  c.beginPath();c.moveTo(cx-r*1.1,cy+r*.8);c.lineTo(cx-r*.3,cy);c.lineTo(cx+r*.2,cy+r*.45);c.lineTo(cx+r*.55,cy+r*.15);c.lineTo(cx+r*1.1,cy+r*.8);c.stroke();
  c.beginPath();c.arc(cx+r*.55,cy-r*.45,r*.18,0,7);c.stroke();
  c.fillStyle=dark?'rgba(255,255,255,.45)':'rgba(0,0,0,.38)';c.font='400 '+Math.max(12,s*.045)+'px '+FONT_FALLBACK;c.textAlign='center';c.textBaseline='top';c.fillText(label||'拖入照片',cx,cy+r*1.35);
}
function photoCanvas(o,photos){
  const w=Math.max(1,Math.round(o.w)),h=Math.max(1,Math.round(o.h)),off=document.createElement('canvas');off.width=w;off.height=h;const c=off.getContext('2d'),g=imageGeometry(o,photos);
  if(!g)drawPlaceholder(c,0,0,w,h,o.role);else{c.filter=filterCss(o.filter,o.filterAmount);c.drawImage(g.img,g.x-o.x,g.y-o.y,g.w,g.h);c.filter='none';if(o.tint&&HEX.test(o.tint)){c.globalCompositeOperation=o.blend&&o.blend!=='source-over'?o.blend:'source-over';c.globalAlpha=o.blend&&o.blend!=='source-over'?1:.35;c.fillStyle=o.tint;c.fillRect(0,0,w,h)}}
  try{Object.defineProperty(off,'complete',{value:true});Object.defineProperty(off,'naturalWidth',{value:w});Object.defineProperty(off,'naturalHeight',{value:h})}catch(e){}
  return off;
}
/* 照片内容（取景 + 滤镜 + 叠色），画在 o 的位置上 */
function drawPhotoContent(c,o,g){
  c.filter=filterCss(o.filter,o.filterAmount);c.drawImage(g.img,g.x,g.y,g.w,g.h);c.filter='none';
  if(o.tint&&HEX.test(o.tint)){const bl=BLENDS.includes(o.blend)?o.blend:'source-over';c.globalCompositeOperation=bl;c.globalAlpha=bl==='source-over'?.35:1;c.fillStyle=o.tint;c.fillRect(o.x,o.y,o.w,o.h);c.globalCompositeOperation='source-over';c.globalAlpha=1}
}
/* 单张照片的印刷效果：按「照片 + 取景 + 滤镜 + 印刷参数 + 分辨率」缓存，移动照片不用重算 */
const printCache=new Map();
function printedPhoto(o,photos,k,S){
  if(typeof printImage!=='function'||!o.print||!o.print.on)return null;const g=imageGeometry(o,photos);if(!g)return null;
  const W=Math.max(1,Math.round(o.w*k)),H=Math.max(1,Math.round(o.h*k));
  const key=[o.photoId,W,H,o.fit,o.zoom,o.panX,o.panY,o.filter,o.filterAmount,o.tint,o.blend,JSON.stringify(o.print),Math.round(S)].join('|');
  if(printCache.has(key))return printCache.get(key);
  const off=document.createElement('canvas');off.width=W;off.height=H;const x=off.getContext('2d');x.fillStyle=o.print.paper;x.fillRect(0,0,W,H);x.scale(W/o.w,H/o.h);x.translate(-o.x,-o.y);drawPhotoContent(x,o,g);
  const out=printImage(off,o.print,S/1000*k);
  try{Object.defineProperty(out,'complete',{value:true});Object.defineProperty(out,'naturalWidth',{value:W});Object.defineProperty(out,'naturalHeight',{value:H})}catch(e){}
  if(printCache.size>40)printCache.delete(printCache.keys().next().value);printCache.set(key,out);return out;
}
function drawImage(c,o,photos,opt){
  const fr=frameOk(o.frame),clip=(o.clip&&o.clip!=='none'&&o.clip!=='rect')?clipOk(o.clip):null;
  c.save();
  if(o.rot){const cx=o.x+o.w/2,cy=o.y+o.h/2;c.translate(cx,cy);c.rotate(o.rot*Math.PI/180);c.translate(-cx,-cy)}
  if(clip){shapePath(c,clip,o.x,o.y,o.w,o.h);c.clip()}
  if(fr==='none'){
    const g=imageGeometry(o,photos);if(!clip){c.beginPath();c.rect(o.x,o.y,o.w,o.h);c.clip()}
    if(!g){if(!(opt&&opt.noPlaceholder))drawPlaceholder(c,o.x,o.y,o.w,o.h,o.role,opt&&opt.darkPlaceholder);c.restore();return}
    const pr=o.print&&o.print.on&&printedPhoto(o,photos,scaleOf(c),opt&&opt.S||Math.min(o.w,o.h)*2);
    if(pr)c.drawImage(pr,o.x,o.y,o.w,o.h);else drawPhotoContent(c,o,g);
    c.restore();return;
  }
  c.translate(o.x+o.w/2,o.y+o.h/2);
  const prf=o.print&&o.print.on&&printedPhoto(o,photos,scaleOf(c),opt&&opt.S||Math.min(o.w,o.h)*2);
  PhotoFrames.drawFramed(c,{w:o.w,h:o.h,frame:fr,seed:Number.isFinite(o.seed)?o.seed:1,bw:o.bw,img:prf||photoCanvas(o,photos),SC:1,tape:true,blur:Math.min(o.w,o.h)*.05,dy:Math.min(o.w,o.h)*.015});
  c.restore();
}
/* 阴影预设（V9.3）：按字号算，换尺寸也一样 */
const SHADOWS={soft:{n:'柔和',blur:.12,dx:0,dy:.05,a:.45},hard:{n:'硬投影',blur:0,dx:.05,dy:.06,a:1},glow:{n:'发光',blur:.35,dx:0,dy:0,a:.9},long:{n:'浮起',blur:.04,dx:.02,dy:.03,a:.7}};
function hexRgba(hex,a){const n=parseInt(String(hex).slice(1),16);return 'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
function drawText(c,o){const face=mdFont(o),rows=textRows(o,c),op=o.opacity==null?1:o.opacity;
  const sh=o.shadow&&SHADOWS[o.shadow],stroke=o.stroke&&HEX.test(o.stroke)&&o.strokeW>0;
  const run=(g,ox,oy)=>{const ax=ox+(o.align==='center'?o.w/2:o.align==='right'?o.w:0),k=scaleOf(g);
    const pass=(fx)=>{let y=oy;rows.forEach(r=>{CardMd.drawRow(g,r,ax,y,o.align||'left',o.color,o.color,face,fx);y+=r.lh})};
    if(sh){g.save();g.shadowColor=hexRgba(HEX.test(o.shadowColor)?o.shadowColor:(o.shadow==='glow'?'#ffffff':'#000000'),sh.a);g.shadowBlur=sh.blur*o.size*k;g.shadowOffsetX=sh.dx*o.size*k;g.shadowOffsetY=sh.dy*o.size*k;
      if(stroke)pass({pass:'stroke',stroke:o.stroke,strokeW:o.strokeW});else pass({pass:'fill'});g.restore()}
    if(stroke)pass({pass:'stroke',stroke:o.stroke,strokeW:o.strokeW});
    pass({pass:'fill'})};
  if(op>=.999){run(c,o.x,o.y);return}
  /* card-md 内部会重设透明度，所以半透明文字先画到临时画布再整体叠上 */
  const pad=o.size*.9,h=CardMd.height(rows)+pad*2,w=o.w+pad*2,tr=c.getTransform(),k=Math.max(.05,Math.hypot(tr.a,tr.b));
  const off=document.createElement('canvas');off.width=Math.max(1,Math.ceil(w*k));off.height=Math.max(1,Math.ceil(h*k));const g=off.getContext('2d');g.scale(k,k);run(g,pad,pad);
  c.globalAlpha=op;c.drawImage(off,o.x-pad,o.y-pad,w,h);c.globalAlpha=1}
/* 绘制顺序：底层形状 → 照片 → 盖在照片上的形状（遮罩）→ 文字。同类内部按数组顺序。 */
/* 绘制顺序：背景色块 → 照片 → 装饰/色块 → 文字 → 放在文字上面的色块（V9.6 形状色块的 lay：bottom / mid / top） */
function paintOrder(objs){const a=[],b=[],c=[],d=[],e=[];for(const o of objs){if(o.hidden)continue;if(o.type==='image')b.push(o);else if(o.type==='text')d.push(o);else if(o.block){(o.lay==='bottom'?a:o.lay==='top'?e:c).push(o)}else if(o.overlay)c.push(o);else a.push(o)}return a.concat(b,c,d,e)}
function scaleOf(c){const t=c.getTransform();return Math.max(.01,Math.hypot(t.a,t.b))}
/* opt.noPrint：拖动过程中先不算整张印刷，松手后再算 */
function paintScene(c,s,photos,opt){
  opt=opt||{};const S=Math.min(s.w,s.h),pr=s.print&&s.print.on&&!opt.noPrint&&typeof printImage==='function',keep=pr&&s.print.keepText;
  c.save();c.fillStyle=s.bg;c.fillRect(0,0,s.w,s.h);
  const dark=luminance(s.bg)<.35,iopt=Object.assign({darkPlaceholder:dark,S},opt),texts=[];
  for(const o of paintOrder(s.objects)){if(opt&&opt.skip===o.id)continue;if(keep&&o.type==='text'){texts.push(o);continue}c.save();if(o.type==='shape')drawShape(c,o);else if(o.type==='image')drawImage(c,o,photos,iopt);else drawText(c,o);c.restore()}
  if(pr){const k=scaleOf(c),cv=c.canvas,out=printImage(cv,s.print,S/1000*k);c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(out,0,0);c.restore()}
  for(const o of texts){c.save();drawText(c,o);c.restore()}
  c.restore();
}
function luminance(hex){const m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex||'');if(!m)return .5;const v=[1,2,3].map(i=>{const x=parseInt(m[i],16)/255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]}

/* ---------- 外框形状 ---------- */
function inferOuterShape(o){if(o.outerShape&&OUTER_OK.includes(o.outerShape))return o.outerShape;if(['circle','diamond','heart','arch'].includes(o.clip))return o.clip;return 'free'}
function applyOuterShape(o,shape){shape=outerOk(shape);const cx=o.x+o.w/2,cy=o.y+o.h/2,area=Math.sqrt(Math.max(1,o.w*o.h)),side=Math.max(40,Math.min(o.w,o.h));
  if(shape==='square'){o.w=o.h=side;o.clip='none'}
  else if(shape==='landscape'){o.w=Math.max(40,area*Math.sqrt(4/3));o.h=o.w*3/4;o.clip='none'}
  else if(shape==='portrait'){o.h=Math.max(40,area*Math.sqrt(4/3));o.w=o.h*3/4;o.clip='none'}
  else if(shape==='circle'||shape==='diamond'||shape==='heart'){o.w=o.h=side;o.clip=shape;o.frame='none'}
  else if(shape==='arch'){o.h=Math.max(40,area*Math.sqrt(4/3));o.w=o.h*3/4;o.clip='arch';o.frame='none'}
  else if(['circle','diamond','heart','arch'].includes(o.clip))o.clip='none';
  o.outerShape=shape;o.x=cx-o.w/2;o.y=cy-o.h/2}

/* ---------- 项目校验（V9，兼容 V1–V8 结构） ---------- */
function validateProject(s){
  const bad=m=>{throw Error(m)};
  if(!s||typeof s!=='object'||!Array.isArray(s.photos)||!s.scenes||typeof s.scenes!=='object')bad('不是海报设计（Poster）的项目文件');
  if(![1,2,3,4,5,6,7,8,9].includes(s.version))bad('项目版本无法识别');
  const ids=new Set();
  for(const p of s.photos){if(!p||typeof p.id!=='string'||ids.has(p.id)||typeof p.src!=='string'||!/^data:image\/(png|jpeg|webp|gif|bmp|avif);base64,/i.test(p.src))bad('项目里的照片格式不受支持');if(typeof p.name!=='string')p.name='照片';ids.add(p.id)}
  /* V1–V8：每个模式各有一个画布，取当时正在编辑的那个 */
  let sc=s.version===9?s.scenes.poster:(s.scenes[s.mode]||Object.values(s.scenes)[0]);
  if(!sc||!SIZES[sc.ratio]||!Array.isArray(sc.objects)||sc.objects.length>1000)bad('画布格式无效');
  sc.w=SIZES[sc.ratio][0];sc.h=SIZES[sc.ratio][1];if(typeof sc.bg!=='string')sc.bg='#f2eee5';
  const oids=new Set();
  sc.objects=sc.objects.filter(o=>{
    if(!o||typeof o.id!=='string'||oids.has(o.id)||!['image','text','shape'].includes(o.type)||!['x','y','w'].every(k=>Number.isFinite(o[k])&&Math.abs(o[k])<=1e5))bad('对象格式无效');
    oids.add(o.id);
    if(o.type==='shape'){if(!Number.isFinite(o.h))bad('形状参数无效');if(o.block){sanitizeBlock(o);return true}if(!SHAPE_OK.includes(o.shape))o.shape='rect';if(o.accent&&s.version<9)return false;/* 旧版自动点缀色块不再导入 */
      if(o.shape==='motif'){if(typeof MOTIFS==='undefined'||!MOTIFS[o.motif])return false;o.colors=(Array.isArray(o.colors)?o.colors:[]).filter(c=>HEX.test(c)).slice(0,6);o.rot=Number.isFinite(o.rot)?clamp(o.rot,-180,180):0;o.seed=Number.isFinite(o.seed)?o.seed:7}
      if(o.line!==undefined)o.line=Number.isFinite(o.line)?clamp(o.line,0,200):0;if(o.dash!==undefined&&!(Array.isArray(o.dash)&&o.dash.length<=4&&o.dash.every(Number.isFinite)))delete o.dash;if(o.r!==undefined)o.r=Number.isFinite(o.r)?clamp(o.r,0,2000):0}
    if(o.type==='image'){
      if(o.photoId&&!ids.has(o.photoId))o.photoId=null;
      if(!Number.isFinite(o.h)||o.h<40||o.h>8000)bad('图片尺寸无效');
      if(!['contain','cover'].includes(o.fit))o.fit='cover';o.zoom=clamp(Number.isFinite(o.zoom)?o.zoom:1,1,5);
      o.panX=clamp(+o.panX||0,-1,1);o.panY=clamp(+o.panY||0,-1,1);
      if(!FILTER_KEYS.includes(o.filter))o.filter='none';if(!(Number.isFinite(o.filterAmount)&&o.filterAmount>=0&&o.filterAmount<=100))o.filterAmount=100;
      if(!BLENDS.includes(o.blend))o.blend='source-over';if(o.tint&&!HEX.test(o.tint))o.tint=null;
      o.frame=frameOk(o.frame);if(o.print!==undefined)o.print=typeof sanitizePrint==='function'?sanitizePrint(o.print):undefined;if(!Number.isFinite(o.seed))o.seed=newSeed();if(o.clip)o.clip=clipOk(o.clip);if(o.outerShape)o.outerShape=outerOk(o.outerShape);o.rot=Number.isFinite(o.rot)?clamp(o.rot,-180,180):0;
    }
    if(o.type==='text'){
      if(typeof o.text!=='string'||o.text.length>100000||!Number.isFinite(o.size))bad('文字参数无效');
      o.size=clamp(o.size,8,600);if(!fontAllowed(o.font))o.font='V3 NotoSansSC';if(![400,600,700,900].includes(o.weight))o.weight=400;
      if(!['left','center','right'].includes(o.align))o.align='left';if(!HEX.test(o.color))o.color='#1a1a18';o.lineHeight=clamp(Number.isFinite(o.lineHeight)?o.lineHeight:1.25,.8,3);
      if(o.ls!==undefined)o.ls=Number.isFinite(o.ls)?clamp(o.ls,-.2,1.5):0;if(o.stroke!==undefined&&!HEX.test(o.stroke))delete o.stroke;if(o.strokeW!==undefined)o.strokeW=Number.isFinite(o.strokeW)?clamp(o.strokeW,0,.25):0;
      if(o.shadow!==undefined&&!SHADOWS[o.shadow])delete o.shadow;if(o.shadowColor!==undefined&&!HEX.test(o.shadowColor))delete o.shadowColor;
    }
    return true;
  });
  if(sc.print!==undefined)sc.print=typeof sanitizePrint==='function'?sanitizePrint(sc.print):undefined;
  const fromOld=s.version!==9;
  if(fromOld||!TEMPLATES[sc.layout])sc.layout=null;
  if(!PALETTES[sc.palette])sc.palette=null;
  return{version:9,photos:s.photos.map(p=>({id:p.id,name:p.name,src:p.src})),scene:sc,fromOld};
}
