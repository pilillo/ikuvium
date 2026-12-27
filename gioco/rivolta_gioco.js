/* La rivolta del 1380 in prima persona: figure, comandi, schermo. Due giornate: 'aprile' (regole in rivolta.js) e 'maggio' (regole in maggio.js).
   window.rivoltaGioco.gioca(parte, fine, giornata) la apre; fine('bene' | 'male', conti) quando la giornata è finita, fine(null) se si lascia.
   Non si riprova e non si perde: come finisce la città è già scritto, e la storia va avanti. Usa gli stili a schermo di assedio_vista.js (as-...). */
(function () {
'use strict';
const COLORI = [{ scudo: '#8e2f22' }, { scudo: '#2f4a7a', veste: '#aab4cc' }];
const carica = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const c = document.createElement('script'); c.src = src; c.onload = ok; c.onerror = () => no(new Error('manca ' + src)); document.head.append(c); });
const nuovo = h => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstChild; document.body.append(e); return e; };
const PARTI = {
  popolo: { inizio: 'La guarnigione ha sbarrato via dei Consoli con assi e botti. Smontatela, e su fino al palazzo.',
    bene: 'La guarnigione ha ceduto e tu sei ancora in piedi. Stasera il palazzo è del popolo.', male: 'Ti hanno portato via a braccia. La via è stata presa lo stesso, e il palazzo è del popolo.' },
  vescovo: { inizio: 'Tieni la barricata con i tuoi. Se la via cede, corri al palazzo.',
    bene: 'La via è perduta, ma sei arrivato al palazzo con i tuoi. Stasera comanda il popolo.', male: 'Sei rimasto a terra nella via, tra gente che ti conosce. Stasera comanda il popolo.', preso: 'Al palazzo non sei arrivato: ti hanno preso le armi e lasciato andare. Stasera comanda il popolo.' } };
const MAGGIO = {
  popolo: { inizio: 'Il vescovo rientra con i cavalieri, e chi ieri comandava oggi scappa. Sei dei tuoi sono nascosti lungo via dei Consoli. Portali nel vicolo che scende a via Galeotti: è troppo stretto per i cavalli.<br>Quando passano i cavalieri, <b>fermo contro il muro</b>: chi corre in mezzo alla via lo vedono.',
    male: 'Un cavaliere ti ha buttato a terra. Ti ha raccolto Vanna, a buio.', preso: 'I fanti ti hanno chiuso nel vicolo. Ti hanno tolto le armi, e tenuto dentro una notte.' },
  vescovo: { inizio: 'Sei rientrato con il vescovo. Ma i mercenari venuti da Rimini sfondano le porte e prendono quello che trovano, e nessuno li ferma. Quattro case, e non basti per tutte insieme.<br>Qualcuno obbedisce a un ordine. Qualcun altro no.',
    male: 'Ti hanno steso quelli della tua parte. Ti ha raccolto Vanna, a buio.' } };
