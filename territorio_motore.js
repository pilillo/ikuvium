/* Ikuvium · il territorio attorno alla città: rilievo incastrato a tre passi, bosco, acque, strade.
   Legge TERRITORIO (territorio.js, generato da tools/prepara_territorio.py). Coordinate come in citta.js. */
window.creaTerritorio = function (D, ZERO) {
'use strict';
const T3 = THREE, E = window.TERRITORIO, G = D.griglia;
const caso = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t, stringi = (v, a, b) => Math.max(a, Math.min(b, v));
const lin = h => { const c = new T3.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
function apri(g) { const h = new Float32Array(g.nx * g.ny); let r = 0; for (let j = 0, q = 0; j < g.ny; j++) { r += g.d[q]; let v = r; h[q++] = v * g.u; for (let i = 1; i < g.nx; i++, q++) { v += g.d[q]; h[q] = v * g.u; } } return { x0: g.x0, y0: g.y0, passo: g.passo, nx: g.nx, ny: g.ny, h, x1: g.x0 + (g.nx - 1) * g.passo, y1: g.y0 + (g.ny - 1) * g.passo }; }
const citta = { ...G, h: Float32Array.from(G.h, v => v / 10), x1: G.x0 + (G.nx - 1) * G.passo, y1: G.y0 + (G.ny - 1) * G.passo };
const oriz = apri(E.orizzonte), terr = apri(E.territorio), fini = E.fini.map(apri);
/* la Rocca del monte Ingino sta su una piazzola a 880 m: sul pendio com'è (da 866 a 893 m sotto i suoi 24 × 18 m) il monte se la mangiava. Lo spianamento è un'IPOTESI */
{ const a = 20 * Math.PI / 180, u = [Math.sin(a), Math.cos(a)];
  for (let j = 0, q = 0; j < citta.ny; j++) for (let i = 0; i < citta.nx; i++, q++) { const x = citta.x0 + i * citta.passo - 501, y = citta.y0 + j * citta.passo - 563, d = Math.hypot(Math.max(0, Math.abs(x * u[0] + y * u[1]) - 12), Math.max(0, Math.abs(y * u[0] - x * u[1]) - 9)); if (d < 34) { const t = stringi((d - 14) / 20, 0, 1); citta.h[q] = lerp(880, citta.h[q], t * t * (3 - 2 * t)); } } }
/* il bordo di ogni griglia fine segue i segmenti di quella larga: niente fessure tra le due superfici */
function cuci(f, l) { const n = l.passo / f.passo, H = f.h; if (LISCIO && l === terr) { /* in alta il bordo segue la curva */ for (let j = 0, q = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++, q++) if (!i || !j || i === f.nx - 1 || j === f.ny - 1) H[q] = curva(l, f.x0 + i * f.passo, f.y0 + j * f.passo); return; } const riga = (o, passo, N) => { for (let k = 0; k + n < N + 0; k += n) { const a = H[o + k * passo], b = H[o + (k + n) * passo]; for (let i = 1; i < n; i++) H[o + (k + i) * passo] = lerp(a, b, i / n); } };
  riga(0, 1, f.nx); riga((f.ny - 1) * f.nx, 1, f.nx); riga(0, f.nx, f.ny); riga(f.nx - 1, f.nx, f.ny); }
/* qualità alta: i dintorni hanno un punto ogni 50 m, e le facce piatte si vedono. Fra quei punti si traccia una superficie curva (Catmull-Rom, passa per le stesse quote)
   campionata ogni 10 m; la forma fra un punto e l'altro è un raccordo, non un dato */
const LISCIO = !!(window.QUALITA && window.QUALITA.livello === 'alta'), FITTO = 5;
const pesi = Array.from({ length: FITTO }, (_, k) => { const t = k / FITTO, t2 = t * t, t3 = t2 * t; return [(-t3 + 2 * t2 - t) / 2, (3 * t3 - 5 * t2 + 2) / 2, (-3 * t3 + 4 * t2 + t) / 2, (t3 - t2) / 2]; });
function nodo(g, I, J) { const i = I / FITTO | 0, j = J / FITTO | 0, a = pesi[I - i * FITTO], b = pesi[J - j * FITTO]; let h = 0; for (let m = 0; m < 4; m++) { if (!b[m]) continue; const r = stringi(j + m - 1, 0, g.ny - 1) * g.nx; let v = 0; for (let n = 0; n < 4; n++) v += a[n] * g.h[r + stringi(i + n - 1, 0, g.nx - 1)]; h += b[m] * v; } return h; }
function curva(g, x, y) { const p = g.passo / FITTO, fx = stringi((x - g.x0) / p, 0, (g.nx - 1) * FITTO - .001), fy = stringi((y - g.y0) / p, 0, (g.ny - 1) * FITTO - .001), I = fx | 0, J = fy | 0, u = fx - I, v = fy - J;
  if (u + v <= 1) { const h = nodo(g, I, J); return h + (nodo(g, I + 1, J) - h) * u + (nodo(g, I, J + 1) - h) * v; } const h = nodo(g, I + 1, J + 1); return h + (nodo(g, I, J + 1) - h) * (1 - u) + (nodo(g, I + 1, J) - h) * (1 - v); }
cuci(citta, terr); for (const f of fini) cuci(f, terr); cuci(terr, oriz);
const inG = (g, x, y) => x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1;
function leggi(g, x, y) { const fx = stringi((x - g.x0) / g.passo, 0, g.nx - 1.001), fy = stringi((y - g.y0) / g.passo, 0, g.ny - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, q = j * g.nx + i, h = g.h;
  // stessa diagonale della mesh: gli oggetti poggiano esattamente sulla superficie
  return u + v <= 1 ? h[q] + (h[q + 1] - h[q]) * u + (h[q + g.nx] - h[q]) * v : h[q + g.nx + 1] + (h[q + g.nx] - h[q + g.nx + 1]) * (1 - u) + (h[q + 1] - h[q + g.nx + 1]) * (1 - v); }
/* centro a 2 m: le vie sono spianate di traverso e il torrente corre nel suo alveo. È un'elaborazione sul rilievo a 10 m: IPOTESI */
const cop = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / 10, a[i + 1] / 10]); return o; };
const passi = (P, k) => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / k)); for (let j = 1; j <= n; j++) o.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]); } return o; };
/* al ponte San Martino le due vie di Camignano, a 2,5 m dall'asse del torrente, lo spezzavano in due (est a monte, ovest a valle): l'acqua resta sulla linea di OSM
   e si scostano le vie di 1,5-3 m, entro l'incertezza del rilievo (IPOTESI) */
{ const nuove = { '-1851,1410': [-1835, 1410], '-1879,1481': [-1860, 1481], '-1885,1763': [-1860, 1763], '-1907,1764': [-1940, 1765] };
  for (const s of D.strade) for (let i = 0; i < s.p.length; i += 2) { const n = nuove[s.p[i] + ',' + s.p[i + 1]]; if (n) { s.p[i] = n[0]; s.p[i + 1] = n[1]; } } }
const nelPoli = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
/* via dei Consoli e Piazza Grande sono in piano tra loro (osservazione sul posto). Il rilievo a 10 m confonde il taglio della via con il pendio e la dava fino a 5,7 m più bassa.
   Qui la via sta alla quota della piazza e scende regolare fino al Bargello; a monte il pendio è tagliato, a valle si raccorda in 45 m. La pendenza della discesa è una STIMA */
