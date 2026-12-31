/* Ikuvium · i corsi d'acqua fuori città.
   Il tracciato è quello di OpenStreetMap; alveo, sponde, profondità, guadi, ponticelli e vegetazione sono un'IPOTESI.
   Due cose diverse: scavo(x, y) dice di quanto il suolo calpestabile scende (vale ovunque, sempre uguale);
   passo(), aggiorna() disegnano il fosso vero solo attorno a chi guarda, al posto del nastro piatto. */
window.creaAcque = function ({ T3, linee, vie, terra, disegnato, fuoriCitta, rettCitta, inCentro, materia, colSuolo, ZERO, gruppo, chiomaGeo, chiomaMat, livello }) {
const ALTA = livello === 'alta', PASSO = ALTA ? 1.25 : 1.4, RAGGIO = ALTA ? 170 : 90;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, liscio = t => t * t * (3 - 2 * t);
const caso = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const onda = (x, y) => .5 * Math.sin(x * .11 + Math.sin(y * .07) * 2) + .3 * Math.sin(y * .23 - x * .09) + .2 * Math.sin((x + y) * .41);

/* ---------- il corso: si orienta a scendere e si chiudono le interruzioni del rilievo ---------- */
const corsi = linee.map(a => { const P = a.P.map(p => [p[0], p[1]]); if (terra(...P[0]) < terra(...P[P.length - 1])) P.reverse(); return { P, l: a.l }; });
const giunte = [];
{ const capi = []; corsi.forEach((c, i) => [[0, 1], [c.P.length - 1, c.P.length - 2]].forEach(([k, q]) => { const p = c.P[k], o = c.P[q], L = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1; capi.push({ i, p, d: [(p[0] - o[0]) / L, (p[1] - o[1]) / L], l: c.l }); }));
  const vicino = (p, me) => { let m = 1e9; corsi.forEach((c, i) => { if (i === me) return; for (let k = 1; k < c.P.length; k++) { const a = c.P[k - 1], b = c.P[k], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); m = Math.min(m, Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1])); } }); return m; };
  const liberi = capi.filter(c => vicino(c.p, c.i) > 2), usati = new Set(), coppie = [];
  for (let a = 0; a < liberi.length; a++) for (let b = a + 1; b < liberi.length; b++) { const A = liberi[a], B = liberi[b]; if (A.i === B.i) continue; const dx = B.p[0] - A.p[0], dy = B.p[1] - A.p[1], L = Math.hypot(dx, dy); if (L > 320 || L < 2) continue; if ((A.d[0] * dx + A.d[1] * dy) / L > .5 && -(B.d[0] * dx + B.d[1] * dy) / L > .5) coppie.push([L, a, b]); }
  for (const [, a, b] of coppie.sort((x, y) => x[0] - y[0])) { if (usati.has(a) || usati.has(b)) continue; usati.add(a); usati.add(b); giunte.push({ P: [liberi[a].p, liberi[b].p], l: Math.min(liberi[a].l, liberi[b].l) }); }
  // un capo che si ferma poco prima di un altro corso, puntandoci: lo si porta fino a lì
  liberi.forEach((A, a) => { if (usati.has(a)) return; let m = null; corsi.forEach((c, i) => { if (i === A.i) return; for (let k = 1; k < c.P.length; k++) { const u = c.P[k - 1], v = c.P[k], dx = v[0] - u[0], dy = v[1] - u[1], t = clamp(((A.p[0] - u[0]) * dx + (A.p[1] - u[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = [u[0] + dx * t, u[1] + dy * t], L = Math.hypot(q[0] - A.p[0], q[1] - A.p[1]); if (L < 240 && (A.d[0] * (q[0] - A.p[0]) + A.d[1] * (q[1] - A.p[1])) / (L || 1) > .4 && (!m || L < m.L)) m = { L, q }; } }); if (m) giunte.push({ P: [A.p, m.q], l: A.l }); });
}
const tutti = corsi.concat(giunte);

/* segmenti in caselle di 40 m */
const C = 40, griglia = new Map(), chiave = (i, j) => i * 100003 + j;
const metti = (g, a, b, v, orlo) => { for (let i = Math.floor((Math.min(a[0], b[0]) - orlo) / C); i <= Math.floor((Math.max(a[0], b[0]) + orlo) / C); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - orlo) / C); j <= Math.floor((Math.max(a[1], b[1]) + orlo) / C); j++) (g.get(chiave(i, j)) || g.set(chiave(i, j), []).get(chiave(i, j))).push(v); };
const segmenti = [], strade = new Map();
for (const c of tutti) { const hw = Math.max(1.2, c.l * .27); for (let k = 1; k < c.P.length; k++) { const a = c.P[k - 1], b = c.P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const s = { a, b, L, hw, u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; segmenti.push(s); metti(griglia, a, b, s, hw * 2 + 6); } }
for (const P of vie) for (let k = 1; k < P.length; k++) metti(strade, P[k - 1], P[k], [P[k - 1], P[k]], 8);
const proietta = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return [a[0] + dx * t, a[1] + dy * t]; };
const distVia = (x, y) => { let m = 99; for (const [a, b] of strade.get(chiave(Math.floor(x / C), Math.floor(y / C))) || []) { const q = proietta(x, y, a, b); m = Math.min(m, Math.hypot(q[0] - x, q[1] - y)); } return m; };

/* dove una strada attraversa un corso, sempre un ponticello di legno (in centro ci pensano i ponti di citta.js) */
const ponticelli = [];
{ const incrocio = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], z = r[0] * s[1] - r[1] * s[0]; if (Math.abs(z) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / z, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / z; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null; };
  for (const P of vie) for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!L) continue; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], visti = new Set();
    for (let q = 0; q <= L + C / 2; q += C / 2) for (const s of griglia.get(chiave(Math.floor((a[0] + u[0] * Math.min(q, L)) / C), Math.floor((a[1] + u[1] * Math.min(q, L)) / C))) || []) { if (visti.has(s)) continue; visti.add(s);
      const p = incrocio(a, b, s.a, s.b); if (!p || inCentro(...p)) continue; const sen = Math.max(.35, Math.abs(u[0] * s.u[1] - u[1] * s.u[0])), mezzo = (s.hw * 1.8 + 3.2) / sen;
      // due vie che passano insieme, o un corso che serpeggia sotto la strada: un solo assito
      if (ponticelli.some(o => { const dx = p[0] - o.p[0], dy = p[1] - o.p[1]; return Math.abs(dx * o.u[0] + dy * o.u[1]) < o.mezzo - 2 && Math.abs(-dx * o.u[1] + dy * o.u[0]) < 1.6; })) continue;
      ponticelli.push({ p, u, mezzo }); } } }
