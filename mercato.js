/* Ikuvium · il mercato del Campo Mercatale (oggi piazza 40 Martiri). Pianta: docs/mestieri.md §3.4.
   Documentato: il Campus mercatalis del Duecento, mercato degli animali vivi su terra battuta, e il Campo Mercatale
   nello Statuto del 1338. Banchi, merci, disposizione e gente sono ricostruzione o invenzione.
   Banchi, merci, botteghe, recinto, tavolo del notaio, bestie, carretto e figure sono i modelli di Blender (botteghe.py,
   bestie.py, artigiani.py): ricostruzioni di gioco, vedi docs/botteghe.md.
   Metri di citta.js: x est, y nord. creaMercato(env) -> { anno(y), passo(dt, camera, giocatore), ostacolo(x, y), fiera(si), punti, centro, attivo } */
window.creaMercato = function ({ T3, S, quota, ZERO, ridisegna, case_, muri, solido = () => false, occupato = () => false }) {

const DA = 1200, BANCHI_DA = 1250, A = 1400, FIERA_DA = 1394, STALLA_DA = 1338;
const C = [-128, -95], T = [-.447, .894], N = [.894, .447]; // lungo le file (curva di livello) e verso monte
const RECINTO = { c: [-165, -70], a: 10, b: 8 }, PESA = [-112, -72], NOTAIO = [-118, -66];
const FILE = [{ k: -12, n: 6, merci: ['#b5653a', '#8a5a34', '#c9a26a'] }, { k: -4, n: 8, merci: ['#d8b35a', '#7e8c3f', '#e6dcc2'] },
  { k: 4, n: 8, merci: ['#8c3b32', '#3f5a78', '#6d4a2e'] }, { k: 12, n: 6, merci: ['#a35a52', '#b9b4a8', '#55514c'] }];
const P = (u, w) => [C[0] + T[0] * u + N[0] * w, C[1] + T[1] * u + N[1] * w];
const alto = (x, y) => quota(x, y) - ZERO;
let caso = 7; const rnd = () => (caso = (caso * 16807) % 2147483647) / 2147483647;

/* ombra finta sotto i piedi (quelle vere si ricalcolano di rado): senza, le figure sembrano sospese */
const TONDO = new T3.CircleGeometry(1, 16), MACCHIA = new T3.MeshBasicMaterial({ color: 0, transparent: true, opacity: .26, depthWrite: false });
const radice = new T3.Group(); radice.visible = false; S.add(radice);
const gStadera = new T3.Group(), gBanchi = new T3.Group(), gFiera = new T3.Group(), gBestie = new T3.Group(), gNotaio = new T3.Group(), gGente = new T3.Group();
radice.add(gBanchi, gFiera, gBestie, gGente, gStadera, gNotaio); gFiera.visible = false;

/* ---------- volumi provvisori, uniti per colore: pochi disegni ---------- */
const cubo = new T3.BoxGeometry(1, 1, 1).toNonIndexed(), MATS = new Map();
const materiale = c => { if (!MATS.has(c)) MATS.set(c, new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear(), side: T3.DoubleSide })); return MATS.get(c); };
function Mucchio() {
  const per = new Map(), m = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(), v = new T3.Vector3(), nm = new T3.Matrix3();
  return {
    /* pezzo in coordinate di un ancoraggio: o = [x, y, quota, angolo] ; lx lungo, ly in alto, lz verso monte */
    box(o, col, lx, ly, lz, sx, sy, sz, rx = 0, ry = 0) {
      const [x, y, h, th] = o, c = Math.cos(th), s = Math.sin(th);
      v.set(x + c * lx + s * lz, h + ly, -y - s * lx + c * lz); e.set(rx, th + ry, 0, 'YXZ'); q.setFromEuler(e); m.compose(v, q, new T3.Vector3(sx, sy, sz)); nm.getNormalMatrix(m);
      let d = per.get(col); if (!d) per.set(col, d = { p: [], n: [] });
      const p = cubo.attributes.position, n = cubo.attributes.normal, w = new T3.Vector3();
      for (let i = 0; i < p.count; i++) { w.fromBufferAttribute(p, i).applyMatrix4(m); d.p.push(w.x, w.y, w.z); w.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); d.n.push(w.x, w.y, w.z); }
    },
    in(gruppo, ombra = true) { for (const [col, d] of per) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(d.n, 3));
      const o = new T3.Mesh(g, materiale(col)); o.castShadow = ombra; o.receiveShadow = true; gruppo.add(o); } }
  };
}
const ang = Math.atan2(T[1], T[0]);
const ancora = (x, y, th = ang) => [x, y, alto(x, y), th];
const banchi = [], ostacoli = [], venditori = [];
const rettangolo = (c, u, a, b, g) => ostacoli.push({ c, u, a, b, g }); // a lungo u, b di traverso
const LEGNO = '#7a5a3a', SCURO = '#4d3826', TELE = ['#d9cfb4', '#a8433a', '#c2a35b', '#7f8a73'];

