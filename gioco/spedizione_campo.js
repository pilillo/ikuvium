/* Le spedizioni ai castelli: solo regole, nessuna grafica. Usa combattimento.js e armi.js; stessa forma di assedio_campo.js,
   così la veduta della sortita le mostra senza saperne altro.
   Spedizione.crea({ tipo: 'soccorso' | 'assedio', porta: { x, y, nx, ny }, pianta: [[x, y], ...], seme })
   "soccorso": gli assalitori battono la porta del castello, si arriva alle loro spalle e vanno rotti prima che ceda.
   "assedio": il castello è ribelle; l'ariete va portato alla porta sotto il tiro dalle mura, la sortita va respinta.
   Assi del campo: "a" va dalla porta verso fuori, "l" di traverso. */
(function (G) {
'use strict';
const IMPEGNO = .35, DURATA = { soccorso: 300, assedio: 420 };

function dentroP(P, x, y) { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; }
/* il punto del bordo più vicino */
function bordo(P, x, y) { let m = 1e9, o = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))), qx = a[0] + ex * k, qy = a[1] + ey * k, d = Math.hypot(qx - x, qy - y); if (d < m) { m = d; o = [qx, qy]; } } return { d: m, q: o }; }

function crea({ tipo, porta, pianta, seme = 1 }) {
  let s = seme % 2147483647 || 1;
  const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  { const l = Math.hypot(porta.nx, porta.ny) || 1; porta = { ...porta, nx: porta.nx / l, ny: porta.ny / l }; }
  const assedio = tipo === 'assedio', avanti = [porta.nx, porta.ny], lato = [avanti[1], -avanti[0]];
  const qui = (a, l) => ({ x: porta.x + avanti[0] * a + lato[0] * l, y: porta.y + avanti[1] * a + lato[1] * l });
  const assi = u => [(u.x - porta.x) * avanti[0] + (u.y - porta.y) * avanti[1], (u.x - porta.x) * lato[0] + (u.y - porta.y) * lato[1]];
  const ALLA_PORTA = Math.atan2(-avanti[0], -avanti[1]), FUORI = ALLA_PORTA + Math.PI;

  const uomini = [];
  uomini.push({ lato: 0, tipo: 'fante', giocatore: true, gruppo: 'io', ...qui(assedio ? 40 : 54, 0), verso: ALLA_PORTA });
  const metti = (lat, tipo_, gruppo, a, l, verso, altro) => { const p = qui(a, l); uomini.push({ lato: lat, tipo: tipo_, gruppo, ...p, verso, ordine: { tipo: 'tieni', posto: p, verso }, ...altro }); };
  /* i nostri */
  const NOSTRI = assedio ? { fanti: 14, balestrieri: 8, cavalieri: 6 } : { fanti: 12, balestrieri: 6, cavalieri: 8 };
  for (let i = 0; i < NOSTRI.fanti; i++) assedio ? metti(0, 'fante', 'fanti', 30 + Math.floor(i / 7) * 1.4 + (i < 7 ? 0 : 2), (i % 7 - 3) * 1.3, ALLA_PORTA)
    : metti(0, 'fante', 'fanti', 50 + Math.floor(i / 6) * 1.3, (i % 6 - 2.5) * 1.3, ALLA_PORTA);
  for (let i = 0; i < NOSTRI.balestrieri; i++) metti(0, 'balestriere', 'balestrieri', assedio ? 34 : 57, (i - (NOSTRI.balestrieri - 1) / 2) * 3 + (assedio ? (i < 4 ? -8 : 8) : 0), ALLA_PORTA);
  const fiancoCav = assedio ? 30 : 34;
  for (let i = 0; i < NOSTRI.cavalieri; i++) metti(0, 'cavaliere', 'cavalieri', (assedio ? 36 : 34) + Math.floor(i / 4) * 4, fiancoCav + (i % 4) * 3, ALLA_PORTA);
  /* loro */
  if (!assedio) {
    for (let i = 0; i < 6; i++) metti(1, 'fante', 'fante', 1.6 + Math.floor(i / 3) * 1.1, (i % 3 - 1) * 1.1, ALLA_PORTA, { allaPorta: true });
    for (let i = 0; i < 20; i++) metti(1, 'fante', 'fante', 16 + Math.floor(i / 10) * 1.4, (i % 10 - 4.5) * 1.3, FUORI);
    for (let i = 0; i < 10; i++) metti(1, 'balestriere', 'balestriere', 11, (i - 4.5) * 2.6, FUORI);
  }
  const L = G.Combattimento.crea({ uomini, seme }), U = L.uomini, P = U[0];
  P.salute = 6; P.coraggio = 9;
  for (const u of U) u.coraggio = u.lato ? caso(.66, .86) : .97;
  for (const u of U) if (u.lato) u.riflessi = caso(.3, 2);
  U.forEach((u, i) => { u.allaPorta = !!uomini[i].allaPorta; });

  /* dall'alto: chi sta sulle mura non è nella mischia, tira e si ripara (solo nell'assedio) */
  const mura = assedio ? Array.from({ length: 8 }, (_, i) => { const l = (i - 3.5) * 1.55, p = qui(.7, l); return { id: 'm' + i, ...p, l, verso: FUORI, vivo: true, giu: 0, t: caso(2, 6), mossa: 0, stato: 'fermo' }; }) : [];
  const dardiMura = [];
  /* i palvesi: tavole dietro cui si ripara chi tira */
  const tende = assedio ? [-8, 8].flatMap(l => [-4.5, -1.5, 1.5, 4.5].map(k => ({ ...qui(32.6, l + k), r: .4, giro: FUORI, palvese: true })))
    : Array.from({ length: 10 }, (_, i) => ({ ...qui(30 + caso(-2, 3), -26 - (i % 5) * 6 - (i > 4 ? 3 : 0)), r: 1.7, scala: caso(.85, 1.15), giro: caso(0, 6.3) }));

  let integrita = 100, orologio = 0, fase = 'scontro', urtoFatto = null, crollo = 0, esito = null, avanzano = false, usciti = false, daUscire = 0, prossimo = 0, uscita = 0, colpoAriete = 0, colpiPorta = 0;
  const ariete = assedio ? { a: 27, colpo: 0, spinto: false } : null;
  const avvisi = [];
  const vale = u => u.stato !== 'caduto' && u.stato !== 'fugge';
  const gruppo = g => U.filter(u => u.lato === 0 && u.gruppo === g && vale(u));
  const loroIniziali = () => U.filter(u => u.lato === 1).length || 1;

  const ordini = { fanti: { tipo: 'tieni' }, balestrieri: { tipo: 'tieni' }, cavalieri: { tipo: 'tieni' } };
  function ordina(g, t, bersaglio) {
    const chi = gruppo(g); if (!chi.length || esito) return false;
    /* prima della sortita a terra non c'è nessuno: i cavalieri prendono l'ordine lo stesso e caricano quando i ribelli escono */
    if (assedio && !usciti && g === 'cavalieri' && t === 'attacca') { if (ordini[g].tipo !== t) avvisi.push('I cavalieri caricheranno appena i ribelli escono.'); ordini[g] = { tipo: t, bersaglio: 'fante' }; return true; }
    /* sulle mura non si arriva con la lancia né con la roncola: ai «balestrieri» nemici tirano solo i nostri balestrieri */
    const alle_mura = assedio && g === 'balestrieri' && t === 'attacca' && bersaglio === 'balestriere';
    if (assedio && t === 'attacca' && !alle_mura && !U.some(e => e.lato === 1 && vale(e))) return false;
    ordini[g] = { tipo: t, bersaglio };
    const cx = chi.reduce((a, u) => a + u.x, 0) / chi.length, cy = chi.reduce((a, u) => a + u.y, 0) / chi.length;
    chi.forEach((u, i) => {
      u.bersaglio = null; u.scelta = 0;
      if (t === 'attacca' && !alle_mura) { u.ordine = { tipo: t, bersaglio }; u.riflessi = 0; if (u.montato) u.fase = 'carica'; return; }
      const riga = Math.ceil(chi.length / 2), k = i % riga - (riga - 1) / 2, r = Math.floor(i / riga), passoFile = u.montato ? 2.6 : g === 'balestrieri' ? 2 : 1.25;
      u.ordine = { tipo: 'tieni', verso: ALLA_PORTA, posto: { x: cx + lato[0] * k * passoFile + avanti[0] * r * 1.3, y: cy + lato[1] * k * passoFile + avanti[1] * r * 1.3 } };
      /* alle mura si tira da più vicino, scoperti */
      if (alle_mura) u.ordine.posto = qui(22, (i - (chi.length - 1) / 2) * 2.4);
    });
    return true;
  }

  function impegno() {
    const loro = U.filter(u => u.lato === 1 && u.tipo === 'fante' && vale(u)); if (!loro.length) return 1;
    const nostri = U.filter(u => u.lato === 0 && !u.montato && vale(u));
    return loro.filter(e => nostri.some(u => Math.hypot(u.x - e.x, u.y - e.y) < 4)).length / loro.length;
  }
  function urto() {
    if (urtoFatto === 'travolti' || !gruppo('cavalieri').some(c => c.ordine && c.ordine.tipo === 'attacca' && U.some(e => e.lato === 1 && vale(e) && Math.hypot(e.x - c.x, e.y - c.y) < 7))) return;
    if (urtoFatto === 'lance' && orologio < crollo) return;
    const persi = 1 - L.inPiedi(1) / loroIniziali();
    urtoFatto = gruppo('fanti').length < 3 ? 'tardi' : impegno() >= IMPEGNO || persi >= .5 ? 'travolti' : 'lance';
    if (urtoFatto === 'travolti') crollo = orologio + 2.5;
    else if (urtoFatto === 'lance') { crollo = orologio + 20;
      for (const c of gruppo('cavalieri')) { if (!c.montato) continue; if (caso() < .6) { c.cavallo -= 2; L.ferisci(c, 2); } }
      ordina('cavalieri', 'tieni'); for (const c of gruppo('cavalieri')) { c.ordine.posto = qui(38 + caso(-3, 3), fiancoCav + caso(-6, 6)); c.ordine.verso = ALLA_PORTA; } }
  }

  /* ---------- soccorso: gli assalitori ---------- */
  function assalitori(dt) {
    let alla = 0;
    for (const u of U) if (u.lato === 1 && u.allaPorta && vale(u)) {
      const presso = U.some(v => v.lato === 0 && vale(v) && Math.hypot(v.x - u.x, v.y - u.y) < 7);
      if (presso && u.ordine && u.ordine.tipo === 'tieni') u.ordine = { tipo: 'attacca', bersaglio: null };
      else if (!presso && Math.hypot(u.x - porta.x, u.y - porta.y) < 3.5 && u.stato !== 'attacca' && u.stato !== 'colpito') alla++;
    }
    colpoAriete += dt; if (alla && colpoAriete > 1.6) { colpoAriete = 0; colpiPorta++; integrita = Math.max(0, integrita - alla * .18); }
    if (!avanzano && U.some(e => e.lato === 1 && !e.allaPorta && vale(e) && U.some(u => u.lato === 0 && vale(u) && !u.montato && Math.hypot(u.x - e.x, u.y - e.y) < 11))) {
      avanzano = true; for (const u of U) if (u.lato === 1 && !u.allaPorta && vale(u)) u.ordine = { tipo: 'attacca', bersaglio: null };
    }
  }

  /* ---------- assedio: ariete, tiri dalle mura, sortita ---------- */
  function scocca(da, a, volo, segno, danno) { const q = { x0: da.x, y0: da.y, x1: a.x + (segno ? 0 : caso(-2, 2)), y1: a.y + (segno ? 0 : caso(-2, 2)), t: 0, volo, su: segno ? a : null, danno, alto: da.alto }; dardiMura.push(q); return q; }
  function assediati(dt) {
    /* l'ariete: lo spingono i fanti che gli stanno addosso */
    const punta = qui(ariete.a, 0), spingono = gruppo('fanti').filter(u => !u.montato && Math.hypot(u.x - punta.x, u.y - punta.y) < 4.5).length + (Math.hypot(P.x - punta.x, P.y - punta.y) < 3.5 ? 1 : 0);
    ariete.spinto = spingono >= 4 && ariete.a > 2.2; ariete.colpo = Math.max(0, ariete.colpo - dt);
    if (ariete.spinto) ariete.a = Math.max(2.2, ariete.a - .75 * dt * Math.min(1, spingono / 7));
    colpoAriete += dt;
    if (ariete.a <= 2.25 && spingono >= 4 && integrita > 0 && !uscita && colpoAriete > 2.6) { colpoAriete = 0; ariete.colpo = .6; colpiPorta++; integrita = Math.max(0, integrita - 6 * Math.min(1, spingono / 7)); }
    /* chi ha l'ordine «tieni» tra i fanti resta con l'ariete, ai due fianchi */
    if (ordini.fanti.tipo === 'tieni') gruppo('fanti').forEach((u, i) => { const posto = qui(ariete.a + .4 + Math.floor(i / 2) * 1.1, i % 2 ? 1.5 : -1.5); u.ordine = { tipo: 'tieni', verso: ALLA_PORTA, posto }; });
    /* dalle mura tirano sui nostri: chi è all'ariete è coperto a metà dal suo tetto, chi sta dietro i palvesi quasi del tutto */
    for (const m of mura) {
      if (!m.vivo) continue; if (m.giu > 0) { m.giu -= dt; m.stato = 'fermo'; continue; }
      m.t -= dt; if (m.t > 0) continue; m.t = caso(2.2, 4.2);
      const tiro = U.filter(u => u.lato === 0 && vale(u) && Math.hypot(u.x - m.x, u.y - m.y) < 48); if (!tiro.length) continue;
      const b = tiro[Math.floor(caso() * tiro.length)], [a, l] = assi(b), coperto = b.gruppo === 'balestrieri' && a > 30 && a < 36 && Math.abs(Math.abs(l) - 8) < 6 ? .25 : b.gruppo === 'fanti' && Math.hypot(a - ariete.a, l) < 4 ? .45 : 1;
      m.mossa++; m.stato = 'tiro'; scocca({ ...m, alto: true }, b, Math.hypot(b.x - m.x, b.y - m.y) / 40, caso() < .48 * coperto * (b.scudo ? .7 : 1) * (b.giocatore && b.guardia ? .2 : 1), 1);
    }
    /* i nostri balestrieri tirano in alto */
    const scoperti = ordini.balestrieri.bersaglio === 'balestriere';
    for (const u of gruppo('balestrieri')) {
      u.su = (u.su ?? caso(1, 4)) - dt; if (u.su > 0 || u.stato === 'attacca' || u.stato === 'colpito') continue; u.su = scoperti ? caso(4, 6) : caso(7, 10);
      const chi = mura.filter(m => m.vivo && m.giu <= 0 && Math.hypot(m.x - u.x, m.y - u.y) < 40); if (!chi.length) continue;
      const m = chi[Math.floor(caso() * chi.length)], preso = caso() < (scoperti ? .2 : .07);
      scocca(u, m, Math.hypot(m.x - u.x, m.y - u.y) / 45, false, 0).su = null; dardiMura[dardiMura.length - 1].preso = preso ? m : null; dardiMura[dardiMura.length - 1].x1 = m.x; dardiMura[dardiMura.length - 1].y1 = m.y; dardiMura[dardiMura.length - 1].inAlto = true;
      if (caso() < .6) m.giu = caso(1.5, 3.5); /* il quadrello che passa vicino li fa abbassare */
    }
    for (let i = dardiMura.length - 1; i >= 0; i--) { const q = dardiMura[i]; q.t += dt; if (q.t < q.volo) continue;
      if (q.su && q.su.stato !== 'caduto') L.ferisci(q.su, q.danno); if (q.preso && q.preso.vivo) { q.preso.vivo = false; q.preso.stato = 'caduto'; q.preso.mossa++; } dardiMura.splice(i, 1); }
    /* la porta scricchiola: quelli di dentro escono */
    /* escono a due a due dal portone, che si spalanca e poi si richiude */
    if (!usciti && integrita <= 62) { usciti = true; daUscire = 21; prossimo = .6; uscita = 6; avvisi.push('Dalla porta escono i ribelli! Proteggi l’ariete.'); }
    uscita = Math.max(0, uscita - dt);
    if (daUscire > 0 && (prossimo -= dt) <= 0) { prossimo = .3;
      const nuovi = Array.from({ length: Math.min(2, daUscire) }, (_, i) => ({ lato: 1, tipo: 'fante', gruppo: 'fante', ...qui(.5, i ? 1.1 : -1.1), verso: FUORI, ordine: { tipo: 'attacca', bersaglio: null } })); daUscire -= nuovi.length;
      for (const u of L.aggiungi(nuovi)) { u.coraggio = caso(.72, .9); u.riflessi = L.tempo + caso(0, 1.5); }
      if (ordini.cavalieri.tipo === 'attacca') ordina('cavalieri', 'attacca', 'fante'); }
  }

  /* nessuno entra nel castello */
  function fuoriDalle() { if (!pianta) return; for (const u of U) { if (u.stato === 'caduto') continue; const dentro = dentroP(pianta, u.x, u.y), b = bordo(pianta, u.x, u.y), r = u.montato ? 1.2 : .8;
    if (!dentro && b.d >= r) continue; let dx = u.x - b.q[0], dy = u.y - b.q[1]; const l = Math.hypot(dx, dy) || 1; if (dentro) { dx = -dx; dy = -dy; } u.x = b.q[0] + dx / l * r; u.y = b.q[1] + dy / l * r; } }

  const t_ = lato;
  function muovi(dx, dy) {
    const libero = (x, y) => Math.hypot(x - porta.x, y - porta.y) < 90 && !(pianta && (dentroP(pianta, x, y) || bordo(pianta, x, y).d < .7)) && !tende.some(o => !o.palvese && Math.hypot(x - o.x, y - o.y) < o.r + .2);
    const nx = P.x + dx, ny = P.y + dy;
    if (libero(nx, ny)) { P.x = nx; P.y = ny; } else if (libero(nx, P.y)) P.x = nx; else if (libero(P.x, ny)) P.y = ny; else return false;
    return true;
  }
  let riposo = 0;
  const davanti = (e, apertura) => { const d = Math.atan2(e.x - P.x, e.y - P.y) - P.verso; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < apertura; };
  function aTiro(apertura = 2.3) { let b = null, m = 1e9; for (const e of U) if (e.lato === 1 && e.stato !== 'caduto') { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < (e.montato ? 3.2 : 2.5) && d < m && davanti(e, apertura)) { m = d; b = e; } } return b; }
  function colpisci() {
    if (P.stato === 'caduto' || riposo > 0) return null; riposo = .7; P.guardia = false;
    const b = aTiro(); if (!b) return 'a vuoto';
    P.verso = Math.atan2(b.x - P.x, b.y - P.y);
    if (b.stato !== 'attacca' && b.stato !== 'colpito' && caso() < .25) { b.stato = 'para'; b.t = 0; b.mossa++; return 'parato'; }
    L.ferisci(b, 1, P); return b.stato === 'caduto' ? 'abbattuto' : 'colpito';
  }

  function passo(dt) {
    orologio += dt; riposo = Math.max(0, riposo - dt);
    if (!esito && fase === 'scontro') assedio ? assediati(dt) : assalitori(dt);
    L.passo(dt); fuoriDalle(); if (fase === 'scontro') urto();
    if (fase === 'scontro') {
      const persi = 1 - L.inPiedi(1) / loroIniziali(), rotti = assedio ? integrita <= 0 && (!usciti || L.inPiedi(1) <= 6) : urtoFatto === 'travolti' && orologio >= crollo && persi >= .35 || persi >= .7;
      if (rotti) { fase = 'rotta'; crollo = orologio; L.rotta(1); for (const m of mura) if (m.vivo) { m.stato = 'fermo'; m.giu = 1e9; } dardiMura.length = 0; for (const g of ['fanti', 'balestrieri', 'cavalieri']) if (!assedio) ordina(g, 'attacca', null); else ordina(g, 'tieni'); }
    }
    if (!esito) {
      const perche = P.stato === 'caduto' ? 'caduto' : !assedio && integrita <= 0 ? 'porta' : !assedio && fase === 'scontro' && gruppo('fanti').length + gruppo('cavalieri').length + gruppo('balestrieri').length < 4 ? 'uomini' : assedio && fase === 'scontro' && integrita > 0 && gruppo('fanti').length < 4 ? 'ariete' : orologio > DURATA[tipo] ? 'tempo' : null;
      if (fase === 'rotta' && orologio - crollo > 7) esito = { vinta: true, dopo: orologio };
      else if (perche && fase === 'scontro') esito = { vinta: false, perche, dopo: orologio };
    }
  }

  const tuttiDardi = [];
  return { tipo, passo, muovi, colpisci, aTiro, ordina, ordini, impegno, uomini: U, giocatore: P, tende, bestie: L.bestie, porta, centro: qui(assedio ? 24 : 20, 0), avanti, lato, qui, mura, ariete, avvisi, get uscita() { return uscita; },
    get dardi() { tuttiDardi.length = 0; tuttiDardi.push(...L.dardi, ...dardiMura); return tuttiDardi; },
    get fase() { return fase; }, get esito() { return esito; }, get urto() { return urtoFatto; }, get tempo() { return orologio; }, get riposo() { return riposo; },
    get porta_integrita() { return integrita; }, get colpiPorta() { return colpiPorta; }, get sortiti() { return usciti; },
    conta: () => { const c = (l, t) => U.filter(u => u.lato === l && !u.giocatore && L.classe(u) === t && vale(u)).length;
      return { fanti: c(0, 'fante'), balestrieri: c(0, 'balestriere'), cavalieri: c(0, 'cavaliere'), loro: { fante: c(1, 'fante'), balestriere: c(1, 'balestriere') + mura.filter(m => m.vivo).length, cavaliere: c(1, 'cavaliere') } }; } };
}
G.Spedizione = { crea, IMPEGNO };
})(typeof window !== 'undefined' ? window : globalThis);
