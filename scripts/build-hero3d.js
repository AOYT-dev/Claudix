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
// горожане Ржавой Гавани: свой кусок кода и несколько точечных вставок в сборщик героев (Лига от этого не меняется)
const civ = fs.readFileSync(path.join(__dirname, "hero3d-civ.js"), "utf8");
let body = parts.join("\n");
function patch(from, to) { if (body.split(from).length !== 2) throw new Error("вставка для горожан не нашла место: " + from.slice(0, 70)); body = body.replace(from, () => to); }
patch('"keeper", "mine", "mineX"].indexOf(kind) >= 0;', '"keeper", "mine", "mineX"].indexOf(kind) >= 0 || !!(K.civ && K.civ.near);');
patch("var K = KIND[kind] || KIND.thug, B = BODY[K.body] || BODY.hero,", "var K = KIND[kind] || KIND.thug, B = K.civB || BODY[K.body] || BODY.hero,");
patch("    } else {\n      var tp = lathe((P.sc ? TORSO_PROF_R : TORSO_PROF)", "    } else if (K.civ) {\n      civTorso(tb, K, B, P, info);\n    } else {\n      var tp = lathe((P.sc ? TORSO_PROF_R : TORSO_PROF)");
patch('var s = side === "L" ? -1 : 1, AG = "arm" + side, FG = "fore" + side;\n      if (K.body === "ghost") return;', 'var s = side === "L" ? -1 : 1, AG = "arm" + side, FG = "fore" + side;\n      if (K.body === "ghost") return;\n      if (K.civ) { civArm(tb, K, B, P, side); return; }');
patch('var LG = "leg" + side, SG = "shin" + side;\n      if (K.body === "ghost") return;', 'var LG = "leg" + side, SG = "shin" + side;\n      if (K.body === "ghost") return;\n      if (K.civ) { civLeg(tb, K, B, P, side); return; }');
patch("if (info.suit) suit = suitTex(K, v);", "if (info.suit) suit = K.civ ? civTex(K, P) : suitTex(K, v);");
patch("var mats = tplMats(face2, suit, K);", "var mats = tplMats(face2, suit, K); if (K.civ) civMats(mats, K, P);");
patch("var SKIN_MATS = { cloth: 1, clothDS: 1, hard: 1, glow: 1, armor: 1 };", "var SKIN_MATS = { cloth: 1, clothDS: 1, hard: 1, glow: 1, armor: 1, skinB: 1, denim: 1, shoe: 1, handO: 1, handF: 1 };");
patch("var AH = growHair(P, F, K.avaHair, K.avaCover || null);", "var hk0 = HAIR_K, hw0 = HAIR_W; if (K.civ && K.civ.hairK) { HAIR_K = K.civ.hairK; HAIR_W = K.civ.hairW || 1; } var AH = growHair(P, F, K.avaHair, K.avaCover || null); HAIR_K = hk0; HAIR_W = hw0;");
patch("    if (K.implant != null && P) {", "    if (K.civ && P && F) civHeadAcc(tb, K, P, F);\n    if (K.implant != null && P) {");
patch("var W = GFX.hi && F.big ? (REAL ? 2048 : 1024) : 512, H = W / 2, sc = W / 1024;", "var W = F.texW || (GFX.hi && F.big ? (REAL ? 2048 : 1024) : 512), H = W / 2, sc = W / 1024;");
patch("parts = [{ g: headSphere(P, opt.low ? 32 : P.sc ? 120 : 48, opt.low ? 24 : P.sc ? 110 : 36, 0, mouthCover) }]", "parts = [{ g: headSphere(P, opt.low ? 32 : P.sc ? (P.res || 120) : 48, opt.low ? 24 : P.sc ? (P.resH || 110) : 36, 0, mouthCover) }]");
patch("if (RM) this.extra.forEach(function (e) {", "if (RM) this.extra.forEach(function (e) {\n      if (e.w3) { civBlend3(e, skin, RM); return; }");
body += "\n" + civ;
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
  // слабое устройство (сборка героя дольше 2,5 с): дальше волосы попроще. В Лиге это ещё и запоминается, здесь — только до перезагрузки
  function hairLite(why) { if (HAIR_Q === "lite") return; HAIR_Q = "lite"; HAIR_K = 0.5; HAIR_W = 1.45; if (window.console) console.info("hero3d: волосы попроще (" + why + ")"); }
  var MAX_ANI = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  var mode = "menu", player = null, enemies = [], lobby = null, camera = null, save = { owned: [] };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hex(n) { return "#" + n.toString(16).padStart(6, "0"); }
${body}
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
    // горожанин Гавани: облик из аватара, тело и одежда из spec (см. hero3d-civ.js)
    civ: function (name, a, spec) { var o = {}; Object.keys(AVA_DEF).forEach(function (k) { o[k] = Object.assign({}, AVA_DEF[k], (a && a[k]) || {}); }); KIND[name] = civKind(o, spec); return name; },
    avatar: function (name, a) { var o = {}; Object.keys(AVA_DEF).forEach(function (k) { o[k] = Object.assign({}, AVA_DEF[k], (a && a[k]) || {}); }); KIND[name] = avatarKind(o); return name; }, hasAvatar: function () { try { return !!localStorage.getItem("claudix-avatar-v1"); } catch (e) { return false; } } };
  } };
})();
`;
fs.writeFileSync(path.join(root, "hero3d.js"), out);
console.log("hero3d.js:", Math.round(out.length / 1024), "КБ");
