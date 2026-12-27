/* PROVA TECNICA, non ancora parte della storia: uno scontro tra le case di via dei Consoli, anno 1380. Si apre con index.html#rivolta
   Si guarda e basta: dall'alto, o camminando nella via con i comandi di sempre. Progetto in docs/rivolta-1380.md.
   Il luogo e lo svolgimento sono INVENZIONE NARRATIVA [I]. Usa della città soltanto ciò che è pubblico in window.citta. */
(function () {
'use strict';
/* punti in metri del gioco. La via scende dal palazzo (a sud-est) verso San Martino (a nord-ovest) */
const LUOGO = { anno: 1380, area: { x0: -125, y0: 40, x1: 45, y1: 175 },
  via: [[22, 60], [-3.8, 75.3], [-42.7, 103.5], [-95.7, 148.5]], /* via dei Consoli */
  vicolo: [[15.8, 87.8], [2.5, 94.7], [-14, 107.1]], /* via Galeotti: di qui arriva la squadra di lato */
  traverse: [[[-3.8, 75.3], [-10.8, 66], [-10.2, 61.7]], [[-14, 107.1], [-28.7, 117], [-44.7, 135.1]]], /* via Gattapone, e il seguito di via Galeotti */
  popolo: 100, guardia: 34, uscite: { 0: { x: -110, y: 159 }, 1: { x: 22, y: 60 } } };
const COLORI = [{ scudo: '#8e2f22' }, { scudo: '#2f4a7a', veste: '#aab4cc' }];
const carica = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const c = document.createElement('script'); c.src = src; c.onload = ok; c.onerror = () => no(new Error('manca ' + src)); document.head.append(c); });
let attivo = null;

/* un punto lungo una linea spezzata, e la direzione in cui si va */
function lungo(P, s) { for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], l = Math.hypot(bx - ax, by - ay); if (s <= l || i === P.length - 1) { const k = Math.min(1, s / l); return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, u: [(bx - ax) / l, (by - ay) / l] }; } s -= l; } }

/* in fila per tre lungo la via, solo dove si sta in piedi */
function schiera(terreno, P, da, verso, tipi, lato) {
  const o = []; let r = 0;
  while (o.length < tipi.length && r < 60) { const q = lungo(P, Math.max(0, da + verso * r * 1.3)); r++;
    for (const k of [0, -1.1, 1.1]) { if (o.length >= tipi.length) break; const x = q.x - q.u[1] * k, y = q.y + q.u[0] * k; if (!terreno.libero(x, y) || o.some(a => Math.hypot(a.x - x, a.y - y) < .8)) continue; o.push({ lato, x, y, tipo: tipi[o.length], verso: Math.atan2(-verso * q.u[0], -verso * q.u[1]) }); } }
  return o;
}
const parti = (n, quote) => { const o = []; for (const [t, q] of quote) for (let k = Math.round(n * q); k > 0 && o.length < n; k--) o.push(t); while (o.length < n) o.push(quote[0][0]); return o; };

function uomini(terreno, n) {
  const fianco = Math.round(n * .3), L = LUOGO;
  return [...schiera(terreno, L.via, L.popolo, 1, parti(n - fianco, [['popolano', .6], ['fante', .25], ['balestriere', .15]]), 0),
    ...schiera(terreno, L.vicolo, 14, -1, parti(fianco, [['popolano', 1]]), 0),
    ...schiera(terreno, L.via, L.guardia, -1, parti(n, [['fante', .7], ['balestriere', .3]]), 1)];
}