const naturale = (() => { const raw = (x, y) => leggi(citta, x, y), LIV = Math.max(...cop(D.monumenti.piazza).map(p => raw(...p))) + .3, asse = cop([-1171, 1604, -1056, 1556, -957, 1485, -811, 1362, -427, 1035, -35, 751, 223, 602, 520, 419, 626, 357, 898, 206]), S = [0]; for (let i = 1; i < asse.length; i++) S.push(S[i - 1] + Math.hypot(asse[i][0] - asse[i - 1][0], asse[i][1] - asse[i - 1][1]));
  const sP = S[6], fine = S[S.length - 1], q0 = raw(...asse[0]), q1 = raw(...asse[asse.length - 1]), quota = s => s < sP ? lerp(q0, LIV - .05, s / sP) : lerp(LIV - .05, q1, stringi((s - fine + 6) / 6, 0, 1));
  return (x, y) => { const h = raw(x, y); if (x < -190 || x > 150 || y < -60 || y > 260) return h; let D2 = 1e9, sm = 0, lato = 1, est = 0, px, py; for (let i = 1; i < asse.length; i++) { const a = asse[i - 1], b = asse[i], L = S[i] - S[i - 1], ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, w = (x - a[0]) * ux + (y - a[1]) * uy, t = stringi(w, 0, L), dx = x - a[0] - ux * t, dy = y - a[1] - uy * t, d2 = dx * dx + dy * dy; if (d2 < D2) { D2 = d2; sm = S[i - 1] + t; lato = ux * dy - uy * dx; est = i === 1 && w < 0 ? -w : i === asse.length - 1 && w > L ? w - L : 0; px = a[0] + ux * t; py = a[1] + uy * t; } }
    const d = Math.sqrt(D2), q = quota(sm), k = 1 - stringi(est / 15, 0, 1); if (!k) return h; return h + k * (lato > 0 ? Math.max(q + .05 * d - h, (q - raw(px, py)) * stringi(1 - d / 6, 0, 1), 0) : lerp(q - h, (q - raw(px, py)) * stringi(1 - d / 45, 0, 1), stringi((d - 5.5) / 4, 0, 1))); }; })();
/* gli stradoni dei Ceri, da Porta Sant’Ubaldo ai piedi della gradinata della basilica: 9 tratti e 8 tornanti, 1,6 km.
   Vie 462158232, 511336485 e 67387533 di © contributori OpenStreetMap (ODbL) */
