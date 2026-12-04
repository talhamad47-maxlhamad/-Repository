/* الإدارة: المكتبة، المستخدمون، النشر، ومعالج الإعداد الأولي */
(function () {
  'use strict';
  var A = window.A, E = A.E, S = A.S, $ = A.$;
  var MIN_PW = 10;

  function pwScore(p) {
    var s = 0;
    if (p.length >= MIN_PW) s++; if (p.length >= 14) s++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
    if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
    return Math.min(s, 4);
  }
  function bindMeter(input, meter) {
    if (!input || !meter) return;
    input.addEventListener('input', function () {
      var sc = pwScore(input.value), bar = meter.firstChild;
      bar.style.width = (input.value ? Math.max(sc, 1) * 25 : 0) + '%';
      bar.style.background = sc <= 1 ? 'var(--err)' : sc === 2 ? 'var(--warn)' : 'var(--ok)';
    });
  }
  function validPw(p) { return p.length >= MIN_PW; }
  function validUser(u) { return /^[a-z0-9_.-]{3,32}$/.test(u); }
  function swatches(name, cur) {
    return Object.keys(A.COLORS).map(function (k) {
      return '<label class="sw c-' + k + '"><input type="radio" name="' + name + '" value="' + k + '"' + (k === cur ? ' checked' : '') + '><span><i></i>' + A.COLORS[k] + '</span></label>';
    }).join('');
  }
  function dropHtml() {
    return '<label class="drop" id="drop" for="file"><input type="file" id="file" accept=".html,.htm,.pdf,application/pdf,text/html" multiple>' +
      '<span class="drop-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg></span>' +
      '<span class="drop-t" id="dropT">اسحب الملفات إلى هنا أو اضغط للاختيار</span><span class="drop-s">HTML أو PDF · حتى 20 ميغابايت للملف</span></label>';
  }
  function bindDrop(onFiles) {
    var f = $('#file'), d = $('#drop');
    f.addEventListener('change', function () { if (f.files.length) onFiles(Array.prototype.slice.call(f.files)); f.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { d.addEventListener(ev, function (e) { e.preventDefault(); d.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { d.addEventListener(ev, function () { d.classList.remove('over'); }); });
    d.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer && e.dataTransfer.files.length) onFiles(Array.prototype.slice.call(e.dataTransfer.files)); });
  }

  /* ---------- المكتبة ---------- */
  A.views.library = function () {
    var gs = S.manifest.guides || [];
    var list = gs.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>العنوان</th><th>النوع</th><th>الحجم</th><th>تاريخ الإضافة</th><th>إجراءات</th></tr></thead><tbody>' +
      gs.map(function (g) {
        var sz = A.humanSize(g.size);
        return '<tr><td><strong>' + E(g.title) + '</strong><br><span class="muted ltr-cell" dir="ltr" style="font-size:13px">' + E(g.orig) + '</span>' +
          '<details class="ai-how"><summary>تعديل البيانات</summary><form class="editForm" data-id="' + E(g.id) + '">' +
          '<label>العنوان</label><input name="title" maxlength="120" value="' + E(g.title) + '">' +
          '<label>الوصف</label><input name="desc" maxlength="400" value="' + E(g.desc) + '">' +
          '<fieldset class="swatches"><legend>اللون</legend>' + swatches('c_' + g.id, g.color) + '</fieldset>' +
          '<button class="btn sm primary" type="submit">حفظ التعديل</button></form></details></td>' +
          '<td><span class="tag">' + E(A.kindLabel(g.kind)) + '</span></td><td>' + E(sz[0] + ' ' + sz[1]) + '</td>' +
          '<td dir="ltr" class="ltr-cell">' + E(A.fmtDate(g.created)) + '</td>' +
          '<td><div class="row-actions"><a class="btn sm" href="#/g/' + E(g.id) + '">فتح</a>' +
          '<button class="btn sm danger delBtn" type="button" data-id="' + E(g.id) + '">حذف</button></div></td></tr>';
      }).join('') + '</tbody></table></div>' : '<p class="muted">لا توجد أدلة بعد.</p>';
    A.mount(A.header('library') + '<main class="container"><h1>المكتبة</h1>' +
      '<p class="muted">أضف دليلاً جديداً (HTML أو PDF). يُشفَّر الملف داخل متصفحك ثم تنشره كما في صفحة «نشر التعديلات».</p>' + A.flashHtml() +
      '<section class="panel up-form"><h2>إضافة دليل جديد</h2>' + dropHtml() +
      '<div id="addBox" hidden><div class="grid-form" style="margin-top:12px"><div style="grid-column:1/-1"><label for="u_title">عنوان الدليل</label><input id="u_title" maxlength="120"></div>' +
      '<div style="grid-column:1/-1"><label for="u_desc">وصف قصير (اختياري)</label><input id="u_desc" maxlength="400" placeholder="جملة أو جملتان تظهران على بطاقة الدليل"></div></div>' +
      '<fieldset class="swatches"><legend>لون البطاقة</legend>' + swatches('color', 'teal') + '</fieldset>' +
      '<button class="btn primary" type="button" id="addBtn">إضافة الدليل</button> <span class="muted" id="addInfo"></span></div></section>' +
      '<section class="panel"><h2>الأدلة (' + gs.length + ')</h2>' + list + '</section></main>', '');

    var queue = [];
    bindDrop(function (files) {
      queue = files; var f = files[0];
      $('#dropT').textContent = files.length > 1 ? files.length + ' ملفات' : f.name;
      $('#drop').classList.add('has'); $('#addBox').hidden = false;
      var multi = files.length > 1;
      $('#u_title').disabled = multi; $('#u_desc').disabled = multi;
      if (!multi) { var p = A.PRESETS[f.name.toLowerCase()] || {}; $('#u_title').value = p.title || f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '); $('#u_desc').value = p.desc || ''; }
      else { $('#u_title').value = 'سيُستخدم اسم كل ملف كعنوان'; $('#u_desc').value = ''; }
    });
    $('#addBtn').addEventListener('click', async function () {
      var btn = this, color = (document.querySelector('input[name=color]:checked') || {}).value || 'teal', ok = 0, errs = [];
      A.busy(btn, 'جارٍ التشفير…');
      for (var i = 0; i < queue.length; i++) {
        var f = queue[i];
        try {
          var r = await A.readGuideFile(f);
          var meta = queue.length === 1 ? { title: $('#u_title').value, desc: $('#u_desc').value, color: color } : { color: color };
          var entry = A.newGuideEntry(f, r.kind, f.size, meta);
          S.files.set('vault/g/' + entry.id + '.bin', await A.sealGuide(S.K, entry.id, r.bytes));
          S.manifest.guides.push(entry); ok++;
        } catch (e) { errs.push(f.name + ': ' + e.message); }
      }
      if (ok) A.markDirty();
      A.flash(errs.length ? (ok ? 'warn' : 'err') : 'ok', (ok ? 'أُضيف ' + ok + ' دليل. اضغط «نشر التعديلات» ليظهر للمستخدمين. ' : '') + errs.join(' — '));
      A.views.library();
    });
    A.$$('.delBtn').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.dataset.id, g = S.manifest.guides.filter(function (x) { return x.id === id; })[0];
        if (!g || !confirm('حذف الدليل «' + g.title + '» نهائياً؟')) return;
        S.manifest.guides = S.manifest.guides.filter(function (x) { return x.id !== id; });
        var p = 'vault/g/' + id + '.bin';
        if (S.files.has(p)) S.files.delete(p); else S.removed.push(p);
        if (S.urls[id]) { URL.revokeObjectURL(S.urls[id]); delete S.urls[id]; }
        A.markDirty(); A.flash('ok', 'تم حذف الدليل. اضغط «نشر التعديلات» لتطبيق ذلك.'); A.views.library();
      });
    });
    A.$$('.editForm').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var g = S.manifest.guides.filter(function (x) { return x.id === f.dataset.id; })[0]; if (!g) return;
        var t = f.title.value.trim(); if (!t) { alert('العنوان مطلوب.'); return; }
        g.title = t.slice(0, 120); g.desc = f.desc.value.trim().slice(0, 400);
        var c = f.querySelector('input[type=radio]:checked'); if (c) g.color = c.value;
        A.markDirty(); A.flash('ok', 'تم تعديل بيانات الدليل. اضغط «نشر التعديلات» لتطبيقه.'); A.views.library();
      });
    });
  };

  /* ---------- المستخدمون ---------- */
  A.views.users = function () {
    var us = S.manifest.users || [];
    var rows = us.map(function (u) {
      var self = u.id === S.me.id;
      return '<tr><td>' + E(u.name) + (self ? ' <span class="tag">أنت</span>' : '') + '</td><td dir="ltr" class="ltr-cell">' + E(u.username) + '</td>' +
        '<td>' + (u.role === 'admin' ? 'مدير' : 'مستخدم') + '</td><td><div class="row-actions">' +
        '<form class="inline-form rstForm" data-id="' + E(u.id) + '"><input type="password" name="password" placeholder="كلمة مرور جديدة" minlength="' + MIN_PW + '" required dir="ltr" autocomplete="new-password" aria-label="كلمة مرور جديدة لـ ' + E(u.name) + '"><button class="btn sm" type="submit">تغيير</button></form>' +
        (self ? '' : '<button class="btn sm danger delUser" type="button" data-id="' + E(u.id) + '">حذف</button>') + '</div></td></tr>';
    }).join('');
    A.mount(A.header('users') + '<main class="container"><h1>المستخدمون</h1>' +
      '<p class="muted">الحسابات تُحفظ مشفّرة داخل ملفات الموقع. بعد أي تغيير اضغط «نشر التعديلات» وارفع الملفات إلى GitHub.</p>' + A.flashHtml() +
      '<section class="panel"><h2>إضافة مستخدم</h2><form class="grid-form" id="addUser" autocomplete="off">' +
      '<div><label for="n_username">اسم المستخدم (إنجليزي)</label><input id="n_username" required minlength="3" maxlength="32" pattern="[a-z0-9_.\\-]+" dir="ltr" autocapitalize="none"></div>' +
      '<div><label for="n_display">الاسم الظاهر</label><input id="n_display" required maxlength="80"></div>' +
      '<div><label for="n_pass">كلمة المرور</label><input id="n_pass" type="password" required minlength="' + MIN_PW + '" dir="ltr" autocomplete="new-password"><div class="pwmeter"><i></i></div></div>' +
      '<div><label for="n_role">الصلاحية</label><select id="n_role"><option value="user">مستخدم</option><option value="admin">مدير</option></select></div>' +
      '<div class="form-end"><button class="btn primary" type="submit" id="addUserBtn">إضافة</button></div></form>' +
      '<p class="hint">كلمة المرور ' + MIN_PW + ' أحرف على الأقل (الأفضل أطول وفيها أرقام ورموز): لأن الموقع ثابت، من يحصل على ملفات الموقع يستطيع تجربة التخمين على جهازه دون حدّ للمحاولات.</p></section>' +
      '<section class="panel"><h2>الحسابات (' + us.length + ')</h2><div class="table-wrap"><table class="table"><thead><tr><th>الاسم</th><th>اسم المستخدم</th><th>الصلاحية</th><th>إجراءات</th></tr></thead><tbody>' + rows + '</tbody></table></div></section></main>', '');
    bindMeter($('#n_pass'), $('.pwmeter'));

    $('#addUser').addEventListener('submit', async function (e) {
      e.preventDefault();
      var username = $('#n_username').value.trim().toLowerCase(), name = $('#n_display').value.trim(), pass = $('#n_pass').value, role = $('#n_role').value;
      if (!validUser(username)) { A.flash('err', 'اسم المستخدم من 3 إلى 32 حرفاً إنجليزياً صغيراً أو أرقاماً أو (_ . -).'); return A.views.users(); }
      if (!name) { A.flash('err', 'أدخل الاسم الظاهر.'); return A.views.users(); }
      if (!validPw(pass)) { A.flash('err', 'كلمة المرور يجب ألا تقل عن ' + MIN_PW + ' أحرف.'); return A.views.users(); }
      var id = await VC.userId(username);
      if (S.users.users.some(function (u) { return u.id === id; })) { A.flash('err', 'اسم المستخدم مستخدم من قبل.'); return A.views.users(); }
      A.busy($('#addUserBtn'), 'جارٍ الإضافة…');
      var entry = await VC.makeUserEntry(username, pass, S.rawK, S.users.iter);
      S.users.users.push(entry); S.manifest.users.push({ id: id, username: username, name: name, role: role === 'admin' ? 'admin' : 'user' });
      A.markDirty(); A.flash('ok', 'تمت إضافة ' + name + '. اضغط «نشر التعديلات» ليتمكن من الدخول.'); A.views.users();
    });
    A.$$('.rstForm').forEach(function (f) {
      f.addEventListener('submit', async function (e) {
        e.preventDefault();
        var u = S.manifest.users.filter(function (x) { return x.id === f.dataset.id; })[0], pass = f.password.value;
        if (!u) return;
        if (!validPw(pass)) { A.flash('err', 'كلمة المرور الجديدة يجب ألا تقل عن ' + MIN_PW + ' أحرف.'); return A.views.users(); }
        A.busy(f.querySelector('button'), '…');
        var entry = await VC.makeUserEntry(u.username, pass, S.rawK, S.users.iter);
        S.users.users = S.users.users.map(function (x) { return x.id === entry.id ? entry : x; });
        A.markDirty(); A.flash('ok', 'تم تغيير كلمة مرور ' + u.name + '. اضغط «نشر التعديلات» لتطبيقه.'); A.views.users();
      });
    });
    A.$$('.delUser').forEach(function (b) {
      b.addEventListener('click', function () {
        var u = S.manifest.users.filter(function (x) { return x.id === b.dataset.id; })[0];
        if (!u || !confirm('حذف المستخدم ' + u.name + '؟')) return;
        S.manifest.users = S.manifest.users.filter(function (x) { return x.id !== u.id; });
        S.users.users = S.users.users.filter(function (x) { return x.id !== u.id; });
        A.markDirty(); A.flash('ok', 'تم حذف المستخدم. اضغط «نشر التعديلات» لتطبيق ذلك.'); A.views.users();
      });
    });
  };

  /* ---------- نشر التعديلات ---------- */
  var STEPS = '<ol class="steps"><li>افتح الملف المضغوط الذي نزّلته وفكّ ضغطه، فيظهر مجلد اسمه <code>vault</code>.</li>' +
    '<li>افتح مستودعك في GitHub، واضغط <b>Add file ← Upload files</b>.</li>' +
    '<li>اسحب مجلد <code>vault</code> نفسه إلى الصفحة (وليس ما بداخله) واضغط <b>Commit changes</b>.</li>' +
    '<li>انتظر دقيقة تقريباً حتى تتحدّث الصفحة، ثم حدّث الموقع (Ctrl+F5).</li></ol>';
  A.views.publish = function () {
    var n = S.files.size;
    A.mount(A.header('') + '<main class="container narrow"><h1>نشر التعديلات</h1>' + A.flashHtml() +
      (S.dirty ? '<p>لديك تعديلات لم تُنشر بعد' + (n ? ' (منها ' + n + ' ملف دليل جديد)' : '') + '. بعد النشر تظهر لكل المستخدمين على كل الأجهزة (الأدلة والحسابات وكلمات المرور).</p>' +
        '<section class="panel"><h2>نشر إلى قاعدة البيانات (Supabase)</h2>' +
        '<div id="ghForm"><p class="hint">جارٍ التحميل…</p></div>' +
        '<p class="hint" id="ghMsg" role="status"></p></section>' +
        '<details class="panel"><summary>الطريقة اليدوية القديمة (zip إلى GitHub)</summary>' +
        '<button class="btn" id="dl">تنزيل ملفات التحديث (zip)</button>' + STEPS +
        (S.removed.length ? '<p class="hint">اختياري: يمكنك حذف الملفات القديمة التالية من المستودع لتوفير المساحة: <code dir="ltr">' + S.removed.map(E).join('</code> <code dir="ltr">') + '</code></p>' : '') +
        '<p class="hint">تعديلاتك محفوظة (مشفّرة) في هذا المتصفح حتى لو خرجت وعدت، لكن لا تمسح بيانات المتصفح قبل أن تنشرها.</p>' +
        '<button class="btn" id="done">تم النشر يدوياً (إخفاء التنبيه)</button></details>'
        : '<section class="panel"><p>لا توجد تعديلات غير منشورة.</p><a class="btn" href="#/">العودة</a></section>') + '</main>', '');
    var dl = $('#dl');
    if (dl) dl.addEventListener('click', async function () {
      A.busy(dl, 'جارٍ التجهيز…');
      try { A.download(await A.buildZip(), 'vault-update.zip'); } finally { dl.disabled = false; dl.textContent = dl.dataset.t; }
    });
    var done = $('#done');
    if (done) done.addEventListener('click', function () { A.clearDirty(); A.discardDraft(); A.flash('ok', 'تم. تأكد أن الموقع يعرض آخر التعديلات بعد دقيقة.'); A.go('#/'); });
    if (S.dirty) ghForm();
  };

  async function ghForm() {
    var box = $('#ghForm'), msg = $('#ghMsg');
    box.innerHTML =
      '<p class="hint">سجّل دخول حساب المدير في Supabase (الإيميل وكلمة السر اللذان أنشأتهما في لوحة Supabase). كلمة السر لا تُحفظ.</p>' +
      '<div class="field"><label>إيميل Supabase<input id="sbEmail" type="email" dir="ltr" autocomplete="username" value="' + E(A.sbEmail()) + '"></label></div>' +
      '<div class="field"><label>كلمة السر<input id="sbPass" type="password" dir="ltr" autocomplete="current-password"></label></div>' +
      '<p><button class="btn primary" id="sbGo">نشر الآن</button></p>';
    var go = $('#sbGo');
    go.addEventListener('click', async function () {
      var em = $('#sbEmail').value.trim(), pw = $('#sbPass').value;
      if (!em || !pw) { msg.textContent = 'اكتب الإيميل وكلمة السر.'; return; }
      A.busy(go, 'جارٍ النشر…');
      try {
        await A.sbPublish(em, pw, function (i, t, p) { msg.textContent = 'رفع ' + i + ' من ' + t + ': ' + p; });
        A.clearDirty(); await A.discardDraft();
        A.flash('ok', 'تم النشر على Supabase. حدّث الصفحة (Ctrl+F5) وسجّل الدخول من جديد قبل أي تعديل آخر.');
        A.go('#/');
      } catch (e) {
        go.disabled = false; go.textContent = go.dataset.t;
        msg.textContent = (e && e.message ? e.message : 'تعذّر النشر') + ' تعديلاتك ما زالت محفوظة في المتصفح.';
      }
    });
  }

  /* ---------- معالج الإعداد الأولي ---------- */
  var W = { name: '', username: '', pass: '', pass2: '', apiKey: '', model: '', site: 'مرجع المحاسب', guides: [] };
  function wizGuides() {
    var box = $('#wGuides'); if (!box) return;
    if (!W.guides.length) { box.innerHTML = '<p class="hint">لم تُضف أدلة بعد. يمكنك المتابعة بدون أدلة وإضافتها لاحقاً من المكتبة.</p>'; return; }
    box.innerHTML = W.guides.map(function (g, i) {
      var sz = A.humanSize(g.bytes.length);
      return '<div class="gitem" data-i="' + i + '"><div class="gi-head"><b>' + E(g.file.name) + '</b><span>' + E(A.kindLabel(g.kind)) + ' · ' + E(sz[0] + ' ' + sz[1]) + '</span></div>' +
        '<div class="grid-form"><div><label>العنوان</label><input class="wt" maxlength="120" value="' + E(g.title) + '"></div><div><label>الوصف</label><input class="wd" maxlength="400" value="' + E(g.desc) + '"></div></div>' +
        '<fieldset class="swatches" style="grid-column:1/-1;margin:4px 0 0"><legend>اللون</legend>' + swatches('wc' + i, g.color) + '</fieldset>' +
        '<button class="btn sm danger wdel" type="button" data-i="' + i + '" style="grid-column:1/-1;justify-self:start">إزالة</button></div>';
    }).join('');
    A.$$('.gitem', box).forEach(function (el) {
      var g = W.guides[+el.dataset.i];
      el.querySelector('.wt').addEventListener('input', function (e) { g.title = e.target.value; });
      el.querySelector('.wd').addEventListener('input', function (e) { g.desc = e.target.value; });
      A.$$('input[type=radio]', el).forEach(function (r) { r.addEventListener('change', function () { g.color = r.value; }); });
    });
    A.$$('.wdel', box).forEach(function (b) { b.addEventListener('click', function () { W.guides.splice(+b.dataset.i, 1); wizGuides(); }); });
  }

  A.views.setup = function () {
    A.mount('<main class="container wiz"><h1>إعداد الموقع لأول مرة</h1>' +
      '<p class="muted">لم يُنشأ مجلد <code>vault</code> بعد، فهذه صفحة الإعداد. كل شيء يتم داخل متصفحك: تُشفَّر الأدلة محلياً ولا يُرسَل أي شيء إلى أي خادم.</p>' + A.flashHtml() +
      '<section class="panel"><h2>١. حساب المدير</h2><div class="grid-form">' +
      '<div><label for="w_name">الاسم الظاهر</label><input id="w_name" maxlength="80"></div>' +
      '<div><label for="w_user">اسم المستخدم (إنجليزي)</label><input id="w_user" dir="ltr" maxlength="32" autocapitalize="none" autocomplete="username"></div>' +
      '<div><label for="w_pass">كلمة المرور</label><input id="w_pass" type="password" dir="ltr" autocomplete="new-password"><div class="pwmeter"><i></i></div></div>' +
      '<div><label for="w_pass2">تأكيد كلمة المرور</label><input id="w_pass2" type="password" dir="ltr" autocomplete="new-password"></div></div>' +
      '<p class="hint">' + MIN_PW + ' أحرف على الأقل، والأفضل أطول مع أرقام ورموز. <b>لا يمكن استرجاعها</b> إن نسيتها (التشفير حقيقي)، فاحفظها في مكان آمن.</p></section>' +
      '<section class="panel up-form"><h2>٢. الأدلة</h2>' + dropHtml() + '<div id="wGuides"></div></section>' +
      '<section class="panel"><h2>٣. المساعد الذكي (اختياري)</h2><div class="grid-form"><div><label for="w_key">مفتاح API</label><input id="w_key" type="password" dir="ltr" placeholder="sk-ant-... أو AIza..." spellcheck="false" autocomplete="off"></div>' +
      '<div><label for="w_model">النموذج</label><input id="w_model" dir="ltr" list="aiModels" placeholder="' + A.AI_MODEL_DEFAULT + '" spellcheck="false" autocomplete="off" maxlength="100"></div></div>' + A.MODEL_LIST +
      '<p class="hint">يمكنك تركه فارغاً وإضافته لاحقاً من الصفحة الرئيسية. تنبيه: أي مستخدم مسجّل يستطيع استخراج المفتاح، فحدّد سقف إنفاق صغيراً في لوحة Anthropic.</p></section>' +
      '<div id="wErr"></div><button class="btn primary block" id="wGo" type="button">إنشاء ملفات الموقع</button></main>', '');
    $('#w_name').value = W.name; $('#w_user').value = W.username; $('#w_pass').value = W.pass; $('#w_pass2').value = W.pass2; $('#w_key').value = W.apiKey; $('#w_model').value = W.model;
    [['w_name', 'name'], ['w_user', 'username'], ['w_pass', 'pass'], ['w_pass2', 'pass2'], ['w_key', 'apiKey'], ['w_model', 'model']].forEach(function (p) {
      $('#' + p[0]).addEventListener('input', function (e) { W[p[1]] = e.target.value; });
    });
    bindMeter($('#w_pass'), $('.pwmeter'));
    A.bindProviderHint($('#w_key'), $('#w_model'));
    wizGuides();
    bindDrop(async function (files) {
      var errs = [];
      for (var i = 0; i < files.length; i++) {
        try {
          var r = await A.readGuideFile(files[i]), p = A.PRESETS[files[i].name.toLowerCase()] || {};
          W.guides.push({ file: files[i], kind: r.kind, bytes: r.bytes, title: p.title || files[i].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), desc: p.desc || '', color: p.color || 'teal' });
        } catch (e) { errs.push(files[i].name + ': ' + e.message); }
      }
      // ترتيب الأدلة المعروفة أولاً
      var order = Object.keys(A.PRESETS);
      W.guides.sort(function (a, b) { var x = order.indexOf(a.file.name.toLowerCase()), y = order.indexOf(b.file.name.toLowerCase()); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
      wizGuides(); if (errs.length) $('#wErr').innerHTML = '<div class="alert err">' + E(errs.join(' — ')) + '</div>';
    });
    $('#wGo').addEventListener('click', async function () {
      var btn = this, err = $('#wErr'), user = W.username.trim().toLowerCase(), name = W.name.trim(), key = W.apiKey.trim(), model = W.model.trim();
      var fail = function (m) { err.innerHTML = '<div class="alert err" role="alert">' + E(m) + '</div>'; err.scrollIntoView({ block: 'center' }); };
      if (!name) return fail('أدخل الاسم الظاهر للمدير.');
      if (!validUser(user)) return fail('اسم المستخدم من 3 إلى 32 حرفاً إنجليزياً صغيراً أو أرقاماً أو (_ . -).');
      if (!validPw(W.pass)) return fail('كلمة المرور يجب ألا تقل عن ' + MIN_PW + ' أحرف.');
      if (W.pass !== W.pass2) return fail('كلمتا المرور غير متطابقتين.');
      if (key && !A.aiProvider(key)) return fail('المفتاح غير صالح: مفتاح Anthropic يبدأ بـ sk-ant- ومفتاح Google AI Studio يبدأ بـ AIza. اتركه فارغاً إن لم يكن جاهزاً.');
      if (model && !A.AI_MODEL_RE.test(model)) return fail('اسم النموذج غير صالح. اكتبه كما يظهر عند مزوّد الخدمة، مثل claude-sonnet-5-5 أو gemini-2.5-flash.');
      A.busy(btn, 'جارٍ التشفير… قد يستغرق لحظات');
      try {
        var raw = await VC.newRawKey(), K = await VC.importK(raw);
        var entry = await VC.makeUserEntry(user, W.pass, raw, VC.ITER);
        S.users = { v: 1, iter: VC.ITER, users: [entry] }; S.rawK = raw; S.K = K; S.files = new Map();
        S.manifest = { v: 1, site: W.site, users: [{ id: entry.id, username: user, name: name, role: 'admin' }], guides: [], ai: key ? { key: key, model: model || A.aiDefaultModel(key) } : null };
        S.me = S.manifest.users[0];
        for (var i = 0; i < W.guides.length; i++) {
          var g = W.guides[i], e = A.newGuideEntry(g.file, g.kind, g.bytes.length, { title: g.title.trim(), desc: g.desc, color: g.color });
          S.files.set('vault/g/' + e.id + '.bin', await A.sealGuide(K, e.id, g.bytes)); S.manifest.guides.push(e);
        }
        var blob = await A.buildZip();
        A.download(blob, 'vault.zip');
        A.mount('<main class="container narrow"><h1>تم إنشاء ملفات الموقع</h1>' +
          '<div class="alert ok">نُزّل الملف <code>vault.zip</code> (فيه ' + W.guides.length + ' دليل مشفّر وحساب المدير <b dir="ltr">' + E(user) + '</b>).</div>' +
          '<section class="panel"><h2>الخطوة الأخيرة</h2>' + STEPS + '<p class="hint">بعد النشر سيظهر في الموقع نموذج تسجيل الدخول، فادخل بحساب المدير وأضف بقية المستخدمين من «المستخدمون».</p>' +
          '<button class="btn" id="again">لم يبدأ التنزيل؟ نزّل مرة أخرى</button></section></main>', '');
        $('#again').addEventListener('click', function () { A.download(blob, 'vault.zip'); });
        S.rawK = S.K = S.manifest = S.me = null; S.files.clear();
        W.pass = W.pass2 = '';
      } catch (x) { btn.disabled = false; btn.textContent = btn.dataset.t; fail('حدث خطأ أثناء الإنشاء: ' + (x && x.message ? x.message : x)); }
    });
  };
})();
