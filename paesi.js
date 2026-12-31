/* Ikuvium · le città vicine: l'elenco (usato anche dalla carta) e, nel paesaggio, i loro profili in lontananza.
   REALE: nomi, anni, posizioni (approssimate: il centro di oggi) e il rilievo su cui poggiano.
   INVENZIONE: case, rocca e campanile sono sagome generiche. Da vicino sono a grandezza vera; oltre due chilometri e mezzo
   ingrandite di una volta e mezza, perché si leggano anche a venti. Ciò che sta dietro un monte non si vede, come dal vero. */
(function () {
'use strict';
/* [nome, x, y in metri dalla città, dal, al, grandezza: 0 borgo, 1 città, 2 città grande]
   Il nome è quello in uso nell'anno; chi non è ancora fondato non c'è. Cagli si chiamò Sant'Angelo Papale dal 1289: quando tornò Cagli le fonti non lo dicono, qui dopo il 1292 (STIMA) */
window.CITTA_VICINE = [['Urbino', 4700, 41470, 0, 9999, 2],
  ['Castel delle Ripe', -4450, 35070, 0, 1283, 0], ['Casteldurante', -4450, 35070, 1284, 1635, 1], ['Urbania', -4450, 35070, 1636, 9999, 1],
  ['Cagli', 5820, 21580, 0, 1288, 1], ['Sant’Angelo Papale', 5820, 21580, 1289, 1292, 1], ['Cagli', 5820, 21580, 1293, 9999, 1],
  ['Cantiano', 4010, 13390, 0, 9999, 0], ['Frontone', 13000, 18170, 0, 9999, 0], ['Pergola', 20760, 23370, 1234, 9999, 1], ['Sassoferrato', 22640, 9190, 0, 9999, 1],
  ['Fabriano', 26440, -1890, 0, 9999, 2], ['Scheggia', 7180, 5550, 0, 9999, 0], ['Costacciaro', 10790, 660, 1250, 9999, 0], ['Sigillo', 13240, -2430, 0, 9999, 0],
  ['Fossato', 14830, -6440, 0, 1861, 0], ['Fossato di Vico', 14830, -6440, 1862, 9999, 0], ['Gualdo', 16720, -13450, 0, 1832, 1], ['Gualdo Tadino', 16720, -13450, 1833, 9999, 1],
  ['Nocera', 17060, -26600, 0, 9999, 1], ['Assisi', 3340, -31370, 0, 9999, 2], ['Perugia', -15180, -26920, 0, 9999, 2],
  ['Fratta', -19550, -5180, 0, 1862, 0], ['Umbertide', -19550, -5180, 1863, 9999, 0], ['Città di Castello', -27370, 11590, 0, 9999, 2]];

window.creaPaesi = function (TER, ZERO, trame) {
  const T3 = THREE, gruppo = new T3.Group(), fatti = [], L = window.TERRITORIO.orizzonte;
  const x1 = L.x0 + (L.nx - 1) * L.passo, y1 = L.y0 + (L.ny - 1) * L.passo;
  const caso = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const lin = h => new T3.Color(h).convertSRGBToLinear();
  const MURI = ['#d8c7a2', '#c9b48c', '#e3d6b8'].map(lin), TETTI = ['#a35a43', '#93503e'].map(lin), PIETRA = lin('#b9ab8e');
  /* le trame sono quelle di Gubbio (citta.js): metri coperti da una ripetizione, in largo e in alto */
  const METRI = { casa: [12.4, 6.2], pietra: [6, 6], tetto: [3.2, 3.2] }, NOMI = Object.keys(METRI);
  const LONTANO = 2500; /* metri: oltre, le sagome ingrandite; prima, il paese a grandezza vera */
  /* da vicino la foschia è quella di tutto il resto; da lontano una più leggera, perché quella del gioco cancella tutto oltre i 24 km */
  function materia(nome, velo, lontano) {
    const t = trame[nome], m = new T3.MeshLambertMaterial({ vertexColors: true, map: t.map, side: T3.DoubleSide });
    m.color.copy(t.color);
    if (lontano) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4; } /* a 20 km la profondità sbaglia di decine di metri */
    m.onBeforeCompile = h => { h.uniforms.uVelo = { value: velo }; h.fragmentShader = 'uniform float uVelo;\n' + h.fragmentShader.replace('#include <fog_fragment>',
      'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, mix(smoothstep(fogNear, fogFar, vFogDepth), uVelo, smoothstep(3000.0, 8000.0, vFogDepth)));'); };
    m.customProgramCacheKey = () => 'paese'; return m;
  }
  /* il paese in una delle due versioni: k = 1 a grandezza vera, 1.5 per la lontananza */
  function paese([, cx, cy, , , taglia], n, lontano) {
    const ingombri = [];
    const k = lontano ? 1.5 : 1, base = TER.terra(cx, cy) - ZERO;
    const parti = NOMI.map(() => ({ P: [], C: [], U: [] }));
    /* faccia con i vertici in giro; la trama corre in orizzontale lungo il primo lato e sale in verticale (sul tetto, lungo la falda) */
    function faccia(V, nome, col) {
      const g = parti[NOMI.indexOf(nome)], [mu, mv] = METRI[nome], a = V[0], u = V[1].map((v, i) => v - a[i]), lu = Math.hypot(u[0], u[2]) || 1;
      const uv = v => { const du = ((v[0] - a[0]) * u[0] + (v[2] - a[2]) * u[2]) / lu, dx = v[0] - a[0] - u[0] / lu * du, dz = v[2] - a[2] - u[2] / lu * du;
        return [du / mu, (nome === 'tetto' ? Math.hypot(dx, v[1] - a[1], dz) : v[1] - base) / mv]; };
      for (let i = 1; i < V.length - 1; i++) for (const v of [V[0], V[i], V[i + 1]]) { g.P.push(v[0] - cx, v[1] - base, v[2] + cy); g.C.push(col.r, col.g, col.b); g.U.push(...uv(v)); }
    }
    /* blocco: a, b lati in pianta, h altezza del muro, t altezza del tetto (a capanna; 0 = piano) */
    function blocco(x, y, a, b, h, giro, t, muro, nome, tetto) {
      const c = Math.cos(giro), s = Math.sin(giro), pianta = (i, j) => [x + c * i * a / 2 - s * j * b / 2, y + s * i * a / 2 + c * j * b / 2];
      /* sul pendio i muri scendono fino all'angolo più basso */
      const z = TER.terra(x, y) - ZERO, sotto = Math.min(z, ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => TER.terra(...pianta(i, j)) - ZERO)) - (lontano ? 4 : .5);
      ingombri.push([x, y, c, s, a / 2 + .2, b / 2 + .2]); /* centro, direzione, mezzi lati: per chi cammina */
      const p = (i, j, q) => { const [px, py] = pianta(i, j); return [px, q, -py]; };
      const B = [p(-1, -1, sotto), p(1, -1, sotto), p(1, 1, sotto), p(-1, 1, sotto)], A = [p(-1, -1, z + h), p(1, -1, z + h), p(1, 1, z + h), p(-1, 1, z + h)];
      for (let i = 0; i < 4; i++) faccia([B[i], B[(i + 1) % 4], A[(i + 1) % 4], A[i]], nome, muro);
      if (!t) return faccia(A, 'pietra', tetto);
      const r = p(-1, 0, z + h + t), q = p(1, 0, z + h + t);
      faccia([A[0], A[1], q, r], 'tetto', tetto); faccia([A[2], A[3], r, q], 'tetto', tetto); faccia([A[3], A[0], r], 'pietra', muro); faccia([A[1], A[2], q], 'pietra', muro);
    }
    const R = [85, 150, 240][taglia], quante = [45, 100, 180][taglia], messe = [];
    /* la rocca sta sul punto più alto lì accanto */
    let alto = [cx, cy, -1e9];
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = cx + i * R / 3, y = cy + j * R / 3, z = TER.terra(x, y); if (z > alto[2]) alto = [x, y, z]; }
    const [rx, ry] = alto, giro0 = caso(n, 5) * 3;
    /* le case: lontane almeno 13 m l'una dall'altra, e fuori dalla rocca e dal campanile */
    for (let i = 0; messe.length < quante && i < quante * 12; i++) {
      const a = caso(i, n) * 6.283, d = R * Math.sqrt(caso(i, n + 40)), x = cx + Math.cos(a) * d * 1.25, y = cy + Math.sin(a) * d * .8;
      if (Math.hypot(x - rx, y - ry) < 38 || Math.hypot(x - cx, y - cy) < 14 || messe.some(q => Math.hypot(q[0] - x, q[1] - y) < 13) || TER.viaVicina(x, y) < 9 /* le strade restano sgombre */) continue;
      messe.push([x, y]);
      blocco(x, y, k * (8 + 6 * caso(i, n + 2)), k * (6 + 2.5 * caso(i, n + 3)), k * (5 + 4.5 * caso(i, n + 4)), giro0 + caso(i, n + 6) * .5 + (i % 4 ? 0 : 1.57), k * 2.2, MURI[i % 3], 'casa', TETTI[i % 2]);
    }
    const attorno = (i, j) => [rx + (i * .955 - j * .296) * k, ry + (i * .296 + j * .955) * k];
    blocco(rx, ry, 30 * k, 20 * k, 9 * k, .3, 0, PIETRA, 'pietra', PIETRA);
    blocco(...attorno(8, 0), 9 * k, 9 * k, 21 * k, .3, 0, PIETRA, 'pietra', PIETRA);
    for (const [i, j] of [[-15, -10], [15, -10], [-15, 10]]) blocco(...attorno(i, j), 6 * k, 6 * k, 12 * k, .3, 0, PIETRA, 'pietra', PIETRA);
    blocco(cx, cy, 6 * k, 6 * k, 24 * k, .2, 6 * k, PIETRA, 'pietra', TETTI[0]); /* campanile */
    if (taglia === 2) blocco(cx + R * .4, cy - R * .2, 5 * k, 5 * k, 22 * k, .7, 5 * k, PIETRA, 'pietra', TETTI[1]);
    const g = new T3.BufferGeometry(), tutto = { P: [], C: [], U: [] };
    parti.forEach((q, i) => { g.addGroup(tutto.P.length / 3, q.P.length / 3, i); for (const c in tutto) tutto[c] = tutto[c].concat(q[c]); });
    g.setAttribute('position', new T3.Float32BufferAttribute(tutto.P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(tutto.C, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(tutto.U, 2));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const velo = Math.min(.72, .25 + Math.hypot(cx, cy) / 55000), m = new T3.Mesh(g, NOMI.map(nome => materia(nome, velo, lontano)));
    m.receiveShadow = !lontano; m.userData.ingombri = ingombri; return m;
  }
  /* oltre il rilievo dell'orizzonte non c'è terra su cui posarle */
  window.CITTA_VICINE.forEach((c, n) => {
    if (c[1] < L.x0 || c[1] > x1 || c[2] < L.y0 || c[2] > y1) return;
    const m = new T3.LOD(); m.position.set(c[1], TER.terra(c[1], c[2]) - ZERO, -c[2]); m.name = c[0];
    m.addLevel(paese(c, n + 1, false), 0); m.addLevel(paese(c, n + 1, true), LONTANO);
    gruppo.add(m); fatti.push({ m, dal: c[3], al: c[4], x: c[1], y: c[2], muri: m.levels[0].object.userData.ingombri });
  });
  /* dentro una casa, la rocca o il campanile di un paese che c'è nell'anno (le maglie stanno nel gruppo del terreno,
     che il gioco non conta fra le cose solide: gli ingombri si danno qui) */
  const ostacolo = (x, y) => fatti.some(f => f.m.visible && Math.abs(x - f.x) < 500 && Math.abs(y - f.y) < 500 &&
    f.muri.some(([cx, cy, c, s, a, b]) => Math.abs((x - cx) * c + (y - cy) * s) < a && Math.abs((y - cy) * c - (x - cx) * s) < b));
  return { gruppo, ostacolo, anno(a) { for (const f of fatti) f.m.visible = a >= f.dal && a <= f.al; } };
};
})();
