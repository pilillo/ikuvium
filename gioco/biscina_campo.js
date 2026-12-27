/* La notte del fuoco a Biscina: solo regole, nessuna grafica. Usa combattimento.js e armi.js; stessa forma di spedizione_campo.js,
   così la veduta della sortita la mostra senza saperne altro.
   Biscina.crea({ porta: { x, y, nx, ny }, pianta: [[x, y], ...], solidi: [pianta, ...], seme })
   La porta dà su un cortile chiuso da un'ala del castello: si entra da un solo varco, in diagonale (VARCO). Gli assalitori passano
   di lì, e chi difende lo può tenere. «solidi» sono i corpi in cui non si entra.
   Gli assalitori portano fascine contro l'unica porta e mandano uomini con la torcia ad accenderle. Si tiene fino all'alba.
   Chi difende a mano (il giocatore) disfa la catasta spenta e spegne quella accesa coi secchi presi alle botti.
   Assi del campo: "a" va dalla porta verso fuori, "l" di traverso. */
(function (G) {
'use strict';
const ALBA = 240, ACCENDE = 3, MAX = 14;
/* [a, l] dalla porta: a davanti, l di traverso */
const VARCO = [13, -8], FONTI = [[35, -11], [24, -31], [37, -29]];
const ONDE = [{ quando: 4, n: 6, da: 0 }, { quando: 26, n: 6, da: 1, grido: 'Altre fascine, dal varco!' }, { quando: 54, n: 6, da: 2, grido: 'Ne vengono ancora!' },
  { quando: 88, n: 7, da: 0, guardie: 3, grido: 'Stavolta con la scorta!' }, { quando: 125, n: 7, da: 1, guardie: 4, grido: 'Tenete il varco!' }, { quando: 165, n: 7, da: 2, guardie: 4, grido: 'L’ultima spinta!' }];
const TORCE = [{ quando: 40, da: 0 }, { quando: 82, da: 1 }, { quando: 128, da: 2 }, { quando: 172, da: 0 }, { quando: 205, da: 1 }];

function dentroP(P, x, y) { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; }
function bordo(P, x, y) { let m = 1e9, o = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))), qx = a[0] + ex * k, qy = a[1] + ey * k, d = Math.hypot(qx - x, qy - y); if (d < m) { m = d; o = [qx, qy]; } } return { d: m, q: o }; }