function banco(M, c, merci, gruppo) {
  const o = ancora(...c);
  M.box(o, LEGNO, 0, .82, 0, 2.2, .07, .9);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { M.box(o, SCURO, sx * 1, .2, sz * .36, .09, 1.2, .09); M.box(o, SCURO, sx * 1.27, .9, sz * .95, .07, 2.6, .07); }
  const tela = TELE[rnd() * TELE.length | 0];
  M.box(o, tela, 0, 2.24, 0, 2.7, .04, 2.1, -.12);
  for (let i = 0; i < 9; i++) { const col = merci[rnd() * merci.length | 0], l = .18 + .2 * rnd(), h = .08 + .2 * rnd(); M.box(o, col, -.95 + i * .235 + (rnd() - .5) * .06, .86 + h / 2, (rnd() - .5) * .45, l * .8, h, l, 0, rnd() * 3); }
  for (let i = 0; i < 2; i++) M.box(o, '#9a7b4f', -.6 + 1.2 * i + rnd() * .3, .22, -.62, .42, .42, .42, 0, rnd()); // ceste davanti
  rettangolo(c, T, 1.33, .95, gruppo);
}
{ const M = Mucchio();
  for (const f of FILE) for (let i = 0; i < f.n; i++) {
    const u = -18 + 36 * (i + .5) / f.n, c = P(u, f.k);
    banco(M, c, f.merci, gBanchi); banchi.push(c);
    if (rnd() < .62 && venditori.length < 16) venditori.push(P(u + (rnd() - .5) * .3, f.k + .72));
  }
  M.in(gBanchi); }
{ const M = Mucchio(); // fiera di maggio: due file in più agli estremi
  for (const [k, merci] of [[-20, ['#c9a26a', '#8c3b32']], [20, ['#3f5a78', '#d8b35a']]]) for (let i = 0; i < 5; i++) banco(M, P(-12 + 6 * i, k), merci, gFiera);
  M.in(gFiera); }

/* recinto, bestie, stadera e tavolo del notaio: ci sono anche quando il mercato è solo di animali */
{ const M = Mucchio(), { c, a, b } = RECINTO;
  const lati = [[[-a, -b], [a, -b]], [[a, b], [-a, b]], [[-a, b], [-a, -b]], [[a, -b], [a, -2]], [[a, 2], [a, b]]]; // cancello di 4 m verso i banchi
  for (const [p, q] of lati) { const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); rettangolo([c[0] + (p[0] + q[0]) / 2, c[1] + (p[1] + q[1]) / 2], [dx / L, dy / L], L / 2, .15, gBestie); }
  for (const x of [-a, a]) rettangolo([c[0] + x * .1, c[1] + 6.4], [1, 0], 3.6, .8, gBestie);
  { const Ms = Mucchio(), o = ancora(...PESA); for (const s of [-1, 1]) Ms.box(o, SCURO, s * .7, 1.1, 0, .14, 2.3, .14); Ms.box(o, SCURO, 0, 2.2, 0, 1.6, .14, .14); Ms.box(o, '#44403a', .1, 1.95, 0, 1.2, .05, .05);
    for (const [x, y] of [[-.4, 1.25], [.55, 1.45]]) { Ms.box(o, '#44403a', x, (y + 1.95) / 2, 0, .015, 1.95 - y, .015); Ms.box(o, LEGNO, x, y, 0, .5, .05, .4); } Ms.in(gStadera); rettangolo(PESA, [Math.cos(ang), Math.sin(ang)], .85, .35, gBestie); }
  rettangolo(NOTAIO, T, .9, .5, gBestie); // il tavolo è il modello tavolo_notaio
  M.in(gBestie); }

/* ---------- stallaggio: RICOSTRUZIONE ----------
   Lo Statuto del 1338 nomina asinai, carrettieri, vetturali e mulattieri (docs/mestieri.md §2.2): per questo compare dal 1338.
   Il luogo, accanto al recinto, la forma della tettoia e il noleggio dei cavalli sono invenzione. */
const gStalla = new T3.Group(); radice.add(gStalla); gStalla.visible = false;
const STALLA = [-162, -92], Q = (u, w) => [STALLA[0] + T[0] * u + N[0] * w, STALLA[1] + T[1] * u + N[1] * w]; // u lungo la curva di livello, w verso monte
const VERSO_VALLE = Math.atan2(-N[0], -N[1]), cavalli = [];
/* gli ingombri: la tettoia disegnata è il modello stallaggio.js */
{ const ferma = (u, w, a, b) => rettangolo(Q(u, w), T, a, b, gStalla);
  for (const u of [-5, -1.7, 1.7, 5]) ferma(u, 1.5, .12, .12);
  ferma(0, -1.4, 5.1, .42); ferma(-2, 4.5, 2.1, .1); ferma(3.5, 4.5, .1, .1); // parete e mangiatoia, stanghe, palo libero
  ferma(7, .2, 1.15, .4); ferma(-6.8, 0, 1.15, 1.25); } // abbeveratoio, fieno
