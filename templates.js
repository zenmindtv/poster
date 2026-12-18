/* 海报设计 Poster V9 · 模板与配色
   每个模板是一个排版函数：按画布宽高计算位置，文字有明确的四级层级（标题 / 副标题 / 信息 / 署名）。
   换模板时：用户改过的文字、放进去的照片、滤镜会带到新模板；没改过的文字显示新模板自己的示例。 */
'use strict';
const SANS='V3 NotoSansSC',SERIF='V3 NotoSerifSC',KAI='V3 LXGWWenKai',XW='V3 ZCOOLXiaoWei',HAND='Pen LongCang',HAND2='Pen Xiaolai';
const PALETTES={
  paper:{name:'纸墨',bg:'#f2eee5',ink:'#1a1a18',accent:'#c8432b',muted:'#77716a',soft:'#e4ddcf'},
  night:{name:'夜色',bg:'#121315',ink:'#f1ede4',accent:'#e2b45c',muted:'#9a978f',soft:'#1f2124'},
  pine:{name:'松林',bg:'#1f3a2f',ink:'#f0ebde',accent:'#e0a845',muted:'#a9bcae',soft:'#29483b'},
  navy:{name:'藏青',bg:'#14233b',ink:'#f2ede3',accent:'#ef7a45',muted:'#93a1b6',soft:'#1d3150'},
  brick:{name:'砖红',bg:'#b8432d',ink:'#fbf1e3',accent:'#1a1a18',muted:'#f2c6b2',soft:'#a33a26'},
  mist:{name:'雾蓝',bg:'#dfe6e9',ink:'#15283a',accent:'#2c64c9',muted:'#5f707d',soft:'#cdd8dd'},
  lemon:{name:'柠黄',bg:'#f2cf4a',ink:'#1a1a18',accent:'#c8432b',muted:'#5f5530',soft:'#e6c03b'},
  rose:{name:'胭脂',bg:'#f3ddd6',ink:'#3b1d1c',accent:'#b23446',muted:'#8f6964',soft:'#e9cdc4'},
  /* 节日配色（V9.2） */
  cny:{name:'中国红',bg:'#b3231f',ink:'#fbe6b2',accent:'#f0c24b',muted:'#f2c3a3',soft:'#9c1c19'},
  moonnight:{name:'月夜',bg:'#17203a',ink:'#f4ead0',accent:'#f2c14e',muted:'#9aa6c2',soft:'#222d4a'},
  spring:{name:'清明',bg:'#e6ece2',ink:'#22352c',accent:'#5f8a6a',muted:'#6f7d73',soft:'#d4ddd0'},
  autumn:{name:'菊黄',bg:'#f4e7c9',ink:'#3a2a1a',accent:'#c47a24',muted:'#8a7356',soft:'#e8d5ab'},
  xmas:{name:'冬青',bg:'#173a2c',ink:'#f6efe0',accent:'#d8342f',muted:'#a8bfae',soft:'#1f4a38'},
  gala:{name:'香槟夜',bg:'#10131f',ink:'#f3ead8',accent:'#e6c36a',muted:'#8f93a8',soft:'#1b2033'},
  love:{name:'玫瑰',bg:'#f7e1e3',ink:'#4a1622',accent:'#d9456a',muted:'#a06c74',soft:'#efd0d4'},
  candy:{name:'糖果',bg:'#fff3e3',ink:'#2a1f3d',accent:'#f06a7e',muted:'#7d7096',soft:'#ffe3c4'},
  disco:{name:'派对夜',bg:'#24193a',ink:'#fff3e4',accent:'#ff6f91',muted:'#b9a6d9',soft:'#2f2350'},
  ivory:{name:'象牙',bg:'#f8f4ec',ink:'#3a3530',accent:'#b8955a',muted:'#8c8477',soft:'#ece4d4'}
};
const PALETTE_GROUPS=[['日常',['paper','night','pine','navy','brick','mist','lemon','rose']],['节日',['cny','moonnight','spring','autumn','xmas','gala','love','candy','disco','ivory']]];
const ROLE={mark:'大字',title:'标题',subtitle:'副标题',body:'正文',meta:'信息',kicker:'眉题',signature:'署名',number:'数字',masthead:'刊名',caption:'图注',mark:'引号'};
const DEFAULTS={mark:'',title:'山海之间',subtitle:'一次关于远方的影像记录',body:'我们走了很远的路，只为在某个清晨，看见光落在山的另一面。',meta:'2026.12.20 — 2027.01.10',kicker:'ZENMIND · FIELD NOTES',signature:'ZENMIND',number:'01',masthead:'ZENMIND'};
const TEMPLATE_CATS=[['all','全部'],['fest','节日'],['celebrate','庆祝'],['photo','摄影'],['mag','杂志'],['type','文字'],['multi','多图'],['collage','拼贴'],['event','活动']];

/* ---------- 构建器 ---------- */
function makeBuilder(W,H,P,tpl,carry){
  const S=Math.min(W,H),m=Math.round(S*.075),objs=[],texts=carry.texts||{},pids=carry.photos||[];
  const B={W,H,S,m,P,objs,land:W/H>1.2,tall:H/W>1.55,sq:Math.abs(W/H-1)<.12,
    rect(x,y,w,h,color,o){o=o||{};const s={id:uid(),type:'shape',role:o.role||'装饰',shape:o.shape||'rect',x,y,w,h,color:color||P.ink,opacity:o.op==null?1:o.op};if(o.grad){s.grad=o.grad;s.gradDir=o.dir||'v'}if(o.over)s.overlay=true;objs.push(s);return s},
    circle(x,y,d,color,o){return B.rect(x,y,d,d,color,Object.assign({shape:'circle'},o))},
    /* 节日装饰图案（motifs.js）：默认盖在照片上面、文字下面 */
    motif(kind,x,y,w,o){o=o||{};const mm=(typeof MOTIFS!=='undefined')&&MOTIFS[kind];if(!mm)return null;const s={id:uid(),type:'shape',shape:'motif',motif:kind,role:mm.name,x,y,w,h:o.h||w/mm.ar,colors:(o.colors||mm.colors).slice(),opacity:o.op==null?1:o.op,rot:o.rot||0,seed:o.seed||(objs.length*131+17),deco:true};if(o.over!==false)s.overlay=true;objs.push(s);return s},
    /* 描边线框 */
    frame(x,y,w,h,color,lw,o){o=o||{};const s={id:uid(),type:'shape',role:'边框',shape:o.shape||'rect',x,y,w,h,color,line:lw,opacity:o.op==null?1:o.op};if(o.dash)s.dash=o.dash;if(o.r)s.r=o.r;if(o.over!==false)s.overlay=true;objs.push(s);return s},
    line(x,y,w,color,o){return B.rect(x,y,w,Math.max(2,Math.round(S*.0016)),color||P.ink,Object.assign({role:'细线'},o))},
    photo(n,x,y,w,h,o){o=o||{};const p=photoObject(pids[n-1]||null,x,y,w,h,'照片 '+n,{frame:o.frame||'none',rot:o.rot||0});p.slot='photo-'+n;
      if(o.clip){p.clip=o.clip;p.outerShape=o.clip}if(o.filter)p.filter=o.filter;if(o.tint){p.tint=o.tint;p.blend=o.blend||'multiply'}
      const pp=carry.photoProps&&carry.photoProps[p.slot];if(pp&&((pp.filter&&pp.filter!=='none')||pp.tint))for(const k of ['filter','filterAmount','tint','blend'])if(pp[k]!==undefined)p[k]=pp[k];
      if(pp&&pp.print)p.print=JSON.parse(JSON.stringify(pp.print));
      objs.push(p);return p},
    /* 文字：o = {font,weight,color,align,lh,op,vertical,fillW,maxSize,maxH,bottom,middle} */
    text(slot,x,y,w,size,o){o=o||{};const def=(tpl.defaults&&tpl.defaults[slot]!=null)?tpl.defaults[slot]:(DEFAULTS[slot]!=null?DEFAULTS[slot]:'');
      let t=texts[slot]!=null?texts[slot]:def;const vert=s=>Array.from(String(s).replace(/\s+/g,'')).join('\n');
      const defShown=o.vertical?vert(def):def;if(o.vertical)t=vert(t);
      const ob=textObject(t,x,y,w,size,o.color||P.ink,o.weight||400,o.font||SANS,o.align||'left',ROLE[slot.replace(/-\d+$/,'')]||slot);
      const ts=carry.textStyle&&carry.textStyle[slot];if(ts){Object.assign(ob,ts);ob.styled=true}
      ob.slot=slot;ob.def=defShown;ob.lineHeight=o.lh||1.25;if(o.vertical)ob.vertical=true;if(o.op!=null)ob.opacity=o.op;
      if(o.fillW)ob.size=Math.min(o.maxSize||600,sizeToFillWidth(ob,w));
      /* 标题尽量不在词中间断行：先缩到每行都放得下（最多缩到一半），再按高度上限收 */
      if(slot==='title'&&!o.vertical&&!o.fillW&&o.noWrap!==false){const lines=String(t).split('\n').length,min=o.minSize||ob.size*.5;let k=0;while(k++<30&&ob.size>min&&textRows(ob).length>lines)ob.size=Math.max(min,Math.round(ob.size*.95))}
      if(o.maxH)fitText(ob,o.maxH,o.minSize);
      const h=B.h(ob);if(o.bottom!=null)ob.y=o.bottom-h;else if(o.middle!=null)ob.y=o.middle-h/2;
      objs.push(ob);return ob},
    h(o){return o&&String(o.text).trim()?textBlockHeight(o):0},
    after(o,gap){return o.y+B.h(o)+(B.h(o)?gap:0)},
    foot(x,w,color,opt){opt=opt||{};const fs=S*.021,lh=fs*1.25,y=H-m-lh;B.line(x,y-S*.028,w,color||P.ink,{op:.35,over:opt.over});
      B.text('meta',x,y,w*.66,fs,{color:color||P.ink,op:.8});B.text('signature',x+w*.34,y,w*.66,fs,{color:color||P.ink,align:'right',weight:700,font:SANS});return y-S*.028}
  };
  return B;
}