const NUMERI = ['nessuno', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei'];
function esitoMaggio(parte, R) { const e = R.esito, T = MAGGIO[parte], n = R.conti.salvi, k = R.conti.case;
  const conto = parte === 'popolo' ? n === 0 ? 'Nel vicolo non è arrivato nessuno.' : n === 1 ? 'Uno solo dei tuoi è arrivato in salvo.' : n === 6 ? 'I tuoi sono in salvo tutti e sei.' : `Dei tuoi, ${NUMERI[n]} su sei sono in salvo.` : k === 0 ? 'Le porte sono state sfondate tutte.' : k === 1 ? 'Una porta sola ha tenuto.' : k === 4 ? 'Le quattro porte hanno tenuto.' : `${k === 2 ? 'Due' : 'Tre'} porte su quattro hanno tenuto.`;
  return (e.preso ? T.preso + ' ' : e.bene ? parte === 'popolo' ? 'Sei fuori. ' : '' : T.male + ' ') + conto + ' Il governo del popolo è finito.'; }
const COMANDI_MAGGIO = '<b>W A S D</b> muoviti · <b>Maiusc</b> corri · <b>mouse</b> o <b>frecce ← →</b> per girarti<br><b>clic</b> o <b>J</b> colpisci · <b>clic destro</b>, <b>K</b> o spazio para<br><b>F</b> ';
const COMANDI = '<b>W A S D</b> muoviti · <b>Maiusc</b> corri · <b>mouse</b> o <b>frecce ← →</b> per girarti<br><b>clic</b> o <b>J</b> colpisci · <b>clic destro</b>, <b>K</b> o spazio para<br><b>F</b> tieni premuto alla barricata · <b>Esc</b> pausa';
let attivo = null;

async function gioca(parte, fine, giornata = 'aprile') {
  if (attivo) return; attivo = { tempi: [] }; const t0 = performance.now(), segna = n => attivo.tempi.push([n, Math.round(performance.now() - t0)]); const C = window.citta, T3 = window.THREE, maggio = giornata === 'maggio', testi = (maggio ? MAGGIO : PARTI)[parte], comandi = maggio ? COMANDI_MAGGIO + (parte === 'popolo' ? 'accanto a uno dei tuoi: ti segue' : 'tenuto premuto davanti ai mercenari: ordina di smettere') + ' · <b>Esc</b> pausa' : COMANDI;
  const attesa = nuovo('<div id="as-barra"><output></output></div>'); attesa.firstChild.textContent = maggio ? 'Cavalli alle porte…' : 'Le campane suonano a martello…'; document.body.classList.add('in-assedio');
  const pulizie = [() => attesa.remove(), () => document.body.classList.remove('in-assedio')];
  const disfa = () => { while (pulizie.length) { try { pulizie.pop()(); } catch (e) { console.error(e); } } attivo = null; };
  try {
  for (const f of ['gioco/armi.js', 'gioco/schiera.js', 'gioco/suoni.js', 'gioco/andatura.js', 'gioco/combattimento.js', 'gioco/strade.js', 'gioco/rivolta.js', ...maggio ? ['gioco/maggio.js'] : []]) await carica(f);
  const RV = window.Rivolta, LUOGO = RV.LUOGO, B0 = RV.lungo(LUOGO.via, LUOGO.barricata);
  window.ui.vaiAnno(LUOGO.anno); if (C.popolo) C.popolo.anno(null); pulizie.push(() => window.ui.vaiAnno(LUOGO.anno)); C.vai([B0.x, B0.y], 30, 130, .5, 0);
  segna('città');
  const figureDi = await window.creaSchiera(T3), quota = (x, y) => C.quota(x, y) - 500;
  segna('figure'); await new Promise(r => setTimeout(r, 30)); segna('respiro');
  const terreno = RV.terreno({ ostacolo: (x, y) => C.ostacolo(x, y), quota: (x, y) => C.quota(x, y) });
  const R = (maggio ? window.Maggio : RV).crea({ terreno, parte, seme: 1 + Date.now() % 99991 }), P = R.giocatore, B = R.barricata || null; if (maggio) C.vai([P.x, P.y], 30, 130, .5, 0); segna('regole'); pulizie.push(() => R.chiudi());
  const scena = new T3.Group(); C.scena.add(scena); const mat = c => new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear() }), mie = [];
  pulizie.push(() => { C.scena.remove(scena); mie.forEach(g => g.dispose()); });
  const LEGNO = mat('#6b4a2a'), LEGNO2 = mat('#7d5a36'), FERRO = mat('#5c5852'), PELLE = mat('#a9755a'), STOFFA = mat('#5a5f52'), SCURO = mat('#24160c');
  const pezzo = (g, geo, m, x, y, z) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); g.add(o); mie.push(geo); return o; };

  /* la barricata: botti, assi e due carretti di traverso. Si smonta un pezzo alla volta, e i pezzi restano a terra */
  const sbarra = [], lato = B && [B.capi[1].x - B.capi[0].x, B.capi[1].y - B.capi[0].y].map(v => v / B.largo); let caso_ = 7; const caso = (a, b) => a + (caso_ = caso_ * 16807 % 2147483647) / 2147483647 * (b - a);
  if (B) { const passo_ = .82, quanti = Math.floor(B.largo / passo_);
    const posa = (d, avanti, h, geo, m, giro = 0, alza = 0) => { const x = B.capi[0].x + lato[0] * d + B.u[0] * avanti, y = B.capi[0].y + lato[1] * d + B.u[1] * avanti, o = pezzo(scena, geo, m, x, quota(x, y) + h, -y); o.rotation.set(0, Math.atan2(lato[1], lato[0]) + giro, alza); o.castShadow = o.receiveShadow = true; sbarra.push({ o, h, base: quota(x, y), giu: 0, storto: caso(-1.2, 1.2), via: [B.u[0] * caso(.4, 1.6), B.u[1] * caso(.4, 1.6)] }); };
    for (let i = 0; i <= quanti; i++) { const d = i * B.largo / quanti; if (i % 3 === 1) posa(d, 0, .55, new T3.BoxGeometry(1.1, 1.1, .8), LEGNO2, caso(-.15, .15)); else { posa(d, caso(-.1, .1), .48, new T3.CylinderGeometry(.33, .33, .96, 14), LEGNO, caso(0, 3)); posa(d, caso(-.1, .1), .7, new T3.CylinderGeometry(.352, .352, .06, 14), FERRO); } }
    for (let i = 0; i < quanti; i++) posa((i + .5) * B.largo / quanti, caso(-.3, .3), 1.05 + caso(-.12, .2), new T3.BoxGeometry(caso(1.8, 2.6), .2, .07), i % 2 ? LEGNO : LEGNO2, caso(-.12, .12), caso(-.35, .35));
    for (let i = 0; i < quanti; i += 2) posa((i + .6) * B.largo / quanti, .55, .75, new T3.BoxGeometry(.11, 1.9, .11), LEGNO, 0, caso(-.6, .6)); }
  const ordineGiu = sbarra.map((_, i) => i).sort((a, b) => sbarra[b].h - sbarra[a].h);
  function mostraSbarra(dt) { if (!B) return; const giu = Math.round(B.tolta * sbarra.length); ordineGiu.forEach((i, k) => { const q = sbarra[i], m = k < giu ? 1 : 0; if (q.giu === m) return; q.giu = Math.max(0, Math.min(1, q.giu + Math.sign(m - q.giu) * dt * 2.2)); const f = q.giu; q.o.position.x += 0; q.o.position.y = q.base + q.h * (1 - f) + .12 * f + Math.sin(f * Math.PI) * .3;
      const x = q.x0 === undefined ? (q.x0 = q.o.position.x) : q.x0, z = q.z0 === undefined ? (q.z0 = q.o.position.z) : q.z0; q.o.position.x = x + q.via[0] * f; q.o.position.z = z - q.via[1] * f; q.r0 = q.r0 || q.o.rotation.clone(); q.o.rotation.set(q.r0.x + f * 1.5, q.r0.y + q.storto * f, q.r0.z * (1 - f)); }); }

  /* 2 maggio: le porte prese a colpi */
  const porte = maggio ? R.case.map(c => { const g = new T3.Group(), q = quota(c.davanti.x, c.davanti.y), a = Math.atan2(c.davanti.x - c.porta.x, c.davanti.y - c.porta.y); g.position.set(c.porta.x, q, -c.porta.y); g.rotation.y = Math.PI - a; scena.add(g);
    for (const x of [-.42, 0, .42]) pezzo(g, new T3.BoxGeometry(.4, 2.05, .09), x ? LEGNO : LEGNO2, x, 1.02, 0); for (const y of [.5, 1.55]) pezzo(g, new T3.BoxGeometry(1.24, .1, .13), FERRO, 0, y, 0); return { c, g, scossa: 0, giu: 0 }; }) : [];
  function mostraPorte(dt) { for (const p of porte) { p.scossa = Math.max(0, p.scossa - dt * 5); if (p.c.esito === 'persa') p.giu = Math.min(1, p.giu + dt * 1.8); p.g.rotation.order = 'YXZ'; p.g.rotation.x = -p.giu * p.giu * 1.5 + Math.sin(p.scossa * 9) * .05 * p.scossa; } }

  /* quello che si vede di sé */
  const mani = new T3.Group(), arma = new T3.Group(), scudo = new T3.Group(); scena.add(mani); mani.add(arma, scudo); mani.visible = false;
  pezzo(arma, new T3.BoxGeometry(.035, .035, .62), LEGNO, 0, 0, -.18); pezzo(arma, new T3.BoxGeometry(.012, .09, .22), FERRO, 0, .035, -.58); pezzo(arma, new T3.BoxGeometry(.07, .07, .1), PELLE, 0, 0, .06); pezzo(arma, new T3.BoxGeometry(.11, .11, .34), STOFFA, .02, -.03, .28);
  { const disco = new T3.CylinderGeometry(.17, .17, .03, 14); disco.rotateX(Math.PI / 2); pezzo(scudo, disco, LEGNO, 0, 0, 0); pezzo(scudo, new T3.SphereGeometry(.06, 10, 8), FERRO, 0, 0, -.03); }
  window.QUALITA.carica('prima_persona').then(async d => { if (!d) return; const b = atob(d.gz || d.glb), z = Uint8Array.from(b, c => c.charCodeAt(0)), dati = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer;
    const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(dati, '', ok, no)); [[arma, 'arma'], [scudo, 'scudo']].forEach(([dove, n]) => { const q = g.scene.getObjectByName(n); if (q) { dove.clear(); dove.add(q); } }); mani.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); }).catch(e => console.error('mani: ' + e.message));

  const dardi = new T3.InstancedMesh(new T3.BoxGeometry(.04, .04, .6), SCURO, 60); mie.push(dardi.geometry); dardi.frustumCulled = false; dardi.count = 0; scena.add(dardi);
  const suoni = window.Suoni.crea(); suoni.sblocca(); let muto = false; pulizie.push(() => { suoni.sottofondo(0); suoni.chiudi ? suoni.chiudi() : suoni.muto(true); });
  const tela = document.getElementById('tela');
  const hud = nuovo('<div id="as-gioco" hidden><div id="as-obiettivo"></div><canvas id="as-carta" width="360" height="360" aria-label="Mappa, nord in alto"></canvas><div id="as-mirino"></div><div id="as-minaccia"></div><div id="as-aiuto"></div><div id="as-stato"></div><div id="as-botta"></div></div>');
  const menu = nuovo('<div id="as-menu" hidden><div><h2></h2><p></p><button data-m="gioca"></button><button data-m="senso"></button><button data-m="audio">Suoni: sì</button><button data-m="esci" data-uscita>Menu principale</button></div></div>');
  pulizie.push(() => hud.remove(), () => menu.remove());

  /* ---------- comandi ---------- */
  const SENSO = { lenta: .0016, normale: .0026, veloce: .004 }, scelta = v => { try { if (v) localStorage.setItem('ikuvium.assedio.senso', v); return localStorage.getItem('ikuvium.assedio.senso') || 'normale'; } catch (e) { return v || 'normale'; } };
  let senso = scelta(); if (!SENSO[senso]) senso = 'normale';
  let vivo = true, pausa = true, finita = false, yaw = P.verso, pitch = -.05, colpo = 0, ferite = 0, chiesto = 0, avviso = '', finoA = 0, ero = false, trascina = null; const premuti = new Set();
  const di = (t, s = 2) => { avviso = t; finoA = performance.now() + s * 1000; };
  const sciogli = () => { if (document.pointerLockElement) document.exitPointerLock(); };
  const riparo = window.Riparo.crea(menu);
  function apriMenu(titolo, testo, bottone, ultimo) { riparo.apri(); pausa = true; premuti.clear(); sciogli(); menu.querySelector('h2').textContent = titolo; menu.querySelector('p').innerHTML = testo; menu.querySelector('[data-m=gioca]').textContent = bottone; menu.querySelector('[data-m=senso]').textContent = 'Mouse: ' + senso; for (const k of ['senso', 'audio', 'esci']) menu.querySelector(`[data-m=${k}]`).hidden = !!ultimo; menu.hidden = false; menu.querySelector('[data-m=gioca]').focus(); /* si preme anche con Invio */ }
  const blocca = () => window.Riparo.cattura(tela, () => vivo && !pausa);
  const riprendi = () => { pausa = false; menu.hidden = true; hud.hidden = false; mani.visible = true; suoni.sblocca(); blocca(); };
  const esito = () => R.esito && (R.esito.bene || R.esito.preso && !maggio ? 'bene' : 'male'); /* chi è disarmato torna sulle sue gambe */
  function chiudi(come) { if (!vivo) return; vivo = false; sciogli(); disfa(); C.tocca(); fine && fine(come, come && R.conti ? { ...R.conti } : null); }
  menu.onclick = e => { const m = e.target.dataset.m; if (m === 'gioca') finita ? chiudi(esito()) : riprendi(); if (m === 'senso') { senso = scelta(senso === 'lenta' ? 'normale' : senso === 'normale' ? 'veloce' : 'lenta'); e.target.textContent = 'Mouse: ' + senso; } if (m === 'audio') { muto = !muto; suoni.muto(muto); e.target.textContent = 'Suoni: ' + (muto ? 'no' : 'sì'); } if (m === 'esci') chiudi(null); };
  const punto = new T3.Vector3(); let camera = null;
  function suona(nome, u) { if (!camera) return; punto.set(u.x, (u.z || 0) + 1.2, -u.y); const d = punto.distanceTo(camera.position); if (d > 70) return; punto.applyMatrix4(camera.matrixWorldInverse); suoni.evento(nome, d, punto.x / (Math.abs(punto.x) + Math.abs(punto.z) || 1)); }
  function colpisci() { if (R.riposo > 0) { chiesto = performance.now() + 500; return; } chiesto = 0; const b = R.aTiro(); if (b) yaw = Math.atan2(b.x - P.x, b.y - P.y); P.verso = yaw; const r = R.colpisci(); if (!r) return; colpo = .28; suona(r === 'parato' ? 'parata' : r === 'a vuoto' ? 'affondo' : 'colpito', P); if (r === 'abbattuto') di('Abbattuto', 1); if (r === 'parato') di('Parato', 1); }
  const ferma = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const tasto = e => { const giu = e.type === 'keydown'; if (e.target.closest && e.target.closest('#as-menu') && /Enter|Space|Tab/.test(e.code)) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { ferma(e); if (giu && !e.repeat && !finita) pausa ? riprendi() : apriMenu('Pausa', comandi, 'Riprendi'); return; }
    if (!/^(Key[WASDFJKMC]|Arrow|Shift|Space|Digit)/.test(e.code)) return; ferma(e); if (pausa) return; giu ? premuti.add(e.code) : premuti.delete(e.code); if (giu && !e.repeat && e.code === 'KeyJ') colpisci(); };
  const topo = e => { if (pausa || e.target.closest('#as-menu')) return;
    if (e.type === 'pointerdown') { ferma(e); if (!document.pointerLockElement && e.pointerType === 'mouse') blocca(); trascina = { x: e.clientX, y: e.clientY }; if (e.button === 2) premuti.add('destro'); else colpisci(); }
    else if (e.type === 'pointerup') { premuti.delete('destro'); trascina = null; }
    else { const l = document.pointerLockElement === tela, dx = l ? e.movementX : trascina ? e.clientX - trascina.x : 0, dy = l ? e.movementY : trascina ? e.clientY - trascina.y : 0; yaw += dx * SENSO[senso]; pitch = Math.max(-1.2, Math.min(1, pitch - dy * SENSO[senso])); if (trascina) trascina = { x: e.clientX, y: e.clientY }; ferma(e); } };
  const niente = e => { if (!pausa) ferma(e); }, lascia = () => { if (!menu.hidden && document.pointerLockElement) return sciogli(); /* la cattura può arrivare quando il riquadro è già aperto */ if (!pausa && !document.pointerLockElement && ero) apriMenu('Pausa', comandi, 'Riprendi'); ero = !!document.pointerLockElement; };
  const ASCOLTI = [['keydown', tasto], ['keyup', tasto], ['pointerdown', topo], ['pointermove', topo], ['pointerup', topo], ['contextmenu', niente], ['wheel', niente]];
  ASCOLTI.forEach(([k, f]) => addEventListener(k, f, { capture: true, passive: false })); document.addEventListener('pointerlockchange', lascia);
  pulizie.push(() => { ASCOLTI.forEach(([k, f]) => removeEventListener(k, f, { capture: true })); document.removeEventListener('pointerlockchange', lascia); });

  /* ---------- occhi ---------- */
  const andatura = window.Andatura.crea(), primaRender = C.scena.onBeforeRender; let ripristina = null, abbassa = 0;
  C.scena.onBeforeRender = (r, s, c) => { if (!vivo || c !== C.camera) return primaRender && primaRender.call(C.scena, r, s, c); camera = c;
    if (!ripristina) { const v = [c.fov, c.near, c.rotation.order]; ripristina = () => { [c.fov, c.near, c.rotation.order] = v; c.updateProjectionMatrix(); }; }
    c.fov = 68; c.near = .12; c.updateProjectionMatrix(); c.rotation.order = 'YXZ'; c.position.set(P.x, quota(P.x, P.y) + 1.68 - abbassa + andatura.ora.occhi, -P.y); c.rotation.set(pitch, -yaw, abbassa * .5); c.updateMatrixWorld(); };
  pulizie.push(() => { C.scena.onBeforeRender = primaRender; if (ripristina) ripristina(); });

  function muovi(dt) { yaw += (premuti.has('ArrowRight') - premuti.has('ArrowLeft')) * 2.4 * dt; P.verso = yaw; P.guardia = premuti.has('destro') || premuti.has('Space') || premuti.has('KeyK'); R.lavora = premuti.has('KeyF'); if (P.stato === 'caduto') return;
    const av = (premuti.has('KeyW') || premuti.has('ArrowUp')) - (premuti.has('KeyS') || premuti.has('ArrowDown')), la = premuti.has('KeyD') - premuti.has('KeyA'); if (!av && !la || R.lavora && B && R.allaBarricata()) return;
    const v = (premuti.has('ShiftLeft') || premuti.has('ShiftRight') ? 4.4 : 2.9) * (P.guardia ? .5 : 1) * dt / Math.hypot(av, la); R.muovi((Math.sin(yaw) * av + Math.cos(yaw) * la) * v, (Math.cos(yaw) * av - Math.sin(yaw) * la) * v); }

  const carta = hud.querySelector('#as-carta').getContext('2d'), case_ = C.carta().case.concat(C.carta().monumenti); let mappato = 0;
  function disegnaCarta() { const R_ = 48, k = 170 / R_, X = x => 180 + (x - P.x) * k, Y = y => 180 - (y - P.y) * k, g = carta; g.clearRect(0, 0, 360, 360); g.save(); g.beginPath(); g.arc(180, 180, 176, 0, 7); g.fillStyle = '#4a4338e6'; g.fill(); g.clip();
    g.fillStyle = '#1a2440'; for (const p of case_) { if (Math.abs(p[0][0] - P.x) > 110 || Math.abs(p[0][1] - P.y) > 110) continue; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); g.fill(); }
    const segno = (p, c, raggio, bordo) => { const a = Math.atan2(X(p.x) - 180, Y(p.y) - 180), d = Math.min(bordo ? 158 : 1e9, Math.hypot(X(p.x) - 180, Y(p.y) - 180)); g.fillStyle = c; g.beginPath(); g.arc(180 + Math.sin(a) * d, 180 + Math.cos(a) * d, raggio, 0, 7); g.fill(); };
    if (maggio) { if (R.mio) { for (const c of R.case) if (c.viva && !c.esito) segno(c.porta, '#ffb347', 11, true); } else if (R.fase === 'fuga') segno(R.uscita(), '#ffd66b', 11, true); else { for (const u of R.gente) if (u.cosa === 'nascosto') segno(u, '#fff2a8', 7, true); segno(R.IMBOCCO, '#ffd66b', 11, true); } }
    if (B && B.su) { g.strokeStyle = '#ffb347'; g.lineWidth = 7; g.beginPath(); g.moveTo(X(B.capi[0].x), Y(B.capi[0].y)); g.lineTo(X(B.capi[1].x), Y(B.capi[1].y)); g.stroke(); }
    for (const u of R.uomini) if (u !== P && u.stato !== 'caduto' && u.cosa !== 'nascosto') { g.fillStyle = u.lato === R.mio ? '#8fd07a' : '#ff5a4a'; g.beginPath(); g.arc(X(u.x), Y(u.y), u.montato ? 8 : 5.5, 0, 7); g.fill(); }
    if (R.fase === 'crollo' && R.mio) { const u = LUOGO.uscite[1], a = Math.atan2(X(u.x) - 180, Y(u.y) - 180), d = Math.min(158, Math.hypot(X(u.x) - 180, Y(u.y) - 180)); g.fillStyle = '#ffd66b'; g.beginPath(); g.arc(180 + Math.sin(a) * d, 180 + Math.cos(a) * d, 11, 0, 7); g.fill(); }
    g.translate(180, 180); g.rotate(yaw); g.fillStyle = '#7fd4ff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.fill(); g.stroke(); g.restore(); g.fillStyle = '#fff'; g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.fillText('N', 180, 34); }
  const NOTIZIE = { caduta: ['La barricata è a terra! Su, al palazzo!', 'La barricata è caduta! Indietro, verso il palazzo!'], popolo: ['Arriva altra gente da San Martino', 'Ne arrivano altri da San Martino'], guardia: ['Escono altri soldati dal palazzo', 'Rinforzi dal palazzo'], crollo: ['La guarnigione cede!', 'È finita: corri al palazzo!'] };
  const DICE = { cavalieri: ['Cavalli in fondo alla via! Contro il muro, e fermi', null], segue: ['Ti segue'], troppi: ['Tre alla volta: portali prima nel vicolo'], salvo: ['È in salvo: resta qui nascosto. Torna a prendere gli altri'], preso: ['Ne hanno preso uno'], fanti: ['Arrivano i fanti! Giù per il vicolo'], lite: [null, 'Non obbediscono: mettono mano alle armi'], casa: [null, 'La porta ha tenuto'], sfondata: [null, 'Una porta ha ceduto'], altra: [null, 'Gridano più avanti: un’altra casa'] };
  const nemico = u => u.lato !== R.mio && u.stato !== 'caduto' && u.stato !== 'fugge' && !(maggio && R.mio && u.giocatore); /* chi sta alle porte non è un nemico finché non si volta */
  function obiettivoMaggio(e) { if (e) return 'Il vescovo è tornato'; const m = p => Math.round(Math.hypot(P.x - p.x, P.y - p.y));
    if (R.mio) { const c = R.aperta(); return c ? `${c.lite ? 'Difenditi, e tieni la porta' : 'Ferma chi sfonda la porta'} · regge al ${Math.ceil(c.regge * 100)}% · ${m(c.porta)} m` : 'Ascolta: dove picchiano?'; }
    if (R.fase === 'fuga') return `Giù per il vicolo, fino a via Galeotti · ${Math.max(0, Math.ceil(R.resta()))} secondi · ${m(R.uscita())} m`;
    return `${R.seguono() ? `Portali nel vicolo · ${m(R.IMBOCCO)} m` : 'Trova i tuoi, lungo la via'} · in salvo ${R.conti.salvi} su 6 · ${Math.max(0, Math.ceil(R.resta()))} secondi`; }
  function aiutoMaggio(tiro) { if (R.mio) { const c = R.aperta(), presso = c && !c.lite && c.ferma && Math.hypot(P.x - c.davanti.x, P.y - c.davanti.y) < 3.2; return tiro ? 'Clic o J: colpisci' : presso ? R.lavora ? `«Basta! Ordine del vescovo!» · ${Math.round(c.parola * 100)}%` : 'Tieni premuto F: ordina di smettere' : ''; }
    if (tiro) return 'Clic o J: colpisci'; if (R.fase === 'raccolta' && R.accanto()) return R.seguono() < 3 ? 'F: vieni con me' : 'Tre alla volta: portali prima nel vicolo'; return R.quasi() && R.fase === 'raccolta' ? P.alMuro ? 'Contro il muro: non ti vedono. Resta fermo' : 'I cavalieri! Contro il muro, e fermo' : ''; }
  const vociMaggio = q => { const testo = (DICE[q] || [])[R.mio]; if (testo) di(testo, q === 'cavalieri' || q === 'fanti' ? 4 : 2.5); if (q === 'fanti' || q === 'altra') suoni.evento('corno', 14, 0); if (q === 'cavalieri' && !R.mio) suoni.evento('corno', 60, 0); if (q === 'preso') suoni.evento('grido', 12, 0);
    if (q === 'colpo' || q === 'sfondata') { const vicine = porte.filter(p => q === 'sfondata' ? p.c.esito === 'persa' && !p.giu : p.c.viva && !p.c.esito && !p.c.lite).sort((a, b) => Math.hypot(a.c.porta.x - P.x, a.c.porta.y - P.y) - Math.hypot(b.c.porta.x - P.x, b.c.porta.y - P.y))[0]; if (vicine) { vicine.scossa = 1; suona('impatto', vicine.c.porta); } } };
  /* gli zoccoli: una falcata per cavaliere, sfalsate */
  let falcata = 0; const zoccoli = t => { if (!maggio || t < falcata || !R.cavalieri.length || !camera) return; falcata = t + 430 / Math.min(3, R.cavalieri.length); const c = R.cavalieri[Math.floor(Math.random() * R.cavalieri.length)], d = Math.hypot(c.x - P.x, c.y - P.y); if (d > 110) return; const a = Math.atan2(c.x - P.x, c.y - P.y) - yaw; suoni.evento('galoppo', d * .6, Math.sin(a)); };
  /* la musica stringe con il nemico più vicino, e quando si sentono i cavalli */
  window.ambiente && (window.ambiente.battaglia = () => { if (pausa || R.esito) return .12; let d = 60; for (const u of R.uomini) if (nemico(u)) d = Math.min(d, Math.hypot(u.x - P.x, u.y - P.y) * (u.montato ? .6 : 1)); return Math.max(maggio && !R.mio && R.quasi() ? .45 : .2, Math.min(1, 1.1 - d / 40)); });
  pulizie.push(() => { if (window.ambiente) window.ambiente.battaglia = null; });
  function aggiornaHud(t) { const $ = id => hud.querySelector(id), e = R.esito, io = R.mio;
    $('#as-obiettivo').textContent = maggio ? obiettivoMaggio(e) : e ? 'La via è del popolo' : R.fase === 'barricata' ? io ? `Tieni la barricata · regge al ${Math.round(100 - B.tolta * 100)}%` : `Smonta la barricata · ${Math.round(B.tolta * 100)}%` : R.fase === 'via' ? io ? 'Ferma chi sale verso il palazzo' : 'Su per la via, fino al palazzo' : io ? `Corri al palazzo · ${Math.max(0, Math.ceil(R.resta()))} secondi · ${Math.round(Math.hypot(P.x - LUOGO.uscite[1].x, P.y - LUOGO.uscite[1].y))} m` : 'La guarnigione fugge';
    const tiro = P.stato !== 'caduto' && R.aTiro(); $('#as-mirino').classList.toggle('si', !!tiro);
    $('#as-aiuto').textContent = e && !e.bene && !e.preso ? 'Sei a terra' : t < finoA ? avviso : maggio ? aiutoMaggio(tiro) : R.lavora && R.allaBarricata() ? (io ? 'Rinforzi la barricata…' : 'Smonti la barricata…') : tiro ? 'Clic o J: colpisci' : R.allaBarricata() ? `Tieni premuto F per ${io ? 'rinforzarla' : 'smontarla'}` : '';
    let presso = null, md = maggio && !io ? 45 : 8; for (const u of R.uomini) if (nemico(u)) { const d = Math.hypot(u.x - P.x, u.y - P.y); if ((u.montato || d < 8) && d < md && terreno.vede(P, u)) { md = d; presso = u; } }
    let g = 0; if (presso) { const a = Math.atan2(presso.x - P.x, presso.y - P.y) - yaw; g = Math.atan2(Math.sin(a), Math.cos(a)); }
    const chi = presso && presso.montato ? 'cavalieri' : 'nemico', m = $('#as-minaccia'); m.textContent = Math.abs(g) < .8 ? '' : Math.abs(g) > 2.4 ? `▼ ${chi} alle spalle` : g < 0 ? '◀ ' + chi : chi + ' ▶'; m.className = Math.abs(g) > 2.4 ? 'dietro' : g < 0 ? 'sx' : 'dx';
    const s = Math.max(0, Math.ceil(P.salute)); $('#as-stato').innerHTML = `<span>Salute ${'◆'.repeat(s)}${'◇'.repeat(RV.SALUTE - s)}</span>${P.guardia ? '<span>In guardia</span>' : ''}`;
    if (t - mappato > 150) { mappato = t; disegnaCarta(); } }

  /* ---------- ciclo ---------- */
  const PANNI = ['#7a5a3a', '#5f6b52', '#8a6d5a', '#6b4a4a', '#54607a', '#8d7f63'], VESTI = u => u.colori || (u.gruppo === 'civile' ? { veste: PANNI[u.id % 6] } : u.montato ? { scudo: '#5a5a52', veste: '#8d8a78' } : COLORI[u.lato]);
  const figure = new Map(), mosse = new Map(), caduti = new Map(), SUONO = { attacca: 'affondo', para: 'parata', colpito: 'colpito', caduto: 'caduta', tiro: 'tiro', ricarica: 'ricarica', fugge: 'fuga' }, mira = new T3.Vector3(), mx = new T3.Matrix4(), SU = new T3.Vector3(0, 1, 0);
  pulizie.push(() => figure.forEach(f => f.togli()));
  let prima = performance.now(), resto = 0, portato = [B0.x, B0.y], letto = 0, lavoro = 0, chiuso = 0, sotto = 0;
  function ciclo(t) {
    if (!vivo) return; requestAnimationFrame(ciclo); const dt = pausa ? 0 : Math.min(Math.max(0, (t - prima) / 1000), .1); prima = t;
    if (dt) { muovi(dt); if (chiesto > t && R.riposo <= 0) colpisci(); resto += dt; while (resto >= 1 / 60) { R.passo(1 / 60); resto -= 1 / 60; } }
    if (maggio) for (const [id, f] of figure) if (id >= 1000 && f && !R.cavalieri.some(c => c.id === id)) { f.togli(); figure.delete(id); mosse.delete(id); }
    for (const u of R.uomini) { u.z = quota(u.x, u.y); if (u === P) continue; let f = figure.get(u.id);
      if (f === null) continue; if (!f) { f = figureDi.nuovo({ ...maggio ? VESTI(u) : COLORI[u.lato], tipo: u.tipo }); if (u.gruppo === 'civile') f.gruppo.traverse(o => { if (o.name === 'forcone' || o.name === 'pietra') o.visible = false; }); figure.set(u.id, f); scena.add(f.gruppo); mosse.set(u.id, u.mossa); }
      /* chi è a terra da un po' e lontano non si disegna più */
      if (u.stato === 'caduto') { if (!caduti.has(u.id)) caduti.set(u.id, t); else if (t - caduti.get(u.id) > 25000 && Math.hypot(u.x - P.x, u.y - P.y) > 28) { f.togli(); figure.set(u.id, null); pulizie.push(() => {}); continue; } }
      if (dt || !f.vista) { f.vista = true; f.mostra(u, dt); }
      if (mosse.get(u.id) !== u.mossa) { mosse.set(u.id, u.mossa); if (SUONO[u.stato]) suona(SUONO[u.stato], u); if (u.stato === 'caduto' && Math.random() < .4) suona('grido', u); } }
    let n = 0; for (const q of R.dardi) { if (n >= 60) break; const k = q.t / q.volo, z0 = quota(q.x0, q.y0) + 1.3, z1 = quota(q.x1, q.y1) + 1.1; punto.set(q.x0 + (q.x1 - q.x0) * k, z0 + (z1 - z0) * k + Math.sin(k * Math.PI) * .4, -(q.y0 + (q.y1 - q.y0) * k)); mira.set(q.x1 - q.x0, z1 - z0, q.y0 - q.y1).add(punto); mx.lookAt(mira, punto, SU).setPosition(punto); dardi.setMatrixAt(n++, mx); } dardi.count = n; dardi.instanceMatrix.needsUpdate = true;
    mostraSbarra(dt); mostraPorte(dt); zoccoli(t); while (letto < R.notizie.length) { const q = R.notizie[letto++]; if (maggio) { vociMaggio(q); continue; } di(NOTIZIE[q][R.mio], 4); if (q !== 'popolo') suoni.evento('corno', 14, 0); }
    if (B && R.lavora && R.allaBarricata() && t - lavoro > 620 && dt) { lavoro = t; colpo = .28; suona('impatto', P); }
    if ((P.colpi || 0) !== ferite) { ferite = P.colpi; const b = hud.querySelector('#as-botta'); b.classList.remove('si'); void b.offsetWidth; b.classList.add('si'); suona('colpito', P); }
    /* la città tiene i dettagli attorno a chi gioca */
    if (Math.hypot(P.x - portato[0], P.y - portato[1]) > 22) { portato = [P.x, P.y]; C.vai(portato, 30, 130, .5, 0); }
    abbassa = Math.max(0, Math.min(1.25, abbassa + (P.stato === 'caduto' ? 2.6 : -4) * dt)); colpo = Math.max(0, colpo - dt); const affondo = Math.sin(colpo / .28 * Math.PI) * .35, su = P.guardia ? 1 : 0, onda = andatura.passo(dt, P.x, P.y), q = su ? .3 : 1; /* il passo: in guardia lo scudo sta più fermo */
    mani.position.set(P.x, quota(P.x, P.y) + 1.68 + onda.occhi, -P.y); mani.rotation.order = 'YXZ'; mani.rotation.set(pitch, -yaw, 0); mani.visible = !menu.hidden ? mani.visible : P.stato !== 'caduto';
    arma.position.set(.28 + onda.x, -.24 + affondo * .25 + onda.y, -.5 - affondo); arma.rotation.set(.25 - affondo, .12, onda.r); scudo.position.set(-.46 + su * .34 + onda.x * q, -.46 + su * .32 + onda.y * q, -.68 + su * .1); scudo.rotation.y = .5 - su * .5;
    if (!pausa) aggiornaHud(t); if (t - sotto > 250) { sotto = t; const c = R.conta ? R.conta() : [8, R.cavalieri.length * 6]; suoni.sottofondo(pausa || R.esito ? 0 : c[0] + c[1]); }
    if (R.esito && !finita && !pausa && t - (chiuso || (chiuso = t)) > 2600) { finita = true; apriMenu(maggio ? '2 maggio 1380. Il vescovo è tornato' : '22 aprile 1380. Il popolo tiene il palazzo', maggio ? esitoMaggio(parte, R) : R.esito.bene ? testi.bene : R.esito.preso ? testi.preso : testi.male, 'Continua', true); }
    C.tocca();
  }
  attesa.hidden = true; apriMenu(maggio ? 'Dieci giorni dopo, 2 maggio 1380' : 'La rivolta, 22 aprile 1380', testi.inizio + '<br><br>' + comandi, 'Nella via'); requestAnimationFrame(ciclo);
  Object.assign(attivo, { R, arma, riprendi, chiudi, premi: (k, si) => si ? premuti.add(k) : premuti.delete(k), guarda: (a, b) => { yaw = a; if (b !== undefined) pitch = b; }, terreno, colpisci });
  } catch (e) { disfa(); throw e; }
}
window.rivoltaGioco = { gioca, get stato() { return attivo; } };
const prova = /^#rivolta-(maggio-)?(popolo|vescovo)$/.exec(location.hash); /* prove tecniche: si gioca fuori dalla storia */
if (prova) { const attesa = setInterval(() => { if (!window.citta || !window.ui || !window.modelliPronti) return; clearInterval(attesa); setTimeout(() => gioca(prova[2], () => { location.hash = ''; location.reload(); }, prova[1] ? 'maggio' : 'aprile').catch(e => console.error(e)), 500); }, 200); }
})();

/* dal menu «Spedizioni e battaglie»: l'assedio del 1151 e la sua sortita */
if (window.Spedizioni) for (const [id, voce, sortita] of [['mura', 'La difesa delle mura, 1151'], ['sortita', 'La sortita, 1151', true]]) window.Spedizioni.aggiungi(id, { voce, anno: 1151, apri: fine => window.assedio.entra(() => fine(), null, sortita) });
/* le due giornate della rivolta, ognuna dalle due parti (nella storia ci si arriva col capitolo della rocca) */
if (window.Spedizioni) for (const [id, voce, parte, giornata] of [
  ['rivolta_popolo', 'La rivolta, 22 aprile 1380: con il popolo', 'popolo'], ['rivolta_vescovo', 'La rivolta, 22 aprile 1380: con la guarnigione', 'vescovo'],
  ['maggio_popolo', 'Il 2 maggio 1380: con il popolo', 'popolo', 'maggio'], ['maggio_vescovo', 'Il 2 maggio 1380: con il vescovo', 'vescovo', 'maggio']])
  window.Spedizioni.aggiungi(id, { voce, anno: 1380, apri: fine => window.rivoltaGioco.gioca(parte, () => fine(), giornata) });