for (const [u, manto] of [[-3.3, [1, 1, 1]], [0, [.42, .38, .38]], [3.3, [1.7, 1.45, 1.2]]]) { cavalli.push({ tipo: 'cavallo', bestia: true, stalla: true, lavoro: 'fermo', p: Q(u, .35), verso: VERSO_VALLE, manto }); rettangolo(Q(u, .35), T, .42, 1.25, gStalla); }
cavalli.push({ tipo: 'asino', bestia: true, stalla: true, basto: true, lavoro: 'fermo', p: Q(-2, 5.65), verso: VERSO_VALLE }); rettangolo(Q(-2, 5.65), T, .35, .95, gStalla);

/* ---------- modelli di Blender: banchi, merci, botteghe ---------- */
const TIPI = ['banco_vasellame', 'banco_ortaggi', 'banco_stoffe', 'banco_pane'], gBotteghe = new T3.Group(), artigiani = []; radice.add(gBotteghe);
/* In qualità alta si vedono i modelli ricchi solo entro VICINO metri dalla camera: oltre non fanno differenza e costano milioni di triangoli.
   I file _alta usano lo stesso nome dei normali in MODELLI_GLB: si caricano in fila, prima il normale. */
const RICCO = window.QUALITA.livello === 'alta', VICINO = 25, VICINO_MERCI = 12, FIGURE_RICCHE = 8, semplici = {}, serie = [], singoli = [];
const semplice = id => !RICCO ? window.QUALITA.carica(id) : new Promise(ok => { const c = document.createElement('script'); c.src = 'modelli/' + id + '.js';
  c.onload = () => { c.remove(); const g = window.MODELLI_GLB || {}; ok(g[id] || null); delete g[id]; }; c.onerror = () => { c.remove(); ok(null); }; document.head.append(c); });
