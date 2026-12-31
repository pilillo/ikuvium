/* Ikuvium · motore del prototipo. Legge DATI (geografia), CRONOLOGIA, MURA, ZONE, CAPITOLI.
   Sistema locale: x est, y nord, in metri; in three.js diventa (x, quota-500, -y). */
window.creaCitta = function (tela) {
'use strict';
const D = window.DATI, T3 = THREE, ZERO = 500, OGGI = 2026;
const TER = window.creaTerritorio(D, ZERO), sm = TER.citta, m = n => n / 10;
const coppie = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([m(a[i]), m(a[i + 1])]); return o; };
const ll = (la, lo) => [(lo - D.origine[1]) * 111320 * Math.cos(D.origine[0] * Math.PI / 180) * 1.0021, (la - D.origine[0]) * 111106];
const caso = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, t) => a + (b - a) * t, stringi = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- terreno ---------- */
const terra = TER.terra; // territorio_motore.js: città e Petroia a 10 m, dintorni a 50 m, orizzonte a 250 m

/* ---------- poligoni ---------- */
const area = P => { let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) s += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return s / 2; };
const ccw = P => area(P) < 0 ? P.slice().reverse() : P;
const centro = P => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; };
function dentro(P, x, y) { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; }
function minRett(P) {
  let best = null;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .8) continue;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let s0 = 1e9, s1 = -1e9, d0 = 1e9, d1 = -1e9;
    for (const p of P) { const s = p[0] * u[0] + p[1] * u[1], d = -p[0] * u[1] + p[1] * u[0]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); d0 = Math.min(d0, d); d1 = Math.max(d1, d); }
    const A = (s1 - s0) * (d1 - d0); if (!best || A < best.A) best = { A, u, s0, s1, d0, d1 };
  }
  let { u, s0, s1, d0, d1 } = best, v = [-u[1], u[0]], L = s1 - s0, W = d1 - d0;
  const s = (s0 + s1) / 2, d = (d0 + d1) / 2, c = [u[0] * s + v[0] * d, u[1] * s + v[1] * d];
  if (W > L) { [u, v] = [v, [-u[0], -u[1]]]; [L, W] = [W, L]; }
  return { c, u, v, L, W };
}
const rett = (c, u, v, L, W) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [c[0] + u[0] * a * L / 2 + v[0] * b * W / 2, c[1] + u[1] * a * L / 2 + v[1] * b * W / 2]);
function taglia(P, c, v, segno) { // semipiano: segno*(p-c)·v >= 0
  const o = [], f = p => segno * ((p[0] - c[0]) * v[0] + (p[1] - c[1]) * v[1]);
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if (fa * fb < 0) { const t = fa / (fa - fb); o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } }
  return o;
}
const v2 = P => P.map(p => new T3.Vector2(p[0], p[1]));

/* ---------- texture disegnate ---------- */
const Q = window.QUALITA.p;
function telaTex(w, h, fn) { const c = document.createElement('canvas'), k = Q.tela; c.width = Math.round(w * k); c.height = Math.round(h * k); const g_ = c.getContext('2d'); g_.scale(c.width / w, c.height / h); fn(g_, w, h); const t = new T3.CanvasTexture(c); t.userData = { rifai() { fn(g_, w, h); t.needsUpdate = true; } }; t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; t.anisotropy = Math.min(4, Q.aniso); return t; }
/* pietra calcarea come quella dei monumenti (tools/blender/ikuvium.py, pietra_img): filari di 20-28 cm, giunti di circa 1 cm, una sola tinta calda con scarti piccoli,
   chiaroscuro per zone e non blocco per blocco. s = pixel per metro */
function muratura(g, W, H, s, k, mattone = .008) { const tinta = (v, d = 0) => `rgb(${212 * v + d | 0},${200 * v | 0},${180 * v - d * .6 | 0})`, j = Math.max(1, s * .009);
  g.fillStyle = tinta(.8); g.fillRect(0, 0, W, H); const R = []; let T = 0; for (let i = 0; T < H - s * .12; i++) { const h = (.2 + .08 * caso(i, k)) * s; R.push(h); T += h; } const f = H / T; let y = 0;
  R.forEach((h0, r) => { const h = h0 * f, da = -caso(r, k + 1) * h; let x = da; for (let i = 0; x < W + da; i++) { const c = caso(r * 31 + i, k); let l = h * (1 + 1.5 * c); if (x + l > W + da - h * .8) l = W + da - x;
      const v = 1 + (caso(i * 7 + r, k + 3) - .5) * .085, d = (caso(i + r * 13, k + 5) - .5) * 7;
      g.fillStyle = caso(i * 3 + r * 17, k + 6) < mattone ? tinta(v * .93, 16) : tinta(v, d);
      for (const o of [0, W, -W]) if (x + o < W && x + o + l > 0) { g.fillRect(x + o + j / 2, y + j / 2, l - j, h - j); } x += l; } y += h; });
  /* macchie larghe e grana fine; ripetute ai bordi perché la trama si accosti senza stacchi */
  for (let i = 0, n = W * H / (s * s) * 2.2; i < n; i++) { const x = caso(i, k + 11) * W, y = caso(i, k + 12) * H, r = (.2 + .7 * caso(i, k + 13)) * s;
    g.fillStyle = caso(i, k + 14) < .5 ? 'rgba(120,98,70,.045)' : 'rgba(255,248,232,.05)'; for (const ox of [0, W, -W]) for (const oy of [0, H, -H]) if (x + ox > -r && x + ox < W + r && y + oy > -r && y + oy < H + r) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * .6, 0, 0, 7); g.fill(); } }
  for (let i = 0, n = W * H / 90; i < n; i++) { g.fillStyle = caso(i, k + 15) < .5 ? 'rgba(90,70,50,.14)' : 'rgba(255,250,238,.14)'; g.fillRect(caso(i, k + 16) * W, caso(i, k + 17) * H, 2, 2); }
}
function vano(g, x, y, w, h, tipo) { // x,y = base al centro
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + (tipo ? w / 2 : 0));
  if (tipo === 1) g.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
  else if (tipo === 2) { g.quadraticCurveTo(x - w / 2, y - h - w * .1, x, y - h - w * .32); g.quadraticCurveTo(x + w / 2, y - h - w * .1, x + w / 2, y - h + w / 2); }
  else g.lineTo(x + w / 2, y - h);
  g.lineTo(x + w / 2, y); g.closePath();
}
const TIPI = { archi: [1, 1, 1, 1, 1, 1, 1, 1], moderno: [3, 3, 3, 3, 3, 3, 3, 3], intonaco: [3, 3, 3, 3, 3, 3, 3, 3], romanico: [1, -1, 1, 1, -1, 1, 0, 1], gotico: [2, 1, 2, 2, 2, -1, 2, 1], torre: [1, -1, -1, 1, -1, -1, 1, -1], rinascimentale: [3, 3, 0, 3, 3, 0, 3, 3], vicolo: [0, -1, 2, -1, -1, 0, -1, 1] };
function calce(g, W, H) { g.fillStyle = '#f0ebe0'; g.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { const x = caso(i, 61) * W, y = caso(i, 62) * H, r = (.02 + .09 * caso(i, 63)) * W; g.fillStyle = caso(i, 64) < .5 ? 'rgba(120,95,60,.018)' : 'rgba(255,255,255,.03)'; g.beginPath(); g.ellipse(x, y, r, r * .5, 0, 0, 7); g.fill(); } }
function finestre(tipi, k) {
  return telaTex(2048, 1024, (g, W, H) => {
    if (k === 28) calce(g, W, H); else muratura(g, W, H, 165, k, k === 23 ? .12 : .008); g.save(); g.scale(2, 2);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const t = tipi[(r * 4 + c) % tipi.length]; if (t < 0) continue;
      const x = c * 256 + 128, y = r * 256 + 196, w = t === 3 ? 74 : 58 + 16 * caso(c, r + k), h = 118, tt = t === 3 ? 0 : t;
      g.fillStyle = '#e0d2bb'; vano(g, x, y + 6, w + 30, h + 20, tt); g.fill(); g.fillRect(x - w / 2 - 20, y + 2, w + 40, 10);
      g.fillStyle = '#2b2520'; vano(g, x, y, w, h, tt); g.fill();
      if (k < 26 && caso(c + 4 * r, k + 9) > .45) { g.fillStyle = '#6b5138'; vano(g, x - w / 4, y, w / 2, h - w * .35, 0); g.fill(); }
      if (t === 3) { g.fillStyle = '#d0c2aa'; g.fillRect(x - 3, y - h, 6, h); g.fillRect(x - w / 2, y - h * .62, w, 6); }
    } g.restore();
  });
}
const texPorte = telaTex(4096, 512, (g, W, H) => {
  muratura(g, W, H, 165, 5); g.save(); g.scale(2, 2);
  // 0 portone, 1 porta del morto + ingresso, 2 bottega, 3 cieco, 4 finestrella, 5 portone ogivale, 6 bottega, 7 cieco
  const p = (c, x, w, h, t, alz = 0) => { const X = c * 256 + x, Y = 256 - alz; g.fillStyle = '#ded0b9'; vano(g, X, Y, w + 34, h + 18, t); g.fill(); g.fillStyle = '#3a2c20'; vano(g, X, Y, w, h, t); g.fill(); g.strokeStyle = '#6d4f34'; g.lineWidth = 4; for (let i = -1; i < 2; i++) { g.beginPath(); g.moveTo(X + i * w / 4, Y); g.lineTo(X + i * w / 4, Y - h * .62); g.stroke(); } };
  p(0, 128, 96, 178, 1); p(1, 76, 80, 176, 2); p(1, 192, 46, 128, 2, 62); p(2, 128, 150, 178, 1); p(5, 128, 92, 176, 2); p(6, 128, 140, 170, 2);
  g.fillStyle = '#d8cab2'; g.fillRect(6 * 256 + 50, 176, 156, 14); g.fillRect(2 * 256 + 44, 180, 168, 14);
  g.fillStyle = '#2b2520'; g.fillRect(4 * 256 + 104, 70, 46, 52); g.restore();
});
const texCoppi = telaTex(256, 256, (g, W, H) => {
  for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) {
    const v = 185 + 70 * caso(c * 9 + r, 2) | 0, x = c * 16, y = r * 32, q = g.createLinearGradient(x, 0, x + 16, 0);
    q.addColorStop(0, `rgb(${v * .55 | 0},${v * .52 | 0},${v * .5 | 0})`); q.addColorStop(.5, `rgb(${v},${v - 6},${v - 12})`); q.addColorStop(1, `rgb(${v * .55 | 0},${v * .52 | 0},${v * .5 | 0})`);
    g.fillStyle = q; g.fillRect(x, y, 16, 32); g.fillStyle = 'rgba(40,20,10,.35)'; g.fillRect(x, y + 29, 16, 3);
  }
});
const texMuro = telaTex(2048, 512, (g, W, H) => muratura(g, W, H, 165, 31, .012));
const texPietra = telaTex(1024, 1024, (g, W, H) => muratura(g, W, H, 170, 11, .008));
const texLegno = telaTex(128, 128, (g, W, H) => { for (let i = 0; i < 16; i++) { const v = 170 + 70 * caso(i, 1) | 0; g.fillStyle = `rgb(${v},${v - 12},${v - 28})`; g.fillRect(i * 8, 0, 7, H); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(i * 8 + 7, 0, 1, H); } });
const mat = o => new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide, ...o });
const M = {
  pietra: mat({ map: texPietra }), porte: mat({ map: texPorte }), tetto: mat({ map: texCoppi }), legno: mat({ map: texLegno }),
  romanico: mat({ map: finestre(TIPI.romanico, 21) }), gotico: mat({ map: finestre(TIPI.gotico, 22) }), torre: mat({ map: finestre(TIPI.torre, 24) }), vicolo: mat({ map: finestre(TIPI.vicolo, 25) }), muro: mat({ map: texMuro }),
  rinascimentale: mat({ map: finestre(TIPI.rinascimentale, 23) }), liscio: mat({})
};
/* la tinta di ogni casa e muro sta nei vertici: il fattore qui porta la pietra alla luminosità di quella dei monumenti, lasciando le differenze fra una casa e l'altra */
const daPietra = m => (m.color.setRGB(1.38, 1.42, 1.5), m);
for (const n of ['pietra', 'porte', 'muro', 'romanico', 'gotico', 'torre', 'vicolo', 'rinascimentale']) daPietra(M[n]);

// materiali che servono solo in alcune epoche: la texture si disegna al primo uso
const mattoni = (g, W, H) => { g.fillStyle = '#c9b8a2'; g.fillRect(0, 0, W, H); for (let i = 0; i < 64; i++) for (let j = -1; j < 16; j++) { const v = 185 + 55 * caso(i * 17 + j, 71) | 0, b = caso(i + j * 9, 72) < .22; g.fillStyle = b ? `rgb(${v},${v - 14},${v - 34})` : `rgb(${v},${v * .85 | 0},${v * .75 | 0})`; g.fillRect((j + (i % 2) / 2) * W / 16 + 1, i * H / 64 + 1, W / 16 - 2, H / 64 - 2); } };
for (const [n, f] of Object.entries({ archi: () => finestre(TIPI.archi, 26), moderno: () => finestre(TIPI.moderno, 27), intonaco: () => finestre(TIPI.intonaco, 28), calce: () => telaTex(512, 512, calce), mattoni: () => telaTex(1024, 1024, mattoni) })) { let m; Object.defineProperty(M, n, { get: () => m || (m = n === 'archi' || n === 'moderno' ? daPietra(mat({ map: f() })) : mat({ map: f() })) }); }

/* ---------- accumulatore di geometrie ---------- */
const colori = {}; const rgb = h => colori[h] || (colori[h] = (c => [c.r, c.g, c.b])(new T3.Color(h).convertSRGBToLinear()));
const tinta = (h, k) => rgb(h).map(v => v * k);
class Kit {
  constructor() { this.g = {}; this.tag = -1; this.forza = null; }
  m(n) { return this.g[n] || (this.g[n] = { p: [], u: [], c: [], t: [] }); }
  tri(n, a, b, c, ua, ub, uc, col) { const g = this.m(n), k = this.forza || col; g.p.push(...a, ...b, ...c); g.u.push(...ua, ...ub, ...uc); g.c.push(...k, ...k, ...k); g.t.push(this.tag); }
  quad(n, a, b, c, d, u, col) { this.tri(n, a, b, c, u[0], u[1], u[2], col); this.tri(n, a, c, d, u[0], u[2], u[3], col); }
  gruppo(mats) {
    const G = new T3.Group();
    for (const n in this.g) { const s = this.g[n]; if (!s.p.length) continue; const b = new T3.BufferGeometry();
      b.setAttribute('position', new T3.Float32BufferAttribute(s.p, 3)); b.setAttribute('uv', new T3.Float32BufferAttribute(s.u, 2)); b.setAttribute('color', new T3.Float32BufferAttribute(s.c, 3)); b.computeVertexNormals();
      const q = new T3.Mesh(b, (mats || M)[n]); q.castShadow = q.receiveShadow = true; q.userData.t = s.t; G.add(q); }
    return G;
  }
}
const P3 = (p, h) => [p[0], h - ZERO, -p[1]];
const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/* parete semplice, uv in metri */
function parete(K, a, b, ba, bb, ta, tb, col, n = 'pietra', sc = 6) { const L = dist(a, b); K.quad(n, P3(a, ba), P3(b, bb), P3(b, tb), P3(a, ta), [[0, ba / sc], [L / sc, bb / sc], [L / sc, tb / sc], [0, ta / sc]], col); }
const lati = P => P.map((a, i) => [a, P[(i + 1) % P.length]]).filter(([a, b]) => dist(a, b) > .05);
function piano(K, P, h, col, n = 'liscio', buchi = [], sc = 6) {
  const c = v2(P), b = buchi.map(v2), tutti = P.concat(...buchi);
  for (const [i, j, k] of T3.ShapeUtils.triangulateShape(c, b)) K.tri(n, P3(tutti[i], h), P3(tutti[j], h), P3(tutti[k], h), tutti[i].map(v => v / sc), tutti[j].map(v => v / sc), tutti[k].map(v => v / sc), col);
}
/* tetto a due falde su qualunque poligono: ritorna la quota del tetto in ogni punto */
function falde(K, P, gronda, col, pend = .36, hmax = 3.4, r = minRett(P), n = 'tetto') {
  const k = Math.min(pend, hmax / (r.W / 2)), d = p => (p[0] - r.c[0]) * r.v[0] + (p[1] - r.c[1]) * r.v[1], alt = p => gronda + k * Math.max(0, r.W / 2 - Math.abs(d(p)));
  for (const s of [1, -1]) { const Q = taglia(P, r.c, r.v, s); if (Q.length < 3) continue;
    for (const [a, b, c] of T3.ShapeUtils.triangulateShape(v2(Q), [])) { const q = [Q[a], Q[b], Q[c]], uv = q.map(p => [(p[0] * r.u[0] + p[1] * r.u[1]) / 3.2, d(p) / 3.2]); K.tri(n, ...q.map(p => P3(p, alt(p) + .06)), ...uv, col); } }
  return { alt, d };
}
function allarga(P, d) { return P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n = (u, v) => { const L = dist(u, v) || 1; return [(v[1] - u[1]) / L, -(v[0] - u[0]) / L]; }, m = n(a, p), q = n(p, b), k = d / Math.max(.55, 1 + m[0] * q[0] + m[1] * q[1]); return [p[0] + (m[0] + q[0]) * k, p[1] + (m[1] + q[1]) * k]; }); }
function timpani(K, P, y0, f, col, n = 'pietra') { // muro tra quota di gronda e tetto
  for (const [a, b] of lati(P)) { const da = f.d(a), db = f.d(b), pt = da * db < 0 ? [a, [lerp(a[0], b[0], da / (da - db)), lerp(a[1], b[1], da / (da - db))], b] : [a, b];
    for (let i = 0; i + 1 < pt.length; i++) if (f.alt(pt[i]) > y0 + .05 || f.alt(pt[i + 1]) > y0 + .05) parete(K, pt[i], pt[i + 1], y0, y0, f.alt(pt[i]), f.alt(pt[i + 1]), col, n); }
}
function scatola(K, c, u, v, L, W, b, t, col, n = 'pietra', tetto = true) { const P = ccw(rett(c, u, v, L, W)); for (const [a, q] of lati(P)) parete(K, a, q, b, b, t, t, col, n); if (tetto) piano(K, P, t, col, n); return P; }
/* apertura applicata su un lato: s = distanza dal vertice a, arco 0 piatto 1 tondo 2 ogivale */
function apertura(K, a, b, s, y, w, h, arco, colF = '#e7dfcd', buio = '#241d18') {
  const L = dist(a, b), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [e[1], -e[0]];
  const forma = (w, h, of, col) => { const q = [[-w / 2, 0], [w / 2, 0]], N = 8, hi = arco ? h - w / 2 : h;
    if (!arco) q.push([w / 2, h], [-w / 2, h]); else for (let i = 0; i <= N; i++) { const t = i / N, g = t * Math.PI; let X = Math.cos(g) * w / 2, Y = Math.sin(g) * w / 2; if (arco === 2) Y *= 1 + .55 * Math.sin(g) ** 3; q.push([X, hi + Y]); }
    const pt = ([x, z]) => P3([a[0] + e[0] * (s + x) + n[0] * of, a[1] + e[1] * (s + x) + n[1] * of], y + z), c = [0, h / 2];
    for (let i = 0; i < q.length; i++) { const r = q[(i + 1) % q.length]; K.tri('liscio', pt(c), pt(q[i]), pt(r), [0, 0], [0, 0], [0, 0], col); } };
  if (colF) forma(w * 1.28 + .2, h + w * .14 + .1, .07, rgb(colF)); forma(w, h, .14, rgb(buio));
}
function merli(K, P, y, col, passo = 2.1) { for (const [a, b] of lati(P)) { const L = dist(a, b), N = Math.max(1, Math.round(L / passo)), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-e[1], e[0]]; for (let i = 0; i < N; i++) { const s = (i + .5) * L / N; scatola(K, [a[0] + e[0] * s + n[0] * .3, a[1] + e[1] * s + n[1] * .3], e, n, L / N * .56, .6, y, y + 1.4, col); } } }
function ponteggio(K, P, alto, basso) {
  const c = rgb('#a5814f'), C = centro(P);
  for (const [a, b] of lati(P)) { const L = dist(a, b); if (L < 2) continue; const e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [e[1], -e[0]], N = Math.max(1, Math.round(L / 3.4)), of = 1.1;
    const g = (s, o = of) => [a[0] + e[0] * s + n[0] * o, a[1] + e[1] * s + n[1] * o];
    for (let i = 0; i <= N; i++) { const p = g(i * L / N); if (terra(...p) > alto - 1.5) continue; scatola(K, p, e, n, .18, .18, Math.max(terra(...p) - .2, basso || 0), alto + 1.6, c, 'legno', false); }
    for (let y = alto - .4; y > Math.max(terra(...g(L / 2)), basso || 0) + 1.2; y -= 2.6) scatola(K, g(L / 2, .75), e, n, L + 1, .9, y, y + .12, c, 'legno'); }
}
function gru(K, c, alto) { const l = rgb('#7d5c36'), u = [.8, .6], v = [-.6, .8], b = terra(...c); scatola(K, c, u, v, .5, .5, b, alto + 7, l, 'legno'); for (let i = 0; i < 9; i++) scatola(K, [c[0] + u[0] * i * 1.1, c[1] + u[1] * i * 1.1], u, v, 1.2, .35, alto + 3.5 + i * .55, alto + 4 + i * .55, l, 'legno'); scatola(K, [c[0] + u[0] * 9.4, c[1] + u[1] * 9.4], u, v, .08, .08, alto - 2, alto + 8, rgb('#d8c8a4'), 'liscio'); }

/* ---------- case comuni ---------- */
const PROVE = { doc: '#3f6fe0', trad: '#e0a312', ipo: '#a9a59c', inv: '#d02a55' };
const pietraR = ['#c6bdab', '#b8b0a0', '#d0c6b2', '#c1b39d'], pietraG = ['#d6cebe', '#cac2b1', '#dcd5c7', '#d2c3a9', '#c5beb1', '#d8c2a8'], intonaco = ['#e3cfa3', '#dcbf96', '#e6d9bd'];
const coppi = ['#b9694a', '#a95e44', '#c47a56', '#9e5a43'], paglia = ['#9a855a', '#8b7650'];
// il catasto registra anche le mura come fabbricati lunghi e sottili: si scartano i poligoni sottili e quelli allineati al tracciato delle mura
const perim = P => lati(P).reduce((t, [a, b]) => t + dist(a, b), 0);
const segM = [].concat(...D.mura.map(t => lati(coppie(t.p)).slice(0, -1)));
const suMura = q => { let m = 1e9; for (const [a, b] of segM) { const dx = b[0] - a[0], dy = b[1] - a[1], t = stringi(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); m = Math.min(m, Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy)); } return m; };
const vuoto = coppie(D.monumenti.piazza); // nel vuoto della piazza il catasto segna solo la scalinata del palazzo
/* passaggi coperti reali (OpenStreetMap). Il lotto che scavalca la via si divide: due ali e, sopra il passaggio, una volta */
const MOD = /Donatore|Porta Romana|Ortacci|Venti Settembre|Via Dante/, monPoli = Object.entries(D.monumenti).filter(([k]) => !/ranghiasci/.test(k)).map(([, p]) => coppie(p)), volte = [];
for (const v of D.volte || []) { const P = coppie(v.p); if (MOD.test(v.n)) continue; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = dist(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (l < 1.5 || monPoli.some(q => dentro(q, ...m) || dentro(q, ...a) && dentro(q, ...b)) || dist(m, [-182, 394]) < 9) continue; volte.push({ a, b, m, l, u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: v.n }); } }
// una via con nome non può passare dentro una casa: dove il lotto la copre si apre un varco, coperto se è breve
{ const lotti = D.case.map(c => coppie(c.p)).map(P => ({ P, x0: Math.min(...P.map(p => p[0])), x1: Math.max(...P.map(p => p[0])), y0: Math.min(...P.map(p => p[1])), y1: Math.max(...P.map(p => p[1])) }));
  for (const st of D.strade) { if (!st.d || !st.n) continue; const P = coppie(st.p); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = dist(a, b); if (l < 1) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.ceil(l); let da = -1; for (let k = 0; k <= n + 1; k++) { const t = Math.min(k, n) * l / n, p = [a[0] + u[0] * t, a[1] + u[1] * t], in_ = k <= n && lotti.some(z => p[0] > z.x0 && p[0] < z.x1 && p[1] > z.y0 && p[1] < z.y1 && dentro(z.P, ...p)) && !monPoli.some(q => dentro(q, ...p)); if (in_ && da < 0) da = t; if (!in_ && da >= 0) { const fine = k > n ? l : t, L = fine - da; if (L > 1.2) { const A = [a[0] + u[0] * (da - .6), a[1] + u[1] * (da - .6)], B = [a[0] + u[0] * (fine + .2), a[1] + u[1] * (fine + .2)], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (!volte.some(v => dist(v.m, m) < v.l / 2 + 2)) volte.push({ a: A, b: B, m, l: L + .8, u, n: st.n, aperta: L > 6 || L < 2.5 }); } da = -1; } } } } }
const LV = 1.55; // mezza larghezza del passaggio
function apriVolte(P) { let pz = [P]; for (const v of volte) { const n = [-v.u[1], v.u[0]], out = []; for (const Q of pz) { const ds = Q.map(p => (p[0] - v.m[0]) * n[0] + (p[1] - v.m[1]) * n[1]), ss = Q.map(p => (p[0] - v.m[0]) * v.u[0] + (p[1] - v.m[1]) * v.u[1]); if (Math.min(...ds) > LV || Math.max(...ds) < -LV || Math.min(...ss) > v.l / 2 || Math.max(...ss) < -v.l / 2 || !Array.from({ length: 9 }, (_, i) => [v.a[0] + (v.b[0] - v.a[0]) * i / 8, v.a[1] + (v.b[1] - v.a[1]) * i / 8]).some(p => dentro(Q, ...p))) { out.push(Q); continue; }
        for (const k of [1, -1]) { const q = taglia(Q, [v.m[0] + n[0] * LV * k, v.m[1] + n[1] * LV * k], n, k); if (q.length > 2 && Math.abs(area(q)) > 9) out.push(q); } } pz = out; } return pz; }
const VIE_GRANDI = /Consoli|Piazza|Baldassini|Repubblica|Cavour|Settembre|Savelli|Garibaldi|Cairoli|Dante|Largo|Mazzatinti|Capitano|Popolo|Porta Romana|San Giuliano/;
const vieP = D.strade.filter(s => s.d).map(s => ({ P: coppie(s.p), g: VIE_GRANDI.test(s.n || ''), gal: /Galeotti|Piccotti|Piccardi|Ranghiasci|Remosetti|Felicchi|Lepre|Formica/.test(s.n || '') }));
/* la via su cui guarda un muro: 0 nessuna, 1 vicolo, 2 via principale */
function affaccio(a, b) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = dist(a, b) || 1, n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; let best = 7.5, k = 0; for (const v of vieP) for (let i = 1; i < v.P.length; i++) { const p = v.P[i - 1], q = v.P[i], dx = q[0] - p[0], dy = q[1] - p[1], w = dx * dx + dy * dy; if (!w) continue; const t = stringi(((m[0] - p[0]) * dx + (m[1] - p[1]) * dy) / w, 0, 1), x = p[0] + dx * t - m[0], y = p[1] + dy * t - m[1], d = Math.hypot(x, y); if (d < best && x * n[0] + y * n[1] > 0) { best = d; k = v.g ? 2 : 1; } } return [k, best]; }
let salti = 0;
const case_ = D.case.filter(c => { const P = coppie(c.p), p = perim(P); if (dentro(vuoto, ...centro(P))) return false; const sp = 2 * Math.abs(area(P)) / p; if (p < 36) return true; if (sp < 3) return false; return sp > 4.5 || P.filter(q => suMura(q) < 5).length < P.length * .7; }).flatMap((c, k) => { // un lotto lungo diventa più case affiancate: facciate da 6 a 10 m, IPOTESI
  const P0 = ccw(coppie(c.p)); if (c.b) { // anche gli isolati con cortile si aprono, se il passaggio non taglia il cortile
    let pz = apriVolte(P0); const cortile = (P, h) => coppie(h).every(p => dentro(P, ...p));
    if (Math.abs(area(P0)) > 2500) pz = pz.flatMap(Q => { const R = minRett(Q), N = Math.round(R.L / 26), o = []; let resto = ccw(Q); for (let i = 1; i < N; i++) for (const sp of [0, 3, -3, 6, -6, 9, -9]) { const s = R.L * (i / N - .5) + sp, q = [R.c[0] + R.u[0] * s, R.c[1] + R.u[1] * s], pr = taglia(resto, q, R.u, -1), al = taglia(resto, q, R.u, 1); if (pr.length < 3 || al.length < 3 || Math.abs(area(pr)) < 150 || Math.abs(area(al)) < 150 || !c.b.every(h => !dentro(resto, ...coppie(h)[0]) || cortile(pr, h) || cortile(al, h))) continue; o.push(pr); resto = al; break; } o.push(resto); return o; });
    return c.b.every(h => pz.some(P => cortile(P, h))) ? pz.map((P, j) => ({ ...c, extra: j > 0, P: ccw(P), b: c.b.filter(h => cortile(P, h)) })) : [{ ...c, P: P0 }]; } return apriVolte(P0).flatMap((P, kk) => { P = ccw(P); k = k * 7 + kk; let r = minRett(P); if (r.L < 12.5) return [{ ...c, P }]; const n = Math.max(2, Math.round(r.L / 8)), o = []; let resto = P, s = -r.L / 2;
  for (let i = 1; i < n; i++) { s = r.L * (i / n - .5) + (caso(k, i) - .5) * 2.2; const q = [r.c[0] + r.u[0] * s, r.c[1] + r.u[1] * s], pz = taglia(resto, q, r.u, -1), al = taglia(resto, q, r.u, 1); if (pz.length < 3 || al.length < 3 || Math.abs(area(pz)) < 22 || Math.abs(area(al)) < 22) continue; o.push(pz); resto = al; } o.push(resto);
  return o.map(P => ({ ...c, P: ccw(P) })); }); }).map((c, i) => {
  // il sorteggio segue il numero d'ordine: i pezzi aggiunti aprendo un cortile ne hanno uno a parte, per non rimescolare le altre case
  const seme = c.extra ? 9000 + i : i - salti; if (c.extra) salti++;
  const P = c.P, A = Math.abs(area(P)), z = ZONE[c.z], h = k => caso(seme + 1, k), C = centro(P), t = P.map(p => terra(...p));
  const n = Math.round(lerp(...z.n, h(1) ** .85)), g = h(2) < .82 ? Math.round(lerp(...z.g, h(3))) : 0, r = h(4) < .16 ? Math.round(lerp(1425, 1480, h(5))) : 0;
  // case-torri: diffuse a San Martino e all'inizio di via dei Consoli
  const torre = A > 22 && A < 85 && minRett(P).L < 11.5 && h(6) < ({ vicus: .34, consoli: .34, castrum: .16, smartino_alto: .12, santandrea: .04 }[c.z] || 0), ab = h(7) < .13 ? 1348 + Math.round(h(8) * 5) : 0;
  return { i, P, af: [], b: (c.b || []).map(b => ccw(coppie(b)).reverse()), A, C, z: c.z, n, g: g && g > n + 25 ? g : 0, r, torre, ab, fineAb: 1372 + Math.round(h(9) * 45), t, tm: t.reduce((a, b) => a + b) / t.length, tM: Math.max(...t), rt: minRett(P),
    pR: A < 38 ? 1 + (h(10) > .5) : 1 + (h(10) > .25), pG: A < 38 ? 2 + (h(11) > .7) : 2 + (h(11) > .3) + (h(11) > .85), h };
});
// il taglio dei passaggi lascia a volte strisce di muro: restano in elenco (il sorteggio delle altre non cambia) ma non si disegnano
for (const c of case_) c.sott = c.rt.L > 8 && c.A / c.rt.L < 2 && !c.b.length;
for (const f of window.FACCIATE || []) { const c = case_.find(c => dentro(c.P, ...f.p)); if (!c) { console.warn('facciata senza casa', f.nome, f.p); continue; } c.F = f; c.torre = !!f.torre; c.ab = 0; if (f.da) { c.n = c.g = f.da; c.r = 0; } if (f.pi && !f.torre) { c.pG = f.pi; c.g = c.g && c.g < 1400 ? c.g : Math.max(c.n + 6, 1318); } }
// nelle foto dei vicoli (Galeotti, Piccardi) le case sono quasi tutte in pietra a vista
const inPietra = c => { if (c.ip === undefined) c.ip = vieP.some(v => v.gal && v.P.some((q, i) => { if (!i) return false; const a = v.P[i - 1], l = dist(a, q) || 1, t = stringi(((c.C[0] - a[0]) * (q[0] - a[0]) + (c.C[1] - a[1]) * (q[1] - a[1])) / l, 0, l); return Math.hypot(a[0] + (q[0] - a[0]) * t / l - c.C[0], a[1] + (q[1] - a[1]) * t / l - c.C[1]) < 14; })); return c.ip; };
const INTONACI = ['#e2c890', '#dfb98c', '#e8dcc0', '#d9a98a', '#e6d3a4'];
/* dopo il 1750: finestre rettangolari con cornice, a volte persiane e intonaco; poche restano medievali. Le quote sono stime */
function moderna(c, s) { const F = c.F, v = c.h(30); s.m = 1; if (F && F.torre) return s; if (s.tx === 'torre') { s.pi = Math.min(5, c.pG + 1); s.st = 'gotico'; } s.to = 0; const f = F ? F.oggi : v < .14 ? '' : v < .56 ? 'cornice' : v < .8 ? 'marrone' : 'verde'; s.tx = f === 'archi' ? 'archi' : undefined; if (s.st === 'romanico' && c.g !== 0) s.st = 'gotico'; if (f && f !== 'archi') { s.tx = 'moderno'; s.fin = 'f_' + f; } s.int = F ? F.int : c.h(31) < .16 && !inPietra(c) ? INTONACI[c.h(32) * 5 | 0] : undefined; if (s.int) { s.tx = 'intonaco'; s.fin = s.fin || 'f_marrone'; } return s; }
function statoCasa(c, y) { if (c.F && c.F.nulla) return null; const s = statoAntico(c, y); if (s && s.st !== 'romanico' && c.F && c.F.tx) s.tx = c.F.tx; return s && y > 1750 ? moderna(c, s) : s; }
function statoAntico(c, y) {
  if (y < c.n - 2) return null;
  const s = { st: 'romanico', pi: c.pR, q: 1 };
  if (y < c.n) s.q = (y - c.n + 3) / 4;
  if (c.torre && y >= Math.max(c.n + 5, 1170) ) { s.st = 'romanico'; s.pi = c.F ? c.F.pi : y < 1352 ? 6 + (c.h(12) > .35) + (c.h(12) > .8) : 5 + (c.h(12) > .6); s.to = c.F ? c.F.piatto ? 3 : 2 : y < 1352 && c.h(13) < .4 ? 1 : 2; s.tx = 'torre'; return s; }
  if (c.g && y >= c.g) { s.st = 'gotico'; s.pi = c.pG; } else if (c.g && y >= c.g - 3) { s.st = 'gotico'; s.pi = c.pG; s.q = Math.max(.45, (y - c.g + 4) / 5); }
  if (c.r && y >= c.r) s.st = 'rinascimentale';
  if (c.ab && y >= c.ab && y < c.fineAb) s.ab = 1;
  return s;
}
/* case comuni ricche in qualità alta (case_alta.js): materiali con rilievo e particolari vicino a chi guarda */
let CA = null;
let vani = []; // {k pezzo, p posizione, y soglia, e direzione del muro, s scala orizzontale, t tinta}
const PORTE = [[['p_tondo', .5, 0]], [['p_ogiva', .297, 0], ['morto', .75, .75]], [['bottega', .5, 0]], [], [['finestrella', .5, 1.62]], [['p_ogiva', .5, 0]], [['bottega', .5, 0]], []];
const PORTE_V = [[['p_ogiva', .5, 0]], [], [['finestrella', .5, 1.7]], [], [['p_tondo', .5, 0]], [], [], [['p_ogiva', .297, 0], ['morto', .75, .75]]]; // nei vicoli: muri quasi ciechi, niente botteghe
const FIN = { 1: 'f_tonda', 2: 'f_ogiva', 3: 'f_quadra', 0: 'f_quadra' };
function casa(K, c, s, certo) {
  K.tag = 0; K.forza = certo ? rgb(PROVE.ipo) : null;
  const sc = s.st === 'romanico' ? pietraR : s.st === 'gotico' ? pietraG : intonaco, k = .86 + .2 * c.h(20), k0 = k, col = s.int ? tinta(s.int, .94 + .1 * c.h(20)) : tinta(c.F && c.F.tinta || (s.m ? pietraG : sc)[c.h(21) * (s.m ? pietraG : sc).length | 0], s.ab ? k * .7 : k);
  let gr = c.tm * .5 + c.tM * .5 + s.pi * 3 + .2 + c.h(22) * 1.7; if (c.F && c.F.alt && s.tx === 'torre') gr = c.tm + c.F.alt; const fatto = s.q >= 1 && !s.ab; if (s.q < 1) gr = c.tm + (gr - c.tm) * s.q;
  const rst = c.h(23) * 8 | 0; let e = 0;
  for (const P of [c.P, ...c.b]) for (const [a, b] of lati(P)) {
    const L = dist(a, b), af = c.af[e] || (c.af[e] = affaccio(a, b)), vic = af[0] < 2, PT = vic ? PORTE_V : PORTE, ta = terra(...a), tb = terra(...b), n = Math.max(1, Math.round(L / 3.1)), q = (rst + e++ * 3) % 8;
    parete(K, a, b, Math.min(ta, tb) - 4.2, Math.min(ta, tb) - 4.2, ta - .1, tb - .1, col);
    if (L < 1.7) { parete(K, a, b, ta - .4, tb - .4, gr, gr, col, s.int ? 'calce' : 'pietra'); continue; }
    const pa = Math.min(ta + 3.1, gr), pb = Math.min(tb + 3.1, gr);
    if (s.int) parete(K, a, b, ta - .15, tb - .15, pa, pb, col, 'calce'); else if (vic) K.quad('muro', P3(a, ta - .15), P3(b, tb - .15), P3(b, pb), P3(a, pa), [[q / 4, ta / 3.1], [q / 4 + L / 12.4, tb / 3.1], [q / 4 + L / 12.4, pb / 3.1], [q / 4, pa / 3.1]], col); else K.quad('porte', P3(a, ta - .15), P3(b, tb - .15), P3(b, pb), P3(a, pa), [[q / 8, 0], [(q + n) / 8, 0], [(q + n) / 8, (pb - tb) / 3.1], [q / 8, (pa - ta) / 3.1]], col);
    if (fatto && vic && af[0] === 1 && af[1] > 2.6 && L > 6.2 && c.h(40 + e) < .3) { // scala esterna in pietra, addossata alla facciata
      const ed = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], no = [ed[1], -ed[0]], s0 = .5 + c.h(41) * (L - 5.8), g0 = Math.min(ta, tb), cg = tinta('#c9bfab', k0); if ([0, 1, 2, 3, 4].every(j => { const x = a[0] + ed[0] * (s0 + j * .9) + no[0] * 1.2, y = a[1] + ed[1] * (s0 + j * .9) + no[1] * 1.2; return !D.strade.some(v => { const P = v.p; for (let k = 2; k < P.length; k += 2) { const ax = m(P[k - 2]), ay = m(P[k - 1]), dx = m(P[k]) - ax, dy = m(P[k + 1]) - ay, z = stringi(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (Math.hypot(ax + dx * z - x, ay + dy * z - y) < 1.5) return true; } return false; }); })) { for (let i = 0; i < 9; i++) { const lun = i < 8 ? .32 : 1.3, s = s0 + i * .32 + (i < 8 ? .16 : .65), p = [a[0] + ed[0] * s + no[0] * .56, a[1] + ed[1] * s + no[1] * .56], g = lerp(ta, tb, s / L); scatola(K, p, ed, no, lun, 1.1, g0 - .8, g + .19 * Math.min(i + 1, 9), cg); } const sp = s0 + 3.2; apertura(K, a, b, sp, lerp(ta, tb, sp / L) + 1.72, .95, 2, 2, '#ddd4c2', '#5a3c26'); } }
    if (gr > Math.min(pa, pb) + .1) { const Rn = Math.max(0, Math.floor((gr - Math.max(pa, pb) - 2.493) / 3.1) + 1), hb = gr - 3.1 * Rn, ha = Math.max(pa, hb), hc = Math.max(pb, hb); // solo file intere di finestre; sotto, muro liscio
      const tx = s.tx || (vic && s.st === 'gotico' ? 'vicolo' : s.st), V = y => (y - gr) / 6.2, cw = L / n, ed = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], in_ = (x, y, k) => vani.push({ k, p: [a[0] + ed[0] * x, a[1] + ed[1] * x], y, e: ed, s: Math.min(1.15, cw / 3.1), t: k0 });
      let basso = 1e9; const cieco = s.m && !af[0]; for (let i = 0; i < n && !cieco; i++) { const j = (q + i) % 8; if (s.m && !(c.F && c.F.portali) && !PT[j].length && cw > 2.6 && !s.int && c.h(70 + e * 9 + i) < .5) in_((i + .5) * cw, lerp(ta, tb, (i + .5) / n) - .1, 'tamponata'); if (pa - ta > 3 && pb - tb > 3) for (const [k, x, z] of c.F && c.F.portali && af[0] ? [[s.m ? 'tamponata' : 'p_ogiva', .5, 0]] : PT[j]) if (k !== 'morto' || cw > 2.9) in_((i + x) * cw, lerp(ta, tb, (i + x) / n) - .15 + z, k);
        for (let R = 0; R < Rn; R++) { const y = gr - R * 3.1 - 2.373, T = TIPI[tx], t = T[((R % 2) * 4 + (q + i) % 4) % T.length]; if (t >= 0) in_((i + .5) * cw, y, s.fin && t === 3 ? s.fin : FIN[t]); basso = Math.min(basso, y); } }
      if (s.m && af[0] === 2 && c.F && c.F.balcone && basso < 1e8 && !cieco) in_(((n >> 1) + .5) * cw, basso, 'balcone');
      if (s.m && af[0] && L > 4.5 && c.h(60 + e) < .4) in_((n > 1 ? n >> 1 : .12) * cw, lerp(ta, tb, .5) + 3.9, 'lampione');
       if (hb > Math.min(pa, pb) + .01) K.quad(s.int ? 'calce' : 'muro', P3(a, pa), P3(b, pb), P3(b, hc), P3(a, ha), [[q / 4, pa / 3.1], [q / 4 + L / 12.4, pb / 3.1], [q / 4 + L / 12.4, hc / 3.1], [q / 4, ha / 3.1]], col);
       if (Rn) K.quad(tx, P3(a, ha), P3(b, hc), P3(b, gr), P3(a, gr), [[q / 4, V(ha)], [(q + n) / 4, V(hc)], [(q + n) / 4, 0], [q / 4, 0]], col); }
  }
  let tettoCA = null;
  if (fatto) {
    const povero = anno < 1600 && s.st === 'romanico' && c.A < 300 && !s.to && c.h(24) < .45, ct = tinta(povero ? paglia[c.h(25) * 2 | 0] : coppi[c.h(25) * 4 | 0], .85 + .3 * c.h(26));
    if (s.to === 1) { piano(K, c.P, gr, col, 'pietra'); merli(K, c.P, gr, col); }
    else if (s.to === 3) { for (const [a, b] of lati(c.P)) parete(K, a, b, gr, gr, gr + .5, gr + .5, col); piano(K, c.P, gr + .5, tinta('#a8a08f', k), 'pietra'); }
    else if (c.b.length) piano(K, c.P, gr, ct, 'tetto', c.b, 3.2);
    else { const d = .5, W = c.rt.W / 2, k = Math.min(povero ? .5 : .34, 3.4 / (W + d)), G = allarga(c.P, d), f = falde(K, G, gr - k * d, ct, k, 1e3, { ...c.rt, W: c.rt.W + 2 * d }, povero ? 'legno' : 'tetto'); timpani(K, c.P, gr, f, col);
      tettoCA = { G, alt: G.map(q => f.alt(q)), coperto: G.map((q, i) => f.d(q) * f.d(G[(i + 1) % G.length]) >= 0), pend: k, povero };
      for (const [a, b] of lati(G)) if (f.d(a) * f.d(b) >= 0) parete(K, a, b, f.alt(a) - .1, f.alt(b) - .1, f.alt(a) + .07, f.alt(b) + .07, rgb('#6d4f35'), 'liscio');
      const h = [c.rt.c[0] + c.rt.u[0] * c.rt.L * (c.h(27) - .5) * .6 + c.rt.v[0] * W * .35, c.rt.c[1] + c.rt.u[1] * c.rt.L * (c.h(27) - .5) * .6 + c.rt.v[1] * W * .35]; if (!povero && dentro(c.P, ...h)) vani.push({ k: 'comignolo', p: h, y: f.alt(h) - .1, e: c.rt.u, s: 1, t: 1 }); }
    vani.push({ k: 'orlo', p: c.C, P: c.P, h: c.h(29), gr, aperto: c.P.map((q, i) => !!(c.af[i] && c.af[i][0])), piani: gr - c.tM > 6.2, intonaco: !!s.int, pietra: inPietra(c) ? '#bfae90' : '#c4b396', ...tettoCA });
  } else if (!s.ab) { K.forza = null; ponteggio(K, c.P, gr); }
  K.forza = null;
}

