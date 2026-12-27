/* La sortita al campo: figure, veduta in prima persona, pannello degli ordini. Le regole stanno in assedio_campo.js.
   La apre assedio_vista.js quando le mura hanno tenuto: creaSortita(contesto) -> { ciclo(t, dt, fermo), occhi(camera), tasto(codice), colpisci(), chiudi(), esito, campo }
   Con contesto.sped (spedizione.js) la stessa veduta mostra una battaglia a un castello: regole, testi e scenario vengono di là. */
(function () {
'use strict';
const GRUPPI = [['fanti', 'Fanti'], ['balestrieri', 'Balestrieri'], ['cavalieri', 'Cavalieri']];
const ORDINI = [['tieni', null, 'Tieni', 'Q'], ['attacca', 'fante', 'su fanti', 'E'], ['attacca', 'balestriere', 'su balestr.', 'R'], ['attacca', 'cavaliere', 'su cavalieri', 'F']];
const VENTI = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
const STILE = `#as-ordini[hidden]{display:none!important}#as-ordini{position:fixed;left:50%;bottom:46px;transform:translateX(-50%);z-index:30;background:#111a33e0;color:#eef;border:1px solid #2c3a63;border-radius:10px;padding:8px;font:14px system-ui,sans-serif;display:flex;flex-direction:column;gap:5px;width:max-content;max-width:calc(100vw - 16px)}
#as-ordini .r{display:flex;gap:5px;align-items:center}#as-ordini button{font:inherit;color:#eef;background:#1d2a52;border:1px solid #2c3a63;border-radius:7px;min-height:36px;padding:2px 8px;cursor:pointer;white-space:nowrap}
#as-ordini button.g{width:178px;text-align:left}#as-ordini button[data-capito]{flex:none}#as-ordini .r.scelto button.g{border-color:#ffd66b;box-shadow:0 0 0 1px #ffd66b}#as-ordini button.on{background:#7a5a18;border-color:#ffd66b}#as-ordini button:disabled{opacity:.45;cursor:default}
#as-ordini kbd{font:11px system-ui;opacity:.65;margin-left:4px}#as-ordini .n{justify-content:center;font-size:13px;line-height:1.35;text-align:center}#as-ordini .aiuto{width:0;min-width:100%;color:#ffe9b0;line-height:1.4}#as-ordini .aiuto span{flex:1;min-width:0}#as-ordini .aiuto button{flex:none}
#as-ordini.sella{left:10px;bottom:52px;transform:none;font-size:12px;padding:5px;gap:3px}#as-ordini.sella button{min-height:28px;padding:1px 5px}#as-ordini.sella button.g{width:116px}#as-ordini.sella .n{font-size:12px}
#as-gioco.campo #as-mappa,#as-gioco.campo #as-mucchio{display:none}#as-gioco.campo #as-aiuto{top:26%}
@media (max-width:1100px){#as-gioco.campo #as-stato{top:64px;bottom:auto}#as-gioco.campo #as-carta{top:44px;bottom:auto;width:120px;height:120px}#as-gioco.campo #as-rotta{display:none}}
@media (max-width:620px){#as-ordini{font-size:12px;padding:5px}#as-ordini button{padding:2px 4px}#as-ordini button.g{width:92px}#as-ordini kbd{display:none}}`;

/* le tende (padiglioni tondi, tende a capanna, uno più grande a spicchi) e qualche insegna: le disegna la sortita,
   e anche la difesa per il campo visto dalle mura. Ogni tipo si compone una volta e si ripete con InstancedMesh */
let modelliTende = null;
function fareTende(T3) {
  const mat = (c, map) => new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear(), map: map || null, side: T3.DoubleSide });
  /* la tela: trama, teli cuciti, pieghe, e l'orlo sporco di terra */
  const tela = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    let s = 7; const caso = () => (s = s * 16807 % 2147483647) / 2147483647;
    g.fillStyle = '#eee9df'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26000; i++) { g.fillStyle = caso() < .5 ? '#00000012' : '#ffffff22'; g.fillRect(caso() * 512, caso() * 512, caso() < .5 ? 7 : 1.5, 1.5); }
    for (let x = 0; x < 512; x += 64) { const p = g.createLinearGradient(x, 0, x + 64, 0); p.addColorStop(0, '#00000026'); p.addColorStop(.35, '#ffffff14'); p.addColorStop(1, '#00000012'); g.fillStyle = p; g.fillRect(x, 0, 64, 512);
      g.fillStyle = '#3a2c1866'; g.fillRect(x, 0, 2, 512); g.fillStyle = '#3a2c1855'; for (let y = 0; y < 512; y += 11) g.fillRect(x + 5, y, 1.5, 6); }
    for (let i = 0; i < 40; i++) { const x = caso() * 512, y = caso() * 512, r = 8 + caso() * 30, p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, '#6e573022'); p.addColorStop(1, '#6e573000'); g.fillStyle = p; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const t = g.createLinearGradient(0, 400, 0, 512); t.addColorStop(0, '#5a432000'); t.addColorStop(1, '#5a4320a0'); g.fillStyle = t; g.fillRect(0, 400, 512, 112);
    const o = new T3.CanvasTexture(c); o.wrapS = o.wrapT = T3.RepeatWrapping; o.encoding = T3.sRGBEncoding; o.anisotropy = 8; return o; })();
  const M = { tela: mat('#c6b792', tela), telaScura: mat('#ac9a73', tela), blu: mat('#3d5a8c', tela), rosso: mat('#8e3a2c', tela), buio: mat('#2b2117'), legno: mat('#6b4a2a'), corda: mat('#8a7652'), paglia: mat('#a08a48') };

  /* una superficie a griglia: f(u, v) dà il punto */
  const foglio = (nu, nv, f, ripeti = 1) => { const g = new T3.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) { const u = U.getX(i), v = U.getY(i), p = f(u, v); P.setXYZ(i, p[0], p[1], p[2]); U.setXY(i, u * ripeti, v); }
    g.computeVertexNormals(); return g; };
  const Y = new T3.Vector3(0, 1, 0);
  const asta = (a, b, r = .012) => { const d = new T3.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T3.CylinderGeometry(r, r, d.length(), 5);
    g.applyQuaternion(new T3.Quaternion().setFromUnitVectors(Y, d.clone().normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
  const tirante = (pezzi, da, a) => { pezzi.push(['corda', asta(da, a)], ['legno', asta([a[0], -.1, a[2]], [a[0] * 1.03, .24, a[2] * 1.03], .035)]); };
  const unisci = pezzi => { const per = {}; for (const [m, g] of pezzi) (per[m] = per[m] || []).push(g.index ? g.toNonIndexed() : g);
    return Object.entries(per).map(([m, gg]) => { const out = new T3.BufferGeometry();
      for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(gg.reduce((t, g) => t + g.attributes[n].array.length, 0)); let i = 0;
        for (const g of gg) { a.set(g.attributes[n].array, i); i += g.attributes[n].array.length; } out.setAttribute(n, new T3.BufferAttribute(a, k)); }
      return [M[m], out]; }); };

  /* il padiglione: l'ingresso guarda verso +z */
  const tondo = (colori) => { const pezzi = [], N = 12, VANO = .42, GIRO = Math.PI * 2 - VANO * 2;
    const giro = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], pancia = a => 1 - .035 * Math.abs(Math.sin(a * N / 2));
    for (let i = 0; i < N; i++) { const col = colori[i % colori.length], a0 = i / N * Math.PI * 2, da = Math.PI * 2 / N;
      /* il tetto: uno spicchio, teso sui pali e insellato in mezzo */
      pezzi.push([col, foglio(5, 6, (u, v) => { const a = a0 + u * da, k = 1 - v; return giro(a, .09 + 1.62 * k * (1 - (1 - pancia(a)) * Math.sin(v * Math.PI) * 1.6), 1.38 + 1.55 * v - .2 * Math.sin(v * Math.PI)); }, .5)]);
      /* la balza a denti */
      pezzi.push([i % 2 ? 'rosso' : colori[0], foglio(8, 1, (u, v) => { const a = a0 + u * da, dente = Math.abs((u * 4) % 1 - .5) * 2; return giro(a, 1.735, v ? 1.4 : 1.24 - .15 * dente); }, .5)]); }
    /* la parete, aperta davanti */
    for (let i = 0; i < N; i++) { const a0 = VANO + i / N * GIRO, da = GIRO / N;
      pezzi.push([colori[i % colori.length], foglio(3, 3, (u, v) => { const a = a0 + u * da; return giro(a, (1.58 - .1 * v) * (1 - .03 * Math.sin(u * Math.PI) * (1 - v * .6)), -.12 + 1.52 * v); }, .5)]); }
    /* dentro: buio e paglia; i due lembi scostati e legati */
    pezzi.push(['buio', foglio(10, 1, (u, v) => giro(-VANO - .25 + u * (VANO * 2 + .5), .95, -.05 + 1.5 * v))], ['paglia', foglio(12, 1, (u, v) => giro(u * Math.PI * 2, v * 1.5, .03))]);
    for (const k of [-1, 1]) { pezzi.push([colori[0], foglio(4, 8, (u, v) => { const stretto = Math.abs(v - .5) * 2, a = k * (VANO + u * (.04 - VANO * .72 * Math.pow(stretto, 1.4)) ); return giro(a, 1.6 - .09 * v + .06 * Math.sin(u * Math.PI), -.05 + 1.43 * v); }, .5)]);
      pezzi.push(['corda', asta(giro(k * (VANO - .03), 1.63, .68), giro(k * (VANO + .07), 1.6, .64), .022)]); }
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; tirante(pezzi, giro(a, 1.7, 1.36), giro(a, 2.45, .1)); }
    pezzi.push(['legno', asta([0, 0, 0], [0, 3.5, 0], .04)], ['legno', new T3.SphereGeometry(.09, 8, 6).translate(0, 3.52, 0)]);
    pezzi.push(['rosso', foglio(6, 1, (u, v) => [u * .8, 3.14 + v * .34 * (1 - u) + u * .12, Math.sin(u * 7) * .06 * u])]);
    return unisci(pezzi); };

  /* la tenda a capanna: due falde che cedono tra i pali, fondo chiuso, ingresso a triangolo */
  const capanna = (col) => { const pezzi = [], L = 1.45, W = 1.25, H = 2.05;
    const colmo = w => H - .14 * Math.sin((w * .5 + .5) * Math.PI);
    for (const k of [-1, 1]) {
      pezzi.push([col, foglio(10, 8, (u, v) => { const w = u * 2 - 1, pancia = Math.sin(v * Math.PI) * (.1 + .03 * Math.sin(u * Math.PI * 5)); return [k * (W * (1 - v) - pancia * .8), -.06 + (colmo(w) + .06) * v - pancia * .5, w * L]; }, 2)]);
      pezzi.push([col, foglio(4, 8, (u, v) => { const tira = Math.sin(Math.min(v * 1.7, 1) * Math.PI) * .12; return [k * (W * (1 - v)) * (1 - u * (.42 - tira)), -.04 + (H - .14) * v, L + .02 + u * (1 - v) * .28]; }, .6)]);
      for (const z of [-L, 0, L]) tirante(pezzi, [k * W * .55, H * .45, z], [k * (W + .75), .08, z * 1.12]); }
    pezzi.push([col === 'tela' ? 'telaScura' : 'tela', foglio(8, 8, (u, v) => [(u * 2 - 1) * W * (1 - v), -.06 + (H - .1) * v, -L], 1.5)]);
    pezzi.push(['buio', foglio(1, 1, (u, v) => [(u * 2 - 1) * W * .82 * (1 - v), (H - .42) * v, L - .5])], ['paglia', foglio(1, 1, (u, v) => [(u * 2 - 1) * W * .85, .03, (v * 2 - 1) * L * .92])]);
    for (const z of [-L - .06, L + .06]) pezzi.push(['legno', asta([0, 0, z], [0, H + .32, z], .04)], ['legno', new T3.SphereGeometry(.07, 8, 6).translate(0, H + .34, z)]);
    pezzi.push(['legno', asta([0, H - .14, -L], [0, H - .14, L], .035)]);
    return unisci(pezzi); };

  return { padiglione: tondo(['tela']), capanna: capanna('tela'), capannaScura: capanna('telaScura'), capitano: tondo(['tela', 'blu']) };
}

