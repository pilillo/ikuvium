/* La presa di San Leo, prova: solo regole, nessuna grafica (si provano in node).
   Tre tempi: la rupe (fiato e prese marce), la cinta (trovare dove il muro è sbrecciato e non farsi vedere), la porta da aprire ai rinforzi.
   La pianta è quella vera (OpenStreetMap); quote interne, guardie, breccia, andito e posto della porta sono ipotesi o invenzioni.
   Assi: x est, z sud, y in alto (quota sul mare meno 600). ScalataCampo.crea({ seme }) */
(function (G) {
'use strict';
const PASSO_Z = 70, CIGLIO = 39, CORTE_Y = 46, GIRO_Y = 49.2;
/* la cinta sud, i corpi e il cortile: [x, z] */
const SPALTO = [[-3, 51], [.6, 54.5], [15.7, 57.7], [13.9, 60], [14.5, 63], [17.5, 64.3], [21.4, 62.8], [24.5, 57.6], [31, 49.6], [32, 69.2], [-3, 69.2]];
/* il cortile: area larga; a fermare il passo sono i solidi, gli stessi volumi che la scena disegna */
const CORTE = [[29.5, 50.5], [6.3, 35], [2.5, 30], [-6.9, 20], [-10, 12], [-9, -11], [-27.5, -11], [-27.5, 26], [-13.8, 22], [-5, 32], [-5, 40], [-14.5, 38], [-33.6, 38], [-33.6, 49], [-21.3, 47], [-10.3, 44.5], [.6, 55.2], [15.7, 58.4], [24.2, 58.5]];
const VER = P => P.map(p => [p[0], -p[1]]);
/* corpi alti: pianta e quota della gronda. La scena li alza da qui */
const CORPI = { mastio: { P: VER([[-8.8, 10], [-11.4, 2.2], [-13.7, -14.6], [-6.9, -24.4], [.6, -32.3], [6.3, -37.8], [26.4, -49.4], [37.8, -37.1], [27.6, -22.7], [11.5, 14], [3.6, 18.8], [-5, 24]]), y: 66 },
  torre1: { P: VER([[-15.2, 2.4], [-14.4, 10.8], [-7, 10], [-7.6, 2]]), y: 68.5 }, torre2: { P: VER([[-14.6, -14.2], [-8.2, -23.4], [-2.4, -19], [-9, -10]]), y: 69.5 },
  nord: { P: VER([[-22.8, 40], [.3, 28.9], [3.3, 19], [-6.4, 24.4], [-22.5, 30.2]]), y: 53.5 }, ovest: { P: VER([[-32.4, -41.6], [-26.6, -28], [-13.8, -24.6], [-7.6, -32.2], [-7.3, -39.7], [-14.5, -40.2]]), y: 52.4 } };
/* cinte: linea esterna, verso di fuori, quanto sporgono al piede e quanto sono spesse */
/* la cinta sud è un muro solo, a spigoli raccordati, che entra nella torretta da tutti e due i lati: la scena la alza da qui */
const MURA_SUD = [[[38, 40.5], [24.2, 57.6], [20, 60.2]], [[17.6, 59.2], [15.7, 57.5], [.6, 54.3], [-10.3, 43], [-21.3, 46.2], [-33.2, 48.7]]];
const CINTE = [...MURA_SUD.flatMap(L => L.slice(1).map((b, i) => [L[i], b, -1, .95, 1.32])), [[-27.4, -11.4], [-27.2, 27.5], 1, .7, 2.42], [[-23.8, -31], [-27.4, -10.4], 1, .7, 2.42]];
/* il pavimento finisce dentro lo spessore dei muri */
const PAVIMENTO = [[30, 50], [6.3, 35], [2.5, 30], [-6.9, 20], [-10, 12], [-9, -11], [-26, -11], [-26, 26], [-13.8, 22], [-5, 32], [-5, 40], [-14.5, 38], [-33.4, 38], [-33.4, 47.9], [-21.3, 45.5], [-10.4, 42.3], [.8, 53.6], [15.9, 56.8], [18.4, 59.5], [23.6, 57]];
const rett = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const TRAVERSA = rett(-27, -11.4, -12, -10.4), BATTENTE = { P: rett(-32.35, 42.5, -32.05, 46), y: 49, porta: true };
const TONDI = [{ x: 18.4, z: 60.7, r: 4.3, y: 53 }, { x: -33.4, z: 33.6, r: 7.95, y: 55 }, { x: .6, z: 54.3, r: 1.25, y: 50.3 }, { x: 15.7, z: 57.5, r: 1.25, y: 50.3 }, { x: 24.2, z: 57.6, r: 1.25, y: 50.3 }, { x: -10.3, z: 43, r: 1.2, y: 50.3 }, { x: -21.3, z: 46.2, r: 1.2, y: 50.3 }];
const SOLIDI = [...Object.values(CORPI), ...CINTE.map(([a, b, f, o, i]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * f, (b[0] - a[0]) / l * f]; return { P: [[a[0] + n[0] * o, a[1] + n[1] * o], [b[0] + n[0] * o, b[1] + n[1] * o], [b[0] - n[0] * i, b[1] - n[1] * i], [a[0] - n[0] * i, a[1] - n[1] * i]], y: 50.3 }; }),
  { P: TRAVERSA, y: 50.5 }, { P: rett(-33.75, 40.9, -32.25, 42.65), y: 51 }, { P: rett(-33.75, 45.85, -32.25, 48.9), y: 51 }, BATTENTE].map(q => ({ ...q, x0: Math.min(...q.P.map(p => p[0])), x1: Math.max(...q.P.map(p => p[0])), z0: Math.min(...q.P.map(p => p[1])), z1: Math.max(...q.P.map(p => p[1])) }));
const GIRO = [[-9.9, 42.7], [1.2, 53.8], [15.2, 57]]; /* il cammino in cima alla cinta */
const PORTA = { x: -32.24, z: 44.25 };
/* alto: ripara anche chi sta in piedi; gli altri solo chi è chinato */
const RIPARI = [{ x: 10.2, z: 51.3, r: 1.15, che: 'legna', alto: true }, { x: 1.8, z: 45.6, r: 1.35, che: 'carro' }, { x: -3.9, z: 45.9, r: .75, che: 'botti', alto: true }, { x: 6.8, z: 41.6, r: 1, che: 'pozzo' }, { x: 16.5, z: 50.2, r: .95, che: 'casse' }, { x: -21, z: 43.9, r: .6, che: 'casse' }, { x: -27, z: 42.75, r: .55, che: 'sacchi' }, { x: -4.6, z: 28.2, r: .7, che: 'botti', alto: true }, { x: -23.2, z: 12, r: 1, che: 'casse' }, { x: -6.3, z: 40.75, r: .3, che: 'braciere' }];
const FUOCHI = [[-6.3, 40.75], [15.2, 45.3], [-31.7, 42.9]];
const LUNA = (() => { const v = [-.72, .54, .46], l = Math.hypot(...v); return v.map(k => k / l); })(); /* verso la luna */
const SUONO = 14, PASSI = 7; /* metri a cui si sente un sasso, e chi corre */
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const dentro = (P, x, z) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
const bordo = (P, x, z, chiuso = true) => { let m = 1e9, o = null; for (let i = 0; i < P.length - (chiuso ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ez = b[1] - a[1], k = lim(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez), 0, 1), qx = a[0] + ex * k, qz = a[1] + ez * k, d = Math.hypot(qx - x, qz - z); if (d < m) { m = d; o = [qx, qz]; } } return { d: m, q: o }; };
/* distanza dal solido più vicino (negativa dentro); chiuse: conta anche il battente della porta */
const dSolidi = (x, z, chiuse = true) => { let m = 99; for (const q of SOLIDI) { if (q.porta && !chiuse) continue; const g = Math.max(q.x0 - x, x - q.x1, q.z0 - z, z - q.z1); if (g > m || g > 3) continue; const d = bordo(q.P, x, z).d * (dentro(q.P, x, z) ? -1 : 1); if (d < m) m = d; } for (const t of TONDI) m = Math.min(m, Math.hypot(t.x - x, t.z - z) - t.r); return m; };
const altoIn = (x, z) => { let y = 0; for (const q of SOLIDI) if (!q.porta && q.y > y && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && dentro(q.P, x, z)) y = q.y; for (const t of TONDI) if (t.y > y && Math.hypot(t.x - x, t.z - z) < t.r) y = t.y; return y; };
/* rumore a valori */
const h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const rum = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - w) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * w - .5; };

