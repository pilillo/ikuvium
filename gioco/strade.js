/* Il terreno di uno scontro tra le case: dove si cammina, che cosa si vede, che strada si fa per arrivare. Solo logica, nessun luogo.
   Strade.crea({ ostacolo(x, y), quota(x, y), area: { x0, y0, x1, y1 }, passo, fascia: { linee, largo } }) -> { sbarra, libero, vede, diretto, rotta, impatto, vicino }
   «fascia» limita la griglia a una striscia attorno alle vie: chiedere alla città ogni punto costa caro. La griglia si riempie una volta sola: ciò che si sposta durante lo scontro non c'è. Si passa a Combattimento.crea come «terreno». */
(function (G) {
'use strict';
function crea({ ostacolo, quota = () => 0, area, fascia = null, passo = .5, corpo = .3, gradino = .45, memoria = 160 }) {
  const { x0, y0 } = area, nx = Math.ceil((area.x1 - x0) / passo), ny = Math.ceil((area.y1 - y0) / passo), N = nx * ny;
  const muro = new Uint8Array(N), parete = new Uint8Array(N), alto = new Float32Array(N);
  const inFascia = (x, y) => !fascia || fascia.linee.some(P => P.some((b, i) => { if (!i) return false; const a = P[i - 1], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1))); return Math.hypot(a[0] + ex * t - x, a[1] + ey * t - y) < fascia.largo; }));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + .5) * passo, y = y0 + (j + .5) * passo, k = j * nx + i;
    muro[k] = parete[k] = i && j && i < nx - 1 && j < ny - 1 && inFascia(x, y) && !ostacolo(x, y) ? 0 : 1; if (!muro[k]) alto[k] = quota(x, y); }
  /* a filo di muro il corpo può non starci: solo lì si guarda più fitto */
  for (let k = 0; k < N; k++) if (!parete[k]) { const x = x0 + (k % nx + .5) * passo, y = y0 + (Math.floor(k / nx) + .5) * passo;
    if ([[1, corpo, 0], [-1, -corpo, 0], [nx, 0, corpo], [-nx, 0, -corpo]].some(([o, a, b]) => parete[k + o] && ostacolo(x + a, y + b))) muro[k] = 1; }
  /* un salto di quota tra due celle vicine è un muretto o il bordo di una terrazza: non si passa */
  for (let k = 0; k < N; k++) if (!muro[k] && [1, -1, nx, -nx].some(d => !muro[k + d] && alto[k] - alto[k + d] > gradino * 1.5)) muro[k] = 2;
  const cella = (x, y) => { const i = Math.floor((x - x0) / passo), j = Math.floor((y - y0) / passo); return i < 0 || j < 0 || i >= nx || j >= ny ? -1 : j * nx + i; };
  const cx = k => x0 + (k % nx + .5) * passo, cy = k => y0 + (Math.floor(k / nx) + .5) * passo;
  const libero = (x, y) => { const k = cella(x, y); return k >= 0 && !muro[k]; };

  /* lungo la linea da a a b: il primo punto chiuso, o null. Si vede oltre un muretto e a filo di spigolo, ma non ci si passa con il corpo */
  function linea(a, b, chiuso) { const l = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(l / (passo * .7)); let px = a.x, py = a.y;
    for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; const k = cella(x, y); if (k < 0 || chiuso[k]) return { x: px, y: py }; px = x; py = y; } return null; }
  const impatto = (a, b) => linea(a, b, parete), vede = (a, b) => !impatto(a, b), diretto = (a, b) => !linea(a, b, muro);

  /* la cella libera più vicina, per chi è a filo di muro */
  function vicino(x, y, r = 8) { const k = cella(x, y); if (k >= 0 && !muro[k]) return k; let m = 1e9, q = -1; const n = Math.ceil(r / passo), i0 = Math.floor((x - x0) / passo), j0 = Math.floor((y - y0) / passo);
    for (let j = Math.max(0, j0 - n); j <= Math.min(ny - 1, j0 + n); j++) for (let i = Math.max(0, i0 - n); i <= Math.min(nx - 1, i0 + n); i++) { const c = j * nx + i, d = (i - i0) ** 2 + (j - j0) ** 2; if (!muro[c] && d < m) { m = d; q = c; } } return q; }

  /* distanze a piedi da una meta, a secchielli (5 di lato, 7 in diagonale). Le mete si arrotondano a 2 m, così se ne riusa la mappa;
     la mappa si allarga solo fin dove serve a chi chiede, e la volta dopo riprende da lì */
  const LONTANO = 65535, mappe = new Map(), VICINI = [[1, 5], [-1, 5], [nx, 5], [-nx, 5], [nx + 1, 7], [nx - 1, 7], [-nx + 1, 7], [-nx - 1, 7]];
  function distanze(x, y, fino) {
    const da = vicino(Math.floor(x / 2) * 2 + 1, Math.floor(y / 2) * 2 + 1, 2), vera = vicino(x, y); if (vera < 0) return null;
    const meta = da >= 0 && diretto({ x: cx(da), y: cy(da) }, { x: cx(vera), y: cy(vera) }) ? da : vera; /* mai dall'altra parte di un muro */
    let M = mappe.get(meta); if (M) mappe.delete(meta); else { M = { D: new Uint16Array(N).fill(LONTANO), sec: Array.from({ length: 8 }, () => []), d: 0, vivi: 1 }; M.D[meta] = 0; M.sec[0].push(meta); }
    mappe.set(meta, M); if (mappe.size > memoria) mappe.delete(mappe.keys().next().value);
    const { D, sec } = M; let { d, vivi } = M;
    for (; vivi && d < 65000 && (fino < 0 || D[fino] + 8 >= d); d++) { const s = sec[d & 7]; while (s.length) { const k = s.pop(); vivi--; if (D[k] !== d) continue;
      for (const [o, c] of VICINI) { const v = k + o; if (muro[v] || D[v] <= d + c) continue; if (c === 7) { const lato = k % nx < v % nx ? 1 : -1; if (muro[k + lato] || muro[v - lato]) continue; } /* non si tagliano gli spigoli */ D[v] = d + c; sec[(d + c) & 7].push(v); vivi++; } } }
    M.d = d; M.vivi = vivi; return D;
  }
  /* da che parte andare: si scende lungo le distanze e si punta al tratto più lontano ancora in vista. null = non ci si arriva */
  function rotta(u, b) {
    let k = vicino(u.x, u.y, 2); const D = k < 0 ? null : distanze(b.x, b.y, k); if (!D || D[k] === LONTANO || !D[k]) return null;
    let q = k; for (let i = 0; i < 16 && D[k]; i++) { let m = D[k], v = k; for (const [o] of VICINI) if (!muro[k + o] && D[k + o] < m) { m = D[k + o]; v = k + o; } if (v === k) break; k = v; if (i && !diretto(u, { x: cx(k), y: cy(k) })) break; q = k; }
    return Math.atan2(cx(q) - u.x, cy(q) - u.y);
  }
  const lontananza = (a, b) => { const k = vicino(a.x, a.y, 2), D = distanze(b.x, b.y, k); return !D || k < 0 || D[k] === LONTANO ? Infinity : D[k] / 5 * passo; };
  /* una barricata: tra a e b non si passa, ma ci si vede e si tira sopra. Restituisce la funzione che la toglie */
  function sbarra(a, b, spessore = 1) { const mie = [], ex = b.x - a.x, ey = b.y - a.y, l2 = ex * ex + ey * ey;
    for (let k = 0; k < N; k++) if (!muro[k]) { const x = cx(k), y = cy(k), q = Math.max(0, Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / l2)); if (Math.hypot(a.x + ex * q - x, a.y + ey * q - y) < spessore / 2 + .2) { muro[k] = 3; mie.push(k); } }
    mappe.clear(); return () => { for (const k of mie) muro[k] = 0; mie.length = 0; mappe.clear(); }; }
  return { sbarra, libero, vede, diretto, impatto, rotta, lontananza, vicino: (x, y, r) => { const k = vicino(x, y, r); return k < 0 ? null : { x: cx(k), y: cy(k) }; }, muro, parete, nx, ny, passo, x0, y0, get mappe() { return mappe.size; } };
}
G.Strade = { crea };
})(typeof window !== 'undefined' ? window : globalThis);