/* ---------- monumenti ---------- */
const CAST = Object.fromEntries(Object.entries(window.TERRITORIO.castelli.petroia).map(([k, p]) => [k, ccw(coppie(p))]));
/* la cinta di Petroia: un metro di muro verso l'interno, con un solo varco. La porta sta sul lato con il mezzo più vicino a Gubbio, come in tools/blender/castelli.py */
const CINTA_P = lati(CAST.recinto).map(([a, c]) => { const l = dist(a, c); return { a, c, l, m: centro([a, c]), e: [(c[0] - a[0]) / l, (c[1] - a[1]) / l] }; }), PORTA_P = CINTA_P.filter(q => q.l > 9).sort((x, y) => Math.hypot(...x.m) - Math.hypot(...y.m))[0];
const cintaPetroia = (x, y) => Math.abs(x - PORTA_P.m[0]) < 200 && Math.abs(y - PORTA_P.m[1]) < 200 && CINTA_P.some(q => { const s = (x - q.a[0]) * q.e[0] + (y - q.a[1]) * q.e[1], d = (x - q.a[0]) * q.e[1] - (y - q.a[1]) * q.e[0]; return s > -.1 && s < q.l + .1 && d < .1 && d > -1.1 && !(q === PORTA_P && Math.abs(s - q.l / 2) < 1.3); });
const nGon = (c, r, n) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i * 2 * Math.PI / n) * r, c[1] + Math.sin(i * 2 * Math.PI / n) * r]);
function involucro(V, d) { const p = V.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), k = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), meta = q => { const h = []; for (const v of q) { while (h.length > 1 && k(h[h.length - 2], h[h.length - 1], v) <= 0) h.pop(); h.push(v); } h.pop(); return h; }; const h = [...meta(p), ...meta(p.reverse())], c = centro(h); return h.map(v => { const L = dist(v, c) || 1; return [v[0] + (v[0] - c[0]) / L * d, v[1] + (v[1] - c[1]) / L * d]; }); }
function preparaCastello(o) { const C = ll(...o.ll), Z = window.TERRITORIO.castelli[o.id] || {}, giraR = (o.rot || 0) * Math.PI / 180; const dove = z => typeof z === 'string' ? { P: ccw(coppie(Z[z].p)), b: Z[z].b ? ccw(coppie(Z[z].b)) : null } : z.r ? { P: nGon([C[0] + z.c[0], C[1] + z.c[1]], z.r, z.n || 14) } : { P: ccw(rett([C[0] + z.c[0], C[1] + z.c[1]], [Math.cos(giraR), Math.sin(giraR)], [-Math.sin(giraR), Math.cos(giraR)], z.d[0], z.d[1])) };
  const parti = o.parti.map(([tipo, z, h, opz]) => tipo === 'cinta' && z === null ? { tipo, h, ...opz } : { tipo, h, ...dove(z), ...opz }), tutti = [].concat(...parti.filter(p => p.P).map(p => p.P)); for (const p of parti) if (!p.P) p.P = ccw(involucro(tutti, 5)); return { parti, P: ccw(involucro([].concat(...parti.map(p => p.P)), .5)) }; }
const monum = [...CRONOLOGIA, ...window.CASTELLI.map(c => ({ ...c, castello: 1, fasi: c.fasi.map(f => ({ modello: 'castello', stile: 'romanico', prova: 'ipo', ...f })) }))].map(o => {
  if (o.castello) { const q = preparaCastello(o), t = q.P.map(p => terra(...p)); return { ...o, ...q, C: centro(q.P), r: minRett(q.P), min: Math.min(...t), max: Math.max(...t), firma: '', gruppo: null }; }
  let P = o.geo === 'petroia' ? CAST.recinto : o.geo ? ccw(coppie(D.monumenti[o.geo])) : null;
  if (!P) { const r = o.rot * Math.PI / 180, u = [Math.sin(r), Math.cos(r)]; P = ccw(rett(ll(...o.ll), u, [-u[1], u[0]], o.dim[1], o.dim[0])); }
  const t = P.map(p => TER.terra0(...p));
  return { ...o, P, C: centro(P), r: minRett(P), min: Math.min(...t), max: Math.max(...t), firma: '', gruppo: null };
});
const mon = Object.fromEntries(monum.map(o => [o.id, o]));
const LIV = mon.piazza.max + .3;
function faseDi(o, y) { let i = -1; o.fasi.forEach((f, k) => { if (y >= f.da) i = k; }); if (i < 0) return null; const f = o.fasi[i]; if (f.fino && y >= f.fino) return null; const a = f.a || f.da; return { f, i, q: y >= a || !f.da ? 1 : stringi((y - f.da + .6) / (a - f.da + .6), .06, .97) }; }
const versoAz = g => [Math.sin(g * Math.PI / 180), Math.cos(g * Math.PI / 180)];
const latoVerso = (P, d) => lati(P).map(([a, b]) => { const L = dist(a, b); return { a, b, L, s: ((b[1] - a[1]) * d[0] - (b[0] - a[0]) * d[1]) / L }; }).sort((x, y) => y.s - x.s || y.L - x.L)[0];
const colSt = { romanico: '#bfb196', gotico: '#dacdaf', rinascimentale: '#e2cfa8', romano: '#c9bfa9' };
const piuBasso = (o) => o.min - 1;
/* torre-porta col fornice aperto: arco acuto che segue il profilo dei battenti, ghiera a conci, imposte, cantonali, cornice e feritoie */
function portaTorre(K, o, f) {
  const col = rgb(colSt[f.stile]), chiara = tinta(colSt[f.stile], 1.22), scura = tinta(colSt[f.stile], .8), a = o.rot * Math.PI / 180, u = [Math.sin(a), Math.cos(a)], v = [u[1], -u[0]], [W, L] = o.dim, pw = 3.6, m = pw / 2, jw = (W - pw) / 2, g = terra(...o.C), t = o.max + f.h;
  const imposta = g + 2.8, chiave = g + 4.6, arco = x => imposta + (chiave - imposta) * Math.pow(Math.max(0, 1 - Math.abs(x) / m), .6), p = (x, q) => [o.C[0] + v[0] * x + u[0] * q, o.C[1] + v[1] * x + u[1] * q];
  /* una lastra verticale su una faccia (s = ±1), fuori di "of": i quattro angoli come [x, quota] */
  const lastra = (s, of, q, c) => { const P = (s > 0 ? [q[1], q[0], q[3], q[2]] : q).map(([x, y]) => [P3(p(x, s * (L / 2 + of)), y), [x / 6, y / 6]]); K.quad('pietra', P[0][0], P[1][0], P[2][0], P[3][0], P.map(z => z[1]), c);
    /* i fianchi di ciò che sporge (ghiera, stipiti): senza, da sbieco sono lastre staccate dal muro. Nei due versi, perché si vedano da ogni parte */
    if (of) for (let i = 0; i < 4; i++) { const [x0, y0] = q[i], [x1, y1] = q[(i + 1) % 4], F = [P3(p(x0, s * L / 2), y0), P3(p(x1, s * L / 2), y1), P3(p(x1, s * (L / 2 + of)), y1), P3(p(x0, s * (L / 2 + of)), y0)], t_ = [[0, 0], [.2, 0], [.2, .05], [0, .05]]; K.quad('pietra', ...F, t_, c); K.quad('pietra', ...F.slice().reverse(), t_, c); } };
  for (const k of [-1, 1]) scatola(K, p(k * (m + jw / 2), 0), u, v, L, jw, piuBasso(o), t, col);
  const N = 16, X = i => -m + pw * i / N;
  for (let i = 0; i < N; i++) { const x0 = X(i), x1 = X(i + 1), y0 = arco(x0), y1 = arco(x1);
    for (const s of [-1, 1]) lastra(s, 0, [[x0, y0], [x1, y1], [x1, t], [x0, t]], col);
    /* l'intradosso */
    K.quad('pietra', P3(p(x0, -L / 2), y0), P3(p(x0, L / 2), y0), P3(p(x1, L / 2), y1), P3(p(x1, -L / 2), y1), [[0, x0 / 3], [L / 3, x0 / 3], [L / 3, x1 / 3], [0, x1 / 3]], scura);
  }
  piano(K, ccw(rett(o.C, u, v, L, pw + .02)), t, col, 'pietra');
  const fuori = (x, y) => [x * (m + .55) / m, imposta + (y - imposta) * (chiave + .6 - imposta) / (chiave - imposta)];
  for (const s of [-1, 1]) {
    /* la ghiera: conci alternati, con il giunto tra l'uno e l'altro */
    for (let i = 0; i < N; i++) { const x0 = X(i) + .012, x1 = X(i + 1) - .012, y0 = arco(x0), y1 = arco(x1); lastra(s, .09, [[x0, y0], [x1, y1], fuori(x1, y1), fuori(x0, y0)], i % 2 ? chiara : col); }
    /* gli stipiti in conci, lunghi e corti */
    for (let k = 0, y = g - .4; y < imposta - .2; k++, y += .45) for (const l of [-1, 1]) { const x0 = l * m, x1 = l * (m + (k % 2 ? .42 : .68)), q = [Math.min(x0, x1), Math.max(x0, x1)]; lastra(s, .07, [[q[0], y], [q[1], y], [q[1], Math.min(y + .43, imposta - .2)], [q[0], Math.min(y + .43, imposta - .2)]], k % 2 ? col : chiara); }
    for (const l of [-1, 1]) scatola(K, p(l * (m + .28), s * (L / 2 + .08)), u, v, .2, .72, imposta - .2, imposta + .04, chiara);
    /* le feritoie */
    const da = p(s * W / 2, s * L / 2), al = p(-s * W / 2, s * L / 2); if (t - g > 9) for (const d of [-1.3, 1.3]) apertura(K, da, al, W / 2 + d, t - 3.2, .42, 1.5, 2);
  }
  /* cantonali di blocchi squadrati e una cornice sotto il coronamento */
  for (const k of [-1, 1]) for (const s of [-1, 1]) for (let j = 0, y = g - .4; y < t - .5; j++, y += .52) { const lx = j % 2 ? .5 : .95, lq = j % 2 ? .95 : .5; scatola(K, p(k * (W / 2 - lx / 2 + .05), s * (L / 2 - lq / 2 + .05)), u, v, lq, lx, y, y + .48, j % 3 ? chiara : col); }
  scatola(K, o.C, u, v, L + .36, W + .36, t - .5, t - .2, chiara);
  merli(K, ccw(rett(o.C, u, v, L, W)), t, col, 1.8); return { top: t + 1.5 };
}
function torre(K, c, u, v, l, b, t, col, st, tetto = 'cuspide') {
  const P = scatola(K, c, u, v, l, l, b, t, col, 'pietra');
  for (const [a, q] of lati(P)) for (const y of [t - 4.2, t - 9]) if (y > b + 6) apertura(K, a, q, l / 2, y, l * .34, 2.7, st === 'romanico' ? 1 : 2);
  if (tetto === 'cuspide') for (const [a, q] of lati(P)) K.tri('tetto', P3(a, t), P3(q, t), P3(c, t + l * .55), [0, 0], [l / 3, 0], [l / 6, l / 3], rgb('#a95e44')); else merli(K, P, t, col, 1.5);
}
const MODELLI = {
  chiesa(K, o, f) {
    const col = rgb(colSt[f.stile]), d = versoAz(o.fronte || 215), r = o.r, segno = Math.sign(r.u[0] * d[0] + r.u[1] * d[1]) || 1, u = r.u.map(v => v * segno), v = [-u[1], u[0]], L = r.L * .97, W = Math.min(r.W * .95, L * .62);
    const g = Math.max(o.max, terra(r.c[0] + u[0] * L / 2, r.c[1] + u[1] * L / 2)), gr = g + f.h * .82, P = ccw(rett(r.c, u, v, L, W));
    for (const [a, b] of lati(P)) parete(K, a, b, piuBasso(o), piuBasso(o), gr, gr, col);
    const R = { c: r.c, u, v, L, W }, t = falde(K, P, gr, rgb('#a95e44'), .42, 5, R); timpani(K, P, gr, t, col);
    const F = latoVerso(P, u); apertura(K, F.a, F.b, F.L / 2, terra(...centro([F.a, F.b])) + .2, Math.min(3, W * .2), 4.4, f.stile === 'romanico' ? 1 : 2);
    if (f.rosone || f.stile === 'gotico') { const q = 1.5 + W * .05, y = gr - 1.6; for (const [w, cl] of [[q * 2 + 1, '#efe8d8'], [q * 2, '#3c3440']]) { const e = [(F.b[0] - F.a[0]) / F.L, (F.b[1] - F.a[1]) / F.L], n = [e[1], -e[0]], of = cl === '#3c3440' ? .16 : .1, pt = k => { const s = F.L / 2 + Math.cos(k) * w / 2; return P3([F.a[0] + e[0] * s + n[0] * of, F.a[1] + e[1] * s + n[1] * of], y + Math.sin(k) * w / 2); }; for (let i = 0; i < 16; i++) K.tri('liscio', pt(i * Math.PI / 8), pt((i + 1) * Math.PI / 8), pt((i + 8) * Math.PI / 8), [0, 0], [0, 0], [0, 0], rgb(cl)); } }
    for (const [a, b] of lati(P)) { const l = dist(a, b); if (Math.abs(((b[0] - a[0]) * u[0] + (b[1] - a[1]) * u[1]) / l) < .5) continue; const N = Math.max(2, Math.round(l / 6)); for (let i = 0; i < N; i++) { apertura(K, a, b, (i + .5) * l / N, gr - f.h * .52, f.stile === 'romanico' ? .7 : 1.1, f.h * .34, f.stile === 'romanico' ? 1 : 2); if (f.stile === 'gotico' && i) { const e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [e[1], -e[0]], s = i * l / N; scatola(K, [a[0] + e[0] * s + n[0] * .5, a[1] + e[1] * s + n[1] * .5], e, n, .9, 1, piuBasso(o), gr - 1.4, col); } } }
    const na = f.absidi || 1, ra = na > 1 ? W / na / 2 * .94 : W * .27;
    for (let k = 0; k < na; k++) { const off = (k - (na - 1) / 2) * W / na, c = [r.c[0] - u[0] * L / 2 + v[0] * off, r.c[1] - u[1] * L / 2 + v[1] * off], h = gr - (k === (na - 1) / 2 ? 1.5 : 3.5), pt = i => { const a = Math.PI * i / 8; return [c[0] - u[0] * Math.sin(a) * ra + v[0] * Math.cos(a) * ra, c[1] - u[1] * Math.sin(a) * ra + v[1] * Math.cos(a) * ra]; }; for (let i = 0; i < 8; i++) { parete(K, pt(i), pt(i + 1), piuBasso(o), piuBasso(o), h, h, col); K.tri('tetto', P3(pt(i), h), P3(pt(i + 1), h), P3(c, h + 1.8), [0, 0], [.4, 0], [.2, 1], rgb('#a95e44')); } if (na > 1) { const A = pt(3), B = pt(5); apertura(K, B, A, dist(A, B) / 2, h - f.h * .5, .9, f.h * .36, 2); } }
    if (f.camp) torre(K, [r.c[0] - u[0] * (L / 2 - 3) + v[0] * (W / 2 + 1.4), r.c[1] - u[1] * (L / 2 - 3) + v[1] * (W / 2 + 1.4)], u, v, 4.6, piuBasso(o), g + f.camp, col, f.stile);
    return { top: Math.max(gr + 5, f.camp ? g + f.camp + 3 : 0) };
  },
  palazzo(K, o, f) {
    const col = rgb(colSt[f.stile]), P = o.P, gr = (o.min + o.max * 2) / 3 + f.piani * 3.9 + 1;
    for (const [a, b] of lati(P)) { parete(K, a, b, piuBasso(o), piuBasso(o), gr, gr, col); const l = dist(a, b), N = Math.floor(l / 4.2), g = Math.max(terra(...a), terra(...b)); for (let i = 0; i < N; i++) { const s = (i + .5) * l / N; for (let k = 1; k < f.piani; k++) apertura(K, a, b, s, gr - k * 3.9 + .6, 1.15, 2.2, f.stile === 'romanico' ? 1 : f.stile === 'gotico' ? 2 : 0); if (i % 2 === 0) apertura(K, a, b, s, g + .1, 1.9, 2.9, f.stile === 'gotico' ? 2 : 1, '#e7dfcd', '#3a2c20'); } }
    if (f.merli) { piano(K, P, gr, col, 'pietra'); merli(K, P, gr, col); } else { const t = falde(K, P, gr, rgb('#b06a4c'), .32, 4.5); timpani(K, P, gr, t, col); }
    return { top: gr + 4 };
  },
  ducale(K, o, f) { // facciate in mattoni e pietra, cortile porticato
    const P = o.P, gr = (o.min + o.max * 2) / 3 + 14, col = rgb('#d9b48c'), r = o.r, cor = ccw(rett(r.c, r.u, r.v, r.L * .42, r.W * .42)).reverse();
    for (const [a, b] of lati(P)) { parete(K, a, b, piuBasso(o), piuBasso(o), gr, gr, col); const l = dist(a, b), N = Math.floor(l / 4.8); for (let i = 0; i < N; i++) { apertura(K, a, b, (i + .5) * l / N, gr - 4.4, 1.5, 2.8, 0, '#efe9dc'); apertura(K, a, b, (i + .5) * l / N, gr - 9.4, 1.3, 2.4, 0, '#efe9dc'); } }
    for (const [a, b] of lati(cor)) { parete(K, a, b, o.min, o.min, gr, gr, rgb('#c98f68')); const l = dist(a, b), N = Math.max(3, Math.round(l / 3.2)); for (let i = 0; i < N; i++) { apertura(K, a, b, (i + .5) * l / N, gr - 13.6, 2.3, 5, 1, '#efece6'); apertura(K, a, b, (i + .5) * l / N, gr - 5, 1.2, 2.6, 0, '#efece6'); } }
    piano(K, P, gr, rgb('#b06a4c'), 'tetto', [cor], 3.2); return { top: gr + 1 };
  },
  consoli(K, o, f) {
    const col = rgb('#e6dcc3'), d = versoAz(o.fronte), r = o.r, P = ccw(rett(r.c, r.u, r.v, r.L * .98, r.W * .84)), top = LIV + 27, b = piuBasso(o);
    for (const [a, c] of lati(P)) parete(K, a, c, b, b, top, top, col); piano(K, P, top, col, 'pietra');
    // coronamento ad archetti e merli
    const Q = ccw(rett(r.c, r.u, r.v, r.L * .98 + 1.2, r.W * .84 + 1.2)); for (const [a, c] of lati(Q)) { parete(K, a, c, top - 1.2, top - 1.2, top + .8, top + .8, col); const l = dist(a, c), N = Math.round(l / 1.5); for (let i = 0; i < N; i++) apertura(K, a, c, (i + .5) * l / N, top - 1.2, .8, 1.1, 1, null, '#6e6250'); } piano(K, Q, top + .8, col, 'pietra'); merli(K, Q, top + .8, col, 2.2);
    for (const [a, c] of lati(P)) { const l = dist(a, c), e = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], n = [e[1], -e[0]], fr = n[0] * d[0] + n[1] * d[1] > .7;
      const L = l > 26 ? 4 : 3; for (let i = 0; i <= L; i++) { const s = stringi(i * l / L, .8, l - .8); scatola(K, [a[0] + e[0] * s + n[0] * .3, a[1] + e[1] * s + n[1] * .3], e, n, 1.5, .7, b, top - 1.2, col); }
      for (let i = 0; i < L; i++) for (const q of [-1, 1]) apertura(K, a, c, (i + .5) * l / L + q * l / L * .19, top - 8.5, 1.7, 4.2, 1);
      if (!fr) for (let i = 0; i < L; i++) apertura(K, a, c, (i + .5) * l / L, LIV + 9, 1, 2.6, 2);
      if (!fr) for (let i = 0; i < L; i++) if (terra(...centro([a, c])) < LIV - 9) apertura(K, a, c, (i + .5) * l / L, LIV - 9, 2.6, 6, 2);
      if (fr) { apertura(K, a, c, l / 2, LIV + 2.6, 3.1, 6, 1, '#f4eddc'); for (const q of [-1, 1]) apertura(K, a, c, l / 2 + q * l * .23, LIV + 4.4, 1.7, 3.8, 1);
        for (let k = 0; k < 9; k++) { const R = 6.6 - k * .5, N = 12, m = [a[0] + e[0] * l / 2, a[1] + e[1] * l / 2], h = LIV + k * .29, pt = i => { const g = Math.PI * i / N; return [m[0] + e[0] * Math.cos(g) * R + n[0] * Math.sin(g) * R, m[1] + e[1] * Math.cos(g) * R + n[1] * Math.sin(g) * R]; }; for (let i = 0; i < N; i++) { parete(K, pt(i), pt(i + 1), h, h, h + .29, h + .29, col); K.tri('pietra', P3(m, h + .29), P3(pt(i), h + .29), P3(pt(i + 1), h + .29), [0, 0], [1, 0], [1, 1], col); } } }
      if (n[0] * -.75 + n[1] * -.66 > .7 && !fr) { // loggia sul lato a valle
        const W = 4.2, c0 = [a[0] + e[0] * l * .5 + n[0] * W / 2, a[1] + e[1] * l * .5 + n[1] * W / 2], S = scatola(K, c0, e, n, l * .42, W, b, LIV + 7, col); const F = latoVerso(S, n); for (let i = 0; i < 3; i++) { apertura(K, F.a, F.b, (i + .5) * F.L / 3, LIV + 1.2, F.L / 3 * .62, 4.6, 1); apertura(K, F.a, F.b, (i + .5) * F.L / 3, LIV - 9, F.L / 3 * .6, 7, 2); } } }
    if (f.camp) { const F = latoVerso(P, d), e = [(F.b[0] - F.a[0]) / F.L, (F.b[1] - F.a[1]) / F.L], n = [e[1], -e[0]]; torre(K, [F.a[0] + e[0] * 3.4 - n[0] * 3.4, F.a[1] + e[1] * 3.4 - n[1] * 3.4], e, n, 5.6, top, top + 14, col, 'romanico', 'merli'); }
    return { top: top + (f.camp ? 16 : 2.4), corpo: top + .8 };
  },
  pretorio(K, o) { // volutamente interrotto: niente coronamento su un lato, ammorsature a vista
    const col = rgb('#dcc9a4'), top = LIV + 17, b = piuBasso(o), P = o.P;
    for (const [a, c] of lati(P)) { parete(K, a, c, b, b, top, top, col); const l = dist(a, c), N = Math.floor(l / 6.5); for (let i = 0; i < N; i++) { apertura(K, a, c, (i + .5) * l / N, top - 5.6, 1.9, 3.8, 2); apertura(K, a, c, (i + .5) * l / N, top - 11.6, 1.9, 3.6, 2); apertura(K, a, c, (i + .5) * l / N, LIV + .1, 2.2, 3.8, 2, '#e7dfcd', '#3a2c20'); } }
    piano(K, P, top, rgb('#b06a4c'), 'tetto', [], 3.2); const F = latoVerso(P, [.75, -.66]), e = [(F.b[0] - F.a[0]) / F.L, (F.b[1] - F.a[1]) / F.L], n = [e[1], -e[0]]; for (let y = b; y < top - 1; y += 1.6) scatola(K, [F.b[0] + n[0] * .5, F.b[1] + n[1] * .5], e, n, 1.6, 1, y, y + .8, col); return { top: top + .5 };
  },
  piazza(K, o, f) {
    const liv = lerp(o.min, LIV, f.liv), col = rgb(f.archi ? '#d8c9a8' : '#b7a685'); piano(K, o.P, liv, rgb(f.archi ? '#b87a58' : '#b3a07c'), 'pietra');
    for (const [a, b] of lati(o.P)) { const l = dist(a, b), t = Math.min(terra(...a), terra(...b)); if (t > liv) continue; parete(K, a, b, t - 1, t - 1, liv + (f.archi && liv - t > 1.5 ? 1 : 0), liv + (f.archi && liv - t > 1.5 ? 1 : 0), col); const h = liv - t; if (f.archi && h > 5 && l > 9) { const N = Math.max(1, Math.round(l / 11)); for (let i = 0; i < N; i++) apertura(K, a, b, (i + .5) * l / N, t, l / N * .72, h * .82, 1, '#e9dfc8'); } }
    return { top: liv + 1.2 };
  },
  abbazia(K, o, f) { const CORTI = { sfrancesco_c: [[[-148, -168], [-135, -172.2], [-141.3, -188.2], [-153, -184]], [[-163, -196.5], [-143, -204], [-158.5, -243], [-179, -236]]] }; // chiostri: posizione dal catasto
    const col = rgb(colSt[f.stile]), r = o.r, gr = o.max + 6.5; // convento attorno al chiostro, chiesa su un lato
    const corti = (CORTI[o.id] || [rett(r.c, r.u, r.v, r.L * .4, r.W * .34)]).map(q => ccw(q).reverse()); for (const Q of [o.P, ...corti]) for (const [a, b] of lati(Q)) { parete(K, a, b, piuBasso(o), piuBasso(o), gr, gr, col); const l = dist(a, b), N = Math.floor(l / 5); for (let i = 0; i < N; i++) apertura(K, a, b, (i + .5) * l / N, gr - 2.8, .8, 1.7, 1); } piano(K, o.P, gr, rgb('#a95e44'), 'tetto', corti, 3.2); if (f.solo_chiostro) return { top: gr + 1 };
    const W = r.W * .24, c = [r.c[0] + r.v[0] * r.W * .33, r.c[1] + r.v[1] * r.W * .33], P = ccw(rett(c, r.u, r.v, r.L * .78, W)), g2 = o.max + f.h; for (const [a, b] of lati(P)) { parete(K, a, b, piuBasso(o), piuBasso(o), g2, g2, col); const l = dist(a, b); if (l > 20) for (let i = 0; i < 6; i++) apertura(K, a, b, (i + .5) * l / 6, g2 - 3.6, .8, 2.2, 1); } timpani(K, P, g2, falde(K, P, g2, rgb('#a95e44'), .42, 4, { c, u: r.u, v: r.v, L: r.L * .78, W }), col);
    torre(K, [c[0] - r.u[0] * r.L * .36, c[1] - r.u[1] * r.L * .36], r.u, r.v, 5, piuBasso(o), o.max + f.camp, col, 'romanico'); return { top: o.max + f.camp + 3 }; },
  oratorio(K, o) { const P = ccw(rett(o.C, o.r.u, o.r.v, 13, 7)), g = terra(...o.C), col = rgb('#bfb196'); for (const [a, b] of lati(P)) parete(K, a, b, g - 3, g - 3, g + 5, g + 5, col); timpani(K, P, g + 5, falde(K, P, g + 5, rgb('#a95e44'), .45), col); const F = latoVerso(P, o.r.u); apertura(K, F.a, F.b, F.L / 2, g + .2, 1.4, 2.8, 1); return { top: g + 7 }; },
  porta(K, o, f) { if (f.vano) return portaTorre(K, o, f);
    const col = rgb(colSt[f.stile]), r = o.r, W = Math.max(5.5, r.W), L = Math.max(6.5, Math.min(r.L, 12)), g = terra(...o.C), P = ccw(rett(r.c, r.u, r.v, L, W)), t = o.max + f.h; for (const [a, b] of lati(P)) parete(K, a, b, piuBasso(o), piuBasso(o), t, t, col); piano(K, P, t, col, 'pietra'); merli(K, P, t, col, 1.8);
    const R = Math.hypot(...o.C) || 1, F = [latoVerso(P, [o.C[0] / R, o.C[1] / R]), latoVerso(P, [-o.C[0] / R, -o.C[1] / R])]; for (const q of F) { apertura(K, q.a, q.b, q.L / 2, g - .2, Math.min(3.4, q.L * .6), 5, f.stile === 'romanico' ? 1 : 2); if (f.h > 11) apertura(K, q.a, q.b, q.L / 2, t - 4, .9, 1.9, 1); } return { top: t + 1.5 }; },
  teatro(K, o) { const c = [o.C[0] + 9, o.C[1] + 8], g = terra(...c), col = rgb('#c4b9a2'), a0 = Math.PI * 1.25; // cavea a sud-ovest, scena verso la città
    const pt = (R, i, N) => { const a = a0 - Math.PI / 2 + Math.PI * i / N; return [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R]; };
    for (let k = 0; k < 11; k++) for (let i = 0; i < 24; i++) { if (caso(i + 40 * k, 77) < .07 + k * .02) continue; const R = 12 + k * 1.75, h = g + .3 + k * .62, A = pt(R, i, 24), B = pt(R, i + 1, 24), A2 = pt(R + 1.8, i, 24), B2 = pt(R + 1.8, i + 1, 24), cl = tinta('#c4b9a2', .8 + .3 * caso(i, k)); parete(K, B, A, g - 2, g - 2, h, h, cl); K.quad('pietra', P3(A, h), P3(B, h), P3(B2, h), P3(A2, h), [[0, 0], [.6, 0], [.6, .3], [0, .3]], cl); }
    for (let i = 0; i < 24; i++) { const e = caso(i, 5), h = e < .25 ? 2 : 5 + e * 3.5, A = pt(34, i, 24), B = pt(34, i + 1, 24); parete(K, A, B, g - 2, g - 2, g + h, g + h * (.8 + .2 * caso(i, 6)), col); if (h > 5) apertura(K, A, B, dist(A, B) / 2, g, 2.5, 4, 1); }
    const s = [Math.cos(a0 + Math.PI / 2), Math.sin(a0 + Math.PI / 2)], w = [-s[1], s[0]]; for (let i = -4; i < 5; i++) if (caso(i + 9, 8) > .3) scatola(K, [c[0] + s[0] * i * 6 - Math.cos(a0) * 5, c[1] + s[1] * i * 6 - Math.sin(a0) * 5], s, w, 5, 1.5, g - 1, g + 1 + 2.6 * caso(i + 9, 9), col); return { top: g + 9 }; },
  castello(K, o, f) { const cintato = o.parti.some(z => z.tipo === 'cinta'); // parti elencate in cronologia.js: piante reali dove esistono, alzati stimati
    const n = o.fasi.findIndex(q => q.da === f.da), rud = f.rovina, c1 = rgb('#b4ab98'), c2 = rgb('#c2b8a3'); let top = o.max + 5; const alto = p => Math.max(...p.map(q => terra(...q))), basso = p => Math.min(...p.map(q => terra(...q))) - 2.5; o.solidi = [];
    for (const z of o.parti) { if (z.f && !z.f.includes(n)) continue; const P = z.P, g = alto(P), b = basso(P), h = g + (rud && z.tipo !== 'torre' ? Math.min(z.h, 2.4) : rud ? z.h * .7 : z.h);
      if (z.tipo === 'cinta') { const L = lati(P), pr = L.map(([a, c]) => ({ a, l: dist(a, c), m: centro([a, c]) })).filter(q => q.l > 9).sort((p, q) => dist(p.m, [0, 0]) - dist(q.m, [0, 0]))[0];
        for (const [a, c] of L) { const l = dist(a, c); if (l < .5) continue; const e = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], m = [e[1], -e[0]], N = Math.max(1, Math.round(l / 5)), pt = s => [a[0] + e[0] * s, a[1] + e[1] * s], porta = pr && a === pr.a;
          for (let i = 0; i < N; i++) { const s = (i + .5) * l / N; if (porta && Math.abs(s - l / 2) < 3 || rud && caso(i, l) < .35) continue; const p = pt(s), t0 = terra(...pt(i * l / N)), t1 = terra(...pt((i + 1) * l / N)); scatola(K, [p[0] - m[0] * .5, p[1] - m[1] * .5], e, m, l / N + .1, 1, Math.min(t0, t1) - 2, Math.max(t0, t1) + (rud ? .6 + 2.6 * caso(i + 3, l) : z.h), c1); }
          if (porta && !rud) { const p = pt(l / 2), t = terra(...p), q = [p[0] - m[0], p[1] - m[1]]; for (const k of [-1, 1]) scatola(K, [q[0] + e[0] * k * 2.7, q[1] + e[1] * k * 2.7], e, m, 2, 2.8, t - 2, t + z.h + 2, c1); scatola(K, q, e, m, 3.5, 2.8, t + 3.9, t + z.h + 2, c1); merli(K, ccw(rett(q, e, m, 7.4, 2.8)), t + z.h + 2, c1, 1.7); } }
        top = Math.max(top, h + 2); continue; }
      o.solidi.push(z); const torre_ = z.tipo === 'torre', col = torre_ ? c1 : c2, Q = z.b ? z.b.slice().reverse() : null;
      for (const [a, c] of [...lati(P), ...(Q ? lati(Q) : [])]) { const l = dist(a, c); if (l < .3) continue; parete(K, a, c, b, b, h, h, col); if (rud || l < 2.6) continue;
        if (torre_) { if (l > 3) { apertura(K, a, c, l / 2, h - 4.6, .9, 2, 1); if (z.h > 14) apertura(K, a, c, l / 2, h - 10, .4, 1.4, 0); } }
        else { const N = Math.max(1, Math.floor(l / 5)); for (let i = 0; i < N; i++) for (let y = h - 2.9; y > g + 2.4; y -= 3.3) apertura(K, a, c, (i + .5) * l / N, y, .75, 1.35, 1); if (cintato && l > 7) apertura(K, a, c, l * .4, terra(lerp(a[0], c[0], .4), lerp(a[1], c[1], .4)), 1.7, 2.6, 1); } }
      if (rud) piano(K, P, h, rgb('#8b8a62'), 'liscio', Q ? [Q] : []); else if (torre_ && !z.tetto) { piano(K, P, h, col, 'pietra'); merli(K, P, h, col, 1.6); } else if (z.merli) { piano(K, P, h, col, 'pietra', Q ? [Q] : []); merli(K, P, h, col, 1.9); }
      else if (Q || z.piatto) piano(K, P, h, rgb('#a5644a'), 'tetto', Q ? [Q] : [], 3.2); else timpani(K, P, h, falde(K, P, h, rgb('#a5644a'), .3, 3.2), col);
      top = Math.max(top, h + (torre_ ? 1.6 : 3)); }
    /* senza cinta l'ingresso è uno solo, nello stesso punto del modello di Blender e degli assedi */
    const q = !cintato && !rud && window.portaleCastello(o.parti, o.id); if (q) apertura(K, q.a, q.c, q.u, terra(q.x, q.y), 1.7, 2.6, 1);
    return { top }; },
  petroia(K, o) { // pianta reale (OSM); altezze stimate da una foto aerea, coronamenti e porta ipotetici
    const col = rgb('#b9ab90'), col2 = rgb('#c4b595'), alto = p => Math.max(...p.map(q => terra(...q))), basso = p => Math.min(...p.map(q => terra(...q))) - 2, tS = CAST.torre, gT = alto(tS), top = gT + 21;
    const edificio = (k, h, pend) => { const p = CAST[k], g = alto(p) + h, b = basso(p); for (const [a, c] of lati(p)) { parete(K, a, c, b, b, g, g, col2); const l = dist(a, c), N = Math.floor(l / 5.5); for (let i = 0; i < N; i++) { apertura(K, a, c, (i + .5) * l / N, g - 2.9, .75, 1.3, 1); if (h > 8 && i % 2) apertura(K, a, c, (i + .5) * l / N, g - 6.2, .5, 1.1, 1); } } timpani(K, p, g, falde(K, p, g, rgb('#a95e44'), pend, 3.2), col2); };
    edificio('palazzo', 9, .3); edificio('ala', 7.5, .3); edificio('casa', 6.5, .32); edificio('casetta', 4.5, .32); edificio('corpo', 6, .32);
    for (const [a, c] of lati(tS)) { parete(K, a, c, basso(tS), basso(tS), top, top, col); apertura(K, a, c, dist(a, c) / 2, top - 5, .9, 2, 1); apertura(K, a, c, dist(a, c) / 2, gT + 8, .35, 1.4, 0); } piano(K, tS, top, col, 'pietra'); merli(K, tS, top, col, 1.6);
    // cinta: muro a gradoni che segue il terreno; la porta guarda verso Gubbio, come nel modello in alta
    const L = lati(o.P), pr = PORTA_P;
    for (const [a, c] of L) { const l = dist(a, c), e = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], n = [e[1], -e[0]], N = Math.max(1, Math.round(l / 5)), pt = s => [a[0] + e[0] * s, a[1] + e[1] * s], porta = pr && a === pr.a;
      for (let i = 0; i < N; i++) { const s = (i + .5) * l / N; if (porta && Math.abs(s - l / 2) < 2.6) continue; const m = pt(s), g = Math.max(terra(...pt(i * l / N)), terra(...pt((i + 1) * l / N))); scatola(K, [m[0] - n[0] * .5, m[1] - n[1] * .5], e, n, l / N + .1, 1, Math.min(terra(...pt(i * l / N)), terra(...pt((i + 1) * l / N))) - 2, g + 5, tinta('#b9ab90', .92 + .12 * caso(i, l))); }
      if (porta) { const m = pt(l / 2), g = terra(...m), c0 = [m[0] - n[0], m[1] - n[1]]; for (const q of [-1, 1]) scatola(K, [c0[0] + e[0] * q * 2.9, c0[1] + e[1] * q * 2.9], e, n, 2.2, 3, g - 2, g + 7.5, col); scatola(K, c0, e, n, 3.7, 3, g + 4.2, g + 7.5, col); merli(K, ccw(rett(c0, e, n, 8, 3)), g + 7.5, col, 1.7); } }
    return { top: top + 1.5 }; },
  mausoleo(K, o) { const g = terra(...o.C), col = rgb('#b9ae99'); let h = g - 1; for (const [l, t] of [[9.5, 4], [7.5, 8], [5, 10]]) { const P = Array.from({ length: 18 }, (_, i) => [o.C[0] + Math.cos(i * Math.PI / 9) * l / 2, o.C[1] + Math.sin(i * Math.PI / 9) * l / 2]); P.forEach((a, i) => parete(K, a, P[(i + 1) % 18], h, h, g + t, g + t, col)); piano(K, P, g + t, col, 'pietra'); h = g + t - .01; } return { top: g + 10 }; },
  capanna(K, o) { if (mioPodere(o, 'capanna')) return { top: o.max + 6 }; const g = o.max, col = rgb('#a58f6d'), t = g + 1.9; for (const [a, b] of lati(o.P)) parete(K, a, b, o.min - .5, o.min - .5, t, t, col, 'legno', 2); timpani(K, o.P, t, falde(K, o.P, t, rgb('#b39a62'), 1.05, 4, o.r, 'legno'), col, 'legno'); const F = latoVerso(o.P, [.7, .7]); apertura(K, F.a, F.b, F.L / 2, g, 1.2, 1.8, 0, null); recinto(K, o); return { top: g + 6 }; },
  casa(K, o, f, gr = 0) { if (!gr && mioPodere(o, 'casa')) return { top: o.max + 8.5 }; const col = rgb('#c3b698'), g = o.max, t = g + 6 + gr; for (const [a, b] of lati(o.P)) { parete(K, a, b, o.min - .6, o.min - .6, t, t, col); const l = dist(a, b); for (let i = 0; i < Math.floor(l / 3.3); i++) { apertura(K, a, b, (i + .5) * l / Math.floor(l / 3.3), g + 3.4 + gr, .8, 1.3, 1); if (!i) apertura(K, a, b, l * .3, g, 1.3, 2.2, 1); } } timpani(K, o.P, t, falde(K, o.P, t, rgb('#a95e44')), col); recinto(K, o); return { top: t + 2.5 }; },
  colonica(K, o, f) { if (mioPodere(o, 'colonica')) return { top: o.max + 14 }; const r = o.r, c = [r.c[0] + r.u[0] * 9, r.c[1] + r.u[1] * 9]; MODELLI.casa(K, o, f, .6); const w = rgb('#d8c59f'), g = o.max, P = ccw(rett(c, r.u, r.v, 8, 9)); for (const [a, b] of lati(P)) { parete(K, a, b, g - 1.5, g - 1.5, g + 4, g + 4, w); apertura(K, a, b, dist(a, b) / 2, g, 3, 3, 1); } timpani(K, P, g + 4, falde(K, P, g + 4, rgb('#b9694a')), w); torre(K, [r.c[0] - r.u[0] * 2, r.c[1] - r.u[1] * 2], r.u, r.v, 3.8, g + 5, g + 11.5, w, 'romanico'); return { top: g + 14 }; }
};
/* dove sta l'ingresso di un castello senza cinta: la regola di tools/blender/castelli.py (lato libero più lungo del primo corpo).
   La usano il modello qui sopra e gli assedi (gioco/spedizione.js). Passo = quello delle finestre in castelli.py. */
