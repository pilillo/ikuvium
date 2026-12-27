/* Le macchine da assedio, in un posto solo: le trame di legno, ferro e pietra, l'ariete (difesa del 1151 e spedizioni ai castelli).
   Nessuna fonte le descrive: sono invenzioni. */
(function () {
'use strict';

/* legno e ferro delle macchine: trame disegnate qui, e tanti pezzi fusi in pochi oggetti (un disegno per materiale) */
function officina(T3, geos) {
  const ricco = !(window.QUALITA && window.QUALITA.livello === 'bassa');
  let seme = 71; const caso = () => (seme = (seme * 16807) % 2147483647) / 2147483647;
  const trama = (lato, disegna) => { if (!ricco) return null; const c = document.createElement('canvas'); c.width = c.height = lato; disegna(c.getContext('2d'), lato);
    const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; };
  /* venature per il lungo, qualche nodo e spacco; la trama si ripete senza stacchi */
  const venato = trama(256, (g, n) => { g.fillStyle = '#d9d4ce'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) { const x = caso() * n, v = caso() < .6 ? 90 : 255, a = .06 + caso() * .2, onda = 1 + caso() * 3, f = caso() * 6.3; g.strokeStyle = `rgba(${v},${v * .93},${v * .85},${a})`; g.lineWidth = .6 + caso() * 2.2;
      for (const d of [-n, 0, n]) { g.beginPath(); for (let y = 0; y <= n; y += 8) g.lineTo(x + d + Math.sin(y / n * 6.2832 + f) * onda, y); g.stroke(); } }
    for (let i = 0; i < 7; i++) { const x = 12 + caso() * (n - 24), y = 20 + caso() * (n - 40), r = 3 + caso() * 5; for (let q = 3; q > 0; q--) { g.strokeStyle = `rgba(60,40,24,${.5 - q * .1})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, r * q * .45, r * q * 1.1, 0, 0, 6.3); g.stroke(); } }
    for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(40,26,16,.55)'; g.fillRect(caso() * n, caso() * n, 1 + caso(), 8 + caso() * 40); } });
  const battuto = trama(128, (g, n) => { g.fillStyle = '#cfccc7'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 700; i++) { const c = caso(); g.fillStyle = c < .12 ? 'rgba(150,92,52,.3)' : c < .56 ? 'rgba(60,60,60,.18)' : 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(caso() * n, caso() * n, 1 + caso() * 4, 0, 6.3); g.fill(); } });
  const pietrame = trama(128, (g, n) => { g.fillStyle = '#d2cec6'; g.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { g.fillStyle = caso() < .5 ? 'rgba(80,72,60,.16)' : 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(caso() * n, caso() * n, 1 + caso() * 3, 0, 6.3); g.fill(); } });
  const M = { pietra: new T3.MeshLambertMaterial({ map: pietrame, vertexColors: true }), buio: new T3.MeshBasicMaterial({ vertexColors: true }), legno: new T3.MeshLambertMaterial({ map: venato, vertexColors: true }), ferro: new T3.MeshLambertMaterial({ map: battuto, vertexColors: true }) };
  const forme = {}, forma = (nome, fai) => forme[nome] || (forme[nome] = fai().toNonIndexed());
  const m4 = new T3.Matrix4(), rot = new T3.Euler(), quat = new T3.Quaternion(), uno = new T3.Vector3(1, 1, 1), dove = new T3.Vector3(), col = new T3.Color();

  /* un banco raccoglie i pezzi di un oggetto che si muove tutto insieme; monta() ne fa al più due mesh */
  function banco() {
    const P = { legno: [[], [], [], []], ferro: [[], [], [], []], pietra: [[], [], [], []], buio: [[], [], [], []] };
    function metti(m, geo, x, y, z, r, tinta, uvDi) {
      const q = geo.clone(); m4.compose(dove.set(x, y, z), quat.setFromEuler(rot.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0)), uno); 
      const p = q.attributes.position, n = q.attributes.normal, t = q.attributes.uv, du = caso(), dv = caso(), uv = [];
      for (let i = 0; i < p.count; i++) { const c = uvDi ? uvDi(p, n, t, i) : [t.getX(i), t.getY(i)]; uv.push(c[0] + du, c[1] + dv); }
      q.applyMatrix4(m4); col.set(tinta).convertSRGBToLinear().multiplyScalar(m === 'buio' ? 1 : ricco ? 1.4 * (.86 + caso() * .28) : .92 + caso() * .16);
      const [a, b, c, d] = P[m]; for (let i = 0; i < p.count; i++) { a.push(p.getX(i), p.getY(i), p.getZ(i)); b.push(n.getX(i), n.getY(i), n.getZ(i)); c.push(uv[i * 2], uv[i * 2 + 1]); d.push(col.r, col.g, col.b); }
      q.dispose();
    }
    const cassa = (m, sx, sy, sz, x, y, z, r, tinta) => { const g = new T3.BoxGeometry(sx, sy, sz).toNonIndexed(), S = [sx, sy, sz], lungo = S.indexOf(Math.max(...S));
      metti(m, g, x, y, z, r, tinta, (p, n, t, i) => { const fuori = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs).indexOf(1), assi = [0, 1, 2].filter(a => a !== fuori);
        const v = assi.includes(lungo) ? lungo : (S[assi[0]] > S[assi[1]] ? assi[0] : assi[1]), u = assi.find(a => a !== v), c = a => a === 0 ? p.getX(i) : a === 1 ? p.getY(i) : p.getZ(i);
        return [c(u) * 1.3, c(v) * .55]; }); g.dispose(); };
    /* tronco o barra tonda lungo l'asse Y, poi ruotato */
    const tondo = (m, r1, r2, h, lati, x, y, z, r, tinta) => metti(m, forma(`c${r1},${r2},${h},${lati}`, () => new T3.CylinderGeometry(r1, r2, h, lati)), x, y, z, r, tinta, (p, n, t, i) => [t.getX(i) * r2 * 8, t.getY(i) * h * .55]);
    const anello = (m, R, r, x, y, z, ry, tinta, rx = 0, giri = 10) => metti(m, forma(`t${R},${r},${giri}`, () => new T3.TorusGeometry(R, r, 4, giri)), x, y, z, [rx, ry, 0], tinta);
    /* la testa di un chiodo, sulla faccia rivolta a +z (o dove la gira r) */
    const chiodo = (x, y, z, r = [Math.PI / 2, 0, 0], grosso = 1) => { if (ricco) metti('ferro', forma('chiodo' + grosso, () => new T3.ConeGeometry(.026 * grosso, .028 * grosso, 5)), x, y, z, r, '#77726a'); };
    function monta(g) { for (const [m, [a, b, c, d]] of Object.entries(P)) { if (!a.length) continue; const q = new T3.BufferGeometry();
        q.setAttribute('position', new T3.Float32BufferAttribute(a, 3)); q.setAttribute('normal', new T3.Float32BufferAttribute(b, 3)); q.setAttribute('uv', new T3.Float32BufferAttribute(c, 2)); q.setAttribute('color', new T3.Float32BufferAttribute(d, 3));
        geos.push(q); g.add(new T3.Mesh(q, M[m])); } return g; }
    return { cassa, tondo, anello, chiodo, metti, forma, monta };
  }
  return { banco, ricco, caso, butta: () => { Object.values(forme).forEach(q => q.dispose()); Object.values(M).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } };
}

/* l'ariete: trave ferrata appesa con le catene al colmo di un tettuccio di tavole, su ruote a raggi. La punta guarda -z ed è a 2,75
   dal centro. w stringe telaio, falde e ruote (la trave resta tonda), per dove chi lo spinge sta più vicino.
   muovi(z, strada): z = quanto è tirata indietro la trave (negativa nel colpo), strada = metri percorsi (negativa andando avanti). */
function ariete(T3, O, { w = 1 } = {}) {
  const QUERCIA = '#6b4a2a', VECCHIO = '#4f3822', NERO = '#3a2718', FERRO = '#55524c', CANAPA = '#a08a5c', Q = Math.PI / 2, L = 1.21, COLMO = 2.5, R = .42, X = x => x * w;
  const gruppo = new T3.Group(), trave = new T3.Group(), ruote = [], catene = [];
  { const B = O.banco(), lungo = [Q, 0, 0];
    B.tondo('legno', .235, .25, 4.6, 12, 0, 0, 0, lungo, QUERCIA);
    /* la testa di ferro: ghiera, punta, chiodi; la punta arriva a 2,75 dal centro */
    B.tondo('ferro', .27, .27, .34, 12, 0, 0, -2.18, lungo, FERRO); B.tondo('ferro', .29, .05, .42, 10, 0, 0, -2.54, [Q, 0, 0], '#66625b');
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B.chiodo(Math.cos(a) * .27, Math.sin(a) * .27, -2.14, [0, 0, a - Q], 1.5); }
    for (const z of [-1.75, -.45, .45, 1.75]) B.tondo('ferro', .262, .262, .09, 12, 0, 0, z, lungo, FERRO);
    for (const z of [-1.2, 1.2]) { for (const d of [-.07, -.023, .023, .07]) B.anello('legno', .252, .024, 0, 0, z + d, 0, CANAPA, 0, 14); B.anello('ferro', .07, .018, 0, .29, z, Q, FERRO); }
    for (const z of [-.8, .8, 2.05]) B.tondo('legno', .035, .035, .72, 7, 0, 0, z, [0, 0, Q], VECCHIO); /* i pioli per tirarla indietro */
    B.monta(trave); }
  trave.position.y = 1.05; gruppo.add(trave);
  for (const z of [-1.2, 1.2]) { const c = new T3.Group(), B = O.banco(); c.position.set(0, COLMO, z);
    for (let i = 0, n = Math.round((L - .06) / .082); i < n; i++) B.anello('ferro', .052, .013, 0, -.05 - i * (L - .12) / (n - 1), 0, i % 2 ? Q : 0, '#77726a', 0, 8);
    B.monta(c); gruppo.add(c); catene.push(c); }
  const B = O.banco();
  for (const x of [-.85, .85]) { B.cassa('legno', .17, .17, 3.9, X(x * .9), .56, 0, null, NERO); B.cassa('legno', .13, .14, 3.9, X(x), 2.12, 0, null, VECCHIO);
    for (const z of [-1.5, 1.5]) { B.cassa('legno', .14, 1.62, .14, X(x), 1.38, z, null, NERO); B.cassa('legno', .09, .7, .09, X(x), 1.82, z - Math.sign(z) * .27, [Math.sign(z) * .78, 0, 0], VECCHIO);
      for (const y of [.56, 2.12]) B.chiodo(X(x) + Math.sign(x) * .085, y, z, [0, 0, -Math.sign(x) * Q], 1.6); } }
  for (const z of [-1.5, 1.5]) { B.cassa('legno', 1.56 * w, .12, .13, 0, .42, z, null, NERO); B.tondo('ferro', .045, .045, 1.96 * w, 8, 0, R, z, [0, 0, Q], FERRO);
    B.cassa('legno', 1.84 * w, .14, .14, 0, 2.18, z, null, NERO);
    B.cassa('legno', .09, .36, .12, 0, 2.39, z, null, VECCHIO); }
  B.cassa('legno', .13, .14, 4.3, 0, COLMO + .04, 0, null, NERO);
  for (const s of [-1, 1]) { /* le due falde: tavole affiancate, con i listelli di sopra */
    const giu = -s * .48, su = d => [X(s * (.5 + Math.cos(.48) * d)), 2.4 - Math.sin(.48) * d];
    for (let i = 0; i < 15; i++) { const [x, y] = su((O.caso() - .5) * .07); B.cassa('legno', 1.16 * w, .06, .268, x, y, -1.96 + i * .28, [0, 0, giu], i % 3 ? QUERCIA : VECCHIO); }
    for (const d of [-.4, .4]) { const [x, y] = su(d); B.cassa('legno', .11, .045, 4.26, x + s * .02 * w, y + .05, 0, [0, 0, giu], NERO);
      for (let i = 0; i < 15; i++) B.chiodo(x + s * .034 * w, y + .085, -1.96 + i * .28, [0, 0, giu], 1.2); } }
  B.cassa('legno', .24 * w, .06, 4.3, 0, 2.66, 0, null, NERO);
  B.monta(gruppo);
  for (const x of [X(-.97), X(.97)]) for (const z of [-1.5, 1.5]) { const r = new T3.Group(), W = O.banco(); r.position.set(x, R, z);
    W.anello('legno', R - .06, .05, 0, 0, 0, Q, VECCHIO, 0, 20); W.anello('ferro', R - .012, .018, 0, 0, 0, Q, FERRO, 0, 20);
    for (let i = 0; i < 4; i++) W.cassa('legno', .06, (R - .07) * 2, .055, 0, 0, 0, [i * Math.PI / 4, 0, 0], QUERCIA);
    W.tondo('legno', .1, .1, .17, 10, 0, 0, 0, [0, 0, Q], NERO); W.tondo('ferro', .05, .05, .22, 8, 0, 0, 0, [0, 0, Q], FERRO);
    W.monta(r); gruppo.add(r); ruote.push(r); }
  return { gruppo, muovi(z, strada) { const giro = Math.asin(-z / L); trave.position.z = z; trave.position.y = 1.05 + L * (1 - Math.cos(giro)); /* appesa: indietreggiando sale */
    for (const c of catene) c.rotation.x = giro; for (const r of ruote) r.rotation.x = strada / R; } };
}

/* per la difesa del 1151 si costruiscono una volta sola: tornando nell'episodio si riusano */
let del1151 = null;
function difesa(T3) {
  if (!del1151) { const O = officina(T3, []), a = ariete(T3, O, { w: .7 }); a.gruppo.scale.setScalar(.92); del1151 = { ariete: a }; }
  return del1151;
}

window.Macchine = { officina, ariete, difesa };
})();
