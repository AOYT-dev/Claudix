// Claudix: аккаунты и облачные сохранения (Cloudflare Worker + D1).
// Пароли хранятся только как PBKDF2-хеш с солью. Сессия живёт 60 дней.

import { CHAT_SCHEMA, chatApi, chatHub, chatFor } from "./chat.js";

const NAME_RE = /^[A-Za-zА-Яа-яЁё0-9_-]{3,16}$/;
const GAMES = ["lemon", "liga", "viraj", "books", "nitro", "tower", "snow", "avatar"]; // avatar — внешность и купленные вещи; books — прогресс чтения и отметки «прочитано», в таблицу лидеров не идёт
const MAX_SAVE = 200000;
const SESSION_MS = 60 * 24 * 3600 * 1000;
const PBKDF2_ITER = 100000; // максимум, который разрешает Workers

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS users (uid TEXT PRIMARY KEY, name TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, created INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS sessions (th TEXT PRIMARY KEY, uid TEXT NOT NULL, exp INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS saves (uid TEXT NOT NULL, game TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL, score REAL NOT NULL DEFAULT 0, PRIMARY KEY (uid, game))",
  "CREATE TABLE IF NOT EXISTS fails (k TEXT PRIMARY KEY, n INTEGER NOT NULL, t INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS resets (th TEXT PRIMARY KEY, uid TEXT NOT NULL, exp INTEGER NOT NULL)",
  // Claudix Токены: один кошелёк на все игры. tlog — история (покупки, подарки разработчика).
  "CREATE TABLE IF NOT EXISTS wallets (uid TEXT PRIMARY KEY, tokens INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS tlog (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, delta INTEGER NOT NULL, what TEXT NOT NULL, t INTEGER NOT NULL)",
  // друзья: по строке в обе стороны. st 0 — мне пришла заявка, 1 — я отправил заявку, 2 — друзья
  "CREATE TABLE IF NOT EXISTS friends (uid TEXT NOT NULL, fid TEXT NOT NULL, st INTEGER NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, fid))",
  "CREATE TABLE IF NOT EXISTS blocks (uid TEXT NOT NULL, fid TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, fid))",
  // Трейд Деда Мороза: сколько обменял за день (в монетах Лиги) и какой подарок взял
  "CREATE TABLE IF NOT EXISTS trades (uid TEXT NOT NULL, day INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, gift TEXT, PRIMARY KEY (uid, day))",
  ...CHAT_SCHEMA,
];
const RENAME_MS = 7 * 24 * 3600 * 1000;
const FRIENDS_MAX = 100;
const EMAIL_RE = /^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,24}$/i;
const RESET_MS = 3600 * 1000;

let ready = null;
async function migrate(env) {
  await env.DB.batch(SCHEMA.map((q) => env.DB.prepare(q)));
  // База могла быть создана до таблицы лидеров: докидываем колонку score и считаем очки для старых сохранений.
  const cols = await env.DB.prepare("PRAGMA table_info(saves)").all();
  if (!(cols.results || []).some((c) => c.name === "score")) {
    await env.DB.prepare("ALTER TABLE saves ADD COLUMN score REAL NOT NULL DEFAULT 0").run();
    const rows = await env.DB.prepare("SELECT uid, game, data FROM saves").all();
    for (const r of rows.results || []) {
      await env.DB.prepare("UPDATE saves SET score = ?3 WHERE uid = ?1 AND game = ?2").bind(r.uid, r.game, scoreOf(r.game, r.data)).run();
    }
  }
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS saves_top ON saves (game, score DESC)").run();
  // почта (необязательная) — только для восстановления пароля
  const ucols = await env.DB.prepare("PRAGMA table_info(users)").all();
  if (!(ucols.results || []).some((c) => c.name === "email")) await env.DB.prepare("ALTER TABLE users ADD COLUMN email TEXT").run();
  await env.DB.prepare("CREATE INDEX IF NOT EXISTS users_email ON users (email)").run();
  // смена ника: uid остаётся прежним навсегда (на нём висят сохранения и друзья), а входят по login — нынешнему нику маленькими буквами
  if (!(ucols.results || []).some((c) => c.name === "login")) await env.DB.prepare("ALTER TABLE users ADD COLUMN login TEXT").run();
  if (!(ucols.results || []).some((c) => c.name === "named")) await env.DB.prepare("ALTER TABLE users ADD COLUMN named INTEGER NOT NULL DEFAULT 0").run();
  await env.DB.prepare("UPDATE users SET login = uid WHERE login IS NULL").run();
  await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS users_login ON users (login)").run();
}
function init(env) {
  if (!ready) ready = migrate(env).catch((e) => { ready = null; throw e; });
  return ready;
}

const HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: HEADERS });
const fail = (code, status) => json({ error: code }, status);

const b64 = (bytes) => { let s = ""; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s); };
const unb64 = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function hashPw(pw, saltB64) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: unb64(saltB64), iterations: PBKDF2_ITER, hash: "SHA-256" }, key, 256);
  return b64(bits);
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function sha(text) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))); }
function newToken() { const a = crypto.getRandomValues(new Uint8Array(32)); return b64(a).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }

async function body(req, limit = MAX_SAVE * 2 + 5000) {
  const text = await req.text();
  if (text.length > limit) throw new HttpError("too_big", 413);
  try { const o = JSON.parse(text || "{}"); if (o && typeof o === "object") return o; } catch (e) { /* ниже */ }
  throw new HttpError("bad_json", 400);
}
class HttpError extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }

// ---- защита от перебора ----
async function blocked(env, key, max, windowMs) {
  const r = await env.DB.prepare("SELECT n, t FROM fails WHERE k = ?1").bind(key).first();
  return !!r && Date.now() - r.t < windowMs && r.n >= max;
}
async function bump(env, key, windowMs) {
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO fails (k, n, t) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET " +
    "n = CASE WHEN ?2 - t < ?3 THEN n + 1 ELSE 1 END, t = CASE WHEN ?2 - t < ?3 THEN t ELSE ?2 END"
  ).bind(key, now, windowMs).run();
}
const clearFails = (env, key) => env.DB.prepare("DELETE FROM fails WHERE k = ?1").bind(key).run();

// ---- почта ----
// ник → uid: по нынешнему нику, а если такого нет — по прежнему (старый ник остаётся за хозяином)
async function uidOf(env, name) { const k = name.toLowerCase(), r = await env.DB.prepare("SELECT uid FROM users WHERE login = ?1 OR uid = ?1 ORDER BY login = ?1 DESC LIMIT 1").bind(k).first(); return r ? r.uid : null; }
async function nameBusy(env, name, me) { const r = await env.DB.prepare("SELECT uid FROM users WHERE (login = ?1 OR uid = ?1) AND uid <> ?2 LIMIT 1").bind(name.toLowerCase(), me || "").first(); return !!r; }
function cleanEmail(v) { const e = typeof v === "string" ? v.trim().toLowerCase() : ""; return e && EMAIL_RE.test(e) && e.length <= 254 ? e : null; }
function maskEmail(e) { if (!e) return null; const [a, d] = e.split("@"); return (a.length <= 2 ? a[0] + "*" : a[0] + "***" + a[a.length - 1]) + "@" + d; }
const mailOn = (env) => !!(env.RESEND_API_KEY && env.MAIL_FROM);
// письмо через Resend (ключ RESEND_API_KEY и адрес отправителя MAIL_FROM задаются секретами в Cloudflare)
async function sendMail(env, to, subject, text, html) {
  if (!mailOn(env)) return false;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text, html }),
  });
  return r.ok;
}
async function setPassword(env, uid, pw) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET salt = ?2, hash = ?3 WHERE uid = ?1").bind(uid, salt, await hashPw(pw, salt)),
    env.DB.prepare("DELETE FROM sessions WHERE uid = ?1").bind(uid),
    env.DB.prepare("DELETE FROM resets WHERE uid = ?1").bind(uid),
  ]);
}

// ---- сессии ----
async function startSession(env, uid) {
  const token = newToken();
  await env.DB.prepare("INSERT INTO sessions (th, uid, exp) VALUES (?1, ?2, ?3)").bind(await sha(token), uid, Date.now() + SESSION_MS).run();
  return token;
}
async function authToken(env, token) {
  if (!/^[\w-]{20,80}$/.test(token || "")) return null;
  const th = await sha(token);
  const row = await env.DB.prepare("SELECT s.uid AS uid, u.name AS name, s.exp AS exp FROM sessions s JOIN users u ON u.uid = s.uid WHERE s.th = ?1").bind(th).first();
  if (!row) return null;
  if (row.exp < Date.now()) { await env.DB.prepare("DELETE FROM sessions WHERE th = ?1").bind(th).run(); return null; }
  return { uid: row.uid, name: row.name, th };
}
async function auth(env, req) {
  const m = /^Bearer ([\w-]{20,80})$/.exec(req.headers.get("authorization") || "");
  return m ? authToken(env, m[1]) : null;
}
// Очки для таблицы лидеров: Лимонный Икс считается по общему иксу, Лига Улиц по лучшей волне.
// Данные приходят с устройства игрока, так что это честная игра без защиты от подделки.
const LEMON_TIERS = [2, 3, 5, 10, 20, 50, 100, 300, 1000];
function scoreOf(game, str) {
  try {
    const o = JSON.parse(str);
    if (game === "lemon") {
      let m = 1;
      LEMON_TIERS.forEach((t, i) => { if (Array.isArray(o.tiers) && o.tiers[i]) m *= t; });
      m *= Math.pow(2, Math.min(Math.max(0, Math.floor(+o.inf || 0)), 900));
      return m <= 1 ? 0 : (Number.isFinite(m) ? m : 1e300); // без иксов в таблицу не попадаешь
    }
    if (game === "liga") return Math.min(Math.max(0, Math.floor(+o.best || 0)), 1e6);
    if (game === "tower") return Math.min(Math.max(0, Math.floor(+o.best || 0)), 5000); // Лимонная башня: больше всего ящиков
    if (game === "nitro") return Math.min(Math.max(0, Math.floor(+o.best || 0)), 1e6); // Нитро-Кола: лучший забег в метрах
    if (game === "viraj") {
      // Вираж-9: лучший круг на трассе «Закат». Таблица сортирует по убыванию, поэтому храним 100000 / секунды.
      const t = o.bests && typeof o.bests === "object" ? +o.bests["0"] : 0;
      return Number.isFinite(t) && t >= 20 && t < 3600 ? 100000 / t : 0; // быстрее 20 секунд круг не проехать
    }
  } catch (e) { /* ниже */ }
  return 0;
}
function validSave(str) {
  if (typeof str !== "string" || str.length > MAX_SAVE) return false;
  try { const o = JSON.parse(str); return !!o && typeof o === "object" && !Array.isArray(o); } catch (e) { return false; }
}


// ---- подарки от разработчика (меняют сохранение Лиги Улиц игрока) ----
const LIGA_HEROES = ["cobalt", "storm", "shade", "graviton", "flame", "abyss", "virus", "phantom", "titan", "chronos", "sol", "sirius", "beta", "keeper", "mine", "echo"];
// «Мой герой» из аватара: генератор выбирает одну из MINE_AB_N способностей (номер в сохранении Лиги, myAb)
const MINE_AB_N = 16;

// ---- магазин за токены: цена в токенах и что игрок получает (то же, что подарок разработчика) ----
const SHOP = {
  "liga-5k": { price: 50, game: "liga", money: 5000 },
  "liga-25k": { price: 200, game: "liga", money: 25000 },
  "liga-100k": { price: 700, game: "liga", money: 100000 },
  "viraj-10k": { price: 50, game: "viraj", amount: 10000 },
  "viraj-50k": { price: 200, game: "viraj", amount: 50000 },
  "viraj-200k": { price: 700, game: "viraj", amount: 200000 },
  // "car-ghostx": { price: 3000, game: "viraj", car: "ghostx" }, // эксклюзивная машина Виража-9 — пока спрятана, дизайн решаем
  "lemon-inf": { price: 100, game: "lemon", inf: 1 },
};
[20, 30, 50, 80, 120, 200, 300, 500, 900].forEach((price, i) => { SHOP["lemon-x" + i] = { price, game: "lemon", tiers: [i] }; });
// Хранитель Вирус — только за токены
Object.entries({ storm: 30, shade: 60, graviton: 100, flame: 150, abyss: 250, virus: 350, phantom: 400, titan: 450, chronos: 500, sol: 900, keeper: 30000 })
  .forEach(([hero, price]) => { SHOP["hero-" + hero] = { price, game: "liga", hero }; });
// свой герой из аватара и перегенерация его способности
SHOP["hero-mine"] = { price: 15000, game: "liga", hero: "mine" };
SHOP["mine-reroll"] = { price: 2000, game: "liga", mineRoll: 1 };
const MAX_TOKENS = 1e9;
const VIRAJ_TOK_CARS = ["ghostx"];

