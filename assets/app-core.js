/* النواة: الحالة، التوجيه، الدخول، القالب العام */
window.A = (function () {
  'use strict';
  var E = window.MD.esc;
  var S = { users: null, mode: 'login', rawK: null, K: null, manifest: null, me: null,
            files: new Map(), removed: [], dirty: false, _flash: null, urls: {} };
  var A = { S: S, E: E, views: {} };

  var COLORS = { teal: 'أخضر', blue: 'أزرق', violet: 'بنفسجي', amber: 'ذهبي' };
  var PRESETS = {
    'interview.html': { title: 'مقابلة محاسب عام', color: 'teal', art: 'interview',
      desc: 'أسئلة مقابلة مع مدير مالي بأجوبة نموذجية، من الأساسيات حتى إعداد القوائم المالية، مع تمرين تطبيقي.',
      fig: { n: '38', u: 'سؤالاً', tags: ['7 مراحل', 'تمرين تطبيقي'] } },
    'cost-accounting.html': { title: 'دليل محاسب التكاليف', color: 'blue', art: 'cost',
      desc: 'من تصنيف التكاليف إلى إقفال مصنع كامل، مع أمثلة محلولة وحاسبات تفاعلية ونماذج Excel قابلة للتنزيل.',
      fig: { n: '19', u: 'وحدة', tags: ['دراسة حالة', 'اختبار', 'نماذج Excel'] } },
    'career-path.html': { title: 'المسار المهني إلى مدير مالي', color: 'violet', art: 'career',
      desc: 'المحاسبة المالية والقوائم الأربع ومعايير IFRS، ثم مهارات سوق العمل والإقفال الشهري والمسار حتى القيادة المالية.',
      fig: { n: '22', u: 'قسماً', tags: ['مشاريع', 'مقابلات'] } }
  };
  A.COLORS = COLORS; A.PRESETS = PRESETS;
  var MAX_FILE = 20 * 1048576;

  /* ---------- أدوات ---------- */
  A.$ = function (s, r) { return (r || document).querySelector(s); };
  A.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  A.isAdmin = function () { return !!(S.me && S.me.role === 'admin'); };
  A.fmtDate = function (t) { var d = new Date(t); return d.getFullYear() + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + ('0' + d.getDate()).slice(-2); };
  A.humanSize = function (b) {
    if (b >= 1048576) return [String(Math.round(b / 104857.6) / 10).replace(/\.0$/, ''), 'ميغابايت'];
    return [String(Math.max(1, Math.round(b / 1024))), 'كيلوبايت'];
  };
  A.kindLabel = function (k) { return k === 'pdf' ? 'ملف PDF' : 'صفحة تفاعلية'; };
  A.flash = function (type, msg) { S._flash = { type: type, msg: msg }; };
  A.flashHtml = function () {
    var f = S._flash; S._flash = null;
    return f ? '<div class="alert ' + f.type + '" role="status">' + E(f.msg) + '</div>' : '';
  };
  A.go = function (h) { if (location.hash === h) { A.route(); } else { location.hash = h; } };
  A.busy = function (btn, text) { if (btn) { btn.disabled = true; btn.dataset.t = btn.textContent; btn.textContent = text; } };
  A.markDirty = function () {
    S.dirty = true;
    window.onbeforeunload = function (e) { e.preventDefault(); e.returnValue = ''; return ''; };
  };
  A.clearDirty = function () { S.dirty = false; S.files.clear(); S.removed = []; window.onbeforeunload = null; };

  /* ---------- القالب العام ---------- */
  A.header = function (active) {
    var admin = A.isAdmin();
    var nav = function (h, id, t) { return '<a href="' + h + '"' + (active === id ? ' class="on"' : '') + '>' + t + '</a>'; };
    return '<header class="topbar">' +
      '<a class="brand" href="#/"><span class="brand-mark" aria-hidden="true">∑</span><span>' + E(S.manifest.site) + '</span></a>' +
      '<nav class="topnav" aria-label="التنقل">' + nav('#/', 'home', 'الأدلة') + nav('#/assistant', 'assistant', 'المساعد الذكي') +
      (admin ? nav('#/library', 'library', 'المكتبة') + nav('#/users', 'users', 'المستخدمون') : '') + '</nav>' +
      '<div class="topright">' +
      (admin && S.dirty ? '<a class="btn primary sm" href="#/publish">نشر التعديلات</a>' : '') +
      '<button class="icon-btn" type="button" id="themeBtn" aria-label="تبديل الوضع الليلي">◐</button>' +
      '<span class="who">' + E(S.me.name) + '</span>' +
      '<button class="btn ghost sm" type="button" id="logoutBtn">خروج</button></div></header>';
  };

  A.toggleTheme = function () {
    var root = document.documentElement, cur = root.getAttribute('data-theme') || 'dark', next = cur === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  };

  A.mount = function (html, bodyClass) {
    document.body.className = bodyClass || '';
    document.getElementById('app').innerHTML = html;
    var t = document.getElementById('themeBtn'); if (t) t.addEventListener('click', A.toggleTheme);
    var l = document.getElementById('logoutBtn'); if (l) l.addEventListener('click', A.logout);
    A.$$('.g-row').forEach(function (r) {
      r.addEventListener('pointermove', function (e) {
        var b = r.getBoundingClientRect();
        r.style.setProperty('--mx', (e.clientX - b.left) + 'px'); r.style.setProperty('--my', (e.clientY - b.top) + 'px');
      });
    });
    window.scrollTo(0, 0);
  };

  A.fatal = function (msg) {
    A.mount('<main class="install"><div class="panel"><h1>تعذّر تشغيل الموقع</h1><p>' + E(msg) + '</p>' +
      '<button class="btn primary" onclick="location.reload()">إعادة المحاولة</button></div></main>', 'auth-body');
  };

  /* ---------- الجلسة ---------- */
  async function loadManifest(K) {
    var r = await fetch('vault/manifest.bin', { cache: 'no-cache' });
    if (!r.ok) throw new Error('manifest');
    return VC.openJSON(K, await r.arrayBuffer(), 'manifest');
  }
  A.login = async function (username, password) {
    var r = await VC.unlock(S.users, username, password);
    if (!r) return false;
    var K = await VC.importK(r.raw), m;
    try { m = await loadManifest(K); } catch (e) { return false; }
    var me = (m.users || []).filter(function (u) { return u.id === r.id; })[0];
    if (!me) return false;
    S.rawK = r.raw; S.K = K; S.manifest = m; S.me = me;
    try { sessionStorage.setItem('mraja_k', VC.toB64(r.raw)); sessionStorage.setItem('mraja_uid', r.id); } catch (e) {}
    return true;
  };
  async function restore() {
    var k = sessionStorage.getItem('mraja_k'), uid = sessionStorage.getItem('mraja_uid');
    if (!k || !uid) return false;
    var raw = VC.fromB64(k), K = await VC.importK(raw), m = await loadManifest(K);
    var me = (m.users || []).filter(function (u) { return u.id === uid; })[0];
    if (!me) return false;
    S.rawK = raw; S.K = K; S.manifest = m; S.me = me;
    return true;
  }
  A.logout = function () {
    try { sessionStorage.removeItem('mraja_k'); sessionStorage.removeItem('mraja_uid'); sessionStorage.removeItem('mraja_chat_v1'); } catch (e) {}
    Object.keys(S.urls).forEach(function (k) { URL.revokeObjectURL(S.urls[k]); });
    S.urls = {}; S.rawK = S.K = S.manifest = S.me = null; A.clearDirty();
    location.hash = '#/'; A.route();
  };

  /* ---------- الأدلة: قراءة وتشفير وفك ---------- */
  A.readGuideFile = async function (file) {
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if (['html', 'htm', 'pdf'].indexOf(ext) < 0) throw new Error('الأنواع المسموحة: ‎.html و ‎.htm و ‎.pdf فقط.');
    if (file.size <= 0 || file.size > MAX_FILE) throw new Error('حجم الملف غير مقبول (الحد الأقصى 20 ميغابايت).');
    var bytes = new Uint8Array(await file.arrayBuffer());
    if (ext === 'pdf') {
      if (String.fromCharCode.apply(null, bytes.subarray(0, 5)) !== '%PDF-') throw new Error('هذا الملف ليس PDF صالحاً.');
      return { kind: 'pdf', bytes: bytes };
    }
    try { new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (e) { throw new Error('ترميز الملف ليس UTF-8. احفظه بترميز UTF-8 ثم ارفعه.'); }
    return { kind: 'html', bytes: bytes };
  };
  A.newGuideEntry = function (file, kind, size, meta) {
    var p = PRESETS[file.name.toLowerCase()] || {};
    var title = ((meta && meta.title) || p.title || file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')).trim().slice(0, 120);
    return {
      id: VC.hex(VC.rand(8)), title: title, desc: ((meta && meta.desc !== undefined && meta.desc !== '' ? meta.desc : p.desc) || '').trim().slice(0, 400),
      color: (meta && meta.color && COLORS[meta.color]) ? meta.color : (p.color || 'teal'), kind: kind, size: size,
      created: Date.now(), orig: file.name.slice(0, 200), art: p.art || null, fig: p.fig || null
    };
  };
  A.sealGuide = function (K, id, bytes) { return VC.seal(K, bytes, 'guide:' + id); };

  A.guideUrl = async function (g) {
    if (S.urls[g.id]) return S.urls[g.id];
    var r = await fetch('vault/g/' + g.id + '.bin', { cache: 'no-cache' });
    var pending = S.files.get('vault/g/' + g.id + '.bin');
    var buf = pending ? pending : (r.ok ? await r.arrayBuffer() : null);
    if (!buf) throw new Error('ملف الدليل غير موجود على الاستضافة. هل نشرت آخر تحديث؟');
    var bytes = await VC.open(S.K, buf, 'guide:' + g.id);
    var url = URL.createObjectURL(new Blob([bytes], { type: g.kind === 'pdf' ? 'application/pdf' : 'text/html;charset=utf-8' }));
    S.urls[g.id] = url;
    return url;
  };

  /* ---------- التصدير ---------- */
  A.buildZip = async function () {
    var enc = new TextEncoder(), files = [];
    files.push({ name: 'vault/users.json', data: enc.encode(JSON.stringify(S.users)) });
    files.push({ name: 'vault/manifest.bin', data: await VC.sealJSON(S.K, S.manifest, 'manifest') });
    S.files.forEach(function (bytes, path) { files.push({ name: path, data: bytes }); });
    return ZIP.build(files);
  };
  A.download = function (blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  };

  /* ---------- التوجيه ---------- */
  A.parseHash = function () {
    var raw = location.hash.replace(/^#\/?/, ''), i = raw.indexOf('?');
    var p = i < 0 ? raw : raw.slice(0, i), q = i < 0 ? '' : raw.slice(i + 1);
    return { parts: p.split('/').filter(Boolean), q: new URLSearchParams(q) };
  };
  A.route = function () {
    if (!S.booted) return;
    if (S.mode === 'setup') return A.views.setup();
    if (!S.rawK) return A.views.login();
    var h = A.parseHash(), a = h.parts[0] || '';
    var adminOnly = ['library', 'users', 'publish'];
    if (adminOnly.indexOf(a) >= 0 && !A.isAdmin()) { return A.go('#/'); }
    if (a === '') return A.views.home();
    if (a === 'g') return A.views.guide(h.parts[1]);
    if (a === 'assistant') return A.views.assistant(h.q.get('q') || '');
    if (a === 'library') return A.views.library();
    if (a === 'users') return A.views.users();
    if (a === 'publish') return A.views.publish();
    return A.go('#/');
  };

  A.start = async function () {
    if (!VC.supported) return A.fatal('هذا المتصفح لا يدعم التشفير المطلوب، أو أن الصفحة لا تعمل عبر HTTPS. افتح الموقع من رابط GitHub Pages.');
    window.addEventListener('hashchange', A.route);
    var r;
    try { r = await fetch('vault/users.json', { cache: 'no-cache' }); }
    catch (e) { return A.fatal('تعذّر تحميل بيانات الموقع. افتح الموقع من رابط GitHub Pages (وليس من الملف مباشرة) وتأكد من الاتصال بالإنترنت.'); }
    if (r.status === 404) { S.mode = 'setup'; }
    else if (!r.ok) { return A.fatal('تعذّر تحميل بيانات الموقع (رمز ' + r.status + ').'); }
    else {
      try { S.users = await r.json(); } catch (e) { return A.fatal('ملف المستخدمين تالف. أعد رفع مجلد vault.'); }
      try { await restore(); } catch (e) { S.rawK = null; try { sessionStorage.clear(); } catch (x) {} }
    }
    S.booted = true;
    A.route();
  };

  return A;
})();
