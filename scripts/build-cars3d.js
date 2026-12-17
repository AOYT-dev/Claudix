// Собирает public/cars3d.js — машины Виража-9 для других игр (Ржавая Гавань ездит на твоих тачках).
// Код машин живёт в public/viraj.html; этот скрипт копирует оттуда нужные куски, ничего не переписывая.
// Запуск после правок машин в Вираже:  node scripts/build-cars3d.js
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "public");
const src = fs.readFileSync(path.join(root, "viraj.html"), "utf8");
function cut(from, to) {
  const a = src.indexOf(from), b = src.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error("не нашёл кусок: " + from.slice(0, 60) + " … " + to.slice(0, 60));
  return src.slice(a, b);
}
const parts = [
  cut("  // ---------- процедурные текстуры ----------", "  // ---------- реалистичные поверхности"),
  cut("  var PRNG = function (seed)", "  function asphaltSet() {"),
  cut("  function mergeGeo(parts) {", "  var TREE_GEO = {};"),
  cut("  var MODELS = [", "  var ups = {};"),
  cut("  // ---------- машины: процедурные модели ----------", "  function mkRacer(")
];
const out = `// СОБРАНО АВТОМАТИЧЕСКИ из viraj.html скриптом scripts/build-cars3d.js — не правь руками.
// window.CXCars.init(renderer, { hi }) → { MODELS, make(model), dispose(m), effModel(model, ups) } — машины Виража в любой three.js-сцене.
(function () {
  "use strict";
  if (window.CXCars) return;
  window.CXCars = { init: function (renderer, opts) {
  opts = opts || {};
  var GFX = { hi: opts.hi !== false };
  var MAX_ANI = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function col(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  function std(h, rough, metal, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: col(h), roughness: rough == null ? 0.8 : rough, metalness: metal || 0 }, extra || {})); }
  function basic(h, extra) { return new THREE.MeshBasicMaterial(Object.assign({ color: col(h) }, extra || {})); }
  function nyOn() { return false; }
${parts.join("\n")}
  // параметры с тюнингом: ups — сохранение Виража ({ id машины: { деталь: уровень } })
  function effModel(m, ups) {
    var L = function (u) { return Math.min(UPMAX, (ups && ups[m.id] && ups[m.id][u]) | 0); };
    return Object.assign({}, m, {
      maxV: m.maxV * (1 + (m.engK || 0.05) * L("eng")), accel: m.accel * (1 + 0.08 * L("turbo")),
      grip: m.grip * (1 + 0.1 * L("tire")), turn: m.turn * (1 + 0.06 * L("steer")), mass: (m.mass0 || 1) * (1 + 0.12 * L("body"))
    });
  }
  return { MODELS: MODELS, make: makeCar, dispose: disposeCar, effModel: effModel, riderHome: riderHome };
  } };
})();
`;
fs.writeFileSync(path.join(root, "cars3d.js"), out);
console.log("cars3d.js:", Math.round(out.length / 1024), "КБ");