async function tokensOf(env, uid) {
  const r = await env.DB.prepare("SELECT tokens FROM wallets WHERE uid = ?1").bind(uid).first();
  return r ? r.tokens : 0;
}
// разработчик: добавить (или забрать, если минус) токены игроку
async function tokensTo(env, b) {
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!NAME_RE.test(name)) return fail("bad_name", 400);
  const uid = b.uid || (await uidOf(env, name)) || name.toLowerCase();
  const u = await env.DB.prepare("SELECT name FROM users WHERE uid = ?1").bind(uid).first();
  if (!u) return fail("no_user", 404);
  const amount = Math.trunc(+b.amount || 0);
  if (!amount) return fail("empty", 400);
  if (Math.abs(amount) > MAX_TOKENS) return fail("bad_amount", 400);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO wallets (uid, tokens) VALUES (?1, 0) ON CONFLICT(uid) DO NOTHING").bind(uid),
    env.DB.prepare("UPDATE wallets SET tokens = MIN(?2, MAX(0, tokens + ?3)) WHERE uid = ?1").bind(uid, MAX_TOKENS, amount),
    env.DB.prepare("INSERT INTO tlog (uid, delta, what, t) VALUES (?1, ?2, 'dev', ?3)").bind(uid, amount, Date.now()),
  ]);
  return json({ ok: true, name: u.name, game: "tokens", amount, total: await tokensOf(env, uid) });
}
// игрок: купить товар из SHOP. Сначала списываем токены (только если хватает), потом выдаём; не получилось — возвращаем.
async function buyItem(env, me, id) {
  const it = Object.prototype.hasOwnProperty.call(SHOP, id) ? SHOP[id] : null;
  if (!it) return fail("bad_item", 404);
  const row = await env.DB.prepare("SELECT data FROM saves WHERE uid = ?1 AND game = ?2").bind(me.uid, it.game).first();
  let o = {}; if (row) { try { o = JSON.parse(row.data) || {}; } catch (e) { o = {}; } }
  if (it.hero && (it.hero === "cobalt" || (Array.isArray(o.owned) && o.owned.includes(it.hero)))) return fail("owned", 409);
  if (it.tiers && Array.isArray(o.tiers) && o.tiers[it.tiers[0]]) return fail("owned", 409);
  if (it.car && Array.isArray(o.owned) && o.owned.includes(it.car)) return fail("owned", 409);
  if (it.mineRoll && !(Array.isArray(o.owned) && o.owned.includes("mine"))) return fail("not_owned", 409);
  const r = await env.DB.prepare("UPDATE wallets SET tokens = tokens - ?2 WHERE uid = ?1 AND tokens >= ?2").bind(me.uid, it.price).run();
  if (r.meta.changes !== 1) return fail("no_tokens", 402);
  const g = await giftTo(env, Object.assign({ name: me.name }, it, { uid: me.uid }));
  if (g.status !== 200) {
    await env.DB.prepare("UPDATE wallets SET tokens = tokens + ?2 WHERE uid = ?1").bind(me.uid, it.price).run();
    return g;
  }
  await env.DB.prepare("INSERT INTO tlog (uid, delta, what, t) VALUES (?1, ?2, ?3, ?4)").bind(me.uid, -it.price, "buy:" + id, Date.now()).run();
  return json({ ok: true, item: id, tokens: await tokensOf(env, me.uid) });
}
async function giftTo(env, b) {
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!NAME_RE.test(name)) return fail("bad_name", 400);
  const uid = b.uid || (await uidOf(env, name)) || name.toLowerCase();
  const u = await env.DB.prepare("SELECT name FROM users WHERE uid = ?1").bind(uid).first();
  if (!u) return fail("no_user", 404);
  const game = typeof b.game === "string" ? b.game : "liga";
  if (!["liga", "lemon", "viraj"].includes(game)) return fail("bad_game", 400);
  // что дарим: Лига Улиц — монеты, скиллпойнты, герой; Лимонный Икс — лимоны; Вираж-9 — монеты
  const money = Math.floor(+b.money || 0), sp = Math.floor(+b.sp || 0), hero = typeof b.hero === "string" ? b.hero : "";
  const amount = Math.floor(+b.amount || 0);
  // Вираж-9: машина, которую продают только за токены
  const car = typeof b.car === "string" ? b.car : "";
  if (car && (game !== "viraj" || !VIRAJ_TOK_CARS.includes(car))) return fail("bad_car", 400);
  // иксы Лимонного Икса: номера обычных иксов (0–8) и сколько раз добавить «Икс без конца»
  const tiers = Array.isArray(b.tiers) ? [...new Set(b.tiers.map((t) => Math.floor(+t)))] : [], inf = Math.floor(+b.inf || 0);
  if (tiers.some((t) => !(t >= 0 && t < LEMON_TIERS.length)) || inf < 0 || inf > 900) return fail("bad_amount", 400);
  // скорость Лимонного Икса: лимонов в секунду без иксов, выдаётся заводами (170/с), плантациями (14/с) и деревьями (1/с)
  const ps = Math.floor(+b.ps || 0);
  if (!(ps >= 0) || ps > 1e200) return fail("bad_amount", 400); // до гугола в квадрате
  if (game === "liga") {
    if (money < 0 || money > 1e7 || sp < 0 || sp > 100) return fail("bad_amount", 400);
    if (hero && !LIGA_HEROES.includes(hero)) return fail("bad_hero", 400);
    if (!money && !sp && !hero && !b.mineRoll) return fail("empty", 400);
  } else if (game === "lemon" && (tiers.length || inf || ps)) {
    if (amount < 0 || amount > 1e100) return fail("bad_amount", 400);
  } else if (game === "viraj" && car) {
    if (amount < 0 || amount > 1e7) return fail("bad_amount", 400);
  } else {
    if (!(amount > 0)) return fail("empty", 400);
    if (amount > (game === "lemon" ? 1e100 : 1e7)) return fail("bad_amount", 400); // лимоны до гугола (10^100)
  }
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await env.DB.prepare("SELECT data, updated FROM saves WHERE uid = ?1 AND game = ?2").bind(uid, game).first();
    let o = game === "liga" ? { money: 0, owned: ["cobalt"], sel: "cobalt", best: 0, pwr: 0, rad: 0 } : game === "viraj" ? { v: 1 } : {};
    if (row) { try { const p = JSON.parse(row.data); if (p && typeof p === "object" && !Array.isArray(p)) o = p; } catch (e) { /* возьмём чистое */ } }
    let total;
    if (game === "liga") {
      o.money = Math.min(1e9, Math.max(0, Math.floor(+o.money || 0)) + money);
      o.sp = Math.min(999, Math.max(0, Math.floor(+o.sp || 0)) + sp);
      if (!Array.isArray(o.owned)) o.owned = ["cobalt"];
      if (hero && !o.owned.includes(hero)) o.owned.push(hero);
      // «Мой герой»: при покупке и при перегенерации выпадает новая способность (не та же, что была)
      if ((hero === "mine" && !(Number.isInteger(o.myAb) && o.myAb >= 0)) || b.mineRoll) {
        const cur = Number.isInteger(o.myAb) && o.myAb >= 0 ? o.myAb : -1; let n = cur;
        while (n === cur) n = Math.floor(Math.random() * MINE_AB_N);
        o.myAb = n; o.myAbN = Math.max(0, Math.floor(+o.myAbN || 0)) + 1;
      }
      total = o.money;
    } else if (game === "lemon") {
      const cur = typeof o.lemons === "number" && isFinite(o.lemons) && o.lemons > 0 ? o.lemons : 0;
      if (amount > 0) o.lemons = Math.min(1e300, cur + amount);
      if (tiers.length) { const had = Array.isArray(o.tiers) ? o.tiers : []; o.tiers = LEMON_TIERS.map((_, i) => !!had[i] || tiers.includes(i)); }
      if (inf) o.inf = Math.min(900, Math.max(0, Math.floor(+o.inf || 0)) + inf);
      if (ps) {
        const g = [0, 1, 2].map((i) => (Array.isArray(o.gens) && Number.isFinite(+o.gens[i]) && +o.gens[i] > 0 ? Math.floor(+o.gens[i]) : 0));
        // большие числа целиком заводами: дробная часть там всё равно теряется
        const f = Math.floor(ps / 170), pl = ps > 1e15 ? 0 : Math.floor((ps - f * 170) / 14), t = ps > 1e15 ? 0 : ps - f * 170 - pl * 14;
        o.gens = [g[0] + t, g[1] + pl, Math.min(1e300, g[2] + f)];
      }
      total = o.lemons || 0;
    } else {
      o.coins = Math.min(1e9, Math.max(0, Math.floor(+o.coins || 0)) + amount); total = o.coins;
      if (car) { if (!Array.isArray(o.owned)) o.owned = ["junk"]; if (!o.owned.includes(car)) o.owned.push(car); }
    }
    const data = JSON.stringify(o), now = Math.max(Date.now(), (row ? row.updated : 0) + 1);
    let changed;
    if (row) changed = (await env.DB.prepare("UPDATE saves SET data = ?3, updated = ?4, score = ?6 WHERE uid = ?1 AND game = ?2 AND updated = ?5").bind(uid, game, data, now, row.updated, scoreOf(game, data)).run()).meta.changes === 1;
    else changed = (await env.DB.prepare("INSERT OR IGNORE INTO saves (uid, game, data, updated, score) VALUES (?1, ?2, ?3, ?4, ?5)").bind(uid, game, data, now, scoreOf(game, data)).run()).meta.changes === 1;
    if (changed) return json({ ok: true, name: u.name, game, money, sp, hero, amount, tiers, inf, ps, total });
  }
  return fail("busy", 409);
}

// ---- маршруты ----
// ---------- Трейд Деда Мороза ----------
// w — сколько монет Лиги стоит одна единица; key — где валюта лежит в сохранении игры.
// Деньги Гавани живут на устройстве (открытый мир), их списывает и зачисляет сама страница, сервер считает курс и лимит.
const TRADE = { liga: { w: 1, key: "money" }, viraj: { w: 1.25, key: "coins" }, gavan: { w: 1, key: null }, nitro: { w: 5, key: "caps" } };
const TRADE_IDS = Object.keys(TRADE), TRADE_FEE = 40, TRADE_FEE_DAY = 20, TRADE_LIMIT = 20000, TRADE_END = Date.UTC(2027, 1, 1, 22, 0, 0); // до конца 1 февраля 2027 (UTC+2)
const tradeDay = (now) => Math.floor((now + 2 * 3600e3) / 864e5), tradeStar = (day) => ["gavan", "viraj", "nitro", "liga"][day % 4];
export function tradeCount(from, to, n, day) { const fee = tradeStar(day) === to ? TRADE_FEE_DAY : TRADE_FEE; return { fee, got: Math.floor(n * TRADE[from].w * (100 - fee) / 100 / TRADE[to].w + 1e-9) }; }
async function trade(env, me, req, path) {
  const now = Date.now(), day = tradeDay(now), row = await env.DB.prepare("SELECT used, gift FROM trades WHERE uid = ?1 AND day = ?2").bind(me.uid, day).first();
  const used = row ? row.used : 0, info = { end: TRADE_END, day, star: tradeStar(day), fee: TRADE_FEE, feeDay: TRADE_FEE_DAY, limit: TRADE_LIMIT, left: Math.max(0, TRADE_LIMIT - used), gift: row && row.gift ? row.gift : null, next: (day + 1) * 864e5 - 2 * 3600e3 - now, w: Object.fromEntries(TRADE_IDS.map((k) => [k, TRADE[k].w])) };
  if (req.method === "GET") return json(info);
  if (now >= TRADE_END) return fail("closed", 410);
  if (await blocked(env, "td:" + me.uid, 40, 60e3)) return fail("slow_down", 429);
  await bump(env, "td:" + me.uid, 60e3);
  const saveOf = async (g) => { const r = await env.DB.prepare("SELECT data, updated FROM saves WHERE uid = ?1 AND game = ?2").bind(me.uid, g).first(); if (!r) return null; try { const o = JSON.parse(r.data); return o && typeof o === "object" ? { o, t: r.updated } : null; } catch (e) { return null; } };
  const have = (S, g) => Math.max(0, Math.floor(+S.o[TRADE[g].key] || 0));
  const put = (S, g, v) => { S.o[TRADE[g].key] = v; const d = JSON.stringify(S.o); return env.DB.prepare("UPDATE saves SET data = ?3, updated = ?4, score = ?5 WHERE uid = ?1 AND game = ?2 AND updated = ?6").bind(me.uid, g, d, Math.max(now, S.t + 1), scoreOf(g, d), S.t); };
  if (path === "/api/trade/gift") { // раз в день: 100–300 монет Лиги в случайной валюте
    if (info.gift) return fail("taken", 409);
    const q0 = await body(req, 200).catch(() => ({})), can = [], S = {}; for (const g of ["liga", "viraj", "nitro"]) if ((S[g] = await saveOf(g))) can.push(g);
    if (!(q0 && q0.no === "gavan") || !can.length) can.push("gavan"); // приложение просит подарок не деньгами Гавани
    const rnd = crypto.getRandomValues(new Uint32Array(2)), g = can[rnd[0] % can.length], n = Math.max(1, Math.round((100 + rnd[1] % 201) / TRADE[g].w)), tag = g + ":" + n;
    const r = await env.DB.prepare("INSERT INTO trades (uid, day, used, gift) VALUES (?1, ?2, 0, ?3) ON CONFLICT(uid, day) DO UPDATE SET gift = ?3 WHERE gift IS NULL").bind(me.uid, day, tag).run();
    if (r.meta.changes !== 1) return fail("taken", 409);
    if (g !== "gavan") { const q = await put(S[g], g, have(S[g], g) + n).run(); if (q.meta.changes !== 1) { await env.DB.prepare("UPDATE trades SET gift = NULL WHERE uid = ?1 AND day = ?2").bind(me.uid, day).run(); return fail("conflict", 409); } }
    return json({ ok: true, to: g, got: n });
  }
  if (req.method !== "POST") return fail("not_found", 404);
  const b = await body(req, 1000), from = b.from, to = b.to, n = b.n;
  if (!TRADE_IDS.includes(from) || !TRADE_IDS.includes(to) || from === to || !Number.isInteger(n) || n < 1 || n > 1e6) return fail("bad_trade", 400);
  const { fee, got } = tradeCount(from, to, n, day), worth = Math.ceil(got * TRADE[to].w); if (got < 1) return fail("too_small", 400);
  if (worth > info.left) return json({ error: "limit", left: info.left }, 400);
  const A = from === "gavan" ? null : await saveOf(from), Z = to === "gavan" ? null : await saveOf(to);
  if (from !== "gavan" && !A) return fail("no_money", 402); if (to !== "gavan" && !Z) return json({ error: "no_save", game: to }, 409);
  if (A && have(A, from) < n) return fail("no_money", 402);
  // сначала занимаем лимит, потом меняем обе игры; не вышло — возвращаем
  await env.DB.prepare("INSERT OR IGNORE INTO trades (uid, day, used) VALUES (?1, ?2, 0)").bind(me.uid, day).run();
  const lim2 = await env.DB.prepare("UPDATE trades SET used = used + ?3 WHERE uid = ?1 AND day = ?2 AND used + ?3 <= ?4").bind(me.uid, day, worth, TRADE_LIMIT).run(); if (lim2.meta.changes !== 1) return json({ error: "limit", left: info.left }, 400);
  const back = () => env.DB.prepare("UPDATE trades SET used = MAX(0, used - ?3) WHERE uid = ?1 AND day = ?2").bind(me.uid, day, worth).run();
  if (A) { const r = await put(A, from, have(A, from) - n).run(); if (r.meta.changes !== 1) { await back(); return fail("conflict", 409); } }
  if (Z) {
    const r = await put(Z, to, have(Z, to) + got).run();
    if (r.meta.changes !== 1) { // получатель успел сохраниться с другого устройства: возвращаем взятое
      if (A) { const A2 = await saveOf(from); if (A2) await put(A2, from, have(A2, from) + n).run(); }
      await back(); return fail("conflict", 409);
    }
  }
  return json({ ok: true, from, to, n, got, fee, left: info.left - worth });
}

