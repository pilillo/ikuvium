/* La carriola di legno carica di pietre del prologo. window.creaCarriola(THREE) -> { g, ruota }.
   -z è davanti: la ruota in punta, le stanghe verso chi spinge. I pezzi fermi si fondono in pochi oggetti (uno per materiale).
   La forma è INVENZIONE [I]; che nel 1151 a Gubbio si usassero carriole non è documentato [V]. */
(function () {
'use strict';
window.creaCarriola = function (T3) {
  let seme = 41; const caso = (a = 0, b = 1) => a + (seme = seme * 16807 % 2147483647) / 2147483647 * (b - a);
  const trama = (lato, disegna) => { const c = document.createElement('canvas'); c.width = c.height = lato; disegna(c.getContext('2d'), lato); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; t.anisotropy = 8; return t; };
  const legno = trama(512, (g, n) => { g.fillStyle = '#8a6238'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 520; i++) { const y = caso(0, n), f = caso(0, 6.3), o = caso(1, 4); g.strokeStyle = caso() < .65 ? `rgba(48,29,13,${caso(.08, .35)})` : `rgba(214,170,112,${caso(.08, .25)})`; g.lineWidth = caso(.6, 3); g.beginPath(); for (let x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x / n * 6.2832 + f) * o); g.stroke(); }
    for (let i = 0; i < 9; i++) { const x = caso(30, n - 30), y = caso(30, n - 30), r = caso(4, 9); for (let q = 3; q > 0; q--) { g.strokeStyle = `rgba(45,26,12,${.6 - q * .12})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * q * 1.3, r * q * .5, 0, 0, 6.3); g.stroke(); } }
    for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(35,20,9,.5)'; g.fillRect(caso(0, n), caso(0, n), caso(6, 50), caso(.8, 2)); } });
  const pietra = trama(512, (g, n) => { g.fillStyle = '#a59e90'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 5200; i++) { const v = caso(); g.fillStyle = v < .42 ? `rgba(70,66,58,${caso(.1, .4)})` : v < .86 ? `rgba(226,220,205,${caso(.1, .4)})` : `rgba(150,112,72,${caso(.15, .4)})`; g.beginPath(); g.arc(caso(0, n), caso(0, n), caso(.6, 4.5), 0, 6.3); g.fill(); }
    for (let i = 0; i < 26; i++) { let x = caso(0, n), y = caso(0, n); g.strokeStyle = 'rgba(52,48,42,.45)'; g.lineWidth = caso(.8, 1.8); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += caso(-22, 22), y += caso(-22, 22)); g.stroke(); } });
  const liscio = c => new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear() });
  const M = { legno: new T3.MeshLambertMaterial({ map: legno }), scuro: new T3.MeshLambertMaterial({ map: legno, color: new T3.Color('#a08a78').convertSRGBToLinear() }), ferro: liscio('#55514b'), p0: new T3.MeshLambertMaterial({ map: pietra }), p1: new T3.MeshLambertMaterial({ map: pietra, color: new T3.Color('#d9d0c0').convertSRGBToLinear() }), p2: new T3.MeshLambertMaterial({ map: pietra, color: new T3.Color('#c3c6c4').convertSRGBToLinear() }) };

  const banco = () => { const P = {}, m4 = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(), uno = new T3.Vector3(1, 1, 1), v = new T3.Vector3();
    const metti = (nome, geo, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(m4.compose(v.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), uno));
      const d = P[nome] || (P[nome] = { position: [], normal: [], uv: [] }); for (const k in d) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) d[k].push(a[i]); } };
    /* un'asse: la venatura corre per il lungo, e ogni pezzo pesca un punto diverso della trama */
    const asse = (nome, sx, sy, sz, ...a) => { const g = new T3.BoxGeometry(sx, sy, sz).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, S = [sx, sy, sz], lungo = S.indexOf(Math.max(...S)), du = caso(), dv = caso();
      for (let i = 0; i < p.count; i++) { const fuori = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs).indexOf(1), resto = [0, 1, 2].filter(k => k !== fuori), u = resto.includes(lungo) ? lungo : resto[0], w = resto.find(k => k !== u), c = k => k === 0 ? p.getX(i) : k === 1 ? p.getY(i) : p.getZ(i); t.setXY(i, c(u) * .9 + du, c(w) * 1.6 + dv); }
      metti(nome, g, ...a); };
    const monta = g => { for (const [nome, d] of Object.entries(P)) { const b = new T3.BufferGeometry(); b.setAttribute('position', new T3.Float32BufferAttribute(d.position, 3)); b.setAttribute('normal', new T3.Float32BufferAttribute(d.normal, 3)); b.setAttribute('uv', new T3.Float32BufferAttribute(d.uv, 2)); const o = new T3.Mesh(b, M[nome]); o.castShadow = o.receiveShadow = true; g.add(o); } };
    return { metti, asse, monta }; };

  const g = new T3.Group(), ruota = new T3.Group(), corpo = banco(), giro = banco();
  const chiodo = (x, y, z, rz = 0, rx = 0) => corpo.metti('ferro', new T3.SphereGeometry(.013, 7, 5), x, y, z, rx, 0, rz);
  /* il fondo: cinque tavole con la fessura tra l'una e l'altra, e due traversi sotto */
  for (let i = 0; i < 5; i++) corpo.asse('legno', .128, .035, .86 + caso(-.015, .015), (i - 2) * .134, .42 + caso(-.004, .004), -.08);
  for (const z of [-.38, .22]) corpo.asse('scuro', .72, .045, .08, 0, .378, z);
  /* le sponde: due tavole per fianco, svasate, con i montanti e le bandelle chiodate */
  for (const s of [-1, 1]) { const piega = -s * .24;
    for (let k = 0; k < 2; k++) corpo.asse('legno', .034, .118, .9 + k * .05, s * (.352 + k * .03), .487 + k * .124, -.08, 0, 0, piega);
    for (const z of [-.42, -.08, .26]) { corpo.asse('scuro', .03, .29, .055, s * .4, .535, z, 0, 0, piega); for (const k of [0, 1]) chiodo(s * (.412 + k * .03), .48 + k * .12, z); }
    corpo.asse('ferro', .016, .022, .96, s * .431, .662, -.08, 0, 0, piega);
    /* le stanghe, con l'impugnatura tonda, e le gambe con il loro puntello */
    corpo.asse('scuro', .065, .07, 1.62, s * .285, .366, .07, -.035);
    const manico = new T3.CylinderGeometry(.028, .028, .24, 12).rotateX(Math.PI / 2); corpo.metti('legno', manico, s * .285, .402, .99, -.035);
    for (const z of [.82, 1.1]) corpo.metti('ferro', new T3.TorusGeometry(.031, .006, 6, 16), s * .285, .366 + (z - .07) * .035, z);
    corpo.asse('scuro', .06, .38, .065, s * .285, .18, .34, .07); corpo.asse('scuro', .035, .045, .34, s * .285, .17, .22, .75); corpo.asse('ferro', .072, .025, .078, s * .285, .012, .353, .07);
    /* il mozzo gira dentro due staffe di ferro */
    corpo.asse('ferro', .02, .17, .075, s * .215, .29, -.72); chiodo(s * .229, .33, -.72); chiodo(s * .229, .25, -.72); }
  /* testata e coda */
  for (let k = 0; k < 2; k++) { corpo.asse('legno', .7 + k * .06, .118, .034, 0, .487 + k * .122, -.535 - k * .032, -.26); corpo.asse('legno', .68 + k * .05, .09, .034, 0, .475 + k * .095, .357 + k * .017, .18); }
  for (const x of [-.22, .22]) { corpo.asse('ferro', .045, .27, .012, x, .545, -.578, -.26); for (const y of [.47, .61]) chiodo(x, y, -.585 - (y - .47) * .22, 0, Math.PI / 2); }

  /* la ruota: cerchione di legno in quarti, cerchio di ferro, otto raggi torniti, mozzo con le ghiere */
  const piano = geo => geo.rotateY(Math.PI / 2); ruota.position.set(0, .25, -.72);
  { const forma = new T3.Shape(); forma.absarc(0, 0, .232, 0, Math.PI * 2, false); const vuoto = new T3.Path(); vuoto.absarc(0, 0, .178, 0, Math.PI * 2, true); forma.holes.push(vuoto);
    const cerchione = new T3.ExtrudeGeometry(forma, { depth: .06, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 40 }); cerchione.translate(0, 0, -.03);
    const uv = cerchione.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.6); giro.metti('legno', piano(cerchione), 0, 0, 0); }
  { const ferro = new T3.CylinderGeometry(.246, .246, .05, 44, 1, true); giro.metti('ferro', ferro.rotateZ(Math.PI / 2), 0, 0, 0); for (const x of [-.025, .025]) giro.metti('ferro', piano(new T3.TorusGeometry(.243, .005, 6, 44)), x, 0, 0); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; giro.metti('scuro', new T3.CylinderGeometry(.017, .024, .15, 10), 0, Math.cos(a) * .112, Math.sin(a) * .112, a); }
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .2; for (const x of [-.04, .04]) giro.metti('ferro', new T3.SphereGeometry(.008, 6, 4), x, Math.cos(a) * .207, Math.sin(a) * .207); }
  giro.metti('scuro', new T3.CylinderGeometry(.062, .062, .15, 18).rotateZ(Math.PI / 2), 0, 0, 0); giro.metti('ferro', new T3.CylinderGeometry(.023, .023, .46, 10).rotateZ(Math.PI / 2), 0, 0, 0); for (const x of [-.068, .068]) giro.metti('ferro', piano(new T3.TorusGeometry(.056, .009, 6, 20)), x, 0, 0);

  /* le pietre: schegge di cava, ognuna diversa; a strati, più strette verso la cima */
  const scheggia = r => { const q = new T3.IcosahedronGeometry(r, 2), p = q.attributes.position, f = [caso(0, 6.3), caso(0, 6.3), caso(0, 6.3)], s = [caso(.85, 1.3), caso(.6, .9), caso(.8, 1.15)], tagli = Array.from({ length: 5 }, () => new T3.Vector3(caso(-1, 1), caso(-1, 1), caso(-1, 1)).normalize()), lim = tagli.map(() => r * caso(.55, .85)), v = new T3.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const u = v.clone().normalize(), k = 1 + .17 * Math.sin(u.x * 3.1 + f[0]) * Math.sin(u.y * 3.7 + f[1]) + .12 * Math.sin(u.z * 5.3 + f[2] + u.x * 4); v.multiplyScalar(k);
      tagli.forEach((n, j) => { const d = v.dot(n) - lim[j]; if (d > 0) v.addScaledVector(n, -d); }); p.setXYZ(i, v.x * s[0], v.y * s[1], v.z * s[2]); }
    const g2 = q.index ? q.toNonIndexed() : q; g2.computeVertexNormals(); /* facce nette, da pietra spaccata */
    const uv = g2.attributes.uv, pos = g2.attributes.position, nor = g2.attributes.normal, du = caso(), dv = caso(); for (let i = 0; i < uv.count; i++) { const ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i)); uv.setXY(i, (ax > ay && ax > az ? pos.getZ(i) : pos.getX(i)) * 2.4 + du, (ay >= ax && ay >= az ? pos.getZ(i) : pos.getY(i)) * 2.4 + dv); } return g2; };
  const STRATI = [{ y: .505, nx: 4, nz: 5, lx: .48, lz: .66, r: .085 }, { y: .6, nx: 3, nz: 4, lx: .4, lz: .52, r: .085 }, { y: .695, nx: 2, nz: 3, lx: .24, lz: .34, r: .082 }, { y: .775, nx: 1, nz: 2, lx: 0, lz: .16, r: .07 }];
  let n = 0; for (const q of STRATI) for (let i = 0; i < q.nx; i++) for (let j = 0; j < q.nz; j++) corpo.metti('p' + (n++ % 3), scheggia(q.r * caso(.85, 1.2)), (q.nx > 1 ? (i / (q.nx - 1) - .5) * q.lx : 0) + caso(-.03, .03), q.y + caso(-.015, .02), -.09 + (j / (q.nz - 1) - .5) * q.lz + caso(-.035, .035), caso(-.5, .5), caso(0, 6.3), caso(-.5, .5));

  corpo.monta(g); giro.monta(ruota); g.add(ruota); return { g, ruota };
};
})();
