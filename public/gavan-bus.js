// Ржавая Гавань: автобус №24. Модель с салоном, заставка для отдельного приложения и городской маршрут.
// Оси как у машин: вперёд +z, влево +x, метры, земля в нуле. Двери справа (−x), к тротуару.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  var THREE = window.THREE, scene = G.scene, HI = G.HI, col = G.col, clamp = G.clamp, TR = G.TR;
  var W = 1.25, SILL = 1.22, WTOP = 2.34, FLOOR = 0.74, AXF = 2.55, AXR = -2.95, WR = 0.48, Z1 = 5.2, SEATY = FLOOR + 0.44;
  var COLS = { cream: 0xe9dfc6, rust: 0xc8562a, roof: 0xd8d6cc, dark: 0x17191d, grey: 0x6a6e76, floor: 0x3a3c40, wall: 0xc9c6ba, seat: 0x23406e, seat2: 0xc8562a, pole: 0xe8b62a, rail: 0xb9bec6 };

  // ---------- сборка сеток по материалам ----------
  function bins() { return { paint: bin(), matte: bin(), metal: bin(), glass: bin(), glow: bin() }; }
  function bin() { return { p: [], n: [], c: [] }; }
  var v = new THREE.Vector3(), nm = new THREE.Matrix3();
  function put(B, geo, m, c) {
    var g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal, k = c.isColor ? c : col(c); nm.getNormalMatrix(m);
    for (var i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); B.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); B.c.push(k.r, k.g, k.b); }
  }
  function at(x, y, z, rx, ry, rz, sx, sy, sz) { return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, "YXZ")), new THREE.Vector3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz)); }
  // коробка со скруглёнными рёбрами: блик на кромке делает её «настоящей»
  function rbox(w, h, d, r) {
    r = Math.min(r || 0.02, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001); if (!HI && r < 0.03) return new THREE.BoxGeometry(w, h, d);
    var s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b - r); s.lineTo(a, -b - r); s.absarc(a, -b, r, -Math.PI / 2, 0); s.lineTo(a + r, b); s.absarc(a, b, r, 0, Math.PI / 2); s.lineTo(-a, b + r); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.lineTo(-a - r, -b); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
    var e = new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelSize: 0.0001, bevelThickness: r, bevelSegments: 1, curveSegments: 3 }); e.translate(0, 0, -d / 2 + r); return e;
  }
  function cyl(r, h, n, r2) { return new THREE.CylinderGeometry(r, r2 == null ? r : r2, h, n || 8); }
  // лента: профиль a[i] → b[i] четырёхугольниками, out — точка внутри (нормали смотрят от неё)
  function strip(B, rows, c, flip) {
    for (var i = 0; i < rows.length - 1; i++) for (var j = 0; j < rows[i].length - 1; j++) {
      var a = rows[i][j], b = rows[i][j + 1], d = rows[i + 1][j], e = rows[i + 1][j + 1], q = flip ? [a, b, d, b, e, d] : [a, d, b, b, d, e], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2], nx = wy * uz - wz * uy, ny = wz * ux - wx * uz, nz = wx * uy - wy * ux, l = Math.hypot(nx, ny, nz) || 1, k = flip ? -1 : 1, cc = c.isColor ? c : col(c);
      q.forEach(function (p) { B.p.push(p[0], p[1], p[2]); B.n.push(nx / l * k, ny / l * k, nz / l * k); B.c.push(cc.r, cc.g, cc.b); });
    }
  }
  function mesh(B, mat) { var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(B.c, 3)); var m = new THREE.Mesh(g, mat); m.castShadow = HI; m.receiveShadow = true; return m; }

  var MAT = null;
  function mats() {
    if (MAT) return MAT; var rustT = G.tex(G.canvas(256, 256, function (g, w, h) { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); G.grain(g, w, h, 10, 2); for (var i = 0; i < 26; i++) { var x = Math.random() * w, y = Math.random() * h, r = 3 + Math.random() * 16, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(120,58,24,.5)"); q.addColorStop(0.5, "rgba(140,80,44,.22)"); q.addColorStop(1, "rgba(150,90,50,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.fillStyle = "rgba(110,60,34,.13)"; g.fillRect(x - 1.5, y, 3, 14 + Math.random() * 40); } })); void rustT;
    MAT = { paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.12, envMapIntensity: 1.1 }), matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75, envMapIntensity: 1.2 }), glass: new THREE.MeshStandardMaterial({ color: col(0x9fb4c0), roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.16, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true }) };
    // грязь и подтёки снизу кузова: считаем прямо от высоты, без лишней текстуры
    MAT.paint.onBeforeCompile = function (s) { s.vertexShader = "varying vec3 vO;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vO = position;"); s.fragmentShader = "varying vec3 vO;\nfloat bh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat bn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bh(i), bh(i + vec2(1, 0)), f.x), mix(bh(i + vec2(0, 1)), bh(i + vec2(1, 1)), f.x), f.y); }\n" + s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n vec2 bq = vec2(vO.z + vO.x, vO.y); float dirt = smoothstep(1.35, 0.3, vO.y) * (0.35 + 0.65 * bn(bq * vec2(3.0, 5.0))); float rst = smoothstep(0.66, 0.86, bn(bq * 2.3) * 0.6 + bn(bq * 9.0) * 0.4) * smoothstep(2.6, 0.5, vO.y); float run = smoothstep(0.72, 0.95, bn(vec2(bq.x * 14.0, bq.y * 0.9))) * 0.25; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.07, 0.05), dirt * 0.55 + run * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.07, 0.025), rst);").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.9, max(rst, dirt * 0.7));"); };
    MAT.paint.customProgramCacheKey = function () { return "gvbus"; }; return MAT;
  }

  // верх кузова: сечение от подоконника через крышу
  function roofProf(sx, sy) { var P = [[W, WTOP]], i; for (i = 0; i <= 7; i++) { var a = i / 7 * Math.PI / 2; P.push([W - 0.30 + Math.cos(a) * 0.29, WTOP + 0.16 + Math.sin(a) * 0.42]); } P.push([0.55, 2.97], [0, 3.0]); return P.map(function (p) { return [p[0] * sx, WTOP + (p[1] - WTOP) * sy]; }); }
  function full(P) { return P.concat(P.slice(0, -1).reverse().map(function (p) { return [-p[0], p[1]]; })); }
  // как кузов огибает углы спереди и сзади (x, z)
  function ring(front) { var s = front ? 1 : -1, P = [[W, 4.72], [1.235, 4.9], [1.18, 5.05], [1.08, 5.16], [0.9, 5.22], [0.45, 5.27], [0, 5.285]]; P = P.concat(P.slice(0, -1).reverse().map(function (p) { return [-p[0], p[1]]; })); return P.map(function (p) { return [p[0], p[1] * s]; }); }

  function signTex(w, h, fn) { var t = G.tex(G.canvas(w, h, fn), true, false); return t; }
  function build(o) {
    o = o || {}; var B = bins(), M = mats(), R = new THREE.Group(), body = new THREE.Group(), i, z, s, q; R.add(body);
    // ---- борта: низ с арками, подоконная полоса, стойки, верх ----
    [1, -1].forEach(function (sd) {
      var S = new THREE.Shape(), y0 = 0.34, dr = sd < 0 ? [[3.28, 4.5], [-0.72, 0.62]] : [], ar = 0.6; S.moveTo(-4.72, y0); [AXR, AXF].forEach(function (a) { S.lineTo(a - ar, y0); S.absarc(a, 0.5, ar, Math.PI + 0.27, -0.27, true); S.lineTo(a + ar, y0); });
      if (sd > 0) { S.lineTo(4.72, y0); S.lineTo(4.72, SILL); S.lineTo(-4.72, SILL); S.lineTo(-4.72, y0); } else { S = null; }
      function wall(z0, z1, arch) { var H = new THREE.Shape(); H.moveTo(z0, y0); if (arch != null) { H.lineTo(arch - ar + 0.02, y0); H.absarc(arch, 0.5, ar, Math.PI + 0.27, -0.27, true); } H.lineTo(z1, y0); H.lineTo(z1, SILL); H.lineTo(z0, SILL); H.lineTo(z0, y0); return H; }
      (S ? [S] : [wall(-4.72, -0.72, AXR), wall(0.62, 3.28, AXF), wall(4.5, 4.72)]).forEach(function (H) {
        var g = new THREE.ExtrudeGeometry(H, { depth: 0.045, bevelEnabled: false, curveSegments: 14 }); g.rotateY(-Math.PI / 2); g.translate(sd > 0 ? W : -W + 0.045, 0, 0); put(B.paint, g, at(0, 0, 0), COLS.cream);
        var g2 = new THREE.ExtrudeGeometry(H, { depth: 0.02, bevelEnabled: false, curveSegments: 10 }); g2.rotateY(-Math.PI / 2); g2.translate(sd > 0 ? W - 0.05 : -W + 0.07, 0, 0); put(B.matte, g2, at(0, 0, 0), COLS.wall);
      });
      // ржаво-рыжая полоса вдоль борта и молдинг
      [[-4.7, sd < 0 ? -0.74 : 4.7]].concat(sd < 0 ? [[0.64, 3.26]] : []).forEach(function (a) { // полоса и молдинг обходят колёсные ниши
        var ars = [AXR, AXF].filter(function (q) { return q > a[0] && q < a[1]; }), sh = new THREE.Shape(), z0 = a[0], an = Math.asin(0.46 / ar); sh.moveTo(a[0], 0.96); ars.forEach(function (q) { sh.lineTo(q - ar * Math.cos(an), 0.96); sh.absarc(q, 0.5, ar, Math.PI - an, an, true); }); sh.lineTo(a[1], 0.96); sh.lineTo(a[1], 1.16); sh.lineTo(a[0], 1.16); sh.lineTo(a[0], 0.96);
        var sg = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false, curveSegments: 12 }); sg.rotateY(-Math.PI / 2); sg.translate(sd * (W + 0.004) + 0.006, 0, 0); put(B.paint, sg, at(0, 0, 0), COLS.rust);
        ars.concat([null]).forEach(function (q) { var z1 = q == null ? a[1] : q - 0.42; if (z1 - z0 > 0.05) put(B.metal, rbox(0.016, 0.018, z1 - z0, 0.004), at(sd * (W + 0.006), 0.945, (z0 + z1) / 2), COLS.rail); if (q != null) z0 = q + 0.42; }); });
      // стойки окон
      var st = sd > 0 ? [-4.66, -3.35, -2.0, -0.68, 0.66, 2.0, 3.3, 4.66] : [-4.66, -3.35, -2.0, -0.76, 0.66, 1.96, 3.24, 4.56]; st.forEach(function (z2, k) { var w = k === 0 || k === st.length - 1 ? 0.15 : 0.085; put(B.paint, rbox(0.05, WTOP - SILL + 0.04, w, 0.01), at(sd * (W - 0.022), (SILL + WTOP) / 2, z2), k === 0 || k === st.length - 1 ? COLS.cream : COLS.dark); });
      for (i = 0; i < st.length - 1; i++) { var za = st[i], zb = st[i + 1], door = sd < 0 && ((za < -0.7 && zb > 0.5 && zb < 0.8) || (za > 3.1)); if (door) continue; put(B.glass, new THREE.BoxGeometry(0.008, WTOP - SILL, zb - za - 0.06), at(sd * (W - 0.02), (SILL + WTOP) / 2, (za + zb) / 2), 0xffffff); put(B.matte, rbox(0.02, 0.03, zb - za - 0.06, 0.006), at(sd * (W - 0.03), SILL + 0.012, (za + zb) / 2), COLS.dark); put(B.matte, rbox(0.016, 0.024, zb - za - 0.08, 0.006), at(sd * (W - 0.03), WTOP - 0.3, (za + zb) / 2), COLS.dark); }
      // колёсные кожухи в салоне
      [AXR, AXF].forEach(function (a) { put(B.matte, rbox(0.42, 0.36, 1.2, 0.05), at(sd * (W - 0.27), FLOOR + 0.17, a), 0x33363c); var nk = new THREE.CircleGeometry(0.62, 28, -0.27, Math.PI + 0.54); nk.rotateY(sd * Math.PI / 2); put(B.matte, nk, at(sd * (W - 0.4), 0.5, a), 0x0b0c0e); var nh = new THREE.CylinderGeometry(0.605, 0.605, 0.4, 28, 1, true, -0.27, Math.PI + 0.54); nh.rotateZ(Math.PI / 2); var ni = nh.index.array; for (var nq = 0; nq < ni.length; nq += 3) { var nt = ni[nq]; ni[nq] = ni[nq + 1]; ni[nq + 1] = nt; } put(B.matte, nh, at(sd * (W - 0.205), 0.5, a), 0x0b0c0e); });
      // надколёсные кромки
      [AXR, AXF].forEach(function (a) { var t = new THREE.TorusGeometry(0.612, 0.026, 6, 28, Math.PI + 0.54); t.rotateZ(-0.27); t.rotateY(Math.PI / 2); put(B.matte, t, at(sd * (W + 0.004), 0.5, a), COLS.dark); });
    });
    // ---- крыша с покатыми концами ----
    var ST = [[-5.27, 0.80, 0.80], [-5.16, 0.90, 0.92], [-4.98, 0.97, 0.98], [-4.72, 1, 1], [4.72, 1, 1], [4.98, 0.97, 0.98], [5.16, 0.90, 0.92], [5.27, 0.80, 0.80]], rows = ST.map(function (t) { return full(roofProf(t[1], t[2])).map(function (p) { return [p[0], p[1], t[0]]; }); });
    strip(B.paint, rows, COLS.roof, false); strip(B.matte, rows.slice(3, 5).map(function (r) { return r.map(function (p) { return [p[0] * 0.965, WTOP + (p[1] - WTOP) * 0.88, p[2]]; }); }), 0xdedbd0, true);
    [0, 1].forEach(function (k) { var r = full(roofProf(0.80, 0.80)), S = new THREE.Shape(); r.forEach(function (p, n) { if (n) S.lineTo(p[0], p[1]); else S.moveTo(p[0], p[1]); }); var g = new THREE.ShapeGeometry(S); if (!k) g.rotateY(Math.PI); put(B.paint, g, at(0, 0, k ? 5.27 : -5.27), COLS.roof); });
    // ---- морда и корма ----
    [true, false].forEach(function (fr) {
      var P = ring(fr), row = function (y, k) { return P.map(function (p) { return [p[0] * (k || 1), y, p[1] * (k || 1)]; }); };
      strip(B.paint, [row(0.34, 0.985), row(0.5), row(0.95)], COLS.cream, !fr); strip(B.paint, [row(0.95), row(1.16)], COLS.rust, !fr); strip(B.paint, [row(1.16), row(fr ? 1.2 : 1.42)], COLS.cream, !fr); strip(B.matte, [row(0.3, 0.97), row(0.36, 1.004), row(0.46, 1.006), row(0.5, 1)], COLS.dark, !fr);
      strip(B.glass, [row(fr ? 1.2 : 1.42, 0.998), row(WTOP, 0.965)], 0xffffff, !fr); strip(B.paint, [row(WTOP - 0.03, 0.968), row(WTOP + 0.06, 0.95)], COLS.dark, !fr);
      strip(B.matte, [row(0.6, 0.98), row(fr ? 1.2 : 1.42, 0.98)], COLS.wall, fr);
      if (fr) { // стойка посередине, дворники, фары, решётка, зеркала
        [-1, 1].forEach(function (k) { put(B.matte, rbox(0.016, 0.72, 0.016, 0.004), at(k * 0.36, 1.5, 5.27, -0.08, 0, k * 0.95), COLS.dark);
          put(B.metal, new THREE.SphereGeometry(0.13, 14, 10), at(k * 0.88, 0.74, 5.14, 0, 0, 0, 1, 1, 0.5), 0xdfe4ea); put(B.glow, new THREE.CircleGeometry(0.095, 18), at(k * 0.88, 0.74, 5.225, 0, k * 0.24, 0), 0xfff2d0); put(B.glow, rbox(0.15, 0.06, 0.03, 0.01), at(k * 1.10, 0.74, 5.09, 0, k * 0.85, 0), 0xff8a1a);
          put(B.matte, rbox(0.2, 0.36, 0.09, 0.03), at(k * 1.46, 1.93, 5.02, 0, k * 0.16, 0), COLS.dark); put(B.metal, new THREE.PlaneGeometry(0.155, 0.31), at(k * 1.453, 1.93, 4.971, 0, Math.PI + k * 0.16, 0), 0x54626c); put(B.matte, cyl(0.02, 0.36, 8), at(k * 1.30, 2.17, 5.02, 0, 0, k * 1.42), COLS.dark); put(B.matte, cyl(0.016, 0.12, 8), at(k * 1.46, 2.14, 5.02), COLS.dark); });
        for (i = 0; i < 5; i++) put(B.matte, rbox(0.9, 0.022, 0.02, 0.006), at(0, 0.62 + i * 0.05, 5.288), COLS.dark); put(B.paint, rbox(0.52, 0.115, 0.012, 0.004), at(0, 0.45, 5.295), 0xf2f2ee);
      } else { [-1, 1].forEach(function (k) { put(B.glow, rbox(0.1, 0.2, 0.03, 0.01), at(k * 1.02, 0.86, -5.2, 0, 0, 0), 0xb01410); put(B.glow, rbox(0.1, 0.08, 0.03, 0.01), at(k * 1.02, 1.03, -5.2), 0xc86a10); }); for (i = 0; i < 9; i++) put(B.matte, rbox(1.3, 0.02, 0.02, 0.006), at(0, 0.6 + i * 0.045, -5.29), COLS.dark); }
    });
    put(B.matte, new THREE.BoxGeometry(2.3, 0.1, 9.9), at(0, 0.36, 0), 0x0c0d0f); put(B.matte, rbox(0.16, 0.08, 3.6, 0.02), at(0.6, 3.0, -1.4), COLS.roof); put(B.paint, rbox(1.5, 0.22, 2.2, 0.08), at(0, 3.04, -1.2), COLS.roof);
    // ---- салон: пол, потолок с лампами, кресла, поручни ----
    put(B.matte, new THREE.BoxGeometry(1.7, 0.04, 9.7), at(0, FLOOR - 0.02, 0), COLS.floor); [[-4.85, AXR - 0.62], [AXR + 0.62, AXF - 0.62], [AXF + 0.62, 4.85]].forEach(function (q) { [-1, 1].forEach(function (k) { put(B.matte, new THREE.BoxGeometry(0.36, 0.04, q[1] - q[0]), at(k * 1.03, FLOOR - 0.02, (q[0] + q[1]) / 2), COLS.floor); }); }); for (i = 0; i < 9; i++) put(B.matte, new THREE.BoxGeometry(0.5, 0.004, 0.012), at(0, FLOOR + 0.002, -4 + i * 0.9), 0x8a8e96); [-0.42, 0.42].forEach(function (x) { put(B.glow, new THREE.BoxGeometry(0.09, 0.016, 7.4), at(x, 2.79, -0.6), 0xffe9c4); }); 
    var seats = []; function seat(x, z2, back) {
      var c = back ? COLS.seat2 : COLS.seat; put(B.matte, rbox(0.42, 0.10, 0.42, 0.04), at(x, SEATY - 0.03, z2, -0.05), c); put(B.matte, rbox(0.42, 0.62, 0.085, 0.04), at(x, SEATY + 0.31, z2 - 0.235, -0.16), c); put(B.matte, rbox(0.30, 0.13, 0.095, 0.04), at(x, SEATY + 0.68, z2 - 0.30, -0.12), 0x17191d); put(B.matte, rbox(0.34, 0.34, 0.012, 0.03), at(x, SEATY + 0.32, z2 - 0.294, -0.16), 0x2a2d33);
      put(B.metal, cyl(0.013, 0.36, 6), at(x, SEATY + 0.63, z2 - 0.335, 0, 0, Math.PI / 2), COLS.pole); put(B.metal, rbox(0.05, 0.36, 0.05, 0.01), at(x, FLOOR + 0.18, z2), 0x3a3d44); seats.push([x, z2]);
    }
    for (i = 0; i < 8; i++) { z = 2.15 - i * 0.80; [1, -1].forEach(function (sd) { if (sd < 0 && z < 1.35 && z > -1.5) return; if (Math.abs(z - AXF) < 0.55) return; seat(sd * 0.97, z); seat(sd * 0.52, z); }); } for (i = 0; i < 5; i++) seat(-0.92 + i * 0.46, -4.35, true);
    [[0.3, 1.5], [0.3, -0.1], [-0.3, 1.05], [0.3, -1.7], [-0.3, -1.65], [-0.34, 3.05], [0.3, 3.1]].forEach(function (p) { put(B.metal, cyl(0.016, 2.0, 8), at(p[0], FLOOR + 1.0, p[1]), COLS.pole); }); [-0.36, 0.36].forEach(function (x) { put(B.metal, cyl(0.015, 6.6, 8), at(x, 2.56, -0.6, Math.PI / 2), COLS.pole); for (var k = 0; k < 7; k++) { put(B.matte, cyl(0.006, 0.13, 5), at(x, 2.49, 2.2 - k * 0.9), 0x1a1c20); var t = new THREE.TorusGeometry(0.05, 0.009, 6, 14); t.rotateY(Math.PI / 2); put(B.matte, t, at(x, 2.385, 2.2 - k * 0.9), 0xe8e4da); } });
    // кабина водителя
    put(B.matte, rbox(0.95, 1.1, 0.05, 0.02), at(0.72, FLOOR + 0.55, 3.2), COLS.wall); put(B.glass, new THREE.BoxGeometry(0.9, 0.6, 0.01), at(0.72, FLOOR + 1.42, 3.2), 0xffffff); put(B.matte, rbox(0.5, 0.14, 0.5, 0.05), at(0.62, FLOOR + 0.52, 3.95), 0x17191d); put(B.matte, rbox(0.5, 0.75, 0.12, 0.05), at(0.62, FLOOR + 0.92, 3.68, -0.12), 0x17191d); put(B.matte, rbox(0.3, 0.45, 0.3, 0.04), at(0.62, FLOOR + 0.22, 3.95), 0x2a2d33);
    put(B.matte, rbox(1.9, 0.34, 0.5, 0.1), at(0.1, FLOOR + 0.52, 4.95), 0x23262c); put(B.matte, rbox(0.62, 0.13, 0.2, 0.05), at(0.62, FLOOR + 0.75, 4.83, 0.3), 0x17191d); put(B.glow, new THREE.PlaneGeometry(0.42, 0.09), at(0.62, FLOOR + 0.765, 4.727, 0.25, Math.PI, 0), 0x3ab0ff); var sw = new THREE.TorusGeometry(0.225, 0.016, 8, 26); sw.rotateX(0.95); put(B.matte, sw, at(0.62, FLOOR + 0.80, 4.52), 0x101114); put(B.matte, cyl(0.025, 0.4, 8), at(0.62, FLOOR + 0.64, 4.66, 0.62), 0x101114); put(B.metal, rbox(0.16, 0.24, 0.12, 0.03), at(-0.5, FLOOR + 1.0, 3.12), 0xe8b62a);
    put(B.matte, rbox(0.9, 0.2, 0.05, 0.02), at(0, 2.56, 4.7), 0x17191d);
    var m = { paint: mesh(B.paint, M.paint), matte: mesh(B.matte, M.matte), metal: mesh(B.metal, M.metal), glow: mesh(B.glow, M.glow), glass: mesh(B.glass, M.glass) }; m.glass.castShadow = false; m.glass.renderOrder = 3; m.glow.castShadow = false; Object.keys(m).forEach(function (k) { body.add(m[k]); });
    // ---- двери: две створки, складываются гармошкой ----
    var doors = []; [[3.3, 4.48], [-0.70, 0.60]].forEach(function (d) { var L = d[1] - d[0], hw = L / 2; [0, 1].forEach(function (e) {
      var pv = new THREE.Group(), D = bins(); pv.position.set(-W + 0.025, 0, e ? d[1] : d[0]); var c = (e ? -1 : 1) * hw / 2; put(D.paint, rbox(0.035, SILL - 0.36, hw - 0.015, 0.008), at(0, (0.36 + SILL) / 2, c), COLS.cream); put(D.paint, rbox(0.04, 0.2, hw - 0.02, 0.004), at(-0.004, 1.06, c), COLS.rust); [-1, 1].forEach(function (k) { put(D.paint, rbox(0.035, WTOP - SILL, 0.05, 0.008), at(0, (SILL + WTOP) / 2, c + k * (hw / 2 - 0.032)), COLS.dark); }); put(D.paint, rbox(0.035, 0.06, hw - 0.015, 0.008), at(0, WTOP - 0.03, c), COLS.dark); put(D.glass, new THREE.BoxGeometry(0.008, WTOP - SILL - 0.05, hw - 0.1), at(0, (SILL + WTOP) / 2 - 0.02, c), 0xffffff); put(D.metal, cyl(0.012, 0.7, 6), at(0.035, 1.35, c + (e ? -1 : 1) * hw * 0.3), COLS.pole);
      pv.add(mesh(D.paint, M.paint)); var gl = mesh(D.glass, M.glass); gl.castShadow = false; gl.renderOrder = 3; pv.add(gl); pv.add(mesh(D.metal, M.metal)); body.add(pv); doors.push({ p: pv, e: e, a: 0, to: 0, k: d[0] > 1 ? 0 : 1 }); }); });
    // ---- колёса ----
    var wg = bins(); put(wg.matte, (function () { var t = cyl(WR, 0.27, HI ? 28 : 16); t.rotateZ(Math.PI / 2); return t; })(), at(0, 0, 0), 0x141518); [-1, 1].forEach(function (k) { var c = cyl(0.27, 0.02, 20); c.rotateZ(Math.PI / 2); put(wg.metal, c, at(k * 0.137, 0, 0), 0x9aa0a8); var h = cyl(0.1, 0.07, 12, 0.13); h.rotateZ(Math.PI / 2 * -k); put(wg.metal, h, at(k * 0.16, 0, 0), 0x6a6e76); for (var n = 0; n < 8; n++) { var a = n / 8 * 6.283, b = cyl(0.016, 0.03, 6); b.rotateZ(Math.PI / 2); put(wg.metal, b, at(k * 0.155, Math.sin(a) * 0.18, Math.cos(a) * 0.18), 0xc8ccd2); } });
    var gm = mesh(wg.matte, M.matte).geometry, gt = mesh(wg.metal, M.metal).geometry, wheels = []; [[1, AXF], [-1, AXF], [1, AXR], [-1, AXR]].forEach(function (p) { var st = new THREE.Group(), w = new THREE.Group(); st.position.set(p[0] * (W - 0.18), WR, p[1]); [new THREE.Mesh(gm, M.matte), new THREE.Mesh(gt, M.metal)].forEach(function (x) { x.castShadow = HI; w.add(x); }); st.add(w); R.add(st); wheels.push({ st: st, w: w, f: p[1] > 0 }); });
    // ---- табло и надписи ----
    function plate(t, w, h, x, y, z2, ry, k) { var p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: col(0xffffff).multiplyScalar(k || 1), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); p.position.set(x, y, z2); p.rotation.y = ry; body.add(p); return p; }
    function led(w, txt) { return signTex(w, 64, function (g, W0, H0) { g.fillStyle = "#0b0a08"; g.fillRect(0, 0, W0, H0); g.fillStyle = "#ffb02a"; g.font = "bold 42px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, W0 / 2, H0 / 2 + 3, W0 - 16); g.fillStyle = "rgba(0,0,0,.45)"; for (var a = 0; a < W0; a += 4) g.fillRect(a, 0, 1.4, H0); for (a = 0; a < H0; a += 4) g.fillRect(0, a, W0, 1.4); }); }
    plate(led(512, "24  " + TR("РЖАВАЯ ГАВАНЬ")), 1.5, 0.19, 0, 2.53, 5.285, 0, 1.6); plate(led(256, "24"), 0.5, 0.19, 0, 2.53, -5.285, Math.PI, 1.5); plate(led(512, "24  " + TR("РЖАВАЯ ГАВАНЬ")), 0.95, 0.12, -W - 0.004, 2.27, 2.6, -Math.PI / 2, 1.5);
    var name = signTex(1024, 128, function (g, a, b) { g.clearRect(0, 0, a, b); g.fillStyle = "#c8562a"; g.font = "italic 900 92px 'Barlow Condensed', Arial"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(TR("ГАВАНЬ") + TR("ТРАНС"), 16, b / 2 + 4, a - 32); }); plate(name, 2.6, 0.325, W + 0.007, 0.72, -0.6, Math.PI / 2); plate(name, 1.2, 0.15, -W - 0.007, 0.74, 1.27, -Math.PI / 2);
    var ad = signTex(512, 256, function (g, a, b) { var q2 = g.createLinearGradient(0, 0, a, b); q2.addColorStop(0, "#e01c24"); q2.addColorStop(1, "#7a0a12"); g.fillStyle = q2; g.fillRect(0, 0, a, b); g.fillStyle = "#fff"; g.font = "italic 900 92px 'Barlow Condensed', Arial"; g.textAlign = "center"; g.fillText(TR("НИТРО-КОЛА"), a / 2, 120, a - 40); g.font = "700 44px 'Barlow Condensed', Arial"; g.fillText(TR("Лети выше!"), a / 2, 190); }); plate(ad, 1.5, 0.62, 0, 1.0 + 0.72, -5.12, Math.PI).visible = false; plate(ad, 1.7, 0.62, W + 0.008, 0.76, -4.0 + 6.0, Math.PI / 2).scale.set(0.8, 0.8, 1);
    // фары и свет в салоне
    var gl2 = [], sp = new THREE.SpriteMaterial({ map: G.GLOW, color: col(0xfff0d0), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }); [-0.88, 0.88].forEach(function (x) { var s2 = new THREE.Sprite(sp); s2.scale.set(1.5, 1.5, 1); s2.position.set(x, 0.74, 5.35); body.add(s2); gl2.push(s2); });
    var lamp = new THREE.PointLight(0xffe2b0, 0, 6, 1.6); lamp.position.set(0, 2.5, 0.2); if (o.light) body.add(lamp);
    var BUS = { root: R, body: body, doors: doors, wheels: wheels, seats: seats, lamp: lamp, halo: sp, glow: m.glow, x: 0, y: 0, z: 0, h: 0, v: 0, spin: 0, steer: 0, ph: Math.random() * 9 };
    R.traverse(function (x) { if (x.isMesh) x.userData.bus = true; }); scene.add(R); return BUS;
  }
  function pose(B, dt, night) {
    B.ph += dt * (1.5 + Math.abs(B.v) * 0.5); var pitch = B.pitch || 0, y1 = G.H(B.x + Math.sin(B.h) * 2.6, B.z + Math.cos(B.h) * 2.6), y0 = G.H(B.x - Math.sin(B.h) * 2.9, B.z - Math.cos(B.h) * 2.9); B.y = (y0 + y1) / 2 + 0.04; B.pitch = -Math.atan2(y1 - y0, 5.5); void pitch;
    B.root.position.set(B.x, B.y, B.z); B.root.rotation.set(B.pitch, B.h, 0, "YXZ"); var k = clamp(Math.abs(B.v) / 12, 0, 1); B.body.position.y = Math.sin(B.ph * 2.1) * 0.008 * k + Math.sin(B.ph * 0.9) * 0.012 * k - (B.kneel || 0) * 0.07; B.body.rotation.z = Math.sin(B.ph * 1.3) * 0.004 * k + clamp((B.w || 0) * B.v * 0.004, -0.03, 0.03) + (B.kneel || 0) * 0.022; B.body.rotation.x = clamp(-(B.a || 0) * 0.006, -0.02, 0.02);
    B.spin += B.v * dt / WR; B.wheels.forEach(function (w) { w.w.rotation.x = B.spin; if (w.f) w.st.rotation.y = B.steer; });
    B.doors.forEach(function (d) { d.a += clamp(d.to - d.a, -dt * 1.3, dt * 1.3); var a = d.a * d.a * (3 - 2 * d.a) * 1.45; d.p.rotation.y = d.e ? a : -a; d.p.position.x = -W + 0.025 - d.a * 0.08; }); B.halo.opacity = night ? 0.85 : 0; B.lamp.intensity = night ? 0.9 : 0;
  }
  function doors(B, on) { if (!B.doors[0].to === !on) return; B.doors.forEach(function (d) { d.to = on ? 1 : 0; }); if (G.AU) G.AU.hiss(); }
  function drop(B) { scene.remove(B.root); B.root.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map !== G.GLOW) { o.material.map.dispose(); o.material.dispose(); } }); }

  G.bus = { build: build, pose: pose, doors: doors, drop: drop, SEATY: SEATY, FLOOR: FLOOR, W: W };
  return null;
});
