/* Ikuvium · i poderi: case coloniche sparse nella piana attorno a Gubbio e lungo le strade dei castelli.
   IPOTESI RICOSTRUTTIVA: che la campagna fosse coltivata è certo, ma nessuna di queste case, né il suo posto, è documentata.
   Ogni podere è composto a pezzi (PEZZI) con un seme fisso: lo stesso podere è sempre uguale, due vicini sono diversi.
   Per aggiungere un pezzo nuovo basta una voce in PEZZI. Metri di citta.js: x est, y nord.
   creaPoderi(env) -> { anno(y), passo(dt, camera, giocatore, mirino), ostacolo(x, y), elenco } */
window.creaPoderi = function ({ T3, S, officina, TER, quota, ZERO, case_, mura, vietato, alberi, strade, ridisegna }) {

const DA = 1151, A = 1482, PESTE = [1348, 1376];
const alto = (x, y) => quota(x, y) - ZERO, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const semino = s => { let k = (s % 2147483646) + 1; const f = () => (k = (k * 16807) % 2147483647) / 2147483647; f(); f(); f();
  f.tra = (a, b) => a + (b - a) * f(); f.uno = L => L[f() * L.length | 0]; f.se = p => f() < p; return f; };
const lin = h => { const c = new T3.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };

/* ---------- geometria: tutto a colori per vertice, fuso in poche maglie ---------- */
const sacco = () => ({ P: [], C: [], K: [] });
function tri(G, a, b, c, col, k) { for (const p of [a, b, c]) { G.P.push(p[0], p[1], p[2]); G.C.push(col[0] * k, col[1] * k, col[2] * k); } G.K.push(col.m || 'liscio'); }
const quad = (G, a, b, c, d, col, k = 1) => { tri(G, a, b, c, col, k); tri(G, a, c, d, col, k); };
/* un riferimento locale: u lungo il fronte, v verso il fronte, h sopra la quota di base */
const telaio = (x, y, a, base) => { const c = Math.cos(a), s = Math.sin(a); const f = (u, v, h) => [x + c * u - s * v, base + h, -(y + s * u + c * v)]; f.piano = (u, v) => [x + c * u - s * v, y + s * u + c * v]; f.x = x; f.y = y; f.a = a; f.base = base; return f; };
/* blocco con le quattro facce e il coperchio */
function blocco(G, F, u0, u1, v0, v1, h0, h1, col, su = true) {
  const q = (a, b, k) => quad(G, F(a[0], a[1], h0), F(b[0], b[1], h0), F(b[0], b[1], h1), F(a[0], a[1], h1), col, k);
  q([u0, v1], [u1, v1], 1); q([u1, v1], [u1, v0], .9); q([u1, v0], [u0, v0], .96); q([u0, v0], [u0, v1], .86);
  if (su) quad(G, F(u0, v0, h1), F(u1, v0, h1), F(u1, v1, h1), F(u0, v1, h1), col, 1.05);
}
/* tetto: due falde col colmo lungo u, oppure una falda che scende verso il retro */
function tetto(G, F, a, b, h, salita, falde, col, muro) {
  const s = .35, e = .12;
  if (falde === 2) { const colmo = h + salita;
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const p = i / 3, q = (i + 1) / 3, y = t => k * (b + s) * (1 - t), z = t => h - e + (salita + e) * t; quad(G, F(-a - s, y(p), z(p)), F(a + s, y(p), z(p)), F(a + s, y(q), z(q)), F(-a - s, y(q), z(q)), col, (k > 0 ? 1.04 : .9) * (i === 1 ? .94 : 1)); }
    for (const k of [-1, 1]) tri(G, F(k * a, -b, h), F(k * a, b, h), F(k * a, 0, colmo), muro, .9);
  } else { const t = h + salita;
    quad(G, F(-a - s, b + s, t + .1), F(a + s, b + s, t + .1), F(a + s, -b - s, h - e), F(-a - s, -b - s, h - e), col, 1);
    for (const k of [-1, 1]) tri(G, F(k * a, -b, h), F(k * a, b, h), F(k * a, b, t), muro, .9);
    quad(G, F(-a, b, h), F(a, b, h), F(a, b, t), F(-a, b, t), muro, 1);
  }
}
/* un'apertura appena fuori dal muro */
const finestra = (G, F, u, v, h, l, a, col) => quad(G, F(u - l / 2, v, h), F(u + l / 2, v, h), F(u + l / 2, v, h + a), F(u - l / 2, v, h + a), col);
function cono(G, F, u, v, h0, h1, r, col, n = 7) { for (let i = 0; i < n; i++) { const a = i * 6.283 / n, b = (i + 1) * 6.283 / n; tri(G, F(u + Math.cos(a) * r, v + Math.sin(a) * r, h0), F(u + Math.cos(b) * r, v + Math.sin(b) * r, h0), F(u, v, h1), col, .85 + .25 * (i % 3) / 2); } }
function tamburo(G, F, u, v, h0, h1, r, col, n = 10) { for (let i = 0; i < n; i++) { const a = i * 6.283 / n, b = (i + 1) * 6.283 / n; quad(G, F(u + Math.cos(a) * r, v + Math.sin(a) * r, h0), F(u + Math.cos(b) * r, v + Math.sin(b) * r, h0), F(u + Math.cos(b) * r, v + Math.sin(b) * r, h1), F(u + Math.cos(a) * r, v + Math.sin(a) * r, h1), col, .8 + .3 * Math.abs(Math.cos(a))); } }
function staccionata(G, F, L, col, alt = 1.05) {
  for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], l = dist(a, b), n = Math.ceil(l / 2);
    for (let k = 0; k < n; k++) { const p = k / n, q = (k + 1) / n, P = [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p], Q = [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
      const hp = alto(...F.piano(...P)) - F.base, hq = alto(...F.piano(...Q)) - F.base;
      blocco(G, F, P[0] - .06, P[0] + .06, P[1] - .06, P[1] + .06, hp - .2, hp + alt, col);
      for (const h of [.45, .85]) quad(G, F(P[0], P[1], hp + h * alt), F(Q[0], Q[1], hq + h * alt), F(Q[0], Q[1], hq + h * alt + .09), F(P[0], P[1], hp + h * alt + .09), col, .95); } }
}
/* un pezzo di suolo (campo, aia, orto) steso sul rilievo: tinta a chiazze sfumate, per vertice, e bordi un poco storti */
const grana = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };
function steso(G, F, u0, u1, v0, v1, col, su = .14, passo = 6, storto = 0) {
  const n = Math.max(1, Math.ceil((u1 - u0) / passo)), m = Math.max(1, Math.ceil((v1 - v0) / passo)), N = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { let u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * j / m;
    if (storto) { const o = F.piano(u, v); if (i === 0 || i === n) u += (grana(o[0], o[1]) - .5) * storto; if (j === 0 || j === m) v += (grana(o[1], o[0]) - .5) * storto; }
    const q = F.piano(u, v); N.push({ p: [q[0], alto(...q) + su, -q[1]], k: .93 + .14 * grana(Math.round(q[0] / 3), Math.round(q[1] / 3)) }); }
  const vert = q => { G.P.push(q.p[0], q.p[1], q.p[2]); G.C.push(col[0] * q.k, col[1] * q.k, col[2] * q.k); };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; for (const k of [a, a + 1, a + n + 2, a, a + n + 2, a + n + 1]) vert(N[k]); }
}

