  // ================= VR: ЯДРО (шлем, комната, руки, счётчик кадров) =================
  // Этот кусок вставляет scripts/gavan-vr/build.js. Обычная Гавань про него не знает.
  // Комната игрока (rig) стоит в городе, голова и контроллеры живут внутри неё.
  var VR = (function () {
    var V = { on: false, ses: null, rig: new THREE.Object3D(), rigYaw: 0, hOff: 0, eye0: 1.62, cal: 2, frame: null, fps: 0, black: 0, blackTo: 0, still: false, scale: 1 };
    V.opt = (function () { var d = { turn: 45, vig: 1, hand: 1, left: 0, fps: 1, seat: 0, laser: 0 }, s = null; try { s = JSON.parse(localStorage.getItem("gavan-vr") || "null"); } catch (e) { s = null; } return Object.assign(d, s && typeof s === "object" ? s : {}); })();
    V.save = function () { try { localStorage.setItem("gavan-vr", JSON.stringify(V.opt)); } catch (e) { /* ничего */ } };
    V.head = { lp: new THREE.Vector3(0, 1.6, 0), lq: new THREE.Quaternion(), pp: new THREE.Vector3(0, 1.6, 0), p: new THREE.Vector3(), q: new THREE.Quaternion(), f: new THREE.Vector3(0, 0, 1), yaw: 0, ok: false };
    function hand(i) { return { i: i, sd: i ? 1 : -1, ok: false, lp: new THREE.Vector3(i ? 0.25 : -0.25, 1.1, -0.3), lq: new THREE.Quaternion(), ap: new THREE.Vector3(), aq: new THREE.Quaternion(), p: new THREE.Vector3(), q: new THREE.Quaternion(), wp: new THREE.Vector3(), wq: new THREE.Quaternion(), v: new THREE.Vector3(), lv: new THREE.Vector3(), hist: [], trig: 0, grip: 0, sx: 0, sy: 0, b: {}, was: {}, tap: {}, up: {}, touch: {}, hold: null, src: null }; }
    V.H = [hand(0), hand(1)];
    camera.near = 0.08; camera.updateProjectionMatrix();
    renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType("local-floor"); renderer.xr.setFramebufferScaleFactor(VRQ ? 1.1 : 0.9);
    // всё, что рисуем мимо шлема (портреты, отражения, зеркала), — обычным способом
    var draw0 = renderer.render, UMW = camera.updateMatrixWorld, UWM = camera.updateWorldMatrix;
    // Для шлема каждый глаз рисуем отдельным проходом: так видеокарта реже переключается, чем в three r128
    function nop() { }
    renderer.render = function (s, c) {
      var X = renderer.xr, e = X.enabled; if (c === camera && !V.on) { draw0.call(renderer, s, c); return; } if (c !== camera) { X.enabled = false; draw0.call(renderer, s, c); X.enabled = e; return; }
      var A = X.getCamera(camera).cameras, I = renderer.info, au = s.autoUpdate, ac = renderer.autoClear, ar = I.autoReset, pr = renderer.getPixelRatio(); if (!A.length) return; X.enabled = false; I.autoReset = false; I.reset();
      for (var i = 0; i < A.length; i++) { var E = A[i], w = E.viewport; E.updateMatrixWorld = nop; E.layers.mask = 1; renderer.setViewport((w.x + 0.01) / pr, (w.y + 0.01) / pr, (w.z + 0.01) / pr, (w.w + 0.01) / pr); s.autoUpdate = au && i === 0; renderer.autoClear = ac && i === 0; draw0.call(renderer, s, E); }
      s.autoUpdate = au; renderer.autoClear = ac; I.autoReset = ar; X.enabled = e;
    };
    var _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _u = new THREE.Vector3(1, 1, 1), _e = new THREE.Euler(0, 0, 0, "YXZ"), PI2 = Math.PI * 2;
    function wrap(a) { a = (a + Math.PI) % PI2; return (a < 0 ? a + PI2 : a) - Math.PI; }
    V.wrap = wrap;
    // куда смотрит поворот по горизонтали (0 — вдоль −z комнаты)
    V.yawOf = function (q) { _p.set(0, 0, -1).applyQuaternion(q); if (Math.abs(_p.y) > 0.93) { var s = _p.y > 0 ? -1 : 1; _p.set(0, s, 0).applyQuaternion(q); } return Math.atan2(-_p.x, -_p.z); };

    // ---------- кнопки и позы с контроллеров ----------
    var BT = { trig: 0, grip: 1, stick: 3, a: 4, b: 5 };
    V.read = function (xf, dt) {
      V.frame = xf; var rs = renderer.xr.getReferenceSpace(), vp = rs && xf.getViewerPose(rs), hd = V.head; hd.ok = !!vp; hd.pp.copy(hd.lp);
      if (vp) { var t = vp.transform; hd.lp.set(t.position.x, t.position.y, t.position.z); hd.lq.set(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w); if (V.scale !== 1) vp.views.forEach(function (v) { if (v.requestViewportScale) v.requestViewportScale(V.scale); }); }
      var seen = [false, false];
      Array.prototype.forEach.call(V.ses.inputSources, function (s) {
        var i = s.handedness === "left" ? 0 : s.handedness === "right" ? 1 : -1; if (i < 0 || !s.gripSpace) return; var h = V.H[i], g = xf.getPose(s.gripSpace, rs), a = xf.getPose(s.targetRaySpace, rs), gp = s.gamepad; h.src = s; seen[i] = true; h.ok = !!g;
        if (g) { var p = g.transform.position, o = g.transform.orientation; _p.set(p.x, p.y, p.z); h.lq.set(o.x, o.y, o.z, o.w);
          h.hist.push([_p.x, _p.y, _p.z, dt]); if (h.hist.length > 4) h.hist.shift(); if (g.linearVelocity) h.lv.set(g.linearVelocity.x, g.linearVelocity.y, g.linearVelocity.z); else { var f = h.hist[0], T = 0; for (var k = 1; k < h.hist.length; k++) T += h.hist[k][3]; if (T > 0) h.lv.set((_p.x - f[0]) / T, (_p.y - f[1]) / T, (_p.z - f[2]) / T); } h.lp.copy(_p); }
        if (a) { h.ap.set(a.transform.position.x, a.transform.position.y, a.transform.position.z); h.aq.set(a.transform.orientation.x, a.transform.orientation.y, a.transform.orientation.z, a.transform.orientation.w); }
        if (!gp) return; Object.keys(BT).forEach(function (n) { var b = gp.buttons[BT[n]], v = b ? b.value : 0, on = n === "grip" ? v > (h.was[n] ? 0.35 : 0.55) : n === "trig" ? v > (h.was[n] ? 0.3 : 0.5) : !!(b && b.pressed); h.tap[n] = on && !h.was[n]; h.up[n] = !on && !!h.was[n]; h.was[n] = h.b[n] = on; h.touch[n] = !!(b && b.touched); if (n === "trig") h.trig = v; if (n === "grip") h.grip = v; });
        var ax = gp.axes, x = ax.length > 2 ? ax[2] : ax[0] || 0, y = ax.length > 2 ? ax[3] : ax[1] || 0; h.sx = Math.abs(x) < 0.14 ? 0 : x; h.sy = Math.abs(y) < 0.14 ? 0 : y;
      });
      V.H.forEach(function (h) { if (seen[h.i]) return; h.ok = false; h.src = null; h.sx = h.sy = h.trig = h.grip = 0; h.tap = {}; h.up = {}; Object.keys(BT).forEach(function (n) { if (h.was[n]) h.up[n] = true; h.was[n] = h.b[n] = false; }); });
      if (V.cal > 0 && hd.ok && hd.lp.y > 0.3 && --V.cal === 0) V.calib();
    };
    V.calib = function () { V.hOff = V.eye0 - V.head.lp.y; V.seat0 = null; };
    V.buzz = function (i, k, ms) { var h = V.H[i], g = h.src && h.src.gamepad, a = g && ((g.hapticActuators && g.hapticActuators[0]) || g.vibrationActuator); if (a && a.pulse) try { a.pulse(k, ms); } catch (e) { /* ничего */ } };

    // ---------- комната → мир ----------
    // поставить комнату так, чтобы голова была над точкой x, z, а пол на высоте y
    V.stand = function (x, y, z) { var r = V.rig; r.quaternion.setFromEuler(_e.set(0, V.rigYaw, 0)); _p.set(V.head.lp.x, 0, V.head.lp.z).applyQuaternion(r.quaternion); r.position.set(x - _p.x, y + V.hOff, z - _p.z); V.sync(); };
    V.sync = function () {
      var r = V.rig, h = V.head; r.updateMatrix(); r.matrixWorld.copy(r.matrix); h.p.copy(h.lp).applyMatrix4(r.matrixWorld); h.q.copy(r.quaternion).multiply(h.lq); h.f.set(0, 0, -1).applyQuaternion(h.q); h.yaw = V.yawOf(h.q) + Math.PI;
      camera.position.copy(h.p); camera.quaternion.copy(h.q); camera.scale.set(1, 1, 1); camera.matrix.compose(h.p, h.q, _u); camera.matrixWorld.copy(camera.matrix); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      V.H.forEach(function (a) { a.wp.copy(a.lp).applyMatrix4(r.matrixWorld); a.wq.copy(r.quaternion).multiply(a.lq); a.p.copy(a.ap).applyMatrix4(r.matrixWorld); a.q.copy(r.quaternion).multiply(a.aq); a.v.copy(a.lv).applyQuaternion(r.quaternion); });
    };
    // пока идёт сеанс, three сам ставит камеру из шлема; наша matrixWorld уже мировая
    function lock(on) { if (on) { camera.parent = V.rig; camera.updateMatrixWorld = function () { }; camera.updateWorldMatrix = function () { }; } else { camera.parent = null; camera.updateMatrixWorld = UMW; camera.updateWorldMatrix = UWM; } }

    // ---------- вход и выход ----------
    V.ready = function () { return navigator.xr && navigator.xr.isSessionSupported ? navigator.xr.isSessionSupported("immersive-vr").catch(function () { return false; }) : Promise.resolve(false); };
    V.enter = function () {
      return navigator.xr.requestSession("immersive-vr", { requiredFeatures: ["local-floor"], optionalFeatures: ["bounded-floor"] }).then(function (s) {
        V.ses = s; V.hush = false; s.addEventListener("visibilitychange", function () { V.hush = V.ses === s && s.visibilityState !== "visible"; if (V.onHush) V.onHush(V.hush); }); s.addEventListener("end", function () { V.on = false; V.ses = null; V.hush = false; if (V.onHush) V.onHush(false); lock(false); V.black = V.blackTo = 0; if (V.onEnd) V.onEnd(); resize(); });
        return Promise.resolve(renderer.xr.setSession(s)).then(function () {
          var L = s.renderState.baseLayer; try { if (L && "fixedFoveation" in L) L.fixedFoveation = VRQ ? 0.7 : 1; } catch (e) { /* ничего */ }
          try { var hz = VRQ && V.opt.hz === 90 ? 90 : 72; if (s.updateTargetFrameRate && s.supportedFrameRates && Array.prototype.indexOf.call(s.supportedFrameRates, hz) >= 0) s.updateTargetFrameRate(hz); } catch (e) { /* ничего */ }
          V.on = true; V.cal = 2; V.st = { n: 0, ms: 0, bad: 0, t: 0, all: 0, allN: 0, allBad: 0, js: 0 }; lock(true); if (V.onStart) V.onStart(); return s;
        });
      });
    };
    V.leave = function () { if (V.ses) V.ses.end().catch(function () { /* уже вышли */ }); };

    // ---------- затемнение: вместо рывков камеры ----------
    var dk = V.dark = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.BackSide, fog: false, toneMapped: false })); dk.renderOrder = 990; dk.frustumCulled = false; dk.visible = false; scene.add(dk);
    // тоннель на ходу: края темнеют, и не укачивает
    var vg = V.vig = new THREE.Mesh(new THREE.RingGeometry(0.62, 3.2, 40, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, uniforms: { k: { value: 0 } }, vertexShader: "varying float r; void main(){ r = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform float k; varying float r; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, k * smoothstep(0.62, 1.05, r)); }" })); vg.renderOrder = 980; vg.frustumCulled = false; vg.visible = false; scene.add(vg);
    var vk = 0;
    V.comfort = function (dt, move) {
      V.black += clamp(V.blackTo - V.black, -dt * 5, dt * 9); dk.visible = V.black > 0.01; dk.material.opacity = V.black; dk.position.copy(V.head.p);
      var w = V.opt.vig ? clamp(move, 0, 1) * (V.opt.vig === 2 ? 1 : 0.85) : 0; vk += (w - vk) * Math.min(1, dt * (w > vk ? 7 : 3)); vg.visible = vk > 0.03; vg.material.uniforms.k.value = vk; if (vg.visible) { vg.quaternion.copy(V.head.q); vg.position.copy(V.head.f).multiplyScalar(0.8).add(V.head.p); }
    };

    // ---------- счётчик кадров ----------
    V.count = function (raw, js) {
      var S = V.st; if (!S || raw > 400) return; S.n++; S.ms += raw; S.js += js; var bad = raw > (1000 / 72) * 1.45; if (bad) S.bad++; S.all += raw; S.allN++; if (bad) S.allBad++; S.t += raw;
      if (S.t >= 1000) { V.fps = Math.round(1000 / (S.ms / S.n)); V.low = Math.round(S.bad / S.n * 100); V.js = S.js / S.n; V.calls = renderer.info.render.calls; V.tris = renderer.info.render.triangles; S.n = S.ms = S.bad = S.t = S.js = 0; if (V.onStat) V.onStat();
        // не тянет — рисуем чуть мельче, тянет — возвращаем
        if (V.fps < 66) { V.lowN = (V.lowN || 0) + 1; if (V.lowN >= 3 && V.scale > 0.65) { V.scale = Math.max(0.65, V.scale - 0.08); V.lowN = 0; } } else { V.lowN = 0; if (V.low < 3 && V.scale < 1 && (V.okN = (V.okN || 0) + 1) > 12) { V.scale = Math.min(1, V.scale + 0.05); V.okN = 0; } } }
    };
    V.sum = function () { var S = V.st; return S && S.allN ? { fps: Math.round(1000 * S.allN / S.all), low: Math.round(S.allBad / S.allN * 100), scale: V.scale, calls: V.calls, tris: V.tris } : null; };
    return V;
  })();
