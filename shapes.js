/* 海报设计 Poster V9.6 · 形状色块
   用户自己加的色块：type:'shape', block:true。和模板里的背景色块、装饰图案分开存，换模板时保留（custom）。
   字段：kind 形状；x y w h；color；fill 'solid'|'grad'|'line'；color2、gdir（渐变）；lw（线框粗细，短边的比例）
        r 圆角（短边的比例）、sides 边数、points 角数、inner 内径、angle 扇形角度、ring 环宽、seed（有机形）
        opacity、rot 旋转、lay 层级 'bottom'（照片下面）|'mid'（文字下面，默认）|'top'（文字上面）、shadow ''|'soft'|'drop'、blend ''|'multiply'|'screen'
   普通 <script src>，在 core.js 之后、app.js 之前载入。 */
'use strict';
const BLOCK_KINDS={
  rect:{n:'长方形',ar:1.5,g:'基础'},square:{n:'正方形',ar:1,g:'基础',base:'rect'},round:{n:'圆角矩形',ar:1.5,g:'基础',base:'rect',r:.18},pill:{n:'胶囊',ar:2.6,g:'基础',base:'rect',r:.5},
  circle:{n:'圆形',ar:1,g:'基础'},ellipse:{n:'椭圆',ar:1.5,g:'基础',base:'circle'},semi:{n:'半圆',ar:2,g:'基础'},quarter:{n:'四分之一圆',ar:1,g:'基础'},
  sector:{n:'扇形',ar:1.7,g:'基础',angle:120},ring:{n:'圆环',ar:1,g:'基础',ring:.22},
  triangle:{n:'三角形',ar:1.1,g:'多边形'},rtri:{n:'直角三角形',ar:1,g:'多边形'},diamond:{n:'菱形',ar:.8,g:'多边形'},
  pentagon:{n:'五边形',ar:1,g:'多边形',base:'poly',sides:5},hexagon:{n:'六边形',ar:1.1,g:'多边形',base:'poly',sides:6},octagon:{n:'八边形',ar:1,g:'多边形',base:'poly',sides:8},
  star:{n:'星形',ar:1,g:'多边形',points:5,inner:.42},burst:{n:'爆炸星',ar:1,g:'多边形',base:'star',points:14,inner:.72},
  heart:{n:'心形',ar:1.05,g:'趣味'},balloon:{n:'气球',ar:.72,g:'趣味'},bubble:{n:'对话气泡',ar:1.35,g:'趣味',r:.2},cloud:{n:'云朵',ar:1.6,g:'趣味'},
  drop:{n:'水滴',ar:.75,g:'趣味'},arch:{n:'拱门',ar:.75,g:'趣味'},cross:{n:'十字',ar:1,g:'趣味'},arrow:{n:'箭头',ar:1.8,g:'趣味'},
  wave:{n:'波浪带',ar:4,g:'趣味'},blob:{n:'有机形',ar:1.15,g:'趣味'}
};
const BLOCK_GROUPS=['基础','多边形','趣味'];
const BLOCK_LAYERS=[['bottom','照片下面'],['mid','文字下面'],['top','文字上面']];
function blockBase(o){const K=BLOCK_KINDS[o.kind];return K&&K.base||o.kind}
/* 新建：按形状给默认参数 */
function newBlock(kind,cx,cy,size,color){const K=BLOCK_KINDS[kind]||BLOCK_KINDS.rect,ar=K.ar,w=size*Math.sqrt(ar),hh=size/Math.sqrt(ar);
  const o={id:uid(),type:'shape',block:true,shape:'rect',kind,role:K.n,x:cx-w/2,y:cy-hh/2,w,h:hh,color,fill:'solid',opacity:1,rot:0,lay:'mid',custom:true};
  ['r','sides','points','inner','angle','ring'].forEach(k=>{if(K[k]!=null)o[k]=K[k]});if(kind==='blob')o.seed=(Math.random()*1e6)|0;return o}
function sanitizeBlock(o){if(!BLOCK_KINDS[o.kind])o.kind='rect';o.shape='rect';o.role=o.role||BLOCK_KINDS[o.kind].n;
  if(!HEX.test(o.color))o.color='#d9472b';if(!['solid','grad','line'].includes(o.fill))o.fill='solid';if(o.color2!==undefined&&!HEX.test(o.color2))delete o.color2;if(!['v','h','d','radial'].includes(o.gdir))delete o.gdir;
  const n=(k,a,b,d)=>{if(o[k]!==undefined)o[k]=Number.isFinite(o[k])?clamp(o[k],a,b):d};
  n('lw',.005,.3,.04);n('r',0,.5,0);n('sides',3,12,6);n('points',3,24,5);n('inner',.1,.95,.42);n('angle',5,360,120);n('ring',.03,.48,.22);n('rot',-180,180,0);n('opacity',0,1,1);
  if(!['bottom','mid','top'].includes(o.lay))o.lay='mid';if(!['','soft','drop'].includes(o.shadow||''))delete o.shadow;if(!['','multiply','screen'].includes(o.blend||''))delete o.blend;o.custom=true}

