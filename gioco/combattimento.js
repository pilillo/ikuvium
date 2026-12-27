/* Combattimento tra soldati: solo logica, nessuna grafica e nessun riferimento a storie o luoghi.
   Combattimento.crea({ uomini: [{ lato, x, y, arma }], seme }) -> { passo(dt), uomini, inPiedi(lato), esito }
   Piano x,y in metri; verso = atan2(dx, dy). Stati: fermo, avanza, corsa, attacca, para, colpito, caduto, fugge.
   Facoltativi, per combattere tra le case: «terreno» (vedi strade.js) e «uscite» = { lato: { x, y } }, dove corre chi scappa.
   "mossa" cresce a ogni cambio di stato: la grafica sa quando far ripartire l'animazione. */
(function (G) {
'use strict';
const PASSO = 1.37, CORSA = 3.4, FUGA = 3.1, PICCA = .25, /* chi scappa è un poco più lento: qualcuno viene raggiunto */
  DURATE = { para: .73, colpito: .6 };
const angolo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

function crea({ uomini, seme = 1, armi = G.ARMI, truppe = G.TRUPPE, ostacoli = [], terreno = null, uscite = null }) {
  let s = seme % 2147483647 || 1, orologio = 0, esito = null;
  const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const dardi = []; /* quadrelli in volo: la grafica li legge, la logica li fa arrivare */
  const bestie = []; /* cavalli senza più il cavaliere, o abbattuti */
  const nuovo = (u, i) => { const tipo = u.tipo || 'fante', T = truppe[tipo]; return { id: i, lato: u.lato, x: u.x, y: u.y, verso: u.verso || 0, tipo, scudo: !!T.scudo,
    arma: armi[T.arma], riserva: T.riserva && armi[T.riserva], carica: 0, duraRicarica: 1, stato: 'fermo', t: 0, mossa: 0, vel: 0,
    salute: T.salute, pronto: caso(0, 2.5), montato: !!T.cavallo, cavallo: T.cavallo || 0, fase: 'carica', giro: 0, bestia: null, sfidati: new Set(), bersaglio: null, scelta: 0, attesa: 0, colpo: null, riflessi: caso(.1, .7), inseguito: 0, disperato: false, lena: caso(4, 9), passo: caso(.88, 1.12), coraggio: caso(...T.coraggio), arretra: 0,
      /* per chi comanda i drappelli (facoltativi): ordine = { tipo: 'tieni' | 'attacca', bersaglio, posto, verso }; il giocatore lo muove la grafica; chi è nascosto non viene cercato */
      gruppo: u.gruppo, ordine: u.ordine || null, giocatore: !!u.giocatore, guardia: false, nascosto: !!u.nascosto }; };
  const U = uomini.map(nuovo);
  const totali = {}; for (const u of U) totali[u.lato] = (totali[u.lato] || 0) + 1;
  const stato = (u, nome) => { if (u.stato === nome) return; u.stato = nome; u.t = 0; u.mossa++; };
  const rifai = (u, nome) => { u.stato = ''; stato(u, nome); };
  const vivo = u => u.stato !== 'caduto';
  const valido = u => vivo(u) && u.stato !== 'fugge';
  const inPiedi = lato => U.filter(u => u.lato === lato && valido(u)).length;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const classe = u => u.tipo === 'popolano' ? 'fante' : u.tipo;
  const tiene = u => !!u.ordine && u.ordine.tipo === 'tieni';
  const verso = (a, b) => Math.atan2(b.x - a.x, b.y - a.y);
  const volta = (u, dove, dt, v = 7) => { const d = angolo(u.verso, dove); u.verso += Math.sign(d) * Math.min(Math.abs(d), v * dt); };
  const vai = (u, dir, v, dt) => { u.x += Math.sin(dir) * v * dt; u.y += Math.cos(dir) * v * dt; u.vel = v; };

  /* tra le case: chi si vede, e la strada per arrivare a chi non si vede. Senza terreno, sempre dritto */
  const vede = (a, b) => !terreno || dist(a, b) < 1.3 /* a contatto, attorno a uno spigolo, ci si raggiunge */ || terreno.vede(a, b);
  let conti = 0; /* quante strade si sono calcolate in questo passo: poche per volta, gli altri tengono per un attimo la direzione di prima */
  const strada = (u, b) => { if (!terreno || terreno.diretto(u, b)) return verso(u, b); const v = u.via;
    if (v && v.su === b && (orologio < v.fino || conti >= 3)) return v.dir; if (!v && conti >= 3) return u.verso;
    conti++; const d = terreno.rotta(u, b), dir = d === null ? verso(u, b) : d; u.via = { su: b, dir, fino: orologio + .15 + (u.id % 7) * .02 }; return dir; };
  const meta = u => uscite && terreno && uscite[u.lato];
  /* nessuno resta dentro un muro: si scivola lungo la parete, o si torna dov'era */
  function confini() { for (const u of U) { if (u.lx === undefined) { u.lx = u.x; u.ly = u.y; }
    if (!terreno.libero(u.x, u.y)) { if (terreno.libero(u.x, u.ly)) u.y = u.ly; else if (terreno.libero(u.lx, u.y)) u.x = u.lx; else { u.x = u.lx; u.y = u.ly; u.vel = 0; } } u.lx = u.x; u.ly = u.y; } }

  /* da che parte scappare: lontano da tutti i nemici vicini. null = già al sicuro, false = strada chiusa */
  function scampo(u) {
    let x = 0, y = 0, m = 1e9; const addosso = [];
    for (const e of U) { if (e.lato === u.lato || !vivo(e) || e.stato === 'fugge') continue; const d = dist(u, e); m = Math.min(m, d); if (d < 14) { x += (u.x - e.x) / (d * d + .1); y += (u.y - e.y) / (d * d + .1); } if (d < 2.4) addosso.push(e); }
    if (m > 30) return null;
    const dir = x || y ? Math.atan2(x, y) : verso({ x: 0, y: 0 }, u);
    return addosso.some(e => Math.abs(angolo(dir, verso(u, e))) < 1.3) ? false : dir;
  }

  /* il nemico più vicino che non abbia già due uomini addosso */
  function scegli(u) {
    /* un ordine «attacca» dice quale schiera: finché ce n'è in piedi, si cerca solo lì */
    const voluta = u.ordine && u.ordine.tipo === 'attacca' && u.ordine.bersaglio && U.some(e => e.lato !== u.lato && valido(e) && !e.nascosto && classe(e) === u.ordine.bersaglio) ? u.ordine.bersaglio : null;
    const addosso = new Map(); for (const a of U) if (a !== u && a.lato === u.lato && valido(a) && a.bersaglio && !a.inAttesa) /* chi aspetta il turno non occupa il posto */ addosso.set(a.bersaglio, (addosso.get(a.bersaglio) || 0) + 1);
    let meglio = null, m = 1e9, riserva = null, r = 1e9;
    const resistono = U.some(e => e.lato !== u.lato && valido(e));
    for (const e of U) { if (e.lato === u.lato || !vivo(e) || e.nascosto || voluta && classe(e) !== voluta || e.stato === 'fugge' && (u.lena <= 0 || dist(u, e) > (resistono ? 6 : 25))) continue; const n = addosso.get(e) || 0, d = dist(u, e) + (vede(u, e) ? 0 : 12) + n * 1.5 - (u.bersaglio === e ? .8 : 0); if (n < 2) { if (d < m) { m = d; meglio = e; } } else if (d < r) { r = d; riserva = e; } }
    u.bersaglio = meglio || riserva; u.inAttesa = !meglio; u.scelta = caso(.6, 1.4);
  }

  /* il cavaliere scende di sella: per il cavallo abbattuto, o perché è caduto lui */
  function smonta(u, abbattuto) {
    u.montato = false; u.bestia = { x: u.x, y: u.y, verso: u.rotta ?? u.verso, vel: 0, stato: abbattuto ? 'caduto' : 'fugge', t: 0 }; bestie.push(u.bestia);
    if (abbattuto) { u.arma = armi.lancia; u.x += Math.cos(u.verso) * 1.1; u.y -= Math.sin(u.verso) * 1.1; }
  }

  /* il giocatore a terra col cavallo ucciso: un colpo lo prende anche lui, e resta stordito un momento */
  function disarciona(b) { if (!b.montato) return; smonta(b, true); b.vel = 0; b.salute = Math.max(1, b.salute - 1); b.stordito = 1.8; rifai(b, 'colpito'); }

  function ferisci(b, danno, da) {
    if (b.giocatore) { /* para se tiene alta la guardia verso chi colpisce */
      if (b.guardia && da && Math.abs(angolo(b.verso, verso(b, da))) < 1.2) { b.parate = (b.parate || 0) + 1; return; }
      if (b.montato && b.vel > 4.5 && caso() < .4) return; /* al galoppo si è un bersaglio difficile */
      if (b.montato && caso() < .5) { b.colpi = (b.colpi || 0) + 1; b.cavallo -= danno; if (b.cavallo <= 0) disarciona(b); return; }
      b.salute -= danno; b.colpi = (b.colpi || 0) + 1; if (b.salute <= 0) { b.salute = 0; if (b.montato) smonta(b, false); rifai(b, 'caduto'); b.vel = 0; } return; }
    if (b.montato && caso() < .5) { b.cavallo -= danno; if (b.cavallo > 0) return; smonta(b, true); b.colpo = null; b.vel = 0; if (b.stato !== 'fugge') rifai(b, 'colpito'); return; }
    b.salute -= danno; b.colpo = null;
    if (b.salute <= 0) { if (b.montato) smonta(b, false); rifai(b, 'caduto'); b.bersaglio = null; b.vel = 0; }
    else if (b.montato) return; /* in sella non si arretra */
    else if (b.stato !== 'fugge') { rifai(b, 'colpito'); b.arretra = caso() < .5 ? caso(.3, .9) : 0; }
  }

  /* chi ha un'asta lunga puntata contro il cavallo lanciato lo ferisce: più sono fitti, più rischia chi carica */
  function picche(u) {
    for (const e of U) { if (!u.montato || u.vel < 4.5) return;
      if (e.lato === u.lato || e.montato || !valido(e) || e.arma.tiro || e.arma.portata < 1.7 || e.stato === 'colpito' || u.sfidati.has(e) || dist(u, e) > 2.6 || Math.abs(angolo(e.verso, verso(e, u))) > 1.1 || Math.abs(angolo(u.rotta ?? u.verso, verso(u, e))) > .7) continue;
      u.sfidati.add(e); /* una volta per passaggio */
      /* lance serrate: almeno due compagni a fianco, e il cavallo si arresta */
      const serrato = e.ordine && U.filter(o => o !== e && o.lato === e.lato && !o.montato && valido(o) && !o.arma.tiro && o.stato !== 'attacca' && dist(o, e) < 2.6).length >= 2;
      if (serrato) u.vel *= .35;
      if (caso() < (serrato ? .6 : PICCA)) { u.cavallo -= 2; if (u.cavallo <= 0) { if (u.giocatore) disarciona(u); else { smonta(u, true); u.colpo = null; u.vel = 0; rifai(u, 'colpito'); } } else if (u.giocatore) u.colpi = (u.colpi || 0) + 1; } }
  }

  /* carica, colpo, si attraversa e ci si allontana, poi si torna */
  function cavaliere(u, dt) {
    const galoppa = (verso_, voglia) => { volta(u, verso_, dt, u.vel > 4 ? 1.1 : 2.6); u.vel += Math.max(-7 * dt, Math.min(2.8 * dt, voglia - u.vel)); u.x += Math.sin(u.verso) * u.vel * dt; u.y += Math.cos(u.verso) * u.vel * dt; };
    const andatura = () => u.vel < .3 ? 'fermo' : u.vel < 2.2 ? 'avanza' : u.vel < 5 ? 'trotto' : 'corsa';
    if (u.stato === 'attacca') {
      const c = u.colpo; galoppa(u.verso, u.fase === 'carica' ? u.vel : 6.9); picche(u); if (!u.montato) return;
      if (c && !c.fatto && u.t >= c.arma.colpo) { c.fatto = true; const b = c.su;
        if (vivo(b) && dist(u, b) < c.arma.portata + .9 && Math.abs(angolo(u.verso, verso(u, b))) < 1.2 && caso() < (u.vel > 4.5 ? .8 : c.arma.mira)) {
          const urto = u.vel > 4.5; ferisci(b, urto ? 2 : 1, u);
          if (urto) { u.vel *= .7; } }
        u.fase = 'via'; u.giro = caso(2, 3.5); }
      if (u.montato && u.stato === 'attacca' && u.t >= u.arma.durata) { u.colpo = null; u.attesa = caso(...u.arma.pausa); stato(u, andatura()); }
      return; }
    picche(u); if (!u.montato) return;
    if (u.fase === 'via') { u.giro -= dt; stato(u, andatura()); galoppa(u.verso, 6.9); if (u.giro <= 0) { u.fase = 'carica'; u.sfidati.clear(); } return; }
    if (u.scelta <= 0 || !u.bersaglio || !valido(u.bersaglio)) scegli(u);
    const b = u.bersaglio; if (!b) { galoppa(u.verso, 0); return stato(u, andatura()); }
    const d = dist(u, b), dir = verso(u, b), storto = Math.abs(angolo(u.verso, dir));
    if (storto < .45 && d < u.vel * u.arma.colpo + u.arma.portata && d < 9 && u.attesa <= 0) { rifai(u, 'attacca'); u.colpo = { su: b, arma: u.arma, fatto: false }; return; }
    if (d < 5 && storto > 1.4) { u.fase = 'via'; u.giro = caso(1.5, 2.5); return; } /* il bersaglio è dietro: ci si allontana per rigirarsi */
    stato(u, andatura()); galoppa(dir, storto < .8 ? 6.9 : 3.5);
  }

  function scocca(u, b) {
    const d = dist(u, b), coperto = b.scudo && Math.abs(angolo(b.verso, verso(b, u))) < 1.2;
    const segno = caso() < u.arma.mira * Math.min(1.3, 20 / (d + 10)) * (coperto ? .5 : 1) * (b.montato ? 1.3 : 1);
    const q = { da: u, x0: u.x, y0: u.y, x1: b.x + (segno ? 0 : caso(-2, 2)), y1: b.y + (segno ? 0 : caso(-2, 2)), t: 0, volo: d / 45, su: segno ? b : null, danno: u.arma.danno };
    const parete = terreno && terreno.impatto(u, { x: q.x1, y: q.y1 }); if (parete) { q.x1 = parete.x; q.y1 = parete.y; q.su = null; q.volo = dist(u, parete) / 45; } /* si pianta nel muro */
    dardi.push(q);
  }

  /* chi tira: resta a distanza, ricarica, e da vicino si difende con l'arma di riserva. Restituisce false se tocca al corpo a corpo */
  function tiratore(u, b, d, dir, dt) {
    if (d < 3.5) return false;
    if (!vede(u, b)) { volta(u, dir, dt); stato(u, 'corsa'); vai(u, dir, CORSA * u.passo, dt); return true; }
    if (d < 7) { volta(u, dir, dt); stato(u, 'avanza'); vai(u, dir + Math.PI, PASSO * .8 * u.passo, dt); u.vel = -u.vel; return true; }
    if (d > u.arma.gittata) { stato(u, d > 60 ? 'corsa' : 'avanza'); vai(u, dir, (d > 60 ? CORSA : PASSO) * u.passo, dt); return true; }
    volta(u, dir, dt);
    if (u.carica > 0) { stato(u, 'ricarica'); u.carica -= dt; return true; }
    stato(u, 'fermo'); if (u.attesa <= 0 && orologio > u.pronto && Math.abs(angolo(u.verso, dir)) < .2) { rifai(u, 'tiro'); u.colpo = { su: b, fatto: false }; }
    return true;
  }

  function attacca(u, b) {
    rifai(u, 'attacca'); u.vel = 0;
    const frontale = Math.abs(angolo(b.verso, verso(b, u))) < 1.7, libero = b.stato !== 'attacca' && b.stato !== 'colpito' && b.stato !== 'tiro' && valido(b);
    const para = !b.giocatore && frontale && libero && caso() < (b.arma.tiro ? b.riserva.parata : b.arma.parata + (tiene(b) ? .12 : 0)); /* chi tiene il posto si copre meglio */
    const a = u.arma.tiro ? u.riserva : u.arma;
    u.colpo = { su: b, arma: a, para, segno: !para && caso() < a.mira, fatto: false, parato: false };
  }

  function risolvi(u) {
    const c = u.colpo, b = c.su, a = c.arma;
    if (c.para && !c.parato && u.t >= a.colpo - .25) { c.parato = true; if (vivo(b) && b.stato !== 'attacca' && b.stato !== 'colpito') rifai(b, 'para'); }
    if (c.fatto || u.t < a.colpo) return;
    c.fatto = true;
    if (!c.segno || !vivo(b) || !vede(u, b) || dist(u, b) > a.portata + .4 + (b.montato ? .7 : 0)) return;
    ferisci(b, a.danno, u);
  }

  function uomo(u, dt, perdite) {
    u.t += dt; u.scelta -= dt; u.attesa -= dt;
    if (u.stato === 'caduto') return;
    if (u.giocatore) { if (u.montato) picche(u); if (u.stordito > 0) u.stordito -= dt; if ((u.stato === 'colpito' || u.stato === 'para') && u.t >= DURATE[u.stato]) stato(u, 'fermo'); return; }
    if (u.stato !== 'fugge' && !u.disperato && perdite[u.lato] > u.coraggio) { rifai(u, 'fugge'); u.bersaglio = u.colpo = null; }
    if (u.stato === 'fugge') {
      if (u.montato) { const via = scampo(u); if (via === null) { u.vel = 0; return; } volta(u, via === false ? u.verso : via, dt, 1.6); vai(u, u.verso, 6.9, dt); return; }
      let via = scampo(u); const fuori = meta(u);
      if (fuori && via !== false) via = dist(u, fuori) < 12 ? null : strada(u, fuori); /* tra le case si scappa verso i propri */
      if (via === null) { u.vel = 0; return; } /* è lontano: si ferma */
      if (via === false) { u.disperato = true; u.attesa = caso(.2, .6); u.bersaglio = null; stato(u, 'fermo'); return; } /* accerchiato: si volta e si batte */
      volta(u, via, dt); vai(u, via, FUGA * u.passo, dt); return; }
    if (u.montato) { if (orologio < u.riflessi) return; if (tiene(u) && u.stato !== 'attacca') { raduna(u, dt); return; } cavaliere(u, dt); return; }
    if (u.stato === 'attacca') {
      /* il colpo a chi scappa si porta correndogli dietro */
      const preda = u.colpo && u.colpo.su; if (preda && preda.stato === 'fugge' && u.t < u.colpo.arma.colpo && dist(u, preda) > 1) vai(u, verso(u, preda), Math.min(preda.vel, CORSA), dt); else u.vel = 0;
      if (u.colpo) risolvi(u); const a = u.colpo ? u.colpo.arma : u.riserva || u.arma; if (u.t >= a.durata) { u.colpo = null; u.attesa = caso(...a.pausa); stato(u, 'fermo'); } return; }
    if (u.stato === 'tiro') { const c = u.colpo; if (c && !c.fatto && u.t >= u.arma.colpo) { c.fatto = true; if (vivo(c.su)) scocca(u, c.su); u.carica = u.duraRicarica = caso(...u.arma.ricarica); }
      if (u.t >= u.arma.durata) { u.colpo = null; u.attesa = caso(.2, .8); stato(u, 'fermo'); } return; }
    if (u.stato === 'colpito' || u.stato === 'para') { if (u.arretra > 0) { const d = Math.min(u.arretra, dt * 1.2); vai(u, u.verso + Math.PI, d / dt, dt); u.arretra -= d; }
      if (u.t >= DURATE[u.stato]) { u.attesa = Math.max(u.attesa, u.stato === 'para' ? caso(.1, .5) : caso(.3, .8)); stato(u, 'fermo'); } return; }
    u.vel = 0;
    if (orologio < u.riflessi) return;
    if (tiene(u)) { tieni(u, dt); return; }
    if (u.scelta <= 0 || !u.bersaglio || !valido(u.bersaglio)) scegli(u);
    const b = u.bersaglio; if (!b) return stato(u, 'fermo');
    const d = dist(u, b), vista = vede(u, b), dir = strada(u, b);
    if (u.arma.tiro && tiratore(u, b, d, dir, dt)) return;
    volta(u, dir, dt);
    const insegue = b.stato === 'fugge'; if (insegue) u.lena -= dt; /* dopo un poco si stanca e lascia perdere */
    const arma = u.arma.tiro ? u.riserva : u.arma, fermati = u.inAttesa ? 3.2 : arma.portata * .85 + (b.montato ? .7 : 0);
    if (d > fermati || !vista) { const corre = d > 7 || insegue || !vista; stato(u, corre ? 'corsa' : 'avanza'); vai(u, dir, (corre ? CORSA : PASSO) * u.passo, dt); }
    else { stato(u, 'fermo'); if (!u.inAttesa && u.attesa <= 0 && Math.abs(angolo(u.verso, dir)) < .35) attacca(u, b); }
  }

  /* «tieni»: si sta al posto, si colpisce chi arriva a tiro, non lo si insegue; chi tira, tira da dove sta */
  function tieni(u, dt) {
    const o = u.ordine, posto = o.posto || (o.posto = { x: u.x, y: u.y }); let b = null, m = 1e9;
    for (const e of U) if (e.lato !== u.lato && valido(e) && !e.nascosto) { const d = dist(u, e); if (d < m && vede(u, e)) { m = d; b = e; } }
    u.bersaglio = b;
    if (u.arma.tiro) { if (b && m < 3.5) { volta(u, verso(u, b), dt); stato(u, 'fermo'); if (u.attesa <= 0) attacca(u, b); return; }
      if (dist(u, posto) <= 1.2 && b && m <= u.arma.gittata && tiratore(u, b, Math.max(m, 7), verso(u, b), dt)) return; }
    else if (b && m < 5 && dist(b, posto) < 5) { const dir = verso(u, b); volta(u, dir, dt);
      if (m > u.arma.portata * .85 + (b.montato ? .7 : 0)) { stato(u, 'avanza'); vai(u, dir, PASSO * u.passo, dt); return; }
      stato(u, 'fermo'); if (u.attesa <= 0 && Math.abs(angolo(u.verso, dir)) < .35) attacca(u, b); return; }
    const d = dist(u, posto);
    if (d > .5) { const dir = strada(u, posto), corre = d > 5; volta(u, dir, dt); stato(u, corre ? 'corsa' : 'avanza'); vai(u, dir, (corre ? CORSA : PASSO) * u.passo, dt); }
    else { stato(u, 'fermo'); volta(u, b && m < 14 ? verso(u, b) : o.verso ?? u.verso, dt, 3); }
  }
  /* a cavallo, «tieni»: si torna al posto e lì si aspetta */
  function raduna(u, dt) {
    const posto = u.ordine.posto || (u.ordine.posto = { x: u.x, y: u.y }), d = dist(u, posto);
    const voglia = u.ordine.voglia !== undefined ? Math.min(u.ordine.voglia + (d > 6 ? 2 : 0), d < 1.5 && u.ordine.voglia < 1 ? 0 : 8.5) : d < 3 ? 0 : d < 12 ? 2 : 5.5; if (voglia) volta(u, verso(u, posto), dt, 2.2); else volta(u, u.ordine.verso ?? u.verso, dt, 1.5);
    u.vel += Math.max(-7 * dt, Math.min(2.8 * dt, voglia - u.vel)); u.x += Math.sin(u.verso) * u.vel * dt; u.y += Math.cos(u.verso) * u.vel * dt;
    stato(u, u.vel < .3 ? 'fermo' : u.vel < 2.2 ? 'avanza' : 'trotto');
  }

  /* nessuno passa attraverso un altro; il cavallo pesa di più e butta di lato chi trova */
  function scosta() {
    for (let i = 0; i < U.length; i++) { const a = U[i]; if (!vivo(a)) continue;
      for (let j = i + 1; j < U.length; j++) { const b = U[j]; if (!vivo(b)) continue; let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy), min = (a.montato ? .95 : .425) + (b.montato ? .95 : .425); if (d >= min) continue;
        if (d < 1e-4) { dx = 1; dy = 0; } const k = (min - d) / (d || 1), ma = a.montato ? 6 : 1, mb = b.montato ? 6 : 1, qa = mb / (ma + mb), qb = ma / (ma + mb);
        /* chi gioca in sella non si lascia spostare dai suoi, e poco dai nemici: se no il cavallo va dove vogliono gli altri */
        const mio = a.giocatore && a.montato ? a : b.giocatore && b.montato ? b : null;
        if (!mio) { a.x -= dx * k * qa; a.y -= dy * k * qa; b.x += dx * k * qb; b.y += dy * k * qb; }
        else { const altro = mio === a ? b : a, q = altro.lato === mio.lato ? 1 : altro.montato ? .8 : .93, s = mio === a ? 1 : -1; altro.x += s * dx * k * q; altro.y += s * dy * k * q; mio.x -= s * dx * k * (1 - q); mio.y -= s * dy * k * (1 - q); }
        /* travolto da un cavallo lanciato */
        const [c, p] = a.montato ? [a, b] : [b, a];
        if (c.montato && !p.montato && c.lato !== p.lato && c.vel > 4.5 && p.stato !== 'colpito' && p.stato !== 'fugge') { rifai(p, 'colpito'); p.colpo = null; p.arretra = .6; c.vel *= .92; } } }
  }

  /* tende, carri e simili: cerchi in cui non si entra */
  function aggira() { for (const u of U) if (vivo(u)) for (const o of ostacoli) { const dx = u.x - o.x, dy = u.y - o.y, d = Math.hypot(dx, dy), min = o.r + (u.montato ? .8 : .35); if (d < min && d > 1e-4) { /* di sbieco, per girarci attorno */ const k = (min - d) / d; u.x += dx * k - dy / d * .03; u.y += dy * k + dx / d * .03; } } }

  function passo(dt) {
    orologio += dt; conti = 0;
    const perdite = {}; for (const l in totali) perdite[l] = 1 - inPiedi(+l) / totali[l];
    for (const u of U) uomo(u, dt, perdite);
    for (let i = dardi.length - 1; i >= 0; i--) { const q = dardi[i]; q.t += dt; if (q.t < q.volo) continue; if (q.su && vivo(q.su)) ferisci(q.su, q.danno, q.da); dardi.splice(i, 1); }
    scosta(); aggira(); if (terreno) confini();
    for (const c of bestie) { if (c.stato === 'caduto') continue; c.t += dt; c.vel = c.t < 5 ? 5 : 0; if (!c.vel) c.stato = 'fermo'; c.x += Math.sin(c.verso) * c.vel * dt; c.y += Math.cos(c.verso) * c.vel * dt; }
    const restano = Object.keys(totali).map(Number).filter(l => inPiedi(l)); /* chi è accerchiato può tornare a battersi: l'esito si ricalcola */
    esito = restano.length < 2 ? { vince: restano.length ? restano[0] : null, dopo: esito ? esito.dopo : orologio } : null;
  }
  /* rinforzi, e il crollo di una parte: tutti in fuga */
  const aggiungi = nuovi => nuovi.map(n => { const u = nuovo(n, U.length); U.push(u); totali[u.lato] = (totali[u.lato] || 0) + 1; return u; });
  const rotta = lato => { for (const u of U) if (u.lato === lato && valido(u) && !u.giocatore) { rifai(u, 'fugge'); u.bersaglio = u.colpo = u.ordine = null; u.riflessi = 0; } };
  return { passo, uomini: U, dardi, bestie, inPiedi, ferisci, aggiungi, rotta, classe, get esito() { return esito; }, get tempo() { return orologio; } };
}

/* due schiere una di fronte all'altra, su più righe: tiratori in fondo, cavalieri alle ali.
   mix = { tipo: peso }, oppure due, una per parte; la seconda parte può avere un numero diverso (perParte = [a, b]) */
function schierate(perParte, { distanza = 16, riga = 10, seme = 1, mix = { fante: 1 } } = {}) {
  const o = [];
  for (const lato of [0, 1]) {
    const n = Array.isArray(perParte) ? perParte[lato] : perParte, m = Array.isArray(mix) ? mix[lato] : mix, segno = lato ? 1 : -1;
    const tot = Object.values(m).reduce((a, b) => a + b, 0), tipi = [];
    for (const t of ['fante', 'popolano', 'balestriere']) if (m[t]) for (let k = Math.round(n * m[t] / tot); k > 0 && tipi.length < n; k--) tipi.push(t);
    const cav = m.cavaliere ? Math.min(n - tipi.length, Math.round(n * m.cavaliere / tot)) : 0;
    while (tipi.length < n - cav) tipi.push(Object.keys(m).find(t => t !== 'cavaliere') || 'fante');
    const largo = Math.min(riga, tipi.length) * 1.25 / 2;
    tipi.forEach((tipo, i) => { const r = Math.floor(i / riga), q = Math.min(riga, tipi.length - r * riga), k = i % riga;
      o.push({ lato, x: (k - (q - 1) / 2) * 1.25 + ((seme + i * 7 + lato) % 5 - 2) * .06, y: segno * (distanza / 2 + r * 1.3), verso: lato ? Math.PI : 0, tipo }); });
    /* senza fanti i cavalieri stanno in linea al centro, altrimenti metà per ala */
    for (let i = 0; i < cav; i++) { const perAla = tipi.length ? Math.ceil(cav / 2) : cav, k = i % perAla, r = tipi.length ? Math.floor(k / 5) : Math.floor(i / 10), ala = i < perAla ? -1 : 1;
      const x = tipi.length ? ala * (largo + 4 + (k % 5) * 2.4) : (i % 10 - (Math.min(cav, 10) - 1) / 2) * 2.6;
      o.push({ lato, x, y: segno * (distanza / 2 + (tipi.length ? 2 : 8) + r * 3.5), verso: lato ? Math.PI : 0, tipo: 'cavaliere' }); }
  }
  return o;
}

G.Combattimento = { crea, schierate };
})(typeof window !== 'undefined' ? window : globalThis);
