// Полная Ржавая Гавань одной страницей для компьютера: public/gavan-mac-game.html (сама игра) и public/gavan-mac.html (страничка с кнопками).
// Обе открываются только по секретному адресу, по своим именам сайт их не отдаёт. Запуск: node harbor/update-games.js && node scripts/gavan-mac.js
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), P = path.join(R, "public");
let h = JSON.parse(fs.readFileSync(path.join(R, "harbor/games/page-index.js"), "utf8").replace(/^export default /, "").replace(/;\n$/, ""));
function once(a, b, what) { if (h.split(a).length !== 2) throw new Error("не нашёл: " + what); h = h.replace(a, () => b); }
const icon = "data:image/png;base64," + fs.readFileSync(path.join(R, "scripts/gavan-mac-icon.png")).toString("base64");
const i = h.indexOf('(function(){try{var L=localStorage,P="ss:"'), j = h.indexOf("</script>", i); if (i < 0) throw new Error("не нашёл подмену sessionStorage"); h = h.slice(0, i) + h.slice(j); // в браузере она не нужна
once('content="Claudix">', 'content="Rusty Harbor">', "имя значка");
once("<title>Rusty Harbor</title>", '<title>Rusty Harbor</title>\n<meta name="robots" content="noindex">\n<link rel="icon" type="image/png" href="' + icon + '">\n<link rel="apple-touch-icon" href="' + icon + '">', "заголовок");
// скачанный файл живёт без сайта: друзей и аватарню из него не открыть
once("if (G.OPEN) L.splice(1, 1); return L;", 'if (G.OPEN) L.splice(1, 1); if (location.protocol === "file:") L = L.filter(function (q) { return q[1] !== "Аватар" && q[1] !== "С друзьями"; }); return L;', "табло");
fs.writeFileSync(path.join(P, "gavan-mac-game.html"), h);
fs.writeFileSync(path.join(P, "gavan-mac.html"), `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Rusty Harbor</title>
<link rel="icon" type="image/png" href="${icon}">
<style>
:root { color-scheme: dark; } * { box-sizing: border-box; } body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 28px 16px; background: radial-gradient(90% 70% at 50% 18%, #4a140d, #120708 62%, #0b0b0c); color: #ece5d8; font: 500 17px/1.5 system-ui, -apple-system, sans-serif; }
main { width: min(560px, 100%); text-align: center; } img { width: 148px; height: 148px; border-radius: 33px; box-shadow: 0 18px 50px rgba(0,0,0,.6); } h1 { margin: 18px 0 4px; font-size: 42px; line-height: 1.05; letter-spacing: -.01em; } h1 + p { margin: 0 0 24px; color: #b9a99c; }
.b { display: flex; flex-wrap: wrap; gap: 12px; } a { flex: 1 1 220px; display: grid; gap: 2px; padding: 16px; border-radius: 14px; text-decoration: none; color: inherit; border: 1px solid #6b4a3e; background: rgba(0,0,0,.35); } a b { font-size: 20px; } a small { color: #c8b8aa; font-size: 14px; } a.on { background: #d9541e; border-color: #d9541e; color: #160604; } a.on small { color: #2c0d05; } a:hover { filter: brightness(1.12); } a:focus-visible { outline: 3px solid #ffd23f; outline-offset: 2px; }
section { margin-top: 26px; padding: 16px 20px; border-radius: 14px; background: rgba(0,0,0,.35); text-align: left; font-size: 16px; } h2 { margin: 0 0 6px; font-size: 18px; } ol { margin: 0; padding-left: 22px; }
</style></head><body><main><img src="${icon}" alt=""><h1>Rusty Harbor</h1><p>Полная версия для компьютера</p>
<div class="b"><a class="on" href="?play"><b>Играть</b><small>с друзьями и аккаунтом</small></a><a href="?download" download="Rusty Harbor.html"><b>Скачать</b><small>один файл, работает без интернета</small></a></div>
<section><h2>Сделать приложением на Маке</h2><ol><li>Открой эту страницу в Safari и нажми «Играть».</li><li>В меню сверху: Файл, затем «Добавить в Dock».</li><li>Готово: крюк в Dock, игра в своём окне.</li></ol></section></main></body></html>
`);
console.log("готово:", Math.round(h.length / 1024), "КБ");