window.portaleCastello = (parti, id) => {
  const passo = { vallingegno: 5.5, carbonana: 4.2, castiglione: 3.8, magrano: 4.2, baccaresca: 3.6, branca: 3.6 }[id] || 4.5, corpo = parti.find(z => z.tipo === 'corpo'); if (!corpo) return null;
  const O = corpo.P, giro = O.reduce((s, a, i) => { const b = O[(i + 1) % O.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1;
  const dentro_ = (P, x, y) => { let c = false; P.forEach((a, i) => { const b = P[(i + P.length - 1) % P.length]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
  let m = null;
  O.forEach((a, i) => { const c = O[(i + 1) % O.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); if (l <= 3.2 || m && l <= m.l) return; const e = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], n = [e[1] * giro, -e[0] * giro];
    if (!parti.some(z => z !== corpo && z.tipo !== 'cinta' && dentro_(z.P, (a[0] + c[0]) / 2 + n[0] * .6, (a[1] + c[1]) / 2 + n[1] * .6))) m = { a, c, l, e, n }; });
  if (!m) return null;
  const k = Math.floor(m.l / passo), t = k % 2 === 0 ? .5 : .5 + .5 / Math.max(1, k), v = giro > 0 ? t : 1 - t, u = m.l * v;
  return { a: m.a, c: m.c, u, x: m.a[0] + m.e[0] * u, y: m.a[1] + m.e[1] * u, nx: m.n[0], ny: m.n[1] };
};
function recinto(K, o) { const P = ccw(rett(o.C, o.r.u, o.r.v, 38, 30)), c = rgb('#8d704a'); for (const [a, b] of lati(P)) { const L = dist(a, b), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let s = 0; s < L; s += 2.4) { const p = [a[0] + e[0] * s, a[1] + e[1] * s], q = terra(...p); scatola(K, p, e, [-e[1], e[0]], .12, .12, q - .2, q + 1.1, c, 'legno'); if (Math.abs(s - L / 2) > 3) scatola(K, [p[0] + e[0] * 1.2, p[1] + e[1] * 1.2], e, [-e[1], e[0]], 2.4, .07, q + .7, q + .85, c, 'legno'); } }
  for (let i = 0; i < 3; i++) { const p = [o.C[0] - o.r.v[0] * (8 + i * 3) + o.r.u[0] * (i * 4 - 8), o.C[1] - o.r.v[1] * (8 + i * 3) + o.r.u[1] * (i * 4 - 8)], q = terra(...p), N = 9; for (let k = 0; k < N; k++) { const f = j => [p[0] + Math.cos(j * 6.283 / N) * 1.5, p[1] + Math.sin(j * 6.283 / N) * 1.5]; K.tri('legno', P3(f(k), q - .1), P3(f(k + 1), q - .1), P3(p, q + 3), [0, 0], [.4, 0], [.2, 1], rgb('#d0ae5c')); } } }

/* ---------- modelli fatti in Blender (tools/blender) ----------
   Si caricano dopo l'avvio; finché non sono pronti vale il modello procedurale. */
const GLB = {}, MAPPE = {};
const leggi = id => new Promise(ok => {
  window.QUALITA.carica(id).then(async d => { if (!d) { console.error('manca il modello ' + id); return ok(); } const b = atob(d.gz || d.glb), z = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) z[i] = b.charCodeAt(i); const a = d.gz ? new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : z;
    new T3.GLTFLoader().parse(a.buffer, '', g => { const q = new T3.Box3().setFromObject(g.scene); g.scene.traverse(o => { if (o.isMesh && o.material.map) { const n = o.material.name.split('.')[0]; if (!MAPPE[n]) { MAPPE[n] = window.QUALITA.riduci(o.material.map); MAPPE[n].anisotropy = Q.aniso; } } });
      const P = d.piante || [], cop = new Set(); P.forEach(a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); const m = centro(p), z = p.map(v => { const l = dist(v, m) || 1, k = Math.max(0, 1 - 1.3 / l); return [m[0] + (v[0] - m[0]) * k, m[1] + (v[1] - m[1]) * k]; }); /* i vicini a muro toccano solo la gronda: restano */ case_.forEach(c => { if (dentro(z, ...c.C) || c.P.filter(v => dentro(z, ...v)).length > c.P.length / 2) cop.add(c.i); }); });
      GLB[id] = { scena: g.scene, centro: d.centro, q0: id === 'consoli' ? LIV : d.q0, top: q.max.y, copre: cop }; ok(); }, e => { console.error('modello ' + id, e); ok(); }); });
  });
function copiaGLB(id, nascosti, piani, col) {
  const { scena, centro, q0 } = GLB[id], g = scena.clone(true), mm = new Map(); g.position.set(centro[0], q0 - ZERO, -centro[1]);
  for (const n of nascosti) { const o = g.getObjectByName(n); if (o) o.parent.remove(o); }
  g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; o.userData.glb = 1; let m = mm.get(o.material); if (!m) { m = o.material.clone(); m.side = T3.DoubleSide; m.aoMapIntensity = 1; m.map = m.map || MAPPE[m.name.split('.')[0]] || null; if (piani) { m.clippingPlanes = piani; m.clipShadows = true; } if (col) { m.color.setRGB(...col); } mm.set(o.material, m); } o.material = m; });
  return g;
}
/* testa del muro in cantiere: spessore a vista, tavolato interno */
function testaMuro(K, P, q, sp) { const r = minRett(P), I = ccw(rett(r.c, r.u, r.v, r.L - sp * 2, r.W - sp * 2)); for (const c of [rgb('#cbbd9d')]) piano(K, P, q, c, 'pietra', [I.slice().reverse()]); for (const [a, b] of lati(I)) parete(K, b, a, q - 3.4, q - 3.4, q, q, rgb('#a8997c')); piano(K, I, q - 3.4, rgb('#96754a'), 'legno', [], 3); }

/* in alta il podere di famiglia lo disegna poderi.js, con gli stessi pezzi ricchi delle case della piana */
function mioPodere(o, eta) { return o.id === 'podere' && !!poderi && poderi.mio(o.C, o.r.u, eta); }

/* ---------- mura ---------- */
const tratti = D.mura.map(t => ({ f: t.f, v: t.v, p: coppie(t.p) }));
/* recinto attorno a San Giovanni (descrizione di Micalizzi) e chiusura del vicus: tracciati IPOTETICI, fatti passare fra gli isolati. In senso orario: i merli guardano fuori */
tratti.push({ f: 'castrum', v: 0, p: [[-103.8,51.8],[-98.5,60.1],[-85.9,75.7],[-68.6,88.3],[-62.4,90.7],[-42.4,92.7],[-34.5,85.8],[-29.0,77.6],[-4.8,53.9],[2.6,41.0],[16.0,26.0],[76.0,-18.3],[89.8,-24.7],[95.9,-29.0],[93.5,-41.4],[88.2,-50.7],[74.9,-65.7],[51.4,-103.9],[28.5,-130.4],[20.2,-136.4],[9.2,-142.9],[-2.4,-138.3],[-28.5,-120.9],[-46.1,-98.9],[-57.8,-64.4],[-65.7,-51.2],[-69.0,-36.4],[-72.5,-27.1],[-76.1,-6.8],[-87.0,21.4],[-100.8,43.1],[-103.8,51.8]] });
tratti.push({ f: 'chiusura', v: 0, p: [[-181,387],[-168.4,378],[-158.5,372.5],[-154.2,362],[-152.3,347],[-153.8,339.5],[-155.8,309.7],[-162.8,280.2],[-170.5,257],[-179.8,230],[-187.2,215.9],[-188.4,211],[-189.6,201],[-189.3,194],[-188.3,187],[-200.3,180.4],[-204.7,176.7],[-235.4,167.1],[-262.0,168.0],[-305.0,176.0],[-312.3,182.7],[-325.4,190.4],[-329.5,194.3],[-339.4,218.2],[-338.5,224.0],[-350.0,252.0],[-365.0,296.0],[-352,306]] }); // verso il Camignano sta sul ciglio della sponda
const giro = [].concat(...D.mura.map(t => coppie(t.p)));
function statoMura(f, y) { const q = MURA[f]; if (q.demolizione && y >= q.demolizione[0]) return y >= q.demolizione[1] ? 0 : 1 - (y - q.demolizione[0] + 1) / (q.demolizione[1] - q.demolizione[0] + 1); return y >= q.a ? 1 : y < q.da ? 0 : (y - q.da + 1) / (q.a - q.da + 1); }
const varchi = monum.filter(o => o.fasi[0].modello === 'porta');
/* le mura fermano chi va a piedi o a cavallo: indice dei pezzi disegnati nell'anno corrente, a celle di 10 m */
const muri = new Map(); let porteCinta = [], postierle = [];
/* la palizzata col fossato fra i due recinti (palizzata.js): si costruisce alla prima volta che serve */
let palizzata_ = null; const palizzata = () => window.Palizzata && (palizzata_ || (palizzata_ = window.Palizzata.crea({ T3, S, ZERO, quota: (x, y) => quota(x, y), acque: TER.tratti })));
const nelMuro = (x, y) => !!window.Palizzata && window.Palizzata.ostacolo(x, y) || (muri.get(Math.floor(x / 10) + ',' + Math.floor(y / 10)) || []).some(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = stringi(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < .95; });
const sulVarco = (o, x, y) => Math.hypot(o.C[0] - x, o.C[1] - y) < (o.mezza || 3) + .7 || !!o.P && dentro(o.P, x, y);
const sbarrata = (x, y) => porteCinta.some(o => o.chiusa && sulVarco(o, x, y));
/* la cinta si disegna come una linea continua: angoli uniti, testate chiuse, muro che entra nelle porte */
const pulisci = P => { const o = P.filter((q, i) => !i || i === P.length - 1 || dist(q, P[i - 1]) > 1.2); for (let i = 1; i < o.length - 1; i++) { const a = o[i - 1], b = o[i], c = o[i + 1], l1 = dist(a, b), l2 = dist(b, c), cs = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (l1 * l2 || 1); if (cs < -.4 && Math.min(l1, l2) < 6 || Math.min(l1, l2) < .3) { o.splice(i, 1); i = Math.max(0, i - 2); } } return o; }; // il riallineamento al catasto lascia punte che tornano indietro
const vicinoSeg = (c, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = stringi(((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a[0] + dx * t - c[0], a[1] + dy * t - c[1]); };
function nellaPorta(P, C) { let best = 9, k = 0; for (let i = 1; i < P.length; i++) { const d = vicinoSeg(C, P[i - 1], P[i]); if (d < best) { best = d; k = i; } } if (!k) return P; // il tracciato passa accanto alla porta: lo si porta dentro
  let a = k - 1, b = k; while (a >= 0 && dist(P[a], C) < 7) a--; while (b < P.length && dist(P[b], C) < 7) b++; return [...P.slice(0, a + 1), C, ...P.slice(b)]; }
/* oggi le strade attraversano le mura anche dove non c'è una porta; nel passato si esce solo dalle porte esistite */
function incroci(su, y) { const vie = [...vieAl(y).filter(s => s.d), ...Object.values(TER.vie), ...Object.values(TER.strade || {})].map(s => s.P), o = [];
  for (const { s, P: t, t: tr } of su) if (s) for (const P of tr.f === 'castrum' || tr.f === 'chiusura' ? [] : vie) for (let i = 1; i < P.length; i++) for (let j = 1; j < t.length; j++) { const a = P[i - 1], r = [P[i][0] - a[0], P[i][1] - a[1]], c = t[j - 1], q = [t[j][0] - c[0], t[j][1] - c[1]], z = r[0] * q[1] - r[1] * q[0]; if (!z) continue; const u = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / z, v = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / z; if (u >= 0 && u <= 1 && v >= 0 && v <= 1) o.push([a[0] + r[0] * u, a[1] + r[1] * u]); }
  return o; }
/* gli assi delle mura in piedi nell'anno, portati nelle porte come li disegna muraK */
const assiMura = y => { const porte = varchi.filter(o => o.stato); return tratti.filter(t => statoMura(t.f, y) > 0).map(t => porte.reduce((P, o) => nellaPorta(P, o.C), pulisci(t.p))); };
/* la casa sta sotto il muro o sotto una porta? */
function sottoMura(c, assi) { const xs = c.P.map(p => p[0]), ys = c.P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const dentro_ = p => dentro(c.P, ...p) && c.P.every((a, i) => vicinoSeg(p, a, c.P[(i + 1) % c.P.length]) > .2);
  if (assi.some(P => P.some((b, i) => { if (!i) return false; const a = P[i - 1]; if (Math.max(a[0], b[0]) < x0 || Math.min(a[0], b[0]) > x1 || Math.max(a[1], b[1]) < y0 || Math.min(a[1], b[1]) > y1) return false; const n = Math.ceil(dist(a, b) / .4) || 1; for (let k = 0; k <= n; k++) if (dentro_([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)])) return true; return false; }))) return true;
  return varchi.some(o => o.stato && o.P && (c.P.some(p => dentro(o.P, ...p)) || o.P.some(p => dentro_(p)) || dentro_(o.C))); }
/* sul fosso la cima resta in piano da una sponda all’altra, merli compresi: h0, h1 sono la quota da cui si misura l’altezza,
   g0, g1 il suolo fino a cui scende il muro. Vale solo dove il muro attraversa l’acqua, non dove la costeggia */
function pareggiaSullAcqua(pezzi, chiave) {
  const acqua = TER.tratti.flatMap(t => t.P.slice(1).map((b, i) => [t.P[i], b, t.w])), mezzo = z => [(z.p0[0] + z.p1[0]) / 2, (z.p0[1] + z.p1[1]) / 2], capo = new Map();
  for (const z of pezzi) { z.h0 = z.g0 = terra(...z.p0); z.h1 = z.g1 = terra(...z.p1); for (const p of [z.p0, z.p1]) { const k = chiave(p); (capo.get(k) || capo.set(k, []).get(k)).push(z); } }
  const incrocio = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], q = r[0] * s[1] - r[1] * s[0]; if (!q) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / q, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / q; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null; };
  let zone = [];
  for (const z of pezzi) for (const [c, d] of acqua) { if (Math.abs(c[0] - z.p0[0]) > 12 || Math.abs(c[1] - z.p0[1]) > 12) continue; const x = incrocio(z.p0, z.p1, c, d); if (!x) continue;
    const zona = new Set([z]); zona.x = x; zona.e = z.e; for (const q of zona) for (const p of [q.p0, q.p1]) for (const v of capo.get(chiave(p))) if (!zona.has(v) && dist(mezzo(v), x) < 14 && acqua.some(([a, b, w]) => vicinoSeg(mezzo(v), a, b) < w + 5.5)) zona.add(v);
    for (const altra of zone.filter(o => [...zona].some(q => o.has(q)))) { for (const q of altra) zona.add(q); zona.x = altra.x; zona.e = altra.e; zone = zone.filter(o => o !== altra); } zone.push(zona); }
  /* il livello è quello della sponda più bassa: dove l’altra sale col colle, il muro torna a seguirla */
  for (const zona of zone) { const sponda = k => Math.max(-1e9, ...[...zona].filter(z => { const m = mezzo(z); return ((m[0] - zona.x[0]) * zona.e[0] + (m[1] - zona.x[1]) * zona.e[1]) * k > 0; }).flatMap(z => [z.g0, z.g1])), a = sponda(-1), b = sponda(1), su = Math.min(a > -1e9 ? a : b, b > -1e9 ? b : a);
    for (const z of zona) { const m = terra(...mezzo(z)); z.h0 = Math.max(su, z.g0); z.h1 = Math.max(su, z.g1); z.g0 = Math.min(z.g0, m); z.g1 = Math.min(z.g1, m); } }
}
function muraK(K, y, certo) {
  const ingombri = [...monum.filter(o => o.stato && o.P && !o.castello && !/porta|piazza|teatro/.test(o.stato.f.modello)), ...(y === OGGI ? vive : [])];
  const porte = varchi.filter(o => o.stato), su = tratti.map(t => ({ t, s: statoMura(t.f, y), P: porte.reduce((P, o) => nellaPorta(P, o.C), pulisci(t.p)) }));
  const mezza = (o, e) => o.P && o.P.length ? Math.max(2.6, Math.max(...o.P.map(q => Math.abs((q[0] - o.C[0]) * e[0] + (q[1] - o.C[1]) * e[1]))) - 1.2) : 3; // il muro entra nel fianco della torre senza arrivare al fornice
  const tagli = (y === OGGI ? incroci(su, y) : []).filter(q => !porte.some(o => dist(o.C, q) < 10)), pezzi = [], capi = new Map(), W = 1.7, chiave = q => Math.round(q[0] * 5) + ',' + Math.round(q[1] * 5);
  const dirDi = (a, b) => { const l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const archi = [], posterle = [];
  su.forEach(({ t, s, P }, it) => { if (!s) return; const H = (t.f === 'castrum' ? 5.5 : 7.5) * s; let tot = 0; const lun = P.slice(1).reduce((a, q, i) => a + dist(P[i], q), 0);
    const vicini = (q, fine) => { for (const o of su) if (o.s && o !== su[it]) { if (!fine && dist(o.P[o.P.length - 1], q) < .5) return dirDi(o.P[o.P.length - 2], q); if (fine && dist(o.P[0], q) < .5) return dirDi(q, o.P[1]); } return null; };
    for (let i = 0; i + 1 < P.length; i++) { const A = P[i], B = P[i + 1], L = dist(A, B); if (L < .05) continue; const e = dirDi(A, B), n = [-e[1], e[0]];
      const unito = d => { if (!d) return n; const m = [n[0] - d[1], n[1] + d[0]], l = Math.hypot(...m); if (l < .3) return n; const k = 1 / l / Math.max(.55, (m[0] * n[0] + m[1] * n[1]) / l); return [m[0] * k, m[1] * k]; };
      const mA = unito(i ? dirDi(P[i - 1], A) : vicini(A, false)), mB = unito(i + 2 < P.length ? dirDi(B, P[i + 2]) : vicini(B, true));
      let liberi = [[0, L]]; const togli = (C, r) => { const u = (C[0] - A[0]) * e[0] + (C[1] - A[1]) * e[1], d = (C[0] - A[0]) * n[0] + (C[1] - A[1]) * n[1]; if (Math.abs(d) >= r) return; const h = Math.sqrt(r * r - d * d); liberi = liberi.flatMap(([a, b]) => [[a, Math.min(b, u - h)], [Math.max(a, u + h), b]].filter(([x, z]) => z - x > .15)); };
      for (const o of porte) togli(o.C, mezza(o, e));
      /* dove un ponte arriva contro un tratto di tracciato ipotetico si passa sotto un varco: un ponte che finisce in un muro cieco non ha senso */
      if (t.f === 'castrum' || t.f === 'chiusura' || t.f === 'vicus') for (const b of ponti) { if (b.da > y) continue; const z = b.u[0] * e[1] - b.u[1] * e[0]; if (Math.abs(z) < .2) continue;
        const dx = A[0] - b.c[0], dy = A[1] - b.c[1], lungo = (dx * e[1] - dy * e[0]) / z /* sull’asse del ponte */, su_ = (dx * b.u[1] - dy * b.u[0]) / z /* sul tratto di muro */, mezzo = b.W / 2 / Math.abs(z);
        if (Math.abs(lungo) > b.L / 2 + 8 || su_ < 0 || su_ > L) continue; const u0 = Math.max(0, su_ - mezzo), u1 = Math.min(L, su_ + mezzo), q = [A[0] + e[0] * su_, A[1] + e[1] * su_];
        if (!liberi.some(([a, c]) => a < u1 && c > u0)) continue; togli(q, mezzo); if (porte.some(o => dist(o.C, q) < mezza(o, e))) continue; /* lì c’è già la porta: un voltone resterebbe appeso nel fornice */ if (s === 1) posterle.push({ C: q, n, largo: u1 - u0, sotto: b.h + 3.4 }); if (s === 1) archi.push({ t, e, n, H, a: [A[0] + e[0] * u0, A[1] + e[1] * u0], c: [A[0] + e[0] * u1, A[1] + e[1] * u1], sotto: b.h + 3.4 }); }
      /* niente muro dentro un edificio: si ferma contro i monumenti e, oggi, contro le case che ci sono davvero */
      { const li = ingombri.filter(b => Math.abs(b.C[0] - A[0]) < L + 60 && Math.abs(b.C[1] - A[1]) < L + 60); if (li.length) { let da = null; for (let u = 0; u <= L + .25; u += .25) { const w = Math.min(u, L), q = [A[0] + e[0] * w, A[1] + e[1] * w], dentro_ = u <= L && li.some(b => dentro(b.P, ...q)); if (dentro_ && da === null) da = w; if (!dentro_ && da !== null) { const fine = w; liberi = liberi.flatMap(([a, b]) => [[a, Math.min(b, da)], [Math.max(a, fine), b]].filter(([x, z]) => z - x > .15)); da = null; } } if (da !== null) liberi = liberi.map(([a, b]) => [a, Math.min(b, da)]).filter(([x, z]) => z - x > .15); } } for (const q of tagli) togli(q, 3.2);
      for (const [a, b] of liberi) { const N = Math.ceil((b - a) / 3); for (let j = 0; j < N; j++) { const u0 = a + (b - a) * j / N, u1 = a + (b - a) * (j + 1) / N, q = (tot + u0) / lun; if (MURA[t.f].da && s < 1 && q > s * 1.6) continue; // il cantiere avanza lungo il tracciato
          const p0 = [A[0] + e[0] * u0, A[1] + e[1] * u0], p1 = [A[0] + e[0] * u1, A[1] + e[1] * u1], z = { t, s, H, e, n, p0, p1, m0: u0 < .01 ? mA : n, m1: u1 > L - .01 ? mB : n }; pezzi.push(z); for (const c of [p0, p1]) capi.set(chiave(c), (capi.get(chiave(c)) || 0) + 1); } }
      tot += L; } });
  pareggiaSullAcqua(pezzi, chiave);
  for (const { t, n, H, a, c, sotto } of archi) { const h0 = terra(...a) + H, h1 = terra(...c) + H; if (Math.min(h0, h1) - sotto < .8) continue; K.tag = 't' + t.f; K.forza = certo ? rgb(PROVE.ipo) : null; const col = tinta('#c0b397', t.v ? 1 : .88), of = (p, k) => [p[0] + n[0] * W / 2 * k, p[1] + n[1] * W / 2 * k], p = of(a, -1), q = of(c, -1), r_ = of(c, 1), d = of(a, 1);
    parete(K, p, q, sotto, sotto, h0, h1, col); parete(K, r_, d, sotto, sotto, h1, h0, col); K.quad('pietra', P3(p, h0), P3(q, h1), P3(r_, h1), P3(d, h0), [[0, 0], [1, 0], [1, .3], [0, .3]], col); K.quad('pietra', P3(p, sotto), P3(d, sotto), P3(r_, sotto), P3(q, sotto), [[0, 0], [0, .3], [1, .3], [1, 0]], col); }
  for (const { t, s, H, e, n, p0, p1, m0, m1, h0, h1, g0, g1 } of pezzi) { K.tag = 't' + t.f; K.forza = certo ? rgb(PROVE.ipo) : null; const col = tinta('#c0b397', t.v ? 1 : .88), of = (p, m, k) => [p[0] + m[0] * W / 2 * k, p[1] + m[1] * W / 2 * k], a = of(p0, m0, -1), b = of(p1, m1, -1), c = of(p1, m1, 1), d = of(p0, m0, 1);
    parete(K, a, b, g0 - 1.5, g1 - 1.5, h0 + H, h1 + H, col); parete(K, c, d, g1 - 1.5, g0 - 1.5, h1 + H, h0 + H, col); K.quad('pietra', P3(a, h0 + H), P3(b, h1 + H), P3(c, h1 + H), P3(d, h0 + H), [[0, 0], [1, 0], [1, .3], [0, .3]], col);
    if (capi.get(chiave(p0)) === 1) parete(K, d, a, g0 - 1.5, g0 - 1.5, h0 + H, h0 + H, col); if (capi.get(chiave(p1)) === 1) parete(K, b, c, g1 - 1.5, g1 - 1.5, h1 + H, h1 + H, col);
    if (s === 1) { const l = dist(p0, p1), N = Math.max(1, Math.round(l / 1.5)); for (let k = 0; k < N; k++) { const g = (k + .5) / N, q = [lerp(p0[0], p1[0], g) + n[0] * .5, lerp(p0[1], p1[1], g) + n[1] * .5] /* n guarda fuori: i merli stanno sul filo esterno */, hh = lerp(h0, h1, g) + H; scatola(K, q, e, n, Math.min(1, l / N * .68), .6, hh - .3, hh + 1.2, col); } } }
  /* dove il tratto in piano finisce più alto del muro che lo continua, si chiude la testata */
  { const teste = new Map(); for (const z of pezzi) for (const [p, h, m] of [[z.p0, z.h0, z.m0], [z.p1, z.h1, z.m1]]) { const k = chiave(p); (teste.get(k) || teste.set(k, []).get(k)).push({ z, p, h, m }); }
    for (const v of teste.values()) if (v.length > 1) { const a = Math.min(...v.map(q => q.h + q.z.H)), b = Math.max(...v.map(q => q.h + q.z.H)); if (b - a < .1) continue; const { z, p, m } = v.find(q => q.h + q.z.H === b), l = [p[0] - m[0] * W / 2, p[1] - m[1] * W / 2], r = [p[0] + m[0] * W / 2, p[1] + m[1] * W / 2]; K.tag = 't' + z.t.f; parete(K, l, r, a, a, b, b, tinta('#c0b397', z.t.v ? 1 : .88)); parete(K, r, l, a, a, b, b, tinta('#c0b397', z.t.v ? 1 : .88)); } }
  K.forza = null;
  if (window.MuraAlta) { const g = K.gruppo.bind(K); K.gruppo = m => { const G = g(m); G.add(window.MuraAlta(T3, pezzi, { terra, ZERO })); return G; }; }
  muri.clear(); for (const { p0, p1 } of pezzi) for (let i = Math.floor((Math.min(p0[0], p1[0]) - 1) / 10); i <= Math.floor((Math.max(p0[0], p1[0]) + 1) / 10); i++) for (let j = Math.floor((Math.min(p0[1], p1[1]) - 1) / 10); j <= Math.floor((Math.max(p0[1], p1[1]) + 1) / 10); j++) { const k = i + ',' + j; (muri.get(k) || muri.set(k, []).get(k)).push([p0, p1]); }
  porteCinta = porte.filter(o => su.some(({ s, P }) => s && P.some((b, i) => i && vicinoSeg(o.C, P[i - 1], b) < 6))); for (const o of porteCinta) o.mezza = Math.max(...su.filter(q => q.s).flatMap(({ P }) => P.slice(1).map((b, i) => vicinoSeg(o.C, P[i], b) < 6 ? mezza(o, dirDi(P[i], b)) : 0)));
  for (const o of postierle) S.remove(o.ante);
  postierle = posterle.filter(p => !porte.some(o => dist(o.C, p.C) < 6)).map((p, i) => { const u = [-p.n[1], p.n[0]], g = quota(...p.C), h = stringi(p.sotto - g, 2.6, 4.6); return { id: 'postierla' + i, nome: 'Porta di legno sul ponte', C: p.C, mezza: p.largo / 2, gruppo: null, glbVisto: null, ante: battenti(p.C, u, p.largo + .3, h, g) }; });
  porteCinta.push(...postierle);
  if (palizzata()) porteCinta.push(...palizzata().porte(y));
  if (y >= 1290) { K.tag = 'tacq'; const a = coppie(D.acquedotto), q = stringi((y - 1289) / 38, 0, 1); K.forza = certo ? rgb(PROVE.ipo) : null; for (let i = 0; i + 1 < a.length * q; i++) if (Math.abs(a[i][0]) < 1100 && a[i][1] < 1100) { const h0 = terra(...a[i]), h1 = terra(...a[i + 1]), L = dist(a[i], a[i + 1]) || 1, n = [-(a[i + 1][1] - a[i][1]) / L * .6, (a[i + 1][0] - a[i][0]) / L * .6], s = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k]; for (const k of [1, -1]) parete(K, s(a[i], k), s(a[i + 1], k), h0 - 1, h1 - 1, h0 + 1.6, h1 + 1.6, rgb('#b5a88e')); K.quad('liscio', P3(s(a[i], 1), h0 + 1.6), P3(s(a[i], -1), h0 + 1.6), P3(s(a[i + 1], -1), h1 + 1.6), P3(s(a[i + 1], 1), h1 + 1.6), [[0, 0], [0, 0], [0, 0], [0, 0]], rgb('#a79a80')); } K.forza = null; }
}

