  // ================= БОИ: команды 2 на 2 … 7 на 7 и «каждый сам за себя» до 5 игроков =================
  // Каждый считает здоровье себе. Хост (первый из живых игроков) водит ботов и ведёт счёт. Вышел хост — ведёт следующий.
  var BT = { open: false, md: "t2", pub: true, hero: null, sq: [], lead: "", q: 0, of: 0, qt: 0 }, BT_BACK = 5;
  var BT_DMG = { cobalt: 20, storm: 14, shade: 18, graviton: 12, flame: 22, abyss: 26, virus: 26, phantom: 22, titan: 40, chronos: 24, sol: 32, sirius: 30, beta: 32, echo: 20, mine: 20 }, BT_RNG = { storm: 11, flame: 10, abyss: 12, virus: 11, phantom: 6.5, titan: 5.5, chronos: 10, sol: 11, sirius: 11, beta: 9 };
  var BT_BLUE = 0x4aa8ff, BT_RED = 0xff4a5c, BT_FFA = 0xffb02a;
  function btFfa(md) { return md[0] === "f"; }
  function btName(md) { var n = +md[1]; return btFfa(md) ? Array(n).fill("1").join(TR(" на ")) : n + TR(" на ") + n; }
  function duelAct(o) { if (duel.bt) { if (!duel.over) btSend({ k: "a", n: o.k, f: o.f, x: o.x, z: o.z }); } else netSend(o); }
  function btSend(o) { netSend(Object.assign({ t: "bm" }, o)); }
  function btFoe(a, b) { return duel.ffa ? a !== b : a !== b; }
  function btWho(id) { return id === net.you ? duel.self : duel.F[id]; }
  function btNick(q) { return q === duel.self ? TR("Ты") : q.bot ? TR("Бот ") + q.def.name : q.n; }
  function btCol(q) { return q === duel.self || (!duel.ffa && q.tm === duel.self.tm) ? BT_BLUE : duel.ffa ? BT_FFA : BT_RED; }

  // табличка с ником и здоровьем над головой, под ногами круг цвета команды
  function btTag(q) {
    var cv = document.createElement("canvas"); cv.width = 256; cv.height = 72; var tx = new THREE.CanvasTexture(cv), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true, toneMapped: false })); sp.scale.set(3.3, 0.93, 1); sp.position.y = 3.5; sp.renderOrder = 12; q.tag = { cv: cv, tx: tx, sp: sp, hp: -1 };
    var rg = new THREE.Mesh(PLANE1, new THREE.MeshBasicMaterial({ map: T("pad"), color: glowCol(btCol(q), 1.3), transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false })); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.08; rg.scale.setScalar(1.15); q.ring = rg; scene.add(sp); scene.add(rg);
  }
  function btTagDraw(q) {
    var t = q.tag, h = Math.max(0, Math.round(q.hp / q.maxHp * 60)); if (!t || t.hp === h && t.b === q.bot) return; t.hp = h; t.b = q.bot; var g = t.cv.getContext("2d"), c = hex(btCol(q)), n = btNick(q); g.clearRect(0, 0, 256, 72); var f = 27; do { g.font = "700 " + f + "px Rubik, Arial, sans-serif"; f--; } while (f > 14 && g.measureText(n).width > 246); g.textAlign = "center"; g.lineWidth = 6; g.strokeStyle = "rgba(0,0,0,.8)"; g.strokeText(n, 128, 32); g.fillStyle = "#fff"; g.fillText(n, 128, 32); g.fillStyle = "rgba(0,0,0,.7)"; g.fillRect(38, 46, 180, 15); g.fillStyle = c; g.fillRect(41, 49, 174 * h / 60, 9); t.tx.needsUpdate = true;
  }
  function btUntag(q) { if (q.tag) { scene.remove(q.tag.sp); q.tag.tx.dispose(); q.tag.sp.material.dispose(); q.tag = null; } if (q.ring) { scene.remove(q.ring); q.ring.material.dispose(); q.ring = null; } }

  function btSpot(tm, i, n) { var R = duel.R; if (duel.ffa) { var a = tm / duel.N * 6.283; return { x: Math.sin(a) * (R - 3), z: Math.cos(a) * (R - 3), f: a + Math.PI }; } var s = tm ? 1 : -1; return { x: s * (R - 3), z: (i - (n - 1) / 2) * Math.min(3.2, (R * 1.6) / Math.max(1, n)), f: s > 0 ? -Math.PI / 2 : Math.PI / 2 }; }
  function startBattle(m) {
    if (mode !== "lobby" || duel || adv) { netSend({ t: "aend" }); return; } var me = m.L.filter(function (q) { return q.u === net.you; })[0]; if (!me) { netSend({ t: "aend" }); return; }
    setBt(false); frDuelStart(); ["duelOv", "advOv", "tenOv", "frOv", "heroOv"].forEach(function (id) { $(id).hidden = true; }); dq = advQ = false; TEN2 = false; heroOpen = false; BT.q = 0; $("fiPop").hidden = true;
    lobby.group.visible = false; $("slabels").hidden = true; $("lpanel").hidden = true; lobby.near = null; if (player) { disposeChar(player.c); player = null; } setRemotesVisible(false); if (cityG) cityG.visible = true;
    var ffa = btFfa(m.md), n = +m.md[1], def = HERO_BY_ID[me.h] || HERO_BY_ID.cobalt; player = makePlayer(def); var HPK = ffa ? 6 : 3.5; player.hp = player.maxHp = Math.round(def.hp * HPK);
    duel = { bt: true, md: m.md, ffa: ffa, N: n, R: Math.min(26, ffa ? 13 + n : 11.5 + n * 1.7), F: {}, me: player, opp: { def: def }, foe: null, over: false, host: m.host === net.you, wait: 3.2, t: 240, goal: n * 5, sc: [0, 0], kl: {}, dt: {}, sendT: 0, botT: 0, scT: 0, lx: 0, lz: 0, last: null, rt: 0, ccT: 0, hum: 0, zone: 0 };
    duel.self = { id: net.you, n: SESSION ? SESSION.name : "", tm: me.tm, def: def, get pos() { return player.pos; }, get hp() { return player.hp; }, get maxHp() { return player.maxHp; }, get dead() { return player.dead; }, get invis() { return player.invis; } };
    var at = [0, 0], cnt = [0, 0]; m.L.forEach(function (q) { cnt[ffa ? 0 : q.tm]++; });
    m.L.forEach(function (q) {
      var s = btSpot(q.tm, ffa ? 0 : at[q.tm]++, cnt[q.tm] || 1); duel.kl[q.u] = 0; duel.dt[q.u] = 0; if (q === me) { player.pos.set(s.x, 0, s.z); player.face = s.f; return; }
      if (!q.b) duel.hum++; var d = HERO_BY_ID[q.h] || HERO_BY_ID.cobalt, c = heroChar(d, true); scene.add(c.root); c.root.position.set(s.x, 0, s.z);
      var e = duel.F[q.u] = { duel: true, type: "duel", id: q.u, n: q.n, def: d, tm: q.tm, bot: !!q.b, c: c, root: c.root, pos: c.root.position, scale: 1, r: 0.6, hp: Math.round(d.hp * HPK), maxHp: Math.round(d.hp * HPK), kb: 0, face: s.f, kv: { x: 0, z: 0 }, flash: 0, stun: 0, burn: 0, burnDps: 0, liftT: 0, liftDur: 0, dead: false, tx: s.x, tz: s.z, tf: s.f, mv: 0, atk: 0, foe: q.tm !== me.tm };
      btTag(e); if (e.foe) enemies.push(e);
    });
    btTag(duel.self); duel.self.tag.sp.visible = false; if (!PORTRAITS[def.id]) heroPortrait(def.id);
    run = { wave: 0, state: "duel", timer: 0, queue: [], spawnT: 0, earn: 0, kills: 0, cap: 0, committed: true }; mode = "play"; paused = false; document.body.classList.add("bt"); input.jx = input.jy = 0; input.btnAtk = false; input.abil = false; input.keys = {}; heroHud(def); teamHud();
    $("quitBtn").textContent = TR("Выйти из боя"); $("lobby").hidden = true; $("hud").hidden = false; $("hud").classList.remove("lobby"); $("resultOv").hidden = true; $("pauseOv").hidden = true; $("btFeed").innerHTML = ""; resetJoy(); snapCamera();
    banner(btName(m.md), (ffa ? TR("Каждый сам за себя. Побеждает последний") : TR("Кто первым наберёт побед: ") + duel.goal) + (me.h !== BT.hero && BT.hero ? " · " + TR("Твой герой: ") + def.name : "")); updateHud();
  }
  function btClean() { if (!duel || !duel.bt) return; document.body.classList.remove("bt"); Object.keys(duel.F).forEach(function (k) { var e = duel.F[k]; btUntag(e); if (!e.gone) disposeChar(e.c); e.dead = true; }); btUntag(duel.self); enemies.length = 0; if (duel.zm) { scene.remove(duel.zm); duel.zm.material.dispose(); duel.zm = null; } $("btFeed").innerHTML = ""; }

  // ---------- удары ----------
  function btHit(e, d, by) { // мой удар по живому сопернику или боту
    if (!duel || duel.over || duel.wait > 0 || e.dead) return; d = Math.min(110, Math.round(d)); e.hp = Math.max(1, e.hp - d); if (e.bot && duel.host) btHurtBot(e, d, net.you); else btSend({ k: "h", to: e.id, d: d, x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1) });
  }
  function btHurtBot(e, d, by) { if (e.dead || duel.over || e.safe > 0) return; e.real = (e.real == null ? e.maxHp : e.real) - d; e.hp = Math.max(0, e.real); e.flash = 0.12; e.last = by; if (e.real <= 0) { e.hp = 0; btSend({ k: "die", b: e.id, by: by }); btFell(e, by); } }
  function btTake(d, by, x, z) { if (!player || player.dead || duel.over || duel.wait > 0 || player.iframes > 0) return; duel.last = { by: by, t: tAll }; hurtPlayer(Math.max(0, Math.min(110, d)), x, z); }
  function btDown() {
    var p = player, by = duel.last && tAll - duel.last.t < 8 ? duel.last.by : ""; p.hp = 0; p.dead = true; p.dash = null; p.held = 0; p.pos.y = 0; if (p.possess) possessEnd(p); setGhost(false); burst(p.pos.x, 1.5, p.pos.z, p.def.accent, 14, 5, 0.8, 0.25, 1); knockDown(p.c); input.btnAtk = false; duel.last = null;
    btSend({ k: "die", by: by }); duel.rt = BT_BACK; btCount(duel.self, by); var w = btWho(by); duel.spec = w && w !== duel.self ? w : null; banner(TR("Ты пал"), duel.ffa ? TR("Досмотри, кто победит, или выходи") : TR("Вернёшься через 5 секунд"));
  }
  // кто-то упал: соперник или союзник
  function btFell(e, by) { if (e.dead) return; e.dead = true; e.hp = 0; e.back = BT_BACK; burst(e.pos.x, 1.5, e.pos.z, e.def.accent, 14, 5, 0.8, 0.25, 1); knockDown(e.c); if (e.invis > 0) { e.invis = 0; charOpacity(e.c, 1); } if (by === net.you) { run.kills++; buzz("success"); popText(e.pos.x, 3.4, e.pos.z, TR("СБИТ!"), "#ffd666", true); } btCount(e, by); }
  function btCount(q, by) {
    var w = by ? btWho(by) : null; if (w === q) w = null; var row = document.createElement("div"), a = document.createElement("b"), b = document.createElement("b"); if (w) { a.textContent = btNick(w); a.style.color = hex(btCol(w)); row.appendChild(a); row.appendChild(document.createTextNode(" ⚔ ")); } b.textContent = btNick(q); b.style.color = hex(btCol(q)); row.appendChild(b); $("btFeed").appendChild(row); while ($("btFeed").children.length > 4) $("btFeed").firstChild.remove(); setTimeout(function () { row.remove(); }, 4500);
    if (!duel.host || duel.over) return; duel.dt[q.id] = (duel.dt[q.id] || 0) + 1; if (w && (duel.ffa || w.tm !== q.tm)) duel.kl[w.id] = (duel.kl[w.id] || 0) + 1; if (!duel.ffa) duel.sc[1 - q.tm]++; btScore(); btCheck();
  }
  function btUp(e, x, z) { e.dead = false; standUp(e.c); if (x != null) { e.pos.set(x, 0, z); e.tx = x; e.tz = z; } if (e.foe && enemies.indexOf(e) < 0) enemies.push(e); ringFx(e.pos.x, e.pos.z, 3, 0.5, btCol(e), 0.9); }
  function btScore() { duel.scT = 1; btSend({ k: "sc", s: duel.sc, kl: duel.kl, dt: duel.dt, tm: Math.round(duel.t) }); }
  function btAll() { return [duel.self].concat(Object.keys(duel.F).map(function (k) { return duel.F[k]; }).filter(function (e) { return !e.gone; })); }
  function btCheck() {
    if (!duel.host || duel.over) return; var w = null; if (duel.ffa) { var L = btAll().filter(function (q) { return !q.dead; }); if (L.length <= 1) w = L[0] ? L[0].id : "-"; else if (duel.t <= 0) w = L.sort(function (a, b) { return b.hp / b.maxHp - a.hp / a.maxHp; })[0].id; } else if (duel.sc[0] >= duel.goal || duel.sc[1] >= duel.goal || duel.t <= 0) w = duel.sc[0] === duel.sc[1] ? "-" : duel.sc[0] > duel.sc[1] ? "0" : "1";
    if (w != null) { btScore(); btSend({ k: "end", w: w }); btEnd(w); }
  }

  // ---------- боты (считает хост) ----------
  function btBot(e, dt) {
    e.safe = Math.max(0, (e.safe || 0) - dt); if (e.dead) { if (duel.ffa) return; e.back -= dt; if (e.back <= 0) { var s = btSpot(e.tm, Math.random() * duel.N | 0, duel.N); e.real = e.hp = e.maxHp; e.safe = 1.5; btUp(e, s.x, s.z); btSend({ k: "up", b: e.id, x: +s.x.toFixed(1), z: +s.z.toFixed(1) }); } return; }
    if (e.real == null) e.real = e.hp > 0 ? e.hp : e.maxHp; e.cdA = (e.cdA || 0) - dt; e.cdB = (e.cdB == null ? 4 + Math.random() * 6 : e.cdB) - dt; e.think = (e.think || 0) - dt; e.hold = Math.max(0, (e.hold || 0) - dt);
    if (e.think <= 0 || !e.tgt || e.tgt.dead || e.tgt.gone) { e.think = 0.7 + Math.random() * 0.6; e.strafe = Math.random() < 0.5 ? 1 : -1; var best = null, bs = 1e9, all = btAll(); all.forEach(function (q) { if (q === e || q.dead || (!duel.ffa && q.tm === e.tm) || q.invis > 0) return; var on = 0; all.forEach(function (o) { if (o !== e && o.tgt === q) on++; }); var v = Math.hypot(q.pos.x - e.pos.x, q.pos.z - e.pos.z) + on * 3.5; if (v < bs) { bs = v; best = q; } }); e.tgt = best; }
    var id = e.def.id, rng = BT_RNG[id] || 2.3, t = e.tgt, mx = 0, mz = 0, sp = e.def.speed * 0.78; e.mv = 0;
    if (t) {
      var dx = t.pos.x - e.pos.x, dz = t.pos.z - e.pos.z, d = Math.hypot(dx, dz) || 0.01; e.tf = Math.atan2(dx, dz); if (d > rng * 0.85) { mx = dx / d; mz = dz / d; } else { if (BT_RNG[id] && d < rng * 0.45) { mx = -dx / d; mz = -dz / d; } mx += -dz / d * 0.6 * e.strafe; mz += dx / d * 0.6 * e.strafe; if (!BT_RNG[id]) { mx *= 0.5; mz *= 0.5; } }
      if (e.cdA <= 0 && d < rng + 0.4 && !(duel.wait > 0)) { e.cdA = e.def.atkCd * 1.5 + 0.25 + Math.random() * 0.3; btBotAct(e, 0); if (Math.random() < 0.72) btBotHit(e, t, BT_DMG[id] || 18); }
      if (e.cdB <= 0 && d < 6.5 && !(duel.wait > 0)) { e.cdB = e.def.cd * 1.7 + Math.random() * 4; btBotAct(e, 1); btAll().forEach(function (q) { if (q !== e && !q.dead && (duel.ffa || q.tm !== e.tm) && Math.hypot(q.pos.x - e.pos.x, q.pos.z - e.pos.z) < 6.5) btBotHit(e, q, 38); }); }
    }
    if (duel.zone > 0 && Math.hypot(e.pos.x, e.pos.z) > duel.zone - 1.5) { var l = Math.hypot(e.pos.x, e.pos.z) || 1; mx = -e.pos.x / l; mz = -e.pos.z / l; } Object.keys(duel.F).forEach(function (k) { var o = duel.F[k]; if (o === e || o.dead) return; var ax = e.pos.x - o.pos.x, az = e.pos.z - o.pos.z, q = Math.hypot(ax, az); if (q < 1.3 && q > 0.01) { mx += ax / q * 0.8; mz += az / q * 0.8; } });
    var m = Math.hypot(mx, mz); if (m > 0.1) { m = Math.max(1, m); e.tx = e.pos.x + mx / m * sp * dt; e.tz = e.pos.z + mz / m * sp * dt; _btv.x = e.tx; _btv.z = e.tz; clampPos(_btv); e.tx = _btv.x; e.tz = _btv.z; e.pos.x = e.tx; e.pos.z = e.tz; e.mv = 1; } else { e.tx = e.pos.x; e.tz = e.pos.z; }
  }
  var _btv = { x: 0, z: 0 };
  function btBotAct(e, n) { btFx(e, { k: n, f: e.tf, x: e.pos.x, z: e.pos.z }); btSend({ k: "a", b: e.id, n: n, f: +e.tf.toFixed(2), x: +e.pos.x.toFixed(1), z: +e.pos.z.toFixed(1) }); }
  function btBotHit(e, q, d) { d = Math.round(d * (0.8 + Math.random() * 0.4)); if (q === duel.self) btTake(d, e.id, e.pos.x, e.pos.z); else if (q.bot) btHurtBot(q, d, e.id); else btSend({ k: "h", to: q.id, d: d, b: e.id, x: +e.pos.x.toFixed(1), z: +e.pos.z.toFixed(1) }); }
  // картинка чужого удара. Союзник тебе не мешает; после заморозки или захвата 5 секунд защиты от новых
  function btFx(e, m) { if (e.dead || !player) return; duel.foe = e; duel.opp = { def: e.def }; duel.me = e.foe && !player.dead && !(duel.wait > 0) && !(player.held > 0) && tAll > duel.ccT && !(player.iframes > 0.3) ? player : null; var g = player.glitch || 0; duelFoeFx(m); if (duel.me && (player.held > 0 || player.glitch > g)) { if (player.held > 1.8) player.held = 1.8; duel.ccT = tAll + Math.max(player.held || 0, player.glitch || 0) + 5; } }

  // ---------- каждый кадр ----------
  function btTick(dt) {
    var p = player, k = 1 - Math.exp(-dt * 12), W = duel; if (!p) return; if (W.wait > 0) { var w0 = Math.ceil(W.wait); W.wait -= dt; if (W.wait <= 0) banner(TR("БОЙ!"), ""); else if (Math.ceil(W.wait) !== w0) { banner(String(Math.ceil(W.wait)), ""); } }
    Object.keys(W.F).forEach(function (id) {
      var f = W.F[id]; if (f.gone) return; if (f.bot && W.host && !W.over) btBot(f, dt); else { f.pos.x += (f.tx - f.pos.x) * k; f.pos.z += (f.tz - f.pos.z) * k; }
      f.face = turn(f.face, f.tf, dt * 14); var fy = f.ty || 0; f.pos.y += (fy - f.pos.y) * k; f.c.shadow.position.y = -f.pos.y + 0.03; f.flash = Math.max(0, f.flash - dt); f.atk = Math.max(0, f.atk - dt); if (f.invis > 0) { f.invis -= dt; if (f.invis <= 0) { f.invis = 0; charOpacity(f.c, 1); } }
      if (!f.dead) { bhRelax(f, dt); f.c.body.rotation.z = f.pos.y > 0.2 ? Math.sin(tAll * 4) * 0.25 : 0; flashChar(f.c, f.flash > 0 ? 0.9 : 0); f.c.root.rotation.y = 0; f.c.body.rotation.y = f.face; f.c.armBusy = f.atk > 0; animWalk(f.c, dt, (f.bot && W.host ? f.mv : Math.hypot(f.tx - f.pos.x, f.tz - f.pos.z) > 0.08 || f.mv) ? 7 : 0); if (f.atk > 0) { var a = Math.sin((1 - f.atk / 0.25) * Math.PI); f.c.armR.rotation.x = -1.7 * a; f.c.armL.rotation.x = -0.6 * a; } }
      btTagDraw(f); var see = !f.dead && !(f.invis > 0 && f.foe); f.tag.sp.visible = see; f.tag.sp.position.set(f.pos.x, f.pos.y + 3.5, f.pos.z); f.ring.visible = see; f.ring.position.set(f.pos.x, 0.08, f.pos.z);
    });
    W.self.ring.position.set(p.pos.x, 0.08, p.pos.z); W.self.ring.visible = !p.dead; if (W.over) return; W.t = Math.max(0, W.t - (W.wait > 0 ? 0 : dt));
    if (p.dead) { if (!W.ffa) { W.rt -= dt; if (W.rt <= 0) { var s = btSpot(W.self.tm, Math.random() * W.N | 0, W.N); p.dead = false; standUp(p.c); p.hp = p.maxHp; p.iframes = 2; p.pos.set(s.x, 0, s.z); p.face = s.f; W.spec = null; W.ccT = 0; p.glitch = 0; p.infT = 0; btSend({ k: "up", x: +s.x.toFixed(1), z: +s.z.toFixed(1) }); ringFx(s.x, s.z, 3, 0.5, BT_BLUE, 0.9); snapCamera(); } } else if (!W.spec || W.spec.dead || W.spec.gone) W.spec = btAll().filter(function (q) { return q !== W.self && !q.dead; })[0] || null; }
    if (W.ffa) btZone(dt); W.sendT += dt; if (W.sendT >= 0.1) { W.sendT = 0; var mv = Math.hypot(p.pos.x - W.lx, p.pos.z - W.lz) > 0.05 ? 1 : 0; W.lx = p.pos.x; W.lz = p.pos.z; if (W.hum) btSend({ k: "p", x: +p.pos.x.toFixed(2), z: +p.pos.z.toFixed(2), f: +p.face.toFixed(2), y: +p.pos.y.toFixed(1), m: mv, h: Math.max(0, Math.round(p.hp)), i: p.invis > 0 ? 1 : 0 }); }
    if (W.host) { W.botT += dt; if (W.botT >= 0.1 && W.hum) { W.botT = 0; var B = []; Object.keys(W.F).forEach(function (id) { var f = W.F[id]; if (f.bot && !f.gone) B.push([id, Math.round(f.pos.x * 10), Math.round(f.pos.z * 10), Math.round(f.tf * 100), Math.round(f.hp), f.mv]); }); if (B.length) btSend({ k: "bs", l: B }); } W.scT -= dt; if (W.scT <= 0) { btScore(); btCheck(); } }
  }
  // «каждый сам за себя»: через минуту круг начинает сжиматься, снаружи больно
  function btZone(dt) {
    var W = duel, el = 240 - W.t; if (el < 60) { W.zone = 0; return; } W.zone = Math.max(3.5, W.R * 1.3 - (el - 60) / 80 * (W.R * 1.3 - 3.5)); if (!W.zm) { W.zm = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96), new THREE.MeshBasicMaterial({ color: glowCol(0xff3a4a, 2), transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); W.zm.rotation.x = -Math.PI / 2; W.zm.position.y = 0.12; scene.add(W.zm); banner(TR("Круг сжимается!"), TR("Держись внутри")); } W.zm.scale.setScalar(W.zone);
    W.zt = (W.zt || 0) - dt; if (W.zt <= 0) { W.zt = 0.5; if (!player.dead && Math.hypot(player.pos.x, player.pos.z) > W.zone) { player.iframes = 0; hurtPlayer(player.maxHp * 0.04, player.pos.x, player.pos.z); } if (W.host) Object.keys(W.F).forEach(function (id) { var f = W.F[id]; if (f.bot && !f.dead && Math.hypot(f.pos.x, f.pos.z) > W.zone) btHurtBot(f, f.maxHp * 0.04, f.last || ""); }); }
  }
  function btHud() {
    var W = duel, me = W.self.tm, s = Math.ceil(W.t), clock = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); earnEl.textContent = "⚔ " + (W.kl[net.you] || 0); if (W.ffa) { waveEl.textContent = TR("В строю: ") + btAll().filter(function (q) { return !q.dead; }).length + " / " + W.N; foeEl.textContent = clock; } else { waveEl.textContent = TR("Мы ") + W.sc[me] + " : " + W.sc[1 - me] + TR(" Они"); foeEl.textContent = TR("до ") + W.goal + " · " + clock; } if (player.dead) hpTxt.textContent = W.ffa ? TR("выбыл") : TR("вернёшься через ") + Math.max(1, Math.ceil(W.rt));
  }

  // ---------- сеть ----------
  function btNet(m) {
    if (m.t === "bt") { startBattle(m); return; }
    if (m.t === "sq") { BT.sq = Array.isArray(m.m) ? m.m : []; BT.lead = m.l || ""; if (fr.wait && BT.sq.some(function (q) { return q.u === fr.wait; })) frWaitEnd(); if (BT.sq.length && !BT.open && mode === "lobby" && !duel && !adv) { frPopHide(); setBt(true); } if (BT.open) btUi(); return; }
    if (m.t === "bqn") { if (m.n < 0) { BT.q = 0; btUi(TR("В отряде больше людей, чем мест в этом бою")); return; } if (m.n && !BT.q) BT.qt = Date.now(); if (m.md) BT.md = m.md; BT.q = m.n | 0; BT.of = m.of | 0; if (BT.open) btUi(); return; }
    if (!duel || !duel.bt) return; var W = duel, f;
    if (m.t === "bx") { f = W.F[m.u]; if (f && !W.over) { W.hum--; if (W.ffa) { f.dead = true; f.gone = true; btUntag(f); disposeChar(f.c); var ix = enemies.indexOf(f); if (ix >= 0) enemies.splice(ix, 1); } else { f.bot = true; f.real = f.hp; } banner(f.n + TR(" вышел"), W.ffa ? "" : TR("Его место занял бот")); } var was = W.host; W.host = m.host === net.you; if (W.host && !was) Object.keys(W.F).forEach(function (id) { var b = W.F[id]; if (b.bot && !b.gone) { b.real = b.hp; if (b.dead) b.back = 2; } }); if (W.host) btCheck(); return; }
    var k = m.k; if (k === "h") { f = m.to === net.you ? null : W.F[m.to]; var by = m.b || m.u; if (m.to === net.you) btTake(+m.d || 0, by, +m.x || 0, +m.z || 0); else if (f && f.bot && W.host && !(W.wait > 0)) btHurtBot(f, Math.max(0, Math.min(110, +m.d || 0)), m.u); return; }
    if (k === "p") { f = W.F[m.u]; if (!f || f.gone) return; f.tx = lim2(m.x); f.tz = lim2(m.z); f.tf = +m.f || 0; f.ty = Math.max(0, Math.min(6, +m.y || 0)); f.mv = m.m ? 1 : 0; f.hp = Math.max(0, Math.min(f.maxHp, +m.h || 0)); if (f.dead && f.hp > 0) btUp(f, f.tx, f.tz); return; }
    if (k === "bs") { if (W.host || !Array.isArray(m.l)) return; m.l.slice(0, 14).forEach(function (r) { var b = W.F[r[0]]; if (!b || !b.bot || b.gone) return; b.tx = lim2(r[1] / 10); b.tz = lim2(r[2] / 10); b.tf = r[3] / 100 || 0; b.hp = Math.max(0, +r[4] || 0); b.mv = r[5]; if (b.dead && b.hp > 0) btUp(b, b.tx, b.tz); }); return; }
    if (k === "a") { f = W.F[m.b || m.u]; if (f && !f.gone) btFx(f, { k: [1, 2, 3, 4].indexOf(m.n) >= 0 ? m.n : 0, f: +m.f || 0, x: lim2(m.x), z: lim2(m.z) }); return; }
    if (k === "die") { f = W.F[m.b || m.u]; if (f) btFell(f, String(m.by || "")); return; } if (k === "up") { f = W.F[m.b || m.u]; if (f && !f.gone) { f.hp = f.maxHp; btUp(f, lim2(m.x), lim2(m.z)); } return; }
    if (k === "sc" && !W.over) { if (Array.isArray(m.s)) W.sc = [m.s[0] | 0, m.s[1] | 0]; W.kl = m.kl || {}; W.dt = m.dt || {}; if (Math.abs(W.t - m.tm) > 1.5) W.t = Math.max(0, Math.min(240, +m.tm || 0)); return; } if (k === "end") btEnd(String(m.w));
  }
  function lim2(v) { v = +v || 0; return Math.max(-30, Math.min(30, v)); }

  function btEnd(w) {
    var W = duel; if (W.over) return; W.over = true; var draw = w === "-", win = !draw && (W.ffa ? w === net.you : +w === W.self.tm), kills = W.kl[net.you] || 0, real = W.hum > 0, coin = Math.round(((win ? 250 : draw ? 150 : 80) + Math.min(kills, 20) * 15) * (real ? 1 : 0.5)); W.coin = coin; save.money += coin; persist(); renderMoney();
    var best = btAll().slice().sort(function (a, b) { return (W.kl[b.id] || 0) - (W.kl[a.id] || 0); })[0], wn = W.ffa && !draw ? btWho(w) : null; setTimeout(function () {
      if (duel !== W) return; mode = "dead"; deadT = 1e9; input.btnAtk = false; input.keys = {}; joyEnd(); $("pauseOv").hidden = true; $("resTitle").textContent = draw ? TR("Ничья") : win ? TR("Победа!") : W.ffa && wn ? TR("Победил: ") + btNick(wn) : TR("Поражение");
      var rows = [[TR("Бой"), btName(W.md) + (W.ffa ? "" : " · " + W.sc[W.self.tm] + " : " + W.sc[1 - W.self.tm])], [TR("Сбил / упал"), kills + " / " + (W.dt[net.you] || 0)], [TR("Лучший"), btNick(best) + " · " + (W.kl[best.id] || 0)], [TR("Заработано монет"), fmt(coin)]]; $("resultOv").querySelectorAll("li span").forEach(function (s, i) { s.textContent = rows[i][0]; }); RES_IDS.forEach(function (id, i) { $(id).textContent = rows[i][1]; }); $("resultOv").querySelector("ul").style.display = ""; $("resBtn").textContent = TR("Вернуться в комнату"); $("resBtn2").textContent = TR("Ещё бой"); $("resBtn2").hidden = false; $("hud").hidden = true; $("resultOv").hidden = false;
    }, window.__LG_TEST__ ? 0 : 1600); banner(draw ? TR("Ничья") : win ? TR("Победа!") : TR("Бой окончен"), ""); slowT = 0.6;
  }
  // свернул игру: пусть ботов и счёт ведёт другой
  document.addEventListener("visibilitychange", function () { if (document.hidden && duel && duel.bt && duel.host && duel.hum && !duel.over) netSend({ t: "bh" }); });

  // ---------- окно выбора ----------
  function btReset() { BT.sq = []; BT.lead = ""; BT.q = 0; if (BT.open) setBt(false); }
  function setBt(on) { if (on && !(lobby.online && mode === "lobby" && !duel && !adv)) return; if (!on && BT.open && BT.q && !duel) netSend({ t: "bqc" }); BT.open = on; heroOpen = on; $("btOv").hidden = !on; if (on) { input.keys = {}; joyEnd(); allPortraits(); if (!BT.hero) BT.hero = save.sel === "keeper" ? "cobalt" : save.sel; netSend({ t: "bhero", id: BT.hero }); btUi(); frLoad(); } else renderPanel(); }
  function btUi(msg) {
    if (!BT.open) return; var boss = !BT.lead || BT.lead === net.you, wait = BT.q ? Math.floor((Date.now() - BT.qt) / 1000) : 0, L = BT.q || !boss ? " disabled" : "";
    $("btS").textContent = msg || (BT.q ? TR("Ищем игроков: ") + BT.q + " / " + BT.of + TR(". Через ") + Math.max(0, 15 - wait) + TR(" с пустые места займут боты") : !boss ? TR("Бой выбирает командир отряда. Ты выбери героя.") : TR("Все герои открыты, прокачка не считается. В команде герои не повторяются."));
    var btnM = function (md) { return '<button class="act sec' + (BT.md === md ? " on" : "") + '" data-md="' + md + '" type="button"' + L + ">" + (btFfa(md) ? md[1] : md[1] + TR(" на ") + md[1]) + "</button>"; }; $("btM").innerHTML = "<small>" + TR("Команды") + "</small>" + ["t2", "t3", "t4", "t5", "t6", "t7"].map(btnM).join("") + "<small>" + TR("Каждый сам за себя, игроков:") + "</small>" + ["f3", "f4", "f5"].map(btnM).join("");
    $("btH").innerHTML = HEROES.filter(function (d) { return d.id !== "keeper"; }).map(function (d) { return '<button class="act sec' + (BT.hero === d.id ? " on" : "") + '" data-id="' + d.id + '" type="button"' + (BT.q ? " disabled" : "") + ">" + figSvg(d) + "<span>" + d.name + "</span></button>"; }).join("");
    var h = ""; if (BT.sq.length) { h += "<h4>" + TR("Отряд") + " · " + BT.sq.length + "</h4>" + BT.sq.map(function (q) { return frRow({ n: q.n }, q.u === net.you ? '<button class="act x" data-a="out" type="button">' + TR("Выйти") + "</button>" : "", (HERO_BY_ID[q.h] || {}).name + (q.u === BT.lead ? " · " + TR("командир") : "")); }).join(""); }
    var fs = fr.list.filter(function (x) { return x.st === 2 && x.on === 1 && !BT.sq.some(function (q) { return q.u === x.u; }); }); if (fs.length && !BT.q) h += "<h4>" + TR("Друзья в комнате") + "</h4>" + fs.map(function (x) { return frRow(x, '<button class="act' + (fr.wait === x.u ? " sec" : "") + '" data-u="' + frEsc(x.u) + '" type="button"' + (fr.wait && fr.wait !== x.u ? " disabled" : "") + ">" + (fr.wait === x.u ? TR("Отмена") : TR("Позвать")) + "</button>", TR("в онлайне"), " on"); }).join(""); if ($("btL").dataset.h !== h) { $("btL").dataset.h = h; $("btL").innerHTML = h; }
    $("btPub").hidden = !boss || !!BT.q; $("btPub").textContent = BT.pub ? TR("Соперники: все игроки комнаты и боты") : TR("Соперники: только боты и мой отряд"); $("btGo").hidden = !boss; $("btGo").textContent = BT.q ? TR("Начать сейчас с ботами") : BT.pub ? TR("Искать бой") : TR("В бой"); $("btX").textContent = BT.q && boss ? TR("Отменить поиск") : TR("Закрыть");
  }
  $("btM").addEventListener("click", function (e) { var b = e.target.closest("button[data-md]"); if (!b || b.disabled) return; BT.md = b.getAttribute("data-md"); btUi(); });
  $("btH").addEventListener("click", function (e) { var b = e.target.closest("button[data-id]"); if (!b || b.disabled) return; BT.hero = b.getAttribute("data-id"); netSend({ t: "bhero", id: BT.hero }); btUi(); });
  $("btPub").addEventListener("click", function () { BT.pub = !BT.pub; btUi(); });
  $("btGo").addEventListener("click", function () { if (BT.q) netSend({ t: "bgo" }); else netSend({ t: "bq", md: BT.md, id: BT.hero, pub: BT.pub ? 1 : 0 }); });
  $("btX").addEventListener("click", function () { if (BT.q && (!BT.lead || BT.lead === net.you)) { BT.q = 0; netSend({ t: "bqc" }); btUi(); } else setBt(false); });
  $("btL").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; if (b.getAttribute("data-a") === "out") { netSend({ t: "sqx" }); return; } var u = b.getAttribute("data-u"); if (!u) return; if (fr.wait === u) { netSend({ t: "fic", u: u }); frWaitEnd(); return; } if (!frCanInvite() || fr.wait) return;
    fr.wait = u; netSend({ t: "fi", u: u, id: BT.hero, g: "bt", md: BT.md }); clearTimeout(fr.waitT); fr.waitT = setTimeout(function () { if (fr.wait === u) { netSend({ t: "fic", u: u }); frWaitEnd(); btUi(TR("Друг не ответил")); } }, 60000); btUi();
  });
  setInterval(function () { if (!BT.open) return; BT.n = (BT.n || 0) + 1; if (BT.n % 6 === 0) frLoad(); if (BT.q) { btUi(); if (Date.now() - BT.qt > 15000 && (!BT.lead || BT.lead === net.you)) { BT.qt = Date.now(); netSend({ t: "bgo" }); } } }, 1000);
  (function () { var st = lobbyStation({ id: "bt", where: "online", x: -17, z: -8, r: 3.8, solid: 0, color: 0xff5a3a, label: TR("Бои"), labelY: 8 }); archGate(st, 0xff5a3a, 0x4aa8ff, 2.6, 6.2); lobby.stations.forEach(function (q) { if (q.id === "bt") q.active = lobby.online; }); })();
  if (window.__LG_TEST__) window.__btx = { get D() { return duel; }, BT: BT, setBt: setBt, net: net, online: goOnline, leave: leaveDuel, foes: function () { return enemies; } };
