// Claudix Токены: магазин прямо внутри игры (и список товаров для главной).
// Игра вызывает CXTok.mount(кнопка, { game: "lemon" | "liga" | "viraj", save: функция_сохранения }).
// Цены и списание — на сервере. После покупки страница перезагружается, чтобы игра взяла свежее сохранение.
(function () {
  "use strict";
  if (window.CXTok) return;
  var T = function (s) { return window.TR ? window.TR(s) : s; };
  var LX = [2, 3, 5, 10, 20, 50, 100, 300, 1000];
  var HEROES = [["storm", "Шторм-Джей"], ["shade", "Тень-9"], ["graviton", "Гравитон"], ["flame", "Пламень"], ["abyss", "Бездна"], ["virus", "Вирус"], ["phantom", "Фантом"], ["titan", "Титан"], ["chronos", "Хронос"], ["sol", "Сол"], ["keeper", "Хранитель Вирус"]];
  var ITEMS = {
    lemon: LX.map(function (x, i) { return { id: "lemon-x" + i, name: T("Икс") + " ×" + x, sub: T("Сразу умножает все лимоны"), tier: i }; })
      .concat([{ id: "lemon-inf", name: T("Икс без конца"), sub: T("Ещё ×2 ко всему. Можно брать много раз") }]),
    liga: [{ id: "liga-5k", name: "5 000", sub: T("монет Лиги Улиц") }, { id: "liga-25k", name: "25 000", sub: T("монет Лиги Улиц") }, { id: "liga-100k", name: "100 000", sub: T("монет Лиги Улиц") }]
      .concat(HEROES.map(function (h) { return { id: "hero-" + h[0], name: T(h[1]), sub: T("Герой Лиги Улиц"), hero: h[0] }; }))
      .concat([{ id: "hero-mine", name: T("Мой герой"), sub: T("Герой из твоего аватара, способность выбирает нейросеть"), hero: "mine" },
        { id: "mine-reroll", name: T("Новая способность"), sub: T("Нейросеть заново выберет способность твоему герою"), needs: "mine" }]),
    viraj: [{ id: "viraj-10k", name: "10 000", sub: T("монет Виража-9") }, { id: "viraj-50k", name: "50 000", sub: T("монет Виража-9") }, { id: "viraj-200k", name: "200 000", sub: T("монет Виража-9") }]
    // Призрак-X пока спрятан (дизайн решаем): { id: "car-ghostx", name: T("Призрак-X"), sub: T("Эксклюзивная машина. Новая модель Призрака"), car: "ghostx" }
  };
  var ERR = { not_owned: "Сначала купи своего героя", no_tokens: "Не хватает токенов", owned: "Это у тебя уже есть", network: "Нет связи с сервером", unauthorized: "Войди в аккаунт заново", slow_down: "Слишком много покупок подряд, подожди минутку", busy: "Игра сейчас сохраняется, попробуй ещё раз" };

  function C() { return window.Claudix; }
  function fmt(n) { return Number(n || 0).toLocaleString(window.CLX ? window.CLX.LOCALE : "ru-RU"); }
  function local(game) { var c = C(), s = c && c.session(); if (!s) return {}; try { return JSON.parse(localStorage.getItem(c.saveKey(game, s.user)) || "{}") || {}; } catch (e) { return {}; } }
  function locked(it) { if (!it.needs) return false; var o = local("liga").owned; return !(Array.isArray(o) && o.indexOf(it.needs) >= 0); }
  function owned(it) {
    if (it.hero) { var o = local("liga").owned; return Array.isArray(o) && o.indexOf(it.hero) >= 0; }
    if (it.car) { var c = local("viraj").owned; return Array.isArray(c) && c.indexOf(it.car) >= 0; }
    if (it.tier != null) { var t = local("lemon").tiers; return Array.isArray(t) && !!t[it.tier]; }
    return false;
  }

  // золотой токен с чёрным знаком Cx (как иконка Claudix)
  var COIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cdefs%3E%3CradialGradient id='g' cx='.36' cy='.3' r='.78'%3E%3Cstop offset='0' stop-color='%23fff4b8'/%3E%3Cstop offset='.4' stop-color='%23ffd23f'/%3E%3Cstop offset='1' stop-color='%23d08a0b'/%3E%3C/radialGradient%3E%3C/defs%3E%3Ccircle cx='20' cy='20' r='19' fill='url(%23g)' stroke='%23a5650a' stroke-width='2'/%3E%3Ccircle cx='20' cy='20' r='15.6' fill='none' stroke='%23b8770c' stroke-opacity='.45' stroke-width='1'/%3E%3Cpath d='M24.6 13.6 A8.6 8.6 0 1 0 24.6 26.4' fill='none' stroke='%23111' stroke-width='4.6' stroke-linecap='round'/%3E%3Cpath d='M25.4 18.9 L30.6 24.1 M30.6 18.9 L25.4 24.1' stroke='%23111' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E\")";
  var css = ".cxtok-coin{width:1.1em;height:1.1em;flex:none;display:inline-block;vertical-align:-.18em;background:" + COIN + " center/contain no-repeat}" +
    ".cxtok-btn{display:inline-flex;align-items:center;gap:.4em;cursor:pointer;font-weight:800;font-variant-numeric:tabular-nums}" +
    "#cxtok{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:16px;background:rgba(3,8,12,.72);font:15px/1.4 system-ui,-apple-system,sans-serif;color:#eef6f7}" +
    "#cxtok[hidden]{display:none}" +
    "#cxtok .cx-card{width:min(560px,100%);max-height:min(86vh,760px);overflow:auto;background:#0e1d24;border:1px solid rgba(255,255,255,.12);border-radius:18px;padding:16px;display:grid;gap:12px;box-shadow:0 20px 60px rgba(0,0,0,.5)}" +
    "#cxtok .cx-top{display:flex;align-items:center;justify-content:space-between;gap:10px}" +
    "#cxtok h2{margin:0;font-size:1.15rem}" +
    "#cxtok .cx-bal{display:flex;align-items:center;gap:10px;font-size:1.6rem;font-weight:800;font-variant-numeric:tabular-nums}" +
    "#cxtok .cx-x{all:unset;cursor:pointer;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.08);font-size:20px}" +
    "#cxtok .cx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}" +
    "#cxtok .cx-it{display:grid;gap:4px;padding:10px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08)}" +
    "#cxtok .cx-it span{color:#94b0b6;font-size:.82rem}" +
    "#cxtok .cx-it button{margin-top:4px;padding:9px;border-radius:10px;border:0;cursor:pointer;font:inherit;font-weight:800;background:#ff5a8c;color:#1d0610;display:flex;align-items:center;justify-content:center;gap:6px}" +
    "#cxtok .cx-it button.sure{background:#ffd23f;color:#2a1c00}" +
    "#cxtok .cx-it button:disabled{opacity:.5;cursor:default;background:rgba(255,255,255,.1);color:#94b0b6}" +
    "#cxtok .cx-msg{margin:0;min-height:1.3em;font-size:.9rem}#cxtok .cx-msg.bad{color:#ff8da8}#cxtok .cx-msg.ok{color:#7ff0b4}" +
    "#cxtok .cx-note{margin:0;color:#94b0b6;font-size:.85rem}#cxtok a{color:#58d6ff}";

  var SOON = true; // магазин токенов пока закрыт
  var box = null, game = null, saveFn = null, tokens = 0, prices = null, sure = null, sureT, busy = false, buttons = [];
  function $(sel) { return box.querySelector(sel); }
  function build() {
    if (box) return;
    if (!document.getElementById("cxtok-css")) { var st = document.createElement("style"); st.id = "cxtok-css"; st.textContent = css; document.head.appendChild(st); }
    box = document.createElement("div"); box.id = "cxtok"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = '<div class="cx-card"><div class="cx-top"><h2></h2><button class="cx-x" type="button" aria-label="Закрыть">✕</button></div>' +
      '<div class="cx-bal"><span class="cxtok-coin" aria-hidden="true"></span><span class="cx-n">0</span></div>' +
      '<p class="cx-note cx-guest" hidden></p><div class="cx-grid"></div><p class="cx-msg" role="status"></p><p class="cx-note cx-pay"></p></div>';
    $("h2").textContent = T("Claudix Токены");
    $(".cx-x").setAttribute("aria-label", T("Закрыть"));
    $(".cx-pay").textContent = T("Купить токены можно на главной Claudix. Оплата скоро появится.");
    $(".cx-guest").innerHTML = T("Магазин работает с аккаунтом.") + ' <a href="./#acctPanel" target="_top">' + T("Войти на главной") + "</a>";
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    $(".cx-x").addEventListener("click", close);
    $(".cx-grid").addEventListener("click", onBuy);
    // Escape (и B на геймпаде) закрывает окно, а не ставит игру на паузу
    window.addEventListener("keydown", function (e) { if (!box.hidden && (e.key === "Escape" || e.code === "Escape")) { e.stopImmediatePropagation(); e.preventDefault(); close(); } }, true);
    document.body.appendChild(box);
    if (SOON) {
      $(".cx-bal").innerHTML = '<span class="cxtok-coin" aria-hidden="true"></span><span>' + T("Скоро") + "</span>";
      $(".cx-grid").hidden = true; $(".cx-guest").hidden = true;
      $(".cx-pay").textContent = T("Магазин токенов откроется позже. А пока всё в играх покупается за игровые монеты.");
    }
  }
  function say(t, ok) { var m = $(".cx-msg"); m.textContent = t ? T(t) : ""; m.className = "cx-msg" + (ok === true ? " ok" : ok === false ? " bad" : ""); }
  function paintButtons() { if (SOON) return; buttons.forEach(function (b) { var n = b.querySelector(".cxtok-n"); if (n) n.textContent = fmt(tokens); }); }
  function paint() {
    if (SOON) return;
    var c = C(), s = !!(c && c.session());
    $(".cx-n").textContent = fmt(tokens);
    $(".cx-guest").hidden = s;
    $(".cx-grid").innerHTML = (ITEMS[game] || []).map(function (it) {
      var price = prices ? prices[it.id] : null, has = s && owned(it), lk = s && locked(it), label, dis = !s || price == null || has || lk || busy;
      if (has) label = T("Уже есть");
      else if (lk) label = T("Сначала купи героя");
      else if (sure === it.id) label = T("Точно? Купить");
      else label = '<span class="cxtok-coin" aria-hidden="true"></span>' + (price == null ? "…" : fmt(price));
      return '<div class="cx-it"><b>' + it.name + "</b><span>" + it.sub + '</span><button type="button" data-id="' + it.id + '"' + (sure === it.id ? ' class="sure"' : "") + (dis ? " disabled" : "") + ">" + label + "</button></div>";
    }).join("");
    paintButtons();
  }
  function load() {
    if (SOON) return;
    var c = C();
    if (!c || !c.session() || !c.wallet) { tokens = 0; if (box) paint(); else paintButtons(); return; }
    c.wallet().then(function (w) { if (w) { tokens = w.tokens; prices = w.shop; } if (box && !box.hidden) paint(); else paintButtons(); });
  }
  function onBuy(e) {
    var b = e.target.closest("button[data-id]"); if (!b || b.disabled) return;
    var id = b.getAttribute("data-id"), price = prices && prices[id];
    if (sure !== id) {
      if (price > tokens) { say(ERR.no_tokens, false); return; }
      sure = id; clearTimeout(sureT); sureT = setTimeout(function () { sure = null; paint(); }, 5000); say(""); paint(); return;
    }
    sure = null; clearTimeout(sureT); busy = true; say("Покупаю…"); paint();
    try { if (saveFn) saveFn(); } catch (err) { /* сохраним как получится */ }
    C().buy(id, { freeze: true }).then(function (r) {
      busy = false;
      if (r.ok) {
        tokens = r.tokens; say("Готово! Покупка уже в игре", true); paint();
        if (C().buzz) C().buzz("success");
        // игра держит прогресс в памяти — перезапускаем её, чтобы она взяла сохранение с покупкой
        setTimeout(function () { location.reload(); }, 700);
      } else { say(ERR[r.code] || "Не получилось, попробуй ещё раз", false); paint(); }
    });
  }
  function open() { build(); sure = null; busy = false; say(""); paint(); box.hidden = false; load(); var f = box.querySelector(".cx-it button:not([disabled])") || $(".cx-x"); try { f.focus({ preventScroll: true }); } catch (e) { /* ничего */ } }
  function close() { if (box) box.hidden = true; }

  window.CXTok = {
    ITEMS: ITEMS, SOON: SOON,
    isOpen: function () { return !!box && !box.hidden; },
    open: open, close: close,
    // кнопка с балансом внутри игры
    mount: function (btn, o) {
      if (!btn) return;
      if (window.CLAUDIX_APP) { btn.hidden = true; btn.style.display = "none"; return; } // в приложении токенов нет совсем
      game = o.game; saveFn = o.save || null;
      btn.classList.add("cxtok-btn");
      btn.innerHTML = '<span class="cxtok-coin" aria-hidden="true"></span><span class="cxtok-n">' + (SOON ? T("Скоро") : "0") + "</span>";
      btn.setAttribute("aria-label", T("Claudix Токены"));
      btn.title = T("Claudix Токены");
      btn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); open(); });
      buttons.push(btn);
      if (!document.getElementById("cxtok-css")) { var st = document.createElement("style"); st.id = "cxtok-css"; st.textContent = css; document.head.appendChild(st); }
      load();
      document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
    }
  };
})();
