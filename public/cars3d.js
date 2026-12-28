// СОБРАНО АВТОМАТИЧЕСКИ из viraj.html скриптом scripts/build-cars3d.js — не правь руками.
// window.CXCars.init(renderer, { hi }) → { MODELS, make(model), dispose(m), effModel(model, ups) } — машины Виража в любой three.js-сцене.
(function () {
  "use strict";
  if (window.CXCars) return;
  window.CXCars = { init: function (renderer, opts) {
  opts = opts || {};
  var GFX = { hi: opts.hi !== false, nz: opts.nz };
  var MAX_ANI = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function col(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  function std(h, rough, metal, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: col(h), roughness: rough == null ? 0.8 : rough, metalness: metal || 0 }, extra || {})); }
  function basic(h, extra) { return new THREE.MeshBasicMaterial(Object.assign({ color: col(h) }, extra || {})); }
  function nyOn() { return false; }
  // ---------- процедурные текстуры ----------
  // бесшовный value-шум: решётка на каждой октаве зацикливается, поэтому текстура без стыков
  function makeNoise(seed) {
    var s = seed || 7, V = new Float32Array(65536);
    for (var i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; V[i] = s / 2147483647; }
    function lat(x, y, p) { x = ((x % p) + p) % p; y = ((y % p) + p) % p; return V[(x * 263 + y * 71 + x * y * 3) & 65535]; }
    function n2(x, y, p) {
      var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      var a = lat(xi, yi, p), b = lat(xi + 1, yi, p), c = lat(xi, yi + 1, p), d = lat(xi + 1, yi + 1, p);
      var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    return function (u, v, base, oct) { var sum = 0, amp = 0.5, f = base; for (var o = 0; o < oct; o++) { sum += amp * n2(u * f, v * f, f); f *= 2; amp *= 0.5; } return sum / (1 - Math.pow(0.5, oct)); };
  }
  var NZ = makeNoise(11), NZ2 = makeNoise(97);
  var TEX = {};
  function texFrom(w, h, fill, opts) {
    var c = document.createElement("canvas"); c.width = w; c.height = h;
    var g = c.getContext("2d"), im = g.createImageData(w, h), d = im.data;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var o = (y * w + x) * 4, px = fill(x / w, y / h, x, y); d[o] = px[0]; d[o + 1] = px[1]; d[o + 2] = px[2]; d[o + 3] = px.length > 3 ? px[3] : 255; }
    g.putImageData(im, 0, 0);
    if (opts && opts.draw) opts.draw(g, w, h);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANI;
    if (!opts || !opts.linear) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  // в three r128 у текстур нет userData — заводим свой объект на каждую текстуру
  if (new THREE.Texture().userData === undefined) Object.defineProperty(THREE.Texture.prototype, "userData", { configurable: true,
    get: function () { var v = {}; Object.defineProperty(this, "userData", { value: v, writable: true, configurable: true }); return v; },
    set: function (v) { Object.defineProperty(this, "userData", { value: v, writable: true, configurable: true }); } });
  function canvasTex(w, h, draw, linear) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANI;
    if (!linear) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function T(name) {
    if (TEX[name]) return TEX[name];
    var S = GFX.hi ? 512 : 256, t;
    if (name === "grass") {
      t = texFrom(S, S, function (u, v) {
        var n = NZ(u, v, 8, 5), m = NZ2(u, v, 3, 3), blade = Math.random();
        var g = 0.55 + (n - 0.5) * 0.7 + (blade - 0.5) * 0.35, dry = Math.max(0, m - 0.58) * 2.2;
        return [(52 + 40 * dry) * g + 18, (98 - 10 * dry) * g + 22, (34 + 10 * dry) * g + 10];
      });
    } else if (name === "sand") {
      t = texFrom(S, S, function (u, v) { var n = NZ(u, v, 7, 5), f = Math.random(), k = 0.85 + (n - 0.5) * 0.4 + (f - 0.5) * 0.18; return [196 * k, 142 * k, 96 * k]; });
    } else if (name === "gravel") {
      t = texFrom(S, S, function (u, v) { var n = NZ(u, v, 16, 3), f = Math.random(), k = 150 + (n - 0.5) * 60 + (f - 0.5) * 90; return [k * 1.05, k * 0.98, k * 0.88]; });
    } else if (name === "snow") {
      t = texFrom(S, S, function (u, v) { var n = NZ(u, v, 6, 5), f = Math.random(), k = 0.9 + (n - 0.5) * 0.16 + (f - 0.5) * 0.05; return [236 * k, 242 * k, 252 * k]; });
    } else if (name === "ash") {
      t = texFrom(S, S, function (u, v) { var n = NZ(u, v, 9, 5), f = Math.random(), k = 0.8 + (n - 0.5) * 0.5 + (f - 0.5) * 0.25; return [58 * k, 50 * k, 48 * k]; });
    } else if (name === "lava") {
      // корка застывшей лавы с горячими трещинами
      t = texFrom(S, S, function (u, v) { var n = NZ(u, v, 6, 5), c = Math.abs(NZ2(u, v, 10, 3) - 0.5), hot = Math.max(0, 1 - c * 9) * 0.9 + Math.max(0, n - 0.62) * 2.2; hot = Math.min(1, hot); return [40 + 215 * hot, 14 + 150 * hot * hot, 8 + 40 * hot * hot * hot]; });
    } else if (name === "concrete") {
      t = texFrom(S, S, function (u, v) { var n = NZ(u, v, 5, 5), f = Math.random(), k = 120 + (n - 0.5) * 40 + (f - 0.5) * 16; if (u % 0.25 < 0.006) k -= 30; return [k, k, k + 3]; });
    } else if (name === "fence") {
      // сетка-рабица: ромбы на прозрачном фоне
      t = canvasTex(128, 128, function (g, w, h) {
        g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(200,206,214,0.95)"; g.lineWidth = 3;
        for (var k = -h; k < w * 2; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k - h, h); g.stroke(); g.beginPath(); g.moveTo(k - h, 0); g.lineTo(k, h); g.stroke(); }
        g.fillStyle = "rgba(160,166,176,1)"; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
      });
    } else if (name === "glow") {
      t = canvasTex(128, 128, function (g, w, h) { var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    } else if (name === "pool") {
      t = canvasTex(128, 128, function (g, w, h) { var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,240,200,0.75)"); gr.addColorStop(0.6, "rgba(255,230,180,0.25)"); gr.addColorStop(1, "rgba(255,220,160,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    } else if (name === "smoke") {
      t = canvasTex(128, 128, function (g, w, h) {
        for (var k = 0; k < 14; k++) { var x = w / 2 + (Math.random() - 0.5) * 50, y = h / 2 + (Math.random() - 0.5) * 50, r = 20 + Math.random() * 30, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      });
    } else if (name === "waterN") {
      // карта нормалей для ряби: из шума считаем наклоны
      var H = function (u, v) { return NZ(u, v, 8, 4); };
      t = texFrom(256, 256, function (u, v) { var e = 1 / 256, dx = (H(u + e, v) - H(u - e, v)) * 6, dy = (H(u, v + e) - H(u, v - e)) * 6; return [128 + dx * 127, 128 + dy * 127, 255]; }, { linear: true });
    } else if (name === "kerbD") {
      // поребрик: 1 м красного, 1 м белого; у края асфальта чёрные следы резины, сколы краски, грязь у внешнего края
      var Rk = PRNG(31);
      t = canvasTex(128, 256, function (g, w, h) {
        g.fillStyle = "#c21f27"; g.fillRect(0, 0, w, h / 2); g.fillStyle = "#ecebe6"; g.fillRect(0, h / 2, w, h / 2);
        for (var q = 0; q < 900; q++) { var x = Rk() * w, y = Rk() * h; g.fillStyle = "rgba(" + (Rk() < 0.5 ? "0,0,0," : "255,255,255,") + (0.03 + 0.05 * Rk()) + ")"; g.fillRect(x, y, 2 + Rk() * 6, 1 + Rk() * 3); }
        for (q = 0; q < 70; q++) { var cx = Rk() * w, cy = Rk() * h, rr = 1 + Rk() * 3.5; g.fillStyle = "rgba(120,116,110," + (0.5 + 0.4 * Rk()) + ")"; g.beginPath(); g.ellipse(cx, cy, rr * (1 + Rk()), rr, Rk() * 3, 0, 7); g.fill(); }
        for (q = 0; q < 26; q++) { var sx = Rk() * w * 0.55, sy = Rk() * h, len = 30 + Rk() * 120, gr = g.createLinearGradient(0, sy, 0, sy + len); gr.addColorStop(0, "rgba(10,10,10,0)"); gr.addColorStop(0.5, "rgba(10,10,10," + (0.25 + 0.35 * Rk()) + ")"); gr.addColorStop(1, "rgba(10,10,10,0)"); g.fillStyle = gr; g.fillRect(sx, sy, 4 + Rk() * 10, len); g.fillRect(sx, sy - h, 4 + Rk() * 10, len); }
        var ed = g.createLinearGradient(w * 0.86, 0, w, 0); ed.addColorStop(0, "rgba(40,34,28,0)"); ed.addColorStop(1, "rgba(40,34,28,0.55)"); g.fillStyle = ed; g.fillRect(w * 0.86, 0, w * 0.14, h);
        g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, h / 2 - 1, w, 2); g.fillRect(0, 0, w, 1);
      });
    } else if (name === "kerbN") {
      // рифление поперёк хода через каждые 12,5 см на внешней части поребрика
      var KH = new Float32Array(128 * 256), Rn = PRNG(55);
      for (var ky = 0; ky < 256; ky++) for (var kx = 0; kx < 128; kx++) { var on = Math.max(0, Math.min(1, (kx / 128 - 0.3) / 0.08)), ph = (ky % 16) / 16; KH[ky * 128 + kx] = on * Math.pow(Math.sin(ph * Math.PI), 0.6) * 0.9 + Rn() * 0.04; }
      t = dataTex(128, normalsFrom(KH, 128, 1.6, 256), false, 256);
    } else if (name === "tuft" || name === "tuftDry") {
      // пучок травы: травинки сужаются к кончику, прозрачный фон
      var dry = name === "tuftDry", Rt = PRNG(dry ? 91 : 19);
      t = canvasTex(128, 128, function (g, w, h) {
        g.clearRect(0, 0, w, h);
        for (var q = 0; q < 46; q++) {
          var bx = w * (0.18 + 0.64 * Rt()), tipX = bx + (Rt() - 0.5) * w * 0.5, tipY = h * (0.04 + 0.5 * Rt()), bw = 2 + Rt() * 3.5, cxp = (bx + tipX) / 2 + (Rt() - 0.5) * 18;
          var hue = dry ? 38 + 16 * Rt() : 78 + 34 * Rt(), sat = dry ? 30 + 20 * Rt() : 38 + 26 * Rt(), lit = dry ? 34 + 22 * Rt() : 16 + 22 * Rt() + (h - tipY) / h * 6;
          g.fillStyle = "hsl(" + hue + "," + sat + "%," + lit + "%)";
          g.beginPath(); g.moveTo(bx - bw, h); g.quadraticCurveTo(cxp - bw * 0.5, (h + tipY) / 2, tipX, tipY); g.quadraticCurveTo(cxp + bw * 0.5, (h + tipY) / 2, bx + bw, h); g.closePath(); g.fill();
        }
      });
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    } else if (name === "windows") {
      t = canvasTex(128, 256, function (g, w, h) {
        g.fillStyle = "#151824"; g.fillRect(0, 0, w, h);
        for (var y = 6; y < h; y += 14) for (var x = 6; x < w; x += 12) { var on = Math.random(); g.fillStyle = on > 0.55 ? (on > 0.9 ? "#ffd27a" : "#ffe9b8") : on > 0.45 ? "#7aa8ff" : "#1c2030"; g.fillRect(x, y, 7, 9); }
      });
    }
    TEX[name] = t; return t;
  }
  function adTex(i) {
    var key = "ad" + i; if (TEX[key]) return TEX[key];
    var ADS = [["НИТРО-КОЛА", "#e8202a", "#fff"], ["CLAUDIX", "#14121c", "#ff5a8c"], ["ТУРБО ШИНЫ", "#ffd200", "#111"], ["ВИРАЖ ТВ", "#1a5cff", "#fff"], ["ЛИГА УЛИЦ", "#1b2a55", "#ffc933"], ["МАСЛО «ДРАКОН»", "#0d7a3a", "#fff"]];
    var a = ADS[i % ADS.length];
    TEX[key] = canvasTex(512, 128, function (g, w, h) {
      g.fillStyle = a[1]; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, 0, w, h / 2);
      g.fillStyle = a[2]; g.font = "900 64px 'Barlow Condensed', Arial Narrow, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(a[0], w / 2, h / 2 + 4);
    });
    return TEX[key];
  }


  var PRNG = function (seed) { var s = seed % 2147483647 || 1; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
  // текстура прямо из байтов: без canvas, поэтому без потерь на альфе; мипмапы и анизотропия для дальних участков
  function dataTex(S, d, srgb, h) {
    var t = new THREE.DataTexture(d, S, h || S, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.anisotropy = MAX_ANI; if (srgb) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
  }
  // нормали из карты высот (бесшовно); k — крутизна рельефа
  function normalsFrom(H, S, k, h2) {
    var Hh = h2 || S, d = new Uint8Array(S * Hh * 4);
    for (var y = 0; y < Hh; y++) for (var x = 0; x < S; x++) {
      var i = y * S + x, du = (H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S]) * k, dv = (H[((y + 1) % Hh) * S + x] - H[((y + Hh - 1) % Hh) * S + x]) * k, l = Math.sqrt(du * du + dv * dv + 1);
      d[i * 4] = (-du / l * 0.5 + 0.5) * 255; d[i * 4 + 1] = (-dv / l * 0.5 + 0.5) * 255; d[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; d[i * 4 + 3] = 255;
    }
    return d;
  }
  // асфальт гоночной трассы: тёмный битум, в нём щебень разной породы и размера, отполированный шинами сверху, и поры.
  // Плитка 1,6 м: альбедо, нормали (камни выпуклые) и шероховатость (верх камней глаже битума)

  function mergeGeo(parts) {
    var pos = [], nor = [], colA = [];
    parts.forEach(function (p) {
      var g = p.g.index ? p.g.toNonIndexed() : p.g; g.applyMatrix4(p.m || new THREE.Matrix4());
      var a = g.attributes.position.array, n = g.attributes.normal.array, c = col(p.c);
      for (var i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(n[i]); }
      for (var j = 0; j < a.length / 3; j++) colA.push(c.r, c.g, c.b);
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute("color", new THREE.Float32BufferAttribute(colA, 3));
    return out;
  }
  function M(x, y, z, sx, sy, sz, ry) { var m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(sx, sy == null ? sx : sy, sz == null ? sx : sz)); return m; }
  // смещение вершин по хешу от координат: совпадающие вершины двигаются одинаково, поэтому без щелей
  function jitter(g, amt) {
    var a = g.attributes.position, seed = Math.random() * 100;
    var h = function (x, y, z, k) { var v = Math.sin(Math.round(x * 1000) * 12.9898 + Math.round(y * 1000) * 78.233 + Math.round(z * 1000) * 37.719 + seed + k * 4.1) * 43758.5453; return v - Math.floor(v) - 0.5; };
    for (var i = 0; i < a.count; i++) { var x = a.getX(i), y = a.getY(i), z = a.getZ(i); a.setXYZ(i, x * (1 + h(x, y, z, 1) * amt), y * (1 + h(x, y, z, 2) * amt * 0.6), z * (1 + h(x, y, z, 3) * amt)); }
    g.computeVertexNormals(); return g;
  }

  var MODELS = [
    { id: "junk", name: "Развалюха", up: 1, price: 0, color: 0x8a5a3a, plain: true, maxV: 52, accel: 19, turn: 1.9, grip: 4.6, desc: [1, 2, 2] },
    { id: "arrow", name: "Стрела", up: 2.8, price: 17500, color: 0xe23b3b, maxV: 78, accel: 30, turn: 1.75, grip: 4.2, desc: [5, 2, 3] },
    { id: "bull", name: "Бык", up: 2, price: 9000, color: 0x2f6fd6, maxV: 70, accel: 26, turn: 2.0, grip: 6.5, desc: [3, 4, 5] },
    { id: "wasp", name: "Оса", up: 1.5, price: 4500, color: 0xf2c230, maxV: 66, accel: 29, turn: 2.35, grip: 5.2, desc: [2, 5, 4] },
    // сезон 2: всё только за монеты
    { id: "estriper", name: "Эстрипер", up: 2.6, price: 45000, engK: 0.04, color: 0x7b2fd6, s2: true, moto: true, mass0: 0.55, maxV: 89.7, accel: 37, turn: 2.75, grip: 5.6, desc: [] },
    { id: "mammoth", name: "Мамонт", up: 1.8, price: 20000, color: 0x3f5a2c, s2: true, mass0: 2.3, keep0: 0.97, maxV: 64, accel: 22, turn: 1.75, grip: 6.2, desc: [] },
    { id: "ghost", name: "Призрак", up: 2.2, price: 30000, color: 0xe9eef3, s2: true, maxV: 74, accel: 35, turn: 2.05, grip: 5.8, desc: [] },
    { id: "comet", name: "Комета", up: 3, price: 50000, engK: 0.07, color: 0xff6a1a, s2: true, maxV: 92, accel: 32, turn: 2.1, grip: 7.2, desc: [] }
  ];
  // эксклюзив: Призрак-X — только за Claudix Токены (покупка на сервере), соперникам не достаётся.
  // Без тюнинга 320 км/ч: быстрее любой машины за монеты, даже полностью прокачанной Кометы на прямой с нитро
  MODELS.push({ id: "ghostx", name: "Призрак-X", up: 3, price: 0, tokPrice: 3000, tok: true, engK: 0.06, color: 0xf4f7fb, maxV: 110, accel: 42, turn: 2.3, grip: 7.2, desc: [] });
  // тюнинг: 5 уровней на каждую деталь, у каждой машины свой
  var UPS = [
    { id: "eng", name: "Двигатель", base: 120 }, { id: "turbo", name: "Турбина", base: 100 },
    { id: "tire", name: "Шины", base: 90 }, { id: "steer", name: "Рулевая рейка", base: 80 },
    { id: "body", name: "Кузов", base: 60 }, { id: "npow", name: "Нитро: сила", base: 110, n: true },
    { id: "ncap", name: "Нитро: баллон", base: 90, n: true }, { id: "nfill", name: "Нитро: заправка", base: 70, n: true }
  ], UPC = [1, 2, 3.2, 4.8, 7], UPMAX = 5;

  // ---------- машины: процедурные модели ----------
  // Кузов — гладкая оболочка, как у настоящих спорткаров: через каждые 3,5 см вдоль машины строим сечение
  // по шести опорным точкам (низ по центру, порог, самое широкое место, плечо, край крыши или капота, верх по центру)
  // и стягиваем их сплайном. Над колёсами вырезаны арки, стёкла — часть той же оболочки, сквозь них виден салон.
  // Фары, решётки, воздухозаборники, двери и полосы — «наклейки», спроецированные на кузов.
  // Перёд смотрит в +z, ширина по x, всё в метрах. Все модели свои, без копий настоящих марок.
  // top/belt/bot/half — верх по центру, линия плеч (крылья), низ и полуширина вдоль машины, точки от переда к заду;
  // cab — начало лобового, начало крыши, конец крыши, конец заднего стекла; sideF/sideR — края боковых стёкол
  var CAR_STYLE = {
    // старый седан: коробка, хромированные бамперы, круглые фары, ржавчина
    junk: { L: 4.04, wR: 0.31, wW: 0.2, axF: 1.27, axR: -1.2, rims: "steel", cal: 0x55585e, paint: "matte",
      top: [[2.02, 0.76], [1.94, 0.86], [1.4, 0.9], [0.86, 0.93], [0.62, 1.12], [0.4, 1.35], [-0.2, 1.42], [-0.78, 1.4], [-1.0, 1.2], [-1.2, 0.98], [-1.88, 0.95], [-2.02, 0.86]],
      belt: [[2.02, 0.74], [1.9, 0.85], [1.2, 0.88], [0, 0.9], [-1.2, 0.91], [-1.9, 0.9], [-2.02, 0.84]],
      bot: [[2.02, 0.42], [1.86, 0.26], [1.2, 0.21], [-1.2, 0.21], [-1.86, 0.27], [-2.02, 0.44]],
      half: [[2.02, 0.8], [1.85, 0.85], [0, 0.86], [-1.85, 0.85], [-2.02, 0.81]],
      bulge: [0, 0], cab: [0.86, 0.4, -0.78, -1.2], roofW: 0.82, hoodW: 0.92, deckW: 0.92, sideF: 0.8, sideR: -1.1, bPillar: -0.2,
      look: "old", bumpers: true, exhaust: [[-0.5, 0.3]], exR: 0.04 },
    // хот-хэтч: короткий и задорный, спойлер на крыше, две полосы
    wasp: { L: 4.12, wR: 0.335, wW: 0.25, axF: 1.32, axR: -1.3, rims: "five", cal: 0xe8302a, paint: "metal",
      top: [[2.06, 0.6], [1.96, 0.76], [1.5, 0.88], [0.78, 0.98], [0.4, 1.18], [0.05, 1.36], [-0.6, 1.4], [-1.28, 1.36], [-1.6, 1.22], [-1.85, 1.08], [-2.0, 0.99], [-2.06, 0.88]],
      belt: [[2.06, 0.58], [1.92, 0.76], [1.32, 0.87], [0.6, 0.9], [-0.6, 0.94], [-1.3, 0.97], [-1.9, 0.94], [-2.06, 0.86]],
      bot: [[2.06, 0.28], [1.88, 0.16], [1.3, 0.14], [-1.3, 0.14], [-1.88, 0.18], [-2.06, 0.32]],
      half: [[2.06, 0.78], [1.82, 0.88], [1.32, 0.9], [0, 0.89], [-1.3, 0.91], [-1.9, 0.89], [-2.06, 0.84]],
      bulge: [0.035, 0.045], cab: [0.78, 0.05, -1.28, -1.85], roofW: 0.74, hoodW: 0.86, deckW: 0.86, sideF: 0.7, sideR: -1.22, bPillar: -0.36,
      look: "hatch", wing: "roof", splitter: true, exhaust: [[0, 0.25]], exR: 0.055 },
    // маслкар: длинный капот, фастбэк, воздухозаборник на капоте, белые полосы, четыре трубы
    bull: { L: 4.78, wR: 0.36, wW: 0.3, axF: 1.52, axR: -1.44, rims: "mesh", cal: 0xf2c230, paint: "metal",
      top: [[2.39, 0.72], [2.28, 0.86], [1.8, 0.91], [1.0, 0.95], [0.78, 0.97], [0.45, 1.15], [0.15, 1.3], [-0.3, 1.33], [-0.95, 1.18], [-1.65, 1.03], [-2.25, 0.99], [-2.39, 0.9]],
      belt: [[2.39, 0.7], [2.25, 0.86], [1.52, 0.91], [0.6, 0.91], [-0.6, 0.94], [-1.44, 0.98], [-2.25, 0.96], [-2.39, 0.88]],
      bot: [[2.39, 0.33], [2.18, 0.18], [1.5, 0.15], [-1.5, 0.15], [-2.18, 0.2], [-2.39, 0.36]],
      half: [[2.39, 0.84], [2.18, 0.95], [1.52, 0.97], [0.2, 0.95], [-1.44, 0.98], [-2.2, 0.96], [-2.39, 0.9]],
      bulge: [0.03, 0.05], cab: [0.78, 0.15, -0.3, -1.05], roofW: 0.68, hoodW: 0.9, deckW: 0.88, sideF: 0.7, sideR: -0.62,
      look: "muscle", stripes: true, scoop: true, wing: "duck", exhaust: [[-0.66, 0.27], [-0.52, 0.27], [0.52, 0.27], [0.66, 0.27]], exR: 0.045 },
    // суперкар с мотором за спиной: низкий клин, кабина сдвинута вперёд, крылья выше капота, боковые воздухозаборники, антикрыло
    arrow: { L: 4.62, wR: 0.355, wW: 0.32, axF: 1.42, axR: -1.32, rims: "turbine", cal: 0xe8302a, paint: "metal",
      top: [[2.31, 0.42], [2.2, 0.54], [1.8, 0.64], [1.3, 0.71], [0.9, 0.8], [0.55, 0.97], [0.2, 1.11], [-0.2, 1.14], [-0.6, 1.1], [-1.1, 0.99], [-1.7, 0.95], [-2.15, 0.93], [-2.31, 0.86]],
      belt: [[2.31, 0.44], [2.18, 0.62], [1.8, 0.8], [1.42, 0.87], [1.05, 0.83], [0.6, 0.79], [0, 0.8], [-0.6, 0.86], [-1.32, 0.95], [-2.0, 0.94], [-2.31, 0.86]],
      bot: [[2.31, 0.22], [2.14, 0.12], [1.6, 0.1], [-1.4, 0.1], [-2.0, 0.13], [-2.31, 0.32]],
      half: [[2.31, 0.84], [2.15, 0.95], [1.42, 0.99], [0.75, 0.95], [-0.3, 0.96], [-1.32, 1.03], [-2.0, 1.01], [-2.31, 0.94]],
      bulge: [0.035, 0.06], cab: [0.9, 0.2, -0.6, -1.12], roofW: 0.6, hoodW: 0.8, deckW: 0.82, sideF: 0.82, sideR: -0.45,
      look: "super", wing: "wing", splitter: true, diffuser: true, louvers: true, exhaust: [[-0.17, 0.38], [0.17, 0.38]], exR: 0.05 },
    // соперник: длинный гоночный GT с ливреей, номером и большим антикрылом
    x: { L: 4.56, wR: 0.35, wW: 0.31, axF: 1.44, axR: -1.38, rims: "split", cal: 0xffd23f, paint: "metal",
      top: [[2.28, 0.52], [2.15, 0.64], [1.6, 0.76], [1.0, 0.84], [0.58, 0.9], [0.25, 1.06], [-0.05, 1.2], [-0.45, 1.23], [-0.85, 1.19], [-1.5, 1.03], [-2.12, 0.96], [-2.28, 0.86]],
      belt: [[2.28, 0.5], [2.12, 0.7], [1.44, 0.86], [0.9, 0.85], [0.3, 0.84], [-0.7, 0.88], [-1.38, 0.95], [-2.1, 0.93], [-2.28, 0.85]],
      bot: [[2.28, 0.24], [2.08, 0.12], [1.4, 0.11], [-1.4, 0.11], [-2.06, 0.14], [-2.28, 0.32]],
      half: [[2.28, 0.78], [2.06, 0.93], [1.44, 0.99], [0.3, 0.95], [-1.38, 1.0], [-2.15, 0.97], [-2.28, 0.9]],
      bulge: [0.035, 0.05], cab: [0.58, -0.05, -0.85, -1.5], roofW: 0.62, hoodW: 0.82, deckW: 0.84, sideF: 0.48, sideR: -0.92,
      look: "gt", livery: true, wing: "gt", splitter: true, diffuser: true, exhaust: [[-0.56, 0.23], [0.56, 0.23]], exR: 0.05 },
    // Мамонт: рамный внедорожник, всё в 1,3 раза крупнее обычной машины; высокий клиренс, багажник с фарами, кенгурятник, шноркель
    mammoth: { L: 4.2, scale: 1.3, wR: 0.42, wW: 0.32, axF: 1.3, axR: -1.3, rims: "five", cal: 0x2a2c30, paint: "metal",
      top: [[2.1, 0.86], [2.04, 0.93], [1.7, 0.95], [1.0, 0.96], [0.72, 0.97], [0.5, 1.14], [0.38, 1.2], [-0.6, 1.2], [-1.72, 1.2], [-2.0, 1.18], [-2.1, 1.08]],
      belt: [[2.1, 0.84], [2.02, 0.9], [1.3, 0.9], [0, 0.88], [-1.3, 0.88], [-2.0, 0.88], [-2.1, 0.85]],
      bot: [[2.1, 0.6], [1.95, 0.5], [1.3, 0.48], [-1.3, 0.48], [-1.95, 0.5], [-2.1, 0.6]],
      half: [[2.1, 0.82], [1.98, 0.87], [1.3, 0.88], [0, 0.88], [-1.3, 0.88], [-1.98, 0.87], [-2.1, 0.84]],
      bulge: [0.08, 0.08], cab: [0.74, 0.4, -1.75, -2.02], roofW: 0.88, hoodW: 0.92, deckW: 0.93, sideF: 0.72, sideR: -1.9, bPillar: -0.42,
      look: "suv", suv: true, exhaust: [[0.62, 0.52]], exR: 0.05 },
    // Призрак: гладкий электрокар — фары полосой, стеклянная крыша, без выхлопных труб; нитро бьёт голубым из-под диффузора
    ghost: { L: 4.7, wR: 0.36, wW: 0.28, axF: 1.48, axR: -1.42, rims: "split", cal: 0x39d3ff, paint: "metal",
      top: [[2.35, 0.5], [2.24, 0.62], [1.8, 0.72], [1.2, 0.8], [0.8, 0.9], [0.4, 1.12], [0, 1.24], [-0.5, 1.26], [-1.0, 1.2], [-1.6, 1.06], [-2.15, 0.98], [-2.35, 0.9]],
      belt: [[2.35, 0.5], [2.2, 0.66], [1.5, 0.82], [0.6, 0.86], [-0.6, 0.88], [-1.42, 0.92], [-2.2, 0.92], [-2.35, 0.88]],
      bot: [[2.35, 0.26], [2.15, 0.15], [1.5, 0.13], [-1.5, 0.13], [-2.15, 0.16], [-2.35, 0.32]],
      half: [[2.35, 0.76], [2.15, 0.9], [1.48, 0.95], [0.3, 0.95], [-1.42, 0.96], [-2.15, 0.92], [-2.35, 0.84]],
      bulge: [0.03, 0.04], cab: [0.85, 0.15, -0.9, -1.85], roofW: 0.66, hoodW: 0.84, deckW: 0.84, sideF: 0.75, sideR: -1.3, bPillar: -0.25, roofBlack: true,
      look: "ev", diffuser: true, exhaust: [[-0.42, 0.34, 1], [0.42, 0.34, 1]], exR: 0.05 },
    // Призрак-X: новая модель Призрака — белый футуристичный клин: низкий нос, длинное покатое стекло, острый хвост,
    // голубая подсветка под днищем, светящиеся полосы по бокам и световые планки спереди и сзади
    ghostx: { L: 4.8, wR: 0.37, wW: 0.3, axF: 1.52, axR: -1.46, rims: "split", cal: 0x39d3ff, paint: "metal", future: true,
      top: [[2.4, 0.44], [2.26, 0.54], [1.8, 0.63], [1.4, 0.7], [1.0, 0.75], [0.6, 0.84], [0.2, 1.0], [-0.2, 1.1], [-0.7, 1.11], [-1.3, 1.02], [-1.9, 0.92], [-2.26, 0.86], [-2.4, 0.83]],
      belt: [[2.4, 0.44], [2.28, 0.6], [2.0, 0.76], [1.52, 0.87], [1.05, 0.83], [0.6, 0.8], [-0.6, 0.82], [-1.46, 0.88], [-2.24, 0.86], [-2.4, 0.82]],
      bot: [[2.4, 0.2], [2.2, 0.11], [1.5, 0.09], [-1.5, 0.09], [-2.2, 0.12], [-2.4, 0.26]],
      half: [[2.4, 0.78], [2.2, 0.93], [1.52, 0.99], [0.3, 0.99], [-1.46, 1.0], [-2.2, 0.97], [-2.4, 0.9]],
      bulge: [0.03, 0.05], cab: [0.8, 0.1, -0.85, -1.9], roofW: 0.62, hoodW: 0.84, deckW: 0.86, sideF: 0.72, sideR: -1.35, bPillar: -0.3, roofBlack: true,
      look: "ev", wing: "v", splitter: true, diffuser: true, exhaust: [[-0.42, 0.3, 1], [0.42, 0.3, 1]], exR: 0.05 },
    // Комета: болид с открытыми колёсами — узкий монокок, боковые понтоны, воздухозаборник над головой, переднее и заднее антикрылья
    comet: { L: 4.9, wR: 0.34, wW: 0.36, axF: 1.65, axR: -1.45, rims: "five", cal: 0xff6a1a, paint: "metal", open: true, wx: 0.8,
      top: [[2.45, 0.22], [2.2, 0.28], [1.6, 0.42], [1.0, 0.55], [0.6, 0.62], [0.35, 0.66], [0.05, 0.64], [-0.25, 0.88], [-0.5, 0.93], [-0.9, 0.8], [-1.5, 0.62], [-2.1, 0.5], [-2.45, 0.45]],
      belt: [[2.45, 0.2], [2.2, 0.26], [1.6, 0.36], [1.0, 0.44], [0.5, 0.48], [0.2, 0.48], [-0.3, 0.54], [-0.9, 0.52], [-1.5, 0.45], [-2.1, 0.4], [-2.45, 0.36]],
      bot: [[2.45, 0.14], [2.2, 0.1], [1.6, 0.08], [-2.0, 0.08], [-2.45, 0.14]],
      half: [[2.45, 0.07], [2.2, 0.12], [1.6, 0.18], [1.0, 0.24], [0.5, 0.28], [0.25, 0.48], [-0.3, 0.52], [-0.9, 0.45], [-1.3, 0.27], [-1.8, 0.2], [-2.2, 0.18], [-2.45, 0.12]],
      bulge: [0, 0], cab: [0.62, 0.38, 0.06, -0.12], roofW: 0.5, hoodW: 0.7, deckW: 0.7, sideF: -9, sideR: -10,
      look: "formula", wing: "gt", diffuser: true, exhaust: [[0, 0.46]], exR: 0.05 }
  };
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
  // ---------- открывающиеся двери: вырезаем из кузова куски краски, стёкол, отделки и наклеек, вешаем на петлю ----------
  // geo.doors — список дверей: side 1 — левая (водитель), −1 — правая; rear — задняя. Для лёгких копий трафика не режем.
  function splitDoors(geo, S, F) {
    if (S.open || GFX.nz) return;
    var zf = S.doors ? S.doors[0] : S.sideF - 0.04, zb = S.doors ? S.doors[1] : S.bPillar !== undefined ? S.bPillar : S.sideR + 0.08, L = [];
    [1, -1].forEach(function (sd) { L.push({ side: sd, rear: false, zF: zf, zR: zb + 0.036 }); if (S.doors && S.doors.length > 2 && !S.van) L.push({ side: sd, rear: true, zF: zb - 0.036, zR: S.doors[2] + 0.02 }); });
    var KEYS = ["paint", "glass", "trim", "inner", "s"], src = {};
    function which(x, y, z, nx) {
      if (Math.abs(nx) < 0.28 || y > F.top(z) - 0.03 || y < F.bot(z) + 0.14) return -1;
      for (var i = 0; i < L.length; i++) if (x * L[i].side > 0 && z < L[i].zF && z > L[i].zR) return i; return -1;
    }
    function build(at, I, uv) { // новая геометрия из выбранных граней
      var map = {}, P = [], N = [], U = [], J = [], n = 0; I.forEach(function (v) { if (map[v] === undefined) { map[v] = n++; P.push(at.p.getX(v), at.p.getY(v), at.p.getZ(v)); N.push(at.n.getX(v), at.n.getY(v), at.n.getZ(v)); if (uv) U.push(at.u.getX(v), at.u.getY(v)); } J.push(map[v]); });
      var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(J); g.userData.keep = true; return g;
    }
    // решаем сразу по четырёхугольнику (две грани подряд), чтобы кромка вышла ровной; наклейки и изнанка идут в том же порядке, что и краска
    function pair(g) { var p = g.attributes.position, n = g.attributes.normal, I = g.index, R = []; for (var t = 0; t < I.count; t += 6) { var x = 0, y = 0, z = 0, nx = 0, m = Math.min(6, I.count - t); for (var j = 0; j < m; j++) { var v = I.getX(t + j); x += p.getX(v); y += p.getY(v); z += p.getZ(v); nx += n.getX(v); } var w = which(x / m, y / m, z / m, nx / m); for (j = 0; j < m; j += 3) R.push(w); } return R; }
    var WH = { paint: pair(geo.paint), glass: pair(geo.glass), trim: pair(geo.trim) }; WH.inner = WH.paint.concat(WH.trim); WH.s = [];
    (function () { var N = geo.paint.attributes.normal, I = geo.paint.index; for (var t = 0; t < I.count; t += 3) { var a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2), nx = N.getX(a) + N.getX(b) + N.getX(c), ny = N.getY(a) + N.getY(b) + N.getY(c), nz = N.getZ(a) + N.getZ(b) + N.getZ(c), l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; if (Math.abs(nx / l) > 0.42) WH.s.push(WH.paint[t / 3]); } })();
    KEYS.forEach(function (k) {
      var g = geo[k]; if (!g) return; var at = { p: g.attributes.position, n: g.attributes.normal, u: g.attributes.uv }, cnt = g.index ? g.index.count : at.p.count, ix = function (i) { return g.index ? g.index.getX(i) : i; }, rest = [], D = L.map(function () { return []; });
      for (var t = 0; t < cnt; t += 3) { var w = WH[k][t / 3]; (w == null || w < 0 ? rest : D[w]).push(ix(t), ix(t + 1), ix(t + 2)); }
      src[k] = { at: at, D: D }; geo[k] = build(at, rest, k === "s");
    });
    geo.doors = L.map(function (d, i) {
      if (src.paint.D[i].length < 60) return null; var o = { side: d.side, rear: d.rear, x: d.side * (F.half(d.zF) - 0.03), z: d.zF - 0.01, g: {} }, E = {}, V = {}, P = [], J = [], n = 0;
      KEYS.forEach(function (k) { if (src[k] && src[k].D[i].length && k !== "inner") o.g[k] = build(src[k].at, src[k].D[i], k === "s"); });
      // толщина двери: контур, изнанка и такой же откос в проёме кузова
      function key(at, v) { var q = Math.round(at.p.getX(v) * 5e3) + "," + Math.round(at.p.getY(v) * 5e3) + "," + Math.round(at.p.getZ(v) * 5e3); if (!V[q]) V[q] = { p: [at.p.getX(v), at.p.getY(v), at.p.getZ(v)], n: [0, 0, 0] }; V[q].n[0] += at.n.getX(v); V[q].n[1] += at.n.getY(v); return q; }
      ["paint", "trim", "glass"].forEach(function (k) { if (!src[k]) return; var I = src[k].D[i], at = src[k].at; for (var t = 0; t < I.length; t += 3) { var q = [key(at, I[t]), key(at, I[t + 1]), key(at, I[t + 2])]; [[0, 1], [1, 2], [2, 0]].forEach(function (e) { var a = q[e[0]], b = q[e[1]], r = b + "|" + a; if (E[r]) delete E[r]; else E[a + "|" + b] = [a, b]; }); } });
      function inn(q, th) { var l = Math.hypot(q.n[0], q.n[1]) || 1; return [q.p[0] - q.n[0] / l * th, q.p[1] - q.n[1] / l * th * 0.4, q.p[2]]; }
      function quad(a, b, th) { var A = V[a], B = V[b], C = inn(B, th), D2 = inn(A, th); [A.p, B.p, C, D2].forEach(function (p) { P.push(p[0], p[1], p[2]); }); J.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
      function done() { var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(J); g.computeVertexNormals(); g.userData.keep = true; P = []; J = []; n = 0; return g; }
      Object.keys(E).forEach(function (r) { quad(E[r][0], E[r][1], 0.09); }); o.jamb = done();
      Object.keys(E).forEach(function (r) { quad(E[r][0], E[r][1], 0.055); }); ["paint", "trim"].forEach(function (k) { var I = src[k].D[i], at = src[k].at; for (var t = 0; t < I.length; t += 3) { [2, 1, 0].forEach(function (e) { var q = inn(V[key(at, I[t + e])], 0.055); P.push(q[0], q[1], q[2]); }); J.push(n, n + 1, n + 2); n += 3; } }); o.back = done(); return o;
    }).filter(Boolean);
  }
  // двери машины: группы на петлях; координаты внутри — как у кузова, чтобы краска и наклейки не сдвинулись
  function hangDoors(geo, S, F, body, mats, paint, sM) {
    if (!geo.doors) return [];
    if (!mats.doorIn) { mats.doorIn = std(0x1b1c20, 0.82, 0.05, { side: THREE.DoubleSide }); mats.doorIn.userData.shared = true; mats.doorPad = std(0x3a3d44, 0.7, 0.1); mats.doorPad.userData.shared = true; }
    return geo.doors.map(function (d) {
      var piv = new THREE.Group(), inn = new THREE.Group(); piv.position.set(d.x, 0, d.z); inn.position.set(-d.x, 0, -d.z); piv.userData.door = true; piv.add(inn); body.add(piv);
      function put(g, m, sh) { if (!g) return; var o = new THREE.Mesh(g, m); o.castShadow = !!sh; o.receiveShadow = !!sh; inn.add(o); }
      put(d.g.paint, paint, true); put(d.g.glass, mats.glass); put(d.g.trim, mats.black); put(d.g.s, sM); put(d.back, mats.doorIn);
      var jb = new THREE.Mesh(d.jamb, mats.doorIn); body.add(jb);
      // подлокотник и ручка изнутри
      var zc = d.z - (d.rear ? 0.36 : 0.5), xb = d.side * (F.half(zc) + F.bulge(zc) * 0.5 - 0.1), yb = F.belt(zc) - 0.2, pad = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.42), mats.doorPad); pad.position.set(xb, yb, zc); inn.add(pad); var hd = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 0.12), mats.chrome); hd.position.set(xb + d.side * 0.01, yb + 0.13, zc + 0.16); inn.add(hd);
      return { piv: piv, inn: inn, side: d.side, rear: d.rear, a: 0, to: 0 };
    });
  }
  var CAR_GEO = {}, SHARED = null;
  // тормозной диск: сверловка по спиралям, следы колодок, тёмный колокол с болтами
  function discTex() {
    if (TEX.disc) return TEX.disc;
    TEX.disc = canvasTex(256, 256, function (g, w) {
      var c = w / 2, gr = g.createRadialGradient(c, c, c * 0.42, c, c, c);
      g.fillStyle = "#222"; g.fillRect(0, 0, w, w);
      gr.addColorStop(0, "#6c6f75"); gr.addColorStop(0.5, "#a7aab0"); gr.addColorStop(1, "#7a7d83"); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c - 1, 0, 7); g.fill();
      for (var r = c * 0.45; r < c; r += 2.2) { g.strokeStyle = "rgba(255,255,255," + (0.02 + 0.05 * Math.random()) + ")"; g.lineWidth = 1; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
      g.fillStyle = "#16171a";
      for (var a = 0; a < 18; a++) for (var k = 0; k < 3; k++) { var an = a / 18 * Math.PI * 2 + k * 0.1, rr = c * (0.6 + k * 0.12); g.beginPath(); g.arc(c + Math.cos(an) * rr, c + Math.sin(an) * rr, 3.4, 0, 7); g.fill(); }
      g.fillStyle = "#2a2c30"; g.beginPath(); g.arc(c, c, c * 0.42, 0, 7); g.fill();
      g.fillStyle = "#0e0e10"; for (var b = 0; b < 5; b++) { var ab = b / 5 * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(ab) * c * 0.25, c + Math.sin(ab) * c * 0.25, 5, 0, 7); g.fill(); }
    });
    return TEX.disc;
  }
  function sharedCarMats() {
    if (SHARED) return SHARED;
    SHARED = {
      // стекло тонированное, но сквозь него видно сиденья и руль
      glass: GFX.hi ? new THREE.MeshPhysicalMaterial({ color: col(0x0b1018), metalness: 0, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.74, envMapIntensity: 1.9 }) : std(0x0a0e14, 0.06, 0.3, { envMapIntensity: 1.6 }),
      black: std(0x0c0d0f, 0.3, 0.3), plastic: std(0x17181b, 0.72, 0), chrome: std(0xeef1f5, 0.07, 1), carbon: std(0x121316, 0.32, 0.5), ti: std(0xa59a8f, 0.22, 1),
      well: std(0x080809, 0.95, 0), wellIn: std(0x0a0a0b, 0.95, 0, { side: THREE.DoubleSide }), cabin: std(0x121316, 0.9, 0, { side: THREE.BackSide }), seat: std(0x1c1d21, 0.82, 0),
      tire: std(0x151517, 0.86, 0, { vertexColors: true }), rim: std(0xd8dbe1, 0.16, 1), rimDark: std(0x24262a, 0.4, 0.85, { side: THREE.DoubleSide }), steel: std(0x4c4f56, 0.45, 0.7), hub: std(0x1a1b1e, 0.45, 0.7),
      disc: std(0xffffff, 0.36, 0.85, { map: discTex() }),
      flame: new THREE.MeshBasicMaterial({ color: col(0x7fd8ff).multiplyScalar(2.4), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
      flameCore: new THREE.MeshBasicMaterial({ color: col(0xffffff).multiplyScalar(3), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }),
      shadow: new THREE.MeshBasicMaterial({ color: 0x000000, map: T("glow"), transparent: true, opacity: 0.62, depthWrite: false })
    };
    Object.keys(SHARED).forEach(function (k) { SHARED[k].userData.shared = true; });
    return SHARED;
  }
  // функция z → y по опорным точкам (сплайн Катмулла–Рома, точки от переда к заду)
  function fnZ(pts) {
    var sm = new THREE.SplineCurve(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); })).getPoints(400).sort(function (a, b) { return a.x - b.x; });
    return function (z) {
      var n = sm.length - 1; if (z <= sm[0].x) return sm[0].y; if (z >= sm[n].x) return sm[n].y;
      var lo = 0, hi = n; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (sm[m].x > z) hi = m; else lo = m; }
      var a = sm[lo], b = sm[hi]; return a.y + (b.y - a.y) * (z - a.x) / Math.max(1e-6, b.x - a.x);
    };
  }
  // центростремительный сплайн Катмулла–Рома: проходит через точки без петель и выбросов на неравных отрезках
  function crPt(p0, p1, p2, p3, t) {
    var d01 = Math.sqrt(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])) || 1e-4, d12 = Math.sqrt(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])) || 1e-4, d23 = Math.sqrt(Math.hypot(p3[0] - p2[0], p3[1] - p2[1])) || 1e-4;
    var t1 = d01, t2 = t1 + d12, t3 = t2 + d23, u = t1 + d12 * t, out = [0, 0];
    for (var k = 0; k < 2; k++) {
      var a1 = (t1 - u) / t1 * p0[k] + u / t1 * p1[k], a2 = (t2 - u) / d12 * p1[k] + (u - t1) / d12 * p2[k], a3 = (t3 - u) / d23 * p2[k] + (u - t2) / d23 * p3[k];
      var b1 = (t2 - u) / t2 * a1 + u / t2 * a2, b2 = (t3 - u) / (t3 - t1) * a2 + (u - t1) / (t3 - t1) * a3;
      out[k] = (t2 - u) / d12 * b1 + (u - t1) / d12 * b2;
    }
    return out;
  }
  // полсечения — 25 точек: 0 низ по центру, 3 порог, 7 самое широкое место, 12 плечо (чёткая линия: рядом точки 10 и 14),
  // 19 край крыши или капота, 24 верх по центру
  var SEG = [3, 4, 3, 2, 2, 5, 5], NH = 24, RING = 48, H_SH = 12, H_UP = 19;
  function halfSection(K) {
    var e = [[-K[1][0], K[1][1]]].concat(K, [[-K[6][0], K[6][1]]]), out = [];
    for (var s = 0; s < SEG.length; s++) for (var j = 0; j < SEG[s]; j++) out.push(crPt(e[s], e[s + 1], e[s + 2], e[s + 3], j / SEG[s]));
    out.push(K[7].slice()); return out;
  }
  function carShape(S) {
    if (S.F) return S.F;
    var F = { top: fnZ(S.top), belt: fnZ(S.belt), bot: fnZ(S.bot), half: fnZ(S.half) }, cab = S.cab;
    var sm = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    // доля «стеклянной» кабины в сечении: 0 — капот или крышка мотора, 1 — крыша
    F.green = function (z) { if (z >= cab[0] || z <= cab[3]) return 0; if (z > cab[1]) return sm((cab[0] - z) / (cab[0] - cab[1])); if (z < cab[2]) return sm((z - cab[3]) / (cab[2] - cab[3])); return 1; };
    // крылья раздуваются над колёсами
    F.bulge = function (z) { return S.bulge[0] * Math.exp(-Math.pow((z - S.axF) / (S.wR * 1.7), 2)) + S.bulge[1] * Math.exp(-Math.pow((z - S.axR) / (S.wR * 1.9), 2)); };
    F.keys = function (z) {
      var yB = F.bot(z), yS = F.belt(z), yT = F.top(z), hw = F.half(z), b = F.bulge(z), g = F.green(z), ow = z > 0 ? S.hoodW : S.deckW;
      var xM = hw + b, yM = yB + (yS - yB) * 0.5, xS = hw * 0.955 + b * 0.55, xU = hw * (ow + (S.roofW - ow) * g), yU = (yS + (yT - yS) * 0.4) * (1 - g) + (yT - 0.035) * g;
      // точки чуть ниже и чуть выше плеча стягивают сплайн: получается острая линия, как у настоящих кузовов
      return [[0, yB], [hw * 0.84, yB], [xM, yM], [xS + (xM - xS) * 0.3, yS - (yS - yM) * 0.16], [xS, yS], [xS - (xS - xU) * 0.12, yS + (yU - yS) * 0.12], [xU, yU], [0, yT]];
    };
    var mx = 0; for (var z = -S.L / 2; z <= S.L / 2; z += 0.05) mx = Math.max(mx, F.half(z) + F.bulge(z));
    // центр колеса по x: шина вровень с крылом
    S.xw = S.wx ? function () { return S.wx; } : function (ax) { return F.half(ax) + F.bulge(ax) - S.wW / 2 - 0.006; };
    S.Wd = 2 * mx; S.F = F; return F;
  }
  // где на развёртке есть кузов: для каждого столбца верхняя и нижняя граница (по ним рисуем фары и решётки)
  function uvMask(geo, W, H) {
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d"), uv = geo.attributes.uv, top = new Int16Array(W), bot = new Int16Array(W), x, y;
    g.fillStyle = "#fff";
    for (var t = 0; t < uv.count; t += 3) { g.beginPath(); for (var k = 0; k < 3; k++) { var u = uv.getX(t + k) * W, v = (1 - uv.getY(t + k)) * H; if (k) g.lineTo(u, v); else g.moveTo(u, v); } g.closePath(); g.fill(); }
    var d = g.getImageData(0, 0, W, H).data;
    for (x = 0; x < W; x++) { top[x] = -1; bot[x] = -1; for (y = 0; y < H; y++) if (d[(y * W + x) * 4 + 3] > 128) { if (top[x] < 0) top[x] = y; bot[x] = y; } }
    // рваные края сглаживаем скользящим средним, чтобы фары и решётки шли ровной линией
    var st = new Int16Array(W), sb = new Int16Array(W), R2 = Math.round(W / 60);
    for (x = 0; x < W; x++) { var at = 0, ab = 0, n = 0; for (var q = -R2; q <= R2; q++) { var xx = x + q; if (xx < 0 || xx >= W || top[xx] < 0) continue; at += top[xx]; ab += bot[xx]; n++; } st[x] = n && top[x] >= 0 ? Math.round(at / n) : top[x]; sb[x] = n && top[x] >= 0 ? Math.round(ab / n) : bot[x]; }
    top = st; bot = sb;
    var near = function (x0) { x0 = Math.max(0, Math.min(W - 1, Math.round(x0))); for (var dd = 0; dd < W; dd++) { if (x0 + dd < W && top[x0 + dd] >= 0) return x0 + dd; if (x0 - dd >= 0 && top[x0 - dd] >= 0) return x0 - dd; } return x0; };
    return { T: function (x0) { return top[near(x0)]; }, B: function (x0) { return bot[near(x0)]; }, has: function (x0, y0) { x0 = Math.round(x0); y0 = Math.round(y0); return x0 >= 0 && y0 >= 0 && x0 < W && y0 < H && d[(y0 * W + x0) * 4 + 3] > 128; } };
  }
  // ---------- рисунки наклеек ----------
  function pathP(g, pts) { g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); }
  function fillP(g, pts, c) { pathP(g, pts); g.fillStyle = c; g.fill(); }
  function lineP(g, pts, c, w) { g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); }
  // сетка решётки внутри контура (в режиме свечения — просто чёрное)
  function meshP(g, pts, emis, cell) {
    fillP(g, pts, emis ? "#000" : "#060607"); if (emis) return;
    // узор плиткой, без clip(): ромбы сетки
    cell = Math.round(cell || 7);
    var tl = document.createElement("canvas"); tl.width = tl.height = cell; var tg = tl.getContext("2d");
    tg.strokeStyle = "#2a2d33"; tg.lineWidth = 1.2; tg.beginPath(); tg.moveTo(0, 0); tg.lineTo(cell, cell); tg.moveTo(cell, 0); tg.lineTo(0, cell); tg.stroke();
    pathP(g, pts); g.fillStyle = g.createPattern(tl, "repeat"); g.fill();
  }
  function ellP(g, x, y, rx, ry, rot, c) { g.beginPath(); g.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), rot || 0, 0, 7); g.fillStyle = c; g.fill(); }
  // полоса вдоль верхней кромки (фара, фонарь): от f0 до f1 (доли ширины от центра), отступ и толщина в начале и в конце
  function edgeBand(M, U, f0, f1, off, th0, th1) {
    var pts = [], n = 12, k, x;
    for (k = 0; k <= n; k++) { x = U(f0 + (f1 - f0) * k / n); pts.push([x, M.T(x) + off]); }
    for (k = n; k >= 0; k--) { x = U(f0 + (f1 - f0) * k / n); pts.push([x, M.T(x) + off + th0 + (th1 - th0) * k / n]); }
    return pts;
  }
  // перёд (kind f) и зад (kind r): развёртка по x и y; emis — карта свечения (только огни)
  function drawEnd(g, W, H, S, M, rear, emis) {
    if (S.city) return cityEnd(g, W, H, S, M, rear, emis);
    var U = function (f) { return W / 2 + f * W; }, Y = function (y) { return (1 - y / (S.H || 1.2)) * H; }, look = S.look, lit = emis ? (rear ? "#ff2a1a" : "#ffffff") : (rear ? "#ff3b2a" : "#f2f6ff"), dark = emis ? "#000" : "#0b0c0f", chrome = emis ? "#000" : "#cfd3da";
    g.clearRect(0, 0, W, H); if (emis) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
    var hgt = function (x) { return M.B(x) - M.T(x); };
    [-1, 1].forEach(function (s) {
      var k, x, pts;
      if (!rear) {
        if (look === "super" || look === "hatch") {
          // фара — узкая щель вдоль кромки, по верху полоса светодиодов, внутри три линзы, ДХО «стрелкой»
          var a = (look === "super" ? 0.16 : 0.2) * s, b = 0.43 * s, th = look === "super" ? 13 : 19;
          if (!emis) fillP(g, edgeBand(M, U, a, b, 2, th, th * 0.55), dark);
          lineP(g, edgeBand(M, U, a, b, 4, 0, 0).slice(0, 13), lit, 2.4);
          x = U(0.29 * s); lineP(g, [[x, M.T(x) + 5], [U(0.35 * s), M.T(U(0.35 * s)) + th - 2]], lit, 2);
          for (k = 0; k < 3; k++) { x = U((a + (b - a) * (0.25 + k * 0.22))); ellP(g, x, M.T(x) + 2 + th * 0.55, 2.6, 2.6, 0, emis ? "#cfd6e0" : "#e8eef8"); }
          // нижние воздухозаборники
          pts = []; var i0 = 0.12 * s, i1 = 0.43 * s, n = 10;
          for (k = 0; k <= n; k++) { x = U(i0 + (i1 - i0) * k / n); pts.push([x, M.B(x) - 5]); }
          for (k = n; k >= 0; k--) { x = U(i0 + (i1 - i0) * k / n); pts.push([x + s * 8 * (1 - k / n), M.B(x) - 5 - hgt(x) * (look === "super" ? 0.5 - 0.12 * k / n : 0.36)]); }
          meshP(g, pts, emis);
          if (look === "hatch") { x = U(0.34 * s); ellP(g, x, M.B(x) - 5 - hgt(x) * 0.18, 5, 5, 0, emis ? "#666" : "#e6ecf5"); }
        } else if (look === "gt") {
          // линза каплей у края, кольцо ДХО
          x = U(0.31 * s); var yy = M.T(x) + 12;
          if (!emis) ellP(g, x, yy, 30, 10, -0.18 * s, dark);
          g.save(); g.translate(x, yy); g.rotate(-0.18 * s); g.beginPath(); g.ellipse(0, 0, 25, 7, 0, 0, 7); g.strokeStyle = lit; g.lineWidth = 2.2; g.stroke(); g.restore();
          ellP(g, x - 8 * s, yy, 4, 4, 0, emis ? "#cfd6e0" : "#eaf0f8"); ellP(g, x + 9 * s, yy, 4, 4, 0, emis ? "#cfd6e0" : "#eaf0f8");
          pts = []; for (k = 0; k <= 8; k++) { x = U((0.3 + 0.13 * k / 8) * s); pts.push([x, M.B(x) - 5]); } for (k = 8; k >= 0; k--) { x = U((0.3 + 0.13 * k / 8) * s); pts.push([x, M.B(x) - 5 - hgt(x) * 0.3]); }
          meshP(g, pts, emis);
        } else if (look === "muscle") {
          // большая решётка во всю ширину, в ней по две круглые фары
          x = U(0.27 * s); var yc = M.T(x) + 18;
          for (k = 0; k < 2; k++) { var xr = U((0.2 + k * 0.12) * s); if (!emis) ellP(g, xr, yc, 13, 13, 0, chrome); ellP(g, xr, yc, 10, 10, 0, emis ? "#ddd" : "#f4f6fb"); if (!emis) ellP(g, xr, yc, 4, 4, 0, "#9aa4b4"); }
        } else if (look === "ev") {
          // световая полоса во всю ширину и узкие фары на концах
          if (!emis) fillP(g, edgeBand(M, U, 0.0, 0.44 * s, 3, 8, 8), dark);
          lineP(g, edgeBand(M, U, 0.0, 0.43 * s, 6, 0, 0).slice(0, 13), lit, 2.2);
          x = U(0.38 * s); ellP(g, x, M.T(x) + 8, 16, 4, 0, emis ? "#fff" : "#f2f6ff");
        } else if (look === "suv") {
          // квадратные фары по краям решётки
          x = U(0.34 * s); var ys = M.T(x) + 10;
          if (!emis) fillP(g, [[x - 24, ys], [x + 24, ys], [x + 24, ys + 26], [x - 24, ys + 26]], chrome);
          fillP(g, [[x - 20, ys + 3], [x + 20, ys + 3], [x + 20, ys + 23], [x - 20, ys + 23]], emis ? "#e8e8e8" : "#f4f6fb");
          if (!emis) ellP(g, x, ys + 13, 7, 7, 0, "#9aa4b4");
        } else if (look === "formula") {
          // у болида нет фар
        } else {
          // старый седан: круглые фары в хромовых кольцах
          x = U(0.36 * s); var yo = M.T(x) + 20;
          if (!emis) ellP(g, x, yo, 17, 17, 0, chrome); ellP(g, x, yo, 13, 13, 0, emis ? "#e8e2c8" : "#f6f1df");
          if (!emis) { ellP(g, x, yo, 5, 5, 0, "#c8c3b2"); ellP(g, x, M.T(x) + 46, 10, 5, 0, "#e8a030"); }
        }
      } else {
        if (look === "super") {
          // тонкие красные светодиоды вдоль кромки и «вилка» на концах, решётка мотора, тёмный диффузор
          if (!emis) fillP(g, edgeBand(M, U, 0.02 * s, 0.46 * s, 2, 11, 8), dark);
          lineP(g, edgeBand(M, U, 0.03 * s, 0.45 * s, 6, 0, 0).slice(0, 13), lit, 3.2);
          x = U(0.42 * s); lineP(g, [[x, M.T(x) + 6], [x - 20 * s, M.T(x) + 17], [x - 5 * s, M.T(x) + 27]], lit, 2.6);
          pts = []; for (k = 0; k <= 8; k++) { x = U((0.08 + 0.24 * k / 8) * s); pts.push([x, M.T(x) + 19]); } for (k = 8; k >= 0; k--) { x = U((0.08 + 0.24 * k / 8) * s); pts.push([x, M.T(x) + 19 + hgt(x) * 0.26]); }
          meshP(g, pts, emis, 5);
        } else if (look === "gt") {
          // по две круглые лампы, как у гоночных GT
          for (k = 0; k < 2; k++) { x = U((0.3 + k * 0.1) * s); var yt = M.T(x) + 13; if (!emis) ellP(g, x, yt, 12, 12, 0, dark); ellP(g, x, yt, 8.5, 8.5, 0, lit); if (!emis) ellP(g, x, yt, 3, 3, 0, "#ff8070"); }
        } else if (look === "muscle") {
          // фонари во всю ширину, по три секции, в хромовой рамке
          if (!emis) fillP(g, edgeBand(M, U, 0.03 * s, 0.45 * s, 14, 24, 24), chrome);
          for (k = 0; k < 3; k++) fillP(g, edgeBand(M, U, (0.05 + k * 0.135) * s, (0.17 + k * 0.135) * s, 17, 18, 18), lit);
        } else if (look === "ev") {
          // фонарь полосой через всю корму
          if (!emis) fillP(g, edgeBand(M, U, 0.0, 0.46 * s, 8, 10, 10), dark);
          fillP(g, edgeBand(M, U, 0.0, 0.45 * s, 10, 5, 5), lit);
        } else if (look === "suv") {
          // высокие фонари на углах
          x = U(0.41 * s); var yv = M.T(x) + 8; fillP(g, [[x - 9, yv], [x + 9, yv], [x + 9, yv + 46], [x - 9, yv + 46]], lit);
        } else if (look === "formula") {
          // огонь «дождевого» фонаря по центру
          if (s > 0) { x = U(0); var yf2 = M.T(x) + 26; fillP(g, [[x - 10, yf2], [x + 10, yf2], [x + 10, yf2 + 10], [x - 10, yf2 + 10]], lit); }
        } else if (look === "hatch") {
          // Г-образные фонари на углах
          fillP(g, edgeBand(M, U, 0.27 * s, 0.45 * s, 12, 20, 20), lit);
          if (!emis) fillP(g, edgeBand(M, U, 0.3 * s, 0.42 * s, 17, 9, 9), "#5a0a08");
        } else {
          x = U(0.36 * s); var yq = M.T(x) + 14;
          fillP(g, [[x - 26, yq], [x + 26, yq], [x + 26, yq + 22], [x - 26, yq + 22]], lit);
          if (!emis) { fillP(g, [[x - 26 * s, yq], [x - 10 * s, yq], [x - 10 * s, yq + 22], [x - 26 * s, yq + 22]], "#f0a020"); fillP(g, [[x + 8 * s, yq + 12], [x + 26 * s, yq + 12], [x + 26 * s, yq + 22], [x + 8 * s, yq + 22]], "#f4f4f0"); }
        }
      }
    });
    if (emis) return;
    var x0, k2, pts2;
    if (!rear) {
      if (look === "super") { pts2 = []; for (k2 = 0; k2 <= 6; k2++) { x0 = U(-0.07 + 0.14 * k2 / 6); pts2.push([x0, M.B(x0) - 5 - hgt(x0) * 0.42]); } for (k2 = 6; k2 >= 0; k2--) { x0 = U(-0.07 + 0.14 * k2 / 6); pts2.push([x0, M.B(x0) - 5 - hgt(x0) * 0.3]); } meshP(g, pts2, false); }
      if (look === "gt" || look === "hatch") { pts2 = []; var w2 = look === "gt" ? 0.2 : 0.15; for (k2 = 0; k2 <= 10; k2++) { x0 = U(-w2 + 2 * w2 * k2 / 10); pts2.push([x0, M.B(x0) - 6]); } for (k2 = 10; k2 >= 0; k2--) { x0 = U(-w2 + 2 * w2 * k2 / 10); pts2.push([x0 + (k2 - 5) * -1.2, M.B(x0) - 6 - hgt(x0) * (look === "gt" ? 0.5 : 0.42)]); } meshP(g, pts2, false, look === "gt" ? 9 : 6); }
      if (look === "muscle") { pts2 = []; for (k2 = 0; k2 <= 14; k2++) { x0 = U(-0.45 + 0.9 * k2 / 14); pts2.push([x0, M.T(x0) + 4]); } for (k2 = 14; k2 >= 0; k2--) { x0 = U(-0.45 + 0.9 * k2 / 14); pts2.push([x0, M.T(x0) + 34]); } g.globalCompositeOperation = "destination-over"; meshP(g, pts2, false, 8); g.globalCompositeOperation = "source-over"; lineP(g, pts2.slice(0, 15), chrome, 2); pts2 = []; for (k2 = 0; k2 <= 10; k2++) { x0 = U(-0.32 + 0.64 * k2 / 10); pts2.push([x0, M.B(x0) - 6]); } for (k2 = 10; k2 >= 0; k2--) { x0 = U(-0.32 + 0.64 * k2 / 10); pts2.push([x0, M.B(x0) - 6 - hgt(x0) * 0.25]); } meshP(g, pts2, false); }
      if (look === "suv") { var sx0 = U(-0.22), sx1 = U(0.22), sy0 = M.T(U(0)) + 8, sy1 = sy0 + 44; fillP(g, [[sx0, sy0], [sx1, sy0], [sx1, sy1], [sx0, sy1]], "#16181b"); for (var sb = 0; sb < 7; sb++) { var sxx = sx0 + (sx1 - sx0) * (sb + 0.5) / 7; fillP(g, [[sxx - 3, sy0 + 4], [sxx + 3, sy0 + 4], [sxx + 3, sy1 - 4], [sxx - 3, sy1 - 4]], "#3a3e44"); } }
      if (look === "old") { var gx0 = U(-0.26), gx1 = U(0.26), gy0 = M.T(U(0)) + 8, gy1 = gy0 + 34; fillP(g, [[gx0, gy0], [gx1, gy0], [gx1, gy1], [gx0, gy1]], chrome); for (var yb = gy0 + 4; yb < gy1 - 2; yb += 6) fillP(g, [[gx0 + 4, yb], [gx1 - 4, yb], [gx1 - 4, yb + 3], [gx0 + 4, yb + 3]], "#141518"); }
      // губа сплиттера по низу
      if (look !== "old") { pts2 = []; for (k2 = 0; k2 <= 16; k2++) { x0 = U(-0.46 + 0.92 * k2 / 16); pts2.push([x0, M.B(x0) - 4]); } for (k2 = 16; k2 >= 0; k2--) { x0 = U(-0.46 + 0.92 * k2 / 16); pts2.push([x0, M.B(x0) + 2]); } fillP(g, pts2, "#08090a"); }
    } else {
      // диффузор с рёбрами по низу и выхлопные отверстия
      pts2 = []; var dw = look === "old" ? 0 : 0.36;
      if (dw) { for (k2 = 0; k2 <= 12; k2++) { x0 = U(-dw + 2 * dw * k2 / 12); pts2.push([x0, M.B(x0) + 2]); } for (k2 = 12; k2 >= 0; k2--) { x0 = U(-dw + 2 * dw * k2 / 12); pts2.push([x0, M.B(x0) - hgt(x0) * (look === "super" || look === "gt" ? 0.34 : 0.22)]); } fillP(g, pts2, "#0a0b0d"); for (k2 = 1; k2 < 6; k2++) { x0 = U(-dw + 2 * dw * k2 / 6); lineP(g, [[x0, M.B(x0)], [x0, M.B(x0) - hgt(x0) * 0.3]], "#24262b", 2); } }
      S.exhaust.forEach(function (e) { if (e[2]) return; var ex = U(e[0] / S.Wd), ey = Y(e[1]); ellP(g, ex, ey, S.exR / S.Wd * W * 1.35, S.exR / (S.H || 1.2) * H * 1.35, 0, "#050505"); });
      if (look === "hatch") lineP(g, [[U(-0.2), M.T(U(0)) + 40], [U(0.2), M.T(U(0)) + 40]], "#121315", 2);
    }
  }
  // бока (kind s): развёртка по z и y, перёд справа. Щели дверей, ручка, порог, воздухозаборники, ливрея, ржавчина
  function drawSide(g, W, H, S, M) {
    if (S.city) return citySide(g, W, H, S, M);
    var Z = function (z) { return (z / S.L + 0.5) * W; }, Y = function (y) { return (1 - y / (S.H || 1.2)) * H; }, F = S.F, k, x, pts;
    g.clearRect(0, 0, W, H);
    if (S.look === "old") {
      // серая дверь от другой машины и ржавчина
      var d0 = Z(S.bPillar + 0.02), d1 = Z(S.sideF - 0.04); pts = []; for (k = 0; k <= 10; k++) { x = d0 + (d1 - d0) * k / 10; pts.push([x, M.T(x) + 3]); } for (k = 10; k >= 0; k--) { x = d0 + (d1 - d0) * k / 10; pts.push([x, M.B(x) - 12]); }
      fillP(g, pts, "#8a8c90");
      var R = PRNG(5); for (k = 0; k < 40; k++) { x = Z(-1.9 + 3.8 * R()); var yy = M.B(x) - 6 - R() * 40; if (M.has(x, yy)) ellP(g, x, yy, 3 + R() * 9, 2 + R() * 5, R() * 3, "rgba(" + (90 + R() * 30 | 0) + "," + (48 + R() * 16 | 0) + ",24," + (0.55 + 0.4 * R()) + ")"); }
      lineP(g, [[Z(-1.95), Y(0.62)], [Z(1.95), Y(0.62)]], "#d8dce2", 2.2);
    }
    // порог: тёмная полоса по низу между арками
    pts = []; for (k = 0; k <= 60; k++) { x = W * k / 60; pts.push([x, M.B(x) + 2]); } for (k = 60; k >= 0; k--) { x = W * k / 60; pts.push([x, M.B(x) - (S.look === "old" ? 5 : 11)]); }
    fillP(g, pts, S.look === "old" ? "#2a2b2e" : "#0a0b0d");
    if (S.look === "formula") {
      // номер на понтоне и полоса вдоль монокока
      ellP(g, Z(-0.35), Y(0.4), 24, 24, 0, "#f6f6f2"); g.fillStyle = "#121216"; g.font = "900 36px 'Barlow Condensed', Arial Narrow, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("7", Z(-0.35), Y(0.4) + 2);
      pts = []; for (k = 0; k <= 40; k++) { x = W * k / 40; pts.push([x, M.T(x) + 6]); } for (k = 40; k >= 0; k--) { x = W * k / 40; pts.push([x, M.T(x) + 12]); } fillP(g, pts, "#121216");
      return;
    }
    // двери: передняя щель, задняя (или стойка B), ручка
    var zf = S.sideF - 0.04, zr = S.bPillar !== undefined ? S.bPillar : S.sideR + 0.08, gap = "rgba(5,5,6,0.95)";
    [zf, zr].concat(S.look === "old" ? [S.sideR + 0.06] : []).forEach(function (zz) { x = Z(zz); lineP(g, [[x + 3, M.T(x) + 4], [x - 2, M.B(x) - 12]], gap, 1.6); });
    x = Z(zr + 0.14); fillP(g, [[x, Y(F.belt(zr) - 0.1)], [x + 18, Y(F.belt(zr) - 0.1)], [x + 18, Y(F.belt(zr) - 0.12)], [x, Y(F.belt(zr) - 0.12)]], S.look === "old" ? "#e0e4ea" : "#0c0c0e");
    if (S.look === "super") {
      // большой воздухозаборник перед задним колесом
      var z0 = S.axR + S.wR + 0.1, z1 = S.sideR + 0.1, yb0 = F.bot(z0) + 0.22, ytop = F.belt(z1) - 0.04;
      pts = [];
      for (k = 0; k <= 10; k++) { var t = k / 10; pts.push([Z(z0 + (z1 - z0) * t), Y(yb0 + (ytop - yb0) * Math.pow(t, 0.7))]); }
      for (k = 10; k >= 0; k--) { var t2 = k / 10; pts.push([Z(z0 - 0.04 + (z1 - 0.3 - z0 + 0.04) * t2), Y(yb0 + 0.12 + (ytop - yb0 - 0.1) * Math.pow(t2, 1.6))]); }
      meshP(g, pts, false, 6);
    }
    if (S.look === "gt") {
      // жабры за передним колесом и ливрея с номером
      for (k = 0; k < 3; k++) { x = Z(S.axF - S.wR - 0.14 - k * 0.07); lineP(g, [[x, Y(0.42)], [x - 10, Y(0.64)]], "#08090a", 4); }
      var zc = (S.sideF + S.sideR) / 2 - 0.05, cxn = Z(zc), cyn = Y(0.56);
      pts = []; for (k = 0; k <= 40; k++) { x = W * k / 40; pts.push([x, Y(0.39 + 0.12 * (k / 40))]); } for (k = 40; k >= 0; k--) { x = W * k / 40; pts.push([x, Y(0.33 + 0.12 * (k / 40))]); }
      fillP(g, pts, "#ffd23f");
      ellP(g, cxn, cyn, 30, 30, 0, "#f6f6f2"); g.fillStyle = "#121216"; g.font = "900 46px 'Barlow Condensed', Arial Narrow, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("8", cxn, cyn + 2);
    }
    if (S.look === "hatch") lineP(g, [[Z(-1.8), Y(0.36)], [Z(1.7), Y(0.43)]], "#101113", 3);
    if (S.look === "muscle") { pts = [[Z(S.axR + S.wR + 0.1), Y(0.48)], [Z(S.axR + S.wR + 0.42), Y(0.55)], [Z(S.axR + S.wR + 0.42), Y(0.6)], [Z(S.axR + S.wR + 0.1), Y(0.58)]]; meshP(g, pts, false, 5); }
  }
  // верх (kind t): развёртка по x и z, перёд сверху. Полосы, жалюзи на крышке мотора, вентиляция капота, ливрея
  function drawTop(g, W, H, S) {
    if (S.city) return cityTop(g, W, H, S);
    var X = function (x) { return (x / S.Wd + 0.5) * W; }, Z = function (z) { return (1 - (z / S.L + 0.5)) * H; }, k;
    g.clearRect(0, 0, W, H);
    if (S.stripes) [-1, 1].forEach(function (s) { fillP(g, [[X(0.07 * s), 0], [X(0.23 * s), 0], [X(0.23 * s), H], [X(0.07 * s), H]], "#f4f4f2"); });
    if (S.look === "hatch") [-1, 1].forEach(function (s) { fillP(g, [[X(0.06 * s), 0], [X(0.14 * s), 0], [X(0.14 * s), H], [X(0.06 * s), H]], "#121315"); });
    if (S.livery) { fillP(g, [[X(-0.13), 0], [X(0.13), 0], [X(0.13), H], [X(-0.13), H]], "#ffd23f"); [-1, 1].forEach(function (s) { fillP(g, [[X(0.15 * s), 0], [X(0.17 * s), 0], [X(0.17 * s), H], [X(0.15 * s), H]], "#121216"); }); }
    if (S.louvers) for (k = 0; k < 9; k++) { var zz = -1.25 - k * 0.085; fillP(g, [[X(-0.42), Z(zz)], [X(0.42), Z(zz)], [X(0.42), Z(zz - 0.04)], [X(-0.42), Z(zz - 0.04)]], "#070708"); }
    if (S.look === "super" || S.look === "gt") [-1, 1].forEach(function (s) { var z0 = S.cab[0] + 0.25, z1 = z0 + 0.32; fillP(g, [[X(0.12 * s), Z(z1)], [X(0.3 * s), Z(z1 - 0.06)], [X(0.32 * s), Z(z0)], [X(0.14 * s), Z(z0 + 0.04)]], "#060607"); });
    if (S.look === "old") { var R = PRNG(9); for (k = 0; k < 22; k++) ellP(g, W * R(), H * R(), 3 + R() * 8, 2 + R() * 6, R() * 3, "rgba(" + (96 + R() * 30 | 0) + ",52,26," + (0.5 + 0.4 * R()) + ")"); }
  }
  // ---------- кузов: оболочка, арки, стёкла, наклейки ----------
  function carBody(id) {
    if (CAR_GEO[id]) return CAR_GEO[id];
    var S = CAR_STYLE[id], F = carShape(S), L = S.L, Wd = S.Wd, NZ = Math.round(L / (GFX.hi ? 0.035 : GFX.nz || 0.07)), NR = 3, RR = S.look === "old" ? 0.04 : 0.055, i, j, r;
    var rings = [], zs = [], main = [];
    var ringAt = function (z) { var h = halfSection(F.keys(z)), ring = []; for (var q = 0; q < RING; q++) { var p = q <= NH ? h[q] : h[RING - q]; ring.push([q <= NH ? p[0] : -p[0], p[1]]); } return ring; };
    var mid = function (ring) { var cx = 0, cy = 0; ring.forEach(function (p) { cx += p[0]; cy += p[1]; }); return [cx / ring.length, cy / ring.length]; };
    // торцы скругляем: несколько колец, сжатых к середине на радиус скругления
    var shrink = function (ring, off) { var c = mid(ring); return ring.map(function (p) { var dx = p[0] - c[0], dy = p[1] - c[1], d = Math.sqrt(dx * dx + dy * dy) || 1, k = Math.max(0.04, 1 - off / d); return [c[0] + dx * k, c[1] + dy * k]; }); };
    var rF = ringAt(L / 2), rB = ringAt(-L / 2);
    for (j = NR; j >= 1; j--) { var ph = j / NR * 1.35; rings.push(shrink(rF, RR * (1 - Math.cos(ph)) * 2.2)); zs.push(L / 2 + RR * Math.sin(ph)); main.push(0); }
    for (i = 0; i <= NZ; i++) { var z = L / 2 - i * L / NZ; rings.push(ringAt(z)); zs.push(z); main.push(1); }
    for (j = 1; j <= NR; j++) { var ph2 = j / NR * 1.35; rings.push(shrink(rB, RR * (1 - Math.cos(ph2)) * 2.2)); zs.push(-L / 2 - RR * Math.sin(ph2)); main.push(0); }
    var nRing = rings.length;
    var pos = new Float32Array((nRing * RING + 2) * 3), cF = nRing * RING, cB = cF + 1;
    for (i = 0; i < nRing; i++) for (r = 0; r < RING; r++) { var o = (i * RING + r) * 3; pos[o] = rings[i][r][0]; pos[o + 1] = rings[i][r][1]; pos[o + 2] = zs[i]; }
    var m0 = mid(rings[0]), m1 = mid(rings[nRing - 1]);
    pos.set([m0[0], m0[1], zs[0] + 0.01], cF * 3); pos.set([m1[0], m1[1], zs[nRing - 1] - 0.01], cB * 3);
    // группы граней: 0 краска, 1 стекло, 2 чёрная отделка (рамки, стойки)
    var G = [[], [], []], cab = S.cab;
    var groupOf = function (q, p) {
      if (!main[q] || !main[q + 1]) return 0;
      var h = p < NH ? p : RING - 1 - p, zm = (zs[q] + zs[q + 1]) / 2, gr = F.green(zm);
      if (gr > 0.3 && zm < S.sideF && zm > S.sideR) {
        if (h > H_SH + 2 && h < H_UP) return S.bPillar !== undefined && Math.abs(zm - S.bPillar) < 0.035 ? 2 : 1;
        if (h === H_SH + 2) return 2;
      }
      if (gr > 0.02 && h >= H_UP) {
        if (h === H_UP) return 2;
        if (zm > cab[1] && zm < cab[0] - 0.03) return 1;
        if (zm < cab[2] && zm > cab[3] + 0.03) return 1;
        return S.roofBlack ? 2 : 0;
      }
      return 0;
    };
    for (i = 0; i < nRing - 1; i++) for (r = 0; r < RING; r++) { var a = i * RING + r, b = a + RING, c = i * RING + (r + 1) % RING, d = c + RING; G[groupOf(i, r)].push(a, b, c, c, b, d); }
    var lb = (nRing - 1) * RING;
    for (r = 0; r < RING; r++) { G[0].push(cF, r, (r + 1) % RING); G[0].push(cB, lb + (r + 1) % RING, lb + r); }
    // каждая группа — своя геометрия: на границах стекла и арок остаются чёткие кромки
    var mk = function (idx) {
      var map = {}, P = [], I = [], n = 0;
      idx.forEach(function (v) { if (map[v] === undefined) { map[v] = n++; P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); } I.push(map[v]); });
      var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.keep = true; return g;
    };
    var geo = { paint: mk(G[0]), glass: mk(G[1]), trim: mk(G[2]) };
    if (GFX.hi) {
      // изнанка кузова для салона: сквозь стёкла видно тёмные стенки, сиденья и руль, а не дыру
      var ig = mk(G[0].concat(G[2])), ip = ig.attributes.position, inn = ig.attributes.normal;
      for (var v = 0; v < ip.count; v++) ip.setXYZ(v, ip.getX(v) - inn.getX(v) * 0.014, ip.getY(v) - inn.getY(v) * 0.014, ip.getZ(v) - inn.getZ(v) * 0.014);
      geo.inner = ig;
    }
    // наклейки: копии граней краски чуть над кузовом с плоской развёрткой
    var dec = function (test, uvf, off) {
      var g = geo.paint, P = g.attributes.position, N = g.attributes.normal, I = g.index, pp = [], nn = [], uu = [];
      for (var t = 0; t < I.count; t += 3) {
        var ia = I.getX(t), ib = I.getX(t + 1), ic = I.getX(t + 2);
        var nx = N.getX(ia) + N.getX(ib) + N.getX(ic), ny = N.getY(ia) + N.getY(ib) + N.getY(ic), nz = N.getZ(ia) + N.getZ(ib) + N.getZ(ic), l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        if (!test(nx / l, ny / l, nz / l, (P.getX(ia) + P.getX(ib) + P.getX(ic)) / 3, (P.getY(ia) + P.getY(ib) + P.getY(ic)) / 3, (P.getZ(ia) + P.getZ(ib) + P.getZ(ic)) / 3)) continue;
        [ia, ib, ic].forEach(function (w) {
          var x = P.getX(w), y = P.getY(w), zz = P.getZ(w), q = uvf(x, y, zz);
          pp.push(x + N.getX(w) * off, y + N.getY(w) * off, zz + N.getZ(w) * off); nn.push(N.getX(w), N.getY(w), N.getZ(w)); uu.push(q[0], q[1]);
        });
      }
      var dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3)); dg.setAttribute("normal", new THREE.Float32BufferAttribute(nn, 3)); dg.setAttribute("uv", new THREE.Float32BufferAttribute(uu, 2)); dg.userData.keep = true; return dg;
    };
    var endUV = function (x, y) { return [x / Wd + 0.5, y / (S.H || 1.2)]; };
    // рисуем по строгой маске (только то, что смотрит вперёд), а сетку наклейки берём с запасом — элементы у края не обрезаются
    var fStrict = dec(function (nx, ny, nz, x, y, zz) { return nz > 0.32 && zz > L / 2 - 0.55; }, endUV, 0), rStrict = dec(function (nx, ny, nz, x, y, zz) { return nz < -0.32 && zz < -L / 2 + 0.55; }, endUV, 0);
    geo.f = dec(function (nx, ny, nz, x, y, zz) { return nz > 0.12 && zz > L / 2 - 0.8; }, endUV, 0.004);
    geo.r = dec(function (nx, ny, nz, x, y, zz) { return nz < -0.12 && zz < -L / 2 + 0.8; }, endUV, 0.004);
    geo.s = dec(function (nx) { return Math.abs(nx) > 0.42; }, function (x, y, zz) { return [zz / L + 0.5, y / (S.H || 1.2)]; }, 0.003);
    geo.t = dec(function (nx, ny) { return ny > 0.42; }, function (x, y, zz) { return [x / Wd + 0.5, zz / L + 0.5]; }, 0.005);
    var mF = uvMask(fStrict, 512, 256), mR = uvMask(rStrict, 512, 256), mS = uvMask(geo.s, 1024, 256); fStrict.dispose(); rStrict.dispose();
    geo.tex = {
      f: canvasTex(512, 256, function (g, w, h) { drawEnd(g, w, h, S, mF, false, false); }), fe: canvasTex(512, 256, function (g, w, h) { drawEnd(g, w, h, S, mF, false, true); }),
      r: canvasTex(512, 256, function (g, w, h) { drawEnd(g, w, h, S, mR, true, false); }), re: canvasTex(512, 256, function (g, w, h) { drawEnd(g, w, h, S, mR, true, true); }),
      s: canvasTex(1024, 256, function (g, w, h) { drawSide(g, w, h, S, mS); }), t: canvasTex(256, 512, function (g, w, h) { drawTop(g, w, h, S); })
    };
    Object.keys(geo.tex).forEach(function (k) { TEX["car_" + id + "_" + k] = geo.tex[k]; });
    // где фары: для ореола ночью
    var hx = S.look === "muscle" ? 0.27 : S.look === "old" ? 0.36 : 0.3;
    geo.head = [hx * Wd, (1 - (mF.T(256 + hx * 512) + 12) / 256) * (S.H || 1.2)];
    if (S.city) geo.head = [(S.lampX[0] + S.lampX[1]) / 2, S.lampY];
    splitDoors(geo, S, F);
    CAR_GEO[id] = geo; return geo;
  }
  // ---------- колёса: низкий профиль, диски с вогнутыми спицами, сверлёные диски и цветные суппорты ----------
  var WHEEL_GEO = {};
  function wheelGeo(r, w) {
    var key = r + "_" + w; if (WHEEL_GEO[key]) return WHEEL_GEO[key];
    var rimR = r * 0.74, seg = GFX.hi ? 32 : 18, pts = [[rimR, -w / 2], [r - 0.035, -w / 2], [r - 0.008, -w / 2 + 0.035], [r, -w / 2 + 0.06], [r, w / 2 - 0.06], [r - 0.008, w / 2 - 0.035], [r - 0.035, w / 2], [rimR, w / 2]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    // шина и внутренняя часть обода одним куском: обод вывернут лицом внутрь, его видно сквозь спицы
    var barrel = new THREE.CylinderGeometry(rimR * 0.98, rimR * 0.98, w * 0.86, seg, 1, true); barrel.rotateZ(Math.PI / 2);
    var bi = barrel.index.array; for (var q = 0; q < bi.length; q += 3) { var tmp = bi[q + 1]; bi[q + 1] = bi[q + 2]; bi[q + 2] = tmp; }
    var bn = barrel.attributes.normal; for (q = 0; q < bn.count; q++) bn.setXYZ(q, -bn.getX(q), -bn.getY(q), -bn.getZ(q));
    var tire = mergeGeo([{ g: new THREE.LatheGeometry(pts, seg).rotateZ(Math.PI / 2), c: 0xffffff }, { g: barrel, c: 0x707070 }]);
    var disc = new THREE.CircleGeometry(rimR * 0.82, seg); disc.rotateY(Math.PI / 2);
    WHEEL_GEO[key] = { tire: tire, disc: disc, rimR: rimR };
    [tire, disc].forEach(function (g) { g.userData.keep = true; });
    return WHEEL_GEO[key];
  }
  // лицевая часть диска: спицы сужаются к ободу и уходят назад от ступицы (вогнутый диск)
  function rimFace(style, rimR) {
    var key = "face_" + style + "_" + rimR; if (WHEEL_GEO[key]) return WHEEL_GEO[key];
    var parts = [], spoke = function (ang, wid0, wid1, twist) {
      var g = new THREE.BoxGeometry(0.03, 1, 1, 1, 4, 1), a = g.attributes.position;
      for (var k = 0; k < a.count; k++) { var t = a.getY(k) + 0.5, rr = rimR * (0.2 + 0.76 * t); a.setXYZ(k, a.getX(k) - 0.026 * (1 - t) + 0.012, rr, a.getZ(k) * (wid0 + (wid1 - wid0) * t) + (twist || 0) * t * rimR * 0.3); }
      g.computeVertexNormals(); parts.push({ g: g, m: new THREE.Matrix4().makeRotationX(ang), c: 0xffffff });
    };
    var k;
    if (style === "five") for (k = 0; k < 5; k++) spoke(k / 5 * Math.PI * 2, 0.075, 0.055);
    else if (style === "split") for (k = 0; k < 5; k++) { spoke(k / 5 * Math.PI * 2 - 0.13, 0.04, 0.03); spoke(k / 5 * Math.PI * 2 + 0.13, 0.04, 0.03); }
    else if (style === "mesh") { for (k = 0; k < 10; k++) { spoke(k / 10 * Math.PI * 2, 0.03, 0.02, 0.25); spoke(k / 10 * Math.PI * 2, 0.03, 0.02, -0.25); } }
    else if (style === "turbine") for (k = 0; k < 12; k++) spoke(k / 12 * Math.PI * 2, 0.045, 0.03, 0.6);
    if (style === "steel") { var plate = new THREE.CylinderGeometry(rimR * 0.92, rimR * 0.92, 0.03, 24); plate.rotateZ(Math.PI / 2); parts.push({ g: plate, c: 0xffffff }); }
    var hub = new THREE.CylinderGeometry(rimR * 0.22, rimR * 0.24, 0.06, 18); hub.rotateZ(Math.PI / 2); hub.translate(-0.008, 0, 0); parts.push({ g: hub, c: 0xffffff });
    // бортик обода и центральная гайка — в том же куске
    var lip = new THREE.TorusGeometry(rimR * 0.985, 0.016, 6, 32); lip.rotateY(Math.PI / 2); lip.translate(0.03, 0, 0); parts.push({ g: lip, c: 0xffffff });
    var nut = new THREE.CylinderGeometry(rimR * 0.09, rimR * 0.09, 0.05, 6); nut.rotateZ(Math.PI / 2); nut.translate(0.02, 0, 0); parts.push({ g: nut, c: 0x555555 });
    WHEEL_GEO[key] = mergeGeo(parts); WHEEL_GEO[key].userData.keep = true; return WHEEL_GEO[key];
  }
  function makeWheel(S, side, front, mats, calM) {
    var pivot = new THREE.Group(), spin = new THREE.Group(); pivot.add(spin);
    var wg = wheelGeo(S.wR, S.wW), steel = S.rims === "steel";
    var tire = new THREE.Mesh(wg.tire, mats.tire); tire.castShadow = true; spin.add(tire);
    var face = new THREE.Mesh(rimFace(S.rims, wg.rimR), steel ? mats.steel : mats.rim); face.position.x = side * S.wW * 0.3; face.scale.x = side; spin.add(face);
    if (!steel) {
      var disc = new THREE.Mesh(wg.disc, mats.disc); disc.position.x = side * S.wW * 0.02; disc.scale.x = side; spin.add(disc);
      // суппорт не вращается: висит на поворотном кулаке сверху-сзади
      var cal = new THREE.Mesh(new THREE.BoxGeometry(0.08, wg.rimR * 0.36, wg.rimR * 0.62), calM); cal.position.set(side * S.wW * 0.08, wg.rimR * 0.52, front ? -wg.rimR * 0.3 : wg.rimR * 0.3); cal.rotation.x = front ? -0.5 : 0.5; pivot.add(cal);
    }
    return { pivot: pivot, spin: spin };
  }
  // ---------- Эстрипер: спортивный мотоцикл с гонщиком ----------
  // Обтекатели — профили сбоку, вытянутые по ширине со скруглёнными кромками, потом сужены к носу и хвосту.
  // Мотоцикл наклоняется в поворотах (угол по боковому ускорению), на нитро привстаёт на заднее колесо.
  // Если врезаться — гонщик вылетает из седла, мотоцикл скользит на боку, через пару секунд всё возвращается на трассу.
  function sideSlab(pts, width, bevel, warp) {
    var sh = new THREE.Shape(); pts.forEach(function (p, i) { if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); });
    var d = Math.max(0.01, width - 2 * bevel), g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 4, curveSegments: 8 });
    var a = g.attributes.position;
    // профиль лежит в плоскости (z, y), ширина — по x; зеркалим так, чтобы грани остались лицом наружу
    for (var i = 0; i < a.count; i++) {
      var u = a.getX(i), v = a.getY(i), w = d / 2 - a.getZ(i);
      a.setXYZ(i, w * (warp ? warp(u, v) : 1), v, u);
    }
    g.computeVertexNormals(); smoothNormals(g, 0.6); return g;
  }
  // сглаживание: в вершинах с одной позицией усредняем нормали граней, если угол между ними меньше порога (кромки остаются чёткими)
  function smoothNormals(g, cosLim) {
    var P = g.attributes.position, N = g.attributes.normal, map = {}, i, k;
    for (i = 0; i < P.count; i++) { k = Math.round(P.getX(i) * 1e4) + "_" + Math.round(P.getY(i) * 1e4) + "_" + Math.round(P.getZ(i) * 1e4); (map[k] = map[k] || []).push(i); }
    var out = new Float32Array(N.count * 3);
    Object.keys(map).forEach(function (key) {
      var L = map[key];
      L.forEach(function (a) {
        var ax = N.getX(a), ay = N.getY(a), az = N.getZ(a), sx = 0, sy = 0, sz = 0;
        L.forEach(function (b) { var bx = N.getX(b), by = N.getY(b), bz = N.getZ(b); if (ax * bx + ay * by + az * bz > cosLim) { sx += bx; sy += by; sz += bz; } });
        var l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1; out[a * 3] = sx / l; out[a * 3 + 1] = sy / l; out[a * 3 + 2] = sz / l;
      });
    });
    g.setAttribute("normal", new THREE.Float32BufferAttribute(out, 3));
  }
  function limb(a, b, r0, r1, m, parent, seg) {
    var A = new THREE.Vector3().fromArray(a), B = new THREE.Vector3().fromArray(b), len = A.distanceTo(B);
    var o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg || 10), m);
    o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); o.castShadow = true; parent.add(o);
    var j = new THREE.Mesh(new THREE.SphereGeometry(r1, seg || 10, 8), m); j.position.copy(B); j.castShadow = true; parent.add(j);
    return o;
  }
  var RIDER = { glb: null, wait: [], loading: false };
  function riderModel(cb) {
    if (RIDER.glb) { cb(RIDER.glb); return; }
    RIDER.wait.push(cb);
    if (RIDER.loading || !THREE.GLTFLoader) return;
    RIDER.loading = true;
    // на быстрой графике — облегчённая причёска, на высокой — все пряди, как в Лиге Улиц
    new THREE.GLTFLoader().load(GFX.hi ? "models/virus_rider.glb" : "models/virus_rider_lite.glb", function (g) {
      g.scene.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.geometry.userData.keep = true; o.material.userData.shared = true; if (o.material.map) o.material.map.anisotropy = 4; } });
      RIDER.glb = g.scene; RIDER.wait.splice(0).forEach(function (f) { f(g.scene); });
    }, undefined, function () { RIDER.loading = false; RIDER.wait = []; });
  }
  function makeBike(model) {
    var mats = sharedCarMats(), hi = GFX.hi;
    var pc = new THREE.Color(model.color), hsl = {}; pc.getHSL(hsl); pc.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), hsl.l * 0.85); var pcol = pc.getHex();
    var paint = hi ? new THREE.MeshPhysicalMaterial({ color: col(pcol), metalness: 0.35, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 }) : std(pcol, 0.3, 0.4, { envMapIntensity: 1.2 });
    var S = { L: 2.1, Wd: 0.72, wR: 0.31, wW: 0.18, axF: 0.72, axR: -0.7, exhaust: [], bike: true };
    // root → наклон (body) → точка опоры заднего колеса (для вилли) → всё остальное
    var root = new THREE.Group(), body = new THREE.Group(), piv = new THREE.Group(), inner = new THREE.Group(), frame = new THREE.Group();
    root.add(body); body.add(piv); piv.position.z = S.axR; piv.add(inner); inner.position.z = -S.axR; inner.add(frame);
    function part(g, m, x, y, z, parent, sh) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); if (sh !== false) o.castShadow = true; (parent || frame).add(o); return o; }
    var dark = std(0x141519, 0.55, 0.35), alu = std(0x9ea3ab, 0.3, 0.9), tireM = std(0x141416, 0.85, 0), suit = std(0x1a1a20, 0.62, 0.05), suitHi = std(0xd8d8de, 0.5, 0.05);
    var sm = function (t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
    // нос: сужается к фаре и кверху
    part(sideSlab([[1.0, 0.6], [1.04, 0.72], [0.96, 0.88], [0.74, 0.98], [0.52, 0.96], [0.4, 0.8], [0.34, 0.54], [0.48, 0.4], [0.74, 0.42], [0.92, 0.5]], 0.46, 0.06,
      function (z, y) { return (0.42 + 0.58 * sm((1.06 - z) / 0.42)) * (1 - 0.35 * sm((y - 0.8) / 0.2)); }), paint);
    // бак, седло и хвост одним куском
    part(sideSlab([[0.48, 0.92], [0.3, 1.02], [0.05, 1.0], [-0.12, 0.88], [-0.55, 0.88], [-0.8, 0.98], [-1.0, 1.04], [-1.06, 0.98], [-0.95, 0.88], [-0.62, 0.7], [-0.3, 0.56], [0.05, 0.52], [0.38, 0.6]], 0.4, 0.07,
      function (z, y) { return z < -0.4 ? 0.35 + 0.65 * sm((z + 1.06) / 0.66) * 0.9 + 0.1 * sm((z + 0.4) / 0.2) : 1; }), paint);
    // седло
    part(sideSlab([[-0.1, 0.9], [-0.56, 0.9], [-0.6, 0.94], [-0.14, 0.95]], 0.3, 0.03, function (z) { return z < -0.45 ? 0.8 : 1; }), mats.seat);
    // нижний обтекатель с решёткой и двигатель за ним
    part(sideSlab([[0.46, 0.44], [0.36, 0.22], [0.0, 0.18], [-0.2, 0.24], [-0.26, 0.42], [0.1, 0.5]], 0.42, 0.05, function (z, y) { return 0.75 + 0.25 * sm((y - 0.18) / 0.2); }), paint);
    part(new THREE.BoxGeometry(0.34, 0.26, 0.4), dark, 0, 0.5, 0.05);
    [-1, 1].forEach(function (sd) { part(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 18), alu, sd * 0.2, 0.42, 0.02).rotation.z = Math.PI / 2; });
    // ветровое стекло
    part(sideSlab([[0.95, 0.9], [0.66, 1.12], [0.55, 1.11], [0.74, 0.97]], 0.32, 0.015, function (z) { return 0.6 + 0.4 * sm((1.0 - z) / 0.35); }), mats.glass, 0, 0, 0, frame, false);
    // рама к рулю, клипоны, зеркала
    [-1, 1].forEach(function (sd) {
      limb([sd * 0.09, 0.96, 0.5], [sd * 0.24, 0.94, 0.46], 0.016, 0.016, dark, frame, 8);
      part(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 10), dark, sd * 0.28, 0.94, 0.45).rotation.z = Math.PI / 2;
      limb([sd * 0.17, 0.96, 0.74], [sd * 0.27, 1.04, 0.7], 0.008, 0.008, dark, frame, 6);
      var mr = part(new THREE.SphereGeometry(1, 12, 8), paint, sd * 0.3, 1.05, 0.7); mr.scale.set(0.06, 0.035, 0.05);
    });
    // маятник и подножки
    [-1, 1].forEach(function (sd) {
      part(new THREE.BoxGeometry(0.035, 0.07, 0.72), alu, sd * 0.11, 0.36, -0.36).rotation.x = -0.1;
      part(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 8), alu, sd * 0.22, 0.48, -0.22).rotation.z = Math.PI / 2;
    });
    // выхлоп под хвостом справа и огонь нитро из него
    var ex = part(new THREE.CylinderGeometry(0.05, 0.06, 0.42, 14), mats.ti, 0.15, 0.4, -0.38); ex.rotation.x = Math.PI / 2 - 0.35;
    var flames = [], fg = new THREE.Group(); fg.position.set(0.15, 0.47, -0.6); fg.rotation.x = -0.35; fg.visible = false; inner.add(fg);
    var f1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.8, 10, 1, true), mats.flame); f1.rotation.x = -Math.PI / 2; f1.position.z = -0.4; fg.add(f1);
    var f2 = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.45, 8, 1, true), mats.flameCore); f2.rotation.x = -Math.PI / 2; f2.position.z = -0.22; fg.add(f2);
    flames.push(fg);
    // фары и задний фонарь
    var headM = new THREE.MeshStandardMaterial({ color: col(0xeef4ff), emissive: col(0xffffff), emissiveIntensity: 0.5, roughness: 0.15 }), tailM = new THREE.MeshStandardMaterial({ color: col(0x5a0806), emissive: col(0xff2a1a), emissiveIntensity: 0.7, roughness: 0.3 });
    [-1, 1].forEach(function (sd) { var hl = part(new THREE.SphereGeometry(1, 14, 10), headM, sd * 0.07, 0.76, 1.0, frame, false); hl.scale.set(0.055, 0.035, 0.05); });
    part(new THREE.BoxGeometry(0.16, 0.035, 0.03), tailM, 0, 0.99, -1.06, frame, false);
    // колёса: шина, обод с тремя сдвоенными спицами, тормозные диски; переднее висит на вилке и поворачивает
    function wheel(front) {
      var spin = new THREE.Group();
      var tire = new THREE.Mesh(new THREE.TorusGeometry(S.wR - 0.06, 0.06, 12, hi ? 40 : 24), tireM); tire.rotation.y = Math.PI / 2; tire.scale.set(1, 1, front ? 1.05 : 1.35); tire.castShadow = true; spin.add(tire);
      var lip = new THREE.Mesh(new THREE.TorusGeometry(S.wR - 0.115, 0.012, 6, 32), paint); lip.rotation.y = Math.PI / 2; spin.add(lip);
      for (var k = 0; k < 6; k++) { var sp = new THREE.Mesh(new THREE.BoxGeometry(0.02, S.wR - 0.14, 0.022), paint); var an = k / 6 * Math.PI * 2 + (k % 2 ? 0.16 : -0.16); sp.position.set(0, Math.cos(an) * (S.wR - 0.14) / 2, Math.sin(an) * (S.wR - 0.14) / 2); sp.rotation.x = -an; spin.add(sp); }
      var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 12), alu); hub.rotation.z = Math.PI / 2; spin.add(hub);
      (front ? [-1, 1] : [-1]).forEach(function (sd) { var dc = new THREE.Mesh(new THREE.CircleGeometry(front ? 0.15 : 0.11, 24), mats.disc); dc.material.side = THREE.DoubleSide; dc.rotation.y = Math.PI / 2; dc.position.x = sd * 0.06; spin.add(dc); });
      return spin;
    }
    var fork = new THREE.Group(); fork.position.set(0, S.wR, S.axF); inner.add(fork);
    var fSpin = wheel(true); fork.add(fSpin);
    [-1, 1].forEach(function (sd) { limb([sd * 0.075, 0, 0], [sd * 0.075, 0.62, -0.24], 0.026, 0.022, alu, fork, 10); });
    var fg2 = new THREE.TorusGeometry(S.wR + 0.03, 0.045, 6, 16, 1.3); fg2.rotateZ(Math.PI / 2 - 0.4); fg2.rotateY(Math.PI / 2); fg2.scale(1.7, 1, 1);
    var fender = new THREE.Mesh(fg2, paint); fender.castShadow = true; fork.add(fender);
    var rSpin = wheel(false); rSpin.position.set(0, S.wR, S.axR); inner.add(rSpin);
    // пасхалка: за рулём Эстрипера — Вирус из Лиги Улиц, только всё зелёное у него стало фиолетовым.
    // Без шлема: торчащие вверх пряди с фиолетовыми кончиками, светящиеся глаза, хмурые брови; чёрный костюм с фиолетовыми кольцами и знаком вируса
    var rider = new THREE.Group(); inner.add(rider);
    var neon = new THREE.MeshStandardMaterial({ color: col(0xa45cff), emissive: col(0x9b4dff), emissiveIntensity: 1.3, roughness: 0.35 });
    var skin = std(0xcc9a70, 0.62, 0), hairD = std(0x16121c, 0.7, 0.05), hx = 0, hy = 1.25, hz = 0.27;
    var head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 20, 16), skin); head.position.set(hx, hy, hz); head.scale.set(0.92, 1.12, 1.0); head.castShadow = true; rider.add(head);
    var jaw = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), skin); jaw.position.set(hx, hy - 0.06, hz + 0.03); jaw.scale.set(1, 0.8, 1.05); rider.add(jaw);
    var stub = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), std(0x6a5448, 0.9, 0, { transparent: true, opacity: 0.45 })); stub.position.copy(jaw.position); stub.scale.copy(jaw.scale); rider.add(stub);
    var neck = limb([hx, 1.15, 0.12], [hx, hy - 0.05, hz - 0.04], 0.05, 0.045, skin, rider, 10);
    var cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.46), hairD); cap.position.set(hx, hy + 0.012, hz - 0.01); cap.scale.set(0.95, 1.1, 1.05); rider.add(cap);
    // вертикальные пряди: тёмный низ, фиолетовые кончики
    var tuftG = new THREE.ConeGeometry(0.026, 0.12, 5), tipG = new THREE.ConeGeometry(0.014, 0.06, 5);
    for (var tf = 0; tf < 15; tf++) {
      var ta = tf * 2.4, tr = 0.025 + 0.06 * Math.sqrt(tf / 15), tx = hx + Math.cos(ta) * tr, tzz = hz - 0.01 + Math.sin(ta) * tr * 1.1, th = 0.07 + 0.04 * ((tf * 7) % 5) / 4;
      var ty = hy + 0.1 - tr * 0.55;
      var tuft = new THREE.Mesh(tuftG, hairD); tuft.position.set(tx, ty + th * 0.4, tzz); tuft.scale.set(1, th / 0.12, 1); tuft.rotation.set(Math.sin(ta) * 0.25, 0, -Math.cos(ta) * 0.25); rider.add(tuft);
      var tip = new THREE.Mesh(tipG, neon); tip.position.set(tx - Math.cos(ta) * 0.25 * th * 0.9, ty + th * 0.92, tzz + Math.sin(ta) * 0.25 * th * 0.9); tip.rotation.copy(tuft.rotation); rider.add(tip);
    }
    [-1, 1].forEach(function (sd) {
      var eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), neon); eye.position.set(hx + sd * 0.035, hy + 0.012, hz + 0.093); rider.add(eye);
      var brow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.015), hairD); brow.position.set(hx + sd * 0.036, hy + 0.04, hz + 0.095); brow.rotation.z = sd * 0.35; rider.add(brow);
      // светящиеся кольца на запястьях и щиколотках
      var ringW = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 16), neon); ringW.position.set(sd * 0.265, 0.96, 0.4); ringW.rotation.set(0.3, sd * 0.25, 0); rider.add(ringW);
      var ringA = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 6, 16), neon); ringA.position.set(sd * 0.2, 0.58, -0.17); ringA.rotation.x = Math.PI / 2 - 0.6; rider.add(ringA);
    });
    // знак вируса на спине: кружок с шипами
    var emb = new THREE.Group(); emb.position.set(0, 1.19, -0.14); emb.rotation.x = -1.0; rider.add(emb);
    var core = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 18), neon); emb.add(core);
    for (var sp2 = 0; sp2 < 8; sp2++) { var spk = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 0.006), neon), an2 = sp2 / 8 * Math.PI * 2; spk.position.set(Math.cos(an2) * 0.055, Math.sin(an2) * 0.055, 0); spk.rotation.z = an2 - Math.PI / 2; emb.add(spk); var dot = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 4), neon); dot.position.set(Math.cos(an2) * 0.072, Math.sin(an2) * 0.072, 0); emb.add(dot); }
    var torso = limb([0, 0.98, -0.36], [0, 1.18, 0.08], 0.15, 0.17, suit, rider, 14); torso.scale.set(1.15, 1, 0.85);
    var hump = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), paint); hump.position.set(0, 1.24, -0.12); hump.scale.set(1, 0.7, 1.4); rider.add(hump);
    [-1, 1].forEach(function (sd) {
      limb([sd * 0.17, 1.17, 0.06], [sd * 0.23, 1.0, 0.26], 0.05, 0.045, suit, rider);
      limb([sd * 0.23, 1.0, 0.26], [sd * 0.27, 0.95, 0.44], 0.045, 0.04, suit, rider);
      var glove = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), suit); glove.position.set(sd * 0.28, 0.95, 0.46); rider.add(glove);
      limb([sd * 0.11, 0.98, -0.32], [sd * 0.2, 0.86, 0.06], 0.075, 0.06, suit, rider);
      limb([sd * 0.2, 0.86, 0.06], [sd * 0.2, 0.52, -0.2], 0.055, 0.045, suit, rider);
      var boot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.22), dark); boot.position.set(sd * 0.21, 0.5, -0.16); rider.add(boot);
      var stripe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.3), paint); stripe.position.set(sd * 0.27, 0.92, -0.12); stripe.rotation.x = 0.35; rider.add(stripe);
    });
    rider.userData.p0 = rider.position.clone(); rider.userData.home = inner;
    // настоящая модель Вируса из Лиги Улиц (перекрашена в фиолетовый) подгружается и заменяет упрощённого
    var procKids = rider.children.slice();
    riderModel(function (sc) { var v = sc.clone(); v.position.set(0, 0.96, -0.34); rider.add(v); procKids.forEach(function (o) { o.visible = false; }); });
    // мягкая тень
    var sh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 2.5), mats.shadow); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.06; root.add(sh);
    var gm = new THREE.Sprite(new THREE.SpriteMaterial({ map: T("glow"), color: col(0xfff2d0), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); gm.scale.set(1.3, 1.3, 1); gm.position.set(0, 0.76, 1.2); gm.visible = false; inner.add(gm);
    mergeByMaterial(frame, flames, [gm]);
    return { root: root, body: body, piv: piv, wheels: [fSpin, rSpin], steerP: [], fork: fork, flames: flames, tailM: tailM, headM: headM, glows: [gm], S: S, roll: 0, pitch: 0, lean: 0, paint: paint, bike: true, rider: rider };
  }
  // кадр мотоцикла: наклон по боковому ускорению, вилли на нитро, руль
  function bikeFrame(r, m, dt, vf, acc) {
    var yaw = angDiff(r.h, r.ph == null ? r.h : r.ph) / Math.max(dt, 1e-3); r.ph = r.h;
    if (r.crash) { m.lean += (r.crash.side * 1.42 - m.lean) * Math.min(1, dt * 7); m.pitch += (0 - m.pitch) * Math.min(1, dt * 6); }
    else {
      var leanT = clamp(-Math.atan(yaw * Math.max(0, vf) / 9.8), -0.85, 0.85);
      m.lean += (leanT - m.lean) * Math.min(1, dt * 6);
      var pt = r.boosting && vf < 55 ? -0.16 : clamp(-acc * 0.0025, -0.05, 0.03);
      m.pitch += (pt - m.pitch) * Math.min(1, dt * 4);
    }
    m.body.rotation.z = m.lean; m.piv.rotation.x = m.pitch;
    var spin = vf * dt / m.S.wR; m.wheels.forEach(function (w) { w.rotation.x += spin; });
    m.fork.rotation.y = r.crash ? 0.5 * r.crash.side : (r.steer || 0) * 0.16;
    if (r.safeT > 0) m.root.visible = Math.floor(r.safeT * 8) % 2 === 0; else if (state !== "menu") m.root.visible = true;
  }
  // авария: гонщик летит дальше, мотоцикл ложится и скользит
  function crashLimit(r) { return 10.5 + 0.8 * upLv(r.model.id, "body"); }
  function bikeCrash(r) {
    var m = r.m; if (!m || !m.bike || r.crash || (r.safeT || 0) > 0 || r.net || state !== "race") return;
    var rd = m.rider, wp = new THREE.Vector3(), wq = new THREE.Quaternion();
    rd.updateMatrixWorld(true); rd.getWorldPosition(wp); rd.getWorldQuaternion(wq);
    rd.parent.remove(rd); scene.add(rd); rd.position.copy(wp); rd.quaternion.copy(wq);
    var sp = Math.hypot(r.vx, r.vz);
    r.crash = { t: 0, side: Math.random() < 0.5 ? -1 : 1, v: new THREE.Vector3(r.vx * 0.9, 3.5 + sp * 0.07, r.vz * 0.9), w: new THREE.Vector3(rnd(-7, 7), rnd(-3, 3), rnd(-7, 7)) };
    r.boosting = false;
    if (r === player) { shake = 0.8; toast("Вылетел из седла!"); buzz("heavy"); sndHit(1, true); }
    else if (player && Math.hypot(r.x - player.x, r.z - player.z) < 60) sndHit(0.6, true);
  }
  function crashTick(r, dt) {
    var c = r.crash, m = r.m, rd = m.rider; c.t += dt;
    var k = Math.exp(-dt * 1.4); r.vx *= k; r.vz *= k; r.x += r.vx * dt; r.z += r.vz * dt;
    var fx = Math.sin(r.h), fz = Math.cos(r.h); r.vf = r.vx * fx + r.vz * fz; r.vl = 0; r.th = 0; r.hand = false;
    r.h += c.side * dt * 2.2 * Math.min(1, Math.hypot(r.vx, r.vz) / 14);
    if (Math.hypot(r.vx, r.vz) > 4 && Math.random() < 0.5 && r === player) sparkBurst(r.x, r.z, -fx, -fz);
    c.v.y -= 17 * dt; rd.position.addScaledVector(c.v, dt);
    if (rd.position.y < 0.2) { rd.position.y = 0.2; if (c.v.y < 0) c.v.y *= -0.32; c.v.x *= 0.72; c.v.z *= 0.72; c.w.multiplyScalar(0.65); }
    rd.rotation.x += c.w.x * dt; rd.rotation.y += c.w.y * dt; rd.rotation.z += c.w.z * dt;
    if (c.t > 2.6) bikeRespawn(r);
  }
  function bikeRespawn(r) {
    var m = r.m, rd = m.rider, p = TR[r.idx], lat = clamp(r.lat || 0, -W / 2 + 2.5, W / 2 - 2.5);
    if (rd.parent) rd.parent.remove(rd); rd.userData.home.add(rd); rd.position.copy(rd.userData.p0); rd.rotation.set(0, 0, 0);
    r.x = p.x + p.nx * lat; r.z = p.z + p.nz * lat; r.h = p.h; r.vx = r.vz = 0; r.vf = r.vl = 0; r.steer = 0; r.drift = 0; m.lean = 0; m.pitch = 0;
    r.crash = null; r.safeT = 2;
    if (r === player) toast("Снова в седле");
  }
  function riderHome(m) {
    if (!m || !m.bike) return;
    var rd = m.rider; if (rd.parent === rd.userData.home) return;
    if (rd.parent) rd.parent.remove(rd); rd.userData.home.add(rd); rd.position.copy(rd.userData.p0); rd.rotation.set(0, 0, 0);
  }
  // скин «Снегоход» для Мамонта: оранжевые полосы спасателей, снег на крыше и капоте, гусеницы вместо колёс
  function snowSkin(S, F, L, Wd, part, pivots) {
    var orM = std(0xff6a1a, 0.42, 0.1), snowM = std(0xffffff, 0.9, 0, { map: T("snow") });
    for (var si = 0; si < 9; si++) {
      var zc = L / 2 - 0.32 - si * 0.44;
      [-1, 1].forEach(function (sd) {
        var x = sd * (F.half(zc) + F.bulge(zc) * 0.6 + 0.02);
        part(new THREE.BoxGeometry(0.02, 0.11, 0.46), orM, x, F.belt(zc) - 0.15, zc, false);
        part(new THREE.BoxGeometry(0.02, 0.035, 0.46), orM, x, F.belt(zc) - 0.27, zc, false);
      });
    }
    [-0.28, 0.28].forEach(function (x) { var hz = (S.cab[0] + L / 2) / 2, hl = L / 2 - S.cab[0] - 0.1, st = part(new THREE.BoxGeometry(0.16, 0.012, hl), orM, x * Wd / 2, F.top(hz) + 0.008, hz, false); st.rotation.x = Math.atan2(F.top(S.cab[0]) - F.top(L / 2 - 0.05), hl) * 0.9; });
    var cap = function (sx, sy, sz, x, y, z) { var g = jitter(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0.08); g.scale(sx, sy, sz); var o = part(g, snowM, x, y, z); o.receiveShadow = true; return o; };
    var hz2 = (S.cab[0] + L / 2) / 2 + 0.1;
    cap(Wd * 0.3, 0.07, (L / 2 - S.cab[0]) * 0.36, 0.05, F.top(hz2) - 0.01, hz2);
    cap(Wd * 0.34, 0.12, 1.05, 0, F.top(-0.5) + 0.1, -0.62);
    // гусеничные модули: треугольник с резиновой лентой, катки и оранжевая боковина
    var R0 = S.wR, sh = new THREE.Shape();
    sh.moveTo(-0.5, -R0 + 0.07); sh.lineTo(0.5, -R0 + 0.07); sh.lineTo(0.13, 0.16); sh.lineTo(-0.13, 0.16); sh.closePath();
    var beltG = new THREE.ExtrudeGeometry(sh, { depth: S.wW * 1.15, bevelEnabled: true, bevelSize: 0.065, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 3 });
    beltG.translate(0, 0, -S.wW * 0.575); beltG.rotateY(Math.PI / 2);
    var plG = new THREE.ShapeGeometry(sh); plG.scale(0.86, 0.86, 1); plG.translate(0, -0.02, 0); plG.rotateY(Math.PI / 2);
    var rubM = std(0x1b1c1f, 0.92, 0), wheelM = std(0x55595f, 0.5, 0.6), rollG = new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12); rollG.rotateZ(Math.PI / 2);
    var hubG = new THREE.CylinderGeometry(0.15, 0.15, 0.09, 14); hubG.rotateZ(Math.PI / 2);
    pivots.forEach(function (pv) {
      var piv = pv[0], sd = pv[1]; piv.children.forEach(function (c) { c.visible = false; });
      var pod = new THREE.Group(); piv.add(pod);
      var belt = new THREE.Mesh(beltG, rubM); belt.castShadow = true; pod.add(belt);
      [-1, 1].forEach(function (k) { var pl = new THREE.Mesh(plG, orM); pl.position.x = k * (S.wW * 0.6 + 0.025); pl.scale.x = k; pl.material.side = THREE.DoubleSide; pod.add(pl); });
      [[-0.38, -R0 + 0.17], [0, -R0 + 0.17], [0.38, -R0 + 0.17]].forEach(function (q) { var rl = new THREE.Mesh(rollG, wheelM); rl.position.set(sd * (S.wW * 0.6 + 0.05), q[1], q[0]); pod.add(rl); });
      var hub = new THREE.Mesh(hubG, wheelM); hub.position.set(sd * (S.wW * 0.6 + 0.06), 0.06, 0); pod.add(hub);
    });
  }
  function makeCar(model) {
    if (model.moto) return makeBike(model);
    if (model.skin === "snow") model = Object.assign({}, model, { color: 0xf3f5f8 }); // «Снегоход»: белая краска
    var id = CAR_STYLE[model.id] ? model.id : "x", S = CAR_STYLE[id], mats = sharedCarMats(), geo = carBody(id), F = S.F, L = S.L, Wd = S.Wd, hi = GFX.hi;
    // краска глубже и насыщеннее, чем цвет в меню: на солнце под лаком светлеет
    var pc = new THREE.Color(model.color), hsl = {}; pc.getHSL(hsl); pc.setHSL(hsl.h, Math.min(1, hsl.s * 1.12), hsl.l * 0.8); var pcol = pc.getHex();
    var paint = S.paint === "matte" ? std(model.color, 0.6, 0.15) :
      hi ? new THREE.MeshPhysicalMaterial({ color: col(pcol), metalness: 0.32, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.025, envMapIntensity: 1.3 }) : std(pcol, 0.3, 0.4, { envMapIntensity: 1.2 });
    bodyShader(paint, S, hi && S.paint !== "matte");
    var root = new THREE.Group(), body = new THREE.Group(), helmetP = []; root.add(body); if (S.scale) root.scale.setScalar(S.scale);
    function part(g, m, x, y, z, sh) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); if (sh !== false) o.castShadow = true; body.add(o); return o; }
    part(geo.paint, paint).receiveShadow = true;
    part(geo.glass, S.open ? mats.black : mats.glass, 0, 0, 0, false).userData.fpHide = !!S.open;
    part(geo.trim, mats.black).userData.fpHide = !S.open;
    // колёсные ниши: тёмный полукруглый тоннель над каждым колесом и стенка изнутри
    var rA = S.wR + 0.06;
    if (!S.open) [S.axF, S.axR].forEach(function (ax) {
      var xIn = S.xw(ax) - S.wW / 2 - 0.02, xOut = S.xw(ax) + S.wW / 2 + (S.city ? -0.05 : 0.05), a0 = S.city ? 0.02 : -0.35;
      [-1, 1].forEach(function (sd) {
        var tun = new THREE.CylinderGeometry(rA, rA, xOut - xIn, 22, 1, true, a0, Math.PI - 2 * a0); tun.rotateZ(Math.PI / 2);
        part(tun, mats.wellIn, sd * (xIn + xOut) / 2, S.wR, ax, false);
        var wall = new THREE.CircleGeometry(rA, 22, a0, Math.PI - 2 * a0); wall.rotateY(sd * Math.PI / 2); wall.rotateX(0);
        part(wall, mats.wellIn, sd * xIn, S.wR, ax, false);
      });
    });
    if (geo.inner) part(geo.inner, mats.cabin, 0, 0, 0, false);
    // наклейки: перёд со светящимися фарами, зад со стоп-сигналами, бока, верх
    var decM = function (map, emap, rough) { return bodyShader(new THREE.MeshStandardMaterial({ map: map, alphaTest: 0.5, roughness: rough, metalness: 0.15, emissive: emap ? col(0xffffff) : col(0x000000), emissiveMap: emap || null, emissiveIntensity: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), S, false); };
    var headM = decM(geo.tex.f, geo.tex.fe, 0.25), tailM = decM(geo.tex.r, geo.tex.re, 0.25);
    part(geo.f, headM, 0, 0, 0, false); part(geo.r, tailM, 0, 0, 0, false); var sideM = decM(geo.tex.s, null, 0.45); part(geo.s, sideM, 0, 0, 0, false); var doorL = hangDoors(geo, S, F, body, mats, paint, sideM); part(geo.t, decM(geo.tex.t, null, 0.35), 0, 0, 0, false);
    // зеркала на ножках у основания стоек
    var zm = S.sideF - 0.12, ym = F.belt(zm) + 0.1, xm = F.half(zm) * 0.94 + 0.1, mirG = new THREE.SphereGeometry(1, 16, 10);
    if (!S.open) [-1, 1].forEach(function (sd) { var mr = part(mirG, paint, sd * xm, ym, zm); mr.scale.set(0.055, 0.045, 0.1); mr.rotation.y = -sd * 0.15; var ms = part(new THREE.BoxGeometry(0.09, 0.018, 0.04), mats.black, sd * (xm - 0.05), ym - 0.03, zm + 0.02, false), dm = doorL.filter(function (d) { return d.side === sd && !d.rear; })[0]; if (dm) { dm.inn.add(mr); dm.inn.add(ms); } });
    // крылья, сплиттер, диффузор, воздухозаборник, бамперы
    var airfoil = function (chord, span, thick) {
      var s = new THREE.Shape(), up = [], lo = [], n = 10;
      for (var k = 0; k <= n; k++) { var t = k / n, th = thick * chord * 5 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t * t * t - 0.1015 * t * t * t * t); up.push([chord * t, th]); lo.push([chord * t, -th * 0.45]); }
      s.moveTo(0, 0); up.forEach(function (p) { s.lineTo(p[0], p[1]); }); lo.reverse().forEach(function (p) { s.lineTo(p[0], p[1]); });
      var g = new THREE.ExtrudeGeometry(s, { depth: span, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -span / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals(); return g;
    };
    if (S.wing === "wing" || S.wing === "gt") {
      var gt = S.wing === "gt", wz = -L / 2 + (gt ? 0.3 : 0.26), span = Wd * (gt ? 0.92 : 0.82), wy = F.top(wz) + (gt ? 0.3 : 0.22), chord = gt ? 0.34 : 0.27;
      part(airfoil(chord, span, 0.13), mats.carbon, 0, wy, wz + chord / 2).rotation.x = -0.14;
      [-1, 1].forEach(function (sd) {
        part(new THREE.BoxGeometry(0.014, gt ? 0.24 : 0.16, chord + 0.12), mats.carbon, sd * span / 2, wy - 0.03, wz);
        part(new THREE.BoxGeometry(0.03, wy - F.top(wz) + 0.02, 0.12), mats.carbon, sd * span * 0.3, (wy + F.top(wz)) / 2, wz + 0.03);
      });
    } else if (S.wing === "roof") {
      var rz = S.cab[2] - 0.04, ry = F.top(rz) + 0.035, rs = F.half(rz) * S.roofW * 2 * 0.98;
      part(airfoil(0.2, rs, 0.1), paint, 0, ry, rz + 0.04).rotation.x = 0.12;
      [-1, 1].forEach(function (sd) { part(new THREE.BoxGeometry(0.02, 0.06, 0.22), paint, sd * rs / 2, ry - 0.01, rz - 0.04); });
    } else if (S.wing === "v") {
      // Призрак-X: антикрыло буквой V, если смотреть сзади. Каждое плечо — белый слой, голубая светящаяся полоса, белый слой
      var vz = -L / 2 + 0.36, deck = F.top(vz), vh = Wd * 0.39, rise = 0.42, base = deck + 0.1, chordV = 0.3;
      var armL = Math.hypot(vh, rise) + 0.04, vAng = Math.atan2(rise, vh), cyanM = new THREE.MeshBasicMaterial({ color: col(0x39d3ff).multiplyScalar(2.2) });
      [-1, 1].forEach(function (sd) {
        var arm = new THREE.Group(); arm.position.set(sd * vh / 2, base + rise / 2, vz); arm.rotation.z = sd * vAng; body.add(arm);
        [[0.032, 0.022, paint, chordV], [0.012, 0, cyanM, chordV - 0.02], [0.032, -0.022, paint, chordV]].forEach(function (ly) {
          var o = new THREE.Mesh(new THREE.BoxGeometry(armL, ly[0], ly[3]), ly[2]); o.position.y = ly[1]; o.castShadow = ly[2] !== cyanM; arm.add(o);
        });
        // торцевые пластины на концах плеч
        part(new THREE.BoxGeometry(0.02, 0.16, chordV + 0.06), paint, sd * (vh + 0.01), base + rise + 0.02, vz);
      });
      // стойка в вершине V и голубая точка-огонь в ней
      part(new THREE.BoxGeometry(0.07, base - deck + 0.04, 0.18), mats.carbon, 0, (base + deck) / 2, vz);
      part(new THREE.SphereGeometry(0.03, 12, 8), cyanM, 0, base, vz - chordV / 2 - 0.005, false);
    } else if (S.wing === "duck") {
      var dz = -L / 2 + 0.1; part(new THREE.BoxGeometry(Wd * 0.72, 0.022, 0.13), paint, 0, F.top(dz) + 0.01, dz).rotation.x = -0.36;
    }
    if (S.splitter) part(new THREE.BoxGeometry(2 * F.half(L / 2 - 0.08) * 0.74, 0.016, 0.16), mats.carbon, 0, F.bot(L / 2 - 0.06) - 0.006, L / 2 - 0.04);
    if (S.diffuser) [-0.46, -0.18, 0.18, 0.46].forEach(function (x) { part(new THREE.BoxGeometry(0.012, 0.13, 0.48), mats.carbon, x * Wd / 2, F.bot(-L / 2 + 0.25) + 0.05, -L / 2 + 0.2, false); });
    if (S.city) cityParts(S, F, model, part, mats);
    if (S.scoop) { var sz = 0.95, sy = F.top(sz); part(new THREE.BoxGeometry(0.62, 0.09, 0.85), paint, 0, sy + 0.035, sz); part(new THREE.BoxGeometry(0.52, 0.055, 0.02), mats.black, 0, sy + 0.04, sz + 0.43, false); }
    if (S.bumpers) [1, -1].forEach(function (sd) { var bz = sd * (L / 2 + 0.03), by = F.bot(bz * 0.98) + 0.06; part(new THREE.BoxGeometry(Wd * 0.97, 0.09, 0.09), mats.chrome, 0, by, bz); });
    if (S.suv) {
      // багажник на крыше с люстрой, кенгурятник, шноркель, запаска на двери
      var ry0 = F.top(-0.5) + 0.06, rw = F.half(-0.5) * S.roofW * 2 * 0.9;
      [-1, 1].forEach(function (sd) { part(new THREE.BoxGeometry(0.04, 0.05, 2.2), mats.black, sd * rw / 2, ry0 + 0.04, -0.62); });
      for (var rb = 0; rb < 5; rb++) part(new THREE.BoxGeometry(rw, 0.03, 0.04), mats.black, 0, ry0 + 0.06, 0.4 - rb * 0.52);
      var lbM = new THREE.MeshStandardMaterial({ color: col(0xf4f6fa), emissive: col(0xfff6e0), emissiveIntensity: 0.4, roughness: 0.2 });
      part(new THREE.BoxGeometry(rw * 0.9, 0.1, 0.07), mats.black, 0, ry0 + 0.12, 0.46);
      for (var lb = 0; lb < 4; lb++) { var lmp = part(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 14), lbM, (lb - 1.5) * rw * 0.22, ry0 + 0.12, 0.5, false); lmp.rotation.x = Math.PI / 2; }
      var bz2 = L / 2 + 0.1, by2 = F.bot(L / 2) + 0.12;
      [-0.3, 0.3].forEach(function (x) { part(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 10), mats.black, x, by2 + 0.08, bz2); });
      part(new THREE.CylinderGeometry(0.03, 0.03, 0.64, 10), mats.black, 0, by2 + 0.2, bz2).rotation.z = Math.PI / 2;
      part(new THREE.CylinderGeometry(0.035, 0.035, Wd * 0.92, 10), mats.black, 0, by2 - 0.04, bz2 - 0.02).rotation.z = Math.PI / 2;
      var spare = part(wheelGeo(S.wR * 0.9, S.wW).tire, mats.tire, 0, F.belt(-L / 2) - 0.05, -L / 2 - 0.12); spare.rotation.y = Math.PI / 2;
    }
    if (S.open) {
      // болид: переднее крыло с торцевыми пластинами, подвеска к колёсам, шлем пилота и дуга безопасности
      var fz2 = L / 2 - 0.22; part(airfoil(0.34, 1.9, 0.08), mats.carbon, 0, 0.12, fz2 + 0.17).rotation.x = -0.05;
      part(airfoil(0.2, 1.7, 0.08), model.color === undefined ? mats.carbon : paint, 0, 0.2, fz2 + 0.06).rotation.x = -0.25;
      [-1, 1].forEach(function (sd) { part(new THREE.BoxGeometry(0.02, 0.2, 0.46), paint, sd * 0.95, 0.16, fz2); });
      [[S.axF, F.half(S.axF)], [S.axR, F.half(S.axR)]].forEach(function (a) {
        [-1, 1].forEach(function (sd) { [-0.07, 0.08].forEach(function (dy) {
          var x0 = sd * a[1] * 0.9, x1 = sd * (S.wx - S.wW / 2), len = Math.abs(x1 - x0) + 0.02, arm = part(new THREE.BoxGeometry(len, 0.025, 0.06), mats.carbon, (x0 + x1) / 2, S.wR + dy, a[0] + (dy > 0 ? -0.04 : 0.04));
          arm.rotation.z = sd * dy * 0.6;
        }); });
      });
      var hz = (S.cab[1] + S.cab[2]) / 2 - 0.05, hy = F.top(hz) + 0.05;
      var helm = part(new THREE.SphereGeometry(0.15, 20, 14), std(0xf4f4f2, 0.25, 0.1), 0, hy, hz); helm.scale.set(1, 0.95, 1.1);
      var vis = part(new THREE.SphereGeometry(0.152, 20, 10, Math.PI / 2 - 1.0, 2.0, 1.25, 0.45), std(0x08090c, 0.05, 0.6, { envMapIntensity: 2 }), 0, hy, hz, false); vis.scale.copy(helm.scale); helmetP.push(helm, vis);
      var fin = part(new THREE.BoxGeometry(0.06, 0.03, 0.3), paint, 0, hy + 0.14, hz); fin.userData.solo = true; helmetP.push(fin);
      var halo = part(new THREE.TorusGeometry(0.3, 0.025, 8, 24, Math.PI), mats.carbon, 0, F.top(hz) + 0.12, hz + 0.05); halo.rotation.x = -Math.PI / 2; halo.rotation.z = 0;
      var strut = part(new THREE.CylinderGeometry(0.02, 0.025, 0.26, 8), mats.carbon, 0, F.top(hz + 0.3) + 0.1, hz + 0.33); strut.rotation.x = -0.4; halo.userData.fpHide = strut.userData.fpHide = true;
    }
    // салон: сиденья с подголовниками, торпедо и руль — видно через стёкла
    if (hi && !S.open) {
      var seatZ = S.seatZ != null ? S.seatZ : S.cab[2] + 0.42 * (S.cab[1] - S.cab[2]), fl = S.floor != null ? S.floor : F.bot(seatZ) + 0.12, hw = F.half(seatZ);
      [-1, 1].forEach(function (sd) {
        var sx = sd * hw * 0.42;
        part(new THREE.BoxGeometry(0.44, 0.12, 0.48), mats.seat, sx, fl + 0.08, seatZ + 0.12, false);
        part(new THREE.BoxGeometry(0.44, 0.58, 0.12), mats.seat, sx, fl + 0.38, seatZ - 0.16, false).rotation.x = -0.22;
        part(new THREE.BoxGeometry(0.24, 0.18, 0.1), mats.seat, sx, fl + 0.74, seatZ - 0.24, false).rotation.x = -0.22;
      });
      var dz2 = S.cab[0] - 0.3; part(new THREE.BoxGeometry(hw * 1.6, 0.14, 0.42), mats.seat, 0, F.belt(dz2) - 0.06, dz2, false);
      var wheelS = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 18), mats.seat); wheelS.position.set(hw * 0.42, F.belt(dz2) + 0.02, dz2 - 0.28); wheelS.rotation.x = -0.35; body.add(wheelS);
    }
    // фары: ореол ночью
    var zf = L / 2 - 0.1, yf = geo.head[1];
    // выхлоп и пламя нитро
    var flames = [];
    S.exhaust.forEach(function (e) {
      if (!e[2]) {
        var ex = part(new THREE.CylinderGeometry(S.exR, S.exR * 1.08, 0.14, 16, 1, true), S.look === "old" ? mats.chrome : mats.ti, e[0], e[1], -L / 2 - 0.02, false); ex.rotation.x = Math.PI / 2;
        var cap = part(new THREE.CircleGeometry(S.exR * 0.95, 14), mats.well, e[0], e[1], -L / 2 + 0.03, false); cap.rotation.y = Math.PI;
      }
      var fg = new THREE.Group(); fg.position.set(e[0], e[1], -L / 2 - 0.1); fg.visible = false; body.add(fg);
      var f1 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.1, 10, 1, true), mats.flame); f1.rotation.x = -Math.PI / 2; f1.position.z = -0.55; fg.add(f1);
      var f2 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.6, 8, 1, true), mats.flameCore); f2.rotation.x = -Math.PI / 2; f2.position.z = -0.3; fg.add(f2);
      flames.push(fg);
    });
    // Призрак-X: голубая подсветка под днищем, неоновые полосы по бокам, световые планки спереди и сзади
    if (S.future) {
      var neon = col(0x39d3ff);
      var ug = new THREE.Mesh(new THREE.PlaneGeometry(Wd * 2.3, L * 1.35), new THREE.MeshBasicMaterial({ map: T("glow"), color: neon.clone().multiplyScalar(1.1), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false }));
      ug.rotation.x = -Math.PI / 2; ug.position.y = 0.075; ug.renderOrder = 3; root.add(ug); // выше мягкой тени (0.06), иначе она его гасит
      var stripM = new THREE.MeshBasicMaterial({ color: neon.clone().multiplyScalar(1.8) });
      var z0 = S.axF - S.wR - 0.12, z1 = S.axR + S.wR + 0.12, zc = (z0 + z1) / 2, sy = F.bot(zc) + 0.07;
      [-1, 1].forEach(function (sd) { part(new THREE.BoxGeometry(0.02, 0.028, z0 - z1), stripM, sd * (F.half(zc) + 0.012), sy, zc, false); });
      part(new THREE.BoxGeometry(Wd * 0.78, 0.022, 0.02), stripM, 0, yf + 0.02, L / 2 - 0.02, false);
      part(new THREE.BoxGeometry(Wd * 0.86, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: col(0xff2a4a).multiplyScalar(1.6) }), 0, F.belt(-L / 2 + 0.05) - 0.06, -L / 2 - 0.005, false);
    }
    // колёса (не наклоняются вместе с кузовом), суппорты цвета модели
    var calM = std(S.cal, 0.35, 0.3), wheels = [], steerP = [], pivots = [];
    [[1, S.axF, true], [-1, S.axF, true], [1, S.axR, false], [-1, S.axR, false]].forEach(function (w) {
      var wh = makeWheel(S, w[0], w[2], mats, calM);
      wh.pivot.position.set(w[0] * S.xw(w[1]), S.wR, w[1]); root.add(wh.pivot);
      wheels.push(wh.spin); if (w[2]) steerP.push(wh.pivot); pivots.push([wh.pivot, w[0]]);
    });
    if (model.skin === "snow") snowSkin(S, F, L, Wd, part, pivots);
    // мягкая тень под машиной
    var sh = new THREE.Mesh(new THREE.PlaneGeometry(Wd * 1.45, L * 1.22), mats.shadow); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.06; root.add(sh);
    var glows = [];
    if (!S.open) [-1, 1].forEach(function (sd) { var gm = new THREE.Sprite(new THREE.SpriteMaterial({ map: T("glow"), color: col(0xfff2d0), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })); gm.scale.set(1.6, 1.6, 1); gm.position.set(sd * geo.head[0], yf, zf + 0.25); gm.visible = false; body.add(gm); glows.push(gm); });
    mergeByMaterial(body, flames, glows);
    return { root: root, body: body, wheels: wheels, steerP: steerP, flames: flames, tailM: tailM, headM: headM, glows: glows, S: S, roll: 0, pitch: 0, paint: paint, helmet: helmetP, doors: doorL };
  }
  // довесок к шейдеру кузова и наклеек: идеально круглые арки над колёсами (всё, что внутри дуги снаружи от ниши, не рисуется)
  // и, для металлика, крошечные чешуйки краски под гладким лаком — искрят вблизи
  function bodyShader(m, S, flake) {
    var A = { value: [S.axF, S.axR].map(function (ax) { return new THREE.Vector4(ax, S.wR, S.wR + 0.06, S.xw(ax) - S.wW / 2 - 0.02); }) };
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uArch = A;
      sh.vertexShader = "varying vec3 vObj;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vObj = position;");
      var fs = "uniform vec4 uArch[2];\nvarying vec3 vObj;\n" + sh.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n  for (int ai = 0; ai < 2; ai++) { vec2 ad = vec2(vObj.z - uArch[ai].x, vObj.y - uArch[ai].y); if (abs(vObj.x) > uArch[ai].w && dot(ad, ad) < uArch[ai].z * uArch[ai].z) discard; }");
      if (flake) fs = fs.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n  { vec3 fp = floor(vObj * 320.0); vec3 fr = fract(sin(vec3(dot(fp, vec3(127.1, 311.7, 74.7)), dot(fp, vec3(269.5, 183.3, 246.1)), dot(fp, vec3(113.5, 271.9, 124.6)))) * 43758.5453) - 0.5; normal = normalize(normal + fr * 0.075 * smoothstep(7.0, 2.0, length(vViewPosition))); }");
      sh.fragmentShader = fs;
    };
    m.customProgramCacheKey = function () { return flake ? "bodyF" : "body"; };
    return m;
  }
  function mergeByMaterial(body, flames, glows) {
    body.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(body.matrixWorld).invert(), groups = {}, victims = [];
    body.traverse(function (o) {
      if (!o.isMesh || o.material.transparent) return;
      var skip = false, q = o; while (q && q !== body) { if (flames.indexOf(q) >= 0 || q.userData.door) skip = true; q = q.parent; }
      if (skip || o.userData.solo) return;
      var key = o.material.uuid + (o.userData.fpHide ? "-fp" : ""); // что прячется из глаз, склеиваем отдельно
      (groups[key] = groups[key] || { m: o.material, list: [] }).list.push(o); victims.push(o);
    });
    Object.keys(groups).forEach(function (k) {
      var G = groups[k]; if (G.list.length < 2) return;
      var pos = [], nor = [], fp = !!G.list[0].userData.fpHide;
      G.list.forEach(function (o) {
        var g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        var a = g.attributes.position.array, n = g.attributes.normal.array;
        for (var i = 0; i < a.length; i++) { pos.push(a[i]); nor.push(n[i]); }
        g.dispose();
        o.parent.remove(o); if (!o.geometry.userData.keep) o.geometry.dispose();
      });
      var mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      var mesh = new THREE.Mesh(mg, G.m); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.fpHide = fp; body.add(mesh);
    });
    void glows; void victims;
  }
  function disposeCar(m) {
    m.root.traverse(function (o) {
      if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose();
      if (o.material && !o.material.userData.shared) { if (o.material.map && o.material.map.userData.own) o.material.map.dispose(); o.material.dispose(); }
    });
  }

  var _fm = new THREE.Matrix4(), _up = new THREE.Vector3(0, 1, 0), TR = [], radioLabel = opts.radio || function () { return ["Радио Гавань", "101.7 FM"]; };
  var COCK = {
    csedan: { dash: 0x2b2d31, top: 0x1c1d20, liner: 0x6d6a63, acc: 0xffffff, rim: 0x1b1c1e, hub: 0x2b2d31, wheel: "sport", gauge: "sport" },
    chatch: { dash: 0x33363c, top: 0x1f2125, liner: 0x7a7d82, acc: 0x5fc6ff, rim: 0x1b1c1e, hub: 0x33363c, wheel: "sport", gauge: "sport" },
    csuv: { dash: 0x2a2622, top: 0x1b1916, liner: 0x4d4943, acc: 0xffb35c, rim: 0x1c1a18, hub: 0x302b26, wheel: "big", gauge: "suv", grab: true },
    cvan: { dash: 0x3a3c40, top: 0x26282b, liner: 0x6e7074, acc: 0xffd23f, rim: 0x1c1d1f, hub: 0x33353a, wheel: "big", gauge: "suv", grab: true },
    ctaxi: { dash: 0x2b2a26, top: 0x1b1a18, liner: 0x6a6455, acc: 0xffc400, rim: 0x1b1a18, hub: 0x2b2a26, wheel: "old", gauge: "sport", dice: true },
    cpolice: { dash: 0x1a1c22, top: 0x101216, liner: 0x3a3e47, acc: 0x3f7dff, rim: 0x141518, hub: 0x23262d, wheel: "sport", gauge: "sport" },
    junk: { dash: 0x5b4634, top: 0x3f3024, liner: 0x6f6252, acc: 0xd9c9a3, rim: 0x2a2018, hub: 0x3a2c20, wheel: "old", gauge: "old", wood: 0x7a4a26, dice: true },
    wasp: { dash: 0x1d1e22, top: 0x141518, liner: 0x2a2b2f, acc: 0xe8302a, rim: 0x18181a, hub: 0x26272b, wheel: "sport", gauge: "sport" },
    bull: { dash: 0x17181b, top: 0x0f1012, liner: 0x232427, acc: 0xf2c230, rim: 0x6b3a1c, hub: 0xb8bec6, wheel: "muscle", gauge: "muscle", chrome: true },
    arrow: { dash: 0x141518, top: 0x0c0d0f, liner: 0x1a1b1e, acc: 0xff7a2f, rim: 0x151517, hub: 0x1c1d20, wheel: "flat", gauge: "race", carbon: true, amb: true, paddles: true },
    mammoth: { dash: 0x2e2f2a, top: 0x232420, liner: 0x4a4b44, acc: 0x9bd04a, rim: 0x1e1f1c, hub: 0x2e2f2a, wheel: "big", gauge: "suv", grab: true },
    ghost: { dash: 0xdfe2e6, top: 0x2b2e34, liner: 0x3c4048, acc: 0x39d3ff, rim: 0x1d1f23, hub: 0xd8dce1, wheel: "ev", gauge: "ev", screen: true, slimVent: true },
    ghostx: { dash: 0xf1f3f6, top: 0x1b1d22, liner: 0xc9ced5, acc: 0x39d3ff, rim: 0xeef0f3, hub: 0x1b1d22, wheel: "yoke", gauge: "hud", screen: true, slimVent: true, amb: true, eye: [0.16, 0.85, -0.13] },
    comet: { acc: 0xff6a1a, wheel: "f1", gauge: "f1", open: true },
    estriper: { acc: 0xa45cff, gauge: "bike", bike: true }
  };
  function hexCss(h) { return "#" + ("000000" + h.toString(16)).slice(-6); }
  function faceTo(o, t) { _fm.lookAt(t, o.position, _up); o.quaternion.setFromRotationMatrix(_fm); }
  function ownTex(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = MAX_ANI; t.userData.own = true; return t; }
  // изнанка кузова (стойки, крыша, двери изнутри): на «быстрой» графике её нет — строим для салона
  function innerShell(geo) {
    if (geo.inner) return geo.inner;
    var P = [], I = [], base = 0;
    [geo.paint, geo.trim].forEach(function (g) {
      var p = g.attributes.position, n = g.attributes.normal, ix = g.index.array;
      for (var v = 0; v < p.count; v++) P.push(p.getX(v) - n.getX(v) * 0.014, p.getY(v) - n.getY(v) * 0.014, p.getZ(v) - n.getZ(v) * 0.014);
      for (var k = 0; k < ix.length; k++) I.push(ix[k] + base);
      base += p.count;
    });
    var out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); out.setIndex(I); out.computeVertexNormals(); out.userData.keep = true;
    geo.inner = out; return out;
  }
  // руль: обод (круглый, плоский снизу, штурвал-«ярмо»), спицы, подушка с меткой
  function wheelMesh(type, R, rimM, hubM, accM, chromeM) {
    var g = new THREE.Group(), tube = type === "old" ? 0.011 : type === "big" ? 0.021 : 0.017;
    var addG = function (geo, mat, x, y, z) { var o = new THREE.Mesh(geo, mat); o.position.set(x || 0, y || 0, z || 0); g.add(o); return o; };
    if (type === "flat") {
      var gap = 0.62, tg = new THREE.TorusGeometry(R, tube, 8, 40, Math.PI * 2 - gap * 2); tg.rotateZ(-Math.PI / 2 + gap); addG(tg, rimM);
      var fl = new THREE.CylinderGeometry(tube, tube, 2 * R * Math.sin(gap), 8); fl.rotateZ(Math.PI / 2); addG(fl, rimM, 0, -R * Math.cos(gap));
    } else if (type === "yoke") {
      var pts = [[-R * 0.9, 0.085], [-R, 0.02], [-R * 0.97, -0.055], [-R * 0.72, -0.1], [0, -0.11], [R * 0.72, -0.1], [R * 0.97, -0.055], [R, 0.02], [R * 0.9, 0.085]].map(function (p) { return new THREE.Vector3(p[0], p[1], 0); });
      addG(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.02, 8), rimM);
      [-1, 1].forEach(function (sd) { var sp = addG(new THREE.BoxGeometry(R * 0.78, 0.03, 0.02), hubM, sd * R * 0.5, 0.045, -0.004); sp.rotation.z = -sd * 0.18; });
    } else addG(new THREE.TorusGeometry(R, tube, 8, 44), rimM);
    var spoke = function (a, w) { var s = addG(new THREE.BoxGeometry(R * 0.95, w || 0.026, 0.012), hubM, Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5, -0.004); s.rotation.z = a; return s; };
    if (type === "old" || type === "ev") { spoke(-0.12); spoke(Math.PI + 0.12); }
    else if (type === "big") { spoke(0.3, 0.032); spoke(Math.PI - 0.3, 0.032); spoke(-1.0, 0.032); spoke(-Math.PI + 1.0, 0.032); }
    else if (type === "muscle") { [-0.06, 0.06].forEach(function (d) { spoke(d); spoke(Math.PI + d); spoke(-Math.PI / 2 + d * 1.4, 0.014); }); }
    else if (type !== "yoke") { spoke(0); spoke(Math.PI); spoke(-Math.PI / 2, 0.04); }
    var hub = addG(new THREE.CylinderGeometry(R * (type === "yoke" ? 0.42 : 0.34), R * 0.36, 0.045, 24), hubM, 0, type === "yoke" ? 0.01 : 0, -0.016); hub.rotation.x = Math.PI / 2;
    var logo = addG(new THREE.CircleGeometry(R * 0.09, 18), accM, 0, type === "yoke" ? 0.01 : 0, -0.04); logo.rotation.y = Math.PI;
    if (type === "sport" || type === "flat" || type === "muscle") addG(new THREE.BoxGeometry(0.014, tube * 2.3, tube * 2.3), accM, 0, R, 0);
    if (type === "old") addG(new THREE.TorusGeometry(R * 0.56, 0.0045, 6, 36), chromeM, 0, 0, -0.012);
    return g;
  }
  function buildCockpit(r) {
    if (COCK.cvanp == null) COCK.cvanp = COCK.cvan;
    var m = r.m, md = r.model, C = COCK[md.id] || COCK.wasp, S = m.S, mats = sharedCarMats();
    var K = { g: new THREE.Group(), eye: new THREE.Object3D(), hide: [], C: C, lat: 0, lon: 0, t: 1, spin: null, leds: [], dice: null, da: 0, dv: 0, db: 0, dbv: 0, ph: null, pv: null, radio: "" };
    var accM = new THREE.MeshBasicMaterial({ color: col(C.acc).multiplyScalar(1.5) }), G = K.g;
    var add = function (geo, mat, x, y, z, parent) { var o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); (parent || G).add(o); return o; };
    if (m.bike) {
      m.piv.children[0].add(G);
      K.e0 = new THREE.Vector3(0, 1.24, -0.04); K.pitch = -0.12;
      // цветной экран над рулём
      K.cv = ownTex(512, 256);
      var dp = add(new THREE.PlaneGeometry(0.17, 0.085), new THREE.MeshBasicMaterial({ map: K.cv }), 0, 1.07, 0.52); faceTo(dp, K.e0);
      var nrm = K.e0.clone().sub(dp.position).normalize();
      var bk = add(new THREE.BoxGeometry(0.19, 0.105, 0.03), std(0x141519, 0.5, 0.3), 0, 0, 0); bk.position.copy(dp.position).addScaledVector(nrm, -0.017); bk.quaternion.copy(dp.quaternion);
      if (m.rider) K.hide.push(m.rider);
      m.glows.forEach(function (gl) { K.hide.push(gl); });
    } else {
      var F = S.F, cab = S.cab;
      m.body.add(G);
      var ez = C.open ? (cab[1] + cab[2]) / 2 + 0.01 : Math.min(cab[1] - 0.3, cab[0] - 0.75), xd = C.open ? 0 : F.half(ez) * 0.42;
      if (C.eye) { ez += C.eye[0]; xd *= C.eye[1]; }
      var ey = C.open ? F.top(ez) + 0.27 : Math.min(F.top(ez) - 0.085, Math.max(F.belt(ez) + 0.2, F.top(ez) - 0.1));
      K.e0 = new THREE.Vector3(xd, ey, ez); K.pitch = C.eye ? C.eye[2] : C.open ? -0.1 : -0.05;
      // простой салон из makeCar (кресла, коробка торпедо, бублик руля) и шлем пилота прячем — их заменяет настоящий
      m.body.children.forEach(function (o) { if (o.isMesh && (o.material === mats.seat || o.material === mats.cabin)) K.hide.push(o); });
      m.body.traverse(function (o) { if (o.userData.fpHide) K.hide.push(o); });
      if (m.helmet) m.helmet.forEach(function (o) { K.hide.push(o); });
      if (C.open) buildF1(K, m, C, ey, ez, accM);
      else buildCabin(K, m, md, C, xd, ey, ez, add, accM);
    }
    G.add(K.eye); K.eye.position.copy(K.e0); K.eye.rotation.set(K.pitch, Math.PI, 0, "YXZ");
    G.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.receiveShadow = !!o.userData.rs; } });
    return K;
  }
  function buildCabin(K, m, md, C, xd, ey, ez, add, accM) {
    var S = m.S, F = S.F, cab = S.cab, G = K.g, mats = sharedCarMats();
    var geo = carBody(CAR_STYLE[md.id] ? md.id : "x");
    var linerM = std(C.liner, 0.92, 0, { side: THREE.BackSide });
    add(innerShell(geo), linerM, 0, 0, 0);
    // второй слой ровно по кузову закрывает щели на стыках стоек
    var seamM = std(C.liner, 0.95, 0, { side: THREE.BackSide }); [geo.paint, geo.trim].forEach(function (g) { var q = g.clone(); q.userData = {}; add(q, seamM, 0, 0, 0); }); var tg = geo.trim.clone(); tg.userData = {}; add(tg, std(0x0c0d10, 0.6, 0.1), 0, 0, 0);   // чёрный кант виден только снаружи
    // рамы дверей изнутри: обивка поверх, чтобы не просвечивали стыки
    if (m.doors) m.doors.forEach(function (d) { d.inn.children.slice().forEach(function (o) { if (o.material !== mats.black) return; var g = o.geometry.clone(); g.userData = {}; var p = g.attributes.position, n = g.attributes.normal; for (var v = 0; v < p.count; v++) p.setXYZ(v, p.getX(v) - n.getX(v) * 0.012, p.getY(v) - n.getY(v) * 0.012, p.getZ(v) - n.getZ(v) * 0.012); d.inn.add(new THREE.Mesh(g, std(C.liner, 0.92, 0, { side: THREE.BackSide }))); }); });
    var dashM = std(C.dash, C.carbon ? 0.4 : 0.72, C.carbon ? 0.45 : 0.04), topM = std(C.top, 0.88, 0), darkM = std(0x111214, 0.6, 0.2), chromeM = std(0xe8ebef, 0.08, 1);
    var zW = cab[0], yW = F.top(zW), zD = Math.min(ez + 0.6, zW - 0.28), yD = Math.min(yW - 0.025, ey - 0.235), zF = zW + 0.05, hw = F.half(zD) * 0.93;
    // торпедо: профиль сбоку, вытянутый на всю ширину салона
    var sh = new THREE.Shape();
    sh.moveTo(zF, yD - 0.012); sh.lineTo(zD + 0.07, yD); sh.quadraticCurveTo(zD - 0.006, yD + 0.002, zD - 0.012, yD - 0.05);
    sh.lineTo(zD + 0.015, yD - 0.2); sh.quadraticCurveTo(zD + 0.045, yD - 0.33, zD + 0.16, yD - 0.4); sh.lineTo(zF, yD - 0.43); sh.closePath();
    var dg = new THREE.ExtrudeGeometry(sh, { depth: hw * 2, bevelEnabled: false, curveSegments: 8 }); dg.rotateY(-Math.PI / 2); dg.translate(hw, 0, 0);
    var dash = add(dg, dashM, 0, 0, 0); dash.userData.rs = true;
    // антибликовая верхняя панель
    var tp = add(new THREE.BoxGeometry(hw * 2 * 0.985, 0.006, zF - zD - 0.07), topM, 0, yD + 0.001, (zF + zD + 0.07) / 2); tp.userData.rs = true;
    if (yW - yD > 0.03) add(new THREE.BoxGeometry(hw * 2 * 1.02, yW - yD + 0.01, 0.02), topM, 0, (yW + yD) / 2 - 0.008, zW - 0.015);
    // строчка по краю
    add(new THREE.BoxGeometry(hw * 2 * 0.97, 0.003, 0.004), std(C.acc, 0.6, 0), 0, yD - 0.006, zD - 0.004);
    // руль и колонка
    var wz = Math.min(ez + 0.4, zD - 0.14), wy = ey - (C.wheel === "yoke" ? 0.27 : 0.33), R = { old: 0.2, sport: 0.175, muscle: 0.19, flat: 0.17, big: 0.2, ev: 0.18, yoke: 0.17 }[C.wheel] || 0.18;
    var rimM = std(C.rim, C.wheel === "muscle" ? 0.42 : C.wheel === "old" ? 0.35 : 0.8, 0), hubM = std(C.hub, 0.45, C.wheel === "muscle" ? 0.9 : 0.25);
    var wg = new THREE.Group(); wg.position.set(xd, wy, wz); wg.rotation.x = 0.4; G.add(wg);
    K.R = R; K.spin = wheelMesh(C.wheel, R, rimM, hubM, accM, chromeM); wg.add(K.spin);
    var colG = new THREE.CylinderGeometry(0.038, 0.05, 0.32, 12); colG.rotateX(Math.PI / 2); var cl = new THREE.Mesh(colG, darkM); cl.position.z = 0.18; wg.add(cl);
    if (C.paddles) [-1, 1].forEach(function (sd) { var p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.008), std(0x1a1b1e, 0.35, 0.55)); p.position.set(sd * 0.135, 0.03, 0.04); p.rotation.z = sd * 0.25; wg.add(p); });
    // щиток приборов под козырьком
    var cw = C.gauge === "ev" ? 0.24 : C.gauge === "hud" ? 0.27 : 0.34, ch = C.gauge === "ev" ? 0.1 : C.gauge === "hud" ? 0.085 : 0.17;
    K.cv = ownTex(512, Math.round(512 * ch / cw));
    var cy = C.gauge === "hud" ? yD + 0.05 : C.gauge === "ev" ? yD - 0.03 : yD - 0.05, cz = C.gauge === "hud" ? zD + 0.03 : zD - 0.035;
    var up = C.gauge === "hud" ? 0 : Math.max(0, ey - (C.gauge === "old" ? 0.56 : 0.51) * (cz - ez) - cy); cy += up;   // высокая посадка: щиток поднимаем, чтобы его было видно
    var clu = add(new THREE.PlaneGeometry(cw, ch), new THREE.MeshBasicMaterial({ map: K.cv }), xd, cy, cz); faceTo(clu, K.e0);
    var nrm = K.e0.clone().sub(clu.position).normalize();
    var back = add(new THREE.BoxGeometry(cw + 0.025, ch + 0.02, 0.035), C.gauge === "hud" ? topM : darkM, 0, 0, 0); back.position.copy(clu.position).addScaledVector(nrm, -0.019); back.quaternion.copy(clu.quaternion);
    if (C.gauge !== "hud" && C.gauge !== "ev") add(new THREE.BoxGeometry(cw + 0.06, up > 0.02 ? 0.02 : 0.035, up > 0.02 ? 0.12 : 0.17), topM, xd, yD + 0.05 + up, zD + (up > 0.02 ? 0.005 : 0.02));
    if (up > 0.02) add(new THREE.BoxGeometry(cw + 0.06, ch + up + 0.02, 0.12), topM, xd, yD + 0.045 + up / 2 - ch / 2, zD + 0.06);
    if (C.chrome) [-1, 1].forEach(function (sd) { var rg = add(new THREE.TorusGeometry(ch * 0.47, 0.006, 6, 32), chromeM, 0, 0, 0); rg.position.copy(clu.position).addScaledVector(nrm, 0.002); rg.position.x += sd * cw * 0.25; rg.quaternion.copy(clu.quaternion); });
    // проекция на лобовом у Призрака-X
    if (C.gauge === "hud") {
      K.hcv = ownTex(512, 192);
      var hud = add(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshBasicMaterial({ map: K.hcv, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), xd, ey - 0.03, ez + 0.5);
      faceTo(hud, K.e0); hud.renderOrder = 5;
    }
    // центральная консоль: экран у электрокаров, у остальных — магнитола с названием станции
    K.rcv = ownTex(512, 160);
    if (C.screen) {
      var sw = 0.26, shh = 0.15;
      var scr = add(new THREE.PlaneGeometry(sw, shh), new THREE.MeshBasicMaterial({ map: K.rcv }), 0.04, yD + 0.075, zD + 0.05); faceTo(scr, K.e0);
      var n2 = K.e0.clone().sub(scr.position).normalize(), sb = add(new THREE.BoxGeometry(sw + 0.016, shh + 0.016, 0.014), darkM, 0, 0, 0);
      sb.position.copy(scr.position).addScaledVector(n2, -0.009); sb.quaternion.copy(scr.quaternion);
      add(new THREE.CylinderGeometry(0.012, 0.016, 0.07, 8), darkM, 0.04, yD + 0.01, zD + 0.07);
    } else {
      var rad = add(new THREE.PlaneGeometry(0.17, 0.053), new THREE.MeshBasicMaterial({ map: K.rcv }), 0, yD - 0.13, zD + 0.005); faceTo(rad, K.e0);
      var n3 = K.e0.clone().sub(rad.position).normalize(), pan = add(new THREE.BoxGeometry(0.27, 0.15, 0.02), C.wood ? std(C.wood, 0.45, 0) : darkM, 0, 0, 0);
      pan.position.copy(rad.position).addScaledVector(n3, -0.011); pan.position.y -= 0.035; pan.quaternion.copy(rad.quaternion);
      [-1, 1].forEach(function (sd) { var kn = add(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 16), C.chrome || C.wood ? chromeM : std(0x2a2b2f, 0.4, 0.6), 0, 0, 0); kn.position.copy(pan.position).addScaledVector(n3, 0.014); kn.position.x += sd * 0.085; kn.position.y -= 0.035; kn.quaternion.copy(rad.quaternion); kn.rotateX(Math.PI / 2); });
    }
    // воздуховоды: круглые с хромом или узкая щель во всю ширину
    if (C.slimVent) add(new THREE.BoxGeometry(hw * 2 * 0.9, 0.011, 0.012), darkM, 0, yD - 0.035, zD - 0.014);
    else [xd + 0.27, 0.11, -0.11, -xd - 0.27].forEach(function (x) {
      var v = add(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 18), darkM, x, yD - 0.065, zD - 0.006); v.rotation.x = Math.PI / 2 - 0.15;
      var vr = add(new THREE.TorusGeometry(0.037, 0.0055, 6, 24), C.chrome || C.wood ? chromeM : std(C.acc, 0.5, 0.3), x, yD - 0.065, zD - 0.017); vr.rotation.x = -0.15;
      for (var k = -1; k <= 1; k++) add(new THREE.BoxGeometry(0.066, 0.004, 0.004), std(0x2a2b2f, 0.5, 0.4), x, yD - 0.065 + k * 0.017, zD - 0.018);
    });
    // деревянная вставка (Развалюха), ручка над бардачком (Мамонт)
    if (C.wood) add(new THREE.BoxGeometry(hw * 2 * 0.95, 0.04, 0.012), std(C.wood, 0.42, 0), 0, yD - 0.165, zD + 0.006);
    if (C.grab) { var gb = add(new THREE.TorusGeometry(0.09, 0.013, 6, 18, Math.PI), std(0x1a1b18, 0.7, 0), -xd, yD + 0.002, zD + 0.04); gb.scale.set(1.3, 0.55, 1); }
    // светящиеся полосы по торпедо и дверям
    var ambM = C.amb ? new THREE.MeshBasicMaterial({ color: col(C.acc).multiplyScalar(1.8) }) : std(C.dash, 0.6, 0.1);
    if (C.amb) add(new THREE.BoxGeometry(hw * 2 * 0.94, 0.005, 0.005), ambM, 0, yD - 0.095, zD - 0.006);
    [-1, 1].forEach(function (sd) {
      var zA = ez - 0.35, zB = zD, zm = (zA + zB) / 2, x = sd * (F.half(zm) + F.bulge(zm) * 0.55) * 0.9, y = F.belt(zm) - 0.035;
      if (!(m.doors && m.doors.length)) add(new THREE.BoxGeometry(0.05, 0.03, zB - zA), std(C.dash, 0.7, 0.05), x, y - 0.03, zm);
      if (!(m.doors && m.doors.length)) add(new THREE.BoxGeometry(0.006, 0.006, (zB - zA) * 0.92), C.amb ? ambM : std(C.acc, 0.55, 0.2), x - sd * 0.026, y - 0.02, zm);
    });
    // зеркало заднего вида и кубики на нём
    var mz = cab[1] - 0.05, my = F.top(mz) - 0.1;
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 6), darkM, 0, my + 0.05, mz + 0.01);
    var mb = add(new THREE.BoxGeometry(0.25, 0.066, 0.03), darkM, 0, my, mz); mb.rotation.x = 0.08; mb.rotation.y = 0.12;
    var mg = add(new THREE.PlaneGeometry(0.236, 0.054), std(0xb4bcc6, 0.04, 1, { envMapIntensity: 1.4 }), 0, my, mz - 0.016); mg.rotation.set(0.08, Math.PI + 0.12, 0);
    if (C.dice) {
      var piv = new THREE.Group(); piv.position.set(0.05, my - 0.034, mz - 0.005); G.add(piv); K.dice = piv;
      var str = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.11, 4), std(0x222222, 0.8, 0)); str.position.y = -0.055; piv.add(str);
      var pip = canvasTex(64, 64, function (g2, w2) { g2.fillStyle = "#f4f1ea"; g2.fillRect(0, 0, w2, w2); g2.fillStyle = "#1b1b1d"; [[16, 16], [48, 48], [32, 32], [48, 16], [16, 48]].forEach(function (p) { g2.beginPath(); g2.arc(p[0], p[1], 6, 0, 7); g2.fill(); }); });
      pip.userData.own = true;
      [-1, 1].forEach(function (sd) { var d = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.036), new THREE.MeshStandardMaterial({ map: pip, roughness: 0.95 })); d.position.set(sd * 0.022, -0.125 - (sd > 0 ? 0.012 : 0), 0); d.rotation.set(0.3 * sd, 0.6, 0.2); piv.add(d); });
    }
  }
  function buildF1(K, m, C, ey, ez, accM) {
    var S = m.S, F = S.F, G = K.g;
    var wz = ez + 0.42, wy = F.top(wz) + 0.04, wg = new THREE.Group(); wg.position.set(0, wy, wz); wg.rotation.x = 0.55; G.add(wg);
    var spin = K.spin = new THREE.Group(); K.R = 0.14; wg.add(spin);
    var cf = std(0x16171a, 0.35, 0.5), grip = std(0x1a1a1c, 0.88, 0);
    var plate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.03), cf); spin.add(plate);
    [-1, 1].forEach(function (sd) { var gr = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.027, 0.135, 10), grip); gr.position.set(sd * 0.14, -0.006, 0.004); gr.rotation.z = sd * 0.14; spin.add(gr); });
    K.cv = ownTex(256, 128);
    var scr = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.045), new THREE.MeshBasicMaterial({ map: K.cv })); scr.position.set(0, 0.008, -0.0157); scr.rotation.y = Math.PI; spin.add(scr);
    [[0xe8302a, -0.075, 0.03], [0x2f6fd6, 0.075, 0.03], [0xf2c230, -0.075, -0.025], [0x3fbf5f, 0.075, -0.025], [0xffffff, -0.055, -0.04], [0xff7a2f, 0.055, -0.04]].forEach(function (b) {
      var bt = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 12), std(b[0], 0.4, 0.1)); bt.rotation.x = Math.PI / 2; bt.position.set(b[1], b[2], -0.018); spin.add(bt); });
    for (var i = 0; i < 10; i++) { var lm = new THREE.MeshBasicMaterial({ color: 0x1a1a1a }), led = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.007, 0.006), lm); led.position.set(-0.063 + i * 0.014, 0.047, -0.016); spin.add(led); K.leds.push(lm); }
    // зеркала на боковых понтонах
    [-1, 1].forEach(function (sd) {
      var mz2 = ez + 0.6, mx = F.half(mz2) + 0.2, my2 = F.top(mz2) + 0.1;
      if (sd > 0) { var hoop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 40, Math.PI), cf); hoop.rotation.x = -Math.PI / 2 + 0.12; hoop.position.set(0, ey + 0.27, ez + 0.12); hoop.rotation.order = 'XYZ'; hoop.scale.y = -1.25; G.add(hoop); }
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.03), cf); arm.position.set(sd * (mx - 0.08), my2 - 0.03, mz2); arm.rotation.z = sd * 0.25; G.add(arm);
      var mh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.03), m.paint); mh.position.set(sd * mx, my2, mz2); G.add(mh);
      var mgl = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.038), std(0xb4bcc6, 0.04, 1)); mgl.position.set(sd * mx, my2, mz2 - 0.016); mgl.rotation.y = Math.PI - sd * 0.12; G.add(mgl);
    });
  }
  var DFONT = "'Barlow Condensed', 'Arial Narrow', sans-serif";
  function dialFace(g, cx, cy, R, o) {
    g.save();
    if (o.bezel) { var bg = g.createLinearGradient(cx, cy - R - 9, cx, cy + R + 9); bg.addColorStop(0, "#f6f8fa"); bg.addColorStop(0.5, "#7f868f"); bg.addColorStop(1, "#e2e6ea"); g.fillStyle = bg; g.beginPath(); g.arc(cx, cy, R + 9, 0, 7); g.fill(); }
    var fg = g.createRadialGradient(cx, cy - R * 0.3, R * 0.1, cx, cy, R); fg.addColorStop(0, o.face[0]); fg.addColorStop(1, o.face[1]); g.fillStyle = fg; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    var a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    if (o.red != null) { g.strokeStyle = "#e3261c"; g.lineWidth = R * 0.07; g.beginPath(); g.arc(cx, cy, R * 0.9, a0 + (a1 - a0) * o.red, a1); g.stroke(); }
    g.textAlign = "center"; g.textBaseline = "middle";
    for (var i = 0; i <= o.n * 2; i++) {
      var a = a0 + (a1 - a0) * i / (o.n * 2), big = i % 2 === 0, r0 = R * 0.95, r1 = R * (big ? 0.79 : 0.87);
      g.strokeStyle = o.ink; g.lineWidth = big ? 3.2 : 1.6; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke();
      if (big) { g.fillStyle = o.ink; g.font = "600 " + Math.round(R * 0.2) + "px " + DFONT; g.fillText(o.lab(i / 2), cx + Math.cos(a) * R * 0.63, cy + Math.sin(a) * R * 0.63); }
    }
    g.fillStyle = o.ink; g.globalAlpha = 0.8; g.font = "500 " + Math.round(R * 0.14) + "px " + DFONT; g.fillText(o.title, cx, cy + R * 0.42);
    g.restore();
  }
  function dialNeedle(g, cx, cy, R, f, c) {
    var a = Math.PI * 0.75 + Math.PI * 1.5 * clamp(f, 0, 1.02);
    g.save(); g.strokeStyle = c; g.lineWidth = R * 0.05; g.lineCap = "round"; g.shadowColor = c; g.shadowBlur = 10;
    g.beginPath(); g.moveTo(cx - Math.cos(a) * R * 0.14, cy - Math.sin(a) * R * 0.14); g.lineTo(cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86); g.stroke();
    g.shadowBlur = 0; g.fillStyle = "#0b0b0c"; g.beginPath(); g.arc(cx, cy, R * 0.1, 0, 7); g.fill(); g.restore();
  }
  var DIAL = {
    old: { bg: "#2a2018", face: ["#f3ead2", "#d6c8a4"], ink: "#2a2116", ned: "#d2461e", bezel: true },
    sport: { bg: "#0b0c0e", face: ["#1d1e22", "#08090b"], ink: "#f2f2f2", ned: "#ff3b2f" },
    muscle: { bg: "#08090a", face: ["#17181b", "#050506"], ink: "#f4efe2", ned: "#ff8a1f", bezel: true },
    suv: { bg: "#0b0d0b", face: ["#141814", "#050605"], ink: "#c9f59a", ned: "#ff6a3a" }
  };
  // приборы рисуются в холст 20 раз в секунду; статичные циферблаты — один раз
  function drawCluster(K, I) {
    var c = K.cv.image, g = c.getContext("2d"), w = c.width, h = c.height, st = K.C.gauge, acc = hexCss(K.C.acc), D = DIAL[st];
    if (D) {
      var R = h * 0.42, lx = w * 0.27, rx = w * 0.73, cyy = h * 0.52;
      if (!K.face || K.faceV !== I.vmax) {
        K.face = document.createElement("canvas"); K.face.width = w; K.face.height = h; K.faceV = I.vmax;
        var f = K.face.getContext("2d"); f.fillStyle = D.bg; f.fillRect(0, 0, w, h);
        var redF = I.red / (Math.ceil(I.red / 1000 + 1) * 1000);
        if (st === "old") dialFace(f, lx, cyy, R * 0.78, { face: D.face, ink: D.ink, bezel: D.bezel, n: 4, lab: function (i) { return ["0", "¼", "½", "¾", "1"][i]; }, title: "БЕНЗИН" });
        else dialFace(f, lx, cyy, R, { face: D.face, ink: D.ink, bezel: D.bezel, n: Math.ceil(I.red / 1000 + 1), lab: function (i) { return String(i); }, red: redF, title: "×1000 ОБ/МИН" });
        var vm = I.vmax, stp = vm > 280 ? 40 : 20;
        dialFace(f, rx, cyy, R, { face: D.face, ink: D.ink, bezel: D.bezel, n: vm / stp, lab: function (i) { return String(i * stp); }, title: "КМ/Ч" });
      }
      g.drawImage(K.face, 0, 0);
      dialNeedle(g, lx, cyy, st === "old" ? R * 0.78 : R, st === "old" ? 0.62 + Math.sin(K.t * 0.7) * 0.01 : I.rf, D.ned);
      dialNeedle(g, rx, cyy, R, I.kmh / I.vmax, D.ned);
      // посередине: передача и нитро
      g.fillStyle = D.ink; g.font = "700 " + Math.round(h * 0.2) + "px " + DFONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(I.gear, w / 2, h * 0.38);
      g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(w / 2 - 22, h * 0.56, 44, h * 0.3);
      g.fillStyle = I.b ? "#7fe6ff" : acc; var nh = h * 0.3 * I.n; g.fillRect(w / 2 - 22, h * 0.86 - nh, 44, nh);
      g.fillStyle = D.ink; g.font = "600 " + Math.round(h * 0.07) + "px " + DFONT; g.fillText("N₂O", w / 2, h * 0.93);
    } else if (st === "race") {
      // гоночный цифровой щиток: дуга оборотов сегментами, большая передача, скорость
      g.fillStyle = "#050607"; g.fillRect(0, 0, w, h);
      var segs = 30, cx = w / 2, cy2 = h * 0.95, RR = h * 0.85;
      for (var s = 0; s < segs; s++) {
        var a0 = Math.PI * (1.08 + 0.84 * s / segs), a1 = Math.PI * (1.08 + 0.84 * (s + 0.78) / segs), on = s / segs < I.rf / 0.98;
        var cc = s / segs > 0.86 ? "#ff3020" : s / segs > 0.7 ? "#ffc23a" : acc;
        g.strokeStyle = on ? cc : "rgba(255,255,255,0.07)"; g.lineWidth = h * 0.11; g.beginPath(); g.arc(cx, cy2, RR, a0, a1); g.stroke();
      }
      if (I.shift > 0.92 && (K.t * 12 | 0) % 2) { g.fillStyle = "rgba(60,140,255,0.35)"; g.fillRect(0, 0, w, h); }
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.font = "700 " + Math.round(h * 0.42) + "px " + DFONT; g.fillText(I.gear, cx, h * 0.55);
      g.font = "600 " + Math.round(h * 0.2) + "px " + DFONT; g.textAlign = "left"; g.fillText(I.kmh, w * 0.07, h * 0.82); g.font = "500 " + Math.round(h * 0.08) + "px " + DFONT; g.fillStyle = "#9aa0a8"; g.fillText("КМ/Ч", w * 0.07, h * 0.94);
      g.textAlign = "right"; g.fillStyle = I.b ? "#7fe6ff" : acc; g.fillRect(w * 0.93 - 100 * I.n, h * 0.8, 100 * I.n, h * 0.07); g.strokeStyle = "#444"; g.lineWidth = 2; g.strokeRect(w * 0.93 - 100, h * 0.8, 100, h * 0.07);
      g.fillStyle = "#9aa0a8"; g.fillText("НИТРО", w * 0.93, h * 0.94);
    } else if (st === "ev" || st === "hud") {
      var bgG = g.createLinearGradient(0, 0, 0, h); bgG.addColorStop(0, "#07131c"); bgG.addColorStop(1, "#02060a"); g.fillStyle = bgG; g.fillRect(0, 0, w, h);
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#eaf8ff"; g.font = "600 " + Math.round(h * 0.55) + "px " + DFONT; g.fillText(I.kmh, w * 0.5, h * 0.48);
      g.font = "500 " + Math.round(h * 0.15) + "px " + DFONT; g.fillStyle = "#7fbad6"; g.fillText("КМ/Ч", w * 0.5, h * 0.86);
      // мощность слева, батарея справа
      g.fillStyle = "rgba(57,211,255,0.15)"; g.fillRect(w * 0.06, h * 0.42, w * 0.26, h * 0.1); g.fillStyle = acc; g.fillRect(w * 0.06, h * 0.42, w * 0.26 * clamp(I.kmh / I.top, 0, 1), h * 0.1);
      g.fillStyle = "#7fbad6"; g.textAlign = "left"; g.fillText("D", w * 0.06, h * 0.22);
      g.strokeStyle = "#7fbad6"; g.lineWidth = 3; g.strokeRect(w * 0.7, h * 0.4, w * 0.22, h * 0.14); g.fillStyle = I.b ? "#ffffff" : acc; g.fillRect(w * 0.705, h * 0.415, w * 0.21 * I.n, h * 0.11);
      g.textAlign = "right"; g.fillStyle = "#7fbad6"; g.fillText(Math.round(I.n * 100) + "%", w * 0.92, h * 0.22);
      if (K.hcv) {
        var hc = K.hcv.image, hg = hc.getContext("2d"), W2 = hc.width, H2 = hc.height; hg.clearRect(0, 0, W2, H2);
        hg.textAlign = "center"; hg.textBaseline = "middle"; hg.fillStyle = "rgba(90,225,255,0.95)"; hg.shadowColor = "#39d3ff"; hg.shadowBlur = 14;
        hg.font = "600 " + Math.round(H2 * 0.62) + "px " + DFONT; hg.fillText(I.kmh, W2 * 0.36, H2 * 0.45);
        hg.font = "500 " + Math.round(H2 * 0.18) + "px " + DFONT; hg.fillText("КМ/Ч", W2 * 0.36, H2 * 0.88);
        hg.textAlign = "left"; hg.fillText(String(I.lap), W2 * 0.62, H2 * 0.25);
        hg.fillStyle = "rgba(90,225,255,0.25)"; hg.fillRect(W2 * 0.62, H2 * 0.45, W2 * 0.33, H2 * 0.12); hg.fillStyle = I.b ? "rgba(255,255,255,0.95)" : "rgba(90,225,255,0.95)"; hg.fillRect(W2 * 0.62, H2 * 0.45, W2 * 0.33 * I.n, H2 * 0.12);
        hg.fillText("НИТРО", W2 * 0.62, H2 * 0.8); hg.shadowBlur = 0; K.hcv.needsUpdate = true;
      }
    } else if (st === "f1") {
      g.fillStyle = "#030405"; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#fff"; g.font = "700 " + Math.round(h * 0.72) + "px " + DFONT; g.fillText(I.gear, w * 0.5, h * 0.52);
      g.font = "600 " + Math.round(h * 0.26) + "px " + DFONT; g.fillStyle = "#7fe6ff"; g.fillText(I.kmh, w * 0.17, h * 0.4); g.fillStyle = "#9aa0a8"; g.font = "500 " + Math.round(h * 0.14) + "px " + DFONT; g.fillText("КМ/Ч", w * 0.17, h * 0.7);
      g.fillStyle = "#ffd23f"; g.font = "600 " + Math.round(h * 0.24) + "px " + DFONT; g.fillText(I.lap, w * 0.83, h * 0.4); g.fillStyle = "#9aa0a8"; g.font = "500 " + Math.round(h * 0.14) + "px " + DFONT; 
      g.fillStyle = I.b ? "#7fe6ff" : acc; g.fillRect(w * 0.06, h * 0.86, w * 0.88 * I.n, h * 0.08);
      K.leds.forEach(function (lm, i) { var on = I.shift * 10 > i + 0.5, c2 = i < 4 ? 0x2bd35a : i < 7 ? 0xff3020 : 0x3d7bff; lm.color.copy(col(on ? ((I.shift > 0.95 && (K.t * 12 | 0) % 2) ? 0x3d7bff : c2) : 0x1a1a1a)).multiplyScalar(on ? 2.2 : 1); });
    } else if (st === "bike") {
      g.fillStyle = "#06050a"; g.fillRect(0, 0, w, h);
      var bars = 24; for (var b = 0; b < bars; b++) { var onB = b / bars < I.rf / 0.98; g.fillStyle = onB ? (b > bars * 0.82 ? "#ff3020" : acc) : "rgba(255,255,255,0.07)"; g.fillRect(w * 0.05 + b * (w * 0.9 / bars), h * (0.3 - b * 0.006), w * 0.9 / bars - 4, h * (0.08 + b * 0.006)); }
      g.textAlign = "right"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.font = "600 " + Math.round(h * 0.42) + "px " + DFONT; g.fillText(I.kmh, w * 0.62, h * 0.66);
      g.font = "500 " + Math.round(h * 0.12) + "px " + DFONT; g.fillStyle = "#b9a8d8"; g.textAlign = "left"; g.fillText("КМ/Ч", w * 0.64, h * 0.78);
      g.textAlign = "center"; g.fillStyle = acc; g.font = "700 " + Math.round(h * 0.4) + "px " + DFONT; g.fillText(I.gear, w * 0.85, h * 0.62);
      g.fillStyle = I.b ? "#7fe6ff" : acc; g.fillRect(w * 0.06, h * 0.88, w * 0.4 * I.n, h * 0.05);
    }
    K.cv.needsUpdate = true;
  }
  // магнитола и центральный экран: станция и что играет
  function drawRadio(K) {
    if (!K.rcv) return;
    var lab = typeof radioLabel === "function" ? radioLabel() : ["Радио выкл.", ""], key = lab.join("|");
    if (key === K.radio) return; K.radio = key;
    var c = K.rcv.image, g = c.getContext("2d"), w = c.width, h = c.height, acc = hexCss(K.C.acc);
    if (K.C.screen) {
      // экран: карта трассы, внизу — радио
      var bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0b1a26"); bg.addColorStop(1, "#050b11"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      if (TR.length) { var mnx = 1e9, mxx = -1e9, mnz = 1e9, mxz = -1e9; TR.forEach(function (p) { mnx = Math.min(mnx, p.x); mxx = Math.max(mxx, p.x); mnz = Math.min(mnz, p.z); mxz = Math.max(mxz, p.z); });
        var sc2 = Math.min(w * 0.9 / (mxx - mnx), h * 0.62 / (mxz - mnz)); g.strokeStyle = "rgba(57,211,255,0.85)"; g.lineWidth = 4; g.beginPath();
        TR.forEach(function (p, i) { var x = w / 2 + (p.x - (mnx + mxx) / 2) * sc2, y = h * 0.36 + (p.z - (mnz + mxz) / 2) * sc2; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); g.stroke(); }
      g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(0, h * 0.72, w, h * 0.28);
      g.fillStyle = acc; g.font = "600 " + Math.round(h * 0.13) + "px " + DFONT; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("♪ " + lab[0], w * 0.05, h * 0.8);
      g.fillStyle = "#cfe9f5"; g.font = "500 " + Math.round(h * 0.1) + "px " + DFONT; g.fillText(lab[1], w * 0.05, h * 0.93);
    } else {
      // магнитола: светящийся экранчик
      var retro = !!K.C.wood;
      g.fillStyle = retro ? "#1a1208" : "#05070a"; g.fillRect(0, 0, w, h);
      g.fillStyle = retro ? "#ffb347" : acc; g.font = "600 " + Math.round(h * 0.36) + "px " + DFONT; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(lab[0], w / 2, h * 0.38);
      g.globalAlpha = 0.75; g.font = "500 " + Math.round(h * 0.22) + "px " + DFONT; g.fillText(lab[1], w / 2, h * 0.76); g.globalAlpha = 1;
    }
    K.rcv.needsUpdate = true;
  }

  function cockpit(m, model) { var K = buildCockpit({ m: m, model: model }); K.C = Object.assign({ cluster: drawCluster, radio: drawRadio }, K.C); return K; }
  // параметры с тюнингом: ups — сохранение Виража ({ id машины: { деталь: уровень } })
  function effModel(m, ups) {
    var L = function (u) { return Math.min(UPMAX, (ups && ups[m.id] && ups[m.id][u]) | 0); };
    return Object.assign({}, m, {
      maxV: m.maxV * (1 + (m.engK || 0.05) * L("eng")), accel: m.accel * (1 + 0.08 * L("turbo")),
      grip: m.grip * (1 + 0.1 * L("tire")), turn: m.turn * (1 + 0.06 * L("steer")), mass: (m.mass0 || 1) * (1 + 0.12 * L("body"))
    });
  }
  return { MODELS: MODELS, CITY: CITY, bodyShader: bodyShader, make: makeCar, dispose: disposeCar, effModel: effModel, cockpit: cockpit, riderHome: riderHome };
  } };
})();