async function leggi(id, d) {
  const z = Uint8Array.from(atob(d.gz || d.glb), c => c.charCodeAt(0));
  const dati = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer;
  const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(dati, '', ok, no)); g.scene.userData.id = id; return { d, g };
}
let fila = Promise.resolve(); const inFila = f => fila = fila.then(f, f), letti = {}, ricchi = {};
const modello = id => letti[id] || (letti[id] = inFila(async () => { const d = semplici[id] = await semplice(id); if (!d) throw new Error('manca ' + id); return leggi(id, d); }));
const ricco = id => ricchi[id] || (ricchi[id] = modello(id).then(() => inFila(async () => { const d = await window.QUALITA.carica(id); return d && d.gz !== semplici[id].gz ? leggi(id, d) : null; })));
/* copie di un modello in più punti [x, y, angolo]: un disegno solo per maglia */
function maglie(nodo, n, gruppo) {
  nodo.updateWorldMatrix(true, true); const base = new T3.Matrix4().copy(nodo.matrixWorld).invert(), L = [];
  nodo.traverse(o => { if (!o.isMesh) return; const I = new T3.InstancedMesh(o.geometry, o.material, n); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; gruppo.add(I); L.push({ I, dentro: base.clone().multiply(o.matrixWorld) }); });
  return L;
}
const tmp = new T3.Matrix4();
function riempi(L, matrici) { for (const { I, dentro } of L) { matrici.forEach((m, i) => I.setMatrixAt(i, tmp.multiplyMatrices(m, dentro))); I.count = matrici.length; I.instanceMatrix.needsUpdate = true; } }
function copie(nodo, posti, gruppo) {
  const q = new T3.Quaternion(), su = new T3.Vector3(0, 1, 0), uno = new T3.Vector3(1, 1, 1);
  const matrici = posti.map(([x, y, th]) => new T3.Matrix4().compose(new T3.Vector3(x, alto(x, y), -y), q.setFromAxisAngle(su, th), uno));
  let radice_ = nodo; while (!radice_.userData.id) radice_ = radice_.parent;
  const r = { id: radice_.userData.id, nome: nodo === radice_ ? null : nodo.name, posti, matrici, gruppo, lontano: maglie(nodo, posti.length, gruppo), vicino: null };
  riempi(r.lontano, matrici); serie.push(r);
}
/* un pezzo unico (bottega, carretto) già posato: posa() va ripetuta sulla versione ricca */
const singolo = (s, p, gruppo, posa) => { s.traverse(x => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); gruppo.add(s); singoli.push({ id: s.userData.id, lontano: s, vicino: null, p, gruppo, posa }); };
async function arricchisci() {
  const letti = {}, prendi = async id => id in letti ? letti[id] : (letti[id] = await ricco(id));
  for (const r of serie) { const x = await prendi(r.id); if (x) { r.vicino = maglie(r.nome ? x.g.scene.getObjectByName(r.nome) : x.g.scene, r.posti.length, r.gruppo); riempi(r.vicino, []); lod = null; } }
  for (const r of singoli) { const x = await prendi(r.id); if (x) { const s = x.g.scene; s.position.copy(r.lontano.position); s.rotation.copy(r.lontano.rotation); if (r.posa) r.posa(s, x.d); s.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); s.visible = false; r.gruppo.add(s); r.vicino = s; lod = null; } }
  for (const id in figure) { const x = await prendi(id); if (x) { figure[id].ricco = scheda(id, x); lod = null; } }
}
/* sceglie chi è ricco e chi no; rende true se è cambiato qualcosa */
let lod = null;
function scegli(cam) {
  if (!RICCO || lod && Math.hypot(cam.x - lod[0], cam.y - lod[1], cam.z - lod[2]) < 1.5 && (lod[3] -= 1) > 0) return false;
  lod = [cam.x, cam.y, cam.z, 30]; // anche stando fermi la gente si sposta: ogni mezzo secondo si rifà
  const lontananza = (x, y) => Math.hypot(cam.x - x, cam.y - alto(x, y) - 1, cam.z + y), vicino = (x, y, r = VICINO) => lontananza(x, y) < r; let cambiato = false;
  for (const r of serie) { if (!r.vicino) continue; const k = r.posti.map(([x, y]) => vicino(x, y, r.id === 'merci' ? VICINO_MERCI : VICINO) ? 1 : 0).join(''); if (k === r.k && r.vicino[0].I.count === r.n) continue; r.k = k; riempi(r.vicino, r.matrici.filter((m, i) => k[i] === '1')); riempi(r.lontano, r.matrici.filter((m, i) => k[i] === '0')); r.n = r.vicino[0].I.count; cambiato = true; }
  for (const r of singoli) { if (!r.vicino) continue; const v = vicino(...r.p); if (r.vicino.visible !== v) { r.vicino.visible = v; r.lontano.visible = !v; cambiato = true; } }
  const primi = new Set(gente.filter(u => u.o.visible && vicino(...u.p)).sort((a, b) => lontananza(...a.p) - lontananza(...b.p)).slice(0, FIGURE_RICCHE));
  for (const u of gente) if (cambia(u, primi.has(u))) cambiato = true;
  return cambiato;
}
let arredato = false;
async function arreda() {
  if (arredato) return; arredato = true;
  const M = {}; for (const id of TIPI) M[id] = await modello(id);
  const file = FILE.map((f, j) => ({ id: TIPI[j], posti: Array.from({ length: f.n }, (_, i) => [...P(-18 + 36 * (i + .5) / f.n, f.k), ang]) }));
  gBanchi.clear(); for (const f of file) copie(M[f.id].g.scene, f.posti, gBanchi);
  gFiera.clear(); [[-20, 'banco_stoffe'], [20, 'banco_vasellame']].forEach(([k, id]) => copie(M[id].g.scene, Array.from({ length: 5 }, (_, i) => [...P(-12 + 6 * i, k), ang]), gFiera));
  const merci = (await modello('merci')).g.scene, nodo = n => merci.getObjectByName(n), extra = {};
  for (const f of FILE) for (const u of [-20.5, 20.5]) for (let i = 0; i < 3; i++) { const n = ['sacco', 'botte', 'cesta_mele', 'cesta_verdura', 'sacco_aperto', 'cesta'][rnd() * 6 | 0]; (extra[n] = extra[n] || []).push([...P(u + (rnd() - .5) * .8, f.k - .7 + i * .7), rnd() * 6.3]); }
  for (const n in extra) if (nodo(n)) copie(nodo(n), extra[n], gBanchi);
  for (const f of FILE) for (const u of [-20.5, 20.5]) rettangolo(P(u, f.k), T, .6, 1.2, gBanchi);
  if (nodo('stadera')) { gStadera.clear(); copie(nodo('stadera'), [[...PESA, ang]], gStadera); }
  copie((await modello('tavolo_notaio')).g.scene, [[...NOTAIO, ang]], gNotaio);
  await recinto(); await tettoia(); await carretto(); await botteghe(); ridisegna();
}
async function recinto() {
  const r = (await modello('recinto')).g.scene, { c, a, b } = RECINTO, tratti = [];
  const tratto = r.getObjectByName('tratto'); tratto.geometry || tratto.updateWorldMatrix(true, true);
  const cassa = new T3.Box3().setFromObject(tratto), capo = cassa.min.x - tratto.getWorldPosition(new T3.Vector3()).x; // dove comincia il tratto rispetto alla sua origine
  for (const [p, q] of [[[-a, -b], [a, -b]], [[a, b], [-a, b]], [[-a, b], [-a, -b]], [[a, -b], [a, -2]], [[a, 2], [a, b]]]) {
    const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), th = Math.atan2(dy, dx), n = Math.round(L / 2);
    for (let i = 0; i < n; i++) { const t = (i * 2 - (capo > -.5 ? capo : -1)) / L; tratti.push([c[0] + p[0] + dx * t, c[1] + p[1] + dy * t, th]); }
  }
  copie(tratto, tratti, gBestie); copie(r.getObjectByName('palo'), [[c[0] + a, c[1] - 2, 0], [c[0] + a, c[1] + b, 0]], gBestie);
}
/* la tettoia dello stallaggio: i pezzi a terra elencati in punti seguono il pendio */
async function tettoia() {
  const { d, g } = await modello('stallaggio'), s = g.scene;
  const posa = (m, dati) => { for (const n in dati.punti) { const x = m.getObjectByName(n); if (x) x.position.y = alto(...Q(...dati.punti[n])) - alto(...STALLA); } };
  posa(s, d); s.position.set(STALLA[0], alto(...STALLA), -STALLA[1]); s.rotation.y = ang; singolo(s, STALLA, gStalla, posa);
}
/* un carretto staccato, con le stanghe a terra, di fianco alla pesa */
async function carretto() {
  const { d, g } = await modello('carretto'), s = g.scene, o = [PESA[0] + 4.5, PESA[1] - 6];
  const posa = (m, dati) => { for (const n of ['cassa', 'carico']) { const x = m.getObjectByName(n); if (x) x.rotation.x = dati.posa_ferma; } };
  posa(s, d); s.position.set(o[0], alto(...o), -o[1]); s.rotation.y = 2.2; singolo(s, o, gBanchi, posa);
  rettangolo(o, [1, 0], 1.3, 1.3, gBanchi);
}
/* una bottega contro il muro di casa più vicino al punto voluto, col davanti sulla via */
function muroVicino([px, py], adatto) {
  let best = null;
  for (const c of case_) for (let i = 0; i < c.P.length; i++) { const a = c.P[i], b = c.P[(i + 1) % c.P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 4.4) continue;
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = Math.hypot(m[0] - px, m[1] - py); if (best && d >= best.d || d > 60) continue;
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let n = [t[1], -t[0]]; const pt = (u, w) => [m[0] + t[0] * u + n[0] * w, m[1] + t[1] * u + n[1] * w];
    if (muri(...pt(0, .6))) n = [-n[0], -n[1]]; // il verso del poligono non conta
    if (!muri(...pt(0, -.6)) || [-2, 0, 2].some(u => [.5, 1.6, 2.8].some(w => muri(...pt(u, w))))) continue;
    const q0 = quota(...pt(0, .3)); if ([-2.2, 0, 2.2].some(u => [.2, 1, 1.8, 3].some(w => Math.abs(quota(...pt(u, w)) - q0) > .35))) continue; // davanti il suolo è piano
    if ([-2.2, 0, 2.2].some(u => [4.5, 6, 7.5].some(w => !muri(...pt(u, w)) && quota(...pt(u, w)) < q0 - .8))) continue; // niente sponde del torrente a pochi passi
    if (adatto && !adatto(m, n, t)) continue;
    best = { d, m, n, t }; }
  return best;
}
const sagome = []; // tratti di muro occupati dalle botteghe del campo
/* registro unico dei posti presi contro i muri, anche da popolo.js: due botteghe non si compenetrano */
const presi = new Map(), angoli = ({ c, n, a, f }) => [[-a, 0], [a, 0], [a, f], [-a, f]].map(([u, w]) => [c[0] - n[1] * u + n[0] * w, c[1] + n[0] * u + n[1] * w]);
const separati = (P, Q) => [P, Q].some(R => R.some((p, i) => { const q = R[(i + 1) % 4], x = q[1] - p[1], y = p[0] - q[0], l = Math.hypot(x, y) || 1, pr = S => S.map(v => (v[0] * x + v[1] * y) / l), A = pr(P), B = pr(Q); return Math.min(...B) - Math.max(...A) > .3 || Math.min(...A) - Math.max(...B) > .3; }));
const libero = (chi, c, n, largo, fondo) => { const P = angoli({ c, n, a: largo, f: fondo }); return [...presi].every(([k, r]) => k === chi || separati(P, angoli(r))); };
const occupa = (chi, c, n, largo, fondo) => presi.set(chi, { c, n, a: largo, f: fondo });
async function botteghe() {
  for (const [id, voluto, posto] of [['bottega_fabbro', [-45, -125], 'artigiano'], ['bottega_falegname', [-90, -140], 'artigiano']]) {
    const { d, g } = await modello(id), largo = d.ingombro[0] / 2 + 1.1, fondo = d.ingombro[1] + .6, w = muroVicino(voluto, (c, n) => libero(id, c, n, largo, fondo)); if (!w) { console.warn('mercato: nessun muro per ' + id); continue; }
    occupa(id, w.m, w.n, largo, fondo); const { m, n, t } = w, th = Math.atan2(-n[0], n[1]), o = [m[0] + n[0] * .05, m[1] + n[1] * .05], h = quota(o[0] + n[0], o[1] + n[1]) - ZERO;
    const s = g.scene; s.position.set(o[0], h, -o[1]); s.rotation.y = th; singolo(s, o, gBotteghe);
    rettangolo([o[0] + n[0] * .85, o[1] + n[1] * .85], t, d.ingombro[0] / 2, d.ingombro[1] / 2, gBotteghe);
    sagome.push({ c: m, n, mezzo: d.ingombro[0] / 2 });
    punti[id.slice(8)] = [+(o[0] + n[0] * 2.6).toFixed(1), +(o[1] + n[1] * 2.6).toFixed(1)];
    const p = d.posti[posto]; artigiani.push({ tipo: id.replace('bottega', 'artigiano'), lavoro: id === 'bottega_fabbro' ? 'martella' : 'pialla', p: [o[0] + Math.cos(th) * p.x + Math.sin(th) * p.z, o[1] + Math.sin(th) * p.x - Math.cos(th) * p.z], verso: -(p.ry + th), fisso: true });
  }
}

