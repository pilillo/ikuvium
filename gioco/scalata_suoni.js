/* I suoni della presa di San Leo: tutto sintetizzato (Web Audio), nessun file. Voci, grida e corno vengono da suoni.js.
   ScalataSuoni(campo) -> { sblocca(), passo(dt, camera, stato), evento(nome), commuta(), acceso, livello() }.
   Ciò che ha un posto nella scena (guardie, sasso, fuochi, assalto lontano) si sente da lì */
window.ScalataSuoni = function (C) {
'use strict';
const K = window.ScalataCampo, CHIAVE = 'ikuvium.musica' /* la stessa scelta del gioco */, caso = (a, b) => a + Math.random() * (b - a), lim = (v, a, b) => Math.max(a, Math.min(b, v));
let A = null, uscita, analisi, rumore, voci = null, acceso = true, vento, vento2, ronzio, cuoreT = 0, fiatoT = 0, crepaT = 0, tamburoT = 0, gufoT = 6, sbarraT = 0, strada = 0, ultimo = null, orecchio = { x: 0, y: 0, z: 0, dx: 1, dz: 0 }, corsaT = 0, conta = {};
try { acceso = localStorage.getItem(CHIAVE) !== 'no'; } catch (e) { /* senza memoria: acceso */ }
const passi = C.guardie.map(() => 0), sentiva = C.guardie.map(() => false);

function prepara() {
  if (A) return; const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; A = new AC();
  const comp = A.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 5; uscita = A.createGain(); uscita.gain.value = 0; analisi = A.createAnalyser(); analisi.fftSize = 2048; uscita.connect(comp); comp.connect(analisi); analisi.connect(A.destination);
  const n = A.sampleRate * 3; rumore = A.createBuffer(1, n, A.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const giro = (f, q, tipo) => { const s = A.createBufferSource(), k = A.createBiquadFilter(), g = A.createGain(); s.buffer = rumore; s.loop = true; k.type = tipo; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; s.connect(k); k.connect(g); g.connect(uscita); s.start(0, Math.random() * 2); return { k, g }; };
  vento = giro(260, .6, 'lowpass'); vento2 = giro(720, 5, 'bandpass');
  /* il ronzio teso di quando ti stanno notando */
  ronzio = A.createGain(); ronzio.gain.value = 0; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; for (const f of [55, 58.3, 82.4]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); } lp.connect(ronzio); ronzio.connect(uscita);
  if (window.Suoni) { voci = window.Suoni.crea(); voci.muto(!acceso); }
}
function sblocca() { prepara(); if (!A) return; if (A.state !== 'running') A.resume(); uscita.gain.setTargetAtTime(acceso ? .9 : 0, A.currentTime, .3); if (voci) voci.sblocca(); }

/* un posto nella scena: volume e lato secondo chi ascolta */
function posto(p, forte = 1, rif = 3) { const g = A.createGain(); if (!p) { g.gain.value = forte; g.connect(uscita); return g; } const x = p.x - orecchio.x, z = p.z - orecchio.z, y = (p.y ?? orecchio.y) - orecchio.y, d = Math.hypot(x, y, z); g.gain.value = forte * rif / Math.max(rif, d); const pan = A.createStereoPanner(); pan.pan.value = lim((x * orecchio.dx + z * orecchio.dz) / Math.max(2, d), -1, 1) * .85; g.connect(pan); pan.connect(uscita); return g; }
const inviluppo = (g, t, att, vol, dura) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dura); };
function soffio(dove, { t = 0, dura = .1, f = 1000, a = f, q = .8, tipo = 'bandpass', vol = .3, att = .004 }) { const q0 = A.currentTime + t, s = A.createBufferSource(), k = A.createBiquadFilter(), g = A.createGain(); s.buffer = rumore; k.type = tipo; k.Q.value = q; k.frequency.setValueAtTime(f, q0); k.frequency.exponentialRampToValueAtTime(Math.max(30, a), q0 + dura); inviluppo(g, q0, att, vol, dura); s.connect(k); k.connect(g); g.connect(dove); s.start(q0, Math.random() * 2.5, dura + .05); }
function tono(dove, { t = 0, dura = .2, f = 200, a = f, forma = 'sine', vol = .2, att = .004 }) { const q0 = A.currentTime + t, o = A.createOscillator(), g = A.createGain(); o.type = forma; o.frequency.setValueAtTime(f, q0); o.frequency.exponentialRampToValueAtTime(Math.max(20, a), q0 + dura); inviluppo(g, q0, att, vol, dura); o.connect(g); g.connect(dove); o.start(q0); o.stop(q0 + dura + .05); }
/* un sasso che batte: tocco secco, corpo di pietra */
const toc = (dove, t, v, f = 1) => { soffio(dove, { t, dura: .035, f: 3200 * f, q: 1.2, vol: v * .8 }); tono(dove, { t, dura: .07, f: 940 * f * caso(.9, 1.1), a: 620 * f, forma: 'triangle', vol: v * .5 }); tono(dove, { t, dura: .05, f: 2130 * f * caso(.9, 1.1), vol: v * .25 }); };
const passoSu = (dove, v, erba) => { if (erba) { soffio(dove, { dura: .13, f: 900, a: 420, q: .6, vol: v * .5, att: .02 }); tono(dove, { dura: .07, f: 90, a: 55, vol: v * .5 }); } else { for (let i = 0; i < 4; i++) soffio(dove, { t: i * .018 + caso(0, .012), dura: .04, f: caso(1500, 3400), q: 2, vol: v * caso(.2, .45) }); tono(dove, { dura: .06, f: 105, a: 60, vol: v * .6 }); } };
const lontana = (p, rif) => { const x = p.x - orecchio.x, z = p.z - orecchio.z, d = Math.hypot(x, z); return [d * (rif || 1), lim((x * orecchio.dx + z * orecchio.dz) / Math.max(2, d), -1, 1)]; };
const voce = (nome, p) => { if (voci) voci.evento(nome, ...lontana(p)); };

