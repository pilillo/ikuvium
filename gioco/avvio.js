/* Collega motore, interfaccia e città 3D. Usa solo l'interfaccia pubblica di window.citta e window.ui. */
(function () {
'use strict';
const COMANDI = [['W A S D, frecce', 'muoversi'], ['Trascinare', 'guardare intorno'], ['Maiusc', 'correre; in sella, galoppo'], ['F', 'parlare, o cominciare un’attività'], ['1 – 4', 'scegliere una risposta'], ['C', 'salire e scendere dal cavallo'], ['L', 'legare e slegare il cavallo'], ['V', 'cambiare vista'], ['M', 'mappa delle missioni'], ['J', 'diario'], ['Esc', 'pausa']];
function pronto() { if (window.citta && window.ui && window.modelliPronti) return carica(() => avvia(window.citta, window.ui)); setTimeout(pronto, 200); }
/* le missioni dell'indice, una alla volta; una che manca non ferma il gioco */
function carica(poi, k = 0) { if (!window.Attivita) { const s = document.createElement('script'); s.src = 'gioco/attivita.js'; s.onload = () => carica(poi, k); s.onerror = () => console.error('Manca gioco/attivita.js'); document.body.append(s); return; } const f = (window.MISSIONI_FILE || [])[k]; if (!f) return poi(); const s = document.createElement('script'); s.src = 'missioni/' + f; s.onload = () => carica(poi, k + 1); s.onerror = () => { console.error('Missione mancante: ' + f); carica(poi, k + 1); }; document.body.append(s); }

function avvia(C, ui) {
  const G = window.Gioco, U = G.creaInterfaccia(document.querySelector('main')), MONDO = G.mondi[0], CHIAVE = 'ikuvium.partita.' + MONDO.id;
  const errori = G.controlla(MONDO, G.missioni); if (errori.length) console.error('Da correggere:\n' + errori.join('\n'));
  const fatte = {}; /* una figura per persona, tenuta da parte: rifarla costa */
  let ripresa = null; /* la strada da riprendere dopo un incontro */
  let inProva = false, viaggio = null, M = null, attivo = false, battuta = null, eraTerza = false, vicino = null, figure = {}, posti = {}, fermo = 0;
  const persone = new window.THREE.Group(); C.scena.add(persone);
  /* persone solide (folla.js, se c'è): la posizione di base resta la nostra, chi spinge sposta solo la figura */
  C.folla && C.folla.aggiungi(l => { if (attivo && !inProva) for (const id in figure) { const q = postoDi(id), w = lavori[id]; l.push({ o: figure[id].gruppo, p: w ? [q[0] + w.dx, q[1] + w.dy] : q, fisso: !!(w && w.m.fermo) }); } });

  const leggi = () => { try { return JSON.parse(localStorage.getItem(CHIAVE)); } catch (e) { return null; } };
  /* la partita sta nella memoria del browser */
  const salva = () => { if (!M || !attivo || inProva) return; const g = C.giocatore; M.stato.posto = [g.x, g.y, g.yaw * 180 / Math.PI, g.sella]; const c = C.cavallo; M.stato.cavallo = c ? { stato: c.stato, x: c.x, y: c.y, yaw: c.yaw } : null; try { localStorage.setItem(CHIAVE, JSON.stringify(M.stato)); } catch (e) { /* senza memoria del browser si gioca lo stesso */ } };

  /* un punto libero vicino a quello chiesto: allarga a spirale finché trova spazio tutto intorno */
  /* i muri del teatro antico non sono in citta.ostacolo: ci si finirebbe dentro, al buio e senza uscita */
  const nelTeatro = p => { const t = C.mon.teatro; return !!t && Math.hypot(p[0] - t.C[0], p[1] - t.C[1]) < 42; }; /* la pianta è a ferro di cavallo: conta il cerchio che la racchiude */
  const sgombro = (p, r) => !nelTeatro(p) && !C.ostacolo(...p) && [0, 1, 2, 3, 4, 5, 6, 7].every(k => !C.ostacolo(p[0] + Math.cos(k * .785) * r, p[1] + Math.sin(k * .785) * r));
  const nelPoligono = (P, [x, y]) => P.reduce((d, a, i) => { const b = P[(i || P.length) - 1]; return a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] ? !d : d; }, false);
  const libero = (x, y, raggio = 1.5, fuori = null) => { for (let r = 0; r < 120; r += 1.5) for (let a = -1.57; a < 4.7; a += r ? 2.5 / r : 7) { const p = [x + Math.cos(a) * r, y + Math.sin(a) * r]; if (!(fuori && nelPoligono(fuori, p)) && sgombro(p, raggio)) return p; } return [x, y]; };
  /* di un castello si resta fuori dal recinto: dentro non ci si arriva */
  const dove = id => { if (!posti[id]) { const l = M.luoghi[id], mon = l.mon && C.mon[l.mon], b = mon ? mon.C : l.punto, s = l.scarto || [0, 0]; posti[id] = l.esatto ? b : libero(b[0] + s[0], b[1] + s[1], 4, mon && mon.castello ? mon.P : null); /* esatto: il punto è già stato misurato da chi ha costruito il posto */ } return posti[id]; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const metti = (p, az, alza) => { C.metti(p[0], p[1], az, alza); ui.passoUI(); };
  /* ---- il tempo si deve vedere: chi ha parlato con noi prima di un salto si è spostato ed è invecchiato ---- */
  let ultimo = null; /* con chi si è parlato per ultimo, dopo l'ultimo salto */
  const postoDelle = {};
  function postoDi(id) {
    const p = M.persone[id], n = (M.stato.spostati || {})[id] || 0; let posto = dove(p.luogo);
    for (let k = 1; k <= n; k++) { const c = id + '/' + p.luogo + '/' + k; if (!postoDelle[c]) { const b = dove(p.luogo), a = [...id].reduce((s, x) => s + x.charCodeAt(0), 0) % 6 + k * 2.4; let q = posto;
        /* almeno otto passi da dove stava prima: si gira attorno al luogo finché c'è posto */
        for (let g = 0; g < 16 && dist(q, posto) < 8; g++) q = libero(b[0] + Math.cos(a + g * .8) * (11 + g), b[1] + Math.sin(a + g * .8) * (11 + g), 2);
        postoDelle[c] = q; } posto = postoDelle[c]; }
    return posto;
  }
  const misto = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, '0')).join('');
  /* l'aspetto di oggi: gli anni passati da quando lo si è conosciuto ingrigiscono e cambiano l'abito */
  function aspettoDi(id) {
    const a = M.persone[id].aspetto || {}, dal = (M.stato.visti || {})[id], anni = dal === undefined ? 0 : M.stato.anno - dal, n = (M.stato.spostati || {})[id] || 0;
    if (!n || anni < 1) return a;
    const k = Math.min(1, anni / 14), r = { ...a, tunica: misto(a.tunica || '#6a5a44', n % 2 ? '#3a3a40' : '#7a6440', .45), cappuccio: misto(a.cappuccio || '#4a3b2c', '#8d877c', .2 + k * .4) };
    if (anni >= 3) { r.capelli = misto(a.capelli || '#3a2a18', '#c9c4ba', k); if (a.barba !== 0) r.barba = Math.min(1.6, (a.barba === undefined ? .6 : a.barba) + .25 + k * .4); r.scala = (a.scala || 1) * (1 - k * .035); }
    return r;
  }
  /* un salto è avvenuto: chi si era incontrato si sposta, e si ricomincia a contare */
  function passaIlTempo() { const s = M.stato; s.spostati = s.spostati || {}; for (const id of s.parlati || []) s.spostati[id] = (s.spostati[id] || 0) + 1; s.parlati = []; }
  /* dove ricominciare dopo un salto senza un luogo suo, o troppo vicino a chi si è appena lasciato: verso la meta seguente */
  function altrove(vecchio) {
    const ora = M.seguita(), t = ora && ora.passo.meta, meta = t ? t.luogo ? dove(t.luogo) : postoDi(t.persona) : null;
    let a = meta && dist(meta, vecchio) > 8 ? Math.atan2(meta[1] - vecchio[1], meta[0] - vecchio[0]) : -1.57;
    for (const giro of [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.14]) { const p = libero(vecchio[0] + Math.cos(a + giro) * 22, vecchio[1] + Math.sin(a + giro) * 22, 2); if (dist(p, vecchio) > 14 && (!meta || dist(p, meta) > 15)) return { p, verso: meta || p }; }
    return { p: libero(vecchio[0] + 25, vecchio[1], 2), verso: meta || vecchio };
  }
  /* ---- la carriola: un passo con «carriola» la mette in mano; arrivati, si scarica con F (e il passo «arrivo» aspetta quello) ---- */
  let carriola = null, scarico = null;
  if (!window.creaCarriola) { const s = document.createElement('script'); s.src = 'gioco/carriola.js'; s.onerror = () => console.error('Manca gioco/carriola.js'); document.body.append(s); }
  function fabbricaCarriola() { const T3 = window.THREE, q = window.creaCarriola(T3); C.scena.add(q.g);
    /* si solleva per le stanghe girando sull’asse della ruota */
    const perno = new T3.Group(), cassa = new T3.Group(); perno.position.set(0, .25, -.72); cassa.position.set(0, -.25, .72); while (q.g.children.length) cassa.add(q.g.children[0]); perno.add(cassa); q.g.add(perno);
    return { ...q, perno, prima: null, anno: 0, posata: false }; }
  function muoviCarriola() {
    const c = M && M.seguita(), p = c && c.passo, k = attivo && p && p.carriola && window.creaCarriola, gi = C.giocatore, inMano = !!k && !gi.sella;
    C.spinge(inMano);
    if (!k) { if (carriola) { carriola.g.visible = !!(carriola.posata && attivo && M.stato.anno === carriola.anno); if (carriola.posata) carriola.perno.rotation.x = 0; else carriola.prima = null; } return; }
    if (!carriola) carriola = fabbricaCarriola();
    const q = carriola, qui = [gi.x, gi.y]; q.posata = false; q.anno = M.stato.anno; q.g.visible = inMano;
    /* sta nelle mani: davanti a chi spinge, girata come lui; le stanghe all’altezza delle mani e la ruota per terra */
    const avanti = [Math.sin(gi.verso), Math.cos(gi.verso)], x = gi.x + avanti[0] * 1.18, y = gi.y + avanti[1] * 1.18, suolo = C.quota(x, y), piedi = C.quota(gi.x, gi.y), ruota = C.quota(gi.x + avanti[0] * 1.9, gi.y + avanti[1] * 1.9);
    q.g.position.set(x, ruota - 500, -y); q.g.rotation.y = -gi.verso;
    q.perno.rotation.x = -Math.asin(Math.max(.05, Math.min(.5, (piedi + .82 - ruota - .4) / 1.71)));
    const d = q.prima ? dist(q.prima, qui) : 0; if (d > .001) { if (d < 3) q.ruota.rotation.x -= d / .25; C.tocca(); } q.prima = qui;
  }
  function scarica() { const s = scarico; if (!s) return; scarico = null; if (carriola) carriola.posata = true; U.avviso('Pietre scaricate alle mura'); eventi(M.arriva(s)); salva(); }
  /* attività giocate (gioco/attivita.js): quella che si può cominciare qui, se c'è */
  let offerta = null, prima_ = 0;
  const A = window.Attivita.crea({ C, U, T3: window.THREE, dove: id => dove(id), libero: (x, y, r) => libero(x, y, r), riporta: (p, az) => metti(p, az), vale: (se, m) => M.vale(se, m), diario: (testo, m) => eventi(M.applica([{ diario: testo }], m)), riprendi: () => riprendi() });
  const metaDi = t => t.luogo ? dove(t.luogo) : postoDi(t.persona);
  function attivitaQui(qui) {
    for (const m of [M.seguita() && M.seguita().missione, ...M.attive()]) { if (!m) continue; const p = M.passoDi(m); if (!p.attivita) continue; const t = p.meta; if (t.persona && !M.persone[t.persona]) continue;
      if (dist(qui, metaDi(t)) < (t.luogo && M.luoghi[t.luogo].raggio || 6)) return { m, p }; }
    return null;
  }
  /* un dialogo appena chiuso che porta a un'attività lì dove si è (stessa persona, o a pochi passi): parte da sola, senza doverci riparlare */
  let daPartire = null;
  const passiOra = () => new Set(M.attive().map(m => m.id + ':' + M.passoDi(m).id));
  function appenaAperta(qui, prima) {
    for (const m of M.attive()) { const p = M.passoDi(m); if (!p.attivita || prima.has(m.id + ':' + p.id) || p.meta.persona && !M.persone[p.meta.persona]) continue;
      if (dist(qui, metaDi(p.meta)) < Math.max(10, p.meta.luogo && M.luoghi[p.meta.luogo].raggio || 0)) return { m, p }; }
    return null;
  }
  function comincia({ m, p }) {
    ferma(); const chi = p.meta.persona;
    A.apri(p.attivita, { missione: m, tentativi: M.tentativi(m.id), conta: () => { const n = M.tentativi(m.id, true); salva(); return n; }, parla: chi && M.persone[chi].dialogo ? () => parla(chi) : null,
      fine: vinta => { eventi(M.risolta(m.id, vinta)); salva(); } });
  }

  /* ---- il lavoro di ciascuno (mestieri.js): lo si trova che fa qualcosa, e smette quando ci si avvicina ---- */
  const lavori = {}; if (!window.Mestieri) { const s = document.createElement('script'); s.src = 'gioco/mestieri.js'; s.onerror = () => console.error('Manca gioco/mestieri.js'); s.onload = () => attivo && popola(); document.body.append(s); }
  /* da che parte lavora: dove ha spazio davanti per il banco, e meglio con le spalle a un muro */
  function versoDi(q) { let m = 0, voto = -1e9; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, u = [Math.sin(a), Math.cos(a)], libera = r => !C.ostacolo(q[0] + u[0] * r, q[1] + u[1] * r); let v = 0; for (const r of [.7, 1.2, 1.7, 2.6, 4]) v += libera(r) ? 1 : -3; for (const r of [1.2, 2, 3]) if (!libera(-r)) v += 1.2; v -= Math.abs(C.quota(q[0] + u[0], q[1] + u[1]) - C.quota(...q)) * 4; if (v > voto) { voto = v; m = a; } } return m; }
  function lavora(id, f, q) {
    const nome = window.Mestieri && window.Mestieri.di(id), a = aspettoDi(id); if (lavori[id] && lavori[id].nome === nome) { const w = lavori[id]; if (dist(w.q, q) > .1) { w.q = q; w.verso = versoDi(q); } if (Object.keys(w.m.mani).length) f.vesti({ ...a, mani: w.m.mani }); }
    else if (nome) { const m = window.Mestieri.crea(window.THREE, f, nome, a.scala || 1); lavori[id] = { nome, m, q, verso: versoDi(q), giro: null, dx: 0, dy: 0 }; f.vesti({ ...a, mani: m.mani }); }
    const w = lavori[id]; if (!w) return; const T = w.m.terra; T.userData.persona = true; T.position.set(q[0], C.quota(...q) - 500, -q[1]); T.rotation.y = -w.verso;
    /* banco e attrezzi seguono la pendenza, sennò da un lato restano per aria */
    { const u = [Math.sin(w.verso), Math.cos(w.verso)], h = r => C.quota(q[0] + u[0] * r, q[1] + u[1] * r); T.position.y += lim_(h(.75) - h(0), -.35, .35) * .9; }
    persone.add(T); w.giro = w.verso; f.gruppo.rotation.y = -w.verso;
  }
  const lim_ = (v, a, b) => Math.max(a, Math.min(b, v)), stretto = a => Math.atan2(Math.sin(a), Math.cos(a));
  function anima(dt) {
    const g = C.giocatore; let mosso = false;
    for (const id in figure) { const w = lavori[id]; if (!w) continue; const q = postoDi(id), d = dist([g.x, g.y], q); if (d > 70) continue; const f = figure[id], ascolta = d < 4.2 || !!battuta && battuta.persona === id, verso = Math.atan2(g.x - q[0] - w.dx, g.y - q[1] - w.dy);
      /* chi è in piedi si volta tutto; chi sta seduto o in ginocchio gira il capo, e il corpo solo quanto serve */
      const dritto_ = w.verso + w.m.scarto.verso, scarto = stretto(verso - w.verso), meta = !ascolta ? dritto_ : w.m.fermo ? w.verso + Math.sign(scarto) * Math.max(0, Math.abs(scarto) - .7) : verso;
      w.giro += stretto(meta - w.giro) * Math.min(1, dt * (ascolta ? 6 : 3.5)); f.gruppo.rotation.y = -w.giro; const testa = ascolta ? -stretto(verso - w.giro) : 0;
      w.dx = Math.cos(w.verso) * w.m.scarto.x; w.dy = -Math.sin(w.verso) * w.m.scarto.x; if (w.m.scarto.x) { const x = q[0] + w.dx, y = q[1] + w.dy; if (d > 9) f.gruppo.position.set(x, C.quota(x, y) - 500, -y); else f.gruppo.position.y = C.quota(x, y) - 500; }
      w.m.passo(dt, { ascolta, testa }); mosso = true; }
    if (mosso) C.tocca();
  }

  function popola() {
    persone.clear(); figure = {}; U.etichette.textContent = '';
    if (!attivo) return C.tocca();
    for (const [id] of M.presenti()) { const q = postoDi(id), f = fatte[id] || (fatte[id] = (window.creaFiguraAlta || window.creaFigura)(window.THREE)); f.pronta = () => { f.posa(0, 0, false); C.tocca(); }; f.vesti(aspettoDi(id)); f.gruppo.visible = true; f.posa(0, 0, false); f.gruppo.position.set(q[0], C.quota(...q) - 500, -q[1]); persone.add(f.gruppo); figure[id] = f; lavora(id, f, q); }
    C.tocca();
  }

  /* ---- menu ---- */
  /* la prima pagina: il centro storico com'è oggi, che chi conosce Gubbio riconosce; la camera gli gira attorno piano */
  const MUTO = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let casa = 0, giro = 0;
  function inquadra(t) { const s = innerWidth < 700; C.vai(s ? [10, 90] : [-70, 70], s ? 470 : 390, 214 + (MUTO ? 0 : 16 * Math.sin(t / 26000)), .5, 0); }
  function principale() {
    ferma(); if (!casa) { lascia(); C.aggiorna(C.OGGI); casa = performance.now(); inquadra(0); ui.passoUI(); }
    const s = leggi();
    U.pannello({ titolo: MONDO.titolo, classe: 'g-casa', voci: [s && { testo: `Continua (${s.anno})`, fa: () => inizia(s) }, { testo: 'Nuova partita', fa: () => s ? conferma() : inizia(null) }, ...(window.Spedizioni ? [{ testo: 'Spedizioni e battaglie', fa: spedizioni }] : []), vGrafica(principale), { testo: 'Comandi', fa: () => comandi(principale) }, vMusica(principale), { testo: 'Crediti e licenze', fa: () => crediti(principale) }] });
  }
  /* le spedizioni ai castelli (spedizione.js): si giocano a sé, la partita salvata non si tocca */
  /* «Spedizioni e battaglie»: si rigioca ciò che si è già giocato nella storia, il resto si vede ma è disattivato. L'elenco sta fuori dal salvataggio:
     ricominciando da capo resta. Il trucco (1151 sulla tastiera, o sette tocchi sul titolo) le apre tutte. */
  const TRUCCO = '1151', CHIAVE_TUTTE = 'ikuvium.tutte', CHIAVE_GIOCATE = 'ikuvium.giocate';
  const giocate = () => { try { return new Set(JSON.parse(localStorage.getItem(CHIAVE_GIOCATE) || '[]')); } catch (e) { return new Set(); } };
  const segnaGiocate = ids => { try { const g = giocate(); ids.forEach(i => g.add(i)); localStorage.setItem(CHIAVE_GIOCATE, JSON.stringify([...g])); } catch (e) { /* senza memoria si gioca lo stesso */ } };
  const nelMenu = (nome, p) => ({ assedio: ['mura', 'sortita'], tordino: ['sanfabiano'], vallingegno: ['assedio'], rivolta: [`${p.giornata || 'rivolta'}_${p.parte}`] })[nome] || [nome];
  let tutte = false, cifre = ''; try { tutte = localStorage.getItem(CHIAVE_TUTTE) === 'si'; } catch (e) { /* senza memoria restano chiuse */ }
  const apriTutte = () => { if (tutte) return; tutte = true; try { localStorage.setItem(CHIAVE_TUTTE, 'si'); } catch (e) { /* vale fino alla ricarica */ } spedizioni(); };
  const trucco = k => { if (!/^\d$/.test(k) || !document.querySelector('.g-velo.g-spedizioni')) return; cifre = (cifre + k).slice(-TRUCCO.length); if (cifre === TRUCCO) { cifre = ''; apriTutte(); } };
  const spedizioni = () => { const g = giocate(); cifre = ''; U.pannello({ titolo: 'Spedizioni e battaglie', classe: 'g-spedizioni', sotto: tutte ? 'Tutte le prove sono aperte. Si giocano a parte: la tua storia resta dov’è.' : 'Ogni prova si apre quando la incontri nella storia. Si giocano a parte: la tua storia resta dov’è.', indietro: principale,
    voci: [...window.Spedizioni.voci.map(v => !tutte && !g.has(v.id) ? { testo: v.testo, chiusa: true } : ({ testo: v.testo, fa: () => { casa = 0; inProva = true; U.chiudiPannello(); const torna = () => { inProva = false; principale(); };
      window.Spedizioni.apri(v.id, torna).catch(e => { console.error(e); document.body.classList.remove('in-assedio'); torna(); }); } })), { testo: 'Indietro', fa: principale }] });
    let tocchi = 0; document.querySelector('.g-velo.g-spedizioni h2').onclick = () => { if (++tocchi === 7) apriTutte(); }; };
  const conferma = () => U.pannello({ titolo: 'Ricominciare da capo?', sotto: 'La partita salvata andrà persa.', indietro: principale, voci: [{ testo: 'No, torna indietro', fa: principale }, { testo: 'Sì, nuova partita', fa: () => inizia(null) }] });
  const comandi = torna => U.pannello({ titolo: 'Comandi', indietro: torna, corpo: [U.el('dl', {}, ...COMANDI.flatMap(([t, c]) => [U.el('dt', {}, t), U.el('dd', {}, c)]))], voci: [{ testo: 'Indietro', fa: torna }] });
  /* qualità grafica (qualita.js): cambiandola la pagina si ricarica; la partita è già salvata */
  const vGrafica = torna => ({ testo: 'Grafica: ' + window.QUALITA.nomi[window.QUALITA.livello].toLowerCase(), fa: () => U.pannello({ titolo: 'Qualità grafica', sotto: 'La pagina si ricarica.', indietro: torna, voci: [...Object.entries(window.QUALITA.nomi).map(([k, n]) => ({ testo: n + (k === window.QUALITA.livello ? ' (ora)' : ''), fa: () => k === window.QUALITA.livello ? torna() : window.QUALITA.scegli(k) })), { testo: 'Indietro', fa: torna }] }) });
  const vMusica = torna => window.ambiente && { testo: 'Musica e suoni: ' + (window.ambiente.acceso ? 'sì' : 'no'), fa: () => { window.ambiente.commuta(); torna(); } };
  const legame = (testo, href) => U.el('a', { href, target: '_blank', rel: 'noopener' }, testo);
  const crediti = torna => U.pannello({ titolo: 'Crediti e licenze', indietro: torna, classe: 'g-crediti', corpo: [U.el('dl', {}, ...[
    ['Il gioco', ['Ikuvium. Codice, modelli 3D, testi, musica e suoni realizzati per il gioco con l’aiuto di Claude (Anthropic) e Blender.']],
    ['Strade, mura, acque, piante', ['© ', legame('contributori OpenStreetMap', 'https://www.openstreetmap.org/copyright'), ', licenza ODbL. Dati modificati.']],
    ['Pianta degli edifici', [legame('Agenzia delle Entrate, cartografia catastale', 'https://geoportale.cartografia.agenziaentrate.gov.it/'), ', ', legame('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.it'), '. Dati vettorializzati e modificati.']],
    ['Rilievo', [legame('TINITALY 1.1, INGV', 'https://tinitaly.pi.ingv.it/'), ', ', legame('CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/deed.it'), '. Tarquini S. e altri (2023), ', legame('doi.org/10.13127/tinitaly/1.1', 'https://doi.org/10.13127/tinitaly/1.1'), '. Dati ricampionati.']],
    ['Storia', ['In prevalenza ', legame('Key to Umbria', 'https://keytoumbria.com/Gubbio/Monuments.html'), ' e, per i castelli, ', legame('I luoghi del silenzio', 'https://www.iluoghidelsilenzio.it/'), ', solo per fatti e date. Le altre fonti sono in «Che cosa è reale»; nella Cronaca ogni cambiamento della città dice se è documentato o ipotesi.']],
    ['Grafica 3D', [legame('three.js', 'https://threejs.org/'), ', © three.js authors, licenza MIT.']],
    ['Caratteri', ['Alegreya Sans, © The Alegreya Sans Project Authors, e Grenze Gotisch, © The Grenze Gotisch Project Authors, SIL Open Font License 1.1.']],
    ['Suoni della corsa dei Ceri', ['Registrazioni di pubblico dominio (', legame('CC0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.it'), ') da ', legame('Freesound', 'https://freesound.org/'), ', di Kalomina, kyles, jusufa, jonsept, IENBA, dlanders, ReflektWave, jhumbucker, rsellick e Lashim. Tagliate e montate.']],
    ['Riusare il gioco', ['Codice: MIT. Modelli, testi, missioni e musica: ', legame('CC BY-NC-SA 4.0', 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.it'), '. Dati geografici: ', legame('ODbL 1.0', 'https://opendatacommons.org/licenses/odbl/1-0/'), '.']]
  ].flatMap(([t, c]) => [U.el('dt', {}, t), U.el('dd', {}, ...c)]))], voci: [{ testo: 'Che cosa è reale', fa: () => fonti(() => crediti(torna)) }, { testo: 'Indietro', fa: torna }] });
  const fonti = torna => U.pannello({ titolo: 'Che cosa è reale', indietro: torna, classe: 'g-crediti', corpo: [document.getElementById('fonti').content.cloneNode(true)], voci: [{ testo: 'Indietro', fa: torna }] });
  const pausa = () => { ferma(); salva(); U.pannello({ titolo: 'Pausa', indietro: riprendi, voci: [{ testo: 'Riprendi', fa: riprendi }, { testo: 'Diario', fa: () => diario(pausa) }, { testo: 'Cronaca', fa: () => cronaca(pausa) }, vGrafica(pausa), { testo: 'Comandi', fa: () => comandi(pausa) }, vMusica(pausa), { testo: 'Menu principale', fa: principale }] }); };
  function diario(torna = riprendi) {
    ferma(); const s = M.stato, pr = s.protagonista, qui = M.seguita(), sez = (t, righe) => righe.length ? [U.el('h3', {}, t), U.el('ul', {}, ...righe.map(r => U.el('li', {}, r)))] : [];
    /* le missioni attive: un tocco sceglie quale seguire */
    const missioni = M.attive().map(m => U.el('button', { class: 'g-missione', 'aria-pressed': String(qui.missione === m), onclick: () => { M.segui(m.id); salva(); diario(torna); } }, U.el('b', {}, m.titolo), U.el('span', {}, `${m.tipo === 'principale' ? 'Principale' : 'Secondaria'} · ${M.passoDi(m).testo}`)));
    U.pannello({ titolo: 'Diario', sotto: `${pr.nome}, ${pr.eta} anni, ${pr.mestiere}. Anno ${s.anno}.`, indietro: torna,
      corpo: [...(missioni.length ? [U.el('h3', {}, 'Missioni'), ...missioni] : []), ...sez('Concluse', M.concluse().map(m => m.titolo)), ...sez('Che cosa è successo', s.diario.map(d => `${d.anno}: ${d.testo}`)), ...sez('Persone', s.conosciuti.filter(id => M.persone[id]).map(id => `${M.persone[id].nome}, ${M.persone[id].ruolo}`)), ...sez('Come ti vedono', Object.entries(s.valori).map(([k, v]) => `${k}: ${v}`))],
      voci: [{ testo: 'Chiudi', fa: torna }, { testo: 'Cronaca', fa: () => cronaca(() => diario(torna)) }, ...s.raggiunti.filter((id, k, t) => M.luoghi[id] && inPiedi(M.luoghi[id]) && t.findIndex(o => M.luoghi[o] && M.luoghi[o].nome === M.luoghi[id].nome) === k && dist(dove(id), [C.giocatore.x, C.giocatore.y]) > 200).map(id => ({ testo: 'Viaggia: ' + M.luoghi[id].nome, fa: () => { const p = dove(id); riprendi(); const da = libero(p[0], p[1] - 6); metti(da, Math.atan2(p[0] - da[0], p[1] - da[1]) * 180 / Math.PI); eventi(M.arriva(id)); salva(); } }))] });
  }

  /* ---- cronaca: la storia fin qui. Si legge soltanto: il tempo lo muovono le prove ---- */
  const CAP = window.CAPITOLI, A0 = CAP[0].da, A1 = CAP[CAP.length - 1].a, lungo = a => (a - A0) / (A1 - A0) * 100;
  /* la linea dei capitoli; se si dà un anno di partenza, il segno corre da lì a quello d'arrivo */
  function linea(anno, da = null) {
    const segno = U.el('b', { style: `left:${lungo(da === null ? anno : da)}%` }), corsa = U.el('i', { style: `width:${lungo(da === null ? anno : da)}%` });
    if (da !== null) requestAnimationFrame(() => requestAnimationFrame(() => { segno.style.left = corsa.style.width = lungo(anno) + '%'; }));
    return U.el('div', { class: 'g-linea', role: 'img', 'aria-label': `Anno ${anno}, tra il ${A0} e il ${A1}` }, U.el('div', {}, corsa, ...CAP.map(c => U.el('span', { style: `left:${lungo(c.da)}%`, class: c.da <= anno ? 'si' : '' })), segno), U.el('p', {}, U.el('span', {}, String(A0)), U.el('span', {}, String(A1))));
  }
  function cronaca(torna = riprendi) {
    ferma(); const anno = M.stato.anno, visti = CAP.filter(c => c.da <= anno), cantieri = [];
    /* i cambiamenti della città vengono da cronologia.js: finiti entro l'anno in cui si è, o ancora aperti */
    for (const o of C.monum) if (!o.castello) for (const f of o.fasi) if (f.da > A0 && f.da <= anno) cantieri.push({ da: f.da, a: f.a && f.a > f.da ? f.a : null, nome: (f.nome || o.nome) + (f.solo ? ', ' + f.solo : ''), prova: f.prova });
    cantieri.sort((a, b) => a.da - b.da);
    const voce = (c, k) => {
      const fine = visti[k + 1] ? visti[k + 1].da : 1e9, qui = k === visti.length - 1, mutati = cantieri.filter(q => q.da >= c.da && q.da < fine);
      const righe = mutati.map(q => { const li = U.el('li', {}, `${q.da}${q.a ? q.a <= anno ? '–' + q.a : ', ancora in cantiere' : ''}: ${q.nome} `); li.insertAdjacentHTML('beforeend', ui.bolla(q.prova)); return li; });
      const aperti = qui ? cantieri.filter(q => q.a > anno && !mutati.includes(q)).map(q => q.nome) : [];
      const mio = M.stato.diario.filter(d => d.anno >= c.da && d.anno < fine);
      return U.el('details', qui ? { open: '' } : {}, U.el('summary', {}, U.el('b', {}, c.titolo), U.el('span', {}, `${c.da}–${c.a}${qui && anno <= c.a ? ' · adesso' : ''}`)),
        /* del capitolo in corso non si racconta come va a finire */
        U.el('p', {}, qui && anno <= c.a ? `${M.stato.protagonista.nome}, ${M.stato.protagonista.eta} anni, ${M.stato.protagonista.mestiere}.` : c.t), mio.length ? U.el('ul', {}, ...mio.map(d => U.el('li', {}, `${d.anno}: ${d.testo}`))) : null,
        aperti.length ? U.el('p', {}, `Cantieri aperti: ${aperti.join(', ')}.`) : null, righe.length ? U.el('h3', {}, 'In città') : null, righe.length ? U.el('ul', {}, ...righe) : null);
    };
    U.pannello({ titolo: 'Cronaca', sotto: `Anno ${anno}. Le vicende della famiglia sono inventate; di ogni edificio è scritto quanto è certa la data.`, indietro: torna, classe: 'g-cronaca', corpo: [linea(anno), ...visti.map(voce).reverse()], voci: [{ testo: 'Chiudi', fa: torna }] });
  }

  /* ---- carta ---- */
  const tonda = U.el('canvas', { id: 'g-carta', width: '340', height: '340', title: 'Mappa (M)', onclick: () => mappa() }); tonda.hidden = true; U.radice.append(tonda); let disegnata = 0;
  const io = () => { const g = C.giocatore, v = new window.THREE.Vector3(); C.camera.getWorldDirection(v); return { x: g.x, y: g.y, rotta: Math.atan2(v.x, -v.z) }; };
  /* che cosa segnare: chi ha una missione da affidare, la meta di quelle in corso, il cavallo */
  function segni() {
    const s = [], c = C.cavallo;
    for (const [id, p] of M.presenti()) { const nuove = M.offerte(id); if (nuove.length) { const q = postoDi(id); s.push({ x: q[0], y: q[1], tipo: 'nuova', testo: nuove[0].titolo, missione: nuove[0], chi: `${p.nome}, ${p.ruolo}` }); } }
    for (const m of M.attive()) { const passo = M.passoDi(m), t = passo.meta; if (!t) continue; const q = t.luogo ? dove(t.luogo) : postoDi(t.persona); s.push({ x: q[0], y: q[1], tipo: 'attiva', testo: m.titolo, missione: m, chi: passo.testo }); }
    if (c && c.stato !== 'sella') s.push({ x: c.x, y: c.y, tipo: 'cavallo', testo: 'Il tuo cavallo' });
    return s;
  }
  function mappa(torna = riprendi, vista) {
    vista = vista || (window.Gioco.fuoriCitta(C.giocatore) ? 'territorio' : 'citta');
    ferma(); const tela = U.el('canvas', { class: 'g-mappa', width: '900', height: '620' }), l = segni(), qui = [C.giocatore.x, C.giocatore.y];
    const metri = s => { const d = dist(qui, [s.x, s.y]); return d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 5) * 5 + ' m'; };
    const righe = l.filter(s => s.missione).map(s => U.el('button', { class: 'g-missione', onclick: () => { if (s.tipo === 'attiva') M.segui(s.missione.id); salva(); torna(); } }, U.el('b', {}, (s.tipo === 'nuova' ? '! Da iniziare · ' : '● In corso · ') + s.missione.titolo), U.el('span', {}, `${s.chi} · ${metri(s)}`)));
    U.pannello({ titolo: 'Mappa', sotto: `Anno ${M.stato.anno}. ${window.Gioco.dovSei(C.giocatore)} ${vista === 'dintorni' ? 'Le città vicine si vedono, ma non si raggiungono.' : 'In giallo le missioni da iniziare, in rosa quelle in corso.'}`, indietro: torna, classe: 'g-carta-velo',
      corpo: [tela, U.el('small', { class: 'g-attr' }, 'Dati: © contributori OpenStreetMap, Agenzia delle Entrate, INGV'), ...(righe.length ? righe : [U.el('p', {}, 'Nessuna missione aperta in quest’anno.')])],
      voci: [{ testo: 'Chiudi', fa: torna }, { testo: 'Viaggi', fa: () => viaggi(() => mappa(torna, vista)) }, ...[['citta', 'La città'], ['territorio', 'Territorio e castelli'], ['dintorni', 'Le città vicine']].filter(([v]) => v !== vista).map(([v, testo]) => ({ testo, fa: () => mappa(torna, v) }))] });
    window.Gioco.disegnaCarta(tela, { anno: M.stato.anno, io: io(), segni: l, intera: true, vista, mon: C.mon, mondo: C.carta() });
  }

  /* ---- viaggi ---- */
  /* un luogo di un capitolo futuro non si annuncia e non si raggiunge finché il suo edificio non c'è */
  const inPiedi = l => { const o = l.mon && C.mon[l.mon]; return !o || !('stato' in o) || !!o.stato; };
  const scoperti = () => M.stato.castelli || (M.stato.castelli = []);
  const nomeCastello = id => window.Gioco.nomiCastelli[id] || id;
  const castelli = () => Object.keys(C.ter.vie).filter(id => C.mon[id] && C.mon[id].stato);
  /* la strada di un castello, orientata da Gubbio al castello, e quanto ne siamo lontani */
  const via = id => { const d = C.mon[id].C, P = C.ter.vie[id].P; return dist(P[0], d) < dist(P[P.length - 1], d) ? [...P].reverse() : P; };
  const scarto = P => { const g = [C.giocatore.x, C.giocatore.y]; return P.reduce((m, p, i) => { if (!i) return m; const a = P[i - 1], l = dist(a, p) || 1, t = Math.max(0, Math.min(1, ((g[0] - a[0]) * (p[0] - a[0]) + (g[1] - a[1]) * (p[1] - a[1])) / (l * l))); return Math.min(m, dist(g, [a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t])); }, 1e9); };
  const durata = (metri, sella) => { const q = Math.max(1, Math.round(metri / 1000 / (sella ? 9 : 4.5) * 4)); return (q < 4 ? ['un quarto d’ora', 'mezz’ora', 'tre quarti d’ora'][q - 1] : q < 6 ? 'un’ora' : q < 8 ? 'un’ora e mezza' : `${Math.round(q / 4)} ore`) + (sella ? ' di cavallo' : ' di cammino'); };
  const conSe = () => { const c = C.cavallo; return c && (c.stato === 'sella' || c.stato === 'mano') ? c.stato : null; };
  const gubbio = () => dove(M.stato.anno >= 1300 ? 'cantiere' : 'pieve');
  function parti(id) {
    const q = id ? C.mon[id].C : gubbio(), da = [C.giocatore.x, C.giocatore.y], cavallo = conSe();
    let arrivo;
    if (id) { const P = via(id); let i = P.length - 1; while (i > 0 && (dist(P[i], q) < 60 || C.ostacolo(...P[i]))) i--; arrivo = libero(P[i][0], P[i][1], 3, C.mon[id].P); } else arrivo = libero(q[0], q[1] - 6);
    const metri = dist(da, q) * 1.3;
    ferma(); C.guida(null); U.pannello({ titolo: id ? nomeCastello(id) : 'Gubbio', sotto: `Dopo ${durata(metri, !!cavallo)} siete arrivati.`, classe: 'g-pieno', voci: [{ testo: 'Avanti', fa: () => {
      riprendi(); metti(arrivo, Math.atan2(q[0] - arrivo[0], q[1] - arrivo[1]) * 180 / Math.PI); if (cavallo) C.scuderia({ stato: cavallo, x: arrivo[0], y: arrivo[1], yaw: C.giocatore.yaw }); salva(); } }] });
  }
  function segui(id, ritorno) {
    const P = ritorno ? [...via(id)].reverse() : via(id);
    riprendi(); if (C.cavallo && C.cavallo.stato === 'mano') C.monta(); viaggio = id;
    C.segui(id); C.guida(P, arrivato => { viaggio = null; if (arrivato) U.avviso(ritorno ? 'Siete a Gubbio' : `Siete a ${nomeCastello(id)}`); salva(); });
    U.avviso('Si segue la strada: un tasto di movimento ferma');
  }
  function viaggi(torna) {
    ferma(); const qui = [C.giocatore.x, C.giocatore.y], fuori = window.Gioco.fuoriCitta(C.giocatore), v = scoperti();
    const bottone = (testo, fa) => U.el('button', { onclick: fa }, testo);
    const riga = (nome, nota, ...bottoni) => U.el('div', { class: 'g-viaggio' }, U.el('div', {}, U.el('b', {}, nome), U.el('span', {}, nota)), ...bottoni.filter(Boolean));
    const righe = castelli().map(id => ({ id, d: dist(qui, C.mon[id].C) })).filter(x => x.d > 250).sort((a, b) => v.includes(b.id) - v.includes(a.id) || a.d - b.d)
      .map(({ id, d }) => riga(nomeCastello(id), `${(d / 1000).toFixed(1).replace('.', ',')} km${v.includes(id) ? ' · già visitato' : ''}`, scarto(via(id)) < 400 && bottone('Segui la strada', () => segui(id)), v.includes(id) && bottone('Viaggia', () => parti(id))));
    if (fuori) { const vicina = castelli().map(id => ({ id, s: scarto(via(id)) })).sort((a, b) => a.s - b.s)[0];
      righe.unshift(riga('Gubbio', `${(Math.hypot(...qui) / 1000).toFixed(1).replace('.', ',')} km`, vicina && vicina.s < 400 && bottone('Segui la strada', () => segui(vicina.id, true)), bottone('Viaggia', () => parti(null)))); }
    U.pannello({ titolo: 'Viaggi', sotto: 'La prima volta si va per strada; nei luoghi già visitati si può arrivare subito.', indietro: torna, classe: 'g-carta-velo', corpo: righe, voci: [{ testo: 'Indietro', fa: torna }] });
  }

  /* ---- partita ---- */
  const ferma = () => { C.guida(null); viaggio = null; C.tasti.clear(); U.chiedi(null); };
  const riprendi = () => { U.chiudiPannello(); document.getElementById('tela').focus({ preventScroll: true }); };
  function inizia(salvato) {
    A.annulla(); ultimo = null; for (const k in postoDelle) delete postoDelle[k]; casa = 0; M = G.creaMotore(MONDO, G.missioni, salvato); attivo = true; posti = {}; battuta = null; daPartire = null; U.chiudiDialogo();
    ui.vaiAnno(M.stato.anno); C.vesti(M.stato.protagonista.aspetto);
    const i = MONDO.inizio, p = M.stato.posto, da = dove(i.luogo);
    if (p) metti(nelTeatro([p[0], p[1]]) ? libero(p[0], p[1]) : [p[0], p[1]], p[2]); else metti(libero(da[0] + i.scarto[0], da[1] + i.scarto[1]), Math.atan2(-i.scarto[0], -i.scarto[1]) * 180 / Math.PI);
    const g = C.giocatore; C.scuderia(M.stato.cavalcatura ? M.stato.cavallo || { stato: p && p[3] ? 'sella' : 'mano', x: g.x, y: g.y, yaw: g.yaw } : null);
    popola(); riprendi(); eventi(M.avvia()); if (!salvato) { U.avviso(i.avviso);
      /* si comincia rivolti a chi aspetta, non contro un muro */
      const prima = M.seguita(), chi = prima && (prima.passo.meta || {}).persona; if (chi) { const q = postoDi(chi); metti([g.x, g.y], Math.atan2(q[0] - g.x, q[1] - g.y) * 180 / Math.PI); }
      salva(); }
  }
  /* le prove: scene a parte che si aprono quando la storia ci arriva; superate, il tempo va avanti */
  const PROVE = { assedio: { titolo: 'La difesa del 1151', sotto: 'La lega guidata da Perugia è sotto le mura. Sei Giovanni di Martino: tieni il tuo tratto, poi guida la sortita.', via: 'Sali sulle mura', apri: fine => window.assedio.entra(fine) },
    /* non si ripete: anche chi cade va avanti. fine('bene' | 'male'), o null se si lascia */
    rivolta: { titolo: 'La rivolta', via: 'Scendi nella via', apri: (fine, p) => window.rivoltaGioco.gioca(p.parte, fine, p.giornata) },
    biscina: { titolo: 'La notte del fuoco a Biscina', via: 'Va’ alla porta', apri: fine => spedizione('biscina', fine) },
    carbonana: { titolo: 'Carbonana ribelle, 1350', via: 'Parti con i fanti', apri: fine => spedizione('carbonana', fine) },
    taverna: { titolo: 'La taverna di Menico', via: 'Entra', apri: async fine => window.Taverna.apri(esito => fine(esito === null ? 'rinvio' : esito ? 'bene' : 'male')) },
    tordino: { titolo: 'Il guado del Tordino', via: 'In sella', apri: fine => spedizione('sanfabiano', fine) },
    convoglio: { titolo: 'Il grano sotto assedio, 1350', via: 'Con i carri', apri: fine => spedizione('convoglio', fine) },
    scorreria: { titolo: 'Scontro nel piano, 1381', via: 'Monta a cavallo', apri: fine => spedizione('scorreria', fine) },
    /* scalata.js: la rupe, le mura, la porta; a chi non riesce la storia va avanti lo stesso */
    sanleo: { titolo: 'La presa di San Leo, 1441', via: 'Alla rupe', apri: fine => spedizione('sanleo', fine) },
    vallingegno: { titolo: 'Vallingegno ribelle, 1355', via: 'Va’ con l’ariete', apri: fine => spedizione('assedio', fine) },
    /* il finale (ceri.js): si guarda, e si resta in cima accanto ai Ceri */
    ceri: { titolo: 'I Ceri', via: 'Guarda la corsa', apri: async fine => { const carica = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); }); if (!window.Ceri) await carica('gioco/ceri.js'); if (!window.SUONI_CERI) await carica('gioco/suoni_ceri.js').catch(() => {}); /* senza registrazioni la corsa si vede lo stesso */ if (window.ambiente) await Promise.race([window.ambiente.preparaFesta(), new Promise(r => setTimeout(r, 4000))]); ceri && ceri.togli(); ceri = window.Ceri.crea(C); ceri.gioca({ avviso: t => U.avviso(t), pulsanti: v => U.pulsanti(v), anno: a => ui.vaiAnno(a), poi: () => fine('bene') }); } } };
  let ceri = null;
  /* lo stesso finale dal menu «Spedizioni e battaglie»: si guarda a sé, la partita salvata non si tocca */
  if (window.Spedizioni) window.Spedizioni.aggiungi('ceri', { voce: 'I Ceri alla porta, 1482: la scena finale', anno: 1482, apri: async fine => {
    ui.vaiAnno(1482); await PROVE.ceri.apri(() => { U.pulsanti([]); U.pannello({ titolo: 'FINE', sotto: 'Gubbio, dal 1151 a oggi.', classe: 'g-fine', voci: [{ testo: 'Torna al menu', fa: () => { ceri.togli(); ceri = null; U.chiudiPannello(); fine(true); } }] }); });
  } });
  /* le spedizioni dentro la storia: al ritorno la città riprende il suo anno */
  const spedizione = (id, fine) => window.Spedizioni.apri(id, esito => { ui.vaiAnno(M.stato.anno); C.vesti(M.stato.protagonista.aspetto); fine(esito); }, { anno: M.stato.anno });
  function proponi() {
    const c = M && M.seguita(), p = c && c.passo, prova = p && PROVE[p.prova]; if (!prova) return false;
    ferma(); U.pannello({ titolo: prova.titolo, sotto: p.sotto || prova.sotto, classe: 'g-pieno', voci: [{ testo: prova.via, fa: () => affronta(p.prova, p) }, ...(c.missione.tipo === 'secondaria' ? [{ testo: 'Più tardi', fa: () => { U.chiudiPannello(); rimanda(); } }] : []), { testo: 'Menu principale', fa: principale }] });
    return true;
  }
  /* un favore si può rimandare: si torna alla storia principale, e da chi l'ha chiesto quando si vuole */
  function rimanda() { M.stato.seguita = null; riprendi(); salva(); }
  function affronta(nome, p) {
    C.guida(null); salva(); inProva = true; U.chiudiPannello(); U.bersaglio(null); U.pulsanti([]); U.chiedi(null); U.etichette.textContent = ''; persone.clear(); C.tasti.clear();
    PROVE[nome].apri((vinta, conti) => { if (vinta && vinta !== 'rinvio') segnaGiocate(nelMenu(nome, p)); inProva = false; popola(); if (vinta === 'rinvio') rimanda(); else if (vinta) { riprendi(); eventi(M.superata(nome, vinta === 'male', conti)); salva(); /* dopo riprendi: il salto apre il suo riquadro */ } else principale(); }, p)
      .catch(e => { console.error(e); inProva = false; document.body.classList.remove('in-assedio'); popola(); principale(); });
  }
  /* si torna alla prima pagina: la partita è salvata e la città resta senza protagonista */
  function lascia() { ceri && ceri.togli(); ceri = null; A.annulla(); C.guida(null); viaggio = null; salva(); attivo = false; M = null; battuta = null; U.chiudiDialogo(); U.bersaglio(null); U.pulsanti([]); popola(); C.scuderia(undefined); C.vesti(); C.segui(null); }

  function eventi(lista) {
    for (const e of lista) {
      if (e.tipo === 'passo') U.avviso('Obiettivo: ' + e.testo);
      if (e.tipo === 'inizio') U.avviso('Nuova missione: ' + e.titolo);
      if (e.tipo === 'fine') U.avviso('Missione conclusa: ' + e.titolo);
      if (e.tipo === 'valore') U.avviso(`${e.nome} ${e.n > 0 ? '+' : ''}${e.n}`);
      if (e.tipo === 'salto') salto(e);
      if (e.tipo === 'cavallo') { const g = C.giocatore, q = e.luogo && dove(e.luogo); C.scuderia(e.ha ? q ? { stato: 'legato', x: q[0], y: q[1], yaw: M.luoghi[e.luogo].verso === undefined ? Math.PI / 2 : M.luoghi[e.luogo].verso } : { stato: 'mano', x: g.x, y: g.y, yaw: g.yaw } : null); }
    }
    if (lista.length) popola();
  }
  /* la storia scritta finisce qui: va detto, o chi gioca resta a cercare una missione che non c'è */
  function epilogo() {
    M.stato.flag['storia.finita.' + M.stato.anno] = true; salva(); ferma();
    const v = M.stato.valori, tutta = M.stato.anno >= 1482;
    const altre = M.presenti().some(([id]) => M.offre(id) || M.attende(id));
    if (tutta) return scrittaFine();
    U.pannello({ titolo: 'Per ora la storia finisce qui', sotto: `Siete arrivati al ${M.stato.anno}: i capitoli dopo non sono ancora scritti.${altre ? ' In città c’è ancora chi ha bisogno di una mano (❗).' : ''} Potete continuare a girare per Gubbio e i suoi castelli.`, classe: 'g-pieno', voci: [{ testo: 'Continua a girare', fa: () => { U.chiudiPannello(); riprendi(); } }, { testo: 'Menu principale', fa: principale }] });
  }
  /* la fine di tutto: FINE sopra l'ultima inquadratura, che sfuma nel nero */
  function scrittaFine() {
    const chiudi = () => { if (ceri) { ceri.togli(); ceri = null; } };
    const torna = () => { chiudi(); ui.vaiAnno(M.stato.anno); const p = M.stato.posto; if (p) metti([p[0], p[1]], p[2]); U.chiudiPannello(); riprendi(); };
    U.pannello({ titolo: 'FINE', sotto: 'Gubbio, dal 1151 a oggi.', classe: 'g-fine', voci: [{ testo: 'Continua a girare', fa: torna }, { testo: 'Menu principale', fa: () => { chiudi(); principale(); } }], indietro: torna });
  }
  /* i salti lunghi si guardano: dall'alto, gli anni corrono e la città cambia. Poi si racconta, e si riprende a giocare */
  let scorre = false;
  function scorri(da, a, poi) {
    const cifra = U.el('p', { class: 'g-cifra', 'aria-hidden': 'true' }, String(da)), filo = linea(da), segno = filo.querySelector('b'), corsa = filo.querySelector('i'), durata = Math.min(6500, 3200 + (a - da) * 60), tappe = Math.min(6, a - da);
    let k = 0, prima = performance.now(), arrivo = 0, tappa = 1, chiuso = false; const inizio = prima; scorre = true;
    const fine = () => { if (chiuso) return; chiuso = true; scorre = false; ui.vaiAnno(a); poi(); };
    U.bersaglio(null); U.pulsanti([]); U.anno(null); tonda.hidden = true;
    U.pannello({ titolo: `Dal ${da} al ${a}`, classe: 'g-scorre', corpo: [cifra, filo], indietro: fine, voci: [{ testo: 'Salta', fa: fine }] });
    ui.vaiAnno(da); const s = innerWidth < 700; C.vai(s ? [10, 90] : [-70, 70], s ? 470 : 390, 214, .5, 1800); ui.passoUI();
    const passo = t => { if (chiuso || !attivo) return; requestAnimationFrame(passo);
      const dt = Math.min(Math.max(0, t - prima), 250); prima = t; arrivo += dt; if (arrivo < 2000) return; /* prima si sale */
      if (t - inizio > 20000 && k < 1) { tappa = tappe; k = 1; } /* un computer in affanno va dritto all'arrivo */ k = Math.min(tappa / tappe, k + dt / durata); const y = Math.round(da + (a - da) * k); if (cifra.textContent !== String(y)) cifra.textContent = y; segno.style.left = corsa.style.width = lungo(da + (a - da) * k) + '%';
      /* rifare la città costa: si fa a tappe, e nessuna si salta anche se il computer è lento */
      if (k === tappa / tappe) { tappa++; ui.vaiAnno(y); prima = performance.now(); }
      if (k === 1) { chiuso = true; setTimeout(() => { if (!scorre) return; chiuso = false; fine(); }, 900); } };
    requestAnimationFrame(passo);
  }
  function salto(e) {
    posti = {}; ferma(); passaIlTempo(); const lasciato = ultimo, da = M.stato.anno - e.anni, lungo_ = e.anni >= 5 && !MUTO, g0 = C.giocatore; ultimo = null;
    if (lungo_) scorri(da, M.stato.anno, racconta); else racconta();
    function racconta() { U.pannello({ titolo: e.titolo || `${e.anni} anni dopo`, sotto: e.testo, classe: lungo_ ? 'g-dopo' : 'g-pieno', corpo: [linea(M.stato.anno, lungo_ ? null : da), ...(e.anni ? [U.el('p', { class: 'g-anno' }, `${da} → ${M.stato.anno}`)] : [])], voci: [{ testo: 'Avanti', fa: () => { U.chiudiPannello(); ui.vaiAnno(M.stato.anno); C.vesti(M.stato.protagonista.aspetto); if (C.sella) C.monta(); posti = {}; popola(); riprendi(); if (C.modo !== 'passo') metti(C.ostacolo(g0.x, g0.y) ? libero(g0.x, g0.y) : [g0.x, g0.y], g0.yaw * 180 / Math.PI); /* dal volo si torna a terra dov'eravamo */ if (e.luogo) { const q = dove(e.luogo), s = e.scarto || [0, 0]; metti(libero(q[0] + s[0], q[1] + s[1]), Math.atan2(-s[0], -s[1]) * 180 / Math.PI); }
      /* non ci si ritrova faccia a faccia con chi si è appena lasciato anni fa */
      { const g = [C.giocatore.x, C.giocatore.y], accanto = lasciato && (dist(g, lasciato.posto) < 14 || M.presenti().some(([id]) => id === lasciato.id) && dist(g, postoDi(lasciato.id)) < 14); if (accanto && !C.sella) { const n = altrove(lasciato.posto); metti(n.p, Math.atan2(n.verso[0] - n.p[0], n.verso[1] - n.p[1]) * 180 / Math.PI); } } if (e.avviso) U.avviso(e.avviso); salva(); } }] }); }
  }

  /* ---- dialoghi ---- */
  function mostra() {
    if (!battuta) { if (eraTerza && !C.terza) C.vista(); eraTerza = false; U.chiudiDialogo(); salva(); document.getElementById('tela').focus({ preventScroll: true });
      if (ripresa) { const id = ripresa; ripresa = null; if (conSe() === 'mano') C.monta(); if (C.sella) segui(id); } return; }
    const p = M.persone[battuta.persona];
    U.mostraDialogo(p.nome, p.ruolo, battuta.testo, battuta.risposte, k => { const r = M.scegli(battuta, k); battuta = r.battuta; mostra(); eventi(r.eventi); });
  }
  function parla(id) { if (!attivo || battuta || U.menuAperto) return; ferma(); viaggio = null; if (C.sella) C.monta(); daPartire = passiOra(); battuta = M.apri(id);
    if (battuta) { const s = M.stato; s.visti = s.visti || {}; if (s.visti[id] === undefined) s.visti[id] = s.anno; (s.parlati = s.parlati || []).includes(id) || s.parlati.push(id); ultimo = { id, posto: postoDi(id) }; }
    /* si parla in prima persona, rivolti a chi risponde: così il protagonista non lo copre */
    if (battuta) { const q = postoDi(id), g = C.giocatore, a = Math.atan2(q[0] - g.x, q[1] - g.y); const lato = [0, .6, -.6, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5, Math.PI].map(d => a + d).find(b => [1, 2.1, 3].every(r => !C.ostacolo(q[0] - Math.sin(b) * r, q[1] - Math.cos(b) * r)));
      const v = lato === undefined ? a : lato, qui = [q[0] - Math.sin(v) * 2.1, q[1] - Math.cos(v) * 2.1];
      metti(qui, v * 180 / Math.PI, Math.atan2(C.quota(...q) - C.quota(...qui) - .1 - (lavori[id] ? lavori[id].m.giu : 0), 2.1) - .25); /* il viso resta sopra il riquadro */ eraTerza = C.terza; if (eraTerza) C.vista(); } if (battuta) { mostra(); eventi(battuta.eventi); } }

  /* ---- ciclo: obiettivo, nomi, vicinanze ---- */
  function ciclo(t) {
    requestAnimationFrame(ciclo); const dt = Math.min((t - prima_) / 1000 || 0, .1); prima_ = t; muoviCarriola(); if (window.Neve) { const s = attivo && !inProva && M.seguita(); window.Neve.imposta(C, !!(s && s.passo.neve && C.modo === 'passo')); /* dall'alto, fra un anno e l'altro, niente neve */ window.Neve.nevica(C, dt); } if (!attivo || inProva || scorre) { tonda.hidden = true; U.anno(null); if (casa && !MUTO && t - giro > 30) { giro = t; inquadra(t - casa); } return; }
    const g = C.giocatore, qui = [g.x, g.y], libero_ = !battuta && !U.menuAperto;
    if (!libero_) C.tasti.clear();
    anima(dt);
    { const p = M.stato.protagonista, y = M.stato.anno; U.anno(libero_ ? { anno: y, chi: `${p.nome}, ${p.eta} anni`, segno: lungo(y), capitoli: CAP.map(c => lungo(c.da)), fa: () => cronaca() } : null); }
    /* un'attività in città ha la precedenza: niente dialoghi, salti o arrivi finché dura */
    if (A.inCorso) {
      const s = A.ciclo(dt, libero_); tonda.hidden = !libero_; if (libero_ && performance.now() - disegnata > 150) { disegnata = performance.now(); window.Gioco.disegnaCarta(tonda, { anno: M.stato.anno, io: io(), segni: s && s.meta ? [{ x: s.meta[0], y: s.meta[1], tipo: 'attiva', testo: '' }] : [], mondo: C.carta() }); }
      for (const [id] of M.presenti()) U.nome(id).hidden = true; U.chiedi(null);
      if (s && s.meta) { const v = new window.THREE.Vector3(); C.camera.getWorldDirection(v); U.bersaglio(s.testo, dist(qui, s.meta), Math.atan2(s.meta[0] - g.x, s.meta[1] - g.y) - Math.atan2(v.x, -v.z), s.sotto); } else U.bersaglio(null);
      U.pulsanti(libero_ ? [{ testo: 'Menu', fa: pausa }] : []); return;
    }
    U.radice.querySelector('.g-attivita').hidden = true;
    tonda.hidden = !libero_; if (libero_ && performance.now() - disegnata > 150) { disegnata = performance.now(); window.Gioco.disegnaCarta(tonda, { anno: M.stato.anno, io: io(), segni: segni(), mondo: C.carta() }); }
    if (libero_ && daPartire) { const q = appenaAperta(qui, daPartire); daPartire = null; if (q) return comincia(q); }
    /* un passo può chiedere cose da sé: una prova, di tornare a casa, un incontro lungo la strada */
    const ora = M.seguita(), tappa = ora && ora.passo;
    if (libero_ && tappa && tappa.prova && proponi()) return;
    if (libero_ && !M.stato.flag['storia.finita.' + M.stato.anno] && M.finita()) return epilogo();
    if (libero_ && tappa && tappa.rientro && window.Gioco.fuoriCitta(g)) return parti(null);
    if (libero_ && tappa && tappa.parlaDaSe) { const id = tappa.meta.persona; if (dist(qui, postoDi(id)) < tappa.parlaDaSe) { ripresa = viaggio; viaggio = null; C.guida(null); parla(id); return; } }
    vicino = null; let vd = 3.5;
    for (const [id, p] of M.presenti()) { const q = postoDi(id), d = dist(qui, q), e = U.nome(id);
      if (d < vd) { vd = d; vicino = id; }
      if (figure[id] && !lavori[id] && d < 6) { const a = Math.atan2(g.x - q[0], g.y - q[1]); if (Math.abs(figure[id].gruppo.rotation.y + a) > .05) { figure[id].gruppo.rotation.y = -a; C.tocca(); } }
      const s = C.proietta({ C: q, top: C.quota(...q) - 2.9 }); e.hidden = !libero_ || !s.ok || d > 60;
      if (!e.hidden) { const t = (M.offre(id) || M.attende(id) ? '❗ ' : '') + (M.stato.conosciuti.includes(id) ? p.nome : p.ruolo); if (e.textContent !== t) e.textContent = t; const r = document.getElementById('tela').getBoundingClientRect(); e.style.transform = `translate(${s.x * r.width}px,${s.y * r.height}px) translate(-50%,-100%)`; } }
    A.allestisci([M.seguita() && M.seguita().missione, ...M.attive()].map(m => { const p = m && M.passoDi(m), a = p && p.attivita; return a && (a.tipo === 'raccogli' || a.tipo === 'seguire' ? a : a.oggetto && p.meta.luogo && Object.assign({ qui: p.meta.luogo, evita: M.presenti().map(([id]) => postoDi(id)) }, a)); }).find(Boolean));
    offerta = libero_ ? attivitaQui(qui) : null;
    U.chiedi(offerta ? `F · ${offerta.p.attivita.invito || offerta.p.attivita.titolo}` : libero_ && vicino ? `F · Parla con ${M.stato.conosciuti.includes(vicino) ? M.persone[vicino].nome : M.persone[vicino].ruolo}` : null, offerta ? () => comincia(offerta) : () => parla(vicino));
    scarico = null; { const c = M.seguita(), p = c && c.passo, a = p && p.carriola && p.arrivo && p.arrivo.luogo; if (a && dist(qui, dove(a)) < M.luoghi[a].raggio) { scarico = libero_ ? a : null; if (libero_) U.chiedi('F · Scarica le pietre', scarica); } }
    for (const [id, l] of Object.entries(M.luoghi)) if (l.raggio && dist(qui, dove(id)) < l.raggio) { const c = M.seguita(), p = c && c.passo; if (p && p.carriola && (p.arrivo || {}).luogo === id) continue; const primo = !M.stato.raggiunti.includes(id) && inPiedi(l); if (primo || M.attive().some(m => (M.passoDi(m).arrivo || {}).luogo === id)) { if (primo && !M.stato.raggiunti.some(o => M.luoghi[o] && M.luoghi[o].nome === l.nome)) U.avviso(l.nome); eventi(M.arriva(id)); salva(); } }
    const corrente = M.seguita(), passo = corrente && corrente.passo, m = passo && passo.meta, q = m && metaDi(m);
    const strada = viaggio || passo && passo.strada || null; if (C.seguita !== strada) C.segui(strada);
    /* un castello raggiunto si ricorda: la volta dopo ci si può tornare subito */
    for (const id of castelli()) if (!scoperti().includes(id) && dist(qui, C.mon[id].C) < 160) { scoperti().push(id); U.avviso(`${nomeCastello(id)}: ora ci puoi tornare dai «Viaggi»`); salva(); }
    /* dove la via non è dritta, il passo dà una «traccia»: la freccia indica il punto dopo quello più vicino */
    let verso = q; const tr = passo && passo.traccia; if (q && tr) { const k = tr.reduce((m, p, i) => dist(qui, p) < dist(qui, tr[m]) ? i : m, 0); if (k < tr.length - 1 && dist(qui, q) > 40) verso = tr[k + 1]; }
    let angolo = null; if (q) { const v = new window.THREE.Vector3(); C.camera.getWorldDirection(v); angolo = Math.atan2(verso[0] - g.x, verso[1] - g.y) - Math.atan2(v.x, -v.z); }
    U.bersaglio(libero_ ? passo ? passo.testo : 'Nessuna missione: esplora' : null, q ? dist(qui, q) : null, angolo, passo && passo.aiuto);
    const c = C.cavallo, tasto = (testo, fa) => ({ testo, fa: () => { fa(); salva(); } });
    U.pulsanti(libero_ ? [{ testo: 'Menu', fa: pausa }, { testo: 'Mappa', fa: () => mappa() }, { testo: 'Diario', fa: () => diario() }, ...(c && (c.stato === 'sella' || c.vicino) ? [tasto(g.sella ? 'Scendi' : 'Monta', () => C.monta())] : []), ...(passo && passo.strada && g.sella && !C.guidato && scarto(via(passo.strada)) < 400 ? [tasto('Segui la strada', () => segui(passo.strada))] : []), ...(c && (c.stato === 'mano' || c.stato === 'legato' && c.vicino) ? [tasto(c.stato === 'mano' ? 'Lega qui' : 'Slega', () => C.lega())] : [])] : []);
    /* il cavallo lasciato legato si ritrova: cartellino con la distanza */
    { const e = U.nome('cavallo'), s = c && c.stato === 'legato' && C.proietta({ C: [c.x, c.y], top: C.quota(c.x, c.y) - 2.4 }); e.hidden = !libero_ || !s || !s.ok;
      if (!e.hidden) { const d = Math.round(dist(qui, [c.x, c.y])), t = d > 6 ? `Il tuo cavallo · ${d} m` : 'Il tuo cavallo'; if (e.textContent !== t) e.textContent = t; const r = document.getElementById('tela').getBoundingClientRect(); e.style.transform = `translate(${s.x * r.width}px,${s.y * r.height}px) translate(-50%,-100%)`; } }
    if (performance.now() - fermo > 8000) { fermo = performance.now(); if (libero_) salva(); }
  }

  /* i tasti del gioco passano prima di quelli della città */
  addEventListener('keydown', e => {
    if (inProva || !attivo && !U.menuAperto) return;
    const blocca = () => { e.stopImmediatePropagation(); e.preventDefault(); };
    if (U.menuAperto) { trucco(e.key); if (A.aperta && e.code !== 'Escape' && A.tasto(e)) return blocca(); if (e.code === 'Escape') { blocca(); U.indietro(); } else if (!['Tab', 'Enter', 'Space'].includes(e.code)) blocca(); else e.stopImmediatePropagation(); return; }
    if (battuta) { const k = +e.key - 1; if (k >= 0) { blocca(); U.rispondi(k); } else if (!['Tab', 'Enter', 'Space'].includes(e.code)) blocca(); else e.stopImmediatePropagation(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (A.mira && e.code !== 'Escape') { A.tasto(e); return blocca(); } /* con la balestra in mano i tasti sono suoi */
    if (e.code === 'Escape') { blocca(); pausa(); } else if (e.code === 'KeyJ') { blocca(); diario(); } else if (e.code === 'KeyM') { blocca(); mappa(); } else if (e.code === 'KeyF') { blocca(); if (A.inCorso) return; if (scarico) scarica(); else if (offerta) comincia(offerta); else if (vicino) parla(vicino); } else if (e.code === 'KeyC') { const c = C.cavallo; if (!c) { blocca(); U.avviso('Non hai un cavallo'); } else if (c.stato !== 'sella' && !c.vicino) { blocca(); U.avviso(`Il tuo cavallo è a ${Math.round(Math.hypot(c.x - C.giocatore.x, c.y - C.giocatore.y))} m`); } }
    else if (e.code === 'KeyL') { blocca(); const c = C.cavallo; if (C.lega()) { U.avviso(C.cavallo.stato === 'legato' ? 'Cavallo legato' : 'Cavallo slegato'); salva(); } else U.avviso(!c ? 'Non hai un cavallo' : c.stato === 'sella' ? 'Prima scendi' : 'Il cavallo è lontano'); }
  }, true);
  addEventListener('pagehide', salva);

  window.partita = { principale, parla, postoDi, lavori, aspettoDi, risolvi: vinta => { const m = M.seguita(); eventi(M.risolta(m.missione.id, vinta)); salva(); }, supera: nome => { eventi(M.superata(nome)); salva(); }, attivita: A, comincia: () => { const o = attivitaQui([C.giocatore.x, C.giocatore.y]); if (o) comincia(o); return !!o; }, get motore() { return M; }, dove };
  requestAnimationFrame(ciclo); if (!/^#(assedio$|rivolta)/.test(location.hash)) principale(); document.getElementById('carica').remove();
}
pronto();
})();