/* ---------- colori: pietre e coperture cambiano da podere a podere ---------- */
const PIETRE = ['#c3b698', '#b4aa93', '#cbb99a', '#a99f8c', '#bfae8c', '#d0c2a4'], COPPI = ['#a5644a', '#96583f', '#b06f50', '#8d5a46', '#a97058'], PAGLIE = ['#b39a62', '#a48a55', '#c0a96c'];
const LEGNI = ['#7d6446', '#8d704a', '#6b563d'], BUIO = lin('#2b241c');
const materia = (col, m) => Object.assign(lin(col), { m });
const RICCO = window.QUALITA.livello === 'alta' && !!window.creaPoderiAlta, LEGGERO = window.QUALITA.livello === 'bassa';
const alta = window.creaPoderiAlta && creaPoderiAlta({ T3, semino, lin, telaio, alto });

/* ---------- i pezzi ----------
   quanti(r): quanti metterne; raggio: ingombro per trovargli posto attorno all'aia; fa(q): lo costruisce.
   q = { G: pieni, D: minuti (si vedono solo da vicino), T: suolo, F: telaio del pezzo (fronte verso l'aia), r, pietra, coppo, paglia, legno, muro(a, b): ingombro per chi cammina } */
function corpo(q, a, b, h, o = {}) { // casa, fienile, stalla: muri, tetto, aperture
  const { G, D, F, r } = q, muri = o.muri || q.pietra, falde = o.falde || 2, salita = o.salita || b * (falde === 2 ? .55 : .5);
  blocco(G, F, -a, a, -b, b, -1.2, h, muri, false); tetto(G, F, a, b, h, salita, falde, o.copri || q.coppo, muri); q.muro(a, b);
  q.det.tetti.push({ F, a, b, h, salita, falde, col: o.copri || q.coppo, muro: muri });
  const foro = (u, v, y, l, alt, porta) => { finestra(D, F, u, v + Math.sign(v) * .03, y, l, alt, BUIO); q.det.fori.push({ F, u, v, h: y, l, a: alt, porta, dietro: v < 0 }); };
  foro(r.tra(-a * .5, a * .2), b, 0, o.porta || 1.25, Math.min(2.2, h - .3), true);
  const piani = h > 4.4 ? 2 : 1, n = Math.max(0, Math.floor(a * 2 / 3));
  if (!o.cieco) for (let p = 0; p < piani; p++) for (let i = 0; i < n; i++) { const u = -a + (i + .7) * (a * 2 / n); if (r.se(p ? .8 : .35) && p * 2.9 + 2.4 < h) foro(u, b, p * 2.9 + 1.3, .6, .85); if (r.se(.4) && p * 2.9 + 2.3 < h) foro(u, -b, p * 2.9 + 1.4, .5, .7); }
}
const PEZZI = {
  casa: { quanti: () => 1, raggio: 5.5, fa(q) { const r = q.r, due = r.se(.6), a = r.tra(3.2, 5.6), b = r.tra(2.3, 3.4), h = due ? r.tra(5.2, 6.4) : r.tra(2.8, 3.6);
    corpo(q, a, b, h, { falde: r.se(.75) ? 2 : 1 }); q.det.case.push({ F: q.F, a, b });
    if (due && r.se(.55)) { const k = r.se(.5) ? 1 : -1, n = 9, hp = 2.7, l = a * .9; // scala esterna di pietra col pianerottolo
      for (let i = 0; i < n; i++) { const u0 = k * (a - l * i / n), u1 = k * (a - l * (i + 1) / n); blocco(q.G, q.F, Math.min(u0, u1), Math.max(u0, u1), b, b + 1.15, -.6, hp * (i + 1) / n, q.pietra); }
      finestra(q.D, q.F, k * (a - l - .1) + k * .6, b + .05, hp, 1, 1.9, BUIO); q.det.fori.push({ F: q.F, u: k * (a - l - .1) + k * .6, v: b + .02, h: hp, l: 1, a: 1.9, porta: true }); q.muro(a, b + 1.2); }
    if (r.se(.5)) blocco(q.G, q.F, a * .4, a * .4 + .6, -.3, .3, h, h + b * .55 + .7, q.pietra); /* comignolo */ } },
  fienile: { quanti: r => r.se(.55) ? 1 : 0, raggio: 4.5, fa(q) { const r = q.r, a = r.tra(2.8, 4.6), b = r.tra(2.2, 3), h = r.tra(3.2, 4.4), aperto = r.se(.4);
    if (!aperto) return corpo(q, a, b, h, { porta: 2.2, cieco: true, falde: r.se(.6) ? 2 : 1 });
    for (const u of [-a, 0, a]) for (const v of [-b, b]) blocco(q.G, q.F, u - .2, u + .2, v - .2, v + .2, -.6, h, q.pietra);
    blocco(q.G, q.F, -a, a, -b, -b + .4, -.8, h, q.pietra); tetto(q.G, q.F, a, b, h, b * .5, 2, q.coppo, q.pietra); { const alt = r.tra(1, 2.2); for (const u of [-a * .45, a * .4]) { tamburo(q.G, q.F, u, 0, -.3, alt * .6, Math.min(a * .45, b - .5), q.paglia, 11); cono(q.G, q.F, u, 0, alt * .6, alt * 1.25, Math.min(a * .45, b - .5), q.paglia, 11); } } q.muro(a, b); } },
  capanna: { quanti: r => r.se(.5) ? 1 : 0, raggio: 3.5, fa(q) { const r = q.r, a = r.tra(1.8, 3), b = r.tra(1.5, 2.2);
    corpo(q, a, b, r.tra(1.6, 2.1), { muri: q.legno, copri: q.paglia, salita: r.tra(1.5, 2.2), porta: 1, cieco: true }); } },
  stalla: { quanti: r => r.se(.45) ? 1 : 0, raggio: 5, fa(q) { const r = q.r, a = r.tra(3, 5), b = r.tra(1.9, 2.4), h = r.tra(2.2, 2.6);
    corpo(q, a, b, h, { falde: 1, salita: .9, porta: 1.6, cieco: true }); finestra(q.D, q.F, a * .55, b + .03, 0, 1.3, 1.6, BUIO); q.det.fori.push({ F: q.F, u: a * .55, v: b, h: 0, l: 1.3, a: 1.6, porta: true }); } },
  forno: { quanti: r => r.se(.45) ? 1 : 0, raggio: 1.8, fa(q) { const { G, D, F } = q; q.det.forni.push({ F }); q.muro(1, 1); if (RICCO) return; blocco(G, F, -1, 1, -1, 1, -.5, .9, q.pietra); tamburo(G, F, 0, 0, .9, 1.45, .95, q.pietra); cono(G, F, 0, 0, 1.45, 2.1, .95, q.coppo, 8); finestra(D, F, 0, 1.02, .75, .6, .55, BUIO); } },
  pozzo: { quanti: r => r.se(.5) ? 1 : 0, raggio: 1.6, fa(q) { const { G, D, F } = q; q.det.pozzi.push({ F }); q.muro(.8, .8); if (RICCO) return; tamburo(G, F, 0, 0, -.5, .85, .8, q.pietra); tamburo(D, F, 0, 0, .85, .86, .55, BUIO); for (const u of [-.8, .8]) blocco(D, F, u - .07, u + .07, -.07, .07, .5, 2.2, q.legno); blocco(D, F, -.95, .95, -.06, .06, 2.1, 2.22, q.legno); } },
  pagliaio: { quanti: r => r.uno([0, 1, 1, 2, 3]), raggio: 2.2, fa(q) { const r = q.r, R = r.tra(1.3, 2), h = r.tra(1.4, 2), punta = r.tra(1.3, 2.1); q.det.pagliai.push({ F: q.F, R, h, punta }); q.muro(R * .8, R * .8);
    tamburo(q.G, q.F, 0, 0, -.3, h, R * (RICCO ? .9 : 1), q.paglia, 14); cono(q.G, q.F, 0, 0, h, h + punta * (RICCO ? .9 : 1), R * (RICCO ? .94 : 1.04), q.paglia, 14); } },
  orto: { quanti: r => r.se(.7) ? 1 : 0, raggio: 5, fa(q) { const r = q.r, a = r.tra(2.6, 4.2), b = r.tra(2, 3.4); steso(q.T, q.F, -a, a, -b, b, lin('#6e5436'), .17, 3);
    q.det.campi.push({ F: q.F, a, b, tipo: 'orto' });
    const P = [[-a - .2, -b - .2], [a + .2, -b - .2], [a + .2, b + .2], [-a - .2, b + .2]]; q.det.recinti.push({ F: q.F, P, alt: .7 }); if (!RICCO) staccionata(q.D, q.F, P, q.legno, .7); } },
  recinto: { quanti: (r, p) => r.se(.6) || p.ciglio ? 1 : 0, raggio: 6, fa(q) { const r = q.r, a = r.tra(3, 5), b = r.tra(2.6, 4.2); steso(q.T, q.F, -a, a, -b, b, lin('#8b7750'), .12, 4);
    { const P = [[-a, -b], [a, -b], [a, b], [-a, b]]; q.det.recinti.push({ F: q.F, P, alt: 1.05 }); if (!RICCO) staccionata(q.D, q.F, P, q.legno); }
    q.podere.recinto = { F: q.F, a: a - .7, b: b - .7, bestie: r.uno([['pecora', 'pecora', 'pecora'], ['maiale', 'maiale_cinta'], ['asino'], ['pecora', 'pecora', 'asino'], ['maiale', 'maiale_chiazze', 'maiale_cinta']]) }; } },
  legnaia: { quanti: r => r.se(.4) ? 1 : 0, raggio: 1.8, fa(q) { const a = q.r.tra(.9, 1.6); q.det.legnaie.push({ F: q.F, a }); if (RICCO) return; for (let i = 0; i < 3; i++) for (let u = -a + .15 + i * .1; u < a - i * .1; u += .3) blocco(q.D, q.F, u - .1, u + .1, -.45, .45, i * .2 - .05, i * .2 + .13, q.legno); } }
};
const COLTURE = [['grano', '#b3a055'], ['grano', '#bcab60'], ['vigna', '#8a8250'], ['vigna', '#83764a'], ['arato', '#877150'], ['prato', '#8a9a50'], ['fave', '#7e9048'], ['maggese', '#9c9258']];

