/* Ikuvium · la vita nei castelli del contado: un piccolo mercato, qualche mestiere, qualche persona.
   INVENZIONE: di mercati e botteghe in questi castelli non abbiamo notizie. Documentati sono solo i capitani di custodia
   di alcuni (Vallingegno 1355, Baccaresca 1389, Sant'Angelo d'Assino 1376) e il capitano e notaio di Camporeggiano (1326).
   Si costruisce solo quando ci si avvicina (RAGGIO). Metri di citta.js: x est, y nord.
   creaBorghi(env) -> { anno(y), passo(dt, camera, giocatore, mirino), ostacolo(x, y), mestieri(), stato } */
window.creaBorghi = function ({ T3, S, officina, castelli, muri, quota, ZERO, ridisegna, occupato = () => false }) {

const DA = 1151, A = 1482, PESTE = [1348, 1376], RAGGIO = 330;
const alto = (x, y) => quota(x, y) - ZERO, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* quanto è grande ciascun borgo (pianta e importanza del castello) */
const TAGLIA = { petroia: 3, branca: 3, colpalombo: 3, montelovesco: 3, vallingegno: 2, biscina: 2, carbonana: 2, colmollaro: 2, ghigiano: 2 }; // gli altri: 1
const COSA = {
  1: { banchi: ['banco_ortaggi'], botteghe: ['fabbro'], passanti: ['donna', 'soldati_popolano'], bestie: ['asino'] },
  2: { banchi: ['banco_ortaggi', 'banco_pane'], botteghe: ['fabbro', 'fornaio'], passanti: ['donna:_cesta', 'soldati_popolano', 'anziano', 'bambino'], bestie: ['asino', 'pecora'] },
  3: { banchi: ['banco_ortaggi', 'banco_pane', 'banco_stoffe', 'banco_vasellame'], botteghe: ['fabbro', 'fornaio', 'falegname', 'oste'], passanti: ['donna:_cesta', 'soldati_popolano', 'anziano', 'bambino', 'portatore:_fascina', 'donna', 'soldati_popolano'], bestie: ['asino', 'pecora', 'pecora'] }
};
const ARTE = { fabbro: ['artigiano_fabbro', 'martella', 'fabbro'], fornaio: ['artigiano_mani', 'inforna', 'fornaio'], falegname: ['artigiano_falegname', 'pialla', 'falegname'], oste: ['artigiano_mani', 'versa', 'oste'], notaio: ['artigiano_seduto', 'scrive', null] };

/* ---------- dove c'è posto ---------- */
/* la quota più alta di ciò che c'è, a caselle di mezzo metro: si calcola una volta per castello dai triangoli del modello
   (le facce e, per non perdere muri e paletti verticali, anche i lati) */
const CELLA = .5;
function altezze(c) {
  const R = Math.max(...c.P.map(p => dist(p, c.C))) + 28, x0 = c.C[0] - R, y0 = c.C[1] - R, N = Math.ceil(R * 2 / CELLA) + 1, H = new Float32Array(N * N).fill(-1e9), v = [new T3.Vector3(), new T3.Vector3(), new T3.Vector3()];
  const segna = (x, z, h) => { const i = Math.round((x - x0) / CELLA), j = Math.round((-z - y0) / CELLA); if (i >= 0 && j >= 0 && i < N && j < N && h > H[j * N + i]) H[j * N + i] = h; };
  c.gruppo && c.gruppo.updateMatrixWorld(true);
  c.gruppo && c.gruppo.traverse(o => {
    if (!o.isMesh) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count;
    for (let t = 0; t < n; t += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(t + k) : t + k).applyMatrix4(o.matrixWorld);
      const [a, b, d] = v;
      for (const [p, q] of [[a, b], [b, d], [d, a]]) { const m = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / CELLA) || 1; for (let k = 0; k <= m; k++) segna(p.x + (q.x - p.x) * k / m, p.z + (q.z - p.z) * k / m, p.y + (q.y - p.y) * k / m); }
      const det = (b.z - d.z) * (a.x - d.x) + (d.x - b.x) * (a.z - d.z); if (Math.abs(det) < .05) continue;
      for (let x = Math.ceil((Math.min(a.x, b.x, d.x) - x0) / CELLA) * CELLA + x0; x <= Math.max(a.x, b.x, d.x); x += CELLA)
        for (let z = -y0 - Math.floor((-y0 - Math.min(a.z, b.z, d.z)) / CELLA) * CELLA; z <= Math.max(a.z, b.z, d.z); z += CELLA) {
          const u = ((b.z - d.z) * (x - d.x) + (d.x - b.x) * (z - d.z)) / det, w = ((d.z - a.z) * (x - d.x) + (a.x - d.x) * (z - d.z)) / det;
          if (u >= 0 && w >= 0 && u + w <= 1) segna(x, z, u * a.y + w * b.y + (1 - u - w) * d.y); }
    }
  });
  return (x, y) => { const i = Math.round((x - x0) / CELLA), j = Math.round((y - y0) / CELLA); return i >= 0 && j >= 0 && i < N && j < N ? H[j * N + i] : -1e9; };
}
/* libero un punto: fuori dai muri e nessuna cosa del castello sopra il terreno (tetti, cinte, scale) */
const punto = (c, x, y) => !muri(x, y) && c.sopra(x, y) < alto(x, y) + .45;
/* un rettangolo largo 2a lungo t e profondo da v0 a v1 lungo n, in piano */
function rettLibero(c, o, t, n, a, v0, v1, pend = .9) {
  let mi = 1e9, ma = -1e9;
  for (let u = -a; u <= a + .01; u += a / Math.ceil(a / .7)) for (let v = v0; v <= v1 + .01; v += (v1 - v0) / Math.ceil((v1 - v0) / .7)) {
    const x = o[0] + t[0] * u + n[0] * v, y = o[1] + t[1] * u + n[1] * v; if (!punto(c, x, y)) return false; const q = alto(x, y); mi = Math.min(mi, q); ma = Math.max(ma, q); }
  return ma - mi < pend;
}
const nelPoligono = (P, [x, y]) => P.reduce((d, a, i) => { const b = P[(i || P.length) - 1]; return a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] ? !d : d; }, false);
const distBordo = (P, p) => Math.min(...P.map((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); }));
/* i punti da provare, dal cuore del castello in fuori: prima quelli dentro il recinto, poi quelli ai suoi piedi */
function griglia(c) {
  const R = Math.max(...c.P.map(p => dist(p, c.C))) + 24, L = [];
  for (let x = -R; x <= R; x += 2) for (let y = -R; y <= R; y += 2) { const p = [c.C[0] + x, c.C[1] + y], dentro = nelPoligono(c.P, p), d = distBordo(c.P, p);
    if (!dentro && d > 20) continue; L.push({ p, k: (dentro ? 0 : 40 + d * 2) + Math.hypot(x, y) }); }
  return L.sort((a, b) => a.k - b.k).map(q => q.p);
}
/* banco: libero tutt'intorno, col fronte verso il centro del borgo */
function postoBanco(c, b, preso) {
  for (const [pend, entro] of [[.9, 12], [1.5, 1e9]]) for (const p of b.punti) { // meglio un po' in pendio che lontano dalle case
    if (dist(p, b.cuore) > entro) continue;
    const d = [b.cuore[0] - p[0], b.cuore[1] - p[1]], l = Math.hypot(...d) || 1, n = l > 1.5 ? [d[0] / l, d[1] / l] : [0, -1], t = [-n[1], n[0]];
    if (preso(p, 3.6) || !rettLibero(c, p, t, n, 1.6, -1.6, 2.2, pend)) continue;
    return { c: p, n, t };
  }
}
/* bottega: con le spalle a un muro del castello; se non c'è un tratto adatto, in uno spiazzo */
function postoBottega(c, b, preso, largo, fondo) {
  const lati = [];
  for (const z of c.solidi) { const P = z.P, m = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
    P.forEach((a, i) => { const e = P[(i + 1) % P.length], l = dist(a, e); if (l < largo * 2) return; const t = [(e[0] - a[0]) / l, (e[1] - a[1]) / l]; let n = [t[1], -t[0]];
      if ((a[0] - m[0]) * n[0] + (a[1] - m[1]) * n[1] < 0) n = [-n[0], -n[1]];
      for (let s = largo; s <= l - largo; s += 1.5) for (const via of [.15, .7, 1.4]) { const p = [a[0] + t[0] * s + n[0] * via, a[1] + t[1] * s + n[1] * via]; lati.push({ p, n, t: [-n[1], n[0]], k: dist(p, b.cuore) + via * 3 }); } }); }
  for (const q of lati.sort((x, y) => x.k - y.k)) if (!preso(q.p, 4.5) && rettLibero(c, q.p, q.t, q.n, largo, .15, fondo + 1)) return { c: q.p, n: q.n, t: q.t };
  return postoBanco(c, b, preso);
}

