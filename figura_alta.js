/* Ikuvium · protagonista e cavallo ricchi, solo con window.QUALITA.livello === 'alta'.
   Stessa interfaccia di creaFigura (gruppo, posa, vesti). Dentro c'è sempre la figura di figura.js: resta lei in media e
   bassa, finché i modelli non sono arrivati, e per il cavallo quando è un mulo, ha la gualdrappa o un altro manto.
   Modelli: tools/blender/personaggio_alta.py e cavallo_alta.py. */
(function () {
/* il modello dell'uomo si legge una volta sola: ogni figura ne ha una copia con ossa e colori suoi, forme e immagini in comune */
let letto = null;
function copia(T3, scena) {
  const nuova = scena.clone(true), da = [], a = []; scena.traverse(o => da.push(o)); nuova.traverse(o => a.push(o));
  const uno = window.Fluidita.scheletri(T3), di = new Map(da.map((o, i) => [o, a[i]])), materie = new Map();
  a.forEach((o, i) => { if (!o.isMesh) return; if (!materie.has(o.material)) materie.set(o.material, o.material.clone()); o.material = materie.get(o.material);
    if (o.isSkinnedMesh) o.bind(uno(da[i].skeleton.bones.map(b => di.get(b)), da[i].skeleton.boneInverses), da[i].bindMatrix); });
  return nuova;
}
window.creaFiguraAlta = function (T3) {
const base = window.creaFigura(T3), [uBase, cBase] = base.gruppo.children; base.gruppo.visible = true;
const gruppo = new T3.Group(); gruppo.add(base.gruppo); gruppo.visible = false;
let aspetto = {}, uomo = null, cavallo = null, chiestoU = false, chiestoC = false, fase = 0, tempo = 0;

async function carica(nome) {
  await new Promise(ok => { const c = document.createElement('script'); c.src = 'modelli/' + nome + '.js'; c.onload = () => { c.remove(); ok(); }; c.onerror = () => { console.error('manca ' + nome); ok(); }; document.head.append(c); });
  const d = (window.MODELLI_GLB || {})[nome]; if (!d) return null;   // le due figure (protagonista e cavallo condotto) leggono gli stessi dati
  const b = atob(d.gz), z = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) z[i] = b.charCodeAt(i);
  const a = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(a, '', ok, no));
  g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; const m = o.material; m.side = T3.DoubleSide; if (m.map) m.map.anisotropy = 4; } });
  return { g, velocita: d.velocita };
}