const STRADONI = [[317,29.7],[325.1,27.4],[338.6,22.3],[339.8,21.3],[345.1,18.3],[369.3,6.2],[387.4,-1.4],[402.7,-8],[415.2,-10.1],[420.3,-9.8],[397.6,17.9],[397.4,24.1],[407,22.7],[494.9,-7.3],[502.6,-3.2],[498.7,0.5],[478.1,30.1],[435.1,68.7],[379.4,108.3],[345.8,134.2],[339.1,141.4],[336.1,146.8],[340.3,149.5],[352.5,147.5],[382.5,130.6],[390.6,131],[393.8,133],[393.8,137],[391,140.5],[337.8,199.4],[285.8,251.2],[291.8,259.5],[317.8,241.7],[399.5,220.8],[460.5,188.2],[532.2,148.5],[534.6,147.8],[536.5,147.4],[537.5,148.8],[537.2,151.5],[451.7,247.8],[412.2,309.9],[386,326.7],[321.7,385.8],[289.8,435.5],[287.7,439.3],[289.7,442.7],[294.5,440.5],[332.6,403.3],[345.2,397.3],[377.5,393.3],[388,396.2],[428.7,392.5],[489.9,381.7],[496,384]];
const centro = (() => { const g = { x0: -440, y0: -540, x1: 560, y1: 460, passo: 2 }; g.nx = 501; g.ny = 501; /* fino in cima agli stradoni */ const N = g.nx * g.ny; g.h = new Float32Array(N); for (let j = 0, q = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++, q++) g.h[q] = naturale(g.x0 + i * 2, g.y0 + j * 2); return g; })();
const VIA = 2.7, ALVEO = 1.9, PROF = 3.4, tratti = []; // tratti d'acqua nel centro, con il fondo
{ const g = centro, N = g.h.length, dv = new Float32Array(N).fill(99), larga = new Float32Array(N).fill(VIA), hv = new Float32Array(N), mon = Object.entries(D.monumenti).filter(([k]) => k !== 'ducale' && k !== 'consoli').map(([, p]) => cop(p)).map(P => ({ P, x0: Math.min(...P.map(p => p[0])) - 2, x1: Math.max(...P.map(p => p[0])) + 2, y0: Math.min(...P.map(p => p[1])) - 2, y1: Math.max(...P.map(p => p[1])) + 2 }));
  const liscia = (h, n) => h.map((_, i) => { let s = 0, w = 0; for (let k = -n; k <= n; k++) { const m = Math.min(n, i, h.length - 1 - i); if (Math.abs(k) > m) continue; s += h[i + k]; w++; } return s / w; });
  const segna = (P, H, R, dd, hh, w) => P.forEach((p, k) => { const i0 = Math.max(0, Math.ceil((p[0] - R - g.x0) / 2)), i1 = Math.min(g.nx - 1, Math.floor((p[0] + R - g.x0) / 2)), j0 = Math.max(0, Math.ceil((p[1] - R - g.y0) / 2)), j1 = Math.min(g.ny - 1, Math.floor((p[1] + R - g.y0) / 2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * g.nx + i, d = Math.hypot(g.x0 + i * 2 - p[0], g.y0 + j * 2 - p[1]); if (d < dd[q]) { dd[q] = d; hh[q] = H[k]; if (w) larga[q] = w; } } });
  // via della Cattedrale è un'unica discesa dal Duomo a San Martino: quote lisciate su 80 m, mai in risalita (STIMA)
  const vieC = []; let catt = null; for (const s of D.strade) if (s.d) { const P = cop(s.p); if (/^Via della Cattedrale/.test(s.n || '')) (catt = catt || []).push(P); else vieC.push([P, s.n || '']); }
  if (catt) { const Q = catt.sort((a, b) => b[0][0] - a[0][0]).reduce((a, b) => { const e = a[a.length - 1], f = p => Math.hypot(p[0] - e[0], p[1] - e[1]); return a.concat((f(b[b.length - 1]) < f(b[0]) ? b.slice().reverse() : b).slice(1)); }); vieC.push([Q, 'Via della Cattedrale']); }
  vieC.push([STRADONI, 'Stradoni']); /* il piano della strada è intagliato nel fianco del monte */
  for (const [Q, n] of vieC) { const P = passi(Q, 1.5), c = /Cattedrale/.test(n); let H = P.map(p => naturale(...p)); if (c) { H = liscia(liscia(H, 27), 14); for (let i = 1; i < H.length; i++) H[i] = Math.min(H[i], H[i - 1]); const J = [-156.9, 351]; for (let i = 0; i < H.length; i++) H[i] = Math.min(H[i], naturale(...J) + .13 * Math.max(0, Math.hypot(P[i][0] - J[0], P[i][1] - J[1]) - 10)); /* in piano sul ponte, poi sale */ /* arriva a raso sull'incrocio col Camignano */ } else { H = liscia(H, /Consoli|Piazza Grande/.test(n) ? 3 : 6); const J = [-156.9, 351]; for (let i = 0; i < H.length; i++) { const d = Math.hypot(P[i][0] - J[0], P[i][1] - J[1]); if (d < 34) H[i] = Math.min(H[i], naturale(...J) + .13 * Math.max(0, d - 10) + .35 * Math.max(0, d - 22)); } /* il vincolo si allenta allontanandosi, senza scalino */ } segna(P, H, 7, dv, hv, /Cattedrale|Montefeltro|Sant'Ubaldo/.test(n) ? 4 : VIA); }
  for (let q = 0; q < N; q++) if (dv[q] < 7) { const x = g.x0 + q % g.nx * 2, y = g.y0 + (q / g.nx | 0) * 2; if (mon.some(m => x > m.x0 && x < m.x1 && y > m.y0 && y < m.y1 && nelPoli(m.P, x, y))) continue; const t = stringi((dv[q] - larga[q]) / (6.7 - larga[q]), 0, 1); g.h[q] = lerp(hv[q], g.h[q], t * t * (3 - 2 * t)); }
  g.vie = g.h.slice(); g.ds = dv.slice(); dv.fill(99);
  // dove il torrente corre di fianco a una via, la linea di OSM è troppo vicina all'asse: la si scosta perché la strada resti intera (IPOTESI)
  const lungo = new Uint8Array(N), accanto = (p, u) => { let m = null; for (const [Q] of vieC) for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (!l || Math.abs(dx * u[0] + dy * u[1]) / l < .8) continue; const t = stringi(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (l * l), 0, 1), x = a[0] + dx * t, y = a[1] + dy * t, d = Math.hypot(p[0] - x, p[1] - y); if (!m || d < m.d) m = { d, x, y, n: [-dy / l, dx / l] }; } return m; };
  const scosta = (P, w) => { const vicine = [], dirs = [], S = P.map((p, i) => { const a = P[Math.max(0, i - 3)], b = P[Math.min(P.length - 1, i + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = (dirs[i] = u, accanto(p, u)), serve = w + 3.2; if (!m || m.d >= serve) return [0, 0]; vicine.push(i); let k = (p[0] - m.x) * m.n[0] + (p[1] - m.y) * m.n[1] >= 0 ? 1 : -1; return [m.x + m.n[0] * k * serve - p[0], m.y + m.n[1] * k * serve - p[1]]; });
    const M = S.map((_, i) => { const F = S.slice(Math.max(0, i - 3), i + 4); return [0, 1].map(j => F.reduce((s, v) => s + v[j], 0) / F.length); }); P.forEach((p, i) => { const k = p[0] > -200 && p[0] < -170 ? stringi(Math.max(125 - p[1], p[1] - 196) / 12, 0, 1) : 1; /* al ponte San Martino niente scarto */ P[i] = [p[0] + M[i][0] * k, p[1] + M[i][1] * k]; });
    for (const i of vicine) { const p = P[i]; for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) { const a = Math.round((p[0] - g.x0) / 2) + x, b = Math.round((p[1] - g.y0) / 2) + y; if (a >= 0 && a < g.nx && b >= 0 && b < g.ny) { const m = accanto([g.x0 + a * 2, g.y0 + b * 2], dirs[i]); if (m && m.d < 3) lungo[b * g.nx + a] = 1; /* solo la via che costeggia: quella che scavalca non deve fare da diga */ } } } };
  for (const a of D.acque) { let P = []; const chiudi = () => { if (P.length > 3) { const H = liscia(P.map(p => leggi(citta, ...p)), 10).map((h, i, A) => h - PROF * Math.min(1, i / 6, (A.length - 1 - i) / 6)); const largo = P[0][1] > 150 && P[P.length - 1][1] > 150 || Math.max(...P.map(q => q[1])) > 380 ? 3.3 : ALVEO; const sm = P.every(q => q[0] > -200 && q[0] < -180 && q[1] > 170 && q[1] < 196), w = sm ? 2.6 : largo; /* sotto il ponte San Martino il letto passa da largo a stretto in due gradini piccoli */ scosta(P, w); tratti.push({ P, H, w }); segna(P, H, 7, dv, hv); } P = []; }; for (const p of passi(cop(a), 2)) p[0] > g.x0 + 12 && p[0] < g.x1 - 12 && p[1] > g.y0 + 12 && p[1] < g.y1 - 12 ? P.push(p) : chiudi(); chiudi(); }
  // i tratti si toccano: il fondo non risale dove uno continua nell'altro
  for (const t of tratti) for (const [k, n] of [[0, 1], [t.P.length - 1, -1]]) if (tratti.some(u => u !== t && [u.P[0], u.P[u.P.length - 1]].some(p => Math.hypot(p[0] - t.P[k][0], p[1] - t.P[k][1]) < 3))) for (let i = 0; i < 6; i++) t.H[k + n * i] = leggi(citta, ...t.P[k + n * i]) - PROF;
  dv.fill(99); for (const t of tratti) segna(t.P, t.H, 8, dv, hv, t.w);
  for (let q = 0; q < N; q++) { const w = dv[q] < 99 ? larga[q] : ALVEO; if (lungo[q] && dv[q] > 1.6) continue; /* sotto il filo dell’acqua si scava comunque */ if (g.ds[q] < 4.6 ? dv[q] < w + 1 : dv[q] < w + 4.5) { const t = g.ds[q] < 4.6 ? 0 : stringi((dv[q] - w + .6) / 5, 0, 1); g.h[q] = Math.min(g.h[q], lerp(hv[q], g.h[q], t * t * (3 - 2 * t))); } } }
const viaVicina = (x, y) => leggi({ ...centro, h: centro.ds }, x, y); // distanza in metri dalla via più vicina, se sotto i 7
{ const n = 5, H = centro.h, V = centro.vie; for (const h of [H, V]) { const riga = (o, p, N) => { for (let k = 0; k + n < N; k += n) { const a = leggi(citta, centro.x0 + (o + k * p) % centro.nx * 2, centro.y0 + ((o + k * p) / centro.nx | 0) * 2), b = leggi(citta, centro.x0 + (o + (k + n) * p) % centro.nx * 2, centro.y0 + ((o + (k + n) * p) / centro.nx | 0) * 2); for (let i = 0; i <= n; i++) h[o + (k + i) * p] = lerp(a, b, i / n); } }; riga(0, 1, centro.nx); riga((centro.ny - 1) * centro.nx, 1, centro.nx); riga(0, centro.nx, centro.ny); riga(centro.nx - 1, centro.nx, centro.ny); } }
const quotaVia = (x, y) => leggi({ ...centro, h: centro.vie }, x, y);
const terra = (x, y) => { if (inG(citta, x, y)) return leggi(inG(centro, x, y) ? centro : citta, x, y); if (!inG(terr, x, y)) return leggi(oriz, x, y); for (const f of fini) if (x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1) return leggi(f, x, y); return LISCIO ? curva(terr, x, y) : leggi(terr, x, y); };
const terra0 = (x, y) => inG(citta, x, y) ? leggi(citta, x, y) : terra(x, y);
const bosco = new Uint8Array(terr.nx * terr.ny); { let i = 0, k = 0; for (const n of E.bosco) { if (k) bosco.fill(1, i, i + n); i += n; k = !k; } }
const inBosco = (x, y) => { const i = Math.round((x - terr.x0) / terr.passo), j = Math.round((y - terr.y0) / terr.passo); return i >= 0 && j >= 0 && i < terr.nx && j < terr.ny && bosco[j * terr.nx + i] === 1; };

/* ---------- superfici ---------- */
const PRATO = lin('#96985c'), COLLE = lin('#68744a'), SELVA = lin('#47573a'), ROCCIA = lin('#9a9682');
const nelBuco = (buchi, x, y) => buchi.some(b => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1);
function superficie(g, buchi, colore) {
  const p = new Float32Array(g.nx * g.ny * 3), c = new Float32Array(g.nx * g.ny * 3), t = new Float32Array(g.nx * g.ny), zone = new Map();
  for (let j = 0, q = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++, q++) { const x = g.x0 + i * g.passo, y = g.y0 + j * g.passo; p[q * 3] = x; p[q * 3 + 1] = g.h[q] - ZERO; p[q * 3 + 2] = -y;
    const a = Math.max(i - 1, 0), b = Math.min(i + 1, g.nx - 1), d = Math.max(j - 1, 0), e = Math.min(j + 1, g.ny - 1), s = Math.hypot((g.h[j * g.nx + b] - g.h[j * g.nx + a]) / ((b - a) * g.passo), (g.h[e * g.nx + i] - g.h[d * g.nx + i]) / ((e - d) * g.passo));
    const k = colore(x, y, g.h[q], s, q); c[q * 3] = k[0]; c[q * 3 + 1] = k[1]; c[q * 3 + 2] = k[2]; t[q] = k[3] || 0;
    if (i && j) { const zona = ((j - 1) / 64 | 0) * 1000 + ((i - 1) / 64 | 0), ix = zone.get(zona) || (zone.set(zona, []), zone.get(zona)); const mx = x - g.passo / 2, my = y - g.passo / 2; if (nelBuco(buchi, mx, my)) continue; const A = q - g.nx - 1; ix.push(A, A + 1, q - 1, A + 1, q, q - 1); } }
  // normali sull'intera griglia, poi pezzi da 64 celle che dividono gli stessi vertici: quelli fuori vista non si disegnano
  const n = new Float32Array(p.length); for (let j = 0, q = 0; j < g.ny; j++) for (let i = 0; i < g.nx; i++, q++) { const a = Math.max(i - 1, 0), b = Math.min(i + 1, g.nx - 1), d = Math.max(j - 1, 0), e = Math.min(j + 1, g.ny - 1), x = -(g.h[j * g.nx + b] - g.h[j * g.nx + a]) / ((b - a) * g.passo), y = -(g.h[e * g.nx + i] - g.h[d * g.nx + i]) / ((e - d) * g.passo), L = Math.hypot(x, y, 1); n[q * 3] = x / L; n[q * 3 + 1] = 1 / L; n[q * 3 + 2] = -y / L; }
  const A = { position: new T3.BufferAttribute(p, 3), normal: new T3.BufferAttribute(n, 3), color: new T3.BufferAttribute(c, 3), campo: new T3.BufferAttribute(t, 1) };
  return [...zone.values()].filter(ix => ix.length).map(ix => { const o = new T3.BufferGeometry(); for (const k in A) o.setAttribute(k, A[k]); o.setIndex(ix); const bx = new T3.Box3(), v = new T3.Vector3(); for (const i of ix) bx.expandByPoint(v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); o.boundingSphere = bx.getBoundingSphere(new T3.Sphere()); return o; });
}
const mescola = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function base(x, y, h, s) { const q = mescola(mescola(PRATO, COLLE, stringi((h - 520) / 110 + s * 1.2, 0, 1)), ROCCIA, stringi((s - .75) * 2, 0, .5)), k = .92 + .16 * caso(x * .013 + y * .7, 3); return q.map(v => v * k); }
const vic = (x, y) => { let n = 0; for (const a of [-50, 0, 50]) for (const b of [-50, 0, 50]) n += inBosco(x + a, y + b); return n / 9; };
const colTerr = (x, y, h, s) => { const f = vic(x, y), c = mescola(base(x, y, h, s), SELVA, f); return [...c, stringi(1.25 - s * 6, 0, 1) * (1 - f) * stringi((600 - h) / 60, 0, 1)]; };
const colOriz = (x, y, h, s) => { const f = stringi((s - .13) * 7 + stringi((h - 620) / 250, -.3, .5) + (caso(x * .01, y * .01) - .5) * .7, 0, 1); return [...mescola(base(x, y, h, s), SELVA, f), 0]; };
const gruppo = new T3.Group();
/* il riquadro fitto attorno a chi guarda: CELLE × CELLE maglie da 50 m, ognuna in FITTO × FITTO; la trama a 50 m lì sotto non si disegna */
const CELLE = 40, uToppa = { value: new T3.Vector4() }, rada = []; let toppa = null, matToppa = null, centroT = null, acque = null;
/* strisce verticali fra il lato dritto della trama a 50 m e la curva: chiudono le fessure dove le due si incontrano */
function orlo(lati) { const P = [], C = [], Nn = [], K = [], ix = [];
  for (const [i0, j0, i1, j1] of lati) { const q0 = j0 * terr.nx + i0, q1 = j1 * terr.nx + i1; for (let k = 0; k <= FITTO; k++) { const t = k / FITTO, x = terr.x0 + lerp(i0, i1, t) * terr.passo, y = terr.y0 + lerp(j0, j1, t) * terr.passo, v = P.length / 3;
      const c = colTerr(x, y, terr.h[q0], 0); for (const h of [lerp(terr.h[q0], terr.h[q1], t), curva(terr, x, y)]) { P.push(x, h - ZERO, -y); C.push(c[0], c[1], c[2]); Nn.push(0, 1, 0); K.push(0); }
      if (k) ix.push(v - 2, v - 1, v, v, v - 1, v + 1, v - 2, v, v - 1, v, v + 1, v - 1); } }
  const o = new T3.BufferGeometry(); for (const [n, a, d] of [['position', P, 3], ['normal', Nn, 3], ['color', C, 3], ['campo', K, 1]]) o.setAttribute(n, new T3.Float32BufferAttribute(a, d)); o.setIndex(ix); o.computeBoundingSphere(); return o; }
/* colore e campo di ogni nodo a 50 m, per interpolarli nel riquadro: la tinta resta quella di prima */
let tinte = null; const tinta = q => { let k = tinte.get(q); if (!k) { const i = q % terr.nx, j = q / terr.nx | 0, a = Math.max(i - 1, 0), b = Math.min(i + 1, terr.nx - 1), d = Math.max(j - 1, 0), e = Math.min(j + 1, terr.ny - 1); tinte.set(q, k = colTerr(terr.x0 + i * terr.passo, terr.y0 + j * terr.passo, terr.h[q], Math.hypot((terr.h[j * terr.nx + b] - terr.h[j * terr.nx + a]) / ((b - a) * terr.passo), (terr.h[e * terr.nx + i] - terr.h[d * terr.nx + i]) / ((e - d) * terr.passo)))); } return k; };
function infittisciSuolo(x, y) {
  const i0 = stringi(Math.round((x - terr.x0) / terr.passo) - CELLE / 2, 0, terr.nx - 1 - CELLE), j0 = stringi(Math.round((y - terr.y0) / terr.passo) - CELLE / 2, 0, terr.ny - 1 - CELLE);
  if (centroT && Math.abs(i0 - centroT[0]) < 6 && Math.abs(j0 - centroT[1]) < 6) return false; centroT = [i0, j0];
  const n = CELLE * FITTO + 1, p = terr.passo / FITTO, H = new Float32Array((n + 2) * (n + 2)), I0 = i0 * FITTO, J0 = j0 * FITTO, maxI = (terr.nx - 1) * FITTO, maxJ = (terr.ny - 1) * FITTO;
  for (let j = 0, q = 0; j < n + 2; j++) for (let i = 0; i < n + 2; i++, q++) H[q] = nodo(terr, stringi(I0 + i - 1, 0, maxI), stringi(J0 + j - 1, 0, maxJ));
  const P = new Float32Array(n * n * 3), Nn = new Float32Array(n * n * 3), C = new Float32Array(n * n * 3), K = new Float32Array(n * n), ix = [];
  for (let j = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, q++) { const w = (j + 1) * (n + 2) + i + 1, px = terr.x0 + (I0 + i) * p, py = terr.y0 + (J0 + j) * p; P[q * 3] = px; P[q * 3 + 1] = H[w] - ZERO; P[q * 3 + 2] = -py;
    const dx = -(H[w + 1] - H[w - 1]) / (2 * p), dy = -(H[w + n + 2] - H[w - n - 2]) / (2 * p), L = Math.hypot(dx, dy, 1); Nn[q * 3] = dx / L; Nn[q * 3 + 1] = 1 / L; Nn[q * 3 + 2] = -dy / L;
    const ci = Math.min(i / FITTO | 0, CELLE - 1), cj = Math.min(j / FITTO | 0, CELLE - 1), u = i / FITTO - ci, v = j / FITTO - cj, b = (j0 + cj) * terr.nx + i0 + ci, A = tinta(b), B = tinta(b + 1), D2 = tinta(b + terr.nx), E2 = tinta(b + terr.nx + 1);
    for (let m = 0; m < 4; m++) { const val = lerp(lerp(A[m] || 0, B[m] || 0, u), lerp(D2[m] || 0, E2[m] || 0, u), v); if (m < 3) C[q * 3 + m] = val; else K[q] = val; } }
  const buchi = [citta, ...fini], vuota = (ci, cj) => nelBuco(buchi, terr.x0 + (ci + .5) * terr.passo, terr.y0 + (cj + .5) * terr.passo);
  for (let cj = 0; cj < CELLE; cj++) for (let ci = 0; ci < CELLE; ci++) { if (vuota(i0 + ci, j0 + cj)) continue; for (let j = cj * FITTO; j < (cj + 1) * FITTO; j++) for (let i = ci * FITTO; i < (ci + 1) * FITTO; i++) { const A = j * n + i; ix.push(A, A + 1, A + n, A + 1, A + n + 1, A + n); } }
  const lati = []; for (let k = 0; k < CELLE; k++) lati.push([i0 + k, j0, i0 + k + 1, j0], [i0 + k, j0 + CELLE, i0 + k + 1, j0 + CELLE], [i0, j0 + k, i0, j0 + k + 1], [i0 + CELLE, j0 + k, i0 + CELLE, j0 + k + 1]);
  const o = new T3.BufferGeometry(); for (const [nome, a, d] of [['position', P, 3], ['normal', Nn, 3], ['color', C, 3], ['campo', K, 1]]) o.setAttribute(nome, new T3.BufferAttribute(a, d)); o.setIndex(ix); o.computeBoundingSphere();
  if (!toppa) { toppa = [new T3.Mesh(o, matToppa), new T3.Mesh(orlo(lati), matToppa)]; for (const m of toppa) { m.receiveShadow = true; gruppo.add(m); } }
  else for (const [m, g] of [[toppa[0], o], [toppa[1], orlo(lati)]]) { m.geometry.dispose(); m.geometry = g; }
  uToppa.value.set(terr.x0 + i0 * terr.passo, terr.y0 + j0 * terr.passo, terr.x0 + (i0 + CELLE) * terr.passo, terr.y0 + (j0 + CELLE) * terr.passo); return true; }
/* l'altezza della superficie come è disegnata: nel riquadro fitto la curva è campionata ogni 10 m, con facce piatte fra i campioni */
const disegnato = (x, y) => { if (!LISCIO || inG(citta, x, y) || !inG(terr, x, y) || fini.some(f => inG(f, x, y))) return terra(x, y); const p = terr.passo / FITTO, fx = (x - terr.x0) / p, fy = (y - terr.y0) / p, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, h = (a, b) => curva(terr, terr.x0 + a * p, terr.y0 + b * p);
  return u + v <= 1 ? h(i, j) * (1 - u - v) + h(i + 1, j) * u + h(i, j + 1) * v : h(i + 1, j + 1) * (u + v - 1) + h(i, j + 1) * (1 - u) + h(i + 1, j) * (1 - v); };
function crea(texErba) {
  const materia = buca => { const mt = new T3.MeshLambertMaterial({ vertexColors: true });
  mt.onBeforeCompile = h => { h.uniforms.tErba = { value: texErba }; h.uniforms.uT = buca ? uToppa : { value: new T3.Vector4() };
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute float campo; varying float vC; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC = campo; vP = vec2(position.x, -position.z);');
    // campi aperti della piana: invenzione plausibile, stessa trama di quella attorno alla città
    h.fragmentShader = h.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tErba; uniform vec4 uT; varying float vC; varying vec2 vP; float sorte(vec2 p) { return fract(sin(dot(mod(p, 289.), vec2(12.9898, 78.233))) * 43758.5453); }`).replace('#include <color_fragment>', `#include <color_fragment>
      if (vP.x > uT.x && vP.x < uT.z && vP.y > uT.y && vP.y < uT.w) discard;
      { float lon = length(fwidth(vP)); diffuseColor.rgb *= mix(texture2D(tErba, vP / 5.).rgb * texture2D(tErba, vP / 23.).rgb * 1.62, vec3(.93), smoothstep(1., 6., lon));
        vec2 w = vec2(dot(vP, vec2(.83, -.56)) / 92., dot(vP, vec2(.56, .83)) / 44.), k = floor(w), f = fract(w); float s = sorte(k), b = step(.03, f.x) * step(.05, f.y);
        vec3 t = s < .2 ? vec3(.479, .361, .107) : s < .4 ? vec3(.275, .323, .076) : s < .6 ? vec3(.397, .275, .091) : s < .75 ? vec3(.212, .266, .065) : s < .9 ? vec3(.571, .451, .15) : vec3(.332, .235, .095);
        float largo_ = smoothstep(12., 36., lon); t = mix(t, vec3(.375, .322, .098), largo_); b = mix(b, .9, largo_); float solco = 1. - .1 * step(.8, fract(f.y * 9.)) * (1. - smoothstep(.4, 2., lon));
        diffuseColor.rgb = mix(diffuseColor.rgb, t * solco, vC * b * mix(.42 + .3 * sorte(k + 7.), .55, largo_)); }`); }; return mt; };
  const mt = materia(false), mtTerr = LISCIO ? materia(true) : mt; matToppa = mt;
  for (const [g, b, c] of [[terr, [citta, ...fini], colTerr], ...fini.map(f => [f, [], colTerr]), [oriz, [terr], colOriz]]) for (const o of superficie(g, b, c)) { const m = new T3.Mesh(o, g === terr ? mtTerr : mt); m.receiveShadow = g !== oriz; m.castShadow = false; gruppo.add(m); }
  if (LISCIO) { tinte = new Map(); const lati = []; for (let j = 0; j < terr.ny - 1; j++) for (let i = 0; i < terr.nx - 1; i++) { const vuota = (a, b) => nelBuco([citta, ...fini], terr.x0 + (a + .5) * terr.passo, terr.y0 + (b + .5) * terr.passo); if (vuota(i, j)) continue; if (vuota(i - 1, j)) lati.push([i, j, i, j + 1]); if (vuota(i + 1, j)) lati.push([i + 1, j, i + 1, j + 1]); if (vuota(i, j - 1)) lati.push([i, j, i + 1, j]); if (vuota(i, j + 1)) lati.push([i, j + 1, i + 1, j + 1]); }
    const m = new T3.Mesh(orlo(lati), mtTerr); m.receiveShadow = true; gruppo.add(m); }
  for (const a of E.acque) nastro(a.P, matAcque(a.l), 0);
  /* i corsi fuori città (acque.js): alveo scavato attorno a chi guarda; il terreno di sempre lì sotto non si disegna */
  acque = window.creaAcque && creaAcque({ T3, linee: E.acque, vie: [...Object.values(strade), ...Object.values(vie)].map(s => fuori(s.P)), terra, disegnato, fuoriCitta: (x, y) => !inG(citta, x, y), rettCitta: citta, inCentro: (x, y) => inG(centro, x, y), materia: () => materia(false), colSuolo: colTerr, ZERO, gruppo, chiomaGeo, chiomaMat, livello: window.QUALITA ? window.QUALITA.livello : 'media' });
  if (acque) { for (const g of acque.giunte) nastro(g.P, matAcque(g.l), 0); acque.taglia(mt); if (mtTerr !== mt) acque.taglia(mtTerr); const visti = new Set(); for (const g of nastri) { const m = g.userData.mat; if (!visti.has(m)) { visti.add(m); acque.taglia(m, m.userData.acqua); } } }
}

/* ---------- nastri: acque e strade appoggiate al rilievo, larghe quanto basta a vederle da lontano ---------- */
const nastri = [], uL = new Map();
function matNastro(col, largo, k, ordine, opz = {}) { const m = new T3.MeshBasicMaterial({ color: new T3.Color(col).convertSRGBToLinear(), side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 - ordine, polygonOffsetUnits: -4 - ordine * 4, ...opz }); uL.set(m, { u: { value: largo }, largo, k }); return m; }
/* strade di campagna (media e alta): terra e ghiaia, solchi dei carri, erba in mezzo, bordi che si perdono nel prato.
   Tutto calcolato dal punto del suolo e da vT, la distanza dall’asse in mezze carreggiate; il nastro è più largo di ALLARGA per i bordi. In bassa resta a tinta unita */
const ALLARGA = 1.4, CURATE = !window.QUALITA || window.QUALITA.livello !== 'bassa';
function matStrada(largo, k) { if (!CURATE) { const m = matNastro('#c9b68e', largo, k, 1); m.userData.via = true; return m; }
  const m = matNastro('#b7a179', largo, k, 1, { transparent: true, depthWrite: false, side: T3.BackSide /* i triangoli guardano in giù; a due facce un trasparente si disegna due volte */ }); m.userData.strada = m.userData.via = true;
  m.onBeforeCompile = h => {
    h.vertexShader = 'attribute float tr; varying float vT; varying vec2 vS;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = tr; vS = vec2(position.x, -position.z);');
    h.fragmentShader = `varying float vT; varying vec2 vS;
      float sasso(vec2 p) { p = mod(p, 289.); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float onda(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sasso(i), sasso(i + vec2(1., 0.)), f.x), mix(sasso(i + vec2(0., 1.)), sasso(i + 1.), f.x), f.y); }
    ` + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    { float lon = length(fwidth(vS)), fine = 1. - smoothstep(.06, .3, lon), medio = 1. - smoothstep(.3, 1.6, lon), grosso = 1. - smoothstep(2., 9., lon);
      float a = onda(vS / 11.), b = onda(vS / 2.6 + 17.), c = mix(.5, onda(vS * 1.6 + 5.), medio);
      float t = vT + (onda(vS / 3.7 + 41.) - .5) * .22 * medio, d = abs(t);
      diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.74, .7, .66), vec3(1.16, 1.15, 1.12), a) * (.88 + .24 * b), grosso) * (.9 + .2 * c);
      float solco = (1. - smoothstep(.1, .3, abs(d - .5 - (b - .5) * .12))) * medio;
      diffuseColor.rgb *= 1. - solco * (.26 + .2 * onda(vS / 6. + 3.));
      diffuseColor.rgb *= 1. + .12 * medio * (1. - smoothstep(.04, .14, abs(d - .74)));
      if (fine > 0.) { vec2 g = vS * 17. + vec2(onda(vS * 9.), onda(vS * 9. + 31.)) * 1.6; float s = sasso(floor(g)), tondo = 1. - smoothstep(.2, .5, length((fract(g) - .5) * vec2(.8 + .5 * sasso(floor(g) + 3.), 1.))), pochi = 1. - .7 * solco;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * (s > .9 ? 1.4 : .68), tondo * fine * pochi * step(.78, fract(s * 7.31)));
        diffuseColor.rgb *= 1. + (onda(vS * 23.) - .5) * .3 * fine; }
      vec3 erba = mix(vec3(.17, .19, .05), vec3(.36, .33, .09), onda(vS / 4.3 + 9.)) * (.8 + .4 * mix(.5, onda(vS * 9.), fine));
      float ciuffi = mix(.5, onda(vS * 3.1 + 23.) * .65 + onda(vS * 8.) * .35, medio);
      float mezzo = (1. - smoothstep(.08, .34, d)) * smoothstep(.36, .62, ciuffi + (onda(vS / 13. + 2.) - .5) * .7);
      diffuseColor.rgb = mix(diffuseColor.rgb, erba, mezzo * .85 * grosso);
      float orlo = d + (ciuffi - .5) * .65, sfuma = max(.08, fwidth(vT));
      diffuseColor.rgb = mix(diffuseColor.rgb, erba * 1.15, smoothstep(.7, 1.02, orlo) * .7 * grosso);
      diffuseColor.a *= mix(1. - smoothstep(.86, 1.02, d), 1. - smoothstep(1.02 - sfuma, 1.02 + sfuma, orlo), grosso); }`); };
  m.customProgramCacheKey = () => 'strada'; return m; }
const fiumi = {}; const matAcque = l => fiumi[l] || (fiumi[l] = Object.assign(matNastro('#5f7787', l, .0016, 0), { userData: { acqua: true } }));
const infittisci = (P, passo) => { const o = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo)); for (let k = 1; k <= n; k++) o.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } return o; };
/* ogni punto del nastro, bordi compresi, sta sul suolo: di traverso ogni 4 m, per lungo si infittisce dove il terreno si piega.
   posa è il suolo calpestabile: citta.js vi aggiunge ponti e piazza pensile; l'acqua segue il terreno nudo */