/* ---------- figure ---------- */
const figure = {};
async function scheda(id) { if (!figure[id]) { const x = await officina.modello(id); if (!figure[id]) { figure[id] = officina.scheda(id, x); figure[id].velocita = x.d.velocita; } } return figure[id]; }
let caso = 5; const rnd = () => (caso = (caso * 16807) % 2147483647) / 2147483647;
const radice = new T3.Group(); S.add(radice);
function gente(b, id, p, verso, q = {}) {
  const scelte = { colore: officina.PANNI[rnd() * officina.PANNI.length | 0], cappello: rnd() < .55 }, rig = officina.vestito(figure[id], q, scelte), o = new T3.Group();
  const scala = id === 'artigiano_seduto' || id === 'bambino' || q.bestia ? 1 : .92 + .12 * rnd(); o.scale.setScalar(scala); o.add(rig.radice);
  const u = { ...q, id, p, verso, scelte, o, lontano: rig, vicino: null, rig, ora: null, vel: figure[id].passo * scala, colpi: figure[id].colpi };
  suona(u, q.lavoro || 'fermo'); rig.mixer.update(rnd() * 2.4); metti(u); b.gruppo.add(o); b.figure.push(u); return u;
}
const gesto = (u, n) => u.rig.azioni[n + (u.suff || '')] || u.rig.azioni[n] || u.rig.azioni.fermo;
function suona(u, n) { if (u.ora === n) return; const a = gesto(u, n); a.reset().play(); if (u.ora) { const v = gesto(u, u.ora); if (v !== a) v.crossFadeTo(a, .25, false); } u.ora = n; }
function metti(u) { u.o.position.set(u.p[0], alto(...u.p), -u.p[1]); u.o.rotation.y = -u.verso; }
function cambia(u, ricca) {
  if (ricca && !u.vicino) { const f = figure[u.id].ricco; if (!f) return false; u.vicino = officina.vestito(f, u, u.scelte); u.vicino.radice.visible = false; u.o.add(u.vicino.radice); }
  const rig = ricca ? u.vicino : u.lontano; if (rig === u.rig) return false;
  u.rig.radice.visible = false; rig.radice.visible = true; u.rig = rig; const g = u.ora; u.ora = null; rig.mixer.stopAllAction(); suona(u, g); return true;
}
/* chi gira per il borgo va e viene in linea retta tra punti liberi; si ferma davanti a chi gioca */
function diritto(c, a, e) { const n = Math.ceil(dist(a, e) / .8); for (let i = 1; i <= n; i++) if (!punto(c, a[0] + (e[0] - a[0]) * i / n, a[1] + (e[1] - a[1]) * i / n)) return false; return true; }
function mete(c, b, preso) {
  const L = []; for (const p of b.punti) { if (L.length >= 26) break; if (dist(p, b.cuore) > 24 || preso(p, 2.4) || L.some(q => dist(q, p) < 3.5) || !rettLibero(c, p, [1, 0], [0, 1], .5, -.5, .5)) continue; L.push(p); }
  return L.map((p, i) => ({ p, vicine: L.map((q, j) => j).filter(j => j !== i && dist(L[j], p) < 16 && diritto(c, p, L[j]) && !b.ost.some(o => dist(o.c, [(p[0] + L[j][0]) / 2, (p[1] + L[j][1]) / 2]) < 2)) }));
}
function cammina(b, u, dt, chi) {
  if (u.sosta > 0) { u.sosta -= dt; suona(u, u.bestia && u.rig.azioni.bruca && u.sosta > 3 ? 'bruca' : 'fermo'); return; }
  if (u.verso_ === undefined) { const v = b.mete[u.meta].vicine; if (!v.length) { u.sosta = 30; return; } u.verso_ = v[rnd() * v.length | 0]; }
  const e = b.mete[u.verso_].p, d = dist(u.p, e), v = u.vel / 1.3;
  if (d < v * dt + .05) { u.meta = u.verso_; u.verso_ = undefined; if (rnd() < (u.bestia ? .8 : .4)) u.sosta = 2 + rnd() * (u.bestia ? 14 : 7); return; }
  const g = Math.atan2(e[0] - u.p[0], e[1] - u.p[1]) - u.verso; u.verso += Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 7);
  const n = [u.p[0] + (e[0] - u.p[0]) * v * dt / d, u.p[1] + (e[1] - u.p[1]) * v * dt / d];
  if (occupato(u.o, u.p, n)) { suona(u, 'fermo'); u.fermo = (u.fermo || 0) + dt; if (u.fermo > 1.2) { const da = u.meta; u.meta = u.verso_; u.verso_ = da; u.fermo = 0; } return; } // qualcuno davanti: si aspetta, poi si torna indietro
  u.p = n; u.fermo = 0; suona(u, 'passo'); gesto(u, 'passo').timeScale = v / u.vel; metti(u);
}

