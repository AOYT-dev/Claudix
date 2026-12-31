// Ржавая Гавань: музыка. Радио в машине и мелодии для заставок. Всё играется генераторами Web Audio, чужих треков нет.
(window.GVX = window.GVX || []).unshift(function (G) {
  "use strict";
  var AC = null, NB = null, OUT = null, RB = {}, IR = null, TR = G.TR;
  function mf(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  var SONGS = [
    [
      { name: "MC Дрифт — Ночной занос", bpm: 140, kind: "ph", BL: 32, arr: "IMMXBMXXIMMXBMXX",
        cow: [[0, 78], [3, 81], [6, 78], [8, 85], [10, 83], [11, 81], [13, 80], [14, 78], [16, 78], [19, 81], [22, 78], [24, 88], [26, 86], [27, 85], [29, 83], [30, 81]],
        bass: [[0, 30, 5], [6, 30, 3], [10, 33, 2], [12, 28, 4], [16, 30, 5], [22, 30, 3], [25, 35, 3, 33], [28, 26, 4]], clap: [8, 24],
        pad: [[0, [54, 57, 61], 16], [16, [50, 54, 57], 16]] },
      { name: "Ржавый Тахометр — Колокол на отсечке", bpm: 150, kind: "ph", BL: 32, arr: "IMXMBXMXIMXMBXMX",
        cow: [[0, 85], [2, 85], [4, 88], [6, 85], [7, 83], [8, 80], [10, 83], [12, 85], [14, 88], [16, 85], [18, 85], [20, 88], [22, 90], [23, 88], [24, 87], [26, 85], [28, 83], [30, 80]],
        bass: [[0, 25, 4], [4, 25, 2], [7, 28, 3], [10, 25, 2], [12, 32, 4, 30], [16, 25, 4], [20, 25, 2], [23, 23, 3], [26, 21, 2], [28, 28, 4]], clap: [8, 24],
        pad: [[0, [61, 64, 68], 16], [16, [57, 61, 64], 16]] },
      { name: "Северный Фонк — Ледяной дрифт", bpm: 128, kind: "ph", BL: 32, arr: "IIMMXBMXIMMXBMXX",
        cow: [[0, 76], [4, 81], [6, 79], [8, 76], [11, 74], [12, 72], [14, 74], [16, 76], [20, 81], [22, 83], [24, 84], [27, 83], [28, 79], [30, 76]],
        bass: [[0, 33, 6], [8, 33, 2], [11, 31, 3], [14, 29, 2], [16, 33, 6], [24, 36, 2], [26, 35, 2], [28, 31, 4]], clap: [8, 24],
        pad: [[0, [57, 60, 64], 16], [16, [53, 57, 60], 16]] },
      // песня из трейлера: k4 — бочка на каждую долю, hi — верхний голос в припеве
      { name: "АО Студия — Найдите его", bpm: 141.5, kind: "ph", BL: 32, k4: true, hi: true, arr: "IMXXBXXXIMXXBXXX",
        cow: [[0, 81], [2, 81], [3, 84], [6, 81], [8, 79], [10, 77], [11, 79], [14, 76], [16, 81], [18, 81], [19, 84], [22, 86], [24, 88], [26, 86], [27, 84], [30, 79]],
        bass: [[0, 26, 3], [3, 26, 3], [6, 29, 2], [8, 26, 5], [13, 33, 3], [16, 34, 3], [19, 34, 3], [22, 29, 2], [24, 24, 5, 26], [29, 24, 3]], clap: [4, 12, 20, 28],
        pad: [[0, [62, 65, 69], 16], [16, [58, 62, 65], 16]] },
      { name: "Чугунный Кран — Красная зона", bpm: 156, kind: "ph", BL: 32, k4: true, arr: "IMXXBMXXIMXXBMXX",
        cow: [[0, 76], [1, 76], [3, 79], [4, 76], [6, 83], [8, 82], [10, 79], [12, 76], [14, 74], [16, 76], [17, 76], [19, 79], [20, 76], [22, 86], [24, 83], [26, 82], [28, 79], [30, 74]],
        bass: [[0, 28, 4], [4, 28, 2], [6, 31, 2], [8, 28, 4], [12, 26, 4], [16, 28, 4], [20, 28, 2], [22, 34, 2], [24, 33, 4, 31], [28, 26, 4]], clap: [4, 12, 20, 28],
        pad: [[0, [52, 55, 59], 16], [16, [48, 52, 55], 16]] },
      { name: "Ночной Тариф — Ручник", bpm: 134, kind: "ph", BL: 32, hi: true, arr: "IMMXBXMXIMMXBXXX",
        cow: [[0, 79], [3, 79], [4, 82], [7, 79], [8, 86], [11, 84], [12, 82], [14, 81], [16, 79], [19, 79], [20, 82], [23, 84], [24, 87], [26, 86], [28, 82], [30, 78]],
        bass: [[0, 31, 6], [6, 31, 2], [8, 34, 3], [11, 31, 3], [14, 29, 2], [16, 27, 6], [22, 27, 2], [24, 26, 4, 38], [28, 26, 4]], clap: [8, 24, 30],
        pad: [[0, [55, 58, 62], 16], [16, [51, 55, 58], 16]] },
      { name: "DJ Мазут — Полный бак", bpm: 146, kind: "ph", BL: 32, k4: true, hi: true, arr: "IXMXBXXMIXMXBXXX",
        cow: [[0, 84], [2, 87], [4, 84], [5, 82], [7, 79], [8, 84], [10, 87], [12, 89], [14, 87], [16, 84], [18, 87], [20, 91], [21, 89], [23, 87], [24, 86], [26, 84], [28, 82], [30, 83]],
        bass: [[0, 24, 3], [3, 24, 3], [6, 27, 2], [8, 32, 5], [13, 31, 3], [16, 24, 3], [19, 24, 3], [22, 34, 2], [24, 31, 5, 23], [29, 23, 3]], clap: [4, 12, 20, 28],
        pad: [[0, [60, 63, 67], 16], [16, [56, 60, 63], 16]] }
    ],
    [
      { name: "Неоновый Мотель — Полночь 1986", bpm: 100, kind: "sw", BL: 64, arr: "IABABCAB",
        ch: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], bs: [33, 29, 36, 31],
        lead: [[0, 76, 4], [4, 79, 2], [6, 81, 6], [12, 79, 2], [14, 76, 2], [16, 77, 4], [20, 76, 2], [22, 74, 6], [28, 72, 4], [32, 72, 4], [36, 76, 2], [38, 79, 6], [44, 84, 4], [48, 83, 6], [54, 81, 2], [56, 79, 8]] },
      { name: "Кассета 88 — Хромовый закат", bpm: 108, kind: "sw", BL: 64, arr: "IAABCABB",
        ch: [[62, 65, 69], [58, 62, 65], [57, 60, 65], [55, 60, 64]], bs: [38, 34, 29, 36],
        lead: [[0, 74, 6], [6, 77, 2], [8, 76, 4], [12, 74, 4], [16, 74, 4], [20, 72, 4], [24, 70, 8], [32, 69, 4], [36, 72, 4], [40, 77, 4], [44, 76, 4], [48, 76, 6], [54, 74, 2], [56, 72, 8]] },
      { name: "Лазерный Пёс — Пальмы и провода", bpm: 96, kind: "sw", BL: 64, arr: "IABACABB",
        ch: [[64, 67, 71], [60, 64, 67], [59, 62, 67], [62, 66, 69]], bs: [40, 36, 31, 38],
        lead: [[0, 79, 4], [4, 78, 4], [8, 76, 8], [16, 76, 4], [20, 79, 4], [24, 83, 8], [32, 81, 4], [36, 79, 4], [40, 78, 4], [44, 74, 4], [48, 78, 8], [56, 76, 8]] }
    ]
  ];
  // ---------- «Вайб FM»: злая электрогитара. rf — рифф по шестнадцатым: 0 глушёная струна, остальное открытые аккорды выше на столько полутонов
  // ch — корни припева по полтакта, ld — мелодия, so — соло шестнадцатыми, dk — двойная бочка
  var VIBE = [
    { name: "Стальной Трос — Сорвало крышу", bpm: 168, kind: "rk", BL: 32, rt: 40, arr: "IAAXXASSXXHAXXSX", rf: "0.000.3.0.006.5.0.000.3.0.008.7.", ch: [40, 48, 43, 50], dk: true,
      ld: [[0, 76, 6], [6, 79, 2], [8, 79, 4], [12, 76, 4], [16, 74, 6], [22, 79, 2], [24, 81, 5], [29, 78, 3]], so: [76, 79, 83, 79, 76, 79, 83, 88, 84, 79, 76, 79, 84, 88, 91, 88, 83, 79, 74, 79, 83, 86, 91, 86, 90, 86, 81, 78, 81, 86, 90, 93] },
    { name: "Чайка Зеро — Прыгай", bpm: 156, kind: "vb", BL: 64, arr: "XXBCXXAX", ch: [[62, 66, 69], [57, 61, 64], [59, 62, 66], [55, 59, 62]], bs: [38, 33, 35, 31], st: [0, 2, 4, 7, 10, 12, 14], bp: [[0, 0], [2, 12], [4, 0], [6, 12], [8, 0], [10, 12], [12, 0], [14, 12]],
      lead: [[0, 81, 2], [2, 86, 2], [4, 85, 2], [6, 81, 4], [10, 78, 2], [12, 81, 4], [16, 76, 2], [18, 81, 2], [20, 79, 2], [22, 76, 6], [32, 78, 2], [34, 83, 2], [36, 81, 2], [38, 78, 4], [42, 74, 2], [44, 78, 4], [48, 79, 4], [52, 78, 4], [56, 76, 4], [60, 73, 4]] },
    { name: "Перегруз — Кран падает", bpm: 150, kind: "rk", BL: 32, rt: 38, arr: "IAAXXHAXXSSXHHXX", rf: "0.00.00.0.00.1.30.00.00.6.5.3.1.", ch: [38, 46, 41, 48], dk: false,
      ld: [[0, 74, 4], [4, 77, 4], [8, 77, 3], [11, 76, 3], [14, 74, 2], [16, 72, 6], [22, 77, 2], [24, 79, 4], [28, 76, 4]], so: [74, 77, 81, 86, 81, 77, 74, 77, 82, 86, 89, 86, 82, 77, 74, 70, 72, 77, 81, 84, 89, 84, 81, 77, 79, 84, 88, 91, 88, 84, 79, 76] },
    { name: "Кувалда — Без тормозов", bpm: 184, kind: "rk", BL: 32, rt: 40, arr: "IAXAXSXHAXSSXXAX", rf: "000.000.3.5.000.000.000.7.6.5.3.", ch: [45, 41, 48, 43], dk: true,
      ld: [[0, 81, 4], [4, 76, 2], [6, 81, 2], [8, 84, 4], [12, 81, 4], [16, 79, 4], [20, 76, 2], [22, 79, 2], [24, 83, 4], [28, 79, 4]], so: [81, 84, 88, 84, 81, 84, 88, 93, 89, 84, 81, 84, 89, 93, 96, 93, 91, 88, 84, 79, 84, 88, 91, 96, 95, 91, 86, 83, 86, 91, 95, 98] },
    { name: "Лимонад 2000 — Летим", bpm: 146, kind: "vb", BL: 64, arr: "XBXCXXBX", ch: [[64, 67, 71], [60, 64, 67], [55, 59, 62], [62, 66, 69]], bs: [28, 36, 31, 38], st: [2, 6, 10, 14], bp: [[0, 0], [2, 0], [3, 12], [6, 0], [8, 0], [10, 0], [11, 12], [14, 0]],
      lead: [[0, 83, 4], [4, 79, 2], [6, 76, 4], [10, 78, 2], [12, 79, 4], [16, 79, 4], [20, 76, 2], [22, 72, 4], [26, 74, 2], [28, 76, 4], [32, 74, 4], [36, 79, 2], [38, 83, 4], [42, 81, 2], [44, 79, 4], [48, 78, 6], [54, 81, 6], [60, 78, 4]] },
    { name: "Ржавые Струны — Гроза над портом", bpm: 140, kind: "rk", BL: 32, rt: 36, arr: "IHAAXXASXXHHSXXX", rf: "0..0..0.3.0..0.0..0..0.06.5.3.1.", ch: [36, 44, 39, 46], dk: false,
      ld: [[0, 72, 6], [6, 75, 2], [8, 80, 5], [13, 79, 3], [16, 75, 6], [22, 79, 2], [24, 77, 4], [28, 74, 4]], so: [72, 75, 79, 84, 79, 75, 72, 75, 80, 84, 87, 84, 80, 75, 72, 68, 75, 79, 82, 87, 82, 79, 75, 79, 82, 86, 89, 94, 89, 86, 82, 77] }
  ];
  // ---------- «Гавань FM»: своя музыка города. gt — перебор гитары, ac — гармонь, bs — бас ----------
  var HARBOR = [
    { name: "Ржавый Якорь — Последний автобус", bpm: 76, kind: "hb", BL: 64, arr: "IABABCAB", ch: [[57, 60, 64], [53, 57, 60], [48, 55, 64], [52, 56, 59]], bs: [33, 29, 36, 28],
      lead: [[0, 69, 6], [6, 72, 2], [8, 71, 4], [12, 69, 4], [16, 72, 6], [22, 74, 2], [24, 72, 8], [32, 76, 6], [38, 74, 2], [40, 72, 4], [44, 67, 4], [48, 71, 6], [54, 68, 2], [56, 71, 8]] },
    { name: "Дядя Кнехт — Чайка над доком", bpm: 92, kind: "hb", BL: 64, arr: "IAABCABB", ch: [[62, 65, 69], [55, 58, 62], [57, 61, 64], [62, 65, 69]], bs: [38, 31, 33, 38],
      lead: [[0, 74, 3], [3, 76, 1], [4, 77, 4], [8, 76, 2], [10, 74, 2], [12, 69, 4], [16, 70, 4], [20, 74, 4], [24, 72, 2], [26, 70, 2], [28, 67, 4], [32, 69, 4], [36, 73, 4], [40, 76, 6], [46, 73, 2], [48, 74, 12]] },
    { name: "Третий Кран — Огни рейда", bpm: 70, kind: "hb", BL: 64, arr: "IABCABAB", ch: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], bs: [36, 33, 29, 31],
      lead: [[0, 76, 8], [8, 74, 4], [12, 72, 4], [16, 72, 6], [22, 69, 2], [24, 69, 8], [32, 69, 4], [36, 72, 4], [40, 77, 6], [46, 76, 2], [48, 74, 10]] }
  ];
  // заставка: тихое начало, потом всё шире, на логотипе удар
  var THEME = { name: "", bpm: 80, kind: "hb", BL: 64, arr: "IBXB", ch: [[62, 65, 69], [58, 62, 65], [53, 57, 60], [57, 61, 64]], bs: [38, 34, 29, 33],
    lead: [[0, 69, 6], [6, 74, 2], [8, 77, 6], [14, 76, 2], [16, 74, 6], [22, 72, 2], [24, 70, 8], [32, 69, 4], [36, 72, 4], [40, 77, 6], [46, 79, 2], [48, 76, 12]] };
  var STAT = [{ name: "Гавань FM", fq: "92.4", L: HARBOR }, { name: "Фонк FM", fq: "99.9", L: SONGS[0] }, { name: "Неон Драйв", fq: "104.2", L: SONGS[1] }, { name: "Вайб FM", fq: "107.7", L: VIBE }];
  // шины одной песни: сухая, с перегрузом (808 и колокол), ревербератор и эхо. При смене станции старые глушатся
  function radioBus() {
    var c = AC, old = RB, t = c.currentTime;
    if (old.mix) { old.mix.gain.setTargetAtTime(0, t, 0.03); setTimeout(function () { old.nodes.forEach(function (n) { try { n.disconnect(); } catch (e) { /* уже */ } }); }, 900); }
    var nodes = [], G = function (v, to) { var g = c.createGain(); g.gain.value = v; if (to) g.connect(to); nodes.push(g); return g; };
    var B = { nodes: nodes };
    B.mix = G(0.8);
    var cp = c.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 3; cp.attack.value = 0.005; cp.release.value = 0.2; B.mix.connect(cp); cp.connect(OUT); nodes.push(cp);
    B.dry = G(1, B.mix);
    B.dist = c.createWaveShaper(); var cur = new Float32Array(1024); for (var i = 0; i < 1024; i++) { var x = i / 511.5 - 1; cur[i] = Math.tanh(x * 2.6) / Math.tanh(2.6); } B.dist.curve = cur; B.dist.oversample = "2x"; B.dist.connect(G(0.62, B.mix)); nodes.push(B.dist);
    if (!IR) { var n = Math.floor(c.sampleRate * 2.4); IR = c.createBuffer(2, n, c.sampleRate); for (var ch = 0; ch < 2; ch++) { var d = IR.getChannelData(ch); for (var k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / n, 3.2); } }
    B.rev = c.createConvolver(); B.rev.buffer = IR; B.rev.connect(G(0.42, B.mix)); nodes.push(B.rev); B.revIn = G(1, B.rev);
    B.del = c.createDelay(1.5); B.del.delayTime.value = 0.45; var lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600; nodes.push(B.del, lp);
    B.del.connect(lp); lp.connect(G(0.34, B.del)); lp.connect(G(0.42, B.mix)); B.delIn = G(1, B.del);
    RB = B;
  }
  // ---------- инструменты ----------
  function gn(v, to) { var g = AC.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function flt(type, f, q) { var b = AC.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 0.7; return b; }
  function osc(type, f, t, end, to, det) { var o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (det) o.detune.value = det; o.connect(to); o.start(t); o.stop(end); return o; }
  function noise(t, dur, to) { var s = AC.createBufferSource(); s.buffer = NB; s.connect(to); s.start(t, Math.random() * Math.max(0, NB.duration - dur - 0.05)); s.stop(t + dur); return s; }
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function b808(t, f, dur, f2) {
    var g = gn(0, RB.dist), o = osc("sine", f * 3, t, t + dur + 0.5, g);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
    if (f2) { o.frequency.setValueAtTime(f, t + dur * 0.5); o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.85); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.95, t + 0.005); g.gain.setTargetAtTime(0.6, t + 0.05, 0.12); g.gain.setTargetAtTime(0.0001, t + dur, 0.07);
    var cg = gn(0, RB.dist), co = osc("triangle", 1600, t, t + 0.04, cg); co.frequency.exponentialRampToValueAtTime(180, t + 0.025); env(cg, t, 0.001, 0.35, 0.025);
  }
  function bell(t, f, v) {
    var bp = flt("bandpass", f * 1.55, 1.1), g = gn(0, RB.dist); bp.connect(g);
    osc("square", f, t, t + 0.4, bp); osc("square", f * 1.48, t, t + 0.4, bp);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 * v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.12 * v, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
  }
  function hat(t, v, open) { var hp = flt("highpass", open ? 7000 : 8500, 0.8), g = gn(0, RB.dry); hp.connect(g); noise(t, open ? 0.3 : 0.07, hp); env(g, t, 0.001, 0.2 * v, open ? 0.22 : 0.035); }
  function clap(t) {
    var bp = flt("bandpass", 1300, 0.9), g = gn(0, RB.dry); bp.connect(g); noise(t, 0.3, bp);
    g.gain.setValueAtTime(0.0001, t); [0, 0.011, 0.022].forEach(function (d) { g.gain.linearRampToValueAtTime(0.55, t + d + 0.001); g.gain.exponentialRampToValueAtTime(0.08, t + d + 0.009); });
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); g.connect(gn(0.25, RB.revIn));
  }
  function pad(t, notes, dur, v, wet) {
    var lp = flt("lowpass", wet ? 1500 : 900, 0.6), g = gn(0, RB.dry); lp.connect(g); if (wet) g.connect(gn(0.6, RB.revIn));
    notes.forEach(function (n) { [-8, 8].forEach(function (d) { osc("sawtooth", mf(n), t, t + dur + 1.2, lp, d); }); });
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.min(0.6, dur * 0.3)); g.gain.setValueAtTime(v, t + dur * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.0);
  }
  function kick(t) { var g = gn(0, RB.dry), o = osc("sine", 150, t, t + 0.5, g); o.frequency.exponentialRampToValueAtTime(46, t + 0.09); env(g, t, 0.002, 0.95, 0.38); }
  function snare(t) {
    var bp = flt("bandpass", 1900, 0.7), g = gn(0, RB.dry); bp.connect(g); noise(t, 0.3, bp); env(g, t, 0.001, 0.5, 0.16);
    var tg = gn(0, RB.dry); osc("triangle", 190, t, t + 0.15, tg); env(tg, t, 0.001, 0.4, 0.09);
    // «гейтованный» хвост как в 80-х: шум держится четверть секунды и резко обрывается
    var lp = flt("lowpass", 5200, 0.5), gt = gn(0, RB.dry); lp.connect(gt); noise(t, 0.35, lp);
    gt.gain.setValueAtTime(0.0001, t); gt.gain.linearRampToValueAtTime(0.16, t + 0.01); gt.gain.setValueAtTime(0.13, t + 0.23); gt.gain.exponentialRampToValueAtTime(0.0001, t + 0.27);
    g.connect(gn(0.5, RB.revIn));
  }
  function bassN(t, f, dur, v) { var lp = flt("lowpass", 1800, 4), g = gn(0, RB.dry); lp.connect(g); osc("sawtooth", f, t, t + dur + 0.1, lp); lp.frequency.setValueAtTime(1800, t); lp.frequency.exponentialRampToValueAtTime(260, t + dur); env(g, t, 0.004, 0.33 * (v || 1), dur); }
  function arp(t, f, v) { var lp = flt("lowpass", 2600, 1), g = gn(0, RB.dry); lp.connect(g); osc("square", f, t, t + 0.2, lp); env(g, t, 0.002, 0.07 * v, 0.12); g.connect(gn(0.6, RB.delIn)); }
  function lead(t, f, dur) {
    var lp = flt("lowpass", 3200, 0.8), g = gn(0, RB.dry); lp.connect(g);
    var lfo = AC.createOscillator(), lg = gn(0); lfo.frequency.value = 5.6; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 0.3);
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(9, t + Math.min(0.35, dur));
    [["sawtooth", -6], ["square", 6]].forEach(function (p) { var o = osc(p[0], f, t, t + dur + 0.3, lp, p[1]); lg.connect(o.detune); });
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.02); g.gain.setValueAtTime(0.1, t + dur * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
    g.connect(gn(0.45, RB.delIn)); g.connect(gn(0.35, RB.revIn));
  }
  // перебор: щипок струны через короткое затухание
  function pluck(t, f, v) { var lp = flt("lowpass", 3400, 0.6), g = gn(0, RB.dry); lp.connect(g); osc("triangle", f, t, t + 1.3, lp); osc("sawtooth", f * 2.001, t, t + 0.35, gn(0.12, lp)); lp.frequency.setValueAtTime(3400, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.5); env(g, t, 0.004, 0.17 * v, 1.0); g.connect(gn(0.35, RB.revIn)); }
  // гармонь: два язычка в лёгкий разлад, меха дышат
  function squeeze(t, f, dur, v) { var lp = flt("lowpass", 2300, 0.5), g = gn(0, RB.dry); lp.connect(g); [[-7, "sawtooth"], [8, "sawtooth"], [0, "square"]].forEach(function (p, i) { osc(p[1], f * (i === 2 ? 0.5 : 1), t, t + dur + 0.25, i === 2 ? gn(0.3, lp) : lp, p[0]); }); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085 * v, t + 0.07); g.gain.linearRampToValueAtTime(0.065 * v, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2); g.connect(gn(0.5, RB.revIn)); }
  function brush(t, v) { var hp = flt("bandpass", 4200, 0.5), g = gn(0, RB.dry); hp.connect(g); noise(t, 0.25, hp); env(g, t, 0.02, 0.09 * v, 0.17); }
  function playHarbor(S, k, t) {
    var sec = S.arr[Math.floor(k / S.BL) % S.arr.length], s = k % S.BL, sp = 60 / S.bpm / 4, bar = Math.floor(s / 16), q = s % 16, C = S.ch[bar], big = sec === "X";
    if (q % 2 === 0 && (sec !== "I" || q % 4 === 0)) pluck(t, mf([C[0], C[1], C[2], C[1] + 12, C[2], C[1], C[0] + 12, C[2]][q / 2]), sec === "C" ? 0.7 : 1);
    if (q === 0) pad(t, C, sp * 16, big ? 0.075 : 0.036, true); if (sec !== "I" && (q === 0 || q === 6 || q === 10)) bassN(t, mf(S.bs[bar] + (q === 10 ? 7 : 0)), sp * 4, 0.7);
    if (sec !== "I" && sec !== "C") { if (q % 8 === 4) brush(t, 1); if (q % 4 === 2) brush(t, 0.45); if (q === 0 || (big && q === 8)) kick(t); } if (big && q === 8) snare(t); if (big && s === 0) { kick(t); pad(t, [C[0] - 12, C[0], C[2] + 12], sp * 24, 0.09, true); }
    if (sec === "B" || sec === "C" || big) S.lead.forEach(function (n) { if (n[0] === s) { squeeze(t, mf(n[1]), n[2] * sp * 0.96, big ? 1.35 : 1); if (big) lead(t, mf(n[1] + 12), n[2] * sp); } });
  }
  // короткий яркий аккорд: пилы открываются и сразу закрываются
  function stab(t, notes, v) { var lp = flt("lowpass", 4600, 1.2), g = gn(0, RB.dry); lp.connect(g); g.connect(gn(0.35, RB.revIn)); lp.frequency.setValueAtTime(4600, t); lp.frequency.exponentialRampToValueAtTime(700, t + 0.2); notes.forEach(function (n) { [-9, 9].forEach(function (d) { osc("sawtooth", mf(n), t, t + 0.3, lp, d); }); }); env(g, t, 0.003, v, 0.22); }
  // ---------- электрогитара: струна дрожит по-настоящему (кольцо задержки), потом сильный перегруз и динамик ----------
  var STR = {};
  function string(f, sec, mute, seed) {
    var R = AC.sampleRate, n = Math.max(8, Math.round(R / f)), L = Math.floor(R * sec), o = new Float32Array(L), b = new Float32Array(n), i, q = 0, x = seed; for (i = 0; i < n; i++) { x = (x * 16807) % 2147483647; b[i] = x / 1073741823 - 1; } for (i = 1; i < n; i++) b[i] = b[i] * 0.72 + b[i - 1] * 0.28; var d = Math.floor(n * 0.13), c = b.slice(); for (i = 0; i < n; i++) b[i] = c[i] - c[(i + n - d) % n] * 0.9;
    var k = Math.pow(mute ? 0.0009 : 0.12, 1 / (f * (mute ? 0.16 : 1.3))), m = mute ? 0.5 : 0.24, l = 0; for (i = 0; i < L; i++) { var v = b[q]; o[i] = v; l = v * (1 - m) + l * m; b[q] = l * k; q = (q + 1) % n; } return o;
  }
  function strBuf(key, L, sec, mute) { var id = key + (mute ? "m" : "o") + AC.sampleRate; if (STR[id]) return STR[id]; var b = AC.createBuffer(1, Math.floor(AC.sampleRate * sec), AC.sampleRate), d = b.getChannelData(0); L.forEach(function (q, i) { var o = string(q[0], sec, mute, 7001 + i * 977 + (key.charCodeAt(0) % 9) * 131); for (var j = 0; j < o.length; j++) d[j] += o[j] * q[1]; }); return STR[id] = b; }
  function amp(pan, drive, out) { // усилитель и колонка
    var pre = flt("highpass", 120, 0.7), g = gn(drive, pre), ws = AC.createWaveShaper(), cu = new Float32Array(2048); for (var i = 0; i < 2048; i++) { var x = i / 1023.5 - 1; cu[i] = x > 0 ? 1 - Math.exp(-x * 9) : -0.86 * (1 - Math.exp(x * 11)); } ws.curve = cu; ws.oversample = G.LITE ? "2x" : "4x"; pre.connect(ws);
    var a = flt("highpass", 70, 0.8), b = flt("lowshelf", 210, 0.7), c = flt("peaking", 2100, 0.8), d = flt("lowpass", 4600, 0.7), e = flt("lowpass", 5800, 0.6); b.gain.value = 1.5; c.gain.value = 5; ws.connect(a); a.connect(b); b.connect(c); c.connect(d); d.connect(e); var o = gn(out), p = AC.createStereoPanner ? AC.createStereoPanner() : null; e.connect(o); if (p) { p.pan.value = pan; o.connect(p); p.connect(RB.mix); RB.nodes.push(p); } else o.connect(RB.mix); RB.nodes.push(pre, g, ws, a, b, c, d, e, o); o.connect(gn(0.10, RB.revIn)); return g;
  }
  function pick(t, buf, dur, v, to, det) { var s = AC.createBufferSource(), g = gn(0, to); s.buffer = buf; if (det) s.detune.value = det; s.connect(g); g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + Math.max(0.02, dur - 0.012)); g.gain.linearRampToValueAtTime(0, t + dur); s.start(t); s.stop(t + dur + 0.02); return s; }
  function gtr(t, m, dur, mute, v) { if (!RB.gl) { RB.gl = amp(-0.8, 2.6, 0.15); RB.gr = amp(0.8, 2.3, 0.15); } ["L", "R"].forEach(function (c, i) { var w = i ? 1.0025 : 0.9985; pick(t + i * 0.007, strBuf(c + m, [[mf(m) * w, 0.5], [mf(m + 7) * (i ? 0.999 : 1.001), 0.42], [mf(m + 12) * w, 0.3]], mute ? 0.4 : 1.4, mute), dur, v, i ? RB.gr : RB.gl); }); }
  function solo(t, m, dur, v) { if (!RB.gs) { RB.gs = amp(0.08, 3.4, 0.19); RB.gs2 = gn(0.25, RB.delIn); } var b = strBuf("S" + m, [[mf(m), 0.8]], 1.6, false), s = pick(t, b, dur, v, RB.gs); if (dur > 0.28 && s.detune) { s.detune.setValueAtTime(-160, t); s.detune.linearRampToValueAtTime(0, t + 0.07); var l = AC.createOscillator(), lg = gn(0); l.frequency.value = 6.2; l.connect(lg); lg.connect(s.detune); lg.gain.setValueAtTime(0, t + 0.15); lg.gain.linearRampToValueAtTime(38, t + dur); l.start(t); l.stop(t + dur + 0.02); } }
  function stomp(t, v) { var g = gn(0, RB.dry), o = osc("sine", 190, t, t + 0.3, g); o.frequency.exponentialRampToValueAtTime(52, t + 0.05); env(g, t, 0.001, 1.25 * v, 0.2); var hp = flt("bandpass", 3600, 0.8), c = gn(0, RB.dry); hp.connect(c); noise(t, 0.03, hp); env(c, t, 0.001, 0.55 * v, 0.018); }
  function snap(t, v) { var bp = flt("bandpass", 2300, 0.5), g = gn(0, RB.dry); bp.connect(g); noise(t, 0.25, bp); env(g, t, 0.001, 0.95 * v, 0.13); var b = gn(0, RB.dry), o = osc("triangle", 260, t, t + 0.16, b); o.frequency.exponentialRampToValueAtTime(170, t + 0.05); env(b, t, 0.001, 0.7 * v, 0.09); g.connect(gn(0.35, RB.revIn)); }
  function crash(t) { var hp = flt("highpass", 4200, 0.6), g = gn(0, RB.dry); hp.connect(g); noise(t, 1.5, hp); env(g, t, 0.002, 0.26, 1.3); }
  function playStep(S, k, t) {
    var sec = S.arr[Math.floor(k / S.BL) % S.arr.length], s = k % S.BL, sp = 60 / S.bpm / 4;
    if (S.kind === "ph") {
      var drums = sec !== "I", full = sec === "X";
      if (sec !== "B") S.cow.forEach(function (n) { if (n[0] === s) { bell(t, mf(n[1]), 1); if (full) bell(t, mf(n[1] + 12), 0.3); } });
      if (drums) S.bass.forEach(function (n) { if (n[0] === s) b808(t, mf(n[1]), n[2] * sp, n[3] ? mf(n[3]) : 0); });
      if (drums && S.clap.indexOf(s) >= 0) clap(t);
      if (s % 2 === 0 && (sec !== "B" || s % 8 === 4)) hat(t, s % 4 === 2 ? 0.75 : 0.5, false);
      else if (full && s % 16 >= 12) hat(t, 0.4, false);
      if (full && (s === 14 || s === 30)) hat(t, 0.5, true);
      if (S.k4 && drums && s % 4 === 0) kick(t); if (S.k4 && full && s % 4 === 2) hat(t, 0.45, true);
      if (S.hi && full) S.cow.forEach(function (n) { if (n[0] === s) lead(t, mf(n[1] - 12), sp * 1.7); });
      S.pad.forEach(function (p) { if (p[0] === s) pad(t, p[1], p[2] * sp, 0.045, false); });
    } else if (S.kind === "vb") {
      var vb = Math.floor(s / 16), vq = s % 16, vc = S.ch[vb], hot = sec === "X", dv = sec === "A" || sec === "B" || hot, up = sec === "C" && vb === 3;
      if (dv && vq % 4 === 0) kick(t); if (dv && (vq === 4 || vq === 12)) clap(t); if (dv && vq % 4 === 2) hat(t, 0.7, true); if ((dv || sec === "I") && vq % 2 === 1) hat(t, 0.3, false);
      if (up && vq % (vq < 8 ? 2 : 1) === 0) clap(t); // разгон перед припевом
      if (sec !== "C" && S.st.indexOf(vq) >= 0) stab(t, hot ? vc.concat([vc[0] + 12]) : vc, hot ? 0.13 : 0.10);
      if (dv) S.bp.forEach(function (n) { if (n[0] === vq) bassN(t, mf(S.bs[vb] + n[1]), sp * 1.5, 1.05); });
      if (vq === 0) pad(t, vc, sp * 16, sec === "C" ? 0.08 : 0.035, true);
      if (sec === "B" || sec === "C" || hot) S.lead.forEach(function (n) { if (n[0] === s) { lead(t, mf(n[1]), n[2] * sp * 0.9); if (hot) arp(t, mf(n[1] + 12), 1.3); } });
    } else if (S.kind === "rk") {
      var rb = s >> 3, rq = s % 16, cr = S.ch[rb], on = S.rf.charAt(s), nx = 1; while (nx < 8 && S.rf.charAt((s + nx) % 32) === ".") nx++;
      if (sec === "I" || sec === "A" || sec === "S") { if (on !== ".") gtr(t, S.rt + parseInt(on, 16), on === "0" ? sp * 0.9 : sp * nx * 0.96, on === "0", sec === "S" ? 0.7 : 1); }
      if (sec === "X" && s % 2 === 0) gtr(t, cr, sp * 1.95, false, s % 8 === 0 ? 1.1 : 0.8);
      if (sec === "H" && (s % 32 === 0 || s === 6 || s === 12 || s === 16 || s === 22 || s === 28)) gtr(t, S.rt + (s === 28 ? 1 : s === 12 ? 3 : 0), sp * (s % 16 === 0 ? 5 : 3.4), false, 1.15);
      if (sec === "X") S.ld.forEach(function (n) { if (n[0] === s) solo(t, n[1], n[2] * sp * 0.96, 1); }); if (sec === "S") solo(t, S.so[s], sp * 1.05, 0.9);
      if (sec === "I") { if (s % 4 === 0) hat(t, 0.8, false); if (s >= 24) snap(t, 0.5 + (s - 24) * 0.06); return; }
      if (s === 0 || (sec === "X" && s === 16)) crash(t); var hv = sec === "H";
      if (hv ? rq === 8 : rq === 4 || rq === 12) snap(t, 1); if (s >= 28 && Math.floor(k / S.BL) % 2 === 1) snap(t, 0.75);
      if (hv ? rq % 8 === 0 && rq !== 8 || rq === 6 || rq === 11 : sec === "X" && S.dk || sec === "S" ? true : rq % 4 === 0 || on === "0" && rq % 2 === 0) stomp(t, rq % 4 === 0 ? 1 : 0.72);
      if (rq % (hv ? 4 : 2) === 0) hat(t, 0.75, rq % 4 === 0 || sec === "X");
      if (sec === "X" ? s % 2 === 0 : on !== ".") bassN(t, mf((sec === "X" ? cr : S.rt + (hv ? 0 : parseInt(on, 16))) - 12), sp * 1.6, 1.5);
    } else if (S.kind === "sw") {
      var bar = Math.floor(s / 16), q = s % 16, chord = S.ch[bar], dr = sec === "A" || sec === "B";
      if (dr && q % 4 === 0) kick(t);
      if (dr && (q === 4 || q === 12)) snare(t);
      if (dr && q % 4 === 2) hat(t, 0.5, q === 14);
      if (sec !== "C" && sec !== "I" && q % 2 === 0) bassN(t, mf(S.bs[bar] + (q % 4 === 2 ? 12 : 0)), sp * 1.6);
      if (q === 0) pad(t, chord, sp * 16, sec === "C" ? 0.085 : 0.06, true);
      if (sec !== "C") arp(t, mf(chord[q % 3] + 12 + (q % 6 >= 3 ? 12 : 0)), sec === "I" ? 0.6 : 1);
      if (sec === "B" || sec === "C") S.lead.forEach(function (n) { if (n[0] === s) lead(t, mf(n[1]), n[2] * sp); });
    } else {
      var b2 = Math.floor(s / 16), q2 = s % 16;
      if (q2 === 0) pad(t, S.ch[b2], sp * 16, 0.03, true);
      if (q2 % 2 === 0) hat(t, 0.16 + (q2 % 4 === 2 ? 0.08 : 0), false);
      if (q2 === 0 || q2 === 10) bassN(t, mf(S.ch[b2][0] - 24), sp * 3, 0.45);
    }
  }
  // ---------- проигрыватель ----------
  var P = { S: null, step: 0, next: 0, vol: 0, src: "", gain: null };
  function ready() {
    var A = G.AU; if (!A || !A.ac) return false; if (AC !== A.ac) { AC = A.ac; NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); var d = NB.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; P.gain = AC.createGain(); P.gain.gain.value = 0; P.fl = AC.createBiquadFilter(); P.fl.type = "allpass"; P.gain.connect(P.fl); P.fl.connect(AC.destination); OUT = P.gain; RB = {}; IR = null; P.S = null; P.src = ""; } return true;
  }
  function start(S, src) { radioBus(); RB.mix.gain.setValueAtTime(0.0001, AC.currentTime); RB.mix.gain.linearRampToValueAtTime(S.kind === "vb" ? 1.2 : S.kind === "rk" ? 1 : 0.8, AC.currentTime + 0.6); P.S = S; P.src = src; P.step = 0; P.next = AC.currentTime + 0.1; }
  function stop(slow) { if (!P.S) return; P.S = null; P.src = ""; if (RB.mix) { var o = RB; o.mix.gain.cancelScheduledValues(AC.currentTime); o.mix.gain.setTargetAtTime(0, AC.currentTime, slow || 0.2); setTimeout(function () { o.nodes.forEach(function (n) { try { n.disconnect(); } catch (e) { /* уже */ } }); }, 4000); RB = {}; } }
  function pump() { if (!P.S || AC.state !== "running") return; if (P.next < AC.currentTime) P.next = AC.currentTime + 0.05; var g = 0, S = P.S; while (P.next < AC.currentTime + 0.3 && g++ < 24) { if (S.kind === "hb") playHarbor(S, P.step, P.next); else playStep(S, P.step, P.next); P.next += 60 / S.bpm / 4; P.step++; if (P.step >= S.arr.length * S.BL) { if (P.src === "radio") tune(R.st, true); else P.step = 0; return; } } }

  // ---------- радио в машине ----------
  var R = { st: 0, si: 0 }; try { var v0 = localStorage.getItem("gavan-radio"); if (v0 != null) R.st = Math.max(-1, Math.min(STAT.length - 1, +v0 | 0)); } catch (e) { /* ничего */ }
  function tune(st, next) { R.st = st; if (st < 0) { stop(0.1); return; } var L = STAT[st].L; R.si = next ? (R.si + 1) % L.length : Math.floor(Math.random() * L.length); if (P.S) stop(0.08); start(L[R.si], "radio"); }
  function label() { return R.st < 0 ? [TR("Радио"), TR("выключено")] : [TR(STAT[R.st].name) + " " + STAT[R.st].fq, P.S && P.src === "radio" ? TR(P.S.name) : ""]; }
  function next() { var st = R.st >= STAT.length - 1 ? -1 : R.st + 1; R.st = st; try { localStorage.setItem("gavan-radio", st); } catch (e) { /* ничего */ } if (ready() && inCar()) { if (G.AU) G.AU.click(); tune(st); } var a = label(); G.toast(a[0] + (a[1] ? " · " + a[1] : "")); }
  // пешком музыка играет только в наушниках; у треснутого телефона она хрипит
  function ear() { return !!(G.phone && G.phone.ear && G.phone.ear() && G.me && G.me.mode !== "down"); }
  function playAt(st, i) { R.st = st; try { localStorage.setItem("gavan-radio", st); } catch (e) { /* ничего */ } if (st < 0) { if (P.src === "radio") stop(0.15); return; } if (!ready() || !(inCar() || ear())) return; var L = STAT[st].L; R.si = (i + L.length) % L.length; if (P.S) stop(0.08); start(L[R.si], "radio"); }
  function inCar() { return G.me && G.me.mode === "car" && G.car && !G.car.moped && !G.car.dead; }
  var btn = document.createElement("button"); btn.type = "button"; btn.className = "btn"; btn.id = "bRadio"; btn.innerHTML = "♪"; btn.setAttribute("aria-label", TR("Радио")); btn.addEventListener("click", next); var zm = G.$("zoom"); if (zm) zm.appendChild(btn);
  window.addEventListener("keydown", function (e) { if (e.code === "KeyT" && !e.repeat && !G.menu && inCar()) next(); });
  window.radioLabel = label;
  G.radio = { STAT: STAT, playAt: playAt, inCar: inCar, ear: ear, next: next, label: label, theme: function () { if (ready()) { stop(0.1); start(THEME, "theme"); P.vol = 0.9; } }, themeOff: function () { if (P.src === "theme") stop(0.9); }, songs: [HARBOR, SONGS, THEME], P: P, R: R };
  return { step: function (dt) {
    var ic = inCar(), er = !ic && ear(), c = ic && !G.menu || er, th = P.src === "theme"; btn.style.display = inCar() ? "" : "none"; if (!ready()) return;
    if (!th) { if (c && R.st >= 0 && !P.S) { tune(R.st); var a = label(); if (!(G.phone && G.phone.on())) G.toast("♪ " + a[0] + " · " + a[1]); } else if (!ic && !er && P.S && P.src === "radio") stop(0.3); }
    var bad = er && G.phone.bad(); if (P.bad !== bad) { P.bad = bad; P.fl.type = bad ? "bandpass" : "allpass"; P.fl.frequency.value = bad ? 1500 : 1000; P.fl.Q.value = 0.6; }
    var want = th ? 0.55 : er ? (G.STO && document.body.classList.contains("cine") ? 0.07 : bad ? 0.42 : 0.24) : ic ? (G.STO && G.STO.cine ? 0.1 : 0.26) : 0;
     P.gain.gain.setTargetAtTime(want, AC.currentTime, 0.15); pump(); void dt;
  } };
});