/* ---------- 节日模板共用：双线金框 + 四角回纹；居中/靠左的落款 ---------- */
function festFrame(B){const{W,H,S,m,P}=B,b=m*.42;B.frame(b,b,W-2*b,H-2*b,P.accent,S*.004,{op:.9});B.frame(b+S*.014,b+S*.014,W-2*b-S*.028,H-2*b-S*.028,P.accent,S*.0016,{op:.6});
  const f=S*.075,o=b+S*.026;B.motif('fret',o,o,f,{colors:[P.accent]});B.motif('fret',W-o-f,o,f,{colors:[P.accent],rot:90});B.motif('fret',W-o-f,H-o-f,f,{colors:[P.accent],rot:180});B.motif('fret',o,H-o-f,f,{colors:[P.accent],rot:270})}
function festFoot(B,tx,tw,al,plain){const{H,S,m,P}=B,a=al==='center'?'center':'left';const sig=B.text('signature',tx,0,tw,S*.022,{align:a,weight:700,color:P.accent,bottom:H-m*(plain?1:1.25)});
  const meta=B.text('meta',tx,0,tw,S*.021,{align:a,color:P.muted,bottom:sig.y-(B.h(sig)?S*.012:0)});return B.h(meta)?meta.y:sig.y}
/* 把 objs[i0..] 这一组（主图 + 文字）整体移到 top..bot 的正中 */
function centerGroup(B,i0,top,bot){let y0=1e9,y1=-1e9;for(let i=i0;i<B.objs.length;i++){const o=B.objs[i],h=o.type==='text'?B.h(o):o.h;if(o.type==='text'&&!h)continue;y0=Math.min(y0,o.y);y1=Math.max(y1,o.y+h)}
  if(y1<y0)return;const dy=(top+bot)/2-(y0+y1)/2;for(let i=i0;i<B.objs.length;i++)B.objs[i].y+=dy}
/* 居中构图的节日模板：先排落款，再排「主图 + 文字」并整体居中。visual(cx,cy,d) 画主图，text(tx,ty,tw,al) 排文字并返回最后一个文字对象 */
function festStack(B,o){const{W,H,S,m}=B;let tx,tw,al;
  if(B.land){tx=W*(o.landTx||.54);tw=W-tx-m*1.3;al='left'}else{tx=m*1.2;tw=W-2.4*m;al='center'}
  const footTop=festFoot(B,tx,tw,al,o.plain),top=o.top!=null?o.top:m*1.3,bot=footTop-S*.045;
  if(B.land){const d=Math.min(H*(o.landD||.6),W*.42);const v0=B.objs.length;o.visual(W*(o.landCx||.28),H/2,d);const t0=B.objs.length;o.text(tx,0,tw,al);centerGroup(B,t0,top,bot);return}
  const d=Math.min(S*o.d,(bot-top)*(o.share||.5));const g0=B.objs.length;o.visual(W/2,d/2,d);o.text(tx,d+S*(o.gap||.07),tw,al);centerGroup(B,g0,top,bot)}
