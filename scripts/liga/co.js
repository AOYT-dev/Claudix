  // ================= «ДЕСЯТЫЙ» ВДВОЁМ =================
  // Оба телефона проходят один и тот же сценарий миссии. Врагов и босса считает хост, гость получает снимки и события.
  // Реплики листаются вместе, урон по себе каждый считает сам, поэтому увернуться можно честно.
  var CO = null, TEN2 = false, CO_NEED = 1400;
  var CO_LACK = { vk: "Сначала пройди главу 1 «Код Вируса»", sl: "Сначала пройди все шесть миссий главы 2 «Тайна Солнца»", mi: "Эта миссия у тебя ещё закрыта: пройди предыдущие" };
  function co() { return !!(CO && adv && adv.ten && adv.mate && !adv.mate.bot); }
  function coG() { return co() && !adv.host; }
  function coEv(o) { if (co() && adv.host) netSend(Object.assign({ t: "ar" }, o)); }
  function coSay(o) { if (co()) netSend(Object.assign({ t: "ar" }, o)); }
  // условия глав: «Код Вируса» → «Тайна Солнца» (нужны Сол, Вирус и Бездна) → «Десятый». Кто уже начал, у того остаётся открыто
  function solMiss() {
    if (save.sl > 0 || save.sk) return ""; if (!save.vk) return TR("Глава откроется после главы 1 «Код Вируса».");
    var no = ["sol", "virus", "abyss"].filter(function (id) { return save.owned.indexOf(id) < 0; }).map(function (id) { return HERO_BY_ID[id].name; }); return no.length ? TR("Для этой главы нужны Сол, Вирус и Бездна. Не хватает: ") + no.join(", ") + "." : "";
  }
  function tenOpen() { return save.tk > 0 || save.sl >= 6; }
  function coLack() { return !save.vk ? "vk" : !(save.sl >= 6) ? "sl" : ""; }

  function coStart() { TEAM = null; CO = { duo: 0, mine: 0, mate: 0, casts: 0, ultT: 0, mute: 0, sn: {}, vote: ["", ""], rdy: [false, false], csT: 0, rv: 0, tipT: 0, q: 0 }; coDuo(); coHud(); document.body.classList.remove("team"); [player.def.id, adv.mate.def.id].forEach(function (id) { if (!PORTRAITS[id]) heroPortrait(id); }); }
  function coDuo() { CO.D = duoOf(player.def.id, adv.mate.def.id); }
  function coHud() { $("btnSwap").hidden = true; var on = !!CO && !!adv; $("btnDuo").hidden = !on; if (on && CO.D) { $("duoLbl").textContent = CO.D.n; $("btnDuo").style.setProperty("--hc", hex(CO.D.c)); } }
  function coGain(d) { if (!CO || coG() || CO.duo >= 1) return; CO.duo = Math.min(1, CO.duo + d / CO_NEED); }
  function coTarget() { var L = [player, adv.mate].filter(function (q) { return q && !q.dead; }); return L.length ? L[Math.random() * L.length | 0] : player; }
  function coHeal(v) { if (player.dead) coUp(0.4); else { player.hp = Math.min(player.maxHp, player.hp + player.maxHp * v); popText(player.pos.x, 3.4, player.pos.z, "+", "#7dffb0", true); } }
  function coUp(k) { player.dead = false; standUp(player.c); player.hp = Math.round(player.maxHp * k); player.iframes = 1.5; CO && (CO.rv = 0); ringFx(player.pos.x, player.pos.z, 3.4, 0.5, 0x7dffb0, 0.9); popText(player.pos.x, 3.4, player.pos.z, TR("Снова в бою"), "#7dffb0", true); }
  // вышла новая пара: у каждого свой герой из неё
  function coSwap(pair, k) {
    var me = adv.host ? 0 : 1, p = player, x = p.pos.x, z = p.pos.z, f = p.face, o = adv.mate, ox = o.pos.x, oz = o.pos.z; if (p.ghost) setGhost(false); disposeChar(p.c); player = makePlayer(HERO_BY_ID[pair[me]]); player.pos.set(x, 0, z); player.face = f; player.hp = player.maxHp * (k > 0 ? k : 1);
    disposeMate(); var m = adv.mate = makeMate(o, HERO_BY_ID[pair[1 - me]]); m.pos.set(ox, 0, oz); m.tx = ox; m.tz = oz; m.face = m.tf = o.face; heroHud(player.def); coDuo(); coHud(); [player, m].forEach(function (q) { ringFx(q.pos.x, q.pos.z, 4, 0.4, q.def.accent, 0.9); if (!PORTRAITS[q.def.id]) heroPortrait(q.def.id); });
  }

  // ---------- общая ульта: жмут оба, у каждого свой выход ----------
  function coPress() {
    if (!player || player.dead || mode !== "play" || paused || adv.state !== "fight" || CO.duo < 1 || CO.mine > 0) return; CO.mine = 6; coSay({ k: "du" }); buzz("medium"); if (!adv.mate.dead && !(CO.mate > 0)) popText(player.pos.x, 3.7, player.pos.z, TR("Жду напарника…"), hex(CO.D.c), true); coTry();
  }
  function coTry() { if (!co() || !adv.host || CO.duo < 1 || adv.state !== "fight") return; var a = CO.mine > 0 || player.dead, b = CO.mate > 0 || adv.mate.dead; if (a && b && (CO.mine > 0 || CO.mate > 0)) { coEv({ k: "ult" }); coUlt(); } }
  function coUlt() {
    var D = CO.D, m = adv.mate, L = [player, m].filter(function (q) { return !q.dead; }), X = adv.ten; CO.duo = 0; CO.mine = CO.mate = 0; CO.casts++; CO.ultT = 4.5; slowT = 0.55; shake = Math.max(shake, 0.3);
    var A = adv.host ? player.def : m.def, B = adv.host ? m.def : player.def; $("duoCard").style.setProperty("--hc", hex(D.c)); $("dcA").src = PORTRAITS[A.id] || ""; $("dcB").src = PORTRAITS[B.id] || ""; $("dcN").textContent = D.n; var el = $("duoCard"); el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); buzz("success");
    L.forEach(function (q) { coShow(q); }); player.iframes = Math.max(player.iframes, 1.4);
    addFx(0.42, function () { }, function () { if (!CO || !adv || adv.ten !== X || !player) return; var p = player; if (p.dead) p = { pos: m.pos.clone(), face: m.face, hp: 1, maxHp: 1, iframes: 0, invis: 0, def: m.def }; TEAM = { p: [{ def: A }, { def: B }], fake: true }; try { D.f(p); } finally { TEAM = null; } if (adv.host && X.onDuo) X.onDuo(D); });
  }
  // выход каждого героя: высота прыжка, обороты и свой эффект, пока он в воздухе, и свой удар на приземлении
  var CO_FX = {
    storm: [1.7, 0, function (x, y, z) { if (Math.random() < 0.5) boltFx(new THREE.Vector3(x + rnd(-1, 1), 13, z), new THREE.Vector3(x, y + 1.6, z), 0x9ff3ff, 0.16); }, function (x, z) { for (var i = 0; i < 6; i++) boltFx(new THREE.Vector3(x, 1.4, z), new THREE.Vector3(x + Math.sin(i * 1.05) * 4, 0.2, z + Math.cos(i * 1.05) * 4), 0x35e0ff, 0.3); }],
    cobalt: [0.7, 0, function (x, y, z) { burst(x + rnd(-1, 1), 0.3, z + rnd(-1, 1), 0x5aa0ff, 2, 3, 0.5, 0.2, 1.6); }, function (x, z) { ringFx(x, z, 5, 0.45, 0x5aa0ff, 1); quakeFx(x, z, 4); }],
    virus: [1.1, 0, function (x, y, z, k) { for (var i = 0; i < 3; i++) { var a = i * 2.09 + k * 14; emit(PS_GLOW, x + Math.cos(a) * 1.3, 0.3 + k * 3, z + Math.sin(a) * 1.3, 0x39ff88, 0, 1.5, 0, 0.5, 0.4, { grav: 0, drag: 1 }); } }, function (x, z) { for (var i = 0; i < 8; i++) beamFx(new THREE.Vector3(x, 1.2, z), new THREE.Vector3(x + Math.sin(i * 0.785) * 5, 0.4, z + Math.cos(i * 0.785) * 5), 0x39ff88, 0.18, 0.3); }],
    shade: [0.2, 1, function (x, y, z) { if (Math.random() < 0.6) smokePuff(x + rnd(-0.7, 0.7), rnd(0.3, 2), z + rnd(-0.7, 0.7), 0x1b1530, 1.4, 0.6); }, function (x, z) { for (var i = 0; i < 4; i++) slashFx(x, z, i * 1.57, 3.4, 0xb48cff); }],
    phantom: [0.9, 2, function (x, y, z) { emit(PS_GLOW, x + rnd(-0.8, 0.8), y + rnd(0.2, 2.2), z + rnd(-0.8, 0.8), 0x7fe8ff, 0, 0.6, 0, 0.7, 0.5, { grav: 0, drag: 1 }); }, function (x, z) { ringFx(x, z, 3, 0.3, 0x7fe8ff, 0.9); ringFx(x, z, 5, 0.6, 0x7fe8ff, 0.6); }],
    flame: [2, 1, function (x, y, z, k) { for (var i = 0; i < 4; i++) { var a = k * 16 + i * 1.57; emit(PS_GLOW, x + Math.cos(a) * 0.9, y + 0.4 + i * 0.4, z + Math.sin(a) * 0.9, i % 2 ? 0xff7a1a : 0xffc040, 0, 2, 0, 0.45, 0.6, { grav: 0, drag: 1 }); } }, function (x, z) { fireWaveFx(x, z, 4.5, 0.5); }],
    graviton: [2.3, 0.5, function (x, y, z, k) { if (Math.random() < 0.25) ringFx(x, z, 1 + (1 - k) * 4, 0.3, 0xc79bff, 0.6); }, function (x, z) { quakeFx(x, z, 5); ringFx(x, z, 5, 0.4, 0xc79bff, 1); }],
    abyss: [1.6, -1, function (x, y, z, k) { for (var i = 0; i < 3; i++) { var a = Math.random() * 6.28, r = 2.4 * (1 - k) + 0.5; emit(PS_GLOW, x + Math.cos(a) * r, y + rnd(0.5, 2), z + Math.sin(a) * r, 0xa050ff, -Math.cos(a) * 4, 0, -Math.sin(a) * 4, 0.4, 0.5, { grav: 0, drag: 1 }); } }, function (x, z) { flashFx(x, 1.4, z, 0xa050ff, 5, 0.35); }],
    sol: [2, 0, function (x, y, z) { burst(x, y + 1.4, z, 0xffc23a, 3, 4, 0.5, 0.2, 0.6); }, function (x, z) { solNovaFx(x, z, 4); }],
    chronos: [1.3, -1.5, function (x, y, z, k) { var a = k * 12.56; beamFx(new THREE.Vector3(x, y + 1.4, z), new THREE.Vector3(x + Math.sin(a) * 1.9, y + 1.4 + Math.cos(a) * 1.4, z), 0xffd25a, 0.08, 0.12); }, function (x, z) { ringFx(x, z, 5.5, 0.7, 0xffd25a, 0.9); }],
    titan: [0.5, 0, function (x, y, z) { burst(x + rnd(-1.4, 1.4), 0.2, z + rnd(-1.4, 1.4), 0xb98a55, 2, 4, 0.6, 0.24, 1.6); }, function (x, z) { quakeFx(x, z, 6); }],
    echo: [1, 3, function (x, y, z) { burst(x, y + 1.3, z, 0xe8ecf4, 1, 2, 0.4, 0.16, 0.6); }, function (x, z) { ringFx(x, z, 4, 0.4, 0xe8ecf4, 1); }]
  };
  function coShow(q) {
    var F = CO_FX[q.def.id] || CO_FX.echo, c = q.c, f = q.face, end = false; actStart(c, "abil_" + q.def.id, 0.8); ringFx(q.pos.x, q.pos.z, 2.6, 0.4, q.def.accent, 0.95);
    addFx(0.85, function (k) { if (!c.root.parent) return; var h = Math.sin(Math.min(1, k * 1.05) * Math.PI) * F[0]; c.show = { y: h, r: F[1] * 6.283 * k * k * (3 - 2 * k) }; F[2](q.pos.x, h, q.pos.z, k); }, function () { c.show = null; if (end || !c.root.parent) return; end = true; F[3](q.pos.x, q.pos.z); c.lift.position.y = 0; c.body.rotation.y = f; });
  }
  // после обычной анимации добавляем прыжок и обороты общей ульты
  function coPose() { [player, adv.mate].forEach(function (q) { if (q && q.c.show) { q.c.root.visible = true; q.c.lift.position.y = q.c.show.y; q.c.body.rotation.y = q.face + q.c.show.r; } }); }

  // ---------- каждый кадр ----------
  function coTick(dt) {
    if (!co()) return; var X = adv.ten, m = adv.mate; CO.mine = Math.max(0, CO.mine - dt); CO.mate = Math.max(0, CO.mate - dt); CO.ultT = Math.max(0, CO.ultT - dt); coPose();
    if (adv.host) { CO.csT -= dt; if (CO.csT <= 0) { CO.csT = 0.25; var B = X.boss; coEv({ k: "cs", w: adv.waveI, q: adv.queue.length, du: +CO.duo.toFixed(3), l: X.lock ? (X.open > 0 ? 2 : 1) : 0, bm: B ? Math.round(B.maxHp) : 0, fr: X.free }); } }
    else {
      if (!X.boss) enemies.forEach(function (e) { if (e.T.ten && !e.dead) { X.boss = e; metalize(e.c); e.name10 = X.D.boss.name || "Десятый"; } }); if (X.boss) { if (CO.bm) X.boss.maxHp = CO.bm; X.boss.shield = CO.lk === 1 ? 1 : 0; if (CO.lk === 1 && Math.random() < dt * 8) burst(X.boss.pos.x + rnd(-0.8, 0.8), rnd(0.4, 2.4), X.boss.pos.z + rnd(-0.8, 0.8), X.C.col, 1, 0.6, 0.5, 0.16, 0.6); }
      if (CO.steal > 0) { CO.steal -= dt; if (CO.steal <= 0) banner(TR("Способность вернулась"), ""); else player.abilT = Math.max(player.abilT, 0.6); }
    }
    if (CO.duo >= 1 && !CO.full) { CO.full = true; popText(player.pos.x, 3.9, player.pos.z, TR("ОБЩАЯ УЛЬТА! Жмите вместе"), hex(CO.D.c), true); buzz("heavy"); } if (CO.duo < 1) CO.full = false;
    // подойди к упавшему, и он встанет
    var close = Math.hypot(m.pos.x - player.pos.x, m.pos.z - player.pos.z) < 2.6; CO.tipT -= dt;
    if (adv.state === "fight" && player.dead !== m.dead && close) { CO.rv += dt; if (CO.tipT <= 0) { CO.tipT = 0.7; var d = player.dead ? player : m; ringFx(d.pos.x, d.pos.z, 2.4, 0.7, 0x7dffb0, 0.8); popText(d.pos.x, 2.6, d.pos.z, Math.min(99, Math.round(CO.rv / 2.4 * 100)) + "%", "#7dffb0", false); } if (player.dead && CO.rv > 2.4) coUp(0.4); } else CO.rv = Math.max(0, CO.rv - dt * 2);
    var b = $("btnDuo"); $("duoFill").style.transform = "scaleY(" + (1 - CO.duo).toFixed(3) + ")"; b.classList.toggle("ready", CO.duo >= 1 && !(CO.mine > 0)); b.classList.toggle("call", CO.duo >= 1 && CO.mate > 0 && !(CO.mine > 0));
  }
  // гость листает реплики вслед за хостом
  function coStory() { var k = storyQ.key, n = CO.sn[k]; if (n == null) return; while (storyQ && storyQ.key === k && n > storyQ.i) storyNext(); }

  // ---------- события напарника ----------
  function coOnEvent(m) {
    if (!adv || !adv.ten) return true; var X = adv.ten, e, k = m.k;
    if (k === "rdy") { CO.rdy[1] = true; coReady(); return true; } if (adv.over) return true;
    if (k === "vote") { CO.vote[1] = m.w === "erase" ? "erase" : "name"; coVoteUi(); return true; } if (k === "du") { CO.mate = 6; if (!player.dead && !(CO.mine > 0)) banner(TR("Жми общую ульту!"), adv.mate.n + TR(" уже ждёт")); coTry(); return true; }
    if (adv.host) { if (k === "tap") { if (storyQ && storyQ.key === m.s && storyQ.i === m.i && storyQ.t > 0.25) storyNext(); } else if (k === "ph") { var o = coProp(m.i); if (o) propHurt(o, Math.max(0, Math.min(400, +m.d || 0)), Math.max(-1, Math.min(1, +m.fx || 0)), Math.max(-1, Math.min(1, +m.fz || 0)), !!m.m); } return true; }
    if (k === "sn") { CO.sn[m.s] = Math.max(CO.sn[m.s] == null ? -1 : CO.sn[m.s], m.i | 0); return true; }
    if (k === "cs") { adv.waveI = m.w | 0; CO.q = m.q | 0; CO.duo = Math.max(0, Math.min(1, +m.du || 0)); CO.lk = m.l | 0; X.lock = CO.lk > 0; CO.bm = +m.bm || 0; X.free = m.fr | 0; return true; }
    if (k === "rec") { X.rec = (m.r | 0) + 1; tenScene("rec" + (m.r | 0), null, function () { adv.state = "fight"; }); return true; }
    if (k === "heal") { coHeal(Math.min(1, +m.v || 0)); return true; } if (k === "boss") { if (!X.bossOn) tenBoss(); return true; }
    if (k === "phase") { var F = X.D.boss && X.D.boss.ph && X.D.boss.ph[m.n | 0]; if (F) { X.ph = (m.n | 0) + 1; X.phT = tAll; tenPhase(F.key, F.pair, F.lock); } return true; }
    if (k === "win") { tenWin(); return true; } if (k === "pick") { $("tenCh").hidden = false; tenPick(m.w === "erase" ? "erase" : "name", true); return true; } if (k === "ult") { coUlt(); return true; }
    if (k === "steal") { CO.steal = 7; tenStolen(X.boss || { pos: new THREE.Vector3(0, 0, -5) }); return true; }
    if (k === "pw") { e = advById(m.i); if (!e || !TPOW[m.n] || adv.state !== "fight") return true; e.pos.x = e.tx = +m.x || 0; e.pos.z = e.tz = +m.z || 0; var H = HERO_BY_ID[m.n]; popText(e.pos.x, 3.8, e.pos.z, TR("Копия: ") + H.name, hex(H.accent), true); burst(e.pos.x, 1.5, e.pos.z, H.accent, 18, 5, 0.6, 0.2, 0.9); actStart(e.c, "abil_" + m.n, 0.8); TPOW[m.n](e, m.w ? player : adv.mate, Math.max(0, Math.min(2, +m.p || 1))); return true; }
    if (k === "pb" || k === "pf") { var q = coProp(m.i); if (q) { if (k === "pf") propFly(q, +m.fx || 0, +m.fz || 0); else { q.g.position.x = +m.x || 0; q.g.position.z = +m.z || 0; propBreak(q, +m.fx || 0, +m.fz || 0); } } return true; }
    if (k === "tr") { if (TRAIN) { TRAIN.t = +m.t || 0; } return true; } if (k === "free") { e = advById(m.i); if (e) tenFree(e, m.n | 0, !!m.w); return true; } if (k === "fall") { e = advById(m.i); if (e) { e.kv.x = +m.x || 0; e.kv.z = +m.z || 0; propFall(e, null, null, true); } return true; }
    return false;
  }
  function coProp(id) { for (var i = 0; i < PROPS.length; i++) if (PROPS[i].id === id) return PROPS[i]; return null; }

  // финальный выбор: ответ один на двоих
  function coVote(w) { CO.vote[0] = w; coSay({ k: "vote", w: w }); coVoteUi(); }
  function coVoteUi() {
    if (!co() || $("tenCh").hidden) return; var a = CO.vote[0], b = CO.vote[1]; $("tcA").classList.toggle("on", a === "erase"); $("tcB").classList.toggle("on", a === "name"); var p = $("tenCh").querySelector("p"); p.textContent = a && b && a !== b ? TR("Вы выбрали разное. Договоритесь: ответ один на двоих") : a ? TR("Ждём ответ напарника…") : b ? adv.mate.n + (b === "erase" ? TR(" хочет его стереть. А ты?") : TR(" хочет дать ему имя. А ты?")) : TR("Он стоит перед вами. Что вы сделаете?");
    if (a && a === b && adv.host) { coEv({ k: "pick", w: a }); tenPick(a, true); }
  }

  // ---------- итог и следующая миссия ----------
  function coResult(X, win) {
    var b = $("resBtn2"); b.hidden = true; if (CO) { CO.rdy = [false, false]; CO.next = TEN_NEXT; b.hidden = false; $("resBtn").textContent = TEN_NEXT < 0 ? TR("Вернуться в комнату") : win ? TR("Следующая миссия вдвоём") : TR("Ещё раз вдвоём"); b.hidden = TEN_NEXT < 0; if (win) $("resTitle").textContent += " · " + TR("вдвоём с ") + adv.mate.n; }
    else if (lobby.online) { TEN_NEXT = -1; $("resBtn").textContent = TR("Вернуться в комнату"); }
  }
  function coAgain() { if (!co() || CO.next < 0) { leaveAdv(); return; } if (CO.rdy[0]) return; CO.rdy[0] = true; coSay({ k: "rdy" }); $("resBtn").textContent = TR("Ждём напарника…"); coReady(); }
  function coReady() {
    if (!co() || !adv.over) return; if (!CO.rdy[0]) { if (CO.rdy[1] && CO.next >= 0) $("resBtn").textContent = adv.mate.n + TR(" готов. Поехали?"); return; } if (!CO.rdy[1]) return;
    var m = Object.assign({}, adv.ten.m, { mi: CO.next }); CO = null; $("resBtn2").hidden = true; commitAdv(); cleanupAdv(); showLobby(); startAdv(m);
  }
  // напарник вышел или пропала связь: герой остаётся с тобой, миссию можно допройти одному
  function coMateLeft() {
    if (!adv || !adv.ten) { CO = null; return; } var X = adv.ten, n = adv.mate ? adv.mate.n : "", o = adv.mate ? adv.mate.def : null, was = !adv.host, C = CO;
    if (adv.over) { CO = null; TEN_NEXT = -1; $("resBtn2").hidden = true; $("resBtn").textContent = TR("Вернуться в комнату"); banner(TR("Напарник ушёл"), n); return; }
    CO = null; X.co = false; disposeMate(); adv.solo = true; adv.host = true; adv.party = 1; if (player.dead) coUp(0.4); teamStart(player.def, o); if (TEAM) TEAM.duo = C.duo; $("mateTxt").hidden = true; $("btnDuo").classList.remove("call");
    if (was) { enemies.forEach(function (e) { if (!e.proxy || e.dead) return; e.proxy = false; e.hp = Math.max(1, e.hpF * e.maxHp); if (e.fl & 32) { e.kneel = 8; e.hp = 1; } if (e.T.ten) { e.pw = X.ph && X.D.boss.ph ? X.D.boss.ph[X.ph - 1].pow : X.D.boss.pow; e.pt = 2; e.pi = 0; } }); adv.nextId += 1000; adv.waveI = Math.max(0, adv.waveI); var W = X.D.w[adv.waveI] || []; adv.queue = X.bossOn || X.over1 ? [] : W.slice(W.length - Math.min(W.length, C.q)); if (X.bossOn && !X.over1 && !X.boss) tenBossSpawn(); }
    enemies.forEach(function (e) { if (!e.dead && !(e.kneel > 0)) { e.maxHp /= 1.75; e.hp = Math.max(1, e.hp / 1.75); } }); if (!$("tenCh").hidden) $("tenCh").querySelector("p").textContent = TR("Он стоит перед тобой. Что ты сделаешь?"); banner(TR("Напарник ушёл"), (n ? n + " · " : "") + TR("его герой теперь с тобой"));
  }

  // ---------- выбор миссии и поиск напарника ----------
  var CO_SR = { on: false, t: 0, mi: 0 };
  function coPickMission(i) { CO_SR.mi = i; Array.prototype.forEach.call($("tenL").children, function (b, n) { b.classList.toggle("on", n === i); }); if (CO_SR.on) coSearch(true); if (!CO_SR.asked) { CO_SR.asked = true; frLoad(); setTimeout(function () { CO_SR.asked = false; }, 5000); } coUi(); }
  function coSearch(on) { if (on) { CO_SR.t = Date.now(); netSend({ t: "tq", mi: CO_SR.mi, p: save.pwr }); } else { if (CO_SR.on) netSend({ t: "tqc" }); if (fr.wait) { netSend({ t: "fic", u: fr.wait }); fr.wait = ""; clearTimeout(fr.waitT); } } CO_SR.on = on; }
  function coUi(msg) {
    if (!TEN2) return; $("tfS").textContent = msg || (fr.wait ? TR("Ждём, пока друг согласится…") : CO_SR.on ? TR("Ищем напарника… Можно подождать или позвать друга.") : TR("Миссия ") + (CO_SR.mi + 1) + ": " + TEN[CO_SR.mi].n + ". " + TR("Награды вдвоём в 2 раза меньше.")); $("tfGo").textContent = CO_SR.on ? TR("Отменить поиск") : TR("Искать напарника");
    var L = fr.list.filter(function (x) { return x.st === 2 && x.on === 1; }); $("tfL").innerHTML = L.map(function (x) { return frRow(x, '<button class="act' + (fr.wait === x.u ? " sec" : "") + '" data-u="' + frEsc(x.u) + '" type="button"' + (fr.wait && fr.wait !== x.u ? " disabled" : "") + ">" + (fr.wait === x.u ? TR("Отмена") : TR("Позвать")) + "</button>", TR("в онлайне"), " on"); }).join("");
  }
  $("tfGo").addEventListener("click", function () { coSearch(!CO_SR.on); coUi(); });
  $("tfL").addEventListener("click", function (e) { var b = e.target.closest("button[data-u]"); if (!b) return; var u = b.getAttribute("data-u"); if (fr.wait === u) { netSend({ t: "fic", u: u }); frWaitEnd(); return; } if (!frCanInvite() || fr.wait) return; if (CO_SR.on) coSearch(false); fr.wait = u; netSend({ t: "fi", u: u, id: save.sel, g: "ten", mi: CO_SR.mi, p: save.pwr }); clearTimeout(fr.waitT); fr.waitT = setTimeout(function () { if (fr.wait === u) { netSend({ t: "fic", u: u }); frWaitEnd(); coUi(TR("Друг не ответил")); } }, 60000); coUi(); });
  setInterval(function () { if (TEN2) frLoad(); }, 6000);
  (function () { // портал «Десятый вдвоём» в онлайн-комнате
    var st = lobbyStation({ id: "ten2", where: "online", x: 17, z: -8, r: 3.8, solid: 0, color: C10, label: TR("«Десятый» вдвоём"), labelY: 8 }); archGate(st, C10, 0x5a8aff, 2.6, 6.2); lobby.stations.forEach(function (q) { if (q.id === "ten2") q.active = lobby.online; });
  })();
  if (window.__LG_TEST__) { Object.defineProperty(window.__lgx, "CO", { get: function () { return CO; } }); window.__lgx.net = net; window.__lgx.online = goOnline; window.__lgx.setTen = setTenOpen; window.__lgx.coLack = coLack; window.__lgx.solMiss = solMiss; window.__lgx.tenOpen = tenOpen; window.__lgx.MON_IDS = MON_IDS; }
