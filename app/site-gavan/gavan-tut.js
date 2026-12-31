// Ржавая Гавань: обучение для новичка. Шаг засчитывается, когда ты сам его сделал: прошёлся, сел в машину, открыл «Задачи».
// Включается само в первый раз, повторить можно кнопкой «Обучение» (на телефоне она в «Ещё»).
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  if (G.VR) return null;
  var $ = G.$, TR = G.TR, KEY = "gavan-tut-v1", APP = window.CX_APP === "gavan", FORCE = !!window.__GV_TUT__, T = null, box = null, hi = null, hand = null;
  var coarse = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  function seen() { try { return !!localStorage.getItem(KEY); } catch (e) { return true; } }
  function mark() { try { localStorage.setItem(KEY, "1"); } catch (e) { /* ничего */ } }
  function room() { try { return !!sessionStorage.getItem("gavan-net"); } catch (e) { return false; } }
  // нужно ли показать само: только тому, кто ещё ничего не прошёл и не в комнате с друзьями
  function need() { return (!G.TEST || FORCE) && !seen() && !room() && !G.STORY.n; }

  var st = document.createElement("style"); st.textContent = [
    "#gvT { position: fixed; z-index: 5; left: 50%; top: calc(64px + env(safe-area-inset-top, 0px)); transform: translateX(-50%); width: min(400px, calc(100vw - 32px)); box-sizing: border-box; padding: 10px 14px 12px; border-radius: 16px; background: rgba(12,14,19,.93); border: 2px solid #ffd23f; color: var(--fg); box-shadow: 0 10px 34px rgba(0,0,0,.5); pointer-events: none; } #gvT button { pointer-events: auto; }",
    "#gvT[hidden] { display: none; } #gvT small { white-space: nowrap; display: flex; justify-content: space-between; align-items: center; color: #ffd23f; font: 700 .9rem var(--font); letter-spacing: .04em; } #gvT p { margin: 4px 0 0; font: 600 1.16rem/1.3 var(--font); }",
    "#gvT .x { all: unset; pointer-events: auto; cursor: pointer; padding: 8px 2px 8px 8px; margin: -8px -4px -8px 0; color: var(--dim); font: 600 .95rem var(--font); text-decoration: underline; touch-action: manipulation; } #gvT .x:focus-visible { outline: 2px solid var(--neon); }",
    "#gvT .pr { height: 5px; margin-top: 9px; border-radius: 3px; background: rgba(255,255,255,.14); overflow: hidden; } #gvT .pr i { display: block; height: 100%; width: 0; background: #ffd23f; transition: width .2s; } #gvT .pr[hidden] { display: none; } #gvT .acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; } #gvT .acts:empty { display: none; } #gvT.ok { border-color: #39ff88; } #gvT.ok small { color: #39ff88; }",
    ".tutHi { box-shadow: 0 0 0 3px #ffd23f, 0 0 22px 6px rgba(255,210,63,.55) !important; animation: gvTut 1s ease-in-out infinite alternate; } #dStars.tutHi { border-radius: 8px; } @keyframes gvTut { from { filter: brightness(1); } to { filter: brightness(1.45); } }",
    "#gvTh { position: fixed; z-index: 6; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; background: rgba(255,210,63,.55); border: 3px solid #fff; box-shadow: 0 0 20px rgba(255,210,63,.8); pointer-events: none; animation: gvTh 1.7s ease-in-out infinite; } #gvTh[hidden] { display: none; } #gvTh.up { animation-name: gvThU; }",
    "@keyframes gvTh { 0%, 100% { transform: translateX(-60px); opacity: 0; } 20%, 80% { opacity: 1; } 90% { transform: translateX(60px); opacity: 0; } } @keyframes gvThU { 0%, 100% { transform: none; opacity: 0; } 20%, 80% { opacity: 1; } 60%, 90% { transform: translateY(-42px); } }",
    "@media (max-height: 460px) { #gvT { top: calc(56px + env(safe-area-inset-top, 0px)); width: min(340px, calc(100vw - 32px)); padding: 7px 12px 9px; } #gvT p { font-size: 1.04rem; } #gvT .acts { margin-top: 7px; } } @media (max-width: 560px) { #gvT { top: calc(134px + env(safe-area-inset-top, 0px)); left: 12px; transform: none; width: calc(100vw - 142px); min-width: 236px; } }",
    "body.tut #note, body.tut #nextBox, body.gvintro #gvT, body.gvmenu #gvT, body.cine #gvT, body.photo #gvT, body.gvintro #gvTh, body.cine #gvTh { display: none !important; }",
    "@media (prefers-reduced-motion: reduce) { .tutHi, #gvTh { animation: none; } }"].join("\n"); document.head.appendChild(st);

  function light(el) { if (hi === el) return; if (hi) hi.classList.remove("tutHi"); hi = el || null; if (hi) hi.classList.add("tutHi"); }
  // «палец» показывает, что и где вести
  function finger(el, up) { if (!hand) { hand = document.createElement("div"); hand.id = "gvTh"; document.body.appendChild(hand); } if (!coarse || !el) { hand.hidden = true; return; } var x = innerWidth * 0.68, y = innerHeight * 0.45; if (el !== true) { var r = el.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; } hand.style.left = x + "px"; hand.style.top = y + "px"; hand.className = up ? "up" : ""; hand.hidden = false; }
  function foot() { return G.me && G.me.mode === "foot"; }
  function inCar() { return G.me && G.me.mode === "car"; }
  function open(id) { return !$(id).hidden; }

  // t — что сказать (палец / клавиатура), hi — что подсветить, s — старт шага, f — каждый кадр: true, когда сделано
  var ST = {
    walk: { t: ["Это ты! Веди пальцем по кругу слева, чтобы идти.", "Это ты! Ходи клавишами W, A, S, D."], hi: function () { return coarse ? $("joy") : null; }, fg: function () { finger($("joy"), true); }, s: function (o) { o.x = G.me.x; o.z = G.me.z; o.d = 0; }, f: function (o) { var d = Math.hypot(G.me.x - o.x, G.me.z - o.z); o.x = G.me.x; o.z = G.me.z; if (foot() && d < 1) o.d += d; o.k = o.d / 5; return o.d > 5; } },
    look: { t: ["Теперь осмотрись: веди пальцем по правой половине экрана.", "Теперь осмотрись: нажми на экран и води мышкой."], fg: function () { finger(true); }, s: function (o) { o.y = G.CF.yaw; o.d = 0; }, f: function (o) { var a = Math.abs(G.angD(G.CF.yaw, o.y)); o.y = G.CF.yaw; if (G.CF.manT > 0) o.d += a; o.k = o.d / 0.8; return o.d > 0.8; } },
    sit: { t: ["Это твоя машина. Иди по стрелке к ней и нажми «Сесть».", "Это твоя машина. Иди по стрелке к ней и нажми E."], hi: function () { var u = $("fUse"); return u.hidden || u.dataset.l !== "Сесть" ? null : u; }, s: function () { G.navSet(G.car.x, G.car.z, 2.4, 0xffd23f); }, f: function () { return inCar(); }, e: function () { G.navSet(null); } },
    drive: { t: ["Держи «Газ», а круг слева поворачивает. Прокатись немного!", "Поехали! W — газ, S — тормоз, A и D — поворот."], hi: function () { return coarse ? $("dGas") : null; }, s: function (o) { o.x = G.car.x; o.z = G.car.z; o.d = 0; }, f: function (o) { if (!inCar()) return false; var d = Math.hypot(G.car.x - o.x, G.car.z - o.z); o.x = G.car.x; o.z = G.car.z; if (d < 4) o.d += d; o.k = o.d / 45; return o.d > 45; } },
    exit: { t: ["Супер! Теперь остановись «Тормозом» и нажми «Выйти».", "Супер! Теперь остановись клавишей S и нажми E, чтобы выйти."], hi: function () { return coarse ? (Math.hypot(G.car.vx, G.car.vz) > 2.5 ? $("dBrake") : $("dExit")) : null; }, f: function () { return foot(); } },
    task: { t: ["«Задачи» — здесь сюжет. Открой и посмотри, какой квест следующий, потом закрой."], hi: function () { return $("bTask"); }, f: function (o) { if (open("dWork")) o.op = true; return !!o.op && !open("dWork"); } },
    city: { get t() { return G.phone && G.phone.has() ? ["Это твой телефон! «Подкинь» — работа, «Город» — магазины и дом. Загляни и закрой."] : G.phone && G.phone.news() ? ["«Газета» — объявления: работа, магазины и жильё. Загляни и закрой."] : this.t0; }, t0: ["«Город» — подработки, магазины, квартиры и заказы деда. Загляни и закрой."], hi: function () { return $("bWork"); }, f: function (o) { var q = open("dWork") || !!(G.phone && G.phone.on()); if (q) o.op = true; return !!o.op && !q; } },
    cops: { t: ["Это звёзды розыска. Горят — тебя ищет полиция. Уезжай подальше и прячься, пока не погаснут."], hi: function () { return $("dStars"); }, ok: true },
    menu: { t: ["Кнопка «Меню» вернёт на главный экран. Деньги и пройденные квесты сохраняются сами."], hi: function () { return $("bMenu"); }, ok: true }
  };
  function say(q) { return TR(q.t[coarse ? 0 : q.t.length - 1]); }
  function btn(t, f, on) { var b = document.createElement("button"); b.type = "button"; b.className = "btn" + (on ? " on" : ""); b.textContent = TR(t); b.addEventListener("click", f); box.querySelector(".acts").appendChild(b); return b; }
  function make() {
    if (box) return; box = document.createElement("div"); box.id = "gvT"; box.setAttribute("role", "status"); box.innerHTML = "<small><span></span><button class='x' type='button'></button></small><p></p><div class='pr'><i></i></div><div class='acts'></div>"; box.querySelector(".x").textContent = TR("Пропустить"); box.querySelector(".x").addEventListener("click", function () { stop(false); }); document.body.appendChild(box);
  }
  function show() {
    var q = ST[T.L[T.i]]; T.o = {}; T.ok = 0; box.classList.remove("ok"); box.querySelector("small span").textContent = TR("Обучение") + " " + (T.i + 1) + " / " + T.L.length; box.querySelector("p").textContent = say(q); box.querySelector(".acts").innerHTML = ""; box.querySelector(".pr").hidden = !!q.ok || !/walk|look|drive/.test(T.L[T.i]); box.querySelector(".pr i").style.width = "0"; finger(null); if (q.ok) btn("Понятно", next, true); if (q.s) q.s(T.o); T.fg = 0.6;
  }
  function next() { var q = ST[T.L[T.i]]; if (q.e) q.e(); light(null); finger(null); T.i++; if (T.i < T.L.length) show(); else finish(); }
  function finish() {
    T.end = true; mark(); try { localStorage.setItem("gavan-tut-done", "1"); } catch (e) { /* ничего */ } box.classList.add("ok"); box.querySelector("small span").textContent = TR("Готово!"); box.querySelector(".x").hidden = true; box.querySelector(".pr").hidden = true; box.querySelector(".acts").innerHTML = ""; var story = !G.OPEN && G.STORY.n < G.QN;
    box.querySelector("p").textContent = TR(!story ? "Теперь ты знаешь всё, что нужно. Город твой!" : G.STORY.n ? "Теперь ты знаешь всё, что нужно. Следующий квест ждёт в «Задачах»." : "Теперь ты знаешь всё, что нужно. Начнём первый квест?");
    if (story && !G.STORY.n) { btn("Начать квест", function () { stop(true, true); }, true); btn("Погулять", function () { stop(true); }); } else btn("Играть", function () { stop(true); }, true);
  }
  // done — прошёл до конца, go — сразу начать первый квест. Пропустил в первый раз — сюжет всё равно предложит себя сам
  function stop(done, go) {
    if (!T) return; var t = T, q = ST[t.L[t.i]]; if (q && q.e && !t.end) q.e(); T = null; mark(); light(null); finger(null); document.body.classList.remove("tut"); box.hidden = true; box.querySelector(".x").hidden = false;
    if (go) { G.STORY.seen = 1; G.saveSave(); G.storyStart(0, 0, true); } else if (t.cb) t.cb(done); else if (t.auto && !G.OPEN && !G.STORY.n) { G.toast(TR(done ? "Первый квест ждёт в «Задачах»" : "Сюжет ждёт в «Задачах»"), "good"); G.nextRoute(); }
  }
  function start(cb, auto) {
    if (T || !G.me || !G.car) return false; make(); if (G.closeWork) G.closeWork(); var car = inCar(), ride = car ? ["drive", "exit", "walk", "look"] : ["walk", "look", "sit", "drive", "exit"];
    T = { L: ride.concat(G.OPEN ? ["city", "cops", "menu"] : ["task", "city", "cops", "menu"]), i: 0, o: {}, cb: typeof cb === "function" ? cb : null, auto: !!auto }; document.body.classList.add("tut"); box.hidden = false; show(); return true;
  }
  var wait = 0;
  function step(dt) {
    if (!T) { // само: в приложении, как только вышел из автобуса и стоишь в городе
      if (!APP || (wait -= dt) > 0) return; wait = 0.7; if (need() && !G.menu && !G.STO && !G.JOB && !G.ORD && !G.ROOM && (foot() || inCar()) && !(G.intro && G.intro.on && G.intro.on())) start(null, true); return;
    }
    if (T.end) return; if (G.STO || G.JOB || G.ORD || G.ROOM) { stop(true); return; } // занялся делом — дальше разберётся
    var q = ST[T.L[T.i]]; if (T.ok) { if ((T.ok -= dt) <= 0) next(); return; }
    if (/walk|look/.test(T.L[T.i]) && inCar()) { next(); return; }
    light(G.menu ? null : q.hi ? q.hi() : null); if (T.fg > 0 && (T.fg -= dt) <= 0 && q.fg) q.fg(); if (hand && G.menu) hand.hidden = true;
    if (q.f) { var d = q.f(T.o); if (T.o.k != null) box.querySelector(".pr i").style.width = Math.min(100, T.o.k * 100) + "%"; if (d) { box.classList.add("ok"); light(null); finger(null); T.ok = 0.55; if (window.Claudix && Claudix.buzz) Claudix.buzz("light"); } }
  }
  var b0 = document.createElement("button"); b0.type = "button"; b0.className = "btn"; b0.id = "bTut"; b0.textContent = TR("Обучение"); b0.addEventListener("click", function () { if (G.menu || T) return; if (G.STO || G.JOB || G.ORD || G.ROOM) { G.toast(TR("Сначала закончи то, что начал"), "bad"); return; } document.body.classList.remove("more"); $("bMore").classList.remove("on"); start(null, false); }); $("bGfx").parentNode.insertBefore(b0, $("bGfx"));
  G.tut = { need: need, start: start, stop: stop, on: function () { return !!T; }, get T() { return T; } };
  return { step: step };
});
