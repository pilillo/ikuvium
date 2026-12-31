/* Le spedizioni ai castelli del contado: con licenza, e cavalieri assegnati. Qui gli episodi, i testi e la scena;
   le regole stanno in spedizione_campo.js, la veduta è quella della sortita (assedio_vista.js, assedio_sortita.js).
   Spedizioni.voci: per il menu; Spedizioni.apri(id, fine) avvia; fine(vinta) alla chiusura.
   STORIA: l'assedio di Vallingegno nel 1355 è documentato (Gubbio lo prende e vi mette un capitano); come andò non lo sappiamo.
   La difesa di Biscina ha i file suoi (biscina.js, biscina_campo.js) e usa porta e scena di qui. */
(function () {
'use strict';

/* la porta del castello: sul lato che guarda la città; "pianta" è il recinto in cui non si entra */
function geometria(C, id) {
  const o = C.monum.find(m => m.id === id), cinta = o.parti.find(z => z.tipo === 'cinta'), P = (cinta || o.parti[0]).P;
  const lati = P.map((a, i) => { const c = P[(i + 1) % P.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return { a, c, l, m: Math.hypot((a[0] + c[0]) / 2, (a[1] + c[1]) / 2) }; }).filter(q => q.l > 9);
  /* il verso di fuori: a destra del lato se il recinto gira in senso antiorario */
  const area = P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), k = cinta ? .5 : .4;
  for (const q of lati) { const e = [(q.c[0] - q.a[0]) / q.l, (q.c[1] - q.a[1]) / q.l], n = area > 0 ? [e[1], -e[0]] : [-e[1], e[0]], x = q.a[0] + e[0] * q.l * k, y = q.a[1] + e[1] * q.l * k;
    /* quanto è storto il terreno davanti: senza cinta la porta è un'ipotesi, e la si mette dove si può combattere */
    let su = -1e9, giu = 1e9; for (const a of [1, 10, 20, 30, 40, 50]) for (const l of [-14, 0, 14]) { const h = C.quota(x + n[0] * a + n[1] * l, y + n[1] * a - n[0] * l); su = Math.max(su, h); giu = Math.min(giu, h); }
    Object.assign(q, { e, n, storto: su - giu }); }
  const q = lati.sort(cinta ? (p, r) => p.m - r.m : (p, r) => p.storto - r.storto)[0], e = q.e, n = q.n;
  const porta = (!cinta && window.portaleCastello(o.parti, id)) || { x: q.a[0] + e[0] * q.l * k, y: q.a[1] + e[1] * q.l * k, nx: n[0], ny: n[1] };
  return { porta, pianta: P, murato: !!cinta, az: (Math.atan2(porta.nx, porta.ny) * 180 / Math.PI + 360) % 360 };
}

/* buca il castello davanti al vano (solo nella resa: chiudendo tornano i suoi materiali) */
function foraModello(T3, citta, porta) {
  porta.updateWorldMatrix(true, false);
  const locale = { value: new T3.Matrix4().copy(porta.matrixWorld).invert() }, fatti = new Map(), mesh = [], scatola = new T3.Box3(), misura = new T3.Vector3();
  const zona = new T3.Box3(new T3.Vector3(-1.5, -.3, -2.5), new T3.Vector3(1.5, 3.4, .6)).applyMatrix4(porta.matrixWorld);
  function copia(m0) {
    let m = fatti.get(m0); if (m) return m; m = m0.clone(); fatti.set(m0, m); const prima = m0.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { if (prima) prima.call(m, sh, r); sh.uniforms.uVano = locale;
      sh.vertexShader = 'uniform mat4 uVano;\nvarying vec3 vVano;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvVano = (uVano * modelMatrix * vec4(transformed, 1.)).xyz;');
      sh.fragmentShader = 'varying vec3 vVano;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\nif (abs(vVano.x) < 1.45 && vVano.z < .6 && vVano.z > -2.45 && vVano.y > -.3 && vVano.y < 2.75 + .55 * (1. - vVano.x * vVano.x / 2.1025)) discard;'); };
    m.customProgramCacheKey = () => 'vano' + m0.customProgramCacheKey(); return m;
  }
  /* i modelli arrivano anche dopo, o vengono rifatti: si ripassa ogni tanto */
  let t = 9; const o = { cura(dt) { if ((t += dt) < 1) return; t = 0; citta.scena.traverse(x => { if (!x.isMesh || x.isInstancedMesh || x.isSkinnedMesh || x.userData.vano || Array.isArray(x.material) || !x.material.isMeshLambertMaterial && !x.userData.glb) return;
        for (let q = x; q; q = q.parent) if (q === porta.parent) return;
        if (!x.geometry.boundingBox) x.geometry.computeBoundingBox(); x.updateWorldMatrix(true, false); if (!scatola.copy(x.geometry.boundingBox).applyMatrix4(x.matrixWorld).intersectsBox(zona)) return;
        const d = scatola.getSize(misura); if (Math.max(d.x, d.z) < 8 || Math.max(d.x, d.z) > 300) return;
        x.userData.vano = x.material; x.material = copia(x.material); mesh.push(x); }); },
    chiudi() { for (const x of mesh) { x.material = x.userData.vano; delete x.userData.vano; } fatti.forEach(m => m.dispose()); } };
  o.cura(0); return o;
}