/* ---------- uomo: si ruotano le ossa con gli stessi angoli dei perni di figura.js, negli assi della figura ---------- */
const Q = new T3.Quaternion(), D = new T3.Quaternion(), E = new T3.Euler();
function prepara({ g }) {
  const radice = new T3.Group(); radice.add(g.scene); g.scene.updateMatrixWorld(true);
  const ossa = {}, pezzi = {}, materie = {};
  g.scene.traverse(o => { if (o.isBone) { const w = o.getWorldQuaternion(new T3.Quaternion()); ossa[o.name] = { o, w, i: w.clone().invert(), q: o.quaternion.clone(), p: o.position.clone() }; } if (o.isMesh) materie[o.material.name] = o.material; });
  for (const n of ['corpo', 'orlo', 'gonna', 'velo', 'mantellina', 'grembiule', 'borsa', 'ceraiolo', 'capodieci', 'aperta_s', 'aperta_d', 'pugno_d', 'presa_s', 'presa_d']) pezzi[n] = g.scene.getObjectByName(n);
  /* la testa è quella degli abitanti (testa_alta.py), un poco più grande e più avanti per queste spalle: lo dice il legame con le ossa, le forme restano com'erano */
  const teste = {}; for (const chi of ['uomo', 'donna']) { const m = g.scene.getObjectByName('volto_' + chi); if (!m) continue; m.bindMatrix.makeScale(1.05, 1.05, 1.05).setPosition(0, 1.49 * -.05, -.010); teste[chi] = { m, intera: m.geometry }; m.visible = false; }
  for (const n of ['ferro', 'acciaio', 'maglia']) if (materie[n]) materie[n].metalness = .35; // senza mappa d'ambiente il metallo pieno viene nero
  for (const n of ['camaglio', 'gambesone', 'usbergo', 'cervelliera', 'ferro', 'elmo']) pezzi[n] = g.scene.getObjectByName(n);
  // armi e scudi: rigidi, appesi al loro osso
  for (const n of ['lancia', 'forcone', 'roncola', 'pietra', 'balestra', 'faretra', 'pugnale', 'spada', 'mandorla', 'triangolare', 'tondo']) { const o = g.scene.getObjectByName(n); if (!o) continue; const b = ossa[o.userData.osso]; b.o.attach(o); pezzi[n] = o; o.userData.b = b; }
  const calze = materie.calze && { map: materie.calze.map, normalMap: materie.calze.normalMap };
  return { radice, ossa, pezzi, materie, calze, teste };
}
const ruota = (n, x, y = 0, z = 0, ordine = 'XYZ') => { const b = uomo.ossa[n]; D.setFromEuler(E.set(x, y, z, ordine)); b.o.quaternion.copy(b.q).multiply(Q.copy(b.i).multiply(D).multiply(b.w)); };
const riccoCavallo = a => !a.mulo && !a.gualdrappa && (a.manto || '#5a3620') === '#5a3620';