let posa = terra;
/* in alta il suolo disegnato è curvo vicino e piatto lontano: l'acqua sta sopra tutti e due, o il corso si spezza */
const sopra = (x, y) => LISCIO && inG(terr, x, y) && !inG(citta, x, y) ? Math.max(terra(x, y), leggi(terr, x, y)) : terra(x, y);
/* sull’assito dei ponticelli (acque.js) la strada si interrompe: i pezzi di P che restano fuori */
function aTerra(P) { const ponti = acque ? acque.ponticelli : []; if (!ponti.length) return [P]; const o = []; let pezzo = [P[0]];
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], tagli = [], punto = t => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    for (const { p, u, mezzo } of ponti) { let t0 = 0, t1 = 1; for (const [x, dx, h] of [[(a[0] - p[0]) * u[0] + (a[1] - p[1]) * u[1], (b[0] - a[0]) * u[0] + (b[1] - a[1]) * u[1], mezzo], [-(a[0] - p[0]) * u[1] + (a[1] - p[1]) * u[0], -(b[0] - a[0]) * u[1] + (b[1] - a[1]) * u[0], 2.6]]) { if (Math.abs(dx) < 1e-9) { if (Math.abs(x) >= h) t1 = -1; continue; } const c = (-h - x) / dx, d = (h - x) / dx; t0 = Math.max(t0, Math.min(c, d)); t1 = Math.min(t1, Math.max(c, d)); } if (t1 > t0) tagli.push([t0, t1]); }
    let fatto = 0; for (const [t0, t1] of tagli.sort((x, y) => x[0] - y[0])) { if (t0 > fatto) pezzo.push(punto(t0)); if (pezzo.length > 1) o.push(pezzo); pezzo = []; fatto = Math.max(fatto, t1); if (t1 < 1) pezzo = [punto(fatto)]; }
    if (fatto < 1) pezzo.push(b); }
  if (pezzo.length > 1) o.push(pezzo); return o; }
