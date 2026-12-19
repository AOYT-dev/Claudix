// Собирает public/hero3d.js — сборщик 3D-героя Лиги Улиц для других игр (Вираж-9 ставит твоего героя в гараж).
// Код героев живёт в public/liga.html; этот скрипт копирует оттуда нужные куски, ничего не переписывая.
// Запуск после правок героев в Лиге:  node scripts/build-hero3d.js
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "public");
const src = fs.readFileSync(path.join(root, "liga.html"), "utf8");
function cut(from, to) {
  const a = src.indexOf(from), b = src.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error("не нашёл кусок: " + from.slice(0, 60) + " … " + to.slice(0, 60));
  return src.slice(a, b);
}
const parts = [
  cut("  function col(h) { return new THREE.Color(h).convertSRGBToLinear(); }", "\n  var scene = new THREE.Scene();"),
  cut("  // ---------- процедурные текстуры ----------", "  var LOOKS = {"),
  cut("  var BOX = new THREE.BoxGeometry(1, 1, 1);", "  // ================= HD-персонажи: геометрия"),
  cut("  // ================= HD-персонажи: геометрия", "  // ---------- позы действий ----------"),
  cut("  function clothTick(c, dt) {", "  function ghostTick(c, dt) {")
];
const out = `// СОБРАНО АВТОМАТИЧЕСКИ из liga.html скриптом scripts/build-hero3d.js — не правь руками.
// window.CXHero.init(renderer) → { make(kind), avatarKind(), tick(c, dt, lookAt) } — герой Лиги Улиц в любой three.js-сцене.
(function () {
  "use strict";
  if (window.CXHero) return;
  window.CXHero = { init: function (renderer) {
  var TR = window.TR || function (s) { return s; };
  var GFX = { hi: true, scale: 1 }, REAL = true, HAIR_Q = "full";
  try { HAIR_Q = localStorage.getItem("liga-hairq") || (matchMedia("(pointer: coarse)").matches ? "lite" : "full"); } catch (e) { /* без памяти */ }
  var HAIR_K = HAIR_Q === "lite" ? 0.5 : 1, HAIR_W = HAIR_K < 1 ? 1.45 : 1;
  var MAX_ANI = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  var mode = "menu", player = null, enemies = [], lobby = null, camera = null, save = { owned: [] };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hex(n) { return "#" + n.toString(16).padStart(6, "0"); }
${parts.join("\n")}
  // ---------- живой герой вне Лиги: дыхание, моргание, взгляд, плащ ----------
  var _lv = new THREE.Vector3();
  function tick(c, dt, look) {
    c.t += dt; animWalk(c, dt, 0); c.walked = false;
    c.breathe += dt * 2; var br = Math.sin(c.breathe);
    c.torso.scale.set(1 + br * 0.008, 1 + br * 0.012, 1 + br * 0.01); c.body.position.y = 0;
    c.armL.rotation.z = -0.1 - br * 0.015; c.armR.rotation.z = 0.1 + br * 0.015;
    var want = 0;
    if (look) { c.root.getWorldPosition(_lv); var rel = Math.atan2(look.x - _lv.x, look.z - _lv.z) - c.root.rotation.y - c.body.rotation.y; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2; want = rel; }
    else { c.gzT -= dt; if (c.gzT <= 0) { c.gzT = 1 + Math.random() * 2.5; c.gzR = (Math.random() - 0.5) * 0.9; } want = c.gzR || 0; }
    c.hy += (Math.max(-0.65, Math.min(0.65, want * 0.7)) - c.hy) * Math.min(1, dt * 4); c.head.rotation.y = c.hy;
    if (c.eyes) {
      var eg = Math.max(-0.45, Math.min(0.45, want - c.hy)); c.gz += (eg - c.gz) * Math.min(1, dt * 14);
      if (c.eyeL) { c.eyeL.rotation.y = c.eyeR.rotation.y = c.gz; }
      c.blinkT -= dt; if (c.blinkT <= 0) { c.blink = 0.15; c.blinkT = 2 + Math.random() * 3.5; }
      var by = c.info.eyeScale ? c.info.eyeScale[1] : 1;
      if (c.blink > 0) { c.blink -= dt; c.eyes.scale.y = by * (1 - Math.sin(Math.max(0, c.blink) / 0.15 * Math.PI) * 0.9); } else c.eyes.scale.y = by;
    }
    if (c.cape) clothTick(c, dt);
  }
  return { make: function (kind) { return makeChar({ kind: kind || "mine", scale: (KIND[kind] && KIND[kind].heroScale) || 1 }); }, tick: tick, walk: animWalk, dispose: disposeChar, KIND: KIND, AVA_DEF: AVA_DEF,
    // случайный прохожий: облик как у аватара Claudix, регистрируем под своим именем
    avatar: function (name, a) { var o = {}; Object.keys(AVA_DEF).forEach(function (k) { o[k] = Object.assign({}, AVA_DEF[k], (a && a[k]) || {}); }); KIND[name] = avatarKind(o); return name; }, hasAvatar: function () { try { return !!localStorage.getItem("claudix-avatar-v1"); } catch (e) { return false; } } };
  } };
})();
`;
fs.writeFileSync(path.join(root, "hero3d.js"), out);
console.log("hero3d.js:", Math.round(out.length / 1024), "КБ");