/* porta, ariete, palvesi e uomini sulle mura */
function scenario(geo, altezza, citta) {
  return ({ T3, gruppo, campo, quota, mat, schiera, scena, colori }) => {
    const LEGNO = mat('#6b4a2a'), SCURO = mat('#3a2718'), ROSSO = mat('#8e2f22'), geos = [], O = window.Macchine.officina(T3, geos);
    const QUERCIA = '#6b4a2a', VECCHIO = '#4f3822', NERO = '#3a2718', CHIARO = '#8d6a42', FERRO = '#55524c', Q = Math.PI / 2;
    const scatola = (g, m, sx, sy, sz, x, y, z) => { const q = new T3.BoxGeometry(sx, sy, sz); geos.push(q); const o = new T3.Mesh(q, m); o.position.set(x, y, z); g.add(o); return o; };
    const posto = (g, x, y) => { g.position.set(x, quota(x, y), -y); const n = campo.avanti; g.rotation.y = Math.atan2(n[0], -n[1]); gruppo.add(g); return g; }; /* l'asse z del gruppo guarda fuori */
    /* la porta: due battenti di tavole con bandelle, borchie, cardini e anelli, che si scheggiano e cadono */
    const schegge = [];
    const porta = posto(new T3.Group(), campo.porta.x + campo.avanti[0] * .12, campo.porta.y + campo.avanti[1] * .12), ante = [-1, 1].map(s => { const a = new T3.Group(), B = O.banco(); a.position.x = s * 1.5;
      for (let i = 0; i < 6; i++) { const x = -s * (.125 + i * .25), alto = 3.19 + O.caso() * .03; B.cassa('legno', .238, alto, .12, x, alto / 2, 0, null, i % 2 ? QUERCIA : VECCHIO); }
      for (const y of [.35, 1.6, 2.85]) B.cassa('legno', 1.46, .2, .06, -s * .75, y, -.09, null, NERO); /* le traverse di dentro */
      B.cassa('legno', .12, 2.75, .05, -s * .75, 1.6, -.1, [0, 0, s * .5], NERO);
      for (const y of [.6, 1.7, 2.8]) { B.cassa('ferro', 1.3, .11, .024, -s * .65, y, .072, null, FERRO); B.cassa('ferro', .13, .13, .022, -s * 1.3, y, .072, [0, 0, Math.PI / 4], FERRO); B.cassa('ferro', .13, .04, .02, -s * 1.42, y, .07, null, FERRO);
        for (let x = .08; x < 1.3; x += .2) B.chiodo(-s * x, y, .09, undefined, 1.25);
        B.tondo('ferro', .038, .038, .26, 8, s * .02, y, .08, null, FERRO); B.tondo('ferro', .05, .05, .03, 8, s * .02, y - .15, .08, null, NERO); }
      for (const y of [.22, 1.15, 2.25, 3.05]) for (let i = 0; i < 6; i++) B.chiodo(-s * (.125 + i * .25), y, .068);
      B.cassa('ferro', 1.49, .14, .022, -s * .75, .08, .068, null, '#48453f');
      B.cassa('ferro', .12, .12, .02, -s * 1.34, 1.38, .072, [0, 0, Math.PI / 4], FERRO); B.anello('ferro', .085, .016, -s * 1.34, 1.28, .11, 0, '#6a665e', 0, 14); B.chiodo(-s * 1.34, 1.38, .09, undefined, 1.8);
      B.monta(a);
      /* lo scheggiato: tre ferite di legno vivo dove batte la trave, che si aprono via via */
      for (let n = 0; n < 3; n++) { const S = O.banco(), g = new T3.Group(), cx = -s * (1.36 - n * .24), cy = 1.08 + [0, .22, -.3][n];
        for (let i = 0; i < 4 + n; i++) { const l = .12 + O.caso() * .3; S.cassa('legno', .016 + O.caso() * .022, l, .018, cx + (O.caso() - .5) * .28, cy + (O.caso() - .5) * .3, .085 + O.caso() * .03, [(O.caso() - .5) * .5, 0, (O.caso() - .5) * .7], CHIARO); }
        S.cassa('legno', .05, .5 + n * .1, .01, cx, cy, .066, [0, 0, (n - 1) * .25], '#1c120a');
        S.monta(g); g.visible = false; a.add(g); schegge.push({ g, da: [.12, .3, .52][n] }); }
      porta.add(a); return a; });
    { const B = O.banco();
      for (const s of [-1, 1]) { B.cassa('legno', .24, 3.6, .3, s * 1.62, 1.8, 0, null, NERO); B.cassa('legno', .13, .9, .16, s * 1.3, 3.04, -.02, [0, 0, s * .75], NERO);
        for (const y of [.25, 1.2, 2.2, 3.1]) B.tondo('legno', .032, .032, .05, 7, s * 1.62, y, .17, [Q, 0, 0], VECCHIO); }
      B.cassa('legno', 3.62, .3, .34, 0, 3.45, 0, null, NERO); B.cassa('legno', 3.7, .08, .42, 0, 3.64, 0, null, VECCHIO);
      for (const x of [-1.62, -1.45, 1.45, 1.62]) B.chiodo(x, 3.45, .185, undefined, 1.7);
      B.monta(porta); }
    /* l'androne: dietro i battenti un vano buio con stipiti e arco di pietra. Il muro del modello lì viene bucato finché dura l'episodio.
       Nei castelli con la cinta il varco nel muro c'è già, e non serve. */
    const vano = geo.murato ? null : foraModello(T3, citta, porta);
    if (vano) { const B = O.banco(), PIETRA = '#a39886', arco = x => 2.75 + .55 * (1 - x * x / 2.1025);
      for (const s of [-1, 1]) { B.cassa('buio', .24, 3.7, .75, s * 1.57, 1.55, -.83, null, '#241c13'); B.cassa('buio', .24, 3.7, 1.35, s * 1.57, 1.55, -1.83, null, '#120d09');
        for (let i = 0; i < 6; i++) B.cassa('pietra', .28 + (i % 2) * .07, .47, .42, s * (1.55 + (i % 2) * .035), .23 + i * .48, -.3, null, PIETRA); }
      for (let i = 0; i < 9; i++) { const x = (i - 4) * .34; B.cassa('pietra', .345, .36, .42, x, arco(x) + .17, -.3, [0, 0, Math.atan(-1.1 * x / 2.1025)], i === 4 ? '#b3a794' : PIETRA); }
      B.cassa('buio', 3.4, .2, 2.1, 0, 3.62, -1.55, null, '#0e0a07');
      B.cassa('buio', 3.4, 4, .12, 0, 1.7, -2.5, null, '#070504');
      B.cassa('buio', 2.9, .3, 2.35, 0, -.13, -1.32, null, '#1d160f');
      B.monta(porta); }
    /* l'ariete (gioco/macchine.js, lo stesso della difesa del 1151) */
    const ariete = campo.ariete ? window.Macchine.ariete(T3, O) : null; if (ariete) gruppo.add(ariete.gruppo);
    for (const q of campo.tende) if (q.palvese) { const g = posto(new T3.Group(), q.x, q.y), a = scatola(g, ROSSO, .78, 1.35, .07, 0, .68, 0); a.rotation.x = .16; scatola(g, SCURO, .08, 1.35, .09, 0, .68, .02).rotation.x = .16; }
    /* la bertesca: un ballatoio di legno sporgente sopra la porta, da dove tirano (ipotesi) */
    const piano = quota(campo.porta.x, campo.porta.y) + altezza;
    if (campo.mura.length) { const g = posto(new T3.Group(), campo.porta.x, campo.porta.y), h = piano - quota(campo.porta.x, campo.porta.y), B = O.banco();
      /* il tavolato (il piano dei tiratori è a h), la trave a muro e quella di bordo */
      for (let x = -6.36; x <= 6.4; x += .265) B.cassa('legno', .25, .07, 1.33 + O.caso() * .06, x, h - .035, .68, null, VECCHIO);
      B.cassa('legno', 13.1, .18, .16, 0, h - .16, .06, null, NERO); B.cassa('legno', 13.1, .12, .13, 0, h - .13, 1.3, null, NERO);
      for (let x = -6.2; x <= 6.3; x += 1.55) { /* le mensole: trave sporgente, saettone e ceppo nel muro */
        B.cassa('legno', .18, .22, 1.42, x, h - .29, .69, null, QUERCIA); B.cassa('legno', .1, .13, .06, x, h - .29, 1.42, null, NERO);
        B.cassa('legno', .14, 1.25, .14, x, h - .85, .3, [.72, 0, 0], QUERCIA); B.cassa('legno', .24, .34, .2, x, h - 1.36, -.04, null, NERO);
        B.tondo('legno', .03, .03, .24, 7, x, h - .5, .72, [0, 0, Q], CHIARO);
        for (const s of [-1, 1]) B.chiodo(x + s * .095, h - .29, 1.25, [0, 0, -s * Q], 1.6);
        B.cassa('legno', .12, 1.1, .12, x, h + .55, 1.3, null, NERO); B.tondo('ferro', 0, .075, .09, 4, x, h + 1.14, 1.3, null, FERRO); }
      /* il parapetto: tavole in piedi, corrente chiodato sopra e sotto */
      for (let x = -6.3; x <= 6.33; x += .2) { const alto = .6 + O.caso() * .05; B.cassa('legno', .188, alto, .05, x, h + alto / 2, 1.335, null, O.caso() < .5 ? QUERCIA : VECCHIO);
        B.chiodo(x, h + .1, 1.37); B.chiodo(x, h + .52, 1.37); }
      for (const y of [.1, .52]) B.cassa('legno', 13, .07, .04, 0, h + y, 1.29, null, NERO);
      B.cassa('legno', 13.1, .1, .16, 0, h + .67, 1.33, null, NERO);
      B.monta(g); }
    /* il mercato del borgo non lavora sotto le armi: lo si toglie finché dura (torna da sé all'uscita) */
    let sgombero = 0; const sgombera = () => citta.borghi && citta.borghi.anno(null); sgombera();
    const uomini = campo.mura.map(m => { const f = schiera.nuovo({ ...colori[1], tipo: 'balestriere' }); scena.add(f.gruppo); return { m, f, mossa: m.mossa, t: 0 }; });
    let colpi = 0, scossa = 0, caduta = 0, aperto = 0;
    const o = { altezza, passo(dt) {
      if ((sgombero += dt) > 1) { sgombero = 0; sgombera(); }
      if (campo.colpiPorta !== colpi) { colpi = campo.colpiPorta; scossa = .35; }
      scossa = Math.max(0, scossa - dt); const k = 1 - campo.porta_integrita / 100;
      if (!campo.porta_integrita) caduta = Math.min(1, caduta + dt * 1.6);
      aperto += ((campo.uscita > 0 ? 1 : 0) - aperto) * Math.min(1, dt * 3.5); if (vano) vano.cura(dt);
      for (const q of schegge) q.g.visible = k > q.da;
      ante.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.y = s * (k > .55 ? (k - .55) * .5 : 0) + s * Math.max(caduta, aperto) * 1.25; a.rotation.z = -s * k * .04; a.position.z = -Math.sin(scossa * 40) * scossa * .12; });
      if (ariete) { const p = campo.qui(campo.ariete.a, 0), g = ariete.gruppo; g.position.set(p.x, quota(p.x, p.y), -p.y); g.rotation.y = porta.rotation.y;
        ariete.muovi(campo.ariete.colpo > 0 ? -Math.sin((.6 - campo.ariete.colpo) / .6 * Math.PI) * .9 : 0, campo.ariete.a - 27); g.visible = !caduta; }
      for (const q of uomini) { const m = q.m; if (m.mossa !== q.mossa) { q.mossa = m.mossa; q.t = 0; } q.t += dt;
        m.z = piano; const giu = m.giu > 0 && m.giu < 1e8; if (m.stato === 'tiro' && q.t > 1) m.stato = 'fermo';
        q.f.mostra({ ...m, t: q.t, vel: 0, montato: false, tipo: 'balestriere' }, dt); q.f.gruppo.scale.y = giu ? .52 : 1; }
    }, togli() { uomini.forEach(q => q.f.togli()); geos.forEach(g => g.dispose()); O.butta(); if (vano) vano.chiudi(); } };
    return o;
  };
}

