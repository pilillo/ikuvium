/* Figure dei soldati (modelli/soldati.js, fatto con tools/blender/soldati.py) e loro animazioni.
   creaSchiera(THREE) -> Promise di { nuovo(colori) -> { gruppo, mostra(uomo, dt), togli() } } */
window.creaSchiera = async function (T3) {
'use strict';
/* un modello per tipo */
const FILE = { fante: 'soldati', balestriere: 'soldati_balestriere', popolano: 'soldati_popolano', cavaliere: 'soldati_cavaliere', cavallo: 'cavallo' };
async function carica(id) {
  const d = await window.QUALITA.carica(id); if (!d) throw new Error('manca ' + id);
  const b = atob(d.gz || d.glb), z = Uint8Array.from(b, c => c.charCodeAt(0));
  const dati = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer;
  const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(dati, '', ok, no));
  return { scena: g.scene, velocita: d.velocita, clip: Object.fromEntries(g.animations.map(a => [a.name, a])) };
}
const MODELLI = {};
for (const tipo in FILE) MODELLI[tipo] = await carica(FILE[tipo]);
const AZIONE = { fermo: 'fermo', avanza: 'passo', corsa: 'corsa', fugge: 'corsa', attacca: 'affondo', para: 'parata', colpito: 'colpito', caduto: 'caduta', tiro: 'tiro', ricarica: 'ricarica', trotto: 'corsa', sale: 'passo', lancio: 'lancio' };
const UNA_VOLTA = { affondo: 1, parata: 1, colpito: 1, caduta: 1, tiro: 1, ricarica: 1, lancio: 1 };
const tinte = new Map();
const tinta = (chiave, fa) => { if (!tinte.has(chiave)) tinte.set(chiave, fa()); return tinte.get(chiave); };

/* scene.clone non basta: la pelle resterebbe legata allo scheletro originale */
function copia(scena) {
  const c = scena.clone(true), uno = window.Fluidita.scheletri(T3), nome = new Map(), pelli = [];
  c.traverse(o => nome.set(o.name, o)); scena.traverse(o => { if (o.isSkinnedMesh) pelli.push(o); });
  for (const o of pelli) { const m = nome.get(o.name); m.bind(uno(o.skeleton.bones.map(x => nome.get(x.name)), o.skeleton.boneInverses), o.bindMatrix.clone()); m.frustumCulled = false; }
  return { radice: c, nome };
}

/* un modello animato: copia, clip, dissolvenze */
function figura(M) {
  const { radice, nome } = copia(M.scena); let ricca = false; radice.traverse(o => { if (o.isSkinnedMesh && o.geometry.attributes.color) ricca = true; }); if (ricca && window.Visi && M !== MODELLI.cavallo) window.Visi.applica(T3, radice, 'uomo', window.Visi.prossimo('uomo'));
  const mixer = new T3.AnimationMixer(radice); let ora = null, clip = '', mossa = -1;
  function suona(n, m, secco) {
    if (n === clip && !(UNA_VOLTA[n] && m !== mossa)) return ora;
    const a = mixer.clipAction(M.clip[n]); a.reset(); if (UNA_VOLTA[n] || n === 'sella_affondo') { a.setLoop(T3.LoopOnce, 1); a.clampWhenFinished = true; }
    if (secco) mixer.stopAllAction();
    a.play(); if (ora && ora !== a && !secco) ora.crossFadeTo(a, .12, false);
    if (!ora) a.time = Math.random() * M.clip[n].duration; /* non respirano all'unisono */
    ora = a; clip = n; mossa = m; return a;
  }
  return { radice, nome, mixer, suona, togli() { mixer.stopAllAction(); mixer.uncacheRoot(radice); radice.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); radice.removeFromParent(); } };
}