const sulPonte = (x, y) => ponticelli.find(b => { const dx = x - b.p[0], dy = y - b.p[1]; return Math.abs(dx * b.u[0] + dy * b.u[1]) < b.mezzo && Math.abs(-dx * b.u[1] + dy * b.u[0]) < 1.9; });

/* ponticelli di legno: assito, pali e corrimano */
{ const legno = new T3.MeshLambertMaterial({ color: new T3.Color('#7a5a3c').convertSRGBToLinear() }), palo = new T3.BoxGeometry(1, 1, 1);
  const n = ponticelli.reduce((s, b) => s + Math.ceil(b.mezzo * 2 / .42) + 16, 0), I = new T3.InstancedMesh(palo, legno, Math.max(1, n)), m = new T3.Matrix4(), q = new T3.Quaternion(), su = new T3.Vector3(0, 1, 0); let k = 0;
  const pezzo = (x, y, h, lx, ly, lz, yaw) => { m.compose(new T3.Vector3(x, h - ZERO, -y), q.setFromAxisAngle(su, yaw), new T3.Vector3(lx, ly, lz)); I.setMatrixAt(k++, m); };
  for (const b of ponticelli) { const { p, u, mezzo } = b, yaw = Math.atan2(u[1], u[0]), at = (s, d) => [p[0] + u[0] * s - u[1] * d, p[1] + u[1] * s + u[0] * d], N_ = Math.ceil(mezzo * 2 / .42);
    for (let i = 0; i < N_; i++) { const [x, y] = at(-mezzo + (i + .5) * mezzo * 2 / N_, 0); pezzo(x, y, terra(x, y) + .09 + .015 * caso(i, 8), mezzo * 2 / N_ - .04, .12, 3.4 + .2 * caso(i, 9), yaw); }
    for (const d of [-1.65, 1.65]) { for (let i = 0; i < 4; i++) { const [x, y] = at(-mezzo * .72 + i * mezzo * .48, d); pezzo(x, y, terra(x, y) - .4, .18, 2.6, .18, yaw); } for (let i = 0; i < 3; i++) { const [x, y] = at(-mezzo * .48 + i * mezzo * .48, d); pezzo(x, y, terra(x, y) + .9, mezzo * .48, .1, .12, yaw); } } }
  I.count = k; I.castShadow = true; I.frustumCulled = false; gruppo.add(I); }

