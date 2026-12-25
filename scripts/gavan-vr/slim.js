    // ================= VR: ОБЛЕГЧЕНИЕ ГОРОДА =================
    // Шлем рисует каждый кадр дважды, поэтому мелочь склеиваем: меньше команд видеокарте.
    (function () {
      // лавки, киоски, шкафы: крашеные коробки одной сеткой
      var P = [], N = [], C = [], gone = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), dyn = {}; [me && me.c.root, car && car.m.root, HELI && HELI.g].concat(PEDS.map(function (p) { return p.c && p.c.root; }), PEDS.map(function (p) { return p.cn && p.cn.root; }), LEFT.map(function (D) { return D.m.root; })).forEach(function (o) { if (o) dyn[o.uuid] = 1; });
      scene.updateMatrixWorld(true);
      scene.children.forEach(function (G) {
        if (G.type !== "Group" || dyn[G.uuid] || G.children.length < 4 || !G.visible) return; var L = [], bad = false; G.children.forEach(function (o) { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) bad = true; }); if (bad) return;
        G.children.forEach(function (o) { var m = o.material; if (m.type !== "MeshStandardMaterial" || m.map || m.transparent || m.vertexColors || m === WMAT) return; L.push(o); }); if (L.length < 3) return;
        L.forEach(function (o) { var g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = g.attributes.normal, m = o.material, c = m.color.clone(); if (m.emissive) c.add(m.emissive.clone().multiplyScalar(m.emissiveIntensity * 0.5)); nm.getNormalMatrix(o.matrixWorld); for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } gone.push([G, o]); });
      });
      if (P.length) { gone.forEach(function (a) { a[0].remove(a[1]); }); var g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); var M0 = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.15 })); M0.matrixAutoUpdate = false; scene.add(M0); }
      // городские машины: стекло и салон одной сеткой, стекло тёмное и блестящее
      var VR2 = VREST.clone(); VR2.side = THREE.FrontSide; VR2.onBeforeCompile = function (s) { s.vertexShader = "attribute float gls;\nvarying float vGls;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vGls = gls;"); s.fragmentShader = "varying float vGls;\n" + s.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.07, vGls);").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, 0.35, vGls);"); }; VR2.customProgramCacheKey = function () { return "vrveh"; };
      if (!VRQ) Object.keys(VBK).forEach(function (id) {
        var B = VBK[id], a = B.im.rest.geometry, b = B.im.glass.geometry, na = a.attributes.position.count, nb = b.attributes.position.count, p = new Float32Array((na + nb) * 3), n = new Float32Array((na + nb) * 3), c = new Float32Array((na + nb) * 3), k = new Float32Array(na + nb), i; p.set(a.attributes.position.array); p.set(b.attributes.position.array, na * 3); n.set(a.attributes.normal.array); n.set(b.attributes.normal.array, na * 3); c.set(a.attributes.color.array); for (i = na; i < na + nb; i++) { c[i * 3] = 0.004; c[i * 3 + 1] = 0.006; c[i * 3 + 2] = 0.010; k[i] = 1; }
        var q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.BufferAttribute(p, 3)); q.setAttribute("normal", new THREE.BufferAttribute(n, 3)); q.setAttribute("color", new THREE.BufferAttribute(c, 3)); q.setAttribute("gls", new THREE.BufferAttribute(k, 1)); B.im.rest.geometry = q; B.im.rest.material = VR2; scene.remove(B.im.glass);
      });
      // неподвижному не считаем место каждый кадр
      scene.children.forEach(function (o) { if ((o.isMesh || o.isInstancedMesh) && !o.isSkinnedMesh && TILES.some(function (T) { return T.g === o.geometry; })) o.matrixAutoUpdate = false; });
    })();