async function route(req, env) {
  const url = new URL(req.url);
  const path = url.pathname;
  const ip = req.headers.get("cf-connecting-ip") || "x";

  if (req.method === "GET" && path === "/api/name") {
    const n = (url.searchParams.get("n") || "").trim();
    if (!NAME_RE.test(n)) return json({ valid: false, free: false });
    const who = await auth(env, req); // свой прежний ник можно вернуть
    return json({ valid: true, free: !(await nameBusy(env, n, who && who.uid)) });
  }

  const mt = /^\/api\/top\/([a-z]+)$/.exec(path);
  if (req.method === "GET" && mt) {
    const game = mt[1];
    if (!GAMES.includes(game)) return fail("bad_game", 404);
    const rows = await env.DB.prepare(
      "SELECT u.name AS name, s.uid AS uid, s.score AS score FROM saves s JOIN users u ON u.uid = s.uid WHERE s.game = ?1 AND s.score > 0 ORDER BY s.score DESC, s.updated ASC LIMIT 20"
    ).bind(game).all();
    const out = { top: (rows.results || []).map((r) => ({ name: r.name, uid: r.uid, score: r.score })), me: null };
    const who = await auth(env, req);
    if (who) {
      const mine = await env.DB.prepare("SELECT score FROM saves WHERE uid = ?1 AND game = ?2").bind(who.uid, game).first();
      if (mine && mine.score > 0) {
        const ahead = await env.DB.prepare("SELECT COUNT(*) AS n FROM saves WHERE game = ?1 AND score > ?2").bind(game, mine.score).first();
        out.me = { uid: who.uid, score: mine.score, rank: (ahead ? ahead.n : 0) + 1 };
      }
    }
    return json(out);
  }

  if (req.method === "POST" && path === "/api/register") {
    const b = await body(req);
    const name = typeof b.name === "string" ? b.name.trim() : "";
    const pw = typeof b.password === "string" ? b.password : "";
    if (!NAME_RE.test(name)) return fail("bad_name", 400);
    if (pw.length < 4 || pw.length > 64) return fail("bad_password", 400);
    const email = b.email ? cleanEmail(b.email) : null;
    if (b.email && !email) return fail("bad_email", 400);
    if (await blocked(env, "r:" + ip, 10, 3600e3)) return fail("slow_down", 429);
    const uid = name.toLowerCase();
    if (await nameBusy(env, name)) return fail("taken", 409);
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await hashPw(pw, salt);
    const now = Date.now();
    try {
      await env.DB.prepare("INSERT INTO users (uid, name, salt, hash, created, email, login) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?1)").bind(uid, name, salt, hash, now, email).run();
    } catch (e) {
      if (/UNIQUE|constraint/i.test(String(e && e.message))) return fail("taken", 409);
      throw e;
    }
    const saves = b.saves && typeof b.saves === "object" ? b.saves : {};
    for (const g of GAMES) {
      if (validSave(saves[g])) await env.DB.prepare("INSERT OR IGNORE INTO saves (uid, game, data, updated, score) VALUES (?1, ?2, ?3, ?4, ?5)").bind(uid, g, saves[g], now, scoreOf(g, saves[g])).run();
    }
    await bump(env, "r:" + ip, 3600e3);
    return json({ token: await startSession(env, uid), user: uid, name });
  }

  if (req.method === "POST" && path === "/api/login") {
    const b = await body(req);
    const name = typeof b.name === "string" ? b.name.trim() : "";
    const pw = typeof b.password === "string" ? b.password : "";
    if (!NAME_RE.test(name) || pw.length < 1 || pw.length > 64) return fail("bad_login", 401);
    const login = name.toLowerCase(), uid = (await uidOf(env, name)) || login;
    if ((await blocked(env, "l:" + uid, 10, 600e3)) || (await blocked(env, "li:" + ip, 40, 600e3))) return fail("slow_down", 429);
    const u = await env.DB.prepare("SELECT name, salt, hash FROM users WHERE uid = ?1").bind(uid).first();
    // Для несуществующего ника считаем такой же хеш, чтобы ответ шёл за то же время.
    const calc = await hashPw(pw, u ? u.salt : b64(new Uint8Array(16)));
    if (!u || !same(calc, u.hash)) {
      await bump(env, "l:" + uid, 600e3); await bump(env, "li:" + ip, 600e3);
      return fail("bad_login", 401);
    }
    await clearFails(env, "l:" + uid);
    return json({ token: await startSession(env, uid), user: uid, name: u.name });
  }

  // Забыли пароль: письмо со ссылкой на почту аккаунта. Ответ всегда одинаковый, чтобы не выдавать, у кого есть почта.
  if (req.method === "POST" && path === "/api/forgot") {
    if (!mailOn(env)) return fail("mail_off", 503);
    const b = await body(req, 2000);
    const who = typeof b.who === "string" ? b.who.trim() : "";
    if (!who || who.length > 254) return fail("bad_name", 400);
    if ((await blocked(env, "f:" + ip, 6, 3600e3)) || (await blocked(env, "fw:" + who.toLowerCase(), 3, 3600e3))) return fail("slow_down", 429);
    await bump(env, "f:" + ip, 3600e3); await bump(env, "fw:" + who.toLowerCase(), 3600e3);
    const em = cleanEmail(who);
    const rows = em
      ? (await env.DB.prepare("SELECT uid, name, email FROM users WHERE email = ?1 LIMIT 5").bind(em).all()).results || []
      : [await env.DB.prepare("SELECT uid, name, email FROM users WHERE uid = ?1").bind((await uidOf(env, who)) || "").first()].filter(Boolean);
    for (const u of rows) {
      if (!u.email) continue;
      const token = newToken();
      await env.DB.prepare("INSERT INTO resets (th, uid, exp) VALUES (?1, ?2, ?3)").bind(await sha(token), u.uid, Date.now() + RESET_MS).run();
      const link = url.origin + "/#reset=" + token;
      await sendMail(env, u.email, "Claudix: новый пароль для " + u.name,
        "Привет, " + u.name + "!\n\nКто-то (надеемся, ты) попросил новый пароль для аккаунта Claudix. Открой ссылку, она работает 1 час:\n" + link + "\n\nЕсли это был не ты, просто ничего не делай: пароль не изменится.",
        "<p>Привет, <b>" + u.name + "</b>!</p><p>Кто-то (надеемся, ты) попросил новый пароль для аккаунта Claudix. Ссылка работает 1 час:</p><p><a href=\"" + link + "\">Придумать новый пароль</a></p><p style=\"color:#777\">Если это был не ты, просто ничего не делай: пароль не изменится.</p>");
    }
    return json({ ok: true });
  }
  if (req.method === "POST" && path === "/api/reset") {
    const b = await body(req, 2000);
    const token = typeof b.token === "string" ? b.token : "", pw = typeof b.password === "string" ? b.password : "";
    if (pw.length < 4 || pw.length > 64) return fail("bad_password", 400);
    if (!/^[\w-]{20,80}$/.test(token)) return fail("bad_token", 400);
    if (await blocked(env, "rs:" + ip, 20, 3600e3)) return fail("slow_down", 429);
    const th = await sha(token);
    const row = await env.DB.prepare("SELECT r.uid AS uid, r.exp AS exp, u.name AS name FROM resets r JOIN users u ON u.uid = r.uid WHERE r.th = ?1").bind(th).first();
    if (!row || row.exp < Date.now()) { await bump(env, "rs:" + ip, 3600e3); return fail("bad_token", 400); }
    await setPassword(env, row.uid, pw);
    return json({ ok: true, name: row.name });
  }

  // Окно разработчика: новый пароль игроку, который забыл свой (если почты нет)
  if (req.method === "POST" && path === "/api/admin/password") {
    if (!env.ADMIN_KEY || String(env.ADMIN_KEY).length < 8) return fail("off", 404);
    if (await blocked(env, "a:" + ip, 8, 600e3)) return fail("slow_down", 429);
    const key = req.headers.get("x-admin-key") || "";
    if (!same(await sha(key), await sha(String(env.ADMIN_KEY)))) { await bump(env, "a:" + ip, 600e3); return fail("bad_key", 401); }
    const b = await body(req, 2000);
    const name = typeof b.name === "string" ? b.name.trim() : "", pw = typeof b.password === "string" ? b.password : "";
    if (!NAME_RE.test(name)) return fail("bad_name", 400);
    if (pw.length < 4 || pw.length > 64) return fail("bad_password", 400);
    const uid = await uidOf(env, name), u = uid && await env.DB.prepare("SELECT name FROM users WHERE uid = ?1").bind(uid).first();
    if (!u) return fail("no_user", 404);
    await setPassword(env, uid, pw);
    return json({ ok: true, name: u.name });
  }

  // Окно разработчика: подарок игроку по нику. Работает только если в Cloudflare задан секрет ADMIN_KEY.
  if (req.method === "POST" && path === "/api/admin/gift") {
    if (!env.ADMIN_KEY || String(env.ADMIN_KEY).length < 8) return fail("off", 404);
    if (await blocked(env, "a:" + ip, 8, 600e3)) return fail("slow_down", 429);
    const key = req.headers.get("x-admin-key") || "";
    if (!same(await sha(key), await sha(String(env.ADMIN_KEY)))) { await bump(env, "a:" + ip, 600e3); return fail("bad_key", 401); }
    const gb = await body(req);
    return gb.game === "tokens" ? tokensTo(env, gb) : giftTo(env, gb);
  }

  if (path === "/api/room" || path === "/api/race") {
    // WebSocket не умеет слать заголовок Authorization, поэтому токен едет как подпротокол.
    if (req.headers.get("upgrade") !== "websocket") return fail("expected_websocket", 426);
    const proto = (req.headers.get("sec-websocket-protocol") || "").split(",")[0].trim();
    const who = await authToken(env, proto);
    if (!who) return fail("unauthorized", 401);
    // гонки Виража живут в отдельном экземпляре комнаты, чтобы не смешиваться с лобби Лиги
    const race = path === "/api/race";
    return env.ROOM.get(env.ROOM.idFromName(race ? "race" : "main")).fetch("https://room.internal/ws", {
      headers: { upgrade: "websocket", "x-uid": who.uid, "x-name": who.name, "x-proto": proto, "x-mode": race ? "race" : "" },
    });
  }

  // Ржавая Гавань онлайн: общий город (их несколько, пускаем туда, где есть место) или комната друзей по коду
  if (path === "/api/city") {
    if (req.headers.get("upgrade") !== "websocket") return fail("expected_websocket", 426);
    const proto = (req.headers.get("sec-websocket-protocol") || "").split(",")[0].trim();
    const who = await authToken(env, proto);
    if (!who) return fail("unauthorized", 401);
    const code = (new URL(req.url).searchParams.get("r") || "").toUpperCase();
    const names = /^[A-Z2-9]{4}$/.test(code) ? ["city:" + code] : [1, 2, 3, 4, 5, 6].map((n) => "city-open-" + n);
    for (const nm of names) {
      const res = await env.ROOM.get(env.ROOM.idFromName(nm)).fetch("https://room.internal/ws", { headers: { upgrade: "websocket", "x-uid": who.uid, "x-name": who.name, "x-proto": proto, "x-mode": "city" } });
      if (res.status !== 503) return res;
    }
    return fail("full", 503);
  }

  // живой чат: сюда приходят новые сообщения и голос друга
  if (path === "/api/chat/ws") {
    if (req.headers.get("upgrade") !== "websocket") return fail("expected_websocket", 426);
    const proto = (req.headers.get("sec-websocket-protocol") || "").split(",")[0].trim(), who = await authToken(env, proto);
    if (!who) return fail("unauthorized", 401); if (!(await chatFor(env, who.uid)) || !(await env.DB.prepare("SELECT uid FROM chatters WHERE uid = ?1").bind(who.uid).first())) return fail("chat_off", 403);
    return env.ROOM.get(env.ROOM.idFromName("chat")).fetch("https://room.internal/ws", { headers: { upgrade: "websocket", "x-uid": who.uid, "x-name": encodeURIComponent(who.name), "x-proto": proto, "x-mode": "chat" } });
  }

  // Снежки: комната друзей по коду, до 6 человек
  if (path === "/api/snow") {
    if (req.headers.get("upgrade") !== "websocket") return fail("expected_websocket", 426);
    const proto = (req.headers.get("sec-websocket-protocol") || "").split(",")[0].trim();
    const who = await authToken(env, proto);
    if (!who) return fail("unauthorized", 401);
    const code = (new URL(req.url).searchParams.get("r") || "").toUpperCase();
    if (!/^[A-Z2-9]{4}$/.test(code)) return fail("bad_code", 400);
    return env.ROOM.get(env.ROOM.idFromName("snow:" + code)).fetch("https://room.internal/ws", { headers: { upgrade: "websocket", "x-uid": who.uid, "x-name": who.name, "x-proto": proto, "x-mode": "snow" } });
  }

  const me = await auth(env, req);
  if (!me) return fail("unauthorized", 401);

  if (req.method === "GET" && path === "/api/me") {
    const u = await env.DB.prepare("SELECT email FROM users WHERE uid = ?1").bind(me.uid).first();
    const rn = await env.DB.prepare("SELECT named FROM users WHERE uid = ?1").bind(me.uid).first();
    return json({ user: me.uid, name: me.name, rename: Math.max(0, ((rn && rn.named) || 0) + RENAME_MS - Date.now()), email: u && u.email ? maskEmail(u.email) : null, mail: mailOn(env) });
  }
  // добавить, поменять или убрать почту (нужен пароль)
  if (req.method === "POST" && path === "/api/email") {
    const b = await body(req, 2000);
    const pw = typeof b.password === "string" ? b.password : "";
    const email = b.email ? cleanEmail(b.email) : null;
    if (b.email && !email) return fail("bad_email", 400);
    if (await blocked(env, "l:" + me.uid, 10, 600e3)) return fail("slow_down", 429);
    const u = await env.DB.prepare("SELECT salt, hash FROM users WHERE uid = ?1").bind(me.uid).first();
    if (!u || !same(await hashPw(pw, u.salt), u.hash)) { await bump(env, "l:" + me.uid, 600e3); return fail("bad_login", 401); }
    await env.DB.prepare("UPDATE users SET email = ?2 WHERE uid = ?1").bind(me.uid, email).run();
    return json({ ok: true, email: maskEmail(email) });
  }

  // новый ник: раз в неделю. Прогресс, друзья и рекорды привязаны к uid и остаются
  if (req.method === "POST" && path === "/api/rename") {
    const b = await body(req, 2000), name = typeof b.name === "string" ? b.name.trim() : "";
    if (!NAME_RE.test(name)) return fail("bad_name", 400);
    if (await blocked(env, "rn:" + me.uid, 20, 600e3)) return fail("slow_down", 429);
    await bump(env, "rn:" + me.uid, 600e3);
    const u = await env.DB.prepare("SELECT name, named FROM users WHERE uid = ?1").bind(me.uid).first();
    if (!u) return fail("unauthorized", 401);
    if (u.name === name) return json({ ok: true, name });
    const sameLogin = u.name.toLowerCase() === name.toLowerCase(), now = Date.now(); // поменять только большие буквы можно всегда
    if (!sameLogin && u.named + RENAME_MS > now) return json({ error: "too_soon", left: u.named + RENAME_MS - now }, 429);
    if (await nameBusy(env, name, me.uid)) return fail("taken", 409);
    try { await env.DB.prepare("UPDATE users SET name = ?2, login = ?3, named = ?4 WHERE uid = ?1").bind(me.uid, name, name.toLowerCase(), sameLogin ? u.named : now).run(); }
    catch (e) { if (/UNIQUE|constraint/i.test(String(e && e.message))) return fail("taken", 409); throw e; }
    return json({ ok: true, name });
  }
  // новый пароль: нужен старый. Остальные устройства выходят из аккаунта
  if (req.method === "POST" && path === "/api/password") {
    const b = await body(req, 2000), old = typeof b.old === "string" ? b.old : "", pw = typeof b.password === "string" ? b.password : "";
    if (pw.length < 4 || pw.length > 64) return fail("bad_password", 400);
    if (await blocked(env, "l:" + me.uid, 10, 600e3)) return fail("slow_down", 429);
    const u = await env.DB.prepare("SELECT salt, hash FROM users WHERE uid = ?1").bind(me.uid).first();
    if (!u || !same(await hashPw(old, u.salt), u.hash)) { await bump(env, "l:" + me.uid, 600e3); return fail("bad_login", 401); }
    await setPassword(env, me.uid, pw);
    return json({ ok: true, token: await startSession(env, me.uid), user: me.uid, name: me.name });
  }
  // ---- Трейд Деда Мороза ----
  if (path.startsWith("/api/chat/")) return chatApi(env, me, req, path, { json, fail, body, blocked, bump });
  if (path === "/api/trade" || path === "/api/trade/gift") return trade(env, me, req, path);

  if (req.method === "POST" && path === "/api/logout") {
    await env.DB.prepare("DELETE FROM sessions WHERE th = ?1").bind(me.th).run();
    return json({ ok: true });
  }

  // кошелёк токенов и цены магазина
  if (req.method === "GET" && path === "/api/wallet") {
    const shop = {}; for (const k in SHOP) shop[k] = SHOP[k].price;
    return json({ tokens: await tokensOf(env, me.uid), shop });
  }
  if (req.method === "POST" && path === "/api/shop/buy") {
    if (await blocked(env, "b:" + me.uid, 40, 60e3)) return fail("slow_down", 429);
    await bump(env, "b:" + me.uid, 60e3);
    const b = await body(req, 2000);
    return buyItem(env, me, typeof b.item === "string" ? b.item : "");
  }

  // ---- друзья ----
  if (req.method === "GET" && path === "/api/friends") {
    const rows = (await env.DB.prepare("SELECT f.fid, f.st, u.name FROM friends f JOIN users u ON u.uid = f.fid WHERE f.uid = ?1 ORDER BY f.st DESC, f.t DESC LIMIT 300").bind(me.uid).all()).results || [];
    // кто сейчас в онлайн-комнате Лиги: 1 — свободен, 2 — в дуэли или подземелье
    let on = {};
    const ids = rows.filter((r) => r.st === 2).map((r) => r.fid);
    if (ids.length) {
      try {
        const r = await env.ROOM.get(env.ROOM.idFromName("main")).fetch("https://room.internal/online", { method: "POST", body: JSON.stringify(ids) });
        on = await r.json();
      } catch (e) { on = {}; }
    }
    return json({ list: rows.map((r) => ({ u: r.fid, n: r.name, st: r.st, on: r.st === 2 ? on[r.fid] || 0 : 0 })) });
  }
  // только новые заявки: лёгкий запрос для уведомления сверху
  if (req.method === "GET" && path === "/api/friends/new") {
    const rows = (await env.DB.prepare("SELECT f.fid, f.t, u.name FROM friends f JOIN users u ON u.uid = f.fid WHERE f.uid = ?1 AND f.st = 0 ORDER BY f.t DESC LIMIT 20").bind(me.uid).all()).results || [];
    return json({ list: rows.map((r) => ({ u: r.fid, n: r.name, t: r.t })) });
  }
  if (req.method === "GET" && path === "/api/friends/blocked") {
    const rows = (await env.DB.prepare("SELECT b.fid, u.name FROM blocks b JOIN users u ON u.uid = b.fid WHERE b.uid = ?1 ORDER BY b.t DESC LIMIT 200").bind(me.uid).all()).results || [];
    return json({ list: rows.map((r) => ({ u: r.fid, n: r.name })) });
  }
  if (req.method === "POST" && /^\/api\/friends\/(add|accept|remove|block|unblock)$/.test(path)) {
    if (await blocked(env, "fr:" + me.uid, 60, 60e3)) return fail("slow_down", 429);
    await bump(env, "fr:" + me.uid, 60e3);
    const b = await body(req, 2000);
    const nick = typeof b.name === "string" ? b.name.trim() : "";
    if (!NAME_RE.test(nick)) return fail("bad_name", 400);
    // add ищет по нику, остальное приходит со списком и там уже uid
    const fid = path.endsWith("/add") ? (await uidOf(env, nick)) || nick.toLowerCase() : nick.toLowerCase();
    if (fid === me.uid) return fail("self", 400);
    const now = Date.now();
    const mine = await env.DB.prepare("SELECT st FROM friends WHERE uid = ?1 AND fid = ?2").bind(me.uid, fid).first();
    const both = (st1, st2) => env.DB.batch([
      env.DB.prepare("INSERT OR REPLACE INTO friends (uid, fid, st, t) VALUES (?1, ?2, ?3, ?4)").bind(me.uid, fid, st1, now),
      env.DB.prepare("INSERT OR REPLACE INTO friends (uid, fid, st, t) VALUES (?1, ?2, ?3, ?4)").bind(fid, me.uid, st2, now),
    ]);
    if (path.endsWith("/remove")) {
      await env.DB.batch([
        env.DB.prepare("DELETE FROM friends WHERE uid = ?1 AND fid = ?2").bind(me.uid, fid),
        env.DB.prepare("DELETE FROM friends WHERE uid = ?1 AND fid = ?2").bind(fid, me.uid),
      ]);
      return json({ ok: true });
    }
    if (path.endsWith("/unblock")) { await env.DB.prepare("DELETE FROM blocks WHERE uid = ?1 AND fid = ?2").bind(me.uid, fid).run(); return json({ ok: true }); }
    if (path.endsWith("/block")) {
      if (!(await env.DB.prepare("SELECT 1 AS x FROM users WHERE uid = ?1").bind(fid).first())) return fail("no_user", 404);
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM blocks WHERE uid = ?1").bind(me.uid).first(); if (n && n.n >= 200) return fail("too_many", 400);
      await env.DB.batch([
        env.DB.prepare("INSERT OR REPLACE INTO blocks (uid, fid, t) VALUES (?1, ?2, ?3)").bind(me.uid, fid, now),
        env.DB.prepare("DELETE FROM friends WHERE uid = ?1 AND fid = ?2").bind(me.uid, fid),
        env.DB.prepare("DELETE FROM friends WHERE uid = ?1 AND fid = ?2").bind(fid, me.uid),
      ]);
      return json({ ok: true });
    }
    if (path.endsWith("/accept")) {
      if (!mine || mine.st !== 0) return fail("no_request", 404);
      await both(2, 2);
      return json({ ok: true, st: 2 });
    }
    // add: если он уже звал меня — сразу дружим
    if (mine && mine.st === 2) return json({ ok: true, st: 2 });
    if (mine && mine.st === 0) { await both(2, 2); return json({ ok: true, st: 2 }); }
    if (mine && mine.st === 1) return json({ ok: true, st: 1 });
    const u = await env.DB.prepare("SELECT uid FROM users WHERE uid = ?1").bind(fid).first();
    if (!u) return fail("no_user", 404);
    // он меня заблокировал: заявка не доходит, но и не говорим об этом. Я его заблокировал и зову сам — снимаю блок
    if (await env.DB.prepare("SELECT 1 AS x FROM blocks WHERE uid = ?1 AND fid = ?2").bind(fid, me.uid).first()) return json({ ok: true, st: 1 });
    await env.DB.prepare("DELETE FROM blocks WHERE uid = ?1 AND fid = ?2").bind(me.uid, fid).run();
    const cnt = await env.DB.prepare("SELECT COUNT(*) AS n FROM friends WHERE uid = ?1").bind(me.uid).first();
    if (cnt && cnt.n >= FRIENDS_MAX) return fail("too_many", 400);
    const his = await env.DB.prepare("SELECT COUNT(*) AS n FROM friends WHERE uid = ?1 AND st = 0").bind(fid).first();
    if (his && his.n >= FRIENDS_MAX) return fail("too_many", 400);
    await both(1, 0);
    return json({ ok: true, st: 1 });
  }

  if (req.method === "GET" && path === "/api/saves") {
    const rows = await env.DB.prepare("SELECT game, data, updated FROM saves WHERE uid = ?1").bind(me.uid).all();
    const out = {};
    for (const r of rows.results || []) out[r.game] = { data: r.data, updated: r.updated };
    return json(out);
  }

  const m = /^\/api\/save\/([a-z]+)$/.exec(path);
  if (req.method === "PUT" && m) {
    const game = m[1];
    if (!GAMES.includes(game)) return fail("bad_game", 404);
    const b = await body(req);
    if (!validSave(b.data)) return fail("bad_save", 400);
    const base = Number.isFinite(b.base) ? b.base : 0;
    const now = Math.max(Date.now(), base + 1);
    let changed;
    if (base > 0) {
      const r = await env.DB.prepare("UPDATE saves SET data = ?3, updated = ?4, score = ?6 WHERE uid = ?1 AND game = ?2 AND updated = ?5").bind(me.uid, game, b.data, now, base, scoreOf(game, b.data)).run();
      changed = r.meta.changes === 1;
    } else {
      const r = await env.DB.prepare("INSERT OR IGNORE INTO saves (uid, game, data, updated, score) VALUES (?1, ?2, ?3, ?4, ?5)").bind(me.uid, game, b.data, now, scoreOf(game, b.data)).run();
      changed = r.meta.changes === 1;
    }
    if (!changed) return fail("conflict", 409); // прогресс успели изменить с другого устройства
    return json({ updated: now });
  }

  if (req.method === "POST" && path === "/api/delete") {
    const b = await body(req);
    const pw = typeof b.password === "string" ? b.password : "";
    if (await blocked(env, "l:" + me.uid, 10, 600e3)) return fail("slow_down", 429);
    const u = await env.DB.prepare("SELECT salt, hash FROM users WHERE uid = ?1").bind(me.uid).first();
    if (!u || !same(await hashPw(pw, u.salt), u.hash)) { await bump(env, "l:" + me.uid, 600e3); return fail("bad_login", 401); }
    await env.DB.batch([
      env.DB.prepare("DELETE FROM saves WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM sessions WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM resets WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM wallets WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM tlog WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM friends WHERE uid = ?1 OR fid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM blocks WHERE uid = ?1 OR fid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM trades WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM chat WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM chatrep WHERE uid = ?1 OR by = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM chatters WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM chatok WHERE uid = ?1").bind(me.uid),
      env.DB.prepare("DELETE FROM users WHERE uid = ?1").bind(me.uid),
    ]);
    return json({ ok: true });
  }

  return fail("not_found", 404);
}

