/* 海报设计 Poster V9.3 · 在画布上直接编辑文字
   双击文字块 → 原地出现可编辑的文字（和画布同字体、同字号、同颜色），选中几个字，用上方的浮动工具条改
   字体 / 字号 / 颜色 / 粗体 / 斜体 / 下划线 / 删除线。点外面、按 Esc 或「完成」结束。
   存储：仍然是 o.text 一个字符串，局部样式写成 <span b i u s c="#颜色" z="字号倍数" f="字体">…</span>（card-md.js 负责解析和绘制）。 */
'use strict';
const RT=(()=>{
  const KEYS=['b','i','u','s','c','z','f'];
  const same=(a,b)=>KEYS.every(k=>(a[k]||'')===(b[k]||''));
  const empty=s=>!KEYS.some(k=>s[k]);
  /* 文字 → 每个字带样式的数组；换行是 {ch:'\n'} */
  function parse(text){const out=[];String(text||'').replace(/\r/g,'').split('\n').forEach((line,li)=>{if(li)out.push({ch:'\n',st:{}});
    CardMd.inline(line).forEach(r=>{const st={};if(r.b)st.b=1;if(r.i)st.i=1;if(r.u)st.u=1;if(r.s)st.s=1;if(r.c)st.c=r.c;if(r.z)st.z=r.z;if(r.f)st.f=r.f;for(const ch of Array.from(r.t))out.push({ch,st})})});return out}
  function esc(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
  function attrs(st){let a='';if(st.b)a+=' b';if(st.i)a+=' i';if(st.u)a+=' u';if(st.s)a+=' s';if(st.c)a+=' c="'+st.c+'"';if(st.z)a+=' z="'+(+st.z).toFixed(2).replace(/\.?0+$/,'')+'"';if(st.f)a+=' f="'+st.f+'"';return a}
  /* 数组 → 文字（没有样式的字原样写，不加标记） */
  function serialize(chars){let out='',i=0;while(i<chars.length){const c=chars[i];if(c.ch==='\n'){out+='\n';i++;continue}
    let j=i,t='';while(j<chars.length&&chars[j].ch!=='\n'&&same(chars[j].st,c.st)){t+=chars[j].ch;j++}
    out+=empty(c.st)?t:'<span'+attrs(c.st)+'>'+t+'</span>';i=j}return out}
  function css(st,o){let s='';if(st.b)s+='font-weight:900;';if(st.i)s+='font-style:italic;';const d=[st.u&&'underline',st.s&&'line-through'].filter(Boolean);if(d.length)s+='text-decoration:'+d.join(' ')+';';
    if(st.c)s+='color:'+st.c+';';if(st.z)s+='font-size:'+st.z+'em;';if(st.f)s+='font-family:"'+st.f+'",'+mdFont(o)+';';return s}
  function toHTML(chars,o){let out='',i=0;while(i<chars.length){const c=chars[i];if(c.ch==='\n'){out+='<br>';i++;continue}
    let j=i,t='';while(j<chars.length&&chars[j].ch!=='\n'&&same(chars[j].st,c.st)){t+=chars[j].ch;j++}
    out+=empty(c.st)?esc(t):'<span data-st="'+esc(JSON.stringify(c.st)).replace(/"/g,'&quot;')+'" style="'+css(c.st,o).replace(/"/g,'&quot;')+'">'+esc(t)+'</span>';i=j}
    if(!chars.length||chars[chars.length-1].ch==='\n')out+='<br>';return out}
  /* 编辑框 DOM → 数组（打字时浏览器会自己改 DOM，这里读回来） */
  function fromDOM(root){const out=[];
    const walk=(n,st)=>{for(const k of n.childNodes){
      if(k.nodeType===3){for(const ch of Array.from(k.nodeValue.replace(/\u200b/g,'')))out.push({ch:ch==='\u00a0'?' ':ch,st})}
      else if(k.nodeName==='BR')out.push({ch:'\n',st:{}});
      else if(k.nodeType===1){let s2=st;if(k.dataset&&k.dataset.st){try{s2=Object.assign({},st,JSON.parse(k.dataset.st))}catch(e){}}
        const block=/^(DIV|P)$/.test(k.nodeName);if(block&&out.length&&out[out.length-1].ch!=='\n')out.push({ch:'\n',st:{}});walk(k,s2)}}};
    walk(root,{});
    if(out.length&&out[out.length-1].ch==='\n'&&root.lastChild&&root.lastChild.nodeName==='BR')out.pop();
    return out}
  /* 选区 ↔ 字序号 */
  function pointIndex(root,node,off){let idx=0,found=-1;
    const walk=n=>{for(let i=0;i<n.childNodes.length;i++){if(found>=0)return;const k=n.childNodes[i];
      if(n===node&&i===off){found=idx;return}
      if(k===node&&k.nodeType===3){found=idx+Array.from(k.nodeValue.slice(0,off)).length;return}
      if(k.nodeType===3)idx+=Array.from(k.nodeValue).length;else if(k.nodeName==='BR')idx++;else{if(/^(DIV|P)$/.test(k.nodeName)&&idx>0)idx++;walk(k)}}
      if(n===node&&off>=n.childNodes.length&&found<0)found=idx};
    walk(root);return found<0?idx:found}
  function getSel(root){const s=getSelection();if(!s.rangeCount)return null;const r=s.getRangeAt(0);if(!root.contains(r.startContainer)||!root.contains(r.endContainer))return null;
    const a=pointIndex(root,r.startContainer,r.startOffset),b=pointIndex(root,r.endContainer,r.endOffset);return [Math.min(a,b),Math.max(a,b)]}
  function locate(root,want){let idx=0,res=null;
    const walk=n=>{for(const k of n.childNodes){if(res)return;
      if(k.nodeType===3){const arr=Array.from(k.nodeValue);if(want<=idx+arr.length){res=[k,arr.slice(0,want-idx).join('').length];return}idx+=arr.length}
      else if(k.nodeName==='BR'){if(want===idx){const p=k.parentNode;res=[p,[...p.childNodes].indexOf(k)];return}idx++}
      else walk(k)}};
    walk(root);return res||[root,root.childNodes.length]}
  function setSel(root,a,b){const s=getSelection(),r=document.createRange(),p=locate(root,a),q=locate(root,b);try{r.setStart(p[0],p[1]);r.setEnd(q[0],q[1]);s.removeAllRanges();s.addRange(r)}catch(e){}}
  return {parse,serialize,toHTML,fromDOM,getSel,setSel};
})();

/* ---------- 编辑器 ---------- */
const TE={o:null,chars:[],box:null,bar:null,lastSel:null};
function teFonts(){return FONT_LIST.map(f=>f)}
function teStyleBox(){const o=TE.o,k=view.k,b=TE.box;
  b.style.left=(o.x*k)+'px';b.style.top=(o.y*k)+'px';b.style.width=Math.max(20,o.w*k)+'px';
  b.style.fontSize=(o.size*k)+'px';b.style.lineHeight=String(o.lineHeight||1.25);b.style.fontFamily=mdFont(o);b.style.fontWeight=String(o.weight||400);
  b.style.color=o.color;b.style.textAlign=o.align||'left';b.style.letterSpacing=(o.ls||0)+'em';b.style.opacity=String(o.opacity==null?1:o.opacity);
  b.style.webkitTextStroke=o.stroke&&o.strokeW?(o.strokeW*2*o.size*k)+'px '+o.stroke:'';b.style.paintOrder='stroke fill';
  const sh=o.shadow&&SHADOWS[o.shadow];b.style.textShadow=sh?(sh.dx*o.size*k)+'px '+(sh.dy*o.size*k)+'px '+(sh.blur*o.size*k)+'px '+hexRgba(HEX.test(o.shadowColor)?o.shadowColor:(o.shadow==='glow'?'#ffffff':'#000000'),sh.a):'';
  teBarPlace()}
function teBarPlace(){const o=TE.o,k=view.k,bar=TE.bar;if(!bar)return;
  const cw=cwrap.getBoundingClientRect(),sr=stage.getBoundingClientRect();let x=cw.left-sr.left+o.x*k,y=cw.top-sr.top+o.y*k-bar.offsetHeight-12;
  if(y<6)y=cw.top-sr.top+(o.y*k)+TE.box.offsetHeight+12;x=Math.max(6,Math.min(x,sr.width-bar.offsetWidth-6));bar.style.left=x+'px';bar.style.top=y+'px'}
function startTextEdit(o){if(TE.o)finishTextEdit();if(!o||o.type!=='text')return;
  remember();TE.o=o;TE.chars=RT.parse(o.text);textEditId=o.id;sel=o.id;
  const box=h('div',{class:'te-box',contenteditable:'true'});box.spellcheck=false;box.innerHTML=RT.toHTML(TE.chars,o);TE.box=box;cwrap.append(box);
  box.addEventListener('input',()=>{TE.chars=RT.fromDOM(box)});
  box.addEventListener('keydown',e=>{e.stopPropagation();const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
    if(e.key==='Escape'){e.preventDefault();finishTextEdit();return}
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();document.execCommand('insertLineBreak');TE.chars=RT.fromDOM(box);return}
    if(mod&&!e.altKey){const m={b:'b',i:'i',u:'u'}[k]||(k==='s'&&e.shiftKey?'s':null);if(m){e.preventDefault();teToggle(m)}else if(k==='z'||k==='y'){/* 编辑框自己的撤销 */}}});
  box.addEventListener('paste',e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t);TE.chars=RT.fromDOM(box)});
  document.addEventListener('selectionchange',teSelChange);
  TE.bar=teBuildBar();stage.append(TE.bar);
  teStyleBox();render();box.focus();RT.setSel(box,0,TE.chars.length);TE.lastSel=[0,TE.chars.length];
  hint('选中几个字，用上方工具条改样式 · Enter 换行 · Esc 或点外面完成');
  buildInspector()}