function crea({ porta, pianta, solidi = pianta ? [pianta] : [], seme = 1 }) {
  let s = seme % 2147483647 || 1;
  const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  { const l = Math.hypot(porta.nx, porta.ny) || 1; porta = { ...porta, nx: porta.nx / l, ny: porta.ny / l }; }
  const avanti = [porta.nx, porta.ny], lato = [avanti[1], -avanti[0]];
  const qui = (a, l) => ({ x: porta.x + avanti[0] * a + lato[0] * l, y: porta.y + avanti[1] * a + lato[1] * l });
  const ALLA_PORTA = Math.atan2(-avanti[0], -avanti[1]), FUORI = ALLA_PORTA + Math.PI;
  const lontano = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const catasta = qui(1.3, 0), botti = [qui(1.6, -7), qui(1.6, 7)], varco = qui(...VARCO), fonti = FONTI.map(f => qui(...f));
  const verso = (a, b) => Math.atan2(b.x - a.x, b.y - a.y);
  /* i posti dei nostri: due file di fanti a chiudere il varco, i balestrieri contro il muro accanto alla porta */
  const posto = { fanti: i => qui(9 - Math.floor(i / 5) * 1.3, -6 + (i % 5 - 2) * 1.4), balestrieri: i => qui(2.6, [-4, -5.5, 3.5, 5][i % 4]) };
  const inVarco = p => verso(p, varco);

  const uomini = [];
  const metti = (lat, tipo, gruppo, p, v) => uomini.push({ lato: lat, tipo, gruppo, ...p, verso: v, ordine: { tipo: 'tieni', posto: p, verso: v } });
  uomini.push({ lato: 0, tipo: 'fante', giocatore: true, gruppo: 'io', ...qui(5, -2), verso: inVarco(qui(5, -2)) });
  for (let i = 0; i < 10; i++) { const p = posto.fanti(i); metti(0, 'fante', 'fanti', p, inVarco(p)); }
  for (let i = 0; i < 4; i++) { const p = posto.balestrieri(i); metti(0, 'balestriere', 'balestrieri', p, inVarco(p)); }
  for (let i = 0; i < 8; i++) { const p = qui(20 + Math.floor(i / 4) * 1.4, -11 + (i % 4 - 1.5) * 2); metti(1, 'fante', 'fante', p, verso(p, varco)); }
  for (let i = 0; i < 3; i++) { const p = qui(25, -15 + (i - 1) * 3.5); metti(1, 'balestriere', 'balestriere', p, verso(p, varco)); }

  const L = G.Combattimento.crea({ uomini, seme }), U = L.uomini, P = U[0];
  P.salute = 6; P.coraggio = 9;
  for (const u of U) u.coraggio = u.lato ? caso(.7, .9) : .97;
  for (const u of U) if (u.lato) u.riflessi = caso(.3, 2);

  let integrita = 100, orologio = 0, fase = 'scontro', crollo = 0, esito = null, fascine = 0, fuoco = 0, arde = 0, mano = 0, secchio = false, onda = 0, torcia = 0, riposo = 0, avvisato = 0;
  const avvisi = [];
  const vale = u => u.stato !== 'caduto' && u.stato !== 'fugge';
  const gruppo = g => U.filter(u => u.lato === 0 && u.gruppo === g && vale(u));

  function nuovo(da, extra) {
    const f = fonti[da], p = { x: f.x + caso(-2, 2), y: f.y + caso(-2, 2) };
    const [u] = L.aggiungi([{ lato: 1, tipo: 'popolano', gruppo: 'fante', ...p, verso: ALLA_PORTA, giocatore: !!(extra.portatore || extra.torcia) }]);
    u.entra = false; u.coraggio = caso(.75, .92); u.riflessi = L.tempo + caso(0, 1.5); u.casa = p; if (extra.portatore || extra.torcia) u.salute = 3; u.passo = caso(.85, 1.15); Object.assign(u, extra); return u;
  }
  /* portatori e torce non si battono: il motore del combattimento li lascia stare (come il giocatore) e li si fa camminare qui */
  function cammina(u, dove, v, dt) {
    if (u.stato === 'colpito' || u.stato === 'para') return;
    /* si passa dal varco, all'andata e al ritorno */
    const serve = dove === catasta; if (u.entra !== serve && lontano(u, varco) < 2.2) u.entra = serve;
    const meta = u.entra !== serve ? varco : dove;
    const d = lontano(u, meta); if (d < .2) return;
    u.verso = Math.atan2(meta.x - u.x, meta.y - u.y); u.x += Math.sin(u.verso) * v * u.passo * dt; u.y += Math.cos(u.verso) * v * u.passo * dt; u.vel = v;
    if (u.stato !== 'avanza') { u.stato = 'avanza'; u.t = 0; u.mossa++; }
  }

  const ordini = { fanti: { tipo: 'tieni' }, balestrieri: { tipo: 'tieni' }, cavalieri: { tipo: 'tieni' } };
  function ordina(g, t, bersaglio) {
    const chi = gruppo(g); if (!chi.length || esito) return false;
    ordini[g] = { tipo: t, bersaglio };
    chi.forEach((u, i) => {
      u.bersaglio = null; u.scelta = 0;
      if (t === 'attacca') { u.ordine = { tipo: t, bersaglio }; u.riflessi = 0; return; }
      /* tieni: si torna a chiudere il varco (i balestrieri accanto alla porta) */
      const p = posto[g] ? posto[g](i) : { x: u.x, y: u.y };
      u.ordine = { tipo: 'tieni', verso: inVarco(p), posto: p };
    });
    return true;
  }

  function impegno() {
    const loro = U.filter(u => u.lato === 1 && u.tipo !== 'balestriere' && vale(u)); if (!loro.length) return 1;
    const nostri = U.filter(u => u.lato === 0 && vale(u));
    return loro.filter(e => nostri.some(u => lontano(u, e) < 4)).length / loro.length;
  }

  function assalto(dt) {
    while (onda < ONDE.length && orologio >= ONDE[onda].quando) { const o = ONDE[onda++];
      for (let i = 0; i < o.n; i++) nuovo(o.da, { portatore: true, carico: true });
      for (let i = 0; i < (o.guardie || 0); i++) { const u = nuovo(o.da, {}); u.ordine = { tipo: 'attacca', bersaglio: null }; }
      if (o.grido) avvisi.push(o.grido); }
    while (torcia < TORCE.length && orologio >= TORCE[torcia].quando) { const t = TORCE[torcia++]; nuovo(t.da, { torcia: true }); avvisi.push('Una torcia! Fermatelo prima che arrivi alla porta.'); }
    for (const u of U) {
      if (!vale(u) || u.lato !== 1) continue;
      if (u.portatore && u.giocatore) {
        cammina(u, u.carico ? catasta : u.casa, u.carico ? 2 : 2.8, dt);
        if (u.carico && lontano(u, catasta) < 1.8 && u.stato !== 'colpito') { u.carico = false; if (fascine < MAX) fascine++; if (fascine === ACCENDE + 2 && !avvisato++) avvisi.push('La catasta cresce contro la porta: disfala.'); }
        else if (!u.carico && lontano(u, u.casa) < 2) u.carico = true;
      }
      if (u.torcia && u.giocatore) {
        cammina(u, catasta, 2.3, dt);
        if (lontano(u, catasta) < 2 && u.stato !== 'colpito') {
          if (fascine >= ACCENDE && !fuoco) { fuoco = 1; arde = 0; avvisi.push('La catasta brucia! I secchi sono alle botti.'); }
          u.torcia = false; u.giocatore = false; u.ordine = { tipo: 'attacca', bersaglio: null };
        }
      }
    }
    /* le guardie vengono avanti quando qualcuno dei nostri si spinge fuori */
    for (const e of U) if (e.lato === 1 && !e.portatore && !e.torcia && e.tipo === 'fante' && vale(e) && e.ordine && e.ordine.tipo === 'tieni' && U.some(u => u.lato === 0 && vale(u) && lontano(u, e) < 10)) e.ordine = { tipo: 'attacca', bersaglio: null };
    /* il fuoco: rode la porta, e intanto consuma la catasta */
    if (fuoco) { integrita = Math.max(0, integrita - dt * fuoco * (.4 + .12 * fascine)); if ((arde += dt) > 9) { arde = 0; fascine = Math.max(0, fascine - 1); } if (!fascine) fuoco = 0; }
  }

  /* le mani del giocatore: ai secchi e alla catasta basta stargli accanto */
  function faccende(dt) {
    if (P.stato === 'caduto') return;
    if (fuoco && !secchio && botti.some(b => lontano(P, b) < 2.2)) { secchio = true; avvisi.push('Secchio pieno: alla porta!'); }
    if (secchio && fuoco && lontano(P, catasta) < 3) { secchio = false; fuoco = Math.max(0, fuoco - .5); if (!fuoco) avvisi.push('Il fuoco è spento.'); }
    const libero = !fuoco && fascine && lontano(P, catasta) < 3 && !U.some(e => e.lato === 1 && vale(e) && !e.portatore && lontano(e, P) < 3);
    mano = libero ? mano + dt : 0; if (mano > 1.4) { mano = 0; fascine--; }
  }

  const inMuro = (x, y) => solidi.some(Q => dentroP(Q, x, y)), muro = (x, y) => solidi.map(Q => bordo(Q, x, y)).reduce((a, b) => b.d < a.d ? b : a, { d: 1e9 });
  function fuoriDalle() { if (!solidi.length) return; for (const u of U) { if (u.stato === 'caduto') continue; const dentro = inMuro(u.x, u.y), b = muro(u.x, u.y), r = .6;
    if (!dentro && b.d >= r) continue; let dx = u.x - b.q[0], dy = u.y - b.q[1]; const l = Math.hypot(dx, dy) || 1; if (dentro) { dx = -dx; dy = -dy; } u.x = b.q[0] + dx / l * r; u.y = b.q[1] + dy / l * r; } }

  function muovi(dx, dy) {
    const libero = (x, y) => Math.hypot(x - porta.x, y - porta.y) < 60 && !inMuro(x, y) && muro(x, y).d >= .6 && !botti.some(b => Math.hypot(x - b.x, y - b.y) < .7);
    const nx = P.x + dx, ny = P.y + dy;
    if (libero(nx, ny)) { P.x = nx; P.y = ny; } else if (libero(nx, P.y)) P.x = nx; else if (libero(P.x, ny)) P.y = ny; else return false;
    return true;
  }
  const davanti = (e, apertura) => { const d = Math.atan2(e.x - P.x, e.y - P.y) - P.verso; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < apertura; };
  function aTiro(apertura = 2.3) { let b = null, m = 1e9; for (const e of U) if (e.lato === 1 && e.stato !== 'caduto') { const d = lontano(e, P); if (d < 2.5 && d < m && davanti(e, apertura)) { m = d; b = e; } } return b; }
  function colpisci() {
    if (P.stato === 'caduto' || riposo > 0) return null; riposo = .7; P.guardia = false;
    const b = aTiro(); if (!b) return 'a vuoto';
    P.verso = Math.atan2(b.x - P.x, b.y - P.y);
    if (b.stato !== 'attacca' && b.stato !== 'colpito' && !b.portatore && caso() < .25) { b.stato = 'para'; b.t = 0; b.mossa++; return 'parato'; }
    L.ferisci(b, 1, P); if (b.stato === 'caduto') return 'abbattuto';
    if (b.giocatore) { b.stato = 'colpito'; b.t = 0; b.mossa++; } return 'colpito';
  }

  function passo(dt) {
    orologio += dt; riposo = Math.max(0, riposo - dt);
    if (!esito && fase === 'scontro') { assalto(dt); faccende(dt); }
    L.passo(dt); fuoriDalle();
    if (fase === 'scontro' && (orologio >= ALBA || torcia >= TORCE.length && L.inPiedi(1) <= 7)) { fase = 'rotta'; crollo = orologio; fuoco = 0; for (const u of U) if (u.lato === 1) u.giocatore = false; L.rotta(1); ordina('fanti', 'tieni'); ordina('balestrieri', 'tieni'); }
    if (!esito) {
      const perche = P.stato === 'caduto' ? 'caduto' : integrita <= 0 ? 'porta' : null;
      if (perche) esito = { vinta: false, perche, dopo: orologio };
      else if (fase === 'rotta' && orologio - crollo > 7) esito = { vinta: true, dopo: orologio };
    }
  }

  return { passo, muovi, colpisci, aTiro, ordina, ordini, impegno, uomini: U, giocatore: P, tende: [], dardi: L.dardi, bestie: L.bestie, porta, pianta, centro: varco, avanti, lato, qui,
    mura: [], ariete: null, avvisi, sguardo: inVarco(P), varco, fonti, catasta, botti, colpiPorta: 0, uscita: 0,
    get fascine() { return fascine; }, get fuoco() { return fuoco; }, get secchio() { return secchio; }, get allAlba() { return Math.max(0, ALBA - orologio); },
    get fase() { return fase; }, get esito() { return esito; }, urto: null, get tempo() { return orologio; }, get riposo() { return riposo; }, get porta_integrita() { return integrita; },
    conta: () => { const c = (l, t) => U.filter(u => u.lato === l && u !== P && L.classe(u) === t && vale(u)).length;
      return { fanti: c(0, 'fante'), balestrieri: c(0, 'balestriere'), cavalieri: 0, loro: { fante: c(1, 'fante'), balestriere: c(1, 'balestriere'), cavaliere: 0 } }; } };
}
G.Biscina = { crea, ALBA };
})(typeof window !== 'undefined' ? window : globalThis);
