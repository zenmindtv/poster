/* 海报设计 V7 · 风格海报
   五种版式的几何、轻量效果和场景绘制。不依赖构建，普通 <script src>，file:// 可用。
   体育场、画架、千禧客厅都是原创矢量画面，不内置任何照片。 */
(function(root){
'use strict';
var LAYOUTS=[['cd','CD风格'],['stadium','体育场风格'],['easel','画板风格'],['crt','千禧风'],['book','书籍封面风格']];
var RATIO={cd:'4:5',stadium:'16:9',easel:'3:4',crt:'4:5',book:'3:4'};
var SIZES={'4:5':[1600,2000],'1:1':[1800,1800],'16:9':[1920,1080],'3:4':[1500,2000],'9:16':[1080,1920],A4:[1654,2339]};
var DEFAULT_BG={cd:'#8A8442',stadium:'#1B2838',easel:'#E6E1DA',crt:'#D5CFC6',book:'#1A1714'};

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
    var canvas={x:W*0.24,y:H*0.175,w:W*0.52,h:H*0.46};
    var paint={x:canvas.x+W*0.035,y:canvas.y+H*0.028,w:canvas.w-W*0.07,h:canvas.h-H*0.078};
    var clampBar={x:W*0.20,y:canvas.y-H*0.012,w:W*0.60,h:H*0.038};
    return {canvas:canvas,paint:paint,clamp:clampBar};
  }
  if(layout==='crt'){
    var tv={x:W*0.14,y:H*0.25,w:W*0.50,h:H*0.34};
    var screen={x:tv.x+tv.w*0.07,y:tv.y+tv.h*0.08,w:tv.w*0.62,h:tv.h*0.68};
    var cab={x:W*0.10,y:H*0.60,w:W*0.80,h:H*0.30};
    return {tv:tv,screen:screen,cabinet:cab};
  }
  if(layout==='book'){
    return {photo:{x:0,y:0,w:W,h:H}};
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
    text('OMNIPOTENT YOUTH SOCIETY',p.x+W*0.012,p.y+p.h-H*0.028,p.w*0.7,H*0.013,'旁注',{font:'V3 NotoSansSC',weight:700,color:'#1a1a1a',rot:p.rot});
    text('万能青年旅店',p.x+p.w-W*0.075,p.y+H*0.03,W*0.06,H*0.034,'竖题',{font:'Pen LongCang',weight:400,color:'#1a1814',writing:'vertical',rot:p.rot,align:'center'});
    image(1,m.sideL.x,m.sideL.y,m.sideL.w,m.sideL.h,'侧图',{rot:m.sideL.rot,frame:'white',fit:'cover'});
    image(2,m.sideR.x,m.sideR.y,m.sideR.w,m.sideR.h,'侧图',{rot:m.sideR.rot,frame:'polaroid',fit:'cover'});
    text('手帐',W*0.855,H*0.668,W*0.09,H*0.018,'胶带字',{font:'Pen Xiaolai',weight:400,color:'#3a3428',rot:66,align:'center'});
    text('PLAY',(W-W*0.16)/2,H*0.908,W*0.16,H*0.026,'标记',{font:'V3 NotoSansSC',weight:700,color:'#f4efe6',align:'center',plate:'#16140f'});
  }else if(layout==='stadium'){
    var sc=m.screen,side=m.side;
    image(0,sc.x,sc.y,sc.w,sc.h,'大屏',{fit:'cover',pin:true,mask:{x:sc.x,y:sc.y,w:sc.w,h:sc.h}});
    text('主场之夜',W*0.08,H*0.095,W*0.36,H*0.052,'看台横幅',{font:'V3 NotoSansSC',weight:900,color:'#1c140e',rot:-11,align:'center'});
    text('2026 · 现场',W*0.55,H*0.108,W*0.32,H*0.038,'看台横幅',{font:'V3 NotoSansSC',weight:700,color:'#1c140e',rot:10,align:'center'});
    text('直播',side.x+side.w*0.08,side.y+side.h*0.38,side.w*0.84,Math.min(H*0.05,side.w*0.28),'小标签',{font:'V3 NotoSansSC',weight:900,color:'#f4efe8',align:'center',rot:0});
  }else if(layout==='easel'){
    var paint=m.paint;
    image(0,paint.x,paint.y,paint.w,paint.h,'画布',{fit:'cover',pin:true,mask:{x:paint.x,y:paint.y,w:paint.w,h:paint.h},styleFx:'oil',rot:0});
    text('未命名习作',m.canvas.x+W*0.04,m.canvas.y+m.canvas.h-H*0.028,m.canvas.w*0.6,H*0.016,'落款',{font:'V3 LXGWWenKai',weight:400,color:'#5c5146',align:'left'});
  }else if(layout==='crt'){
    var screen=m.screen;
    image(0,screen.x,screen.y,screen.w,screen.h,'屏幕',{fit:'cover',pin:true,mask:{x:screen.x,y:screen.y,w:screen.w,h:screen.h},styleFx:'crt'});
    text('客厅 · 2001',W*0.12,H*0.08,W*0.4,H*0.028,'标题',{font:'Pen Caveat',weight:400,color:'#4a453e'});
    text('播放',W*0.66,H*0.84,W*0.22,H*0.02,'标签',{font:'V3 NotoSansSC',weight:700,color:'#2c2e32',align:'center'});
  }else if(layout==='book'){
    image(0,0,0,W,H,'封面',{fit:'cover'});
    text('在这里写一句短短的题记。',W*0.06,H*0.06,W*0.46,H*0.026,'题记',{font:'V3 LXGWWenKai',weight:400,color:'#f6f1e6'});
    text('书名在这里',W*0.74,H*0.12,W*0.16,H*0.072,'标题',{font:'Pen LongCang',weight:400,color:'#f7f1e4',writing:'vertical',align:'center'});
    text('作者姓名',W*0.66,H*0.16,W*0.08,H*0.028,'作者',{font:'V3 LXGWWenKai',weight:400,color:'#f3eadc',writing:'vertical'});
    text('A QUIET TITLE',W*0.90,H*0.20,W*0.07,H*0.016,'侧文',{font:'V3 NotoSansSC',weight:400,color:'#efe6d4',writing:'vertical'});
    text('署名',W*0.06,H*0.92,W*0.5,H*0.018,'署名',{font:'V3 LXGWWenKai',weight:400,color:'#f6f1e6'});
  }
  return {
    ratio:ratio,w:W,h:H,bg:bg,layout:layout,objects:objects,
    fxOil:layout==='easel',fxOilAmt:34,
    fxCrt:layout==='crt',fxCrtAmt:48,
    fxScan:true
  };
}

