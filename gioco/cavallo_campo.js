/* Battaglia in campo aperto con il giocatore in sella, al comando: solo regole, nessuna grafica. Usa combattimento.js e armi.js.
   Cavallo.crea({ centro: { x, y }, verso, nostri: { fanti, balestrieri, cavalieri }, loro: { fante, balestriere, cavaliere }, seme, durata })
   Stessa forma di assedio_campo.js (così la veduta della sortita la mostra), più il cavallo del giocatore:
   guida(dt, marcia, sterzo, sprone) · cambia() lancia/spada · resta() abbassa la lancia · sella (stato)
   Assi del campo: "a" dal nostro lato verso il nemico, "l" di traverso (positivo a destra). */
(function (G) {
'use strict';
const PASSO = 1.8, TROTTO = 4, GALOPPO = 7.5, CARICA = 4.5 /* sopra questa andatura il colpo è una carica */, GIRO = 1.6 /* radianti al secondo, come in città */;

function crea({ centro, verso = 0, nostri = { fanti: 12, balestrieri: 4, cavalieri: 6 }, loro = { fante: 18, balestriere: 6, cavaliere: 5 }, seme = 1, durata = 420, ondate = null, fiume = null, notte = 0, salvo = -58, daSalvare = 6, convoglio = null }) {
  /* facoltativi, per le giornate che non si vincono sbaragliando il nemico:
     ondate = [{ quando, fante, balestriere, cavaliere }] arrivano di là; fiume = { a, largo, freno } dove si passa piano;
     notte = secondi dopo i quali si ripiega: la prova è riportare indietro (a < salvo) sé e almeno daSalvare uomini
     convoglio = { carri, da, a, passo, servono }: carri che vanno da a = da fino ad a = a; si vince se ne arrivano almeno «servono».
     Le ondate possono dire { a, lato, ai_carri: true }: quelli vanno ai carri invece che addosso ai soldati */
  let s = seme % 2147483647 || 1;
  const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const avanti = [Math.sin(verso), Math.cos(verso)], lato = [avanti[1], -avanti[0]];
  const qui = (a, l) => ({ x: centro.x + avanti[0] * a + lato[0] * l, y: centro.y + avanti[1] * a + lato[1] * l });
  const LORO = verso + Math.PI;
  const uomini = [{ lato: 0, tipo: 'cavaliere', giocatore: true, gruppo: 'io', ...qui(-34, 0), verso }];
  const metti = (lat, tipo, gruppo, a, l, v) => { const p = qui(a, l); uomini.push({ lato: lat, tipo, gruppo, ...p, verso: v, ordine: { tipo: 'tieni', posto: p, verso: v } }); };
  for (let i = 0; i < nostri.fanti; i++) metti(0, 'fante', 'fanti', -16 - Math.floor(i / 8) * 1.4, (i % 8 - 3.5) * 1.3 - 6, verso);
  for (let i = 0; i < nostri.balestrieri; i++) metti(0, 'balestriere', 'balestrieri', -20, (i - (nostri.balestrieri - 1) / 2) * 3 + 8, verso);
  for (let i = 0; i < nostri.cavalieri; i++) metti(0, 'cavaliere', 'cavalieri', -37 - Math.floor(i / 6) * 4, (i % 6 - 2.5) * 2.8, verso);
  const perRiga = Math.ceil(loro.fante / 2);
  for (let i = 0; i < loro.fante; i++) metti(1, 'fante', 'fante', 14 + Math.floor(i / perRiga) * 1.4, (i % perRiga - (perRiga - 1) / 2) * 1.25, LORO);
  for (let i = 0; i < loro.balestriere; i++) metti(1, 'balestriere', 'balestriere', 20, (i - (loro.balestriere - 1) / 2) * 3.2, LORO);
  for (let i = 0; i < loro.cavaliere; i++) metti(1, 'cavaliere', 'cavaliere', 30, 26 + i * 2.8, LORO);

  const L = G.Combattimento.crea({ uomini, seme }), U = L.uomini, P = U[0];
  P.salute = 6; P.cavallo = ondate ? 10 : 8; /* nelle giornate lunghe un destriero coperto */ P.coraggio = 9; P.rotta = verso; P.arma = G.ARMI.lancia;
  for (const u of U) u.coraggio = u.lato ? caso(.55, .8) : .97;
  for (const u of U) if (u.lato) u.riflessi = caso(.3, 1.5);

  const carri = convoglio ? Array.from({ length: convoglio.carri }, (_, i) => ({ a: convoglio.da - i * 7, ...qui(convoglio.da - i * 7, 0), salute: 10, vivo: true, arrivato: false, fermo: false })) : [];
  function viaggiano(dt) {
    for (const c of carri) { if (!c.vivo || c.arrivato) continue;
      const addosso = U.filter(e => e.lato === 1 && vale(e) && Math.hypot(e.x - c.x, e.y - c.y) < 4).length, davanti = carri.some(o => o !== c && !o.arrivato && o.vivo && o.a > c.a && o.a - c.a < 6);
      c.fermo = addosso > 0 || davanti; /* coi nemici addosso i buoi si piantano */
      if (addosso) { c.salute -= Math.min(3, addosso) * .28 * dt; if (c.salute <= 0) { c.salute = 0; c.vivo = false; avvisi.push('Un carro è perduto!'); } }
      else if (!davanti) c.a += convoglio.passo * dt;
      Object.assign(c, qui(c.a, 0));
      if (c.a >= convoglio.a) { c.arrivato = true; avvisi.push('Un carro è dentro!'); } }
    /* la scorta cammina coi carri, chi ai fianchi; chi ha avuto ordine di attaccare fa la sua strada */
    const vivi = carri.filter(c => c.vivo && !c.arrivato);
    for (const g of ['fanti', 'balestrieri']) if (ordini[g].tipo === 'tieni') gruppo(g).forEach((u, i) => { const c = vivi[(i >> 1) % (vivi.length || 1)]; if (!c) return; const k = Math.floor(i / 2 / (vivi.length || 1)), fianco = (i % 2 ? 1 : -1) * (g === 'fanti' ? 2.8 : 1.7);
      const o = u.ordine || (u.ordine = { tipo: 'tieni' }); o.tipo = 'tieni'; o.verso = i % 2 ? verso + Math.PI / 2 : verso - Math.PI / 2; o.posto = qui(c.a + (g === 'fanti' ? 1.5 : -1.5) - k * 1.6, fianco); });
    /* i predoni puntano al carro più vicino */
    for (const u of U) if (u.lato === 1 && u.aiCarri && vale(u)) { let c = null, m = 1e9; for (const q of vivi) { const d = Math.hypot(q.x - u.x, q.y - u.y); if (d < m) { m = d; c = q; } }
      if (!c) continue; const l = (u.id % 2 ? 1 : -1) * 1.8, o = u.ordine || (u.ordine = { tipo: 'tieni' }); o.tipo = 'tieni'; o.posto = qui(c.a + (u.id % 3 - 1) * 1.2, l); o.verso = verso + (l > 0 ? -Math.PI / 2 : Math.PI / 2); }
  }
  const sella = { voglia: 0, lancia: true, arma: 'lancia', inResta: 0, riposo: 0, urti: 0 };
  let iniziali = U.filter(u => u.lato === 1).length || 1, prossima = 0;
  const vale = u => u.stato !== 'caduto' && u.stato !== 'fugge';
  const gruppo = g => U.filter(u => u.lato === 0 && u.gruppo === g && vale(u));
  const avvisi = [];
  let orologio = 0, fase = 'scontro', crollo = 0, esito = null, mosso = false, cavLoro = false;
  const ordini = { fanti: { tipo: 'tieni' }, balestrieri: { tipo: 'tieni' }, cavalieri: { tipo: 'tieni' } };

  function ordina(g, t, bersaglio) {
    const chi = gruppo(g); if (!chi.length || esito || fase === 'ritirata' && g !== 'cavalieri') return false;
    ordini[g] = { tipo: t, bersaglio };
    const cx = chi.reduce((a, u) => a + u.x, 0) / chi.length, cy = chi.reduce((a, u) => a + u.y, 0) / chi.length;
    chi.forEach((u, i) => { u.bersaglio = null; u.scelta = 0;
      if (t === 'attacca') { u.ordine = { tipo: t, bersaglio }; u.riflessi = 0; if (u.montato) u.fase = 'carica'; return; }
      if (u.montato) { u.ordine = { tipo: 'tieni' }; return; } /* i cavalieri: «con me», il posto lo dà seguito() */
      const riga = Math.ceil(chi.length / 2), k = i % riga - (riga - 1) / 2, r = Math.floor(i / riga), largo = g === 'balestrieri' ? 2.4 : 1.25;
      u.ordine = { tipo: 'tieni', verso, posto: { x: cx + lato[0] * k * largo - avanti[0] * r * 1.3, y: cy + lato[1] * k * largo - avanti[1] * r * 1.3 } };
    });
    return true;
  }
  /* i cavalieri «con me» stanno a scaglione dietro il capitano, alla sua andatura */
  function seguito() {
    if (ordini.cavalieri.tipo !== 'tieni') return;
    const h = P.rotta, a = [Math.sin(h), Math.cos(h)], d = [a[1], -a[0]];
    gruppo('cavalieri').forEach((u, i) => { if (!u.montato) return; const fianco = (i % 2 ? 1 : -1) * (2.6 + Math.floor(i / 2) * 2.4), dietro = 2.5 + Math.floor(i / 2) * 1.2;
      const o = u.ordine || (u.ordine = { tipo: 'tieni' }); o.tipo = 'tieni'; o.verso = h; o.posto = { x: P.x + d[0] * fianco - a[0] * dietro, y: P.y + d[1] * fianco - a[1] * dietro }; o.voglia = P.montato ? P.vel : 2; });
  }

  /* ---------- il cavallo del giocatore ---------- */
  function guida(dt, marcia, sterzo, sprone) {
    if (!P.montato || P.stato === 'caduto') return;
    const massimo = sprone ? GALOPPO : TROTTO; /* come in città: W al trotto, con Maiusc al galoppo */
    /* come per le strade della città: si va finché si tiene W, lasciato il tasto ci si ferma, con S si indietreggia al passo */
    sella.voglia = marcia > 0 ? Math.min(massimo, Math.max(0, sella.voglia) + (sprone ? 8 : 7) * dt) : marcia < 0 ? -PASSO : 0;
    P.vel += Math.max(-7 * dt, Math.min((sprone ? 4.2 : 4.6) * dt, sella.voglia - P.vel));
    P.rotta += sterzo * GIRO * dt;
    let x = P.x + Math.sin(P.rotta) * P.vel * dt, y = P.y + Math.cos(P.rotta) * P.vel * dt;
    const r = Math.hypot(x - centro.x, y - centro.y), largo = convoglio ? 130 : 90; if (r > largo) { /* al limite del campo non ci si pianta: si segue il bordo */ x = centro.x + (x - centro.x) * largo / r; y = centro.y + (y - centro.y) * largo / r; if (!avvisi.length) avvisi.push('Qui finisce il campo.'); }
    P.x = x; P.y = y; if (P.vel < 3) P.sfidati.clear();
  }
  /* a piedi, dopo la caduta */
  function muovi(dx, dy) { if (P.montato || P.stordito > 0) return false; const x = P.x + dx, y = P.y + dy; if (Math.hypot(x - centro.x, y - centro.y) > (convoglio ? 130 : 90)) return false; P.x = x; P.y = y; return true; }

  const angolo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const scarto = (e, da) => Math.abs(angolo(da, Math.atan2(e.x - P.x, e.y - P.y)));
  const piu_vicino = (portata, da, apertura) => { let b = null, m = portata; for (const e of U) if (e.lato === 1 && e.stato !== 'caduto') { const d = Math.hypot(e.x - P.x, e.y - P.y) - (e.montato ? .7 : 0); if (d < m && scarto(e, da) < apertura) { m = d; b = e; } } return b; };
  const conLancia = () => P.montato && sella.arma === 'lancia' && sella.lancia;
  const aTiro = () => conLancia() ? piu_vicino(3.1, P.verso, .5) : piu_vicino(P.montato ? 2.9 : 2.4, P.verso, P.montato ? 1.9 : 1.3);
  function cambia() { if (!sella.lancia || !P.montato) return false; sella.arma = sella.arma === 'lancia' ? 'spada' : 'lancia'; sella.inResta = 0; return sella.arma; }
  function spezza() { sella.lancia = false; sella.arma = 'spada'; sella.inResta = 0; avvisi.push('La lancia si spezza: metti mano alla spada.'); }
  /* il colpo del giocatore: restituisce che cosa è successo */
  function colpisci() {
    if (P.stato === 'caduto' || P.stordito > 0 || sella.riposo > 0) return null; P.guardia = false;
    if (conLancia() && P.vel > CARICA) { sella.inResta = Infinity; return 'in resta'; } /* al galoppo si abbassa la lancia: il colpo parte all'urto */
    sella.riposo = conLancia() ? .8 : .45;
    const b = aTiro(); if (!b) return 'a vuoto';
    if (!b.montato && b.stato !== 'attacca' && b.stato !== 'colpito' && b.stato !== 'fugge' && caso() < .2) { b.stato = 'para'; b.t = 0; b.mossa++; return 'parato'; }
    L.ferisci(b, P.montato && P.vel > CARICA ? 2 : 1, P); return b.stato === 'caduto' ? 'abbattuto' : 'colpito';
  }
  /* il nemico più vicino nel corridoio davanti al cavallo: tanto lungo, tanto largo per parte */
  function davanti(lungo, largo) { const sx = Math.sin(P.rotta), sy = Math.cos(P.rotta); let b = null, m = lungo; for (const e of U) { if (e.lato !== 1 || e.stato === 'caduto') continue;
      const dx = e.x - P.x, dy = e.y - P.y, a = dx * sx + dy * sy, l = Math.abs(dx * sy - dy * sx) - (e.montato ? .5 : 0); if (a > 0 && a < m && l < largo) { m = a; b = e; } } return b; }
  /* il cavallo lanciato travolge i fanti che ha davanti: ognuno una volta per carica */
  const travolti = new Set();
  function travolge() { if (!P.montato || P.vel <= CARICA) { travolti.clear(); return; }
    for (const e of U) if (e.lato === 1 && !e.montato && vale(e) && !travolti.has(e) && Math.hypot(e.x - P.x - Math.sin(P.rotta) * .7, e.y - P.y - Math.cos(P.rotta) * .7) < 1.15) { travolti.add(e); L.ferisci(e, 1, P); P.vel *= .92; if (e.stato === 'caduto') avvisi.push('Travolto!'); } }
  function urtoLancia() {
    /* al galoppo la lancia si abbassa da sé: niente tasto da premere nel momento buono (parando resta alta) */
    if (!(sella.inResta > 0)) { if (conLancia() && P.vel > CARICA && !(sella.riposo > 0) && !(P.stordito > 0) && !P.guardia) sella.inResta = Infinity; else return; }
    if (!conLancia() || P.vel <= CARICA - .5) { sella.inResta = 0; return; } /* sotto il galoppo la punta si rialza */
    const b = davanti(3.8, 1.25); if (!b) return;
    sella.inResta = 0; sella.riposo = 1; sella.urti++;
    L.ferisci(b, 3, P); P.vel *= .85;
    avvisi.push(b.stato === 'caduto' ? 'Di lancia: a terra!' : 'Colpito di lancia!');
    if (caso() < (b.montato ? .3 : .1)) spezza();
  }

  function impegno() {
    const f = U.filter(u => u.lato === 1 && u.tipo === 'fante' && vale(u)); if (!f.length) return 1;
    const n = U.filter(u => u.lato === 0 && !u.montato && vale(u));
    return f.filter(e => n.some(u => Math.hypot(u.x - e.x, u.y - e.y) < 4)).length / f.length;
  }
  const lungoA = u => (u.x - centro.x) * avanti[0] + (u.y - centro.y) * avanti[1];
  function arrivo() {
    while (ondate && prossima < ondate.length && orologio >= ondate[prossima].quando) { const o = ondate[prossima++], nuovi = [];
      for (const [tipo, n, a, passo] of [['fante', o.fante || 0, 30, 1.3], ['balestriere', o.balestriere || 0, 36, 3], ['cavaliere', o.cavaliere || 0, 42, 2.8]])
        for (let i = 0; i < n; i++) nuovi.push({ lato: 1, tipo, gruppo: tipo, ...qui((o.a ?? a) + Math.floor(i / 9) * 1.6, (o.lato || 0) + (i % 9 - Math.min(n, 9) / 2) * passo), verso: LORO, ordine: { tipo: 'attacca', bersaglio: null } });
      for (const u of L.aggiungi(nuovi)) { u.aiCarri = !!o.ai_carri && u.tipo === 'fante'; u.coraggio = caso(.66, .88); u.riflessi = L.tempo + caso(0, 1.5); if (u.montato) u.fase = 'carica'; }
      iniziali += nuovi.length; if (o.grido) avvisi.push(o.grido); }
  }
  /* nell'acqua si va piano, a piedi e a cavallo */
  function guado() { if (!fiume) return; for (const u of U) { if (u.stato === 'caduto') continue;
      if (u.wx !== undefined && Math.abs(lungoA(u) - fiume.a) < fiume.largo / 2) { u.x = u.wx + (u.x - u.wx) * fiume.freno; u.y = u.wy + (u.y - u.wy) * fiume.freno; if (u.vel > 3.5) u.vel = 3.5; }
      u.wx = u.x; u.wy = u.y; } }
  function ripiega() {
    fase = 'ritirata'; avvisi.push('Fa buio: il conte ordina di ripiegare. Riporta indietro i tuoi!');
    for (const g of ['fanti', 'balestrieri']) gruppo(g).forEach((u, i) => { u.bersaglio = null; u.ordine = { tipo: 'tieni', verso: LORO, posto: qui(salvo - 8 - Math.floor(i / 6) * 1.5, (i % 6 - 2.5) * 1.6 + (g === 'fanti' ? -7 : 7)) }; });
    ordini.fanti = ordini.balestrieri = { tipo: 'tieni' }; ordini.cavalieri = { tipo: 'tieni' };
  }
  function nemico() {
    if (ondate) return;
    if (!mosse_ && (orologio > 45 || U.some(e => e.lato === 1 && e.tipo === 'fante' && vale(e) && U.some(u => u.lato === 0 && !u.montato && vale(u) && Math.hypot(u.x - e.x, u.y - e.y) < 11)))) {
      mosse_ = true; for (const u of U) if (u.lato === 1 && u.tipo === 'fante' && vale(u)) u.ordine = { tipo: 'attacca', bersaglio: null };
    }
    if (!cavLoro && (orologio > 30 && mosse_ || orologio > 70)) { cavLoro = true; avvisi.push('I loro cavalieri si muovono, sulla destra!'); for (const u of U) if (u.lato === 1 && u.montato) { u.ordine = { tipo: 'attacca', bersaglio: null }; u.fase = 'carica'; } }
  }
  let mosse_ = false;

  function passo(dt) {
    orologio += dt; sella.riposo = Math.max(0, sella.riposo - dt); sella.inResta = Math.max(0, sella.inResta - dt);
    if (!esito && fase === 'scontro') { arrivo(); nemico(); if (convoglio) viaggiano(dt); }
    if (!esito && fase !== 'rotta') { seguito(); urtoLancia(); travolge(); }
    if (!P.montato) { sella.voglia = 0; sella.lancia = false; sella.arma = 'spada'; if (P.stordito <= 0) P.vel = 0; }
    L.passo(dt); guado();
    if (notte && fase === 'scontro' && (orologio > notte || prossima === ondate.length && orologio > ondate[prossima - 1].quando + 20 && L.inPiedi(1) <= iniziali * .2)) ripiega();
    if (!notte && !convoglio && fase === 'scontro') {
      const persi = 1 - L.inPiedi(1) / iniziali;
      if (persi >= .65) { fase = 'rotta'; crollo = orologio; L.rotta(1); for (const g of ['fanti', 'cavalieri']) ordina(g, 'attacca', null); }
    }
    if (!esito) {
      const nostri = gruppo('fanti').length + gruppo('cavalieri').length + gruppo('balestrieri').length;
      const perche = P.stato === 'caduto' ? 'caduto' : nostri < (notte ? daSalvare : 4) ? 'uomini' : orologio > durata ? 'tempo' : null;
      if (convoglio) { const dentro = carri.filter(c => c.arrivato).length, inVia = carri.filter(c => c.vivo && !c.arrivato).length;
        if (dentro + inVia < convoglio.servono) esito = { vinta: false, perche: 'carri', dopo: orologio };
        else if (!inVia) esito = { vinta: true, dopo: orologio };
        else if (P.stato === 'caduto') esito = { vinta: false, perche: 'caduto', dopo: orologio };
        else if (orologio > durata) esito = { vinta: false, perche: 'tempo', dopo: orologio }; }
      else if (fase === 'ritirata') { if (lungoA(P) < salvo) esito = { vinta: true, dopo: orologio }; else if (perche) esito = { vinta: false, perche, dopo: orologio }; }
      else if (fase === 'rotta' && orologio - crollo > 7) esito = { vinta: true, dopo: orologio };
      else if (perche && fase === 'scontro') esito = { vinta: false, perche, dopo: orologio };
    }
  }
  return { tipo: 'campo', cavalloPieno: P.cavallo, passo, muovi, guida, cambia, colpisci, aTiro, ordina, ordini, impegno, sella, avvisi, uomini: U, giocatore: P, tende: [], bestie: L.bestie,
    porta: qui(14, 0), centro: { ...centro }, avanti, lato, qui, mura: [], urto: null, carri,
    get buio() { return notte ? Math.max(0, Math.min(1, (orologio - notte * .55) / (notte * .45))) : 0; }, lungoA, fiume,
    get dardi() { return L.dardi; }, get fase() { return fase; }, get esito() { return esito; }, get tempo() { return orologio; }, get riposo() { return sella.riposo; },
    conta: () => { const c = (l, t) => U.filter(u => u.lato === l && !u.giocatore && u.gruppo === t && vale(u)).length;
      return { fanti: c(0, 'fanti'), balestrieri: c(0, 'balestrieri'), cavalieri: c(0, 'cavalieri'), loro: { fante: c(1, 'fante'), balestriere: c(1, 'balestriere'), cavaliere: c(1, 'cavaliere') } }; } };
}
G.Cavallo = { crea, CARICA, PASSO, TROTTO, GALOPPO, GIRO };
})(typeof window !== 'undefined' ? window : globalThis);