function teSelChange(){if(!TE.box)return;const s=RT.getSel(TE.box);if(s)TE.lastSel=s;teSyncBar()}
function finishTextEdit(){const o=TE.o;if(!o)return;TE.chars=RT.fromDOM(TE.box);
  const t=RT.serialize(TE.chars);document.removeEventListener('selectionchange',teSelChange);
  TE.box.remove();TE.bar&&TE.bar.remove();TE.o=null;TE.box=null;TE.bar=null;textEditId=null;hint('');
  if(t!==o.text){o.text=t;o.styled=true;loadTextFonts(o).then(()=>changed(true))}else{hist.pop();syncHistory();changed(true)}}
function teRange(){const s=TE.lastSel;if(s&&s[1]>s[0])return s;return [0,TE.chars.length]}
function teApply(fn){const [a,b]=teRange(),ch=TE.chars;let any=false;
  for(let i=a;i<b;i++){if(ch[i].ch==='\n')continue;ch[i]={ch:ch[i].ch,st:fn(Object.assign({},ch[i].st))};any=true}
  if(!any)return;TE.box.innerHTML=RT.toHTML(ch,TE.o);TE.box.focus();RT.setSel(TE.box,a,b);TE.lastSel=[a,b];
  const fams=[...new Set(ch.map(c=>c.st.f).filter(Boolean))];Promise.all(fams.map(f=>document.fonts.load('40px "'+f+'"','字Aa').catch(()=>{}))).then(teBarPlace);teSyncBar()}
