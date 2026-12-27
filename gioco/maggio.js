/* Il 2 maggio 1380: il vescovo rientra con i cavalieri. Solo logica. Usa combattimento.js, strade.js e il luogo di rivolta.js.
   Documentato [D]: quel giorno il vescovo rientrò con cavalieri tedeschi del signore di Rimini e soffocò la rivolta. Tutto il resto è INVENZIONE NARRATIVA [I].
   Maggio.crea({ terreno, parte, seme }) ha la stessa forma di Rivolta.crea.
   'popolo': portare sei persone nel vicolo, dove i cavalli non passano, e poi fuggire. 'vescovo': arrivare a quattro case prima che i mercenari sfondino la porta.
   Come finisce la giornata non dipende dal giocatore: dipende chi si salva. */
(function (G) {
'use strict';
const POPOLO = 0, GUARDIA = 1, SALUTE = 8;
const IMBOCCO = { x: -1.7, y: 81.2 }, DENTRO = { x: 4.4, y: 87.7 }, CORTE = { x: -9, y: 103.5 }, USCITA = { x: -27, y: 115.5 }; /* il vicolo da via dei Consoli a via Galeotti */
const NASCOSTI = [[57, 1], [66, -1], [77, 1], [87, -1], [97, 1], [108, -1]]; /* metri dal palazzo, lato della via */
/* tempo = secondi che la porta regge; ferma = secondi per farsi obbedire, 0 = l'ordine non basta; da = quando cominciano */
const CASE = [{ s: 45, k: 1, tempo: 30, ferma: 3.5, uomini: 2 }, { s: 104, k: 1, tempo: 50, ferma: 0, uomini: 3 }, { s: 74, k: -1, tempo: 74, ferma: 5.5, uomini: 2 }, { s: 24, k: -1, tempo: 42, ferma: 0, uomini: 2, da: 44 }];
const T_ = { prima: 9, calma: [15, 19], annuncio: 4, galoppo: 7.6, limite: 185, fuga: 80 }, SEGUONO = 3;
const persona = (x, y) => ({ x, y });

function crea({ terreno: T, parte = 'popolo', seme = 1 }) {
  let sm = seme % 2147483647 || 1; const caso = (a = 0, b = 1) => a + (sm = sm * 16807 % 2147483647) / 2147483647 * (b - a);
  const mio = parte === 'popolo' ? POPOLO : GUARDIA, V = G.Rivolta.LUOGO.via, lungo = s => G.Rivolta.lungo(V, Math.max(0, s)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const punto = (s, d) => { const q = lungo(s); return { x: q.x - q.u[1] * d, y: q.y + q.u[0] * d }; };
  /* quanto è larga la via, a destra e a sinistra dell'asse, ogni due metri */
  const largo = []; for (let s = 0; s <= 144; s += 2) { const w = k => { let d = 0; while (d < 7) { const p = punto(s, (d + .25) * k); if (!T.libero(p.x, p.y)) break; d += .25; } return d; }; largo.push([w(-1), w(1)]); }
  /* dove si apre una traversa la misura entra nel vicolo: lì vale la larghezza dei muri accanto, sennò chi è già al riparo risulta in strada */
  const via = largo.map((w, i) => w.map((v, k) => { const m = Math.min(...largo.slice(Math.max(0, i - 3), i + 4).map(q => q[k])); return v > m + 2 ? m : v; }));
  const lati = s => via[Math.max(0, Math.min(via.length - 1, Math.round(s / 2)))];
  const alMuro = (s, k, stacco = .55) => punto(s, k * Math.max(0, lati(s)[k > 0 ? 1 : 0] - stacco));
  /* metri dal palazzo, e scarto dall'asse, di un punto della via */
  function sullaVia(p) { let m = 1e9, o = null, s0 = 0; for (let i = 1; i < V.length; i++) { const [ax, ay] = V[i - 1], [bx, by] = V[i], l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l, t = Math.max(0, Math.min(l, (p.x - ax) * ux + (p.y - ay) * uy)), dx = p.x - ax - ux * t, dy = p.y - ay - uy * t, d = Math.hypot(dx, dy); if (d < m) { m = d; o = { s: s0 + t, d: -dx * uy + dy * ux }; } s0 += l; } return o; }
  const nellaVia = p => { const q = sullaVia(p), w = lati(q.s); return q.d > -w[0] - .6 && q.d < w[1] + .6; };
  const verso = (a, b) => Math.atan2(b.x - a.x, b.y - a.y);

  const io = mio === POPOLO ? punto(40, 0) : punto(18, 0), qi = lungo(30).u, uomini = [{ lato: mio, tipo: 'fante', giocatore: true, gruppo: 'io', ...io, verso: Math.atan2(qi[0], qi[1]) }];
  /* le persone che non combattono si muovono da qui: per il combattimento sono «giocatori», cioè nessuno le comanda */
  if (mio === POPOLO) for (const [s, k] of NASCOSTI) uomini.push({ lato: POPOLO, tipo: 'popolano', giocatore: true, gruppo: 'civile', ...alMuro(s, k), verso: Math.atan2(-lungo(s).u[1] * -k, lungo(s).u[0] * -k) });
  else CASE.forEach((c, i) => { for (let n = 0; n < c.uomini; n++) { const j = (n - (c.uomini - 1) / 2) * 1.3; const p = alMuro(c.s + j, c.k, .95), q = lungo(c.s).u; uomini.push({ lato: POPOLO, tipo: 'fante', giocatore: true, gruppo: 'casa' + i, ...p, verso: Math.atan2(-q[1] * c.k, q[0] * c.k) }); } });
  const L = G.Combattimento.crea({ uomini, seme, terreno: T, uscite: { 0: punto(143, 0), 1: punto(2, 0) } }), P = L.uomini[0];
  P.salute = SALUTE; const gente = L.uomini.filter(u => u.gruppo === 'civile'); gente.forEach(u => { u.nascosto = true; u.cosa = 'nascosto'; u.salute = 2; });
  const stato = (u, n) => { if (u.stato !== n) { u.stato = n; u.t = 0; u.mossa++; } };
  const case_ = mio === GUARDIA ? CASE.map((c, i) => ({ ...c, i, porta: alMuro(c.s, c.k, .2), davanti: alMuro(c.s, c.k, 1.6), uomini: L.uomini.filter(u => u.gruppo === 'casa' + i), regge: 1, parola: 0, esito: null, lite: false })) : [];
  for (const u of L.uomini) if (/^casa/.test(u.gruppo)) { u.colori = { scudo: '#5a5a52', veste: '#8d8a78' }; u.nascosto = true; }

  let orologio = 0, fase = mio === POPOLO ? 'raccolta' : 'case', daFase = 0, esito = null, riposo = 0, lavora = false, fermo = 0, prossima = T_.prima, annunciata = false, numero = 0, idCav = 1000; const cavalieri = [], notizie = [], conti = { salvi: 0, presi: 0, case: 0, perse: 0, abbattuti: 0 };

  /* ---------- la cavalleria: percorre la via da un capo all'altro, e si allarga su chi vede ---------- */
  const NOTA = 2.3; /* chi sta fermo contro il muro lo si nota solo da qui */
  function passata() { numero++; annunciata = false; const giu = numero % 2 === 1, quanti = numero < 5 ? 2 : 3;
    for (let i = 0; i < quanti; i++) { const c = { id: idCav++, lato: GUARDIA, tipo: 'cavaliere', montato: true, stato: 'corsa', t: 0, mossa: 0, vel: T_.galoppo, giu, s: (giu ? 1 : 142) - (giu ? 1 : -1) * i * 5.5, d: i % 2 ? .7 : -.7, corsia: i % 2 ? .7 : -.7, colpiti: new Set(), colpo: 0, spavento: 0, arma: {} }; mettiCav(c, 0); cavalieri.push(c); } }
  function mettiCav(c, vd) { const p = punto(c.s, c.d), u = lungo(c.s).u, k = c.giu ? 1 : -1; c.x = p.x; c.y = p.y; c.verso = Math.atan2(u[0] * k - u[1] * vd * .12, u[1] * k + u[0] * vd * .12); }
  const inVista = (c, u) => { if (u.stato === 'caduto' || u.cosa === 'nascosto' || u.cosa === 'salvo' || !nellaVia(u)) return false; const q = sullaVia(u), avanti = (q.s - c.s) * (c.giu ? 1 : -1); if (avanti < -1 || avanti > 32) return false; if (u.alMuro && Math.abs(q.d - c.d) > NOTA) return false; return T.vede(c, u); };
  function cavalca(c, dt) { c.t += dt; c.colpo = Math.max(0, c.colpo - dt); c.spavento = Math.max(0, c.spavento - dt); c.s += c.vel * (c.giu ? 1 : -1) * dt;
    let b = null, m = 1e9; if (mio === POPOLO && !c.spavento) for (const u of [P, ...gente]) if (!c.colpiti.has(u) && inVista(c, u)) { const d = dist(c, u); if (d < m) { m = d; b = u; } }
    const w = lati(c.s), meta = b ? sullaVia(b).d : c.corsia, vuole = Math.max(-w[0] + 1.1, Math.min(w[1] - 1.1, meta)), prima = c.d; c.d += Math.max(-3.2 * dt, Math.min(3.2 * dt, vuole - c.d)); mettiCav(c, (c.d - prima) / (dt || 1) * (c.giu ? 1 : -1));
    if (b && m < 2.3) { c.colpiti.add(b); c.colpo = .9; stato(c, 'attacca'); if (caso() < .85) { const g = b.guardia && b.giocatore; L.ferisci(b, b === P ? 1.5 : 2, c); if (b !== P && b.stato === 'caduto') { b.cosa = 'preso'; conti.presi++; notizie.push('preso'); } else if (b === P && !g && P.stato !== 'caduto') stato(P, 'colpito'); } }
    if (!c.colpo) stato(c, 'corsa'); }

  /* ---------- chi si porta in salvo ---------- */
  /* contro uno spigolo si devia quanto basta, sempre dalla stessa parte finché non si è passati */
  function scivola(u, a, p) { const k = u.piega || 1; for (const g of [0, .5 * k, 1 * k, 1.5 * k, -.5 * k, -1 * k, -1.5 * k]) { const x = u.x + Math.sin(a + g) * p, y = u.y + Math.cos(a + g) * p; if (T.libero(x, y)) { u.x = x; u.y = y; if (g) u.piega = Math.sign(g); return true; } } return false; }
  function cammina(u, meta, v, dt, vicino = .35) { const d = dist(u, meta); if (d < vicino) { u.vel = 0; stato(u, 'fermo'); return true; } const a = T.diretto(u, meta) ? verso(u, meta) : T.rotta(u, meta) ?? verso(u, meta), p = Math.min(v * dt, d); u.verso = a; u.vel = v; stato(u, v > 2.2 ? 'corsa' : 'avanza'); scivola(u, a, p); return false; }
  const vicinoMuro = u => [0, 1, 2, 3, 4, 5, 6, 7].some(k => !T.libero(u.x + Math.sin(k * Math.PI / 4) * 1.05, u.y + Math.cos(k * Math.PI / 4) * 1.05));
  function civili(dt) { let fila = 0;
    for (const u of gente) { if (u.stato === 'caduto' || u.cosa === 'salvo' && dist(u, u.posto) < .5) { if (u.cosa === 'salvo') { u.vel = 0; stato(u, 'fermo'); } continue; }
      if (u.cosa === 'nascosto') { u.vel = 0; stato(u, 'fermo'); u.alMuro = true; continue; }
      if (u.cosa === 'salvo') { cammina(u, u.posto, 3.3, dt); continue; }
      /* appena chi guida è fuori dalla strada, chi lo segue è arrivato: si stacca da solo e va a nascondersi, senza stargli dietro */
      const q0 = sullaVia(P), w0 = lati(q0.s), oltre = Math.max(-q0.d - w0[0], q0.d - w0[1]);
      if (dist(u, P) < 9 && (oltre > 1.2 || !nellaVia(P) && !nellaVia(u)) || dist(u, DENTRO) < 1.6) { u.cosa = 'salvo'; u.nascosto = true; u.alMuro = false;
        u.posto = dist(P, DENTRO) < 14 ? { x: CORTE.x + (conti.salvi % 3) * 1.1, y: CORTE.y - Math.floor(conti.salvi / 3) * 1.2 } : { x: P.x, y: P.y }; conti.salvi++; notizie.push('salvo'); continue; }
      fila++; /* segue: se chi guida è fermo al muro, ci si mette in fila contro lo stesso muro */
      let meta = P, vicino = 1.1 + fila * .75; if (P.alMuro) { const q = sullaVia(P), k = q.d > 0 ? 1 : -1; if (nellaVia(P)) { meta = alMuro(q.s + (q.s > 33 ? 1 : -1) * fila * .95, k); vicino = .3; } }
      const arrivato = cammina(u, meta, dist(u, P) > 6 ? 4 : 3.3, dt, vicino); u.quieto = arrivato ? (u.quieto || 0) + dt : 0; u.alMuro = u.quieto > .2 && vicinoMuro(u); } }
  const seguono = () => gente.filter(u => u.cosa === 'segue' && u.stato !== 'caduto').length, attesi = () => gente.filter(u => u.cosa === 'nascosto').length;
  const accanto = () => gente.find(u => u.cosa === 'nascosto' && dist(u, P) < 2.6);
  function chiudiRaccolta() { fase = 'fuga'; daFase = 0; notizie.push('fanti');
    /* i fanti arrivano alle spalle; uno solo sta di guardia in fondo al vicolo */
    const q = nellaVia(P) ? sullaVia(P).s : 40, da = Math.min(138, Math.max(47, q + 13)), posti = [0, 1, 2, 3].map(i => ({ ...punto(da + Math.floor(i / 2) * 1.3, i % 2 ? .7 : -.7) }));
    L.aggiungi([...posti.map(p => ({ lato: GUARDIA, tipo: 'fante', gruppo: 'fanti', ...p })), { lato: GUARDIA, tipo: 'fante', gruppo: 'fanti', x: -17, y: 108.5, verso: verso({ x: -17, y: 108.5 }, CORTE) }]).forEach((u, i) => { u.coraggio = 2; u.salute = 3; u.riflessi = 0; if (i === 4) u.ordine = { tipo: 'tieni', posto: { x: u.x, y: u.y }, verso: u.verso }; }); }

  /* ---------- le case ---------- */
  function lite(c) { if (c.lite || c.esito) return; c.lite = true; notizie.push('lite'); c.uomini.forEach(u => { u.giocatore = false; u.nascosto = false; u.coraggio = 2; u.riflessi = L.tempo + .4; u.salute = 3; stato(u, 'fermo'); }); }
  function casa(c, dt) { if (orologio < (c.da || 0)) { c.uomini.forEach(u => { u.vel = 0; stato(u, 'fermo'); }); return; } if (!c.viva) { c.viva = true; if (c.da) notizie.push('altra'); } if (c.esito) { if (c.esito === 'salva' && !c.lite) c.uomini.forEach((u, i) => { if (u.stato !== 'caduto') cammina(u, punto(c.s + 24 + i, i ? .6 : -.6), 1.4, dt, 1); }); return; }
    if (c.lite) { if (c.uomini.every(u => u.stato === 'caduto' || u.stato === 'fugge')) { c.esito = 'salva'; conti.case++; notizie.push('casa'); } return; }
    if (c.ferma === 0 && dist(P, c.davanti) < 4.5) return lite(c);
    const parla = lavora && dist(P, c.davanti) < 3.2; if (parla) { c.parola += dt / c.ferma; if (c.parola >= 1) { c.esito = 'salva'; conti.case++; notizie.push('casa'); return; } }
    c.uomini.forEach((u, i) => { u.vel = 0; u.t += dt; if (parla) { u.verso = verso(u, P); stato(u, 'fermo'); u.attesa = .5; return; } u.verso = verso(u, c.porta); u.attesa = (u.attesa || 0) - dt; if (u.attesa < 0) { u.stato = 'attacca'; u.t = 0; u.mossa++; u.colpo = null; u.attesa = 1.35 + i * .2; if (dist(u, P) < 40) notizie.push('colpo'); } else if (u.t > 1) stato(u, 'fermo'); });
    if (!parla) c.regge = Math.max(0, c.regge - dt / c.tempo); if (!c.regge) { c.esito = 'persa'; conti.perse++; notizie.push('sfondata'); c.uomini.forEach(u => stato(u, 'fermo')); } }
  const aperta = () => case_.filter(c => !c.esito && c.viva).sort((a, b) => a.regge * a.tempo - b.regge * b.tempo)[0];

  /* ---------- chi gioca ---------- */
  function muovi(dx, dy) { if (P.stato === 'caduto') return false; const x = P.x + dx, y = P.y + dy; if (Math.hypot(dx, dy) > .002) fermo = 0; if (T.libero(x, y)) { P.x = x; P.y = y; } else if (T.libero(x, P.y)) P.x = x; else if (T.libero(P.x, y)) P.y = y; else return false; return true; }
  const davanti = (e, ap) => { const d = verso(P, e) - P.verso; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < ap; };
  function aTiro(ap = 2.3) { let b = null, m = 2.5; for (const e of L.uomini.concat(cavalieri)) if (e.lato !== mio && e.stato !== 'caduto' && !(e.gruppo || '').startsWith('casa') || e.lato !== mio && e.stato !== 'caduto' && !e.giocatore) { const d = dist(e, P), max = e.montato ? 3 : 2.5; if (d < max && d < m + (e.montato ? .5 : 0) && davanti(e, ap) && (d < 1.3 || T.vede(P, e))) { m = d; b = e; } } return b; }
  function colpisci() { if (P.stato === 'caduto' || riposo > 0) return null; riposo = .7; P.guardia = false; const b = aTiro(); if (!b) return 'a vuoto'; P.verso = verso(P, b);
    if (b.montato) { b.spavento = 6; b.colpiti.add(P); return 'parato'; } /* il cavallo si scansa: per questa passata non torna */
    if (b.stato !== 'attacca' && b.stato !== 'colpito' && b.stato !== 'fugge' && caso() < .25) { b.stato = 'para'; b.t = 0; b.mossa++; return 'parato'; } L.ferisci(b, 1, P); if (b.stato === 'caduto') { conti.abbattuti++; return 'abbattuto'; } return 'colpito'; }
  let premeva = false;
  function agisci() { const nuovo = lavora && !premeva; premeva = lavora; if (!nuovo || fase !== 'raccolta') return; const u = accanto(); if (u && seguono() < SEGUONO) { u.cosa = 'segue'; u.nascosto = false; u.alMuro = false; u.quieto = 0; notizie.push('segue'); } else if (u) notizie.push('troppi'); }

  const uscita = () => mio === POPOLO ? USCITA : null;
  function passo(dt) {
    orologio += dt; daFase += dt; fermo += dt; riposo = Math.max(0, riposo - dt); L.passo(dt); if (P.stato !== 'caduto') P.vel = 0; P.alMuro = fermo > .5 && vicinoMuro(P); P.nascosto = false;
    if (esito) return; agisci();
    if (fase !== 'fuga') { prossima -= dt; if (!annunciata && prossima < T_.annuncio) { annunciata = true; notizie.push('cavalieri'); } if (prossima < 0) { passata(); prossima = 142 / T_.galoppo + caso(...T_.calma); } }
    for (let i = cavalieri.length - 1; i >= 0; i--) { const c = cavalieri[i]; cavalca(c, dt); if (c.s < -14 || c.s > 157 || c.giu && c.s > 143 || !c.giu && c.s < 1) { c.via = true; cavalieri.splice(i, 1); } }
    if (mio === POPOLO) { civili(dt);
      if (fase === 'raccolta' && (orologio > T_.limite || !attesi() && !seguono())) chiudiRaccolta();
      if (P.stato === 'caduto') esito = { bene: false, dopo: orologio }; else if (fase === 'fuga') { if (dist(P, USCITA) < 3) esito = { bene: true, dopo: orologio }; else if (daFase > T_.fuga) esito = { bene: false, preso: true, dopo: orologio }; }
    } else { case_.forEach(c => casa(c, dt)); if (P.stato === 'caduto') esito = { bene: false, dopo: orologio }; else if (case_.every(c => c.esito)) esito = { bene: true, dopo: orologio }; }
  }
  return { passo, scivola, muovi, colpisci, aTiro, conti, notizie, mio, parte, giocatore: P, combattimento: L, dardi: L.dardi, bestie: L.bestie, gente, cavalieri, case: case_, seguono, attesi, accanto, aperta, uscita, IMBOCCO, DENTRO, quasi: () => annunciata || cavalieri.length > 0,
    get uomini() { return cavalieri.length ? L.uomini.concat(cavalieri) : L.uomini; }, set lavora(v) { lavora = v; }, get lavora() { return lavora; }, get fase() { return fase; }, get riposo() { return riposo; }, get esito() { return esito; }, get tempo() { return orologio; }, resta: () => fase === 'fuga' ? T_.fuga - daFase : T_.limite - orologio, chiudi() {} };
}
G.Maggio = { crea, SALUTE, CASE, NASCOSTI };
})(typeof window !== 'undefined' ? window : globalThis);
