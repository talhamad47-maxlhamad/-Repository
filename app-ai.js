/* المساعد الذكي: اتصال مباشر من المتصفح بـ Anthropic وGemini (مع البحث في الويب) أو OpenAI وGroq وDeepSeek وOpenRouter (بدون بحث) */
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
  var GEM = { base: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-3.8-flash' };
  A.AI_MODEL_DEFAULT = AI.model;
  A.AI_MODEL_RE = /^[A-Za-z0-9._:\/\-]{3,100}$/;
  /* مزوّدون متوافقون مع واجهة OpenAI (Chat Completions): بلا بحث في الويب */
  var COMPAT = {
    openai: { name: 'OpenAI', base: 'https://api.openai.com/v1', model: 'gpt-6-luna', tok: 'max_completion_tokens', re: /^(?:sk-(?:proj|svcacct|admin)-[A-Za-z0-9_\-]{20,300}|sk-[A-Za-z0-9]{40,200})$/ },
    groq: { name: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', tok: 'max_tokens', re: /^gsk_[A-Za-z0-9]{20,100}$/ },
    deepseek: { name: 'DeepSeek', base: 'https://api.deepseek.com', model: 'deepseek-flash', tok: 'max_tokens', re: /^sk-[0-9a-f]{32}$/ },
    openrouter: { name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'openrouter/auto', tok: 'max_tokens', re: /^sk-or-v1-[A-Za-z0-9_\-]{20,200}$/ }
  };
  A.AI_DEFAULTS = { anthropic: AI.model, gemini: GEM.model };
  A.AI_NAMES = { anthropic: 'Anthropic', gemini: 'Google AI Studio' };
  Object.keys(COMPAT).forEach(function (k) { A.AI_DEFAULTS[k] = COMPAT[k].model; A.AI_NAMES[k] = COMPAT[k].name; });
  A.AI_KEY_HELP = 'المزوّدون المدعومون: Anthropic (يبدأ بـ sk-ant-) وGoogle AI Studio (AQ. أو AIza) وOpenAI (sk-) وGroq (gsk_) وDeepSeek (sk-) وOpenRouter (sk-or-v1-).';
  /** يحدد مزوّد الخدمة من شكل المفتاح، أو null */
  A.aiProvider = function (key) {
    key = (key || '').trim();
    if (/^sk-ant-[A-Za-z0-9_\-]{20,300}$/.test(key)) return 'anthropic';
    if (/^AIza[0-9A-Za-z_\-]{30,60}$/.test(key) || /^AQ\.[0-9A-Za-z_\-.]{30,300}$/.test(key)) return 'gemini';
    var order = ['openrouter', 'groq', 'deepseek', 'openai'];
    for (var i = 0; i < order.length; i++) if (COMPAT[order[i]].re.test(key)) return order[i];
    return null;
  };
  A.aiDefaultModel = function (key) { return A.AI_DEFAULTS[A.aiProvider(key) || 'anthropic']; };
  A.aiModel = function () {
    var own = '', ownKey = ''; try { own = localStorage.getItem('mraja_ai_model') || ''; ownKey = localStorage.getItem('mraja_ai_key') || ''; } catch (e) {}
    var vault = (S.manifest && S.manifest.ai && S.manifest.ai.model) || '';
    return (ownKey && own) || (!ownKey && vault) || A.aiDefaultModel(A.aiKey());
  };
  /** عند لصق مفتاح من مزوّد آخر يُبدَّل اسم النموذج الافتراضي تلقائياً (إن لم يكن المستخدم قد كتب نموذجاً بنفسه) */
  A.bindProviderHint = function (keyEl, modelEl) {
    if (!keyEl || !modelEl) return;
    var defs = Object.keys(A.AI_DEFAULTS).map(function (k) { return A.AI_DEFAULTS[k]; });
    keyEl.addEventListener('input', function () {
      var p = A.aiProvider(keyEl.value); if (!p) return;
      var d = A.AI_DEFAULTS[p];
      modelEl.placeholder = d;
      if (modelEl.value && modelEl.value !== d && defs.indexOf(modelEl.value) >= 0) { modelEl.value = d; modelEl.dispatchEvent(new Event('input', { bubbles: true })); }
    });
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
      if (r.status === 404 || (r.status === 400 && /model/i.test(msg) && !/web.?search|tool/i.test(msg))) { var em = aiErr('اسم النموذج «' + payload.model + '» غير صحيح أو غير متاح لحسابك.', 404); em.badModel = true; throw em; }
      if (r.status === 400 && /web.?search|tool/i.test(msg)) { var et = aiErr('هذا النموذج لا يدعم البحث في الويب.', 400); et.noTool = true; throw et; }
      if (r.status === 401 || r.status === 403) throw aiErr('مفتاح الخدمة غير صحيح أو غير مسموح.', 401);
      if (r.status === 429) throw aiErr('الخدمة مشغولة حالياً أو تجاوزت حدّ الاستخدام. حاول بعد قليل.', 429);
      if (r.status === 400 && /credit balance/i.test(msg)) throw aiErr('رصيد حساب الخدمة غير كافٍ. اشحن الرصيد من لوحة Anthropic.', 400);
      throw aiErr('حدث خطأ في خدمة الذكاء الاصطناعي (' + r.status + ').', r.status);
    }
    return data;
  }

  /* ---------- Google AI Studio (Gemini) ---------- */
  async function requestGemini(model, body, key) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 110000), r;
    try {
      r = await fetch(GEM.base + '/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', signal: ctl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body)
      });
    } catch (e) {
      throw aiErr(e && e.name === 'AbortError' ? 'استغرق الرد وقتاً طويلاً. حاول بسؤال أقصر.' : 'تعذّر الاتصال بخدمة الذكاء الاصطناعي. تحقق من الإنترنت.', 0);
    } finally { clearTimeout(t); }
    var data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok || !data || data.error) {
      var er = (data && data.error) || {}, msg = er.message || '', st = er.status || '', det = JSON.stringify(er.details || []);
      if (/API_KEY_INVALID|API key not valid|API key expired/i.test(msg + det)) throw aiErr('مفتاح الخدمة غير صحيح أو منتهي.', 401);
      if (r.status === 401 || r.status === 403 || st === 'PERMISSION_DENIED') throw aiErr('مفتاح الخدمة غير صحيح أو غير مسموح له باستخدام هذا النموذج.', 401);
      if (r.status === 404 || st === 'NOT_FOUND') { var em = aiErr('اسم النموذج «' + model + '» غير صحيح أو غير متاح لحسابك.', 404); em.badModel = true; throw em; }
      if (r.status === 429 || st === 'RESOURCE_EXHAUSTED') throw aiErr('تجاوزت حدّ الاستخدام المجاني أو الخدمة مشغولة. انتظر قليلاً ثم حاول، أو فعّل الفوترة في Google AI Studio.', 429);
      if (r.status === 400 && /search|ground|tool/i.test(msg)) { var et = aiErr('هذا النموذج لا يدعم البحث في الويب.', 400); et.noTool = true; throw et; }
      if (r.status === 400 && /model/i.test(msg)) { var eb = aiErr('اسم النموذج «' + model + '» غير صحيح أو غير متاح لحسابك.', 400); eb.badModel = true; throw eb; }
      throw aiErr('حدث خطأ في خدمة الذكاء الاصطناعي (' + r.status + ').', r.status);
    }
    return data;
  }

  async function answerGemini(history) {
    var key = A.aiKey(), model = A.aiModel(), useTool = true, noSearch = false;
    var contents = history.map(function (m) { return { role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }; });
    var data;
    for (;;) {
      var body = { contents: contents, systemInstruction: { parts: [{ text: system() }] }, generationConfig: { maxOutputTokens: 4000 } };
      if (useTool) body.tools = [{ google_search: {} }];
      try { data = await requestGemini(model, body, key); break; }
      catch (e) { if (e.noTool && useTool) { useTool = false; noSearch = true; continue; } throw e; }
    }
    if (data.promptFeedback && data.promptFeedback.blockReason) throw aiErr('رفضت الخدمة هذا السؤال لأسباب تتعلق بالسلامة. أعد صياغته.', 0);
    var cand = (data.candidates || [])[0] || {}, parts = (cand.content && cand.content.parts) || [];
    var text = parts.filter(function (p) { return typeof p.text === 'string' && !p.thought; }).map(function (p) { return p.text; }).join('').trim();
    var sources = {}, gm = cand.groundingMetadata || {};
    (gm.groundingChunks || []).forEach(function (c) { var w = c && c.web; if (w && w.uri && !sources[w.uri]) sources[w.uri] = w.title || w.uri; });
    if (!text) text = cand.finishReason === 'MAX_TOKENS' ? 'طال الجواب أكثر من الحد المسموح. اطلب جواباً أقصر أو قسّم السؤال.' : 'لم أتمكن من إعداد جواب هذه المرة. أعد صياغة السؤال أو حاول مرة أخرى.';
    if (noSearch) text += '\n\n*ملاحظة: النموذج «' + model + '» لا يدعم البحث في الويب، فالجواب من معرفته فقط.*';
    var out = Object.keys(sources).filter(function (u) { return /^https?:\/\//i.test(u); }).slice(0, 8).map(function (u) { return { title: sources[u], url: u, label: sources[u] }; });
    return { answer: text, sources: out };
  }

  /* ---------- المزوّدون المتوافقون مع OpenAI ---------- */
  async function requestCompat(prov, body, key) {
    var C = COMPAT[prov], ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 110000), r;
    try {
      r = await fetch(C.base + '/chat/completions', {
        method: 'POST', signal: ctl.signal,
        headers: { 'content-type': 'application/json', 'authorization': 'Bearer ' + key },
        body: JSON.stringify(body)
      });
    } catch (e) {
      throw aiErr(e && e.name === 'AbortError' ? 'استغرق الرد وقتاً طويلاً. حاول بسؤال أقصر.' : 'تعذّر الاتصال بـ ' + C.name + '. تحقق من الإنترنت؛ وقد يمنع المزوّد الاتصال المباشر من المتصفح.', 0);
    } finally { clearTimeout(t); }
    var data = null; try { data = await r.json(); } catch (e) {}
    if (!r.ok || !data || data.error) {
      var er = (data && data.error) || {}, msg = (typeof er === 'string' ? er : er.message) || '', code = String(er.code || er.type || '');
      if (r.status === 400 && /max_tokens|max_completion_tokens|unsupported parameter/i.test(msg)) { var ep = aiErr('معامل غير مدعوم.', 400); ep.badParam = true; throw ep; }
      if (r.status === 401 || r.status === 403) throw aiErr('مفتاح الخدمة غير صحيح أو غير مسموح.', 401);
      if (r.status === 402 || /insufficient|balance|quota|billing|credit/i.test(code + ' ' + msg)) throw aiErr('رصيد حساب ' + C.name + ' غير كافٍ أو تجاوزت الحدّ. راجع الفوترة في لوحة ' + C.name + '.', 402);
      if (r.status === 404 || (r.status === 400 && /model/i.test(msg))) { var em = aiErr('اسم النموذج «' + body.model + '» غير صحيح أو غير متاح لحسابك.', 404); em.badModel = true; throw em; }
      if (r.status === 429) throw aiErr('الخدمة مشغولة حالياً أو تجاوزت حدّ الاستخدام. حاول بعد قليل.', 429);
      throw aiErr('حدث خطأ في خدمة ' + C.name + ' (' + r.status + ').', r.status);
    }
    return data;
  }
  /** يجرّب max_completion_tokens/max_tokens بحسب ما يقبله النموذج */
  async function callCompat(prov, model, messages, maxTok, key) {
    var C = COMPAT[prov], first = C.tok, second = first === 'max_tokens' ? 'max_completion_tokens' : 'max_tokens', body = { model: model, messages: messages };
    body[first] = maxTok;
    try { return await requestCompat(prov, body, key); }
    catch (e) {
      if (!e.badParam) throw e;
      delete body[first]; body[second] = maxTok;
      return requestCompat(prov, body, key);
    }
  }
  async function answerCompat(history, prov) {
    var key = A.aiKey(), model = A.aiModel(), C = COMPAT[prov];
    var messages = [{ role: 'system', content: system(true) }].concat(history.map(function (m) { return { role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }; }));
    var data = await callCompat(prov, model, messages, 3000, key);
    var ch = (data.choices || [])[0] || {}, msg = ch.message || {}, text = msg.content;
    if (Array.isArray(text)) text = text.map(function (p) { return typeof p === 'string' ? p : (p && p.text) || ''; }).join('');
    text = String(text || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    if (!text) text = ch.finish_reason === 'length' ? 'طال الجواب أكثر من الحد المسموح. اطلب جواباً أقصر أو قسّم السؤال.' : 'لم أتمكن من إعداد جواب هذه المرة. أعد صياغة السؤال أو حاول مرة أخرى.';
    return { answer: text, sources: [] };
  }

  function system(noWeb) {
    var d = new Date(), today = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    return 'أنت المساعد الذكي داخل موقع «' + S.manifest.site + '»، وهو موقع فيه أدلة في المحاسبة والمالية. المستخدم الحالي: ' + S.me.name + '. تاريخ اليوم: ' + today + '.\n\n' +
      'مهمتك أن تجيب عن أي سؤال يطرحه المستخدم، في المحاسبة والمالية وغيرها.\n' +
      (noWeb ? '- لا تملك أداة بحث في الويب هنا. أجب من معرفتك، وإن احتاج الجواب إلى معلومة حديثة أو متغيرة (أسعار، أنظمة، أرقام) فنبّه أن معلوماتك قد لا تكون محدّثة وأن عليه التحقق من مصدر رسمي.\n' : '- ابحث في الويب كلما احتاج الجواب إلى معلومة حديثة أو متغيرة (أسعار، أنظمة، معايير، أخبار، أرقام) أو إلى توثيق. وإن كان السؤال مفهوماً ثابتاً يمكنك الإجابة عنه مباشرة.\n') +
      '- أجب بالعربية الواضحة، بإيجاز ودقة، وابدأ بالجواب مباشرة. استخدم قوائم أو عناوين فرعية قصيرة فقط عندما تفيد القارئ.\n' +
      '- للمسائل الحسابية اعرض الخطوات والأرقام بوضوح، وراجع الحساب قبل الإجابة.\n' +
      '- لا تخترع معلومات أو أرقاماً أو مصادر. إذا لم تجد جواباً موثوقاً فقل ذلك صراحة، وبيّن ما وجدته وما لم تجده.\n' +
      '- عند وجود اختلاف بين مصادر أو بين دول (الضرائب والأنظمة مثلاً)، وضّح ذلك واسأل عن البلد إن كان يغيّر الجواب.\n' +
      '- لا تقدّم نفسك كمحاسب قانوني أو مستشار ضريبي؛ للقرارات الرسمية أو القانونية نبّه باختصار أن المراجع المختص هو المرجع النهائي.';
  }

  async function answer(history) {
    var key = A.aiKey();
    var pv = A.aiProvider(key);
    if (pv === 'gemini') return answerGemini(history);
    if (COMPAT[pv]) return answerCompat(history, pv);
    var tool = { type: AI.tool, name: 'web_search', max_uses: AI.maxSearches };
    if (AI.tool !== 'web_search_20250305') tool.allowed_callers = ['direct'];
    var messages = history.slice(), text = '', sources = {}, i, model = A.aiModel(), useTool = true, noSearch = false;
    for (i = 0; i < 4; i++) {
      var payload = { model: model, max_tokens: 2500, system: system(), messages: messages };
      if (useTool) payload.tools = [tool];
      var data;
      try { data = await request(payload, key); }
      catch (e) { if (e.noTool && useTool) { useTool = false; noSearch = true; i--; continue; } throw e; }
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
    if (noSearch) text += '\n\n*ملاحظة: النموذج «' + model + '» لا يدعم البحث في الويب، فالجواب من معرفته فقط.*';
    var out = Object.keys(sources).filter(function (u) { return /^https?:\/\//i.test(u); }).slice(0, 8).map(function (u) { return { title: sources[u], url: u }; });
    return { answer: text, sources: out };
  }

  /** تحقق سريع من المفتاح: 'ok' | 'invalid' | 'unknown' */
  A.aiCheck = async function (key, model) {
    try {
      if (A.aiProvider(key) === 'gemini') await requestGemini(model || A.aiDefaultModel(key), { contents: [{ role: 'user', parts: [{ text: 'hi' }] }], generationConfig: { maxOutputTokens: 16 } }, key);
      else if (COMPAT[A.aiProvider(key)]) await callCompat(A.aiProvider(key), model || A.aiDefaultModel(key), [{ role: 'user', content: 'hi' }], 16, key);
      else await request({ model: model || A.aiModel(), max_tokens: 1, messages: [{ role: 'user', content: 'hi' }] }, key);
      return 'ok';
    }
    catch (e) { return e.code === 401 ? 'invalid' : e.badModel ? 'badmodel' : 'unknown'; }
  };

  /* ---------- صفحة المساعد ---------- */
  A.views.assistant = function (q) {
    var ready = !!A.aiKey();
    var notice = '';
    if (!ready) {
      notice = '<div class="alert warn" role="alert">المساعد غير مفعّل بعد. ' +
        (A.isAdmin() ? 'أضف مفتاح API (Anthropic أو Google أو OpenAI أو Groq أو DeepSeek أو OpenRouter) من <a href="#/">الصفحة الرئيسية</a>، أو ' : 'اطلب من المدير تفعيله، أو ') +
        'الصق مفتاحك الخاص هنا ليُحفظ في متصفحك فقط:' +
        '<form class="ai-form" id="ownKeyForm" autocomplete="off"><input type="password" dir="ltr" id="ownKey" placeholder="مفتاح API (Anthropic أو Google أو OpenAI أو Groq أو DeepSeek أو OpenRouter)" spellcheck="false" aria-label="مفتاحك الخاص">' +
        '<input dir="ltr" id="ownModel" list="aiModels" placeholder="النموذج: ' + E(A.aiModel()) + '" spellcheck="false" aria-label="اسم النموذج" maxlength="100"><button class="btn primary sm" type="submit">حفظ</button></form></div>';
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
      '<p class="composer-note"><button type="button" class="linklike" id="clear" hidden>محادثة جديدة</button> ' + (ready ? 'النموذج: <bdi dir="ltr">' + E(A.aiModel()) + '</bdi> · ' : '') + 'قد يخطئ المساعد؛ تحقق من المعلومات المهمة في مصادرها.</p></form></main>', 'home chat');

    var own = $('#ownKeyForm');
    if (own) A.bindProviderHint($('#ownKey'), $('#ownModel'));
    if (own) own.addEventListener('submit', async function (e) {
      e.preventDefault();
      var k = $('#ownKey').value.trim();
      var prov = A.aiProvider(k);
      if (!prov) { alert('المفتاح غير صالح. ' + A.AI_KEY_HELP); return; }
      var m = $('#ownModel').value.trim();
      if (m && !A.AI_MODEL_RE.test(m)) { alert('اسم النموذج غير صالح.'); return; }
      var chk = await A.aiCheck(k, m || A.AI_DEFAULTS[prov]);
      if (chk === 'invalid') { alert('رفضت ' + A.AI_NAMES[prov] + ' هذا المفتاح.'); return; }
      if (chk === 'badmodel') { alert('اسم النموذج غير صحيح أو غير متاح لحسابك.'); return; }
      try { localStorage.setItem('mraja_ai_key', k); if (m) localStorage.setItem('mraja_ai_model', m); else localStorage.removeItem('mraja_ai_model'); } catch (x) { alert('تعذّر حفظ المفتاح في المتصفح.'); return; }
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
          var host = x.url.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0]; if (/(^|\.)(vertexaisearch\.cloud\.google\.com|googleusercontent\.com)$/i.test(host) && x.label) host = x.label; a.textContent = host; a.title = x.title || host; s.appendChild(a);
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
