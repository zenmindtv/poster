'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const SP = require('../style-poster.js');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function grabConst(name){
  const re = new RegExp('const '+name+'=(\\[[\\s\\S]*?\\]);');
  const m = html.match(re);
  assert.ok(m, 'missing '+name);
  return Function('return '+m[1])();
}

test('V8 copy and style mode is first', ()=>{
  assert.match(html, /<title>海报设计 · Poster V8<\/title>/);
  assert.match(html, /试用版 V8/);
  assert.match(html, /version:7/);
  assert.match(html, /style-poster\.js/);
  const modes = grabConst('modes');
  assert.equal(modes[0][0], 'style');
  assert.equal(modes[0][1], '风格海报');
  assert.deepEqual(modes.slice(1), [
    ['hero','满版海报'],
    ['cover','杂志封面'],
    ['split','左右分栏'],
    ['stack','上下分屏'],
    ['type','极简大字'],
    ['film','胶片记忆'],
    ['collage','手工拼贴'],
    ['swiss','瑞士网格']
  ]);
});

test('existing V6 layout lists are unchanged', ()=>{
  assert.deepEqual(grabConst('HERO_LAYOUTS'), [['bottom','底栏标题'],['topbar','顶栏标题'],['leftrail','侧栏竖文'],['center','居中叠字'],['corners','四角错落']]);
  assert.deepEqual(grabConst('COVER_LAYOUTS'), [['classic','经典封面'],['hsplit','横条分割'],['vsplit','竖栏分割'],['geo','方圆三角'],['ornament','星心点缀']]);
  assert.deepEqual(grabConst('SPLIT_LAYOUTS'), [['classic','经典分栏'],['circle','圆形裁剪'],['triangle','三角裁剪'],['diag','斜切分栏'],['diamond','菱形裁剪']]);
  assert.deepEqual(grabConst('STACK_LAYOUTS'), [['classic','上图下文'],['circle','圆形主图'],['triangle','三角主图'],['diag','斜切分屏'],['offset','错位分屏']]);
  assert.deepEqual(grabConst('TYPE_LAYOUTS'), [['rightpic','右上小图'],['leftpic','左侧小图'],['bottompic','底部横图'],['centertype','居中巨字'],['offset','错位落款']]);
  assert.deepEqual(grabConst('FILM_LAYOUTS'), [['strip','横条胶片'],['portrait','竖条胶片'],['tworow','双排胶片'],['contact','样片册'],['hero','主格加条']]);
  assert.deepEqual(grabConst('COLLAGE_LAYOUTS'), [['scatter','散落叠压'],['cluster','主图环绕'],['gridtilt','错落网格'],['cascade','斜向叠放'],['wall','相框墙']]);
  assert.deepEqual(grabConst('SWISS_LAYOUTS'), [['navybar','左侧色条'],['toprule','顶线网格'],['asymmetric','非对称格'],['blocks','色块网格'],['tight','紧凑网格']]);
});

