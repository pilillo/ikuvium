/* Il finale, da spettatori: i tre Ceri del 1482 arrivano a Porta Sant’Ubaldo; passandola diventano quelli di oggi, con la città di oggi
   intorno, e salgono di corsa fino alla basilica.
   Documentato: l’offerta di cera al santo la vigilia (Statuto del 1338) e, nel 1458, ceri già di legno coperto di cera [V, Wikipedia].
   La forma dei Ceri del 1482, i drappi, gli abiti e la corsa di quell’anno sono ricostruzione [I].
   La via: in città via Appennino, di fianco alle mura (strade di OpenStreetMap; la «Ficara» non è su OpenStreetMap: che sia questa salita lo si deduce dalla descrizione); dalla porta gli stradoni (gli stessi di citta.ter.stradoni, che li disegna).
   Modelli (tools/blender): modelli/cero_{oggi,1482}_{ubaldo,giorgio,antonio}; finché mancano, le forme fatte qui. */
(function () {
'use strict';
const VIA = [[394,-93],[384,-79],[365,-50],[321,13],[304,31],[311.2,32.4],[315.9,30.6],[320.6,28.8],[325.1,27.4],[338.6,22.3],[339.8,21.3],[345.1,18.3],[369.3,6.2],[387.4,-1.4],[402.7,-8],[415.2,-10.1],[420.3,-9.8],[397.6,17.9],[397.4,24.1],[407,22.7],[494.9,-7.3],[502.6,-3.2],[498.7,.5],[478.1,30.1],[435.1,68.7],[379.4,108.3],[345.8,134.2],[339.1,141.4],[336.1,146.8],[340.3,149.5],[352.5,147.5],[382.5,130.6],[390.6,131],[393.8,133],[393.8,137],[391,140.5],[337.8,199.4],[285.8,251.2],[291.8,259.5],[317.8,241.7],[399.5,220.8],[460.5,188.2],[532.2,148.5],[534.6,147.8],[536.5,147.4],[537.5,148.8],[537.2,151.5],[451.7,247.8],[412.2,309.9],[386,326.7],[321.7,385.8],[289.8,435.5],[287.7,439.3],[289.7,442.7],[294.5,440.5],[332.6,403.3],[345.2,397.3],[377.5,393.3],[388,396.2],[428.7,392.5],[489.9,381.7],[496,384]];
/* nell’ordine in cui corrono: non si sorpassano mai. Abiti del 1482 per arte: muratori, merciai, contadini e asinai */
const CERI = [
  { santo: 'ubaldo', camicia: '#e3b21c', arte: [['#8a6a3c', 'cuffia', '#6b4a2a'], ['#96865f', 'cuffia', '#5a4030'], ['#7a5a40', 'capo', '#6b4a2a']] },
  { santo: 'giorgio', camicia: '#1f4f9e', arte: [['#6d2a2f', 'cappuccio'], ['#3f5a46', 'cuffia'], ['#4d5466', 'capo']] },
  { santo: 'antonio', camicia: '#17171a', arte: [['#8d8168', 'cappuccio'], ['#6a5a44', 'capo'], ['#777060', 'cappuccio']] }
];
const L = [0]; for (let i = 1; i < VIA.length; i++) L.push(L[i - 1] + Math.hypot(VIA[i][0] - VIA[i - 1][0], VIA[i][1] - VIA[i - 1][1]));
const LUNGA = L[L.length - 1], DISTACCO = 17, PORTA = L[6] /* l’arco di Porta Sant’Ubaldo */;
const punto = s => { s = Math.max(0, Math.min(LUNGA, s)); let i = 1; while (i < VIA.length - 1 && L[i] < s) i++; const a = VIA[i - 1], b = VIA[i], k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], u: [(b[0] - a[0]) / (L[i] - L[i - 1] || 1), (b[1] - a[1]) / (L[i] - L[i - 1] || 1)] }; };
/* dove comincia ogni inquadratura (il primo cero), quanto dura, a che passo vanno, che cosa si legge */
const SCENE = [
  /* 1482: si va al passo, ciascuno col suo cero acceso in mano (statuto del 1338, docs/stradoni-ceri.md). La corsa comincia alla porta, con le campane */
  { s: PORTA - 28, dura: 9, v: 1.4, testo: 'Vigilia di Sant’Ubaldo, 1482. In processione, con i ceri accesi in mano, le arti portano al santo tre grandi ceri di cera (la forma è ricostruita).', vista: 'arrivo' },
  { s: PORTA - 11, dura: 12, v: 4.4, testo: 'Di qua dalla porta è il 1482. Di là, oggi.', vista: 'porta', passaggio: true },
  { s: PORTA + 420, dura: 8, v: 6, testo: 'Primo Sant’Ubaldo, poi San Giorgio, poi Sant’Antonio: in questo ordine, fino in cima.', davanti: 14, lato: 22, alto: 14 },
  { s: PORTA + 980, dura: 8, v: 6, testo: 'Si corre senza fiato, un tornante dopo l’altro. Nessuno lascia la stanga.', davanti: -22, lato: 8, alto: 11 },
  { s: LUNGA - 46, dura: 9, v: 5.5, testo: 'Fino alla basilica, dove il santo riposa.', davanti: 24, lato: 12, alto: 15 },
  { s: LUNGA, dura: 11, v: 0, testo: 'Ogni 15 maggio, a Gubbio, i Ceri salgono ancora.', vista: 'citta' }
];

