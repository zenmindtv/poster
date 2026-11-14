/* 海报设计 V8 · 风格海报
   五种版式的几何和场景绘制。画板与千禧风的照片保持清晰，不使用油画、织纹或像素化。
   V8：底色、文字颜色、字体和字号统一用 design-tokens.js；场景插画一律平涂，不画阴影和渐变；
   画板、千禧风、书籍封面的照片约占 60%，文字不压照片。
   不依赖构建，普通 <script src>，file:// 可用。
   体育场、画架、千禧客厅都是原创矢量画面，不内置任何照片。 */
(function(root){
'use strict';
var LAYOUTS=[['cd','CD风格'],['stadium','体育场风格'],['easel','画板风格'],['crt','千禧风'],['book','书籍封面风格']];
var RATIO={cd:'4:5',stadium:'16:9',easel:'3:4',crt:'4:5',book:'3:4'};
var SIZES={'4:5':[1600,2000],'1:1':[1800,1800],'16:9':[1920,1080],'3:4':[1500,2000],'9:16':[1080,1920],A4:[1654,2339]};
var DEFAULT_BG={cd:'#F7F5F0',stadium:'#141414',easel:'#F7F5F0',crt:'#F7F5F0',book:'#141414'};

function rng(seed){var a=(seed||1)>>>0;return function(){a=a+0x6D2B79F5>>>0;var t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function rotatePoint(cx,cy,x,y,deg){
  var a=(deg||0)*Math.PI/180,dx=x-cx,dy=y-cy,co=Math.cos(a),si=Math.sin(a);
  return {x:cx+dx*co-dy*si,y:cy+dx*si+dy*co};
}
function unrotatePoint(cx,cy,x,y,deg){return rotatePoint(cx,cy,x,y,-(deg||0));}

function layoutMetrics(layout,W,H){
  if(layout==='stadium'){
    var screen={x:W*0.115,y:H*0.25,w:W*0.60,h:H*0.50};
    var board={x:W*0.09,y:H*0.21,w:W*0.82,h:H*0.60};
    var side={x:screen.x+screen.w+W*0.012,y:screen.y,w:board.x+board.w-(screen.x+screen.w)-W*0.028,h:screen.h};
    return {screen:screen,board:board,side:side,bezel:Math.max(10,W*0.012)};
  }
  if(layout==='easel'){
    var canvas={x:W*0.09,y:H*0.035,w:W*0.82,h:H*0.83};
    var lipX=W*0.02,lipTop=H*0.012,lipBot=H*0.040;
    var paint={x:canvas.x+lipX,y:canvas.y+lipTop,w:canvas.w-lipX*2,h:canvas.h-lipTop-lipBot};
    var clampBar={x:canvas.x+canvas.w*0.08,y:canvas.y-H*0.004,w:canvas.w*0.84,h:H*0.016};
    return {canvas:canvas,paint:paint,clamp:clampBar};
  }
  if(layout==='crt'){
    var screen={x:W*0.075,y:H*0.116,w:W*0.85,h:H*0.70};
    var bezelX=W*0.032,bezelTop=H*0.024,chin=H*0.064;
    var tv={x:screen.x-bezelX,y:screen.y-bezelTop,w:screen.w+bezelX*2,h:screen.h+bezelTop+chin};
    var cab={x:W*0.22,y:tv.y+tv.h-H*0.004,w:W*0.56,h:H*0.058};
    return {tv:tv,screen:screen,cabinet:cab};
  }
  if(layout==='book'){
    // 照片占左侧约 61%，右侧和底部是纯色区放书名、作者和题记
    return {photo:{x:0,y:0,w:W*0.68,h:H*0.90},column:{x:W*0.68,y:0,w:W*0.32,h:H*0.90},foot:{x:0,y:H*0.90,w:W,h:H*0.10}};
  }
  var photoW=W*0.46,photoH=H*0.34;
  var photo={x:(W-photoW)/2,y:H*0.305,w:photoW,h:photoH,rot:-2.3};
  var sheet={x:photo.x-W*0.055,y:photo.y-H*0.028,w:photo.w+W*0.11,h:photo.h+H*0.075,rot:photo.rot};
  return {
    photo:photo,
    sheet:sheet,
    mid:{x:W*0.14,y:H*0.27,w:W*0.70,h:H*0.46,rot:-6.2},
    back:{x:W*0.20,y:H*0.33,w:W*0.64,h:H*0.42,rot:5.4},
    sideL:{x:W*0.025,y:H*0.46,w:W*0.15,h:H*0.17,rot:-8},
    sideR:{x:W*0.735,y:H*0.50,w:W*0.145,h:H*0.14,rot:6}
  };
}

function build(layout,opt){
  opt=opt||{};
  var known=false,i;
  for(i=0;i<LAYOUTS.length;i++) if(LAYOUTS[i][0]===layout) known=true;
  if(!known) layout=LAYOUTS[0][0];
  var ratio=RATIO[layout];
  var wh=SIZES[ratio]||SIZES['4:5'];
  var W=wh[0],H=wh[1];
  var uid=opt.uid||function(){return 'id'+Math.random().toString(36).slice(2);};
  var photoAt=opt.photoAt||function(){return null;};
  var seedFn=opt.seed||function(){return 1;};
  var bg=opt.bg||DEFAULT_BG[layout];
  var m=layoutMetrics(layout,W,H);
  var objects=[];
  function text(text,x,y,w,size,role,extra){
    var o={id:uid(),type:'text',role:role||'文字',text:String(text),x:x,y:y,w:w,size:size,color:(extra&&extra.color)||'#f4efe9',weight:(extra&&extra.weight)||700,font:(extra&&extra.font)||'V3 NotoSerifSC',align:(extra&&extra.align)||'left',rot:(extra&&extra.rot)||0};
    if(extra){
      if(extra.writing)o.writing=extra.writing;
      if(extra.condense)o.condense=extra.condense;
      if(extra.plate)o.plate=extra.plate;
    }
    objects.push(o);
    return o;
  }
  function image(idx,x,y,w,h,role,extra){
    var o={id:uid(),type:'image',role:role||'照片',photoId:photoAt(idx)||null,x:x,y:y,w:Math.max(40,w),h:Math.max(40,h),fit:(extra&&extra.fit)||'cover',zoom:1,panX:0,panY:0,filter:'none',filterAmount:100,blend:'source-over',tint:null,rot:(extra&&extra.rot)||0,frame:(extra&&extra.frame)||'none',seed:seedFn()};
    if(extra){
      if(extra.pin)o.pin=true;
      if(extra.mask)o.mask={x:extra.mask.x,y:extra.mask.y,w:extra.mask.w,h:extra.mask.h};
      if(extra.styleFx)o.styleFx=extra.styleFx;
      if(extra.fit)o.fit=extra.fit;
    }
    objects.push(o);
    return o;
  }
  if(layout==='cd'){
    var p=m.photo,sh=m.sheet;
    text('OMNIPOTENT\nYOUTH SOCIETY',W*0.055,H*0.028,W*0.90,H*0.062,'主标题',{font:'V3 NotoSansSC',weight:900,color:'#16140f',align:'left',condense:0.74});
    image(0,p.x,p.y,p.w,p.h,'主图',{rot:p.rot,frame:'none',fit:'cover'});
    text('OMNIPOTENT YOUTH SOCIETY',p.x,p.y+p.h+H*0.034,p.w*0.7,H*0.013,'旁注',{font:'V3 NotoSansSC',weight:400,color:'#1F1F1F',rot:p.rot});
    text('万能青年旅店',W*0.89,H*0.25,W*0.06,H*0.03,'竖题',{font:'V3 NotoSerifSC',weight:700,color:'#1F1F1F',writing:'vertical',align:'center'});
    image(1,m.sideL.x,m.sideL.y,m.sideL.w,m.sideL.h,'侧图',{rot:m.sideL.rot,frame:'paper',fit:'cover'});
    image(2,m.sideR.x,m.sideR.y,m.sideR.w,m.sideR.h,'侧图',{rot:m.sideR.rot,frame:'paper',fit:'cover'});
    text('手帐',W*0.855,H*0.668,W*0.09,H*0.018,'胶带字',{font:'V3 NotoSansSC',weight:400,color:'#1F1F1F',rot:66,align:'center'});
    text('PLAY',(W-W*0.16)/2,H*0.908,W*0.16,H*0.026,'标记',{font:'V3 NotoSansSC',weight:700,color:'#f4efe6',align:'center',plate:'#16140f'});
  }else if(layout==='stadium'){
    var sc=m.screen,side=m.side;
    image(0,sc.x,sc.y,sc.w,sc.h,'大屏',{fit:'cover',pin:true,mask:{x:sc.x,y:sc.y,w:sc.w,h:sc.h}});
    text('主场之夜',W*0.08,H*0.095,W*0.36,H*0.052,'看台横幅',{font:'V3 NotoSansSC',weight:900,color:'#1c140e',rot:-11,align:'center'});
    text('2026 · 现场',W*0.55,H*0.108,W*0.32,H*0.038,'看台横幅',{font:'V3 NotoSansSC',weight:700,color:'#1c140e',rot:10,align:'center'});
    text('直播',side.x+side.w*0.08,side.y+side.h*0.38,side.w*0.84,Math.min(H*0.05,side.w*0.28),'小标签',{font:'V3 NotoSansSC',weight:900,color:'#f4efe8',align:'center',rot:0});
  }else if(layout==='easel'){
    var paint=m.paint;
    image(0,paint.x,paint.y,paint.w,paint.h,'画布',{fit:'cover',pin:true,mask:{x:paint.x,y:paint.y,w:paint.w,h:paint.h},rot:0});
    text('未命名习作',m.canvas.x+W*0.05,paint.y+paint.h+H*0.010,m.canvas.w*0.48,H*0.015,'落款',{font:'V3 NotoSansSC',weight:400,color:'#EDEBE6',align:'left'});
  }else if(layout==='crt'){
    var screen=m.screen;
    image(0,screen.x,screen.y,screen.w,screen.h,'屏幕',{fit:'cover',pin:true,mask:{x:screen.x,y:screen.y,w:screen.w,h:screen.h}});
    text('客厅 · 2001',W*0.075,H*0.024,W*0.60,H*0.022,'标题',{font:'V3 NotoSerifSC',weight:700,color:'#1F1F1F'});
    text('播放',screen.x+screen.w-W*0.15,screen.y+screen.h+H*0.024,W*0.11,H*0.016,'标签',{font:'V3 NotoSansSC',weight:700,color:'#f4efe8',align:'center'});
  }else if(layout==='book'){
    var ph=m.photo,col=m.column,ft=m.foot;
    image(0,ph.x,ph.y,ph.w,ph.h,'封面',{fit:'cover'});
    text('书名在这里',col.x+col.w*0.30,H*0.08,col.w*0.40,W*0.08,'标题',{font:'V3 NotoSerifSC',weight:700,color:'#EDEBE6',writing:'vertical',align:'center'});
    text('作者姓名',col.x+col.w*0.10,H*0.50,col.w*0.20,W*0.022,'作者',{font:'V3 NotoSansSC',weight:400,color:'#9C9A95',writing:'vertical'});
    text('A QUIET TITLE',col.x+col.w*0.72,H*0.50,col.w*0.20,W*0.022,'侧文',{font:'V3 NotoSansSC',weight:400,color:'#9C9A95',writing:'vertical'});
    text('在这里写一句短短的题记。',W*0.08,ft.y+H*0.018,W*0.60,W*0.034,'题记',{font:'V3 NotoSansSC',weight:400,color:'#EDEBE6'});
    text('署名',W*0.70,ft.y+H*0.026,W*0.22,W*0.022,'署名',{font:'V3 NotoSansSC',weight:400,color:'#9C9A95',align:'right'});
  }
  return {
    ratio:ratio,w:W,h:H,bg:bg,layout:layout,objects:objects,
    fxOil:false,fxOilAmt:0,
    fxCrt:false,fxCrtAmt:0,
    fxScan:false
  };
}

function resolveFx(kind){
  return {apply:false,kind:kind||'',amount:0};
}

function applyFxCanvas(src){
  return src;
}

function roundRect(ctx,x,y,w,h,r){
  r=Math.max(0,Math.min(r,Math.min(w,h)/2));
  ctx.beginPath();
  ctx.moveTo(x+r,y);
  ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);
  ctx.arcTo(x,y,x+w,y,r);
  ctx.closePath();
}
function paperPath(ctx,x,y,w,h,seed,rough){
  var R=rng(seed),n=22;
  function side(x0,y0,x1,y1,nx,ny,first){
    for(var i=0;i<=n;i++){
      var t=i/n,j=(i===0||i===n)?0:(R()-0.5)*2*rough;
      var px=x0+(x1-x0)*t+nx*j,py=y0+(y1-y0)*t+ny*j;
      if(first&&i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }
  }
  ctx.beginPath();
  side(x,y,x+w,y,0,1,true);
  side(x+w,y,x+w,y+h,-1,0,false);
  side(x+w,y+h,x,y+h,0,-1,false);
  side(x,y+h,x,y,1,0,false);
  ctx.closePath();
}
function fillPaper(ctx,box,color,seed,opt){
  opt=opt||{};
  var x=box.x,y=box.y,w=box.w,h=box.h,rot=(box.rot||0)*Math.PI/180;
  ctx.save();
  ctx.translate(x+w/2,y+h/2);
  ctx.rotate(rot);
  paperPath(ctx,-w/2,-h/2,w,h,seed,opt.rough==null?w*0.012:opt.rough);
  ctx.shadowColor='rgba(40,28,10,.28)';
  ctx.shadowBlur=Math.min(w,h)*0.04;
  ctx.shadowOffsetY=Math.min(w,h)*0.012;
  ctx.fillStyle=color;
  ctx.fill();
  ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  ctx.clip();
  if(opt.graph){
    ctx.strokeStyle='rgba(150,160,158,.45)';
    ctx.lineWidth=1;
    var step=Math.max(12,w*0.035),i;
    for(i=-h;i<h;i+=step){ctx.beginPath();ctx.moveTo(-w,i);ctx.lineTo(w,i);ctx.stroke();}
    for(i=-w;i<w;i+=step){ctx.beginPath();ctx.moveTo(i,-h);ctx.lineTo(i,h);ctx.stroke();}
  }
  var R=rng(seed+17);
  var k;
  for(k=0;k<5;k++){
    var sx=(R()-0.5)*w,sy=(R()-0.5)*h,rad=w*(0.08+R()*0.16);
    var g=ctx.createRadialGradient(sx,sy,0,sx,sy,rad);
    g.addColorStop(0,'rgba(90,60,30,.10)');
    g.addColorStop(1,'rgba(90,60,30,0)');
    ctx.fillStyle=g;ctx.fillRect(-w,-h,w*2,h*2);
  }
  ctx.strokeStyle='rgba(70,50,20,.18)';
  ctx.lineWidth=Math.max(1,w*0.004);
  for(k=0;k<4;k++){
    ctx.beginPath();
    ctx.moveTo(-w*0.4,(R()-0.5)*h);
    ctx.bezierCurveTo(-w*0.1,(R()-0.5)*h*0.3,w*0.15,(R()-0.5)*h*0.4,w*0.42,(R()-0.5)*h);
    ctx.stroke();
  }
  ctx.strokeStyle='rgba(255,255,255,.22)';
  ctx.lineWidth=Math.max(1,w*0.003);
  ctx.strokeRect(-w/2+2,-h/2+2,w-4,h-4);
  var edge=ctx.createLinearGradient(-w/2,0,w/2,0);
  edge.addColorStop(0,'rgba(60,40,10,.16)');
  edge.addColorStop(0.08,'rgba(60,40,10,0)');
  edge.addColorStop(0.92,'rgba(60,40,10,0)');
  edge.addColorStop(1,'rgba(60,40,10,.14)');
  ctx.fillStyle=edge;ctx.fillRect(-w/2,-h/2,w,h);
  ctx.restore();
}
function drawScribble(ctx,x,y,w,seed){
  var R=rng(seed);
  ctx.save();
  ctx.strokeStyle='rgba(35,30,20,.62)';
  ctx.lineWidth=Math.max(1.5,w*0.004);
  ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(x,y);
  var i;
  for(i=0;i<7;i++){
    var x1=x+w*(i+0.5)/7,x2=x+w*(i+1)/7;
    ctx.quadraticCurveTo(x1,y+(R()-0.45)*14,x2,y+(R()-0.5)*6);
  }
  ctx.stroke();
  ctx.restore();
}
function drawPaperclip(ctx,x,y,h){
  var w=h*0.38;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-0.18);
  ctx.translate(-w*0.5,-h*0.08);
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.lineWidth=Math.max(2.5,h*0.055);
  ctx.strokeStyle='#c8ccd0';
  ctx.beginPath();
  ctx.moveTo(w*0.22,h*0.96);
  ctx.lineTo(w*0.22,h*0.28);
  ctx.bezierCurveTo(w*0.22,h*0.04,w*0.78,h*0.04,w*0.78,h*0.28);
  ctx.lineTo(w*0.78,h*0.80);
  ctx.bezierCurveTo(w*0.78,h*0.98,w*0.40,h*0.98,w*0.40,h*0.76);
  ctx.lineTo(w*0.40,h*0.36);
  ctx.bezierCurveTo(w*0.40,h*0.22,w*0.60,h*0.22,w*0.60,h*0.36);
  ctx.lineTo(w*0.60,h*0.66);
  ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.55)';
  ctx.lineWidth=Math.max(1,h*0.016);
  ctx.stroke();
  ctx.restore();
}
function drawTape(ctx,x,y,w,h,rot){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(rot);
  ctx.fillStyle='rgba(236,230,214,.8)';
  roundRect(ctx,-w/2,-h/2,w,h,Math.min(w,h)*0.08);
  ctx.fill();
  ctx.strokeStyle='rgba(160,150,120,.35)';
  ctx.lineWidth=1;
  ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.4)';
  ctx.beginPath();
  ctx.moveTo(-w*0.4,-h*0.1);
  ctx.quadraticCurveTo(0,h*0.25,w*0.4,-h*0.05);
  ctx.stroke();
  ctx.restore();
}
function paintCd(ctx,s){
  var W=s.w,H=s.h,m=layoutMetrics('cd',W,H);
  var g=ctx.createRadialGradient(W*0.5,H*0.45,Math.min(W,H)*0.1,W*0.5,H*0.5,Math.max(W,H)*0.72);
  g.addColorStop(0,'rgba(255,255,240,.07)');
  g.addColorStop(1,'rgba(40,30,8,.16)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  var R=rng(3),n;
  ctx.fillStyle='rgba(50,40,15,.13)';
  for(n=0;n<220;n++) ctx.fillRect(R()*W,R()*H,R()*2.2,R()*1.4);
  fillPaper(ctx,m.back,'#f2eee6',11,{graph:true,rough:W*0.014});
  fillPaper(ctx,m.mid,'#e3d8c2',23,{rough:W*0.012});
  fillPaper(ctx,m.sheet,'#d2c4a4',41,{rough:W*0.01});
  drawScribble(ctx,W*0.08,H*0.175,W*0.28,5);
  drawScribble(ctx,W*0.46,H*0.168,W*0.34,9);
  ctx.save();
  ctx.strokeStyle='rgba(30,26,18,.7)';
  ctx.lineWidth=Math.max(1.2,W*0.0015);
  ctx.beginPath();
  ctx.moveTo(W*0.78,H*0.045);
  ctx.bezierCurveTo(W*0.84,H*0.02,W*0.9,H*0.07,W*0.86,H*0.09);
  ctx.bezierCurveTo(W*0.82,H*0.11,W*0.91,H*0.12,W*0.88,H*0.055);
  ctx.stroke();
  ctx.restore();
  drawTape(ctx,W*0.90,H*0.58,W*0.11,H*0.045,0.35);
  ctx.save();
  ctx.translate(W*0.015,H*0.34);
  ctx.rotate(-Math.PI/2);
  ctx.fillStyle='rgba(40,36,20,.45)';
  ctx.font='600 '+Math.round(H*0.012)+'px sans-serif';
  ctx.fillText('FILM  400',0,0);
  ctx.restore();
}
function paintStadium(ctx,s){
  var W=s.w,H=s.h,m=layoutMetrics('stadium',W,H);
  var sky=ctx.createLinearGradient(0,0,0,H);
  sky.addColorStop(0,s.bg||'#1B2838');
  sky.addColorStop(0.45,'#2a2426');
  sky.addColorStop(1,'#140e0c');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#1a120f';
  ctx.fillRect(0,0,W,H*0.06);
  ctx.strokeStyle='rgba(210,200,180,.25)';
  ctx.lineWidth=Math.max(2,H*0.008);
  var i;
  for(i=0;i<6;i++){
    ctx.beginPath();
    ctx.moveTo(W*(0.04+i*0.16),0);
    ctx.lineTo(W*(0.08+i*0.16),H*0.06);
    ctx.stroke();
  }
  function seats(x,y,w,h,rows,cols,seed,c1,c2){
    var R=rng(seed),rr,cc,rw=h/rows,cw=w/cols;
    for(rr=0;rr<rows;rr++){
      ctx.fillStyle=rr%2?c1:c2;
      for(cc=0;cc<cols;cc++){
        if(R()<0.08)continue;
        var px=x+cc*cw+cw*0.18,py=y+rr*rw+rw*0.22,pw=cw*0.64,ph=rw*0.55;
        roundRect(ctx,px,py,pw,ph,Math.min(pw,ph)*0.3);
        ctx.fill();
      }
    }
  }
  ctx.fillStyle='#4a342f';
  ctx.beginPath();
  ctx.moveTo(0,H*0.08);ctx.lineTo(W,H*0.05);ctx.lineTo(W,H*0.20);ctx.lineTo(0,H*0.24);ctx.closePath();
  ctx.fill();
  seats(W*0.03,H*0.09,W*0.94,H*0.13,5,42,8,'#6a3a34','#3e2a28');
  ctx.fillStyle='#c4a574';
  ctx.beginPath();
  ctx.moveTo(W*0.02,H*0.175);
  ctx.quadraticCurveTo(W*0.50,H*0.04,W*0.98,H*0.175);
  ctx.lineTo(W*0.98,H*0.235);
  ctx.quadraticCurveTo(W*0.50,H*0.11,W*0.02,H*0.245);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle='rgba(90,50,30,.25)';
  ctx.fill();
  var lights=rng(4);
  for(i=0;i<18;i++){
    var lx=W*(0.08+i*0.048),ly=H*(0.12+Math.sin(i/3)*0.01);
    ctx.fillStyle=lights()<0.5?'#f3e2b0':'#fff8e8';
    ctx.beginPath();ctx.arc(lx,ly,Math.max(2,W*0.0035),0,Math.PI*2);ctx.fill();
  }
  var board=m.board,sc=m.screen,side=m.side;
  ctx.fillStyle='#121216';
  roundRect(ctx,board.x,board.y,board.w,board.h,W*0.008);
  ctx.fill();
  ctx.fillStyle='#070709';
  ctx.fillRect(sc.x,sc.y,sc.w,sc.h);
  ctx.fillStyle='#1c1e24';
  ctx.fillRect(side.x,side.y,side.w,side.h);
  ctx.strokeStyle='rgba(255,255,255,.18)';
  ctx.lineWidth=2;
  for(i=0;i<4;i++){
    ctx.beginPath();
    ctx.moveTo(side.x+side.w*0.15,side.y+side.h*(0.18+i*0.08));
    ctx.lineTo(side.x+side.w*0.85,side.y+side.h*(0.18+i*0.08));
    ctx.stroke();
  }
  ctx.fillStyle='#3a241e';
  ctx.fillRect(0,H*0.82,W,H*0.18);
  seats(W*0.02,H*0.83,W*0.96,H*0.16,4,36,19,'#5c4038','#2c241f');
  var vig=ctx.createRadialGradient(W/2,H*0.45,W*0.2,W/2,H*0.5,W*0.7);
  vig.addColorStop(0,'rgba(0,0,0,0)');
  vig.addColorStop(1,'rgba(0,0,0,.35)');
  ctx.fillStyle=vig;ctx.fillRect(0,0,W,H);
}
function woodBeam(ctx,x1,y1,x2,y2,w1,w2,color,hi){
  var dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  ctx.beginPath();
  ctx.moveTo(x1+nx*w1,y1+ny*w1);
  ctx.lineTo(x2+nx*w2,y2+ny*w2);
  ctx.lineTo(x2-nx*w2,y2-ny*w2);
  ctx.lineTo(x1-nx*w1,y1-ny*w1);
  ctx.closePath();
  var g=ctx.createLinearGradient(x1-nx*w1,y1-ny*w1,x1+nx*w1,y1+ny*w1);
  g.addColorStop(0,hi);
  g.addColorStop(0.45,color);
  g.addColorStop(1,'#3a2618');
  ctx.fillStyle=g;
  ctx.fill();
  ctx.strokeStyle='rgba(42,26,14,.28)';
  ctx.lineWidth=Math.max(1,Math.min(w1,w2)*0.06);
  ctx.stroke();
}
function paintEasel(ctx,s){
  var W=s.w,H=s.h,m=layoutMetrics('easel',W,H);
  var wall=ctx.createLinearGradient(0,0,W*0.15,H);
  wall.addColorStop(0,'#f3ece3');
  wall.addColorStop(0.62,s.bg||'#E6E1DA');
  wall.addColorStop(1,'#d9d0c4');
  ctx.fillStyle=wall;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#cbbfae';
  ctx.fillRect(0,H*0.948,W,H*0.052);
  ctx.fillStyle='#b7aa98';
  ctx.fillRect(0,H*0.948,W,Math.max(2,H*0.005));
  ctx.fillStyle='rgba(70,52,34,.10)';
  ctx.beginPath();ctx.ellipse(W*0.5,H*0.942,W*0.38,H*0.014,0,0,Math.PI*2);ctx.fill();
  woodBeam(ctx,W*0.50,H*0.018,W*0.50,H*0.978,W*0.011,W*0.013,'#5e412e','#8d6848');
  woodBeam(ctx,W*0.22,H*0.09,W*0.045,H*0.972,W*0.015,W*0.022,'#7a5340','#d0a67a');
  woodBeam(ctx,W*0.78,H*0.09,W*0.955,H*0.972,W*0.015,W*0.022,'#7a5340','#d0a67a');
  woodBeam(ctx,W*0.07,H*0.905,W*0.93,H*0.905,H*0.008,H*0.008,'#6b4934','#c49870');
  var c=m.canvas;
  ctx.fillStyle='#5c3e2c';
  roundRect(ctx,c.x-W*0.01,c.y+c.h-H*0.006,c.w+W*0.02,H*0.02,H*0.004);
  ctx.fill();
  ctx.fillStyle='#9a704c';
  ctx.fillRect(c.x-W*0.01,c.y+c.h-H*0.006,c.w+W*0.02,H*0.005);
  ctx.fillStyle='rgba(48,34,22,.16)';
  ctx.fillRect(c.x+W*0.012,c.y+H*0.014,c.w,c.h);
  ctx.fillStyle='#c9baa6';
  ctx.beginPath();
  ctx.moveTo(c.x+c.w,c.y+H*0.01);
  ctx.lineTo(c.x+c.w+W*0.011,c.y+H*0.018);
  ctx.lineTo(c.x+c.w+W*0.011,c.y+c.h+H*0.012);
  ctx.lineTo(c.x+W*0.012,c.y+c.h+H*0.012);
  ctx.lineTo(c.x+W*0.012,c.y+c.h);
  ctx.lineTo(c.x+c.w,c.y+c.h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle='#f6f1e8';
  ctx.fillRect(c.x,c.y,c.w,c.h);
  ctx.strokeStyle='rgba(120,96,70,.22)';
  ctx.lineWidth=Math.max(2,W*0.003);
  ctx.strokeRect(c.x+W*0.008,c.y+H*0.006,c.w-W*0.016,c.h-H*0.012);
  var p=m.paint,lw=Math.max(3,W*0.004);
  ctx.fillStyle='#fbf9f4';
  ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.strokeStyle='rgba(72,52,34,.38)';
  ctx.lineWidth=lw;
  ctx.strokeRect(p.x-lw/2,p.y-lw/2,p.w+lw,p.h+lw);
}
function paintCrt(ctx,s){
  var W=s.w,H=s.h,m=layoutMetrics('crt',W,H);
  var wall=ctx.createLinearGradient(0,0,0,H);
  wall.addColorStop(0,'#efe8df');
  wall.addColorStop(1,s.bg||'#D5CFC6');
  ctx.fillStyle=wall;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#cfc6ba';
  ctx.fillRect(0,H*0.94,W,H*0.06);
  ctx.fillStyle='#b7ada0';
  ctx.fillRect(0,H*0.94,W,Math.max(2,H*0.004));
  var tv=m.tv,sc=m.screen,cab=m.cabinet,rad=Math.min(W,H)*0.018;
  ctx.fillStyle='rgba(58,46,34,.13)';
  ctx.beginPath();ctx.ellipse(W*0.5,cab.y+cab.h*0.92,W*0.34,H*0.012,0,0,Math.PI*2);ctx.fill();
  roundRect(ctx,tv.x+W*0.008,tv.y+H*0.012,tv.w,tv.h,rad);
  ctx.fillStyle='rgba(58,46,34,.12)';ctx.fill();
  var shell=ctx.createLinearGradient(tv.x,tv.y,tv.x+tv.w,tv.y+tv.h);
  shell.addColorStop(0,'#f7f3ed');
  shell.addColorStop(0.22,'#e6e0d6');
  shell.addColorStop(0.7,'#d0c9be');
  shell.addColorStop(1,'#b7b0a4');
  ctx.fillStyle=shell;
  roundRect(ctx,tv.x,tv.y,tv.w,tv.h,rad);ctx.fill();
  ctx.save();
  roundRect(ctx,tv.x,tv.y,tv.w,tv.h,rad);ctx.clip();
  var sheen=ctx.createLinearGradient(tv.x,tv.y,tv.x,tv.y+tv.h*0.16);
  sheen.addColorStop(0,'rgba(255,255,255,.5)');
  sheen.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=sheen;ctx.fillRect(tv.x,tv.y,tv.w,tv.h*0.16);
  ctx.restore();
  var pad=Math.max(10,W*0.012);
  ctx.fillStyle='#d8d2c8';
  roundRect(ctx,sc.x-pad*1.7,sc.y-pad*1.35,sc.w+pad*3.4,sc.h+pad*2.3,rad*0.75);ctx.fill();
  ctx.fillStyle='#1c1e22';
  roundRect(ctx,sc.x-pad,sc.y-pad*0.75,sc.w+pad*2,sc.h+pad*1.35,rad*0.6);ctx.fill();
  ctx.fillStyle='#0c0d10';
  roundRect(ctx,sc.x,sc.y,sc.w,sc.h,Math.max(8,W*0.006));ctx.fill();
  var deckY=sc.y+sc.h+pad*1.15;
  var deckBot=tv.y+tv.h-H*0.014;
  var deckH=deckBot-deckY;
  var deckX=tv.x+W*0.045,deckW=tv.w-W*0.09;
  if(deckH>12){
    ctx.fillStyle='#2a2d32';
    roundRect(ctx,deckX,deckY,deckW,deckH,Math.min(10,deckH*0.2));ctx.fill();
    ctx.fillStyle='#14161a';
    var slots=4,i,slotW=deckW*0.30,slotH=Math.max(3,deckH*0.075),slotX=deckX+deckW*0.055;
    for(i=0;i<slots;i++){
      roundRect(ctx,slotX,deckY+deckH*(0.22+i*0.16),slotW,slotH,slotH/2);ctx.fill();
    }
    function knob(cx,cy,r){
      var kg=ctx.createRadialGradient(cx-r*0.35,cy-r*0.35,r*0.1,cx,cy,r);
      kg.addColorStop(0,'#f8f5f0');
      kg.addColorStop(1,'#b3aea6');
      ctx.fillStyle=kg;
      ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#2c2e32';
      ctx.lineWidth=Math.max(1.5,r*0.14);
      ctx.beginPath();ctx.moveTo(cx,cy-r*0.15);ctx.lineTo(cx+r*0.08,cy-r*0.78);ctx.stroke();
    }
    var kr=Math.min(deckH*0.28,W*0.016);
    knob(deckX+deckW*0.48,deckY+deckH*0.5,kr);
    knob(deckX+deckW*0.60,deckY+deckH*0.5,kr);
    ctx.fillStyle='#e0b85a';
    ctx.beginPath();ctx.arc(deckX+deckW*0.72,deckY+deckH*0.5,Math.max(3,kr*0.22),0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#c9c2b7';
  ctx.beginPath();
  ctx.moveTo(cab.x+cab.w*0.22,cab.y);
  ctx.lineTo(cab.x+cab.w*0.78,cab.y);
  ctx.lineTo(cab.x+cab.w*0.94,cab.y+cab.h*0.62);
  ctx.lineTo(cab.x+cab.w*0.06,cab.y+cab.h*0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle='#b0a89c';
  roundRect(ctx,cab.x,cab.y+cab.h*0.58,cab.w,cab.h*0.36,H*0.006);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.35)';
  ctx.fillRect(cab.x+cab.w*0.08,cab.y+cab.h*0.64,cab.w*0.84,Math.max(2,H*0.003));
}
function paintBook(ctx,s){
  ctx.fillStyle=s.bg||'#1A1714';
  ctx.fillRect(0,0,s.w,s.h);
}

/* V8 平涂：场景插画里的阴影一律关掉，渐变改成单色（半透明的光泽、暗角直接不画）。 */
function solidOf(stops){
  var opaque=stops.filter(function(s){return !/rgba\([^)]*,\s*(0?\.\d+|0)\s*\)/i.test(s[1]);});
  if(!opaque.length)return 'rgba(0,0,0,0)';
  return opaque[Math.floor((opaque.length-1)/2)][1];
}
function fakeGradient(){
  var stops=[];
  return {__flat:true,addColorStop:function(o,c){stops.push([o,String(c)]);},solid:function(){return solidOf(stops);}};
}
function flat(ctx){
  if(!ctx||ctx.__flatProxy||typeof Proxy==='undefined')return ctx;
  return new Proxy(ctx,{
    get:function(t,k){
      if(k==='__flatProxy')return true;
      if(k==='createLinearGradient'||k==='createRadialGradient')return function(){return fakeGradient();};
      var v=t[k];return typeof v==='function'?v.bind(t):v;
    },
    set:function(t,k,v){
      if(k==='shadowBlur'||k==='shadowOffsetX'||k==='shadowOffsetY'){t[k]=0;return true;}
      if(k==='shadowColor'){t[k]='transparent';return true;}
      if((k==='fillStyle'||k==='strokeStyle')&&v&&v.__flat){t[k]=v.solid();return true;}
      t[k]=v;return true;
    }
  });
}
var backdropCache=new Map();
function drawBackdrop(ctx,scene){
  if(!ctx||!scene)return;
  var k=1;try{if(ctx.getTransform)k=Math.max(1,Math.min(4,ctx.getTransform().a||1));}catch(e){}
  var key=scene.layout+'|'+scene.w+'|'+scene.h+'|'+scene.bg+'|'+k;
  if(typeof document!=='undefined'){
    var cached=backdropCache.get(key);
    if(!cached){
      cached=document.createElement('canvas');
      cached.width=Math.round(scene.w*k);cached.height=Math.round(scene.h*k);
      var cc=cached.getContext('2d');cc.scale(k,k);
      paintBackdrop(flat(cc),scene);
      backdropCache.set(key,cached);
      if(backdropCache.size>6) backdropCache.delete(backdropCache.keys().next().value);
    }
    ctx.drawImage(cached,0,0,scene.w,scene.h);
    return;
  }
  paintBackdrop(flat(ctx),scene);
}
function paintBackdrop(ctx,scene){
  if(scene.layout==='cd') paintCd(ctx,scene);
  else if(scene.layout==='stadium') paintStadium(ctx,scene);
  else if(scene.layout==='easel') paintEasel(ctx,scene);
  else if(scene.layout==='crt') paintCrt(ctx,scene);
  else if(scene.layout==='book') paintBook(ctx,scene);
}
function drawForeground(ctx,scene){
  if(!ctx||!scene)return;
  ctx=flat(ctx);
  var W=scene.w,H=scene.h,m=layoutMetrics(scene.layout,W,H);
  if(scene.layout==='cd'){
    var sh=m.sheet;
    var corner=rotatePoint(sh.x+sh.w/2,sh.y+sh.h/2,sh.x+sh.w*0.06,sh.y-H*0.005,sh.rot||0);
    drawPaperclip(ctx,corner.x,corner.y,H*0.11);
    drawTape(ctx,W*0.905,H*0.70,W*0.07,H*0.09,1.15);
  }else if(scene.layout==='stadium'){
    var sc=m.screen,b=m.bezel;
    ctx.save();
    ctx.strokeStyle='#0a0a0c';
    ctx.lineWidth=b;
    ctx.strokeRect(sc.x-b*0.15,sc.y-b*0.15,sc.w+b*0.3,sc.h+b*0.3);
    ctx.strokeStyle='#3c4048';
    ctx.lineWidth=Math.max(2,b*0.18);
    ctx.strokeRect(sc.x+2,sc.y+2,sc.w-4,sc.h-4);
    ctx.strokeStyle='rgba(255,255,255,.16)';
    ctx.lineWidth=Math.max(2,b*0.12);
    ctx.beginPath();
    ctx.moveTo(sc.x+b,sc.y+3);
    ctx.lineTo(sc.x+sc.w-b,sc.y+3);
    ctx.stroke();
    ctx.restore();
  }else if(scene.layout==='easel'){
    var bar=m.clamp;
    ctx.save();
    var wood=ctx.createLinearGradient(bar.x,bar.y,bar.x,bar.y+bar.h);
    wood.addColorStop(0,'#c49262');
    wood.addColorStop(0.45,'#7a5136');
    wood.addColorStop(1,'#4c3122');
    ctx.fillStyle=wood;
    roundRect(ctx,bar.x,bar.y,bar.w,bar.h,bar.h*0.4);ctx.fill();
    ctx.strokeStyle='rgba(255,228,196,.28)';
    ctx.lineWidth=Math.max(1,H*0.001);
    ctx.beginPath();
    ctx.moveTo(bar.x+bar.h,bar.y+bar.h*0.32);
    ctx.lineTo(bar.x+bar.w-bar.h,bar.y+bar.h*0.32);
    ctx.stroke();
    function bolt(cx){
      ctx.fillStyle='#e4e1da';
      ctx.beginPath();ctx.arc(cx,bar.y+bar.h*0.52,bar.h*0.26,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#6d7276';
      ctx.lineWidth=Math.max(1,bar.h*0.06);
      ctx.beginPath();
      ctx.moveTo(cx-bar.h*0.14,bar.y+bar.h*0.52);
      ctx.lineTo(cx+bar.h*0.14,bar.y+bar.h*0.52);
      ctx.stroke();
    }
    bolt(bar.x+bar.w*0.16);
    bolt(bar.x+bar.w*0.84);
    ctx.restore();
  }else if(scene.layout==='book'){
    // V8：不再在照片上加暗角和渐变
  }else if(scene.layout==='crt'){
    var sc2=m.screen,lw=Math.max(8,W*0.01),rad=Math.max(8,W*0.006);
    ctx.save();
    ctx.strokeStyle='#101216';
    ctx.lineWidth=lw;
    roundRect(ctx,sc2.x-lw/2,sc2.y-lw/2,sc2.w+lw,sc2.h+lw,rad+lw/2);
    ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.45)';
    ctx.lineWidth=Math.max(1.5,W*0.0015);
    ctx.beginPath();
    ctx.moveTo(m.tv.x+W*0.03,m.tv.y+H*0.012);
    ctx.lineTo(m.tv.x+m.tv.w-W*0.03,m.tv.y+H*0.012);
    ctx.stroke();
    ctx.restore();
  }
}

var API={
  LAYOUTS:LAYOUTS,RATIO:RATIO,SIZES:SIZES,DEFAULT_BG:DEFAULT_BG,
  rng:rng,clamp:clamp,rotatePoint:rotatePoint,unrotatePoint:unrotatePoint,
  layoutMetrics:layoutMetrics,build:build,
  resolveFx:resolveFx,applyFxCanvas:applyFxCanvas,
  drawBackdrop:drawBackdrop,drawForeground:drawForeground,flat:flat
};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.StylePoster=API;
})(this);