/* 一个 PRNG（有机形用） */
function blockRng(seed){let s=(seed>>>0)||7;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
/* 画路径：在 (x,y,w,h) 里；返回填充规则 */
function blockPath(c,o,x,y,w,h){const b=blockBase(o),cx=x+w/2,cy=y+h/2,rx=w/2,ry=h/2,m=Math.min(w,h),P=Math.PI;c.beginPath();
  const poly=pts=>{pts.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.closePath()};
  const rrect=(X,Y,W,H,R)=>{R=Math.min(R,W/2,H/2);if(c.roundRect)c.roundRect(X,Y,W,H,R);else{c.moveTo(X+R,Y);c.arcTo(X+W,Y,X+W,Y+H,R);c.arcTo(X+W,Y+H,X,Y+H,R);c.arcTo(X,Y+H,X,Y,R);c.arcTo(X,Y,X+W,Y,R);c.closePath()}};
  switch(b){
    case 'rect':if(o.r>0)rrect(x,y,w,h,o.r*m);else c.rect(x,y,w,h);break;
    case 'circle':c.ellipse(cx,cy,rx,ry,0,0,2*P);break;
    case 'semi':c.ellipse(cx,y+h,rx,h,0,P,2*P);c.closePath();break;
    case 'quarter':c.moveTo(x,y+h);c.ellipse(x,y+h,w,h,0,-P/2,0);c.closePath();break;
    case 'sector':{const a=(o.angle||120)*P/180,s=-P/2-a/2;
      if(a<=P+1e-6){/* 像一把打开的扇子：圆心在底边中点，正好填满框 */const R=(w/2)/Math.max(.05,Math.sin(a/2)),ky=h/(R*(a<P-1e-6?1:1));c.moveTo(cx,y+h);c.ellipse(cx,y+h,w/2/Math.max(.05,Math.sin(a/2)),h,0,s,s+a);c.closePath();break}
      if(a<2*P-1e-3)c.moveTo(cx,cy);c.ellipse(cx,cy,rx,ry,0,s,s+a);c.closePath();break}
    case 'ring':{const t=o.ring||.22;c.ellipse(cx,cy,rx,ry,0,0,2*P);c.moveTo(cx+rx*(1-t*2),cy);c.ellipse(cx,cy,rx*(1-t*2),ry*(1-t*2),0,0,2*P,true);return 'evenodd'}
    case 'triangle':poly([[cx,y],[x+w,y+h],[x,y+h]]);break;
    case 'rtri':poly([[x,y],[x+w,y+h],[x,y+h]]);break;
    case 'diamond':poly([[cx,y],[x+w,cy],[cx,y+h],[x,cy]]);break;
    case 'poly':{const n=Math.round(o.sides||6),pts=[];for(let i=0;i<n;i++){const a=-P/2+i*2*P/n+(n%2?0:P/n);pts.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])}poly(pts);break}
    case 'star':{const n=Math.round(o.points||5),ri=o.inner||.42,pts=[];for(let i=0;i<n*2;i++){const r=i%2?ri:1,a=-P/2+i*P/n;pts.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r])}poly(pts);break}
    case 'heart':shapePath(c,'heart',x,y,w,h);return 'nonzero';
    case 'balloon':{const bh=h*.8;c.ellipse(cx,y+bh*.5,rx,bh*.5,0,0,2*P);c.moveTo(cx-w*.06,y+bh+h*.035);c.lineTo(cx+w*.06,y+bh+h*.035);c.lineTo(cx,y+bh-h*.01);c.closePath();
      const sw=Math.max(1,w*.012);c.moveTo(cx-sw,y+bh+h*.03);c.bezierCurveTo(cx-w*.12,y+bh+h*.09,cx+w*.1,y+bh+h*.14,cx-sw,y+h);c.lineTo(cx+sw,y+h);c.bezierCurveTo(cx+w*.1+sw*2,y+bh+h*.14,cx-w*.12+sw*2,y+bh+h*.09,cx+sw,y+bh+h*.03);c.closePath();break}
    case 'bubble':{const bh=h*.8,R=(o.r==null?.2:o.r)*Math.min(w,bh);rrect(x,y,w,bh,R);c.moveTo(x+w*.2,y+bh-1);c.lineTo(x+w*.14,y+h);c.lineTo(x+w*.38,y+bh-1);c.closePath();break}
    case 'cloud':{const cs=[[.22,.62,.2],[.4,.42,.26],[.62,.38,.24],[.8,.6,.19],[.5,.68,.22]];cs.forEach(([px,py,pr])=>{c.moveTo(x+w*px+w*pr,y+h*py);c.ellipse(x+w*px,y+h*py,w*pr,h*pr*1.6,0,0,2*P)});c.rect(x+w*.22,y+h*.6,w*.58,h*.4*.82);break}
    case 'drop':c.moveTo(cx,y);c.bezierCurveTo(cx+rx*.3,y+h*.25,x+w,y+h*.45,x+w,y+h*.64);c.ellipse(cx,y+h*.64,rx,h*.36,0,0,P);c.bezierCurveTo(x,y+h*.45,cx-rx*.3,y+h*.25,cx,y);c.closePath();break;
    case 'arch':shapePath(c,'arch',x,y,w,h);return 'nonzero';
    case 'cross':{const t=.32;poly([[x+w*(.5-t/2),y],[x+w*(.5+t/2),y],[x+w*(.5+t/2),y+h*(.5-t/2)],[x+w,y+h*(.5-t/2)],[x+w,y+h*(.5+t/2)],[x+w*(.5+t/2),y+h*(.5+t/2)],[x+w*(.5+t/2),y+h],[x+w*(.5-t/2),y+h],[x+w*(.5-t/2),y+h*(.5+t/2)],[x,y+h*(.5+t/2)],[x,y+h*(.5-t/2)],[x+w*(.5-t/2),y+h*(.5-t/2)]]);break}
    case 'arrow':{const sh=.36,hd=Math.min(.42,h*.9/w);poly([[x,y+h*(.5-sh/2)],[x+w*(1-hd),y+h*(.5-sh/2)],[x+w*(1-hd),y],[x+w,cy],[x+w*(1-hd),y+h],[x+w*(1-hd),y+h*(.5+sh/2)],[x,y+h*(.5+sh/2)]]);break}
    case 'wave':{const n=3,amp=h*.18;c.moveTo(x,y+amp);for(let i=0;i<n;i++){const x0=x+w*i/n,x1=x+w*(i+1)/n;c.bezierCurveTo(x0+(x1-x0)*.25,y,x0+(x1-x0)*.25,y,(x0+x1)/2,y+amp);c.bezierCurveTo(x0+(x1-x0)*.75,y+amp*2,x0+(x1-x0)*.75,y+amp*2,x1,y+amp)}
      c.lineTo(x+w,y+h-amp);for(let i=n-1;i>=0;i--){const x0=x+w*i/n,x1=x+w*(i+1)/n;c.bezierCurveTo(x0+(x1-x0)*.75,y+h,x0+(x1-x0)*.75,y+h,(x0+x1)/2,y+h-amp);c.bezierCurveTo(x0+(x1-x0)*.25,y+h-amp*2,x0+(x1-x0)*.25,y+h-amp*2,x0,y+h-amp)}c.closePath();break}
    case 'blob':{const rnd=blockRng(o.seed||7),n=7,pts=[];for(let i=0;i<n;i++){const a=i*2*P/n,r=.72+rnd()*.28;pts.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r])}
      const mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];let s=mid(pts[n-1],pts[0]);c.moveTo(s[0],s[1]);for(let i=0;i<n;i++){const p=pts[i],q=mid(p,pts[(i+1)%n]);c.quadraticCurveTo(p[0],p[1],q[0],q[1])}c.closePath();break}
    default:c.rect(x,y,w,h)}
  return 'nonzero'}
