// Ржавая Гавань: Критик у автовокзала.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  if (G.VR) return null;
  var $ = G.$, TR = G.TR, THREE = window.THREE;
  function busy() { return G.intro && G.intro.on && G.intro.on() || G.menuOn && G.menuOn() && G.menuDbg && G.menuDbg.M; }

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
  G.nova = { K: K, talk: talk };
  return { step: function (dt) { critic(dt); } };
});
