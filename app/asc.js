// Проверяет ключ App Store Connect и узнаёт Team ID по bundle ID приложения (печатает его в GITHUB_ENV).
const crypto = require("crypto"), fs = require("fs");
const die = (m) => { console.log("::error::" + m); process.exit(1); };
const { ASC_KEY_P8: raw, ASC_KEY_ID, ASC_ISSUER_ID, GITHUB_ENV, KEY_FILE } = process.env, BUNDLE = require("./app.json").expo.ios.bundleIdentifier;
["ASC_KEY_P8", "ASC_KEY_ID", "ASC_ISSUER_ID"].forEach((n) => { if (!(process.env[n] || "").trim()) die("Нет секрета " + n + ". Settings → Secrets and variables → Actions → New repository secret"); });
const id = ASC_KEY_ID.trim(), iss = ASC_ISSUER_ID.trim(), p8 = raw.replace(/\r/g, "").trim() + "\n";
let key; try { key = crypto.createPrivateKey(p8); } catch (e) { die("Текст в ASC_KEY_P8 не читается. Скопируй файл .p8 целиком (Ctrl+A), вместе со строками BEGIN и END"); }
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url"), now = Math.floor(Date.now() / 1000);
const head = b64({ alg: "ES256", kid: id, typ: "JWT" }) + "." + b64({ iss, iat: now - 30, exp: now + 600, aud: "appstoreconnect-v1" });
const jwt = head + "." + crypto.sign("sha256", Buffer.from(head), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");
(async () => {
  const get = (u) => fetch("https://api.appstoreconnect.apple.com/v1/" + u, { headers: { Authorization: "Bearer " + jwt } });
  const r = await get("bundleIds?filter[identifier]=" + BUNDLE + "&limit=200");
  if (r.status === 401) die("Apple не принял ключ. Проверь, что Key ID и Issuer ID от этого же ключа и что ключ не отключён");
  if (r.status === 403) die("У ключа мало прав: при создании нужен доступ Admin");
  if (!r.ok) die("Apple ответил " + r.status + ". Попробуй запустить ещё раз позже");
  const b = (await r.json()).data.find((x) => x.attributes.identifier === BUNDLE); if (!b) die("В аккаунте Apple нет приложения с ID " + BUNDLE);
  const a = await (await get("apps?filter[bundleId]=" + BUNDLE)).json(); if (!a.data || !a.data.length) die("В App Store Connect нет приложения " + BUNDLE);
  console.log("Ключ подходит, приложение найдено: " + a.data[0].attributes.name);
  fs.writeFileSync(KEY_FILE, p8, { mode: 0o600 }); fs.appendFileSync(GITHUB_ENV, "TEAM_ID=" + b.attributes.seedId + "\n");
})().catch((e) => die("Не достучался до Apple: " + e.message));