function resolveFx(kind,enabled,amount){
  var amt=+amount;
  if(!isFinite(amt))amt=0;
  amt=clamp(amt,0,100);
  var on=enabled!==false&&enabled!==0&&enabled!=='0';
  if(kind!=='oil'&&kind!=='crt')return {apply:false,kind:kind||'',amount:0};
  if(!on||amt<=0)return {apply:false,kind:kind,amount:0};
  return {apply:true,kind:kind,amount:amt};
}

function quantizeOilBuffer(data,w,h,amount){
  var src=data&&data.length?data:new Uint8ClampedArray(Math.max(0,w*h*4));
  var out=new Uint8ClampedArray(src);
  var amt=clamp(+amount||0,0,100);
  if(amt<=0||w<1||h<1)return out;
  var step=Math.max(4,Math.round(4+amt*0.2));
  var x,y,i,p;
  for(i=0;i<out.length;i+=4){
    out[i]=Math.round(out[i]/step)*step;
    out[i+1]=Math.round(out[i+1]/step)*step;
    out[i+2]=Math.round(out[i+2]/step)*step;
  }
  var smear=new Uint8ClampedArray(out);
  for(y=0;y<h;y++){
    for(x=0;x<w;x++){
      i=(y*w+x)*4;
      var r=out[i],g=out[i+1],b=out[i+2],n=1;
      if(x>0){p=i-4;r+=out[p];g+=out[p+1];b+=out[p+2];n++;}
      if(y>0){p=i-w*4;r+=out[p];g+=out[p+1];b+=out[p+2];n++;}
      smear[i]=r/n;smear[i+1]=g/n;smear[i+2]=b/n;smear[i+3]=out[i+3];
    }
  }
  return smear;
}

