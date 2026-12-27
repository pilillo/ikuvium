/* Difesa di un tratto di mura: solo logica, nessuna grafica e nessun riferimento a storie o luoghi.
   Assedio.crea({ muro, seme, ondate, difensori }) -> { passo(dt), uomini, scale, proiettili, esito, ... }
   muro = { lungo, alto, punto(s) -> {x, y, nx, ny}, quota(x, y) } : s corre lungo le mura, d è la distanza fuori (0 = cammino di ronda).
   Lato 0 difende, lato 1 assale. Stati come in combattimento.js, più "sale" e "lancio". */
(function (G) {
'use strict';
const PASSO = 1.37, CORSA = 3.2, SALITA = 1.1, PIEDE = 2.4, RESPINTA = .06, BALZO = .5; /* il piede della scala sta a PIEDE metri dal muro */
const TIPI = { fante: { salute: 3, coraggio: [.55, .9], scudo: true }, popolano: { salute: 2, coraggio: [.4, .7] }, balestriere: { salute: 2, coraggio: [.45, .75] } };

function crea({ muro, ariete = null /* { s, quando, asse }: un ariete contro una porta; s è il punto delle mura da cui lo si colpisce,
   asse { x, y, nx, ny } la porta (dove d = 0) se non sta ai piedi del tratto */, seme = 1, ondate = [[2, 7], [3, 9], [3, 9], [4, 9]].map(([scale, perScala], i) => ({ quando: 2 + 24 * i, scale, tiratori: 8, perScala })) /* la prima è più leggera: si impara */, difensori = { fante: 11, popolano: 6, balestriere: 7 } /* in rapporto molto sfavorevole: senza il giocatore si perde */, presa = 12, giocatore = false, tempra = 1, fiacca = 1, respinta = .25, merli = .55, quadrello = 2 }) {
  let s_ = seme % 2147483647 || 1, orologio = 0, esito = null, prossima = 0, prossimoId = 0;
  const caso = (a = 0, b = 1) => a + (s_ = s_ * 16807 % 2147483647) / 2147483647 * (b - a);
  const U = [], scale = [], proiettili = [];
  const H = muro.alto;
  /* l'ariete: avanza se almeno tre lo spingono, batte la porta; fermati i portatori si ferma, e una volta sola ne arrivano altri */
  const R = ariete && { s: ariete.s, d: 50, porta: 100, colpo: 0, colpi: 0, stato: 'attesa', uomini: [], rinforzi: 1, t: 0, senza: 0, rotta: 0 };
  const PORTA = 2;

  /* dal riferimento delle mura (s, d, z sopra il suolo del muro) al mondo */
  const base = (u, s) => { const a = u.ariete && ariete.asse; return a ? { x: a.x - a.ny * (s - R.s), y: a.y + a.nx * (s - R.s), nx: a.nx, ny: a.ny } : muro.punto(s); };
  function colloca(u) {
    const p = base(u, u.s); u.x = p.x + p.nx * u.d; u.y = p.y + p.ny * u.d;
    u.z = u.d < 1 ? muro.quota(p.x, p.y) + H : muro.quota(u.x, u.y) + u.h;
  }
  const guarda = (u, s, d) => { const p = base(u, u.s), t = base(u, s), x = t.x + t.nx * d - (p.x + p.nx * u.d), y = t.y + t.ny * d - (p.y + p.ny * u.d); if (x || y) u.verso = Math.atan2(x, y); };
  const stato = (u, n) => { if (u.stato === n) return; u.stato = n; u.t = 0; u.mossa++; };
  const rifai = (u, n) => { u.stato = ''; stato(u, n); };
  const vivo = u => u.stato !== 'caduto';
  const valido = u => vivo(u) && u.stato !== 'fugge' && !u.precipita;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const sulMuro = u => u.d < 1 && valido(u);

  function uomo(lato, tipo, s, d) {
    const T = TIPI[tipo], u = { id: prossimoId++, lato, tipo, s, d, h: 0, x: 0, y: 0, z: 0, verso: 0, stato: 'fermo', t: 0, mossa: 0, vel: 0, salute: T.salute, coraggio: caso(...T.coraggio), scudo: !!T.scudo,
      attesa: caso(0, 2), carica: 0, duraRicarica: 1, casa: s, passo: caso(.9, 1.1), colpo: null, scala: null, ondata: null, precipita: 0, montato: false, bestia: null };
    u.salute = lato ? Math.max(1, T.salute - fiacca) : Math.round(T.salute * tempra); /* chi difende ha il muro, chi assale arriva stanco */
    U.push(u); colloca(u); return u;
  }

  /* i difensori si spartiscono il cammino di ronda, i tipi mescolati */
  { const tutti = []; for (const t of Object.keys(difensori)) for (let i = 0; i < difensori[t]; i++) tutti.push([t, (i + .5) / difensori[t] + caso(-.02, .02)]);
    tutti.sort((a, b) => a[1] - b[1]).forEach(([t], i) => { const u = uomo(0, t, muro.lungo * (i + .5) / tutti.length, -.25); guarda(u, u.s, 30); }); }

  /* il giocatore è un difensore che nessuno muove da qui: la grafica gli dà posizione, sguardo e comandi.
     Se lo colpiscono troppo lo portano al riparo e rientra dopo un poco. */
  let P = null;
  if (giocatore) { P = uomo(0, 'fante', muro.lungo / 2, -.3); Object.assign(P, { giocatore: true, salute: 6, pietre: 3, guardia: false, riposo: 0, spinta: 0, via: 0, colpi: 0 }); guarda(P, P.s, 30); }
  const RIPARI = [.15, .5, .85].map(k => k * muro.lungo); /* mucchi di pietre sul camminamento */
  const davanti = (b, apertura = .9) => { const d = Math.atan2(b.x - P.x, b.y - P.y) - P.verso; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < apertura; };
  const scalaQui = () => scale.find(q => q.stato === 'su' && Math.abs(q.s - P.s) < 1.7);
  /* chi prenderebbe la pietra lanciata adesso; se nessuno, il punto dove cade */
  const sottoTiro = () => { let b = null, m = 1e9; for (const e of U) if (e.lato === 1 && valido(e) && e.d >= .5 && Math.abs(e.s - P.s) < 9 && e.d < 16 && davanti(e, .6)) { const q = Math.hypot(e.x - P.x, e.y - P.y) - (e.stato === 'sale' ? 4 : 0); if (q < m) { m = q; b = e; } } return { b, x1: b ? b.x : P.x + Math.sin(P.verso) * 7, y1: b ? b.y : P.y + Math.cos(P.verso) * 7 }; };
  const comandi = {
    ripari: RIPARI,
    mira() { if (P.via > 0 || !P.pietre) return null; const { b, x1, y1 } = sottoTiro(); return { x: x1, y: y1, z: b ? b.z + 1 : muro.quota(x1, y1) + .1, uomo: !!b }; },
    colpisci() {
      if (P.via > 0 || P.riposo > 0) return null; P.riposo = .7; P.guardia = false;
      let b = null, m = 3; for (const e of U) if (e.lato === 1 && valido(e) && (e.d < 1 || e.stato === 'sale' && e.h > H - 2.4)) { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < m && davanti(e)) { m = d; b = e; } }
      if (!b) return 'a vuoto';
      if (b.stato === 'sale') butta(b, 2); else if (b.stato !== 'attacca' && caso() < .25) { rifai(b, 'para'); return 'parato'; } else ferisci(b, 1);
      return vivo(b) ? 'colpito' : 'abbattuto';
    },
    /* che cosa si può fare qui: per i suggerimenti a schermo */
    scala() { const q = P.via > 0 ? null : scalaQui(); if (!q) return null; return U.some(e => e.scala === q && e.stato === 'sale' && e.h > H - 2) ? 'occupata' : 'libera'; },
    spingi(dt) { if (comandi.scala() !== 'libera') { P.spinta = 0; return 0; } P.spinta += dt / .9; if (P.spinta >= 1) { P.spinta = 0; rovescia(scalaQui()); return 1; } return P.spinta; },
    alRiparo: () => RIPARI.some(r => Math.abs(r - P.s) < 1.8),
    pietra() {
      if (P.via > 0 || P.riposo > 0) return null;
      if (P.pietre < 5 && comandi.alRiparo()) { P.pietre = 5; P.riposo = .8; return 'raccolte'; }
      if (!P.pietre) return 'senza';
      P.pietre--; P.riposo = .9;
      const { b, x1, y1 } = sottoTiro(), segno = b && caso() < (b.ariete ? .8 : .85);
      proiettili.push({ tipo: 'pietra', mia: true, x0: P.x, y0: P.y, z0: P.z + 1.5, x1: segno ? x1 : x1 + caso(-1, 1), y1: segno ? y1 : y1 + caso(-1, 1), z1: segno ? b.z + 1.2 : muro.quota(x1, y1), t: 0, volo: .8, su: segno ? b : null });
      return 'lanciata';
    },
    chiama() {
      let f = null, m = 1e9; for (const u of U) if (u.lato === 0 && u !== P && u.tipo === 'fante' && valido(u) && !(u.chiamato > orologio)) { const d = Math.abs(u.s - P.s); if (d > 3 && d < m) { m = d; f = u; } }
      if (!f) return false; f.chiamato = orologio + 12; f.dove = P.s + (f.s > P.s ? 1.2 : -1.2); return true;
    }
  };

  function lancia(o) {
    const liberi = []; const n = o.scale, tratto = muro.lungo / n;
    for (let k = 0; k < n; k++) {
      const s = tratto * (k + .5) + caso(-.25, .25) * tratto, scala = { s, stato: 'portata', k: 0, x: 0, y: 0, portatori: [], coda: 0 };
      /* i primi quattro portano la scala, gli altri la seguono per salire in coda */
      for (let i = 0; i < (o.perScala || 4); i++) { const u = uomo(1, 'fante', s + (i % 2 ? .7 : -.7) + (i < 4 ? 0 : caso(-1, 1)), 52 + Math.floor(i / 2) * 2.2 + caso(0, 2) + k * 2); u.scala = scala; u.ondata = o; u.posto = i; if (i < 4) scala.portatori.push(u); liberi.push(u); }
      scale.push(scala);
    }
    for (let i = 0; i < o.tiratori; i++) { const u = uomo(1, 'balestriere', muro.lungo * (i + .5) / o.tiratori + caso(-2, 2), 56 + caso(0, 6)); u.ondata = o; u.fermata = 24 + caso(-3, 5); liberi.push(u); }
    o.uomini = liberi;
  }

  function portatori(n, d) { for (let i = 0; i < n; i++) { const u = uomo(1, 'fante', R.s + (i % 2 ? 1.05 : -1.05), d + 1 + Math.floor(i / 2) * 1.1); u.ariete = true; colloca(u); u.salute = TIPI.fante.salute; u.coraggio = caso(.65, .95); u.posto = R.uomini.length % 8; u.ondata = R; R.uomini.push(u); } }
  function muoviAriete(dt) {
    if (R.stato === 'attesa') { if (orologio < ariete.quando) return; portatori(8, R.d); R.stato = 'arriva'; }
    R.colpo = Math.max(0, R.colpo - dt);
    if (R.stato === 'abbandonato' || R.porta <= 0) return;
    const vivi = R.uomini.filter(valido); R.rotta = 1 - vivi.length / R.uomini.length;
    const addosso = vivi.filter(u => Math.abs(u.d - R.d - 1 - Math.floor(u.posto / 2) * 1.1) < 1.5 && Math.abs(u.s - R.s) < 2).length;
    if (vivi.length < 3) { R.senza += dt; R.stato = 'fermo'; if (R.senza > 6) { R.senza = 0; if (R.rinforzi-- > 0) { R.uomini = vivi; portatori(5, Math.min(40, R.d + 22)); } else { R.stato = 'abbandonato'; for (const u of vivi) rifai(u, 'fugge'); } } return; }
    if (R.d > PORTA) { R.stato = addosso >= 3 ? 'arriva' : 'fermo'; if (addosso >= 3) R.d = Math.max(PORTA, R.d - .95 * dt); return; }
    R.stato = 'batte'; R.t += dt; if (addosso >= 3 && R.t > 2.6) { R.t = 0; R.colpo = .6; R.colpi++; R.porta = Math.max(0, R.porta - (ariete.botta || 4.8) * Math.min(1, addosso / 6)); }
  }

  function ferisci(u, danno) {
    if (u.giocatore) { if (u.via > 0) return; u.salute -= danno; u.colpi++; if (u.salute <= 0) { u.via = 18; u.salute = 0; stato(u, 'caduto'); } return; }
    u.salute -= danno; u.colpo = null;
    if (u.salute <= 0) { if (u.d < PIEDE + .1 && u.h > .2) u.precipita = .01; rifai(u, 'caduto'); u.vel = 0; }
    else if (u.stato !== 'sale' && u.stato !== 'fugge') rifai(u, 'colpito');
  }
  function butta(u, danno) { u.precipita = .01; u.d = Math.max(u.d, 1.6); ferisci(u, danno); if (vivo(u)) rifai(u, 'caduto'), u.salute = 0; }

  function colpisci(u, b, mira, para) {
    rifai(u, 'attacca'); u.vel = 0; const si = !b.giocatore && b.stato !== 'attacca' && b.stato !== 'sale' && valido(b) && caso() < para;
    u.colpo = { su: b, colpo: .55, durata: 1.0, para: si, segno: !si && caso() < mira };
  }
  function tira(u, b) { rifai(u, 'tiro'); u.colpo = { su: b, fatto: false }; }
  function scocca(u, b, pietra) {
    const d = dist(u, b), coperto = b.lato === 0 && b.d < 1 ? merli /* quanto si resta scoperti tra i merli */ : b.scudo && b.stato !== 'sale' ? .6 : 1;
    const segno = caso() < (pietra ? .6 : .55 * Math.min(1.3, 22 / (d + 10))) * coperto * (b.ariete ? (pietra ? .6 : .35) /* il tettuccio: dall’alto si prende male */ : 1);
    proiettili.push({ tipo: pietra ? 'pietra' : 'dardo', x0: u.x, y0: u.y, z0: u.z + 1.4, x1: b.x + (segno ? 0 : caso(-1.5, 1.5)), y1: b.y + (segno ? 0 : caso(-1.5, 1.5)), z1: b.z + (segno ? 1.1 : 0),
      t: 0, volo: pietra ? Math.max(.35, d / 12) : d / 45, su: segno ? b : null });
  }
  const vicino = (u, filtro, punteggio) => { let m = 1e9, o = null; for (const e of U) if (e.lato !== u.lato && valido(e) && filtro(e)) { const q = punteggio ? punteggio(e) : dist(u, e); if (q < m) { m = q; o = e; } } return o; };
  /* cammino di ronda: ci si muove lungo s senza montarsi addosso */
  function lungo(u, s, dt, ferma = .2) {
    const dif = s - u.s; if (Math.abs(dif) <= ferma) return false;
    const v = Math.min(2.2, Math.abs(dif) / dt) * u.passo, ns = u.s + Math.sign(dif) * v * dt;
    for (const e of U) if (e !== u && e.lato === u.lato && sulMuro(e) && Math.abs(e.s - ns) < .65 && Math.abs(e.s - ns) < Math.abs(e.s - u.s) && (e.stato === 'attacca' || e.stato === 'tiro' || e.stato === 'lancio')) return false;
    guarda(u, ns + Math.sign(dif) * 2, u.d); u.s = ns; u.vel = v; stato(u, 'avanza'); return true;
  }

  function difensore(u, dt) {
    const sopra = vicino(u, e => e.lato === 1 && e.d < 1, e => Math.abs(e.s - u.s));
    if (sopra && Math.abs(sopra.s - u.s) < (u.tipo === 'balestriere' ? 2 : u.tipo === 'popolano' ? 5 : 30)) { /* qualcuno è salito */
      if (Math.abs(sopra.s - u.s) > 1.5) lungo(u, sopra.s, dt, 1.4);
      else { guarda(u, sopra.s, sopra.d); if (u.attesa <= 0) colpisci(u, sopra, u.tipo === 'fante' ? .6 : .35, .35); else stato(u, 'fermo'); }
      return;
    }
    if (u.tipo === 'balestriere') {
      if (u.carica > 0) { u.carica -= dt; guarda(u, u.s, 30); stato(u, 'ricarica'); return; }
      const b = vicino(u, e => e.d > 4 && e.d < 55, e => dist(u, e) + (e.tipo === 'balestriere' ? -6 : 0) + caso(0, 4));
      if (b) { guarda(u, b.s, b.d); if (u.attesa <= 0) tira(u, b); else stato(u, 'fermo'); } else stato(u, 'fermo');
      return;
    }
    if (u.tipo === 'popolano') {
      const b = vicino(u, e => e.d >= 1 && e.d < 5 && Math.abs(e.s - u.s) < 6, e => Math.abs(e.s - u.s) - (e.stato === 'sale' ? 3 : 0));
      if (b) { guarda(u, b.s, b.d); if (u.attesa <= 0) { rifai(u, 'lancio'); u.colpo = { su: b, fatto: false }; } else stato(u, 'fermo'); return; }
      if (!lungo(u, u.casa, dt)) { guarda(u, u.s, 30); stato(u, 'fermo'); }
      return;
    }
    if (u.chiamato > orologio && lungo(u, u.dove, dt, .4)) return; /* lo ha chiamato il giocatore */
    /* fante: alla testa della scala più vicina; chi arriva in cima lo colpisce, la scala vuota la respinge */
    let scala = null, m = 1e9; for (const q of scale) if (q.stato === 'su') { const altri = U.filter(e => e !== u && e.lato === 0 && e.posto === q).length, v = Math.abs(q.s - u.s) + altri * 9; if (v < m) { m = v; scala = q; } }
    u.posto = scala;
    if (!scala) { if (!lungo(u, u.casa, dt)) { guarda(u, u.s, 30); stato(u, 'fermo'); } return; }
    if (lungo(u, scala.s, dt, .8)) return;
    guarda(u, scala.s, PIEDE);
    const in_cima = vicino(u, e => e.scala === scala && e.stato === 'sale' && e.h > H - 2.2);
    if (in_cima) { if (u.attesa <= 0) colpisci(u, in_cima, .55, .2); else stato(u, 'fermo'); return; }
    if (u.attesa <= 0 && !U.some(e => e.scala === scala && e.stato === 'sale' && e.h > H - 4) && caso() < respinta * dt) { rifai(u, 'attacca'); u.colpo = { scala, colpo: .55, durata: 1.0 }; return; }
    stato(u, 'fermo');
  }

  function assalitore(u, dt) {
    const o = u.ondata;
    if (u.stato !== 'fugge' && o.rotta > u.coraggio && u.d >= 1 && u.stato !== 'sale') { rifai(u, 'fugge'); u.scala = null; }
    if (u.stato === 'fugge') { guarda(u, u.s, u.d + 10); if (u.d < 75) { u.d += CORSA * u.passo * dt; u.vel = CORSA; } else u.vel = 0; return; }
    if (u.d < 1) { /* sulle mura: combatte */
      const b = vicino(u, e => e.d < 1, e => Math.abs(e.s - u.s));
      if (!b) return stato(u, 'fermo');
      if (Math.abs(b.s - u.s) > 1.5) lungo(u, b.s, dt, 1.4); else { guarda(u, b.s, b.d); if (u.attesa <= 0) colpisci(u, b, .5, .45); else stato(u, 'fermo'); }
      return;
    }
    if (u.ariete) { /* al suo posto di fianco alla trave */
      const ds = R.s + (u.posto % 2 ? 1.05 : -1.05) - u.s, dd = R.d + 1 + Math.floor(u.posto / 2) * 1.1 - u.d, l = Math.hypot(ds, dd);
      guarda(u, u.s, 0); if (l < .08) { u.vel = 0; return stato(u, 'fermo'); }
      const v = Math.min(l / dt, 1.7 * u.passo); u.s += ds / l * v * dt; u.d += dd / l * v * dt; u.vel = v; return stato(u, v > .3 ? 'avanza' : 'fermo');
    }
    if (u.tipo === 'balestriere') {
      if (u.d > u.fermata) { guarda(u, u.s, 0); u.d -= PASSO * u.passo * dt; u.vel = PASSO * u.passo; stato(u, 'avanza'); return; }
      u.vel = 0; guarda(u, u.s, 0);
      if (u.carica > 0) { u.carica -= dt; stato(u, 'ricarica'); return; }
      const b = vicino(u, e => e.d < 1, e => dist(u, e) + caso(0, 12));
      if (b) { guarda(u, b.s, b.d); if (u.attesa <= 0) tira(u, b); else stato(u, 'fermo'); } else stato(u, 'fermo');
      return;
    }
    const q = u.scala;
    if (!q || q.stato === 'giu') { /* senza scala: se ne cerca un'altra, o si aspetta al riparo */
      const altra = scale.filter(x => x.stato === 'su').sort((a, b) => Math.abs(a.s - u.s) - Math.abs(b.s - u.s))[0];
      if (altra) u.scala = altra; else { guarda(u, u.s, 0); stato(u, 'fermo'); u.vel = 0; if (!scale.some(x => x.stato === 'portata')) o.senzaScale = true; }
      return;
    }
    if (q.stato === 'portata') { /* i portatori vanno insieme al piede del muro */
      if (u.d > PIEDE + Math.floor(u.posto / 2) * 1.6) { guarda(u, u.s, 0); u.vel = 2.4 * u.passo; u.d -= u.vel * dt; stato(u, 'corsa'); }
      else { u.vel = 0; stato(u, 'fermo'); if (u.d <= PIEDE + .05) { q.stato = 'alzata'; q.k = 0; } }
      return;
    }
    if (q.stato === 'alzata') { u.vel = 0; return stato(u, 'fermo'); }
    /* scala appoggiata: si sale uno alla volta */
    const ds = q.s - u.s, dd = PIEDE - u.d;
    if (Math.hypot(ds, dd) > .25) { const l = Math.hypot(ds, dd), v = Math.min(l / dt, CORSA * u.passo); guarda(u, q.s, PIEDE); u.s += ds / l * v * dt; u.d += dd / l * v * dt; u.vel = v; stato(u, v > 1.8 ? 'corsa' : 'avanza');
      if (Math.hypot(ds, dd) > 2.2 || !U.some(e => e !== u && e.scala === q && e.stato === 'sale' && e.h < 1.6)) return; u.vel = 0; return stato(u, 'fermo'); }
    if (U.some(e => e !== u && e.scala === q && e.stato === 'sale' && e.h < 1.6)) { u.vel = 0; guarda(u, q.s, 0); return stato(u, 'fermo'); }
    u.s = q.s; u.h = 0; guarda(u, q.s, 0); rifai(u, 'sale'); u.vel = SALITA;
  }

  function uno(u, dt) {
    u.t += dt; u.attesa -= dt;
    if (u.giocatore) { u.riposo = Math.max(0, u.riposo - dt); if (u.via > 0 && (u.via -= dt) <= 0) { u.salute = 4; stato(u, 'fermo'); } return; }
    if (u.precipita) { /* cade dalla scala o dal muro */
      const giu = muro.quota(u.x, u.y); u.precipita += 9.8 * dt; u.h = Math.max(0, u.h - u.precipita * dt);
      const p = muro.punto(u.s); u.x = p.x + p.nx * u.d; u.y = p.y + p.ny * u.d; u.z = giu + u.h; if (!u.h) u.precipita = 0; else u.d += 1.6 * dt; return;
    }
    if (u.stato === 'caduto') return;
    if (u.stato === 'attacca') {
      const c = u.colpo;
      if (c && c.su && c.para && !c.parato && u.t >= c.colpo - .25) { c.parato = true; if (valido(c.su) && c.su.stato !== 'attacca') rifai(c.su, 'para'); }
      if (c && !c.fatto && u.t >= c.colpo) { c.fatto = true;
        if (c.scala) { if (c.scala.stato === 'su' && !U.some(e => e.scala === c.scala && e.stato === 'sale' && e.h > H - 3)) rovescia(c.scala); }
        else if (c.segno && valido(c.su) && dist(u, c.su) < 3.4) { if (c.su.stato === 'sale') butta(c.su, 2); else if (!(c.su.giocatore && c.su.guardia && davanti(u, 1.2))) ferisci(c.su, 1); } }
      if (u.t >= 1) { u.colpo = null; u.attesa = caso(.6, 1.9); stato(u, 'fermo'); } return; }
    if (u.stato === 'tiro') { const c = u.colpo; if (c && !c.fatto && u.t >= 1) { c.fatto = true; if (vivo(c.su)) scocca(u, c.su); u.carica = u.duraRicarica = caso(3.5, 5.5); }
      if (u.t >= 1.8) { u.colpo = null; u.attesa = caso(.2, .9); stato(u, 'fermo'); } return; }
    if (u.stato === 'lancio') { const c = u.colpo; if (c && !c.fatto && u.t >= .92) { c.fatto = true; if (valido(c.su)) scocca(u, c.su, true); }
      if (u.t >= 1.47) { u.colpo = null; u.attesa = caso(2.5, 5); stato(u, 'fermo'); } return; }
    if (u.stato === 'colpito' || u.stato === 'para') { if (u.t >= (u.stato === 'para' ? .73 : .6)) { u.attesa = Math.max(u.attesa, caso(.2, .7)); stato(u, u.h > .2 && u.d >= 1 ? 'sale' : 'fermo'); } return; }
    if (u.stato === 'sale') {
      u.h = Math.min(H, u.h + SALITA * u.passo * dt); u.d = PIEDE - (PIEDE - .55) * u.h / H; u.vel = SALITA;
      if (u.scala.stato !== 'su') return butta(u, u.h > 3 ? 3 : 1);
      if (u.h >= H) { u.d = -.25; u.h = 0; u.scala = null; u.salvo = orologio + 1.2; u.attesa = BALZO; stato(u, 'fermo'); }
      return;
    }
    u.vel = 0; u.lato ? assalitore(u, dt) : difensore(u, dt);
    if (P && !u.lato && P.via <= 0 && Math.abs(u.s - P.s) < 1.1) u.s = P.s + (u.s < P.s ? -1 : 1) * Math.max(1, Math.min(1.15, Math.abs(u.s - P.s) + 5 * dt)); /* i compagni fanno posto al giocatore scansandosi, non a scatti */
  }

  function rovescia(q) { q.stato = 'giu'; q.k = 1; q.t = 0; for (const e of U) if (e.scala === q && e.stato === 'sale' && valido(e)) butta(e, e.h > 3 ? 3 : 1); }

  function passo(dt) {
    orologio += dt;
    while (prossima < ondate.length && orologio >= ondate[prossima].quando) lancia(ondate[prossima++]);
    for (const o of ondate) if (o.uomini) o.rotta = 1 - o.uomini.filter(valido).length / o.uomini.length;
    if (R) muoviAriete(dt);
    for (const u of U) { uno(u, dt); if (!u.precipita) colloca(u); }
    for (const q of scale) {
      if (q.stato === 'portata') { const v = q.portatori.filter(u => valido(u) && u.scala === q); if (v.length) { q.d = v.reduce((a, u) => a + u.d, 0) / v.length; } if (v.length < 2) q.stato = 'persa';
        /* mancano mani: se ne fanno avanti altre */ if (q.stato === 'portata' && v.length < 3) { const e = U.find(u => u.lato === 1 && valido(u) && u.tipo === 'fante' && u.scala && u.scala !== q && u.scala.stato === 'giu' && u.d >= 1); if (e) { e.scala = q; e.posto = v.length; q.portatori.push(e); } } }
      if (q.stato === 'alzata') { q.k += dt / 1.8; if (q.k >= 1) { q.stato = 'su'; q.k = 1; q.d = PIEDE; } }
      if (q.stato === 'giu') { q.t += dt; /* se restano braccia ai piedi del muro, la rialzano */
        if (q.t > 4 && U.filter(u => u.lato && valido(u) && u.tipo === 'fante' && u.d >= 1 && u.d < PIEDE + 3 && Math.abs(u.s - q.s) < 4).length >= 2) { q.stato = 'alzata'; q.k = 0; } }
    }
    for (let i = proiettili.length - 1; i >= 0; i--) { const q = proiettili[i]; q.t += dt; if (q.t < q.volo) continue; const b = q.su; if (b && valido(b)) { if (q.tipo === 'pietra' && b.stato === 'sale') butta(b, 2); else ferisci(b, q.tipo === 'pietra' ? 2 : b.lato === 0 && !b.giocatore ? quadrello /* quello che vale in armi.js */ : 1); } proiettili.splice(i, 1); }
    if (!esito) {
      if (R && R.porta <= 0) esito = { vince: 1, perche: 'porta', dopo: orologio };
      else if (U.filter(u => u.lato === 1 && valido(u) && u.d < 1).length >= presa || !U.some(u => u.lato === 0 && valido(u))) esito = { vince: 1, dopo: orologio };
      else if (prossima === ondate.length && (!R || R.stato !== 'attesa') && !U.some(u => u.lato === 1 && valido(u) && u.tipo === 'fante')) esito = { vince: 0, dopo: orologio };
      else if (orologio > 240) esito = { vince: 0, dopo: orologio }; /* cala la sera */
    }
  }
  return { passo, comandi, ariete: R, giocatore: P, uomini: U, scale, proiettili, ondate, H, PIEDE, get esito() { return esito; }, get tempo() { return orologio; }, get ondata() { return prossima; },
    conta: () => ({ difensori: U.filter(u => !u.lato && valido(u)).length, fuori: U.filter(u => u.lato && valido(u) && u.d >= 1).length, sopra: U.filter(u => u.lato && valido(u) && u.d < 1).length }) };
}
G.Assedio = { crea };
})(typeof window !== 'undefined' ? window : globalThis);