/* ---------- dove ---------- */
const coppie10 = a => { const P = []; for (let i = 0; i < a.length; i += 2) P.push([a[i] / 10, a[i + 1] / 10]); return P; };
/* segmenti di strade e acque in caselle di 200 m, per misurare in fretta la distanza */
const CAS = 200, celle = new Map(), chiave = (i, j) => i * 100000 + j;
function segmento(a, b, dentro) { const i0 = Math.floor(Math.min(a[0], b[0]) / CAS), i1 = Math.floor(Math.max(a[0], b[0]) / CAS), j0 = Math.floor(Math.min(a[1], b[1]) / CAS), j1 = Math.floor(Math.max(a[1], b[1]) / CAS);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = chiave(i, j); (celle.get(k) || celle.set(k, []).get(k)).push([a, b, dentro]); } }
function lontano([x, y], strada, acqua) { const i = Math.floor(x / CAS), j = Math.floor(y / CAS);
  for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) for (const [a, b, w] of celle.get(chiave(p, q)) || []) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < (w ? acqua : strada)) return false; }
  return true; }

const poderi = [];
function ammesso(c, spazio, orlo = 34) {
  if (c[0] > -620 && c[0] < 620 && c[1] > -390 && c[1] < 640) return false; // la città e le sue porte
  if (poderi.some(p => dist(p.c, c) < spazio) || vietato.some(v => dist(v.p, c) < v.r) || alberi.some(a => Math.abs(a[0] - c[0]) < 13 && dist(a, c) < 13)) return false;
  if (case_.some(p => Math.abs(p[0] - c[0]) < 70 && dist(p, c) < 70) || mura.some(p => dist(p, c) < 80)) return false;
  if (!lontano(c, orlo, 34) || TER.quantoBosco(...c) > .12 || TER.inBosco(...c)) return false;
  const h = [[0, 0], [18, 0], [-18, 0], [0, 18], [0, -18], [13, 13], [-13, -13]].map(([x, y]) => quota(c[0] + x, c[1] + y));
  return Math.max(...h) - Math.min(...h) < 4.5 && Math.max(...h) < 640;
}
function cerca() {
  const vie = Object.values(TER.vie).map(v => v.P);
  for (const P of [...vie, ...strade() /* le vie che nel passato si vedono, non quelle di oggi */]) for (let i = 1; i < P.length; i++) segmento(P[i - 1], P[i], 0);
  for (const P of [...window.TERRITORIO.acque.map(a => a.P), ...window.DATI.acque.map(coppie10)]) for (let i = 1; i < P.length; i++) segmento(P[i - 1], P[i], 1);
  const r = semino(1151);
  const prova = (c, spazio, orlo) => ammesso(c, spazio, orlo) && poderi.push({ c, seme: 7919 + poderi.length * 104729, ciglio: orlo < 30 });
  // prima lungo le strade, da una parte e dall'altra: fitti entro 4 km dalla città, più radi lontano; uno su tre è sul ciglio
  for (const P of vie) { let s = r.tra(40, 120), k = 1, fatto = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = dist(a, b); if (!l) continue;
      for (; s < fatto + l; s += Math.hypot(...a) < 4000 ? r.tra(65, 130) : r.tra(200, 400), k = -k) { const t = (s - fatto) / l, ciglio = r.se(.35);
        for (const lato of [k, -k]) { const via = (ciglio ? r.tra(26, 30) : r.tra(40, 75)) * lato, c = [a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / l * via, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / l * via]; if (poderi.length < 520 && prova(c, 80, ciglio ? 24 : 34)) break; } }
      fatto += l; } }
  // poi nella piana vicino alla città
  for (let k = 0, n = poderi.length; k < 6000 && poderi.length < n + 130; k++) { const R = 650 + 2600 * Math.pow(r(), 1.3), a = r.tra(3.14 - .5, 6.28 + .5); prova([Math.cos(a) * R, Math.sin(a) * R], 140, 34); }
  // e nel resto della piana, da ogni parte: fitti vicino a Gubbio, via via più radi. Le regole di sopra tolgono monte, bosco e rive
  for (let k = 0, n = poderi.length; k < 16000 && poderi.length < n + 320; k++) { const R = 900 + 11000 * Math.pow(r(), 1.35), a = r.tra(0, 6.283); prova([Math.cos(a) * R, Math.sin(a) * R], 170 + R * .025, 34); }
  for (const p of poderi) TER.radura(p.c[0], p.c[1], 30);
}