function teSel(){const [a,b]=teRange();return TE.chars.slice(a,b).filter(c=>c.ch!=='\n')}
function teToggle(k){const all=teSel().length&&teSel().every(c=>c.st[k]);teApply(st=>{if(all)delete st[k];else st[k]=1;return st})}
function teSize(f){teApply(st=>{const z=Math.round(clamp((st.z||1)*f,.3,4)*100)/100;if(Math.abs(z-1)<.02)delete st.z;else st.z=z;return st})}
function teSyncBar(){const bar=TE.bar;if(!bar)return;const cs=teSel(),first=cs[0]&&cs[0].st||{};
  bar.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',!!cs.length&&cs.every(c=>c.st[b.dataset.t])));
  const fs=bar.querySelector('select');if(fs)fs.value=cs.length&&cs.every(c=>(c.st.f||'')===(first.f||''))?(first.f||''):'*';
  const z=bar.querySelector('.te-z');if(z)z.textContent=cs.length&&cs.every(c=>(c.st.z||1)===(first.z||1))?Math.round((first.z||1)*100)+'%':'—';
  const [a,b]=teRange();const n=bar.querySelector('.te-n');if(n)n.textContent=(TE.lastSel&&TE.lastSel[1]>TE.lastSel[0])?'已选 '+(b-a)+' 字':'未选字：改整段'}
