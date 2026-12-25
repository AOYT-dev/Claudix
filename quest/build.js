// Готовит проект Android для Meta Quest: node build.js [папка со страницей для иконки]
// Дальше его собирает gradle в GitHub Actions (.github/workflows/quest.yml).
const fs = require("fs"), path = require("path"), http = require("http");
const { TwaManifest, TwaGenerator, ConsoleLog } = require("@meta-quest/bubblewrap-core");
const OUT = path.join(__dirname, "android"), PUB = path.join(__dirname, "../public"), APP = process.env.QUEST_APP_ID || "";
if (APP && !/^\d{6,25}$/.test(APP)) { console.error("QUEST_APP_ID: нужны только цифры, это «App ID» из кабинета Meta"); process.exit(1); }
(async () => {
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, "twa-manifest.json"), "utf8"));
  if (process.env.VERSION_CODE) j.appVersionCode = +process.env.VERSION_CODE;
  // иконку берём прямо из репозитория, чтобы сборка не ждала выкладки сайта
  const srv = http.createServer((q, r) => { const f = path.join(PUB, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (!f.startsWith(PUB) || !fs.existsSync(f)) { r.statusCode = 404; r.end(); return; } r.setHeader("content-type", f.endsWith(".png") ? "image/png" : "application/json"); r.end(fs.readFileSync(f)); });
  await new Promise(ok => srv.listen(0, "127.0.0.1", ok)); const here = "http://127.0.0.1:" + srv.address().port, site = "https://" + j.host;
  ["iconUrl", "webManifestUrl"].forEach(k => { j[k] = j[k].replace(site, here); }); const m = new TwaManifest(j); const bad = m.validate(); if (bad) throw new Error("twa-manifest: " + bad);
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true }); await new TwaGenerator().createTwaProject(OUT, m, new ConsoleLog("twa")); srv.close();
  // адреса возвращаем настоящие
  (function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/\.(gradle|xml|json|properties)$/.test(e.name)) { const t = fs.readFileSync(f, "utf8"); if (t.includes(here)) fs.writeFileSync(f, t.split(here).join(site)); } }); })(OUT);
  function edit(f, list) { const p = path.join(OUT, f); let s = fs.readFileSync(p, "utf8"); list.forEach(([a, b]) => { if (!s.includes(a)) throw new Error(f + ": не нашёл «" + a.slice(0, 60) + "»"); s = s.replace(a, b); }); fs.writeFileSync(p, s); }
  // своё окно запуска с проверкой покупки
  const jl = path.join(OUT, "app/src/main/java", ...j.packageId.split("."), "LauncherActivity.java"); if (!fs.existsSync(jl)) throw new Error("нет " + jl); fs.copyFileSync(path.join(__dirname, "LauncherActivity.java"), jl);
  edit("app/build.gradle", [["dependencies {", "dependencies {\n    implementation 'com.meta.horizon.platform.ovr:android-platform-sdk:77.0.1'"], ["defaultConfig {", "defaultConfig {\n        ndk { abiFilters 'arm64-v8a' }\n        resValue \"string\", \"questAppId\", \"" + APP + "\""]]);
  edit("app/src/main/AndroidManifest.xml", [["<meta-data\n            android:name=\"twa_generator\"", (APP ? "<meta-data android:name=\"com.meta.horizon.platform.ovr.OCULUS_APP_ID\" android:value=\"\\ " + APP + "\" />\n        " : "") + "<meta-data android:name=\"com.oculus.supportedDevices\" android:value=\"quest2|questpro|quest3|quest3s\" />\n        <meta-data\n            android:name=\"twa_generator\""], ["android:name=\"android.hardware.vr.headtracking\"\n        android:required=\"false\"", "android:name=\"android.hardware.vr.headtracking\"\n        android:required=\"true\""], ["<uses-permission android:name=\"com.oculus.permission.HAND_TRACKING\" />", ""]]);
  // jcenter закрыт, всё нужное есть в Maven Central
  const g = path.join(OUT, "build.gradle"); fs.writeFileSync(g, fs.readFileSync(g, "utf8").replace(/jcenter\(\)/g, "mavenCentral()"));
  console.log("готово:", OUT, "версия", j.appVersionCode, APP ? "с проверкой покупки" : "без App ID (пробная)"); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
