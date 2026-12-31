/* Musica di sottofondo e rumori di chi lavora. Tutto sintetizzato qui, salvo la festa dei Ceri (registrazioni CC0, suoni_ceri.js).
   La melodia è composta per il gioco, in modo dorico: non è un brano antico.
   I rumori vengono da citta.mestieri() -> [{ tipo, x, y }] se c'è, altrimenti dai punti del mercato (citta.mercato.punti).
   window.ambiente = { acceso, commuta(), sentiti() } */
(function () {
'use strict';
const CHIAVE = 'ikuvium.musica';
let acceso = true; try { acceso = localStorage.getItem(CHIAVE) !== 'no'; } catch (e) { /* senza memoria resta accesa */ }
let AC = null, musica, rumori, fruscio, prossima = 0, passo = 0;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);

function avvia() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  monta(new C()); prossima = AC.currentTime + .1; setInterval(battito, 120);
}
/* il banco: due canali, musica e rumori, ciascuno con la sua parte di riverbero di una sala di pietra */
function monta(contesto) {
  AC = contesto; liuti.clear();
  const fine = AC.createDynamicsCompressor(); fine.threshold.value = -16; fine.ratio.value = 3; const alto = AC.createGain(); alto.gain.value = 1.9; fine.connect(alto).connect(AC.destination);
  const eco = AC.createConvolver(), r = AC.sampleRate, n = r * 2.4 | 0, imp = AC.createBuffer(2, n, r);
  for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y += (Math.random() * 2 - 1 - y) * (.75 - .6 * k); d[i] = y * Math.pow(1 - k, 2.6) * (i < r * .012 ? i / (r * .012) : 1); } } /* la coda perde gli acuti */
  eco.buffer = imp; const ritorno = AC.createGain(); ritorno.gain.value = .9; eco.connect(ritorno).connect(fine);
  const canale = bagnato => { const g = AC.createGain(), m = AC.createGain(); g.connect(fine); m.gain.value = bagnato; g.connect(m).connect(eco); return g; };
  musica = canale(.4); musica.gain.value = 0; rumori = canale(.18);
  fruscio = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = fruscio.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