function pixelateBuffer(data,w,h,amount){
  var src=data&&data.length?data:new Uint8ClampedArray(Math.max(0,w*h*4));
  var out=new Uint8ClampedArray(src);
  var amt=clamp(+amount||0,0,100);
  if(w<1||h<1)return out;
  var block=Math.max(1,Math.round(1+amt/10));
  if(block<=1)return out;
  var y,x,yy,xx,i,j;
  for(y=0;y<h;y+=block){
    for(x=0;x<w;x+=block){
      i=(y*w+x)*4;
      var r=src[i],g=src[i+1],b=src[i+2],a=src[i+3];
      for(yy=0;yy<block&&y+yy<h;yy++){
        for(xx=0;xx<block&&x+xx<w;xx++){
          j=((y+yy)*w+(x+xx))*4;
          out[j]=r;out[j+1]=g;out[j+2]=b;out[j+3]=a;
        }
      }
    }
  }
  return out;
}

function applyFxCanvas(src,kind,amount,opt){
  try{
    if(!src||typeof document==='undefined')return src;
    var fx=resolveFx(kind,true,amount);
    if(!fx.apply)return src;
    var w=src.width|0,h=src.height|0;
    if(w<2||h<2)return src;
    if(kind==='oil')return oilCanvas(src,w,h,fx.amount);
    if(kind==='crt')return crtCanvas(src,w,h,fx.amount,!(opt&&opt.scan===false));
    return src;
  }catch(err){return src;}
}

function oilCanvas(src,w,h,amount){
  var cells=Math.max(3,Math.round(2+(amount/100)*8));
  var dw=Math.max(28,Math.round(w/cells)),dh=Math.max(28,Math.round(h/cells));
  var small=document.createElement('canvas');small.width=dw;small.height=dh;
  var sc=small.getContext('2d',{willReadFrequently:true});
  sc.imageSmoothingEnabled=true;
  sc.drawImage(src,0,0,dw,dh);
  var img=sc.getImageData(0,0,dw,dh);
  var q=quantizeOilBuffer(img.data,dw,dh,Math.min(amount,70));
  img.data.set(q);
  sc.putImageData(img,0,0);
  var mid=document.createElement('canvas');
  mid.width=Math.max(dw*2,Math.round(w*0.5));
  mid.height=Math.max(dh*2,Math.round(h*0.5));
  var mc=mid.getContext('2d');
  mc.imageSmoothingEnabled=true;
  mc.drawImage(small,0,0,mid.width,mid.height);
  var out=document.createElement('canvas');out.width=w;out.height=h;
  var oc=out.getContext('2d');
  oc.imageSmoothingEnabled=true;
  oc.drawImage(mid,0,0,w,h);
  oc.save();
  oc.globalAlpha=0.035;
  oc.strokeStyle='#6a5340';
  oc.lineWidth=1;
  var step=12,y,x;
  for(y=step/2;y<h;y+=step){oc.beginPath();oc.moveTo(0,y);oc.lineTo(w,y);oc.stroke();}
  oc.globalAlpha=0.025;
  for(x=step/2;x<w;x+=step){oc.beginPath();oc.moveTo(x,0);oc.lineTo(x,h);oc.stroke();}
  oc.restore();
  return out;
}

