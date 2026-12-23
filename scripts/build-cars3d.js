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
// ---------- салоны для вида от 1 лица ----------
let cock = cut("  var COCK = {", "  // данные для приборов: скорость") + cut("  var DFONT = ", "  function setCockVis(");
function cpatch(a, b) { if (!cock.includes(a)) throw new Error("патч салона не лёг: " + a.slice(0, 70)); cock = cock.replace(a, () => b); }
cpatch("  var COCK = {\n", `  var _fm = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0), TR = [], radioLabel = opts.radio || function () { return ["Радио Гавань", "101.7 FM"]; };
  var COCK = {
    csedan: { dash: 0x2b2d31, top: 0x1c1d20, liner: 0x6d6a63, acc: 0xffffff, rim: 0x1b1c1e, hub: 0x2b2d31, wheel: "sport", gauge: "sport" },
    chatch: { dash: 0x33363c, top: 0x1f2125, liner: 0x7a7d82, acc: 0x5fc6ff, rim: 0x1b1c1e, hub: 0x33363c, wheel: "sport", gauge: "sport" },
    csuv: { dash: 0x2a2622, top: 0x1b1916, liner: 0x4d4943, acc: 0xffb35c, rim: 0x1c1a18, hub: 0x302b26, wheel: "big", gauge: "suv", grab: true },
    cvan: { dash: 0x3a3c40, top: 0x26282b, liner: 0x6e7074, acc: 0xffd23f, rim: 0x1c1d1f, hub: 0x33353a, wheel: "big", gauge: "suv", grab: true },
    ctaxi: { dash: 0x2b2a26, top: 0x1b1a18, liner: 0x6a6455, acc: 0xffc400, rim: 0x1b1a18, hub: 0x2b2a26, wheel: "old", gauge: "sport", dice: true },
    cpolice: { dash: 0x1a1c22, top: 0x101216, liner: 0x3a3e47, acc: 0x3f7dff, rim: 0x141518, hub: 0x23262d, wheel: "sport", gauge: "sport" },
`);
cpatch("function buildCockpit(r) {", "function buildCockpit(r) {\n    if (COCK.cvanp == null) COCK.cvanp = COCK.cvan;");
cpatch('"КРУГ " + I.lap', "String(I.lap)"); cpatch('g.fillText("КРУГ", w * 0.83, h * 0.7);', "");
cpatch("add(new THREE.BoxGeometry(0.05, 0.03, zB - zA), std(C.dash, 0.7, 0.05), x, y - 0.03, zm);", "if (!(m.doors && m.doors.length)) add(new THREE.BoxGeometry(0.05, 0.03, zB - zA), std(C.dash, 0.7, 0.05), x, y - 0.03, zm);"); cpatch("add(new THREE.BoxGeometry(0.006, 0.006, (zB - zA) * 0.92),", "if (!(m.doors && m.doors.length)) add(new THREE.BoxGeometry(0.006, 0.006, (zB - zA) * 0.92),");
cpatch("K.spin = wheelMesh(C.wheel, R,", "K.R = R; K.spin = wheelMesh(C.wheel, R,"); cpatch("var spin = K.spin = new THREE.Group();", "var spin = K.spin = new THREE.Group(); K.R = 0.14;");
// ---------- городские машины Гавани: свои кузова и раскраска, код в scripts/cars3d-city.js ----------
const city = fs.readFileSync(path.join(__dirname, "cars3d-city.js"), "utf8");
let cars = parts[4];
function patch(a, b, all) { if (!cars.includes(a)) throw new Error("патч не лёг: " + a.slice(0, 70)); cars = all ? cars.split(a).join(b) : cars.replace(a, () => b); }
// высота развёртки наклеек — своя у каждой городской машины, у Виража как было, 1.2 м
{ const a = cars.indexOf("  function drawEnd("), b = cars.indexOf("  // ---------- колёса: низкий профиль"); if (a < 0 || b < 0) throw new Error("не нашёл наклейки");
  cars = cars.slice(0, a) + cars.slice(a, b).replace(/([\/*]) 1\.2(?=[\s)\];])/g, "$1 (S.H || 1.2)") + cars.slice(b); }
patch("  var CAR_GEO = {}, SHARED = null;", city + "  var CAR_GEO = {}, SHARED = null;");
patch("  function drawEnd(g, W, H, S, M, rear, emis) {\n", "  function drawEnd(g, W, H, S, M, rear, emis) {\n    if (S.city) return cityEnd(g, W, H, S, M, rear, emis);\n");
patch("  function drawSide(g, W, H, S, M) {\n", "  function drawSide(g, W, H, S, M) {\n    if (S.city) return citySide(g, W, H, S, M);\n");
patch("  function drawTop(g, W, H, S) {\n", "  function drawTop(g, W, H, S) {\n    if (S.city) return cityTop(g, W, H, S);\n");
patch("GFX.hi ? 0.035 : 0.07", "GFX.hi ? 0.035 : GFX.nz || 0.07");
patch("    CAR_GEO[id] = geo; return geo;", "    if (S.city) geo.head = [(S.lampX[0] + S.lampX[1]) / 2, S.lampY];\n    CAR_GEO[id] = geo; return geo;");
patch("    if (S.scoop) {", "    if (S.city) cityParts(S, F, model, part, mats);\n    if (S.scoop) {");
patch("var seatZ = S.cab[2] + 0.42 * (S.cab[1] - S.cab[2]), fl = F.bot(seatZ) + 0.12,", "var seatZ = S.seatZ != null ? S.seatZ : S.cab[2] + 0.42 * (S.cab[1] - S.cab[2]), fl = S.floor != null ? S.floor : F.bot(seatZ) + 0.12,");
patch("xOut = S.xw(ax) + S.wW / 2 + 0.05;", "xOut = S.xw(ax) + S.wW / 2 + (S.city ? -0.05 : 0.05), a0 = S.city ? 0.02 : -0.35;");
patch("22, 1, true, -0.35, Math.PI + 0.7)", "22, 1, true, a0, Math.PI - 2 * a0)"); patch("CircleGeometry(rA, 22, -0.35, Math.PI + 0.7)", "CircleGeometry(rA, 22, a0, Math.PI - 2 * a0)");
// ---------- открывающиеся двери, код в scripts/cars3d-doors.js ----------
const doors = fs.readFileSync(path.join(__dirname, "cars3d-doors.js"), "utf8");
patch("  var CAR_GEO = {}, SHARED = null;", doors + "  var CAR_GEO = {}, SHARED = null;");
patch("    CAR_GEO[id] = geo; return geo;", "    splitDoors(geo, S, F);\n    CAR_GEO[id] = geo; return geo;");
patch("part(geo.s, decM(geo.tex.s, null, 0.45), 0, 0, 0, false);", "var sideM = decM(geo.tex.s, null, 0.45); part(geo.s, sideM, 0, 0, 0, false); var doorL = hangDoors(geo, S, F, body, mats, paint, sideM);");
patch("part(new THREE.BoxGeometry(0.09, 0.018, 0.04), mats.black, sd * (xm - 0.05), ym - 0.03, zm + 0.02, false); });", "var ms = part(new THREE.BoxGeometry(0.09, 0.018, 0.04), mats.black, sd * (xm - 0.05), ym - 0.03, zm + 0.02, false), dm = doorL.filter(function (d) { return d.side === sd && !d.rear; })[0]; if (dm) { dm.inn.add(mr); dm.inn.add(ms); } });");
patch("while (q && q !== body) { if (flames.indexOf(q) >= 0) skip = true;", "while (q && q !== body) { if (flames.indexOf(q) >= 0 || q.userData.door) skip = true;");
patch("glows: glows, S: S, roll: 0, pitch: 0, paint: paint, helmet: helmetP };", "glows: glows, S: S, roll: 0, pitch: 0, paint: paint, helmet: helmetP, doors: doorL };");
parts[4] = cars;
const out = `// СОБРАНО АВТОМАТИЧЕСКИ из viraj.html скриптом scripts/build-cars3d.js — не правь руками.
// window.CXCars.init(renderer, { hi }) → { MODELS, make(model), dispose(m), effModel(model, ups) } — машины Виража в любой three.js-сцене.
(function () {
  "use strict";
  if (window.CXCars) return;
  window.CXCars = { init: function (renderer, opts) {
  opts = opts || {};
  var GFX = { hi: opts.hi !== false, nz: opts.nz };
  var MAX_ANI = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function col(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  function std(h, rough, metal, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: col(h), roughness: rough == null ? 0.8 : rough, metalness: metal || 0 }, extra || {})); }
  function basic(h, extra) { return new THREE.MeshBasicMaterial(Object.assign({ color: col(h) }, extra || {})); }
  function nyOn() { return false; }
${parts.join("\n")}
${cock}
  function cockpit(m, model) { var K = buildCockpit({ m: m, model: model }); K.C = Object.assign({ cluster: drawCluster, radio: drawRadio }, K.C); return K; }
  // параметры с тюнингом: ups — сохранение Виража ({ id машины: { деталь: уровень } })
  function effModel(m, ups) {
    var L = function (u) { return Math.min(UPMAX, (ups && ups[m.id] && ups[m.id][u]) | 0); };
    return Object.assign({}, m, {
      maxV: m.maxV * (1 + (m.engK || 0.05) * L("eng")), accel: m.accel * (1 + 0.08 * L("turbo")),
      grip: m.grip * (1 + 0.1 * L("tire")), turn: m.turn * (1 + 0.06 * L("steer")), mass: (m.mass0 || 1) * (1 + 0.12 * L("body"))
    });
  }
  return { MODELS: MODELS, CITY: CITY, bodyShader: bodyShader, make: makeCar, dispose: disposeCar, effModel: effModel, cockpit: cockpit, riderHome: riderHome };
  } };
})();
`;
fs.writeFileSync(path.join(root, "cars3d.js"), out);
console.log("cars3d.js:", Math.round(out.length / 1024), "КБ");