const posa = (nodo, dove, pan) => { if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; nodo.connect(p); p.connect(dove); } else nodo.connect(dove); };
/* liuto: corda pizzicata (Karplus-Strong), calcolata una volta per nota */
const liuti = new Map();
function corda(t, midi, vol, pan = 0) {
  let b = liuti.get(midi);
  if (!b) { const r = AC.sampleRate, N = Math.round(r / hz(midi)), n = r * 1.8 | 0; b = AC.createBuffer(1, n, r); const d = b.getChannelData(0);
    let y = 0; for (let i = 0; i < N; i++) { y += (Math.random() * 2 - 1 - y) * .55; d[i] = y; }
    for (let i = N; i < n; i++) d[i] = .4975 * (d[i - N] + d[i - N + 1]); liuti.set(midi, b); }
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = hz(midi) * (Math.round(AC.sampleRate / hz(midi)) - .5) / AC.sampleRate; g.gain.value = vol; s.connect(g); posa(g, musica, pan); s.start(t); /* intonata: il ritardo vero è di mezzo campione più corto */
}
/* flauto dolce: armoniche deboli, soffio, vibrato che arriva dopo l'attacco; la nota si tiene */
function flauto(t, midi, dura, vol) {
  const f = hz(midi), o = AC.createOscillator(), g = AC.createGain(), v = AC.createOscillator(), vg = AC.createGain();
  o.setPeriodicWave(AC.createPeriodicWave(new Float32Array(6), new Float32Array([0, 1, .22, .12, .03, .02]))); o.frequency.value = f;
  v.frequency.value = 4.8; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .007, t + Math.min(.45, dura)); v.connect(vg).connect(o.frequency);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .06); g.gain.setTargetAtTime(vol * .75, t + .08, .25); g.gain.setTargetAtTime(0, t + dura - .05, .05);
  o.connect(g); posa(g, musica, .18); o.start(t); v.start(t); o.stop(t + dura + .3); v.stop(t + dura + .3);
  voce(musica, { t, forma: 'fruscio', filtro: f * 2.6, q: 2, dura: Math.min(dura, .35), attacco: .02, vol: vol * .22, pan: .18 });
}
/* bordone: due corde appena scordate, scure, che entrano e escono lentamente */
function bordone(t, midi, dura, vol, taglio) {
  [-1, 1].forEach(k => { const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), su = Math.min(1.2, dura * .4); o.type = 'sawtooth'; o.frequency.value = hz(midi); o.detune.value = k * 5; f.type = 'lowpass'; f.frequency.value = taglio; f.Q.value = .6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + su); g.gain.setTargetAtTime(0, t + Math.max(su, dura - .6), .4); o.connect(f).connect(g); posa(g, musica, k * .5); o.start(t); o.stop(t + dura + 1.4); });
}
/* tamburo a cornice: la pelle cala di tono, col colpo della mano */
function tamburo(t, freq, vol, pan = -.15) { voce(musica, { t, freq: freq * 1.7, a: freq, dura: .34, vol, attacco: .002, pan }); voce(musica, { t, forma: 'fruscio', filtro: freq * 4, q: .8, dura: .07, vol: vol * .5, pan }); }
/* un suono: oscillatore (o fruscio filtrato) con attacco e coda */
function voce(dove, { t, freq, dura, vol, forma = 'sine', attacco = .005, a = null, filtro = null, q = 1, pan = 0, vibrato = 0 }) {
  const g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attacco); g.gain.exponentialRampToValueAtTime(.0001, t + dura);
  let s;
  if (forma === 'fruscio') { s = AC.createBufferSource(); s.buffer = fruscio; s.loop = true; } else { s = AC.createOscillator(); s.type = forma; s.frequency.setValueAtTime(freq, t); if (a) s.frequency.exponentialRampToValueAtTime(a, t + dura); }
  if (vibrato) { const v = AC.createOscillator(), vg = AC.createGain(); v.frequency.value = 5.2; vg.gain.value = freq * vibrato; v.connect(vg).connect(s.frequency); v.start(t); v.stop(t + dura); }
  let u = s; if (filtro) { const f = AC.createBiquadFilter(); f.type = forma === 'fruscio' ? 'bandpass' : 'lowpass'; f.frequency.setValueAtTime(filtro, t); f.Q.value = q; u.connect(f); u = f; }
  u.connect(g); let fuori = g; if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); fuori = p; }
  fuori.connect(dove); s.start(t); s.stop(t + dura + .05);
}

/* ---------- musica: danza in 6/8, bordone, flauto, liuto e tamburello ---------- */
const CROMA = .23;
/* [nota midi o 0 per la pausa, durata in crome]; quattro frasi di quattro battute */
const A = [[62,2],[64,1],[65,2],[67,1], [69,3],[67,2],[65,1], [64,2],[65,1],[67,2],[64,1], [62,6]];
const B = [[69,2],[71,1],[72,2],[71,1], [69,2],[67,1],[69,3], [65,2],[67,1],[69,2],[65,1], [64,3],[62,3]];
const C_ = [[74,3],[72,2],[71,1], [69,2],[71,1],[72,3], [71,2],[69,1],[67,2],[64,1], [69,6]];
const MELODIA = [];
for (const frase of [A, A, B, A, C_, B, A, A]) for (const [n, d] of frase) { MELODIA.push([n, d]); for (let i = 1; i < d; i++) MELODIA.push(null); }
const BASSO = [50, 50, 48, 50]; /* re, re, do, re */
function nota(k, t) {
  const n = MELODIA[k % MELODIA.length], battuta = Math.floor(k / 6), b = k % 6;
  if (n && n[0]) flauto(t, n[0], n[1] * CROMA * .97, .11);
  /* il liuto arpeggia sul basso, il tamburo segna il primo e il quarto */
  const r = BASSO[battuta % 4];
  corda(t + (b % 3 ? .004 : 0), [r, r + 7, r + 12, r + 7, r + 12, r + (r === 48 ? 16 : 15)][b], b % 3 ? .2 : .32, -.35);
  if (b === 0 || b === 3) tamburo(t, b ? 82 : 68, b ? .22 : .34);
  if (b === 2 || b === 5) voce(musica, { t, forma: 'fruscio', filtro: 7200, q: 1.4, dura: .12, vol: .035, pan: .4 });
  if (k % 24 === 0) { bordone(t, 38, CROMA * 24, .022, 520); bordone(t, 45, CROMA * 24, .016, 700); }
}