/* un tubo lungo una curva, col raggio che cambia: per cosce, stinchi, stivali */
function tubo(punti, raggi, passi = 28, lati = 20) {
  const curva = new T3.CatmullRomCurve3(punti.map(p => new T3.Vector3(...p))), F = curva.computeFrenetFrames(passi), P = [], U = [], I = [], lungo = curva.getLength();
  for (let i = 0; i <= passi; i++) { const k = i / passi, c = curva.getPointAt(k), j = k * (raggi.length - 1), r0 = Math.floor(j), r = raggi[r0] + (raggi[Math.min(raggi.length - 1, r0 + 1)] - raggi[r0]) * (j - r0);
    for (let l = 0; l <= lati; l++) { const q = l / lati * Math.PI * 2, x = Math.cos(q) * r, y = Math.sin(q) * r, N = F.normals[i], B = F.binormals[i];
      P.push(c.x + N.x * x + B.x * y, c.y + N.y * x + B.y * y, c.z + N.z * x + B.z * y); U.push(l / lati * 6, k * lungo * 14); } }
  for (let i = 0; i < passi; i++) for (let l = 0; l < lati; l++) { const a = i * (lati + 1) + l, b = a + lati + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* una stoffa disegnata: fondo e grana (o gli anelli della maglia) */
function trama(fondo, grana, anelli) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, 128, 128); x.strokeStyle = x.fillStyle = grana;
  if (anelli) { x.lineWidth = 2.5; for (let r = 0; r < 16; r++) for (let q = 0; q < 17; q++) { x.beginPath(); x.arc(q * 8 + (r % 2) * 4, r * 8 + 4, 3.6, 0, 7); x.stroke(); } }
  else { let s = 7; const caso = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 1400; i++) x.fillRect(caso() * 128, caso() * 128, 1 + caso() * 3, 1 + caso()); }
  const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t;
}
/* le gambe sopra la sella: origine nella sella, avanti è -z */
function gambeInSella() {
  const radice = new T3.Group(), geo = [], M = (t, lucido) => new T3.MeshStandardMaterial({ map: t, roughness: lucido ? .55 : .9, metalness: lucido ? .35 : 0, side: T3.DoubleSide });
  const maglia = M(trama('#5d5e60', '#a9abae', true), true), calza = M(trama('#4a3b2b', '#6d5a42')), cuoio = M(trama('#35231a', '#5a3d29')), ferro = new T3.MeshStandardMaterial({ color: 0x6a6a6a, roughness: .45, metalness: .6 });
  const metti = (g, m) => { geo.push(g); const o = new T3.Mesh(g, m); o.frustumCulled = false; radice.add(o); return o; };
  for (const s of [-1, 1]) { const v = (x, y, z) => [x * s, y, z];
    metti(tubo([v(.11, .13, .1), v(.25, .14, -.08), v(.35, .06, -.28), v(.39, -.03, -.38)], [.115, .105, .085, .072]), calza);
    metti(tubo([v(.1, .15, .12), v(.25, .16, -.08), v(.33, .1, -.22)], [.135, .125, .105]), maglia); /* il lembo dell’usbergo sulla coscia */
    metti(tubo([v(.38, .01, -.37), v(.42, -.08, -.4), v(.43, -.3, -.34), v(.43, -.5, -.27)], [.07, .074, .062, .048]), calza);
    metti(tubo([v(.43, -.3, -.34), v(.43, -.5, -.27), v(.43, -.6, -.27), v(.44, -.62, -.36), v(.44, -.63, -.47)], [.072, .056, .062, .054, .022]), cuoio);
    metti(tubo([v(.15, .04, -.14), v(.39, -.18, -.24), v(.47, -.6, -.32)], [.016, .016, .016], 16, 8), cuoio); /* lo staffile */
    const staffa = metti(new T3.TorusGeometry(.085, .012, 8, 20), ferro); staffa.position.set(...v(.445, -.63, -.33)); staffa.rotation.y = Math.PI / 2;
  }
  return { radice, togli() { radice.removeFromParent(); geo.forEach(g => g.dispose()); for (const m of [maglia, calza, cuoio]) { m.map.dispose(); m.dispose(); } ferro.dispose(); } };
}

