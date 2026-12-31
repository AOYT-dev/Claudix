// Ржавая Гавань: заставка отдельного приложения. Первый запуск — ты въезжаешь в город на автобусе №24,
// потом при каждом запуске короткая сцена с городом. На сайте не показывается; посмотреть: gavan.html?intro=1 (или ?intro=2…5).
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  var THREE = window.THREE, TR = G.TR, clamp = G.clamp, smooth = G.smooth, Q = location.search, KEY = "gavan-intro-v1", $ = G.$;
  var ask = /[?&]intro=(\d)/.exec(Q), APP = /[?&]app=gavan\b/.test(Q) || window.CX_APP === "gavan"; if (!ask && !APP) { G.intro = { play: play, title: title, on: function () { return !!S; } }; }
  var stepper = { step: stepFn }, S = null, ov = null, B = null, cast = [], sign = null;

  // ---------- оформление ----------
  function css() {
    if (document.getElementById("gvIntroCss")) return; var s = document.createElement("style"); s.id = "gvIntroCss"; s.textContent = [
      "body.gvintro .ui, body.gvintro #aBox, body.gvintro #joyZone, body.gvintro #dCross, body.gvintro #dToast, body.gvintro #jobSay, body.gvintro #dPedals, body.gvintro #navBox, body.gvintro #dCard { display: none !important; }",
      "#gvI { position: fixed; inset: 0; z-index: 40; color: #fff; font-family: var(--font); user-select: none; -webkit-user-select: none; overflow: hidden; }",
      "#gvI::before, #gvI::after { content: ''; position: absolute; left: 0; right: 0; height: 9vh; background: #000; z-index: 1; } #gvI::before { top: 0; } #gvI::after { bottom: 0; }",
      "#gvI .bl { position: absolute; inset: 0; background: #000; transition: opacity .9s; } #gvI .bl.off { opacity: 0; } #gvI .bl.fast { transition-duration: .28s; }",
      "#gvI .tap { position: absolute; inset: 0; z-index: 3; display: grid; place-content: center; justify-items: center; gap: 22px; text-align: center; padding: 24px; background: none; border: 0; color: #fff; font: inherit; cursor: pointer; transition: opacity .6s; } #gvI .tap.off { opacity: 0; pointer-events: none; }",
      "#gvI .tap b { font-weight: 500; letter-spacing: .34em; text-indent: .34em; font-size: clamp(16px, 2.4vw, 24px); color: #c9c2b4; } #gvI .tap span { font-weight: 700; font-size: clamp(24px, 4vw, 40px); padding: 14px 34px; border: 2px solid rgba(224,112,58,.9); border-radius: 14px; animation: gvP 1.9s ease-in-out infinite; } @keyframes gvP { 50% { background: rgba(224,112,58,.28); } }",
      "#gvI .cr { position: absolute; z-index: 2; left: 6vw; bottom: 11vh; opacity: 0; transform: translateY(10px); transition: opacity .8s, transform .8s; text-shadow: 0 2px 14px rgba(0,0,0,.8); max-width: 70vw; } #gvI .cr.on { opacity: 1; transform: none; } #gvI .cr.rt { left: auto; right: 6vw; text-align: right; } #gvI .cr small { display: block; color: #d8c8a8; letter-spacing: .16em; text-transform: uppercase; font-size: clamp(13px, 1.7vw, 18px); font-weight: 500; } #gvI .cr b { font-size: clamp(24px, 4.2vw, 46px); font-weight: 700; line-height: 1.05; }",
      "#gvI .lg { position: absolute; z-index: 2; inset: 0; display: grid; place-content: center; justify-items: center; opacity: 0; transition: opacity .5s; pointer-events: none; } #gvI .lg.on { opacity: 1; } #gvI .lg canvas { width: min(86vw, 980px, 118vh); height: auto; transform: scale(1.16); transition: transform 5.5s cubic-bezier(.12,.7,.2,1); filter: drop-shadow(0 8px 34px rgba(0,0,0,.65)); } #gvI .lg.on canvas { transform: scale(1); }",
      "#gvI .sk { position: absolute; z-index: 4; right: max(18px, env(safe-area-inset-right, 0px)); bottom: calc(max(1.6vh, env(safe-area-inset-bottom, 0px)) + 2px); border: 1px solid rgba(255,255,255,.3); background: rgba(0,0,0,.45); color: #fff; font: 500 18px var(--font); padding: 8px 18px; border-radius: 999px; cursor: pointer; }",
      "body.gvintro #vrGate { z-index: 60; }"].join("\n"); document.head.appendChild(s);
  }
  // логотип: клёпаный ржавый металл и неоновая чайка
  function logo() {
    var c = document.createElement("canvas"); c.width = 1400; c.height = 560; var g = c.getContext("2d"), t1 = TR("РЖАВАЯ"), t2 = TR("ГАВАНЬ"), F = "900 250px 'Barlow Condensed', 'Arial Narrow', Arial";
    function word(t, y, a, b, w) {
      var o = document.createElement("canvas"); o.width = 1400; o.height = 300; var k = o.getContext("2d"); k.font = F; k.textAlign = "center"; k.textBaseline = "middle"; k.fillStyle = "#fff"; k.fillText(t, 700, 158, w); k.globalCompositeOperation = "source-in"; var q = k.createLinearGradient(0, 40, 0, 260); q.addColorStop(0, a); q.addColorStop(0.52, b); q.addColorStop(0.55, "#3a1a0e"); q.addColorStop(1, a); k.fillStyle = q; k.fillRect(0, 0, 1400, 300); k.globalCompositeOperation = "source-atop";
      for (var i = 0; i < 420; i++) { var x = Math.random() * 1400, yy = Math.random() * 300, r = 2 + Math.random() * 22; k.fillStyle = ["rgba(40,16,8,.28)", "rgba(210,120,60,.20)", "rgba(110,46,18,.26)", "rgba(250,190,120,.10)"][i % 4]; k.beginPath(); k.ellipse(x, yy, r, r * (0.3 + Math.random() * 0.7), Math.random() * 3, 0, 7); k.fill(); } for (i = 0; i < 70; i++) { k.fillStyle = "rgba(60,24,10,.35)"; k.fillRect(Math.random() * 1400, 60 + Math.random() * 120, 2 + Math.random() * 3, 20 + Math.random() * 110); }
      g.save(); g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = 0; for (i = 9; i > 0; i--) { g.globalAlpha = 1; g.filter = "brightness(.22)"; g.drawImage(o, i * 0.8, y + i); } g.filter = "none"; g.drawImage(o, 0, y); g.restore(); g.save(); g.globalCompositeOperation = "source-atop"; g.restore();
      g.save(); g.font = F; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 2; g.strokeStyle = "rgba(255,214,160,.5)"; g.strokeText(t, 699, y + 156, w); g.restore();
    }
    word(t1, 0, "#e07a3c", "#b8501e", 1160); word(t2, 232, "#f0ead8", "#b9b2a0", 1160);
    // неоновая чайка между строк
    g.lineCap = g.lineJoin = "round"; [[16, "rgba(58,224,255,.22)"], [8, "rgba(58,224,255,.6)"], [3.4, "#eaffff"]].forEach(function (s) { g.lineWidth = s[0]; g.strokeStyle = s[1]; g.beginPath(); g.moveTo(1120, 96); g.quadraticCurveTo(1180, 18, 1232, 82); g.quadraticCurveTo(1286, 18, 1346, 96); g.stroke(); }); return c;
  }
  function el(cls, tag) { var e = document.createElement(tag || "div"); e.className = cls; ov.appendChild(e); return e; }

  // ---------- дорога автобуса: от перевала до автовокзала ----------
  function right(a, b) { var l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }
  // точки по осям улиц → плавная линия по своей полосе; m — отступ вправо
  function lane(P, m, rad) {
    var L = [], i, n = P.length; for (i = 0; i < n; i++) { var a = i ? right(P[i - 1], P[i]) : null, b = i < n - 1 ? right(P[i], P[i + 1]) : null, o = !a ? b : !b ? a : Math.abs(a[0] * b[0] + a[1] * b[1]) > 0.9 ? a : [a[0] + b[0], a[1] + b[1]]; L.push([P[i][0] + o[0] * m, P[i][1] + o[1] * m]); }
    var O = [], acc = 0; function add(x, z) { var e = O[O.length - 1]; if (e) { var d = Math.hypot(x - e[0], z - e[1]); if (d < 0.05) return; acc += d; } O.push([x, z, acc]); }
    var k0 = 0; add(L[0][0], L[0][1]); for (i = 1; i < n; i++) {
      var p = L[i - 1], q = L[i], r = L[i + 1], d1 = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / d1, uz = (q[1] - p[1]) / d1; if (!r) { for (var s = k0 + 4; s < d1; s += 4) add(q[0] - ux * (d1 - s), q[1] - uz * (d1 - s)); add(q[0], q[1]); break; }
      var d2 = Math.hypot(r[0] - q[0], r[1] - q[1]), vx = (r[0] - q[0]) / d2, vz = (r[1] - q[1]) / d2, k = Math.min(rad, d1 / 2.2, d2 / 2.2), x0 = q[0] - ux * k, z0 = q[1] - uz * k, x1 = q[0] + vx * k, z1 = q[1] + vz * k; k0 = k; add(x0, z0); for (var t = 1; t <= 10; t++) { var w = t / 10; add((1 - w) * (1 - w) * x0 + 2 * w * (1 - w) * q[0] + w * w * x1, (1 - w) * (1 - w) * z0 + 2 * w * (1 - w) * q[1] + w * w * z1); }
    } O.len = acc; return O;
  }
  function on(O, s) { s = clamp(s, 0, O.len); var a = 0, b = O.length - 1; while (b - a > 1) { var m = (a + b) >> 1; if (O[m][2] <= s) a = m; else b = m; } var p = O[a], q = O[b], k = (s - p[2]) / ((q[2] - p[2]) || 1); return { x: p[0] + (q[0] - p[0]) * k, z: p[1] + (q[1] - p[1]) * k, h: Math.atan2(q[0] - p[0], q[1] - p[1]) }; }
  // автобус стоит на линии двумя осями: корма срезает повороты, как у настоящего
  function rideAt(O, s, b, dt) { var f = on(O, s + 2.6), r = on(O, s - 2.9), h0 = b.h; b.h = Math.atan2(f.x - r.x, f.z - r.z); b.x = (f.x * 2.9 + r.x * 2.6) / 5.5; b.z = (f.z * 2.9 + r.z * 2.6) / 5.5; b.w = dt ? G.angD(b.h, h0) / dt : 0; b.steer = clamp(G.angD(f.h, b.h) * 1.3, -0.6, 0.6); }
  function curve(O, s) { var a = on(O, s), b = on(O, s + 7); return Math.abs(G.angD(b.h, a.h)); }
  G.path = { lane: lane, on: on, rideAt: rideAt, curve: curve, right: right };

  function stationRoute() {
    var P = G.SPT.station, n = P.n0, h = Math.atan2(-n[1], n[0]), dx = Math.sin(h), dz = Math.cos(h), alongX = Math.abs(dx) > 0.5, X = G.XL, Z = G.ZL;
    function near(A, v) { return A.reduce(function (a, b) { return Math.abs(b - v) < Math.abs(a - v) ? b : a; }); }
    var rx = alongX ? P.x : near(X, P.fx + n[0] * 9), rz = alongX ? near(Z, P.fz + n[1] * 9) : P.z, back = alongX ? [dx > 0 ? X.filter(function (x) { return x < P.x - 9; }).pop() : X.filter(function (x) { return x > P.x + 9; })[0], rz] : [rx, dz > 0 ? Z.filter(function (z) { return z < P.z - 9; }).pop() : Z.filter(function (z) { return z > P.z + 9; })[0]];
    var end = [rx, rz], pts = [[-640, 0]], v = [Math.sign(end[0] - back[0]), Math.sign(end[1] - back[1])]; // в последний узел входим не навстречу
    if (alongX) { if (back[1] === 0) pts.push(end); else { var cx = v[0] > 0 ? back[0] : back[0]; pts.push([cx, 0], back, end); } }
    else { var side = back[1] > 0 ? -1 : 1; if (v[1] === -Math.sign(back[1] || 1) || back[1] === 0) { if (back[1] === 0) pts.push([back[0], 0], end); else pts.push([back[0] - 50, 0], [back[0] - 50, back[1]], back, end); } else pts.push([back[0], 0], back, end); void side; }
    pts = pts.filter(function (p, i) { return !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1; }); var O = lane(pts, 2.9, 8), tail = [[end[0], end[1]], [end[0] + dx * 60, end[1] + dz * 60]]; O.pts = pts; O.h = h; O.stop = O.len - 1.3; O.full = lane(pts.slice(0, -1).concat([[tail[1][0], tail[1][1]]]), 2.9, 8); return O;
  }

  // ---------- знак на въезде: остаётся в городе насовсем ----------
  function citySign() {
    if (sign) return; var g = new THREE.Group(), t = G.tex(G.canvas(1024, 384, function (c, w, h) {
      c.fillStyle = "#e9e2cf"; c.fillRect(0, 0, w, h); G.grain(c, w, h, 14, 2); c.strokeStyle = "#20242a"; c.lineWidth = 14; c.strokeRect(20, 20, w - 40, h - 40); c.fillStyle = "#1b1e24"; c.font = "900 168px 'Barlow Condensed', Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(TR("РЖАВАЯ ГАВАНЬ"), w / 2, 158, w - 110); c.font = "700 62px 'Barlow Condensed', Arial"; c.fillStyle = "#7a2f16"; c.fillText(TR("Добро пожаловать. Наверное."), w / 2, 292, w - 120);
      for (var i = 0; i < 60; i++) { var x = Math.random() < 0.5 ? Math.random() * w : (Math.random() < 0.5 ? 26 : w - 26), y = Math.random() * h, r = 5 + Math.random() * 40, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, "rgba(118,52,20,.75)"); q.addColorStop(0.6, "rgba(140,74,34,.35)"); q.addColorStop(1, "rgba(150,90,50,0)"); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); c.fillStyle = "rgba(112,50,20,.22)"; c.fillRect(x - 2, y, 4, 30 + Math.random() * 120); } [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]].forEach(function (p) { c.fillStyle = "#5a5148"; c.beginPath(); c.arc(p[0], p[1], 9, 0, 7); c.fill(); });
      [[760, 110], [300, 240], [820, 260]].forEach(function (p) { c.fillStyle = "#1a1410"; c.beginPath(); c.arc(p[0], p[1], 8, 0, 7); c.fill(); c.strokeStyle = "rgba(120,60,30,.8)"; c.lineWidth = 5; c.beginPath(); c.arc(p[0], p[1], 12, 0, 7); c.stroke(); }); }), true, false);
    var st = new THREE.MeshStandardMaterial({ color: G.col(0x4a4038), roughness: 0.8, metalness: 0.4 }), bk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.1, 0.09), st), fr = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.1), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, metalness: 0.1 })); bk.position.y = 3.0; fr.position.set(0, 3.0, 0.05); g.add(bk); g.add(fr); [-2.3, 2.3].forEach(function (x) { var p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 3.3, 8), st); p.position.set(x, 1.4, -0.08); p.rotation.z = x > 0 ? 0.03 : -0.01; g.add(p); });
    var x0 = -352, z0 = 10.6; g.position.set(x0, G.H(x0, z0) - 0.1, z0); g.rotation.set(0, -Math.PI / 2 + 0.28, 0.035, "YXZ"); g.traverse(function (o) { if (o.isMesh) o.castShadow = o.receiveShadow = G.HI; }); G.scene.add(g); sign = g;
  }
  citySign();

  // ---------- люди в салоне ----------
  function person(kind, seat, o) { var c = G.mkChar(kind, true), A = Object.assign({ m: "bench", seed: Math.random() * 9, sitK: 1 }, o || {}); B.body.add(c.root); c.root.position.set(seat[0], G.bus.SEATY - 0.80, seat[1] + 0.02); c.root.rotation.set(0, A.ry || 0, 0); cast.push({ c: c, A: A }); return c; }
  function bag() { var g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: G.col(0x3f4a34), roughness: 0.9 }), d = new THREE.MeshStandardMaterial({ color: G.col(0x23201c), roughness: 0.8 }), b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.5, 14), m); b.rotation.z = Math.PI / 2; b.scale.set(1, 1, 0.85); g.add(b); [-0.14, 0.14].forEach(function (x) { var s = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.012, 6, 20), d); s.rotation.y = Math.PI / 2; s.position.x = x; g.add(s); }); var h = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.013, 6, 18, Math.PI), d); h.position.y = 0.13; g.add(h); return g; }

  // ---------- звук мотора ----------
  function engine() { var A = G.AU; if (!A || !A.ac || S.eng) return; var ac = A.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), n = ac.createBufferSource(), nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = nb.getChannelData(0), l = 0; for (var i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = l * 9; } n.buffer = nb; n.loop = true; o.type = "sawtooth"; o2.type = "triangle"; f.type = "lowpass"; f.frequency.value = 210; g.gain.value = 0; o.connect(f); o2.connect(f); n.connect(f); f.connect(g); g.connect(ac.destination); o.start(); o2.start(); n.start(); S.eng = { ac: ac, o: o, o2: o2, f: f, g: g, n: n }; }
  function engSet(v, vol) { var e = S && S.eng; if (!e) return; var t = e.ac.currentTime, f = 34 + (v % 5.5) * 5 + v * 0.6; e.o.frequency.setTargetAtTime(f, t, 0.1); e.o2.frequency.setTargetAtTime(f * 1.5, t, 0.1); e.f.frequency.setTargetAtTime(150 + v * 14, t, 0.1); e.g.gain.setTargetAtTime(vol, t, 0.12); }
  function engOff() { var e = S && S.eng; if (!e) return; e.g.gain.setTargetAtTime(0, e.ac.currentTime, 0.25); setTimeout(function () { try { e.o.stop(); e.o2.stop(); e.n.stop(); } catch (x) { /* уже */ } }, 1500); S.eng = null; }

  // ================= СЦЕНА 1: АВТОБУС =================
  function base(full) { css(); document.body.classList.add("gvintro"); ov = document.createElement("div"); ov.id = "gvI"; document.body.appendChild(ov); var o = { full: full, t: 0, s: 0, v: 0, bl: el("bl"), cr: el("cr"), lg: el("lg"), keep: { t: G.state.t, auto: G.state.auto, rain: G.state.rainOn, near: G.camera.near }, cut: -1, seen: {} }; o.lg.appendChild(logo()); var k = el("sk", "button"); k.type = "button"; k.textContent = TR("Пропустить"); k.addEventListener("click", function (e) { e.stopPropagation(); end(true); }); o.sk = k; return o; }
  function black(on, fast) { S.dark = on; S.bl.classList.toggle("fast", !!fast); S.bl.classList.toggle("off", !on); }
  function say(a, b) { S.cr.innerHTML = ""; if (a || b) { var s = document.createElement("small"), t = document.createElement("b"); s.textContent = TR(a || ""); t.textContent = TR(b || ""); S.cr.appendChild(s); S.cr.appendChild(t); } S.cr.classList.toggle("on", !!(a || b)); S.cr.classList.toggle("rt", a === "Автовокзал · 18:55"); if ((a || b) && G.VR && G.VR.on && G.VR.ui) G.VR.ui.note(b || a, 4); }
  function play(tap) {
    if (S || !G.me) return false; S = base(true); S.k = "bus"; G.menu = true; var me = G.me; S.O = stationRoute(); B = G.bus.build({ light: true }); B.x = -640; var stp = on(S.O, S.O.stop); G.PK.slice().forEach(function (V) { if (!V.gone && Math.hypot(V.x - stp.x, V.z - stp.z) < 17) G.pkHide(V); }); G.trafClear = true; S.me0 = { x: me.x, z: me.z }; if (G.gate) G.gate(false);
    // кто едет: ты у правого окна, водитель и попутчики
    S.seat = [-0.97, -1.85]; me.mode = "bus"; me.A.act = null; me.A.gun = null; me.A.m = "bench"; me.A.sitK = 1; me.A.spd = 0; me.vx = me.vz = 0; me.c.root.visible = true; S.bag = bag(); S.bag.position.set(-0.54, G.bus.SEATY + 0.17, -1.87); S.bag.rotation.y = 0.2; S.bag.children[3].rotation.x = 1.3; S.bag.children[3].scale.setScalar(0.8); B.body.add(S.bag); // ручка лежит
    var reg = G.LOOKS.filter(function (l) { return l.farOk && /reg|port|ind/.test(l.kind); }), n = 0; function look() { return reg.length ? reg[(n++ * 3) % reg.length].far : "gavanMe"; }
    try { person(look(), [0.62, 3.95], { m: "sit" }).root.position.y = G.bus.FLOOR + 0.62 - 0.80 + 0.02; person(look(), [0.97, 1.35], { nod: true }); person(look(), [0.52, -1.05], { read: true }); person(look(), [-0.97, -2.65], {}); if (G.HI) { person(look(), [0.97, -2.65], { gest: true, ry: -0.5 }); person(look(), [0.52, -2.65], { ry: 0.5 }); } } catch (e) { console.warn("пассажиры", e); }
    G.state.t = 17.5; G.state.auto = false; G.state.rainOn = false; G.state.rain = 0; G.applyTime(); S.hold = !tap; if (S.hold) { var b = el("tap", "button"); b.type = "button"; b.innerHTML = "<b></b><span></span>"; b.firstChild.textContent = TR("ПОСЛЕДНИЙ РЕЙС"); b.lastChild.textContent = TR("Сесть в автобус"); b.addEventListener("click", function () { b.classList.add("off"); go(); }); S.tapB = b; S.sk.style.display = "none"; } else go();
    return true;
  }
  // Прогреваем сцены, пока экран чёрный: видеокарта заранее получает город, дорогу и автобус, и в пути ничего не дёргается
  function warm() {
    if (G.VR || S.k !== "bus") return; var c = G.camera, s0 = S.s, t0 = S.t, on0 = S.on; S.on = true; S.t = 1;
    try { [14, 110, 190, 264, 330, 420, Math.max(430, S.O.stop - 70), S.O.stop - 20].forEach(function (s) { S.s = s; rideAt(S.O.full, s, B, 0); G.bus.pose(B, 0.01, true); B.root.updateMatrixWorld(true); shots(0); var q = G.SCN.cam; if (!q) return; c.position.set(q.x, q.y, q.z); c.lookAt(q.tx, q.ty, q.tz); c.fov = q.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); G.drawNow(); }); } catch (e) { console.warn("прогрев", e); }
    S.s = s0; S.t = t0; S.on = on0; S.seen = {}; S.out = false; if (S.hid) { G.headShow(true); S.hid = false; } S.lg.classList.remove("on"); say(); rideAt(S.O.full, S.s, B, 0); G.bus.pose(B, 0.01, true); G.SCN.cam = null;
  }
  function go() { if (!S || S.on) return; warm(); S.on = true; S.sk.style.display = ""; G.audioOn(); if (G.radio) G.radio.theme(); if (S.k === "bus") engine(); setTimeout(function () { if (S) black(false); }, 250); }
  // точка в осях автобуса → мир
  var a1 = new THREE.Vector3(), a2 = new THREE.Vector3();
  function inBus(x, y, z, o) { return B.body.localToWorld((o || a1).set(x, y, z)); }
  function camW(px, py, pz, tx, ty, tz, f) { G.SCN.cam = { x: px, y: Math.max(py, G.H(px, pz) + 0.25), z: pz, tx: tx, ty: ty, tz: tz, fov: f || 45 }; }
  function camB(px, py, pz, tx, ty, tz, f) { inBus(px, py, pz, a1); inBus(tx, ty, tz, a2); G.SCN.cam = { x: a1.x, y: a1.y, z: a1.z, tx: a2.x, ty: a2.y, tz: a2.z, fov: f || 55 }; }
  function once(k, f) { if (!S.seen[k]) { S.seen[k] = 1; f(); } }
  function busStep(dt) {
    var O = S.O, me = G.me, left = O.stop - S.s, SD = S.seat; if (!S.on) { S.s = 0; }
    var vm = B.x < -318 ? 17 : 11.5; for (var q = 0; q < 26; q += 4) { var c = curve(O, S.s + q); if (c > 0.16) vm = Math.min(vm, 5.6 + q * 0.32); } if (S.st == null) vm = Math.min(vm, Math.sqrt(Math.max(0, 2 * 1.7 * (left - 0.15)))); else if (S.st < 3) vm = 0; else vm = 9;
    var v0 = S.v; if (S.on) S.v += clamp(vm - S.v, -dt * 3.2, dt * (S.st === 3 ? 1.5 : 2.4)); if (S.t < 0.1) S.v = 17; B.a = (S.v - v0) / Math.max(dt, 1e-3); S.s += S.v * dt; B.v = S.v; G.path.rideAt(O.full, S.s, B, dt); G.bus.pose(B, dt, true); if (B.lamp) B.lamp.intensity *= 0.4; if (B.halo) B.halo.opacity = 0.42; // вечер, фары горят всегда, свет в салоне мягкий
    B.root.updateMatrixWorld(true); if (S.on) engSet(S.v, S.out ? 0.05 : 0.11);
    // встречные и попутные мимо автобуса не едут сквозь него
    G.TRAF.slice().forEach(function (V) { if (Math.hypot(V.x - B.x, V.z - B.z) < 26) { var f = (V.x - B.x) * Math.sin(B.h) + (V.z - B.z) * Math.cos(B.h), r = (V.x - B.x) * Math.cos(B.h) - (V.z - B.z) * Math.sin(B.h); if (Math.abs(r) < 2.6 && f > -9) G.trafGone(V); } });
    cast.forEach(function (p) { G.animMan(p.c, p.A, dt); if (p.A.m === "sit") { p.c.armL.rotation.set(-0.94, 0, 0.1); p.c.armR.rotation.set(-0.94, 0, -0.1); p.c.foreL.rotation.set(-0.16, 0, 0); p.c.foreR.rotation.set(-0.16, 0, 0); } }); // водитель держит руль
    if (S.out || S.st != null) { var cq = G.camera.position; G.PEDS.forEach(function (p) { if (Math.hypot(p.x - cq.x, p.z - cq.z) < 4.2) p.x += 400; }); } // прохожие не лезут в камеру
    if (S.st == null || S.st < 1) { // ты сидишь у окна: смотришь на город, иногда на дорогу
      inBus(SD[0], G.bus.SEATY - 0.80, SD[1] + 0.02, a1); me.x = a1.x; me.y = a1.y; me.z = a1.z; me.h = B.h; me.A.m = "bench"; me.A.sitK = 1; me.A.look = S.look == null ? -0.7 : S.look; if (G.VR) { G.ride = { body: B.body, eye: S.eye || (S.eye = new THREE.Vector3(SD[0] + 0.02, G.bus.SEATY + 0.80, SD[1] + 0.12)), h: B.h, turn: -0.5 }; vrLogo(); }
    }
    shots(dt);
    if (S.st == null && left < 0.5 && S.v < 0.3) { S.st = 0; S.v = 0; S.tt = 0; } if (S.st != null) arrive(dt);
  }
  // в шлеме логотип висит впереди автобуса, прямо над дорогой
  function vrLogo() { if (!G.VR.on) return; if (!S.vl) { var t = new THREE.CanvasTexture(logo()); t.encoding = THREE.sRGBEncoding; S.vl = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, opacity: 0 })); S.vl.renderOrder = 870; S.vl.position.set(-9, 3.4, 13); S.vl.rotation.y = Math.PI - 0.6; B.body.add(S.vl); } var on = B.x > -338 && B.x < -215; S.vl.material.opacity += ((on ? 1 : 0) - S.vl.material.opacity) * 0.04; S.vl.visible = S.vl.material.opacity > 0.02; }
  function shots(dt) {
    var t = S.t, x = B.x, me = G.me; S.out = false; if (S.st != null) return; void dt;
    var near = 0.3; if (!S.on) { camW(-566, G.H(-566, 9.5) + 1.1, 8.6, -600, G.H(-600, 2) + 2, 2.6, 40); G.camera.near = 0.3; return; }
    if (x < -548) { S.out = true; camW(-566, G.H(-566, 9) + 0.75 + t * 0.12, 8.2, B.x + 2, B.y + 1.6, B.z, 38 - Math.min(10, t * 1.2)); once("a", function () { say("AOYT", "Ржавая Гавань"); }); }
    else if (x < -468) { once("b", function () { say("Рейс 24 · 18:40", "Последний автобус на сегодня"); }); near = 0.05; S.look = -0.9; var k = smooth((x + 548) / 80); camB(0.2 - k * 0.1, 1.78, -0.42 - k * 0.3, -0.98, 1.98, -1.36 + k * 0.12, 54 - k * 4); }
    else if (x < -385) { once("c", function () { say(); }); near = 0.05; S.look = -0.3; var k2 = smooth((x + 468) / 83); camB(0.05, 2.08 + k2 * 0.03, -4.2 + k2 * 1.5, 0.0, 1.86, 4, 62); }
    else if (x < -338) { S.out = true; once("d", function () { say(); }); var kd = smooth((x + 385) / 47); camW(-367 + kd * 2, G.H(-367, 12) + 1.15, 13.4, -350 + kd * 6, G.H(-350, 9) + 3.0 - kd * 0.4, 8.6 - kd * 3.4, 46); }
    else if (x < -205 && S.s < S.O.stop - 60) { S.out = true; once("e", function () { S.lg.classList.add("on"); }); var k3 = smooth((x + 338) / 120), hh = 5 + k3 * 30; camW(B.x - 20 - k3 * 18, B.y + hh, B.z + 9 - k3 * 5, B.x + 46 + k3 * 60, B.y + 4 + k3 * 3, B.z - 4, 56); }
    else { once("f", function () { S.lg.classList.remove("on"); say("Старый город", "Конечная через минуту"); }); near = 0.05; S.look = -1.0; if (S.O.stop - S.s > 34) { inBus(S.seat[0], 0, S.seat[1], a1); var sw = Math.sin(t * 0.5) * 0.12; G.headShow(false); S.hid = true; camB(-0.90, 2.0, -1.78, -4, 1.86, 0.4 + sw * 6, 60); } else { near = 0.3; S.out = true; once("g", function () { say(); }); var P = S.O, e = on(P, P.stop + 13), sR = G.path.right([Math.sin(P.h) * -1, Math.cos(P.h) * -1], [0, 0]); void sR; camW(e.x - Math.cos(P.h) * 3.4 + Math.sin(P.h) * 9, G.H(e.x, e.z) + 1.35, e.z + Math.sin(P.h) * 3.4 + Math.cos(P.h) * 9, B.x, B.y + 1.6, B.z, 40); } }
    if (S.hid && !(near === 0.05 && S.O.stop - S.s > 34)) { G.headShow(true); S.hid = false; } G.camera.near = near;
  }
  // остановка: двери шипят, ты выходишь, автобус уезжает
  function arrive(dt) {
    var me = G.me, P = S.O, rx = -Math.cos(B.h), rz = Math.sin(B.h), dz = 3.88; S.tt += dt; var T = S.tt; G.camera.near = 0.3;
    if (S.st === 0) { B.kneel = Math.min(1, (B.kneel || 0) + dt); if (T > 0.5) G.bus.doors(B, true); if (T > 1.9) { S.st = 1; S.tt = 0; G.ride = null; me.A.m = "walk"; me.A.look = 0; G.headShow(true); } }
    if (S.st === 1) { // из прохода к двери, по ступеньке и на тротуар
      var k = clamp(T / 3.1, 0, 1), W0 = [[-0.12, 2.75, G.bus.FLOOR], [-0.12, dz, G.bus.FLOOR], [-1.0, dz, G.bus.FLOOR], [-1.75, dz, 0.22], [-3.9, dz + 0.2, 0.16]], u = k * (W0.length - 1), i = Math.min(W0.length - 2, Math.floor(u)), f = u - i, a = W0[i], b = W0[i + 1], lx = a[0] + (b[0] - a[0]) * f, lz = a[1] + (b[1] - a[1]) * f, ly = a[2] + (b[2] - a[2]) * f; inBus(lx, ly - (B.kneel || 0) * 0, lz, a1); me.x = a1.x; me.z = a1.z; var gy = G.gY(a1.x, a1.z, a1.y); me.y = i >= 3 ? gy + (1 - f) * Math.max(0, a1.y - gy) : a1.y; var wh = Math.atan2(b[0] - a[0], b[1] - a[1]) + B.h; me.h += G.angD(wh, me.h) * Math.min(1, dt * 7); me.A.m = "walk"; me.A.spd = 1.25;
      if (k >= 1) { S.st = 2; S.tt = 0; me.A.spd = 0; me.A.m = "idle"; S.x1 = me.x; S.z1 = me.z; }
    }
    if (S.st === 2) { me.A.m = "idle"; me.A.spd = 0; me.h += G.angD(Math.atan2(-rx, -rz) + 0.5, me.h) * Math.min(1, dt * 3); if (T > 0.9) G.bus.doors(B, false); if (T > 2.0) { S.st = 3; S.tt = 0; B.kneel = 0; } }
    if (S.st === 3) { B.kneel = 0; me.A.look = clamp(G.angD(Math.atan2(B.x - me.x, B.z - me.z), me.h), -0.9, 0.9); once("h", function () { say("Автовокзал · 18:55", "Ну здравствуй, Гавань"); }); if (T > 4.6) { end(false); return; } }
    if (S.bag) { if (S.st >= 1 && S.bag.parent === B.body) { B.body.remove(S.bag); S.bag.children[3].rotation.x = 0; S.bag.children[3].scale.setScalar(1); me.c.foreL.add(S.bag); S.bag.position.set(0, -0.62, 0.02); S.bag.rotation.set(0, Math.PI / 2, 0); S.bag.scale.setScalar(1 / G.HS); } }
    var cx, cy, cz, sx = Math.sin(B.h), cz0 = Math.cos(B.h); if (S.st < 2) { var kk = smooth(S.st ? T / 3 : 0); cx = B.x + sx * (8.6 - kk * 1.6) + rx * (4.6 + kk * 1.4); cz = B.z + cz0 * (8.6 - kk * 1.6) + rz * (4.6 + kk * 1.4); cy = G.gY(cx, cz, B.y) + 1.35; camW(cx, cy, cz, B.x + sx * 3.4 + rx * (1.6 + kk * 1.6), B.y + 1.35, B.z + cz0 * 3.4 + rz * (1.6 + kk * 1.6), 44); }
    else { var k5 = smooth(S.st === 3 ? T / 4.6 : 0), yw = Math.atan2(-rx, -rz); cx = me.x - Math.sin(yw + 0.75 - k5 * 0.5) * (4.2 - k5 * 0.9); cz = me.z - Math.cos(yw + 0.75 - k5 * 0.5) * (4.2 - k5 * 0.9); if (G.cell(cx, cz) === 2) { cx = me.x - Math.sin(yw) * 1.9 + sx * 1.2; cz = me.z - Math.cos(yw) * 1.9 + cz0 * 1.2; } cy = me.y + 1.75 + k5 * 0.35; camW(cx, cy, cz, me.x - Math.sin(yw) * -3, me.y + 1.35, me.z - Math.cos(yw) * -3, 50); } void P;
  }

  // ================= КОРОТКИЕ СЦЕНЫ ПРИ КАЖДОМ ЗАПУСКЕ =================
  var TS = [
    { t: 6.9, f: function (k) { camW(-60 + k * 26, 7 + k * 5, G.QUAY + 46 - k * 8, -10 + k * 20, 15, G.QUAY - 40, 48); } },                    // рассвет, порт с воды
    { t: 22.4, rain: 1, f: function (k) { camW(-1.5, 1.2 + k * 0.6, 40 - k * 16, 3, 5 + k * 3, -60, 52); } },                                 // ночь и дождь в центре
    { t: 18.6, f: function (k) { camW(-70 + k * 70, 78 - k * 6, -268 + k * 12, 10, 8, 60, 50); } },                                          // закат с Холма
    { t: 13.2, f: function (k) { camW(-232 + k * 22, 3.4 + k * 9, 8 + k * 6, -170, 7, 34, 54); } },                                          // день в Старом городе
    { t: 23.6, f: function (k) { var a = 0.4 + k * 0.7; camW(270 + Math.sin(a) * 60, 16 + k * 10, G.QUAY + 78 + Math.cos(a) * 46, 262, 15, G.QUAY + 60, 50); } } // маяк ночью
  ];
  function title(i) { if (S || !G.me) return false; var n = i == null ? Math.floor(Math.random() * TS.length) : i; S = base(false); S.k = "title"; S.sc = TS[n % TS.length]; G.menu = true; G.state.t = S.sc.t; G.state.auto = false; G.state.rainOn = !!S.sc.rain; G.state.rain = S.sc.rain || 0; G.applyTime(); G.me.c.root.visible = false; var b = el("tap", "button"); b.type = "button"; b.style.placeContent = "end center"; b.style.paddingBottom = "12vh"; b.innerHTML = "<span></span>"; b.firstChild.textContent = TR("Играть"); b.addEventListener("click", function () { G.audioOn(); end(false); }); S.sk.style.display = "none"; S.lg.classList.add("on"); S.lg.style.placeContent = "start center"; S.lg.style.paddingTop = "11vh"; setTimeout(function () { if (S) black(false); }, 200); S.on = true; return true; }

  // ================= ГЛАВНОЕ МЕНЮ: ТАБЛО АВТОВОКЗАЛА =================
  // Вечер, дождь только что прошёл, автобус №24 стоит с открытыми дверями. Меню — перелистывающееся табло отправлений.
  var MN = null, LET = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ0123456789";
  function menuCss() {
    if (document.getElementById("gvMnCss")) return; var s = document.createElement("style"); s.id = "gvMnCss"; s.textContent = [
      "#gvI.mn::before, #gvI.mn::after { display: none; } #gvI.mn .sh { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(6,6,10,.72) 0%, rgba(6,6,10,.34) 42%, transparent 66%), linear-gradient(0deg, rgba(6,6,10,.5), transparent 30%); pointer-events: none; }",
      "#gvI .bd { position: absolute; z-index: 2; left: max(4vw, env(safe-area-inset-left, 0px)); top: 50%; transform: translateY(-50%); width: min(560px, 52vw); --c: clamp(13px, 2.05vw, 25px); }",
      "#gvI .bd > canvas { display: block; width: min(82%, 62vh); height: auto; margin: 0 0 clamp(8px, 2.4vh, 22px) -1%; filter: drop-shadow(0 8px 22px rgba(0,0,0,.6)); }",
      "#gvI .fr { position: relative; padding: clamp(9px, 1.5vw, 18px); border-radius: 9px; background: linear-gradient(170deg, #4b4e53 0%, #2c2e32 9%, #232529 55%, #17181b 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,.28), inset 0 -2px 3px rgba(0,0,0,.7), 0 24px 60px rgba(0,0,0,.62), 0 2px 0 #0c0d0f; }",
      "#gvI .fr::before { content: ''; position: absolute; inset: 0; border-radius: 9px; pointer-events: none; opacity: .5; background: radial-gradient(circle at 8% 96%, rgba(150,70,28,.55), transparent 17%), radial-gradient(circle at 97% 4%, rgba(150,70,28,.42), transparent 13%), radial-gradient(circle at 91% 99%, rgba(130,60,26,.4), transparent 11%); }",
      "#gvI .fr > i { position: absolute; width: 9px; height: 9px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #c4c7cb, #5c5f64 60%, #2a2b2e); box-shadow: 0 1px 2px #000; } #gvI .fr > i:nth-of-type(1) { left: 5px; top: 5px; } #gvI .fr > i:nth-of-type(2) { right: 5px; top: 5px; } #gvI .fr > i:nth-of-type(3) { left: 5px; bottom: 5px; } #gvI .fr > i:nth-of-type(4) { right: 5px; bottom: 5px; }",
      "#gvI .hd { display: flex; justify-content: space-between; align-items: baseline; padding: 0 12px clamp(5px, 1vh, 10px); color: #f0c04a; font: 700 calc(var(--c) * .82)/1 var(--font); letter-spacing: .14em; text-transform: uppercase; } #gvI .hd time { color: #f4efe2; letter-spacing: .06em; }",
      "#gvI .rw { position: relative; display: flex; align-items: center; gap: calc(var(--c) * .5); width: 100%; padding: clamp(4px, .85vh, 8px) 5px; margin: 0; border: 0; border-top: 1px solid rgba(0,0,0,.75); box-shadow: inset 0 1px 0 rgba(255,255,255,.05); background: #0d0e10; color: #f4efe2; cursor: pointer; text-align: left; min-height: 44px; font: inherit; } #gvI .rw:last-child { border-radius: 0 0 4px 4px; }",
      "#gvI .fl { display: flex; gap: 1px; } #gvI .fl u { position: relative; display: block; width: var(--c); height: calc(var(--c) * 1.5); border-radius: 2px; text-decoration: none; text-align: center; font: 700 calc(var(--c) * 1.16)/calc(var(--c) * 1.5) var(--font); background: linear-gradient(180deg, #2b2d31 0%, #1f2124 49%, #0b0c0d 50%, #191b1e 52%, #222428 100%); box-shadow: inset 0 0 0 1px rgba(0,0,0,.6), 0 1px 1px rgba(0,0,0,.6); } #gvI .fl u::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; height: 1px; background: #000; box-shadow: 0 1px 0 rgba(255,255,255,.07); } #gvI .fl u.t { animation: gvFlap .085s linear; } @keyframes gvFlap { 0% { transform: scaleY(1); filter: brightness(1.5); } 50% { transform: scaleY(.55); } 100% { transform: scaleY(1); } }",
      "#gvI .nu u { color: #f0c04a; } #gvI .rw em { margin-left: auto; padding-right: 4px; font: 700 calc(var(--c) * .74)/1 var(--font); font-style: normal; letter-spacing: .07em; text-transform: uppercase; color: #9b968a; white-space: nowrap; }",
      "#gvI .rw.on, #gvI .rw:focus-visible { background: #1d1709; outline: none; } #gvI .rw.on .nm u { color: #ffd65c; text-shadow: 0 0 9px rgba(255,190,60,.45); } #gvI .rw.on em { color: #ffd65c; } #gvI .rw.on::before { content: ''; position: absolute; left: -7px; top: 50%; width: 7px; height: 7px; margin-top: -3px; border-radius: 50%; background: #ffb52a; box-shadow: 0 0 10px 3px rgba(255,170,40,.7); animation: gvLed 1.1s steps(2) infinite; } @keyframes gvLed { 50% { opacity: .25; } }",
      "@media (max-width: 640px) and (orientation: portrait) { #gvI .bd { left: 4vw; right: 4vw; width: auto; top: auto; bottom: 5vh; transform: none; --c: 4.1vw; } #gvI .rw em { font-size: calc(var(--c) * .66); letter-spacing: .03em; } #gvI .bd > canvas { position: fixed; top: calc(5vh + env(safe-area-inset-top, 0px)); left: 11vw; width: 78vw; margin: 0; } #gvI.mn .sh { background: linear-gradient(0deg, rgba(6,6,10,.8), transparent 70%); } }",
      "@media (max-height: 420px) { #gvI .bd { --c: clamp(12px, 1.75vw, 18px); } #gvI .bd > canvas { width: 40vh; margin-bottom: 5px; } #gvI .rw { min-height: 38px; } }"].join("\n"); document.head.appendChild(s);
  }
  function flap(box, text, n) { // буквы щёлкают, пока не встанет нужная
    text = (text + " ".repeat(n)).slice(0, n); while (box.children.length < n) box.appendChild(document.createElement("u")); Array.prototype.forEach.call(box.children, function (u, i) { var c = text[i], k = 2 + i * 0.35 + Math.random() * 4 | 0; clearInterval(u.tm); if (u.textContent === c) return; if (c === " " && !u.textContent.trim()) { u.textContent = " "; return; } u.tm = setInterval(function () { u.classList.remove("t"); void u.offsetWidth; u.classList.add("t"); if (k-- > 0) u.textContent = LET[Math.random() * LET.length | 0]; else { u.textContent = c; clearInterval(u.tm); } }, 62); });
  }
  function clack(n) { var A = G.AU; if (!A || !A.tink) return; for (var i = 0; i < n; i++) setTimeout(function () { if (G.AU) G.AU.tink(0.5); }, i * 48 + Math.random() * 20); }
  function menu() {
    if (S || !G.me) return false; menuCss(); S = base(false); S.k = "menu"; S.sk.style.display = "none"; ov.classList.add("mn"); var sh = el("sh"), me = G.me, O = S.O = stationRoute(); ov.insertBefore(sh, ov.firstChild); G.menu = true;
    var stp = on(O, O.stop); G.PK.slice().forEach(function (V) { if (!V.gone && Math.hypot(V.x - stp.x, V.z - stp.z) < 17) G.pkHide(V); }); B = G.bus.build({ light: true }); B.h = stp.h; rideAt(O.full, O.stop, B, 0); B.v = 0; B.kneel = 1; G.bus.doors(B, true); G.bus.pose(B, 3, true); B.root.updateMatrixWorld(true);
    var reg = G.LOOKS.filter(function (l) { return l.farOk && /reg|port|ind/.test(l.kind); }); function look(i) { return reg.length ? reg[(i * 3) % reg.length].far : "gavanMe"; } try { person(look(0), [0.62, 3.95], { m: "sit" }).root.position.y = G.bus.FLOOR - 0.16; person(look(1), [0.97, 1.35], { nod: true }); person(look(2), [-0.97, -1.85], { read: true }); person(look(3), [0.52, -1.05], {}); } catch (e) { console.warn("пассажиры", e); }
    G.state.t = 20.35; G.state.auto = false; G.state.rainOn = true; G.state.rain = 0.62; G.applyTime(); S.me0 = { x: me.x, z: me.z, h: me.h }; me.mode = "bus"; me.A.act = null; me.A.gun = null; me.A.m = "idle"; me.A.spd = 0; me.c.root.visible = true; S.bag = bag(); me.c.foreL.add(S.bag); S.bag.position.set(0, -0.62, 0.02); S.bag.rotation.set(0, Math.PI / 2, 0); S.bag.scale.setScalar(1 / G.HS);
    // само табло
    var bd = el("bd"); bd.appendChild(logo()); var fr = document.createElement("div"); fr.className = "fr"; fr.innerHTML = "<i></i><i></i><i></i><i></i><div class='hd'><span></span><time></time></div>"; fr.querySelector("span").textContent = TR("Отправление"); fr.querySelector("time").textContent = "20:21"; bd.appendChild(fr); MN = { fr: fr, rows: [], i: 0, page: "" }; page("main"); S.on = true; setTimeout(function () { if (S) black(false); }, 350);
    function wake() { ov && ov.removeEventListener("pointerdown", wake); G.audioOn(); if (G.radio && S && S.k === "menu") G.radio.theme(); } ov.addEventListener("pointerdown", wake); return true;
  }
  function hi() { return G.HI ? "Высокая" : "Низкая"; }
  function pages(k) {
    var seen = false; try { seen = !!localStorage.getItem(KEY); } catch (e) { seen = false; } var go2 = G.STORY.n > 0 || seen;
    if (k === "set") return [["01", "Графика", hi(), function () { try { localStorage.setItem("gavan-gfx", G.HI ? "lo" : "hi"); } catch (e) { /* ничего */ } location.reload(); }], ["02", "Зима", G.winter && G.winter.on ? "Да" : "Нет", function () { if (G.setWinter) G.setWinter(!G.winter.on); page("set"); }], ["03", "Вид", G.FP.on ? "Из глаз" : "Сзади", function () { G.$("bView").click(); page("set"); }], ["04", "Управление", "Чувствительность", function () { G.sensOpen(); }], ["05", "Назад", "", function () { page("main"); }]];
    var L = [go2 ? ["24", "Продолжить", G.STORY.n ? TR("Квест") + " " + Math.min(G.STORY.n + 1, G.QN || 12) : "Посадка", function () { end(false); }] : ["24", "В Гавань", "Посадка", ride], ["24", go2 ? "Заставка" : "Без поездки", go2 ? "Смотреть" : "Сразу", go2 ? ride : function () { try { localStorage.setItem(KEY, "1"); } catch (e) { /* ничего */ } end(false); }], ["07", "Настройки", "Графика и вид", function () { page("set"); }]];
    if (!APP) return L;
    // отдельное приложение: здесь же выбор мира и аватар
    if (G.OPEN) L[0] = ["24", "В город", "Открытый мир", function () { end(false); }];
    L.splice(2, 0, G.OPEN ? ["11", "Сюжет", G.STORY.n >= (G.QN || 12) ? "Пройден" : "Квесты", function () { G.modeGo(false); }] : ["11", "Открытый мир", "Без сюжета", function () { G.modeGo(true); }], ["15", "С друзьями", G.net && G.net.ses() ? "Онлайн" : "Нужен аккаунт", function () { if (G.net && G.net.ses()) $("dNetIn").hidden = false; else if (G.account) G.account(true); }], ["03", "Аватар", "Лицо и одежда", function () { location.href = "avatar.html"; }]); if (G.OPEN) L.splice(1, 1); return L;
  }
  function page(k) {
    var L = pages(k), n = 12; MN.page = k; MN.fr.querySelector(".hd span").textContent = TR(k === "set" ? "Настройки" : "Отправление"); MN.rows.forEach(function (r, i) { if (i >= L.length) { r.b.remove(); } }); MN.rows.length = Math.min(MN.rows.length, L.length); L.forEach(function (q, i) { var r = MN.rows[i]; if (!r) { var b = document.createElement("button"); b.type = "button"; b.className = "rw"; b.innerHTML = "<span class='fl nu'></span><span class='fl nm'></span><em></em>"; MN.fr.appendChild(b); r = MN.rows[i] = { b: b }; b.addEventListener("click", function () { if (!S || S.dead || S.leave) return; pick(i); G.audioOn(); clack(5); r.f(); }); b.addEventListener("pointerenter", function () { pick(i); }); b.addEventListener("focus", function () { pick(i); }); } r.f = q[3]; r.b.setAttribute("aria-label", TR(q[1])); flap(r.b.children[0], q[0], 2); flap(r.b.children[1], TR(q[1]).toUpperCase(), n); r.b.children[2].textContent = TR(q[2]); }); pick(0); clack(9);
  }
  function pick(i) { if (!MN) return; MN.i = (i + MN.rows.length) % MN.rows.length; MN.rows.forEach(function (r, k) { r.b.classList.toggle("on", k === MN.i); }); }
  // с табло — сразу в поездку
  function ride() { S.leave = true; S.bl.classList.add("fast"); S.bl.style.zIndex = 5; black(true); setTimeout(function () { var s = S; wipe(s); s.bl.parentNode && s.bl.parentNode.remove(); S = null; play(true); }, G.TEST ? 0 : 420); }
  function wipe(s) { if (s.bag && s.bag.parent) s.bag.parent.remove(s.bag); cast.forEach(function (p) { if (p.c.root.parent) p.c.root.parent.remove(p.c.root); try { G.HERO.dispose(p.c); } catch (e) { /* ничего */ } }); cast = []; if (B) { G.bus.drop(B); B = null; } MN = null; }
  function menuStep(dt) {
    var me = G.me, sx = Math.sin(B.h), cz = Math.cos(B.h), rx = -cz, rz = sx, t = S.t, pr = innerWidth < innerHeight; G.bus.pose(B, dt, true); B.root.updateMatrixWorld(true); cast.forEach(function (p) { G.animMan(p.c, p.A, dt); }); G.TRAF.slice().forEach(function (V) { if (Math.hypot(V.x - B.x, V.z - B.z) < 13) G.trafGone(V); });
    me.x = B.x + sx * 5.3 + rx * 2.75; me.z = B.z + cz * 5.3 + rz * 2.75; me.y = G.gY(me.x, me.z, B.y); me.h = B.h + 0.55 + Math.sin(t * 0.23) * 0.12; me.A.m = "idle"; me.A.spd = 0; me.A.look = Math.sin(t * 0.31) * 0.5;
    // камера еле дышит, как с рук
    var a = Math.sin(t * 0.11), b = Math.sin(t * 0.17 + 1), f = 10.6 + a * 0.5, r = pr ? 3.0 : 4.5 + b * 0.22, x = B.x + sx * f + rx * r, z = B.z + cz * f + rz * r; camW(x, G.gY(x, z, B.y) + 1.12 + b * 0.06, z, B.x + sx * 1.5 + rx * (pr ? 1.4 : 4.9), B.y + 1.75 + a * 0.05, B.z + cz * 1.5 + rz * (pr ? 1.4 : 4.9), pr ? 58 : 46); G.camera.near = 0.3; if (G.radio && !S.mus && G.AU && G.AU.ac && G.AU.ac.state === "running") { S.mus = 1; G.radio.theme(); }
  }

  function end(skip) {
    if (!S || S.dead) return; S.dead = true; var s = S, bus = s.k === "bus"; if (bus) try { localStorage.setItem(KEY, "1"); } catch (e) { /* ничего */ }
    G.ride = null; s.dark = true; s.bl.classList.add("fast"); s.bl.classList.remove("off"); engOff(); if (G.radio) G.radio.themeOff();
    setTimeout(function () {
      var me = G.me; G.SCN.cam = null; G.camera.near = s.keep.near; G.camera.updateProjectionMatrix(); G.state.auto = s.keep.auto; G.state.t = bus ? 18.4 : s.keep.t; G.state.rainOn = s.keep.rain; if (!s.keep.rain) G.state.rain = 0; G.applyTime(); G.headShow(true); me.c.root.visible = true; me.A.look = 0; G.menu = false; if (s.bag && s.bag.parent) s.bag.parent.remove(s.bag);
      if (s.k === "menu") { wipe(s); var P0 = G.SPT.station, ms = s.me0; if (ms) { me.x = ms.x; me.z = ms.z; } G.putMe(me.x, me.z, ms ? ms.h : Math.atan2(P0.n0[0], P0.n0[1])); }
      if (bus) { cast.forEach(function (p) { if (p.c.root.parent) p.c.root.parent.remove(p.c.root); try { G.HERO.dispose(p.c); } catch (e) { /* ничего */ } }); cast = []; var P = G.SPT.station, x = s.x1 != null ? s.x1 : P.x, z = s.z1 != null ? s.z1 : P.z; if (G.meBlocked(x, z)) { x = P.x; z = P.z; } if (G.STORY.n === 0) { G.putCar(P); } G.putMe(x, z, Math.atan2(P.n0[0], P.n0[1])); if (B) { G.bus.drop(B); B = null; } }
      if (G.gate) G.gate(true); G.trafClear = false; document.body.classList.remove("gvintro"); s.bl.classList.remove("fast"); s.bl.classList.add("off"); s.lg.classList.remove("on"); s.cr.classList.remove("on"); s.sk.remove(); S = null; setTimeout(function () { s.bl.parentNode && s.bl.parentNode.remove(); }, 1000); void skip;
    }, G.TEST ? 0 : 420);
  }
  window.addEventListener("keydown", function (e) { if (S && S.k === "menu" && MN) { if (/ArrowUp|KeyW/.test(e.code)) pick(MN.i - 1); else if (/ArrowDown|KeyS/.test(e.code)) pick(MN.i + 1); else if (/Enter|Space/.test(e.code) && !e.repeat) { e.preventDefault(); MN.rows[MN.i].b.click(); } else if (e.code === "Escape" && MN.page === "set") page("main"); return; } if (S && e.code === "Escape") end(true); else if (S && S.tapB && !S.on && /Enter|Space/.test(e.code)) { S.tapB.classList.add("off"); go(); } });
  G.intro = { play: play, title: title, menu: menu, end: end, repaint: function () { if (S && S.k === "menu" && MN) page(MN.page || "main"); }, on: function () { return !!S; }, get S() { return S; }, get B() { return B; } };
  // само включается только в отдельном приложении или по ссылке с ?intro=
  if (G.VR) { G.introVR = function () { var sn = false; try { sn = !!localStorage.getItem(KEY); } catch (e) { sn = false; } if (G.STORY.n === 0 && (!sn || ask) && !(window.__GV_TEST__ && !ask)) play(true); }; return stepper; }
  setTimeout(function () { var seen = false; try { seen = !!localStorage.getItem(KEY); } catch (e) { seen = false; } if (ask) { if (ask[1] === "1") play(); else if (ask[1] === "0") menu(); else title(+ask[1] - 2); } else if (APP) { var nt = null; try { nt = sessionStorage.getItem("gavan-net"); } catch (e) { nt = null; } if (!(nt && G.OPEN)) menu(); } void seen; }, 0);
  stepper.late = function () { if (S && S.k === "menu" && B) G.LPOOL.forEach(function (l) { if (l.position.distanceTo(G.camera.position) < 10) l.intensity = Math.min(l.intensity, 0.38); }); };
  return stepper;
  function stepFn(dt) { if (!S || S.dead) return; $("fUse").hidden = true; G.taps.use = 0; if (S.on) S.t += dt; if (S.k === "bus") busStep(dt); else if (S.k === "menu") { if (!S.leave) menuStep(dt); } else S.sc.f(smooth(Math.min(1, S.t / 26)) * 0.5 + Math.min(1, S.t / 26) * 0.5); }
});