/* ---------- scena ---------- */
const R = new T3.WebGLRenderer({ canvas: tela, antialias: Q.antialias, powerPreference: 'high-performance' });
R.setPixelRatio(Q.pixel); R.outputEncoding = T3.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.localClippingEnabled = true;
const S = new T3.Scene(), fluidita = window.Fluidita.crea(T3, R, S), cielo = new T3.Color('#cfdde6'); S.fog = new T3.Fog(cielo, 1500, 24000);
let volta; const cam = new T3.PerspectiveCamera(48, 1, .5, 80000);
if (window.QUALITA.livello === 'alta' && window.creaCaseAlta) CA = window.creaCaseAlta({ T3, S, ZERO, terra, ridisegna: () => { sporco = true; } });
S.add(new T3.HemisphereLight('#dbe8f5', '#8d7a5c', .72)); const sole = new T3.DirectionalLight('#ffe9c4', 1.02); S.add(sole, sole.target); sole.castShadow = true; sole.shadow.mapSize.set(Q.ombra, Q.ombra); sole.shadow.bias = -.0006; sole.shadow.normalBias = .5;
{ const c = sole.shadow.camera; c.left = c.bottom = -Q.raggio; c.right = c.top = Q.raggio; c.near = 100; c.far = 2600; }
{ const g = new T3.SphereGeometry(60000, 24, 12), p = g.attributes.position, c = []; const a = new T3.Color('#6f9fc9').convertSRGBToLinear(), b = cielo.clone().convertSRGBToLinear(); for (let i = 0; i < p.count; i++) { const t = stringi(p.getY(i) / 27000, 0, 1), k = b.clone().lerp(a, t); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); volta = new T3.Mesh(g, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide, fog: false, depthWrite: false })); volta.renderOrder = -1; volta.frustumCulled = false; S.add(volta); }
S.fog.color.copy(cielo).convertSRGBToLinear();

/* suolo: la tela di fondo è fissa, l'abitato si allarga con le case */
const TW = Math.round(2048 * Q.tela), TH = Math.round(TW * (sm.ny - 1) / (sm.nx - 1)), px = TW / ((sm.nx - 1) * sm.passo), X = x => (x - sm.x0) * px, Yp = y => TH - (y - sm.y0) * px;
const traccia = (g, P, chiudi) => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Yp(p[1]))); if (chiudi) g.closePath(); };
const strade = D.strade.map(s => ({ ...s, P: coppie(s.p) })), acque = D.acque.map(coppie);
const fondo = document.createElement('canvas'); fondo.width = TW; fondo.height = TH;
{ const g = fondo.getContext('2d'), b = document.createElement('canvas'); b.width = sm.nx; b.height = sm.ny; const q = b.getContext('2d'), I = q.createImageData(sm.nx, sm.ny);
  for (let j = 0; j < sm.ny; j++) for (let i = 0; i < sm.nx; i++) { const h = sm.h[j * sm.nx + i], t = stringi((h - 520) / 90, 0, 1), sv = TER.quantoBosco(sm.x0 + i * sm.passo, sm.y0 + j * sm.passo) * .75, k = .9 + .2 * caso(i + j * 300, 1), c = [lerp(lerp(150, 104, t), 71, sv), lerp(lerp(152, 116, t), 87, sv), lerp(lerp(92, 74, t), 58, sv)], o = ((sm.ny - 1 - j) * sm.nx + i) * 4; I.data[o] = c[0] * k; I.data[o + 1] = c[1] * k; I.data[o + 2] = c[2] * k; I.data[o + 3] = 255; }
  q.putImageData(I, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(b, 0, 0, TW, TH);
  const tin = ['#b8a25c', '#8f9a4e', '#a98f55', '#7f8d48', '#c7b36c', '#9c8557']; // campi aperti: invenzione plausibile
  for (let a = -30; a < 30; a++) for (let c = -40; c < 40; c++) { const u = [.83, -.56], x = a * 92 * u[0] + c * 44 * .56, y = a * 92 * u[1] + c * 44 * .83; if (x < sm.x0 || x > sm.x1 || terra(x, y) > 528 || y > 420) continue; const w = 86, h = 39, K = i => [[-1, -1], [1, -1], [1, 1], [-1, 1]][i], P = [0, 1, 2, 3].map(i => { const [s, d] = K(i); return [x + s * w / 2 * u[0] + d * h / 2 * .56, y + s * w / 2 * u[1] + d * h / 2 * .83]; }); g.globalAlpha = .5 + .3 * caso(a, c); g.fillStyle = tin[caso(a * 7, c) * 6 | 0]; traccia(g, P, 1); g.fill(); g.globalAlpha = .13; g.strokeStyle = '#4d3f1f'; g.lineWidth = 1; for (let k = 1; k < 9; k++) { const t = k / 9; traccia(g, [[lerp(P[0][0], P[3][0], t), lerp(P[0][1], P[3][1], t)], [lerp(P[1][0], P[2][0], t), lerp(P[1][1], P[2][1], t)]]); g.stroke(); } }
  g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round';
  // strade di campagna: ipotesi, dalle porte verso Perugia, la Flaminia, il Bottaccione, Umbertide
  for (const s of [[[43.35055,12.57698],[43.3478,12.5764],[43.3440,12.5752]],[[43.3497,12.5839],[43.3480,12.5876],[43.3462,12.5920]],[[43.3566,12.5761],[43.3585,12.5772],[43.3612,12.5800],[43.3634,12.5812]],[[43.3557,12.5739],[43.3560,12.5700],[43.3580,12.5642]],[[43.3514,12.5753],[43.3513,12.5735],[43.3510,12.5712],[43.3500,12.5645]],[[43.3488,12.5796],[43.3465,12.5800],[43.3438,12.5803]]]) { g.strokeStyle = '#c9b68e'; g.lineWidth = 5 * px; traccia(g, s.map(p => ll(...p))); g.stroke(); }
  g.strokeStyle = '#5b7f8c'; g.lineWidth = 4 * px; for (const a of acque) { traccia(g, a); g.stroke(); }
}
const suolo = document.createElement('canvas'); suolo.width = TW; suolo.height = TH; const texSuolo = new T3.CanvasTexture(suolo); texSuolo.encoding = T3.sRGBEncoding; texSuolo.anisotropy = 8;
const CE = TER.centro, KC = innerWidth < 700 ? 1.9 : 2.7, suoloC = document.createElement('canvas'), mascC = document.createElement('canvas'); for (const c of [suoloC, mascC]) { c.width = Math.round((CE.x1 - CE.x0) * px * KC); c.height = Math.round((CE.y1 - CE.y0) * px * KC); }
const texSuoloC = new T3.CanvasTexture(suoloC), texMascC = new T3.CanvasTexture(mascC); texSuoloC.encoding = T3.sRGBEncoding; texSuoloC.anisotropy = 8;
const suCentro = g => g.setTransform(KC, 0, 0, KC, -X(CE.x0) * KC, -Yp(CE.y1) * KC);
const texVicolo = telaTex(512, 1024, (g, W, H) => { g.fillStyle = '#7d766b'; g.fillRect(0, 0, W, H); const F = W * .33; // mattoni a spina di pesce ai lati, lastre al centro
  for (const [x0, x1, k] of [[0, F, 1], [W - F, W, 2]]) { g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, H); g.clip(); const m = 32, t = 10.67; for (let r = -6; r < H / t + 6; r++) for (let c = 0; c * m < F + m; c++) { const y = r * t + (c % 2 ? 0 : 0), v = caso(r * 7 + c, k), d = c % 2 ? 1 : -1; g.fillStyle = `rgb(${168 + 50 * v | 0},${142 + 44 * v | 0},${120 + 40 * v | 0})`; g.save(); g.translate(x0 + c * m, y); g.transform(1, d * .55, 0, 1, 0, 0); g.fillRect(.8, .8 + (d < 0 ? m * .55 : 0), m - 1.6, t - 1.8); g.restore(); } g.restore(); }
  for (let y = 0, i = 0; y < H; i++) { const h = Math.min(44 + 50 * caso(i, 61), H - y), q = W * (.38 + .24 * caso(i, 62)), v = 168 + 46 * caso(i, 63) | 0, z = 168 + 46 * caso(i, 64) | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 11})`; g.fillRect(F + 1.5, y + 1.5, q - F - 3, h - 3); g.fillStyle = `rgb(${z},${z - 4},${z - 11})`; g.fillRect(q + 1.5, y + 1.5, W - F - q - 3, h - 3); y += h; } });
M.vicolo_ = mat({ map: texVicolo, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); let gVicoli = null;
/* da quando c'è ogni pezzo di via: da quando ci sono le case che lo fiancheggiano (STIMA), salvo i casi noti qui sotto. Oggi resta tutta la rete */
const annoCase = p => { const entro = r => case_.filter(c => !c.sott && Math.abs(c.C[0] - p[0]) < r && Math.abs(c.C[1] - p[1]) < r && dist(c.C, p) < r).map(c => c.n).sort((a, b) => a - b), v = entro(28); if (v.length > 1) return v[Math.floor((v.length - 1) * .2)]; const w = entro(60); return w.length ? w[w.length >> 1] : 1900; };
const annoNome = n => /Martiri|Vittime|Fallaci/.test(n || '') ? 9999 /* la rete dei giardini è di oggi: prima c'è il campo del mercato, sterrato */ : /Donatore|Frondizi|Menichetti|Domeniconi|Migliorati|Largo Lando|Steuchi|Largo San Francesco|Largo di Porta Marmorea/.test(n || '') ? 1900 /* slarghi con nomi recenti: STIMA */ : /^Piazza Grande/.test(n || '') ? 1322 /* la piazza pensile si costruisce dal 1322 */ : 0;
let pezziVie = null; function vieAl(y) { if (y === OGGI) return strade.filter(s => s.d); /* di oggi si mostra il centro storico: la periferia non è nel gioco */
  if (!pezziVie) pezziVie = strade.map(s => { const o = []; for (let i = 1; i < s.P.length; i++) { const a = s.P[i - 1], b = s.P[i], N = Math.max(1, Math.ceil(dist(a, b) / 10)); for (let k = 0; k < N; k++) { const p = [lerp(a[0], b[0], k / N), lerp(a[1], b[1], k / N)], q = [lerp(a[0], b[0], (k + 1) / N), lerp(a[1], b[1], (k + 1) / N)]; o.push({ p, q, da: s.d ? Math.max(annoNome(s.n), annoCase([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])) : 1900 }); } } return o; });
  const dv = mon.duomo_v, chiesa = y <= dv.fasi[0].fino; /* dove sta la cattedrale vecchia la via di oggi non c'era ancora: le si gira intorno */
  return strade.flatMap((s, i) => { const o = []; let P = null; for (const z of pezziVie[i]) { if (z.da > y || chiesa && [z.p, z.q, [(z.p[0] + z.q[0]) / 2, (z.p[1] + z.q[1]) / 2]].some(p => dentro(dv.P, ...p))) { P = null; continue; } if (!P) o.push({ ...s, P: P = [z.p] }); P.push(z.q); } return o; }); }
let campo = null; function campoMercato() { if (campo) return campo; const P = strade.filter(s => /(40|Quaranta) Martiri/.test(s.n || '')).flatMap(s => s.P).sort((a, b) => a[0] - b[0] || a[1] - b[1]), gira = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), mezzo = L => L.reduce((h, p) => { while (h.length > 1 && gira(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); return h; }, []).slice(0, -1); return campo = [...mezzo(P), ...mezzo([...P].reverse())]; }
function lastrica(vive, y) { if (gVicoli) { S.remove(gVicoli); gVicoli.traverse(o => o.geometry && o.geometry.dispose()); gVicoli = null; } if (y < 1280 || y === OGGI && false) return; const K = new Kit(), cella = new Set(vive.map(c => Math.floor(c.C[0] / 12) + ',' + Math.floor(c.C[1] / 12))), vic = p => { const a = Math.floor(p[0] / 12), b = Math.floor(p[1] / 12); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (cella.has((a + i) + ',' + (b + j))) return true; }, bianco = rgb('#d8d0c0');
  /* ai ponti e lungo il torrente niente mattoni: meglio nessuna striscia che spezzoni interrotti; anche i mozziconi corti che finirebbero lì accanto si tolgono */
  const riva = p => ponti.some(b => dist(b.c, p) < b.L / 2 + 9) || TER.tratti.some(t => t.P.some((q, k) => k && vicinoSeg(p, t.P[k - 1], q) < t.w + 8));
  let fila = [], lunga = 0, bagnata = false; const chiudi = acqua => { if (!((bagnata || acqua) && lunga < 16)) for (const q of fila) K.quad(...q); fila = []; lunga = 0; bagnata = acqua; };
  for (const s of vieAl(y)) { if (!s.d || !s.n || VIE_GRANDI.test(s.n)) continue; chiudi(false); let u = 0, prima = null; for (let i = 0; i < s.P.length; i++) { const A = s.P[i], B = s.P[i + 1]; const N = B ? Math.max(1, Math.round(dist(A, B) / 2)) : 1; for (let t = 0; t < (B ? N : 1); t++) { const p = B ? [lerp(A[0], B[0], t / N), lerp(A[1], B[1], t / N)] : A, d = B ? [B[0] - A[0], B[1] - A[1]] : [A[0] - s.P[i - 1][0], A[1] - s.P[i - 1][1]], L = Math.hypot(...d) || 1; let n = [-d[1] / L, d[0] / L]; if (t === 0 && i && B) { const e = [A[0] - s.P[i - 1][0], A[1] - s.P[i - 1][1]], l = Math.hypot(...e) || 1; n = [n[0] - e[1] / l, n[1] + e[0] / l]; const q = Math.hypot(...n) || 1; n = [n[0] / q, n[1] / q]; }
        const w = 1.45, l = [p[0] + n[0] * w, p[1] + n[1] * w], r = [p[0] - n[0] * w, p[1] - n[1] * w], ora = { l, r, p, hl: terra(...l) + .05, hr: terra(...r) + .05, acqua: riva(p) || alVoltone(p) }; ora.ok = !ora.acqua && !(nelPiazzale(...l) || nelPiazzale(...r) || nelPiazzale(...p)) && vic(p) && Math.abs(terra(...l) - terra(...r)) < .9; if (prima) { const k = dist(prima.p, p) / 5.8; if (prima.ok && ora.ok) { fila.push(['vicolo_', P3(prima.r, prima.hr), P3(r, ora.hr), P3(l, ora.hl), P3(prima.l, prima.hl), [[0, u], [0, u + k], [1, u + k], [1, u]], bianco]); lunga += dist(prima.p, p); } else if (fila.length || ora.acqua) chiudi(ora.acqua || prima.acqua); u += k; } prima = ora; } } }
  chiudi(false); gVicoli = K.gruppo(); gVicoli.traverse(o => { o.castShadow = false; }); S.add(gVicoli); }
function dipingi(vive, oggi) { lastrica(vive, anno); dipingiSu(suolo, masc, vive, oggi); suCentro(suoloC.getContext('2d')); suCentro(mascC.getContext('2d')); dipingiSu(suoloC, mascC, vive, oggi); texSuolo.needsUpdate = texMasc.needsUpdate = texSuoloC.needsUpdate = texMascC.needsUpdate = true; }
function dipingiSu(suolo, masc, vive, oggi) { const strade = vieAl(anno), sterrato = anno < 1300; const g = suolo.getContext('2d'); g.drawImage(fondo, 0, 0); monteSu(g); g.lineJoin = g.lineCap = 'round'; if (oggi) { g.fillStyle = 'rgba(112,132,78,.8)'; traccia(g, giro, 1); g.fill(); }
  /* sul monte gli stradoni: oggi sterrato largo circa 4 m; nel passato lo stesso tracciato come via di terra più stretta (IPOTESI) */
  g.strokeStyle = oggi ? '#c9b68e' : '#b7a47c'; g.lineWidth = (oggi ? 4.4 : 3) * px; traccia(g, TER.stradoni); g.stroke(); // oggi dentro le mura giardini e parchi, non campi
 
  g.fillStyle = g.strokeStyle = '#a2977f'; g.lineWidth = 12 * px; for (const c of vive) { traccia(g, c.P, 1); g.stroke(); g.fill(); }
  if (!oggi && anno >= 1200) { g.save(); g.fillStyle = '#ab9a70'; traccia(g, campoMercato(), 1); g.fill(); g.restore(); } // Campus mercatalis: sterrato dal Duecento (documentato); il contorno è quello della piazza di oggi (STIMA)
  const pr = mon.pretorio.stato && mon.pretorio.P; if (pr) { traccia(g, pr, 1); g.stroke(); g.fill(); } // ai piedi del Pretorio è tutto lastricato: niente prato tra la pietra e il mattone
  const cella = new Set(vive.map(c => (c.C[0] / 45 | 0) + ',' + (c.C[1] / 45 | 0))), vicino = p => { const a = p[0] / 45 | 0, b = p[1] / 45 | 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (cella.has((a + i) + ',' + (b + j))) return true; };
  g.strokeStyle = sterrato ? '#a8966e' : '#a2977f'; g.lineWidth = 13 * px; for (const s of strade) if (s.d && !s.s && s.n && vicino(s.P[s.P.length >> 1])) { traccia(g, s.P); g.stroke(); }
  for (const s of strade) { if (!oggi && (!s.d || s.s || !s.n || /Quaranta Martiri|40 Martiri|Vittime|Fallaci/.test(s.n || ''))) continue; if (s.d && !vicino(s.P[s.P.length >> 1])) continue; g.strokeStyle = s.d ? sterrato ? '#b4a275' /* terra battuta prima del selciato: STIMA */ : '#b1a896' : s.s ? '#b3a785' : '#8c8c8a'; g.lineWidth = (s.s ? 2.4 : s.d ? 5.6 : 7) * px; traccia(g, s.P); g.stroke(); }
  if (suolo !== suoloC) { g.strokeStyle = '#5b7f8c'; g.lineWidth = 3.4 * px; for (const a of acque) { traccia(g, a); g.stroke(); } } /* in centro l’acqua è nell’alveo in 3D: dipinta sul suolo finiva su strade e scarpate */
  const q = masc.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, TW, TH); q.lineJoin = q.lineCap = 'round'; q.fillStyle = q.strokeStyle = '#fff'; q.lineWidth = 3 * px; for (const c of vive) { traccia(q, c.P, 1); q.stroke(); q.fill(); } if (pr) { q.lineWidth = 12 * px; traccia(q, pr, 1); q.stroke(); q.fill(); q.lineWidth = 3 * px; } for (const s of strade) if (s.d && !s.s && s.n && vicino(s.P[s.P.length >> 1])) { q.lineWidth = 6.4 * px; traccia(q, s.P); q.stroke(); } q.strokeStyle = '#000'; q.lineWidth = 5.2 * px; for (const a of acque) { traccia(q, a); q.stroke(); } }
const dettaglio = (n, fn) => { const t = telaTex(n, n, fn); t.encoding = T3.LinearEncoding; t.anisotropy = 8; return t; };
const texSelci = dettaglio(1024, (g, W, H) => { g.fillStyle = '#77736c'; g.fillRect(0, 0, W, H); for (let r = 0; r < 20; r++) { const h = W / 20; for (let x = 0, i = 0; x < W; i++) { const l = Math.min(48 + 82 * caso(r * 13 + i, 41), W - x), v = 150 + 70 * caso(i * 5 + r, 42) | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(x + 2, r * h + 2 + 2 * caso(i, r), l - 4, h - 5); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x + 2, r * h + 2, l - 4, 2); x += l; } } });
const texErba = dettaglio(256, (g, W, H) => { for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) { const v = 170 + 60 * caso(i * 64 + j, 51) | 0; g.fillStyle = `rgb(${v},${v},${v - 8})`; g.fillRect(i * 4, j * 4, 4, 4); } });
const uSel = { value: 1 }; // le vie si selciano tra 1230 e 1320: ipotesi
const masc = document.createElement('canvas'); masc.width = TW; masc.height = TH; const texMasc = new T3.CanvasTexture(masc);
let mTerra;
let mCentro;
/* sotto la corte del Palazzo Ducale, l’androne e la rampa il terreno non si disegna: il colle ci passava dentro (misure di CORTI e della rampa) */
const forato = h => { h.vertexShader = 'varying vec2 vSu;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSu = vec2(position.x, -position.z);');
  h.fragmentShader = 'uniform float uCorte, uDuomo; varying vec2 vSu;\n' + h.fragmentShader.replace('void main() {', `void main() {
  if (uCorte > .5) { vec2 c = vSu - vec2(106.86, 110.2), a = vSu - vec2(117.1, 97.); float u = dot(a, vec2(.674, .739)), d = dot(a, vec2(.739, -.674));
    if (abs(dot(c, vec2(.659, -.752))) < 12. && abs(dot(c, vec2(.752, .659))) < 9.2 || u > .2 && u < 4. && d > -8.7 && d < .3) discard;
  }
    if (uDuomo > .5) { vec2 p = vSu - vec2(132.8, 101.); float s = dot(p, vec2(-.64, -.768)), f = dot(p, vec2(-.768, .64)); if (s > 4. && s < 13. && f > -3.5 && f < .3) discard; } /* il colle non entra nel portale del Duomo */
    bool dentro_ = false; ${PIAZZALE.map((a, i) => { const b = PIAZZALE[(i + 1) % PIAZZALE.length], n = v => v.toFixed(3); return `if ((${n(a[1])} > vSu.y) != (${n(b[1])} > vSu.y) && vSu.x < ${n(b[0] - a[0])} * (vSu.y - ${n(a[1])}) / ${n(b[1] - a[1] || 1e-6)} + ${n(a[0])}) dentro_ = !dentro_;`; }).join(' ')} if (dentro_) discard;`); window.Palizzata && window.Palizzata.forato(h); /* il fossato della palizzata */ };
{ const tessera = (G, foro, ts, tm) => { const p = [], u = [], ix = []; for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) { const x = G.x0 + i * G.passo, y = G.y0 + j * G.passo; p.push(x, G.h[j * G.nx + i] - ZERO, -y); u.push(i / (G.nx - 1), j / (G.ny - 1)); if (i && j) { const mx = x - G.passo / 2, my = y - G.passo / 2; if (foro && mx > foro.x0 && mx < foro.x1 && my > foro.y0 && my < foro.y1) continue; const a = (j - 1) * G.nx + i - 1, b = a + 1, c = a + G.nx, d = c + 1; ix.push(a, b, c, b, d, c); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); const mt = new T3.MeshLambertMaterial({ map: ts }); mt.onBeforeCompile = h => { h.uniforms.uCorte = uCorte; h.uniforms.uDuomo = uDuomo; forato(h); h.uniforms.tMasc = { value: tm }; h.uniforms.tSelci = { value: texSelci }; h.uniforms.tErba = { value: texErba }; h.uniforms.uSel = uSel;
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMasc, tSelci, tErba; uniform float uSel;').replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 w = vUv * vec2(${((G.nx - 1) * G.passo).toFixed(1)}, ${((G.ny - 1) * G.passo).toFixed(1)}); float c = texture2D(tMasc, vUv).r; vec3 er = texture2D(tErba, w / 23.).rgb;
        diffuseColor.rgb *= mix(texture2D(tErba, w / 5.).rgb * er * 1.62, texture2D(tSelci, w / 3.1).rgb * mix(1.05, 1.5, er.r), c * uSel); }`); }; mt.customProgramCacheKey = () => 'suolo' + G.passo;
    const q = new T3.Mesh(g, mt); q.receiveShadow = true; S.add(q); return q; };
  mTerra = tessera(sm, CE, texSuolo, texMasc); mCentro = tessera(CE, null, texSuoloC, texMascC);
  TER.crea(texErba); S.add(TER.gruppo); }
const paesi = window.creaPaesi && creaPaesi(TER, ZERO, { casa: M.vicolo, pietra: M.pietra, tetto: M.tetto }); if (paesi) TER.gruppo.add(paesi.gruppo); /* le città vicine, in lontananza */

/* Camignano: sponde murate e ponti dove una via lo scavalca. Tracciato reale, profondità e forma dei ponti ipotetiche */
const ponti = [];
const lastre = new Map(); // il lastricato lungo le sponde murate, per celle di 8 m: ci si cammina sopra anche dove il terreno sotto cede verso l’alveo
/* in media e alta cespugli di sponda e alberi dei giardini non si fondono nella città: li segue boschi.js */
const folto = window.QUALITA.livello !== 'bassa' && !!window.creaBoschi, sponda = [], orti = [], cime = [], alberoP = []; let gOrti = null, gCime = null, gAlto = null, riempi = () => {};
M.selci = mat({ map: Object.assign(texSelci.clone(), { needsUpdate: true }) });
{ const K = new Kit(), cm = rgb('#c2baa9'), cs = rgb('#cfc6b4'), incr = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], z = r[0] * s[1] - r[1] * s[0]; if (Math.abs(z) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / z, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / z; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null; };
  for (const t of TER.tratti) for (const s of strade) if (s.d || (window.PONTI_FUORI || []).some(q => s.P.some(k => dist(k, q) < 6) && s.P.length < 4)) for (let i = 1; i < s.P.length; i++) for (let j = 1; j < t.P.length; j++) { if (Math.abs(t.P[j][0] - s.P[i][0]) > 90 && Math.abs(t.P[j][0] - s.P[i - 1][0]) > 90) continue; const p = incr(s.P[i - 1], s.P[i], t.P[j - 1], t.P[j]); if (!p || ponti.some(q => dist(q.c, p) < 8)) continue; const l = dist(s.P[i], s.P[i - 1]), u = [(s.P[i][0] - s.P[i - 1][0]) / l, (s.P[i][1] - s.P[i - 1][1]) / l], v = [-u[1], u[0]], dir = [t.P[j][0] - t.P[j - 1][0], t.P[j][1] - t.P[j - 1][1]], sen = Math.max(.45, Math.abs((u[0] * dir[1] - u[1] * dir[0]) / (Math.hypot(...dir) || 1)));
        const W = s.s ? 2.8 : /Consoli/.test(s.n || '') ? 8 : 5.4; let meta = Math.min(17, (t.w * 2 + 7) / sen) / 2; const altre = strade.filter(o => o !== s && o.d), urta = q => altre.some(o => o.P.some((b, k) => { if (!k) return false; const a = o.P[k - 1], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy); if (!m || Math.abs(dx * u[0] + dy * u[1]) / m > .7) return false; const z = stringi(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (m * m), 0, 1); return Math.hypot(a[0] + dx * z - q[0], a[1] + dy * z - q[1]) < 1.5; }));
        const piede = TER.quotaVia(...p) - .45; for (let z = t.w + .6; z < meta; z += .4) if ([-1, 1].every(k => terra(p[0] + u[0] * z * k, p[1] + u[1] * z * k) > piede) && [-1, 1].some(k => [-W / 2, 0, W / 2].some(d => urta([p[0] + u[0] * z * k + v[0] * d, p[1] + u[1] * z * k + v[1] * d])))) { meta = z; break; }
        if (dist(p, [-187, 194]) < 4) meta = 6.2; /* il ponte a monte: l’impalcato arriva fino alla via su entrambe le sponde */ if (dist(p, [-190, 176]) < 4) meta = 6.5; /* Ponte San Martino: il torrente vi passa di sbieco, l’impalcato deve coprire tutto il letto o resta una buca in via dei Consoli */
        ponti.push({ da: s.d ? Math.max(annoNome(s.n), annoCase(p)) : 0, c: p, u, v, L: meta * 2, a: t.w, W, h: TER.quotaVia(...p) + .08, f: t.H[j] }); }
  for (const b of ponti) { const K = new Kit(), { c, u, v, L, W, h, f } = b, at = (s, d) => [c[0] + u[0] * s + v[0] * d, c[1] + u[1] * s + v[1] * d], N = 10, luce = Math.min(L * .42, b.a + 1.7), imp = Math.max(f + .3, h - 2.9), arco = s => Math.abs(s) >= luce ? f - 1 : imp + (h - .55 - imp) * Math.sqrt(1 - (s / luce) ** 2);
    K.quad('selci', P3(at(-L / 2, -W / 2), h), P3(at(L / 2, -W / 2), h), P3(at(L / 2, W / 2), h), P3(at(-L / 2, W / 2), h), [[0, 0], [L / 3, 0], [L / 3, W / 3], [0, W / 3]], cs);
    for (let i = 0; i < N; i++) { const s0 = lerp(-L / 2, L / 2, i / N), s1 = lerp(-L / 2, L / 2, (i + 1) / N); for (const d of [-W / 2, W / 2]) parete(K, at(s0, d), at(s1, d), arco(s0), arco(s1), h, h, cm); K.quad('pietra', P3(at(s0, -W / 2), arco(s0)), P3(at(s1, -W / 2), arco(s1)), P3(at(s1, W / 2), arco(s1)), P3(at(s0, W / 2), arco(s0)), [[0, 0], [.2, 0], [.2, 1], [0, 1]], cm); }
    /* parapetti a pezzi di un metro: dove un'altra via passa di lì si interrompono, non le si mette un muro di traverso */
    const suVia = p => strade.some(o => o.d && o.P.some((q, k) => { if (!k) return false; const a = o.P[k - 1], dx = q[0] - a[0], dy = q[1] - a[1], z = stringi(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a[0] + dx * z - p[0], a[1] + dy * z - p[1]) < 1.6; }));
    const NP = Math.max(1, Math.round(L - 1)), lp = (L - 1) / NP;
    const aMuro = (s, d) => [.2, .8, 1.3].some(o => { const p = at(s, d * (W / 2 - .2 + o)); return case_.some(z => Math.abs(z.C[0] - p[0]) < 30 && Math.abs(z.C[1] - p[1]) < 30 && dentro(z.P, ...p)); }); /* dove a fianco c’è già la facciata, il parapetto la tagliava */
    for (const d of [-1, 1]) for (let i = 0; i < NP; i++) { const s0 = -L / 2 + .5 + i * lp, q = at(s0 + lp / 2, d * (W / 2 - .2)); if (aMuro(s0 + lp / 2, d)) continue; if ([-.5, 0, .5].some(t => suVia(at(s0 + lp / 2 + t * lp, d * (W / 2 - .2))))) continue; scatola(K, q, u, v, lp + .02, .4, h - .1, h + .95, cm); scatola(K, q, u, v, lp + .04, .52, h + .95, h + 1.05, rgb('#b98a6c')); } // copertina in mattoni
    for (const d of [-W / 2 - .02, W / 2 + .02]) for (let i = 0; i < 12; i++) { const s0 = lerp(-luce, luce, i / 12), s1 = lerp(-luce, luce, (i + 1) / 12); parete(K, at(s0, d), at(s1, d), arco(s0 * .999), arco(s1 * .999), Math.min(h, arco(s0 * .999) + .38), Math.min(h, arco(s1 * .999) + .38), rgb('#d8cab2')); }
    b.g = K.gruppo(); S.add(b.g);
  }
  const sulPonte = p => ponti.some(b => { const x = p[0] - b.c[0], y = p[1] - b.c[1]; return Math.abs(x * b.u[0] + y * b.u[1]) < b.L / 2 - .2 && Math.abs(x * b.v[0] + y * b.v[1]) < b.W / 2 - .3; });
  for (const t of TER.tratti) for (let i = 1; i < t.P.length; i++) { const A = t.P[i - 1], B = t.P[i], l = dist(A, B); if (l < .2) continue; const a0 = t.P[Math.max(0, i - 2)], b0 = t.P[Math.min(t.P.length - 1, i + 1)], nn = (p, q) => { const L = dist(p, q) || 1; return [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; }, na = nn(a0, B), nb = nn(A, b0), w = t.w, largo = w > 2.5, sp = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d];
      const fondo = (k, z, col) => K.quad('liscio', P3(sp(A, na, -k), t.H[i - 1] + z), P3(sp(B, nb, -k), t.H[i] + z), P3(sp(B, nb, k), t.H[i] + z), P3(sp(A, na, k), t.H[i - 1] + z), [[0, 0], [0, 0], [0, 0], [0, 0]], col);
      // a San Martino (foto) il letto è largo, lastricato chiaro e quasi asciutto, con ciuffi d'erba sui bordi
      if (largo) { fondo(w, .2, tinta('#b3a689', .92 + .14 * caso(i, 6))); fondo(.9, .23, tinta('#6f8272', .9 + .2 * caso(i, 8))); for (const d of [-1, 1]) if (caso(i, d + 9) < .3) chioma(K, sp(A, na, d * (w - 1.3)), t.H[i - 1] + .25, .3 + .35 * caso(i, d + 4), i * 3 + d); }
      else fondo(w, .22, tinta('#4f6a62', .85 + .25 * caso(i, 6)));
      for (const d of [-1, 1]) { const p = sp(A, na, d * (w + .1)), q = sp(B, nb, d * (w + .1)), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (sulPonte(m)) continue; const fuori = (r, n) => sp(r, n, d * (w + 2.4)), via = Math.min(TER.viaVicina(...fuori(A, na)), TER.viaVicina(...fuori(B, nb))) < 3.4;
        if (!via && !largo) { // sponda naturale: cespugli tra le case e l'acqua
          for (let k = 0; k < 2; k++) if (caso(i * 3 + k, d + 5) < .5) { const c = sp(A, na, d * (w + .9 + 2.6 * caso(i, k + 11))), g = terra(...c), R = .55 + .9 * caso(i + k, 13); if (folto) { sponda.push([c[0], c[1], g, R]); continue; } const cl = tinta(caso(i, k + 14) < .5 ? '#5d7040' : '#6f8048', .8 + .4 * caso(i, 15)), pt = (a, h, s) => P3([c[0] + Math.cos(a) * R * s, c[1] + Math.sin(a) * R * s], g + h * R); for (let a = 0; a < 6; a++) { const x = a * 1.0472, y = x + 1.0472; K.quad('liscio', pt(x, -.4, .7), pt(y, -.4, .7), pt(y, .6, 1), pt(x, .6, 1), [[0, 0], [0, 0], [0, 0], [0, 0]], cl); K.tri('liscio', pt(x, .6, 1), pt(y, .6, 1), P3(c, g + 1.25 * R), [0, 0], [0, 0], [0, 0], cl); } } continue; }
        // la via corre sul bordo: muro di sponda e parapetto
        const ha = terra(...sp(A, na, d * (w + 3.2))) + .04, hb = terra(...sp(B, nb, d * (w + 3.2))) + .04, sc = i / 3, fa = t.H[i - 1] - .5, fb = t.H[i] - .5, qd = (o0, o1, y0, y1, y2, y3, k) => K.quad('pietra', P3(sp(A, na, d * o0), y0), P3(sp(B, nb, d * o0), y1), P3(sp(B, nb, d * o1), y2), P3(sp(A, na, d * o1), y3), k, cm), uv = (a, b, c, e) => [[sc, a / 6], [sc + l / 6, b / 6], [sc + l / 6, c / 6], [sc, e / 6]];
        const ri = largo ? w - .8 : w + .1; /* nel letto largo il muro di sponda è più grosso verso l’acqua: copre le gobbe del terreno (maglia di 2 m) senza scavare sotto le vie */
        qd(ri, ri, fa, fb, hb + .85, ha + .85, uv(fa, fb, hb + .85, ha + .85)); qd(ri, w + .5, ha + .85, hb + .85, hb + .85, ha + .85, [[sc, 0], [sc + l / 6, 0], [sc + l / 6, .2], [sc, .2]]); qd(w + .5, w + .5, ha - .2, hb - .2, hb + .85, ha + .85, uv(ha, hb, hb + .85, ha + .85));
        if (via) { const P = [sp(A, na, d * (w + .5)), sp(B, nb, d * (w + .5)), sp(B, nb, d * (w + 3.2)), sp(A, na, d * (w + 3.2))], xs = P.map(q => q[0]), ys = P.map(q => q[1]), o = { P, a: P[0], b: P[1], ha, hb };
          for (let x = Math.floor(Math.min(...xs) / 8); x <= Math.floor(Math.max(...xs) / 8); x++) for (let y = Math.floor(Math.min(...ys) / 8); y <= Math.floor(Math.max(...ys) / 8); y++) { const k = x + ',' + y; (lastre.get(k) || lastre.set(k, []).get(k)).push(o); } }
        if (via) K.quad('selci', P3(sp(A, na, d * (w + .5)), ha), P3(sp(B, nb, d * (w + .5)), hb), P3(sp(B, nb, d * (w + 3.2)), hb), P3(sp(A, na, d * (w + 3.2)), ha), [[sc * 2, 0], [sc * 2 + l / 3, 0], [sc * 2 + l / 3, .9], [sc * 2, .9]], cs); } }
  S.add(K.gruppo()); }

