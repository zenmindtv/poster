/* 海报设计 Poster V9.1 · 印刷效果（孔版 / 网点印刷）
   原理：分色（把颜色拆成几种油墨的浓淡）→ 加网（每种油墨换成按浓淡变大小的网点，各色角度不同）
   → 叠印（油墨按正片叠底叠在纸上）→ 套印错位 + 油墨不匀 + 纸纹。
   全部在浏览器里逐像素计算，照片不离开本机。普通 <script>，file:// 可用。 */
'use strict';
const PRINT_PRESETS={
  mono:{name:'单色网点',inks:1,angles:[45]},
  duo:{name:'双色孔版',inks:2,angles:[45,15]},
  tri:{name:'三色叠印',inks:3,angles:[45,15,75]},
  news:{name:'报纸',inks:1,angles:[45]}
};
const PRINT_KEYS=Object.keys(PRINT_PRESETS);
const PRINT_RISO=['#3255a4','#f15060','#00a95c','#ffe800','#ff6c2f'];
function hexRgb(h){const m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h||'');return m?[parseInt(m[1],16),parseInt(m[2],16),parseInt(m[3],16)]:[0,0,0]}
function lum(h){const c=hexRgb(h);return(.299*c[0]+.587*c[1]+.114*c[2])/255}
/* 按当前配色给出一套默认参数：纸 = 配色里较浅的那个，第一种油墨 = 较深的那个，第二种 = 强调色 */
function printDefaults(preset,P,forPhoto){
  P=P||{bg:'#f2eee5',ink:'#1a1a18',accent:'#c8432b'};
  const light=lum(P.bg)>=lum(P.ink),paper=light?P.bg:P.ink,dark=light?P.ink:P.bg;
  let inks=[dark];
  if(preset==='duo')inks=[dark,P.accent];
  if(preset==='tri'){const third=PRINT_RISO.find(c=>c.toLowerCase()!==P.accent.toLowerCase()&&Math.abs(lum(c)-lum(P.accent))>.04)||PRINT_RISO[0];inks=[dark,P.accent,third]}
  const cfg={on:true,preset,inks,angles:PRINT_PRESETS[preset].angles.slice(),paper:forPhoto&&lum(paper)<.6?'#f2eee5':paper,dot:forPhoto?4:2,tone:0,misreg:3,grain:4,keepText:true,seed:(Math.random()*1e6)|0};
  if(preset==='news'){cfg.inks=['#262626'];cfg.paper='#e8e2d4';cfg.dot=7;cfg.grain=7;cfg.misreg=0}
  return cfg;
}
function sanitizePrint(p){
  if(!p||typeof p!=='object'||!PRINT_KEYS.includes(p.preset))return undefined;
  const n=PRINT_PRESETS[p.preset].inks,HEXR=/^#[0-9a-fA-F]{6}$/;
  const inks=(Array.isArray(p.inks)?p.inks:[]).filter(c=>HEXR.test(c)).slice(0,3);if(!inks.length)return undefined;
  const num=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
  const ang=(Array.isArray(p.angles)?p.angles:[]).map(a=>num(a,0,90,45));while(ang.length<inks.length)ang.push(PRINT_PRESETS[p.preset].angles[ang.length]||45);
  return{on:p.on!==false,preset:p.preset,inks:inks.slice(0,Math.max(1,Math.min(3,inks.length||n))),angles:ang.slice(0,inks.length),paper:HEXR.test(p.paper)?p.paper:'#f2eee5',
    dot:num(p.dot,1,10,4),tone:num(p.tone,-50,50,0),misreg:num(p.misreg,0,10,3),grain:num(p.grain,0,10,4),keepText:p.keepText!==false,seed:num(p.seed,0,1e9,1)|0};
}