/* sotto un ponticello il nastro d'acqua non si disegna: da lontano è più largo e più alto, e passava sopra l'assito */
/* i materiali che non hanno ritocchi propri possono usare lo stesso programma della scheda grafica: uno per materiale costava mezzo secondo ciascuno */
const seme_ = mt => mt.semeShader !== undefined ? mt.semeShader : (mt.semeShader = mt.onBeforeCompile === T3.Material.prototype.onBeforeCompile ? '' : mt.uuid);
const sottoPonti = mt => { const n = ponticelli.length; if (!n) return mt; const seme = seme_(mt), prima = mt.onBeforeCompile, chiaveDi = mt.customProgramCacheKey.bind(mt), uP = { value: ponticelli.map(b => new T3.Vector4(b.p[0], b.p[1], b.u[0], b.u[1])) }, uM = { value: ponticelli.map(b => b.mezzo) };
  mt.onBeforeCompile = (h, r) => { prima && prima.call(mt, h, r); h.uniforms.uPonti = uP; h.uniforms.uMezzi = uM;
    h.vertexShader = 'varying vec2 vPo;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPo = vec2(position.x, -position.z);');
    h.fragmentShader = `uniform vec4 uPonti[${n}]; uniform float uMezzi[${n}]; varying vec2 vPo;\n` + h.fragmentShader.replace('void main() {', `void main() {\nfor (int i = 0; i < ${n}; i++) { vec2 d = vPo - uPonti[i].xy; if (abs(dot(d, uPonti[i].zw)) < uMezzi[i] && abs(dot(d, vec2(-uPonti[i].w, uPonti[i].z))) < 1.75) discard; }`); };
  mt.customProgramCacheKey = () => 'ponti' + chiaveDi() + seme; return mt; };

if (livello === 'bassa') return { scavo: () => 0, aggiorna: () => false, passo: () => false, taglia: (m, nastro) => nastro ? sottoPonti(m) : m, giunte: [], cespi: null, ponticelli, bagnato: 0 }; // in bassa restano i nastri, con i loro ponticelli

/* la sezione in un punto: profondità dello scavo, pelo dell'acqua sotto il piano, quanto si è nel letto */
function sezione(x, y) {
  let best = null; for (const s of griglia.get(chiave(Math.floor(x / C), Math.floor(y / C))) || []) {
    const dx = x - s.a[0], dy = y - s.a[1], t = clamp(dx * s.u[0] + dy * s.u[1], 0, s.L), px = s.a[0] + s.u[0] * t, py = s.a[1] + s.u[1] * t, d = Math.hypot(x - px, y - py);
    const hw = s.hw * (1 + .34 * onda(px * 1.7, py * 1.7)), B = 1.8 + hw * .45 + .7 * onda(px * 1.4 + 40, py * 1.4), R = hw + Math.max(1.2, B); if (d >= R) continue;
    const D = .85 + s.hw * .14, prof = d < hw ? D * (1 - .22 * (d / hw) ** 2) : D * .78 * (1 - liscio((d - hw) / (R - hw))) + .02 * onda(x * 3, y * 3) * (1 - (d - hw) / (R - hw));
    if (!best || prof > best.prof) best = { prof, d, hw, R, s, px, py }; }
  if (!best) return null;
  /* dove la via costeggia l'acqua senza attraversarla il fosso non la mangia */
  const dv = distVia(x, y), guado = sulPonte(x, y) ? 0 : 1 - clamp((dv - 1.8) / 1.6, 0, 1);
  best.guado = guado; best.prof = Math.max(0, lerp(best.prof, Math.min(best.prof, .28), guado)); best.pelo = lerp(.5, .14, guado); return best;
}
const scavo = (x, y) => { if (!fuoriCitta(x, y)) return 0; const q = sezione(x, y); return !q || sulPonte(x, y) ? 0 : q.prof; };

