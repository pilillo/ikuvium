/* Ikuvium · il dettaglio dei poderi visto da vicino (poderi.js): trame di muratura, coppi, paglia e legno fatte qui sul momento,
   infissi, travi, recinti, pozzo, forno, pagliai e attrezzi modellati, e le colture pianta per pianta.
   Come i poderi, è ipotesi ricostruttiva: forme e disposizione non sono documentate. */
window.creaPoderiAlta = function ({ T3, semino, lin, telaio, alto }) {

/* ---------- trame ---------- */
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const grigio = v => `rgb(${v | 0},${v | 0},${v | 0})`;
/* dal disegno dei rilievi (chiaro = sporge) si ricava la mappa delle normali */
function normali(src, forza) { const w = src.width, h = src.height, a = src.getContext('2d').getImageData(0, 0, w, h).data, [c, x] = tela(w, h), out = x.createImageData(w, h), H = (i, j) => a[(((j + h) % h) * w + (i + w) % w) * 4] / 255;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = (H(i - 1, j) - H(i + 1, j)) * forza, dy = (H(i, j + 1) - H(i, j - 1)) * forza, l = Math.hypot(dx, dy, 1), k = (j * w + i) * 4; out.data[k] = (dx / l * .5 + .5) * 255; out.data[k + 1] = (dy / l * .5 + .5) * 255; out.data[k + 2] = (1 / l * .5 + .5) * 255; out.data[k + 3] = 255; }
  x.putImageData(out, 0, 0); return c; }