/* ---------- combattimento: tensione, composta per il gioco ---------- */
/* bordone grave che stringe in seconda minore, un battito come un cuore, tamburi che raddoppiano quando ci si affronta, un richiamo di corno ogni tanto */
let lotta = null, battuta = 0;
function teso(k, t, f) { /* f da 0 a 1: quanto è vicino lo scontro */
  const b = k % 16, d = .19;
  if (b === 0) { bordone(t, 38, d * 16, .04, 240 + 500 * f); bordone(t, 26, d * 16, .05, 200); if (Math.floor(k / 16) % 2) bordone(t, 39, d * 15, .018 + .03 * f, 380); }
  if (b % 8 === 0 || b % 8 === 1) tamburo(t, 46, b % 8 ? .3 : .46, 0); /* cuore */
  if (f > .25 && [4, 7, 10, 12, 14].includes(b)) tamburo(t, 74, .34 * f, b % 4 ? -.4 : .4);
  if (f > .6 && b % 2 === 1) tamburo(t, 150, .14 * f, .3);
  if (b === 8) bordone(t, Math.floor(k / 16) % 4 === 3 ? 63 : 62, d * 7, .012 + .012 * f, 1500);
  /* suspense: un tremolo acuto su due note vicine che cresce per tre misure e alla quarta si spegne di colpo, e sotto un passo che sale di un semitono e ricomincia */
  const m = Math.floor(k / 16) % 4, onda = m < 3 ? (m * 16 + b) / 48 : 0;
  if (onda) voce(musica, { t, freq: hz(b % 2 ? 75 : 74), forma: 'sawtooth', filtro: 1300 + 900 * f, dura: .24, attacco: .05, vol: (.008 + .022 * f) * onda + .002, pan: b % 2 ? .5 : -.5 });
  if ([0, 3, 6, 10].includes(b)) voce(musica, { t, freq: hz(38 + (m === 3 && b > 5 ? 3 : m)), forma: 'triangle', filtro: 420, dura: .3, attacco: .01, vol: .1 + .1 * f, pan: -.1 });
  if (k % 96 === 56) for (const [m, q] of [[50, 0], [57, .55]]) bordone(t + q, m, 1.6, .05, 900);
}
/* quanto si combatte adesso: null se non c'è battaglia. Un'altra scena può dirlo con ambiente.battaglia = () => 0..1.
   Finché si è dentro una battaglia (menu, attese ed esito compresi) la musica solita non suona mai */
const vicinanza = campo => { const P = campo.giocatore; let d = 60; for (const u of campo.uomini) if (u.lato !== P.lato && u.stato !== 'caduto' && u.stato !== 'fugge') d = Math.min(d, Math.hypot(u.x - P.x, u.y - P.y)); return Math.max(.15, Math.min(1, 1.1 - d / 45)); };
function tensione() {
  if (window.ambiente.battaglia) return window.ambiente.battaglia();
  const dentro = document.body.classList.contains('in-assedio') ? .1 : null, s = window.assedio && window.assedio.stato; if (!s) return dentro;
  const campo = s.S && s.S.campo; if (campo) return campo.esito ? .1 : vicinanza(campo);
  const A = s.A; if (!A || A.esito) return dentro;
  const n = A.conta(); return Math.min(1, .15 + n.sopra * .22 + n.fuori * .012);
}