function tessi(g) { const { P, mat, ordine } = g.userData, largo = uL.get(mat).u.value, curata = mat.userData.strada, al = curata ? ALLARGA : 1, w = largo / 2 * al, n = Math.max(2, Math.min(6, Math.ceil(largo / 4))), su = mat.userData.acqua ? sopra : posa, alto = .07 + ordine * .025 + Math.max(0, largo - 4) * .012 /* da lontano qualche decimetro in più non si vede */, toll = .07 + Math.max(0, largo - 4) * .015, corto = Math.max(2, largo * .5);
  for (const m of g.children) m.geometry.dispose(); g.clear(); g.userData.largo = largo;
  for (const T of mat.userData.via ? aTerra(P) : [P]) {
  const Q = infittisci(T, Math.max(8, largo * .6)), N = Q.map((q, i) => { const a = Q[Math.max(i - 1, 0)], b = Q[Math.min(i + 1, Q.length - 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
  const sezione = (q, v) => { const o = []; for (let j = 0; j <= n; j++) { const d = w * (2 * j / n - 1), x = q[0] + v[0] * d, y = q[1] + v[1] * d; o.push(x, su(x, y) - ZERO + alto, -y); } return o; };
  const a_meta = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], p = [];
  let pos = [], ix = [], righe = 0; const chiudi = () => { if (righe > 1) { const o = new T3.BufferGeometry(); o.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); o.setIndex(ix); o.computeBoundingSphere(); if (curata) o.setAttribute('tr', new T3.Float32BufferAttribute(Array.from({ length: pos.length / 3 }, (_, i) => (2 * (i % (n + 1)) / n - 1) * al), 1)); const m = new T3.Mesh(o, mat); if (curata) m.renderOrder = -1; /* prima dell’acqua, che ai guadi le passa sopra */ g.add(m); } };
  const riga = S => { if (righe === 384) { const coda = pos.slice(-(n + 1) * 3); chiudi(); pos = coda; ix = []; righe = 1; } pos.push(...S); if (righe) { const k = (righe - 1) * (n + 1); for (let j = 0; j < n; j++) ix.push(k + j, k + j + 1, k + n + 1 + j, k + n + 1 + j, k + j + 1, k + n + 2 + j); } righe++; };
  const tratto = (qa, va, A, qb, vb, B, liv) => { if (liv < 6 && Math.hypot(qb[0] - qa[0], qb[1] - qa[1]) > corto) { const storto = [.25, .5, .75].some(t => { const S = sezione([lerp(qa[0], qb[0], t), lerp(qa[1], qb[1], t)], [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t)]); for (let j = 1; j < S.length; j += 3) if (Math.abs(S[j] - lerp(A[j], B[j], t)) > toll) return true; }); if (storto) { const q = a_meta(qa, qb), v = a_meta(va, vb), M = sezione(q, v); tratto(qa, va, A, q, v, M, liv + 1); tratto(q, v, M, qb, vb, B, liv + 1); return; } } riga(B); };
  let A = sezione(Q[0], N[0]); riga(A); for (let i = 1; i < Q.length; i++) { const B = sezione(Q[i], N[i]); tratto(Q[i - 1], N[i - 1], A, Q[i], N[i], B, 0); A = B; } chiudi(); } }
function nastro(P, mat, ordine, dove = gruppo) { const g = new T3.Group(); g.userData = { P, mat, ordine, largo: null }; dove.add(g); nastri.push(g); return g; }
function togli(g) { for (const m of g.children) m.geometry.dispose(); g.parent && g.parent.remove(g); const i = nastri.indexOf(g); if (i >= 0) nastri.splice(i, 1); }
/* larghezza a scatti di 1,5: la geometria si rifà solo quando cambia, e solo per ciò che si vede */
const larghezze = d => { for (const { u, largo, k } of uL.values()) u.value = largo * Math.pow(1.5, Math.ceil(Math.log(Math.max(1, d * k / largo)) / Math.log(1.5) - 1e-9));
  const t0 = performance.now(); for (const g of [...nastri].reverse()) if (g.visible && g.parent.visible && g.userData.largo !== uL.get(g.userData.mat).u.value) { if (performance.now() - t0 > 12) return true; /* il resto al fotogramma dopo */ tessi(g); } return false; };
const appoggia = f => { posa = f; for (const g of nastri) if (!g.userData.mat.userData.acqua) g.userData.largo = null; };
const coppie = (a, u) => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i] / u, a[i + 1] / u]); return o; };
for (const a of E.acque) a.P = coppie(a.p, 1);
const inCitta = (x, y) => inG(citta, x, y);
const strade = {}; /* verso i castelli una via sola ciascuno: per Petroia è il percorso di valle */
const vie = Object.fromEntries(Object.entries({ petroia: E.strade.valle, ...E.vie }).map(([k, s]) => [k, { ...s, id: k, P: coppie(s.p, 10) }]));
/* Petroia: il percorso calcolato finiva contro il muro a levante. Gira attorno alla cinta ed entra dalla porta, sul lato verso Gubbio (ipotesi, come tutta la strada) */
vie.petroia.P.splice(-2, 2, [-886, -13319], [-892, -13302], [-899, -13286], [-911, -13274], [-930, -13268], [-944, -13267], [-950.4, -13276.8], [-954, -13284.5]);
const fuori = P => { const Q = infittisci(P, 12); let k = 0; Q.forEach((q, i) => { if (inG(centro, ...q)) k = i; }); return Q.slice(Math.min(k + 1, Q.length - 2)); }; // in città le strade sono quelle vere
const COL = { valle: '#e8b010', crinale: '#c8283c', bosco: '#8a3fc4' }, gStrade = new T3.Group(); gStrade.visible = false;
for (const k in strade) { const s = strade[k]; s.colore = COL[k]; nastro(fuori(s.P), matStrada(3, .0009), 1); s.mesh = nastro(s.P, matNastro(COL[k], 2.2, .0045, 2 + Object.keys(COL).indexOf(k), { fog: false }), 2, gStrade); }
{ const m = matStrada(2.8, .0008); for (const k in vie) nastro(fuori(vie[k].P), m, 1); nastro(coppie(E.confine, 1), matNastro('#f1ead8', 5, .0016, 1, { transparent: true, opacity: .75 }), 1, gStrade); }
let accesa = null; const mAccesa = matNastro('#c8283c', 2.3, .0045, 6, { fog: false }); // la strada scelta
function accendi(id) { if (accesa) { togli(accesa); accesa = null; } if (id && vie[id]) accesa = nastro(vie[id].P, mAccesa, 2, gStrade); for (const k in strade) strade[k].mesh.visible = !id || id === 'petroia'; }
gruppo.add(gStrade);