function crtCanvas(src,w,h,amount,scan){
  var block=Math.max(2,Math.round(2+(amount/100)*7));
  var dw=Math.max(8,Math.round(w/block)),dh=Math.max(8,Math.round(h/block));
  var small=document.createElement('canvas');small.width=dw;small.height=dh;
  var sc=small.getContext('2d');
  sc.imageSmoothingEnabled=true;
  sc.drawImage(src,0,0,dw,dh);
  var out=document.createElement('canvas');out.width=w;out.height=h;
  var oc=out.getContext('2d');
  oc.imageSmoothingEnabled=amount<62;
  oc.drawImage(small,0,0,w,h);
  if(scan){
    oc.fillStyle='rgba(0,0,0,.2)';
    var gap=Math.max(3,block);
    for(var y=0;y<h;y+=gap) oc.fillRect(0,y,w,1);
  }
  var g=oc.createRadialGradient(w/2,h/2,Math.min(w,h)*0.2,w/2,h/2,Math.max(w,h)*0.62);
  g.addColorStop(0,'rgba(0,0,0,0)');
  g.addColorStop(1,'rgba(0,0,0,.32)');
  oc.fillStyle=g;
  oc.fillRect(0,0,w,h);
  return out;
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
function starPath(ctx,cx,cy,r){
  var i,spikes=5,ri=r*0.42;
  ctx.beginPath();
  for(i=0;i<spikes*2;i++){
    var rad=i%2?ri:r,a=-Math.PI/2+i*Math.PI/spikes;
    var x=cx+Math.cos(a)*rad,y=cy+Math.sin(a)*rad;
    if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  }
  ctx.closePath();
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
function paintEasel(ctx,s){
  var W=s.w,H=s.h,m=layoutMetrics('easel',W,H);
  var wall=ctx.createLinearGradient(0,0,0,H);
  wall.addColorStop(0,s.bg||'#E6E1DA');
  wall.addColorStop(0.72,'#ddd6cc');
  wall.addColorStop(1,'#cfc4b6');
  ctx.fillStyle=wall;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(80,60,40,.08)';
  ctx.beginPath();ctx.ellipse(W*0.5,H*0.93,W*0.42,H*0.04,0,0,Math.PI*2);ctx.fill();
  ctx.lineCap='round';
  ctx.strokeStyle='#6e4a30';
  ctx.lineWidth=Math.max(14,W*0.018);
  ctx.beginPath();ctx.moveTo(W*0.50,H*0.16);ctx.lineTo(W*0.50,H*0.97);ctx.stroke();
  ctx.strokeStyle='#7d5334';
  ctx.lineWidth=Math.max(16,W*0.022);
  ctx.beginPath();ctx.moveTo(W*0.30,H*0.20);ctx.lineTo(W*0.12,H*0.96);ctx.stroke();
  ctx.beginPath();ctx.moveTo(W*0.70,H*0.20);ctx.lineTo(W*0.88,H*0.96);ctx.stroke();
  ctx.strokeStyle='#8a5a36';
  ctx.lineWidth=Math.max(12,W*0.016);
  ctx.beginPath();ctx.moveTo(W*0.20,H*0.60);ctx.lineTo(W*0.80,H*0.60);ctx.stroke();
  ctx.fillStyle='#6b442c';
  ctx.fillRect(W*0.30,H*0.595,W*0.40,H*0.018);
  var c=m.canvas;
  ctx.fillStyle='rgba(60,40,20,.18)';
  ctx.fillRect(c.x+W*0.012,c.y+H*0.012,c.w,c.h);
  ctx.fillStyle='#d7d0c6';
  ctx.fillRect(c.x+W*0.012,c.y+H*0.008,c.w,c.h);
  ctx.fillStyle='#f7f4ef';
  ctx.fillRect(c.x,c.y,c.w,c.h);
  ctx.strokeStyle='rgba(90,70,50,.25)';
  ctx.lineWidth=Math.max(6,W*0.01);
  ctx.strokeRect(c.x+W*0.012,c.y+H*0.01,c.w-W*0.024,c.h-H*0.02);
  var p=m.paint;
  ctx.fillStyle='#fbfaf7';
  ctx.fillRect(p.x,p.y,p.w,p.h);
  ctx.strokeStyle='rgba(60,40,20,.12)';
  ctx.lineWidth=1;
  var step=14,i;
  ctx.save();ctx.beginPath();ctx.rect(p.x,p.y,p.w,p.h);ctx.clip();
  for(i=p.y;i<p.y+p.h;i+=step){ctx.beginPath();ctx.moveTo(p.x,i);ctx.lineTo(p.x+p.w,i);ctx.stroke();}
  ctx.restore();
}
function paintCrt(ctx,s){
  var W=s.w,H=s.h,m=layoutMetrics('crt',W,H);
  ctx.fillStyle=s.bg||'#D5CFC6';
  ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='rgba(120,110,98,.28)';
  ctx.lineWidth=1.5;
  var gap=Math.max(28,W*0.045),x,y;
  for(x=-H;x<W+H;x+=gap){
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x-H*0.35,H);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+H*0.35,H);ctx.stroke();
  }
  var cab=m.cabinet;
  ctx.fillStyle='rgba(60,50,40,.12)';
  ctx.fillRect(cab.x+12,cab.y+10,cab.w,cab.h);
  ctx.fillStyle='#f7f4ef';
  ctx.fillRect(cab.x,cab.y,cab.w,cab.h);
  ctx.fillStyle='#e7e1d8';
  ctx.fillRect(cab.x,cab.y,cab.w,H*0.012);
  ctx.strokeStyle='rgba(0,0,0,.06)';
  ctx.strokeRect(cab.x,cab.y,cab.w,cab.h);
  var tv=m.tv,sc=m.screen;
  roundRect(ctx,tv.x-W*0.01,tv.y-H*0.008,tv.w+W*0.02,tv.h+H*0.016,W*0.02);
  ctx.fillStyle='#c5c8cc';ctx.fill();
  roundRect(ctx,tv.x,tv.y,tv.w,tv.h,W*0.016);
  ctx.fillStyle='#2a2c30';ctx.fill();
  ctx.fillStyle='#101114';
  roundRect(ctx,sc.x-W*0.012,sc.y-H*0.008,sc.w+W*0.024,sc.h+H*0.016,W*0.012);
  ctx.fill();
  var spx=tv.x+tv.w*0.78,spy=tv.y+tv.h*0.16,spw=tv.w*0.16,sph=tv.h*0.62;
  ctx.fillStyle='#1a1c20';
  roundRect(ctx,spx,spy,spw,sph,6);ctx.fill();
  ctx.fillStyle='#3a3e44';
  var rr,cc;
  for(rr=0;rr<10;rr++) for(cc=0;cc<4;cc++){
    ctx.beginPath();
    ctx.arc(spx+spw*(0.2+cc*0.2),spy+sph*(0.08+rr*0.09),Math.max(2,W*0.004),0,Math.PI*2);
    ctx.fill();
  }
  function knob(cx,cy,r){
    ctx.fillStyle='#d5d8dc';
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#2a2c30';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+r*0.7,cy-r*0.45);ctx.stroke();
    ctx.strokeStyle='#9aa0a6';ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
  }
  knob(tv.x+tv.w*0.28,tv.y+tv.h*0.90,Math.max(8,W*0.016));
  knob(tv.x+tv.w*0.42,tv.y+tv.h*0.90,Math.max(8,W*0.016));
  var con={x:W*0.66,y:cab.y-H*0.055,w:W*0.22,h:H*0.055};
  roundRect(ctx,con.x,con.y,con.w,con.h,8);
  ctx.fillStyle='#6d7076';ctx.fill();
  ctx.fillStyle='#2e3136';
  ctx.fillRect(con.x+con.w*0.12,con.y+con.h*0.38,con.w*0.46,con.h*0.22);
  ctx.fillStyle='#3e4248';
  ctx.beginPath();ctx.arc(con.x+con.w*0.78,con.y+con.h*0.5,con.h*0.16,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#222';ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(con.x+con.w*0.5,con.y+con.h);
  ctx.quadraticCurveTo(con.x+con.w*0.2,con.y+con.h+H*0.06,con.x-W*0.02,con.y+con.h+H*0.09);
  ctx.stroke();
  var pad={x:con.x-W*0.02,y:con.y+con.h+H*0.055,w:W*0.12,h:H*0.045};
  roundRect(ctx,pad.x,pad.y,pad.w,pad.h,pad.h*0.4);
  ctx.fillStyle='#4e5258';ctx.fill();
  ctx.strokeStyle='#d9dde2';ctx.lineWidth=3;
  var px=pad.x+pad.w*0.28,py=pad.y+pad.h*0.5,arm=pad.h*0.28;
  ctx.beginPath();ctx.moveTo(px-arm,py);ctx.lineTo(px+arm,py);ctx.moveTo(px,py-arm);ctx.lineTo(px,py+arm);ctx.stroke();
  ctx.fillStyle='#cfd3d8';
  ctx.beginPath();ctx.arc(pad.x+pad.w*0.72,pad.y+pad.h*0.38,pad.h*0.12,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(pad.x+pad.w*0.84,pad.y+pad.h*0.62,pad.h*0.12,0,Math.PI*2);ctx.fill();
  ctx.save();
  ctx.translate(W*0.90,cab.y-H*0.02);
  ctx.rotate(-0.35);
  ctx.fillStyle='#8d9198';
  roundRect(ctx,0,0,W*0.045,H*0.09,6);ctx.fill();
  ctx.fillStyle='#5c6066';
  ctx.fillRect(W*0.008,H*0.012,W*0.028,H*0.028);
  ctx.fillStyle='#3a3e44';
  ctx.beginPath();ctx.moveTo(-W*0.01,H*0.02);ctx.lineTo(W*0.012,H*0.055);ctx.lineTo(W*0.03,H*0.02);ctx.closePath();ctx.fill();
  ctx.restore();
}
function paintBook(ctx,s){
  ctx.fillStyle=s.bg||'#1A1714';
  ctx.fillRect(0,0,s.w,s.h);
}

var backdropCache=new Map();
function drawBackdrop(ctx,scene){
  if(!ctx||!scene)return;
  var key=scene.layout+'|'+scene.w+'|'+scene.h+'|'+scene.bg;
  if(typeof document!=='undefined'){
    var cached=backdropCache.get(key);
    if(!cached){
      cached=document.createElement('canvas');
      cached.width=scene.w;cached.height=scene.h;
      paintBackdrop(cached.getContext('2d'),scene);
      backdropCache.set(key,cached);
      if(backdropCache.size>6) backdropCache.delete(backdropCache.keys().next().value);
    }
    ctx.drawImage(cached,0,0);
    return;
  }
  paintBackdrop(ctx,scene);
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
    ctx.fillStyle='#6a4128';
    roundRect(ctx,bar.x,bar.y,bar.w,bar.h,6);ctx.fill();
    ctx.strokeStyle='rgba(255,220,170,.18)';
    ctx.strokeRect(bar.x+3,bar.y+3,bar.w-6,bar.h-6);
    var stains=[[0.18,'#8d3a2c'],[0.33,'#24506a'],[0.47,'#c4a15a'],[0.62,'#3d5a32'],[0.28,'#d7d2c8']];
    var si;
    for(si=0;si<stains.length;si++){
      ctx.fillStyle=stains[si][1];
      ctx.globalAlpha=0.85;
      ctx.beginPath();
      ctx.ellipse(bar.x+bar.w*stains[si][0],bar.y+bar.h*(0.35+(si%2)*0.3),bar.h*0.55,bar.h*0.28,si,0,Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=1;
    var kx=bar.x+bar.w-bar.h*0.15,ky=bar.y+bar.h*0.5,kr=bar.h*0.72;
    ctx.fillStyle='#1a1a1a';
    ctx.beginPath();ctx.arc(kx,ky,kr,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d8d4cc';
    starPath(ctx,kx,ky,kr*0.62);
    ctx.fill();
    ctx.restore();
  }else if(scene.layout==='book'){
    var vg=ctx.createLinearGradient(W*0.42,0,W,0);
    vg.addColorStop(0,'rgba(0,0,0,0)');
    vg.addColorStop(0.28,'rgba(8,6,4,.22)');
    vg.addColorStop(1,'rgba(8,6,4,.66)');
    ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    var tg=ctx.createLinearGradient(0,0,0,H*0.34);
    tg.addColorStop(0,'rgba(0,0,0,.42)');
    tg.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=tg;ctx.fillRect(0,0,W*0.72,H*0.36);
    var bgd=ctx.createLinearGradient(0,H*0.78,0,H);
    bgd.addColorStop(0,'rgba(0,0,0,0)');
    bgd.addColorStop(1,'rgba(0,0,0,.5)');
    ctx.fillStyle=bgd;ctx.fillRect(0,H*0.76,W,H*0.24);
  }else if(scene.layout==='crt'){
    var sc2=m.screen;
    ctx.save();
    ctx.beginPath();
    roundRect(ctx,sc2.x,sc2.y,sc2.w,sc2.h,W*0.008);
    ctx.clip();
    var glare=ctx.createLinearGradient(sc2.x,sc2.y,sc2.x+sc2.w,sc2.y+sc2.h);
    glare.addColorStop(0,'rgba(255,255,255,.16)');
    glare.addColorStop(0.35,'rgba(255,255,255,0)');
    glare.addColorStop(1,'rgba(0,0,0,.18)');
    ctx.fillStyle=glare;
    ctx.fillRect(sc2.x,sc2.y,sc2.w,sc2.h);
    ctx.restore();
    ctx.strokeStyle='#0c0d10';
    ctx.lineWidth=Math.max(4,W*0.006);
    roundRect(ctx,sc2.x,sc2.y,sc2.w,sc2.h,W*0.008);
    ctx.stroke();
  }
}

var API={
  LAYOUTS:LAYOUTS,RATIO:RATIO,SIZES:SIZES,DEFAULT_BG:DEFAULT_BG,
  rng:rng,clamp:clamp,rotatePoint:rotatePoint,unrotatePoint:unrotatePoint,
  layoutMetrics:layoutMetrics,build:build,
  resolveFx:resolveFx,quantizeOilBuffer:quantizeOilBuffer,pixelateBuffer:pixelateBuffer,
  applyFxCanvas:applyFxCanvas,drawBackdrop:drawBackdrop,drawForeground:drawForeground
};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.StylePoster=API;
})(this);
