/* La rivolta del 22 aprile 1380 in via dei Consoli: solo logica. Usa combattimento.js e strade.js.
   Documentato [D]: quel giorno la fazione popolare insorse e prese il potere. Luogo, numeri e svolgimento sono INVENZIONE NARRATIVA [I].
   Rivolta.crea({ terreno, parte: 'popolo' | 'vescovo', seme }) -> { passo(dt), muovi, colpisci, barricata, fase, esito, ... }
   Il popolo prende la via comunque: le fasi vanno avanti da sole. Dal giocatore dipende solo come ne esce lui.
   Fasi: 'barricata' (finché regge), 'via' (la guarnigione ripiega), 'crollo' (la guarnigione cede). */
(function (G) {
'use strict';
/* punti in metri del gioco. La via va dal palazzo (a sud-est) a San Martino (a nord-ovest); s = metri dal palazzo */
const LUOGO = { anno: 1380, area: { x0: -125, y0: 40, x1: 45, y1: 175 },
  via: [[22, 60], [-3.8, 75.3], [-42.7, 103.5], [-95.7, 148.5]], /* via dei Consoli */
  vicolo: [[15.8, 87.8], [2.5, 94.7], [-14, 107.1]], /* via Galeotti: di qui arriva la squadra di lato */
  traverse: [[[-3.8, 75.3], [-10.8, 66], [-10.2, 61.7]], [[-14, 107.1], [-28.7, 117], [-44.7, 135.1]]], /* via Gattapone, e il seguito di via Galeotti */
  barricata: 50, uscite: { 0: { x: -110, y: 159 }, 1: { x: 20, y: 61.2 } } };
const SALUTE = 8, POPOLO = 0, GUARDIA = 1;
/* secondi: quanto può reggere la barricata, quanto dura al più lo scontro nella via, quanto il crollo */
const TEMPI = { barricata: 78, via: 58, viaMinimo: 32, crollo: 13, ritirata: 32, fianco: 24, tregua: 12 };
const AIUTO = .02, AMICI = .0035; /* quanto si smonta in un secondo: chi gioca, e ogni compagno accanto */

function lungo(P, s) { for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], l = Math.hypot(bx - ax, by - ay); if (s <= l || i === P.length - 1) { const k = Math.min(1, s / l); return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, u: [(bx - ax) / l, (by - ay) / l] }; } s -= l; } }
const terreno = citta => G.Strade.crea({ ...citta, area: LUOGO.area, fascia: { linee: [LUOGO.via, LUOGO.vicolo, ...LUOGO.traverse], largo: 11 } });

/* in fila per «righe» lungo una linea, solo dove si sta in piedi; verso = +1 si allunga allontanandosi dal palazzo */
function schiera(T, P, da, verso, tipi, lato, righe = 3, altro = {}) {
  const o = []; let r = 0;
  while (o.length < tipi.length && r < 60) { const q = lungo(P, Math.max(0, da + verso * r * 1.3)); r++;
    for (let k = 0; k < righe; k++) { if (o.length >= tipi.length) break; const d = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 1.15, x = q.x - q.u[1] * d, y = q.y + q.u[0] * d; if (!T.libero(x, y) || o.some(a => Math.hypot(a.x - x, a.y - y) < .8)) continue; o.push({ lato, x, y, tipo: tipi[o.length], verso: Math.atan2(-verso * q.u[0], -verso * q.u[1]), ...altro }); } }
  return o;
}
const gente = (...q) => q.flatMap(([n, t]) => Array(n).fill(t));

