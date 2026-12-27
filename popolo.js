/* Ikuvium · la gente e i mestieri fuori dal mercato (docs/mestieri.md §7).
   Documentato: quali arti c'erano; per pochi mestieri anche la zona. Passanti, aspetto e punto esatto delle botteghe sono
   ricostruzione o invenzione.
   Metri di citta.js: x est, y nord. creaPopolo(env) -> { anno(y), passo(dt, camera, giocatore, mirino), ostacolo(x, y), botteghe, passanti } */
window.creaPopolo = function ({ T3, S, officina, vie, ostacolo, muri, quota, ZERO, ridisegna, solido = ostacolo, occupato = () => false }) {

const DA = 1151, A = 1482, PESTE = [1348, 1376]; // dopo la peste merciai, petraioli e asinai sono pochi (Aggiunta del 1376)
const alto = (x, y) => quota(x, y) - ZERO, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
let caso = 11; const rnd = () => (caso = (caso * 16807) % 2147483647) / 2147483647;
const radice = new T3.Group(); radice.visible = false; S.add(radice);

/* ---------- le botteghe ----------
   dove: [x, y], oppure [via di oggi, frazione della sua lunghezza]. arredo: modello; il nome dopo i due punti è un nodo di merci.js.
   Le botteghe sono i modelli bottega_*.js (ricostruzioni di gioco, docs/botteghe.md). */
const M = (nome, dove, da, arredo, chi = 'mercante', gesto = 'vende', altro) => ({ nome, dove, da, arredo, chi, gesto, ...altro });
const MESTIERI = [
  M('conciapelli', [-41, -47], 1200, ['bottega_conciapelli'], 'artigiano_falegname', 'pialla'),
  M('lanaioli', [-45, -40], 1200, ['bottega_lanaioli']),
  M('mercanti di panni (fondaco)', [-125, -135], 1200, ['banco_stoffe']),
  M('mugnaio', [-135, 61], 1151, ['bottega_mugnaio']),
  M('vasaio', [475, -385], 1340, ['bottega_vasaio']),
  // all'aperto, senza muro: il cantiere dei palazzi e le cave
  M('muratori e scalpellini', [52, 30], 1321, ['bottega_scalpellino'], 'artigiano_fabbro', 'martella', { libero: true, fino: 1349 }),
  M('muratori e scalpellini', [66, 22], 1321, ['bottega_scalpellino'], 'artigiano_fabbro', 'martella', { libero: true, fino: 1349 }),
  M('muratori e scalpellini', [40, 14], 1321, ['bottega_scalpellino'], 'artigiano_falegname', 'sega', { libero: true, fino: 1349 }),
  M('calcinai e cavatori', [-200, 450], 1300, ['bottega_calcara'], 'artigiano_fabbro', 'martella', { libero: true }),
  M('pescivendolo', [-3, 0], 1300, ['bottega_pesce']),
  M('fabbro', [220, -170], 1151, ['bottega_fabbro'], 'artigiano_fabbro', 'martella'),
  M('spadaio e corazzaio', [-55, -135], 1250, ['bottega_fabbro'], 'artigiano_fabbro', 'martella'),
  M('falegname', [200, -185], 1151, ['bottega_falegname'], 'artigiano_falegname', 'pialla'),
  M('calzolaio', [-20, -55], 1200, ['bottega_calzolaio'], 'artigiano_falegname', 'pialla'),
  M('sarto', [-22, 40], 1250, ['bottega_sarto']),
  M('merciaio', ['Via Ubaldo Baldassini', .6], 1250, ['banco_stoffe']),
  M('fusaro e tornitore', ['Via Ubaldo Baldassini', .25], 1250, ['bottega_falegname'], 'artigiano_falegname', 'sega'),
  M('scodellaio', [-10, 35], 1250, ['banco_vasellame']),
  M('beccaio', [-75, -20], 1200, ['bottega_beccaio'], 'artigiano_fabbro', 'martella'),
  M('tintore', [-60, -25], 1200, ['bottega_tintore'], 'artigiano_falegname', 'pialla'),
  M('tessitore di guarnelli', [-55, -50], 1200, ['bottega_tessitore'], 'artigiano_falegname', 'sega'),
  M('speziale', ['Via dei Consoli', .2], 1250, ['bottega_speziale']),
  M('medico', ['Via dei Consoli', .35], 1250, ['bottega_speziale']),
  M('barbiere', ['Via dei Consoli', .5], 1250, ['bottega_barbiere']),
  M('orefice', ['Via dei Consoli', .65], 1250, ['bottega_orefice']),
  M('cambiatore', ['Via dei Consoli', .8], 1250, ['bottega_cambiatore']),
  M('notaio', [40, 25], 1151, ['tavolo_notaio']),
  M('fornaio', [-120, 150], 1151, ['bottega_fornaio']),
  M('fornaio', [180, -100], 1151, ['bottega_fornaio']),
  M('fornaio', [20, -65], 1151, ['bottega_fornaio']),
  M('oste', [330, -250], 1200, ['bottega_oste']),
  M('oste', [-60, -100], 1200, ['bottega_oste']),
  M('oste', [-110, 290], 1200, ['bottega_oste'])
];
/* il gesto di ciascuno: in piedi (artigiano_mani) o seduto (artigiano_seduto) */
const GESTI = { mani: { 'conciapelli': 'scarnisce', 'tintore': 'rimesta', 'lanaioli': 'batte', 'beccaio': 'taglia', 'fornaio': 'inforna', 'muratori e scalpellini': 'scalpella', 'calcinai e cavatori': 'rimesta', 'mugnaio': 'versa', 'speziale': 'pesta', 'medico': 'pesta', 'barbiere': 'rade', 'oste': 'versa' },
  seduto: { 'tessitore di guarnelli': 'tesse', 'calzolaio': 'cuce', 'sarto': 'cuce', 'vasaio': 'tornio', 'orefice': 'lavora', 'cambiatore': 'conta', 'notaio': 'scrive' } };
for (const m of MESTIERI) for (const come in GESTI) if (GESTI[come][m.nome]) { m.chi = 'artigiano_' + come; m.gesto = GESTI[come][m.nome]; }
const botteghe = [], figure = {};
const nelRettangolo = (o, x, y) => { const dx = x - o.c[0], dy = y - o.c[1]; return Math.abs(dx * o.u[0] + dy * o.u[1]) < o.a && Math.abs(-dx * o.u[1] + dy * o.u[0]) < o.b; };

/* le vie dell'anno, a pezzi: per trovare i punti per nome, per non ingombrarle e per farci camminare la gente */
let strade = [], segmenti = [];
function leggiVie() {
  strade = vie().filter(s => s.d && s.P.length > 1).map(s => { const L = [0]; for (let i = 1; i < s.P.length; i++) L.push(L[i - 1] + dist(s.P[i - 1], s.P[i])); return { n: s.n || '', P: s.P, L, lungo: L[L.length - 1] }; }).filter(s => s.lungo > 4);
  segmenti = []; for (const s of strade) for (let i = 1; i < s.P.length; i++) segmenti.push([s.P[i - 1], s.P[i]]);
}
const distVia = ([x, y]) => { let m = 1e9; for (const [a, b] of segmenti) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return m; };
function puntoSu(s, q) { let i = 1; while (i < s.L.length - 1 && s.L[i] < q) i++; const a = s.P[i - 1], b = s.P[i], l = s.L[i] - s.L[i - 1] || 1, t = Math.max(0, Math.min(1, (q - s.L[i - 1]) / l)); return { p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; }
function voluto(d) { if (typeof d[0] === 'number') return d; const s = strade.filter(x => x.n === d[0]).sort((a, b) => b.lungo - a.lungo)[0]; return s ? puntoSu(s, s.lungo * d[1]).p : null; }

/* una bottega si appoggia a un muro di casa, lontano dalle altre, lasciando libera la mezzeria della via */
const misure = b => b.ing ? { largo: b.ing[0] / 2, fondo: b.ing[1] } : { largo: 1.2, fondo: 1.1 };
const sola = (b, c) => botteghe.every(o => o === b || !o.ok || dist(o.c, c) > 5);
/* nessuna bottega nell'acqua: si sta ad almeno 5 m dalla mezzeria dei corsi d'acqua */
const ACQUE = window.DATI.acque.map(a => { const P = []; for (let i = 0; i < a.length; i += 2) P.push([a[i] / 10, a[i + 1] / 10]); return P; });
const asciutto = ([x, y]) => ACQUE.every(P => P.every((b, i) => { if (!i) return true; const a = P[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) > 5; }));
function cercaPosto(b, v) {
  const { largo, fondo } = misure(b);
  if (!b.m.libero) return officina.muroVicino(v, (c, n, t) => sola(b, c) && officina.libero(b, c, n, largo + .5, fondo + .4) && [-largo, 0, largo].every(u => { const p = [c[0] + t[0] * u + n[0] * (fondo + .15), c[1] + t[1] * u + n[1] * (fondo + .15)]; return distVia(p) > .9 && !ostacolo(...p) && asciutto(p) && asciutto([c[0] + t[0] * u + n[0] * .4, c[1] + t[1] * u + n[1] * .4]); }));
  for (let r = 0; r <= 30; r += 2) for (let k = 0; k < 16; k++) { const c = [v[0] + r * Math.cos(k * Math.PI / 8), v[1] + r * Math.sin(k * Math.PI / 8)];
    if (sola(b, c) && officina.libero(b, [c[0], c[1] - fondo / 2], [0, 1], largo + .5, fondo + .4) && asciutto(c) && distVia(c) > 1.6 && [[0, 0], [-2, 0], [2, 0], [0, 2], [0, -2]].every(([x, y]) => !muri(c[0] + x, c[1] + y))) return { m: c, n: [0, -1], t: [1, 0] }; }
}
function posiziona(b) {
  b.ok = false; const v = voluto(b.m.dove), w = v && cercaPosto(b, v); if (!w) return;
  const { n, t } = w, c = w.m, { largo, fondo } = misure(b), posto = (u, v_) => [c[0] + t[0] * u + n[0] * v_, c[1] + t[1] * u + n[1] * v_];
  Object.assign(b, { c, n, ok: true, ost: { c: posto(0, fondo / 2), u: t, a: largo * .9, b: fondo / 2 } });
  officina.occupa(b, b.m.libero ? [c[0], c[1] - fondo / 2] : c, b.m.libero ? [0, 1] : n, largo + .5, fondo + .4);
  b.piede = posto(0, .7); b.gruppo.position.set(c[0], alto(...b.piede), -c[1]); b.gruppo.rotation.y = Math.atan2(-n[0], n[1]);
  if (b.figura) { const q = b.posto; b.figura.p = q ? posto(-q.x, (/^bottega/.test(b.m.arredo[0]) ? 0 : b.fuori) - q.z) : posto(largo * .55, .45); /* posti del modello: fronte verso -z */ b.figura.verso = Math.atan2(n[0], n[1]); metti(b.figura); }
  (b.avventori || []).forEach((u, i) => { const q = b.clienti[i]; u.p = posto(-q.x, -q.z); u.verso = Math.atan2(n[0], n[1]) - q.ry; metti(u); });
}
async function monta(m) {
  const b = { m, gruppo: new T3.Group(), pezzi: [], ok: false }; b.gruppo.visible = false; radice.add(b.gruppo);
  for (let i = 0; i < m.arredo.length; i++) {
    const [id, nodo] = m.arredo[i].split(':'), x = await officina.modello(id), o = (nodo ? x.g.scene.getObjectByName(nodo) : x.g.scene).clone(true);
    const u = m.arredo.length > 1 ? (i - (m.arredo.length - 1) / 2) * (id === 'tavolo_notaio' ? 1.5 : 1.15) : 0, v = /^bottega/.test(id) ? .05 : /^banco/.test(id) ? 1 : 1.15; // il tavolo lascia il posto a chi siede dietro
    b.fuori = v;
    if (m.arredo.length === 1) { const P = x.d.posti || {}; b.ing = x.d.ingombro; b.posto = P.artigiano || P.notaio; b.clienti = [P.cliente2, P.cliente].filter(q => q && m.nome === 'oste'); }
    o.visible = true; o.position.set(u, 0, -v); o.rotation.set(0, 0, 0); o.traverse(y => { if (y.isMesh) y.castShadow = y.receiveShadow = true; });
    b.gruppo.add(o); b.pezzi.push({ id: nodo ? null : id, o, ricco: null });
  }
  b.figura = gente(m.chi, [0, 0], 0, { banco: m.chi === 'mercante', tipo: m.chi === 'mercante' ? null : m.chi, lavoro: m.gesto }); b.figura.o.visible = false; b.figura.suono = TIPO[m.nome];
  b.avventori = (b.clienti || []).map(() => { const u = gente('artigiano_seduto', [0, 0], 0, { tipo: 'artigiano_seduto', lavoro: 'beve' }); u.o.visible = false; return u; });
  botteghe.push(b); posiziona(b);
  if (!b.ok) console.warn('popolo: nessun posto per ' + m.nome);
  ridisegna();
}
/* che rumore fa ciascuno (citta.mestieri, per gioco/ambiente.js) */
const TIPO = { 'conciapelli': 'conciatore', 'tintore': 'conciatore', 'lanaioli': 'telaio', 'tessitore di guarnelli': 'telaio', 'beccaio': 'beccaio', 'muratori e scalpellini': 'scalpellino', 'calcinai e cavatori': 'scalpellino',
  'vasaio': 'vasaio', 'fornaio': 'fornaio', 'oste': 'oste', 'calzolaio': 'calzolaio', 'fabbro': 'fabbro', 'spadaio e corazzaio': 'fabbro', 'falegname': 'falegname', 'fusaro e tornitore': 'falegname', 'pescivendolo': 'mercato' };

/* ---------- figure ---------- */
const mostrati = [];
function gente(id, p, verso, q) {
  const scelte = { colore: officina.PANNI[rnd() * officina.PANNI.length | 0], cappello: rnd() < .55 }, rig = officina.vestito(figure[id], q, scelte), o = new T3.Group(), scala = id === 'artigiano_seduto' || id === 'bambino' ? 1 : .92 + .12 * rnd(); // chi siede deve toccare lo sgabello
  o.scale.setScalar(scala); o.add(rig.radice);
  const u = { ...q, id, p, verso, scelte, o, lontano: rig, vicino: null, rig, ora: null, vel: figure[id].passo * scala, colpi: figure[id].colpi };
  suona(u, q.lavoro || 'fermo'); rig.mixer.update(rnd() * 2.4); metti(u); radice.add(o); mostrati.push(u); return u;
}
/* chi porta qualcosa ha le sue versioni dei gesti: u.suff */
const gesto = (u, n) => u.rig.azioni[n + (u.suff || '')] || u.rig.azioni[n] || u.rig.azioni.fermo;
function suona(u, n) { if (u.ora === n) return; const a = gesto(u, n); a.reset().play(); if (u.ora) { const v = gesto(u, u.ora); if (v !== a) v.crossFadeTo(a, .25, false); } u.ora = n; }
function metti(u) { u.o.position.set(u.p[0], alto(...u.p), -u.p[1]); u.o.rotation.y = -u.verso; }
function cambia(u, ricca) {
  if (ricca && !u.vicino) { const f = figure[u.id].ricco; if (!f) return false; u.vicino = officina.vestito(f, u, u.scelte); u.vicino.radice.visible = false; u.o.add(u.vicino.radice); }
  const rig = ricca ? u.vicino : u.lontano; if (rig === u.rig) return false;
  u.rig.radice.visible = false; rig.radice.visible = true; u.rig = rig; const g = u.ora; u.ora = null; rig.mixer.stopAllAction(); suona(u, g); return true;
}

/* ---------- passanti: esistono solo attorno a chi guarda, con un tetto ---------- */
const TETTO = Math.round(28 * window.QUALITA.p.gente), RAGGIO = 65, passanti = [];
/* chi passa, in quest'ordine (modello:carico); le proporzioni sono invenzione */
const FOLLA = ['soldati_popolano', 'donna', 'portatore', 'mercante', 'bambino', 'donna:_cesta', 'soldati_popolano', 'anziano', 'donna', 'portatore:_fascina', 'soldati_popolano', 'frate', 'bambino', 'donna:_cesta',
  'soldati_popolano', 'mercante', 'portatore:_secchi', 'donna', 'anziano', 'soldati_popolano', 'donna', 'soldati_popolano', 'bambino', 'mercante', 'donna:_cesta', 'soldati_popolano', 'donna', 'frate'];
const PRINCIPALI = /Consoli|Piazza Grande|Cattedrale|Galeotti|Piazza San Giovanni|Repubblica|Baldassini|XX Settembre|Cairoli|Savelli|Dante|Piccardi|Piccotti/;
const peso = (s, p) => (PRINCIPALI.test(s.n) ? 3 : 1) * (dist(p, [60, 37]) < 90 || dist(p, [-5, -35]) < 90 ? 2 : 1);
const dentroCitta = p => p[0] > -520 && p[0] < 520 && p[1] > -420 && p[1] < 420;
let attorno = [], centro = null, quanti = 0;
function guardaAttorno(f) {
  centro = f; attorno = []; let somma = 0;
  for (const s of strade) for (let q = 2; q < s.lungo; q += 6) { const { p } = puntoSu(s, q); if (dist(p, f) < RAGGIO && dentroCitta(p) && !ostacolo(...p)) { const k = peso(s, p); attorno.push({ s, q, k }); somma += k; } }
  const epoca = annoOra < 1200 ? .5 : annoOra >= PESTE[0] && annoOra <= PESTE[1] ? .55 : 1;
  quanti = Math.round(TETTO * Math.min(1, somma / 150) * epoca);
}
function colloca(u, lontanoDa) {
  for (let k = 0; k < 12; k++) {
    let r = rnd() * attorno.reduce((a, x) => a + x.k, 0), c = attorno[0]; for (const x of attorno) if ((r -= x.k) <= 0) { c = x; break; }
    if (!c) return false;
    const { p, u: d } = puntoSu(c.s, c.q); if (lontanoDa && dist(p, lontanoDa) < 18 && k < 11) continue; // non si compare sotto il naso
    const va = rnd() < .5 ? 1 : -1;
    for (const lato of [(rnd() - .5) * 1.6, 0, .7, -.7]) { const n = [p[0] - d[1] * lato * va, p[1] + d[0] * lato * va];
      if (solido(...n) || passanti.some(w => w !== u && w.o.visible && dist(w.p, n) < 1.1)) continue; // né dentro un muro né addosso a un altro
      Object.assign(u, { s: c.s, q: c.q, va, lato, p: n, sosta: 0, fermo: 0 }); return true; }
  }
  return false;
}
/* chi cammina non entra nei muri e non monta addosso agli altri: si scosta di lato e, se non passa, torna indietro per un'altra strada */
const LATI = [0, .5, -.5, 1, -1, 1.6, -1.6];
function cammina(u, dt, chi) {
  if (u.sosta > 0) { u.sosta -= dt; suona(u, 'fermo'); return; }
  const v = 1 * u.vel / 1.3; let q = u.q + u.va * v * dt, s = u.s, va = u.va;
  if (q < 0 || q > s.lungo) { // in fondo alla via: se ne imbocca un'altra che parte da lì, o si torna indietro
    const capo = s.P[q < 0 ? 0 : s.P.length - 1], altre = [];
    for (const x of strade) if (x !== s) { if (dist(x.P[0], capo) < 3) altre.push([x, 0, 1]); else if (dist(x.P[x.P.length - 1], capo) < 3) altre.push([x, x.lungo, -1]); }
    if (altre.length) [s, q, va] = altre[rnd() * altre.length | 0]; else { va = -va; q = Math.max(0, Math.min(s.lungo, q)); }
  }
  const { p, u: d } = puntoSu(s, q);
  for (const dl of LATI) {
    const lato = Math.max(-1.8, Math.min(1.8, u.lato + dl)), meta = [p[0] - d[1] * lato * va, p[1] + d[0] * lato * va], l = dist(meta, u.p), m = Math.min(l, v * dt * 1.6);
    if (l < 1e-3) break;
    const n = [u.p[0] + (meta[0] - u.p[0]) * m / l, u.p[1] + (meta[1] - u.p[1]) * m / l], avanti = [u.p[0] + (meta[0] - u.p[0]) / l * .5, u.p[1] + (meta[1] - u.p[1]) / l * .5];
    if (solido(...n) || solido(...avanti) || occupato(u.o, u.p, n) || occupato(u.o, u.p, avanti)) continue;
    const g = Math.atan2(n[0] - u.p[0], n[1] - u.p[1]) - u.verso; u.verso += Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 8);
    Object.assign(u, { s, q, va, lato, p: n, fermo: 0 }); suona(u, 'passo'); gesto(u, 'passo').timeScale = v / u.vel; metti(u);
    if (rnd() < dt * .03) u.sosta = 2 + rnd() * 6;
    return;
  }
  suona(u, 'fermo'); u.fermo = (u.fermo || 0) + dt;
  if (u.fermo > 1.2) { u.va = -u.va; u.lato = -u.lato; u.fermo = 0; u.sosta = rnd() * .8; } // la strada è chiusa: se ne prende un'altra
}

/* ---------- stato ---------- */
let annoOra = null, pronto = false, caricando = null, firma = '';
async function carica() {
  for (const id of ['soldati_popolano', 'mercante', 'artigiano_fabbro', 'artigiano_falegname', 'artigiano_mani', 'artigiano_seduto', 'donna', 'bambino', 'anziano', 'frate', 'portatore']) { const x = await officina.modello(id); figure[id] = officina.scheda(id, x); figure[id].velocita = x.d.velocita; }
  leggiVie();
  for (let i = 0; i < TETTO; i++) { const [id, suff = ''] = FOLLA[i % FOLLA.length].split(':');
    const u = gente(id, [0, 0], 0, id === 'frate' ? { tipo: 'frate' } : { banco: id === 'mercante' }); // il saio non si tinge
    Object.assign(u, { suff, passante: true, vel: (figure[id].velocita['passo' + suff] || figure[id].passo) * u.o.scale.x }); suona(u, 'fermo'); passanti.push(u); }
  pronto = true; applica();
  for (const m of MESTIERI) await monta(m).catch(e => console.error('popolo: ' + m.nome + ': ' + e.message));
  applica(); ridisegna();
  if (officina.RICCO) {
    for (const id in figure) { const x = await officina.ricco(id); if (x) figure[id].ricco = officina.scheda(id, x); }
    scelta = 0; ridisegna();
  }
}
const aperta = m => annoOra >= m.da && annoOra <= (m.fino || A) && !(annoOra >= PESTE[0] && annoOra <= PESTE[1] && /merciaio|cavatori/.test(m.nome));
function applica() { radice.visible = annoOra !== null && annoOra >= DA && annoOra <= A; centro = null; scelta = 0; }

/* la versione ricca di una bottega si legge la prima volta che ci si avvicina */
async function arricchisci(b) {
  b.chiesto = true;
  for (const z of b.pezzi) if (z.id) { const x = await officina.ricco(z.id); if (!x) continue; const o = x.g.scene.clone(true); o.position.copy(z.o.position); o.rotation.copy(z.o.rotation); o.traverse(y => { if (y.isMesh) y.castShadow = y.receiveShadow = true; }); o.visible = false; z.ricco = o; b.gruppo.add(o); scelta = 0; }
}

/* che cosa si vede da qui: botteghe entro 130 m, ricche entro 25; le figure si muovono entro 70 */
let scelta = 0, nascosti = false;
function scegli(cam, f) {
  for (const b of botteghe) {
    const si = b.ok && aperta(b.m) && dist(b.c, f) < 130; b.gruppo.visible = si; for (const u of [b.figura, ...(b.avventori || [])]) if (u) u.o.visible = si;
    if (!si) continue;
    if (officina.RICCO && !b.chiesto && Math.hypot(cam.x - b.gruppo.position.x, cam.z - b.gruppo.position.z) < officina.VICINO + 15) arricchisci(b);
    const g = b.gruppo.position, v = Math.hypot(cam.x - g.x, cam.y - g.y - 1, cam.z - g.z) < officina.VICINO; for (const z of b.pezzi) if (z.ricco) { z.ricco.visible = v; z.o.visible = !v; }
  }
  if (!officina.RICCO) return;
  const d = u => Math.hypot(cam.x - u.p[0], cam.y - u.o.position.y - 1, cam.z + u.p[1]), primi = new Set(mostrati.filter(u => u.o.visible && d(u) < officina.VICINO).sort((a, b) => d(a) - d(b)).slice(0, 6));
  for (const u of mostrati) cambia(u, primi.has(u));
}

return {
  mestieri() { return !radice.visible ? [] : botteghe.filter(b => b.ok && aperta(b.m) && TIPO[b.m.nome]).map(b => ({ tipo: TIPO[b.m.nome], x: +b.figura.p[0].toFixed(1), y: +b.figura.p[1].toFixed(1) })); },
  get botteghe() { return botteghe.filter(b => b.ok && annoOra !== null && aperta(b.m)).map(b => ({ nome: b.m.nome, p: [+(b.c[0] + b.n[0] * 2.4).toFixed(1), +(b.c[1] + b.n[1] * 2.4).toFixed(1)] })); },
  /* tratti di muro occupati da una bottega: citta.js non vi posa porte, archi e tettoie della casa */
  sagome() { return !radice.visible ? [] : botteghe.filter(b => b.ok && !b.m.libero && aperta(b.m)).map(b => ({ c: b.c, n: b.n, mezzo: misure(b).largo })); },
  get passanti() { return radice.visible ? passanti.filter(u => u.o.visible).length : 0; },
  /* chi si vede, per farne corpi solidi (folla.js); chi lavora seduto non si sposta */
  corpi(l) { if (radice.visible) for (const u of mostrati) if (u.o.visible) l.push({ o: u.o, p: u.p, fisso: u.id === 'artigiano_seduto' }); },
  anno(y) {
    const prima = annoOra; annoOra = y;
    if (y !== null && y >= DA && y <= A) {
      if (!caricando) caricando = carica().catch(e => console.error('popolo:', e.message));
      else if (pronto && y !== prima) { leggiVie(); for (const b of botteghe) if (!b.ok || !b.m.libero && !muri(b.c[0] - b.n[0] * .6, b.c[1] - b.n[1] * .6)) posiziona(b);
        /* il suolo cambia con gli anni (la Piazza Grande sale mentre la costruiscono): chi resta al suo posto lo segue */
        for (const b of botteghe) if (b.ok) b.gruppo.position.y = alto(...b.piede); mostrati.forEach(metti); }
    }
    applica();
  },
  ostacolo(x, y) { return radice.visible && botteghe.some(b => b.ok && Math.abs(b.c[0] - x) < 5 && Math.abs(b.c[1] - y) < 5 && aperta(b.m) && nelRettangolo(b.ost, x, y)); },
  passo(dt, cam, chi, mirino) {
    if (!pronto || !radice.visible) return false;
    const f = chi || [mirino.x, -mirino.z], lontano = !chi && Math.hypot(cam.x - mirino.x, cam.y - mirino.y, cam.z - mirino.z) > 320;
    if (lontano) { if (!nascosti) { nascosti = true; for (const u of mostrati) u.o.visible = false; for (const b of botteghe) b.gruppo.visible = false; centro = null; return true; } return false; }
    nascosti = false; let rifatto = false;
    if (!centro || dist(centro, f) > 8) {
      const nuovo = !centro || dist(centro, f) > 40; guardaAttorno(f); rifatto = true;
      passanti.forEach((u, i) => { const si = i < quanti; if (si && (nuovo || !u.o.visible || dist(u.p, f) > RAGGIO + 5)) { u.o.visible = colloca(u, nuovo ? null : f); if (u.o.visible) metti(u); } else if (!si) u.o.visible = false; });
    }
    if (--scelta <= 0 || rifatto) { scelta = 30; scegli(cam, f); }
    let mosso = false;
    for (const u of mostrati) {
      if (!u.o.visible || Math.hypot(cam.x - u.p[0], -cam.z - u.p[1]) > 110) continue;
      if (u.passante) cammina(u, dt, chi);
      else if ((u.cambio = (u.cambio ?? 4 + rnd() * 8) - dt) < 0) { const g = u.ora === u.lavoro ? 'fermo' : u.lavoro; suona(u, g); u.cambio = g === 'fermo' ? 2 + rnd() * 3 : 6 + rnd() * 10; }
      officina.anima(u, u.rig.mixer, u.rig.azioni, dt, u.suono); mosso = true;
    }
    return mosso || rifatto;
  }
};
};