window.Accampamento = function (T3, gruppo, campo, quota, insegne) {
  const tipi = modelliTende || (modelliTende = fareTende(T3)), posti = {}, o = new T3.Object3D();
  const mat = c => new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear() });
  const asta = new T3.CylinderGeometry(.06, .06, 4.6, 8), drappo = new T3.BoxGeometry(.05, .8, 1.2), LEGNO = mat('#6b4a2a'), BLU = mat('#2f4a7a');
  const posa = (geo, m, x, y, h) => { const p = new T3.Mesh(geo, m); p.position.set(x, quota(x, y) + h, -y); gruppo.add(p); };
  const vx = -campo.avanti[0], vy = -campo.avanti[1], alCampo = Math.atan2(vx, -vy); /* gli ingressi guardano la città */
  campo.tende.forEach((q, i) => { if (q.palvese) return;
    const tipo = i === 19 ? 'capitano' : i % 3 === 1 ? 'capanna' : i % 7 === 3 ? 'capannaScura' : 'padiglione';
    o.position.set(q.x, quota(q.x, q.y), -q.y); o.rotation.y = alCampo + Math.sin(i * 12.9) * .22; o.scale.setScalar(q.scala); o.updateMatrix(); (posti[tipo] = posti[tipo] || []).push(o.matrix.clone());
    if (i % 6 === 0 && insegne) { const x = q.x + campo.lato[0] * 2.7, y = q.y + campo.lato[1] * 2.7; posa(asta, LEGNO, x, y, 2.3); posa(drappo, BLU, x, y - .6, 4.1); } });
  for (const tipo in posti) for (const [m, geo] of tipi[tipo]) { const n = new T3.InstancedMesh(geo, m, posti[tipo].length); posti[tipo].forEach((mx, i) => n.setMatrixAt(i, mx)); n.frustumCulled = false; gruppo.add(n); }
};

