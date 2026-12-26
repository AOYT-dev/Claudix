    // ================= VR: ТЫ В ГОРОДЕ =================
    (function () {
      if (!me) return;
      var HD = VR.head, L = VR.H[0], RH = VR.H[1], RIG = VR.rig, UPY = new THREE.Vector3(0, 1, 0), bodyYaw = 0, HM = null, hmN = -1, last = { mode: "", x: 0, z: 0 }, t0 = 0, run = false, vrNow = 0;
      var a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), a3 = new THREE.Vector3(), a4 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), QPI = new THREE.Quaternion().setFromAxisAngle(UPY, Math.PI);
      VR.gas = 0; VR.steer = 0; VR.hb = false; VR.guard = false; VR.bodyYaw = 0;

      // ---------- кисти в цвет твоего аватара ----------
      function hands() {
        if (HM && hmN === drN) return HM; if (HM) HM.forEach(function (h) { [h.g, h.fore, h.up].forEach(function (o) { scene.remove(o); }); h.m.geometry.dispose(); h.fore.geometry.dispose(); h.up.geometry.dispose(); });
        hmN = drN; var ml = myLook(), sp = ml.spec, o = { skin: ml.look.face.skin != null ? ml.look.face.skin : 0xe6bb98, top: sp.topC, bare: sp.top === "tee" };
        HM = [VRHand.make(-1, o), VRHand.make(1, o)]; HM.forEach(function (h) { [h.g, h.fore, h.up].forEach(function (q) { q.visible = false; scene.add(q); }); }); return HM;
      }
      function armsHide(on) { var c = me.c, k = on ? 0.0001 : 1; [c.armL, c.armR].forEach(function (a) { if (a) a.scale.setScalar(k); }); (c.handO || []).concat(c.handF || []).forEach(function (o) { if (on) o.visible = false; }); if (!on) c.fistOn = null; }

      // ---------- вход и выход ----------
      VR.onStart = function () {
        FP.on = true; FP.live = true; CH.yawOff = 0; hands(); VR.rigYaw = CF.yaw + Math.PI; bodyYaw = CF.yaw; last.mode = ""; t0 = performance.now(); run = false; if (typeof audioOn === "function") try { audioOn(); } catch (e) { /* звук включится по нажатию */ }
        document.body.classList.add("invr"); VR.black = 1; VR.blackTo = 0; if (VR.ui) VR.ui.start(); VR.tp = false;
        // сразу в город, без заставки и без окон: люди рядом, руки работают
        STORY.seen = 1; saveSave(); PEDS.forEach(function (p) { if (p.st === "walk" && !p.fixed) placePed(p, [me.x, me.z]); }); setTimeout(function () { if (VR.on) card("Ржавая Гавань", "B — меню и сюжет. Нажми правый стик — вид сзади", 7); }, 900);
      };
      VR.onEnd = function () {
        fpOff(); armsHide(false); HM && HM.forEach(function (h) { h.g.visible = h.fore.visible = h.up.visible = false; }); joy.x = joy.y = 0; joy.run = false; VR.gas = VR.steer = 0; VR.hb = false; me.A.crouch = 0; if (VR.arm) VR.arm.off(); if (VR.car) VR.car.off(); if (VR.ui) VR.ui.stop();
        document.body.classList.remove("invr"); $("vrGate").hidden = false; var s = VR.sum(); if (s) { $("vrSum").hidden = false; $("vrSum").textContent = TR("Замер") + ": " + s.fps + " " + TR("к/с") + ", " + TR("просадок") + " " + s.low + "%, " + TR("команд") + " " + s.calls + ", " + TR("чёткость") + " " + Math.round(s.scale * 100) + "%"; }
      };
      // открыл меню шлема или снял его — игра на паузе, звук молчит
      VR.onHush = function (h) { if (!AU || !AU.ac) return; try { if (h) AU.ac.suspend(); else AU.ac.resume(); } catch (e) { /* ничего */ } };
      VR.gate = function () {
        var b = $("vrGo"), m = $("vrMsg"); function no(t) { m.textContent = TR(t); b.disabled = true; }
        VR.ready().then(function (ok) { if (!ok) { no(navigator.xr ? "Шлем не найден. Открой эту страницу в браузере шлема Meta Quest." : "Этот браузер не умеет VR. Открой эту страницу в шлеме Meta Quest."); return; } m.textContent = TR("Надень шлем, возьми контроллеры, встань на свободное место и жми кнопку."); b.disabled = false; });
        b.addEventListener("click", function () { b.disabled = true; VR.enter().then(function () { b.disabled = false; $("vrGate").hidden = true; }).catch(function (e) { b.disabled = false; m.textContent = TR("Не получилось войти") + ": " + (e && e.message || e); }); });
      };

      // ---------- ходьба ----------
      function canGo(x, z) {
        if (me.mode === "room") { var Q = ROOM, u = x - Q.x, w = z - Q.z, q = 0.2; return Math.abs(u) < Q.w / 2 - q && Math.abs(w) < Q.d / 2 - q && !Q.col.some(function (c) { return u > c[0] - q && u < c[2] + q && w > c[1] - q && w < c[3] + q; }); }
        return !meBlocked(x, z);
      }
      function footRig(dt) {
        // настоящие шаги по комнате двигают тебя и в городе
        a1.set(HD.lp.x - HD.pp.x, 0, HD.lp.z - HD.pp.z).applyAxisAngle(UPY, VR.rigYaw); var l = Math.hypot(a1.x, a1.z);
        if (l > 1e-5 && l < 0.5 && me.mode !== "down" && !VR.cal) { if (canGo(me.x + a1.x, me.z + a1.z)) { me.x += a1.x; me.z += a1.z; } else if (canGo(me.x + a1.x, me.z)) me.x += a1.x; else if (canGo(me.x, me.z + a1.z)) me.z += a1.z; }
        VR.stand(me.x, me.y, me.z);
      }
      // ---------- автобус: комната едет вместе с креслом ----------
      var busR = null, qb = new THREE.Quaternion(); function busRig() {
        var Rd = GX.ride; if (!Rd) { if (busR) { busR = null; VR.black = 1; VR.rigYaw = me.h + Math.PI - VR.yawOf(HD.lq); } VR.stand(me.x, me.y, me.z); return; } if (busR !== Rd.body) { busR = Rd.body; VR.seat0 = null; VR.black = 1; } if (!VR.seat0 && HD.ok) VR.seat0 = { p: HD.lp.clone(), yaw: VR.yawOf(HD.lq) }; var S0 = VR.seat0 || { p: HD.lp, yaw: 0 };
        a1.copy(Rd.eye); Rd.body.localToWorld(a1); Rd.body.getWorldQuaternion(qb); q2.setFromAxisAngle(UPY, Math.PI - S0.yaw + (Rd.turn || 0)); RIG.quaternion.copy(qb).multiply(q2); a2.copy(S0.p).applyQuaternion(RIG.quaternion); RIG.position.copy(a1).sub(a2); VR.sync(); VR.rigYaw = VR.yawOf(RIG.quaternion);
      }
      function snap() {
        var x = RH.sx, k = VR.opt.turn; if (menuOpen && VR.ui && VR.ui.modal()) return;
        if (k === 0) { if (Math.abs(x) > 0.2) VR.rigYaw -= x * VR.dt * 2.1; return; }
        if (Math.abs(x) > 0.7 && !RH.snap) { RH.snap = true; VR.rigYaw -= Math.sign(x) * k * Math.PI / 180; VR.vigHit = 0.12; } else if (Math.abs(x) < 0.4) RH.snap = false;
      }

      // ---------- тело: видно ноги и куртку, голова и руки аватара спрятаны ----------
      function body(dt) {
        if (VR.tp) { headShow(true); shoulders(false); armsHide(false); if (me.c.gunM) me.c.gunM.visible = true; bodyYaw = VR.bodyYaw = me.h; me.A.crouch = 0; me.c.root.visible = true; me.c.root.rotation.set(0, me.h, 0); me.c.root.position.set(me.x, me.y, me.z); return; }
        var c = me.c, foot = me.mode === "foot" || me.mode === "room"; headShow(false); shoulders(false); armsHide(true); if (c.gunM && c.gunM.parent && c.gunM.parent !== scene) c.gunM.visible = false;
        if (foot) {
          var d = VR.wrap(HD.yaw - bodyYaw), sp = Math.hypot(me.vx, me.vz), lim = sp > 0.4 ? 0.1 : 0.6; if (Math.abs(d) > lim) bodyYaw += (d - Math.sign(d) * lim) * Math.min(1, dt * 9);
          var ey = HD.p.y - me.y, k = clamp((VR.eye0 - 0.10 - ey) / 0.55, 0, 1); me.A.crouch = k; var back = 0.13 + Math.max(0, -HD.f.y) * 0.08; c.root.rotation.set(0, bodyYaw, 0); c.root.position.set(me.x - Math.sin(bodyYaw) * back, me.y - Math.max(0, VR.eye0 - ey) * (k > 0 ? 0.25 : 0), me.z - Math.cos(bodyYaw) * back);
        } else if (me.mode === "car") bodyYaw = car.h; else if (me.mode === "bus") { bodyYaw = me.h; c.root.position.set(me.x, me.y, me.z); c.root.rotation.set(0, me.h, 0); }
        VR.bodyYaw = bodyYaw; c.root.visible = me.mode !== "down" && me.mode !== "enter" && me.mode !== "exit" && !(EX && EX.st === "die");
      }
      // точка на теле: вправо, вверх от глаз, вперёд
      VR.bodyPt = function (o, r, u, f) { var s = Math.sin(bodyYaw), c = Math.cos(bodyYaw); return o.set(HD.p.x - c * r + s * f, HD.p.y + u, HD.p.z + s * r + c * f); };

      // ---------- кисти ----------
      function handsDraw(dt) {
        var M = hands(); VR.H.forEach(function (h, i) {
          var m = M[i], S = h.show || {}, on = h.ok && me.mode !== "down" && !VR.tp; m.g.visible = m.fore.visible = m.up.visible = on; if (!on) return;
          var p = S.p || h.wp, q = S.q || h.wq, g = h.grip, t = h.trig, th = h.touch.a || h.touch.b || h.touch.stick || h.b.a || h.b.b ? 1 : 0;
          VRHand.curl(m, S.curl || [Math.max(th * 0.75, g * 0.85), Math.max(t, h.touch.trig ? 0.22 : 0.02) * 0.95 + (g > 0.6 && t < 0.1 && !h.touch.trig ? 0 : 0.03), Math.max(g, 0.12), Math.max(g, 0.16), Math.max(g, 0.2)], dt);
          VR.bodyPt(a4, h.sd * 0.185, me.mode === "car" ? -0.24 : -0.23, -0.05); VRHand.place(m, p, q, a4, bodyYaw); h.show = null;
        });
      }

      // ---------- кадр ----------
      // ---------- вид сзади: ты видишь себя целиком, камера летит за плечом. Курок бьёт и стреляет, как на телефоне ----------
      var tpD = 0, tpH = 0.55, tp0 = new THREE.Vector3(); function tpWant() { return !!VR.opt.tp && me.mode === "foot" && W.arrested <= 0 && !(EX && EX.st === "die"); }
      VR.view = function () { VR.opt.tp = VR.opt.tp ? 0 : 1; VR.save(); VR.black = 1; if (VR.ui) VR.ui.note(VR.opt.tp ? "Вид сзади: курок — удар и огонь" : "Вид из глаз: руки настоящие"); };
      function tpRig(dt) {
        if (!VR.tpWas) { VR.tpWas = true; tp0.copy(HD.lp); tpD = 0.6; } var y = VR.rigYaw + Math.PI, fx = Math.sin(y), fz = Math.cos(y), far = 0.6, over = 0; for (var d = 0.6; d <= 2.9; d += 0.25) { var qx = me.x - fx * d, qz = me.z - fz * d, top = 0; if (cell(qx, qz) === 2) break; eachVeh(qx, qz, 4, function (V) { if (inVeh(V, qx, qz, 0.35)) top = Math.max(top, vehTop(V)); }); if (top > 2) break; if (top > 0) over = Math.max(over, top - 1.45); far = d; } tpH += (0.55 + over - tpH) * Math.min(1, dt * 5); tpD += (far - tpD) * Math.min(1, dt * 5);
        a1.set(HD.lp.x - tp0.x, 0, HD.lp.z - tp0.z).applyAxisAngle(UPY, VR.rigYaw); var l = a1.length(); if (l > 0.9) a1.multiplyScalar(0.9 / l); VR.stand(me.x - fx * tpD + Math.cos(y) * -0.35 + a1.x, me.y + tpH, me.z - fz * tpD + Math.sin(y) * 0.35 + a1.z);
      }
      function tpArms(dt, now) { var W0 = curW(), gun = W0.kind === "gun"; ctl.fire = RH.b.trig && !menuOpen; ctl.block = L.b.grip && !menuOpen; taps.punch = taps.dodge = 0; if (!menuOpen) { if (RH.tap.trig && !gun) taps.punch = 1; if (L.tap.trig) taps.dodge = 1; if (RH.tap.grip) nextW(1); if (L.tap.b && gun && me.rlT <= 0) reloadW(); if (gun && INV.w[INV.cur][0] <= 0 && INV.w[INV.cur][1] > 0 && me.rlT <= 0) reloadW(); if (RH.tap.trig) VR.buzz(1, 0.5, 40); } return armsFoot(dt, null, now, run); }
      VR.arms = function (dt, now) { if (VR.tp) return tpArms(dt, now); ctl.fire = ctl.block = false; me.quiet += dt; me.shotT -= dt; me.adsWant = false; me.guardT = 0; taps.punch = taps.dodge = 0; me.A.gun = me.A.gun || { id: "fists", aim: 0 }; return false; };
      VR.cam = function (dt, now) {
        VR.dt = dt; vrNow = now; FP.live = true; FP.on = true; shake = 0; if (!HD.ok && VR.cal) { VR.sync(); return; }
        var jump = Math.hypot(me.x - last.x, me.z - last.z) > 3 && me.mode === last.mode && me.mode !== "car", chg = last.mode && me.mode !== last.mode && !/enter|exit/.test(me.mode + (last.mode === "enter" && me.mode === "foot" ? "enter" : ""));
        if (jump || chg) { VR.black = 1; if (me.mode === "car") VR.seat0 = null; else if (last.mode === "car" || last.mode === "exit") VR.rigYaw = VR.yawOf(HD.q) - VR.yawOf(HD.lq); else if (me.mode === "room" || last.mode === "room") VR.rigYaw = CF.yaw + Math.PI - VR.yawOf(HD.lq); }
        if (me.mode !== "enter") snap(); if (RH.tap.stick && !menuOpen && me.mode === "foot") VR.view();
        var tw = tpWant(); if (tw !== VR.tp) { VR.tp = tw; VR.black = 1; VR.tpWas = false; if (tw) { if (VR.arm) VR.arm.off(); } else { ctl.fire = ctl.block = false; if (me.A.gun) me.A.gun = { id: "fists", aim: 0 }; if (me.c.gunM) me.c.gunM.visible = false; $("dCross").hidden = true; } }
        if (me.mode === "car" && car) VR.car.rig(dt, now); else if (me.mode === "bus") { cockpit(false); busRig(); } else { cockpit(false); if (me.mode === "exit") VR.car.hold(dt); else if (me.mode === "enter") VR.sync(); else if (VR.tp) tpRig(dt); else footRig(dt); }
        last.mode = me.mode; last.x = me.x; last.z = me.z; body(dt);
        if (me.mode !== "car") { CF.yaw = HD.yaw; CF.pitch = -Math.asin(clamp(HD.f.y, -1, 1)); FP.yaw = null; } else { CF.yaw = car.h; CF.pitch = 0; } CF.init = CH.init = false; CH.fov = camera.fov;
        cam.x = cam.tx = me.x; cam.z = cam.tz = me.z; cam.yaw = cam.tyaw = HD.yaw + Math.PI; cam.dist = cam.tdist = 20; lightsAt(HD.p.x + HD.f.x * 14, HD.p.z + HD.f.z * 14);
        // стики и кнопки на следующий кадр
        var busy = menuOpen || W.arrested > 0; if (L.tap.stick) run = !run; if (Math.hypot(L.sx, L.sy) < 0.2) run = false; var inCar = me.mode === "car" || me.mode === "bus";
        joy.x = busy || inCar ? 0 : L.sx; joy.y = busy || inCar ? 0 : L.sy; joy.run = run && !busy;
        if (!menuOpen) { if (RH.tap.a) taps.use = 1; if (L.tap.a && !(VR.arm && VR.arm.held(0)) && me.mode !== "car") { VR.calib(); if (VR.ui) VR.ui.note("Рост выровнен"); } if (GX.intro && GX.intro.on && GX.intro.on()) { /* едем */ } else if (RH.tap.b && VR.ui && !(VR.arm && VR.arm.held(1)) && me.mode !== "room") VR.ui.menu(); }
        if (VR.car) VR.car.step(dt, now); if (VR.arm && !VR.tp) VR.arm.step(dt, now); if (VR.ui) VR.ui.step(dt, now);
        if (me.boxM && me.boxM.visible) { VR.bodyPt(a1, 0, -0.42, 0.42); me.c.root.updateMatrixWorld(true); me.c.torso.worldToLocal(a1); me.boxM.position.copy(a1); }
        handsDraw(dt);
        var sp = me.mode === "foot" || me.mode === "room" ? Math.hypot(me.vx, me.vz) / 3.4 : 0; VR.vigHit = Math.max(0, (VR.vigHit || 0) - dt); var IN = GX.intro && GX.intro.on && GX.intro.on() ? GX.intro.S : null; if (IN && (RH.tap.b || L.tap.b)) GX.intro.end(true); VR.blackTo = IN && IN.dark ? 1 : me.mode === "down" ? 0.72 : W.arrested > 0 ? 0.45 : $("dFade").className === "on" ? 1 : 0; VR.comfort(dt, Math.max(sp > 0.12 ? 0.35 + sp * 0.65 : 0, VR.vigHit > 0 ? 1 : 0));
      };
      // рост аватара, чтобы город был в масштабе
      me.c.root.updateMatrixWorld(true); (function () { var c = mkEye(); if (c > 1.3 && c < 1.9) VR.eye0 = c; })();
      function mkEye() { var c = me.c, y0 = c.root.position.y, s0 = c.root.scale.x; poseReset(c); c.root.scale.setScalar(HS); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true); c.head.getWorldPosition(a1); c.root.scale.setScalar(s0); return a1.y - y0 + 0.08; }
      if (TEST) VR.dbg = { hands: hands, me: me, last: last };
    })();