/* ---------- la maschera: dove c'è il fosso, il terreno di sempre e il nastro non si disegnano ---------- */
const N = Math.ceil(RAGGIO * 2 / PASSO) + 8, dati = new Uint8Array(N * N), tex = new T3.DataTexture(dati, N, N, T3.RedFormat); tex.magFilter = tex.minFilter = T3.NearestFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
const maschera = { uFosso: { value: tex }, uFr: { value: new T3.Vector4(0, 0, 1, 1) }, uCerchio: { value: new T3.Vector3(0, 0, -1) }, uCitta: { value: new T3.Vector4(rettCitta.x0, rettCitta.y0, rettCitta.x1, rettCitta.y1) } };
/* il nastro d'acqua è più largo del fosso: dove c'è il fosso vero sparisce tutto, o ne spuntano schegge ai lati */
const taglia = (mt, nastro) => { const seme = seme_(mt), prima = mt.onBeforeCompile; mt.onBeforeCompile = (h, r) => { prima && prima.call(mt, h, r); Object.assign(h.uniforms, maschera);
    h.vertexShader = 'varying vec2 vFo;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFo = vec2(position.x, -position.z);');
    h.fragmentShader = 'uniform sampler2D uFosso; uniform vec4 uFr, uCitta; uniform vec3 uCerchio; varying vec2 vFo;\n' + h.fragmentShader.replace('void main() {', 'void main() {\n' + (nastro ? 'if (distance(vFo, uCerchio.xy) < uCerchio.z && !(vFo.x > uCitta.x && vFo.y > uCitta.y && vFo.x < uCitta.z && vFo.y < uCitta.w)) discard;\n' : '') + '{ vec2 f = (vFo - uFr.xy) / uFr.zw; if (f.x > 0. && f.y > 0. && f.x < 1. && f.y < 1. && texture2D(uFosso, f).r > .5) discard; }'); };
  const k = mt.customProgramCacheKey.bind(mt); mt.customProgramCacheKey = () => 'fosso' + (nastro ? 'n' : '') + k() + seme; return mt; };

