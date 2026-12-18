/* 本机字体（zenmind 工具共用：letter / xhs / poster，同一份文件）
   用户自己的字体文件（比如买来的商业字体）只存在这台电脑这个浏览器的 IndexedDB 里，不上传、不进仓库，别人看不到。
   每个网站（子域名）各存一份：在 letter 导入过，到 xhs 还要再导入一次。
   用法：
     LocalFonts.init()            读出已导入的字体并注册，返回 Promise<[{id,name,family}]>
     LocalFonts.list()            当前列表（init 之后）
     LocalFonts.openManager()     打开「本机字体」小窗：导入 / 删除
     LocalFonts.onChange(fn)      列表变化时回调 fn(list)
     LocalFonts.dataURL(family)   导出时嵌字体用，返回 Promise<data: URL>
     LocalFonts.isLocal(family)   族名是否本机字体（前缀 "ZM Local "）
   普通 <script src>，ES5 写法。 */
(function (root) {
  'use strict';
  var DB = 'zm-local-fonts', ST = 'f', PREFIX = 'ZM Local ', MAX = 60 * 1024 * 1024;
  var list = [], subs = [], dbP = null, inited = null, buffers = {};
  var EN = /^en/i.test((document.documentElement.lang || '')) && !/^zh/i.test(document.documentElement.lang || '');
  function T(zh, en) { return EN ? en : zh; }

  function db() {
    if (dbP) return dbP;
    dbP = new Promise(function (res, rej) {
      if (!root.indexedDB) { rej(new Error('no indexedDB')); return; }
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return dbP;
  }
  function req(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(ST, mode), s = t.objectStore(ST), q = fn(s);
        t.oncomplete = function () { res(q && 'result' in q ? q.result : undefined); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error || new Error('abort')); };
      });
    });
  }
  function emit() { var l = list.slice(); subs.forEach(function (f) { try { f(l); } catch (e) { console.error(e); } }); }
  function family(id) { return PREFIX + id; }
  function register(rec) {
    var fam = family(rec.id);
    var face = new FontFace(fam, rec.data);
    return face.load().then(function (f) { document.fonts.add(f); buffers[fam] = rec; return { id: rec.id, name: rec.name, family: fam }; });
  }
  function init() {
    if (inited) return inited;
    inited = req('readonly', function (s) { return s.getAll(); }).then(function (recs) {
      recs = (recs || []).sort(function (a, b) { return a.added - b.added; });
      return Promise.all(recs.map(function (r) { return register(r).catch(function () { return null; }); }));
    }).then(function (l) { list = l.filter(Boolean); emit(); return list.slice(); })
      .catch(function () { list = []; return []; });
    return inited;
  }
  function cleanName(n) { return String(n || '').replace(/\.(ttf|otf|woff2?|ttc)$/i, '').replace(/[\u0000-\u001f"<>\\]/g, '').trim().slice(0, 40) || T('本机字体', 'Local font'); }
  function add(file) {
    if (!file) return Promise.reject(new Error(T('没有选文件', 'No file')));
    if (!/\.(ttf|otf|woff2?)$/i.test(file.name) && !/font/.test(file.type)) return Promise.reject(new Error(T('只支持 TTF / OTF / WOFF / WOFF2 字体文件', 'Only TTF / OTF / WOFF / WOFF2 fonts')));
    if (file.size > MAX) return Promise.reject(new Error(T('字体文件太大（超过 60MB）', 'Font file too large (over 60 MB)')));
    return file.arrayBuffer().then(function (data) {
      var name = cleanName(file.name);
      for (var i = 0; i < list.length; i++) if (list[i].name === name) return Promise.reject(new Error(T('「' + name + '」已经导入过了', '"' + name + '" is already imported')));
      var rec = { id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name, data: data, type: file.name.split('.').pop().toLowerCase(), added: Date.now() };
      return register(rec).catch(function () { throw new Error(T('浏览器读不出这个字体文件', 'The browser could not read this font')); })
        .then(function (entry) {
          return req('readwrite', function (s) { s.put(rec, rec.id); }).then(function () { list.push(entry); emit(); return entry; });
        });
    });
  }
  function remove(id) {
    return req('readwrite', function (s) { s.delete(id); }).then(function () {
      var fam = family(id);
      document.fonts.forEach(function (f) { if (f.family.replace(/["']/g, '') === fam) document.fonts.delete(f); });
      delete buffers[fam];
      list = list.filter(function (e) { return e.id !== id; }); emit();
    });
  }
  function dataURL(fam) {
    var rec = buffers[fam]; if (!rec) return Promise.reject(new Error('not local'));
    var mime = { ttf: 'font/ttf', otf: 'font/otf', woff: 'font/woff', woff2: 'font/woff2' }[rec.type] || 'font/ttf';
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsDataURL(new Blob([rec.data], { type: mime })); });
  }
  function format(fam) { var rec = buffers[fam]; return rec ? ({ ttf: 'truetype', otf: 'opentype', woff: 'woff', woff2: 'woff2' }[rec.type] || 'truetype') : 'truetype'; }

  /* ---------- 管理小窗 ---------- */
  var css = '.lf-mask{position:fixed;inset:0;z-index:2147483000;background:rgba(20,16,10,.38);display:grid;place-items:center;font:14px/1.55 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif}' +
    '.lf-box{width:min(440px,calc(100vw - 32px));max-height:calc(100vh - 48px);overflow:auto;background:#fcfbf8;color:#1d1c1a;border-radius:16px;box-shadow:0 24px 60px -12px rgba(0,0,0,.45);padding:20px 20px 16px}' +
    '.lf-box h3{margin:0 0 4px;font-size:17px}.lf-box p{margin:0 0 14px;color:#77726a;font-size:12.5px}' +
    '.lf-list{display:flex;flex-direction:column;gap:6px;margin:0 0 14px}.lf-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #e7e3dc;border-radius:10px;background:#fff}' +
    '.lf-row b{flex:1;font-weight:400;font-size:20px;line-height:1.3;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.lf-row small{color:#a7a196;font-size:11.5px;display:block;font-family:-apple-system,sans-serif}' +
    '.lf-empty{color:#a7a196;text-align:center;padding:18px 0;border:1px dashed #d9d3c8;border-radius:10px}' +
    '.lf-btn{border:1px solid #d9d3c8;background:#fff;color:#1d1c1a;border-radius:9px;padding:7px 14px;font:inherit;cursor:pointer}.lf-btn:hover{border-color:#1d1c1a}' +
    '.lf-btn.pri{background:#1d1c1a;color:#fff;border-color:#1d1c1a}.lf-btn.del{padding:5px 10px;font-size:12.5px;color:#b8412a}' +
    '.lf-foot{display:flex;gap:8px;justify-content:flex-end;align-items:center}.lf-msg{flex:1;color:#b8412a;font-size:12.5px}' +
    '.lf-box.drop{outline:2px dashed #d9472b;outline-offset:-8px}';
  function openManager(opts) {
    opts = opts || {};
    if (!document.getElementById('lf-style')) { var st = document.createElement('style'); st.id = 'lf-style'; st.textContent = css; document.head.appendChild(st); }
    var mask = document.createElement('div'); mask.className = 'lf-mask';
    mask.innerHTML = '<div class="lf-box" role="dialog" aria-modal="true"><h3>' + T('本机字体', 'Local fonts') + '</h3>' +
      '<p>' + T('导入自己电脑上的字体文件（TTF / OTF / WOFF）。字体只存在这台电脑的这个浏览器里，不会上传，别人看不到。适合买来只能自己用的商业字体。每个工具要各导入一次。', 'Import font files from your computer (TTF / OTF / WOFF). They stay in this browser on this computer, are never uploaded and nobody else can see them. Each tool needs its own import.') + '</p>' +
      '<div class="lf-list"></div><div class="lf-foot"><span class="lf-msg"></span><button type="button" class="lf-btn" data-x>' + T('关闭', 'Close') + '</button><button type="button" class="lf-btn pri" data-add>' + T('＋ 导入字体文件', '+ Import font file') + '</button></div>' +
      '<input type="file" accept=".ttf,.otf,.woff,.woff2,font/*" multiple hidden></div>';
    document.body.appendChild(mask);
    var box = mask.firstChild, L = box.querySelector('.lf-list'), msg = box.querySelector('.lf-msg'), inp = box.querySelector('input');
    function draw() {
      L.innerHTML = list.length ? list.map(function (e) {
        return '<div class="lf-row"><b style="font-family:&quot;' + e.family + '&quot;,sans-serif">' + e.name.replace(/</g, '&lt;') + '<small>' + T('见字如面 · 永远相信美好的事情即将发生', 'The quick brown fox') + '</small></b><button type="button" class="lf-btn del" data-del="' + e.id + '">' + T('删除', 'Remove') + '</button></div>';
      }).join('') : '<div class="lf-empty">' + T('还没有导入字体。也可以把字体文件拖到这里。', 'No fonts yet. You can also drop font files here.') + '</div>';
    }
    function done() { mask.remove(); document.removeEventListener('keydown', key, true); }
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); done(); } }
    function importFiles(files) {
      msg.textContent = T('正在导入…', 'Importing…');
      var last = null, chain = Promise.resolve();
      Array.prototype.forEach.call(files, function (f) { chain = chain.then(function () { return add(f).then(function (e) { last = e; }); }); });
      chain.then(function () { msg.textContent = ''; draw(); if (last && opts.onAdd) opts.onAdd(last); })
        .catch(function (e) { msg.textContent = e.message || String(e); draw(); });
    }
    draw();
    document.addEventListener('keydown', key, true);
    mask.addEventListener('mousedown', function (e) { if (e.target === mask) done(); });
    box.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      if (t.hasAttribute('data-x')) done();
      else if (t.hasAttribute('data-add')) { inp.value = ''; inp.click(); }
      else if (t.dataset.del) {
        var en = list.filter(function (x) { return x.id === t.dataset.del; })[0];
        if (en && confirm(T('删除「' + en.name + '」？用到它的文字会换回默认字体。', 'Remove "' + en.name + '"? Text using it falls back to the default font.'))) remove(en.id).then(draw);
      }
    });
    inp.addEventListener('change', function () { if (inp.files.length) importFiles(inp.files); });
    box.addEventListener('dragover', function (e) { e.preventDefault(); e.stopPropagation(); box.classList.add('drop'); });
    box.addEventListener('dragleave', function () { box.classList.remove('drop'); });
    box.addEventListener('drop', function (e) { e.preventDefault(); e.stopPropagation(); box.classList.remove('drop'); if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files); });
    if (opts.pick) { inp.click(); }
  }

  root.LocalFonts = {
    PREFIX: PREFIX, init: init, list: function () { return list.slice(); }, add: add, remove: remove,
    openManager: openManager, onChange: function (fn) { subs.push(fn); }, dataURL: dataURL, format: format,
    isLocal: function (fam) { return String(fam || '').indexOf(PREFIX) === 0; }, family: family, label: function () { return T('本机字体', 'Local fonts'); }
  };
})(this);
