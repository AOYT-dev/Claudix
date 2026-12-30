// Ржавая Гавань: главное меню на сайте. Порт на закате, пункты написаны краской на морских контейнерах, верхний висит на кране.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  if (G.VR || window.CX_APP === "gavan" || /[?&](app=gavan|intro=)/.test(location.search)) return null;
  var ask = /[?&]menu=1/.test(location.search); if (G.TEST && !ask) return null;
  G.mainMenu = true; var go = false; try { go = sessionStorage.getItem("gavan-go") === "1"; sessionStorage.removeItem("gavan-go"); } catch (e) { go = false; }
  function begin() { if (G.tut && G.tut.need() && G.tut.start(begin1)) return; begin1(); }
  function begin1() { if (!G.OPEN && !G.STORY.n) { G.STORY.seen = 1; G.saveSave(); G.storyStart(0, 0, true); } else G.card(G.OPEN ? "Открытый мир" : "Сюжет", G.OPEN ? "Гоняй, работай, бери заказы" : "", 3); if (!G.OPEN && G.STORY.n) setTimeout(G.nextRoute, 1500); }
  if (go && !ask) { G.menuOn = function () { return true; }; setTimeout(begin, 300); return null; }

  var THREE = window.THREE, S = G.scene, TR = G.TR, clamp = G.clamp, col = G.col, $ = G.$, PX = -30, PZ = G.QUAY - 4.2, CW = 6.06, CH = 2.6, CD = 2.44, M = null;
  var st = document.createElement("style"); st.textContent = [
    "body.gvmenu .ui, body.gvmenu #aBox, body.gvmenu #joyZone, body.gvmenu #dCross, body.gvmenu #jobSay, body.gvmenu #navBox, body.gvmenu #dCard { display: none !important; }",
    "#gvM { position: fixed; inset: 0; z-index: 5; font-family: var(--font); } #gvM .sh { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(120% 100% at 60% 45%, transparent 55%, rgba(8,4,12,.6) 100%); }",
    "#gvM a { position: absolute; left: max(16px, env(safe-area-inset-left, 0px)); top: max(14px, env(safe-area-inset-top, 0px)); padding: 11px 15px; border-radius: 12px; background: rgba(12,10,16,.55); color: #f3ead6; text-decoration: none; font-weight: 700; }",
    "#gvM h1 { display: block !important; position: absolute; margin: 0; pointer-events: none; font: 700 clamp(3rem, 9.4vw, 8rem)/.84 var(--font); letter-spacing: -.01em; text-transform: uppercase; color: #f6ecd8; text-shadow: 0 4px 0 rgba(58,24,12,.85), 0 14px 44px rgba(20,6,10,.75); left: max(4.5vw, env(safe-area-inset-left, 0px)); top: 50%; transform: translateY(-58%); } #gvM h1 span { display: block; color: #ef7d3c; }",
    "#gvM .it { position: absolute; background: none; border: 0; padding: 0; cursor: pointer; border-radius: 4px; } #gvM .it:focus { outline: none; }",
    "#gvM .bl { position: absolute; inset: 0; background: #000; pointer-events: none; transition: opacity .7s; } #gvM .bl.off { opacity: 0; } #dNew { z-index: 30; }",
    "@media (orientation: portrait) { #gvM h1 { left: 0; right: 0; text-align: center; top: max(9vh, 68px); transform: none; font-size: min(16vw, 9.5vh); } }"].join("\n"); document.head.appendChild(st);

  // ================= КОНТЕЙНЕР =================
  var PAINT = [["#a8401f", "#f4e6cc"], ["#1f5d74", "#f0ead8"], ["#b98a1e", "#2a1a10"], ["#4c5a44", "#efe6d0"], ["#5a3a6a", "#f0e6f4"]];
  function seeded(n) { var s = n * 7919 + 13; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function paint(g, i, t, sub) {
    var W = 1024, H = 440, r = seeded(i + 3), P = PAINT[i % 5], k, x, y; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = P[0]; g.fillRect(0, 0, W, H);
    for (k = 0; k < 70; k++) { g.globalAlpha = 0.05 + r() * 0.06; g.fillStyle = r() < 0.5 ? "#fff" : "#000"; g.fillRect(r() * W, r() * H, 30 + r() * 220, 3 + r() * 40); }
    // надпись трафаретом
    g.globalAlpha = 0.94; g.fillStyle = P[1]; g.textAlign = "left"; g.textBaseline = "alphabetic"; var fs = 170; do { fs -= 4; g.font = "700 " + fs + "px 'Barlow Condensed', 'Arial Narrow', Arial"; } while (g.measureText(t).width > W - 110 && fs > 40); g.fillText(t, 54, sub ? 236 : 280);
    if (sub) { var f2 = 66; do { f2 -= 2; g.font = "700 " + f2 + "px 'Barlow Condensed', 'Arial Narrow', Arial"; } while (g.measureText(sub).width > W - 330 && f2 > 24); g.globalAlpha = 0.82; g.fillText(sub, 58, 330); }
    g.globalAlpha = 0.75; g.font = "700 30px 'Barlow Condensed', Arial"; g.textAlign = "right"; g.fillText("HRBU " + (240611 + i * 1373) + " " + (i + 3), W - 52, 62); g.fillText("22G1", W - 52, 96); g.font = "500 21px 'Barlow Condensed', Arial"; ["MAX GR 30 480 KG", "TARE 2 250 KG", "NET 28 230 KG"].forEach(function (q, n) { g.fillText(q, W - 52, 352 + n * 24); });
    // ржавчина: потёки сверху, пятна снизу, краска местами слезла вместе с буквами
    for (k = 0; k < 46; k++) { x = r() * W; y = r() < 0.7 ? 0 : r() * H * 0.7; var h = 30 + r() * 200, w = 2 + r() * 9, q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, "rgba(94,40,16," + (0.35 + r() * 0.4) + ")"); q.addColorStop(1, "rgba(94,40,16,0)"); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(x, y, w, h); }
    for (k = 0; k < 90; k++) { x = r() * W; y = r() < 0.62 ? H - r() * r() * 110 : r() * H; var a = 2 + r() * r() * 20; g.globalAlpha = 0.35 + r() * 0.5; g.fillStyle = ["#5a2812", "#7a3a18", "#3c1c10", "#94501f"][r() * 4 | 0]; g.beginPath(); for (var n = 0; n < 9; n++) { var an = n / 9 * 6.283, rr = a * (0.6 + r() * 0.7); g.lineTo(x + Math.cos(an) * rr * 1.4, y + Math.sin(an) * rr); } g.fill(); }
    g.globalAlpha = 1; var e = g.createLinearGradient(0, 0, 0, H); e.addColorStop(0, "rgba(0,0,0,.28)"); e.addColorStop(0.08, "rgba(0,0,0,0)"); e.addColorStop(0.85, "rgba(0,0,0,0)"); e.addColorStop(1, "rgba(0,0,0,.38)"); g.fillStyle = e; g.fillRect(0, 0, W, H);
  }
  function corr(w, h, n) { // гофра настоящей геометрией: свет ложится сам
    var P = [], U = [], d = 0.045, L = []; for (var i = 0; i < n; i++) { var a = i / n, s = 1 / n; L.push([a, 0], [a + s * 0.32, 0], [a + s * 0.5, -d], [a + s * 0.82, -d]); } L.push([1, 0]); for (i = 0; i < L.length - 1; i++) { var A = L[i], B = L[i + 1], x0 = (A[0] - 0.5) * w, x1 = (B[0] - 0.5) * w, y = h / 2; P.push(x0, -y, A[1], x1, -y, B[1], x1, y, B[1], x0, -y, A[1], x1, y, B[1], x0, y, A[1]); U.push(A[0], 0, B[0], 0, B[0], 1, A[0], 0, B[0], 1, A[0], 1); }
    var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
  }
  function box(p, m, w, h, d, x, y, z) { var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
  function container(i) {
    var g = new THREE.Group(), cv = document.createElement("canvas"); cv.width = 1024; cv.height = 440; var tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8; var fm = new THREE.MeshStandardMaterial({ map: tx, color: 0x8a8580, roughness: 0.7, metalness: 0.2, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.04 }), c = col(parseInt(PAINT[i % 5][0].slice(1), 16)), pm = new THREE.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.42), roughness: 0.6, metalness: 0.3 }), ir = new THREE.MeshStandardMaterial({ color: col(0x3a2a22), roughness: 0.7, metalness: 0.5 });
    var f = new THREE.Mesh(corr(CW - 0.24, CH - 0.3, 21), fm); f.position.z = CD / 2 - 0.03; f.castShadow = f.receiveShadow = true; g.add(f); var e = corr(CD - 0.2, CH - 0.3, 8); [1, -1].forEach(function (k) { var o = new THREE.Mesh(e, pm); o.rotation.y = k * Math.PI / 2; o.position.x = k * (CW / 2 - 0.03); o.castShadow = true; g.add(o); }); box(g, pm, CW - 0.1, 0.05, CD - 0.1, 0, CH / 2 - 0.05, 0); box(g, pm, CW - 0.1, CH - 0.2, 0.05, 0, 0, -CD / 2 + 0.06);
    [1, -1].forEach(function (a) { [1, -1].forEach(function (b) { box(g, pm, 0.15, CH, 0.15, a * (CW / 2 - 0.075), 0, b * (CD / 2 - 0.075)); [1, -1].forEach(function (y) { box(g, ir, 0.18, 0.13, 0.17, a * (CW / 2 - 0.085), y * (CH / 2 - 0.06), b * (CD / 2 - 0.08)); }); }); [1, -1].forEach(function (y) { box(g, pm, CW, 0.13, 0.1, 0, y * (CH / 2 - 0.075), a * (CD / 2 - 0.05)); }); });
    return { g: g, cv: cv, tx: tx, fm: fm, k: 0, i: i };
  }
  function story() { var o = null; try { o = G.OPEN ? JSON.parse(localStorage.getItem("gavan-save-v1") || "null") : G.SAVE; } catch (e) { o = null; } return o && o.story ? { n: +o.story.n || 0, go: !!(o.story.n || o.story.seen) } : { n: 0, go: false }; }
  function pages(k) {
    if (k === "set") return [["Графика", G.LITE ? "Экономная" : G.HI ? "Высокая" : "Низкая", function () { $("bGfx").click(); }], ["Вид", G.FP.on ? "Из глаз" : "Сзади", function () { $("bView").click(); page("set", 1); }], ["Язык", window.CLX && CLX.lang === "en" ? "English" : "Русский", function () { var b = document.querySelector("#bLang button[aria-pressed=false]"); if (b) b.click(); }], ["Назад", "", function () { page("main"); }]];
    var sv = story(), n = sv.n, dn = n >= G.QN; return [["Сюжет", dn ? "Пройден" : sv.go ? TR("Квест") + " " + (n + 1) + " / " + G.QN : "Начать с нуля", function () { play(false); }], ["Открытый мир", "Твои тачки из Виража", function () { play(true); }], ["С друзьями", G.net && G.net.ses() ? "Онлайн" : "Нужен аккаунт", function () { if (!G.net || !G.net.ses()) { $("dNoAcc").hidden = false; return; } $("dNetIn").hidden = false; }]].concat(sv.go ? [["Начать сначала", "Сюжет обнулится", function () { G.askNew(); }]] : [], [["Настройки", "", function () { page("set"); }]]);
  }
  function page(k, at) {
    var L = pages(k); M.page = k; M.L = L; M.C.forEach(function (c, i) { var q = L[i]; c.on = !!q; c.g.visible = !!q; c.b.hidden = !q; if (!q) return; paint(c.cv.getContext("2d"), c.i, TR(q[0]).toUpperCase(), q[1] ? TR(q[1]) : ""); c.tx.needsUpdate = true; c.b.setAttribute("aria-label", TR(q[0]) + (q[1] ? ". " + TR(q[1]) : "")); }); M.n = L.length; pick(at || 0, true);
  }
  function pick(i, q) { if (!M) return; i = (i + M.n) % M.n; if (i === M.i && !q) return; M.i = i; if (!q && G.AU) G.AU.clink(0, 0.25); }
  function press(i) { if (!M || M.out || !$("dNew").hidden || !$("dNetIn").hidden || !$("dNoAcc").hidden) return; pick(i); G.audioOn(); if (G.AU) G.AU.clink(0, 0.6); M.L[i][2](); }
  G.menuPlay = function (open) { if (M && !M.out) play(open); };
  function play(open) { M.out = 0.001; M.f = function () { if (open !== G.OPEN) { G.modeGo(open); return; } done(); }; setTimeout(function () { if (M) M.bl.classList.remove("off"); }, 350); setTimeout(function () { if (M) M.f(); }, 1150); }
  function done() {
    var m = M, me = G.me, p = m.p0; M = null; S.remove(m.g); m.C.forEach(function (c) { c.tx.dispose(); c.fm.dispose(); }); m.ov.classList.add("bye"); document.body.classList.remove("gvmenu"); G.state.t = p.t; G.state.auto = p.auto; G.state.rainOn = p.r; G.state.rain = 0; G.SCN.cam = null; G.menu = false; me.A.act = null; G.putMe(p.x, p.z, p.h); G.applyTime(); m.bl.classList.add("off"); setTimeout(function () { m.ov.remove(); }, 700); begin();
  }
  function open() {
    var me = G.me, ov = document.createElement("div"); ov.id = "gvM"; ov.innerHTML = "<div class='sh'></div><h1></h1><a href='./'>← Claudix</a><div class='bl'></div>"; var nm = TR("Ржавая Гавань").split(" "), h = ov.querySelector("h1"); h.textContent = nm[0]; var sp = document.createElement("span"); sp.textContent = nm.slice(1).join(" "); h.appendChild(sp); document.body.appendChild(ov); document.body.classList.add("gvmenu");
    M = { ov: ov, bl: ov.querySelector(".bl"), C: [], g: new THREE.Group(), i: 0, t: 0, out: 0, p0: { t: G.state.t, auto: G.state.auto, r: G.state.rainOn } }; G.menu = true; G.state.t = 17.45; G.state.auto = false; G.state.rainOn = false; G.state.rain = 0; $("fUse").hidden = true;
    M.y = G.gY(PX, PZ, 0); for (var i = 0; i < 5; i++) { var c = container(i); c.b = document.createElement("button"); c.b.type = "button"; c.b.className = "it"; (function (i, b) { b.addEventListener("pointerenter", function () { pick(i); }); b.addEventListener("focus", function () { pick(i); }); b.addEventListener("click", function () { press(i); }); })(i, c.b); ov.insertBefore(c.b, M.bl); M.g.add(c.g); M.C.push(c); }
    // траверса крана и тросы держат верхний контейнер
    var yl = new THREE.MeshStandardMaterial({ color: col(0xe0a21a), roughness: 0.5, metalness: 0.4 }), bk = new THREE.MeshStandardMaterial({ color: col(0x16181c), roughness: 0.6, metalness: 0.6 }), sr = M.sr = new THREE.Group(); box(sr, yl, CW, 0.22, 0.34, 0, 0.3, 0); [1, -1].forEach(function (a) { box(sr, yl, 0.26, 0.2, CD, a * (CW / 2 - 0.13), 0.22, 0); [1, -1].forEach(function (b) { box(sr, bk, 0.14, 0.24, 0.14, a * (CW / 2 - 0.1), 0.08, b * (CD / 2 - 0.1)); var r = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 26, 6), bk); r.position.set(a * 1.3, 13.4, b * 0.5); sr.add(r); }); }); box(sr, bk, 3.0, 0.5, 1.2, 0, 0.64, 0); M.g.add(sr); S.add(M.g);
    page("main"); if (document.fonts && document.fonts.load) document.fonts.load("700 100px 'Barlow Condensed'").then(function () { if (M) page(M.page, M.i); }).catch(function () { /* без шрифта */ }); setTimeout(function () { if (M) M.bl.classList.add("off"); }, 500);
  }
  window.addEventListener("keydown", function (e) { if (!M || M.out) return; if (!$("dNetIn").hidden || !$("dNoAcc").hidden) { if (e.code === "Escape") { $("dNetIn").hidden = $("dNoAcc").hidden = true; } return; } if (!$("dNew").hidden) { if (e.code === "Escape") $("nwNo").click(); return; } if (/ArrowUp|KeyW/.test(e.code)) pick(M.i - 1); else if (/ArrowDown|KeyS/.test(e.code)) pick(M.i + 1); else if (/Enter|Space/.test(e.code) && !e.repeat) { e.preventDefault(); press(M.i); } else if (e.code === "Escape" && M.page === "set") page("main"); });
  var v = new THREE.Vector3();
  function step(dt, now) {
    if (!M) return; if (M.p0.x == null) { M.p0.x = G.me.x; M.p0.z = G.me.z; M.p0.h = G.me.h; } M.t += dt; if (M.out) M.out += dt; var t = M.t, me = G.me, c = G.camera, pr = innerHeight > innerWidth, n = M.n; $("fUse").hidden = true; G.taps.use = 0;
    // стопка: снизу вверх, первый пункт сверху и висит на кране
    M.C.forEach(function (q, i) { if (!q.on) return; var sel = i === M.i, top = i === 0; q.k += ((sel ? 1 : 0) - q.k) * Math.min(1, dt * 7); var y = M.y + (n - 1 - i + 0.5) * CH, jit = [0.10, -0.16, 0.12, 0][(i + 4 - n + 4) % 4]; q.g.position.set(PX + jit, y + (top ? 0.34 + Math.sin(t * 0.7) * 0.05 : 0), PZ - q.k * 0.55 - (M.out && sel ? M.out * 1.2 : 0)); q.g.rotation.set(0, Math.PI + [0.012, -0.02, 0.016, 0, -0.01][i], top ? Math.sin(t * 0.55) * 0.009 : 0); q.fm.emissiveIntensity = 0.03 + q.k * (0.30 + Math.sin(now * 3) * 0.03); if (top) { M.sr.position.copy(q.g.position); M.sr.position.y += CH / 2; M.sr.rotation.copy(q.g.rotation); } });
    // камера: контейнеры справа, море и закат слева; на вертикальном экране всё по центру
    var H = n * CH + 0.4, fov = pr ? 46 : 40, tn = Math.tan(fov * Math.PI / 360), as = innerWidth / innerHeight, d = pr ? Math.max(H * 0.5 / tn / 0.66, CW * 0.5 / (tn * as) / 0.88) : Math.max(H * 0.5 / tn / 0.86, CW * 0.5 / (tn * as) / 0.42), off = pr ? 0 : d * tn * as * 0.46, cy = pr ? H / 2 + d * tn * 0.25 : H / 2, a = Math.sin(t * 0.13) * 0.35, z = PZ - CD / 2 - d + (M.out ? M.out * M.out * 5 : 0); G.SCN.cam = { x: PX + off + a, y: M.y + Math.max(1.5, cy - 1.6) + Math.sin(t * 0.17) * 0.12, z: z, tx: PX + off + a * 0.4, ty: M.y + cy, tz: PZ, fov: fov };
    me.mode = "bus"; me.A.act = null; me.A.gun = null; me.A.spd = 0; me.x = PX + off * 1.35 + (pr ? 2.2 : 0.4); me.z = PZ - (pr ? 4 : 0.6); me.y = G.gY(me.x, me.z, M.y); me.h = -0.5 + Math.sin(t * 0.2) * 0.1; me.A.m = "idle"; me.A.look = Math.sin(t * 0.3) * 0.4; me.c.root.visible = !pr; me.c.head.visible = true;
    G.TRAF.slice().forEach(function (V) { if (Math.abs(V.x - PX - off / 2) < d && V.z > z - 3) G.trafGone(V); });
  }
  function late() { if (!M) return; var c = G.camera; M.C.forEach(function (q) { if (!q.on) return; var x0 = 9, x1 = -9, y0 = 9, y1 = -9; [1, -1].forEach(function (a) { [1, -1].forEach(function (b) { v.set(a * CW / 2, b * CH / 2, CD / 2).applyMatrix4(q.g.matrixWorld).project(c); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }); }); var s = q.b.style; s.left = (x0 * 50 + 50) + "%"; s.width = (x1 - x0) * 50 + "%"; s.top = (50 - y1 * 50) + "%"; s.height = (y1 - y0) * 50 + "%"; }); }
  G.menuOn = function () { return !!M; }; G.menuDbg = { get M() { return M; }, press: press, pick: pick };
  open(); return { step: step, late: late };
});