function trama(cv, sRGB) { const t = new T3.CanvasTexture(cv); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; if (sRGB) t.encoding = T3.sRGBEncoding; return t; }
function coppia(disegna) { const [c, x] = tela(512, 512), [n, y] = tela(512, 512), r = semino(77); disegna(x, y, r); return { map: trama(c, true), normalMap: trama(normali(n, 3.2)) }; }
const macchie = (x, r, n, a, b, al) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${r.se(.5) ? '255,250,235' : '70,60,45'},${r.tra(0, al)})`; x.fillRect(r() * 512, r() * 512, r.tra(a, b), r.tra(a, b)); } };
/* muratura di conci: corsi irregolari, giunti di calce, ogni pietra con la sua tinta */
const pietra = () => coppia((x, y, r) => { x.fillStyle = 'rgb(188,178,160)'; x.fillRect(0, 0, 512, 512); y.fillStyle = grigio(40); y.fillRect(0, 0, 512, 512);
  for (let j = 0, h = 0; j < 512; j += h) { h = Math.min(r.tra(20, 46), 512 - j); if (512 - j - h < 18) h = 512 - j;
    for (let i = -r.tra(0, 60), l = 0; i < 512; i += l) { l = r.tra(24, 90); const v = r.tra(158, 248), caldo = r.tra(-8, 16), P = [[i + r.tra(2, 7), j + r.tra(2, 8)], [i + l * .55, j + r.tra(0, 4)], [i + l - r.tra(2, 5), j + r.tra(2, 9)], [i + l - r.tra(1, 8), j + h - r.tra(2, 8)], [i + l * .4, j + h - r.tra(0, 4)], [i + r.tra(2, 9), j + h - r.tra(2, 6)]];
      for (const k of [-512, 0, 512]) for (const [q, col] of [[x, `rgb(${v + caldo | 0},${v | 0},${v - caldo - 8 | 0})`], [y, grigio(r.tra(150, 225))]]) { q.fillStyle = col; q.beginPath(); q.moveTo(P[0][0] + k, P[0][1]); for (const p of P.slice(1)) q.lineTo(p[0] + k, p[1]); q.closePath(); q.fill(); } } }
  macchie(x, r, 5000, 2, 7, .22); macchie(y, r, 3500, 2, 8, .25); });
/* coppi: canali lungo la pendenza, file sfalsate */
const coppi = () => coppia((x, y, r) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { const X = i * 32, Y = j * 64 + (i % 2) * 10, v = r.tra(170, 250), g = x.createLinearGradient(X, 0, X + 32, 0); g.addColorStop(0, grigio(v * .55)); g.addColorStop(.5, grigio(v)); g.addColorStop(1, grigio(v * .6)); x.fillStyle = g; x.fillRect(X, Y, 32, 64); x.fillStyle = 'rgba(40,25,15,.45)'; x.fillRect(X, Y + 58, 32, 6);
      const h = y.createLinearGradient(X, 0, X + 32, 0); h.addColorStop(0, grigio(30)); h.addColorStop(.5, grigio(230)); h.addColorStop(1, grigio(30)); y.fillStyle = h; y.fillRect(X, Y, 32, 64); y.fillStyle = 'rgba(0,0,0,.45)'; y.fillRect(X, Y, 32, 8); }
  macchie(x, r, 2500, 2, 9, .2); });
/* paglia: fili sottili a strati */
const paglia = () => coppia((x, y, r) => { x.fillStyle = grigio(170); x.fillRect(0, 0, 512, 512); y.fillStyle = grigio(90); y.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) { const X = r() * 512, Y = r() * 512, l = r.tra(18, 60), d = r.tra(-7, 7), v = r.tra(130, 255); for (const [q, col] of [[x, grigio(v)], [y, grigio(v * .9)]]) { q.strokeStyle = col; q.lineWidth = r.tra(1.2, 3); q.beginPath(); q.moveTo(X, Y); q.lineTo(X + d, Y + l); q.stroke(); } }
  for (let j = 0; j < 512; j += 128) { x.fillStyle = 'rgba(60,45,20,.28)'; x.fillRect(0, j, 512, 9); y.fillStyle = 'rgba(0,0,0,.4)'; y.fillRect(0, j, 512, 12); } });
/* legno: venature, nodi, fessure tra le assi */
const legno = () => coppia((x, y, r) => { for (let i = 0; i < 512; i += 64) { const v = r.tra(180, 235); x.fillStyle = grigio(v); x.fillRect(i, 0, 64, 512); y.fillStyle = grigio(180); y.fillRect(i, 0, 64, 512);
      for (let k = 0; k < 26; k++) { const X = i + r() * 64; for (const [q, col] of [[x, `rgba(60,40,20,${r.tra(.08, .3)})`], [y, 'rgba(0,0,0,.18)']]) { q.strokeStyle = col; q.lineWidth = r.tra(1, 3); q.beginPath(); q.moveTo(X, 0); q.bezierCurveTo(X + r.tra(-9, 9), 170, X + r.tra(-9, 9), 340, X, 512); q.stroke(); } }
      x.fillStyle = 'rgba(30,18,8,.6)'; x.fillRect(i, 0, 4, 512); y.fillStyle = grigio(20); y.fillRect(i, 0, 5, 512); } });

const cotto = () => coppia((x, y, r) => { x.fillStyle = grigio(208); x.fillRect(0, 0, 512, 512); y.fillStyle = grigio(128); y.fillRect(0, 0, 512, 512); macchie(x, r, 6000, 2, 12, .28); macchie(y, r, 2500, 2, 8, .2); });
/* metri coperti da una ripetizione, per ogni materia */
const PASSO = { cotto: 1.1, pietra: 1.9, coppo: 2.6, paglia: 1.8, legno: 1.4, liscio: 3 };
let MAT = null;
function materiali() {
  if (MAT) return MAT;
  const m = (t, forte) => new T3.MeshPhongMaterial({ vertexColors: true, side: T3.DoubleSide, map: t.map, normalMap: t.normalMap, normalScale: new T3.Vector2(forte, forte), shininess: 4, specular: 0x0a0a0a, color: new T3.Color(1.45, 1.45, 1.45) });
  return MAT = { cotto: m(cotto(), .5), pietra: m(pietra(), 1.2), coppo: m(coppi(), 1), paglia: m(paglia(), 1), legno: m(legno(), .7), liscio: new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }) };
}
/* una maglia per materia, con le coordinate della trama calcolate faccia per faccia: orizzontale lungo la faccia, verticale in salita */
function maglie(G, radice, ombra) {
  const M = materiali(), sacchi = {}, A = new T3.Vector3(), B = new T3.Vector3(), C = new T3.Vector3(), N = new T3.Vector3(), U = new T3.Vector3(), V = new T3.Vector3(), su = new T3.Vector3(0, 1, 0);
  for (let t = 0; t < G.K.length; t++) {
    const k = G.K[t], s = sacchi[k] || (sacchi[k] = { P: [], C: [], U: [] }), i = t * 9; A.fromArray(G.P, i); B.fromArray(G.P, i + 3); C.fromArray(G.P, i + 6);
    N.subVectors(B, A).cross(V.subVectors(C, A)).normalize(); U.crossVectors(su, N); if (U.lengthSq() < 1e-4) U.set(1, 0, 0); U.normalize(); V.crossVectors(N, U); if (V.y < 0) { V.negate(); U.negate(); }
    for (const [p, P] of [[0, A], [3, B], [6, C]]) { s.P.push(P.x, P.y, P.z); s.C.push(G.C[i + p], G.C[i + p + 1], G.C[i + p + 2]); s.U.push(P.dot(U) / PASSO[k], P.dot(V) / PASSO[k]); }
  }
  return Object.entries(sacchi).map(([k, s]) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(s.P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(s.C, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(s.U, 2)); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new T3.Mesh(g, M[k]); m.castShadow = ombra; m.receiveShadow = true; radice.add(m); return m; });
}

/* ---------- forme ---------- */
function tri(G, a, b, c, col, k = 1, materia) { G.P.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) G.C.push(col[0] * k, col[1] * k, col[2] * k); G.K.push(materia || col.m || 'liscio'); }
const quad = (G, a, b, c, d, col, k, m) => { tri(G, a, b, c, col, k, m); tri(G, a, c, d, col, k, m); };
function cassa(G, F, u0, u1, v0, v1, h0, h1, col, k = 1) {
  const q = (a, b, c, d, z) => quad(G, a, b, c, d, col, k * z);
  q(F(u0, v1, h0), F(u1, v1, h0), F(u1, v1, h1), F(u0, v1, h1), 1); q(F(u1, v1, h0), F(u1, v0, h0), F(u1, v0, h1), F(u1, v1, h1), .9); q(F(u1, v0, h0), F(u0, v0, h0), F(u0, v0, h1), F(u1, v0, h1), .95); q(F(u0, v0, h0), F(u0, v1, h0), F(u0, v1, h1), F(u0, v0, h1), .86); q(F(u0, v0, h1), F(u1, v0, h1), F(u1, v1, h1), F(u0, v1, h1), 1.06); q(F(u0, v0, h0), F(u1, v0, h0), F(u1, v1, h0), F(u0, v1, h0), .7);
}
/* un tondo (palo, tronco, traversa) da un punto all'altro */
function fusto(G, a, b, r0, r1, col, n = 6, m) {
  const d = new T3.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), e = new T3.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), f = d.clone().cross(e);
  const p = (c, r, i) => { const t = i * 6.283 / n, x = Math.cos(t) * r, y = Math.sin(t) * r; return [c[0] + e.x * x + f.x * y, c[1] + e.y * x + f.y * y, c[2] + e.z * x + f.z * y]; };
  for (let i = 0; i < n; i++) { quad(G, p(a, r0, i), p(a, r0, i + 1), p(b, r1, i + 1), p(b, r1, i), col, .85 + .3 * (i % 3) / 2, m); tri(G, b, p(b, r1, i), p(b, r1, i + 1), col, 1.15, m); tri(G, a, p(a, r0, i + 1), p(a, r0, i), col, 1.1, m); }
}
/* un solido di rotazione con l'orlo un poco irregolare: profilo = [[raggio, quota], …] */
function giro(G, F, u, v, profilo, col, n, r, storto = 0, m) {
  const P = profilo.map(([R, h]) => Array.from({ length: n }, (_, i) => { const a = i * 6.283 / n, k = 1 + (r() - .5) * storto; return F(u + Math.cos(a) * R * k, v + Math.sin(a) * R * k, h + (r() - .5) * storto * .25); }));
  for (let j = 1; j < P.length; j++) for (let i = 0; i < n; i++) quad(G, P[j - 1][i], P[j - 1][(i + 1) % n], P[j][(i + 1) % n], P[j][i], col, .88 + .22 * r(), m);
}
const BUIO = lin('#1d1712'), FERRO = lin('#4a4742');

/* ---------- la casa da vicino ---------- */
function infisso(G, f, r, pietra_, legno_) {
  const { F, u, v, h, l, a, porta } = f, s = f.dietro ? -1 : 1, V = d => v + s * d, box = (u0, u1, d0, d1, h0, h1, col, k) => cassa(G, F, u0, u1, Math.min(V(d0), V(d1)), Math.max(V(d0), V(d1)), h0, h1, col, k);
  for (const k of [-1, 1]) for (let y = h, i = 0; y < h + a - .02; y += a / 4, i++) box(u + k * (l / 2) - .09 - (i % 2) * .03, u + k * (l / 2) + .09 + (i % 2) * .03, -.03, .13, y, Math.min(h + a, y + a / 4 - .015), pietra_, .95 + .2 * r()); // stipiti di conci
  box(u - l / 2 - .2, u + l / 2 + .2, -.03, .16, h + a, h + a + .2, porta ? legno_ : pietra_, porta ? .8 : 1.15); // architrave
  if (porta) { box(u - l / 2 - .12, u + l / 2 + .12, -.03, .26, h - .12, h + .04, pietra_, 1.05); // soglia
    const n = 5; for (let i = 0; i < n; i++) box(u - l / 2 + .08 + i * (l - .16) / n, u - l / 2 + .08 + (i + 1) * (l - .16) / n - .012, .02, .055, h + .04, h + a - .02, legno_, .75 + .2 * r());
    for (const y of [.25, .75]) { box(u - l / 2 + .08, u + l / 2 - .08, .05, .08, h + a * y, h + a * y + .09, legno_, .6); box(u - l / 2 + .1, u - l / 2 + .5, .075, .09, h + a * y + .02, h + a * y + .065, FERRO); }
    box(u + l / 4, u + l / 4 + .07, .055, .12, h + a * .48, h + a * .55, FERRO); }
  else { box(u - l / 2 - .14, u + l / 2 + .14, -.03, .22, h - .14, h, pietra_, 1.1); // davanzale
    box(u - l / 2 + .08, u + l / 2 - .08, -.01, .03, h + .01, h + a - .01, BUIO); box(u - .025, u + .025, .03, .06, h, h + a, legno_, .8); box(u - l / 2 + .08, u + l / 2 - .08, .03, .06, h + a * .55, h + a * .55 + .05, legno_, .8);
    if (r.se(.6)) { const k = r.se(.5) ? 1 : -1, x = u + k * (l / 2 + .1); box(Math.min(x, x + k * l * .5), Math.max(x, x + k * l * .5), .1, .15, h, h + a, legno_, .85); for (const y of [.2, .75]) box(Math.min(x, x + k * l * .5), Math.max(x, x + k * l * .5), .14, .165, h + a * y, h + a * y + .06, legno_, .55); } }
}
/* travicelli sporgenti sotto la gronda, file di coppi in rilievo o frange di paglia, colmo */
function copertura(G, t, r, legno_) {
  const { F, a, b, h, salita, falde, col, muro } = t, s = .35, e = .12, paglia_ = col.m === 'paglia', falda = falde === 2 ? [[-1, h + salita], [1, h + salita]] : [[1, h + salita]];
  const punto = (k, x, p) => falde === 2 ? F(x, k * (b + s) * (1 - p), h - e + (salita + e) * p) : F(x, b + s - (2 * b + 2 * s) * p, h + salita + .1 - (salita + e + .1) * p);
  for (const [k] of falda) {
    if (!paglia_) { const n = Math.round((2 * a + 2 * s) / .34), w = (2 * a + 2 * s) / n; // un filare di coppi ogni 34 cm
      for (let i = 0; i < n; i++) { const x = -a - s + (i + .5) * w, c = [.86 + .28 * r(), .86 + .28 * r()], P = (dx, p, up) => { const q = punto(k, x + dx, p); return [q[0], q[1] + up, q[2]]; };
        for (const [j, p0, p1] of [[0, 0, .52], [1, .5, 1]]) { quad(G, P(-.11, p0, .015), P(0, p0, .1), P(0, p1, .075), P(-.11, p1, .0), col, c[j], 'cotto'); quad(G, P(0, p0, .1), P(.11, p0, .015), P(.11, p1, 0), P(0, p1, .075), col, c[j] * .92, 'cotto'); } } }
    else for (let p = falde === 2 ? 0 : 1, fila = 0; fila < 4; fila++, p = falde === 2 ? fila / 4 : 1 - fila / 4) { // strati di paglia sfrangiati
      for (let x = -a - s; x < a + s - .05; x += .13) { const q = punto(k, x, p), z = punto(k, x + .13, p), g = punto(k, x + .065, Math.max(-.12, Math.min(1, p + (falde === 2 ? -1 : 1) * r.tra(.05, .13)))); tri(G, [q[0], q[1] + .09, q[2]], [z[0], z[1] + .09, z[2]], [g[0], g[1] + .02, g[2]], col, .75 + .4 * r(), 'paglia'); } }
    // travicelli
    const y = falde === 2 ? k * (b + .24) : b + .24, yh = falde === 2 ? h - .1 : h + salita - .06;
    for (let x = -a + .25; x <= a - .2; x += .62) cassa(G, F, x - .06, x + .06, Math.min(y, y - k * .3), Math.max(y, y - k * .3), yh - .15, yh - .04, legno_, .8);
  }
  if (falde === 2) for (let x = -a - s; x < a + s; x += .42) fusto(G, F(x, 0, h + salita + .06), F(Math.min(a + s, x + .46), 0, h + salita + .085), .115, .1, col, 6, paglia_ ? 'paglia' : 'cotto');
  if (!paglia_) for (const k of falde === 2 ? [-1, 1] : [1]) fusto(G, F(-a - .02, k * b, -.6), F(-a - .02, k * b, h), .05, .05, muro, 4); // spigoli segnati
}

/* ---------- il cortile ---------- */
function recinto(G, o, r, legno_) {
  const { F, P, alt } = o, at = (p, h) => { const q = F.piano(p[0], p[1]); return [q[0], alto(q[0], q[1]) + h, -q[1]]; };
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(l / 1.5)), pt = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
    const varco = i === 0 ? n / 2 | 0 : -1;
    for (let k = 0; k < n; k++) { const p = pt(k), q = pt(k + 1); fusto(G, at(p, -.2), at([p[0] + r.tra(-.05, .05), p[1] + r.tra(-.05, .05)], alt + r.tra(.02, .18)), .065, .05, legno_);
      if (k !== varco) for (const h of [.42, .72, .98]) fusto(G, at(p, h * alt + r.tra(-.05, .05)), at(q, h * alt + r.tra(-.05, .05)), .033, .028, legno_, 5); } }
}
function pozzo(G, o, r, pietra_, legno_) {
  const { F } = o, n = 12;
  for (let fila = 0; fila < 5; fila++) for (let i = 0; i < n; i++) { const a = (i + (fila % 2) * .5) * 6.283 / n, b = a + 6.283 / n - .025, R = .84 + r.tra(-.025, .025), h = fila * .2, P = (t, k, y) => F(Math.cos(t) * k, Math.sin(t) * k, y), c = .85 + .3 * r();
    quad(G, P(a, R, h), P(b, R, h), P(b, R, h + .185), P(a, R, h + .185), pietra_, c); quad(G, P(a, R, h + .185), P(b, R, h + .185), P(b, .58, h + .185), P(a, .58, h + .185), pietra_, c * 1.1); quad(G, P(a, .58, h - .02), P(b, .58, h - .02), P(b, .58, h + .185), P(a, .58, h + .185), pietra_, .55); }
  giro(G, F, 0, 0, [[.58, .35], [0, .35]], BUIO, 12, r);
  for (const u of [-.72, .72]) cassa(G, F, u - .07, u + .07, -.07, .07, .8, 2.35, legno_);
  cassa(G, F, -.9, .9, -.06, .06, 2.3, 2.42, legno_, .85); fusto(G, F(-.68, 0, 1.75), F(.68, 0, 1.75), .09, .09, legno_, 8); fusto(G, F(.68, 0, 1.75), F(.98, 0, 1.75), .025, .025, FERRO, 4); fusto(G, F(.98, 0, 1.75), F(.98, .22, 1.75), .022, .022, FERRO, 4);
  fusto(G, F(0, .09, 1.72), F(0, .1, 1.2), .012, .012, lin('#9c8a60'), 4);
  giro(G, F, 0, .1, [[0, .9], [.13, .9], [.17, 1.2]], legno_, 10, r, 0, 'legno'); giro(G, F, 0, .1, [[.155, 1.12], [.176, 1.15]], FERRO, 10, r);
}
function forno(G, o, r, pietra_, coppo_) {
  const { F } = o;
  cassa(G, F, -1.05, 1.05, -1.05, 1.05, -.5, .82, pietra_); cassa(G, F, -1.15, 1.15, -1.15, 1.2, .82, .94, pietra_, 1.12);
  giro(G, F, 0, -.05, [[.98, .94], [.95, 1.25], [.82, 1.55], [.6, 1.82], [.32, 1.98], [0, 2.04]], coppo_, 16, r, .02, 'pietra');
  for (let i = 0; i <= 8; i++) { const a = i * 3.1416 / 8, x = Math.cos(a) * .38, y = .96 + Math.sin(a) * .42; cassa(G, F, x - .08, x + .08, .84, 1.06, y - .07, y + .09, pietra_, .9 + .3 * r()); } // l'arco della bocca
  quad(G, F(-.34, .95, .94), F(.34, .95, .94), F(.3, .95, 1.33), F(-.3, .95, 1.33), BUIO);
  fusto(G, F(.55, -.45, 1.5), F(.55, -.45, 2.35), .11, .1, pietra_, 8);
  fusto(G, F(1.35, .7, .02), F(.9, 1.0, 1.9), .025, .025, lin('#8d704a'), 5); cassa(G, F, 1.22, 1.5, .55, .78, -.02, .03, lin('#8d704a')); // la pala del pane
}
function pagliaio(G, o, r, col, legno_) {
  const { F, R, h, punta } = o;
  giro(G, F, 0, 0, [[R * .9, -.2], [R * 1.06, h * .25], [R * 1.1, h * .6], [R * 1.04, h], [R * .86, h + punta * .35], [R * .52, h + punta * .7], [R * .08, h + punta]], col, 22, r, .09, 'paglia');
  for (const [y, k] of [[h * .3, 1.08], [h * .72, 1.1], [h, 1.07], [h + punta * .4, .84]]) for (let i = 0; i < 46; i++) { const a = i * 6.283 / 46, b = a + .15, P = (t, q, z) => F(Math.cos(t) * q, Math.sin(t) * q, z); tri(G, P(a, R * k, y + .1), P(b, R * k, y + .1), P((a + b) / 2, R * k * r.tra(1.04, 1.16), y - r.tra(.12, .34)), col, .7 + .5 * r(), 'paglia'); }
  fusto(G, F(0, 0, h + punta - .2), F(.05, .02, h + punta + .75), .06, .035, legno_);
}
/* attrezzi e masserizie appoggiati attorno alla casa */
function masserizie(G, o, r, legno_) {
  const { F, a, b } = o, x = () => r.tra(-a * .9, a * .9);
  if (r.se(.8)) { const u = x(), v = b + .55; fusto(G, F(u, v + .25, 0), F(u, v - .42, 1.75), .025, .022, legno_, 5); for (const k of [-.12, 0, .12]) fusto(G, F(u + k, v - .42 + .02, 1.72), F(u + k * 1.5, v - .5, 2.1), .012, .006, FERRO, 4); cassa(G, F, u - .14, u + .14, v - .45, v - .4, 1.68, 1.74, legno_); } // forcone
  if (r.se(.6)) { const u = x(), v = b + .6; fusto(G, F(u, v + .3, 0), F(u, v - .48, 1.5), .024, .022, legno_, 5); cassa(G, F, u - .12, u + .12, v + .26, v + .44, 0, .045, FERRO); } // zappa
  if (r.se(.7)) { const u = a + .55, v = r.tra(-b * .5, b * .5); giro(G, F, u, v, [[0, 0], [.27, 0], [.34, .4], [.27, .8], [0, .8]], legno_, 12, r, 0, 'legno'); for (const h of [.15, .62]) giro(G, F, u, v, [[.31, h], [.325, h + .06]], FERRO, 12, r); } // botte
  if (r.se(.55)) { const u = x(), v = b + .42; cassa(G, F, u - .7, u + .7, v - .15, v + .17, .4, .47, legno_); for (const k of [-.55, .55]) cassa(G, F, u + k - .05, u + k + .05, v - .12, v + .12, -.1, .4, legno_, .7); } // panca
  if (r.se(.45)) { const u = -a - .25, v = r.tra(-b * .4, b * .4), R = .58, P = i => F(u - .02 * Math.sin(i), v + Math.cos(i * 6.283 / 14) * R, R + Math.sin(i * 6.283 / 14) * R); for (let i = 0; i < 14; i++) { fusto(G, P(i), P(i + 1), .045, .045, legno_, 5); if (i % 2 === 0) fusto(G, F(u, v, R), P(i), .022, .018, legno_, 4); } } // ruota di carro
  if (r.se(.7)) for (let i = 0; i < 3; i++) { const u = x(), v = b + .5 + r() * .5; giro(G, F, u, v, [[0, 0], [.13, 0], [.19, .14], [.12, .3], [.08, .36], [.1, .4]], lin(r.uno(['#9a5a3c', '#85503a', '#a8764c'])), 9, r); } // orci
}
function legnaia(G, o, r, legno_) { const { F, a } = o; for (let fila = 0; fila < 4; fila++) for (let u = -a + fila * .09; u < a - fila * .09; u += .2) { const R = r.tra(.075, .11); fusto(G, F(u, -.45 + r.tra(-.06, .06), .09 + fila * .17), F(u + r.tra(-.03, .03), .45 + r.tra(-.06, .06), .09 + fila * .17), R, R * .92, legno_, 7); } }

/* tutto il dettaglio di un podere, dai suoi appunti (p.det) */
function dettaglio(p, radice) {
  const G = { P: [], C: [], K: [] }, r = semino(p.seme + 5), d = p.det, { pietra, coppo, paglia: pg, legno: lg } = p.colori;
  for (const f of d.fori) infisso(G, f, r, pietra, lg);
  for (const t of d.tetti) copertura(G, t, r, lg);
  for (const o of d.recinti) recinto(G, o, r, lg);
  for (const o of d.pozzi) pozzo(G, o, r, pietra, lg);
  for (const o of d.forni) forno(G, o, r, pietra, coppo);
  for (const o of d.pagliai) pagliaio(G, o, r, pg, lg);
  for (const o of d.legnaie) legnaia(G, o, r, lg);
  for (const o of d.case) masserizie(G, o, r, lg);
  return maglie(G, radice, true);
}

/* ---------- colture: ogni ciuffo è fatto di cartoncini ritagliati, disegnati qui; il vento li muove ---------- */
function foglio(w, h, disegna, seme) { const [c, x] = tela(w, h); disegna(x, semino(seme), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; }
const filo = (x, a, b, c, d, col, l) => { x.strokeStyle = col; x.lineWidth = l; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a, (b + d) / 2, c, d); x.stroke(); };
const foglia = (x, cx, cy, rx, ry, ang, col, vena) => { x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill(); if (vena) filo(x, -rx, 0, rx * .9, 0, vena, 1.6); x.restore(); };
const hsl = (h, s, l) => `hsl(${h | 0},${s | 0}%,${l | 0}%)`;
const DISEGNI = {
  grano: (x, r, w, h) => { for (let i = 0; i < 34; i++) { const b = r.tra(.22, .78) * w, c = b + r.tra(-.22, .22) * w, t = r.tra(.06, .34) * h, col = hsl(r.tra(36, 48), r.tra(52, 68), r.tra(32, 50)); filo(x, b, h, c, t + 26, col, r.tra(2, 3.4));
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { foglia(x, c + s * 3.5, t + k * 7, 6.5, 3, s * -.9, hsl(r.tra(34, 44), 66, r.tra(36, 56))); filo(x, c + s * 4, t + k * 7, c + s * 11, t + k * 7 - 17, hsl(42, 55, 52), 1); } }
    for (let i = 0; i < 14; i++) { const b = r.tra(.2, .8) * w; filo(x, b, h, b + r.tra(-.35, .35) * w, r.tra(.45, .75) * h, hsl(r.tra(50, 80), 40, 45), 3); } },
  erba: (x, r, w, h) => { for (let i = 0; i < 90; i++) { const b = r.tra(.12, .88) * w; filo(x, b, h, b + r.tra(-.18, .18) * w, r.tra(.2, .75) * h, hsl(r.tra(68, 98), r.tra(30, 48), r.tra(28, 48)), r.tra(1.5, 3.5)); }
    for (let i = 0; i < 16; i++) foglia(x, r.tra(.15, .85) * w, r.tra(.3, .65) * h, 3.5, 3.5, 0, r.uno(['#e9e2c8', '#d8c24a', '#b98fb0'])); },
  vite: (x, r, w, h) => { for (let i = 0; i < 8; i++) filo(x, w / 2, h * .9, r.tra(.05, .95) * w, r.tra(.08, .7) * h, '#6b4a30', 3);
    for (let i = 0; i < 120; i++) { const cx = w / 2 + (r() - .5) * w * .86, cy = h * .44 + (r() - .5) * h * .76, col = hsl(r.tra(72, 100), r.tra(38, 56), r.tra(22, 44)); for (const a of [-.9, 0, .9]) foglia(x, cx + Math.sin(a) * 7, cy - Math.cos(a) * 7, 8.5, 6.5, a - 1.57, col, 'rgba(210,225,150,.5)'); }
    for (let i = 0; i < 5; i++) { const cx = r.tra(.2, .8) * w, cy = r.tra(.45, .75) * h; for (let k = 0; k < 16; k++) foglia(x, cx + (r() - .5) * 16 * (1 - k / 22), cy + k * 1.9, 4.2, 4.2, 0, hsl(r.tra(268, 290), 28, r.tra(20, 36))); } },
  legumi: (x, r, w, h) => { for (let i = 0; i < 13; i++) { const c = r.tra(.15, .85) * w, t = r.tra(.12, .5) * h; filo(x, w / 2 + r.tra(-20, 20), h, c, t, '#5c7a35', 3); for (let k = 0; k < 9; k++) { const y = t + k * (h - t) / 11; foglia(x, c + r.tra(-20, 20), y, r.tra(9, 14), r.tra(5, 8), r.tra(-1, 1), hsl(r.tra(78, 108), r.tra(34, 50), r.tra(30, 48)), 'rgba(220,235,180,.4)'); if (r.se(.14)) foglia(x, c + r.tra(-14, 14), y + 8, 13, 3.2, r.tra(.7, 2.3), '#9aa84e'); if (r.se(.06)) foglia(x, c, y, 4, 4, 0, '#efeadc'); } } },
  cavolo: (x, r, w, h) => { foglia(x, w / 2, h / 2, w * .47, h * .4, -1.57, '#5f8257'); x.save(); x.strokeStyle = 'rgba(205,225,190,.85)'; filo(x, w / 2, h * .98, w / 2, h * .12, '#c6d6b4', 5); for (let y = h * .25; y < h * .85; y += h * .11) for (const s of [-1, 1]) filo(x, w / 2, y + 18, w / 2 + s * w * .34, y - 10, '#adc59e', 2.5); x.restore(); for (let i = 0; i < 400; i++) foglia(x, r.tra(.2, .8) * w, r.tra(.14, .86) * h, 3, 3, 0, `rgba(40,70,40,${r.tra(.05, .2)})`); },
  porro: (x, r, w, h) => { for (let i = 0; i < 13; i++) { const c = w / 2 + r.tra(-.4, .4) * w; filo(x, w / 2 + r.tra(-8, 8), h, c, r.tra(.05, .45) * h, hsl(r.tra(90, 135), r.tra(22, 36), r.tra(34, 52)), r.tra(5, 9)); } filo(x, w / 2, h, w / 2, h * .78, '#e4e2c6', 16); }
};
/* d'inverno la vite è senza foglie: il ceppo, i tralci nudi e un filo di neve sopra */
const spoglia = (x, r, w, h) => { const ramo = (a, b, c, d, l) => { filo(x, a, b, c, d, hsl(r.tra(22, 30), 30, r.tra(20, 30)), l); if (l > 2.5) filo(x, a, b - l * .55, c, d - l * .55, '#dfe5ec', l * .4); };
  ramo(w * .5, h, w * .47, h * .52, 13); for (const s of [-1, 1]) ramo(w * .48, h * .56, w * (.5 + s * .46), h * .46, 7);
  for (let i = 0; i < 9; i++) { const a = r.tra(.08, .92) * w; ramo(a, h * .48, a + r.tra(-.1, .1) * w, r.tra(.08, .3) * h, r.tra(3, 4.5)); } };
const uVento = { value: 0 };
/* tre cartoncini incrociati, a due facce, con la normale all'insù: così la pianta prende la luce del campo da ogni lato */
function ciuffoGeo(lati) { const P = [], U = [], N = [];
  for (let k = 0; k < lati; k++) { const a = k * 3.1416 / lati, c = Math.cos(a) / 2, s = Math.sin(a) / 2, V = [[-c, 0, -s, 0, 0], [c, 0, s, 1, 0], [c, 1, s, 1, 1], [-c, 1, -s, 0, 1]]; for (const ix of [[0, 1, 2, 0, 2, 3], [0, 2, 1, 0, 3, 2]]) for (const i of ix) { const v = V[i]; P.push(v[0], v[1], v[2]); U.push(v[3], v[4]); N.push(0, 1, 0); } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); return g; }
/* il cavolo: una rosa di foglie larghe e curve */
function rosaGeo() { const P = [], U = [], N = [];
  for (let k = 0; k < 9; k++) { const a = k * 2.4, c = Math.cos(a), s = Math.sin(a), L = k < 6 ? .55 : .3, su = k < 6 ? .28 : .42, V = [[0, .04, 0, .5, 0], [L * .55, su * .75, .26, 0, .55], [L, su, 0, .5, 1], [L * .55, su * .75, -.26, 1, .55]];
    for (const ix of [[0, 1, 2, 0, 2, 3], [0, 2, 1, 0, 3, 2]]) for (const i of ix) { const [x, y, z, u, v] = V[i]; P.push(c * x - s * z, y, s * x + c * z); U.push(u, v); N.push(c * .3, .95, s * .3); } }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); return g; }
function materiaPianta(map, ampio) { const m = new T3.MeshLambertMaterial({ map, alphaTest: .45 });
  m.onBeforeCompile = h => { h.uniforms.uVento = uVento; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nuniform float uVento;').replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec2 o = instanceMatrix[3].xz; float on = sin(uVento * 1.7 + o.x * .23 + o.y * .31) + .4 * sin(uVento * 3.3 + o.x * .9); transformed.x += on * ${ampio.toFixed(3)} * position.y * position.y; transformed.z += on * ${(ampio * .6).toFixed(3)} * position.y * position.y; }`); };
  m.customProgramCacheKey = () => 'pianta' + ampio; return m; }