/* ---------- chi lavora ---------- */
const PORTATA = { fabbro: 45, falegname: 30, mercato: 45, pecore: 30, maiali: 26, stalla: 30, telaio: 22, conciatore: 22, beccaio: 25, scalpellino: 40, vasaio: 18, fornaio: 18, oste: 20, calzolaio: 18 };
const prossimo = {};
const caso = (a, b) => a + Math.random() * (b - a);
function martello(q, v, pan) { for (const [f, k, d] of [[1480, 1, .5], [2310, .6, .35], [3720, .35, .22]]) voce(rumori, { t: q, freq: f * caso(.99, 1.01), dura: d, vol: .2 * k * v, attacco: .001, pan }); voce(rumori, { t: q, forma: 'fruscio', filtro: 2600, dura: .05, vol: .3 * v, pan }); }
const RUMORE = {
  fabbro(t, v, pan) { const n = 3 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) martello(t + i * .52, v, pan); return n * .52 + caso(.8, 2.2); },
  falegname(t, v, pan) { for (let i = 0; i < 6; i++) voce(rumori, { t: t + i * .42, forma: 'fruscio', filtro: i % 2 ? 1700 : 2500, q: 1.6, dura: .34, attacco: .12, vol: .22 * v, pan }); return 2.6 + caso(.6, 2); },
  mercato(t, v, pan) { voce(rumori, { t, forma: 'fruscio', filtro: caso(350, 800), q: 1.2, dura: 1.6, attacco: .6, vol: .12 * v, pan }); if (Math.random() < .45) { const f = caso(150, 260); voce(rumori, { t: t + .4, freq: f, a: f * 1.35, dura: .35, vol: .09 * v, forma: 'sawtooth', filtro: 850, attacco: .05, pan }); voce(rumori, { t: t + .8, freq: f * 1.3, a: f * .95, dura: .55, vol: .09 * v, forma: 'sawtooth', filtro: 1100, attacco: .05, pan }); } return 1.1; },
  pecore(t, v, pan) { const f = caso(300, 420); voce(rumori, { t, freq: f, a: f * .85, dura: .8, vol: .1 * v, forma: 'sawtooth', filtro: 1400, attacco: .08, vibrato: .05, pan }); return caso(3, 8); },
  maiali(t, v, pan) { for (let i = 0; i < 2; i++) voce(rumori, { t: t + i * .22, freq: caso(95, 130), a: 70, dura: .18, vol: .2 * v, forma: 'sawtooth', filtro: 600, pan }); return caso(2, 5); },
  stalla(t, v, pan) { voce(rumori, { t, forma: 'fruscio', filtro: 420, q: 1, dura: .5, attacco: .05, vol: .25 * v, pan }); for (let i = 0; i < 2; i++) voce(rumori, { t: t + 1 + i * .3, forma: 'fruscio', filtro: 190, q: 4, dura: .1, vol: .3 * v, pan }); return caso(3, 7); },
  telaio(t, v, pan) { for (let i = 0; i < 4; i++) voce(rumori, { t: t + i * .6, forma: 'fruscio', filtro: i % 2 ? 600 : 900, q: 5, dura: .12, vol: .3 * v, pan }); return 2.6; },
  conciatore(t, v, pan) { voce(rumori, { t, forma: 'fruscio', filtro: 1100, dura: .7, attacco: .1, vol: .2 * v, pan }); return caso(1.2, 2.4); },
  beccaio(t, v, pan) { for (let i = 0; i < 3; i++) voce(rumori, { t: t + i * .35, freq: 170, a: 80, dura: .12, vol: .3 * v, forma: 'triangle', pan }); return caso(2, 4); },
  scalpellino(t, v, pan) { for (let i = 0; i < 4; i++) { voce(rumori, { t: t + i * .4, freq: 2900, dura: .08, vol: .14 * v, forma: 'square', filtro: 4000, pan }); voce(rumori, { t: t + i * .4, forma: 'fruscio', filtro: 3800, dura: .06, vol: .22 * v, pan }); } return caso(2, 3.5); },
  vasaio(t, v, pan) { voce(rumori, { t, forma: 'fruscio', filtro: 300, q: 2, dura: 1.4, attacco: .4, vol: .2 * v, pan }); return 1.3; },
  fornaio(t, v, pan) { for (let i = 0; i < 3; i++) voce(rumori, { t: t + i * .5, freq: 120, a: 60, dura: .2, vol: .25 * v, pan }); return caso(2, 4); },
  oste(t, v, pan) { for (let i = 0; i < 2; i++) voce(rumori, { t: t + i * .28, freq: caso(1700, 2200), dura: .18, vol: .07 * v, pan }); return caso(2, 5); },
  calzolaio(t, v, pan) { for (let i = 0; i < 4; i++) voce(rumori, { t: t + i * .3, forma: 'fruscio', filtro: 900, q: 4, dura: .07, vol: .3 * v, pan }); return caso(1.8, 3); }
};
function sorgenti(C) {
  if (C.mestieri) return C.mestieri();
  const M = C.mercato; if (!M || !M.attivo) return [];
  const P = M.punti, o = [], metti = (tipo, p) => { if (p) o.push({ tipo, x: p[0], y: p[1] }); };
  metti('mercato', P.centro); if (C.anno >= 1250) { metti('fabbro', P.fabbro); metti('falegname', P.falegname); } metti('pecore', P.recinto); metti('maiali', P.recinto); if (C.anno >= 1338) metti('stalla', P.stallaggio);
  return o;
}
let sentiti = [], colpito = -9, agganciato = false;
/* la martellata nel momento in cui il fabbro batte */
function ascolta(C) {
  if (agganciato || !C || !C.mestieri || !C.mestieri.suColpo) return; agganciato = true;
  C.mestieri.suColpo(s => { if (!acceso || C.modo !== 'passo') return; const g = C.giocatore, d = Math.hypot(s.x - g.x, s.y - g.y); if (d >= PORTATA.fabbro) return;
    colpito = AC.currentTime; const v = Math.pow(1 - d / PORTATA.fabbro, 1.5); martello(AC.currentTime, v, 0); });
}
/* ---------- la festa dei Ceri: registrazioni vere (suoni_ceri.js, CC0) montate dal vivo ----------
   Il 15 maggio si sentono la folla e le campane della basilica: qui c'è questo, più i passi e il legno dei Ceri da vicino. */
