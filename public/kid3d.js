/* Реалистичная одежда пацана из Нитро-Колы: цельное худи, джинсы и кеды.
   Форма задана функцией расстояния (SDF) со складками ткани и один раз при загрузке превращается в сетку.
   KID.dress(THREE, c, opts) надевает её на скелет персонажа из hero3d.js (c.torso, c.armL, c.legL и т.д.). */
(function () {
  "use strict";
  const cl = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
  const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const ell = (x, y, z, a, b, c) => { const k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-9 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1; };
  // таблица сечений: линейно по высоте со сглаживанием
  const loft = T => y => { if (y <= T[0][0]) return T[0]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const a = T[i - 1], b = T[i], k = ss(0, 1, (y - a[0]) / (b[0] - a[0])) * .6 + (y - a[0]) / (b[0] - a[0]) * .4; return a.map((v, j) => mix(v, b[j], k)); } return T[T.length - 1]; };

  // ---------- складка: мягкий гребень вдоль ломаной с ложбинкой рядом ----------
  function strokes(L) {
    const S = L.map(q => { const P = [], n = 7; for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t; P.push([q.p[0][0] * a + q.p[1][0] * b + q.p[2][0] * c, q.p[0][1] * a + q.p[1][1] * b + q.p[2][1] * c]); } const m = q.w * 4, xs = P.map(r => r[0]), ys = P.map(r => r[1]); return { P, w: q.w, a: q.a, x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, y0: Math.min(...ys) - m, y1: Math.max(...ys) + m }; });
    return (u, v) => {
      let r = 0; for (let i = 0; i < S.length; i++) {
        const s = S[i]; if (u < s.x0 || u > s.x1 || v < s.y0 || v > s.y1) continue; let bd = 1e9, bs = 1, bt = 0; const P = s.P, n = P.length - 1;
        for (let j = 0; j < n; j++) { const ax = P[j][0], ay = P[j][1], dx = P[j + 1][0] - ax, dy = P[j + 1][1] - ay, t = cl(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1), ex = u - ax - dx * t, ey = v - ay - dy * t, d = ex * ex + ey * ey; if (d < bd) { bd = d; bs = dx * ey - dy * ex > 0 ? 1 : -1; bt = (j + t) / n; } }
        const d = Math.sqrt(bd) * bs / s.w, e = Math.sin(Math.min(1, bt * 1.04) * Math.PI), k = s.a * Math.sqrt(Math.max(0, e)); r += k * (Math.exp(-d * d) - .55 * Math.exp(-(d - 1.7) * (d - 1.7)) - .25 * Math.exp(-(d + 1.7) * (d + 1.7)));
      } return r;
    };
  }

  // ---------- сетка по функции расстояния ----------
  function net(f, b0, b1, h) {
    const nx = Math.ceil((b1[0] - b0[0]) / h) + 1, ny = Math.ceil((b1[1] - b0[1]) / h) + 1, nz = Math.ceil((b1[2] - b0[2]) / h) + 1, V = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), B = 5, R = B * h * .5 * 1.7321 * 1.6;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const m = f(b0[0] + (i + B / 2) * h, b0[1] + (j + B / 2) * h, b0[2] + (k + B / 2) * h), far = Math.abs(m) > R; for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[id(a, b, c)] = far ? m : f(b0[0] + a * h, b0[1] + b * h, b0[2] + c * h);
    }
    const pos = [], idx = [], cell = new Int32Array(nx * ny * nz).fill(-1), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], q = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let s = 0; for (let c = 0; c < 8; c++) { q[c] = V[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (q[c] < 0) s |= 1 << c; } if (s === 0 || s === 255) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) { if ((q[a] < 0) === (q[b] < 0)) continue; const t = q[a] / (q[a] - q[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); n++; }
      cell[id(i, j, k)] = pos.length / 3; pos.push(b0[0] + (i + x / n) * h, b0[1] + (j + y / n) * h, b0[2] + (k + z / n) * h);
    }
    const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const v = V[id(i, j, k)] < 0; if (v !== V[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], v);
      if (v !== V[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], v); if (v !== V[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], v);
    }
    return { pos, idx };
  }
  const grad = (f, x, y, z, e) => { const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l, l / (2 * e)]; };

  // ---------- геометрия из сетки: нормали, затенение складок, развёртка, привязка к костям, цвет ----------
  function geo(T, f, m, o) {
    const n0 = m.pos.length / 3, P = m.pos, N = [], C = [], U = [], SI = [], SW = [], reg = [];
    for (let i = 0; i < n0; i++) {
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let q = 0; q < 2; q++) { const g = grad(f, x, y, z, .004), d = cl(f(x, y, z) / Math.max(.5, g[3]), -.012, .012); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      const g = grad(f, x, y, z, .0035); N.push(g[0], g[1], g[2]); let ao = 0; for (const [d, w] of [[.018, .34], [.045, .3], [.1, .22], [.18, .14]]) ao += w * cl(1 - f(x + g[0] * d, y + g[1] * d, z + g[2] * d) / d, 0, 1); ao = 1 - cl(ao * 1.15, 0, .82);
      const c = o.color(x, y, z, g); C.push(c[0] * ao, c[1] * ao, c[2] * ao); const u = o.uv(x, y, z, g); U.push(u[0], u[1]); reg.push(o.region ? o.region(x, y, z) : 0); const w = o.skin(x, y, z); let s = 0; for (let k = 0; k < 4; k++) s += w[k * 2 + 1] || 0; for (let k = 0; k < 4; k++) { SI.push(w[k * 2] || 0); SW.push((w[k * 2 + 1] || 0) / s); }
    }
    // шов развёртки: треугольники через разрыв получают свои копии вершин
    const I = m.idx, G = [[], []], per = o.period || 1e9, cp = {}; for (let i = 0; i < I.length; i += 3) {
      const t = [I[i], I[i + 1], I[i + 2]], us = t.map(v => U[v * 2]), mx = Math.max(...us); if (mx - Math.min(...us) > (o.per ? o.per(t[0], U) : per) * .5) for (let k = 0; k < 3; k++) if (mx - us[k] > per * .5) { let c = cp[t[k]]; if (c === undefined) { const v = t[k]; c = cp[v] = P.length / 3; P.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); N.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); C.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2]); U.push(U[v * 2] + per, U[v * 2 + 1]); for (let e = 0; e < 4; e++) { SI.push(SI[v * 4 + e]); SW.push(SW[v * 4 + e]); } reg.push(reg[v]); } t[k] = c; }
      G[reg[I[i]] + reg[I[i + 1]] + reg[I[i + 2]] > 1 ? 1 : 0].push(...t);
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setAttribute("skinIndex", new T.Uint16BufferAttribute(SI, 4)); g.setAttribute("skinWeight", new T.Float32BufferAttribute(SW, 4));
    g.setIndex(G[0].concat(G[1])); g.addGroup(0, G[0].length, 0); if (G[1].length) g.addGroup(G[0].length, G[1].length, 1); return g;
  }

  // ---------- ткани ----------
  function cloth(T, n, draw, srgb) { const c = document.createElement("canvas"); c.width = c.height = n; draw(c.getContext("2d"), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; }
  function bump(T, n, H, k) { return cloth(T, n, x => { const im = x.createImageData(n, n), d = im.data; for (let y = 0; y < n; y++) for (let q = 0; q < n; q++) { const dx = (H(q + 1, y) - H(q - 1, y)) * k, dy = (H(q, y + 1) - H(q, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * n + q) * 4; d[i] = 127.5 - dx / l * 127; d[i + 1] = 127.5 + dy / l * 127; d[i + 2] = 127.5 + 127 / l; d[i + 3] = 255; } x.putImageData(im, 0, 0); }); }

  function dress(T, c, o) {
    o = o || {}; const h = o.coarse ? .021 : .0145, r = rng(o.seed || 77), AA = .56, LA = .1, S0 = [.262, 1.92, -.01], sa = Math.sin(AA), ca = Math.cos(AA), sl = Math.sin(LA), cL = Math.cos(LA), UA = .4, FA = .262, HX = .118, HY = 1.22, KN = .585;
    // ===== худи =====
    const TB = loft([[1.13, .25, .182, 0], [1.225, .254, .186, .002], [1.262, .278, .212, .006], [1.34, .286, .212, .012], [1.5, .27, .19, .01], [1.65, .276, .188, .004], [1.77, .29, .186, -.004], [1.86, .288, .17, -.012], [1.93, .262, .142, -.018], [1.975, .19, .118, -.02], [2.01, .135, .105, -.02], [2.05, .1, .1, -.02]]);
    const RS = loft([[-.1, .074], [0, .083], [.1, .094], [.16, .095], [.3, .087], [.4, .088], [.5, .083], [.575, .086], [.61, .08], [.625, .056], [.7, .053]]), TW = .272;
    const ts = [], as = [], add = (L, a, b, d, w, k) => L.push({ p: [a, b, d], w, a: k });
    [-1, 1].forEach(s => { [[.3, 1.76, .2, 1.68, .08, 1.63], [.31, 1.72, .22, 1.58, .1, 1.5], [.33, 1.68, .29, 1.52, .2, 1.4], [.27, 1.85, .16, 1.8, .06, 1.79], [.52, 1.74, .6, 1.62, .7, 1.56], [.5, 1.7, .56, 1.52, .64, 1.42], [.4, 1.62, .41, 1.5, .38, 1.38]].forEach(q => add(ts, [s * q[0], q[1]], [s * q[2], q[3]], [s * q[4], q[5]], .02 + r() * .012, .0085 + r() * .005)); });
    for (let i = 0; i < 15; i++) { const u = (i / 15 * 2 - 1) * .85 + r() * .05, v = 1.285 + r() * .085, L = .07 + r() * .09, t = (r() - .5) * .07; add(ts, [u - L, v - t], [u, v + .012 + r() * .02], [u + L, v + t], .012 + r() * .009, .0065 + r() * .006); }
    for (let i = 0; i < 6; i++) { const u = (r() * 2 - 1) * .8, v = 1.44 + r() * .2, L = .1 + r() * .1; add(ts, [u - L, v + .05], [u, v], [u + L, v - .04 - r() * .05], .022, .0045); }
    // рукав: сжатие спереди у локтя, гармошка у манжеты, скрутка выше
    for (let i = 0; i < 7; i++) { const v = .27 + i * .04 + r() * .012, w = .07 + r() * .06; add(as, [.135 - w, v + (r() - .5) * .04], [.135, v - .014], [.135 + w, v + (r() - .5) * .04], .011 + r() * .005, .009 + r() * .005); }
    for (let i = 0; i < 9; i++) { const v = .5 + i * .0135 + r() * .008, u = (r() * 2 - 1) * .26, w = .08 + r() * .1; add(as, [u - w, v], [u, v + .012 * (r() - .5) * 2], [u + w, v + (r() - .5) * .02], .0085, .0075 + r() * .005); }
    for (let i = 0; i < 6; i++) { const u = (r() * 2 - 1) * .24, v = .04 + r() * .2; add(as, [u - .06, v - .06], [u, v], [u + .05, v + .11], .017, .006 + r() * .004); }
    const wrap = (F, P) => (u, v) => F(u, v) + F(u > 0 ? u - P : u + P, v), FT = wrap(strokes(ts), 6.28318 * TW), FS = wrap(strokes(as), 6.28318 * .088);
    // координаты рукава: вдоль руки и вокруг неё (0 — снаружи, +пи/2 — спереди)
    const arm = (x, y, z) => { const ax = Math.abs(x) - S0[0], ay = y - S0[1], az = z - S0[2]; return [ax * sa - ay * ca, ax * ca + ay * sa, az]; };
    const dTorso = (x, y, z) => { const q = TB(y), rx = q[1], rz = q[2], X = Math.abs(x) / rx, Z = Math.abs(z - q[3]) / rz, e = 2.35, k = Math.pow(Math.pow(X, e) + Math.pow(Z, e), 1 / e), d = (k - 1) * Math.min(rx, rz) * mix(1, Math.max(rx, rz) / Math.min(rx, rz), X / (X + Z + 1e-6) * .8); return smax(d, smax(1.135 - y, y - 2.03, .02), .025); };
    const dArm = (t, a, b) => { const q = RS(t)[1], d = Math.hypot(a, b) - q; return t < 0 ? Math.hypot(Math.max(0, -t * .8), Math.max(0, d + q)) - q : smax(d, t - UA - FA, .012); };
    const neck = (x, y, z) => { const k = cl((y - 1.9) / .3, 0, 1); return Math.hypot(x, (z + .022 - k * .02)) - .083 - Math.max(0, y - 2.02) * .35; };
    const hood = (x, y, z) => { // капюшон лежит на спине, край обхватывает шею и сходится спереди
      const a = Math.atan2(x, z + .02), fr = Math.cos(a), yc = 2.005 - fr * .045 + Math.max(0, -fr) * .025, R = .118 + Math.max(0, -fr) * .028, q = Math.hypot(x, z + .02) - R, tube = Math.hypot(q * 1.1, (y - yc) * .78) - (.031 + Math.max(0, -fr) * .012), X = x * (1 + Math.max(0, 1.97 - y) * 1.5), zb = z + .185 + .03 * Math.cos(x * 9), bag = ell(X, y - 1.89, zb, .205, .215, .058), cav = ell(x, y - 2.075, z + .175, .14, .2, .034), cr = .012 * Math.exp(-Math.pow((Math.abs(x) - .035 - (1.95 - y) * .25) / .014, 2)) + .009 * Math.exp(-Math.pow((y - 1.83 + x * x * 3.5) / .016, 2)) + .008 * Math.exp(-Math.pow((y - 1.905 + x * x * 5) / .014, 2)); return smin(tube, smax(bag + cr, -cav, .02), .035);
    };
    const pocket = (x, y) => { const ax = Math.abs(x), w = y > 1.42 ? .098 : .098 + (1.42 - y) * .52, k = smax(ax - Math.min(.165, w), smax(y - 1.485, 1.285 - y, .004), .004); return 1 - ss(-.007, .002, k); };
    const fine = o.coarse ? 0 : 1;
    const fHood = (x, y, z) => {
      const A = arm(x, y, z), t = A[0], dT = dTorso(x, y, z), dA = dArm(t, A[1], A[2]); let d = smin(dT, dA, .06); const near = Math.abs(d) < .06;
      if (near) { const kA = ss(-.03, .05, dT - dA) * ss(-.05, .06, t); if (kA < 1 && y > 1.24) { const u = Math.atan2(x, z) * TW; d -= (1 - kA) * FT(u, y) * ss(1.24, 1.29, y); if (z > 0) d -= pocket(x, y) * .011 * (1 - kA); } if (kA > 0) { const u = Math.atan2(A[2], A[1]) * .088 * 1.0; d -= kA * FS(x < 0 ? u + .004 : u, t + (x < 0 ? .008 : 0)) * (1 - ss(UA + FA - .055, UA + FA - .035, t)); }
        // шов плеча и резинка
        d += .004 * Math.exp(-Math.pow((t - .015) / .007, 2)) * ss(-.02, .03, dT - dA + .05); }
      const H = hood(x, y, z); d = smin(d, H, .02); return smax(d, -neck(x, y, z), .012);
    };
    const skinH = (x, y, z) => { const A = arm(x, y, z), t = A[0], dT = dTorso(x, y, z), dA = dArm(t, A[1], A[2]), k = ss(-.05, .055, dT - dA) * ss(-.09, .1, t), w = ss(-.06, .06, t - UA), b = x < 0 ? 1 : 3; return [0, 1 - k, b, k * (1 - w), b + 1, k * w]; };
    const isArm = (x, y, z) => { const A = arm(x, y, z); return dTorso(x, y, z) - dArm(A[0], A[1], A[2]) > .004 && A[0] > 0; }, PER = 2;
    const gH = geo(T, fHood, net(fHood, [-.76, 1.1, -.36], [.76, 2.12, .3], h), { skin: skinH, period: PER, uv: (x, y, z) => { if (isArm(x, y, z)) { const A = arm(x, y, z); return [(Math.atan2(A[2], A[1]) / Math.PI * .5 + .5) * PER, A[0] * 3.6]; } return [(Math.atan2(x, z) / Math.PI * .5 + .5) * PER, y * 3.6]; }, region: (x, y, z) => { const A = arm(x, y, z); return y < 1.238 || (isArm(x, y, z) && A[0] > UA + FA - .042) ? 1 : 0; }, color: (x, y, z, g) => { const p = z > 0 && y < 1.5 && y > 1.27 ? 1 - .22 * Math.exp(-Math.pow((pocket(x, y) - .5) / .3, 2)) : 1, inn = neck(x, y, z) < .012 && y > 1.93 ? .62 : 1, w = 1 + .06 * Math.sin(x * 21 + y * 13) * Math.sin(z * 17 - y * 9); return [p * inn * w, p * inn * w, p * inn * w]; } });

    // ===== джинсы =====
    const LR = loft([[-.05, .128], [.05, .124], [.2, .107], [.42, .09], [.585, .087], [.75, .083], [.95, .08], [1.06, .083], [1.16, .084]]), js = [];
    for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1; add(js, [s * .26, .06 + i * .012], [s * .18, .1 + i * .02], [.02 * s, .1 + i * .035], .015, .006 + r() * .003); }
    for (let i = 0; i < 8; i++) { const v = .5 + i * .026, u = (i % 3 - 1) * .1 - .16, w = .07 + r() * .05; add(js, [u - w, v + .03 * (r() - .5)], [u, v + .012], [u + w, v - .02 * r()], .011, .0065 + r() * .004); }
    for (let i = 0; i < 12; i++) { const v = .93 + i * .0155 + r() * .006, u = (r() * 2 - 1) * .24, w = .08 + r() * .09; add(js, [u - w, v + .02 * (r() - .5)], [u, v + .014], [u + w, v + .02 * (r() - .5)], .0095, .008 + r() * .005); }
    for (let i = 0; i < 7; i++) { const u = (r() * 2 - 1) * .24, v = .2 + r() * .6; add(js, [u, v], [u + .02, v + .1], [u + .05 * (r() - .5), v + .2], .016, .004); }
    const FJ = wrap(strokes(js), .628318), leg = (x, y, z) => { const ax = Math.abs(x) - HX, ay = y - HY; return [ax * sl - ay * cL, ax * cL + ay * sl, z]; }, PB = loft([[.96, .2, .15, 0], [1.08, .228, .163, -.004], [1.16, .222, .156, -.002], [1.3, .2, .14, 0]]);
    const fJ = (x, y, z) => { const A = leg(x, y, z), t = A[0], R = LR(t)[1], zc = -.012 * ss(.6, 1, t), a = Math.atan2(A[2] - zc, A[1]); let dl = Math.hypot(A[1], A[2] - zc) - R; dl = t < 0 ? Math.hypot(Math.max(0, dl + R), t) - R : dl; if (Math.abs(dl) < .05) dl -= FJ((x < 0 ? a : a) * .1, t); dl = smax(dl, t - 1.135, .008); const q = PB(y), k = Math.hypot(x / q[1], (z - q[3]) / q[2]), dp = smax((k - 1) * q[2], smax(1.0 - y, y - 1.3, .02), .05); let d = smin(dl, dp, .05); return d; };
    const skinJ = (x, y, z) => { const t = leg(x, y, z)[0], k = ss(-.12, .1, t), w = ss(-.075, .075, t - KN), s = ss(-.05, .05, x), a = (1 - w) * k, b = w * k; return t < .16 && Math.abs(x) < .05 ? [5, 1 - k, 6, a * (1 - s), 8, a * s] : [5, 1 - k, x < 0 ? 6 : 8, a, x < 0 ? 7 : 9, b]; };
    const gJ = geo(T, fJ, net(fJ, [-.36, .03, -.24], [.36, 1.34, .24], h), { skin: skinJ, period: 1, uv: (x, y, z) => { const A = leg(x, y, z); return [Math.atan2(A[2], A[1]) / Math.PI * .5 + .5, 1 - A[0] / 1.2]; }, color: (x, y, z, g) => { const t = leg(x, y, z)[0], f = Math.max(0, g[2]) * (.5 * Math.exp(-Math.pow((t - .3) / .17, 2)) + .55 * Math.exp(-Math.pow((t - .6) / .1, 2))), k = 1 + f * .75 - ss(.98, 1.13, t) * .16; return [k * (1 + f * .1), k * (1 + f * .05), k]; } });

    // ===== кеды: правый, левый — зеркально =====
    const sole2 = (x, z) => smin(smin(Math.hypot(x, (z + .045) * .9) - .066, Math.hypot(x + .003, (z - .055) * .75) - .066, .05), Math.hypot(x + .008, z - .185) - .08, .06), sole = (x, y, z) => { const lift = Math.pow(Math.max(0, z - .15), 2) * 1.5, a = sole2(x, z) + .0045 * Math.exp(-Math.pow((y - lift - .03) / .006, 2)), b = Math.abs(y - lift - .024) - .024; return smax(a, b, .012); };
    const up = (x, y, z) => { const lift = Math.pow(Math.max(0, z - .15), 2) * 1.2; let d = smin(ell(x + .007, y - .052 - lift, z - .185, .077, .056, .082), ell(x + .003, y - .07, z - .07, .068, .078, .14), .045); d = smin(d, ell(x, y - .08, z + .045, .064, .1, .073), .04); const an = smax(Math.hypot(x * 1.02, (z + .035) * .86) - .066, y - .205 - z * .1, .012); d = smin(d, an, .035); d = smax(d, -(smax(Math.hypot(x, (z + .037) * .86) - .053, .1 - y, .01)), .008); return smax(d, .03 - y, .01); };
    const cap = (x, y, z) => ss(.193, .2, z + Math.abs(x) * .25), fS = (x, y, z) => { let u = up(x, y, z); if (Math.abs(u) < .03) { u -= .0035 * cap(x, y, z) + .003 * (1 - ss(-.004, .004, Math.abs(x) - .036)) * ss(.02, .035, z) * (1 - cap(x, y, z)); u -= .003 * (1 - ss(.022, .026, Math.abs(z + .105))) * ss(.05, .06, y); } return smin(u, sole(x, y, z), .004); };
    const RD = o.shoe || [.62, .035, .05], WH = [.86, .84, .8], colS = (x, y, z) => { const lift = Math.pow(Math.max(0, z - .15), 2) * 1.5; if (sole(x, y, z) < up(x, y, z)) { const k = Math.exp(-Math.pow((y - lift - .034) / .0055, 4)); return WH.map((v, i) => mix(y < .006 ? .3 : v, RD[i], k)); } if (cap(x, y, z) > .5) return WH; return Math.abs(x) < .034 && z > .025 && y > .08 ? RD.map(v => v * .8) : RD; };
    const mS = net(fS, [-.12, -.02, -.15], [.12, .25, .3], h * .55), gS = geo(T, fS, mS, { skin: () => [9, 1], period: 1e9, uv: (x, y, z, g) => Math.abs(g[0]) > .6 ? [z * 9, y * 9] : [x * 9, z * 9], color: colS });
    const surfY = (f, x, z, y0) => { let y = y0; for (let i = 0; i < 60; i++) { const d = f(x, y, z); if (d < .0008) break; y -= Math.max(.0008, d * .8); } return y; }, tubes = [], tube = (pts, rad, seg, bone, col) => tubes.push({ g: new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, rad, 6), bone, col });
    const sx = HX + sl * 1.15; const lace = []; for (let i = 0; i < 6; i++) { const z0 = .035 + i * .024; for (const s of [-1, 1]) { const P = []; for (let k = 0; k <= 6; k++) { const t = k / 6, x = s * mix(-.036, .036, t), z = z0 + t * .02; P.push([x, surfY(fS, x, z, .24) + .004 + Math.sin(t * Math.PI) * .002, z]); } lace.push(P); } }
    [[-.03, -.05], [.032, -.045]].forEach(q => { const P = []; for (let k = 0; k <= 8; k++) { const t = k / 8, a = t * Math.PI, x = q[0] * Math.sin(a) * 1.35, z = .035 - Math.sin(a * .5) * 0 + (.5 - Math.cos(a) * .5) * .02 + Math.sin(a) * .012; P.push([x, surfY(fS, x, z, .24) + .006 + Math.sin(a) * .01, z]); } lace.push(P); });

    // ===== шнурки худи =====
    const front = (x, y) => { let z = .34; for (let i = 0; i < 80; i++) { const d = fHood(x, y, z); if (d < .001) break; z -= Math.max(.001, d * .7); } return z; };
    [[-1, 1.7], [1, 1.665]].forEach(([s, y1]) => { const P = []; for (let k = 0; k <= 10; k++) { const t = k / 10, x = s * mix(.03, .062, Math.sqrt(t)) + Math.sin(t * 5 + s) * .0015, y = mix(1.965, y1, t); P.push([x, y, front(x, y) + .006]); } tube(P, .0046, 30, 0, [.9, .88, .84]); const e = P[P.length - 1], b = P[P.length - 2]; tube([[mix(e[0], b[0], .15), mix(e[1], b[1], .15), mix(e[2], b[2], .15)], e, [e[0], e[1] - .022, e[2] + .001]], .0056, 6, 0, [.55, .56, .6]); });

    // ===== материалы =====
    const n2 = (() => { const G = Array.from({ length: 4096 }, () => r()); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j), g = (a, b) => G[((b % 64 + 64) % 64) * 64 + (a % 64 + 64) % 64]; return mix(mix(g(i, j), g(i + 1, j), u), mix(g(i, j + 1), g(i + 1, j + 1), u), v); }; })();
    const tFl = cloth(T, 256, (x, n) => { x.fillStyle = "#d6d6d6"; x.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { const v = 170 + r() * 85 | 0; x.strokeStyle = `rgba(${v},${v},${v},.35)`; x.lineWidth = .8; const a = r() * n, b = r() * n, q = r() * 6.28; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * 5, b + Math.sin(q) * 3); x.stroke(); } }, true), nFl = bump(T, 256, (x, y) => (Math.sin(x * Math.PI / 4 + (y >> 2 & 1) * 3.14) * .25 + Math.sin(y * Math.PI / 2) * .18) + n2(x / 4, y / 4) * 1.1, .75), nRb = bump(T, 256, (x, y) => Math.pow(Math.abs(Math.sin(x * Math.PI / 16)), .7) * 3 + n2(x / 4, y / 4) * .5, .9);
    const lin = q => new T.Color(q).convertSRGBToLinear(), base = { vertexColors: true, skinning: true }, std = q => new T.MeshPhysicalMaterial(Object.assign({}, base, q));
    const mF = std({ color: lin(o.top || 0x1f7d72), map: tFl, normalMap: nFl, normalScale: new T.Vector2(.4, .4), roughness: .92, envMapIntensity: .55, sheen: lin(o.top || 0x1f7d72).multiplyScalar(.5).addScalar(.06) }), mR = std({ color: lin(o.top || 0x1f7d72).multiplyScalar(.8), map: tFl, normalMap: nRb, normalScale: new T.Vector2(1.1, 1.1), roughness: .95, envMapIntensity: .45 }); [tFl, nFl].forEach(t => t.repeat.set(3, 3)); nRb.repeat.set(2.5, 2.5);
    const tJ = cloth(T, 1024, (x, n) => { // джинса: диагональ, потёртости, боковые швы с двойной строчкой
      x.fillStyle = "#3f5a86"; x.fillRect(0, 0, n, n); for (let i = 0; i < 26000; i++) { const a = r() * n, b = r() * n, v = r(); x.strokeStyle = v < .5 ? "rgba(20,32,60,.32)" : "rgba(190,205,230,.17)"; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 5, b - 7); x.stroke(); } for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 60 + r() * 90), k = r() < .5; g.addColorStop(0, k ? "rgba(190,205,230,.09)" : "rgba(14,22,44,.13)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.save(); x.translate(r() * n, r() * n); x.fillStyle = g; x.fillRect(-150, -150, 300, 300); x.restore(); }
      for (const u of [.5, .0, 1]) { const X = u * n; x.fillStyle = "rgba(10,18,40,.55)"; x.fillRect(X - 2, 0, 4, n); x.fillStyle = "rgba(215,225,245,.16)"; x.fillRect(X + 3, 0, 9, n); x.strokeStyle = "#c98a3c"; x.lineWidth = 2.4; x.setLineDash([9, 5]); [7, 13].forEach(d => { x.beginPath(); x.moveTo(X + d, 0); x.lineTo(X + d, n); x.stroke(); }); x.setLineDash([]); } const y = n * (1.075 / 1.2); x.strokeStyle = "#c98a3c"; x.lineWidth = 2.6; x.setLineDash([9, 5]); x.beginPath(); x.moveTo(0, y); x.lineTo(n, y); x.stroke(); }, true), nJ = bump(T, 256, (x, y) => Math.sin((x + y * 1) * Math.PI / 4) * .5 + n2(x / 3, y / 3) * .9, .7);
    const mJ = std({ color: lin(0xffffff), map: tJ, normalMap: nJ, normalScale: new T.Vector2(.35, .35), roughness: .86, envMapIntensity: .5 }), fineN = (m, a, b) => { m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.split('texture2D( normalMap, vUv )').join('texture2D( normalMap, vUv * vec2(' + a + ', ' + b + ') )')); }; m.customProgramCacheKey = () => 'fine' + a + b; return m; }, nC = bump(T, 128, (x, y) => (Math.sin(x * Math.PI / 4) * Math.sin(y * Math.PI / 4)) * .7, .8), mS2 = std({ color: 0xffffff, normalMap: nC, normalScale: new T.Vector2(.18, .18), roughness: .62, envMapIntensity: .7 }), mL = std({ color: 0xffffff, roughness: .8, envMapIntensity: .6 });

    // ===== на скелет =====
    const bones = [c.torso, c.armL, c.foreL, c.armR, c.foreR, c.hips, c.legL, c.shinL, c.legR, c.shinR], old = bones.map(b => b.rotation.clone()), sc = c.torso.scale.clone(), by = c.body.position.clone(); bones.forEach(b => b.rotation.set(0, 0, 0)); c.torso.scale.set(1, 1, 1); c.body.position.set(0, 0, 0); c.armL.rotation.z = -AA; c.armR.rotation.z = AA; c.legL.rotation.z = -LA; c.legR.rotation.z = LA; c.root.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(c.body.matrixWorld).invert(), sk = new T.Skeleton(bones), out = [], put = (g, m) => { const q = new T.SkinnedMesh(g, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; c.body.add(q); q.updateMatrixWorld(true); q.bind(sk, q.matrixWorld); out.push(q); return q; };
    fineN(mJ, '9.', '18.'); ['handO#s', 'handF#s'].forEach(k => { const m = c.M[k]; if (m && !m.userData.kid) { m.userData.kid = 1; m.color.multiply(new T.Color(.93, .84, .78)); } }); put(gH, [mF, mR]); put(gJ, mJ);
    // кеды и шнурки ставим в позу привязки: ступня прямо под коленом, носок чуть наружу
    const foot = s => { const m = new T.Matrix4().multiplyMatrices(inv, (s < 0 ? c.shinL : c.shinR).matrixWorld), t = new T.Matrix4().compose(new T.Vector3(0, -(HY - KN) + .002, 0), new T.Quaternion().setFromEuler(new T.Euler(0, s * .1, 0)), new T.Vector3(1.04, 1.04, 1.04)); return m.multiply(t).multiply(new T.Matrix4().makeScale(s, 1, 1)); };
    const rigid = (g, bone, col) => { const n = g.attributes.position.count; if (!g.attributes.skinIndex) { g.setAttribute("skinIndex", new T.Uint16BufferAttribute(new Uint16Array(n * 4).map((v, i) => i % 4 ? 0 : bone), 4)); g.setAttribute("skinWeight", new T.Float32BufferAttribute(new Float32Array(n * 4).map((v, i) => i % 4 ? 0 : 1), 4)); } else for (let i = 0; i < n; i++) g.attributes.skinIndex.setX(i, bone); if (col) { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(col, i * 3); g.setAttribute("color", new T.BufferAttribute(a, 3)); } return g; }, flip = g => { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } return g; };
    const laceG = lace.map(P => new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), 12, .0052, 5)); [-1, 1].forEach(s => { const m = foot(s), g = gS.clone(); g.clearGroups(); g.applyMatrix4(m); if (s < 0) flip(g); put(rigid(g, s < 0 ? 7 : 9), mS2); laceG.forEach(q => { const l = q.clone().applyMatrix4(m); if (s < 0) flip(l); put(rigid(l, s < 0 ? 7 : 9, [.92, .9, .86]), mL); }); }); tubes.forEach(q => put(rigid(q.g, q.bone, q.col), mL));
    // прежнюю одежду прячем, кисти оставляем
    c.body.children.forEach(q => { if (q.isSkinnedMesh && !out.includes(q) && q.material !== c.M["handO#s"] && q.material !== c.M["handF#s"]) q.visible = false; }); c.torso.children.forEach(q => { if (q.isMesh && q.material === c.M.suit) q.visible = false; });
    // шея: низ держится за плечи, верх поворачивается с головой
    c.head.traverse(m => { if (!m.isMesh || m.isSkinnedMesh || m.material !== c.M.skin) return; const g = m.geometry, P = g.attributes.position, n = P.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const k = ss(-.17, -.33, P.getY(i)); I[i * 4 + 1] = 1; W[i * 4] = 1 - k; W[i * 4 + 1] = k; } const NN = g.attributes.normal; for (let i = 0; i < n; i++) { const k = ss(-.19, -.25, P.getY(i)); if (!k) continue; const x = P.getX(i), z = P.getZ(i) + .03, q = mix(1, .84, k), l = Math.hypot(x, z) || 1; P.setX(i, x * q); P.setZ(i, z * q - .03); const a = mix(NN.getX(i), x / l, k), b = mix(NN.getY(i), .05, k), e = mix(NN.getZ(i), z / l, k), m2 = Math.hypot(a, b, e) || 1; NN.setXYZ(i, a / m2, b / m2, e / m2); } P.needsUpdate = NN.needsUpdate = true; g.setAttribute("skinIndex", new T.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(W, 4)); const base = new T.Object3D(); base.position.copy(c.head.position); base.scale.copy(c.head.scale); c.torso.add(base); const hr = c.head.rotation.clone(); c.head.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true); const mt = m.material.clone(); mt.onBeforeCompile = m.material.onBeforeCompile; mt.skinning = true; const q = new T.SkinnedMesh(g, mt); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); m.parent.add(q); q.updateMatrixWorld(true); q.bind(new T.Skeleton([c.head, base]), q.matrixWorld); m.visible = false; c.head.rotation.copy(hr); });
    bones.forEach((b, i) => b.rotation.copy(old[i])); c.torso.scale.copy(sc); c.body.position.copy(by); return { meshes: out, verts: gH.attributes.position.count + gJ.attributes.position.count + gS.attributes.position.count * 2 };
  }
  window.KID = { dress };
})();