const EPISODI = {
  assedio: {
    voce: 'Assedio di Vallingegno, 1355', anno: 1355, castello: 'vallingegno', tipo: 'assedio',
    titolo: 'Vallingegno ribelle, 1355', via: 'Al castello',
    presenta: 'Vallingegno si è ribellato. Il Comune manda ad assediarlo; a te toccano quattordici fanti con l’ariete, otto balestrieri e <b>sei cavalieri</b> di guardia.<br><br>Porta l’ariete sotto il tiro, sfonda e respingi chi esce.<br><br><small>L’assedio del 1355 è documentato. Uomini, ariete e sortita sono inventati: come andò non lo sappiamo. La porta e il ballatoio di legno sono ipotesi.</small>',
    arrivo: 'L’ariete è pronto. I fanti lo spingono finché hanno l’ordine «All’ariete».',
    aiuto: '<b>Fanti · All’ariete</b>: lo spingono; stai anche tu con loro. <b>Balestrieri · su balestr.</b>: escono dai palvesi e tirano sulle mura. Quando escono i ribelli, difendi l’ariete; i cavalieri caricano su lance non serrate.',
    ordini: { fanti0: 'All’ariete' },
    obiettivo: c => c.esito ? (c.esito.vinta ? 'Il castello si arrende' : 'L’assedio è respinto') : c.fase === 'rotta' ? 'Il castello si arrende' : c.porta_integrita <= 0 ? `Respingi la sortita · ${c.conta().loro.fante} ancora in piedi` : `${c.ariete.a > 2.3 ? `Porta l’ariete alla porta · ${Math.ceil(c.ariete.a - 2.2)} m` : 'L’ariete batte la porta'} · regge al ${Math.ceil(c.porta_integrita)}%`,
    linea: c => `Porta: <b>${Math.ceil(c.porta_integrita)}%</b> · ariete <b style="color:${c.ariete.spinto || c.ariete.a <= 2.3 ? '#9be08a' : '#ffb347'}">${c.porta_integrita <= 0 ? 'ha finito' : c.ariete.a <= 2.3 ? 'alla porta' : c.ariete.spinto ? 'avanza' : 'fermo: servono quattro uomini'}</b>`,
    cedono: 'Dentro depongono le armi: Vallingegno torna al Comune.',
    vinta: { titolo: 'Vallingegno è preso', testo: 'Il Comune vi lascia un presidio con un capitano: questo lo dicono le carte.' },
    persa: { titolo: 'L’assedio è respinto', ariete: 'Non restano uomini per l’ariete.', caduto: 'Sei caduto sotto le mura.', tempo: 'Si fa notte: si torna alle tende senza il castello.' }
  }
};

