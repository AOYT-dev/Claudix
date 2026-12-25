    // ================= VR: ЗА РУЛЁМ =================
    (function () {
      if (!me) return;
      var HD = VR.head, L = VR.H[0], RH = VR.H[1], RIG = VR.rig, UPY = new THREE.Vector3(0, 1, 0), QPI = new THREE.Quaternion().setFromAxisAngle(UPY, Math.PI), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), a3 = new THREE.Vector3(), a4 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), e1 = new THREE.Euler(0, 0, 0, "YXZ");
      var V = VR.car = { ang: 0, hb: 0, C: null, lever: null, mir: [], mi: 0, hornT: 0 }, LOCK = 1.9;

      // ручник: рычаг справа от сиденья
      var levM = null; function lever(K) {
        if (K.lev !== undefined) return K.lev; if (K.bar || K.C.open) return (K.lev = null); if (!levM) levM = [new THREE.MeshStandardMaterial({ color: col(0x17181b), roughness: 0.75 }), new THREE.MeshStandardMaterial({ color: col(0xb8bcc4), roughness: 0.25, metalness: 0.9 }), new THREE.MeshStandardMaterial({ color: col(0xc8281e), roughness: 0.5 })];
        var g = new THREE.Group(), p = new THREE.Group(); g.position.set(K.e0.x * 0.16, K.e0.y - 0.60, K.e0.z + 0.06); var base = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.17), levM[0]); base.position.set(0, -0.03, 0.03); g.add(base); g.add(p);
        var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.010, 0.15, 10), levM[1]); rod.rotation.x = Math.PI / 2; rod.position.z = 0.075; p.add(rod); var gr = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.0155, 0.115, 14), levM[0]); gr.rotation.x = Math.PI / 2; gr.position.z = 0.19; p.add(gr); var bt = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.014, 10), levM[2]); bt.rotation.x = Math.PI / 2; bt.position.z = 0.253; p.add(bt);
        K.g.add(g); K.lev = { g: g, p: p }; return K.lev;
      }

      // ---------- зеркала: настоящее отражение того, что сзади ----------
      var MC = new THREE.PerspectiveCamera(); MC.matrixAutoUpdate = false; MC.near = 0.1; MC.far = 170;
      // нормаль стекла: ровно посередине между глазами водителя и дорогой сзади
      function bis(eye, at, side) { return new THREE.Vector3().copy(eye).sub(at).normalize().add(a4.set(side, -0.03, -1).normalize()).normalize(); }
      function turn(o, n, k) { var z = n.clone().multiplyScalar(k), x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); o.quaternion.setFromRotationMatrix(m1.makeBasis(x, y, z)); }
      function mirrors(C, K) {
        if (K.mir) return K.mir; K.mir = []; if (K.bar) return K.mir;
        function put(mesh, w, h, px) { var rt = new THREE.WebGLRenderTarget(px, Math.max(32, Math.round(px * h / w)), { encoding: THREE.sRGBEncoding, generateMipmaps: false, minFilter: THREE.LinearFilter }); rt.stencilBuffer = true; mesh.material = new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: false, fog: false, color: 0xd8dde2 }); K.mir.push({ m: mesh, w: w, h: h, rt: rt }); }
        K.g.traverse(function (o) { var p = o.geometry && o.geometry.parameters; if (o.isMesh && p && Math.abs(p.width - 0.236) < 1e-4 && Math.abs(p.height - 0.054) < 1e-4) { turn(o, bis(K.e0, o.position, 0), 1); put(o, p.width, p.height, VRQ ? 384 : 256); } });
        // боковые: на стойке у окна, со своим корпусом
        if (!K.C.open) [1, -1].forEach(function (sd) {
          var S = C.m.S, F = S.F, zm = (S.sideF != null ? S.sideF : K.e0.z + 0.74) - 0.12, z = zm - 0.118, y = F.belt(zm) + 0.112, x = sd * (F.half(zm) * 0.94 + 0.125), g = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.125, 0.05), levM ? levM[0] : new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.6 })), gl = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.105)); g.position.set(x, y, z); box.position.z = 0.028; g.add(box); gl.rotation.y = Math.PI; g.add(gl); turn(g, bis(K.e0, g.position, sd * 0.13), -1); K.g.add(g); put(gl, 0.18, 0.105, VRQ ? 256 : 160);
        });
        return K.mir;
      }
      var mT = 0; function mirDraw(C, K, dt) {
        var A = mirrors(C, K); if (!A.length || window.__NO_RENDER__) return; mT -= dt; if (mT > 0) return; mT = VRQ ? 0.025 : 0.05; var M; for (var n = 0; n < A.length; n++) { M = A[V.mi++ % A.length]; M.m.getWorldPosition(a1); a2.copy(a1).sub(HD.p).normalize(); if (a2.dot(HD.f) > 0.55) break; if (n === A.length - 1) return; }
        // глаз отражаем в плоскости стекла и смотрим оттуда ровно через рамку
        M.m.updateWorldMatrix(true, false); var e = M.m.matrixWorld.elements, X = a2.set(e[0], e[1], e[2]).normalize(), Y = a3.set(e[4], e[5], e[6]).normalize(), N = a4.set(e[8], e[9], e[10]).normalize(), dx = HD.p.x - a1.x, dy = HD.p.y - a1.y, dz = HD.p.z - a1.z, d = dx * N.x + dy * N.y + dz * N.z; if (d < 0.05) return; var u = dx * X.x + dy * X.y + dz * X.z, v = dx * Y.x + dy * Y.y + dz * Y.z, w = M.w / 2, h = M.h / 2;
        // камера стоит за стеклом, смотрит вдоль нормали (назад по ходу); её «вправо» = −X
        m1.set(-X.x, Y.x, -N.x, HD.p.x - 2 * d * N.x, -X.y, Y.y, -N.y, HD.p.y - 2 * d * N.y, -X.z, Y.z, -N.z, HD.p.z - 2 * d * N.z, 0, 0, 0, 1); MC.matrix.copy(m1); MC.matrixWorld.copy(m1); MC.matrixWorldInverse.copy(m1).invert(); MC.updateMatrixWorld = function () { }; var nr = d + 0.02, k = nr / d;
        MC.projectionMatrix.makePerspective((u - w) * k, (u + w) * k, (h - v) * k, (-h - v) * k, nr, MC.far); MC.projectionMatrixInverse.copy(MC.projectionMatrix).invert();
        var hid = [C.m.root, me.c.root, VR.vig, VR.dark, rain].concat(V.hide || []).filter(function (o) { return o.visible; }), au = scene.autoUpdate; hid.forEach(function (o) { o.visible = false; }); scene.autoUpdate = false; renderer.setRenderTarget(M.rt); renderer.render(scene, MC); renderer.setRenderTarget(null); scene.autoUpdate = au; hid.forEach(function (o) { o.visible = true; });
        var uv = M.m.geometry.attributes.uv; if (!M.fl) { M.fl = true; M.m.geometry = M.m.geometry.clone(); uv = M.m.geometry.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
      }

      // ---------- комната едет вместе с салоном ----------
      V.rig = function (dt, now) {
        var K = cockpit(true), C = car, vf = C.vf || 0; if (V.C !== C) { V.C = C; V.ang = 0; V.hb = 0; VR.seat0 = null; [L, RH].forEach(function (h) { if (h.hold && /wheel|lever/.test(h.hold.k)) h.hold = null; }); }
        if (!VR.seat0 && HD.ok) VR.seat0 = { p: HD.lp.clone(), yaw: VR.yawOf(HD.lq) }; var S = VR.seat0 || { p: HD.lp, yaw: 0 };
        K.t += dt; var yr = K.ph == null ? 0 : angD(C.h, K.ph) / Math.max(dt, 1e-3), ax = K.pv == null ? 0 : (vf - K.pv) / Math.max(dt, 1e-3); K.ph = C.h; K.pv = vf;
        if (K.dice) { var tg = -Math.atan(vf * yr / 9.81) * 0.9, tf = Math.atan(ax / 9.81) * 0.9; K.dv += ((tg - K.da) * 38 - K.dv * 2.2) * dt; K.da += K.dv * dt; K.dbv += ((tf - K.db) * 38 - K.dbv * 2.2) * dt; K.db += K.dbv * dt; K.dice.rotation.set(clamp(K.db, -1, 1), 0, clamp(K.da, -1, 1)); }
        if (K.spin && !K.bar) K.spin.rotation.z = V.ang; lever(K); if (K.lev) K.lev.p.rotation.x = -0.22 - V.hb * 0.62;
        K.ct = (K.ct || 0) - dt; if (K.ct <= 0) { K.ct = VRQ ? 0.1 : 0.16; K.C.cluster(K, cockInfo(C)); if ((V.rn = (V.rn || 0) + 1) % 8 === 1) K.C.radio(K); }
        C.m.root.updateMatrixWorld(true); K.eye.position.copy(K.e0); K.eye.rotation.set(0, Math.PI, 0, "YXZ"); K.eye.updateWorldMatrix(true, false); K.eye.getWorldPosition(a1); K.eye.getWorldQuaternion(q1);
        q2.setFromAxisAngle(UPY, -S.yaw); RIG.quaternion.copy(q1).multiply(q2); a2.copy(S.p).applyQuaternion(RIG.quaternion); RIG.position.copy(a1).sub(a2); VR.sync(); VR.rigYaw = VR.yawOf(RIG.quaternion);
        // аватар сидит так, чтобы его глаза были в точке водителя
        var R = me.c.root; R.updateMatrixWorld(true); me.c.head.getWorldPosition(a3); R.position.x += a1.x - a3.x - Math.sin(C.h) * 0.1; R.position.y += a1.y - a3.y - 0.1; R.position.z += a1.z - a3.z - Math.cos(C.h) * 0.1; R.updateMatrixWorld(true);
        mirDraw(C, K, dt); FP.yaw = C.h; if (FP.eye) FP.eye.copy(camera.position); void now;
      };
      // выходишь: стоим на месте, пока открывается дверь
      V.hold = function () { VR.sync(); };

      // ---------- руль, ручник, гудок ----------
      function grab(h, K) {
        var C = car, p = a1.copy(h.wp); if (K.spin) { var wg = K.spin.parent; a2.copy(p); wg.worldToLocal(a2); var r = Math.hypot(a2.x, a2.y), Rr = K.R || 0.18; if (!K.bar && Math.abs(r - Rr) < 0.085 && Math.abs(a2.z) < 0.11) { h.hold = { k: "wheel", a: Math.atan2(a2.y, a2.x), on: Math.atan2(a2.y, a2.x) - V.ang }; VR.buzz(h.i, 0.5, 25); return true; } }
        if (K.lev) { K.lev.p.updateWorldMatrix(true, false); a2.set(0, 0, 0.19); K.lev.p.localToWorld(a2); if (a2.distanceTo(p) < 0.12) { K.g.worldToLocal(a3.copy(p)); h.hold = { k: "lever", y: a3.y - V.hb * 0.13 }; VR.buzz(h.i, 0.5, 25); return true; } }
        if (K.bar) { a2.set(-h.sd * 0.27, 0.01, -0.03); C.m.bar.localToWorld(a2); if (a2.distanceTo(p) < 0.17) { h.hold = { k: "bar" }; VR.buzz(h.i, 0.5, 25); return true; } }
        // ручка двери изнутри
        doorIn(a2); if (a2.distanceTo(p) < 0.16) { if (Math.hypot(C.vx, C.vz) < 2.5) { VR.buzz(h.i, 0.7, 40); taps.use = 1; } return true; } return false;
      }
      function doorIn(o) { var K = FP.C && FP.C.m.cock; if (!K) return o.set(0, -99, 0); return K.g.localToWorld(o.set((car.wid / 2) * 0.86, K.e0.y - 0.36, K.e0.z + 0.22)); }
      V.step = function (dt) {
        if (me.mode !== "car" || !car) { [L, RH].forEach(function (h) { if (h.hold && /wheel|lever|bar/.test(h.hold.k)) h.hold = null; }); VR.gas = 0; VR.steer = 0; VR.hb = false; doorOut(dt); return; }
        var K = car.m.cock; if (!K) return; var ds = 0, n = 0, lev = false;
        [L, RH].forEach(function (h) {
          if (!menuOpen && h.tap.grip && !h.hold) grab(h, K); if (h.hold && !h.b.grip && /wheel|lever|bar/.test(h.hold.k)) { VR.buzz(h.i, 0.2, 15); h.hold = null; } if (!h.hold) return;
          if (h.hold.k === "wheel") { a2.copy(h.wp); K.spin.parent.worldToLocal(a2); var a = Math.atan2(a2.y, a2.x); ds += VR.wrap(a - h.hold.a); h.hold.a = a; n++; }
          else if (h.hold.k === "lever") { a3.copy(h.wp); K.g.worldToLocal(a3); var o = V.hb; V.hb = clamp((a3.y - h.hold.y) / 0.13, 0, 1); lev = true; if ((o < 0.5) !== (V.hb < 0.5)) { VR.buzz(h.i, 0.8, 30); if (AU && V.hb >= 0.5) AU.latch(0.6); } }
          else if (h.hold.k === "bar") { a2.copy(h.wp).sub(HD.p); n++; }
        });
        var sp = Math.abs(car.vf || 0);
        if (K.bar) { // мопед: наклоняешь руль руками, одна рука впереди другой
          if (L.hold && RH.hold) { K.g.worldToLocal(a1.copy(L.wp)); K.g.worldToLocal(a2.copy(RH.wp)); V.ang += (clamp((a1.z - a2.z) * 5, -1, 1) - V.ang) * Math.min(1, dt * 12); } else V.ang += (L.sx - V.ang) * Math.min(1, dt * 6); VR.steer = clamp(V.ang, -1, 1);
        } else {
          if (n) V.ang = clamp(V.ang + ds / n, -LOCK * 1.2, LOCK * 1.2); else if (Math.abs(L.sx) > 0.1) V.ang += clamp(L.sx * LOCK - V.ang, -dt * 7, dt * 7); else V.ang -= clamp(V.ang, -dt * (1.2 + Math.min(5, sp * 0.5)), dt * (1.2 + Math.min(5, sp * 0.5)));
          var s = clamp(V.ang / LOCK, -1, 1); VR.steer = Math.sign(s) * Math.pow(Math.abs(s), 1.2);
        }
        if (!lev) V.hb = Math.max(0, V.hb - dt * 5); VR.hb = V.hb > 0.5 || L.b.a; VR.gas = menuOpen ? 0 : clamp((RH.trig > 0.08 ? RH.trig : 0) - (L.trig > 0.08 ? L.trig : 0), -1, 1);
        // гудок: шлёпнуть по центру руля
        V.hornT -= dt; if (K.spin && !K.bar) [L, RH].forEach(function (h) { if (h.hold) return; a2.copy(h.wp); K.spin.parent.worldToLocal(a2); if (Math.hypot(a2.x, a2.y) < 0.075 && Math.abs(a2.z) < 0.07 && V.hornT <= 0) { V.hornT = 0.45; if (AU) AU.horn(0, 0.5, 1); VR.buzz(h.i, 0.6, 60); } });
        // кисть ложится на то, за что держится
        [L, RH].forEach(function (h) {
          if (!h.hold) return; var c = [0.75, 0.8, 0.92, 0.95, 0.95];
          if (h.hold.k === "wheel") { var wg = K.spin.parent, a = h.hold.a, r = K.R || 0.18; a2.set(Math.cos(a) * r, Math.sin(a) * r, 0); wg.localToWorld(a2); onRod(h, wg, a2, a3.set(Math.sin(a) * h.sd, -Math.cos(a) * h.sd, 0), a4.set(Math.cos(a), Math.sin(a), 0.3), c); }
          else if (h.hold.k === "lever") { K.lev.p.updateWorldMatrix(true, false); a2.set(0, 0, 0.19); K.lev.p.localToWorld(a2); onRod(h, K.lev.p, a2, a3.set(0, 0, 1), a4.set(0, 1, 0), c); }
          else if (h.hold.k === "bar") { a2.set(-h.sd * 0.27, 0.01, 0); car.m.bar.localToWorld(a2); onRod(h, car.m.bar, a2, a3.set(h.sd, 0, 0), a4.set(0, 1, -0.6), c); }
        });
      };
      // кисть на стержне: ax — куда большой палец, back — куда смотрит тыл (в осях o)
      var X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), OP = [{ p: new THREE.Vector3(), q: new THREE.Quaternion() }, { p: new THREE.Vector3(), q: new THREE.Quaternion() }];
      function onRod(h, o, p, ax, back, curl) {
        o.getWorldQuaternion(q1); Z.copy(ax).applyQuaternion(q1).normalize().negate(); X.copy(back).applyQuaternion(q1); X.addScaledVector(Z, -X.dot(Z)).normalize().multiplyScalar(h.sd); Y.crossVectors(Z, X); m1.makeBasis(X, Y, Z); var O = OP[h.i]; O.q.setFromRotationMatrix(m1); O.p.copy(p); h.show = { p: O.p, q: O.q, curl: curl };
      }
      VR.onRod = onRod;

      // ---------- снаружи: ручка двери ----------
      var knob = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 8, 24), new THREE.MeshBasicMaterial({ color: col(0x3ae0ff).multiplyScalar(1.5), transparent: true, opacity: 0.85, depthWrite: false })); knob.visible = false; knob.renderOrder = 6; scene.add(knob); V.hide = [knob];
      function handleAt(D, o) { var s = D.seat || (D.B && D.B.seat), w = D.wid / 2 + 0.03, z = (s ? s.z : 0) - 0.34, c = Math.cos(D.h), n = Math.sin(D.h); return o.set(D.x + c * w + n * z, D.y + (D.moped ? 0.8 : 0.86), D.z - n * w + c * z); }
      var nearT = 0, nearV = null; function doorOut(dt) {
        knob.visible = false; if (me.mode !== "foot" || menuOpen || (STO && STO.use)) { nearV = null; return; } if ((nearT -= dt) <= 0) { nearT = 0.15; nearV = nearVeh(); }
        [L, RH].forEach(function (h) { if (h.hold && h.hold.k === "door") { var D = h.hold.D; if (!h.b.grip) { if (h.hold.a < 0.5) doorSet(D, 1, false, 0); h.hold = null; return; } K_pull(h, D); } });
        if (!nearV) return; handleAt(nearV, knob.position); knob.visible = true; knob.rotation.y = nearV.h + Math.PI / 2; knob.scale.setScalar(1 + Math.sin(performance.now() / 180) * 0.08);
        [L, RH].forEach(function (h) { if (h.hold || !h.tap.grip || h.wp.distanceTo(knob.position) > 0.24) return; VR.buzz(h.i, 0.7, 35); h.hold = { k: "door", D: nearV, p: h.wp.clone(), a: 0 }; });
      }
      function K_pull(h, D) { // тянешь на себя — дверь идёт за рукой
        a1.copy(h.wp).sub(h.hold.p); var out = a1.x * Math.cos(D.h) - a1.z * Math.sin(D.h), back = -(a1.x * Math.sin(D.h) + a1.z * Math.cos(D.h)); h.hold.a = clamp((Math.max(out, 0) + Math.max(back, 0) * 0.5) / 0.28, 0, 1); if (D.m && doorOf(D, 1, false)) doorSet(D, 1, false, h.hold.a); if (h.hold.a > 0.75 && !h.hold.go) { h.hold.go = true; h.hold = null; VR.buzz(h.i, 1, 50); taps.use = 1; }
      }
      V.off = function () { knob.visible = false; };
    })();