/* passaggi coperti: posizione reale dove li segna OpenStreetMap; in via Galeotti visti nelle foto, posizione stimata */
let luoghiVolti = null, gVolti = null, firmaV = '';
function trovaVolti() { luoghiVolti = []; for (const v of volte) { if (v.aperta) continue; const n = [-v.u[1], v.u[0]], vera = v.aperta === undefined, vicini = case_.filter(c => (vera || !c.sott) && dist(c.C, v.m) < (c.sott ? 40 : 22)), lato = k => { for (let d = LV + .3; d < 6; d += .3) { const p = [v.m[0] + n[0] * d * k, v.m[1] + n[1] * d * k], c = vicini.find(c => dentro(c.P, ...p)); if (c) return { c, r: Math.max(LV, d - .3) }; } return null; }; const a = lato(1), b = lato(-1), muro = k => [2, 2.8, 3.6, 4.4].some(d => monPoli.some(q => dentro(q, v.m[0] + n[0] * d * k, v.m[1] + n[1] * d * k))); // un voltone ha un appoggio per parte, casa o monumento: mai un arco nel vuoto
    if (!((a || b) && (a || muro(1)) && (b || muro(-1)))) continue;
    const ra = a ? a.r : LV, rb = b ? b.r : LV, sp = v.l, retto = t => [[ra, 1], [rb, -1]].every(([r, k]) => [.1, .6, 1.2].some(d => { const p = [v.m[0] + v.u[0] * t + n[0] * (r + d) * k, v.m[1] + v.u[1] * t + n[1] * (r + d) * k]; return vicini.some(c => dentro(c.P, ...p)) || monPoli.some(q => dentro(q, ...p)); }));
    // il tratto continuo più lungo, a passi di mezzo metro
    let da = null, t0 = 0, t1 = 0; for (let t = -sp / 2 + .25; t <= sp / 2; t += .5) { if (!retto(t)) { da = null; continue; } if (da === null) da = t - .25; if (t + .25 - da > t1 - t0) { t0 = da; t1 = t + .25; } }
    if (t1 - t0 < 1.5) continue; const c = (t0 + t1) / 2; luoghiVolti.push({ p: [v.m[0] + v.u[0] * c, v.m[1] + v.u[1] * c], u: v.u, v: n, a: a || { c: b.c, r: LV }, b: b || { c: a.c, r: LV }, sp: t1 - t0, vera: 1, osm: vera }); } const griglia = new Map(); case_.forEach(c => { const k = Math.floor(c.C[0] / 25) + ',' + Math.floor(c.C[1] / 25); (griglia.get(k) || (griglia.set(k, []), griglia.get(k))).push(c); }); const chi = p => { const a = Math.floor(p[0] / 25), b = Math.floor(p[1] / 25); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of griglia.get((a + i) + ',' + (b + j)) || []) if (dentro(c.P, ...p)) return c; };
  strade.forEach((s, n) => { if (!s.d || !/Galeotti/.test(s.n || '')) return; for (let i = 1; i < s.P.length; i++) { const A = s.P[i - 1], B = s.P[i], l = dist(A, B); if (l < 5) continue; const u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], v = [-u[1], u[0]]; for (let t = 4; t < l - 3; t += 11) { if (caso(n * 7 + i, t) > .75) continue; const p = [A[0] + u[0] * t, A[1] + u[1] * t], L = [1, -1].map(d => { for (let r = .5; r < 4; r += .25) { const c = chi([p[0] + v[0] * r * d, p[1] + v[1] * r * d]); if (c) return { c, r }; } }); if (L[0] && !L[1]) L[1] = { c: L[0].c, r: 1.9, muro: 1 }; else if (L[1] && !L[0]) L[0] = { c: L[1].c, r: 1.9, muro: 1 }; if (!L[0] || !L[1] || L[0].c === L[1].c && !L[0].muro && !L[1].muro || L[0].r + L[1].r < 1.8 || luoghiVolti.some(q => dist(q.p, p) < 17)) continue; luoghiVolti.push({ p, u, v, a: L[0], b: L[1] }); } } }); }
