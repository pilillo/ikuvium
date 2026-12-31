/* Ikuvium · niente scatti girandosi.
   Forme, immagini e programmi della scheda grafica partivano tutti nel fotogramma in cui una cosa entrava in vista.
   Qui si mandano prima, pochi per fotogramma, per ciò che sta attorno a chi guarda. */
(function () {
/* gli oggetti ripetuti (tegole, conci, alberi) tengono posto per decine di migliaia di pezzi: a ogni cambio si
   mandano solo quelli usati. Da chiamare solo dove count e needsUpdate cambiano insieme */
function soloUsate(I) {
  for (const a of [I.instanceMatrix, I.instanceColor]) { if (!a || a.userData_ === I) continue; a.userData_ = I; a.setUsage(window.THREE.DynamicDrawUsage);
    /* three azzera count dopo ogni invio: qui non si azzera mai. Zero vorrebbe dire "tutto", quindi almeno uno */
    a.updateRange = { offset: 0, get count() { return Math.max(1, Math.min(I.count, a.count)) * a.itemSize; }, set count(v) {} }; }
  return I;
}
/* le parti di una figura hanno le stesse ossa: uno scheletro solo, non uno per parte (ogni scheletro è un invio per fotogramma) */
function scheletri(T3) { const fatti = [];
  return (ossa, inverse) => { let s = fatti.find(q => q.bones.length === ossa.length && q.bones.every((b, i) => b === ossa[i]) && q.boneInverses.every((m, i) => m === inverse[i] || m.equals(inverse[i])));
    if (!s) fatti.push(s = new T3.Skeleton(ossa, inverse)); return s; }; }

/* i modelli in alta portano ciascuno una copia delle stesse trame (stoffa, pelle, legno): 12 MB l'una nella scheda grafica e uno
   scatto a copia. Appena letto un modello, le immagini già viste si sostituiscono con la prima arrivata */
const trame = new Map();
async function condividi(g) { const J = g.parser.json, usi = []; g.scene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap']) if (m[k] && /^(dettaglio|rilievo)$/.test(m[k].name)) usi.push([m, k]); });
  const nuove = new Map(); for (const [m, k] of usi) { const t = m[k]; if (nuove.has(t)) { m[k] = nuove.get(t); continue; }
    const im = (J.images || []).find(i => i.name === t.name); if (!im || im.bufferView === undefined) continue; const z = new Uint8Array(await g.parser.getDependency('bufferView', im.bufferView)); let h = 7; for (let i = 0; i < z.length; i += 13) h = Math.imul(h, 31) + z[i] | 0;
    const chiave = [t.name, t.encoding, t.wrapS, t.wrapT, t.flipY, z.length, h].join(), prima = trame.get(chiave); if (!prima) trame.set(chiave, t); nuove.set(t, prima || t); if (prima) m[k] = prima; }
  for (const [t, n] of nuove) if (t !== n && t.image && t.image.close) t.image.close(); }
function unaCopiaSola(T3) { const P = T3.GLTFLoader && T3.GLTFLoader.prototype; if (!P || P.condivide) return; P.condivide = true; const parse = P.parse; P.parse = function (dati, dove, ok, no) { return parse.call(this, dati, dove, g => condividi(g).catch(e => console.error(e)).then(() => ok(g)), no); }; }

function crea(T3, R, S) { unaCopiaSola(T3);
  R.debug.checkShaderErrors = false; // il controllo costringeva ad aspettare la scheda grafica a ogni programma nuovo
  const visti = new WeakSet(), coda = [], finta = new T3.Scene(), mira = new T3.WebGLRenderTarget(1, 1), occhio = new T3.PerspectiveCamera(), semplice = new T3.MeshBasicMaterial(), pezzo = new T3.Mesh(new T3.BufferGeometry(), semplice), c = new T3.Vector3();
  pezzo.frustumCulled = false; finta.add(pezzo); let ultimo = -1e9, pronte = false;
  const CARTE = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap', 'emissiveMap', 'bumpMap'];
  const versioni = new WeakMap(), tipi = new WeakMap();
  /* tutto ciò che è in piedi, senza limite di distanza: girandosi si vede fino in fondo alla valle. Prima le cose vicine */
  function cerca(cam) { const nuovi = [], materie = new Set(), guarda = o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const g = o.geometry, L = []; if (!visti.has(g)) { visti.add(g); L.push({ g }); }
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m) continue;
        if (!materie.has(m)) for (const k of CARTE) { const t = m[k]; if (t && t.isTexture && t.image && t.version && versioni.get(t) !== t.version) { versioni.set(t, t.version); L.push({ t }); } } // le immagini arrivano o cambiano anche dopo
        materie.add(m);
        /* lo stesso materiale chiede programmi diversi secondo l'oggetto che lo porta */
        const tipo = (o.isInstancedMesh ? o.instanceColor ? 'c' : 'i' : o.isSkinnedMesh ? 's' : '') + +o.castShadow + +o.receiveShadow, T = tipi.get(m) || tipi.set(m, new Set()).get(m);
        if (!T.has(tipo)) { T.add(tipo); L.push({ m, o }); } }
      if (!L.length) return; let d = 0; if (!o.isInstancedMesh) { if (!g.boundingSphere) g.computeBoundingSphere(); d = Math.max(0, c.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(cam.position) - g.boundingSphere.radius); }
      for (const q of L) { q.d = d; nuovi.push(q); } };
    S.traverseVisible(guarda); for (const o of S.children) if (o.userData.prepara && !o.visible) guarda(o); // alberi non ancora in vista
    coda.push(...nuovi.sort((a, b) => a.d - b.d)); }
  const prova = new T3.Scene();
  function manda(q, cam) {
    if (q.t) return R.initTexture(q.t);
    if (q.g) { const r = q.g.drawRange, s = r.start, n = r.count, prima = R.getRenderTarget(); pezzo.geometry = q.g; r.start = 0; r.count = 3; R.setRenderTarget(mira); R.render(finta, occhio); R.setRenderTarget(prima); r.start = s; r.count = n; return; }
    /* il programma dipende dalle luci e dalla nebbia della scena vera: si prova l'oggetto dentro una scena che le ha uguali */
    prova.fog = S.fog; prova.environment = S.environment; prova.children = [q.o, ...luci]; if (!q.s) R.compile(prova, cam);
    if (q.o.castShadow) { const M = q.o.material, prima = R.getRenderTarget(), nebbia = prova.fog; prova.fog = prova.environment = null; q.o.material = q.s || q.o.customDepthMaterial || scuro(q.m); R.setRenderTarget(mira); R.compile(prova, cam); R.setRenderTarget(prima); q.o.material = M; prova.fog = nebbia; }
    prova.children = []; }
  /* lo stesso materiale che three usa per disegnare le ombre */
  const scuri = new Map();
  function scuro(m) { const lato = m.shadowSide !== null ? m.shadowSide : [1, 0, 2][m.side], k = [lato, !!m.map, !!m.alphaMap, m.alphaTest > 0].join(); if (!scuri.has(k)) { const d = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, side: lato, map: m.map || null, alphaMap: m.alphaMap || null }); d.alphaTest = m.alphaTest; scuri.set(k, d); } return scuri.get(k); } // three vi copia l'immagine anche quando non ritaglia nulla
  let luci = [];
  /* le ombre di ciò che non è ancora in scena (figure, merci, macchine): i programmi sono pochi, si preparano tutti subito */
  function ombre() { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(9, 3)); const ossa = new T3.SkinnedMesh(g, semplice); ossa.bind(new T3.Skeleton([new T3.Bone()])); const buco = new T3.DataTexture(new Uint8Array(4), 1, 1); /* foglie e grate: ombre ritagliate */ const fila = n => new T3.InstancedMesh(g, semplice, n), tinta = fila(1); tinta.setColorAt(0, new T3.Color());
    for (const o of [new T3.Mesh(g, semplice), ossa, fila(1), tinta]) for (const side of [0, 2]) for (const [map, alphaTest] of [[null, 0], [buco, 0], [buco, .5]]) { const m = new T3.MeshBasicMaterial({ side, map, alphaTest }); o.castShadow = true; coda.push({ m, o, s: scuro(m) }); } }
  return { get coda() { return coda.length; },
    passo(cam, ozio) { const a = performance.now(); if (!coda.length) { if (a - ultimo < 500) return; ultimo = a; luci = []; S.traverseVisible(o => { if (o.isLight) luci.push(o); }); if (!pronte) { pronte = true; ombre(); } cerca(cam); }
      const tempo = ozio ? 24 : 4; while (coda.length && performance.now() - a < tempo) manda(coda.shift(), cam); } };
}
window.Fluidita = { soloUsate, scheletri, crea };
})();