/* in campo aperto, a cavallo (cavallo_campo.js): niente castello né scena propria, solo le schiere nel piano */
EPISODI.scorreria = {
  voce: 'A cavallo: scontro nel piano (episodio inventato)', anno: 1381, tipo: 'campo',
  mischia: { centro: { x: -560, y: 90 }, verso: Math.atan2(-1, -.6), nostri: { fanti: 12, balestrieri: 4, cavalieri: 6 }, loro: { fante: 18, balestriere: 6, cavaliere: 5 } },
  titolo: 'Scontro nel piano', via: 'Monta a cavallo',
  presenta: 'Una compagnia di ventura guasta i campi sotto la città. Esci a cavallo, al comando di sei cavalieri, dodici fanti e quattro balestrieri.<br><br>Le loro lance di fronte fermano i cavalli: manda avanti i fanti, poi prendili di fianco.<br><br><small>Scontro, compagnia e numeri sono inventati: è una prova del combattimento a cavallo.</small>',
  comandi: '<b>W</b> al trotto, con <b>Maiusc</b> al galoppo · <b>S</b> indietro · il cavallo va dove guardi (<b>mouse</b> o <b>A D</b>)<br>al galoppo la lancia si abbassa da sé: punta il nemico · da fermo <b>clic</b> o <b>J</b> colpisce · <b>X</b> lancia o spada · <b>clic destro</b>, <b>K</b> o spazio para<br><b>1 2 3</b> gruppo · <b>Q</b> tieni (i cavalieri: con te) · <b>E R F</b> attacca · <b>G</b> carica · <b>Esc</b> pausa',
  arrivo: 'Eccoli, in ordine di battaglia. Da’ gli ordini.',
  aiuto: '<b>W</b> va al trotto, con <b>Maiusc</b> al galoppo; il cavallo va dove guardi (mouse o <b>A D</b>). Al galoppo la lancia si abbassa da sé e colpisce chi ti trovi davanti. Fanti: <b>1</b> poi <b>E</b>. I tuoi cavalieri ti seguono; <b>G</b> li lancia.',
  ordini: { cavalieri0: 'Con me' },
  obiettivo: c => c.esito ? (c.esito.vinta ? 'La compagnia è rotta' : 'Lo scontro è perduto') : c.fase === 'rotta' ? 'Fuggono!' : `Rompi la compagnia · restano ${c.conta().loro.fante + c.conta().loro.balestriere + c.conta().loro.cavaliere}`,
  linea: c => { const i = c.impegno(); return `${c.conta().loro.cavaliere} a cavallo · lance <b style="color:${i >= .35 ? '#9be08a' : '#ffb347'}">${i >= .35 ? 'impegnate' : 'serrate'}</b> (${Math.round(i * 100)}% nella mischia)`; },
  cedono: 'La compagnia si sbanda e fugge per i campi!',
  vinta: { titolo: 'La compagnia è rotta', testo: 'I campi sotto la città sono salvi, almeno per questa stagione.' },
  persa: { titolo: 'Lo scontro è perduto', caduto: 'Sei caduto nel piano.', uomini: 'Non ti restano uomini per continuare.', tempo: 'Si fa sera: la compagnia se ne va col bottino.' }
};