/* muri di contenimento sul lato a monte delle vie, dove non ci sono case. In via Galeotti il muro alto è reale, l'altezza stimata */
let gMuri = null; function contenimento(vive) { orti.length = 0; cime.length = 0; if (gMuri) { S.remove(gMuri); gMuri.traverse(o => o.geometry && o.geometry.dispose()); } const K = new Kit(), cm = rgb('#c2b9a6'), gr = new Map(); vive.forEach(c => { for (let x = Math.floor((Math.min(...c.P.map(p => p[0])) - 1) / 12); x <= Math.floor((Math.max(...c.P.map(p => p[0])) + 1) / 12); x++) for (let y = Math.floor((Math.min(...c.P.map(p => p[1])) - 1) / 12); y <= Math.floor((Math.max(...c.P.map(p => p[1])) + 1) / 12); y++) { const k = x + ',' + y; (gr.get(k) || (gr.set(k, []), gr.get(k))).push(c); } });
  const casaIn = p => (gr.get(Math.floor(p[0] / 12) + ',' + Math.floor(p[1] / 12)) || []).some(c => dentro(c.P, ...p)), viaIn = (p, me) => vieP.some((v, i) => i !== me && v.P.some((q, k) => { if (!k) return false; const a = v.P[k - 1], dx = q[0] - a[0], dy = q[1] - a[1], w = dx * dx + dy * dy || 1, t = stringi(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / w, 0, 1); return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]) < 2.4; }));
  if (!muriPos) { muriPos = []; D.strade.filter(s => s.d).forEach((st, me) => { if (!st.n || /Piazza|Largo/.test(st.n)) return; const P = coppie(st.p), gal = /Galeotti/.test(st.n), cat = /^Via della Cattedrale/.test(st.n), alta = cat || /Montefeltro|Sant'Ubaldo/.test(st.n), of = gal ? 1.75 : 2.9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = dist(a, b), N = Math.max(1, Math.round(l / 2.5)), u = [(b[0] - a[0]) / (l || 1), (b[1] - a[1]) / (l || 1)]; if (l < 1) continue; for (const d of [-1, 1]) for (let k = 0; k < N; k++) { const pt = (t, o) => [a[0] + u[0] * l * t - u[1] * o * d, a[1] + u[1] * l * t + u[0] * o * d], p = pt(k / N, of), q = pt((k + 1) / N, of), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], dietro = terra(...pt((k + .5) / N, of + 4)) - terra(...pt((k + .5) / N, 0)); const giu = (alta || gal) && dietro < -1.1; if (P.some((g, j) => { if (!j || j === i) return false; const f = P[j - 1], L2 = dist(f, g) || 1, w = stringi(((m[0] - f[0]) * (g[0] - f[0]) + (m[1] - f[1]) * (g[1] - f[1])) / L2, 0, L2); return Math.hypot(f[0] + (g[0] - f[0]) * w / L2 - m[0], f[1] + (g[1] - f[1]) * w / L2 - m[1]) < of - .4; }) || !giu && !cat && dietro < (gal ? .25 : 1.1) || viaIn(m, me) || monPoli.some(z => dentro(z, ...m)) || TER.tratti.some(t => t.P.some(w => dist(w, m) < 5))) continue; const h = giu ? 1 : cat ? stringi(dietro + 1, 2.2, 5.5) : gal ? Math.max(4.2, dietro + 1) : Math.min(5, dietro + .7); muriPos.push({ p, q, m, h, u, d, z: [pt((k + .5) / N, of + 1.2)], sempre: cat, giu: giu ? 4 : 0, gal }); } } }); }
  const usci = new Map(); for (const v of vani) if (/bottega|^p_/.test(v.k)) { const k = Math.floor(v.p[0] / 8) + ',' + Math.floor(v.p[1] / 8); (usci.get(k) || usci.set(k, []).get(k)).push(v.p); } /* le porte delle case in piedi: davanti non si alzano muretti */
  const davantiAPorta = w => [-1, 0, 1].some(i => [-1, 0, 1].some(j => (usci.get((Math.floor(w.m[0] / 8) + i) + ',' + (Math.floor(w.m[1] / 8) + j)) || []).some(p => vicinoSeg(p, w.p, w.q) < 1.7)));
  const cella = new Set(vive.map(c => Math.floor(c.C[0] / 30) + ',' + Math.floor(c.C[1] / 30))); const pali = window.Palizzata && window.Palizzata.assi(anno)[0], traPali = w => !!pali && pali.some((b, i) => i && [w.p, w.m, w.q].some(q => vicinoSeg(q, pali[i - 1], b) < 6.5)); /* né sopra la palizzata e il suo fossato */
  for (const w of muriPos) { if (traPali(w) || davantiAPorta(w) || alPiazzale(...w.m) || alPiazzale(...w.p) || alPiazzale(...w.q) || alVoltone(w.m) || alVoltone(w.p) || alVoltone(w.q)) continue; const x = Math.floor(w.m[0] / 30), y = Math.floor(w.m[1] / 30); if (!w.sempre && ![-1, 0, 1].some(i => [-1, 0, 1].some(j => cella.has((x + i) + ',' + (y + j)))) || w.sempre && anno < 1192 || casaIn(w.m) || casaIn(w.z[0]) || [-1.9, -1.3, -.7, .7, 1.3, 1.9].some(k => casaIn([w.m[0] - w.u[1] * k, w.m[1] + w.u[0] * k]))) continue; /* niente muro a meno di 2 m da una facciata: tagliava porte e botteghe */ const L = dist(w.p, w.q), e = [(w.q[0] - w.p[0]) / L, (w.q[1] - w.p[1]) / L], v = [-e[1], e[0]], c = [w.m[0] - w.u[1] * w.d * .3, w.m[1] + w.u[0] * w.d * .3], g = Math.min(terra(...w.p), terra(...w.q)); scatola(K, c, e, v, L + .06, .6, g - 1.5 - w.giu, g + w.h, cm); if (w.gal && !w.giu && caso(w.m[0], w.m[1]) < .4) { const q = [c[0] - w.u[1] * w.d * .3, c[1] + w.u[0] * w.d * .3], R = .5 + .5 * caso(w.m[1], 3); if (folto) cime.push([q[0], q[1], g + w.h, R]); else chioma(K, q, g + w.h + .15, R, w.m[0]); } }
  if (window.PONTE_COPERTO && anno >= window.PONTE_COPERTO.da) ponteCoperto(K, window.PONTE_COPERTO);
  for (const o of window.GIARDINI || []) if (anno >= o.da) giardino(K, o, cm, casaIn);
  for (const o of window.PONTICELLI || []) if (anno >= o.da) ponticello(K, o, casaIn);
  gMuri = K.gruppo(); S.add(gMuri); gOrti && riempi(gOrti, orti); gCime && riempi(gCime, cime); }
let muriPos = null;
function chioma(K, c, h, R, s) { const N = 7, L = [[-.75, .55], [-.2, 1], [.4, .85], [.8, .4]], pt = (i, a) => { const j = .85 + .3 * caso(i * 7 + a % N, s), x = (a + i * .5) * 2 * Math.PI / N; return P3([c[0] + Math.cos(x) * R * L[i][1] * j, c[1] + Math.sin(x) * R * L[i][1] * j], h + L[i][0] * R); }, z = [[0, 0], [0, 0], [0, 0], [0, 0]]; for (let a = 0; a < N; a++) { const cl = k => tinta(caso(a, s + k) < .5 ? '#56713a' : '#688247', .75 + .35 * caso(a * 3 + k, s)); for (let i = 0; i < 3; i++) K.quad('liscio', pt(i, a), pt(i, a + 1), pt(i + 1, a + 1), pt(i + 1, a), z, cl(i)); K.tri('liscio', pt(3, a), pt(3, a + 1), P3(c, h + R), [0, 0], [0, 0], [0, 0], cl(4)); } }
/* galleria coperta in mattoni su due arcate */
function ponteCoperto(K, o) { const L = dist(o.a, o.b), u = [(o.b[0] - o.a[0]) / L, (o.b[1] - o.a[1]) / L], v = [-u[1], u[0]], W = o.largo / 2, at = (s, d) => [o.a[0] + u[0] * s + v[0] * d, o.a[1] + u[1] * s + v[1] * d], g = TER.quotaVia(...at(4, 0)), pav = g + 6, gr = pav + 3, cb = rgb('#d9ab8e'), bi = rgb('#e3d3bd'), N = 48, pila = [[0, 1], [L * .5 - .8, L * .5 + .8], [L - 1.2, L]], archi = [[1, L * .5 - .8], [L * .5 + .8, L - 1.2]], ar = s => { for (const [a, b] of archi) if (s > a && s < b) { const r = (b - a) / 2; return pav - .9 - 3 + 3 * Math.sqrt(Math.max(0, 1 - ((s - (a + b) / 2) / r) ** 2)); } return g - 4.5; };
  for (let i = 0; i < N; i++) { const s0 = L * i / N, s1 = L * (i + 1) / N, m = (s0 + s1) / 2, A = archi.find(([a, b]) => m > a && m < b), e = .001, y0 = A ? ar(stringi(s0, A[0] + e, A[1] - e)) : g - 4.5, y1 = A ? ar(stringi(s1, A[0] + e, A[1] - e)) : g - 4.5; for (const d of [-W, W]) parete(K, at(s0, d), at(s1, d), y0, y1, gr, gr, cb, 'mattoni', 2); if (A) K.quad('mattoni', P3(at(s0, -W), y0), P3(at(s1, -W), y1), P3(at(s1, W), y1), P3(at(s0, W), y0), [[0, 0], [.2, 0], [.2, 2], [0, 2]], cb); }
  for (const [a, b] of archi) for (const s of [a, b]) K.quad('mattoni', P3(at(s, -W), g - 4.5), P3(at(s, W), g - 4.5), P3(at(s, W), pav - 3.9), P3(at(s, -W), pav - 3.9), [[0, 0], [2, 0], [2, 3], [0, 3]], cb);
  for (const d of [-1, 1]) { const A = at(0, d * W), B = at(L, d * W), [p, q] = d > 0 ? [B, A] : [A, B]; for (const z of [pav - .1, gr - .25]) scatola(K, at(L / 2, d * W), u, v, L, .24, z, z + .16, bi, 'liscio'); for (let i = 0; i < 16; i++) apertura(K, p, q, L * (i + .5) / 16, pav + .95, .5, 1.15, 1, '#e3d3bd'); }
  const G = [at(-.1, -W - .45), at(L + .1, -W - .45), at(L + .1, W + .45), at(-.1, W + .45)], ct = rgb('#a95e44'), c0 = at(-.1, 0), c1 = at(L + .1, 0), cm = gr + 1; for (const [p, q, a, b] of [[G[0], G[1], c1, c0], [G[2], G[3], c0, c1]]) K.quad('tetto', P3(p, gr - .1), P3(q, gr - .1), P3(a, cm), P3(b, cm), [[0, 0], [L / 3, 0], [L / 3, .8], [0, .8]], ct); for (const [s, d] of [[0, 1], [L, -1]]) K.tri('mattoni', P3(at(s, -W), gr), P3(at(s, W), gr), P3(at(s, 0), cm - .05), [0, 0], [2, 0], [1, .5], cb);
  // testate piene fino a terra, con porta: la galleria non resta sospesa. Sul lato alto si scende con pochi gradini (IPOTESI)
  for (const [s, fuori] of [[0, -1], [L, 1]]) { const c = s + fuori * 1.5, piede = Math.min(...[[-1.5, -W], [1.5, -W], [1.5, W], [-1.5, W]].map(([x, d]) => terra(...at(c + x, d)))) - 1, f = s + fuori * 3, p = at(f, -W * fuori), q = at(f, W * fuori), suolo = terra(...at(f + fuori * 1.5, 0)); scatola(K, at(c, 0), u, v, 3, 2 * W, piede, gr, cb, 'mattoni'); scatola(K, at(c, 0), u, v, 3.5, 2 * W + .9, gr, gr + .22, ct, 'tetto'); const n = Math.ceil((pav - suolo) / .18), scala = n > 0 && n <= 16; // porta dove si arriva, altrimenti una finestra
    apertura(K, p, q, W, scala ? pav : pav + .95, scala ? 1.3 : .7, scala ? 2.3 : 1.15, 1, '#e3d3bd'); if (scala) for (let i = 0; i < n; i++) scatola(K, at(f + fuori * (.15 + .3 * i), 0), u, v, .3, 1.8, suolo - 1.5, pav - (pav - suolo) * i / n, rgb('#cfc3ab'), 'pietra'); } }
function giardino(K, o, cm, casaIn) { for (let i = 1; i < o.muro.length; i++) { const a = o.muro[i - 1], b = o.muro[i], l = dist(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], N = Math.ceil(l / 1.5); for (let k = 0; k < N; k++) { const p = [a[0] + u[0] * l * (k + .5) / N, a[1] + u[1] * l * (k + .5) / N]; if (!casaIn(p) && !D.strade.some(v => { const P = coppie(v.p); return P.some((q, j) => { if (!j) return false; const c = P[j - 1], dx = q[0] - c[0], dy = q[1] - c[1], z = stringi(((p[0] - c[0]) * dx + (p[1] - c[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(c[0] + dx * z - p[0], c[1] + dy * z - p[1]) < 1.7; }); })) scatola(K, p, u, [-u[1], u[0]], l / N + .02, .5, terra(...p) - 1, terra(...p) + o.h, cm); } }
  for (const [x, y, R] of o.alberi) { if (casaIn([x, y])) continue; const g = terra(x, y); if (folto) { orti.push([x, y, g, R]); continue; } scatola(K, [x, y], [1, 0], [0, 1], .28, .28, g - .3, g + 1.8, rgb('#6b5641'), 'liscio'); chioma(K, [x, y], g + 1.4 + R, R, x); chioma(K, [x + R * .5, y + R * .3], g + 1.2 + R, R * .75, y); } }
/* un arco di mattoni che scavalca la via tra due muri, con ringhiera in ferro */
function ponticello(K, o, casaIn) { let best = null; for (const s of D.strade) { if (!s.d || !o.via.test(s.n || '')) continue; const P = coppie(s.p); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = dist(a, b); if (l < 3) continue; const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-u[1], u[0]]; for (let t = 1.5; t < l - 1; t += 1) { const p = [a[0] + u[0] * t, a[1] + u[1] * t], d = dist(p, o.vicino); if (d > 45 || (luoghiVolti || []).some(q => dist(q.p, p) < (q.sp || 4.5) / 2 + 2.5)) continue; const R = [1, -1].map(k => { for (let r = 1; r < 4; r += .1) if (casaIn([p[0] + v[0] * r * k, p[1] + v[1] * r * k])) return r; return 0; }); if (R[0] && R[1] && R[0] + R[1] > 2.4 && R[0] + R[1] < 5.5 && (!best || d < best.d)) best = { d, p, u, v, R }; } } } if (!best) return; const { p, u, v, R: [r1, r0] } = best, D0 = -r0 - .3, D1 = r1 + .3, g = terra(...p), at = (s, d) => [p[0] + u[0] * s + v[0] * d, p[1] + u[1] * s + v[1] * d], h = g + 3.9, ar = d => g + 2.7 + .85 * Math.sqrt(Math.max(0, 1 - ((d - (D0 + D1) / 2) / ((D1 - D0) / 2)) ** 2)), cb = rgb('#dcb195'), fe = rgb('#3a3936'), N = 8; o.pos = p;
  for (let i = 0; i < N; i++) { const a = lerp(D0, D1, i / N), b = lerp(D0, D1, (i + 1) / N); for (const s of [-.7, .7]) parete(K, at(s, a), at(s, b), ar(a), ar(b), h, h, cb, 'mattoni', 1.6); K.quad('mattoni', P3(at(-.7, a), ar(a)), P3(at(-.7, b), ar(b)), P3(at(.7, b), ar(b)), P3(at(.7, a), ar(a)), [[0, 0], [.2, 0], [.2, .8], [0, .8]], cb); }
  scatola(K, at(0, (D0 + D1) / 2), v, u, D1 - D0, 1.6, h, h + .1, cb, 'mattoni'); for (const s of [-.72, .72]) { for (const z of [.2, 1.05]) scatola(K, at(s, (D0 + D1) / 2), v, u, D1 - D0, .05, h + z, h + z + .05, fe, 'liscio'); for (let d = D0 + .15; d < D1; d += .17) scatola(K, at(s, d), v, u, .025, .025, h + .1, h + 1.08, fe, 'liscio'); } }
/* il corpo sopra il passaggio si appoggia ai muri veri delle due case: le testate seguono le facciate (anche storte), la profondità è solo quella in cui c'è un appoggio
   per parte, la cima sta sotto le grondaie. Dove di fianco non c'è una casa (muro di sostegno, striscia non disegnata) scende un piedritto */
let vaniVolti = [];
function volti(stati, certo) { if (!luoghiVolti) trovaVolti(); const vivi = luoghiVolti.filter(q => [q.a, q.b].every(z => { const s = stati[z.c.i]; return z.c.sott ? q.osm : s && (q.vera ? 1 : s.st !== 'romanico') && s.q >= 1 && !s.ab; })), f = vivi.map(q => q.p[0] | 0).join() + certo + (anno > 1750); if (f === firmaV) return; firmaV = f; if (gVolti) { S.remove(gVolti); gVolti.traverse(o => o.geometry && o.geometry.dispose()); }
  const K = new Kit(); if (certo) K.forza = rgb(PROVE.ipo); vaniVolti = [];
  const inPiedi = case_.filter(c => stati[c.i]), gronda = c => c.tm * .5 + c.tM * .5 + stati[c.i].pi * 3 + .2 + c.h(22) * 1.7;
  for (const q of vivi) { const { p, u, v, a, b, sp: L_ } = q, sp = L_ || 3.4 + 1.2 * caso(p[0], 1), at = (s, d) => [p[0] + u[0] * s + v[0] * d, p[1] + u[1] * s + v[1] * d];
    const vicine = inPiedi.filter(c => dist(c.C, p) < 30), piede = [a, b].map(z => z.c.sott || z.muro ? z.r : 0);
    const muro = (s, k) => { const i = k > 0 ? 0 : 1; if (piede[i]) return { d: piede[i] }; for (let d = .2; d < 5.6; d += .1) { const x = at(s, d * k), c = vicine.find(c => dentro(c.P, ...x)); if (c) return { d, c }; if (monPoli.some(m => dentro(m, ...x))) return { d }; } return null; };
    // sezioni ogni quarto di metro: si tiene il tratto continuo più lungo con un muro per parte
    let tratto = [], migliore = []; const n = Math.max(1, Math.ceil(sp / .25));
    for (let i = 0; i <= n; i++) { const s = -sp / 2 + .05 + (sp - .1) * i / n, A = muro(s, 1), B = muro(s, -1), ult = tratto[tratto.length - 1];
      if (!A || !B || A.d + B.d > 6.4 || A.d + B.d < 1.4) { tratto = []; continue; } if (ult && (Math.abs(ult.A.d - A.d) > .5 || Math.abs(ult.B.d - B.d) > .5)) tratto = []; tratto.push({ s, A, B }); if (tratto.length > migliore.length) migliore = tratto.slice(); }
    if (!migliore.length || migliore[migliore.length - 1].s - migliore[0].s < 1.2) continue;
    const g = terra(...p), tetti = migliore.flatMap(z => [z.A.c, z.B.c]).filter(Boolean).map(gronda), alt = Math.max(g + 3.5, Math.min(g + 6.1 + caso(p[1], 2), ...tetti.map(h => h - .12))); /* mai meno di 3 m di luce sotto l’arco, anche se una casa è più bassa */
    const ch = Math.min(g + 3.7, alt - .5), imp = ch - 1.4, col = tinta('#e6cdb6', .9 + .15 * caso(p[0], 3)), N = 8;
    // le facciate possono piegare: le testate si spezzano dove la sezione di mezzo si scosta dalla retta
    const s0 = migliore[0].s, s1 = migliore[migliore.length - 1].s, m = Math.max(1, Math.round((s1 - s0) / 1.2)), tagli = Array.from({ length: m + 1 }, (_, i) => migliore[Math.round((migliore.length - 1) * i / m)]);
    const capi = z => [-z.B.d - .12, z.A.d + .12], ar = f => imp + (ch - imp) * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), dd = (z, f) => lerp(...capi(z), f);
    for (let t = 0; t < m; t++) { const x = tagli[t], y = tagli[t + 1];
      for (let i = 0; i < N; i++) { const f0 = i / N, f1 = (i + 1) / N; K.quad('pietra', P3(at(x.s, dd(x, f0)), ar(f0)), P3(at(x.s, dd(x, f1)), ar(f1)), P3(at(y.s, dd(y, f1)), ar(f1)), P3(at(y.s, dd(y, f0)), ar(f0)), [[0, 0], [0, .15], [.3, .15], [.3, 0]], tinta('#a99c88', .8)); } }
    // tettuccio in coppi a due falde, con il colmo da un muro all’altro; sporge solo sopra le due facce, mai dentro le case
    { const sm = (s0 + s1) / 2, F = [[s0 - .22, tagli[0], alt - .02], [sm, tagli[m >> 1], alt + Math.min(.55, (s1 - s0) * .14)], [s1 + .22, tagli[m], alt - .02]];
      for (let i = 0; i < 2; i++) { const [x, zx, hx] = F[i], [y, zy, hy] = F[i + 1], [b0, a0] = capi(zx), [b1, a1] = capi(zy); K.quad('tetto', P3(at(x, b0), hx + .02), P3(at(x, a0), hx + .02), P3(at(y, a1), hy + .02), P3(at(y, b1), hy + .02), [[0, 0], [(a0 - b0) / 3.2, 0], [(a1 - b1) / 3.2, (y - x) / 2], [0, (y - x) / 2]], rgb('#a5644a')); }
      for (const [x, z] of [[F[0][0], tagli[0]], [F[2][0], tagli[m]]]) { const [d0, d1] = capi(z); parete(K, at(x, d0), at(x, d1), alt - .14, alt - .14, alt + .02, alt + .02, rgb('#6d4f35'), 'liscio'); }
      for (const d of [0, 1]) K.tri('mattoni', P3(at(s0, capi(tagli[0])[d]), alt), P3(at(s1, capi(tagli[m])[d]), alt), P3(at(sm, capi(tagli[m >> 1])[d]), F[1][2]), [0, 0], [2, 0], [1, .3], col); }
    for (const [z, k] of [[tagli[0], 1], [tagli[m], -1]]) { const s = z.s;
      for (let i = 0; i < N; i++) { const f0 = i / N, f1 = (i + 1) / N, d0 = dd(z, f0), d1 = dd(z, f1); parete(K, at(s, d0), at(s, d1), ar(f0), ar(f1), alt, alt, col, 'mattoni', 2.4); parete(K, at(s - k * .03, d0), at(s - k * .03, d1), ar(f0) - .02, ar(f1) - .02, Math.min(ar(f0) + .32, alt), Math.min(ar(f1) + .32, alt), tinta('#dcb59f', 1), 'mattoni', 1.6); }
      // una finestra come quelle delle case (kit), solo se ci sta
      const [d0, d1] = capi(z); if (alt - ch > 1.75 && d1 - d0 > 1.8 && !vivi.some(o => o.p !== p && dist(o.p, at(s, 0)) < (o.sp || 4.5) / 2 + 3)) vaniVolti.push({ k: anno > 1750 ? 'f_cornice' : 'f_tonda', p: at(s - k * .02, (d0 + d1) / 2), y: ch + .2, e: k > 0 ? [-v[0], -v[1]] : [v[0], v[1]], s: 1, t: 1 }); }
    for (const [i, k] of [[0, 1], [1, -1]]) if (piede[i]) { const c = k * (piede[i] + .3), gp = terra(...at(0, c)); scatola(K, at((s0 + s1) / 2, c), v, u, .6, s1 - s0, Math.min(g, gp) - 1.5, alt, col, 'mattoni'); } }
  gVolti = K.gruppo(); S.add(gVolti); }

/* ---------- il monte ----------
   Oggi è tutto bosco, con le sue radure (© contributori OpenStreetMap, ODbL). Prima del rimboschimento di pini neri e cipressi
   (dal 1920: PRG di Gubbio, relazione generale) l’Ingino, e solo l’Ingino, era roccioso, con sterpaglia e sporadici cipressi (foto dei primi del Novecento);
   i monti vicini restavano più coperti. La posizione di alberi, rocce e cespugli è STIMA. */
const RADURE = [[[857,507],[840,539],[825,569],[822,599],[823,627],[799,637],[762,641],[752,673],[746,681],[708,659],[699,652],[688,665],[666,665],[640,668],[595,676],[598,703],[619,719],[627,714],[625,724],[616,735],[617,753],[624,760],[643,756],[654,744],[666,758],[647,769],[634,773],[640,807],[645,833],[637,853],[626,851],[631,861],[642,892],[655,899],[652,932],[647,954],[639,965],[622,975],[618,988],[625,996],[623,1014],[611,1020],[600,1026],[600,1035],[618,1037],[626,1055],[642,1067],[648,1061],[649,1044],[653,1025],[678,1023],[680,1021],[669,1012],[657,1000],[664,979],[679,981],[689,979],[689,962],[709,956],[718,952],[721,934],[711,926],[692,927],[681,927],[676,935],[674,952],[663,941],[664,930],[682,918],[687,917],[687,909],[683,898],[674,893],[663,875],[661,860],[675,859],[682,861],[695,835],[714,836],[719,844],[719,851],[743,846],[746,829],[758,815],[793,815],[817,806],[829,796],[835,799],[837,811],[834,823],[814,825],[818,835],[810,846],[789,839],[770,836],[757,838],[754,848],[766,855],[782,860],[801,864],[805,873],[819,890],[823,900],[843,911],[852,934],[852,950],[857,968],[864,952],[863,936],[884,929],[899,925],[930,941],[918,961],[915,982],[900,1008],[868,1031],[852,1054],[856,1060],[852,1065],[846,1065],[828,1126],[875,1124],[901,1128],[932,1123],[966,1102],[995,1059],[996,1043],[989,1000],[973,985],[961,938],[962,893],[965,893],[968,902],[965,916],[976,941],[988,950],[984,969],[988,974],[988,988],[1000,996],[1016,1034],[1016,1010],[1044,989],[1063,964],[1081,977],[1108,950],[1117,928],[1131,920],[1148,900],[1154,876],[1175,863],[1155,864],[1105,851],[1088,845],[1059,831],[1057,805],[1066,805],[1078,814],[1086,831],[1165,855],[1180,831],[1197,814],[1198,787],[1182,774],[1160,772],[1149,759],[1084,729],[1053,731],[1034,726],[1011,704],[988,688],[991,662],[993,636],[1008,629],[993,626],[996,616],[1013,613],[1026,618],[1033,607],[1016,593],[1017,575],[1038,561],[1049,556],[1041,544],[1016,554],[1001,562],[985,583],[970,590],[953,593],[943,591],[953,583],[954,576],[944,566],[919,547],[906,539],[898,513],[886,522],[875,523]],[[1354,-222],[1386,-258],[1403,-272],[1419,-301],[1440,-316],[1448,-294],[1456,-275],[1502,-256],[1509,-241],[1539,-243],[1556,-230],[1572,-214],[1567,-188],[1548,-153],[1533,-139],[1516,-138],[1510,-121],[1520,-78],[1515,-64],[1500,-68],[1494,-64],[1495,-51],[1506,-40],[1496,-31],[1482,-32],[1469,-25],[1468,-16],[1454,-23],[1439,-2],[1414,34],[1419,52],[1407,66],[1396,68],[1375,86],[1352,90],[1329,94],[1310,78],[1304,75],[1296,87],[1319,104],[1332,119],[1343,146],[1351,165],[1338,173],[1292,158],[1272,151],[1262,146],[1254,122],[1242,122],[1237,131],[1251,155],[1262,170],[1273,172],[1291,180],[1277,188],[1259,185],[1259,197],[1263,207],[1241,201],[1225,194],[1214,202],[1213,218],[1224,235],[1233,242],[1244,223],[1245,213],[1264,213],[1268,251],[1257,267],[1254,287],[1268,299],[1264,313],[1249,312],[1243,302],[1248,291],[1233,276],[1223,262],[1217,251],[1215,283],[1205,298],[1196,310],[1211,321],[1206,334],[1192,343],[1175,341],[1159,361],[1152,372],[1165,385],[1166,397],[1207,387],[1229,372],[1236,357],[1245,363],[1239,381],[1223,409],[1193,434],[1179,452],[1175,468],[1167,456],[1166,441],[1186,424],[1201,415],[1202,405],[1185,402],[1169,413],[1158,431],[1141,446],[1130,452],[1143,419],[1152,397],[1148,392],[1135,387],[1113,392],[1095,397],[1092,409],[1082,417],[1069,414],[1040,418],[1054,434],[1033,450],[1022,458],[1013,462],[1002,452],[990,441],[1009,415],[1016,396],[1013,382],[1004,381],[991,389],[980,386],[973,377],[987,352],[988,342],[963,315],[993,311],[1007,322],[1026,295],[1005,280],[999,276],[1016,277],[1026,283],[1049,284],[1070,274],[1083,263],[1075,242],[1080,217],[1090,210],[1094,210],[1093,188],[1088,178],[1073,172],[1055,183],[1054,168],[1070,156],[1089,159],[1098,165],[1112,162],[1122,154],[1131,154],[1123,135],[1136,111],[1148,97],[1160,87],[1159,77],[1171,57],[1175,52],[1154,37],[1149,30],[1155,13],[1148,7],[1147,-12],[1138,-29],[1143,-48],[1143,-62],[1137,-81],[1127,-97],[1110,-105],[1135,-117],[1162,-129],[1182,-131],[1199,-143],[1210,-138],[1213,-131],[1199,-126],[1207,-111],[1217,-103],[1240,-92],[1254,-116],[1294,-140],[1316,-167]],[[-951,1323],[-929,1271],[-905,1246],[-894,1231],[-872,1272],[-804,1238],[-774,1213],[-773,1245],[-792,1265],[-831,1284],[-852,1317],[-878,1342],[-891,1362],[-859,1382],[-852,1397],[-801,1390],[-784,1346],[-694,1294],[-592,1197],[-398,1077],[-297,1019],[-187,1118],[-125,1163],[-120,1266],[-95,1305],[-92,1355],[-51,1393],[-58,1415],[-92,1427],[-129,1412],[-117,1449],[-119,1478],[-135,1490],[-141,1506],[-163,1538],[-164,1559],[-197,1588],[-233,1610],[-250,1634],[-298,1679],[-325,1722],[-347,1748],[-370,1760],[-384,1777],[-403,1802],[-373,1843],[-344,1883],[-397,1914],[-445,1945],[-451,1959],[-451,1978],[-481,1986],[-520,2012],[-562,1996],[-580,1958],[-618,1971],[-631,1979],[-653,1975],[-655,1989],[-646,2044],[-587,2083],[-551,2118],[-574,2153],[-598,2172],[-611,2213],[-624,2233],[-625,2295],[-592,2288],[-557,2277],[-545,2268],[-549,2300],[-558,2311],[-582,2305],[-586,2313],[-567,2320],[-547,2321],[-548,2344],[-562,2361],[-576,2370],[-585,2399],[-596,2402],[-606,2388],[-614,2387],[-622,2401],[-614,2414],[-618,2430],[-628,2438],[-647,2431],[-629,2450],[-607,2464],[-615,2488],[-604,2506],[-605,2529],[-621,2561],[-631,2555],[-632,2527],[-631,2507],[-644,2506],[-661,2516],[-674,2516],[-687,2500],[-687,2472],[-703,2451],[-713,2437],[-723,2436],[-713,2466],[-717,2509],[-769,2538],[-812,2597],[-856,2622],[-883,2617],[-893,2591],[-918,2591],[-934,2616],[-921,2636],[-907,2649],[-912,2660],[-932,2668],[-944,2675],[-947,2670],[-968,2674],[-979,2680],[-972,2690],[-953,2690],[-976,2725],[-1015,2727],[-1031,2726],[-1035,2718],[-1022,2709],[-1012,2699],[-1008,2688],[-1016,2678],[-1027,2673],[-1019,2652],[-999,2642],[-974,2638],[-948,2634],[-947,2623],[-956,2618],[-969,2618],[-989,2616],[-1002,2609],[-1016,2607],[-1041,2619],[-1034,2586],[-1056,2573],[-1072,2567],[-1087,2568],[-1077,2551],[-1059,2547],[-1047,2551],[-1043,2543],[-1057,2509],[-1041,2493],[-1024,2485],[-1017,2491],[-1007,2478],[-1002,2468],[-988,2465],[-984,2466],[-990,2427],[-1018,2376],[-1033,2325],[-1030,2302],[-1028,2281],[-1032,2249],[-1039,2236],[-1050,2247],[-1042,2226],[-1032,2206],[-1023,2200],[-1007,2226],[-995,2240],[-981,2232],[-979,2216],[-982,2194],[-988,2187],[-985,2151],[-998,2116],[-1017,2128],[-1071,2129],[-1112,2134],[-1140,2126],[-1108,2093],[-1117,2070],[-1090,2050],[-1069,2036],[-1032,2049],[-1017,2034],[-978,2031],[-950,2021],[-950,1992],[-941,1974],[-948,1955],[-939,1939],[-943,1925],[-929,1911],[-920,1900],[-924,1887],[-946,1879],[-967,1895],[-974,1924],[-983,1959],[-993,1968],[-1003,1951],[-1023,1966],[-1041,1959],[-1048,1928],[-1047,1915],[-1051,1886],[-1031,1873],[-1021,1854],[-1013,1844],[-982,1849],[-970,1849],[-969,1871],[-960,1876],[-945,1869],[-941,1863],[-945,1831],[-955,1799],[-998,1755],[-1016,1729],[-1055,1711],[-1055,1691],[-1036,1630],[-1026,1591],[-1015,1582],[-969,1587],[-898,1604],[-840,1623],[-812,1601],[-803,1582],[-807,1554],[-807,1532],[-817,1513],[-839,1474],[-850,1454],[-867,1423],[-881,1406],[-903,1393],[-928,1412],[-938,1431],[-938,1464],[-955,1473],[-998,1468],[-1021,1480],[-1018,1495],[-1000,1503],[-1020,1516],[-1050,1545],[-1063,1550],[-1085,1529],[-1111,1530],[-1125,1550],[-1135,1574],[-1140,1549],[-1131,1507],[-1093,1488],[-1069,1479],[-1062,1443],[-1044,1430],[-1021,1431],[-1015,1440],[-1028,1455],[-1024,1461],[-982,1453],[-990,1431],[-994,1409],[-989,1386],[-997,1373],[-983,1359],[-967,1374],[-937,1367],[-940,1341],[-948,1332]],[[641,1078],[621,1085],[621,1104],[625,1125],[635,1116],[654,1099],[655,1090]],[[1181,716],[1149,718],[1159,742],[1167,756],[1203,766],[1239,779],[1254,755],[1254,732],[1240,706],[1247,687],[1239,681],[1233,670],[1238,659],[1249,660],[1247,642],[1230,634],[1230,615],[1246,594],[1230,578],[1211,566],[1215,548],[1227,548],[1230,547],[1262,502],[1259,469],[1271,445],[1281,440],[1293,420],[1312,383],[1323,355],[1307,350],[1315,336],[1320,321],[1309,321],[1301,330],[1290,331],[1272,354],[1278,398],[1255,429],[1254,445],[1244,449],[1232,479],[1216,507],[1194,528],[1164,542],[1162,545],[1174,562],[1179,579],[1197,572],[1204,569],[1214,584],[1218,599],[1205,609],[1187,618],[1171,616],[1158,627],[1148,628],[1148,614],[1148,597],[1166,583],[1166,570],[1162,568],[1145,566],[1135,601],[1114,610],[1104,633],[1107,648],[1112,669],[1102,689],[1123,677],[1142,672],[1145,688],[1169,696],[1187,699],[1189,709]],[[623,-79],[611,-67],[588,-68],[577,-61],[576,-43],[585,-35],[618,-7],[629,14],[615,28],[627,39],[633,45],[636,35],[645,15],[657,14],[656,38],[668,41],[677,24],[690,17],[684,-7],[672,-25],[666,-14],[668,2],[653,8],[657,-6],[661,-23],[661,-30],[646,-37],[627,-40],[617,-44],[621,-60],[629,-69],[632,-94],[616,-101],[624,-86]],[[636,118],[626,127],[612,123],[620,139],[654,171],[669,180],[687,198],[712,203],[713,193],[701,158],[683,137],[666,143],[642,122]],[[457,74],[488,89],[505,105],[518,104],[512,86],[502,61],[501,42],[511,32],[517,28],[521,17],[513,12],[491,30],[480,46],[482,57],[470,66],[457,72]],[[162,210],[183,169],[214,155],[233,146],[251,141],[258,137],[251,164]],[[722,262],[699,268],[693,294],[722,307]],[[648,251],[661,247],[664,265],[649,268]],[[192,517],[165,535],[169,564],[161,579],[164,593],[182,593],[196,581],[208,562],[211,541],[206,525],[199,519]],[[755,552],[775,579],[755,589],[745,582],[743,575]],[[547,500],[559,541],[578,546],[600,559],[576,569],[577,572],[627,559],[601,520],[577,498],[575,497],[564,490],[553,489],[547,495]],[[262,37],[318,-11],[329,-1],[404,-117],[424,-112],[346,5],[350,22],[315,46],[288,89],[270,113],[258,109],[272,79],[259,59],[269,51]]];
const BOSCO_DAL = 1920, spoglio = () => anno !== null && anno < BOSCO_DAL;
const suMonte = (x, y, h) => h > 537 + 14 * caso(x * .13 | 0, y * .13 | 0) && !dentro(giro, x, y);
/* a meno di 6 m da una via: i tratti stanno in una griglia di 24 m, così ogni punto guarda solo quelli vicini (senza, l'avvio durava 20 secondi di più) */
let tratti6 = null;
function suStrada(x, y) {
  if (!tratti6) { tratti6 = new Map(); for (const v of strade) if (v.d) for (let j = 1; j < v.P.length; j++) { const p = v.P[j - 1], q = v.P[j];
    for (let i = Math.floor((Math.min(p[0], q[0]) - 6) / 24); i <= Math.floor((Math.max(p[0], q[0]) + 6) / 24); i++) for (let k = Math.floor((Math.min(p[1], q[1]) - 6) / 24); k <= Math.floor((Math.max(p[1], q[1]) + 6) / 24); k++) { const c = i + ',' + k; if (!tratti6.has(c)) tratti6.set(c, []); tratti6.get(c).push([p, q]); } } }
  return (tratti6.get(Math.floor(x / 24) + ',' + Math.floor(y / 24)) || []).some(([p, q]) => { const dx = q[0] - p[0], dy = q[1] - p[1], z = stringi(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] + dx * z - x, p[1] + dy * z - y) < 6; });
}
/* punti sparsi su tutto il monte, uno per maglia di lato «passo», fuori da vie e monumenti */
function sulMonte(passo, seme, prova, fn) { for (let a = 0, x0 = sm.x0 + 10; x0 < 1140; a++, x0 += passo) for (let b = 0, y0 = sm.y0 + 10; y0 < 1140; b++, y0 += passo) {
  if (prova < caso(a + seme, b)) continue; const x = x0 + (caso(a, b + seme) - .5) * passo * .9, y = y0 + (caso(b + seme, a) - .5) * passo * .9, h = terra(x, y); if (!suMonte(x, y, h)) continue;
  if (y > -130 && x > 250 && x < 560 && y < 460 && TER.viaVicina(x, y) < 5.5 || monum.some(o => Math.abs(o.C[0] - x) < 40 && Math.abs(o.C[1] - y) < 40) || suStrada(x, y)) continue;
  fn(x, y, h, caso(a + 5, b + seme), caso(a + seme, b + 9)); } }
const radura = (x, y) => RADURE.some(P => dentro(P, x, y));
/* l’Ingino sta fra il Camignano a ponente e il Cavarello a levante */
const INGINO = [[-113, 37], [-185, 205], [-148, 345], [-155, 430], [-112, 540], [20, 628], [200, 850], [350, 1150], [1150, 1150], [1150, 800], [975, 683], [907, 522], [803, 340], [807, 127], [671, -74], [516, -212], [300, -150]];
const ingino = (x, y) => dentro(INGINO, x, y);
/* nelle foto la sterpaglia non è uniforme: chiazze e fasce, con la roccia in mezzo */
const chiazza = (x, y) => { const rumore = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return lerp(lerp(caso(i, j + 900), caso(i + 1, j + 900), p), lerp(caso(i, j + 901), caso(i + 1, j + 901), p), q); }; return .7 * rumore(x / 48, y / 30) + .3 * rumore(x / 14 + 7, y / 12); };

/* lungo gli stradoni si deve vedere la corsa (ceri.js guarda di lato e dall’alto): niente alberi entro 9 m, più bassi fino a 26 */
function daStradoni(x, y) { let d = 1e9; const P = TER.stradoni; if (x < 260 || x > 600 || y < -70 || y > 510) return d; for (let i = 1; i < P.length; i++) d = Math.min(d, vicinoSeg([x, y], P[i - 1], P[i])); return d; }

/* il suolo: due tele leggere sulla maglia del rilievo, stese sfumate sopra il fondo */
const [tettoBosco, pietraia] = [1, 0].map(oggi => { const c = document.createElement('canvas'); c.width = sm.nx; c.height = sm.ny; const q = c.getContext('2d'), I = q.createImageData(sm.nx, sm.ny);
  for (let j = 0; j < sm.ny; j++) for (let i = 0; i < sm.nx; i++) { const x = sm.x0 + i * sm.passo, y = sm.y0 + j * sm.passo, o = ((sm.ny - 1 - j) * sm.nx + i) * 4; if (!suMonte(x, y, sm.h[j * sm.nx + i]) || oggi && radura(x, y)) continue;
    const nudo = !oggi && ingino(x, y), k = caso(i, j + 40), col = !nudo ? [62, 78, 48] : k < .22 ? [112, 114, 80] : k < .55 ? [138, 130, 104] : [152, 148, 133]; const v = nudo ? stringi((chiazza(x, y) - .42) * 3.2, 0, 1) : 0; I.data.set([lerp(col[0], 82, v), lerp(col[1], 94, v), lerp(col[2], 58, v), oggi ? 215 : nudo ? 255 : 165], o); }
  q.putImageData(I, 0, 0); return c; });
/* scaglie di roccia e ghiaioni, dipinti: seguono il pendio */
const scaglie = []; sulMonte(4.5, 31, .85, (x, y, h, k, l) => ingino(x, y) && chiazza(x, y) < .62 && scaglie.push([x, y, .8 + 3 * k * k, l, Math.atan2(terra(x + 8, y) - terra(x - 8, y), terra(x, y + 8) - terra(x, y - 8)) /* lungo le curve di livello, come gli strati */]));
function monteSu(g) { const nudo = spoglio(); g.drawImage(nudo ? pietraia : tettoBosco, 0, 0, TW, TH); if (!nudo) return;
  for (const [tono, da, a] of [['#b2ae9f', 0, .34], ['#8b877a', .34, .66], ['#66635a', .66, .78], ['#72724a', .78, 1]]) { g.fillStyle = tono; g.beginPath(); for (const [x, y, r, l, v] of scaglie) if (l >= da && l < a) { const lun = r * 1.9 * px, c = Math.cos(v), n = Math.sin(v), u = X(x), w = Yp(y), t = r * .42 * px; g.moveTo(u - c * lun, w - n * lun); g.lineTo(u - n * t, w + c * t); g.lineTo(u + c * lun, w + n * lun); g.lineTo(u + n * t * .6, w - c * t * .6); } g.fill(); } }

/* alberi: distribuzione inventata */
const alberi = {}; let gMonte = null, gPietre = null, gSelva = null; { const mt = new T3.Matrix4(), cl = new T3.Color(), gira = new T3.Quaternion(), su = new T3.Vector3(0, 1, 0), pos_ = new T3.Vector3(), mis = new T3.Vector3();
  const semina = (geo, mat, L, fn) => { const I = new T3.InstancedMesh(geo, mat, L.length); I.count = L.length; I.frustumCulled = false; L.forEach((p, i) => { const col = fn(p, mt); I.setMatrixAt(i, mt); I.setColorAt(i, cl.set(col).convertSRGBToLinear().multiplyScalar(.85 + .3 * p[3])); }); S.add(I); return I; };
  const chiome = TER.chiomaGeo(2, 4); chiome.scale(1.08, 1.35, 1.08);
  /* oggi: il bosco */
  const fitto = []; sulMonte(window.QUALITA.livello === 'bassa' ? 11 : 7, 1, .94, (x, y, h, k, l) => { if (radura(x, y)) return; const d = daStradoni(x, y); if (d >= 9) fitto.push([x, y, h, k, l, d < 26 ? .4 + .6 * (d - 9) / 17 : 1]); });
  gMonte = alberi.monte = semina(chiome, TER.chiomaMat(), fitto, ([x, y, h, k, l, f]) => { const s = ((window.QUALITA.livello === 'bassa' ? 3.8 : 2.4) + 2 * l) * f; mt.makeScale(s, s, s); mt.setPosition(x, h - ZERO + s * .8, -y); return k < .55 ? '#4a6038' : k < .8 ? '#5d7040' : '#3f5534'; });
  gMonte.receiveShadow = false;
  /* nel passato gli altri monti: bosco più rado e basso, di latifoglie */
  gSelva = alberi.selva = semina(chiome, TER.chiomaMat(), fitto.filter(([x, y, h, k]) => k < .65 && !ingino(x, y)), ([x, y, h, k, l]) => { const s = (window.QUALITA.livello === 'bassa' ? 3 : 1.7) + 1.8 * l; mt.makeScale(s, s, s); mt.setPosition(x, h - ZERO + s * .7, -y); return k < .3 ? '#5d7040' : k < .5 ? '#6f8048' : '#4e6338'; });
  /* nel passato: affioramenti di calcare e qualche cespuglio */
  const sassi = [], cespi = []; sulMonte(8, 57, .8, (x, y, h, k, l) => ingino(x, y) && sassi.push([x, y, h, k, l])); sulMonte(5.5, 83, .9, (x, y, h, k, l) => ingino(x, y) && chiazza(x, y) > .4 + .25 * k && cespi.push([x, y, h, k, l]));
  const radi = [], alberelli = []; sulMonte(17, 17, .45, (x, y, h, k, l) => ingino(x, y) && radi.push([x, y, h, k, l])); sulMonte(8, 29, .8, (x, y, h, k, l) => ingino(x, y) && chiazza(x, y) > .6 && alberelli.push([x, y, h, k, l]));
  const roccia = new T3.IcosahedronGeometry(1, 1), P = roccia.attributes.position; for (let i = 0; i < P.count; i++) { const v = .68 + .6 * caso(Math.round(P.getX(i) * 50) + Math.round(P.getY(i) * 90) * 7, Math.round(P.getZ(i) * 70)); P.setXYZ(i, P.getX(i) * v, P.getY(i) * v, P.getZ(i) * v); } roccia.computeVertexNormals();
  const tinte = []; for (let i = 0; i < P.count; i++) { const v = .72 + .42 * caso(Math.round(P.getX(i) * 40) * 3 + Math.round(P.getZ(i) * 40), Math.round(P.getY(i) * 40)); tinte.push(v, v, v * .96); } roccia.setAttribute('color', new T3.Float32BufferAttribute(tinte, 3));
  const pietre = semina(roccia, new T3.MeshLambertMaterial({ vertexColors: true }), sassi, ([x, y, h, k, l]) => { const s = .4 + 2 * k * k * k; gira.setFromAxisAngle(su, l * 6.3); mt.compose(pos_.set(x, h - ZERO - s * .15, -y), gira, mis.set(s * 1.5, s * .6, s)); return l < .5 ? '#aaa697' : '#8e8a7d'; });
  pietre.castShadow = pietre.receiveShadow = true;
  const macchie = semina(chiome, new T3.MeshLambertMaterial({ map: TER.chiomaMat().map, vertexColors: true }), cespi, ([x, y, h, k, l]) => { const s = .7 + 1.4 * k; mt.makeScale(s, s * .75, s); mt.setPosition(x, h - ZERO + s * .3, -y); return l < .5 ? '#596239' : '#6d6c44'; });
  const bassi = alberi.bassi = semina(chiome, TER.chiomaMat(), alberelli, ([x, y, h, k, l]) => { const s = 1.1 + 1.1 * l; mt.makeScale(s, s, s); mt.setPosition(x, h - ZERO + s * .6, -y); return k < .5 ? '#5d7040' : '#6f8048'; });
  const cipressi = alberi.cipressi = semina(chiome, TER.chiomaMat(), radi, ([x, y, h, k, l]) => { const s = 1.1 + 1.3 * k; mt.compose(pos_.set(x, h - ZERO + s * 2, -y), gira.identity(), mis.set(s, s * 2.2, s)); return '#3f5534'; });
  gPietre = new T3.Group(); gPietre.add(pietre, macchie, cipressi, bassi); S.add(gPietre);
  /* la piana */
  { const N = 900, I = new T3.InstancedMesh(TER.chiomaGeo(2, 4), TER.chiomaMat(), N); I.geometry.scale(1.08, 1, 1.08); let k = 0;
    for (let i = 0; k < N && i < N * 6; i++) { const x = lerp(sm.x0 + 10, 1140, caso(i, 6)), y = lerp(sm.y0 + 10, 1140, caso(i, 7)), h = terra(x, y); if (h > 537 || dentro(giro, x, y) || monum.some(o => Math.abs(o.C[0] - x) < 48 && Math.abs(o.C[1] - y) < 48) || strade.some(v => v.d && v.P.some((b, j) => { if (!j) return false; const a = v.P[j - 1], dx = b[0] - a[0], dy = b[1] - a[1], z = stringi(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a[0] + dx * z - x, a[1] + dy * z - y) < 6; }))) continue; const s = 1.6 + 1.6 * caso(i, 5); mt.makeScale(s, s, s); mt.setPosition(x, h - ZERO + s * .8, -y); I.setMatrixAt(k, mt); I.setColorAt(k, cl.set('#84905f').convertSRGBToLinear().multiplyScalar(.8 + .4 * caso(i, 7))); k++; }
    I.count = k; I.castShadow = true; S.add(I); alberi.piana = I; } }
function monte() { if (!gMonte) return; const nudo = spoglio(); gMonte.visible = !nudo; gPietre.visible = gSelva.visible = nudo; }
/* alberi veri attorno a chi guarda (boschi.js): prendono il posto delle chiome qui sopra */
const boschi = window.creaBoschi && creaBoschi({ T3, S, R, TER, ZERO, ridisegna: () => { sporco = true; } }); if (boschi) { TER.acque && boschi.segui(TER.acque.cespi, 'sponda'); boschi.segui(alberi.monte, 'pineta'); boschi.segui(alberi.selva, 'bosco'); boschi.segui(alberi.cipressi, 'cipresso'); boschi.segui(alberi.bassi, 'bosco'); boschi.segui(alberi.piana, 'campo'); }
if (boschi && folto) { const g = TER.chiomaGeo(2, 4), mt = new T3.Matrix4(), cl = new T3.Color(), fai = n => { const I = new T3.InstancedMesh(g, TER.chiomaMat(), n); I.setColorAt(0, cl.set('#5d7040')); I.count = 0; I.frustumCulled = false; I.castShadow = true; S.add(I); return I; };
  riempi = (I, L) => { const n = Math.min(L.length, I.instanceMatrix.count); for (let i = 0; i < n; i++) { const [x, y, q, R] = L[i]; mt.makeScale(R, R, R); mt.setPosition(x, q + R * .5 - ZERO, -y); I.setMatrixAt(i, mt); I.setColorAt(i, cl.set(i % 2 ? '#5d7040' : '#6f8048').convertSRGBToLinear()); } I.count = n; I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; };
  if (sponda.length) { const I = fai(sponda.length); riempi(I, sponda); boschi.segui(I, 'sponda'); }
  gOrti = fai(64); riempi(gOrti, orti); boschi.segui(gOrti, 'orto'); gCime = fai(256); riempi(gCime, cime); boschi.segui(gCime, 'cima'); gAlto = fai(8); riempi(gAlto, alberoP); boschi.segui(gAlto, 'pensile'); }

/* alberi di oggi dentro le mura: solo alla data odierna, per il Medioevo non ci sono fonti. Sopra i 545 m li si disegna come ulivi (IPOTESI) */
let gVerde = null;
function verde() { const si = anno === OGGI; if (gVerde) { gVerde.visible = si; return; } if (!si || !window.ALBERI) return; const A = window.ALBERI, N = A.length / 2, chioma = new T3.InstancedMesh(TER.chiomaGeo(3, 14), TER.chiomaMat(), N), fusto = new T3.InstancedMesh(new T3.CylinderGeometry(.14, .2, 1, 5), new T3.MeshLambertMaterial({ color: new T3.Color('#6b5641').convertSRGBToLinear() }), N), mt = new T3.Matrix4(), cl = new T3.Color(); let k = 0;
  for (let i = 0; i < N; i += Q.verde) { const x = A[2 * i] / 10, y = A[2 * i + 1] / 10, h = terra(x, y), ulivo = h > 545, s = ulivo ? 1.1 + .6 * caso(i, 31) : 1.5 + 1.3 * caso(i, 31), d = s * .7;
    if ([[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].some(([a, b]) => ostacolo(x + a, y + b)) || TER.viaVicina(x, y) < d + 1.6 || strade.some(v => v.d && v.P.some((b, k) => { if (!k) return false; const a = v.P[k - 1], dx = b[0] - a[0], dy = b[1] - a[1], z = stringi(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a[0] + dx * z - x, a[1] + dy * z - y) < s + 1.7; })) || dentro(mon.piazza.P, x, y) || TER.tratti.some(t => t.P.some(q => Math.abs(q[0] - x) < 6 && Math.abs(q[1] - y) < 6 && dist(q, [x, y]) < t.w + d))) continue;
    const tronco = ulivo ? .9 : 1.6; mt.makeScale(s, s * (ulivo ? .8 : 1.15), s); mt.setPosition(x, h - ZERO + tronco + s * .7, -y); chioma.setMatrixAt(k, mt); chioma.setColorAt(k, cl.set(ulivo ? '#8a9670' : caso(i, 32) < .5 ? '#5d7040' : '#4e6338').convertSRGBToLinear().multiplyScalar(.85 + .3 * caso(i, 33))); mt.makeScale(1, tronco + s * .4, 1); mt.setPosition(x, h - ZERO + (tronco + s * .4) / 2 - .2, -y); fusto.setMatrixAt(k, mt); k++; }
  chioma.count = fusto.count = k; chioma.castShadow = true; gVerde = new T3.Group(); gVerde.userData.quanti = k; gVerde.add(chioma, fusto); S.add(gVerde); boschi && boschi.segui(chioma, 'verde', [fusto]); sporco = true; }
{ const c = document.createElement('script'); c.src = 'alberi.js'; c.onload = () => { c.remove(); if (anno !== null) { verde(); sporco = true; } }; c.onerror = () => console.error('mancano gli alberi'); setTimeout(() => document.head.append(c)); }

/* ogni casa conserva la propria geometria: a ogni anno si ricostruiscono solo quelle cambiate */
const memoria = [];
function unisciCase() {
  const tot = {}, tutti = []; stati.forEach((s, i) => { if (!s) return; vive.push(case_[i]); const firma = s.st + s.pi + '/' + s.q + (s.ab || '') + (s.to || '') + (s.tx || '') + (s.m || '') + certo + (anno < 1600); let m = memoria[i];
    if (!m || m.firma !== firma) { vani = []; const K = new Kit(), g = {}; casa(K, case_[i], s, certo); for (const n in K.g) { const { p, u, c } = K.g[n], N = new Int8Array(p.length); for (let k = 0; k < p.length; k += 9) { const ax = p[k + 3] - p[k], ay = p[k + 4] - p[k + 1], az = p[k + 5] - p[k + 2], bx = p[k + 6] - p[k], by = p[k + 7] - p[k + 1], bz = p[k + 8] - p[k + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = 127 / (Math.hypot(x, y, z) || 1); x *= l; y *= l; z *= l; for (let j = 0; j < 9; j += 3) { N[k + j] = x; N[k + j + 1] = y; N[k + j + 2] = z; } } g[n] = { p: new Float32Array(p), n: N, u: new Float32Array(u), c: new Float32Array(c) }; } m = memoria[i] = { firma, g, vani }; }
    tutti.push([i, m]); for (const n in m.g) tot[n] = (tot[n] || 0) + m.g[n].p.length / 3; });
  const G = new T3.Group(); for (const n in tot) { const V = tot[n], p = new Float32Array(V * 3), N = new Int8Array(V * 3), u = new Float32Array(V * 2), c = new Float32Array(V * 3), t = new Int32Array(V / 3); let o = 0; for (const [i, m] of tutti) { const g = m.g[n]; if (!g) continue; p.set(g.p, o * 3); N.set(g.n, o * 3); u.set(g.u, o * 2); c.set(g.c, o * 3); const v = g.p.length / 3; t.fill(i, o / 3, (o + v) / 3); o += v; }
    const b = new T3.BufferGeometry(); b.setAttribute('position', new T3.BufferAttribute(p, 3)); b.setAttribute('normal', new T3.BufferAttribute(N, 3, true)); b.setAttribute('uv', new T3.BufferAttribute(u, 2)); b.setAttribute('color', new T3.BufferAttribute(c, 3)); const q = new T3.Mesh(b, CA ? CA.materiale(n, M[n]) : M[n]); q.castShadow = q.receiveShadow = true; q.userData.t = t; G.add(q); }
  vani = [].concat(...tutti.map(([, m]) => m.vani)); return G;
}

/* ---------- aggiornamento per anno ---------- */
let mercato = null, popolo = null, borghi = null, poderi = null, folla = null; // il mercato del Campo Mercatale (mercato.js)
let tSuolo = null, anno = null, certo = false, gCase = null, gMura = null, firmaC = '', firmaM = '', vive = [], stati = [], sporco = true, firmaP = '';
const butta = g => { if (!g) return; S.remove(g); g.traverse(o => { if (o.geometry && !o.userData.glb) o.geometry.dispose(); if (o.material && (o.userData.mio || o.userData.glb)) o.material.dispose(); }); };
function aggiorna(y, c = certo) {
  if (y === anno && c === certo) return; anno = y; uSel.value = stringi((y - 1230) / 90, 0, 1); certo = c; let cambiato = false;
  // monumenti
  for (const o of monum) { const s = faseDi(o, y), terrazza = o.id === 'piazza' && s && !s.i && s.q < 1, pq = s ? terrazza ? s.q : Math.round(s.q * 24) : 0, /* la terrazza segue l'anno esatto: ci si cammina sopra */ firma = s ? s.i + '/' + pq + certo : '-'; o.stato = s; if (firma === o.firma) continue; o.firma = firma; butta(o.gruppo); o.gruppo = null; cambiato = true; if (!s) continue;
    const f = s.f, G = f.glb && GLB[f.glb], col = q => certo ? rgb(PROVE[q.prova]) : null, K = new Kit(); K.forza = col(f);
    const e = G ? { top: G.q0 + (f.glb === 'consoli' && !f.camp ? 32.5 : G.top), corpo: G.q0 + 30 } : MODELLI[f.modello](K, o, f); o.top = e.top;
    if (G && o.castello) { const n = o.fasi.findIndex(q => q.da === f.da); o.solidi = o.parti.filter(z => z.tipo !== 'cinta' && (!z.f || z.f.includes(n))); } // il modello di Blender non passa dal generatore: gli ingombri si danno qui
    const intero = q => { if (q.glb && GLB[q.glb]) return copiaGLB(q.glb, q.via || [], null, col(q)); const k = new Kit(); k.forza = col(q); MODELLI[q.modello](k, o, q); return k.gruppo(); };
    if (s.q < 1) { // cantiere: il modello finito è tagliato alla quota raggiunta; ciò che c'era prima resta in piedi
      const base = f.solo ? e.corpo : (o.id === 'piazza' ? o.min : o.max - 1), q = lerp(base, e.top, s.q), pl = [new T3.Plane(new T3.Vector3(0, -1, 0), q - ZERO)], pre = o.fasi[s.i - 1], uguale = pre && pre.glb && pre.glb === f.glb && !f.solo; o.gruppo = new T3.Group();
      /* la terrazza in cantiere non si taglia: il taglio toglieva il piano, e chi ci camminava restava per aria. La si riempie fino alla quota di oggi */
      if (terrazza) { const k = new Kit(); k.forza = col(f); MODELLI[f.modello](k, o, { ...f, liv: f.liv * s.q }); o.gruppo.add(k.gruppo()); } else if (uguale) o.gruppo.add(intero(pre)); else {
        if (G) o.gruppo.add(copiaGLB(f.glb, (f.via || []).concat(f.solo ? [] : ['scala']), pl, col(f))); else { const mm = {}; for (const n in K.g) { mm[n] = M[n].clone(); mm[n].clippingPlanes = pl; mm[n].clipShadows = true; } const g = K.gruppo(mm); g.children.forEach(x => { x.userData.mio = 1; }); o.gruppo.add(g); }
        if (/consoli|bargello|capitano/.test(f.glb || '') && G && !f.solo && q < e.top - 4) { const k = new Kit(); k.forza = col(f); testaMuro(k, o.P, q, f.glb === 'consoli' ? 2.2 : 1); o.gruppo.add(k.gruppo()); }
        if (pre && !f.solo && !pre.fino) o.gruppo.add(intero(pre)); }
      const K2 = new Kit(); if (!f.solo) { ponteggio(K2, ccw(rett(o.r.c, o.r.u, o.r.v, o.r.L + .6, o.r.W + .6)), Math.min(q, o.max + 30)); if (o.imp > 6) gru(K2, [o.C[0] + o.r.v[0] * (o.r.W / 2 + 6), o.C[1] + o.r.v[1] * (o.r.W / 2 + 6)], q); } else { const F = latoVerso(ccw(rett(o.r.c, o.r.u, o.r.v, o.r.L * .98, o.r.W * .84)), versoAz(o.fronte)), E = [(F.b[0] - F.a[0]) / F.L, (F.b[1] - F.a[1]) / F.L], n = [E[1], -E[0]]; ponteggio(K2, ccw(rett([F.a[0] + E[0] * 3.4 - n[0] * 3.4, F.a[1] + E[1] * 3.4 - n[1] * 3.4], E, n, 5.6, 5.6)), q, e.corpo); } o.gruppo.add(K2.gruppo());
    } else o.gruppo = G ? intero(f) : K.gruppo();
    o.gruppo.traverse(x => { x.userData.mon = o; }); S.add(o.gruppo); }
  uCorte.value = y >= CORTI.ducale.da && mon.ducale.stato ? 1 : 0; uDuomo.value = mon.duomo.stato ? 1 : 0; rampaDucale(); pensile();
  for (const b of ponti) b.g.visible = y >= b.da;
  // case
  const coperte = new Set(); for (const o of monum) if (o.stato && o.stato.f.glb && GLB[o.stato.f.glb]) GLB[o.stato.f.glb].copre.forEach(i => coperte.add(i));
  const dv = mon.duomo_v, assi = assiMura(y).concat(window.Palizzata ? window.Palizzata.assi(y) : []); /* nel passato dove passa il muro la casa non c'è */ stati = case_.map(k => k.sott || coperte.has(k.i) || dv.stato && (dentro(dv.P, ...k.C) || dist(k.C, dv.C) < 13) || y !== OGGI && sottoMura(k, assi) ? null : statoCasa(k, y)); const fc = stati.map(s => s ? s.st[0] + s.pi + (s.q < 1 ? s.q.toFixed(2) : '') + (s.ab || '') : '.').join('') + certo + (y < 1600) + (y > 1750) + (y >= 1840) + (y === OGGI) + [1200, 1300, 1322, 1900].filter(a => y >= a).length;
  if (fc !== firmaC) { firmaC = fc; butta(gCase); vive = []; vicino_ = null; gCase = unisciCase(); S.add(gCase); volti(stati, certo); contenimento(vive); const d = () => { dipingi(vive, anno === OGGI); sporco = true; }; clearTimeout(tSuolo); if (tSuolo === null) { d(); tSuolo = 0; } else tSuolo = setTimeout(d, 110); cambiato = true; }
  verde(); monte();
  palizzata() && palizzata().anno(anno);
  paesi && paesi.anno(anno);
  mercato && mercato.anno(anno); popolo && popolo.anno(anno); borghi && borghi.anno(anno); poderi && poderi.anno(anno);
  const fm = Object.keys(MURA).map(f => statoMura(f, y).toFixed(2)).join() + (y >= 1290 ? Math.min(y, 1328) : 0) + certo + (y === OGGI) + (window.Palizzata ? y < window.Palizzata.a : '') + varchi.map(o => o.stato ? 1 : 0).join('') + vieAl(y).reduce((a, s) => a + s.P.length, 0) + '/' + vive.length + '/' + monum.filter(o => o.stato).length; if (fm !== firmaM) { firmaM = fm; butta(gMura); const K = new Kit(); muraK(K, y, certo); gMura = K.gruppo(); S.add(gMura); cambiato = true; }
    if (cambiato) R.shadowMap.needsUpdate = true; sporco = true;
  { const pz = mon.piazza.stato, f = ponti.filter(b => b.da <= anno).length + '/' + (pz ? pz.i + ':' + pz.q.toFixed(2) : '-'); if (f !== firmaP) { firmaP = f; TER.appoggia(quota); sporco = true; } } // strade di campagna e percorsi poggiano su ciò che si calpesta
}

/* ---------- kit: pezzi 3D solo vicino a chi guarda, altrove bastano quelli dipinti ---------- */
const pezzi = {}, TINTE = { modanatura: '#d6cab0', vetro: '#211c19', legno: '#6a4b30', bronzo: '#3b3a34', marrone: '#6b3f28', verde: '#8d9a93', infisso: '#cbb799', pietra: '#c4b697', coppi: '#a95e44' }; let vicino_ = null;
function preparaKit() { const mt = new T3.MeshLambertMaterial({ vertexColors: true }); if (CA) { CA.kit(mt); Object.assign(TINTE, { modanatura: '#c5b597', pietra: '#baa98b' }); /* conci solo poco più chiari del muro */ } for (const o of GLB.kit.scena.children) { const p = [], n = [], c = []; o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh) return; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = g.attributes.position, N = g.attributes.normal, k = rgb(TINTE[m.material.name.split('.')[0]] || '#ffffff'); for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(...k); } });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); const I = new T3.InstancedMesh(g, mt, 2600); I.count = 0; I.frustumCulled = false; I.receiveShadow = true; I.castShadow = /bottega|comignolo/.test(o.name); I.setColorAt(0, new T3.Color(1, 1, 1)); S.add(I); pezzi[o.name] = I; } }
function posaKit(x, y, raggio) { const sag = [...(mercato && mercato.sagome ? mercato.sagome() : []), ...(popolo && popolo.sagome ? popolo.sagome() : [])]; if (!GLB.kit || vicino_ && Math.hypot(x - vicino_[0], y - vicino_[1]) < 22 && vicino_[2] === raggio && vicino_[3] === sag.length) return; vicino_ = [x, y, raggio, sag.length];
  /* al piano terra, dove è appoggiata una bottega, la casa non ha porte né tettoie sue: si intersecavano con gli scaffali */
  /* porte e tettoie rimaste sotto il piano dove si cammina (facciate nel canale accanto a un ponte): se ne vedevano solo le cime */
  const affondata = v => /bottega|^p_|tamponata|morto/.test(v.k) && quota(v.p[0] + v.e[1] * .8, v.p[1] - v.e[0] * .8) - v.y > .9;
  /* una porta che dà contro le mura o contro un monumento, a meno di un passo e mezzo, non si posa */
  const murata = v => /bottega|^p_|tamponata|morto/.test(v.k) && [.6, 1.2].some(k => { const p = [v.p[0] + v.e[1] * k, v.p[1] - v.e[0] * k]; return nelMuro(...p) || monPoli.some(z => Math.abs(z[0][0] - p[0]) < 90 && Math.abs(z[0][1] - p[1]) < 90 && dentro(z, ...p)); });
  const coperto = v => v.k !== 'lampione' && sag.some(q => { const dx = v.p[0] - q.c[0], dy = v.p[1] - q.c[1], lungo = dx * -q.n[1] + dy * q.n[0]; return Math.abs(dx * q.n[0] + dy * q.n[1]) < .8 && Math.abs(lungo) < q.mezzo + (v.k === 'bottega' ? 2 : 1.3) * v.s && v.y < quota(q.c[0] + q.n[0], q.c[1] + q.n[1]) + 2.8; }); const mx = new T3.Matrix4(), cl = new T3.Color(), t = certo ? rgb(PROVE.ipo) : [1, 1, 1]; for (const k in pezzi) pezzi[k].count = 0;
  for (const v of vani.concat(vaniVolti)) { if (Math.abs(v.p[0] - x) > raggio || Math.abs(v.p[1] - y) > raggio) continue; if (v.k === 'lampione' && anno !== OGGI || coperto(v) || affondata(v) || murata(v)) continue; const I = pezzi[v.k === 'bottega' && anno > 1750 ? 'negozio' : v.k]; if (!I || I.count >= 2600) continue; const [ex, ey] = v.e; mx.set(ex * v.s, 0, ey, v.p[0], 0, 1, 0, v.y - ZERO, -ey * v.s, 0, ex, -v.p[1], 0, 0, 0, 1); I.setMatrixAt(I.count, mx); I.setColorAt(I.count, cl.setRGB(t[0] * v.t, t[1] * v.t, t[2] * v.t)); I.count++; }
  for (const k in pezzi) { window.Fluidita.soloUsate(pezzi[k]); pezzi[k].instanceMatrix.needsUpdate = true; pezzi[k].instanceColor.needsUpdate = true; }
  CA && CA.vicino(vani.concat(vaniVolti).filter(v => !coperto(v)), x, y, Math.min(raggio, 60), t); }

