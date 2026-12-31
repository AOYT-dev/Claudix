// Rusty Harbor: кладёт игру внутрь приложения. Берёт полную Гавань из ../public (автобус, табло вокзала, сцены, радио),
// вшивает все её скрипты в одну страницу и сохраняет в games/. Запуск: node update-games.js
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "public"), OUT = path.join(__dirname, "games");
// имя страницы в приложении → файл игры
const RADIO = true;    // «Гавань Радио»: чтобы убрать из приложения, поставь false
const PAGES = { index: "gavan", avatar: "avatar" };

// перезагрузка страницы в приложении открывает новое окно, и sessionStorage пропадает. Держим его в localStorage, а при холодном запуске чистим
const SS = '(function(){try{var L=localStorage,P="ss:";if(window.CX_COLD)Object.keys(L).forEach(function(k){if(k.indexOf(P)===0)L.removeItem(k)});Object.defineProperty(window,"sessionStorage",{configurable:true,value:{getItem:function(k){return L.getItem(P+k)},setItem:function(k,v){L.setItem(P+k,String(v))},removeItem:function(k){L.removeItem(P+k)}}})}catch(e){}})()';

function once(html, from, to, what) { const n = html.split(from).length - 1; if (n !== 1) throw new Error("нашёл " + n + " раз: " + what); return html.replace(from, () => to); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
for (const [name, file] of Object.entries(PAGES)) {
  let html = fs.readFileSync(path.join(SRC, file + ".html"), "utf8");
  if (name === "index") {
    html = once(html, '<a class="back" href="./">← Claudix</a>', "", "ссылка на Claudix в игре");
    html = once(html, '<script src="gavan-online.js"></script>\n', '<script src="gavan-online.js"></script>\n<script src="gavan-acct.js"></script>\n<script src="chat-phrases.js"></script>\n<script src="chat.js"></script>\n', "онлайн и аккаунт");
    html = once(html, '<script src="lang.js"></script>', '<script src="lang-gavan-act4.js"></script>\n<script src="lang.js"></script>', "слова акта 4");
    require("../scripts/gavan-act4.js")((a, b) => { html = once(html, a, b, "акт 4: " + a.slice(0, 80)); });
    if (!RADIO) html = once(html, '<script src="gavan-radio.js"></script>\n', "", "радио");
    html = html.replace(/<title>[^<]*<\/title>/, "<title>Rusty Harbor</title>");
  } else {
    html = once(html, '<a class="back" href="./">← Claudix</a>', '<a class="back" href="./">← <span>Гавань</span></a>', "ссылка назад в аватарне");
    // монеты Лиги тут взять негде, поэтому все вещи открыты сразу
    html = once(html, "function owned(it) { return", "function owned(it) { return true ||", "покупка вещей за монеты");
    html = html.replace("</head>", "<style>#tok,.pf small{display:none!important}</style></head>");
  }
  html = html.replace(/<script([^>]*)\ssrc="([^"]+)"([^>]*)><\/script>/g, (all, a, src) => {
    if (/^https?:/.test(src)) throw new Error(name + ": чужой скрипт " + src);
    return "<script>" + fs.readFileSync(path.join(SRC, src.replace(/^\.?\//, "")), "utf8").replace(/<\/script/gi, "<\\/script") + "</script>";
  });
  // метки «я внутри приложения» и «это Гавань» — до всех остальных скриптов
  if (!/<meta charset="utf-8">/i.test(html)) throw new Error(name + ": нет meta charset");
  html = html.replace(/<meta charset="utf-8">/i, (t) => t + '<script>window.CLAUDIX_APP=1;window.CX_APP="gavan";' + SS + "</script>");
  html = html.replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>\n?/g, "");
  fs.writeFileSync(path.join(OUT, "page-" + name + ".js"), "export default " + JSON.stringify(html) + ";\n");
  console.log("✓ " + name + " (" + Math.round(html.length / 1024) + " КБ)");
}
fs.writeFileSync(path.join(OUT, "index.js"), Object.keys(PAGES).map((n) => "import " + n + " from './page-" + n + "';").join("\n") + "\nexport default { " + Object.keys(PAGES).join(", ") + " };\n");
console.log("Готово: игра лежит в harbor/games/");