function crea({ terreno: T, parte = 'popolo', seme = 1 }) {
  let s = seme % 2147483647 || 1; const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const mio = parte === 'popolo' ? POPOLO : GUARDIA, V = LUOGO.via;
  /* la barricata va da muro a muro */
  const B = lungo(V, LUOGO.barricata), n = [-B.u[1], B.u[0]], capo = k => { let d = 0; while (d < 9 && T.libero(B.x + n[0] * (d + .25) * k, B.y + n[1] * (d + .25) * k)) d += .25; return { x: B.x + n[0] * d * k, y: B.y + n[1] * d * k }; };
  const capi = [capo(-1), capo(1)], togli = T.sbarra(capi[0], capi[1], 1);
  const barricata = { x: B.x, y: B.y, u: B.u, capi, largo: Math.hypot(capi[1].x - capi[0].x, capi[1].y - capi[0].y), tolta: 0, su: true };
  const sLungo = u => (u.x - B.x) * B.u[0] + (u.y - B.y) * B.u[1]; /* > 0 dalla parte del popolo */
  const accanto = (u, d = 2.4) => barricata.su && Math.abs(sLungo(u)) < d && Math.abs((u.x - B.x) * n[0] + (u.y - B.y) * n[1]) < barricata.largo / 2 + 1;

  const io = lungo(V, mio === POPOLO ? 82 : 41), uomini = [{ lato: mio, tipo: 'fante', giocatore: true, gruppo: 'io', x: io.x, y: io.y, verso: Math.atan2(-(mio ? -1 : 1) * io.u[0], -(mio ? -1 : 1) * io.u[1]) }];
  const tieni = o => { for (const u of o) u.ordine = { tipo: 'tieni', posto: { x: u.x, y: u.y }, verso: u.verso }; return o; };
  const fronte = schiera(T, V, 86, 1, gente([9, 'popolano'], [3, 'fante'], [2, 'balestriere']), POPOLO, 3, { gruppo: 'fronte' });
  const fianco = tieni(schiera(T, LUOGO.vicolo, 20, -1, gente([6, 'popolano']), POPOLO, 2, { gruppo: 'fianco' }));
  const linea = tieni(schiera(T, V, 47.6, -1, gente([10, 'fante']), GUARDIA, 5, { gruppo: 'linea' }));
  const tiro = tieni(schiera(T, V, 38, -1, gente([4, 'balestriere']), GUARDIA, 4, { gruppo: 'tiro' }));
  uomini.push(...fronte, ...fianco, ...linea, ...tiro);
  const L = G.Combattimento.crea({ uomini, seme, terreno: T, uscite: LUOGO.uscite }), U = L.uomini, P = U[0];
  P.salute = SALUTE; P.coraggio = 9; P.nascosto = true; /* nei primi secondi nessuno mira a chi gioca: il tempo di guardarsi attorno */
  const animo = u => { if (!u.giocatore) u.coraggio = 1.1; }; U.forEach(animo); /* nessuno cede prima del momento: lo decide la fase */
  const valido = u => u.stato !== 'caduto' && u.stato !== 'fugge', di = (lato, g) => U.filter(u => u.lato === lato && !u.giocatore && valido(u) && (!g || u.gruppo === g));
  /* il fronte si porta sotto la barricata, su due file */
  di(POPOLO, 'fronte').forEach((u, i) => { const largo = Math.max(2, Math.floor((barricata.largo - .8) / 1.1)), k = i % largo - (largo - 1) / 2, r = u.tipo === 'balestriere' ? 6 : 1.3 + Math.floor(i / largo) * 1.2, x = B.x + B.u[0] * r + n[0] * k * 1.1, y = B.y + B.u[1] * r + n[1] * k * 1.1, q = T.libero(x, y) ? { x, y } : T.vicino(x, y, 4) || { x, y };
    u.ordine = { tipo: 'tieni', posto: q, verso: Math.atan2(-B.u[0], -B.u[1]) }; });

  let fase = 'barricata', orologio = 0, daFase = 0, esito = null, riposo = 0, ondate = 0, riserve = 0, inizioVia = 0, lavora = false; const notizie = [], conti = { abbattuti: 0, lavoro: 0 };
  const attacca = u => { u.ordine = null; u.bersaglio = null; u.scelta = 0; };
  const arrivano = (tipi, P_, da, verso, lato, righe = 3) => { const posti = schiera(T, P_, da, verso, tipi, lato, righe, { gruppo: 'rinforzo' }).filter(q => !U.some(u => u.stato !== 'caduto' && Math.hypot(u.x - q.x, u.y - q.y) < .8)); const o = L.aggiungi(posti); o.forEach(animo); return o; };

  function cade() { barricata.su = false; barricata.tolta = 1; togli(); fase = 'via'; daFase = 0; inizioVia = di(GUARDIA).length + (mio ? 1 : 0); notizie.push('caduta');
    di(POPOLO).forEach(attacca);
    /* la guarnigione si riordina più vicino al palazzo */
    di(GUARDIA).forEach((u, i) => { const riga = 5, q = lungo(V, 20 - Math.floor(i / riga) * 1.4 - (u.tipo === 'balestriere' ? 5 : 0)), k = (i % riga - 2) * 1.15, x = q.x - q.u[1] * k, y = q.y + q.u[0] * k, p = T.libero(x, y) ? { x, y } : T.vicino(x, y, 4) || q; u.ordine = { tipo: 'tieni', posto: { x: p.x, y: p.y }, verso: Math.atan2(q.u[0], q.u[1]) }; }); }
  function crolla() { fase = 'crollo'; daFase = 0; L.rotta(GUARDIA); notizie.push('crollo');
    arrivano(gente([5, 'popolano'], [2, 'fante']), V, 62, 1, POPOLO).forEach(attacca); di(POPOLO).forEach(attacca); }

  /* tenere le presenze: il popolo continua ad arrivare, la guarnigione ha due sole riserve */
  function flusso() {
    if (fase === 'crollo') return;
    if (di(POPOLO).length < 11 && ondate < 4) { ondate++; const o = arrivano(gente([5, 'popolano'], [1, 'fante'], [1, 'balestriere']), V, 104, 1, POPOLO); notizie.push('popolo');
      o.forEach((u, i) => { if (barricata.su) u.ordine = { tipo: 'tieni', posto: T.vicino(B.x + B.u[0] * (1.4 + (i % 2) * 1.2) + n[0] * (i - 3) * .9, B.y + B.u[1] * (1.4 + (i % 2) * 1.2) + n[1] * (i - 3) * .9, 4), verso: Math.atan2(-B.u[0], -B.u[1]) }; }); }
    if (di(GUARDIA).length < 7 && riserve < 2 && (fase === 'barricata' || daFase < TEMPI.viaMinimo)) { riserve++; const o = arrivano(gente([4, 'fante']), V, 3, 1, GUARDIA), a = barricata.su ? 45 : 18; notizie.push('guardia');
      o.forEach((u, i) => { const q = lungo(V, a), k = (i - 1.5) * 1.15; u.ordine = { tipo: 'tieni', posto: T.vicino(q.x - q.u[1] * k, q.y + q.u[0] * k, 4), verso: Math.atan2(q.u[0], q.u[1]) }; }); }
  }

  /* chi gioca */
  function muovi(dx, dy) { if (P.stato === 'caduto') return false; const x = P.x + dx, y = P.y + dy; if (T.libero(x, y)) { P.x = x; P.y = y; } else if (T.libero(x, P.y)) P.x = x; else if (T.libero(P.x, y)) P.y = y; else return false; return true; }
  const davanti = (e, ap) => { const d = Math.atan2(e.x - P.x, e.y - P.y) - P.verso; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < ap; };
  function aTiro(ap = 2.3) { let b = null, m = 2.5; for (const e of U) if (e.lato !== mio && e.stato !== 'caduto') { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < m && davanti(e, ap) && (d < 1.3 || T.vede(P, e))) { m = d; b = e; } } return b; }
  function colpisci() { if (P.stato === 'caduto' || riposo > 0) return null; riposo = .7; P.guardia = false; const b = aTiro(); if (!b) return 'a vuoto';
    P.verso = Math.atan2(b.x - P.x, b.y - P.y); if (b.stato !== 'attacca' && b.stato !== 'colpito' && b.stato !== 'fugge' && caso() < .25) { b.stato = 'para'; b.t = 0; b.mossa++; return 'parato'; }
    L.ferisci(b, 1, P); if (b.stato === 'caduto') { conti.abbattuti++; return 'abbattuto'; } return 'colpito'; }
  /* tenendo premuto F alla barricata: il popolo la smonta, la guarnigione la rinforza */
  const allaBarricata = () => P.stato !== 'caduto' && accanto(P, 2.2);

  function passo(dt) {
    orologio += dt; daFase += dt; if (P.nascosto && orologio > TEMPI.tregua) P.nascosto = false; riposo = Math.max(0, riposo - dt);
    L.passo(dt); if (esito) return;
    if (fase === 'barricata') {
      const mani = di(POPOLO).filter(u => u.tipo !== 'balestriere' && sLungo(u) > 0 && accanto(u, 3.4)).length; let d = mani * AMICI;
      if (lavora && allaBarricata()) { d += mio === POPOLO ? AIUTO : -AIUTO * .8; conti.lavoro += dt; }
      barricata.tolta = Math.max(0, barricata.tolta + d * dt);
      if (orologio > TEMPI.fianco) for (const u of di(POPOLO, 'fianco')) if (u.ordine) attacca(u);
      if (barricata.tolta >= 1 || daFase > TEMPI.barricata) cade();
    } else if (fase === 'via') { if (daFase > TEMPI.via || daFase > TEMPI.viaMinimo && di(GUARDIA).length <= inizioVia * .45) crolla(); }
    flusso();
    if (P.stato === 'caduto') esito = { bene: false, dopo: orologio };
    else if (fase === 'crollo') { const u = LUOGO.uscite[1];
      if (mio === POPOLO ? daFase > TEMPI.crollo : Math.hypot(P.x - u.x, P.y - u.y) < 5) esito = { bene: true, dopo: orologio };
      else if (mio === GUARDIA && daFase > TEMPI.ritirata) esito = { bene: false, preso: true, dopo: orologio }; }
  }
  return { passo, muovi, colpisci, aTiro, allaBarricata, barricata, conti, notizie, mio, parte, uomini: U, giocatore: P, combattimento: L, dardi: L.dardi, bestie: L.bestie, set lavora(v) { lavora = v; }, get lavora() { return lavora; },
    get fase() { return fase; }, get daFase() { return daFase; }, get riposo() { return riposo; }, get esito() { return esito; }, get tempo() { return orologio; }, resta: () => TEMPI.ritirata - daFase, conta: () => [L.inPiedi(0), L.inPiedi(1)], chiudi: () => { if (barricata.su) togli(); } };
}
G.Rivolta = { crea, terreno, lungo, schiera, gente, LUOGO, TEMPI, SALUTE };
})(typeof window !== 'undefined' ? window : globalThis);