/* ---------- gente: il popolano di modelli/soldati_popolano.js ---------- */
const gente = [], figure = {}, vesti = new Map(); let caricata = false;
const PANNI = ['#77684a', '#6b3a2c', '#41566b', '#556344', '#8a7d68', '#5b4350', '#9a7434'];
async function carica() {
  if (caricata) return; caricata = true;
  await arreda();
  for (const id of ['soldati_popolano', 'mercante', 'artigiano_fabbro', 'artigiano_falegname', 'pecora', 'asino', 'cavallo', 'maiale', 'maiale_cinta', 'maiale_chiazze']) figure[id] = scheda(id, await modello(id));
  const posti = [];
  for (const p of venditori) posti.push({ p, verso: -ang + (rnd() - .5) * .2, banco: true });
  posti.push({ p: [PESA[0] - 1.3, PESA[1] - .2], verso: 1.4 }, { p: [NOTAIO[0] + N[0] * .75, NOTAIO[1] + N[1] * .75], verso: Math.atan2(-N[0], -N[1]) }, { p: [RECINTO.c[0] + 11.5, RECINTO.c[1] + 3], verso: -1.6 }, { p: [RECINTO.c[0] + 3, RECINTO.c[1] - 1], verso: 2.2 });
  for (let i = 0; i < Math.round(16 * window.QUALITA.p.gente); i++) { const corsia = [-16, -8, 0, 8, 16][i % 5], u = -19 + 38 * rnd(); posti.push({ p: P(u, corsia + (rnd() - .5) * 2), u, w: corsia + (rnd() - .5) * 2.2, va: rnd() < .5 ? 1 : -1, v: .65 + .45 * rnd(), sosta: rnd() * 6, gira: true }); }
  posti.push(...artigiani, ...cavalli);
  { const { c } = RECINTO, bestia = (tipo, x, y, verso) => posti.push({ tipo, bestia: true, lavoro: rnd() < .5 ? 'bruca' : 'fermo', p: [x, y], verso });
    for (let i = 0; i < 8; i++) bestia('pecora', c[0] - 7 + rnd() * 9, c[1] - 5 + rnd() * 9, rnd() * 6.3);
    for (let i = 0; i < 5; i++) bestia('asino', c[0] - 6 + i * 2.6, c[1] + 6.2, (rnd() - .5) * .5);
    for (let i = 0; i < 4; i++) bestia(['maiale', 'maiale_cinta', 'maiale_chiazze'][i % 3], c[0] + 2 + rnd() * 6, c[1] - 6 + rnd() * 4, rnd() * 6.3); } // razze e mantelli: ricostruzione
  for (const q of posti) {
    // le scelte a caso si fanno una volta: la versione ricca deve avere gli stessi panni
    const scelte = { colore: PANNI[rnd() * PANNI.length | 0], cappello: rnd() < .55 }, id = q.tipo || (q.banco ? 'mercante' : 'soldati_popolano');
    const scala = .92 + .12 * rnd(), rig = vestito(figure[id], q, scelte), o = new T3.Group(); o.scale.setScalar(scala); o.add(rig.radice);
    const u = { ...q, id, scelte, o, lontano: rig, vicino: null, rig, mixer: rig.mixer, azioni: rig.azioni, ora: null, vel: figure[id].passo * scala, colpi: figure[id].colpi };
    suona(u, q.lavoro || (q.banco ? 'vende' : 'fermo')); u.mixer.update(rnd() * 2.4); metti(u); gGente.add(o); gente.push(u);
  }
  applica(); ridisegna();
  if (RICCO) await arricchisci();
}
function scheda(id, { d, g }) {
  const clip = {}; for (const a of g.animations) { const c = a.clone(); // il braccio sinistro del popolano reggeva il forcone: lo si lascia pendere
    if (id === 'soldati_popolano') c.tracks = c.tracks.filter(t => !/^(braccio_s|avambraccio_s|mano_s)\./.test(t.name)); clip[a.name] = c; }
  let ricca = false; g.scene.traverse(o => { if (o.isSkinnedMesh && o.geometry.attributes.color) ricca = true; }); // solo le figure ricche hanno il colore nei vertici
  if (ricca && window.Visi) window.Visi.scorta(T3, g.scene, CHI(id));
  return { id, ricca, scena: g.scene, clip, passo: d.velocita.passo, colpi: d.colpi };
}
const CHI = id => ({ donna: 'donna', bambino: 'bambino', anziano: 'anziano', frate: 'frate' }[id] || 'uomo');
function vestito(fig, q, scelte) {
  const radice_ = fig.scena.clone(true), uno = window.Fluidita.scheletri(T3), nome = new Map(), pelli = [];
  radice_.traverse(o => nome.set(o.name, o)); fig.scena.traverse(o => { if (o.isSkinnedMesh) pelli.push(o); });
  for (const o of pelli) { const m = nome.get(o.name); m.bind(uno(o.skeleton.bones.map(x => nome.get(x.name)), o.skeleton.boneInverses), o.bindMatrix.clone()); if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(), m.geometry.boundingSphere.radius *= 1.5; }
  const unico = fig.ricca && fig.id === 'soldati_popolano' && !!window.Visi; // un pezzo solo: tingendo il materiale si colorava anche la pelle
  if (window.Visi && !q.bestia && fig.ricca) { const chi = CHI(fig.id); if (scelte.viso === undefined) scelte.viso = window.Visi.prossimo(chi); window.Visi.applica(T3, radice_, chi, scelte.viso, 0, unico && !q.tipo ? scelte.colore : null); }
  for (const n of ['forcone', 'pietra', 'bisaccia']) if (nome.has(n)) nome.get(n).visible = false;
  if (q.bestia && !q.basto && nome.has('basto')) nome.get('basto').visible = false;
  if (!q.banco && !q.tipo && nome.has('cappello')) nome.get('cappello').visible = scelte.cappello;
  const tingi = (dove, chiave, colora) => dove.traverse(o => { if (!o.isMesh) return; const k = chiave + o.material.uuid; if (!vesti.has(k)) { const m = o.material.clone(); colora(m.color); vesti.set(k, m); } o.material = vesti.get(k); });
  if (!q.tipo && !unico && nome.has('corpo')) tingi(nome.get('corpo'), scelte.colore, c => c.set(scelte.colore).convertSRGBToLinear().multiplyScalar(2.1));
  if (q.manto) tingi(radice_, 'manto' + q.manto, c => c.multiply(new T3.Color(...q.manto)));
  radice_.traverse(o => { if (o.isMesh) o.castShadow = false; });
  const macchia = new T3.Mesh(TONDO, MACCHIA); macchia.rotation.x = -Math.PI / 2; macchia.position.y = .025; macchia.scale.set(q.bestia ? .6 : .36, q.bestia ? 1 : .36, 1); radice_.add(macchia);
  const mixer = new T3.AnimationMixer(radice_); return { radice: radice_, mixer, azioni: Object.fromEntries(Object.entries(fig.clip).map(([n, c]) => [n, mixer.clipAction(c)])) };
}
/* passa dalla figura normale a quella ricca e viceversa, riprendendo il gesto; la ricca si costruisce la prima volta che serve */
function cambia(u, ricca) {
  if (ricca && !u.vicino) { const f = figure[u.id].ricco; if (!f) return false; u.vicino = vestito(f, u, u.scelte); u.vicino.radice.visible = false; u.o.add(u.vicino.radice); }
  const rig = ricca ? u.vicino : u.lontano; if (rig === u.rig) return false;
  u.rig.radice.visible = false; rig.radice.visible = true; u.rig = rig; u.mixer = rig.mixer; u.azioni = rig.azioni;
  const gesto = u.ora; u.ora = null; rig.mixer.stopAllAction(); suona(u, gesto); rig.mixer.update(rnd()); return true;
}
function suona(u, n) { if (u.ora === n) return; const a = u.azioni[n]; a.reset().play(); if (u.ora) u.azioni[u.ora].crossFadeTo(a, .25, false); u.ora = n; }
function metti(u) { u.o.position.set(u.p[0], alto(...u.p), -u.p[1]); u.o.rotation.y = -(u.verso || 0); }

