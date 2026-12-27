/* La carta del gioco, nord in alto: la città com'è nell'anno in cui si gioca, o il territorio con i castelli;
   sopra, dove cominciano le missioni, dove porta quella in corso, il proprio cavallo.
   Gioco.disegnaCarta(canvas, { anno, mondo: citta.carta(), io: {x,y,rotta}, segni: [{x,y,tipo,testo}], intera, vista }) in metri.
   intera: la carta grande, vista 'citta' o 'territorio'; altrimenti il tondo, che fuori città si allarga da sé. */
(function () {
'use strict';
const COLORE = { nuova: '#ffd23f', attiva: '#ff6f91', cavallo: '#c98a4b' };
const LUOGHI = [['Piazza Grande', 25, 5], ['San Giovanni', -5, -35], ['Campo Mercatale', -128, -95], ['San Francesco', null, null, 'sfrancesco']];
const NOMI = { petroia: 'Petroia', vallingegno: 'Vallingegno', biscina: 'Biscina', carbonana: 'Carbonana', colmollaro: 'Colmollaro', castiglione: 'Castiglione Aldobrando', magrano: 'Magrano', baccaresca: 'Baccaresca', branca: 'Branca', alfiolo: 'Alfiolo', colpalombo: 'Colpalombo', ghigiano: 'Ghigiano', caresto: 'Caresto', camporeggiano: 'Camporeggiano', montelovesco: 'Montelovesco', assino: 'Sant’Angelo d’Assino' };
const terne = (p, u = 10) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i] / u, p[i + 1] / u]); return o; };
/* quanto si è lontani dal riquadro della città */
const oltre = g => Math.hypot(Math.max(-420 - g.x, 0, g.x - 420), Math.max(-260 - g.y, 0, g.y - 320));
const km = d => d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 10) * 10 + ' m';
const VERSI = ['a nord', 'a nord-est', 'a est', 'a sud-est', 'a sud', 'a sud-ovest', 'a ovest', 'a nord-ovest'];
const verso = (dx, dy) => VERSI[(Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8];
window.Gioco.nomiCastelli = NOMI;
window.Gioco.fuoriCitta = g => oltre(g) > 220;
window.Gioco.dovSei = g => window.Gioco.fuoriCitta(g) ? `Sei ${km(Math.hypot(g.x, g.y))} ${verso(g.x, g.y)} di Gubbio.` : '';
window.Gioco.disegnaCarta = function (tela, { io, segni, intera, vista, mondo, mon = {} }) {
  const D = window.DATI, T = window.TERRITORIO, g = tela.getContext('2d'), W = tela.width, H = tela.height;
  const largo = intera ? vista === 'territorio' : window.Gioco.fuoriCitta(io);
  let cx = io.x, cy = io.y, k;
  if (intera) {
    let x0 = -420, x1 = 420, y0 = -260, y1 = 320;
    const dentro = largo ? [...mondo.castelli.map(c => ({ x: c.C[0], y: c.C[1] })), ...segni, io] : [...segni, io].filter(s => Math.abs(s.x) < 800 && Math.abs(s.y) < 700);
    for (const s of dentro) { const m = largo ? 1100 : 60; x0 = Math.min(x0, s.x - m); x1 = Math.max(x1, s.x + m); y0 = Math.min(y0, s.y - m); y1 = Math.max(y1, s.y + m); }
    cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; k = Math.min(W / (x1 - x0), H / (y1 - y0));
  } else k = W / 2 / (largo ? 1800 : 160);
  const X = x => W / 2 + (x - cx) * k, Y = y => H / 2 - (y - cy) * k, u = W / (intera ? 900 : 340);
  const linea = (P, colore, spesso) => { g.strokeStyle = colore; g.lineWidth = spesso; g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.stroke(); };
  const piene = (PP, colore) => { g.fillStyle = colore; g.beginPath(); for (const P of PP) { P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.closePath(); } g.fill(); };
  const testo = (t, x, y, colore, corpo = 15) => { g.font = `600 ${corpo * u}px system-ui, sans-serif`; g.textAlign = 'center'; g.lineWidth = 4 * u; g.strokeStyle = '#101830'; g.strokeText(t, x, y); g.fillStyle = colore; g.fillText(t, x, y); };
  const scritte = []; /* nomi già messi: il successivo si scosta */
  const nome = (t, x, y, colore, corpo = 15) => { g.font = `600 ${corpo * u}px system-ui, sans-serif`; const l = g.measureText(t).width; x = Math.max(l / 2 + 4 * u, Math.min(W - l / 2 - 4 * u, x)); const passo = (y > 90 * u ? -18 : 18) * u; /* di norma in su, vicino al suo segno */ for (let i = 0; i < 6 && scritte.some(q => Math.abs(q[0] - x) < (q[2] + l) / 2 && Math.abs(q[1] - y) < 17 * u); i++) y += passo; scritte.push([x, y, l]); testo(t, x, y, colore, corpo); };
  g.clearRect(0, 0, W, H); g.save(); g.fillStyle = '#1a2440'; if (intera) g.fillRect(0, 0, W, H); else { g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 3, 0, 7); g.fill(); g.clip(); }
  g.lineCap = g.lineJoin = 'round';
  if (largo) {
    for (const a of T.acque) linea(terne(a.p, 1), '#4f86c6', Math.min(3, a.l / 2) * u);
    for (const s of [T.strade.valle, ...Object.values(T.vie)]) linea(terne(s.p), '#cdbf9f88', 2 * u);
    piene(mondo.case, '#cdbf9f');
    for (const t of mondo.mura) linea(terne(t.p), '#f1ead8', 2 * u);
  } else {
    piene(mondo.case, '#ffffff30'); piene(mondo.monumenti, '#ffffff55');
    for (const P of mondo.vie) linea(P, '#ffffff38', (intera ? 2 : 5) * u);
    if (mondo.mercatale) piene([mondo.mercatale], '#4a4a42');
    for (const a of D.acque) linea(terne(a), '#4f86c6', 3 * u);
    for (const t of mondo.mura) linea(terne(t.p), '#cdbf9f', (intera ? 3 : 6) * u);
    if (intera) for (const [n, x, y, id] of LUOGHI) { const c = id ? mon[id] && mon[id].stato && mon[id].C : [x, y]; if (c) nome(n, X(c[0]), Y(c[1]), '#aab6d8', 13); }
  }
  /* il bordo del tondo: ciò che sta più in là si segna sul cerchio, nella sua direzione */
  const colBordo = (x, y, m) => { const a = Math.atan2(y - H / 2, x - W / 2); return [W / 2 + Math.cos(a) * (W / 2 - m), H / 2 + Math.sin(a) * (W / 2 - m)]; };
  if (largo) {
    const lontani = [];
    for (const c of mondo.castelli) {
      let x = X(c.C[0]), y = Y(c.C[1]); const d = Math.hypot(c.C[0] - io.x, c.C[1] - io.y), fuori = !intera && Math.hypot(x - W / 2, y - H / 2) > W / 2 - 30 * u;
      if (fuori) { lontani.push({ c, d, x, y }); continue; }
      g.fillStyle = '#e8875b'; g.fillRect(x - 6 * u, y - 6 * u, 12 * u, 12 * u);
      nome(NOMI[c.id] || c.id, x, y - 11 * u, '#ffe3d3', intera ? 14 : 19);
    }
    for (const { c, d, x, y } of lontani.sort((a, b) => a.d - b.d).slice(0, 3)) { const [bx, by] = colBordo(x, y, 14 * u); g.fillStyle = '#e8875b'; g.fillRect(bx - 6 * u, by - 6 * u, 12 * u, 12 * u); const [tx, ty] = colBordo(x, y, 52 * u); nome(`${NOMI[c.id] || c.id} ${km(d)}`, tx, ty, '#ffe3d3', 17); }
    const gx = X(0), gy = Y(0);
    if (!intera && Math.hypot(gx - W / 2, gy - H / 2) > W / 2 - 30 * u) { const [tx, ty] = colBordo(gx, gy, 64 * u); nome(`Gubbio ${km(Math.hypot(io.x, io.y))}`, tx, ty, '#fff', 20); }
    else nome('Gubbio', gx, gy + (intera ? 24 : 30) * u, '#fff', intera ? 17 : 21);
  }
  for (const s of segni) {
    let x = X(s.x), y = Y(s.y); const m = 20 * u, fuori = intera ? x < m || x > W - m || y < m || y > H - m : Math.hypot(x - W / 2, y - H / 2) > W / 2 - m;
    if (fuori) { if (intera) { x = Math.max(m, Math.min(W - m, x)); y = Math.max(m, Math.min(H - m, y)); } else [x, y] = colBordo(x, y, m); }
    g.fillStyle = COLORE[s.tipo]; g.beginPath(); g.arc(x, y, (s.tipo === 'cavallo' ? 8 : largo && intera ? 9 : 12) * u, 0, 7); g.fill();
    if (s.tipo !== 'cavallo') { g.fillStyle = '#101830'; g.font = `800 ${(largo && intera ? 13 : 17) * u}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(s.tipo === 'nuova' ? '!' : '●', x, y + (largo && intera ? 5 : 6) * u); }
    /* sul territorio le missioni di città si accavallano: restano i cerchi, i titoli stanno sotto la carta */
    if (intera && s.testo && !(largo && oltre(s) < 220)) nome(s.testo + (fuori ? ` · ${km(Math.hypot(s.x - io.x, s.y - io.y))}` : ''), x, y < 50 * u ? y + 30 * u : y - 22 * u, COLORE[s.tipo]);
  }
  g.translate(X(io.x), Y(io.y)); g.rotate(io.rotta); g.fillStyle = '#7fd4ff'; g.strokeStyle = '#000'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(0, -15 * u); g.lineTo(10 * u, 11 * u); g.lineTo(0, 5 * u); g.lineTo(-10 * u, 11 * u); g.closePath(); g.fill(); g.stroke(); g.restore();
  testo('N', W / 2, 24 * u, '#fff', 20);
};
})();
