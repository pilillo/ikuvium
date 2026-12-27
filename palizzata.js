/* La palizzata col fossato fra i due recinti di pietra, per le case che nel 1151 restano in mezzo. IPOTESI: nessuna fonte la ricorda,
   né ne dà il tracciato, le porte o le misure. Sta in piedi fino al 1200, quando le mura alte di pietra sono compiute (data ipotetica).
   A monte: palizzata e fossato scavato, con tre porte di legno sulle vie. Verso il Camignano il torrente fa da fossato: solo la
   palizzata, sul ciglio, col Ponte San Martino dentro. citta.js: ostacolo, porte, case sotto il tracciato, buco nel terreno. */
(function () {
'use strict';
const DA = 0, A = 1200;
/* gli assi (metri di gioco), da un recinto all'altro; "fuori" è a sinistra di chi percorre MONTE, a destra di chi percorre SPONDA */
const MONTE = [[-179.8, 230], [-150, 229], [-126, 220], [-112, 206], [-97, 190], [-79, 174.5], [-60.5, 158.8], [-43.4, 144.8], [-12.5, 117.6], [3.6, 102.6], [14, 87], [18.5, 66], [18.5, 45], [16, 26]];
const SPONDA = [[-213, 174.2], [-209, 167], [-201, 163.2], [-193, 161.8], [-187.4, 159.8], [-187.4, 152.3], [-186, 145.2], [-183.6, 137.9], [-181, 130.7], [-178.3, 123.7], [-174.6, 115.9], [-170.3, 109.3], [-166.7, 102.9], [-162.2, 96], [-156.4, 89.8], [-151.4, 83.6], [-146.8, 77.8], [-141.2, 72.4], [-135.6, 66.6], [-130.4, 60.8], [-125, 55], [-119.9, 49.3], [-114.5, 43.4], [-108.5, 39], [-101.5, 43.5]];
const PORTE = [{ C: [-104.5, 198], nome: 'Porta di legno verso la via della Cattedrale' }, { C: [11.9, 89.8], nome: 'Porta di legno della via alta' }, { C: [18.5, 62.1], nome: 'Porta di legno della via di mezzo' }];
const MEZZA = 2.1 /* mezza luce delle porte */, FOSSO = 2.5 /* mezza larghezza del fossato */, SCOSTO = 3.6 /* dall'asse della palizzata a quello del fossato */, PROF = 1.8;

const lun = P => P.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - P[i][0], b[1] - P[i][1]), 0);
/* il punto a s metri dall'inizio: posizione, direzione, normale a sinistra */
function punto(P, s) { let i = 1; for (; i < P.length - 1; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l) break; s -= l; }
  const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  return { x: a[0] + e[0] * s, y: a[1] + e[1] * s, e, n: [-e[1], e[0]] }; }
const vicino = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); };
const dist = (P, x, y) => { let m = 1e9; for (let i = 1; i < P.length; i++) m = Math.min(m, vicino(x, y, P[i - 1], P[i])); return m; };
const inPorta = (x, y, piu = 0) => PORTE.some(p => Math.hypot(p.C[0] - x, p.C[1] - y) < MEZZA + piu);

/* il fossato: l'asse del monte scostato in fuori, fuori dal torrente, interrotto davanti alle porte */
const tratti = (() => { const o = [[]], L = lun(MONTE); for (let s = 9; s <= L - 6; s += .8) { const p = punto(MONTE, s), a = punto(MONTE, Math.max(0, s - 3)).n, b = punto(MONTE, Math.min(L, s + 3)).n, nx = a[0] + b[0] + p.n[0], ny = a[1] + b[1] + p.n[1], l = Math.hypot(nx, ny), q = [p.x + nx / l * SCOSTO, p.y + ny / l * SCOSTO];
    if (inPorta(p.x, p.y, 1.1)) { if (o[o.length - 1].length) o.push([]); continue; } o[o.length - 1].push(q); } return o.filter(t => t.length > 3); })();

/* il terreno sopra il fossato non si disegna: una maschera in pianta, letta dallo shader del suolo (forato, in citta.js) */
const R = { x0: -200, y0: 20, x1: 40, y1: 260, k: 4 }, tela = document.createElement('canvas'); tela.width = (R.x1 - R.x0) * R.k; tela.height = (R.y1 - R.y0) * R.k;
{ const g = tela.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, tela.width, tela.height); g.strokeStyle = '#fff'; g.lineWidth = (FOSSO - .2) * 2 * R.k; g.lineJoin = 'round'; g.lineCap = 'butt';
  for (const t of tratti) { g.beginPath(); t.forEach((p, i) => g[i ? 'lineTo' : 'moveTo']((p[0] - R.x0) * R.k, (R.y1 - p[1]) * R.k)); g.stroke(); } }
