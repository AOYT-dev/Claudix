/* Весёлый Дед Мороз. Формы заданы функциями расстояния (SDF) и один раз при загрузке превращаются в сетки.
   DED.make(THREE) → { root, tick(dt, t), laugh(), nod(), wave(), look(x, y), mood(k) }. Единица — радиус головы. */
(function () {
  "use strict";
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const mn = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, mx = (a, b, k) => -mn(-a, -b, k);
  const el = (x, y, z, a, b, c) => { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
  // цепочка шариков разного размера с плавными переходами: усы, брови, руки
  const chain = (x, y, z, P) => { let d = 9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = cl(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - mix(a[3], b[3], t)); } return d; };
  const tor = (x, y, z, rx, rz, r) => { const l = Math.hypot(x / rx, z / rz) || 1e-6, k = 1 - 1 / l; return Math.hypot(x * k, z * k, y) - r; };
  const lump = (x, y, z, f) => Math.sin(x * f + 1.7 * Math.sin(y * f * .7)) * Math.sin(y * f * 1.1 + 1.3 * Math.sin(z * f * .8)) * Math.sin(z * f + 1.1 * Math.sin(x * f * .9));

  // сетка по функции расстояния; пустые блоки пропускаем
  function net(T, f, lo, hi, h, color) {
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, V = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), B = 6, R = B * h * .87 + .1;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const m = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), far = Math.abs(m) > R * 1.5;
      for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[id(a, b, c)] = far ? (m < 0 ? -1 : 1) : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
    }
    const P = [], I = [], C = new Int32Array(nx * ny * nz).fill(-1), q = new Float32Array(8), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let s = 0; for (let c = 0; c < 8; c++) { q[c] = V[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (q[c] < 0) s |= 1 << c; } if (!s || s === 255) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { if ((q[a] < 0) === (q[b] < 0)) continue; const t = q[a] / (q[a] - q[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); n++; }
      C[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h);
    }
    const quad = (a, b, c, d, w) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (w) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const v = V[id(i, j, k)] < 0; if (v !== V[id(i + 1, j, k)] < 0) quad(C[id(i, j - 1, k - 1)], C[id(i, j, k - 1)], C[id(i, j, k)], C[id(i, j - 1, k)], v);
      if (v !== V[id(i, j + 1, k)] < 0) quad(C[id(i - 1, j, k - 1)], C[id(i - 1, j, k)], C[id(i, j, k)], C[id(i, j, k - 1)], v); if (v !== V[id(i, j, k + 1)] < 0) quad(C[id(i - 1, j - 1, k)], C[id(i, j - 1, k)], C[id(i, j, k)], C[id(i - 1, j, k)], v);
    }
    const N = new Float32Array(P.length), K = new Float32Array(P.length), e = h * .6, c = new T.Color(); for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), d = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, d) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = d / l; color(c, x, y, z, N[i], N[i + 1], N[i + 2]); K[i] = c.r; K[i + 1] = c.g; K[i + 2] = c.b; }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.setAttribute("color", new T.BufferAttribute(K, 3)); g.setIndex(I); return g;
  }

  // ---------- лицо ----------
  const smile = x => -.40 + .62 * x * x; // верхний край улыбки
  function face(x, y, z) {
    const a = Math.abs(x); let d = el(x, y - .1, z, .93, 1.05, .95); d = mn(d, el(x, y + .38, z - .1, .8, .72, .8), .35);
    d = mn(d, el(a - .47, y + .05, z - .66, .33, .27, .27), .16); // щёки подняты улыбкой
    d = mn(d, el(a - .34, y - .44, z - .74, .3, .11, .18), .16);
    d = mx(d, -el(a - .335, y - .2, z - .98, .2, .15, .17), .09); // глазницы
    d = mn(d, el(x, y - .02, z - 1.03, .25, .215, .24), .1); d = mn(d, el(a - .17, y + .05, z - .95, .115, .095, .12), .07); // нос картошкой
    const m = Math.max(el(x, y + .36, z - .9, .47, .3, .5), y - smile(x)); d = mx(d, -m, .05); // широкая улыбка
    d = mn(d, el(a - .98, y - .02, z + .02, .1, .2, .14), .06); return d;
  }
  const locks = (x, y, z) => .042 * Math.sin(x * 13 + 2.4 * Math.sin(y * 2.7 + x * 1.6) + z * 3) + .02 * Math.sin(x * 29 + 3 * Math.sin(y * 4.1) + 1.7) + .012 * Math.sin(y * 9 + x * 6);
  function beard(x, y, z) {
    const a = Math.abs(x); let d = el(x, y + 1.0, z - .5, .84, .84, .5); d = mn(d, el(x, y + 1.6, z - .86, .66, .7, .42), .35); d = mn(d, el(x + .06 * Math.sin(y * 3), y + 2.25, z - 1.02, .34, .5, .26), .3); d = mn(d, el(a - .74, y + .38, z - .28, .27, .62, .44), .25);
    d = mx(d, -el(x, y + .40, z - 1.0, .5, .3, .62), .09); d = mx(d, -el(x, y + .18, z - .85, .56, .3, .5), .08); return d - locks(x, y, z) * ss(.1, -.5, y);
  }
  const MU = [[.02, -.205, 1.1, .11], [.2, -.25, 1.09, .145], [.42, -.235, .99, .13], [.62, -.12, .85, .092], [.74, .03, .76, .05], [.72, .12, .75, .03]];
  function mous(x, y, z) { const a = Math.abs(x); return chain(a, y, z, MU) - .016 * Math.sin(y * 34 + a * 16 + 2 * Math.sin(a * 7)) * ss(.03, .2, a) - .008 * Math.sin(y * 61 + a * 9); }
  const BR = [[.12, .4, 1.03, .06], [.27, .475, 1.05, .105], [.45, .46, .98, .105], [.6, .36, .85, .075], [.68, .27, .76, .035]];
  function brows(x, y, z) { const a = Math.abs(x); return chain(a, y, z, BR) - .013 * Math.sin(a * 30 - y * 40) - .007 * Math.sin(a * 57 - y * 66); }
  function hair(x, y, z) { const a = Math.abs(x); return el(a - .86, y + .05, z + .16, .24, .55, .46) - .03 * Math.sin(z * 17 + 2 * Math.sin(y * 4)) - .014 * Math.sin(z * 37 + y * 5); }
  function hat(x, y, z) { let d = el(x, y - .98, z + .06, 1.0, .82, .98); d = mn(d, el(x, y - .72, z + .04, 1.0, .5, .99), .2); const an = Math.atan2(x, z); return Math.max(d - .025 * Math.cos(an * 8) * ss(.7, 1.3, y), .72 - y); }
  function hatFur(x, y, z) { return tor(x, y - .765 - .06 * z, z + .02, 1.0, .985, .21) - .034 * lump(x, y, z, 13) - .016 * lump(x + 3, y, z, 27); }

  // ---------- шуба ----------
  function coat(x, y, z) { const a = Math.abs(x); let d = el(x, y + 3.0, z + .12, 1.62, 1.75, 1.12); d = mn(d, el(a - 1.0, y + 2.02, z + .15, .72, .55, .66), .5); d = mn(d, el(x, y + 4.2, z + .1, 1.75, 1.3, 1.2), .5); return d - .02 * Math.sin(y * 4 + a * 5) * ss(.6, 1.3, a); }
  function collar(x, y, z) { return tor(x, y + 1.72 - .1 * z, z + .16, 1.1, .8, .27) - .042 * lump(x, y, z, 11) - .018 * lump(x + 2, y, z, 24); }
  const zf = y => 1.02 * Math.sqrt(Math.max(.05, 1 - Math.pow((y + 3.0) / 1.9, 2))) - .1;
  function placket(x, y, z) { return el(x, y + 3.3, z - zf(y), .2, 1.75, .17) - .035 * lump(x, y, z, 12) - .015 * lump(x, y + 4, z, 25); }
  const AR = [[0, 0, 0, .52], [.42, -.72, .2, .5], [.36, -1.18, .85, .42], [-.1, -1.28, 1.45, .36]];
  function sleeve(x, y, z) { return chain(x, y, z, AR) - .025 * Math.sin((y - z) * 9 + x * 2) * ss(-.2, -.8, y); }
  const WX = -.18, WY = -1.3, WZ = 1.55;
  function cuff(x, y, z) { const X = x - WX, Y = y - WY, Z = z - WZ, u = X * .16 + Z * .02, ax = X * -.17 + Z * .985; void u; const r = Math.hypot(X * .985 + Z * .17, Y); return Math.hypot(r - .33, ax) - .19 - .036 * lump(x, y, z, 13) - .015 * lump(x, y, z + 3, 27); }
  function mitt(x, y, z) { const X = x - WX, Y = y - WY, Z = z - WZ; let d = el(X + .1, Y - .01, Z - .5, .31, .24, .42); return mn(d, chain(X, Y, Z, [[.1, .06, .28, .13], [.27, .13, .52, .115], [.27, .13, .66, .1]]), .1); }

  // золотой узор рисуем прямо в шейдере: ромбы и снежинки остаются чёткими вблизи
  const pat = (m, body) => { m.onBeforeCompile = s => { s.vertexShader = "varying vec3 vO; varying vec3 vON;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vO = position; vON = normal;"); s.fragmentShader = "varying vec3 vO; varying vec3 vON;\nfloat ln(float d, float w){ float e = fwidth(d) + .002; return 1. - smoothstep(w - e, w + e, abs(d)); }\nfloat star(vec2 p, float r){ float a = atan(p.y, p.x), l = length(p), s = abs(mod(a + .5236, 1.0472) - .5236); vec2 q = l * vec2(cos(s), sin(s)); return max(ln(q.y, .035 * r) * step(q.x, r), max(ln(q.x - q.y * 1.2 - r * .55, .05 * r), ln(q.x - q.y * 1.2 - r * .8, .045 * r)) * step(q.y, r * .26)); }\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n" + body).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .28, gd);").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .35, gd);"); }; m.customProgramCacheKey = () => body; m.extensions = { derivatives: true }; return m; };

  window.DED = { make: function (T) {
    const col = h => new T.Color(h).convertSRGBToLinear(), root = new T.Group(), head = new T.Group(), body = new T.Group(); root.add(body, head);
    const SK = col(0xeba982), RD = col(0xe23a32), NS = col(0xe0382c), LP = col(0xc85a4a), W0 = col(0xffffff), W1 = col(0xc4d4ec), RED = col(0xb3121f), RD2 = col(0x760a16), GOLD = col(0xffc84a), MT = col(0x1f6a4a), MT2 = col(0xf4e9d2);
    const std = (r, o) => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: r }, o || {})), add = (p, g, m, sh) => { const o = new T.Mesh(g, m); o.castShadow = sh !== false; o.receiveShadow = true; p.add(o); return o; };
    const furC = (f, k) => (c, x, y, z) => { const g = f(x, y, z); c.copy(W1).lerp(W0, cl(.55 + g * k, 0, 1)); }, FUR = std(.95, { emissive: col(0x6a7a98), emissiveIntensity: .12 });
    const skin = std(.52, { emissive: col(0x7a2412), emissiveIntensity: .16 });
    add(head, net(T, face, [-1.15, -1.2, -1.0], [1.15, 1.25, 1.35], .035, (c, x, y, z) => { const a = Math.abs(x), b = Math.exp(-((a - .5) ** 2 + (y + .06) ** 2) / .085) * ss(.3, .7, z), n = Math.exp(-(x * x + (y - .02) ** 2) / .05) * ss(.95, 1.2, z), l = ss(.075, .02, Math.abs(y - smile(x)) + Math.max(0, a - .42)) * ss(.6, .8, z); c.copy(SK).lerp(RD, b * .85).lerp(NS, n * .8).lerp(LP, l * .75); }), skin);
    const bd = add(head, net(T, beard, [-1.2, -3.0, -.35], [1.2, .4, 1.55], .034, furC(locks, 9)), FUR);
    const mu = add(head, net(T, mous, [-.95, -.5, .5], [.95, .3, 1.35], .02, (c, x, y) => c.copy(W1).lerp(W0, cl(.75 + .5 * Math.sin(y * 34 + Math.abs(x) * 16 + 2 * Math.sin(Math.abs(x) * 7)), 0, 1))), FUR);
    const br = add(head, net(T, brows, [-.85, .12, .55], [.85, .75, 1.3], .018, (c, x, y) => c.copy(W1).lerp(W0, cl(.75 + .4 * Math.sin(Math.abs(x) * 30 - y * 40), 0, 1))), FUR);
    add(head, net(T, hair, [-1.25, -.85, -.8], [1.25, .7, .5], .04, (c, x, y, z) => c.copy(W1).lerp(W0, cl(.6 + .5 * Math.sin(z * 17 + 2 * Math.sin(y * 4)), 0, 1))), FUR);
    // шапка: красная, с золотым узором и снежинкой
    add(head, net(T, hat, [-1.2, .42, -1.2], [1.2, 1.95, 1.1], .045, (c, x, y) => c.copy(RD2).lerp(RED, ss(.7, 1.25, y))), pat(std(.62), "float an = atan(vO.x, vO.z) * 8. / 6.2832, k = fract(an + .5) - .5; vec2 u = vec2(k * .78, vO.y - 1.24); float dm = abs(u.x) + abs(u.y); float gd = max(star(u, .2), max(ln(dm - .33, .016), ln(vO.y - 1.62, .014))) * smoothstep(.95, 1., vO.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .58, .1), gd);"));
    add(head, net(T, hatFur, [-1.35, .42, -1.35], [1.35, 1.2, 1.35], .042, (c, x, y, z) => c.copy(W1).lerp(W0, cl(.62 + lump(x, y, z, 13) * 1.1, 0, 1))), FUR);
    // рот: темнота, зубы, язык
    const flat = (h, r, e) => new T.MeshStandardMaterial({ color: col(h), roughness: r, emissive: col(e || 0), emissiveIntensity: e ? .35 : 0 }), jaw = new T.Group(); head.add(jaw);
    const cave = new T.Mesh(new T.SphereGeometry(1, 28, 20), flat(0x4a0f16, .9)); cave.scale.set(.5, .33, .3); cave.position.set(0, -.41, .6); jaw.add(cave); const tong = new T.Mesh(new T.SphereGeometry(1, 24, 16), flat(0xe06a6a, .4, 0x5a1010)); tong.scale.set(.25, .1, .24); tong.position.set(0, -.6, .72); jaw.add(tong);
    { const n = 40, P = [], I = [], N = []; for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * .4, e = 1 - Math.pow(Math.abs(x) / .4, 6) * .6, top = smile(x) + .03, z = .9 - .5 * x * x, s = Math.abs(((x * 11 + 50) % 1) - .5) < .06 ? .012 : 0; [[top, 0], [top - .09 * e, .016 - s], [top - .155 * e, -.004 - s]].forEach(q => { P.push(x, q[0], z + q[1]); N.push(x * .8, 0, 1); }); if (i < n) for (let k = 0; k < 2; k++) { const a = i * 3 + k; I.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = flat(0xfffaf0, .22, 0x554c40); m.side = T.DoubleSide; head.add(new T.Mesh(g, m)); }
    // глаза: голубые, с бликами, веки прищурены от смеха
    const eyes = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .335, .2, .8); head.add(g); const b = new T.Group(); g.add(b); b.add(new T.Mesh(new T.SphereGeometry(.165, 28, 20), flat(0xffffff, .12, 0x606468))); const ir = new T.Mesh(new T.SphereGeometry(.168, 28, 14, 0, 6.2832, 0, .74), flat(0x2f86d6, .15, 0x16508a)); ir.rotation.x = Math.PI / 2; b.add(ir); const pu = new T.Mesh(new T.SphereGeometry(.171, 20, 10, 0, 6.2832, 0, .36), flat(0x0a0c12, .08)); pu.rotation.x = Math.PI / 2; b.add(pu); [[-.05, .062, .034], [.055, -.045, .017]].forEach(q => { const h = new T.Mesh(new T.SphereGeometry(q[2], 12, 8), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); h.position.set(q[0], q[1], .158); g.add(h); });
      const lm = new T.MeshStandardMaterial({ color: col(0xe39a76), roughness: .55, side: T.DoubleSide, emissive: col(0x7a2412), emissiveIntensity: .16 }), lid = r => { const o = new T.Mesh(new T.SphereGeometry(.186, 28, 14, 0, 6.2832, 0, Math.PI / 2), lm); g.add(o); o.rotation.x = r; return o; }; return { g, b, up: lid(-.35), dn: lid(Math.PI - .02) }; });
    // тело
    add(body, net(T, coat, [-2.1, -4.3, -1.5], [2.1, -1.35, 1.35], .085, (c, x, y, z, nx, ny, nz) => c.copy(RD2).lerp(RED, cl(.65 + ny * .4 + nz * .3, 0, 1))), pat(std(.7), "float v = fract(vO.y * 1.25) - .5; vec2 u = vec2(abs(vO.x) - .72, v / 1.25); float dm = abs(u.x) * 1.15 + abs(u.y); float gd = max(max(star(u, .2), ln(dm - .33, .018)), max(ln(abs(vO.x) - .36, .016), ln(abs(vO.x) - 1.08, .016))) * smoothstep(.15, .4, vON.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .58, .1), gd);"));
    add(body, net(T, collar, [-1.5, -2.2, -1.4], [1.5, -1.05, 1.2], .055, (c, x, y, z) => c.copy(W1).lerp(W0, cl(.62 + lump(x, y, z, 11) * 1.1, 0, 1))), FUR); add(body, net(T, placket, [-.4, -4.3, .1], [.4, -1.6, 1.4], .05, (c, x, y, z) => c.copy(W1).lerp(W0, cl(.62 + lump(x, y, z, 12) * 1.1, 0, 1))), FUR);
    const gS = net(T, sleeve, [-.75, -1.95, -.7], [1.1, .7, 2.0], .07, (c, x, y, z, nx, ny) => c.copy(RD2).lerp(RED, cl(.62 + ny * .5, 0, 1))), gC = net(T, cuff, [-.85, -1.95, 1.15], [.5, -.65, 2.0], .045, (c, x, y, z) => c.copy(W1).lerp(W0, cl(.62 + lump(x, y, z, 13) * 1.1, 0, 1))), gM = net(T, mitt, [-.75, -1.7, 1.45], [.35, -.95, 2.6], .035, (c) => c.copy(MT));
    const arms = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * 1.32, -2.0, -.1); g.scale.x = s; body.add(g); [[gS, std(.7)], [gC, FUR], [gM, pat(std(.85), "vec2 u = vec2(vO.x + .28, vO.z - 2.02); float gd = 0., wd = max(star(u, .19), max(ln(vO.z - 1.79, .02), ln(vO.z - 1.74, .012))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .9, .78), wd);")]].forEach(q => { if (s < 0) { q[1] = q[1].clone(); q[1].side = T.DoubleSide; } add(g, q[0], q[1]); }); return g; });

    // ---------- жизнь ----------
    const A = { lx: 0, ly: 0, tx: 0, ty: 0, bl: 2, la: 0, nod: 0, wv: 0, mood: 0, m: 0 };
    return { root, head, arms, laugh: k => { A.la = k || 1.6; }, nod: () => { A.nod = .9; }, wave: () => { A.wv = 2; }, look: (x, y) => { A.tx = cl(x, -1, 1); A.ty = cl(y, -1, 1); }, mood: k => { A.mood = k; },
      tick: function (dt, t) {
        A.lx += (A.tx - A.lx) * Math.min(1, dt * 5); A.ly += (A.ty - A.ly) * Math.min(1, dt * 5); A.la = Math.max(0, A.la - dt); A.nod = Math.max(0, A.nod - dt); A.wv = Math.max(0, A.wv - dt); A.m += (A.mood - A.m) * Math.min(1, dt * 4); A.bl -= dt; if (A.bl < -.16) A.bl = 1.8 + Math.random() * 3.2;
        const L = Math.min(1, A.la * 2.5), sh = Math.sin(t * 22) * L, br0 = Math.sin(t * 1.6), n = A.nod > 0 ? Math.sin((.9 - A.nod) * 10.5) * .16 : 0;
        head.position.y = br0 * .018 + Math.abs(sh) * .045; head.rotation.set(-A.ly * .16 + n - L * .13 + Math.sin(t * .7) * .015 - A.m * .07, A.lx * .34 + Math.sin(t * .5) * .03, Math.sin(t * .43) * .025 - A.lx * .05 + sh * .012);
        body.scale.set(1 + br0 * .006, 1 + br0 * .01, 1 + br0 * .012 + Math.abs(sh) * .02); body.position.y = Math.abs(sh) * .03; bd.rotation.x = sh * .018 + Math.sin(t * 1.1) * .008; mu.position.y = L * .02 + sh * .008; br.position.y = L * .05 + A.m * .06 + (A.nod > 0 ? .03 : 0); jaw.scale.y = 1 + L * .18 + Math.abs(sh) * .12;
        const b = A.bl < 0 ? Math.sin(cl(-A.bl / .16, 0, 1) * Math.PI) : 0, sq = L * .55; eyes.forEach(e => { e.b.rotation.set(-A.ly * .3, A.lx * .42, 0); e.up.rotation.x = mix(-.42 + sq * .3, .05, b) - A.m * .12; e.dn.rotation.x = Math.PI + mix(.27 - sq * .2, .02, b); });
        const w = A.wv > 0 ? ss(0, .35, A.wv) * ss(2, 1.65, A.wv) : 0; arms[1].rotation.set(-w * 1.75, w * .2, w * (.75 + Math.sin(t * 11) * .28)); arms[0].rotation.set(sh * .02, 0, 0);
      } };
  } };
})();
