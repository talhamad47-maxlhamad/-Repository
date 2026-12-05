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
  var MODEL_LIST = '<datalist id="aiModels"><option value="claude-sonnet-5-5"><option value="claude-opus-5-5"><option value="claude-haiku-5-5"><option value="claude-fable-5-2"><option value="claude-sonnet-4-6"><option value="claude-opus-4-6"><option value="gemini-3.8-flash"><option value="gemini-2.5-pro"><option value="gemini-3.8-flash-lite"><option value="gemini-flash-latest"><option value="gemini-pro-latest"><option value="gemini-3.7-flash"><option value="gemini-3.5-flash-lite"><option value="gemini-4-argon"><option value="gpt-6-luna"><option value="gpt-6.1-terra"><option value="gpt-6.2-sol"><option value="gpt-5.6-terra"><option value="openai/gpt-oss-120b"><option value="openai/gpt-oss-20b"><option value="deepseek-flash"><option value="deepseek-v4-pro"><option value="openrouter/auto"></datalist>';
  A.MODEL_LIST = MODEL_LIST;
  function aiForm(keyRequired, btnLabel, btnCls) {
    return '<form class="ai-form two" id="keyForm" autocomplete="off">' +
      '<div class="ai-field"><label for="ai_key">مفتاح API</label><input id="ai_key" type="password" name="apikey" dir="ltr" placeholder="' + (keyRequired ? 'sk-ant-... أو AQ.... أو AIza... أو sk-... أو gsk_...' : 'اتركه فارغاً للإبقاء على الحالي') + '"' + (keyRequired ? ' required' : '') + ' spellcheck="false" autocomplete="off"></div>' +
      '<div class="ai-field"><label for="ai_model">النموذج</label><input id="ai_model" name="model" dir="ltr" list="aiModels" value="' + E((S.manifest.ai && S.manifest.ai.model) || A.aiDefaultModel(A.aiKey())) + '" spellcheck="false" autocomplete="off" maxlength="100" required></div>' +
      '<button class="btn ' + btnCls + '" type="submit">' + btnLabel + '</button></form>' + MODEL_LIST;
  }
  function aiPanel() {
    if (!A.isAdmin()) return '';
    var src = A.aiKeySource(), key = A.aiKey();
    if (!key) {
      return '<section class="ai-panel" id="ai"><div class="ai-head"><span class="ai-dot" aria-hidden="true"></span><div><h2>فعّل المساعد الذكي</h2>' +
        '<p>أدخل مفتاح API واسم النموذج الذي تريده، من Anthropic (Claude) أو Google AI Studio (Gemini) أو OpenAI أو Groq أو DeepSeek أو OpenRouter. يُحفظ المفتاح مشفّراً داخل ملفات الموقع ويراه كل من يملك حساباً فيه (انظر التنبيه أدناه).</p></div></div>' +
        aiForm(true, 'حفظ وتفعيل', 'primary') +
        '<details class="ai-how"><summary>كيف أحصل على المفتاح؟ ومن أين أختار النموذج؟</summary><ol>' +
        '<li><b>Google AI Studio (Gemini):</b> ادخل إلى <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">aistudio.google.com/apikey</a> واضغط Create API key وانسخ المفتاح (يبدأ بـ AIza). فيه طبقة مجانية بحدود استخدام. النموذج مثل <bdi dir="ltr">gemini-3.8-flash</bdi> أو <bdi dir="ltr">gemini-2.5-pro</bdi>.</li>' +
        '<li><b>Anthropic (Claude):</b> ادخل إلى <a href="https://console.anthropic.com" target="_blank" rel="noopener noreferrer">console.anthropic.com</a> واشحن رصيداً صغيراً، ثم أنشئ مفتاحاً من API Keys (يبدأ بـ sk-ant-). النموذج مثل <bdi dir="ltr">claude-sonnet-5-5</bdi> أو <bdi dir="ltr">claude-haiku-5-5</bdi> (الأسرع والأرخص).</li>' +
        '<li><b>OpenAI:</b> من <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer">platform.openai.com/api-keys</a> (يبدأ بـ sk-). النموذج مثل <bdi dir="ltr">gpt-6-luna</bdi>. بدون بحث في الويب.</li>' +
        '<li><b>Groq (سريع، فيه طبقة مجانية):</b> من <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer">console.groq.com/keys</a> (يبدأ بـ gsk_). النموذج مثل <bdi dir="ltr">openai/gpt-oss-120b</bdi>. بدون بحث في الويب.</li>' +
        '<li><b>DeepSeek (رخيص):</b> من <a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noopener noreferrer">platform.deepseek.com/api_keys</a>. النموذج مثل <bdi dir="ltr">deepseek-flash</bdi>. بدون بحث في الويب.</li>' +
        '<li><b>OpenRouter (مفتاح واحد لمئات النماذج):</b> من <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">openrouter.ai/keys</a> (يبدأ بـ sk-or-v1-). اكتب اسم أي نموذج من موقعهم مثل <bdi dir="ltr">openrouter/auto</bdi>. بدون بحث في الويب.</li>' +
        '<li>يُعرف المزوّد من شكل المفتاح تلقائياً. القائمة المنسدلة اقتراحات فقط، فاكتب أي اسم نموذج يتيحه حسابك (راجع <a href="https://ai.google.dev/gemini-api/docs/models" target="_blank" rel="noopener noreferrer">نماذج Gemini</a> أو <a href="https://docs.claude.com/en/docs/about-claude/models" target="_blank" rel="noopener noreferrer">نماذج Claude</a>). تُجرَّب التسمية عند الحفظ.</li>' +
        '<li>لأن الموقع ثابت (بلا خادم)، المساعد يتصل بالخدمة من متصفح كل مستخدم، فيستطيع أي مستخدم مسجّل أن يستخرج المفتاح من أدوات المطوّر. لذلك <b>حدّد سقف إنفاق صغيراً</b>، وأنشئ مفتاحاً مخصصاً لهذا الموقع فقط (ومع Google يمكنك تقييد المفتاح بنطاق موقعك من Google Cloud).</li>' +
        '<li>بديل: لا تضف مفتاحاً هنا، وليلصق كل مستخدم مفتاحه الخاص في صفحة المساعد (يُحفظ في متصفحه فقط).</li>' +
        '</ol></details></section>';
    }
    return '<section class="ai-panel on" id="ai"><div class="ai-head"><span class="ai-dot on" aria-hidden="true"></span><div><h2>المساعد الذكي مفعّل</h2>' +
      '<p>المفتاح <bdi dir="ltr">…' + E(key.slice(-4)) + '</bdi> · النموذج <bdi dir="ltr">' + E(A.aiModel()) + '</bdi> · ' + '<bdi>' + A.AI_NAMES[A.aiProvider(key) || 'anthropic'] + '</bdi> · ' + (src === 'own' ? 'من إعداداتك الخاصة في هذا المتصفح' : 'مشترك عبر ملفات الموقع') + '</p></div>' +
      '<details class="ai-edit"><summary class="btn ghost sm">تغيير المفتاح أو النموذج</summary>' + aiForm(false, 'حفظ', 'primary') +
      (S.manifest.ai && S.manifest.ai.key ? '<button class="btn danger sm" type="button" id="rmKey" style="margin-top:12px">إزالة المفتاح المشترك وإيقاف المساعد</button>' : '') +
      (src === 'own' ? '<button class="btn sm" type="button" id="rmOwn" style="margin-top:12px">إزالة إعداداتي الخاصة من هذا المتصفح</button>' : '') +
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
    if (kf) A.bindProviderHint(kf.apikey, kf.model);
    if (kf) kf.addEventListener('submit', async function (e) {
      e.preventDefault();
      var cur = S.manifest.ai && S.manifest.ai.key ? S.manifest.ai.key : '';
      var key = kf.apikey.value.trim() || cur, model = kf.model.value.trim(), btn = kf.querySelector('button');
      if (!key) { A.flash('err', 'أدخل مفتاح API.'); return A.views.home(); }
      var prov = A.aiProvider(key), pname = prov ? A.AI_NAMES[prov] : '';
      if (!prov) { A.flash('err', 'المفتاح غير صالح. ' + A.AI_KEY_HELP + ' انسخه كاملاً بلا مسافات.'); return A.views.home(); }
      if (!A.AI_MODEL_RE.test(model)) { A.flash('err', 'اسم النموذج غير صالح. اكتبه كما يظهر عند ' + pname + '، مثل ' + A.AI_DEFAULTS[prov] + '.'); return A.views.home(); }
      A.busy(btn, 'جارٍ التحقق…');
      var chk = await A.aiCheck(key, model);
      if (chk === 'invalid') { A.flash('err', 'رفضت ' + pname + ' هذا المفتاح. تأكد أنك نسخته كاملاً وأنه ما زال فعّالاً.'); return A.views.home(); }
      if (chk === 'badmodel') { A.flash('err', 'اسم النموذج «' + model + '» غير صحيح أو غير متاح لحسابك. راجع الاسم أو جرّب نموذجاً آخر.'); return A.views.home(); }
      try { localStorage.removeItem('mraja_ai_key'); localStorage.removeItem('mraja_ai_model'); } catch (x) {}
      S.manifest.ai = { key: key, model: model }; A.markDirty();
      A.flash(chk === 'ok' ? 'ok' : 'warn', chk === 'ok' ? 'تم الحفظ وتجربة المفتاح والنموذج بنجاح. اضغط «نشر التعديلات» ليعمل المساعد لبقية المستخدمين.' : 'تم الحفظ لكن تعذّر التحقق الآن (الاتصال أو رصيد الحساب). اضغط «نشر التعديلات» ثم جرّب المساعد.');
      A.views.home();
    });
    var rm = $('#rmKey');
    if (rm) rm.addEventListener('click', function () { if (!confirm('إيقاف المساعد الذكي وإزالة المفتاح المشترك؟')) return; S.manifest.ai = null; A.markDirty(); A.flash('ok', 'أُزيل المفتاح. اضغط «نشر التعديلات» لتطبيق ذلك.'); A.views.home(); });
    var ro = $('#rmOwn');
    if (ro) ro.addEventListener('click', function () { try { localStorage.removeItem('mraja_ai_key'); localStorage.removeItem('mraja_ai_model'); } catch (x) {} A.views.home(); });
  };

  /* ---------- عرض PDF داخل الصفحة (الجوال لا يعرض PDF داخل iframe ويحمّله بدلاً من ذلك) ---------- */
  var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  function needsPdfJs() {
    var touchMac = /Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1;
    return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || touchMac || navigator.pdfViewerEnabled === false;
  }
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise(function (res, rej) {
      var sc = document.createElement('script'); sc.src = PDFJS + 'pdf.min.js';
      sc.onload = function () {
        var L = window.pdfjsLib; if (!L) return rej(new Error('pdfjs'));
        try { L.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob(["importScripts('" + PDFJS + "pdf.worker.min.js');"], { type: 'text/javascript' })); }
        catch (e) { L.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; }
        res(L);
      };
      sc.onerror = function () { rej(new Error('pdfjs')); };
      document.head.appendChild(sc);
    });
  }
  async function renderPdf(wrap, url, id) {
    var L = await loadPdfJs();
    var buf = await (await fetch(url)).arrayBuffer();
    var pdf = await L.getDocument({ data: buf }).promise;
    if (A.parseHash().parts[1] !== id) return;
    var box = document.createElement('div'); box.className = 'pdf-pages'; box.dir = 'ltr';
    wrap.innerHTML = ''; wrap.appendChild(box);
    var pages = [], i;
    for (i = 1; i <= pdf.numPages; i++) {
      var pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 1 });
      var holder = document.createElement('div'); holder.className = 'pdf-page'; holder.style.aspectRatio = vp.width + ' / ' + vp.height;
      var cv = document.createElement('canvas'); holder.appendChild(cv); box.appendChild(holder);
      pages.push({ page: pg, vp: vp, holder: holder, cv: cv, w: 0, busy: false });
    }
    var obs = null;
    async function draw(p) {
      var cssW = Math.max(200, p.holder.clientWidth), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      if (p.busy || Math.abs(p.w - cssW) < 2) return;
      p.busy = true;
      try {
        var vp = p.page.getViewport({ scale: (cssW / p.vp.width) * dpr });
        p.cv.width = Math.floor(vp.width); p.cv.height = Math.floor(vp.height);
        await p.page.render({ canvasContext: p.cv.getContext('2d'), viewport: vp }).promise;
        p.w = cssW;
      } catch (e) {} finally { p.busy = false; }
    }
    function watch() {
      if (obs) obs.disconnect();
      obs = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { var p = pages[Array.prototype.indexOf.call(box.children, en.target)]; if (p) draw(p); } }); }, { root: box, rootMargin: '1500px 0px' });
      pages.forEach(function (p) { obs.observe(p.holder); });
    }
    watch();
    var tmr = null;
    window.addEventListener('resize', function () {
      if (!box.isConnected) return;
      clearTimeout(tmr); tmr = setTimeout(function () { pages.forEach(function (p) { p.w = 0; }); watch(); }, 250);
    });
  }

  /* روابط #قسم داخل srcdoc تُحَلّ على عنوان الموقع وتعيد تحميله؛ نحوّلها إلى تمرير داخل الدليل */
  function fixAnchors(fr) {
    var d = fr.contentDocument; if (!d) return;
    d.addEventListener('click', function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null; if (!a) return;
      var h = a.getAttribute('href') || ''; if (h.charAt(0) !== '#') return;
      ev.preventDefault();
      var id = ''; try { id = decodeURIComponent(h.slice(1)); } catch (e) { id = h.slice(1); }
      var t = id ? (d.getElementById(id) || d.getElementsByName(id)[0]) : d.documentElement;
      if (t && t.scrollIntoView) t.scrollIntoView({ behavior: 'smooth' });
    });
  }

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
      var shown = false;
      if (g.kind === 'pdf' && needsPdfJs()) {
        $('#frameMsg').textContent = 'جارٍ تجهيز العرض…';
        try { await renderPdf(wrap, url, id); shown = true; } catch (e2) { shown = false; }
        if (A.parseHash().parts[1] !== id) return;
      }
      if (!shown) {
        var fr = document.createElement('iframe');
        fr.className = 'guide-frame'; fr.title = g.title;
        if (g.kind === 'pdf') { fr.src = url; }
        else {
          /* بعض متصفحات الجوال تحمّل رابط blob بدل عرضه داخل iframe؛ srcdoc يُعرض دائماً داخل الصفحة */
          var html = await (await fetch(url)).text();
          if (A.parseHash().parts[1] !== id) return;
          fr.srcdoc = html;
          fr.addEventListener('load', function () { try { fixAnchors(fr); } catch (e3) {} });
        }
        wrap.innerHTML = ''; wrap.appendChild(fr);
      }
      if (g.kind === 'pdf') { var o = $('#openTab'); if (o) { o.href = url; o.hidden = false; } }
    } catch (e) {
      $('#frameMsg').textContent = 'تعذّر فتح الدليل: ' + (e.message || 'خطأ غير معروف');
      $('#frameMsg').classList.add('err-t');
    }
  };
})();
