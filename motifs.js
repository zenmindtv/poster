/* 海报设计 Poster V9.2 · 节日装饰图案（程序画的原创线描，和「写信」的节日纸同一套视觉语言）
   每个图案画在一个本地坐标系里：宽 100，高 100/ar。o = {x,y,w,h,motif,colors,rot,opacity,seed}
   普通 <script>，file:// 可用。 */
'use strict';
function motifRng(seed){let a=(seed>>>0)||1;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const MOTIFS={
  /* ---------- 中国节日 ---------- */
  lantern:{name:'灯笼',ar:.62,colors:['#d8352a','#e9bd5c'],draw(c,H,[red,gold]){
    c.strokeStyle=gold;c.lineWidth=1.6;c.beginPath();c.moveTo(50,0);c.lineTo(50,22);c.stroke();
    c.fillStyle=gold;rr(c,30,20,40,9,2);c.fill();rr(c,32,H-42,36,9,2);c.fill();
    const cy=(29+H-42)/2,ry=(H-42-29)/2+3;c.fillStyle=red;c.beginPath();c.ellipse(50,cy,47,ry,0,0,7);c.fill();
    c.save();c.beginPath();c.ellipse(50,cy,47,ry,0,0,7);c.clip();c.strokeStyle=gold;c.globalAlpha*=.75;c.lineWidth=1.4;
    for(const rx of[33,17])c.beginPath(),c.ellipse(50,cy,rx,ry,0,0,7),c.stroke();c.beginPath();c.moveTo(50,cy-ry);c.lineTo(50,cy+ry);c.stroke();
    c.globalAlpha/=.75;const g=c.createLinearGradient(8,0,92,0);g.addColorStop(0,'rgba(0,0,0,.25)');g.addColorStop(.35,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(0,0,0,.3)');c.fillStyle=g;c.fillRect(0,0,100,H);c.restore();
    c.strokeStyle=gold;c.lineWidth=1.8;for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(50+i*2.2,H-33);c.lineTo(50+i*3.4,H-2);c.stroke()}
    c.fillStyle=gold;c.beginPath();c.arc(50,H-34,3.2,0,7);c.fill()}},
  cloud:{name:'祥云',ar:2,colors:['#e9bd5c'],draw(c,H,[g]){
    c.strokeStyle=g;c.lineWidth=2.6;c.lineCap='round';c.lineJoin='round';
    c.beginPath();c.moveTo(6,42);c.bezierCurveTo(-2,30,10,20,22,25);c.bezierCurveTo(22,9,42,4,50,15);c.bezierCurveTo(58,2,82,6,80,22);c.bezierCurveTo(96,20,100,38,88,42);c.closePath();c.stroke();
    spiral(c,30,30,8,1);spiral(c,62,24,7,-1);c.beginPath();c.moveTo(14,42);c.bezierCurveTo(22,36,34,38,38,42);c.stroke()}},
  fret:{name:'回纹角',ar:1,colors:['#e9bd5c'],draw(c,H,[g]){
    c.strokeStyle=g;c.lineWidth=3;c.lineCap='square';c.beginPath();c.moveTo(4,96);c.lineTo(4,4);c.lineTo(96,4);c.moveTo(18,96);c.lineTo(18,18);c.lineTo(96,18);
    c.moveTo(32,70);c.lineTo(32,32);c.lineTo(70,32);c.lineTo(70,56);c.lineTo(46,56);c.lineTo(46,46);c.stroke()}},
  plum:{name:'梅花',ar:1.5,colors:['#4a2e22','#e05a6a'],draw(c,H,[br,fl],R){
    c.strokeStyle=br;c.lineCap='round';const seg=(x,y,x2,y2,w)=>{c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+x2)/2+3,(y+y2)/2-4,x2,y2);c.stroke()};
    seg(0,H*.95,38,H*.55,5);seg(38,H*.55,70,H*.35,3.4);seg(70,H*.35,98,H*.12,2);seg(38,H*.55,52,H*.9,2.2);seg(60,H*.42,72,H*.7,1.6);seg(20,H*.75,24,H*.45,2);
    for(const[x,y,s]of[[38,H*.55,1],[70,H*.35,.9],[96,H*.13,.7],[52,H*.88,.8],[24,H*.44,.85],[72,H*.7,.65],[84,H*.24,.6],[12,H*.84,.7]])flower5(c,x,y,7*s,fl,R())}},
  moon:{name:'圆月',ar:1,colors:['#f6dc98','#c9a35a'],draw(c,H,[m,sh]){
    for(const[r,a]of[[50,.08],[44,.1]]){c.globalAlpha*=a;c.fillStyle=m;c.beginPath();c.arc(50,50,r,0,7);c.fill();c.globalAlpha/=a}
    const g=c.createRadialGradient(42,42,4,50,50,36);g.addColorStop(0,'#fffaf0');g.addColorStop(.7,m);g.addColorStop(1,sh);c.fillStyle=g;c.beginPath();c.arc(50,50,36,0,7);c.fill();
    c.globalAlpha*=.28;c.fillStyle=sh;c.beginPath();c.ellipse(46,58,9,7,0,0,7);c.fill();c.beginPath();c.arc(55,50,5,0,7);c.fill();c.beginPath();c.ellipse(55,40,1.8,7,-.2,0,7);c.fill();c.beginPath();c.ellipse(59,41,1.7,6,.25,0,7);c.fill();
    c.beginPath();c.arc(30,38,3,0,7);c.arc(64,66,2.4,0,7);c.fill();c.globalAlpha/=.28}},
  osmanthus:{name:'桂花',ar:1.4,colors:['#5f7a46','#f2b93b'],draw(c,H,[lf,fl],R){
    c.strokeStyle='#8a6a3a';c.lineWidth=2;c.lineCap='round';c.beginPath();c.moveTo(2,H-2);c.quadraticCurveTo(40,H*.7,96,H*.25);c.stroke();
    c.fillStyle=lf;for(const[x,y,a]of[[22,H*.82,-.9],[40,H*.66,.7],[58,H*.56,-.8],[76,H*.42,.6],[90,H*.3,-.5]]){c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.ellipse(0,-9,4.5,11,0,0,7);c.fill();c.restore()}
    for(const[x,y]of[[30,H*.62],[48,H*.5],[66,H*.62],[84,H*.38],[56,H*.72],[36,H*.84]])for(let i=0;i<5;i++){const a=R()*6.3,d=R()*6;floret(c,x+Math.cos(a)*d,y+Math.sin(a)*d,2.2,fl)}}},
  willow:{name:'柳枝',ar:.8,colors:['#6f9a5a'],draw(c,H,[g],R){
    c.lineCap='round';const n=7;for(let k=0;k<n;k++){const x0=6+k*(88/(n-1))+(R()-.5)*8,len=H*(.45+R()*.5),sw=(R()-.5)*22,ph=R()*6;
      const pt=t=>[x0+sw*Math.sin(t*1.6)+Math.sin(t*5+ph)*1.6,len*t];
      c.strokeStyle=g;c.globalAlpha*=.75;c.lineWidth=.9;c.beginPath();for(let t=0;t<=1.001;t+=.05){const[x,y]=pt(t);t?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();c.globalAlpha/=.75;
      c.fillStyle=g;let t=.08;while(t<.98){const[x,y]=pt(t),sd=R()<.5?-1:1,s=2.4+t*3.6+R()*1.5;c.save();c.translate(x,y);c.rotate(sd*(.55+R()*.5));c.globalAlpha*=.75+R()*.25;c.beginPath();c.ellipse(0,s*.65,s*.24,s*.7,0,0,7);c.fill();c.restore();t+=.045+R()*.05}}}},
  swallow:{name:'燕子',ar:1.6,colors:['#22352c'],draw(c,H,[k]){
    c.fillStyle=k;c.beginPath();c.moveTo(50,30);c.bezierCurveTo(36,16,18,10,2,14);c.bezierCurveTo(20,20,34,30,42,38);c.bezierCurveTo(36,46,26,58,22,62);c.lineTo(34,52);c.lineTo(46,44);
    c.bezierCurveTo(56,44,64,40,70,34);c.bezierCurveTo(78,28,90,26,98,28);c.bezierCurveTo(86,22,72,24,62,30);c.bezierCurveTo(60,24,56,22,52,24);c.closePath();c.fill()}},
  rain:{name:'细雨',ar:1,colors:['#7d9a8a'],draw(c,H,[k],R){c.strokeStyle=k;c.lineWidth=1.1;c.lineCap='round';c.globalAlpha*=.8;for(let i=0;i<46;i++){const x=R()*104-2,y=R()*H,l=6+R()*8;c.beginPath();c.moveTo(x,y);c.lineTo(x-l*.3,y+l);c.stroke()}}},
  chrysanthemum:{name:'菊花',ar:1,colors:['#e3a23a','#b8601d'],draw(c,H,[p,ctr]){
    for(const[n,len,wid,off,a]of[[22,42,5.4,.0,.85],[18,32,5,.14,1],[14,22,4.4,.3,1]]){c.fillStyle=p;for(let i=0;i<n;i++){c.save();c.translate(50,50);c.rotate(i/n*Math.PI*2+off);c.globalAlpha*=a;c.beginPath();c.ellipse(0,-len*.55,wid,len*.5,0,0,7);c.fill();
      c.strokeStyle=ctr;c.globalAlpha*=.35;c.lineWidth=.8;c.stroke();c.restore()}}
    c.fillStyle=ctr;c.beginPath();c.arc(50,50,7,0,7);c.fill()}},
  hills:{name:'远山',ar:3,colors:['#7d8b7a'],draw(c,H,[k],R){
    for(let l=0;l<3;l++){c.fillStyle=k;c.globalAlpha*=[.35,.55,.85][l];c.beginPath();c.moveTo(0,H);const base=H*(.35+l*.2);for(let x=0;x<=100;x+=4)c.lineTo(x,base-Math.abs(Math.sin(x/100*Math.PI*(2+l)+l))*H*.32*(1-l*.2)-R()*1.5);c.lineTo(100,H);c.closePath();c.fill();c.globalAlpha/=[.35,.55,.85][l]}}},
  /* ---------- 西方节日 ---------- */
  holly:{name:'冬青',ar:1.2,colors:['#2f6b45','#d8342f'],draw(c,H,[lf,be]){
    const leaf=(a)=>{c.save();c.translate(50,H*.55);c.rotate(a);c.fillStyle=lf;c.beginPath();c.moveTo(0,0);for(let i=0;i<=8;i++){const t=i/8;c.lineTo(t*46,-11*Math.sin(Math.PI*t)*(i%2?.62:1))}for(let i=8;i>=0;i--){const t=i/8;c.lineTo(t*46,11*Math.sin(Math.PI*t)*(i%2?.62:1))}c.fill();
      c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;c.beginPath();c.moveTo(4,0);c.lineTo(42,0);c.stroke();c.restore()};
    leaf(-2.6);leaf(-.5);leaf(1.2);for(const[x,y,r]of[[47,H*.5,6],[56,H*.56,6],[46,H*.62,5.4]]){c.fillStyle=be;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle='rgba(255,255,255,.65)';c.beginPath();c.arc(x-2,y-2,1.5,0,7);c.fill()}}},
  bauble:{name:'彩球',ar:.42,colors:['#d8342f','#e3c56f'],draw(c,H,[b,g]){
    c.strokeStyle=g;c.lineWidth=1.4;c.beginPath();c.moveTo(50,0);c.lineTo(50,H-100);c.stroke();c.fillStyle=g;rr(c,40,H-102,20,10,2);c.fill();
    const cy=H-46;const gr=c.createRadialGradient(36,cy-16,4,50,cy,44);gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(.25,b);gr.addColorStop(1,b);c.fillStyle=gr;c.beginPath();c.arc(50,cy,44,0,7);c.fill();
    c.strokeStyle=g;c.lineWidth=2;c.globalAlpha*=.8;c.beginPath();c.ellipse(50,cy,44,10,0,0,Math.PI);c.stroke();c.beginPath();c.ellipse(50,cy-18,38,7,0,0,Math.PI);c.stroke();c.globalAlpha/=.8}},
  snowflake:{name:'雪花',ar:1,colors:['#ffffff'],draw(c,H,[k]){
    c.strokeStyle=k;c.lineWidth=3;c.lineCap='round';for(let i=0;i<6;i++){c.save();c.translate(50,50);c.rotate(i*Math.PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-44);
      for(const[y,l]of[[-18,10],[-30,8],[-40,5]]){c.moveTo(0,y);c.lineTo(-l,y-l);c.moveTo(0,y);c.lineTo(l,y-l)}c.stroke();c.restore()}
    c.fillStyle=k;c.beginPath();c.arc(50,50,4,0,7);c.fill()}},
  tree:{name:'圣诞树',ar:.72,colors:['#2f6b45','#e3c56f','#d8342f'],draw(c,H,[g,st,dot]){
    c.fillStyle='#6b4a2e';c.fillRect(43,H-16,14,16);c.fillStyle=g;
    for(const[y,w]of[[H*.2,30],[H*.4,40],[H*.6,48]]){c.beginPath();c.moveTo(50,y-H*.18);c.lineTo(50+w,y+H*.22);c.lineTo(50-w,y+H*.22);c.closePath();c.fill()}
    c.strokeStyle=st;c.lineWidth=1.6;c.globalAlpha*=.85;c.beginPath();c.moveTo(30,H*.42);c.quadraticCurveTo(52,H*.5,72,H*.4);c.moveTo(22,H*.66);c.quadraticCurveTo(52,H*.76,82,H*.62);c.stroke();c.globalAlpha/=.85;
    for(const[x,y,cc]of[[38,H*.47,dot],[64,H*.44,st],[30,H*.7,st],[56,H*.72,dot],[78,H*.66,dot],[50,H*.3,dot]]){c.fillStyle=cc;c.beginPath();c.arc(x,y,3.4,0,7);c.fill()}
    star5(c,50,H*.04,9,st)}},
  firework:{name:'烟花',ar:1,colors:['#f2c964','#f39ac0'],draw(c,H,[a,b]){
    c.lineCap='round';for(const[r,n,col,w]of[[46,22,a,1.8],[28,14,b,1.5]]){for(let i=0;i<n;i++){const t=i/n*Math.PI*2+(r>40?0:.12),cs=Math.cos(t),sn=Math.sin(t);c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(50+cs*r*.3,50+sn*r*.3);c.lineTo(50+cs*r*.85,50+sn*r*.85);c.stroke();
      c.fillStyle=col;c.beginPath();c.arc(50+cs*r,50+sn*r,w*1.1,0,7);c.fill()}}c.fillStyle=a;c.beginPath();c.arc(50,50,3,0,7);c.fill()}},
  heart:{name:'爱心',ar:1.05,colors:['#d9456a'],draw(c,H,[k]){c.fillStyle=k;shapePath(c,'heart',0,0,100,H);c.fill()}},
  hearts:{name:'爱心组',ar:1.2,colors:['#d9456a','#f08aa2'],draw(c,H,[a,b]){
    const hh=(x,y,s,f,stroke)=>{c.save();c.translate(x,y);c.scale(s,s);shapePath(c,'heart',-50,-50,100,100);if(stroke){c.lineWidth=4/s*3;c.strokeStyle=f;c.stroke()}else{c.fillStyle=f;c.fill()}c.restore()};
    hh(40,H*.45,.62,a);hh(76,H*.3,.32,b);hh(80,H*.72,.26,a,true);hh(16,H*.78,.2,b)}},
  rings:{name:'对戒',ar:1.5,colors:['#c9a24f'],draw(c,H,[g]){
    c.strokeStyle=g;c.lineWidth=5;c.beginPath();c.arc(38,H*.58,24,0,7);c.stroke();c.beginPath();c.arc(62,H*.58,24,0,7);c.stroke();
    c.fillStyle='#ffffff';c.strokeStyle=g;c.lineWidth=1.6;c.beginPath();c.moveTo(38,H*.58-24-12);c.lineTo(44,H*.58-24-6);c.lineTo(38,H*.58-24+1);c.lineTo(32,H*.58-24-6);c.closePath();c.fill();c.stroke()}},
  /* ---------- 派对 ---------- */
  balloons:{name:'气球',ar:.62,colors:['#f07a8a','#5cb8c9','#f5b83d'],draw(c,H,cols){
    const knot=H*.95;for(const[x,y,r,ci]of[[34,26,24,0],[68,36,22,1],[46,60,21,2]]){c.strokeStyle='#b49a86';c.lineWidth=1;c.beginPath();c.moveTo(x,y+r*1.15);c.quadraticCurveTo(x-6,(y+knot)/2+10,50,knot);c.stroke()}
    for(const[x,y,r,ci]of[[34,26,24,0],[68,36,22,1],[46,60,21,2]]){c.fillStyle=cols[ci]||cols[0];c.beginPath();c.ellipse(x,y,r,r*1.15,0,0,7);c.fill();c.beginPath();c.moveTo(x-3,y+r*1.15+4);c.lineTo(x,y+r*1.15-1);c.lineTo(x+3,y+r*1.15+4);c.fill();
      c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.ellipse(x-r*.4,y-r*.45,r*.16,r*.28,-.5,0,7);c.fill()}}},
  bunting:{name:'彩旗',ar:5,colors:['#f07a8a','#f5b83d','#5cb8c9','#8fc46e'],draw(c,H,cols){
    const sag=H*.35;c.strokeStyle='#b49a86';c.lineWidth=.8;c.beginPath();c.moveTo(0,2);c.quadraticCurveTo(50,2+sag*2,100,2);c.stroke();
    const n=9;for(let i=0;i<n;i++){const t=(i+.5)/n,x=t*100,y=2+sag*2*2*t*(1-t),fw=100/n*.7;c.fillStyle=cols[i%cols.length];c.beginPath();c.moveTo(x-fw/2,y);c.lineTo(x+fw/2,y);c.lineTo(x,y+H*.62);c.closePath();c.fill()}}},
  confetti:{name:'彩纸屑',ar:1,colors:['#f07a8a','#f5b83d','#5cb8c9','#a98be0'],draw(c,H,cols,R){
    for(let i=0;i<70;i++){const x=R()*100,y=R()*H,col=cols[i%cols.length],k=R();c.fillStyle=col;c.strokeStyle=col;c.save();c.translate(x,y);c.rotate(R()*6.3);
      if(k<.4)c.fillRect(-2.4,-1,4.8,2);else if(k<.7){c.beginPath();c.arc(0,0,1.5,0,7);c.fill()}else{c.lineWidth=1.1;c.beginPath();c.moveTo(-4,0);c.bezierCurveTo(-2,-3,0,3,2,0);c.bezierCurveTo(3,-2,4,1,5,0);c.stroke()}c.restore()}}},
  cake:{name:'蛋糕',ar:.95,colors:['#f6d4c8','#f07a8a','#f5b83d'],draw(c,H,[cake,icing,flame]){
    c.fillStyle='#e9e2d6';c.beginPath();c.ellipse(50,H-6,48,5,0,0,7);c.fill();c.fillStyle=cake;rr(c,8,H*.55,84,H*.4,5);c.fill();rr(c,22,H*.3,56,H*.28,5);c.fill();
    c.fillStyle=icing;for(const[x0,w,y]of[[8,84,H*.55],[22,56,H*.3]]){c.beginPath();c.moveTo(x0,y+6);for(let x=x0;x<=x0+w;x+=w/7)c.quadraticCurveTo(x+w/14,y+14,x+w/7,y+6);c.lineTo(x0+w,y);c.lineTo(x0,y);c.closePath();c.fill()}
    for(const x of[36,50,64]){c.fillStyle='#ffffff';c.fillRect(x-2,H*.14,4,H*.16);c.fillStyle=flame;c.beginPath();c.ellipse(x,H*.1,3,5.4,0,0,7);c.fill()}}},
  sparkle:{name:'星芒',ar:1,colors:['#e3c56f'],draw(c,H,[k]){c.fillStyle=k;c.beginPath();c.moveTo(50,0);c.quadraticCurveTo(54,46,100,50);c.quadraticCurveTo(54,54,50,100);c.quadraticCurveTo(46,54,0,50);c.quadraticCurveTo(46,46,50,0);c.fill()}},
  star:{name:'星星',ar:1,colors:['#e3c56f'],draw(c,H,[k]){star5(c,50,52,48,k)}}
};
const MOTIF_KEYS=Object.keys(MOTIFS);
/* 「装饰」面板里的分组 */
const MOTIF_GROUPS=[['中国节日',['lantern','cloud','fret','plum','moon','osmanthus','willow','swallow','rain','chrysanthemum','hills']],['西方节日',['tree','holly','bauble','snowflake','star','firework','heart','hearts','rings']],['派对',['balloons','bunting','confetti','cake','sparkle']]];

