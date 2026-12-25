// Ржавая Гавань: маршрут №24. Автобусы ходят по кругу через все районы, на остановке можно сесть за $2 и смотреть в окно.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  var THREE = window.THREE, TR = G.TR, clamp = G.clamp, P = G.path, $ = G.$, col = G.col; if (!P || !G.HERO) return null;
  // круг по часовой стрелке: Старый город → Холм → Центр → Промзона → Порт → рынок
  var LOOP = [[-200, 0], [-200, -200], [50, -200], [50, 0], [200, 0], [200, 200], [-50, 200], [-50, 100], [-200, 100], [-200, 0]];
  var S0 = [["Старый город", -200, -28], ["Холм", -70, -200], ["Центр", 50, -72], ["Промзона", 150, 0], ["Порт", 72, 200], ["Рынок", -122, 100]];
  var O = P.lane(LOOP.concat([[-200, -100]]), 2.9, 10), LEN = 0, ST = [];
  (function () { // круг замыкаем: конец там же, где начало
    var a = O[0], b = 1e9, bi = 0; for (var i = Math.floor(O.length * 0.6); i < O.length; i++) { var d = Math.hypot(O[i][0] - a[0], O[i][1] - a[1]); if (d < b) { b = d; bi = i; } } LEN = O[bi][2];
    S0.forEach(function (s) { var bd = 1e9, bs = 0; for (var q = 0; q < LEN; q += 1) { var p = P.on(O, q), d = Math.hypot(p.x - s[1], p.z - s[2]); if (d < bd) { bd = d; bs = q; } } ST.push({ n: s[0], s: bs }); }); ST.sort(function (a, b) { return a.s - b.s; });
  })();
  function at(s) { return P.on(O, ((s % LEN) + LEN) % LEN); }

  // ---------- остановки: столб, табличка, расписание ----------
  (function () {
    var t = G.tex(G.canvas(256, 384, function (g, w, h) { g.fillStyle = "#e9e2cf"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8562a"; g.fillRect(0, 0, w, 190); g.fillStyle = "#fff"; g.font = "900 150px 'Barlow Condensed', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("24", w / 2, 102); g.fillStyle = "#1b1e24"; g.font = "700 40px 'Barlow Condensed', Arial"; g.fillText(TR("АВТОБУС"), w / 2, 228, w - 20); g.font = "500 26px 'Barlow Condensed', Arial"; ["06:10  06:40  07:10", "12:00  12:30  13:00", "18:40  19:10  23:50"].forEach(function (s, i) { g.fillText(s, w / 2, 276 + i * 34, w - 24); }); g.strokeStyle = "#1b1e24"; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6); }), true, false);
    var pm = new THREE.MeshStandardMaterial({ color: col(0x3a3e44), roughness: 0.6, metalness: 0.5 }), tm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: col(0xffffff), emissiveMap: t, emissiveIntensity: 0.12 }), pg = new THREE.CylinderGeometry(0.035, 0.04, 2.9, 8), fg = new THREE.BoxGeometry(0.62, 0.93, 0.04), fm = [pm, pm, pm, pm, tm, tm];
    ST.forEach(function (s) {
      var p = at(s.s + 4.4), r = [-Math.cos(p.h), Math.sin(p.h)], best = null; for (var k = 3.6; k < 8 && !best; k += 0.4) { var x = p.x + r[0] * k, z = p.z + r[1] * k; if (G.cell(x, z) === 1 && !G.meBlocked(x, z)) best = [x, z]; } best = best || [p.x + r[0] * 4, p.z + r[1] * 4];
      var y = G.gY(best[0], best[1], 0), a = new THREE.Mesh(pg, pm), b = new THREE.Mesh(fg, fm); a.position.set(best[0], y + 1.45, best[1]); b.position.set(best[0], y + 2.45, best[1]); b.rotation.y = p.h; a.castShadow = b.castShadow = G.HI; G.scene.add(a); G.scene.add(b); s.x = best[0]; s.z = best[1]; s.y = y; s.pole = [a, b];
      // место, где стоят двери, держим свободным от припаркованных
      var d = at(s.s); G.PK.slice().forEach(function (V) { if (!V.gone && Math.hypot(V.x - d.x, V.z - d.z) < 10.5) G.pkHide(V); });
    });
  })();

  // ---------- автобусы ----------
  var N = G.HI ? 2 : 1, BUS = [], ride = null, look = 0;
  function makeBus(i) {
    var B = G.bus.build({ light: false }); B.s = (i / N) * LEN + 30; B.v = 0; B.next = 0; B.wait = 0; B.st = "go"; B.stuck = 0; B.people = null; B.i = i; // для столкновений и трафика автобус — большая тяжёлая машина
    B.V = { x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, vf: 0, w: 0, len: 10.7, wid: 2.62, mass: 14, story: true, bus: true, hp: 999, car: true, st: "drive", v: 0 }; G.XV.push(B.V); B.h = at(B.s).h; P.rideLoop(B.s, B, 0); return B;
  }
  // rideAt берёт точки на 3 м вперёд и назад: у стыка круга подставляем продолжение
  P.rideLoop = function (s, b, dt) { var f = at(s + 2.6), r = at(s - 2.9), h0 = b.h; b.h = Math.atan2(f.x - r.x, f.z - r.z); b.x = (f.x * 2.9 + r.x * 2.6) / 5.5; b.z = (f.z * 2.9 + r.z * 2.6) / 5.5; b.w = dt ? G.angD(b.h, h0) / dt : 0; b.steer = clamp(G.angD(f.h, b.h) * 1.3, -0.6, 0.6); };
  function people(B, on) {
    if (on && !B.people) {
      B.people = []; var reg = G.LOOKS.filter(function (l) { return l.farOk && l.kind === "reg"; }), n = G.HI ? 5 : 2; if (!reg.length) { B.people = null; return; } var seats = B.seats.slice().sort(function () { return Math.random() - 0.5; }).filter(function (s) { return !(ride && ride.B === B && Math.abs(s[0] - ride.seat[0]) < 0.1 && Math.abs(s[1] - ride.seat[1]) < 0.1); });
      function sit(x, y, z, A, i) { var c = G.mkChar(reg[(i * 7 + B.i * 3) % reg.length].far, false); B.body.add(c.root); c.root.position.set(x, y, z); B.people.push({ c: c, A: Object.assign({ seed: Math.random() * 9, sitK: 1 }, A) }); }
      sit(0.62, G.bus.FLOOR - 0.16, 3.95, { m: "sit" }, 0); for (var i = 1; i < n; i++) { var s = seats[i]; sit(s[0], G.bus.SEATY - 0.8, s[1] + 0.02, { m: "bench", read: Math.random() < 0.3, look: Math.random() - 0.5 }, i); }
    } else if (!on && B.people) { B.people.forEach(function (p) { B.body.remove(p.c.root); try { G.HERO.dispose(p.c); } catch (e) { /* ничего */ } }); B.people = null; }
  }
  // что мешает впереди: машины, люди, светофор
  function clear(B, look) {
    var d = look, half = 5.35, s0 = B.s + half; function chk(x, z, r) { var dx = x - B.x, dz = z - B.z; if (dx * dx + dz * dz > (look + 12) * (look + 12)) return; for (var q = 0.5; q < d; q += 1.5) { var p = at(s0 + q), ex = x - p.x, ez = z - p.z; if (ex * ex + ez * ez < r * r) { d = q; return; } } }
    G.TRAF.forEach(function (V) { if (V.st === "held") return; var fx = Math.sin(V.h), fz = Math.cos(V.h); chk(V.x + fx * V.len * 0.3, V.z + fz * V.len * 0.3, 2.3); chk(V.x - fx * V.len * 0.3, V.z - fz * V.len * 0.3, 2.3); }); if (G.car && !(ride && ride.B === B)) chk(G.car.x, G.car.z, 2.6); G.COPS.forEach(function (C) { chk(C.x, C.z, 2.6); }); BUS.forEach(function (o) { if (o !== B) { chk(o.x, o.z, 4); chk(o.x - Math.sin(o.h) * 4, o.z - Math.cos(o.h) * 4, 3); } });
    if (G.me && G.me.mode === "foot") chk(G.me.x, G.me.z, 1.8); G.PEDS.forEach(function (p) { if (p.st !== "off" && p.cd < 90 && G.cell(p.x, p.z) === 0) chk(p.x, p.z, 1.7); });
    G.SIGNALS.forEach(function (L) { if (Math.abs(L.x - B.x) > 40 || Math.abs(L.z - B.z) > 40) return; var dx = Math.sin(B.h), dz = Math.cos(B.h), a = (L.x - B.x) * dx + (L.z - B.z) * dz, l = Math.abs((L.x - B.x) * dz - (L.z - B.z) * dx); if (l > 5) return; var stop = a - 8.2 - half; if (stop < -1.6 || stop > look) return; var st = G.sigState(L, Math.abs(dx) > 0.7 ? "x" : "z"); if (st === 0 || (st === 1 && stop > 6)) d = Math.min(d, Math.max(0, stop)); }); return d;
  }
  function busStep(B, dt) {
    var S = ST[B.next], me = G.me, left = S.s - (B.s % LEN); if (left < -LEN / 2) left += LEN; if (left < -8) { B.next = (B.next + 1) % ST.length; return; }
    var v = 10.5, c = 0, q; for (q = 0; q < 22; q += 4) { var h1 = at(B.s + q).h, h2 = at(B.s + q + 7).h; c = Math.abs(G.angD(h2, h1)); if (c > 0.16) v = Math.min(v, 5.2 + q * 0.32); } if (G.district(B.x, B.z) === "hill") v = Math.min(v, 8);
    if (B.st === "go") { if (left > -1) v = Math.min(v, Math.sqrt(Math.max(0, 2 * 1.5 * (left - 0.2)))); var free = clear(B, 6 + B.v * B.v / 5); v = Math.min(v, Math.sqrt(Math.max(0, 2 * 2.6 * (free - 2.2)))); if (B.v < 0.3 && v < 0.4 && left > 1) { B.stuck += dt; if (B.stuck > 14) { G.TRAF.slice().forEach(function (V) { if (Math.hypot(V.x - B.x, V.z - B.z) < 13 && !G.inView(V.x, V.z)) G.trafGone(V); }); B.stuck = 8; } } else B.stuck = 0; if (left < 0.6 && left > -2 && B.v < 0.35) { B.st = "stop"; B.wait = 0; G.bus.doors(B, true); } }
    else { v = 0; B.wait += dt; B.kneel = Math.min(1, (B.kneel || 0) + dt); var near = me && me.mode === "foot" && Math.hypot(me.x - S.x, me.z - S.z) < 7, open = (ride && ride.B === B && ride.st) ? 14 : near ? 13 : 7; if (B.wait > open) { if (B.doors[0].to) G.bus.doors(B, false); if (B.wait > open + 1.3) { B.st = "go"; B.next = (B.next + 1) % ST.length; if (ride && ride.B === B) say(TR("Следующая") + ": " + TR(ST[B.next].n)); } } }
    if (B.st === "go") B.kneel = Math.max(0, (B.kneel || 0) - dt); var v0 = B.v; B.v += clamp(v - B.v, -dt * 4.5, dt * 1.5); if (v < 0.05 && B.v < 0.05) B.v = 0; B.a = (B.v - v0) / Math.max(dt, 1e-3); B.s = (B.s + B.v * dt) % LEN; P.rideLoop(B.s, B, dt);
    var U = B.V; U.x = B.x; U.z = B.z; U.y = B.y; U.h = B.h; U.vf = U.v = B.v; U.vx = Math.sin(B.h) * B.v; U.vz = Math.cos(B.h) * B.v; var cd = Math.hypot(B.x - G.camera.position.x, B.z - G.camera.position.z), vis = cd < 230; B.root.visible = vis;
    if (G.car && !G.car.boom && Math.abs(G.car.x - B.x) < 9 && Math.abs(G.car.z - B.z) < 9) { var hx = U.x, hz = U.z, k = G.bump(G.car, U); U.x = hx; U.z = hz; if (k > 2) { B.v *= 0.6; if (G.AU) G.AU.hit(Math.min(0.5, k * 0.05)); } }
    if (vis || (ride && ride.B === B)) { G.bus.pose(B, dt, G.night > 0.3 || G.state.rain > 0.5); people(B, cd < 42 && (!ride || ride.B === B)); if (B.people) B.people.forEach(function (p) { G.animMan(p.c, p.A, dt); }); } else people(B, false);
    snd(B, cd);
  }
  // мотор слышно рядом и внутри
  var SN = null; function snd(B, d) {
    if (!G.AU || !G.AU.ac) return; if (!SN || SN.ac !== G.AU.ac) { var ac = G.AU.ac, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = "sawtooth"; f.type = "lowpass"; f.frequency.value = 190; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(ac.destination); o.start(); SN = { ac: ac, o: o, f: f, g: g, d: 1e9, t: 0 }; }
    var now = performance.now(); if (now - SN.t > 300 || d <= SN.d + 0.5 || SN.b === B) { SN.d = d; SN.b = B; SN.t = now; var fr = 33 + (B.v % 4.5) * 5.5 + B.v * 0.7; SN.o.frequency.setTargetAtTime(fr, SN.ac.currentTime, 0.1); SN.g.gain.setTargetAtTime(ride && ride.B === B ? 0.055 : clamp(0.05 * (1 - d / 45), 0, 0.05), SN.ac.currentTime, 0.15); }
  }
  function say(t) { var e = $("jobSay"); e.textContent = "🚌 " + t; e.className = "show"; clearTimeout(say.t); say.t = setTimeout(function () { e.className = ""; }, 4600); if (G.AU) { G.AU.beep(); G.AU.babble(0, 0.25, true); } }

  // ---------- посадка и поездка ----------
  var a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), headL = new THREE.Vector3();
  function board(B) {
    if (G.WAL.m >= 2 ? !G.pay(2) : false) return; if (G.WAL.m < 2) G.toast(TR("Водитель махнул рукой: «Садись, бесплатно»")); else G.toast(TR("Билет") + " −$2"); var me = G.me, free = B.seats.filter(function (s) { return Math.abs(s[0]) > 0.9 && s[1] > -4 && s[1] < 2; }), seat = free.filter(function (s) { return s[0] < 0 && s[1] < -1.5; })[0] || free[0]; people(B, false); G.menu = true;
    G.fade(function () { G.menu = false; ride = { B: B, seat: seat, st: B.st === "stop", yaw: Math.PI * 0.42, pitch: 0.02 }; me.mode = "bus"; me.A.m = "bench"; me.A.sitK = 1; me.A.act = null; me.A.gun = null; me.vx = me.vz = 0; me.A.spd = 0; G.CF.yaw = B.h - 1.1; G.CF.pitch = 0.04; ride.h = B.h; say(TR("Следующая") + ": " + TR(ST[B.st === "stop" ? (B.next + 1) % ST.length : B.next].n)); });
  }
  function leave() { var me = G.me, B = ride.B; G.menu = true; G.fade(function () { G.menu = false; var x, z, ok = false; for (var k = 2.6; k < 6 && !ok; k += 0.4) for (var f = 3.9; f > -3 && !ok; f -= 4.0) { a1.set(-k, 0, f); B.body.localToWorld(a1); x = a1.x; z = a1.z; ok = G.cell(x, z) === 1 && !G.meBlocked(x, z); } ride = null; document.body.classList.remove("onbus"); G.SCN.cam = null; me.c.head.visible = true; G.camera.near = 0.3; G.camera.updateProjectionMatrix(); if (!ok) { x = ST[B.next].x; z = ST[B.next].z; } G.putMe(x, z, B.h - Math.PI / 2); G.ride = null; $("fUse").hidden = true; if (G.AU) G.AU.door(); }); }
  function useBtn(t) { var b = $("fUse"); b.hidden = !t; if (t && b.dataset.l !== t) { b.dataset.l = t; b.textContent = TR(t); } }
  function riding(dt) {
    var me = G.me, B = ride.B, st = ride.seat; if (me.mode !== "bus") { ride = null; G.ride = null; G.SCN.cam = null; return; } B.root.updateMatrixWorld(true); a1.set(st[0], G.bus.SEATY - 0.80, st[1] + 0.02); B.body.localToWorld(a1); me.x = a1.x; me.y = a1.y; me.z = a1.z; me.h = B.h; me.A.m = "bench"; me.A.spd = 0; ride.st = B.st === "stop"; document.body.classList.add("onbus"); me.hp = Math.min(100, me.hp + dt * 4);
    G.CF.yaw += G.angD(B.h, ride.h); ride.h = B.h; headL.set(st[0], G.bus.SEATY + 0.80, st[1] + 0.12); G.ride = { body: B.body, eye: headL, h: B.h }; me.c.head.visible = false; var y = G.CF.yaw, p = clamp(G.CF.pitch, -0.9, 0.9); a2.copy(headL); B.body.localToWorld(a2); G.camera.near = 0.05; G.SCN.cam = { x: a2.x, y: a2.y, z: a2.z, tx: a2.x + Math.sin(y) * Math.cos(p), ty: a2.y - Math.sin(p), tz: a2.z + Math.cos(y) * Math.cos(p), fov: 62 };
    var can = ride.st && B.doors[0].to; useBtn(can ? "Выйти" : null); if (G.taps.use) { G.taps.use = 0; if (can) leave(); else G.toast(TR("Выйти можно на остановке") + ": " + TR(ST[B.next].n)); }
  }
  G.line = { BUS: BUS, ST: ST, get ride() { return ride; }, board: board, leave: leave, LEN: LEN, at: at };
  var tipT = 0;
  return {
    step: function (dt) {
      var i, k;
      if (G.intro && G.intro.on && G.intro.on()) { BUS.forEach(function (B) { B.root.visible = false; }); return; } if (!BUS.length) { if (performance.now() < 4000 && !G.TEST) return; for (i = 0; i < N; i++) BUS.push(makeBus(i)); BUS.forEach(function (B) { var s = B.s; for (var q = 0; q < ST.length; q++) if (ST[q].s > s) { B.next = q; break; } }); }
      var me = G.me; BUS.forEach(function (B) { busStep(B, dt); }); if (ride) { riding(dt); return; } G.busUse = null; if (!me || me.mode !== "foot" || G.STO || G.JOB && G.JOB.boxes || G.menu) return;
      for (i = 0; i < BUS.length; i++) { var B = BUS[i]; if (B.st !== "stop" || !B.doors[0].to || Math.hypot(me.x - B.x, me.z - B.z) > 7) continue; B.root.updateMatrixWorld(true); for (k = 0; k < 2; k++) { a1.set(-1.7, 0, k ? -0.05 : 3.88); B.body.localToWorld(a1); if (Math.hypot(me.x - a1.x, me.z - a1.z) < 1.9) { G.busUse = { l: "В автобус · $2", fn: (function (Q) { return function () { board(Q); }; })(B) }; return; } } }
      tipT -= dt; if (tipT < 0) { tipT = 1; for (k = 0; k < ST.length; k++) if (Math.hypot(me.x - ST[k].x, me.z - ST[k].z) < 2.4) { var bt = 1e9; BUS.forEach(function (b) { var d = ST[k].s - b.s; if (d < -6) d += LEN; bt = Math.min(bt, d / 6.2); }); if (ST[k].tip !== Math.floor(bt / 15)) { ST[k].tip = Math.floor(bt / 15); if (bt > 3) G.toast(TR("Остановка") + " «" + TR(ST[k].n) + "»: " + TR("автобус примерно через") + " " + Math.max(5, Math.round(bt / 5) * 5) + " " + TR("с")); } } else ST[k].tip = null; }
    },
    dots: function (g, mx, mz) { ST.forEach(function (s) { g.fillStyle = "#c8562a"; g.fillRect(mx(s.x) - 5, mz(s.z) - 4, 10, 8); g.fillStyle = "#fff"; g.font = "bold 7px Arial"; g.textAlign = "center"; g.fillText("24", mx(s.x), mz(s.z) + 2.6); }); BUS.forEach(function (B) { g.fillStyle = "#ffb35c"; g.strokeStyle = "#3a1a0a"; g.lineWidth = 1.5; g.beginPath(); g.arc(mx(B.x), mz(B.z), 4.6, 0, 7); g.fill(); g.stroke(); }); }
  };
});
