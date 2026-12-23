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