let scena = null, folla = 0, salita = 0, piste = {}, prossimaOnda = 0, prossimoBoato = 0;
const nastri = {}; let pronti = null;
function prepara() { /* da chiamare prima della scena: decodifica le registrazioni una volta sola */
  avvia(); if (!AC || !window.SUONI_CERI) return Promise.resolve(false);
  return pronti || (pronti = Promise.all(Object.entries(window.SUONI_CERI.suoni).map(async ([n, [ciclo, b]]) => {
    const z = Uint8Array.from(atob(b), c => c.charCodeAt(0)); nastri[n] = { ciclo, audio: await AC.decodeAudioData(z.buffer) };
  })).then(() => true).catch(e => { console.error(e); pronti = null; return false; }));
}
function pista(nome, t, { suono = nome, passo = 1, taglio = 20000, pan = 0 } = {}) {
  const n = nastri[suono]; if (!n) return; const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), m = window.SUONI_CERI.margine;
  s.buffer = n.audio; s.playbackRate.value = passo; f.type = 'lowpass'; f.frequency.value = taglio; f.Q.value = .4; g.gain.value = 0;
  if (n.ciclo) { s.loop = true; s.loopStart = m; s.loopEnd = m + n.ciclo; } s.connect(f).connect(g); posa(g, rumori, pan);
  s.start(t, n.ciclo ? m + Math.random() * n.ciclo : 0); piste[nome] = { s, f, g }; return piste[nome];
}
/* un boato che sale e si spegne, ogni volta un po' diverso */
function boato(t, vol) {
  const n = nastri.boato; if (!n) return; const s = AC.createBufferSource(), g = AC.createGain(), d = caso(6, 10); s.buffer = n.audio; s.playbackRate.value = caso(.88, 1.06);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * FORZA, t + caso(.7, 1.5)); g.gain.setTargetAtTime(0, t + d * .45, d * .2); s.connect(g); posa(g, rumori, caso(-.5, .5)); s.start(t, caso(0, 3)); s.stop(t + d * 1.6);
}
/* le campane della basilica di Sant’Ubaldo: il rintocco è una registrazione CC0 (suoni_ceri.js), portata su note diverse.
   Prima la mezzana prende slancio da sola, con colpi sempre più larghi: è il segnale che dà il via alla corsa. Poi resta a bicchiere,
   un colpo ogni 3 s, e le tre minori scampanano: un ciclo di 143 passi, circa 31 s, che si ripete di continuo. Il campanone tace. */
