/* La notte del fuoco a Biscina, 1217: testi e scena; le regole stanno in biscina_campo.js, porta e passaggio buio sono quelli
   delle altre spedizioni (spedizione.js), la veduta è quella della sortita.
   Documentato: la guerra fra Gubbio e Perugia del 1216-17 e il lodo del 1217 con cui Gubbio rinuncia ai castelli di confine
   (S. Tiberini, «Gualdo Tadino dal XII al XIV secolo»); Biscina, dei conti di Coccorano, riconosce Perugia nel 1258.
   Inventato: l'assalto e tutto quello che vi succede. Non abbiamo trovato notizia di un attacco a Biscina in quegli anni. */
(function () {
'use strict';

function scenaNotte({ T3, C, gruppo, campo, quota, scena }) {
  const col = c => new T3.Color(c).convertSRGBToLinear(), mat = c => new T3.MeshLambertMaterial({ color: col(c) }), luce = c => new T3.MeshBasicMaterial({ color: col(c) });
  const geos = [], tieni = g => (geos.push(g), g);
  const metti = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); p.add(o); return o; };
  const posto = (x, y, h = 0) => { const g = new T3.Group(); g.position.set(x, quota(x, y) + h, -y); gruppo.add(g); return g; };
  const LEGNO = mat('#6b4a2a'), RAMI = mat('#7d5c34'), CORDA = mat('#b59a66'), FERRO = mat('#4a4844'), ACQUA = mat('#3f6470'), FIAMMA = luce('#ffae3a'), CUORE = luce('#ffe39a'), SEGNO = luce('#ffd66b');

  /* una fascina: rami storti legati due volte; un'unica geometria, ripetuta */
  const fascina = tieni((() => { const pezzi = []; let s = 3; const caso = () => (s = s * 16807 % 2147483647) / 2147483647 - .5;
    for (let i = 0; i < 22; i++) { const g = new T3.CylinderGeometry(.018, .028, 1 + caso() * .35, 5); g.rotateZ(Math.PI / 2 + caso() * .16); g.rotateY(caso() * .16); g.translate(caso() * .12, caso() * .26, caso() * .26); pezzi.push(g.toNonIndexed()); g.dispose(); }
    const out = new T3.BufferGeometry(); for (const [n, k] of [['position', 3], ['normal', 3]]) { const a = new Float32Array(pezzi.reduce((t, g) => t + g.attributes[n].array.length, 0)); let i = 0; for (const g of pezzi) { a.set(g.attributes[n].array, i); i += g.attributes[n].array.length; } out.setAttribute(n, new T3.BufferAttribute(a, k)); }
    pezzi.forEach(g => g.dispose()); return out; })());
  const legaccio = tieni(new T3.TorusGeometry(.17, .022, 5, 12)); legaccio.rotateY(Math.PI / 2);
  const N = 90, rami = new T3.InstancedMesh(fascina, RAMI, N), lacci = new T3.InstancedMesh(legaccio, CORDA, N * 2); rami.frustumCulled = lacci.frustumCulled = false; gruppo.add(rami, lacci);
  const o = new T3.Object3D(), d = new T3.Object3D(); let n = 0;
  const posa = (x, y, h, giro, scala = 1) => { if (n >= N) return; o.position.set(x, quota(x, y) + h, -y); o.rotation.set(0, giro, 0); o.scale.setScalar(scala); o.updateMatrix(); rami.setMatrixAt(n, o.matrix);
    [-.24, .24].forEach((k, i) => { d.position.set(k, 0, 0); d.updateMatrix(); lacci.setMatrixAt(n * 2 + i, d.matrix.premultiply(o.matrix)); }); n++; };
  const G0 = Math.atan2(campo.lato[1], campo.lato[0]); /* l'asse x lungo il muro */
  const pila = i => { const piano = i < 6 ? 0 : i < 11 ? 1 : 2, k = i - [0, 6, 11][piano], in_ = piano === 0 ? [k % 3 - 1, k < 3 ? .25 : -.2] : piano === 1 ? [k % 3 - 1 + (k > 2 ? .5 : 0), k < 3 ? .15 : -.15] : [(k - 1) * .8, 0];
    const p = campo.qui(1.05 + in_[1], in_[0] * .85); return [p.x, p.y, .16 + piano * .28, G0 + Math.sin(i * 7.3) * .35]; };
  const mucchi = campo.fonti.flatMap((f, j) => Array.from({ length: 9 }, (_, i) => { const p = { x: f.x + (i % 3 - 1) * 1.1, y: f.y + (i % 2) * .5 }; return [p.x, p.y, .16 + Math.floor(i / 3) * .26, G0 + Math.sin(i * 5 + j) * .4]; }));

  /* le botti dell'acqua, ai due lati della porta */
  const doga = tieni(new T3.CylinderGeometry(.46, .4, .95, 16, 1, true)), pelo = tieni(new T3.CircleGeometry(.44, 16)), cerchio = tieni(new T3.TorusGeometry(.45, .025, 6, 20)); pelo.rotateX(-Math.PI / 2); cerchio.rotateX(Math.PI / 2);
  const secchiello = tieni(new T3.CylinderGeometry(.16, .13, .28, 12, 1, true)), manico = tieni(new T3.TorusGeometry(.16, .012, 5, 14, Math.PI));
  const BOTTE = mat('#7a5630'); BOTTE.side = T3.DoubleSide;
  const secchio = p => { const g = new T3.Group(); metti(g, secchiello, BOTTE, 0, 0, 0); const a = metti(g, pelo, ACQUA, 0, .1, 0); a.scale.setScalar(.34); metti(g, manico, FERRO, 0, .14, 0); p.add(g); return g; };
  for (const b of campo.botti) { const g = posto(b.x, b.y); metti(g, doga, BOTTE, 0, .48, 0); metti(g, pelo, ACQUA, 0, .88, 0); for (const y of [.14, .5, .86]) metti(g, cerchio, FERRO, 0, y, 0).scale.setScalar(y === .14 ? .91 : y === .5 ? .97 : 1.01); secchio(g).position.set(.62, .15, .2); }
  const inMano = secchio(gruppo); inMano.visible = false;

  /* fiamme come quelle della taverna: lingue di luce morbida che ondeggiano, sempre rivolte a chi guarda */
  const bagliore = (dentro_, fuori) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 40, 2, 32, 34, 30);
    q.addColorStop(0, dentro_); q.addColorStop(.5, fuori); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; return t; };
  const mappe = [bagliore('rgba(255,244,190,1)', 'rgba(255,135,30,.85)'), bagliore('rgba(255,170,60,.9)', 'rgba(200,50,10,.55)'), bagliore('rgba(255,160,70,.32)', 'rgba(255,110,30,.12)')];
  const materie = mappe.map(map => new T3.SpriteMaterial({ map, blending: T3.AdditiveBlending, depthWrite: false, transparent: true, fog: false })), fiamme = [];
  const fiamma = (p, tipo, x, y, z, l, h) => { const q = new T3.Sprite(materie[tipo]); q.center.set(.5, tipo === 2 ? .5 : .14); q.position.set(x, y, z); q.scale.set(l, h, 1); q.userData = { l, h, f: fiamme.length * 1.7 }; p.add(q); fiamme.push(q); return q; };
  /* torce: un bastone col capo di stoppa, la fiamma e il suo alone */
  const bastone = tieni(new T3.CylinderGeometry(.025, .032, .8, 8)), stoppa = tieni(new T3.CylinderGeometry(.055, .04, .14, 8)), PECE = mat('#2a1b10');
  const torcia = p => { const g = new T3.Group(); metti(g, bastone, LEGNO); metti(g, stoppa, PECE, 0, .44, 0); fiamma(g, 0, 0, .48, 0, .34, .6); fiamma(g, 1, 0, .46, 0, .5, .82); fiamma(g, 2, 0, .66, 0, 1.9, 1.9); p.add(g); return g; };
  const lumi = [], lume = (x, y, h, forza, raggio) => { const l = new T3.PointLight('#ff9238', forza, raggio, 1.6); l.position.set(x, quota(x, y) + h, -y); l.userData.f = forza; gruppo.add(l); lumi.push(l); return l; };
  /* due ai lati della porta, due su pali alla bocca del varco */
  for (const l of [-2.6, 2.6]) { const p = campo.qui(.45, l); torcia(posto(p.x, p.y, 2.5)); const q = campo.qui(1.1, l); lume(q.x, q.y, 2.9, .75, 13); }
  const palo = tieni(new T3.CylinderGeometry(.06, .08, 2.3, 8));
  for (const [a, l] of [[10.6, -9.5], [14.8, -4.6]]) { const p = campo.qui(a, l), g = posto(p.x, p.y); metti(g, palo, LEGNO, 0, 1.15, 0); torcia(g).position.y = 2.6; lume(p.x, p.y, 3, .85, 14); }
  const portate = [0, 1, 2, 3, 4, 5].map(() => torcia(gruppo));
  const vaganti = [0, 1].map(() => { const l = new T3.PointLight('#ff9238', 0, 12, 1.6); gruppo.add(l); return l; }); /* la luce delle torce che si avvicinano */
  /* il fuoco della catasta, e la sua luce sulla porta */
  const rogo = [];
  for (let i = 0; i < 26; i++) { const p = campo.qui(1.05 + Math.sin(i * 4.1) * .4, ((i % 13) / 12 - .5) * 2.4 + Math.sin(i * 7) * .15), q = fiamma(gruppo, i % 3 ? 1 : 0, p.x, quota(p.x, p.y) + .25 + (i > 12 ? .35 : 0), -p.y, .7, 1.2); q.userData.rogo = i; rogo.push(q); }
  const fp = campo.qui(1.1, 0), alone = fiamma(gruppo, 2, fp.x, quota(fp.x, fp.y) + 1.3, -fp.y, 6, 5), braci = campo.qui(2.4, 0);
  const lumeFuoco = lume(braci.x, braci.y, 1.6, 0, 30), lumeAlto = lume(braci.x, braci.y, 3.6, 0, 20);
  /* la luna, bassa, e poche stelle: stanno attorno a chi guarda */
  const volta = new T3.Group(); gruppo.add(volta);
  const disco = new T3.Mesh(tieni(new T3.SphereGeometry(11, 20, 14)), new T3.MeshBasicMaterial({ color: col('#e8eefc'), fog: false })); disco.position.set(-330, 130, 560); volta.add(disco);
  { const n = 420, a = new Float32Array(n * 3); let s = 9; const caso = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const t = caso() * Math.PI * 2, e = .12 + caso() * 1.3; a.set([Math.cos(t) * Math.cos(e) * 700, Math.sin(e) * 700, Math.sin(t) * Math.cos(e) * 700], i * 3); }
    const g = tieni(new T3.BufferGeometry()); g.setAttribute('position', new T3.BufferAttribute(a, 3)); volta.add(new T3.Points(g, new T3.PointsMaterial({ color: col('#cfd8f0'), size: 1.6, sizeAttenuation: false, fog: false, transparent: true }))); }

  /* la freccia sopra la cosa che serve adesso */
  const freccia = tieni(new T3.ConeGeometry(.2, .42, 4)); freccia.rotateX(Math.PI);
  const frecce = [0, 1].map(() => { const m = metti(gruppo, freccia, SEGNO); m.visible = false; return m; });

  /* la notte, e l'alba negli ultimi quaranta secondi. Si spegne la volta di giorno della città (una sfera grande) e resta il fondo:
     il fondo è un colore di schermo, la foschia uno di luce (lineare). Uscendo torna tutto com'era */
  const luci = new Map(), sfondo = C.scena.background, nebbia = C.scena.fog, cielo = new T3.Color(), foschia = new T3.Fog(col('#0b1024'), 45, 380), prima = C.scena.onBeforeRender;
  const giorno = C.scena.children.filter(q => q.isMesh && q.geometry.parameters && q.geometry.parameters.radius > 10000), eraVisibile = giorno.map(q => q.visible);
  const NOTTE = new T3.Color('#0b1024'), ALBA = new T3.Color('#c99878'), LUNA = col('#7f9be0');
  const chiaro = () => campo.fase === 'rotta' ? 1 : Math.max(0, 1 - campo.allAlba / 40);
  C.scena.onBeforeRender = function (...a) { const k = chiaro();
    for (const q of C.scena.children) if (q.isLight) { if (!luci.has(q)) luci.set(q, [q.intensity, q.color.clone()]); const [i, c] = luci.get(q); q.intensity = i * ((q.isDirectionalLight ? .11 : .13) + .65 * k); q.color.copy(c).lerp(LUNA, .85 * (1 - k)); }
    giorno.forEach(q => { q.visible = false; }); cielo.copy(NOTTE).lerp(ALBA, k); foschia.color.copy(cielo).convertSRGBToLinear(); C.scena.background = cielo; C.scena.fog = foschia; volta.visible = k < .6; prima.apply(this, a); };

  let t = 0;
  return { passo(dt) {
    t += dt; n = 0;
    for (const m of mucchi) posa(...m);
    for (let i = 0; i < campo.fascine; i++) posa(...pila(i));
    let q = 0;
    for (const u of campo.uomini) if (u.lato === 1 && u.stato !== 'caduto' && u.stato !== 'fugge') {
      if (u.portatore && u.carico) posa(u.x - Math.sin(u.verso) * .1, u.y - Math.cos(u.verso) * .1, 1.74, -u.verso, .68);
      if (u.torcia && q < portate.length) { const g = portate[q++]; g.visible = true; g.position.set(u.x + Math.cos(u.verso) * .34, quota(u.x, u.y) + 1.55, -(u.y - Math.sin(u.verso) * .34)); } }
    for (; q < portate.length; q++) portate[q].visible = false;
    rami.count = n; lacci.count = n * 2; rami.instanceMatrix.needsUpdate = lacci.instanceMatrix.needsUpdate = true;
    for (const f of fiamme) { const d = f.userData, k = Math.sin(t * 14 + d.f * 3) * .14 + Math.sin(t * 32 + d.f) * .1; f.scale.set(d.l * (1 - k * .4), d.h * (1 + k), 1); }
    const forte = campo.fuoco * (.55 + Math.min(campo.fascine, 10) * .075);
    rogo.forEach((f, i) => { f.visible = campo.fuoco > 0 && i < 10 + campo.fascine * 2; if (f.visible) { const k = .5 + forte; f.scale.x *= k; f.scale.y *= k * (i % 4 ? 1 : 1.5); } });
    alone.visible = campo.fuoco > 0;
    const trema = 1 + .09 * Math.sin(t * 11) + .06 * Math.sin(t * 27);
    lumi.forEach((l, i) => { l.intensity = l.userData.f * (i % 2 ? trema : 2 - trema); });
    lumeFuoco.intensity = campo.fuoco ? (.8 + .8 * forte) * trema : 0; lumeAlto.intensity = campo.fuoco ? (.35 + .35 * forte) * (2 - trema) : 0;
    vaganti.forEach((l, i) => { const g = portate[i]; l.intensity = g.visible ? .9 * trema : 0; if (g.visible) l.position.set(g.position.x, g.position.y + .7, g.position.z); });
    { const P0 = campo.giocatore; volta.position.set(P0.x, quota(P0.x, P0.y), -P0.y); }
    const P = campo.giocatore, v = P.verso;
    inMano.visible = campo.secchio; if (campo.secchio) inMano.position.set(P.x + Math.sin(v) * .62 + Math.cos(v) * .3, quota(P.x, P.y) + 1.08, -(P.y + Math.cos(v) * .62 - Math.sin(v) * .3));
    const mete = campo.fase !== 'scontro' ? [] : campo.fuoco ? campo.secchio ? [campo.catasta] : campo.botti : campo.fascine >= 3 ? [campo.catasta] : [];
    frecce.forEach((f, i) => { const m = mete[i]; f.visible = !!m; if (m) f.position.set(m.x, quota(m.x, m.y) + 2 + .12 * Math.sin(t * 4), -m.y); });
    /* qui cavalieri non ce ne sono: si tolgono la loro riga e i loro comandi */
    for (const e of document.querySelectorAll('#as-ordini [data-g="cavalieri"], #as-ordini [data-o="3"]')) e.style.display = 'none';
  }, togli() { C.scena.onBeforeRender = prima; for (const [l, [i, c]] of luci) { l.intensity = i; l.color.copy(c); } giorno.forEach((q, i) => { q.visible = eraVisibile[i]; }); materie.forEach(m => m.dispose()); mappe.forEach(m => m.dispose()); C.scena.background = sfondo; C.scena.fog = nebbia; geos.forEach(g => g.dispose()); rami.dispose && rami.dispose(); lacci.dispose && lacci.dispose(); } };
}