async function entra() {
  if (attivo) return; const C = window.citta, T3 = window.THREE; attivo = {};
  for (const f of ['gioco/armi.js', 'gioco/schiera.js', 'gioco/suoni.js', 'gioco/combattimento.js', 'gioco/strade.js']) await carica(f);
  window.ui.vaiAnno(LUOGO.anno); if (C.popolo) C.popolo.anno(null); /* chi passeggia e chi vende si è chiuso in casa */ document.body.classList.add('in-rivolta');
  const barra = document.createElement('div'); barra.id = 'riv'; barra.innerHTML = '<output>Si prepara lo scontro…</output>'; document.body.append(barra);
  const figureDi = await window.creaSchiera(T3), scena = new T3.Group(); C.scena.add(scena);
  const t0 = performance.now(), terreno = window.Strade.crea({ ostacolo: (x, y) => C.ostacolo(x, y), quota: (x, y) => C.quota(x, y), area: LUOGO.area, fascia: { linee: [LUOGO.via, LUOGO.vicolo, ...LUOGO.traverse], largo: 11 } }), griglia = Math.round(performance.now() - t0);
  const quota = (x, y) => C.quota(x, y) - 500;
  const dardi = new T3.InstancedMesh(new T3.BoxGeometry(.04, .04, .6), new T3.MeshLambertMaterial({ color: 0x24160c }), 120); dardi.frustumCulled = false; dardi.count = 0; scena.add(dardi);
  const suoni = window.Suoni.crea(); suoni.sblocca(); const SUONO = { attacca: 'affondo', para: 'parata', colpito: 'colpito', caduto: 'caduta', tiro: 'tiro' };
  let L = null, figure = new Map(), mosse = new Map(), perParte = 20, fermo = false, seme = 1, segni = null, vivo = true, vista = 'alto', seguito = 0, scritto = 0, medio = 0; const io = { x: 1e6, y: 1e6, r: .55 }, /* chi guarda: gli uomini gli girano attorno */ costi = { regole: 0, figure: 0 }, segna = (k, da) => { costi[k] = costi[k] * .95 + (performance.now() - da) * .05; };

  function nuova(n = perParte, s = seme + 1) { perParte = n; seme = s; figure.forEach(f => f.togli()); figure.clear(); mosse.clear();
    L = window.Combattimento.crea({ uomini: uomini(terreno, n), seme, terreno, ostacoli: [io], uscite: LUOGO.uscite }); attivo.L = L; }
  /* dove si combatte: il punto medio di chi è ancora in piedi */
  const centro = () => { const v = L.uomini.filter(u => u.stato !== 'caduto' && u.stato !== 'fugge'), n = v.length || 1; return v.length ? [v.reduce((s, u) => s + u.x, 0) / n, v.reduce((s, u) => s + u.y, 0) / n] : [-20, 87]; };
  function guarda(q) { vista = q; if (q === 'alto') { C.vai(centro(), 26, 130, 2.4, 0); return; } const a = lungo(LUOGO.via, 48); C.metti(a.x, a.y, Math.atan2(a.u[0], a.u[1]) * 180 / Math.PI, 0); }
  /* le celle in cui si cammina, per controllo */
  function mostraGriglia() { if (segni) { scena.remove(segni); segni.geometry.dispose(); segni.material.dispose(); segni = null; return; }
    const p = []; for (let j = 0; j < terreno.ny; j++) for (let i = 0; i < terreno.nx; i++) if (!terreno.muro[j * terreno.nx + i]) { const x = terreno.x0 + (i + .5) * terreno.passo, y = terreno.y0 + (j + .5) * terreno.passo; p.push(x, quota(x, y) + .15, -y); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); segni = new T3.Points(g, new T3.PointsMaterial({ color: 0x66ff88, size: .22 })); scena.add(segni); }

  const AZIONI = { alto: () => guarda('alto'), via: () => guarda('via'), pausa: () => { fermo = !fermo; }, nuova: () => nuova(), n20: () => nuova(20), n30: () => nuova(30), n40: () => nuova(40), griglia: mostraGriglia, esci };
  barra.innerHTML = '<output></output>' + [['alto', 'Dall’alto'], ['via', 'Nella via'], ['pausa', 'Pausa'], ['nuova', 'Ricomincia'], ['n20', '20 per parte'], ['n30', '30'], ['n40', '40'], ['griglia', 'Dove si cammina'], ['esci', 'Esci']].map(([k, t]) => `<button data-k="${k}">${t}</button>`).join('');
  barra.onclick = e => { const b = e.target.closest('button'); if (b) { b.blur(); AZIONI[b.dataset.k](); C.tocca(); } };

  const punto = new T3.Vector3(), mira = new T3.Vector3(), mx = new T3.Matrix4(), SU = new T3.Vector3(0, 1, 0);
  let prima = performance.now(), resto = 0;
  function ciclo(t) {
    if (!vivo) return; requestAnimationFrame(ciclo); const pieno = (t - prima) / 1000, dt = fermo ? 0 : Math.min(Math.max(0, pieno), .1); prima = t; medio = medio * .95 + pieno * .05;
    if (vista === 'via' && C.modo === 'passo') { io.x = C.giocatore.x; io.y = C.giocatore.y; } else { io.x = io.y = 1e6; if (t - seguito > 1500) { seguito = t; const p = centro(), o = C.orb.target; if (Math.hypot(o.x - p[0], -o.z - p[1]) > 12) C.vai(p, 26, 130, 2.4, 1200); } }
    resto += dt; let q0 = performance.now(); while (resto >= 1 / 60) { L.passo(1 / 60); resto -= 1 / 60; } segna('regole', q0); q0 = performance.now();
    for (const u of L.uomini) { u.z = quota(u.x, u.y); let f = figure.get(u.id); if (!f) { f = figureDi.nuovo({ ...COLORI[u.lato], tipo: u.tipo }); figure.set(u.id, f); scena.add(f.gruppo); mosse.set(u.id, u.mossa); }
      f.mostra(u, dt);
      if (mosse.get(u.id) !== u.mossa) { mosse.set(u.id, u.mossa); if (SUONO[u.stato]) { const o = C.camera.position; suoni.evento(SUONO[u.stato], Math.hypot(o.x - u.x, o.y - u.z, o.z + u.y), 0); } } }
    segna('figure', q0);
    let n = 0; for (const q of L.dardi) { if (n >= 120) break; const k = q.t / q.volo, z0 = quota(q.x0, q.y0) + 1.3, z1 = quota(q.x1, q.y1) + 1.1; punto.set(q.x0 + (q.x1 - q.x0) * k, z0 + (z1 - z0) * k, -(q.y0 + (q.y1 - q.y0) * k)); mira.set(q.x1 - q.x0, z1 - z0, q.y0 - q.y1).add(punto); mx.lookAt(mira, punto, SU).setPosition(punto); dardi.setMatrixAt(n++, mx); }
    dardi.count = n; dardi.instanceMatrix.needsUpdate = true;
    if (t - scritto > 300) { scritto = t; const e = L.esito; barra.firstChild.textContent = `${e ? (e.vince === 0 ? 'La via è del popolo' : e.vince === 1 ? 'La guarnigione tiene la via' : 'Nessuno resta in piedi') + ' · ' : ''}popolo ${L.inPiedi(0)} · guarnigione ${L.inPiedi(1)} · ${Math.round(1 / Math.max(.001, medio))} fotogrammi/s`; }
    C.tocca();
  }
  function esci() { vivo = false; figure.forEach(f => f.togli()); if (segni) mostraGriglia(); C.scena.remove(scena); barra.remove(); document.body.classList.remove('in-rivolta'); attivo = null; window.ui.vaiAnno(LUOGO.anno); C.tocca(); }
  nuova(20, 1); guarda('alto'); Object.assign(attivo, { terreno, griglia, nuova, guarda, esci, uomini: n => uomini(terreno, n), mostraGriglia, LUOGO, costi, scena, get fps() { return 1 / medio; } }); requestAnimationFrame(ciclo);
}
const stile = document.createElement('style'); stile.textContent = `body.in-rivolta #gioco,body.in-rivolta #testa,body.in-rivolta #strum,body.in-rivolta #scheda,body.in-rivolta #eti,body.in-rivolta #legenda,body.in-rivolta #modi,body.in-rivolta footer{display:none!important}
#riv{position:fixed;left:10px;top:10px;right:10px;display:flex;flex-wrap:wrap;gap:8px;z-index:30}#riv button,#riv output{font:15px system-ui,sans-serif;background:#111a33;color:#eef;border:1px solid #2c3a63;border-radius:8px;padding:8px 12px}`; document.head.append(stile);
if (location.hash === '#rivolta') { const attesa = setInterval(() => { if (!window.citta || !window.ui || !window.modelliPronti) return; clearInterval(attesa); setTimeout(() => entra().catch(e => { attivo = null; console.error(e); }), 500); }, 200); }
window.rivolta = { get stato() { return attivo; }, entra };
})();