const NOTA_NASTRO = 514, MEZZANA = 355.5, VIA_ = [0, 1.59, 2.48, 3.58, 4.58, 5.81, 7.09, 8.66, 10.41, 12.67, 15.76], BICCHIERE = 3.04, ATTACCO = 15.37, PASSO = .2198, CICLO = 143;
const SPARTITO = [
  [431.5, -.25, [4, 10, 16, 24, 32, 38, 48, 56, 66, 73, 81, 91, 101, 111, 119, 127, 137]],
  [489, 0, [0, 3, 6, 11, 14, 18, 26, 30, 36, 39, 43, 46, 50, 55, 58, 64, 67, 75, 80, 83, 89, 93, 96, 99, 103, 113, 121, 129, 135, 139]],
  [582.5, .25, [2, 8, 12, 15, 23, 28, 40, 52, 59, 69, 77, 85, 95, 109, 117, 125, 133]]];
let torre = null; const colpi = { a: 0, k: 0, v: 0 };
function rintocco(t, freq, vol, pan) {
  const n = nastri['rintocco' + (1 + Math.floor(Math.random() * 3))]; if (!n || !torre) return; const s = AC.createBufferSource(), g = AC.createGain();
  s.buffer = n.audio; s.playbackRate.value = freq / NOTA_NASTRO; g.gain.value = vol * caso(.85, 1.1); s.connect(g); posa(g, torre.f, pan); s.start(t);
}
function campane(t) {
  const fino = t + 2; if (!torre) return;
  if (scena === 'vigilia') { while (colpi.v < fino) { colpi.v = Math.max(colpi.v, t); rintocco(colpi.v, 225, .9, 0); colpi.v += caso(3.9, 4.2); } return; } /* una campana sola, lontana, in città */
  /* a: colpi della mezzana già dati; k: passi dello scampanio già dati */
  for (;;) { const n = colpi.a, q = torre.t0 + (n < VIA_.length ? VIA_[n] : VIA_[VIA_.length - 1] + (n - VIA_.length + 1) * BICCHIERE); if (q >= fino) break; if (q >= t - .05) rintocco(q, MEZZANA, n < 3 ? .5 + n * .15 : .95, -.1); colpi.a++; }
  for (;;) { const q = torre.t0 + ATTACCO + colpi.k * PASSO; if (q >= fino) break; if (q >= t - .05) for (const [freq, pan, colpi_] of SPARTITO) if (colpi_.includes(colpi.k % CICLO)) rintocco(q + caso(0, .008), freq, .55, pan); colpi.k++; }
}
const FORZA = .14; /* tutto insieme non deve saturare */
function cambiaScena(che, t) {
  if (torre && !(scena === 'folla' && che === 'solenne')) { const v = torre; v.g.gain.setTargetAtTime(0, t, .7); torre = null; }
  if (che && !torre) { const f = AC.createBiquadFilter(), g = AC.createGain(); f.type = 'lowpass'; f.frequency.value = che === 'solenne' ? 9000 : 1100; f.Q.value = .4; g.gain.value = 0; f.connect(g).connect(rumori); torre = { f, g, t0: che === 'solenne' ? t - ATTACCO : t + .3 }; /* se si salta alla fine, lo scampanio è già in corso */ for (const k in colpi) colpi[k] = 0; }
  for (const p of Object.values(piste)) { p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, che === 'folla' ? .5 : 1.2); p.s.stop(t + 7); }
  piste = {}; scena = che; prossimaOnda = 0;
  if (che === 'vigilia') { pista('mormorio', t, { taglio: 1500 }); pista('fila', t, { passo: .8 }); pista('legno', t, { passo: .55, taglio: 2500 }); }
  if (che === 'folla') {
    pista('folla', t); pista('folla2', t, { suono: 'folla', passo: .91, pan: -.4 }); pista('strada', t);
    pista('passi', t, { pan: -.25 }); pista('passi2', t, { passo: .93, pan: .25 }); pista('legno', t, { passo: .6, taglio: 3000 }); pista('fiato', t, { passo: .95, taglio: 3500 });
    boato(t + .1, 1.1); prossimoBoato = t + 5;
  }
  if (che === 'solenne') { pista('folla', t); pista('mormorio', t, { taglio: 2500 }); boato(t + .2, 1.2); }
}
/* i livelli si muovono piano e mai insieme: è quello che fa sembrare viva la folla */
function festa(t) {
  campane(t); if (t < prossimaOnda) return; const onda = () => caso(.6, 1.15), a = (n, v, dolce = .8) => piste[n] && piste[n].g.gain.setTargetAtTime(v * FORZA, t, dolce), suona = (v, taglio, dolce = 1) => { if (!torre) return; torre.g.gain.setTargetAtTime(v * FORZA, t, dolce); torre.f.frequency.setTargetAtTime(taglio, t, 1.5); };
  prossimaOnda = t + caso(.9, 1.7);
  if (scena === 'vigilia') { a('mormorio', .75 * onda()); a('fila', .4); a('legno', .3 * onda()); suona(.5, 1000); }
  if (scena === 'folla') {
    a('folla', .62 * folla * onda()); a('folla2', .5 * folla * onda()); a('strada', .5 * folla * onda());
    a('passi', .4); a('passi2', .34); a('legno', .28 * onda()); a('fiato', .16 * onda());
    /* la basilica è in cima: dalla porta le campane arrivano fioche e senza acuti */
    suona(.6 + .6 * salita, 2200 + 8000 * salita * salita, .4);
    if (t > prossimoBoato) { boato(t, caso(.45, .9) * folla); prossimoBoato = t + caso(4, 8); }
  }
  if (scena === 'solenne') { suona(1.35, 11000, 1.5); a('folla', .16 * onda(), 5); a('mormorio', .3 * onda(), 3); }
}
/* che cosa si sente alla festa: 'vigilia' (1482), 'folla' (la corsa di oggi, con forza e salita 0..1), 'solenne' (in cima), o null per tornare alla musica di sempre */
function diFesta(che, forza = 1, quota = 0) { avvia(); if (!AC) return; folla = forza; salita = quota; if (che !== scena) cambiaScena(che, AC.currentTime + .05); }
function battito() {
  const C = window.citta, t = AC.currentTime, assedio = document.body.classList.contains('in-assedio');
  if (window.ambiente.zitta) { musica.gain.setTargetAtTime(0, t, .15); rumori.gain.setTargetAtTime(0, t, .15); prossima = t + .2; sentiti = []; return; } /* una prova con la sua pagina e i suoi suoni (scalata.js) */
  if (scena) { musica.gain.setTargetAtTime(0, t, .3); rumori.gain.setTargetAtTime(acceso ? 1 : 0, t, .3); festa(t); prossima = t + .2; sentiti = []; return; }
  rumori.gain.setTargetAtTime(1, t, .3);
  const f = tensione(); if ((f !== null) !== (lotta !== null)) { battuta = passo = 0; prossima = t + .15; } lotta = f;
  musica.gain.setTargetAtTime(!acceso ? 0 : f !== null ? .6 : .55, t, .4);
  while (acceso && prossima < t + .6) { if (f !== null) { teso(battuta++, prossima, f); prossima += .19; } else { nota(passo++, prossima); prossima += CROMA; } }
  ascolta(C);
  if (!acceso) prossima = t + .1;
  sentiti = []; if (!acceso || !C || C.modo !== 'passo' || assedio) return;
  const g = C.giocatore, v = new window.THREE.Vector3(); C.camera.getWorldDirection(v); const rotta = Math.atan2(v.x, -v.z), perTipo = {};
  /* di ogni mestiere si sente il più vicino */
  for (const s of sorgenti(C)) { const d = Math.hypot(s.x - g.x, s.y - g.y); if (d < (PORTATA[s.tipo] || 20) && (!perTipo[s.tipo] || d < perTipo[s.tipo].d)) perTipo[s.tipo] = { ...s, d }; }
  for (const [tipo, s] of Object.entries(perTipo)) { if (!RUMORE[tipo] || tipo === 'fabbro' && t - colpito < 3) continue; /* il martello va col gesto */ const forza = Math.pow(1 - s.d / (PORTATA[tipo] || 20), 1.5); sentiti.push([tipo, Math.round(s.d), +forza.toFixed(2)]);
    if (t < (prossimo[tipo] || 0)) continue; prossimo[tipo] = t + RUMORE[tipo](t + .05, forza, Math.max(-.8, Math.min(.8, Math.sin(Math.atan2(s.x - g.x, s.y - g.y) - rotta)))); }
}
function commuta() { acceso = !acceso; try { localStorage.setItem(CHIAVE, acceso ? 'si' : 'no'); } catch (e) { /* vale fino alla ricarica */ } avvia(); return acceso; }
/* il browser lascia suonare solo dopo un gesto */
for (const n of ['pointerdown', 'keydown']) addEventListener(n, avvia, { capture: true });
/* rende fuori tempo reale un pezzo di musica o di battaglia e lo restituisce come WAV: per provarlo e ascoltarlo */
async function anteprima(secondi, forza = null) {
  const prima = [AC, musica, rumori, fruscio]; const O = new OfflineAudioContext(2, 44100 * secondi, 44100); monta(O); musica.gain.value = forza === null ? .55 : .6;
  if (forza === 'festa') { const era = [scena, piste, torre]; piste = {}; torre = null; scena = null; for (let t = .05; t < secondi; t += .1) { const q = t < 8 ? 'vigilia' : t < secondi - 13 ? 'folla' : 'solenne'; folla = 1; salita = Math.min(1, Math.max(0, (t - 8) / (secondi - 21))); if (q !== scena) cambiaScena(q, t); festa(t); } [scena, piste, torre] = era; prossimaOnda = prossimoBoato = 0; for (const k in colpi) colpi[k] = 0; }
  else for (let t = .05, k = 0; t < secondi - 1; k++) { if (forza === null) { nota(k, t); t += CROMA; } else { teso(k, t, forza); t += .19; } }
  [AC, musica, rumori, fruscio] = prima; liuti.clear();
  const b = await O.startRendering(), n = b.length, o = new DataView(new ArrayBuffer(44 + n * 4)), testo = (p, x) => [...x].forEach((c, i) => o.setUint8(p + i, c.charCodeAt(0)));
  testo(0, 'RIFF'); o.setUint32(4, 36 + n * 4, true); testo(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 2, true); o.setUint32(24, 44100, true); o.setUint32(28, 176400, true); o.setUint16(32, 4, true); o.setUint16(34, 16, true); testo(36, 'data'); o.setUint32(40, n * 4, true);
  let picco = 0, somma = 0; const L = b.getChannelData(0), R = b.getChannelData(1); for (let i = 0; i < n; i++) { picco = Math.max(picco, Math.abs(L[i]), Math.abs(R[i])); somma += L[i] * L[i]; o.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); o.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
  const u = new Uint8Array(o.buffer); let c = ''; for (let i = 0; i < u.length; i += 32768) c += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return { picco: +picco.toFixed(3), medio: +Math.sqrt(somma / n).toFixed(3), wav: btoa(c) };
}
window.ambiente = { anteprima, festa: diFesta, preparaFesta: prepara, get scena() { return scena; }, get acceso() { return acceso; }, commuta, battaglia: null, sentiti: () => sentiti, get inBattaglia() { return lotta; }, get stato() { return AC && AC.state; } };
})();