// ---- онлайн-лобби: одна общая комната на всех (Durable Object, WebSocket) ----
const HERO_IDS = ["cobalt", "storm", "shade", "graviton", "flame", "abyss", "virus", "phantom", "titan", "chronos", "sol", "sirius", "beta", "keeper", "mine", "echo"];
const ROOM_MAX = 24, CITY_MAX = 12, SNOW_MAX = 6, SNOW_MS = 120e3;
const snowPub = (a) => ({ u: a.u, n: a.n, x: a.x, z: a.z, f: a.f, v: a.v, hp: a.hp, d: a.d });
const ADV_RELAY = ["ap", "ae", "ah", "ax", "aa", "ar"];
// Halloween Adventure пока на проверке: в очередь пускаем только этих игроков (uid). Пустой список = всех.
const ADV_ALLOW = [];
// бои: t2…t7 — команды, f3…f5 — каждый сам за себя. Врагов нет, пустые места занимают боты, их и счёт ведёт хост (первый из живых игроков)
const BT_MODE = /^(t[2-7]|f[3-5])$/, btSize = (md) => (md[0] === "t" ? 2 : 1) * +md[1];
const BT_BOTS = ["cobalt", "storm", "shade", "graviton", "flame", "abyss", "virus", "phantom", "titan", "chronos", "sol", "sirius", "beta"], BT_HOST = ["bs", "sc", "end"];
const btHero = (id) => (HERO_IDS.includes(id) && id !== "keeper" ? id : "cobalt");
const power = (v) => Math.max(0, Math.min(25, Math.floor(+v || 0)));
const lim = (v, l) => (Number.isFinite(v) ? Math.max(-l, Math.min(l, v)) : 0);
const r2 = (v) => Math.round(v * 100) / 100;
const cityPub = (a) => ({ u: a.u, n: a.n, x: a.x, z: a.z, h: a.h, m: a.m, v: a.v, s: a.s, c: a.c, k: a.k, ...(a.b ? { b: 1, w: a.w || "", g: a.g2 | 0, hp: a.hp == null ? 100 : a.hp } : {}) });
const BATTLE_ACT = /^(jab|cross|hook|upper|swing|throw|shot|boom)$/;
const pub = (a) => ({ u: a.u, n: a.n, h: a.h, x: a.x, z: a.z, f: a.f, m: a.m });

