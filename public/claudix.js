// Зум страницы выключен во всех играх разом: ни щипком, ни двойным тапом. iPhone не слушает user-scalable=no, поэтому гасим жесты сами.
// Работает там, где в viewport стоит user-scalable=no: страницы для чтения увеличивать можно.
(function () {
  var m = document.querySelector('meta[name="viewport"]'); if (!m || !/user-scalable\s*=\s*no/.test(m.content)) return;
  var o = { passive: false }, stop = function (e) { if (e.cancelable) e.preventDefault(); };
  ["gesturestart", "gesturechange", "gestureend", "dblclick"].forEach(function (t) { document.addEventListener(t, stop, o); });
  document.addEventListener("touchmove", function (e) { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) stop(e); }, o);
  window.addEventListener("wheel", function (e) { if (e.ctrlKey) stop(e); }, o); // щипок на тачпаде
  var s = document.createElement("style"); s.textContent = "html, body { touch-action: manipulation; }"; document.head.insertBefore(s, document.head.firstChild);
})();
// Claudix: общий клиент аккаунтов и облачных сохранений.
(function () {
  "use strict";
  var SES = "claudix-session";
  var GAMES = { lemon: "limonny-iks-v1", liga: "liga-ulic-v1", viraj: "viraj-9-v1", books: "cxbooks1", nitro: "nitrocola-v1", tower: "lemontower-v1", snow: "snowfight-v1", avatar: "claudix-avatar-v1" };
  var FLUSH_MS = 30000;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* ничего */ } }

  function session() {
    try {
      var s = JSON.parse(lsGet(SES) || "null");
      return s && typeof s.user === "string" && s.user && typeof s.token === "string" && s.token ? s : null;
    } catch (e) { return null; }
  }
  function saveKey(game, user) { return GAMES[game] + (user ? ":" + user : ""); }
  function dirtyKey(game, user) { return "cx-dirty:" + user + ":" + game; }

  // ---------- запросы ----------
  function api(path, method, body, keepalive) {
    var s = session();
    var headers = { "content-type": "application/json" };
    if (s) headers.authorization = "Bearer " + s.token;
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 10000) : null;
    return fetch(path, {
      method: method || "GET", headers: headers, keepalive: !!keepalive,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctl ? ctl.signal : undefined, cache: "no-store"
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) { return { status: r.status, data: data }; });
    }).then(function (res) { if (timer) clearTimeout(timer); return res; },
      function (err) { if (timer) clearTimeout(timer); throw err; });
  }

  // ---------- аватар: игры читают его из общего ключа, а в облако он уходит как сохранение аккаунта ----------
  // AOW — чей это аватар на устройстве: чужой в свой аккаунт не забираем. Картинку-превью в облако не кладём
  var AK = "claudix-avatar-v1", AOW = "claudix-avatar-owner";
  function avaObj(str) { try { var o = JSON.parse(str || "null"); return o && typeof o === "object" && o.a && typeof o.a === "object" ? o : null; } catch (e) { return null; } }
  function avaOwn() { var r = []; for (var i = 0; i < arguments.length; i++) ((arguments[i] && arguments[i].own) || []).forEach(function (x) { if (typeof x === "string" && r.indexOf(x) < 0) r.push(x); }); return r; }
  function avaMine(user) { var w = lsGet(AOW) || ""; return w === "" || w === user; }
  // облако → устройство. true, если на устройстве нашлись вещи, которых в облаке не было
  function avaDown(user, str) {
    var c = avaObj(str), l = avaMine(user) ? avaObj(lsGet(AK)) : null; if (!c) return false; var own = avaOwn(c, l), o = { a: c.a, own: own };
    lsSet(saveKey("avatar", user), JSON.stringify(o)); if (l && l.img && JSON.stringify(l.a) === JSON.stringify(c.a)) o.img = l.img; lsSet(AK, JSON.stringify(o)); lsSet(AOW, user); return own.length > avaOwn(c).length;
  }
  // устройство → сохранение аккаунта
  function avaUp(user) { var l = avaMine(user) ? avaObj(lsGet(AK)) : null; if (!l) return false; lsSet(saveKey("avatar", user), JSON.stringify({ a: l.a, own: avaOwn(l, avaObj(lsGet(saveKey("avatar", user)))) })); lsSet(AOW, user); return true; }
  function avatarSaved() { var s = session(); if (!s) { lsDel(AOW); return Promise.resolve(); } lsSet(AOW, s.user); avaUp(s.user); lsSet(dirtyKey("avatar", s.user), "1"); return flush("avatar"); }

  // ---------- облачные сохранения ----------
  var base = {}, lastSent = {}, timers = {}, inflight = {}, enabled = false, conflictCb = null;
  // frozen: после покупки в игре страница сейчас перезапустится — старый прогресс из памяти игры не отправляем
  var frozen = false;

  function normalized(str) {
    // в лимонах поле t меняется на каждом автосейве, на сравнение оно не влияет
    try { var o = JSON.parse(str); delete o.t; return JSON.stringify(o); } catch (e) { return str; }
  }
  function flush(game, keepalive) {
    var s = session();
    if (!s || !enabled || frozen) return Promise.resolve();
    if (inflight[game]) return inflight[game];
    var raw = lsGet(saveKey(game, s.user));
    if (!raw) return Promise.resolve();
    if (lastSent[game] != null && normalized(raw) === normalized(lastSent[game])) { lsDel(dirtyKey(game, s.user)); return Promise.resolve(); }
    var p = api("/api/save/" + game, "PUT", { data: raw, base: base[game] || 0 }, keepalive).then(function (r) {
      if (r.status === 200) { base[game] = r.data.updated; lastSent[game] = raw; lsDel(dirtyKey(game, s.user)); }
      else if (game === "avatar" && r.status === 409) { base.avatar = 0; } // поменяли на другом устройстве: догонит при следующей сверке
      else if (r.status === 404) { lsDel(dirtyKey(game, s.user)); } // сервер ещё не знает такое сохранение
      else if (r.status === 409) { enabled = false; lsDel(dirtyKey(game, s.user)); if (conflictCb) conflictCb(); else banner(); }
      else if (r.status === 401) { enabled = false; }
    }).catch(function () { /* нет сети: останется «грязным», уйдёт при следующем заходе */ })
      .then(function () { inflight[game] = null; });
    inflight[game] = p;
    return p;
  }
  function banner() {
    if (document.getElementById("cx-conflict")) return;
    var d = document.createElement("div");
    d.id = "cx-conflict";
    d.setAttribute("role", "alert");
    d.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;padding:12px 14px;border-radius:12px;background:#1b1f2b;color:#fff;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.45);display:flex;gap:10px;align-items:center;justify-content:space-between";
    d.appendChild(document.createTextNode("Этот аккаунт играли на другом устройстве, там прогресс новее. Обнови страницу, чтобы взять его."));
    var b = document.createElement("button");
    b.textContent = "Обновить";
    b.style.cssText = "flex:none;border:0;border-radius:9px;padding:9px 14px;font:700 14px system-ui,sans-serif;background:#ffd23f;color:#1b1f2b";
    b.onclick = function () { location.reload(); };
    d.appendChild(b);
    document.body.appendChild(d);
  }
  function push(game) {
    var s = session();
    if (!s || !GAMES[game] || frozen) return;
    lsSet(dirtyKey(game, s.user), "1");
    if (timers[game] || !enabled) return;
    timers[game] = setTimeout(function () { timers[game] = null; flush(game); }, FLUSH_MS);
  }
  function flushAll(keepalive) {
    Object.keys(GAMES).forEach(function (g) { if (timers[g]) { clearTimeout(timers[g]); timers[g] = null; } flush(g, keepalive); });
  }

  function pullAll() {
    var s = session();
    if (!s) return Promise.resolve(false);
    return api("/api/saves").then(function (r) {
      if (r.status === 401) { clearSession(); return false; }
      if (r.status !== 200) return false;
      var cloud = r.data || {}, jobs = [];
      enabled = true;
      Object.keys(GAMES).forEach(function (g) {
        if (g === "avatar" && !cloud[g] && !lsGet(saveKey(g, s.user))) avaUp(s.user);
        var c = cloud[g], key = saveKey(g, s.user), local = lsGet(key), dirty = lsGet(dirtyKey(g, s.user)) === "1";
        if (c) {
          base[g] = c.updated; lastSent[g] = c.data;
          if (dirty && local && !frozen) jobs.push(flush(g));
          else { lsSet(key, c.data); lsDel(dirtyKey(g, s.user)); if (g === "avatar" && avaDown(s.user, c.data)) jobs.push(flush(g)); }
        } else {
          base[g] = 0; lastSent[g] = null;
          if (local) jobs.push(flush(g));
        }
      });
      return Promise.all(jobs).then(function () { return true; });
    }).catch(function () { return false; });
  }

  function ready(cb) {
    var done = false;
    function go() { if (done) return; done = true; cb(); }
    if (!session()) { go(); return; }
    // без интернета не ждём сервер: играем сразу, прогресс уйдёт в облако позже
    if (navigator.onLine === false) { go(); return; }
    pullAll().then(go, go);
    setTimeout(function () { if (!done) { enabled = false; go(); } }, 6000);
  }

  // ---------- аккаунт ----------
  function clearSession() { lsDel(SES); enabled = false; }
  function startSession(res) {
    lsSet(SES, JSON.stringify({ user: res.user, name: res.name, token: res.token }));
  }
  function guestSaves() {
    var out = {};
    Object.keys(GAMES).forEach(function (g) { var v = lsGet(saveKey(g, "")); if (v && g === "avatar") { var o = avaMine("") ? avaObj(v) : null; v = o ? JSON.stringify({ a: o.a, own: avaOwn(o) }) : null; } if (v) out[g] = v; });
    return out;
  }
  function authCall(path, name, password, extra) {
    var body = { name: name, password: password };
    if (extra) for (var k in extra) body[k] = extra[k];
    return api(path, "POST", body).then(function (r) {
      if (r.status === 200) { startSession(r.data); return pullAll().then(function () { return { ok: true, name: r.data.name }; }); }
      return { ok: false, code: (r.data && r.data.error) || "server", status: r.status };
    }, function () { return { ok: false, code: "network", status: 0 }; });
  }
  function nameFree(name) {
    return api("/api/name?n=" + encodeURIComponent(name)).then(function (r) { return r.status === 200 ? r.data : null; }, function () { return null; });
  }
  function validate() {
    if (!session()) return Promise.resolve(false);
    return api("/api/me").then(function (r) {
      if (r.status === 401) { clearSession(); return false; }
      return r.status === 200;
    }, function () { return true; }); // нет сети: остаёмся «вошедшими»
  }
  function top(game) {
    return api("/api/top/" + game).then(function (r) { return r.status === 200 ? r.data : null; }, function () { return null; });
  }
  function logout() {
    var s = session();
    var done = s ? Promise.all(Object.keys(GAMES).map(function (g) { return flush(g); })) : Promise.resolve();
    return done.then(function () { return s ? api("/api/logout", "POST", {}).catch(function () { }) : null; }).then(function () {
      if (s) Object.keys(GAMES).forEach(function (g) { if (lsGet(dirtyKey(g, s.user)) !== "1") lsDel(saveKey(g, s.user)); });
      clearSession();
    });
  }
  function deleteAccount(password) {
    var s = session();
    return api("/api/delete", "POST", { password: password }).then(function (r) {
      if (r.status === 200 && s) {
        Object.keys(GAMES).forEach(function (g) { lsDel(saveKey(g, s.user)); lsDel(dirtyKey(g, s.user)); });
        clearSession();
        return { ok: true };
      }
      return { ok: false, code: (r.data && r.data.error) || "server" };
    }, function () { return { ok: false, code: "network" }; });
  }

  // ---------- офлайн: играем без сети, а когда сеть вернулась — досылаем прогресс ----------
  var syncing = false;
  function pill(text, ok) {
    if (!document.body) return;
    var d = document.getElementById("cx-net");
    if (!text) { if (d) d.remove(); return; }
    if (!d) {
      d = document.createElement("div"); d.id = "cx-net"; d.setAttribute("role", "status");
      d.style.cssText = "position:fixed;left:50%;top:calc(6px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:99998;padding:5px 12px;border-radius:999px;font:600 12px/1.3 system-ui,sans-serif;pointer-events:none;box-shadow:0 4px 14px rgba(0,0,0,.35);max-width:calc(100vw - 32px);text-align:center";
      document.body.appendChild(d);
    }
    d.style.background = ok ? "#18915a" : "#2a2f3d"; d.style.color = "#fff";
    d.textContent = window.TR ? window.TR(text) : text;
  }
  function anyDirty() { var s = session(); return !!s && Object.keys(GAMES).some(function (g) { return lsGet(dirtyKey(g, s.user)) === "1"; }); }
  function resync() {
    var s = session();
    if (!s || syncing || navigator.onLine === false) return;
    var had = anyDirty();
    if (enabled && !had) return;
    syncing = true;
    pullAll().then(function (okk) {
      syncing = false;
      if (okk && had && !anyDirty()) { pill("Прогресс сохранён в облако", true); setTimeout(function () { pill(""); }, 2500); }
    });
  }
  function netState() {
    var s = session();
    if (navigator.onLine === false) pill(s ? "Без интернета · прогресс сохранится, когда сеть вернётся" : "Без интернета");
    else { pill(""); resync(); }
  }
  window.addEventListener("online", netState);
  window.addEventListener("offline", netState);
  setInterval(function () { if (!enabled || anyDirty()) resync(); }, 20000);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { if (navigator.onLine === false) netState(); });
  else if (navigator.onLine === false) netState();
  // офлайн-режим: страницы и скрипты хранятся на устройстве (sw.js)
  // в приложении игры уже лежат внутри, сервис-воркер не нужен
  if ("serviceWorker" in navigator && location.protocol !== "file:" && !window.CLAUDIX_APP) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () { /* без офлайна */ }); });
  }

  document.addEventListener("visibilitychange", function () { if (document.hidden) flushAll(true); });
  window.addEventListener("pagehide", function () { flushAll(true); });

  // Вибрация: в приложении — родной отклик айфона (expo-haptics), на Android-сайте — navigator.vibrate.
  // kind: light | medium | heavy | success | warning. Выключается: localStorage "claudix-haptics" = "off".
  var buzzAt = {};
  function buzz(kind) {
    kind = kind || "light";
    try { if (localStorage.getItem("claudix-haptics") === "off") return; } catch (e) {}
    var now = Date.now(); if (now - (buzzAt[kind] || 0) < 45) return; buzzAt[kind] = now;
    try {
      if (window.ReactNativeWebView) { window.ReactNativeWebView.postMessage(JSON.stringify({ type: "haptic", kind: kind })); return; }
      if (navigator.vibrate) navigator.vibrate({ light: 8, medium: 15, heavy: 30, success: [12, 60, 12], warning: [25, 50, 25] }[kind] || 10);
    } catch (e) { /* без вибрации */ }
  }

  // ---------- сторож звука ----------
  // Телефон глушит звук после звонка, блокировки экрана, сворачивания и не возвращает его сам; айфон ещё и не даёт включить звук, пока палец не отпущен.
  // ctx — AudioContext; o.on() — нужен ли сейчас звук; o.tap — узел, где слушать поломку; o.broken() — собрать звук заново
  var quiet = null;
  function sound(ctx, o) {
    o = o || {}; var want = o.on || function () { return true; }, off = false, last = -1, stuck = 0, bad = 0, an = null, buf = null, evs = ["touchstart", "touchend", "pointerdown", "pointerup", "click", "keydown"];
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* старый браузер */ }
    function wake() {
      if (off || document.hidden || ctx.state === "closed" || !want()) return;
      if (ctx.state !== "running") { try { var p = ctx.resume(); if (p && p.catch) p.catch(function () { /* ждём касания */ }); } catch (e) { /* ждём касания */ } }
    }
    function touch(e) {
      wake();
      // айфоны до iOS 17: тихий ролик держит звук игры включённым даже при выключенном звонке
      if (!quiet && !navigator.audioSession && /iP(hone|ad|od)|Mac/.test(navigator.platform || "") && navigator.maxTouchPoints > 1 && e.type !== "touchstart" && e.type !== "pointerdown") {
        try { quiet = document.createElement("audio"); quiet.loop = true; quiet.setAttribute("playsinline", ""); quiet.src = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA=="; var p = quiet.play(); if (p && p.catch) p.catch(function () { quiet = null; }); } catch (x) { quiet = null; }
      }
    }
    function vis() { if (off || ctx.state === "closed") return; if (document.hidden) { try { ctx.suspend(); } catch (e) { /* ничего */ } if (quiet) quiet.pause(); } else { if (quiet) { var p = quiet.play(); if (p && p.catch) p.catch(function () { /* до касания */ }); } wake(); setTimeout(wake, 350); setTimeout(wake, 1500); } }
    evs.forEach(function (n) { window.addEventListener(n, touch, { capture: true, passive: true }); });
    document.addEventListener("visibilitychange", vis); window.addEventListener("pageshow", vis); window.addEventListener("focus", vis);
    ctx.onstatechange = function () { if (ctx.state === "interrupted" || ctx.state === "suspended") setTimeout(wake, 400); };
    if (o.tap && ctx.createAnalyser) { try { an = ctx.createAnalyser(); an.fftSize = 256; o.tap.connect(an); buf = an.getFloatTimeDomainData ? new Float32Array(256) : null; } catch (e) { an = null; } }
    // раз в секунду смотрим: часы звука идут? в звуке нет «мусора», от которого он молчит навсегда?
    var timer = setInterval(function () {
      if (off || document.hidden || ctx.state === "closed" || !want()) { stuck = 0; last = -1; return; }
      if (ctx.state !== "running") { wake(); return; }
      if (ctx.currentTime === last) { stuck++; if (stuck === 2) { try { ctx.suspend().then(wake, wake); } catch (e) { /* ничего */ } } else if (stuck > 5) return dead(); } else stuck = 0; last = ctx.currentTime;
      if (an && buf) { an.getFloatTimeDomainData(buf); if (buf[0] !== buf[0] || Math.abs(buf[0]) > 1e6) { if (++bad > 1) dead(); } else bad = 0; }
    }, 1000);
    function stop() { off = true; clearInterval(timer); evs.forEach(function (n) { window.removeEventListener(n, touch, { capture: true }); }); document.removeEventListener("visibilitychange", vis); window.removeEventListener("pageshow", vis); window.removeEventListener("focus", vis); ctx.onstatechange = null; }
    function dead() { if (off) return; stop(); try { ctx.close(); } catch (e) { /* уже закрыт */ } if (o.broken) o.broken(); }
    wake(); return { wake: wake, stop: stop, dead: dead };
  }

  // ---------- пасхалки: игры прячут друг друга друг в друге ----------
  var EGGS = ["gavan-cola", "gavan-liga", "viraj-cola", "liga-gavan", "nitro-lemon", "lemon-cola"], EKEY = "claudix-eggs-v1";
  function eggs() { var a = []; try { a = JSON.parse(localStorage.getItem(EKEY) || "[]"); } catch (e) { a = []; } return Array.isArray(a) ? a.filter(function (k, i) { return EGGS.indexOf(k) >= 0 && a.indexOf(k) === i; }) : []; }
  function egg(id) {
    var a = eggs(); if (EGGS.indexOf(id) < 0 || a.indexOf(id) >= 0) return false; a.push(id); try { localStorage.setItem(EKEY, JSON.stringify(a)); } catch (e) { return false; }
    var t = window.TR || function (s) { return s; }, d = document.createElement("div"); d.setAttribute("role", "status"); d.style.cssText = "position:fixed;z-index:9999;left:50%;top:calc(64px + env(safe-area-inset-top,0px));transform:translateX(-50%);padding:10px 18px;border-radius:14px;background:#ffd23f;color:#2a1c00;font:700 16px/1.25 system-ui,Arial,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.35);pointer-events:none;transition:opacity .4s;max-width:86vw";
    d.textContent = a.length === EGGS.length ? t("Все пасхалки найдены! Ты легенда Claudix") : t("Пасхалка найдена!") + " " + a.length + " / " + EGGS.length; document.body.appendChild(d); setTimeout(function () { d.style.opacity = 0; }, 3600); setTimeout(function () { d.remove(); }, 4100); return true;
  }

  // ---------- друзья: общие запросы и уведомление сверху о новой заявке ----------
  function call(path, method, body) { return api(path, method, body).then(function (r) { var d = r.data || {}; d.ok = r.status === 200; d.status = r.status; if (!d.ok) d.code = d.error || "server"; return d; }, function () { return { ok: false, code: "network", status: 0 }; }); }
  var friends = {
    list: function () { return call("/api/friends"); }, fresh: function () { return call("/api/friends/new"); }, blocked: function () { return call("/api/friends/blocked"); },
    act: function (what, who) { return call("/api/friends/" + what, "POST", { name: who }).then(function (d) { if (d.ok) document.dispatchEvent(new CustomEvent("cx-friends")); return d; }); }
  };
  var FKEY = "cx-fr-seen", frBox = null, frTimer = null;
  function frSeen(k) { var a = []; try { a = JSON.parse(lsGet(FKEY) || "[]"); } catch (e) { a = []; } if (!Array.isArray(a)) a = []; if (k) { a.push(k); lsSet(FKEY, JSON.stringify(a.slice(-60))); } return a; }
  function frToast(f) {
    if (frBox) return; var t = window.TR || function (q) { return q; }, home = /^\/(index\.html)?$/.test(location.pathname), d = frBox = document.createElement("div"); d.id = "cxFr"; d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;z-index:9998;left:50%;top:calc(" + (home ? 10 : 56) + "px + env(safe-area-inset-top,0px));transform:translate(-50%,-140%);display:flex;align-items:center;gap:8px;max-width:min(460px,calc(100vw - 20px));padding:8px 8px 8px 16px;border-radius:18px;background:#14264a;color:#fff;font:600 15px/1.25 system-ui,Arial,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45);transition:transform .35s cubic-bezier(.2,1.2,.4,1)";
    var x = document.createElement("span"), b = document.createElement("b"); x.style.cssText = "min-width:0;overflow-wrap:anywhere"; b.textContent = f.n; x.appendChild(b); x.appendChild(document.createTextNode(" " + t("хочет дружить"))); d.appendChild(x);
    function close() { if (!frBox) return; frBox = null; d.style.transform = "translate(-50%,-160%)"; setTimeout(function () { d.remove(); }, 380); }
    function btn(txt, bg, c, what) { var q = document.createElement("button"); q.type = "button"; q.textContent = t(txt); q.style.cssText = "flex:none;min-height:44px;padding:0 14px;border:0;border-radius:12px;cursor:pointer;font:700 14px system-ui,Arial,sans-serif;background:" + bg + ";color:" + c; q.addEventListener("click", function (e) { e.stopPropagation(); close(); friends.act(what, f.u); }); q.addEventListener("pointerdown", function (e) { e.stopPropagation(); }); d.appendChild(q); }
    btn("Принять", "#6dffa0", "#06301a", "accept"); btn("Нет", "rgba(255,255,255,.16)", "#fff", "remove");
    document.body.appendChild(d); requestAnimationFrame(function () { requestAnimationFrame(function () { d.style.transform = "translate(-50%,0)"; }); }); frSeen(f.u + ":" + f.t); buzz("light"); setTimeout(close, home ? 14000 : 9000);
  }
  function frCheck() { if (!session() || document.hidden || navigator.onLine === false) return; friends.fresh().then(function (d) { if (!d.ok) return; document.dispatchEvent(new CustomEvent("cx-friends-new", { detail: d.list })); var seen = frSeen(), f = d.list.filter(function (q) { return seen.indexOf(q.u + ":" + q.t) < 0; })[0]; if (f) frToast(f); }); }
  if (!window.CLAUDIX_NOFR) { setTimeout(frCheck, 3500); frTimer = setInterval(frCheck, 90000); document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(frCheck, 1500); }); }

  // ---------- Трейд Деда Мороза: сервер меняет сохранения, поэтому сначала досылаем свои, потом забираем новые ----------
  function trade(from, to, n) {
    Object.keys(timers).forEach(function (g) { if (timers[g]) { clearTimeout(timers[g]); timers[g] = null; } });
    return Promise.all([from, to].map(function (g) { return GAMES[g] ? flush(g) : null; })).then(function () { return call("/api/trade", "POST", { from: from, to: to, n: n }); }).then(function (d) { return pullAll().then(function () { return d; }); });
  }

  window.Claudix = {
    friends: friends, friendsCheck: frCheck, trade: trade, tradeInfo: function () { return call("/api/trade"); }, tradeGift: function () { return Promise.all(["liga", "viraj", "nitro"].map(function (g) { return flush(g); })).then(function () { return call("/api/trade/gift", "POST", window.CLAUDIX_APP ? { no: "gavan" } : {}); }).then(function (d) { return pullAll().then(function () { return d; }); }); },
    rename: function (name) { return call("/api/rename", "POST", { name: name }).then(function (d) { var s = session(); if (d.ok && s) { s.name = d.name; lsSet(SES, JSON.stringify(s)); } return d; }); },
    newPassword: function (old, pw) { return call("/api/password", "POST", { old: old, password: pw }).then(function (d) { if (d.ok) startSession(d); return d; }); },
    egg: egg, eggs: eggs, EGGS: EGGS.length,
    buzz: buzz, sound: sound, api: api,
    session: session, saveKey: saveKey, GAMES: GAMES,
    ready: ready, avatarSaved: avatarSaved, pullAll: pullAll, push: push, flushAll: flushAll,
    register: function (name, pw, withGuest, email) { var x = withGuest ? { saves: guestSaves() } : {}; if (email) x.email = email; return authCall("/api/register", name, pw, x); },
    // почта и восстановление пароля
    me: function () { return api("/api/me").then(function (r) { return r.status === 200 ? r.data : null; }, function () { return null; }); },
    setEmail: function (email, pw) { return api("/api/email", "POST", { email: email || "", password: pw }).then(function (r) { return r.status === 200 ? { ok: true, email: r.data.email } : { ok: false, code: (r.data && r.data.error) || "server" }; }, function () { return { ok: false, code: "network" }; }); },
    forgot: function (who) { return api("/api/forgot", "POST", { who: who }).then(function (r) { return r.status === 200 ? { ok: true } : { ok: false, code: (r.data && r.data.error) || "server" }; }, function () { return { ok: false, code: "network" }; }); },
    resetPassword: function (token, pw) { return api("/api/reset", "POST", { token: token, password: pw }).then(function (r) { return r.status === 200 ? { ok: true, name: r.data.name } : { ok: false, code: (r.data && r.data.error) || "server" }; }, function () { return { ok: false, code: "network" }; }); },
    login: function (name, pw) { return authCall("/api/login", name, pw); },
    top: top, logout: logout, deleteAccount: deleteAccount, nameFree: nameFree, validate: validate,
    onConflict: function (fn) { conflictCb = fn; },
    // Claudix Токены: кошелёк, цены магазина и покупка (списывает и выдаёт сервер)
    wallet: function () { return api("/api/wallet").then(function (r) { return r.status === 200 ? r.data : null; }, function () { return null; }); },
    // o.freeze: покупка из запущенной игры — после неё страница перезагрузится
    buy: function (item, o) {
      // сначала досылаем несохранённый прогресс, чтобы покупка легла поверх свежего сохранения
      var s = session();
      var jobs = s ? Object.keys(GAMES).map(function (g) { if (timers[g]) { clearTimeout(timers[g]); timers[g] = null; } return lsGet(dirtyKey(g, s.user)) === "1" ? flush(g) : null; }) : [];
      return Promise.all(jobs).then(function () { if (o && o.freeze) frozen = true; return api("/api/shop/buy", "POST", { item: item }); }).then(function (r) {
        if (r.status !== 200) { frozen = false; return { ok: false, code: (r.data && r.data.error) || "server" }; }
        return pullAll().then(function () { return { ok: true, tokens: r.data.tokens }; });
      }, function () { frozen = false; return { ok: false, code: "network" }; });
    }
  };
})();