/* ---------- alberi: solo attorno a chi guarda ---------- */
/* chioma a ciuffi: grumi irregolari, foglie che escono dal contorno, ombra in basso. Raggio massimo 1 in pianta */
function chiomaGeo(lobi, foglie, fine = 0) { const P = [], Nn = [], Cc = [], U = [], ico = new T3.IcosahedronGeometry(1, fine), base = (ico.index ? ico.toNonIndexed() : ico).attributes.position, centri = [[0, .1, 0, .7], [.44, -.16, .17, .5], [-.38, -.08, .32, .48], [-.13, -.18, -.45, .5], [.17, .44, -.1, .45]].slice(0, lobi);
  const vert = (x, y, z, ombra, u, v) => { P.push(x, y, z); const l = Math.hypot(x, y + .35, z) || 1; Nn.push(x / l, (y + .35) / l, z / l); const k = (.74 + .46 * stringi((y + .8) / 1.6, 0, 1)) * ombra; Cc.push(k, k, k); U.push(u, v); };
  const gonfio = (x, y, z, n) => .84 + .32 * caso(Math.round(x * 97) + Math.round(y * 89) * 7 + Math.round(z * 83) * 13, n + 3);
  centri.forEach(([cx, cy, cz, r], n) => { for (let i = 0; i < base.count; i++) { const x = base.getX(i), y = base.getY(i), z = base.getZ(i), j = gonfio(x, y, z, n), f = i / 3 | 0; vert(cx + x * r * j, cy + y * r * j, cz + z * r * j, .9 + .2 * caso(f, n + 11), [0, 1, .5][i % 3] + caso(f, n), [0, 0, 1][i % 3] + caso(f, n + 1)); } });
  for (let i = 0; i < foglie; i++) { const [cx, cy, cz, r] = centri[i % centri.length], a = caso(i, 71) * 6.283, b = Math.acos(1.7 * caso(i, 72) - .85), d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], t = [-Math.sin(a), 0, Math.cos(a)], w = .11; const o = [cx, cy, cz].map((c, k) => c + d[k] * r * .86); // ciuffetti di foglie che rompono il contorno, attaccati al grumo
    for (const [s, q, u, v] of [[-w, 0, 0, 0], [w, 0, 1, 0], [0, 1, .5, 1]]) vert(o[0] + t[0] * s + d[0] * q * .24, o[1] + d[1] * q * .24, o[2] + t[2] * s + d[2] * q * .24, 1.02 + .18 * caso(i, 74), u, v); }
  const g = new T3.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', Nn, 3], ['color', Cc, 3], ['uv', U, 2]]) g.setAttribute(n, new T3.Float32BufferAttribute(a, k)); return g; }
