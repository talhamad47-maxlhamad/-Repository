/* الواجهات: الدخول، الرئيسية، عارض الأدلة */
(function () {
  'use strict';
  var A = window.A, E = A.E, S = A.S, $ = A.$;

  /* ---------- الدخول ---------- */
  A.views.login = function () {
    A.mount('<main class="auth">' + window.LOGIN_ART +
      '<section class="auth-form"><button class="icon-btn float" type="button" id="themeBtn" aria-label="تبديل الوضع الليلي">◐</button>' +
      '<form class="panel" id="loginForm" autocomplete="on"><h1>تسجيل الدخول</h1>' +
      '<p class="muted">أدخل بيانات حسابك للوصول إلى الأدلة.</p><div id="loginErr"></div>' +
      '<label for="username">اسم المستخدم</label><input id="username" name="username" required autofocus dir="ltr" autocomplete="username" autocapitalize="none" spellcheck="false">' +
      '<label for="password">كلمة المرور</label><input id="password" name="password" type="password" required dir="ltr" autocomplete="current-password">' +
      '<button class="btn primary block" type="submit" id="loginBtn">دخول</button></form></section></main>', 'auth-body');
    var form = $('#loginForm'), err = $('#loginErr');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var btn = $('#loginBtn'); A.busy(btn, 'جارٍ التحقق…'); err.innerHTML = '';
      var ok = false;
      try { ok = await A.login($('#username').value, $('#password').value); } catch (x) { ok = false; }
      if (ok) { A.route(); return; }
      btn.disabled = false; btn.textContent = btn.dataset.t;
      err.innerHTML = '<div class="alert err" role="alert">اسم المستخدم أو كلمة المرور غير صحيحة.</div>';
      $('#password').value = ''; $('#password').focus();
    });
  };

  /* ---------- الرئيسية ---------- */
  function aiPanel() {
    if (!A.isAdmin()) return '';
    var src = A.aiKeySource(), key = A.aiKey();
    var form = function (label, cls) {
      return '<form class="ai-form" id="keyForm" autocomplete="off"><input type="password" name="apikey" dir="ltr" placeholder="sk-ant-..." required spellcheck="false" autocomplete="off" aria-label="مفتاح Anthropic API">' +
        '<button class="btn ' + cls + '" type="submit">' + label + '</button></form>';
    };
    if (!key) {
      return '<section class="ai-panel" id="ai"><div class="ai-head"><span class="ai-dot" aria-hidden="true"></span><div><h2>فعّل المساعد الذكي</h2>' +
        '<p>الصق مفتاح Anthropic API ليبدأ المساعد بالبحث والإجابة. يُحفظ المفتاح مشفّراً داخل ملفات الموقع ويراه كل من يملك حساباً فيه (انظر التنبيه أدناه).</p></div></div>' +
        form('حفظ وتفعيل', 'primary') +
        '<details class="ai-how"><summary>كيف أحصل على المفتاح؟ وما التنبيه؟</summary><ol>' +
        '<li>ادخل إلى <a href="https://console.anthropic.com" target="_blank" rel="noopener noreferrer">console.anthropic.com</a> وأنشئ حساباً واشحن رصيداً صغيراً من Billing.</li>' +
        '<li>من API Keys اضغط Create Key وانسخ المفتاح (يبدأ بـ sk-ant-).</li>' +
        '<li>لأن الموقع ثابت (بلا خادم)، المساعد يتصل بـ Anthropic من متصفح كل مستخدم، فيستطيع أي مستخدم مسجّل أن يستخرج المفتاح من أدوات المطوّر. لذلك <b>حدّد سقف إنفاق شهرياً صغيراً</b> لحسابك من لوحة Anthropic، وأنشئ مفتاحاً مخصصاً لهذا الموقع فقط.</li>' +
        '<li>بديل: لا تضف مفتاحاً هنا، وليلصق كل مستخدم مفتاحه الخاص في صفحة المساعد (يُحفظ في متصفحه فقط).</li></ol></details></section>';
    }
    return '<section class="ai-panel on" id="ai"><div class="ai-head"><span class="ai-dot on" aria-hidden="true"></span><div><h2>المساعد الذكي مفعّل</h2>' +
      '<p>المفتاح <bdi dir="ltr">…' + E(key.slice(-4)) + '</bdi> · ' + (src === 'own' ? 'مفتاحك الخاص في هذا المتصفح' : 'مشترك عبر ملفات الموقع') + '</p></div>' +
      '<details class="ai-edit"><summary class="btn ghost sm">تغيير المفتاح</summary>' + form('حفظ', 'primary sm') +
      (S.manifest.ai && S.manifest.ai.key ? '<button class="btn danger sm" type="button" id="rmKey" style="margin-top:12px">إزالة المفتاح المشترك وإيقاف المساعد</button>' : '') +
      (src === 'own' ? '<button class="btn sm" type="button" id="rmOwn" style="margin-top:12px">إزالة مفتاحي الخاص من هذا المتصفح</button>' : '') +
      '</details></div></section>';
  }

  A.views.home = function () {
    var d = new Date().getHours(), greet = d < 12 ? 'صباح الخير' : 'مساء الخير';
    var rows = (S.manifest.guides || []).map(function (g) {
      var f = g.fig;
      if (!f) { var sz = A.humanSize(g.size); f = { n: sz[0], u: sz[1], tags: [A.kindLabel(g.kind), 'أُضيف ' + A.fmtDate(g.created)] }; }
      var art = window.ART[g.art] || window.ART[g.kind === 'pdf' ? 'pdf' : 'doc'];
      var desc = g.desc || ('ملف مرفوع إلى المكتبة: ' + g.orig);
      return '<a class="g-row c-' + E(g.color) + '" href="#/g/' + E(g.id) + '"><span class="g-art">' + art + '</span>' +
        '<span class="g-body"><h2>' + E(g.title) + '</h2><p>' + E(desc) + '</p><span class="g-tags">' + f.tags.map(function (t) { return '<span>' + E(t) + '</span>'; }).join('') + '</span></span>' +
        '<span class="g-fig"><b>' + E(f.n) + '</b><span>' + E(f.u) + '</span></span>' +
        '<span class="g-go" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span></a>';
    }).join('');
    var ready = !!A.aiKey();
    var ask = (ready || A.isAdmin()) ?
      '<form class="ask" id="askForm" role="search"><span class="ask-ico" aria-hidden="true">∑</span>' +
      '<input name="q" maxlength="500" placeholder="اسأل المساعد أي شيء، وسأبحث لك عن الجواب…" aria-label="اسأل المساعد الذكي" autocomplete="off">' +
      '<button type="submit" class="ask-go" aria-label="اسأل"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button></form>' : '';
    var add = A.isAdmin() ? '<a class="g-add" href="#/library"><span class="g-add-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span><span><b>أضف دليلاً جديداً</b><small>ارفع ملف HTML أو PDF ليظهر هنا لكل المستخدمين</small></span></a>' : '';
    var empty = !rows ? '<p class="muted">لا توجد أدلة بعد.' + (A.isAdmin() ? ' أضف أول دليل من المكتبة.' : '') + '</p>' : '';
    A.mount(A.header('home') + '<main class="home-wrap"><section class="home-hero"><p class="hello">' + greet + '، ' + E(S.me.name) + '</p>' +
      '<h1>أي دليل تريد أن تفتحه اليوم؟</h1></section>' + ask + A.flashHtml() + aiPanel() +
      '<section class="g-list" aria-label="الأدلة">' + rows + empty + add + '</section></main>', 'home');

    var af = $('#askForm');
    if (af) af.addEventListener('submit', function (e) {
      e.preventDefault(); var q = af.q.value.trim();
      A.go('#/assistant' + (q ? '?q=' + encodeURIComponent(q) : ''));
    });
    var kf = $('#keyForm');
    if (kf) kf.addEventListener('submit', async function (e) {
      e.preventDefault();
      var key = kf.apikey.value.trim(), btn = kf.querySelector('button');
      if (!/^sk-ant-[A-Za-z0-9_\-]{20,300}$/.test(key)) { A.flash('err', 'المفتاح غير صالح. يجب أن يبدأ بـ sk-ant- ولا يحتوي مسافات. انسخه كاملاً من لوحة Anthropic.'); return A.views.home(); }
      A.busy(btn, 'جارٍ التحقق…');
      var chk = await A.aiCheck(key);
      if (chk === 'invalid') { A.flash('err', 'رفضت Anthropic هذا المفتاح. تأكد أنك نسخته كاملاً وأنه ما زال فعّالاً.'); return A.views.home(); }
      try { localStorage.removeItem('mraja_ai_key'); } catch (x) {}
      S.manifest.ai = { key: key }; A.markDirty();
      A.flash(chk === 'ok' ? 'ok' : 'warn', chk === 'ok' ? 'تم حفظ المفتاح وتجربته بنجاح. اضغط «نشر التعديلات» ليعمل المساعد لبقية المستخدمين.' : 'تم حفظ المفتاح لكن تعذّر التحقق منه الآن (الاتصال أو رصيد الحساب). اضغط «نشر التعديلات» ثم جرّب المساعد.');
      A.views.home();
    });
    var rm = $('#rmKey');
    if (rm) rm.addEventListener('click', function () { if (!confirm('إيقاف المساعد الذكي وإزالة المفتاح المشترك؟')) return; S.manifest.ai = null; A.markDirty(); A.flash('ok', 'أُزيل المفتاح. اضغط «نشر التعديلات» لتطبيق ذلك.'); A.views.home(); });
    var ro = $('#rmOwn');
    if (ro) ro.addEventListener('click', function () { try { localStorage.removeItem('mraja_ai_key'); } catch (x) {} A.views.home(); });
  };

  /* ---------- عارض الأدلة ---------- */
  A.views.guide = async function (id) {
    var gs = S.manifest.guides || [], g = gs.filter(function (x) { return x.id === id; })[0];
    if (!g) return A.go('#/');
    var tabs = gs.map(function (x) {
      return '<a href="#/g/' + E(x.id) + '" class="tab c-' + E(x.color) + (x.id === id ? ' on' : '') + '"' + (x.id === id ? ' aria-current="page"' : '') + '>' + E(x.title) + '</a>';
    }).join('');
    A.mount('<header class="topbar viewer-bar"><a class="btn ghost sm" href="#/">→ الأدلة</a><nav class="guide-tabs" aria-label="الأدلة">' + tabs + '</nav>' +
      '<div class="topright"><a class="btn ghost sm" id="openTab" target="_blank" rel="noopener" hidden>فتح في تبويب</a>' +
      '<button class="icon-btn" type="button" id="themeBtn" aria-label="تبديل الوضع الليلي">◐</button>' +
      '<button class="btn ghost sm" type="button" id="logoutBtn">خروج</button></div></header>' +
      '<div class="frame-wrap"><p class="frame-msg muted" id="frameMsg">جارٍ فك تشفير الدليل…</p></div>', 'viewer-body');
    var wrap = $('.frame-wrap');
    try {
      var url = await A.guideUrl(g);
      if (A.parseHash().parts[1] !== id) return; // تنقّل المستخدم أثناء الانتظار
      var fr = document.createElement('iframe');
      fr.className = 'guide-frame'; fr.title = g.title; fr.src = url;
      wrap.innerHTML = ''; wrap.appendChild(fr);
      if (g.kind === 'pdf') { var o = $('#openTab'); o.href = url; o.hidden = false; }
    } catch (e) {
      $('#frameMsg').textContent = 'تعذّر فتح الدليل: ' + (e.message || 'خطأ غير معروف');
      $('#frameMsg').classList.add('err-t');
    }
  };
})();
