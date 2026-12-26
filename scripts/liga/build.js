// Вставляет куски Лиги из scripts/liga в public/liga.html между метками /*LG:имя>*/ и /*<LG:имя*/
// Запуск после правок: node scripts/liga/build.js
"use strict";
const fs = require("fs"), path = require("path"), F = path.join(__dirname, "../../public/liga.html");
let s = fs.readFileSync(F, "utf8");
for (const n of ["duo", "ten", "sol", "bt", "co"]) {
  const p = path.join(__dirname, n + ".js"); if (!fs.existsSync(p)) continue;
  const a = `/*LG:${n}>*/`, b = `/*<LG:${n}*/`, i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < 0) throw new Error("нет меток " + n);
  s = s.slice(0, i + a.length) + "\n" + fs.readFileSync(p, "utf8") + "  " + s.slice(j);
}
fs.writeFileSync(F, s); console.log("liga.html", Math.round(s.length / 1024), "КБ");