const uniformi = { uFossoSi: { value: 0 }, tFosso: { value: null } };
const forato = h => { if (!uniformi.tFosso.value) uniformi.tFosso.value = new THREE.CanvasTexture(tela); Object.assign(h.uniforms, uniformi);
  h.fragmentShader = 'uniform float uFossoSi; uniform sampler2D tFosso;\n' + h.fragmentShader.replace('void main() {', `void main() {
  if (uFossoSi > .5) { vec2 q = (vSu - vec2(${R.x0}., ${R.y0}.)) / vec2(${R.x1 - R.x0}., ${R.y1 - R.y0}.); if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. && texture2D(tFosso, q).r > .5) discard; }`); };

/* ciò che non si attraversa, a piedi o a cavallo */
let attiva = false;
const ostacolo = (x, y) => attiva && x > R.x0 - 10 && x < R.x1 && y > R.y0 && y < R.y1 + 5 && !inPorta(x, y, -.25) && (dist(MONTE, x, y) < .45 || dist(SPONDA, x, y) < .45 || tratti.some(t => dist(t, x, y) < FOSSO - .35));

function crea({ T3, S, ZERO, quota, acque = [] }) {
  /* dove la linea scavalca il torrente la palizzata non fa diga: pali radi fino al fondo, e le cime restano al filo delle sponde */
  const inAcqua = (x, y) => acque.some(t => dist(t.P, x, y) < t.w + .5);
  const filo = (linea, s) => { const q = k => { const p = punto(linea, k); return [p, quota(p.x, p.y)]; }, [p, h] = q(s); if (!inAcqua(p.x, p.y)) return { q: h, h, acqua: false };
    let a = s, b = s; const L = lun(linea); while (a > 0 && inAcqua(punto(linea, a).x, punto(linea, a).y)) a -= .5; while (b < L && inAcqua(punto(linea, b).x, punto(linea, b).y)) b += .5;
    const ha = q(Math.max(0, a))[1], hb = q(Math.min(L, b))[1]; return { q: h, h: Math.max(h, ha + (hb - ha) * (s - a) / (b - a || 1)), acqua: true }; };
  const livello = window.QUALITA ? window.QUALITA.livello : 'media', alta = livello === 'alta', bassa = livello === 'bassa';
  const G = new T3.Group(); G.name = 'palizzata'; G.visible = false; S.add(G);
  let porte = [];
  function costruisci() {
    let seme = 4211; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
    const O = window.Macchine.officina(T3, []), su = (x, y, h = 0) => new T3.Vector3(x, quota(x, y) + h - ZERO, -y);
    /* un pezzo del banco diventa la forma di tanti uguali */
    const forma = fai => { const B = O.banco(); fai(B); return B.monta(new T3.Group()).children[0]; };
    const sparsi = (modello, posti) => { if (!posti.length) return; const I = new T3.InstancedMesh(modello.geometry, modello.material, posti.length); posti.forEach((m, i) => I.setMatrixAt(i, m)); I.frustumCulled = false; I.castShadow = alta; I.receiveShadow = true; G.add(I); };
    const m4 = new T3.Matrix4(), q4 = new T3.Quaternion(), e4 = new T3.Euler(), v3 = new T3.Vector3();
    const posa = (p, rx, ry, rz, sx = 1, sy = 1, sz = 1) => m4.compose(p, q4.setFromEuler(e4.set(rx, ry, rz, 'YXZ')), v3.set(sx, sy, sz)).clone();

    /* i pali: tondi storti, con la punta sbozzata a colpi d'ascia; cinque forme, poi ognuna posata a modo suo */
    const lati = alta ? 8 : bassa ? 5 : 6, passo = bassa ? .4 : alta ? .25 : .29, raggio = bassa ? .2 : alta ? .135 : .155;
    const irregolare = (g, amp, fase) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r < 1e-4) continue;
        const k = 1 + amp * Math.sin(a * 2 + y * 2.3 + fase) + amp * .6 * Math.sin(a * 3 - y * 5 + fase * 2); p.setXYZ(i, x * k + Math.sin(y * 1.7 + fase) * .012, y, z * k); } g.computeVertexNormals(); return g; };
    const pali = Array.from({ length: 5 }, (_, v) => { const fusto = irregolare(new T3.CylinderGeometry(raggio * .9, raggio, 3.3, lati, bassa ? 1 : 4, true).toNonIndexed(), .1, v * 1.9), punta = new T3.ConeGeometry(raggio * .9, .46, bassa ? 5 : 6, 1, true).toNonIndexed(), p = punta.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > .2) p.setXYZ(i, Math.sin(v * 2.7) * raggio * .35, p.getY(i) + Math.sin(v * 1.3) * .07, Math.cos(v * 2.1) * raggio * .35); punta.computeVertexNormals();
      const uv = (p_, n, t, i) => [t.getX(i) * raggio * 8, t.getY(i) * 1.8];
      const m = forma(B => { B.metti('legno', fusto, 0, 1.25, 0, [0, v, 0], ['#5a4330', '#66503a', '#4e3a2a', '#6d5640', '#574634'][v], uv); B.metti('legno', punta, 0, 3.13, 0, [0, v + .4, 0], '#a3845a', uv); });
      fusto.dispose(); punta.dispose(); return m; });
    const posti = pali.map(() => []);
    const tronco = forma(B => B.tondo('legno', .075, .085, 1, lati, 0, 0, 0, [0, 0, Math.PI / 2], '#5b4330'));
    const traverse = [], legacci = [], tavole = [], ritti = [], saette = [];
    const legaccio = forma(B => { for (const d of [-.025, .025]) B.anello('legno', raggio * 1.12, .016, 0, d, 0, 0, '#a89067', Math.PI / 2, 9); });
    const tavola = forma(B => B.cassa('legno', .27, .06, 1.05, 0, 0, 0, null, '#6f543a'));
    for (const [linea, fuori] of [[MONTE, 1], [SPONDA, -1]]) { const L = lun(linea);
      let rado = 0; for (let s = 0; s <= L; s += passo) { const p = punto(linea, s); if (inPorta(p.x, p.y, .12)) continue; const fuorilinea = (caso() - .5) * .07, x = p.x + p.n[0] * fuorilinea, y = p.y + p.n[1] * fuorilinea, f = filo(linea, s);
        if (f.acqua) { if (s - rado < .65) continue; rado = s; const sy = (f.h - f.q + 3.1) / 3.3; posti[Math.floor(caso() * 5)].push(posa(su(x, y, .4 * sy - .15), 0, caso() * 6.283, 0, .7, sy, .7)); continue; }
        posti[Math.floor(caso() * 5)].push(posa(su(x, y, -.15 - caso() * .12), (caso() - .5) * .07, caso() * 6.283, (caso() - .5) * .07, .86 + caso() * .28, .9 + caso() * .2, .86 + caso() * .28)); }
      /* traverse sul lato di dentro, legate ogni pochi pali; il camminamento su ritti, con le saette */
      const dentro = -fuori, travi = (s0, s1, h, scosto) => { const a = punto(linea, s0), b = punto(linea, s1), ax = a.x + a.n[0] * dentro * scosto, ay = a.y + a.n[1] * dentro * scosto, bx = b.x + b.n[0] * dentro * scosto, by = b.y + b.n[1] * dentro * scosto;
          if (inPorta((ax + bx) / 2, (ay + by) / 2, 1)) return; const pa = su(ax, ay, h), pb = su(bx, by, h); pa.y = filo(linea, s0).h + h - ZERO; pb.y = filo(linea, s1).h + h - ZERO; const d = pb.clone().sub(pa), l = d.length(), q = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(1, 0, 0), d.normalize());
          traverse.push(new T3.Matrix4().compose(pa.lerp(pb, .5), q, v3.set(l * 1.04, .85 + caso() * .3, .85 + caso() * .3))); };
      for (let s = 0; s < L - .5; s += 2.3) { const s1 = Math.min(L, s + 2.3); for (const h of [.75 + caso() * .12, 2.45 + caso() * .12]) travi(s, s1, h, raggio + .07);
        { const f = filo(linea, (s + s1) / 2); if (f.acqua) travi(s, s1, f.q - f.h + 1.5, raggio + .05); /* un corrente basso, sopra il pelo dell’acqua */ }
        if (bassa) continue;
        travi(s, s1, 1.5, .98); const p = punto(linea, s + .15); if (!inPorta(p.x, p.y, 1.1) && !filo(linea, s + .15).acqua) { const x = p.x + p.n[0] * dentro * .98, y = p.y + p.n[1] * dentro * .98, giro = Math.atan2(p.e[1], p.e[0]);
          ritti.push(posa(su(x, y, -.1), 0, caso() * 6, (caso() - .5) * .05, .62, .48, .62)); saette.push(posa(su(p.x + p.n[0] * dentro * .55, p.y + p.n[1] * dentro * .55, 1.45), 0, giro + Math.PI / 2, 0, .9, .9, .9)); } }
      if (!bassa) for (let s = 0; s < L; s += .3) { const p = punto(linea, s); if (inPorta(p.x, p.y, 1.1)) continue; const x = p.x + p.n[0] * dentro * .65, y = p.y + p.n[1] * dentro * .65;
        const v = su(x, y); v.y = filo(linea, s).h + 1.6 - ZERO + (caso() - .5) * .025; tavole.push(posa(v, 0, Math.atan2(p.e[1], p.e[0]) + (caso() - .5) * .08, 0, .9 + caso() * .2, 1, .92 + caso() * .14)); }
      if (alta) for (let s = .6; s < L; s += 1.15) { const p = punto(linea, s); if (inPorta(p.x, p.y, .5)) continue; const f = filo(linea, s); for (const h of [.8, 2.5]) legacci.push(posa(su(p.x, p.y, f.h - f.q + h + (caso() - .5) * .08), (caso() - .5) * .25, caso() * 6, (caso() - .5) * .25)); } }
    pali.forEach((m, i) => sparsi(m, posti[i])); sparsi(tronco, traverse); sparsi(legaccio, legacci); sparsi(tavola, tavole); sparsi(pali[2], ritti); sparsi(tronco, saette);

    /* il fossato: fondo e sponde di terra irregolari, col ciglio erboso che si sovrappone al terreno */
    { const terra_ = forma(B => B.cassa('pietra', .1, .1, .1, 0, 0, 0, null, '#888888')).material, P = [], C = [], U = [], I = [], col = new T3.Color(), ciuffi = [];
      /* [scarto dall'asse del fossato, profondità 0…1, colore] */
      const sez = [[-FOSSO - .35, 0, '#6d7a3c'], [-FOSSO + .25, .02, '#77763f'], [-1.75, .36, '#8a7048'], [-1.2, .74, '#80633f'], [-.6, 1, '#5f4a32'], [0, .96, '#56432e'], [.6, 1, '#5f4a32'], [1.2, .72, '#806440'], [1.75, .34, '#8c724a'], [FOSSO - .25, .02, '#78773f'], [FOSSO + .35, 0, '#6d7a3c']];
      for (const t of tratti) { const L = lun(t), passoF = bassa ? 2 : .7, n = Math.ceil(L / passoF), base = P.length / 3;
        for (let k = 0; k <= n; k++) { const s = L * k / n, p = punto(t, s), capo = Math.min(1, s / 2.2, (L - s) / 2.2); /* ai capi il fondo risale */
          sez.forEach(([d, giu, c], j) => { const orlo = j === 0 || j === sez.length - 1, m = d + (orlo ? (caso() - .5) * .35 : (caso() - .5) * .22), x = p.x + p.n[0] * m, y = p.y + p.n[1] * m, v = su(x, y, orlo ? .035 : .02 - giu * PROF * (.12 + .88 * capo) + (caso() - .5) * .14 * giu);
            P.push(v.x, v.y, v.z); col.set(c).convertSRGBToLinear().multiplyScalar(1.15 + caso() * .35); C.push(col.r, col.g, col.b); U.push(s * .5, m * .6 + giu); });
          if (k) for (let j = 0; j + 1 < sez.length; j++) { const a = base + (k - 1) * sez.length + j, b = a + 1, c = a + sez.length, d = c + 1; I.push(a, c, b, b, c, d); } }
        /* i capi chiusi: senza, di testa si vedrebbe sotto il terreno */
        for (const k of [0, n]) { const a = base + k * sez.length; for (let j = 1; j + 2 < sez.length; j++) I.push(a, a + j + (k ? 1 : 0), a + j + (k ? 0 : 1)); }
        if (!bassa) for (let s = 0; s < L; s += alta ? .22 : .7) for (const lato of [-1, 1]) { if (caso() < .3) continue; const p = punto(t, s), m = lato * (FOSSO - .25 + caso() * .75), x = p.x + p.n[0] * m, y = p.y + p.n[1] * m; ciuffi.push(posa(su(x, y, 0), 0, caso() * 6.283, 0, .6 + caso() * .8, .5 + caso() * 1.1, .6 + caso() * .8)); } }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      const mt = terra_.clone(); mt.side = T3.DoubleSide; const scavo = new T3.Mesh(g, mt); scavo.receiveShadow = true; G.add(scavo);
      /* ciuffi d'erba: poche lame a ventaglio */
      const e = [], ec = []; for (let i = 0; i < 7; i++) { const a = i * .9, x = Math.cos(a) * .09, z = Math.sin(a) * .09, h = .2 + (i % 3) * .09, piega = 1.9; e.push(x - .022, 0, z, x + .022, 0, z, x * piega, h, z * piega);
        for (const k of [.55, .55, 1.15]) { col.set('#75873a').convertSRGBToLinear().multiplyScalar(k); ec.push(col.r, col.g, col.b); } }
      const erba = new T3.BufferGeometry(); erba.setAttribute('position', new T3.Float32BufferAttribute(e, 3)); erba.setAttribute('color', new T3.Float32BufferAttribute(ec, 3)); erba.setAttribute('normal', new T3.Float32BufferAttribute(Array.from({ length: e.length / 3 }, () => [0, 1, 0]).flat(), 3));
      sparsi({ geometry: erba, material: new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }) }, ciuffi); }

    /* le porte: due stipiti di tronco, l'architrave, due battenti di tavole (li muove porteTick, come quelli delle porte di pietra) */
    porte = PORTE.map((q, i) => { const linea = MONTE; let k = 1, m = 1e9; for (let j = 1; j < linea.length; j++) { const d = vicino(...q.C, linea[j - 1], linea[j]); if (d < m) { m = d; k = j; } }
      const a = linea[k - 1], b = linea[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], y0 = quota(...q.C) - ZERO, giro = Math.atan2(u[1], u[0]), W = MEZZA - .12;
      const fissa = new T3.Group(); fissa.position.set(q.C[0], y0, -q.C[1]); fissa.rotation.y = giro; G.add(fissa);
      { const B = O.banco(); for (const s of [-1, 1]) { B.tondo('legno', .2, .24, 4.6, lati, s * (MEZZA + .12), 1.9, 0, null, '#4f3a28'); B.tondo('legno', 0, .2, .3, 6, s * (MEZZA + .12), 4.35, 0, null, '#9a7d55');
            B.cassa('legno', .13, 1.3, .13, s * (MEZZA - .38), 3.05, .02, [0, 0, s * .75], '#4f3a28'); }
          B.tondo('legno', .17, .18, MEZZA * 2 + 1, lati, 0, 3.55, 0, [0, 0, Math.PI / 2], '#5b4330'); for (let x = -MEZZA + .2; x < MEZZA; x += .34) B.tondo('legno', 0, .11, .75, 6, x, 4.05, 0, null, '#63492f');
          B.cassa('legno', MEZZA * 2 + .2, .12, .2, 0, 3.75, 0, null, '#4f3a28'); B.monta(fissa); }
      const ante = new T3.Group(); ante.position.copy(fissa.position); ante.rotation.y = giro; G.add(ante);
      for (const k of [-1, 1]) { const anta = new T3.Group(), B = O.banco(); anta.position.x = k * W; anta.userData.k = k;
        for (let j = 0; j < 7; j++) { const alto = 3 + caso() * .14; B.cassa('legno', W / 7 - .008, alto, .1, -k * (j + .5) * W / 7, .12 + alto / 2, 0, null, j % 2 ? '#6b4a2a' : '#553a24'); }
        for (const h of [.55, 1.7, 2.75]) { B.cassa('legno', W - .08, .16, .07, -k * W / 2, h, .085, null, '#44301f'); for (let j = 0; j < 7; j++) B.chiodo(-k * (j + .5) * W / 7, h, .13, undefined, 1.3); }
        B.cassa('legno', .13, 2.3, .06, -k * W / 2, 1.65, .08, [0, 0, k * .62], '#44301f'); B.monta(anta); ante.add(anta); }
      return { id: 'palizzata' + i, nome: q.nome, C: q.C, mezza: MEZZA, ante, ap: 1 }; });
  }
  return { G, anno(y) { attiva = y >= DA && y < A; if (attiva && !porte.length) costruisci(); G.visible = attiva; uniformi.uFossoSi.value = attiva ? 1 : 0; },
    porte: y => y >= DA && y < A ? porte : [], get ante() { return porte.map(p => p.ante); } };
}

window.Palizzata = { da: DA, a: A, crea, forato, ostacolo, /* sotto questi, nel passato, la casa non c'è: l'asse dei pali e il fossato coi suoi cigli */
  assi: y => y >= DA && y < A ? [MONTE, SPONDA, ...tratti.flatMap(t => [-2, 0, 2].map(d => t.map((q, i) => { const a = t[Math.max(0, i - 1)], b = t[Math.min(t.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [q[0] - (b[1] - a[1]) / l * d, q[1] + (b[0] - a[0]) / l * d]; })))] : [] };
})();
