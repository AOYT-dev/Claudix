// Делает из books.html простые страницы с текстом книг: public/books/*.html (рус) и public/books/en/*.html.
// Их читают ИИ и поисковики, которые не запускают JavaScript. Запуск: node scripts/build-books.js
"use strict";
const fs = require("fs"), path = require("path");
const PUB = path.join(__dirname, "..", "public"), SITE = "https://claudix.aoyt.workers.dev";
const html = fs.readFileSync(path.join(PUB, "books.html"), "utf8");

function block(startMark, endMark) {
  const s = html.indexOf(startMark); if (s < 0) throw new Error("нет " + startMark);
  const e = html.indexOf(endMark, s); if (e < 0) throw new Error("нет конца " + startMark);
  return html.slice(s, e);
}
const texts = new Function(block("var BOOK_TEXTS", "</script>") + ";return [BOOK_TEXTS, BOOK_TEXTS_EN];")();
const cat = new Function(block("var CATALOG = [", "\n\n\n// ===") + ";return CATALOG;")();
const [RU, EN] = texts;

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const plain = s => String(s).replace(/<br>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/­/g, "");
const T = {
  ru: { lang: "ru", lib: "Claudix Книги", libSub: "Все книги вселенной AOYT текстом: «Импульс» и «Лига Улиц». Каждая книга — на своей странице целиком.",
    read: "Открыть в читалке Claudix", all: "← Все книги", other: "English version", ch: "Глава", dossier: "Досье героя", book: "Книга",
    warn: "Лучше читать последней: сначала «Импульс» 1–3 и вся «Лига Улиц».", chapters: "Оглавление", next: "Следующая книга", foot: "Книги автора AOYT. Сайт Claudix." },
  en: { lang: "en", lib: "Claudix Books", libSub: "Every book of the AOYT universe as plain text: Impulse and Street League. Each book is on its own page in full.",
    read: "Open in the Claudix reader", all: "← All books", other: "Русская версия", ch: "Chapter", dossier: "Hero file", book: "Book",
    warn: "Best read last: first Impulse 1–3 and all of Street League.", chapters: "Contents", next: "Next book", foot: "Books by AOYT. Claudix website." }
};

const CSS = "body{margin:0;background:#fbfaf6;color:#1d1b18;font:18px/1.65 Georgia,'Times New Roman',serif}main{max-width:42rem;margin:0 auto;padding:24px 16px 64px}" +
  "a{color:#2459e8}nav{font:15px/1.4 system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:8px 18px;margin-bottom:28px}h1{font-size:2rem;line-height:1.2;margin:0 0 6px}" +
  ".sub{color:#77736b;font:15px system-ui,sans-serif;margin:0 0 18px}.ann{font-style:italic}.warn{background:#fff3d6;padding:10px 14px;border-radius:10px;font:15px system-ui,sans-serif}" +
  "h2{font-size:1.35rem;margin:2.4em 0 .8em}ol,ul{padding-left:1.3em}li{margin:.3em 0}footer{margin-top:48px;color:#77736b;font:14px system-ui,sans-serif}" +
  "@media(prefers-color-scheme:dark){body{background:#15161a;color:#e8e4dc}a{color:#7aa2ff}.sub,footer{color:#9a958b}.warn{background:#3a3220}}";

function page(lang, title, desc, canon, alt, body) {
  const altLang = lang === "ru" ? "en" : "ru";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${canon}">
<link rel="alternate" hreflang="${lang}" href="${SITE}${canon}">
${alt ? `<link rel="alternate" hreflang="${altLang}" href="${SITE}${alt}">` : ""}
<style>${CSS}</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}

function info(b, lang) {
  if (lang === "ru") return { title: b.title, sub: b.sub, ann: b.ann || [] };
  return { title: b.title_en || b.title, sub: b.sub_en || b.sub, ann: b.ann_en || b.ann || [] };
}
// CATALOG_EN надо применить так же, как в books.html
new Function("CATALOG", block("var CATALOG_EN = {", "\n\n\n// ===").replace(/^var CATALOG = \[[\s\S]*?\];\n/, ""))(cat);