window.Spedizioni.aggiungi('biscina', {
  voce: 'Biscina, 1217: la notte del fuoco (assalto inventato)', anno: 1217,
  titolo: 'Biscina, 1217: la notte del fuoco', via: 'Alla porta',
  presenta: 'Gubbio è in guerra con Perugia. A Biscina, il castello dei conti di Coccorano sopra il Chiascio, c’è una sola porta: di notte vengono ad ammucchiarvi contro le fascine, per bruciarla.<br><br>Con dieci fanti e quattro balestrieri tieni fino all’alba. Se la porta cede, il castello si arrende.<br><br><small><b>Documentato:</b> la guerra del 1216-17 e il lodo del 1217, con cui Gubbio rinuncia ai castelli sul confine con Perugia (S. Tiberini, «Gualdo Tadino dal XII al XIV secolo»). <b>Inventato:</b> l’assalto, il fuoco, gli uomini e tutta la notte: di un attacco a Biscina in quegli anni non abbiamo trovato notizia.</small>',
  comandi: '<b>W A S D</b> muoviti · <b>mouse</b> o <b>frecce ← →</b> per girarti<br><b>clic</b> o <b>J</b> colpisci · <b>clic destro</b>, <b>K</b> o spazio para<br><b>1 2</b> gruppo · <b>Q</b> tieni il varco · <b>E R</b> attacca · <b>Esc</b> pausa<br>Secchi e catasta: basta starci accanto.',
  arrivo: 'Vengono al buio, con le fascine sulle spalle. Da’ gli ordini.',
  aiuto: 'I fanti <b>in sortita</b> fermano i portatori, ma fuori prendono i quadrelli: poi richiamali (<b>Q</b>). La catasta spenta si disfa standole accanto. Se brucia, va’ a una <b>botte</b> e poi alla porta.',
  ordini: { fanti1: 'in sortita', balestrieri1: 'sui portatori' },
  obiettivo: c => c.esito ? (c.esito.vinta ? 'È l’alba: la porta ha retto' : c.esito.perche === 'porta' ? 'La porta è bruciata' : 'Sei caduto alla porta') : c.fase === 'rotta' ? 'È l’alba: se ne vanno!' : c.fuoco ? (c.secchio ? 'Porta il secchio alla porta' : 'La porta brucia: prendi l’acqua alle botti') : c.fascine >= 3 ? 'Disfa la catasta e ferma le torce' : `Tieni la porta fino all’alba · ${Math.ceil(c.allAlba)} s`,
  linea: c => `Porta: <b>${Math.ceil(c.porta_integrita)}%</b> · fascine contro la porta <b style="color:${c.fascine < 3 ? '#9be08a' : '#ffb347'}">${c.fascine}</b>${c.fuoco ? ' · <b style="color:#ff7a4a">brucia</b>' : ''} · alba tra ${Math.ceil(c.allAlba)} s`,
  cedono: 'Fa chiaro: lasciano le fascine e se ne vanno!',
  vinta: { titolo: 'La porta ha retto', testo: 'All’alba gli assalitori se ne vanno. La guerra però non si decide qui: nel 1217 Gubbio dovrà rinunciare ai castelli sul confine.' },
  persa: { titolo: 'Biscina si arrende', porta: 'La porta è bruciata e il castello ha aperto. La guerra va avanti.', caduto: 'Ti portano dentro ferito: la notte per te finisce qui.' },
  prepara(C) {
    const { porta, pianta, murato, az } = window.Spedizioni.geometria(C, 'biscina');
    /* i corpi in cui non si entra: tutte le parti del castello, non solo il primo */
    const solidi = C.monum.find(m => m.id === 'biscina').parti.filter(z => z.P && z.tipo !== 'cinta').map(z => z.P);
    const base = window.Spedizioni.scenaPorta({ porta, pianta, murato }, 4.8, C);
    return { ...this, campo: seme => window.Biscina.crea({ porta, pianta, solidi, seme }),
      scenario: x => { const a = base(x), b = scenaNotte(x); return { altezza: a.altezza, passo(dt) { a.passo(dt); b.passo(dt); }, togli() { b.togli(); a.togli(); } }; },
      veduta: { su: [porta.x, porta.y], dist: 130, az: (az + 28) % 360 } };
  }
});
})();