/* il convoglio del 1350: si vince se i carri entrano. L'assedio di Giacomo Gabrielli, durato un mese, è documentato [D]; il convoglio no */
EPISODI.convoglio = {
  voce: 'Il grano sotto assedio, 1350 (convoglio inventato)', anno: 1350, tipo: 'campo',
  mischia: { centro: { x: -462, y: 249 }, verso: Math.atan2(106, 53), durata: 300, nostri: { fanti: 12, balestrieri: 8, cavalieri: 7 }, loro: { fante: 0, balestriere: 0, cavaliere: 0 },
    convoglio: { carri: 4, da: -30, a: 75, passo: .8, servono: 2 },
    ondate: [{ quando: 8, fante: 7, a: 12, lato: -30, ai_carri: true, grido: 'Dai campi, a sinistra: vogliono i carri!' }, { quando: 45, fante: 9, balestriere: 4, a: 30, lato: 30, ai_carri: true, grido: 'Altri a destra, con le balestre!' },
      { quando: 80, cavaliere: 7, a: 52, lato: -24, grido: 'Cavalli davanti alla colonna!' }, { quando: 105, fante: 10, a: 55, lato: 22, ai_carri: true, grido: 'Sbarrano la strada!' }] },
  titolo: 'Il grano sotto assedio, 1350', via: 'Con i carri',
  presenta: 'Giovanni Gabrielli si è fatto signore, e suo cugino Giacomo stringe la città. Dentro il pane manca: quattro carri di grano aspettano nella piana, e devi portarli sotto le mura.<br><br>Ne devono arrivare <b>almeno due</b>. Coi nemici addosso i buoi si piantano.<br><br><small>L’assedio di un mese è documentato; il convoglio, gli uomini e lo scontro sono inventati.</small>',
  comandi: '<b>W</b> al trotto, con <b>Maiusc</b> al galoppo · <b>S</b> indietro · il cavallo va dove guardi (<b>mouse</b> o <b>A D</b>)<br>al galoppo la lancia si abbassa da sé: punta il nemico · da fermo <b>clic</b> o <b>J</b> colpisce · <b>X</b> lancia o spada · <b>clic destro</b>, <b>K</b> o spazio para<br><b>1 2 3</b> gruppo · <b>Q</b> scorta (i cavalieri: con te) · <b>E R F</b> attacca · <b>G</b> carica · <b>Esc</b> pausa',
  arrivo: 'I carri si muovono. Stai davanti e ai fianchi.',
  aiuto: 'Fanti e balestrieri in <b>scorta</b> (<b>Q</b>) camminano coi carri. Con i cavalieri va’ incontro a chi sbuca dai campi: un carro con nemici addosso si ferma e si perde.',
  ordini: { fanti0: 'Scorta', balestrieri0: 'Scorta', cavalieri0: 'Con me' },
  obiettivo: c => { const d = c.carri.filter(q => q.arrivato).length, v = c.carri.filter(q => q.vivo && !q.arrivato).length; return c.esito ? (c.esito.vinta ? 'Il grano è dentro' : 'Il convoglio è perduto') : `Porta i carri sotto le mura · dentro ${d}, in via ${v} (servono 2)`; },
  linea: c => c.carri.map((q, i) => q.arrivato ? '✓' : !q.vivo ? '✗' : `<b style="color:${q.fermo ? '#ffb347' : '#9be08a'}">carro ${i + 1}: ${Math.ceil(q.salute * 10)}%</b>`).join(' · '),
  cedono: '',
  vinta: { titolo: 'Il grano è dentro', testo: 'Stasera in città si fa il pane. L’assedio durò un mese: questo lo dicono le fonti, non come si mangiò.' },
  persa: { titolo: 'Il convoglio è perduto', carri: 'Troppi carri sono rimasti nei campi.', caduto: 'Sei caduto lungo la strada.', tempo: 'Si fa notte e i carri sono ancora fuori.' }
};

