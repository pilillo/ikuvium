/* La giornata del Tordino (San Flaviano o "San Fabiano"), 22 luglio 1460, per la veduta della sortita.
   Documentato: data, fiume, comandanti, vittoria angioina (Wikipedia "Battaglia del Tordino", voce senza fonti) e la presenza di
   Filippo da Gubbio con Federico (condottieridiventura.it, unica fonte letta). Inventato: tutto quello che qui si fa e si vede da vicino,
   numeri e ondate compresi. Il paesaggio è un abbozzo: non è Gubbio e non pretende di essere il luogo com'era. */
(function () {
'use strict';
const MISCHIA = { centro: { x: 0, y: 0 }, verso: Math.PI /* si guarda a sud: di là dal fiume c'è Piccinino */, durata: 420,
  nostri: { fanti: 14, balestrieri: 8, cavalieri: 10 }, loro: { fante: 12, balestriere: 3, cavaliere: 0 },
  fiume: { a: 4, largo: 16, freno: .5 }, notte: 150,
  ondate: [{ quando: 3, cavaliere: 8, fante: 6, grido: 'Passano il fiume! Coglili nell’acqua, dove vanno piano.' }, { quando: 50, fante: 12, balestriere: 4, grido: 'Fanterie al guado!' },
    { quando: 100, cavaliere: 9, fante: 6, lato: 12, grido: 'Altri squadroni, sulla sinistra del guado!' }] };

/* il terreno: piano dove si combatte, l'alveo appena scavato, colline lontane a ovest, il mare a est */
const liscio = t => t * t * (3 - 2 * t), tra = (a, b, x) => liscio(Math.max(0, Math.min(1, (x - a) / (b - a))));
const fiumeY = x => -4 + 5 * Math.sin(x / 47) * tra(20, 90, Math.abs(x)); /* y del filo d'acqua: diritto al guado, serpeggia lontano */
function quota(x, y) {
  const d = Math.abs(y - fiumeY(x)); let h = -1.1 * (1 - tra(5, 12, d));
  h += tra(130, 420, -x) * (38 + 16 * Math.sin(y / 90) + 9 * Math.sin((x + y) / 41));
  h += 14 * Math.exp(-(((x - 210) ** 2) + ((y - 150) ** 2)) / 4200); /* il colle di San Flaviano */
  h -= tra(380, 420, x) * 4;
  return h;
}

function scenario({ T3, gruppo, C, scena, campo }) {
  const col = c => new T3.Color(c).convertSRGBToLinear(), mat = c => new T3.MeshLambertMaterial({ color: col(c) });
  const geos = [], tieni = g => (geos.push(g), g);
  const posa = (geo, m, x, y, h = 0, sx = 1, sy = sx, giro = 0) => { const o = new T3.Mesh(geo, m); o.position.set(x, quota(x, y) + h, -y); o.scale.set(sx, sy, sx); o.rotation.y = giro; gruppo.add(o); return o; };
  let s = 7; const caso = (a, b) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const QP = (window.QUALITA && window.QUALITA.p) || {}, fitto = !window.QUALITA || window.QUALITA.livello !== 'bassa';
  const rumore = (x, y) => Math.sin(x * .071 + Math.sin(y * .043) * 3) * Math.sin(y * .089 + x * .017);
  const PAGLIA = col('#b3a466'), ERBA = col('#718a45'), GHIAIA = col('#a99c82'), TERRA = col('#8d7c52');
  /* il colore del suolo in un punto, e quanto lì è stoppia */
  const tinta = (x, y, q) => { const d = Math.abs(y - fiumeY(x)), n = rumore(x, y), verde = Math.max(1 - tra(14, 40, d), tra(.3, .9, -n), tra(150, 300, -x));
    q.copy(PAGLIA).lerp(TERRA, Math.max(0, n)).lerp(ERBA, verde).lerp(GHIAIA, 1 - tra(7, 11, d)); return (1 - verde) * tra(11, 16, d); };
  /* la trama del suolo: fili d'erba, sassolini e macchie disegnati una volta e ripetuti a due scale */
  const trama = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#c6c6c2'; g.fillRect(0, 0, 512, 512);
    const segno = (x, y, f) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) if (x + dx > -30 && x + dx < 542 && y + dy > -30 && y + dy < 542) f(x + dx, y + dy); };
    for (let i = 0; i < 260; i++) { const x = caso(0, 512), y = caso(0, 512), r = caso(8, 30), v = caso(150, 240) | 0; segno(x, y, (u, w) => { g.fillStyle = `rgba(${v},${v},${v},.22)`; g.beginPath(); g.arc(u, w, r, 0, 7); g.fill(); }); }
    for (let i = 0; i < 9000; i++) { const x = caso(0, 512), y = caso(0, 512), a = caso(-.7, .7), l = caso(4, 13), v = caso(105, 255) | 0; segno(x, y, (u, w) => { g.strokeStyle = `rgb(${v},${v},${v - 6})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(u, w); g.lineTo(u + Math.sin(a) * l, w - Math.cos(a) * l); g.stroke(); }); }
    for (let i = 0; i < 700; i++) { const x = caso(0, 512), y = caso(0, 512), r = caso(1, 3.2), v = caso(190, 255) | 0; segno(x, y, (u, w) => { g.fillStyle = '#6a675f'; g.beginPath(); g.arc(u + 1, w + 1.2, r, 0, 7); g.fill(); g.fillStyle = `rgb(${v},${v},${v - 10})`; g.beginPath(); g.arc(u, w, r, 0, 7); g.fill(); }); }
    const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = QP.aniso || 4; return t; })();
  /* suolo: maglia fitta dove si combatte (circa un metro), rada lontano */
  { const g = tieni(new T3.PlaneGeometry(2, 2, 360, 360)); g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), stoppia = new Float32Array(p.count), q = new T3.Color();
    const stira = u => 700 * (.22 * u + .78 * u * u * u);
    for (let i = 0; i < p.count; i++) { const x = stira(p.getX(i)), y = -stira(p.getZ(i)); p.setXYZ(i, x, quota(x, y), -y); stoppia[i] = tinta(x, y, q); const k = .9 + .2 * ((i * 7919) % 101) / 101; c[i * 3] = q.r * k; c[i * 3 + 1] = q.g * k; c[i * 3 + 2] = q.b * k; }
    g.setAttribute('color', new T3.BufferAttribute(c, 3)); g.setAttribute('stoppia', new T3.BufferAttribute(stoppia, 1)); g.computeVertexNormals();
    const m = new T3.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = h => { h.uniforms.tTrama = { value: trama };
      h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nattribute float stoppia; varying float vSt; varying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSt = stoppia; vP = vec2(position.x, -position.z);');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tTrama; varying float vSt; varying vec2 vP;').replace('#include <color_fragment>', `#include <color_fragment>
        { float lon = length(fwidth(vP)); vec2 r = vec2(dot(vP, vec2(.8, -.6)), dot(vP, vec2(.6, .8)));
          float a = texture2D(tTrama, vP / 3.3).r, b = texture2D(tTrama, r / 17.).r, c = texture2D(tTrama, r.yx / 71.).r;
          diffuseColor.rgb *= mix(a * b * 1.72, 1., smoothstep(.6, 4., lon)) * (.45 + .72 * c);
          float solco = smoothstep(.55, .95, sin(r.x * 9.) * .5 + .5) * vSt * (1. - smoothstep(.1, .6, lon)); diffuseColor.rgb *= 1. - .2 * solco; }`); };
    m.customProgramCacheKey = () => 'tordino-suolo'; gruppo.add(new T3.Mesh(g, m)); }
  /* l'acqua, increspata */
  const onde = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d2d2d2'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) { const x = caso(0, 256), y = caso(0, 256), l = caso(6, 34), v = i % 3 ? 160 : 255; g.strokeStyle = `rgba(${v},${v},${v},.6)`; g.lineWidth = caso(1, 2.6); for (const dx of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(x + dx + l / 2, y - 3, x + dx + l, y); g.stroke(); } }
    const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = QP.aniso || 4; return t; })();
  { const pos = [], uv = [], idx = []; for (let i = 0; i <= 400; i++) { const x = -500 + i * 2.3, y = fiumeY(x); pos.push(x, -.55, -(y - 7.6), x, -.55, -(y + 7.6)); uv.push(x / 9, 0, x / 9, 15.2 / 9); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = tieni(new T3.BufferGeometry()); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T3.MeshLambertMaterial({ color: col('#7fa39c'), map: onde, transparent: true, opacity: .8, side: T3.DoubleSide }), acqua = new T3.Mesh(g, m);
    acqua.onBeforeRender = () => { onde.offset.x = -performance.now() / 14000 % 1; }; gruppo.add(acqua); }
  { const g = tieni(new T3.PlaneGeometry(900, 1600)); g.rotateX(-Math.PI / 2); const m = new T3.Mesh(g, mat('#4d7d96')); m.position.set(860, -2.2, 0); gruppo.add(m); } /* l'Adriatico */
  /* erba, stoppie, canne e sassi: ciuffi veri, copiati migliaia di volte */
  const ciuffo = (lame, raggio, alto, largo) => { const P = [], C_ = [], N = []; for (let i = 0; i < lame; i++) { const a = i * 2.4, r = raggio * (.2 + .8 * ((i * 37) % 11) / 11), x = Math.cos(a) * r, z = Math.sin(a) * r, h = alto * (.6 + .4 * ((i * 53) % 13) / 13), wx = Math.cos(a + 1.3) * largo, wz = Math.sin(a + 1.3) * largo;
      P.push(x - wx, 0, z - wz, x + wx, 0, z + wz, x * 1.9, h, z * 1.9); for (const k of [.8, .8, 1.3]) C_.push(k, k, k); for (let j = 0; j < 3; j++) N.push(0, 1, 0); }
    const g = tieni(new T3.BufferGeometry()); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C_, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); return g; };
  const sparsi = (geo, m, n, dove) => { const I = new T3.InstancedMesh(geo, m, n), M = new T3.Matrix4(), Q = new T3.Quaternion(), su = new T3.Vector3(0, 1, 0), P = new T3.Vector3(), S_ = new T3.Vector3(), k = new T3.Color(); let t = 0;
    for (let i = 0; i < n; i++) { const o = dove(i, k); if (!o) continue; M.compose(P.set(o[0], quota(o[0], o[1]) + (o[4] || 0), -o[1]), Q.setFromAxisAngle(su, caso(0, 6.3)), S_.set(o[2], o[3], o[2])); I.setMatrixAt(t, M); I.setColorAt(t++, k); }
    I.count = t; I.frustumCulled = false; gruppo.add(I); return I; };
  const lame = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide });
  { const vicino = i => i % 3 ? [caso(-45, 45), caso(-30, 55)] : [caso(-130, 130), caso(-110, 130)];
    sparsi(ciuffo(8, .16, .3, .014), lame, fitto ? 36000 : 9000, (i, k) => { const [x, y] = vicino(i), d = Math.abs(y - fiumeY(x)); if (d < 9) return null;
      const st = tinta(x, y, k); k.multiplyScalar(caso(.85, 1.2)); const h = st > .5 ? caso(.45, .85) : caso(.6, 1.35); return [x, y, caso(.8, 1.5), h]; });
    sparsi(ciuffo(11, .2, 1.5, .022), lame, fitto ? 2600 : 700, (i, k) => { const x = caso(-190, 190), lato_ = i % 2 ? 1 : -1; if (Math.abs(x) < 34 || rumore(x * 3, lato_ * 40) < -.15) return null;
      k.copy(col(i % 5 ? '#8b9150' : '#b0a05c')).multiplyScalar(caso(.85, 1.15)); return [x, fiumeY(x) + lato_ * caso(6.6, 11), caso(.9, 1.6), caso(.7, 1.35)]; });
    const sasso = tieni(new T3.IcosahedronGeometry(1, 0)), pietra = new T3.MeshLambertMaterial({ flatShading: true });
    sparsi(sasso, pietra, fitto ? 2400 : 600, (i, k) => { const x = i % 2 ? caso(-34, 34) : caso(-150, 150), y = fiumeY(x) + caso(-11, 11), r = caso(.05, i % 40 ? .17 : .5); k.copy(GHIAIA).multiplyScalar(caso(.7, 1.25)); return [x, y, r * caso(1, 1.6), r * .6, r * .2]; }); }
  /* pioppi e salici lungo l'acqua, querce nei campi: gli alberi 3D dei boschi di Gubbio */
  const posti = []; for (let i = 0; i < 260; i++) { const riva = i < 150, x = caso(-260, 240), y = riva ? fiumeY(x) + (i % 2 ? 1 : -1) * caso(13, 30) : caso(-240, 240); if (Math.abs(x) < 48 && Math.abs(y) < 70 || Math.abs(y - fiumeY(x)) < 12) continue;
    posti.push({ x, y, sp: riva ? (i % 3 ? 'pioppo' : 'salice') : (i % 4 ? 'roverella' : 'carpino'), v: i % 2, h: riva ? caso(8, 14) : caso(5, 9), giro: caso(0, 6.3) }); }
  (async () => { const d = await window.QUALITA.carica('alberi_bosco'); if (!d || !gruppo.parent) return; const t = atob(d.gz || d.glb), z = Uint8Array.from(t, c => c.charCodeAt(0));
    const dati = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer, glb = await new Promise((ok, no) => new T3.GLTFLoader().parse(dati, '', ok, no));
    const geo = {}; let map = null; glb.scene.traverse(o => { if (o.isMesh) { geo[o.name] = o.geometry; map = map || o.material.map; } });
    const chiome = new T3.MeshLambertMaterial({ map, alphaTest: .4, side: T3.DoubleSide, vertexColors: true }); chiome.onBeforeCompile = h => { h.fragmentShader = h.fragmentShader.replace(/gl_FrontFacing/g, 'true'); }; chiome.customProgramCacheKey = () => 'tordino-chiome';
    const gruppi = {}; for (const a of posti) (gruppi[`${a.sp}_${a.v}_${Math.hypot(a.x, a.y) < 130 ? 0 : 1}`] ||= []).push(a);
    const M = new T3.Matrix4(); for (const nome in gruppi) { if (!geo[nome]) continue; const L = gruppi[nome], I = new T3.InstancedMesh(geo[nome], chiome, L.length);
      L.forEach((a, i) => { M.makeRotationY(a.giro); M.scale(new T3.Vector3(a.h, a.h, a.h)); M.setPosition(a.x, quota(a.x, a.y) - .15, -a.y); I.setMatrixAt(i, M); }); I.frustumCulled = false; gruppo.add(I); } })().catch(e => console.error('alberi del Tordino: ' + e.message));
  const tronco = tieni(new T3.CylinderGeometry(.06, .06, 4.6, 5)), LEGNO = mat('#6b5638');
  /* San Flaviano sul colle: poche case, una cinta, una torre */
  const cubo = tieni(new T3.BoxGeometry(1, 1, 1)), tetto = tieni(new T3.ConeGeometry(.72, .5, 4)), MURO = mat('#b59a78'), COPPI = mat('#9a5b40');
  const casa = (x, y, l, h, p, giro) => { const m = posa(cubo, MURO, x, y, h / 2, 1, 1, giro); m.scale.set(l, h, p); const t = posa(tetto, COPPI, x, y, h + .25 * p * .6, 1, 1, giro + Math.PI / 4); t.scale.set(l, p * .6, p); };
  for (let i = 0; i < 22; i++) casa(210 + caso(-26, 26), 150 + caso(-22, 22), caso(6, 10), caso(4, 7), caso(5, 8), caso(-.3, .3));
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, x = 210 + Math.cos(a) * 36, y = 150 + Math.sin(a) * 31, m = posa(cubo, MURO, x, y, 2.5, 1, 1, a + Math.PI / 2); m.scale.set(8.4, 6, 1.4); }
  casa(214, 154, 7, 17, 7, .1);
  /* le insegne sulle rive */
  const asta = tronco, drappo = tieni(new T3.BoxGeometry(.05, .9, 1.3)), ORO = mat('#c9a53d'), ROSSO = mat('#8f2f28');
  for (const [a, l, m] of [[-42, -14, ORO], [-42, 15, ORO], [30, -12, ROSSO], [30, 14, ROSSO], [44, 0, ROSSO]]) { const p = campo.qui(a, l); posa(asta, LEGNO, p.x, p.y, 2.3); posa(drappo, m, p.x, p.y - .65, 4.1); }

  /* Gubbio non c'è: finché dura si mostra solo questa scena; la sera cala la luce */
  const spenti = new Map(), luci = new Map(), sfondo = C.scena.background, nebbia = C.scena.fog, cielo = new T3.Color(), GIORNO = col('#b7cddd'), SERA = col('#c4845a'), NOTTE = col('#141c33');
  const foschia = new T3.Fog(GIORNO.clone(), 220, 900), prima = C.scena.onBeforeRender;
  C.scena.onBeforeRender = function (...a) {
    const b = campo.buio;
    for (const o of C.scena.children) if (o !== scena) { if (o.isLight) { if (!luci.has(o)) luci.set(o, o.intensity); o.intensity = luci.get(o) * (1 - .72 * b); } else if (o.visible) { spenti.set(o, true); o.visible = false; } }
    cielo.copy(GIORNO).lerp(SERA, Math.min(1, b * 2)).lerp(NOTTE, Math.max(0, b * 2 - 1)); foschia.color.copy(cielo); foschia.near = 220 - 150 * b; foschia.far = 900 - 520 * b; C.scena.background = cielo; C.scena.fog = foschia;
    prima.apply(this, a);
  };
  return { altezza: 0, passo() {}, togli() { C.scena.onBeforeRender = prima; for (const o of spenti.keys()) o.visible = true; for (const [o, i] of luci) o.intensity = i; C.scena.background = sfondo; C.scena.fog = nebbia; geos.forEach(g => g.dispose()); } };
}

window.Spedizioni.aggiungi('sanfabiano', {
  voce: 'La giornata del Tordino, 1460', anno: 1460,
  titolo: 'Il guado del Tordino, 22 luglio 1460', via: 'Al guado',
  presenta: 'Regno di Napoli, sotto il castello di San Flaviano. Di là dal Tordino c’è l’esercito di <b>Jacopo Piccinino</b>, con i baroni ribelli; di qua <b>Federico da Montefeltro</b>, e con lui Filippo da Gubbio. A te toccano dieci cavalieri, quattordici fanti e otto balestrieri.<br><br>Tieni il guado; quando fa buio, riporta indietro i tuoi.<br><br><small>Data, luogo, comandanti e l’esito (vinsero gli angioini) sono storici; che Filippo ci fosse lo dice una sola scheda. La tua parte, gli uomini e lo svolgersi qui sono inventati.</small>',
  comandi: '<b>W</b> al trotto, con <b>Maiusc</b> al galoppo · <b>S</b> indietro · il cavallo va dove guardi (<b>mouse</b> o <b>A D</b>)<br>al galoppo la lancia si abbassa da sé: punta il nemico · da fermo <b>clic</b> o <b>J</b> colpisce · <b>X</b> lancia o spada · <b>clic destro</b>, <b>K</b> o spazio para<br><b>1 2 3</b> gruppo · <b>Q</b> tieni (i cavalieri: con te) · <b>E R F</b> attacca · <b>G</b> carica · <b>Esc</b> pausa',
  arrivo: 'Si abbeverano i cavalli, e di là si muovono. In sella!',
  aiuto: 'Tieni i fanti sulla tua riva (<b>Q</b>) e colpisci chi è <b>nell’acqua</b>, dove va piano. Non inseguire di là: ci sono le loro lance e i balestrieri.',
  ordini: { cavalieri0: 'Con me' },
  obiettivo: c => c.esito ? (c.esito.vinta ? 'Li hai riportati indietro' : 'La giornata è perduta') : c.fase === 'ritirata' ? `Ripiega! Ancora ${Math.max(0, Math.round(c.lungoA(c.giocatore) + 58))} m, con almeno sei dei tuoi` : `Tieni il guado · fa buio tra ${Math.max(0, Math.ceil(MISCHIA.notte - c.tempo))} s`,
  linea: c => { const n = c.conta(); return `${n.loro.cavaliere} a cavallo · tuoi in piedi: ${n.fanti + n.balestrieri + n.cavalieri}`; },
  cedono: '',
  vinta: { titolo: 'La giornata è di Piccinino', testo: 'Il campo resta agli angioini, e nella notte il conte si ritira. Tu però hai riportato indietro i tuoi: non tutti possono dirlo.' },
  persa: { titolo: 'Non torni dal Tordino', caduto: 'Sei caduto al guado.', uomini: 'Dei tuoi non restano abbastanza per tenere insieme la squadra.', tempo: 'Ti perdi nel buio, lontano dagli altri.' },
  quota, altrove: true,
  prepara() { return { ...this, campo: seme => window.Cavallo.crea({ ...MISCHIA, seme }), scenario, veduta: { su: [0, 40], dist: 90, az: 0 } }; }
});
})();