/* ---------- un borgo ---------- */
async function arredo(b, id) {
  const x = await officina.modello(id), o = x.g.scene.clone(true); o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.traverse(y => { if (y.isMesh) y.castShadow = y.receiveShadow = true; }); b.gruppo.add(o);
  const z = { id, o, d: x.d, ricco: null }; b.pezzi.push(z); return z;
}
/* posa un arredo: l'asse x del modello lungo il muro, il fronte (-z) verso n; 'avanti' lo sposta in n */
function posa(z, s, avanti) { const p = [s.c[0] + s.n[0] * avanti, s.c[1] + s.n[1] * avanti]; z.o.position.set(p[0], alto(...p), -p[1]); z.o.rotation.y = Math.atan2(-s.n[0], s.n[1]); }
const locale = (s, x, v) => [s.c[0] + s.t[0] * x + s.n[0] * v, s.c[1] + s.t[1] * x + s.n[1] * v];

async function costruisci(c) {
  const b = { id: c.id, c, gruppo: new T3.Group(), pezzi: [], figure: [], ost: [], mete: [], suoni: [], pronto: false };
  radice.add(b.gruppo); b.gruppo.visible = false;
  const taglia = TAGLIA[c.id] || 1, cosa = COSA[taglia], peste = annoOra >= PESTE[0] && annoOra <= PESTE[1];
  c.sopra = altezze(c); b.punti = griglia(c);
  const posti = [], preso = (p, r) => posti.some(q => dist(q, p) < r);
  b.cuore = b.punti.find(p => rettLibero(c, p, [1, 0], [0, 1], 2.5, -2.5, 2.5)) || b.punti.find(p => punto(c, ...p)) || c.C;
  b.punti.sort((p, q) => (nelPoligono(c.P, p) ? 0 : 30) + dist(p, b.cuore) - (nelPoligono(c.P, q) ? 0 : 30) - dist(q, b.cuore));

  // le botteghe, contro i muri
  const arti = cosa.botteghe.slice(); if (c.id === 'camporeggiano' && annoOra >= 1326) arti.push('notaio'); if (c.id === 'assino') arti.length = 0; // Alfiolo e Assino: abbazia e fortilizio del vescovo
  for (const nome of arti) {
    const [chi, lavoro, suono] = ARTE[nome]; await scheda(chi);
    const z = await arredo(b, nome === 'notaio' ? 'tavolo_notaio' : 'bottega_' + nome), [largo, fondo] = z.d.ingombro || [2.4, 1.4], avanti = nome === 'notaio' ? 1.15 : .05;
    const s = postoBottega(c, b, preso, largo / 2, fondo); if (!s) { b.gruppo.remove(z.o); b.pezzi.pop(); continue; }
    posa(z, s, avanti); posti.push(locale(s, 0, fondo / 2));
    b.ost.push({ c: locale(s, 0, fondo / 2), u: s.t, a: largo * .45, b: fondo / 2 });
    const P = z.d.posti || {}, q = P.artigiano || P.notaio, p = q ? locale(s, -q.x, (nome === 'notaio' ? avanti : 0) - q.z) : locale(s, largo * .28, .45);
    const u = gente(b, chi, p, Math.atan2(s.n[0], s.n[1]), { tipo: chi, lavoro }); u.suono = suono; if (suono) b.suoni.push({ tipo: suono, x: +p[0].toFixed(1), y: +p[1].toFixed(1) });
  }
  // i banchi del mercato, col fronte al centro; dopo la peste la metà
  await scheda('mercante'); await scheda('donna');
  const banchi = peste ? cosa.banchi.slice(0, Math.ceil(cosa.banchi.length / 2)) : cosa.banchi;
  for (const [i, id] of banchi.entries()) {
    const z = await arredo(b, id), s = postoBanco(c, b, preso); if (!s) { b.gruppo.remove(z.o); b.pezzi.pop(); continue; }
    posa(z, s, 0); posti.push(s.c);
    const [largo, fondo] = z.d.ingombro || [2.4, 1.6]; b.ost.push({ c: s.c, u: s.t, a: largo * .45, b: fondo * .3 });
    const P = z.d.posti || {}, m = P.mercante || { x: 0, z: .75 }, k = P.cliente || { x: 0, z: -1 };
    gente(b, 'mercante', locale(s, -m.x, -m.z), Math.atan2(s.n[0], s.n[1]), { banco: true, lavoro: 'vende' });
    if (i % 2 === 0 && punto(c, ...locale(s, -k.x, -k.z))) { gente(b, 'donna', locale(s, -k.x, -k.z), Math.atan2(-s.n[0], -s.n[1])); posti.push(locale(s, -k.x, -k.z)); }
  }
  // la guardia del castello, chi passa e le bestie
  b.mete = mete(c, b, preso);
  const giro = c.id === 'alfiolo' ? ['frate', 'frate'] : [...(peste ? cosa.passanti.slice(0, Math.ceil(cosa.passanti.length / 2)) : cosa.passanti), 'soldati', ...(taglia === 3 ? ['soldati'] : []), ...cosa.bestie];
  for (const voce of b.mete.length > 1 ? giro : []) {
    const [id, suff = ''] = voce.split(':'); await scheda(id); const bestia = id === 'asino' || id === 'pecora', meta = rnd() * b.mete.length | 0;
    const u = gente(b, id, b.mete[meta].p, rnd() * 6.28, bestia ? { tipo: id, bestia: true } : id === 'soldati' || id === 'frate' ? { tipo: id } : {});
    Object.assign(u, { giro: true, meta, suff, sosta: rnd() * 4, vel: (figure[id].velocita['passo' + suff] || figure[id].passo) * u.o.scale.x });
  }
  b.pronto = true; ridisegna();
  return b;
}
/* i modelli ricchi si leggono dopo, senza far aspettare gli altri borghi */
async function arricchisci(b) {
  if (officina.RICCO) {
    for (const z of b.pezzi) { const x = await officina.ricco(z.id); if (!x) continue; const o = x.g.scene.clone(true); o.position.copy(z.o.position); o.rotation.copy(z.o.rotation); o.visible = false; o.traverse(y => { if (y.isMesh) y.castShadow = y.receiveShadow = true; }); z.ricco = o; b.gruppo.add(o); }
    for (const u of b.figure) if (!figure[u.id].ricco) { const x = await officina.ricco(u.id); if (x && !figure[u.id].ricco) figure[u.id].ricco = officina.scheda(u.id, x); }
  }
  scelta = 0; ridisegna();
}

