// Claudix: кладёт игры внутрь приложения. Берёт страницы из ../public, вшивает в каждую все её скрипты
// (three.js, язык, аккаунты) и сохраняет в games/ — дальше приложение работает без сайта.
// Запуск: node update-games.js   (сборка на GitHub делает это сама)
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "public"), OUT = path.join(__dirname, "games");
const PAGES = ["index", "liga", "lemon", "viraj", "avatar", "nitro", "books", "privacy", "support"];

// замена, которая обязана сработать ровно один раз: если сайт поменялся, сборка сразу скажет, где
function cut(html, from, to, what) {
  const a = html.indexOf(from), b = a < 0 ? -1 : html.indexOf(to, a);
  if (a < 0 || b < 0 || html.indexOf(from, a + 1) >= 0) throw new Error("не нашёл в index.html: " + what);
  return html.slice(0, a) + html.slice(b + to.length);
}
// в приложении нет токенов, Ржавой Гавани и заглушек «скоро»
function forApp(name, html) {
  if (name !== "index") return html;
  const at = html.indexOf('<a class="cover" href="gavan.html"'), start = html.lastIndexOf('<article class="game">', at), end = html.indexOf("</article>", at) + 10;
  if (at < 0 || start < 0) throw new Error("не нашёл карточку Гавани");
  html = html.slice(0, start) + html.slice(end);
  html = cut(html, '<section class="sec" id="shop"', "</section>", "магазин токенов");
  html = cut(html, '<article class="game soon">', "</article>", "карточка «Следующая игра»");
  html = cut(html, '<div class="panel">\n      <h2>В планах</h2>', "</ul>\n    </div>", "раздел «В планах»");
  if (!html.includes('id="acctPanel"') || !html.includes('id="devOpen"')) throw new Error("из index.html пропал вход в аккаунт");
  html = cut(html, "<p>Это альфа-версия площадки.", "</p>", "строка про альфу");
  html = html.replace('<span class="alpha">АЛЬФА 0.7</span>', "");
  html = html.replace("</head>", "<style>#tokChip,#devOpen{display:none!important}</style></head>");
  html = html.replace(/<footer>Claudix · альфа [^<]*/, "<footer>Claudix 0.7.0 · ");
  if (/альфа|gavan\.html|Следующая игра/i.test(html.replace(/<script[\s\S]*?<\/script>/g, ""))) throw new Error("в index.html осталось лишнее");
  return html;
}

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const name of PAGES) {
  let html = forApp(name, fs.readFileSync(path.join(SRC, name + ".html"), "utf8"));
  html = html.replace(/<script([^>]*)\ssrc="([^"]+)"([^>]*)><\/script>/g, (all, a, src) => {
    if (/^https?:/.test(src)) throw new Error(name + ": чужой скрипт " + src);
    const code = fs.readFileSync(path.join(SRC, src.replace(/^\.?\//, "")), "utf8").replace(/<\/script/gi, "<\\/script");
    return "<script>" + code + "</script>";
  });
  // метка «я внутри приложения» — до всех остальных скриптов
  if (!/<meta charset="utf-8">/i.test(html)) throw new Error(name + ": нет meta charset");
  html = html.replace(/<meta charset="utf-8">/i, (t) => t + "<script>window.CLAUDIX_APP=1</script>");
  html = html.replace(/<link rel="manifest"[^>]*>/, "");
  fs.writeFileSync(path.join(OUT, "page-" + name + ".js"), "export default " + JSON.stringify(html) + ";\n");
  console.log("✓ " + name + " (" + Math.round(html.length / 1024) + " КБ)");
}
fs.writeFileSync(path.join(OUT, "index.js"), PAGES.map((n) => "import " + n + " from './page-" + n + "';").join("\n") + "\nexport default { " + PAGES.join(", ") + " };\n");
console.log("Готово: игры лежат в app/games/");
