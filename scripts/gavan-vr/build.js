// Собирает public/gavan-vr.html из public/gavan.html: обычная Гавань остаётся как есть,
// все правки для шлема живут здесь и в соседних файлах. Запуск: node scripts/gavan-vr/build.js
const fs = require("fs"), path = require("path"), D = __dirname, PUB = path.join(D, "../../public"), rd = f => fs.readFileSync(path.join(D, f), "utf8");
let s = fs.readFileSync(path.join(PUB, "gavan.html"), "utf8");
function R(a, b, n) { const k = s.split(a).length - 1; if (k !== (n || 1)) throw new Error("нашёл " + k + " раз вместо " + (n || 1) + ": " + a.slice(0, 110)); s = s.split(a).join(b); }
function before(a, t) { R(a, t + a); } function after(a, t) { R(a, a + t); }

// ---------- страница ----------
R("<title>Ржавая Гавань | Claudix</title>", '<title>Ржавая Гавань VR | Claudix</title>\n<meta name="robots" content="noindex">');
R('<link rel="manifest" href="/manifest.webmanifest">', '<link rel="manifest" href="/gavan-vr.webmanifest">');
R("</style>\n</head>", rd("page.css") + "</style>\n</head>");
R("<body>\n", "<body class=\"vr\">\n" + rd("page.html"));
R('<script src="gavan-ny.js"></script>\n<script src="gavan-nova.js"></script>\n<script src="gavan-phone.js"></script>\n<script src="gavan-drift.js"></script>\n', "");
R('<script src="lang.js"></script>', '<script src="lang-gavan-vr.js"></script>\n<script src="lang.js"></script>');

// ---------- качество: слабый уровень для всех, Quest 3 и 3S богаче ----------
const hi = 'var GFX_HI = (function () { try { var gs = localStorage.getItem("gavan-gfx"); return gs ? gs !== "lo" : !window.CX_TV; } catch (e) { return true; } })();';
R(hi, 'var VRQ = (function () { var q = null; try { q = localStorage.getItem("gavan-vr-q"); } catch (e) { q = null; } return q != null ? +q : /Quest 3|Quest 4/i.test(navigator.userAgent) ? 1 : 0; })(), GFX_HI = false;');
R("for (var li = 0; li < (GFX_HI ? 10 : LITE ? 2 : 4); li++)", "for (var li = 0; li < (VRQ ? 3 : 1); li++)");
R("var RAIN_N = GFX_HI ? 5000 : LITE ? 900 : 2500,", "var RAIN_N = VRQ ? 1800 : 900,");
R("SEG = GFX_HI ? 16 : 8, cache", "SEG = VRQ ? 16 : 10, cache");
R("var CC = CXCars.init(renderer, { hi: GFX_HI })", "var CC = CXCars.init(renderer, { hi: !!VRQ })");
R("hairK: GFX_HI ? 1 : LITE ? 0.35 : 0.55, hairW: GFX_HI ? 1 : LITE ? 1.5 : 1.3, texW: GFX_HI ? 2048 : LITE ? 512 : 1024, seed: 77", "hairK: 0.3, hairW: 1.4, texW: 1024, seed: 77");
R("var PN = HERO ? (GFX_HI ? 26 : LITE ? 8 : 14) : 0, NV = HERO ? (GFX_HI ? 7 : LITE ? 2 : 4) : 0, PVIS = GFX_HI ? 90 : LITE ? 40 : 60, NEAR_D = GFX_HI ? 15 : LITE ? 6 : 9, NEAR_MAX = GFX_HI ? 6 : LITE ? 2 : 3,", "var PN = HERO ? (VRQ ? 26 : 20) : 0, NV = HERO ? (VRQ ? 5 : 3) : 0, PVIS = VRQ ? 60 : 44, NEAR_D = VRQ ? 11 : 7, NEAR_MAX = VRQ ? 4 : 2,");
R("var VCAP = GFX_HI ? 34 : LITE ? 14 : 18,", "var VCAP = VRQ ? 22 : 16,");
R("var TN = GFX_HI ? 13 : LITE ? 4 : 7,", "var TN = VRQ ? 8 : 6,");

R("var cx = camera.position.x, cz = camera.position.z, R = GFX_HI ? 78 : LITE ? 30 : 42, ids", "var cx = camera.position.x, cz = camera.position.z, R = VRQ ? 40 : 26, ids");

// ---------- цикл: кадры даёт шлем ----------
after("  var camera = new THREE.PerspectiveCamera(55, 1, 0.3, 2600);\n", rd("core.js"));
R("  function frame(now) {\n    requestAnimationFrame(frame); if (LITE && now - last < 30) return; // айфон: 30 кадров, чтобы не грелся\n    var raw = now - last, dt = Math.min(0.05, raw / 1000); last = now; if (dt <= 0) return; if (!TEST && !window.CX_TV) dynRes(LITE ? raw * 0.52 : raw, now / 1000);",
  "  function frame(now, xf) {\n    var raw = now - last, dt = Math.min(0.05, raw / 1000), js0 = performance.now(); last = now; if (dt <= 0) return; if (VR.on && xf) VR.read(xf, dt); else if (!TEST) dynRes(raw, now / 1000);");