/* ---------- stato ---------- */
const borghi = {}; let annoOra = null, scelta = 0, coda = Promise.resolve();
const epoca = y => y === null || y < DA || y > A ? 'x' : (y >= PESTE[0] && y <= PESTE[1] ? 'p' : '') + (y >= 1326 ? 'n' : '');
function butta() { for (const id in borghi) { borghi[id].via = true; radice.remove(borghi[id].gruppo); delete borghi[id]; } }
/* si costruisce (o rifà, se il castello è cambiato) il borgo del castello vicino */
function prepara(c) {
  const b = borghi[c.id]; if (b && b.firma === c.firma) return;
  if (b) radice.remove(b.gruppo);
  const segno = borghi[c.id] = { firma: c.firma, gruppo: new T3.Group(), pronto: false, figure: [], pezzi: [], ost: [], suoni: [] };
  coda = coda.then(async () => { if (borghi[c.id] !== segno) return; const n = await costruisci(c).catch(e => { console.error('borghi ' + c.id + ': ' + e.message); }); if (!n) return; n.firma = c.firma;
    if (borghi[c.id] !== segno) return void radice.remove(n.gruppo); borghi[c.id] = n; arricchisci(n).catch(e => console.error('borghi ' + c.id + ': ' + e.message)); });
}
const vicini = () => !radice.visible ? [] : Object.values(borghi).filter(b => b.pronto && b.gruppo.visible);

