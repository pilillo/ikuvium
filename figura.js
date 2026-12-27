/* Protagonista e cavallo in terza persona, modellati a sezioni (nessun file esterno).
   Guardano verso -z; origine ai piedi. Restano figure provvisorie: senza scheletro né pelle unica. */
window.creaFigura = function (T3) {
/* aspetto: { tunica, cappuccio, calze, capelli, barba, scala, corporatura,
     veste: 'corta' | 'lunga', testa: 'cuffia' | 'velo' | 'cappuccio' | 'tonsura' | 'capo', grembiule: colore,
     manto, mulo,
     testa anche: 'cervelliera' | 'ferro' | 'elmo'; busto: 'gambesone' | 'usbergo'; imbottita: colore;
     scudo: 'mandorla' | 'triangolare' | 'tondo'; stemma: colore dello scudo; gualdrappa: colore;
     armi: ['lancia' | 'forcone' | 'roncola' | 'pietra' | 'balestra' | 'faretra' | 'pugnale' | 'spada'] };
   ciò che manca resta quello di base. Tipi pronti in creaFigura.MILIZIE (colori nostri, non stemmi storici) */
'use strict';
/* grana leggera, perché stoffa, cuoio e pelo non sembrino plastica */
const grana = (forza, riga) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); let s = 7;
  const caso = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const v = 255 - Math.floor(forza * (caso() * .7 + (riga && (x + y) % riga === 0 ? .6 : 0))); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 1, 1); }
  const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(3, 3); return t; };
const TRAMA = grana(60, 3), PELO = grana(45), CUOIAME = grana(55);
const tinta = c => new T3.Color(c).convertSRGBToLinear().multiplyScalar(1.25);
const mat = (c, map) => new T3.MeshLambertMaterial({ color: tinta(c), map: map || null });
const PELLE = mat('#a9755a'), TUNICA = mat('#6d2a1f', TRAMA), ORLO = mat('#3f1a14', TRAMA), CAPPUCCIO = mat('#3d4632', TRAMA), CALZE = mat('#3f382c', TRAMA), CUOIO = mat('#2e2015', CUOIAME), CAPELLI = mat('#2b1c10', PELO), LINO = mat('#b5a684', TRAMA), FERRO = mat('#6a665e'), NERO = mat('#14100c'),
  MANTO = mat('#5a3620', PELO), MUSO = mat('#2c1c12', PELO), CRINE = mat('#1a120c', PELO), ZOCCOLO = mat('#211b14'), SELLA = mat('#4a2414', CUOIAME), PANNO = mat('#6f5a2c', TRAMA), TELO = mat('#b5a684', TRAMA), VELO = mat('#b5a684', TRAMA);

