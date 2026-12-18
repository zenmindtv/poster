/* zenmind 工具共用色卡（poster / letter / xhs 同一份文件）：彩色铅笔 48 色 + 吸管 + 最近用过 + 自选
   页面上所有 <input type="color"> 点开时，先弹出这个色卡；选好后把颜色写回那个输入框，并触发 input / change，
   原来的逻辑照常工作。「更多颜色」打开系统自带的调色盘。普通 <script src>，任何位置载入都行。 */
(function(){
'use strict';
const PENCILS=[
  ['白','#ffffff'],['象牙','#f6f0e1'],['奶油','#f9e79f'],['柠檬黄','#f7e04b'],['中黄','#f4c430'],['橘黄','#f5a623'],['橙','#f07f2d'],['杏','#f6b58e'],
  ['肉色','#f2c9a8'],['粉红','#f7c6cf'],['桃红','#f28bb0'],['玫红','#d9457e'],['朱红','#e5482e'],['大红','#d7262b'],['胭脂','#b3243a'],['酒红','#7a1f2b'],
  ['品红','#c2369b'],['薰衣草','#b9a3d9'],['紫罗兰','#8a4fb8'],['葡萄紫','#5b2c6f'],['冰蓝','#cde7f4'],['天蓝','#6ec1ea'],['湖蓝','#2e8bc0'],['钴蓝','#3c6fd1'],
  ['群青','#2f4ba0'],['普蓝','#1f3a68'],['靛青','#2b3a55'],['孔雀蓝','#0f7c8c'],['天青','#a8d8d8'],['薄荷','#9bd8c0'],['青绿','#2bb3a3'],['翠绿','#2e9e5b'],
  ['嫩绿','#c8e27a'],['草绿','#7cbf4a'],['橄榄','#8a8f3a'],['墨绿','#24533e'],['沙色','#d9c29c'],['卡其','#b8a37a'],['金','#c9a64a'],['土黄','#d6a33a'],
  ['赭石','#b0663a'],['熟褐','#6e4a2e'],['焦茶','#4a3326'],['银','#bfc3c7'],['浅灰','#cfcbc4'],['冷灰','#9a9a98'],['深灰','#5a5752'],['黑','#1a1a18']];
const KEY='zm-recent-colors',HEXRE=/^#[0-9a-f]{6}$/i;
const EN=/^en/i.test(document.documentElement.lang||''),T=(zh,en)=>EN?en:zh;
let recent=[];try{recent=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem('poster-recent-colors')||'[]').filter(c=>HEXRE.test(c)).slice(0,10)}catch(e){}
function remember(c){c=c.toLowerCase();recent=[c,...recent.filter(x=>x!==c)].slice(0,10);try{localStorage.setItem(KEY,JSON.stringify(recent))}catch(e){}}
const css=`.cpk{position:fixed;z-index:2147482000;width:300px;background:#fff;border:1px solid #e7e3dc;border-radius:14px;box-shadow:0 18px 48px -10px rgba(30,20,10,.38);padding:12px;font:12.5px/1.4 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#1d1c1a}
.cpk h4{margin:0 0 8px;font-size:12.5px;font-weight:600;display:flex;justify-content:space-between;align-items:center}.cpk h4 span{color:#a7a196;font-weight:400}
.cpk .g{display:grid;grid-template-columns:repeat(8,1fr);gap:5px}.cpk .g button,.cpk .r button{aspect-ratio:1;border:0;border-radius:7px;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);padding:0;position:relative}
.cpk .g button:hover,.cpk .r button:hover{transform:scale(1.12);z-index:1;box-shadow:inset 0 0 0 1px rgba(0,0,0,.2),0 3px 8px rgba(0,0,0,.2)}
.cpk button.on::after{content:"";position:absolute;inset:-3px;border:2px solid #d9472b;border-radius:9px}
.cpk .r{display:grid;grid-template-columns:repeat(10,1fr);gap:5px;margin-top:4px}.cpk .lab{margin:10px 0 2px;color:#77726a}
.cpk .tools{display:flex;gap:6px;margin-top:12px;align-items:center}.cpk .tools button{border:1px solid #d9d3c8;background:#fff;border-radius:8px;padding:6px 9px;font:inherit;cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap}
.cpk .tools button:hover{border-color:#1d1c1a}.cpk .tools input{flex:1;min-width:0;width:78px;border:1px solid #d9d3c8;border-radius:8px;padding:6px 7px;font:12px ui-monospace,monospace;text-transform:lowercase}
.cpk .sw{width:26px;height:26px;border-radius:7px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);flex:none}.cpk .nm{flex:1;min-width:0;color:#77726a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`;
let box=null,target=null;
function close(){if(box){box.remove();box=null;target=null;document.removeEventListener('mousedown',outside,true);document.removeEventListener('keydown',esc,true)}}
function outside(e){if(box&&!box.contains(e.target)&&e.target!==target)close()}
function esc(e){if(e.key==='Escape'){e.stopPropagation();close()}}
function apply(input,hex,final){hex=hex.toLowerCase();input.value=hex;input.style.setProperty('--cur',hex);input.dispatchEvent(new Event('input',{bubbles:true}));if(final){input.dispatchEvent(new Event('change',{bubbles:true}));remember(hex)}}
function nameOf(hex){const p=!EN&&PENCILS.find(x=>x[1]===hex.toLowerCase());return p?p[0]:hex}
function open(input){close();target=input;
  if(!document.getElementById('cpk-css')){const s=document.createElement('style');s.id='cpk-css';s.textContent=css;document.head.appendChild(s)}
  const cur=(input.value||'').toLowerCase();box=document.createElement('div');box.className='cpk';
  const sw=c=>`<button type="button" data-c="${c[1]}" title="${EN?'':c[0]+' '}${c[1]}" style="background:${c[1]}" class="${c[1]===cur?'on':''}"></button>`;
  box.innerHTML=`<h4>${T('彩色铅笔 48 色','48 colored pencils')}<span class="cur">${cur?nameOf(cur):''}</span></h4><div class="g">${PENCILS.map(sw).join('')}</div>`+
    (recent.length?`<div class="lab">${T('最近用过','Recent')}</div><div class="r">${recent.map(c=>sw([nameOf(c),c])).join('')}</div>`:'')+
    `<div class="tools"><span class="sw" style="background:${cur||'#000'}"></span>`+
    (window.EyeDropper?`<button type="button" data-eye title="${T('从屏幕上任意位置（比如照片）吸取颜色','Pick a colour from anywhere on screen')}">${T('吸管','Eyedropper')}</button>`:'')+
    `<input type="text" value="${cur}" maxlength="7" title="${T('输入色号，如 #d9472b','Hex code, e.g. #d9472b')}"><button type="button" data-more title="${T('系统调色盘','System colour picker')}">${T('更多…','More…')}</button></div>`;
  document.body.appendChild(box);
  const r=input.getBoundingClientRect(),W=300,H=box.offsetHeight;let x=r.left+r.width/2-W/2,y=r.bottom+8;
  x=Math.max(8,Math.min(x,innerWidth-W-8));if(y+H>innerHeight-8)y=Math.max(8,r.top-H-8);box.style.left=x+'px';box.style.top=y+'px';
  const keep=e=>{if(e.target.tagName!=='INPUT')e.preventDefault()};box.addEventListener('mousedown',keep);
  const show=hex=>{box.querySelector('.tools .sw').style.background=hex;box.querySelector('h4 .cur').textContent=nameOf(hex);box.querySelector('.tools input').value=hex;box.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===hex))};
  box.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.c){apply(input,b.dataset.c,true);show(b.dataset.c);close();return}
    if('eye' in b.dataset){try{const res=await new window.EyeDropper().open();if(res&&HEXRE.test(res.sRGBHex)){apply(input,res.sRGBHex,true);close()}}catch(err){}return}
    if('more' in b.dataset){const i=input;close();i.dataset.native='1';try{i.showPicker?i.showPicker():i.click()}catch(err){i.click()}setTimeout(()=>delete i.dataset.native,400)}});
  const hexIn=box.querySelector('.tools input');
  hexIn.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){let v=hexIn.value.trim();if(!v.startsWith('#'))v='#'+v;if(/^#[0-9a-f]{3}$/i.test(v))v='#'+v.slice(1).split('').map(c=>c+c).join('');if(HEXRE.test(v)){apply(input,v,true);close()}else hexIn.select()}});
  box.addEventListener('mouseover',e=>{const b=e.target.closest('[data-c]');if(b){box.querySelector('.tools .sw').style.background=b.dataset.c;box.querySelector('h4 .cur').textContent=nameOf(b.dataset.c)}});
  setTimeout(()=>{document.addEventListener('mousedown',outside,true);document.addEventListener('keydown',esc,true)})}
/* 取色框外观：彩虹圈 + 中间是当前颜色，一看就知道「点这里有更多颜色」 */
const ringCss=`input[type=color].cpk-in{-webkit-appearance:none;appearance:none;border:0!important;padding:0!important;border-radius:50%!important;cursor:pointer;
  background:radial-gradient(circle,var(--cur,#fff) 0 40%,#fff 41% 51%,transparent 52%),conic-gradient(#e5482e,#f5a623,#f7e04b,#7cbf4a,#2bb3a3,#3c6fd1,#8a4fb8,#d9457e,#e5482e)!important;box-shadow:0 0 0 1px rgba(0,0,0,.08)}
input[type=color].cpk-in::-webkit-color-swatch-wrapper{padding:0}input[type=color].cpk-in::-webkit-color-swatch{opacity:0}input[type=color].cpk-in::-moz-color-swatch{opacity:0}
input[type=color].cpk-in:hover{transform:scale(1.08)}`;
function deco(i){if(!i.classList.contains('cpk-in')){i.classList.add('cpk-in');if(!i.title||!/色卡/.test(i.title))i.title=T('色卡：彩色铅笔 48 色、吸管、自选','Colours: 48 pencils, eyedropper, custom');i.addEventListener('input',()=>i.style.setProperty('--cur',i.value))}i.style.setProperty('--cur',i.value)}
function decoAll(root){(root.querySelectorAll?root:document).querySelectorAll('input[type=color]').forEach(deco)}
function initRing(){if(!document.getElementById('cpk-ring')){const st=document.createElement('style');st.id='cpk-ring';st.textContent=ringCss;document.head.appendChild(st)}decoAll(document);
  new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;if(n.matches&&n.matches('input[type=color]'))deco(n);else if(n.querySelector&&n.querySelector('input[type=color]'))decoAll(n)}}).observe(document.body,{childList:true,subtree:true})}
if(document.body)initRing();else document.addEventListener('DOMContentLoaded',initRing);
/* 接管页面上的取色框 */
document.addEventListener('click',e=>{const i=e.target.closest&&e.target.closest('input[type=color]');if(!i||i.dataset.native||i.closest('.cpk'))return;e.preventDefault();if(box&&target===i){close();return}open(i)},true);
window.ColorPick={open,close,PENCILS};
})();
