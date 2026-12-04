/* نشر التعديلات إلى Supabase Storage (يظهر فوراً على كل الأجهزة). الكتابة تحتاج دخول حساب المدير في Supabase. */
(function () {
  'use strict';
  var A = window.A, S = A.S, VC = window.VC;
  var LS = 'mraja_sb_email';
  function base() { return String(window.SB.url).replace(/\/$/, ''); }
  function enc(p) { return p.split('/').map(encodeURIComponent).join('/'); }
  async function net(fn) {
    try { return await fn(); }
    catch (e) { throw new Error('تعذّر الاتصال بـ Supabase. تأكد من الإنترنت ومن الرابط في assets/config.js.'); }
  }
  async function msgOf(r) { try { var j = await r.json(); return j.message || j.error_description || j.msg || j.error || ''; } catch (e) { return ''; } }

  A.sbEmail = function () { try { return localStorage.getItem(LS) || ''; } catch (e) { return ''; } };

  async function signIn(email, password) {
    var r = await net(function () {
      return fetch(base() + '/auth/v1/token?grant_type=password', {
        method: 'POST', headers: { 'apikey': window.SB.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, password: password })
      });
    });
    if (!r.ok) throw new Error(r.status === 400 || r.status === 401 ? 'الإيميل أو كلمة السر غير صحيحة، أو الحساب غير مؤكَّد.' : 'فشل تسجيل الدخول (' + r.status + ').');
    var j = await r.json(); if (!j.access_token) throw new Error('لم يصل رمز الدخول من Supabase.');
    try { localStorage.setItem(LS, email); } catch (e) {}
    return j.access_token;
  }
  async function put(token, path, bytes, type) {
    var r = await net(function () {
      return fetch(base() + '/storage/v1/object/' + encodeURIComponent(window.SB.bucket) + '/' + enc(path), {
        method: 'POST',
        headers: { 'apikey': window.SB.key, 'Authorization': 'Bearer ' + token, 'x-upsert': 'true', 'Content-Type': type, 'cache-control': 'max-age=0' },
        body: bytes
      });
    });
    if (r.ok) return;
    var m = await msgOf(r);
    if (r.status === 401 || r.status === 403) throw new Error('لا توجد صلاحية كتابة. تأكد من تشغيل سكريبت الصلاحيات (SQL) ومن حساب المدير. ' + m);
    if (r.status === 404) throw new Error('مكان التخزين «' + window.SB.bucket + '» غير موجود. ' + m);
    throw new Error('فشل رفع ' + path + ' (' + r.status + '). ' + m);
  }
  async function del(token, path) {
    await net(function () {
      return fetch(base() + '/storage/v1/object/' + encodeURIComponent(window.SB.bucket) + '/' + enc(path), {
        method: 'DELETE', headers: { 'apikey': window.SB.key, 'Authorization': 'Bearer ' + token }
      });
    });
  }

  /** الأدلة أولاً، ثم المانيفست، ثم المستخدمون (حتى لا يشير الموقع إلى ملف غير موجود). */
  A.sbPublish = async function (email, password, progress) {
    var token = await signIn(email, password), steps = [], te = new TextEncoder();
    S.files.forEach(function (bytes, path) { steps.push({ p: path.replace(/^vault\//, ''), b: bytes, t: 'application/octet-stream' }); });
    steps.push({ p: 'manifest.bin', b: await VC.sealJSON(S.K, S.manifest, 'manifest'), t: 'application/octet-stream' });
    steps.push({ p: 'users.json', b: te.encode(JSON.stringify(S.users)), t: 'application/json' });
    var removed = S.removed.map(function (p) { return p.replace(/^vault\//, ''); }), total = steps.length + removed.length, n = 0, i;
    for (i = 0; i < steps.length; i++) { if (progress) progress(++n, total, steps[i].p); await put(token, steps[i].p, steps[i].b, steps[i].t); }
    for (i = 0; i < removed.length; i++) { if (progress) progress(++n, total, removed[i]); try { await del(token, removed[i]); } catch (e) {} }
  };
})();
