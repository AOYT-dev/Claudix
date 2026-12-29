// Claudix: кладёт игры внутрь приложения. Берёт страницы из ../public, вшивает в каждую все её скрипты
// (three.js, язык, аккаунты) и сохраняет в games/ — дальше приложение работает без сайта.
// Запуск: node update-games.js   (сборка на GitHub делает это сама)
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "public"), OUT = path.join(__dirname, "games");
const PAGES = ["index", "liga", "lemon", "viraj", "avatar", "nitro", "snow", "tower", "books", "privacy", "support"];

// замена, которая обязана сработать ровно один раз: если сайт поменялся, сборка сразу скажет, где
function cut(html, from, to, what) {
  const a = html.indexOf(from), b = a < 0 ? -1 : html.indexOf(to, a);
  if (a < 0 || b < 0 || html.indexOf(from, a + 1) >= 0) throw new Error("не нашёл в index.html: " + what);
  return html.slice(0, a) + html.slice(b + to.length);
}
// в приложении нет токенов, Ржавой Гавани (у неё своё приложение), трейда (он меняет и деньги Гавани) и заглушек «скоро»
function forApp(name, html) {
  if (name !== "index") return html;
  const at = html.indexOf('<a class="cover" href="gavan.html"'), start = html.lastIndexOf('<article class="game">', at), end = html.indexOf("</article>", at) + 10;
  if (at < 0 || start < 0) throw new Error("не нашёл карточку Гавани");
  html = html.slice(0, start) + html.slice(end);
  html = cut(html, '<section class="sec" id="shop"', "</section>", "магазин токенов");
  html = cut(html, '<article class="game soon">', "</article>", "карточка «Следующая игра»");
  html = cut(html, '<div class="panel">\n      <h2>В планах</h2>', "</ul>\n    </div>", "раздел «В планах»");
  if (!html.includes('id="acctPanel"') || !html.includes('id="devOpen"')) throw new Error("из index.html пропал вход в аккаунт");
  html = cut(html, '<a class="ded" id="dedB"', "</a>", "баннер трейда");
  html = html.replace('<div class="wrap">', '<div class="wrap"><a id="dedB" hidden></a><em id="dedT" hidden></em>'); // скрипт главной их ищет
  // «Что нового»: без Гавани, трейда и пасхалок, часть которых спрятана в Гавани
  for (const k of ["trade", "gavan", "battle", "egg"]) { const n = html.length; html = html.replace(new RegExp('\\n      \\["' + k + '", [^\\n]*'), ""); if (html.length === n) throw new Error("не нашёл карточку «Что нового»: " + k); }
  html = html.replace(/(\["tower", "Новая игра[^\n]*\]),\n/, "$1\n");
  const say = (a, b, en) => { if (html.split(a).length !== 2) throw new Error("не нашёл текст: " + a); html = html.replace(a, b); EN[b] = en; };
  const EN = {};
  say("Семь игр, книги и твой аватар. Создай аккаунт, и прогресс будет с тобой на любом устройстве.", "Шесть игр, книги и твой аватар. Создай аккаунт, и прогресс будет с тобой на любом устройстве.", "Six games, books and your own avatar. Create an account and your progress follows you to any device.");
  say("Собери себя: лицо, причёска, одежда. Аватар стоит в гараже Виража, гуляет по Ржавой Гавани, и друзья видят его в онлайне.", "Собери себя: лицо, причёска, одежда. Аватар стоит в гараже Виража, и друзья видят его в онлайне.", "Build yourself: face, hair, clothes. Your avatar stands in the Viraj garage, and friends see it online.");
  html = html.replace("</head>", "<script>Object.assign(window.CX_EN = window.CX_EN || {}, " + JSON.stringify(EN) + ");</script></head>");
  html = html.replace('<span class="alpha">АЛЬФА 0.7</span>', "");
  html = html.replace("</head>", "<style>#tokChip,#devOpen,#eggN{display:none!important}</style></head>");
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
