// СОБРАНО АВТОМАТИЧЕСКИ из liga.html скриптом scripts/build-hero3d.js — не правь руками.
// window.CXHero.init(renderer) → { make(kind), avatarKind(), tick(c, dt, lookAt) } — герой Лиги Улиц в любой three.js-сцене.
(function () {
  "use strict";
  if (window.CXHero) return;
  window.CXHero = { init: function (renderer) {
  var TR = window.TR || function (s) { return s; };
  var GFX = { hi: true, scale: 1 }, REAL = true, HAIR_Q = "full";
  try { HAIR_Q = localStorage.getItem("liga-hairq") || (matchMedia("(pointer: coarse)").matches ? "lite" : "full"); } catch (e) { /* без памяти */ }
  var HAIR_K = HAIR_Q === "lite" ? 0.5 : 1, HAIR_W = HAIR_K < 1 ? 1.45 : 1;
  // слабое устройство (сборка героя дольше 2,5 с): дальше волосы попроще. В Лиге это ещё и запоминается, здесь — только до перезагрузки
  function hairLite(why) { if (HAIR_Q === "lite") return; HAIR_Q = "lite"; HAIR_K = 0.5; HAIR_W = 1.45; if (window.console) console.info("hero3d: волосы попроще (" + why + ")"); }
  var MAX_ANI = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
  var mode = "menu", player = null, enemies = [], lobby = null, camera = null, save = { owned: [] };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hex(n) { return "#" + n.toString(16).padStart(6, "0"); }
  function col(h) { return new THREE.Color(h).convertSRGBToLinear(); }
  function std(h, rough, metal, extra) { return new THREE.MeshStandardMaterial(Object.assign({ color: col(h), roughness: rough == null ? 0.8 : rough, metalness: metal || 0 }, extra || {})); }
  function basic(h, extra) { return new THREE.MeshBasicMaterial(Object.assign({ color: col(h) }, extra || {})); }
  // светящийся цвет: ярче единицы, чтобы после тонмаппинга оставался насыщенным
  function glowCol(h, k) { return col(h).multiplyScalar(k || 1.8); }
  function glowMat(h, k, extra) { return new THREE.MeshBasicMaterial(Object.assign({ color: glowCol(h, k) }, extra || {})); }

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
  function canvasTex(w, h, draw, linear) {
    var c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANI;
    if (!linear) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  // мелкий шум для пор кожи и ткани: накладываем узором поверх, чтобы не считать каждый пиксель
  var NOISE_TILE = (function () { var c = document.createElement("canvas"); c.width = c.height = 128; var g = c.getContext("2d"), im = g.createImageData(128, 128); for (var i = 0; i < 128 * 128; i++) { var k = 128 + (Math.random() - 0.5) * 120; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = k; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; })();
  function noiseOver(g, w, h, a) { g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = a; g.fillStyle = g.createPattern(NOISE_TILE, "repeat"); g.fillRect(0, 0, w, h); g.restore(); }
  function rgbStr(h, k, a) { var c = new THREE.Color(h); k = k == null ? 1 : k; return "rgba(" + Math.round(Math.min(255, c.r * 255 * k)) + "," + Math.round(Math.min(255, c.g * 255 * k)) + "," + Math.round(Math.min(255, c.b * 255 * k)) + "," + (a == null ? 1 : a) + ")"; }
  function radial(g, x, y, r, c0, c1) { var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function T(name) {
    if (TEX[name]) return TEX[name];
    var S = GFX.hi ? 512 : 256, t;
    if (name === "asphalt") {
      t = texFrom(S, S, function (u, v) {
        var n = NZ(u, v, 6, 4), fine = Math.random(), k = 66 + (n - 0.5) * 26 + (fine - 0.5) * 22;
        if (fine > 0.985) k += 40; else if (fine < 0.02) k -= 24;
        var crack = Math.abs(NZ2(u, v, 5, 4) - 0.5) < 0.006 ? -18 : 0;
        return [k + crack, k + 2 + crack, k + 6 + crack];
      });
    } else if (name === "asphaltR") {
      t = texFrom(S / 2, S / 2, function (u, v) { var k = 200 + (NZ(u, v, 6, 3) - 0.5) * 80 + (Math.random() - 0.5) * 50; return [k, k, k]; }, { linear: true });
    } else if (name === "plaza") {
      // площадь: плитка с затиркой, чуть разный оттенок у каждой
      t = texFrom(S, S, function (u, v) {
        var gu = u * 8, gv = v * 8, iu = Math.floor(gu), iv = Math.floor(gv), fu = gu - iu, fv = gv - iv;
        var off = (iv % 2) * 0.5; fu = (gu + off) - Math.floor(gu + off); iu = Math.floor(gu + off);
        var tint = NZ2((iu % 8) / 8 + 0.03, iv / 8 + 0.03, 8, 1), k = 112 + (tint - 0.5) * 30 + (NZ(u, v, 16, 3) - 0.5) * 22 + (Math.random() - 0.5) * 12;
        var grout = fu < 0.035 || fv < 0.05;
        if (grout) k = 66 + (Math.random() - 0.5) * 10;
        else if (fu < 0.09 || fv < 0.11) k -= 10;
        return [k * 1.02, k, k * 0.95];
      });
    } else if (name === "plazaR") {
      t = texFrom(S / 2, S / 2, function (u, v) { var gu = u * 8, gv = v * 8, off = (Math.floor(gv) % 2) * 0.5, fu = (gu + off) % 1, fv = gv % 1; var g = fu < 0.035 || fv < 0.05; var k = g ? 250 : 170 + (Math.random() - 0.5) * 50; return [k, k, k]; }, { linear: true });
    } else if (name === "sidewalk") {
      t = texFrom(S, S, function (u, v) {
        var fu = (u * 4) % 1, fv = (v * 4) % 1, k = 168 + (NZ(u, v, 8, 4) - 0.5) * 30 + (Math.random() - 0.5) * 16;
        if (fu < 0.02 || fv < 0.02) k -= 50;
        return [k, k * 0.99, k * 0.96];
      });
    } else if (name === "concrete") {
      t = texFrom(S, S, function (u, v) { var n = NZ(u, v, 5, 5), f = Math.random(), k = 150 + (n - 0.5) * 44 + (f - 0.5) * 18; return [k, k, k + 3]; });
    } else if (name === "grassDark") {
      t = texFrom(S, S, function (u, v) {
        var n = NZ(u, v, 8, 5), m = NZ2(u, v, 3, 3), blade = Math.random();
        var g = 0.5 + (n - 0.5) * 0.6 + (blade - 0.5) * 0.4, dry = Math.max(0, m - 0.55) * 2;
        return [(30 + 30 * dry) * g + 10, (52 + 8 * dry) * g + 14, (30 + 6 * dry) * g + 10];
      });
    } else if (name === "cobble") {
      t = texFrom(S, S, function (u, v) {
        var gu = u * 6, gv = v * 6, off = (Math.floor(gv) % 2) * 0.5, fu = (gu + off) % 1, fv = gv % 1;
        var d = Math.min(fu, 1 - fu, fv, 1 - fv), k = 92 + (NZ2(Math.floor(gu + off) / 6, Math.floor(gv) / 6, 6, 1) - 0.5) * 40 + (NZ(u, v, 12, 3) - 0.5) * 24;
        if (d < 0.07) k = 40 + d * 300; return [k * 0.98, k * 0.95, k];
      });
    } else if (name === "wood") {
      // доски пола: полосы по v, на каждой свой тон и волокна
      t = texFrom(S, S, function (u, v) {
        var row = Math.floor(v * 8), f = (v * 8) % 1, sh = (row * 0.37) % 1, along = (u + sh) % 1;
        var tone = 0.8 + NZ2(0.1, row / 8 + 0.05, 8, 1) * 0.4, grain = NZ(along * 0.25, v * 2, 16, 3), ring = Math.sin((grain * 14 + v * 60) * 1.0) * 0.5 + 0.5;
        var k = tone * (0.75 + grain * 0.35 + ring * 0.08);
        if (f < 0.04) k *= 0.35; if (Math.abs(along - 0.5) < 0.004) k *= 0.5;
        return [118 * k, 76 * k, 48 * k];
      });
    } else if (name === "woodDark") {
      t = texFrom(S / 2, S / 2, function (u, v) { var g = NZ(u * 0.3, v * 3, 12, 4), k = 0.6 + g * 0.5; return [90 * k, 58 * k, 38 * k]; });
    } else if (name === "stone") {
      t = texFrom(S, S, function (u, v) {
        var gv = v * 6, row = Math.floor(gv), off = (row % 2) * 0.5, gu = u * 3 + off, fu = gu % 1, fv = gv % 1;
        var d = Math.min(fu * 2, (1 - fu) * 2, fv, 1 - fv), k = 108 + (NZ2(Math.floor(gu) / 3, row / 6, 6, 1) - 0.5) * 36 + (NZ(u, v, 10, 4) - 0.5) * 30;
        if (d < 0.06) k = 50; return [k, k * 0.98, k * 1.04];
      });
    } else if (name === "brick") {
      t = texFrom(S, S, function (u, v) {
        var gv = v * 16, row = Math.floor(gv), off = (row % 2) * 0.5, gu = u * 8 + off, fu = gu % 1, fv = gv % 1;
        var mortar = fu < 0.06 || fv < 0.12, tone = NZ2(Math.floor(gu) / 8, row / 16, 16, 1), n = NZ(u, v, 16, 3);
        if (mortar) { var m = 170 + (n - 0.5) * 30; return [m, m * 0.97, m * 0.92]; }
        var k = 0.75 + tone * 0.4 + (n - 0.5) * 0.18; return [158 * k, 78 * k, 58 * k];
      });
    } else if (name === "metalBrushed") {
      t = texFrom(S / 2, S / 2, function (u, v) { var k = 180 + (NZ(u * 0.05, v, 64, 2) - 0.5) * 60 + (Math.random() - 0.5) * 20; return [k, k, k]; }, { linear: true });
    } else if (name === "fabric") {
      t = texFrom(128, 128, function (u, v, x, y) { var k = 228 + (NZ(u, v, 16, 2) - 0.5) * 30 + ((x + y) % 2 ? 8 : -8) + (Math.random() - 0.5) * 14; return [k, k, k]; });
    } else if (name === "beam") {
      t = canvasTex(64, 64, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.35, "rgba(255,255,255,0.35)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(0.65, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    } else if (name === "glow") {
      t = canvasTex(128, 128, function (g, w, h) { var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.22, "rgba(255,255,255,0.6)"); gr.addColorStop(0.55, "rgba(255,255,255,0.14)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    } else if (name === "spark") {
      t = canvasTex(64, 64, function (g, w, h) { var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    } else if (name === "smoke") {
      t = canvasTex(128, 128, function (g, w, h) {
        for (var k = 0; k < 16; k++) { var x = w / 2 + (Math.random() - 0.5) * 46, y = h / 2 + (Math.random() - 0.5) * 46, r = 18 + Math.random() * 28, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,0.32)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      });
    } else if (name === "blob") {
      t = canvasTex(128, 128, function (g, w, h) { var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(0,0,0,0.62)"); gr.addColorStop(0.5, "rgba(0,0,0,0.38)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    } else if (name === "ring") {
      // ударная волна: мягкое кольцо, ярче к внешнему краю
      t = canvasTex(256, 256, function (g, w, h) {
        var gr = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w / 2);
        gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.62, "rgba(255,255,255,0.08)"); gr.addColorStop(0.86, "rgba(255,255,255,0.55)"); gr.addColorStop(0.95, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      });
    } else if (name === "pad") {
      t = canvasTex(256, 256, function (g, w, h) {
        var gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gr.addColorStop(0, "rgba(255,255,255,0.10)"); gr.addColorStop(0.8, "rgba(255,255,255,0.22)"); gr.addColorStop(0.9, "rgba(255,255,255,0.95)"); gr.addColorStop(0.95, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 3;
        for (var k = 0; k < 24; k++) { var a = k / 24 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * h * 0.36); g.lineTo(w / 2 + Math.cos(a) * w * 0.41, h / 2 + Math.sin(a) * h * 0.41); g.stroke(); }
      });
    } else if (name === "slash") {
      // след удара: серп, яркий у кромки и прозрачный внутрь
      t = canvasTex(256, 64, function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.35)"); gr.addColorStop(0.9, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        var fade = g.createLinearGradient(0, 0, w, 0); fade.addColorStop(0, "rgba(0,0,0,1)"); fade.addColorStop(0.25, "rgba(0,0,0,0)"); fade.addColorStop(0.8, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgba(0,0,0,1)");
        g.globalCompositeOperation = "destination-out"; g.fillStyle = fade; g.fillRect(0, 0, w, h);
      });
    } else if (name === "web") {
      t = canvasTex(256, 256, function (g, w, h) {
        g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(235,240,250,0.85)"; g.lineWidth = 1.4;
        var cx = 0, cy = 0;
        for (var k = 0; k <= 8; k++) { var a = k / 8 * Math.PI / 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * w * 1.4, cy + Math.sin(a) * h * 1.4); g.stroke(); }
        for (var r = 22; r < w * 1.3; r += 18 + r * 0.08) { g.beginPath(); for (var k2 = 0; k2 <= 8; k2++) { var a2 = k2 / 8 * Math.PI / 2, rr = r * (0.94 + Math.sin(k2 * 2.1) * 0.04); var x = cx + Math.cos(a2) * rr, y = cy + Math.sin(a2) * rr; if (k2) g.quadraticCurveTo(cx + Math.cos(a2 - 0.1) * rr * 0.93, cy + Math.sin(a2 - 0.1) * rr * 0.93, x, y); else g.moveTo(x, y); } g.stroke(); }
      });
    }
    TEX[name] = t; return t;
  }

  // ---------- небо и окружение ----------

  var BOX = new THREE.BoxGeometry(1, 1, 1);
  var SPH = new THREE.SphereGeometry(0.5, 16, 12);
  var CONE = new THREE.ConeGeometry(0.5, 1, 8);
  var RING = new THREE.RingGeometry(0.88, 1, 48);
  var BLOB = new THREE.PlaneGeometry(1.7, 1.7);
  var BLOB_MAT = new THREE.MeshBasicMaterial({ map: T("blob"), transparent: true, depthWrite: false, toneMapped: false });
  var BAR_BG_G = new THREE.PlaneGeometry(1.2, 0.16);
  var BAR_FG_G = new THREE.PlaneGeometry(1.14, 0.1); BAR_FG_G.translate(0.57, 0, 0);
  var BAR_BG_M = new THREE.MeshBasicMaterial({ color: col(0x101014), depthTest: false, transparent: true, opacity: 0.85, toneMapped: false });
  var BAR_FG_M = new THREE.MeshBasicMaterial({ color: col(0xff3b4a), depthTest: false, toneMapped: false });

  // старые места кода, где ещё зовут lam(): теперь это PBR-материал в линейных цветах
  function lam(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: col(c), roughness: 0.82, metalness: 0 }, o || {})); }
  function part(geo, mat, sx, sy, sz, x, y, z, parent) {
    var m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz); m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  // тени: кто отбрасывает и кто принимает
  function shadowy(o, cast, recv) { o.traverse(function (m) { if (m.isMesh) { if (cast) m.castShadow = true; if (recv) m.receiveShadow = true; } }); return o; }


  // ================= HD-персонажи: геометрия =================
  // Тело собрано из гладких частей на суставах (плечо, локоть, бедро, колено), голова — деформированная сфера
  // с глазницами, скулами, подбородком; лицо нарисовано на текстуре, глаза, веки, нос и уши — объёмные.
  function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function M4(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new THREE.Vector3(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
  }
  // склейка частей в одну геометрию: позиции, нормали, uv (свои или «образец цвета»), цвета вершин
  // склейка частей: сразу в типизированные массивы, индексы разворачиваем на ходу, матрица и нормали считаются вручную
  var _nm3 = new THREE.Matrix3();
  function mergeParts(parts) {
    var total = 0;
    parts.forEach(function (p) { if (p && p.g) { if (!p.g.attributes.normal) p.g.computeVertexNormals(); total += p.g.index ? p.g.index.count : p.g.attributes.position.count; } });
    var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uvs = new Float32Array(total * 2), cols = new Float32Array(total * 3), o = 0;
    parts.forEach(function (p) {
      if (!p || !p.g) return;
      var g = p.g, a = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv ? g.attributes.uv.array : null, ca = g.attributes.color ? g.attributes.color.array : null;
      var idx = g.index ? g.index.array : null, cnt = idx ? idx.length : a.length / 3, c = p.c != null ? (p.c.isColor ? p.c : col(p.c)) : null;
      var e = p.m ? p.m.elements : null; if (e) _nm3.getNormalMatrix(p.m);
      var ne = _nm3.elements;
      for (var k = 0; k < cnt; k++, o++) {
        var i = idx ? idx[k] : k, x = a[i * 3], y = a[i * 3 + 1], z = a[i * 3 + 2], nx = n[i * 3], ny = n[i * 3 + 1], nz = n[i * 3 + 2];
        if (e) {
          var px = e[0] * x + e[4] * y + e[8] * z + e[12], py = e[1] * x + e[5] * y + e[9] * z + e[13], pz = e[2] * x + e[6] * y + e[10] * z + e[14];
          var qx = ne[0] * nx + ne[3] * ny + ne[6] * nz, qy = ne[1] * nx + ne[4] * ny + ne[7] * nz, qz = ne[2] * nx + ne[5] * ny + ne[8] * nz, ql = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1;
          x = px; y = py; z = pz; nx = qx / ql; ny = qy / ql; nz = qz / ql;
        }
        pos[o * 3] = x; pos[o * 3 + 1] = y; pos[o * 3 + 2] = z; nor[o * 3] = nx; nor[o * 3 + 1] = ny; nor[o * 3 + 2] = nz;
        if (p.uv) { uvs[o * 2] = p.uv[0]; uvs[o * 2 + 1] = p.uv[1]; } else if (uv) { uvs[o * 2] = uv[i * 2]; uvs[o * 2 + 1] = uv[i * 2 + 1]; }
        if (c) { cols[o * 3] = c.r; cols[o * 3 + 1] = c.g; cols[o * 3 + 2] = c.b; } else if (ca) { cols[o * 3] = ca[i * 3]; cols[o * 3 + 1] = ca[i * 3 + 1]; cols[o * 3 + 2] = ca[i * 3 + 2]; } else { cols[o * 3] = cols[o * 3 + 1] = cols[o * 3 + 2] = 1; }
      }
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    out.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    out.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    out.computeBoundingSphere();
    return out;
  }
  // нормали в совпадающих точках усредняем (шов сферы); ключ — число, без строк
  function weldNormals(g) {
    var a = g.attributes.position.array, n = g.attributes.normal.array, cnt = a.length / 3, map = new Map(), sum = [];
    for (var i = 0; i < cnt; i++) {
      var k = (Math.round(a[i * 3] * 2000) + 4000) * 64000000 + (Math.round(a[i * 3 + 1] * 2000) + 8000) * 8000 + (Math.round(a[i * 3 + 2] * 2000) + 4000);
      var s = map.get(k); if (s === undefined) { s = sum.length; map.set(k, s); sum.push(0, 0, 0); s = s; }
      sum[s] += n[i * 3]; sum[s + 1] += n[i * 3 + 1]; sum[s + 2] += n[i * 3 + 2];
      n[i * 3] = s; // временно: индекс суммы
    }
    for (var j = 0; j < cnt; j++) { var q = n[j * 3], l = Math.sqrt(sum[q] * sum[q] + sum[q + 1] * sum[q + 1] + sum[q + 2] * sum[q + 2]) || 1; n[j * 3] = sum[q] / l; n[j * 3 + 1] = sum[q + 1] / l; n[j * 3 + 2] = sum[q + 2] / l; }
    g.attributes.normal.needsUpdate = true; return g;
  }
  function colorize(g, fn) {
    var a = g.attributes.position, c = new Float32Array(a.count * 3);
    for (var i = 0; i < a.count; i++) { var v = fn(a.getX(i), a.getY(i), a.getZ(i), i); c[i * 3] = v.r; c[i * 3 + 1] = v.g; c[i * 3 + 2] = v.b; }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g;
  }
  // гладкая часть тела по профилю (радиус, высота); u — по кругу (перед в середине), v — по высоте
  function lathe(prof, segs, zk, xk) {
    var pts = prof.map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var g = new THREE.LatheGeometry(pts, segs || 14, Math.PI, Math.PI * 2);
    var a = g.attributes.position, uv = g.attributes.uv, ys = prof.map(function (p) { return p[1]; }), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    for (var i = 0; i < a.count; i++) {
      a.setZ(i, a.getZ(i) * (zk || 1)); a.setX(i, a.getX(i) * (xk || 1));
      uv.setY(i, (a.getY(i) - y0) / (y1 - y0 || 1));
    }
    g.computeVertexNormals(); return g;
  }
  function sph(r, ws, hs) { return new THREE.SphereGeometry(r, ws || 12, hs || 9); }
  function cyl(r0, r1, h, s) { return new THREE.CylinderGeometry(r0, r1, h, s || 10); }

  // ---------- голова ----------
  var HW = 0.17, HH = 0.222, HD = 0.205;
  function headParams(o) { return Object.assign({ w: 1, h: 1, d: 1, jaw: 1, chin: 1, brow: 1, cheek: 1, skull: 1, eyeD: 1, nose: 1, noseW: 1, socket: 1 }, o || {}); }
  // точка поверхности головы по долготе (0 — перед, + к правой руке) и широте
  function headPt(lon, lat, P, out) {
    var cl = Math.cos(lat), x = cl * Math.sin(lon), y = Math.sin(lat), z = cl * Math.cos(lon), r = 1, s, a, b;
    for (s = -1; s <= 1; s += 2) { a = (lon - s * 0.4) / 0.21; b = (lat - 0.07) / 0.15; r -= 0.06 * P.socket * Math.exp(-(a * a + b * b)); }
    a = (lat - 0.27) / 0.085; r += 0.04 * P.brow * Math.exp(-a * a) * Math.exp(-Math.pow(lon / 0.78, 4));
    for (s = -1; s <= 1; s += 2) { a = (lon - s * 0.78) / 0.3; b = (lat + 0.08) / 0.18; r += 0.035 * P.cheek * Math.exp(-(a * a + b * b)); }
    a = lon / 0.27; b = (lat + 0.47) / 0.075; r += 0.032 * Math.exp(-(a * a + b * b));
    a = lon / 0.36; b = (lat + 0.83) / 0.16; r += 0.035 * P.chin * Math.exp(-(a * a + b * b));
    if (P.sc && Math.abs(lon) < 1.65 && lat < 0.75 && lat > -1.2) r += sculpt(lon, lat, P) * P.sc;
    x *= r; y *= r; z *= r;
    var ov = P.oval || 0;
    if (ov && y < 0.12 + 0.2 * ov) { var tx = Math.min(1, (0.12 + 0.2 * ov - y) / (1.1 + 0.2 * ov)); x *= 1 - 0.09 * ov * Math.pow(tx, 1.2); }   // овал: сужение к подбородку начинается от скул
    if (y < 0.12) { var t = Math.min(1, (0.12 - y) / 1.1); x *= 1 - ((P.sc ? 0.19 : 0.3) - 0.28 * (P.jaw - 1)) * Math.pow(t, 1.35); z *= 1 - (z < 0 ? 0.2 : 0.04) * Math.pow(t, 1.5); y *= 1 - 0.06 * t; }
    if (z < 0 && (P.sc || y > -0.35)) z *= 1 + 0.12 * P.skull * (P.sc ? sstep(-0.62, -0.2, y) : 1);
    if (P.sc) { var fl = -0.86 + (0.32 - 0.08 * ov) * sstep(0.5, -0.4, z); if (y < fl) y = fl + (y - fl) * (0.12 + 0.3 * ov); }   // низ челюсти; у овала без резкого угла
    if (z > 0.52) z = 0.52 + (z - 0.52) * 0.72;
    if (y > 0.5) y = 0.5 + (y - 0.5) * 0.86;
    out = out || new THREE.Vector3(); out.set(x * HW * P.w, y * HH * P.h, z * HD * P.d); return out;
  }
  // рельеф лица: спинка и кончик носа, крылья ноздрей, губы с ложбинкой над верхней, складки у носа, ямка подбородка
  function sculpt(lon, lat, P) {
    var nk = P.nose, nw = P.noseW, r = 0, a, b, s, t, h, w, E = Math.exp, ag = Math.max(P.age || 0, P.hollow || 0), ov = P.oval || 0, lpk = P.lips == null ? 1 : P.lips;
    // перед лица плоский и широкий: лоб вертикальнее, челюстная дуга и подбородок выдвинуты вперёд, как у живого человека
    var front = E(-Math.pow(lon / 0.72, 4));
    // взрослый мужчина: лоб покатый, надбровье выступает сплошным валиком, челюсть широкая с углами, подбородок квадратный
    b = (lat - 0.44) / 0.16; r += 0.018 * front * E(-b * b);                                   // лоб
    b = (lat + 0.46) / 0.2; r += 0.032 * E(-Math.pow(lon / 0.5, 4) - b * b);                     // челюстная дуга под губами
    a = (1 - ov) * Math.pow(lon / 0.5, 4) + ov * Math.pow(lon / 0.47, 2); b = (lat + 0.8) / 0.13; r += 0.13 * P.chin * E(-a - b * b);     // подбородок: квадратный, у овала округлый
    a = lon / 0.04; b = (lat + 0.84) / 0.05; r -= 0.006 * P.chin * E(-a * a - b * b);           // лёгкая ямочка на подбородке
    a = lon / 0.12; b = (lat - 0.19) / 0.05; r += 0.022 * E(-a * a - b * b);                    // межбровье
    for (s = -1; s <= 1; s += 2) {
      a = (lon - s * 0.4) / 0.17; b = (lat - 0.06) / 0.1; r -= 0.035 * E(-a * a - b * b);       // глазницы глубже
      a = (lon - s * 0.36) / 0.24; b = (lat - 0.2) / 0.055; r += 0.042 * E(-a * a - b * b);     // надбровные дуги — мужские, тяжёлые
      a = (lon - s * 0.74) / 0.2; b = (lat + 0.04) / 0.07; r += 0.04 * E(-a * a - b * b);      // скулы — выше и резче
      a = (lon - s * 0.66) / 0.2; b = (lat + 0.36) / 0.13; r -= (0.02 + 0.02 * ag) * E(-a * a - b * b); // впадины щёк под скулами: лицо сухое, без детской пухлости
      a = (lon - s * 1.08) / 0.17; b = (lat - 0.28) / 0.14; r -= (0.008 + 0.02 * ag) * E(-a * a - b * b); // виски
      a = (lon - s * 1.14) / 0.15; b = (lat + 0.6) / 0.1; r += 0.055 * (1 - ov) * E(-a * a - b * b);       // углы нижней челюсти (у овала их нет)
    }
    a = lon / 0.08; b = (lat - 0.12) / 0.05; r -= 0.015 * E(-a * a - b * b);                    // переносица
    // нос: прямая спинка от переносицы, кончик-долька, крылья, ноздри
    t = (0.09 - lat) / 0.31;
    if (t > -0.3 && t < 1.5) {
      h = t < 0 ? 0.02 * Math.max(0, 1 + t / 0.3) : t <= 1 ? 0.02 + 0.17 * t : 0.19 * (0.5 + 0.5 * Math.cos(Math.min(1, (t - 1) / 0.32) * Math.PI));
      w = (0.06 + 0.05 * Math.min(1, Math.max(0, t))) * nw;
      a = lon / w; r += nk * h * E(-a * a);
    }
    a = lon / (0.07 * nw); b = (lat + 0.2 * nk) / 0.05; r += 0.045 * nk * E(-a * a - b * b);     // кончик носа
    for (s = -1; s <= 1; s += 2) {
      a = (lon - s * 0.1 * nw) / 0.05; b = (lat + 0.22 * nk) / 0.045; r += 0.07 * nk * E(-a * a - b * b);        // крылья носа
      a = (lon - s * 0.155 * nw) / 0.022; b = (lat + 0.2 * nk) / 0.06; r -= 0.03 * E(-a * a - b * b);           // складка у крыла
      a = (lon - s * 0.07 * nw) / 0.03; b = (lat + 0.265 * nk) / 0.018; r -= 0.014 * E(-a * a - b * b);         // ноздри
      a = (lon - s * (0.19 + (-0.24 - lat) * 0.3)) / 0.03; b = (lat + 0.36) / 0.12; r -= 0.018 * ag * E(-a * a - b * b); // носогубные складки — только с возрастом
      a = (lon - s * 0.245) / 0.03; b = (lat + 0.475) / 0.03; r -= (0.003 + 0.012 * ag) * E(-a * a - b * b);     // уголки рта
    }
    // губы: ложбинка над верхней, верхняя губа с бугорком, нижняя полнее, линия рта, ямка под губой
    a = lon / 0.03; b = (lat + 0.37) / 0.05; r -= 0.006 * E(-a * a - b * b);
    var lw = 0.245;
    b = (lat + 0.44) / 0.024; r += 0.016 * lpk * E(-Math.pow(lon / lw, 4) - b * b) * (1 + 0.1 * E(-Math.pow(lon / 0.05, 2)));
    b = (lat + 0.508) / 0.03; r += 0.026 * lpk * E(-Math.pow(lon / (lw * 0.85), 4) - b * b);
    b = (lat + 0.474) / (0.014 + 0.01 * (P.mouthD || 0)); r -= (0.014 + 0.012 * (1 - lpk) + 0.03 * (P.mouthD || 0)) * E(-Math.pow(lon / lw, 4) - b * b);
    b = (lat + 0.6) / 0.04; r -= 0.016 * E(-Math.pow(lon / 0.15, 2) - b * b);
    var sp = P.sport || 0;
    if (sp) {
      // спортивное лицо: мало жира — скулы резче, под ними впадины, по углам челюсти видны жевательные мышцы
      for (s = -1; s <= 1; s += 2) {
        a = (lon - s * 0.78) / 0.16; b = (lat + 0.02) / 0.06; r += 0.026 * sp * E(-a * a - b * b);      // скулы
        a = (lon - s * 0.72) / 0.17; b = (lat + 0.3) / 0.11; r -= 0.034 * sp * E(-a * a - b * b);       // впадины под скулами
        a = (lon - s * 1.08) / 0.12; b = (lat + 0.47) / 0.1; r += 0.012 * sp * (1 - 0.6 * ov) * E(-a * a - b * b);       // жевательные мышцы
        a = (lon - s * 1.04) / 0.18; b = (lat - 0.3) / 0.12; r -= 0.008 * sp * E(-a * a - b * b);       // сухие виски
        a = (lon - s * 0.3) / 0.12; b = (lat + 0.66) / 0.07; r += 0.01 * sp * (1 - ov) * E(-a * a - b * b);        // чёткая линия челюсти к подбородку
      }
      a = Math.pow(lon / 0.54, 4); b = (lat + 0.8) / 0.11; r += 0.024 * sp * (1 - ov) * E(-a - b * b);             // подбородок квадратный и чуть вперёд
      for (s = -1; s <= 1; s += 2) { a = (lon - s * 0.42) / 0.12; b = (lat + 0.76) / 0.08; r += 0.012 * sp * (1 - ov) * E(-a * a - b * b); }   // углы подбородка
      a = lon / 0.06; b = (lat - 0.0) / 0.05; r += 0.01 * sp * E(-a * a - b * b);                        // крепкая спинка носа
    }
    return r;
  }
  var _hp1 = new THREE.Vector3(), _hp2 = new THREE.Vector3(), _hp3 = new THREE.Vector3();
  function headNormal(lon, lat, P, out) {
    var e = 0.01; headPt(lon - e, lat, P, _hp1); headPt(lon + e, lat, P, _hp2); _hp2.sub(_hp1);
    headPt(lon, lat - e, P, _hp1); headPt(lon, lat + e, P, _hp3); _hp3.sub(_hp1);
    out = out || new THREE.Vector3(); out.crossVectors(_hp2, _hp3);
    if (out.lengthSq() < 1e-12) { headPt(lon, lat, P, out); }
    return out.normalize();
  }
  // сфера с деформацией головы; off — насколько отодвинуть наружу (для волос, шлемов, капюшонов)
  // cover(lon, lat) → 0..1: где 1 — оболочка над кожей на off, где 0 — утоплена под кожу; край — линия пересечения, гладкая
  function headSphere(P, ws, hs, off, cover) {
    var g = new THREE.SphereGeometry(1, ws, hs, -Math.PI / 2, Math.PI * 2), a = g.attributes.position, uvA = g.attributes.uv, nv = new THREE.Vector3(), pv = new THREE.Vector3();
    var C = [];
    for (var i = 0; i < a.count; i++) {
      var x = a.getX(i), y = a.getY(i), z = a.getZ(i), lat = Math.asin(Math.max(-1, Math.min(1, y))), lon = Math.atan2(x, z);
      if (P.sc) { var l0 = uvA.getX(i) * Math.PI * 2 - Math.PI; lon = l0 - 0.6 * Math.sin(l0); uvA.setX(i, (lon + Math.PI) / (Math.PI * 2)); }  // сетка гуще спереди, где лицо
      var c = cover ? +cover(lon, lat) : 1; C.push(c);
      headPt(lon, lat, P, pv);
      var o = off ? (typeof off === "function" ? off(lon, lat) : off) : 0, oo = c * o - (1 - c) * 0.03;
      if (oo) { headNormal(lon, lat, P, nv); pv.addScaledVector(nv, oo); }
      a.setXYZ(i, pv.x, pv.y, pv.z);
    }
    if (cover) {
      var idx = g.index.array, out = [];
      for (var t = 0; t < idx.length; t += 3) { var i0 = idx[t], i1 = idx[t + 1], i2 = idx[t + 2]; if (C[i0] > 0.01 || C[i1] > 0.01 || C[i2] > 0.01) out.push(i0, i1, i2); }
      g.setIndex(out);
    }
    g.computeVertexNormals();
    return weldNormals(g.toNonIndexed());
  }

  // ---------- текстура лица ----------
  // развёртка сферы: x — долгота (перед в середине), y — широта; внизу под подбородком спрятаны «образцы» цвета для носа, ушей, век
  var SW = { skin: 0, nose: 1, ear: 2, neck: 3, lid: 4, lash: 5, knit: 6, mask: 7, lip: 8, scalp: 9, dark: 10, hood: 11, wet: 12, lidc: 13 };
  function swUV(k) { return [(k + 0.5) / 16, 0.022]; }
  function paintFace(F) {
    // лица героев крупно видны в карточках — им чёткая текстура; врагам хватит половины
    var W = F.texW || (GFX.hi && F.big ? (REAL ? 2048 : 1024) : 512), H = W / 2, sc = W / 1024;
    var X = function (lon) { return (lon + Math.PI) / (Math.PI * 2) * W; }, Y = function (lat) { return (0.5 - lat / Math.PI) * H; }, R = function (r) { return r * W / (Math.PI * 2); };
    var skin = new THREE.Color(F.skin), canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
    var g = canvas.getContext("2d");
    // основа кожи с порами и пятнами
    var bw = W / 4, bh = H / 4, lc = document.createElement("canvas"); lc.width = bw; lc.height = bh;
    var lg = lc.getContext("2d"), im = lg.createImageData(bw, bh), d = im.data, sr = skin.r * 255, sg = skin.g * 255, sb = skin.b * 255, var2 = F.blotch || 0;
    for (var y = 0; y < bh; y++) for (var x = 0; x < bw; x++) {
      var u = x / bw, v = y / bh, n = NZ(u, v, 24, 2) - 0.5, big = NZ2(u, v, 6, 3) - 0.5;
      var k = 1 + n * 0.08 + big * (0.06 + var2 * 0.5), o = (y * bw + x) * 4;
      var rr = sr * k, gg = sg * k * (1 - var2 * big * 0.4), bb = sb * k * (1 + var2 * big * 0.5);
      d[o] = Math.max(0, Math.min(255, rr)); d[o + 1] = Math.max(0, Math.min(255, gg)); d[o + 2] = Math.max(0, Math.min(255, bb)); d[o + 3] = 255;
    }
    lg.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(lc, 0, 0, W, H);
    noiseOver(g, W, H, 0.12);
    function blob(lon, lat, rx, ry, color, a) {
      g.save(); g.translate(X(lon), Y(lat)); g.scale(1, ry / rx);
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, R(rx)); gr.addColorStop(0, rgbStr(color, 1, a)); gr.addColorStop(1, rgbStr(color, 1, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R(rx), 0, Math.PI * 2); g.fill(); g.restore();
    }
    var dark = skin.clone().multiplyScalar(0.55).getHex(), red = new THREE.Color(F.skin).lerp(new THREE.Color(0xd04a40), 0.5).getHex();
    // объём: лоб светлее, скулы и нос розовее, вокруг глаз и под бровями тень, шея темнее
    blob(0, 0.42, 0.55, 0.22, new THREE.Color(F.skin).lerp(new THREE.Color(0xffffff), 0.25).getHex(), 0.35);
    [-1, 1].forEach(function (s) {
      blob(s * 0.6, -0.2, 0.26, 0.17, red, 0.22 * (F.blush == null ? 1 : F.blush));
      blob(s * 0.4, 0.08, 0.26, 0.15, F.socket || dark, F.socketA || 0.32);
      blob(s * 0.4, 0.2, 0.25, 0.07, dark, 0.22);
      blob(s * 1.45, -0.05, 0.16, 0.22, red, 0.3 * (F.blush == null ? 1 : F.blush));
    });
    blob(0, -0.15, 0.1, 0.12, red, 0.25);
    g.fillStyle = (function () { var gr = g.createLinearGradient(0, Y(-0.55), 0, Y(-1.2)); gr.addColorStop(0, rgbStr(dark, 1, 0)); gr.addColorStop(1, rgbStr(dark, 1, 0.45)); return gr; })();
    g.fillRect(0, Y(-0.55), W, Y(-1.2) - Y(-0.55));
    if (F.P) {
      // живой цвет: кончик и крылья носа краснее, под глазами чуть сиреневая тень, губы-ободок
      var bl = F.blush == null ? 1 : F.blush;
      blob(0, -0.21, 0.14, 0.07, red, 0.3 * bl);
      [-1, 1].forEach(function (s) { blob(s * 0.4, -0.03, 0.15, 0.045, 0x7a5868, 0.05 + 0.12 * (F.age || 0)); blob(s * 0.1, -0.23, 0.05, 0.04, red, 0.3 * bl); });
      if (bl > 0 && F.knit == null) {
        // живая кожа: лоб чуть желтее, уши и кончик носа розовее, у мужчин сизая тень выбритой щетины на челюсти и над губой
        blob(0, 0.45, 0.6, 0.2, 0xd8b47a, 0.08);
        // несколько родинок и пятнышек — у живых людей кожа не идеальная (место у каждого героя своё, но всегда одно и то же)
        var ms = Math.round(new THREE.Color(F.skin).r * 997 + (F.iris || 0) % 101), mr = function () { ms = (ms * 16807) % 2147483647; return (ms - 1) / 2147483646; };
        for (var mo = 0; mo < 4; mo++) { var mlo = (mr() - 0.5) * 2.2, mla = -0.1 - mr() * 0.9; if (Math.abs(mlo) < 0.3 && mla > -0.6) mlo += 0.5 * Math.sign(mlo || 1); g.fillStyle = rgbStr(0x5a3424, 1, 0.35 + mr() * 0.3); g.beginPath(); g.arc(X(mlo), Y(mla), (1.2 + mr() * 1.6) * sc, 0, Math.PI * 2); g.fill(); }
        for (var sp2 = 0; sp2 < 26; sp2++) { var slo = (mr() - 0.5) * 2.4, sla = 0.5 - mr() * 1.4; blob(slo, sla, 0.03 + mr() * 0.04, 0.025, red, 0.06 + mr() * 0.06); }
        [-1, 1].forEach(function (s) { blob(s * 1.45, -0.05, 0.2, 0.25, red, 0.18); });
      }
      bakeCavity(g, F.P, W, H);
    }
    // морщины
    if (F.age) {
      g.strokeStyle = rgbStr(dark, 1, 0.22 * F.age); g.lineWidth = 2 * sc;
      [0.36, 0.42, 0.48].forEach(function (la) { g.beginPath(); g.moveTo(X(-0.45), Y(la)); g.quadraticCurveTo(X(0), Y(la + 0.02), X(0.45), Y(la)); g.stroke(); });
      [-1, 1].forEach(function (s) {
        g.beginPath(); g.moveTo(X(s * 0.1), Y(-0.24)); g.quadraticCurveTo(X(s * 0.24), Y(-0.36), X(s * 0.2), Y(-0.5)); g.stroke();
        for (var k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X(s * 0.6), Y(0.08 + (k - 1) * 0.04)); g.lineTo(X(s * 0.7), Y(0.06 + (k - 1) * 0.07)); g.stroke(); }
      });
    }
    // щетина / борода тенью
    if (F.P && F.blush !== 0 && F.knit == null) {
      // короткая щетина: тёмная тень по форме бороды с мягким краем и густые волоски поверх — видна, но это ещё не борода
      var sv = F.stubble != null ? F.stubble : 0.3, sC = new THREE.Color(F.stubbleC || F.hair || 0x2a2622).lerp(new THREE.Color(0x3a424e), 0.22);
      var beardW = function (lo3, la3) {
        var al3 = Math.abs(lo3), top3 = -0.26 + 0.32 * sstep(0.5, 1.35, al3), w3 = sstep(top3 + 0.03, top3 - 0.12, la3) * sstep(-1.3, -0.95, la3) * sstep(1.58, 1.28, al3);
        var lipD = Math.pow(lo3 / 0.27, 2) + Math.pow((la3 + 0.475) / 0.09, 2); if (lipD < 1) w3 *= sstep(0.55, 1, lipD);
        return w3;
      };
      var mw = W >> 3, mh = H >> 3, mc = document.createElement("canvas"); mc.width = mw; mc.height = mh;
      var mg = mc.getContext("2d"), mi = mg.createImageData(mw, mh), md = mi.data;
      for (var yy = 0; yy < mh; yy++) for (var xx = 0; xx < mw; xx++) {
        var w4 = beardW((xx + 0.5) / mw * Math.PI * 2 - Math.PI, (0.5 - (yy + 0.5) / mh) * Math.PI), o4 = (yy * mw + xx) * 4;
        md[o4] = sC.r * 255; md[o4 + 1] = sC.g * 255; md[o4 + 2] = sC.b * 255; md[o4 + 3] = Math.round(w4 * (0.12 + 0.17 * sv) * 255);
      }
      mg.putImageData(mi, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.drawImage(mc, 0, 0, W, H); g.restore();
      // волоски: короткие чёрточки по направлению роста (на щеках вниз и к челюсти, на шее вниз), гуще всего на подбородке и над губой
      var dotA = [0.06, 0.09, 0.12, 0.15].map(function (a) { return rgbStr(sC.getHex(), 0.42, a * (0.55 + sv)); });
      for (var i3 = 0; i3 < 52000 * sv * sc * sc; i3++) {
        var lo5 = (Math.random() - 0.5) * 3.2, la5 = 0.1 - Math.random() * 1.45, bw5 = beardW(lo5, la5);
        if (Math.random() > bw5 * bw5) continue;
        var hx = X(lo5), hy = Y(la5), hl = (1.1 + Math.random() * 1.3) * sc, hs = lo5 > 0 ? 1 : -1;
        g.strokeStyle = dotA[i3 & 3]; g.lineWidth = 0.8 * sc;
        g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + hs * hl * 0.35 * Math.min(1, Math.abs(lo5) * 1.5), hy + hl); g.stroke();
      }
    } else if (F.stubble) {
      var stc = [0, 1, 2, 3].map(function (q) { return rgbStr(F.stubbleC || 0x2a2622, 1, 0.18 + q * 0.07); });
      for (var i = 0; i < 9000 * F.stubble * sc * sc; i++) {
        var lo = (Math.random() - 0.5) * 2.6, la = -0.25 - Math.random() * 0.75;
        var inBeard = la < -0.3 || Math.abs(lo) > 0.85; if (!inBeard || (Math.abs(lo) < 0.24 && la > -0.56 && la < -0.38)) continue;
        if (Math.abs(lo) > 1.2 && la > -0.1) continue;
        g.fillStyle = stc[i & 3]; g.fillRect(X(lo), Y(la), 1.6 * sc, 1.6 * sc);
      }
    }
    // губы
    if (!F.noLips) {
      var lip = F.lip || new THREE.Color(F.skin).lerp(new THREE.Color(0xb04a4a), 0.45).getHex(), lw = F.lipW || 0.17, ly = -0.47;
      g.save(); g.fillStyle = rgbStr(lip, 0.92, 0.95);
      g.beginPath(); g.moveTo(X(-lw), Y(ly)); g.quadraticCurveTo(X(-lw * 0.5), Y(ly + 0.045), X(-0.025), Y(ly + 0.03)); g.lineTo(X(0), Y(ly + 0.022)); g.lineTo(X(0.025), Y(ly + 0.03));
      g.quadraticCurveTo(X(lw * 0.5), Y(ly + 0.045), X(lw), Y(ly)); g.quadraticCurveTo(X(0), Y(ly - 0.012), X(-lw), Y(ly)); g.fill();
      g.fillStyle = rgbStr(lip, 1, 0.95);
      g.beginPath(); g.moveTo(X(-lw * 0.92), Y(ly - 0.004)); g.quadraticCurveTo(X(0), Y(ly - 0.012), X(lw * 0.92), Y(ly - 0.004)); g.quadraticCurveTo(X(lw * 0.5), Y(ly - 0.07), X(0), Y(ly - 0.072)); g.quadraticCurveTo(X(-lw * 0.5), Y(ly - 0.07), X(-lw * 0.92), Y(ly - 0.004)); g.fill();
      g.strokeStyle = rgbStr(lip, 0.42, 0.9); g.lineWidth = 2.2 * sc; g.beginPath(); g.moveTo(X(-lw), Y(ly)); g.quadraticCurveTo(X(0), Y(ly - (F.smile || 0) * 0.03 - 0.008), X(lw), Y(ly + (F.frown || 0) * -0.02)); g.stroke();
      g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.ellipse(X(0.02), Y(ly - 0.042), R(0.06), R(0.012), 0, 0, Math.PI * 2); g.fill();
      if (F.P) { g.strokeStyle = rgbStr(lip, 0.6, 0.18); g.lineWidth = 0.8 * sc; for (var ll = 0; ll < 46; ll++) { var lx = (Math.random() - 0.5) * 2 * lw * 0.9, up2 = Math.random() < 0.45; g.beginPath(); g.moveTo(X(lx), Y(up2 ? ly + 0.006 : ly - 0.006)); g.lineTo(X(lx + (Math.random() - 0.5) * 0.01), Y(up2 ? ly + 0.03 : ly - 0.045)); g.stroke(); } }
      g.restore();
    }
    // приоткрытая пасть (Бездна): тёмная щель в коже, к краям сужается, внутри слабое фиолетовое свечение глотки
    if (F.P && F.mouthSlit) {
      var mw = F.mouthSlit, my = -0.474;
      g.save(); g.beginPath(); g.moveTo(X(-mw), Y(my));
      g.quadraticCurveTo(X(0), Y(my + 0.13), X(mw), Y(my)); g.quadraticCurveTo(X(0), Y(my - 0.13), X(-mw), Y(my)); g.closePath();
      var mg = g.createLinearGradient(0, Y(my + 0.07), 0, Y(my - 0.07)); mg.addColorStop(0, "#07020c"); mg.addColorStop(0.5, "#24083a"); mg.addColorStop(1, "#07020c");
      g.fillStyle = mg; g.fill(); g.strokeStyle = "rgba(0,0,0,0.6)"; g.lineWidth = 2 * sc; g.stroke(); g.restore();
    }
    // закрытое веко (видно, когда моргает): тон чуть темнее и линия ресниц
    [-1, 1].forEach(function (s) {
      blob(s * 0.4, 0.07, 0.11, 0.07, dark, 0.35);
      g.strokeStyle = rgbStr(F.brow || 0x2a1d16, 0.7, 0.85); g.lineWidth = 2.4 * sc;
      g.beginPath(); g.moveTo(X(s * 0.4 - 0.09), Y(0.06)); g.quadraticCurveTo(X(s * 0.4), Y(0.04), X(s * 0.4 + 0.09), Y(0.065)); g.stroke();
    });
    // брови: штрихи вдоль роста волос
    if (F.brow != null && !F.noBrow) {
      var bc = F.brow, thick = F.browT || 1, ang = F.angry || 0, bcs = [0, 1, 2, 3, 4, 5].map(function (q) { return rgbStr(bc, 0.8 + (q % 3) * 0.2, 0.55 + Math.floor(q / 3) * 0.3); });
      [-1, 1].forEach(function (s) {
        var nB = F.P ? 160 : 90;
        for (var k = 0; k < nB * thick; k++) {
          var t = Math.random(), lo = s * (0.17 + t * 0.47), arch = Math.sin(t * Math.PI) * (F.P ? 0.016 : 0.03), la = (F.P ? 0.222 : 0.235) + arch - ang * (1 - t) * (F.P ? 0.05 : 0.06) + (Math.random() - 0.5) * 0.035 * thick * (F.P ? 1.1 - t * 0.5 : 1);
          if (F.P) {
            // волоски растут от переносицы вверх, к хвосту брови ложатся вбок; у начала брови реже
            if (t < 0.12 && Math.random() > t / 0.12) continue;
            var ang2 = t < 0.2 ? 1.25 : 0.35 + Math.random() * 0.25, ln = (0.022 + Math.random() * 0.02);
            g.strokeStyle = bcs[k % 6]; g.globalAlpha = 0.12 + Math.random() * 0.14; g.lineWidth = (0.7 + Math.random() * 0.6) * sc;
            g.beginPath(); g.moveTo(X(lo), Y(la)); g.lineTo(X(lo + s * Math.cos(ang2) * ln), Y(la + Math.sin(ang2) * ln * 0.55)); g.stroke(); g.globalAlpha = 1;
            continue;
          }
          g.strokeStyle = bcs[k % 6]; g.lineWidth = (1.4 + Math.random()) * sc;
          g.beginPath(); g.moveTo(X(lo), Y(la)); g.lineTo(X(lo + s * 0.03), Y(la + 0.012)); g.stroke();
        }
      });
    }
    // веснушки, шрамы, раскраска
    if (F.freckles) for (var f2 = 0; f2 < 160 * F.freckles; f2++) { var flo = (Math.random() - 0.5) * 1.3, fla = -0.05 - Math.random() * 0.25; g.fillStyle = rgbStr(0x9a5a34, 1, 0.35 + Math.random() * 0.3); g.beginPath(); g.arc(X(flo), Y(fla), (1 + Math.random() * 1.6) * sc, 0, Math.PI * 2); g.fill(); }
    (F.scars || []).forEach(function (s2) {
      g.strokeStyle = rgbStr(0x9a4a48, 1, 0.7); g.lineWidth = 4 * sc; g.beginPath(); g.moveTo(X(s2[0]), Y(s2[1])); g.lineTo(X(s2[2]), Y(s2[3])); g.stroke();
      g.strokeStyle = rgbStr(0xf0c0b0, 1, 0.55); g.lineWidth = 1.6 * sc; g.beginPath(); g.moveTo(X(s2[0]), Y(s2[1])); g.lineTo(X(s2[2]), Y(s2[3])); g.stroke();
      if (s2[4]) { g.strokeStyle = rgbStr(0x2a1a14, 1, 0.8); g.lineWidth = 1.2 * sc; for (var q = 0.15; q < 1; q += 0.18) { var mx = s2[0] + (s2[2] - s2[0]) * q, my = s2[1] + (s2[3] - s2[1]) * q; g.beginPath(); g.moveTo(X(mx - 0.02), Y(my - 0.025)); g.lineTo(X(mx + 0.02), Y(my + 0.025)); g.stroke(); } }
    });
    if (F.paint) F.paint(g, X, Y, R, sc);
    // кожа головы под волосами — цвета волос, чтобы в просветах не было лысины
    if (F.hair != null) {
      // у героев крупным планом край размыт: волосы у лба редеют постепенно
      var hsteps = F.P ? [[0.06, 0.16], [0.04, 0.16], [0.02, 0.18], [0, 0.2], [-0.015, 0.14], [-0.03, 0.1]] : [[0, 1]];
      hsteps.forEach(function (hs) {
        g.save(); g.fillStyle = rgbStr(F.hair, 0.8, hs[1]);
        g.beginPath(); g.moveTo(0, Y(F.hairBack == null ? -0.5 : F.hairBack));
        for (var hl = -Math.PI; hl <= Math.PI + 0.001; hl += 0.05) { var la2 = hairline(hl, F) + hs[0]; g.lineTo(X(hl), Y(la2)); }
        g.lineTo(W, 0); g.lineTo(0, 0); g.closePath(); g.fill(); g.restore();
      });
    }
    // балаклава: всё вязаное, кроме прорези для глаз
    if (F.knit != null) {
      g.save(); g.beginPath(); g.rect(0, 0, W, H);
      g.ellipse(X(0), Y(0.075), R(0.72), R(0.115), 0, 0, Math.PI * 2);
      if (F.mouthHole) g.ellipse(X(0), Y(-0.47), R(0.22), R(0.06), 0, 0, Math.PI * 2);
      g.clip("evenodd");
      g.fillStyle = rgbStr(F.knit, 1, 1); g.fillRect(0, 0, W, H);
      for (var kx = 0; kx < W; kx += 5 * sc) { g.fillStyle = "rgba(255,255,255," + (0.04 + Math.random() * 0.04) + ")"; g.fillRect(kx, 0, 2 * sc, H); }
      var kcs = ["rgba(0,0,0,0.06)", "rgba(0,0,0,0.12)", "rgba(0,0,0,0.18)", "rgba(0,0,0,0.24)"];
      for (var kn = 0; kn < 3000 * sc; kn++) { g.fillStyle = kcs[kn & 3]; g.fillRect(Math.random() * W, Math.random() * H, 2 * sc, 3 * sc); }
      g.restore();
      g.strokeStyle = rgbStr(F.knit, 0.6, 1); g.lineWidth = 6 * sc; g.beginPath(); g.ellipse(X(0), Y(0.075), R(0.72), R(0.115), 0, 0, Math.PI * 2); g.stroke();
    }
    // образцы цвета для объёмных деталей (нос, уши, веки) — в самом низу развёртки
    var sw = function (k, c) { g.fillStyle = c; g.fillRect(k * W / 16, H * 0.955, W / 16, H * 0.045 + 1); };
    var skinS = rgbStr(F.skin), noseC = new THREE.Color(F.skin).lerp(new THREE.Color(0xd06050), 0.12).getHex();
    sw(SW.skin, skinS); sw(SW.nose, rgbStr(noseC)); sw(SW.ear, rgbStr(new THREE.Color(F.skin).lerp(new THREE.Color(0xd05a50), 0.18).getHex()));
    sw(SW.neck, rgbStr(F.skin, 0.88)); sw(SW.lid, rgbStr(F.skin, 0.93)); sw(SW.lash, rgbStr(F.brow || 0x1a1410, 0.5)); sw(SW.knit, rgbStr(F.knit != null ? F.knit : 0x202024));
    sw(SW.mask, rgbStr(F.mask != null ? F.mask : 0x1a1622)); sw(SW.lip, rgbStr(F.lip || 0xb05a50)); sw(SW.scalp, rgbStr(F.hair != null ? F.hair : F.skin, 0.8)); sw(SW.dark, "#0a0808"); sw(SW.hood, rgbStr(F.hood != null ? F.hood : 0x222));
    if (F.P) sw(SW.lid, rgbStr(new THREE.Color(F.skin).lerp(new THREE.Color(0x9a5a50), 0.12).getHex(), 0.86));
    sw(SW.wet, rgbStr(new THREE.Color(F.skin).lerp(new THREE.Color(0xd8706a), 0.5).getHex(), 1.02)); sw(SW.lidc, rgbStr(new THREE.Color(F.skin).lerp(new THREE.Color(0x9a4a40), 0.18).getHex(), 0.78));
    if (F.knit != null) { sw(SW.nose, rgbStr(F.knit)); sw(SW.ear, rgbStr(F.knit)); sw(SW.neck, rgbStr(F.knit)); }
    if (F.maskNose) sw(SW.nose, rgbStr(F.mask));
    var t = new THREE.CanvasTexture(canvas); t.encoding = THREE.sRGBEncoding; t.anisotropy = MAX_ANI; t.wrapS = THREE.RepeatWrapping;
    var rough = GFX.hi && REAL ? faceRough(F, W >> 2, H >> 2) : null;
    var em = null;
    if (F.glowPaint) {
      // светящиеся трещины и узоры: отдельная карта свечения
      var c2 = document.createElement("canvas"); c2.width = W; c2.height = H; var g2 = c2.getContext("2d"); g2.fillStyle = "#000"; g2.fillRect(0, 0, W, H);
      F.glowPaint(g2, X, Y, R, sc);
      if (F.mawCracks) {
        g2.strokeStyle = "rgba(255,110,25,1)"; g2.lineWidth = 2 * sc;
        [[-0.56, -0.5, -0.7, -0.62, -0.78, -0.58, -0.92, -0.72], [0.56, -0.5, 0.68, -0.4, 0.82, -0.44, 0.9, -0.3], [0.5, -0.55, 0.58, -0.74, 0.7, -0.8], [-0.2, -0.6, -0.24, -0.76, -0.16, -0.88], [0.25, -0.38, 0.32, -0.26]].forEach(function (c) { g2.beginPath(); g2.moveTo(X(c[0]), Y(c[1])); for (var i = 2; i < c.length; i += 2) g2.lineTo(X(c[i]), Y(c[i + 1])); g2.stroke(); });
      }
      if (F.P && F.mouthSlit) {
        // свет из глотки: щель пасти тускло светится изнутри, ярче к середине
        var gw = F.mouthSlit, gy = -0.474, gg = g2.createRadialGradient(X(0), Y(gy), 0, X(0), Y(gy), R(gw));
        gg.addColorStop(0, "rgba(150,60,230,0.85)"); gg.addColorStop(0.6, "rgba(90,30,160,0.45)"); gg.addColorStop(1, "rgba(40,10,80,0)");
        g2.save(); g2.beginPath(); g2.moveTo(X(-gw), Y(gy)); g2.quadraticCurveTo(X(0), Y(gy + 0.1), X(gw), Y(gy)); g2.quadraticCurveTo(X(0), Y(gy - 0.1), X(-gw), Y(gy)); g2.closePath(); g2.fillStyle = gg; g2.fill(); g2.restore();
      }
      em = new THREE.CanvasTexture(c2); em.encoding = THREE.sRGBEncoding; em.wrapS = THREE.RepeatWrapping;
    }
    return { map: t, em: em, rough: rough };
  }
  // ---------- реализм кожи ----------
  // тени в складках (у носа, в уголках рта, в ноздрях, во внутренних углах глаз): считаем вогнутость поверхности головы
  // и затемняем там текстуру — как «ambient occlusion» в больших играх, но без затрат при отрисовке
  function bakeCavity(g, P, W, H) {
    var w = W >> 2, h = H >> 2, c = document.createElement("canvas"); c.width = w; c.height = h;
    var cg = c.getContext("2d"), im = cg.createImageData(w, h), d = im.data, v = new THREE.Vector3(), e = 0.022;
    var D = function (lo, la) { return headPt(lo, la, P, v).length(); };
    for (var y = 0; y < h; y++) {
      var la = (0.5 - (y + 0.5) / h) * Math.PI; if (la > 0.75 || la < -1.25) continue;
      for (var x = 0; x < w; x++) {
        var lo = (x + 0.5) / w * Math.PI * 2 - Math.PI; if (Math.abs(lo) > 1.7) continue;
        var d0 = D(lo, la), lap = D(lo + e, la) + D(lo - e, la) + D(lo, la + e) + D(lo, la - e) - 4 * d0;
        var k = Math.max(0, Math.min(1, (lap - 0.0008) * 240)) * (1 - 0.9 * Math.exp(-Math.pow(lo / 0.18, 2) - Math.pow((la + 0.29) / 0.1, 2))), o = (y * w + x) * 4;
        d[o] = 58; d[o + 1] = 22; d[o + 2] = 18; d[o + 3] = Math.round(k * (0.32 + 0.25 * (P.age || 0)) * 255);
      }
    }
    cg.putImageData(im, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, W, H); g.restore();
  }
  // шероховатость по зонам лица (зелёный канал): лоб и нос в «жирной» Т-зоне и губы блестят, щёки полуматовые, брови и волосы матовые
  function faceRough(F, W, H) {
    var X = function (lon) { return (lon + Math.PI) / (Math.PI * 2) * W; }, Y = function (lat) { return (0.5 - lat / Math.PI) * H; }, R = function (r) { return r * W / (Math.PI * 2); };
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    var v = function (r) { var q = Math.round(r * 255); return "rgb(" + q + "," + q + "," + q + ")"; };
    var va = function (r, a) { var q = Math.round(r * 255); return "rgba(" + q + "," + q + "," + q + "," + a + ")"; };
    g.fillStyle = v(F.knit != null ? 0.95 : 0.62); g.fillRect(0, 0, W, H);
    function blob(lon, lat, rx, ry, r, a) { g.save(); g.translate(X(lon), Y(lat)); g.scale(1, ry / rx); var gr = g.createRadialGradient(0, 0, 0, 0, 0, R(rx)); gr.addColorStop(0, va(r, a)); gr.addColorStop(1, va(r, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R(rx), 0, Math.PI * 2); g.fill(); g.restore(); }
    if (F.knit == null) {
      blob(0, 0.4, 0.5, 0.16, 0.4, 0.9);                 // лоб
      blob(0, -0.12, 0.12, 0.24, 0.34, 1);               // спинка и кончик носа
      [-1, 1].forEach(function (s) { blob(s * 0.62, -0.18, 0.24, 0.16, 0.5, 0.6); blob(s * 0.4, 0.02, 0.16, 0.05, 0.45, 0.8); }); // скулы, под глазами
      blob(0, -0.47, 0.2, 0.06, 0.26, 1);                // губы — влажные
      blob(0, -0.75, 0.3, 0.14, 0.52, 0.7);              // подбородок
      if (F.stubble) blob(0, -0.62, 1.1, 0.35, 0.8, 0.6 * Math.min(1, F.stubble));
      if (F.brow != null && !F.noBrow) [-1, 1].forEach(function (s) { blob(s * 0.4, 0.24, 0.26, 0.04, 0.85, 1); });
    } else blob(0, 0.075, 0.72, 0.12, 0.5, 1);
    if (F.hair != null) { g.fillStyle = v(0.82); g.beginPath(); g.moveTo(0, Y(F.hairBack == null ? -0.5 : F.hairBack)); for (var hl = -Math.PI; hl <= Math.PI + 0.001; hl += 0.05) g.lineTo(X(hl), Y(hairline(hl, F))); g.lineTo(W, 0); g.lineTo(0, 0); g.closePath(); g.fill(); }
    // образцы внизу развёртки: нос, уши, веки, губы и маска со своим блеском
    var RS = [0.6, 0.42, 0.6, 0.66, 0.4, 0.8, 0.95, 0.45, 0.28, 0.82, 0.9, 0.85, 0.2, 0.62];
    RS.forEach(function (r, k) { g.fillStyle = v(r); g.fillRect(k * W / 16, H * 0.955, W / 16 + 1, H * 0.045 + 1); });
    if (F.knit != null) [SW.nose, SW.ear, SW.neck].forEach(function (k) { g.fillStyle = v(0.95); g.fillRect(k * W / 16, H * 0.955, W / 16 + 1, H * 0.045 + 1); });
    var t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t;
  }
  // поры и микрорельеф кожи: общая карта нормалей в той же развёртке, что и лицо (внизу — ровно, там образцы цвета)
  var PORES = null;
  function poreNormals() {
    if (PORES) return PORES;
    var W = 1024, H = 512, h = new Float32Array(W * H), i, x, y;
    for (i = 0; i < W * H; i++) h[i] = Math.random() * 0.12;                 // мелкая шероховатость
    for (var k = 0; k < 60000; k++) {                                       // поры — маленькие ямки
      var px = Math.random() * W | 0, py = Math.random() * H * 0.94 | 0, d = 0.6 + Math.random() * 0.8;
      h[py * W + px] -= d * 0.7;
    }
    // складочки кожи: вытянутые неровности
    for (k = 0; k < 9000; k++) { var sx = Math.random() * W | 0, sy = Math.random() * H * 0.94 | 0, len = 3 + Math.random() * 6, dx = Math.random() < 0.5 ? 1 : 0; for (var j = 0; j < len; j++) { var q2 = ((sy + (dx ? 0 : j)) % H) * W + ((sx + (dx ? j : 0)) % W); h[q2] -= 0.15; } }
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d"), im = g.createImageData(W, H), dd = im.data, flat = H * 0.95 | 0;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var o = (y * W + x) * 4;
      if (y >= flat) { dd[o] = 128; dd[o + 1] = 128; dd[o + 2] = 255; dd[o + 3] = 255; continue; }
      var hl = h[y * W + (x + W - 1) % W], hr = h[y * W + (x + 1) % W], hu = h[Math.max(0, y - 1) * W + x], hd = h[Math.min(H - 1, y + 1) * W + x];
      var nx = (hl - hr) * 0.9, ny = (hd - hu) * 0.9, nl = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      dd[o] = 128 + nx * nl * 127; dd[o + 1] = 128 + ny * nl * 127; dd[o + 2] = 128 + nl * 127; dd[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    PORES = new THREE.CanvasTexture(c); PORES.wrapS = THREE.RepeatWrapping; PORES.anisotropy = MAX_ANI;
    return PORES;
  }
  // подповерхностное рассеивание: свет «заходит» за край тени и окрашивает её в тёплый красный, как у настоящей кожи
  var SSS_SRC = "float dotNL = saturate( dot( geometry.normal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;";
  var SSS_OK = THREE.ShaderChunk.lights_physical_pars_fragment.indexOf(SSS_SRC) >= 0;
  function sssHook(sh) {
    if (!SSS_OK) return;
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment.replace(SSS_SRC,
      "float dotNLr = dot( geometry.normal, directLight.direction );\n\tfloat dotNL = saturate( dotNLr );\n\tvec3 sssW = saturate( ( vec3( dotNLr ) + vec3( 0.5, 0.24, 0.16 ) ) / vec3( 1.5, 1.24, 1.16 ) );\n\tvec3 irradiance = mix( vec3( dotNL ), sssW * sssW * vec3( 1.0, 0.92, 0.9 ), 0.6 ) * directLight.color;"));
  }
  function sssKey() { return "sss1"; }
  var KK_FRAG = [
    "#if NUM_DIR_LIGHTS > 0",
    "{ vec3 kV = normalize( vViewPosition ); vec3 kT = normalize( vTanH ); vec3 kN = normalize( vNormal );",
    "  for ( int ki = 0; ki < NUM_DIR_LIGHTS; ki ++ ) {",
    "    vec3 kL = directionalLights[ ki ].direction; vec3 kH = normalize( kL + kV );",
    "    float t1 = dot( kT, normalize( kH - 0.12 * kN ) ), s1 = sqrt( max( 0.0, 1.0 - t1 * t1 ) );",
    "    float t2 = dot( kT, normalize( kH + 0.22 * kN ) ), s2 = sqrt( max( 0.0, 1.0 - t2 * t2 ) );",
    "    float nl = clamp( dot( kN, kL ) * 0.5 + 0.5, 0.0, 1.0 );",
    "    reflectedLight.directSpecular += directionalLights[ ki ].color * ( vec3( pow( s1, 140.0 ) * 0.09 ) + diffuseColor.rgb * pow( s2, 30.0 ) * 0.22 ) * nl;",
    "  } }",
    "#endif"].join("\n");
  function kkHook(sh) {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vTanH;").replace("#include <begin_vertex>",
      "#include <begin_vertex>\n  float kTh = ( uv.x - 0.5 ) * 6.2831853, kPh = uv.y * 3.1415926; vTanH = normalize( ( modelViewMatrix * vec4( sin( kPh ) * cos( kTh ), cos( kPh ), sin( kPh ) * sin( kTh ), 0.0 ) ).xyz );");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTanH;").replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + KK_FRAG);
  }
  function kkKey() { return "kk1"; }
  // направление пряди — в uv (углы), шейдер блеска восстанавливает его
  function tanUV(d, out) { out.push(Math.atan2(d.z, d.x) / (Math.PI * 2) + 0.5, Math.acos(Math.max(-1, Math.min(1, d.y))) / Math.PI); }
  function makeSkinMat(face, K) {
    var hero = REAL && GFX.hi && K && K.big, em = face && face.em, cold = !!(K && K.real && K.real.cold);
    var o = { map: face ? face.map : null, color: face ? 0xffffff : col(0xd8b090), roughness: face && face.rough ? 1 : 0.56, roughnessMap: face && face.rough ? face.rough : null, metalness: 0,
      emissiveMap: em || null, emissive: em ? new THREE.Color(1, 1, 1) : new THREE.Color(0, 0, 0) };
    if (!hero) return new THREE.MeshStandardMaterial(o);
    o.normalMap = poreNormals(); o.normalScale = new THREE.Vector2(0.09, 0.09); o.clearcoat = 0.14; o.clearcoatRoughness = 0.36;
    o.sheen = cold ? new THREE.Color(0.07, 0.035, 0.12) : new THREE.Color(0.1, 0.075, 0.07);       // пушок: мягкий светлый ореол по краю лица
    o.envMapIntensity = 0.9;
    var m = new THREE.MeshPhysicalMaterial(o);
    if (!cold) { m.userData.sss = true; m.onBeforeCompile = sssHook; m.customProgramCacheKey = sssKey; }
    return m;
  }
  // линия роста волос: спереди высоко, над ушами открыто, сзади низко
  function hairline(lon, F) {
    var a = Math.abs(lon), front = F.hairFront == null ? 0.46 : F.hairFront, back = F.hairBack == null ? -0.5 : F.hairBack;
    var h = front + (back - front) * sstep(0.55, 2.4, a);
    if (a > 1.15 && a < 1.85) h = Math.max(h, 0.16 + 0.08 * Math.sin((a - 1.15) / 0.7 * Math.PI));
    return h;
  }

  // ---------- глаза ----------
  var EYE_TEX = {};
  function eyeTex(iris, glow) {
    var key = iris + ":" + (glow || 0) + (REAL ? ":r" : ""); if (EYE_TEX[key]) return EYE_TEX[key];
    var W = GFX.hi && REAL ? 512 : 256, H = W / 2, X = function (lon) { return (lon + Math.PI) / (Math.PI * 2) * W; }, Y = function (lat) { return (0.5 - lat / Math.PI) * H; }, Rr = function (r) { return r * W / (Math.PI * 2); };
    var mk = function (emit) {
      return canvasTex(W, H, function (g) {
        g.fillStyle = emit ? "#000" : REAL ? "#e3d8cd" : "#efe9e2"; g.fillRect(0, 0, W, H);
        if (!emit) {
          radial(g, X(0), Y(0), Rr(1.6), "rgba(255,255,255,0)", REAL ? "rgba(170,110,100,0.85)" : "rgba(190,150,140,0.55)");
          g.strokeStyle = "rgba(190,70,70,0.25)"; g.lineWidth = 1;
          for (var k = 0; k < 10; k++) { var a = Math.random() * Math.PI * 2; g.beginPath(); g.moveTo(X(Math.cos(a) * 1.3), Y(Math.sin(a) * 0.9)); g.quadraticCurveTo(X(Math.cos(a + 0.3) * 0.9), Y(Math.sin(a + 0.3) * 0.6), X(Math.cos(a) * 0.62), Y(Math.sin(a) * 0.5)); g.stroke(); }
        }
        var ir = 0.52, c = new THREE.Color(iris);
        var gr = g.createRadialGradient(X(0), Y(0), 0, X(0), Y(0), Rr(ir));
        gr.addColorStop(0, rgbStr(iris, emit ? 1.6 : 1.25)); gr.addColorStop(0.55, rgbStr(iris, emit ? 1.3 : 1)); gr.addColorStop(0.86, rgbStr(iris, emit ? 1 : 0.6)); gr.addColorStop(1, emit ? rgbStr(iris, 0.4) : "rgba(20,14,10,1)");
        g.fillStyle = gr; g.beginPath(); g.arc(X(0), Y(0), Rr(ir), 0, Math.PI * 2); g.fill();
        if (!emit) {
          g.strokeStyle = rgbStr(c.clone().lerp(new THREE.Color(0xffffff), 0.4).getHex(), 1, 0.35); g.lineWidth = 1;
          for (var k2 = 0; k2 < 40; k2++) { var a2 = k2 / 40 * Math.PI * 2; g.beginPath(); g.moveTo(X(Math.cos(a2) * ir * 0.35), Y(Math.sin(a2) * ir * 0.35)); g.lineTo(X(Math.cos(a2) * ir * 0.85), Y(Math.sin(a2) * ir * 0.85)); g.stroke(); }
        }
        if (!glow || emit) { g.fillStyle = emit ? rgbStr(iris, 0.3) : "#060404"; g.beginPath(); g.arc(X(0), Y(0), Rr(ir * 0.38), 0, Math.PI * 2); g.fill(); }
        if (!emit) { g.fillStyle = GFX.hi && REAL ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.9)"; g.beginPath(); g.arc(X(-0.16), Y(0.17), Rr(0.09), 0, Math.PI * 2); g.fill(); }
      });
    };
    var t = mk(false); t.wrapT = THREE.ClampToEdgeWrapping;
    var e = glow ? mk(true) : null; if (e) e.wrapT = THREE.ClampToEdgeWrapping;
    EYE_TEX[key] = { map: t, em: e }; return EYE_TEX[key];
  }

  // ================= Реализм крупным планом: веки, ресницы, брови, глаз с роговицей, уши, шея =================
  // Строится только для героев с вылепленным лицом (P.sc). Размеры глаза — в долях его радиуса re.
  // Угловые координаты вокруг центра глаза: th — вбок (к виску +), ph — вверх, «вперёд» — ось +z.
  var LID = { thc: 0.07, thw: 1.08, ht: 0.33, hb: 0.43 };
  // контур разреза: a — угол по контуру (0 — наружный угол, π/2 — верх, π — внутренний угол), d — отступ ряда наружу
  function lidAng(a, d) {
    var t = Math.cos(a), sn = Math.sin(a), up = sn >= 0, q = Math.max(0, 1 - t * t);
    var ph0 = 0.01 + 0.055 * t;   // наружный угол чуть выше внутреннего
    var h = up ? LID.ht * Math.pow(q, 0.55) * (1 - 0.18 * t) : LID.hb * Math.pow(q, 0.8) * (1 + 0.12 * t);
    return [LID.thc + (LID.thw + d) * t, ph0 + (up ? 1 : -1) * (h + d * Math.abs(sn))];
  }
  function eyeDir(th, ph, s, out) { var cp = Math.cos(ph); return (out || new THREE.Vector3()).set(s * Math.sin(th) * cp, Math.sin(ph), Math.cos(th) * cp); }
  // треугольники лицевой стороной наружу от точки c
  function orientOut(g, c) {
    var p = g.attributes.position, ix = g.index.array, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3(), score = 0, t;
    for (t = 0; t < ix.length; t += 3) {
      A.fromBufferAttribute(p, ix[t]); B.fromBufferAttribute(p, ix[t + 1]); C.fromBufferAttribute(p, ix[t + 2]);
      n.subVectors(B, A).cross(m.subVectors(C, A)); m.copy(A).add(B).add(C).multiplyScalar(1 / 3).sub(c); score += n.dot(m);
    }
    if (score < 0) for (t = 0; t < ix.length; t += 3) { var tmp = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = tmp; }
  }
  function flipWinding(g) { var ix = g.index.array; for (var t = 0; t < ix.length; t += 3) { var tmp = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = tmp; } }
  function gridGeo(pos, uv, cols, rows, A, closed) {
    var idx = [];
    for (var k = 0; k < rows - 1; k++) for (var j = 0; j < (closed ? A : A - 1); j++) {
      var a0 = k * A + j, a1 = k * A + (j + 1) % A, b0 = a0 + A, b1 = a1 + A;
      idx.push(a0, b0, a1, a1, b0, b1);
    }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    if (cols) g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx); return g;
  }
  // веки: кожа вокруг глаза с миндалевидным разрезом. Край века толстый и влажный, внутренний ряд прячется за глазное яблоко,
  // дальние ряды уходят под кожу лица — шва не видно
  var LID_D = [-0.07, -0.025, 0, 0.05, 0.13, 0.25, 0.42, 0.66, 0.98], LID_R = [0.995, 1.025, 1.058, 1.085, 1.1, 1.1, 1.08, 1.02, 0.9], LID_RL = [0.995, 1.015, 1.03, 1.036, 1.03, 1.0, 0.95, 0.9, 0.85];
  function lidGeo(c, s, re) {
    var A = 96, K = LID_D.length, pos = [], uv = [], v = new THREE.Vector3();
    for (var k = 0; k < K; k++) for (var j = 0; j < A; j++) {
      var a = j / A * Math.PI * 2, an = lidAng(a, LID_D[k]), up = Math.sin(a) >= 0, t = Math.cos(a);
      eyeDir(an[0], an[1], s, v).multiplyScalar(re * (up ? LID_R[k] : LID_RL[k])).add(c); pos.push(v.x, v.y, v.z);
      var sw = SW.lid;
      if (k <= 1) sw = up ? SW.lash : SW.wet; else if (k === 2) sw = up ? SW.lash : SW.lid;
      if (k <= 1 && t < -0.82) sw = SW.wet;   // слёзное мясцо во внутреннем углу
      var q = swUV(sw); uv.push(q[0], q[1]);
    }
    var g = gridGeo(pos, uv, null, K, A, true); orientOut(g, c); g.computeVertexNormals(); return g;
  }
  // ресницы: отдельные изогнутые волоски по краю век — сверху длинные и загнуты вверх, снизу короткие и редкие
  function lashGeo(c, s, re, color) {
    var pos = [], cols = [], idx = [], cc = col(color), b = new THREE.Vector3(), b2 = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
    function strand(a, len, lift, fwd, wid, curl, down) {
      var an = lidAng(a, 0.004), an2 = lidAng(a + 0.02, 0.004);
      eyeDir(an[0], an[1], s, b).multiplyScalar(re * 1.06).add(c); eyeDir(an2[0], an2[1], s, b2).multiplyScalar(re * 1.06).add(c);
      n.copy(b).sub(c).normalize();
      var vy = down ? -1 : 1, dir = n.clone().multiplyScalar(0.55).addScaledVector(Y, lift * vy).addScaledVector(Z, fwd).normalize();
      var side = b2.sub(b).normalize(), base = pos.length / 3, S = 4, br = 0.55 + Math.random() * 0.55;
      for (var i = 0; i <= S; i++) {
        var u = i / S, w = wid * (1 - u * 0.9);
        p.copy(b).addScaledVector(dir, len * u).addScaledVector(Y, vy * curl * len * u * u);
        pos.push(p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w);
        for (var m = 0; m < 2; m++) cols.push(cc.r * br, cc.g * br, cc.b * br);
        if (i < S) { var q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    var NU = 78, NL = 24;
    for (var i = 0; i < NU; i++) { var a = 0.1 + (i + Math.random() * 0.8) / NU * (Math.PI - 0.38), t = Math.cos(a); strand(a, re * (0.19 + 0.11 * Math.sin(a) + 0.05 * t) * (0.75 + Math.random() * 0.45), 0.22 + Math.random() * 0.12, 0.55, re * 0.0085, 0.45, false); }
    for (i = 0; i < NL; i++) { var a2 = Math.PI + 0.32 + (i + Math.random() * 0.7) / NL * (Math.PI - 0.55); strand(a2, re * (0.06 + 0.05 * Math.random()), 0.2, 0.55, re * 0.006, 0.12, true); }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // брови: сотни коротких волосков, лежащих на коже; у переносицы растут вверх, дальше — к виску
  function browGeo(P, F, s) {
    var pos = [], cols = [], idx = [], pv = new THREE.Vector3(), nv = new THREE.Vector3(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), tl = new THREE.Vector3(), tu = new THREE.Vector3(), d = new THREE.Vector3(), side = new THREE.Vector3(), p = new THREE.Vector3();
    var thick = F.browT || 1, ang = F.angry || 0, base = col(new THREE.Color(F.brow).lerp(new THREE.Color(0x3a3028), 0.18).getHex()), n = Math.round(230 * thick);
    for (var k = 0; k < n; k++) {
      var t = Math.random(); if (t < 0.12 && Math.random() > t / 0.12 + 0.15) continue;
      var lo = s * (0.17 + t * 0.47), arch = Math.sin(t * Math.PI) * 0.016, la = 0.222 + arch - ang * (1 - t) * 0.05 + (Math.random() - 0.5) * 0.046 * thick * (1.15 - t * 0.6);
      headPt(lo, la, P, pv); headNormal(lo, la, P, nv);
      headPt(lo + s * 0.01, la, P, q1); tl.subVectors(q1, pv).normalize(); headPt(lo, la + 0.01, P, q2); tu.subVectors(q2, pv).normalize();
      var a2 = t < 0.2 ? 0.95 - t * 2.6 : t > 0.82 ? -0.15 : 0.28 + Math.random() * 0.2 - ang * 0.25;
      d.copy(tl).multiplyScalar(Math.cos(a2)).addScaledVector(tu, Math.sin(a2)).addScaledVector(nv, 0.07).normalize();
      side.crossVectors(d, nv).normalize();
      var len = (0.008 + Math.random() * 0.01) * (t < 0.2 ? 0.7 : 1), wid = 0.00038 + Math.random() * 0.0003, b0 = pos.length / 3, br = 0.7 + Math.random() * 0.55;
      for (var i = 0; i <= 2; i++) {
        var u = i / 2, w = wid * (1 - u * 0.85);
        p.copy(pv).addScaledVector(nv, 0.0011).addScaledVector(d, len * u).addScaledVector(nv, -len * 0.14 * u * u);
        pos.push(p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w);
        for (var m = 0; m < 2; m++) cols.push(base.r * br, base.g * br, base.b * br);
        if (i < 2) { var q = b0 + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function tearGeo(c, s, re) {
    var pts = [], v = new THREE.Vector3();
    for (var i = 0; i <= 24; i++) { var a = Math.PI + 0.12 + i / 24 * (Math.PI - 0.24), an = lidAng(a, -0.012); pts.push(eyeDir(an[0], an[1], s, v).multiplyScalar(re * 1.022).add(c).clone()); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, re * 0.014, 5, false);
  }
  // роговица: прозрачный купол над радужкой. Рисует только блики и отражения — глаз становится «живым» и влажным
  function corneaGeo(re) {
    var rc = 0.62 * re, d = 0.484 * re, g = new THREE.SphereGeometry(rc, 40, 14, 0, Math.PI * 2, 0, 0.9);
    g.rotateX(Math.PI / 2); g.translate(0, 0, d); return g;
  }
  // текстура глаза: белок с прожилками и тенью от века, радужка из волокон с тёмным ободком, зрачок; блик не рисуем — его даёт роговица
  var EYE_REAL = {};
  function eyeTexReal(iris, glow) {
    var key = iris + ":" + (glow ? 1 : 0); if (EYE_REAL[key]) return EYE_REAL[key];
    var W = 1024, H = 512, X = function (lon) { return (lon + Math.PI) / (Math.PI * 2) * W; }, Y = function (lat) { return (0.5 - lat / Math.PI) * H; }, R = function (r) { return r * W / (Math.PI * 2); };
    var ic = new THREE.Color(iris), seed = 1;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var draw = function (emit) {
      seed = 7;
      return canvasTex(W, H, function (g) {
        var cx = X(0), cy = Y(0), rr = R(0.5), k;
        g.fillStyle = emit ? "#000" : "#d2c6b8"; g.fillRect(0, 0, W, H);
        if (!emit) {
          radial(g, cx, cy, R(1.55), "rgba(255,250,244,0.6)", "rgba(150,92,82,0.6)");
          var gr = g.createLinearGradient(0, Y(0.8), 0, Y(0.12)); gr.addColorStop(0, "rgba(60,30,26,0.8)"); gr.addColorStop(1, "rgba(70,36,30,0)"); g.fillStyle = gr; g.fillRect(0, Y(0.8), W, Y(0.18) - Y(0.8));
          var gb = g.createLinearGradient(0, Y(-0.75), 0, Y(-0.3)); gb.addColorStop(0, "rgba(90,50,45,0.35)"); gb.addColorStop(1, "rgba(90,50,45,0)"); g.fillStyle = gb; g.fillRect(0, Y(-0.3), W, Y(-0.75) - Y(-0.3));
          // тонкие сосудики от уголков к радужке
          for (k = 0; k < 34; k++) {
            var sd = k % 2 ? 1 : -1, la0 = (rnd() - 0.5) * 0.7, lo = sd * (1.25 + rnd() * 0.3), x = X(lo), y = Y(la0);
            g.strokeStyle = "rgba(178," + (50 + rnd() * 30 | 0) + ",50," + (0.12 + rnd() * 0.22) + ")"; g.lineWidth = 0.6 + rnd() * 1.1; g.beginPath(); g.moveTo(x, y);
            for (var st = 0; st < 6; st++) { lo -= sd * (0.08 + rnd() * 0.06); la0 += (rnd() - 0.5) * 0.08; g.lineTo(X(lo), Y(la0)); if (Math.abs(lo) < 0.62) break; }
            g.stroke();
          }
        }
        // радужка
        var dark = ic.clone().multiplyScalar(0.42), light = ic.clone().lerp(new THREE.Color(0xffffff), 0.35);
        var gi = g.createRadialGradient(cx, cy, rr * 0.3, cx, cy, rr);
        gi.addColorStop(0, rgbStr(light.getHex(), emit ? 1.4 : 1)); gi.addColorStop(0.45, rgbStr(iris, emit ? 1.25 : 1)); gi.addColorStop(0.85, rgbStr(ic.clone().multiplyScalar(0.75).getHex(), emit ? 1 : 1)); gi.addColorStop(1, rgbStr(dark.getHex(), emit ? 0.5 : 1));
        g.fillStyle = gi; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill();
        for (k = 0; k < 520; k++) {
          var an = rnd() * Math.PI * 2, r0 = rr * (0.33 + rnd() * 0.12), r1 = rr * (0.55 + rnd() * 0.42), tone = rnd();
          g.strokeStyle = tone < 0.5 ? rgbStr(light.getHex(), emit ? 1.5 : 1.08, 0.18 + rnd() * 0.25) : rgbStr(dark.getHex(), 1, 0.15 + rnd() * 0.3);
          g.lineWidth = 0.7 + rnd() * 1.4; g.beginPath(); g.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0);
          var bend = (rnd() - 0.5) * 0.12; g.quadraticCurveTo(cx + Math.cos(an + bend) * (r0 + r1) / 2, cy + Math.sin(an + bend) * (r0 + r1) / 2, cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); g.stroke();
        }
        // воротничок радужки: светлое неровное кольцо вокруг зрачка
        g.strokeStyle = rgbStr(light.getHex(), emit ? 1.6 : 1.15, 0.45); g.lineWidth = rr * 0.05; g.beginPath();
        for (k = 0; k <= 60; k++) { var a3 = k / 60 * Math.PI * 2, r3 = rr * (0.42 + 0.035 * Math.sin(k * 7.3) + 0.02 * Math.sin(k * 2.1)); g.lineTo(cx + Math.cos(a3) * r3, cy + Math.sin(a3) * r3); }
        g.stroke();
        // крипты — тёмные ямки
        if (!emit) for (k = 0; k < 24; k++) { var a4 = rnd() * Math.PI * 2, r4 = rr * (0.5 + rnd() * 0.32); g.fillStyle = rgbStr(dark.getHex(), 0.8, 0.35); g.beginPath(); g.ellipse(cx + Math.cos(a4) * r4, cy + Math.sin(a4) * r4, rr * 0.05, rr * 0.022, a4, 0, Math.PI * 2); g.fill(); }
        // тёмный ободок по краю радужки
        var gl = g.createRadialGradient(cx, cy, rr * 0.82, cx, cy, rr * 1.06); gl.addColorStop(0, "rgba(10,8,6,0)"); gl.addColorStop(0.55, emit ? "rgba(0,0,0,0.5)" : "rgba(14,10,8,0.75)"); gl.addColorStop(1, "rgba(10,8,6,0)");
        g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, rr * 1.06, 0, Math.PI * 2); g.fill();
        // зрачок
        var gp = g.createRadialGradient(cx, cy, rr * 0.28, cx, cy, rr * 0.36); gp.addColorStop(0, "rgba(4,3,3,1)"); gp.addColorStop(1, "rgba(4,3,3,0)");
        g.fillStyle = gp; g.beginPath(); g.arc(cx, cy, rr * 0.36, 0, Math.PI * 2); g.fill();
      });
    };
    var t = draw(false); t.wrapT = THREE.ClampToEdgeWrapping;
    var e = glow ? draw(true) : null; if (e) e.wrapT = THREE.ClampToEdgeWrapping;
    EYE_REAL[key] = { map: t, em: e }; return EYE_REAL[key];
  }
  // ухо: завиток по краю, противозавиток, глубокая чаша, козелок и мочка. Строим в плоскости (u — вперёд, v — вверх), высота — наружу
  var EAR_PTS = [[0.06, 0.28], [-0.02, 0.43], [-0.14, 0.5], [-0.26, 0.48], [-0.36, 0.38], [-0.41, 0.22], [-0.42, 0.05], [-0.39, -0.12], [-0.33, -0.26], [-0.25, -0.38], [-0.15, -0.48], [-0.05, -0.47], [0.02, -0.38], [0.05, -0.24], [0.1, -0.12], [0.09, 0.05], [0.08, 0.17]];
  var EAR_HELIX = [1, 1, 1, 1, 1, 1, 1, 1, 0.85, 0.4, 0.05, 0, 0, 0, 0, 0, 0.3], EAR_ANTI = [0, 0, 0.3, 0.7, 1, 1, 1, 1, 0.6, 0.1, 0, 0, 0, 0, 0, 0, 0];
  function earGeo(s, Hs) {
    var N = EAR_PTS.length, SM = 5, B = N * SM, RN = 14, cu = -0.15, cv = 0.0, O = [], HW = [], AW = [], E = Math.exp;
    var cr = function (p0, p1, p2, p3, t) { var t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); };
    for (var i = 0; i < N; i++) for (var k = 0; k < SM; k++) {
      var P0 = EAR_PTS[(i + N - 1) % N], P1 = EAR_PTS[i], P2 = EAR_PTS[(i + 1) % N], P3 = EAR_PTS[(i + 2) % N], t = k / SM;
      O.push([cr(P0[0], P1[0], P2[0], P3[0], t), cr(P0[1], P1[1], P2[1], P3[1], t)]);
      HW.push(EAR_HELIX[i] * (1 - t) + EAR_HELIX[(i + 1) % N] * t); AW.push(EAR_ANTI[i] * (1 - t) + EAR_ANTI[(i + 1) % N] * t);
    }
    var segD = function (u, v, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], q = Math.max(0, Math.min(1, ((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(u - a[0] - dx * q, v - a[1] - dy * q); };
    var base = function (u, v) { return 0.05 + 0.5 * Math.max(0, -u - 0.05) + 0.06 * Math.max(0, v - 0.1); };
    var front = function (j, rho, u, v) {
      var hw = HW[j], aw = AW[j], h = base(u, v);
      h += 0.075 * hw * E(-Math.pow((rho - 0.92) / 0.055, 2)) - 0.03 * hw * E(-Math.pow((rho - 0.77) / 0.06, 2)) + 0.055 * aw * E(-Math.pow((rho - 0.58) / 0.08, 2));
      h -= 0.09 * E(-(Math.pow((u + 0.09) / 0.14, 2) + Math.pow((v + 0.04) / 0.17, 2)));
      var dl = segD(u, v, [0.05, 0.2], [-0.1, 0.06]); h += 0.035 * E(-Math.pow(dl / 0.035, 2));
      h += 0.05 * E(-(Math.pow((u - 0.075) / 0.045, 2) + Math.pow((v + 0.1) / 0.06, 2))) + 0.035 * E(-(Math.pow((u + 0.16) / 0.05, 2) + Math.pow((v + 0.22) / 0.045, 2)));
      return h;
    };
    var backT = function (j, rho, v) { return 0.035 + 0.05 * HW[j] * E(-Math.pow((rho - 0.92) / 0.07, 2)) + 0.06 * Math.max(0, -v - 0.3); };
    var pos = [], uv = [], rows = 0;
    var push = function (u, v, h, sw) { pos.push(s * h * Hs, v * Hs, u * Hs); var q = swUV(sw); uv.push(q[0], q[1]); };
    var ring = function (fn) { for (var j = 0; j < B; j++) fn(j); rows++; };
    for (var r = 0; r <= RN; r++) ring(function (j) { var rho = r / RN, u = cu + (O[j][0] - cu) * rho, v = cv + (O[j][1] - cv) * rho; push(u, v, front(j, rho, u, v), Math.hypot((u + 0.09) / 0.14, (v + 0.04) / 0.17) < 0.8 ? SW.lidc : SW.ear); });
    ring(function (j) { var u = cu + (O[j][0] - cu) * 1.03, v = cv + (O[j][1] - cv) * 1.03; push(u, v, base(u, v) + 0.02 * HW[j] - 0.012, SW.ear); });
    for (r = RN; r >= 0; r--) ring(function (j) { var rho = r / RN, u = cu + (O[j][0] - cu) * rho, v = cv + (O[j][1] - cv) * rho; push(u, v, base(u, v) - backT(j, rho, v), SW.ear); });
    var g = gridGeo(pos, uv, null, rows, B, true);
    // лицевая сторона должна смотреть наружу (+x у правого уха)
    var p = g.attributes.position, ix = g.index.array, A = new THREE.Vector3(), Bv = new THREE.Vector3(), C = new THREE.Vector3(), nn = new THREE.Vector3(), m = new THREE.Vector3(), sc2 = 0;
    for (var tq = 0; tq < B * 6 * 6; tq += 3) { A.fromBufferAttribute(p, ix[tq]); Bv.fromBufferAttribute(p, ix[tq + 1]); C.fromBufferAttribute(p, ix[tq + 2]); nn.subVectors(Bv, A).cross(m.subVectors(C, A)); sc2 += nn.x * s; }
    if (sc2 < 0) flipWinding(g);
    g.computeVertexNormals(); return g;
  }
  function earMatrix(s, P) {
    var lon = s * 1.53, lat = 0.02, E0 = headPt(lon, lat, P), N0 = headNormal(lon, lat, P), o = E0.clone().addScaledVector(N0, -0.012);
    var yaw = s > 0 ? Math.atan2(-N0.z, N0.x) : Math.atan2(N0.z, -N0.x);
    return new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(-0.26)).setPosition(o);
  }
  // шея: шире к плечам (трапеции), кивательные мышцы от ушей к ямке между ключицами, кадык
  function neckGeoReal(k) {
    var g = new THREE.CylinderGeometry(1, 1, 0.3, 48, 18, true), a = g.attributes.position, E = Math.exp;
    for (var i = 0; i < a.count; i++) {
      var x = a.getX(i), y = a.getY(i), z = a.getZ(i), th = Math.atan2(x, z), at = Math.abs(th), v = (y + 0.15) / 0.3;
      var r = (0.108 - 0.016 * v) * k;
      r += 0.026 * sstep(0.28, 0, v) * sstep(1.2, 2.4, at);
      var thc = 0.35 + 1.45 * v; r += 0.007 * E(-Math.pow((at - thc) / 0.22, 2)) * sstep(0, 0.15, v) * sstep(1, 0.8, v);
      r += 0.017 * E(-Math.pow(th / 0.26, 2) - Math.pow((v - 0.6) / 0.08, 2));
      r -= 0.01 * E(-Math.pow(th / 0.35, 2) - Math.pow((v - 0.04) / 0.1, 2));
      a.setXYZ(i, Math.sin(th) * r * 1.06, y, Math.cos(th) * r * (Math.cos(th) > 0 ? 0.8 - 0.1 * v : 0.95));
    }
    g.computeVertexNormals(); return g;
  }

  // ---------- настоящие волосы: тысячи тонких прядей поверх тёмной подложки ----------
  // Нормали прядей смотрят наружу от центра головы — причёска освещается как объём, а сами пряди дают фактуру и неровный край.
  function hairStrands(P, F, K, styleOver) {
    var style = styleOver || K.hair, pos = [], nor = [], cols = [], idx = [], uvs = [], seed = 3;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var cBase = col(K.hairC != null ? K.hairC : F.hair), cTip = K.hairTip != null ? col(K.hairTip) : null, cRoot = cBase.clone().multiplyScalar(0.55);
    var SXs = 1 / (HW * P.w), SYs = 1 / (HH * P.h), SZs = 1 / (HD * P.d), tmp = new THREE.Vector3(), tmpN = new THREE.Vector3(), side = new THREE.Vector3(), dir = new THREE.Vector3(), out = new THREE.Vector3();
    // точка на коже головы под p и нормаль там
    function project(p, off) { var x = p.x * SXs, y = p.y * SYs, z = p.z * SZs, l = Math.sqrt(x * x + y * y + z * z) || 1, lo = Math.atan2(x, z), la = Math.asin(Math.max(-1, Math.min(1, y / l))); headPt(lo, la, P, tmp); headNormal(lo, la, P, tmpN); p.copy(tmp).addScaledVector(tmpN, off); return la; }
    function addStrand(pts, w0, tipFrom, bright, cOv) {
      var b0 = pos.length / 3, S = pts.length - 1, cB = cOv || cBase, cR = cOv ? cOv.clone().multiplyScalar(0.5) : cRoot;
      for (var i = 0; i <= S; i++) {
        var p = pts[i], t = i / S, w = w0 * (1 - t * 0.88);
        if (i < S) dir.subVectors(pts[i + 1], p); else dir.subVectors(p, pts[i - 1]);
        dir.normalize(); out.copy(p).normalize(); side.crossVectors(dir, out); if (side.lengthSq() < 1e-8) side.set(1, 0, 0); side.normalize();
        pos.push(p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w);
        nor.push(out.x, out.y, out.z, out.x, out.y, out.z); tanUV(dir, uvs); tanUV(dir, uvs);
        var k = cTip && t > tipFrom ? sstep(tipFrom, 1, t) : 0, rt = sstep(0.25, 0, t) * 0.6;
        var r = (cB.r + (cTip ? (cTip.r - cB.r) * k : 0)) * bright, g = (cB.g + (cTip ? (cTip.g - cB.g) * k : 0)) * bright, b = (cB.b + (cTip ? (cTip.b - cB.b) * k : 0)) * bright;
        r += (cR.r - r) * rt; g += (cR.g - g) * rt; b += (cR.b - b) * rt;
        cols.push(r, g, b, r, g, b);
        if (i < S) { var q = b0 + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    // случайная точка на волосистой части головы (не на лице и не на шее)
    function rootAt(minAbove) {
      for (var tries = 0; tries < 40; tries++) {
        var lo = (rnd() * 2 - 1) * Math.PI, la = Math.asin(rnd() * 1.6 - 0.6);
        if (la > hairline(lo, F) + (minAbove || 0.04)) return [lo, la];
      }
      return [0, 1.2];
    }
    var V = function () { return new THREE.Vector3(); };
    if (style === "spiky" || style === "spikyUp") {
      var vert = style === "spikyUp", UP = V().set(0, 1, 0), XA = V().set(1, 0, 0);
      // торчащие пучки: корни собраны в круг, кончики сходятся в острие и загибаются назад
      var NC = 64;
      for (var ci = 0; ci < NC; ci++) {
        var rt = rootAt(0.06), rtry = 0;
        while (vert && sstep(0.85, 0.15, rt[1]) > 0.5 && rtry++ < 40) rt = rootAt(0.06);   // у вертикальной причёски пучки только сверху
        var lo = rt[0], la = rt[1], root = headPt(lo, la, P), nn = headNormal(lo, la, P);
        // спереди и на макушке пучки стоят торчком, на затылке ложатся вниз и короче
        var back = sstep(0.1, -0.7, Math.cos(lo)) * sstep(1.0, 0.3, la), gd = nn.clone(), L, t1, t2, NS = Math.round(72 * HAIR_K), low = 0;
        if (vert) {
          // вертикально: на макушке и спереди пучки стоят прямо вверх, ниже по бокам и сзади — зачёсаны вверх вдоль головы
          // и вливаются в верхние, у шеи короче и без цветных кончиков
          low = sstep(0.85, 0.15, la);
          var tUp = UP.clone().addScaledVector(nn, -UP.dot(nn)); if (tUp.lengthSq() < 1e-4) tUp.copy(nn); tUp.normalize();
          var stand = nn.clone().multiplyScalar(0.4).add(UP).normalize(), lie = tUp.addScaledVector(nn, 0.14).normalize();
          gd.copy(stand).lerp(lie, low).normalize();
          L = (0.1 + rnd() * 0.08) * (la > 1.0 ? 1.1 : 1) * (1 - 0.68 * low);
          t1 = V().crossVectors(gd, Math.abs(gd.y) < 0.9 ? UP : XA).normalize(); t2 = V().crossVectors(gd, t1).normalize();
        } else {
          gd.y += 0.35 - 1.2 * back; gd.z -= 0.7 * (1 - 0.6 * back); gd.normalize();
          L = (0.09 + rnd() * 0.08) * (la > 1.0 ? 1.15 : 1) * (1 - 0.5 * back);
          t1 = V().crossVectors(nn, gd).normalize(); t2 = V().crossVectors(gd, t1).normalize();
        }
        var curl = vert ? V().set(nn.x, 0.2, nn.z).normalize().multiplyScalar(0.25 * (1 - low)) : V().set(0, -0.15, -1).multiplyScalar(0.35);
        for (var si = 0; si < NS; si++) {
          var a = rnd() * Math.PI * 2, rr = 0.034 * Math.sqrt(rnd()), ox = Math.cos(a) * rr, oy = Math.sin(a) * rr, lk = 0.72 + rnd() * 0.3, pts = [], wb = (rnd() - 0.5) * 0.008, wb2 = (rnd() - 0.5) * 0.008;
          for (var j = 0; j <= 5; j++) {
            var u = j / 5, cEnd = 0.08 + 0.25 * low, conv = Math.pow(1 - u, 1.3) * (1 - cEnd) + cEnd, p = root.clone().addScaledVector(nn, -0.004);
            p.addScaledVector(t1, ox * conv).addScaledVector(t2, oy * conv);
            p.addScaledVector(gd, L * lk * u).addScaledVector(curl, L * lk * u * u).addScaledVector(t1, wb * Math.sin(u * Math.PI)).addScaledVector(t2, wb2 * Math.sin(u * Math.PI));
            pts.push(p);
          }
          addStrand(pts, (0.0014 + rnd() * 0.0007) * HAIR_W, 0.5 + 0.42 * low, 0.7 + rnd() * 0.5);
        }
      }
      if (vert) {
        // бока и затылок: отдельные волоски, зачёсанные вверх вдоль головы и уходящие под пучки — ровная фактура без кисточек
        for (var bu = 0; bu < 3200 * HAIR_K; bu++) {
          var rb = rootAt(0.005), lowb = sstep(0.95, 0.3, rb[1]); if (rnd() > lowb + 0.08) continue;
          var pb = headPt(rb[0], rb[1], P), nb = headNormal(rb[0], rb[1], P), offb = 0.003 + rnd() * 0.009, db = UP.clone().addScaledVector(nb, -UP.dot(nb));
          if (db.lengthSq() < 1e-4) continue;
          db.normalize(); var cur2 = pb.clone().addScaledVector(nb, offb), ptsB = [cur2.clone()], stB = 0.011 + rnd() * 0.008;
          for (var sb = 0; sb < 5; sb++) {
            cur2.addScaledVector(db, stB); project(cur2, offb + 0.0025 * (sb + 1));
            db.subVectors(cur2, ptsB[ptsB.length - 1]).normalize(); ptsB.push(cur2.clone());
          }
          addStrand(ptsB, 0.0013 + rnd() * 0.0005, 2, 0.6 + rnd() * 0.45);
        }
      }
      // короткий подшёрсток между пучками — кожа головы не просвечивает
      for (var fi = 0; fi < 1600 * HAIR_K; fi++) {
        var r2 = rootAt(0.02), p0 = headPt(r2[0], r2[1], P), n0 = headNormal(r2[0], r2[1], P), d0 = n0.clone(); if (vert) d0.y += 0.9; else { d0.y += 0.5; d0.z -= 1.2; } d0.normalize();
        var l0 = 0.02 + rnd() * 0.025, pts2 = [];
        for (var j2 = 0; j2 <= 3; j2++) { var u2 = j2 / 3; pts2.push(p0.clone().addScaledVector(n0, 0.002 + 0.004 * u2).addScaledVector(d0, l0 * u2)); }
        addStrand(pts2, 0.0009, 0.8, 0.6 + rnd() * 0.4);
      }
    } else if (style === "wetCurl") {
      // мокрые волосы петлями (как росчерк ручкой, если смотреть сверху): каждая мокрая слипшаяся прядь лежит на голове
      // и идёт вперёд большими вытянутыми петлями. Чёрные петли крупные, по центру — зелёный клубок из петель помельче и погуще.
      var cGr = col(K.hairTip != null ? K.hairTip : 0x39ff88), SWd = K.stripe || 0.05, cMix = new THREE.Color();
      var stripeAt = function (x) { return sstep(SWd + 0.012, SWd - 0.008, Math.abs(x)); };
      cTip = null;
      var T = V(), O = V(), E1 = V(), E2 = V(), RS = 44, AX = [], ex1 = V(), ex2 = V();
      for (var ai = 0; ai < RS; ai++) AX.push(V());
      var NB = Math.round(330 * Math.max(0.6, HAIR_K)), NG = Math.round(75 * Math.max(0.6, HAIR_K));
      for (var wc = 0; wc < NB + NG; wc++) {
        var green = wc >= NB, rw, tries = 0;
        do { rw = rootAt(0.03); } while (green && tries++ < 60 && Math.abs(headPt(rw[0], rw[1], P).x) > SWd * 1.1);
        var lw = rw[0], aw = rw[1], alo = Math.abs(lw), pw = headPt(lw, aw, P), nw = headNormal(lw, aw, P);
        var front = sstep(1.1, 0.5, alo) * sstep(0.15, 0.45, aw), top = sstep(0.6, 1.1, aw);
        // общее направление пряди: на макушке куда попало, спереди — на лоб, по бокам и сзади — вниз
        var g = V().set(Math.sin(lw) * 0.7, -1, Math.cos(lw) * 0.3);
        g.lerp(V().set((rnd() - 0.5) * 0.6, -0.4, 1), front);
        g.lerp(V().set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5), top * 0.85);
        if (green) g.set((rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.6, pw.z > 0 ? 1 : -1);
        g.addScaledVector(nw, -g.dot(nw)); if (g.lengthSq() < 1e-4) g.set(0, -1, 0); g.normalize();
        ex1.copy(g); ex2.crossVectors(nw, ex1).normalize();
        // вытянутая трохоида: x = a·t − b·sin t, y = b·e·(1 − cos t) — при b > a получаются петли, как на рисунке
        var nLoops = green ? 2 + rnd() * 2 : 1.3 + rnd() * 1.4;
        var bR = green ? 0.009 + rnd() * 0.006 : (0.02 + rnd() * 0.017) * (1 - 0.35 * sstep(0.3, -0.3, aw));
        var adv = bR * (0.45 + rnd() * 0.35), ecc = 0.5 + rnd() * 0.4, hand = rnd() < 0.5 ? 1 : -1, ph0 = rnd() * 1.2;
        var layer = rnd(), off = 0.005 + layer * (green ? 0.024 : 0.02) + 0.01 * top, stopAt = front > 0.3 ? 0.13 : 0.03, NA = 0;
        for (var ai2 = 0; ai2 < RS; ai2++) {
          var u = ai2 / (RS - 1), t = ph0 + u * nLoops * 6.2832, px = adv * (t - ph0) - bR * (Math.sin(t) - Math.sin(ph0)), py = hand * bR * ecc * (Math.cos(ph0) - Math.cos(t));
          var q = AX[ai2].copy(pw).addScaledVector(ex1, px).addScaledVector(ex2, py);
          // петля чуть приподнята посередине — у мокрых волос есть объём, но лежат они на голове
          var la4 = project(q, off + 0.006 * Math.sin(Math.PI * u) + 0.003 * (1 - Math.cos(t)));
          var lo4 = Math.atan2(q.x * SXs, q.z * SZs);
          NA = ai2 + 1;
          if (ai2 > 6 && la4 < hairline(lo4, F) - stopAt) break;
        }
        if (NA < 8) continue;
        cMix.copy(cBase).lerp(cGr, green ? 1 : stripeAt(pw.x) * 0.25);
        var NSw = Math.round((green ? 10 : 18) * HAIR_K + 6), shade = 0.8 + rnd() * 0.35;
        for (var sk = 0; sk < NSw; sk++) {
          var aa = rnd() * 6.28, rr0 = (green ? 0.004 : 0.0075) * Math.sqrt(rnd()), ptsW = [], br = shade * (0.75 + rnd() * 0.4);
          var NP = Math.max(6, Math.round((NA - 1) * (0.85 + rnd() * 0.15)));
          for (var j3 = 0; j3 <= NP; j3++) {
            var u3 = j3 / NP, qq = AX[j3].clone();
            T.subVectors(AX[Math.min(NA - 1, j3 + 1)], AX[Math.max(0, j3 - 1)]).normalize(); O.copy(qq).normalize();
            E1.crossVectors(T, O); if (E1.lengthSq() < 1e-6) E1.set(1, 0, 0); E1.normalize(); E2.crossVectors(E1, T).normalize();
            var conv = (0.25 + 0.75 * sstep(0, 0.12, u3)) * (0.15 + 0.85 * Math.pow(1 - u3, 0.8));   // мокрая прядь: у корня и к кончику сходится
            qq.addScaledVector(E1, Math.cos(aa) * rr0 * conv).addScaledVector(E2, Math.sin(aa) * rr0 * conv * 0.5);
            ptsW.push(qq);
          }
          addStrand(ptsW, (0.0013 + rnd() * 0.0005) * HAIR_W, 2, br, cMix);
        }
      }
      // короткие тугие завитки у самой кожи — кожа головы не просвечивает между локонами
      for (var fw = 0; fw < 1400 * HAIR_K; fw++) {
        var r4 = rootAt(0.02), p4 = headPt(r4[0], r4[1], P), n4 = headNormal(r4[0], r4[1], P), d4 = V().set((rnd() - 0.5), (rnd() - 0.5), (rnd() - 0.5));
        d4.addScaledVector(n4, -d4.dot(n4)); if (d4.lengthSq() < 1e-4) continue; d4.normalize();
        var e4 = V().crossVectors(d4, n4).normalize(), pts4 = [], l4 = 0.018 + rnd() * 0.014, ph4 = rnd() * 6.28; cMix.copy(cBase).lerp(cGr, stripeAt(p4.x));
        for (var j4 = 0; j4 <= 6; j4++) { var u4 = j4 / 6, an4 = ph4 + u4 * 8; pts4.push(p4.clone().addScaledVector(n4, 0.003 + 0.005 * u4 + Math.sin(an4) * 0.003 * u4).addScaledVector(d4, l4 * u4).addScaledVector(e4, Math.cos(an4) * 0.003 * u4)); }
        addStrand(pts4, 0.0011, 2, 0.55 + rnd() * 0.4, cMix.clone());
      }
    } else if (style === "slick") {
      // зачёсанные назад: каждая прядь ползёт по коже головы от линии роста к затылку, слои лежат друг на друге
      var NSL = Math.round(3400 * HAIR_K);
      for (var k = 0; k < NSL; k++) {
        var r3 = rootAt(0.005), p1 = headPt(r3[0], r3[1], P), n1 = headNormal(r3[0], r3[1], P), off = 0.004 + rnd() * 0.02 + 0.012 * sstep(0.3, 1.2, r3[1]);
        var pts3 = [], cur = p1.clone().addScaledVector(n1, off), d = V().set((rnd() - 0.5) * 0.15, 0.25, -1);
        d.addScaledVector(n1, -d.dot(n1)).normalize();
        var steps = 9, stepL = 0.032 + rnd() * 0.012, la3 = r3[1];
        pts3.push(cur.clone());
        for (var st = 0; st < steps; st++) {
          cur.addScaledVector(d, stepL); la3 = project(cur, off + 0.006 * (st / steps));
          d.subVectors(cur, pts3[pts3.length - 1]).normalize(); d.z -= 0.25; d.y -= 0.12 * sstep(0.6, -0.2, la3); tmpN.copy(cur).normalize(); d.addScaledVector(tmpN, -d.dot(tmpN)).normalize();
          pts3.push(cur.clone());
          if (la3 < (F.hairBack == null ? -0.5 : F.hairBack) + 0.05) break;
        }
        if (pts3.length >= 3) addStrand(pts3, (0.0014 + rnd() * 0.0006) * HAIR_W, 2, 0.62 + rnd() * 0.5);
      }
    }
    // пушок у линии роста волос: короткие тонкие волоски растут от края вверх-назад, край не выглядит как шлем
    for (var hi = 0; hi < 900 * HAIR_K; hi++) {
      var hlo = (rnd() * 2 - 1) * 1.45, hla = hairline(hlo, F) + 0.01 + rnd() * rnd() * 0.08, hp = headPt(hlo, hla, P), hn = headNormal(hlo, hla, P), hd = V().set(0, 1, style === "slick" ? -1.4 : -0.6);
      hd.addScaledVector(hn, -hd.dot(hn)).normalize(); var hlen = 0.012 + rnd() * 0.02, hpts = [];
      for (var hj = 0; hj <= 3; hj++) { var hu = hj / 3; hpts.push(hp.clone().addScaledVector(hn, 0.0015 + 0.003 * hu).addScaledVector(hd, hlen * hu)); }
      addStrand(hpts, 0.0008, 2, 0.8 + rnd() * 0.35, style === "wetCurl" ? cBase.clone().lerp(col(K.hairTip), sstep((K.stripe || 0.05) + 0.01, (K.stripe || 0.05) - 0.01, Math.abs(hp.x))) : null);
    }
    if (!pos.length) return null;
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
    return g;
  }

  // борода из волосков: растут вниз по коже лица, усы — вниз и в стороны от середины губы, слои лежат друг на друге
  function beardStrands(P, cover, color) {
    var pos = [], nor = [], cols = [], idx = [], uvs = [], seed = 11, cb = col(color);
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var SXs = 1 / (HW * P.w), SYs = 1 / (HH * P.h), SZs = 1 / (HD * P.d), tp = new THREE.Vector3(), tn = new THREE.Vector3(), d = new THREE.Vector3(), side = new THREE.Vector3(), out = new THREE.Vector3();
    function project(p, off) { var x = p.x * SXs, y = p.y * SYs, z = p.z * SZs, l = Math.sqrt(x * x + y * y + z * z) || 1, lo = Math.atan2(x, z), la = Math.asin(Math.max(-1, Math.min(1, y / l))); headPt(lo, la, P, tp); headNormal(lo, la, P, tn); p.copy(tp).addScaledVector(tn, off); }
    for (var k = 0; k < 2600 * HAIR_K; k++) {
      var lo = (rnd() * 2 - 1) * 1.5, la = -0.2 - rnd() * 1.1; if (cover(lo, la) < 0.5 + rnd() * 0.4) continue;
      var root = headPt(lo, la, P), n0 = headNormal(lo, la, P), stache = la > -0.42, off0 = 0.0015 + rnd() * 0.012;
      var cur = root.clone().addScaledVector(n0, off0), pts = [cur.clone()];
      d.set(stache ? Math.sign(lo || 1) * 0.45 : (rnd() - 0.5) * 0.3, -1, stache ? 0.15 : 0.05); d.addScaledVector(n0, -d.dot(n0)).normalize();
      var steps = stache ? 3 : 4 + Math.round(rnd() * 2), stepL = stache ? 0.006 : 0.008 + rnd() * 0.004;
      for (var st = 0; st < steps; st++) {
        cur.addScaledVector(d, stepL); project(cur, off0 + 0.003 * (st + 1));
        d.subVectors(cur, pts[pts.length - 1]).normalize(); d.y -= 0.3; out.copy(cur).normalize(); d.addScaledVector(out, -d.dot(out) * 0.7).normalize();
        pts.push(cur.clone());
      }
      var b0 = pos.length / 3, S = pts.length - 1, br = 0.7 + rnd() * 0.5, w0 = 0.0011 + rnd() * 0.0005;
      for (var i = 0; i <= S; i++) {
        var p = pts[i], t = i / S, w = w0 * (1 - t * 0.85);
        if (i < S) d.subVectors(pts[i + 1], p); else d.subVectors(p, pts[i - 1]);
        d.normalize(); out.copy(p).normalize(); side.crossVectors(d, out).normalize();
        pos.push(p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w);
        nor.push(out.x, out.y, out.z, out.x, out.y, out.z); tanUV(d, uvs); tanUV(d, uvs);
        var kk = br * (0.6 + 0.4 * t); cols.push(cb.r * kk, cb.g * kk, cb.b * kk, cb.r * kk, cb.g * kk, cb.b * kk);
        if (i < S) { var q = b0 + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
    return g;
  }

  // ---------- голова в сборе: сфера + веки + нос + уши + шея одной геометрией ----------
  function buildHead(P, opt) {
    opt = opt || {};
    var MH = opt.mouthHole, mouthCover = MH ? function (lon, lat) { var d = Math.pow(lon / MH[0], 2) + Math.pow((lat - MH[2]) / MH[1], 2); if (MH[3]) d *= 1 + MH[3] * (Math.sin(lon * 31 + 1.3) * 0.6 + Math.sin(lon * 57 + lat * 40) * 0.4); return sstep(0.6, 1.45, d); } : undefined;
    var parts = [{ g: headSphere(P, opt.low ? 32 : P.sc ? (P.res || 120) : 48, opt.low ? 24 : P.sc ? (P.resH || 110) : 36, 0, mouthCover) }], rEye = 0.031 * (P.eyeS || 1) * (P.sc ? 0.94 : 1), eyes = [];
    var nv = new THREE.Vector3(), pv = new THREE.Vector3(), hairs = [], tears = [];
    [-1, 1].forEach(function (s) {
      var lon = s * 0.4 * (P.eyeSp || 1), lat = 0.068;
      headPt(lon, lat, P, pv); headNormal(lon, lat, P, nv);
      var c = pv.clone().addScaledVector(nv, -rEye * 0.5 * P.eyeD);
      eyes.push(c);
      if (opt.noLids) return;
      if (P.sc) { parts.push({ g: lidGeo(c, s, rEye) }); hairs.push(lashGeo(c, s, rEye, opt.lashC != null ? opt.lashC : 0x1a1410)); if (opt.browF) hairs.push(browGeo(P, opt.browF, s)); tears.push(tearGeo(c, s, rEye)); return; }
      // верхнее веко: колпачок над глазом, кромка — тёмная линия ресниц
      var lid = new THREE.SphereGeometry(rEye * 1.12, 20, 9, 0, Math.PI * 2, 0, Math.PI * 0.53), la = lid.attributes.position, lu = lid.attributes.uv;
      for (var i = 0; i < la.count; i++) { var yy = la.getY(i) / (rEye * 1.12); var sw = yy < 0.0 ? SW.lash : SW.lid; var q = swUV(sw); lu.setXY(i, q[0], q[1]); }
      parts.push({ g: lid, m: M4(c.x, c.y, c.z, -0.42 + (opt.lidDrop || 0) + (P.sc ? 0.1 : 0), s * 0.15, -s * (opt.lidTilt || 0)) });
      var low = new THREE.SphereGeometry(rEye * 1.06, 18, P.sc ? 6 : 4, 0, Math.PI * 2, Math.PI * (P.sc ? 0.69 : 0.78), Math.PI * (P.sc ? 0.31 : 0.22));
      parts.push({ g: low, m: M4(c.x, c.y, c.z, 0.25, 0, 0), uv: swUV(SW.lid) });
    });
    // нос: спинка, кончик и крылья
    if (!opt.noNose && !P.sc) {
      var nlon = 0, nlat = -0.13; headPt(nlon, nlat, P, pv); headNormal(nlon, nlat, P, nv);
      var nk = P.nose, nw = P.noseW, ns = swUV(opt.noseSw != null ? opt.noseSw : SW.nose);
      var nb = new THREE.Vector3(pv.x, pv.y, pv.z - 0.01);
      parts.push({ g: cyl(0.008 * nw, 0.016 * nw, 0.09 * nk, 8), m: M4(nb.x, nb.y + 0.028 * nk, nb.z + 0.012 * nk, -0.34, 0, 0, 1, 1, 1.2), uv: ns });
      parts.push({ g: sph(0.0175 * nw, 12, 9), m: M4(nb.x, nb.y - 0.014 * nk, nb.z + 0.027 * nk, 0, 0, 0, 1.05, 0.9, 0.85), uv: ns });
      [-1, 1].forEach(function (s) { parts.push({ g: sph(0.0125 * nw, 10, 8), m: M4(nb.x + s * 0.0165 * nw, nb.y - 0.019 * nk, nb.z + 0.014 * nk, 0, 0, 0, 1, 0.78, 1), uv: ns }); });
    }
    // уши
    if (!opt.noEars && P.sc) [-1, 1].forEach(function (s) { parts.push({ g: earGeo(s, 0.112), m: earMatrix(s, P) }); });
    else if (!opt.noEars) {
      [-1, 1].forEach(function (s) {
        var lon = s * 1.47, lat = -0.06; headPt(lon, lat, P, pv);
        var es = swUV(opt.earSw != null ? opt.earSw : SW.ear), m = M4(pv.x + s * 0.006, pv.y, pv.z - 0.006, 0, s * 0.42, 0);
        var ear = sph(1, 12, 10); ear.applyMatrix4(M4(0, 0, 0, 0, 0, 0, 0.012, 0.052, 0.034));
        parts.push({ g: ear, m: m, uv: es });
        var rim = new THREE.TorusGeometry(0.03, 0.009, 6, 14, Math.PI * 1.25); rim.applyMatrix4(M4(0, 0.004, 0.0, 0, Math.PI / 2, Math.PI * 0.35));
        parts.push({ g: rim, m: m, uv: es });
      });
    }
    // шея
    if (!opt.noNeck) parts.push({ g: P.sc ? neckGeoReal(P.neck || 1) : cyl(0.074 * (P.neck || 1), 0.088 * (P.neck || 1), 0.26, 12), m: M4(0, P.sc ? -0.25 : -0.24, P.sc ? -0.045 : -0.012, P.sc ? 0.14 : 0, 0, 0), uv: swUV(opt.neckSw != null ? opt.neckSw : SW.neck) });
    var geo = mergeParts(parts);
    return { geo: geo, eyes: eyes, rEye: rEye, hairs: hairs.length ? hairs : null, tears: tears.length ? tears : null };
  }
  function buildEyes(H, slant, shape) {
    var parts = [];
    H.eyes.forEach(function (c, i) {
      var s = i ? 1 : -1, g = new THREE.SphereGeometry(H.rEye, 20, 14, -Math.PI / 2, Math.PI * 2);
      if (shape) g.scale(shape[0], shape[1], 1);
      parts.push({ g: g, m: M4(c.x, 0, c.z, 0, 0, s * (slant || 0)) });
    });
    var geo = mergeParts(parts); return { geo: geo, y: H.eyes[0].y };
  }
  // область поверхности головы как оболочка: волосы, шлем, капюшон, маска, борода
  var SHELL_K = 1;
  function shell(P, keep, off, ws, hs) { return headSphere(P, Math.round((ws || 56) * SHELL_K), Math.round((hs || 40) * SHELL_K), off, keep); }

  // ---------- конечности ----------
  var LIMB = {
    upper: [[0.0, 0.03], [0.07, 0.02], [0.089, -0.04], [0.094, -0.12], [0.088, -0.22], [0.076, -0.32], [0.066, -0.4], [0.0, -0.41]],
    fore: [[0.0, 0.01], [0.064, -0.005], [0.073, -0.07], [0.069, -0.15], [0.058, -0.26], [0.051, -0.32], [0.0, -0.335]],
    thigh: [[0.0, 0.06], [0.112, 0.04], [0.126, -0.04], [0.12, -0.2], [0.102, -0.4], [0.088, -0.55], [0.0, -0.585]],
    shin: [[0.0, 0.01], [0.084, -0.01], [0.09, -0.1], [0.083, -0.22], [0.068, -0.36], [0.06, -0.47], [0.0, -0.5]]
  };
  function scaleProf(p, k, kl) { return p.map(function (q) { return [q[0] * k, q[1] * (kl || 1)]; }); }
  var BOOT_GEO = {};
  function bootGeo(kind) {
    if (BOOT_GEO[kind]) return BOOT_GEO[kind];
    var s = new THREE.Shape(), big = kind === "big";
    s.moveTo(-0.075, 0.03); s.lineTo(-0.082, -0.11); s.quadraticCurveTo(-0.084, -0.14, -0.055, -0.14); s.lineTo(big ? 0.19 : 0.17, -0.14);
    s.quadraticCurveTo(big ? 0.25 : 0.225, -0.14, big ? 0.235 : 0.21, -0.088); s.quadraticCurveTo(0.19, -0.05, 0.11, -0.038); s.lineTo(0.06, 0.0); s.lineTo(0.055, 0.03); s.closePath();
    var d = 0.115, g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.016, bevelSize: 0.014, bevelSegments: 2, curveSegments: 6 });
    var m = new THREE.Matrix4().set(0, 0, -1, d / 2, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1); g.applyMatrix4(m); g.computeVertexNormals();
    BOOT_GEO[kind] = g; return g;
  }
  function fistGeo(open) {
    var parts = [{ g: sph(1, 12, 10), m: M4(0, 0, 0.008, 0, 0, 0, 0.062, 0.074, 0.07) }];
    parts.push({ g: sph(1, 10, 8), m: M4(0, -0.052, 0.034, 0.4, 0, 0, 0.055, 0.028, 0.034) });
    parts.push({ g: sph(1, 8, 6), m: M4(-0.05, -0.012, 0.03, 0, 0, 0.5, 0.022, 0.036, 0.022) });
    if (open) [-0.03, -0.01, 0.01, 0.03].forEach(function (x) { parts.push({ g: cyl(0.011, 0.009, 0.06, 6), m: M4(x, -0.085, 0.02, 0.2, 0, 0) }); });
    return mergeParts(parts);
  }

  // ---------- реализм тела: кисти с пальцами, мышцы на руках и ногах, ткань с переплетением ----------
  // кисть: ладонь, четыре пальца по три фаланги и большой палец. fist — сжатый кулак, иначе пальцы чуть согнуты.
  // Строим сразу для нужной стороны (s = 1 правая, -1 левая), без зеркалирования — грани не выворачиваются.
  function handGeoReal(s, fist) {
    var parts = [], up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), V3 = function (x, y, z) { return new THREE.Vector3(x * s, y, z); };
    function cap(a, b, r0, r1) {
      var d = b.clone().sub(a), L = d.length(); if (L < 1e-5) return;
      q.setFromUnitVectors(up, d.normalize());
      var m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
      parts.push({ g: cyl(r1, r0, L, 10), m: m });
      parts.push({ g: sph(r1, 10, 8), m: new THREE.Matrix4().makeTranslation(b.x, b.y, b.z) });
    }
    // ладонь — скруглённый брусок: тыльная сторона наружу (+x у правой), ладонь к телу
    var palm = sph(1, 20, 16), pa = palm.attributes.position;
    for (var i = 0; i < pa.count; i++) { var x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), sg = function (v, e) { return Math.sign(v) * Math.pow(Math.abs(v), e); }; pa.setXYZ(i, sg(x, 0.8) * 0.024 * s, sg(y, 0.55) * 0.05, sg(z, 0.5) * 0.047); }
    palm.computeVertexNormals();
    parts.push({ g: palm, m: new THREE.Matrix4().makeTranslation(0.002 * s, -0.052, 0.002) });
    // пальцы: указательный спереди (+z), мизинец сзади
    var F = [[0.034, 0.0108, [0.044, 0.027, 0.021]], [0.012, 0.0114, [0.048, 0.031, 0.022]], [-0.011, 0.0108, [0.045, 0.029, 0.021]], [-0.032, 0.0094, [0.036, 0.022, 0.019]]];
    var curl = fist ? [1.55, 1.75, 1.05] : [0.35, 0.5, 0.3];
    F.forEach(function (f, k) {
      var p = V3(0.002, -0.1 + Math.abs(k - 1.2) * 0.004, f[0]), ang = 0, r = f[1];
      parts.push({ g: sph(r * 1.12, 10, 8), m: new THREE.Matrix4().makeTranslation(p.x, p.y, p.z) });   // костяшка
      for (var j = 0; j < 3; j++) {
        ang += curl[j] * (1 + (k - 1.5) * 0.04);
        var d = V3(-Math.sin(ang), -Math.cos(ang), 0), e = p.clone().addScaledVector(d, f[2][j]);
        cap(p, e, r * (1 - j * 0.07), r * (0.93 - j * 0.08)); p = e;
      }
    });
    // большой палец: от основания ладони вперёд и поперёк согнутых пальцев
    var t0 = V3(-0.006, -0.03, 0.04), t1 = t0.clone().add(V3(-0.012, -0.03, 0.022)), t2 = t1.clone().add(fist ? V3(-0.016, -0.018, -0.006) : V3(-0.006, -0.026, 0.008)), t3 = t2.clone().add(fist ? V3(-0.008, -0.004, -0.022) : V3(-0.004, -0.02, 0.004));
    parts.push({ g: sph(0.017, 10, 8), m: new THREE.Matrix4().makeTranslation(t0.x, t0.y, t0.z) });
    cap(t0, t1, 0.016, 0.0135); cap(t1, t2, 0.0135, 0.0122); cap(t2, t3, 0.0122, 0.011);
    return mergeParts(parts);
  }
  // мышцы рук и ног: профиль поворота плюс бугры — бицепс, трицепс, квадрицепс, икра; сечение не круглое
  function limbReal(kind, k) {
    var prof = scaleProf(LIMB[kind], k), g = lathe(prof, 28), a = g.attributes.position, E = Math.exp, ys = prof.map(function (q) { return q[1]; }), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    for (var i = 0; i < a.count; i++) {
      var x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = Math.hypot(x, z); if (r < 1e-5) continue;
      var th = Math.atan2(x, z), v = (y - y0) / (y1 - y0), fr = Math.cos(th), sd = Math.sin(th), dr = 0, sx = 1, sz = 1;
      if (kind === "upper") { dr += 0.014 * k * E(-Math.pow((v - 0.5) / 0.2, 2)) * Math.max(0, fr); dr += 0.011 * k * E(-Math.pow((v - 0.62) / 0.22, 2)) * Math.max(0, -fr); sx = 0.94; }
      if (kind === "fore") { dr += 0.011 * k * E(-Math.pow((v - 0.78) / 0.16, 2)) * Math.max(0, Math.abs(sd)); sx = 0.86 + 0.1 * v; sz = 1.06; }
      if (kind === "thigh") { dr += 0.016 * k * E(-Math.pow((v - 0.55) / 0.22, 2)) * Math.max(0, fr); dr += 0.012 * k * E(-Math.pow((v - 0.22) / 0.1, 2)) * Math.max(0, fr * 0.6 + 0.4); dr += 0.01 * k * E(-Math.pow((v - 0.6) / 0.25, 2)) * Math.max(0, -fr); }
      if (kind === "shin") { dr += 0.022 * k * E(-Math.pow((v - 0.68) / 0.16, 2)) * Math.max(0, -fr); dr -= 0.006 * k * Math.max(0, fr) * sstep(0.2, 0.6, v); sx = 0.92; }
      var nr = (r + dr * sstep(0, 0.12, v) * sstep(1, 0.88, v)) / r;
      a.setX(i, x * nr * sx); a.setZ(i, z * nr * sz);
    }
    g.computeVertexNormals(); return g;
  }
  // ткань: мелкое полотняное переплетение нитей в карте нормалей (блики «ломаются», как на настоящей ткани)
  var WEAVE = {};
  function weaveNormals(W, H, P) {
    var key = W + "x" + H + ":" + P; if (WEAVE[key]) return WEAVE[key];
    var h = new Float32Array(W * H), x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var cx = (x % P + 0.5) / P, cy = (y % P + 0.5) / P, over = ((Math.floor(x / P) + Math.floor(y / P)) & 1);
      h[y * W + x] = (over ? Math.sin(cx * Math.PI) * 0.9 + 0.3 * Math.sin(cy * Math.PI) : Math.sin(cy * Math.PI) * 0.9 + 0.3 * Math.sin(cx * Math.PI)) + (Math.random() - 0.5) * 0.25;
    }
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d"), im = g.createImageData(W, H), d = im.data;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var hl = h[y * W + (x + W - 1) % W], hr = h[y * W + (x + 1) % W], hu = h[((y + H - 1) % H) * W + x], hd = h[((y + 1) % H) * W + x];
      var nx = (hl - hr) * 0.8, ny = (hd - hu) * 0.8, nl = 1 / Math.sqrt(nx * nx + ny * ny + 1), o = (y * W + x) * 4;
      d[o] = 128 + nx * nl * 127; d[o + 1] = 128 + ny * nl * 127; d[o + 2] = 128 + nl * 127; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAX_ANI; WEAVE[key] = t; return t;
  }

  // цельная конечность: плечо+предплечье или бедро+голень одной поверхностью. Вершины у сустава привязаны к обеим костям —
  // локоть и колено сгибаются плавно, без шаров-шарниров. Возвращает геометрию в системе первой кости и вес второй кости по высоте.
  function limbChain(kind, k, fk, c0, c1) {
    var arm = kind === "arm", A = scaleProf(arm ? LIMB.upper : LIMB.thigh, k), Bp = scaleProf(arm ? LIMB.fore : LIMB.shin, k), off = arm ? -0.4 * fk : -0.585;
    var prof = A.slice(0, A.length - 1).concat(Bp.slice(1).map(function (q) { return [q[0], q[1] + off]; }));
    var g = lathe(prof, 32), a = g.attributes.position, E = Math.exp, cA = col(c0), cB = col(c1), cols = new Float32Array(a.count * 3);
    var yA0 = A[A.length - 1][1], yA1 = A[0][1], yB0 = Bp[Bp.length - 1][1] + off, yB1 = off;
    for (var i = 0; i < a.count; i++) {
      var x = a.getX(i), y = a.getY(i), z = a.getZ(i), r = Math.hypot(x, z), th = Math.atan2(x, z), fr = Math.cos(th), sd = Math.sin(th), dr = 0, sx = 1, sz = 1;
      var upper = y > off, v = upper ? (y - yA0) / (yA1 - yA0) : (y - yB0) / (yB1 - yB0);
      if (arm && upper) { dr += 0.014 * k * E(-Math.pow((v - 0.5) / 0.2, 2)) * Math.max(0, fr) + 0.011 * k * E(-Math.pow((v - 0.62) / 0.22, 2)) * Math.max(0, -fr); sx = 0.94; }
      if (arm && !upper) { dr += 0.007 * k * E(-Math.pow((v - 0.68) / 0.3, 2)) * Math.abs(sd); sx = 0.86 + 0.08 * v; sz = 1.05; }
      if (!arm && upper) { dr += 0.016 * k * E(-Math.pow((v - 0.55) / 0.3, 2)) * Math.max(0, fr) + 0.01 * k * E(-Math.pow((v - 0.6) / 0.3, 2)) * Math.max(0, -fr); }
      if (!arm && !upper) { dr += 0.02 * k * E(-Math.pow((v - 0.68) / 0.22, 2)) * Math.max(0, -fr) - 0.006 * k * Math.max(0, fr) * sstep(0.2, 0.6, v); sx = 0.93; }
      if (!arm) dr += 0.003 * k * E(-Math.pow((y - off) / 0.05, 2)) * Math.max(0, fr);   // коленная чашечка — едва заметна под тканью
      if (arm) dr += 0.002 * k * E(-Math.pow((y - off) / 0.05, 2)) * Math.max(0, -fr);   // локоть сзади
      var jw = sstep(0.09, 0.0, Math.abs(y - off)); sx += (1 - sx) * jw; sz += (1 - sz) * jw;
      dr += 0.0028 * k * Math.sin((y - off) * 95 + th * 1.5) * E(-Math.pow((y - off) / 0.06, 2)) * Math.max(0, arm ? fr : -fr);
      if (r > 1e-5) { var nr = (r + dr) / r; a.setX(i, x * nr * sx); a.setZ(i, z * nr * sz); }
      var t = sstep(off + 0.02, off - 0.02, y); cols[i * 3] = cA.r + (cB.r - cA.r) * t; cols[i * 3 + 1] = cA.g + (cB.g - cA.g) * t; cols[i * 3 + 2] = cA.b + (cB.b - cA.b) * t;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
    return { geo: g, w: function (yy) { return sstep(off + 0.08, off - 0.08, yy); } };
  }

  // ================= HD-персонажи: кто как выглядит =================
  // Торс: текстура костюма (эмблема, швы, мышцы, пояс). Руки и ноги: цвета вершин по частям тела.
  function suitTex(K, seed) {
    var W = GFX.hi && K.big ? 1024 : 512, H = W / 2, sc = W / 1024, PX = 543 * sc;
    var Yt = function (y) { return (1 - (y + 0.13) / 0.955) * H; }, Xc = function (dx) { return W / 2 + dx * PX; }, Xu = function (u) { return u * W; };
    var c = document.createElement("canvas"); c.width = W; c.height = H; var g = c.getContext("2d");
    var S = K.suit || {}, base = S.base != null ? S.base : 0x777777;
    // ткань: основной цвет с мелким шумом
    var bw = W / 4, bh = H / 4, lc = document.createElement("canvas"); lc.width = bw; lc.height = bh;
    var lg = lc.getContext("2d"), im = lg.createImageData(bw, bh), d = im.data, bc = new THREE.Color(base);
    for (var y = 0; y < bh; y++) for (var x = 0; x < bw; x++) {
      var u = x / bw, v = y / bh, n = (NZ(u, v, 32, 2) - 0.5) * 0.09 + (S.worn ? (NZ2(u, v, 5, 3) - 0.5) * S.worn : 0), o = (y * bw + x) * 4;
      d[o] = Math.max(0, Math.min(255, bc.r * 255 * (1 + n))); d[o + 1] = Math.max(0, Math.min(255, bc.g * 255 * (1 + n))); d[o + 2] = Math.max(0, Math.min(255, bc.b * 255 * (1 + n))); d[o + 3] = 255;
    }
    lg.putImageData(im, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(lc, 0, 0, W, H);
    noiseOver(g, W, H, 0.1);
    var em = null, ge = null;
    if (S.glow) { var c2 = document.createElement("canvas"); c2.width = W; c2.height = H; ge = c2.getContext("2d"); ge.fillStyle = "#000"; ge.fillRect(0, 0, W, H); em = c2; }
    var U = { g: g, ge: ge, W: W, H: H, sc: sc, PX: PX, Yt: Yt, Xc: Xc, Xu: Xu };
    // объём мышц под обтягивающим костюмом
    if (S.muscle) {
      var sh = function (x, y, rx, ry, a, light) { g.save(); g.translate(Xc(x), Yt(y)); g.scale(1, ry / rx); radial(g, 0, 0, rx * PX, light ? "rgba(255,255,255," + a + ")" : "rgba(0,0,0," + a + ")", "rgba(0,0,0,0)"); g.restore(); };
      [-1, 1].forEach(function (s) { sh(s * 0.11, 0.6, 0.13, 0.07, 0.16 * S.muscle, true); sh(s * 0.12, 0.49, 0.14, 0.035, 0.22 * S.muscle, false); sh(s * 0.24, 0.3, 0.06, 0.18, 0.16 * S.muscle, false); });
      for (var ab = 0; ab < 3; ab++) [-1, 1].forEach(function (s) { sh(s * 0.045, 0.37 - ab * 0.085, 0.045, 0.03, 0.12 * S.muscle, true); sh(s * 0.045, 0.33 - ab * 0.085, 0.05, 0.012, 0.16 * S.muscle, false); });
      g.fillStyle = "rgba(0,0,0," + 0.12 * S.muscle + ")"; g.fillRect(Xc(-0.004), Yt(0.45), 0.008 * PX, Yt(0.08) - Yt(0.45));
    }
    // боковые вставки и кокетка плеч
    if (S.side != null) {
      g.fillStyle = rgbStr(S.side);
      [0.25, 0.75].forEach(function (u) { g.beginPath(); g.moveTo(Xu(u - 0.07), Yt(0.05)); g.lineTo(Xu(u + 0.07), Yt(0.05)); g.lineTo(Xu(u + 0.1), Yt(0.7)); g.lineTo(Xu(u - 0.1), Yt(0.7)); g.closePath(); g.fill(); });
    }
    if (S.yoke != null) { g.fillStyle = rgbStr(S.yoke); g.beginPath(); g.moveTo(0, Yt(0.83)); g.lineTo(W, Yt(0.83)); g.lineTo(W, Yt(0.66)); for (var k = 0; k <= 20; k++) { var u2 = 1 - k / 20, yy = 0.66 + Math.abs(Math.cos(u2 * Math.PI * 2)) * 0.0 - (Math.abs(u2 - 0.5) < 0.12 ? (0.12 - Math.abs(u2 - 0.5)) * 0.4 : 0); g.lineTo(Xu(u2), Yt(yy)); } g.closePath(); g.fill(); }
    if (S.paint) S.paint(U, seed || 0);
    // швы
    if (S.seams !== false) {
      g.lineWidth = 2 * sc; g.strokeStyle = "rgba(0,0,0,0.28)";
      [0.25, 0.75].forEach(function (u) { g.beginPath(); g.moveTo(Xu(u), Yt(0.05)); g.lineTo(Xu(u), Yt(0.75)); g.stroke(); });
      g.setLineDash([3 * sc, 4 * sc]); g.strokeStyle = "rgba(255,255,255,0.14)"; [0.252, 0.752].forEach(function (u) { g.beginPath(); g.moveTo(Xu(u), Yt(0.05)); g.lineTo(Xu(u), Yt(0.75)); g.stroke(); }); g.setLineDash([]);
    }
    // пояс
    if (S.belt != null) {
      var by = 0.035; g.fillStyle = rgbStr(S.belt); g.fillRect(0, Yt(by + 0.035), W, Yt(by - 0.035) - Yt(by + 0.035));
      g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0, Yt(by + 0.035), W, 2 * sc); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, Yt(by - 0.035) - 2 * sc, W, 2 * sc);
      if (S.buckle != null) { g.fillStyle = rgbStr(S.buckle); g.fillRect(Xc(-0.045), Yt(by + 0.045), 0.09 * PX, Yt(by - 0.045) - Yt(by + 0.045)); g.strokeStyle = "rgba(0,0,0,0.4)"; g.lineWidth = 2 * sc; g.strokeRect(Xc(-0.03), Yt(by + 0.028), 0.06 * PX, Yt(by - 0.028) - Yt(by + 0.028)); }
    }
    // воротник
    if (S.collar != null) { g.fillStyle = rgbStr(S.collar); g.fillRect(0, 0, W, Yt(0.79)); }
    if (S.emblem) emblem(U, S.emblem, 0, 0.58, S.emblemS || 0.075, S.emblemC || [0xffffff, 0x000000]);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = MAX_ANI; t.wrapS = THREE.RepeatWrapping;
    var te = null; if (em) { te = new THREE.CanvasTexture(em); te.encoding = THREE.sRGBEncoding; te.wrapS = THREE.RepeatWrapping; }
    return { map: t, em: te };
  }
  function emblem(U, kind, x, y, s, C) {
    var g = U.g, cx = U.Xc(x), cy = U.Yt(y), r = s * U.PX, sc = U.sc;
    g.save(); g.translate(cx, cy);
    var stroke = function (w) { g.lineWidth = w * sc; g.strokeStyle = rgbStr(C[1], 1, 0.85); g.stroke(); };
    if (kind === "star") {
      g.beginPath(); g.moveTo(-r * 1.1, -r * 0.9); g.lineTo(r * 1.1, -r * 0.9); g.lineTo(r * 1.1, r * 0.1); g.quadraticCurveTo(r * 1.0, r * 0.9, 0, r * 1.25); g.quadraticCurveTo(-r * 1.0, r * 0.9, -r * 1.1, r * 0.1); g.closePath();
      g.fillStyle = rgbStr(C[0]); g.fill(); stroke(4);
      g.beginPath(); for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.28 : r * 0.62; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr + r * 0.12); } g.closePath(); g.fillStyle = rgbStr(C[2] || 0xffffff); g.fill();
    } else if (kind === "bolt") {
      g.beginPath(); g.arc(0, 0, r * 1.15, 0, Math.PI * 2); g.fillStyle = rgbStr(C[1]); g.fill();
      g.beginPath(); g.moveTo(r * 0.25, -r * 1.0); g.lineTo(-r * 0.45, r * 0.12); g.lineTo(-r * 0.02, r * 0.12); g.lineTo(-r * 0.3, r * 1.0); g.lineTo(r * 0.5, -r * 0.18); g.lineTo(r * 0.05, -r * 0.18); g.closePath(); g.fillStyle = rgbStr(C[0], 1.15); g.fill();
      if (U.ge) { U.ge.save(); U.ge.translate(cx, cy); U.ge.beginPath(); U.ge.moveTo(r * 0.25, -r * 1.0); U.ge.lineTo(-r * 0.45, r * 0.12); U.ge.lineTo(-r * 0.02, r * 0.12); U.ge.lineTo(-r * 0.3, r * 1.0); U.ge.lineTo(r * 0.5, -r * 0.18); U.ge.lineTo(r * 0.05, -r * 0.18); U.ge.closePath(); U.ge.fillStyle = rgbStr(C[0]); U.ge.fill(); U.ge.restore(); }
    } else if (kind === "eye") {
      g.beginPath(); g.moveTo(-r * 1.2, 0); g.quadraticCurveTo(0, -r * 0.9, r * 1.2, 0); g.quadraticCurveTo(0, r * 0.9, -r * 1.2, 0); g.fillStyle = rgbStr(C[0]); g.fill();
      g.beginPath(); g.arc(0, 0, r * 0.36, 0, Math.PI * 2); g.fillStyle = rgbStr(C[1]); g.fill();
    } else if (kind === "orbit") {
      g.beginPath(); g.arc(0, 0, r * 0.5, 0, Math.PI * 2); g.fillStyle = rgbStr(C[0]); g.fill();
      g.save(); g.rotate(-0.4); g.beginPath(); g.ellipse(0, 0, r * 1.25, r * 0.42, 0, 0, Math.PI * 2); g.lineWidth = 5 * sc; g.strokeStyle = rgbStr(C[0], 1.2); g.stroke(); g.restore();
      g.beginPath(); g.arc(r * 1.05, -r * 0.42, r * 0.16, 0, Math.PI * 2); g.fillStyle = rgbStr(C[2] || 0xffffff); g.fill();
    } else if (kind === "fire") {
      g.beginPath(); g.moveTo(0, r * 1.1); g.bezierCurveTo(-r * 1.1, r * 0.8, -r * 0.7, -r * 0.3, -r * 0.1, -r * 1.2); g.bezierCurveTo(-r * 0.1, -r * 0.4, r * 0.3, -r * 0.5, r * 0.4, -r * 0.9); g.bezierCurveTo(r * 1.1, -r * 0.1, r * 0.9, r * 0.8, 0, r * 1.1);
      g.fillStyle = rgbStr(C[0]); g.fill(); stroke(3);
      g.beginPath(); g.moveTo(0, r * 0.9); g.bezierCurveTo(-r * 0.5, r * 0.7, -r * 0.35, 0, 0, -r * 0.4); g.bezierCurveTo(r * 0.35, 0, r * 0.5, r * 0.7, 0, r * 0.9); g.fillStyle = rgbStr(C[2] || 0xffee88); g.fill();
    } else if (kind === "clock") {
      g.beginPath(); g.arc(0, 0, r * 1.1, 0, Math.PI * 2); g.fillStyle = rgbStr(C[1]); g.fill(); g.lineWidth = 4 * sc; g.strokeStyle = rgbStr(C[0], 1.1); g.stroke();
      for (var ck = 0; ck < 12; ck++) { var ca = ck / 12 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(ca) * r * 0.8, Math.sin(ca) * r * 0.8); g.lineTo(Math.cos(ca) * r * 0.98, Math.sin(ca) * r * 0.98); g.lineWidth = (ck % 3 ? 2 : 4) * sc; g.stroke(); }
      g.lineCap = "round"; g.lineWidth = 4 * sc; g.strokeStyle = rgbStr(C[2] || 0xffffff); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.7); g.moveTo(0, 0); g.lineTo(r * 0.45, r * 0.15); g.stroke();
      if (U.ge) { U.ge.save(); U.ge.translate(cx, cy); U.ge.lineWidth = 4 * sc; U.ge.strokeStyle = rgbStr(C[0]); U.ge.beginPath(); U.ge.arc(0, 0, r * 1.1, 0, Math.PI * 2); U.ge.stroke(); U.ge.beginPath(); U.ge.moveTo(0, 0); U.ge.lineTo(0, -r * 0.7); U.ge.moveTo(0, 0); U.ge.lineTo(r * 0.45, r * 0.15); U.ge.stroke(); U.ge.restore(); }
    } else if (kind === "titan") {
      g.beginPath(); g.moveTo(-r * 1.2, r * 0.8); g.lineTo(-r * 0.35, -r * 0.9); g.lineTo(0, -r * 0.35); g.lineTo(r * 0.4, -r * 1.1); g.lineTo(r * 1.2, r * 0.8); g.closePath(); g.fillStyle = rgbStr(C[1]); g.fill(); g.lineWidth = 4 * sc; g.strokeStyle = rgbStr(C[0], 1.1); g.stroke();
      var lav = function (q) { q.beginPath(); q.moveTo(r * 0.4, -r * 1.0); q.lineTo(r * 0.2, -r * 0.2); q.lineTo(r * 0.45, r * 0.2); q.lineTo(r * 0.25, r * 0.75); q.lineWidth = 4 * sc; q.strokeStyle = rgbStr(C[0], 1.3); q.stroke(); };
      lav(g); if (U.ge) { U.ge.save(); U.ge.translate(cx, cy); lav(U.ge); U.ge.restore(); }
    } else if (kind === "virus") {
      // вирус: шар с шипами, светится
      var ctxv = [g]; if (U.ge) { U.ge.save(); U.ge.translate(cx, cy); ctxv.push(U.ge); }
      ctxv.forEach(function (q, i) {
        q.lineWidth = (i ? 4 : 3) * sc; q.strokeStyle = rgbStr(C[0], i ? 1.2 : 1); q.fillStyle = rgbStr(i ? C[0] : C[1], i ? 0.6 : 1);
        q.beginPath(); q.arc(0, 0, r * 0.62, 0, Math.PI * 2); q.fill(); q.stroke();
        for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2; q.beginPath(); q.moveTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62); q.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); q.stroke(); q.beginPath(); q.arc(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18, r * 0.12, 0, Math.PI * 2); q.fillStyle = rgbStr(C[0], 1.2); q.fill(); }
        q.beginPath(); q.arc(-r * 0.18, -r * 0.1, r * 0.13, 0, Math.PI * 2); q.arc(r * 0.2, r * 0.16, r * 0.1, 0, Math.PI * 2); q.fillStyle = rgbStr(C[0], 1.3); q.fill();
      });
      if (U.ge) U.ge.restore();
    } else if (kind === "phantom") {
      // череп-призрак с волнистым низом
      var ctxp = [g]; if (U.ge) { U.ge.save(); U.ge.translate(cx, cy); ctxp.push(U.ge); }
      ctxp.forEach(function (q, i) {
        q.beginPath(); q.moveTo(-r * 0.8, r * 0.9); q.lineTo(-r * 0.8, -r * 0.1); q.bezierCurveTo(-r * 0.8, -r * 1.2, r * 0.8, -r * 1.2, r * 0.8, -r * 0.1); q.lineTo(r * 0.8, r * 0.9);
        for (var k = 0; k < 4; k++) q.quadraticCurveTo(r * (0.6 - k * 0.4), r * (k % 2 ? 0.95 : 0.6), r * (0.4 - k * 0.4), r * 0.9);
        q.closePath(); q.fillStyle = rgbStr(C[0], i ? 0.7 : 0.95); q.fill();
        q.fillStyle = rgbStr(C[1]); [-1, 1].forEach(function (sx) { q.beginPath(); q.ellipse(sx * r * 0.32, -r * 0.18, r * 0.17, r * 0.26, 0, 0, Math.PI * 2); q.fill(); });
        q.beginPath(); q.ellipse(0, r * 0.32, r * 0.12, r * 0.2, 0, 0, Math.PI * 2); q.fill();
      });
      if (U.ge) U.ge.restore();
    } else if (kind === "void") {
      var ctxs = [g]; if (U.ge) { U.ge.save(); U.ge.translate(cx, cy); ctxs.push(U.ge); }
      ctxs.forEach(function (q, i) { q.lineWidth = (i ? 5 : 4) * sc; q.strokeStyle = rgbStr(C[0], i ? 1.2 : 0.9); q.beginPath(); q.arc(0, 0, r, 0, Math.PI * 2); q.stroke(); q.beginPath(); for (var k = 0; k < 3; k++) { var a = k / 3 * Math.PI * 2 - Math.PI / 2; q.moveTo(0, 0); q.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); } q.stroke(); q.beginPath(); q.arc(0, 0, r * 0.3, 0, Math.PI * 2); q.fillStyle = rgbStr(C[0], 1.3); q.fill(); });
      if (U.ge) U.ge.restore();
    }
    g.restore();
  }
  // дорожки микросхем на костюме Вируса (светятся)
  function circuits(U, color, n, seed) {
    [U.g, U.ge].forEach(function (q, pass) {
      if (!q) return; var r2 = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(seed || 7);
      for (var k = 0; k < n; k++) {
        var x = r2() * U.W, y = r2() * U.H, dir = Math.floor(r2() * 4);
        q.beginPath(); q.moveTo(x, y);
        for (var s = 0; s < 4; s++) { var l = (14 + r2() * 30) * U.sc; if (dir === 0) x += l; else if (dir === 1) y += l; else if (dir === 2) x -= l; else y -= l; q.lineTo(x, y); dir = (dir + (r2() < 0.5 ? 1 : 3)) % 4; }
        q.lineWidth = (pass ? 2.4 : 1.6) * U.sc; q.strokeStyle = rgbStr(color, pass ? 1 : 0.55, pass ? 1 : 0.6); q.stroke();
        q.beginPath(); q.arc(x, y, (pass ? 3.4 : 2.6) * U.sc, 0, Math.PI * 2); q.fillStyle = rgbStr(color, pass ? 1.2 : 0.7); q.fill();
      }
    });
  }
  // призрачные струйки на одежде Фантома
  function wisps(U, color, n, seed) {
    [U.g, U.ge].forEach(function (q, pass) {
      if (!q) return; var r2 = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(seed || 3);
      for (var k = 0; k < n; k++) {
        var x = r2() * U.W, y = U.H * (0.45 + r2() * 0.55), h = (60 + r2() * 90) * U.sc, w = (8 + r2() * 14) * U.sc;
        q.beginPath(); q.moveTo(x, y); q.bezierCurveTo(x + w, y - h * 0.3, x - w, y - h * 0.6, x + w * 0.5, y - h);
        q.lineWidth = (pass ? 2 : 4) * U.sc; q.strokeStyle = rgbStr(color, pass ? 0.8 : 0.35, pass ? 0.7 : 0.25); q.stroke();
      }
    });
  }
  // гранитные плиты, выпирающие из чёрной кожи Титана: серый камень с крапом, тёмный шов и трещины (часть светится)
  function graniteShape(q, x, y, r, n, r2) { q.beginPath(); for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2 + r2() * 0.5, rr = r * (0.7 + r2() * 0.45); q[i ? "lineTo" : "moveTo"](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } q.closePath(); }
  function granitePlates(U, n, seed) {
    var g = U.g, r2 = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(seed || 13);
    for (var k = 0; k < n; k++) {
      var x = r2() * U.W, y = r2() * U.H, r = (22 + r2() * 38) * U.sc, nv = 5 + Math.floor(r2() * 3), st = (r2() * 1e6) | 0;
      var rr = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(st + 1);
      graniteShape(g, x + 3 * U.sc, y + 4 * U.sc, r, nv, rr); g.fillStyle = "rgba(0,0,0,0.7)"; g.fill();
      rr = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(st + 1);
      graniteShape(g, x, y, r, nv, rr);
      var gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, "#8a847c"); gr.addColorStop(1, "#4e4a45"); g.fillStyle = gr; g.fill();
      g.save(); g.clip(); for (var d = 0; d < r * r * 0.05; d++) { g.fillStyle = r2() < 0.5 ? "rgba(20,18,16,0.55)" : "rgba(220,215,205,0.35)"; g.fillRect(x - r + r2() * r * 2, y - r + r2() * r * 2, 2 * U.sc, 2 * U.sc); }
      g.strokeStyle = "rgba(15,12,10,0.8)"; g.lineWidth = 2 * U.sc; g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.2); g.lineTo(x - r * 0.1, y + r * 0.1); g.lineTo(x + r * 0.3, y - r * 0.05); g.lineTo(x + r * 0.7, y + r * 0.4); g.stroke(); g.restore();
      g.strokeStyle = "rgba(8,6,5,0.9)"; g.lineWidth = 2.5 * U.sc; g.stroke();
      if (U.ge && r2() < 0.45) { var ge = U.ge; ge.strokeStyle = "rgba(255,110,20,1)"; ge.lineWidth = 2.2 * U.sc; ge.beginPath(); ge.moveTo(x - r * 0.6, y - r * 0.2); ge.lineTo(x - r * 0.1, y + r * 0.1); ge.lineTo(x + r * 0.3, y - r * 0.05); ge.lineTo(x + r * 0.7, y + r * 0.4); ge.stroke(); }
    }
  }
  // гранит на лице Титана: лоб, скулы, челюсть
  function granitePatches(g, X, Y, R, sc) {
    var r2 = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(21);
    [[0, 0.55, 0.16], [-0.45, 0.45, 0.12], [0.45, 0.42, 0.12], [-0.62, -0.1, 0.13], [0.62, -0.12, 0.13], [-0.35, -0.55, 0.11], [0.32, -0.58, 0.11], [0, -0.72, 0.1], [-0.9, 0.3, 0.14], [0.9, 0.28, 0.14], [1.6, 0.2, 0.2], [-1.6, 0.2, 0.2], [2.6, 0.1, 0.22], [-2.6, 0.1, 0.22], [3.1, 0.5, 0.2]].forEach(function (q) {
      var x = X(q[0]), y = Y(q[1]), r = R(q[2]);
      graniteShape(g, x, y, r, 6, r2); var gr = g.createLinearGradient(x - r, y - r, x + r, y + r); gr.addColorStop(0, "#8a847c"); gr.addColorStop(1, "#4a4641"); g.fillStyle = gr; g.fill();
      g.strokeStyle = "rgba(8,6,5,0.9)"; g.lineWidth = 2.2 * sc; g.stroke();
      for (var d = 0; d < 40; d++) { g.fillStyle = r2() < 0.5 ? "rgba(20,18,16,0.5)" : "rgba(220,215,205,0.3)"; g.fillRect(x - r * 0.7 + r2() * r * 1.4, y - r * 0.7 + r2() * r * 1.4, 2 * sc, 2 * sc); }
    });
  }
  // каменные плиты: искривлённая сетка тёмных швов со светлой кромкой
  function stoneCells(g, W, H, cell, seed) {
    var r2 = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(seed || 3);
    var nx = Math.ceil(W / cell) + 1, ny = Math.ceil(H / cell) + 1, pts = [];
    for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) pts.push([(i + (r2() - 0.5) * 0.8) * cell, (j + (r2() - 0.5) * 0.8) * cell]);
    var P2 = function (i, j) { return pts[Math.min(ny - 1, j) * nx + Math.min(nx - 1, i)]; };
    for (var j2 = 0; j2 < ny - 1; j2++) for (var i2 = 0; i2 < nx - 1; i2++) {
      var a = P2(i2, j2), b = P2(i2 + 1, j2), c = P2(i2 + 1, j2 + 1), d = P2(i2, j2 + 1), sh = r2();
      g.fillStyle = sh < 0.5 ? "rgba(0,0,0," + (0.05 + sh * 0.2) + ")" : "rgba(255,240,220," + ((sh - 0.5) * 0.12) + ")";
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fill();
      g.strokeStyle = "rgba(12,10,8,0.6)"; g.lineWidth = Math.max(1.5, cell * 0.07); g.stroke();
    }
  }
  // шестерёнки на костюме Хроноса
  function gears(U, color, n, seed) {
    [U.g, U.ge].forEach(function (q, pass) {
      if (!q) return; var r2 = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(seed || 5);
      for (var k = 0; k < n; k++) {
        var x = r2() * U.W, y = r2() * U.H, r = (18 + r2() * 26) * U.sc, teeth = 8 + Math.floor(r2() * 6);
        q.beginPath();
        for (var t = 0; t <= teeth * 2; t++) { var a = t / (teeth * 2) * Math.PI * 2, rr = t % 2 ? r : r * 1.18; q.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        q.closePath(); q.lineWidth = (pass ? 2 : 1.6) * U.sc; q.strokeStyle = rgbStr(color, pass ? 0.8 : 0.4, pass ? 0.7 : 0.35); q.stroke();
        q.beginPath(); q.arc(x, y, r * 0.35, 0, Math.PI * 2); q.stroke();
      }
    });
  }
  // трещины света на теле Бездны (и на карте свечения)
  function cracks(U, color, n, seed) {
    var rnd2 = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(seed || 5);
    [U.g, U.ge].forEach(function (q, pass) {
      if (!q) return; var r2 = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(seed || 5);
      for (var k = 0; k < n; k++) {
        var x = r2() * U.W, y = r2() * U.H, a = r2() * Math.PI * 2;
        q.beginPath(); q.moveTo(x, y);
        for (var s = 0; s < 7; s++) { a += (r2() - 0.5) * 1.4; x += Math.cos(a) * 26 * U.sc; y += Math.sin(a) * 26 * U.sc; q.lineTo(x, y); }
        q.lineWidth = (pass ? 3.2 : 2.2) * U.sc; q.strokeStyle = rgbStr(color, pass ? 1 : 0.8, pass ? 1 : 0.9); q.stroke();
      }
    });
    void rnd2;
  }

  // ---------- виды персонажей ----------
  // звёзды — силуэт человека без лица и деталей: всё одного цвета, потом заменяется свечением
  function starKind(c, sc, mus, armor) {
    return { body: "hero", style: "hero", star: c, heroScale: sc, head: { jaw: 1.1, chin: 1.1, w: 1.0, h: 1.04 }, armor: armor || null, helmet: armor ? { c: armor.c, trim: armor.t } : null,
      face: { skin: c, brow: null, iris: c, angry: 0, noLips: true, blush: 0, hair: null }, hair: "none", noNose: true,
      suit: { base: c, side: c, muscle: mus, belt: c, buckle: c, emblem: "fire", emblemS: 0.08, emblemC: [c, c, c], seams: false },
      sleeve: c, glove: c, pants: c, boot: c, bootTrim: c };
  }
  var KIND = {
    cobalt: {
      body: "hero", style: "hero", head: { jaw: 1.25, chin: 1.3, brow: 1.3 },
      face: { skin: 0xe8b48a, brow: 0x3a2618, iris: 0x5a3a22, stubble: 0.55, scars: [[0.12, -0.78, 0.24, -0.68]], hair: 0x2a1c12 },
      hair: "none", helmet: { c: 0x1f4fc0, trim: 0xffc933 },
      suit: { base: 0x1f5fe0, side: 0x163f9a, yoke: 0x1a4ab8, muscle: 1, belt: 0xffc933, buckle: 0xfff0b0, emblem: "star", emblemS: 0.085, emblemC: [0xffc933, 0x0a1a40, 0xffffff] },
      sleeve: 0x1f5fe0, glove: 0xffc933, pants: 0x1a4ab8, boot: 0xffc933, bootTrim: 0x163f9a,
      pauldron: { c: 0x2a6ae8, trim: 0xffc933 }, gauntlet: 0xffc933, cape: { c: 0xffc933, w: 0.86, l: 1.32 }
    },
    storm: {
      body: "hero", style: "hero", head: { jaw: 1.05, chin: 1.1, cheek: 1.2, w: 0.98 },
      face: { skin: 0xd9a27a, brow: 0x16100c, iris: 0x35e0ff, irisGlow: true, hair: 0x0e0c10, hairFront: 0.5,
        paint: function (g, X, Y, R, sc) { g.strokeStyle = "rgba(53,224,255,0.95)"; g.lineWidth = 3 * sc; g.beginPath(); g.moveTo(X(-0.5), Y(-0.02)); g.lineTo(X(-0.56), Y(-0.12)); g.lineTo(X(-0.5), Y(-0.14)); g.lineTo(X(-0.58), Y(-0.26)); g.stroke(); } },
      hair: "spiky", hairC: 0x0e0c10, hairTip: 0x35e0ff,
      suit: { base: 0xf5c518, side: 0x2a3a6a, muscle: 0.9, belt: 0x2a3a6a, buckle: 0x35e0ff, emblem: "bolt", emblemS: 0.08, emblemC: [0x35e0ff, 0x1a2550], glow: true },
      sleeve: 0xf5c518, glove: 0x2a3a6a, pants: 0x2a3a6a, boot: 0x1c2648, bootTrim: 0x35e0ff, wrist: 0x35e0ff
    },
    shade: {
      body: "slim", style: "hero", head: { jaw: 0.95, cheek: 1.3, brow: 1.1, w: 0.96 },
      face: { skin: 0xc9936c, brow: 0x120e14, iris: 0xb48cff, irisGlow: true, mask: 0x1b1530, maskNose: true, socket: 0x1a1020, socketA: 0.6, scars: [[0.28, 0.3, 0.5, -0.12, true]], noLips: true },
      hair: "none", hood: { c: 0x2b2540, inner: 0x120e1c }, mask: 0x1b1530,
      suit: { base: 0x2b2540, side: 0x1b1630, belt: 0x161220, buckle: 0x9b6bff, emblem: "eye", emblemS: 0.05, emblemC: [0x9b6bff, 0x0a0812],
        paint: function (U) { var g = U.g; g.strokeStyle = "rgba(10,8,16,0.85)"; g.lineWidth = 22 * U.sc; g.beginPath(); g.moveTo(U.Xc(-0.24), U.Yt(0.76)); g.lineTo(U.Xc(0.2), U.Yt(0.12)); g.stroke(); g.beginPath(); g.moveTo(U.Xc(0.24), U.Yt(0.76)); g.lineTo(U.Xc(-0.2), U.Yt(0.12)); g.stroke(); } },
      sleeve: 0x2b2540, glove: 0x161220, pants: 0x221d33, boot: 0x120e1a, bootTrim: 0x9b6bff, daggers: 0x9b6bff
    },
    graviton: {
      body: "hero", style: "hero", head: { jaw: 1.15, chin: 1.05, brow: 1.4, cheek: 1.1 },
      face: { skin: 0xe0b08a, brow: 0xb8bcc4, iris: 0x8a7ab8, age: 0.8, hair: 0xb0b4bc, hairFront: 0.52, hairBack: -0.45, stubble: 0.3, stubbleC: 0x9a9ca4 },
      hair: "slick", hairC: 0xc4c8d0, beard: 0xb6bac2,
      suit: { base: 0x13897f, side: 0x0d5f58, yoke: 0x0f6f67, muscle: 0.7, belt: 0x0a4a44, buckle: 0xc79bff, emblem: "orbit", emblemS: 0.07, emblemC: [0xc79bff, 0x0a3a36, 0xffffff], collar: 0x0d5f58 },
      sleeve: 0x13897f, glove: 0x0d5f58, pants: 0x0f6f67, boot: 0x0a4a44, bootTrim: 0xc79bff, orbs: 0xc79bff, cape: { c: 0x0d5f58, w: 0.78, l: 1.0 }, collarRing: 0x0d5f58
    },
    flame: {
      body: "hero", style: "hero", head: { jaw: 1.0, chin: 1.0, cheek: 1.05, w: 0.98 },
      face: { skin: 0xe6b38e, brow: 0x8a2a10, iris: 0xffa020, irisGlow: true, freckles: 0.9, hair: 0x7a1a08, hairFront: 0.5,
        paint: function (g, X, Y, R, sc) { [-1, 1].forEach(function (s) { g.fillStyle = "rgba(255,120,30,0.35)"; g.beginPath(); g.ellipse(X(s * 0.62), Y(-0.08), R(0.05), R(0.012), s * 0.3, 0, Math.PI * 2); g.fill(); }); } },
      hair: "flame", hairC: 0x8a1a06,
      suit: { base: 0xd9381e, side: 0x8a1c0e, muscle: 0.9, belt: 0x3a1208, buckle: 0xffb02e, emblem: "fire", emblemS: 0.08, emblemC: [0xffb02e, 0x5a1006, 0xfff08a],
        paint: function (U) {
          var g = U.g; for (var k = 0; k < 26; k++) { var u = k / 26, h = 0.14 + Math.random() * 0.16; g.fillStyle = k % 2 ? "rgba(255,150,40,0.85)" : "rgba(255,90,20,0.85)"; g.beginPath(); g.moveTo(U.Xu(u - 0.022), U.Yt(-0.13)); g.quadraticCurveTo(U.Xu(u - 0.015), U.Yt(h * 0.6), U.Xu(u + 0.006), U.Yt(h)); g.quadraticCurveTo(U.Xu(u + 0.01), U.Yt(h * 0.5), U.Xu(u + 0.024), U.Yt(-0.13)); g.closePath(); g.fill(); }
        } },
      sleeve: 0xd9381e, glove: 0xffb02e, pants: 0x8a1c0e, boot: 0x2a0e08, bootTrim: 0xffb02e, gauntlet: 0xffb02e
    },
    abyss: {
      body: "hero", style: "abyss", head: { jaw: 0.78, chin: 1.6, brow: 2.2, cheek: 1.7, h: 1.08, socket: 1.6, skull: 1.25 },
      face: { skin: 0x1d1528, brow: null, iris: 0xe8c8ff, noLips: true, blush: 0, socket: 0x05020a, socketA: 0.85, blotch: 0.15,
        glowPaint: function (g, X, Y, R, sc) {
          g.strokeStyle = "rgba(170,90,255,1)"; g.lineWidth = 2.4 * sc;
          [[0.2, 0.5, 0.1, 0.25, 0.25, 0.1], [-0.25, 0.55, -0.12, 0.3, -0.3, 0.12], [0.7, 0.1, 0.55, -0.2, 0.65, -0.45], [-0.7, 0.05, -0.6, -0.25, -0.7, -0.5], [0.0, 0.7, 0.05, 0.45, -0.04, 0.3]].forEach(function (c) { g.beginPath(); g.moveTo(X(c[0]), Y(c[1])); g.lineTo(X(c[2]), Y(c[3])); g.lineTo(X(c[4]), Y(c[5])); g.stroke(); });
          [-1, 1].forEach(function (s) { g.fillStyle = "rgba(150,70,255,0.9)"; g.beginPath(); g.moveTo(X(s * 0.05), Y(-0.16)); g.lineTo(X(s * 0.035), Y(-0.24)); g.lineTo(X(s * 0.06), Y(-0.22)); g.fill(); });
        },
        paint: function (g, X, Y, R, sc) { g.strokeStyle = "rgba(120,60,200,0.6)"; g.lineWidth = 2 * sc; [[0.2, 0.5, 0.1, 0.25, 0.25, 0.1], [-0.25, 0.55, -0.12, 0.3, -0.3, 0.12]].forEach(function (c) { g.beginPath(); g.moveTo(X(c[0]), Y(c[1])); g.lineTo(X(c[2]), Y(c[3])); g.lineTo(X(c[4]), Y(c[5])); g.stroke(); }); } },
      noNose: true, noEars: true, eyeGlow: 0xd8b0ff, eyeSlant: 0.62, eyeScale: [1.55, 0.48], maw: true,
      // реалистичная Бездна: череп обтянут тёмной кожей, острые скулы и провалы под ними, вместо носа — плоская переносица
      // с двумя щелями, тонкий безгубый рот, глубокие глазницы со светящимися глазами, фиолетовые трещины светятся сквозь кожу
      real: { sculpt: true, cold: true, face: { skin: 0x150f22, blotch: 0.22, mouthSlit: 0.62 }, head: { nose: 0.32, noseW: 0.62, lips: 0, hollow: 1, cheek: 2.1, brow: 2.4, socket: 2.0, jaw: 0.9, chin: 1.45 } },
      hair: "none", horns: 0x0c0810, hornTip: 0xb070ff, crown: 0xa060ff,
      suit: { base: 0x14101f, side: 0x0c0a14, muscle: 1.2, belt: null, emblem: "void", emblemS: 0.07, emblemC: [0xa860ff, 0x000000], glow: true, seams: false,
        paint: function (U) { cracks(U, 0x9a50ff, 26, 7); } },
      sleeve: 0x14101f, glove: 0x0c0a14, pants: 0x100c18, boot: 0x08060c, bootTrim: 0x8a2be2, claws: 0x0a0812, spikes: 0x0e0a16,
      cape: { c: 0x0a0712, w: 1.2, l: 1.65, ragged: true }, aura: true, skinArms: false
    },
    virus: {
      body: "slim", style: "hero", head: { jaw: 1.05, chin: 1.1, cheek: 1.2, w: 0.98 },
      face: { skin: 0xd6a47c, brow: 0x101010, iris: 0x39ff88, irisGlow: true, hair: 0x0b0d0c, hairFront: 0.5, stubble: 0.5, angry: 0.75, smile: 0.35, socket: 0x0a1410, socketA: 0.45, scars: [[-0.3, 0.42, -0.42, 0.12, true]],
        paint: function (g, X, Y, R, sc) { g.strokeStyle = "rgba(20,60,40,0.55)"; g.lineWidth = 3 * sc; [[0.56, 0.42, 0.56, 0.25, 0.7, 0.25], [0.6, 0.06, 0.72, 0.06, 0.72, -0.2], [0.52, -0.16, 0.6, -0.16, 0.6, -0.4, 0.7, -0.4]].forEach(function (c) { g.beginPath(); g.moveTo(X(c[0]), Y(c[1])); for (var i = 2; i < c.length; i += 2) g.lineTo(X(c[i]), Y(c[i + 1])); g.stroke(); }); },
        glowPaint: function (g, X, Y, R, sc) { g.strokeStyle = "rgba(57,255,136,1)"; g.fillStyle = "rgba(57,255,136,1)"; g.lineWidth = 1.8 * sc; [[0.56, 0.42, 0.56, 0.25, 0.7, 0.25], [0.6, 0.06, 0.72, 0.06, 0.72, -0.2], [0.52, -0.16, 0.6, -0.16, 0.6, -0.4, 0.7, -0.4]].forEach(function (c) { g.beginPath(); g.moveTo(X(c[0]), Y(c[1])); for (var i = 2; i < c.length; i += 2) g.lineTo(X(c[i]), Y(c[i + 1])); g.stroke(); g.beginPath(); g.arc(X(c[c.length - 2]), Y(c[c.length - 1]), 2.6 * sc, 0, 7); g.fill(); g.beginPath(); g.arc(X(c[0]), Y(c[1]), 2 * sc, 0, 7); g.fill(); }); } },
      hair: "spiky", realHair: "spikyUp", hairC: 0x0b0d0c, hairTip: 0x39ff88,
      real: { face: { skin: 0xcc9a70, angry: 0.5, socketA: 0.2, blush: 1.25 }, head: { jaw: 0.94, chin: 1.05, cheek: 1.25, brow: 1.2, neck: 1.22, nose: 1.04, noseW: 1.08, w: 0.95, h: 1.08, sport: 0.45, oval: 1 } },
      suit: { base: 0x0e1411, side: 0x18241d, yoke: 0x121a16, muscle: 0.6, belt: 0x0a0f0c, buckle: 0x39ff88, emblem: "virus", emblemS: 0.07, emblemC: [0x39ff88, 0x04140a], glow: true, collar: 0x18241d,
        paint: function (U) { circuits(U, 0x39ff88, 22, 11); } },
      sleeve: 0x0e1411, glove: 0x18241d, pants: 0x121a16, boot: 0x0a0f0c, bootTrim: 0x39ff88, wrist: 0x39ff88, implant: 0x39ff88, glitch: 0x39ff88
    },
    phantom: {
      body: "hero", style: "hero", head: { jaw: 1.1, chin: 1.2, cheek: 1.5, brow: 1.5, w: 0.96 },
      face: { skin: 0x7d8f9e, brow: 0x2a3440, iris: 0x9ff4ff, irisGlow: true, socket: 0x050c14, socketA: 0.95, age: 0.6, blotch: 0.12, noLips: true, blush: 0, scars: [[-0.3, 0.32, -0.42, -0.1]], hair: 0xdfe8f0,
        paint: function (g, X, Y, R, sc) {
          [-1, 1].forEach(function (s) {
            var gr = g.createRadialGradient(X(s * 0.36), Y(0.02), 0, X(s * 0.36), Y(0.02), R(0.2)); gr.addColorStop(0, "rgba(6,12,20,0.85)"); gr.addColorStop(0.55, "rgba(10,20,30,0.45)"); gr.addColorStop(1, "rgba(10,20,30,0)"); g.fillStyle = gr; g.fillRect(X(s * 0.36) - R(0.2), Y(0.02) - R(0.2), R(0.4), R(0.4));
            var gc = g.createRadialGradient(X(s * 0.5), Y(-0.32), 0, X(s * 0.5), Y(-0.32), R(0.16)); gc.addColorStop(0, "rgba(20,30,45,0.5)"); gc.addColorStop(1, "rgba(20,30,45,0)"); g.fillStyle = gc; g.fillRect(X(s * 0.5) - R(0.16), Y(-0.32) - R(0.16), R(0.32), R(0.32));
          });
          g.strokeStyle = "rgba(20,30,45,0.6)"; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(X(-0.14), Y(-0.48)); g.quadraticCurveTo(X(0), Y(-0.51), X(0.14), Y(-0.48)); g.stroke();
        },
        glowPaint: function (g, X, Y, R, sc) { g.strokeStyle = "rgba(140,240,255,1)"; g.lineWidth = 3 * sc; [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(X(s * 0.36), Y(-0.1)); g.quadraticCurveTo(X(s * 0.42), Y(-0.25), X(s * 0.38), Y(-0.34)); g.quadraticCurveTo(X(s * 0.35), Y(-0.42), X(s * 0.4), Y(-0.52)); g.stroke(); }); } },
      eyeGlow: 0x9ff4ff, hair: "none", hood: { c: 0x1c2833, inner: 0x0a1018 },
      real: { face: { age: 0, noLips: false, lip: 0x5e6c7c, blotch: 0.04, skin: 0x6e7e8d, hair: 0x141c26, hairFront: 0.62,
        paint: function (g, X, Y, R) { [-1, 1].forEach(function (s) { var gr = g.createRadialGradient(X(s * 0.38), Y(0.04), 0, X(s * 0.38), Y(0.04), R(0.2)); gr.addColorStop(0, "rgba(8,14,24,0.6)"); gr.addColorStop(0.6, "rgba(10,20,30,0.25)"); gr.addColorStop(1, "rgba(10,20,30,0)"); g.fillStyle = gr; g.fillRect(X(s * 0.38) - R(0.2), Y(0.04) - R(0.2), R(0.4), R(0.4)); }); } }, head: { cheek: 1.15, brow: 1.3, nose: 0.88, noseW: 0.92, chin: 1.15 } },
      suit: { base: 0x1a2633, side: 0x111a24, yoke: 0x223242, muscle: 0.85, belt: 0x0c1218, buckle: 0x7fe8ff, emblem: "phantom", emblemS: 0.075, emblemC: [0x9ff4ff, 0x06121a], glow: true,
        paint: function (U) { wisps(U, 0x7fe8ff, 14, 3); } },
      sleeve: 0x1a2633, glove: 0x111a24, pants: 0x141e28, boot: 0x0a1016, bootTrim: 0x7fe8ff, chains: 0x8a96a4,
      cape: { c: 0x101820, w: 1.0, l: 1.5, ragged: true }, wisps: 0x9ff4ff
    },
    titan: {
      body: "heavy", style: "hero", heroScale: 1.18, head: { jaw: 1.65, chin: 1.3, brow: 2.7, cheek: 1.6, w: 1.12, h: 0.94, socket: 1.6 }, headY: 1.03,
      face: { skin: 0x1a1817, brow: null, iris: 0xffa040, irisGlow: true, angry: 0.9, socket: 0x0c0806, socketA: 0.9, blotch: 0.35, noLips: true, blush: 0, hair: null,
        paint: function (g, X, Y, R, sc) {
          granitePatches(g, X, Y, R, sc);
          var bg = g.createLinearGradient(0, Y(0.32), 0, Y(0.06)); bg.addColorStop(0, "rgba(10,8,6,0)"); bg.addColorStop(0.6, "rgba(10,8,6,0.55)"); bg.addColorStop(1, "rgba(10,8,6,0)"); g.fillStyle = bg; g.fillRect(X(-0.9), Y(0.32), X(0.9) - X(-0.9), Y(0.06) - Y(0.32));
          g.fillStyle = "rgba(8,6,4,0.85)"; [-1, 1].forEach(function (s5) { g.beginPath(); g.ellipse(X(s5 * 0.06), Y(-0.3), R(0.022), R(0.014), s5 * 0.4, 0, 7); g.fill(); });
          g.strokeStyle = "rgba(20,16,12,0.6)"; g.lineWidth = 4 * sc; g.beginPath(); g.moveTo(X(-0.09), Y(-0.04)); g.lineTo(X(-0.12), Y(-0.27)); g.moveTo(X(0.09), Y(-0.04)); g.lineTo(X(0.12), Y(-0.27)); g.stroke();
          g.strokeStyle = "rgba(30,24,20,0.7)"; g.lineWidth = 3 * sc; [[0.15, 0.7, 0.05, 0.45, 0.18, 0.28], [-0.5, 0.35, -0.62, 0.1, -0.55, -0.15], [0.55, -0.1, 0.42, -0.35, 0.5, -0.6], [-0.2, -0.45, -0.3, -0.62]].forEach(function (c) { g.beginPath(); g.moveTo(X(c[0]), Y(c[1])); for (var i = 2; i < c.length; i += 2) g.lineTo(X(c[i]), Y(c[i + 1])); g.stroke(); }); },
        glowPaint: function (g, X, Y, R, sc) { g.strokeStyle = "rgba(255,120,30,1)"; g.lineWidth = 2.2 * sc; [[0.15, 0.7, 0.05, 0.45, 0.18, 0.28, 0.1, 0.12], [-0.5, 0.35, -0.62, 0.1, -0.55, -0.15, -0.66, -0.3], [0.55, -0.1, 0.42, -0.35, 0.5, -0.6], [-0.2, -0.45, -0.3, -0.62], [0.75, 0.4, 0.64, 0.2, 0.7, 0.0], [-0.1, 0.62, -0.22, 0.5]].forEach(function (c) { g.beginPath(); g.moveTo(X(c[0]), Y(c[1])); for (var i = 2; i < c.length; i += 2) g.lineTo(X(c[i]), Y(c[i + 1])); g.stroke(); }); } },
      eyeGlow: 0xffa040, eyeSlant: 0.35, hair: "none", noEars: true, noNose: true, maw: true, mawC: 0xff5a10, teethC: 0x7a7068, mawStyle: "stone",
      suit: { base: 0x1a1817, side: 0x121110, muscle: 1.5, belt: 0x2a2420, buckle: 0xff7a1a, emblem: "titan", emblemS: 0.085, emblemC: [0xff7a1a, 0x2a2420, 0xffd080], glow: true, seams: false,
        paint: function (U) { granitePlates(U, 34, 13); } },
      sleeve: 0x1a1817, skinArms: true, glove: null, pants: 0x1e1c1a, boot: 0x141312, bootTrim: 0xff7a1a, gauntlet: 0x34312d, rocks: 0x6a655e
    },
    chronos: {
      body: "hero", style: "hero", head: { jaw: 1.2, chin: 1.3, cheek: 1.3, brow: 1.45, w: 1.0, h: 1.03 },
      face: { skin: 0xd9b08c, brow: 0x24180f, iris: 0xffd25a, irisGlow: true, hair: 0x24180f, hairFront: 0.55, stubble: 0.75, stubbleC: 0x2a1c12, age: 0.45, angry: 0.15,
        glowPaint: function (g, X, Y, R, sc) { g.strokeStyle = "rgba(255,210,90,1)"; g.lineWidth = 2 * sc; g.beginPath(); g.arc(X(0), Y(0.52), R(0.07), 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(X(0), Y(0.52)); g.lineTo(X(0), Y(0.58)); g.moveTo(X(0), Y(0.52)); g.lineTo(X(0.04), Y(0.5)); g.stroke(); } },
      hair: "slick", hairC: 0x24180f, robe: { c: 0x1f6b3a, in: 0x0e3a1e, trim: 0xc8202a },
      suit: { base: 0x16203a, side: 0x0f1628, yoke: 0x1c2848, muscle: 0.7, belt: 0x0c1220, buckle: 0xffd25a, emblem: "clock", emblemS: 0.08, emblemC: [0xffd25a, 0x0c1220, 0xfff2c0], glow: true, collar: 0x0f1628,
        paint: function (U) { gears(U, 0xffd25a, 9, 5); } },
      sleeve: 0x16203a, glove: 0xc9a24a, pants: 0x1c2848, boot: 0x0c1220, bootTrim: 0xffd25a, wrist: 0xffd25a,
      cape: { c: 0x1f6b3a, w: 0.95, l: 1.4, trim: 0xc8202a }, clockHalo: 0xffd25a
    },
    sol: starKind(0xffc23a, 1.06, 1.25, { c: 0xe8b030, t: 0xb07814 }),          // золотая броня
    solkid: starKind(0xffc23a, 0.62, 0.55),                                     // маленький Сол
    solmom: Object.assign(starKind(0xffdc8a, 0.98, 0.5), { body: "slim" }),     // мама Сола
    talar: starKind(0xffb04a, 0.96, 0.8),                                       // жители Таларии
    sirius: starKind(0x9fdcff, 1.0, 0.95, { c: 0x0f2768, t: 0x234aa6 }),        // тёмно-синяя
    beta: Object.assign(starKind(0xff4a1a, 1.36, 1.05, { c: 0xe3201b, t: 0x8e0d12 }), { body: "big" }),  // алая  // красный великан: крупнее всех героев
    // ---------- портал «Код Вируса» ----------
    metal: {
      body: "hero", style: "thug", heroScale: 1.05, head: { jaw: 1.25, chin: 1.2, brow: 1.5, cheek: 1.2, w: 1.0 },
      face: { skin: 0x8f98a4, brow: null, iris: 0x8ae8ff, irisGlow: true, angry: 0.7, noLips: true, blush: 0, hair: null, socket: 0x2a3038, socketA: 0.7,
        paint: function (g, X, Y, R, sc) {
          g.strokeStyle = "rgba(40,46,56,0.75)"; g.lineWidth = 3 * sc;
          [[-0.9, 0.1, 0.9, 0.1], [0, 0.95, 0, 0.62], [-0.55, -0.2, -0.3, -0.62], [0.55, -0.2, 0.3, -0.62]].forEach(function (c) { g.beginPath(); g.moveTo(X(c[0]), Y(c[1])); g.lineTo(X(c[2]), Y(c[3])); g.stroke(); });
          g.fillStyle = "rgba(30,34,42,0.85)"; for (var k = -3; k <= 3; k++) g.fillRect(X(k * 0.035) - 2 * sc, Y(-0.5) - 6 * sc, 4 * sc, 12 * sc);
          g.fillStyle = "rgba(220,230,240,0.35)"; for (var r = 0; r < 14; r++) { g.beginPath(); g.arc(X(-0.85 + r * 0.13), Y(0.12), 2.2 * sc, 0, 7); g.fill(); }
        } },
      eyeGlow: 0x8ae8ff, hair: "none",
      suit: { base: 0x8a929e, side: 0x6c747f, muscle: 1.1, belt: 0x2a2e36, buckle: 0x1a1d22, seams: true,
        paint: function (U) { var g = U.g, W = g.canvas.width; g.strokeStyle = "rgba(30,34,40,0.6)"; g.lineWidth = 3 * U.sc; [0.62, 0.36, 0.1].forEach(function (y) { g.beginPath(); g.moveTo(0, U.Yt(y)); g.lineTo(W, U.Yt(y)); g.stroke(); }); g.fillStyle = "rgba(230,236,244,0.45)"; for (var x = 0; x < 40; x++) { g.beginPath(); g.arc((x / 40) * W, U.Yt(0.62) + 5 * U.sc, 2 * U.sc, 0, 7); g.fill(); } } },
      sleeve: 0x8a929e, skinArms: true, glove: 0x5a626e, pants: 0x6c747f, boot: 0x2a2e36, bootTrim: 0x8ae8ff
    },
    tongue: {
      body: "lean", style: "zombie", head: { jaw: 1.5, chin: 0.8, cheek: 1.5, brow: 1.8, w: 1.08, h: 1.1, socket: 1.8, skull: 1.2 },
      face: { skin: 0x4e3e52, brow: null, iris: 0xff3030, irisGlow: true, angry: 1, noLips: true, blush: 0, hair: null, socket: 0x1a0a14, socketA: 0.9, blotch: 0.4,
        paint: function (g, X, Y, R, sc) { g.fillStyle = "#1a0408"; g.beginPath(); g.ellipse(X(0), Y(-0.48), R(0.24), R(0.12), 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = "rgba(60,20,40,0.6)"; g.lineWidth = 2 * sc; for (var k = 0; k < 10; k++) { var x = X((Math.random() - 0.5) * 1.8), y = Y((Math.random() - 0.2) * 1.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 30 * sc, y + Math.random() * 30 * sc); g.stroke(); } } },
      eyeGlow: 0xff3030, hair: "none", noEars: true, noNose: true,
      suit: { base: 0x2e2232, side: 0x241a28, muscle: 1.3, belt: null, seams: false, paint: function (U) { var g = U.g; g.strokeStyle = "rgba(120,40,70,0.5)"; g.lineWidth = 3 * U.sc; for (var k = 0; k < 18; k++) { var x = Math.random() * g.canvas.width, y = U.Yt(Math.random() * 0.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 40 * U.sc, y + 30 * U.sc); g.stroke(); } } },
      sleeve: null, skinArms: true, glove: null, pants: 0x2e2430, boot: 0x1a141c, bootTrim: 0x1a141c
    },
    director: {
      body: "hero", style: "hero", head: { jaw: 1.05, chin: 1.1, cheek: 1.05, brow: 1.1, w: 0.98 },
      face: { skin: 0xd8b090, brow: 0x9a9a9a, iris: 0x3a4a5a, hair: 0xb8b8b8, hairFront: 0.45, age: 0.85, angry: 0.25, stubble: 0.15, stubbleC: 0x8a8a8a },
      hair: "slick", hairC: 0xb0b0b0,
      suit: { base: 0x22252c, side: 0x1a1c22, muscle: 0.2, belt: 0x0e0f12, buckle: 0x9a9aa0, seams: true, collar: 0xf0f0f0,
        paint: function (U) { var g = U.g; g.fillStyle = "#eef0f2"; g.beginPath(); g.moveTo(U.Xc(-0.07), U.Yt(0.8)); g.lineTo(U.Xc(0.07), U.Yt(0.8)); g.lineTo(U.Xc(0.0), U.Yt(0.42)); g.closePath(); g.fill(); g.fillStyle = "#8a1a22"; g.beginPath(); g.moveTo(U.Xc(-0.018), U.Yt(0.78)); g.lineTo(U.Xc(0.018), U.Yt(0.78)); g.lineTo(U.Xc(0.03), U.Yt(0.5)); g.lineTo(U.Xc(0), U.Yt(0.44)); g.lineTo(U.Xc(-0.03), U.Yt(0.5)); g.closePath(); g.fill(); } },
      sleeve: 0x22252c, glove: null, pants: 0x1c1e24, boot: 0x0e0e10, bootTrim: 0x0e0e10
    },
    // ---------- улица ----------
    thug: {
      body: "hero", style: "thug", vars: 3, head: { jaw: 1.1 },
      face: { skin: 0xd9a67a, brow: 0x2a1c14, iris: 0x4a3a2a, knit: 0x1c1d22, angry: 0.6 },
      hair: "none",
      suit: { base: 0x555b66, side: 0x4a4f59, belt: null, seams: true, paint: function (U) { var g = U.g; g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(U.Xc(-0.004), U.Yt(0.8), 0.008 * U.PX, U.Yt(-0.05) - U.Yt(0.8)); g.fillStyle = "rgba(200,200,210,0.6)"; for (var y = -0.05; y < 0.78; y += 0.02) g.fillRect(U.Xc(-0.006), U.Yt(y), 0.012 * U.PX, 2 * U.sc); g.fillStyle = "rgba(0,0,0,0.22)"; g.beginPath(); g.moveTo(U.Xc(-0.16), U.Yt(0.22)); g.lineTo(U.Xc(0.16), U.Yt(0.22)); g.lineTo(U.Xc(0.2), U.Yt(0.02)); g.lineTo(U.Xc(-0.2), U.Yt(0.02)); g.closePath(); g.fill(); } },
      sleeve: 0x555b66, glove: null, pants: 0x2d3139, boot: 0xe6e6e6, bootTrim: 0x2a2a2a, hoodDown: 0x4a4f59
    },
    gunman: {
      body: "slim", style: "thug", vars: 2, head: { jaw: 1.05 },
      face: { skin: 0xcf9a70, brow: 0x1a120c, iris: 0x3a5a3a, angry: 0.4, mask: 0xa8323a, maskNose: true, noLips: true, hair: 0x1a1410 },
      hair: "none", cap: 0x1b1d22, bandana: 0xa8323a,
      suit: { base: 0xa8323a, side: 0x8a2830, belt: 0x1b1d22, buckle: 0xc8c8c8, paint: function (U) { var g = U.g; g.fillStyle = "#1b1d22"; g.beginPath(); g.moveTo(U.Xc(-0.07), U.Yt(0.8)); g.lineTo(U.Xc(0.07), U.Yt(0.8)); g.lineTo(U.Xc(0.11), U.Yt(0.06)); g.lineTo(U.Xc(-0.11), U.Yt(0.06)); g.closePath(); g.fill(); } },
      sleeve: 0xa8323a, glove: 0x1b1d22, pants: 0x2b2f3a, boot: 0x2a2018, bootTrim: 0x1a1410, gun: true
    },
    brute: {
      body: "heavy", style: "heavy", head: { jaw: 1.4, chin: 1.2, brow: 1.8, cheek: 1.3, neck: 1.4, nose: 1.15, noseW: 1.3 },
      face: { skin: 0xc78f66, brow: 0x241810, iris: 0x3a2a1a, browT: 1.6, angry: 1, stubble: 0.4, scars: [[-0.55, 0.1, -0.35, -0.3, true], [0.2, 0.62, 0.45, 0.42]], hair: null, frown: 1 },
      hair: "none", beard: 0x2a1c12,
      suit: { base: 0x6b7a3a, side: 0x5a6830, belt: null, seams: false, muscle: 0.6 },
      sleeve: null, skinArms: true, glove: null, pants: 0x3d3f2a, boot: 0x2a241a, bootTrim: 0x1a1610, knucks: 0xc8a24a
    },
    boss: {
      body: "big", style: "heavy", head: { jaw: 1.25, chin: 1.2, brow: 1.4 },
      face: { skin: 0xc08a64, brow: 0x1a120c, iris: 0x2a1a10, angry: 0.8, stubble: 0.35, scars: [[0.45, 0.32, 0.6, -0.15, true]], hair: 0x16100c, hairFront: 0.55, smile: 0.4 },
      hair: "crew", hairC: 0x16100c, beard: 0x16100c, goatee: true, crown: 0xffd23f,
      suit: { base: 0x5b2a7a, side: 0x4a2266, belt: 0x1a1020, buckle: 0xffd23f, paint: function (U) { var g = U.g; g.fillStyle = "#f0e8f0"; g.beginPath(); g.moveTo(U.Xc(-0.06), U.Yt(0.8)); g.lineTo(U.Xc(0.06), U.Yt(0.8)); g.lineTo(U.Xc(0.0), U.Yt(0.45)); g.closePath(); g.fill(); g.fillStyle = "#7a1a2a"; g.beginPath(); g.moveTo(U.Xc(-0.018), U.Yt(0.76)); g.lineTo(U.Xc(0.018), U.Yt(0.76)); g.lineTo(U.Xc(0.025), U.Yt(0.5)); g.lineTo(U.Xc(0), U.Yt(0.46)); g.lineTo(U.Xc(-0.025), U.Yt(0.5)); g.closePath(); g.fill(); g.fillStyle = "#3a1a50"; [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(U.Xc(s * 0.06), U.Yt(0.8)); g.lineTo(U.Xc(s * 0.16), U.Yt(0.74)); g.lineTo(U.Xc(s * 0.02), U.Yt(0.4)); g.closePath(); g.fill(); }); g.fillStyle = "#ffd23f"; [0.36, 0.26, 0.16].forEach(function (y) { g.beginPath(); g.arc(U.Xc(0.03), U.Yt(y), 6 * U.sc, 0, Math.PI * 2); g.fill(); }); } },
      sleeve: 0x5b2a7a, glove: 0x1a1020, pants: 0x2a1a3a, boot: 0x120c14, bootTrim: 0xffd23f, chain: 0xffd23f, cape: { c: 0x2a1a3a, w: 1.0, l: 1.3 }
    },
    // ---------- ивент ----------
    zombie: {
      body: "lean", style: "zombie", vars: 2, head: { jaw: 0.95, cheek: 1.6, socket: 1.8, brow: 1.4, skull: 1.1 },
      face: { skin: 0x86a86a, brow: 0x2a2a1a, browT: 0.5, iris: 0xffd040, blotch: 0.35, blush: 0, socket: 0x1a1410, socketA: 0.8, noLips: true, hair: 0x2a2620, hairFront: 0.6, hairBack: -0.3,
        paint: function (g, X, Y, R, sc) {
          // гниль, синяки, вены, рваный рот с зубами, швы
          for (var k = 0; k < 14; k++) { var lo = (Math.random() - 0.5) * 2.6, la = (Math.random() - 0.4) * 1.4, r = 0.05 + Math.random() * 0.1; radial(g, X(lo), Y(la), R(r), k % 3 ? "rgba(60,70,30,0.5)" : "rgba(90,30,50,0.45)", "rgba(0,0,0,0)"); }
          g.strokeStyle = "rgba(50,30,60,0.55)"; g.lineWidth = 1.5 * sc;
          for (var v = 0; v < 12; v++) { var x = X((Math.random() - 0.5) * 2), y = Y((Math.random() - 0.3) * 1.2); g.beginPath(); g.moveTo(x, y); for (var s = 0; s < 5; s++) { x += (Math.random() - 0.5) * 18 * sc; y += (Math.random() - 0.3) * 16 * sc; g.lineTo(x, y); } g.stroke(); }
          g.fillStyle = "#1a0c0a"; g.beginPath(); g.ellipse(X(0.02), Y(-0.5), R(0.2), R(0.085), 0.08, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#5a1a1a"; g.beginPath(); g.ellipse(X(0.02), Y(-0.5), R(0.16), R(0.06), 0.08, 0, Math.PI * 2); g.fill();
          g.fillStyle = "#e0d8a8"; for (var t = -5; t <= 5; t++) { g.fillRect(X(0.02 + t * 0.028) - 4 * sc, Y(-0.45), 7 * sc, 9 * sc); if (t % 2) g.fillRect(X(0.02 + t * 0.028) - 4 * sc, Y(-0.55) - 4 * sc, 7 * sc, 9 * sc); }
          g.fillStyle = "#3a0a0a"; g.beginPath(); g.ellipse(X(0.42), Y(-0.36), R(0.08), R(0.05), 0.6, 0, Math.PI * 2); g.fill();
          g.strokeStyle = "rgba(20,10,8,0.9)"; g.lineWidth = 2 * sc; g.beginPath(); g.moveTo(X(-0.5), Y(0.55)); g.lineTo(X(0.3), Y(0.62)); g.stroke();
          for (var q = 0; q < 8; q++) { var xx = -0.45 + q * 0.1; g.beginPath(); g.moveTo(X(xx), Y(0.58)); g.lineTo(X(xx + 0.02), Y(0.62)); g.stroke(); }
        } },
      eyeGlow: 0xffc040, hair: "patchy", hairC: 0x2a2620,
      suit: { base: 0x4d5a3c, side: 0x3e4a30, worn: 0.5, belt: 0x2a221a, seams: false,
        paint: function (U) {
          var g = U.g;
          for (var k = 0; k < 9; k++) { radial(g, U.Xu(Math.random()), U.Yt(Math.random() * 0.8), (18 + Math.random() * 40) * U.sc, "rgba(110,20,16,0.75)", "rgba(110,20,16,0)"); }
          for (var h = 0; h < 6; h++) { var x = U.Xu(0.3 + Math.random() * 0.4), y = U.Yt(0.1 + Math.random() * 0.6), r = (10 + Math.random() * 18) * U.sc; g.fillStyle = "#86a86a"; g.beginPath(); g.ellipse(x, y, r, r * 0.7, Math.random(), 0, Math.PI * 2); g.fill(); g.strokeStyle = "#1a1410"; g.lineWidth = 3 * U.sc; g.stroke(); }
          g.fillStyle = "#1a1410"; for (var e = 0; e < 40; e++) { var u = Math.random(); g.beginPath(); g.moveTo(U.Xu(u), U.Yt(-0.13)); g.lineTo(U.Xu(u + 0.01), U.Yt(-0.13 + Math.random() * 0.12)); g.lineTo(U.Xu(u + 0.02), U.Yt(-0.13)); g.fill(); }
        } },
      sleeve: 0x4d5a3c, sleeveTorn: true, skinArms: false, glove: null, pants: 0x3a3226, pantsTorn: true, boot: 0x241c14, bootTrim: 0x1a1410, openHands: true
    },
    skel: { body: "skel", style: "skel", staff: 0x7a5a3a, eyeGlow: 0x7af0ff },
    ghost: { body: "ghost", style: "ghost" },
    butcher: {
      body: "heavy", style: "heavy", head: { jaw: 1.5, chin: 1.3, cheek: 1.6, brow: 1.6, w: 1.08, neck: 1.5, eyeS: 0.85, nose: 1.1, noseW: 1.4 },
      face: { skin: 0xb98a6a, brow: 0x1a120c, browT: 1.4, iris: 0x3a2014, angry: 1, stubble: 0.7, frown: 1, scars: [[-0.15, 0.62, -0.7, -0.3, true], [0.5, 0.0, 0.62, -0.4, true]], hair: null,
        paint: function (g, X, Y, R, sc) { var cs = ["rgba(40,30,24,0.13)", "rgba(40,30,24,0.18)", "rgba(40,30,24,0.23)"]; for (var k = 0; k < 2600 * sc; k++) { var lo = (Math.random() - 0.5) * 6.28, la = 0.35 + Math.random() * 1.2; g.fillStyle = cs[k % 3]; g.fillRect(X(lo), Y(la), 1.6 * sc, 1.6 * sc); } radial(g, X(0.3), Y(-0.6), R(0.12), "rgba(120,20,16,0.6)", "rgba(0,0,0,0)"); } },
      hair: "none",
      suit: { base: 0x7a2a2a, side: 0x5a1e1e, belt: 0x2a1c14, seams: false,
        paint: function (U) {
          var g = U.g, ap = "#d9d2c3";
          g.fillStyle = ap; g.beginPath(); g.moveTo(U.Xc(-0.12), U.Yt(0.72)); g.lineTo(U.Xc(0.12), U.Yt(0.72)); g.lineTo(U.Xc(0.26), U.Yt(0.3)); g.lineTo(U.Xc(0.28), U.Yt(-0.13)); g.lineTo(U.Xc(-0.28), U.Yt(-0.13)); g.lineTo(U.Xc(-0.26), U.Yt(0.3)); g.closePath(); g.fill();
          for (var k = 0; k < 14; k++) radial(g, U.Xc((Math.random() - 0.5) * 0.4), U.Yt(Math.random() * 0.6), (8 + Math.random() * 30) * U.sc, "rgba(130,16,14,0.8)", "rgba(130,16,14,0)");
          g.strokeStyle = "#5a4a3a"; g.lineWidth = 5 * U.sc; [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(U.Xc(s * 0.12), U.Yt(0.72)); g.lineTo(U.Xc(s * 0.08), U.Yt(0.82)); g.stroke(); });
        } },
      sleeve: 0x7a2a2a, sleeveRolled: true, skinArms: false, glove: null, pants: 0x2e2622, boot: 0x1a140f, bootTrim: 0x0e0a08, cleaver: true
    },
    pking: {
      body: "big", style: "pking", pumpkin: true,
      suit: { base: 0x3a1f4f, side: 0x2a1438, belt: 0x6fd14a, buckle: 0xffd23f,
        paint: function (U) { var g = U.g; g.fillStyle = "#ffd23f"; g.fillRect(U.Xc(-0.02), U.Yt(0.82), 0.04 * U.PX, U.Yt(-0.13) - U.Yt(0.82)); g.strokeStyle = "rgba(111,209,74,0.75)"; g.lineWidth = 4 * U.sc; for (var k = 0; k < 6; k++) { var x = U.Xu(Math.random()); g.beginPath(); g.moveTo(x, U.Yt(-0.13)); g.bezierCurveTo(x + 30 * U.sc, U.Yt(0.2), x - 30 * U.sc, U.Yt(0.4), x + 10 * U.sc, U.Yt(0.6)); g.stroke(); } } },
      sleeve: 0x3a1f4f, glove: 0x1f1430, pants: 0x1f1430, boot: 0x120c18, bootTrim: 0x6fd14a, cape: { c: 0x241238, w: 1.1, l: 1.5 }, claws: 0x1f1430
    }
  };
  // Хранитель Вирус: лицо Вируса, мокрые кудри (по центру зелёная полоса, по бокам чёрные), одежда как у Фантома,
  // длинный плащ с зелёной каймой и опущенный на спину капюшон, на груди знак Вируса
  KIND.keeper = Object.assign({}, KIND.virus, {
    body: "hero", heroScale: 1.04, head: { jaw: 1.08, chin: 1.12, cheek: 1.3, brow: 1.3, w: 0.97 },
    hair: "slick", realHair: "wetCurl", hairC: 0x030404, hairTip: 0x2bff7a, stripe: 0.028,
    real: { face: Object.assign({}, KIND.virus.real.face, { angry: 0.3, hair: 0x060807, hairFront: 0.56 }), head: KIND.virus.real.head },
    suit: { base: 0x0a100d, side: 0x0f1a14, yoke: 0x14221a, muscle: 0.85, belt: 0x060a08, buckle: 0x39ff88, emblem: "virus", emblemS: 0.085, emblemC: [0x39ff88, 0x04140a], glow: true, collar: 0x14221a,
      paint: function (U) { wisps(U, 0x39ff88, 9, 5); circuits(U, 0x39ff88, 10, 7); } },
    sleeve: 0x0a100d, glove: 0x0f1a14, pants: 0x0c140f, boot: 0x060a08, bootTrim: 0x39ff88, wrist: 0x39ff88, chains: 0x55645b,
    cape: { c: 0x08110c, w: 1.0, l: 1.65, ragged: true }, hoodBack: { c: 0x0c1611, inner: 0x030705, trim: 0x39ff88 }, wisps: 0x39ff88
  });

  // ================= Мой герой: внешность из аватара Claudix (конструктор avatar.html) =================
  // Причёски — тот же генератор прядей, что в конструкторе аватара (growHair), лицо и цвета — из сохранённого аватара.
// ================= аватар: причёски из тысяч прядей, два цвета =================
var HAIRS = [
  { id: "bald", name: "Лысый", vol: 0 },
  { id: "buzz", name: "Ёжик", vol: 0.008, front: 0.5 },
  { id: "crop", name: "Короткая", vol: 0.022 },
  { id: "spiky", name: "Шипы", vol: 0.05 },
  { id: "up", name: "Как у Вируса", vol: 0.06, front: 0.5 },
  { id: "slick", name: "Зачёс назад", vol: 0.04 },
  { id: "fringe", name: "Чёлка", vol: 0.035, front: 0.5 },
  { id: "undercut", name: "Андеркат", vol: 0.045 },
  { id: "mohawk", name: "Ирокез", vol: 0.012, front: 0.5 },
  { id: "curly", name: "Кудри", vol: 0.065 },
  { id: "bob", name: "Каре", vol: 0.035 },
  { id: "long", name: "Длинные", vol: 0.035 },
  { id: "pony", name: "Хвост", vol: 0.025 },
  { id: "bun", name: "Пучок", vol: 0.025 },
  { id: "dreads", name: "Дреды", vol: 0.04 }
];
var HAIR_BY = {}; HAIRS.forEach(function (h) { HAIR_BY[h.id] = h; });
var HAIR_MODES = [
  { id: "one", name: "Один цвет" }, { id: "tips", name: "Кончики" }, { id: "ombre", name: "Омбре" },
  { id: "streaks", name: "Пряди" }, { id: "split", name: "Пополам" }
];

// контур плеч и груди: суперэллипс в каждом сечении (нужен и волосам, чтобы ложились на плечи)
var BZ = -0.045;
function bustW(y) { var t = sstep(-0.31, -0.47, y), sh = 1 - Math.pow(1 - t, 2.6); return 0.145 + 0.315 * sh - 0.03 * sstep(-0.6, -1.05, y); }
function bustD(y) { return 0.122 + 0.05 * sstep(-0.32, -0.48, y) + 0.012 * sstep(-0.52, -0.75, y); }
function bustN(y) { return 2 + 0.7 * sstep(-0.32, -0.5, y); }
function bustPt(a, y, off, out) {
  var n = bustN(y), ca = Math.cos(a), sa = Math.sin(a), w = bustW(y) + off, d = bustD(y) + off + (ca < 0 ? 0.06 * sstep(-0.5, -0.3, y) * ca * ca : 0);
  var arm = Math.exp(-Math.pow((Math.abs(sa) - 0.87) / 0.05, 2)) * sstep(-0.56, -0.74, y); w *= 1 - 0.035 * arm; d *= 1 - 0.035 * arm;
  var x = w * (sa < 0 ? -1 : 1) * Math.pow(Math.abs(sa), 2 / n), z = d * (ca < 0 ? -1 : 1) * Math.pow(Math.abs(ca), 2 / n);
  if (ca > 0) z += 0.018 * Math.pow(ca, 3) * sstep(-0.42, -0.62, y) * (1 - 0.6 * Math.pow(Math.abs(sa), 2));   // грудь чуть вперёд
  return (out || new THREE.Vector3()).set(x, y, z + BZ);
}
function insideBust(p, pad) {
  if (p.y > -0.305) return false;
  var n = bustN(p.y), w = bustW(p.y) + pad, d = bustD(p.y) + pad + (p.z > BZ ? 0.018 : 0);
  return Math.pow(Math.abs(p.x) / w, n) + Math.pow(Math.abs(p.z - BZ) / d, n) < 1;
}

function growHair(P, F, H, cover) {
  var style = H.style, out = { strands: null, scalp: null, solid: null };
  if (style === "bald") return out;
  var seed = 7 + style.length * 13;
  var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  var c1 = col(H.c1), c2 = col(H.c2), mode = H.mode || "one";
  var pos = [], nor = [], cols = [], idx = [], uvs = [];
  var SXs = 1 / (HW * P.w), SYs = 1 / (HH * P.h), SZs = 1 / (HD * P.d), tmp = new THREE.Vector3(), tmpN = new THREE.Vector3(), side = new THREE.Vector3(), dir = new THREE.Vector3(), outv = new THREE.Vector3();
  var V = function (x, y, z) { return new THREE.Vector3(x || 0, y || 0, z || 0); }, UP = V(0, 1, 0), XA = V(1, 0, 0);
  var PLO = 0;
  function lonlat(p) { var x = p.x * SXs, y = p.y * SYs, z = p.z * SZs, l = Math.sqrt(x * x + y * y + z * z) || 1; PLO = Math.atan2(x, z); return Math.asin(Math.max(-1, Math.min(1, y / l))); }
  function project(p, off) { var la = lonlat(p), lo = PLO; headPt(lo, la, P, tmp); headNormal(lo, la, P, tmpN); p.copy(tmp).addScaledVector(tmpN, off); PLO = lo; return la; }
  // не даём свободной пряди уйти внутрь головы, шеи и плеч
  function pushOut(p, off) {
    if (p.y > -0.24) { var la = lonlat(p), lo = PLO; headPt(lo, la, P, tmp); if (p.length() < tmp.length() + off) { headNormal(lo, la, P, tmpN); p.copy(tmp).addScaledVector(tmpN, off); } }
    else if (p.y > -0.42) { var dx = p.x, dz = p.z + 0.045, r = Math.sqrt(dx * dx + dz * dz), R = 0.135 + off; if (r < R) { if (r < 1e-4) { dz = -1; r = 1; } p.x = dx / r * R; p.z = dz / r * R - 0.045; } }
    for (var k = 0; k < 14 && insideBust(p, 0.01); k++) { if (Math.abs(p.x) > bustW(p.y) * 0.55) p.y += 0.008; else p.z += (p.z > BZ ? 0.006 : -0.006); }
  }
  function covered(p) {
    if (!cover || p.y < -0.3) return false;
    var la = lonlat(p), lo = PLO, c = cover(lo, la); if (c < 0) return false;
    headPt(lo, la, P, tmp); return p.length() - tmp.length() > c - 0.004;
  }
  function colorsAt(lo, la) {
    if (mode === "tips") return [c1, c2, 0.5];
    if (mode === "ombre") return [c1, c2, 0.08];
    if (mode === "streaks") { var s = NZ((lo + 4) / 8, (la + 2) / 4, 6, 2) > 0.6 || (Math.abs(lo - 0.32) < 0.13 && la > 0.25); return [s ? c2 : c1, null, 1]; }
    if (mode === "split") return [lo >= 0 ? c1 : c2, null, 1];
    return [c1, null, 1];
  }
  function addStrand(pts, w0, cs, bright, tipFrom) {
    if (cover) { for (var q = 1; q < pts.length; q++) if (covered(pts[q])) { pts = pts.slice(0, q); break; } }
    if (pts.length < 2) return;
    var b0 = pos.length / 3, S = pts.length - 1, cb = cs[0], ct = cs[1], tf = tipFrom != null ? tipFrom : cs[2];
    var cr = cb.clone().multiplyScalar(0.55);
    for (var i = 0; i <= S; i++) {
      var p = pts[i], t = i / S, w = w0 * (1 - t * 0.85);
      if (i < S) dir.subVectors(pts[i + 1], p); else dir.subVectors(p, pts[i - 1]);
      dir.normalize(); outv.copy(p).normalize(); side.crossVectors(dir, outv); if (side.lengthSq() < 1e-8) side.set(1, 0, 0); side.normalize();
      pos.push(p.x + side.x * w, p.y + side.y * w, p.z + side.z * w, p.x - side.x * w, p.y - side.y * w, p.z - side.z * w);
      nor.push(outv.x, outv.y, outv.z, outv.x, outv.y, outv.z); tanUV(dir, uvs); tanUV(dir, uvs);
      var k = ct && t > tf ? sstep(tf, 1, t) : 0, rt = sstep(0.22, 0, t) * 0.55;
      var r = (cb.r + (ct ? (ct.r - cb.r) * k : 0)) * bright, g = (cb.g + (ct ? (ct.g - cb.g) * k : 0)) * bright, b = (cb.b + (ct ? (ct.b - cb.b) * k : 0)) * bright;
      r += (cr.r - r) * rt; g += (cr.g - g) * rt; b += (cr.b - b) * rt;
      cols.push(r, g, b, r, g, b);
      if (i < S) { var qq = b0 + i * 2; idx.push(qq, qq + 1, qq + 2, qq + 1, qq + 3, qq + 2); }
    }
  }
  function rootAt(minAbove, filt) {
    for (var tries = 0; tries < 60; tries++) {
      var lo = (rnd() * 2 - 1) * Math.PI, la = Math.asin(rnd() * 1.6 - 0.6);
      if (la > hairline(lo, F) + (minAbove || 0.04) && (!filt || filt(lo, la))) return [lo, la];
    }
    return null;
  }
  // прядь, ползущая по коже головы: dir(lo, la, i) — куда ей хочется; после free() падает вниз под своим весом
  function walk(lo, la, o) {
    var root = headPt(lo, la, P), n = headNormal(lo, la, P), cur = root.clone().addScaledVector(n, o.off), pts = [cur.clone()];
    var d = o.dir(lo, la, 0, cur).normalize(), free = false, cla = la, clo = lo;
    for (var i = 0; i < o.steps; i++) {
      if (!free) {
        headNormal(clo, cla, P, tmpN); d.addScaledVector(tmpN, -d.dot(tmpN)).normalize();
        cur.addScaledVector(d, o.L); cla = project(cur, o.off + (o.lift || 0) * (i + 1)); clo = PLO;
        if ((o.free && o.free(clo, cla, cur, i)) || (Math.abs(clo) < 1.3 && cla < hairline(clo, F) - 0.01 && cla > -0.9)) { free = true; }
        if (o.stop && o.stop(clo, cla, cur, i)) { pts.push(cur.clone()); break; }
        d.subVectors(cur, pts[pts.length - 1]).normalize().lerp(o.dir(clo, cla, i + 1, cur).normalize(), o.turn == null ? 0.5 : o.turn).normalize();
      } else {
        d.y -= o.grav == null ? 0.3 : o.grav; if (o.drift) d.add(o.drift); d.normalize();
        cur.addScaledVector(d, o.L);
        if (o.rest && insideBust(cur, 0.01) && Math.abs(cur.x) > 0.12) { pts.push(cur.clone()); break; }
        pushOut(cur, o.off + (o.lift || 0) * (i + 1));
        d.subVectors(cur, pts[pts.length - 1]).normalize();
        if (o.endY != null && cur.y < o.endY) { pts.push(cur.clone()); break; }
      }
      pts.push(cur.clone());
    }
    return pts;
  }
  function fuzz(n, filt, len, w) {
    for (var i = 0; i < n; i++) {
      var r = rootAt(0.005, filt); if (!r) continue;
      var p0 = headPt(r[0], r[1], P), n0 = headNormal(r[0], r[1], P), d0 = n0.clone().multiplyScalar(0.7).add(V(0, 0.15, -0.6)).normalize();
      var l0 = len * (0.6 + rnd() * 0.6), pts = [];
      for (var j = 0; j <= 2; j++) { var u = j / 2; pts.push(p0.clone().addScaledVector(n0, 0.0015 + 0.002 * u).addScaledVector(d0, l0 * u)); }
      addStrand(pts, w || 0.0009, colorsAt(r[0], r[1]), 0.7 + rnd() * 0.45);
    }
  }
  var cs, k, r, pts;

  if (style === "buzz") {
    fuzz(9000 * HAIR_K, null, 0.011, 0.0009);
  } else if (style === "crop") {
    for (k = 0; k < 5200 * HAIR_K; k++) {
      r = rootAt(0.005); if (!r) continue;
      pts = walk(r[0], r[1], { off: 0.003 + rnd() * 0.012, lift: 0.0012, steps: 4, L: 0.011 + rnd() * 0.006,
        dir: function (lo, la) { var t = sstep(0.45, 1.0, la); return V(Math.sin(lo) * 0.15 * (1 - t), -1 + 1.25 * t, -0.35 + 1.35 * t); } });
      addStrand(pts, 0.0014 * HAIR_W, colorsAt(r[0], r[1]), 0.65 + rnd() * 0.5);
    }
    fuzz(1500 * HAIR_K, null, 0.012);
  } else if (style === "spiky" || style === "up" || style === "mohawk") {
    var vert = style !== "spiky", NC = style === "mohawk" ? 30 : 64;
    var mFilt = style === "mohawk" ? function (lo, la) { return Math.abs(Math.sin(lo)) * Math.cos(la) < 0.075 && la > 0.25; } : null;
    for (var ci = 0; ci < NC; ci++) {
      var rt = rootAt(0.06, mFilt), rtry = 0; if (!rt) continue;
      while (vert && !mFilt && sstep(0.85, 0.15, rt[1]) > 0.5 && rtry++ < 40) rt = rootAt(0.06);
      var lo = rt[0], la = rt[1], root = headPt(lo, la, P), nn = headNormal(lo, la, P);
      var back = sstep(0.1, -0.7, Math.cos(lo)) * sstep(1.0, 0.3, la), gd = nn.clone(), L, t1, t2, NS = Math.round(72 * HAIR_K), low = 0;
      if (vert) {
        low = mFilt ? sstep(0.7, 0.2, la) * 0.6 : sstep(0.85, 0.15, la);
        var tUp = UP.clone().addScaledVector(nn, -UP.dot(nn)); if (tUp.lengthSq() < 1e-4) tUp.copy(nn); tUp.normalize();
        var stand = nn.clone().multiplyScalar(0.4).add(UP).normalize(), lie = tUp.addScaledVector(nn, 0.14).normalize();
        gd.copy(stand).lerp(lie, low).normalize();
        L = (0.1 + rnd() * 0.08) * (la > 1.0 ? 1.1 : 1) * (1 - 0.68 * low) * (mFilt ? 1.35 : 1);
        t1 = V().crossVectors(gd, Math.abs(gd.y) < 0.9 ? UP : XA).normalize(); t2 = V().crossVectors(gd, t1).normalize();
      } else {
        gd.y += 0.35 - 1.2 * back; gd.z -= 0.7 * (1 - 0.6 * back); gd.normalize();
        L = (0.09 + rnd() * 0.08) * (la > 1.0 ? 1.15 : 1) * (1 - 0.5 * back);
        t1 = V().crossVectors(nn, gd).normalize(); t2 = V().crossVectors(gd, t1).normalize();
      }
      var curl = vert ? V(nn.x, 0.2, nn.z).normalize().multiplyScalar(0.25 * (1 - low)) : V(0, -0.15, -1).multiplyScalar(0.35);
      cs = colorsAt(lo, la);
      for (var si = 0; si < NS; si++) {
        var a = rnd() * Math.PI * 2, rr = 0.034 * Math.sqrt(rnd()), ox = Math.cos(a) * rr, oy = Math.sin(a) * rr, lk = 0.72 + rnd() * 0.3, wb = (rnd() - 0.5) * 0.008, wb2 = (rnd() - 0.5) * 0.008;
        pts = [];
        for (var j = 0; j <= 5; j++) {
          var u = j / 5, cEnd = 0.08 + 0.25 * low, conv = Math.pow(1 - u, 1.3) * (1 - cEnd) + cEnd, p = root.clone().addScaledVector(nn, -0.004);
          p.addScaledVector(t1, ox * conv).addScaledVector(t2, oy * conv);
          p.addScaledVector(gd, L * lk * u).addScaledVector(curl, L * lk * u * u).addScaledVector(t1, wb * Math.sin(u * Math.PI)).addScaledVector(t2, wb2 * Math.sin(u * Math.PI));
          pts.push(p);
        }
        addStrand(pts, (0.0014 + rnd() * 0.0007) * HAIR_W, cs, 0.7 + rnd() * 0.5, mode === "tips" ? 0.5 + 0.42 * low : null);
      }
    }
    if (style === "mohawk") fuzz(8000 * HAIR_K, null, 0.009);
    else {
      if (vert) for (var bu = 0; bu < 3200 * HAIR_K; bu++) {
        var rb = rootAt(0.005); if (!rb) continue; var lowb = sstep(0.95, 0.3, rb[1]); if (rnd() > lowb + 0.08) continue;
        var pb = headPt(rb[0], rb[1], P), nb = headNormal(rb[0], rb[1], P), offb = 0.003 + rnd() * 0.009, db = UP.clone().addScaledVector(nb, -UP.dot(nb));
        if (db.lengthSq() < 1e-4) continue;
        db.normalize(); var cur2 = pb.clone().addScaledVector(nb, offb), ptsB = [cur2.clone()], stB = 0.011 + rnd() * 0.008;
        for (var sb = 0; sb < 5; sb++) { cur2.addScaledVector(db, stB); project(cur2, offb + 0.0025 * (sb + 1)); db.subVectors(cur2, ptsB[ptsB.length - 1]).normalize(); ptsB.push(cur2.clone()); }
        addStrand(ptsB, 0.0013 + rnd() * 0.0005, colorsAt(rb[0], rb[1]), 0.6 + rnd() * 0.45, 2);
      }
      for (var fi = 0; fi < 1600 * HAIR_K; fi++) {
        var r2 = rootAt(0.02); if (!r2) continue; var p0 = headPt(r2[0], r2[1], P), n0 = headNormal(r2[0], r2[1], P), d0 = n0.clone(); if (vert) d0.y += 0.9; else { d0.y += 0.5; d0.z -= 1.2; } d0.normalize();
        var l0 = 0.02 + rnd() * 0.025, pts2 = [];
        for (var j2 = 0; j2 <= 3; j2++) { var u2 = j2 / 3; pts2.push(p0.clone().addScaledVector(n0, 0.002 + 0.004 * u2).addScaledVector(d0, l0 * u2)); }
        addStrand(pts2, 0.0009, colorsAt(r2[0], r2[1]), 0.6 + rnd() * 0.4, 0.8);
      }
    }
  } else if (style === "slick" || style === "undercut") {
    var under = style === "undercut", topF = under ? function (lo, la) { return la > 0.62 - 0.15 * sstep(0.2, -0.6, Math.cos(lo)) && Math.cos(lo) > -0.55; } : null;
    var NSL = Math.round((under ? 2600 : 3400) * HAIR_K);
    for (k = 0; k < NSL; k++) {
      r = rootAt(0.005, topF); if (!r) continue;
      var p1 = headPt(r[0], r[1], P), n1 = headNormal(r[0], r[1], P), off = (under ? 0.01 + rnd() * 0.032 : 0.004 + rnd() * 0.02) + 0.012 * sstep(0.3, 1.2, r[1]);
      var pts3 = [], cur = p1.clone().addScaledVector(n1, off), d = V((rnd() - 0.5) * 0.15, under ? 0.55 : 0.25, -1);
      d.addScaledVector(n1, -d.dot(n1)).normalize();
      var steps = under ? 7 : 9, stepL = 0.032 + rnd() * 0.012, la3 = r[1];
      pts3.push(cur.clone());
      for (var st = 0; st < steps; st++) {
        cur.addScaledVector(d, stepL); la3 = project(cur, off + 0.006 * (st / steps) + (under ? 0.012 * Math.sin(st / steps * Math.PI) : 0));
        d.subVectors(cur, pts3[pts3.length - 1]).normalize(); d.z -= 0.25; d.y -= 0.12 * sstep(0.6, -0.2, la3); tmpN.copy(cur).normalize(); d.addScaledVector(tmpN, -d.dot(tmpN)).normalize();
        pts3.push(cur.clone());
        if (la3 < (under ? 0.35 : -0.45)) break;
      }
      if (pts3.length >= 3) addStrand(pts3, (0.0014 + rnd() * 0.0006) * HAIR_W, colorsAt(r[0], r[1]), 0.62 + rnd() * 0.5);
    }
    if (under) fuzz(7000 * HAIR_K, function (lo, la) { return !topF(lo, la); }, 0.009);
  } else if (style === "fringe") {
    // чёлка набок: с макушки вперёд и чуть влево, на лбу свисает до бровей
    for (k = 0; k < 4400 * HAIR_K; k++) {
      r = rootAt(0.005); if (!r) continue;
      var frontR = Math.cos(r[0]) > -0.15;
      pts = walk(r[0], r[1], { off: 0.004 + rnd() * 0.016, lift: 0.0008, steps: frontR ? 16 : 8, L: 0.016 + rnd() * 0.004, turn: 0.4,
        dir: frontR ? function (lo, la) { var t = sstep(-0.1, 0.6, Math.cos(lo)); return V(-0.42 * t + Math.sin(lo) * 0.5 * (1 - t), -0.25 - 0.6 * (1 - t), 1.0 * t - 0.1); }
          : function () { return V(0, -1, -0.25); },
        free: frontR ? function (lo, la) { return Math.cos(lo) > 0.55 && la < hairline(lo, F) + 0.02; } : function (lo, la) { return la < -0.35; },
        grav: 0.18, endY: frontR ? 0.055 + 0.06 * sstep(0.05, 0.5, Math.abs(r[0] + 0.2)) : -0.2 });
      addStrand(pts, 0.0014 * HAIR_W, colorsAt(r[0], r[1]), 0.62 + rnd() * 0.5);
    }
    fuzz(1200 * HAIR_K, null, 0.012);
  } else if (style === "long" || style === "bob") {
    var bob = style === "bob";
    for (k = 0; k < (bob ? 5200 : 5600) * HAIR_K; k++) {
      r = rootAt(0.005); if (!r) continue;
      var sg = Math.sin(r[0]) >= 0 ? 1 : -1, endY = bob ? -0.2 - rnd() * 0.025 : -0.6 - rnd() * 0.08;
      pts = walk(r[0], r[1], { off: 0.004 + rnd() * 0.016, lift: 0.0006, steps: bob ? 22 : 34, L: 0.022, turn: 0.45,
        dir: function (lo, la) { var f = Math.max(0, Math.cos(lo)); return V(sg * 0.95 * f, -1, -0.3 * (1 - f)); },
        free: function (lo, la) { return la < -0.05 || (Math.cos(lo) > 0.2 && la < 0.36); }, grav: 0.25, endY: endY, rest: true });
      if (bob && pts.length > 3) { var e = pts[pts.length - 1], e2 = pts[pts.length - 2]; e.x -= Math.sign(e.x) * 0.012; e.z -= Math.sign(e.z + 0.045) * 0.008; e2.x -= Math.sign(e2.x) * 0.004; }
      addStrand(pts, 0.0015 * HAIR_W, colorsAt(r[0], r[1]), 0.62 + rnd() * 0.5);
    }
    fuzz(900 * HAIR_K, null, 0.012);
  } else if (style === "pony" || style === "bun") {
    var bunS = style === "bun", Glo = Math.PI, Gla = bunS ? 0.92 : 0.28, G = headPt(Glo, Gla, P), Gn = headNormal(Glo, Gla, P);
    G.addScaledVector(Gn, 0.018);
    for (k = 0; k < 3600 * HAIR_K; k++) {
      r = rootAt(0.005); if (!r) continue;
      pts = walk(r[0], r[1], { off: 0.003 + rnd() * 0.01, lift: 0.0002, steps: 26, L: 0.02, turn: 0.6,
        dir: function (lo, la, i, cur) { return G.clone().sub(cur); }, stop: function (lo, la, cur) { return cur.distanceTo(G) < 0.03; } });
      addStrand(pts, 0.0013 * HAIR_W, colorsAt(r[0], r[1]), 0.6 + rnd() * 0.5, 2);
    }
    var tieAx = Gn.clone();
    if (!bunS) {
      // хвост: пучок прядей из резинки, свисает по затылку на спину
      for (k = 0; k < 2600 * HAIR_K; k++) {
        var a2 = rnd() * Math.PI * 2, r0 = 0.018 * Math.sqrt(rnd()), t1v = V(1, 0, 0), t2v = V(0, 1, 0).addScaledVector(Gn, -Gn.y).normalize();
        var st0 = G.clone().addScaledVector(t1v, Math.cos(a2) * r0).addScaledVector(t2v, Math.sin(a2) * r0).addScaledVector(Gn, 0.02);
        var dd = Gn.clone().multiplyScalar(1).add(V(Math.cos(a2) * 0.25, 0.15, 0)).normalize(), cp = st0.clone(), pp = [cp.clone()], spread = 0.6 + rnd() * 0.8;
        for (var s2 = 0; s2 < 26; s2++) {
          dd.y -= 0.22; dd.x += Math.cos(a2) * 0.015 * spread; dd.normalize(); cp.addScaledVector(dd, 0.022); pushOut(cp, 0.012);
          dd.subVectors(cp, pp[pp.length - 1]).normalize(); pp.push(cp.clone()); if (cp.y < -0.5 - rnd() * 0.08) break;
        }
        addStrand(pp, 0.0015 * HAIR_W, colorsAt(Math.PI * (Math.cos(a2) > 0 ? 0.99 : -0.99), 0.2), 0.62 + rnd() * 0.5);
      }
    } else {
      // пучок: пряди наматываются на шар
      var BC = G.clone().addScaledVector(Gn, 0.05), BR = 0.06;
      for (k = 0; k < 1800 * HAIR_K; k++) {
        var ax = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), st1 = V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); st1.addScaledVector(ax, -st1.dot(ax)).normalize();
        var st2 = V().crossVectors(ax, st1), ang0 = rnd() * 6.28, span = 1.4 + rnd() * 1.4, rr2 = BR * (0.9 + rnd() * 0.15), bp = [];
        for (var bj = 0; bj <= 10; bj++) { var an = ang0 + span * bj / 10; bp.push(BC.clone().addScaledVector(st1, Math.cos(an) * rr2).addScaledVector(st2, Math.sin(an) * rr2)); }
        addStrand(bp, 0.0016 * HAIR_W, colorsAt((lonlat(bp[5]), PLO), 0.9), 0.62 + rnd() * 0.5, 2);
      }
      tieAx = Gn.clone();
    }
    out.tie = { pos: G.clone().addScaledVector(Gn, bunS ? 0.012 : 0.022), axis: tieAx };
    fuzz(900 * HAIR_K, null, 0.01);
  } else if (style === "curly") {
    // кудри: спиральные локоны торчат от головы шапкой
    for (k = 0; k < 2600 * HAIR_K; k++) {
      r = rootAt(0.01); if (!r) continue;
      var rp = headPt(r[0], r[1], P), rn = headNormal(r[0], r[1], P), ax2 = rn.clone().multiplyScalar(1).add(V(0, 0.25 * sstep(0.2, -0.4, r[1]) - 0.2, 0)).normalize();
      var u1 = V().crossVectors(ax2, Math.abs(ax2.y) < 0.9 ? UP : XA).normalize(), u2 = V().crossVectors(ax2, u1), Lc = (0.045 + rnd() * 0.035) * (0.55 + 0.45 * sstep(-0.2, 0.9, r[1])) * (Math.cos(r[0]) > 0.6 && r[1] < 0.7 ? 0.6 : 1);
      var cr2 = 0.007 + rnd() * 0.005, turns = 2 + rnd() * 1.5, ph = rnd() * 6.28, cp2 = [];
      for (var cj = 0; cj <= 16; cj++) { var cu = cj / 16, th = ph + cu * turns * Math.PI * 2, rad = cr2 * sstep(0, 0.2, cu); var q = rp.clone().addScaledVector(ax2, 0.002 + Lc * cu).addScaledVector(u1, Math.cos(th) * rad).addScaledVector(u2, Math.sin(th) * rad); q.y -= 0.02 * cu * cu * sstep(0.4, -0.3, r[1]); cp2.push(q); }
      addStrand(cp2, 0.0017 * HAIR_W, colorsAt(r[0], r[1]), 0.62 + rnd() * 0.5);
    }
    fuzz(2000 * HAIR_K, null, 0.014);
  } else if (style === "dreads") {
    var parts = [], roots = [];
    for (k = 0; k < 400 && roots.length < 74; k++) {
      r = rootAt(0.03); if (!r) continue;
      var ok = true; for (var q2 = 0; q2 < roots.length; q2++) { var dl = r[0] - roots[q2][0], da = r[1] - roots[q2][1]; if (dl * dl * Math.cos(r[1]) * Math.cos(r[1]) + da * da < 0.045) { ok = false; break; } }
      if (ok) roots.push(r);
    }
    roots.forEach(function (rr3, di) {
      var sg2 = Math.sin(rr3[0]) >= 0 ? 1 : -1;
      var dp = walk(rr3[0], rr3[1], { off: 0.014, lift: 0.0004, steps: 26, L: 0.028, turn: 0.45,
        dir: function (lo, la) { var f = Math.max(0, Math.cos(lo)); return V(sg2 * 0.95 * f, -1, -0.3 * (1 - f)); },
        free: function (lo, la) { return la < 0.05 || (Math.cos(lo) > 0.2 && la < 0.36); }, grav: 0.28, rest: true, endY: -0.42 - ((di * 37) % 17) / 17 * 0.16 });
      if (cover) { for (var qq = 1; qq < dp.length; qq++) if (covered(dp[qq])) { dp = dp.slice(0, qq); break; } }
      if (dp.length < 4) return;
      var segs = Math.min(40, dp.length * 2), g = tubeAlong(dp, 0.011, 0.008, segs), pa = g.attributes.position, cc = new Float32Array(pa.count * 3), csd = colorsAt(rr3[0], rr3[1]);
      for (var vi = 0; vi < pa.count; vi++) {
        var tt = Math.floor(vi / 9) / segs, kk = csd[1] && tt > csd[2] ? sstep(csd[2], 1, tt) : 0, br = 0.75 + 0.35 * NZ(vi * 0.013, tt * 3, 8, 2);
        cc[vi * 3] = (csd[0].r + (csd[1] ? (csd[1].r - csd[0].r) * kk : 0)) * br; cc[vi * 3 + 1] = (csd[0].g + (csd[1] ? (csd[1].g - csd[0].g) * kk : 0)) * br; cc[vi * 3 + 2] = (csd[0].b + (csd[1] ? (csd[1].b - csd[0].b) * kk : 0)) * br;
      }
      g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); parts.push({ g: g });
    });
    if (parts.length) out.solid = mergeParts(parts);
    fuzz(5000 * HAIR_K, null, 0.008);
  }
  // пушок у линии роста волос
  if (style !== "buzz" && style !== "mohawk" && style !== "dreads") for (var hi = 0; hi < 900 * HAIR_K; hi++) {
    var hlo = (rnd() * 2 - 1) * 1.45, hla = hairline(hlo, F) + 0.01 + rnd() * rnd() * 0.08, hp = headPt(hlo, hla, P), hn = headNormal(hlo, hla, P), hd = V(0, 1, style === "slick" || style === "pony" || style === "bun" ? -1.4 : -0.6);
    hd.addScaledVector(hn, -hd.dot(hn)).normalize(); var hlen = 0.012 + rnd() * 0.02, hpts = [];
    for (var hj = 0; hj <= 3; hj++) { var hu = hj / 3; hpts.push(hp.clone().addScaledVector(hn, 0.0015 + 0.003 * hu).addScaledVector(hd, hlen * hu)); }
    addStrand(hpts, 0.0008, colorsAt(hlo, hla), 0.8 + rnd() * 0.35);
  }
  if (pos.length) {
    var g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g2.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g2.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); g2.setIndex(idx);
    out.strands = g2;
  }
  // подложка под волосами: кожа головы не просвечивает
  var sc = shell(P, function (lon, lat) { return sstep(hairline(lon, F) + 0.01, hairline(lon, F) + 0.09, lat); }, function (lon, lat) { return 0.003 + 0.004 * Math.max(0, Math.sin(lat)); });
  var dk = style === "buzz" || style === "mohawk" || style === "undercut" ? 0.5 : 0.62;
  colorize(sc, function (x, y, z) {
    var lo = Math.atan2(x, z), la = Math.atan2(y, Math.sqrt(x * x + z * z)), c = colorsAt(lo, la)[0], n = 0.8 + 0.4 * NZ((lo + Math.PI) / 6.283, (y + 0.3) * 0.25, 32, 2);
    return { r: c.r * dk * n, g: c.g * dk * n, b: c.b * dk * n };
  });
  out.scalp = sc;
  return out;
}
  var AVA_DEF = { face: { shape: "oval", jaw: 0, chin: 0, cheek: 0, nose: 0, noseW: 0, width: 0, lips: 0, skin: 0xe8b48a, iris: 0x5a3a22, brow: 0x2a1c12, freckles: 0, stubble: 0, expr: "smirk" },
    hair: { style: "up", c1: 0x0b0d0c, c2: 0x39ff88, mode: "tips", beard: "none" }, acc: { head: "none", eyes: "none", ears: "phones", neck: "chain", face: "none", c: 0x16171b, c2: 0xe0c060 },
    cloth: { type: "hoodie", c: 0x16171b, c2: 0x39ff88 } };
  var AVA_SHAPE = { oval: { jaw: 1.0, chin: 1.05, cheek: 1.15, w: 0.97, h: 1.06, oval: 1 }, round: { jaw: 1.2, chin: 0.9, cheek: 1.25, w: 1.07, h: 0.97, oval: 0.2 }, square: { jaw: 1.4, chin: 1.25, cheek: 1.05, w: 1.03, h: 1.02, oval: 0 },
    heart: { jaw: 0.88, chin: 0.92, cheek: 1.35, w: 1.0, h: 1.03, oval: 1 }, long: { jaw: 1.05, chin: 1.2, cheek: 1.0, w: 0.93, h: 1.11, oval: 0.6 }, sport: { jaw: 0.94, chin: 1.05, cheek: 1.25, brow: 1.2, w: 0.95, h: 1.08, sport: 0.45, oval: 1 } };
  var AVA_EXPR = { calm: [0.15, 0.1], smile: [0.9, 0], smirk: [0.5, 0.35], serious: [0, 0.55], cocky: [0.35, 0.8] };
  function avaLoad() {
    var a = null; try { var sv = JSON.parse(localStorage.getItem("claudix-avatar-v1") || "null"); if (sv && sv.a) a = sv.a; } catch (e) { /* без памяти */ }
    var o = {}; Object.keys(AVA_DEF).forEach(function (k) { o[k] = Object.assign({}, AVA_DEF[k], (a && a[k]) || {}); }); return o;
  }
  function avatarKind(a) {
    var f = a.face, h = a.hair, cl = a.cloth, ac = a.acc, num = function (v) { return Math.max(-1, Math.min(1, +v || 0)); };
    var o = Object.assign({ jaw: 1, chin: 1, cheek: 1, brow: 1, w: 1, h: 1 }, AVA_SHAPE[f.shape] || AVA_SHAPE.oval);
    o.jaw += 0.3 * num(f.jaw); o.chin += 0.3 * num(f.chin); o.cheek += 0.4 * num(f.cheek); o.nose = 1 + 0.25 * num(f.nose); o.noseW = 1 + 0.25 * num(f.noseW); o.w *= 1 + 0.06 * num(f.width); o.lips = 1 + 0.35 * num(f.lips);
    var ex = AVA_EXPR[f.expr] || AVA_EXPR.smirk, hs = HAIR_BY[h.style] || HAIRS[0], bald = h.style === "bald";
    var dk = function (c, k) { return new THREE.Color(c).multiplyScalar(k).getHex(); };
    var K = { body: "hero", style: "hero", head: o, real: { head: o },
      face: { skin: f.skin, brow: f.brow, iris: f.iris, hair: bald ? null : h.c1, hairFront: hs.front, stubble: +f.stubble || 0, stubbleC: f.brow, freckles: +f.freckles || 0, smile: ex[0], angry: ex[1], blush: 1,
        scars: ac.face === "scar" ? [[-0.3, 0.42, -0.42, 0.12, true]] : null },
      hair: bald ? "none" : "ava", avaHair: bald ? null : { style: h.style, c1: h.c1, c2: h.c2, mode: h.mode },
      suit: { base: cl.c, side: dk(cl.c, 0.82), yoke: dk(cl.c, 0.9), muscle: 0.6, belt: 0x15161a, buckle: cl.c2, collar: dk(cl.c, 0.82), seams: true },
      sleeve: cl.c, glove: null, pants: 0x232a38, boot: 0x16181c, bootTrim: cl.c2 };
    if (h.beard === "beard" || h.beard === "goatee") { K.beard = h.c1; K.goatee = h.beard === "goatee"; }
    if (cl.type === "hoodie") K.hoodDown = dk(cl.c, 0.9);
    var hd = ac.head;
    if (hd === "cap" || hd === "capb") { K.cap = ac.c; K.avaCover = function (lo, la) { return la > 0.3 ? 0.03 : -1; }; }
    else if (hd === "santa") { K.cap = 0xd0201a; K.avaCover = function (lo, la) { return la > 0.3 ? 0.03 : -1; }; }
    else if (hd === "beanie") { K.cap = ac.c; K.avaCover = function (lo, la) { return la > 0.28 ? 0.035 : -1; }; }
    else if (hd === "bandana") K.bandana = ac.c;
    else if (hd === "hood") { K.hood = { c: ac.c, inner: dk(ac.c, 0.4) }; K.avaCover = function (lo, la) { return la > 0.25 || Math.abs(lo) > 0.95 ? 0.06 : -1; }; }
    if (ac.face === "mask") K.mask = ac.c;
    if (ac.ears === "virus") K.implant = 0x39ff88;
    return K;
  }
  KIND.mine = avatarKind(avaLoad());
  // чужой «Мой герой»: аватар соперника нам не виден, показываем общий облик
  KIND.mineX = avatarKind({ face: AVA_DEF.face, hair: AVA_DEF.hair, acc: Object.assign({}, AVA_DEF.acc, { ears: "none" }), cloth: { type: "hoodie", c: 0x2b6cff, c2: 0xffc933 } });

  // ================= HD-персонажи: сборка =================
  var BODY = {
    hero:  { tk: 1, tz: 0.64, lk: 1, ak: 1, sh: 0.37, hx: 0.13 },
    slim:  { tk: 0.92, tz: 0.62, lk: 0.92, ak: 0.9, sh: 0.35, hx: 0.125 },
    heavy: { tk: 1.2, tz: 0.76, lk: 1.24, ak: 1.28, sh: 0.43, hx: 0.15, belly: 1 },
    lean:  { tk: 0.86, tz: 0.6, lk: 0.84, ak: 0.82, sh: 0.34, hx: 0.12 },
    big:   { tk: 1.12, tz: 0.7, lk: 1.1, ak: 1.12, sh: 0.4, hx: 0.14 },
    skel:  { tk: 1, tz: 0.64, lk: 1, ak: 1, sh: 0.33, hx: 0.12 },
    ghost: { tk: 1, tz: 0.64, lk: 1, ak: 1, sh: 0.4, hx: 0.12 }
  };
  // у героя крупным планом низ торса — таз: ровнее и ниже, без круглого «подгузника» между ног
  var TORSO_PROF_R = [[0.0, -0.165], [0.12, -0.16], [0.2, -0.125], [0.238, -0.05], [0.245, 0.0], [0.24, 0.08], [0.222, 0.16], [0.215, 0.24], [0.235, 0.34], [0.272, 0.46], [0.298, 0.56], [0.31, 0.64], [0.305, 0.7], [0.28, 0.75], [0.21, 0.795], [0.11, 0.822], [0.0, 0.83]];
  var TORSO_PROF = [[0.0, -0.13], [0.16, -0.125], [0.225, -0.08], [0.245, 0.0], [0.24, 0.08], [0.222, 0.16], [0.215, 0.24], [0.235, 0.34], [0.272, 0.46], [0.298, 0.56], [0.31, 0.64], [0.305, 0.7], [0.28, 0.75], [0.21, 0.795], [0.11, 0.822], [0.0, 0.83]];
  var CH_TPL = {};
  var THUG_SKIN = [0xd9a67a, 0xa8754e, 0x70503a], THUG_IRIS = [0x4a3a2a, 0x3a5a7a, 0x2a1c14], THUG_HOOD = [0x555b66, 0x3a4a5e, 0x5e4a3a];
  var ZOMBIE_SKIN = [0x86a86a, 0x9aa88a];

  // материалы шаблона: у каждого экземпляра свои копии (для вспышки и прозрачности), текстуры общие
  function tplMats(face, suit, K) {
    var M = {};
    M.skin = makeSkinMat(face, K);
    M.suit = new THREE.MeshStandardMaterial({ map: suit ? suit.map : null, roughness: K && K.suitRough != null ? K.suitRough : 0.5, metalness: 0.12, emissiveMap: suit && suit.em ? suit.em : null, emissive: suit && suit.em ? new THREE.Color(1.3, 1.3, 1.3) : new THREE.Color(0, 0, 0) });
    M.cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05, map: T("fabric"), skinning: true });
    M.clothDS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.02, side: THREE.DoubleSide, map: T("fabric"), skinning: true });
    if (REAL && GFX.hi && K && K.big) {
      // герой крупным планом: костюм и одежда — ткань с переплетением нитей и мягким бархатным отблеском, а не пластик
      var sk = K.suitRough != null ? Math.max(0.45, K.suitRough) : 0.62;
      M.suit = new THREE.MeshPhysicalMaterial({ map: suit ? suit.map : null, roughness: sk, metalness: 0.04, normalMap: weaveNormals(1024, 512, 3), normalScale: new THREE.Vector2(0.35, 0.35), sheen: new THREE.Color(0.22, 0.22, 0.24),
        emissiveMap: suit && suit.em ? suit.em : null, emissive: suit && suit.em ? new THREE.Color(1.3, 1.3, 1.3) : new THREE.Color(0, 0, 0) });
      M.cloth = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.03, map: T("fabric"), normalMap: weaveNormals(256, 256, 3), normalScale: new THREE.Vector2(0.3, 0.3), sheen: new THREE.Color(0.2, 0.2, 0.22), skinning: true });
      M.clothDS = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.02, side: THREE.DoubleSide, map: T("fabric"), normalMap: weaveNormals(256, 256, 3), normalScale: new THREE.Vector2(0.3, 0.3), sheen: new THREE.Color(0.2, 0.2, 0.22), skinning: true });
    }
    M.hard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75, skinning: true });
    M.armor = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 0.82, skinning: true, side: THREE.DoubleSide,
      emissive: K && K.armor ? col(K.armor.c).multiplyScalar(0.14) : new THREE.Color(0, 0, 0) });
    M.armor.userData.armor = true;
    // герой крупным планом: шлем и металл как покрытые лаком, а не игрушечный пластик
    if (REAL && GFX.hi && K && K.big) M.hard = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.5, clearcoat: 0.55, clearcoatRoughness: 0.14, skinning: true });
    M.strand = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.3 });
    M.strand.userData.kk = true; M.strand.onBeforeCompile = kkHook; M.strand.customProgramCacheKey = kkKey;
    M.lash = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.5 });
    M.lava = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    M.throat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.6, emissive: col(0x2a0838), emissiveIntensity: 0.6 });
    M.hoodIn = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.BackSide, envMapIntensity: 0.15 });
    M.hoodOut = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.02, map: T("fabric") });
    M.hair = REAL && GFX.hi && K && K.big ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.02, side: THREE.DoubleSide, sheen: new THREE.Color(0.22, 0.2, 0.18) })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.05, side: THREE.DoubleSide });
    M.glow = new THREE.MeshBasicMaterial({ vertexColors: true, skinning: true });
    M.fire = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    return M;
  }
  function TB() { this.p = {}; this.extra = []; }
  TB.prototype.blend = function (mat, b0, b1, geo, wfn) { this.extra.push({ mat: mat, b0: b0, b1: b1, geo: geo, wfn: wfn }); };
  TB.prototype.add = function (group, mat, g, m, c, uv) { var k = group + "|" + mat; (this.p[k] || (this.p[k] = [])).push({ g: g, m: m, c: c, uv: uv }); };
  // руки, ноги, доспехи и свечения склеиваем в одну меш с костями: у каждого персонажа в 2–3 раза меньше отрисовок
  var BONES = ["hips", "torso", "head", "legL", "shinL", "legR", "shinR", "armL", "foreL", "armR", "foreR"];
  var SKIN_MATS = { cloth: 1, clothDS: 1, hard: 1, glow: 1, armor: 1, skinB: 1, denim: 1, shoe: 1, handO: 1, handF: 1 };
  function restMats(B, info) {
    var T = function (x, y, z) { return new THREE.Matrix4().makeTranslation(x, y, z); }, R = {}, fk = B.ak > 1.1 ? 1.04 : 1;
    R.hips = T(0, 1.22, 0); R.torso = T(0, 1.22, 0);
    R.legL = R.hips.clone().multiply(T(-B.hx, 0, 0)); R.legR = R.hips.clone().multiply(T(B.hx, 0, 0));
    R.shinL = R.legL.clone().multiply(T(0, -0.585, 0)); R.shinR = R.legR.clone().multiply(T(0, -0.585, 0));
    R.armL = R.torso.clone().multiply(T(-B.sh, 0.7, -0.01)); R.armR = R.torso.clone().multiply(T(B.sh, 0.7, -0.01));
    R.foreL = R.armL.clone().multiply(T(0, -0.4 * fk, 0)); R.foreR = R.armR.clone().multiply(T(0, -0.4 * fk, 0));
    R.head = R.torso.clone().multiply(T(0, info.headY, 0.01)); if (info.headK) R.head.multiply(new THREE.Matrix4().makeScale(info.headK, info.headK, info.headK));
    return R;
  }
  function concatGeo(list) {
    var names = ["position", "normal", "uv", "color", "skinIndex", "skinWeight"], out = new THREE.BufferGeometry();
    names.forEach(function (nm) {
      var first = list[0].attributes[nm]; if (!first) return;
      var total = 0; list.forEach(function (g) { total += g.attributes[nm].array.length; });
      var arr = new first.array.constructor(total), off = 0;
      list.forEach(function (g) { arr.set(g.attributes[nm].array, off); off += g.attributes[nm].array.length; g.dispose(); });
      out.setAttribute(nm, new THREE.BufferAttribute(arr, first.itemSize));
    });
    out.computeBoundingSphere(); return out;
  }
  TB.prototype.build = function (B, info) {
    var self = this, out = [], skin = {}, RM = B ? restMats(B, info) : null;
    Object.keys(this.p).forEach(function (k) {
      var s = k.split("|"), group = s[0], mat = s[1], geo = mergeParts(self.p[k]);
      var bi = BONES.indexOf(group);
      if (RM && bi >= 0 && SKIN_MATS[mat]) {
        geo.applyMatrix4(RM[group]);
        var n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
        for (var i = 0; i < n; i++) { si[i * 4] = bi; sw[i * 4] = 1; }
        geo.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
        (skin[mat] || (skin[mat] = [])).push(geo);
      } else out.push({ group: group, mat: mat, geo: geo });
    });
    if (RM) this.extra.forEach(function (e) {
      if (e.w3) { civBlend3(e, skin, RM); return; }
      var geo = mergeParts([{ g: e.geo }]), pa = geo.attributes.position, n = pa.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), i0 = BONES.indexOf(e.b0), i1 = BONES.indexOf(e.b1);
      for (var i = 0; i < n; i++) { var w = e.wfn(pa.getY(i)); si[i * 4] = i0; si[i * 4 + 1] = i1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
      geo.applyMatrix4(RM[e.b0]);
      geo.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
      (skin[e.mat] || (skin[e.mat] = [])).push(geo);
    });
    Object.keys(skin).forEach(function (mat) { out.push({ group: "body", mat: mat, geo: concatGeo(skin[mat]), skinned: true }); });
    return out;
  };
  function vgrad(g, c0, c1, y0, y1) {
    var a = col(c0), b = col(c1);
    return colorize(g, function (x, y) { var t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t }; });
  }
  // волосы: ворс разного оттенка, к кончикам светлее
  // зелёная полоса по центру причёски (Хранитель Вирус)
  function stripeCap(cap, K, k) {
    var sca = cap.attributes.position, scc = cap.attributes.color, sgr = col(K.hairTip).multiplyScalar(k);
    for (var i = 0; i < sca.count; i++) { var w = sstep(K.stripe + 0.012, K.stripe - 0.008, Math.abs(sca.getX(i))); if (w > 0) scc.setXYZ(i, scc.getX(i) + (sgr.r - scc.getX(i)) * w, scc.getY(i) + (sgr.g - scc.getY(i)) * w, scc.getZ(i) + (sgr.b - scc.getZ(i)) * w); }
  }
  function hairColorize(g, base, tip, P, streak) {
    var a = col(base);
    return colorize(g, function (x, y, z) {
      var lon = Math.atan2(x, z), n = NZ((lon + Math.PI) / (Math.PI * 2), (y + 0.3) / 0.6 * 0.15, 32 * (streak || 1), 2), m = NZ(x * 3 + 0.5, z * 3 + 0.5, 8, 2), k = 0.72 + n * 0.45 + (m - 0.5) * 0.2;
      return { r: a.r * k, g: a.g * k, b: a.b * k };
    });
  }
  // шип волос: тёмный у корня, к кончику цвета tip
  function tipStrand(len, r0, bend, c0, c1) {
    var g = new THREE.ConeGeometry(r0, len, 6, 4, false), a = g.attributes.position, A = col(c0), B = col(c1), cc = new Float32Array(a.count * 3);
    for (var i = 0; i < a.count; i++) { var y = a.getY(i), t = (y + len / 2) / len, w = Math.max(0, (t - 0.45) / 0.55); a.setZ(i, a.getZ(i) - bend * t * t * len); a.setY(i, y + len / 2); cc[i * 3] = A.r + (B.r - A.r) * w; cc[i * 3 + 1] = A.g + (B.g - A.g) * w; cc[i * 3 + 2] = A.b + (B.b - A.b) * w; }
    g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); g.computeVertexNormals(); return g;
  }
  // конус-прядь: шип, язык пламени или рог, выровненный по направлению dir
  function strand(len, r0, bend, segs, c0, c1) {
    var g = new THREE.ConeGeometry(r0, len, 7, segs || 4, false), a = g.attributes.position, A = c0.isColor ? c0 : col(c0), B = c1 == null ? A : (c1.isColor ? c1 : col(c1)), cc = new Float32Array(a.count * 3);
    for (var i = 0; i < a.count; i++) { var y = a.getY(i), t = (y + len / 2) / len; a.setZ(i, a.getZ(i) - bend * t * t * len); a.setY(i, y + len / 2); cc[i * 3] = A.r + (B.r - A.r) * t; cc[i * 3 + 1] = A.g + (B.g - A.g) * t; cc[i * 3 + 2] = A.b + (B.b - A.b) * t; }
    g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); g.computeVertexNormals(); return g;
  }
  function alignM(pos, dir, roll, s) {
    var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    if (roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll));
    return new THREE.Matrix4().compose(pos, q, new THREE.Vector3(s || 1, s || 1, s || 1));
  }
  function tubeAlong(pts, r0, r1, segs) {
    var curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, segs || 16, 1, 8, false), a = g.attributes.position, n = segs || 16;
    // сужение к концу: двигаем вершины к оси кривой
    for (var i = 0; i <= n; i++) {
      var t = i / n, p = curve.getPointAt(t), r = r0 + (r1 - r0) * t;
      for (var j = 0; j <= 8; j++) { var k = i * 9 + j; a.setXYZ(k, p.x + (a.getX(k) - p.x) * r, p.y + (a.getY(k) - p.y) * r, p.z + (a.getZ(k) - p.z) * r); }
    }
    g.computeVertexNormals(); return g;
  }

  // нагрудник, сегменты живота, пояс с птеригами, наплечники в три слоя, наручи, поножи с наколенниками
  function addArmor(tb, K, B) {
    var AC = K.armor.c, AT = K.armor.t, tk = B.tk, tzk = B.tz, ak = B.ak, lk = B.lk;
    var torsoR = function (y) {
      for (var q = 1; q < TORSO_PROF.length; q++) { var a0 = TORSO_PROF[q - 1], a1 = TORSO_PROF[q]; if (y <= a1[1]) return a0[0] + (a1[0] - a0[0]) * Math.max(0, Math.min(1, (y - a0[1]) / (a1[1] - a0[1] || 1))); }
      return 0;
    };
    var plate = function (y0, y1, gr, add, chest) {
      var prof = []; for (var q = 0; q <= (chest ? 16 : 8); q++) { var y = y0 + (y1 - y0) * q / (chest ? 16 : 8); prof.push([torsoR(y) * tk * gr + add, y]); }
      var g = lathe(prof, chest ? 40 : 28, tzk), a = g.attributes.position;
      for (var i = 0; i < a.count; i++) {
        var x2 = a.getX(i), y2 = a.getY(i), z = a.getZ(i);
        if (z > 0 && y2 > 0.36 && y2 < 0.74) z *= 1 + 0.1 * Math.sin((y2 - 0.36) / 0.38 * Math.PI);
        // рельеф груди: две пластины грудных мышц и желобок посередине
        if (chest && z > 0 && y2 > 0.44 && y2 < 0.76) {
          var tq = Math.sin((y2 - 0.44) / 0.32 * Math.PI), ax = Math.abs(x2) / tk;
          z += (0.03 * Math.exp(-Math.pow((ax - 0.115) / 0.075, 2)) - 0.018 * Math.exp(-Math.pow(ax / 0.022, 2))) * tq;
        }
        if (z < 0) z *= 0.93;
        a.setZ(i, z);
      }
      g.computeVertexNormals(); return g;
    };
    var ring = function (y, r, tube, zk) { return [new THREE.TorusGeometry(r, tube, 6, 36), M4(0, y, 0, Math.PI / 2, 0, 0, 1, zk, 1)]; };
    var MZR = function (x, y, z, rz, rx, sx, sy, sz) { return new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationZ(rz)).multiply(new THREE.Matrix4().makeRotationX(rx || 0)).multiply(new THREE.Matrix4().makeScale(sx || 1, sy || 1, sz || 1)); };
    // нагрудник и три сегмента живота
    tb.add("torso", "armor", plate(0.4, 0.78, 1.06, 0.014, true), null, AC);
    [[0.31, 0.415], [0.22, 0.325], [0.13, 0.235]].forEach(function (b, i) { tb.add("torso", "armor", plate(b[0], b[1], 1.08 + i * 0.012, 0.012), null, i === 1 ? AC : AT); });
    var r1 = ring(0.402, torsoR(0.4) * tk * 1.06 + 0.02, 0.014, tzk * 1.03); tb.add("torso", "armor", r1[0], r1[1], AT);
    // воротник
    tb.add("torso", "armor", new THREE.CylinderGeometry(0.148 * tk, 0.215 * tk, 0.075, 28, 1, true), M4(0, 0.805, -0.004, 0, 0, 0, 1, 1, tzk * 1.12), AT);
    var r2 = ring(0.842, 0.148 * tk, 0.014, tzk * 1.12); tb.add("torso", "armor", r2[0], r2[1], AC);
    // пояс и птериги — полоски брони вокруг бёдер
    var rb = ring(0.1, torsoR(0.1) * tk * 1.12 + 0.012, 0.03, tzk * 1.06); tb.add("torso", "armor", rb[0], rb[1], AT);
    for (var pt = 0; pt < 12; pt++) {
      var an = (pt + 0.5) / 12 * Math.PI * 2, px = Math.sin(an) * 0.262 * tk * 1.06, pz = Math.cos(an) * 0.262 * tzk * 1.14;
      var pm = new THREE.Matrix4().makeTranslation(px, 0.05, pz).multiply(new THREE.Matrix4().makeRotationY(an)).multiply(new THREE.Matrix4().makeRotationX(-0.17)).multiply(new THREE.Matrix4().makeTranslation(0, -0.13, 0));
      tb.add("hips", "armor", new THREE.BoxGeometry(0.088 * tk, 0.25, 0.016), pm, pt % 2 ? AC : AT);
    }
    ["L", "R"].forEach(function (side) {
      var s = side === "L" ? -1 : 1, AG = "arm" + side, FG = "fore" + side, SG = "shin" + side, tilt = -s * 0.3;
      // наплечник: купол и две пластины внахлёст снаружи плеча
      tb.add(AG, "armor", new THREE.SphereGeometry(0.178 * ak, 20, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), MZR(s * 0.03, 0.04, 0, tilt, 0, 1, 0.7, 1.06), AC);
      tb.add(AG, "armor", new THREE.TorusGeometry(0.176 * ak, 0.012, 6, 26), MZR(s * 0.03, 0.04, 0, tilt, Math.PI / 2, 1, 1.06, 1), AT);
      [[-0.035, 0.19, AT], [-0.09, 0.2, AC]].forEach(function (L, i) {
        var lm = new THREE.CylinderGeometry(L[1] * ak * 0.93, L[1] * ak, 0.066, 18, 1, true, s * Math.PI * 0.5 - 1.55, 3.1);
        tb.add(AG, "armor", lm, MZR(s * (0.042 + i * 0.016), 0.04 + L[0], 0, tilt, 0, 1, 1, 1.06), L[2]);
      });
      // наруч
      tb.add(FG, "armor", new THREE.CylinderGeometry(0.082 * ak, 0.069 * ak, 0.2 * ak, 16, 1, true), M4(0, -0.2 * ak, 0), AC);
      tb.add(FG, "armor", new THREE.TorusGeometry(0.082 * ak, 0.011, 6, 18), M4(0, -0.1 * ak, 0, Math.PI / 2), AT);
      tb.add(FG, "armor", new THREE.TorusGeometry(0.07 * ak, 0.01, 6, 18), M4(0, -0.3 * ak, 0, Math.PI / 2), AT);
      // понож и наколенник
      tb.add(SG, "armor", new THREE.CylinderGeometry(0.1 * lk, 0.079 * lk, 0.32, 16, 1, true), M4(0, -0.2, 0.004), AC);
      tb.add(SG, "armor", new THREE.TorusGeometry(0.1 * lk, 0.012, 6, 18), M4(0, -0.04, 0.004, Math.PI / 2), AT);
      tb.add(SG, "armor", new THREE.SphereGeometry(0.07 * lk, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M4(0, 0.015, 0.062 * lk, Math.PI / 2, 0, 0, 1, 0.55, 1.1), AT);
    });
  }
  function buildTemplate(kind, variant) {
    var bt0 = performance.now(), btR = buildTemplateCore(kind, variant), btMs = performance.now() - bt0;
    if (REAL && GFX.hi && btR.P && btR.P.sc && btMs > 2500) hairLite("build " + Math.round(btMs) + " ms");
    return btR;
  }
  function buildTemplateCore(kind, variant) {
    var K = KIND[kind] || KIND.thug, B = K.civB || BODY[K.body] || BODY.hero, tb = new TB(), v = variant || 0;
    var F = K.face ? Object.assign({}, K.face) : null, S = K.suit ? Object.assign({}, K.suit) : null;
    if (kind === "thug") { F.skin = THUG_SKIN[v % 3]; F.iris = THUG_IRIS[v % 3]; S.base = THUG_HOOD[v % 3]; S.side = new THREE.Color(S.base).multiplyScalar(0.85).getHex(); }
    if (kind === "zombie") { F.skin = ZOMBIE_SKIN[v % 2]; }
    if (kind === "gunman" && v) { F.skin = 0x8a5a3a; F.iris = 0x2a1a10; }
    var big = ["cobalt", "storm", "shade", "graviton", "flame", "abyss", "virus", "phantom", "titan", "chronos", "sol", "sirius", "beta", "keeper", "mine", "mineX"].indexOf(kind) >= 0 || !!(K.civ && K.civ.near);
    if (F) F.big = big; K.big = big;
    // враги мелкие на экране: голова и волосы проще
    SHELL_K = big ? 1 : 0.62;
    var sleeve = K.skinArms ? (F ? F.skin : 0xd0a080) : K.sleeve, skinC = F ? F.skin : 0xd8b090;
    var info = { headY: K.headY || 1.14, eyesY: 0, cape: K.cape || null, glowPts: {}, kind: kind, style: K.style };
    var P = headParams(K.head);
    if (REAL && GFX.hi && big && (!K.noNose || (K.real && K.real.sculpt)) && K.face) P.sc = 1;   // героям — вылепленное лицо: нос, губы, ноздри прямо в поверхности головы
    if (P.sc) { P.h *= 1.04; P.nose *= 1.1; P.noseW *= 1.08; P.neck = (P.neck || 1) * 1.14; P.jaw = Math.max(P.jaw, 1.05); info.headK = 0.84; info.headY -= 0.4 * (1 - info.headK); }
    var stoneMaw = REAL && GFX.hi && big && K.mawStyle === "stone";
    if (P.sc && K.real) { if (K.real.face && F) Object.assign(F, K.real.face); if (K.real.head) Object.assign(P, K.real.head); if (F && K.real.face && K.real.face.skin != null) { skinC = F.skin; if (K.skinArms) sleeve = F.skin; } }

    // ---------- торс ----------
    if (K.body === "ghost") {
      // простыня: купол головы, плечи, расширение книзу с волнистым краем
      var prof = [[0.0, 1.43], [0.14, 1.41], [0.24, 1.33], [0.28, 1.18], [0.26, 1.02], [0.3, 0.9], [0.42, 0.74], [0.46, 0.4], [0.5, 0.0], [0.56, -0.5], [0.62, -1.0], [0.6, -1.08], [0.0, -1.0]];
      var sheet = lathe(prof, 28, 0.9);
      info.ghostGeo = true;
      tb.add("torso", "ghost", sheet);
      // руки-рукава
      [-1, 1].forEach(function (s) { var arm = new THREE.ConeGeometry(0.12, 0.7, 10, 3, true); arm.translate(0, -0.35, 0); tb.add(s < 0 ? "armL" : "armR", "ghostArm", arm); });
      info.ghostEyes = [[-0.09, 1.2, 0.235], [0.09, 1.2, 0.235]];
    } else if (K.body === "skel") {
      var bone = 0xe6e1d3, boneD = 0xb8b2a0;
      for (var sv = 0; sv < 9; sv++) tb.add("torso", "cloth", cyl(0.035, 0.04, 0.07, 8), M4(0, -0.05 + sv * 0.09, -0.08), sv % 2 ? bone : boneD);
      for (var rb = 0; rb < 6; rb++) { var rr = 0.2 - Math.abs(rb - 2) * 0.02, ry = 0.66 - rb * 0.075; var rib = new THREE.TorusGeometry(rr, 0.017, 6, 22, Math.PI * 1.6); tb.add("torso", "cloth", rib, M4(0, ry, -0.03, Math.PI / 2, 0, -Math.PI * 0.8 + Math.PI / 2 * 0, 1, 0.66, 1), bone); }
      tb.add("torso", "cloth", new THREE.BoxGeometry(0.05, 0.3, 0.03), M4(0, 0.52, 0.12), bone);
      tb.add("torso", "cloth", new THREE.TorusGeometry(0.15, 0.04, 8, 18), M4(0, 0.0, -0.02, Math.PI / 2 - 0.3, 0, 0, 1, 0.75, 1), bone);
      [-1, 1].forEach(function (s) { tb.add("torso", "cloth", cyl(0.02, 0.02, 0.32, 6), M4(s * 0.18, 0.76, 0.02, 0, 0, Math.PI / 2 - s * 0.25), bone); });
    } else if (K.civ) {
      civTorso(tb, K, B, P, info);
    } else {
      var tp = lathe((P.sc ? TORSO_PROF_R : TORSO_PROF).map(function (q) { return [q[0] * B.tk, q[1]]; }), P.sc ? 44 : 24, B.tz);
      var ta = tp.attributes.position, mus = S && S.muscle ? S.muscle : 0.5;
      if (P.sc) { var tuv = tp.attributes.uv; for (var iu = 0; iu < tuv.count; iu++) tuv.setY(iu, Math.max(0, (ta.getY(iu) + 0.13) / 0.96)); }   // рисунок костюма на прежних местах
      for (var i = 0; i < ta.count; i++) {
        var y = ta.getY(i), z = ta.getZ(i);
        if (P.sc) {
          // торс героя крупным планом: грудные мышцы двумя буграми, широчайшие (силуэт «V»), лопатки, лёгкий рельеф пресса
          var x = ta.getX(i), ax = Math.abs(x) / B.tk, E2 = Math.exp, k2 = B.tk;
          if (z > 0) {
            z += 0.04 * k2 * mus * E2(-Math.pow((ax - 0.11) / 0.095, 2) - Math.pow((y - 0.57) / 0.085, 2));
            z -= 0.01 * k2 * mus * E2(-Math.pow((ax - 0.1) / 0.1, 2) - Math.pow((y - 0.47) / 0.02, 2));
            if (ax < 0.09) z += 0.005 * mus * Math.max(0, Math.cos((y - 0.1) / 0.09 * Math.PI)) * sstep(0.02, 0.1, y) * sstep(0.44, 0.36, y) * sstep(0.09, 0.02, ax);
            if (B.belly && y > -0.1 && y < 0.5) z *= 1 + 0.42 * Math.sin((y + 0.1) / 0.6 * Math.PI);
          } else {
            z *= 0.93; z -= 0.016 * k2 * mus * E2(-Math.pow((ax - 0.12) / 0.07, 2) - Math.pow((y - 0.6) / 0.1, 2));
          }
          x *= 1 + 0.07 * mus * E2(-Math.pow((y - 0.5) / 0.14, 2)) * (z < 0 ? 1 : 0.55);
          ta.setX(i, x); ta.setZ(i, z); continue;
        }
        if (z > 0 && y > 0.36 && y < 0.74) z *= 1 + 0.1 * Math.sin((y - 0.36) / 0.38 * Math.PI);
        if (B.belly && z > 0 && y > -0.1 && y < 0.5) z *= 1 + 0.42 * Math.sin((y + 0.1) / 0.6 * Math.PI);
        if (z < 0) z *= 0.93;
        ta.setZ(i, z);
      }
      tp.computeVertexNormals();
      tb.add("torso", "suit", tp);
      info.suit = true;
    }
    // ---------- руки ----------
    var ak = B.ak, glove = K.glove != null ? K.glove : skinC;
    ["L", "R"].forEach(function (side) {
      var s = side === "L" ? -1 : 1, AG = "arm" + side, FG = "fore" + side;
      if (K.body === "ghost") return;
      if (K.civ) { civArm(tb, K, B, P, side); return; }
      if (K.body === "skel") {
        var bone = 0xe6e1d3;
        tb.add(AG, "cloth", sph(0.05, 10, 8), null, bone); tb.add(AG, "cloth", cyl(0.028, 0.024, 0.38, 7), M4(0, -0.2, 0), bone);
        tb.add(FG, "cloth", sph(0.04, 8, 6), null, bone); tb.add(FG, "cloth", cyl(0.018, 0.016, 0.32, 6), M4(0.018, -0.17, 0), bone); tb.add(FG, "cloth", cyl(0.016, 0.014, 0.32, 6), M4(-0.018, -0.17, 0), bone);
        tb.add(FG, "cloth", fistGeo(true), M4(0, -0.36, 0, 0, 0, 0, 0.8, 0.9, 0.8), bone);
        return;
      }
      var sl = K.sleeveRolled ? sleeve : sleeve, foreC = (K.sleeveTorn || K.sleeveRolled) ? skinC : sleeve;
      if (P.sc) {
        var chA = limbChain("arm", ak, B.ak > 1.1 ? 1.04 : 1, sl, foreC); tb.blend("cloth", AG, FG, chA.geo, chA.w);
        tb.add(AG, "cloth", sph(0.1 * ak, 18, 12), M4(-s * 0.014, -0.035, 0, 0, 0, s * 0.12, 1.1, 0.95, 1.02), sl);   // дельта: плечо переходит в руку
      } else {
      var up = lathe(scaleProf(LIMB.upper, ak), 12);
      tb.add(AG, "cloth", up, null, sl);
      tb.add(AG, "cloth", sph(0.1 * ak, 14, 10), M4(-s * 0.012, -0.02, 0, 0, 0, 0, 1, 0.92, 0.9), sl);
      var fore = lathe(scaleProf(LIMB.fore, ak), 12);
      tb.add(FG, "cloth", sph(0.066 * ak, 10, 8), null, (K.sleeveTorn || K.sleeveRolled) ? sleeve : foreC);
      tb.add(FG, "cloth", fore, null, foreC);
      }
      if (K.sleeveRolled) tb.add(AG, "cloth", new THREE.TorusGeometry(0.072 * ak, 0.026 * ak, 8, 14), M4(0, -0.37, 0, Math.PI / 2), sleeve);
      if (K.sleeveTorn) for (var tr = 0; tr < 7; tr++) { var a2 = tr / 7 * Math.PI * 2; tb.add(AG, "cloth", new THREE.ConeGeometry(0.03, 0.09, 4), M4(Math.sin(a2) * 0.068, -0.41, Math.cos(a2) * 0.068, Math.PI, 0, 0), sleeve); }
      var hand = P.sc ? handGeoReal(s, !K.openHands) : fistGeo(K.openHands);
      tb.add(FG, "cloth", hand, M4(0, -0.375 * ak, 0.005, 0, 0, 0, ak, ak, ak), glove);
      if (K.gauntlet != null) { tb.add(FG, "hard", cyl(0.078 * ak, 0.07 * ak, 0.17, 12), M4(0, -0.22 * ak, 0), K.gauntlet); tb.add(FG, "hard", new THREE.TorusGeometry(0.078 * ak, 0.012, 6, 16), M4(0, -0.14 * ak, 0, Math.PI / 2), 0x222222); }
      if (K.wrist != null) tb.add(FG, "glow", new THREE.TorusGeometry(0.062 * ak, 0.014, 6, 16), M4(0, -0.3 * ak, 0, Math.PI / 2), glowCol(K.wrist, 1.6));
      if (K.claws != null) [-0.03, -0.01, 0.01, 0.03].forEach(function (x) { tb.add(FG, "hard", new THREE.ConeGeometry(0.012, 0.09, 5), M4(x, -0.47 * ak, 0.03, -0.2, 0, 0), K.claws); });
      if (K.pauldron) {
        tb.add(AG, "hard", new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), M4(s * 0.012, 0.012, 0, 0, 0, -s * 0.18, 1, 0.82, 1), K.pauldron.c);
        tb.add(AG, "hard", new THREE.TorusGeometry(0.128, 0.012, 6, 20), M4(s * 0.012, -0.018, 0, Math.PI / 2, s * 0.18, 0, 1, 1, 0.82), K.pauldron.trim);
      }
      if (K.spikes != null) { var sp = strand(0.32, 0.055, 0.6, 4, K.spikes, 0x5a2a9a); tb.add(AG, "hard", sp, alignM(new THREE.Vector3(s * 0.06, 0.06, -0.02), new THREE.Vector3(s * 0.8, 1, -0.2))); var sp2 = strand(0.2, 0.04, 0.5, 3, K.spikes, 0x5a2a9a); tb.add(AG, "hard", sp2, alignM(new THREE.Vector3(s * 0.08, 0.0, 0.05), new THREE.Vector3(s * 1, 0.6, 0.3))); }
      if (K.orbs != null && side === "R" || K.orbs != null && side === "L") { tb.add(FG, "glow", sph(0.085, 14, 10), M4(0, -0.5, 0.04), glowCol(K.orbs, 1.4)); info.glowPts[FG] = (info.glowPts[FG] || []).concat([[0, -0.5, 0.04, K.orbs, 0.8]]); }
      if (K.daggers != null) {
        var blade = new THREE.ConeGeometry(0.03, 0.34, 4); blade.applyMatrix4(M4(0, 0, 0, 0, Math.PI / 4, 0, 1, 1, 0.3));
        tb.add(FG, "hard", blade, M4(0, -0.42, 0.2, Math.PI / 2 + 0.25, 0, 0), 0xd8dce6);
        tb.add(FG, "glow", new THREE.BoxGeometry(0.008, 0.3, 0.008), M4(0, -0.42, 0.2, Math.PI / 2 + 0.25, 0, 0), glowCol(K.daggers, 1.6));
        tb.add(FG, "hard", new THREE.BoxGeometry(0.1, 0.02, 0.03), M4(0, -0.41, 0.05), 0x30283a);
      }
      if (K.gun && side === "R") {
        tb.add(FG, "hard", new THREE.BoxGeometry(0.05, 0.08, 0.26), M4(0, -0.39, 0.12), 0x26282c);
        tb.add(FG, "hard", cyl(0.016, 0.016, 0.12, 8), M4(0, -0.37, 0.3, Math.PI / 2), 0x1a1c20);
        tb.add(FG, "hard", new THREE.BoxGeometry(0.045, 0.14, 0.06), M4(0, -0.46, 0.03, 0.3, 0, 0), 0x3a2a20);
      }
      if (K.cleaver && side === "R") {
        tb.add(FG, "hard", new THREE.BoxGeometry(0.02, 0.26, 0.34), M4(0, -0.42, 0.26, 0, 0, 0), 0xc8ced6);
        tb.add(FG, "cloth", new THREE.BoxGeometry(0.022, 0.1, 0.12), M4(0, -0.33, 0.36), 0x8a1a14);
        tb.add(FG, "cloth", cyl(0.022, 0.022, 0.16, 8), M4(0, -0.39, 0.05, Math.PI / 2), 0x4a3020);
      }
      if (K.knucks != null) tb.add(FG, "hard", new THREE.TorusGeometry(0.05, 0.012, 6, 14, Math.PI), M4(0, -0.43, 0.06, 0, 0, Math.PI), K.knucks);
      if (K.staff != null && side === "L") tb.add(FG, "cloth", cyl(0.025, 0.03, 1.5, 7), M4(0, -0.42, 0.05, 0.2, 0, 0), K.staff);
    });
    // ---------- ноги ----------
    var lk = B.lk;
    ["L", "R"].forEach(function (side) {
      var LG = "leg" + side, SG = "shin" + side;
      if (K.body === "ghost") return;
      if (K.civ) { civLeg(tb, K, B, P, side); return; }
      if (K.body === "skel") {
        var bone = 0xe6e1d3;
        tb.add(LG, "cloth", sph(0.06, 10, 8), null, bone); tb.add(LG, "cloth", cyl(0.035, 0.03, 0.56, 7), M4(0, -0.3, 0), bone);
        tb.add(SG, "cloth", sph(0.05, 10, 8), null, bone); tb.add(SG, "cloth", cyl(0.028, 0.022, 0.5, 7), M4(0, -0.26, 0), bone);
        tb.add(SG, "cloth", new THREE.BoxGeometry(0.08, 0.04, 0.22), M4(0, -0.53, 0.06), bone);
        return;
      }
      var shinC = K.pantsTorn ? skinC : K.pants;
      if (P.sc) {
        var chL = limbChain("leg", lk, 1, K.pants, shinC); tb.blend("cloth", LG, SG, chL.geo, chL.w);
        tb.add(LG, "cloth", sph(0.112 * lk, 16, 12), M4(0, 0.01, 0, 0, 0, 0, 1, 0.8, 1), K.pants);
      } else {
      tb.add(LG, "cloth", lathe(scaleProf(LIMB.thigh, lk), 12), null, K.pants);
      tb.add(LG, "cloth", sph(0.12 * lk, 12, 9), null, K.pants);
      tb.add(SG, "cloth", sph(0.086 * lk, 10, 8), null, K.pants);
      tb.add(SG, "cloth", lathe(scaleProf(LIMB.shin, lk), 12), M4(0, 0, -0.008), shinC);
      }
      if (K.pantsTorn) for (var tr = 0; tr < 7; tr++) { var a3 = tr / 7 * Math.PI * 2; tb.add(SG, "cloth", new THREE.ConeGeometry(0.035, 0.1, 4), M4(Math.sin(a3) * 0.085 * lk, -0.08, Math.cos(a3) * 0.085 * lk, Math.PI, 0, 0), K.pants); }
      // сапог: голенище и стопа
      tb.add(SG, "cloth", cyl(0.074 * lk, 0.068 * lk, 0.24, 12), M4(0, -0.39, -0.004), K.boot);
      tb.add(SG, "cloth", bootGeo(K.body === "heavy" || K.body === "big" ? "big" : "std"), M4(0, -0.5, 0, 0, 0, 0, lk, 1, lk), K.boot);
      if (K.bootTrim != null) tb.add(SG, "cloth", new THREE.TorusGeometry(0.074 * lk, 0.012, 6, 16), M4(0, -0.27, -0.004, Math.PI / 2), K.bootTrim);
    });
    // ---------- голова ----------
    var face = null, suit = null;
    if (K.pumpkin) {
      info.pumpkinHead = true; info.headY = 1.17;
      var pg = new THREE.SphereGeometry(1, 44, 26, -Math.PI / 2, Math.PI * 2), pa = pg.attributes.position;
      for (var pi = 0; pi < pa.count; pi++) { var px = pa.getX(pi), py = pa.getY(pi), pz = pa.getZ(pi), lon = Math.atan2(px, pz), rib = 1 - 0.07 * Math.pow(0.5 + 0.5 * Math.cos(lon * 10), 1.5); pa.setXYZ(pi, px * 0.44 * rib, py * 0.36 * (1 - 0.18 * Math.pow(Math.abs(py), 6)), pz * 0.44 * rib); }
      pg.computeVertexNormals();
      tb.add("head", "pumpkin", pg);
      tb.add("head", "cloth", strand(0.2, 0.05, 0.6, 4, 0x3f5a1a, 0x5a7a2a), alignM(new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(0.2, 1, -0.2)));
      tb.add("head", "hard", new THREE.CylinderGeometry(0.2, 0.22, 0.08, 18, 1, true), M4(0, 0.36, 0), 0xffd23f);
      for (var cs = 0; cs < 7; cs++) { var ca = cs / 7 * Math.PI * 2; tb.add("head", "glow", new THREE.ConeGeometry(0.035, 0.18, 5), M4(Math.sin(ca) * 0.2, 0.47, Math.cos(ca) * 0.2), glowCol(0x9a5aff, 1.5)); }
      info.noEyes = true;
    } else if (K.body === "ghost") {
      info.noEyes = true;
    } else if (K.body === "skel") {
      var SP = headParams({ jaw: 0.7, chin: 0.6, cheek: 2.2, socket: 2.8, brow: 1.6, skull: 1.3, w: 1.05 });
      face = paintFace({ skin: 0xe6e1d3, brow: null, noBrow: true, noLips: true, blush: 0, socket: 0x0a0806, socketA: 1, blotch: 0.05,
        paint: function (g, X, Y, R, sc) {
          [-1, 1].forEach(function (s) { g.fillStyle = "#0a0806"; g.beginPath(); g.ellipse(X(s * 0.4), Y(0.08), R(0.17), R(0.15), 0, 0, Math.PI * 2); g.fill(); });
          g.beginPath(); g.moveTo(X(0), Y(-0.08)); g.lineTo(X(-0.08), Y(-0.28)); g.lineTo(X(0.08), Y(-0.28)); g.closePath(); g.fill();
          g.fillStyle = "#2a2018"; g.fillRect(X(-0.3), Y(-0.43), X(0.3) - X(-0.3), R(0.05));
          g.fillStyle = "#f0ead8"; for (var t = -6; t < 6; t++) g.fillRect(X(t * 0.048 + 0.005), Y(-0.42), R(0.04), R(0.07));
          g.strokeStyle = "rgba(60,50,40,0.6)"; g.lineWidth = 1.5 * sc; g.beginPath(); g.moveTo(X(-0.8), Y(0.9)); for (var k = 0; k < 16; k++) g.lineTo(X(-0.8 + k * 0.1), Y(0.9 + (k % 2 ? 0.03 : -0.03))); g.stroke();
          g.beginPath(); g.moveTo(X(0.5), Y(0.5)); g.lineTo(X(0.42), Y(0.36)); g.lineTo(X(0.5), Y(0.3)); g.stroke();
        } });
      var SH = buildHead(SP, { noNose: true, noEars: true, noLids: true, noNeck: true });
      tb.add("head", "skin", SH.geo);
      info.eyes = buildEyes({ eyes: SH.eyes.map(function (e) { return e.clone().add(new THREE.Vector3(0, 0, -0.01)); }), rEye: 0.012 });
      info.eyeGlow = K.eyeGlow; info.eyeSmall = true;
      // челюсть отдельно: стучит зубами
      var jaw = new THREE.TorusGeometry(0.1, 0.03, 6, 14, Math.PI); jaw.applyMatrix4(M4(0, 0, 0, Math.PI / 2, 0, Math.PI, 1, 1.15, 0.7));
      tb.add("jaw", "cloth", jaw, M4(0, -0.04, 0.06), 0xe0dbcc);
      for (var t2 = -4; t2 <= 4; t2++) tb.add("jaw", "cloth", new THREE.BoxGeometry(0.018, 0.03, 0.012), M4(t2 * 0.021, -0.02, 0.15 - Math.abs(t2) * 0.006), 0xf4efe0);
      info.jaw = [0, -0.09, 0.0];
      for (var nv2 = 0; nv2 < 3; nv2++) tb.add("head", "cloth", cyl(0.035, 0.04, 0.06, 8), M4(0, -0.2 - nv2 * 0.075, -0.04), 0xd8d2c0);
    } else {
      if (P.sc) { F.P = P; P.age = F.age || 0; if (F.lipW == null) F.lipW = 0.225; }
      if (stoneMaw) F.mawCracks = true;
      face = paintFace(F);
      var hopt = { noNose: K.noNose, noEars: K.noEars, lidDrop: K.style === "zombie" ? 0.25 : 0, noseSw: F.maskNose ? SW.mask : null, low: !big,
        lashC: new THREE.Color(F.brow != null ? F.brow : 0x1a1410).multiplyScalar(0.55).getHex(), browF: F.brow != null && !F.noBrow ? F : null };
      if (K.style === "abyss") { hopt.noLids = true; hopt.neckSw = SW.skin; if (P.sc) hopt.mouthHole = [0.5, 0.15, -0.47]; }
      if (stoneMaw) hopt.mouthHole = [0.56, 0.17, -0.5, 0.14];
      var HB = buildHead(P, hopt);
      tb.add("head", "skin", HB.geo);
      if (HB.hairs) HB.hairs.forEach(function (hg) { tb.add("head", "lash", hg); });
      if (P.sc && !K.eyeScale) {
        // глаза на шарнирах: смотрят по сторонам всем яблоком, роговица поворачивается вместе с радужкой
        info.eyes = { y: HB.eyes[0].y, geo: null }; info.eyePiv = HB.eyes.map(function (e) { return [e.x, e.z]; }); info.rEye = HB.rEye;
        var eb = new THREE.SphereGeometry(HB.rEye, 48, 32, -Math.PI / 2, Math.PI * 2), co = corneaGeo(HB.rEye);
        tb.add("eyeL", "eye", eb); tb.add("eyeR", "eye", eb.clone()); tb.add("eyeL", "cornea", co); tb.add("eyeR", "cornea", co.clone());
        if (HB.tears) HB.tears.forEach(function (tg) { tb.add("head", "cornea", tg); });
      } else info.eyes = buildEyes(HB, K.eyeSlant, K.eyeScale);
      info.eyeGlow = K.eyeGlow || null; info.irisGlow = F.irisGlow ? F.iris : null; info.iris = F.iris;

      // волосы
      var hc = K.hairC != null ? K.hairC : (F.hair != null ? F.hair : 0x222222);
      if (K.avaHair) {
        // причёска из аватара: тот же генератор прядей, что в конструкторе
        var hk0 = HAIR_K, hw0 = HAIR_W; if (K.civ && K.civ.hairK) { HAIR_K = K.civ.hairK; HAIR_W = K.civ.hairW || 1; } var AH = growHair(P, F, K.avaHair, K.avaCover || null); HAIR_K = hk0; HAIR_W = hw0;
        if (AH.scalp) tb.add("head", "hair", AH.scalp);
        if (AH.solid) tb.add("head", "hair", AH.solid);
        if (AH.strands) tb.add("head", "strand", AH.strands);
      }
      if (K.hair === "mohawk") {
        // ирокез: бритые виски (короткий ёжик) и гребень шипов по центру
        var hfm = F, buzz = shell(P, function (lon, lat) { var h = hairline(lon, hfm); return sstep(h - 0.1, h + 0.05, lat); }, 0.005);
        hairColorize(buzz, hc, null, P, 1); tb.add("head", "hair", buzz);
        for (var mk = 0; mk < 11; mk++) {
          var u = mk / 10, th = 0.5 + u * (Math.PI - 0.5 - 0.4), mlo = th <= Math.PI / 2 ? 0 : Math.PI, mla = th <= Math.PI / 2 ? th : Math.PI - th;
          var mp = headPt(mlo, mla, P), mn = headNormal(mlo, mla, P); mn.z -= 0.3; mn.y += 0.15;
          tb.add("head", "hair", tipStrand(0.13 + 0.11 * Math.sin(u * Math.PI), 0.05, 0.3, hc, K.hairTip), alignM(mp.addScaledVector(mn, -0.02), mn, Math.PI / 2));
        }
      }
      if (K.hair === "crew" || K.hair === "spiky" || K.hair === "slick" || K.hair === "flame" || K.hair === "patchy") {
        var hf = F;
        var cap = shell(P, function (lon, lat) { var h = hairline(lon, hf), c = sstep(h - 0.1, h + 0.05, lat); if (K.hair === "patchy") c *= sstep(0.52, 0.62, NZ((lon + 4) / 8, (lat + 2) / 4, 16, 2)); return c; }, function (lon, lat) {
          var top = Math.max(0, Math.sin(lat)), n = (NZ((lon + 4) / 8, (lat + 2) / 4, 24, 2) - 0.5);
          if (K.hair === "slick") return 0.012 + 0.024 * top + 0.026 * sstep(0.4, 2.6, Math.abs(lon)) * Math.max(0, lat + 0.3) + 0.035 * Math.exp(-Math.pow((lat - 0.78) / 0.22, 2)) * Math.exp(-Math.pow(lon / 0.55, 2)) + n * 0.006;
          if (K.hair === "patchy") return 0.006 + 0.01 * top + n * 0.01;
          return 0.012 + 0.024 * top + n * 0.012;
        });
        if (P.sc && (K.hair === "spiky" || K.hair === "slick")) {
          var hsty = K.realHair || K.hair;
          cap = shell(P, function (lon, lat) { return sstep(hairline(lon, hf) + 0.01, hairline(lon, hf) + 0.09, lat); }, function (lon, lat) { return 0.003 + 0.004 * Math.max(0, Math.sin(lat)); });
          hairColorize(cap, new THREE.Color(hc).multiplyScalar(hsty === "slick" ? 0.78 : 0.6).getHex(), null, P, 1);
          if (K.stripe) stripeCap(cap, K, 0.22);
          tb.add("head", "hair", cap);
          var strands = hairStrands(P, F, K, hsty); if (strands) tb.add("head", "strand", strands);
        } else {
        hairColorize(cap, hc, null, P, K.hair === "slick" ? 3 : 1);
        if (K.stripe) stripeCap(cap, K, 0.85);
        tb.add("head", "hair", cap);
        }
        if (K.hair === "spiky" && !P.sc) {
          for (var k = 0; k < 17; k++) {
            var lo = (k / 17 - 0.5) * 4.7 + Math.sin(k * 7.3) * 0.12, la = 0.5 + (k % 3) * 0.3 + Math.cos(k * 3.1) * 0.08; if (la < hairline(lo, F) + 0.08) la = hairline(lo, F) + 0.1;
            var pp = headPt(lo, la, P), nn = headNormal(lo, la, P); nn.y += 0.25; nn.z -= 0.75;
            tb.add("head", "hair", tipStrand(0.17 + (k % 4) * 0.03, 0.052, 0.45, hc, K.hairTip), alignM(pp.addScaledVector(nn, -0.02), nn, k * 0.7));
          }
        }
        if (K.hair === "flame") {
          for (var f2 = 0; f2 < 24; f2++) {
            var lo2 = (f2 / 24 - 0.5) * 4.6 + Math.sin(f2 * 5.1) * 0.1, la2 = 0.5 + (f2 % 3) * 0.25, pp2 = headPt(lo2, la2, P), nn2 = headNormal(lo2, la2, P); nn2.y += 1.1; nn2.z -= 0.55;
            tb.add("flame", "fire", strand(0.16 + (f2 % 4) * 0.05, 0.042, 0.7, 4, glowCol(0xb81a04, 0.6), glowCol(0xff9a20, 0.8)), alignM(pp2.addScaledVector(nn2, -0.015), nn2, f2));
          }
          info.flameHair = true;
        }
      }
      if (K.beard != null) {
        var bcov = function (lon, lat) {
          var a = Math.abs(lon), mouth = sstep(0.25, 0.19, a) * sstep(-0.6, -0.55, lat) * sstep(-0.37, -0.42, lat);
          if (K.goatee) return sstep(0.36, 0.28, a) * sstep(-0.52, -0.58, lat) * sstep(-1.15, -1.07, lat) * (1 - mouth);
          var low = sstep(-0.22, -0.32, lat) * sstep(-1.3, -1.2, lat) * sstep(1.46, 1.36, a), stache = sstep(0.36, 0.3, a) * sstep(-0.31, -0.35, lat);
          return Math.max(low, stache) * (1 - mouth);
        };
        if (P.sc) {
          // у героя крупным планом — тонкая подложка цвета кожи с бородой и волоски поверх
          var bsh = shell(P, bcov, 0.002, 64, 48); hairColorize(bsh, new THREE.Color(K.beard).multiplyScalar(0.7).getHex(), null, P, 2); tb.add("head", "hair", bsh);
          tb.add("head", "strand", beardStrands(P, bcov, K.beard));
        } else {
          var beard = shell(P, bcov, function (lon, lat) { return 0.009 + 0.02 * sstep(-0.5, -1.0, lat) + (NZ((lon + 4) / 8, (lat + 2) / 4, 32, 2) - 0.5) * 0.006; }, 64, 48);
          hairColorize(beard, K.beard, null, P, 2);
          tb.add("head", "hair", beard);
        }
      }
      if (K.helmet) {
        var hl = function (lon) { return 0.36 - 0.98 * sstep(0.9, 1.28, Math.abs(lon)); };
        var hel = shell(P, function (lon, lat) { return sstep(hl(lon) - 0.04, hl(lon) + 0.02, lat); }, 0.034, 64, 48);
        var hm = K.armor ? "armor" : "hard";
        tb.add("head", hm, hel, null, K.helmet.c);
        var crest = [];
        for (var q = 0; q <= 12; q++) { var la3 = 0.42 + q / 12 * (Math.PI - 0.42 - 0.75); var lo3 = la3 > Math.PI / 2 ? Math.PI : 0, laa = la3 > Math.PI / 2 ? Math.PI - la3 : la3; var cp = headPt(lo3, laa, P), cn = headNormal(lo3, laa, P); crest.push(cp.addScaledVector(cn, 0.05)); }
        tb.add("head", hm, tubeAlong(crest, K.armor ? 0.034 : 0.022, K.armor ? 0.016 : 0.012, 20), null, K.helmet.trim);
        [-1, 1].forEach(function (s) { var ep = headPt(s * 1.47, -0.05, P); tb.add("head", hm, cyl(0.045, 0.05, 0.03, 16), M4(ep.x + s * 0.04, ep.y, ep.z, 0, 0, Math.PI / 2), K.helmet.trim); });
      }
      if (K.hood && P.sc) {
        // проём капюшона — арка: сверху скруглён над лбом, книзу расширяется; край над лбом выдвинут вперёд и бросает тень
        var archE = function (lon, lat) { return lat >= 0 ? Math.sqrt(lon * lon + Math.pow(lat / 0.68, 2)) : Math.abs(lon) / (1 + 0.2 * sstep(0, -1.3, lat)); };
        var cowlCov = function (lon, lat) { return sstep(0.93, 1.04, archE(lon, lat)); };
        var cowlOff = function (lon, lat) { var al = Math.abs(lon); return 0.065 + 0.09 * sstep(-0.2, -1.4, lat) + 0.045 * sstep(0.9, 2.2, al) + 0.075 * Math.exp(-Math.pow((lat - 0.6) / 0.25, 2)) * Math.exp(-Math.pow(lon / 0.8, 2)); };
        tb.add("head", "hoodOut", shell(P, cowlCov, cowlOff, 80, 64), null, K.hood.c);
        tb.add("head", "hoodIn", shell(P, cowlCov, function (lon, lat) { return cowlOff(lon, lat) - 0.006; }, 80, 64), null, K.hood.inner != null ? K.hood.inner : K.hood.c);
        var drape2 = new THREE.LatheGeometry([new THREE.Vector2(0.2, -0.1), new THREE.Vector2(0.26, -0.26), new THREE.Vector2(0.36, -0.44)], 32, Math.PI * 0.3, Math.PI * 1.4);
        tb.add("head", "hoodOut", drape2, null, K.hood.c); tb.add("head", "hoodIn", drape2.clone(), null, K.hood.inner != null ? K.hood.inner : K.hood.c);
      } else if (K.hood) {
        var hood = shell(P, function (lon, lat) { return 1 - sstep(1.02, 0.92, Math.abs(lon)) * sstep(0.56, 0.46, lat) * sstep(-1.25, -1.15, lat); }, function (lon, lat) { return 0.05 + 0.035 * Math.max(0, -lat) + 0.02 * Math.max(0, lat); }, 56, 44);
        tb.add("head", "clothDS", hood, null, K.hood.c);
        var drape = new THREE.LatheGeometry([new THREE.Vector2(0.17, -0.12), new THREE.Vector2(0.22, -0.25), new THREE.Vector2(0.3, -0.42)], 18, Math.PI * 0.35, Math.PI * 1.3);
        tb.add("head", "clothDS", drape, null, K.hood.c);
      }
      if (K.mask != null) {
        var mask = shell(P, function (lon, lat) { return sstep(-1.0, -0.92, lat) * sstep(-0.05, -0.13, lat) * sstep(1.36, 1.26, Math.abs(lon)); }, 0.009, 64, 48);
        tb.add("head", "clothDS", mask, null, K.mask);
      }
      if (K.bandana != null) {
        var ban = shell(P, function (lon, lat) { return sstep(-1.05, -0.97, lat) * sstep(0.0, -0.06, lat) * sstep(1.8, 1.7, Math.abs(lon)); }, function (lon, lat) { return 0.012 + 0.01 * sstep(-0.5, -1.0, lat) + 0.03 * Math.exp(-Math.pow(lon / 0.12, 2)) * sstep(-0.02, -0.12, lat) * sstep(-0.28, -0.18, lat); }, 64, 48);
        tb.add("head", "clothDS", ban, null, K.bandana);
        var kp = headPt(Math.PI, -0.3, P); tb.add("head", "cloth", sph(0.035, 8, 6), M4(kp.x, kp.y, kp.z - 0.02), K.bandana);
      }
      if (K.cap != null) {
        var capS = shell(P, function (lon, lat) { return sstep(0.26, 0.32, lat); }, 0.03, 48, 36);
        tb.add("head", "clothDS", capS, null, K.cap);
        var bp = headPt(0, 0.33, P); var brim = new THREE.CylinderGeometry(0.15, 0.15, 0.012, 20, 1, false, -Math.PI / 2, Math.PI);
        tb.add("head", "cloth", brim, M4(0, bp.y + 0.01, bp.z - 0.03, 0.12, 0, 0, 1, 1, 1.1), K.cap);
      }
      if (K.hoodBack) {
        // капюшон опущен: мягкий мешок лежит на спине, у шеи — воротник, по краю светится кайма
        var hbM = new THREE.Matrix4().compose(new THREE.Vector3(0, 0.8, -0.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.7, 0, 0)), new THREE.Vector3(1.1, 0.62, 0.72));
        var hbG = new THREE.SphereGeometry(0.19, 28, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
        tb.add("torso", "clothDS", hbG, hbM, K.hoodBack.c);
        tb.add("torso", "clothDS", hbG.clone().scale(0.94, 0.94, 0.94), hbM, K.hoodBack.inner);
        tb.add("torso", "glow", new THREE.TorusGeometry(0.19, 0.006, 6, 40), hbM.clone().multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), glowCol(K.hoodBack.trim, 1.3));
        tb.add("torso", "cloth", new THREE.TorusGeometry(0.165, 0.04, 8, 22), M4(0, 0.87, -0.04, Math.PI / 2 + 0.3, 0, 0, 1.12, 1, 0.85), K.hoodBack.inner);
      }
      if (K.hoodDown != null) tb.add("torso", "cloth", new THREE.TorusGeometry(0.17, 0.06, 8, 18), M4(0, 0.86, -0.06, Math.PI / 2 + 0.35, 0, 0, 1.1, 1, 0.8), K.hoodDown);
      if (K.crown != null && kind === "boss") {
        var cr = new THREE.CylinderGeometry(0.15, 0.17, 0.08, 16, 1, true); tb.add("head", "hard", cr, M4(0, 0.17, -0.01), K.crown);
        for (var c2 = 0; c2 < 6; c2++) { var a4 = c2 / 6 * Math.PI * 2; tb.add("head", "hard", new THREE.ConeGeometry(0.03, 0.1, 4), M4(Math.sin(a4) * 0.15, 0.25, Math.cos(a4) * 0.15 - 0.01), K.crown); tb.add("head", "glow", sph(0.016, 6, 5), M4(Math.sin(a4) * 0.165, 0.17, Math.cos(a4) * 0.165 - 0.01), glowCol(c2 % 2 ? 0xff3a5a : 0x3aff9a, 1.3)); }
      }
      if (K.horns != null) {
        [-1, 1].forEach(function (s) {
          var hp = headPt(s * 0.62, 0.62, P), pts = [hp.clone().add(new THREE.Vector3(0, -0.02, 0)), hp.clone().add(new THREE.Vector3(s * 0.08, 0.12, -0.06)), hp.clone().add(new THREE.Vector3(s * 0.14, 0.26, -0.2)), hp.clone().add(new THREE.Vector3(s * 0.12, 0.42, -0.4)), hp.clone().add(new THREE.Vector3(s * 0.06, 0.5, -0.55))];
          var HS = P.sc ? 72 : 22, HR = P.sc ? 20 : 8, horn;
          if (P.sc) {
            // гладкий рог: корень уходит в череп, круглое сечение, к концу ровно сужается в острие
            pts[0] = hp.clone().addScaledVector(headNormal(s * 0.62, 0.62, P), -0.035);
            var hc = new THREE.CatmullRomCurve3(pts, false, "centripetal"); horn = new THREE.TubeGeometry(hc, HS, 1, HR, false);
            var hpos = horn.attributes.position;
            for (var hi2 = 0; hi2 <= HS; hi2++) {
              var ht = hi2 / HS, hc0 = hc.getPointAt(ht), hr = 0.05 * Math.pow(1 - ht, 0.85) * (1 - 0.15 * ht) + 0.0015;
              for (var hj = 0; hj <= HR; hj++) { var hk = hi2 * (HR + 1) + hj; hpos.setXYZ(hk, hc0.x + (hpos.getX(hk) - hc0.x) * hr, hc0.y + (hpos.getY(hk) - hc0.y) * hr, hc0.z + (hpos.getZ(hk) - hc0.z) * hr); }
            }
            horn.computeVertexNormals();
          } else horn = tubeAlong(pts, 0.05, 0.004, 22);
          var ha = horn.attributes.position, A = col(K.horns), Bc = glowCol(K.hornTip, 1.2), cc = new Float32Array(ha.count * 3);
          for (var i2 = 0; i2 < ha.count; i2++) { var tt = Math.floor(i2 / (HR + 1)) / HS, w = Math.pow(Math.max(0, tt - 0.6) / 0.4, 2); cc[i2 * 3] = A.r + (Bc.r - A.r) * w; cc[i2 * 3 + 1] = A.g + (Bc.g - A.g) * w; cc[i2 * 3 + 2] = A.b + (Bc.b - A.b) * w; }
          horn.setAttribute("color", new THREE.BufferAttribute(cc, 3));
          tb.add("head", "hard", horn);
        });
      }
      if (K.crown != null && kind === "abyss") {
        for (var sh2 = 0; sh2 < 5; sh2++) { var a5 = sh2 / 5 * Math.PI * 2; var shard = new THREE.ConeGeometry(0.03, 0.16, 4); shard.applyMatrix4(M4(Math.sin(a5) * 0.24, 0, Math.cos(a5) * 0.24, 0, a5, 0, 1, 1, 0.5)); tb.add("crown", "glow", shard, null, glowCol(K.crown, 1.6)); }
        info.crown = true;
      }
      if (K.maw) {
        // пасть: тёмная щель с зубами и свечением изнутри — открывается при атаке
        var mLat = P.sc ? -0.474 : -0.5, mp = headPt(0, mLat, P); info.maw = [0, mp.y, mp.z - 0.012];
        var slit = new THREE.Shape(); slit.moveTo(-0.11, 0.004); slit.quadraticCurveTo(0, -0.03, 0.11, 0.004); slit.quadraticCurveTo(0, 0.03, -0.11, 0.004);
        if (stoneMaw) {
          // каменная пасть Титана: пролом в гранитной челюсти, внутри раскалённая лава (ярче в глубине),
          // зубы — неровные гранёные каменные клыки только сверху и снизу, два больших клыка по бокам
          var mo3 = info.maw, sv3 = new THREE.Vector3(), SAX = 0.1, SAY = 0.036, SD = 0.07;
          var surf3 = function (x, y) { var la = mLat + y / (HH * P.h), lo = Math.asin(Math.max(-1, Math.min(1, x / (HW * P.w * Math.cos(la) * 0.95)))); headPt(lo, la, P, sv3); return sv3.z - mo3[2]; };
          var cup3 = new THREE.SphereGeometry(1, 40, 18, 0, Math.PI * 2, 0, Math.PI / 2), c3 = cup3.attributes.position, col3 = [], rim3 = col(0x1a0c06), hot3 = glowCol(0xff6a10, 1.25), mid3 = glowCol(0xb02a04, 0.9);
          for (var q3 = 0; q3 < c3.count; q3++) {
            var x3 = c3.getX(q3), y3 = c3.getY(q3), z3 = c3.getZ(q3); c3.setXYZ(q3, x3 * SAX, z3 * SAY, -y3 * SD - 0.004);
            var k3 = Math.pow(y3, 1.6), cA = k3 < 0.5 ? rim3 : mid3, cB = k3 < 0.5 ? mid3 : hot3, f3 = k3 < 0.5 ? k3 * 2 : (k3 - 0.5) * 2;
            col3.push(cA.r + (cB.r - cA.r) * f3, cA.g + (cB.g - cA.g) * f3, cA.b + (cB.b - cA.b) * f3);
          }
          cup3.setAttribute("color", new THREE.Float32BufferAttribute(col3, 3)); cup3.computeVertexNormals();
          tb.add("maw", "lava", cup3);
          tb.add("maw", "glow", sph(0.02, 12, 8), M4(0, 0, -SD + 0.012, 0, 0, 0, 2.2, 0.8, 0.5), glowCol(0xffa030, 1.6));   // самое горячее место в глубине
          var sr3 = 11, rn3 = function () { sr3 = (sr3 * 16807) % 2147483647; return (sr3 - 1) / 2147483646; };
          [1, -1].forEach(function (up) {
            var N3 = 9;
            for (var t3 = 0; t3 < N3; t3++) {
              var u3 = (t3 + 0.5) / N3 * 2 - 1, x4 = u3 * SAX * 0.86 + (rn3() - 0.5) * 0.006, edge = Math.sqrt(Math.max(0, 1 - Math.pow(x4 / SAX, 2)));
              var y4 = up * SAY * edge * 0.92, fang = Math.abs(Math.abs(u3) - 0.55) < 0.12, L4 = (fang ? 0.05 : 0.02 + rn3() * 0.014) * (0.6 + 0.4 * edge) * (up > 0 ? 1 : 0.85);
              var r4 = (fang ? 0.0085 : 0.0055 + rn3() * 0.002) * (0.7 + 0.3 * edge);
              var tooth = new THREE.ConeGeometry(r4, L4, 4 + Math.floor(rn3() * 2), 1); tooth.translate(0, L4 / 2, 0);
              var dir4 = new THREE.Vector3((rn3() - 0.5) * 0.25 - x4 * 1.5, -up, 0.15).normalize();
              var m4 = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir4)).setPosition(new THREE.Vector3(x4, y4, surf3(x4, y4) - 0.006));
              m4.multiply(new THREE.Matrix4().makeRotationY(rn3() * Math.PI));
              var tc = new THREE.Color(0x6a625a).multiplyScalar(0.75 + rn3() * 0.45).getHex();
              tb.add(up > 0 ? "mawU" : "mawD", "cloth", tooth, m4, tc);
            }
          });
        } else if (P.sc) {
          // реалистичная пасть: в коже дыра с завёрнутыми внутрь краями, за ней глотка — влажный тёмный мешок,
          // который уходит вглубь головы и светится в глубине. Зубы растут кольцами из стенок горла и смотрят наружу:
          // в глубине короткие, ближе к краю длинные, первое кольцо вылезает из пасти
          var AX = 0.09, AY = 0.044, DEP = 0.08, toothC = 0xcdbf9e;
          var cup = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), ca2 = cup.attributes.position, cc2 = [], cIn = col(0x3a0c2c), cDeep = col(0x150418);
          for (var q2 = 0; q2 < ca2.count; q2++) {
            var px2 = ca2.getX(q2), py2 = ca2.getY(q2), pz2 = ca2.getZ(q2);   // полусфера вершиной вверх → поворачиваем вглубь головы (−z)
            ca2.setXYZ(q2, px2 * AX, pz2 * AY, -py2 * DEP - 0.002);
            var dk = py2; cc2.push(cIn.r + (cDeep.r - cIn.r) * dk, cIn.g + (cDeep.g - cIn.g) * dk, cIn.b + (cDeep.b - cIn.b) * dk);
          }
          cup.setAttribute("color", new THREE.Float32BufferAttribute(cc2, 3)); cup.computeVertexNormals();
          tb.add("maw", "throat", cup);
          tb.add("maw", "glow", sph(0.014, 12, 8), M4(0, 0, -DEP + 0.008, 0, 0, 0, 1.5, 0.7, 0.4), glowCol(0x5a1890, 0.9));   // свечение в глубине горла
          var tr2 = 7, rnd2 = function () { tr2 = (tr2 * 16807) % 2147483647; return (tr2 - 1) / 2147483646; };
          [[0.14, 18, 0.04, "mawU"], [0.42, 14, 0.034, "maw"], [0.7, 10, 0.026, "maw"]].forEach(function (ring) {
            var dep = ring[0], N = ring[1], L0 = ring[2], rs = Math.sqrt(Math.max(0.05, 1 - dep * dep));
            for (var tk = 0; tk < N; tk++) {
              var an = (tk + rnd2() * 0.4) / N * Math.PI * 2, ex = Math.cos(an), ey = Math.sin(an);
              var root = new THREE.Vector3(ex * AX * rs * 0.96, ey * AY * rs * 0.96, -dep * DEP - 0.002);
              // зуб смотрит к центру горла и наружу из пасти
              var dir = new THREE.Vector3(-ex * 0.75, -ey * 1.15, 0.42 - dep * 0.2).normalize(), len = L0 * (0.75 + rnd2() * 0.5) * (Math.abs(ex) > 0.85 ? 0.8 : 1);
              var tg = new THREE.CylinderGeometry(0.0008, 0.0042, len, 6); tg.translate(0, len / 2, 0);
              var tm = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)).setPosition(root);
              tb.add(ring[3] === "mawU" ? (ey >= 0 ? "mawU" : "mawD") : "maw", "cloth", tg, tm, toothC);
            }
          });
        } else {
        tb.add("maw", "glow", new THREE.ShapeGeometry(slit, 10), M4(0, 0, 0.0), glowCol(K.mawC || 0xb050ff, 2.0));
        for (var tt2 = 0; tt2 < 10; tt2++) {
          var tx = -0.085 + tt2 * 0.019, ty = Math.abs(tx) * 0.12, tooth = new THREE.ConeGeometry(0.006, 0.028 - Math.abs(tx) * 0.08, 4);
          tb.add("mawU", "cloth", tooth, M4(tx, 0.012 - ty, 0.006, Math.PI, 0, 0), K.teethC || 0xe8e0f0);
          tb.add("mawD", "cloth", tooth.clone(), M4(tx + 0.0095, -0.012 + ty, 0.006), K.teethC || 0xe8e0f0);
        }
        }
      }
    }
    if (K.civ && P && F) civHeadAcc(tb, K, P, F);
    if (K.implant != null && P) {
      // кибер-имплант над ухом: пластина, светящиеся точки и антенна
      var ip = headPt(1.38, 0.12, P), inn = headNormal(1.38, 0.12, P);
      tb.add("head", "hard", new THREE.BoxGeometry(0.02, 0.085, 0.06), M4(ip.x + inn.x * 0.012, ip.y, ip.z + inn.z * 0.012, 0.1, 0, 0), 0x1c2420);
      [0.025, 0, -0.025].forEach(function (dy, i) { tb.add("head", "glow", sph(0.0075, 6, 5), M4(ip.x + inn.x * 0.024, ip.y + dy, ip.z + inn.z * 0.024 + 0.012), glowCol(K.implant, 1.8 - i * 0.4)); });
      tb.add("head", "hard", cyl(0.003, 0.004, 0.12, 5), M4(ip.x + inn.x * 0.015, ip.y + 0.09, ip.z - 0.015, -0.35, 0, 0.15), 0x2a3430);
      tb.add("head", "glow", sph(0.009, 6, 5), M4(ip.x + inn.x * 0.015 - 0.009, ip.y + 0.145, ip.z - 0.037), glowCol(K.implant, 2));
      info.glitch = K.glitch || K.implant;
    }
    if (K.chains != null) {
      // цепь через грудь и кандалы на руках
      var lk = new THREE.TorusGeometry(0.02, 0.0065, 4, 8); lk.scale(1, 1.45, 1);
      var chainPath = function (grp, pts, step) {
        for (var si = 0; si < pts.length - 1; si++) {
          var a = pts[si], b = pts[si + 1], dv = b.clone().sub(a), L = dv.length(), nn = Math.max(1, Math.round(L / step));
          for (var li = 0; li < nn; li++) tb.add(grp, "hard", lk.clone(), alignM(a.clone().addScaledVector(dv, (li + 0.5) / nn), dv, (li % 2) * Math.PI / 2), K.chains);
        }
      };
      chainPath("torso", [new THREE.Vector3(0.21, 0.8, 0.02), new THREE.Vector3(0.12, 0.66, 0.19), new THREE.Vector3(-0.02, 0.46, 0.215), new THREE.Vector3(-0.14, 0.27, 0.19), new THREE.Vector3(-0.2, 0.12, 0.09)], 0.034);
      chainPath("torso", [new THREE.Vector3(0.21, 0.8, 0.02), new THREE.Vector3(0.1, 0.62, -0.18), new THREE.Vector3(-0.06, 0.38, -0.2), new THREE.Vector3(-0.2, 0.12, 0.09)], 0.034);
      ["foreL", "foreR"].forEach(function (fg, i) {
        tb.add(fg, "hard", new THREE.TorusGeometry(0.066, 0.02, 6, 16), M4(0, -0.27, 0, Math.PI / 2), 0x5a6470);
        if (i === 1) chainPath(fg, [new THREE.Vector3(0.0, -0.3, 0.06), new THREE.Vector3(0.03, -0.42, 0.09), new THREE.Vector3(0.01, -0.56, 0.07)], 0.032);
      });
      tb.add("torso", "glow", sph(0.03, 10, 8), M4(0.21, 0.8, 0.02), glowCol(0x9ff4ff, 1.6));
    }
    if (K.wisps != null) info.wisps = K.wisps;
    if (K.rocks != null && P) {
      // каменные глыбы: плечи, предплечья, макушка и спина Титана
      var rk = function (grp, x, y, z, r, sx, sy, sz) { var rg = new THREE.IcosahedronGeometry(r, 0); rg.scale(sx || 1, sy || 1, sz || 1); tb.add(grp, "hard", rg, M4(x, y, z, Math.random() * 3, Math.random() * 3, Math.random() * 3), K.rocks); };
      [-1, 1].forEach(function (s3) {
        var ag = s3 < 0 ? "armL" : "armR", fg = s3 < 0 ? "foreL" : "foreR";
        rk(ag, s3 * 0.04, 0.05, 0, 0.14, 1.25, 0.8, 1.15); rk(ag, s3 * 0.1, -0.05, 0.07, 0.08); rk(ag, s3 * 0.08, -0.02, -0.08, 0.075); rk(ag, s3 * 0.02, 0.12, -0.03, 0.06);
        rk(fg, s3 * 0.03, -0.12, 0.05, 0.06, 1, 1.3, 1); rk(fg, -s3 * 0.03, -0.2, -0.04, 0.05); rk(fg, s3 * 0.05, -0.05, -0.04, 0.055);
        rk(fg, 0, -0.47, 0.02, 0.1, 1.15, 1, 1.1); rk(fg, s3 * 0.04, -0.52, 0.06, 0.06); rk(fg, -s3 * 0.03, -0.42, 0.07, 0.05);
        rk(ag, s3 * 0.05, -0.2, 0.05, 0.065); rk(ag, -s3 * 0.02, -0.28, -0.05, 0.06);
      });
      [[0, 1.45, 0.06, 1.5, 0.6, 1.3], [0.5, 1.15, 0.045], [-0.55, 1.12, 0.05], [Math.PI, 1.1, 0.06, 1.3, 0.7, 1], [2.4, 0.9, 0.04], [-2.3, 0.85, 0.045]].forEach(function (q) { var hp2 = headPt(q[0], q[1], P), hn2 = headNormal(q[0], q[1], P); rk("head", hp2.x + hn2.x * 0.012, hp2.y + hn2.y * 0.012, hp2.z + hn2.z * 0.012, q[2] * 1.3, q[3], q[4], q[5]); });
      [-1, 1].forEach(function (s4) { rk("torso", s4 * 0.12, 0.84, 0.04, 0.075, 1.2, 0.8, 1); rk("torso", s4 * 0.06, 0.88, -0.1, 0.06); });
      rk("torso", 0.1, 0.78, -0.2, 0.13, 1, 1.2, 0.8); rk("torso", -0.12, 0.62, -0.21, 0.1); rk("torso", 0.02, 0.42, -0.19, 0.09);
      [[0.12, 0.6, 0.17], [-0.15, 0.3, 0.17], [0.16, 0.2, 0.15]].forEach(function (q) { tb.add("torso", "glow", sph(0.012, 6, 5), M4(q[0], q[1], q[2]), glowCol(0xff7a1a, 1.8)); });
    }
    if (K.robe) {
      // мантия мага времени: полы плаща до голеней (спереди разрез), наплечная пелерина, высокий воротник и золотая кайма
      var RB = K.robe, gap = 0.55;
      var tails = new THREE.LatheGeometry([new THREE.Vector2(0.255, 0.02), new THREE.Vector2(0.28, -0.2), new THREE.Vector2(0.33, -0.45), new THREE.Vector2(0.38, -0.72)], 28, gap, Math.PI * 2 - gap * 2);
      tb.add("torso", "clothDS", tails, null, RB.c);
      tb.add("torso", "hard", new THREE.LatheGeometry([new THREE.Vector2(0.378, -0.68), new THREE.Vector2(0.385, -0.74)], 28, gap, Math.PI * 2 - gap * 2), null, RB.trim);
      [-1, 1].forEach(function (s6) { var a6 = s6 > 0 ? gap : -gap; for (var e6 = 0; e6 < 4; e6++) { var y6 = 0.0 - e6 * 0.18, r6 = 0.26 + e6 * 0.03; tb.add("torso", "hard", new THREE.BoxGeometry(0.02, 0.19, 0.012), M4(Math.sin(a6) * r6, y6 - 0.08, Math.cos(a6) * r6, -0.12, a6, 0), RB.trim); } });
      var mantle = new THREE.LatheGeometry([new THREE.Vector2(0.15, 0.86), new THREE.Vector2(0.25, 0.8), new THREE.Vector2(0.33, 0.71), new THREE.Vector2(0.35, 0.65)], 28);
      tb.add("torso", "clothDS", mantle, null, RB.c);
      tb.add("torso", "hard", new THREE.LatheGeometry([new THREE.Vector2(0.356, 0.672), new THREE.Vector2(0.366, 0.632)], 28), null, RB.trim);
      var collar2 = new THREE.CylinderGeometry(0.23, 0.15, 0.3, 22, 1, true, Math.PI * 0.62, Math.PI * 0.76);
      tb.add("torso", "clothDS", collar2, M4(0, 0.98, -0.02, -0.12, 0, 0), RB.in);
      tb.add("torso", "hard", new THREE.TorusGeometry(0.23, 0.009, 4, 24, Math.PI * 0.76), M4(0, 1.13, -0.04, Math.PI / 2 - 0.12, 0, Math.PI * 1.12), RB.trim);
      tb.add("torso", "glow", sph(0.04, 14, 10), M4(0, 0.57, 0.235), glowCol(0xffd25a, 1.5));
      tb.add("torso", "hard", new THREE.TorusGeometry(0.048, 0.01, 6, 20), M4(0, 0.57, 0.23), RB.trim);
    }
    if (K.clockHalo != null) {
      // часовой круг за спиной Хроноса: кольцо, деления и две стрелки
      var hc2 = glowCol(K.clockHalo, 1.5);
      tb.add("torso", "glow", new THREE.TorusGeometry(0.36, 0.012, 6, 40), M4(0, 0.98, -0.3), hc2);
      tb.add("torso", "glow", new THREE.TorusGeometry(0.3, 0.005, 4, 40), M4(0, 0.98, -0.3), hc2);
      for (var ht = 0; ht < 12; ht++) { var ha2 = ht / 12 * Math.PI * 2; tb.add("torso", "glow", new THREE.BoxGeometry(0.012, ht % 3 ? 0.04 : 0.07, 0.01), M4(Math.sin(ha2) * 0.33, 0.98 + Math.cos(ha2) * 0.33, -0.3, 0, 0, -ha2), hc2); }
      tb.add("torso", "glow", new THREE.BoxGeometry(0.014, 0.24, 0.01), M4(0.04, 1.08, -0.3, 0, 0, -0.35), hc2);
      tb.add("torso", "glow", new THREE.BoxGeometry(0.014, 0.16, 0.01), M4(-0.06, 0.95, -0.3, 0, 0, 2.1), hc2);
    }
    // ---------- доспех звёзд: своя гладиаторская броня ----------
    if (K.armor) addArmor(tb, K, B);
    // ---------- торс: детали ----------
    if (K.chain != null) for (var ch = 0; ch < 16; ch++) { var a6 = ch / 16 * Math.PI * 1.6 + Math.PI * 1.2; tb.add("torso", "hard", new THREE.TorusGeometry(0.02, 0.007, 4, 8), M4(Math.cos(a6) * 0.16, 0.66 - Math.sin(a6) * 0.0 + (Math.abs(Math.cos(a6)) < 0.5 ? -0.1 * (1 - Math.abs(Math.cos(a6)) * 2) : 0), Math.sin(a6) * 0.14 + 0.06, 0, a6, ch % 2 ? Math.PI / 2 : 0), K.chain); }
    if (K.collarRing != null) tb.add("torso", "hard", new THREE.CylinderGeometry(0.15, 0.2, 0.12, 18, 1, true), M4(0, 0.84, -0.02, -0.15, 0, 0), K.collarRing);
    if (K.daggers != null) [-1, 1].forEach(function (s) { tb.add("torso", "cloth", new THREE.BoxGeometry(0.07, 0.06, 0.04), M4(s * 0.14, 0.02, 0.17), 0x161220); });
    if (K.aura) info.aura = true;
    var face2 = face;
    if (info.suit) suit = K.civ ? civTex(K, P) : suitTex(K, v);
    var mats = tplMats(face2, suit, K); if (K.civ) civMats(mats, K, P);
    if (info.ghostGeo) {
      var gt = canvasTex(256, 256, function (g, w, h) { g.fillStyle = "#e8eeff"; g.fillRect(0, 0, w, h); for (var k = 0; k < 30; k++) { g.strokeStyle = "rgba(150,170,210," + (0.15 + Math.random() * 0.2) + ")"; g.lineWidth = 2 + Math.random() * 4; var x = Math.random() * w; g.beginPath(); g.moveTo(x, h * 0.35); g.bezierCurveTo(x + 10, h * 0.6, x - 10, h * 0.8, x + 5, h); g.stroke(); } g.fillStyle = "#0c0e18"; [-1, 1].forEach(function (s) { g.beginPath(); g.ellipse(w * 0.5 + s * 18, h * 0.16, 9, 14, 0, 0, Math.PI * 2); g.fill(); }); g.beginPath(); g.ellipse(w * 0.5, h * 0.27, 10, 16, 0, 0, Math.PI * 2); g.fill(); });
      gt.wrapT = THREE.ClampToEdgeWrapping;
      mats.ghost = new THREE.MeshStandardMaterial({ map: gt, color: 0xffffff, roughness: 0.9, emissive: col(0x6a7aaa), emissiveIntensity: 0.35, side: THREE.DoubleSide });
      mats.ghostArm = new THREE.MeshStandardMaterial({ color: col(0xe8eeff), roughness: 0.9, emissive: col(0x6a7aaa), emissiveIntensity: 0.35, side: THREE.DoubleSide });
    }
    if (info.pumpkinHead) {
      var pt = canvasTex(GFX.hi ? 512 : 256, GFX.hi ? 256 : 128, function (g, w, h) {
        var X = function (lon) { return (lon + Math.PI) / (Math.PI * 2) * w; }, Y = function (lat) { return (0.5 - lat / Math.PI) * h; };
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#c8560a"); gr.addColorStop(0.5, "#f0781a"); gr.addColorStop(1, "#a8460a"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (var k = 0; k < 10; k++) { var x = X(-Math.PI + (k + 0.5) / 10 * Math.PI * 2); var g2 = g.createLinearGradient(x - w / 20, 0, x + w / 20, 0); g2.addColorStop(0, "rgba(90,30,0,0.35)"); g2.addColorStop(0.5, "rgba(255,200,120,0.12)"); g2.addColorStop(1, "rgba(90,30,0,0.35)"); g.fillStyle = g2; g.fillRect(x - w / 20, 0, w / 10, h); }
        for (var n = 0; n < 900; n++) { g.fillStyle = "rgba(80,30,0," + Math.random() * 0.15 + ")"; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        g.fillStyle = "#2a1004"; carve(g, X, Y);
      });
      var pe = canvasTex(GFX.hi ? 512 : 256, GFX.hi ? 256 : 128, function (g, w, h) { var X = function (lon) { return (lon + Math.PI) / (Math.PI * 2) * w; }, Y = function (lat) { return (0.5 - lat / Math.PI) * h; }; g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd24a"; carve(g, X, Y); });
      mats.pumpkin = new THREE.MeshStandardMaterial({ map: pt, emissiveMap: pe, emissive: new THREE.Color(1.6, 1.1, 0.5), roughness: 0.55, metalness: 0 });
    }
    var eyeT = info.eyes ? (info.eyePiv && !info.eyeGlow ? eyeTexReal(info.iris || 0x4a3a2a, !!info.irisGlow) : eyeTex(info.eyeGlow || info.iris || 0x4a3a2a, info.irisGlow ? 1 : 0)) : null;
    if (info.eyePiv) mats.cornea = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 1.8 });
    if (info.eyes) {
      if (info.eyeGlow) mats.eye = new THREE.MeshBasicMaterial({ color: glowCol(info.eyeGlow, 1.8) });
      else if (info.eyePiv) mats.eye = new THREE.MeshStandardMaterial({ map: eyeT.map, roughness: 0.3, metalness: 0, emissiveMap: eyeT.em, emissive: eyeT.em ? new THREE.Color(0.75, 0.75, 0.75) : new THREE.Color(0, 0, 0) });
      else if (REAL && GFX.hi && K.big) mats.eye = new THREE.MeshPhysicalMaterial({ map: eyeT.map, roughness: 0.38, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, emissiveMap: eyeT.em, emissive: eyeT.em ? new THREE.Color(1.6, 1.6, 1.6) : new THREE.Color(0, 0, 0) });
      else mats.eye = new THREE.MeshStandardMaterial({ map: eyeT.map, roughness: 0.1, metalness: 0, emissiveMap: eyeT.em, emissive: eyeT.em ? new THREE.Color(1.6, 1.6, 1.6) : new THREE.Color(0, 0, 0) });
      if (info.eyes.geo) tb.add("eyes", "eye", info.eyes.geo);
    }
    var meshes = tb.build(B, info);
    // плащ строим у каждого экземпляра свой (ткань колышется)
    return { kind: kind, K: K, B: B, info: info, mats: mats, meshes: meshes, P: P };
  }
  function carve(g, X, Y) {
    [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(X(s * 0.18), Y(0.08)); g.lineTo(X(s * 0.62), Y(0.0)); g.lineTo(X(s * 0.42), Y(0.42)); g.closePath(); g.fill(); });
    g.beginPath(); g.moveTo(X(-0.07), Y(-0.04)); g.lineTo(X(0.07), Y(-0.04)); g.lineTo(X(0), Y(0.12)); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(X(-0.85), Y(-0.22));
    for (var k = 0; k <= 10; k++) { var x = -0.85 + k * 0.17; g.lineTo(X(x), Y(-0.28 - (k % 2 ? 0.0 : 0.1) - Math.sin(k / 10 * Math.PI) * 0.12)); }
    g.lineTo(X(0.85), Y(-0.22));
    for (var k2 = 10; k2 >= 0; k2--) { var x2 = -0.85 + k2 * 0.17; g.lineTo(X(x2), Y(-0.5 + (k2 % 2 ? 0.08 : 0) - Math.sin(k2 / 10 * Math.PI) * 0.22)); }
    g.closePath(); g.fill();
  }

  // ================= HD-персонажи: экземпляры и анимация =================
  var CHARS = [];
  function glowPoints(parent, pts, color, size) {
    var g = new THREE.BufferGeometry(), a = [];
    pts.forEach(function (p) { a.push(p[0], p[1], p[2]); });
    g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3));
    var m = new THREE.PointsMaterial({ map: T("glow"), color: glowCol(color, 1.3), size: size || 0.35, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    var p = new THREE.Points(g, m); p.frustumCulled = false; parent.add(p); return p;
  }
  function capeGeo(w, l) {
    var g = new THREE.PlaneGeometry(w, l, 4, 8); g.translate(0, -l / 2, 0);
    var a = g.attributes.position, rest = new Float32Array(a.count * 2);
    for (var i = 0; i < a.count; i++) { var t = -a.getY(i) / l, x = a.getX(i) * (0.72 + 0.28 * t); a.setX(i, x); rest[i * 2] = x; rest[i * 2 + 1] = a.getY(i); }
    g.userData.rest = rest; g.userData.l = l; return g;
  }
  var RAGGED = null;
  function raggedTex() {
    if (RAGGED) return RAGGED;
    RAGGED = canvasTex(128, 256, function (g, w, h) {
      g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
      g.beginPath(); g.moveTo(0, h); for (var x = 0; x <= w; x += 8) g.lineTo(x, h - 10 - Math.random() * 46); g.lineTo(w, h); g.closePath(); g.fill();
      for (var k = 0; k < 9; k++) { g.beginPath(); g.ellipse(Math.random() * w, h * 0.45 + Math.random() * h * 0.45, 3 + Math.random() * 6, 6 + Math.random() * 12, 0, 0, Math.PI * 2); g.fill(); }
    }, true);
    RAGGED.wrapS = RAGGED.wrapT = THREE.ClampToEdgeWrapping;
    return RAGGED;
  }

  function makeChar(o) {
    var kind = KIND[o.kind] ? o.kind : "thug", K = KIND[kind], v = o.v != null ? o.v : K.vars ? Math.floor(Math.random() * K.vars) : 0;
    var key = kind + "#" + v + (REAL ? "" : "~old"), Tp = CH_TPL[key] || (CH_TPL[key] = buildTemplate(kind, v)), info = Tp.info, B = Tp.B;
    var mats = [], M = {};
    // у мешей с костями свои копии материалов: один материал на обычной и скелетной меше путает шейдеры
    function getMat(k, sk) {
      var key = sk ? k + "#s" : k;
      if (M[key]) return M[key];
      var m = Tp.mats[k].clone(); m.skinning = !!sk; k = key;
      if (m.userData.sss) { m.onBeforeCompile = sssHook; m.customProgramCacheKey = sssKey; }
      if (m.userData.kk) { m.onBeforeCompile = kkHook; m.customProgramCacheKey = kkKey; }
      if (m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b)) m.userData.em = m.emissive.clone();
      if (k === "eye" && m.map) { m.map = m.map.clone(); m.map.needsUpdate = true; if (m.emissiveMap) { m.emissiveMap = m.emissiveMap.clone(); m.emissiveMap.needsUpdate = true; } m.userData.ownTex = true; }
      M[k] = m; mats.push(m); return m;
    }
    var root = new THREE.Group(), lift = new THREE.Group(), body = new THREE.Group(); root.add(lift); lift.add(body);
    var G = {};
    G.hips = new THREE.Group(); G.hips.position.y = 1.22; body.add(G.hips);
    G.torso = new THREE.Group(); G.torso.position.y = 1.22; body.add(G.torso);
    ["L", "R"].forEach(function (s) {
      var sg = s === "L" ? -1 : 1;
      var leg = G["leg" + s] = new THREE.Group(); leg.position.set(sg * B.hx, 0, 0); G.hips.add(leg);
      var shin = G["shin" + s] = new THREE.Group(); shin.position.y = -0.585; leg.add(shin);
      var arm = G["arm" + s] = new THREE.Group(); arm.position.set(sg * B.sh, 0.7, -0.01); G.torso.add(arm);
      var fore = G["fore" + s] = new THREE.Group(); fore.position.y = -0.4 * (B.ak > 1.1 ? 1.04 : 1); arm.add(fore);
    });
    G.head = new THREE.Group(); G.head.position.set(0, info.headY, 0.01); if (info.headK) G.head.scale.setScalar(info.headK); G.torso.add(G.head);
    if (info.eyes) { G.eyes = new THREE.Group(); G.eyes.position.y = info.eyes.y; G.head.add(G.eyes); }
    if (info.eyePiv && G.eyes) ["eyeL", "eyeR"].forEach(function (n, i) { G[n] = new THREE.Group(); G[n].position.set(info.eyePiv[i][0], 0, info.eyePiv[i][1]); G.eyes.add(G[n]); });
    if (info.jaw) { G.jaw = new THREE.Group(); G.jaw.position.fromArray(info.jaw); G.head.add(G.jaw); }
    if (info.maw) { G.maw = new THREE.Group(); G.maw.position.fromArray(info.maw); G.head.add(G.maw); G.mawU = new THREE.Group(); G.mawD = new THREE.Group(); G.maw.add(G.mawU); G.maw.add(G.mawD); }
    if (info.crown) { G.crown = new THREE.Group(); G.crown.position.set(0, 0.44, -0.02); G.head.add(G.crown); }
    if (info.flameHair) { G.flame = new THREE.Group(); G.head.add(G.flame); }
    var ownGeo = [], skinned = [];
    Tp.meshes.forEach(function (d) {
      var geo = d.geo;
      if (d.skinned) { var sm = new THREE.SkinnedMesh(geo, getMat(d.mat, true)); if (GFX.hi && d.mat !== "glow") sm.castShadow = true; body.add(sm); skinned.push(sm); return; }
      if (d.mat === "ghost") { geo = d.geo.clone(); ownGeo.push(geo); geo.userData.rest = Float32Array.from(geo.attributes.position.array); }
      var mesh = new THREE.Mesh(geo, getMat(d.mat)), parent = G[d.group] || G.torso;
      if (GFX.hi && d.mat !== "eye" && d.mat !== "glow" && d.mat !== "cornea" && d.group !== "eyes") mesh.castShadow = true;
      parent.add(mesh);
      if (d.mat === "ghost") G.ghostMesh = mesh;
    });
    if (G.eyes && info.eyeScale) G.eyes.scale.set(info.eyeScale[0], info.eyeScale[1], 1);
    // привязка костей в позе покоя (до масштаба врага)
    var skeleton = null;
    if (skinned.length) { root.updateMatrixWorld(true); skeleton = new THREE.Skeleton(BONES.map(function (n) { return G[n]; })); skinned.forEach(function (sm) { sm.bind(skeleton); }); }
    // свечения: глаза, сферы, корона — мягкие ореолы
    var glows = [];
    if (info.eyeGlow && G.eyes && !info.eyeSmall) glows.push(glowPoints(G.eyes, info.eyePiv ? info.eyePiv.map(function (q) { return [q[0], 0, q[1] + info.rEye * 0.9]; }) : info.eyes.geo ? [[-0.066, 0, 0.17], [0.066, 0, 0.17]] : [], info.eyeGlow, kind === "abyss" ? 0.2 : 0.11));
    if (info.eyeSmall && G.eyes) glows.push(glowPoints(G.eyes, [[-0.066, 0, 0.13], [0.066, 0, 0.13]], info.eyeGlow, 0.16));
    if (info.ghostEyes) glows.push(glowPoints(G.torso, info.ghostEyes, 0x6a9aff, 0.07));
    Object.keys(info.glowPts).forEach(function (gk) { info.glowPts[gk].forEach(function (p) { glows.push(glowPoints(G[gk], [p], p[3], p[4])); }); });
    if (info.pumpkinHead) glows.push(glowPoints(G.head, [[0, -0.02, 0.42]], 0xff9a2a, 0.9));
    if (info.crown) glows.push(glowPoints(G.crown, [[0, 0, 0]], 0xa060ff, 0.5));
    var starMats = null, starFx = null;
    if (K.star != null) {
      // звезда: светящийся силуэт человека без лица, весь в своём цвете
      var sm1 = new THREE.MeshStandardMaterial({ color: col(K.star).multiplyScalar(0.9), emissive: glowCol(K.star, 1.75), roughness: 0.3, metalness: 0 });
      var sm2 = sm1.clone(); sm2.skinning = true;
      [sm1, sm2].forEach(function (m) { m.userData = { em: sm1.emissive.clone(), baseC: sm1.color.clone() }; });
      root.traverse(function (o) { if (o.isMesh && !(o.material && o.material.userData && o.material.userData.armor)) o.material = o.isSkinnedMesh ? sm2 : sm1; });
      if (G.eyes) G.eyes.visible = false; if (G.jaw) G.jaw.visible = false;
      mats.push(sm1, sm2); starMats = [sm1, sm2];
      // сияние: ореолы вокруг тела, звёздные лучи и настоящий свет, который падает на всё вокруг
      var gl1 = glowPoints(G.torso, [[0, 0.5, 0.05]], K.star, 3.6), gl2 = glowPoints(G.head, [[0, 0.1, 0]], K.star, 1.8), gl3 = glowPoints(G.hips, [[0, -0.25, 0]], K.star, 2.4);
      glows.push(gl1, gl2, gl3);
      var fm = new THREE.SpriteMaterial({ map: starFlareTex(), color: glowCol(K.star, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      var fl = new THREE.Sprite(fm), ph = Math.random() * 6; fl.scale.set(4.6, 4.6, 1); fl.position.set(0, 0.5, 0.15); fl.renderOrder = 4; G.torso.add(fl); mats.push(fm);
      fl.onBeforeRender = function () { var t = performance.now() / 1000, k = 1 + Math.sin(t * 3.1 + ph) * 0.08 + Math.sin(t * 7.7 + ph) * 0.05; fl.scale.set(4.6 * k, 4.6 * k, 1); fm.rotation = Math.sin(t * 0.35 + ph) * 0.25; };
      var pl = new THREE.PointLight(col(K.star), 2.6, 11, 1.3); pl.position.set(0, 0.6, 0.4); G.torso.add(pl);
      starFx = { light: pl, flare: fm, glows: [gl1, gl2, gl3], c: K.star };
    }
    glows.forEach(function (g) { mats.push(g.material); });
    // плащ
    var cape = null;
    if (info.cape) {
      var cg = capeGeo(info.cape.w, info.cape.l); ownGeo.push(cg);
      var cm = new THREE.MeshStandardMaterial({ color: col(info.cape.c), roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide });
      if (info.cape.ragged) { cm.alphaMap = raggedTex(); cm.alphaTest = 0.5; cm.transparent = false; }
      if (info.cape.trim != null) {
        // плащ с контуром: основной цвет и полоса другого цвета по краям и низу
        var ctx2 = canvasTex(128, 256, function (g, w, h) { g.fillStyle = rgbStr(info.cape.c); g.fillRect(0, 0, w, h); g.fillStyle = rgbStr(info.cape.trim); g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h); g.fillRect(0, h - 12, w, 12); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(9, 0, 2, h - 12); g.fillRect(w - 11, 0, 2, h - 12); g.fillRect(9, h - 14, w - 18, 2); });
        cm.map = ctx2; cm.color = new THREE.Color(1, 1, 1);
      }
      mats.push(cm);
      cape = new THREE.Group(); cape.position.set(0, 0.76, -0.17 * (B.tz / 0.64)); G.torso.add(cape);
      var cmesh = new THREE.Mesh(cg, cm); if (GFX.hi) cmesh.castShadow = true; cape.add(cmesh); cape.userData.geo = cg;
    }
    if (K.body === "ghost") { G.legL.visible = false; G.legR.visible = false; }
    var sc = o.scale || 1; root.scale.setScalar(sc);
    var shadow = new THREE.Mesh(BLOB, BLOB_MAT); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; shadow.scale.setScalar(K.body === "heavy" || K.body === "big" ? 1.2 : 1.0); root.add(shadow);
    var c = { root: root, lift: lift, body: body, hips: G.hips, torso: G.torso, legL: G.legL, legR: G.legR, shinL: G.shinL, shinR: G.shinR, armL: G.armL, armR: G.armR, foreL: G.foreL, foreR: G.foreR,
      head: G.head, eyes: G.eyes || null, eyeL: G.eyeL || null, eyeR: G.eyeR || null, jaw: G.jaw || null, maw: G.maw || null, mawU: G.mawU, mawD: G.mawD, crown: G.crown || null, flame: G.flame || null, ghostMesh: G.ghostMesh || null,
      cape: cape, mats: mats, M: M, ownGeo: ownGeo, glows: glows, skeleton: skeleton, shadow: shadow, phase: Math.random() * 6, armBusy: kind === "gunman", scale: sc, kind: kind, style: K.style, info: info,
      t: Math.random() * 10, blinkT: 1 + Math.random() * 3, blink: 0, gz: 0, gzT: 0, hy: 0, spd: 0, act: null, side: 1, spawnT: 0, spawnD: 1, hitT: 0, walked: false, dead: false, breathe: Math.random() * 6, mawOpen: 0.2 };
    c.starMats = starMats; c.starFx = starFx; c.v = v; CHARS.push(c);
    return c;
  }
  function heroChar(def, remote) { var k = remote && def.id === "mine" ? "mineX" : def.id; return makeChar({ kind: k, scale: (KIND[k] && KIND[k].heroScale) || 1 }); }
  function disposeChar(c) {
    if (c.root.parent) c.root.parent.remove(c.root);
    var i = CHARS.indexOf(c); if (i >= 0) CHARS.splice(i, 1);
    c.mats.forEach(function (m) { if (m.userData && m.userData.ownTex) { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); } m.dispose(); });
    c.ownGeo.forEach(function (g) { g.dispose(); });
    c.glows.forEach(function (g) { g.geometry.dispose(); });
    if (c.skeleton && c.skeleton.dispose) c.skeleton.dispose();
    c.dead = true;
  }
  // вспышка от удара: белое свечение поверх своего (у тыквы, Бездны и т. п.)
  function flashChar(c, fl) {
    for (var i = 0; i < c.mats.length; i++) { var m = c.mats[i]; if (!m.emissive) continue; var b = m.userData.em; if (b) m.emissive.setRGB(b.r + fl, b.g + fl, b.b + fl); else m.emissive.setRGB(fl, fl, fl); }
  }
  function charOpacity(c, op) {
    c.mats.forEach(function (m) { var tr = op < 0.999 || m.blending === THREE.AdditiveBlending || !!m.userData.wasTr; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = m.blending === THREE.AdditiveBlending ? op : op; });
  }
  function actStart(c, k, d) { if (!c) return; c.act = { k: k, t: 0, d: d || 0.3 }; if (k === "atk" || k === "swing") c.side = -c.side; }

  // ---------- походка ----------
  function animWalk(c, dt, spd) {
    var st = c.style, k = Math.min(1, spd / 4), run = Math.min(1, Math.max(0, (spd - 3.5) / 4));
    c.spd += (spd - c.spd) * Math.min(1, dt * 10); c.walked = true;
    var rate = st === "zombie" ? 1.5 : st === "heavy" || st === "pking" ? 1.65 : st === "skel" ? 2.4 : 2.2;
    c.phase += dt * spd * rate;
    var ph = c.phase, s = Math.sin(ph), cph = Math.cos(ph);
    var hip = s * k * (0.62 + run * 0.28), kneeL = Math.max(0, -cph) * k * (0.5 + run * 0.9) + 0.06, kneeR = Math.max(0, cph) * k * (0.5 + run * 0.9) + 0.06;
    if (st === "ghost") { hip = 0; kneeL = kneeR = 0; }
    c.legL.rotation.x = hip; c.legR.rotation.x = -hip;
    c.shinL.rotation.x = kneeL; c.shinR.rotation.x = kneeR;
    if (st === "zombie") { c.shinR.rotation.x = 0.08 + Math.max(0, cph) * k * 0.2; c.legR.rotation.x = -hip * 0.6; }
    var arm = s * k * (0.75 + run * 0.35), elb = -(0.18 + run * 1.15 + (1 - k) * 0.05);
    var idle = spd < 0.4;
    if (st === "zombie") {
      c.armL.rotation.set(-1.35 + Math.sin(ph * 0.7) * 0.12, 0, -0.08); c.armR.rotation.set(-1.25 + Math.sin(ph * 0.7 + 1.5) * 0.12, 0, 0.08);
      c.foreL.rotation.x = -0.15; c.foreR.rotation.x = -0.25;
    } else if (st === "ghost") {
      c.armL.rotation.set(-0.9 + Math.sin(c.t * 2) * 0.2, 0, -0.35); c.armR.rotation.set(-0.9 + Math.sin(c.t * 2 + 1) * 0.2, 0, 0.35);
    } else if (idle) {
      var guard = (st === "hero" || st === "abyss") && mode === "play";
      if (guard || st === "thug") { c.armL.rotation.set(-0.75, 0, -0.12); c.armR.rotation.set(-0.7, 0, 0.12); c.foreL.rotation.x = -1.75; c.foreR.rotation.x = -1.7; }
      else if (st === "heavy" || st === "boss") { c.armL.rotation.set(-0.15, 0, -0.22); c.armR.rotation.set(-0.15, 0, 0.22); c.foreL.rotation.x = -0.5; c.foreR.rotation.x = -0.5; }
      else { c.armL.rotation.set(0.05, 0, -0.1); c.armR.rotation.set(0.05, 0, 0.1); c.foreL.rotation.x = -0.18; c.foreR.rotation.x = -0.18; }
    } else {
      if (!c.armBusy) { c.armL.rotation.set(-arm, 0, -0.1 - run * 0.08); c.armR.rotation.set(arm, 0, 0.1 + run * 0.08); }
      else { c.armL.rotation.set(-arm, 0, -0.1); }
      c.foreL.rotation.x = elb + Math.max(0, -s) * run * 0.3; c.foreR.rotation.x = elb + Math.max(0, s) * run * 0.3;
    }
    if (c.cape) c.cape.userData.spd = spd;
    var bob = st === "ghost" ? 0 : Math.abs(Math.sin(ph)) * (0.05 + run * 0.06) * k;
    c.body.position.y = st === "ghost" ? c.body.position.y : bob;
    var lean = st === "zombie" ? 0.28 : st === "ghost" ? 0.1 : (0.04 + run * 0.16) * k;
    c.torso.rotation.x = lean; c.torso.rotation.y = -s * 0.12 * k; c.torso.rotation.z = st === "zombie" ? Math.sin(ph * 0.5) * 0.12 : st === "heavy" || st === "pking" ? Math.sin(ph) * 0.05 * k : 0;
    c.hips.rotation.y = s * 0.1 * k;
    if (c.kind === "titan") { c.torso.rotation.x += 0.22; c.head.rotation.x = -0.2; }
  }


  function clothTick(c, dt) {
    var g = c.cape.userData.geo, a = g.attributes.position, rest = g.userData.rest, l = g.userData.l, spd = c.cape.userData.spd || c.spd || 0;
    var fly = Math.min(1.15, 0.12 + spd * 0.1) + Math.max(0, c.torso.rotation.x) * 0.6;
    c.capeFly = (c.capeFly || 0) + (fly - (c.capeFly || 0)) * Math.min(1, dt * 4);
    for (var i = 0; i < a.count; i++) {
      var x = rest[i * 2], y = rest[i * 2 + 1], r = Math.max(0, -y), t = r / l;
      var ang = 0.12 + c.capeFly * Math.pow(t, 1.15), wave = Math.sin(c.t * (5 + spd * 0.5) + t * 4.5 + x * 3) * 0.05 * t * (0.5 + spd * 0.08);
      a.setXYZ(i, x * (1 + t * 0.08), -r * Math.cos(ang) + Math.abs(wave) * 0.3, -r * Math.sin(ang) + wave);
    }
    a.needsUpdate = true;
    c.clothN = ((c.clothN || 0) + 1) % 2; if (!c.clothN) g.computeVertexNormals();
  }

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
    K.face = Object.assign({}, K.face, { texW: C.texW || (C.near ? 1024 : 256), blush: C.blush != null ? C.blush : C.sex === "f" ? 1.15 : 0.85 });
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

  // ---------- живой герой вне Лиги: дыхание, моргание, взгляд, плащ ----------
  var _lv = new THREE.Vector3();
  function tick(c, dt, look) {
    c.t += dt; animWalk(c, dt, 0); c.walked = false;
    c.breathe += dt * 2; var br = Math.sin(c.breathe);
    c.torso.scale.set(1 + br * 0.008, 1 + br * 0.012, 1 + br * 0.01); c.body.position.y = 0;
    c.armL.rotation.z = -0.1 - br * 0.015; c.armR.rotation.z = 0.1 + br * 0.015;
    var want = 0;
    if (look) { c.root.getWorldPosition(_lv); var rel = Math.atan2(look.x - _lv.x, look.z - _lv.z) - c.root.rotation.y - c.body.rotation.y; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2; want = rel; }
    else { c.gzT -= dt; if (c.gzT <= 0) { c.gzT = 1 + Math.random() * 2.5; c.gzR = (Math.random() - 0.5) * 0.9; } want = c.gzR || 0; }
    c.hy += (Math.max(-0.65, Math.min(0.65, want * 0.7)) - c.hy) * Math.min(1, dt * 4); c.head.rotation.y = c.hy;
    if (c.eyes) {
      var eg = Math.max(-0.45, Math.min(0.45, want - c.hy)); c.gz += (eg - c.gz) * Math.min(1, dt * 14);
      if (c.eyeL) { c.eyeL.rotation.y = c.eyeR.rotation.y = c.gz; }
      c.blinkT -= dt; if (c.blinkT <= 0) { c.blink = 0.15; c.blinkT = 2 + Math.random() * 3.5; }
      var by = c.info.eyeScale ? c.info.eyeScale[1] : 1;
      if (c.blink > 0) { c.blink -= dt; c.eyes.scale.y = by * (1 - Math.sin(Math.max(0, c.blink) / 0.15 * Math.PI) * 0.9); } else c.eyes.scale.y = by;
    }
    if (c.cape) clothTick(c, dt);
  }
  return { make: function (kind) { return makeChar({ kind: kind || "mine", scale: (KIND[kind] && KIND[kind].heroScale) || 1 }); }, tick: tick, walk: animWalk, dispose: disposeChar, KIND: KIND, AVA_DEF: AVA_DEF,
    // случайный прохожий: облик как у аватара Claudix, регистрируем под своим именем
    // горожанин Гавани: облик из аватара, тело и одежда из spec (см. hero3d-civ.js)
    civ: function (name, a, spec) { var o = {}; Object.keys(AVA_DEF).forEach(function (k) { o[k] = Object.assign({}, AVA_DEF[k], (a && a[k]) || {}); }); KIND[name] = civKind(o, spec); return name; },
    avatar: function (name, a) { var o = {}; Object.keys(AVA_DEF).forEach(function (k) { o[k] = Object.assign({}, AVA_DEF[k], (a && a[k]) || {}); }); KIND[name] = avatarKind(o); return name; }, hasAvatar: function () { try { return !!localStorage.getItem("claudix-avatar-v1"); } catch (e) { return false; } } };
  } };
})();