let matC = null; function chiomaMat() { if (matC) return matC; const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#c4c4c4'; q.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { const v = 110 + 145 * caso(i, 81) | 0; q.fillStyle = `rgb(${v},${v},${v})`; q.beginPath(); q.ellipse(caso(i, 82) * 128, caso(i, 83) * 128, 2 + 4 * caso(i, 84), 1.2 + 2 * caso(i, 85), caso(i, 86) * 3.14, 0, 6.3); q.fill(); } const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping;
  return matC = new T3.MeshLambertMaterial({ map: t, vertexColors: true }); }
const occupate = new Set(), chiave = (x, y) => Math.floor(x / 8) * 20000 + Math.floor(y / 8); // strade e acque restano libere
for (const P of [...Object.values(strade).map(s => s.P), ...Object.values(vie).map(s => s.P), ...E.acque.map(a => a.P)]) for (const q of infittisci(P, 5)) for (const a of [-4, 4]) for (const b of [-4, 4]) occupate.add(chiave(q[0] + a, q[1] + b));
const N = 9000; let I = null, ult = null; const radure = Object.entries(E.castelli).map(([k, c]) => { const P = [].concat(...Object.values(c).map(z => coppie(Array.isArray(z) ? z : z.p, 10))), f = fini[Object.keys(E.castelli).indexOf(k)], m = P.length ? [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / P.length) : [(f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2]; return [...m, P.length ? Math.max(...P.map(p => Math.hypot(p[0] - m[0], p[1] - m[1]))) + 22 : 45]; });
const [LONTANI, FITTE] = window.QUALITA ? window.QUALITA.p.chiome : [1, 46];
function alberi(x, y, raggio) { const fosso = acque ? acque.aggiorna(x, y, raggio > 0 && raggio <= 700) : false, nuovo = (LISCIO && matToppa ? infittisciSuolo(x, y) : false) || fosso; raggio *= LONTANI; if (!I) { const g = chiomaGeo(2, 4); g.scale(1.08, 1.35, 1.08); I = new T3.InstancedMesh(g, chiomaMat(), N); I.frustumCulled = false; I.castShadow = true; I.setColorAt(0, new T3.Color(1, 1, 1)); gruppo.add(I); }
  I.visible = raggio > 0; if (!I.visible) return nuovo;
  if (ult && Math.hypot(x - ult[0], y - ult[1]) < raggio * .15 && ult[2] === raggio) return nuovo; ult = [x, y, raggio]; const passo = raggio / FITTE, mt = new T3.Matrix4(), cl = new T3.Color(), i0 = Math.round(x / passo), j0 = Math.round(y / passo); let k = 0;
  for (let j = -FITTE; j <= FITTE; j++) for (let i = -FITTE; i <= FITTE; i++) { if (i * i + j * j > FITTE * FITTE || k >= N) continue; const a = i0 + i, b = j0 + j, c = caso(a, b), px = (a + c) * passo, py = (b + caso(b, a + 9)) * passo; if (inG(citta, px, py) || radure.some(r => Math.abs(px - r[0]) < r[2] && Math.abs(py - r[1]) < r[2] && Math.hypot(px - r[0], py - r[1]) < r[2])) continue; const f = inBosco(px, py); if (!f && caso(a + 5, b) > .035 || occupate.has(chiave(px, py))) continue;
    const s = (f ? 3 + 3.2 * caso(a, b + 3) : 2 + 1.8 * caso(a, b + 3)) * Math.max(1, passo / 15); mt.makeScale(s, s, s); mt.setPosition(px, terra(px, py) - ZERO + s * .8, -py); I.setMatrixAt(k, mt); I.setColorAt(k, cl.set(f ? c < .5 ? '#5d7040' : '#4e6338' : '#84905f').convertSRGBToLinear().multiplyScalar(.78 + .4 * caso(b, a))); k++; }
  I.count = k; window.Fluidita.soloUsate(I); I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; return true; }
/* un rilievo sta in mezzo? (per nascondere i nomi) */
const visibile = (a, b) => { for (let i = 1; i < 60; i++) { const t = i / 60; if (terra(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) > lerp(a[2], b[2], t) + 4) return false; } return true; };
/* un podere tiene sgombro dagli alberi il suo intorno */
const radura = (x, y, r) => { radure.push([x, y, r]); ult = null; };
/* quanto il nastro di campagna sta sopra il suolo in un punto: chi ci passa va posato lì, o ha i piedi coperti */
let celle = null; function sulNastro(x, y) { if (!celle) { celle = new Map(); for (const s of [...Object.values(strade), ...Object.values(vie)]) { const P = infittisci(fuori(s.P), 20); for (let i = 1; i < P.length; i++) { const k = Math.floor((P[i - 1][0] + P[i][0]) / 80) + ',' + Math.floor((P[i - 1][1] + P[i][1]) / 80); (celle.get(k) || celle.set(k, []).get(k)).push([P[i - 1], P[i]]); } } }
  const a = Math.floor(x / 40), b = Math.floor(y / 40); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [p, q] of celle.get((a + i) + ',' + (b + j)) || []) { const dx = q[0] - p[0], dy = q[1] - p[1], t = stringi(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y) < 1.8) return .095; } return 0; }
const api = { sulNastro, get acque() { return acque; }, scavo: (x, y) => acque ? acque.scavo(x, y) : 0, radura, appoggia, viaVicina, stradoni: STRADONI, terra, terra0, quotaVia, centro, tratti, ALVEO, PROF, vie, accendi, coppie, citta, inCitta, quantoBosco: vic, crea, gruppo, strade, gStrade, larghezze, alberi, chiomaGeo, chiomaMat, libero: (x, y) => !inG(citta, x, y) && !occupate.has(chiave(x, y)) && !radure.some(r => Math.hypot(x - r[0], y - r[1]) < r[2]), inBosco, visibile, limiti: terr };
return api;
};
