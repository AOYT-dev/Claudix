  // ================= VR: КИСТИ И РУКИ =================
  // Кисть лепится из мягких капсул одной сеткой, каждый палец гнётся в трёх суставах.
  // Оси как у контроллера: ствол, зажатый в кулаке, идёт по −z (к большому пальцу), тыл правой кисти +x, предплечье +y.
  var VRHand = (function () {
    var FN = [ // пястный сустав, длины фаланг, толщина, разведение, толщина у кончика
      { m: [0.0300, -0.0040, -0.0320], l: [0.0430, 0.0260, 0.0215], r: [0.0103, 0.0092, 0.0084, 0.0074], sp: 0.075 },
      { m: [0.0330, -0.0100, -0.0100], l: [0.0480, 0.0300, 0.0225], r: [0.0105, 0.0094, 0.0086, 0.0076], sp: 0.015 },
      { m: [0.0310, -0.0060, 0.0120], l: [0.0445, 0.0280, 0.0225], r: [0.0100, 0.0089, 0.0082, 0.0072], sp: -0.045 },
      { m: [0.0260, 0.0040, 0.0320], l: [0.0350, 0.0205, 0.0195], r: [0.0090, 0.0079, 0.0072, 0.0063], sp: -0.12 }];
    var TH = [[0.0150, 0.0640, -0.0210], [0.0050, 0.0330, -0.0470], [0.0020, 0.0040, -0.0580], [0.0030, -0.0200, -0.0610]], TR3 = [0.0155, 0.0118, 0.0106, 0.0088], WR = [0.0290, 0.0900, 0.0010];
    FN.forEach(function (f) { f.d = [0, -Math.cos(f.sp), -Math.sin(f.sp)]; f.p = [f.m]; var s = 0; f.l.forEach(function (l) { s += l; f.p.push([f.m[0] + f.d[0] * s, f.m[1] + f.d[1] * s, f.m[2] + f.d[2] * s]); }); });
    function cap(p, a, b, ra, rb) { // капсула с разными радиусами; возвращает расстояние
      var x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], t = clamp((px * x + py * y + pz * z) / (x * x + y * y + z * z), 0, 1); return Math.hypot(px - x * t, py - y * t, pz - z * t) - (ra + (rb - ra) * t);
    }
    function ell(p, c, r) { var x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z); return (k - 1) * Math.min(r[0], r[1], r[2]); }
    function sm(a, b, k) { var h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }
    function finger(p, f) { var d = 1; for (var i = 0; i < 3; i++) d = sm(d, cap(p, f.p[i], f.p[i + 1], f.r[i], f.r[i + 1]), 0.0025); // суставы чуть шире
      for (i = 1; i < 3; i++) d = sm(d, Math.hypot(p[0] - f.p[i][0] - 0.0012, p[1] - f.p[i][1], p[2] - f.p[i][2]) - f.r[i] * 1.04, 0.003); return d; }
    function thumb(p) { var d = 1; for (var i = 0; i < 3; i++) d = sm(d, cap(p, TH[i], TH[i + 1], TR3[i], TR3[i + 1]), 0.004); return d; }
    function palm(p) {
      var d = ell(p, [0.0290, 0.0400, -0.0010], [0.0135, 0.0530, 0.0400]);
      FN.forEach(function (f, i) { d = sm(d, cap(p, [0.029, 0.082, (i - 1.5) * 0.010], f.m, 0.0135, 0.0122), 0.009); });
      d = sm(d, ell(p, [0.0140, 0.0500, -0.0230], [0.0150, 0.0300, 0.0170]), 0.012); d = sm(d, ell(p, [0.0155, 0.0480, 0.0230], [0.0125, 0.0330, 0.0140]), 0.011);
      FN.forEach(function (f) { d = sm(d, Math.hypot(p[0] - f.m[0] - 0.003, p[1] - f.m[1], p[2] - f.m[2]) - 0.0108, 0.004); });
      // запястье сплюснуто
      var wx = (p[0] - 0.0290) / 0.0205, wz = (p[2] - 0.0010) / 0.0275, w = (Math.hypot(wx, wz) - 1) * 0.0205; if (p[1] < 0.088) w = Math.hypot(Math.max(w, 0), 0.088 - p[1]) + Math.min(w, 0); if (p[1] > 0.106) w = Math.max(w, p[1] - 0.106, Math.hypot(Math.max(w + 0.012, 0), p[1] - 0.106) - 0.012); return sm(d, w, 0.016);
    }
    function all(p) { var d = palm(p); d = sm(d, thumb(p), 0.009); var b = 1; FN.forEach(function (f) { b = Math.min(b, finger(p, f)); }); return sm(d, b, 0.0055); }
    // сетка по полю расстояний (surface nets)
    function net(fn, lo, hi, h) {
      var nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], q = [0, 0, 0], x, y, z, k, at = function (a, b, c) { return a + nx * (b + ny * c); };
      for (z = 0; z < nz; z++) for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) { q[0] = lo[0] + x * h; q[1] = lo[1] + y * h; q[2] = lo[2] + z * h; F[at(x, y, z)] = fn(q); }
      var C = []; for (k = 0; k < 8; k++) C.push([k & 1, k >> 1 & 1, k >> 2 & 1]); var E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (z = 0; z < nz - 1; z++) for (y = 0; y < ny - 1; y++) for (x = 0; x < nx - 1; x++) { var v = [], m = 0; for (k = 0; k < 8; k++) { var f = F[at(x + C[k][0], y + C[k][1], z + C[k][2])]; v.push(f); if (f < 0) m++; } if (m === 0 || m === 8) continue; var s = [0, 0, 0], n = 0; E.forEach(function (e) { var a = v[e[0]], b = v[e[1]]; if ((a < 0) === (b < 0)) return; var t = a / (a - b); n++; for (var i = 0; i < 3; i++) s[i] += C[e[0]][i] + (C[e[1]][i] - C[e[0]][i]) * t; }); id[at(x, y, z)] = P.length / 3; P.push(lo[0] + (x + s[0] / n) * h, lo[1] + (y + s[1] / n) * h, lo[2] + (z + s[2] / n) * h); }
      function quad(a, b, c, d, fl) { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); }
      for (z = 1; z < nz - 1; z++) for (y = 1; y < ny - 1; y++) for (x = 1; x < nx - 1; x++) { var o = F[at(x, y, z)] < 0; if (o !== F[at(x + 1, y, z)] < 0) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], !o); if (o !== F[at(x, y + 1, z)] < 0) quad(id[at(x - 1, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], id[at(x, y, z - 1)], !o); if (o !== F[at(x, y, z + 1)] < 0) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], !o); }
      return { P: P, I: I };
    }
    var GEO = null;
    function geo(skin) {
      if (!GEO) {
        var N = net(all, [-0.022, -0.118, -0.078], [0.056, 0.124, 0.050], VRQ ? 0.0027 : 0.0032), n = N.P.length / 3, G = new THREE.BufferGeometry(), no = [], cl = [], si = [], sw = [], e = 0.0012, i, j, p;
        for (i = 0; i < n; i++) {
          p = [N.P[i * 3], N.P[i * 3 + 1], N.P[i * 3 + 2]]; var g = [all([p[0] + e, p[1], p[2]]) - all([p[0] - e, p[1], p[2]]), all([p[0], p[1] + e, p[2]]) - all([p[0], p[1] - e, p[2]]), all([p[0], p[1], p[2] + e]) - all([p[0], p[1], p[2] - e])], l = Math.hypot(g[0], g[1], g[2]) || 1; no.push(g[0] / l, g[1] / l, g[2] / l);
          // ближайший палец и второй по близости: складка между пальцами темнее
          var best = -1, bd = 1, sd = 1; FN.forEach(function (f, k) { var d = finger(p, f); if (d < bd) { sd = bd; bd = d; best = k; } else if (d < sd) sd = d; }); var td = thumb(p), pd = palm(p), back = g[0] / l, c = [1, 1, 1], W = [[0, 1]];
          if (td < bd && td < pd + 0.004) { // большой палец: доля вдоль цепочки
            var t0 = 0, bl = 1; for (j = 0; j < 3; j++) { var dd = cap(p, TH[j], TH[j + 1], TR3[j], TR3[j + 1]); if (dd < bl) { bl = dd; t0 = j; } }
            var a = TH[t0], b = TH[t0 + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), s = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]) + (p[2] - a[2]) * (b[2] - a[2])) / L, w = clamp(0.5 + s / 0.014, 0, 1), pal = clamp(0.5 + (pd - td) / 0.012, 0, 1); W = t0 === 0 ? [[0, 1 - w * pal], [1, w * pal]] : [[t0, 1 - w], [t0 + 1, w]]; if (t0 < 2 && s > L - 0.007) { w = clamp(0.5 + (s - L) / 0.014, 0, 1); W = [[t0 + 1, 1 - w], [t0 + 2, w]]; }
            if (t0 === 2) { var nb = back * 0.7 - no[i * 3 + 2] * 0.9; if (s > L - 0.013 && s < L + 0.006 && nb > 0.72) c = [1.16, 1.02, 1.0]; } if (Math.abs(s) < 0.003 && t0) c = [0.9, 0.8, 0.78];
          } else if (best >= 0 && bd < pd + 0.003) {
            var f = FN[best], q = (p[0] - f.m[0]) * f.d[0] + (p[1] - f.m[1]) * f.d[1] + (p[2] - f.m[2]) * f.d[2], J = [0, f.l[0], f.l[0] + f.l[1]], b0 = 4 + best * 3, k0 = q < J[1] / 2 ? 0 : q < (J[1] + J[2]) / 2 ? 1 : 2, bw = k0 ? 0.0065 : 0.010, w2 = clamp(0.5 + (q - J[k0]) / (2 * bw), 0, 1), lo = k0 ? b0 + k0 - 1 : 0; W = [[lo, 1 - w2], [b0 + k0, w2]];
            var tip = J[2] + f.l[2], jn = Math.min(Math.abs(q - J[1]), Math.abs(q - J[2]));
            if (back > 0.62 && q > tip - 0.0115 && q < tip + 0.0052) c = [1.18, 1.05, 1.03]; else if (back > 0.3 && q > tip - 0.0145 && q <= tip - 0.0115) c = [0.88, 0.74, 0.72];
            else if (jn < 0.0055) { var cr = Math.cos(jn * 1500) * 0.5 + 0.5; c = back > 0 ? [1 - 0.1 * cr, 0.92 - 0.16 * cr, 0.9 - 0.15 * cr] : [1 - 0.13 * cr, 0.9 - 0.2 * cr, 0.88 - 0.18 * cr]; }
            var ao = clamp((sd - bd) / 0.006, 0, 1); if (sd < 0.012) c = c.map(function (v) { return v * (0.72 + 0.28 * ao); });
          } else { // ладонь: линии и чуть розовее, на тыле костяшки
            var kn = 1; FN.forEach(function (f2) { kn = Math.min(kn, Math.hypot(p[0] - f2.m[0] - 0.012, p[1] - f2.m[1], p[2] - f2.m[2])); }); if (back > 0.3 && kn < 0.010) c = [1, 0.86, 0.84];
            if (back < -0.2) { c = [1.04, 0.95, 0.93]; var l1 = Math.abs(p[1] - 0.012 - 0.35 * (p[2] + 0.03)), l2 = Math.abs(p[1] - 0.030 + 0.5 * (p[2] - 0.002)), l3 = Math.abs(Math.hypot(p[1] - 0.060, p[2] + 0.030) - 0.034); if (Math.min(l1, l2, p[2] < 0.012 ? l3 : 1) < 0.0016) c = [0.86, 0.72, 0.7]; }
          }
          cl.push(c[0], c[1], c[2]); W = W.filter(function (x2) { return x2[1] > 0; }); while (W.length < 4) W.push([0, 0]); for (j = 0; j < 4; j++) { si.push(W[j][0]); sw.push(W[j][1]); }
        }
        G.setAttribute("position", new THREE.Float32BufferAttribute(N.P, 3)); G.setAttribute("normal", new THREE.Float32BufferAttribute(no, 3)); G.setAttribute("tint", new THREE.Float32BufferAttribute(cl, 3)); G.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); G.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); G.setIndex(N.I); G.computeBoundingSphere(); GEO = G;
      }
      var g2 = GEO.clone(), T = GEO.attributes.tint.array, A = new Float32Array(T.length), s0 = col(skin); s0.multiplyScalar(0.82); s0.g *= 0.93; s0.b *= 0.86; for (var z = 0; z < T.length; z += 3) { A[z] = Math.min(1, s0.r * T[z]); A[z + 1] = Math.min(1, s0.g * T[z + 1]); A[z + 2] = Math.min(1, s0.b * T[z + 2]); } g2.setAttribute("color", new THREE.BufferAttribute(A, 3)); g2.deleteAttribute("tint"); return g2;
    }
    var UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(-0.72, 0.1, -0.68).normalize(), AZ = new THREE.Vector3(0, 0, 1), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _e2 = new THREE.Vector3(), _m2 = new THREE.Matrix4(), _q0 = new THREE.Quaternion();
    // рукав: складки у манжеты и на локте
    function sleeve(len, r0, r1, bare, cuff) {
      var S = 18, R = 26, P = [], I = [], C = [], i, j; for (j = 0; j <= R; j++) for (i = 0; i <= S; i++) { var t = j / R, a = i / S * Math.PI * 2, r = r0 + (r1 - r0) * Math.pow(t, 0.8), k = 1; if (!bare) { var w = Math.sin(t * 34 + Math.sin(a * 2 + t * 9) * 1.4) * (0.35 + 0.65 * Math.pow(Math.abs(t - 0.45) * 2, 1.5)); r += w * 0.0022; k = 0.86 + w * 0.12; if (cuff && t < 0.09) { r = r0 * 0.97; k = 0.74 + (i % 2) * 0.1; } if (cuff && t >= 0.09 && t < 0.14) r += 0.004; } if (j === 0) { r *= 0.86; k *= 0.5; } P.push(Math.cos(a) * r * 0.9, t * len, Math.sin(a) * r * 1.05); C.push(k, k, k); }
      for (j = 0; j < R; j++) for (i = 0; i < S; i++) { var q = j * (S + 1) + i; I.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); } var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    }
    function make(sd, L) { // sd: −1 левая, 1 правая
      var o = { sd: sd, g: new THREE.Group(), bones: [], cur: [0.2, 0.2, 0.25, 0.3, 0.35], elbow: new THREE.Vector3() }, r = new THREE.Group(); r.scale.x = sd; o.g.add(r); o.r = r;
      function bone(par, at, from) { var b = new THREE.Bone(); b.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]); par.add(b); o.bones.push(b); return b; }
      var root = bone(r, [0, 0, 0], [0, 0, 0]), p = root, i; for (i = 0; i < 3; i++) p = bone(p, TH[i], i ? TH[i - 1] : [0, 0, 0]); FN.forEach(function (f) { p = root; for (i = 0; i < 3; i++) p = bone(p, f.p[i], i ? f.p[i - 1] : [0, 0, 0]); });
      var mat = new THREE.MeshStandardMaterial({ vertexColors: true, skinning: true, roughness: 0.56, metalness: 0, envMapIntensity: 0.7 }), m = o.m = new THREE.SkinnedMesh(geo(L.skin), mat); m.frustumCulled = false; r.add(m); r.updateMatrixWorld(true); m.bind(new THREE.Skeleton(o.bones));
      var top = new THREE.MeshStandardMaterial({ color: L.bare ? col(L.skin) : col(L.top), vertexColors: !L.bare, roughness: L.bare ? 0.56 : 0.86, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.6 }), tu = L.bare ? new THREE.MeshStandardMaterial({ color: col(L.top), vertexColors: true, roughness: 0.86, side: THREE.DoubleSide }) : top;
      o.fore = new THREE.Mesh(sleeve(0.265, L.bare ? 0.027 : 0.036, L.bare ? 0.043 : 0.050, L.bare, !L.bare), top); o.up = new THREE.Mesh(sleeve(0.31, 0.050, 0.062, false, false), tu); [o.fore, o.up].forEach(function (q) { q.frustumCulled = false; }); return o;
    }
    // согнуть: большой, указательный, средний, безымянный, мизинец (0 — прямо, 1 — кулак)
    var FX = [1.32, 1.62, 1.05];
    function curl(o, t, dt) {
      var k = Math.min(1, dt * 16), B = o.bones, i, f; for (i = 0; i < 5; i++) o.cur[i] += (t[i] - o.cur[i]) * k;
      var c = o.cur[0]; B[1].quaternion.setFromAxisAngle(AX, -0.12 + c * 0.42); B[2].quaternion.setFromAxisAngle(AX, c * 0.62); B[3].quaternion.setFromAxisAngle(AX, c * 0.85);
      for (f = 0; f < 4; f++) { c = o.cur[f + 1]; for (i = 0; i < 3; i++) B[4 + f * 3 + i].quaternion.setFromAxisAngle(AZ, -(0.10 + c * FX[i])); }
    }
    // кисть в точке p с поворотом q, рукав и плечо тянутся следом
    function place(o, p, q, sh, bodyYaw) {
      o.g.position.copy(p); o.g.quaternion.copy(q); _a.set(WR[0] * o.sd, 0.098, WR[2]).applyQuaternion(q).add(p); var a = 0.255, b = 0.30, d = _b.copy(sh).sub(_a).length(), mx = a + b - 0.004; if (d > mx) sh.lerp(_a, 1 - mx / d); _b.copy(sh).sub(_a); d = Math.max(0.05, _b.length()); _b.multiplyScalar(1 / d);
      var ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca); _c.set(o.sd * 0.55, -1, -0.45).applyAxisAngle(UP, bodyYaw); _e2.set(0, 0.10, 0).applyQuaternion(q); _c.addScaledVector(_e2, 32).normalize(); if (_c.y > -0.35) _c.y = -0.35; _c.addScaledVector(_b, -_c.dot(_b)).normalize(); o.elbow.copy(_a).addScaledVector(_b, a * ca).addScaledVector(_c, a * sa);
      limb(o.fore, _a, o.elbow, _c.set(o.sd, 0, 0).applyQuaternion(q)); limb(o.up, o.elbow, sh, _c);
    }
    function limb(m, a, b, side) { _b.copy(b).sub(a).normalize(); _e2.copy(side).addScaledVector(_b, -side.dot(_b)); if (_e2.lengthSq() < 1e-5) _e2.set(1, 0, 0); _e2.normalize(); var z = _d.crossVectors(_e2, _b); _m2.makeBasis(_e2, _b, z); m.quaternion.setFromRotationMatrix(_m2); m.position.copy(a); }
    var _d = new THREE.Vector3(); void _q0;
    return { make: make, curl: curl, place: place, FN: FN };
  })();