function teBuildBar(){const P=pal(),o=TE.o,keep=e=>e.preventDefault();
  const B=(t,label,title,fn,cls)=>h('button',{type:'button',class:'te-b'+(cls?' '+cls:''),'data-t':t||null,title,html:label,onmousedown:keep,onclick:fn});
  const groups={};FONT_LIST.forEach(f=>(groups[f[2]]=groups[f[2]]||[]).push(f));
  const fs=h('select',{title:'选中文字的字体',onchange:()=>{const v=fs.value;if(v==='*')return;
      if(v==='__lf'){fs.value='*';const keep=TE.lastSel;LocalFonts.openManager({onAdd:e=>{TE.lastSel=keep;teApply(st=>{st.f=e.family;return st})}});return}
      teApply(st=>{if(v)st.f=v;else delete st.f;return st});TE.box.focus()}},
    h('option',{value:'*',disabled:true,hidden:true},'（混合）'),h('option',{value:''},'跟随文字块'),
    ...Object.keys(groups).map(g=>h('optgroup',{label:g},...groups[g].map(f=>h('option',{value:f[0]},f[1])))),
    h('optgroup',{label:'本机字体'},h('option',{value:'__lf'},'＋ 导入 / 管理本机字体…')));
  const cols=[...new Set([P.ink,P.accent,P.muted,P.bg,'#ffffff','#1a1a18','#c8432b','#2c64c9'])];
  const ci=h('input',{type:'color',title:'自选颜色',value:HEX.test(o.color)?o.color:'#000000',onmousedown:()=>{TE.keepSel=TE.lastSel},oninput:()=>{if(TE.keepSel)TE.lastSel=TE.keepSel;teApply(st=>{st.c=ci.value;return st})}});
  return h('div',{class:'te-bar',onmousedown:e=>{if(e.target.tagName!=='SELECT'&&e.target.tagName!=='INPUT'&&e.target.tagName!=='OPTION')e.preventDefault()}},
    h('span',{class:'te-n'},''),fs,
    h('span',{class:'te-g'},B(null,'A−','缩小选中文字',()=>teSize(1/1.15)),h('span',{class:'te-z'},'100%'),B(null,'A+','放大选中文字',()=>teSize(1.15))),
    h('span',{class:'te-g'},B('b','<b>B</b>','粗体 Ctrl+B',()=>teToggle('b')),B('i','<i style="font-family:Georgia,serif">I</i>','斜体 Ctrl+I',()=>teToggle('i')),B('u','<u>U</u>','下划线 Ctrl+U',()=>teToggle('u')),B('s','<s>S</s>','删除线 Ctrl+Shift+S',()=>teToggle('s'))),
    h('span',{class:'te-g te-cols'},B(null,'<span class="te-dot" style="background:'+o.color+'"></span>','恢复文字块颜色',()=>teApply(st=>{delete st.c;return st})),...cols.map(c=>B(null,'<span class="te-dot" style="background:'+c+'"></span>',c,()=>teApply(st=>{st.c=c;return st}))),ci),
    B(null,'清除','清除选中文字的局部样式',()=>teApply(()=>({}))),
    B(null,'完成','完成编辑（Esc）',finishTextEdit,'te-done'))}
function loadTextFonts(o){return Promise.all(textFonts(o).map(f=>document.fonts.load('40px "'+f+'"','字Aa').catch(()=>{})))}
