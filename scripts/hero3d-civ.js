  // ================= горожане Ржавой Гавани: обычные люди в обычной одежде =================
  // Этот кусок вставляет в public/hero3d.js скрипт scripts/build-hero3d.js — внутрь CXHero.init, рядом с кодом героев Лиги.
  // Голову, лицо, глаза и волосы строит общий код героев. Здесь — тело настоящих пропорций (без геройских мышц)
  // и одежда слоями: верх, низ, обувь, очки, наушники, сумки. near — подробный вариант для близкого плана, иначе лёгкий.
  var CIV_PROF = {
    // половина ширины торса по высоте: таз, талия, грудь, плечи, шея
    m: [[0.0, -0.165], [0.12, -0.162], [0.2, -0.14], [0.226, -0.1], [0.232, -0.04], [0.232, 0.03], [0.225, 0.11], [0.216, 0.19], [0.214, 0.27], [0.222, 0.35], [0.234, 0.44], [0.246, 0.53], [0.254, 0.61], [0.258, 0.68], [0.256, 0.73], [0.236, 0.765], [0.18, 0.795], [0.115, 0.815], [0.06, 0.826], [0.0, 0.83]],
    f: [[0.0, -0.165], [0.13, -0.162], [0.21, -0.14], [0.244, -0.09], [0.252, -0.03], [0.248, 0.04], [0.232, 0.12], [0.206, 0.21], [0.195, 0.28], [0.2, 0.36], [0.212, 0.44], [0.222, 0.52], [0.228, 0.6], [0.232, 0.67], [0.23, 0.72], [0.212, 0.755], [0.162, 0.788], [0.105, 0.81], [0.055, 0.824], [0.0, 0.83]]
  };
  // телосложение: ширина торса, глубина, толщина рук и ног, плечи, тазобедренные суставы, живот
  var CIV_BODY = {
    m: { slim: { tk: 0.88, tz: 0.62, ak: 0.74, lk: 0.9, sh: 0.262, hx: 0.118 }, avg: { tk: 0.95, tz: 0.66, ak: 0.8, lk: 0.97, sh: 0.272, hx: 0.122 },
      athl: { tk: 1.02, tz: 0.68, ak: 0.88, lk: 1.0, sh: 0.288, hx: 0.122 }, heavy: { tk: 1.12, tz: 0.78, ak: 0.92, lk: 1.08, sh: 0.282, hx: 0.13, belly: 1 } },
    f: { slim: { tk: 0.8, tz: 0.62, ak: 0.66, lk: 0.9, sh: 0.236, hx: 0.124, cup: 0.8 }, avg: { tk: 0.86, tz: 0.65, ak: 0.7, lk: 0.96, sh: 0.244, hx: 0.13, cup: 1 },
      heavy: { tk: 1.0, tz: 0.76, ak: 0.8, lk: 1.06, sh: 0.252, hx: 0.136, cup: 1.2, belly: 0.7 } }
  };
  // верх: насколько свободно сидит, где кончается (низ), рукав
  var CIV_TOP = {
    tee: { loose: 0.006, hem: 0.0, sleeve: "short", fab: "cotton" }, vneck: { loose: 0.006, hem: 0.0, sleeve: "short", fab: "cotton" },
    hoodie: { loose: 0.02, hem: -0.03, sleeve: "long", cuff: 1, fab: "fleece" }, sweater: { loose: 0.014, hem: -0.01, sleeve: "long", cuff: 1, fab: "knit" },
    shirt: { loose: 0.01, hem: -0.04, sleeve: "long", fab: "cotton" }, bomber: { loose: 0.024, hem: 0.03, sleeve: "long", cuff: 1, fab: "nylon" },
    leather: { loose: 0.02, hem: 0.0, sleeve: "long", fab: "leather" }, coat: { loose: 0.028, hem: -0.165, sleeve: "long", fab: "wool", coat: 1 },
    race: { loose: 0.012, hem: -0.165, sleeve: "long", cuff: 1, fab: "nylon", suit: 1 },
    suit: { loose: 0.012, hem: -0.07, sleeve: "long", fab: "wool", jacket: 1 },           // деловой костюм: пиджак, рубашка, галстук
    vest: { loose: 0.022, hem: -0.02, sleeve: "long", cuff: 1, fab: "nylon", vest: 1 },   // рабочая куртка и светоотражающий жилет
    overalls: { loose: 0.014, hem: -0.165, sleeve: "long", cuff: 1, fab: "cotton", suit: 1, work: 1 },   // рабочий комбинезон
    cop: { loose: 0.026, hem: 0.035, sleeve: "long", cuff: 1, fab: "nylon", vest: 1 }   // полиция: рубашка и бронежилет поверх
  };

  function civSpec(o, spec) {
    var C = Object.assign({ sex: "m", build: "avg", top: "tee", topC: 0x2b3440, topC2: 0xd8d8d8, print: 0, pants: "jeans", pantsC: 0x2a3a5a, belt: 0,
      shoes: "sneak", shoeC: 0xf2f2f0, shoeC2: 0x2a2a2e, sole: 0xf4f4f2, glasses: "none", phones: 0, phonesC: 0x16171b, neck: "none", neckC: 0xd8c070, bag: "none", bagC: 0x2a2c30,
      near: true, hairK: null, hairW: null, texW: null, seed: 1, legs: null, skirtC: 0x2a2a30, fists: 0, shirtC: 0xf2f2f0, tieC: null, apron: null, helmet: null, refl: 0, copcap: null }, spec || {});
    if (!CIV_TOP[C.top]) C.top = "tee";
    return C;
  }
  // регистрация горожанина: облик из данных аватара (лицо, волосы, аксессуары), тело и одежда из spec
  function civKind(o, spec) {
    var C = civSpec(o, spec), K = avatarKind(o), BD = CIV_BODY[C.sex === "f" ? "f" : "m"], b = BD[C.build] || BD.avg;
    K.civ = C; K.civB = Object.assign({}, b); K.style = "civ"; K.body = "civ";
    K.face = Object.assign({}, K.face, { texW: C.texW || (C.near ? 1024 : 256), blush: C.sex === "f" ? 1.15 : 0.85 });
    if (C.age) K.face.age = C.age;
    if (C.headRes) K.head = Object.assign({}, K.head, { res: C.headRes, resH: Math.round(C.headRes * 0.9) });
    if (C.sex === "f") { K.face.stubble = 0; K.beard = null; }
    // капюшон худи лежит на спине, если не надет
    K.hoodDown = null; C.hoodBack = C.top === "hoodie" && !K.hood;
    if (C.helmet != null || C.copcap != null) { K.cap = null; K.hood = null; K.bandana = null; K.avaCover = function (lo, la) { return la > 0.02 ? 0.055 : -1; }; }
    K.implant = null; K.chain = null;
    return K;
  }

  // ---------- ткани на холсте ----------
  function civRng(seed) { var s = (seed | 0) % 2147483646 + 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function civFabric(g, x, y, w, h, color, fab, sc, rnd) {
    var c = new THREE.Color(color);
    g.fillStyle = rgbStr(color); g.fillRect(x, y, w, h);
    // крупные пятна оттенка — ткань никогда не бывает идеально ровной
    var bw = Math.max(8, w / 8 | 0), bh = Math.max(8, h / 8 | 0), lc = document.createElement("canvas"); lc.width = bw; lc.height = bh;
    var lg = lc.getContext("2d"), im = lg.createImageData(bw, bh), d = im.data, amp = fab === "leather" ? 0.22 : fab === "denim" ? 0.16 : fab === "wool" ? 0.12 : 0.08;
    for (var j = 0; j < bh; j++) for (var i = 0; i < bw; i++) {
      var n = (NZ(i / bw * 3 + x * 0.001, j / bh * 3 + y * 0.001, 8, 3) - 0.5) * amp + (NZ2(i / bw, j / bh, 24, 2) - 0.5) * amp * 0.5, o = (j * bw + i) * 4;
      d[o] = Math.max(0, Math.min(255, c.r * 255 * (1 + n))); d[o + 1] = Math.max(0, Math.min(255, c.g * 255 * (1 + n))); d[o + 2] = Math.max(0, Math.min(255, c.b * 255 * (1 + n))); d[o + 3] = 255;
    }
    lg.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(lc, x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    var k, lw = Math.max(1, sc * 1.2);
    if (fab === "denim") {
      // саржа: косые нити, светлые и тёмные
      g.lineWidth = lw; for (k = -h; k < w; k += 3 * Math.max(1, sc * 1.4)) { g.strokeStyle = (k / 3 | 0) % 2 ? "rgba(255,255,255,0.07)" : "rgba(0,0,10,0.09)"; g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); g.stroke(); }
      for (k = 0; k < w * h / 900 * sc; k++) { g.fillStyle = "rgba(255,255,255," + (0.04 + rnd() * 0.08) + ")"; g.fillRect(x + rnd() * w, y + rnd() * h, (2 + rnd() * 10) * sc, Math.max(1, sc)); }
    } else if (fab === "knit") {
      g.lineWidth = lw * 1.4; for (k = 0; k < w; k += 4 * Math.max(1, sc * 1.6)) { g.strokeStyle = "rgba(0,0,0,0.1)"; g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k, y + h); g.stroke(); g.strokeStyle = "rgba(255,255,255,0.06)"; g.beginPath(); g.moveTo(x + k + 1.5 * sc, y); g.lineTo(x + k + 1.5 * sc, y + h); g.stroke(); }
    } else if (fab === "leather") {
      // кожа: морщинки и потёртости, блики на сгибах
      for (k = 0; k < 60 * sc; k++) { g.strokeStyle = "rgba(0,0,0," + (0.08 + rnd() * 0.12) + ")"; g.lineWidth = lw; var lx = x + rnd() * w, ly = y + rnd() * h, ll = (6 + rnd() * 30) * sc; g.beginPath(); g.moveTo(lx, ly); g.quadraticCurveTo(lx + ll * 0.5, ly + (rnd() - 0.5) * 6 * sc, lx + ll, ly + (rnd() - 0.5) * 4 * sc); g.stroke(); }
      for (k = 0; k < 40 * sc; k++) { g.fillStyle = "rgba(255,255,255," + (0.03 + rnd() * 0.05) + ")"; g.beginPath(); g.ellipse(x + rnd() * w, y + rnd() * h, (4 + rnd() * 18) * sc, (2 + rnd() * 5) * sc, rnd() * 3, 0, Math.PI * 2); g.fill(); }
    } else if (fab === "nylon") {
      for (k = 0; k < 14; k++) { var gy = y + rnd() * h, gr = g.createLinearGradient(0, gy - 14 * sc, 0, gy + 14 * sc); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.06)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x, gy - 14 * sc, w, 28 * sc); }
    } else if (fab === "wool") {
      for (k = 0; k < w * h / 300 * sc; k++) { g.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)"; g.fillRect(x + rnd() * w, y + rnd() * h, Math.max(1, 2 * sc), Math.max(1, 2 * sc)); }
    } else if (fab === "fleece") {
      for (k = 0; k < w * h / 500 * sc; k++) { g.fillStyle = "rgba(255,255,255," + rnd() * 0.05 + ")"; g.fillRect(x + rnd() * w, y + rnd() * h, Math.max(1, 3 * sc), Math.max(1, sc)); }
    }
    g.restore();
    noiseOver(g, w, h, 0.06);
  }
  // мягкая тень/свет пятном
  function civBlob(g, x, y, rx, ry, a, light) { g.save(); g.translate(x, y); g.scale(1, ry / rx); radial(g, 0, 0, rx, light ? "rgba(255,255,255," + a + ")" : "rgba(0,0,0," + a + ")", "rgba(0,0,0,0)"); g.restore(); }
  function civStitch(g, x0, y0, x1, y1, color, sc) { g.save(); g.setLineDash([3 * sc, 2.5 * sc]); g.lineWidth = Math.max(1, 1.2 * sc); g.strokeStyle = color; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore(); }

  // ---------- текстура торса: верх поверх низа ----------
  // u — вокруг тела (перед посередине, правый бок тела — u 0.5…0.75, на холсте он левее середины при взгляде спереди: рисуем зеркально)
  function civTex(K, P) {
    var C = K.civ, T0 = CIV_TOP[C.top], W = C.near ? 1024 : 256, H = W / 2, sc = W / 1024, PX = W / 1.34, rnd = civRng(C.seed * 7 + 3);
    var Y = function (y) { return (1 - (y + 0.165) / 0.995) * H; }, Xc = function (dx) { return W / 2 + dx * PX; };   // dx > 0 — правый бок тела
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    // низ: штаны, юбка или комбинезон
    civPantsPaint(g, 0, 0, W, H, C, sc, rnd, true);
    var hemY = T0.hem, yH = Y(hemY);
    if (C.pants !== "skirt" && !T0.suit) {
      // пояс джинсов/брюк: шлёвки, ширинка, карманы
      var wb = 0.05, wy0 = Y(wb + 0.035), wy1 = Y(wb - 0.005);
      g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, wy1, W, 2 * sc); g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(0, wy0, W, 2 * sc);
      if (C.pants === "jeans") {
        var st = "rgba(214,150,70,0.75)";
        civStitch(g, 0, wy0 + 3 * sc, W, wy0 + 3 * sc, st, sc); civStitch(g, 0, wy1 - 3 * sc, W, wy1 - 3 * sc, st, sc);
        // ширинка — J-шов
        g.save(); g.setLineDash([3 * sc, 2.5 * sc]); g.lineWidth = 1.3 * sc; g.strokeStyle = st; g.beginPath(); g.moveTo(Xc(-0.035), wy1); g.lineTo(Xc(-0.035), Y(-0.08)); g.quadraticCurveTo(Xc(-0.03), Y(-0.12), Xc(0), Y(-0.125)); g.stroke(); g.restore();
        // передние карманы и задние накладные
        [-1, 1].forEach(function (s) {
          g.save(); g.lineWidth = 2 * sc; g.strokeStyle = "rgba(0,0,10,0.32)"; g.beginPath(); g.moveTo(Xc(s * 0.1), wy1); g.quadraticCurveTo(Xc(s * 0.13), Y(-0.05), Xc(s * 0.21), Y(-0.06)); g.stroke(); g.restore();
          civStitch(g, Xc(s * 0.102), wy1 + 4 * sc, Xc(s * 0.2), Y(-0.052), st, sc);
          var bx = W / 2 + 0.5 * W + s * 0.1 * PX; bx = ((bx % W) + W) % W;
          [bx, bx - W, bx + W].forEach(function (cx) {
            g.fillStyle = "rgba(0,0,0,0.1)"; g.beginPath(); g.moveTo(cx - 0.06 * PX, Y(0.0)); g.lineTo(cx + 0.06 * PX, Y(0.0)); g.lineTo(cx + 0.055 * PX, Y(-0.11)); g.lineTo(cx, Y(-0.135)); g.lineTo(cx - 0.055 * PX, Y(-0.11)); g.closePath(); g.fill();
            civStitch(g, cx - 0.055 * PX, Y(-0.004), cx + 0.055 * PX, Y(-0.004), st, sc);
          });
        });
        // заклёпки
        g.fillStyle = "#b88a4a"; [-1, 1].forEach(function (s) { g.beginPath(); g.arc(Xc(s * 0.1), wy1 + 3 * sc, 2.4 * sc, 0, 7); g.fill(); });
      }
      // шлёвки
      [-0.17, -0.06, 0.06, 0.17].forEach(function (dx) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(Xc(dx) - 3 * sc, wy0 - 2 * sc, 6 * sc, wy1 - wy0 + 4 * sc); });
      if (C.belt) {
        g.fillStyle = rgbStr(C.belt === 2 ? 0x5a3a22 : 0x16161a); g.fillRect(0, Y(wb + 0.03), W, Y(wb) - Y(wb + 0.03));
        g.fillStyle = "rgba(255,255,255,0.1)"; g.fillRect(0, Y(wb + 0.03), W, sc);
        g.strokeStyle = "#c0c4c8"; g.lineWidth = 2.5 * sc; g.strokeRect(Xc(0.024), Y(wb + 0.034), 0.048 * PX, Y(wb - 0.004) - Y(wb + 0.034));
      }
    }
    // верх
    if (T0.suit) { if (T0.work) civWorkPaint(g, W, H, C, sc, Y, Xc, PX); else civRacePaint(g, W, H, C, sc, Y, Xc, PX); if (C.apron != null) civApronPaint(g, W, H, C, sc, Y, Xc, PX); return civFinish(c, null); }
    civFabric(g, 0, 0, W, yH, C.topC, T0.fab, sc, rnd);
    // складки и объём: подмышки, бока, под грудью, у низа
    [0.25, 0.75].forEach(function (u) { civBlob(g, u * W, Y(0.62), 0.05 * PX, 0.12 * H, 0.22); civBlob(g, u * W, Y(0.3), 0.04 * PX, 0.2 * H, 0.1); });
    if (C.sex === "f") [-1, 1].forEach(function (s) { civBlob(g, Xc(s * 0.09), Y(0.44), 0.08 * PX, 0.03 * H, 0.16); civBlob(g, Xc(s * 0.09), Y(0.55), 0.06 * PX, 0.06 * H, 0.08, true); });
    else [-1, 1].forEach(function (s) { civBlob(g, Xc(s * 0.1), Y(0.56), 0.1 * PX, 0.06 * H, 0.05, true); });
    // тянущие складки от подмышек вниз и к поясу (рисуем мягкими полосами)
    for (var fk = 0; fk < (T0.loose > 0.015 ? 9 : 5); fk++) {
      var fu = rnd(), fy = 0.05 + rnd() * 0.5, fl = 0.08 + rnd() * 0.16, fx = fu * W;
      g.save(); g.translate(fx, Y(fy)); g.rotate((rnd() - 0.5) * 0.9); var fg = g.createLinearGradient(-6 * sc, 0, 6 * sc, 0);
      fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(0.45, "rgba(0,0,0," + (0.08 + T0.loose * 4) + ")"); fg.addColorStop(0.55, "rgba(255,255,255,0.05)"); fg.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = fg; g.fillRect(-6 * sc, -fl * H * 0.5, 12 * sc, fl * H); g.restore();
    }
    // низ верха: подгиб, тень на штанах
    var sh = g.createLinearGradient(0, yH, 0, yH + 10 * sc); sh.addColorStop(0, "rgba(0,0,0,0.35)"); sh.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = sh; g.fillRect(0, yH, W, 10 * sc);
    var top = C.top, dark = new THREE.Color(C.topC).multiplyScalar(0.72).getHex(), c2 = C.topC2;
    if (top === "tee" || top === "vneck") {
      civStitch(g, 0, yH - 5 * sc, W, yH - 5 * sc, "rgba(0,0,0,0.28)", sc);
      g.fillStyle = rgbStr(dark); g.fillRect(0, 0, W, Y(0.805));
      if (top === "vneck") {
        // вырез: кожа в треугольнике
        g.fillStyle = rgbStr(K.face.skin); g.beginPath(); g.moveTo(Xc(-0.07), Y(0.83)); g.lineTo(Xc(0.07), Y(0.83)); g.lineTo(Xc(0), Y(0.68)); g.closePath(); g.fill();
        civBlob(g, Xc(0), Y(0.74), 0.05 * PX, 0.04 * H, 0.15);
        g.strokeStyle = rgbStr(dark); g.lineWidth = 5 * sc; g.beginPath(); g.moveTo(Xc(-0.075), Y(0.83)); g.lineTo(Xc(0), Y(0.675)); g.lineTo(Xc(0.075), Y(0.83)); g.stroke();
      }
      civPrint(g, C, sc, Y, Xc, PX, rnd);
    } else if (top === "hoodie") {
      // кенгуру-карман, шнурки капюшона, резинка по низу
      g.fillStyle = rgbStr(new THREE.Color(C.topC).multiplyScalar(0.94).getHex());
      g.beginPath(); g.moveTo(Xc(-0.14), Y(0.03)); g.lineTo(Xc(0.14), Y(0.03)); g.lineTo(Xc(0.11), Y(0.23)); g.lineTo(Xc(-0.11), Y(0.23)); g.closePath(); g.fill();
      g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 2 * sc; g.stroke();
      [-1, 1].forEach(function (s) { g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(Xc(s * 0.14), Y(0.05)); g.quadraticCurveTo(Xc(s * 0.135), Y(0.15), Xc(s * 0.11), Y(0.21)); g.stroke(); });
      [-1, 1].forEach(function (s) { g.strokeStyle = rgbStr(c2 === C.topC ? 0xe8e8e8 : c2); g.lineWidth = 3.5 * sc; g.beginPath(); g.moveTo(Xc(s * 0.035), Y(0.79)); g.quadraticCurveTo(Xc(s * 0.045), Y(0.7), Xc(s * 0.04), Y(0.6)); g.stroke(); g.fillStyle = "#c8c8c8"; g.fillRect(Xc(s * 0.04) - 2.5 * sc, Y(0.6), 5 * sc, 10 * sc); });
      civRib(g, 0, Y(hemY + 0.06), W, Y(hemY) - Y(hemY + 0.06), dark, sc);
      if (C.print) civPrint(g, C, sc, Y, Xc, PX, rnd, 0.5);
    } else if (top === "sweater") {
      civRib(g, 0, Y(hemY + 0.05), W, Y(hemY) - Y(hemY + 0.05), dark, sc); civRib(g, 0, 0, W, Y(0.8), dark, sc);
      if (C.print) { // скандинавская полоса узора на груди
        var py = Y(0.56); g.fillStyle = rgbStr(c2); g.fillRect(0, py - 10 * sc, W, 4 * sc); g.fillRect(0, py + 14 * sc, W, 4 * sc);
        for (var px2 = 0; px2 < W; px2 += 14 * sc) { g.beginPath(); g.moveTo(px2, py + 9 * sc); g.lineTo(px2 + 5 * sc, py - 2 * sc); g.lineTo(px2 + 10 * sc, py + 9 * sc); g.lineTo(px2 + 5 * sc, py + 12 * sc); g.closePath(); g.fill(); }
      }
    } else if (top === "shirt") {
      if (C.print) civPlaid(g, 0, 0, W, yH, c2, sc);
      // планка с пуговицами, нагрудный карман
      g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1.5 * sc; [-0.016, 0.016].forEach(function (dx) { g.beginPath(); g.moveTo(Xc(dx), Y(0.8)); g.lineTo(Xc(dx), yH); g.stroke(); });
      for (var by = 0.76; by > hemY + 0.03; by -= 0.085) { g.fillStyle = "#ececea"; g.beginPath(); g.arc(Xc(0), Y(by), 3.2 * sc, 0, 7); g.fill(); g.fillStyle = "rgba(0,0,0,0.3)"; g.beginPath(); g.arc(Xc(0), Y(by), 1 * sc, 0, 7); g.fill(); }
      g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 2 * sc; g.strokeRect(Xc(0.09) - 0.035 * PX, Y(0.62), 0.07 * PX, Y(0.5) - Y(0.62));
      civStitch(g, 0, yH - 4 * sc, W, yH - 4 * sc, "rgba(0,0,0,0.25)", sc);
    } else if (top === "bomber") {
      // молния, рибана снизу с полосками, прорезные карманы
      g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(Xc(0) - 3 * sc, 0, 6 * sc, yH); g.fillStyle = "#b8bcc4"; g.fillRect(Xc(0) - 1.2 * sc, 0, 2.4 * sc, yH);
      g.fillStyle = "#c8ccd4"; g.fillRect(Xc(0) - 3 * sc, Y(0.74), 6 * sc, 16 * sc);
      civRib(g, 0, Y(hemY + 0.06), W, Y(hemY) - Y(hemY + 0.06), dark, sc);
      g.fillStyle = rgbStr(c2); g.fillRect(0, Y(hemY + 0.04), W, 3 * sc); g.fillRect(0, Y(hemY + 0.025), W, 3 * sc);
      civRib(g, 0, 0, W, Y(0.79), dark, sc);
      [-1, 1].forEach(function (s) { g.save(); g.translate(Xc(s * 0.15), Y(0.16)); g.rotate(s * -0.5); g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(-0.045 * PX, -3 * sc, 0.09 * PX, 6 * sc); g.restore(); });
    } else if (top === "leather") {
      // косая молния, лацканы, пояс куртки
      g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 5 * sc; g.beginPath(); g.moveTo(Xc(0.08), yH); g.lineTo(Xc(-0.02), Y(0.5)); g.lineTo(Xc(-0.1), Y(0.76)); g.stroke();
      g.strokeStyle = "#c4c8cc"; g.lineWidth = 1.6 * sc; g.beginPath(); g.moveTo(Xc(0.08), yH); g.lineTo(Xc(-0.02), Y(0.5)); g.lineTo(Xc(-0.1), Y(0.76)); g.stroke();
      [-1, 1].forEach(function (s) { g.fillStyle = rgbStr(new THREE.Color(C.topC).multiplyScalar(1.25).getHex()); g.beginPath(); g.moveTo(Xc(s * 0.05), Y(0.82)); g.lineTo(Xc(s * 0.16), Y(0.7)); g.lineTo(Xc(s * 0.08), Y(0.58)); g.closePath(); g.fill(); g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 2 * sc; g.stroke(); });
      g.fillStyle = rgbStr(dark); g.fillRect(0, Y(hemY + 0.045), W, Y(hemY) - Y(hemY + 0.045));
      g.strokeStyle = "#c4c8cc"; g.lineWidth = 2 * sc; g.strokeRect(Xc(0.15), Y(hemY + 0.042), 0.04 * PX, Y(hemY + 0.003) - Y(hemY + 0.042));
      [-1, 1].forEach(function (s) { civStitch(g, Xc(s * 0.12), Y(0.25), Xc(s * 0.2), Y(0.1), "rgba(255,255,255,0.18)", sc); });
    } else if (top === "coat") {
      // двубортное пальто: пуговицы в два ряда, лацканы, пояс
      [-0.06, 0.06].forEach(function (dx) { for (var cy = 0.55; cy > 0.15; cy -= 0.13) { g.fillStyle = "#1a1612"; g.beginPath(); g.arc(Xc(dx), Y(cy), 4 * sc, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.arc(Xc(dx) - sc, Y(cy) - sc, 1.5 * sc, 0, 7); g.fill(); } });
      g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(Xc(0.1), Y(0.66)); g.lineTo(Xc(0.1), 0 + Y(-0.165)); g.stroke();
      [-1, 1].forEach(function (s) { g.fillStyle = rgbStr(new THREE.Color(C.topC).multiplyScalar(0.85).getHex()); g.beginPath(); g.moveTo(Xc(s * 0.04), Y(0.83)); g.lineTo(Xc(s * 0.17), Y(0.72)); g.lineTo(Xc(s * 0.1), Y(0.62)); g.lineTo(Xc(s * 0.02), Y(0.66)); g.closePath(); g.fill(); g.strokeStyle = "rgba(0,0,0,0.35)"; g.stroke(); });
      if (C.belt) { g.fillStyle = rgbStr(dark); g.fillRect(0, Y(0.27), W, Y(0.22) - Y(0.27)); g.strokeStyle = "#a89070"; g.lineWidth = 2.5 * sc; g.strokeRect(Xc(0.03), Y(0.275), 0.06 * PX, Y(0.215) - Y(0.275)); }
      [-1, 1].forEach(function (s) { g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(Xc(s * 0.15) - 0.05 * PX, Y(0.12), 0.1 * PX, 4 * sc); });
    }
    else if (top === "suit") {
      // пиджак: вырез с рубашкой и галстуком, лацканы, две пуговицы, карманы
      g.fillStyle = rgbStr(C.shirtC); g.beginPath(); g.moveTo(Xc(-0.075), Y(0.83)); g.lineTo(Xc(0.075), Y(0.83)); g.lineTo(Xc(0), Y(0.44)); g.closePath(); g.fill();
      civBlob(g, Xc(0), Y(0.7), 0.04 * PX, 0.06 * H, 0.12);
      if (C.tieC != null) { g.fillStyle = rgbStr(C.tieC); g.beginPath(); g.moveTo(Xc(-0.014), Y(0.79)); g.lineTo(Xc(0.014), Y(0.79)); g.lineTo(Xc(0.024), Y(0.5)); g.lineTo(Xc(0), Y(0.465)); g.lineTo(Xc(-0.024), Y(0.5)); g.closePath(); g.fill(); g.fillStyle = rgbStr(new THREE.Color(C.tieC).multiplyScalar(0.75).getHex()); g.fillRect(Xc(-0.017), Y(0.81), 0.034 * PX, Y(0.785) - Y(0.81)); }
      [-1, 1].forEach(function (s) {
        g.fillStyle = rgbStr(new THREE.Color(C.topC).multiplyScalar(0.82).getHex()); g.beginPath(); g.moveTo(Xc(s * 0.075), Y(0.83)); g.lineTo(Xc(s * 0.16), Y(0.74)); g.lineTo(Xc(s * 0.11), Y(0.62)); g.lineTo(Xc(s * 0.02), Y(0.45)); g.lineTo(Xc(s * 0.03), Y(0.6)); g.closePath(); g.fill();
        g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 1.5 * sc; g.stroke();
        g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(Xc(s * 0.15) - 0.045 * PX, Y(0.14), 0.09 * PX, 3 * sc);
      });
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(Xc(0.1) - 0.035 * PX, Y(0.6), 0.07 * PX, 2 * sc);
      [0.36, 0.26].forEach(function (by) { g.fillStyle = "#16161a"; g.beginPath(); g.arc(Xc(0.006), Y(by), 3.4 * sc, 0, 7); g.fill(); });
      g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 1.5 * sc; g.beginPath(); g.moveTo(Xc(0.004), Y(0.44)); g.lineTo(Xc(0.012), yH); g.stroke();
      g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(W / 2 + 0.5 * W - 1 * sc, 0, 2 * sc, yH); g.fillRect(0, 0, 2 * sc, yH);
    } else if (top === "vest") {
      // рабочая куртка под ярким жилетом: жилет почти весь торс, две светоотражающие полосы вокруг и две через плечи
      var vc = C.topC, refl = "#cfd3d8";
      g.fillStyle = rgbStr(C.topC2); g.fillRect(0, 0, W, Y(0.79));
      [0.12, 0.3].forEach(function (by) { g.fillStyle = refl; g.fillRect(0, Y(by + 0.035), W, Y(by) - Y(by + 0.035)); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, Y(by + 0.035), W, 1.5 * sc); });
      [-1, 1].forEach(function (s) { [Xc(s * 0.09), Xc(s * 0.09) + W / 2].forEach(function (vx) { var xx = ((vx % W) + W) % W; g.fillStyle = refl; g.fillRect(xx - 0.017 * PX, Y(0.79), 0.034 * PX, Y(0.335) - Y(0.79)); }); });
      g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(Xc(0) - 2 * sc, Y(0.79), 4 * sc, yH - Y(0.79));
      [-1, 1].forEach(function (s) { g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 2 * sc; g.strokeRect(Xc(s * 0.14) - 0.04 * PX, Y(0.11), 0.08 * PX, Y(-0.0) - Y(0.11)); });
      void vc;
    }
    if (top === "cop") {
      // рукава и плечи — рубашка; бронежилет: стропы, подсумки, надпись спереди и на спине, жетон
      g.fillStyle = rgbStr(C.topC2); g.fillRect(0, 0, W, Y(0.77)); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, Y(0.77), W, 3 * sc);
      for (var my = 0.44; my > hemY + 0.05; my -= 0.05) { g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(0, Y(my), W, Y(my - 0.022) - Y(my)); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, Y(my - 0.022), W, 1.5 * sc); }
      [-0.12, -0.04, 0.04, 0.12].forEach(function (dx) { var x0 = Xc(dx) - 0.034 * PX, y0 = Y(0.27), w0 = 0.068 * PX, h0 = Y(0.1) - Y(0.27); g.fillStyle = new THREE.Color(C.topC).multiplyScalar(1.35).getStyle(); g.fillRect(x0, y0, w0, h0); g.strokeStyle = "rgba(0,0,0,0.55)"; g.lineWidth = 2 * sc; g.strokeRect(x0, y0, w0, h0); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x0, y0 + h0 * 0.3, w0, 2 * sc); });
      [-1, 1].forEach(function (s) { g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(Xc(s * 0.13) - 0.025 * PX, Y(0.77), 0.05 * PX, Y(0.6) - Y(0.77)); });
      [W / 2, 0, W].forEach(function (cx0, i) { var bw = 0.2 * PX, bh = Y(i ? 0.5 : 0.52) - Y(0.6), y1 = Y(i ? 0.62 : 0.6); g.fillStyle = "#0b0c10"; g.fillRect(cx0 - bw * 0.62, y1, bw * 1.24, bh); g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 1.5 * sc; g.strokeRect(cx0 - bw * 0.62, y1, bw * 1.24, bh); g.fillStyle = "#f4f6f8"; g.font = "bold " + Math.round(bh * 0.62) + "px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ПОЛИЦИЯ", cx0, y1 + bh * 0.54, bw * 1.16); });
      var jx = Xc(0.1), jy = Y(0.68); g.fillStyle = "#e2b93a"; g.beginPath(); for (var js = 0; js < 16; js++) { var jr = (js % 2 ? 0.013 : 0.024) * PX, ja = js / 16 * Math.PI * 2; g.lineTo(jx + Math.cos(ja) * jr, jy + Math.sin(ja) * jr); } g.closePath(); g.fill(); g.fillStyle = "#8a6a1a"; g.beginPath(); g.arc(jx, jy, 0.008 * PX, 0, 7); g.fill();
      // чёрный ремень
      g.fillStyle = "#121316"; g.fillRect(0, Y(hemY), W, Y(hemY - 0.05) - Y(hemY)); g.fillStyle = "#c8ccd2"; g.fillRect(Xc(-0.022), Y(hemY - 0.006), 0.044 * PX, Y(hemY - 0.044) - Y(hemY - 0.006));
    }
    if (C.apron != null) civApronPaint(g, W, H, C, sc, Y, Xc, PX);
    return civFinish(c, null);
  }
  // рабочий комбинезон: нагрудные карманы с клапанами, молния, резинка на поясе, светоотражающая полоса
  function civWorkPaint(g, W, H, C, sc, Y, Xc, PX) {
    civFabric(g, 0, 0, W, H, C.topC, "cotton", sc, civRng(C.seed));
    var dk = rgbStr(new THREE.Color(C.topC).multiplyScalar(0.72).getHex());
    [-1, 1].forEach(function (s) { g.fillStyle = dk; g.fillRect(Xc(s * 0.1) - 0.05 * PX, Y(0.64), 0.1 * PX, Y(0.5) - Y(0.64)); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(Xc(s * 0.1) - 0.052 * PX, Y(0.64), 0.104 * PX, 4 * sc); civStitch(g, Xc(s * 0.1) - 0.05 * PX, Y(0.505), Xc(s * 0.1) + 0.05 * PX, Y(0.505), "rgba(255,255,255,0.25)", sc); });
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(Xc(0) - 2.5 * sc, Y(0.8), 5 * sc, Y(0.0) - Y(0.8)); g.fillStyle = "#9a9ea4"; g.fillRect(Xc(0) - 1 * sc, Y(0.8), 2 * sc, Y(0.0) - Y(0.8));
    g.fillStyle = dk; g.fillRect(0, Y(0.07), W, Y(0.03) - Y(0.07)); g.fillRect(0, 0, W, Y(0.8));
    if (C.refl) { g.fillStyle = "#cfd3d8"; g.fillRect(0, Y(0.33), W, Y(0.3) - Y(0.33)); }
    g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(Xc(-0.12) - 0.035 * PX, Y(0.6), 0.07 * PX, 0.035 * H * 2);
  }
  // фартук продавца: нагрудник, лямка на шее, завязки на поясе
  function civApronPaint(g, W, H, C, sc, Y, Xc, PX) {
    var ac = rgbStr(C.apron), dk = rgbStr(new THREE.Color(C.apron).multiplyScalar(0.75).getHex());
    g.fillStyle = ac; g.beginPath(); g.moveTo(Xc(-0.1), Y(0.66)); g.lineTo(Xc(0.1), Y(0.66)); g.lineTo(Xc(0.12), Y(0.42)); g.lineTo(Xc(0.19), Y(0.12)); g.lineTo(Xc(0.19), Y(-0.165)); g.lineTo(Xc(-0.19), Y(-0.165)); g.lineTo(Xc(-0.19), Y(0.12)); g.lineTo(Xc(-0.12), Y(0.42)); g.closePath(); g.fill();
    g.strokeStyle = dk; g.lineWidth = 2 * sc; g.stroke();
    g.lineWidth = 4 * sc; g.strokeStyle = ac; [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(Xc(s * 0.09), Y(0.66)); g.lineTo(Xc(s * 0.07), Y(0.83)); g.stroke(); });
    g.fillStyle = ac; g.fillRect(0, Y(0.14), W, Y(0.11) - Y(0.14));
    g.strokeStyle = dk; g.lineWidth = 2 * sc; g.strokeRect(Xc(-0.07), Y(0.3), 0.14 * PX, Y(0.18) - Y(0.3));
  }
  function civFinish(c, cn) { var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = MAX_ANI; t.wrapS = THREE.RepeatWrapping; return { map: t, em: null }; }
  function civRib(g, x, y, w, h, color, sc) {
    g.fillStyle = rgbStr(color); g.fillRect(x, y, w, h);
    for (var k = 0; k < w; k += 4 * sc) { g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x + k, y, 1.4 * sc, h); g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(x + k + 2 * sc, y, sc, h); }
  }
  function civPlaid(g, x, y, w, h, c2, sc) {
    var cc = new THREE.Color(c2), st = function (a) { return "rgba(" + (cc.r * 255 | 0) + "," + (cc.g * 255 | 0) + "," + (cc.b * 255 | 0) + "," + a + ")"; };
    var step = 34 * sc;
    for (var k = 0; k < w + h; k += step) { g.fillStyle = st(0.32); g.fillRect(x + k, y, 10 * sc, h); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x + k + 16 * sc, y, 3 * sc, h); g.fillStyle = st(0.28); g.fillRect(x, y + k, w, 10 * sc); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(x, y + k + 16 * sc, w, 3 * sc); }
  }
  // принт на футболке (u растёт к боку +x, он у зрителя справа — рисуем как есть)
  function civPrint(g, C, sc, Y, Xc, PX, rnd, ys) {
    var k = C.print | 0; if (!k) return;
    var c2 = rgbStr(C.topC2), cy = Y(ys != null ? 0.47 : 0.53);
    g.save(); g.translate(Xc(0), cy);
    if (k === 1) { g.strokeStyle = c2; g.lineWidth = 6 * sc; g.beginPath(); g.arc(0, 0, 0.075 * PX, 0, 7); g.stroke(); g.fillStyle = c2; g.font = "bold " + (26 * sc | 0) + "px Arial"; g.textAlign = "center"; g.fillText("RH", 0, 9 * sc); }
    else if (k === 2) { g.fillStyle = c2; g.font = "bold " + (30 * sc | 0) + "px Arial"; g.textAlign = "center"; g.fillText("HARBOR", 0, 10 * sc); g.fillRect(-0.12 * PX, 16 * sc, 0.24 * PX, 4 * sc); }
    else if (k === 3) { g.restore(); g.save(); for (var sy = Y(0.7); sy < Y(0.05); sy += 22 * sc) { g.fillStyle = c2; g.fillRect(0, sy, 4000, 9 * sc); } }
    else if (k === 4) { g.fillStyle = c2; g.font = "bold " + (64 * sc | 0) + "px Arial"; g.textAlign = "center"; g.fillText(String(7 + (C.seed % 90)), 0, 24 * sc); }
    else { g.fillStyle = c2; g.beginPath(); g.arc(-0.09 * PX, -0.1 * PX, 0.022 * PX, 0, 7); g.fill(); }
    g.restore();
  }
  // гоночный комбинезон: вставки по бокам, логотипы на груди, молния
  function civRacePaint(g, W, H, C, sc, Y, Xc, PX) {
    civFabric(g, 0, 0, W, H, C.topC, "nylon", sc, civRng(C.seed));
    g.fillStyle = rgbStr(C.topC2); [0.25, 0.75].forEach(function (u) { g.beginPath(); g.moveTo(u * W - 0.05 * PX, 0); g.lineTo(u * W + 0.05 * PX, 0); g.lineTo(u * W + 0.035 * PX, H); g.lineTo(u * W - 0.035 * PX, H); g.closePath(); g.fill(); });
    g.fillStyle = "#f2f2f0"; [[-0.1, 0.6], [0.1, 0.6], [-0.08, 0.42], [0.11, 0.35]].forEach(function (q) { g.fillRect(Xc(q[0]) - 0.04 * PX, Y(q[1]), 0.08 * PX, 0.025 * H * 2); });
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(Xc(0) - 2 * sc, 0, 4 * sc, Y(0.0));
    g.fillStyle = rgbStr(C.topC2); g.fillRect(0, 0, W, Y(0.8));
  }

  // ---------- штаны: и на торсе (низ), и отдельной текстурой на ногах ----------
  function civPantsPaint(g, x, y, w, h, C, sc, rnd, torso) {
    var p = C.pants, col0 = p === "skirt" ? C.skirtC : C.pantsC;
    if (CIV_TOP[C.top].suit) { civFabric(g, x, y, w, h, C.topC, "nylon", sc, rnd); return; }
    civFabric(g, x, y, w, h, col0, p === "jeans" ? "denim" : p === "track" ? "fleece" : p === "skirt" ? "wool" : "cotton", sc, rnd);
  }
  function civLegTex(C) {
    var W = C.near ? 256 : 64, H = W * 2, sc = W / 256, c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d"), rnd = civRng(C.seed * 13 + 5);
    var V = function (v) { return (1 - v) * H; };   // v: 0 — щиколотка, 1 — бедро
    var p = C.pants, suit = CIV_TOP[C.top].suit;
    if (C.pants === "skirt") {
      // колготки или голые ноги: ровный цвет
      var lc = C.legs != null ? C.legs : 0x1a1a1e; g.fillStyle = rgbStr(lc); g.fillRect(0, 0, W, H); noiseOver(g, W, H, 0.05);
      if (C.legs != null && C.legs !== 0x1a1a1e) civBlob(g, W / 2, V(0.45), W * 0.2, H * 0.06, 0.08, true);
    } else {
      civPantsPaint(g, 0, 0, W, H, C, sc, rnd, false);
      var seamC = p === "jeans" ? "rgba(214,150,70,0.7)" : "rgba(0,0,0,0.25)";
      // боковой и внутренний швы
      [0.25, 0.75].forEach(function (u) { g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(u * W - 1.5 * sc, 0, 3 * sc, H); civStitch(g, u * W + 3 * sc, 0, u * W + 3 * sc, H, seamC, sc); });
      if (p === "jeans") {
        // потёртости спереди на бёдрах и коленях, «усы» у паха, гармошка внизу
        civBlob(g, W / 2, V(0.75), W * 0.18, H * 0.16, 0.16, true); civBlob(g, W / 2, V(0.44), W * 0.12, H * 0.05, 0.1, true);
        for (var wk = 0; wk < 5; wk++) { g.save(); g.translate(W * (0.42 + rnd() * 0.16), V(0.9 - wk * 0.025)); g.rotate((rnd() - 0.5) * 0.5); g.fillStyle = "rgba(255,255,255,0.09)"; g.fillRect(-W * 0.08, -sc, W * 0.16, 2 * sc); g.restore(); }
      }
      if (p === "chinos") { g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(W / 2 - sc, 0, 2 * sc, H); }
      if (suit && CIV_TOP[C.top].work) {
        var kd = rgbStr(new THREE.Color(C.topC).multiplyScalar(0.7).getHex()); g.fillStyle = kd; g.fillRect(0.38 * W, V(0.5), 0.24 * W, V(0.38) - V(0.5));
        g.fillStyle = kd; g.fillRect(0.2 * W, V(0.78), 0.1 * W, V(0.62) - V(0.78));
        if (C.refl) { g.fillStyle = "#cfd3d8"; g.fillRect(0, V(0.26), W, V(0.22) - V(0.26)); }
      } else if (p === "track" || suit) {
        // лампасы по внешнему боку (у правой ноги развёрнуты uv, поэтому одна сторона на холсте)
        var sc2 = suit ? C.topC2 : (C.pantsC2 != null ? C.pantsC2 : 0xf2f2f0); g.fillStyle = rgbStr(sc2);
        if (suit) g.fillRect(0.25 * W - 0.06 * W, 0, 0.12 * W, H); else [-0.045, 0, 0.045].forEach(function (d) { g.fillRect((0.25 + d) * W - 1.5 * sc, 0, 4 * sc, H); });
      }
      // складки у колена и внизу
      for (var kk = 0; kk < 6; kk++) { var ky = V(0.42 + (rnd() - 0.5) * 0.08); civBlob(g, rnd() * W, ky, W * 0.2, H * 0.012, 0.18); }
      for (kk = 0; kk < 7; kk++) { var ay = V(0.02 + rnd() * 0.1); civBlob(g, rnd() * W, ay, W * 0.25, H * 0.01, 0.2); }
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, V(0.01), W, 3 * sc);
    }
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = MAX_ANI; t.wrapS = THREE.RepeatWrapping; return t;
  }

  // ---------- геометрия ----------
  // торс: свой профиль мужчины/женщины, одежда добавляет толщину выше низа куртки/футболки
  function civTorso(tb, K, B, P, info) {
    var C = K.civ, T0 = CIV_TOP[C.top], f = C.sex === "f", near = C.near, prof = CIV_PROF[f ? "f" : "m"];
    var pr = prof.map(function (q) { var y = q[1], r = q[0]; if (r <= 0.001) return [0, y]; var add = y > T0.hem + 0.01 ? T0.loose : 0.004; if (T0.coat && y < 0.1) add += 0.01; return [r * B.tk + add, y]; });
    var tp = lathe(pr, near ? 44 : 22, B.tz), a = tp.attributes.position, E = Math.exp, cup = B.cup || 0, loose = T0.loose;
    for (var i = 0; i < a.count; i++) {
      var x = a.getX(i), y = a.getY(i), z = a.getZ(i), ax = Math.abs(x) / B.tk;
      if (z > 0) {
        if (f) z += (0.04 - loose * 0.6) * cup * B.tk * E(-Math.pow((ax - 0.088) / 0.068, 2) - Math.pow((y - 0.52) / 0.075, 2)) + 0.02 * cup * E(-Math.pow(ax / 0.14, 2) - Math.pow((y - 0.5) / 0.07, 2)) * B.tk;
        else z += 0.012 * B.tk * E(-Math.pow((ax - 0.1) / 0.09, 2) - Math.pow((y - 0.56) / 0.09, 2));
        if (B.belly && y > -0.08 && y < 0.5) z *= 1 + 0.34 * B.belly * Math.sin((y + 0.08) / 0.58 * Math.PI);
      } else {
        z *= 0.92;
        if (y > -0.15 && y < 0.12) z -= (f ? 0.034 : 0.02) * E(-Math.pow((ax - 0.085) / 0.085, 2) - Math.pow((y + 0.04) / 0.065, 2));   // ягодицы
        z -= 0.008 * E(-Math.pow((ax - 0.11) / 0.07, 2) - Math.pow((y - 0.6) / 0.08, 2));   // лопатки
      }
      // низ куртки/свитера чуть отходит от тела, у резинки собирается
      if (loose > 0.012 && Math.abs(y - T0.hem) < 0.05) { var k = 1 + 0.03 * sstep(T0.hem + 0.05, T0.hem + 0.015, y) * (T0.cuff ? -0.6 : 1); x *= k; z *= k; }
      a.setX(i, x); a.setZ(i, z);
    }
    tp.computeVertexNormals();
    tb.add("torso", "suit", tp); info.suit = true;
    // голова поменьше и ниже: обычные пропорции человека (у героев голова крупнее)
    info.headK = (info.headK || 1) * (P.sc ? 0.94 : 0.8); info.headY = 1.14 - 0.4 * (1 - info.headK) - 0.055;
    var topC = C.topC, dk = new THREE.Color(topC).multiplyScalar(0.8).getHex();
    // воротники
    var nr = (C.sex === "f" ? 0.058 : 0.07) * (B.tk > 1.05 ? 1.1 : 1);
    tb.add("torso", "skinB", new THREE.CylinderGeometry(nr * 0.92, nr * 1.08, 0.2, near ? 24 : 10, 1, true), M4(0, 0.885, -0.005, -0.08, 0, 0, 1, 1, 0.95), new THREE.Color(K.face.skin).multiplyScalar(0.93).getHex());
    if (C.top === "suit") tb.add("torso", "clothDS", new THREE.CylinderGeometry(nr + 0.006, nr + 0.028, 0.06, near ? 28 : 12, 1, true, Math.PI * 0.62, Math.PI * 1.76), M4(0, 0.85, -0.01, -0.06, 0, 0, 1, 1, B.tz / 0.7), C.shirtC);
    if (C.top === "vest") tb.add("torso", "cloth", new THREE.TorusGeometry(nr + 0.03, 0.018, 8, near ? 28 : 12), M4(0, 0.815, -0.012, Math.PI / 2 - 0.12, 0, 0, 1, B.tz / 0.62, 1), C.topC2);
    if (C.top === "cop") {
      tb.add("torso", "clothDS", new THREE.CylinderGeometry(nr + 0.018, nr + 0.07, 0.06, near ? 28 : 12, 1, true, Math.PI * 0.6, Math.PI * 1.8), M4(0, 0.84, -0.015, -0.08, 0, 0, 1, 1, B.tz / 0.7), C.topC2);
      // рация на плече и подсумки на ремне, кобура справа
      tb.add("torso", "hard", new THREE.BoxGeometry(0.035, 0.075, 0.03), M4(0.13, 0.66, 0.155 * B.tz / 0.66, 0, 0, 0.1), 0x16171a);
      [[-0.215, 0.02, 0.05], [0.215, 0.02, 0.04], [0.16, 0.0, -0.1]].forEach(function (b) { tb.add("torso", "hard", new THREE.BoxGeometry(0.05, 0.08, 0.075), M4(b[0] * B.tk, b[1], b[2]), 0x141518); });
      tb.add("legL", "hard", new THREE.BoxGeometry(0.045, 0.17, 0.09), M4(-0.115 * B.lk, -0.1, 0.0, 0, 0, 0.05), 0x141518);
    }
    if (C.top === "shirt" || C.top === "coat" || C.top === "leather") {
      // отложной воротник: лежит на плечах, спереди расходится
      var cr = new THREE.CylinderGeometry(nr + 0.018, nr + 0.075, C.top === "coat" ? 0.085 : 0.06, near ? 28 : 12, 1, true, Math.PI * 0.6, Math.PI * 1.8);
      tb.add("torso", "clothDS", cr, M4(0, 0.84, -0.015, -0.08, 0, 0, 1, 1, B.tz / 0.7), C.top === "shirt" ? topC : dk);
    } else if (C.top === "bomber" || C.top === "sweater" || C.top === "tee" || C.top === "race") {
      tb.add("torso", "cloth", new THREE.TorusGeometry(0.1, C.top === "tee" ? 0.008 : 0.016, 6, near ? 28 : 12), M4(0, 0.815, -0.012, Math.PI / 2 - 0.12, 0, 0, 1, B.tz / 0.62, 1), C.top === "race" ? C.topC2 : dk);
    }
    if (C.hoodBack) {
      var hbM = new THREE.Matrix4().compose(new THREE.Vector3(0, 0.76, -0.135 * B.tz / 0.66 - 0.05), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0, 0)), new THREE.Vector3(1.05 * B.tk, 0.6, 0.62));
      var hbG = new THREE.SphereGeometry(0.17, near ? 26 : 12, near ? 12 : 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
      tb.add("torso", "clothDS", hbG, hbM, new THREE.Color(topC).multiplyScalar(0.92).getHex());
      tb.add("torso", "cloth", new THREE.TorusGeometry(nr + 0.034, 0.022, 8, near ? 28 : 12), M4(0, 0.82, -0.02, Math.PI / 2 - 0.25, 0, 0, 1.12, 1, 0.9), new THREE.Color(topC).multiplyScalar(0.88).getHex());
    }
    // пальто: полы до колен, свободно качаются вслед за ногами
    if (T0.coat) civSkirt(tb, B, -0.12, -0.72, 0.245 * B.tk + 0.03, 0.31 * B.tk + 0.05, topC, near, 0.5);
    if (C.pants === "skirt" && !T0.coat) civSkirt(tb, B, -0.08, -0.5, 0.235 * B.tk + 0.012, 0.29 * B.tk + 0.03, C.skirtC, near, 0);
    if (C.apron != null) civSkirt(tb, B, -0.1, -0.62, 0.25 * B.tk + 0.02, 0.27 * B.tk + 0.035, C.apron, near, 0, 1.05);
    // шея: аксессуары
    if (C.neck === "chain") tb.add("torso", "hard", new THREE.TorusGeometry(0.1, 0.0045, 6, 40), M4(0, 0.79, 0.02, Math.PI / 2 - 0.5, 0, 0, 1, 1.1, 1), C.neckC);
    if (C.neck === "scarf") {
      tb.add("torso", "clothDS", new THREE.TorusGeometry(0.105, 0.036, 8, near ? 26 : 12), M4(0, 0.84, -0.01, Math.PI / 2 - 0.15, 0, 0, 1, 1.05, 1), C.neckC);
      tb.add("torso", "clothDS", new THREE.BoxGeometry(0.075, 0.32, 0.022), M4(0.05, 0.66, 0.2 * B.tz / 0.66 + 0.05, -0.12, 0, 0.08), C.neckC);
    }
    // сумки
    if (C.bag === "backpack") {
      var bz = -(0.22 * B.tz / 0.66 + 0.02) - 0.075;
      var bp = new THREE.BoxGeometry(0.34, 0.44, 0.16, 2, 2, 2); civRound(bp, 0.045);
      tb.add("torso", "cloth", bp, M4(0, 0.46, bz, 0.06, 0, 0), C.bagC);
      tb.add("torso", "cloth", new THREE.BoxGeometry(0.26, 0.16, 0.05), M4(0, 0.36, bz - 0.09, 0.06, 0, 0), new THREE.Color(C.bagC).multiplyScalar(0.8).getHex());
      [-1, 1].forEach(function (s) { tb.add("torso", "cloth", new THREE.TorusGeometry(0.16, 0.014, 4, 18, Math.PI * 1.15), M4(s * 0.12, 0.62, -0.02, 0, Math.PI / 2, -0.6, 1, 1.25, 1.35), 0x1a1a1e); });
    } else if (C.bag === "shoulder") {
      tb.add("torso", "cloth", new THREE.TorusGeometry(0.33, 0.01, 4, 40), M4(0, 0.42, 0, 0, 0, 0.62, B.tk * 0.82, 1, B.tz * 1.18), 0x2a2018);
      var sb = new THREE.BoxGeometry(0.09, 0.2, 0.26, 1, 2, 2); civRound(sb, 0.03);
      tb.add("torso", "cloth", sb, M4(-(0.26 * B.tk + 0.05), 0.08, 0.02, 0, 0, 0.05), C.bagC);
    }
  }
  // скруглить коробку: углы к сфере
  function civRound(g, r) {
    g.computeBoundingBox(); var b = g.boundingBox, a = g.attributes.position, hx = (b.max.x - b.min.x) / 2, hy = (b.max.y - b.min.y) / 2, hz = (b.max.z - b.min.z) / 2;
    for (var i = 0; i < a.count; i++) {
      var x = a.getX(i), y = a.getY(i), z = a.getZ(i), cx = Math.max(-hx + r, Math.min(hx - r, x)), cy = Math.max(-hy + r, Math.min(hy - r, y)), cz = Math.max(-hz + r, Math.min(hz - r, z));
      var dx = x - cx, dy = y - cy, dz = z - cz, l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l > 1e-6) { a.setXYZ(i, cx + dx / l * r, cy + dy / l * r, cz + dz / l * r); }
    }
    g.computeVertexNormals();
  }
  // юбка или полы пальто: конус от бёдер вниз; верх держится за таз, низ — за ноги (каждая сторона за свою)
  function civSkirt(tb, B, y0, y1, r0, r1, color, near, frontGap, front) {
    var N = near ? 40 : 18, M = near ? 8 : 4, pos = [], cols = [], cc = col(color), idx = [];
    var gap = front ? Math.PI - front : frontGap ? 0.22 : 0;
    for (var j = 0; j <= M; j++) {
      var t = j / M, y = y0 + (y1 - y0) * t, r = r0 + (r1 - r0) * Math.pow(t, 0.9);
      for (var i = 0; i <= N; i++) {
        var u = i / N, an = Math.PI + gap + u * (Math.PI * 2 - gap * 2), fold = near ? 1 + 0.035 * t * Math.sin(an * 9) : 1;
        pos.push(Math.sin(an) * r * fold, y, Math.cos(an) * r * fold * (B.tz / 0.64) * 0.98);
        var sh = 0.82 + 0.18 * (0.5 + 0.5 * Math.sin(an * 9)); cols.push(cc.r * sh, cc.g * sh, cc.b * sh);
      }
    }
    for (j = 0; j < M; j++) for (var i2 = 0; i2 < N; i2++) { var a0 = j * (N + 1) + i2, b0 = a0 + N + 1; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); g.computeVertexNormals();
    tb.extra.push({ mat: "clothDS", b0: "hips", geo: g, w3: function (x, y) {
      var d = Math.pow(sstep(y0, y1 + 0.05, y), 1.2) * 0.8, wl = d * sstep(0.03, -0.06, x), wr = d * sstep(-0.03, 0.06, x);
      return [["hips", 1 - wl - wr], ["legL", wl], ["legR", wr]];
    } });
  }
  function civBlend3(e, skin, RM) {
    var geo = mergeParts([{ g: e.geo }]), pa = geo.attributes.position, n = pa.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (var i = 0; i < n; i++) { var w = e.w3(pa.getX(i), pa.getY(i), pa.getZ(i)); for (var k = 0; k < 4 && k < w.length; k++) { si[i * 4 + k] = BONES.indexOf(w[k][0]); sw[i * 4 + k] = w[k][1]; } }
    geo.applyMatrix4(RM[e.b0]);
    geo.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    (skin[e.mat] || (skin[e.mat] = [])).push(geo);
  }
  // рука/нога одной поверхностью: мягкие мышцы обычного человека; loose — ткань поверх; colFn(y) — цвет по высоте
  var CIV_UP = [[0.0, 0.07], [0.034, 0.065], [0.058, 0.046], [0.074, 0.014], [0.085, -0.04], [0.09, -0.12], [0.085, -0.22], [0.075, -0.32], [0.066, -0.4], [0.0, -0.41]];
  function civChain(kind, k, segs, loose, c0, c1, cut) {
    var arm = kind === "arm", A = scaleProf(arm ? CIV_UP : LIMB.thigh, k), Bp = scaleProf(arm ? LIMB.fore : LIMB.shin, k), off = arm ? -0.4 : -0.585;
    var prof = A.slice(0, A.length - 1).concat(Bp.slice(1).map(function (q) { return [q[0], q[1] + off]; }));
    if (loose) prof = prof.map(function (q) { return [q[0] > 0.001 ? q[0] + loose : 0, q[1]]; });
    var g = lathe(prof, segs), a = g.attributes.position, E = Math.exp, cA = col(c0), cB = col(c1 == null ? c0 : c1), cols = new Float32Array(a.count * 3);
    var yA0 = A[A.length - 1][1], yA1 = A[0][1], yB0 = Bp[Bp.length - 1][1] + off, yB1 = off, cy = cut == null ? off : cut;
    for (var i = 0; i < a.count; i++) {
      var x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = Math.hypot(x, z), th = Math.atan2(x, z), fr = Math.cos(th), sd = Math.sin(th), dr = 0, sx = 1, sz = 1;
      var upper = y > off, v = upper ? (y - yA0) / (yA1 - yA0) : (y - yB0) / (yB1 - yB0), mk = loose ? 0.25 : 0.55;
      if (arm && upper) { dr += mk * 0.012 * k * E(-Math.pow((v - 0.5) / 0.22, 2)) * Math.max(0, fr); sx = 0.95; }
      if (arm && !upper) { dr += mk * 0.007 * k * E(-Math.pow((v - 0.68) / 0.3, 2)) * Math.abs(sd); sx = 0.88 + 0.07 * v; sz = 1.04; }
      if (!arm && upper) { dr += mk * 0.012 * k * E(-Math.pow((v - 0.55) / 0.3, 2)) * Math.max(0, fr); }
      if (!arm && !upper) { dr += mk * 0.018 * k * E(-Math.pow((v - 0.68) / 0.22, 2)) * Math.max(0, -fr); sx = 0.94; }
      var jw = sstep(0.09, 0.0, Math.abs(y - off)); sx += (1 - sx) * jw; sz += (1 - sz) * jw;
      // складки ткани у сгиба и внизу штанин
      if (loose) { dr += 0.004 * Math.sin((y - off) * 70 + th * 2) * E(-Math.pow((y - off) / 0.07, 2)); if (!arm) dr += 0.005 * Math.sin(y * 90 + th * 3) * sstep(yB0 + 0.14, yB0 + 0.02, y); }
      if (r > 1e-5) { var nr = (r + dr) / r; a.setX(i, x * nr * sx); a.setZ(i, z * nr * sz); }
      var t = sstep(cy + 0.012, cy - 0.012, y); cols[i * 3] = cA.r + (cB.r - cA.r) * t; cols[i * 3 + 1] = cA.g + (cB.g - cA.g) * t; cols[i * 3 + 2] = cA.b + (cB.b - cA.b) * t;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    return { geo: g, w: function (yy) { return sstep(off + 0.08, off - 0.08, yy); }, off: off };
  }
  function civArm(tb, K, B, P, side) {
    var C = K.civ, T0 = CIV_TOP[C.top], ak = B.ak, s = side === "L" ? -1 : 1, AG = "arm" + side, FG = "fore" + side, near = C.near, skin = K.face.skin;
    var segs = near ? 28 : 12, topC = T0.vest ? C.topC2 : C.topC;
    if (T0.sleeve === "short") {
      // голая рука и рукав футболки поверх плеча
      var ch = civChain("arm", ak, segs, 0, skin, skin); tb.blend("skinB", AG, FG, ch.geo, ch.w);
      var r0 = 0.09 * ak + 0.009, sl = lathe([[0.0, 0.078], [0.034 * ak + 0.008, 0.073], [0.058 * ak + 0.009, 0.054], [0.074 * ak + 0.009, 0.02], [0.085 * ak + 0.009, -0.04], [r0, -0.11], [r0 + 0.007, -0.165]], segs);
      tb.add(AG, "clothDS", sl, null, topC);
      tb.add(AG, "cloth", new THREE.TorusGeometry(r0 + 0.006, 0.0045, 5, segs), M4(0, -0.163, 0, Math.PI / 2, 0, 0), new THREE.Color(topC).multiplyScalar(0.8).getHex());
    } else {
      var cl = C.top === "leather" ? 0.012 : T0.loose * 0.7 + 0.006;
      var ch2 = civChain("arm", ak, segs, cl, topC, topC); tb.blend("cloth", AG, FG, ch2.geo, ch2.w);
      if (T0.cuff) tb.add(FG, "cloth", lathe([[0.0, -0.27 * ak], [0.058 * ak + cl + 0.004, -0.27 * ak], [0.056 * ak + cl + 0.002, -0.33 * ak], [0.0, -0.33 * ak]], segs), null, new THREE.Color(topC).multiplyScalar(C.top === "race" ? 1 : 0.8).getHex());
      if (T0.jacket) tb.add(FG, "cloth", lathe([[0.0, -0.3 * ak], [0.054 * ak + 0.006, -0.3 * ak], [0.052 * ak + 0.005, -0.345 * ak], [0.0, -0.345 * ak]], segs), null, C.shirtC);
    }
    // кисть: у прохожих расслаблена; игроку — ещё и кулак (переключается в драке)
    var hand = near ? handGeoReal(s, false) : fistGeo(true), hm = M4(0, -0.375 * ak, 0.005, 0, 0, 0, ak * 1.05, ak * 1.05, ak * 1.05);
    tb.add(FG, "handO", hand, hm, skin);
    if (C.fists) tb.add(FG, "handF", near ? handGeoReal(s, true) : fistGeo(false), hm, skin);
  }
  function civLeg(tb, K, B, P, side) {
    var C = K.civ, T0 = CIV_TOP[C.top], lk = B.lk, LG = "leg" + side, SG = "shin" + side, near = C.near, s = side === "L" ? -1 : 1;
    var skirt = C.pants === "skirt" && !T0.suit, loose = skirt ? 0 : C.pants === "track" ? 0.016 : C.pants === "chinos" ? 0.011 : 0.008;
    var ch = civChain("leg", lk, near ? 26 : 12, loose, 0xffffff, 0xffffff), g = ch.geo;
    if (s > 0) { var uv = g.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }   // правая нога — зеркально: лампасы снаружи
    var bare = skirt && C.legs != null && C.legs !== 0x1a1a1e && C.legs !== 0x2a2a30;
    if (bare) { var cc = g.attributes.color, sk = col(K.face.skin); for (var j = 0; j < cc.count; j++) cc.setXYZ(j, sk.r, sk.g, sk.b); }
    tb.blend(bare ? "skinB" : "denim", LG, SG, g, ch.w);
    tb.add(LG, bare ? "skinB" : "denim", sph(0.11 * lk + loose, near ? 16 : 8, near ? 12 : 6), M4(0, 0.012, 0, 0, 0, 0, 1, 0.8, 1), 0xffffff);
    // штанина чуть шире внизу и ложится на обувь
    if (!skirt) tb.add(SG, "denim", lathe([[0.0, -0.4], [0.064 * lk + loose, -0.4], [0.07 * lk + loose + 0.004, -0.47], [0.0, -0.47]], near ? 22 : 10), null, 0xffffff);
    tb.add(SG, "shoe", civShoe(C, near), M4(0, -0.5, 0, 0, 0, 0, lk, 1, lk));
  }
  // обувь: кроссовки, ботинки, туфли — подошва, верх, полоска
  var CIV_SHOE = {};
  function civShoe(C, near) {
    var kind = C.shoes, key = kind + (near ? 1 : 0) + ":" + C.shoeC + ":" + C.shoeC2 + ":" + C.sole;
    if (CIV_SHOE[key]) return CIV_SHOE[key].clone();
    var s = new THREE.Shape();
    if (kind === "boots") { s.moveTo(-0.07, 0.04); s.lineTo(-0.082, -0.1); s.quadraticCurveTo(-0.086, -0.142, -0.05, -0.142); s.lineTo(0.17, -0.142); s.quadraticCurveTo(0.228, -0.14, 0.215, -0.09); s.quadraticCurveTo(0.2, -0.055, 0.12, -0.045); s.lineTo(0.06, 0.0); s.lineTo(0.055, 0.04); }
    else if (kind === "dress") { s.moveTo(-0.068, -0.02); s.lineTo(-0.078, -0.11); s.quadraticCurveTo(-0.08, -0.14, -0.05, -0.14); s.lineTo(0.18, -0.14); s.quadraticCurveTo(0.236, -0.138, 0.222, -0.11); s.quadraticCurveTo(0.2, -0.085, 0.13, -0.07); s.lineTo(0.06, -0.035); s.lineTo(0.045, -0.015); }
    else { s.moveTo(-0.07, -0.005); s.lineTo(-0.084, -0.1); s.quadraticCurveTo(-0.088, -0.145, -0.05, -0.145); s.lineTo(0.17, -0.145); s.quadraticCurveTo(0.232, -0.142, 0.222, -0.1); s.quadraticCurveTo(0.212, -0.066, 0.14, -0.056); s.lineTo(0.07, -0.022); s.lineTo(0.05, 0.004); }
    s.closePath();
    var d = kind === "dress" ? 0.1 : 0.112, g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: near ? 3 : 1, curveSegments: near ? 8 : 3 });
    var m = new THREE.Matrix4().set(0, 0, -1, d / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1); g.applyMatrix4(m);
    if (g.index) g = g.toNonIndexed(); var a = g.attributes.position, cl = new Float32Array(a.count * 3), up = col(C.shoeC), sole = col(C.sole), st = col(C.shoeC2);
    var soleTop = kind === "boots" ? -0.112 : kind === "dress" ? -0.122 : -0.112;
    for (var i = 0; i < a.count; i++) {
      var y = a.getY(i), z = a.getZ(i), x = a.getX(i), cc = up;
      if (y < soleTop) cc = sole;
      else if (kind === "sneak" && y > -0.095 && y < -0.05 && z > -0.02 && z < 0.12 && Math.abs(x) > 0.045) cc = st;   // полоска на боку
      else if (kind === "sneak" && z > 0.15 && y < -0.08) cc = new THREE.Color().copy(up).multiplyScalar(0.92);         // носок
      cl[i * 3] = cc.r; cl[i * 3 + 1] = cc.g; cl[i * 3 + 2] = cc.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cl, 3)); g.computeVertexNormals();
    // шнурки: несколько перекладин на подъёме
    if (kind !== "dress" && near) {
      var parts = [{ g: g }], lc = col(kind === "boots" ? 0x3a2a1a : 0xf0f0ee);
      for (var k = 0; k < 4; k++) { var lz = 0.0 + k * 0.026, ly = (kind === "boots" ? 0.0 : -0.012) - k * 0.011; parts.push({ g: new THREE.BoxGeometry(0.07, 0.006, 0.008), m: M4(0, ly, lz + 0.018, 0.5, 0, 0), c: lc }); }
      g = mergeParts(parts);
    }
    CIV_SHOE[key] = g; return g.clone();
  }
  // очки и наушники на голове
  function civHeadAcc(tb, K, P, F) {
    var C = K.civ, near = C.near, q = new THREE.Vector3(), n = new THREE.Vector3();
    if (C.glasses && C.glasses !== "none") {
      var gl = C.glasses, fc = gl === "aviator" ? 0xc8a860 : gl === "round" ? 0x2a2018 : 0x141416, tint = gl === "shades" || gl === "aviator" ? 0x101418 : 0xd8e8f0;
      var pts = [-1, 1].map(function (s) { headPt(s * 0.4, 0.05, P, q); headNormal(s * 0.4, 0.05, P, n); return q.clone().addScaledVector(n, 0.03); });
      pts.forEach(function (p, i) {
        var s = i ? 1 : -1, rx = gl === "round" ? 0.034 : 0.04, ry = gl === "round" ? 0.034 : gl === "aviator" ? 0.034 : 0.028;
        tb.add("head", "hard", new THREE.TorusGeometry(1, 0.08, 6, near ? 28 : 12), M4(p.x, p.y, p.z, 0, s * 0.12, 0, rx, ry, rx), fc);
        var lens = new THREE.CircleGeometry(1, near ? 24 : 10); tb.add("head", "lens", lens, M4(p.x, p.y, p.z - 0.001, 0, s * 0.12, 0, rx * 0.96, ry * 0.96, 1), tint);
        // дужка к уху
        headPt(s * 1.38, 0.08, P, q); headNormal(s * 1.38, 0.08, P, n); var ear = q.clone().addScaledVector(n, 0.012), from = new THREE.Vector3(p.x + s * rx, p.y + 0.004, p.z - 0.004);
        var dv = ear.clone().sub(from), L = dv.length(); tb.add("head", "hard", new THREE.BoxGeometry(0.006, 0.006, L), new THREE.Matrix4().lookAt(from, ear, new THREE.Vector3(0, 1, 0)).setPosition(from.clone().add(ear).multiplyScalar(0.5)), fc);
      });
      var br = pts[0].clone().add(pts[1]).multiplyScalar(0.5); tb.add("head", "hard", new THREE.BoxGeometry(Math.abs(pts[1].x - pts[0].x) - 0.07, 0.006, 0.006), M4(br.x, br.y + 0.012, br.z + 0.004), fc);
    }
    if (C.helmet != null) {
      // строительная каска: купол над головой, гребень, козырёк спереди
      tb.add("head", "shoe", shell(P, function (lon, la) { return sstep(0.0, 0.08, la); }, function (lon, la) { return 0.05 + 0.012 * Math.max(0, Math.sin(la)); }, near ? 56 : 24, near ? 42 : 18), null, C.helmet);
      var vz = headPt(0, 0.1, P, q).clone(); headNormal(0, 0.1, P, n);
      tb.add("head", "shoe", new THREE.CylinderGeometry(0.16, 0.17, 0.012, near ? 28 : 12, 1, false, -Math.PI * 0.42, Math.PI * 0.84), M4(vz.x, vz.y + 0.01, vz.z - 0.05, 0.12, 0, 0, 1, 1, 1.15), C.helmet);
      var tp = headPt(0, 1.2, P, q).clone(); tb.add("head", "shoe", new THREE.BoxGeometry(0.02, 0.02, 0.26), M4(tp.x, tp.y + 0.055, tp.z - 0.02, 0.35, 0, 0), new THREE.Color(C.helmet).multiplyScalar(0.85).getHex());
    }
    if (C.copcap != null) {
      // фуражка: тулья шире околыша, козырёк, кокарда
      var cc0 = headPt(0, 1.2, P, q).clone(), cb = headPt(0, 0.42, P, q).clone(), wd = Math.abs(headPt(1.5, 0.4, P, q).x) + 0.045, cy = cb.y + 0.03, cz = (cb.z + headPt(Math.PI, 0.42, P, q).z) / 2, dpt = (cb.z - cz) + 0.045, sg2 = near ? 40 : 16; void cc0;
      tb.add("head", "cloth", new THREE.CylinderGeometry(1, 0.98, 0.07, sg2, 1, true), M4(0, cy, cz, -0.06, 0, 0, wd, 1, dpt), 0x101216);
      tb.add("head", "cloth", lathe([[0.0, 0.135], [0.7, 0.132], [1.16, 0.105], [1.24, 0.08], [1.18, 0.062], [1.0, 0.03]], sg2), M4(0, cy, cz, -0.1, 0, 0, wd, 1, dpt), C.copcap);
      tb.add("head", "shoe", new THREE.CylinderGeometry(1.02, 1.3, 0.035, sg2, 1, false, -Math.PI * 0.33, Math.PI * 0.66), M4(0, cy - 0.045, cz + 0.015, 0.2, 0, 0, wd, 1, dpt), 0x0c0d10);
      tb.add("head", "hard", new THREE.CylinderGeometry(0.026, 0.026, 0.012, near ? 10 : 6), M4(0, cy + 0.055, cz + dpt * 1.14, Math.PI / 2 - 0.35, 0, 0), 0xe2b93a);
    }
    if (C.phones) {
      // дуга через макушку и чашки на ушах
      var arc = [];
      for (var k = 0; k <= 12; k++) { var t = k / 12, lon = t < 0.5 ? -Math.PI / 2 : Math.PI / 2, la = (t < 0.5 ? t * 2 : (1 - t) * 2) * 1.45 - 0.05; headPt(lon * 0.98, la, P, q); headNormal(lon * 0.98, la, P, n); arc.push(q.clone().addScaledVector(n, 0.028)); }
      var crv = new THREE.CatmullRomCurve3(arc);
      tb.add("head", "hard", new THREE.TubeGeometry(crv, near ? 30 : 12, 0.011, 6, false), null, C.phonesC);
      [-1, 1].forEach(function (s) { headPt(s * 1.5, -0.04, P, q); headNormal(s * 1.5, -0.04, P, n); var cp = q.clone().addScaledVector(n, 0.03); tb.add("head", "hard", new THREE.CylinderGeometry(0.05, 0.05, 0.034, near ? 22 : 10), M4(cp.x, cp.y, cp.z, 0, 0, Math.PI / 2), C.phonesC); tb.add("head", "cloth", new THREE.CylinderGeometry(0.044, 0.044, 0.012, near ? 22 : 10), M4(cp.x - s * 0.018, cp.y, cp.z, 0, 0, Math.PI / 2), 0x202022); });
    }
  }
  function civMats(M, K, P) {
    var C = K.civ, near = C.near && GFX.hi, T0 = CIV_TOP[C.top];
    var skinO = { vertexColors: true, roughness: 0.52, metalness: 0, skinning: true };
    var sk = near ? new THREE.MeshPhysicalMaterial(Object.assign(skinO, { normalMap: poreNormals(), normalScale: new THREE.Vector2(0.05, 0.05), sheen: new THREE.Color(0.1, 0.075, 0.07), clearcoat: 0.08, clearcoatRoughness: 0.4 }))
      : new THREE.MeshStandardMaterial(skinO);
    if (near) { sk.userData.sss = true; sk.onBeforeCompile = sssHook; sk.customProgramCacheKey = sssKey; }
    M.skinB = sk; M.handO = sk; M.handF = sk;
    var lt = civLegTex(C), denimO = { map: lt, vertexColors: true, roughness: C.pants === "jeans" ? 0.86 : 0.8, metalness: 0, skinning: true };
    M.denim = near ? new THREE.MeshPhysicalMaterial(Object.assign(denimO, { normalMap: weaveNormals(256, 256, 3), normalScale: new THREE.Vector2(0.35, 0.35), sheen: new THREE.Color(0.12, 0.12, 0.14) })) : new THREE.MeshStandardMaterial(denimO);
    M.shoe = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: C.shoes === "dress" ? 0.3 : C.shoes === "boots" ? 0.6 : 0.55, metalness: 0, skinning: true });
    var tint = C.glasses === "shades" || C.glasses === "aviator";
    M.lens = new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, opacity: tint ? 0.88 : 0.18, roughness: 0.05, metalness: 0.2, depthWrite: false, envMapIntensity: 1.6 });
    // верх: кожа блестит, нейлон гладкий, шерсть и флис матовые
    var fab = T0.fab, rough = fab === "leather" ? 0.52 : fab === "nylon" ? 0.45 : fab === "wool" ? 0.92 : fab === "fleece" ? 0.88 : 0.8;
    if (near) {
      M.suit.roughness = rough; M.suit.metalness = 0; if (M.suit.sheen) M.suit.sheen.setRGB(fab === "leather" ? 0.03 : 0.16, fab === "leather" ? 0.03 : 0.16, fab === "leather" ? 0.035 : 0.18);
      if (fab === "leather" && M.suit.isMeshPhysicalMaterial) { M.suit.clearcoat = 0.12; M.suit.clearcoatRoughness = 0.5; M.suit.normalMap = poreNormals(); M.suit.normalScale.set(0.25, 0.25); }
      if (M.cloth.isMeshPhysicalMaterial) { M.cloth.roughness = rough; if (fab === "leather") { M.cloth.clearcoat = 0.1; M.cloth.clearcoatRoughness = 0.5; M.cloth.sheen.setRGB(0.03, 0.03, 0.035); } }
    } else M.suit.roughness = rough;
    M.suit.metalness = 0;
  }