EPISODI.carbonana = Object.assign({}, EPISODI.assedio, {
  voce: 'Assedio di Carbonana, 1350', anno: 1350, castello: 'carbonana', titolo: 'Carbonana ribelle, 1350',
  presenta: 'Carbonana si è ribellata, con Camporeggiano, Cantiano e Pergola. Si va a prenderla: quattordici fanti con l’ariete, otto balestrieri e <b>sei cavalieri</b> di guardia.<br><br>Porta l’ariete sotto il tiro, sfonda e respingi chi esce.<br><br><small>La ribellione del 1350 è documentata. L’assedio è inventato: non sappiamo se ci fu, né come finì. La porta e il ballatoio di legno sono ipotesi.</small>',
  cedono: 'Dentro depongono le armi!',
  vinta: { titolo: 'Carbonana si arrende', testo: 'La porta è caduta e i ribelli hanno posato le armi. Se finì davvero così, le nostre fonti non lo dicono.' },
  persa: { titolo: 'L’assedio è respinto', ariete: 'Non restano uomini per l’ariete.', caduto: 'Sei caduto sotto la torre.', tempo: 'Si fa notte: si torna alle tende senza il castello.' }
});

/* i carri del convoglio: letto di assi, sponde a ritti, ruote a raggi cerchiate di ferro, timone e sacchi legati; davanti la bestia che tira.
   Il legno e la tela sono disegnati qui; le parti ferme di ogni materia fanno un pezzo solo, per non pesare */