/* muove la figura; a ogni colpo di martello avvisa chi fa i suoni */
const colpo = { f: null };
function anima(u, mixer, azioni, dt, tipo) {
  // il fabbro ha un elenco di istanti per 'martella'; gli altri un elenco per ogni gesto
  const t = colpo.f && (Array.isArray(u.colpi) ? u.ora === 'martella' && u.colpi : u.colpi && u.colpi[u.ora]), a = t && t.length && azioni[u.ora], t0 = a ? a.time : 0;
  mixer.update(dt);
  if (a && t.some(c => t0 <= a.time ? c > t0 && c <= a.time : c > t0 || c <= a.time)) colpo.f({ tipo: tipo || 'fabbro', x: u.p[0], y: u.p[1] });
}

/* ---------- stato ---------- */
const punti = { centro: C, pesa: [PESA[0] + .2, PESA[1] - 1.6], notaio: [NOTAIO[0] - N[0], NOTAIO[1] - N[1]], recinto: [RECINTO.c[0] + 12, RECINTO.c[1]], fondaco: [-125, -130], stallaggio: STALLA, stalliere: Q(2, 2.6).map(v => +v.toFixed(1)), stalliereVerso: +Math.atan2(N[0], N[1]).toFixed(2),
  nolo: Q(3.5, 5.95).map(v => +v.toFixed(1)), noloVerso: +VERSO_VALLE.toFixed(2), banchi: banchi.map(c => [+(c[0] - N[0] * 1.6).toFixed(1), +(c[1] - N[1] * 1.6).toFixed(1)]) };