/* ---------- 小工具 ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function spiral(c,x,y,r,dir){c.beginPath();for(let t=0;t<=1;t+=.04){const a=dir*t*Math.PI*2.2,rad=r*(1-t*.75);const px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;t?c.lineTo(px,py):c.moveTo(px,py)}c.stroke()}
function flower5(c,x,y,r,col,rot){c.save();c.translate(x,y);c.rotate(rot*6.3);c.fillStyle=col;for(let i=0;i<5;i++){c.beginPath();c.arc(Math.cos(i*1.2566)*r*.62,Math.sin(i*1.2566)*r*.62,r*.5,0,7);c.fill()}
  c.fillStyle='#f6d26b';c.beginPath();c.arc(0,0,r*.28,0,7);c.fill();c.restore()}
function floret(c,x,y,r,col){c.fillStyle=col;for(let i=0;i<4;i++){c.beginPath();c.arc(x+Math.cos(i*1.5708)*r*.6,y+Math.sin(i*1.5708)*r*.6,r*.55,0,7);c.fill()}}
function star5(c,x,y,r,col){c.fillStyle=col;c.beginPath();for(let i=0;i<10;i++){const rad=i%2?r*.42:r,a=-Math.PI/2+i*Math.PI/5;i?c.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad):c.moveTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad)}c.closePath();c.fill()}
function drawMotif(c,o){const m=MOTIFS[o.motif];if(!m)return;const H=100/m.ar,cols=(Array.isArray(o.colors)&&o.colors.length?o.colors:m.colors);
  c.save();if(o.rot){c.translate(o.x+o.w/2,o.y+o.h/2);c.rotate(o.rot*Math.PI/180);c.translate(-o.x-o.w/2,-o.y-o.h/2)}
  c.translate(o.x,o.y);c.scale(o.w/100,o.h/H);c.globalAlpha=o.opacity==null?1:o.opacity;
  m.draw(c,H,m.colors.map((d,i)=>cols[i]||d),motifRng(o.seed||7));c.restore()}