return {
  anno(y) { const prima = annoOra; annoOra = y; radice.visible = y !== null && y >= DA && y <= A; if (epoca(prima) !== epoca(y)) butta(); scelta = 0; },
  mestieri() { return vicini().flatMap(b => b.suoni); },
  get stato() { return Object.values(borghi).filter(b => b.pronto).map(b => ({ id: b.id, cuore: b.cuore.map(v => +v.toFixed(1)), botteghe: b.suoni.map(s => s.tipo), arredi: b.pezzi.map(z => z.id), posti: b.pezzi.map(z => [+z.o.position.x.toFixed(1), +(-z.o.position.z).toFixed(1)]), figure: b.figure.length, mete: b.mete.length, visibile: b.gruppo.visible })); },
  ostacolo(x, y) { return vicini().some(b => b.ost.some(o => { const dx = x - o.c[0], dy = y - o.c[1]; return Math.abs(dx * o.u[0] + dy * o.u[1]) < o.a && Math.abs(-dx * o.u[1] + dy * o.u[0]) < o.b; })); },
  corpi(l) { for (const b of vicini()) for (const u of b.figure) if (u.o.visible) l.push({ o: u.o, p: u.p, r: u.bestia ? .55 : .3, fisso: u.id === 'artigiano_seduto' }); },
  passo(dt, cam, chi, mirino) {
    if (!radice.visible) return false;
    const f = chi || [mirino.x, -mirino.z], lontano = !chi && Math.hypot(cam.x - mirino.x, cam.y - mirino.y, cam.z - mirino.z) > 420;
    let mosso = false;
    if (--scelta <= 0) {
      scelta = 30; const L = castelli();
      for (const id in borghi) { const c = L.find(x => x.id === id), b = borghi[id], si = !!c && !lontano && dist(c.C, f) < RAGGIO; if (b.gruppo.visible !== (si && b.pronto)) { b.gruppo.visible = si && b.pronto; mosso = true; } }
      if (!lontano) for (const c of L) if (dist(c.C, f) < RAGGIO) prepara(c);
      for (const b of vicini()) { const d = p => Math.hypot(cam.x - p.x, cam.y - p.y - 1, cam.z - p.z);
        for (const z of b.pezzi) if (z.ricco) { const v = d(z.o.position) < officina.VICINO; z.ricco.visible = v; z.o.visible = !v; }
        if (officina.RICCO) { const primi = new Set(b.figure.filter(u => d(u.o.position) < officina.VICINO).sort((p, q) => d(p.o.position) - d(q.o.position)).slice(0, 6)); for (const u of b.figure) cambia(u, primi.has(u)); } }
    }
    for (const b of vicini()) for (const u of b.figure) {
      if (Math.hypot(cam.x - u.p[0], -cam.z - u.p[1]) > 110) continue;
      if (u.giro) cammina(b, u, dt, chi);
      else if (u.lavoro && (u.cambio = (u.cambio ?? 4 + rnd() * 8) - dt) < 0) { const g = u.ora === u.lavoro ? 'fermo' : u.lavoro; suona(u, g); u.cambio = g === 'fermo' ? 2 + rnd() * 3 : 6 + rnd() * 10; }
      officina.anima(u, u.rig.mixer, u.rig.azioni, dt, u.suono); mosso = true;
    }
    return mosso;
  }
};
};