const pezzo = (dove, geo, m, x = 0, y = 0, z = 0) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); dove.add(o); return o; };
const perno = (dove, x = 0, y = 0, z = 0) => { const g = new T3.Group(); g.position.set(x, y, z); dove.add(g); return g; };
const palla = (dove, m, x, y, z, rx, ry = rx, rz = rx) => { const o = pezzo(dove, new T3.SphereGeometry(1, 16, 12), m, x, y, z); o.scale.set(rx, ry, rz); return o; };
/* solido a sezioni ellittiche: ogni sezione è [centro x, y, z, semiasse a, semiasse b]; asse 'y' o 'z' */
function sezioni(dove, m, anelli, asse = 'y', lati = 16) {
  const p = [], uv = [], ix = [], n = lati + 1;
  anelli.forEach(([x, y, z, a, b], i) => { for (let k = 0; k <= lati; k++) { const t = k / lati * Math.PI * 2, c = Math.cos(t) * a, s = Math.sin(t) * b; p.push(x + c, y + (asse === 'z' ? s : 0), z + (asse === 'y' ? s : 0)); uv.push(k / lati, i / (anelli.length - 1)); } });
  for (let i = 1; i < anelli.length; i++) for (let k = 0; k < lati; k++) { const d = i * n + k, c = d - n; ix.push(c, d, c + 1, c + 1, d, d + 1); }
  for (const i of [0, anelli.length - 1]) { const [x, y, z] = anelli[i], o = p.length / 3; p.push(x, y, z); uv.push(.5, .5); for (let k = 0; k < lati; k++) ix.push(o, i * n + k, i * n + k + 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  /* il verso dei triangoli dipende da come salgono le sezioni: si disegnano le due facce */
  m.side = T3.DoubleSide; return pezzo(dove, g, m); // senza copie: vesti() cambia il colore una volta sola
}
/* segmento di arto che scende dal perno: raggi [distanza, raggio] */
const arto = (dove, m, profilo) => sezioni(dove, m, profilo.map(([y, r, z = 0]) => [0, -y, z, r, r]), 'y', 12);
const redine = (dove, a, b, r = .012) => { const A = new T3.Vector3(...a), B = new T3.Vector3(...b), d = B.clone().sub(A), o = pezzo(dove, new T3.CylinderGeometry(r, r, d.length(), 5), CUOIO); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()); return o; };

/* ---------- uomo, circa 1,72 ---------- */
const uomo = new T3.Group(), bacino = perno(uomo, 0, .92, 0), busto = perno(bacino);
sezioni(busto, TUNICA, [[0, -.3, 0, .235, .17], [0, -.16, 0, .2, .145], [0, .02, 0, .145, .105], [0, .12, 0, .155, .11], [0, .3, -.005, .19, .125], [0, .44, 0, .215, .11], [0, .52, 0, .16, .09], [0, .57, 0, .07, .065]]);
const orloCorto = sezioni(busto, ORLO, [[0, -.31, 0, .24, .174], [0, -.265, 0, .228, .166]]);
sezioni(busto, CUOIO, [[0, -.01, 0, .156, .116], [0, .05, 0, .158, .118]]);
pezzo(busto, new T3.BoxGeometry(.05, .045, .015), FERRO, 0, .02, -.12);
palla(busto, CUOIO, .14, -.07, -.1, .065, .08, .04); // scarsella
/* il ceraiolo di oggi: fascia rossa in vita e fazzoletto rosso al collo */
const ceraiolo = perno(busto), ROSSO = new T3.MeshLambertMaterial({ color: new T3.Color('#a8231d').convertSRGBToLinear(), side: T3.DoubleSide }); ceraiolo.visible = false;
sezioni(ceraiolo, ROSSO, [[0, -.03, 0, .166, .126], [0, .09, 0, .16, .116]]);
sezioni(ceraiolo, ROSSO, [[0, .52, 0, .09, .08], [0, .59, 0, .062, .066]]);
sezioni(ceraiolo, ROSSO, [[0, .36, -.128, .004, .004], [0, .52, -.095, .075, .012]]);
/* mantellina con cappuccio calato sulle spalle */
const mantellina = perno(busto);
sezioni(mantellina, CAPPUCCIO, [[0, .36, .01, .255, .17], [0, .46, .01, .24, .135], [0, .55, 0, .13, .105], [0, .6, 0, .068, .068]]);
sezioni(mantellina, CAPPUCCIO, [[0, .57, .07, .05, .03], [0, .5, .13, .12, .07], [0, .38, .155, .09, .045], [0, .25, .15, .02, .015]]);
sezioni(busto, PELLE, [[0, .55, 0, .052, .052], [0, .66, -.005, .048, .05]]);
const testa = perno(busto, 0, .71, -.008);
sezioni(testa, PELLE, [[0, -.085, -.035, .035, .035], [0, -.055, -.015, .068, .075], [0, 0, 0, .085, .098], [0, .06, .002, .086, .1], [0, .105, .005, .06, .072], [0, .122, .008, .015, .02]]);
const chioma = sezioni(testa, CAPELLI, [[0, -.06, .05, .065, .045], [0, 0, .028, .098, .088], [0, .065, .018, .097, .108], [0, .11, .012, .074, .086], [0, .138, .01, .02, .025]]);
const cuffia = sezioni(testa, LINO, [[0, .072, .008, .096, .11], [0, .11, .012, .082, .096], [0, .15, .022, .045, .055], [0, .165, .03, .008, .01]]); // cuffia
sezioni(testa, PELLE, [[0, .025, -.096, .008, .008], [0, -.012, -.108, .018, .016], [0, -.024, -.09, .014, .01]]);
for (const s of [-1, 1]) { palla(testa, NERO, s * .031, .014, -.092, .009, .006, .004); palla(testa, CAPELLI, s * .032, .032, -.093, .022, .005, .006); palla(testa, PELLE, s * .088, 0, .005, .012, .026, .018); }
const barba = palla(testa, CAPELLI, 0, -.052, -.066, .046, .03, .028);

/* copricapi e vesti da scambiare */
const velo = perno(testa);
sezioni(velo, VELO, [[0, -.19, .075, .15, .06], [0, -.08, .06, .125, .085], [0, .02, .035, .112, .1], [0, .09, .022, .104, .112], [0, .14, .018, .072, .085], [0, .158, .018, .012, .016]]);
const cappuccioSu = perno(testa);
sezioni(cappuccioSu, CAPPUCCIO, [[0, -.14, .06, .13, .095], [0, -.03, .045, .125, .11], [0, .07, .028, .112, .118], [0, .14, .032, .075, .09], [0, .175, .06, .012, .016]]);
const tonsura = perno(testa);
sezioni(tonsura, CAPELLI, [[0, -.02, .022, .098, .095], [0, .05, .016, .098, .11], [0, .075, .014, .092, .108]]);
palla(tonsura, PELLE, 0, .083, .006, .079, .042, .096);
const gonna = perno(bacino);
sezioni(gonna, TUNICA, [[0, -.84, 0, .27, .235], [0, -.55, 0, .262, .222], [0, -.3, 0, .248, .185], [0, -.12, 0, .205, .152], [0, 0, 0, .15, .11]]);
sezioni(gonna, ORLO, [[0, -.855, 0, .275, .24], [0, -.8, 0, .265, .23]]);
const grembiule = perno(bacino);
sezioni(grembiule, TELO, [[0, -.62, -.212, .15, .012], [0, -.3, -.195, .135, .012], [0, -.02, -.116, .11, .012], [0, .06, -.11, .1, .01]]);

const braccia = [-1, 1].map(s => {
  const spalla = perno(busto, s * .205, .45, 0); spalla.rotation.order = 'ZXY';
  arto(spalla, TUNICA, [[-.045, .02], [0, .068], [.14, .055], [.29, .046]]);
  const gomito = perno(spalla, 0, -.29, 0);
  palla(gomito, TUNICA, 0, 0, 0, .046);
  arto(gomito, TUNICA, [[0, .047], [.08, .048], [.23, .033]]);
  arto(gomito, PELLE, [[.22, .027], [.26, .023], [.29, .034], [.34, .03], [.365, .012]]);
  palla(gomito, PELLE, -s * .028, -.29, -.015, .013, .03, .013); // pollice
  return { spalla, gomito, s };
});
const gambe = [-1, 1].map(s => {
  const anca = perno(bacino, s * .095, -.02, 0); anca.rotation.order = 'ZXY';
  arto(anca, CALZE, [[-.02, .06], [.1, .088], [.28, .066], [.43, .052]]);
  const ginocchio = perno(anca, 0, -.43, 0);
  palla(ginocchio, CALZE, 0, 0, 0, .052);
  arto(ginocchio, CALZE, [[0, .052], [.11, .06, .008], [.26, .042]]);
  arto(ginocchio, CUOIO, [[.2, .05], [.34, .043], [.41, .045]]); // calzare alto
  const piede = perno(ginocchio, 0, -.42, 0);
  sezioni(piede, CUOIO, [[0, -.01, .065, .03, .035], [0, -.018, .02, .055, .052], [0, -.038, -.08, .054, .032], [0, -.048, -.16, .03, .02], [0, -.052, -.19, .008, .008]], 'z', 12);
  return { anca, ginocchio, piede, s };
});

/* ---------- cavallo: dorso a circa 1,45 ---------- */
const cavallo = new T3.Group(), corpo = perno(cavallo);
sezioni(corpo, MANTO, [[0, 1.2, -.82, .13, .17], [0, 1.14, -.7, .25, .3], [0, 1.1, -.45, .29, .34], [0, 1.08, -.1, .31, .335], [0, 1.1, .22, .3, .3], [0, 1.16, .48, .31, .31], [0, 1.18, .68, .28, .29], [0, 1.19, .84, .18, .21], [0, 1.2, .9, .03, .04]], 'z', 20);
const collo = perno(corpo, 0, 1.2, -.64);
sezioni(collo, MANTO, [[0, -.12, .06, .16, .27], [0, .08, -.1, .14, .23], [0, .3, -.27, .105, .17], [0, .48, -.4, .085, .125], [0, .57, -.47, .075, .1]]);
/* criniera: ciocche lungo il filo del collo */
for (let i = 0; i < 11; i++) { const t = i / 10, c = palla(collo, CRINE, (i % 2 ? .025 : -.012), .09 + t * .5, .11 - t * .42, .045 - t * .012, .11, .05); c.rotation.x = -.62; }
const capo = perno(collo, 0, .56, -.45); capo.rotation.x = -.62;
sezioni(capo, MANTO, [[0, .01, .11, .06, .07], [0, 0, .02, .115, .13], [0, -.02, -.13, .098, .11], [0, -.04, -.29, .062, .072]], 'z', 14);
sezioni(capo, MUSO, [[0, -.04, -.28, .064, .074], [0, -.048, -.39, .068, .07], [0, -.055, -.45, .045, .046], [0, -.058, -.47, .01, .01]], 'z', 14);
const orecchie = [];
for (const s of [-1, 1]) {
  orecchie.push(sezioni(perno(capo, s * .068, .09, .045), MANTO, [[0, 0, 0, .035, .02], [s * .014, .08, 0, .028, .014], [s * .022, .145, -.005, .003, .003]], 'y', 8).parent);
  palla(capo, NERO, s * .101, .025, -.06, .016, .019, .024); palla(capo, NERO, s * .045, -.035, -.445, .012, .02, .012);
  redine(capo, [s * .09, .08, 0], [s * .075, -.045, -.36]); redine(capo, [s * .09, .08, 0], [s * .105, -.04, -.04]);
}
redine(capo, [-.09, .08, 0], [.09, .08, 0]); sezioni(capo, CUOIO, [[0, -.047, -.355, .07, .076], [0, -.047, -.385, .072, .076]], 'z', 14);
sezioni(capo, CRINE, [[0, .14, .02, .025, .03], [0, .11, -.05, .045, .025], [0, .08, -.12, .01, .01]], 'z', 8); // ciuffo
const coda = perno(corpo, 0, 1.33, .82);
sezioni(coda, CRINE, [[0, .03, -.03, .04, .045], [0, -.08, .11, .075, .07], [0, -.36, .2, .105, .08], [0, -.66, .22, .08, .06], [0, -.88, .2, .012, .012]]);
/* sella, gualdrappa, sottopancia, staffe e redini */
sezioni(corpo, PANNO, [[0, 1.1, -.26, .318, .355], [0, 1.09, -.1, .33, .357], [0, 1.1, .22, .322, .325], [0, 1.12, .3, .31, .318]], 'z', 20);
sezioni(corpo, CUOIO, [[0, 1.08, -.19, .336, .364], [0, 1.08, -.11, .338, .366]], 'z', 20);
sezioni(corpo, SELLA, [[0, 1.5, -.24, .06, .05], [0, 1.46, -.17, .17, .055], [0, 1.43, 0, .2, .045], [0, 1.45, .17, .2, .065], [0, 1.51, .26, .12, .06], [0, 1.52, .29, .02, .02]], 'z', 16);
for (const s of [-1, 1]) {
  redine(corpo, [s * .2, 1.42, -.08], [s * .485, .9, -.25], .016);
  const staffa = pezzo(corpo, new T3.TorusGeometry(.065, .012, 6, 14), FERRO, s * .485, .845, -.25); staffa.rotation.y = .3 * s;
}
const zampe = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => {
  const dietro = sz > 0, alto = perno(cavallo, sx * .17, 1.02, dietro ? .6 : -.52);
  if (dietro) arto(alto, MANTO, [[-.18, .07, -.04], [0, .17, -.02], [.22, .1, .03], [.46, .056, .11]]);
  else arto(alto, MANTO, [[-.14, .08], [0, .13], [.22, .078], [.46, .05]]);
  const medio = perno(alto, 0, -.46, dietro ? .11 : 0);
  palla(medio, MANTO, 0, 0, 0, .055, .06, .062);
  arto(medio, dietro ? MANTO : MUSO, [[0, .048], [.1, .034, dietro ? -.02 : 0], [.3, .031, dietro ? -.07 : 0], [.4, .046, dietro ? -.08 : 0]]);
  const zoccolo = perno(medio, 0, -.4, dietro ? -.08 : 0);
  arto(zoccolo, MUSO, [[0, .044], [.07, .038, -.02]]);
  arto(zoccolo, ZOCCOLO, [[.065, .05, -.025], [.16, .075, -.035]]);
  return { alto, medio, dietro };
});

