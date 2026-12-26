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

  // ---------- случайность и рост волос ----------
  let sd = 7; const rnd = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; }, rs = k => (rnd() * 2 - 1) * k;
  const grad = (f, p, e) => { const a = f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), b = f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), c = f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  // Пряди: из точек поверхности растут пучки, волоски в пучке сходятся к кончику. o: tufts, per, spread, len, segs, w, flow(p,n,s,ph) → направление, lift — высота над кожей (null — растёт свободно), ok(p,n)
  function grow(T, g, f, o) {
    const P = g.attributes.position.array, N = g.attributes.normal.array, cnt = P.length / 3, S = o.segs, per = o.per, tot = o.tufts * per, V = (S + 1) * 2, pos = new Float32Array(tot * V * 3), tan = new Float32Array(tot * V * 3), nor = new Float32Array(tot * V * 3), dat = new Float32Array(tot * V * 4), idx = new Uint32Array(tot * S * 6); let v = 0, q = 0, tries = 0;
    for (let t = 0; t < o.tufts && tries < o.tufts * 30; tries++) {
      const r = (rnd() * cnt | 0) * 3, p0 = [P[r], P[r + 1], P[r + 2]], n0 = [N[r], N[r + 1], N[r + 2]]; if (o.ok && !o.ok(p0, n0)) continue; t++;
      const ph = rnd() * 6.28, L = o.len * (.65 + rnd() * .6) * (o.lk ? o.lk(p0) : 1), st = L / S, G = [p0], GN = [n0], tw = rs(1), sh = (.84 + rnd() * .16) * (o.ao ? o.ao(p0) : 1); let p = p0, n = n0;
      for (let i = 1; i <= S; i++) { const s = i / S; let d = o.flow(p, n, s, ph, tw); const l = Math.hypot(d[0], d[1], d[2]) || 1; p = [p[0] + d[0] / l * st, p[1] + d[1] / l * st, p[2] + d[2] / l * st]; if (o.lift != null) { const m = grad(f, p, .03), e = f(p[0], p[1], p[2]) - o.lift * Math.sin(Math.min(1, s * 1.3) * 1.57) * (1 + tw * .5); if (e < .12) p = [p[0] - m[0] * e * .7, p[1] - m[1] * e * .7, p[2] - m[2] * e * .7]; n = m; } G.push(p); GN.push(n); }
      const ax = Math.abs(n0[1]) > .8 ? [1, 0, 0] : [0, 1, 0], b1 = [n0[1] * ax[2] - n0[2] * ax[1], n0[2] * ax[0] - n0[0] * ax[2], n0[0] * ax[1] - n0[1] * ax[0]], b2 = [n0[1] * b1[2] - n0[2] * b1[1], n0[2] * b1[0] - n0[0] * b1[2], n0[0] * b1[1] - n0[1] * b1[0]];
      for (let k = 0; k < per; k++) {
        const a = rnd() * 6.28, R = Math.sqrt(rnd()) * o.spread, u = Math.cos(a) * R, w = Math.sin(a) * R, hh = rs(o.puff || .01), fr = rs(o.friz || .01), fp = rnd() * 6.28, stray = rnd() < .06 ? 2.6 : 1, len = .72 + rnd() * .28, shade = sh * (.88 + rnd() * .16), base = v; let px, py, pz;
        for (let i = 0; i <= S; i++) { const s = i / S * len, fi = s * S, i0 = Math.min(S - 1, fi | 0), kf = fi - i0, A = G[i0], B = G[i0 + 1], cv = mix(1, o.conv == null ? .25 : o.conv, s) * mix(1, stray, s), wv = fr * stray * Math.sin(s * 9 + fp) * s, h2 = hh * s * stray;
          const x = mix(A[0], B[0], kf) + (b1[0] * u + b2[0] * w) * cv + b1[0] * wv + GN[i0][0] * h2, y = mix(A[1], B[1], kf) + (b1[1] * u + b2[1] * w) * cv + b1[1] * wv + GN[i0][1] * h2, z = mix(A[2], B[2], kf) + (b1[2] * u + b2[2] * w) * cv + b1[2] * wv + GN[i0][2] * h2;
          for (let c = 0; c < 2; c++) { const j = v * 3; pos[j] = x; pos[j + 1] = y; pos[j + 2] = z; nor[j] = GN[i0][0]; nor[j + 1] = GN[i0][1]; nor[j + 2] = GN[i0][2]; const m = v * 4; dat[m] = c ? 1 : -1; dat[m + 1] = o.w * (.75 + shade * .3); dat[m + 2] = i / S; dat[m + 3] = shade; v++; }
          if (i) { const dx = x - px, dy = y - py, dz = z - pz, l = Math.hypot(dx, dy, dz) || 1; for (let c = i === 1 ? 4 : 2; c > 0; c--) { const j = (v - c) * 3; tan[j] = dx / l; tan[j + 1] = dy / l; tan[j + 2] = dz / l; } const e = base + i * 2; idx[q++] = e - 2; idx[q++] = e - 1; idx[q++] = e; idx[q++] = e - 1; idx[q++] = e + 1; idx[q++] = e; } px = x; py = y; pz = z; }
      }
    }
    const h = new T.BufferGeometry(); h.setAttribute("position", new T.BufferAttribute(pos.subarray(0, v * 3), 3)); h.setAttribute("normal", new T.BufferAttribute(nor.subarray(0, v * 3), 3)); h.setAttribute("aT", new T.BufferAttribute(tan.subarray(0, v * 3), 3)); h.setAttribute("aS", new T.BufferAttribute(dat.subarray(0, v * 4), 4)); h.setIndex(new T.BufferAttribute(idx.subarray(0, q), 1)); return h;
  }

  // ---------- лицо ----------
  const EX = .315, EY = .17, EZ = .72, ER = .135; // глаз
  const up = x => -.385 + .55 * x * x, dn = x => -.60 + 1.5 * x * x; // губы: верхний и нижний край улыбки
  const eyeUp = u => .057 * (1 - Math.pow(Math.abs(u) / .13, 2.2)) - .008 * u / .13, eyeDn = u => -.024 * (1 - Math.pow(Math.abs(u) / .13, 2)) - .008 * u / .13;
  function face(x, y, z) {
    const a = Math.abs(x); let d = el(x, y - .28, z + .1, .82, .9, .93); d = mn(d, el(x, y + .36, z - .1, .67, .7, .68), .34); d = mn(d, el(x, y + .82, z - .52, .26, .2, .22), .2);
    d = mn(d, el(a - .3, y - .39, z - .7, .27, .085, .14), .13); d = mx(d, -el(a - .33, y - .17, z - .95, .2, .13, .17), .13); // надбровья и глазницы
    d = mn(d, el(a - .44, y + .13, z - .62, .235, .185, .22), .13); // щёки-яблочки
    d = mn(d, chain(a, y, z, [[0, .27, .78, .07], [0, .08, .93, .085], [0, -.05, 1.03, .118]]), .1); d = mn(d, el(x, y + .085, z - 1.045, .135, .12, .12), .05); d = mn(d, el(a - .125, y + .115, z - .945, .075, .068, .1), .045); d = mx(d, -el(a - .062, y + .205, z - 1.02, .036, .035, .05), .03); // нос
    d = mx(d, -chain(a, y, z, [[.19, -.13, .955, .012], [.3, -.24, .885, .022], [.41, -.4, .77, .018]]), .07); // складки от носа к улыбке
    // веки: купол над глазом с миндалевидным разрезом
    const u = a - EX, w = y - EY, e = Math.hypot(u, w, z - EZ); d = mn(d, Math.max(e - .168, .62 - z), .04); d = mn(d, chain(a, y, z, [[.21, .06, .81, .012], [.32, .03, .815, .02], [.43, .065, .74, .012]]), .12);
    const op = Math.max(w - eyeUp(u), eyeDn(u) - w, Math.abs(u) - .13, .7 - z); d = mx(d, -op, .012); d = Math.max(d, ER + .004 - e < 0 ? -9 : -(e - ER - .002) * 0 + (ER + .002 - e) * (z > .6 ? 1 : 0) - (z > .6 ? 0 : 9));
    // рот и нижняя губа
    if (y < -.2) { d = mn(d, chain(a, y, z, [[0, -.65, .86, .05], [.19, -.597, .82, .046], [.4, -.4, .69, .022]]), .06); const m = Math.max(y - up(x), dn(x) - y, a - .44, .42 - z); d = mx(d, -m, .03); }
    // морщины: лоб, гусиные лапки
    if (z > .3 && y > -.05) { const fo = ss(.45, .56, y) * ss(.68, .3, a); d += fo * .011 * Math.pow(.5 + .5 * Math.sin((y + .05 * Math.cos(x * 5) + .012 * Math.sin(x * 19)) * 52), 6); const cx = a - .47, cy = y - .15, cr = Math.hypot(cx, cy); d += .012 * ss(.04, .08, cr) * ss(.24, .12, cr) * ss(0, .04, cx) * Math.pow(.5 + .5 * Math.cos(Math.atan2(cy, cx) * 10 + .6), 5); }
    d = mn(d, Math.max(el(a - .86, y - .04, z + .06, .075, .2, .13), -el(a - .92, y - .06, z - .03, .04, .13, .08)), .04); return d;
  }
  const wave = (x, y, z) => .05 * Math.sin(x * 9 + 1.8 * Math.sin(y * 2.4 + x * 1.3) + z * 2) + .02 * Math.sin(x * 21 + 2.4 * Math.sin(y * 3.7) + 1.7);
  function beard(x, y, z) {
    const a = Math.abs(x); let d = el(x, y + 1.05, z - .46, .74, .72, .46); d = mn(d, el(x, y + 1.6, z - .74, .62, .75, .4), .35); d = mn(d, el(x + .05 * Math.sin(y * 3), y + 2.3, z - .92, .36, .6, .25), .35); d = mn(d, el(a - .66, y + .42, z - .2, .19, .62, .36), .22);
    d = mx(d, -el(x, y + .46, z - 1.0, .45, .32, .62), .1); d = mx(d, -el(x, y + .12, z - .85, .56, .3, .5), .08); d = mx(d, -el(x, y + .44, z - .6, .5, .2, .5), .05); return d - wave(x, y, z) * ss(-.3, -1, y);
  }
  const MU = [[.0, -.245, 1.0, .05], [.14, -.265, 1.03, .082], [.32, -.275, .95, .085], [.5, -.225, .82, .062], [.64, -.1, .73, .042], [.72, .03, .7, .02]];
  const mous = (x, y, z) => chain(Math.abs(x), y, z, MU);
  const BR = [[.12, .455, .93, .036], [.25, .5, .92, .056], [.42, .47, .84, .054], [.56, .37, .74, .032]];
  const brows = (x, y, z) => chain(Math.abs(x), y, z, BR);
  function hair(x, y, z) { const a = Math.abs(x); return mn(el(a - .8, y + .12, z + .2, .17, .55, .42), el(x, y + .1, z + .6, .72, .75, .45), .2); }
  function hat(x, y, z) { let d = el(x, y - .92, z + .1, .93, .86, .95); d = mn(d, el(x, y - .7, z + .1, .92, .5, .96), .2); const an = Math.atan2(x, z); return Math.max(d - .02 * Math.cos(an * 8) * ss(.9, 1.5, y) + .012 * Math.sin(an * 5 + y * 7) * Math.sin(y * 9 + an * 3), .66 - y); }
  function hatFur(x, y, z) { return tor(x, y - .76 - .05 * z, z + .08, .9, .94, .17) - .014 * lump(x, y, z, 9); }

  // ---------- шуба ----------
  const fold = (x, y, z) => .03 * Math.sin(y * 7 + 2.2 * Math.sin(x * 3 + z * 2)) * Math.sin(x * 2.3 + y * 1.4 + 1) + .014 * Math.sin((x - y) * 11 + 2 * Math.sin(y * 4));
  function coat(x, y, z) { const a = Math.abs(x); let d = el(x, y + 3.0, z + .12, 1.62, 1.75, 1.12); d = mn(d, el(a - 1.0, y + 2.02, z + .15, .72, .55, .66), .5); d = mn(d, el(x, y + 4.2, z + .1, 1.75, 1.3, 1.2), .5); return d - fold(x, y, z) * ss(.2, 1.1, a); }
  function collar(x, y, z) { return tor(x, y + 1.72 - .1 * z, z + .16, 1.08, .78, .24) - .02 * lump(x, y, z, 7); }
  const zf = y => 1.02 * Math.sqrt(Math.max(.05, 1 - Math.pow((y + 3.0) / 1.9, 2))) - .1;
  function placket(x, y, z) { return el(x, y + 3.3, z - zf(y), .17, 1.75, .13) - .016 * lump(x, y, z, 8); }
  const AR = [[0, 0, 0, .52], [.42, -.72, .2, .5], [.36, -1.18, .85, .42], [-.1, -1.28, 1.45, .36]];
  function sleeve(x, y, z) { const e = Math.exp(-((y + .95) ** 2 + (z - .5) ** 2) * 1.6); return chain(x, y, z, AR) - .035 * Math.sin((y - z) * 8 + 1.6 * Math.sin(x * 4 + y * 2)) * (.35 + e) - .016 * Math.sin((y - z * .8) * 17 + 3 * Math.sin(x * 5)) * (.3 + e); }
  const WX = -.18, WY = -1.3, WZ = 1.55;
  function cuff(x, y, z) { const X = x - WX, Y = y - WY, Z = z - WZ, ax = X * -.17 + Z * .985, r = Math.hypot(X * .985 + Z * .17, Y); return Math.hypot(r - .33, ax) - .15 - .016 * lump(x, y, z, 9); }
  function mitt(x, y, z) { const X = x - WX, Y = y - WY, Z = z - WZ; let d = el(X + .1, Y - .01, Z - .5, .31, .24, .42); return mn(d, chain(X, Y, Z, [[.1, .06, .28, .13], [.27, .13, .52, .115], [.27, .13, .66, .1]]), .1) + .006 * Math.sin(X * 9 + Z * 5) * Math.sin(Z * 12 + Y * 6); }

  // ---------- материалы ----------
  const NOISE = "float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\nfloat ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }\nvec3 bmp(vec3 n, float h){ vec3 P = -vViewPosition, X = dFdx(P), Y = dFdy(P), A = cross(Y, n), B = cross(n, X); float D = dot(X, A); vec3 g = sign(D) * (dFdx(h) * A + dFdy(h) * B); return normalize(max(abs(D), 1e-9) * n - g); }\n";
  // body — цвет (переменные diffuseColor, gd — золото), hgt — высота рельефа, ro — шероховатость, out — добавка к свету
  const mat = (m, o) => { m.onBeforeCompile = s => { s.vertexShader = "varying vec3 vO; varying vec3 vON;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vO = position; vON = normal;"); s.fragmentShader = "varying vec3 vO; varying vec3 vON;\n" + s.fragmentShader.replace("void main() {", NOISE + "float ln(float d, float w){ float e = fwidth(d) + .002; return 1. - smoothstep(w - e, w + e, abs(d)); }\nfloat star(vec2 p, float r){ float a = atan(p.y, p.x), l = length(p), s = abs(mod(a + .5236, 1.0472) - .5236); vec2 q = l * vec2(cos(s), sin(s)); return max(ln(q.y, .035 * r) * step(q.x, r), max(ln(q.x - q.y * 1.2 - r * .55, .05 * r), ln(q.x - q.y * 1.2 - r * .8, .045 * r)) * step(q.y, r * .26)); }\nvoid main() { float gd = 0., hg = 0.;").replace("#include <color_fragment>", "#include <color_fragment>\n" + (o.body || "") + "\n" + (o.hgt || "")).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .34, gd);" + (o.ro || "")).replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .85, gd);").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n normal = bmp(normal, hg);").replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );", (o.out || "") + "\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );"); }; m.customProgramCacheKey = () => JSON.stringify(o); m.extensions = { derivatives: true }; return m; };
  // бархат: ворс светлеет по краям, поверх вышивка золотой нитью
  const VEL = "hg += (ns(vO * 70.) * .5 + ns(vO * 150.) * .5) * .004 + gd * (.012 + .004 * sin((vO.x + vO.y) * 260.)); diffuseColor.rgb *= .82 + .36 * ns(vO * 9.);", VELO = "{ float nv = 1. - abs(dot(normalize(vViewPosition), normal)); outgoingLight += (1. - gd) * diffuseColor.rgb * (pow(nv, 2.2) * 1.5) * (.35 + ns(vO * 40.) * .5); }";
  function hairMat(T, o, U) {
    const m = new T.MeshStandardMaterial({ color: o.color, roughness: .8, side: T.DoubleSide });
    m.onBeforeCompile = s => { s.uniforms.uH = U.uH; s.uniforms.uT = U.uT; s.uniforms.uW = { value: o.thick || 1 };
      s.vertexShader = "attribute vec3 aT; attribute vec4 aS; uniform float uH, uT, uW; varying vec3 vT; varying vec4 vS;\n" + s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position; transformed.x += sin(uT * 1.3 + position.y * 2.) * .008 * aS.z; transformed.z += sin(uT * 1.7 + position.y * 3. + position.x) * .006 * aS.z;").replace("#include <project_vertex>", "vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vT = normalize((modelViewMatrix * vec4(aT, 0.)).xyz + vec3(1e-5)); vS = aS; { vec3 sd = cross(vT, normalize(mvPosition.xyz)); sd /= max(length(sd), .05); float px = -mvPosition.z * 2. / (projectionMatrix[1][1] * uH); mvPosition.xyz += sd * aS.x * max(aS.y * uW * (1. - .85 * aS.z * aS.z), px * .42); } gl_Position = projectionMatrix * mvPosition;");
      s.fragmentShader = "varying vec3 vT; varying vec4 vS;\n" + s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb *= vS.w * mix(vec3(" + (o.root || ".40,.37,.37") + "), vec3(1.), smoothstep(0., " + (o.rk || ".6") + ", vS.z));").replace("#include <normal_fragment_begin>", "float faceDirection = 1.; vec3 vd = normalize(vViewPosition); vec3 normal = normalize(normalize(vNormal) + .55 * (vd - vT * dot(vd, vT))); vec3 geometryNormal = normal;").replace("gl_FragColor = vec4( outgoingLight, diffuseColor.a );", "#if NUM_DIR_LIGHTS > 0\n{ float lit = min(1., dot(reflectedLight.directDiffuse, vec3(.8))); vec3 hv = normalize(directionalLights[0].direction + vd); float th = dot(vT, hv); outgoingLight += vec3(1., .96, .9) * pow(sqrt(max(0., 1. - th * th)), 70.) * .26 * lit * smoothstep(.1, .5, vS.z); }\n#endif\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );"); };
    m.customProgramCacheKey = () => "hair" + (o.root || "") + (o.rk || ""); return m;
  }

  // тёплая комната с окном и камином: от неё блики в глазах, на золоте и на коже
  function env(T, R) {
    const s = new T.Scene(), bx = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).convertSRGBToLinear().multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(.13, .085, .06), side: T.BackSide }))); bx(6, 7, -7, 5, 8, 0xffe9cf, 7); bx(3, 6, 10, 2, 1, 0x9cc4ff, 3); bx(5, 3, 7, -5, 7, 0xff8a3a, 3); bx(12, 12, 0, 12, 0, 0xffe2c0, .6);
    const g = new T.PMREMGenerator(R), t = g.fromScene(s, .02).texture; g.dispose(); return t;
  }

  window.DED = { env, make: function (T, opt) {
    opt = opt || {}; sd = 7; const Q = opt.lite ? .5 : 1, TH = opt.lite ? 1.45 : 1, U = { uH: { value: opt.h || 900 }, uT: { value: 0 } }, EN = opt.renderer ? env(T, opt.renderer) : null;
    const col = h => new T.Color(h).convertSRGBToLinear(), root = new T.Group(), head = new T.Group(), body = new T.Group(); root.add(body, head);
    const std = (r, o) => new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: r, envMap: EN, envMapIntensity: .75 }, o || {})), add = (p, g, m, sh) => { const o = new T.Mesh(g, m); o.castShadow = sh !== false; o.receiveShadow = true; p.add(o); return o; };
    const under = (r, g, b) => c => c.setRGB(r, g, b), UN = std(1), one = (r, g, b) => (c, x, y, z) => { const k = .8 + .2 * lump(x, y, z, 6); c.setRGB(r * k, g * k, b * k); };
    const HA = hairMat(T, { color: col(0xdedcd8), thick: TH }, U), FU = hairMat(T, { color: col(0xd6d4d2), root: ".26,.25,.28", rk: ".95", thick: TH }, U), BRM = hairMat(T, { color: col(0xc6c0b8), root: ".45,.36,.32", thick: TH }, U); [HA, FU, BRM].forEach(m => { m.envMap = EN; m.envMapIntensity = .55; });
    const str = (p, g, f, o, m) => { o.tufts = Math.round(o.tufts * Q); const h = new T.Mesh(grow(T, g, f, o), m); h.receiveShadow = true; h.frustumCulled = false; p.add(h); return h; };
    // кожа
    const S0 = col(0xc8957a), S1 = col(0xb5463a), S2 = col(0xa0604e), LP = col(0xb0483f), DK = col(0x5a2018);
    const SKB = "float mo = ns(vO * 5.) * .6 + ns(vO * 13.) * .4; diffuseColor.rgb *= mix(vec3(1.06, .96, .92), vec3(.95, 1.02, 1.03), mo); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.78, .55, .45), smoothstep(.66, .92, ns(vO * 15. + 4.)) * .16);", SKH = "{ float po = ns(vO * 62.), p2 = ns(vO * 120.); hg += -pow(po, 4.) * .0026 + p2 * .0007 + ns(vec3(vO.x * 12., vO.y * 44., vO.z * 12.)) * .0016 + ns(vO * 17.) * .0022; }", SKO = "\n#if NUM_DIR_LIGHTS > 0\n{ float nl = dot(normal, directionalLights[0].direction); outgoingLight += diffuseColor.rgb * vec3(1., .22, .12) * exp(-nl * nl * 9.) * .3; float nv = 1. - max(0., dot(normalize(vViewPosition), normal)); outgoingLight += vec3(1., .72, .6) * pow(nv, 4.) * .10; }\n#endif\n";
    const skin = mat(std(.5), { body: SKB, hgt: SKH, ro: "roughnessFactor = .42 + .22 * ns(vO * 30.);", out: SKO });
    const skc = (c, x, y, z) => { const a = Math.abs(x), b = Math.exp(-((a - .46) ** 2 + (y + .1) ** 2) / .05) * ss(.3, .6, z), n = Math.exp(-(x * x + (y + .08) ** 2) / .03) * ss(.85, 1.02, z), e = Math.exp(-((a - EX) ** 2 * 1.2 + (y - .16) ** 2 * 2.4) / .022) * ss(.4, .7, z), l = ss(.06, .02, Math.abs(y + .64 - 1.5 * x * x)) * ss(.42, .32, a) * ss(.5, .7, z), i = (a < .42 && y < up(x) + .015 && y > dn(x) - .01 && z < .82 && z > .4) ? 1 : 0, ea = ss(.82, .88, a); c.copy(S0).lerp(S1, cl(b * .55 + n * .62 + ea * .4, 0, 1)).lerp(S2, e * .22).lerp(LP, l * .8).lerp(DK, i * .9); };
    add(head, net(T, face, [-1.0, -1.2, -1.1], [1.0, 1.0, 1.25], opt.lite ? .024 : .019, skc), skin);
    // борода, усы, брови, волосы
    const gB = net(T, beard, [-1.1, -3.1, -.35], [1.1, .3, 1.4], .05, one(.42, .40, .39)), bd = new T.Group(); head.add(bd); add(bd, gB, UN);
    str(bd, gB, beard, { tufts: 1700, per: 15, spread: .05, len: .8, lk: p => mix(.62, 1.1, ss(-.4, -1.5, p[1])), segs: 9, w: .0056, ao: p => (.62 + .38 * ss(-.05, .055, wave(p[0], p[1], p[2]))) * mix(.72, 1, ss(-.55, -.95, p[1]) + ss(.35, .7, Math.abs(p[0]))), lift: .06, conv: .3, puff: .05, friz: .035, ok: (p, n) => n[2] > -.35 && !(Math.abs(p[0]) < .4 && p[1] > -.62), flow: (p, n, s, ph, tw) => [-p[0] * .22 + .55 * Math.sin(p[1] * 4.2 + ph) * s + tw * .15, -1, .12 + .3 * Math.cos(p[1] * 4 + ph) * s] }, HA);
    const mu = new T.Group(), gM0 = net(T, mous, [-.85, -.5, .45], [.85, .0, 1.25], .03, one(.5, .48, .46)); head.add(mu); add(mu, gM0, UN);
    str(mu, gM0, mous, { tufts: 460, per: 14, spread: .03, len: .36, segs: 7, w: .0052, lift: .03, conv: .3, puff: .025, friz: .014, flow: (p, n, s) => { const k = Math.sign(p[0]) || 1, a = Math.abs(p[0]); return [k * 1, -.45 + 1.5 * ss(.3, .62, a) - .15 * s, -.45 * ss(.15, .45, a) - .1]; } }, HA);
    const br = new T.Group(), gBr = net(T, brows, [-.7, .2, .55], [.7, .62, 1.1], .022, one(.5, .42, .38)); head.add(br); 
    str(br, gBr, brows, { tufts: 260, per: 9, spread: .02, len: .2, segs: 5, w: .0046, lift: .035, conv: .4, puff: .035, friz: .014, ok: (p, n) => n[2] > -.1, flow: (p, n, s) => { const k = Math.sign(p[0]) || 1, a = Math.abs(p[0]); return [k, .7 - a * 2.1 + s * .1, .25 - a * .5]; } }, BRM);
    const gH = net(T, hair, [-1.05, -1.0, -1.15], [1.05, .75, .4], .06, one(.4, .38, .37)); add(head, gH, UN); str(head, gH, hair, { tufts: 520, per: 14, spread: .05, len: .75, segs: 8, w: .006, lift: .05, conv: .3, puff: .04, friz: .03, ok: (p, n) => p[1] < .66 && n[2] > -.8, flow: (p, n, s, ph) => [Math.sign(p[0]) * .12 + .35 * Math.sin(p[1] * 5 + ph) * s, -1, -.15] }, HA);
    // мех
    const FL = (q, n, s, ph, tw) => { const c = 1 - s * .75; return [n[0] * c + .8 * Math.sin(ph) * (.35 + s), n[1] * c + .45 * Math.cos(ph) - .55 - .5 * s, n[2] * c + .3 * tw]; };
    const fur = (p, g, f, k, len) => { add(p, g, UN); return str(p, g, f, { tufts: k, per: 16, spread: .05, len: len || .17, segs: 4, w: .0046, lift: null, conv: .62, puff: .03, friz: .022, ao: q => .72 + .28 * ss(-.3, .5, lump(q[0], q[1], q[2], 9)), flow: FL }, FU); };
    add(head, net(T, hat, [-1.1, .4, -1.2], [1.1, 1.95, 1.0], .045, (c, x, y) => c.copy(col(0x380307)).lerp(col(0x7d0912), ss(.62, 1.1, y))), mat(std(.78), { body: "{ float an = atan(vO.x, vO.z + .1) * 8. / 6.2832, k = fract(an + .5) - .5; vec2 u = vec2(k * .72, vO.y - 1.2); float dm = abs(u.x) + abs(u.y); gd = max(star(u, .19), max(ln(dm - .31, .014), ln(vO.y - 1.56, .014))) * smoothstep(.85, .9, vO.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .60, .20), gd); }", hgt: VEL, out: VELO }));
    fur(head, net(T, hatFur, [-1.25, .4, -1.3], [1.25, 1.05, 1.15], .06, one(.22, .21, .235)), hatFur, 2300);
    // рот: темнота, зубы, язык
    const flat = (h, r) => new T.MeshStandardMaterial({ color: col(h), roughness: r, envMap: EN, envMapIntensity: .5 }), jaw = new T.Group(); head.add(jaw);
    const cave = new T.Mesh(new T.SphereGeometry(1, 28, 20), new T.MeshStandardMaterial({ color: col(0x2a0a0c), roughness: .9, side: T.BackSide })); cave.scale.set(.46, .34, .4); cave.position.set(0, -.46, .5); head.add(cave); const tong = new T.Mesh(new T.SphereGeometry(1, 24, 16), mat(flat(0xb04a48, .35), { hgt: "hg += ns(vO * 9.) * .012;" })); tong.scale.set(.2, .075, .26); tong.position.set(0, -.575, .57); jaw.add(tong);
    const TW = .07, teeth = (x, y, z) => { const i = Math.floor(x / TW), c = (i + .5) * TW, n = Math.abs(i + .5), hh = n < 1 ? .082 : n < 2 ? .075 : n < 3 ? .078 : .068, tz = .80 - .7 * x * x, X = (x - c) / (TW * .5), Y = (y + .395 - .28 * x * x) / hh, Z = (z - tz) / .055; if (Math.abs(i + .5) > 5) return .1; return (Math.pow(Math.pow(Math.abs(X), 4) + Math.pow(Math.abs(Y), 3.4) + Math.pow(Math.abs(Z), 2.4), .3) - 1) * .036; };
    add(head, net(T, teeth, [-.4, -.56, .5], [.4, -.27, .9], .0105, (c, x, y) => { c.copy(col(0xefe6d2)).lerp(col(0xd9b9a0), ss(-.40, -.34, y) * .6); }), std(.2, { envMapIntensity: .55 }), false);
    // глаза: радужка с волокнами, тёмный ободок, прожилки, влажный блеск
    const eyeM = () => mat(new T.MeshStandardMaterial({ color: 0xffffff, roughness: .06, envMap: EN, envMapIntensity: .9 }), { body: "{ vec3 q = normalize(vO); float r = acos(clamp(q.z, -1., 1.)), a = atan(q.y, q.x); vec3 scl = vec3(.92, .89, .86); scl = mix(scl, vec3(.74, .42, .36), smoothstep(.72, 1.25, r) * .55); float ve = ns(vec3(a * 9., r * 5., 1.)); scl = mix(scl, vec3(.62, .16, .12), smoothstep(.03, .0, abs(ve - .5)) * smoothstep(.62, 1., r) * .35); float fb = ns(vec3(cos(a) * 16., sin(a) * 16., r * 3.)) * .6 + ns(vec3(cos(a) * 38., sin(a) * 38., r * 6.)) * .4; vec3 ir = mix(vec3(.03, .15, .34), vec3(.20, .46, .72), smoothstep(.25, .8, fb)); ir = mix(ir, vec3(.42, .36, .22), smoothstep(.31, .2, r) * .55); ir *= mix(1., .16, smoothstep(.41, .51, r)); vec3 c = mix(ir, scl, smoothstep(.485, .55, r)); c *= mix(1., .012, 1. - smoothstep(.175, .20, r)); c *= mix(1., .62, smoothstep(.0, .065, vO.y)); diffuseColor.rgb = c; }" });
    const lidM = mat(new T.MeshStandardMaterial({ color: col(0xc98468), roughness: .5, side: T.DoubleSide, envMap: EN, envMapIntensity: .6 }), { body: SKB, hgt: SKH });
    const eyes = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * EX, EY, EZ); head.add(g); const b = new T.Mesh(new T.SphereGeometry(ER - .006, 48, 32), eyeM()); b.receiveShadow = true; g.add(b); const lid = () => { const o = new T.Mesh(new T.SphereGeometry(ER, 32, 16, 0, 6.2832, 0, Math.PI / 2), lidM); g.add(o); return o; };
      const wet = new T.Mesh(new T.SphereGeometry(.0085, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.55, 1.45) })); wet.scale.z = .3; wet.position.set(-.034, .03, .124); g.add(wet); return { g, b, up: lid(), dn: lid() }; });
    // тело
    const R0 = col(0x40040a), R1 = col(0x7d0912), rc = (c, x, y, z, nx, ny, nz) => c.copy(R0).lerp(R1, cl(.65 + ny * .4 + nz * .3, 0, 1));
    add(body, net(T, coat, [-2.1, -4.3, -1.5], [2.1, -1.35, 1.35], .075, rc), mat(std(.8), { body: "{ float v = fract(vO.y * 1.25) - .5; vec2 u = vec2(abs(vO.x) - .72, v / 1.25); float dm = abs(u.x) * 1.15 + abs(u.y); gd = max(max(star(u, .2), ln(dm - .33, .016)), max(max(ln(abs(vO.x) - .36, .014), ln(abs(vO.x) - .40, .006)), max(ln(abs(vO.x) - 1.08, .014), ln(abs(vO.x) - 1.04, .006)))) * smoothstep(.15, .4, vON.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .60, .20), gd); }", hgt: VEL, out: VELO }));
    fur(body, net(T, collar, [-1.5, -2.2, -1.4], [1.5, -1.05, 1.2], .07, one(.22, .21, .235)), collar, 2100, .2); fur(body, net(T, placket, [-.4, -4.3, .1], [.4, -1.6, 1.4], .06, one(.22, .21, .235)), placket, 700, .16);
    const gS = net(T, sleeve, [-.75, -1.95, -.7], [1.1, .7, 2.0], .055, rc), gC = net(T, cuff, [-.85, -1.95, 1.15], [.5, -.65, 2.0], .05, one(.22, .21, .235)), gM = net(T, mitt, [-.75, -1.7, 1.45], [.35, -.95, 2.6], .032, c => c.copy(col(0x12573c))), gF = grow(T, gC, cuff, { tufts: Math.round(1200 * Q), per: 14, spread: .05, len: .16, segs: 4, w: .0046, lift: null, conv: .62, puff: .03, friz: .022, ao: q => .72 + .28 * ss(-.3, .5, lump(q[0], q[1], q[2], 9)), flow: FL });
    const slM = mat(std(.8), { hgt: VEL, out: VELO }), miM = mat(std(.95), { body: "vec2 u = vec2(vO.x + .28, vO.z - 2.02); float wd = max(star(u, .19), max(ln(vO.z - 1.79, .02), ln(vO.z - 1.74, .012))) * step(0., vON.y + .2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82, .78, .68), wd);", hgt: "{ vec2 k = vec2(vO.x + vO.y * .6, vO.z) * vec2(21., 26.); float sx = abs(fract(k.x) - .5) * 2.; float st = abs(fract(k.y + sx * .55) - .5) * 2.; hg += (.022 * sqrt(max(0., 1. - st * st)) * smoothstep(0., .25, sx) + ns(vO * 90.) * .006); diffuseColor.rgb *= .5 + .6 * smoothstep(0., .3, sx) * (1. - st * .45); }" });
    const arms = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * 1.32, -2.0, -.1); g.scale.x = s; body.add(g); [[gS, slM], [gC, UN], [gM, miM]].forEach(q => add(g, q[0], q[1])); const h = add(g, gF, FU, false); h.frustumCulled = false; return g; });

    // ---------- жизнь ----------
    const A = { lx: 0, ly: 0, tx: 0, ty: 0, bl: 2, la: 0, nod: 0, wv: 0, mood: 0, m: 0 };
    return { root, head, arms, size: h => { U.uH.value = h; }, laugh: k => { A.la = k || 1.6; }, nod: () => { A.nod = .9; }, wave: () => { A.wv = 2; }, look: (x, y) => { A.tx = cl(x, -1, 1); A.ty = cl(y, -1, 1); }, mood: k => { A.mood = k; },
      tick: function (dt, t) { U.uT.value = t;
        A.lx += (A.tx - A.lx) * Math.min(1, dt * 5); A.ly += (A.ty - A.ly) * Math.min(1, dt * 5); A.la = Math.max(0, A.la - dt); A.nod = Math.max(0, A.nod - dt); A.wv = Math.max(0, A.wv - dt); A.m += (A.mood - A.m) * Math.min(1, dt * 4); A.bl -= dt; if (A.bl < -.16) A.bl = 1.8 + Math.random() * 3.2;
        const L = Math.min(1, A.la * 2.5), sh = Math.sin(t * 22) * L, br0 = Math.sin(t * 1.6), n = A.nod > 0 ? Math.sin((.9 - A.nod) * 10.5) * .16 : 0;
        head.position.y = br0 * .018 + Math.abs(sh) * .045; head.rotation.set(-A.ly * .16 + n - L * .13 + Math.sin(t * .7) * .015 - A.m * .07, A.lx * .34 + Math.sin(t * .5) * .03, Math.sin(t * .43) * .025 - A.lx * .05 + sh * .012);
        body.scale.set(1 + br0 * .006, 1 + br0 * .01, 1 + br0 * .012 + Math.abs(sh) * .02); body.position.y = Math.abs(sh) * .03; bd.rotation.x = sh * .018 + Math.sin(t * 1.1) * .008; mu.position.y = L * .012 + sh * .006; br.position.y = L * .03 + A.m * .035 + (A.nod > 0 ? .02 : 0); jaw.position.y = -Math.abs(sh) * .02;
        const b = A.bl < 0 ? Math.sin(cl(-A.bl / .16, 0, 1) * Math.PI) : 0, sq = L * .55; eyes.forEach(e => { e.b.rotation.set(-A.ly * .26 - .02, A.lx * .36, 0); e.up.rotation.x = mix(-.62 + sq * .32, .12, b); e.dn.rotation.x = Math.PI + mix(.42 - sq * .2, .1, b); });
        const w = A.wv > 0 ? ss(0, .35, A.wv) * ss(2, 1.65, A.wv) : 0; arms[1].rotation.set(-w * 1.75, w * .2, w * (.75 + Math.sin(t * 11) * .28)); arms[0].rotation.set(sh * .02, 0, 0);
      } };
  } };
})();