const books = cat.filter(b => RU[b.id]);
const order = ["imp", "league"];
books.sort((a, b) => order.indexOf(a.shelf) - order.indexOf(b.shelf));
const sitemap = [];

for (const lang of ["ru", "en"]) {
  const L = T[lang], src = lang === "ru" ? RU : EN, dir = lang === "ru" ? "/books/" : "/books/en/";
  const otherDir = lang === "ru" ? "/books/en/" : "/books/";
  fs.mkdirSync(path.join(PUB, dir), { recursive: true });
  const list = books.filter(b => src[b.id]);
  for (const b of list) {
    const I = info(b, lang), chs = src[b.id], url = dir + b.id + ".html";
    const hasOther = !!(lang === "ru" ? EN : RU)[b.id];
    const nextB = b.next && list.find(x => x.id === b.next);
    let h = `<nav><a href="${dir}">${L.all}</a><a href="/books.html?book=${encodeURIComponent(b.id)}&amp;lang=${lang}">${L.read}</a>${hasOther ? `<a href="${otherDir}${b.id}.html">${L.other}</a>` : ""}</nav>
<h1>${esc(plain(I.title))}</h1>
<p class="sub">${esc(I.sub)}${b.dossier ? "" : ` · ${chs.length} ${lang === "ru" ? "глав" : "chapters"}`}</p>
${I.ann.map(p => `<p class="ann">${esc(p)}</p>`).join("\n")}
${b.warn ? `<p class="warn">${esc(L.warn)}</p>` : ""}`;
    if (chs.length > 1) h += `\n<h2>${L.chapters}</h2>\n<ol>${chs.map((c, i) => `<li><a href="#ch${i + 1}">${esc(c.t)}</a></li>`).join("")}</ol>`;
    chs.forEach((c, i) => {
      h += `\n<h2 id="ch${i + 1}">${chs.length > 1 ? `${L.ch} ${i + 1}. ` : ""}${esc(c.t)}</h2>\n`;
      h += c.x.trim().split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("\n");
    });
    if (nextB) h += `\n<p><b>${L.next}:</b> <a href="${dir}${nextB.id}.html">${esc(plain(info(nextB, lang).title))}</a></p>`;
    h += `\n<footer>${L.foot} <a href="${dir}">${L.all.replace("← ", "")}</a></footer>`;
    fs.writeFileSync(path.join(PUB, url), page(lang, plain(I.title) + " — " + L.lib, I.ann.join(" ") || I.sub, url, hasOther ? otherDir + b.id + ".html" : null, h));
    sitemap.push(url);
  }
  // оглавление
  let h = `<nav><a href="/">← Claudix</a><a href="/books.html">${L.read}</a><a href="${otherDir}">${L.other}</a></nav>\n<h1>${L.lib}</h1>\n<p class="sub">${L.libSub}</p>`;
  for (const shelf of order) {
    const sb = list.filter(b => b.shelf === shelf); if (!sb.length) continue;
    h += `\n<h2>${shelf === "imp" ? (lang === "ru" ? "Импульс" : "Impulse") : (lang === "ru" ? "Лига Улиц" : "Street League")}</h2>\n<ul>`;
    h += sb.map(b => { const I = info(b, lang); return `<li><a href="${dir}${b.id}.html">${esc(plain(I.title))}</a> — ${esc(I.sub)}${I.ann[0] ? `. ${esc(I.ann[0])}` : ""}</li>`; }).join("\n");
    h += "</ul>";
  }
  h += `\n<footer>${L.foot}</footer>`;
  fs.writeFileSync(path.join(PUB, dir, "index.html"), page(lang, L.lib, L.libSub, dir, otherDir, h));
  sitemap.push(dir);
  console.log(lang + ": " + list.length + " книг");
}

// sitemap: добавить страницы книг, остальное не трогать
const smPath = path.join(PUB, "sitemap.xml"), today = new Date().toISOString().slice(0, 10);
let sm = fs.readFileSync(smPath, "utf8").replace(/\s*<url><loc>[^<]*\/books\/[^<]*<\/loc>.*?<\/url>/g, "");
sm = sm.replace("</urlset>", sitemap.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod></url>`).join("\n") + "\n</urlset>");
fs.writeFileSync(smPath, sm);