test('five style layouts can be built without photos', ()=>{
  assert.equal(SP.LAYOUTS.length, 5);
  assert.deepEqual(SP.LAYOUTS.map(l=>l[0]), ['cd','stadium','easel','crt','book']);
  const ids = {n:0};
  const uid = ()=>'id'+(ids.n++);
  SP.LAYOUTS.forEach(([id, name])=>{
    const scene = SP.build(id, {uid, photoAt:()=>null, seed:()=>1});
    assert.equal(scene.layout, id, name);
    assert.ok(scene.objects.length>0);
    assert.equal(scene.w, SP.SIZES[scene.ratio][0]);
    assert.equal(scene.h, SP.SIZES[scene.ratio][1]);
    assert.match(scene.bg, /^#[0-9A-Fa-f]{6}$/);
    scene.objects.forEach(o=>{
      assert.ok(['image','text','shape'].includes(o.type));
      if(o.type==='image' && o.photoId==null) assert.equal(o.photoId, null);
    });
  });
});

test('portrait layouts and centered CD photo with side shots', ()=>{
  const opt = {uid:()=>Math.random().toString(36).slice(2), photoAt:i=>i===0?'p0':null, seed:()=>3};
  const cd = SP.build('cd', opt);
  assert.ok(cd.h>cd.w);
  const photos = cd.objects.filter(o=>o.type==='image');
  assert.ok(photos.length>=3, 'main photo plus extra side photos');
  const main = photos.find(o=>o.role==='主图');
  assert.ok(main);
  assert.ok(Math.abs((main.x+main.w/2)-cd.w/2)<cd.w*0.04, 'main photo centered');
  assert.equal(photos.filter(o=>o.role==='侧图').length, 2);
  assert.equal(main.photoId, 'p0');
  assert.equal(photos.find(o=>o.role==='侧图').photoId, null);
  assert.ok(cd.objects.some(o=>o.type==='text'&&o.role==='主标题'&&/OMNIPOTENT/.test(o.text)));
  assert.ok(cd.objects.some(o=>o.type==='text'&&o.role==='标记'&&o.text==='PLAY'&&o.plate));
  ['easel','book','crt'].forEach(id=>{
    const s = SP.build(id, opt);
    assert.ok(s.h>s.w, id+' is portrait');
  });
  const stadium = SP.build('stadium', opt);
  assert.ok(stadium.w>stadium.h);
});

test('stadium banner text can be edited, resized, and rotated', ()=>{
  const scene = SP.build('stadium', {uid:()=>'t', photoAt:()=>null, seed:()=>1});
  const banners = scene.objects.filter(o=>o.type==='text'&&o.role==='看台横幅');
  assert.ok(banners.length>=2);
  assert.ok(banners.some(t=>t.rot< -3));
  assert.ok(banners.some(t=>t.rot> 3));
  const label = scene.objects.find(o=>o.role==='小标签');
  assert.ok(label);
  const screen = scene.objects.find(o=>o.role==='大屏');
  assert.equal(screen.pin, true);
  assert.ok(screen.mask && screen.mask.w>0 && screen.mask.h>0);
  const b = banners[0];
  b.text = '改过的横幅';
  b.size = Math.min(600, b.size*1.4);
  b.rot = 22;
  b.x += 12;
  assert.equal(b.text, '改过的横幅');
  assert.equal(b.rot, 22);
  assert.ok(b.size>=8 && b.size<=600);
  const c = SP.rotatePoint(0,0,10,0,90);
  assert.ok(Math.abs(c.x)<1e-6);
  assert.ok(Math.abs(c.y-10)<1e-6);
  const back = SP.unrotatePoint(0,0,c.x,c.y,90);
  assert.ok(Math.abs(back.x-10)<1e-6);
  assert.ok(Math.abs(back.y)<1e-6);
});

test('book cover keeps editable type roles and no third-party marks', ()=>{
  const scene = SP.build('book', {uid:()=>'b', photoAt:()=>null, seed:()=>1});
  const roles = scene.objects.filter(o=>o.type==='text').map(o=>o.role);
  ['题记','标题','作者','侧文','署名'].forEach(r=>assert.ok(roles.includes(r), r));
  const title = scene.objects.find(o=>o.role==='标题');
  assert.equal(title.writing, 'vertical');
  const blob = JSON.stringify(scene);
  assert.equal(/稿定|Nintendo|KODAK|任天堂/i.test(blob), false);
  const cover = scene.objects.find(o=>o.role==='封面');
  // V8: the cover photo keeps about 60% of the page; title and author sit in the solid column, not on the photo
  const share = cover.w*cover.h/(scene.w*scene.h);
  assert.ok(share>=0.58 && share<=0.66, 'book photo share '+share);
  assert.equal(cover.photoId, null);
  scene.objects.filter(o=>o.type==='text').forEach(t=>{
    const tw = t.writing==='vertical' ? t.size*1.25 : t.w;
    const th = t.writing==='vertical' ? Array.from(t.text).length*t.size*1.18 : t.size*1.7;
    const ox = Math.max(0, Math.min(t.x+tw, cover.x+cover.w)-Math.max(t.x, cover.x));
    const oy = Math.max(0, Math.min(t.y+th, cover.y+cover.h)-Math.max(t.y, cover.y));
    assert.equal(ox*oy, 0, t.role+' overlaps the cover photo');
  });
});

test('V8 easel and Y2K photos are about 60%, sharp, and unfiltered', ()=>{
  const opt = {uid:()=>'v', photoAt:()=>'p0', seed:()=>1};
  const easel = SP.build('easel', opt);
  const crt = SP.build('crt', opt);
  const paint = easel.objects.find(o=>o.type==='image'&&o.role==='画布');
  const screen = crt.objects.find(o=>o.type==='image'&&o.role==='屏幕');
  const share = (o,s)=>(o.w*o.h)/(s.w*s.h);
  const easelShare = share(paint, easel);
  const crtShare = share(screen, crt);
  // V7 shipped about 17% for the easel and 7% for the CRT screen.
  assert.ok(easelShare>=0.58, 'easel photo share '+easelShare);
  assert.ok(crtShare>=0.58, 'crt photo share '+crtShare);
  assert.ok(easelShare>0.172*2.5);
  assert.ok(crtShare>0.072*5);
  [paint, screen].forEach(o=>{
    assert.equal(o.filter, 'none');
    assert.equal(o.styleFx, undefined);
    assert.equal(o.pin, true);
    assert.equal(o.rot||0, 0);
    assert.ok(o.mask && Math.abs(o.mask.w-o.w)<1 && Math.abs(o.mask.h-o.h)<1);
    assert.ok(o.mask.x===o.x && o.mask.y===o.y);
  });
  assert.equal(easel.fxOil, false);
  assert.equal(easel.fxOilAmt, 0);
  assert.equal(crt.fxCrt, false);
  assert.equal(crt.fxCrtAmt, 0);
  assert.equal(crt.fxScan, false);
  assert.equal(SP.resolveFx('oil', true, 100).apply, false);
  assert.equal(SP.resolveFx('crt', true, 100).apply, false);
  const dummy = {width:64, height:48, sharp:true};
  assert.equal(SP.applyFxCanvas(dummy, 'oil', 100, {scan:true}), dummy);
  assert.equal(SP.applyFxCanvas(dummy, 'crt', 80, {scan:true}), dummy);
  assert.equal(SP.applyFxCanvas(null, 'oil', 40, {}), null);
  function box(o){return {x:o.x,y:o.y,w:o.w,h:o.size*1.25};}
  function overlap(a,b){
    const x=Math.max(a.x,b.x), y=Math.max(a.y,b.y);
    const r=Math.min(a.x+a.w,b.x+b.w), bo=Math.min(a.y+a.h,b.y+b.h);
    return Math.max(0,r-x)*Math.max(0,bo-y);
  }
  easel.objects.filter(o=>o.type==='text').forEach(t=>{
    assert.ok(overlap(box(t), paint)/(paint.w*paint.h)<0.02, t.role);
    assert.equal(t.text, '未命名习作');
  });
  crt.objects.filter(o=>o.type==='text').forEach(t=>{
    assert.ok(overlap(box(t), screen)/(screen.w*screen.h)<0.02, t.role+' '+t.text);
  });
  assert.ok(crt.objects.some(o=>o.role==='标题'&&o.text.includes('2001')));
  assert.ok(crt.objects.some(o=>o.role==='标签'&&o.text==='播放'));
  const src = fs.readFileSync(path.join(root, 'style-poster.js'), 'utf8');
  assert.equal(/function quantizeOil|function pixelate|function oilCanvas|function crtCanvas|imageSmoothingEnabled/.test(src), false);
  assert.equal(/id="fxOil"|id="fxCrt"|id="fxScan"|油画笔触|屏幕像素化|扫描线/.test(html), false);
});

test('export path is still PNG and placeholders are drawn in the page', ()=>{
  assert.match(html, /cv\.toBlob\(b=>res\(b\),'image\/png'\)/);
  assert.match(html, /status\('导出失败，请重试。'\)/);
  assert.match(html, /'image\/png'/);
  assert.match(html, /fillText\('照片'/);
  assert.equal(html.includes('id="fxOil"'), false);
  assert.equal(html.includes('油画笔触'), false);
  assert.equal(html.includes('屏幕像素化'), false);
  assert.match(html, /textRot/);
  assert.match(html, /imageRot/);
});
