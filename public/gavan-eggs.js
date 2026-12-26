// Ржавая Гавань: пасхалки из других игр Claudix. Автоматы с Нитро-Колой и афиши Лиги Улиц.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  var THREE = window.THREE, S = G.scene, col = G.col, TR = G.TR, VM = [], AF = [];
  function tex(w, h, f) { var c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
  function std(c, r, m) { return new THREE.MeshStandardMaterial({ color: col(c), roughness: r, metalness: m || 0 }); }
  function bottle(g, x, y, k, c) { // бутылка колы: крышка, горлышко, этикетка
    g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = c || "#3a0d08"; g.beginPath(); g.moveTo(-9, -70); g.lineTo(9, -70); g.lineTo(11, -44); g.quadraticCurveTo(30, -28, 27, 6); g.lineTo(29, 70); g.lineTo(-29, 70); g.lineTo(-27, 6); g.quadraticCurveTo(-30, -28, -11, -44); g.closePath(); g.fill();
    g.fillStyle = "#e01a30"; g.fillRect(-28, -8, 56, 34); g.fillStyle = "#fff"; g.font = "bold 22px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("NK", 0, 10); g.fillStyle = "#ffd23f"; g.fillRect(-11, -82, 22, 13); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-21, 30, 5, 34); g.restore();
  }
  var FRONT = tex(256, 512, function (g, w, h) {
    g.fillStyle = "#c4142a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff4e6"; g.font = "bold 44px Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(TR("НИТРО-КОЛА"), w / 2, 48, w - 24);
    g.fillStyle = "#1a0d10"; g.fillRect(16, 88, 170, 316); for (var r = 0; r < 3; r++) { g.fillStyle = "#ffe9c4"; g.fillRect(16, 96 + r * 104, 170, 5); for (var i = 0; i < 4; i++) bottle(g, 38 + i * 42, 150 + r * 104, 0.56); g.fillStyle = "#6a6f78"; g.fillRect(16, 190 + r * 104, 170, 7); }
    g.fillStyle = "#23262c"; g.fillRect(196, 120, 44, 170); g.fillStyle = "#5affa0"; g.fillRect(202, 130, 32, 20); for (i = 0; i < 6; i++) { g.fillStyle = "#cfd4dc"; g.fillRect(202 + (i % 2) * 18, 164 + (i >> 1) * 20, 13, 13); }
    g.fillStyle = "#0e0a0c"; g.fillRect(40, 430, 122, 48);
  });
  function vend(q) {
    var n = q.n, g = new THREE.Group(), x = q.fx + n[0] * 0.55, z = q.fz + n[1] * 0.55, y = G.H(x, z) + 0.18, red = std(0xa80d1f, 0.45, 0.3), b = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.8), red), f = new THREE.Mesh(new THREE.PlaneGeometry(0.99, 1.98), new THREE.MeshStandardMaterial({ map: FRONT, emissive: col(0xffffff), emissiveMap: FRONT, emissiveIntensity: 0.55, roughness: 0.35 }));
    b.position.y = 1.03; b.castShadow = G.HI; b.receiveShadow = true; f.position.set(0, 1.03, 0.405); g.add(b); g.add(f); g.position.set(x, y, z); g.rotation.y = Math.atan2(n[0], n[1]); S.add(g); G.XSOLID(x, z, 0.62);
    VM.push({ x: q.fx + n[0] * 1.6, z: q.fz + n[1] * 1.6 });
  }
  var POST = tex(384, 512, function (g, w, h) { // афиша: Кобальт на крыше ночного города
    var s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, "#141d55"); s.addColorStop(0.65, "#5a3aa0"); s.addColorStop(1, "#ff9a5a"); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffe2a8"; g.beginPath(); g.arc(270, 170, 62, 0, 7); g.fill(); g.fillStyle = "#0f1338"; [[0, 300, 70], [66, 340, 60], [120, 280, 54], [250, 320, 60], [306, 260, 78]].forEach(function (b) { g.fillRect(b[0], b[1], b[2], h); g.save(); g.fillStyle = "#ffd06a"; for (var i = 0; i < 12; i++) if ((i * 7 + b[0]) % 3) g.fillRect(b[0] + 9 + (i % 3) * 17, b[1] + 14 + (i >> 1) * 18, 7, 9); g.restore(); });
    g.save(); g.translate(192, 372); g.scale(1.25, 1.25); g.fillStyle = "#ffc933"; g.beginPath(); g.moveTo(-22, -92); g.quadraticCurveTo(-92, -30, -74, 34); g.lineTo(-20, 8); g.closePath(); g.fill();
    g.fillStyle = "#1f5fe0"; g.fillRect(-26, -96, 52, 62); g.fillRect(-46, -94, 18, 56); g.fillRect(28, -138, 18, 60); g.fillStyle = "#16181f"; g.fillRect(-24, -34, 20, 66); g.fillRect(4, -34, 20, 66); g.fillStyle = "#ffc933"; g.fillRect(-26, -40, 52, 8); g.beginPath(); g.moveTo(4, -90); g.lineTo(-12, -64); g.lineTo(0, -64); g.lineTo(-5, -44); g.lineTo(13, -72); g.lineTo(1, -72); g.closePath(); g.fill();
    g.fillStyle = "#1f5fe0"; g.beginPath(); g.arc(0, -118, 23, 0, 7); g.fill(); g.fillStyle = "#f0c49a"; g.fillRect(-14, -112, 28, 14); g.fillStyle = "#fff"; g.fillRect(-14, -124, 11, 7); g.fillRect(3, -124, 11, 7); g.restore();
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 8; g.strokeStyle = "#0c1030"; g.fillStyle = "#ffd23f"; g.font = "bold 58px Arial"; g.strokeText(TR("ЛИГА УЛИЦ"), w / 2, 60, w - 36); g.fillText(TR("ЛИГА УЛИЦ"), w / 2, 60, w - 36); g.fillStyle = "#0c1030"; g.fillRect(0, h - 58, w, 58); g.fillStyle = "#fff"; g.font = "bold 27px Arial"; g.fillText(TR("Город ждёт героя"), w / 2, h - 28, w - 30);
  });
  var PM = new THREE.MeshStandardMaterial({ map: POST, emissive: col(0xffffff), emissiveMap: POST, emissiveIntensity: 0.22, roughness: 0.7 }), FM = std(0x23262c, 0.5, 0.4);
  function poster(q) {
    var n = q.n, g = new THREE.Group(), y = G.H(q.fx + n[0], q.fz + n[1]) + 0.18, b = new THREE.Mesh(new THREE.BoxGeometry(1.92, 2.52, 0.08), FM), p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.4), PM);
    b.position.y = 1.95; p.position.set(0, 1.95, 0.05); g.add(b); g.add(p); g.position.set(q.fx + n[0] * 0.05, y, q.fz + n[1] * 0.05); g.rotation.y = Math.atan2(n[0], n[1]); S.add(g); AF.push({ x: q.fx, z: q.fz, y: y + 1.9 });
  }
  function put(f, dk, ax, az) { var D = G.DISTRICTS[dk], q = D && G.facePlace(dk, D.at[0] + ax, D.at[1] + az, 7); if (q) f(q); }
  put(vend, "center", -25, 35); put(vend, "old", -35, -25); put(vend, "port", 45, 25);
  put(poster, "center", 55, 10); put(poster, "old", 10, 55); put(poster, "ind", 20, -55);
  function egg(id) { if (window.Claudix && Claudix.egg) Claudix.egg(id); }
  function drink() { var me = G.me; me.cola = 10; me.hp = 100; me.hpT = 9; G.toast(TR("Нитро-Кола! 10 секунд бежишь быстрее"), "good"); egg("gavan-cola"); }
  var tick = 0;
  function step(dt) {
    var me = G.me; G.eggUse = null; if (!me) return; if (me.cola > 0) me.cola -= dt;
    if (me.mode !== "foot" || G.menu) return;
    if (!G.STO && !(me.cola > 0)) for (var i = 0; i < VM.length; i++) if (Math.hypot(me.x - VM[i].x, me.z - VM[i].z) < 1.5) { G.eggUse = { l: "Выпить", fn: drink }; break; }
    if ((tick -= dt) > 0) return; tick = 0.4;
    AF.forEach(function (a) { if (Math.hypot(me.x - a.x, me.z - a.z) < 5 && G.inView(a.x, a.z)) egg("gavan-liga"); });
  }
  return { step: step, vm: VM, af: AF };
});
