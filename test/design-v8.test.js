'use strict';
// V8 design rules (DESIGN.md): one token set, 3 fonts, single accent, 8px grid, 3 border styles.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const D = require('../design-tokens.js');
const SP = require('../style-poster.js');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

test('tokens match the approved rules', ()=>{
  const T = D.TOKENS;
  assert.equal(T.fonts.title, 'V3 NotoSerifSC');
  assert.equal(T.fonts.body, 'V3 NotoSansSC');
  assert.equal(T.fonts.latin, 'V8 Inter');
  assert.deepEqual([T.type.title.min, T.type.title.max, T.type.title.lh], [0.06, 0.08, 1.25]);
  assert.deepEqual([T.type.body.min, T.type.body.max, T.type.body.lh], [0.032, 0.036, 1.7]);
  assert.equal(T.type.foot.size, 0.022);
  assert.deepEqual([T.color.light.bg, T.color.light.text, T.color.light.muted, T.color.light.border], ['#F7F5F0','#1F1F1F','#6B6B6B','#E3E0D8']);
  assert.deepEqual([T.color.dark.bg, T.color.dark.text], ['#141414','#EDEBE6']);
  assert.equal(T.color.accent, '#C8452E');
  assert.equal(T.color.accentMaxShare, 0.10);
  assert.equal(T.space.grid, 8);
  assert.equal(T.space.margin, 0.08);
  assert.equal(T.space.textMaxWidth, 0.70);
  assert.deepEqual(T.frames.map(f=>f[0]), ['none','paper','line']);
  assert.deepEqual([T.frame.paperSide, T.frame.paperBottom, T.frame.lineInset], [0.04, 0.12, 0.02]);
  assert.equal(T.exportScale, 2);
});

test('fonts are self-hosted with OFL licences, no Google Fonts', ()=>{
  D.TOKENS.fontFiles.forEach(f=>assert.ok(fs.existsSync(path.join(root, f.file)), f.file));
  ['OFL-Inter.txt','OFL-NotoSansSC.txt','OFL-NotoSerifSC.txt'].forEach(f=>{
    const t = fs.readFileSync(path.join(root,'fonts',f),'utf8');
    assert.match(t, /SIL Open Font License/);
  });
  const b64 = fs.readFileSync(path.join(root,'fonts/Inter-Regular.woff2.txt'),'utf8');
  assert.equal(Buffer.from(b64,'base64').toString('ascii',0,4), 'wOF2');
  assert.equal(/fonts\.googleapis|fonts\.gstatic/.test(html), false);
  assert.match(html, /design-tokens\.js/);
  assert.match(html, /DesignTokens\.ready\(\)/);
  assert.match(html, /document\.fonts\.ready/);
});

test('legacy frames map to the three border styles', ()=>{
  assert.equal(D.frameKey('polaroid'), 'paper');
  assert.equal(D.frameKey('white'), 'paper');
  assert.equal(D.frameKey('shadow'), 'paper');
  assert.equal(D.frameKey('film'), 'line');
  assert.equal(D.frameKey('nope'), 'none');
  const p = D.framePad('paper', 1000, 800, 'rect');
  assert.deepEqual([p.l,p.r,p.t,p.b].map(Math.round), [32,32,32,96]);
  const c = D.framePad('paper', 800, 800, 'circle');
  assert.equal(Math.round(c.b), 32);
  const l = D.framePad('line', 1000, 1000, 'rect');
  assert.equal(Math.round(l.l), 20);
});

test('applyScene: token colours, fonts, sizes, grid, accent cap, no overlays', ()=>{
  let n=0; const uid=()=>'o'+(n++);
  const W=1600,H=2000;
  const scene={w:W,h:H,bg:'#111115',objects:[
    {id:uid(),type:'image',role:'主图',photoId:null,x:0,y:0,w:W,h:H*0.66,frame:'polaroid'},
    {id:uid(),type:'shape',role:'色带',shape:'rect',x:0,y:H*.6,w:W,h:H*.4,color:'rgba(0,0,0,.5)',overlay:true},
    {id:uid(),type:'shape',role:'色块',shape:'rect',x:W*.9,y:H*.9,w:W*.5,h:H*.5,color:'#e6c794',accent:true},
    {id:uid(),type:'text',role:'标题',text:'写下标题',x:85,y:H*.70,w:W*.9,size:200,color:'#ffffff',weight:900,font:'Pen LongCang',align:'left'},
    {id:uid(),type:'text',role:'署名',text:'署名 2026',x:85,y:H*.92,w:W*.3,size:20,color:'#ffffff',weight:400,font:'V3 LXGWWenKai',align:'left'}
  ]};
  D.applyScene(scene,{});
  assert.equal(scene.bg,'#141414');
  assert.equal(scene.objects.some(o=>o.overlay),false);
  const title=scene.objects.find(o=>o.role==='标题'), foot=scene.objects.find(o=>o.role==='署名');
  assert.equal(title.font,'V3 NotoSerifSC'); assert.equal(title.weight,900); assert.equal(title.size,Math.round(W*0.08)); assert.equal(title.lh,1.25);
  assert.ok(title.w<=W*0.70+1);
  assert.equal(title.color,'#EDEBE6');
  assert.equal(foot.font,'V3 NotoSansSC'); assert.equal(foot.size,Math.round(W*0.022)); assert.equal(foot.color,'#9C9A95');
  const img=scene.objects.find(o=>o.type==='image'); assert.equal(img.frame,'paper');
  scene.objects.forEach(o=>{assert.equal(Math.round(o.x)%8,0,o.role+' x');assert.equal(Math.round(o.y)%8,0,o.role+' y');});
  const a=D.audit(scene,{});
  assert.ok(a.accentShare<=0.10, 'accent '+a.accentShare);
  assert.ok(a.fontCount<=3);
  assert.equal(D.fontStack('V3 NotoSansSC'),'"V8 Inter", "V3 NotoSansSC"');
});

test('every style layout passes the self-check', ()=>{
  SP.LAYOUTS.forEach(([id])=>{
    let n=0;
    const s=D.applyScene(SP.build(id,{uid:()=>'s'+(n++),photoAt:i=>'p'+i,seed:()=>1}),{style:true,free:true});
    const r=D.audit(s,{});
    assert.ok(r.fontCount<=3, id+' fonts '+r.fonts);
    assert.ok(['#F7F5F0','#141414'].includes(s.bg), id+' bg '+s.bg);
    s.objects.filter(o=>o.type==='text').forEach(t=>assert.ok(['#1F1F1F','#EDEBE6'].includes(t.color), id+' '+t.role+' '+t.color));
  });
});

test('DESIGN.md exists with the self-check list', ()=>{
  const md = fs.readFileSync(path.join(root,'DESIGN.md'),'utf8');
  ['Noto Serif SC','Noto Sans SC','Inter','#C8452E','#F7F5F0','#141414','8px','0.08W','白边相纸','细线框','满版无框','自查','2 倍'].forEach(k=>assert.ok(md.includes(k), k));
});