const EVENTI = {
  presa() { const g = posto(null, 1); soffio(g, { dura: .07, f: 1400, a: 700, vol: .3 }); soffio(g, { t: .05, dura: .16, f: 3000, a: 1800, q: .7, vol: .07, att: .03 }); tono(g, { dura: .05, f: 140, a: 80, vol: .22 }); soffio(g, { t: caso(.22, .34), dura: .2, f: 1900, a: 900, q: .7, vol: .1, att: .05 }); if (Math.random() < .3) for (let i = 0; i < 3; i++) toc(g, .3 + i * caso(.12, .2), .05 / (i + 1), 1.6); },
  marcia() { const g = posto(null, 1); EVENTI.presa(); for (let i = 0; i < 7; i++) soffio(g, { t: .1 + i * caso(.08, .16), dura: .05, f: caso(500, 1600), q: 3, vol: .16 }); },
  sbriciola() { const g = posto(null, 1); soffio(g, { dura: .5, f: 1500, a: 260, q: .5, vol: .75, tipo: 'lowpass' }); tono(g, { dura: .22, f: 120, a: 45, vol: .5 }); let t = .25; for (let i = 0; i < 11; i++) { toc(g, t, .32 * Math.pow(.8, i), caso(.6, 1.3)); t += caso(.13, .3); } EVENTI.sforzo(); },
  sforzo() { const g = posto(null, 1); soffio(g, { dura: .24, f: 620, a: 380, q: 3, vol: .3, att: .02 }); tono(g, { dura: .2, f: 165, a: 118, forma: 'sawtooth', vol: .045, att: .03 }); },
  sosta() { const g = posto(null, 1); soffio(g, { t: .1, dura: .75, f: 900, a: 420, q: 1.6, vol: .2, att: .16 }); passoSu(g, .25, false); },
  caduta() { const g = posto(null, 1); soffio(g, { dura: .75, f: 300, a: 1500, q: .7, vol: .5, att: .4 }); tono(g, { t: .72, dura: .3, f: 85, a: 38, vol: .85 }); soffio(g, { t: .72, dura: .25, f: 380, a: 160, vol: .5 }); for (let i = 0; i < 5; i++) soffio(g, { t: .8 + i * .14, dura: .11, f: 520 - i * 40, q: 7, vol: .13, att: .03 }); },
  ciglio() { EVENTI.sosta(); }, corte() { const g = posto(null, 1); passoSu(g, .5, false); soffio(g, { dura: .2, f: 700, a: 300, vol: .2 }); },
  liscio() { soffio(posto(null, 1), { dura: .4, f: 1500, a: 1000, vol: .14, att: .08 }); },
  lancio() { soffio(posto(null, 1), { dura: .28, f: 500, a: 1700, q: 1.4, vol: .3, att: .1 }); },
  sasso() { if (!C.tonfo) return; const g = posto({ ...C.tonfo, y: K.CORTE_Y }, 1.5, 8); let t = 0; for (let i = 0; i < 6; i++) { toc(g, t, .8 * Math.pow(.6, i), caso(.8, 1.1)); t += .19 * Math.pow(.76, i); } },
  scoperto() { voce('grido', C.chi || C.io); const g = posto(null, 1); for (const f of [146, 155, 220]) tono(g, { dura: 1.1, f, a: f * .97, forma: 'sawtooth', vol: .09, att: .01 }); tono(g, { dura: .5, f: 70, a: 38, vol: .7 }); },
  aperta() { const p = { x: K.PORTA.x, y: K.CORTE_Y + 1.5, z: K.PORTA.z }, g = posto(p, 1.4, 9); tono(g, { dura: .3, f: 110, a: 52, vol: .9 }); soffio(g, { dura: .16, f: 480, a: 200, vol: .7 }); toc(g, .16, .5, .45); toc(g, .3, .3, .5); /* i cardini */ for (let i = 0; i < 26; i++) tono(g, { t: .5 + i * .045, dura: .06, f: 210 + Math.sin(i * .7) * 50 + i * 5, forma: 'sawtooth', vol: .07 }); tono(g, { t: 1.75, dura: .4, f: 75, a: 40, vol: .8 }); setTimeout(() => { voce('corno', { x: orecchio.x, z: orecchio.z + 1 }); }, 1900); for (let i = 0; i < 7; i++) setTimeout(() => voce('grido', { x: -34 + i * 2, z: 44 }), 2300 + i * 430); }
};
function evento(n) { conta[n] = (conta[n] || 0) + 1; if (A && acceso && A.state === 'running' && EVENTI[n]) EVENTI[n](); }