/* specie: disegno, cartoncini, larghezza e altezza in metri, quanto ondeggia */
const SPECIE = { grano: ['grano', 3, .62, .95, .11], erba: ['erba', 3, .7, .42, .06], vite: ['vite', 2, 1.05, 1.1, .015], legumi: ['legumi', 3, .62, .55, .04], cavolo: ['cavolo', 0, .62, .62, .008], porro: ['porro', 2, .3, .55, .04] };
let piante = null;
function creaPiante(radice, capienza) {
  if (piante) return piante; piante = {};
  const tex = Object.fromEntries(Object.keys(DISEGNI).map((k, i) => [k, foglio(256, 256, DISEGNI[k], 31 + i)]));
  for (const [nome, [dis, lati, w, h, vento]] of Object.entries(SPECIE)) { const g = lati ? ciuffoGeo(lati) : rosaGeo(), I = new T3.InstancedMesh(g, materiaPianta(tex[dis], vento), capienza); I.frustumCulled = false; I.receiveShadow = true; I.count = 0; I.setColorAt(0, new T3.Color(1, 1, 1)); radice.add(I); piante[nome] = { I, w, h }; }
  const paloG = new T3.CylinderGeometry(.04, .05, 1, 6); paloG.translate(0, .5, 0); const palo = new T3.InstancedMesh(paloG, new T3.MeshLambertMaterial({ color: new T3.Color('#6b533a').convertSRGBToLinear() }), capienza >> 2); palo.frustumCulled = false; palo.count = 0; palo.castShadow = true; radice.add(palo); piante.palo = { I: palo, w: 1, h: 1 };
  /* sotto la neve erba, grano e legumi non si vedono; con le normali all'insù diventerebbero macchie bianche davanti a chi cammina */
  const V = piante.vite.I.material, foglie = V.map; let nuda = null; V.defines = { ...V.defines, NEVE_DIPINTA: '' };
  if (window.Neve) window.Neve.quando(si => { for (const k of ['grano', 'erba', 'legumi', 'porro']) piante[k].I.material.visible = !si; if (si && !nuda) nuda = foglio(256, 256, spoglia, 47); V.map = si ? nuda : foglie; });
  return piante;
}
/* cosa cresce in un campo: [specie, passo tra le file, passo nella fila, scala] */
const IMPIANTO = { grano: [['grano', .42, .42, 1]], prato: [['erba', .55, .55, 1]], fave: [['legumi', .9, .42, 1]], vigna: [['vite', 2.4, .8, 1], ['erba', 1.6, 1.3, .55], ['palo', 2.4, 2.4, 1.55]], arato: [['erba', 2.2, 1.7, .35]], maggese: [['erba', 1.1, 1.1, .7]], orto: [['cavolo', 1.6, .62, 1], ['porro', 1.6, .24, 1, .55], ['legumi', 1.6, .5, .8, 1.05]] };
const m4 = new T3.Matrix4(), qq = new T3.Quaternion(), pos = new T3.Vector3(), sc = new T3.Vector3(), su = new T3.Vector3(0, 1, 0), col = new T3.Color();
const caso = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
/* semina attorno a chi guarda: fitto entro `fitto` metri, poi ciuffi più radi e più larghi fino a `rado` */
function semina(campi, cx, cy, fitto, rado, densita) {
  const n = {}; for (const k in piante) n[k] = 0;
  for (const c of campi) {
    const { F, a, b, tipo } = c, dx = cx - F.x, dy = cy - F.y, R = Math.hypot(a, b); if (Math.hypot(dx, dy) - R > rado) continue;
    const ca = Math.cos(F.a), sa = Math.sin(F.a), gu = ca * dx + sa * dy, gv = -sa * dx + ca * dy; // chi guarda, nel riferimento del campo
    for (const [specie, fila, passo, scala, spost = 0] of IMPIANTO[tipo] || []) {
      const P = piante[specie], palo = specie === 'palo';
      for (const [lontano, k] of [[0, 1], [1, palo ? 1 : 2.6]]) {
        const du = fila * (lontano && tipo !== 'vigna' && tipo !== 'orto' ? k : 1) / densita, dv = passo * k / densita, r1 = lontano ? rado : fitto, r0 = lontano ? fitto : 0;
        const u0 = -a + .35 + spost, i0 = Math.max(0, Math.floor((gu - r1 - u0) / du)), v0 = -b + .3, j0 = Math.max(0, Math.floor((gv - r1 - v0) / dv));
        for (let i = i0, u; (u = u0 + i * du) < Math.min(a - .2, gu + r1); i++) for (let j = j0, v; (v = v0 + j * dv) < Math.min(b - .2, gv + r1); j++) {
          const d = Math.hypot(u - gu, v - gv); if (d < r0 || d >= r1 || n[specie] >= P.I.instanceMatrix.count) continue;
          const h1 = caso(i + F.x, j + F.y), h2 = caso(j - F.y, i + F.x), uu = u + (h1 - .5) * (tipo === 'vigna' || tipo === 'orto' ? .12 : du * .8), vv = v + (h2 - .5) * dv * .6, q = F.piano(uu, vv), s = scala * (.78 + .44 * h2), largo = lontano && !palo ? 1.9 : 1;
          pos.set(q[0], alto(q[0], q[1]) + (specie === 'vite' ? .35 : -.02), -q[1]); qq.setFromAxisAngle(su, palo ? 0 : h1 * 6.283); if (specie === 'vite') qq.setFromAxisAngle(su, F.a + 1.5708 + (h1 - .5) * .5);
          sc.set(P.w * s * largo, P.h * (palo ? scala : s), P.w * s * largo); P.I.setMatrixAt(n[specie], m4.compose(pos, qq, sc)); if (!palo) P.I.setColorAt(n[specie], col.setScalar(.82 + .36 * h1)); n[specie]++;
        }
      }
    }
  }
  for (const k in piante) { const I = piante[k].I; I.count = n[k]; window.Fluidita.soloUsate(I); I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; }
  return n;
}
return { dettaglio, maglie, creaPiante, semina, vento: t => { uVento.value = t; } };
};