function carreggio({ T3, campo, quota, schiera, scena }) {
  if (!campo.carri || !campo.carri.length) return { passo() {}, togli() {} };
  let seme = 11; const caso = (a, b) => a + (seme = seme * 16807 % 2147483647) / 2147483647 * (b - a);
  const tela_ = (fondo, disegna) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = fondo; x.fillRect(0, 0, 256, 256); disegna(x);
    const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; };
  const venature = x => { for (let i = 0; i < 260; i++) { x.strokeStyle = caso(0, 1) < .5 ? 'rgba(40,22,8,.35)' : 'rgba(215,170,115,.22)'; x.lineWidth = caso(.6, 2.4); const y = caso(0, 256), q = caso(0, 256), l = caso(40, 180);
      x.beginPath(); x.moveTo(q, y); x.bezierCurveTo(q + l * .3, y + caso(-4, 4), q + l * .6, y + caso(-4, 4), q + l, y + caso(-3, 3)); x.stroke(); }
    for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(45,24,10,.55)'; x.beginPath(); x.ellipse(caso(0, 256), caso(0, 256), caso(3, 9), caso(2, 4), 0, 0, 7); x.fill(); } };
  const ordito = x => { for (let i = 0; i < 256; i += 4) { x.fillStyle = 'rgba(95,72,38,.35)'; x.fillRect(i, 0, 1.6, 256); x.fillStyle = 'rgba(236,214,166,.3)'; x.fillRect(0, i, 256, 1.6); }
    for (let i = 0; i < 1600; i++) { x.fillStyle = caso(0, 1) < .5 ? 'rgba(80,58,28,.3)' : 'rgba(240,222,180,.3)'; x.fillRect(caso(0, 256), caso(0, 256), caso(1, 5), 1.4); } };
  const M = (mappa, extra) => new T3.MeshStandardMaterial({ map: mappa, roughness: .9, metalness: 0, ...extra });
  const LEGNO = M(tela_('#8a6238', venature)), SCURO = M(tela_('#59391f', venature)), SACCO = M(tela_('#b59c69', ordito)), CORDA = new T3.MeshStandardMaterial({ color: 0x4a3418, roughness: 1 }), FERRO = new T3.MeshStandardMaterial({ color: 0x55524e, roughness: .5, metalness: .55 });
  const geos = [], g_ = g => (geos.push(g), g), o_ = new T3.Object3D();
  /* più solidi in una geometria sola */
  function fondi(pezzi) { const P = [], N = [], U = [];
    for (const [geo, x, y, z, rx = 0, ry = 0, rz = 0] of pezzi) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); o_.position.set(x, y, z); o_.rotation.set(rx, ry, rz); o_.updateMatrix(); g.applyMatrix4(o_.matrix);
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); g.dispose(); geo.dispose(); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); return g_(g); }
  const asse = (l, h, p) => new T3.BoxGeometry(l, h, p), tondo = (r1, r2, h, n = 14) => new T3.CylinderGeometry(r1, r2, h, n);

  /* il cassone: assi del fondo una per una, due longheroni, sponde di due tavole tenute dai ritti, l'asse delle ruote e il timone col giogo */
  const chiaro = [], bruno = [], ferro = [];
  for (let i = 0; i < 7; i++) chiaro.push([asse(.176, .06, 2.42), (i - 3) * .184, .8 + caso(-.004, .004), 0]);
  for (const x of [-.46, .46]) bruno.push([asse(.11, .12, 2.5), x, .71, 0]);
  for (const x of [-.66, .66]) { for (const y of [.93, 1.13]) chiaro.push([asse(.05, .16, 2.36), x, y, 0]);
    for (const z of [-1.16, -.42, .42, 1.16]) { bruno.push([asse(.085, .56, .085), x + Math.sign(x) * .05, 1.02, z]); ferro.push([tondo(.014, .014, .03, 8), x + Math.sign(x) * .1, .93, z, 0, 0, Math.PI / 2], [tondo(.014, .014, .03, 8), x + Math.sign(x) * .1, 1.13, z, 0, 0, Math.PI / 2]); } }
  for (const z of [-1.2, 1.2]) for (const y of [.93, 1.13]) chiaro.push([asse(1.3, .16, .05), 0, y, z]);
  bruno.push([tondo(.06, .06, 1.62), 0, .55, .1, 0, 0, Math.PI / 2], [asse(.2, .14, .2), -.46, .63, .1], [asse(.2, .14, .2), .46, .63, .1]);
  bruno.push([tondo(.045, .06, 2.25, 10), 0, .72, -2.28, Math.PI / 2], [asse(1.15, .08, .1), 0, .74, -3.25]);
  for (const x of [-.45, -.15, .15, .45]) bruno.push([tondo(.022, .022, .24, 8), x, .65, -3.25]);
  for (const z of [-1.5, -3.18]) ferro.push([new T3.TorusGeometry(.065, .012, 8, 18), 0, .72, z]);
  const cassone = [[fondi(chiaro), LEGNO], [fondi(bruno), SCURO], [fondi(ferro), FERRO]];
  /* la ruota: quarti di legno torniti, cerchione di ferro, dodici raggi, mozzo sporgente; l'asse è x */
  const rl = [], rf = [], Y = Math.PI / 2;
  rl.push([new T3.TorusGeometry(.49, .05, 8, 40), 0, 0, 0, 0, Y], [tondo(.11, .11, .24, 18), 0, 0, 0, 0, 0, Y]);
  for (let i = 0; i < 12; i++) { const q = i / 12 * Math.PI * 2; rl.push([tondo(.022, .032, .4, 8), 0, Math.cos(q) * .28, Math.sin(q) * .28, q]); }
  rf.push([new T3.TorusGeometry(.545, .022, 6, 48), 0, 0, 0, 0, Y], [tondo(.045, .045, .3, 10), 0, 0, 0, 0, 0, Y]);
  for (const x of [-.09, .09]) rf.push([new T3.TorusGeometry(.112, .014, 6, 20), x, 0, 0, 0, Y]);
  const ruotaLegno = fondi(rl), ruotaFerro = fondi(rf);
  /* il sacco: pieno in basso, strozzato al collo, con la bocca che si apre sopra la legatura */
  const sacco = g_(new T3.LatheGeometry([[0, 0], [.17, .01], [.23, .07], [.245, .18], [.22, .3], [.15, .38], [.065, .43], [.06, .46], [.1, .52], [.075, .53], [0, .5]].map(q => new T3.Vector2(...q)), 22));
  { const p = sacco.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.atan2(z, x), k = 1 + .07 * Math.sin(q * 3 + y * 9) + .04 * Math.sin(q * 7 - y * 23); p.setXYZ(i, x * k, y, z * k); } sacco.computeVertexNormals(); }
  const legaccio = g_(new T3.TorusGeometry(.066, .014, 6, 16)); legaccio.rotateX(Math.PI / 2);

  const mesh = (geo, m, dove) => { const o = new T3.Mesh(geo, m); o.castShadow = o.receiveShadow = true; dove.add(o); return o; };
  const carri = campo.carri.map(c => { const g = new T3.Group(); for (const [geo, m] of cassone) mesh(geo, m, g);
    const ruote = [-.82, .82].map(x => { const r = new T3.Group(); r.position.set(x, .55, .1); mesh(ruotaLegno, SCURO, r); mesh(ruotaFerro, FERRO, r); g.add(r); return r; });
    const sacchi = [[-.36, .83, -.72], [.34, .83, -.66], [-.33, .83, -.04], [.36, .83, .06], [-.35, .83, .66], [.33, .83, .72], [0, 1.14, .1]].map(([x, y, z]) => { const q = new T3.Group(); mesh(sacco, SACCO, q); mesh(legaccio, CORDA, q).position.y = .445;
      q.position.set(x, y, z); q.rotation.set(caso(-.12, .12), caso(0, 6.3), caso(-.12, .12)); q.scale.set(caso(1.08, 1.22), caso(.92, 1.08), caso(1.08, 1.22)); g.add(q); return q; });
    scena.add(g); const bestia = schiera.nuovo({ tipo: 'destriero' }); scena.add(bestia.gruppo); return { c, g, ruote, sacchi, bestia }; });
  return { altezza: 0, passo(dt) { for (const q of carri) { const c = q.c, verso = Math.atan2(campo.avanti[0], campo.avanti[1]), va = !c.fermo && c.vivo && !c.arrivato ? .8 : 0;
        q.g.position.set(c.x, quota(c.x, c.y), -c.y); q.g.rotation.set(0, -verso, c.vivo ? 0 : .5);
        const bx = c.x + campo.avanti[0] * 3, by = c.y + campo.avanti[1] * 3; q.bestia.mostra({ x: bx, y: by, z: quota(bx, by), verso, vel: va, stato: 'fermo' }, dt); q.bestia.gruppo.visible = c.vivo;
        for (const r of q.ruote) r.rotation.x -= va * dt / .55; q.sacchi.forEach((s, i) => { s.visible = i < Math.ceil(c.salute * .7); }); } },
    togli() { for (const q of carri) { q.g.removeFromParent(); q.bestia.togli(); } geos.forEach(g => g.dispose()); for (const m of [LEGNO, SCURO, SACCO]) { m.map.dispose(); m.dispose(); } CORDA.dispose(); FERRO.dispose(); } };
}