/* ---------- 分色查找表：每种 RGB（32 级）对应各油墨的用量 ---------- */
const lutCache=new Map();
function separationLUT(inks,paper){
  const key=inks.join(',')+'|'+paper;if(lutCache.has(key))return lutCache.get(key);
  const n=inks.length,P=hexRgb(paper).map(v=>Math.max(8,v)),K=inks.map(h=>hexRgb(h).map((v,c)=>Math.max(0,-Math.log(Math.max(4,v)/P[c]))));
  const G=[];for(let i=0;i<n;i++){G[i]=[];for(let j=0;j<n;j++)G[i][j]=K[i][0]*K[j][0]+K[i][1]*K[j][1]+K[i][2]*K[j][2]}
  let tr=0;for(let i=1;i<n;i++)tr+=G[i][i];const step2=1/Math.max(1e-6,tr);
  const L=32,lut=new Float32Array(L*L*L*n),a=new Float64Array(n),b=new Float64Array(n);
  for(let r=0;r<L;r++)for(let g=0;g<L;g++)for(let bl=0;bl<L;bl++){
    const px=[(r+.5)*8,(g+.5)*8,(bl+.5)*8],T=px.map((v,c)=>Math.max(0,-Math.log(Math.max(4,v)/P[c])));
    /* 第一种（深色）油墨按明暗分配；其余油墨只负责扣掉深色之后剩下的颜色 */
    const Lp=.299*P[0]+.587*P[1]+.114*P[2],Lx=Math.min(1,(.299*px[0]+.587*px[1]+.114*px[2])/Lp),dk=1-Lx;
    a[0]=n===1?dk:Math.pow(Math.max(0,(dk-.12)/.88),1.25);
    if(n>1){const R=T.map((t,c)=>Math.max(0,t-a[0]*K[0][c]));
      for(let i=1;i<n;i++){b[i]=K[i][0]*R[0]+K[i][1]*R[1]+K[i][2]*R[2];a[i]=G[i][i]>0?Math.min(1,b[i]/G[i][i]/(n-1)):0}
      for(let it=0;it<60;it++)for(let i=1;i<n;i++){let gr=-b[i];for(let j=1;j<n;j++)gr+=G[i][j]*a[j];a[i]=Math.max(0,Math.min(1,a[i]-step2*gr*1.6))}}
    const o=((r*L+g)*L+bl)*n;for(let i=0;i<n;i++)lut[o+i]=a[i];
  }
  if(lutCache.size>12)lutCache.clear();lutCache.set(key,lut);return lut;
}
/* 网点形状：中心 0，四角 1；墨量超过这个值的位置上墨 → 圆点随浓度长大，最后连成棋盘 */
const SPOT=(()=>{const N=64,t=new Float32Array(N*N);for(let i=0;i<N;i++)for(let j=0;j<N;j++)t[i*N+j]=.5-.25*(Math.cos(2*Math.PI*(i+.5)/N)+Math.cos(2*Math.PI*(j+.5)/N));return t})();
function valueNoise(w,h,cell,seed){const R=demoRngP(seed),gw=Math.ceil(w/cell)+2,gh=Math.ceil(h/cell)+2,g=new Float32Array(gw*gh);for(let i=0;i<g.length;i++)g[i]=R();
  const out=new Float32Array(w*h);for(let y=0;y<h;y++){const fy=y/cell,iy=fy|0,ty=fy-iy,sy=ty*ty*(3-2*ty);for(let x=0;x<w;x++){const fx=x/cell,ix=fx|0,tx=fx-ix,sx=tx*tx*(3-2*tx),i0=iy*gw+ix;
    const a=g[i0]+(g[i0+1]-g[i0])*sx,b=g[i0+gw]+(g[i0+gw+1]-g[i0+gw])*sx;out[y*w+x]=a+(b-a)*sy}}return out}
function demoRngP(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}