/* ---------- pezzi da milizia: si creano solo quando una figura li indossa ---------- */
/* equipaggiamento indicativo, da verificare: vedi docs/milizie.md */
const trama = disegna => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); disegna(g); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; return t; };
const MAGLIE = trama(g => { g.strokeStyle = '#555'; g.lineWidth = 2; for (let y = 0; y <= 64; y += 8) for (let x = 0; x <= 64; x += 8) { g.beginPath(); g.arc(x + (y / 8 % 2) * 4, y, 3.4, 0, Math.PI * 2); g.stroke(); } });
MAGLIE.repeat.set(5, 4);
const TRAPUNTA = trama(g => { g.fillStyle = '#8a8a8a'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 3, 64); });
TRAPUNTA.repeat.set(4, 1);
const MAGLIA = mat('#77756f', MAGLIE), IMBOTTITA = mat('#8d7b55', TRAPUNTA), ACCIAIO = mat('#82807a'), LEGNO = mat('#4d3620', CUOIAME), CAMPO = mat('#6d2a1f', TRAMA), PIETRA = mat('#77706a', PELO), GUALDRAPPA = mat('#6d2a1f', TRAMA);
const asta = (dove, m, r, da, a, x = 0, z = 0) => pezzo(dove, new T3.CylinderGeometry(r, r, a - da, 8), m, x, (da + a) / 2, z);
const scatola = (dove, m, lx, ly, lz, x = 0, y = 0, z = 0) => pezzo(dove, new T3.BoxGeometry(lx, ly, lz), m, x, y, z);
const sbalzo = (dove, contorno, m) => { const f = new T3.Shape(); contorno(f); m.side = T3.DoubleSide; return pezzo(dove, new T3.ExtrudeGeometry(f, { depth: .022, bevelEnabled: false, curveSegments: 10 }), m); };