/* viso, capelli, barba e copricapo secondo l'aspetto; i lineamenti li sceglie il nome della veste, sempre gli stessi per la stessa persona */
const lineare = h => { const c = new T3.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
function vestiTesta(a) {
  const chi = a.testa === 'velo' ? 'donna' : 'uomo', q = uomo.teste[chi]; if (!q || !window.Visi) return null;
  const n = api.viso ?? window.Visi.da([a.tunica, a.cappuccio, a.capelli, a.barba, a.scala].join(), chi), v = window.Visi.tratti(chi, n), pelo = lineare(a.capelli), chiaro = Math.max(...pelo), grigio = chiaro > .10 && Math.min(...pelo) > chiaro * .6;
  const CORTI = 9, LUNGHI = 10, chioma = v.capo.includes(LUNGHI) ? LUNGHI : CORTI, chiuso = a.testa === 'elmo' || a.busto === 'usbergo';
  const capo = { cuffia: [8], cappuccio: [12], velo: [13], tonsura: [CORTI], capo: [chioma] }[a.testa] || (chiuso ? [] : [CORTI]);
  const b = a.barba, barba = chi === 'donna' || !b ? 'no' : b <= .3 ? 'ombra' : b <= .5 ? (v.barba === 'pizzo' ? 'pizzo' : 'baffi') : b <= .9 ? 'corta' : b <= 1.2 ? 'piena' : 'lunga';
  const cambia = { capo, barba, pelo, panno: a.testa === 'velo' ? lineare('#c4b598').map(x => x * 1.3) : lineare(a.cappuccio).map(x => x * 1.3), calvo: a.testa === 'tonsura' ? 3 : a.testa === 'capo' && grigio ? v.calvo : 0, eta: grigio ? .9 : n ? Math.min(v.eta, .45) : .2 };
  for (const k in uomo.teste) uomo.teste[k].m.visible = k === chi; q.m.geometry = window.Visi.volto(T3, q.intera, chi, n, cambia); return v;
}
function vestiRicco() {
  if (!uomo) return; const a = { tunica: '#6d2a1f', cappuccio: '#3d4632', calze: '#3f382c', capelli: '#2b1c10', barba: 1, scala: 1, corporatura: 1, veste: 'corta', testa: 'cuffia', grembiule: null, busto: null, imbottita: '#8d7b55', scudo: null, stemma: null, armi: [], ...aspetto };
  const tinta = (n, c, k = 1.6) => { const m = uomo.materie[n]; if (m && c) m.color.set(c).convertSRGBToLinear().multiplyScalar(k); };
  tinta('tunica', a.tunica); tinta('orlo', a.tunica, .75); tinta('cappuccio', a.cappuccio); tinta('calze', a.calze); tinta('telo', a.grembiule, 1.35);
  const tratti = vestiTesta(a), pelle = uomo.materie.pelle; tinta('pelle', '#b07a5e', 1.28); if (tratti && pelle) pelle.color.multiply(new T3.Color(...tratti.pelle)); tinta('cuoio', '#3a2617'); tinta('lino', '#b5a684', 1.35); tinta('velo', '#c4b598', 1.35); tinta('ferro', '#8c877d', 1.2);
  tinta('maglia', '#8a8880', 1.7); tinta('acciaio', '#a5a29a', 1.3); tinta('imbottita', a.imbottita); tinta('legno', '#6b4a2c'); tinta('campo', a.stemma || a.tunica); tinta('sasso', '#8a847a'); tinta('rosso', '#b01c1a');
  const p = uomo.pezzi; p.velo.visible = a.testa === 'velo'; p.mantellina.visible = !a.busto && !a.ceraiolo; if (p.ceraiolo) { p.ceraiolo.visible = !!a.ceraiolo; p.borsa.visible = !a.ceraiolo; } if (p.capodieci) p.capodieci.visible = !!a.capodieci;
  /* mani: { d: 'pugno' | 'presa', s: 'presa' }, se no aperte: il pugno stringe una candela, la presa una stanga */
  const mani = a.mani || {}; for (const l of ['s', 'd']) for (const n of ['aperta', 'pugno', 'presa']) { const o = p[n + '_' + l]; if (o) o.visible = (mani[l] || 'aperta') === n; }
  const elmato = ['cervelliera', 'ferro', 'elmo'].includes(a.testa);
  uomo.indosso = new Set([elmato && a.testa, elmato && a.busto === 'usbergo' && 'camaglio', a.busto, a.scudo, ...a.armi].filter(n => n && p[n]));
  for (const n of ['camaglio', 'gambesone', 'usbergo', 'cervelliera', 'ferro', 'elmo', 'lancia', 'forcone', 'roncola', 'pietra', 'balestra', 'faretra', 'pugnale', 'spada', 'mandorla', 'triangolare', 'tondo']) if (p[n]) p[n].visible = uomo.indosso.has(n);
  uomo.busto = !!a.busto; uomo.ceraiolo = !!a.ceraiolo;
  const m = a.busto === 'usbergo' ? uomo.materie.maglia : uomo.calze, c = uomo.materie.calze; if (m && c && c.map !== m.map) { c.map = m.map; c.normalMap = m.normalMap; c.needsUpdate = true; if (a.busto === 'usbergo') tinta('calze', '#77756f'); }
  uomo.lunga = a.veste === 'lunga'; uomo.grembiule = !!a.grembiule; uomo.radice.scale.set(a.scala * a.corporatura, a.scala, a.scala * a.corporatura);
}

/* ---------- cavallo: andature registrate nel modello ---------- */
function preparaCavallo({ g, velocita }) {
  const radice = new T3.Group(); radice.add(g.scene);
  const mixer = new T3.AnimationMixer(g.scene), azioni = {}; for (const c of g.animations) azioni[c.name] = mixer.clipAction(c);
  g.scene.traverse(o => { if (o.isMesh) { o.material.roughness = .8; o.material.metalness = 0; } });
  return { radice, mixer, azioni, velocita, sella: g.scene.getObjectByName('sella'), ora: null };
}
function andatura(v, dt) {
  const nome = v < .1 ? 'fermo' : v < 3 ? 'passo' : v < 8 ? 'trotto' : 'galoppo', a = cavallo.azioni[nome];
  if (cavallo.ora !== a) { a.reset().play(); if (cavallo.ora) a.crossFadeFrom(cavallo.ora, .25, false); cavallo.ora = a; }
  a.timeScale = nome === 'fermo' ? 1 : Math.max(.6, Math.min(1.35, v / cavallo.velocita[nome])); cavallo.mixer.update(dt);
}

const seduta = new T3.Vector3();
function posa(v, dt, inSella, solo) {
  base.posa(v, dt, inSella, solo); if (solo) inSella = true;
  const alta = api.sempreAlta || !!window.QUALITA && window.QUALITA.livello === 'alta';
  if (alta && !solo && !chiestoU) { chiestoU = true; (letto || (letto = carica('personaggio_alta'))).then(x => { if (!x) return; uomo = prepara({ g: { scene: copia(T3, x.g.scene) } }); uomo.radice.visible = false; gruppo.add(uomo.radice); vestiRicco(); api.pronta && api.pronta(); }).catch(e => console.error(e)); }
  if (alta && inSella && !chiestoC) { chiestoC = true; carica('cavallo_alta').then(x => { if (!x) return; cavallo = preparaCavallo(x); cavallo.radice.visible = false; gruppo.add(cavallo.radice); }).catch(e => console.error(e)); }
  const usaU = alta && uomo && !solo, usaC = alta && cavallo && inSella && riccoCavallo(aspetto);
  if (uomo) uomo.radice.visible = !!usaU; if (cavallo) cavallo.radice.visible = !!usaC;
  if (usaU) uBase.visible = false; if (usaC) cBase.visible = false;
  if (usaC) andatura(v, dt);
  if (!usaU) return;

  const galoppo = v > 8, falcata = inSella ? (galoppo ? 3.8 : 2.4) : (v > 6 ? 2.6 : 1.7), mosso = v > .1;
  tempo += dt; fase = mosso ? fase + dt * v / falcata * Math.PI * 2 : 0;
  const s = Math.sin(fase), amp = Math.min(1, v / 4), falda = uomo.lunga ? .5 : 1, P = uomo.pezzi, anca = uomo.ossa.bacino;
  P.gonna.visible = uomo.lunga && !inSella; P.orlo.visible = !P.gonna.visible && !uomo.busto && !uomo.ceraiolo; P.grembiule.visible = uomo.grembiule && !inSella;
  let piega = 0; const busto = (x, y = 0) => { piega = x; ruota('busto', x * .6, y * .4); ruota('petto', x * .4, y * .6); };
  const B = { s: null, d: null }; // [spalla x, spalla z, gomito x]
  if (inSella) {
    anca.o.position.copy(anca.p);
    if (usaC && cavallo.sella) { cavallo.radice.updateMatrixWorld(true); cavallo.sella.getWorldPosition(seduta); gruppo.worldToLocal(seduta); uomo.radice.position.set(seduta.x, seduta.y + .04 - .92 * uomo.radice.scale.y, seduta.z + .02); }
    else uomo.radice.position.set(0, .62 + (mosso ? Math.abs(s) * (galoppo ? .15 : .06) : 0), .03);
    const b = galoppo ? -.38 : mosso ? -.1 : -.02; busto(b); ruota('testa', -b * .7); ruota('collo', 0);
    for (const [l, g] of [['s', -1], ['d', 1]]) { ruota('anca_' + l, .85, 0, g * .55, 'ZXY'); ruota('ginocchio_' + l, -1.05); ruota('piede_' + l, .2);
      B[l] = [.42 + (galoppo ? .3 : 0) + (mosso ? s * .03 : 0), g * .1, .95]; ruota('mano_' + l, -.15); }
  } else {
    const corsa = v > 6, respiro = mosso ? 0 : Math.sin(tempo * 1.6);
    uomo.radice.position.set(0, 0, 0); anca.o.position.copy(anca.p); anca.o.position.y += mosso ? Math.abs(Math.cos(fase)) * (corsa ? .07 : .035) - .02 : 0;
    ruota('bacino', 0, mosso ? -s * .06 * amp : 0);
    const b = -Math.min(.22, v * .022) + respiro * .008; busto(b, mosso ? s * .14 * amp : 0); ruota('collo', -b * .25); ruota('testa', -b * .35, mosso ? -s * .06 * amp : Math.sin(tempo * .37) * .18 * Math.max(0, Math.sin(tempo * .11)));
    for (const [l, i, g] of [['s', 0, -1], ['d', 1, 1]]) {
      const f = fase + i * Math.PI, a = Math.sin(f) * (corsa ? .85 : .55) * amp * falda, c = Math.sin(f) * (corsa ? .9 : .45) * amp;
      ruota('anca_' + l, a, 0, g * .015, 'ZXY'); ruota('ginocchio_' + l, mosso ? -Math.max(0, Math.cos(f)) * (corsa ? 1.6 : 1) * amp * falda - .06 : 0); ruota('piede_' + l, mosso ? Math.cos(f) * .12 : 0);
      B[l] = [-c, g * (.07 + respiro * .006), .18 + (corsa ? 1.1 : .12 * amp) + (mosso ? Math.max(0, -c) * .25 : 0)]; ruota('mano_' + l, .06);
    }
  }
  armati(B, piega, inSella);
  if (api.gesto) api.gesto(ruota); /* gesti di altre scene (la rissa): ruota le ossa a mano */
}
/* come armati() di figura.js: le braccia armate smettono di dondolare e le armi restano dritte */
const appeso = (n, x, z = 0, y = 0) => { const o = uomo.pezzi[n]; if (o && uomo.indosso.has(n)) o.quaternion.copy(o.userData.b.i).multiply(D.setFromEuler(E.set(x, y, z))); };
function armati(B, piega, inSella) {
  const h = n => uomo.indosso.has(n), asta = h('lancia') || h('forcone'), corto = h('roncola') || h('pietra'), scudo = ['mandorla', 'triangolare', 'tondo'].find(h);
  if (h('balestra')) { B.s = [.25, .17, 1.2]; B.d = [.25, -.17, 1.2]; }
  if (asta) B.d = [inSella ? .35 : .12, .13, 1.1];
  if (corto) B.d = [.2, B.d[1], .75];
  if (scudo) B.s = [inSella ? .42 : .15, -.14, .95];
  if (gruppo.userData.spinge && !inSella) { B.s = [.22, -.13, .22]; B.d = [.22, .13, .22]; } /* le mani sulle stanghe */
  for (const l of ['s', 'd']) { ruota('spalla_' + l, B[l][0], 0, B[l][1], 'ZXY'); ruota('gomito_' + l, B[l][2]); }
  const dritto = (n, l, extra = 0, k = 1) => appeso(n, -(B[l][0] + B[l][2] + piega * k) + extra);
  dritto('lancia', 'd'); dritto('forcone', 'd'); dritto('roncola', 'd', -.25); if (scudo) dritto(scudo, 's', 0, .5);
  appeso('balestra', -.12); appeso('faretra', -.35); appeso('pugnale', 0, -.35); appeso('spada', -.5);
}
function vesti(a) { aspetto = a || {}; base.vesti(a); vestiRicco(); }
/* appende un oggetto a un osso; scarto e orientamento valgono nella posa di riposo (braccia lungo i fianchi). Falso finché il modello non c'è */
function appendi(osso, scarto, oggetto) { if (!uomo) return false; const b = uomo.ossa[osso]; oggetto.position.set(...scarto).applyQuaternion(b.i); oggetto.quaternion.premultiply(b.i); b.o.add(oggetto); return true; }
const api = { gruppo, posa, vesti, appendi, pronta: null }; // pronta: chi sta fermo la usa per rimettersi in posa quando arriva il modello
return api;
};
})();