/* chi guarda tiene davvero le redini: nel modello finiscono sciolte in grembo, qui passano sul collo e arrivano nel pugno, posato sulla criniera.
   Restituisce il punto della presa, che segue la schiena del cavallo. */
const PRESA = [-.05, 2.05, -.75];
function redini(radice) {
  let pelle = null; radice.traverse(o => { if (o.isSkinnedMesh && !pelle) pelle = o; }); if (!pelle) return null;
  const geo = pelle.geometry = pelle.geometry.clone(), P = geo.attributes.position, I = geo.index.array; let presa = -1;
  /* ogni redine è un pezzo a sé: dai triangoli che toccano il capo sciolto si risale a tutta la striscia */
  const luogo = i => Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4), gruppo = new Int32Array(P.count), primo = new Map(), capo = i => { while (gruppo[i] !== i) i = gruppo[i] = gruppo[gruppo[i]]; return i; };
  for (let i = 0; i < P.count; i++) { const k = luogo(i); gruppo[i] = primo.has(k) ? primo.get(k) : i; primo.has(k) || primo.set(k, i); }
  for (let t = 0; t < I.length; t += 3) { const a = capo(I[t]); gruppo[capo(I[t + 1])] = a; gruppo[capo(I[t + 2])] = a; }
  for (const s of [-1, 1]) { let mio = -1; for (let i = 0; i < P.count && mio < 0; i++) if (Math.hypot(P.getX(i) - .14 * s, P.getY(i) - 1.655, P.getZ(i) + .279) < .03) mio = i;
    if (mio < 0) continue; presa = mio; const g = capo(mio);
    /* dal morso (fermo) al lato del collo al pugno: lo spostamento cresce con continuità lungo la striscia */
    const collo = s < 0 ? [.01, .325, -.2] : [-.07, .505, -.2], fine = [PRESA[0] - .14 * s, PRESA[1] - 1.655, PRESA[2] + .279];
    for (let i = 0; i < P.count; i++) if (capo(i) === g) { const z = P.getZ(i), k = Math.max(0, Math.min(1, (z + 1.34) / .54)), q = Math.max(0, Math.min(1, (z + .8) / .521)), d = [0, 1, 2].map(n => collo[n] * k + (fine[n] - collo[n]) * q); P.setXYZ(i, P.getX(i) + d[0], P.getY(i) + d[1], z + d[2]); } }
  P.needsUpdate = true; if (presa < 0) { geo.dispose(); return null; }
  return { dove(v) { pelle.boneTransform(presa, v.fromBufferAttribute(P, presa)); return pelle.localToWorld(v); }, togli() { geo.dispose(); } };
}

