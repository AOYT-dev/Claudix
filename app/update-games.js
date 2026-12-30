// Claudix: кладёт игры внутрь приложения. Берёт страницы из ../public, вшивает в каждую все её скрипты
// (three.js, язык, аккаунты) и сохраняет в games/ — дальше приложение работает без сайта.
// Запуск: node update-games.js   (сборка на GitHub делает это сама)
const fs = require("fs");
const path = require("path");

const SRC = path.join(__dirname, "..", "public"), OUT = path.join(__dirname, "games");
const PAGES = ["index", "liga", "lemon", "viraj", "avatar", "nitro", "snow", "tower", "gavan", "trade", "books", "privacy", "support"];

// замена, которая обязана сработать ровно один раз: если сайт поменялся, сборка сразу скажет, где
function cut(html, from, to, what) {
  const a = html.indexOf(from), b = a < 0 ? -1 : html.indexOf(to, a);
  if (a < 0 || b < 0 || html.indexOf(from, a + 1) >= 0) throw new Error("не нашёл в index.html: " + what);
  return html.slice(0, a) + html.slice(b + to.length);
}
// Гавань в Claudix короткая, как на сайте: 8 квестов без автобуса, сцен и радио. Готовые файлы лежат в site-gavan/,
// обновить их: python3 scripts/gavan-lite.py. Полная Гавань живёт в отдельном приложении (папка harbor/)
const LITE = path.join(__dirname, "site-gavan");
const read = (page, f) => { const l = path.join(LITE, f); return fs.readFileSync(page === "gavan" && fs.existsSync(l) ? l : path.join(SRC, f), "utf8"); };
// перезагрузка страницы в приложении открывает новое окно, и sessionStorage пропадает: для Гавани держим его в localStorage
const SS = '(function(){try{var L=localStorage,P="ss:";Object.defineProperty(window,"sessionStorage",{configurable:true,value:{getItem:function(k){return L.getItem(P+k)},setItem:function(k,v){L.setItem(P+k,String(v))},removeItem:function(k){L.removeItem(P+k)}}})}catch(e){}})();';
const CLR = 'if(window.CX_COLD)try{Object.keys(localStorage).forEach(function(k){if(k.indexOf("ss:")===0)localStorage.removeItem(k)})}catch(e){};';
// перезагрузка: на айфоне как обычно, на Андроиде просим приложение открыть страницу заново
const RL = 'window.CXR=function(){if(/Android/.test(navigator.userAgent)&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:"reload"}));else location.reload()};';
// в приложении нет токенов и заглушек «скоро»
function forApp(name, html) {
  if (name !== "index") return html;
  const EN = {}, say = (a, b, en) => { if (html.split(a).length !== 2) throw new Error("не нашёл текст: " + a); html = html.replace(a, () => b); EN[b] = en; };
  html = cut(html, '<section class="sec" id="shop"', "</section>", "магазин токенов");
  html = cut(html, '<article class="game soon">', "</article>", "карточка «Следующая игра»");
  html = cut(html, '<div class="panel">\n      <h2>В планах</h2>', "</ul>\n    </div>", "раздел «В планах»");
  if (!html.includes('id="acctPanel"') || !html.includes('id="devOpen"')) throw new Error("из index.html пропал вход в аккаунт");
  say("Пройди сюжет из 12 заданий с двумя концовками или гуляй", "Пройди сюжет из 8 заданий или гуляй", "");
  say("сюжет из 12 заданий с двумя концовками, угон тачек", "сюжет из 8 заданий, угон тачек", "");
  delete EN["Пройди сюжет из 8 заданий или гуляй"]; delete EN["сюжет из 8 заданий, угон тачек"];
  EN["Живой портовый город. Пройди сюжет из 8 заданий или гуляй в открытом мире с друзьями: гонки, догонялки, подработки и погони."] = "A living port city. Play an 8-quest story, or roam the open world with friends: races, tag, side jobs and chases.";
  EN["Целый город: сюжет из 8 заданий, угон тачек, погони, подработки, магазины и квартиры. Гуляй один или с друзьями."] = "A whole city: an 8-quest story, car stealing, chases, side jobs, shops and apartments. Roam alone or with friends.";
  say("Меняй монеты Лиги, Виража, Гавани и крышки Нитро-Колы друг на друга. Дед берёт комиссию, зато дарит подарок каждый день. До 1 февраля.", "Меняй монеты Лиги, Виража и крышки Нитро-Колы друг на друга. Дед берёт комиссию, зато дарит подарок каждый день. До 1 февраля.", "Swap League and Viraj coins and Nitro-Cola caps. Ded takes a cut, but gives a gift every day. Until February 1.");
  html = html.replace("</head>", "<script>Object.assign(window.CX_EN = window.CX_EN || {}, " + JSON.stringify(EN) + ");</script></head>");
  html = html.replace('<span class="alpha">АЛЬФА 0.7</span>', "");
  html = html.replace("</head>", "<style>#tokChip,#devOpen{display:none!important}</style></head>");
  html = html.replace(/<footer>Claudix · альфа [^<]*/, "<footer>Claudix 0.7.0 · ");
  if (/альфа|Следующая игра/i.test(html.replace(/<script[\s\S]*?<\/script>/g, ""))) throw new Error("в index.html осталось лишнее");
  return html;
}

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const name of PAGES) {
  let html = forApp(name, read(name, name + ".html"));
  html = html.replace(/<script([^>]*)\ssrc="([^"]+)"([^>]*)><\/script>/g, (all, a, src) => {
    if (/^https?:/.test(src)) throw new Error(name + ": чужой скрипт " + src);
    const code = read(name, src.replace(/^\.?\//, "")).replace(/<\/script/gi, "<\\/script");
    return "<script>" + code + "</script>";
  });
  // метка «я внутри приложения» — до всех остальных скриптов
  if (!/<meta charset="utf-8">/i.test(html)) throw new Error(name + ": нет meta charset");
  html = html.replace(/<meta charset="utf-8">/i, (t) => t + "<script>window.CLAUDIX_APP=1;" + RL + (name === "index" ? CLR : name === "gavan" ? SS : "") + "</script>");
  html = html.replace(/<link rel="manifest"[^>]*>/, "");
  html = html.split("location.reload()").join("CXR()").replace("else CXR()}", "else location.reload()}");
  fs.writeFileSync(path.join(OUT, "page-" + name + ".js"), "export default " + JSON.stringify(html) + ";\n");
  console.log("✓ " + name + " (" + Math.round(html.length / 1024) + " КБ)");
}
fs.writeFileSync(path.join(OUT, "index.js"), PAGES.map((n) => "import " + n + " from './page-" + n + "';").join("\n") + "\nexport default { " + PAGES.join(", ") + " };\n");
console.log("Готово: игры лежат в app/games/");