/* ---------- la composizione di un podere ---------- */
const solidi = new Map(); // ingombri per chi cammina, a caselle
const occupa = o => { const k = chiave(Math.floor(o.c[0] / 50), Math.floor(o.c[1] / 50)); (solidi.get(k) || solidi.set(k, []).get(k)).push(o); };
function componi(p, G, D, T) {
  const r = semino(p.seme), [x, y] = p.c, giro = r.tra(0, 6.283), pietra = materia(r.uno(PIETRE), 'pietra'), coppo = materia(r.uno(COPPI), 'coppo'), paglia = materia(r.uno(PAGLIE), 'paglia'), legno = materia(r.uno(LEGNI), 'legno'), R = r.tra(5.5, 8.5);
  p.aia = { R, giro }; p.pezzi = []; p.colori = { pietra, coppo, paglia, legno };
  const det = p.det = { fori: [], tetti: [], recinti: [], pozzi: [], forni: [], pagliai: [], legnaie: [], case: [], campi: [] };
  const qui = telaio(x, y, giro, alto(x, y));
  { const n = 14, col = lin(r.uno(['#b8a478', '#ab9a70', '#c2ad83'])), P = i => { const a = i * 6.283 / n, q = qui.piano(Math.cos(a) * R, Math.sin(a) * R); return [q[0], alto(...q) + .2, -q[1]]; };
    for (let i = 0; i < n; i++) tri(T, [x, alto(x, y) + .2, -y], P(i), P(i + 1), col, 1); }
  // ogni pezzo cerca posto tutt'attorno all'aia, voltato verso di essa: la casa per prima, a nord dell'aia
  const presi = [], nomi = Object.keys(PEZZI), ordine = [nomi[0], ...nomi.slice(1).map(n => [r(), n]).sort().map(q => q[1])];
  for (const nome of ordine) for (let n = PEZZI[nome].quanti(r, p); n > 0; n--) {
    const z = PEZZI[nome];
    for (let k = 0; k < 24; k++) {
      const a = nome === 'casa' ? 1.571 - giro + r.tra(-.7, .7) : r.tra(0, 6.283), d = R + z.raggio * .8 + r.tra(.2, 3) + k * .35, u = Math.cos(a) * d, v = Math.sin(a) * d;
      if (presi.some(q => Math.hypot(q.u - u, q.v - v) < q.r + z.raggio)) continue;
      const c = qui.piano(u, v); if (!lontano(c, 22, 22)) continue;
      presi.push({ u, v, r: z.raggio }); p.pezzi.push(nome);
      // il fronte (+v del pezzo) guarda l'aia, con un po' di disordine
      const ang = Math.atan2(y - c[1], x - c[0]) - 1.5708 + r.tra(-.25, .25), h = Math.max(...[[-2, 0], [2, 0], [0, -2], [0, 2], [0, 0]].map(([i, j]) => alto(c[0] + i, c[1] + j))), F = telaio(c[0], c[1], ang, h);
      z.fa({ G, D, T, F, r, det, pietra, coppo, paglia, legno, podere: p, muro: (a_, b_) => occupa({ c, u: [Math.cos(ang), Math.sin(ang)], a: a_ + .2, b: b_ + .2 }) });
      break;
    }
  }
  // i campi: a spicchi tutt'attorno, più in là degli edifici
  const lontananza = Math.max(R + 6, ...presi.map(q => Math.hypot(q.u, q.v) + q.r * .8)), quanti = 3 + (r() * 3 | 0), a0 = r.tra(0, 6.283);
  for (let i = 0; i < quanti; i++) {
    const a = a0 + i * 6.283 / quanti + r.tra(-.15, .15), prof = r.tra(14, 30), largo = Math.min(r.tra(14, 30), 2 * lontananza * Math.tan(3.14 / quanti)), d = lontananza + 1.5 + prof / 2, c = qui.piano(Math.cos(a) * d, Math.sin(a) * d);
    const F = telaio(c[0], c[1], giro + a - 1.5708, alto(...c)), a_ = largo / 2, b_ = prof / 2;
    if ([[-a_, -b_], [a_, -b_], [a_, b_], [-a_, b_], [0, 0], [0, -b_], [0, b_], [-a_, 0], [a_, 0]].some(([u, v]) => { const q = F.piano(u, v); return !lontano(q, 7, 8) || TER.inBosco(...q) || Math.abs(alto(...q) - alto(...c)) > 4; })) continue;
    const [tipo, col] = r.uno(COLTURE); steso(T, F, -a_, a_, -b_, b_, lin(col), .1 + i * .006, 4, 2.4);
    det.campi.push({ F, a: a_, b: b_, tipo });
    if (tipo === 'vigna') for (let u = -a_ + .35; u < a_ - .2; u += 2.4) steso(RICCO ? T : D, F, u - .3, u + .3, -b_ + .3, b_ - .3, lin('#5d6b33'), .2 + i * .006, 4); // il filare visto da lontano
    /* solchi fitti e sottili, di lunghezza un poco diversa: il colore è quello del campo, più chiaro o più scuro */
    else if (!RICCO) for (let u = -a_ + 1.3; u < a_ - 1.2; u += tipo === 'fave' ? 1.8 : 1.25) { const scuro = tipo === 'fave' ? .72 : tipo === 'arato' ? .8 : tipo === 'grano' ? 1.14 : .88; steso(D, F, u, u + (tipo === 'fave' ? .6 : .34), -b_ + 1 + r() * 1.5, b_ - 1 - r() * 1.5, lin(col).map(c => c * scuro), .18 + i * .006, 4); }
  }
}