/* ---------- 模板 ---------- */
const TEMPLATE_LIST=[
/* ===== 节日（V9.2 新增，排在最前） ===== */
{id:'cny-fu',name:'福到新春',cat:'fest',photos:0,pal:'cny',tip:'红底金框，挂两盏灯笼，中间一个斗方「福」字。适合春节贺卡和拜年海报。',
 defaults:{mark:'福',title:'新春快乐',subtitle:'恭贺新禧 · 万事如意',meta:'丁未羊年 · 2027',signature:'ZENMIND 敬贺'},
 build(B){const{W,H,S,m,P}=B;festFrame(B);
  B.motif('lantern',m*1.25,-S*.01,S*.13,{colors:['#e34b2f',P.accent]});B.motif('lantern',W-m*1.25-S*.13,-S*.01,S*.13,{colors:['#e34b2f',P.accent]});
  B.motif('cloud',m*.95,H-m*.95-S*.1,S*.2,{colors:[P.accent],op:.8});B.motif('cloud',W-m*.95-S*.2,H-m*.95-S*.1,S*.2,{colors:[P.accent],op:.8});
  festStack(B,{d:.44,top:m*1.2+S*.1,visual(cx,cy,d){B.rect(cx-d/2,cy-d/2,d,d,P.accent,{shape:'diamond',role:'斗方'});B.frame(cx-d*.42,cy-d*.42,d*.84,d*.84,P.bg,S*.003,{shape:'diamond',op:.5});B.text('mark',cx-d/2,0,d,d*.5,{font:HAND,color:P.bg,align:'center',lh:1,middle:cy})},
    text(tx,ty,tw,al){const t=B.text('title',tx,ty,tw,S*.12,{font:XW,color:P.ink,align:al,lh:1.1,maxH:H*.18});B.text('subtitle',tx,B.after(t,S*.025),tw,S*.034,{color:P.muted,align:al,maxH:H*.08})}})}},
{id:'cny-family',name:'阖家团圆',cat:'fest',photos:1,pal:'cny',tip:'全家福照片配白边，灯笼挂在照片两角。适合拜年、团圆饭合影。',
 defaults:{title:'阖家团圆',subtitle:'新春快乐 · 年年有余',meta:'丁未羊年 · 正月初一',signature:'一家人'},
 build(B){const{W,H,S,m,P}=B;festFrame(B);if(!B.land){B.motif('cloud',m*.95,H-m*.95-S*.1,S*.18,{colors:[P.accent],op:.75});B.motif('cloud',W-m*.95-S*.18,H-m*.95-S*.1,S*.18,{colors:[P.accent],op:.75})}
  festStack(B,{d:.9,share:.62,landD:.74,landCx:.29,landTx:.56,top:m*1.5,gap:.08,visual(cx,cy,d){const pw=B.land?Math.min(d*1.25,W*.46):Math.min(W-2.7*m,d*1.18),ph=B.land?Math.min(d,pw*.85):Math.min(d,pw*.85),px=cx-pw/2,py=cy-ph/2;
      B.photo(1,px,py,pw,ph,{frame:'white'});const ls=S*.11;B.motif('lantern',px-ls*.35,py-ls*.5,ls,{colors:['#e34b2f',P.accent]});B.motif('lantern',px+pw-ls*.65,py-ls*.5,ls,{colors:['#e34b2f',P.accent]})},
    text(tx,ty,tw,al){const t=B.text('title',tx,ty,tw,S*.11,{font:XW,align:al,lh:1.1,maxH:H*.16});B.text('subtitle',tx,B.after(t,S*.02),tw,S*.032,{color:P.muted,align:al,maxH:H*.08})}})}},
{id:'yuanxiao',name:'元宵灯会',cat:'fest',photos:0,pal:'moonnight',tip:'一串高低错落的灯笼挂在夜空，月亮在下方升起。适合元宵、灯会、猜灯谜活动。',
 defaults:{title:'元宵节快乐',subtitle:'正月十五 · 灯火可亲',body:'愿你，人月两团圆。',meta:'正月十五 · 元宵',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;const n=B.land?7:5;for(let i=0;i<n;i++){const t=(i+.5)/n,sz=S*(.1+((i*37)%3)*.022),x=t*W-sz/2,y=-S*(.005+((i*53)%4)*.012);B.motif('lantern',x,y,sz,{colors:[i%2?'#e34b2f':'#f0663a',P.accent]})}
  const md=S*(B.land?.4:.5);B.motif('moon',W-md*.85,H*(B.land?.42:.52),md,{colors:[P.ink==='#f4ead0'?'#f6dc98':'#f6dc98','#c9a35a'],op:.95});
  B.motif('cloud',W-md*.9,H*(B.land?.42:.52)+md*.62,md*.55,{colors:[P.muted],op:.6});
  const tw=B.land?W*.5:W-2*m,ty=B.land?H*.38:H*.36;const t=B.text('title',m,ty,tw,S*.12,{font:XW,lh:1.1,maxH:H*.2});
  const sub=B.text('subtitle',m,B.after(t,S*.025),tw,S*.034,{color:P.accent,maxH:H*.08});B.text('body',m,B.after(sub,S*.05),tw*.8,S*.03,{color:P.muted,lh:1.6,maxH:H*.12});B.foot(m,W-2*m)}},
{id:'midautumn',name:'花好月圆',cat:'fest',photos:0,pal:'moonnight',tip:'一轮大月亮挂在右上，祥云和桂花点缀。适合中秋节问候与赏月活动。',
 defaults:{title:'花好月圆',subtitle:'但愿人长久，千里共婵娟',meta:'八月十五 · 中秋',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;const md=S*(B.land?.8:.7);B.motif('moon',W-md*.82,-md*.12,md,{colors:['#f6dc98','#c9a35a']});
  B.motif('cloud',W-md*.95,md*.55,md*.45,{colors:[P.muted],op:.55});B.motif('cloud',W-md*.45,md*.72,md*.32,{colors:[P.muted],op:.4});
  const ow=S*(B.land?.38:.48);B.motif('osmanthus',W-ow-m*.3,H-ow/1.4-m*1.7,ow,{colors:['#5f7a46','#f2b93b']});
  const tw=B.land?W*.5:W-2*m,fy=B.foot(m,W-2*m,null);
  const sub=B.text('subtitle',m,0,tw*.8,S*.034,{color:P.muted,lh:1.5,maxH:H*.1,bottom:fy-S*(B.land?.05:.2)});
  B.text('title',m,0,tw*.75,S*.15,{font:XW,lh:1.05,maxH:H*.3,bottom:sub.y-S*.03})}},
{id:'qingming',name:'清明时节',cat:'fest',photos:1,pal:'spring',tip:'拱门形的春景照片，柳枝从上方垂下，燕子和细雨点缀，竖排标题。适合清明踏青与追思。',
 defaults:{title:'清明',subtitle:'春和景明 · 慎终追远',meta:'清明时节 · 踏青',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;const pw=B.land?W*.5:W*.6,ph=B.land?H-2*m:H*.66,px=W-m-pw,py=B.land?m:H*.16;
  B.photo(1,px,py,pw,ph,{clip:'arch'});B.motif('willow',px+pw*.25,0,pw*.85,{colors:[P.accent],op:.95});
  B.motif('rain',m*.4,m*.3,px-m*.4,{h:H*.75,colors:[P.muted],op:.45,over:false});
  B.motif('swallow',m,m*.9,S*.1,{colors:[P.ink]});B.motif('swallow',m+S*.13,m*1.5,S*.07,{colors:[P.ink],rot:8});
  const t=B.text('title',m,H*.28,S*.2,S*.15,{font:XW,vertical:true,lh:1.05,maxH:H*.42});
  B.text('subtitle',m+t.size*1.25,H*.29,S*.05,S*.03,{vertical:true,color:P.muted,lh:1.15,maxH:H*.45});
  B.text('meta',m,0,px-2*m,S*.02,{color:P.muted,bottom:H-m-S*.04});B.text('signature',m,0,px-2*m,S*.021,{weight:700,bottom:H-m})}},
{id:'chongyang',name:'九九重阳',cat:'fest',photos:1,pal:'autumn',tip:'菊花与远山，中间一张带白边的照片。适合重阳节问候长辈、登高合影。',
 defaults:{title:'九九重阳',subtitle:'登高望远 · 岁岁安康',body:'愿家人，常健常安。',meta:'九月初九 · 重阳',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;const cd=S*.42;B.motif('chrysanthemum',W-cd*.7,-cd*.28,cd,{colors:[P.accent,'#8a4a18']});B.motif('chrysanthemum',W-cd*.95,cd*.38,cd*.45,{colors:['#e9b44c','#8a4a18'],op:.95});
  B.motif('hills',0,H-S*.36,W,{h:S*.36,colors:[P.muted],op:.55,over:false});
  const t=B.text('title',m,m*1.1,B.land?W*.45:W*.7,S*.12,{font:XW,lh:1.1,maxH:H*.18});const sub=B.text('subtitle',m,B.after(t,S*.02),W*.6,S*.032,{color:P.muted,maxH:H*.07});
  let px,py,pw,ph;if(B.land){px=W*.5;py=m*1.6;pw=W*.4;ph=H*.55}else{px=m*1.4;py=B.after(sub,S*.08);pw=W-2.8*m;ph=Math.min(H*.42,H-py-S*.42)}
  B.photo(1,px,py,pw,ph,{frame:'white',rot:-2});B.motif('chrysanthemum',px-cd*.2,py+ph-cd*.25,cd*.38,{colors:['#e9b44c','#8a4a18']});
  B.text('body',m,0,W*.6,S*.03,{lh:1.5,bottom:H-m-S*.07,maxH:H*.08});B.text('meta',m,0,W*.6,S*.02,{color:P.ink,op:.8,bottom:H-m});B.text('signature',W*.4,0,W*.6-m,S*.021,{align:'right',weight:700,bottom:H-m})}},
{id:'xmas',name:'圣诞快乐',cat:'fest',photos:1,pal:'xmas',tip:'圆形照片像一只花环，上方挂着彩球，雪花飘落。适合圣诞贺卡和节日合影。',
 defaults:{kicker:'Merry Christmas',title:'圣诞快乐',subtitle:'平安喜乐 · 万事顺遂',meta:'12.25 · 圣诞节',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;const G='#e3c56f';
  for(const[fx,len,c]of[[.12,.26,P.accent],[.24,.16,G],[.76,.2,G],[.88,.3,P.accent]]){const w=S*.075;B.motif('bauble',W*fx-w/2,0,w,{h:S*len,colors:[c,G]})}
  for(const[fx,fy,s]of[[.08,.45,.05],[.92,.5,.04],[.16,.78,.035],[.86,.82,.05],[.5,.06,.03],[.36,.16,.025],[.66,.12,.03]])B.motif('snowflake',W*fx-S*s/2,H*fy,S*s,{colors:['#ffffff'],op:.55});
  festStack(B,{d:.5,plain:true,top:m+S*.12,gap:.12,visual(cx,cy,d){B.circle(cx-d*.54,cy-d*.54,d*1.08,G,{role:'金环'});B.circle(cx-d*.52,cy-d*.52,d*1.04,P.bg,{role:'金环'});B.photo(1,cx-d/2,cy-d/2,d,d,{clip:'circle'});
      const hw=d*.42;B.motif('holly',cx-hw*1.05,cy+d*.32,hw,{colors:['#2f6b45',P.accent]});B.motif('holly',cx+hw*.05,cy+d*.36,hw*.85,{colors:['#2f6b45',P.accent],rot:20})},
    text(tx,ty,tw,al){const k=B.text('kicker',tx,ty,tw,S*.1,{font:'Pen Caveat',weight:700,color:G,align:al,lh:1,maxH:H*.12});const t=B.text('title',tx,B.after(k,S*.01),tw,S*.06,{font:XW,align:al,maxH:H*.1});B.text('subtitle',tx,B.after(t,S*.015),tw,S*.03,{color:P.muted,align:al,maxH:H*.07})}})}},
{id:'newyear',name:'新年烟花',cat:'fest',photos:0,pal:'gala',tip:'夜空里绽开几朵烟花，巨大的年份数字。适合元旦、跨年派对和新年计划。',
 defaults:{number:'2027',title:'新年快乐',kicker:'Happy New Year',meta:'2027.01.01',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;B.motif('firework',-S*.06,-S*.04,S*.5,{colors:[P.accent,'#f39ac0']});B.motif('firework',W-S*.4,S*.06,S*.36,{colors:['#8fdcef',P.accent]});B.motif('firework',W*.45,-S*.06,S*.22,{colors:['#f4efe2','#f39ac0'],op:.8});
  for(const[fx,fy,s]of[[.2,.42,.03],[.82,.4,.04],[.6,.3,.02]])B.motif('sparkle',W*fx,H*fy,S*s,{colors:[P.ink],op:.8});
  B.motif('confetti',0,H*.55,W,{h:H*.45,colors:[P.accent,'#f39ac0','#8fdcef','#f4efe2'],op:.35,over:false});
  const fy=B.foot(m,W-2*m);const t=B.text('title',m,0,W-2*m,S*.08,{font:XW,maxH:H*.1,bottom:fy-S*.06});
  const k=B.text('kicker',m,0,W-2*m,S*.07,{font:'Pen Caveat',color:P.accent,bottom:t.y-S*.01,maxH:H*.1});
  B.text('number',m,0,W-2*m,S*.3,{weight:900,color:P.accent,fillW:true,maxSize:S*.42,lh:1,maxH:H*.3,bottom:k.y-S*.02})}},
{id:'valentine',name:'情人节',cat:'fest',photos:1,pal:'love',tip:'心形照片，四周散落爱心，虚线框像一封情书。适合情人节、纪念日。',
 defaults:{kicker:'Be My Valentine',title:'我们的情人节',subtitle:'往后余生，风雪是你，平淡是你',meta:'2.14 · 情人节',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;const b=m*.5;B.frame(b,b,W-2*b,H-2*b,P.accent,S*.002,{r:S*.02,op:.5});B.frame(b+S*.012,b+S*.012,W-2*b-S*.024,H-2*b-S*.024,P.accent,S*.0015,{r:S*.015,dash:[S*.004,S*.008],op:.45});
  B.motif('hearts',W-m*.6-S*.26,m*.6,S*.26,{colors:[P.accent,'#f08aa2']});B.motif('hearts',m*.6,H-m*.6-S*.18,S*.2,{colors:['#f08aa2',P.accent],rot:-12});
  festStack(B,{d:.56,plain:true,top:m*1.2,visual(cx,cy,d){B.photo(1,cx-d/2,cy-d/2,d,d,{clip:'heart'})},
    text(tx,ty,tw,al){const k=B.text('kicker',tx,ty,tw,S*.09,{font:'Pen Caveat',weight:700,color:P.accent,align:al,lh:1,maxH:H*.1});const t=B.text('title',tx,B.after(k,S*.012),tw,S*.06,{font:XW,align:al,maxH:H*.1});B.text('subtitle',tx,B.after(t,S*.015),tw,S*.03,{color:P.muted,align:al,maxH:H*.08})}})}},
{id:'birthday',name:'生日快乐',cat:'celebrate',photos:1,pal:'candy',tip:'彩旗、气球、彩纸屑和一块小蛋糕，中间是寿星的圆形照片。适合生日邀请和祝福。',
 defaults:{kicker:'Happy Birthday',title:'生日快乐',subtitle:'愿你被这个世界温柔以待',meta:'12.20 · 一起来吃蛋糕吧',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;B.motif('confetti',0,0,W,{h:H,colors:[P.accent,'#f5b83d','#5cb8c9','#a98be0'],op:.35,over:false});
  B.motif('bunting',-S*.02,-S*.005,W/2+S*.04,{colors:[P.accent,'#f5b83d','#5cb8c9','#8fc46e']});B.motif('bunting',W/2-S*.02,-S*.005,W/2+S*.04,{colors:['#5cb8c9','#8fc46e',P.accent,'#f5b83d']});
  festStack(B,{d:.46,plain:true,top:m+S*.1,landD:.56,landTx:.53,visual(cx,cy,d){B.circle(cx-d*.54,cy-d*.54,d*1.08,'#ffffff',{role:'白边'});B.photo(1,cx-d/2,cy-d/2,d,d,{clip:'circle'});
      B.motif('balloons',B.land?W-m*.3-S*.22:Math.min(W-m*.3-S*.22,cx+d*.62),B.land?m*1.6:cy-d*.48,S*.22,{colors:[P.accent,'#5cb8c9','#f5b83d']});B.motif('cake',Math.max(m*.5,cx-d*.62-S*.17),cy+d*.08,S*.17,{colors:['#f6d4c8',P.accent,'#f5b83d']})},
    text(tx,ty,tw,al){const k=B.text('kicker',tx,ty,tw,S*.1,{font:'Pen Caveat',weight:700,color:P.accent,align:al,lh:1,maxH:H*.12});const t=B.text('title',tx,B.after(k,S*.01),tw,S*.07,{weight:900,align:al,maxH:H*.1});B.text('subtitle',tx,B.after(t,S*.015),tw,S*.03,{color:P.muted,align:al,maxH:H*.08})}})}},
{id:'party',name:'派对邀请',cat:'celebrate',photos:0,pal:'disco',tip:'巨大的 PARTY 字样、彩纸屑和星芒，下方写时间地点。适合聚会、生日派对、公司年会。',
 defaults:{kicker:'YOU ARE INVITED',title:'PARTY\nNIGHT',body:'时间　周六 20:00\n地点　城市屋顶花园\n着装　闪亮一点',signature:'ZENMIND'},
 build(B){const{W,H,S,m,P}=B;B.motif('confetti',0,0,W,{h:H*.6,colors:[P.accent,'#f5b83d','#5cb8c9',P.muted],op:.55,over:false});
  for(const[fx,fy,s]of[[.82,.1,.08],[.12,.36,.05],[.9,.46,.04],[.55,.06,.035]])B.motif('sparkle',W*fx,H*fy,S*s,{colors:['#f5b83d']});
  B.text('kicker',m,m,W-2*m,S*.024,{weight:700,color:P.accent});
  const t=B.text('title',m,m+S*.08,W-2*m,S*.3,{weight:900,lh:.98,fillW:true,maxSize:S*.38,maxH:H*.46});
  B.rect(m,B.after(t,S*.04),S*.12,S*.014,P.accent,{role:'色块'});const by=B.after(t,S*.09);
  B.motif('balloons',W-m-S*.22,by-S*.02,S*.22,{colors:[P.accent,'#5cb8c9','#f5b83d']});
  B.text('body',m,by,W*.62,S*.034,{lh:1.75,maxH:H-m-S*.08-by});B.text('signature',m,0,W-2*m,S*.021,{weight:700,color:P.muted,bottom:H-m})}},
{id:'wedding',name:'婚礼请柬',cat:'celebrate',photos:1,pal:'ivory',tip:'拱门形的合照、细金线框和一对戒指，适合婚礼请柬、Save the Date。',
 defaults:{kicker:'SAVE THE DATE',title:'陈先生 & 林小姐',subtitle:'Wedding · 我们结婚啦',body:'诚邀您见证我们的婚礼\n城市花园 · 草坪仪式',meta:'2027.05.20 · 星期四',signature:''},
 build(B){const{W,H,S,m,P}=B;const b=m*.5;B.frame(b,b,W-2*b,H-2*b,P.accent,S*.0025,{op:.8});B.frame(b+S*.014,b+S*.014,W-2*b-S*.028,H-2*b-S*.028,P.accent,S*.0012,{op:.6});
  festStack(B,{d:.62,share:.48,plain:true,top:m*1.3,gap:.05,landD:.76,landCx:.27,landTx:.5,visual(cx,cy,d){const ph=d,pw=d*.78;B.photo(1,cx-pw/2,cy-ph/2,pw,ph,{clip:'arch'})},
    text(tx,ty,tw,al){const k=B.text('kicker',tx,ty,tw,S*.022,{weight:700,color:P.accent,align:al});B.motif('rings',al==='center'?W/2-S*.045:tx,B.after(k,S*.02),S*.09,{colors:[P.accent]});
      const t=B.text('title',tx,B.after(k,S*.1),tw,S*.07,{font:SERIF,align:al,maxH:H*.1});const sub=B.text('subtitle',tx,B.after(t,S*.012),tw,S*.045,{font:'Pen Caveat',color:P.accent,align:al,maxH:H*.07});
      B.text('body',tx,B.after(sub,S*.03),tw,S*.026,{color:P.muted,align:al,lh:1.6,maxH:H*.1})}})}},
{id:'wedding-cn',name:'囍',cat:'celebrate',photos:0,pal:'cny',tip:'金色圆章里一个大「囍」字，梅花点缀四角。适合中式婚礼请柬、订婚喜帖。',
 defaults:{mark:'囍',title:'百年好合',subtitle:'陈先生 & 林小姐',meta:'2027.05.20 · 星期四',body:'敬备喜宴 · 恭候光临',signature:''},
 build(B){const{W,H,S,m,P}=B;festFrame(B);
  B.motif('plum',m*.7,m*.7,S*.3,{colors:['#f2d49a','#f7b4b0'],rot:180,op:.9});B.motif('plum',W-m*.7-S*.3,H-m*.7-S*.2,S*.3,{colors:['#f2d49a','#f7b4b0'],op:.9});
  festStack(B,{d:.48,top:m*1.3,landD:.6,landTx:.55,visual(cx,cy,d){B.circle(cx-d/2,cy-d/2,d,P.accent,{role:'圆章'});B.frame(cx-d*.44,cy-d*.44,d*.88,d*.88,P.bg,S*.003,{shape:'circle',op:.55});B.text('mark',cx-d/2,0,d,d*.56,{font:SERIF,weight:700,color:P.bg,align:'center',lh:1,middle:cy+d*.02})},
    text(tx,ty,tw,al){const t=B.text('title',tx,ty,tw,S*.1,{font:XW,align:al,lh:1.1,maxH:H*.15});const sub=B.text('subtitle',tx,B.after(t,S*.02),tw,S*.036,{color:P.ink,align:al,maxH:H*.07});B.text('body',tx,B.after(sub,S*.02),tw,S*.028,{color:P.muted,align:al,maxH:H*.07})}})}},
{id:'hero',name:'满版暮色',cat:'photo',photos:1,pal:'night',tip:'整张照片铺满，标题落在下方暗部。适合天空干净、下方偏暗的照片。',
 build(B){const{W,H,S,m}=B;B.photo(1,0,0,W,H);
  B.rect(0,H*.36,W,H*.64,null,{grad:['rgba(8,8,10,0)','rgba(8,8,10,.5)','rgba(8,8,10,.86)'],over:true,role:'暗部'});
  B.rect(0,0,W,H*.22,null,{grad:['rgba(8,8,10,.42)','rgba(8,8,10,0)'],over:true,role:'暗部'});
  B.text('kicker',m,m,W-2*m,S*.021,{color:'#ffffff',weight:700,op:.9});
  const fy=B.foot(m,W-2*m,'#ffffff',{over:true});
  const sub=B.text('subtitle',m,0,B.land?W*.55:W-2*m,S*.034,{color:'#ffffff',lh:1.45,maxH:H*.1,bottom:fy-S*.05,op:.92});
  B.text('title',m,0,B.land?W*.6:W-2*m,S*.155,{color:'#ffffff',weight:700,lh:1.06,maxH:H*.32,bottom:sub.y-S*.028})}},
{id:'gallery',name:'画廊白边',cat:'photo',photos:1,pal:'paper',tip:'照片四周留出均匀白边，下方是展签式的文字。适合作品展示。',
 build(B){const{W,H,S,m,P}=B;let tx,tw,ty;
  if(B.land){const pw=W*.6-m;B.photo(1,m,m,pw,H-2*m);tx=m+pw+m*1.1;tw=W-tx-m;ty=m}else{const ph=H*(B.tall?.6:.63);B.photo(1,m,m,W-2*m,ph);tx=m;tw=W-2*m;ty=m+ph+S*.06}
  const t=B.text('title',tx,ty,tw,S*.085,{font:SERIF,lh:1.15,maxH:H*.17});
  B.text('subtitle',tx,B.after(t,S*.022),tw,S*.03,{color:P.muted,lh:1.5,maxH:H*.09});B.foot(tx,tw)}},
{id:'titletop',name:'上题下图',cat:'photo',photos:1,pal:'paper',tip:'巨大的标题先出现，照片在下方出血铺满。先读题，再看图。',
 build(B){const{W,H,S,m,P}=B;const tw=B.land?W*.42-m:W-2*m;
  B.rect(m,m+S*.004,S*.026,S*.026,P.accent,{role:'色块'});B.text('kicker',m+S*.045,m,tw,S*.021,{weight:700});
  const t=B.text('title',m,m+S*.07,tw,S*.17,{weight:900,lh:1.04,maxH:B.land?H*.5:H*.27,fillW:!B.land,maxSize:S*.2});
  const sub=B.text('subtitle',m,B.after(t,S*.03),tw,S*.034,{color:P.muted,lh:1.45,maxH:H*.1});
  if(B.land){B.photo(1,W*.46,0,W*.54,H);B.foot(m,tw)}
  else{const py=Math.max(B.after(sub,S*.07),H*.44);B.photo(1,0,py,W,H-py);
   B.text('meta',m,0,W*.6,S*.021,{color:'#ffffff',bottom:H-m*.75,op:.9});B.text('signature',W*.4,0,W*.6-m,S*.021,{color:'#ffffff',weight:700,align:'right',bottom:H-m*.75})}}},
{id:'vertical',name:'竖排题签',cat:'photo',photos:1,pal:'pine',tip:'照片占右侧，左侧是竖排中文标题，像一张书签。标题四到八字最好看。',
 build(B){const{W,H,S,m,P}=B;const pw=B.land?W*.62:W*.62;B.photo(1,W-pw,0,pw,H);const col=W-pw;
  const t=B.text('title',m,m*1.1,S*.15,S*.105,{font:SERIF,vertical:true,lh:1.12,maxH:H-2*m-S*.24});
  B.text('subtitle',m+t.size*1.35,m*1.1+t.size*.2,S*.05,S*.03,{vertical:true,color:P.muted,lh:1.2,maxH:H*.5});
  B.line(m,H-m-S*.12,col-2*m,P.accent);
  B.text('meta',m,H-m-S*.09,col-2*m,S*.02,{color:P.muted,lh:1.5,maxH:S*.06});B.text('signature',m,0,col-2*m,S*.02,{weight:700,bottom:H-m})}},
{id:'diag',name:'斜切构图',cat:'photo',photos:1,pal:'brick',tip:'照片沿对角线切开，右下留给标题。适合动感、街头和建筑。',
 build(B){const{W,H,S,m,P}=B;B.photo(1,0,0,W*1.02,H*1.02,{clip:'diag'});
  B.text('kicker',m,m,W*.5,S*.021,{color:'#ffffff',weight:700,op:.95});
  const sig=B.text('signature',m,0,W-2*m,S*.021,{align:'right',weight:700,bottom:H-m});
  const meta=B.text('meta',m,0,W-2*m,S*.021,{align:'right',op:.85,bottom:sig.y-S*.015});
  const sub=B.text('subtitle',W*.4,0,W*.6-m,S*.032,{align:'right',lh:1.45,maxH:H*.1,bottom:meta.y-S*.05});
  B.text('title',W*.3,0,W*.7-m,S*.13,{align:'right',weight:900,lh:1.05,maxH:H*.26,bottom:sub.y-S*.025})}},
/* ===== 杂志 ===== */
{id:'masthead',name:'杂志封面',cat:'mag',photos:1,pal:'paper',tip:'刊名铺满顶部，封面故事在左下。人物照片主体最好在画面中下部。',
 defaults:{title:'慢下来的城市',subtitle:'封面故事',body:'在悉尼，用一整个夏天学会散步',meta:'NO.12 · 2026 冬季刊'},
 build(B){const{W,H,S,m,P}=B;B.photo(1,0,0,W,H);
  B.rect(0,0,W,H*.3,null,{grad:['rgba(0,0,0,.38)','rgba(0,0,0,0)'],over:true,role:'暗部'});B.rect(0,H*.55,W,H*.45,null,{grad:['rgba(0,0,0,0)','rgba(0,0,0,.62)'],over:true,role:'暗部'});
  const mh=B.text('masthead',m*.8,m*.65,W-1.6*m,S*.2,{color:'#ffffff',weight:900,fillW:true,lh:1,maxSize:S*.3});
  B.text('meta',m*.8,B.after(mh,S*.012),W*.6,S*.02,{color:'#ffffff',weight:700,op:.95});
  const fy=H-m;B.text('signature',m,0,W-2*m,S*.02,{color:'#ffffff',align:'right',weight:700,bottom:fy});
  const body=B.text('body',m,0,B.land?W*.4:W*.62,S*.032,{color:'#ffffff',lh:1.45,maxH:H*.1,bottom:fy-S*.06});
  const t=B.text('title',m,0,B.land?W*.5:W*.75,S*.1,{color:'#ffffff',font:SERIF,lh:1.12,maxH:H*.22,bottom:body.y-S*.025});
  B.text('subtitle',m,0,W*.5,S*.022,{color:P.accent==='#1a1a18'?'#ffffff':P.accent,weight:700,bottom:t.y-S*.02})}},
{id:'feature',name:'专题内页',cat:'mag',photos:1,pal:'paper',tip:'大号编号 + 标题 + 正文，像杂志的专题开篇。适合讲一段故事。',
 build(B){const{W,H,S,m,P}=B;let x0,y0,cw;
  if(B.land){B.photo(1,0,0,W*.5,H);x0=W*.5+m;y0=m;cw=W*.5-2*m}else{const ph=H*(B.tall?.48:.52);B.photo(1,0,0,W,ph);x0=m;y0=ph+m*.7;cw=W-2*m}
  const n=B.text('number',x0,y0-S*.02,S*.3,S*.19,{weight:900,color:P.accent,lh:1});
  const tx=x0+S*.27,tw=cw-S*.27;
  const t=B.text('title',tx,y0,tw,S*.07,{font:SERIF,lh:1.2,maxH:H*.15});
  const sub=B.text('subtitle',tx,B.after(t,S*.018),tw,S*.028,{color:P.muted,lh:1.5,maxH:H*.07});
  const fy=B.foot(x0,cw);B.text('body',tx,B.after(sub,S*.035),tw,S*.026,{lh:1.75,maxH:Math.max(S*.05,fy-S*.04-B.after(sub,S*.035))})}},
{id:'porthole',name:'圆窗',cat:'mag',photos:1,pal:'mist',tip:'照片裁成圆形居中，外圈一道细环。适合人像、花、月亮这类有中心的题材。',
 build(B){const{W,H,S,m,P}=B;
  if(B.land){const d=H-2*m;B.circle(m-d*.025,m-d*.025,d*1.05,P.accent,{role:'圆环'});B.circle(m-d*.01,m-d*.01,d*1.02,P.bg,{role:'圆环'});B.photo(1,m,m,d,d,{clip:'circle'});
   const x=m+d+m*1.2,w=W-x-m;const t=B.text('title',x,m*1.4,w,S*.11,{font:SERIF,lh:1.15,maxH:H*.4});B.text('subtitle',x,B.after(t,S*.03),w,S*.032,{color:P.muted,lh:1.5,maxH:H*.15});B.foot(x,w);return}
  const t=B.text('title',m,m*1.1,W-2*m,S*.09,{font:SERIF,align:'center',lh:1.15,maxH:H*.16});
  const sub=B.text('subtitle',m,B.after(t,S*.018),W-2*m,S*.03,{color:P.muted,align:'center',lh:1.5,maxH:H*.07});
  const top=B.after(sub,S*.06),bot=H-m-S*.1,d=Math.min(W-2*m,bot-top),x=(W-d)/2,y=top+(bot-top-d)/2;
  B.circle(x-d*.035,y-d*.035,d*1.07,P.accent,{role:'圆环'});B.circle(x-d*.02,y-d*.02,d*1.04,P.bg,{role:'圆环'});B.photo(1,x,y,d,d,{clip:'circle'});
  B.text('meta',m,0,W-2*m,S*.021,{align:'center',color:P.muted,bottom:H-m-S*.035});B.text('signature',m,0,W-2*m,S*.021,{align:'center',weight:700,bottom:H-m})}},
{id:'book',name:'书封',cat:'mag',photos:1,pal:'pine',tip:'竖排书名靠右，左侧一扇照片小窗，底部是出版信息。适合写作、读书、诗集。',
 defaults:{title:'远方与日常',subtitle:'一本关于看见的小书',signature:'ZENMIND 出版'},
 build(B){const{W,H,S,m,P}=B;const ts=S*.11;
  const t=B.text('title',W-m-ts*1.25,m*1.2,ts*1.3,ts,{font:SERIF,vertical:true,lh:1.08,maxH:H-2*m-S*.22});
  B.text('subtitle',W-m-ts*1.25-S*.075,m*1.3,S*.05,S*.03,{vertical:true,color:P.muted,lh:1.15,maxH:H*.55});
  const pw=B.land?W*.45:W*.52,ph=B.land?H-2*m-S*.16:H*.5;B.photo(1,m,B.land?m:H*.17,pw,ph);
  B.text('meta',m,m,pw,S*.02,{color:P.muted});B.line(m,H-m-S*.06,W*.35,P.accent);B.text('signature',m,0,W*.5,S*.024,{font:SERIF,bottom:H-m})}},
/* ===== 文字 ===== */
{id:'bigtype',name:'巨字',cat:'type',photos:0,pal:'lemon',tip:'标题铺满整个宽度，文字就是画面。短句（两行、每行三五字）效果最好。',
 defaults:{title:'把日常\n重新看见',body:'每天路过的街口、窗台和清晨六点的光，都值得被认真看一次。'},
 build(B){const{W,H,S,m,P}=B;B.text('kicker',m,m,W*.6,S*.021,{weight:700});B.text('signature',W*.4,m,W*.6-m,S*.021,{weight:700,align:'right'});
  B.rect(m,m+S*.06,S*.12,S*.014,P.accent,{role:'色块'});
  const bt=B.text('title',m,m+S*.11,W-2*m,S*.3,{weight:900,lh:1.02,fillW:true,maxSize:S*.42,maxH:H*.6});if(B.tall)bt.y=Math.max(bt.y,H*.42-B.h(bt)/2);
  const meta=B.text('meta',W*.55,0,W*.45-m,S*.021,{align:'right',weight:700,bottom:H-m});
  B.text('body',m,0,B.land?W*.4:W*.5,S*.028,{lh:1.6,maxH:H*.18,bottom:H-m})}},
{id:'quote',name:'引言',cat:'type',photos:0,pal:'rose',tip:'一句话 + 一个超大引号。适合摘抄、语录、读书笔记。',
 defaults:{title:'所有好看的照片，\n都来自愿意\n停下来的人。',subtitle:'—— 写给每一个拍照的人',mark:'“'},
 build(B){const{W,H,S,m,P}=B;const y0=B.tall?H*.22:0;B.text('mark',m-S*.01,y0+m*.3,S*.4,S*.42,{font:SERIF,color:P.accent,lh:1});
  const t=B.text('title',m,y0+m+S*.33,W-2*m,S*.088,{font:SERIF,lh:1.32,maxH:H-m*2-S*.55});
  B.text('subtitle',m,B.after(t,S*.05),W-2*m,S*.03,{color:P.muted});B.foot(m,W-2*m)}},
{id:'list',name:'清单',cat:'type',photos:0,pal:'paper',tip:'标题加一个编号清单。适合计划、推荐、步骤。正文里用「1. 」开头即可成为列表。',
 defaults:{title:'十二月\n想做的五件事',body:'1. 去海边看一次日出\n2. 给老朋友写一封信\n3. 读完那本放了很久的书\n4. 学会做一道家乡菜\n5. 拍一组属于自己的照片',number:'12'},
 build(B){const{W,H,S,m,P}=B;B.text('number',W*.4,m*.2,W*.6-m*.5,S*.5,{weight:900,color:P.accent,align:'right',lh:1,op:.14,fillW:true,maxSize:S*.5});
  B.text('kicker',m,m,W*.6,S*.021,{weight:700,color:P.accent});
  const t=B.text('title',m,m+S*.06,W-2*m,S*.1,{weight:900,lh:1.12,maxH:H*.25});
  B.rect(m,B.after(t,S*.05),S*.09,S*.012,P.accent,{role:'色块'});
  const fy=B.foot(m,W-2*m);const by=B.after(t,S*.11);B.text('body',m,by,W-2*m,S*.042,{lh:1.85,maxH:fy-S*.05-by})}},
{id:'geometry',name:'几何构成',cat:'type',photos:0,pal:'paper',tip:'一个大圆与一条色块控制视线，标题在下方。适合展览、音乐、讲座。',
 defaults:{title:'秩序\n与自由',subtitle:'一场关于形状的展览'},
 build(B){const{W,H,S,m,P}=B;const d=S*(B.sq?.72:.92);B.circle(W-d*.78,-d*.2,d,P.accent,{role:'大圆'});
  B.text('kicker',m,m,W*.4,S*.021,{weight:700});const fy=B.foot(m,W-2*m);
  const sub=B.text('subtitle',m,0,W-2*m,S*.032,{color:P.muted,bottom:fy-S*.05,maxH:H*.08});
  const t=B.text('title',m,0,B.land?W*.55:W-2*m,S*.15,{weight:900,lh:1.05,maxH:H*.3,bottom:sub.y-S*.025});
  const by=Math.min(H*.46,t.y-S*.1);B.rect(m,by,W*.42,S*.05,P.ink,{role:'色块'});B.circle(m+W*.42-S*.03,by-S*.11,S*.08,P.ink,{role:'小圆'})}},
/* ===== 多图 ===== */
{id:'triptych',name:'三联',cat:'multi',photos:3,pal:'paper',tip:'三张同主题照片并排，下方各有一个小标签。适合过程、时间、旅行三站。',
 defaults:{'caption-1':'晨','caption-2':'午','caption-3':'夜'},
 build(B){const{W,H,S,m,P}=B;const t=B.text('title',m,m,W-2*m,S*.085,{font:SERIF,lh:1.15,maxH:H*.15});
  const sub=B.text('subtitle',m,B.after(t,S*.015),W-2*m,S*.03,{color:P.muted,maxH:H*.06});
  const fy=B.foot(m,W-2*m),top=B.after(sub,S*.06),g=S*.022,cw=(W-2*m-2*g)/3,ch=fy-S*.12-top;
  for(let i=0;i<3;i++){const x=m+i*(cw+g);B.photo(i+1,x,top,cw,ch);B.text('caption-'+(i+1),x,top+ch+S*.022,cw,S*.024,{weight:700,color:P.ink})}}},
{id:'onethree',name:'一主三辅',cat:'multi',photos:4,pal:'night',tip:'一张主图定调，三张细节补充。适合活动回顾、一天的记录。',
 build(B){const{W,H,S,m,P}=B;const g=S*.02;
  if(B.land){const mw=W*.5;B.photo(1,m,m,mw,H-2*m);const x=m+mw+g,w=W-x-m,sh=(H*.5-g*2)/1,sw=(w-2*g)/3;for(let i=0;i<3;i++)B.photo(i+2,x+i*(sw+g),m,sw,H*.36);
   const t=B.text('title',x,m+H*.36+S*.05,w,S*.08,{weight:700,lh:1.1,maxH:H*.25});B.text('subtitle',x,B.after(t,S*.02),w,S*.028,{color:P.muted,maxH:H*.1});B.foot(x,w);return}
  const fy=B.foot(m,W-2*m);const sub=B.text('subtitle',m,0,W-2*m,S*.03,{color:P.muted,bottom:fy-S*.045,maxH:H*.07});
  const t=B.text('title',m,0,W-2*m,S*.085,{weight:700,lh:1.1,maxH:H*.16,bottom:sub.y-S*.02});
  const avail=t.y-S*.06-m,sw=(W-2*m-2*g)/3,sh=Math.min(sw,avail*.3),mh=avail-sh-g;
  B.photo(1,m,m,W-2*m,mh);for(let i=0;i<3;i++)B.photo(i+2,m+i*(sw+g),m+mh+g,sw,sh)}},
{id:'contact',name:'接触样片',cat:'multi',photos:6,pal:'night',tip:'六张照片像冲洗店的样片一样排开，带胶片编号。适合同一组照片。',
 build(B){const{W,H,S,m,P}=B;const cols=B.land?3:2,rows=B.land?2:3,g=S*.03;
  const t=B.text('title',m,0,W-2*m,S*.075,{weight:700,lh:1.1,maxH:H*.12,bottom:H-m-S*.07});B.text('meta',m,0,W*.5,S*.02,{color:P.accent,weight:700,bottom:H-m});B.text('signature',W*.5,0,W*.5-m,S*.02,{align:'right',color:P.muted,bottom:H-m});
  const top=m,bot=t.y-S*.06,cw=(W-2*m-(cols-1)*g)/cols,ch=(bot-top-(rows-1)*g)/rows;
  for(let i=0;i<cols*rows;i++){const c=i%cols,r=Math.floor(i/cols),x=m+c*(cw+g),y=top+r*(ch+g);B.photo(i+1,x,y,cw,ch-S*.03);
   const lab=textObject(String(i+1).padStart(2,'0')+'A  ▸',x,y+ch-S*.022,cw,S*.017,P.accent,700,SANS,'left','编号');lab.lineHeight=1.1;B.objs.push(lab)}}},
{id:'compare',name:'前后对照',cat:'multi',photos:2,pal:'paper',tip:'两张照片上下（横版为左右）对照，中间一块标题。适合前后、新旧、昼夜。',
 defaults:{'caption-1':'之前','caption-2':'之后',title:'同一扇窗'},
 build(B){const{W,H,S,m,P}=B;const lab=(slot,x,y)=>{const o=B.text(slot,x+S*.022,y+S*.014,S*.3,S*.022,{color:'#ffffff',weight:700});const w=Math.max(S*.06,textInkWidth(o))+S*.044;B.rect(x,y,w,S*.022*1.25+S*.028,'#000000',{op:.55,over:true,role:'标签底'})};
  if(B.land){B.photo(1,0,0,W/2,H);B.photo(2,W/2,0,W/2,H);lab('caption-1',m*.6,m*.6);lab('caption-2',W/2+m*.6,m*.6)}
  else{B.photo(1,0,0,W,H/2);B.photo(2,0,H/2,W,H/2);lab('caption-1',m*.6,m*.6);lab('caption-2',m*.6,H/2+m*.6)}
  const bw=B.land?W*.34:W*.62,t0=B.text('title',0,0,bw-S*.08,S*.075,{font:SERIF,align:'center',lh:1.15,maxH:H*.14});const th=B.h(t0),sub=B.text('subtitle',0,0,bw-S*.08,S*.026,{align:'center',color:P.muted,maxH:H*.06});const sh=B.h(sub);
  const bh=th+sh+S*.1,bx=(W-bw)/2,by=(H-bh)/2;B.rect(bx,by,bw,bh,P.bg,{over:true,role:'标题底'});t0.x=bx+S*.04;t0.y=by+S*.04;sub.x=bx+S*.04;sub.y=t0.y+th+S*.02}},
{id:'mosaic',name:'拼贴网格',cat:'multi',photos:4,pal:'brick',tip:'四张照片和一块色块组成不对称网格，标题放在色块里。',
 build(B){const{W,H,S,m,P}=B;const g=S*.018,x0=m*.6,y0=m*.6,iw=W-2*x0,ih=H-2*y0;const cell=(c)=>[x0+c[0]*iw+(c[0]?g/2:0),y0+c[1]*ih+(c[1]?g/2:0),c[2]*iw-(c[0]?g/2:0)-(c[0]+c[2]<.999?g/2:0),c[3]*ih-(c[1]?g/2:0)-(c[1]+c[3]<.999?g/2:0)];
  const L=B.land?[[0,0,.42,1],[.42,0,.32,.5],[.74,0,.26,.5],[.74,.5,.26,.5],[.42,.5,.32,.5]]:[[0,0,.62,.56],[.62,0,.38,.28],[0,.56,.38,.44],[.38,.56,.62,.44],[.62,.28,.38,.28]];
  for(let i=0;i<4;i++){const c=cell(L[i]);B.photo(i+1,...c)}const tc=cell(L[4]);B.rect(...tc,P.ink,{role:'色块'});
  const pad=S*.03;const t=B.text('title',tc[0]+pad,tc[1]+pad,tc[2]-2*pad,S*.07,{color:P.bg,weight:900,lh:1.1,maxH:tc[3]*.62});B.text('meta',tc[0]+pad,0,tc[2]-2*pad,S*.019,{color:P.bg,op:.8,bottom:tc[1]+tc[3]-pad})}},
/* ===== 拼贴 ===== */
{id:'polaroid',name:'拍立得',cat:'collage',photos:3,pal:'paper',tip:'三张拍立得随手摆在桌面上，手写标题。适合朋友、旅行、生活碎片。',
 defaults:{title:'夏天的口袋',meta:'2026 · 十二月 · 晴'},
 build(B){const{W,H,S,m,P}=B;B.rect(0,0,W,H,P.soft,{role:'底色'});
  if(B.land){const s=H*.5;B.photo(1,W*.07,H*.12,s,s,{frame:'polaroid',rot:-6});B.photo(2,W*.33,H*.2,s*.92,s*.92,{frame:'polaroid',rot:4});B.photo(3,W*.57,H*.1,s*.88,s*.88,{frame:'polaroid',rot:-3});
   B.text('title',m,0,W*.6,S*.12,{font:HAND,lh:1.1,maxH:H*.2,bottom:H-m});B.text('meta',W*.6,0,W*.4-m,S*.035,{font:HAND,align:'right',bottom:H-m});return}
  const s=Math.min(W*.5,H*.34);B.photo(1,W*.07,H*.06,s,s,{frame:'polaroid',rot:-6});B.photo(2,W*.45,H*.17,s*.9,s*.9,{frame:'polaroid',rot:5});B.photo(3,W*.13,H*.38,s*.86,s*.86,{frame:'polaroid',rot:-2});
  const meta=B.text('meta',m,0,W-2*m,S*.04,{font:HAND,color:P.muted,bottom:H-m});B.text('title',m,0,W-2*m,S*.14,{font:HAND,lh:1.1,maxH:H*.17,bottom:meta.y-S*.01})}},
{id:'film',name:'胶片条',cat:'collage',photos:3,pal:'night',tip:'三格胶片叠在深色底上，带齿孔和片号。适合胶片感、复古、夜景。',
 build(B){const{W,H,S,m,P}=B;
  if(B.land){const fw=(W-2*m-S*.06)/3,fh=fw*1.35,y=(H-fh)/2+S*.05;for(let i=0;i<3;i++)B.photo(i+1,m+i*(fw+S*.03),y,fw,fh,{frame:'film'});
   B.text('title',m,m*.7,W*.6,S*.07,{weight:700,lh:1.1,maxH:y-m*1.2});B.text('meta',W*.5,m*.7,W*.5-m,S*.021,{align:'right',color:P.accent,weight:700});return}
  const t=B.text('title',m,m,W-2*m,S*.09,{weight:700,lh:1.08,maxH:H*.15});const sub=B.text('subtitle',m,B.after(t,S*.015),W-2*m,S*.028,{color:P.muted,maxH:H*.06});
  const fy=B.foot(m,W-2*m),top=B.after(sub,S*.07),gap=S*.03,fh=(fy-S*.05-top-2*gap)/3,fw=Math.min(W-2*m-S*.06,fh*1.6),x=(W-fw)/2;
  for(let i=0;i<3;i++)B.photo(i+1,x,top+i*(fh+gap)+fh*.06,fw,fh*.88,{frame:'film'})}},
{id:'scrapbook',name:'剪贴本',cat:'collage',photos:2,pal:'rose',tip:'卷角照片配胶带，手写字和小星星。适合日记、纪念日、手账感。',
 defaults:{title:'今天也是\n好天气',meta:'— 写在 12 月 20 日'},
 build(B){const{W,H,S,m,P}=B;
  if(B.land){B.photo(1,W*.08,H*.07,W*.3,H*.5,{frame:'curl',rot:-4});B.photo(2,W*.46,H*.12,W*.27,H*.46,{frame:'curl',rot:3});B.circle(W*.86,H*.18,S*.05,P.accent,{shape:'star',role:'星星'});
   B.text('title',m,0,W*.55,S*.1,{font:HAND2,lh:1.15,maxH:H*.22,bottom:H-m});B.text('meta',W*.55,0,W*.45-m,S*.032,{font:HAND2,align:'right',color:P.muted,bottom:H-m});return}
  const pw=Math.min(W*.56,H*.4);B.photo(1,W*.08,H*.06,pw,pw*1.12,{frame:'curl',rot:-4});B.photo(2,W*.44,H*.3,pw*.85,pw*.85*1.15,{frame:'curl',rot:4});
  B.circle(W*.8,H*.07,S*.07,P.accent,{shape:'star',role:'星星'});B.circle(W*.86,H*.66,S*.045,P.accent,{shape:'heart',role:'爱心'});
  const meta=B.text('meta',m,0,W-2*m,S*.034,{font:HAND2,color:P.muted,bottom:H-m});B.text('title',m,0,W*.7,S*.1,{font:HAND2,lh:1.15,maxH:H*.18,bottom:meta.y-S*.02})}},
/* ===== 活动 ===== */
{id:'event',name:'活动海报',cat:'event',photos:1,pal:'navy',tip:'大号日期 + 标题 + 时间地点信息，照片做成单色背景条。适合演出、讲座、聚会。',
 defaults:{title:'夏夜音乐会',number:'12.20',body:'时间　周六 19:30\n地点　城市公园 · 草坪舞台\n入场　免费，欢迎带上野餐垫',signature:'ZENMIND LIVE'},
 build(B){const{W,H,S,m,P}=B;let x0,cw,top;
  if(B.land){B.photo(1,W*.55,0,W*.45,H,{filter:'bw',tint:P.accent});x0=m;cw=W*.55-2*m;top=m}else{const ph=H*(B.sq?.3:.4);B.photo(1,0,0,W,ph,{filter:'bw',tint:P.accent});x0=m;cw=W-2*m;top=ph+m*.6}
  const n=B.text('number',x0,top,cw,S*.2,{weight:900,color:P.accent,lh:1,fillW:true,maxSize:S*.26});
  const t=B.text('title',x0,B.after(n,S*.025),cw,S*.095,{weight:900,lh:1.08,maxH:H*.18});
  const fy=H-m-S*.04;B.text('signature',x0,0,cw,S*.022,{weight:700,bottom:H-m});B.line(x0,fy-S*.01,cw,P.ink,{op:.35});
  const by=B.after(t,S*.045);B.text('body',x0,by,cw,S*.03,{lh:1.75,maxH:fy-S*.04-by})}},
{id:'daily',name:'日签',cat:'event',photos:1,pal:'paper',tip:'照片 + 超大日期数字 + 一句话。适合每日打卡、日历、纪念日。',
 defaults:{number:'20',meta:'2026 · 十二月\n星期日',title:'把时间留给\n值得的人和事。'},
 build(B){const{W,H,S,m,P}=B;let x0,y0,cw;
  if(B.land){B.photo(1,0,0,W*.5,H);x0=W*.5+m;y0=m;cw=W*.5-2*m}else{const ph=H*(B.tall?.5:.56);B.photo(1,0,0,W,ph);x0=m;y0=ph+m*.55;cw=W-2*m}
  const n=B.text('number',x0,y0-S*.02,S*.42,S*.3,{weight:900,lh:1,color:P.accent});const nw=Math.min(cw*.48,textInkWidth(n)+S*.05);
  const meta=B.text('meta',x0+nw,y0+S*.02,cw-nw,S*.03,{weight:700,lh:1.5,maxH:S*.12});
  B.text('title',x0+nw,B.after(meta,S*.035),cw-nw,S*.048,{font:SERIF,lh:1.4,maxH:H-m-S*.08-B.after(meta,S*.035)});
  B.text('signature',x0,0,cw,S*.021,{weight:700,color:P.muted,bottom:H-m})}},
{id:'swiss',name:'瑞士网格',cat:'event',photos:1,pal:'paper',tip:'六栏网格对齐，红色模块、照片、巨大标题各占一格。适合设计感强的展览与讲座。',
 defaults:{title:'看见\n形状',body:'讲座 · 影像与网格\n周四 19:00 — 21:00\n城市图书馆三层'},
 build(B){const{W,H,S,m,P}=B;const cols=6,g=S*.02,cw=(W-2*m-(cols-1)*g)/cols,cx=i=>m+i*(cw+g),span=n=>n*cw+(n-1)*g;
  for(let i=1;i<cols;i++)B.rect(cx(i)-g/2,0,Math.max(1,S*.001),H,P.ink,{op:.12,role:'网格线'});
  const ph=B.land?H*.45:B.sq?H*.4:span(4)*.95;B.rect(cx(0),m,span(2),ph,P.accent,{role:'色块'});B.photo(1,cx(2),m,span(4),ph);
  B.text('kicker',cx(0)+S*.02,m+S*.02,span(2)-S*.04,S*.019,{color:'#ffffff',weight:700,lh:1.4});
  B.text('body',cx(0),m+ph+S*.035,span(B.land?2:3),S*.024,{lh:1.6,maxH:H*.14});B.text('meta',cx(4),m+ph+S*.035,span(2),S*.021,{align:'right',color:P.muted});
  const sig=B.text('signature',cx(0),0,span(6),S*.021,{weight:700,bottom:H-m});
  const bodyEnd=m+ph+S*.035+S*.024*1.6*3+S*.04;B.text('title',cx(0),0,span(6),S*.22,{weight:900,lh:1,fillW:true,maxSize:S*.3,maxH:Math.max(S*.12,sig.y-S*.03-bodyEnd),bottom:sig.y-S*.03})}}
];
const TEMPLATES={};TEMPLATE_LIST.forEach(t=>TEMPLATES[t.id]=t);

