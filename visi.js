/* Ikuvium · visi diversi dallo stesso modello, solo per le figure ricche (qualità alta).
   Il modello (tools/blender/testa_alta.py) porta con sé barba, capelli e copricapi: ogni punto dice a quale parte appartiene
   nella seconda mappa uv. Qui si sceglie che cosa mostrare e di che colore, e un campo di spostamenti cambia i lineamenti.
   Visi.applica(radice, chi, n): chi = 'uomo' | 'donna' | 'bambino' | 'anziano'; n sceglie il viso (0 = i lineamenti del modello).
   Misure in metri nella posa di riposo, y in alto, il viso guarda verso -z. I lineamenti sono inventati. */
(function () {
'use strict';
const PELLE = 1, IRIDE = 3, CIGLIA = 4, BARBA = 5, CUFFIA = 8, CORTI = 9, LUNGHI = 10, BERRETTA = 11, CAPPUCCIO = 12, VELO = 13;
/* colori lineari */
const NERO = [.020, .014, .011], CASTANO = [.055, .028, .014], CHIARO = [.13, .072, .034], ROSSO = [.19, .058, .018], BIONDO = [.30, .19, .085], GRIGIO = [.21, .19, .165], BIANCO = [.52, .49, .44];
const BRUNI = [.085, .038, .014], NOCCIOLA = [.17, .095, .035], VERDI = [.13, .155, .07], AZZURRI = [.13, .21, .30], GRIGI = [.18, .205, .21];
/* cranio, mascella, zigomi, guance: quota di larghezza · mento: [in basso, in avanti] · naso: [in avanti, in basso, larghezza, gobba]
   occhi: [distanza, grandezza, altezza, inclinazione] · ciglia: altezza delle sopracciglia · fronte: arcata sporgente · lungo: allunga il viso
   bocca: larghezza · labbra: spessore · storto: asimmetria · eta: 0-1, rughe e pelle che cede · irto: spessore delle sopracciglia
   barba: 'no' | 'ombra' | 'baffi' | 'pizzo' | 'corta' | 'piena' | 'lunga' · capo: parti da mostrare · calvo: 0 | 1 stempiato | 2 solo la corona */
const BASE = { cranio: 0, mascella: 0, zigomi: 0, guance: 0, mento: [0, 0], naso: [0, 0, 0, 0], occhi: [0, 0, 0, 0], ciglia: 0, fronte: 0, lungo: 0, bocca: 0, labbra: 0, storto: 0, eta: .15, irto: 1, pelle: [1, 1, 1], pelo: CASTANO, iride: BRUNI, barba: 'corta', capo: [CUFFIA], calvo: 0, panno: [.10, .05, .03], velo: [1, 1, 1], taglia: 1 };
const fa = L => L.map(v => ({ ...BASE, ...v }));
const UOMO = fa([
  { cranio: .05, mascella: .17, zigomi: .06, guance: .10, mento: [-.003, .003], naso: [-.004, 0, .42, 0], occhi: [.0012, -.06, 0, -.02], ciglia: -.003, fronte: .003, lungo: -.05, bocca: .14, eta: .45, irto: 1.5, pelle: [.86, .79, .74], pelo: NERO, barba: 'piena', capo: [CORTI], taglia: .98 },
  { cranio: -.05, mascella: -.15, zigomi: -.03, guance: -.16, mento: [.009, .004], naso: [.010, .005, -.20, .0035], occhi: [-.0012, 0, .001, .05], ciglia: .003, lungo: .09, bocca: -.10, labbra: -.25, eta: .3, irto: .7, pelle: [1.10, 1.08, 1.08], pelo: ROSSO, iride: VERDI, barba: 'no', capo: [LUNGHI], taglia: 1.03 },
  { cranio: .03, mascella: .08, zigomi: .10, guance: .22, mento: [-.005, -.005], naso: [-.006, -.005, .28, -.002], occhi: [.001, .08, 0, 0], ciglia: .002, lungo: -.08, bocca: .06, labbra: .25, eta: 0, pelle: [1.10, 1.02, .97], pelo: BIONDO, iride: AZZURRI, barba: 'ombra', capo: [CUFFIA], taglia: .96 },
  { cranio: -.02, mascella: -.05, zigomi: .10, guance: -.26, mento: [.004, .008], naso: [.007, .008, .10, .004], occhi: [0, -.10, -.001, -.06], ciglia: -.003, fronte: .0035, lungo: .04, bocca: .03, labbra: -.4, storto: .5, eta: .95, irto: 1.3, pelle: [.84, .74, .67], pelo: GRIGIO, iride: GRIGI, barba: 'lunga', capo: [CORTI], calvo: 2, taglia: .97 },
  { cranio: .02, mascella: .03, zigomi: -.05, guance: 0, mento: [.004, -.002], naso: [.006, -.001, .05, .001], occhi: [.0015, .02, .001, .03], ciglia: .001, lungo: .03, bocca: -.05, labbra: .1, eta: .1, pelle: [1, .96, .94], pelo: CASTANO, iride: NOCCIOLA, barba: 'baffi', capo: [CORTI, BERRETTA], panno: [.17, .025, .02], taglia: 1.02 },
  { cranio: .04, mascella: .12, zigomi: .02, guance: .30, mento: [.001, -.003], naso: [.002, .003, .50, 0], occhi: [.0005, -.10, -.001, -.04], ciglia: -.001, fronte: .001, lungo: -.03, bocca: .10, labbra: .15, eta: .6, irto: 1.2, pelle: [1.12, .90, .84], pelo: GRIGIO, iride: AZZURRI, barba: 'no', capo: [CORTI], calvo: 1, taglia: .99 },
  { cranio: -.04, mascella: -.10, zigomi: .06, guance: -.10, mento: [.003, .003], naso: [.002, -.003, -.10, 0], occhi: [-.001, .10, 0, .08], ciglia: .001, lungo: .02, bocca: .02, labbra: .3, eta: 0, irto: 1.1, pelle: [.76, .66, .58], pelo: NERO, barba: 'pizzo', capo: [LUNGHI, BERRETTA], panno: [.03, .06, .09], taglia: 1 },
  { cranio: 0, mascella: .10, zigomi: .02, guance: -.08, mento: [.006, .006], naso: [.004, .002, .12, .0045], occhi: [0, -.05, .001, 0], ciglia: -.002, fronte: .003, lungo: .05, bocca: .08, labbra: -.2, storto: -.7, eta: .5, irto: 1.4, pelle: [.92, .85, .80], pelo: CHIARO, iride: GRIGI, barba: 'piena', capo: [CAPPUCCIO], panno: [.055, .075, .035], taglia: 1.03 },
  { cranio: .02, mascella: .02, zigomi: .04, guance: .06, mento: [-.002, .001], naso: [-.002, 0, .02, .002], occhi: [.001, .04, .001, .02], ciglia: .002, lungo: -.01, bocca: 0, labbra: .05, storto: .3, eta: .2, pelle: [1.03, .97, .92], pelo: CHIARO, iride: VERDI, barba: 'corta', capo: [LUNGHI], taglia: 1.01 }]);
const DONNA = fa([
  { cranio: -.02, mascella: -.08, zigomi: .02, mento: [-.004, -.002], naso: [-.006, -.004, -.12, -.001], occhi: [.0005, .14, 0, .03], ciglia: .003, lungo: -.04, bocca: .06, labbra: .3, eta: 0, pelle: [1.12, 1.08, 1.05], pelo: CASTANO, velo: [1, .97, .90], taglia: .98 },
  { mascella: .05, zigomi: .06, guance: .30, mento: [-.004, -.004], naso: [-.005, -.003, .18, 0], occhi: [.0015, .04, 0, 0], ciglia: .001, lungo: -.07, bocca: .10, labbra: .1, eta: .45, irto: 1.2, pelle: [1.04, .92, .85], pelo: NERO, velo: [.62, .50, .34], taglia: .96 },
  { cranio: -.05, mascella: -.12, zigomi: -.02, guance: -.10, mento: [.003, .002], naso: [.002, .001, -.22, .002], occhi: [0, .08, .001, .06], ciglia: .004, lungo: .05, bocca: 0, labbra: .15, eta: .05, irto: .7, pelle: [1.16, 1.14, 1.13], pelo: ROSSO, iride: VERDI, capo: [LUNGHI], velo: null, taglia: 1.02 },
  { mascella: 0, zigomi: .09, guance: -.22, mento: [.002, .004], naso: [.005, .004, .02, .003], occhi: [-.0005, -.06, -.001, -.06], ciglia: -.001, fronte: .001, lungo: .02, bocca: .05, labbra: -.35, eta: .95, pelle: [.90, .80, .73], pelo: GRIGIO, iride: GRIGI, velo: [.32, .36, .40], taglia: .95 },
  { cranio: .01, mascella: -.04, zigomi: .07, guance: .08, mento: [-.002, 0], naso: [-.002, -.002, .10, 0], occhi: [.001, .12, 0, .08], ciglia: .002, lungo: -.02, bocca: .12, labbra: .5, eta: .05, irto: 1.2, pelle: [.80, .69, .60], pelo: NERO, capo: [LUNGHI], velo: null, taglia: .99 },
  { cranio: .02, mascella: -.02, zigomi: 0, guance: .14, mento: [-.002, .001], naso: [-.004, -.004, -.05, -.002], occhi: [.001, .08, .001, 0], ciglia: .003, lungo: 0, bocca: .02, labbra: .2, eta: .1, irto: .8, pelle: [1.13, 1.04, .98], pelo: BIONDO, iride: AZZURRI, velo: [.80, .52, .26], taglia: 1 }]);
const BIMBO = { mento: [-.012, -.002], naso: [-.002, -.004, -.16, -.001], eta: 0, irto: .7, labbra: .2 };
const BAMBINO = fa([
  { ...BIMBO, mascella: .05, zigomi: .06, guance: 0.30, occhi: [.0015, 0.36, -.002, 0], ciglia: .003, lungo: -0.15, bocca: -.10, pelle: [1.12, 1.05, 1.01], pelo: CASTANO, capo: [LUNGHI] },
  { ...BIMBO, mascella: .08, zigomi: .10, guance: 0.39, naso: [-.003, -.004, .02, -.001], occhi: [.0025, 0.32, -.002, -.02], ciglia: .003, lungo: -0.18, bocca: -.04, pelle: [1, .90, .83], pelo: NERO, capo: [CORTI] },
  { ...BIMBO, cranio: -.02, mascella: -.02, zigomi: .02, guance: 0.22, occhi: [.0008, 0.38, -.002, .04], ciglia: .004, lungo: -0.12, bocca: -.12, pelle: [1.18, 1.13, 1.10], pelo: BIONDO, iride: AZZURRI, capo: [LUNGHI] },
  { ...BIMBO, mascella: .02, zigomi: .04, guance: 0.26, naso: [-.001, -.005, -.10, -.001], occhi: [.001, 0.34, -.002, .03], ciglia: .003, lungo: -0.14, bocca: -.06, pelle: [1.14, 1.02, .96], pelo: ROSSO, iride: VERDI, capo: [CORTI] },
  { ...BIMBO, mascella: .04, zigomi: .07, guance: 0.32, occhi: [.002, 0.32, -.002, 0], ciglia: .003, lungo: -0.16, bocca: -.08, pelle: [.84, .73, .65], pelo: NERO, iride: NOCCIOLA, capo: [CUFFIA] }]);
const ANZIANO = fa([
  { cranio: .03, mascella: .06, guance: -.10, naso: [.002, .005, .35, 0], occhi: [0, -.12, -.001, -.08], ciglia: -.003, fronte: .003, labbra: -.4, eta: 1, irto: 1.6, pelle: [.95, .84, .78], pelo: BIANCO, iride: AZZURRI, barba: 'lunga', capo: [CORTI], calvo: 2 },
  { cranio: -.04, mascella: -.12, zigomi: .06, guance: -.34, mento: [.004, .008], naso: [.009, .008, .02, .004], occhi: [-.001, -.08, -.001, -.05], ciglia: -.001, fronte: .002, lungo: .06, labbra: -.6, storto: .6, eta: 1, irto: 1.1, pelle: [1.04, .95, .90], pelo: BIANCO, iride: GRIGI, barba: 'ombra', capo: [CUFFIA] },
  { mascella: .03, zigomi: .03, guance: .12, naso: [.001, .003, .22, .002], occhi: [.001, -.10, 0, -.08], ciglia: -.002, lungo: -.03, labbra: -.3, eta: .85, irto: 1.4, pelle: [.86, .75, .68], pelo: GRIGIO, barba: 'piena', capo: [CORTI, BERRETTA], panno: [.06, .045, .035] },
  { cranio: -.02, mascella: -.05, guance: -.20, mento: [.003, .005], naso: [.006, .004, .10, .003], occhi: [0, -.08, 0, -.05], ciglia: -.002, fronte: .002, lungo: .03, labbra: -.4, storto: -.5, eta: .95, irto: 1.2, pelle: [.98, .88, .82], pelo: GRIGIO, iride: NOCCIOLA, barba: 'baffi', capo: [CAPPUCCIO], panno: [.09, .06, .04] }]);
/* i frati: gli stessi uomini, con la tonsura */
const FRATE = UOMO.map((v, i) => ({ ...v, capo: i === 7 ? [CAPPUCCIO] : [CORTI], calvo: 3, barba: ['no', 'no', 'ombra', 'corta', 'no', 'no', 'corta', 'ombra', 'no'][i], panno: [.095, .058, .034] }));
/* tinte delle mantelline: lane non tinte, robbia, guado, erba */
const MANTI = [[1, 1, 1], [.42, .30, .20], [.50, .16, .11], [.17, .26, .32], [.30, .34, .16], [.62, .50, .32], [.24, .20, .18]];
const VISI = { frate: FRATE, uomo: UOMO, donna: DONNA, bambino: BAMBINO, anziano: ANZIANO };
const COMUNE = { ...BASE };
/* il ragazzo è rimpicciolito, con la testa ingrandita attorno al collo (gente.py) */
const TESTA = { bambino: 1.28 }, STATURA = { bambino: .66 };

const sfuma = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, camp = (x, c, r) => Math.exp(-(((x - c) / r) ** 2));
/* x, y, f (in avanti) -> scostamenti */
function sposta(v, x, y, f, o) {
  const s = x < 0 ? -1 : 1, ax = Math.abs(x), viso = sfuma(-.02, .04, f), dentro = sfuma(1.485, 1.53, y), davanti = sfuma(.03, .06, f); let dx = 0, dy = 0, df = 0;
  dx += x * (v.cranio * dentro + v.mascella * camp(y, 1.545, .032) * sfuma(1.49, 1.52, y) + v.zigomi * camp(y, 1.606, .020) * viso);
  dx += s * .020 * v.guance * camp(y, 1.578, .020) * camp(ax, .046, .020) * viso; df += .012 * v.guance * camp(y, 1.580, .018) * camp(ax, .034, .014) * davanti;
  dy += .55 * (y - 1.627) * v.lungo * dentro * (1 - sfuma(1.66, 1.72, y));
  if (f > .02) {
    const m = camp(y, 1.530, .019) * camp(x, 0, .032) * sfuma(.03, .07, f); dy -= .45 * v.mento[0] * m; df += v.mento[1] * m;
    const n = camp(x, 0, .017) * camp(y, 1.594, .020) * sfuma(.074, .098, f); df += v.naso[0] * n; dy -= v.naso[1] * n; dx += x * v.naso[2] * camp(x, 0, .022) * camp(y, 1.589, .012) * sfuma(.070, .086, f) + v.storto * .0022 * n;
    df += v.naso[3] * camp(x, 0, .009) * camp(y, 1.614, .009) * sfuma(.070, .082, f);
    const b = camp(ax, 0, .030) * camp(y, 1.565, .013) * sfuma(.055, .070, f); dx += x * v.bocca * b; dy += (y - 1.565) * v.labbra * .5 * camp(ax, 0, .022) * camp(y, 1.565, .009) * sfuma(.066, .074, f) + v.storto * x * .11 * b;
    const e = camp(ax, .0315, .020) * camp(y, 1.627, .015) * sfuma(.035, .055, f); dx += s * (v.occhi[0] + (ax - .0315) * v.occhi[1]) * e; dy += (v.occhi[2] + (y - 1.627) * v.occhi[1] + (ax - .0315) * v.occhi[3] * 1.5) * e;
    dy += v.ciglia * camp(ax, .031, .024) * camp(y, 1.6455, .008) * davanti; df += v.fronte * camp(ax, .022, .026) * camp(y, 1.6470, .008) * davanti;
    if (v.eta > .2) { const q = (v.eta - .2) * 1.25; /* la pelle cede: palpebra, borsa sotto l'occhio, angoli della bocca, guance vuote, rughe della fronte */
      dy -= .0016 * q * camp(ax, .040, .008) * camp(y, 1.6325, .0045) * davanti; df += .0012 * q * camp(ax, .030, .012) * camp(y, 1.6145, .004) * davanti; dy -= .0022 * q * camp(ax, .025, .007) * camp(y, 1.562, .008) * davanti;
      dx -= s * .0035 * q * camp(ax, .050, .014) * camp(y, 1.580, .014) * viso; df -= .0009 * q * (.5 + .5 * Math.cos((y - 1.664 + 6 * x * x) * 2 * Math.PI / .0085)) * sfuma(1.655, 1.662, y) * sfuma(1.692, 1.684, y) * sfuma(.046, .030, ax) * davanti; }
  }
  o[0] = dx; o[1] = dy; o[2] = df;
}
/* dove cresce la barba: la stessa zona di testa_alta.py */
const zonaBarba = (ax, y, f) => { const k = .034 * sfuma(.044, .068, ax); return sfuma(0, .022, f) * sfuma(1.497, 1.512, y) * Math.max(sfuma(1.578 + k, 1.560 + k, y), .95 * camp(y, 1.5770 - .006 * sfuma(.016, .034, ax), .0046) * sfuma(.037, .029, ax) * sfuma(.06, .07, f)) * (1 - camp(y, 1.5640, .0085) * sfuma(.027, .020, ax)); };
const COPRE = { no: 0, ombra: .30, baffi: .78, pizzo: .78, corta: .70, piena: .85, lunga: .88 }, LUNGA = { baffi: 1.6, pizzo: 1.3, corta: .75, piena: 1.3, lunga: 1.9 };
const inBarba = (stile, ax, y) => stile === 'baffi' ? y > 1.5670 && ax < .038 : stile === 'pizzo' ? y > 1.5670 && ax < .036 || ax < .021 : stile !== 'no' && stile !== 'ombra';
const inCalvo = (n, x, y, f) => n === 2 ? y > 1.664 && f > -.078 : n === 1 ? f > .014 && y > 1.660 : n === 3 && y > 1.680 && (x / .058) ** 2 + ((f + .012) / .074) ** 2 < 1;

const fatte = new Map(), saldate = new Map(), o3 = [0, 0, 0];
/* i punti doppi (bordi delle immagini) che stanno nello stesso posto: servono per rifare le luci sulla pelle spostata */
function salda(g) { if (saldate.has(g.uuid)) return saldate.get(g.uuid); const P = g.attributes.position, m = new Map(), r = new Int32Array(P.count); for (let i = 0; i < P.count; i++) { const k = (Math.round(P.getX(i) * 2048) + 4096) * 67108864 + (Math.round(P.getY(i) * 2048) + 4096) * 8192 + Math.round(P.getZ(i) * 2048) + 4096, a = m.get(k); if (a === undefined) m.set(k, i); r[i] = a === undefined ? i : a; } saldate.set(g.uuid, r); return r; }
const parti = g => { if (g.userData.parti !== undefined) return g.userData.parti; const u = g.attributes.uv2; if (!u) return g.userData.parti = null; const t = new Uint8Array(u.count); for (let i = 0; i < u.count; i++) { const w = u.getX(i); t[i] = Math.floor((u.normalized || w <= 1 ? (w > 1 ? w / 65535 : w) : w / 65535) * 32); } return g.userData.parti = t; };

/* i panni di chi è fatto di un pezzo solo (il popolano): lana e lino sì, pelle, cuoio e fibbia no. Il viso è già fatto: si rifanno solo i colori */
function tingiPanni(T3, g, K, panno, chiave) { const q = new T3.Color(panno).convertSRGBToLinear().multiplyScalar(2.1), P = g.attributes.position, c = g.attributes.color.array.slice(), t = [q.r, q.g, q.b];
  for (let i = 0; i < P.count; i++) { if (K[i]) continue; const y = P.getY(i); if (y < .5 || y > 1.56 || c[i * 3] / Math.max(c[i * 3 + 1], 1e-4) >= 1.6 || y > .975 && y < 1.045 && Math.abs(P.getX(i)) < .036 && P.getZ(i) < -.1405) continue; for (let z = 0; z < 3; z++) c[i * 3 + z] = Math.min(1, c[i * 3 + z] * t[z]); }
  const G = new T3.BufferGeometry(); for (const a in g.attributes) G.setAttribute(a, g.attributes[a]); G.setAttribute('color', new T3.BufferAttribute(c, 3)); G.setIndex(g.index); G.boundingSphere = g.boundingSphere && g.boundingSphere.clone(); G.userData.viso = g.userData.viso; fatte.set(chiave, G); return G; }
/* a passi: chi ha bisogno subito la esaurisce, la scorta la porta avanti pochi millisecondi per fotogramma */
const variante = (...a) => { const q = passi(...a); for (;;) { const e = q.next(); if (e.done) return e.value; } };
function* passi(T3, g, chi, n, su, panno, nome, cambia) {
  const chiave = g.uuid + chi + n + '/' + su + (panno || '') + (cambia ? JSON.stringify(cambia) : ''); if (fatte.has(chiave)) return fatte.get(chiave);
  if (panno && parti(g)) return tingiPanni(T3, variante(T3, g, chi, n, su, null, nome), parti(g), panno, chiave);
  const v = { ...(n ? VISI[chi][n - 1] : COMUNE), ...cambia }, K = parti(g), tela = panno && new T3.Color(panno).convertSRGBToLinear().multiplyScalar(2.1), P = g.attributes.position, C = g.attributes.color, h = STATURA[chi] || 1, k = TESTA[chi] || 1, N = P.count, I0 = g.index.array;
  let tocca = !!K; for (let i = 0; i < N && !tocca; i++) tocca = P.getY(i) > 1.5 * h;
  if (nome && !K && nome !== 'velo' && nome !== 'mantellina' || !tocca) { fatte.set(chiave, g); return g; }
  const p = new Float32Array(N * 3), forza = K || nome ? 1 : .6 /* il protagonista ha una testa sua, più dettagliata */, testa = K && K.includes(IRIDE); let c = null, unita = 1;
  if (C && (K || nome === 'velo' || nome === 'mantellina')) { let max = 0; for (let i = 0; i < N; i += 7) max = Math.max(max, C.getX(i)); unita = max > 1.5 ? 1 / 65535 : 1; c = new Float32Array(N * 3); }
  /* che cosa si vede */
  let I = I0, mostra = null; const radiceBarba = testa && COPRE[v.barba] > .5;
  if (testa) { const ci = new Set(K); mostra = v.capo.filter(x => ci.has(x)); if (!mostra.length && chi !== 'donna' && !cambia) mostra = ci.has(CUFFIA) ? [CUFFIA] : ci.has(CORTI) ? [CORTI] : []; if (mostra.length === 1 && mostra[0] === BERRETTA && ci.has(CORTI)) mostra.push(CORTI);
    const J = []; for (let i = 0; i < I0.length; i += 3) { const a = I0[i], t = K[a]; if (t >= CUFFIA && !mostra.includes(t)) continue;
      if (t === BARBA) { let y = -9, x = 0; for (let q = 0; q < 3; q++) { const Y = P.getY(I0[i + q]); if (Y > y) { y = Y; x = P.getX(I0[i + q]); } } if (!inBarba(v.barba, Math.abs(x) / h / k, 1.49 + (y / h - 1.49) / k)) continue; }
      if (t === CORTI && v.calvo && !mostra.includes(BERRETTA)) { const b = I0[i + 1], d = I0[i + 2]; if (inCalvo(v.calvo, (P.getX(a) + P.getX(b) + P.getX(d)) / 3, (P.getY(a) + P.getY(b) + P.getY(d)) / 3, -(P.getZ(a) + P.getZ(b) + P.getZ(d)) / 3)) continue; }
      J.push(a, I0[i + 1], I0[i + 2]); }
    I = N > 65535 ? new Uint32Array(J) : new Uint16Array(J); }
  const chioma = mostra && (mostra.includes(CORTI) || mostra.includes(LUNGHI)), coperte = mostra && (mostra.includes(CUFFIA) || mostra.includes(CAPPUCCIO) || mostra.includes(VELO)), scoperto = v.calvo && mostra && !mostra.includes(BERRETTA);
  for (let i = 0; i < N; i++) { if (!(i & 511)) yield;
    const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), x = X / h / k, y = 1.49 + (Y / h - 1.49) / k - su, f = -Z / h / k, t = K ? K[i] : 0, ax = Math.abs(x), alto = y > 1.48 && y < 1.80;
    if (alto && !(K && !t && !testa)) { sposta(v, x, y, f, o3); if (coperte && t === PELLE && ax > .0735 && y > 1.55) o3[0] -= (ax - .0735) * .92 * (x < 0 ? -1 : 1); /* le orecchie stanno schiacciate sotto la stoffa */ const q = k * h * forza; p[i * 3] = X + o3[0] * q; p[i * 3 + 1] = Y + o3[1] * q; p[i * 3 + 2] = Z - o3[2] * q; } else { p[i * 3] = X; p[i * 3 + 1] = Y; p[i * 3 + 2] = Z; }
    if (!c) continue; let r = C.getX(i) * unita, e = C.getY(i) * unita, b = C.getZ(i) * unita; const tinge = (q, a) => { r *= q[0] * a; e *= q[1] * a; b *= q[2] * a; }, verso = (q, w) => { r += (q[0] - r) * w; e += (q[1] - e) * w; b += (q[2] - b) * w; };
    if (nome === 'velo') { if (v.velo) tinge(v.velo, 1); }
    else if (nome === 'mantellina') tinge(MANTI[n * 3 % MANTI.length], 1);
    else if (t === PELLE) { tinge(v.pelle, 1); if (testa && alto && Y / h > 1.45) {
        const q = v.eta, grana = .8 + .4 * Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1); /* la grana non deve dipendere dal posto: sembrerebbe un disegno */
        if (q > .2 && f > .03) { const a = (q - .2) * .5, riga = (.5 + .5 * Math.cos((y - 1.664 + 6 * x * x) * 2 * Math.PI / .0085)) ** 3 * sfuma(1.655, 1.662, y) * sfuma(1.692, 1.684, y) * sfuma(.046, .030, ax), w = (1.592 - y) / .030, piega = w > -.2 && w < 1.2 ? camp(ax, .0165 + .0125 * w, .0028) : 0, zampe = camp(ax, .050, .006) * camp(y, 1.627, .009) * (.5 + .5 * Math.cos((y - 1.627) * 1600 + ax * 200)), borsa = camp(ax, .030, .013) * camp(y, 1.6105, .0022); verso([r * .55, e * .42, b * .38], Math.min(1, a * 1.3 * Math.max(riga, piega, zampe, borsa))); }
        if (chi !== 'donna' && chi !== 'bambino' && COPRE[v.barba]) { let z = zonaBarba(ax, y, f); if (v.barba !== 'ombra' && !inBarba(v.barba, ax, y)) z *= .25; verso(v.pelo, Math.min(1, z * COPRE[v.barba] * grana)); }
        verso(v.pelo, .42 * v.irto * camp(y, 1.6455 - .10 * Math.max(0, ax - .040) - .05 * Math.max(0, .022 - ax), .0026) * sfuma(.010, .016, ax) * sfuma(.052, .046, ax) * sfuma(.045, .060, f));
        if (chioma && (f > .045 ? y > 1.690 - .10 * Math.max(0, ax - .035) : f > .012 ? y > 1.656 : f > -.032 ? y > 1.644 : y > 1.566) && !(scoperto && inCalvo(v.calvo, x, y - .004, f))) verso(v.pelo, .9); } }
    else if (t === IRIDE) tinge(v.iride, 1.55);
    else if (t === CIGLIA) tinge(v.pelo, 1.5);
    else if (t === BARBA || t === CORTI || t === LUNGHI) tinge(v.pelo, 2);
    else if (t === BERRETTA || t === CAPPUCCIO || t === VELO) tinge(v.panno, 2);
    /* i panni di chi è fatto di un pezzo solo (il popolano): lana e lino sì, pelle e cuoio no */
    else if (!t && tela && Y > .5 && Y < 1.56 && r / Math.max(e, 1e-4) < 1.6 && !(Y > .975 && Y < 1.045 && Math.abs(X) < .036 && f > .1405) /* la fibbia */) { r *= tela.r; e *= tela.g; b *= tela.b; }
    c[i * 3] = Math.min(1, r); c[i * 3 + 1] = Math.min(1, e); c[i * 3 + 2] = Math.min(1, b);
  }
  if (radiceBarba) { /* la lunghezza della barba: la punta di ogni ciuffo è il vertice di fronte al lato corto */ const L = LUNGA[v.barba] || 1, visto = new Uint8Array(N), d2 = (a, b) => (p[a * 3] - p[b * 3]) ** 2 + (p[a * 3 + 1] - p[b * 3 + 1]) ** 2 + (p[a * 3 + 2] - p[b * 3 + 2]) ** 2;
    for (let i = 0; i < I.length; i += 3) { if (K[I[i]] !== BARBA) continue; const [a, b, d] = [I[i], I[i + 1], I[i + 2]], ab = d2(a, b), bd = d2(b, d), da = d2(d, a), [q, m, w] = ab < bd && ab < da ? [d, a, b] : bd < da ? [a, b, d] : [b, d, a]; if (visto[q]) continue; visto[q] = 1; const giu = v.barba === 'lunga' && p[m * 3 + 1] / h > 1.555 ? 1.1 : L; for (let z = 0; z < 3; z++) { const o = (p[m * 3 + z] + p[w * 3 + z]) / 2; p[q * 3 + z] = o + (p[q * 3 + z] - o) * giu; } } }
  let luci = null; const Q = g.attributes.normal;
  if (testa && n) { /* le luci: alla normale del modello si aggiunge quanto è girata la superficie spostata */
    yield; const W = salda(g); yield; const A = new Float32Array(N * 3), B = new Float32Array(N * 3), P0 = new Float32Array(N * 3); for (let i = 0; i < N; i++) { P0[i * 3] = P.getX(i); P0[i * 3 + 1] = P.getY(i); P0[i * 3 + 2] = P.getZ(i); }
    const somma = (F, O, a, b, d) => { const ux = F[b * 3] - F[a * 3], uy = F[b * 3 + 1] - F[a * 3 + 1], uz = F[b * 3 + 2] - F[a * 3 + 2], wx = F[d * 3] - F[a * 3], wy = F[d * 3 + 1] - F[a * 3 + 1], wz = F[d * 3 + 2] - F[a * 3 + 2], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const q of [W[a], W[b], W[d]]) { O[q * 3] += nx; O[q * 3 + 1] += ny; O[q * 3 + 2] += nz; } };
    for (let i = 0; i < I.length; i += 3) { if (!(i % 6144)) yield; if (K[I[i]] === PELLE && P0[I[i] * 3 + 1] > 1.48 * h) { somma(P0, A, I[i], I[i + 1], I[i + 2]); somma(p, B, I[i], I[i + 1], I[i + 2]); } }
    luci = new Int8Array(N * 4); for (let i = 0; i < N; i++) { if (!(i & 2047)) yield; let nx = Q.getX(i), ny = Q.getY(i), nz = Q.getZ(i); if (Math.abs(nx) > 1.01 || Math.abs(ny) > 1.01 || Math.abs(nz) > 1.01) { nx /= 127; ny /= 127; nz /= 127; }
      if (K[i] === PELLE) { const q = W[i] * 3, a = Math.hypot(A[q], A[q + 1], A[q + 2]), b = Math.hypot(B[q], B[q + 1], B[q + 2]); if (a && b) { nx += B[q] / b - A[q] / a; ny += B[q + 1] / b - A[q + 1] / a; nz += B[q + 2] / b - A[q + 2] / a; } }
      const l = 127 / (Math.hypot(nx, ny, nz) || 1); luci[i * 4] = nx * l; luci[i * 4 + 1] = ny * l; luci[i * 4 + 2] = nz * l; } }
  const G = new T3.BufferGeometry(); for (const a in g.attributes) if (a !== 'uv2') G.setAttribute(a, g.attributes[a]); G.setAttribute('position', new T3.BufferAttribute(p, 3)); if (c) G.setAttribute('color', new T3.BufferAttribute(c, 3)); if (luci) G.setAttribute('normal', new T3.InterleavedBufferAttribute(new T3.InterleavedBuffer(luci, 4), 3, 0, true));
  G.setIndex(I === I0 ? g.index : new T3.BufferAttribute(I, 1)); if (I === I0) for (const z of g.groups) G.addGroup(z.start, z.count, z.materialIndex); if (g.boundingSphere) G.boundingSphere = g.boundingSphere.clone(); G.userData.viso = n || 'comune'; fatte.set(chiave, G); return G;
}
const conti = {}, attesa = []; let gira = false;
function avanti() { const a = performance.now(); while (attesa.length && performance.now() - a < 2.5) if (attesa[0].next().done) attesa.shift(); if (attesa.length) requestAnimationFrame(avanti); else gira = false; }
window.Visi = {
  /* il prossimo viso, a turno: due persone create di seguito non si somigliano */
  prossimo(chi) { const L = VISI[chi] || UOMO; conti[chi] = ((conti[chi] ?? -1) + 1) % L.length; return conti[chi] + 1; },
  da(testo, chi) { let h = 7; for (const x of testo) h = (h * 31 + x.charCodeAt(0)) >>> 0; return 1 + h % VISI[chi].length; },
  quanti: chi => VISI[chi].length,
  /* una testa sola, con i capelli, la barba e il copricapo decisi da fuori: i personaggi della storia (figura_alta.js) */
  volto(T3, g, chi, n, cambia) { return variante(T3, g, chi, n, 0, null, '', cambia); },
  tratti: (chi, n) => n ? VISI[chi][n - 1] : COMUNE,
  /* prepara i visi di un modello appena arrivato, uno alla volta: farli quando la persona si avvicina costava uno scatto */
  scorta(T3, scena, chi) { const M = []; scena.traverse(m => { if (m.isSkinnedMesh) M.push(m); }); if (!M.some(m => m.geometry.attributes.uv2)) return; const L = []; for (let n = 1; n <= VISI[chi].length; n++) for (const m of M) L.push([m, n]);
    for (const [m, n] of L) attesa.push(passi(T3, m.geometry, chi, n, 0, null, m.name)); if (!gira) { gira = true; requestAnimationFrame(avanti); } },
  /* su: di quanto gli occhi stanno più in alto che in figura_alta.py */
  applica(T3, radice, chi, n, su = 0, panno = null) { if (!VISI[chi]) return; const v = n ? VISI[chi][n - 1] : COMUNE, M = []; let ricca = false; radice.traverse(m => { if (!m.isSkinnedMesh || m.geometry.userData.viso) return; M.push(m); ricca = ricca || !!m.geometry.attributes.uv2; });
    if (!n && !panno && !ricca) return;
    for (const m of M) { m.geometry = variante(T3, m.geometry, chi, n, su, panno, ricca ? m.name : ''); if (ricca && (m.name === 'velo' && chi === 'donna' && !v.velo)) m.visible = false; }
    if (ricca) radice.scale.multiplyScalar(v.taglia); }
};
})();