/* corazze: coprono busto e braccia senza toccare la tunica sotto */
const corazza = (m, orlo, gonfio) => () => {
  const k = gonfio, q = [];
  const g = perno(busto); q.push(g);
  sezioni(g, m, [[0, -orlo, 0, .245 * k, .18 * k], [0, -.16, 0, .207 * k, .153 * k], [0, .02, 0, .152 * k, .113 * k], [0, .12, 0, .163 * k, .118 * k], [0, .3, -.005, .198 * k, .133 * k], [0, .44, 0, .224 * k, .12 * k], [0, .53, 0, .168 * k, .1 * k], [0, .585, 0, .072 * k, .07 * k]]);
  sezioni(g, CUOIO, [[0, -.01, 0, .166 * k, .128 * k], [0, .05, 0, .168 * k, .13 * k]]);
  for (const b of braccia) {
    const su = perno(b.spalla), giu = perno(b.gomito); q.push(su, giu);
    arto(su, m, [[-.05, .022], [0, .078], [.14, .064], [.29, .055]]);
    palla(giu, m, 0, 0, 0, .054);
    arto(giu, m, [[0, .056], [.08, .057], [.225, .041]]);
  }
  return q;
};
const camaglio = () => { const g = perno(testa); sezioni(g, MAGLIA, [[0, -.19, .02, .17, .125], [0, -.12, .015, .11, .105], [0, -.075, .03, .1, .09], [0, 0, .045, .105, .085], [0, .07, .012, .1, .112]]); return [g]; };
const calotta = (profilo, extra) => () => { const g = perno(testa); sezioni(g, ACCIAIO, profilo); if (extra) extra(g); return [g]; };
const braccio = i => braccia[i].gomito; // 0 sinistro, 1 destro
const impugna = i => { const g = perno(braccio(i), 0, -.315, -.01); g.rotation.order = 'XYZ'; return g; };
const scudo = contorno => () => {
  const g = perno(braccio(0), -.075, -.2, -.02); g.rotation.order = 'XYZ';
  const faccia = perno(g); faccia.rotation.y = .9; // di tre quarti, verso il nemico
  sbalzo(faccia, contorno, CAMPO).position.z = -.085;
  palla(faccia, ACCIAIO, 0, .02, -.098, .055, .055, .03);
  return [g];
};