/* 主函数：src（画布或图片）→ 新画布。unit = 1 个「海报短边的 1/1000」在这张图上是多少像素，用来让网点大小在预览和导出时看起来一致 */
function printImage(src,cfg,unit){
  const w=src.width||src.naturalWidth,h=src.height||src.naturalHeight;if(!w||!h)return src;
  const out=document.createElement('canvas');out.width=w;out.height=h;const c=out.getContext('2d');c.drawImage(src,0,0,w,h);
  let img;try{img=c.getImageData(0,0,w,h)}catch(e){return src}
  const d=img.data,n=cfg.inks.length,lut=separationLUT(cfg.inks,cfg.paper),R=demoRngP(cfg.seed||1);
  /* 1. 分色 + 浓淡调整 */
  const gamma=Math.pow(2,-(cfg.tone||0)/40),dens=[];for(let i=0;i<n;i++)dens.push(new Float32Array(w*h));
  for(let p=0,q=0;q<w*h;p+=4,q++){const o=(((d[p]>>3)*32+(d[p+1]>>3))*32+(d[p+2]>>3))*n;for(let i=0;i<n;i++){let a=lut[o+i];if(gamma!==1)a=Math.pow(a,gamma);dens[i][q]=a}}
  /* 每种油墨自动拉对比：最浓的 2% 推到接近满墨（最多放大 2.5 倍），浅处保持干净 */
  for(let i=0;i<n;i++){const D=dens[i],st=Math.max(1,(w*h/40000)|0),smp=[];for(let q=0;q<D.length;q+=st)smp.push(D[q]);smp.sort((x,y)=>x-y);const hi=smp[Math.floor(smp.length*.98)]||0;
    if(hi>.08){const k=Math.min(2.5,Math.max(1,.95/hi));if(k>1.01)for(let q=0;q<D.length;q++)D[q]=Math.min(1,D[q]*k)}}
  /* 2. 加网 + 套印错位 + 油墨不匀 */
  const pitch=Math.max(2.2,unit*(3+cfg.dot*1.25)),sharp=pitch*.5,mis=(cfg.misreg||0)*unit*.6,gr=(cfg.grain||0)/10;
  const inkNoise=gr>0?valueNoise(w,h,Math.max(4,pitch*3),cfg.seed+7):null;
  const P=hexRgb(cfg.paper),mul=[];for(let i=0;i<n;i++){const C=hexRgb(cfg.inks[i]);mul.push(C.map((v,ch)=>Math.min(1.25,v/Math.max(8,P[ch]))))}
  const res=new Float32Array(w*h*3);for(let q=0;q<w*h;q++){res[q*3]=P[0];res[q*3+1]=P[1];res[q*3+2]=P[2]}
  for(let i=0;i<n;i++){
    const ang=(cfg.angles[i]==null?45:cfg.angles[i])*Math.PI/180,co=Math.cos(ang),si=Math.sin(ang),D=dens[i],ox=i?(R()-.5)*2*mis:0,oy=i?(R()-.5)*2*mis:0,M=mul[i];
    for(let y=0;y<h;y++){const yy=y-oy;for(let x=0;x<w;x++){const xx=x-ox,u=(xx*co+yy*si)/pitch,v=(-xx*si+yy*co)/pitch,iu=Math.floor(u),iv=Math.floor(v);
      /* 取这个网格中心的浓度，整格一个圆点 */
      const cu=(iu+.5)*pitch,cv=(iv+.5)*pitch,sx=Math.round(cu*co-cv*si+ox),sy=Math.round(cu*si+cv*co+oy);
      const a=D[(sy<0?0:sy>=h?h-1:sy)*w+(sx<0?0:sx>=w?w-1:sx)];
      const sp=SPOT[(((v-iv)*64)|0)*64+(((u-iu)*64)|0)];let k=(a-sp)*sharp+.5;k=k<0?0:k>1?1:k;
      if(k>0&&inkNoise)k*=1-gr*.28*inkNoise[y*w+x];
      if(k<=0)continue;const q=(y*w+x)*3;res[q]*=1-k*(1-M[0]);res[q+1]*=1-k*(1-M[1]);res[q+2]*=1-k*(1-M[2])}}
  }
  /* 3. 纸纹 */
  for(let q=0,p=0;q<w*h;q++,p+=4){const g=gr>0?1+(R()-.5)*gr*.09:1;d[p]=res[q*3]*g;d[p+1]=res[q*3+1]*g;d[p+2]=res[q*3+2]*g;d[p+3]=255}
  c.putImageData(img,0,0);return out;
}
