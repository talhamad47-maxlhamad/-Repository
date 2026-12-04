/* طبقة التشفير: كل الأدلة مشفّرة بمفتاح محتوى K (AES-256-GCM).
   لكل مستخدم نسخة من K مغلّفة بمفتاح مشتق من كلمة مروره (PBKDF2-SHA256). */
window.VC = (function () {
  'use strict';
  var enc = new TextEncoder(), dec = new TextDecoder();
  var subtle = window.crypto && window.crypto.subtle;
  var ITER = 600000;

  function toB64(buf) {
    var b = new Uint8Array(buf), s = '', i, CH = 0x8000;
    for (i = 0; i < b.length; i += CH) s += String.fromCharCode.apply(null, b.subarray(i, i + CH));
    return btoa(s);
  }
  function fromB64(s) {
    var bin = atob(s), out = new Uint8Array(bin.length), i;
    for (i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function rand(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
  }
  function concat(a, b) { var o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o; }

  async function userId(username) {
    var h = await subtle.digest('SHA-256', enc.encode('mraja-user:' + String(username).trim().toLowerCase()));
    return hex(h).slice(0, 32);
  }
  async function deriveKey(password, salt, iter) {
    var base = await subtle.importKey('raw', enc.encode(String(password).normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
    return subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: iter },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function newRawKey() { return rand(32); }
  async function importK(raw) { return subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }

  async function seal(key, bytes, aad) {
    var iv = rand(12);
    var ct = await subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode(aad) }, key, bytes);
    return concat(iv, new Uint8Array(ct));
  }
  async function open(key, buf, aad) {
    var b = new Uint8Array(buf);
    return new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: enc.encode(aad) }, key, b.subarray(12)));
  }

  /** يبني سجل مستخدم: { id, salt, wrap } يحوي المفتاح K مغلّفاً بكلمة المرور. */
  async function makeUserEntry(username, password, rawK, iter) {
    var id = await userId(username), salt = rand(16);
    var wk = await deriveKey(password, salt, iter || ITER);
    var wrap = await seal(wk, rawK, 'wrap:' + id);
    return { id: id, salt: toB64(salt), wrap: toB64(wrap) };
  }
  /** يحاول فتح K. يعيد Uint8Array أو null إن كانت البيانات خاطئة. */
  async function unlock(usersFile, username, password) {
    var id = await userId(username);
    var entry = (usersFile.users || []).filter(function (u) { return u.id === id; })[0];
    var iter = usersFile.iter || ITER;
    if (!entry) { await deriveKey(password, rand(16), iter); return null; } // نفس زمن المحاولة الصحيحة
    try {
      var wk = await deriveKey(password, fromB64(entry.salt), iter);
      return { raw: await open(wk, fromB64(entry.wrap), 'wrap:' + id), id: id };
    } catch (e) { return null; }
  }
  async function sealJSON(K, obj, aad) { return seal(K, enc.encode(JSON.stringify(obj)), aad); }
  async function openJSON(K, buf, aad) { return JSON.parse(dec.decode(await open(K, buf, aad))); }

  return {
    ITER: ITER, supported: !!subtle, toB64: toB64, fromB64: fromB64, rand: rand, hex: hex, userId: userId,
    newRawKey: newRawKey, importK: importK, seal: seal, open: open, sealJSON: sealJSON, openJSON: openJSON,
    makeUserEntry: makeUserEntry, unlock: unlock
  };
})();