/* un modello .glb del progetto (modelli/<nome>.js), o null se non c’è */
async function carica(T3, nome) {
  await new Promise(ok => { const c = document.createElement('script'); c.src = 'modelli/' + nome + '.js'; c.onload = c.onerror = () => { c.remove(); ok(); }; document.head.append(c); });
  const d = (window.MODELLI_GLB || {})[nome]; if (!d) return null;
  const b = atob(d.gz), z = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) z[i] = b.charCodeAt(i);
  const a = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(a, '', ok, no));
  g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; if (o.material.map) o.material.map.anisotropy = 4; } });
  return g.scene;
}

function crea(C) {
  const T3 = window.THREE, scena = new T3.Group(); C.scena.add(scena);
  const alt = p => C.quota(p[0], p[1]) - 500;
  const tinte = {}, colore = c => tinte[c] || (tinte[c] = new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear() }));
  const pezzo = (g, geo, c, x = 0, y = 0, z = 0) => { const m = new T3.Mesh(geo, typeof c === 'string' ? colore(c) : c); m.position.set(x, y, z); g.add(m); return m; };
  const tondo = (r1, r2, h, n = 8) => new T3.CylinderGeometry(r1, r2, h, n), palla = r => new T3.SphereGeometry(r, 14, 10), scatola = (w, h, l) => new T3.BoxGeometry(w, h, l);
  const asta = (g, a, b, r, c) => { const va = new T3.Vector3(...a), vb = new T3.Vector3(...b), d = vb.clone().sub(va), m = pezzo(g, tondo(r, r, d.length(), 6), c); m.position.copy(va).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); return m; };

  /* le facce dipinte dei prismi: fondo di cera, cornici del colore del cero, un fregio e un medaglione */
  function dipinto(tinta) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), W = 128;
    g.fillStyle = '#d9c9a0'; g.fillRect(0, 0, 1024, 512);
    for (let k = 0; k < 8; k++) {
      const x = k * W;
      g.fillStyle = k % 2 ? '#cdb98a' : '#e2d4ae'; g.fillRect(x, 0, W, 512);
      g.strokeStyle = tinta; g.lineWidth = 9; g.strokeRect(x + 14, 26, W - 28, 460);
      g.strokeStyle = '#8e2f22'; g.lineWidth = 3; g.strokeRect(x + 26, 40, W - 52, 432);
      g.fillStyle = k % 2 ? '#8e2f22' : tinta;
      g.beginPath(); g.ellipse(x + W / 2, 256, 30, 66, 0, 0, 7); g.fill();
      g.fillStyle = '#d9b84a'; g.beginPath(); g.ellipse(x + W / 2, 256, 17, 42, 0, 0, 7); g.fill();
      for (const y of [110, 402]) { g.fillStyle = k % 2 ? tinta : '#8e2f22'; g.beginPath(); g.moveTo(x + W / 2, y - 46); g.lineTo(x + W / 2 + 26, y); g.lineTo(x + W / 2, y + 46); g.lineTo(x + W / 2 - 26, y); g.fill(); }
    }
    g.fillStyle = '#7a5a2c'; g.fillRect(0, 0, 1024, 14); g.fillRect(0, 498, 1024, 14);
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return new T3.MeshLambertMaterial({ map: t });
  }
  /* un prisma a otto facce, stretto in punta e in fondo, largo in mezzo */
  function prisma(g, y, h, r, mat) {
    const profilo = [[r * .42, 0], [r, h * .18], [r * .9, h * .5], [r, h * .82], [r * .42, h]].map(p => new T3.Vector2(...p));
    const geo = new T3.LatheGeometry(profilo, 8).toNonIndexed(); geo.computeVertexNormals(); pezzo(g, geo, mat, 0, y, 0);
    for (const [q, rr] of [[0, .42], [h * .18, 1], [h * .82, 1], [h, .42]]) pezzo(g, new T3.TorusGeometry(r * rr * .99, .035, 6, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 2), '#7a5a2c', 0, y + q, 0);
  }

  /* le statue, alte poco meno di un metro, rivolte dove si va */
  function statua(santo) {
    const g = new T3.Group(), pelle = '#c99a7a', oro = '#d9b032';
    const testa = (y, barba) => { pezzo(g, palla(.1), pelle, 0, y, 0); if (barba) pezzo(g, new T3.ConeGeometry(.085, .22, 10).rotateX(Math.PI), '#e6e2d8', 0, y - .13, .05); };
    if (santo === 'giorgio') {
      /* a cavallo, con la lancia nel drago */
      pezzo(g, palla(.2), '#e9e5dc', 0, .42, 0).scale.set(.9, .85, 1.7);
      for (const x of [-.11, .11]) { asta(g, [x, .36, -.24], [x, 0, -.3], .035, '#e9e5dc'); asta(g, [x, .38, .22], [x, .22, .46], .035, '#e9e5dc'); }
      asta(g, [0, .48, .24], [0, .76, .42], .075, '#e9e5dc'); pezzo(g, palla(.09), '#e9e5dc', 0, .79, .47).scale.set(.8, .9, 1.4);
      asta(g, [0, .5, -.3], [0, .24, -.46], .035, '#8a8378');
      pezzo(g, tondo(.09, .13, .34), '#8d949c', 0, .72, -.02); testa(.99); pezzo(g, palla(.108), '#8d949c', 0, 1.01, -.015).scale.set(1, .8, 1);
      pezzo(g, new T3.ConeGeometry(.2, .46, 10, 1, true), '#a62b22', 0, .72, -.14).rotation.x = .5;
      asta(g, [.17, 1.12, -.18], [.1, .1, .5], .016, '#5c4128');
      pezzo(g, palla(.13), '#3f6b3a', .06, .07, .5).scale.set(1.5, .6, 1); asta(g, [-.08, .07, .5], [-.34, .03, .24], .035, '#3f6b3a');
      return g;
    }
    if (santo === 'ubaldo') {
      /* vescovo: piviale, mitra, pastorale, la destra che benedice */
      pezzo(g, tondo(.13, .24, .56, 12), '#f0ead8', 0, .28, 0); pezzo(g, new T3.CylinderGeometry(.14, .27, .54, 12, 1, true, Math.PI * .32, Math.PI * 1.36), colore(oro), 0, .3, 0).material.side = T3.DoubleSide;
      pezzo(g, tondo(.13, .15, .2, 12), oro, 0, .63, 0); testa(.83, true);
      pezzo(g, new T3.ConeGeometry(.105, .24, 4), '#f4eedc', 0, 1.02, 0).scale.z = .6; pezzo(g, scatola(.03, .2, .13), oro, 0, .99, 0);
      asta(g, [-.14, .66, 0], [-.3, .56, .1], .04, oro); asta(g, [-.3, .02, .1], [-.3, 1.14, .1], .018, oro); pezzo(g, new T3.TorusGeometry(.085, .018, 8, 16, 4.6), oro, -.215, 1.14, .1);
      asta(g, [.13, .66, 0], [.28, .72, .14], .04, oro); asta(g, [.28, .72, .14], [.29, .86, .17], .022, pelle);
      return g;
    }
    /* abate: saio nero, barba lunga, bastone a tau con la campanella, il porco ai piedi */
    pezzo(g, tondo(.12, .23, .62, 12), '#2a2524', 0, .31, 0); pezzo(g, tondo(.13, .15, .18, 12), '#3a3230', 0, .67, 0); testa(.86, true);
    pezzo(g, palla(.12), '#2a2524', 0, .88, -.035);
    asta(g, [-.13, .68, 0], [-.26, .6, .1], .04, '#2a2524'); asta(g, [-.26, .02, .1], [-.26, 1.06, .1], .018, '#5c4128'); asta(g, [-.35, 1.06, .1], [-.17, 1.06, .1], .022, '#5c4128'); pezzo(g, new T3.ConeGeometry(.05, .09, 10), oro, -.17, .97, .1);
    asta(g, [.12, .68, 0], [.24, .58, .12], .04, '#2a2524');
    pezzo(g, palla(.1), '#b98a78', .22, .12, .18).scale.set(.9, .9, 1.5); pezzo(g, palla(.065), '#b98a78', .22, .15, .36);
    return g;
  }

  /* la barella ad H e, sopra, il cero: un pezzo solo */
  function barella(g) {
    const b = new T3.Group(), legno = '#6b4426'; b.name = 'barella'; g.add(b);
    for (const x of [-.52, .52]) { pezzo(b, tondo(.07, .07, 3.4, 10).rotateX(Math.PI / 2), legno, x, 0, 0); for (const z of [-1.7, 1.7]) pezzo(b, palla(.085), '#4a2c16', x, 0, z); }
    pezzo(b, scatola(1.18, .13, .24), legno, 0, 0, 0); for (const z of [-.45, .45]) pezzo(b, scatola(1.1, .09, .12), legno, 0, 0, z);
    const c = new T3.Group(); c.name = 'cero'; g.add(c); return c;
  }
  function macchinaOggi({ santo, camicia }) {
    const g = new T3.Group(), c = barella(g), mat = dipinto(camicia === '#17171a' ? '#2c2c33' : camicia);
    pezzo(c, tondo(.15, .2, .36), '#7a5a2c', 0, .22, 0);
    prisma(c, .4, 1.75, .44, mat); pezzo(c, tondo(.17, .17, .26), '#8e2f22', 0, 2.28, 0); prisma(c, 2.41, 1.75, .44, mat);
    pezzo(c, tondo(.3, .2, .12), '#7a5a2c', 0, 4.22, 0);
    const st = statua(santo); st.position.y = 4.28; st.scale.setScalar(1.15); c.add(st);
    return g;
  }
  /* 1482: un fusto di legno coperto di cera colorata a fasce, con le stecche in vista e in cima il drappo dell’arte */
  const fiamma = new T3.MeshBasicMaterial({ color: 0xffd36b, fog: false });
  /* 1482: tre grandi ceri di cera vera, uno per arte (statuto del 1338: petraioli, merciai, asinai). Le macchine di legno vengono un secolo dopo.
     Altezza, fasce dipinte, barella e insegne sono IPOTESI: nessuna fonte vista dice come fossero */
  const ALTO = 2.3, FASCE = [['#a8321f', '#c98a2b'], ['#2c5a94', '#b98d3c'], ['#3c4a2e', '#2c2620']];
  function cera(n) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d'), sorte = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(91 + n * 37);
    const f = g.createLinearGradient(0, 0, 0, 1024); f.addColorStop(0, '#f3e3b0'); f.addColorStop(.12, '#e6cf92'); f.addColorStop(1, '#cfae6a'); g.fillStyle = f; g.fillRect(0, 0, 512, 1024);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${sorte() < .5 ? '255,244,205' : '140,100,50'},${.03 + sorte() * .06})`; const w = 2 + sorte() * 10; g.fillRect(sorte() * 512, sorte() * 1024, w, 30 + sorte() * 160); }
    const [uno, due] = FASCE[n], fascia = (y, h) => { /* un nastro dipinto a mano, con un motivo a losanghe */
      g.fillStyle = uno; g.fillRect(0, y, 512, h); g.fillStyle = due; g.fillRect(0, y + 5, 512, 5); g.fillRect(0, y + h - 10, 512, 5);
      for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x + 32, y + 16); g.lineTo(x + 54, y + h / 2); g.lineTo(x + 32, y + h - 16); g.lineTo(x + 10, y + h / 2); g.fill(); }
      for (let k = 0; k < 260; k++) { g.fillStyle = 'rgba(232,210,150,.35)'; g.fillRect(sorte() * 512, y + sorte() * h, 1 + sorte() * 4, 1 + sorte() * 3); } };
    fascia(330, 92); fascia(690, 92);
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return new T3.MeshLambertMaterial({ map: t });
  }
  function insegna(n) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), [uno] = FASCE[n];
    g.fillStyle = '#e4d6b0'; g.fillRect(0, 0, 256, 256); g.strokeStyle = uno; g.lineWidth = 16; g.strokeRect(8, 8, 240, 240); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#3a2a1c'; g.lineWidth = 13;
    const tratto = (...p) => { g.beginPath(); p.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    if (n === 0) { tratto([75, 200], [172, 78]); g.save(); g.translate(172, 78); g.rotate(.67); g.fillRect(-36, -17, 72, 34); g.restore(); tratto([181, 200], [100, 98]); g.beginPath(); g.moveTo(110, 110); g.lineTo(58, 92); g.lineTo(92, 50); g.fill(); } /* martello e cazzuola */
    if (n === 1) { tratto([128, 52], [128, 200]); tratto([62, 84], [194, 84]); for (const x of [62, 194]) { g.lineWidth = 5; tratto([x - 26, 146], [x, 84], [x + 26, 146]); g.beginPath(); g.arc(x, 146, 28, 0, Math.PI); g.fill(); g.lineWidth = 13; } tratto([98, 202], [158, 202]); } /* la bilancia del merciaio */
    if (n === 2) { g.beginPath(); g.arc(128, 172, 72, Math.PI, 0); g.lineWidth = 26; g.stroke(); g.lineWidth = 15; tratto([84, 118], [84, 66], [106, 58]); tratto([172, 118], [172, 66], [150, 58]); tratto([84, 92], [172, 92]); } /* il basto */
    const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return new T3.MeshLambertMaterial({ map: t, side: T3.DoubleSide });
  }
  function macchina1482(_, n) {
    const g = new T3.Group(), c = barella(g), legno = '#5c3c22', ferro = '#4a4642', RG = 48, FI = 60; g.getObjectByName('barella').position.y = -.0575;
    const geo = new T3.CylinderGeometry(1, 1, ALTO, RG, FI, true), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i), y = P.getY(i) + ALTO / 2, a = Math.atan2(z, x), giu = ALTO - y;
      let r = .185 - .035 * y / ALTO + .003 * Math.sin(a * 3 + y * 5 + n); /* tirato a mano: mai del tutto tondo */
      for (let k = 0; k < 11; k++) { const a0 = k * 2.399 + n, l = .25 + .55 * ((k * 7 + n * 3) % 11) / 11, d = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)) / .085; if (giu < l) r += .017 * Math.exp(-d * d) * Math.min(1, giu / .06) * (giu > l - .07 ? 1.5 * Math.sqrt((l - giu) / .07) : 1); } /* colature */
      if (giu < .05) r -= .03 * (1 - giu / .05);
      P.setXYZ(i, Math.cos(a) * r, P.getY(i), Math.sin(a) * r);
    }
    geo.computeVertexNormals(); pezzo(c, geo, cera(n), 0, .02 + ALTO / 2, 0);
    pezzo(c, new T3.CylinderGeometry(.125, .125, .02, 24), '#f6e7b4', 0, ALTO - .01, 0); pezzo(c, tondo(.012, .014, .11), '#2a211a', 0, ALTO + .05, 0);
    pezzo(c, palla(.05), fiamma, 0, ALTO + .17, 0).scale.y = 2.3; pezzo(c, palla(.026), new T3.MeshBasicMaterial({ color: 0xfff6d8, fog: false }), 0, ALTO + .13, .03).scale.y = 2;
    /* il ceppo con quattro puntelli e due cerchi di ferro */
    pezzo(c, tondo(.25, .28, .2, 20), legno, 0, .12, 0); for (const y of [.2, .72]) pezzo(c, new T3.TorusGeometry(y < .5 ? .245 : .188, .012, 8, 32).rotateX(Math.PI / 2), ferro, 0, y, 0);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; asta(c, [Math.cos(a) * .5, .04, Math.sin(a) * .42], [Math.cos(a) * .2, .72, Math.sin(a) * .2], .024, legno); }
    for (const z of [.6, -.6]) { pezzo(c, scatola(.46, .46, .025), legno, 0, .2, z); const q = pezzo(c, new T3.PlaneGeometry(.42, .42), insegna(n), 0, .2, z + Math.sign(z) * .014); if (z < 0) q.rotation.y = Math.PI; }
    return g;
  }

  const figura = () => { const f = (window.creaFiguraAlta || window.creaFigura)(T3); f.gruppo.visible = true; scena.add(f.gruppo); return f; };
  const CAPELLI = ['#241a12', '#3a2a18', '#171310', '#54402a'];
  const comune = i => ({ capelli: CAPELLI[i % 4], barba: [0, .5, 0, .8, .3][i % 5], scala: .95 + (i * 7 % 9) / 100, corporatura: 1.02 });
  /* oggi: camicia del colore del santo, calzoni bianchi, fazzoletto rosso */
  const vestiOggi = (camicia, i) => ({ ...comune(i), tunica: camicia, cappuccio: '#a3231f', calze: '#e6e4de', testa: 'capo', ceraiolo: true });
  const vesti1482 = (arte, i) => { const [tunica, testa, grembiule] = arte[i % arte.length]; return { ...comune(i), tunica, testa, grembiule: grembiule || null, cappuccio: ['#4a3b2c', '#7a2a20', '#3d4632'][i % 3], calze: ['#3f382c', '#5a4a3a', '#4a2a22'][i % 3] }; };

  /* il cero acceso, nel pugno destro: si vede solo sulla figura in alta, che ha una mano a cui metterlo */
  function candela() { const g = new T3.Group(), c = new T3.Group(); pezzo(c, tondo(.013, .015, .42), '#e8dcb0', 0, .1, 0); pezzo(c, palla(.02), fiamma, 0, .34, 0).scale.y = 2; c.rotation.x = -Math.PI / 2; g.add(c); g.visible = false; return g; }
  /* otto sotto le stanghe, che passano a x = ±.52 e poggiano sulla spalla verso il cero (x, z rispetto al cero, x positivo a sinistra), il capodieci davanti, due di cambio; dietro, la gente che segue */
  const POSTI = [[-.68, 1.15], [.68, 1.15], [-.68, .5], [.68, .5], [-.68, -.85], [.68, -.85], [-.68, -1.5], [.68, -1.5], [0, 2.7], [-1.4, -.2], [1.4, -2.1]];
  const SEGUITO = [[-.8, -3.6], [.6, -4.2], [-.1, -5.1], [1.1, -5.6], [-1.1, -6.3], [.3, -6.9], [-.6, -8], [.9, -8.4]];
  const squadre = CERI.map((c, n) => {
    const vecchia = macchina1482(c, n), nuova = macchinaOggi(c); scena.add(vecchia, nuova); nuova.visible = false;
    const sq = { n, vecchia, nuova, c };
    (window.QUALITA && window.QUALITA.livello === 'alta' ? carica(T3, 'cero_oggi_' + c.santo + '_alta') : Promise.resolve(null)).then(m => m || carica(T3, 'cero_oggi_' + c.santo)).then(m => { if (m) { scena.remove(sq.nuova); m.visible = sq.nuova.visible; sq.nuova = m; scena.add(m); } }).catch(e => console.error(e));
    sq.uomini = [...POSTI, ...SEGUITO].map(([x, z], i) => {
      const f = figura(), k = i + n * 3, u = { f, x, z, oggi: null, segue: i >= POSTI.length };
      u.prima = vesti1482(c.arte, k); u.dopo = vestiOggi(u.segue ? ['#e3b21c', '#1f4f9e', '#17171a'][k % 3] : c.camicia, k);
      if (i === 8) { u.dopo.capodieci = true; u.dopo.stemma = '#26221f'; } /* solo il capodieci ha lo stemma sulla tasca */
      /* chi è sotto la stanga la tiene col braccio verso il cero: il sinistro per chi sta a destra, il destro per chi sta a sinistra */
      if (i < 8) { const l = x < 0 ? 's' : 'd'; u.prima.mani = u.dopo.mani = { [l]: 'presa' }; f.gesto = ruota => { ruota('spalla_' + l, 1.08, 0, 0, 'ZXY'); ruota('gomito_' + l, 2.06); ruota('mano_' + l, 0); }; }
      else { u.candela = candela(); f.gesto = ruota => { if (u.regge) { ruota('spalla_d', .38, 0, .1, 'ZXY'); ruota('gomito_d', 1.3); ruota('mano_d', 0); } }; }
      return u;
    });
    return sq;
  });
  function cambia(u, oggi) { if (u.oggi === oggi) return; u.oggi = oggi; u.f.vesti(oggi ? u.dopo : u.prima); }

  function metti(sq, s, vel, dt) {
    const luogo = q => { const { p, u } = punto(q); return { p, u, verso: Math.atan2(u[0], u[1]) }; };
    const c = luogo(s), qui = (l, x, z) => [l.p[0] - l.u[1] * x + l.u[0] * z, l.p[1] + l.u[0] * x + l.u[1] * z];
    const su = (alt(qui(c, 0, 1.3)) + alt(qui(c, 0, -1.3))) / 2, balzo = vel ? Math.abs(Math.sin(s * 2.1)) * (vel < 2.5 ? .03 : .09) : 0;
    const oggi = s >= PORTA, m = oggi ? sq.nuova : sq.vecchia; sq.nuova.visible = oggi; sq.vecchia.visible = !oggi;
    /* i ceri di cera passano in piedi (circa 4 m sotto un arco di 5,8), quelli di oggi no: sotto l’arco si manda avanti tutto il Cero, barella compresa (non si smonta), poi si rialza tirandolo indietro */
    const k = Math.max(0, Math.min(1, (9 - Math.abs(s - PORTA)) / 5));
    m.position.set(c.p[0], su + 1.55 + balzo, -c.p[1]); m.rotation.set((oggi ? 1.3 : 0) * k * k * (3 - 2 * k), Math.PI - c.verso, vel ? Math.sin(s * .9 + sq.n * 2) * .045 : 0, 'YXZ');
    for (const u of sq.uomini) {
      /* ognuno sta sulla via al suo punto: in curva e alla porta si va in fila, non di traverso */
      const su_ = s + u.z, l = luogo(su_), q = qui(l, u.x * (Math.abs(su_ - PORTA) < 5 ? .85 : 1), 0); cambia(u, su_ >= PORTA);
      const regge = !!u.candela && !u.oggi && vel < 2.5; if (regge !== !!u.regge) { u.regge = regge; if (!u.oggi) u.f.vesti({ ...u.prima, mani: regge ? { d: 'pugno' } : null }); } u.f.posa(vel, dt, false); u.f.gruppo.position.set(q[0], alt(q), -q[1]); u.f.gruppo.rotation.y = -l.verso; if (u.candela) { if (!u.appesa) u.appesa = u.f.appendi && u.f.appendi('mano_d', [-.034, -.055, .004], u.candela); u.candela.visible = u.regge; }
    }
  }

  /* un lampo, per coprire l’istante in cui la città cambia */
  const lampo = document.createElement('div');
  lampo.style.cssText = 'position:fixed;inset:0;background:#fff6dc;opacity:0;pointer-events:none;z-index:4;transition:opacity .45s';
  document.body.append(lampo);

  const suono = (che, forza, salita) => { if (window.ambiente && window.ambiente.festa) window.ambiente.festa(che, forza, salita); };

  return {
    /* fa vedere il finale; poi(), quando è finito o saltato, con i tre Ceri fermi in cima */
    gioca({ avviso, pulsanti, anno, poi }) {
      let k = -1, t = 0, prima = performance.now(), finito = false, oggi = false, attesa = 0;
      const occhio = new T3.Vector3(), mira = new T3.Vector3(), m3 = new T3.Vector3(), o3 = new T3.Vector3();
      const P = punto(PORTA), du = P.u, lato = [du[1], -du[0]];
      C.vola();
      /* il volo libero tiene la camera ad almeno 25 m: fra le case serve starle addosso */
      const minima = C.orb.minDistance; C.orb.minDistance = 1;
      const passaOggi = () => { if (oggi) return; oggi = true; lampo.style.opacity = '1'; attesa = performance.now() + 500; setTimeout(() => { if (scena.parent) { anno(C.OGGI); lampo.style.opacity = '0'; } }, 480); };
      const chiudi = () => {
        if (finito) return; finito = true; C.orb.minDistance = minima; pulsanti([]); lampo.style.opacity = '0'; anno(C.OGGI); suono('solenne');
        squadre.forEach(sq => metti(sq, LUNGA - sq.n * 11, 0, 0));
        /* l'ultima inquadratura resta ferma sotto la scritta FINE: i Ceri in cima e la città */
        inquadraCitta(1, mira, occhio); C.orb.target.copy(mira); C.camera.position.copy(occhio); C.camera.lookAt(mira); C.tocca(); poi();
      };
      pulsanti([{ testo: 'Salta', fa: chiudi }]);
      const inquadraCitta = (e, m, o) => {
        const q = e * e * (3 - 2 * e), c = punto(LUNGA - 11).p, y = alt(c);
        m.set(c[0] + (200 - c[0]) * .5 * q, y + 3 - 45 * q, -(c[1] + (130 - c[1]) * .5 * q));
        o.set(c[0] + 6 + 26 * q, y + 14 + 30 * q, -(c[1] + 22 + 38 * q));
      };
      /* un punto a (avanti, di lato, in alto) rispetto a un punto della via */
      const da = (v, q, avanti, fianco, alto) => { const { p, u } = punto(q), x = p[0] + u[0] * avanti + u[1] * fianco, y = p[1] + u[1] * avanti - u[0] * fianco; return v.set(x, Math.max(alt([x, y]), alt(p)) + alto, -y); };
      const passo = ora => {
        if (finito) return; if (!scena.parent) { C.orb.minDistance = minima; return; }
        const dt = ora < attesa ? 0 : Math.min(Math.max(0, ora - prima), 100) / 1000; prima = ora; t += dt;
        const nuova = k < 0 || t > SCENE[k].dura;
        if (nuova) { if (++k >= SCENE.length) return chiudi(); t = 0; avviso(SCENE[k].testo); if (SCENE[k].passaggio) passaOggi(); else if (k > 1) { oggi = true; anno(C.OGGI); } }
        const sc = SCENE[k];
        /* la folla cresce passata la porta; in cima lascia il posto alle campane */
        if (sc.vista === 'citta') suono('solenne'); else suono(oggi ? 'folla' : 'vigilia', k === 0 ? .45 : k === 1 ? Math.min(1, .5 + t * .06) : 1, Math.max(0, Math.min(1, (sc.s + t * sc.v - PORTA) / (LUNGA - PORTA))));
        const dove = sq => Math.min(sc.s - sq.n * (sc.v ? DISTACCO : 11) + t * sc.v, LUNGA - sq.n * 11);
        squadre.forEach(sq => { const s = dove(sq), fermo = !sc.v || s >= LUNGA - sq.n * 11; metti(sq, s, fermo ? 0 : sc.v * 1.3, dt); });
        const s0 = dove(squadre[0]), s1 = dove(squadre[1]);
        if (sc.vista === 'arrivo') { da(m3, s0, 0, 0, 2.8); da(o3, PORTA - 7, 0, .5, 5.5); }
        else if (sc.vista === 'porta') { da(m3, PORTA + 1, 0, 0, 3); da(o3, Math.max(PORTA + 21, s0 + 10), 0, 0, 5.5); }
        else if (sc.vista === 'citta') {
          /* si sale a tramontana dei Ceri, che restano in primo piano, e oltre si apre la città */
          inquadraCitta(Math.min(1, t / 9), m3, o3);
        } else { da(m3, s1, 0, 0, 3); da(o3, s1, sc.davanti, sc.lato, sc.alto); }
        const q = nuova ? 1 : 1 - Math.exp(-dt * 2.5); occhio.lerp(o3, q); mira.lerp(m3, q);
        C.orb.target.copy(mira); C.camera.position.copy(occhio); C.camera.lookAt(mira); C.tocca();
        requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    },
    togli() { suono(null); C.scena.remove(scena); lampo.remove(); C.tocca(); }
  };
}
window.Ceri = { crea, VIA, SCENE };
})();
