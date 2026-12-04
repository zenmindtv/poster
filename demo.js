/* 海报设计 Poster V9 · 示例照片（程序生成的原创风景，不是摄影作品）
   用于模板缩略图预览和「试用示例照片」。 */
'use strict';
function demoRng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function demoPhotos(){
  const out=[];
  const mk=(name,w,h,draw,seed)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),R=demoRng(seed);draw(g,w,h,R);grain(g,w,h,R);out.push({id:'demo-'+out.length,name,src:c.toDataURL('image/jpeg',.88)})};
  const lin=(g,y0,y1,stops)=>{const gr=g.createLinearGradient(0,y0,0,y1);stops.forEach((s,i)=>gr.addColorStop(i/(stops.length-1),s));return gr};
  const glow=(g,x,y,r,col,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=a;g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1};
  const ridge=(g,w,h,base,amp,rough,col,R)=>{let pts=[[0,base],[w,base]];for(let k=0;k<7;k++){const n=[];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];n.push(a,[(a[0]+b[0])/2,(a[1]+b[1])/2+(R()-.5)*amp*Math.pow(rough,k)])}n.push(pts[pts.length-1]);pts=n}
    g.beginPath();g.moveTo(0,h);pts.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(w,h);g.closePath();g.fillStyle=col;g.fill()};
  function grain(g,w,h,R){const d=g.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){const n=(R()-.5)*14;a[i]+=n;a[i+1]+=n;a[i+2]+=n}g.putImageData(d,0,0);
    const v=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.max(w,h)*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=v;g.fillRect(0,0,w,h)}
  mk('晨光山脊',1200,1500,(g,w,h,R)=>{g.fillStyle=lin(g,0,h*.7,['#3d5b80','#8fa6c0','#e9c3a5','#f6d6b0']);g.fillRect(0,0,w,h);glow(g,w*.68,h*.42,w*.5,'#fff1d6',.9);
    ['#9aa7b8','#7a879c','#58657b','#3a4659','#222b39'].forEach((c,i)=>ridge(g,w,h,h*(.45+i*.08),h*.22,.55,c,R));glow(g,w*.5,h*.6,w*.7,'#f3e3d0',.25)},11);
  mk('海边黄昏',1500,1000,(g,w,h,R)=>{g.fillStyle=lin(g,0,h*.58,['#2b2a4c','#7d4b6e','#e0795a','#f6b56b']);g.fillRect(0,0,w,h*.58);glow(g,w*.42,h*.56,h*.5,'#ffd59a',.95);
    g.fillStyle='#f9d38a';g.beginPath();g.arc(w*.42,h*.58,h*.07,Math.PI,0);g.fill();
    g.fillStyle=lin(g,h*.58,h,['#c4705c','#5a3a55','#1d1e33']);g.fillRect(0,h*.58,w,h*.42);
    for(let i=0;i<220;i++){const y=h*.585+Math.pow(R(),1.6)*h*.42,x=w*.42+(R()-.5)*w*(.08+(y-h*.58)/h*1.1),l=8+R()*60;g.fillStyle='rgba(255,214,150,'+(.5-(y-h*.58)/h)+')';g.fillRect(x,y,l,2)}},23);
  mk('城市夜色',1200,1500,(g,w,h,R)=>{g.fillStyle=lin(g,0,h,['#0b1530','#1c2c5a','#33305a','#3a2140']);g.fillRect(0,0,w,h);
    for(let i=0;i<34;i++){const bw=40+R()*110,bh=h*(.18+R()*.5),x=R()*w;g.fillStyle='rgb('+(14+R()*14)+','+(18+R()*14)+','+(34+R()*20)+')';g.fillRect(x,h-bh,bw,bh);
      for(let yy=h-bh+12;yy<h-10;yy+=22)for(let xx=x+8;xx<x+bw-10;xx+=16)if(R()<.38){g.fillStyle=R()<.7?'rgba(255,210,140,.85)':'rgba(170,210,255,.8)';g.fillRect(xx,yy,7,10)}}
    for(let i=0;i<40;i++)glow(g,R()*w,h*(.55+R()*.45),20+R()*70,R()<.5?'#ffcf8a':'#ff8fb1',.35)},37);
  mk('雾中森林',1200,1500,(g,w,h,R)=>{g.fillStyle=lin(g,0,h,['#c9d3cf','#a9b9b2','#7d918a','#4b5d55']);g.fillRect(0,0,w,h);
    for(let layer=0;layer<5;layer++){const col=['#9fb0aa','#829690','#647a73','#465b54','#2c3b35'][layer],base=h*(.4+layer*.12);
      for(let i=0;i<26;i++){const x=R()*w,th=h*(.18+R()*.22)*(1+layer*.15),tw=th*.28;g.fillStyle=col;g.beginPath();g.moveTo(x,base-th);g.lineTo(x+tw/2,base);g.lineTo(x-tw/2,base);g.fill()}
      g.fillStyle=col;g.fillRect(0,base-2,w,h);glow(g,w*.5,base-h*.05,w*.8,'#e6ece8',.18)}},41);
  mk('沙丘',1500,1000,(g,w,h,R)=>{g.fillStyle=lin(g,0,h*.55,['#5f8fc2','#a9c6dd','#efe0c6']);g.fillRect(0,0,w,h);
    const dune=(base,amp,c1,c2,ph)=>{g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=10)g.lineTo(x,base+Math.sin(x/w*Math.PI*1.6+ph)*amp+Math.sin(x/w*7+ph)*amp*.15);g.lineTo(w,h);g.closePath();g.fillStyle=lin(g,base-amp,h,[c1,c2]);g.fill()};
    dune(h*.56,h*.06,'#e6b483','#c98a58',1);dune(h*.68,h*.08,'#d99a63','#a8653a',2.4);dune(h*.82,h*.07,'#c9844c','#7d4524',4)},53);
  mk('花',1200,1200,(g,w,h,R)=>{g.fillStyle=lin(g,0,h,['#f3d9de','#e8c4cf','#cfd9c2']);g.fillRect(0,0,w,h);for(let i=0;i<30;i++)glow(g,R()*w,R()*h,60+R()*160,R()<.5?'#ffffff':'#f7b8c8',.35);
    g.save();g.translate(w*.52,h*.48);for(let k=0;k<3;k++)for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.fillStyle=['#e98ea6','#f2b0c1','#fbd5df'][k];g.beginPath();g.ellipse(0,-h*(.17-k*.045),w*(.07-k*.012),h*(.15-k*.035),0,0,7);g.fill()}
    g.fillStyle='#e9b84a';g.beginPath();g.arc(0,0,w*.05,0,7);g.fill();g.restore()},67);
  return out;
}
