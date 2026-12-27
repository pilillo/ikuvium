/* L'assedio dentro la città: è una prova della storia, la avvia il gioco (per le prove tecniche: index.html#assedio). Carica il resto solo quando serve.
   Due parti: le mura (qui) e, se tengono, la sortita al campo (assedio_sortita.js). La prova è superata solo vincendo la sortita.
   Usa della città soltanto citta.scena, quota, vai, tocca, porte e ui.vaiAnno: non ne modifica i file. */
(function () {
'use strict';
/* tratto del vicus da Porta Castello verso nord-est: la porta è documentata (porta occidentale del borgo del X secolo), il campo è libero davanti.
   "inizio" sono i metri di mura lasciati alla torre della porta. PORTA è la faccia dei battenti e il verso che guarda fuori. Metri del gioco */
const TRATTO = { anno: 1151, mura: 'vicus', inizio: 3, lungo: 70, alto: 7.5 };
const PORTA = { x: -354.6, y: 303.2, nx: -.975, ny: .222 };
const $ = (h, padre = document.body) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstChild; padre.append(e); return e; };
const carica = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const c = document.createElement('script'); c.src = src; c.onload = ok; c.onerror = () => no(new Error('manca ' + src)); document.head.append(c); });
let attivo = null;

/* la polilinea delle mura vicina al centro scelto, percorsa per lunghezza */
function tratto() {
  const T = TRATTO, pts = [];
  for (const t of window.DATI.mura) if (t.f === T.mura) for (let i = 0; i + 3 < t.p.length; i += 2) pts.push([[t.p[i] / 10, t.p[i + 1] / 10], [t.p[i + 2] / 10, t.p[i + 3] / 10]]);
  const L = [0]; for (const [a, b] of pts) L.push(L[L.length - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  const s0 = T.inizio; /* la polilinea parte dalla porta */
  const punto = s => { const q = Math.max(0, Math.min(L[L.length - 1], s0 + s)); let i = 0; while (i < pts.length - 1 && L[i + 1] < q) i++; const [a, b] = pts[i], l = L[i + 1] - L[i] || 1, k = (q - L[i]) / l;
    let nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (nx * -.45 + ny * .89 < 0) { nx = -nx; ny = -ny; } /* verso fuori */
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, nx, ny }; };
  return { lungo: T.lungo, alto: T.alto, punto, quota: (x, y) => window.citta.quota(x, y) - 500 };
}

/* fine(vinta): se c'è, l'assedio è la prova della storia e alla chiusura dice com'è andata.
   sped: invece delle mura, una spedizione a un castello (spedizione.js): si va diritti al campo */
async function entra(fine, sped, daSortita) { /* daSortita: si salta la difesa e si esce subito, con i due terzi dei difensori */
  if (attivo) return; attivo = { in_avvio: true }; let vinta = false;
  const C = window.citta, T3 = window.THREE;
  const scritta = $('<div id="as-barra"><output>Si prepara la difesa…</output></div>');
  document.body.classList.add('in-assedio');
  for (const f of ['gioco/armi.js', 'gioco/assedio.js', 'gioco/schiera.js', 'gioco/suoni.js', 'gioco/combattimento.js', 'gioco/assedio_campo.js', 'gioco/assedio_sortita.js', ...(sped ? ['gioco/spedizione_campo.js', 'gioco/cavallo_campo.js'] : [])]) await carica(f);
  let S = null, usciti = null; /* la sortita, e chi è rimasto in piedi per farla */
  window.ui.vaiAnno(sped ? sped.anno : TRATTO.anno); C.vola && C.vola();
  const spedizione = sped && sped.prepara(C);
  const schiera = await window.creaSchiera(T3), muro = tratto(), scena = new T3.Group(); C.scena.add(scena);
  const mat = c => new T3.MeshLambertMaterial({ color: new T3.Color(c).convertSRGBToLinear() });
  const LEGNO = mat('#6b4a2a'), TELA = mat('#b9ab88'), PIETRA = mat('#8d867a'), SCURO = mat('#24160c');
  const mondo = (s, d, h = 0) => { const p = muro.punto(s), x = p.x + p.nx * d, y = p.y + p.ny * d; return new T3.Vector3(x, muro.quota(x, y) + h, -y); };

  /* l'accampamento nel piano: le stesse tende, nello stesso posto, del campo che poi si attacca con la sortita */
  const tendopoli = new T3.Group(); scena.add(tendopoli);
  { const t = window.Campo.tende(PORTA, window.Campo.POSTO); window.Accampamento(T3, tendopoli, { tende: t, avanti: t.avanti, lato: t.lato }, (x, y) => muro.quota(x, y), true); }

  /* scale */
  function fareScala(lunga) { const g = new T3.Group(), m = new T3.BoxGeometry(.09, lunga, .09), p = new T3.BoxGeometry(.7, .06, .06);
    for (const x of [-.35, .35]) { const o = new T3.Mesh(m, LEGNO); o.position.set(x, lunga / 2, 0); g.add(o); } for (let y = .35; y < lunga; y += .42) { const o = new T3.Mesh(p, LEGNO); o.position.y = y; g.add(o); } return g; }
  const SU = new T3.Vector3(0, 1, 0), dir = new T3.Vector3(), tmp = new T3.Vector3(), mx = new T3.Matrix4();
  function posaScala(o, q, A) {
    o.visible = q.stato !== 'persa';
    let piede, cima;
    if (q.stato === 'portata') { const d = q.d === undefined ? 53 : q.d; piede = mondo(q.s, d - 3.5, 1.1); cima = mondo(q.s, d + 4.5, 1.1); }
    else { piede = mondo(q.s, A.PIEDE, 0);
      const alta = mondo(q.s, .5, 0); alta.y = mondo(q.s, 0, 0).y + A.H + .5; const terra = mondo(q.s, A.PIEDE + 8.2, .12);
      const k = q.stato === 'su' ? 1 : q.stato === 'alzata' ? q.k : Math.max(0, 1 - q.t / 1.1); /* giù: ricade verso fuori */
      cima = terra.clone().lerp(alta, k); cima.y += Math.sin(k * Math.PI) * 2.5; }
    dir.subVectors(cima, piede); o.position.copy(piede); o.scale.set(1, dir.length() / 8.2, 1); dir.normalize();
    const n = muro.punto(q.s), lato = tmp.set(n.ny, 0, n.nx); o.quaternion.setFromRotationMatrix(mx.makeBasis(lato, dir, new T3.Vector3().crossVectors(lato, dir)));
  }

  /* l'ariete va a Porta Castello, chiusa, e la si colpisce dal capo del tratto (ariete e assalto alla porta: invenzione, nessuna fonte).
     I battenti sono quelli della città: qui si scuotono, si spaccano e cadono. L'ariete è costruito in gioco/macchine.js */
  const PORTA_S = 2, ariete = window.Macchine.difesa(T3).ariete, ASSE = { x: PORTA.x - PORTA.nx * .96, y: PORTA.y - PORTA.ny * .96, nx: PORTA.nx, ny: PORTA.ny }; /* d = .96 è la faccia dei battenti */
  scena.add(ariete.gruppo);
  const davantiPorta = d => { const x = ASSE.x + ASSE.nx * d, y = ASSE.y + ASSE.ny * d; return new T3.Vector3(x, muro.quota(x, y), -y); };
  const crepe = [], SCHEGGIA = mat('#d2b280');
  const battenti = () => { const o = C.monum.find(m => m.id === 'p_castello'); return o && o.ante; };
  function segnaPorta(rotta, colpo, caduta) {
    const g = battenti(); if (!g) return;
    g.children.forEach((anta, i) => {
      if (!anta.userData.crepe) { const c = anta.userData.crepe = new T3.Group(), k = anta.userData.k; anta.add(c); crepe.push(anta);
        for (let j = 0; j < 7; j++) { const m = new T3.Mesh(new T3.BoxGeometry(.05 + (j % 3) * .02, .5 + (j % 4) * .2, .03), j % 2 ? SCHEGGIA : SCURO); m.position.set(-k * (.15 + (j * .23) % .9), .6 + (j * .41) % 1.4, .18); m.rotation.z = ((j * 37) % 11 - 5) * .12; m.userData.da = .15 + j * .11; c.add(m); } }
      for (const m of anta.userData.crepe.children) m.visible = rotta > m.userData.da;
      anta.rotation.x = caduta ? -1.45 + i * .12 : -Math.max(0, rotta - .5) * .22; anta.rotation.z = caduta ? 0 : rotta * (i ? -.04 : .04); anta.position.z = colpo > 0 ? -Math.sin(colpo * 40) * .07 : 0;
    });
  }
  function risanaPorta() { for (const anta of crepe.splice(0)) { anta.remove(anta.userData.crepe); delete anta.userData.crepe; anta.rotation.x = anta.rotation.z = 0; anta.position.z = 0; } }
  let colpiVisti = 0, arieteVisto = '';
  function mostraAriete(R, dt) {
    if (S || !R) risanaPorta(); else segnaPorta(1 - R.porta / 100, R.colpo, !R.porta);
    ariete.gruppo.visible = !!R && R.stato !== 'attesa' && !S; if (!ariete.gruppo.visible) return;
    ariete.gruppo.position.copy(davantiPorta(R.d + 2.4)); ariete.gruppo.rotation.y = Math.atan2(ASSE.nx, -ASSE.ny); ariete.muovi(R.colpo > 0 ? -Math.sin((.6 - R.colpo) / .6 * Math.PI) * .8 : 0, R.d / .92);
  }

  /* dardi e pietre */
  const NERASTRO = mat('#2b241d');
  /* pietre in volo scure e grosse, che si staccano da mura e campo; lo sbuffo dice dove sono cadute; il cerchio dove cadrebbe la tua */
  const cerchio = (colore, opacita) => { const g = new T3.RingGeometry(.42, .58, 24); g.rotateX(-Math.PI / 2); const o = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: colore, transparent: true, opacity: opacita, depthTest: false, side: T3.DoubleSide })); o.renderOrder = 10; o.visible = false; scena.add(o); return o; };
  const mirino3 = cerchio(0xff4030, .9), sbuffi = []; let inVolo = new Set();
  const dardi = new T3.InstancedMesh(new T3.BoxGeometry(.04, .04, .6), SCURO, 120), sassi = new T3.InstancedMesh(new T3.IcosahedronGeometry(.24, 0), NERASTRO, 40); dardi.frustumCulled = sassi.frustumCulled = false; scena.add(dardi, sassi);
  const COLORI = [{ scudo: '#8e2f22' }, { scudo: '#2f4a7a', veste: '#aab4cc' }];
  const suoni = window.Suoni.crea(); suoni.sblocca(); let muto = false;
  let camera = null, ripristina = null; const primaRender = C.scena.onBeforeRender;
  C.scena.onBeforeRender = (r, s, c) => { camera = c; if (persona) occhi(c); };
  const salvaCamera = c => { if (!ripristina) { const prima = [c.fov, c.near, c.rotation.order]; ripristina = () => { c.fov = prima[0]; c.near = prima[1]; c.rotation.order = prima[2]; c.updateProjectionMatrix(); }; } };
  const tela = document.getElementById('tela');

  /* ---------- prima persona ---------- */
  const andatura = window.Andatura.crea();
  let persona = false, pausa = false, yaw = 0, pitch = -.15, premuti = new Set(), colpo = 0, ferite = 0, avviso = '', finoA = 0, chiesto = 0, lancio = 0, presa = 0;
  const SENSO = { lenta: .0016, normale: .0026, veloce: .004 }, RITMI = { calmo: .7, pieno: 1 };
  const scelta = (k, v, d) => { try { if (v) localStorage.setItem(k, v); return localStorage.getItem(k) || d; } catch (e) { return v || d; } };
  let senso = scelta('ikuvium.assedio.senso', null, 'normale'), ritmo = scelta('ikuvium.assedio.ritmo', null, 'calmo');
  if (!SENSO[senso]) senso = 'normale'; if (!RITMI[ritmo]) ritmo = 'calmo';
  /* il nemico a portata di roncola più vicino, entro l'apertura data rispetto a dove si guarda */
  const scarto = e => { const d = Math.atan2(e.x - A.giocatore.x, e.y - A.giocatore.y) - yaw; return Math.atan2(Math.sin(d), Math.cos(d)); };
  function aTiro(apertura) { const P = A.giocatore; let b = null, m = 3; for (const e of A.uomini) if (e.lato === 1 && e.stato !== 'caduto' && (e.d < 1 || e.stato === 'sale' && e.h > A.H - 2.4)) { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < m && Math.abs(scarto(e)) < apertura) { m = d; b = e; } } return b; }
  /* al capo del tratto, con l'ariete sotto la porta, chi guarda giù si sporge oltre il parapetto: se no i merli lo coprono */
  let sporto = 0; const fuori = { x: 0, y: 0 };
  function sporgi(dt) {
    const P = A.giocatore, R = A.ariete, si = R && R.stato !== 'attesa' && R.stato !== 'abbandonato' && R.porta > 0 && R.d < 16 && P.s < 9 && !P.via && !P.guardia && pitch < -.3;
    sporto += ((si ? 1 : 0) - sporto) * Math.min(1, dt * 5); const p = muro.punto(P.s); fuori.x = p.nx * 1.15 * sporto; fuori.y = p.ny * 1.15 * sporto; return sporto;
  }
  function occhi(c) {
    salvaCamera(c); if (S) return S.occhi(c);
    const P = A.giocatore, basso = P.via > 0 ? 1.1 : 0; /* al riparo si sta a terra */
    c.fov = 68; c.near = .12; c.updateProjectionMatrix(); c.rotation.order = 'YXZ'; c.position.set(P.x + fuori.x, P.z + 1.68 - basso + andatura.ora.occhi + sporto * .15, -(P.y + fuori.y)); c.rotation.set(pitch, -yaw, 0); c.updateMatrixWorld();
  }
  /* quello che si vede di sé: una roncola e lo scudo tondo di legno */
  const mani = new T3.Group(), arma = new T3.Group(), scudo = new T3.Group(); scena.add(mani); mani.add(arma, scudo); mani.visible = false;
  const pezzo = (g, geo, m, x, y, z) => { const o = new T3.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const PELLE = mat('#a9755a'), FERRO = mat('#8a867e'), STOFFA = mat('#77684a');
  pezzo(arma, new T3.BoxGeometry(.035, .035, .62), LEGNO, 0, 0, -.18); pezzo(arma, new T3.BoxGeometry(.012, .09, .22), FERRO, 0, .035, -.58); pezzo(arma, new T3.BoxGeometry(.07, .07, .1), PELLE, 0, 0, .06); pezzo(arma, new T3.BoxGeometry(.11, .11, .34), STOFFA, .02, -.03, .28);
  const disco = new T3.CylinderGeometry(.17, .17, .03, 14); disco.rotateX(Math.PI / 2); pezzo(scudo, disco, LEGNO, 0, 0, 0); pezzo(scudo, new T3.SphereGeometry(.06, 10, 8), FERRO, 0, 0, -.03);
  /* ai due capi del tratto una barricata: il limite si vede, non si sbatte nel vuoto */
  for (const s of [.25, muro.lungo - .25]) { const p = muro.punto(s), g = new T3.Group(), x = p.x - p.nx * .25, y = p.y - p.ny * .25; g.position.set(x, muro.quota(p.x, p.y) + muro.alto, -y); g.rotation.y = -Math.atan2(p.nx, p.ny); scena.add(g);
    /* l'asse x del gruppo corre lungo il muro, -z guarda fuori: la barricata sta di traverso */
    for (let k = 0; k < 4; k++) { pezzo(g, new T3.BoxGeometry(.12, 1.5, .12), LEGNO, 0, .75, -.6 + k * .42); }
    for (const h of [.55, 1.15]) pezzo(g, new T3.BoxGeometry(.14, .16, 1.5), LEGNO, 0, h, .03); }
  const mucchi = []; for (let i = 0; i < 3; i++) { const g = new T3.Group(); for (let k = 0; k < 14; k++) pezzo(g, new T3.IcosahedronGeometry(.17, 0), k % 3 ? NERASTRO : PIETRA, (k % 4 - 1.5) * .2, .12 + Math.floor(k / 8) * .22, (k % 2) * .2 - .1); scena.add(g); mucchi.push(g); }

  /* la pietra che hai in mano: si vede quando la prendi e quando la lanci */
  const inMano = pezzo(mani, new T3.IcosahedronGeometry(.085, 0), NERASTRO, .2, -.2, -.5); inMano.visible = false;
  /* in alta, al posto dei solidi: mani, roncola, scudo e pietra modellati (modelli/prima_persona_alta.js); dove manca restano questi */
  window.QUALITA.carica('prima_persona').then(d => d || window.QUALITA.carica('prima_persona_alta')).then(async d => { if (!d) return;
    const b = atob(d.gz || d.glb), z = Uint8Array.from(b, c => c.charCodeAt(0)), dati = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer;
    const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(dati, '', ok, no)), nodi = ['arma', 'scudo', 'pietra'].map(n => g.scene.getObjectByName(n));
    [arma, scudo].forEach((dove, i) => { if (nodi[i]) { dove.clear(); dove.add(nodi[i]); } });
    if (nodi[2]) { inMano.material = new T3.MeshBasicMaterial({ visible: false }); inMano.add(nodi[2]); }
    mani.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  }).catch(e => console.error('mani: ' + e.message));
  const hud = $('<div id="as-gioco" hidden><div id="as-obiettivo"></div><div id="as-mappa"></div><canvas id="as-carta" width="360" height="360" aria-label="Mappa, nord in alto"></canvas><div id="as-rotta"></div><div id="as-mirino"></div><div id="as-minaccia"></div><div id="as-mucchio">pietre<br>▼</div><div id="as-aiuto"></div><div id="as-stato"></div><div id="as-botta"></div></div>');
  const menu = $('<div id="as-menu" hidden><div><h2></h2><p></p><button data-m="gioca"></button><button data-m="avanti" hidden>Vai avanti comunque</button><button data-m="alto">Guarda dall’alto</button><button data-m="nuova">Ricomincia</button><button data-m="ritmo"></button><button data-m="senso"></button><button data-m="audio">Suoni: sì</button><button data-m="esci" data-uscita>Esci dall’assedio</button></div></div>');
  const COMANDI = '<b>W A S D</b> muoviti · <b>mouse</b> o <b>frecce ← →</b> per girarti<br><b>clic</b> o <b>J</b> colpisci · <b>clic destro</b>, <b>K</b> o spazio para<br><b>F</b> tieni premuto per respingere una scala<br><b>E</b> raccogli e getta pietre · <b>R</b> chiama un fante · <b>Esc</b> pausa';
  const COMANDI_CAMPO = '<b>W A S D</b> muoviti · <b>mouse</b> o <b>frecce ← →</b> per girarti<br><b>clic</b> o <b>J</b> colpisci · <b>clic destro</b>, <b>K</b> o spazio para<br><b>1 2 3</b> scegli il gruppo · <b>Q</b> tieni · <b>E R F</b> attacca<br><b>G</b> segnale ai cavalieri · <b>Esc</b> pausa';
  const riparo = window.Riparo.crea(menu);
  function apriMenu(titolo, bottone, testo) { riparo.apri(); pausa = true; if (titolo === 'Pausa') menu.querySelector('[data-m=nuova]').hidden = false; premuti.clear(); if (document.pointerLockElement) document.exitPointerLock(); menu.querySelector('h2').textContent = titolo; menu.querySelector('p').innerHTML = (testo ? testo + '<br><br>' : '') + (spedizione && spedizione.comandi || (usciti ? COMANDI_CAMPO : COMANDI)); menu.querySelector('[data-m=gioca]').textContent = bottone; scritte(); menu.hidden = false; }
  const scritte = () => { menu.querySelector('[data-m=ritmo]').textContent = 'Ritmo: ' + ritmo; menu.querySelector('[data-m=senso]').textContent = 'Mouse: ' + senso; };
  const blocca = () => window.Riparo.cattura(tela, () => vivo && persona && !pausa);
  function inPersona() {
    persona = true; pausa = false; menu.hidden = true; hud.hidden = false; scritta.hidden = true; mani.visible = true; suoni.sblocca(); blocca();
    if (S) return;
    const P = A.giocatore, p = muro.punto(P.s); yaw = Math.atan2(p.nx, p.ny); pitch = -.2; C.vai([P.x, P.y], 30, az, .5, 0); /* la città tiene i dettagli attorno a te */
  }
  function dallAlto() { mirino3.visible = false; persona = false; pausa = false; menu.hidden = true; hud.hidden = true; scritta.hidden = false; mani.visible = false; if (document.pointerLockElement) document.exitPointerLock(); if (ripristina) { ripristina(); ripristina = null; } guarda('fuori'); }
  menu.onclick = e => { const m = e.target.dataset.m; if (!m) return;
    if (m === 'avanti') { vinta = 'male'; return esci(); } /* la storia prosegue con l'esito peggiore */
    menu.querySelector('[data-m=avanti]').hidden = true;
    if (m === 'gioca') { if (vinta || S && S.esito && S.esito.vinta) return esci(); if (usciti && !S) sortita(); else if (S && S.esito) sortita(); else if (finito && !S) nuova(); inPersona(); } else if (m === 'alto') dallAlto(); else if (m === 'nuova') { if (S) sortita(); else nuova(); inPersona(); } else if (m === 'ritmo') { ritmo = scelta('ikuvium.assedio.ritmo', ritmo === 'calmo' ? 'pieno' : 'calmo'); scritte(); } else if (m === 'senso') { senso = scelta('ikuvium.assedio.senso', senso === 'lenta' ? 'normale' : senso === 'normale' ? 'veloce' : 'lenta'); scritte(); } else if (m === 'audio') { muto = !muto; suoni.muto(muto); e.target.textContent = 'Suoni: ' + (muto ? 'no' : 'sì'); } else esci(); };

  const di = (t, s = 1.4) => { avviso = t; finoA = performance.now() + s * 1000; };
  function fa(nome) {
    if (S) { if (nome === 'colpo') S.colpisci(); return; }
    const k = A.comandi;
    if (nome === 'colpo') { const P = A.giocatore; if (P.riposo > 0) { chiesto = performance.now() + 500; return; } chiesto = 0; const b = aTiro(2.3); if (b) yaw = Math.atan2(b.x - P.x, b.y - P.y); P.verso = yaw; /* il colpo va da sé sul nemico più vicino */ const r = k.colpisci(); if (r) { colpo = .28; suona(r === 'parato' ? 'parata' : r === 'a vuoto' ? 'affondo' : 'colpito', A.giocatore.x, A.giocatore.z, A.giocatore.y); if (r === 'abbattuto') di('Abbattuto'); if (r === 'parato') di('Parato'); } }
    if (nome === 'pietra') { const r = k.pietra(); if (r === 'raccolte') { presa = .9; di('Hai raccolto pietre: ora ne hai 5'); } if (r === 'lanciata') { lancio = .35; suona('affondo', A.giocatore.x, A.giocatore.z, A.giocatore.y); } if (r === 'senza') di('Non hai pietre: cerca un mucchio'); }
    if (nome === 'chiama') di(k.chiama() ? '«A me!» Un fante accorre' : 'Nessun fante libero');
  }
  const ferma = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const tasto = e => { if (!persona) return; const giu = e.type === 'keydown';
    if (e.code === 'Escape' || e.code === 'KeyP') { if (giu && !e.repeat) { ferma(e); pausa ? inPersona() : apriMenu('Pausa', 'Riprendi'); } return; }
    if (S && !pausa && giu && !e.repeat && S.tasto(e.code)) return ferma(e);
    if (!/^(Key[WASDFERJK]|Arrow|Shift|Space)/.test(e.code)) return; ferma(e); if (pausa) return;
    giu ? premuti.add(e.code) : premuti.delete(e.code);
    if (giu && !e.repeat) { if (e.code === 'KeyJ') fa('colpo'); if (e.code === 'KeyE') fa('pietra'); if (e.code === 'KeyR') fa('chiama'); } };
  let trascina = null;
  const topo = e => { if (!persona || pausa || e.target.closest('#as-menu,#as-ordini')) return;
    if (e.type === 'pointerdown') { ferma(e); if (!document.pointerLockElement && e.pointerType === 'mouse') blocca(); trascina = { x: e.clientX, y: e.clientY }; if (e.button === 2) premuti.add('destro'); else fa('colpo'); }
    else if (e.type === 'pointerup') { premuti.delete('destro'); trascina = null; }
    else { const libero = document.pointerLockElement === tela, dx = libero ? e.movementX : trascina ? e.clientX - trascina.x : 0, dy = libero ? e.movementY : trascina ? e.clientY - trascina.y : 0;
      yaw += dx * SENSO[senso]; pitch = Math.max(-1.35, Math.min(1, pitch - dy * SENSO[senso])); if (trascina) trascina = { x: e.clientX, y: e.clientY }; ferma(e); } };
  const niente = e => { if (persona) ferma(e); };
  const lascia = () => { if (persona && !pausa && !document.pointerLockElement && ero) apriMenu('Pausa', 'Riprendi'); ero = !!document.pointerLockElement; }; let ero = false;
  const ASCOLTI = [['keydown', tasto], ['keyup', tasto], ['pointerdown', topo], ['pointermove', topo], ['pointerup', topo], ['contextmenu', niente], ['wheel', niente]];
  ASCOLTI.forEach(([n, f]) => addEventListener(n, f, { capture: true, passive: false })); document.addEventListener('pointerlockchange', lascia);

  function muovi(dt) {
    const P = A.giocatore, p = muro.punto(P.s); yaw += (premuti.has('ArrowRight') - premuti.has('ArrowLeft')) * 2.4 * dt; P.verso = yaw; P.guardia = premuti.has('destro') || premuti.has('Space') || premuti.has('KeyK');
    if (P.via > 0) return;
    const av = (premuti.has('KeyW') || premuti.has('ArrowUp')) - (premuti.has('KeyS') || premuti.has('ArrowDown')), la = premuti.has('KeyD') - premuti.has('KeyA');
    if (av || la) { const v = (premuti.has('ShiftLeft') || premuti.has('ShiftRight') ? 4.2 : 2.6) * (P.guardia ? .5 : 1) * dt, dx = (Math.sin(yaw) * av + Math.cos(yaw) * la) * v, dy = (Math.cos(yaw) * av - Math.sin(yaw) * la) * v;
      let ds = dx * p.ny - dy * p.nx; const q = muro.punto(P.s + 1); if ((q.x - p.x) * p.ny - (q.y - p.y) * p.nx < 0) ds = -ds; /* s cresce lungo il muro, in un verso o nell'altro */
      if (Math.abs(ds) > v * .35) ds = Math.sign(ds) * v; /* il camminamento è stretto: di sbieco si va comunque a passo pieno */
      const ns = Math.max(1, Math.min(muro.lungo - 1, P.s + ds)); if (!A.uomini.some(e => e.lato === 1 && e.d < 1 && e.stato !== 'caduto' && Math.abs(e.s - ns) < .7 && Math.abs(e.s - ns) < Math.abs(e.s - P.s))) P.s = ns;
      P.d = Math.max(-.7, Math.min(.05, P.d + dx * p.nx + dy * p.ny)); }
  }

  let mappato = 0;
  /* carta piccola: nord in alto, 75 m intorno a te */
  const carta = hud.querySelector('#as-carta').getContext('2d'), VENTI = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
  const CINTE = window.DATI.mura.filter(t => t.f === TRATTO.mura).map(t => t.p);
  function disegnaCarta() {
    const P = A.giocatore, R = 75, k = 170 / R, X = x => 180 + (x - P.x) * k, Y = y => 180 - (y - P.y) * k, g = carta;
    g.clearRect(0, 0, 360, 360); g.save(); g.beginPath(); g.arc(180, 180, 176, 0, 7); g.fillStyle = '#1a2440e6'; g.fill(); g.clip();
    g.strokeStyle = '#cdbf9f'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
    for (const p of CINTE) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(p[i] / 10), Y(p[i + 1] / 10)); g.stroke(); }
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 10; i++) { const q = muro.punto(muro.lungo * i / 10); g[i ? 'lineTo' : 'moveTo'](X(q.x), Y(q.y)); } g.stroke(); /* il tratto da tenere */
    g.fillStyle = '#e8d9b0'; g.strokeStyle = '#000'; g.lineWidth = 2; g.fillRect(X(PORTA.x) - 7, Y(PORTA.y) - 7, 14, 14); g.strokeRect(X(PORTA.x) - 7, Y(PORTA.y) - 7, 14, 14); /* Porta Castello */
    const punto = (x, y, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), r, 0, 7); g.fill(); };
    for (const r of A.comandi.ripari) { const q = muro.punto(r); g.fillStyle = '#9a948a'; g.fillRect(X(q.x) - 4, Y(q.y) - 4, 8, 8); }
    for (const q of A.scale) if (q.stato === 'su' || q.stato === 'alzata' || q.stato === 'portata') { const p = muro.punto(q.s), d = q.stato === 'portata' ? q.d || 52 : 3; const x = X(p.x + p.nx * d), y = Y(p.y + p.ny * d); g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(x, y - 10); g.lineTo(x + 8, y + 6); g.lineTo(x - 8, y + 6); g.fill(); }
    for (const u of A.uomini) if (u !== P && u.stato !== 'caduto') punto(u.x, u.y, u.lato ? '#ff5a4a' : '#8fd07a', u.lato && u.d < 1 ? 8 : 5);
    g.translate(180, 180); g.rotate(yaw); g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 70, -Math.PI / 2 - .6, -Math.PI / 2 + .6); g.fill(); /* dove guardi */
    g.fillStyle = '#7fd4ff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 5); g.lineTo(-10, 11); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.strokeStyle = '#ffffff55'; g.lineWidth = 3; g.beginPath(); g.arc(180, 180, 176, 0, 7); g.stroke();
    g.fillStyle = '#ff6b5a'; g.beginPath(); g.moveTo(180, 4); g.lineTo(190, 24); g.lineTo(170, 24); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 26px system-ui'; g.textAlign = 'center'; g.fillText('N', 180, 50);
    hud.querySelector('#as-rotta').textContent = 'guardi a ' + VENTI[((Math.round(yaw / (Math.PI / 4)) % 8) + 8) % 8];
  }
  function aggiornaHud(t) {
    const P = A.giocatore, k = A.comandi, n = A.conta(), $$ = id => hud.querySelector(id);
    $$('#as-obiettivo').textContent = A.esito ? (A.esito.vince ? 'Gli assalitori hanno preso il tratto' : 'Le mura hanno tenuto') : `Tieni le mura · ondata ${A.ondata} di ${A.ondate.length}` + (n.sopra ? ` · ${n.sopra} ${n.sopra === 1 ? 'nemico è salito' : 'nemici sono saliti'}` : '') + (A.ariete && A.ariete.colpi && A.ariete.porta > 0 ? ` · Porta Castello regge al ${Math.ceil(A.ariete.porta)}%` : A.ariete && !A.ariete.porta ? ' · Porta Castello è caduta' : '');
    const posto = s => (s / muro.lungo * 100).toFixed(1) + '%';
    if (t - mappato > 150) { mappato = t; $$('#as-mappa').innerHTML = k.ripari.map(s => `<i class="r" style="left:${posto(s)}">●</i>`).join('') + A.scale.filter(q => q.stato === 'su' || q.stato === 'alzata').map(q => `<i class="s" style="left:${posto(q.s)}">▲</i>`).join('') + A.uomini.filter(e => e.lato === 1 && e.d < 1 && e.stato !== 'caduto').map(e => `<i class="n" style="left:${posto(e.s)}">✕</i>`).join('') + `<i class="io" style="left:${posto(P.s)}">│</i>`; }
    /* la mappa si legge come il muro visto da dentro: a sinistra ciò che hai a sinistra guardando fuori */
    const p = muro.punto(0), q = muro.punto(muro.lungo); $$('#as-mappa').style.transform = (q.x - p.x) * p.ny - (q.y - p.y) * p.nx < 0 ? 'translateX(-50%) scaleX(-1)' : 'translateX(-50%)';
    disegnaCarta();
    const scala = k.scala(); let aiuto = '';
    if (P.via > 0) aiuto = `Sei ferito: ti portano al riparo. Torni tra ${Math.ceil(P.via)} secondi`;
    else if (t < finoA) aiuto = avviso;
    else if (P.s < 2 || P.s > muro.lungo - 2) aiuto = 'Oltre la barricata c’è il tratto di un altro: il tuo è questo';
    else if (scala === 'libera') aiuto = 'Tieni premuto F per respingere la scala';
    else if (scala === 'occupata') aiuto = 'C’è un uomo in cima: colpiscilo';
    else if (P.pietre < 5 && k.alRiparo()) aiuto = 'E: raccogli pietre';
    else if (A.ariete && A.ariete.d < 14 && A.ariete.stato !== 'abbandonato' && Math.abs(P.s - A.ariete.s) < 8 && P.pietre) aiuto = pitch < -.3 ? 'E: getta pietre su chi spinge l’ariete' : 'Guarda giù per sporgerti sull’ariete, poi E';
    else if (A.uomini.some(e => e.lato === 1 && e.stato === 'sale' && Math.abs(e.s - P.s) < 6) && P.pietre) aiuto = 'E: getta una pietra';
    if (P.spinta > 0) aiuto = 'Spingi… ' + '▮'.repeat(Math.ceil(P.spinta * 8)).padEnd(8, '▯');
    const tiro = !P.via && aTiro(2.3); if (tiro && !aiuto) aiuto = 'Clic o J: colpisci';
    $$('#as-mirino').classList.toggle('si', !!tiro);
    /* un nemico sul muro fuori dallo sguardo: si dice da che parte */
    let presso = null, md = 9; for (const e of A.uomini) if (e.lato === 1 && e.stato !== 'caduto' && e.d < 1) { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < md) { md = d; presso = e; } }
    const g = presso && !P.via ? scarto(presso) : 0;
    $$('#as-minaccia').textContent = Math.abs(g) < .8 ? '' : Math.abs(g) > 2.4 ? '▼ nemico alle spalle' : g < 0 ? '◀ nemico' : 'nemico ▶';
    $$('#as-minaccia').className = Math.abs(g) > 2.4 ? 'dietro' : g < 0 ? 'sx' : 'dx';
    $$('#as-aiuto').textContent = aiuto;
    $$('#as-stato').innerHTML = `<span>Salute ${'◆'.repeat(Math.max(0, P.salute))}${'◇'.repeat(6 - Math.max(0, P.salute))}</span><span>Pietre ${'●'.repeat(P.pietre)}${'○'.repeat(5 - P.pietre)}</span>${P.guardia ? '<span>In guardia</span>' : ''}`;
  }

  let A, figure = new Map(), scaleG = [], mosse = new Map(), volo = new Set(), seme = 1 + (Date.now() % 997), fermo = false, vivo = true, finito = false;
  /* la sortita: escono solo i difensori rimasti in piedi; se si cade, si rifà solo questa */
  function sortita() {
    if (!usciti) usciti = spedizione ? [] : A.uomini.filter(u => !u.lato && !u.giocatore && u.stato !== 'caduto').map(u => u.tipo);
    if (S) S.chiudi(); premuti.clear(); colpo = 0;
    figure.forEach(f => f.togli()); figure.clear(); scaleG.forEach(o => scena.remove(o)); scaleG = []; sassi.count = dardi.count = 0; mirino3.visible = false; inMano.visible = false; sbuffi.splice(0).forEach(b => scena.remove(b.o));
    tendopoli.visible = false; ariete.gruppo.visible = false; risanaPorta();
    for (const id of ['#as-mappa', '#as-minaccia', '#as-aiuto']) hud.querySelector(id).textContent = '';
    S = window.creaSortita({ portaCitta: PORTA, andatura, sped: spedizione, T3, C, scena, schiera, muro, hud, mani, arma, scudo, dardi, mat, suoni, suona, usciti, seme: seme++ * 104729, colori: COLORI, cinte: CINTE, premuti,
      sguardo: () => ({ yaw, pitch }), visibile: () => persona && !pausa, guarda: (a, b) => { yaw = a; if (b !== undefined) pitch = b; },
      finita: (vinto, perche) => { vinta = !!fine && vinto; menu.querySelector('[data-m=avanti]').hidden = !(spedizione && spedizione.storia && !vinto); if (spedizione) apriMenu(vinto ? spedizione.vinta.titolo : spedizione.persa.titolo, vinto ? spedizione.storia ? 'Continua la storia' : 'Torna a Gubbio' : 'Riprova', vinto ? spedizione.vinta.testo : spedizione.persa[perche] || spedizione.persa.tempo); else apriMenu(vinto ? 'Il campo è preso' : 'Sei caduto al campo', vinto ? fine ? 'Continua la storia' : 'Chiudi' : 'Ripeti la sortita', vinto ? 'Gli assalitori sono in fuga e Gubbio è salva.' : 'Le mura restano vostre: si rifà solo la sortita.');
        menu.querySelector('[data-m=nuova]').hidden = true; menu.querySelector('[data-m=esci]').hidden = vinto; } });
    attivo.S = S;
    menu.querySelector('[data-m=alto]').hidden = true; menu.querySelector('[data-m=nuova]').textContent = spedizione ? 'Ricomincia' : 'Ripeti la sortita'; menu.querySelector('[data-m=nuova]').hidden = menu.querySelector('[data-m=esci]').hidden = false;
  }
  function nuova() {
    if (S) { S.chiudi(); S = attivo.S = null; } usciti = null; tendopoli.visible = true; C.porte.assedio(() => A.uomini.filter(u => u.lato === 1 && u.stato !== 'caduto').map(u => [u.x, u.y]));
    premuti.clear(); ferite = 0;
    figure.forEach(f => f.togli()); figure.clear(); scaleG.forEach(o => scena.remove(o)); scaleG = []; mosse.clear(); volo = new Set(); finito = false;
    A = window.Assedio.crea({ muro, seme: seme++ * 7919, giocatore: true, ariete: { s: PORTA_S, quando: 50, asse: ASSE, botta: 3.6 /* si tira solo dal capo del tratto: la porta regge di più */ } }); colpiVisti = 0; arieteVisto = ''; attivo.A = A; suoni.evento('corno', 10, 0);
  }
  const punto = new T3.Vector3();
  function suona(nome, x, z, y) { if (!camera) return; punto.set(x, z + 1.2, -y); const d = punto.distanceTo(camera.position); punto.applyMatrix4(camera.matrixWorldInverse); suoni.evento(nome, d, punto.x / (Math.abs(punto.x) + Math.abs(punto.z) || 1)); }
  const SUONO = { attacca: 'affondo', para: 'parata', colpito: 'colpito', caduto: 'caduta', tiro: 'tiro', ricarica: 'ricarica', fugge: 'fuga' };

  scritta.innerHTML = '<output id="as-conto"></output><button data-v="fuori">Da fuori</button><button data-v="lato">Di lato</button><button data-v="dentro">Da dentro</button><button data-v="campo">Il campo</button><button id="as-pausa">Pausa</button><button id="as-audio">Suoni: sì</button><button id="as-nuova">Ricomincia</button><button id="as-io">Combatti tu</button><button id="as-esci">Esci</button>';
  const centro = muro.punto(muro.lungo / 2), az = Math.atan2(centro.nx, centro.ny) * 180 / Math.PI;
  /* [avanti rispetto al muro, giro, distanza, altezza/distanza] */
  const VEDUTE = { fuori: [10, -35, 42, .42], lato: [3, 78, 34, .3], dentro: [4, 180, 30, .85], campo: [55, 180, 75, .34] };
  function guarda(v) { const [d, giro, dist, h] = VEDUTE[v]; C.vai([centro.x + centro.nx * d, centro.y + centro.ny * d], dist, (az + giro + 360) % 360, h, 0); }
  scritta.querySelectorAll('[data-v]').forEach(b => b.onclick = () => guarda(b.dataset.v));
  scritta.querySelector('#as-pausa').onclick = e => { fermo = !fermo; e.target.textContent = fermo ? 'Riprendi' : 'Pausa'; };
  scritta.querySelector('#as-audio').onclick = e => { muto = !muto; suoni.muto(muto); e.target.textContent = 'Suoni: ' + (muto ? 'no' : 'sì'); };
  scritta.querySelector('#as-nuova').onclick = nuova;
  scritta.querySelector('#as-esci').onclick = esci;
  scritta.querySelector('#as-io').onclick = () => inPersona();
  const conto = scritta.querySelector('#as-conto');

  let prima = performance.now(), resto = 0, scritto = 0;
  function ciclo(t) {
    if (!vivo) return; requestAnimationFrame(ciclo);
    const dt = fermo || pausa ? 0 : Math.min(Math.max(0, (t - prima) / 1000), .1); prima = t;
    if (S) { S.ciclo(t, dt, pausa || !persona); C.tocca(); return; }
    if (persona && dt) { muovi(dt); if (premuti.has('KeyF')) { if (A.comandi.spingi(dt) === 1) { di('Scala respinta'); suona('caduta', A.giocatore.x, A.giocatore.z, A.giocatore.y); } } else A.giocatore.spinta = 0; }
    resto += dt * RITMI[ritmo]; while (resto >= 1 / 60) { A.passo(1 / 60); resto -= 1 / 60; }
    for (const u of A.uomini) {
      if (u.giocatore && persona) { const f = figure.get(u.id); if (f) f.gruppo.visible = false; continue; }
      let f = figure.get(u.id); if (!f) { f = schiera.nuovo({ ...COLORI[u.lato], tipo: u.tipo }); figure.set(u.id, f); scena.add(f.gruppo); mosse.set(u.id, u.mossa); }
      f.gruppo.visible = true; f.mostra(u, dt);
      if (mosse.get(u.id) !== u.mossa) { mosse.set(u.id, u.mossa); if (SUONO[u.stato]) suona(SUONO[u.stato], u.x, u.z, u.y); if (u.stato === 'caduto' && Math.random() < .4) suona('grido', u.x, u.z, u.y); }
    }
    mostraAriete(A.ariete, dt);
    if (A.ariete) { const R = A.ariete; if (R.colpi !== colpiVisti) { colpiVisti = R.colpi; const q = davantiPorta(1); suona('impatto', q.x, q.y, -q.z); }
      if (R.stato !== arieteVisto) { if (arieteVisto === 'attesa') { di('Un ariete! Va a Porta Castello, alla tua sinistra: fermate chi lo spinge!', 6); suoni.evento('corno', 8, 0); } if (R.stato === 'abbandonato') di('Hanno lasciato l’ariete', 3); arieteVisto = R.stato; } }
    A.scale.forEach((q, i) => { if (!scaleG[i]) { scaleG[i] = fareScala(8.2); scena.add(scaleG[i]); } posaScala(scaleG[i], q, A); });
    let nd = 0, ns = 0; const ora = new Set(A.proiettili);
    for (const q of A.proiettili) { const k = q.t / q.volo, arco = Math.sin(Math.PI * k) * (q.tipo === 'pietra' ? .6 : 1.5);
      punto.set(q.x0 + (q.x1 - q.x0) * k, q.z0 + (q.z1 - q.z0) * k + arco, -(q.y0 + (q.y1 - q.y0) * k));
      if (q.tipo === 'pietra') { if (ns < 40) sassi.setMatrixAt(ns++, mx.makeTranslation(punto.x, punto.y, punto.z)); }
      else if (nd < 120) { tmp.set(q.x1 - q.x0, q.z1 - q.z0 + Math.cos(Math.PI * k) * Math.PI * 1.5, q.y0 - q.y1).add(punto); mx.lookAt(tmp, punto, SU).setPosition(punto); dardi.setMatrixAt(nd++, mx); } }
    for (const q of volo) if (!ora.has(q)) { suona('impatto', q.x1, q.z1, q.y1); if (q.tipo === 'pietra') { const o = cerchio(0xf4ead2, .9); o.visible = true; o.position.set(q.x1, q.z1 + .1, -q.y1); sbuffi.push({ o, t: 0 }); if (q.mia && persona) di(q.su ? 'La pietra ha colpito' : 'A vuoto', 1); } } volo = ora;
    for (let i = sbuffi.length - 1; i >= 0; i--) { const b = sbuffi[i]; b.t += dt; b.o.scale.setScalar(.5 + b.t * 3); b.o.material.opacity = .9 * (1 - b.t / .6); if (b.t >= .6) { scena.remove(b.o); b.o.geometry.dispose(); b.o.material.dispose(); sbuffi.splice(i, 1); } }
    dardi.count = nd; sassi.count = ns; dardi.instanceMatrix.needsUpdate = sassi.instanceMatrix.needsUpdate = true;
    if (t - scritto > 250) { scritto = t; const n = A.conta(), e = A.esito;
      conto.textContent = e ? (e.vince ? 'Gli assalitori hanno preso il tratto' : 'Le mura hanno tenuto') : `Ondata ${A.ondata} di ${A.ondate.length} · difensori ${n.difensori} · in campo ${n.fuori} · sulle mura ${n.sopra}`;
      suoni.sottofondo(fermo || e ? 0 : n.sopra * 12 + n.fuori);
      if (e && !finito) { finito = true; suoni.evento('corno', 10, 0); } }
    mucchi.forEach((g, i) => { const p = muro.punto(A.comandi.ripari[i]), x = p.x - p.nx * .68, y = p.y - p.ny * .68; g.position.set(x, muro.quota(p.x, p.y) + muro.alto, -y); g.visible = true; });
    if (persona) { const P = A.giocatore;
      if (chiesto > t && !(P.riposo > 0) && !pausa) fa('colpo');
      if (P.colpi !== ferite) { ferite = P.colpi; const b = hud.querySelector('#as-botta'); b.classList.remove('si'); void b.offsetWidth; b.classList.add('si'); suona('colpito', P.x, P.z, P.y); }
      colpo = Math.max(0, colpo - dt); const affondo = Math.sin(colpo / .28 * Math.PI) * .35, su = P.guardia ? 1 : 0;
      sporgi(dt); mani.position.set(P.x + fuori.x, P.z + 1.68 + sporto * .15, -(P.y + fuori.y)); mani.rotation.order = 'YXZ'; mani.rotation.set(pitch, -yaw, 0); mani.visible = !P.via;
      const onda = andatura.passo(dt, P.x, P.y), q = su ? .3 : 1; /* il passo: in guardia lo scudo sta più fermo */
      arma.position.set(.28 + onda.x, -.24 + affondo * .25 + onda.y, -.5 - affondo); arma.rotation.set(.25 - affondo, .12, onda.r);
      lancio = Math.max(0, lancio - dt); presa = Math.max(0, presa - dt); const k = lancio ? 1 - lancio / .35 : 0; inMano.visible = lancio > 0 || presa > 0; arma.visible = !inMano.visible; inMano.position.set(.2 - k * .12, -.2 + Math.sin(k * Math.PI) * .22, -.5 - k * .8);
      const m = A.comandi.mira(); mirino3.visible = !!m && m.uomo; /* solo su un uomo: un punto a terra, coperto dai merli, ingannerebbe */ if (mirino3.visible) mirino3.position.set(m.x, m.z, -m.y);
      /* il mucchio di pietre più vicino che stai guardando, se ne puoi prendere */
      { const el = hud.querySelector('#as-mucchio'); let meglio = null, md = 30; if (camera && P.pietre < 5 && !P.via) for (const g of mucchi) { const d = camera.position.distanceTo(g.position); if (d > md || d < 1.6) continue; punto.copy(g.position); punto.y += .9; punto.project(camera); if (punto.z < 1 && Math.abs(punto.x) < .95 && Math.abs(punto.y) < .9) { md = d; meglio = [punto.x, punto.y]; } }
        el.hidden = !meglio; if (meglio) { el.style.left = (meglio[0] + 1) * 50 + '%'; el.style.top = (1 - meglio[1]) * 50 + '%'; } } scudo.position.set(-.46 + su * .34 + onda.x * q, -.46 + su * .32 + onda.y * q, -.68 + su * .1); scudo.rotation.y = .5 - su * .5;
      aggiornaHud(t); if (A.esito && !pausa && t - (A.chiuso || (A.chiuso = t)) > 2500) {
        if (A.esito.vince) apriMenu(A.esito.perche === 'porta' ? 'La porta ha ceduto' : 'Le mura sono cadute', fine ? 'Riprova' : 'Combatti ancora', A.esito.perche === 'porta' ? 'L’ariete ha sfondato Porta Castello e sono entrati.' : undefined);
        else { usciti = A.uomini.filter(u => !u.lato && !u.giocatore && u.stato !== 'caduto').map(u => u.tipo); apriMenu('Le mura hanno tenuto', 'Segui la sortita', `L’assalto è respinto e il campo nemico è colto di sorpresa. Escono con te i ${usciti.length} rimasti in piedi.`); menu.querySelector('[data-m=nuova]').hidden = true; } } }
    C.tocca();
  }
  function esci() { risanaPorta(); window.citta.porte.assedio(null); window.citta.porte.suNegata = null; if (S) S.chiudi(); vivo = false; persona = false; if (document.pointerLockElement) document.exitPointerLock(); if (ripristina) ripristina(); ASCOLTI.forEach(([n, f]) => removeEventListener(n, f, { capture: true })); document.removeEventListener('pointerlockchange', lascia); hud.remove(); menu.remove(); figure.forEach(f => f.togli()); C.scena.remove(scena); C.scena.onBeforeRender = primaRender; suoni.sottofondo(0); suoni.muto(true); scritta.remove(); document.body.classList.remove('in-assedio'); attivo = null; C.tocca(); if (fine) fine(vinta); }
  Object.assign(attivo, { in_avvio: false, guarda, esci, inPersona, fa, premi: (c, si) => si ? premuti.add(c) : premuti.delete(c), sguardo: (a, b) => { yaw = a; pitch = b; }, rotta: () => yaw });
  if (spedizione) { /* niente mura né accampamento: la scena è al castello, che si vede dall'alto finché non si parte */
    tendopoli.visible = false; menu.querySelector('[data-m=esci]').textContent = 'Torna indietro'; C.vai(spedizione.veduta.su, spedizione.veduta.dist, spedizione.veduta.az, .75, 0);
    scritta.hidden = true; sortita(); apriMenu(spedizione.titolo, spedizione.via); menu.querySelector('p').innerHTML = spedizione.presenta; menu.querySelector('[data-m=nuova]').hidden = true; requestAnimationFrame(ciclo); return; }
  if (fine) menu.querySelector('[data-m=alto]').hidden = true; /* la prova si fa sulle mura, non guardando */
  nuova(); guarda('fuori'); requestAnimationFrame(ciclo);
  /* porte della città chiuse finché dura l'assedio: si aprono solo a chi torna, e senza nemici vicini */
  window.citta.porte.assedio(() => A.uomini.filter(u => u.lato === 1 && u.stato !== 'caduto').map(u => [u.x, u.y]));
  window.citta.porte.suNegata = e => di('La porta resta chiusa: nemici vicini', 2.5);
  scritta.hidden = true;
  if (daSortita) { usciti = A.uomini.filter(u => !u.lato && !u.giocatore).map(u => u.tipo).filter((_, i) => i % 3); apriMenu('La sortita, 1151', 'Esci dalla porta', `Le mura hanno tenuto e il campo nemico è colto di sorpresa. Escono con te in ${usciti.length}.`); menu.querySelector('[data-m=nuova]').hidden = true; return; }
  apriMenu('La difesa del vicus, 1151', 'Sali sulle mura'); menu.querySelector('p').insertAdjacentHTML('afterbegin', 'Sei Giovanni di Martino. Arrivano quattro assalti: tieni il tratto. Alla tua sinistra c’è Porta Castello: se la battono con un ariete, va’ in fondo al tratto e fermate con le pietre chi lo spinge.<br><br><small>La porta del borgo è documentata; l’ariete e l’assalto in questo punto sono inventati: di come fu attaccata la città nel 1151 non abbiamo questi particolari.</small><br><br>');
}