function drawBlock(c,o){const k=scaleOf(c),m=Math.min(o.w,o.h);c.save();
  c.translate(o.x+o.w/2,o.y+o.h/2);if(o.rot)c.rotate(o.rot*Math.PI/180);
  c.globalAlpha=o.opacity==null?1:o.opacity;if(o.blend)c.globalCompositeOperation=o.blend;
  if(o.shadow==='soft'){c.shadowColor='rgba(30,20,10,.28)';c.shadowBlur=m*.08*k;c.shadowOffsetY=m*.03*k}else if(o.shadow==='drop'){c.shadowColor='rgba(20,14,8,.85)';c.shadowBlur=0;c.shadowOffsetX=m*.035*k;c.shadowOffsetY=m*.045*k}
  const x=-o.w/2,y=-o.h/2,rule=blockPath(c,o,x,y,o.w,o.h);
  let paint=o.color||'#000';
  if(o.fill==='grad'){const c2=HEX.test(o.color2)?o.color2:'#ffffff',d=o.gdir||'v';let g;
    if(d==='radial')g=c.createRadialGradient(0,0,0,0,0,Math.max(o.w,o.h)*.6);else if(d==='h')g=c.createLinearGradient(x,0,x+o.w,0);else if(d==='d')g=c.createLinearGradient(x,y,x+o.w,y+o.h);else g=c.createLinearGradient(0,y,0,y+o.h);
    g.addColorStop(0,o.color||'#000');g.addColorStop(1,c2);paint=g}
  if(o.fill==='line'){c.strokeStyle=paint;c.lineWidth=Math.max(1/k,(o.lw||.04)*m);c.lineJoin='round';c.stroke()}else{c.fillStyle=paint;c.fill(rule)}
  c.restore()}
/* 缩略图（左栏） */
function blockThumb(kind,size,color){const d=window.devicePixelRatio||1,cv=document.createElement('canvas');cv.width=cv.height=Math.round(size*d);cv.style.width=cv.style.height=size+'px';
  const g=cv.getContext('2d');g.scale(d,d);const K=BLOCK_KINDS[kind],ar=K.ar,box=size*.78,w=ar>=1?box:box*ar,hh=w/ar;
  const o=newBlock(kind,size/2,size/2,1,color);o.x=(size-w)/2;o.y=(size-hh)/2;o.w=w;o.h=hh;drawBlock(g,o);return cv}
