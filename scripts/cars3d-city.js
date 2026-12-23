  // ---------- городские машины Ржавой Гавани: седан, хэтч, внедорожник, фургон, такси, полиция ----------
  // Вставляется в cars3d.js скриптом build-cars3d.js. Кузова строит тот же код, что и в Вираже; размеры настоящие, в метрах.
  // H — высота, по которой размечены наклейки; doors — щели дверей, handles — ручки; lamp* и tail* — фары и фонари.
  // Марки и надписи выдуманные.
  var CITY_STYLE = {
    csedan: { L: 4.6, H: 1.55, wR: 0.325, wW: 0.21, axF: 1.42, axR: -1.36, rims: "mesh", cal: 0x55585e, paint: "metal",
      top: [[2.3, 0.7], [2.2, 0.8], [1.75, 0.9], [1.05, 0.97], [0.78, 1.1], [0.36, 1.32], [-0.1, 1.43], [-0.75, 1.43], [-1.12, 1.33], [-1.55, 1.1], [-1.72, 1.04], [-2.2, 1.01], [-2.3, 0.93]],
      belt: [[2.3, 0.68], [2.15, 0.79], [1.42, 0.88], [0.6, 0.92], [-0.6, 0.95], [-1.4, 0.97], [-2.15, 0.96], [-2.3, 0.9]],
      bot: [[2.3, 0.36], [2.12, 0.22], [1.4, 0.18], [-1.4, 0.18], [-2.12, 0.24], [-2.3, 0.4]],
      half: [[2.3, 0.78], [2.12, 0.88], [1.42, 0.9], [0, 0.9], [-1.38, 0.9], [-2.12, 0.88], [-2.3, 0.8]],
      bulge: [0.015, 0.015], cab: [1.02, 0.06, -0.84, -1.64], roofW: 0.76, hoodW: 0.88, deckW: 0.88, sideF: 0.84, sideR: -1.42, bPillar: -0.24,
      look: "city", doors: [0.84, -0.24, -1.2], handles: [-0.08, -1.06], lampX: [0.48, 0.8], lampY: 0.66, lampH: 0.13, tailX: [0.42, 0.8], tailY: 0.82, tailH: 0.16, exhaust: [[-0.5, 0.27]], exR: 0.035 },
    chatch: { L: 4.0, H: 1.6, wR: 0.31, wW: 0.2, axF: 1.26, axR: -1.24, rims: "five", cal: 0x55585e, paint: "metal",
      top: [[2.0, 0.72], [1.92, 0.83], [1.5, 0.93], [0.98, 1.0], [0.66, 1.17], [0.28, 1.38], [-0.2, 1.47], [-1.0, 1.47], [-1.48, 1.4], [-1.76, 1.2], [-1.92, 1.07], [-2.0, 0.93]],
      belt: [[2.0, 0.7], [1.88, 0.81], [1.26, 0.9], [0.5, 0.94], [-0.6, 0.98], [-1.3, 1.0], [-1.88, 1.0], [-2.0, 0.92]],
      bot: [[2.0, 0.36], [1.84, 0.23], [1.24, 0.19], [-1.24, 0.19], [-1.84, 0.25], [-2.0, 0.4]],
      half: [[2.0, 0.76], [1.84, 0.86], [1.26, 0.88], [0, 0.88], [-1.24, 0.89], [-1.84, 0.86], [-2.0, 0.8]],
      bulge: [0.02, 0.02], cab: [0.95, 0.06, -1.32, -1.86], roofW: 0.78, hoodW: 0.88, deckW: 0.86, sideF: 0.78, sideR: -1.42, bPillar: -0.3,
      look: "city", doors: [0.78, -0.3, -1.12], handles: [-0.14, -0.98], lampX: [0.42, 0.78], lampY: 0.7, lampH: 0.16, tailX: [0.56, 0.8], tailY: 0.94, tailH: 0.26, exhaust: [[-0.48, 0.27]], exR: 0.032 },
    csuv: { L: 4.7, H: 1.85, wR: 0.38, wW: 0.25, axF: 1.45, axR: -1.42, rims: "split", cal: 0x55585e, paint: "metal",
      top: [[2.35, 0.9], [2.27, 1.02], [1.75, 1.1], [1.15, 1.15], [0.86, 1.32], [0.46, 1.58], [0.05, 1.7], [-1.4, 1.71], [-1.98, 1.64], [-2.2, 1.34], [-2.3, 1.16], [-2.35, 1.04]],
      belt: [[2.35, 0.88], [2.22, 1.0], [1.45, 1.06], [0.5, 1.09], [-0.6, 1.11], [-1.5, 1.12], [-2.2, 1.12], [-2.35, 1.03]],
      bot: [[2.35, 0.5], [2.15, 0.36], [1.4, 0.31], [-1.4, 0.31], [-2.15, 0.38], [-2.35, 0.52]],
      half: [[2.35, 0.84], [2.15, 0.93], [1.45, 0.95], [0, 0.95], [-1.42, 0.96], [-2.15, 0.93], [-2.35, 0.86]],
      bulge: [0.025, 0.025], cab: [1.12, 0.2, -1.85, -2.26], roofW: 0.82, hoodW: 0.9, deckW: 0.9, sideF: 0.95, sideR: -1.92, bPillar: -0.26,
      look: "city", clad: true, rails: true, doors: [0.95, -0.26, -1.24], handles: [-0.1, -1.1], lampX: [0.5, 0.86], lampY: 0.88, lampH: 0.15, tailX: [0.62, 0.86], tailY: 1.06, tailH: 0.34, exhaust: [[-0.6, 0.38]], exR: 0.038, floor: 0.46 },
    cvan: { L: 5.0, H: 2.15, wR: 0.345, wW: 0.22, axF: 1.72, axR: -1.52, rims: "steel", cal: 0x55585e, paint: "metal",
      top: [[2.5, 0.9], [2.43, 1.03], [2.2, 1.12], [1.98, 1.2], [1.62, 1.55], [1.24, 1.9], [0.86, 2.02], [0, 2.04], [-2.2, 2.05], [-2.44, 2.02], [-2.5, 1.9]],
      belt: [[2.5, 0.88], [2.4, 1.0], [1.9, 1.12], [1.2, 1.16], [0, 1.18], [-2.3, 1.18], [-2.5, 1.16]],
      bot: [[2.5, 0.42], [2.32, 0.28], [1.7, 0.25], [-1.5, 0.27], [-2.32, 0.32], [-2.5, 0.44]],
      half: [[2.5, 0.84], [2.32, 0.94], [1.72, 0.97], [0, 0.98], [-1.5, 0.98], [-2.36, 0.97], [-2.5, 0.93]],
      bulge: [0.01, 0.0], cab: [2.0, 1.18, -2.7, -2.8], roofW: 0.9, hoodW: 0.88, deckW: 0.9, sideF: 1.8, sideR: 0.5,
      look: "city", van: true, doors: [1.8, 0.5, -0.75], handles: [0.66, 0.34], lampX: [0.52, 0.86], lampY: 0.84, lampH: 0.2, tailX: [0.78, 0.94], tailY: 1.0, tailH: 0.42, exhaust: [[-0.6, 0.32]], exR: 0.035, seatZ: 0.98, floor: 0.56 }
  };
  Object.keys(CITY_STYLE).forEach(function (k) { CITY_STYLE[k].city = true; CAR_STYLE[k] = CITY_STYLE[k]; });
  // такси и полиция — тот же седан, но со своей раскраской (наклейки у них свои, поэтому и записи отдельные)
  CAR_STYLE.ctaxi = Object.assign({}, CITY_STYLE.csedan, { livery2: "taxi", rims: "steel" });
  CAR_STYLE.cpolice = Object.assign({}, CITY_STYLE.csedan, { livery2: "police", rims: "steel" });
  CAR_STYLE.cvanp = Object.assign({}, CITY_STYLE.cvan, { livery2: "cargo" });
  var CITY = [
    { id: "csedan", name: "Причал", color: 0xa8acb2, maxV: 50, accel: 18, turn: 1.95, grip: 5.2, cls: "седан" },
    { id: "chatch", name: "Чайка", color: 0x2c4c88, maxV: 46, accel: 18.5, turn: 2.2, grip: 5.4, cls: "хэтчбек" },
    { id: "csuv", name: "Баркас", color: 0x22382c, maxV: 50, accel: 17.5, turn: 1.8, grip: 5.6, cls: "внедорожник" },
    { id: "cvan", name: "Грузчик", color: 0xe8e8ea, maxV: 40, accel: 13, turn: 1.6, grip: 5, cls: "фургон" },
    { id: "cvanp", name: "Грузчик", color: 0xf0f0ec, maxV: 40, accel: 13, turn: 1.6, grip: 5, cls: "фургон доставки" },
    { id: "ctaxi", name: "Такси", color: 0xf2c21a, maxV: 53, accel: 19, turn: 2.0, grip: 5.4, cls: "такси" },
    { id: "cpolice", name: "Полиция", color: 0xf2f4f6, maxV: 64, accel: 27, turn: 2.15, grip: 6.8, cls: "полицейская" }
  ];
  CITY.forEach(function (m) { m.city = true; m.desc = []; m.price = 0; });

  // перёд и зад: размеры в метрах, X — от середины, Y — от земли
  function cityEnd(g, W, H, S, M, rear, emis) {
    var X = function (x) { return W / 2 + x / S.Wd * W; }, Y = function (y) { return (1 - y / S.H) * H; }, k;
    var quad = function (x0, y0, x1, y1, c) { fillP(g, [[X(x0), Y(y0)], [X(x1), Y(y0)], [X(x1), Y(y1)], [X(x0), Y(y1)]], c); };
    var topY = function (x) { return (1 - M.T(X(x)) / H) * S.H; }, botY = function (x) { return (1 - M.B(X(x)) / H) * S.H; };
    g.clearRect(0, 0, W, H); if (emis) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
    var x0, x1, y, h;
    if (!rear) {
      x0 = S.lampX[0]; x1 = S.lampX[1]; y = S.lampY; h = S.lampH;
      if (!emis) {
        // низ бампера и воздухозаборник
        var yb = botY(0); quad(-0.94 * S.Wd / 2, yb + 0.1, 0.94 * S.Wd / 2, yb - 0.02, "#141518");
        var pl = [[-0.5, yb + 0.24], [0.5, yb + 0.24], [0.44, yb + 0.08], [-0.44, yb + 0.08]].map(function (p) { return [X(p[0]), Y(p[1])]; }); meshP(g, pl, false, 5);
        // решётка между фарами
        var gw = x0 - 0.05, gy = y + (S.clad ? 0.05 : 0.02), gh = S.van ? 0.16 : S.clad ? 0.22 : 0.13;
        fillP(g, [[X(-gw), Y(gy + gh / 2)], [X(gw), Y(gy + gh / 2)], [X(gw * 0.9), Y(gy - gh / 2)], [X(-gw * 0.9), Y(gy - gh / 2)]], "#c4c9d0");
        fillP(g, [[X(-gw + 0.015), Y(gy + gh / 2 - 0.014)], [X(gw - 0.015), Y(gy + gh / 2 - 0.014)], [X(gw * 0.9 - 0.02), Y(gy - gh / 2 + 0.014)], [X(-gw * 0.9 + 0.02), Y(gy - gh / 2 + 0.014)]], "#0c0d0f");
        for (k = 1; k < 5; k++) quad(-gw * 0.94, gy - gh / 2 + gh * k / 5 + 0.004, gw * 0.94, gy - gh / 2 + gh * k / 5 - 0.004, "#5a5e66");
        ellP(g, X(0), Y(gy), 0.042 / S.Wd * W, 0.042 / S.H * H, 0, "#d8dce2"); ellP(g, X(0), Y(gy), 0.028 / S.Wd * W, 0.028 / S.H * H, 0, "#2a4a7a");
        // линия капота и стык бампера
        lineP(g, [[X(-x1), Y(y - h * 0.75)], [X(-gw), Y(gy - gh / 2 - 0.03)], [X(gw), Y(gy - gh / 2 - 0.03)], [X(x1), Y(y - h * 0.75)]], "rgba(8,8,10,.75)", 1.4);
        plate(g, X(0), Y(yb + 0.3), 0.5 / S.Wd * W, 0.11 / S.H * H, false);
      }
      [-1, 1].forEach(function (s) {
        var pts = [[x0, y + h * 0.34], [x1, y + h * 0.62], [x1 + 0.02, y - h * 0.18], [x1 - 0.06, y - h * 0.52], [x0 + 0.03, y - h * 0.42]].map(function (p) { return [X(s * p[0]), Y(p[1])]; });
        if (!emis) { fillP(g, pts, "#23262b"); lineP(g, pts.concat([pts[0]]), "#b8bec6", 1.6); }
        var c1 = x0 + (x1 - x0) * 0.3, c2 = x0 + (x1 - x0) * 0.66;
        [[c1, 0.062], [c2, 0.07]].forEach(function (c) { var rx = c[1] / S.Wd * W, ry = c[1] / S.H * H; if (!emis) ellP(g, X(s * c[0]), Y(y), rx * 1.12, ry * 1.12, 0, "#8a9098"); ellP(g, X(s * c[0]), Y(y), rx, ry, 0, emis ? "#fff6e0" : "#eef2f8"); if (!emis) ellP(g, X(s * c[0]), Y(y), rx * 0.45, ry * 0.45, 0, "#aeb6c2"); });
        // поворотник и туманка
        fillP(g, [[x1 - 0.035, y + h * 0.5], [x1 + 0.015, y + h * 0.55], [x1 + 0.015, y - h * 0.15], [x1 - 0.045, y - h * 0.38]].map(function (p) { return [X(s * p[0]), Y(p[1])]; }), emis ? "#5a3208" : "#e88a1a");
        if (!emis) { var fy = botY(0) + 0.17, fx = x1 - 0.12; ellP(g, X(s * fx), Y(fy), 0.05 / S.Wd * W, 0.05 / S.H * H, 0, "#101114"); ellP(g, X(s * fx), Y(fy), 0.034 / S.Wd * W, 0.034 / S.H * H, 0, "#dfe4ea"); }
      });
    } else {
      x0 = S.tailX[0]; x1 = S.tailX[1]; y = S.tailY; h = S.tailH;
      if (!emis) {
        var yr = botY(0); quad(-0.94 * S.Wd / 2, yr + 0.1, 0.94 * S.Wd / 2, yr - 0.02, "#141518");
        if (S.van) {
          // задние распашные двери фургона с окнами
          lineP(g, [[X(0), Y(1.96)], [X(0), Y(yr + 0.16)]], "rgba(6,6,8,.95)", 2.2); lineP(g, [[X(-0.74), Y(1.94)], [X(-0.74), Y(yr + 0.16)], [X(0.74), Y(yr + 0.16)], [X(0.74), Y(1.94)], [X(-0.74), Y(1.94)]], "rgba(6,6,8,.8)", 1.6);
          [-1, 1].forEach(function (s) { quad(s * 0.08, 1.86, s * 0.66, 1.36, "#10151b"); quad(s * 0.1, 1.84, s * 0.4, 1.7, "#26313c"); });
          quad(-0.1, 1.16, -0.04, 1.02, "#101114");
        } else {
          // крышка багажника
          var yt = topY(0) - 0.03; lineP(g, [[X(-x1 + 0.12), Y(yt)], [X(-x0 + 0.02), Y(y - h * 0.8)], [X(x0 - 0.02), Y(y - h * 0.8)], [X(x1 - 0.12), Y(yt)]], "rgba(6,6,8,.8)", 1.6);
          quad(-0.16, y + 0.06, 0.16, y + 0.035, "#c4c9d0");
        }
        lineP(g, [[X(-0.9 * S.Wd / 2), Y(yr + 0.27)], [X(0.9 * S.Wd / 2), Y(yr + 0.27)]], "rgba(8,8,10,.6)", 1.4);
        plate(g, X(S.van ? 0.36 : 0), Y(S.van ? yr + 0.5 : y - 0.05), 0.5 / S.Wd * W, 0.11 / S.H * H, true);
      }
      [-1, 1].forEach(function (s) {
        var pts = [[x0, y + h * 0.42], [x1, y + h * 0.5], [x1 + 0.02, y - h * 0.36], [x0 + 0.03, y - h * 0.5]].map(function (p) { return [X(s * p[0]), Y(p[1])]; });
        fillP(g, pts, emis ? "#c81408" : "#b81a12"); if (!emis) lineP(g, pts.concat([pts[0]]), "#2a0806", 1.6);
        var xm = x0 + (x1 - x0) * (S.van ? 0.1 : 0.12);
        if (!emis) {
          var w3 = (x1 - x0) * (S.van ? 0.8 : 0.32); quad(s * xm, y - h * 0.05, s * (xm + w3), y - h * 0.4, "#eceae4"); quad(s * xm, y + h * 0.36, s * (xm + w3), y + h * 0.02, "#e2861a");
          for (k = 1; k < 5; k++) lineP(g, [[X(s * x0), Y(y - h / 2 + h * k / 5)], [X(s * x1), Y(y - h / 2 + h * k / 5)]], "rgba(60,0,0,.35)", 1);
        } else quad(s * xm, y + h * 0.36, s * (xm + (x1 - x0) * 0.32), y - h * 0.4, "#1a0402");
      });
    }
  }
  // номерной знак: белая табличка «ГВ 428», сзади зеркалим, чтобы читалось
  function plate(g, x, y, w, h, flip) {
    g.save(); g.translate(x, y); if (flip) g.scale(-1, 1);
    g.fillStyle = "#1a1a1c"; g.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4); g.fillStyle = "#f2f2ee"; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = "#2a5ab8"; g.fillRect(-w / 2, -h / 2, w * 0.1, h);
    g.fillStyle = "#141416"; g.font = "bold " + Math.round(h * 0.9) + "px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ГВ 4-28", w * 0.05, h * 0.06, w * 0.82); g.restore();
  }
  // бока: двери, ручки, молдинг, пороги, раскраска служебных машин
  function citySide(g, W, H, S, M) {
    var Z = function (z) { return (z / S.L + 0.5) * W; }, Y = function (y) { return (1 - y / S.H) * H; }, F = S.F, k, x, pts, z;
    g.clearRect(0, 0, W, H);
    var band = function (y0, y1, za, zb, c) { var p = [], q; for (q = 0; q <= 24; q++) p.push([Z(za + (zb - za) * q / 24), Y(y1)]); for (q = 24; q >= 0; q--) p.push([Z(za + (zb - za) * q / 24), Y(y0)]); fillP(g, p, c); };
    if (S.livery2 === "taxi") { // шашечки
      var cs = 0.085; for (k = 0; k * cs < 3.7; k++) for (var r = 0; r < 2; r++) if ((k + r) % 2 === 0) band(0.64 + r * cs, 0.64 + (r + 1) * cs, -1.85 + k * cs, -1.85 + (k + 1) * cs, "#16171a");
    } else if (S.livery2 === "police") { band(0.52, 0.74, -2.1, 2.1, "#1a48c8"); band(0.76, 0.785, -2.1, 2.1, "#1a48c8"); }
    else if (S.livery2 === "cargo") { fillP(g, [[Z(-2.4), Y(0.62)], [Z(0.4), Y(0.62)], [Z(1.1), Y(1.08)], [Z(0.8), Y(1.08)], [Z(0.2), Y(0.76)], [Z(-2.4), Y(0.76)]], "#e0621a"); }
    // пороги; у внедорожника — пластиковый обвес
    pts = []; var sill = S.clad ? 0.19 : 0.07;
    for (k = 0; k <= 60; k++) { x = W * k / 60; pts.push([x, M.B(x) + 3]); } for (k = 60; k >= 0; k--) { x = W * k / 60; pts.push([x, M.B(x) - sill / S.H * H]); } fillP(g, pts, S.clad ? "#1a1b1e" : "#121316");
    if (S.clad) [S.axF, S.axR].forEach(function (ax) { ellP(g, Z(ax), Y(S.wR), (S.wR + 0.12) / S.L * W, (S.wR + 0.12) / S.H * H, 0, "#1a1b1e"); });
    // молдинг по дверям
    band(S.van ? 0.66 : 0.505, S.van ? 0.72 : 0.535, S.axR + S.wR + 0.14, S.axF - S.wR - 0.14, S.livery2 === "police" ? "#dfe4ea" : "#1c1d21");
    // щели дверей
    S.doors.forEach(function (dz, i) {
      var yT = F.belt(dz) - 0.005, yB2 = F.bot(dz) + sill + 0.02, slant = i === S.doors.length - 1 && !S.van ? 0.16 : 0;
      lineP(g, [[Z(dz), Y(yT)], [Z(dz + (i ? 0 : -0.03)), Y(yT - 0.2)], [Z(dz + slant), Y(yB2)]], "rgba(5,5,6,.95)", 2);
    });
    lineP(g, [[Z(S.doors[0]), Y(F.bot(0) + sill + 0.02)], [Z(S.doors[S.doors.length - 1] + 0.12), Y(F.bot(0) + sill + 0.02)]], "rgba(5,5,6,.8)", 1.6);
    if (S.van) { band(1.3, 1.33, -2.3, 0.45, "rgba(10,10,12,.75)"); lineP(g, [[Z(0.5), Y(1.9)], [Z(0.5), Y(1.18)]], "rgba(5,5,6,.95)", 2); lineP(g, [[Z(-0.75), Y(1.9)], [Z(-0.75), Y(1.18)]], "rgba(5,5,6,.9)", 2); }
    S.handles.forEach(function (hz) { var hy = F.belt(hz) - 0.085; g.fillStyle = "rgba(5,5,6,.5)"; g.fillRect(Z(hz) - 2, Y(hy) - 4, 0.17 / S.L * W + 4, 0.05 / S.H * H + 6); g.fillStyle = "#c8ccd2"; g.fillRect(Z(hz), Y(hy) - 1, 0.17 / S.L * W, 0.03 / S.H * H); });
    // лючок бака и линия крыла
    z = S.axR + 0.05; ellP(g, Z(z), Y(F.belt(z) - 0.16), 0.075 / S.L * W, 0.075 / S.H * H, 0, "rgba(5,5,6,.6)"); ellP(g, Z(z), Y(F.belt(z) - 0.16), 0.068 / S.L * W, 0.068 / S.H * H, 0, S.livery2 === "taxi" ? "#d8ac14" : "rgba(255,255,255,.12)");
    lineP(g, [[Z(S.axR - S.wR - 0.12), Y(0.6)], [Z(-S.L / 2 + 0.12), Y(0.6)]], "rgba(5,5,6,.6)", 1.4); lineP(g, [[Z(S.axF + S.wR + 0.12), Y(0.6)], [Z(S.L / 2 - 0.12), Y(0.6)]], "rgba(5,5,6,.6)", 1.4);
  }
  function cityTop(g, W, H, S) {
    var X = function (x) { return (x / S.Wd + 0.5) * W; }, Z = function (z) { return (1 - (z / S.L + 0.5)) * H; }, hw = S.Wd / 2;
    g.clearRect(0, 0, W, H);
    [-1, 1].forEach(function (s) { lineP(g, [[X(s * hw * 0.8), Z(S.cab[0] + 0.1)], [X(s * hw * 0.74), Z(S.L / 2 - 0.16)]], "rgba(5,5,6,.75)", 1.6); lineP(g, [[X(s * hw * 0.3), Z(S.cab[0] + 0.2)], [X(s * hw * 0.24), Z(S.L / 2 - 0.3)]], "rgba(0,0,0,.18)", 2.4); });
    lineP(g, [[X(-hw * 0.74), Z(S.L / 2 - 0.16)], [X(hw * 0.74), Z(S.L / 2 - 0.16)]], "rgba(5,5,6,.75)", 1.6);
    g.fillStyle = "#0e0f12"; g.fillRect(X(-hw * 0.72), Z(S.cab[0] + 0.1), X(hw * 0.72) - X(-hw * 0.72), Z(S.cab[0]) - Z(S.cab[0] + 0.1) + 1);
    if (!S.van && S.cab[3] > -S.L / 2 + 0.3) { lineP(g, [[X(-hw * 0.78), Z(S.cab[3] - 0.08)], [X(hw * 0.78), Z(S.cab[3] - 0.08)]], "rgba(5,5,6,.7)", 1.6); [-1, 1].forEach(function (s) { lineP(g, [[X(s * hw * 0.78), Z(S.cab[3] - 0.08)], [X(s * hw * 0.76), Z(-S.L / 2 + 0.05)]], "rgba(5,5,6,.7)", 1.6); }); }
    if (S.van) for (var k = 0; k < 6; k++) { g.fillStyle = "rgba(0,0,0,.13)"; g.fillRect(X(-hw * 0.74), Z(0.6 - k * 0.5), X(hw * 0.74) - X(-hw * 0.74), 3); }
  }
  // надпись на борту: на каждой стороне читается слева направо
  function sideText(S, F, part, str, color, z, y, w, h, bg) {
    [-1, 1].forEach(function (sd) {
      var t = canvasTex(256, 64, function (g) { g.clearRect(0, 0, 256, 64); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 256, 64); } g.fillStyle = color; g.font = "bold 50px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(str, 128, 35, 246); });
      t.userData.own = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      var m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.45, roughness: 0.4, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      var o = part(new THREE.PlaneGeometry(w, h), m, sd * (F.half(z) + 0.008), y, z, false); o.rotation.y = sd * Math.PI / 2;
    });
  }
  function cityParts(S, F, model, part, mats) {
    var hw = S.Wd / 2, L = S.L, zr = (S.cab[1] + S.cab[2]) / 2;
    if (S.rails) [-1, 1].forEach(function (s) { part(new THREE.BoxGeometry(0.035, 0.035, 1.7), mats.black, s * F.half(-0.6) * S.roofW * 0.93, F.top(-0.6) + 0.035, -0.6); [0.2, -1.4].forEach(function (z) { part(new THREE.BoxGeometry(0.035, 0.05, 0.08), mats.black, s * F.half(-0.6) * S.roofW * 0.93, F.top(z) + 0.01, z, false); }); });
    // дворники и антенна
    [0.12, -0.34].forEach(function (x) { var w = part(new THREE.BoxGeometry(0.5, 0.012, 0.02), mats.black, x + 0.1, F.top(S.cab[0] - 0.07) + 0.025, S.cab[0] - 0.05, false); w.rotation.y = 0.12; });
    if (S.van) part(new THREE.BoxGeometry(hw * 1.7, 0.08, 0.14), mats.black, 0, F.bot(-L / 2) + 0.04, -L / 2 - 0.07);
    if (S.livery2 === "taxi") {
      var t = canvasTex(128, 32, function (g) { g.fillStyle = "#ffe9a0"; g.fillRect(0, 0, 128, 32); g.fillStyle = "#16171a"; g.font = "bold 26px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ТАКСИ", 64, 18); }); t.userData.own = true;
      var sm = new THREE.MeshStandardMaterial({ color: col(0xf2c21a), roughness: 0.4 }); part(new THREE.BoxGeometry(0.62, 0.05, 0.2), mats.black, 0, F.top(zr) + 0.02, zr); part(new THREE.BoxGeometry(0.56, 0.15, 0.13), sm, 0, F.top(zr) + 0.11, zr);
      [1, -1].forEach(function (s) { var p = part(new THREE.PlaneGeometry(0.52, 0.13), new THREE.MeshStandardMaterial({ map: t, emissive: col(0xffffff), emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.4 }), 0, F.top(zr) + 0.11, zr + s * 0.067, false); if (s < 0) p.rotation.y = Math.PI; });
      sideText(S, F, part, "ТАКСИ", "#16171a", 0.3, 0.42, 0.62, 0.15);
    } else if (S.livery2 === "police") sideText(S, F, part, "ПОЛИЦИЯ", "#ffffff", -0.12, 0.632, 1.1, 0.19);
    else if (S.livery2 === "cargo") sideText(S, F, part, "ДОСТАВКА", "#2a2c30", -1.35, 1.55, 1.5, 0.34);
  }