const PEZZI = {
  cervelliera: calotta([[0, .052, .004, .103, .117], [0, .1, .006, .097, .11], [0, .15, .008, .068, .08], [0, .178, .01, .01, .012]]),
  ferro: calotta([[0, .058, .004, .19, .2], [0, .07, .004, .182, .192], [0, .082, .005, .106, .12], [0, .14, .008, .086, .1], [0, .178, .01, .045, .055], [0, .19, .01, .008, .01]]),
  elmo: calotta([[0, .045, .004, .104, .118], [0, .1, .004, .096, .11], [0, .17, .006, .056, .064], [0, .235, .01, .006, .007]], g => scatola(g, ACCIAIO, .022, .095, .012, 0, .012, -.117)),
  camaglio,
  gambesone: corazza(IMBOTTITA, .37, 1.07),
  usbergo: corazza(MAGLIA, .4, 1.02),
  mandorla: scudo(f => { f.moveTo(0, -.66); f.quadraticCurveTo(.25, -.15, .23, .14); f.quadraticCurveTo(.2, .34, 0, .34); f.quadraticCurveTo(-.2, .34, -.23, .14); f.quadraticCurveTo(-.25, -.15, 0, -.66); }),
  triangolare: scudo(f => { f.moveTo(0, -.4); f.quadraticCurveTo(.25, -.12, .24, .24); f.lineTo(-.24, .24); f.quadraticCurveTo(-.25, -.12, 0, -.4); }),
  tondo: scudo(f => f.absarc(0, 0, .25, 0, Math.PI * 2)),
  lancia: () => { const g = impugna(1); asta(g, LEGNO, .018, -.95, 1.35); pezzo(g, new T3.ConeGeometry(.035, .24, 6), ACCIAIO, 0, 1.47, 0).scale.z = .4; return [g]; },
  forcone: () => { const g = impugna(1); asta(g, LEGNO, .019, -.95, .85); scatola(g, FERRO, .2, .025, .025, 0, .855); for (const x of [-.09, 0, .09]) asta(g, FERRO, .008, .85, 1.12, x); return [g]; },
  roncola: () => { const g = impugna(1); asta(g, LEGNO, .02, -.1, .2); scatola(g, ACCIAIO, .012, .24, .05, 0, .32, -.005); scatola(g, ACCIAIO, .012, .045, .075, 0, .44, -.05); return [g]; },
  pietra: () => { const g = impugna(1); palla(g, PIETRA, 0, -.02, -.025, .075, .06, .065); return [g]; },
  balestra: () => {
    const g = perno(busto, 0, .15, -.36); g.rotation.x = -.12;
    scatola(g, LEGNO, .055, .055, .6, 0, 0, -.05);
    for (const s of [-1, 1]) { const f = scatola(g, CUOIO, .3, .028, .035, s * .14, 0, -.3); f.rotation.y = -s * .3; redine(g, [s * .28, 0, -.255], [0, .032, -.1], .005); }
    const staffa = pezzo(g, new T3.TorusGeometry(.05, .009, 6, 12), FERRO, 0, 0, -.39); staffa.rotation.x = Math.PI / 2;
    return [g];
  },
  faretra: () => { const g = perno(bacino, .2, -.04, .06); g.rotation.x = -.35; sezioni(g, CUOIO, [[0, -.36, 0, .045, .035], [0, .06, 0, .075, .055]]); for (let i = 0; i < 5; i++) { const x = (i - 2) * .024, z = (i % 2) * .025 - .012; asta(g, LEGNO, .006, .02, .17, x, z); scatola(g, LINO, .022, .05, .004, x, .15, z); } return [g]; },
  pugnale: () => { const g = perno(bacino, .1, -.02, -.155); g.rotation.z = -.35; scatola(g, CUOIO, .035, .22, .018, 0, -.08); scatola(g, FERRO, .075, .014, .025, 0, .035); asta(g, LEGNO, .013, .04, .12); return [g]; },
  spada: () => { const g = perno(bacino, -.24, -.02, .02); g.rotation.x = -.5; scatola(g, CUOIO, .022, .82, .06, 0, -.4); scatola(g, FERRO, .03, .025, .2, 0, .025); asta(g, CUOIO, .016, .035, .17); palla(g, FERRO, 0, .19, 0, .027); return [g]; },
  gualdrappa: () => { const g = perno(corpo); sezioni(g, GUALDRAPPA, [[0, .98, -.86, .2, .33], [0, .9, -.7, .31, .5], [0, .92, -.4, .325, .48], [0, .94, .1, .34, .46], [0, .9, .55, .345, .53], [0, .96, .82, .27, .43], [0, 1.02, .93, .1, .24]], 'z', 20); return [g]; },
};
const fatti = {};
let indosso = new Set();
function indossa(nomi) {
  indosso = new Set(nomi.filter(n => PEZZI[n]));
  for (const n of indosso) if (!fatti[n]) fatti[n] = PEZZI[n]();
  for (const n in fatti) fatti[n].forEach(o => o.visible = indosso.has(n));
}
/* le braccia armate smettono di dondolare e le armi restano dritte */
function armati(inSella) {
  const [sin, des] = braccia, asta = indosso.has('lancia') || indosso.has('forcone'), corto = indosso.has('roncola') || indosso.has('pietra');
  const scudoNome = ['mandorla', 'triangolare', 'tondo'].find(n => indosso.has(n));
  if ((gruppo.userData.spinge || gruppo.parent && gruppo.parent.userData.spinge /* dentro la figura ricca */) && !inSella) braccia.forEach(b => { b.spalla.rotation.set(.34, 0, b.s * .14); b.gomito.rotation.x = .24; }); /* le mani sulle stanghe */
  if (indosso.has('balestra')) braccia.forEach(b => { b.spalla.rotation.set(.25, 0, -b.s * .17); b.gomito.rotation.x = 1.2; });
  if (asta) { des.spalla.rotation.set(inSella ? .35 : .12, 0, .13); des.gomito.rotation.x = 1.1; }
  if (corto) { des.spalla.rotation.x = .2; des.gomito.rotation.x = .75; }
  if (scudoNome) { sin.spalla.rotation.set(inSella ? .42 : .15, 0, -.14); sin.gomito.rotation.x = .95; }
  const dritto = (nome, b, piega = 0) => { if (indosso.has(nome)) fatti[nome][0].rotation.x = -(b.spalla.rotation.x + b.gomito.rotation.x + busto.rotation.x * (nome === scudoNome ? .5 : 1)) + piega; };
  dritto('lancia', des); dritto('forcone', des); dritto('roncola', des, -.25); if (scudoNome) dritto(scudoNome, sin);
}