let annoOra = null, fieraOn = false, attivo = false;
function applica() {
  const y = annoOra, c = y !== null && y >= DA && y <= A; attivo = c; radice.visible = c;
  const pieno = c && y >= BANCHI_DA; gBotteghe.visible = pieno; gBanchi.visible = pieno; gFiera.visible = pieno && fieraOn && y >= FIERA_DA;
  const stalla = c && y >= STALLA_DA; gStalla.visible = stalla;
  for (const u of gente) u.o.visible = u.stalla ? stalla : pieno || !u.banco && !u.fisso && u.p[0] < RECINTO.c[0] + 20;
}
const nelRettangolo = (o, x, y) => { const dx = x - o.c[0], dy = y - o.c[1]; return Math.abs(dx * o.u[0] + dy * o.u[1]) < o.a && Math.abs(-dx * o.u[1] + dy * o.u[0]) < o.b; };
return {
  officina: { modello, ricco, scheda, vestito, muroVicino, libero, occupa, anima, PANNI, RICCO, VICINO },
  colpo,
  /* chi lavora qui in quest'anno, per i suoni */
  mestieri() {
    if (!attivo) return []; const y = annoOra, L = [], agg = (tipo, p) => L.push({ tipo, x: +p[0].toFixed(1), y: +p[1].toFixed(1) });
    agg('pecore', RECINTO.c); agg('maiali', [RECINTO.c[0] + 5, RECINTO.c[1] - 4]);
    if (y >= BANCHI_DA) { agg('mercato', C); for (const a of artigiani) agg(a.tipo.slice(10), a.p); }
    if (y >= STALLA_DA) agg('stalla', STALLA);
    return L;
  },
  centro: C,
  punti,
  get attivo() { return attivo; }, get gente() { return gente.filter(u => !u.bestia && u.o.visible && radice.visible).length; },
  anno(y) { annoOra = y; lod = null; if (y !== null && y >= DA && y <= A) carica().catch(e => console.error('mercato:', e.message)); applica(); },
  fiera(si) { fieraOn = !!si; applica(); lod = null; ridisegna(); },
  sagome() { return gBotteghe.visible && radice.visible ? sagome : []; },
  ostacolo(x, y) { return attivo && x > -185 && x < -20 && y > -185 && y < -20 && ostacoli.some(o => o.g.visible && nelRettangolo(o, x, y)); },
  /* la gente si muove solo se la si può vedere; rende true quando c'è da ridisegnare */
  corpi(l) { if (attivo && gGente.visible) for (const u of gente) if (u.o.visible) l.push({ o: u.o, p: u.p, r: u.bestia ? .55 : .3, fisso: u.id === 'artigiano_seduto' }); },
  passo(dt, cam, chi) {
    if (!attivo || !gente.length) return false;
    const rifatto = scegli(cam), d = Math.hypot(cam.x - C[0], -cam.z - C[1]); gGente.visible = d < 260; if (d > 130) return rifatto;
    for (const u of gente) {
      if (!u.o.visible) continue;
      if (u.banco && (u.cambio = (u.cambio ?? rnd() * 8) - dt) < 0) { const chiama = u.ora === 'vende' && rnd() < .4; suona(u, chiama ? 'chiama' : rnd() < .7 ? 'vende' : 'fermo'); u.cambio = chiama ? 2.5 : 4 + rnd() * 8; }
      if (u.tipo && (u.cambio = (u.cambio ?? 4 + rnd() * 10) - dt) < 0) { const altro = u.bestia ? u.tipo !== 'cavallo' && u.ora === 'fermo' ? 'bruca' : 'fermo' : u.ora === u.lavoro ? 'fermo' : u.lavoro; suona(u, altro); u.cambio = !u.bestia && altro === 'fermo' ? 2 + rnd() * 3 : 6 + rnd() * 10; }
      if (u.gira) {
        if (u.sosta > 0) { u.sosta -= dt; suona(u, 'fermo'); }
        else {
          let k = u.u + u.va * u.v * dt, gira = false; if (Math.abs(k) > 20) { gira = true; k = 20 * Math.sign(k); }
          let w = null; for (const dw of [0, .6, -.6, 1.2, -1.2]) { const lato = u.w + Math.max(-1, Math.min(1, dw)) * u.v * dt * 1.8, prova = P(k, u.w + dw), n = P(k, lato);
            if (solido(...n) || occupato(u.o, u.p, prova) || occupato(u.o, u.p, n)) continue; w = dw ? lato : u.w; break; }
          if (w === null) { suona(u, 'fermo'); u.fermo = (u.fermo || 0) + dt; if (u.fermo > 1.2) { u.va = -u.va; u.fermo = 0; } } // chiuso: si torna indietro
          else { u.u = k; u.w = w; u.fermo = 0; if (gira) { u.va = -u.va; u.sosta = 1 + rnd() * 4; } else if (rnd() < dt * .09) u.sosta = 2 + rnd() * 5;
            const n = P(u.u, u.w); u.verso = Math.atan2(n[0] - u.p[0], n[1] - u.p[1]); u.p = n; suona(u, 'passo'); u.azioni.passo.timeScale = u.v / u.vel; metti(u); }
        }
        if (u.sosta > 0 && u.ora === 'fermo') { u.o.rotation.y = -Math.atan2(N[0] * (u.va), N[1] * (u.va)); }
      }
      if (Math.hypot(cam.x - u.p[0], -cam.z - u.p[1]) < 70) anima(u, u.mixer, u.azioni, dt, u.tipo && u.tipo.slice(10));
    }
    return true;
  }
};
};
