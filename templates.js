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
  rose:{name:'胭脂',bg:'#f3ddd6',ink:'#3b1d1c',accent:'#b23446',muted:'#8f6964',soft:'#e9cdc4'}
};
const ROLE={title:'标题',subtitle:'副标题',body:'正文',meta:'信息',kicker:'眉题',signature:'署名',number:'数字',masthead:'刊名',caption:'图注',mark:'引号'};
const DEFAULTS={title:'山海之间',subtitle:'一次关于远方的影像记录',body:'我们走了很远的路，只为在某个清晨，看见光落在山的另一面。',meta:'2026.12.20 — 2027.01.10',kicker:'ZENMIND · FIELD NOTES',signature:'ZENMIND',number:'01',masthead:'ZENMIND'};
const TEMPLATE_CATS=[['all','全部'],['photo','摄影'],['mag','杂志'],['type','文字'],['multi','多图'],['collage','拼贴'],['event','活动']];

/* ---------- 构建器 ---------- */
function makeBuilder(W,H,P,tpl,carry){
  const S=Math.min(W,H),m=Math.round(S*.075),objs=[],texts=carry.texts||{},pids=carry.photos||[];
  const B={W,H,S,m,P,objs,land:W/H>1.2,tall:H/W>1.55,sq:Math.abs(W/H-1)<.12,
    rect(x,y,w,h,color,o){o=o||{};const s={id:uid(),type:'shape',role:o.role||'装饰',shape:o.shape||'rect',x,y,w,h,color:color||P.ink,opacity:o.op==null?1:o.op};if(o.grad){s.grad=o.grad;s.gradDir=o.dir||'v'}if(o.over)s.overlay=true;objs.push(s);return s},
    circle(x,y,d,color,o){return B.rect(x,y,d,d,color,Object.assign({shape:'circle'},o))},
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

/* ---------- 模板 ---------- */
const TEMPLATE_LIST=[
/* ===== 摄影 ===== */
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
    if(o.type==='text'&&o.slot){const edited=o.def===undefined||o.text!==o.def;let t=o.text;if(o.vertical)t=t.replace(/\n/g,'');if(edited)texts[o.slot]=t;else delete texts[o.slot];if(o.styled)style[o.slot]={font:o.font,color:o.color,weight:o.weight,align:o.align,lineHeight:o.lineHeight}}
    if(o.type==='image'&&o.slot){const n=+o.slot.split('-')[1]||99;order.push([n,o.photoId]);props[o.slot]={filter:o.filter,filterAmount:o.filterAmount,tint:o.tint,blend:o.blend,print:o.print}}
  }
  order.sort((a,b)=>a[0]-b[0]);const ids=order.map(x=>x[1]).filter(Boolean);
  for(const p of photos)if(!ids.includes(p.id))ids.push(p.id);
  return{texts,photos:ids,photoProps:props,textStyle:style,custom:s.objects.filter(o=>o.custom)};
}