/* ombra finta: le ombre vere si ricalcolano di rado */
const ombra = new T3.Mesh(new T3.CircleGeometry(.5, 20), new T3.MeshBasicMaterial({ color: 0, transparent: true, opacity: .28, depthWrite: false }));
ombra.rotation.x = -Math.PI / 2; ombra.position.y = .03;

const gruppo = new T3.Group(); gruppo.add(uomo, cavallo, ombra); gruppo.visible = false;
let fase = 0, tempo = 0, lunga = false;
/* v in m/s; in sella il cavaliere sta seduto e il cavallo muove le zampe */
function posa(v, dt, inSella, solo) { // solo: il cavallo senza nessuno in groppa
  uomo.visible = !solo; if (solo) inSella = true;
  const galoppo = v > 8, falcata = inSella ? (galoppo ? 3.8 : 2.4) : (v > 6 ? 2.6 : 1.7), mosso = v > .1;
  tempo += dt; fase = mosso ? fase + dt * v / falcata * Math.PI * 2 : 0;
  const s = Math.sin(fase), amp = Math.min(1, v / 4), falda = lunga ? .5 : 1;
  gonna.visible = lunga && !inSella; orloCorto.visible = !gonna.visible && !ceraiolo.visible; grembiule.visible = conGrembiule && !inSella;
  cavallo.visible = inSella; ombra.scale.set(inSella ? 1.1 : .7, inSella ? 2.4 : .7, 1);
  if (inSella) {
    const sfasa = galoppo ? [0, .7, Math.PI, Math.PI + .7] : v < 3 ? [0, Math.PI, Math.PI * 1.5, Math.PI * .5] : [0, Math.PI, Math.PI, 0]; // al passo una zampa alla volta
    zampe.forEach((z, i) => {
      const f = fase + sfasa[i], oscilla = mosso ? Math.sin(f) * (galoppo ? .65 : .4) * amp : 0, piega = mosso ? Math.max(0, Math.cos(f)) * (galoppo ? 1.35 : .85) * amp : 0;
      z.alto.rotation.x = oscilla; z.medio.rotation.x = z.dietro ? piega * .75 : -piega; // davanti il ginocchio piega indietro
    });
    const su = mosso ? Math.abs(s) * (galoppo ? .13 : v < 3 ? .025 : .06) : 0; corpo.position.y = su;
    collo.rotation.x = mosso ? Math.sin(fase * (galoppo ? 1 : 2)) * .07 - (galoppo ? .22 : 0) : Math.sin(tempo * .7) * .02;
    coda.rotation.x = mosso ? -(galoppo ? .8 : .3) - s * .1 : 0;
    uomo.position.set(0, .62 + su * 1.15, .03); bacino.position.y = .92; busto.rotation.x = galoppo ? -.38 : mosso ? -.1 : -.02;
    testa.rotation.x = -busto.rotation.x * .7;
    gambe.forEach(g => { g.anca.rotation.set(.85, 0, g.s * .55); g.ginocchio.rotation.x = -1.05; g.piede.rotation.x = .2; });
    braccia.forEach(b => { b.spalla.rotation.set(.42 + (galoppo ? .3 : 0), 0, b.s * .1); b.gomito.rotation.x = .95; });
    armati(true);
  } else {
    const corsa = v > 6;
    uomo.position.set(0, 0, 0); bacino.position.y = .92 + (mosso ? Math.abs(Math.cos(fase)) * (corsa ? .07 : .035) - .02 : 0);
    busto.rotation.x = -Math.min(.22, v * .022) + (mosso ? 0 : Math.sin(tempo * 1.6) * .008); busto.rotation.y = mosso ? s * .08 * amp : 0; testa.rotation.x = -busto.rotation.x * .6;
    gambe.forEach((g, i) => { const f = fase + i * Math.PI, a = Math.sin(f) * (corsa ? .85 : .55) * amp * falda;
      g.anca.rotation.set(a, 0, g.s * .015); g.ginocchio.rotation.x = mosso ? -Math.max(0, Math.cos(f)) * (corsa ? 1.6 : 1) * amp * falda - .06 : 0; g.piede.rotation.x = mosso ? Math.cos(f) * .12 : 0; });
    braccia.forEach((b, i) => { const a = Math.sin(fase + i * Math.PI) * (corsa ? .9 : .45) * amp;
      b.spalla.rotation.set(-a, 0, b.s * .09); b.gomito.rotation.x = .18 + (corsa ? 1.1 : .12 * amp); });
    armati(false);
  }
}
const BASE = { tunica: '#6d2a1f', cappuccio: '#3d4632', calze: '#3f382c', capelli: '#2b1c10', barba: 1, scala: 1, corporatura: 1, veste: 'corta', testa: 'cuffia', grembiule: null, manto: '#5a3620', mulo: false,
  busto: null, imbottita: '#8d7b55', scudo: null, stemma: null, armi: [], gualdrappa: null };