/* ---------- materiali ---------- */
const mtSponde = materia(); mtSponde.side = T3.DoubleSide;
const uT = { value: 0 }, mtAcqua = new T3.MeshBasicMaterial({ color: 0xffffff, fog: true, transparent: true });
mtAcqua.onBeforeCompile = h => { h.uniforms.uT = uT;
  h.vertexShader = 'attribute vec3 corso; attribute float bordo; varying float vBordo; varying vec3 vCorso; varying vec3 vW;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBordo = bordo; vCorso = corso; vW = (modelMatrix * vec4(position, 1.)).xyz;');
  h.fragmentShader = 'uniform float uT; varying float vBordo; varying vec3 vCorso; varying vec3 vW;\n' + h.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vec2(vW.x, -vW.z), c = vCorso.xy, q = vec2(dot(p, c), dot(p, vec2(-c.y, c.x))); q.x -= uT * .7;
    float a = sin(q.x * 1.3 + sin(q.y * 2.3) * 2.) + sin(q.x * 2.9 - q.y * 8.1 + uT * 1.7) * .5 + sin(q.y * 13.7 + q.x * 1.1 - uT * 1.1) * .4; /* increspature allungate nel verso della corrente */
    vec3 v = normalize(cameraPosition - vW); float rasente = pow(1. - clamp(v.y + a * .025, 0., 1.), 3.);
    vec3 fondo = mix(vec3(.085, .09, .045), vec3(.012, .034, .028), vCorso.z), cielo = vec3(.13, .21, .31);
    diffuseColor.rgb = mix(fondo, cielo, clamp(.08 + rasente * .8 + a * .03, 0., 1.)) + vec3(.035, .05, .065) * smoothstep(1., 1.9, a) * (.3 + rasente) * (1. - smoothstep(.15, .6, length(fwidth(p))));
    diffuseColor.a = smoothstep(0., .5, vCorso.z) * mix(.7, .95, max(vCorso.z, rasente)) + .12 * smoothstep(0., .08, vCorso.z); diffuseColor.a *= 1. - smoothstep(-.22, .22, vBordo); /* il margine segue la distanza dall’asse, non le facce del terreno */ }`); };

/* canne: un ciuffo di lame */
const canna = (() => { const P = [], Cc = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .06 + .22 * caso(i, 3), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .8 + .7 * caso(i, 4), w = .022, px = x * 1.6, pz = z * 1.6; P.push(x - w, 0, z, x + w, 0, z, px, h, pz); for (const k of [.45, .45, 1.15]) Cc.push(.19 * k, .27 * k, .08 * k); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; })();
const CANNE = ALTA ? 5000 : 1200, canne = new T3.InstancedMesh(canna, new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }), CANNE);
const FOGLIE = 700, cespi = new T3.InstancedMesh(chiomaGeo(2, 4), chiomaMat(), FOGLIE), sassi = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 0), new T3.MeshLambertMaterial({ color: new T3.Color('#a39a88').convertSRGBToLinear(), flatShading: true }), ALTA ? 1800 : 500);
for (const I of [canne, cespi, sassi]) { I.count = 0; I.frustumCulled = false; I.setColorAt(0, new T3.Color(1, 1, 1)); gruppo.add(I); } cespi.castShadow = ALTA;

/* ---------- il fosso attorno a chi guarda ---------- */
let sponde = null, acqua = null, centro = null, bagnato = [], attivo = false;
const lineare = h => new T3.Color(h).convertSRGBToLinear().toArray(), TERRA_ = lineare('#80684a'), GHIAIA = lineare('#a89c82'), FONDO = lineare('#6e6650'), UMIDO = lineare('#5f6b3a'), STRADA = lineare('#c0ad86');
function costruisci(x0, y0) {
  const ox = Math.floor((x0 - RAGGIO) / PASSO) - 4, oy = Math.floor((y0 - RAGGIO) / PASSO) - 4; dati.fill(0);
  const celle = [], visti = new Set();
  for (let ci = Math.floor((x0 - RAGGIO) / C); ci <= Math.floor((x0 + RAGGIO) / C); ci++) for (let cj = Math.floor((y0 - RAGGIO) / C); cj <= Math.floor((y0 + RAGGIO) / C); cj++) for (const s of griglia.get(chiave(ci, cj)) || []) { if (visti.has(s)) continue; visti.add(s);
    const r = s.hw * 2 + 5, i0 = Math.floor((Math.min(s.a[0], s.b[0]) - r) / PASSO), i1 = Math.floor((Math.max(s.a[0], s.b[0]) + r) / PASSO), j0 = Math.floor((Math.min(s.a[1], s.b[1]) - r) / PASSO), j1 = Math.floor((Math.max(s.a[1], s.b[1]) + r) / PASSO);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const I = i - ox, J = j - oy; if (I < 0 || J < 0 || I >= N || J >= N || dati[J * N + I]) continue; const x = (i + .5) * PASSO, y = (j + .5) * PASSO; if (Math.hypot(x - x0, y - y0) > RAGGIO || !fuoriCitta(x, y)) continue;
      const q = proietta(x, y, s.a, s.b); if (Math.hypot(q[0] - x, q[1] - y) > r) continue; const z = sezione(x, y); if (!z || z.d > z.R - .2 && z.prof <= 0) continue; dati[J * N + I] = 255; celle.push([i, j]); } }
  tex.needsUpdate = true; maschera.uFr.value.set(ox * PASSO, oy * PASSO, N * PASSO, N * PASSO); maschera.uCerchio.value.set(x0, y0, RAGGIO - 4);
  const nodi = new Map(), P = [], Cc = [], K = [], ix = [], acq = [], cor = [], bor = [], ia = [];
  const nodo = (i, j) => { const k = chiave(i, j); let n = nodi.get(k); if (n !== undefined) return n; const x = i * PASSO, y = j * PASSO, z = sezione(x, y), h = disegnato(x, y), orlo = [[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([a, b]) => { const I = i + a - ox, J = j + b - oy; return I < 0 || J < 0 || I >= N || J >= N || !dati[J * N + I]; }), prof = !orlo && z && fuoriCitta(x, y) ? z.prof : 0; /* sull’orlo dello scavo la sponda coincide col terreno, o resta uno spiraglio */
    const prato = colSuolo(x, y, h, 0); /* stessa tinta e stessa trama dei campi attorno */ let c = [prato[0], prato[1], prato[2]], campo = prato[3] || 0;
    if (z) { const e = liscio(clamp(prof / .28, 0, 1)), ghiaia = liscio(clamp((prof - .34) / .22, 0, 1)), letto = liscio(clamp((prof - .7) / .3, 0, 1)), g = .86 + .28 * caso(i, j), erba = clamp(onda(x * 3.1, y * 3.1) * 1.6, 0, 1) * (1 - ghiaia);
      const mix = (col, t) => { c = c.map((v, m) => lerp(v, col[m] * g, t)); }; mix(UMIDO, clamp(prof * 7, 0, 1) * .6); mix(TERRA_, e * (1 - erba * .75)); mix(GHIAIA, Math.max(ghiaia, z.guado * .9)); mix(FONDO, letto * (1 - z.guado)); if (z.guado && distVia(x, y) < 1.7) { c = c.map((v, m) => lerp(v, STRADA[m] * (.9 + .2 * caso(i, j)), .85)); campo = 0; } /* la strada scende nel guado */ campo *= 1 - clamp(prof * 6, 0, 1); }
    n = P.length / 3; P.push(x, h - prof - ZERO, -y); Cc.push(...c); K.push(campo); nodi.set(k, n); return n; };
  bagnato = [];
  for (const [i, j] of celle) { const a = nodo(i, j), b = nodo(i + 1, j), c = nodo(i, j + 1), d = nodo(i + 1, j + 1); ix.push(a, b, c, b, d, c);
    // bordo: una gonnella verso il basso chiude le fessure con il terreno di sempre
    for (const [di, dj, m, n] of [[-1, 0, c, a], [1, 0, b, d], [0, -1, a, b], [0, 1, d, c]]) { const I = i + di - ox, J = j + dj - oy; if (I >= 0 && J >= 0 && I < N && J < N && dati[J * N + I]) continue; const v = P.length / 3; for (const s of [m, n]) { P.push(P[s * 3], P[s * 3 + 1] - .7, P[s * 3 + 2]); Cc.push(Cc[s * 3], Cc[s * 3 + 1], Cc[s * 3 + 2]); K.push(K[s]); } ix.push(m, v, n, n, v, v + 1); }
    const x = (i + .5) * PASSO, y = (j + .5) * PASSO, z = sezione(x, y); if (!z || z.d > z.hw + (z.R - z.hw) * .8) continue; /* il piano dell’acqua entra sotto le sponde: il margine lo disegna il terreno */
    const v = acq.length / 3, u = z.s.u; let dentro = false;
    for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = (i + di) * PASSO, Y = (j + dj) * PASSO, w = sezione(X, Y) || z, h = terra(w.px, w.py) - w.pelo; if (w.prof > w.pelo + .02) dentro = true; acq.push(X, h - ZERO, -Y); cor.push(u[0], u[1], clamp((w.prof - w.pelo) / .7, 0, 1)); bor.push(w.d - w.hw - (w.R - w.hw) * .2); }
    if (!dentro) { acq.length = v * 3; cor.length = v * 3; bor.length = v; continue; } ia.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); bagnato.push([x, y]); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(Cc, 3)); g.setAttribute('campo', new T3.Float32BufferAttribute(K, 1)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere();
  const w = new T3.BufferGeometry(); w.setAttribute('position', new T3.Float32BufferAttribute(acq, 3)); w.setAttribute('corso', new T3.Float32BufferAttribute(cor, 3)); w.setAttribute('bordo', new T3.Float32BufferAttribute(bor, 1)); w.setIndex(ia); w.computeBoundingSphere();
  if (!sponde) { sponde = new T3.Mesh(g, mtSponde); sponde.receiveShadow = true; acqua = new T3.Mesh(w, mtAcqua); acqua.renderOrder = 1; gruppo.add(sponde, acqua); } else { sponde.geometry.dispose(); acqua.geometry.dispose(); sponde.geometry = g; acqua.geometry = w; }
  // vegetazione di ripa e ciottoli, sempre negli stessi posti
  const m = new T3.Matrix4(), e = new T3.Quaternion(), su = new T3.Vector3(0, 1, 0), col = new T3.Color(); let nc = 0, nf = 0, ns = 0;
  const posa = (I, n, x, y, h, sx, sy, sz, yaw, tinta) => { m.compose(new T3.Vector3(x, h - ZERO, -y), e.setFromAxisAngle(su, yaw), new T3.Vector3(sx, sy, sz)); I.setMatrixAt(n, m); I.setColorAt(n, col.setScalar(tinta)); };
  for (const [i, j] of celle) { const r = caso(i, j + 5), x = (i + caso(i, j + 1)) * PASSO, y = (j + caso(i + 1, j)) * PASSO, z = sezione(x, y); if (!z || !fuoriCitta(x, y)) continue; const t = (z.d - z.hw) / (z.R - z.hw), dv = distVia(x, y), h = terra(x, y) - z.prof;
    if (ns < sassi.instanceMatrix.count && t > -.4 && t < .45 && r < (z.guado > .3 ? .3 : .11)) { const k = .07 + .2 * caso(i, j + 9) ** 2; posa(sassi, ns++, x, y, h + k * .25, k * 1.3, k * .6, k, r * 40, .75 + .5 * caso(j, i)); }
    if (dv < 4.5 || sulPonte(x, y)) continue;
    const sgombro = dv > 10 && !ponticelli.some(b => Math.hypot(b.p[0] - x, b.p[1] - y) < b.mezzo + 8); /* salici e pioppi stanno larghi: non coprano guadi e ponticelli */
    const folto = .5 + .5 * onda(x * 1.9 + 7, y * 1.9);
    if (t > -.1 && t < .7 && r > .11 && r < .11 + folto * (ALTA ? .85 : .4)) for (let q = 0; q < (ALTA ? 2 : 1) && nc < CANNE; q++) { const k = .75 + .7 * caso(i + q, j + 3); posa(canne, nc++, x + (q ? .55 * (caso(j, i) - .5) : 0), y + (q ? .55 * (caso(i, j) - .5) : 0), h - .05, k, k, k, r * 57 + q, .8 + .45 * caso(j, i + 2 + q)); }
    if (sgombro && nf < FOGLIE && t > .65 && r > .78 && folto > .3) { const k = .55 + 1.1 * caso(i, j + 7); posa(cespi, nf++, x, y, h + k * .5, k, k, k, r * 31, 1); cespi.setColorAt(nf - 1, col.set(r < .95 ? '#5d7040' : '#7d8f5c').convertSRGBToLinear()); } }
  for (const [I, n] of [[canne, nc], [cespi, nf], [sassi, ns]]) { I.count = n; I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; }
}
function spegni() { if (!attivo) return false; attivo = false; maschera.uCerchio.value.z = -1; dati.fill(0); tex.needsUpdate = true; for (const o of [sponde, acqua, canne, cespi, sassi]) if (o) o.visible = false; bagnato = []; return true; }
/* x, y: dove si guarda; vicino: falso in volo alto, dove bastano i nastri */
function aggiorna(x, y, vicino) { if (!vicino) return spegni(); if (attivo && Math.hypot(x - centro[0], y - centro[1]) < RAGGIO * .25) return false;
  centro = [x, y]; attivo = true; costruisci(x, y); for (const o of [sponde, acqua, canne, cespi, sassi]) o.visible = true; return true; }
let conto = 0, prossima = false;
/* lo scorrimento: si ridisegna a fotogrammi alterni, e solo con dell'acqua vicina */
function passo(dt, x, y) { uT.value = (uT.value + dt) % 3600; if (!attivo || !ALTA) return false; if (--conto <= 0) { conto = 20; prossima = bagnato.some(p => Math.abs(p[0] - x) < 90 && Math.abs(p[1] - y) < 90); } return prossima && (conto & 1) === 0; }
return { scavo, aggiorna, passo, taglia: (m, nastro) => { taglia(m, nastro); return nastro ? sottoPonti(m) : m; }, cespi, ponticelli, giunte, get bagnato() { return bagnato.length; } };
};