/* ---------- maglie: i poderi si fondono a riquadri di 2 km (le minuzie di 500 m) ---------- */
const radice = new T3.Group(); radice.visible = false; S.add(radice);
const matP = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }), matT = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
/* una grana di conci, coppi e paglia, solo da vicino: da lontano svanisce nel colore pieno */
matP.onBeforeCompile = h => {
  h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position;');
  h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;').replace('#include <color_fragment>', `#include <color_fragment>
    { float y = vQ.y * 4.5, x = (vQ.x + vQ.z) * 2.4 + .5 * mod(floor(y), 2.); vec2 c = mod(vec2(floor(x), floor(y)), 289.); float g = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453), giunto = max(step(fract(y), .1), step(fract(x), .06));
      diffuseColor.rgb *= mix(.86 + .24 * g - .14 * giunto, 1., smoothstep(.04, .2, length(fwidth(vQ)))); }`); };
const riquadri = [], VICINO = 420;
function maglia(G, mat, ombra) { if (!G.P.length) return { visible: false }; if (RICCO && mat === matP) { const gruppo = new T3.Group(); alta.maglie(G, gruppo, ombra); radice.add(gruppo); return gruppo; } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(G.P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(G.C, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new T3.Mesh(g, mat); m.castShadow = ombra; m.receiveShadow = true; radice.add(m); return m; }
let fatto = false;
function costruisci() {
  fatto = true; cerca();
  const riquadro = p => Math.floor(p.c[0] / 2000) + ',' + Math.floor(p.c[1] / 2000), piccolo = p => Math.floor(p.c[0] / 500) + ',' + Math.floor(p.c[1] / 500);
  const grandi = new Map(), minuti = new Map();
  for (const p of poderi) { const k = riquadro(p), h = piccolo(p); const g = grandi.get(k) || grandi.set(k, { G: sacco(), T: sacco() }).get(k), m = minuti.get(h) || minuti.set(h, { D: sacco(), L: [] }).get(h); m.L.push(p); componi(p, g.G, m.D, g.T); }
  for (const g of grandi.values()) { maglia(g.G, matP, true); maglia(g.T, matT, false); }
  for (const m of minuti.values()) { const c = [0, 1].map(i => m.L.reduce((s, p) => s + p.c[i], 0) / m.L.length); riquadri.push({ c, r: Math.max(...m.L.map(p => dist(p.c, c))) + 60, D: maglia(m.D, matP, false) }); }
  daOmbrare = true;
}
let daOmbrare = false; // le ombre si ricalcolano solo quando compaiono le case

/* ---------- gente e bestie: solo nei poderi vicini ---------- */
const figure = {}, vivi = new Map();
async function scheda(id) { if (!figure[id]) { const x = await officina.modello(id); if (!figure[id]) { figure[id] = officina.scheda(id, x); figure[id].velocita = x.d.velocita; } } return figure[id]; }
function gente(v, id, p, r, q = {}) {
  const scelte = { colore: officina.PANNI[r() * officina.PANNI.length | 0], cappello: r.se(.55) }, rig = officina.vestito(figure[id], q, scelte), o = new T3.Group();
  o.scale.setScalar(id === 'artigiano_seduto' || id === 'bambino' || q.bestia ? 1 : r.tra(.92, 1.04)); o.add(rig.radice);
  const u = { ...q, id, p, verso: r.tra(0, 6.28), scelte, o, lontano: rig, vicino: null, rig, ora: null, sosta: r.tra(0, 5), colpi: figure[id].colpi, r };
  u.vel = ((figure[id].velocita && figure[id].velocita['passo' + (q.suff || '')]) || figure[id].passo) * o.scale.x;
  suona(u, q.lavoro || 'fermo'); rig.mixer.update(r() * 2.4); metti(u); v.gruppo.add(o); v.figure.push(u); return u;
}
const gesto = (u, n) => u.rig.azioni[n + (u.suff || '')] || u.rig.azioni[n] || u.rig.azioni.fermo;
function suona(u, n) { if (u.ora === n) return; const a = gesto(u, n); a.reset().play(); if (u.ora) { const v = gesto(u, u.ora); if (v !== a) v.crossFadeTo(a, .25, false); } u.ora = n; }
function metti(u) { u.o.position.set(u.p[0], alto(...u.p), -u.p[1]); u.o.rotation.y = -u.verso; }
function cambia(u, ricca) {
  if (ricca && !u.vicino) { const f = figure[u.id].ricco; if (!f) return false; u.vicino = officina.vestito(f, u, u.scelte); u.vicino.radice.visible = false; u.o.add(u.vicino.radice); }
  const rig = ricca ? u.vicino : u.lontano; if (rig === u.rig) return false;
  u.rig.radice.visible = false; rig.radice.visible = true; u.rig = rig; const g = u.ora; u.ora = null; rig.mixer.stopAllAction(); suona(u, g); return true;
}
/* va e viene dentro la sua zona (l'aia o il recinto) */
function cammina(u, dt, chi) {
  if (u.sosta > 0 || chi && dist(chi, u.p) < 1.4) { u.sosta -= dt; suona(u, u.lavora && u.sosta > 2 ? u.lavora : u.bestia && u.rig.azioni.bruca && u.sosta > 3 ? 'bruca' : 'fermo'); return; }
  if (!u.meta) u.meta = u.zona(u.r);
  const e = u.meta, d = dist(u.p, e), v = u.vel / 1.3;
  if (d < v * dt + .05) { u.meta = null; u.sosta = u.r.tra(2, u.bestia ? 16 : 11); return; }
  const g = Math.atan2(e[0] - u.p[0], e[1] - u.p[1]) - u.verso; u.verso += Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 7);
  u.p = [u.p[0] + (e[0] - u.p[0]) * v * dt / d, u.p[1] + (e[1] - u.p[1]) * v * dt / d]; suona(u, 'passo'); gesto(u, 'passo').timeScale = v / u.vel; metti(u);
}
let annoOra = null;
async function abita(p) {
  const v = { p, gruppo: new T3.Group(), figure: [], pronto: false }; vivi.set(p, v); radice.add(v.gruppo);
  const r = semino(p.seme + 17), peste = annoOra >= PESTE[0] && annoOra <= PESTE[1];
  const aia = q => { const a = q.tra(0, 6.283), d = q.tra(1, p.aia.R - .8); return [p.c[0] + Math.cos(a) * d, p.c[1] + Math.sin(a) * d]; };
  const gentaglia = [['artigiano_mani', 'batte'], ['donna', null], ['soldati_popolano', null], ['bambino', null], ['portatore:_fascina', null], ['donna:_cesta', null], ['anziano', null]];
  const scelti = []; for (let n = p.ciglio ? r.uno([2, 3]) : r.uno([1, 1, 2, 2, 3]); n > 0; n--) scelti.push(gentaglia.splice(r() * gentaglia.length | 0, 1)[0]);
  for (const [voce, lavora] of peste ? scelti.slice(0, 1) : scelti) { const [id, suff = ''] = voce.split(':'); await scheda(id); if (vivi.get(p) !== v) return;
    gente(v, id, aia(r), r, { zona: aia, suff, lavora, tipo: id === 'artigiano_mani' ? id : null }); }
  const R = p.recinto;
  if (R) for (const id of R.bestie) { await scheda(id); if (vivi.get(p) !== v) return; const zona = q => R.F.piano(q.tra(-R.a, R.a), q.tra(-R.b, R.b)); gente(v, id, zona(r), r, { zona, tipo: id, bestia: true }); }
  v.pronto = true; ridisegna();
  if (officina.RICCO) for (const u of v.figure) if (!figure[u.id].ricco) { const x = await officina.ricco(u.id); if (x && !figure[u.id].ricco) figure[u.id].ricco = officina.scheda(u.id, x); }
}
function lascia(p) { const v = vivi.get(p); if (!v) return; radice.remove(v.gruppo); for (const u of v.figure) for (const g of [u.lontano, u.vicino]) if (g) g.mixer.stopAllAction(); vivi.delete(p); }

let scelta = 0;
/* il podere di famiglia (monumento di cronologia.js) in qualità alta: gli stessi pezzi ricchi dei poderi della piana,
   in un posto fisso e in tre età (capanna, casa di pietra, colonica con la torre). Invenzione narrativa, come il monumento. */
let mioG = null, mieiSolidi = [];
function mio(c, u, eta) {
  if (!RICCO) return false;
  if (mioG) { S.remove(mioG); mioG.traverse(o => o.geometry && o.geometry.dispose()); }
  mioG = new T3.Group(); S.add(mioG); mieiSolidi = [];
  const r = semino(1151 + eta.length), G = sacco(), D = sacco(), T = sacco(), pietra = materia('#c3b698', 'pietra'), coppo = materia('#a5644a', 'coppo'), paglia = materia('#b39a62', 'paglia'), legno = materia('#7d6446', 'legno');
  const det = { fori: [], tetti: [], recinti: [], pozzi: [], forni: [], pagliai: [], legnaie: [], case: [], campi: [] }, p = { c, seme: 4242, det, colori: { pietra, coppo, paglia, legno }, recinto: null };
  const ang = Math.atan2(-u[1], -u[0]) /* il fronte guarda a scirocco */, base = F => Math.max(...[[-5, -3], [5, -3], [5, 3], [-5, 3], [0, 0]].map(([i, j]) => alto(...F.piano(i, j))));
  const qui = telaio(c[0], c[1], ang, alto(...c));
  const pezzo = (du, dv, a, fa) => { const o = qui.piano(du, dv), h = base(telaio(o[0], o[1], a, 0)), F = telaio(o[0], o[1], a, h);
    fa({ G, D, T, F, r, det, pietra, coppo, paglia, legno, podere: p, muro: (a_, b_) => mieiSolidi.push({ c: o, u: [Math.cos(a), Math.sin(a)], a: a_ + .2, b: b_ + .2 }) }); };
  pezzo(0, 0, ang, q => {
    if (eta === 'capanna') return corpo(q, 4.8, 3.2, 2.1, { muri: q.legno, copri: q.paglia, salita: 2.3, porta: 1.2, cieco: true });
    const h = eta === 'colonica' ? 6.6 : 5.8;
    corpo(q, 5.5, 3.5, h, { porta: 1.4 }); q.det.case.push({ F: q.F, a: 5.5, b: 3.5 });
    for (let i = 0; i < 9; i++) blocco(q.G, q.F, 5.5 - 5 * (i + 1) / 9, 5.5 - 5 * i / 9, 3.5, 4.65, -.6, 2.7 * (i + 1) / 9, q.pietra); // scala esterna
    finestra(q.D, q.F, .2, 3.56, 2.7, 1, 1.9, BUIO); q.det.fori.push({ F: q.F, u: .2, v: 3.53, h: 2.7, l: 1, a: 1.9, porta: true }); q.muro(5.5, 4.7);
    blocco(q.G, q.F, -3.6, -3, -.3, .3, h, h + 2.7, q.pietra); // comignolo
  });
  if (eta === 'colonica') {
    pezzo(2, 0, ang, q => { blocco(q.G, q.F, -1.9, 1.9, -1.9, 1.9, -1, 11.5, q.pietra, false); tetto(q.G, q.F, 1.9, 1.9, 11.5, .9, 2, q.coppo, q.pietra); // torre colombaia
      for (const v of [1.9, -1.9]) for (const x of [-.8, .8]) { finestra(q.D, q.F, x, v + Math.sign(v) * .03, 9.6, .45, .65, BUIO); q.det.fori.push({ F: q.F, u: x, v, h: 9.6, l: .45, a: .65, porta: false, dietro: v < 0 }); } });
    pezzo(-10, 0, ang, q => corpo(q, 4, 4.3, 4, { porta: 2.6, cieco: true }));
  }
  { const n = 16, col = lin('#b8a478'), o = qui.piano(0, 9), Q = i => { const a = i * 6.283 / n, q = [o[0] + Math.cos(a) * 7.5, o[1] + Math.sin(a) * 7.5]; return [q[0], alto(...q) + .2, -q[1]]; };
    for (let i = 0; i < n; i++) tri(T, [o[0], alto(...o) + .2, -o[1]], Q(i), Q(i + 1), col, 1); }
  const attorno = eta === 'capanna' ? [['pagliaio', 9, 7], ['orto', 12, -4], ['legnaia', -7, 1]] : [['pozzo', 3, 11], ['forno', 9, 4], ['pagliaio', 11, 11], ['pagliaio', 14, 6], ['legnaia', 7.2, -1], ['orto', 12, -5], ['recinto', -10, 13]];
  for (const [nome, du, dv] of attorno) { const o = qui.piano(du, dv); pezzo(du, dv, Math.atan2(c[1] - o[1], c[0] - o[0]) - 1.5708, q => PEZZI[nome].fa(q)); }
  alta.maglie(G, mioG, true); alta.maglie(D, mioG, false); alta.dettaglio(p, mioG);
  if (T.P.length) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(T.P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(T.C, 3)); g.computeVertexNormals(); const m = new T3.Mesh(g, matT); m.receiveShadow = true; mioG.add(m); }
  daOmbrare = true; ridisegna(); return true;
}
/* il dettaglio pieno dei poderi vicini (qualità alta) e le colture pianta per pianta (alta e media) */
const curati = new Map(), semenzaio = new T3.Group(); radice.add(semenzaio); let seminato = null, orologio = 0;
function cura(cam) {
  const x = cam.x, y = -cam.z, quota_ = cam.y - alto(x, y), vicini = quota_ > 90 ? [] : poderi.filter(p => Math.abs(p.c[0] - x) < 190 && dist(p.c, [x, y]) < 190);
  let mosso = false;
  if (RICCO) {
    for (const [p, g] of curati) if (dist(p.c, [x, y]) > 170 || quota_ > 90) { radice.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); curati.delete(p); mosso = true; }
    const prossimo = vicini.filter(p => !curati.has(p) && dist(p.c, [x, y]) < 130).sort((a, b) => dist(a.c, [x, y]) - dist(b.c, [x, y]))[0]; // uno per volta, senza scatti
    if (prossimo) { const g = new T3.Group(); radice.add(g); alta.dettaglio(prossimo, g); curati.set(prossimo, g); daOmbrare = true; mosso = true; }
  }
  if (!LEGGERO && alta && (!seminato || Math.hypot(x - seminato[0], y - seminato[1]) > 5 || seminato[2] !== vicini.length)) {
    seminato = [x, y, vicini.length]; alta.creaPiante(semenzaio, RICCO ? 20000 : 7000); alta.semina(vicini.flatMap(p => p.det.campi), x, y, RICCO ? 32 : 18, RICCO ? 150 : 70, RICCO ? 1 : .7); mosso = true; }
  return mosso;
}
return {
  mio, ricco: RICCO,
  ombre() { const si = daOmbrare; daOmbrare = false; return si; },
  anno(y) { const prima = annoOra; annoOra = y; radice.visible = y !== null && y >= DA && y <= A; const peste = a => a >= PESTE[0] && a <= PESTE[1]; if (peste(prima) !== peste(y)) for (const p of [...vivi.keys()]) lascia(p); scelta = 0; },
  get elenco() { return poderi.map(p => ({ c: p.c.map(v => +v.toFixed(1)), pezzi: p.pezzi, abitato: vivi.has(p), campi: p.det.campi.map(k => ({ tipo: k.tipo, x: +k.F.x.toFixed(1), y: +k.F.y.toFixed(1), a: k.a, b: k.b, ang: k.F.a })), aia: p.aia })); },
  ostacolo(x, y) { if (mieiSolidi.some(o => { const dx = x - o.c[0], dy = y - o.c[1]; return Math.abs(dx * o.u[0] + dy * o.u[1]) < o.a && Math.abs(-dx * o.u[1] + dy * o.u[0]) < o.b; })) return true; if (!radice.visible) return false; const i = Math.floor(x / 50), j = Math.floor(y / 50);
    for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) for (const o of solidi.get(chiave(p, q)) || []) { const dx = x - o.c[0], dy = y - o.c[1]; if (Math.abs(dx * o.u[0] + dy * o.u[1]) < o.a && Math.abs(-dx * o.u[1] + dy * o.u[0]) < o.b) return true; }
    return false; },
  corpi(l) { if (radice.visible) for (const v of vivi.values()) if (v.pronto) for (const u of v.figure) l.push({ o: u.o, p: u.p, r: u.bestia ? .5 : .3 }); },
  passo(dt, cam, chi, mirino) {
    if (!radice.visible) return false;
    let mosso = false;
    if (!fatto) { costruisci(); mosso = true; scelta = 0; }
    const f = chi || [mirino.x, -mirino.z], dallAlto = !chi && Math.hypot(cam.x - mirino.x, cam.y - mirino.y, cam.z - mirino.z) > 380;
    if (alta) { if (cura(cam)) mosso = true; orologio += Math.min(dt, .05); alta.vento(orologio); if (semenzaio.children.some(m => m.count)) mosso = true; }
    if (--scelta <= 0) {
      scelta = 20;
      for (const q of riquadri) { const si = Math.hypot(cam.x - q.c[0], -cam.z - q.c[1], cam.y - alto(q.c[0], q.c[1])) - q.r < VICINO && !dallAlto; if (q.D.visible !== si) { q.D.visible = si; mosso = true; } }
      const vicini = dallAlto ? [] : poderi.filter(p => Math.abs(p.c[0] - f[0]) < 140 && dist(p.c, f) < 140).sort((a, b) => dist(a.c, f) - dist(b.c, f)).slice(0, 2);
      for (const p of [...vivi.keys()]) if (!vicini.includes(p) && (dallAlto || dist(p.c, f) > 180 || vivi.size > 3)) { lascia(p); mosso = true; }
      for (const p of vicini) if (!vivi.has(p)) abita(p).catch(e => console.error('poderi: ' + e.message));
      if (officina.RICCO) { const tutte = [...vivi.values()].flatMap(v => v.figure), d = u => Math.hypot(cam.x - u.o.position.x, cam.y - u.o.position.y - 1, cam.z - u.o.position.z); const primi = new Set(tutte.filter(u => d(u) < officina.VICINO).sort((a, b) => d(a) - d(b)).slice(0, 5)); for (const u of tutte) cambia(u, primi.has(u)); }
    }
    for (const v of vivi.values()) if (v.pronto) for (const u of v.figure) {
      if (Math.hypot(cam.x - u.p[0], -cam.z - u.p[1]) > 90) continue;
      cammina(u, dt, chi); officina.anima(u, u.rig.mixer, u.rig.azioni, dt); mosso = true;
    }
    return mosso;
  }
};
};
