/* 海报设计 Poster V8 · 设计规矩（DESIGN.md）的唯一来源。
   所有模式共用这一套字体、字号、颜色、间距和边框；各模式只决定版式位置。
   普通 <script src>，不依赖构建，file:// 也能打开（此时粗体字体退回浏览器合成粗体）。 */
(function(root){
'use strict';

var TOKENS={
  version:'V8',
  fonts:{
    title:'V3 NotoSerifSC',   // Noto Serif SC 700/900，中文标题
    body:'V3 NotoSansSC',     // Noto Sans SC 400/500，中文正文
    latin:'V8 Inter',         // Inter，英文和数字
    max:3
  },
  // 站内自带字体文件（fonts/ 目录）。粗体和 Inter 以 base64 文本保存，页面打开后在后台加载。
  fontFiles:[
    {family:'V3 NotoSerifSC',weight:'600 900',file:'fonts/NotoSerifSC-Bold.woff2.txt'},
    {family:'V3 NotoSansSC',weight:'500',file:'fonts/NotoSansSC-Medium.woff2.txt'},
    {family:'V8 Inter',weight:'400',file:'fonts/Inter-Regular.woff2.txt'},
    {family:'V8 Inter',weight:'700 900',file:'fonts/Inter-Bold.woff2.txt'}
  ],
  // 字号按画布宽度 W 计算
  type:{
    title:{min:0.06,max:0.08,lh:1.25,weight:700},
    body:{min:0.032,max:0.036,lh:1.7,weight:400},
    foot:{size:0.022,lh:1.5,weight:400}
  },
  color:{
    light:{bg:'#F7F5F0',text:'#1F1F1F',muted:'#6B6B6B',border:'#E3E0D8',surface:'#1F1F1F',paper:'#FFFFFF',line:'#1F1F1F'},
    // 深色版只规定了 bg 和 text；muted / border 由浅色版推导
    dark:{bg:'#141414',text:'#EDEBE6',muted:'#9C9A95',border:'#2E2D2A',surface:'#1F1F1F',paper:'#FFFFFF',line:'#EDEBE6'},
    accent:'#C8452E',
    accentMaxShare:0.10
  },
  space:{grid:8,steps:[16,24,32,48,64],margin:0.08,textMaxWidth:0.70},
  // 边框样式只有三种，和照片外形（正方形、长方形、圆形、菱形）分开选
  frames:[['none','满版无框'],['paper','白边相纸'],['line','细线框']],
  frame:{paperSide:0.04,paperBottom:0.12,lineInset:0.02,lineBase:1080},
  photoShareTarget:0.60,
  exportScale:2
};

var TITLE_ROLES=['标题','主标题'];
var FOOT_ROLES=['署名','日期','刊名','落款','标签','小标签','旁注','侧文','作者','胶带字','标记'];
var MEDIUM_ROLES=['刊名','标签','小标签','标记','看台横幅'];
var MUTED_ROLES=['副标题','署名','日期','刊名','落款','旁注','侧文','作者'];
var LEGACY_FRAMES={white:'paper',polaroid:'paper',shadow:'paper',round:'paper',curl:'paper',torn:'paper',film:'line'};

function hexRgb(c){
  c=String(c||'').trim();
  var m=/^#([0-9a-f]{6})$/i.exec(c);
  if(m){var n=parseInt(m[1],16);return [n>>16&255,n>>8&255,n&255,1];}
  m=/^#([0-9a-f]{3})$/i.exec(c);
  if(m){return [0,1,2].map(function(i){return parseInt(m[1][i]+m[1][i],16);}).concat([1]);}
  m=/^rgba?\(([^)]+)\)$/i.exec(c);
  if(m){var p=m[1].split(',').map(function(s){return parseFloat(s);});return [p[0]||0,p[1]||0,p[2]||0,p.length>3?p[3]:1];}
  return [128,128,128,1];
}
function lum(c){var r=hexRgb(c);return (0.2126*r[0]+0.7152*r[1]+0.0722*r[2])/255;}
function sat(c){var r=hexRgb(c),mx=Math.max(r[0],r[1],r[2]),mn=Math.min(r[0],r[1],r[2]);return mx===0?0:(mx-mn)/mx;}
function toneOf(bg){return lum(bg)>0.5?'light':'dark';}
function palette(tone){return TOKENS.color[tone==='light'?'light':'dark'];}
function roleKind(role){
  if(TITLE_ROLES.indexOf(role)>=0)return 'title';
  if(FOOT_ROLES.indexOf(role)>=0)return 'foot';
  return 'body';
}
function frameKey(f){
  if(f==='none'||f==='paper'||f==='line')return f;
  return LEGACY_FRAMES[f]||'none';
}
// 边框在照片外面多出来的部分（画布像素）
function framePad(frame,w,h,shape){
  frame=frameKey(frame);
  var m=Math.min(w,h),F=TOKENS.frame;
  if(frame==='paper'){
    var s=m*F.paperSide,rectLike=!shape||shape==='rect'||shape==='none';
    return {l:s,r:s,t:s,b:rectLike?m*F.paperBottom:s};
  }
  if(frame==='line'){var q=m*F.lineInset;return {l:q,r:q,t:q,b:q};}
  return {l:0,r:0,t:0,b:0};
}
function lineWidth(W){return Math.max(1,W/TOKENS.frame.lineBase);}
function fontStack(face){
  var f=String(face||TOKENS.fonts.body);
  if(f===TOKENS.fonts.title||f===TOKENS.fonts.body)return '"'+TOKENS.fonts.latin+'", "'+f+'"';
  return '"'+f+'"';
}
function snap(v){var g=TOKENS.space.grid;return Math.round(v/g)*g;}

/* 估算文字块高度（无画布时用）。有画布时由页面传入 measure。 */
function estimateHeight(o){
  var lh=o.lh||1.25,size=o.size||20;
  if(o.writing==='vertical'){var n=Array.from(String(o.text||'').replace(/\n/g,'')).length;return Math.max(1,n)*size*1.18;}
  var lines=0;String(o.text||'').split('\n').forEach(function(p){var chars=Math.max(1,Array.from(p).length);lines+=Math.max(1,Math.ceil(chars*size*0.95/Math.max(20,o.w)));});
  return Math.max(1,lines)*size*lh;
}
function textBox(o,measure){
  if(o.writing==='vertical'){var n=Math.max(1,Array.from(String(o.text||'').replace(/\n/g,'')).length);return {x:o.x,y:o.y,w:Math.max(o.size*1.25,12),h:n*o.size*1.18};}
  var h=measure?measure(o):estimateHeight(o);
  return {x:o.x,y:o.y,w:o.w*((typeof o.condense==='number'&&o.condense>0)?o.condense:1),h:h};
}
function rotatedBox(b,rot){
  if(!rot)return b;
  var a=rot*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  var w=b.w*c+b.h*s,h=b.w*s+b.h*c;
  return {x:b.x+b.w/2-w/2,y:b.y+b.h/2-h/2,w:w,h:h};
}
function photoBox(o){
  var p=framePad(o.frame,o.w,o.h,o.clip);
  var b={x:o.x-p.l,y:o.y-p.t,w:o.w+p.l+p.r,h:o.h+p.t+p.b};
  if(o.mask){var mx=Math.max(b.x,o.mask.x),my=Math.max(b.y,o.mask.y),r=Math.min(b.x+b.w,o.mask.x+o.mask.w),bo=Math.min(b.y+b.h,o.mask.y+o.mask.h);b={x:mx,y:my,w:Math.max(0,r-mx),h:Math.max(0,bo-my)};}
  return rotatedBox(b,o.rot);
}
function overlapArea(a,b){
  var x=Math.max(a.x,b.x),y=Math.max(a.y,b.y),r=Math.min(a.x+a.w,b.x+b.w),bo=Math.min(a.y+a.h,b.y+b.h);
  return Math.max(0,r-x)*Math.max(0,bo-y);
}
function overlaps(a,b,gap){gap=gap||0;return overlapArea({x:a.x-gap,y:a.y-gap,w:a.w+gap*2,h:a.h+gap*2},b)>0;}
/* 照片外形是三角、斜切、菱形、圆形时，只算真正露出来的部分（不旋转的照片） */
function insideShape(im,px,py){
  var pad=framePad(im.frame,im.w,im.h,im.clip),x=im.x-pad.l,y=im.y-pad.t,w=im.w+pad.l+pad.r,h=im.h+pad.t+pad.b;
  var u=(px-x)/w,v=(py-y)/h;if(u<0||u>1||v<0||v>1)return false;
  switch(im.clip){
    case 'diag':return u+v<=1;
    case 'triangle':return v>=Math.abs(u-0.5)*2;
    case 'diamond':return Math.abs(u-0.5)+Math.abs(v-0.5)<=0.5;
    case 'circle':return (u-0.5)*(u-0.5)+(v-0.5)*(v-0.5)<=0.25;
    default:return true;
  }
}
function hitsPhoto(rect,im,gap){
  gap=gap||0;
  var r={x:rect.x-gap,y:rect.y-gap,w:rect.w+gap*2,h:rect.h+gap*2};
  if(overlapArea(r,photoBox(im))<=0)return false;
  if(im.rot||!im.clip||im.clip==='rect'||im.clip==='none')return true;
  for(var i=0;i<=12;i++)for(var j=0;j<=6;j++){if(insideShape(im,r.x+r.w*i/12,r.y+r.h*j/6))return true;}
  return false;
}
function isOverlay(o){return o.type==='shape'&&(o.overlay===true||(o.role==='色带'&&/rgba\s*\(/i.test(String(o.color||''))));}
function isAccent(o){return o.type==='shape'&&(o.accent===true||o.role==='色块');}

/* 文字套用规矩：字体、字重、字号、行高、颜色。 */
function styleText(o,W,tone,surfaceColor,opt){
  opt=opt||{};
  var kind=roleKind(o.role),T=TOKENS.type,pal=palette(tone);
  var onTone=surfaceColor?toneOf(surfaceColor):tone,p2=palette(onTone);
  if(kind==='title'){
    o.font=TOKENS.fonts.title;
    o.weight=(o.weight===900)?900:700;
    if(!opt.keepTitleSize)o.size=Math.max(W*T.title.min,Math.min(W*T.title.max,o.size||W*T.title.min));
    o.lh=T.title.lh;
  }else if(kind==='foot'){
    o.font=TOKENS.fonts.body;
    o.weight=MEDIUM_ROLES.indexOf(o.role)>=0?500:400;
    o.size=W*T.foot.size;
    o.lh=T.foot.lh;
  }else{
    o.font=TOKENS.fonts.body;
    o.weight=MEDIUM_ROLES.indexOf(o.role)>=0?500:400;
    o.size=Math.max(W*T.body.min,Math.min(W*T.body.max,o.size||W*T.body.min));
    o.lh=T.body.lh;
  }
  o.size=Math.round(o.size);
  if(!opt.keepColor)o.color=MUTED_ROLES.indexOf(o.role)>=0?p2.muted:p2.text;
  return o;
}

/* 色块套用规矩：强调色只给点缀；结构色块换成中性色。 */
function mapShapeColor(o,tone,origBg,W,H){
  var pal=palette(tone),c=String(o.color||'');
  if(origBg&&c.toLowerCase()===String(origBg).toLowerCase())return pal.bg;
  var thin=Math.min(o.w,o.h)<=Math.max(6,Math.min(W,H)*0.012);
  var L=lum(c);
  if(thin&&(sat(c)>0.3||L>0.6))return TOKENS.color.accent;
  if(tone==='light')return L<0.5?pal.surface:pal.border;
  if(L>=0.5)return pal.text;
  return L<=lum(origBg||'#000')?pal.surface:pal.border;
}

/* 把一张画面统一成 V8 规矩。mode 仅用于少数例外（极简大字保留大标题）。
   measure(o) 返回文字块高度，页面里用真实画布测量。 */
function applyScene(scene,opt){
  opt=opt||{};
  var W=scene.w,H=scene.h,origBg=scene.bg||'#111111',tone=toneOf(origBg),pal=palette(tone);
  var measure=opt.measure||null,grid=TOKENS.space.grid,margin=snap(W*TOKENS.space.margin);
  scene.bg=pal.bg;
  scene.tokens=TOKENS.version;
  var objs=scene.objects.filter(function(o){return !isOverlay(o);});
  var images=objs.filter(function(o){return o.type==='image';});
  images.forEach(function(o){o.frame=frameKey(o.frame);});
  var shapes=objs.filter(function(o){return o.type==='shape';});
  shapes.forEach(function(o){
    o.opacity=1;
    var sameBg=String(o.color||'').toLowerCase()===String(origBg).toLowerCase();
    var c=mapShapeColor(o,tone,origBg,W,H);
    if(!sameBg&&(isAccent(o)||o.role==='装饰'||c===TOKENS.color.accent)){o.color=TOKENS.color.accent;o.accent=true;}
    else{o.color=c;delete o.accent;}
  });
  var texts=objs.filter(function(o){return o.type==='text';});
  function surfaceUnder(t){
    var cx=t.x+t.w/2,cy=t.y+(t.size||20)/2,hit=null;
    shapes.forEach(function(s){if(!s.accent&&cx>=s.x&&cx<=s.x+s.w&&cy>=s.y&&cy<=s.y+s.h)hit=s;});
    return hit?hit.color:null;
  }
  texts.forEach(function(t){
    if(opt.style){
      // 风格海报的文字压在插画上（看台、画架、电视），只按明暗换成两种规矩文字色
      t.color=lum(t.color)<0.5?TOKENS.color.light.text:TOKENS.color.dark.text;
      if(t.plate)t.plate=TOKENS.color.light.surface;
      styleText(t,W,tone,null,{keepColor:true});
      return;
    }
    styleText(t,W,tone,surfaceUnder(t),{keepTitleSize:opt.keepTitleSize&&roleKind(t.role)==='title'});
    if(t.writing!=='vertical'){
      var maxW=W*TOKENS.space.textMaxWidth;
      if(t.w>maxW){
        var d=t.w-maxW;
        if(t.align==='center')t.x+=d/2;else if(t.align==='right')t.x+=d;
        t.w=maxW;
      }
      if(!opt.free){
        if(t.x<margin&&t.x+t.w>margin)t.x=margin;
        if(t.x+t.w>W-margin){t.x=Math.max(margin,W-margin-t.w);if(t.x+t.w>W-margin)t.w=W-margin-t.x;}
      }
    }
  });
  // 文字之间不互相压：同一栏里下面的往下挪，挪出画面就整栏往上收
  if(!opt.free){
    var flow=texts.filter(function(t){return !t.rot;});
    var xo=function(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x;};
    flow.sort(function(a,b){return a.y-b.y;});
    flow.forEach(function(t,i){
      for(var j=0;j<i;j++){var e=flow[j],eb=textBox(e,measure),tb=textBox(t,measure);
        if(xo(eb,tb)&&tb.y<eb.y+eb.h+grid&&tb.y+tb.h>eb.y)t.y=eb.y+eb.h+grid*2;}
    });
    var floor=H-Math.min(margin*0.5,H*0.03);
    for(var i=flow.length-1;i>=0;i--){
      var t=flow[i],tb=textBox(t,measure);
      if(tb.y+tb.h>floor)t.y=floor-tb.h;
      for(var j=i+1;j<flow.length;j++){var n=flow[j],nb=textBox(n,measure);tb=textBox(t,measure);
        if(xo(tb,nb)&&tb.y+tb.h+grid>nb.y&&tb.y<nb.y+nb.h)t.y=nb.y-grid*2-tb.h;}
    }
  }
  // 文字不压照片：先上下挪到最近的空位，挪不开再把照片从靠文字那边收一点
  if(!opt.free){
    texts.forEach(function(t){
      var tb=textBox(t,measure),hits=images.filter(function(im){return hitsPhoto(tb,im,grid);});
      if(!hits.length)return;
      var best=null,step=grid,maxShift=H*0.25;
      for(var d=step;d<=maxShift&&best===null;d+=step){
        [d,-d].forEach(function(dy){
          if(best!==null)return;
          var nb={x:tb.x,y:tb.y+dy,w:tb.w,h:tb.h};
          if(nb.y<Math.min(margin*0.5,H*0.03)||nb.y+nb.h>H-Math.min(margin*0.5,H*0.03))return;
          if(images.some(function(im){return hitsPhoto(nb,im,grid);}))return;
          if(texts.some(function(o){return o!==t&&overlaps(nb,textBox(o,measure),0);}))return;
          best=dy;
        });
      }
      if(best!==null){t.y+=best;return;}
      hits.forEach(function(im){
        if(im.rot||(im.clip&&im.clip!=='rect'&&im.clip!=='none'))return;
        var pad=framePad(im.frame,im.w,im.h,im.clip),mid=im.y+im.h/2;
        if(tb.y+tb.h/2>=mid){
          var nh=tb.y-grid-pad.b-im.y;
          if(nh>=im.h*0.6)im.h=nh;
        }else{
          var top=tb.y+tb.h+grid+pad.t,h2=im.y+im.h-top;
          if(h2>=im.h*0.6){im.y=top;im.h=h2;}
        }
      });
    });
  }
  // 强调色：只在空白处，不碰照片和文字，总面积不超过 10%
  var accents=shapes.filter(function(s){return s.accent;}),blocked=images.map(photoBox).concat(texts.map(function(t){return textBox(t,measure);}));
  accents.forEach(function(a){if(blocked.some(function(b){return overlaps(a,b,0);}))a._drop=true;});
  var total=0;accents.forEach(function(a){if(!a._drop)total+=a.w*a.h;});
  var cap=W*H*TOKENS.color.accentMaxShare;
  if(total>cap){var k=Math.sqrt(cap/total)*0.98;accents.forEach(function(a){a.w*=k;a.h*=k;});}
  objs=objs.filter(function(o){return !o._drop;});
  // 8px 网格
  objs.forEach(function(o){
    ['x','y'].forEach(function(k){if(Math.abs(o[k])>0.5)o[k]=snap(o[k]);else o[k]=0;});
    if(o.type!=='text'||o.writing!=='vertical'){
      var right=o.x+o.w;if(Math.abs(right-W)<grid)o.w=W-o.x;else o.w=Math.max(grid,snap(o.w));
    }
    if(o.type!=='text'&&Number.isFinite(o.h)){var bottom=o.y+o.h;if(Math.abs(bottom-H)<grid)o.h=H-o.y;else o.h=Math.max(grid,snap(o.h));}
    if(o.mask){o.mask={x:o.x,y:o.y,w:o.w,h:o.h};}
  });
  scene.objects=objs;
  return scene;
}

/* 自查：字体数、强调色面积、照片上有没有压东西、间距是否 8 的倍数、照片占比。 */
function audit(scene,opt){
  opt=opt||{};
  var measure=opt.measure||null,W=scene.w,H=scene.h,fonts={},accent=0,photo=0,issues=[];
  var objs=scene.objects||[];
  var images=objs.filter(function(o){return o.type==='image';});
  objs.forEach(function(o){
    if(o.type==='text'){
      fonts[o.font]=1;
      if(/[A-Za-z0-9]/.test(o.text||'')&&(o.font===TOKENS.fonts.title||o.font===TOKENS.fonts.body))fonts[TOKENS.fonts.latin]=1;
      var tb=textBox(o,measure);
      images.forEach(function(im){if(hitsPhoto(tb,im,0))issues.push('文字压照片：'+o.role+' / '+im.role);});
      objs.forEach(function(o2){if(o2!==o&&o2.type==='text'&&!o.rot&&!o2.rot&&objs.indexOf(o2)>objs.indexOf(o)&&overlapArea(tb,textBox(o2,measure))>0)issues.push('文字互相压：'+o.role+' / '+o2.role);});
    }else if(o.type==='shape'){
      if(o.accent)accent+=o.w*o.h;
      if(isOverlay(o))issues.push('照片上有蒙版：'+o.role);
      if(o.accent)images.forEach(function(im){if(overlapArea(o,photoBox(im))>0)issues.push('强调色碰照片：'+(o.role||'色块'));});
    }else if(o.type==='image'){
      photo+=o.w*o.h;
    }
    ['x','y'].forEach(function(k){if(Math.round(o[k])%TOKENS.space.grid!==0)issues.push('不在 8px 网格：'+(o.role||o.type)+'.'+k);});
  });
  var nFonts=Object.keys(fonts).length;
  if(nFonts>TOKENS.fonts.max)issues.push('字体超过 3 种：'+Object.keys(fonts).join('、'));
  var accents={};objs.forEach(function(o){if(o.type==='shape'&&o.accent)accents[String(o.color).toUpperCase()]=1;});
  if(Object.keys(accents).length>1)issues.push('强调色不止一种');
  if(accent/(W*H)>TOKENS.color.accentMaxShare+1e-6)issues.push('强调色超过 10%');
  return {fonts:Object.keys(fonts),fontCount:nFonts,accentShare:accent/(W*H),photoShare:Math.min(1,photo/(W*H)),issues:issues,ok:issues.length===0};
}

/* 在后台加载站内字体（base64 文本 → FontFace）。返回的 Promise 不会失败。 */
var readyPromise=null;
function b64ToBytes(b64){
  var bin=root.atob(String(b64).replace(/\s+/g,'')),len=bin.length,out=new Uint8Array(len);
  for(var i=0;i<len;i++)out[i]=bin.charCodeAt(i);
  return out;
}
function loadFonts(base){
  if(readyPromise)return readyPromise;
  if(typeof root.FontFace!=='function'||!root.document||!root.document.fonts||typeof root.fetch!=='function'){readyPromise=Promise.resolve({loaded:0,failed:TOKENS.fontFiles.length});return readyPromise;}
  base=base||'';
  var loaded=0,failed=0;
  readyPromise=Promise.all(TOKENS.fontFiles.map(function(f){
    return root.fetch(base+f.file).then(function(r){if(!r.ok)throw new Error(r.status);return r.text();}).then(function(txt){
      var face=new root.FontFace(f.family,b64ToBytes(txt).buffer,{weight:f.weight,style:'normal',display:'block'});
      return face.load().then(function(ff){root.document.fonts.add(ff);loaded++;});
    }).catch(function(){failed++;});
  })).then(function(){return {loaded:loaded,failed:failed};});
  return readyPromise;
}
function ready(){return readyPromise||loadFonts();}

var api={TOKENS:TOKENS,palette:palette,toneOf:toneOf,lum:lum,roleKind:roleKind,frameKey:frameKey,framePad:framePad,lineWidth:lineWidth,
  fontStack:fontStack,snap:snap,styleText:styleText,applyScene:applyScene,audit:audit,photoBox:photoBox,textBox:textBox,
  overlapArea:overlapArea,hitsPhoto:hitsPhoto,loadFonts:loadFonts,ready:ready};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.DesignTokens=api;
})(typeof window!=='undefined'?window:globalThis);