window.creaSortita = function (X) {
  const { T3, C, scena, schiera, muro, hud, mani, dardi, mat } = X;
  const gruppo = new T3.Group(), sped = X.sped || null; scena.add(gruppo);
  const quota = sped && sped.quota || ((x, y) => C.quota(x, y) - 500); /* sped.quota: un campo altrove, col suo terreno */
  if (!document.getElementById('as-stile-campo')) { const s = document.createElement('style'); s.id = 'as-stile-campo'; s.textContent = STILE; document.head.append(s); }

  /* la porta: la faccia esterna dei battenti e il verso che guarda fuori */
  const porta = (() => { const o = C.monum.find(m => m.id === 'p_castello'), a = o && o.ante;
    return a ? { x: a.position.x, y: -a.position.z, nx: Math.sin(a.rotation.y), ny: -Math.cos(a.rotation.y) } : X.portaCitta; })();
  const centro = sped ? null : window.Campo.POSTO;
  /* i cavalieri aspettano dal lato dove il terreno è più alto */
  const fianco = k => { const ax = centro.x - porta.x, ay = centro.y - porta.y, l = Math.hypot(ax, ay); return quota(centro.x + ay / l * 62 * k, centro.y - ax / l * 62 * k); };
  const monte = sped ? 1 : fianco(1) >= fianco(-1) ? 1 : -1;

  const campo = sped ? sped.campo(X.seme) : window.Campo.crea({ porta, centro, monte, usciti: X.usciti, muri: X.cinte.map(p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i] / 10, p[i + 1] / 10]); return o; }), seme: X.seme });
  const P = campo.giocatore;

  window.Accampamento(T3, gruppo, campo, quota, !sped);

  const figure = new Map(), mosse = new Map(), SUONO = { attacca: 'affondo', para: 'parata', colpito: 'colpito', caduto: 'caduta', tiro: 'tiro', ricarica: 'ricarica', fugge: 'fuga' };
  let scelto = 'fanti', colpo = 0, ferite = 0, chiesto = 0, avviso = '', finoA = 0, faseVista = '', urtoVisto = null, segnale = false, scritto = 0, mappato = 0, chiuso = 0, consegnato = false;
  const di = (t, s = 3) => { avviso = t; finoA = performance.now() + s * 1000; };
  X.guarda(campo.sguardo !== undefined ? campo.sguardo : campo.sella ? campo.giocatore.rotta : sped ? Math.atan2(-campo.avanti[0], -campo.avanti[1]) : Math.atan2(porta.nx, porta.ny), campo.sguardo !== undefined ? -.05 : sped ? Math.atan2(quota(porta.x, porta.y) + 2.5 - quota(P.x, P.y) - 1.68, Math.hypot(porta.x - P.x, porta.y - P.y)) : -.08);
  hud.classList.add('campo'); hud.querySelector('#as-mucchio').hidden = true;
  C.porte.assedio(null); /* i battenti si aprono */
  X.suoni.evento('corno', 10, 0);
  di(sped ? sped.arrivo : 'La porta si apre. Segui i fanti fino alle tende.', 8);
  const addobbo = sped && sped.scenario({ T3, C, gruppo, campo, quota, mat, schiera, scena, colori: X.colori });

  /* ---------- in sella (cavallo_campo.js) ---------- */
  const sella = campo.sella || null;
  let destriero = null, bestia = null, armi = null, galoppo = 0, scudoY = 0, para = 0;
  if (sella) {
    destriero = schiera.nuovo({ tipo: 'destriero', gambe: true }); scena.add(destriero.gruppo);
    armi = { lancia: new T3.Group(), spada: new T3.Group(), redini: new T3.Group() }; mani.add(armi.lancia, armi.spada); destriero.pugno.add(armi.redini); /* la sinistra sta sul cavallo, non segue lo sguardo */
    window.QUALITA.carica('armi_sella').then(async d => { if (!d || !armi) return;
      const b = atob(d.gz || d.glb), z = Uint8Array.from(b, c => c.charCodeAt(0)), dati = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer;
      const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(dati, '', ok, no));
      for (const n in armi) { const o = g.scene.getObjectByName(n); if (o && armi) { armi[n].add(o); if (n === 'redini') { o.position.set(.15, .245, .52); /* la presa nell’origine */ o.traverse(m => { if (m.isMesh && m.material.name === 'cuoio') m.visible = false; }); /* le redini sono quelle del cavallo */ } o.traverse(m => { m.frustumCulled = false; }); } }
    }).catch(e => console.error('armi in sella: ' + e.message));
  }

  /* ---------- pannello degli ordini ---------- */
  let primaVolta = true; try { primaVolta = !localStorage.getItem('ikuvium.sortita.aiuto'); } catch (e) { /* senza memoria si mostra */ }
  const pannello = document.createElement('div'); pannello.id = 'as-ordini';
  pannello.innerHTML = (primaVolta || sped ? '<div class="r aiuto"><span>' + (sped ? sped.aiuto : 'A ogni gruppo puoi dire <b>Tieni</b> o <b>attacca</b> una schiera: <b>1 2 3</b> scelgono il gruppo, <b>Q E R F</b> l’ordine. I cavalieri aspettano sul monte: il segnale è <b>G</b>. Se le lance nemiche sono ancora serrate, la carica si rompe.') + ' Col mouse che guida lo sguardo si usano i tasti; <b>Esc</b> lo libera.</span> <button data-capito>Capito<kbd>Invio</kbd></button></div>' : '')
    + GRUPPI.map(([g, nome], i) => `<div class="r" data-g="${g}"><button class="g" data-scegli><b>${nome}</b> <span></span><kbd>${i + 1}</kbd></button>${ORDINI.map(([, , scritta, k], j) => `<button data-o="${j}">${sped && sped.ordini && sped.ordini[g + j] || scritta}<kbd>${k}</kbd></button>`).join('')}</div>`).join('') + '<div class="r n"></div>';
  if (campo.sella) pannello.className = 'sella'; /* di fianco: in basso al centro c’è il collo del cavallo */
  document.body.append(pannello);
  /* le istruzioni se ne vanno con Invio, col clic, al primo ordine dato o da sé dopo un poco */
  let letto = 0;
  function capito() { const r = pannello.querySelector('.aiuto'); if (!r) return false; r.remove(); try { localStorage.setItem('ikuvium.sortita.aiuto', '1'); } catch (err) { /* pazienza */ } return true; }
  function ordina(g, j) {
    const [t, b] = ORDINI[j]; scelto = g;
    if (campo.fase === 'marcia') return di('Gli ordini si danno in vista del campo', 2);
    const primo = !sped && g === 'cavalieri' && t === 'attacca' && !segnale;
    if (!sped && g === 'cavalieri' && t === 'tieni' && !segnale) return; /* aspettano già */
    if (!campo.ordina(g, t, b)) return di('Non c’è più nessuno a cui darlo', 2);
    capito();
    if (primo) { segnale = true; X.suoni.evento('corno', 8, 0); di('Il segnale! Dal monte calano i cavalieri di Gubbio. Così vuole la tradizione: non è un fatto documentato.', 6); }
    aggiornaPannello();
  }
  pannello.onclick = e => { const b = e.target.closest('button'); if (!b) return; b.blur();
    if (b.hasAttribute('data-capito')) { capito(); return; }
    const g = b.closest('[data-g]').dataset.g; if (b.hasAttribute('data-scegli')) scelto = g; else ordina(g, +b.dataset.o); aggiornaPannello(); };
  function aggiornaPannello() {
    const n = campo.conta(), marcia = campo.fase === 'marcia';
    for (const riga of pannello.querySelectorAll('[data-g]')) { const g = riga.dataset.g, o = campo.ordini[g], attesa = !sped && g === 'cavalieri' && !segnale;
      riga.classList.toggle('scelto', g === scelto); riga.querySelector('span').textContent = n[g] + (attesa ? ' · sul monte' : '');
      riga.querySelectorAll('[data-o]').forEach(b => { const [t, bers] = ORDINI[+b.dataset.o]; b.classList.toggle('on', !marcia && !attesa && o.tipo === t && (o.bersaglio || null) === bers); b.disabled = marcia || !n[g]; }); }
    const imp = campo.impegno(), presi = imp >= window.Campo.IMPEGNO;
    pannello.querySelector('.n').innerHTML = sped ? `<span>Loro: ${n.loro.fante} fanti · ${n.loro.balestriere} balestrieri<br>${sped.linea(campo)}</span>` : `<span>Loro: ${n.loro.fante} fanti · ${n.loro.balestriere} balestrieri · ${n.loro.cavaliere} cavalieri<br>Lance nemiche: <b style="color:${!marcia && presi ? '#9be08a' : '#ffb347'}">${marcia ? 'lontane' : presi ? 'impegnate' : 'serrate'}</b>${marcia ? '' : ` (${Math.round(imp * 100)}% nella mischia)`}</span>`;
  }

  /* ---------- prima persona sul campo ---------- */
  function occhi(c) { const s = X.sguardo(), giu = P.stato === 'caduto' ? 1.3 : sella && P.stordito > 0 ? Math.min(.9, P.stordito) : 0; c.fov = 68; c.near = .12; c.updateProjectionMatrix(); c.rotation.order = 'YXZ'; c.position.set(P.x, quota(P.x, P.y) + (sella && P.montato ? 2.42 + scudoY : 1.68 + X.andatura.ora.occhi) - giu, -P.y); c.rotation.set(s.pitch, -s.yaw, 0); c.updateMatrixWorld(); }
  function colpisci() {
    if (sella && campo.giocatore.montato && sella.lancia && sella.arma === 'lancia' && P.vel > window.Cavallo.CARICA) { chiesto = 0; /* al galoppo la lancia fa da sé (cavallo_campo.js): il clic non serve e non fa danni */ return; }
    if (campo.riposo > 0) { chiesto = performance.now() + 500; return; } chiesto = 0;
    const b = campo.aTiro(); if (b && !(sella && P.montato)) X.guarda(Math.atan2(b.x - P.x, b.y - P.y)); /* in sella non si gira la testa da sé */
    P.verso = X.sguardo().yaw; const r = campo.colpisci();
    if (r) { colpo = .28; X.suona(r === 'parato' ? 'parata' : r === 'a vuoto' ? 'affondo' : 'colpito', P.x, P.z, P.y); if (r === 'abbattuto') di('Abbattuto', 1); if (r === 'parato') di('Parato', 1); }
  }
  function tasto(k) {
    if ((k === 'Enter' || k === 'NumpadEnter') && capito()) return true;
    const g = ['Digit1', 'Digit2', 'Digit3'].indexOf(k); if (g >= 0) { scelto = GRUPPI[g][0]; aggiornaPannello(); return true; }
    const j = ['KeyQ', 'KeyE', 'KeyR', 'KeyF'].indexOf(k); if (j >= 0) { ordina(scelto, j); return true; }
    if (k === 'KeyG') { ordina('cavalieri', 1); return true; } /* la carica */
    if (k === 'KeyX' && sella) { const a = campo.cambia(); di(a ? 'In pugno la ' + a : sella.lancia ? 'A piedi si combatte con la spada' : 'La lancia è perduta: resta la spada', 1.5); return true; }
    return false;
  }
  function muovi(dt) {
    const tasti = X.premuti, destra = k => tasti.has(k) ? 1 : 0;
    if (sella && P.montato) { /* come in città: il cavallo va dove si guarda (mouse, A D o frecce); W al trotto, con Maiusc al galoppo, S indietro */
      const giro = destra('KeyD') + destra('ArrowRight') - destra('KeyA') - destra('ArrowLeft'), svolta = window.Cavallo.GIRO;
      X.guarda(X.sguardo().yaw + Math.sign(giro) * svolta * dt);
      const yaw = X.sguardo().yaw, manca = Math.atan2(Math.sin(yaw - P.rotta), Math.cos(yaw - P.rotta));
      campo.guida(dt, (tasti.has('KeyW') || tasti.has('ArrowUp')) - (tasti.has('KeyS') || tasti.has('ArrowDown')), Math.max(-1, Math.min(1, manca / (svolta * dt))), tasti.has('ShiftLeft') || tasti.has('ShiftRight'));
      P.verso = yaw; P.guardia = tasti.has('destro') || tasti.has('Space') || tasti.has('KeyK'); return; }
    X.guarda(X.sguardo().yaw + (destra('ArrowRight') - destra('ArrowLeft')) * 2.4 * dt);
    const yaw = X.sguardo().yaw; P.verso = yaw; P.guardia = tasti.has('destro') || tasti.has('Space') || tasti.has('KeyK');
    if (P.stato === 'caduto') return;
    const av = (tasti.has('KeyW') || tasti.has('ArrowUp')) - (tasti.has('KeyS') || tasti.has('ArrowDown')), la = tasti.has('KeyD') - tasti.has('KeyA');
    if (!av && !la) return;
    const passo = (tasti.has('ShiftLeft') || tasti.has('ShiftRight') ? 4.4 : 2.9) * (P.guardia ? .5 : 1) * dt / Math.hypot(av, la);
    campo.muovi((Math.sin(yaw) * av + Math.cos(yaw) * la) * passo, (Math.cos(yaw) * av - Math.sin(yaw) * la) * passo);
  }

  const carta = hud.querySelector('#as-carta').getContext('2d');
  function disegnaCarta(yaw) {
    const R = 75, k = 170 / R, Cx = x => 180 + (x - P.x) * k, Cy = y => 180 - (y - P.y) * k, g = carta;
    g.clearRect(0, 0, 360, 360); g.save(); g.beginPath(); g.arc(180, 180, 176, 0, 7); g.fillStyle = '#1a2440e6'; g.fill(); g.clip();
    g.strokeStyle = '#cdbf9f'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
    for (const p of X.cinte) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](Cx(p[i] / 10), Cy(p[i + 1] / 10)); g.stroke(); }
    g.fillStyle = '#b9ab88'; for (const t of campo.tende) { if (t.palvese) continue; g.beginPath(); g.arc(Cx(t.x), Cy(t.y), 6, 0, 7); g.fill(); }
    if (sped && campo.pianta) { g.beginPath(); campo.pianta.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](Cx(q[0]), Cy(q[1]))); g.closePath(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(Cx(campo.porta.x), Cy(campo.porta.y), 9, 0, 7); g.fill(); }
    for (const u of campo.uomini) if (u !== P && u.stato !== 'caduto') { g.fillStyle = u.lato ? '#ff5a4a' : u.gruppo === 'cavalieri' ? '#ffd66b' : '#8fd07a'; g.beginPath(); g.arc(Cx(u.x), Cy(u.y), u.montato ? 8 : 5, 0, 7); g.fill(); }
    g.translate(180, 180); g.rotate(yaw); g.fillStyle = '#7fd4ff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.strokeStyle = '#ffffff55'; g.lineWidth = 3; g.beginPath(); g.arc(180, 180, 176, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.fillText('N', 180, 34);
    hud.querySelector('#as-rotta').textContent = 'guardi a ' + VENTI[((Math.round(yaw / (Math.PI / 4)) % 8) + 8) % 8];
  }
  function aggiornaHud(t) {
    const yaw = X.sguardo().yaw, $$ = id => hud.querySelector(id), e = campo.esito;
    $$('#as-obiettivo').textContent = sped ? sped.obiettivo(campo) : e ? (e.vinta ? 'Il campo è vostro' : 'Sei caduto al campo') : campo.fase === 'marcia' ? `Segui i fanti fino alle tende · ${Math.round(Math.hypot(P.x - centro.x, P.y - centro.y))} m` : campo.fase === 'rotta' ? 'Gli assalitori fuggono' : 'Battaglia al campo';
    const tiro = P.stato !== 'caduto' && campo.aTiro(); $$('#as-mirino').classList.toggle('si', !!tiro);
    let presso = null, md = 9; for (const u of campo.uomini) if (u.lato === 1 && u.stato !== 'caduto' && u.stato !== 'fugge') { const d = Math.hypot(u.x - P.x, u.y - P.y); if (d < md) { md = d; presso = u; } }
    let g = 0; if (presso) { const a = Math.atan2(presso.x - P.x, presso.y - P.y) - yaw; g = Math.atan2(Math.sin(a), Math.cos(a)); }
    const m = $$('#as-minaccia'); m.textContent = Math.abs(g) < .8 ? '' : Math.abs(g) > 2.4 ? '▼ nemico alle spalle' : g < 0 ? '◀ nemico' : 'nemico ▶'; m.className = Math.abs(g) > 2.4 ? 'dietro' : g < 0 ? 'sx' : 'dx';
    $$('#as-aiuto').textContent = t < finoA ? avviso : sella && P.montato && sella.lancia && sella.arma === 'lancia' && campo.fiume && Math.abs(campo.lungoA(P) - campo.fiume.a) < campo.fiume.largo / 2 && P.vel > 3 ? 'Nell’acqua il cavallo non prende la carica' : P.vel > window.Cavallo.CARICA ? '' : tiro ? 'Clic o J: colpisci' : '';
    $$('#as-stato').innerHTML = `<span>Salute ${'◆'.repeat(Math.max(0, P.salute))}${'◇'.repeat(6 - Math.max(0, P.salute))}</span>${sella ? P.montato ? `<span>Cavallo ${'▮'.repeat(Math.max(0, P.cavallo))}${'▯'.repeat(Math.max(0, (campo.cavalloPieno || 8) - Math.max(0, P.cavallo)))}</span><span>${P.vel < -.3 ? 'indietro' : P.vel < .3 ? 'fermo' : P.vel < 2.3 ? 'al passo' : P.vel < 5 ? 'al trotto' : 'al galoppo'} · ${sella.lancia && sella.arma === 'lancia' ? sella.inResta > 0 ? 'lancia in resta' : 'lancia' : 'spada'}</span>` : '<span>A piedi · spada</span>' : ''}${P.guardia ? '<span>In guardia</span>' : ''}`;
    if (t - mappato > 150) { mappato = t; disegnaCarta(yaw); }
  }

  const punto = new T3.Vector3(), verso_ = new T3.Vector3(), mx = new T3.Matrix4(), SU = new T3.Vector3(0, 1, 0); let inVolo = new Set(), portato = null;
  function ciclo(t, dt, fermo) {
    if (dt) { muovi(dt); campo.passo(dt); if (!fermo && (letto += dt) > 25) capito(); }
    for (const u of campo.uomini) {
      u.z = quota(u.x, u.y); if (u.bestia) u.bestia.z = quota(u.bestia.x, u.bestia.y);
      if (u === P) continue;
      let f = figure.get(u.id); if (!f) { f = schiera.nuovo({ ...X.colori[u.lato], tipo: u.tipo }); figure.set(u.id, f); scena.add(f.gruppo); mosse.set(u.id, u.mossa); }
      f.mostra(u, dt);
      if (mosse.get(u.id) !== u.mossa) { mosse.set(u.id, u.mossa); if (SUONO[u.stato]) X.suona(SUONO[u.stato], u.x, u.z, u.y); if (u.stato === 'caduto' && Math.random() < .4) X.suona('grido', u.x, u.z, u.y); }
    }
    if (addobbo) addobbo.passo(dt);
    while (campo.avvisi && campo.avvisi.length) { di(campo.avvisi.shift(), 6); X.suoni.evento('corno', 8, 0); }
    let nd = 0; const ora = new Set(campo.dardi);
    for (const q of campo.dardi) { const k = q.t / q.volo, z0 = quota(q.x0, q.y0) + (q.alto ? addobbo.altezza : 1.3), z1 = quota(q.x1, q.y1) + (q.inAlto ? addobbo.altezza : 1.1), arco = Math.sin(Math.PI * k) * 1.2;
      punto.set(q.x0 + (q.x1 - q.x0) * k, z0 + (z1 - z0) * k + arco, -(q.y0 + (q.y1 - q.y0) * k));
      if (nd < 120) { verso_.set(q.x1 - q.x0, z1 - z0 + Math.cos(Math.PI * k) * Math.PI * 1.2, q.y0 - q.y1).add(punto); mx.lookAt(verso_, punto, SU).setPosition(punto); dardi.setMatrixAt(nd++, mx); } }
    for (const q of inVolo) if (!ora.has(q)) X.suona('impatto', q.x1, quota(q.x1, q.y1), q.y1); inVolo = ora; dardi.count = nd; dardi.instanceMatrix.needsUpdate = true;

    if (campo.fase !== faseVista) { faseVista = campo.fase; if (faseVista === 'ritirata') X.suoni.evento('corno', 10, 0); if (faseVista === 'scontro') { di(sped ? 'Da’ gli ordini.' : 'Ecco il campo: molti dormono ancora. Da’ gli ordini.', 5); X.suoni.evento('corno', 8, 0); } if (faseVista === 'rotta') di(sped ? sped.cedono : 'Gli assalitori cedono e fuggono!', 6); aggiornaPannello(); }
    if (campo.urto !== urtoVisto) { urtoVisto = campo.urto; if (urtoVisto && !(sped && urtoVisto === 'tardi')) di({ travolti: 'La carica li coglie impegnati nella mischia: cedono!', lance: 'Le loro lance erano ancora serrate: i cavalli si infrangono e ripiegano.', tardi: 'Troppo tardi: non resta chi li tenga impegnati.' }[urtoVisto], 6); }

    /* la città tiene i dettagli attorno a te */
    if (!(sped && sped.altrove) && (!portato || Math.hypot(P.x - portato[0], P.y - portato[1]) > 25)) { portato = [P.x, P.y]; C.vai(portato, 30, X.sguardo().yaw * 180 / Math.PI, .5, 0); }

    pannello.hidden = !X.visibile();
    if (!fermo) {
      if (chiesto > t && campo.riposo <= 0) colpisci();
      if ((P.colpi || 0) !== ferite) { ferite = P.colpi; const b = hud.querySelector('#as-botta'); b.classList.remove('si'); void b.offsetWidth; b.classList.add('si'); X.suona('colpito', P.x, P.z, P.y); }
      colpo = Math.max(0, colpo - dt); const affondo = Math.sin(colpo / .28 * Math.PI) * .35, su = P.guardia ? 1 : 0, s = X.sguardo();
      mani.position.set(P.x, P.z + 1.68, -P.y); mani.rotation.order = 'YXZ'; mani.rotation.set(s.pitch, -s.yaw, 0); mani.visible = P.stato !== 'caduto';
      const onda = X.andatura.passo(dt, P.x, P.y), q = su ? .3 : 1;
      if (sella) {
        const inSella = P.montato, v = Math.abs(P.vel || 0);
        galoppo += dt * (v < .2 ? 1.2 : v < 2.3 ? 5.5 : v < 5 ? 11 : 9.5); scudoY = !inSella ? 0 : v < .2 ? Math.sin(galoppo) * .006 : v < 2.3 ? Math.abs(Math.sin(galoppo)) * .035 : v < 5 ? Math.abs(Math.sin(galoppo)) * .09 : Math.sin(galoppo) * .11;
        if (!inSella && P.stordito > 0) mani.position.y -= Math.min(.9, P.stordito); /* le mani giù con la testa */
        if (inSella) { mani.position.y += 2.42 - 1.68 + scudoY; destriero.mostra({ x: P.x - Math.sin(P.rotta) * .05, y: P.y - Math.cos(P.rotta) * .05, z: P.z, verso: P.rotta, vel: v }, dt); }
        else if (destriero && P.bestia) destriero.mostra({ ...P.bestia, z: quota(P.bestia.x, P.bestia.y), scosso: true }, dt);
        /* la testa gira, le redini e la lancia in resta restano col cavallo */
        const resta = sella.inResta > 0 ? 1 : 0, lato = inSella ? Math.atan2(Math.sin(s.yaw - P.rotta), Math.cos(s.yaw - P.rotta)) : 0, lancia = inSella && sella.lancia && sella.arma === 'lancia';
        armi.lancia.visible = lancia && mani.visible; armi.spada.visible = !lancia; armi.redini.visible = inSella; X.scudo.visible = !inSella; X.arma.visible = false;
        bestia = (bestia || 0) + (resta - (bestia || 0)) * Math.min(1, dt * 9);
        /* in resta: la punta scende davanti al petto del nemico, ruotando attorno alla mano che la stringe */
        para += ((inSella ? su : 0) - para) * Math.min(1, dt * 12); const giu = -.2 * bestia + s.pitch * -.5 * bestia + para * .2, mano = [.22, -.36, -.62];
        armi.lancia.rotation.set(giu, lato * (.4 + .6 * bestia) + .05 * bestia + para * .5, para * .1); /* in sella si para con la destra: l’arma di traverso, la sinistra non lascia le redini */
        armi.lancia.position.set(-.02 * bestia, mano[1] - (mano[1] * Math.cos(giu) - mano[2] * Math.sin(giu)) - .07 * bestia - affondo * .1, mano[2] - (mano[1] * Math.sin(giu) + mano[2] * Math.cos(giu)) - affondo);
        armi.spada.position.set(-affondo * .5, -affondo * .2, -affondo * .5); armi.spada.rotation.set(-affondo * 2.2, affondo * .9, affondo * 1.6 + para * .8);
      } else { X.arma.visible = true; }
      X.arma.position.set(.28 + onda.x, -.24 + affondo * .25 + onda.y, -.5 - affondo); X.arma.rotation.set(.25 - affondo, .12, onda.r);
      X.scudo.position.set(-.46 + su * .34 + onda.x * q, -.46 + su * .32 + onda.y * q, -.68 + su * .1); X.scudo.rotation.y = .5 - su * .5;
      aggiornaHud(t);
    }
    if (t - scritto > 250) { scritto = t; aggiornaPannello(); const n = campo.conta(); X.suoni.sottofondo(fermo || campo.esito || campo.fase === 'marcia' || campo.fase === 'rotta' && sped ? 0 : n.loro.fante + n.loro.balestriere + n.loro.cavaliere); }
    if (campo.esito && !consegnato && !fermo && t - (chiuso || (chiuso = t)) > 2500) { consegnato = true; X.finita(campo.esito.vinta, campo.esito.perche); }
  }

  function chiudi() { if (destriero) destriero.togli(); if (armi) { for (const g of Object.values(armi)) g.removeFromParent(); armi = null; X.scudo.visible = X.arma.visible = true; } if (addobbo) addobbo.togli(); figure.forEach(f => f.togli()); figure.clear(); scena.remove(gruppo); gruppo.traverse(o => { if (o.isMesh && o.parent === gruppo) o.geometry.dispose(); }); pannello.remove(); hud.classList.remove('campo'); dardi.count = 0; }
  aggiornaPannello();
  return { ciclo, occhi, tasto, colpisci, chiudi, campo, ordina, get esito() { return campo.esito; } };
};
})();
