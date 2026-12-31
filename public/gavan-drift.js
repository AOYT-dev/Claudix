// Ржавая Гавань: дрифт. Дым из-под задних колёс, чёрные следы на асфальте и визг резины.
(window.GVX = window.GVX || []).push(function (G) {
  "use strict";
  if (G.VR) return null;
  var THREE = window.THREE, N = G.LITE ? 500 : 1100, P = new Float32Array(N * 12), C = new Float32Array(N * 4), I = [], i, g = new THREE.BufferGeometry(), at = 0, last = [null, null], sm = 0, Q = { ac: null, g: null };
  for (i = 0; i < N; i++) I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("al", new THREE.BufferAttribute(C, 1)); g.setIndex(I);
  var m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, vertexShader: "attribute float al; varying float a; varying float d; void main(){ a = al; vec4 v = modelViewMatrix * vec4(position, 1.0); d = -v.z; gl_Position = projectionMatrix * v; }", fragmentShader: "varying float a; varying float d; void main(){ gl_FragColor = vec4(0.012, 0.012, 0.014, a * smoothstep(120.0, 60.0, d)); }" }), M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 1; G.scene.add(M);
  function wheel(k, x, z, v, s) { // один кусочек следа под колесом k
    var y = G.H(x, z) + 0.075, L = last[k], w = 0.105, n; if (s < 0.12) { last[k] = null; return; } if (!L) { last[k] = [x, y, z, 0, 0, s, false]; return; } var dx = x - L[0], dz = z - L[2], d = Math.hypot(dx, dz); if (d < 0.22) return; if (d > 3) { last[k] = null; return; } var nx = -dz / d * w, nz = dx / d * w; if (!L[6]) { L[3] = nx; L[4] = nz; }
    n = at * 12; P[n] = L[0] - L[3]; P[n + 1] = L[1]; P[n + 2] = L[2] - L[4]; P[n + 3] = L[0] + L[3]; P[n + 4] = L[1]; P[n + 5] = L[2] + L[4]; P[n + 6] = x - nx; P[n + 7] = y; P[n + 8] = z - nz; P[n + 9] = x + nx; P[n + 10] = y; P[n + 11] = z + nz; C[at * 4] = C[at * 4 + 1] = L[5] * 0.62; C[at * 4 + 2] = C[at * 4 + 3] = s * 0.62; at = (at + 1) % N; last[k] = [x, y, z, nx, nz, s, true]; g.attributes.position.needsUpdate = g.attributes.al.needsUpdate = true; void v;
  }
  function squeal(s, v) { // визг: два поющих тона и шорох, чем сильнее боком, тем выше
    var A = G.AU; if (!A || !A.ac) return; var ac = A.ac; if (Q.ac !== ac) { Q.ac = ac; Q.g = ac.createGain(); Q.g.gain.value = 0; Q.g.connect(ac.destination); var b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (var q = 0; q < d.length; q++) d[q] = Math.random() * 2 - 1; var n = ac.createBufferSource(); n.buffer = b; n.loop = true; Q.f = [[950, 14, 1.5], [1430, 18, 1], [2600, 1.2, 0.16]].map(function (e) { var f = ac.createBiquadFilter(), h = ac.createGain(); f.type = "bandpass"; f.frequency.value = e[0]; f.Q.value = e[1]; h.gain.value = e[2]; n.connect(f); f.connect(h); h.connect(Q.g); return [f, e[0]]; }); n.start(); }
    var t = ac.currentTime, wet = 1 - G.state.rain * 0.7; Q.g.gain.setTargetAtTime(s > 0.1 ? Math.min(0.17, s * 0.19) * wet : 0, t, s > 0.1 ? 0.05 : 0.1); if (s > 0.1) Q.f.forEach(function (f, k) { f[0].frequency.setTargetAtTime(f[1] * (0.86 + Math.min(24, v) * 0.009 + Math.sin(t * (9 + k * 4)) * 0.025), t, 0.06); });
  }
  G.drift = { S: function () { return at; } };
  return { step: function (dt) {
    var D = G.car, me = G.me, s = 0, v = 0; if (D && me && me.mode === "car" && !D.moped && !G.menu) {
      v = Math.hypot(D.vx, D.vz); var b = v > 3 ? Math.abs(D.vl) / v : 0; s = v > 3 ? Math.min(1, Math.max(0, (b - 0.10) * 2.4) + (D.hand && D.vf > 4 ? 0.45 : 0)) : 0; var fx = Math.sin(D.h), fz = Math.cos(D.h), bk = D.len * 0.30, w = D.wid * 0.41, dry = 1 - G.state.rain * 0.6;
      for (var k = 0; k < 2; k++) { var q = k ? 1 : -1, x = D.x - fx * bk + fz * w * q, z = D.z - fz * bk - fx * w * q; wheel(k, x, z, v, s * dry); if (s > 0.25 && (sm -= dt) < 0) { sm = G.LITE ? 0.045 : 0.022; var c = G.state.rain > 0.3 ? [0.55, 0.6, 0.66] : [0.74, 0.74, 0.76]; G.puff(x, G.H(x, z) + 0.16, z, D.vx * 0.22 + (Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 0.7, D.vz * 0.22 + (Math.random() - 0.5) * 1.6, c, 0.24 + s * 0.30, 0.45, 2.4 + s * 1.3, 0.9 + Math.random() * 0.6, 0.55); } }
    } else last[0] = last[1] = null; squeal(s, v);
  } };
});