export class Room {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.rl = new Map();
    // гонка и догонялки города переживают сон комнаты
    ctx.blockConcurrencyWhile(async () => { const c = await ctx.storage.get("city"); this.cityRace = (c && c.race) || null; this.tag = (c && c.tag) || null; });
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong")); } catch (e) { /* не критично */ }
  }
  live() {
    return this.ctx.getWebSockets().filter((w) => { const a = w.deserializeAttachment(); return a && !a.dead; });
  }
  sockOf(uid) {
    return this.live().find((w) => w.deserializeAttachment().u === uid) || null;
  }
  sendTo(ws, obj) { try { ws.send(JSON.stringify(obj)); } catch (e) { /* сокет уже закрыт */ } }
  // дуэль закончилась: возвращаем обоих в общую комнату
  endDuel(aWs, winner, reason) {
    const a = aWs.deserializeAttachment();
    if (!a || !a.d) return;
    const oWs = this.sockOf(a.d), oppUid = a.d;
    const fin = (ws) => {
      const x = ws.deserializeAttachment();
      if (!x || x.dead) return;
      x.d = ""; x.q = 0; x.fr = 0; ws.serializeAttachment(x);
      this.sendTo(ws, { t: "de", w: winner, r: reason || "" });
      this.broadcast({ t: "j", p: pub(x) }, x.u);
    };
    fin(aWs);
    if (oWs && oWs.deserializeAttachment().d === a.u) fin(oWs);
    void oppUid;
  }
  // Хеллоуинское приключение: пати из 1–2 игроков. Сервер только сводит пары и пересылает сообщения внутри пати,
  // врагов считает один из игроков (хост).
  tryMatchAdv(ws) {
    const a = ws.deserializeAttachment();
    for (const w of this.live()) {
      const b = w.deserializeAttachment();
      if (b.u === a.u || !b.aq || b.d || b.a) continue;
      a.aq = 0; b.aq = 0; a.a = b.u; b.a = a.u;
      ws.serializeAttachment(a); w.serializeAttachment(b);
      this.broadcast({ t: "l", u: a.u });
      this.broadcast({ t: "l", u: b.u });
      this.sendTo(ws, { t: "as", s: 0, o: { u: b.u, n: b.n, h: b.ah, p: b.ap } });
      this.sendTo(w, { t: "as", s: 1, o: { u: a.u, n: a.n, h: a.ah, p: a.ap } });
      return;
    }
  }
  // игрок вышел из подземелья (сам или обрыв связи): напарник продолжает один
  endAdv(ws, back) {
    const a = ws.deserializeAttachment();
    if (!a || !a.a) return;
    if (a.b) { const id = a.b, L = this.battle(id).filter((q) => q.a.u !== a.u); for (const q of L) this.sendTo(q.ws, { t: "bx", u: a.u, host: L[0].a.u }); a.b = ""; }
    const mate = a.a !== "@" ? this.sockOf(a.a) : null;
    a.a = ""; a.aq = 0; ws.serializeAttachment(a);
    if (back) this.broadcast({ t: "j", p: pub(a) }, a.u);
    if (mate) {
      const b = mate.deserializeAttachment();
      if (b && b.a === a.u) { b.a = "@"; mate.serializeAttachment(b); this.sendTo(mate, { t: "aend", r: "left" }); }
    }
  }
  tryMatch(ws) {
    const a = ws.deserializeAttachment();
    for (const w of this.live()) {
      const b = w.deserializeAttachment();
      if (b.u === a.u || !b.q || b.d || b.a) continue;
      this.pairDuel(ws, a, w, b);
      return;
    }
  }
  pairDuel(ws, a, w, b) {
    a.bq = b.bq = ""; a.q = 0; b.q = 0; a.iv = ""; b.iv = ""; a.d = b.u; b.d = a.u; a.dl = Date.now(); b.dl = a.dl;
    ws.serializeAttachment(a); w.serializeAttachment(b);
    // обоих убираем из общей комнаты
    this.broadcast({ t: "l", u: a.u });
    this.broadcast({ t: "l", u: b.u });
    this.sendTo(ws, { t: "ds", s: 0, o: { u: b.u, n: b.n, h: b.dh }, fr: a.fr ? 1 : 0 });
    this.sendTo(w, { t: "ds", s: 1, o: { u: a.u, n: a.n, h: a.dh }, fr: a.fr ? 1 : 0 });
  }
  // ---- отряд друзей и бои ----
  atts() { return this.live().map((ws) => ({ ws, a: ws.deserializeAttachment() })); }
  squad(uid) { return this.atts().filter((q) => q.a.sq && q.a.sq === uid); }
  squadSay(uid) {
    const L = this.squad(uid); if (L.length === 1) { L[0].a.sq = ""; L[0].ws.serializeAttachment(L[0].a); this.sendTo(L[0].ws, { t: "sq", l: "", m: [] }); return; }
    for (const q of L) this.sendTo(q.ws, { t: "sq", l: uid, m: L.map((x) => ({ u: x.a.u, n: x.a.n, h: x.a.bh || "cobalt" })) });
  }
  squadLeave(ws) {
    const a = ws.deserializeAttachment(); if (!a || !a.sq) return; const id = a.sq; this.queueStop(a); const b = ws.deserializeAttachment(); b.sq = ""; ws.serializeAttachment(b); this.sendTo(ws, { t: "sq", l: "", m: [] });
    if (id === a.u) { for (const q of this.squad(id)) { q.a.sq = ""; q.ws.serializeAttachment(q.a); this.sendTo(q.ws, { t: "sq", l: "", m: [] }); } } else this.squadSay(id);
  }
  // снять с поиска всю группу игрока
  queueStop(a) {
    if (!a.bq) return; const md = a.bq, g = a.bg; for (const q of this.atts()) if (q.a.bq && q.a.bg === g) { q.a.bq = ""; q.ws.serializeAttachment(q.a); this.sendTo(q.ws, { t: "bqn", n: 0, of: 0 }); } this.queueSay(md);
  }
  queueSay(md) { const L = this.atts().filter((q) => q.a.bq === md && !q.a.a && !q.a.d); for (const q of L) this.sendTo(q.ws, { t: "bqn", n: L.length, of: btSize(md), md }); return L; }
  battleGo(md, only) { // only — группа играет без чужих
    const max = btSize(md), G = new Map(); for (const q of this.atts()) { if (q.a.bq !== md || q.a.a || q.a.d || (only && q.a.bg !== only)) continue; if (!G.has(q.a.bg)) G.set(q.a.bg, []); G.get(q.a.bg).push(q); }
    const pick = []; for (const g of G.values()) if (pick.reduce((n, x) => n + x.length, 0) + g.length <= max) pick.push(g); if (!pick.length) return; pick.sort((x, y) => y.length - x.length); for (const g of pick) g.sort((x, y) => (y.a.u === y.a.bg) - (x.a.u === x.a.bg));
    const ffa = md[0] === "f", N = +md[1], T = ffa ? [] : [[], []], L = []; for (const g of pick) for (const q of g) { let tm; if (ffa) tm = L.length; else { const home = T[0].some((x) => x.a.bg === q.a.bg) ? 0 : T[1].some((x) => x.a.bg === q.a.bg) ? 1 : -1; tm = home >= 0 && T[home].length < N ? home : T[0].length <= T[1].length ? 0 : 1; if (T[tm].length >= N) tm = 1 - tm; T[tm].push(q); } L.push({ q, tm }); }
    const used = {}, free = (tm) => { const u = used[tm] || (used[tm] = new Set()), P = BT_BOTS.filter((h) => !u.has(h)); return P[Math.floor(Math.random() * P.length)]; };
    const id = Math.random().toString(36).slice(2, 10), roster = [], k = (tm) => (ffa ? 0 : tm);
    L.forEach(({ q, tm }) => { const u = used[k(tm)] || (used[k(tm)] = new Set()); let h = btHero(q.a.bh); if (!ffa && u.has(h)) h = free(k(tm)); u.add(h); roster.push({ u: q.a.u, n: q.a.n, h, tm }); });
    let b = 0; const bot = (tm) => { const h = free(k(tm)); used[k(tm)].add(h); roster.push({ u: "*" + ++b, n: "", h, tm, b: 1 }); }; if (ffa) for (let i = L.length; i < N; i++) bot(i); else for (const tm of [0, 1]) for (let i = T[tm].length; i < N; i++) bot(tm);
    L.forEach(({ q }, i) => { const a = q.a; a.bq = ""; a.q = a.aq = a.tq = 0; a.iv = ""; a.a = "@"; a.b = id; a.bi = i; q.ws.serializeAttachment(a); }); for (const { q } of L) { this.broadcast({ t: "l", u: q.a.u }); this.sendTo(q.ws, { t: "bt", md, host: L[0].q.a.u, L: roster }); } this.queueSay(md);
  }
  battle(id) { return this.atts().filter((q) => q.a.b === id).sort((x, y) => x.a.bi - y.a.bi); }
  battleMsg(ws, a, m, data) {
    const k = m.k, now = Date.now(), key = a.u + "b" + (k === "p" || k === "bs" ? k : "x"), W = this.rl.get(key);
    if (k === "p" || k === "bs") { if (now - (W || 0) < 45) return; this.rl.set(key, now); } else { const w = W && now - W[0] < 1000 ? W : [now, 0]; if (++w[1] > 120) return; this.rl.set(key, w); }
    const L = this.battle(a.b), host = L[0].a.u; if ((BT_HOST.includes(k) || m.b) && host !== a.u) return; data = data.trim(); const out = data.slice(0, -1) + ',"u":"' + a.u + '"}';
    if (k === "h") { const to = L.find((q) => q.a.u === m.to) || L[0]; if (to.ws !== ws) try { to.ws.send(out); } catch (e) { /* закрыт */ } return; }
    for (const q of L) if (q.ws !== ws) try { q.ws.send(out); } catch (e) { /* закрыт */ }
  }
  battleAsk(ws, a, m) {
    if (m.t === "bhero") { a.bh = btHero(m.id); ws.serializeAttachment(a); if (a.sq) this.squadSay(a.sq); return; }
    if (m.t === "sqx") { this.squadLeave(ws); return; } if (m.t === "bqc") { this.queueStop(a); return; }
    if (m.t === "bh") { if (!a.b) return; a.bi += 100; ws.serializeAttachment(a); const L = this.battle(a.b); for (const q of L) this.sendTo(q.ws, { t: "bx", u: "", host: L[0].a.u }); return; }
    if (a.d || a.a) return; if (m.t === "bgo") { if (a.bq) this.battleGo(a.bq); return; }
    if (m.t !== "bq" || !BT_MODE.test(m.md) || (a.sq && a.sq !== a.u)) return; a.bh = btHero(m.id); a.bg = a.u; ws.serializeAttachment(a);
    const G = (a.sq ? this.squad(a.u) : [{ ws, a }]).filter((q) => !q.a.a && !q.a.d); if (G.length > btSize(m.md)) { this.sendTo(ws, { t: "bqn", n: -1, of: btSize(m.md) }); return; }
    for (const q of G) { if (q.a.u === a.u) q.a = a; q.a.bq = m.md; q.a.bg = a.u; q.a.q = q.a.aq = q.a.tq = 0; q.ws.serializeAttachment(q.a); } if (!m.pub) { this.battleGo(m.md, a.u); return; } if (this.queueSay(m.md).length >= btSize(m.md)) this.battleGo(m.md);
  }
  // «Десятый» вдвоём: та же пара, что в приключении, но у обоих одна миссия
  pairTen(ws, a, w, b, mi) {
    a.bq = b.bq = ""; a.aq = b.aq = a.q = b.q = a.tq = b.tq = 0; a.iv = b.iv = ""; a.a = b.u; b.a = a.u;
    ws.serializeAttachment(a); w.serializeAttachment(b);
    this.broadcast({ t: "l", u: a.u }); this.broadcast({ t: "l", u: b.u });
    this.sendTo(ws, { t: "as", s: 0, kind: "ten", c: "ten", mi, o: { u: b.u, n: b.n, p: b.ap } });
    this.sendTo(w, { t: "as", s: 1, kind: "ten", c: "ten", mi, o: { u: a.u, n: a.n, p: a.ap } });
  }
  // приглашения друзей: только тем, кто в друзьях (st 2) и сейчас в комнате
  async friendMsg(ws, m) {
    let a = ws.deserializeAttachment();
    const to = typeof m.u === "string" ? m.u.toLowerCase() : "";
    if (!NAME_RE.test(to) || to === a.u) return;
    if (m.t === "fi") {
      if (!HERO_IDS.includes(m.id) || a.d || a.a) return;
      const now = Date.now();
      if (now - (a.ivs || 0) < 1500) { this.sendTo(ws, { t: "fx", u: to, r: "fast" }); return; }
      const fr = await this.env.DB.prepare("SELECT st FROM friends WHERE uid = ?1 AND fid = ?2").bind(a.u, to).first();
      a = ws.deserializeAttachment();
      if (!a || a.dead || a.d || a.a) return;
      if (!fr || fr.st !== 2) { this.sendTo(ws, { t: "fx", u: to, r: "nf" }); return; }
      const o = this.sockOf(to);
      if (!o) { this.sendTo(ws, { t: "fx", u: to, r: "off" }); return; }
      const b = o.deserializeAttachment();
      if (b.d || b.a) { this.sendTo(ws, { t: "fx", u: to, r: "busy" }); return; }
      if (a.q) a.q = 0;
      const mi = Math.max(0, Math.min(5, m.mi | 0));
      a.iv = to; a.ivt = now; a.ivs = now; a.dh = m.id; a.tq = 0; a.ivg = m.g === "ten" ? mi + 1 : m.g === "bt" && BT_MODE.test(m.md) ? m.md : 0; if (a.ivg) a.ap = power(m.p); if (typeof a.ivg === "string") a.bh = btHero(m.id);
      ws.serializeAttachment(a);
      this.sendTo(o, typeof a.ivg === "string" ? { t: "fi", u: a.u, n: a.n, h: m.id, g: "bt", md: a.ivg } : a.ivg ? { t: "fi", u: a.u, n: a.n, h: m.id, g: "ten", mi } : { t: "fi", u: a.u, n: a.n, h: m.id });
      this.sendTo(ws, { t: "fw", u: to });
      return;
    }
    const o = this.sockOf(to);
    const b = o ? o.deserializeAttachment() : null;
    if (m.t === "fic") {
      // я передумал звать
      if (a.iv === to) { a.iv = ""; ws.serializeAttachment(a); if (o) this.sendTo(o, { t: "fc", u: a.u }); }
      return;
    }
    // ответ на приглашение от to
    const fresh = b && b.iv === a.u && Date.now() - (b.ivt || 0) < 90e3;
    if (m.t === "fn") {
      if (fresh) { b.iv = ""; o.serializeAttachment(b); this.sendTo(o, { t: "fx", u: a.u, r: ["vk", "sl", "mi"].includes(m.r) ? m.r : "no" }); }
      return;
    }
    if (m.t === "fa") {
      if (!HERO_IDS.includes(m.id)) return;
      if (!fresh || b.d || b.a) { this.sendTo(ws, { t: "fx", u: to, r: "gone" }); return; }
      if (a.d || a.a) return;
      if (typeof b.ivg === "string") { // в отряд
        this.squadLeave(ws); a = ws.deserializeAttachment(); this.queueStop(b); const b2 = o.deserializeAttachment(), id = b2.sq || b2.u; if (this.squad(id).length >= 14) { this.sendTo(ws, { t: "fx", u: to, r: "gone" }); return; }
        b2.sq = id; b2.iv = ""; o.serializeAttachment(b2); a.sq = id; a.bh = btHero(m.id); a.q = a.aq = a.tq = 0; ws.serializeAttachment(a); this.squadSay(id); return;
      }
      if (b.ivg) { a.ap = power(m.p); this.pairTen(o, b, ws, a, b.ivg - 1); return; }
      a.dh = m.id; b.fr = 1; a.fr = 1;
      this.pairDuel(o, b, ws, a);
    }
  }
  broadcast(obj, exceptUid) {
    const text = JSON.stringify(obj);
    for (const w of this.live()) {
      if (exceptUid && w.deserializeAttachment().u === exceptUid) continue;
      try { w.send(text); } catch (e) { /* сокет уже закрыт */ }
    }
  }
  async fetch(req) {
    // кто из списка сейчас в комнате (для списка друзей): 1 — свободен, 2 — занят дуэлью или подземельем
    if (req.method === "POST" && new URL(req.url).pathname === "/online") {
      let ids = [];
      try { ids = await req.json(); } catch (e) { ids = []; }
      const want = new Set(Array.isArray(ids) ? ids.slice(0, 300) : []), out = {};
      for (const w of this.live()) { const a = w.deserializeAttachment(); if (a.g !== "race" && want.has(a.u)) out[a.u] = a.d || a.a ? 2 : 1; }
      return new Response(JSON.stringify(out), { headers: { "content-type": "application/json" } });
    }
    if (req.method === "POST" && new URL(req.url).pathname === "/chatpub") return chatHub.pub(this, req);
    if (req.headers.get("upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    const uid = req.headers.get("x-uid"), name = req.headers.get("x-name"), proto = req.headers.get("x-proto"), raceMode = req.headers.get("x-mode") === "race";
    if (!uid || !name) return new Response("unauthorized", { status: 401 });
    // тот же аккаунт открыл вторую вкладку: старую выкидываем
    for (const w of this.ctx.getWebSockets()) {
      const a = w.deserializeAttachment();
      if (a && a.u === uid && !a.dead) { if (!a.g && (a.a || a.sq || a.bq)) { this.queueStop(a); this.squadLeave(w); this.endAdv(w, false); } w.serializeAttachment({ ...a, dead: true }); try { w.close(4000, "replaced"); } catch (e) { /* ничего */ } }
    }
    const others = this.live();
    const cityMode = req.headers.get("x-mode") === "city";
    const snowMode = req.headers.get("x-mode") === "snow";
    const chatMode = req.headers.get("x-mode") === "chat";
    if (others.length >= (chatMode ? 300 : snowMode ? SNOW_MAX : cityMode ? CITY_MAX : ROOM_MAX)) return new Response("full", { status: 503 });
    const pair = new WebSocketPair();
    const client = pair[0], server = pair[1];
    this.ctx.acceptWebSocket(server);
    if (chatMode) {
      server.serializeAttachment({ g: "chat", u: uid, n: decodeURIComponent(name), vc: "", vt: 0 }); server.send(JSON.stringify({ t: "hello" }));
      return new Response(null, { status: 101, webSocket: client, headers: proto ? { "Sec-WebSocket-Protocol": proto } : {} });
    }
    if (cityMode) {
      const c = { g: "city", u: uid, n: name, x: 0, z: 0, h: 0, m: 0, v: 0, c: "", k: 0, s: 0, ts: 0, te: 0, tl: 0 };
      server.serializeAttachment(c);
      server.send(JSON.stringify({ t: "hello", you: uid, players: others.map((w) => w.deserializeAttachment()).map(cityPub), it: this.tag ? this.tag.it : "", left: this.tag ? Math.max(0, this.tag.end - Date.now()) : 0 }));
      this.broadcast({ t: "cj", p: cityPub(c) }, uid);
      return new Response(null, { status: 101, webSocket: client, headers: proto ? { "Sec-WebSocket-Protocol": proto } : {} });
    }
    if (snowMode) {
      const c = { g: "snow", u: uid, n: name, j: Date.now(), x: 0, z: 0, f: 0, v: 0, hp: 3, d: 0, ts: 0, tt: 0 }; server.serializeAttachment(c);
      server.send(JSON.stringify({ t: "hello", you: uid, players: others.map((w) => w.deserializeAttachment()).map(snowPub), host: this.snowHost(), m: this.snowState() }));
      this.broadcast({ t: "sj", p: snowPub(c), host: this.snowHost() }, uid);
      return new Response(null, { status: 101, webSocket: client, headers: proto ? { "Sec-WebSocket-Protocol": proto } : {} });
    }
    if (raceMode) {
      server.serializeAttachment({ g: "race", u: uid, n: name, rq: 0, car: "junk", mt: "", mm: [], ts: 0 });
      server.send(JSON.stringify({ t: "hello", you: uid }));
      return new Response(null, { status: 101, webSocket: client, headers: proto ? { "Sec-WebSocket-Protocol": proto } : {} });
    }
    const me = { u: uid, n: name, h: "cobalt", x: 0, z: 6, f: Math.PI, m: 0, ts: 0, q: 0, d: "", dh: "cobalt", dl: 0, hs: 0, a: "", aq: 0, ah: "cobalt", ap: 0, iv: "", ivt: 0, ivs: 0, fr: 0 };
    server.serializeAttachment(me);
    server.send(JSON.stringify({ t: "hello", you: uid, players: others.map((w) => w.deserializeAttachment()).filter((x) => !x.d && !x.a).map(pub) }));
    this.broadcast({ t: "j", p: pub(me) }, uid);
    return new Response(null, { status: 101, webSocket: client, headers: proto ? { "Sec-WebSocket-Protocol": proto } : {} });
  }
  webSocketMessage(ws, data) {
    if (data instanceof ArrayBuffer) { chatHub.sound(this, ws, data); return; }
    if (typeof data !== "string" || data.length > 2400) return;
    let m;
    try { m = JSON.parse(data); } catch (e) { return; }
    const a = ws.deserializeAttachment();
    if (!a || a.dead || !m || typeof m.t !== "string") return;
    if (a.g === "chat") return chatHub.text(this, ws, m);
    if (a.g === "race") { this.raceMsg(ws, a, m, data); return; }
    if (a.g === "city") { this.cityMsg(ws, a, m, data); return; }
    if (a.g === "snow") { this.snowMsg(ws, a, m, data); return; }
    if (ADV_RELAY.includes(m.t)) {
      // внутри пати пересылаем как есть, позицию и снимок врагов не чаще ~20 раз в секунду
      if (!a.a || a.a === "@") return;
      if (m.t === "ap" || m.t === "ae") {
        const k = a.u + m.t, now = Date.now();
        if (now - (this.rl.get(k) || 0) < 45) return;
        this.rl.set(k, now);
      }
      const o = this.sockOf(a.a);
      if (o && o.deserializeAttachment().a === a.u) { try { o.send(data); } catch (e) { /* сокет уже закрыт */ } }
      return;
    }
    if (m.t === "bm") { if (a.b) this.battleMsg(ws, a, m, data); return; }
    if (data.length > 300) return;
    if (["bhero", "sqx", "bq", "bqc", "bgo", "bh"].includes(m.t)) { this.battleAsk(ws, a, m); return; }
    if (m.t === "fi" || m.t === "fa" || m.t === "fn" || m.t === "fic") return this.friendMsg(ws, m);
    if (m.t === "aq" && HERO_IDS.includes(m.id)) {
      if (a.d || a.a || (ADV_ALLOW.length && !ADV_ALLOW.includes(a.u))) return;
      a.ah = m.id; a.ap = power(m.p); a.tq = 0;
      if (m.solo) {
        a.a = "@"; a.aq = 0; ws.serializeAttachment(a);
        this.broadcast({ t: "l", u: a.u }, a.u);
        this.sendTo(ws, { t: "as", s: 0, o: null });
      } else { a.aq = 1; ws.serializeAttachment(a); this.tryMatchAdv(ws); }
      return;
    }
    if (m.t === "tq") { // ищу напарника в «Десятый»: миссия та, что открыта у обоих
      if (a.d || a.a) return;
      const mi = Math.max(0, Math.min(5, m.mi | 0)); a.ap = power(m.p); a.q = 0; a.aq = 0;
      for (const w of this.live()) { const b = w.deserializeAttachment(); if (b.u !== a.u && b.tq && !b.d && !b.a) { this.pairTen(w, b, ws, a, Math.min(mi, b.tq - 1)); return; } }
      a.tq = mi + 1; ws.serializeAttachment(a); return;
    }
    if (m.t === "tqc") { if (a.tq) { a.tq = 0; ws.serializeAttachment(a); } return; }
    if (m.t === "aqc") { if (a.aq) { a.aq = 0; ws.serializeAttachment(a); } return; }
    if (m.t === "aend") { this.endAdv(ws, true); return; }
    if (a.a) return; // в подземелье общая комната игрока не видит
    if (m.t === "p") {
      const now = Date.now();
      if (now - a.ts < 50) return; // не чаще 20 раз в секунду
      a.ts = now;
      if (a.d) {
        // в дуэли позиции видит только соперник
        const o = this.sockOf(a.d);
        ws.serializeAttachment(a);
        if (o) this.sendTo(o, { t: "dp", x: lim(m.x, 20), z: lim(m.z, 20), f: lim(m.f, 10), y: Math.max(0, lim(m.y, 6)), m: m.m ? 1 : 0, hp: Math.max(0, Math.min(1000, +m.hp || 0)) });
        return;
      }
      a.x = lim(m.x, 35.5); a.z = lim(m.z, 35.5); a.f = lim(m.f, 10); a.m = m.m ? 1 : 0;
      ws.serializeAttachment(a);
      this.broadcast({ t: "p", u: a.u, x: a.x, z: a.z, f: a.f, m: a.m }, a.u);
    } else if (m.t === "h" && HERO_IDS.includes(m.id)) {
      if (a.d) return;
      a.h = m.id;
      ws.serializeAttachment(a);
      this.broadcast({ t: "h", u: a.u, h: a.h }, a.u);
    } else if (m.t === "q" && HERO_IDS.includes(m.id)) {
      if (a.d || a.a) return;
      a.q = 1; a.tq = 0; a.dh = m.id;
      ws.serializeAttachment(a);
      this.tryMatch(ws);
    } else if (m.t === "qc") {
      if (a.q) { a.q = 0; ws.serializeAttachment(a); }
    } else if (a.d && (m.t === "da" || m.t === "dx")) {
      // эффект атаки / удар по сопернику
      const o = this.sockOf(a.d);
      if (!o) return;
      if (m.t === "da") this.sendTo(o, { t: "da", k: [1, 2, 3, 4].includes(m.k) ? m.k : 0, f: lim(m.f, 10), x: lim(m.x, 20), z: lim(m.z, 20) });
      else {
        const now = Date.now();
        if (now - a.hs < 40) return; // не чаще 25 ударов в секунду
        a.hs = now; ws.serializeAttachment(a);
        this.sendTo(o, { t: "dx", d: Math.max(0, Math.min(150, +m.d || 0)), x: lim(m.x, 20), z: lim(m.z, 20) });
      }
    } else if (a.d && m.t === "dd") {
      // я проиграл
      this.endDuel(ws, a.d, "ko");
    } else if (a.d && m.t === "dq") {
      // я сдался / вышел из дуэли
      this.endDuel(ws, a.d, "quit");
    }
  }
  // ---- онлайн-гонки Виража: очередь на 2–4 игроков, дальше сервер только пересылает положение машин ----
  raceSockets(uids) { return this.live().filter((w) => uids.includes(w.deserializeAttachment().u)); }
  raceQueueInfo(n) {
    const q = this.live().filter((w) => { const b = w.deserializeAttachment(); return b.g === "race" && b.rq === n && !b.mt; });
    for (const w of q) this.sendTo(w, { t: "rw", n, have: q.length });
    return q;
  }
  raceMsg(ws, a, m, data) {
    if (m.t === "rq" && [2, 3, 4].includes(m.n)) {
      if (a.mt) return;
      a.rq = m.n; a.car = /^[a-z]{1,8}$/.test(m.car || "") ? m.car : "junk";
      ws.serializeAttachment(a);
      const q = this.raceQueueInfo(m.n);
      if (q.length >= m.n) {
        const group = q.slice(0, m.n), id = Math.random().toString(36).slice(2, 10), track = Math.floor(Math.random() * 9);
        const players = group.map((w) => { const b = w.deserializeAttachment(); return { u: b.u, n: b.n, car: b.car }; });
        const uids = players.map((p) => p.u);
        group.forEach((w, slot) => {
          const b = w.deserializeAttachment(); b.rq = 0; b.mt = id; b.mm = uids; w.serializeAttachment(b);
          this.sendTo(w, { t: "rs", id, track, laps: 3, slot, players, in: 4000 });
        });
        this.raceQueueInfo(m.n);
      }
      return;
    }
    if (m.t === "rqc") { const n = a.rq; a.rq = 0; ws.serializeAttachment(a); if (n) this.raceQueueInfo(n); return; }
    if (!a.mt) return;
    if (m.t === "rp" || m.t === "rf") {
      if (m.t === "rp") { const now = Date.now(); if (now - a.ts < 45) return; a.ts = now; ws.serializeAttachment(a); }
      if (data.length > 400) return;
      const msg = JSON.stringify(Object.assign({}, m, { u: a.u }));
      for (const w of this.raceSockets(a.mm)) if (w !== ws && w.deserializeAttachment().mt === a.mt) { try { w.send(msg); } catch (e) { /* закрыт */ } }
      return;
    }
    if (m.t === "rl") this.raceLeave(ws);
  }
  raceLeave(ws) {
    const a = ws.deserializeAttachment();
    if (!a || !a.mt) return;
    for (const w of this.raceSockets(a.mm)) if (w !== ws && w.deserializeAttachment().mt === a.mt) this.sendTo(w, { t: "rx", u: a.u });
    a.mt = ""; a.mm = []; ws.serializeAttachment(a);
  }
  // ---- снежки: положение, броски и попадания. Ведущий — кто зашёл раньше всех: он запускает матч и водит ботов ----
  snowHost() { let h = null; for (const w of this.live()) { const a = w.deserializeAttachment(); if (a.g === "snow" && (!h || a.j < h.j || (a.j === h.j && a.u < h.u))) h = a; } return h ? h.u : ""; }
  snowState() { const M = this.snow, now = Date.now(); return M && now < M.end ? { go: M.go - now, left: M.end - now, mode: M.mode, bots: M.bots, lvl: M.lvl, s: M.s } : null; }
  snowMsg(ws, a, m, data) {
    const now = Date.now(), bot = (u) => typeof u === "string" && /^b[0-4]$/.test(u), host = () => this.snowHost() === a.u;
    if (m.t === "sp") {
      if (now - a.ts < 60) return; a.ts = now; a.x = r2(lim(m.x, 20)); a.z = r2(lim(m.z, 20)); a.f = r2(lim(m.f, 10)); a.v = r2(lim(m.v, 9)); a.hp = [0, 1, 2, 3].includes(m.hp) ? m.hp : 3; a.d = m.d ? 1 : 0;
      ws.serializeAttachment(a); this.broadcast({ t: "sp", ...snowPub(a), n: undefined }, a.u); return;
    }
    if (m.t === "sb" && Array.isArray(m.a) && m.a.length <= 5) { // боты ведущего
      if (now - (this.snB || 0) < 60 || !host()) return; this.snB = now;
      this.broadcast({ t: "sb", a: m.a.filter((q) => Array.isArray(q) && bot(q[0])).map((q) => [q[0], r2(lim(q[1], 20)), r2(lim(q[2], 20)), r2(lim(q[3], 10)), r2(lim(q[4], 9)), [0, 1, 2, 3].includes(q[5]) ? q[5] : 3, q[6] ? 1 : 0]) }, a.u); return;
    }
    if (data.length > 220) return;
    if (m.t === "st") { // бросок
      const o = bot(m.o) && host() ? m.o : a.u; if (o === a.u) { if (now - a.tt < 220) return; a.tt = now; ws.serializeAttachment(a); }
      this.broadcast({ t: "st", o, x: r2(lim(m.x, 20)), z: r2(lim(m.z, 20)), vx: r2(lim(m.vx, 22)), vy: r2(lim(m.vy, 12)), vz: r2(lim(m.vz, 22)) }, a.u); return;
    }
    if (m.t === "sh") { // попали в меня (или в моего бота)
      const M = this.snow, v = bot(m.v) && host() ? m.v : a.u, by = bot(m.by) || this.sockOf(m.by) ? m.by : ""; if (!M || now < M.go || now > M.end + 1500 || !by || by === v) return;
      const L = (M.h = M.h || {}); if (now - (L[v] || 0) < 250) return; L[v] = now; M.s[by] = Math.min(999, (M.s[by] || 0) + (m.ko ? 2 : 1));
      this.broadcast({ t: "sh", v, by, ko: m.ko ? 1 : 0, s: M.s }); return;
    }
    if (m.t === "sm") { // ведущий начинает матч
      if (!host() || (this.snow && now < this.snow.end)) return;
      this.snow = { go: now + 3500, end: now + 3500 + SNOW_MS, mode: m.mode === "team" ? "team" : "ffa", bots: [0, 1, 2, 3, 4, 5].includes(m.bots) ? m.bots : 0, lvl: [0, 1, 2].includes(m.lvl) ? m.lvl : 1, s: {} };
      this.broadcast({ t: "sm", m: this.snowState() }); return;
    }
  }
  citySave() { this.ctx.storage.put("city", { race: this.cityRace || null, tag: this.tag || null }); }
  // ---- город: положение игроков, облик, готовые фразы, гонка и догонялки ----
  cityMsg(ws, a, m, data) {
    const now = Date.now();
    if (m.t === "cp") {
      if (now - a.ts < 70) return; // не чаще ~14 раз в секунду
      a.ts = now; a.x = r2(lim(m.x, 330)); a.z = r2(lim(m.z, 330)); a.h = r2(lim(m.h, 10)); a.m = [0, 1, 2].includes(m.m) ? m.m : 0; a.v = r2(lim(m.v, 90)); a.s = r2(lim(m.s, 1));
      a.c = /^[a-z0-9]{1,10}$/.test(m.c || "") ? m.c : ""; a.k = Number.isInteger(m.k) && m.k >= 0 && m.k <= 0xffffff ? m.k : 0;
      if (a.b) { a.w = /^[a-z]{1,10}$/.test(m.w || "") ? m.w : ""; a.g2 = m.g ? 1 : 0; a.hp = Math.round(Math.max(0, Math.min(100, Number.isFinite(m.hp) ? m.hp : 100))); }
      ws.serializeAttachment(a);
      this.broadcast({ t: "cp", ...cityPub(a), n: undefined }, a.u);
      return;
    }
    if (m.t === "cl") { // облик: пересылаем как есть, клиент сам проверяет каждое поле
      if (now - a.tl < 1500 || data.length > 2200 || !m.a || typeof m.a !== "object") return;
      a.tl = now; ws.serializeAttachment(a);
      this.broadcast({ t: "cl", u: a.u, a: m.a }, a.u);
      return;
    }
    if (data.length > 200) return;
    if (m.t === "ce" && Number.isInteger(m.e) && m.e >= 0 && m.e < 10) {
      if (now - a.te < 900) return;
      a.te = now; ws.serializeAttachment(a); this.broadcast({ t: "ce", u: a.u, e: m.e }); return;
    }
    // ---- баттл: урон проходит, только если режим включён у обоих ----
    const B = (this.bat = this.bat || new Map()), rec = (u) => { let r = B.get(u); if (!r) B.set(u, r = { pool: 220, t: now, last: 0, by: "", down: 0, act: 0, tog: 0 }); return r; };
    if (m.t === "cb") {
      const r = rec(a.u); if (now - r.tog < 600) return; r.tog = now;
      if (!m.on && a.b && now - r.last < 8e3) { this.sendTo(ws, { t: "cbn" }); return; } // посреди драки не выключить
      a.b = m.on ? 1 : 0; a.ko = 0; ws.serializeAttachment(a); this.broadcast({ t: "cb", u: a.u, n: a.n, on: a.b }); return;
    }
    if (m.t === "ch" && typeof m.u === "string") { // попал
      if (!a.b || m.u === a.u || !Number.isFinite(m.d) || m.d <= 0) return;
      const o = this.sockOf(m.u), b = o && o.deserializeAttachment(); if (!b || b.g !== "city" || !b.b || b.m === 2) return;
      const k = ["hand", "gun", "boom", "car", "veh"].includes(m.k) ? m.k : "hand", far = Math.hypot(a.x - b.x, a.z - b.z); if (far > (k === "hand" ? 7 : k === "car" ? 16 : 230)) return;
      const r = rec(a.u), v = rec(b.u); if (now < v.down || now < r.down) return;
      r.pool = Math.min(220, r.pool + (now - r.t) * 0.18); r.t = now; const d = Math.min(100, m.d, r.pool); if (d < 1) return; r.pool -= d;
      r.last = v.last = now; v.by = a.u; v.byT = now; const l = Math.hypot(lim(m.nx, 1), lim(m.nz, 1)) || 1;
      this.sendTo(o, { t: "ch", u: a.u, d: r2(d), k, nx: r2(lim(m.nx, 1) / l), nz: r2(lim(m.nz, 1) / l) }); return;
    }
    if (m.t === "ck") { // меня уложили: кто — помнит сервер
      const v = rec(a.u); if (!a.b || now < v.down || !v.by || now - v.byT > 12e3) return; v.down = now + 6500;
      const o = this.sockOf(v.by), b = o && o.deserializeAttachment(); v.by = ""; v.last = 0; if (b) { b.ko = (b.ko | 0) + 1; o.serializeAttachment(b); }
      this.broadcast({ t: "ck", u: a.u, n: a.n, by: b ? b.u : "", bn: b ? b.n : "", s: b ? b.ko : 0 }); return;
    }
    if (m.t === "ca" && a.b && BATTLE_ACT.test(m.k || "")) { // чужие удары, выстрелы и взрывы: только картинка
      const r = rec(a.u); if (now - r.act < 70) return; r.act = now;
      this.broadcast({ t: "ca", u: a.u, k: m.k, ...(m.k === "shot" || m.k === "boom" ? { w: /^[a-z]{1,10}$/.test(m.w || "") ? m.w : "", x: r2(lim(m.x, 400)), y: r2(lim(m.y, 200)), z: r2(lim(m.z, 400)) } : {}) }, a.u); return;
    }
    if (m.t === "cr") { // зову на гонку: старт через 12 секунд
      if (this.cityRace && now < this.cityRace.end) return;
      const x = r2(lim(m.x, 330)), z = r2(lim(m.z, 330)); if (Math.hypot(x - a.x, z - a.z) < 60) return;
      this.cityRace = { x, z, go: now + 12e3, end: now + 192e3, in: [a.u], fin: [] }; this.citySave();
      this.broadcast({ t: "cr", u: a.u, n: a.n, x, z, in: 12e3 }); return;
    }
    const R = this.cityRace;
    if (m.t === "crj") { if (R && now < R.go && !R.in.includes(a.u)) { R.in.push(a.u); this.citySave(); this.broadcast({ t: "crj", u: a.u, n: a.n, c: R.in.length }); } return; }
    if (m.t === "crf") {
      if (!R || now < R.go || now > R.end || !R.in.includes(a.u) || R.fin.includes(a.u) || Math.hypot(a.x - R.x, a.z - R.z) > 16) return;
      R.fin.push(a.u); this.broadcast({ t: "crf", u: a.u, n: a.n, p: R.fin.length, s: Math.round((now - R.go) / 100) / 10 });
      if (R.fin.length >= R.in.length) this.cityRace = null; this.citySave(); return;
    }
    if (m.t === "ct") { // догонялки на 3 минуты, водит случайный
      if (this.tag && now < this.tag.end) return;
      const all = this.live(); if (all.length < 2) return;
      const it = all[Math.floor(Math.random() * all.length)].deserializeAttachment();
      this.tag = { it: it.u, end: now + 180e3, safe: now + 5e3 }; this.citySave();
      this.broadcast({ t: "ct", it: it.u, n: it.n, left: 180e3 }); return;
    }
    if (m.t === "ctg" && typeof m.u === "string") {
      const T = this.tag; if (!T || now > T.end || T.it !== a.u || now < T.safe) return;
      const o = this.sockOf(m.u), b = o && o.deserializeAttachment(); if (!b || Math.hypot(a.x - b.x, a.z - b.z) > 11) return;
      T.it = b.u; T.safe = now + 4e3; this.citySave(); this.broadcast({ t: "ct", it: b.u, n: b.n, by: a.n, left: T.end - now });
    }
  }
  cityLeave(a) {
    if (this.bat) this.bat.delete(a.u);
    this.broadcast({ t: "l", u: a.u }, a.u); const T = this.tag, R = this.cityRace, rest = this.live().map((w) => w.deserializeAttachment()).filter((b) => b.u !== a.u);
    if (R) { R.in = R.in.filter((u) => u !== a.u); if (!R.in.length || R.fin.length >= R.in.length) this.cityRace = null; }
    if (T && T.it === a.u) { if (rest.length < 2) { this.tag = null; this.broadcast({ t: "ct", it: "", left: 0 }, a.u); } else { const b = rest[Math.floor(Math.random() * rest.length)]; T.it = b.u; T.safe = Date.now() + 4e3; this.broadcast({ t: "ct", it: b.u, n: b.n, left: T.end - Date.now() }, a.u); } }
    if (R || T) this.citySave();
  }
  drop(ws) {
    const a = ws.deserializeAttachment();
    if (a && a.g === "chat") { if (a.dead) return; ws.serializeAttachment({ ...a, dead: true }); chatHub.leave(this, a); return; }
    if (a && a.g === "snow") { if (a.dead) return; ws.serializeAttachment({ ...a, dead: true }); this.broadcast({ t: "sl", u: a.u, host: this.snowHost() }, a.u); return; }
    if (a && a.g === "city") { if (a.dead) return; ws.serializeAttachment({ ...a, dead: true }); this.cityLeave(a); return; }
    if (a && a.g === "race") { const n = a.rq; this.raceLeave(ws); ws.serializeAttachment({ ...ws.deserializeAttachment(), dead: true, rq: 0 }); if (n) this.raceQueueInfo(n); return; }
    if (a && !a.dead && (a.sq || a.bq)) { this.queueStop(a); this.squadLeave(ws); }
    if (a && !a.dead && a.a) { this.endAdv(ws, false); ws.serializeAttachment({ ...ws.deserializeAttachment(), dead: true }); this.broadcast({ t: "l", u: a.u }, a.u); return; }
    if (a && !a.dead) {
      if (a.d) {
        const o = this.sockOf(a.d);
        ws.serializeAttachment({ ...a, dead: true });
        if (o) this.endDuel(o, a.d, "left");
        this.broadcast({ t: "l", u: a.u }, a.u);
        return;
      }
      ws.serializeAttachment({ ...a, dead: true });
      this.broadcast({ t: "l", u: a.u }, a.u);
    }
  }
  webSocketClose(ws) { this.drop(ws); try { ws.close(); } catch (e) { /* ничего */ } }
  webSocketError(ws) { this.drop(ws); }
}

// ---------- Гавань VR: игру отдаём только тем, кто купил её в Meta Horizon Store ----------
// Включается секретом QUEST_APP_SECRET и переменной QUEST_APP_ID в Cloudflare. Пока их нет, страница открыта для проб.
// Обёртка в шлеме приносит u (кто) и n (одноразовое подтверждение), Meta проверяет оба, дальше живёт подписанная кука.
async function questSign(env, text) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.QUEST_APP_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode("gvr|" + text)))].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function questAsk(env, path, data) {
  const r = await fetch("https://graph.oculus.com/" + path, { method: "POST", body: new URLSearchParams({ access_token: "OC|" + env.QUEST_APP_ID + "|" + env.QUEST_APP_SECRET, ...data }) });
  return r.ok ? r.json() : {};
}
export async function questGate(req, env, url) {
  const page = () => { const u = new URL("/gavan-vr", url); return env.ASSETS.fetch(new Request(u, { headers: req.headers })); };
  if (!env.QUEST_APP_SECRET || !env.QUEST_APP_ID) return page();
  const q = url.searchParams, u = q.get("u") || "", n = q.get("n") || "", c = /(?:^|;\s*)gvr=(\d{1,24})\.(\d{10})\.([0-9a-f]{64})/.exec(req.headers.get("cookie") || "");
  if (/^\d{1,24}$/.test(u) && n && n.length < 2000) {
    try {
      const id = await questAsk(env, "user_nonce_validate", { user_id: u, nonce: n }), own = id.is_valid === true && await questAsk(env, env.QUEST_APP_ID + "/verify_entitlement", { user_id: u });
      if (own && own.success === true) { const t = u + "." + (Math.floor(Date.now() / 1000) + 7 * 86400); return new Response(null, { status: 302, headers: { location: "/gavan-vr?app=gavan", "cache-control": "no-store", "set-cookie": "gvr=" + t + "." + await questSign(env, t) + "; Path=/; Max-Age=604800; HttpOnly; Secure; SameSite=Lax" } }); }
    } catch (e) { console.error("quest", e && e.message); }
  }
  if (c && +c[2] > Date.now() / 1000 && await questSign(env, c[1] + "." + c[2]) === c[3]) { const r = await page(), h = new Headers(r.headers); h.set("cache-control", "private, no-store"); return new Response(r.body, { status: r.status, headers: h }); }
  return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Rusty Harbor VR</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0d0f14;color:#f1f3f8;font:20px/1.5 system-ui;text-align:center"><main style="padding:24px;max-width:34em"><h1>Rusty Harbor VR</h1><p>The game runs from the Meta Horizon Store app. Open Rusty Harbor VR in your headset library.</p><p>Игра запускается из приложения Meta Horizon Store. Открой Rusty Harbor VR в библиотеке шлема.</p></main>', { status: 403, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // подтверждение сайта для Google Search Console: отдаём ровно по этому адресу, без перенаправления на адрес без .html
    if (url.pathname === "/google5897fb2d02140506.html") return new Response("google-site-verification: google5897fb2d02140506.html", { headers: { "content-type": "text/html; charset=utf-8" } });
    if (url.pathname === "/gavan-vr" || url.pathname === "/gavan-vr.html") return questGate(req, env, url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    try {
      await init(env);
      return await route(req, env);
    } catch (e) {
      if (e instanceof HttpError) return fail(e.code, e.status);
      console.error(e && e.stack || e);
      return fail("server", 500);
    }
  },
};
