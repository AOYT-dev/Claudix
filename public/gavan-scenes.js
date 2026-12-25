// Ржавая Гавань: сцены. Вступление к каждому акту, финал с салютом и названия районов при въезде.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  var TR = G.TR, clamp = G.clamp, smooth = G.smooth, $ = G.$, box = null, cur = null;
  function css() { if ($("gvScCss")) return; var s = document.createElement("style"); s.id = "gvScCss"; s.textContent = "#gvA { position: fixed; inset: 0; z-index: 30; pointer-events: none; display: grid; place-content: center; justify-items: center; text-align: center; color: #fff; font-family: var(--font); opacity: 0; transition: opacity .7s; text-shadow: 0 3px 26px rgba(0,0,0,.75); } #gvA.on { opacity: 1; } #gvA small { letter-spacing: .42em; text-indent: .42em; font-weight: 500; font-size: clamp(16px, 2.6vw, 30px); color: #ffb35c; } #gvA b { font-size: clamp(44px, 10vw, 132px); line-height: .95; font-weight: 700; text-transform: uppercase; } #gvA i { width: min(46vw, 420px); height: 3px; background: linear-gradient(90deg, transparent, #c8562a, transparent); margin: 10px 0; } #gvD { position: fixed; z-index: 4; left: 50%; top: 17%; transform: translate(-50%, -8px); pointer-events: none; text-align: center; color: #fff; font-family: var(--font); opacity: 0; transition: opacity .6s, transform .6s; text-shadow: 0 2px 16px rgba(0,0,0,.8); white-space: nowrap; } #gvD.on { opacity: 1; transform: translate(-50%, 0); } #gvD b { display: block; font-size: clamp(30px, 5.4vw, 60px); line-height: 1; font-weight: 700; text-transform: uppercase; letter-spacing: .02em; } #gvD small { font-size: clamp(14px, 1.8vw, 19px); color: #e6dcc8; }"; document.head.appendChild(s); }
  function text(a, b) { css(); if (!box) { box = document.createElement("div"); box.id = "gvA"; box.innerHTML = "<small></small><i></i><b></b>"; document.body.appendChild(box); } if (a) { box.children[0].textContent = TR(a); box.children[2].textContent = TR(b); } box.classList.toggle("on", !!a); }
  function cam(x, y, z, tx, ty, tz, f) { G.SCN.cam = { x: x, y: Math.max(y, G.H(x, z) + 0.4), z: z, tx: tx, ty: ty, tz: tz, fov: f || 48 }; }
  // сцена как шаг квеста: летит камера, потом отпускает; касание или клавиша — пропуск
  function scene(sec, setup, fly, o) {
    var t = 0, st = 0, keep = null, skip = false; o = o || {}; function key(e) { if (t > 0.6 && (e.type !== "keydown" || /Space|Enter|Escape/.test(e.code))) skip = true; }
    return { tick: function (dt) {
      if (G.VR && G.VR.on && st === 0) { if (o.vr && G.VR.ui) { G.VR.ui.note(o.vr, 5); if (o.fw && G.fireworks) G.fireworks(o.fw); } return true; }
      if (st === 0) { st = 1; G.menu = true; document.body.classList.add("cine"); G.me.A.spd = 0; keep = { t: G.state.t, r: G.state.rain, c: $("dCard").className }; $("dCard").className = ""; if (setup) setup(); window.addEventListener("pointerdown", key, true); window.addEventListener("keydown", key, true); }
      t += dt; if (o.vrOff && G.VR && G.VR.on) skip = true; var k = clamp(t / sec, 0, 1); fly(k, t); if (G.TEST && G.STO && G.STO.auto) skip = true;
      if (st === 1 && (k >= 1 || skip)) { st = 2; text(); window.removeEventListener("pointerdown", key, true); window.removeEventListener("keydown", key, true); if (o.end) o.end(keep); if (keep.c) G.card($("cdT").textContent, $("cdS").textContent); G.SCN.cam = null; document.body.classList.remove("cine"); G.menu = false; G.CF.init = false; } return st === 2; } };
  }
  var ACT = { 0: null, 4: function () { // Акт 2: ночной порт, проезд вдоль контейнеров к кранам
      return scene(7.5, function () { G.state.t = 22.2; G.applyTime(); text("Акт 2", "Свой человек"); if (G.AU) G.AU.boom(0, 0.2); }, function (k) { var e = smooth(k); cam(-250 + e * 190, 3 + e * 15, 252 + e * 26, -120 + e * 150, 13, 236, 52); }, { vr: "Свой человек", end: function (q) { G.state.t = q.t; G.applyTime(); } }); },
    8: function () { // Акт 3: рассвет над Холмом, вилла Барона
      return scene(7.5, function () { G.state.t = 6.6; G.applyTime(); text("Акт 3", "Война"); if (G.AU) G.AU.boom(0, 0.24); }, function (k) { var e = smooth(k), V = G.SPT.villa || { x: 0, z: -250 }; cam(V.x + 74 - e * 34, 58 + e * 6, V.z + 96 - e * 46, V.x, G.H(V.x, V.z) + 6, V.z, 46); }, { vr: "Война", end: function (q) { G.state.t = q.t; G.applyTime(); } }); } };
  // финал: салют над портом и город, который тебя запомнил
  function finale(end) {
    return scene(17, function () { G.state.t = 23.95; G.state.rain = 0; G.state.rainOn = false; G.state.auto = false; G.applyTime(); if (G.fireworks) G.fireworks(18); if (G.radio) G.radio.theme(); setTimeout(function () { text(end === "king" ? "Конец первой истории" : "Гавань запомнит тебя", end === "king" ? "Хозяин Гавани" : "Свободный город"); }, 5200); setTimeout(function () { text(); }, 14500); },
      function (k) { var e = smooth(k); cam(-86 + e * 120, 7 + e * 20, 196 + e * 14, -10 + e * 40, 40 - e * 4, 330, 58); }, { vr: "Гавань запомнит тебя", fw: 25, end: function (q) { G.state.t = 8; G.state.auto = true; G.applyTime(); if (G.radio) G.radio.themeOff(); void q; } });
  }
  G.scenes = { act: function (i) { return ACT[i] ? ACT[i]() : null; }, finale: finale, scene: scene, text: text };

  // названия районов: по одному разу за вход в район, не чаще раза в минуту и не во время погони
  var dk = "", dt0 = 0, seen = {}, el = null, hide = 0;
  return { step: function (dt) {
    if (hide > 0) { hide -= dt; if (hide <= 0 && el) el.classList.remove("on"); } dt0 += dt; var P = G.player; if (!P || dt0 < 0.5) return; dt0 = 0; var k = G.district(P.x, P.z), now = performance.now(); if (k === dk) return; var first = !dk; dk = k; if (first || (G.intro && G.intro.on && G.intro.on()) || G.menu || G.W.stars > 0 || (G.STO && G.STO.route) || (G.ROOM) || (seen[k] && now - seen[k] < 240000)) return; seen[k] = now;
    css(); if (!el) { el = document.createElement("div"); el.id = "gvD"; el.innerHTML = "<b></b><small></small>"; document.body.appendChild(el); } var D = G.DISTRICTS[k]; el.firstChild.textContent = TR(D.name); el.firstChild.style.color = D.c; el.lastChild.textContent = TR(D.d); el.classList.add("on"); hide = 3.6; void cur;
  } };
});
