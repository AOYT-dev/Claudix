// Ржавая Гавань: Новый год. Отсчёт по часам телефона, большой салют в полночь и салюты каждую ночь с 31 декабря по 2 января.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  if (G.VR) return null;
  var TR = G.TR;
  function busy() { return G.intro && G.intro.on && G.intro.on() || G.menuOn && G.menuOn() && G.menuDbg && G.menuDbg.M; }
  function now() { return window.__GV_NOW__ ? new Date(window.__GV_NOW__) : new Date(); }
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

  G.ny = { F: F };
  return { step: function (dt) { salute(dt); gaze(dt); } };
});
