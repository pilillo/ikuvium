/* La carta del gioco, nord in alto: la città com'è nell'anno in cui si gioca, o il territorio con i castelli;
   sopra, dove cominciano le missioni, dove porta quella in corso, il proprio cavallo.
   Gioco.disegnaCarta(canvas, { anno, mondo: citta.carta(), io: {x,y,rotta}, segni: [{x,y,tipo,testo}], intera, vista }) in metri.
   intera: la carta grande, vista 'citta', 'territorio' o 'dintorni' (le città vicine, che non si raggiungono); altrimenti il tondo, che fuori città si allarga da sé. */
(function () {
'use strict';
const COLORE = { nuova: '#ffd23f', attiva: '#ff6f91', cavallo: '#c98a4b' };
/* lo stile di una carta antica: pergamena, inchiostro bruno, monti disegnati a uno a uno, nomi in gotico */
const INCHIOSTRO = '#3b2413', CARTA = '#e6d3a8', ROSSO = '#9c3b22', ACQUA = '#4f7480', CHIARO = '#f3e6c4';
const GOTICO = "'Grenze Gotisch', 'Alegreya Sans', serif";
const caso = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const LUOGHI = [['Piazza Grande', 25, 5], ['San Giovanni', -5, -35], ['Campo Mercatale', -128, -95], ['San Francesco', null, null, 'sfrancesco']];
const NOMI = { petroia: 'Petroia', vallingegno: 'Vallingegno', biscina: 'Biscina', carbonana: 'Carbonana', colmollaro: 'Colmollaro', castiglione: 'Castiglione Aldobrando', magrano: 'Magrano', baccaresca: 'Baccaresca', branca: 'Branca', alfiolo: 'Alfiolo', colpalombo: 'Colpalombo', ghigiano: 'Ghigiano', caresto: 'Caresto', camporeggiano: 'Camporeggiano', montelovesco: 'Montelovesco', assino: 'Sant’Angelo d’Assino' };
const terne = (p, u = 10) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i] / u, p[i + 1] / u]); return o; };
/* quanto si è lontani dal riquadro della città */
const oltre = g => Math.hypot(Math.max(-420 - g.x, 0, g.x - 420), Math.max(-260 - g.y, 0, g.y - 320));
const km = d => d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 10) * 10 + ' m';
const VERSI = ['a nord', 'a nord-est', 'a est', 'a sud-est', 'a sud', 'a sud-ovest', 'a ovest', 'a nord-ovest'];
const verso = (dx, dy) => VERSI[(Math.round(Math.atan2(dx, dy) / (Math.PI / 4)) + 8) % 8];
/* le città vicine (paesi.js): si vedono sulla carta, non ci si va */
const vicine = anno => (window.CITTA_VICINE || []).filter(([, , , dal, al]) => anno >= dal && anno <= al);
/* il foglio: fondo ambrato, macchie e grana, dipinti una volta sola */
let foglio = null;
function pergamena() {
  if (foglio) return foglio;
  const t = document.createElement('canvas'); t.width = 900; t.height = 620;
  const g = t.getContext('2d'); g.fillStyle = CARTA; g.fillRect(0, 0, 900, 620);
  for (let i = 0; i < 70; i++) { const x = caso(i, 1) * 900, y = caso(i, 2) * 620, r = 40 + 130 * caso(i, 3), m = g.createRadialGradient(x, y, 0, x, y, r); m.addColorStop(0, caso(i, 4) < .6 ? 'rgba(150,105,50,.13)' : 'rgba(255,244,210,.22)'); m.addColorStop(1, 'rgba(150,105,50,0)'); g.fillStyle = m; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = caso(i, 6) < .5 ? 'rgba(90,60,25,.18)' : 'rgba(255,248,225,.25)'; g.fillRect(caso(i, 7) * 900, caso(i, 8) * 620, 1 + caso(i, 9), 1); }
  const b = g.createRadialGradient(450, 310, 220, 450, 310, 560); b.addColorStop(0, 'rgba(110,70,25,0)'); b.addColorStop(1, 'rgba(110,70,25,.45)'); g.fillStyle = b; g.fillRect(0, 0, 900, 620);
  return (foglio = t);
}
/* le quote dell'orizzonte (250 m), aperte una volta sola */
let quote = null;
function quota(G, x, y) {
  if (!quote) { const { nx, ny, d, u } = G; quote = new Float32Array(nx * ny); for (let j = 0, q = 0, r = 0; j < ny; j++) { r += d[q]; let v = r; quote[q++] = v * u; for (let i = 1; i < nx; i++, q++) { v += d[q]; quote[q] = v * u; } } }
  const i = Math.round((x - G.x0) / G.passo), j = Math.round((y - G.y0) / G.passo);
  return i < 0 || j < 0 || i >= G.nx || j >= G.ny ? 0 : quote[j * G.nx + i];
}
/* i monti come li segnavano: un profilo per ogni rilievo, ombreggiato a levante, più grande dove è più alto. La maglia è ferma sul terreno: non tremolano camminando */
function monti(g, G, X, Y, k, cx, cy, W, H, u) {
  const passo = 27 * u / k, a = Math.floor((cx - W / 2 / k) / passo) - 1, b = Math.ceil((cx + W / 2 / k) / passo) + 1, c = Math.floor((cy - H / 2 / k) / passo) - 1, d = Math.ceil((cy + H / 2 / k) / passo) + 1;
  g.lineWidth = 1.3 * u; g.strokeStyle = 'rgba(74,46,22,.8)';
  for (let j = d; j >= c; j--) for (let i = a; i <= b; i++) {
    const x = (i + (j & 1) / 2 + (caso(i, j) - .5) * .5) * passo, y = (j + (caso(j, i) - .5) * .5) * passo;
    let alto = 0; for (const [p, q] of [[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]]) alto = Math.max(alto, quota(G, x + p * passo, y + q * passo));
    const t = Math.min(1, (alto - 500) / 700); if (t <= 0) continue;
    const px = X(x), py = Y(y), l = (9 + 10 * t) * u, h = (6 + 15 * t) * u;
    g.beginPath(); g.moveTo(px - l, py); g.quadraticCurveTo(px - l * .35, py - h * .55, px, py - h); g.quadraticCurveTo(px + l * .4, py - h * .5, px + l, py);
    g.fillStyle = '#dcc593'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(px, py - h); g.quadraticCurveTo(px + l * .4, py - h * .5, px + l, py); g.lineTo(px + l * .15, py); g.closePath(); g.fillStyle = 'rgba(110,72,35,.45)'; g.fill();
  }
}
/* una città: due torri merlate e la porta; n = 0 borgo, 1 città, 2 città grande */
function rocca(g, x, y, s, n = 1) {
  g.fillStyle = CHIARO; g.strokeStyle = INCHIOSTRO; g.lineWidth = 1.2 * s;
  const torre = (dx, l, h) => { g.beginPath(); g.moveTo(x + dx * s, y); for (const [a, b] of [[0, h], [l / 4, h], [l / 4, h - 2.5], [l * .75, h - 2.5], [l * .75, h], [l, h], [l, 0]]) g.lineTo(x + (dx + a) * s, y - b * s); g.closePath(); g.fill(); g.stroke(); };
  torre(-9, 6, 13); torre(3, 6, 13); torre(-4, 8, n ? 9 : 8); if (n > 1) torre(-3, 6, 19);
  g.fillStyle = INCHIOSTRO; g.beginPath(); g.arc(x, y - 3 * s, 2 * s, Math.PI, 0); g.lineTo(x + 2 * s, y); g.lineTo(x - 2 * s, y); g.fill();
}
/* la rosa dei venti, con il nord in alto */
function rosa(g, x, y, r) {
  g.lineWidth = r / 22; g.strokeStyle = INCHIOSTRO; g.beginPath(); g.arc(x, y, r * .62, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? r * .55 : r; for (const [verso, colore] of [[-1, INCHIOSTRO], [1, CHIARO]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.lineTo(x + Math.sin(a + verso * .6) * l * .24, y - Math.cos(a + verso * .6) * l * .24); g.closePath(); g.fillStyle = !i && verso < 0 ? ROSSO : colore; g.fill(); g.stroke(); } }
}
window.Gioco.nomiCastelli = NOMI;
window.Gioco.fuoriCitta = g => oltre(g) > 220;
window.Gioco.dovSei = g => window.Gioco.fuoriCitta(g) ? `Sei ${km(Math.hypot(g.x, g.y))} ${verso(g.x, g.y)} di Gubbio.` : '';
window.Gioco.disegnaCarta = function (tela, { anno, io, segni, intera, vista, mondo, mon = {} }) {
  const D = window.DATI, T = window.TERRITORIO, g = tela.getContext('2d'), W = tela.width, H = tela.height;
  const gubbio = anno <= 1492 ? 'Agobbio' : 'Gubbio' /* negli anni medievali la carta porta il nome di allora */, regione = !!intera && vista === 'dintorni', largo = intera ? vista === 'territorio' || regione : window.Gioco.fuoriCitta(io), citta = vicine(anno);
  let cx = io.x, cy = io.y, k;
  if (intera) {
    let x0 = -420, x1 = 420, y0 = -260, y1 = 320;
    const dentro = regione ? [...citta.map(c => ({ x: c[1], y: c[2] })), io] : largo ? [...mondo.castelli.map(c => ({ x: c.C[0], y: c.C[1] })), ...segni, io] : [...segni, io].filter(s => Math.abs(s.x) < 800 && Math.abs(s.y) < 700);
    for (const s of dentro) { const m = regione ? 7500 : largo ? 1100 : 60; x0 = Math.min(x0, s.x - m); x1 = Math.max(x1, s.x + m); y0 = Math.min(y0, s.y - m); y1 = Math.max(y1, s.y + m); }
    cx = (x0 + x1) / 2; cy = (y0 + y1) / 2; k = Math.min(W / (x1 - x0), H / (y1 - y0));
  } else k = W / 2 / (largo ? 1800 : 160);
  const X = x => W / 2 + (x - cx) * k, Y = y => H / 2 - (y - cy) * k, u = W / (intera ? 900 : 340);
  const linea = (P, colore, spesso) => { g.strokeStyle = colore; g.lineWidth = spesso; g.beginPath(); P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.stroke(); };
  const piene = (PP, colore) => { g.fillStyle = colore; g.beginPath(); for (const P of PP) { P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); g.closePath(); } g.fill(); };
  const testo = (t, x, y, colore, corpo = 15) => { g.font = `600 ${corpo * 1.18 * u}px ${GOTICO}`; g.textAlign = 'center'; g.lineWidth = 4 * u; g.strokeStyle = 'rgba(236,219,178,.95)'; g.strokeText(t, x, y); g.fillStyle = colore; g.fillText(t, x, y); };
  const scritte = []; /* nomi già messi: il successivo si scosta */
  const nome = (t, x, y, colore, corpo = 15) => { g.font = `600 ${corpo * 1.18 * u}px ${GOTICO}`; const l = g.measureText(t).width; x = Math.max(l / 2 + 4 * u, Math.min(W - l / 2 - 4 * u, x)); const passo = (y > 90 * u ? -18 : 18) * u; /* di norma in su, vicino al suo segno */ for (let i = 0; i < 6 && scritte.some(q => Math.abs(q[0] - x) < (q[2] + l) / 2 && Math.abs(q[1] - y) < 17 * u); i++) y += passo; scritte.push([x, y, l]); testo(t, x, y, colore, corpo); };
  g.clearRect(0, 0, W, H); g.save(); if (!intera) { g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 3, 0, 7); g.clip(); }
  g.drawImage(pergamena(), 0, 0, W, H);
  g.lineCap = g.lineJoin = 'round';
  if (largo) {
    monti(g, T.orizzonte, X, Y, k, cx, cy, W, H, u);
    for (const a of T.acque) linea(terne(a.p, 1), ACQUA, Math.min(3, a.l / 2) * u);
    g.setLineDash([6 * u, 4 * u]); for (const s of [T.strade.valle, ...Object.values(T.vie)]) linea(terne(s.p), '#8a4a26', 1.6 * u); g.setLineDash([]);
    piene(mondo.case, ROSSO);
    for (const t of mondo.mura) linea(terne(t.p), INCHIOSTRO, 2 * u);
  } else {
    piene(mondo.case, '#a8603f'); piene(mondo.monumenti, '#7d2f1c');
    for (const P of mondo.vie) linea(P, '#fbf1d6', (intera ? 2 : 5) * u);
    if (mondo.mercatale) piene([mondo.mercatale], '#cdb47e');
    for (const a of D.acque) linea(terne(a), ACQUA, 3 * u);
    for (const t of mondo.mura) linea(terne(t.p), INCHIOSTRO, (intera ? 3 : 6) * u);
    if (intera) for (const [n, x, y, id] of LUOGHI) { const c = id ? mon[id] && mon[id].stato && mon[id].C : [x, y]; if (c) nome(n, X(c[0]), Y(c[1]), INCHIOSTRO, 14); }
  }
  /* il bordo del tondo: ciò che sta più in là si segna sul cerchio, nella sua direzione */
  const colBordo = (x, y, m) => { const a = Math.atan2(y - H / 2, x - W / 2); return [W / 2 + Math.cos(a) * (W / 2 - m), H / 2 + Math.sin(a) * (W / 2 - m)]; };
  if (largo) {
    const lontani = [];
    if (regione) { g.fillStyle = ROSSO; for (const c of mondo.castelli) g.fillRect(X(c.C[0]) - 2 * u, Y(c.C[1]) - 2 * u, 4 * u, 4 * u); }
    for (const c of regione ? [] : mondo.castelli) {
      let x = X(c.C[0]), y = Y(c.C[1]); const d = Math.hypot(c.C[0] - io.x, c.C[1] - io.y), fuori = !intera && Math.hypot(x - W / 2, y - H / 2) > W / 2 - 30 * u;
      if (fuori) { lontani.push({ c, d, x, y }); continue; }
      rocca(g, x, y + 6 * u, .8 * u, 0);
      nome(NOMI[c.id] || c.id, x, y - 11 * u, INCHIOSTRO, intera ? 14 : 19);
    }
    for (const { c, d, x, y } of lontani.sort((a, b) => a.d - b.d).slice(0, 3)) { const [bx, by] = colBordo(x, y, 14 * u); rocca(g, bx, by + 6 * u, .8 * u, 0); const [tx, ty] = colBordo(x, y, 52 * u); nome(`${NOMI[c.id] || c.id} ${km(d)}`, tx, ty, INCHIOSTRO, 17); }
    const gx = X(0), gy = Y(0);
    if (!intera && Math.hypot(gx - W / 2, gy - H / 2) > W / 2 - 30 * u) { const [tx, ty] = colBordo(gx, gy, 64 * u); nome(`${gubbio} ${km(Math.hypot(io.x, io.y))}`, tx, ty, ROSSO, 20); }
    else { if (regione) rocca(g, gx, gy + 8 * u, 1.5 * u, 2); nome(gubbio, gx, gy + (intera ? 26 : 30) * u, ROSSO, intera ? 19 : 21); }
    if (intera) for (const [n, x, y, , , taglia] of citta) { const px = X(x), py = Y(y); if (px < 0 || px > W || py < 0 || py > H) continue; rocca(g, px, py + 6 * u, (.85 + .15 * taglia) * u, taglia); nome(n, px, py - (12 + 4 * taglia) * u, INCHIOSTRO, 13 + taglia); }
  }
  for (const s of segni) {
    if (regione && oltre(s) < 220) continue; /* da così lontano stanno tutte sotto il nome di Gubbio */
    let x = X(s.x), y = Y(s.y); const m = 20 * u, fuori = intera ? x < m || x > W - m || y < m || y > H - m : Math.hypot(x - W / 2, y - H / 2) > W / 2 - m;
    if (fuori) { if (intera) { x = Math.max(m, Math.min(W - m, x)); y = Math.max(m, Math.min(H - m, y)); } else [x, y] = colBordo(x, y, m); }
    g.fillStyle = COLORE[s.tipo]; g.strokeStyle = INCHIOSTRO; g.lineWidth = 2 * u; g.beginPath(); g.arc(x, y, (s.tipo === 'cavallo' ? 8 : largo && intera ? 9 : 12) * u, 0, 7); g.fill(); g.stroke();
    if (s.tipo !== 'cavallo') { g.fillStyle = '#101830'; g.font = `800 ${(largo && intera ? 13 : 17) * u}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(s.tipo === 'nuova' ? '!' : '●', x, y + (largo && intera ? 5 : 6) * u); }
    /* sul territorio le missioni di città si accavallano: restano i cerchi, i titoli stanno sotto la carta */
    if (intera && s.testo && !(largo && oltre(s) < 220)) nome(s.testo + (fuori ? ` · ${km(Math.hypot(s.x - io.x, s.y - io.y))}` : ''), x, y < 50 * u ? y + 30 * u : y - 22 * u, INCHIOSTRO);
  }
  g.save(); g.translate(X(io.x), Y(io.y)); g.rotate(io.rotta); g.fillStyle = '#2f6f9f'; g.strokeStyle = CHIARO; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(0, -15 * u); g.lineTo(10 * u, 11 * u); g.lineTo(0, 5 * u); g.lineTo(-10 * u, 11 * u); g.closePath(); g.fill(); g.stroke(); g.restore(); g.restore();
  /* cornice e rosa dei venti */
  g.strokeStyle = INCHIOSTRO;
  if (intera) { for (const [m, l] of [[7, 4], [15, 1.4]]) { g.lineWidth = l * u; g.strokeRect(m * u, m * u, W - 2 * m * u, H - 2 * m * u); } rosa(g, 72 * u, H - 72 * u, 38 * u); testo('N', 72 * u, H - 116 * u, INCHIOSTRO, 17); }
  else { for (const [m, l] of [[4, 7], [13, 2]]) { g.lineWidth = l * u; g.beginPath(); g.arc(W / 2, H / 2, W / 2 - m * u, 0, 7); g.stroke(); } testo('N', W / 2, 34 * u, INCHIOSTRO, 20); }
};
})();