async function apri(id, fine, storia) { /* storia = { anno }: l'episodio fa parte della partita */
  const e = EPISODI[id]; if (!e) return;
  if (e.apri) return e.apri(fine || (() => {}), storia); /* scene che non sono assedi (la taverna) */
  const sped = { ...e, ...storia, storia: !!storia, prepara(C) {
    if (e.prepara) return { ...e.prepara(C), storia: !!storia };
    if (e.tipo === 'campo') { const M = e.mischia; return { ...e, storia: !!storia, campo: seme => window.Cavallo.crea({ ...M, seme }), scenario: carreggio,
      veduta: { su: [M.centro.x, M.centro.y], dist: 90, az: (M.verso * 180 / Math.PI + 200) % 360 } }; }
    const geo = geometria(C, e.castello), altezza = geo.murato ? 5.6 : 4.8;
    return { ...e, storia: !!storia, campo: seme => { const c = window.Spedizione.crea({ tipo: e.tipo, porta: geo.porta, pianta: geo.pianta, seme }); c.pianta = geo.pianta; return c; }, scenario: scenario(geo, altezza, C),
      veduta: { su: [geo.porta.x, geo.porta.y], dist: 130, az: (geo.az + 28) % 360 } };
  } };
  await window.assedio.entra(fine || (() => {}), sped);
}
const perAnno = (a, b) => (a.anno || 0) - (b.anno || 0); /* nel menu in ordine di tempo */
const voci = Object.entries(EPISODI).map(([id, e]) => ({ id, testo: e.voce, anno: e.anno })).sort(perAnno);
/* altri episodi, da file loro (sanfabiano.js): con prepara(C) che dà campo, scenario e veduta */
window.Spedizioni = { voci, apri, geometria, scenaPorta: scenario, aggiungi(id, e) { EPISODI[id] = e; voci.push({ id, testo: e.voce, anno: e.anno }); voci.sort(perAnno); } };
})();
