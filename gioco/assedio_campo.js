/* La sortita al campo: solo logica, nessuna grafica. Usa combattimento.js e armi.js.
   Campo.crea({ porta: { x, y, nx, ny }, centro: { x, y }, monte: ±1, usciti: ['fante', ...], muri: [[[x,y], ...]], seme })
   Tre fasi: 'marcia' (dalla porta alle tende), 'scontro', 'rotta'. Gruppi di Gubbio: fanti (con i popolani), balestrieri, cavalieri sul monte.
   La carica dei cavalieri la ordina il giocatore: conta il momento, vedi urto(). */
(function (G) {
'use strict';
const NEMICI = { fante: 22, balestriere: 10, cavaliere: 6 }, CAVALIERI = 8;
/* dove sta l'accampamento: il terreno piano a sud-ovest della porta, non il pendio del monte davanti alle mura */
const POSTO = { x: -470, y: 180 };
const PASSO_MARCIA = 3, IMPEGNO = .35; /* quota di fanti nemici nella mischia perché la carica li travolga */

/* le tende: a file rade dietro e tra le schiere nemiche. Sempre le stesse, perché dalle mura si vede il campo che poi si attacca */
function tende(porta, centro) {
  let s = 11; const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const ax = centro.x - porta.x, ay = centro.y - porta.y, l = Math.hypot(ax, ay), avanti = [ax / l, ay / l], lato = [avanti[1], -avanti[0]], o = [];
  for (let i = 0; i < 22; i++) { const a = caso(-2, 4) + Math.floor(i / 8) * 9 + 2, b = (i % 8 - 3.5) * 8 + caso(-2, 2);
    o.push({ x: centro.x + avanti[0] * a + lato[0] * b, y: centro.y + avanti[1] * a + lato[1] * b, r: 1.7, scala: caso(.85, 1.2), giro: caso(0, 6.3) }); }
  return Object.assign(o, { avanti, lato });
}

function crea({ porta, centro, monte = 1, usciti, muri = [], seme = 1 }) {
  let s = seme % 2147483647 || 1;
  const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  { const l = Math.hypot(porta.nx, porta.ny) || 1; porta = { ...porta, nx: porta.nx / l, ny: porta.ny / l }; }
  /* assi del campo: "avanti" va dalla città al campo, "lato" gli sta di traverso */
  const ax = centro.x - porta.x, ay = centro.y - porta.y, lontano = Math.hypot(ax, ay), avanti = [ax / lontano, ay / lontano], lato = [avanti[1], -avanti[0]];
  const qui = (a, l) => ({ x: centro.x + avanti[0] * a + lato[0] * l, y: centro.y + avanti[1] * a + lato[1] * l });
  const AL_CAMPO = Math.atan2(avanti[0], avanti[1]), ALLA_CITTA = AL_CAMPO + Math.PI;

  const attendamento = tende(porta, centro);

  const uomini = [];
  /* il giocatore è il numero 0 */
  uomini.push({ lato: 0, tipo: 'fante', giocatore: true, gruppo: 'io', x: 0, y: 0 });
  const ordinati = [...usciti].sort((a, b) => (a === 'balestriere') - (b === 'balestriere'));
  for (const tipo of ordinati) uomini.push({ lato: 0, tipo, gruppo: tipo === 'balestriere' ? 'balestrieri' : 'fanti', x: 0, y: 0 });
  /* i cavalieri aspettano sul monte, di fianco */
  for (let i = 0; i < CAVALIERI; i++) { const p = qui(-14 + Math.floor(i / 4) * 4, monte * (62 + (i % 4) * 3)), v = Math.atan2(-lato[0] * monte, -lato[1] * monte);
    uomini.push({ lato: 0, tipo: 'cavaliere', gruppo: 'cavalieri', ...p, verso: v, nascosto: true, ordine: { tipo: 'tieni', posto: p, verso: v } }); }
  /* gli assalitori: una prima linea che si forma, e gli altri sorpresi tra le tende */
  const linea = { fante: 14, balestriere: 6 }, messi = {};
  for (const tipo of ['fante', 'balestriere', 'cavaliere']) for (let i = 0; i < NEMICI[tipo]; i++) {
    const inLinea = i < (linea[tipo] || 0); let p;
    if (inLinea) p = tipo === 'fante' ? qui(-12 + Math.floor(i / 7) * 1.4, (i % 7 - 3) * 1.3) : qui(-8, (i - 2.5) * 2.6);
    else if (tipo === 'cavaliere') p = qui(20 + caso(0, 4), (i - 2.5) * 5);
    else p = qui(caso(0, 18), caso(-26, 26));
    uomini.push({ lato: 1, tipo, gruppo: tipo, ...p, verso: inLinea ? ALLA_CITTA : caso(0, 6.3), sorpreso: !inLinea, ordine: inLinea ? { tipo: 'tieni', posto: p, verso: ALLA_CITTA } : null });
  }

  const L = G.Combattimento.crea({ uomini, seme, ostacoli: attendamento }), U = L.uomini, P = U[0];
  uomini.forEach((n, i) => { U[i].sorpreso = !!n.sorpreso; });
  P.salute = 6; P.coraggio = 9;
  for (const u of U) u.coraggio = u.lato ? caso(.62, .82) : .97;
  for (const u of U) if (u.lato) { u.riflessi = !u.sorpreso ? caso(.3, 2) : u.tipo === 'cavaliere' ? caso(12, 18) : caso(7, 18); if (u.sorpreso && u.tipo === 'fante') u.ordine = null; }

  /* ---------- la marcia ---------- */
  const t_ = [-porta.ny, porta.nx]; /* di traverso alla porta */
  const via = [[porta.x - porta.nx * 16, porta.y - porta.ny * 16], [porta.x, porta.y], [porta.x + porta.nx * 10, porta.y + porta.ny * 10], Object.values(qui(-44, 0))];
  const lun = [0]; for (let i = 1; i < via.length; i++) lun.push(lun[i - 1] + Math.hypot(via[i][0] - via[i - 1][0], via[i][1] - via[i - 1][1]));
  const sullaVia = q => { q = Math.max(0, Math.min(lun[lun.length - 1], q)); let i = 1; while (i < via.length - 1 && lun[i] < q) i++; const a = via[i - 1], b = via[i], l = lun[i] - lun[i - 1] || 1, k = (q - lun[i - 1]) / l; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, verso: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
  const colonna = U.filter(u => u.lato === 0 && !u.giocatore && u.tipo !== 'cavaliere');
  let testa = Math.min(15, colonna.length * .65 + 3), fase = 'marcia', orologio = 0, contatto = 0, urtoFatto = null, crollo = 0, esito = null, avanzano = false;
  function inColonna(u, i) { const q = sullaVia(testa - Math.floor(i / 2) * 1.2), k = i % 2 ? .6 : -.6; u.x = q.x + Math.cos(q.verso) * k; u.y = q.y - Math.sin(q.verso) * k; u.verso = q.verso; }
  colonna.forEach(inColonna);
  { const q = sullaVia(Math.max(1.5, testa - Math.ceil(colonna.length / 2) * 1.2 - 1.5)); P.x = q.x; P.y = q.y; P.verso = q.verso; }

  /* gli ordini di un gruppo: ('fanti', 'tieni') oppure ('balestrieri', 'attacca', 'cavaliere') */
  const gruppo = g => U.filter(u => u.lato === 0 && u.gruppo === g && u.stato !== 'caduto' && u.stato !== 'fugge');
  const ordini = { fanti: { tipo: 'tieni' }, balestrieri: { tipo: 'tieni' }, cavalieri: { tipo: 'tieni' } };
  function ordina(g, tipo, bersaglio) {
    if (fase === 'marcia' || fase === 'rotta' && tipo === 'tieni') return false;
    const chi = gruppo(g); if (!chi.length) return false;
    ordini[g] = { tipo, bersaglio };
    const cx = chi.reduce((a, u) => a + u.x, 0) / chi.length, cy = chi.reduce((a, u) => a + u.y, 0) / chi.length;
    chi.forEach((u, i) => {
      u.nascosto = false; u.bersaglio = null; u.scelta = 0;
      if (tipo === 'attacca') { u.ordine = { tipo, bersaglio }; u.riflessi = 0; if (u.montato) u.fase = 'carica'; return; }
      /* tieni: ci si serra lì dove si è, su due file rivolte al campo */
      const riga = Math.ceil(chi.length / 2), k = i % riga - (riga - 1) / 2, r = Math.floor(i / riga), passoFile = u.montato ? 2.6 : g === 'balestrieri' ? 2 : 1.25;
      u.ordine = { tipo, verso: AL_CAMPO, posto: { x: cx + lato[0] * k * passoFile - avanti[0] * r * 1.3, y: cy + lato[1] * k * passoFile - avanti[1] * r * 1.3 } };
    });
    return true;
  }
  function schiera() {
    fase = 'scontro'; contatto = 0;
    const f = gruppo('fanti'), b = gruppo('balestrieri');
    f.forEach((u, i) => { const riga = Math.min(8, f.length), k = i % riga - (Math.min(riga, f.length) - 1) / 2; u.ordine = { tipo: 'tieni', verso: AL_CAMPO, posto: qui(-36 - Math.floor(i / riga) * 1.3, k * 1.3) }; });
    b.forEach((u, i) => { u.ordine = { tipo: 'tieni', verso: AL_CAMPO, posto: qui(-39.5, (i - (b.length - 1) / 2) * 2) }; });
  }

  /* quanto i fanti nemici sono presi nella mischia: da lì dipende che cosa fa la carica */
  function impegno() {
    const loro = U.filter(u => u.lato === 1 && u.tipo === 'fante' && u.stato !== 'caduto' && u.stato !== 'fugge'); if (!loro.length) return 1;
    const nostri = U.filter(u => u.lato === 0 && !u.montato && u.stato !== 'caduto' && u.stato !== 'fugge');
    return loro.filter(e => nostri.some(u => Math.hypot(u.x - e.x, u.y - e.y) < 4)).length / loro.length;
  }
  const appiedati = () => U.filter(u => u.lato === 0 && u.tipo !== 'cavaliere' && u.stato !== 'caduto' && u.stato !== 'fugge').length;
  /* il primo cavaliere che arriva addosso decide: nemico impegnato = crolla; lance ancora libere = la carica si rompe; fanti perduti = nessuno tiene */
  function urto() {
    if (urtoFatto || !gruppo('cavalieri').some(c => c.ordine && c.ordine.tipo === 'attacca' && U.some(e => e.lato === 1 && e.stato !== 'caduto' && e.stato !== 'fugge' && Math.hypot(e.x - c.x, e.y - c.y) < 7))) return;
    const persi = 1 - L.inPiedi(1) / (NEMICI.fante + NEMICI.balestriere + NEMICI.cavaliere);
    urtoFatto = appiedati() < 4 ? 'tardi' : impegno() >= IMPEGNO || persi >= .5 ? 'travolti' : 'lance';
    if (urtoFatto === 'travolti') crollo = orologio + 2.5;
    else if (urtoFatto === 'lance') { /* i cavalli si infrangono: molti feriti, il resto ripiega sul monte; il campo si sveglia tutto */
      for (const c of gruppo('cavalieri')) { if (!c.montato) continue; if (caso() < .6) { c.cavallo -= 2; L.ferisci(c, 2); } }
      ordina('cavalieri', 'tieni'); for (const c of gruppo('cavalieri')) { c.ordine.posto = qui(-30, monte * 45 + caso(-6, 6)); c.ordine.verso = AL_CAMPO; }
      for (const u of U) if (u.lato === 1) { u.riflessi = Math.min(u.riflessi, L.tempo + caso(0, 1.5)); u.coraggio = .9; } }
  }

  /* il nemico: la linea aspetta serrata, poi viene avanti; i suoi cavalli cercano i balestrieri */
  function loro() {
    if (avanzano) return;
    const vicini = U.some(e => e.lato === 1 && !e.sorpreso && e.stato !== 'caduto' && U.some(u => u.lato === 0 && !u.nascosto && u.stato !== 'caduto' && Math.hypot(u.x - e.x, u.y - e.y) < 9));
    if (!(vicini || contatto > 16 || L.inPiedi(1) <= 34)) return;
    avanzano = true;
    for (const u of U) if (u.lato === 1) u.ordine = { tipo: 'attacca', bersaglio: u.tipo === 'cavaliere' ? 'balestriere' : null };
  }

  /* il giocatore si muove da qui: nel vano della porta si resta nel vano, fuori non si passano i muri né le tende */
  function muovi(dx, dy) {
    const nx = P.x + dx, ny = P.y + dy, a = (nx - porta.x) * porta.nx + (ny - porta.y) * porta.ny, l = (nx - porta.x) * t_[0] + (ny - porta.y) * t_[1];
    const prima = (P.x - porta.x) * porta.nx + (P.y - porta.y) * porta.ny;
    if (a < 7 && prima < 7 || Math.abs(l) <= 1.1 && a < 7 && a > -15) { /* il vano */
      const lc = Math.max(-1.1, Math.min(1.1, l)), ac = Math.max(-15, a); P.x = porta.x + porta.nx * ac + t_[0] * lc; P.y = porta.y + porta.ny * ac + t_[1] * lc; return true; }
    const libero = (x, y) => Math.hypot(x - centro.x, y - centro.y) < 120 + lontano * .5 &&
      !muri.some(m => m.some((b, i) => { if (!i) return false; const [ax, ay] = m[i - 1], ex = b[0] - ax, ey = b[1] - ay, k = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(ax + ex * k - x, ay + ey * k - y) < 1.6; })) &&
      !attendamento.some(o => Math.hypot(x - o.x, y - o.y) < o.r + .2);
    if (libero(nx, ny)) { P.x = nx; P.y = ny; } else if (libero(nx, P.y)) P.x = nx; else if (libero(P.x, ny)) P.y = ny; else return false;
    return true;
  }

  /* il colpo di roncola: il nemico più vicino davanti */
  let riposo = 0;
  const davanti = (e, apertura) => { const d = Math.atan2(e.x - P.x, e.y - P.y) - P.verso; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < apertura; };
  function aTiro(apertura = 2.3) { let b = null, m = 1e9; for (const e of U) if (e.lato === 1 && e.stato !== 'caduto') { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < (e.montato ? 3.2 : 2.5) && d < m && davanti(e, apertura)) { m = d; b = e; } } return b; }
  function colpisci() {
    if (P.stato === 'caduto' || riposo > 0) return null; riposo = .7; P.guardia = false;
    const b = aTiro(); if (!b) return 'a vuoto';
    P.verso = Math.atan2(b.x - P.x, b.y - P.y);
    if (b.stato !== 'attacca' && b.stato !== 'colpito' && !b.sorpreso && caso() < .25) { b.stato = 'para'; b.t = 0; b.mossa++; return 'parato'; }
    L.ferisci(b, 1, P); return b.stato === 'caduto' ? 'abbattuto' : 'colpito';
  }

  function passo(dt) {
    orologio += dt; riposo = Math.max(0, riposo - dt);
    if (fase === 'marcia') {
      const coda = colonna[colonna.length - 1] || P, indietro = Math.hypot(P.x - coda.x, P.y - coda.y) > 22 && (P.x - coda.x) * avanti[0] + (P.y - coda.y) * avanti[1] < 0;
      const vado = orologio > 1.8 && !indietro; if (vado) testa += PASSO_MARCIA * dt;
      colonna.forEach((u, i) => { inColonna(u, i); const n = vado ? 'avanza' : 'fermo'; if (u.stato !== n) { u.stato = n; u.t = 0; u.mossa++; } u.t += dt; u.vel = vado ? PASSO_MARCIA : 0; });
      if (testa >= lun[lun.length - 1] || Math.hypot(P.x - centro.x, P.y - centro.y) < 40) schiera();
      return;
    }
    contatto += dt; loro();
    for (const u of U) if (u.sorpreso && L.tempo >= u.riflessi) u.sorpreso = false;
    L.passo(dt); urto();
    if (fase === 'scontro' && (crollo && orologio >= crollo || 1 - L.inPiedi(1) / (NEMICI.fante + NEMICI.balestriere + NEMICI.cavaliere) >= .72)) { fase = 'rotta'; crollo = orologio; L.rotta(1); for (const g of ['fanti', 'balestrieri', 'cavalieri']) ordina(g, 'attacca', null); }
    if (!esito) {
      if (P.stato === 'caduto') esito = { vinta: false, dopo: orologio };
      else if (fase === 'rotta' && (orologio - crollo > 9 || !L.inPiedi(1))) esito = { vinta: true, dopo: orologio };
      else if (contatto > 240) esito = { vinta: false, dopo: orologio };
    }
  }

  return { passo, muovi, colpisci, aTiro, ordina, ordini, impegno, uomini: U, giocatore: P, tende: attendamento, dardi: L.dardi, bestie: L.bestie, porta, centro, avanti, lato,
    get fase() { return fase; }, get esito() { return esito; }, get urto() { return urtoFatto; }, get tempo() { return orologio; }, get riposo() { return riposo; },
    conta: () => { const c = (l, t) => U.filter(u => u.lato === l && !u.giocatore && L.classe(u) === t && u.stato !== 'caduto' && u.stato !== 'fugge').length;
      return { fanti: c(0, 'fante'), balestrieri: c(0, 'balestriere'), cavalieri: c(0, 'cavaliere'), loro: { fante: c(1, 'fante'), balestriere: c(1, 'balestriere'), cavaliere: c(1, 'cavaliere') } }; } };
}
G.Campo = { crea, IMPEGNO, POSTO, tende };
})(typeof window !== 'undefined' ? window : globalThis);
