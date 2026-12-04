// Claudix: геймпад (Xbox, PlayStation, MFi) для меню и простых игр.
// Крестовина или левый стик — переходить между кнопками, A/✕ — нажать, B/○ — назад (как Escape).
// Игра может отключить меню-навигацию (например, во время гонки) и читать геймпад сама: CXPad.pad().
(function () {
  "use strict";
  if (window.CXPad) return;
  var NAV_ON = function () { return true; }, HOME = function () { return null; };
  var prev = {}, dirHeld = null, dirNext = 0, cur = null, frameCbs = [];

  var css = document.createElement("style");
  css.textContent = ".cxpad-f{outline:3px solid #39d3ff!important;outline-offset:3px!important;box-shadow:0 0 0 7px rgba(57,211,255,.35)!important}";
  (document.head || document.documentElement).appendChild(css);

  function pad() {
    var list = navigator.getGamepads ? navigator.getGamepads() : null;
    if (list) for (var i = 0; i < list.length; i++) if (list[i] && list[i].connected) return list[i];
    return null;
  }
  function down(gp, b) { var x = gp.buttons[b]; return !!x && (x.pressed || x.value > 0.35); }
  // нажатие с этого кадра (а не удержание)
  function pressed(gp, b) { var on = down(gp, b), was = !!prev[b]; return on && !was; }

  function visible(el) {
    if (!el || el.closest("[hidden]")) return false; // выключенные кнопки тоже выбираем: по ним удобно листать, а нажатие просто ничего не сделает
    var r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var cs = getComputedStyle(el); if (cs.visibility === "hidden" || +cs.opacity === 0 || cs.pointerEvents === "none") return false;
    // на экране: проверяем, что кнопку не закрывает окно поверх
    if (r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) {
      var x = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
      var hit = document.elementFromPoint(x, y);
      if (hit && hit !== el && !el.contains(hit) && !hit.contains(el)) return false;
    }
    return true;
  }
  function items() {
    return Array.prototype.filter.call(document.querySelectorAll('button, a[href], select, input:not([type=hidden]), [role=button], [tabindex]:not([tabindex="-1"])'), visible);
  }
  function mark(el) {
    if (cur && cur !== el) cur.classList.remove("cxpad-f");
    cur = el; if (!el) return;
    el.classList.add("cxpad-f");
    try { el.focus({ preventScroll: true }); } catch (e) { /* ничего */ }
    try { el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" }); } catch (e) { el.scrollIntoView(false); }
  }
  function start() {
    var h = HOME(); if (h && visible(h)) return h;
    var a = document.activeElement; if (a && a !== document.body && visible(a)) return a;
    return items()[0] || null;
  }
  function move(dx, dy) {
    if (!cur || !visible(cur)) { mark(start()); return; }
    var r0 = cur.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2, best = null, bs = 1e9;
    items().forEach(function (el) {
      if (el === cur || cur.contains(el) || el.contains(cur)) return;
      var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var along = (x - cx) * dx + (y - cy) * dy, side = Math.abs((x - cx) * dy) + Math.abs((y - cy) * dx);
      // кнопка должна лежать именно в эту сторону, а не просто чуть сдвинута
      var gap = dx ? (dx > 0 ? r.left - r0.right : r0.left - r.right) : (dy > 0 ? r.top - r0.bottom : r0.top - r.bottom);
      if (along <= 2 || gap < -Math.min(r.width, r.height, r0.width, r0.height) * 0.5) return;
      var s = along + side * 2.2;
      if (s < bs) { bs = s; best = el; }
    });
    if (best) mark(best);
  }
  function key(code) { try { var t = document.activeElement || window; t.dispatchEvent(new KeyboardEvent("keydown", { code: code, key: code, bubbles: true, cancelable: true })); setTimeout(function () { t.dispatchEvent(new KeyboardEvent("keyup", { code: code, key: code, bubbles: true })); }, 60); } catch (e) { /* ничего */ } }

  function tick(now) {
    requestAnimationFrame(tick);
    var gp = pad();
    if (!gp) { prev = {}; dirHeld = null; return; }
    for (var i = 0; i < frameCbs.length; i++) try { frameCbs[i](gp); } catch (e) { /* игра сама разберётся */ }
    if (NAV_ON()) {
      var ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, d = null;
      if (down(gp, 12) || ay < -0.55) d = "u"; else if (down(gp, 13) || ay > 0.55) d = "d"; else if (down(gp, 14) || ax < -0.55) d = "l"; else if (down(gp, 15) || ax > 0.55) d = "r";
      if (d && (d !== dirHeld || now >= dirNext)) {
        dirNext = now + (d !== dirHeld ? 380 : 130); dirHeld = d;
        move(d === "l" ? -1 : d === "r" ? 1 : 0, d === "u" ? -1 : d === "d" ? 1 : 0);
      } else if (!d) dirHeld = null;
      if (pressed(gp, 0)) {
        // ничего не выбрано: жмём кнопку по умолчанию (лимон, «Продолжить»), а если её нет — только подсвечиваем,
        // чтобы случайно не нажать «← Claudix»
        var el = cur && visible(cur) ? cur : null, h = HOME();
        if (!el && h && visible(h)) el = h;
        if (el) { mark(el); el.click(); } else mark(start());
      }
      if (pressed(gp, 1)) key("Escape");
    } else if (cur) { cur.classList.remove("cxpad-f"); cur = null; }
    prev = {}; for (var b = 0; b < gp.buttons.length; b++) prev[b] = down(gp, b);
  }
  // пальцем или мышкой — рамку геймпада убираем
  window.addEventListener("pointerdown", function () { if (cur) { cur.classList.remove("cxpad-f"); cur = null; } }, true);
  requestAnimationFrame(tick);

  window.CXPad = {
    pad: pad,
    down: down,
    // nav: { active: () => меню сейчас управляется геймпадом?, home: () => кнопка по умолчанию }
    nav: function (o) { if (o.active) NAV_ON = o.active; if (o.home) HOME = o.home; },
    onFrame: function (cb) { frameCbs.push(cb); },
    focus: mark
  };
})();
