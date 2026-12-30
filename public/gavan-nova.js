// Ржавая Гавань: музыка погони, новогодний салют и Критик у автовокзала.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  if (G.VR) return null;
  var $ = G.$, TR = G.TR, THREE = window.THREE;
  function busy() { return G.intro && G.intro.on && G.intro.on() || G.menuOn && G.menuOn() && G.menuDbg && G.menuDbg.M; }
  function now() { return window.__GV_NOW__ ? new Date(window.__GV_NOW__) : new Date(); }

  // ================= ПОГОНЯ =================
  // обе петли идут вместе, меняется только громкость: так музыка злеет точно в такт
  var LOOP = 13.5689, C = { ac: null, buf: null, load: false, src: null, g: null, off: 0 };
  function load() {
    if (C.load || !window.CX_CHASE) return; C.load = true; var ac = C.ac;
    Promise.all(window.CX_CHASE.map(function (b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Promise(function (ok, no) { var p = ac.decodeAudioData(u.buffer, ok, no); if (p && p.catch) p.catch(no); }); })).then(function (L) { if (C.ac === ac) C.buf = L; }, function (e) { console.warn("музыка погони", e); });
  }
  function play() { var t = C.ac.currentTime + 0.03; C.g = []; C.src = C.buf.map(function (b) { var s = C.ac.createBufferSource(), g = C.ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.06; s.loopEnd = 0.06 + LOOP; g.gain.value = 0; s.connect(g); g.connect(C.ac.destination); s.start(t, 0.06); C.g.push(g); return s; }); }
  function halt() { if (C.src) C.src.forEach(function (s) { try { s.stop(); } catch (e) { /* уже */ } s.disconnect(); }); C.src = C.g = null; }
  function chase(dt) {
    var A = G.AU; if (!A || !A.ac) return; if (C.ac !== A.ac) { halt(); C.ac = A.ac; C.buf = null; C.load = false; }
    var st = G.W.stars, off = G.radio && G.radio.R.st < 0, ears = !G.radio || !G.phone || G.radio.inCar() || G.radio.ear(), on = st > 0 && ears && !(G.W.arrested > 0) && !busy() && !off; // играет радио: в машине само, пешком в наушниках; // выключил радио — значит, хочет тишины
    if (st > 0) load(); if (on && C.buf && !C.src) play(); G.chase = !!(on && C.src); if (!C.src) return;
    var v = !on ? 0 : (G.STO && document.body.classList.contains("cine") ? 0.05 : G.menu ? 0.09 : 0.2), hot = st >= 3 ? 1 : 0, t = C.ac.currentTime; C.g[0].gain.setTargetAtTime(v * (1 - hot), t, on ? 0.12 : 0.55); C.g[1].gain.setTargetAtTime(v * hot, t, on ? 0.12 : 0.55);
    C.off = on ? 0 : C.off + dt; if (C.off > 3) { halt(); C.off = 0; }
  }

  // ================= САЛЮТ =================
  // 31 декабря — 2 января каждую ночь над заливом, а в полночь по часам телефона — самый большой
  var F = { t: 1, gap: 6, sec: -1, year: 0, T: 0, back: null };
  function days(d) { var m = d.getMonth(), q = d.getDate(); return (m === 11 && q === 31) || (m === 0 && q <= 2); }
  function midnight(y) {
    F.year = y; if (!G.STO) { F.back = { t: G.state.t, auto: G.state.auto, rain: G.state.rainOn }; G.state.t = 23.97; G.state.auto = false; G.state.rainOn = false; G.applyTime(); F.T = 62; }
    G.fireworks(60, true); G.card(TR("С Новым годом!") + " " + y, "Счастья всем в Ржавой Гавани", 9);
  }
  function salute(dt) {
    if (F.T > 0 && (F.T -= dt) <= 0 && F.back) { G.state.auto = F.back.auto; G.state.rainOn = F.back.rain; F.back = null; }
    F.gap -= dt; F.t -= dt; if (F.t > 0) return; F.t = 0.25; if (busy() || G.ROOM) return; var d = now(), left = 60 - d.getSeconds(), y = d.getFullYear();
    if (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() === 59 && left <= 10) { if (left !== F.sec) { F.sec = left; G.card(String(left), "До Нового года", 1.1); } return; }
    if (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 10 && F.year !== y) { midnight(y); return; }
    if (days(d) && F.gap < 0 && !(F.T > 0) && (G.state.t > 20.5 || G.state.t < 3.5)) { G.fireworks(11); F.gap = 48; F.look = 12; }
  }
  // прохожие у воды поднимают головы
  function gaze(dt) { if (F.T > 0) F.look = 1; if (!(F.look > 0)) return; F.look -= dt; G.PEDS.forEach(function (p) { if (p.st === "off" || p.st === "down" || p.st === "fly" || Math.abs(p.z - G.QUAY) > 90) return; p.A.look = G.clamp(G.angD(0, p.yaw || 0), -1, 1); }); }

  // ================= КРИТИК =================
  var K = { q: null, c: null, A: null, i: 0, mut: 4, bad: false };
  var BEFORE = ["Ничего не понимаю. Куда идти? Что нажимать?", "Это машина? А почему она моя?", "В моё время игры объясняли правила!", "Одна звезда. И та на небе.", "Пройди обучение и объясни мне. Кнопка «Обучение», в «Ещё»."], AFTER = ["Перечитал рецензию. Ставлю шестую звезду.", "Графика — огонь. Особенно когда взрывается.", "Я теперь тоже умею водить. Почти.", "Напишу в газету: «Папам понятно!»"];
  function done() { try { return localStorage.getItem("gavan-tut-done") === "1"; } catch (e) { return false; } }
  function paid() { return !!(G.SAVE && G.SAVE.critic); }
  function say(t) { var e = $("jobSay"), b = document.createElement("b"); e.innerHTML = ""; b.textContent = TR("Критик") + ": "; b.style.color = "#8a3a10"; e.appendChild(b); e.appendChild(document.createTextNode(TR(t))); e.className = "show"; clearTimeout(K.t); K.t = setTimeout(function () { e.className = ""; }, 4600); if (G.AU) G.AU.babble(0, 0.4, false); K.A.gest = true; K.gt = 2.4; }
  function talk() {
    if (!done()) { say(BEFORE[K.i++ % BEFORE.length]); return; }
    if (!paid()) { G.SAVE.critic = 1; G.saveSave(); G.money(100); say("Погоди… Теперь всё понятно! Лучшая игра года!"); G.card("★★★★★", "Критик: «Теперь всё понятно!»", 5); G.fireworks(9); return; }
    say(AFTER[K.i++ % AFTER.length]);
  }
  function make() {
    try {
      if (!K.reg) { K.reg = true; G.HERO.civ("critic", { face: { skin: 0xecc4a0, shape: "oval", jaw: 0.1, brow: 0x6a6058, expr: "serious" }, hair: { style: "side", c1: 0x8a8078, c2: 0x8a8078, mode: "one", beard: "goatee" }, acc: { head: "none", eyes: "none", ears: "none", neck: "none", face: "none", c: 0x16171b, c2: 0xe0c060 } }, { near: true, texW: G.HI ? 1024 : G.LITE ? 256 : 512, hairK: G.HI ? 0.55 : 0.35, hairW: 1.35, headRes: 84, sole: 0x1a1410, sex: "m", build: "avg", top: "coat", topC: 0x5a4632, topC2: 0x3a2e22, pants: "chinos", pantsC: 0x2a2c30, shoes: "dress", shoeC: 0x2a1c14, glasses: "round", seed: 77 }); }
      K.c = G.mkChar("critic", true); K.A = { m: "idle", seed: 3, ph: 0 }; K.c.root.position.set(K.x, G.gY(K.x, K.z, K.y), K.z); K.c.root.rotation.set(0, K.h, 0); if (!K.c.root.parent) G.scene.add(K.c.root);
    } catch (e) { console.warn("критик", e); K.bad = true; }
  }
  function drop() { var c = K.c; K.c = null; if (!c) return; if (c.root.parent) c.root.parent.remove(c.root); try { G.HERO.dispose(c); } catch (e) { /* ничего */ } }
  function critic(dt) {
    var me = G.me, P = G.SPT && G.SPT.station; if (!me || !P || K.bad) return;
    if (!K.q) { K.q = P; var n = P.n0; K.x = P.fx + n[0] * 1.1 + n[1] * 5.4; K.z = P.fz + n[1] * 1.1 + n[0] * 5.4; K.y = G.H(K.x, K.z) + 0.18; K.h = Math.atan2(n[0], n[1]); }
    var d = Math.hypot(me.x - K.x, me.z - K.z), can = !G.STO && !G.ROOM && !busy(); if (can && d < 42 && !K.c) make(); else if (K.c && (!can || d > 55)) drop(); if (!K.c) return;
    if (K.gt > 0 && (K.gt -= dt) <= 0) K.A.gest = false; var a = G.angD(Math.atan2(me.x - K.x, me.z - K.z), K.h); K.A.look = d < 9 ? G.clamp(a, -1.1, 1.1) : Math.sin(performance.now() / 2600) * 0.6; G.animMan(K.c, K.A, dt);
    if (me.mode === "foot" && d < 2.2 && G.W.stars === 0 && !G.eggUse && !G.JOB && !G.ORD) G.eggUse = { l: "Поговорить", fn: talk };
    K.mut -= dt; if (K.mut < 0 && d < 7 && d > 2.2 && !paid() && !G.JOB && !G.ORD && !G.menu && !(G.tut && G.tut.on())) { K.mut = 22; say(done() ? "Эй! Ты прошёл обучение? Подойди!" : "Ничего не понимаю…"); }
  }
  G.nova = { C: C, F: F, K: K, talk: talk };
  return { step: function (dt) { chase(dt); salute(dt); gaze(dt); critic(dt); } };
});