R("    drawMap();\n    if (!window.__NO_RENDER__) draw(true);\n", "    if (!VR.on) drawMap(); else if ((mapT -= dt) <= 0) { mapT = 0.2; drawMap(); }\n    if (!window.__NO_RENDER__) draw(true);\n    if (VR.on) VR.count(raw, performance.now() - js0);\n");
R("  var last = performance.now(), envTick = 0, curD = \"\";", "  var last = performance.now(), envTick = 0, curD = \"\", mapT = 0;");
R('  $("load").hidden = true;\n  requestAnimationFrame(frame);\n', '  $("load").hidden = true;\n  renderer.setAnimationLoop(frame); VR.gate();\n');
R("    var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h);", "    if (VR.on) return; var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h);");
R("    var K = _dbs.y / (2 * Math.tan(camera.fov * Math.PI / 360));", "    var K = VR.on ? (VRQ ? 1150 : 800) : _dbs.y / (2 * Math.tan(camera.fov * Math.PI / 360));");
R("if (camera.near !== 0.3) { camera.near = 0.3; camera.updateProjectionMatrix(); }", "");
R("pre: function () { OWNG.length = 0; if (!FP.live) return;", "pre: function () { OWNG.length = 0; if (!FP.live || VR.on) return;");
R("post: function () { OWNG.forEach(function (o) { o.visible = true; });", "post: function () { if (VR.on) return 0; OWNG.forEach(function (o) { o.visible = true; });");

R("    if (state.auto) state.t = (state.t + dt / 60) % 24;", "    if (VR.hush) { VR.sync(); draw(true); return; }\n    if (state.auto) state.t = (state.t + dt / 60) % 24;");
R("Claudix.sound(ac, { tap: master,", "Claudix.sound(ac, { on: function () { return !VR.hush; }, tap: master,");