function passo(dt, cam, { attivo = true, intro = 1 } = {}) {
  if (!A || A.state !== 'running') return; const T = A.currentTime, e = cam.matrixWorld.elements; orecchio = { x: cam.position.x, y: cam.position.y, z: cam.position.z, dx: e[0], dz: e[2] };
  const rupe = C.fase === 'rupe', aria = intro < 1 ? 1 : rupe ? .75 + C.posa().v / 90 : C.fase === 'spalto' ? .85 : C.fase === 'muro' ? .7 : .32, r = .55 + .3 * Math.sin(T * .31) + .2 * Math.sin(T * .83 + 1);
  vento.g.gain.setTargetAtTime(.3 * aria * r, T, .4); vento.k.frequency.setTargetAtTime(170 + 230 * r, T, .5); vento2.g.gain.setTargetAtTime(.05 * aria * r * r, T, .5); vento2.k.frequency.setTargetAtTime(520 + 420 * r, T, .6);
  if (!acceso) return;
  /* di là, sotto il paese, il finto assalto: tamburi e grida, lontani */
  tamburoT -= dt; if (tamburoT <= 0 && C.fase !== 'fine') { tamburoT = 2.35; const p = { x: -170, z: 25, y: 5 }, f = C.fase === 'corte' ? .5 : 1, g = posto(p, 2.2 * f, 45); for (const [t, v] of [[0, 1], [.42, .5], [.84, .75], [1.05, .45]]) { tono(g, { t, dura: .4, f: 78, a: 46, vol: .5 * v }); soffio(g, { t, dura: .12, f: 190, vol: .2 * v }); } if (Math.random() < .4) voce('grido', { x: orecchio.x + (p.x - orecchio.x) * .5, z: orecchio.z + (p.z - orecchio.z) * .5 }); }
  gufoT -= dt; if (gufoT <= 0) { gufoT = caso(17, 34); const g = posto({ x: orecchio.x + caso(-40, 40), z: orecchio.z + caso(10, 40), y: 20 }, .9, 12); for (const [t, d] of [[0, .5], [.95, .16], [1.2, .16], [1.45, .75]]) tono(g, { t, dura: d, f: 372, a: 350, vol: .13, att: .06 }); }
  if (!attivo) return;
  /* fiato corto */
  if (C.pareti[C.fase]) { fiatoT -= dt; const s = 1 - C.fiato / 100; if (fiatoT <= 0 && s > .3) { const lungo = 1.5 - s * .85; fiatoT = lungo; const g = posto(null, 1); soffio(g, { dura: lungo * .42, f: 1300, a: 1900, q: 1.3, vol: .05 + s * .1, att: lungo * .2 }); soffio(g, { t: lungo * .48, dura: lungo * .48, f: 950, a: 480, q: 1.5, vol: .07 + s * .16, att: lungo * .1 }); } }
  /* i tuoi passi */
  if (C.fase === 'spalto' || C.fase === 'corte') { const io = C.io; if (ultimo) strada += Math.min(1, Math.hypot(io.x - ultimo.x, io.z - ultimo.z)); ultimo = { x: io.x, z: io.z }; if (strada > (io.vel > 3 ? 1.15 : io.basso ? .62 : .78)) { strada = 0; passoSu(posto(null, 1), io.basso ? .1 : io.vel > 3 ? .7 : .27, C.fase === 'spalto'); } }
  /* le guardie: passi, ferraglia, e la voce quando sentono qualcosa */
  C.guardie.forEach((g, i) => { if (rupe || C.fase === 'fine') return; const y = g.alto ? K.GIRO_Y : K.CORTE_Y; if (g.vel) { passi[i] += g.vel * dt; if (passi[i] > .74) { passi[i] = 0; const d = posto({ x: g.x, y, z: g.z }, 1.1, 4.5); passoSu(d, .55, false); for (let k = 0; k < 2; k++) tono(d, { t: caso(0, .09), dura: .07, f: caso(2600, 4300), vol: .035 }); } }
    const s = !!g.sente || g.sospetto > .3; if (s && !sentiva[i]) voce('voce', g); sentiva[i] = s; });
  /* fuochi */
  crepaT -= dt; if (crepaT <= 0 && C.fase === 'corte') { crepaT = caso(.04, .22); const f = K.FUOCHI[Math.floor(caso(0, K.FUOCHI.length))], g = posto({ x: f[0], y: K.CORTE_Y + 1.2, z: f[1] }, .9, 2.5); soffio(g, { dura: caso(.01, .05), f: caso(900, 4200), q: 2, vol: caso(.05, .35) }); }
  /* chi ti sta notando: ronzio e cuore */
  const v = rupe || C.fase === 'fine' ? 0 : lim(C.vista, 0, 1); ronzio.gain.setTargetAtTime(v * .13, T, .12); cuoreT -= dt; const batte = Math.max(v, C.pareti[C.fase] && C.fiato < 25 ? .5 : 0); if (batte > .08 && cuoreT <= 0) { cuoreT = .95 - batte * .45; const g = posto(null, 1); tono(g, { dura: .13, f: 62, a: 40, vol: .35 + batte * .5 }); tono(g, { t: .17, dura: .12, f: 54, a: 36, vol: .22 + batte * .35 }); }
  /* la sbarra che striscia */
  sbarraT -= dt; if (C.fermoSbarra && sbarraT <= 0) { sbarraT = caso(.16, .3); const g = posto(null, 1); soffio(g, { dura: .2, f: caso(300, 520), a: 260, q: 4, vol: .32, att: .04 }); tono(g, { dura: .16, f: caso(95, 140), a: 90, forma: 'sawtooth', vol: .06, att: .03 }); }
  /* i rinforzi di corsa */
  if (C.fase === 'fine') { corsaT -= dt; C.dopo = (C.dopo || 0) + dt; if (corsaT <= 0 && C.dopo > 1 && C.dopo < 8) { corsaT = .07; const g = posto({ x: -38 + (C.dopo - 1) * 4 + caso(-4, 4), y: K.CORTE_Y, z: 44 }, 1.2, 5); passoSu(g, .45, false); tono(g, { dura: .05, f: caso(2300, 4200), vol: .04 }); } }
}
function commuta() { acceso = !acceso; try { localStorage.setItem(CHIAVE, acceso ? 'si' : 'no'); } catch (e) { /* vale fino alla ricarica */ } if (A) uscita.gain.setTargetAtTime(acceso ? .9 : 0, A.currentTime, .1); if (voci) voci.muto(!acceso); return acceso; }
const livello = () => { if (!A) return -1; const d = new Float32Array(2048); analisi.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length); };
return { sblocca, passo, evento, commuta, livello, conta, get acceso() { return acceso; }, get stato() { return A ? A.state : 'spento'; } };
};
