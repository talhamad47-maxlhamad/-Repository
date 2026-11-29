/* المساعد الذكي: اتصال مباشر من المتصفح بواجهة Anthropic مع أداة البحث في الويب */
(function () {
  'use strict';
  var A = window.A, E = A.E, S = A.S, $ = A.$;
  var AI = { base: 'https://api.anthropic.com', model: 'claude-sonnet-5-5', version: '2023-06-01', tool: 'web_search_20250305', maxSearches: 5 };

  A.aiKey = function () {
    var own = ''; try { own = localStorage.getItem('mraja_ai_key') || ''; } catch (e) {}
    return own || (S.manifest && S.manifest.ai && S.manifest.ai.key) || '';
  };
  A.aiKeySource = function () {
    var own = ''; try { own = localStorage.getItem('mraja_ai_key') || ''; } catch (e) {}
    if (own) return 'own';
    return (S.manifest && S.manifest.ai && S.manifest.ai.key) ? 'vault' : 'none';
  };
  function aiErr(msg, code) { var e = new Error(msg); e.code = code; return e; }

  async function request(payload, key) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 110000), r;
    try {
      r = await fetch(AI.base + '/v1/messages', {
        method: 'POST', signal: ctl.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': AI.version, 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      throw aiErr(e && e.name === 'AbortError' ? 'استغرق الرد وقتاً طويلاً. حاول بسؤال أقصر.' : 'تعذّر الاتصال بخدمة الذكاء الاصطناعي. تحقق من الإنترنت.', 0);
    } finally { clearTimeout(t); }
    var data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok || !data || data.type === 'error') {
      var msg = (data && data.error && data.error.message) || '';
      if (r.status === 401 || r.status === 403) throw aiErr('مفتاح الخدمة غير صحيح أو غير مسموح.', 401);
      if (r.status === 429) throw aiErr('الخدمة مشغولة حالياً أو تجاوزت حدّ الاستخدام. حاول بعد قليل.', 429);
      if (r.status === 400 && /credit balance/i.test(msg)) throw aiErr('رصيد حساب الخدمة غير كافٍ. اشحن الرصيد من لوحة Anthropic.', 400);
      throw aiErr('حدث خطأ في خدمة الذكاء الاصطناعي (' + r.status + ').', r.status);
    }
    return data;
  }

  function system() {
    var d = new Date(), today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    return 'أنت المساعد الذكي داخل موقع «' + S.manifest.site + '»، وهو موقع فيه أدلة في المحاسبة والمالية. المستخدم الحالي: ' + S.me.name + '. تاريخ اليوم: ' + today + '.\n\n' +
      'مهمتك أن تجيب عن أي سؤال يطرحه المستخدم، في المحاسبة والمالية وغيرها.\n' +
      '- ابحث في الويب كلما احتاج الجواب إلى معلومة حديثة أو متغيرة (أسعار، أنظمة، معايير، أخبار، أرقام) أو إلى توثيق. وإن كان السؤال مفهوماً ثابتاً يمكنك الإجابة عنه مباشرة.\n' +
      '- أجب بالعربية الواضحة، بإيجاز ودقة، وابدأ بالجواب مباشرة. استخدم قوائم أو عناوين فرعية قصيرة فقط عندما تفيد القارئ.\n' +
      '- للمسائل الحسابية اعرض الخطوات والأرقام بوضوح، وراجع الحساب قبل الإجابة.\n' +
      '- لا تخترع معلومات أو أرقاماً أو مصادر. إذا لم تجد جواباً موثوقاً فقل ذلك صراحة، وبيّن ما وجدته وما لم تجده.\n' +
      '- عند وجود اختلاف بين مصادر أو بين دول (الضرائب والأنظمة مثلاً)، وضّح ذلك واسأل عن البلد إن كان يغيّر الجواب.\n' +
      '- لا تقدّم نفسك كمحاسب قانوني أو مستشار ضريبي؛ للقرارات الرسمية أو القانونية نبّه باختصار أن المراجع المختص هو المرجع النهائي.';
  }

  async function answer(history) {
    var key = A.aiKey();
    var tool = { type: AI.tool, name: 'web_search', max_uses: AI.maxSearches };
    if (AI.tool !== 'web_search_20250305') tool.allowed_callers = ['direct'];
    var messages = history.slice(), text = '', sources = {}, i;
    for (i = 0; i < 4; i++) {
      var data = await request({ model: AI.model, max_tokens: 2500, system: system(), messages: messages, tools: [tool] }, key);
      var content = data.content || [], buf = '';
      content.forEach(function (b) {
        if (b.type === 'text') {
          buf += b.text || '';
          (b.citations || []).forEach(function (c) { if (c.url && !sources[c.url]) sources[c.url] = c.title || c.url; });
        } else if (b.type === 'server_tool_use' && b.name === 'web_search') { buf = ''; }
      });
      if (buf.trim()) text += (text ? '\n\n' : '') + buf;
      if (data.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: content }); continue; }
      break;
    }
    text = text.trim() || 'لم أتمكن من إعداد جواب هذه المرة. أعد صياغة السؤال أو حاول مرة أخرى.';
    var out = Object.keys(sources).filter(function (u) { return /^https?:\/\//i.test(u); }).slice(0, 8).map(function (u) { return { title: sources[u], url: u }; });
    return { answer: text, sources: out };
  }

  /** تحقق سريع من المفتاح: 'ok' | 'invalid' | 'unknown' */
  A.aiCheck = async function (key) {
    try { await request({ model: AI.model, max_tokens: 1, messages: [{ role: 'user', content: 'hi' }] }, key); return 'ok'; }
    catch (e) { return e.code === 401 ? 'invalid' : 'unknown'; }
  };

  /* ---------- صفحة المساعد ---------- */
  A.views.assistant = function (q) {
    var ready = !!A.aiKey();
    var notice = '';
    if (!ready) {
      notice = '<div class="alert warn" role="alert">المساعد غير مفعّل بعد. ' +
        (A.isAdmin() ? 'أضف مفتاح Anthropic API من <a href="#/">الصفحة الرئيسية</a>، أو ' : 'اطلب من المدير تفعيله، أو ') +
        'الصق مفتاحك الخاص هنا ليُحفظ في متصفحك فقط:' +
        '<form class="ai-form" id="ownKeyForm" autocomplete="off"><input type="password" dir="ltr" id="ownKey" placeholder="sk-ant-..." spellcheck="false" aria-label="مفتاحك الخاص"><button class="btn primary sm" type="submit">حفظ</button></form></div>';
    }
    A.mount(A.header('assistant') +
      '<main class="chat-app"><div class="chat-scroll" id="log" aria-live="polite"><div class="chat-col">' +
      '<section class="chat-empty" id="empty"><span class="spark" aria-hidden="true">∑</span>' +
      '<h1>اسأل أي شيء، وأبحث لك عن الجواب</h1>' +
      '<p class="muted">أبحث في الويب عند الحاجة وأجيبك مع المصادر. اسأل عن معيار محاسبي، أو نسبة مالية، أو تحضير لمقابلة، أو أي موضوع آخر.</p>' + notice +
      '<div class="chips" id="chips"><button type="button" class="chip">ما الفرق بين التكلفة المعيارية والتكلفة الفعلية؟</button>' +
      '<button type="button" class="chip">ما آخر تحديثات معايير IFRS؟</button>' +
      '<button type="button" class="chip">كيف أحسب نقطة التعادل مع مثال؟</button>' +
      '<button type="button" class="chip">أسئلة شائعة في مقابلة محاسب عام وكيف أجيب عنها</button></div></section>' +
      '<div id="msgs"></div></div></div>' +
      '<form class="composer" id="composer" autocomplete="off"><div class="composer-box">' +
      '<textarea id="input" rows="1" maxlength="4000" placeholder="اكتب سؤالك هنا…" aria-label="سؤالك"' + (ready ? '' : ' disabled') + '></textarea>' +
      '<button class="send" id="send" type="submit" aria-label="إرسال"' + (ready ? '' : ' disabled') + '><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div>' +
      '<p class="composer-note"><button type="button" class="linklike" id="clear" hidden>محادثة جديدة</button> قد يخطئ المساعد؛ تحقق من المعلومات المهمة في مصادرها.</p></form></main>', 'home chat');

    var own = $('#ownKeyForm');
    if (own) own.addEventListener('submit', async function (e) {
      e.preventDefault();
      var k = $('#ownKey').value.trim();
      if (!/^sk-ant-[A-Za-z0-9_\-]{20,300}$/.test(k)) { alert('المفتاح غير صالح. يجب أن يبدأ بـ sk-ant-'); return; }
      try { localStorage.setItem('mraja_ai_key', k); } catch (x) { alert('تعذّر حفظ المفتاح في المتصفح.'); return; }
      A.route();
    });

    var log = $('#log'), msgs = $('#msgs'), empty = $('#empty'), input = $('#input'), sendBtn = $('#send'), clearBtn = $('#clear');
    var KEY = 'mraja_chat_v1', history = [], busy = false;
    function save() { try { sessionStorage.setItem(KEY, JSON.stringify(history.slice(-30))); } catch (e) {} }
    function down() { log.scrollTop = log.scrollHeight; }
    function addUser(t) { var d = document.createElement('div'); d.className = 'm user'; var b = document.createElement('div'); b.className = 'bubble'; b.textContent = t; d.appendChild(b); msgs.appendChild(d); }
    function addBot(t, sources, isErr) {
      var d = document.createElement('div'); d.className = 'm bot' + (isErr ? ' err' : '');
      var av = document.createElement('span'); av.className = 'av'; av.setAttribute('aria-hidden', 'true'); av.textContent = '∑';
      var b = document.createElement('div'); b.className = 'body'; b.innerHTML = MD.render(t);
      d.appendChild(av); d.appendChild(b);
      if (sources && sources.length) {
        var s = document.createElement('div'); s.className = 'sources';
        var l = document.createElement('span'); l.textContent = 'المصادر'; s.appendChild(l);
        sources.forEach(function (x) {
          if (!/^https?:\/\//i.test(x.url)) return;
          var a = document.createElement('a'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
          var host = x.url.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0]; a.textContent = host; a.title = x.title || host; s.appendChild(a);
        });
        b.appendChild(s);
      }
      msgs.appendChild(d);
    }
    function thinking() {
      var d = document.createElement('div'); d.className = 'm bot thinking';
      d.innerHTML = '<span class="av" aria-hidden="true">∑</span><div class="body"><span class="dots"><i></i><i></i><i></i></span><span class="tl">أبحث وأجهّز الجواب…</span></div>';
      msgs.appendChild(d); return d;
    }
    function state() { var has = history.length > 0; empty.hidden = has; clearBtn.hidden = !has; }
    function size() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 180) + 'px'; }

    async function send(text) {
      text = (text || '').trim();
      if (!text || busy || !ready) return;
      busy = true; sendBtn.disabled = true;
      history.push({ role: 'user', content: text }); addUser(text); state(); down(); save();
      input.value = ''; size();
      var th = thinking(); down();
      try {
        var res = await answer(history.slice(-12).map(function (m) { return { role: m.role, content: m.content }; }));
        th.remove(); history.push({ role: 'assistant', content: res.answer, sources: res.sources }); addBot(res.answer, res.sources);
      } catch (e) {
        th.remove(); addBot(e.message || 'تعذّر الحصول على جواب.', null, true);
        history.pop(); input.value = text; size();
      }
      save(); busy = false; sendBtn.disabled = !ready; state(); down(); input.focus();
    }

    $('#composer').addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    input.addEventListener('input', size);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(input.value); } });
    $('#chips').addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (b) send(b.textContent); });
    clearBtn.addEventListener('click', function () { history = []; msgs.innerHTML = ''; save(); state(); input.focus(); });

    try {
      var saved = JSON.parse(sessionStorage.getItem(KEY) || '[]');
      if (Array.isArray(saved)) saved.forEach(function (m) {
        if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') return;
        history.push(m); if (m.role === 'user') addUser(m.content); else addBot(m.content, m.sources);
      });
    } catch (e) {}
    state(); down();
    var lastq = ''; try { lastq = sessionStorage.getItem('mraja_lastq') || ''; } catch (e) {}
    if (q && q !== lastq) { try { sessionStorage.setItem('mraja_lastq', q); } catch (e) {} send(q); }
    else if (ready) input.focus();
  };
})();
