    // ================= VR: ОРУЖИЕ С ПОЯСА И КУЛАКИ =================
    (function () {
      if (!me) return;
      var HD = VR.head, L = VR.H[0], RH = VR.H[1], a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), a3 = new THREE.Vector3(), a4 = new THREE.Vector3(), d1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), UPY = new THREE.Vector3(0, 1, 0), QPI = new THREE.Quaternion().setFromAxisAngle(UPY, Math.PI), QDN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
      var HG = ["pistol", "revolver", "smg", "taser"], LG = ["rifle", "shotgun", "sniper", "mg", "launcher"], ML = ["bat", "wrench", "pan"], TW = ["grenade", "smoke"];
      // места на теле: вправо, вниз от глаз, вперёд
      var SL = [{ n: "hipR", L: HG, k: 0, at: [0.23, -0.63, 0.03], r: 0.21, see: 1 }, { n: "hipL", L: HG, k: 1, at: [-0.23, -0.63, 0.03], r: 0.21, see: 1 }, { n: "backR", L: LG, k: 0, at: [0.20, -0.02, -0.14], r: 0.24 }, { n: "backL", L: LG, k: 1, at: [-0.20, -0.02, -0.14], r: 0.24 }, { n: "chest", L: TW, k: 0, at: [-0.12, -0.34, 0.17], r: 0.13, see: 1 }, { n: "belt", L: ML, k: 0, at: [0.0, -0.66, -0.20], r: 0.2, see: 1 }];
      var A = VR.arm = { S: null, ST: {}, SL: SL }, vg = new THREE.Mesh(new THREE.BufferGeometry(), WMAT), S = null, mag = null, magK = "", old = null, hintT = 0, cdL = 0; vg.visible = false; vg.frustumCulled = false; scene.add(vg); VR.opt.sl = VR.opt.sl || {};
      SL.forEach(function (s) { if (!s.see) return; s.m = new THREE.Mesh(new THREE.BufferGeometry(), WMAT); s.m.visible = false; scene.add(s.m); });
      function own(s) { return s.L.filter(function (id) { return INV.w[id] && !(WEAP[id].kind === "throw" && INV.w[id][1] <= 0); }); }
      function slotId(s) { var o = own(s), p = VR.opt.sl[s.n]; if (p && o.indexOf(p) >= 0) return p; var pair = SL.filter(function (q) { return q !== s && q.L === s.L; })[0], tk = pair && VR.opt.sl[pair.n]; o = o.filter(function (id) { return id !== tk; }); return o[s.k] || (s.k ? null : o[0]) || null; }
      A.slotId = slotId; A.held = function (i) { return S && S.h === i; };
      // выбранное в меню оружие ложится на своё место
      A.put = function (id) { var s = SL.filter(function (q) { return q.L.indexOf(id) >= 0; })[0]; if (s) { SL.forEach(function (q) { if (VR.opt.sl[q.n] === id) delete VR.opt.sl[q.n]; }); VR.opt.sl[s.n] = id; VR.save(); } };
      function st(id) { return A.ST[id] || (A.ST[id] = { out: false, cock: false }); }
      function setGun(id) { var c = me.c; if (c.gunM !== vg) { if (c.gunM && c.gunM.parent) c.gunM.parent.remove(c.gunM); c.gunM = vg; scene.add(vg); c.gunId = null; } if (c.gunId !== id) { gunParts(c, id); c.gunId = id; vg.scale.setScalar(1); } vg.visible = true; }
      function draw(id, h) { if (S) away(); S = A.S = { id: id, h: h.i, W: WEAP[id], two: false, kp: 0, kb: 0 }; h.hold = { k: "gun" }; pickW(id); setGun(id); me.A.gun = me.A.gun || {}; me.A.gun.id = id; me.A.gun.kick = 0; VR.buzz(h.i, 0.7, 40); if (WEAP[id].kind === "gun" && INV.w[id][0] <= 0) hint(); }
      function away() { if (!S) return; var h = VR.H[S.h], o = VR.H[1 - S.h]; if (h.hold && h.hold.k === "gun") h.hold = null; if (o.hold && /fore|slide/.test(o.hold.k)) o.hold = null; if (S.W.kind === "gun" && AU) AU.latch(0.4); S = A.S = null; vg.visible = false; if (me.A.gun) me.A.gun.id = "fists"; me.rlT = 0; if (INV.cur !== "fists") { INV.cur = "fists"; hudGun(true); invSave(); } }
      function hint() { if (VR.ui && hintT <= 0) { hintT = 6; VR.ui.note(S && WSM.mag[S.id] ? "Жми B, возьми магазин на поясе и вставь" : "Возьми патроны на поясе и поднеси к пушке", 4); } }
      // ---------- магазины и патроны в руке ----------
      var shG = new THREE.CylinderGeometry(0.0095, 0.0095, 0.062, 10), shM = new THREE.MeshStandardMaterial({ color: col(0xb83028), roughness: 0.5 }), brM = new THREE.MeshStandardMaterial({ color: col(0xd8a840), roughness: 0.3, metalness: 0.8 });
      function magMesh(id) { if (mag && magK === id) return mag; if (mag) scene.remove(mag); magK = id; mag = new THREE.Group(); var g = WSM.geo(id, "mag"), p = WSM.mag[id]; if (g && p) { var m = new THREE.Mesh(g, WMAT); m.position.set(-p[0], -p[1], -p[2]); mag.add(m); } else { var n = id === "revolver" ? 6 : 1; for (var i = 0; i < n; i++) { var s = new THREE.Mesh(shG, id === "revolver" ? brM : shM), a = i / n * 6.283; s.position.set(n > 1 ? Math.cos(a) * 0.014 : 0, 0, n > 1 ? Math.sin(a) * 0.014 : 0); if (n > 1) s.scale.setScalar(0.62); if (id === "launcher") s.scale.set(2.1, 1.1, 2.1); mag.add(s); } } mag.visible = false; scene.add(mag); return mag; }
      function port(id, o) { var p = WSM.mag[id]; if (p) o.set(p[0], p[1], p[2]); else if (id === "shotgun") o.set(0, 0.02, 0.10); else o.set(0, 0.05, 0.06); return vg.localToWorld(o); }
      function slideAt(id, o) { var p = WSM.port[id]; if (!p) return null; o.set(0, p[0] + 0.012, p[1] - 0.075); return vg.localToWorld(o); }
      var falls = []; function dropMag(id) { var g = WSM.geo(id, "mag"); if (!g) return; var m = new THREE.Mesh(g, WMAT); m.position.copy(vg.position); m.quaternion.copy(vg.quaternion); scene.add(m); falls.push({ m: m, v: -0.4, t: 4 }); }
      function eject() { var a = INV.w[S.id], t = st(S.id); if (t.out || VR.opt.rel) { quick(); return; } if (a[0] >= S.W.mag) return; if (!WSM.mag[S.id]) { hint(); return; } a[1] += a[0]; if (a[0] === 0) t.cock = !!WSM.port[S.id]; a[0] = 0; t.out = true; dropMag(S.id); if (AU) AU.reload(); VR.buzz(S.h, 0.6, 30); hudGun(true); invSave(); }
      function insert(h) { var a = INV.w[S.id], t = st(S.id), W0 = S.W, one = S.id === "shotgun" || S.id === "launcher"; if (one) { if (a[0] >= W0.mag || a[1] <= 0) return; a[0]++; a[1]--; } else { if (!t.out && WSM.mag[S.id]) { if (a[0] === 0) t.cock = !!WSM.port[S.id]; a[1] += a[0]; a[0] = 0; dropMag(S.id); } var n = Math.min(W0.mag - a[0], a[1]); a[0] += n; a[1] -= n; t.out = false; } if (AU) AU.reload(1); VR.buzz(h.i, 0.9, 40); VR.buzz(S.h, 0.7, 40); h.hold = null; h.cd = 0.25; hudGun(true); invSave(); }
      function quick() { var a = INV.w[S.id], t = st(S.id), n = Math.min(S.W.mag - a[0], a[1]); if (n <= 0) return; a[0] += n; a[1] -= n; t.out = t.cock = false; me.shotT = 0.5; if (AU) AU.reload(1); VR.buzz(S.h, 0.6, 40); hudGun(true); invSave(); }

      // ---------- пушка в руке ----------
      var OS = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
      function hold(dt, now) {
        var h = VR.H[S.h], o = VR.H[1 - S.h], id = S.id, W0 = S.W, a = INV.w[id], G = me.A.gun, t = st(id), gun = W0.kind === "gun";
        if (!h.b.grip || !h.ok) { if (W0.kind === "throw") toss(h, now); away(); return; } hintT -= dt;
        if (gun) {
          q1.copy(h.q).multiply(QPI); a1.copy(h.wp);
          if (o.hold && o.hold.k === "fore") { if (!o.b.grip) o.hold = null; else { d1.copy(o.wp).sub(h.wp); if (d1.length() > 0.12 && d1.dot(a2.set(0, 0, 1).applyQuaternion(q1)) > 0.05) { a3.set(0, 1, 0).applyQuaternion(q1); d1.normalize(); a4.crossVectors(a3, d1).normalize(); a3.crossVectors(d1, a4); m1.makeBasis(a4, a3, d1); q1.setFromRotationMatrix(m1); } } }
          S.two = !!(o.hold && o.hold.k === "fore"); G.kick = (G.kick || 0) * Math.exp(-dt * (S.two ? 16 : 11)); q2.setFromAxisAngle(a2.set(1, 0, 0), -G.kick * (S.two ? 0.045 : 0.085)); vg.quaternion.copy(q1).multiply(q2); a2.set(0, 0, -G.kick * 0.02).applyQuaternion(q1); vg.position.copy(a1).add(a2); vg.updateMatrixWorld(true);
          setGun(id); G.id = id; G.rl = 0; G.aim = 1; gunLive(me.c, G, id, dt); var P = me.c.gunP; if (P.mag) P.mag.visible = !t.out; if (P.slide && t.cock) P.slide.position.z = -(WSM.run[id] || 0) * (S.pull || 0) - (t.cock && !(S.pull > 0) ? (WSM.run[id] || 0) : 0);
          VR.onRod(h, vg, vg.localToWorld(a2.set(0, -0.030, -0.014)), a3.set(0, 0.965, 0.26), a4.set(-h.sd, 0, 0), [0.62, 0.28 + h.trig * 0.45, 0.80, 0.84, 0.88]);
          if ((h.tap.b || (S.h === 0 && h.tap.a)) && !menuOpen) eject();
          fire(h, a, t, G, now); other(h, o, t, a);
        } else {
          vg.quaternion.copy(h.wq).multiply(QPI); vg.position.copy(h.wp); setGun(id); G.id = id; vg.updateMatrixWorld(true); h.show = { p: OS.p.copy(h.wp), q: OS.q.copy(h.wq), curl: [0.8, 0.85, 0.9, 0.92, 0.94] };
          if (W0.kind === "melee") swing(h, W0, now, dt);
        }
      }
      function fire(h, a, t, G, now) {
        var W0 = S.W, tr = h.b.trig && !menuOpen, fresh = h.tap.trig && !menuOpen; if (!tr || me.shotT > 0) return; if (!W0.auto && !fresh) return;
        if (t.out || a[0] <= 0 || t.cock) { if (fresh) { if (AU) AU.click(); VR.buzz(h.i, 0.3, 15); if (t.cock && a[0] > 0) { if (VR.ui) VR.ui.note("Передёрни затвор: схвати сверху и потяни назад", 3); } else if (a[1] > 0) hint(); else toast(TR("Патроны кончились. Арсенал у гаража"), "bad"); } return; }
        a[0]--; me.shotT = W0.rate; me.quiet = 0; if (!vg.geometry.boundingBox) vg.geometry.computeBoundingBox(); a1.set(0, 0.066, vg.geometry.boundingBox.max.z); vg.localToWorld(a1); d1.set(0, 0, 1).applyQuaternion(q1); help(a1, d1, W0);
        fireShot(W0, [a1.x, a1.y, a1.z], [d1.x, d1.y, d1.z], me, W0.spread * (S.two ? 0.35 : 0.7), now); G.kick = Math.min(2.4, (G.kick || 0) + W0.rec); VR.buzz(h.i, clamp(0.35 + W0.rec * 0.3, 0, 1), 30 + W0.rec * 25); if (S.two) VR.buzz(1 - h.i, 0.35, 25); shake = 0; if (a[0] <= 0) { t.cock = false; hint(); } hudGun();
      }
      // самую малость доводим ствол, если ты и так почти попал
      function help(p, d, W0) { var best = null, bs = 0.035; function chk(o) { a2.set(o.x - p.x, o.y + 1.15 - p.y, o.z - p.z); var l = a2.length(); if (l < 1.5 || l > W0.rng) return; a2.multiplyScalar(1 / l); var an = Math.acos(clamp(a2.dot(d), -1, 1)); if (an < bs) { bs = an; best = a2.clone(); } } OFF.forEach(function (o) { if (!/down|fly/.test(o.st)) chk(o); }); PEDS.forEach(function (o) { if (o.st === "fight" || o.st === "ord") chk(o); }); if (best) d.lerp(best, 0.55).normalize(); }
      function other(h, o, t, a) {
        var id = S.id; if (o.hold && o.hold.k === "mag") { magMesh(id).visible = true; mag.quaternion.copy(o.wq).multiply(q2.setFromAxisAngle(a2.set(1, 0, 0), -Math.PI / 2)); mag.position.copy(o.wp); port(id, a2); var d = a2.distanceTo(o.wp); if (d < 0.13) { mag.position.lerp(a2, 1 - d / 0.13); mag.quaternion.slerp(vg.quaternion, 1 - d / 0.13); } if (d < 0.07) insert(o); else if (!o.b.grip) o.hold = null; }
        else if (o.hold && o.hold.k === "slide") { if (!o.b.grip) { S.pull = 0; o.hold = null; } else { a2.copy(o.wp); vg.worldToLocal(a2); S.pull = clamp((o.hold.z - a2.z) / 0.055, 0, 1); if (S.pull > 0.8 && t.cock) { t.cock = false; S.pull = 0; o.hold = null; if (AU) AU.reload(1); VR.buzz(o.i, 0.9, 40); VR.buzz(S.h, 0.6, 30); } slideAt(id, a2); if (o.hold) VR.onRod(o, vg, a2, a3.set(o.sd, 0, 0), a4.set(0, 1, 0), [0.7, 0.7, 0.75, 0.8, 0.8]); } }
        else if (o.hold && o.hold.k === "fore") { var f = FORE[id] || 0.02; a2.set(0, S.W.hold === "one" ? -0.03 : -0.004, S.W.hold === "one" ? 0.03 : f - (me.A.gun.pump || 0)); vg.localToWorld(a2); VR.onRod(o, vg, a2, a3.set(0, S.W.hold === "one" ? 1 : 0.1, S.W.hold === "one" ? 0.2 : 1), a4.set(S.W.hold === "one" ? -o.sd : -o.sd * 0.5, S.W.hold === "one" ? 0 : -1, 0), [0.35, 0.62, 0.66, 0.68, 0.7]); }
        if (!o.tap.grip || o.hold || menuOpen) return;
        var need = a[0] < S.W.mag || t.out; VR.bodyPt(a3, 0, -0.62, 0.16); if (need && a[1] > 0 && (o.wp.distanceTo(a3) < 0.25 || (hip(o) && !slotNear(o)))) { o.hold = { k: "mag" }; magMesh(id); VR.buzz(o.i, 0.5, 25); return; }
        if (t.cock && slideAt(id, a2) && a2.distanceTo(o.wp) < 0.12) { a3.copy(o.wp); vg.worldToLocal(a3); o.hold = { k: "slide", z: a3.z }; VR.buzz(o.i, 0.5, 20); return; }
        a2.set(0, -0.01, FORE[id] || 0.03); vg.localToWorld(a2); if (a2.distanceTo(o.wp) < 0.17) { o.hold = { k: "fore" }; VR.buzz(o.i, 0.4, 20); }
      }
      function hip(o) { VR.bodyPt(a3, o.sd * 0.23, -0.63, 0.03); return o.wp.distanceTo(a3) < 0.2; }
      function slotNear(h) { var b = null, bd = 9; SL.forEach(function (s) { VR.bodyPt(a4, s.at[0], s.at[1], s.at[2]); var d = a4.distanceTo(h.wp); if (d < s.r && d < bd) { var id = slotId(s); if (id && !(S && S.id === id)) { bd = d; b = s; } } }); return b; }

      // ---------- бита, ключ, сковородка, граната ----------
      function swing(h, W0, now, dt) {
        S.cd = (S.cd || 0) - dt; a1.set(0, 0, W0.reach * 0.62).applyQuaternion(vg.quaternion).add(vg.position); var v = S.tip ? a2.copy(a1).sub(S.tip).multiplyScalar(1 / Math.max(dt, 1e-3)) : a2.set(0, 0, 0), sp = v.length(); S.tip = (S.tip || new THREE.Vector3()).copy(a1); if (sp < 3 || sp > 60) return; if (sp > 5 && !S.sw) { S.sw = true; if (AU) AU.swoosh(); } if (sp < 4) S.sw = false; if (S.cd > 0) return;
        for (var k = 0; k <= 2; k++) { a3.copy(vg.position).lerp(a1, 0.4 + k * 0.3); var T = bodyAt(a3, 0.16); if (T) { S.cd = 0.38; var l = Math.hypot(v.x, v.z) || 1; smack(T, W0.dmg * clamp(sp / 8, 0.5, 1.35), v.x / l, v.z / l, { push: W0.push, knock: 1 }, "hook", now); if (T.p.st === "down") T.p.ko = true; if (AU) { if (W0.snd === "bong") AU.bong(); else AU.punch(1); } VR.buzz(h.i, 1, 60); return; } }
        eachVeh(a1.x, a1.z, 4, function (V) { if (S.cd > 0 || !inVeh(V, a1.x, a1.z, 0) || a1.y - V.y > 1.5) return; S.cd = 0.45; vehDmg(V, W0.dmg * 0.4, me); for (var i = 0; i < 4; i++) puff(a1.x, a1.y, a1.z, (Math.random() - 0.5) * 4, 1.5, (Math.random() - 0.5) * 4, SPK, 1, 0.07, 0.03, 0.2, -9); if (V.st === "park" && !(V.alarm > 0) && Math.random() < 0.5) V.alarm = 8; if (V.drv) scareDriver(V); if (AU) AU.punch(0.8); VR.buzz(h.i, 0.9, 50); });
      }
      function toss(h, now) { var a = INV.w[S.id], v = h.v, sp = v.length(); if (sp < 0.9 || a[1] <= 0) return; a[1]--; var k = 1.75; PROJ.push({ k: S.W.proj, x: h.wp.x, y: h.wp.y, z: h.wp.z, vx: v.x * k, vy: v.y * k + 0.6, vz: v.z * k, t: 0, who: me, m: projMesh(S.W.proj) }); me.quiet = 0; if (AU) AU.swoosh(); invSave(); hudGun(true); void now; }
      function bodyAt(p, r) { var T = null; function chk(o, off) { if (T || /down|fly|off/.test(o.st)) return; var y = p.y - o.y, d = Math.hypot(o.x - p.x, o.z - p.z); if (y > 0.35 && y < 1.9 && d < (y > 1.42 ? 0.16 : 0.24) + r) T = { p: o, off: off, head: y > 1.42 }; } PEDS.forEach(function (o) { if (o.cd < 6) chk(o, false); }); OFF.forEach(function (o) { chk(o, true); }); return T; }
      function smack(T, dmg, nx, nz, D, kind, now) { me.quiet = 0; if (T.off) offHurt(T.p, dmg * 1.3, nx, nz, me, now, { melee: D.push }); else pedHit(T.p, dmg, nx, nz, D, kind, now); }

      // ---------- кулаки: бьёшь по-настоящему ----------
      function fists(dt, now) {
        [L, RH].forEach(function (h) {
          h.cd = (h.cd || 0) - dt; if (h.hold || !h.ok || h.cd > 0) return; var sp = h.v.length(); if (sp < (h.grip > 0.4 || h.trig > 0.4 ? 1.05 : 1.45)) return; a1.set(0, -0.05, 0).applyQuaternion(h.wq).add(h.wp); var T = bodyAt(a1, 0.17); if (!T) return;
          var v = h.v, l = Math.hypot(v.x, v.z), fx = T.p.x - HD.p.x, fz = T.p.z - HD.p.z, fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl; var fw = (v.x * fx + v.z * fz) / sp; if (fw < -0.2) return; var kind = v.y > sp * 0.6 ? "upper" : fw < 0.62 ? "hook" : h.i ? "cross" : "jab", D = ACTS[kind], pw = clamp(sp / 3.4, 0.55, 1.7), nx = l > 0.3 ? v.x / l * 0.4 + fx * 0.6 : fx, nz = l > 0.3 ? v.z / l * 0.4 + fz * 0.6 : fz;
          h.cd = 0.24; smack(T, D.dmg * pw * (T.head ? 1.35 : 1), nx, nz, D, kind, now); if (AU) AU.punch(pw > 1.1 ? 1 : 0.6); VR.buzz(h.i, clamp(0.4 + pw * 0.4, 0, 1), 55);
        });
        // блок: оба кулака перед лицом
        function up(h) { return h.ok && !h.hold && h.wp.y > HD.p.y - 0.30 && h.wp.distanceTo(HD.p) < 0.46 && h.grip > 0.4; } VR.guard = up(L) && up(RH);
      }

      // ---------- кадр ----------
      A.off = function () { away(); vg.visible = false; SL.forEach(function (s) { if (s.m) s.m.visible = false; }); if (mag) mag.visible = false; if (me.c.gunM === vg) { me.c.gunM = null; me.c.gunId = null; me.c.gunP = null; } };
      A.step = function (dt, now) {
        falls = falls.filter(function (f) { f.t -= dt; f.v -= 9.8 * dt; f.m.position.y += f.v * dt; var g = gY(f.m.position.x, f.m.position.z, H(f.m.position.x, f.m.position.z)) + 0.02; if (f.m.position.y < g) { f.m.position.y = g; f.v = 0; } if (f.t <= 0) scene.remove(f.m); return f.t > 0; });
        var foot = me.mode === "foot" && W.arrested <= 0, magOn = false; VR.guard = false; if (!foot) { if (S) away(); SL.forEach(function (s) { if (s.m) s.m.visible = false; }); vg.visible = false; if (mag) mag.visible = false; [L, RH].forEach(function (h) { if (h.hold && /gun|mag|fore|slide/.test(h.hold.k)) h.hold = null; }); return; }
        if (S && (!INV.w[S.id] || (S.W.kind === "throw" && INV.w[S.id][1] <= 0))) away();
        if (!menuOpen) [L, RH].forEach(function (h) {
          var s = slotNear(h); if (s !== h.near) { h.near = s; if (s && !h.hold) VR.buzz(h.i, 0.25, 15); } if (!s || h.hold) return;
          // рука на кобуре: стиком вбок меняешь, что в ней лежит
          if (Math.abs(h.sx) > 0.7 && !h.cyc && h.i === 1) { h.cyc = true; h.snap = true; var o = own(s), i = o.indexOf(slotId(s)); if (o.length > 1) { VR.opt.sl[s.n] = o[(i + (h.sx > 0 ? 1 : -1) + o.length) % o.length]; VR.save(); if (VR.ui) VR.ui.note(WEAP[slotId(s)].n, 1.4); VR.buzz(1, 0.4, 20); } } else if (Math.abs(h.sx) < 0.4) h.cyc = false;
          if (h.tap.grip && !(S && S.h !== h.i && s.at[1] < -0.5 && S.W.kind === "gun" && INV.w[S.id][0] < S.W.mag && INV.w[S.id][1] > 0)) draw(slotId(s), h);
        });
        if (S) hold(dt, now); else if (vg.visible) vg.visible = false; if (!S) fists(dt, now); magOn = [L, RH].some(function (h) { return h.hold && h.hold.k === "mag"; }); if (mag && !magOn) mag.visible = false;
        SL.forEach(function (s) { if (!s.m) return; var id = slotId(s); if (!id || (S && S.id === id)) { s.m.visible = false; return; } if (s.id !== id) { s.id = id; s.m.geometry = weapGeo(id); } s.m.visible = true; VR.bodyPt(s.m.position, s.at[0] * 0.86, s.at[1] + (s.n === "belt" ? 0 : 0.02), s.at[2] - 0.06); q1.setFromAxisAngle(UPY, VR.bodyYaw); s.m.quaternion.copy(q1).multiply(QDN); });
      };
    })();