/* 生成一张画布 */
function buildTemplateScene(tplId,ratio,palId,carry){
  const tpl=TEMPLATES[tplId]||TEMPLATE_LIST[0],[W,H]=SIZES[ratio]||SIZES['4:5'],P=PALETTES[palId]||PALETTES[tpl.pal];
  const B=makeBuilder(W,H,P,tpl,carry||{});tpl.build(B);
  const s={ratio,w:W,h:H,bg:P.bg,objects:B.objs,layout:tpl.id,palette:palId&&PALETTES[palId]?palId:tpl.pal};
  if(carry&&carry.custom)s.objects.push(...carry.custom);
  s.stash=Object.assign({},carry&&carry.texts||{});
  return s;
}
/* 从现有画布收集要带到新模板的内容：改过的文字、照片顺序、照片调色、自由添加的对象 */
function collectCarry(s,photos){
  const texts=Object.assign({},s.stash||{}),props={},order=[],style={};
  for(const o of s.objects){
    if(o.custom)continue;
    if(o.type==='text'&&o.slot){const edited=o.def===undefined||o.text!==o.def;let t=o.text;if(o.vertical)t=t.replace(/\n/g,'');if(edited)texts[o.slot]=t;else delete texts[o.slot];if(o.styled){const ts={font:o.font,color:o.color,weight:o.weight,align:o.align,lineHeight:o.lineHeight};['ls','stroke','strokeW','shadow','shadowColor'].forEach(k=>{if(o[k]!==undefined)ts[k]=o[k]});style[o.slot]=ts}}
    if(o.type==='image'&&o.slot){const n=+o.slot.split('-')[1]||99;order.push([n,o.photoId]);props[o.slot]={filter:o.filter,filterAmount:o.filterAmount,tint:o.tint,blend:o.blend,print:o.print}}
  }
  order.sort((a,b)=>a[0]-b[0]);const ids=order.map(x=>x[1]).filter(Boolean);
  for(const p of photos)if(!ids.includes(p.id))ids.push(p.id);
  return{texts,photos:ids,photoProps:props,textStyle:style,custom:s.objects.filter(o=>o.custom)};
}