$(`<style>body.in-assedio #gioco,body.in-assedio #testa,body.in-assedio #strum,body.in-assedio #scheda,body.in-assedio #eti,body.in-assedio #legenda,body.in-assedio #modi,body.in-assedio #passi,body.in-assedio footer{display:none!important}
#as-barra{position:fixed;left:10px;top:10px;right:10px;display:flex;flex-wrap:wrap;gap:8px;z-index:30}
#as-barra button,#as-barra output,#as-menu button{font:inherit;background:#111a33;color:#eef;border:1px solid #2c3a63;border-radius:8px;padding:8px 12px}
#as-barra[hidden],#as-gioco[hidden],#as-menu[hidden]{display:none}
#as-gioco{position:fixed;inset:0;pointer-events:none;z-index:25;color:#fff;font:16px system-ui,sans-serif;text-shadow:0 1px 3px #000}
#as-obiettivo{position:absolute;top:14px;left:0;right:0;text-align:center;font-size:18px}
#as-mappa{position:absolute;top:46px;left:50%;width:min(520px,70vw);height:22px;border-bottom:3px solid #fff9;transform:translateX(-50%)}
#as-mappa i{position:absolute;bottom:-2px;transform:translateX(-50%);font-style:normal}#as-mappa .s{color:#ffb347}#as-mappa .n{color:#ff5a4a;font-weight:700}#as-mappa .io{color:#7fd4ff;font-size:22px;font-weight:700}#as-mappa .r{color:#cfc8b8;font-size:11px}
#as-mirino{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:3px;background:#fffc}
#as-mirino.si{width:14px;height:14px;margin:-7px;border-radius:7px;background:none;border:3px solid #ff5a4a;box-sizing:border-box}
#as-minaccia{position:absolute;top:47%;color:#ff8a7a;font-size:22px;font-weight:700}#as-minaccia.sx{left:24px}#as-minaccia.dx{right:24px}#as-minaccia.dietro{top:auto;bottom:80px;left:0;right:0;text-align:center}
#as-mucchio{position:absolute;transform:translate(-50%,-100%);text-align:center;font-size:15px;line-height:1.1;color:#ffe9b0}#as-mucchio[hidden]{display:none}
#as-aiuto{position:absolute;left:0;right:0;top:60%;text-align:center}
#as-stato{position:absolute;left:16px;bottom:14px;display:flex;gap:18px;font-size:19px}
#as-carta{position:absolute;left:auto;top:auto;right:14px;bottom:34px;width:180px;height:180px}#as-rotta{position:absolute;right:14px;bottom:10px;width:180px;text-align:center;font-size:14px}
#as-botta{position:absolute;inset:0;box-shadow:inset 0 0 120px 40px #b01010;opacity:0}#as-botta.si{animation:as-botta .5s ease-out}@keyframes as-botta{from{opacity:1}to{opacity:0}}
#as-menu{position:fixed;inset:0;z-index:40;background:#0008;display:flex;align-items:center;justify-content:center;font:16px system-ui,sans-serif}
#as-menu>div{background:#111a33;color:#eef;border-radius:14px;padding:22px 26px;max-width:min(460px,90vw);display:flex;flex-direction:column;gap:10px;line-height:1.6}#as-menu h2{margin:0}#as-menu button{background:#1d2a52}</style>`, document.head);

const avvia = (fine, sped, daSortita) => entra(fine, sped, daSortita).catch(e => { attivo = null; document.body.classList.remove('in-assedio'); throw e; });
if (location.hash === '#assedio') { const attesa = setInterval(() => { if (!window.citta || !window.ui) return; clearInterval(attesa); setTimeout(() => avvia().catch(e => console.error(e)), 800); }, 200); }
window.assedio = { get stato() { return attivo; }, entra: avvia };
})();