/* ---------- camera: volo e camminata ---------- */
const orb = new T3.OrbitControls(cam, tela); orb.enableDamping = true; orb.dampingFactor = .08; orb.maxPolarAngle = 1.5; orb.minDistance = 25; orb.maxDistance = 22000; orb.zoomSpeed = .7; orb.addEventListener('change', () => { sporco = true; }); tela.addEventListener('wheel', () => { volo = null; if (corsa) { corsa = null; suCorsa(); } }, { passive: true });
const quota = (x, y) => { if (nelPensile(x, y)) return PENSILE.y; if (nelPiazzale(x, y) && !inCorte('ducale', x, y)) return quotaPiazzale(x, y); for (const id in CORTI) if (mon[id] && mon[id].stato && inCorte(id, x, y)) return CORTI[id].y; const p = mon.piazza; if (p.stato && dentro(p.P, x, y)) { const h = p.stato.i ? LIV : lerp(p.min, LIV, p.stato.q); return Math.max(h, terra(x, y)); } for (const b of ponti) { if (b.da > anno) continue; const dx = x - b.c[0], dy = y - b.c[1]; if (Math.abs(dx * b.u[0] + dy * b.u[1]) < b.L / 2 && Math.abs(dx * b.v[0] + dy * b.v[1]) < b.W / 2) { const t = terra(x, y); if (b.h <= t) return t; if (b.h - t > 1.1) return b.h; return lerp(t, b.h, stringi(Math.min(b.L / 2 - Math.abs(dx * b.u[0] + dy * b.u[1]), b.W / 2 - Math.abs(dx * b.v[0] + dy * b.v[1])) / 1.4, 0, 1)); } } let h = terra(x, y) - (TER.scavo ? TER.scavo(x, y) : 0); for (const q of lastre.get(Math.floor(x / 8) + ',' + Math.floor(y / 8)) || []) if (dentro(q.P, x, y)) { const ex = q.b[0] - q.a[0], ey = q.b[1] - q.a[1]; h = Math.max(h, lerp(q.ha, q.hb, stringi(((x - q.a[0]) * ex + (y - q.a[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1))); } return h; }; /* sul bordo dell'impalcato si sale in rampa, non a scalino */
let modo = 'volo', yaw = 0, pitch = 0, pos = [0, 0], volo = null; const tasti = new Set();
/* vie che passano sotto un palazzo: assi dei passaggi aperti nei modelli di Blender */
const SOTTO = { tiratori: [[[-88.4, -78.6], [-54.7, -126.8], 2.1]], ducale: [[[113.2, 64.3], [69.2, 111.3], 2.4]] }; /* l’asse del voltone ducale sta a metà fra i suoi due muri (misurati sul modello) */
/* dentro e davanti al voltone niente muretti né strisce di mattoni: sporgevano nel passaggio */
const alVoltone = p => vicinoSeg(p, [119.5, 57.5], [61, 119.8]) < 4.5;
const passaSotto = (id, x, y) => (SOTTO[id] || []).some(v => { const r = v[v.length - 1]; for (let i = 1; i < v.length - 1; i++) { const a = v[i - 1], b = v[i], l = dist(a, b), t = stringi(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l, 0, l); if (Math.hypot(a[0] + (b[0] - a[0]) * t / l - x, a[1] + (b[1] - a[1]) * t / l - y) < r) return true; } return false; });
const nelVolto = (x, y) => volte.some(v => { const dx = v.b[0] - v.a[0], dy = v.b[1] - v.a[1], t = stringi(((x - v.a[0]) * dx + (y - v.a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(v.a[0] + dx * t - x, v.a[1] + dy * t - y) < .9; });
/* interni che si percorrono: l’androne e la corte del Palazzo Ducale, al livello del loro pavimento (le misure sono quelle del modello) */
const CORTI = { ducale: { y: 553, da: 1476, parti: (() => { const e = [.659, -.752], m = [.752, .659], c = [106.86, 110.2], C = (a, b) => [c[0] + e[0] * a + m[0] * b, c[1] + e[1] * a + m[1] * b], a = [117.1, 97], t = [.674, .739], n = [.739, -.674], L = (u, d) => [a[0] + t[0] * u + n[0] * d, a[1] + t[1] * u + n[1] * d];
  return [[C(-8.2, -5.45), C(8.2, -5.45), C(8.2, 5.45), C(-8.2, 5.45)], [L(.6, .5), L(3.6, .5), L(3.6, -8.6), L(.6, -8.6)]]; })() } };
/* la strettoia fra il Palazzo Ducale e il Duomo, dal vicolo alla via che sale a Porta Sant'Ubaldo: il colle (maglia del rilievo di 10 m) la riempiva di gobbe,
   muretti a mozziconi e uno scalino davanti al portale. Si raccorda con una superficie liscia che parte dalle quote che ci sono ai bordi, si appoggia alle
   facciate e tiene in piano le soglie dei due portali che si fronteggiano: quello del palazzo (553 m, come la corte) e quello del Duomo, col suo ripiano. Il dislivello è vero: resta una rampa. Forma e quote sono una STIMA */
const uCorte = { value: 0 }, uDuomo = { value: 0 }, sogliaDucale = (u, d) => [117.1 + .674 * u + .739 * d, 97 + .739 * u - .674 * d];
const PIAZZALE = [[119.1, 87.4], [117.1, 97], [127.6, 108.5], [126.5, 113.5], [134, 113.5], [141, 106], [132.8, 101], [124, 90.4]];
const nelPiazzale = (x, y) => x > 117 && x < 141 && y > 87 && y < 114 && dentro(PIAZZALE, x, y);
const alPiazzale = (x, y) => nelPiazzale(x, y) || PIAZZALE.some((a, i) => vicinoSeg([x, y], a, PIAZZALE[(i + 1) % PIAZZALE.length]) < 1.3); /* con un margine: lì niente muretti */
/* la superficie: su una griglia di mezzo metro ogni punto libero è la media dei vicini (equazione di Laplace); fuori dal contorno vale la quota di prima,
   contro le facciate non si impone niente. Una versione per ogni combinazione di Duomo e Palazzo Ducale in piedi */
const RAC = { x0: 114, y0: 84, p: .5, nx: 62, ny: 66 }, raccordi = [];
const quale = () => (uCorte.value ? 1 : 0) + (mon.duomo && mon.duomo.stato ? 2 : 0);
function raccordo() { const k_ = quale(), d = k_ & 1, du = k_ & 2; if (raccordi[k_]) return raccordi[k_];
  const { x0, y0, p, nx, ny } = RAC, h = new Float32Array(nx * ny), tipo = new Uint8Array(nx * ny) /* 0 fisso, 1 libero, 2 dentro un edificio */;
  const muri_ = [du && mon.duomo.P, d && mon.ducale.P].filter(Boolean);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = x0 + i * p, y = y0 + j * p, ru = .674 * (x - 117.1) + .739 * (y - 97), rd = .739 * (x - 117.1) - .674 * (y - 97);
    const su_ = .64 * (132.8 - x) + .768 * (101 - y), fu = -.768 * (x - 132.8) + .64 * (y - 101); /* lungo la facciata del Duomo da monte, e in fuori */
    h[k] = terra(x, y);
    if (d && ru > .2 && ru < 4 && rd > -.6 && rd < 1.4) h[k] = 553; /* il ripiano davanti al portale */
    else if (du && su_ > 4.6 && su_ < 12 && fu > -.3 && fu < 2.6) h[k] = 553.3; /* davanti al ripiano che il modello del Duomo ha già (cima a 553,4: tools/blender/monumenti.py) */
    else if (muri_.some(P => dentro(P, x, y))) tipo[k] = 2; else if (nelPiazzale(x, y)) tipo[k] = 1; }
  for (let giro = 0; giro < 700; giro++) for (let k = 0; k < h.length; k++) if (tipo[k] === 1) { let t = 0, n = 0; for (const q of [k - 1, k + 1, k - nx, k + nx]) if (tipo[q] !== 2) { t += h[q]; n++; } if (n) h[k] += 1.8 * (t / n - h[k]); }
  /* le caselle dentro i muri prendono la quota di quelle accanto, o il bordo calerebbe verso il terreno di sotto */
  for (let giro = 0; giro < 3; giro++) { const fatte = []; for (let k = nx; k < h.length - nx; k++) if (tipo[k] === 2) { let t = 0, n = 0; for (const q of [k - 1, k + 1, k - nx, k + nx]) if (tipo[q] !== 2) { t += h[q]; n++; } if (n) fatte.push([k, t / n]); } for (const [k, v] of fatte) { h[k] = v; tipo[k] = 0; } }
  return raccordi[k_] = { h, tipo }; }
const quotaPiazzale = (x, y) => { const { x0, y0, p, nx } = RAC, h = raccordo().h, u = (x - x0) / p, v = (y - y0) / p, i = Math.floor(u), j = Math.floor(v), k = j * nx + i, a = u - i, b = v - j; return lerp(lerp(h[k], h[k + 1], a), lerp(h[k + nx], h[k + nx + 1], a), b); };
const inCorte = (id, x, y) => { const c = CORTI[id]; return !!c && anno >= c.da && c.parti.some(p => dentro(p, x, y)); };
const gRampe = []; function rampaDucale() { const k_ = quale(), d = k_ & 1; gRampe.forEach((g, i) => { if (g) g.visible = i === k_; }); if (gRampe[k_]) return; const K = new Kit(), col = rgb('#c4b9a4'), legno = rgb('#5d4330');
  /* selciato a quadretti di mezzo metro, ritagliati dal contorno */
  const taglia_ = (P, asse, v, k) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length], da = (a[asse] - v) * k, db = (b[asse] - v) * k, o = da <= 0 ? [a] : []; if (da * db < 0) { const t = da / (da - db); o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } return o; });
  for (let y = 87; y < 114; y += .5) for (let x = 117; x < 141; x += .5) { const F = taglia_(taglia_(taglia_(taglia_(PIAZZALE, 0, x, -1), 0, x + .5, 1), 1, y, -1), 1, y + .5, 1); for (let i = 1; i + 1 < F.length; i++) { const v = [F[0], F[i], F[i + 1]], q = v.map(p => P3(p, quotaPiazzale(...p) + .03)), uv = v.map(p => [p[0] / 2.4, p[1] / 2.4]); K.tri('pietra', ...q, ...uv, col); K.tri('pietra', q[2], q[1], q[0], uv[2], uv[1], uv[0], col); } }
  /* l'orlo si chiude sul terreno attorno, o da sotto passa il cielo */
  for (let i = 0; i < PIAZZALE.length; i++) { const A = PIAZZALE[i], B = PIAZZALE[(i + 1) % PIAZZALE.length], n = Math.ceil(dist(A, B) * 2); for (let j = 0; j < n; j++) { const a = [lerp(A[0], B[0], j / n), lerp(A[1], B[1], j / n)], b = [lerp(A[0], B[0], (j + 1) / n), lerp(A[1], B[1], (j + 1) / n)], ha = quotaPiazzale(...a), hb = quotaPiazzale(...b), ta = terra(...a), tb = terra(...b), ba = Math.min(ha, ta) - 1.2, bb = Math.min(hb, tb) - 1.2; parete(K, a, b, ba, bb, ha, hb, col); parete(K, b, a, bb, ba, hb, ha, col);
    /* un listello appena sotto il bordo, a cavallo del contorno: fra il suolo ritagliato e il selciato restava una fessura da cui passava il cielo */
    const e = [b[0] - a[0], b[1] - a[1]], w = .25 / (Math.hypot(...e) || 1), o = [-e[1] * w, e[0] * w], v = [P3([a[0] - o[0], a[1] - o[1]], ha - .04), P3([b[0] - o[0], b[1] - o[1]], hb - .04), P3([b[0] + o[0], b[1] + o[1]], hb - .04), P3([a[0] + o[0], a[1] + o[1]], ha - .04)], uv = [[0, 0], [.2, 0], [.2, .2], [0, .2]];
    for (const [i0, i1, i2] of [[0, 1, 2], [0, 2, 3], [2, 1, 0], [3, 2, 0]]) K.tri('pietra', v[i0], v[i1], v[i2], uv[i0], uv[i1], uv[i2], col); } }
  /* i due battenti, aperti nell'androne */
  if (d) for (const u of [.52, 3.68]) scatola(K, sogliaDucale(u, -.95), [.739, -.674], [.674, .739], 1.3, .1, 553, 555.7, legno, 'liscio');
  gRampe[k_] = K.gruppo(); S.add(gRampe[k_]); }
/* giardino pensile del Palazzo Ducale, a valle della facciata con gli arconi, al livello del Voltone. Contorno da OpenStreetMap; aiuole e piante sono uno schema nostro
   (lato lungo circa 36 m, profondità 16-20; L. Gambella dà 35,50 x 17). Il muro di contenimento è del 1492 (Gambella, p. 9); la quota, la forma delle aiuole prima di oggi e il punto d’accesso sono IPOTESI */
const nelGiardino = (u, d) => [73.3 + .659 * u - .752 * d, 95.4 - .752 * u - .659 * d];
const PENSILE = { da: 1477 /* non 1476: in quell’anno il «riparo delle pietre» della missione Studiolo cade qui dentro. Orti-giardini di Federico; il muro alto è del 1492 (Gambella) ma prima non sappiamo che forma avessero, e la porta nel modello c’è dal 1476 */, y: 542.6, P: [[73.3, 95.4], [60.8, 82.3], [86.5, 54.5], [98.7, 66.4]], parapetto: [0, 1, 2], // i lati col vuoto sotto
  /* aiuole: due file di tre, uno schema regolare nostro; u lungo la facciata, d verso valle */
  aiuole: [[2.5, 12.5], [14.5, 24.5], [26.5, 36]].flatMap(([a, b]) => [[2.4, 7.8], [9.8, 15.2]].map(([c, e]) => [[a, c], [b, c], [b, e], [a, e]].map(q => nelGiardino(...q)))),
  cipresso: nelGiardino(19.5, 12.5), cespugli: [[...nelGiardino(7.5, 12.5), 1], [...nelGiardino(31, 5), .7]] };
const lati_ = P => P.map((a, i) => [a, P[(i + 1) % P.length]]);
const VARCO = (() => { const q = (u, d) => [73.3 + .659 * u + .752 * d, 95.4 - .752 * u + .659 * d]; return [q(19.5, -.6), q(22.5, -.6), q(22.5, 7), q(19.5, 7)]; })(); // la porta dal Voltone, come nel modello
const nelVarco = (x, y) => anno >= PENSILE.da && dentro(VARCO, x, y);
const nelPensile = (x, y) => anno >= PENSILE.da && (dentro(PENSILE.P, x, y) || dentro(VARCO, x, y));
const parapetto = (x, y) => anno >= PENSILE.da && PENSILE.parapetto.some(i => vicinoSeg([x, y], PENSILE.P[i], PENSILE.P[i + 1]) < .45);
let gPensile = null;
function pensile() { if (gPensile) { gPensile.visible = anno >= PENSILE.da; gAlto && riempi(gAlto, anno >= PENSILE.da ? alberoP : []); return; } if (anno < PENSILE.da) return;
  const K = new Kit(), G = PENSILE.y, P = PENSILE.P, muro = rgb('#c2b9a6'), ghiaia = rgb('#b3a58a'), prato = rgb('#6f8446'), bosso = rgb('#3f5a2c'), Q = ccw(P);
  piano(K, Q, G + .01, ghiaia, 'liscio');
  for (const i of PENSILE.parapetto) { const a = P[i], b = P[i + 1], l = dist(a, b), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = [-e[1], e[0]], giu = Math.min(terra(...a), terra(...b)) - 2;
    scatola(K, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e, v, l + .5, .7, giu, G, muro); scatola(K, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e, v, l + .4, .45, G, G + .95, muro); scatola(K, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e, v, l + .55, .6, G + .95, G + 1.07, rgb('#d8d0bd'), 'liscio'); }
  for (const A of PENSILE.aiuole) { const R = ccw(A); piano(K, R, G + .04, prato, 'liscio'); for (const [a, b] of lati_(A)) { const l = dist(a, b), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; scatola(K, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], e, [-e[1], e[0]], l + .2, .32, G, G + .42, bosso, 'liscio'); } }
  if (folto) { for (const [x, y, R] of PENSILE.cespugli) alberoP.push([x, y, G, R]); alberoP.push([...PENSILE.cipresso, G, 3]); }
  else { for (const [x, y, R] of PENSILE.cespugli) chioma(K, [x, y], G + R * .7, R, x); chioma(K, PENSILE.cipresso, G + 3, 1.8, 3); chioma(K, PENSILE.cipresso, G + 5.5, 1.3, 4); }
  gPensile = K.gruppo(); S.add(gPensile); gAlto && riempi(gAlto, alberoP); }
/* La pianta di un monumento è quella di oggi, ma in un altro anno il modello può essere più piccolo (la pieve prima di San Giovanni):
   si blocca solo dove sopra c'è davvero qualcosa, altrimenti resta una barriera invisibile. Si guarda dall'alto, a caselle di mezzo metro, una volta sola. */
const giu = new T3.Raycaster(), GIU = new T3.Vector3(0, -1, 0);
function occupaDavvero(o, x, y) { const g = o.gruppo; if (!g || !g.children.length) return true;
  const firma = o.firma + ':' + g.children.length + ':' + g.children[0].id; if (!o.sopra || o.sopra.firma !== firma) { g.updateMatrixWorld(true); o.sopra = { firma, celle: new Map() }; }
  const i = Math.round(x * 2), j = Math.round(y * 2), k = i * 65536 + j; let v = o.sopra.celle.get(k);
  if (v === undefined) { const h = quota(i / 2, j / 2) - ZERO; giu.set(new T3.Vector3(i / 2, h + 120, -j / 2), GIU); o.sopra.celle.set(k, v = giu.intersectObject(g, true).some(c => c.point.y > h + .8)); }
  return v; }
const ostacolo = (x, y, soloMuri) => parapetto(x, y) || nelMuro(x, y) || sbarrata(x, y) || paesi && paesi.ostacolo(x, y) || !soloMuri && (mercato && mercato.ostacolo(x, y) || popolo && popolo.ostacolo(x, y) || borghi && borghi.ostacolo(x, y) || poderi && poderi.ostacolo(x, y)) || !nelVolto(x, y) && vive.some(c => Math.abs(c.C[0] - x) < 45 && Math.abs(c.C[1] - y) < 45 && dentro(c.P, x, y) && !c.b.some(b => dentro(b, x, y))) || monum.some(o => o.stato && (o.castello ? (o.solidi || []).some(z => dentro(z.P, x, y) && !(z.b && dentro(z.b, x, y))) : o.geo === 'petroia' ? cintaPetroia(x, y) || Object.keys(CAST).some(k => k !== 'recinto' && dentro(CAST[k], x, y)) : !/porta|piazza|teatro/.test(o.stato.f.modello) && dentro(o.P, x, y) && !passaSotto(o.id, x, y) && !inCorte(o.id, x, y) && !nelVarco(x, y) && occupaDavvero(o, x, y)));

/* ---------- battenti alle porte ---------- */
/* In pace restano aperti. Durante un assedio si aprono solo al giocatore che è davanti, se nessun nemico è entro la soglia, e si richiudono alle sue spalle */
let assedioNemici = null, soglia = 40, davantiA = 11, suNegata = () => {};
const legno = telaTex(256, 256, (g, W, H) => { g.fillStyle = '#5a3f27'; g.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { const v = .82 + .32 * caso(i, 91); g.fillStyle = `rgb(${100 * v | 0},${71 * v | 0},${44 * v | 0})`; g.fillRect(i * 32 + 1, 0, 30, H); } g.fillStyle = '#2f2b27'; for (const y of [22, 118, 214]) { g.fillRect(0, y, W, 16); g.fillStyle = '#6b645b'; for (let x = 16; x < W; x += 32) g.fillRect(x - 3, y + 5, 6, 6); g.fillStyle = '#2f2b27'; } });
const matAnta = new T3.MeshLambertMaterial({ map: legno, side: T3.DoubleSide });
/* il vano si misura sul modello: la direzione in cui un raggio attraversa la porta, la luce, l'altezza, la faccia esterna */
function vanoPorta(o) { const g = terra(...o.C), rc = new T3.Raycaster(), tre = (p, h) => new T3.Vector3(p[0], h - ZERO, -p[1]), colpi = (p, d, far, h = g + 1.6) => { rc.set(tre(p, h), new T3.Vector3(d[0], 0, -d[1])); rc.far = far; return rc.intersectObject(o.gruppo, true); };
  o.gruppo.updateMatrixWorld(true); const at = (a, s, q) => [o.C[0] + Math.cos(a) * q - Math.sin(a) * s, o.C[1] + Math.sin(a) * q + Math.cos(a) * s], libero = (a, s) => !colpi(at(a, s, -12), [Math.cos(a), Math.sin(a)], 24).length;
  const angoli = []; for (let k = 0; k < 90; k++) { const a = k * Math.PI / 90; angoli.push([-.8, 0, .8].every(s => libero(a, s))); } if (!angoli.includes(true) || !angoli.includes(false)) return null;
  let meglio = [0, 0]; for (let k = 0, n = 0; k < 180; k++) { n = angoli[k % 90] ? n + 1 : 0; if (n > meglio[0]) meglio = [n, k]; } let a = (meglio[1] - (meglio[0] - 1) / 2) * Math.PI / 90;
  if (Math.cos(a) * o.C[0] + Math.sin(a) * (o.C[1] + 50) < 0) a += Math.PI; // il verso positivo guarda fuori città
  let s0 = 0, s1 = 0; while (s0 > -4 && libero(a, s0 - .15)) s0 -= .15; while (s1 < 4 && libero(a, s1 + .15)) s1 += .15;
  rc.set(tre(o.C, g + .5), new T3.Vector3(0, 1, 0)); rc.far = 12; const su_ = rc.intersectObject(o.gruppo, true)[0], h = su_ ? su_.distance + .5 : 4.6, f = colpi(at(a, s1 + .5, 12), [-Math.cos(a), -Math.sin(a)], 12)[0], faccia = f ? 12 - f.distance : 2.5;
  return { a, mezzo: (s0 + s1) / 2, W: s1 - s0 + .3, h: Math.min(h, 7), faccia }; }
function anteDi(o) { const m = o.glbVisto === o.gruppo && o.ante; if (m) return m; if (!o.gruppo || !o.stato || o.stato.f.glb && !GLB[o.stato.f.glb]) return o.ante || null;
  if (o.ante) S.remove(o.ante); o.glbVisto = o.gruppo; const v = vanoPorta(o); if (!v) return o.ante = null; const n = [Math.cos(v.a), Math.sin(v.a)], u = [-n[1], n[0]], q = v.faccia - .55, c = [o.C[0] + n[0] * q + u[0] * v.mezzo, o.C[1] + n[1] * q + u[1] * v.mezzo];
  return o.ante = battenti(c, u, v.W, v.h, terra(...c)); }
function battenti(c, u, largo, h, suolo) { const G = new T3.Group(), W = largo / 2, imposta = Math.max(2, h - W), v = { h };
  for (const k of [-1, 1]) { const sh = new T3.Shape(); sh.moveTo(0, 0); sh.lineTo(-k * W, 0); for (let i = 0; i <= 8; i++) { const u = 1 - i / 8; sh.lineTo(-k * W * u, imposta + (v.h + .15 - imposta) * Math.pow(u, .6)); } /* alta al centro; l'eccedenza resta nascosta nella muratura */ sh.lineTo(0, 0); const geo = new T3.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: false }); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.2, uv.getY(i) / 2.2); const anta = new T3.Mesh(geo, matAnta), perno = new T3.Group(); perno.position.x = k * W; perno.add(anta); perno.userData.k = k; G.add(perno); }
  G.position.set(c[0], suolo - ZERO, -c[1]); G.rotation.y = Math.atan2(u[1], u[0]); S.add(G); return G; }
function porteTick(dt) { const P = modo === 'passo' ? pos : null, N = assedioNemici ? assedioNemici() || [] : [];
  for (const o of varchi) if (o.ante && !porteCinta.includes(o)) o.ante.visible = false;
  for (const o of porteCinta) { const G = anteDi(o); if (o.ap === undefined) o.ap = 1; let apri = true, perche = null;
    if (assedioNemici) { const vicini = N.some(q => dist(q, o.C) < soglia), davanti = !!P && dist(P, o.C) < davantiA, dentroVarco = !!P && sulVarco(o, ...P) || !!cav && cav.stato === 'mano' && sulVarco(o, cav.x, cav.y);
      apri = davanti && !vicini || dentroVarco && o.ap > .6; if (davanti && vicini && !apri) perche = 'nemici vicini'; }
    if (perche && o.negata !== perche) suNegata({ id: o.id, nome: o.nome, motivo: perche }); o.negata = perche;
    const prima_ = o.ap; o.ap = stringi(o.ap + (apri ? 1 : -1) * dt / 1.3, 0, 1); o.chiusa = o.ap < .7;
    if (G) { G.visible = true; for (const p of G.children) p.rotation.y = -p.userData.k * o.ap * 1.45; } if (o.ap !== prima_) sporco = true; } }
const portePubbliche = { assedio(nemici, opz = {}) { assedioNemici = nemici || null; soglia = opz.soglia || 40; davantiA = opz.davanti || 11; for (const o of varchi) o.negata = null; sporco = true; },
  get inAssedio() { return !!assedioNemici; }, get stato() { return porteCinta.map(o => ({ id: o.id, nome: o.nome, pos: [...o.C], aperta: !o.chiusa, negata: o.negata || null })); }, set suNegata(f) { suNegata = f || (() => {}); } };
function vai(c, d = 170, az = 215, h = .55, ms = 1400) { if (modo === 'passo') vola(); const t = new T3.Vector3(c[0], quota(...c) - ZERO + 8, -c[1]), a = versoAz(az), p = new T3.Vector3(c[0] + a[0] * d, t.y + d * h, -(c[1] + a[1] * d)); if (!ms || matchMedia('(prefers-reduced-motion: reduce)').matches) { orb.target.copy(t); cam.position.copy(p); orb.update(); sporco = true; return; } const lungo = cam.position.distanceTo(p); volo = { t0: performance.now(), ms: Math.max(ms, Math.min(4200, 900 + lungo * .28)), arco: lungo > 1500 ? lungo * .16 : 0, a: cam.position.clone(), b: p, c: orb.target.clone(), d: t }; }
/* segue una strada dall'alto, dalla città a Petroia */
let corsa = null; function percorri(id, sec = 48) { const P = (TER.strade[id] || TER.vie[id]).P, L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + dist(P[i - 1], P[i])); if (modo === 'passo') vola(); volo = null; corsa = { P, L, s: 0, v: L[L.length - 1] / sec, h: null }; }
const lungo_ = (c, s) => { let i = 1; while (i < c.L.length - 1 && c.L[i] < s) i++; const t = stringi((s - c.L[i - 1]) / (c.L[i] - c.L[i - 1] || 1), 0, 1); return [lerp(c.P[i - 1][0], c.P[i][0], t), lerp(c.P[i - 1][1], c.P[i][1], t)]; };
/* terza persona e cavalcatura */
const fig = (window.creaFiguraAlta || window.creaFigura)(T3); fig.viso = 0; /* il protagonista tiene il viso del modello */ S.add(fig.gruppo);
let terza = true, sella = false, meta = null, verso = 0, stacco = 4.5;
const traCase = () => vive.some(c => Math.abs(c.C[0] - pos[0]) < 25 && Math.abs(c.C[1] - pos[1]) < 25);
function vista() { terza = !terza; sporco = true; }
/* il cavallo del giocatore. cav undefined: esplorazione libera, si monta dove si vuole. null: non ne ha.
   { stato: 'sella' | 'mano' | 'legato', x, y, yaw }: si sale solo dov'è, sceso lo si porta a mano o lo si lega */
let cav, scia = [];
const destriero = (window.creaFiguraAlta || window.creaFigura)(T3), palo = new T3.Mesh(new T3.CylinderGeometry(.07, .09, 1.2, 6), new T3.MeshLambertMaterial({ color: 0x2a1a0c })); S.add(destriero.gruppo, palo); destriero.gruppo.visible = palo.visible = false;
const accanto = () => !!cav && Math.hypot(cav.x - pos[0], cav.y - pos[1]) < (cav.stato === 'mano' ? 6 : 3.5);
function monta() {
  if (sella) { sella = false; if (cav) { cav = { stato: 'mano', x: pos[0], y: pos[1], yaw: verso }; scia = []; const l = [pos[0] - Math.cos(yaw) * 1.2, pos[1] + Math.sin(yaw) * 1.2]; if (!ostacolo(...l) && !tocchi(l, .35) && !nelMuro((l[0] + pos[0]) / 2, (l[1] + pos[1]) / 2)) pos = l; } /* si smonta di fianco */ }
  else if (cav === undefined) sella = true;
  else if (accanto()) { pos = [cav.x, cav.y]; cav.stato = 'sella'; sella = true; scia = []; }
  else return;
  if (sella) terza = true; hq = null; sporco = true;
}
/* lega il cavallo dov'è, o lo slega se gli si è accanto */
function lega() { if (sella || !cav || cav.stato === 'legato' && !accanto()) return false; cav.stato = cav.stato === 'mano' ? 'legato' : 'mano'; scia = []; sporco = true; return true; }
/* a piedi: segue sui passi di chi lo conduce, così non taglia attraverso le case */
/* ---------- movimento ----------
   Il corpo ha un ingombro (cerchio e muso), il passo si spezza in tratti di 20 cm perché non salti i muri sottili,
   contro un muro di sbieco si scivola. Chi si trova dentro un ostacolo viene messo fuori dal lato da cui sta, non lasciato libero. */
/* ciò che è disegnato ferma: muretti, parapetti, scale esterne, spallette e ogni faccia ripida che a 70 cm da terra sta davanti a chi passa,
   anche dove non c'è una pianta per ostacolo(). Si lavora a celle di 8 m, solo dove si va */
const pieni = { firma: '', maglie: [], celle: new Map() };
function solidiScena() { const esclusi = new Set([palizzata_ && palizzata_.G /* la ferma già palizzata.js */, TER.gruppo, fig.gruppo, destriero.gruppo, palo, mTerra, mCentro, volta, gVerde]); for (const o of [...varchi, ...postierle]) o.ante && esclusi.add(o.ante);
  const L = [], guarda = o => { if (o.userData.persona) return; /* le persone non sono muri: ci pensa folla.js */ if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible && o.geometry.attributes.position) L.push(o); o.children.forEach(guarda); };
  for (const f of S.children) if (!esclusi.has(f) && f.visible) guarda(f);
  const firma = L.length + ':' + L.reduce((a, o) => a + o.id, 0); if (firma === pieni.firma) return; pieni.firma = firma; pieni.celle.clear(); S.updateMatrixWorld(true);
  pieni.maglie = L.map(o => { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); return { o, b: o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), c: null }; }); }