let conGrembiule = false;
function vesti(aspetto) {
  const a = { ...BASE, ...aspetto };
  for (const [m, c] of [[TUNICA, a.tunica], [CAPPUCCIO, a.cappuccio], [CALZE, a.calze], [CAPELLI, a.capelli]]) m.color.copy(tinta(c));
  ORLO.color.copy(tinta(a.tunica)).multiplyScalar(.45);
  barba.visible = a.barba > 0; barba.scale.set(.046 * a.barba, .03 * a.barba, .028 * a.barba); uomo.scale.set(a.scala * a.corporatura, a.scala, a.scala * a.corporatura);
  lunga = a.veste === 'lunga'; gonna.visible = lunga; ceraiolo.visible = !!a.ceraiolo; orloCorto.visible = !lunga && !a.ceraiolo; conGrembiule = !!a.grembiule; grembiule.visible = conGrembiule; if (a.grembiule) TELO.color.copy(tinta(a.grembiule));
  cuffia.visible = a.testa === 'cuffia'; velo.visible = a.testa === 'velo'; cappuccioSu.visible = a.testa === 'cappuccio'; tonsura.visible = a.testa === 'tonsura';
  mantellina.visible = !a.busto && !a.ceraiolo;
  chioma.visible = a.testa === 'cuffia' || a.testa === 'capo' || ((a.testa === 'cervelliera' || a.testa === 'ferro') && a.busto !== 'usbergo');
  IMBOTTITA.color.copy(tinta(a.imbottita)); CAMPO.color.copy(tinta(a.stemma || a.tunica)); if (a.gualdrappa) GUALDRAPPA.color.copy(tinta(a.gualdrappa));
  const calze = a.busto === 'usbergo' ? MAGLIE : TRAMA; if (CALZE.map !== calze) { CALZE.map = calze; CALZE.needsUpdate = true; }
  const elmato = a.testa === 'cervelliera' || a.testa === 'ferro' || a.testa === 'elmo';
  indossa([elmato && a.testa, elmato && a.busto === 'usbergo' && 'camaglio', a.busto, a.scudo, ...a.armi, a.gualdrappa && 'gualdrappa']);
  MANTO.color.copy(tinta(a.manto)); const m = a.mulo; cavallo.scale.setScalar(m ? .92 : 1); orecchie.forEach(o => o.scale.set(1, m ? 1.8 : 1, 1));
}
vesti();
return { gruppo, posa, vesti };
};
/* aspetti pronti per le milizie di priorità 1; si possono ritoccare con { ...MILIZIE.fante, stemma: '#...' }.
   Il cavaliere va posato con inSella = true per averlo a cavallo. */
window.creaFigura.MILIZIE = {
  popolano: { tunica: '#77684a', cappuccio: '#4f4636', testa: 'cuffia', armi: ['forcone'] },
  fante: { tunica: '#6d2a1f', testa: 'ferro', busto: 'gambesone', scudo: 'mandorla', armi: ['lancia'] },
  balestriere: { tunica: '#3d4632', testa: 'cervelliera', busto: 'gambesone', imbottita: '#77603e', armi: ['balestra', 'faretra', 'pugnale'] },
  cavaliere: { tunica: '#2f3b52', calze: '#77756f', testa: 'elmo', busto: 'usbergo', scudo: 'mandorla', armi: ['lancia', 'spada'], manto: '#4a2c1a' },
};