// ---------- игра ----------
R("if (fd0 > 105 || (fd0 > 64 && !inView(p.x, p.z)))", "if (fd0 > 66 || (fd0 > 40 && !inView(p.x, p.z)))");
R("if (d0 > 12 && d0 < 58 && (d0 > 42 || !inView(q0[0], q0[1]))) break;", "if (d0 > 7 && d0 < 38 && (d0 > 30 || !inView(q0[0], q0[1]))) break;");
R("if (!TEST && !OPEN && !STORY.n && !STORY.seen && !(GX.menuOn && GX.menuOn())) setTimeout", "if (false) setTimeout");
R("function pickW(id) { if (!INV.w[id] || !me) return;", "function pickW(id) { if (!INV.w[id] || !me) return; if (VR.on && menuOpen && VR.arm) { VR.arm.put(id); hudGun(true); invSave(); return; }");
R("      if (car.dead) th = 0;\n", "      if (VR.on) { st = VR.steer; th = VR.gas; hand = VR.hb; }\n      if (car.dead) th = 0;\n");
R("      var fpv = fpNow(); if (fpv) { FP.live = true;", "      if (VR.on) VR.cam(dt, now); else {\n      var fpv = fpNow(); if (fpv) { FP.live = true;");
R("me.c.root.rotation.set(0, me.h, 0); } }\n      camera.updateMatrixWorld();", "me.c.root.rotation.set(0, me.h, 0); } }\n      }\n      camera.updateMatrixWorld();");
R("var armed = armsFoot(dt, gp, now, run && l > 0.3);", "var armed = VR.on ? VR.arms(dt, now) : armsFoot(dt, gp, now, run && l > 0.3);");
R("me.blockGp = false; var run = ctl.run", "me.blockGp = VR.on && VR.guard; var run = ctl.run");
R("if (A.gun || c.gunM) poseGun(c, A, dt);", "if ((A.gun || c.gunM) && !(VR.on && !VR.tp && me && c === me.c)) poseGun(c, A, dt);");
R("      return (dx * _cf.x + dz * _cf.z) / (d * fl) > Math.cos(", "      if (VR.on) return (dx * _cf.x + dz * _cf.z) / (d * fl) > 0.5;\n      return (dx * _cf.x + dz * _cf.z) / (d * fl) > Math.cos(");
before("    drawStars();\n    setTimeout(function () { var n = $(\"note\");", rd("slim.js") + rd("hands.js") + rd("play.js") + rd("car.js") + (fs.existsSync(path.join(D, "arms.js")) ? rd("arms.js") : "") + rd("ui.js"));
R("  if (TEST) window.__gv = {\n", "  if (TEST) window.__gv = {\n    VR: VR,\n");
R("teleport: teleport,", "teleport: teleport, CARIDS: Object.keys(MBY), takeV: function (V) { var D = vehToCar(V); takeCar(D); return D; },");
// ---------- акт 4: два квеста, которых нет ни на сайте, ни в телефоне ----------
R("yield credits(end);\n      } }\n    ];\n", "yield credits(end);\n      } }" + rd("story.js") + "    ];\n" + rd("deck.js"));
R("function inArena(x, z) { return", "function inArena(x, z) { if (ARENA && ARENA.deck) return x > ARENA.x0 - 1 && x < ARENA.x1 + 1 && z > ARENA.z0 - 1 && z < ARENA.z1 + 1; return");
R("&& !(Math.abs(x - 50) < 1.55 && z > 255 && z < 299.4)) return true;", "&& (A.deck || !(Math.abs(x - 50) < 1.55 && z > 255 && z < 299.4))) return true;");
R("var GX = { scene: scene,", "var GX = { QN: 14, scene: scene,");
R('STORY.n !== 7 && STORY.end !== "king"', 'STORY.n !== 7 && (STORY.end !== "king" || STORY.back)');
R('klyk: ["Клык", "#ff8a3a"],', 'klyk: ["Клык", "#ff8a3a"], admiral: ["Адмирал", "#7fb8ff"],');
R("        disp: [L({ skin: 0xf3d6c0,", '        admiral: [L({ skin: 0xd8a888, shape: "long", jaw: 0.3, brow: 0xd8d8d4, expr: "serious", iris: 0x5a8ab8 }, { style: "slick", c1: 0xe0e0dc, c2: 0xe0e0dc, beard: "beard" }, { head: "cap", c: 0x14203a }), { sex: "m", build: "heavy", top: "coat", topC: 0x14203a, topC2: 0xe0c060, pants: "chinos", pantsC: 0x10131c, shoes: "boots", shoeC: 0x101010, age: 1, seed: 60 }],\n        disp: [L({ skin: 0xf3d6c0,');
R("      ]; F.forEach(function (q, i) { HERO.civ(\"stF\" + i,", '        , ["sea", L({ skin: 0xd8a27a, stubble: 0.7 }, { style: "buzz" }, { head: "beanie", c: 0x14203a }), { sex: "m", build: "athl", top: "sweater", topC: 0x1c2c4a, topC2: 0x101826, pants: "chinos", pantsC: 0x16181e, shoes: "boots", shoeC: 0x101010, seed: 61 }],\n        ["sea", L({ skin: 0xe6bb98 }, { style: "bald", beard: "beard", c1: 0x5a3a22, c2: 0x5a3a22 }), { sex: "m", build: "heavy", top: "bomber", topC: 0x24364e, topC2: 0x101826, pants: "jeans", pantsC: 0x16181e, shoes: "boots", shoeC: 0x101010, seed: 62 }]\n      ]; F.forEach(function (q, i) { HERO.civ("stF" + i,');
R('["shilo", "klyk", "baron", "max", "yak"].forEach', '["shilo", "klyk", "baron", "max", "yak", "admiral"].forEach');
R('TR(end === "king" ? "Концовка: Хозяин" : "Концовка: Свобода")', 'TR(end === "sea" ? "Полный финал: Гавань свободна" : end === "king" ? "Концовка: Хозяин" : "Концовка: Свобода")');
R('[end === "king" ? "Город твой.', '[end === "sea" ? "Ключи розданы. Шлемы выдаём." : end === "king" ? "Город твой.');
R('"Винт, Дед, Клык, Шило, Комета и Барон: жители Гавани"', '"Винт, Дед, Клык, Шило, Комета, Барон и Адмирал: жители Гавани"');
// ---------- слова про кнопки: в шлеме управление другое ----------
[["Подработай: кнопка «Город»", "Подработай: меню «Город» на кнопке B"], ["Пройдись до метки: джойстик или WASD", "Пройдись до метки: левый стик"], ["Отбейся! Бей кнопкой «Удар», уходи кнопкой «Уворот»", "Отбейся! Сожми кулак и бей по-настоящему"], ["Садись на мопед: подойди и жми «Сесть»", "Садись на мопед: подойди и жми A"], ["Угони тачку: подойди и жми «Угнать»", "Угони тачку: дёрни за ручку двери"], ["Нужна чужая тачка: вылезай и жми «Угнать» у любой", "Нужна чужая тачка: вылезай и дёрни ручку любой другой"], ["Оторвись от полиции: просто жми газ", "Оторвись от полиции: правый курок до упора"]].forEach(function (a) { R('"' + a[0] + '"', '"' + a[1] + '"'); });
fs.writeFileSync(path.join(PUB, "gavan-vr.html"), s); console.log("gavan-vr.html", (s.length / 1024 | 0) + " КБ");