/* ---------- le due pareti: u di traverso, v in alto, il valore è quanto sporge ---------- */
const strapiombo = v => v > 0 ? Math.pow(Math.max(0, 30 - v), 1.15) * .15 : 7.5 - v * .5;
function rupe(u, v) {
  const costola = (c, l, f) => f * Math.exp(-Math.pow((u - c - Math.sin(v * .16 + c) * 1.1) / l, 2));
  const largo = Math.max(0, Math.abs(u) - 22), testa = lim((v - 26) / 4, 0, 1);
  return strapiombo(v) + (rum(u * .16 + 3, v * .06) * 3.4 + costola(-5.5, 1.5, 1.7) + costola(6.5, 1.9, 1.5) - costola(1.2, 1.1, 1)) * (1 - testa * .75)
    + rum(u * .55, v * .3 + 7) * 1.1 + rum(u * 1.5 + 2, v * 1.1) * .4 + Math.pow(Math.abs(rum(u * .9 + 11, v * .22)) * 2, .5) * .35 - .25 - Math.pow(largo, 1.5) * .28;
}
const MURO_ALTO = 9.1; /* dal piede al colmo del parapetto */
const scarpa = v => Math.max(0, 4.6 - v) * .2;

function preseRupe(caso) {
  const A = [], metti = (u, v, tipo) => { const k = A.find(a => Math.hypot(a.u - u, a.v - v) < .42); if (k) { if (tipo === 'cengia' || tipo === 'cima') k.tipo = tipo; return k; } const a = { id: A.length, u, v, tipo }; A.push(a); return a; };
  metti(0, 0, 'cengia');
  /* a sinistra lunga e sana; in mezzo il camino, corto ma marcio; a destra una via di mezzo */
  const VIE = [{ n: [[0, 0], [-4, 6], [-8.5, 11], [-7, 17], [-9, 23], [-6, 30]], m: 0 }, { n: [[0, 0], [1, 8], [2, 15], [.6, 23], [1.5, 30]], m: .34 }, { n: [[0, 0], [4.5, 5], [8.5, 12], [6, 19], [8.5, 25], [7, 30]], m: .18 }];
  for (const via of VIE) { let marce = 0;
    for (let i = 1; i < via.n.length; i++) { const [au, av] = via.n[i - 1], [bu, bv] = via.n[i], da = i > 1 || true ? 1.5 : 0, n = Math.ceil(Math.hypot(bu - au, bv - av - da) / .62);
      for (let k = 0; k <= n; k++) { const t = k / n, fine = k === n, top = fine && i === via.n.length - 1;
        const marcia = !fine && k > 0 && marce < 2 && caso() < via.m; marce = marcia ? marce + 1 : 0;
        metti(au + (bu - au) * t + (fine ? 0 : caso(-.22, .22)), av + da + (bv - av - da) * t + (fine ? 0 : caso(-.1, .1)), top ? 'cima' : fine ? 'cengia' : marcia ? 'marcia' : 'buona'); } } }
  for (let i = 0; i < 150; i++) { const u = caso(-12, 12), v = caso(.8, 29.2); if (A.some(a => Math.hypot(a.u - u, a.v - v) < .75)) continue; metti(u, v, caso() < .3 ? 'marcia' : 'buona'); }
  return A;
}
function preseMuro(caso) { const A = [{ id: 0, u: 0, v: 0, tipo: 'cengia' }], metti = (u, v, tipo) => A.push({ id: A.length, u, v, tipo });
  for (let v = 1.5, i = 0; v < MURO_ALTO - .4; v += .55, i++) { metti((i % 2 ? .3 : -.3) + caso(-.12, .12) + Math.sin(v) * .3, v, i % 5 === 3 ? 'marcia' : 'buona'); metti((i % 2 ? -.55 : .6) + caso(-.15, .15) + Math.sin(v) * .3, v + .2, 'buona'); }
  metti(0, MURO_ALTO, 'cima'); return A; }