/* i triangoli ripidi di una maglia, divisi per cella (una volta sola per maglia) */
function smista(m) { m.c = new Map(); const P = m.o.geometry.attributes.position, I = m.o.geometry.index, N = I ? I.count : P.count, a = new T3.Vector3(), b = new T3.Vector3(), c = new T3.Vector3(), n = new T3.Vector3(), t = new T3.Vector3();
  for (let i = 0; i + 2 < N; i += 3) { a.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(m.o.matrixWorld); b.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(m.o.matrixWorld); c.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(m.o.matrixWorld);
    n.subVectors(b, a).cross(t.subVectors(c, a)); if (Math.abs(n.y) > .5 * n.length()) continue; const tri = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
    for (let u = Math.floor(Math.min(a.x, b.x, c.x) / 8); u <= Math.floor(Math.max(a.x, b.x, c.x) / 8); u++) for (let v = Math.floor(Math.min(-a.z, -b.z, -c.z) / 8); v <= Math.floor(Math.max(-a.z, -b.z, -c.z) / 8); v++) { const k = u + ',' + v; (m.c.get(k) || m.c.set(k, []).get(k)).push(tri); } } }
function cella(u, v) { const k = u + ',' + v; let L = pieni.celle.get(k); if (L) return L; L = [];
  for (const m of pieni.maglie) { if (m.b.max.x < u * 8 || m.b.min.x > u * 8 + 8 || -m.b.min.z < v * 8 || -m.b.max.z > v * 8 + 8) continue; if (!m.c) smista(m);
    for (const t of m.c.get(k) || []) { const d = [0, 3, 6].map(i => t[i + 1] - (quota(t[i], -t[i + 2]) - ZERO + .7)), x = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (d[i] > 0 !== d[j] > 0) { const q = d[i] / (d[i] - d[j]); x.push(t[i * 3] + (t[j * 3] - t[i * 3]) * q, -(t[i * 3 + 2] + (t[j * 3 + 2] - t[i * 3 + 2]) * q)); } } if (x.length === 4) L.push(x); } }
  pieni.celle.set(k, L); return L; }
function pieno(x, y) { for (let u = Math.floor((x - .12) / 8); u <= Math.floor((x + .12) / 8); u++) for (let v = Math.floor((y - .12) / 8); v <= Math.floor((y + .12) / 8); v++) for (const [ax, ay, bx, by] of cella(u, v)) { const dx = bx - ax, dy = by - ay, t = stringi(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1), px = ax + dx * t - x, py = ay + dy * t - y; if (px * px + py * py < .0144) return true; } return false; }
const urta = (x, y) => ostacolo(x, y) || !nelVarco(x, y) && pieno(x, y); /* nella porta del giardino la sezione della facciata, tagliata fra due quote diverse, chiudeva un vano aperto; i fianchi li chiude l’impronta */
/* per chi cammina da sé: c'è posto per tutto il corpo, non solo per un punto? (le maglie piene si rileggono al più due volte al secondo) */
/* La risposta si tiene a caselle di 25 cm: la gente rifà sempre le stesse vie. Si butta se cambiano le maglie, e comunque ogni mezzo minuto (porte, banchi) */
let pieniLetti = -1e9, vuotata = 0, firmaLetta = ''; const noti = new Map();
const solido = (x, y) => { const t = performance.now(); if (t - pieniLetti > 500) { pieniLetti = t; solidiScena(); if (pieni.firma !== firmaLetta || t - vuotata > 30000) { firmaLetta = pieni.firma; vuotata = t; noti.clear(); } }
  const i = Math.round(x * 4), j = Math.round(y * 4), k = i * 65536 + j; let v = noti.get(k);
  if (v === undefined) { const u = i / 4, w = j / 4; noti.set(k, v = urta(u, w) || urta(u + .3, w) || urta(u - .3, w) || urta(u, w + .3) || urta(u, w - .3)); }
  return v; };
const occupato = (o, da, a) => !!folla && folla.occupato(o, da, a);
const GIRO = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
const tocchi = (p, r) => GIRO.reduce((n, [c, s]) => n + (urta(p[0] + c * r, p[1] + s * r) ? 1 : 0), 0);
function liberoVicino(p, r) { const dentroMuro = nelMuro(...p) || sbarrata(...p);
  for (let d = .25; d <= 30; d += d < 4 ? .25 : 1) for (let k = 0; k < 24; k++) { const q = [p[0] + Math.cos(k * Math.PI / 12) * d, p[1] + Math.sin(k * Math.PI / 12) * d]; if (urta(...q) || tocchi(q, r)) continue;
    let salta = false; if (!dentroMuro) for (let u = .2; u < d; u += .2) if (nelMuro(p[0] + (q[0] - p[0]) * u / d, p[1] + (q[1] - p[1]) * u / d)) { salta = true; break; } if (!salta) return q; }
  return null; }
/* il portale della corte ducale è stretto: chi lo imbocca fuori centro si fermava sullo stipite, e lo si accompagna verso la mezzeria */
function imbocca(dx, dy) { const rx = pos[0] - 117.1, ry = pos[1] - 97, u = .674 * rx + .739 * ry, d = .739 * rx - .674 * ry, l = Math.hypot(dx, dy); if (!uCorte.value || !l || u < -.6 || u > 4.8 || d < -9 || d > 2 || Math.abs(.739 * dx - .674 * dy) < .5 * l) return [dx, dy];
  const k = stringi((2.1 - u) * .9, -1.2, 1.2) * l, x = dx + .674 * k, y = dy + .739 * k, m = l / Math.hypot(x, y); return [x * m, y * m]; }
function muovi(dx, dy, aCavallo) { [dx, dy] = imbocca(dx, dy); const r = aCavallo ? .6 : .35, muso = aCavallo ? 1.1 : fig.gruppo.userData.spinge ? 1.8 /* la carriola arriva più avanti di chi la spinge */ : .45, lungo = Math.hypot(dx, dy); if (!lungo) return false;
  folla && folla.verso(dx / lungo, dy / lungo);
  solidiScena(); if (urta(...pos)) { const q = liberoVicino(pos, r); if (q) { pos = q; sporco = true; } }
  const N = Math.ceil(lungo / .2), prima_ = pos, ux = dx / lungo, uy = dy / lungo, passo = lungo / N, lim = TER.limiti; let gia = tocchi(pos, r);
  for (let i = 0; i < N; i++) { let fatto = false;
    for (const g of [0, .35, -.35, .75, -.75, 1.2, -1.2]) { const c = Math.cos(g), sn = Math.sin(g), vx = ux * c - uy * sn, vy = ux * sn + uy * c, l = passo * Math.max(c, .5), n = [stringi(pos[0] + vx * l, lim.x0 + 60, lim.x1 - 60), stringi(pos[1] + vy * l, lim.y0 + 60, lim.y1 - 60)];
      if (Math.abs(quota(...n) - quota(...pos)) > .6 || urta(...n) || urta(n[0] + vx * muso, n[1] + vy * muso) || folla && folla.blocca(pos, n, aCavallo || !!pilota)) continue; /* non si salta su né giù da un muro o da una sponda */ const t = tocchi(n, r); if (t > gia) continue; pos = n; gia = t; fatto = true; break; }
    if (!fatto) break; }
  return pos !== prima_; }
/* tra due punti si può andare dritti? con un po' di fianco, quanto basta al cavallo */
const dritto = (a, b) => { const l = dist(a, b), nx = l ? -(b[1] - a[1]) / l * .3 : 0, ny = l ? (b[0] - a[0]) / l * .3 : 0; solidiScena(); for (let u = .2; u < l; u += .2) { const x = a[0] + (b[0] - a[0]) * u / l, y = a[1] + (b[1] - a[1]) * u / l; if (urta(x, y) || urta(x + nx, y + ny) || urta(x - nx, y - ny)) return false; } return true; };
function conduci(dt) {
  destriero.gruppo.visible = !!cav && !sella; palo.visible = !!cav && !sella && cav.stato === 'legato'; if (!cav || sella) return;
  let fatto = 0;
  if (cav.stato === 'mano' && modo === 'passo') { const d = Math.hypot(cav.x - pos[0], cav.y - pos[1]);
    if (d > 15) { const q = [pos[0] - Math.sin(yaw) * 2, pos[1] - Math.cos(yaw) * 2], fuori = ostacolo(...q) || nelMuro((q[0] + pos[0]) / 2, (q[1] + pos[1]) / 2) ? pos : q; cav.x = fuori[0]; cav.y = fuori[1]; cav.yaw = yaw; scia = []; sporco = true; } // dopo un viaggio è di nuovo accanto
    else if (d < 2.4 && dritto([cav.x, cav.y], pos)) scia = [];
    else { if (dist(scia[scia.length - 1] || [cav.x, cav.y], pos) > .5) scia.push([...pos]);
      let lungo = 0, p = [cav.x, cav.y]; for (const q of [...scia, pos]) { lungo += dist(p, q); p = q; }
      for (let m = Math.min(lungo - 2.4, 14 * dt); m > 1e-4;) { const q = scia[0] || pos, l = Math.hypot(q[0] - cav.x, q[1] - cav.y), k = l > m ? m / l : 1; if (l > 1e-3) cav.yaw = Math.atan2(q[0] - cav.x, q[1] - cav.y); cav.x += (q[0] - cav.x) * k; cav.y += (q[1] - cav.y) * k; m -= l * k; fatto += l * k; if (k === 1) { if (!scia.length) break; scia.shift(); } } } }
  if (fatto > 0) sporco = true;
  const z = quota(cav.x, cav.y) - ZERO + suNastro([cav.x, cav.y]); destriero.gruppo.position.set(cav.x, z, -cav.y); destriero.gruppo.rotation.y = -cav.yaw; destriero.posa(dt ? fatto / dt : 0, dt, false, true);
  if (palo.visible) { const x = cav.x + Math.sin(cav.yaw) * 1.45, y = cav.y + Math.cos(cav.yaw) * 1.45; palo.position.set(x, quota(x, y) - ZERO + .6, -y); }
}
function parti(id) { const d = mon[id].C; let P = TER.vie[id].P; if (dist(P[0], d) < dist(P[P.length - 1], d)) P = [...P].reverse(); let i = 0; while (i < P.length - 2 && (ostacolo(...P[i]) || vive.some(c => dist(c.C, P[i]) < 45))) i++; let j = i + 1; while (j < P.length - 1 && dist(P[i], P[j]) < 30) j++;
  pos = [...P[i]]; yaw = verso = Math.atan2(P[j][0] - pos[0], P[j][1] - pos[1]); pitch = 0; volo = null; corsa = null; suCorsa(); modo = 'passo'; sella = terza = true; meta = id; hq = null; orb.enabled = false; cam.fov = 66; cam.updateProjectionMatrix(); TER.accendi(id); sporco = true; }
/* il nastro della strada accesa sta pochi centimetri sopra il suolo: chi ci passa, a piedi, in sella o il cavallo a mano, va posato lì sopra */
const suNastro = p => meta && TER.vie[meta].P.some((b, i, P) => { if (!i) return false; const a = P[i - 1], l = dist(a, b) || 1, t = stringi(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l, 0, l); return Math.hypot(a[0] + (b[0] - a[0]) * t / l - p[0], a[1] + (b[1] - a[1]) * t / l - p[1]) < 1.5; }) ? .12 : TER.sulNastro(p[0], p[1]);
function cammina() { let p = [orb.target.x, -orb.target.z], best = 1e9, q = p; for (const s of strade) if (s.d && (!s.s || s.n)) for (const k of s.P) { const e = dist(k, p); if (e < best && !ostacolo(...k)) { best = e; q = k; } } const pe = mon.petroia, vicinoP = dist(pe.C, p) < 400; if (!TER.inCitta(...p)) { best = 1e9; const via = TER.vie.petroia.P, capo = dist(via[0], pe.C) < dist(via[via.length - 1], pe.C) ? via[0] : via[via.length - 1], meta = vicinoP ? capo : p; for (const k in TER.vie) for (const r of TER.vie[k].P) { const e = dist(r, meta); if (e < best && (!vicinoP || e > 14) && !ostacolo(...r)) { best = e; q = r; } } } const dir = new T3.Vector3(); cam.getWorldDirection(dir); yaw = Math.atan2(dir.x, -dir.z); pitch = .05; pos = [...(best < 160 ? q : p)]; if (vicinoP) yaw = Math.atan2(pe.C[0] - pos[0], pe.C[1] - pos[1]); modo = 'passo'; verso = yaw; hq = null; orb.enabled = false; volo = null; cam.fov = 66; cam.updateProjectionMatrix(); sporco = true; }
function vola() { if (modo === 'volo') return; modo = 'volo'; fig.gruppo.visible = false; if (meta) { meta = null; TER.accendi(null); } orb.enabled = true; tasti.clear(); cam.fov = 48; cam.updateProjectionMatrix(); const g = quota(...pos) - ZERO; orb.target.set(pos[0], g + 5, -pos[1]); cam.position.set(pos[0] - Math.sin(yaw) * 130, g + 85, -pos[1] + Math.cos(yaw) * 130); orb.update(); sporco = true; }
let tr = null; tela.addEventListener('pointerdown', e => { tr = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; volo = null; if (corsa) { corsa = null; suCorsa(); } if (modo === 'passo') tela.setPointerCapture(e.pointerId); });
tela.addEventListener('pointermove', e => { if (!tr || modo !== 'passo') return; yaw -= (e.clientX - tr.x) * .0042; pitch = stringi(pitch + (e.clientY - tr.y) * .0036, -1.2, 1.2); tr.x = e.clientX; tr.y = e.clientY; sporco = true; });
const rag = new T3.Raycaster(); let suScelta = () => {}, suCorsa = () => {};
tela.addEventListener('pointerup', e => { const t = tr; tr = null; if (!t || Math.hypot(e.clientX - t.x0, e.clientY - t.y0) > 5) return; const b = tela.getBoundingClientRect(); rag.setFromCamera(new T3.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam);
  const h = rag.intersectObjects([gCase, gMura, mTerra, mCentro, ...monum.map(o => o.gruppo).filter(Boolean)], true)[0]; if (!h || h.object === mTerra || h.object === mCentro) return suScelta(null); if (h.object.userData.mon) return suScelta({ tipo: 'mon', o: h.object.userData.mon }); const t2 = h.object.userData.t[h.faceIndex]; if (typeof t2 === 'string') return suScelta({ tipo: 'mura', f: t2.slice(1) }); suScelta({ tipo: 'casa', c: case_[t2], s: stati[t2] }); });
tela.addEventListener('pointercancel', () => { tr = null; });
const mappa = { KeyW: 'su', ArrowUp: 'su', KeyS: 'giu', ArrowDown: 'giu', KeyA: 'sx', KeyD: 'dx', ArrowLeft: 'gs', ArrowRight: 'gd' };
addEventListener('keydown', e => { if (modo === 'passo' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|SELECT/.test(e.target.tagName)) { if (e.code === 'KeyV') vista(); if (e.code === 'KeyC') monta(); } if (modo !== 'passo' || !mappa[e.code] || /INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; e.preventDefault(); tasti.add(mappa[e.code]); if (e.shiftKey) tasti.add('corsa'); }); addEventListener('keyup', e => { tasti.delete(mappa[e.code]); if (e.key === 'Shift') tasti.delete('corsa'); }); addEventListener('blur', () => tasti.clear());
let ascolta = () => {}, prima = 0;
function misura() { const w = tela.clientWidth, h = tela.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); sporco = true; } const oss = new ResizeObserver(misura); oss.observe(tela);
/* il pilota: chi gioca (a piedi o in sella) segue da sé una strada; un tasto di movimento lo ferma.
   Lontano da Gubbio va più svelto del galoppo, perché il viaggio non duri mezz'ora. */
let pilota = null;
function guida(P, alla) { if (pilota) { const f = pilota.alla; pilota = null; f && f(false); } if (!P) return; /* si riparte dal tratto più vicino, puntando al suo capo avanti: i punti della via sono radi, e andare a quello più vicino poteva voler dire tornare indietro */
  let i = 0, m = 1e9; for (let k = 1; k < P.length; k++) { const u = P[k - 1], v = P[k], l = dist(u, v) || 1, t = stringi(((pos[0] - u[0]) * (v[0] - u[0]) + (pos[1] - u[1]) * (v[1] - u[1])) / (l * l), 0, 1), d = dist(pos, [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); if (d < m) { m = d; i = k; } } pilota = { P, i, alla }; tasti.clear(); }
function pilotaPasso() {
  const g = pilota; if (!g) return 0; if (tasti.has('su') || tasti.has('giu') || tasti.has('sx') || tasti.has('dx') || tasti.has('gs') || tasti.has('gd')) { guida(null); return 0; }
  while (g.i < g.P.length - 1 && dist(pos, g.P[g.i]) < 9) g.i++;
  const p = g.P[g.i]; if (g.i === g.P.length - 1 && dist(pos, p) < 10) { pilota = null; g.alla && g.alla(true); return 0; }
  yaw = Math.atan2(p[0] - pos[0], p[1] - pos[1]); sporco = true; return 1;
}
let hq = null; function ciclo(t) { requestAnimationFrame(ciclo); const dt = Math.min((t - prima) / 1000, .1); prima = t;
  if (volo) { const k = stringi((t - volo.t0) / volo.ms, 0, 1), e = k * k * (3 - 2 * k); cam.position.lerpVectors(volo.a, volo.b, e); cam.position.y += Math.sin(Math.PI * e) * (volo.arco || 0); orb.target.lerpVectors(volo.c, volo.d, e); sporco = true; if (k === 1) volo = null; }
  if (corsa) { const c = corsa, fine = c.L[c.L.length - 1]; c.s = Math.min(fine, c.s + c.v * dt); const o = lungo_(c, Math.min(fine, c.s + 260)), q = lungo_(c, Math.max(0, c.s - 240)); let h = 0; for (let k = -2; k < 5; k++) h = Math.max(h, terra(...lungo_(c, stringi(c.s + k * 90, 0, fine)))); h += 95 - ZERO; c.h = c.h === null ? h : lerp(c.h, h, Math.min(1, dt * 1.6));
    const a = new T3.Vector3(q[0], c.h, -q[1]), b = new T3.Vector3(o[0], terra(...o) - ZERO + 8, -o[1]), k = c.a ? Math.min(1, dt * 2.2) : 1; c.a = 1; cam.position.lerp(a, k); orb.target.lerp(b, k); sporco = true; if (c.s >= fine) { corsa = null; suCorsa(); } }
  if (modo === 'passo') { if (tasti.has('gs') || sella && tasti.has('sx')) yaw -= dt * 1.6; if (tasti.has('gd') || sella && tasti.has('dx')) yaw += dt * 1.6; const auto = pilotaPasso(), f = auto || tasti.has('su') - tasti.has('giu'), l = sella ? 0 : tasti.has('dx') - tasti.has('sx'); if (tasti.size) sporco = true; let passo = 0;
    if (f || l) { const svelto = tasti.has('corsa'); passo = !sella ? (svelto ? 9 : 4.2) : f < 0 ? 1.5 : svelto ? (traCase() ? 6 : 12) : traCase() ? 3.5 : 6; /* in sella: trotto, con Maiusc galoppo; tra le case più piano */ if (auto) passo = (sella ? 12 : 7) * (traCase() ? .5 : TER.inCitta(...pos) ? 1 : 2.5); const v = passo * dt; if (!muovi((Math.sin(yaw) * f + Math.cos(yaw) * l) * v, (Math.cos(yaw) * f - Math.sin(yaw) * l) * v, sella)) { if (pilota) pos = [...pilota.P[pilota.i]]; /* un ostacolo sul percorso calcolato: si passa oltre */ else passo = 0; }
      const dove = sella ? yaw : f < 0 ? yaw - Math.atan2(l, -f) : yaw + Math.atan2(l, f); verso += Math.atan2(Math.sin(dove - verso), Math.cos(dove - verso)) * Math.min(1, dt * 10); }
    else if (sella) verso = yaw;
    const suolo = quota(...pos) - ZERO + suNastro(pos), g = suolo + (sella ? 2.35 : terza ? 1.5 : 1.7); hq = hq === null ? g : lerp(hq, g, Math.min(1, dt * 9)); if (Math.abs(hq - g) > .01) sporco = true; cam.rotation.order = 'YXZ';
    fig.gruppo.visible = terza; if (terza) { fig.posa(passo, dt, sella); fig.gruppo.position.set(pos[0], suolo, -pos[1]); fig.gruppo.rotation.y = -verso;
      /* con la carriola si guarda di tre quarti e un poco più dall’alto, sennò il corpo la copre tutta */
      const spinge = fig.gruppo.userData.spinge, vista_ = yaw + (spinge ? .55 : 0); let p = stringi(pitch - (spinge ? .34 : .2), -1.2, .5); const ax = -Math.sin(vista_), ay = -Math.cos(vista_), lontano = sella ? 7 : 4.5; let libero = lontano; for (let d = .2; d <= lontano; d += .2) { const u = pos[0] + ax * d, v = pos[1] + ay * d; if (ostacolo(u, v, true) || pieno(u, v) || ostacolo(u - ay * .3, v + ax * .3, true) || ostacolo(u + ay * .3, v - ax * .3, true)) { libero = Math.max(.15, d - .45); break; } }
      /* se il muro è vicino la camera si avvicina e sale: non lo attraversa mai */
      stacco = libero < stacco ? libero : lerp(stacco, libero, Math.min(1, dt * 4)); if (Math.abs(stacco - libero) > .01) sporco = true; const stretto = stringi(1 - stacco / lontano, 0, 1); p = Math.max(-1.25, p - stretto * .8); const oriz = Math.min(stacco, lontano * Math.cos(p)), x = pos[0] - Math.sin(vista_) * oriz, y = pos[1] - Math.cos(vista_) * oriz; cam.position.set(x, Math.max(hq - Math.tan(p) * oriz, hq + stretto * 1.2, quota(x, y) - ZERO + .4), -y); cam.rotation.set(p, -vista_, 0); }
    else { cam.position.set(pos[0], hq, -pos[1]); cam.rotation.set(pitch, -yaw, 0); }
    } else { hq = null; cam.rotation.order = 'XYZ'; orb.update(); const g = terra(cam.position.x, -cam.position.z) - ZERO + 3; if (cam.position.y < g) cam.position.y = g; }
  conduci(dt); porteTick(dt);
  if (mercato && mercato.passo(dt, cam.position, modo === 'passo' ? pos : null)) sporco = true;
  if (popolo && popolo.passo(dt, cam.position, modo === 'passo' ? pos : null, orb.target)) sporco = true;
  if (borghi && borghi.passo(dt, cam.position, modo === 'passo' ? pos : null, orb.target)) sporco = true;
  if (poderi && poderi.passo(dt, cam.position, modo === 'passo' ? pos : null, orb.target)) { sporco = true; if (poderi.ombre()) R.shadowMap.needsUpdate = true; }
  if (folla && folla.passo(dt, modo === 'passo' ? pos : null, sella || !!pilota)) sporco = true; // dopo i moduli: sposta le figure di quanto si sono scansate
  if (TER.acque && TER.acque.passo(dt, modo === 'passo' ? pos[0] : orb.target.x, modo === 'passo' ? pos[1] : -orb.target.z)) sporco = true;
  fluidita.passo(cam, !sporco);
  if (!sporco) return; sporco = false; const f = modo === 'passo' ? cam.position : orb.target; { const lontano = modo === 'volo' && cam.position.distanceTo(orb.target) > 420; posaKit(lontano ? 1e6 : f.x, lontano ? 1e6 : -f.z, (modo === 'passo' ? 70 : 90) * Q.dettaglio); }
  { const d = modo === 'passo' ? 0 : cam.position.distanceTo(orb.target), nr = modo === 'passo' ? .25 : stringi(d * .006, .5, 40); if (Math.abs(cam.near - nr) > nr * .08) { cam.near = nr; cam.updateProjectionMatrix(); } volta.position.copy(cam.position); if (TER.larghezze(d)) sporco = true; S.fog.near = 1500 + d * 1.1; S.fog.far = 24000 + d * 2.6;
    if (TER.alberi(f.x, -f.z, d > 3000 ? 0 : d > 900 ? 1500 : 700)) R.shadowMap.needsUpdate = true; }
  const sx = Math.round(f.x / 120) * 120, sz = Math.round(f.z / 120) * 120; if (!sole.pronto || sole.target.position.x !== sx || sole.target.position.z !== sz) { sole.pronto = true; sole.target.position.set(sx, 20, sz); sole.position.set(sx - 170, 780, sz + 740); sole.target.updateMatrixWorld(); R.shadowMap.needsUpdate = true; }
  boschi && boschi.aggiorna(cam);
  R.render(S, cam); ascolta(); }
if (window.creaMercato) { mercato = creaMercato({ T3, S, case_, muri: (x, y) => ostacolo(x, y, true), quota: (x, y) => quota(x, y), solido, occupato, ZERO, ridisegna: () => { sporco = true; R.shadowMap.needsUpdate = true; } }); mercato.anno(anno); }
if (window.creaPopolo && mercato) { popolo = creaPopolo({ solido, occupato, T3, S, officina: mercato.officina, vie: () => vieAl(anno), ostacolo: (x, y) => ostacolo(x, y), muri: (x, y) => ostacolo(x, y, true), quota: (x, y) => quota(x, y), ZERO, ridisegna: () => { sporco = true; } }); popolo.anno(anno); }
/* i castelli in piedi nell'anno, per la loro piccola vita (borghi.js) */
if (window.creaBorghi && mercato) { borghi = creaBorghi({ solido, occupato, T3, S, officina: mercato.officina, castelli: () => monum.filter(o => (o.castello || o.id === 'petroia') && o.stato && !o.stato.f.rovina && o.gruppo).map(o => ({ id: o.id, C: o.C, P: o.P, gruppo: o.gruppo, firma: o.firma + '/' + o.gruppo.uuid, solidi: o.id === 'petroia' ? Object.keys(CAST).filter(k => k !== 'recinto').map(k => ({ P: CAST[k] })) : o.solidi || [] })), muri: (x, y) => ostacolo(x, y, true), quota: (x, y) => quota(x, y), ZERO, ridisegna: () => { sporco = true; } }); borghi.anno(anno); }
/* le case coloniche della piana e lungo le strade (poderi.js) */
if (window.creaPoderi && mercato) { const coppie10 = a => coppie(a); poderi = creaPoderi({ T3, S, officina: mercato.officina, TER, quota: (x, y) => TER.terra(x, y) /* fuori città non c'è altro da calpestare, ed è molto più svelto */, ZERO, case_: case_.map(k => k.C), mura: D.mura.flatMap(t => coppie10(t.p)), vietato: monum.map(o => ({ p: o.C, r: o.castello || o.id === 'petroia' ? 140 : 90 })), alberi: Array.from({ length: alberi.piana.count }, (_, i) => [alberi.piana.instanceMatrix.array[i * 16 + 12], -alberi.piana.instanceMatrix.array[i * 16 + 14]]) /* le case stanno nella piana: il bosco del monte non serve */, strade: () => carta().vie, ridisegna: () => { sporco = true; } }); poderi.anno(anno); }
/* le persone sono corpi solidi (folla.js); le missioni aggiungono i loro con citta.folla.aggiungi */
if (window.creaFolla) { folla = creaFolla({ muri: (x, y) => ostacolo(x, y), quota: (x, y) => quota(x, y), ridisegna: () => { sporco = true; } });
  for (const m of [() => popolo, () => mercato, () => borghi, () => poderi]) folla.aggiungi(l => { const q = m(); if (q && q.corpi) q.corpi(l); }); }
requestAnimationFrame(ciclo); misura();
let suModelli = () => {};
const rinfresca = () => { for (const o of monum) if (o.fasi.some(f => f.glb)) o.firma = ''; firmaC = firmaM = ''; const y = anno; if (y !== null) { anno = null; aggiorna(y); } };
(async () => { const L = ['consoli', 'kit', ...new Set(monum.flatMap(o => o.fasi.map(f => f.glb)).filter(g => g && g !== 'consoli'))]; let n = 0;
  // consoli (ha le texture) e kit per primi, poi quattro alla volta: ogni monumento si aggiorna appena il suo modello arriva
  const arrivati = new Set(); let attesa = null;
  const mostra = () => { attesa = null; for (const o of monum) if (o.fasi.some(f => arrivati.has(f.glb))) o.firma = ''; if ([...arrivati].some(id => GLB[id] && GLB[id].copre.size)) firmaC = ''; arrivati.clear(); const y = anno; if (y !== null) { anno = null; aggiorna(y); } };
  const uno = async id => { await leggi(id); suModelli(++n, L.length); arrivati.add(id); if (id === 'kit' && GLB.kit) { preparaKit(); rinfresca(); } else attesa = attesa || setTimeout(mostra, id === 'consoli' ? 0 : 300); await new Promise(r => setTimeout(r, 0)); };
  await uno('consoli'); await uno('kit'); const coda = L.slice(2); await Promise.all([0, 1, 2, 3].map(async () => { while (coda.length) await uno(coda.shift()); })); clearTimeout(attesa);
  rinfresca(); suModelli(L.length, L.length, true); })();
const luoghi = (window.LUOGHI || []).map(l => { const C = ll(...l.ll); return { ...l, C, top: terra(...C) + (l.acqua ? 2 : 12), luogo: 1, stato: { f: {}, q: 1 } }; });
/* nomi di vie, piazze e quartieri: antichi se noti per quell'anno (VIE in cronologia.js), altrimenti quello di oggi, detto tale */
for (const s of D.strade) if (s.n === 'Piazza 40 Martiri') s.n = 'Piazza Quaranta Martiri';
const VIE_N = new Map((window.VIE || []).filter(v => v.oggi).map(v => [v.oggi, v]));
const nomeDi = (v, oggi, y) => { if (y === OGGI) return v && v.zona || !oggi || /^davanti/.test(oggi) ? null : { nome: oggi, oggi }; const f = v && v.nomi.find(n => y >= n.da && (!n.fino || y < n.fino)); return f ? { ...f, oggi } : !oggi || v && !(D.strade.some(s => s.n === oggi)) ? null : { nome: 'oggi ' + oggi, oggi, ignoto: 1 }; };
const targhe = (() => { const o = [], per = {}; const metti = (C, v, oggi, imp) => o.push({ C, top: terra(...C) + (v && v.zona ? 22 : 1), via: 1, v, oggi, imp, zona: v && v.zona });
  for (const v of window.VIE || []) if (v.pos) metti(v.pos, v, v.oggi, v.imp);
  for (const s of D.strade) if (s.n && s.d && !(VIE_N.get(s.n) || {}).pos) (per[s.n] = per[s.n] || []).push(coppie(s.p));
  for (const n in per) { let resto = 0; const v = VIE_N.get(n), tot = per[n].reduce((a, P) => a + P.reduce((b, p, i) => b + (i ? dist(p, P[i - 1]) : 0), 0), 0), passo = Math.max(tot / Math.max(1, Math.round(tot / 90)), 5); resto = passo / 2; for (const P of per[n]) for (let i = 1; i < P.length; i++) { const l = dist(P[i], P[i - 1]); let t = resto; for (; t < l; t += passo) metti([lerp(P[i - 1][0], P[i][0], t / l), lerp(P[i - 1][1], P[i][1], t / l)], v, n, v ? v.imp : 1); resto = t - l; } }
  return o; })();
const viaQui = (x, y) => { let best = 7, n = null; for (const s of strade) if (s.d && s.n) for (let i = 1; i < s.P.length; i++) { const a = s.P[i - 1], b = s.P[i], l = dist(a, b) || 1, t = stringi(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l, 0, l), d = Math.hypot(a[0] + (b[0] - a[0]) * t / l - x, a[1] + (b[1] - a[1]) * t / l - y); if (d < best) { best = d; n = s.n; } } const p = mon.duomo.stato && dist([x, y], [112, 73]) < 8 && nomeDi(window.VIE.find(v => v.oggi === 'davanti al Duomo'), 'davanti al Duomo', anno); return p || (n ? nomeDi(VIE_N.get(n), n, anno) : null); };
const tmp = new T3.Vector3();
/* chi sta lavorando in quest'anno, per i suoni: [{ tipo, x, y }]; suColpo(f) la chiama a ogni martellata */
const mestieri = () => [...(mercato ? mercato.mestieri() : []), ...(popolo ? popolo.mestieri() : []), ...(borghi ? borghi.mestieri() : [])];
mestieri.suColpo = f => { if (mercato) mercato.colpo.f = f; };
/* per la carta del gioco: vie, mura, case e monumenti come sono nell'anno in corso */
const carta = () => ({ vie: vieAl(anno).filter(s => s.d && (anno === OGGI || s.n || !s.s)).map(s => s.P), /* prima di oggi niente vialetti senza nome */
  mercatale: anno >= 1200 && anno !== OGGI ? campoMercato() : null, mura: D.mura.filter(t => statoMura(t.f, anno) > 0), case: vive.map(c => c.P), monumenti: monum.filter(o => o.stato && o.P && !o.castello).map(o => o.P), castelli: monum.filter(o => (o.castello || o.id === 'petroia') && o.stato).map(o => ({ id: o.id, C: o.C })) });
return { guida, ostacolo, quota, get ponti() { return ponti.map(b => ({ c: b.c, u: b.u, L: b.L, W: b.W, da: b.da, visibile: b.g ? b.g.visible : null })); }, get guidato() { return !!pilota; }, carta, mestieri, get popolo() { return popolo; }, get folla() { return folla; }, solido, get borghi() { return borghi; }, get poderi() { return poderi; }, get mercato() { return mercato; }, boschi, porte: portePubbliche, aggiorna, vai, percorri, set suCorsa(f) { suCorsa = f; }, get corsa() { return !!corsa; }, ter: TER, terra, cammina, vola, vista, monta, parti, scena: S, lega, scuderia(c) { cav = c && { ...c }; sella = !!cav && cav.stato === 'sella'; if (sella) terza = true; scia = []; hq = null; sporco = true; }, get cavallo() { return cav && (sella ? { stato: 'sella', x: pos[0], y: pos[1], yaw: verso } : { ...cav, vicino: accanto() }); }, get giocatore() { return { x: pos[0], y: pos[1], yaw, sella, verso }; }, spinge(v) { fig.gruppo.userData.spinge = !!v; }, vesti(a) { fig.vesti(a); destriero.vesti(a); sporco = true; }, segui(id) { if (meta === id) return; meta = id; TER.accendi(id); sporco = true; }, get seguita() { return meta; }, get terza() { return terza; }, get sella() { return sella; }, get arrivo() { return meta && { nome: mon[meta].nome, m: dist(pos, mon[meta].C) }; }, mon, monum, luoghi, PROVE, tasti, OGGI, get modo() { return modo; }, get anno() { return anno; }, tocca() { sporco = true; }, conta: () => ({ case: vive.length, cantieri: stati.filter(s => s && s.q < 1).length + monum.filter(o => o.stato && o.stato.q < 1).length }),
  fluidita, get caseRicche() { return CA && CA.quanti; },
  metti(x, y, az, alza) { cammina(); pos = [x, y]; yaw = verso = az * Math.PI / 180; pitch = alza === undefined ? .1 : alza; hq = null; sporco = true; }, case_, get verde() { return gVerde && gVerde.visible ? gVerde.userData.quanti : 0; }, targhe, viaQui, nomeDi, ostacolo, quota, set suModelli(f) { suModelli = f; }, vaniVicini: () => Object.fromEntries(Object.entries(pezzi).map(([k, v]) => [k, v.count])), modelli: GLB,
  set suScelta(f) { suScelta = f; }, set suDisegno(f) { ascolta = f; }, renderer: R, camera: cam, orb,
  coperto(o) { return !TER.visibile([cam.position.x, -cam.position.z, cam.position.y + ZERO], [o.C[0], o.C[1], o.top + 25]); },
  proietta(o) { tmp.set(o.C[0], (o.top || o.max) - ZERO + 5, -o.C[1]); const d = tmp.distanceTo(cam.position); tmp.project(cam); return { x: (tmp.x + 1) / 2, y: (1 - tmp.y) / 2, ok: tmp.z < 1 && Math.abs(tmp.x) < 1 && Math.abs(tmp.y) < 1, d }; } };
};
