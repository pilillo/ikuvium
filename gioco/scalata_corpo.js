/* Il corpo di chi sale: mani e piedi vanno ciascuno alla sua presa, uno alla volta, e braccia e gambe si piegano di conseguenza.
   ScalataCorpo(THREE, figura, campo) -> { arrampica(dt), piedi(dt) }. figura: quella di creaFiguraAlta */
window.ScalataCorpo = function (T3, fig, C) {
'use strict';
const V = () => new T3.Vector3(), lim = (v, a, b) => Math.max(a, Math.min(b, v)), dolce = (t, a, b) => { const k = lim((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, misto = (a, b, k) => a + (b - a) * k;
let ossa = null, riposo = null, gesto = null, lato = 1, ora = null, meta = null, mossa = null, respiro = 0, nLiscio = null;
function cerca() { const o = {}; let sk = null; fig.gruppo.traverse(b => { if (b.isBone) o[b.name] = b; if (b.isSkinnedMesh && !sk) sk = b.skeleton; }); if (!o.mano_s || !sk) return false; ossa = o; riposo = {}; sk.bones.forEach((b, i) => { riposo[b.name] = new T3.Quaternion().setFromRotationMatrix(sk.boneInverses[i].clone().invert()); }); return true; }
fig.gesto = r => { if (gesto) gesto(r); };

/* appoggi per una posizione: [mano s, mano d, piede s, piede d], ognuno { u, v, n } */
function appoggi(w, a, guida) {
  const sup = (u, v, k = 0) => ({ u, v, n: w.sporge(u, v) + k });
  if (a.tipo === 'cengia' || a.tipo === 'cima') { const k = w === C.pareti.muro ? .3 : .42; return [sup(a.u - .27, a.v + 1.3, .02), sup(a.u + .25, a.v + 1.42, .02), { ...sup(a.u - .15, a.v, k) }, { ...sup(a.u + .16, a.v, k) }]; }
  const vicina = (u, v, r, no) => { let m = null, d = r; for (const p of w.prese) { if (p === no || p.rotta || p.tipo === 'marcia') continue; const q = Math.hypot(p.u - u, (p.v - v) * 1.1); if (q < d) { d = q; m = p; } } return m ? sup(m.u, m.v, .13) : sup(u, v, .03); };
  const alta = sup(a.u, a.v, .13), altra = vicina(a.u - guida * .42, a.v - .22, .4, a), m = (a.u + altra.u) / 2;
  const su = vicina(m - guida * .2, a.v - 1.26, .3), giu = vicina(m + guida * .2, a.v - 1.6, .3);
  return guida > 0 ? [altra, alta, su, giu] : [alta, altra, giu, su];
}
const bacino = (a, m, w) => a.tipo === 'cengia' || a.tipo === 'cima' ? { u: a.u, v: a.v + .9, d: w === C.pareti.muro ? .42 : .55 } : { u: (m[0].u + m[1].u) * .3 + (m[2].u + m[3].u) * .2, v: a.v - .93, d: .3 };

/* due segmenti: l'articolazione di mezzo va verso «polo» */
const A = V(), B = V(), E = V(), T = V(), P = V(), d1 = V(), d2 = V(), Q = new T3.Quaternion(), Q2 = new T3.Quaternion(), QP = new T3.Quaternion();
function giraMondo(o, q) { o.getWorldQuaternion(Q2); o.parent.getWorldQuaternion(QP); o.quaternion.copy(QP.invert().multiply(q.clone().multiply(Q2))); o.updateMatrixWorld(true); }
function allunga(n1, n2, n3, bersaglio, polo) { const a = ossa[n1], b = ossa[n2], c = ossa[n3]; a.getWorldPosition(A); b.getWorldPosition(B); c.getWorldPosition(E); const l1 = A.distanceTo(B), l2 = B.distanceTo(E); T.copy(bersaglio).sub(A); let d = T.length(); d = lim(d, Math.abs(l1 - l2) + .02, l1 + l2 - .004); T.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)); P.copy(polo).addScaledVector(T, -polo.dot(T)).normalize(); const G = V().copy(A).addScaledVector(T, x).addScaledVector(P, y), F = V().copy(A).addScaledVector(T, d);
  giraMondo(a, Q.setFromUnitVectors(d1.copy(B).sub(A).normalize(), d2.copy(G).sub(A).normalize())); b.getWorldPosition(B); c.getWorldPosition(E); giraMondo(b, Q.setFromUnitVectors(d1.copy(E).sub(B).normalize(), d2.copy(F).sub(B).normalize())); }
const base = (x, y, z) => new T3.Quaternion().setFromRotationMatrix(new T3.Matrix4().makeBasis(x, y, z));
const MANO = { d: base(new T3.Vector3(0, 0, 1), new T3.Vector3(0, -1, 0), new T3.Vector3(1, 0, 0)), s: base(new T3.Vector3(0, 0, -1), new T3.Vector3(0, -1, 0), new T3.Vector3(-1, 0, 0)) };
function orienta(n, r) { const o = ossa[n]; fig.gruppo.getWorldQuaternion(Q); o.parent.getWorldQuaternion(QP); o.quaternion.copy(QP.invert().multiply(Q).multiply(r).multiply(riposo[n])); o.updateMatrixWorld(true); }

function arrampica(dt) {
  const w = C.pareti[C.fase], m = C.moto, a = m ? m.da : C.qui; respiro += dt;
  if (!ora || ora.w !== w || (!m && ora.a !== a && (!meta || meta.a !== a))) { ora = { w, a, p: appoggi(w, a, lato) }; meta = null; mossa = null; nLiscio = null; }
  if (m && mossa !== m) { if (meta && meta.a === m.da) ora = meta; mossa = m; const du = m.a.u - m.da.u; lato = m.scivola ? lato : du > .28 ? 1 : du < -.28 ? -1 : -lato; meta = { w, a: m.a, p: appoggi(w, m.a, lato) }; }
  if (!m && meta) { ora = meta; meta = null; mossa = null; }
  const k = m ? m.t / m.dura : 0, g = lato > 0 ? 1 : 0, issa = m && (m.a.tipo === 'cengia' || m.a.tipo === 'cima'), F = m && m.scivola ? [[0, .6], [0, .6], [.1, .8], [.2, 1]] : [];
  if (!F.length) { F[g] = issa ? [.0, .2] : [0, .36]; F[1 - g] = issa ? [.18, .38] : [.5, .82]; F[3 - g] = issa ? [.5, .75] : [.28, .6]; F[2 + g] = issa ? [.72, .97] : [.68, 1]; }
  const p = ora.p.map((q, i) => { if (!meta) return { ...q, su: 0 }; const e = dolce(k, ...F[i]), r = meta.p[i], arco = Math.sin(e * Math.PI) * (i < 2 ? .1 : .13); 
    /* per issarsi: prima le mani sull'orlo della cengia, poi in alto sulla parete */
    if (issa && i < 2) { const orlo = { u: r.u, v: meta.a.v + .02, n: w.sporge(r.u, meta.a.v) + (w === C.pareti.muro ? .1 : .5) }, z = dolce(k, .66 + i * .08, .9 + i * .1); return { u: misto(misto(q.u, orlo.u, e), r.u, z), v: misto(misto(q.v, orlo.v, e), r.v, z), n: misto(misto(q.n, orlo.n, e), r.n, z) + arco + Math.sin(z * 3.14) * .12 }; }
    return { u: misto(q.u, r.u, e), v: misto(q.v, r.v, e), n: misto(q.n, r.n, e) + arco }; });
  const b0 = bacino(ora.a, ora.p, w), b1 = meta ? bacino(meta.a, meta.p, w) : b0, e = dolce(k, .1, .94), b = { u: misto(b0.u, b1.u, e), v: misto(b0.v, b1.v, e), d: misto(b0.d, b1.d, e) };
  b.u += m ? -Math.sin(k * Math.PI) * lato * .05 : 0; b.v += Math.sin(respiro * 1.9) * .006; const fatica = C.fiato < 30 && !m ? .006 : 0; b.u += Math.sin(respiro * 31) * fatica;
  /* il bacino non si allontana più di quanto braccia e gambe concedono */
  for (let i = 0; i < 4; i++) { for (const [j, su, l] of [[0, .47, -.2], [1, .47, .2], [2, -.03, -.09], [3, -.03, .09]]) { const x = p[j].u - b.u - l, y = p[j].v - b.v - su, r = Math.hypot(x, y), max = j < 2 ? .57 : .76; if (r > max && !(m && dolce(k, ...F[j]) > 0 && dolce(k, ...F[j]) < 1)) { const f = (r - max) / r * .6; b.u += x * f; b.v += y * f; } } }
  const n = Math.max(w.sporge(b.u, b.v) + b.d, w.sporge(b.u, b.v + .45) + .26, w.sporge(b.u, b.v + .75) + .22, w.sporge(b.u, b.v - .4) + .16); nLiscio = nLiscio === null ? n : nLiscio + (n - nLiscio) * Math.min(1, dt * 9);
  const verso = Math.atan2(-w.N[0], w.N[1]), G = fig.gruppo; G.rotation.set(0, -verso, 0); G.position.set(...w.mondo(b.u, b.v - .92, nLiscio));
  const spinta = m ? Math.sin(k * Math.PI) : 0, orl = lim((w.sporge(b.u, b.v + .5) - w.sporge(b.u, b.v)) * .6, -.25, .25);
  gesto = r => { r('bacino', 0, lato * spinta * .12, -lato * spinta * .07); r('busto', -.05 + orl * .4, 0, lato * spinta * .06); r('petto', -.03, -lato * spinta * .1); r('collo', .16); r('testa', m ? .34 : .22 + Math.sin(respiro * .5) * .1, m ? -lato * .2 : Math.sin(respiro * .37) * .35); };
  fig.posa(0, dt, false); gesto = null; if (!ossa && !cerca()) return b;
  G.updateMatrixWorld(true);
  const mondo = (q, x = 0, y = 0, z = 0) => new T3.Vector3(...w.mondo(q.u + x, q.v + y, q.n + z)), dir = (x, y, z) => new T3.Vector3(w.T[0] * x + w.N[0] * z, y, w.T[1] * x + w.N[1] * z);
  for (const [i, l, s] of [[0, 's', -1], [1, 'd', 1]]) { allunga('spalla_' + l, 'gomito_' + l, 'mano_' + l, mondo(p[i], 0, -.09, .05), dir(s * .75, -.75, .55)); orienta('mano_' + l, MANO[l]); }
  for (const [i, l, s] of [[2, 's', -1], [3, 'd', 1]]) { allunga('anca_' + l, 'ginocchio_' + l, 'piede_' + l, mondo(p[i], s * .02, .1, .1), dir(s * .6, .5, .7)); orienta('piede_' + l, new T3.Quaternion().setFromEuler(new T3.Euler(.28, -s * .4, 0, 'YXZ'))); }
  return b;
}
let fase = 0;
function piedi(dt, quotaY, mira) { const io = C.io, G = fig.gruppo; ora = null; meta = null; if (!ossa) cerca(); giu += ((io.basso ? 1 : 0) - giu) * Math.min(1, dt * 8);
  fase += dt * io.vel / 1.15 * Math.PI * 2 * .5; const s = Math.sin(fase), mosso = io.vel > .1 ? 1 : 0;
  carica += ((mira ? 1 : 0) - carica) * Math.min(1, dt * 9); scatto = Math.max(0, scatto - dt / .38);
  gesto = giu < .02 && carica < .02 && !scatto ? null : r => { const c = giu; if (c >= .02) { r('busto', -.42 * c); r('petto', -.2 * c); r('collo', .2 * c); r('testa', .3 * c); for (const [l, f] of [['s', 1], ['d', -1]]) { const a = s * f * mosso; r('anca_' + l, .95 * c + a * .4, 0, 0, 'ZXY'); r('ginocchio_' + l, -1.45 * c - Math.max(0, Math.cos(fase) * f) * .4 * mosso); r('piede_' + l, .4 * c); r('spalla_' + l, .35 * c - a * .3, 0, 0, 'ZXY'); r('gomito_' + l, .9 * c); } }
    /* il braccio si carica dietro la testa, poi scatta in avanti */
    if (carica > .02 || scatto) { const k = scatto ? scatto : 0, q = Math.max(carica, k); r('petto', -.2 * c + .16 * carica - .3 * k * (1 - k) * 4, -.45 * carica + .5 * k * (1 - k) * 4); r('spalla_d', scatto ? .5 + 2.3 * k : misto(.35 * c, 2.75, q), 0, .25 * q, 'ZXY'); r('gomito_d', scatto ? .15 + 1.5 * k : misto(.2, 1.75, q)); r('spalla_s', misto(.35 * c, 1.25, carica), 0, 0, 'ZXY'); r('gomito_s', .35); } };
  G.position.set(io.x, quotaY - .24 * giu, io.z); G.rotation.set(0, -io.verso, 0); fig.posa(io.vel, dt, false); gesto = null; }
let giu = 0, carica = 0, scatto = 0;
return { arrampica, piedi, lancia() { scatto = 1; carica = 0; } };
};
