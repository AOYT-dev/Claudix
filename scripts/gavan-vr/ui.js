    // ================= VR: МЕНЮ В ВОЗДУХЕ, ЧАСЫ, ПОДСКАЗКИ =================
    // Все окна игры уже свёрстаны на странице. Здесь мы рисуем открытое окно на холсте, вешаем его в воздух,
    // а луч из руки превращаем в обычный палец на той же странице: меню, касса, мойка работают сами.
    (function () {
      if (!me) return;
      var HD = VR.head, L = VR.H[0], RH = VR.H[1], UPY = new THREE.Vector3(0, 1, 0), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), a3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), RC = new THREE.Raycaster();
      var ROOTS = ["dVR", "gvFish", "dCred", "dFail", "dStory", "dHome", "dOrd", "dMode", "dSalon", "dWash", "dShop", "dArms", "dWork", "dGarage", "dist", "dTalk"], U = VR.ui = {}, IMG = {};
      try { var spc = Element.prototype.setPointerCapture; Element.prototype.setPointerCapture = function (id) { try { spc.call(this, id); } catch (e) { /* палец из VR браузер не знает */ } }; } catch (e) { /* ничего */ }

      // ---------- окно страницы → холст ----------
      function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
      function img(u) { if (!IMG[u]) { var i = IMG[u] = new Image(); i.onload = function () { i.ok = true; P.dirty = true; }; i.src = u; } return IMG[u]; }
      var RG = document.createRange();
      function paint(g, el, hot) {
        var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return; var r = el.getBoundingClientRect(), w = r.width, h = r.height, ch, k; g.save(); g.globalAlpha *= +cs.opacity;
        if (w > 0.5 && h > 0.5) {
          var rad = parseFloat(cs.borderTopLeftRadius) || 0; if (/%/.test(cs.borderTopLeftRadius)) rad = w * rad / 100; var bg = cs.backgroundColor, bi = cs.backgroundImage, bw = parseFloat(cs.borderTopWidth) || 0;
          if (bg && !/, 0\)$|transparent/.test(bg)) { g.fillStyle = bg; rr(g, r.left, r.top, w, h, rad); g.fill(); }
          if (bi && bi !== "none") { var u = /url\("?([^")]+)"?\)/.exec(bi); if (u) { var im = img(u[1]); if (im.ok) { var sc = cs.backgroundSize === "cover" ? Math.max(w / im.width, h / im.height) : Math.min(w / im.width, h / im.height), iw = im.width * sc, ih = im.height * sc; g.save(); rr(g, r.left, r.top, w, h, rad); g.clip(); g.drawImage(im, r.left + (w - iw) / 2, r.top + (h - ih) / 2, iw, ih); g.restore(); } } else { var c = bi.match(/rgba?\([^)]+\)/g); if (c && c.length > 1) { var gr = /radial/.test(bi) ? g.createRadialGradient(r.left + w / 2, r.top + h / 2, 0, r.left + w / 2, r.top + h / 2, Math.hypot(w, h) / 2) : g.createLinearGradient(r.left, r.top, /90deg|to right/.test(bi) ? r.right : r.left, /90deg|to right/.test(bi) ? r.top : r.bottom); c.forEach(function (q, i) { gr.addColorStop(i / (c.length - 1), q); }); g.fillStyle = gr; rr(g, r.left, r.top, w, h, rad); g.fill(); } } }
          if (el.tagName === "CANVAS" && el.width) try { g.save(); rr(g, r.left, r.top, w, h, rad); g.clip(); g.drawImage(el, r.left, r.top, w, h); g.restore(); } catch (e) { /* пусто */ }
          if (el.tagName === "IMG" && el.src) { var i2 = img(el.src); if (i2.ok) { g.save(); rr(g, r.left, r.top, w, h, rad); g.clip(); g.drawImage(i2, r.left, r.top, w, h); g.restore(); } }
          if (bw > 0 && cs.borderTopStyle !== "none") { g.strokeStyle = cs.borderTopColor; g.lineWidth = bw; rr(g, r.left + bw / 2, r.top + bw / 2, w - bw, h - bw, rad); g.stroke(); }
          if (el === hot) { g.strokeStyle = "#3ae0ff"; g.lineWidth = 3; rr(g, r.left - 2, r.top - 2, w + 4, h + 4, rad + 2); g.stroke(); g.globalAlpha *= 0.12; g.fillStyle = "#3ae0ff"; g.fill(); g.globalAlpha /= 0.12; }
        }
        if (/auto|scroll|hidden/.test(cs.overflowY + cs.overflowX) && w > 1) { rr(g, r.left, r.top, w, h, parseFloat(cs.borderTopLeftRadius) || 0); g.clip(); }
        for (ch = el.firstChild; ch; ch = ch.nextSibling) {
          if (ch.nodeType === 1) paint(g, ch, hot); else if (ch.nodeType === 3 && /\S/.test(ch.data)) {
            var ct = getComputedStyle(el), re = /\S+/g, m; g.font = ct.fontStyle + " " + ct.fontWeight + " " + ct.fontSize + " " + ct.fontFamily; g.fillStyle = ct.color; g.textBaseline = "alphabetic"; g.textAlign = "left"; if ("letterSpacing" in g) g.letterSpacing = ct.letterSpacing === "normal" ? "0px" : ct.letterSpacing; var up = ct.textTransform === "uppercase", fm = g.measureText("Нр"), as = fm.fontBoundingBoxAscent || 14, ds = fm.fontBoundingBoxDescent || 4;
            while ((m = re.exec(ch.data))) { RG.setStart(ch, m.index); RG.setEnd(ch, m.index + m[0].length); var q = RG.getClientRects(); for (k = 0; k < q.length; k++) { if (q.length > 1 && k) break; g.fillText(up ? m[0].toUpperCase() : m[0], q[k].left, q[k].top + (q[k].height - as - ds) / 2 + as); } }
          }
        }
        if (el.tagName === "INPUT") { g.fillStyle = cs.color; g.fillText(el.value, r.left + 8, r.top + h * 0.68); } g.restore();
      }

      // ---------- панель ----------
      var P = { root: null, dirty: true, t: 0, cv: document.createElement("canvas"), hot: null, down: null, r: null }; P.tx = new THREE.CanvasTexture(P.cv); P.tx.encoding = THREE.sRGBEncoding; P.tx.minFilter = THREE.LinearFilter; P.tx.generateMipmaps = false;
      P.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: P.tx, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); P.m.renderOrder = 996; P.m.visible = false; P.m.frustumCulled = false; scene.add(P.m);
      var MO = new MutationObserver(function () { P.dirty = true; }); document.addEventListener("scroll", function () { P.dirty = true; }, true);
      function openRoot() { for (var i = 0; i < ROOTS.length; i++) { var e = $(ROOTS[i]); if (e && !e.hidden) return e; } return null; }
      U.modal = function () { return P.m.visible; };
      function boxOf(e) { return e.id === "gvFish" || e.id === "dTalk" || e.id === "dCred" ? e : e.querySelector(".box") || e; }
      function setRoot(e) {
        if (P.root === e) return; MO.disconnect(); P.root = e; P.hot = P.down = null; P.m.visible = !!e; if (!e) return; MO.observe(e, { subtree: true, childList: true, characterData: true, attributes: true }); P.dirty = true; P.t = 0; placePanel(true);
      }
      function placePanel() { // окно встаёт перед тобой; разговор — рядом с тем, кто говорит
        var y = HD.yaw, d = me.mode === "car" ? 0.95 : 1.25, talk = P.root.id === "dTalk", who = talk && DLG && DLG.last; if (who && me.mode !== "car" && Math.hypot(who.x - HD.p.x, who.z - HD.p.z) < 7) y = Math.atan2(who.x - HD.p.x, who.z - HD.p.z); P.yaw = y; P.at = a1.set(HD.p.x + Math.sin(y) * d, HD.p.y - (talk ? 0.52 : 0.10), HD.p.z + Math.cos(y) * d).clone(); P.rel = me.mode === "car" ? VR.rig.worldToLocal(P.at.clone()) : null; P.ry = P.rel ? VR.wrap(y - VR.yawOf(VR.rig.quaternion)) : 0;
      }
      function drawPanel() {
        var b = boxOf(P.root), r = b.getBoundingClientRect(); if (r.width < 4) return; P.r = r; var sc = Math.min(2, 1400 / r.width, 1100 / r.height), W0 = Math.round(r.width * sc) + 8, H0 = Math.round(r.height * sc) + 8;
        if (P.cv.width !== W0 || P.cv.height !== H0) { P.cv.width = W0; P.cv.height = H0; P.tx.dispose(); } var g = P.cv.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W0, H0); g.setTransform(sc, 0, 0, sc, 4 - r.left * sc, 4 - r.top * sc); paint(g, b, P.hot); P.tx.needsUpdate = true;
        var k = P.root.id === "dTalk" ? Math.min(0.0024, 1.35 / r.width) : Math.min(0.00215, 1.25 / r.width, 0.98 / r.height); P.k = k; P.m.scale.set((r.width + 8 / sc) * k, (r.height + 8 / sc) * k, 1);
      }
      // луч и точка
      var RAY = [0, 1].map(function () { var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, -1], 3)); g.setAttribute("color", new THREE.Float32BufferAttribute([0.25, 0.9, 1, 0.05, 0.2, 0.25], 3)); var l = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, fog: false })), d = new THREE.Mesh(new THREE.CircleGeometry(0.008, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); l.renderOrder = 997; d.renderOrder = 998; l.visible = d.visible = false; l.frustumCulled = d.frustumCulled = false; scene.add(l); scene.add(d); return { l: l, d: d }; });
      var main = 1;
      function ev(t, el, x, y) { el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 77, pointerType: "touch", isPrimary: true, button: 0, buttons: t === "pointerup" ? 0 : 1 })); }
      function hitUV(h) { // луч руки или палец, которым тычешь прямо в окно
        P.m.updateMatrixWorld(true); RC.ray.origin.copy(h.p); RC.ray.direction.set(0, 0, -1).applyQuaternion(h.q); RC.near = 0; RC.far = 6; var r = RC.intersectObject(P.m)[0]; return r ? { u: r.uv.x, v: r.uv.y, p: r.point, d: r.distance } : null;
      }
      function under(x, y) { var A = document.elementsFromPoint(x, y); for (var i = 0; i < A.length; i++) if (P.root.contains(A[i])) return A[i]; return null; }
      function pointer(dt) {
        VR.H.forEach(function (h) { if (h.tap.trig) main = h.i; }); if (!VR.H[main].ok) main = 1 - main;
        VR.H.forEach(function (h, i) {
          var R0 = RAY[i], on = P.m.visible && h.ok && i === main, X = on ? hitUV(h) : null; R0.l.visible = on; R0.d.visible = !!X; if (!on) return; R0.l.position.copy(h.p); R0.l.quaternion.copy(h.q); R0.l.scale.set(1, 1, X ? X.d : 1.6); if (!X || !P.r) { if (P.hot) { P.hot = null; P.dirty = true; } if (P.down && h.up.trig) { ev("pointerup", P.down, P.lx, P.ly); P.down = null; } return; }
          R0.d.position.copy(X.p); R0.d.quaternion.copy(P.m.quaternion); R0.d.scale.setScalar(h.trig > 0.5 ? 0.7 : 1);
          var sc = P.cv.width / (P.r.width + 8 / (P.cv.width / P.r.width)), px = P.r.left + (X.u * P.cv.width - 4) / sc, py = P.r.top + ((1 - X.v) * P.cv.height - 4) / sc, el = under(px, py), bt = el && el.closest("button, .d, .wo, [role=button], a, input"); P.lx = px; P.ly = py;
          if (bt !== P.hot && !(bt && bt.classList.contains("wo"))) { P.hot = bt; P.dirty = true; if (bt) VR.buzz(i, 0.15, 10); }
          if (h.tap.trig && el) { P.down = el; ev("pointerdown", el, px, py); VR.buzz(i, 0.5, 20); } else if (P.down && h.b.trig) ev("pointermove", P.down, px, py);
          if (P.down && h.up.trig) { var d0 = P.down; P.down = null; ev("pointerup", d0, px, py); if (el && (el === d0 || d0.contains(el) || el.contains(d0))) { (bt || el).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, clientX: px, clientY: py })); } P.dirty = true; }
        });
        var sy = RH.sy || L.sy; if (P.root && Math.abs(sy) > 0.2) { var b = boxOf(P.root), S = P.hot; while (S && S !== b && !(S.scrollHeight > S.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(S).overflowY))) S = S.parentElement; S = S || b; if (S === b && S.scrollHeight <= S.clientHeight + 4) { var A = b.querySelectorAll("*"); for (var i = 0; i < A.length; i++) if (A[i].scrollHeight > A[i].clientHeight + 4 && /auto|scroll/.test(getComputedStyle(A[i]).overflowY)) { S = A[i]; break; } } S.scrollTop += sy * dt * 900; P.dirty = true; }
      }
      function closeTop() { var e = P.root; if (!e || e.id === "dTalk") return; var b = e.querySelector("#woC, #aClose, #dGarageClose, #distClose, #crOk, .x"); if (b) b.click(); }
      U.menu = function () { if (menuOpen) return; openWork(null); U.skip = true; };

      // ---------- подсказки перед глазами: мягко плывут за взглядом ----------
      var N = { cv: document.createElement("canvas"), key: "", yaw: null, note: "", nT: 0 }; N.cv.width = 1024; N.cv.height = 400; N.tx = new THREE.CanvasTexture(N.cv); N.tx.encoding = THREE.sRGBEncoding; N.tx.minFilter = THREE.LinearFilter; N.tx.generateMipmaps = false; N.m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.41), new THREE.MeshBasicMaterial({ map: N.tx, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); N.m.renderOrder = 995; N.m.visible = false; N.m.frustumCulled = false; scene.add(N.m);
      U.note = function (t, s) { N.note = TR(t); N.nT = s || 2.4; };
      function vis(id) { var e = $(id); return e && !e.hidden; } function tx(id) { return ($(id).textContent || "").trim(); }
      function pill(g, t, y, f, fg, bg, mw) { g.font = f; var w = Math.min(mw || 960, g.measureText(t).width) + 44, h = parseInt(/(\d+)px/.exec(f)[1], 10) * 1.5; g.fillStyle = bg; rr(g, 512 - w / 2, y, w, h, h * 0.32); g.fill(); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 512, y + h * 0.53, mw || 960); return y + h + 10; }
      function wrapT(g, t, w) { var o = [], c = ""; t.split(/\s+/).forEach(function (s) { if (g.measureText(c + " " + s).width > w && c) { o.push(c); c = s; } else c = c ? c + " " + s : s; }); if (c) o.push(c); return o; }
      function hud(dt) {
        N.nT -= dt; var A = [], big = vis("dKO") ? TR("Потрачено") : vis("dBusted") ? TR("Арестован") : "", T = $("dToast"), C = $("dCard"), use = me.mode === "foot" || me.mode === "room" || me.mode === "bus" ? (vis("fUse") ? tx("fUse") : "") : "", say = $("jobSay").className ? tx("jobSay") : "", job = vis("jobBox") ? [tx("jobT"), tx("jobS")] : null;
        if (C.className && tx("cdT")) A.push(["card", tx("cdT"), tx("cdS")]); if (big) A.push(["big", big]); if (/show/.test(T.className)) A.push(["toast", T.textContent, /bad/.test(T.className) ? "#ff8a7a" : /good/.test(T.className) ? "#7dffb0" : "#fff"]); if (N.nT > 0) A.push(["toast", N.note, "#8fe9ff"]); if (say) A.push(["say", say]); if (job && !P.m.visible) A.push(["job", job[0], job[1]]); if (use && !P.m.visible) A.push(["use", use]); if (+$("dArrest").style.opacity > 0) A.push(["toast", TR("Окружают…"), "#ff8a7a"]);
        if (VR.opt.fps) A.push(["fps", VR.fps + " " + TR("к/с") + " · " + (VR.calls || 0) + " · " + ((VR.tris || 0) / 1e6).toFixed(2) + "M" + (VR.js ? " · " + VR.js.toFixed(1) + " ms" : "")]);
        N.m.visible = A.length > 0; var key = JSON.stringify(A); if (key !== N.key) { N.key = key; var g = N.cv.getContext("2d"), y = 6; g.clearRect(0, 0, 1024, 400);
          A.forEach(function (q) {
            if (q[0] === "card") { g.shadowColor = "#000"; g.shadowBlur = 14; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23f"; g.font = "700 74px 'Barlow Condensed', Arial"; g.fillText(q[1], 512, y + 44, 980); g.fillStyle = "#fff"; g.font = "500 34px 'Barlow Condensed', Arial"; if (q[2]) g.fillText(q[2], 512, y + 100, 980); g.shadowBlur = 0; y += q[2] ? 128 : 92; }
            else if (q[0] === "big") { g.shadowColor = "#000"; g.shadowBlur = 16; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ff5a4a"; g.font = "700 96px 'Barlow Condensed', Arial"; g.fillText(q[1], 512, y + 56, 980); g.shadowBlur = 0; y += 118; }
            else if (q[0] === "say") { g.font = "500 34px 'Barlow Condensed', Arial"; wrapT(g, q[1], 860).slice(0, 3).forEach(function (s) { y = pill(g, s, y, "500 34px 'Barlow Condensed', Arial", "#1a1208", "rgba(255,240,214,.94)") - 6; }); y += 8; }
            else if (q[0] === "job") y = pill(g, (q[1] ? q[1] + ": " : "") + q[2], y, "700 34px 'Barlow Condensed', Arial", "#ffe08a", "rgba(10,12,18,.74)");
            else if (q[0] === "use") y = pill(g, "A   " + q[1], y, "700 40px 'Barlow Condensed', Arial", "#06222a", "rgba(58,224,255,.92)");
            else if (q[0] === "fps") { g.font = "500 24px Arial"; g.textAlign = "right"; g.textBaseline = "alphabetic"; g.fillStyle = "rgba(0,0,0,.5)"; var w = g.measureText(q[1]).width; g.fillRect(1010 - w, 366, w + 14, 32); g.fillStyle = VR.fps >= 68 ? "#7dffb0" : VR.fps >= 55 ? "#ffd23f" : "#ff8a7a"; g.fillText(q[1], 1016, 391); }
            else y = pill(g, q[1], y, "700 36px 'Barlow Condensed', Arial", q[2], "rgba(10,12,18,.78)");
          }); N.tx.needsUpdate = true; }
        var ty = HD.yaw; if (N.yaw == null || Math.abs(VR.wrap(ty - N.yaw)) > 1.4) N.yaw = ty; var d = VR.wrap(ty - N.yaw); if (Math.abs(d) > 0.22) N.yaw += (d - Math.sign(d) * 0.22) * Math.min(1, dt * 7); var ds = 1.35; N.y = N.y == null ? HD.p.y : N.y + (HD.p.y - N.y) * Math.min(1, dt * 8); if (Math.abs(N.y - HD.p.y) > 0.6) N.y = HD.p.y; N.m.position.set(HD.p.x + Math.sin(N.yaw) * ds, N.y - 0.36, HD.p.z + Math.cos(N.yaw) * ds); N.m.lookAt(HD.p);
      }

      // ---------- часы на левом запястье ----------
      var WT = { cv: document.createElement("canvas"), t: 0, k: 0 }; WT.cv.width = 512; WT.cv.height = 512; WT.tx = new THREE.CanvasTexture(WT.cv); WT.tx.encoding = THREE.sRGBEncoding; WT.tx.minFilter = THREE.LinearFilter; WT.tx.generateMipmaps = false; WT.g = new THREE.Group(); scene.add(WT.g); WT.g.visible = false;
      (function () {
        var bk = new THREE.MeshStandardMaterial({ color: col(0x15171c), roughness: 0.4, metalness: 0.3 }), rb = new THREE.MeshStandardMaterial({ color: col(0x23262e), roughness: 0.8 }), st = new THREE.Mesh(new THREE.TorusGeometry(0.0365, 0.0045, 8, 28), rb); st.rotation.x = Math.PI / 2; st.scale.set(0.86, 1.02, 4.2); WT.g.add(st);
        var c = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.050, 0.044), bk); c.position.x = -0.035; WT.g.add(c); WT.f = new THREE.Mesh(new THREE.PlaneGeometry(0.040, 0.046), new THREE.MeshBasicMaterial({ map: WT.tx, toneMapped: false, fog: false })); WT.f.rotation.set(0, -Math.PI / 2, 0); WT.f.position.x = -0.0415; WT.f.rotation.order = "YXZ"; WT.g.add(WT.f);
        WT.h = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ map: WT.tx, transparent: true, opacity: 0.96, toneMapped: false, fog: false, depthTest: false, depthWrite: false })); WT.h.renderOrder = 880; WT.h.visible = false; WT.h.frustumCulled = false; scene.add(WT.h);
      })();
      function watchDraw() {
        var g = WT.cv.getContext("2d"), P0 = player || me, x = mx(P0.x), y = mz(P0.z), s = 3.1, r = 26; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 512, 512); g.fillStyle = "#0a0d13"; rr(g, 2, 2, 508, 508, r + 12); g.fill(); g.save(); rr(g, 14, 92, 484, 328, r); g.clip(); g.fillStyle = "#121a14"; g.fillRect(0, 80, 512, 350); g.translate(256, 256); g.rotate(HD.yaw - Math.PI); g.scale(s, s); g.drawImage(mapC, -x, -y); g.restore();
        g.textBaseline = "middle"; g.textAlign = "left"; g.font = "700 60px 'Barlow Condensed', Arial"; g.fillStyle = "#39ff88"; g.fillText(fmt(WAL.m), 24, 50, 250); g.textAlign = "right"; g.fillStyle = "#fff"; g.fillText(tx("clock"), 488, 50);
        var hp = clamp(me.hp, 0, 100) / 100; g.fillStyle = "#2a2f3a"; rr(g, 24, 434, 220, 22, 11); g.fill(); g.fillStyle = hp < 0.3 ? "#ff4a3a" : "#39ff88"; rr(g, 24, 434, Math.max(12, 220 * hp), 22, 11); g.fill(); if (me.arm > 0) { g.fillStyle = "#5fb8ff"; rr(g, 24, 464, Math.max(12, 220 * clamp(me.arm, 0, 100) / 100), 12, 6); g.fill(); }
        g.textAlign = "right"; g.font = "46px Arial"; g.fillStyle = "#ffd23f"; g.fillText("★".repeat(W.stars) || "", 492, 448); g.fillStyle = "#3a404c"; if (!W.stars) g.fillText("★★★★★", 492, 448); if (NAV.t) { g.font = "700 40px 'Barlow Condensed', Arial"; g.fillStyle = "#ffd23f"; g.textAlign = "right"; g.fillText(tx("navD"), 492, 490); } var w = curW(), am = INV.w[INV.cur]; if (w.kind === "gun" && am) { g.textAlign = "left"; g.font = "700 40px 'Barlow Condensed', Arial"; g.fillStyle = "#fff"; g.fillText(am[0] + " / " + am[1], 24, 490); }
        WT.tx.needsUpdate = true;
      }
      function watch(dt) {
        var on = L.ok && me.mode !== "down"; WT.g.visible = on; if (!on) { WT.h.visible = false; return; } var s = L.show || {}, q = s.q || L.wq, p = s.p || L.wp; WT.g.quaternion.copy(q); WT.g.position.set(-0.029, 0.108, 0.001).applyQuaternion(q).add(p);
        // часы повёрнуты к лицу — над ними всплывает большая карта
        a1.set(-1, 0, 0).applyQuaternion(q); a2.copy(HD.p).sub(WT.g.position); var d = a2.length(); a2.multiplyScalar(1 / d); var look = a1.dot(a2) > 0.62 && a2.dot(HD.f) < -0.72 && !P.m.visible && !L.hold; WT.k += ((look ? 1 : 0) - WT.k) * Math.min(1, dt * 9); WT.h.visible = WT.k > 0.04; WT.t -= dt; if (WT.t <= 0) { WT.t = look ? 0.2 : 0.7; watchDraw(); }
        if (WT.h.visible) { WT.h.position.copy(WT.g.position).addScaledVector(a1, 0.05 + 0.03 * WT.k); WT.h.position.y += 0.13 * WT.k; WT.h.lookAt(HD.p); WT.h.scale.setScalar(Math.max(0.05, WT.k)); }
        // ткнуть пальцем правой руки в часы — меню «Город»
        tipOf(RH, a3); var near = a3.distanceTo(WT.g.position) < 0.055 || (WT.k > 0.7 && a3.distanceTo(WT.h.position) < 0.07); if (near && !WT.was && !menuOpen) { VR.buzz(0, 0.6, 30); VR.buzz(1, 0.6, 30); U.menu(); } WT.was = near;
      }
      function tipOf(h, o) { return o.set(h.sd * 0.03, -0.095, -0.036).applyQuaternion(h.wq).add(h.wp); } U.tip = tipOf;

      // ---------- стрелка маршрута ----------
      var AR = new THREE.Group(); (function () { var s = new THREE.Shape(); s.moveTo(0, 0.09); s.lineTo(0.06, -0.05); s.lineTo(0, -0.02); s.lineTo(-0.06, -0.05); s.closePath(); var g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }); g.rotateX(Math.PI / 2); var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col(0xffd23f).multiplyScalar(1.3), fog: false })); AR.add(m); AR.visible = false; scene.add(AR); })();
      function arrow(dt) {
        AR.visible = !!NAV.t && !P.m.visible && me.mode !== "room" && me.mode !== "down"; if (!AR.visible) return; var T = NAV.t, nx = T.x, nz = T.z, i; for (i = 1; i < NAV.path.length; i++) if (Math.hypot(NAV.path[i][0] - player.x, NAV.path[i][1] - player.z) > 16) { nx = NAV.path[i][0]; nz = NAV.path[i][1]; break; }
        if (me.mode === "car" && car.m.cock) { AR.position.copy(car.m.cock.e0); AR.position.y -= 0.12; AR.position.z += 0.62; AR.position.x *= 0.45; car.m.cock.g.localToWorld(AR.position); AR.scale.setScalar(0.6); } else { AR.position.set(HD.p.x + Math.sin(N.yaw) * 0.95, HD.p.y - 0.60, HD.p.z + Math.cos(N.yaw) * 0.95); AR.scale.setScalar(0.7); } var w = Math.atan2(nx - player.x, nz - player.z), d = VR.wrap(w - (AR.w || 0)); AR.w = (AR.w || 0) + d * Math.min(1, dt * 7); AR.rotation.y = AR.w; if (Math.hypot(T.x - player.x, T.z - player.z) < 9) AR.visible = false;
      }

      // ---------- настройки VR: открываются из меню «Город» ----------
      (function () {
        var A = $("dWork").querySelector(".acts"); function add(t, f) { var b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = TR(t); b.addEventListener("click", f); A.insertBefore(b, A.firstChild); }
        add("Настройки VR", function () { closeWork(); dlgOpen("dVR"); show(); }); add("Районы", function () { closeWork(); menuOpen = true; U.dist = true; $("dist").hidden = false; });
        function show() { Array.prototype.forEach.call($("dVR").querySelectorAll("[data-k]"), function (g) { var v = VR.opt[g.dataset.k] || 0; Array.prototype.forEach.call(g.children, function (b) { b.classList.toggle("on", +b.dataset.v === +v); }); }); $("vrTime").textContent = $("bTime").textContent; $("vrRain").classList.toggle("on", state.rainOn); }
        $("dVR").addEventListener("click", function (e) { var b = e.target.closest("[data-v]"); if (b) { VR.opt[b.parentNode.dataset.k] = +b.dataset.v; VR.save(); show(); } }); $("dVR").querySelector(".x").addEventListener("click", function () { dlgClose("dVR"); });
        $("vrTime").addEventListener("click", function () { $("bTime").click(); show(); }); $("vrRain").addEventListener("click", function () { $("bRain").click(); show(); }); $("vrCal").addEventListener("click", function () { VR.calib(); U.note("Рост выровнен"); }); $("vrOut").addEventListener("click", function () { dlgClose("dVR"); VR.leave(); });
      })();

      // ---------- кадр ----------
      U.start = function () { P.root = undefined; N.key = ""; N.yaw = null; WT.t = 0; }; U.stop = function () { P.m.visible = N.m.visible = WT.g.visible = WT.h.visible = AR.visible = false; RAY.forEach(function (r) { r.l.visible = r.d.visible = false; }); P.root = null; MO.disconnect(); };
      U.step = function (dt) {
        if (U.dist && $("dist").hidden) { U.dist = false; menuOpen = false; }
        var r = openRoot(); setRoot(r); if (r) {
          if (P.rel) { P.at.copy(P.rel); VR.rig.localToWorld(P.at); P.yaw = VR.yawOf(VR.rig.quaternion) + P.ry; } else if (Math.hypot(P.at.x - HD.p.x, P.at.z - HD.p.z) > 3.2) placePanel(); P.t -= dt; var live = r.id === "dWash" || r.id === "dShop" || r.id === "dMode"; if ((P.dirty || live) && P.t <= 0) { P.dirty = false; P.t = live ? 0.06 : 0.09; drawPanel(); }
          P.m.position.copy(P.at); P.m.rotation.set(0, P.yaw + Math.PI, 0); if (r.id === "dTalk") P.m.rotation.set(-0.25, P.yaw + Math.PI, 0, "YXZ");
          if (r.id === "dTalk" && DLG) { var ch = $("tkC").children; if (RH.tap.a && !ch.length) dlgNext(); } else if (!U.skip && (RH.tap.b || (RH.tap.a && !P.hot))) closeTop();
        } U.skip = false;
        pointer(dt); hud(dt); watch(dt); arrow(dt);
      };
      if (TEST) { U.P = P; U.N = N; U.WT = WT; }
    })();
