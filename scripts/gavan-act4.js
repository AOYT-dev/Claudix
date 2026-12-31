// Акт 4 «После Барона»: квесты 13 и 14. Вшивается при сборке в шлем (gavan-vr/build.js) и в приложение (harbor/update-games.js),
// в самой public/gavan.html его нет, поэтому на сайт он не попадает. R(что, на что) — замена ровно одного места.
const fs = require("fs"), path = require("path"), rd = f => fs.readFileSync(path.join(__dirname, "gavan-vr", f), "utf8");
module.exports = function (R) {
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
};
