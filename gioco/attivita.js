/* Attività giocate dentro le missioni. Un passo le chiede con
   { id, testo, meta, attivita: { tipo, ... }, vinta: [effetti], persa: [effetti] }. Formati in gioco/LEGGIMI.md.
   Tre si giocano in un riquadro (ritmo, conti, composizione), tre in città (raccogli, corsa, seguire), due mirando in prima persona (tiro, caccia).
   Fallire non blocca: si riprova, e dopo due tentativi si può andare avanti con l'esito peggiore.
   Senza pagina (node) resta solo il controllo dei dati. */
(function (radice) {
'use strict';
const TIPI = ['raccogli', 'corsa', 'ritmo', 'conti', 'composizione', 'seguire', 'tiro', 'caccia'];
const LEGNI = { chiaro: ['fusaggine', '#d9b98a'], medio: ['pero', '#a86b43'], scuro: ['noce', '#4a2c1c'] };
/* il disegno della tarsia: luce dall'alto a sinistra. [nome, punti, legno giusto] */
/* la tarsia da copiare: una brocca con la luce da sinistra. C chiaro, M medio, S scuro, punto = fondo (già posato) */
const TARSIA = [
  'CCCCS....',
  '..CMS....',
  '..CMSSS..',
  '..CMS..S.',
  '.CCMMS.S.',
  'CCMMMMSS.',
  'CCMMMMS..',
  'CCMMMMS..',
  '.CMMMSS..',
  '..CMSS...',
  '.SSSSSS..'];

/* c'è un carico che sta nella portata e vale abbastanza? */
const caricabile = d => Array.from({ length: 1 << d.pezzi.length }, (_, m) => d.pezzi.filter((_, i) => m >> i & 1)).some(l => l.reduce((a, p) => a + p.peso, 0) <= d.portata && l.reduce((a, p) => a + p.vale, 0) >= d.almeno);

/* errori nei dati di un'attività: li usa G.controlla */
function controlla(d, luoghi) {
  const err = [], luogo = (id, che) => { if (!luoghi[id]) err.push(`${che}: luogo "${id}"`); };
  if (!TIPI.includes(d.tipo)) return [`tipo di attività sconosciuto "${d.tipo}"`];
  if (!d.titolo || !d.intro) err.push('mancano titolo o intro');
  for (const v of [d, ...(d.varianti || [])]) { if (v.da) luogo(v.da, 'da'); if (v.a) luogo(v.a, 'a'); for (const t of v.tappe || []) luogo(t.luogo, 'tappa'); }
  if (d.tipo === 'raccogli' && !(d.da && d.a && d.quanti > 0)) err.push('raccogli: servono da, a, quanti');
  if (d.tipo === 'corsa' && !(d.tappe && d.tappe.length)) err.push('corsa: serve almeno una tappa');
  if (d.tipo === 'seguire' && !d.da) err.push('seguire: serve da');
  if ((d.tipo === 'tiro' || d.tipo === 'caccia') && !d.da) err.push(`${d.tipo}: serve da`);
  if (d.tipo === 'tiro' && d.servono > (d.dardi || 8)) err.push('tiro: più centri richiesti che dardi');
  if (d.tipo === 'conti' && !(d.righe || []).some(r => !r[1])) err.push('conti: nessuna riga sbagliata');
  if (d.tipo === 'composizione' && d.modo !== 'tarsia' && !(d.pezzi && caricabile(d))) err.push('composizione: con questi pezzi non si arriva allo scopo');
  return err;
}

/* ctx = { C, U, T3, dove(luogo) -> [x, y], libero(x, y, r) -> [x, y], vale(se, missione), diario(testo, missione), riprendi() } */
function crea(ctx) {
  const { C, U, T3 } = ctx, el = U.el;
  let mondo = null, riquadro = null;
  const scena = new T3.Group(); C.scena.add(scena);
  let seguito = null; /* chi si sta seguendo: solido anche lui (folla.js), ma non si sposta */
  C.folla && C.folla.aggiungi(l => { if (seguito) l.push({ o: seguito.o, p: seguito.p, fisso: true }); });
  const colore = c => new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear() });
  const alt = (x, y) => C.quota(x, y) - 500, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), qui = () => [C.giocatore.x, C.giocatore.y];
  let caso_ = 7; const caso = (a, b) => a + (caso_ = caso_ * 16807 % 2147483647) / 2147483647 * (b - a);
  const hud = el('div', { class: 'g-attivita', hidden: '', 'aria-live': 'polite' }), riga = el('p'), sotto = el('small'), lascia = el('button', {}, 'Lascia stare'); hud.append(riga, sotto, lascia); U.radice.append(hud);
  lascia.onclick = () => annulla();

  /* un segno che si vede da lontano: un anello a terra e una colonna di luce */
  function faro(p, tinta) {
    const g = new T3.Group(), m = new T3.MeshBasicMaterial({ color: tinta, transparent: true, opacity: .45, depthWrite: false, side: T3.DoubleSide });
    const anello = new T3.Mesh(new T3.RingGeometry(1.3, 1.7, 24).rotateX(-Math.PI / 2), m), colonna = new T3.Mesh(new T3.CylinderGeometry(.18, .18, 14, 8, 1, true), m); anello.position.y = .12; colonna.position.y = 7; g.add(anello, colonna);
    g.position.set(p[0], alt(...p), -p[1]); scena.add(g); return g;
  }
  const COSE = {
    pietra: () => new T3.Mesh(new T3.IcosahedronGeometry(.32, 0), colore('#9b9486')),
    acqua: () => { const g = new T3.Group(), s = new T3.Mesh(new T3.CylinderGeometry(.24, .19, .42, 10), colore('#6b4a2a')), a = new T3.Mesh(new T3.CircleGeometry(.21, 10).rotateX(-Math.PI / 2), colore('#4a7ea0')); a.position.y = .215; const m = new T3.Mesh(new T3.TorusGeometry(.23, .018, 6, 16, Math.PI), colore('#3b2c1c')); m.position.y = .2; s.position.y = a.position.y = 0; s.position.y = .21; a.position.y = .425; m.position.y = .42; g.add(s, a, m); g.scale.setScalar(1.6); return g; },
    calce: () => { const o = new T3.Mesh(new T3.SphereGeometry(.34, 10, 8), colore('#d8d0bc')); o.scale.y = .7; return o; },
    covone: () => { const g = new T3.Group(); for (let k = 0; k < 3; k++) { const c = fascio(), a = k * 2.094; c.position.set(Math.cos(a) * .3, 0, Math.sin(a) * .3); c.rotation.set(-Math.sin(a) * .24, 0, Math.cos(a) * .24); g.add(c); } g.scale.setScalar(1.4); return g; }
  };
  /* un fascio di spighe legato a metà */
  function fascio() {
    const g = new T3.Group(), corpo = new T3.Mesh(new T3.LatheGeometry([[.27, 0], [.17, .35], [.11, .66], [.17, .86], [.25, 1.1], [0, 1.24]].map(p => new T3.Vector2(...p)), 9), colore('#c9a648')), legaccio = new T3.Mesh(new T3.CylinderGeometry(.13, .13, .07, 9), colore('#7a5c2c'));
    legaccio.position.y = .66; g.add(corpo, legaccio); return g;
  }
  /* dove stanno le cose da raccogliere: sempre gli stessi posti, così prima di cominciare si vedono dove poi si raccolgono */
  function posti(d) {
    const da = ctx.dove(d.da); let s = 11; const c = (a, b) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
    return Array.from({ length: d.quanti }, (_, i) => { const g = i / d.quanti * 6.283 + c(0, .5), r = c(.45, 1) * (d.raggio || 14); return ctx.libero(da[0] + Math.cos(g) * r, da[1] + Math.sin(g) * r, .7); });
  }

  /* il campo mietuto e la capanna: stanno lì finché il passo li chiede, anche a prova non cominciata */
  const sito = new T3.Group(); C.scena.add(sito); let allestito = null, inPiedi = null;
  function campoMietuto(centro, r) {
    const g = new T3.Group(), passo = 1.5, n = Math.ceil(r * 2 / passo), punti = [], indici = [], terra = (x, y) => [x, alt(x, y) + .07, -y];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) punti.push(...terra(centro[0] - r + i * passo, centro[1] - r + j * passo));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; indici.push(a, a + 1, b, a + 1, b + 1, b); }
    const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.Float32BufferAttribute(punti, 3)); geo.setIndex(indici); geo.computeVertexNormals();
    const suolo = colore('#a8894a'); suolo.polygonOffset = true; suolo.polygonOffsetFactor = -2; suolo.polygonOffsetUnits = -2; g.add(new T3.Mesh(geo, suolo));
    const file = [], o = new T3.Object3D();
    for (let y = -r + .4; y < r; y += 1.1) for (let x = -r + .2; x < r; x += .45) file.push([centro[0] + x + caso(-.1, .1), centro[1] + y + caso(-.08, .08)]);
    const stoppie = new T3.InstancedMesh(new T3.ConeGeometry(.035, .16, 3).translate(0, .08, 0), colore('#d9bd6e'), file.length);
    file.forEach((p, i) => { o.position.set(...terra(...p)); o.rotation.set(caso(-.25, .25), caso(0, 6.28), caso(-.25, .25)); o.scale.setScalar(caso(.7, 1.25)); o.updateMatrix(); stoppie.setMatrixAt(i, o.matrix); });
    stoppie.frustumCulled = false; g.add(stoppie); return g;
  }
  /* quattro pali e un tetto di paglia, con i fasci già al riparo */
  function capanna(p) {
    const g = new T3.Group(), legno = colore('#5c4128'), paglia = colore('#a98c4e');
    for (const x of [-1.9, 1.9]) for (const z of [-1.4, 1.4]) { const q = new T3.Mesh(new T3.CylinderGeometry(.11, .13, 2.5, 7), legno); q.position.set(x, 1.15, z); g.add(q); }
    for (const l of [-1, 1]) { const f = new T3.Mesh(new T3.BoxGeometry(4.6, .2, 2.1), paglia); f.position.set(0, 2.75, l * .85); f.rotation.x = l * .55; g.add(f); }
    g.position.set(p[0], alt(...p), -p[1]); return g;
  }
  /* quelli portati dentro: in fila sotto il tetto */
  function riposti(p) {
    const g = new T3.Group(); g.position.set(p[0], alt(...p), -p[1]); scena.add(g); let n = 0;
    return { g, aggiungi(quanti) { for (; quanti > 0; quanti--, n++) { const c = COSE.covone(); c.position.set(-1.1 + n % 3 * 1.1, 0, -.65 + Math.floor(n / 3) % 2 * 1.3); g.add(c); } } };
  }
  /* il carico in vista: in terza persona di traverso sulle spalle, in prima davanti agli occhi, in basso ai lati */
  function inSpalla(cosa) {
    const g = new T3.Group(); scena.add(g); let prima = qui(), verso = C.giocatore.yaw, n = 0;
    return { aggiorna(quanti) {
      const p = qui(), mosso = dist(prima, p);
      if (mosso > .04) { verso = Math.atan2(p[0] - prima[0], p[1] - prima[1]); prima = p; } else verso = C.giocatore.yaw;
      if (C.terza === false) verso = C.giocatore.yaw;
      if (n !== quanti) { n = quanti; while (g.children.length) g.remove(g.children[0]); for (let i = 0; i < n; i++) g.add(cosa === 'covone' ? fascio() : COSE[cosa]()); }
      g.children.forEach((f, i) => {
        if (cosa !== 'covone') { const l = i % 2 ? 1 : -1; if (C.terza === false) f.position.set(l * .4, 1, -.85); else f.position.set(l * .45, .55 + Math.floor(i / 2) * .5, 0); return; }
        if (C.terza === false) { const l = i % 2 ? 1 : -1; f.scale.setScalar(.7); f.position.set(l * .42, .85, -.95); f.rotation.set(-.5, 0, -l * .45); }
        else { f.scale.setScalar(1.15); f.position.set(.7, 1.55 + i * .3, .12); f.rotation.set(0, 0, Math.PI / 2); }
      });
      g.position.set(p[0], alt(...p), -p[1]); g.rotation.y = -verso;
    } };
  }
  function fosso(p) {
    const g = new T3.Group(), acqua = new T3.Mesh(new T3.CircleGeometry(2.6, 20).rotateX(-Math.PI / 2), colore('#4a7ea0'));
    acqua.position.y = .09; g.add(acqua);
    for (let i = 0; i < 16; i++) { const q = new T3.Mesh(new T3.IcosahedronGeometry(.3, 0), colore('#8b857a')), a = i / 16 * 6.283; q.position.set(Math.cos(a) * 2.75, .12, Math.sin(a) * 2.75); q.rotation.set(i, i * 2, 0); g.add(q); }
    g.position.set(p[0], alt(...p), -p[1]); return g;
  }
  /* la freccia sopra la testa di chi va seguito: si vede anche attraverso i muri */
  function freccia() {
    const g = new T3.Group(), m = new T3.MeshBasicMaterial({ color: 0xffd21e, depthTest: false, depthWrite: false, fog: false, transparent: true });
    const punta = new T3.Mesh(new T3.ConeGeometry(.32, .48, 4).rotateX(Math.PI), m), gambo = new T3.Mesh(new T3.CylinderGeometry(.11, .11, .42, 8), m);
    punta.position.y = 2.5; gambo.position.y = 2.95; punta.renderOrder = gambo.renderOrder = 20; g.add(punta, gambo); return g;
  }
  /* il carro da caricare: cassone con le sponde, due ruote a raggi e le stanghe posate a terra. Messo di fianco a chi arriva */
  function carroDaCaricare(p, da) {
    const g = new T3.Group(), legno = colore('#6b4a2a'), scuro = colore('#3f2c1a');
    const asse = (w, h, l, x, y, z, m = legno) => { const q = new T3.Mesh(new T3.BoxGeometry(w, h, l), m); q.position.set(x, y, z); g.add(q); return q; };
    asse(1.7, .1, 2.7, 0, .78, 0);
    for (const x of [-.85, .85]) { asse(.08, .2, 2.7, x, 1, 0); asse(.08, .12, 2.7, x, 1.28, 0); for (const z of [-1.3, -.45, .45, 1.3]) asse(.1, .62, .1, x, 1.05, z, scuro); }
    for (const z of [-1.33, 1.33]) asse(1.7, .3, .07, 0, .98, z);
    for (const x of [-.5, .5]) asse(.11, .11, 2.3, x, .45, 2.3, scuro).rotation.x = .3;
    asse(2.2, .13, .13, 0, .7, 0, scuro);
    for (const x of [-1.05, 1.05]) {
      const ruota = new T3.Group(); ruota.position.set(x, .7, 0); ruota.rotation.y = Math.PI / 2;
      ruota.add(new T3.Mesh(new T3.TorusGeometry(.66, .075, 8, 24), scuro), new T3.Mesh(new T3.CylinderGeometry(.13, .13, .24, 10).rotateX(Math.PI / 2), legno));
      for (let i = 0; i < 4; i++) { const r = new T3.Mesh(new T3.BoxGeometry(.07, 1.28, .06), legno); r.rotation.z = i * Math.PI / 4; ruota.add(r); }
      g.add(ruota);
    }
    g.position.set(p[0], alt(...p), -p[1]); g.rotation.y = -Math.atan2(p[0] - da[0], p[1] - da[1]) - Math.PI / 2; return g;
  }
  /* le pietre già consegnate: nel cassone del carro, se c'è, o in mucchio a terra */
  function mucchio(p, nelCarro, verso) {
    const g = new T3.Group(); g.position.set(p[0], alt(...p), -p[1]); g.rotation.y = verso; scena.add(g); let n = 0;
    return { g, aggiungi(quanti) { for (; quanti > 0; quanti--, n++) { const o = COSE.pietra(); o.position.set(-.45 + n % 3 * .45 + (nelCarro ? 0 : .1 * (n % 2)), (nelCarro ? 1.05 : .22) + Math.floor(n / 9) * .34, -.6 + Math.floor(n / 3) % 3 * .6); o.rotation.set(n, n * 2.3, n * .7); g.add(o); } } };
  }
  /* la cosa che l'invito nomina: gli attrezzi da campo piantati a terra, il resto su un banco */
  function attrezzo(che) {
    const g = new T3.Group(), legno = colore('#6b4a2a'), ferro = colore('#8d9298'), carta = colore('#e8dcbc');
    const pz = (geo, m, x, y, z) => { const q = new T3.Mesh(geo, m); q.position.set(x, y, z); g.add(q); return q; }, box = (w, h, l) => new T3.BoxGeometry(w, h, l), tondo = (r, h) => new T3.CylinderGeometry(r, r, h, 10);
    if (che === 'falce' || che === 'zappa' || che === 'vanga') {
      pz(tondo(.04, 1.6), legno, 0, .8, 0);
      if (che === 'falce') { pz(new T3.TorusGeometry(.5, .035, 4, 20, 2.2), ferro, -.48, 1.52, 0).rotation.z = -.35; pz(tondo(.03, .26), legno, .12, .95, 0).rotation.z = Math.PI / 2; }
      else if (che === 'zappa') pz(box(.34, .09, .2), ferro, -.15, 1.58, 0).rotation.z = .35;
      else { pz(box(.3, .4, .05), ferro, 0, .18, 0); pz(box(.26, .06, .06), legno, 0, 1.62, 0); }
      return g;
    }
    pz(box(1.5, .09, .9), legno, 0, .85, 0); for (const x of [-.65, .65]) for (const z of [-.35, .35]) pz(box(.09, .82, .09), legno, x, .41, z);
    if (che === 'mazzuolo') { pz(tondo(.13, .3), colore('#8a6238'), -.1, 1.03, 0).rotation.z = Math.PI / 2; pz(tondo(.035, .4), legno, -.1, .94, .25).rotation.x = Math.PI / 2; pz(box(.3, .24, .3), colore('#b9b2a2'), .45, 1.02, 0); }
    else if (che === 'balestra') { pz(box(.14, .1, .9), colore('#4a2c1c'), 0, .96, 0); pz(new T3.TorusGeometry(.48, .03, 5, 18, 1.9).rotateX(-Math.PI / 2).rotateY(.62), legno, 0, .99, .05); for (const x of [.32, .44]) pz(tondo(.012, .6), ferro, x, .91, 0).rotation.x = Math.PI / 2; }
    else if (che === 'registro') { pz(box(.62, .1, .44), colore('#5a2f20'), 0, .95, 0); pz(box(.56, .03, .38), carta, 0, 1.01, 0); pz(tondo(.06, .12), colore('#2a2a30'), .5, .96, .1); }
    else if (che === 'minuta') { pz(box(.55, .015, .75), carta, 0, .91, 0); pz(tondo(.05, .7), carta, -.45, .95, 0).rotation.x = Math.PI / 2; pz(tondo(.07, .03), colore('#8e2f22'), .12, .93, .2); }
    else if (che === 'fagotto') { pz(new T3.SphereGeometry(.34, 10, 8), colore('#8a7a5c'), 0, 1.1, 0).scale.set(1.2, .7, 1); pz(new T3.ConeGeometry(.13, .24, 6), colore('#8a7a5c'), 0, 1.4, 0); }
    else for (let i = 0; i < 12; i++) pz(box(.17, .03, .17), colore(['#d9b98a', '#a86b43', '#4a2c1c'][(i * 5 + (i > 3)) % 3]), -.28 + i % 4 * .19, .91, -.2 + Math.floor(i / 4) * .19);
    return g;
  }
  /* l'orzo ancora in piedi, da falciare */
  function orzo(c) {
    const punti = []; for (let y = 1.6; y < 8; y += .32) for (let x = -5; x < 5; x += .22) punti.push([c[0] + x + caso(-.1, .1), c[1] + y + caso(-.12, .12)]);
    const g = new T3.Group(), o = new T3.Object3D(), steli = new T3.InstancedMesh(new T3.CylinderGeometry(.012, .016, .7, 3).translate(0, .35, 0), colore('#bfa552'), punti.length), spighe = new T3.InstancedMesh(new T3.SphereGeometry(.045, 5, 4).scale(1, 2.6, 1).translate(0, .76, 0), colore('#d8bb60'), punti.length);
    punti.forEach((p, i) => { o.position.set(p[0], alt(...p), -p[1]); o.rotation.set(caso(-.14, .14), caso(0, 6.3), caso(-.14, .14)); o.scale.setScalar(caso(.85, 1.15)); o.updateMatrix(); steli.setMatrixAt(i, o.matrix); spighe.setMatrixAt(i, o.matrix); });
    steli.frustumCulled = spighe.frustumCulled = false; g.add(steli, spighe); return g;
  }
  function allestisci(d) {
    const k = d ? `${d.tipo} ${d.da} ${d.a} ${d.cosa} ${d.oggetto} ${d.qui}` : null; if (k === allestito) return; allestito = k; inPiedi = null;
    while (sito.children.length) { const o = sito.children.pop(); if (!o.figura) o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); o.parent = null; }
    if (k && d.tipo === 'seguire') {
      /* chi si dovrà seguire è già lì, dove la prova lo farà partire */
      const P = percorso(ctx.dove(d.da), d.lungo || 90), f = (window.creaFiguraAlta || window.creaFigura)(T3); f.vesti(d.chi || { tunica: '#5a4a38', cappuccio: '#2e2a26', barba: .8, testa: 'cappuccio' }); f.posa(0, 0, false);
      f.gruppo.figura = true; f.gruppo.visible = true; f.gruppo.position.set(P[0][0], alt(...P[0]), -P[0][1]); f.gruppo.rotation.y = -Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1]);
      f.gruppo.add(freccia()); inPiedi = f.gruppo; sito.add(inPiedi);
    } else if (k && d.oggetto) {
      const c = ctx.dove(d.qui), giro = Array.from({ length: 8 }, (_, i) => ctx.libero(c[0] + Math.cos(.66 + i * .785) * 2.6, c[1] + Math.sin(.66 + i * .785) * 2.6, .9));
      /* di fianco, dove non copre nessuno: chi aspetta lì starebbe davanti al banco */
      const lontano = q => Math.min(9, ...(d.evita || []).map(e => dist(q, e))), p = giro.find(q => lontano(q) > 2.4) || giro.reduce((a, b) => lontano(b) > lontano(a) ? b : a);
      if (d.oggetto === 'carro') sito.add(carroDaCaricare(p, c));
      else { const o = attrezzo(d.oggetto); o.position.set(p[0], alt(...p), -p[1]); sito.add(o); }
      const f = freccia(); f.position.set(p[0], alt(...p) - .1, -p[1]); sito.add(f);
      if (d.oggetto === 'falce') sito.add(orzo(c));
    } else if (k) {
      if (d.campo) sito.add(campoMietuto(ctx.dove(d.da), (d.raggio || 14) + 3), capanna(ctx.dove(d.a)));
      if (d.cosa === 'acqua') sito.add(fosso(ctx.dove(d.da)));
      if (d.carro) sito.add(carroDaCaricare(ctx.dove(d.a), ctx.dove(d.da)));
      inPiedi = new T3.Group(); for (const p of posti(d)) { const o = COSE[d.cosa || 'pietra'](); o.position.set(p[0], alt(...p), -p[1]); inPiedi.add(o); } sito.add(inPiedi);
    }
    C.tocca();
  }
  const svuota = () => { while (scena.children.length) { const o = scena.children.pop(); o.traverse(m => { if (m.geometry) m.geometry.dispose(); }); o.parent = null; } C.tocca(); };
  const chiudiMondo = () => { if (!mondo) return; if (mondo.togli) mondo.togli(); mondo = null; svuota(); hud.hidden = true; };
  function annulla() { chiudiMondo(); if (riquadro) { cancelAnimationFrame(riquadro.giro); riquadro = null; U.chiudiPannello(); ctx.riprendi(); } }

  /* la definizione con la variante che vale adesso (i testi seguono le scelte fatte) */
  const risolta = (d, m) => Object.assign({}, d, (d.varianti || []).find(v => ctx.vale(v.se, m)));

  /* presentazione, prova, esito. fine(vinta) è chiamata una volta, solo quando il passo va avanti */
  function apri(def, { missione, tentativi, conta, fine, parla }) {
    const d = risolta(def, missione);
    /* chi pedina, se riprova avendolo ancora a vista, riprende da dove si è; se l'ha perso si ricomincia da capo tutti e due */
    const inizio = d.tipo === 'seguire' && qui();
    const via = () => { U.chiudiPannello(); ctx.riprendi(); if (inizio && !(d.ripresa && dist(qui(), d.ripresa.p) <= (d.max || 34))) { d.ripresa = null; const p = ctx.dove(d.da); ctx.riporta(inizio, Math.atan2(p[0] - inizio[0], p[1] - inizio[1]) * 180 / Math.PI); } gioca(d, missione, esito); };
    function esito(vinta, perche) {
      chiudiMondo(); riquadro = null;
      if (vinta) return U.pannello({ titolo: 'Fatto', sotto: d.bene || 'È andata.', voci: [{ testo: 'Avanti', fa: () => { U.chiudiPannello(); ctx.riprendi(); fine(true); } }] });
      const n = conta(); U.pannello({ titolo: 'Non è andata', sotto: `${perche || ''} ${d.male || ''}`.trim(), indietro: chiudi,
        voci: [{ testo: 'Riprova', fa: via }, n >= 2 && { testo: 'Vai avanti comunque', fa: () => { U.chiudiPannello(); ctx.riprendi(); fine(false); } }, { testo: 'Più tardi', fa: chiudi }] });
    }
    const chiudi = () => { riquadro = null; U.chiudiPannello(); ctx.riprendi(); };
    U.pannello({ titolo: d.titolo, sotto: d.intro, indietro: chiudi, voci: [{ testo: d.via || 'Comincia', fa: via }, tentativi >= 2 && { testo: 'Vai avanti comunque', fa: () => { U.chiudiPannello(); ctx.riprendi(); fine(false); } }, parla && { testo: 'Parla', fa: () => { chiudi(); parla(); } }, { testo: 'Non adesso', fa: chiudi }] });
  }
  const gioca = (d, m, esito) => ({ raccogli, corsa, seguire, ritmo, conti, composizione, tiro, caccia })[d.tipo](d, esito, m);

  /* ---------- in città ---------- */
  function avviaMondo(o) { o.t = 0; o.prima = qui(); mondo = o; riga.textContent = sotto.textContent = ''; hud.hidden = false; C.tocca(); }

  function raccogli(d, esito) {
    const a = ctx.dove(d.a), da = ctx.dove(d.da), carico = d.carico || 1, tempo = d.tempo || 0, cose = [];
    if (inPiedi) inPiedi.visible = false;
    for (const p of posti(d)) { const o = COSE[d.cosa || 'pietra'](), seg = faro(p, 0xffd66b); seg.scale.set(.45, .45, .45); o.position.set(p[0], alt(...p), -p[1]); scena.add(o); cose.push({ p, o, seg }); }
    const meta = faro(a, 0x7fd4ff), spalla = inSpalla(d.cosa || 'pietra'), casa = d.campo ? riposti(a) : d.cosa === 'pietra' && mucchio(a, d.carro, d.carro ? -Math.atan2(a[0] - da[0], a[1] - da[1]) - Math.PI / 2 : 0); let addosso = 0, portati = 0;
    avviaMondo({
      togli() { if (inPiedi) inPiedi.visible = true; },
      passo(dt) {
        const g = qui();
        for (let i = cose.length - 1; i >= 0; i--) if (addosso < carico && dist(g, cose[i].p) < 1.9) { scena.remove(cose[i].o, cose[i].seg); cose.splice(i, 1); addosso++; U.avviso(`Preso: ne porti ${addosso}`); C.tocca(); }
        if (addosso && dist(g, a) < 3.2) { portati += addosso; if (casa) casa.aggiungi(addosso); addosso = 0; U.avviso(`Consegnati ${portati} di ${d.quanti}`); }
        if (portati >= d.quanti) return esito(true);
        if (tempo && this.t > tempo) return esito(false, 'Il tempo è finito.');
        meta.visible = addosso > 0;
        spalla.aggiorna(addosso); C.tocca();
      },
      stato: () => ({ testo: addosso >= carico || addosso && !cose.length ? d.porta || 'Porta il carico al segno azzurro' : d.prendi || 'Raccogli ai segni gialli', sotto: `Consegnati ${portati}/${d.quanti} · addosso ${addosso}/${carico}${tempo ? ` · ${Math.ceil(tempo - mondo.t)} s` : ''}`,
        meta: addosso >= carico || addosso && !cose.length ? a : cose.reduce((b, c) => !b || dist(qui(), c.p) < dist(qui(), b) ? c.p : b, null) || a })
    });
  }

  function corsa(d, esito, missione) {
    const punti = d.tappe.map(t => ctx.dove(t.luogo));
    let lungo = dist(qui(), punti[0]); for (let i = 1; i < punti.length; i++) lungo += dist(punti[i - 1], punti[i]);
    const tempo = d.tempo || Math.round(lungo * 1.6 / 6.5 + 25); let k = 0, segno = faro(punti[0], 0xffd66b);
    avviaMondo({
      passo() {
        if (dist(qui(), punti[k]) < 6) {
          if (d.tappe[k].diario) ctx.diario(d.tappe[k].diario, missione);
          scena.remove(segno); if (++k >= punti.length) return esito(true); segno = faro(punti[k], 0xffd66b); C.tocca();
        }
        if (this.t > tempo) return esito(false, 'Il tempo è finito.');
      },
      stato: () => ({ testo: (punti.length > 1 ? `Tappa ${Math.min(k + 1, punti.length)} di ${punti.length}: ` : 'Corri a ') + (d.tappe[Math.min(k, punti.length - 1)].nome || 'il segno'), sotto: `${Math.ceil(tempo - mondo.t)} secondi · Maiusc per correre`, meta: punti[Math.min(k, punti.length - 1)] })
    });
  }

  /* la strada da percorrere: si parte dal punto di via più vicino e si va avanti, scegliendo ai capi la via più dritta */
  function percorso(da, lungo) {
    const vie = C.carta().vie.filter(P => P.length > 1);
    let via = null, i = 0, m = 1e9; for (const P of vie) P.forEach((p, k) => { const q = dist(p, da); if (q < m) { m = q; via = P; i = k; } });
    if (!via) return [da, [da[0] + lungo, da[1]]];
    const avanti = via.slice(i), indietro = via.slice(0, i + 1).reverse(), lun = P => P.reduce((a, p, k) => a + (k ? dist(P[k - 1], p) : 0), 0);
    const out = [...(lun(avanti) >= lun(indietro) ? avanti : indietro)], usate = new Set([via]);
    while (lun(out) < lungo) {
      const fine = out[out.length - 1], prima = out[out.length - 2] || da, dir = Math.atan2(fine[0] - prima[0], fine[1] - prima[1]);
      let meglio = null, g = 2.2; for (const P of vie) if (!usate.has(P)) for (const Q of [P, [...P].reverse()]) if (dist(Q[0], fine) < 4) { const k = Math.abs(Math.atan2(Math.sin(Math.atan2(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) - dir), Math.cos(Math.atan2(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]) - dir))); if (k < g) { g = k; meglio = [P, Q]; } }
      if (!meglio) break; usate.add(meglio[0]); out.push(...meglio[1].slice(1));
    }
    let tot = 0; const taglio = [out[0]]; for (let k = 1; k < out.length && tot < lungo; k++) { const l = dist(out[k - 1], out[k]), q = Math.min(1, (lungo - tot) / (l || 1)); taglio.push([out[k - 1][0] + (out[k][0] - out[k - 1][0]) * q, out[k - 1][1] + (out[k][1] - out[k - 1][1]) * q]); tot += l; }
    return taglio;
  }

  function seguire(d, esito) {
    const P = percorso(ctx.dove(d.da), d.lungo || 90), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + dist(P[i - 1], P[i]));
    const punto = s => { let i = 1; while (i < P.length - 1 && L[i] < s) i++; const a = P[i - 1], b = P[i], k = Math.max(0, Math.min(1, (s - L[i - 1]) / (L[i] - L[i - 1] || 1))); return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], verso: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
    const min = d.min || 12, max = d.max || 34, battute = d.battute || [], passi = Math.max(2, battute.length || 3), soste = Array.from({ length: passi }, (_, i) => L[L.length - 1] * (i + 1) / (passi + 1));
    const f = (window.creaFiguraAlta || window.creaFigura)(T3); f.vesti(d.chi || { tunica: '#5a4a38', cappuccio: '#2e2a26', barba: .8, testa: 'cappuccio' }); f.gruppo.add(freccia()); f.gruppo.visible = true; scena.add(f.gruppo); if (inPiedi) inPiedi.visible = false;
    const r = d.ripresa || {};
    let s = r.s || 0, k = r.k || 0, sosta = 0, lontano = 0, sentite = r.sentite || 0, detto = false, agganciato = false;
    /* non si volta di scatto: "volto" insegue la direzione voluta, e girandosi da fermo muove i piedi */
    let volto = null;
    const scarto = a => Math.atan2(Math.sin(a - volto), Math.cos(a - volto));
    const posa = (verso, vel, dt) => { const q = punto(s); if (volto === null) volto = verso; const manca = scarto(verso), passo = 3.2 * dt; volto += Math.max(-passo, Math.min(passo, manca)); seguito = { o: f.gruppo, p: q.p }; f.gruppo.position.set(q.p[0], alt(...q.p), -q.p[1]); f.gruppo.rotation.y = -volto; f.posa(vel || (Math.abs(manca) > .25 ? .8 : 0), dt, false); };
    posa(punto(s).verso, 0, 0);
    /* dove si era rimasti, per chi riprova; arrivato in fondo non c'è niente da riprendere */
    const chiudi = (vinta, perche) => { d.ripresa = !vinta && s < L[L.length - 1] ? { s, k, sentite, p: punto(s).p } : null; return esito(vinta, perche); };
    /* si comincia guardandolo */
    { const g = qui(), q = punto(s).p; ctx.riporta(g, Math.atan2(q[0] - g[0], q[1] - g[1]) * 180 / Math.PI); }
    avviaMondo({
      sempre: true,
      passo(dt) {
        const q = punto(s), g = qui(), m = dist(g, q.p);
        /* finché non sei a tiro (né addosso né lontano) lui aspetta e non conta niente */
        if (!agganciato && !(agganciato = m > Math.min(min, 8) - 1 && m < max)) return C.tocca();
        if (sosta > 0) {
          sosta -= dt; const guarda = sosta < 2.4 && sosta > .7; posa(guarda ? q.verso + Math.PI : q.verso, 0, dt);
          if (guarda && Math.abs(scarto(q.verso + Math.PI)) < 1 && m < min) return chiudi(false, 'Si è voltato e ti ha visto.');
          if (battute[k - 1] && !detto && m < max - 6) { detto = true; sentite++; U.avviso('«' + battute[k - 1] + '»'); }
        } else {
          s += (d.passo || 2.3) * dt; posa(q.verso, d.passo || 2.3, dt);
          if (k < soste.length && s >= soste[k]) { k++; sosta = 3.6; detto = false; }
          if (m < 4.5) return chiudi(false, 'Gli sei finito addosso.');
        }
        C.tocca();
        lontano = m > max ? lontano + dt : 0; if (lontano > 6) return chiudi(false, 'L’hai perso di vista.');
        if (s >= L[L.length - 1]) return battute.length && sentite < battute.length - 1 ? chiudi(false, 'Sei rimasto troppo indietro: non hai sentito abbastanza.') : chiudi(true);
      },
      togli() { seguito = null; scena.remove(f.gruppo); if (inPiedi) inPiedi.visible = true; },
      stato: () => { const q = punto(s), m = dist(qui(), q.p); return { testo: !agganciato ? (m >= max ? 'Avvicinati: lo devi tenere d’occhio' : 'Fatti indietro di qualche passo') : sosta > 2.4 ? '⚠ Sta per voltarsi: allontanati o fermati lontano' : sosta > 0 ? '👁 Si guarda alle spalle' : battute.length ? 'Seguilo e ascolta, senza farti vedere' : 'Seguilo senza farti vedere', sotto: `Distanza ${Math.round(m)} m: resta tra ${min} e ${max}${battute.length ? ` · sentito ${sentite}/${battute.length}` : ''}`, meta: q.p, allarme: sosta > 0 && m < min }; }
    });
  }

  /* ---------- la balestra: tiro e caccia ---------- */
  let suoni = null;
  const suona = (n, d = 2) => { if (suoni) suoni.evento(n, d, 0); };
  if (!window.Suoni) { const s = document.createElement('script'); s.src = 'gioco/suoni.js'; document.body.append(s); }

  /* una direzione sgombra per almeno "lungo" metri, a partire da quella che guarda fuori dalla città */
  function aperto(p, lungo) {
    const fuori = Math.atan2(p[0], p[1]);
    for (let k = 0; k < 24; k++) { const a = fuori + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * .27; let ok = true;
      for (let r = 3; ok && r <= lungo; r += 3) for (const l of [-4, 0, 4]) if (C.ostacolo(p[0] + Math.sin(a) * r + Math.cos(a) * l, p[1] + Math.cos(a) * r - Math.sin(a) * l)) ok = false;
      if (ok) return a; }
    return fuori;
  }

  /* la prima persona con la balestra: mira, ricarica che si vede, dardo che cala. o = { posto, yaw, dardi, cammina, colpito(dardo, da, a) -> true se si è fermato, passo(dt, fatto) } */
  /* i nodi della balestra modellata, letti una volta sola: balestra, corda tesa, corda lenta, quadrello */
  let balestra = null;
  const modelloBalestra = () => balestra || (balestra = !window.QUALITA || !T3.GLTFLoader ? Promise.resolve(null) : window.QUALITA.carica('balestra').then(async d => { if (!d) return null;
    const b = atob(d.gz || d.glb), z = Uint8Array.from(b, c => c.charCodeAt(0)), dati = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer;
    const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(dati, '', ok, no)), n = ['balestra', 'corda_tesa', 'corda_lenta', 'quadrello'].map(x => g.scene.getObjectByName(x));
    return n.every(Boolean) ? n : null;
  }).catch(e => { console.error('balestra: ' + e.message); return null; }));

  function mira(o) {
    if (window.Suoni && !suoni) suoni = window.Suoni.crea(); if (suoni) suoni.sblocca();
    let yaw = o.yaw, pitch = -.03, dardi = o.dardi, carica = 0, giu = null, fatto = 0;
    const premuti = new Set(), inVolo = [], piantati = [], eraTerza = C.terza; if (eraTerza) C.vista();
    C.metti(o.posto[0], o.posto[1], yaw * 180 / Math.PI, pitch);

    /* la balestra in mano: quella modellata, con le mani (modelli/balestra.js); finché non c'è, o se manca, quattro solidi */
    const arma = new T3.Group(), rozza = new T3.Group(), pz = (geo, c, x, y, z) => { const q = new T3.Mesh(geo, colore(c)); q.position.set(x, y, z); rozza.add(q); return q; };
    pz(new T3.BoxGeometry(.07, .08, .7), '#6b4a2a', 0, 0, 0); pz(new T3.BoxGeometry(.66, .035, .045), '#4a3320', 0, .03, -.32); pz(new T3.BoxGeometry(.05, .12, .1), '#6b4a2a', 0, -.08, .18);
    const corda = pz(new T3.BoxGeometry(.6, .008, .008), '#d8cfb4', 0, .055, -.2);
    let quadrello = pz(new T3.BoxGeometry(.016, .016, .4), '#2b241d', 0, .065, -.18), tesa = null, lenta = null;
    rozza.position.set(.2, -.27, -.72); rozza.scale.setScalar(.7); arma.add(rozza); scena.add(arma);
    modelloBalestra().then(m => { if (!m || arma.parent !== scena) return;
      const n = m.map(o => o.clone()); arma.remove(rozza); rozza.traverse(o => { if (o.geometry) o.geometry.dispose(); }); arma.add(...n); [, tesa, lenta, quadrello] = n;
      arma.traverse(o => { o.frustumCulled = false; }); C.tocca(); });
    const andatura = window.Andatura && window.Andatura.crea(), onda = andatura ? andatura.ora : { x: 0, y: 0, r: 0, occhi: 0 };
    const geoDardo = new T3.BoxGeometry(.03, .03, .55), matDardo = colore('#2b241d');

    const tela = document.getElementById('tela'), prima = C.scena.onBeforeRender;
    C.scena.onBeforeRender = (r, s, c) => { if (prima) prima(r, s, c); const g = qui(); c.fov = 58; c.near = .1; c.updateProjectionMatrix(); c.rotation.order = 'YXZ'; c.position.set(g[0], alt(...g) + (premuti.has('piano') ? 1.15 : 1.6) + onda.occhi, -g[1]); c.rotation.set(pitch, -yaw, 0); c.updateMatrixWorld();
      arma.position.copy(c.position); arma.rotation.order = 'YXZ'; arma.rotation.set(pitch, -yaw, 0); arma.translateX(onda.x); arma.translateY(onda.y); arma.rotateZ(onda.r); if (carica > 0) { const k = Math.min(1, carica / .35, (2.6 - carica) / .2); arma.translateY(-.022 * k); arma.rotateX(-.05 * k); } arma.updateMatrixWorld(true); };

    const mirino = el('div', { class: 'g-mirino' }), barra = el('div', { class: 'g-carica' }, el('i')), tasti = el('div', { class: 'g-comandi' });
    const tira = () => {
      if (carica > 0 || !dardi) return; dardi--; carica = 2.6; suona('tiro');
      const g = qui(), d = new T3.Vector3(0, 0, -1).applyEuler(new T3.Euler(pitch, -yaw, 0, 'YXZ')), m = new T3.Mesh(geoDardo, matDardo);
      m.position.set(g[0], alt(...g) + (premuti.has('piano') ? 1.1 : 1.52), -g[1]); scena.add(m); inVolo.push({ m, v: d.multiplyScalar(42) });
    };
    const tieni = (testo, chiave) => { const b = el('button', {}, testo); b.addEventListener('pointerdown', e => { e.preventDefault(); premuti.add(chiave); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => premuti.delete(chiave)); return b; };
    const tasto = el('button', {}, 'Tira (spazio)'); tasto.onclick = tira;
    tasti.append(...(o.cammina ? [tieni('Avanti', 'KeyW'), tieni('Piano', 'piano')] : []), tasto);
    U.radice.append(mirino, barra, tasti); hud.classList.add('in-mira');

    const giuTasto = e => { if (/^(Key[WASD]|Arrow|Shift|Space|KeyF)/.test(e.code)) { if (e.code === 'Space' || e.code === 'KeyF') { if (!e.repeat) tira(); } else premuti.add(e.code.startsWith('Shift') ? 'piano' : e.code); return true; } return false; };
    const su = e => premuti.delete(e.code.startsWith('Shift') ? 'piano' : e.code);
    const topo = e => { if (!mondo || e.target !== tela || U.menuAperto) return; e.stopImmediatePropagation(); e.preventDefault();
      if (e.type === 'pointerdown') giu = { x: e.clientX, y: e.clientY, l: 0 };
      else if (e.type === 'pointermove' && giu) { const dx = e.clientX - giu.x, dy = e.clientY - giu.y; giu.l += Math.abs(dx) + Math.abs(dy); yaw += dx * .0032; pitch = Math.max(-.7, Math.min(.6, pitch - dy * .0028)); giu.x = e.clientX; giu.y = e.clientY; }
      else if (e.type === 'pointerup') { if (giu && giu.l < 6) tira(); giu = null; } };
    addEventListener('keyup', su, true); for (const n of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(n, topo, true);

    return {
      tasto: giuTasto,
      get dardi() { return dardi; }, get inVolo() { return inVolo.length; }, get carica() { return carica; }, piano: () => premuti.has('piano'),
      punta: (a, b) => { yaw = a; pitch = b; }, tira,
      passo(dt) {
        const fine = premuti.has('piano') ? .4 : 1, gira = (premuti.has('ArrowRight') - premuti.has('ArrowLeft')) + (o.cammina ? 0 : premuti.has('KeyD') - premuti.has('KeyA')), alza = (premuti.has('ArrowUp') - premuti.has('ArrowDown')) + (o.cammina ? 0 : premuti.has('KeyW') - premuti.has('KeyS'));
        yaw += gira * .9 * fine * dt; pitch = Math.max(-.7, Math.min(.6, pitch + alza * .6 * fine * dt)); fatto = 0;
        if (o.cammina) { const av = premuti.has('KeyW') - premuti.has('KeyS'), la = premuti.has('KeyD') - premuti.has('KeyA');
          if (av || la) { const v = (premuti.has('piano') ? 1.1 : 3) / Math.hypot(av, la), g = qui(), x = g[0] + (Math.sin(yaw) * av + Math.cos(yaw) * la) * v * dt, y = g[1] + (Math.cos(yaw) * av - Math.sin(yaw) * la) * v * dt; if (!C.ostacolo(x, y)) { C.metti(x, y, yaw * 180 / Math.PI, pitch); mondo.prima = [x, y]; fatto = premuti.has('piano') ? 1 : 2; } } }
        if (carica > 0) { carica = Math.max(0, carica - dt); if (!carica) suona('ricarica'); }
        const pronto = !carica && dardi > 0; if (tesa) { tesa.visible = pronto; lenta.visible = !pronto; } else corda.position.z = pronto ? -.04 : -.3; quadrello.visible = pronto;
        barra.firstChild.style.width = (1 - carica / 2.6) * 100 + '%'; barra.classList.toggle('pronta', pronto);
        for (let i = inVolo.length - 1; i >= 0; i--) { const q = inVolo[i];
          for (let k = 0; k < 4; k++) { const da = q.m.position.clone(); q.v.y -= 9.8 * dt / 4; q.m.position.addScaledVector(q.v, dt / 4); q.m.lookAt(q.m.position.clone().add(q.v));
            const preso = o.colpito(q.m, da, q.m.position), terra = q.m.position.y < alt(q.m.position.x, -q.m.position.z), perso = q.m.position.distanceTo(da) > 0 && Math.hypot(q.m.position.x - qui()[0], -q.m.position.z - qui()[1]) > 90;
            if (preso || terra || perso) { suona('impatto', da.distanceTo(new T3.Vector3(qui()[0], da.y, -qui()[1]))); inVolo.splice(i, 1); piantati.push(q.m); break; } } }
        if (andatura) andatura.passo(dt, ...qui());
        o.passo(dt, fatto, this);
        C.tocca();
      },
      togli() { C.scena.onBeforeRender = prima; removeEventListener('keyup', su, true); for (const n of ['pointerdown', 'pointermove', 'pointerup']) removeEventListener(n, topo, true); mirino.remove(); barra.remove(); tasti.remove(); hud.classList.remove('in-mira'); geoDardo.dispose(); const g = qui(); C.metti(g[0], g[1], yaw * 180 / Math.PI); if (eraTerza && !C.terza) C.vista(); }
    };
  }

  /* tiro a paglioni, fermi e mobili */
  function tiro(d, esito) {
    const da = ctx.dove(d.da), a = aperto(da, 34), av = [Math.sin(a), Math.cos(a)], la = [Math.cos(a), -Math.sin(a)];
    const sagome = d.bersagli || [{ a: 14, l: -3 }, { a: 20, l: 3 }, { a: 27, l: -1 }, { a: 18, l: 0, moto: 4.5, vel: .9 }, { a: 26, l: 0, moto: 6, vel: .7 }];
    const bersagli = sagome.map(b => { const g = new T3.Group(); [['#d9c48a', .5, .09], ['#8e2f22', .32, .1], ['#e8dfc4', .16, .11], ['#8e2f22', .06, .12]].forEach(([c, r, s]) => { const m = new T3.Mesh(new T3.CylinderGeometry(r, r, s, 20).rotateX(Math.PI / 2), colore(c)); g.add(m); }); const palo = new T3.Mesh(new T3.CylinderGeometry(.06, .06, 1.2, 6), colore('#6b4a2a')); palo.position.y = -.9; g.add(palo); scena.add(g); return { ...b, g, preso: false }; });
    const servono = d.servono || 3; let centri = 0, t = 0, M;
    const posa = () => bersagli.forEach(b => { const l = b.l + (b.moto && !b.preso ? Math.sin(t * b.vel) * b.moto / 2 : 0), x = da[0] + av[0] * b.a + la[0] * l, y = da[1] + av[1] * b.a + la[1] * l; if (!b.preso) { b.g.position.set(x, alt(x, y) + 1.4, -y); b.g.rotation.y = -a; } });
    posa();
    M = mira({ posto: da, yaw: a, dardi: d.dardi || 8,
      colpito(dardo, p0, p1) { for (const b of bersagli) if (!b.preso) { const c = b.g.position, s0 = (p0.x - c.x) * av[0] - (p0.z - c.z) * av[1], s1 = (p1.x - c.x) * av[0] - (p1.z - c.z) * av[1]; if (s0 <= 0 && s1 > 0) { const q = p0.clone().lerp(p1, -s0 / (s1 - s0)); if (q.distanceTo(c) < .55) { dardo.position.copy(q); b.preso = true; centri++; b.g.rotation.x = -.5; U.avviso(`Centro! ${centri} di ${servono}`); return true; } } } return false; },
      passo(dt) { t += dt; posa(); if (centri >= servono) return esito(true); if (!M.dardi && !M.inVolo) return esito(false, `A segno ${centri}, ne servivano ${servono}.`); } });
    avviaMondo({ passo: M.passo.bind(M), togli: M.togli, mira: M, stato: () => ({ testo: `A segno ${centri} di ${servono} · dardi ${M.dardi}`, sotto: 'Trascina o frecce per mirare (Maiusc: piano) · spazio o clic per tirare · il dardo cala con la distanza' }), bersagli, ritto: a });
  }

  /* le prede: poche forme, ma si riconoscono */
  function preda(tipo) {
    const g = new T3.Group(), pz = (geo, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new T3.Mesh(geo, colore(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; }, palla = r => new T3.SphereGeometry(r, 10, 8);
    if (tipo === 'capriolo') { pz(palla(.28), '#8a5a34', 0, .75, 0, 1, 1, 1.7); pz(new T3.CylinderGeometry(.08, .12, .45, 8), '#8a5a34', 0, 1.02, .42).rotation.x = .5; pz(palla(.13), '#9a6a40', 0, 1.25, .58, 1, 1, 1.5); for (const x of [-.14, .14]) for (const z of [-.32, .32]) pz(new T3.CylinderGeometry(.045, .03, .62, 6), '#6e4628', x, .31, z); for (const x of [-.07, .07]) { pz(new T3.ConeGeometry(.04, .16, 6), '#9a6a40', x * 1.6, 1.4, .5); pz(new T3.CylinderGeometry(.012, .02, .26, 5), '#cbb894', x, 1.48, .55).rotation.z = -x * 3; } pz(palla(.11), '#e8dcc0', 0, .8, -.46); }
    else { pz(palla(.17), '#8d7350', 0, .2, 0, 1, 1, 1.5); pz(palla(.1), '#9b825c', 0, .34, .24); for (const x of [-.045, .045]) pz(new T3.CylinderGeometry(.018, .03, .24, 6), '#7a6244', x, .52, .22).rotation.z = -x * 4; pz(palla(.06), '#ece6d6', 0, .24, -.27); for (const x of [-.09, .09]) pz(new T3.BoxGeometry(.05, .09, .2), '#7a6244', x, .06, -.08); }
    return g;
  }

  /* caccia: si seguono le tracce, ci si avvicina piano, si tira */
  function caccia(d, esito) {
    const tipo = d.preda || 'lepre', raggio = tipo === 'capriolo' ? .55 : .34, centro = tipo === 'capriolo' ? .8 : .22;
    const da = ctx.dove(d.da), a = aperto(da, 45);
    let tana = ctx.libero(da[0] + Math.sin(a) * 45 + caso(-6, 6), da[1] + Math.cos(a) * 45 + caso(-6, 6), 1.5);
    const bestia = preda(tipo); scena.add(bestia);
    /* le tracce: impronte a coppie, dalla partenza fin quasi alla preda, con un poco di giro */
    const orma = new T3.CircleGeometry(.11, 8).rotateX(-Math.PI / 2), buio = new T3.MeshBasicMaterial({ color: 0x241708, transparent: true, opacity: .7, depthWrite: false }), tracce = new T3.Group(); scena.add(tracce);
    const semina = (p, q) => { const l = dist(p, q), n = Math.floor(l / 1.6); for (let i = 1; i < n; i++) { const k = i / n, piega = Math.sin(k * Math.PI * 2) * 3, x = p[0] + (q[0] - p[0]) * k + (q[1] - p[1]) / l * piega, y = p[1] + (q[1] - p[1]) * k - (q[0] - p[0]) / l * piega; for (const s of [-.14, .14]) { const o = new T3.Mesh(orma, buio); o.position.set(x + s, alt(x, y) + .06, -y); tracce.add(o); } } };
    semina(da, tana);
    let allarme = 0, fuga = 0, colta = false, brucando = 0, verso = caso(0, 6.3), M;
    const posa = () => { bestia.position.set(tana[0], alt(...tana), -tana[1]); bestia.rotation.y = Math.PI - verso; };
    posa();
    M = mira({ posto: da, yaw: a, dardi: d.dardi || 5, cammina: true,
      colpito(dardo, p0, p1) { if (colta) return false; const c = bestia.position.clone(); c.y += centro; const s = p1.clone().sub(p0), k = Math.max(0, Math.min(1, c.clone().sub(p0).dot(s) / (s.lengthSq() || 1))), q = p0.clone().addScaledVector(s, k); if (q.distanceTo(c) < raggio) { dardo.position.copy(q); colta = true; brucando = 1.2; bestia.rotation.z = Math.PI / 2; U.avviso('Colpita'); return true; } if (q.distanceTo(c) < 3) allarme = 1.2; return false; },
      passo(dt, andatura) {
        if (colta) { if ((brucando -= dt) <= 0) esito(true); return; }
        const m = dist(qui(), tana), sente = andatura === 2 ? 32 : andatura === 1 ? 13 : 7; /* più si fa rumore, da più lontano si accorge */
        if (fuga > 0) { fuga -= dt; const x = tana[0] + Math.sin(verso) * 9 * dt, y = tana[1] + Math.cos(verso) * 9 * dt; if (!C.ostacolo(x, y)) tana = [x, y]; else verso += 1.2; bestia.position.set(tana[0], alt(...tana) + Math.abs(Math.sin(fuga * 14)) * .35, -tana[1]); bestia.rotation.y = Math.PI - verso; if (fuga <= 0) return esito(false, 'È scappata.'); return; }
        allarme = Math.max(0, allarme + (m < sente ? dt * (andatura === 2 ? 1.6 : andatura ? .7 : .45) * (1.3 - m / sente) : -dt * .35));
        if (allarme >= 1) { fuga = 2.5; verso = Math.atan2(tana[0] - qui()[0], tana[1] - qui()[1]) + caso(-.5, .5); U.avviso('Si è accorta di te!'); return; }
        brucando -= dt; if (brucando <= 0) { brucando = caso(2, 5); verso += caso(-1.2, 1.2); posa(); }
        if (!M.dardi && !M.inVolo) return esito(false, 'I dardi sono finiti.');
      } });
    avviaMondo({ passo: M.passo.bind(M), togli: M.togli, mira: M, get tana() { return tana; },
      stato: () => ({ testo: allarme > .55 ? '⚠ Ha alzato la testa: fermati' : dist(qui(), tana) > 30 ? 'Segui le tracce' : 'È qui vicino: vai piano', sotto: `WASD per muoverti, Maiusc piano · frecce o trascina per mirare · spazio per tirare · dardi ${M.dardi} · allerta ${'▮'.repeat(Math.min(5, Math.round(allarme * 5))).padEnd(5, '▯')}`, allarme: allarme > .55 }) });
  }

  /* ---------- nel riquadro ---------- */
  function apriRiquadro(d, corpo, voci, tasto) {
    riquadro = { tasto, giro: 0 };
    U.pannello({ titolo: d.titolo, sotto: d.nota || '', corpo, classe: 'g-prova', indietro: () => annulla(), voci: [...voci, { testo: 'Lascia stare', fa: () => annulla() }] });
  }

  function ritmo(d, esito) {
    const n = d.colpi || 10, servono = d.servono || Math.ceil(n * .7), passo = d.intervallo || .95, fin = d.finestra || .17;
    const note = []; let t = 2; for (let i = 0; i < n; i++) { note.push({ t, fatto: 0 }); t += passo * (d.figura || [1, 1, 1, .5, 1.5])[i % (d.figura || [1, 1, 1, .5, 1.5]).length]; }
    const tela = el('canvas', { class: 'g-ritmo', width: '640', height: '110', 'aria-label': 'I colpi scorrono verso il segno' }), conto = el('p', { class: 'g-conto', 'aria-live': 'polite' }, `Batti quando il colpo è nel segno. Ne servono ${servono} su ${n}.`);
    let zero = null, buoni = 0, suono = null; try { suono = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* si gioca anche senza suono */ }
    const tocco = f => { if (!suono) return; const o = suono.createOscillator(), v = suono.createGain(); o.frequency.value = f; v.gain.setValueAtTime(.18, suono.currentTime); v.gain.exponentialRampToValueAtTime(.001, suono.currentTime + .14); o.connect(v).connect(suono.destination); o.start(); o.stop(suono.currentTime + .15); };
    const batti = () => { if (zero === null) return; const ora = (performance.now() - zero) / 1000, c = note.find(x => !x.fatto && Math.abs(x.t - ora) <= fin); if (c) { c.fatto = 1; buoni++; tocco(660); conto.textContent = `A segno: ${buoni} (ne servono ${servono})`; } else { tocco(150); conto.textContent = `Fuori tempo. A segno: ${buoni}`; } };
    const bottone = el('button', { class: 'g-batti', onpointerdown: null }, `${d.verbo || 'Batti'} (spazio)`); bottone.addEventListener('pointerdown', e => { e.preventDefault(); batti(); }); bottone.onclick = e => { if (!e.detail) batti(); }; /* da tastiera passa dal tasto */
    apriRiquadro(d, [conto, tela, bottone], [], e => { if (!['Space', 'Enter', 'KeyF', 'KeyJ'].includes(e.code)) return false; if (e.code === 'Enter' && document.activeElement && document.activeElement.textContent === 'Lascia stare') return false; if (!e.repeat) batti(); return true; });
    bottone.focus();
    const g = tela.getContext('2d'), mio = riquadro;
    const giro = ora => {
      if (riquadro !== mio) return; if (zero === null) zero = ora; const s = (ora - zero) / 1000;
      g.clearRect(0, 0, 640, 110); g.fillStyle = '#1a2440'; g.fillRect(0, 30, 640, 50); g.fillStyle = '#ffd66b55'; g.fillRect(100 - fin * 180, 24, fin * 360, 62); g.fillStyle = '#ffd66b'; g.fillRect(98, 18, 4, 74);
      for (const c of note) { const x = 100 + (c.t - s) * 180; if (x < -20 || x > 660) continue; g.beginPath(); g.arc(x, 55, 15, 0, 7); g.fillStyle = c.fatto ? '#8fd07a' : c.t < s - fin ? '#8a5048' : '#eef'; g.fill(); }
      if (s > note[n - 1].t + 1) { if (suono) suono.close(); riquadro = null; U.chiudiPannello(); return esito(buoni >= servono, `A segno ${buoni} su ${n}.`); }
      mio.giro = requestAnimationFrame(giro);
    };
    mio.giro = requestAnimationFrame(giro);
  }

  /* una lista di voci da accendere e spegnere, anche con i tasti 1-9 */
  function scelte(voci, scritta, cambia) {
    const bottoni = voci.map((v, i) => el('button', { class: 'g-riga', 'aria-pressed': 'false', onclick: () => cambia(i) }, el('kbd', {}, String(i + 1)), el('span', {}, scritta(v, i))));
    const lista = el('div', { class: 'g-righe' }, ...bottoni);
    const tasto = e => { const k = +e.key - 1; if (k >= 0 && k < voci.length) { cambia(k); bottoni[k].focus(); return true; } return false; };
    return { lista, bottoni, tasto };
  }

  function conti(d, esito) {
    const sbagliate = d.righe.filter(r => !r[1]).length, segnate = new Set();
    const s = scelte(d.righe, r => r[0], i => { segnate.has(i) ? segnate.delete(i) : segnate.add(i); s.bottoni[i].setAttribute('aria-pressed', segnate.has(i)); });
    apriRiquadro(d, [el('p', {}, d.regola || ''), el('p', { class: 'g-conto' }, `Segna le ${sbagliate} righe che non tornano (tasti 1-${d.righe.length}).`), s.lista],
      [{ testo: 'Ho controllato', fa: () => { const giuste = [...segnate].filter(i => !d.righe[i][1]).length; riquadro = null; U.chiudiPannello(); esito(giuste === sbagliate && segnate.size === sbagliate, `Trovate ${giuste} righe sbagliate su ${sbagliate}${segnate.size > giuste ? ', e segnata qualcuna che era giusta' : ''}.`); } }], s.tasto);
  }

  function composizione(d, esito) { return d.modo === 'tarsia' ? tarsia(d, esito) : carro(d, esito); }

  function carro(d, esito) {
    const su = new Set(), conto = el('p', { class: 'g-conto', 'aria-live': 'polite' });
    const somma = k => [...su].reduce((a, i) => a + d.pezzi[i][k], 0), aggiorna = () => { conto.textContent = `Peso ${somma('peso')} di ${d.portata} · ${d.unita || 'valore'} ${somma('vale')}, ne servono ${d.almeno}${somma('peso') > d.portata ? ' · TROPPO PESANTE' : ''}`; conto.classList.toggle('no', somma('peso') > d.portata); };
    const s = scelte(d.pezzi, p => `${p.nome} — peso ${p.peso}, ${d.unita || 'valore'} ${p.vale}`, i => { su.has(i) ? su.delete(i) : su.add(i); s.bottoni[i].setAttribute('aria-pressed', su.has(i)); aggiorna(); });
    aggiorna();
    apriRiquadro(d, [el('p', {}, d.regola || ''), conto, s.lista], [{ testo: d.parti || 'Parti', fa: () => { const pesa = somma('peso'), vale = somma('vale'); riquadro = null; U.chiudiPannello(); esito(pesa <= d.portata && vale >= d.almeno, pesa > d.portata ? 'L’asse ha ceduto: troppo peso.' : 'Il carico non basta.'); } }], s.tasto);
  }

  let posati = null; /* quello che hai già steso resta, se riprovi */
  function tarsia(d, esito) {
    const nomi = Object.keys(LEGNI), sigla = { C: 'chiaro', M: 'medio', S: 'scuro' }, W = TARSIA[0].length, H = TARSIA.length, U_ = 20, NS = 'http://www.w3.org/2000/svg';
    const voluto = TARSIA.join('').split('').map(c => sigla[c] || null), scorta = {}; for (const k of voluto) if (k) scorta[k] = (scorta[k] || 0) + 1;
    const messi = posati || (posati = voluto.map(() => null));
    const foglio = (classe, nome) => { const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W * U_} ${H * U_}`); svg.setAttribute('class', classe); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', nome); return svg; };
    const forma = (svg, tipo, attr) => { const o = document.createElementNS(NS, tipo); for (const k in attr) o.setAttribute(k, attr[k]); svg.append(o); return o; };
    const casella = (svg, i, attr) => forma(svg, 'rect', { x: (i % W) * U_, y: Math.floor(i / W) * U_, width: U_, height: U_, ...attr });
    const modello = foglio('g-tarsia', 'Il modello da copiare: una brocca'), banco = foglio('g-tarsia g-banco', 'Il tuo banco');
    voluto.forEach((k, i) => casella(modello, i, { fill: k ? LEGNI[k][1] : '#efe8d6', stroke: k ? '#00000055' : '#0000001c', 'stroke-width': 1 }));
    const tasselli = voluto.map((k, i) => casella(banco, i, { fill: '#efe8d6', stroke: k ? '#7a6a52' : '#0000001c', 'stroke-width': 1, 'data-i': i }));
    const cursore = forma(banco, 'rect', { width: U_ - 3, height: U_ - 3, fill: 'none', stroke: '#c0392b', 'stroke-width': 3, 'pointer-events': 'none' });
    let legno = nomi[0], qui_ = voluto.findIndex(Boolean), giu = false;
    const conto = el('p', { class: 'g-conto', 'aria-live': 'polite' }), rimasti = k => scorta[k] - messi.filter(m => m === k).length;
    const scelta = [...nomi.map(k => [k, LEGNI[k]]), [null, ['togli', '']]].map(([k, l], n) => { const b = el('button', { class: 'g-legno' }); b.onclick = () => { legno = k; aggiorna(); }; return { k, l, b, n }; });
    function stendi(i) { if (!voluto[i]) return; qui_ = i; if (legno && messi[i] !== legno && rimasti(legno) <= 0) { aggiorna(); return; } messi[i] = legno; aggiorna(); }
    function aggiorna() {
      for (const q of scelta) { q.b.textContent = ''; q.b.append(el('kbd', {}, String(q.k ? q.n + 1 : 0)), ` ${q.k ? `${q.l[0]} · ${q.k} (${rimasti(q.k)})` : 'togli'}`); q.b.setAttribute('aria-pressed', legno === q.k); if (q.k) q.b.style.borderBottom = `6px solid ${q.l[1]}`; }
      messi.forEach((m, i) => tasselli[i].setAttribute('fill', m ? LEGNI[m][1] : '#efe8d6'));
      cursore.setAttribute('x', (qui_ % W) * U_ + 1.5); cursore.setAttribute('y', Math.floor(qui_ / W) * U_ + 1.5);
      const vuote = voluto.filter((k, i) => k && !messi[i]).length; conto.textContent = vuote ? `Caselle ancora da coprire: ${vuote}` : 'La brocca è tutta coperta: controlla e mostra.';
    }
    /* col topo o col dito: si preme e si trascina */
    const sotto_ = e => { const q = document.elementFromPoint(e.clientX, e.clientY); if (q && banco.contains(q) && q.dataset.i !== undefined) stendi(+q.dataset.i); };
    banco.style.touchAction = 'none'; banco.addEventListener('pointerdown', e => { e.preventDefault(); giu = true; sotto_(e); }); banco.addEventListener('pointermove', e => { if (giu && e.buttons) sotto_(e); }); banco.addEventListener('pointerup', () => { giu = false; });
    const tasto = e => {
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (n >= 0) { legno = nomi[n]; aggiorna(); return true; }
      if (e.code === 'Digit0' || e.code === 'Backspace') { legno = null; if (e.code === 'Backspace') stendi(qui_); else aggiorna(); return true; }
      const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (v) { const x = (qui_ % W + v[0] + W) % W, y = (Math.floor(qui_ / W) + v[1] + H) % H; qui_ = y * W + x; aggiorna(); return true; }
      if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter' && !(document.activeElement && document.activeElement.tagName === 'BUTTON')) { stendi(qui_); return true; }
      return false; };
    aggiorna();
    const figura = (titolo, svg) => el('figure', {}, el('figcaption', {}, titolo), svg);
    apriRiquadro(d, [el('p', {}, d.regola || 'Copia la brocca: scegli un legno (1, 2, 3) e stendilo cliccando o trascinando; da tastiera, frecce e spazio.'),
      el('div', { class: 'g-tarsie' }, figura('Modello: una brocca', modello), figura('Il tuo banco', banco)), el('div', { class: 'g-legni' }, ...scelta.map(q => q.b)), conto],
      [{ testo: 'Mostra la tarsia', fa: () => { const tot = voluto.filter(Boolean).length, giusti = voluto.filter((k, i) => k && messi[i] === k).length; riquadro = null; U.chiudiPannello(); if (giusti === tot) posati = null; esito(giusti === tot, `Caselle col legno giusto: ${giusti} su ${tot}.`); } }], tasto);
  }

  return {
    apri, annulla, allestisci,
    get inCorso() { return !!mondo; }, get aperta() { return !!riquadro; }, get mira() { return !!mondo && !!mondo.mira; }, get mondo() { return mondo; },
    /* un tasto mentre è aperto il riquadro di una prova: true = lo ha usato */
    tasto: e => mondo && mondo.mira ? mondo.mira.tasto(e) : !!riquadro && !!riquadro.tasto && riquadro.tasto(e),
    /* a ogni fotogramma; libero = nessun menu o dialogo davanti (altrimenti il tempo si ferma) */
    ciclo(dt, libero) {
      if (!mondo) return null; hud.hidden = !libero; if (!libero) return null;
      const g = qui(); if (dist(g, mondo.prima) > 60) { annulla(); U.avviso('Attività interrotta'); return null; } /* un viaggio non vale */
      mondo.prima = g; mondo.t += dt; const m = mondo; m.passo(dt); if (mondo !== m) return null;
      const s = m.stato(); if (riga.textContent !== s.testo) riga.textContent = s.testo; if (sotto.textContent !== s.sotto) sotto.textContent = s.sotto; hud.classList.toggle('allarme', !!s.allarme);
      return s;
    }
  };
}
radice.Attivita = { TIPI, crea, controlla, caricabile };
})(typeof window === 'undefined' ? globalThis : window);