function nuovo({ scudo, veste, tipo = 'fante', gambe = false } = {}) {
  if (tipo === 'destriero') { /* il cavallo senza cavaliere intero: quello su cui siede chi guarda (con «gambe», le sue) */
    const b = figura(MODELLI.cavallo), g = new T3.Group(); g.add(b.radice);
    /* le gambe di chi guarda, modellate a sé: il cavaliere intero visto da sopra mostra solo l’usbergo e il ventre del cavallo le nasconde */
    const io = gambe ? gambeInSella() : null, sellaQui = new T3.Vector3(); if (io) g.add(io.radice);
    const briglie = gambe ? redini(b.radice) : null, pugno = new T3.Group(); pugno.position.set(PRESA[0], PRESA[1], PRESA[2]); g.add(pugno); /* qui si aggancia la mano sinistra di chi guarda */
    const siedi = n => { if (!io) return; io.radice.visible = n !== 'caduta'; g.updateMatrixWorld(true); io.radice.position.copy(g.worldToLocal(b.nome.get('sella').getWorldPosition(sellaQui))); if (briglie) pugno.position.copy(g.worldToLocal(briglie.dove(sellaQui))); };
    return { gruppo: g, pugno, mostra(u, dt) { g.position.set(u.x, u.z || 0, -u.y); g.rotation.y = -u.verso; const v = u.vel, n = u.stato === 'caduto' ? 'caduta' : v < .2 ? 'fermo' : v < 2.3 ? 'passo' : v < 5 ? 'trotto' : 'galoppo', a = b.suona(n, 0);
      if (n === 'caduta') { a.setLoop(T3.LoopOnce, 1); a.clampWhenFinished = true; } const V = MODELLI.cavallo.velocita; a.timeScale = V[n] ? v / V[n] : 1; b.mixer.update(dt); siedi(u.scosso ? 'caduta' : n); }, togli() { if (io) io.togli(); if (briglie) briglie.togli(); b.togli(); g.removeFromParent(); } };
  }
  const M = MODELLI[tipo] || MODELLI.fante, uomo = figura(M), { nome } = uomo, gruppo = new T3.Group(), piedi = new T3.Group(); gruppo.add(piedi); piedi.add(uomo.radice);
  if (scudo && nome.has('scudo')) nome.get('scudo').traverse(o => { if (o.isMesh) o.material = tinta('s' + scudo, () => new T3.MeshLambertMaterial({ color: new T3.Color(scudo).convertSRGBToLinear() })); });
  if (veste) nome.get('corpo').traverse(o => { if (o.isMesh) o.material = tinta(tipo + veste, () => { const m = o.material.clone(); m.color.set(veste).convertSRGBToLinear(); return m; }); });
  let bestia = null, sotto = null, inSella = false;
  if (tipo === 'cavaliere') { bestia = figura(MODELLI.cavallo); sotto = new T3.Group(); sotto.add(bestia.radice); gruppo.add(sotto); bestia.nome.get('sella').add(uomo.radice); inSella = true; }
  const posa = (g, c) => { g.position.set(c.x, c.z || 0, -c.y); g.rotation.y = -c.verso; };
  const V = bestia && MODELLI.cavallo.velocita;
  const andatura = vel => vel < .2 ? 'fermo' : vel < 2.3 ? 'passo' : vel < 5 ? 'trotto' : 'galoppo';

  function cavallo(c, caduto, dt) {
    const n = caduto ? 'caduta' : andatura(c.vel), a = bestia.suona(n, 0);
    if (n === 'caduta') { a.setLoop(T3.LoopOnce, 1); a.clampWhenFinished = true; }
    a.timeScale = V[n] ? c.vel / V[n] : 1; bestia.mixer.update(dt); return n;
  }

  function mostra(u, dt) {
    if (u.montato) {
      posa(sotto, u); const passo = cavallo(u, false, dt);
      const n = u.stato === 'attacca' ? 'sella_affondo' : passo === 'galoppo' ? 'sella_corsa' : 'sella_fermo', a = uomo.suona(n, u.mossa);
      if (n === 'sella_corsa') a.time = bestia.mixer.clipAction(MODELLI.cavallo.clip.galoppo).time % M.clip[n].duration; /* in fase col galoppo */
      uomo.mixer.update(dt); return;
    }
    let secco = false;
    if (inSella) { piedi.add(uomo.radice); inSella = false; secco = true; } /* le clip in sella e a terra hanno origini diverse */
    posa(piedi, u);
    if (u.bestia) { posa(sotto, u.bestia); cavallo(u.bestia, u.bestia.stato === 'caduto', dt); }
    let n = u.stato === 'fugge' && !u.vel ? 'fermo' : AZIONE[u.stato] || 'fermo'; /* chi ha smesso di correre sta in piedi */
    if (!M.clip[n]) n = 'fermo';
    const a = uomo.suona(n, u.mossa, secco);
    if (M.velocita[n]) a.timeScale = u.vel / M.velocita[n]; /* negativa: arretra */
    if (n === 'ricarica') { a.timeScale = 0; a.time = Math.min(.999, Math.max(0, 1 - u.carica / u.duraRicarica)) * M.clip[n].duration; } /* la posa segue la carica: se interrotto, riprende da dov'era */
    uomo.mixer.update(dt);
  }
  return { gruppo, mostra, togli() { uomo.togli(); if (bestia) bestia.togli(); gruppo.removeFromParent(); } };
}
return { nuovo };
};