/* telaio di una parete: dove sta nel mondo */
const telaio = (O, T, N) => ({ O, T, N, mondo: (u, v, n) => [O[0] + T[0] * u + N[0] * n, O[1] + v, O[2] + T[1] * u + N[1] * n] });
const PIEDE_MURO = CIGLIO + 2.2;
const MT = (() => { const l = Math.hypot(15.1, 3.2); return [15.1 / l, 3.2 / l]; })();
const suolo = (x, z) => CIGLIO + lim((69 - z) / 14, 0, 1) * 2.6;

function crea({ seme = 1441 } = {}) {
  let s = seme; const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a);
  const pareti = {
    rupe: { ...telaio([23, CIGLIO - 30, PASSO_Z], [1, 0], [0, 1]), alto: 30, sporge: rupe, prese: preseRupe(caso) },
    muro: { ...telaio([5, PIEDE_MURO, 55.35], MT, [-MT[1], MT[0]]), alto: MURO_ALTO, sporge: (u, v) => scarpa(v) + (Math.abs(u) < 2.4 ? rum(u * 2.2, v * 2.2) * .16 : 0), prese: preseMuro(caso) } };
  const C = { pareti, fase: 'rupe', tempo: 0, fiato: 100, evento: null, io: { x: 23, z: 68, verso: 0, vel: 0, basso: false, y: CIGLIO }, sassi: 6, sasso: null, sbarra: 0, cadute: 0, scoperto: 0, aperta: false, vista: 0, chi: null };
  const P = () => pareti[C.fase];

  /* ---------- arrampicata ---------- */
  const mani = a => a.v + (a.tipo === 'cengia' ? 1.45 : 0); /* sulla cengia si sta in piedi: le mani arrivano più su */
  const portata = (da, a) => Math.hypot(a.u - da.u, a.v - mani(da)) <= 1.28 || (da.tipo === 'cengia' && a.v < da.v + 1.6 && a.v > da.v - .9 && Math.abs(a.u - da.u) < 1.1);
  const attacca = f => { C.fase = f; C.qui = C.sosta = pareti[f].prese[0]; C.moto = null; C.cede = 0; C.fiato = Math.max(C.fiato, 60); pareti[f].prese.forEach(a => { a.rotta = false; }); };
  C.raggiungibili = () => !pareti[C.fase] || C.moto ? [] : P().prese.filter(a => a !== C.qui && !a.rotta && portata(C.qui, a));
  C.scegli = (du, dv) => { const l = Math.hypot(du, dv) || 1; let m = null, best = -1e9;
    for (const a of C.raggiungibili()) { const x = a.u - C.qui.u, y = a.v - (C.qui.tipo === 'cengia' && dv > 0 ? C.qui.v + .3 : C.qui.v), d = Math.hypot(x, y) || .01, c = (x * du + y * dv) / (d * l); if (c < .35) continue;
      const p = d * c * 1.2 + c - (a.tipo === 'marcia' ? .45 : 0) + (a.tipo === 'cengia' || a.tipo === 'cima' ? .6 : 0); if (p > best) { best = p; m = a; } } return m; };
  C.muovi = a => { if (!a || C.moto || !C.raggiungibili().includes(a)) return false; const d = Math.hypot(a.u - C.qui.u, a.v - C.qui.v), issa = a.tipo === 'cengia' || a.tipo === 'cima';
    C.moto = { da: C.qui, a, t: 0, dura: (issa ? 1.35 : .6) + d * .5, costo: d * 6.4 + (issa ? 3 : 0) }; return true; };
  function salita(dt) {
    const q = C.qui;
    if (C.moto) { const m = C.moto; m.t = Math.min(m.dura, m.t + dt); C.fiato -= m.costo * dt / m.dura;
      if (m.t >= m.dura) { C.qui = m.a; C.moto = null; C.evento = 'presa'; C.cede = 0;
        if (C.qui.tipo === 'cengia') { C.sosta = C.qui; C.evento = 'sosta'; } if (C.qui.tipo === 'marcia') C.evento = 'marcia';
        if (C.qui.tipo === 'cima') return C.fase === 'rupe' ? sulCiglio() : inCorte(); } }
    else { C.fiato = Math.min(100, C.fiato + (q.tipo === 'cengia' ? 30 : -1.7) * dt);
      if (q.tipo === 'marcia') { C.cede += dt; if (C.cede > 1.5) { q.rotta = true; C.evento = 'sbriciola'; if (C.fase === 'muro') senti(C.io, 7);
        /* si resta appesi con una mano: serve un'altra presa vicina, e costa caro */
        const a = P().prese.filter(k => k !== q && !k.rotta && k.tipo !== 'marcia' && k.v <= q.v + .1 && Math.hypot(k.u - q.u, k.v - q.v) < 1.2).sort((k, j) => Math.hypot(k.u - q.u, k.v - q.v) - Math.hypot(j.u - q.u, j.v - q.v))[0];
        C.fiato -= 28; if (a && C.fiato > 0) C.moto = { da: q, a, t: 0, dura: .45, costo: 0, scivola: true }; else C.fiato = 0; } } }
    if (C.fiato <= 0) { C.cadute++; C.evento = 'caduta'; C.qui = C.sosta; C.moto = null; C.fiato = 100; C.cede = 0; P().prese.forEach(a => { a.rotta = false; }); }
  }
  C.posa = () => { const k = C.moto ? C.moto.t / C.moto.dura : 1, a = C.moto ? C.moto.da : C.qui, b = C.moto ? C.moto.a : C.qui; return { u: a.u + (b.u - a.u) * k, v: a.v + (b.v - a.v) * k }; };

  /* ---------- a piedi ---------- */
  const sulCiglio = () => { C.fase = 'spalto'; Object.assign(C.io, { x: 23 + C.qui.u, z: 68.2, verso: 0, vel: 0 }); C.evento = 'ciglio'; };
  const inCorte = () => { C.fase = 'corte'; Object.assign(C.io, { x: 5.4, z: 52.6, verso: 0, vel: 0 }); C.evento = 'corte'; };
  C.terreno = () => C.fase === 'spalto' ? SPALTO : CORTE;
  const libero = (T, x, z, r) => dentro(T, x, z) && dSolidi(x, z, !C.aperta) >= r && (T !== CORTE || RIPARI.every(k => Math.hypot(k.x - x, k.z - z) > k.r + r)) && (T === CORTE || bordo(T, x, z).d > .2);
  C.libero = (x, z, r = .4) => libero(C.terreno(), x, z, r);
  /* ombra vera della luna, contro l'altezza dei muri; vicino ai fuochi non c'è buio */
  const ombraVera = (x, z) => { if (FUOCHI.some(f => Math.hypot(f[0] - x, f[1] - z) < 3)) return false; const l = Math.hypot(LUNA[0], LUNA[2]); for (let d = .3; d < 34; d += .5) if (altoIn(x + LUNA[0] / l * d, z + LUNA[2] / l * d) > CORTE_Y + .9 + d * LUNA[1] / l) return true; return false; };
  const OX = -34, OZ = -12, OP = .4, ON = 165, OM = 180, buio = new Int8Array(ON * OM).fill(-1);
  C.ombra = (x, z) => { if (C.fase !== 'corte') return false; const i = Math.round((x - OX) / OP), j = Math.round((z - OZ) / OP); if (i < 0 || j < 0 || i >= ON || j >= OM) return false; const k = j * ON + i; if (buio[k] < 0) buio[k] = ombraVera(OX + i * OP, OZ + j * OP) ? 1 : 0; return !!buio[k]; };
  C.cammina = (dx, dz, dt, corre) => { const io = C.io, l = Math.hypot(dx, dz); if (!l || C.fermo) { io.vel = 0; return; } const v = io.basso ? 1.35 : corre ? 4.4 : 2.4, T = C.terreno(); io.vel = v; const a = Math.atan2(dx, -dz); io.verso += Math.atan2(Math.sin(a - io.verso), Math.cos(a - io.verso)) * Math.min(1, dt * 10);
for (const k of [0, .5, -.5, 1, -1, 1.35, -1.35]) { const c = Math.cos(k), n = Math.sin(k), q = v * dt * c, x = io.x + (dx * c - dz * n) / l * q, z = io.z + (dz * c + dx * n) / l * q; if (libero(T, x, z, T === CORTE ? .42 : .4)) { io.x = x; io.z = z; break; } } /* lungo i muri si scivola */
    if (corre && !io.basso) { C.passi = (C.passi || 0) + dt; if (C.passi > .5) { C.passi = 0; senti(io, PASSI); } } };
  C.vicino = () => { const io = C.io, m = pareti.muro.O;
    if (C.fase === 'spalto') { if (Math.hypot(io.x - m[0], io.z - m[2]) < 2.6) return 'breccia'; if (dSolidi(io.x, io.z) < .8) return 'liscio'; }
    if (C.fase === 'corte' && dist(io, PORTA) < 2) return 'porta'; return null; };
  C.usa = (dt, primo) => { const v = C.vicino(); if (v === 'breccia' && primo) { attacca('muro'); return; } if (v === 'liscio' && primo) { C.evento = 'liscio'; return; }
    if (v === 'porta' && !C.aperta) { C.sbarra = Math.min(1, C.sbarra + dt / 4.5); C.io.vel = 0; if (C.sbarra >= 1) { C.aperta = true; C.fase = 'fine'; C.evento = 'aperta'; } } };
  /* il sasso: si tiene premuto per dare forza, si vede dove cade; contro un muro si ferma lì */
  C.mira = forza => { const io = C.io, v = C.versoMira ?? io.verso, sx = Math.sin(v), sz = -Math.cos(v), fin = 2.5 + forza * 15; let d = .5; while (d < fin && dentro(CORTE, io.x + sx * d, io.z + sz * d) && dSolidi(io.x + sx * d, io.z + sz * d) > .12) d += .2; d = Math.max(.6, d - .2); const a = { x: io.x + sx * d, z: io.z + sz * d }; return { ...a, d, muro: d < fin - .5, sentono: C.guardie.filter(g => !g.alto && dist(g, a) < SUONO) }; };
  C.lancia = forza => { if (C.fase !== 'corte' || C.sassi < 1 || C.sasso) return false; const a = C.mira(forza); C.sassi--; C.io.verso = C.versoMira ?? C.io.verso; C.sasso = { da: { x: C.io.x, z: C.io.z }, a, t: 0, dura: .4 + a.d * .055, h: .8 + a.d * .13 }; return true; };

  /* ---------- le guardie ---------- */
  const NODI = [[-30.5, 44.2], [-24, 43.3], [-21, 42.3], [-17.6, 41.9], [-13, 41.4], [-8.4, 41.9], [-3, 41.4], [3.5, 41.6], [5.5, 47], [12.5, 48.2], [13.5, 53.6], [20.5, 53], [-3.9, 36], [-2.8, 31.5], [-7.4, 27], [-12.5, 20.5], [-19, 18], [-20, -5]].map(([x, z]) => ({ x, z }));
  const passa = (a, b) => { const n = Math.ceil(dist(a, b) / .5); for (let i = 0; i <= n; i++) { const t = i / n; if (!libero(CORTE, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, .28)) return false; } return true; };
  const ARCHI = NODI.map((a, i) => NODI.map((b, j) => j).filter(j => j !== i && passa(a, NODI[j])));
  function via(da, a) { if (passa(da, a)) return [a]; const D = NODI.map(n => passa(da, n) ? dist(da, n) : 1e9), pr = NODI.map(() => -1), fatto = new Set(); let fine = -1;
    while (fatto.size < NODI.length) { let k = -1; D.forEach((d, i) => { if (!fatto.has(i) && d < 1e9 && (k < 0 || d < D[k])) k = i; }); if (k < 0) break; fatto.add(k); if (passa(NODI[k], a)) { fine = k; break; } for (const j of ARCHI[k]) { const d = D[k] + dist(NODI[k], NODI[j]); if (d < D[j]) { D[j] = d; pr[j] = k; } } }
    if (fine < 0) return []; const r = [a]; while (fine >= 0) { r.unshift(NODI[fine]); fine = pr[fine]; } return r; }
  const verso = (a, b) => Math.atan2(b.x - a.x, -(b.z - a.z));
  function schiera() { C.guardie = [
    { id: 'cinta', alto: true, s: 8, dir: 1, t: 0, x: 0, z: 0, verso: 0, sosta: 0, sospetto: 0, vel: 0 },
    { id: 'giro', x: -3.9, z: 36, verso: 0, sospetto: 0, vel: 0, t: 0, meta: 0, giro: [[-3.9, 36], [12.5, 48.2], [20.5, 53], [3.5, 41.6], [-3.9, 36], [-19, 18]].map(([x, z]) => ({ x, z })), strada: [] },
    { id: 'andito', x: -13.2, z: 41.5, verso: Math.PI / 2, sospetto: 0, vel: 0, t: 0, meta: 0, posto: { x: -13.2, z: 41.5 }, strada: [] }]; }
  const LG = GIRO.slice(1).map((b, i) => Math.hypot(b[0] - GIRO[i][0], b[1] - GIRO[i][1])), TOT = LG[0] + LG[1];
  const sulGiro = s => { const i = s > LG[0] ? 1 : 0, k = (s - i * LG[0]) / LG[i], a = GIRO[i], b = GIRO[i + 1]; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, lungo: Math.atan2(b[0] - a[0], -(b[1] - a[1])) }; };
  function senti(dove, raggio, dt) { if (C.fase === 'corte' || C.fase === 'muro') for (const g of C.guardie) { if (g.alto) { if (C.fase === 'muro' && dist(g, dove) < raggio) g.sospetto += dt ? dt * .3 : .3; continue; } if (C.fase === 'corte' && dist(g, dove) < raggio) { g.sente = { x: dove.x, z: dove.z }; g.aspetta = 7; g.strada = via(g, g.sente); } } }
  function gira(g, v, dt, svelta = 4) { const d = Math.atan2(Math.sin(v - g.verso), Math.cos(v - g.verso)); g.verso += lim(d, -svelta * dt, svelta * dt); return Math.abs(d) < .1; }
  /* fin dove uno come te si farebbe vedere in quel punto: al buio e chinati molto meno */
  const fino = (g, x, z) => (g.alto ? 17 : C.ombra(x, z) ? 5.5 : 13) * (C.io.basso ? .65 : 1);
  const LARGO = .68;
  const copre = (x, z) => RIPARI.some(k => (k.alto || C.io.basso) && Math.hypot(k.x - x, k.z - z) < k.r * .9);
  C.scorge = (g, x, z) => { const d = Math.hypot(x - g.x, z - g.z); if (g.alto) { if (!g.guarda || bordo(GIRO, x, z, false).d < 3.4) return 0; } else if (d < 1.1) return 2;
    const f = fino(g, x, z); if (d > f || Math.abs(Math.atan2(Math.sin(verso(g, { x, z }) - g.verso), Math.cos(verso(g, { x, z }) - g.verso))) > LARGO) return 0;
    if (!g.alto) for (let e = .5; e < d - .3; e += .3) { const t = e / d, X = g.x + (x - g.x) * t, Z = g.z + (z - g.z) * t; if (dSolidi(X, Z) < 0 || copre(X, Z)) return 0; }
    return 1.9 - 1.1 * d / f; };
  /* il ventaglio per la scena: raggi x passi, 1 dove si è visti */
  C.ventaglio = (g, NR, NP, passo, out) => { for (let i = 0; i < NR; i++) { const a = g.verso + (i / (NR - 1) * 2 - 1) * LARGO, sx = Math.sin(a), sz = -Math.cos(a); let chiuso = g.alto && !g.guarda; for (let j = 0; j < NP; j++) { const d = .35 + j * passo, x = g.x + sx * d, z = g.z + sz * d; if (!chiuso && !g.alto && (dSolidi(x, z) < 0 || copre(x, z))) chiuso = true;
      out[i * NP + j] = !chiuso && d <= fino(g, x, z) && (!g.alto || (bordo(GIRO, x, z, false).d >= 3.4 && dentro(SPALTO, x, z))) ? 1 : 0; } } };
  function guardia(g, dt) {
    g.vel = 0; const io = C.io;
    if (g.alto) { /* va avanti e indietro; a ogni posto si ferma e guarda fuori */
      const p = sulGiro(g.s); g.x = p.x; g.z = p.z;
      if (g.sosta > 0) { g.sosta -= dt; gira(g, p.lungo + Math.PI / 2 + Math.sin(g.t * .9) * .55, dt); }
      else if (gira(g, p.lungo + (g.dir > 0 ? 0 : Math.PI), dt)) { g.vel = 1.15; const prima = g.s; g.s = lim(g.s + g.dir * 1.15 * dt, 0, TOT); if ([11, 17, 21.5, 26, TOT - .3].some(k => (prima - k) * (g.s - k) <= 0 && prima !== k)) g.sosta = 3.6; if (g.s <= 0 || g.s >= TOT) g.dir = -Math.sign(g.s - TOT / 2); }
      g.guarda = g.sosta > 0;
    } else if (g.strada.length) { const m = g.strada[0]; if (dist(g, m) < .25) g.strada.shift(); else { gira(g, verso(g, m), dt, 5); g.vel = g.sente ? 1.7 : 1.15; const d = verso(g, m); g.x += Math.sin(d) * g.vel * dt; g.z -= Math.cos(d) * g.vel * dt; } }
    else if (g.sente) { g.aspetta -= dt; gira(g, g.verso + Math.sin(g.t * 1.3) * .8, dt, 1.3); if (g.aspetta <= 0) { g.sente = null; g.strada = via(g, g.posto || g.giro[g.meta]); } }
    else if (g.posto) { if (Math.floor(g.t / 6.5) % 3 === 2) gira(g, -Math.PI / 2, dt, 2); else gira(g, Math.PI / 2 + Math.sin(g.t * .6) * .35, dt, 2); }
    else { g.pausa = (g.pausa || 0) + dt; if (g.pausa > 2.6) { g.pausa = 0; g.meta = (g.meta + 1) % g.giro.length; g.strada = via(g, g.giro[g.meta]); } else gira(g, g.verso + Math.sin(g.t) * .5, dt, 1); }
    g.t += dt;
    /* che cosa vede: la stessa regola che la scena disegna a terra */
    let k = 0; const d = dist(g, io);
    if (C.fase === 'muro') { if (g.alto && C.posa().v > MURO_ALTO - 2.6 && d < 5) k = 1.6; }
    else if (!!g.alto === (C.fase === 'spalto')) k = C.scorge(g, io.x, io.z);
    if (k) g.sospetto += k * dt; else g.sospetto -= .3 * dt;
    g.sospetto = Math.max(0, g.sospetto);
    if (k && !g.alto && g.sospetto > .45) { g.sente = { x: io.x, z: io.z }; g.aspetta = 4; g.strada = via(g, g.sente); }
  }
  function presi() { C.scoperto++; C.evento = 'scoperto'; schiera(); C.sbarra = 0; if (C.fase === 'corte') { Object.assign(C.io, { x: 5.4, z: 52.6, vel: 0 }); C.sassi = Math.max(C.sassi, 4); } else { C.fase = 'spalto'; Object.assign(C.io, { x: 24, z: 68.2, vel: 0 }); } }

  C.passo = dt => { if (C.fase === 'fine') return; C.tempo += dt;
    if (pareti[C.fase]) { salita(dt); if (C.fase === 'muro') { const p = C.posa(), w = P().mondo(p.u, p.v, 0); C.io.x = w[0]; C.io.z = w[2]; } }
    C.io.y = C.fase === 'corte' ? CORTE_Y : suolo(C.io.x, C.io.z);
    if (C.sasso) { C.sasso.t += dt; if (C.sasso.t >= C.sasso.dura) { senti(C.sasso.a, SUONO); C.evento = 'sasso'; C.tonfo = { ...C.sasso.a, t: 0 }; C.sasso = null; } }
    if (C.fase === 'rupe') return; let m = null;
    for (const g of C.guardie) { guardia(g, dt); if (!m || g.sospetto > m.sospetto) m = g; }
    C.vista = m.sospetto; C.chi = m; if (m.sospetto >= 1) presi(); };
  C.prendi = () => { const e = C.evento; C.evento = null; return e; };
  /* per le prove: si comincia da un punto qualsiasi */
  C.salta = f => { schiera(); C.versoMira = null; C.tonfo = null; C.aperta = false; C.sbarra = 0; C.sasso = null; if (f === 'spalto') { C.qui = pareti.rupe.prese[0]; sulCiglio(); } else if (f === 'corte') inCorte(); else if (f === 'fine') { C.fase = 'fine'; C.aperta = true; C.sbarra = 1; Object.assign(C.io, { x: -30.5, z: 44.2 }); } else attacca(f); C.evento = null; C.passo(1e-4); };
  attacca('rupe'); schiera(); return C;
}
const api = { crea, SPALTO, CORTE, GIRO, PORTA, RIPARI, SOLIDI, TONDI, MURA_SUD, PAVIMENTO, CORPI, TRAVERSA, FUOCHI, SUONO, dSolidi, altoIn, LUNA, CIGLIO, CORTE_Y, GIRO_Y, MURO_ALTO, PIEDE_MURO, rupe, scarpa, suolo, rum, dentro, bordo };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else G.ScalataCampo = api;
})(typeof window !== 'undefined' ? window : globalThis);
