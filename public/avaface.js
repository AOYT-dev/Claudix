// Лицо твоего аватара для шапки: рисуем один раз настоящей 3D-моделью и запоминаем картинку, пока аватар не поменяют.
window.CXFace = (function () {
  "use strict"; var KEY = "claudix-ava-pic", job = null;
  function raw() { try { return localStorage.getItem("claudix-avatar-v1") || ""; } catch (e) { return ""; } }
  function look() { try { var o = JSON.parse(raw() || "null"); return o && o.a ? JSON.stringify(o.a) : ""; } catch (e) { return ""; } }
  function hash(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36) + "." + t.length + ".4"; }
  function saved() { try { var o = JSON.parse(localStorage.getItem(KEY) || "null"); return o && o.h === hash(look()) && /^data:image\/(webp|jpeg|png);base64,/.test(o.u) ? o.u : null; } catch (e) { return null; } }
  function script(src, has) { return has() ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  // простая картинка, пока аватара нет или он ещё рисуется
  var BLANK = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#6fd0ff"/><path d="M8 64c1-15 11-21 24-21s23 6 24 21z" fill="#14264a"/><ellipse cx="32" cy="28" rx="13" ry="15" fill="#f0c49a"/><path d="M18 27c-2-17 30-19 28 0-4-7-9-8-14-8s-10 1-14 8z" fill="#3a2416"/><circle cx="27" cy="29" r="2" fill="#1a1a22"/><circle cx="37" cy="29" r="2" fill="#1a1a22"/><path d="M27 35q5 4 10 0" stroke="#a8503c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>');
  function draw() {
    if (job) return job; var l = look(); if (!l) return Promise.resolve(null); var s = saved(); if (s) return Promise.resolve(s);
    job = script("vendor/three.min.js", function () { return !!window.THREE; }).then(function () { return script("hero3d.js", function () { return !!window.CXHero; }); }).then(function () {
      var T = window.THREE, R = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true }), S = new T.Scene(), C = new T.PerspectiveCamera(24, 1, .05, 40), col = function (h) { return new T.Color(h).convertSRGBToLinear(); }; R.setPixelRatio(1); R.setSize(256, 256); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; S.background = new T.Color(0x3f9ad6);
      var k = new T.DirectionalLight(0xfff0e0, 2.1); k.position.set(-2, 3, 4); var r = new T.DirectionalLight(0x9fd0ff, 1.3); r.position.set(3, 2, -3); S.add(k, r, new T.HemisphereLight(0xe0ecff, 0x8a6a5a, .75)); var H = window.CXHero.init(R), c = H.make("mine"); S.add(c.root); H.tick(c, .016); c.root.updateMatrixWorld(true);
      var p = new T.Vector3(); c.head.getWorldPosition(p); var b = new T.Box3().setFromObject(c.head), hh = Math.min(1.1, Math.max(.3, b.max.y - p.y)); C.position.set(p.x + hh * .8, p.y + hh * .25, p.z + hh * 4.5); C.lookAt(p.x, p.y + hh * .13, p.z); R.render(S, C); R.render(S, C);
      var u = R.domElement.toDataURL("image/webp", .86); if (u.indexOf("data:image/webp") !== 0) u = R.domElement.toDataURL("image/jpeg", .86); try { localStorage.setItem(KEY, JSON.stringify({ h: hash(l), u: u })); } catch (e) { /* без памяти */ } if (H.dispose) H.dispose(c); R.dispose(); if (R.forceContextLoss) R.forceContextLoss(); return u;
    }).catch(function (e) { console.warn("лицо аватара", e); return null; }); return job;
  }
  return { saved: saved, blank: BLANK, draw: draw, any: function () { return !!look(); } };
})();
