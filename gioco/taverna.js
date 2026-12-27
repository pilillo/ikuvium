/* La taverna: cercare un uomo fra gli avventori, e fare a pugni. Tutto INVENTATO: l'oste, gli avventori, la stanza.
   Rissa.crea({ seme }) sono le regole del pugilato, senza grafica (si provano in node); Taverna.apri(fine) è la scena:
   fine(true) preso, fine(false) andata male. Niente armi, niente sangue. */
(function (G) {
'use strict';
/* I tempi sono quelli di un uomo vero: un pugno si carica, arriva e rientra, e finché rientra si è scoperti.
   Conta la distanza d fra i due (metri). Il diritto si schiva di lato, la sventola gira attorno: si para, o si esce di misura. */
const MIEI = { sinistro: { tocca: .2, dura: .6, danno: 1, fiato: 1.15 }, destro: { tocca: .4, dura: 1.05, danno: 2, fiato: 1.9 } };
const SUOI = { diritto: { carica: [.5, .68], lancio: .16, rientro: .55, danno: 2, arriva: 1.3 }, sventola: { carica: [.8, 1], lancio: .24, rientro: .85, danno: 3, arriva: 1.24 } };
const ARRIVO = 1.42, FIATO = 8;
function rissa({ seme = 1, salute = 14, sua = 22 } = {}) {
  let s = seme % 2147483647 || 1; const caso = (a = 0, b = 1) => a + (s = s * 16807 % 2147483647) / 2147483647 * (b - a); caso(); caso();
  const io = { salute, max: salute, fiato: FIATO, colpo: null, coda: null, para: false, alta: 0, schiva: 0, lato: 0, intontito: 0 };
  const lui = { salute: sua, max: sua, stato: 'guardia', t: 1.8, dura: 1.8, lato: 1, tipo: 'diritto', doppio: false, preso: 1, saldo: 0, vuoti: 0 }, eventi = [];
  let esito = null, d = 1.9, spinta = 0; /* spinta: i centimetri che un colpo fa ancora arretrare */
  const vai = (stato, dura) => { lui.stato = stato; lui.t = lui.dura = dura; };
  const stanco = () => 1 - lui.salute / sua;
  const attesa = () => caso(.8, 1.9) + stanco() * .5;
  function attacca(svelto) { lui.tipo = caso() < .64 ? 'diritto' : 'sventola'; lui.lato = svelto ? -lui.lato : caso() < .5 ? -1 : 1; lui.doppio = !svelto && caso() < .28;
    vai('carica', caso(...SUOI[lui.tipo].carica) * (svelto ? .85 : 1) * (1 + stanco() * .25)); }
  const parte = nome => { const C = MIEI[nome], fiacco = io.fiato < C.fiato, k = fiacco ? 1.45 : 1; io.fiato = Math.max(0, io.fiato - C.fiato); io.coda = null; io.colpo = { nome, t: 0, tocca: C.tocca * k, dura: C.dura * k, fiacco, fatto: false }; };
  /* un pugno: se ce n'è già uno in corso si tiene a mente solo il prossimo, e solo verso la fine */
  function pugno(nome) { if (esito || io.intontito > 0 || io.schiva > .15) return false; const c = io.colpo; if (!c) { parte(nome); return true; } if (c.fatto && c.t > c.dura - .28) io.coda = nome; return false; }
  function schiva(lato) { if (esito || io.schiva > -.35 || io.intontito > 0 || io.fiato < .7 || io.colpo && !io.colpo.fatto) return false; io.colpo = io.coda = null; io.fiato -= .7; io.schiva = .46; io.lato = lato; return true; }
  function para(si) { io.para = !!si; }
  function arriva(c) { /* il mio pugno */
    const di = cosa => eventi.push({ chi: 'io', cosa, nome: c.nome });
    if (d > ARRIVO) return di('vuoto');
    const L = lui.stato, aperto = L === 'scoperto' || L === 'rientro' || L === 'colpito' && lui.dura > .6;
    if (!aperto && caso() < (L === 'guardia' ? (c.nome === 'destro' ? .62 : .52) : L === 'colpito' ? .3 : .15)) { di('parato'); if (L === 'guardia') lui.t = Math.min(lui.t, caso(.12, .4)); return; } /* chi para risponde */
    let danno = MIEI[c.nome].danno + (aperto ? 1 : 0); if (c.fiacco) danno = Math.max(.5, danno - 1);
    lui.salute = Math.max(0, lui.salute - danno); lui.preso = c.nome === 'sinistro' ? 1 : -1; di(danno > 2 ? 'pieno' : 'segno');
    if (!lui.salute) { esito = 'vinto'; vai('giu', 99); return; }
    if ((L === 'carica' || L === 'lancio') && c.nome === 'sinistro' && caso() < .6) return; /* un sinistro di rado ferma un braccio già partito */
    if (lui.saldo > 0 && danno < 3) { if (L !== 'guardia') return; lui.t = Math.min(lui.t, caso(.1, .35)); return; } /* incassato il primo, ai colpi leggeri tiene e risponde */
    lui.saldo = 1.6; vai('colpito', danno > 2 ? .85 : .45); spinta = danno * .07;
  }
  function tocca() { /* il suo */
    const C = SUOI[lui.tipo], di = cosa => eventi.push({ chi: 'lui', cosa, lato: lui.lato, nome: lui.tipo });
    if (d > C.arriva) { lui.vuoti++; di('vuoto'); return 'scoperto'; }
    if (lui.tipo === 'diritto' && io.schiva > 0) { di('schivato'); return 'scoperto'; }
    lui.vuoti = 0; let danno = C.danno;
    if (io.alta > .1) { const costo = lui.tipo === 'sventola' ? 2.4 : 1.5; if (io.fiato >= costo) { io.fiato -= costo; di('parato'); return 'rientro'; } io.fiato = 0; danno -= 1; } /* senza fiato la guardia cede */
    io.salute = Math.max(0, io.salute - danno); io.colpo = io.coda = null; io.intontito = danno > 2 ? .5 : .28; di('preso'); spinta = .08;
    if (!io.salute) esito = 'perso'; return 'rientro';
  }
  function passo(dt, moto = 0) {
    if (esito) return;
    io.intontito = Math.max(0, io.intontito - dt); io.schiva = Math.max(-1, io.schiva - dt);
    const c = io.colpo, su = io.para && !io.intontito && !(c && !c.fatto) && io.schiva <= 0; if (su && c) io.colpo = null;
    io.alta = su ? io.alta + dt : 0; io.fiato = Math.min(FIATO, io.fiato + (io.colpo ? .3 : su ? .55 : 1.35) * dt);
    if (io.colpo) { c.t += dt; if (!c.fatto) { if (d > 1.15) d -= .45 * dt; if (c.t >= c.tocca) { c.fatto = true; arriva(c); if (esito) return; } } if (c.t >= c.dura) { io.colpo = null; if (io.coda) parte(io.coda); } }
    { const q = Math.min(spinta, .9 * dt); spinta -= q; d += q; }
    d -= moto * (io.colpo || su ? .55 : 1.05) * dt;
    const L = lui.stato; lui.t -= dt; lui.saldo -= dt;
    if (L === 'guardia') { const m = d - 1.42; if (Math.abs(m) > .06) d -= Math.sign(m) * Math.min(Math.abs(m), (m > .4 ? .9 : .4) * dt); }
    else if (L === 'carica' && d > 1.12) d -= (.42 + Math.min(3, lui.vuoti) * .22) * dt; /* a chi scappa sempre, viene addosso */ else if (L === 'scoperto' && d > 1.1) d -= .25 * dt;
    d = Math.max(.98, Math.min(2.8, d)); if (lui.t > 0) return;
    if (L === 'guardia') { if (d < 1.7) attacca(false); else lui.t = .15; }
    else if (L === 'carica') vai('lancio', SUOI[lui.tipo].lancio);
    else if (L === 'lancio') { const dopo = tocca(); if (lui.doppio && dopo === 'rientro' && !esito) attacca(true); else vai(dopo, dopo === 'scoperto' ? caso(.85, 1.1) : SUOI[lui.tipo].rientro); }
    else vai('guardia', attesa());
  }
  return { io, lui, eventi, pugno, schiva, para, passo, get d() { return d; }, set d(v) { d = v; }, get esito() { return esito; } };
}
G.Rissa = { crea: rissa };
if (typeof document === 'undefined') return;

/* ---------- la scena ---------- */
const UOMINI = [ /* l'oste, l'uomo che si cerca (il terzo) e gli altri: si distinguono per cappuccio, barba, grembiule */
  { nome: 'l’oste', x: -2.6, y: -3.6, a: { tunica: '#8a7a5c', cappuccio: '#6a3f24', calze: '#4a3a2a', testa: 'cuffia', barba: 1, capelli: '#6a625a', grembiule: '#c5b694', corporatura: 1.18 }, dice: 'Quello che cerchi ha pagato con un cappuccio verde in testa. È ancora qui.' },
  { nome: 'il carrettiere', x: -2.35, y: .24, siede: true, a: { tunica: '#44577a', cappuccio: '#3d6a38', calze: '#5a4630', testa: 'cappuccio', barba: 0, grembiule: null, corporatura: 1.05 }, dice: 'Cappuccio verde? Lo porto anch’io. Ma quello ha la barba: io mi rado il sabato.', indizio: 'ha la barba' },
  { nome: 'il forestiero', x: 2.7, y: -2.2, a: { tunica: '#7a2a1e', cappuccio: '#2f5a34', calze: '#2a2a32', testa: 'cappuccio', barba: 1.3, grembiule: null, scala: 1.02, corporatura: 1.1 }, dice: 'Non so di chi parli. Lasciami bere.', lui: true },
  { nome: 'il conciapelli', x: 2.4, y: 1.74, siede: true, a: { tunica: '#a8803a', cappuccio: '#4d6a30', calze: '#3a2a22', testa: 'cuffia', barba: 1.2, capelli: '#8a5a30', grembiule: '#4a3020', scala: .97, corporatura: .95 }, dice: 'Quello che dici non ha il grembiule da bottega: le mani le ha pulite, di chi non lavora.', indizio: 'non porta grembiule' },
  { nome: 'il fornaio', x: .4, y: -3.9, a: { tunica: '#7d8288', cappuccio: '#b9b2a0', calze: '#8a3f2a', testa: 'capo', barba: .5, capelli: '#c08a3a', veste: 'corta', grembiule: '#e4dcc8', scala: .92, corporatura: .9 }, dice: 'L’ho visto giocare ai dadi e tirarsi su il cappuccio quando sei entrato.', indizio: 's’è coperto quando sei entrato' }
];
const STILE = `#tv{position:fixed;inset:0;z-index:60;background:#120c08;color:#fff;font:16px system-ui,sans-serif;text-shadow:0 1px 3px #000;touch-action:none}#tv canvas{display:block;width:100%;height:100%}
#tv .su{position:absolute;left:0;right:0;top:14px;text-align:center;font-size:18px;padding:0 10px}#tv .detto{position:absolute;left:50%;bottom:92px;transform:translateX(-50%);width:min(560px,92vw);text-align:center;background:#111a33e0;border:1px solid #2c3a63;border-radius:10px;padding:10px 14px}#tv .detto:empty{display:none}
#tv .tasti{position:absolute;left:0;right:0;bottom:36px;display:flex;justify-content:center;gap:8px;flex-wrap:wrap}#tv button{font:inherit;color:#eef;background:#1d2a52;border:1px solid #2c3a63;border-radius:8px;min-height:40px;padding:6px 14px;cursor:pointer;touch-action:none}
#tv .stato{position:absolute;left:14px;bottom:8px;display:flex;gap:18px;flex-wrap:wrap}#tv .velo{position:absolute;inset:0;background:#000b;display:flex;align-items:center;justify-content:center}#tv .velo>div{background:#111a33;border-radius:14px;padding:22px 26px;max-width:min(470px,90vw);display:flex;flex-direction:column;gap:10px;line-height:1.55;text-shadow:none}
#tv .botta{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 130px 40px #000;opacity:0}#tv [hidden]{display:none!important}`;
const carica = async (T3, id) => { const d = await window.QUALITA.carica(id); if (!d) return null; const b = atob(d.gz || d.glb), z = Uint8Array.from(b, c => c.charCodeAt(0)), dati = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer; return new Promise((ok, no) => new T3.GLTFLoader().parse(dati, '', ok, no)); };

function apri(fine) {
  if (document.getElementById('tv')) return; const T3 = window.THREE;
  if (!document.getElementById('tv-stile')) { const s = document.createElement('style'); s.id = 'tv-stile'; s.textContent = STILE; document.head.append(s); }
  const radice = document.createElement('div'); radice.id = 'tv'; radice.innerHTML = '<div class="su"></div><div class="detto"></div><div class="tasti"></div><div class="stato"></div><div class="botta"></div><div class="velo"><div></div></div>'; document.body.append(radice);
  const $ = c => radice.querySelector('.' + c), su = $('su'), detto = $('detto'), tasti = $('tasti'), stato = $('stato'), velo = $('velo');
  const R = new T3.WebGLRenderer({ antialias: true }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputEncoding = T3.sRGBEncoding; radice.prepend(R.domElement);
  const scena = new T3.Scene(); scena.background = new T3.Color('#120c08'); const cam = new T3.PerspectiveCamera(68, 1, .05, 60); cam.rotation.order = 'YXZ'; scena.add(cam);
  const col = c => new T3.Color(c).convertSRGBToLinear(), mat = c => new T3.MeshLambertMaterial({ color: col(c) });
  /* la stanza: muri d'intonaco macchiato con lo zoccolo di pietra; pavimento, mobili, camino, travi e roba appesa
     sono un modello (modelli/taverna_sala[_alta].js, da tools/blender/taverna.py) */
  const tela2d = (w_, h_, fa) => { const c = document.createElement('canvas'); c.width = w_; c.height = h_; let s_ = 5; fa(c.getContext('2d'), () => (s_ = s_ * 16807 % 2147483647) / 2147483647); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; };
  const intonaco = largo => tela2d(1024, 384, (g, caso) => { const m = 1024 / largo, alto = 384 / 3.2;
    g.fillStyle = '#b29a75'; g.fillRect(0, 0, 1024, 384);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${caso() < .55 ? '70,50,30' : '235,215,180'},${caso() * .1})`; const r = caso() * 5 + 1; g.beginPath(); g.ellipse(caso() * 1024, caso() * 384, r, r * (.4 + caso()), caso() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 26; i++) { const x = caso() * 1024, y = caso() < .5 ? caso() * 90 : 250 + caso() * 110, r = 25 + caso() * 80, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(60,40,22,${.14 + caso() * .22})`); q.addColorStop(1, 'rgba(60,40,22,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    /* lo zoccolo di pietre irregolari nella malta, e qualche squarcio dove l'intonaco è caduto */
    const sasso = (x, y, a, b, scuro) => { const t = (78 + caso() * 62) * scuro; g.fillStyle = `rgb(${t | 0},${t * .89 | 0},${t * .72 | 0})`; g.beginPath(); const n = 8;
      for (let k = 0; k < n; k++) { const u = k / n * Math.PI * 2, c = Math.cos(u), d = Math.sin(u), q = .82 + caso() * .24; const px = x + a / 2 + Math.sign(c) * Math.pow(Math.abs(c), .6) * a / 2 * q, py = y + b / 2 + Math.sign(d) * Math.pow(Math.abs(d), .6) * b / 2 * q; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); g.fill();
      for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${caso() < .5 ? '35,25,15' : '200,180,145'},${caso() * .22})`; g.fillRect(x + a * (.1 + caso() * .8), y + b * (.15 + caso() * .7), 1 + caso() * 5, 1 + caso() * 3); } };
    const orlo = 384 - .8 * alto; g.fillStyle = '#857254'; g.beginPath(); g.moveTo(0, 384); g.lineTo(0, orlo); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, orlo + (caso() - .5) * 12); g.lineTo(1024, 384); g.fill();
    for (let y = orlo + 6; y < 384;) { const h = (.14 + caso() * .1) * alto; for (let x = -caso() * .3 * m; x < 1024;) { const a = (.16 + caso() * .36) * m; sasso(x, y + (caso() - .5) * 5, a - 3, h - 3 - caso() * 5, 1); x += a; } y += h; }
    for (let i = 0; i < 2; i++) { const x0 = 80 + caso() * 820, y0 = 60 + caso() * 110; g.fillStyle = '#8a7756'; g.beginPath(); for (let k = 0; k < 14; k++) { const u = k / 14 * Math.PI * 2, q = .6 + caso() * .5; g.lineTo(x0 + Math.cos(u) * 62 * q, y0 + Math.sin(u) * 40 * q); } g.fill();
      for (const [dx, dy, a, b] of [[-38, -22, 36, 20], [2, -24, 30, 19], [-48, -1, 30, 21], [-15, -2, 40, 20], [27, -3, 24, 19], [-30, 20, 34, 16], [8, 19, 26, 15]]) if (caso() < .85) sasso(x0 + dx, y0 + dy, a, b, 1.08); } });
  for (const [x, z, largo, giro] of [[0, -5, 8.4, 0], [0, 5, 8.4, Math.PI], [-4.2, 0, 10, Math.PI / 2], [4.2, 0, 10, -Math.PI / 2]]) { const o = new T3.Mesh(new T3.PlaneGeometry(largo, 3.2), new T3.MeshLambertMaterial({ map: intonaco(largo) })); o.position.set(x, 1.6, z); o.rotation.y = giro; scena.add(o); }
  { const o = new T3.Mesh(new T3.PlaneGeometry(8.4, 10), new T3.MeshLambertMaterial({ color: col('#3a2819') })); o.position.y = 3.24; o.rotation.x = Math.PI / 2; scena.add(o); }
  { const o = new T3.Mesh(new T3.PlaneGeometry(8.4, 10), new T3.MeshBasicMaterial({ color: col('#140d08') })); o.position.y = -.055; o.rotation.x = -Math.PI / 2; scena.add(o); }
  /* la porta, sul muro di fondo dalla parte di chi entra */
  { const LEGNO = mat('#4a3220'), FERRO = mat('#2e2c29'), pz = (m, x, y, z, a, b, c) => { const o = new T3.Mesh(new T3.BoxGeometry(a, b, c), m); o.position.set(x, y, z); scena.add(o); };
    for (let i = 0; i < 6; i++) pz(LEGNO, -.5 + i * .2, 1.05, 4.96, .19, 2.1, .05 + (i % 2) * .008); for (const y of [.35, 1.6]) pz(FERRO, 0, y, 4.925, 1.18, .07, .02); for (const x of [-.68, .68]) pz(mat('#8a7c66'), x, 1.1, 4.95, .14, 2.3, .1); pz(mat('#8a7c66'), 0, 2.3, 4.95, 1.5, .18, .1); }
  carica(T3, 'taverna_sala').then(g => { if (!g || !vivo) return; g.scene.traverse(o => { if (o.isMesh) { const m = o.material; if (m.map) m.map.anisotropy = 4; if (m.roughness !== undefined) { m.roughness = .95; m.metalness = 0; } } }); scena.add(g.scene); }).catch(e => console.error('sala: ' + e.message));
  /* le fiamme: lingue di luce che ondeggiano, nel camino e sulle candele */
  const bagliore = (dentro, fuori) => tela2d(64, 128, g => { const q = g.createRadialGradient(32, 92, 2, 32, 80, 50); q.addColorStop(0, dentro); q.addColorStop(.45, fuori); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(46, 45, 62, 70, 56, 96); g.bezierCurveTo(50, 122, 14, 122, 8, 96); g.bezierCurveTo(2, 70, 20, 45, 32, 2); g.fill(); });
  const LINGUA = bagliore('rgba(255,244,190,1)', 'rgba(255,135,30,.85)'), fiamme = [];
  const fiamma = (x, y, z, l, h) => { const o = new T3.Sprite(new T3.SpriteMaterial({ map: LINGUA, blending: T3.AdditiveBlending, depthWrite: false, transparent: true })); o.center.set(.5, .12); o.position.set(x, y, z); o.scale.set(l, h, 1); o.userData = { l, h, f: fiamme.length * 1.7 }; scena.add(o); fiamme.push(o); };
  for (let i = 0; i < 6; i++) fiamma(-1.14 + i * .095, .17 + (i % 2) * .05, -4.6 + (i % 3) * .05, .2, .32 + (i % 3) * .1);
  for (const [x, z] of [[-2, .9], [2, -1.2], [2.1, 2.4], [-1.9, 3]]) fiamma(x + .06, .945, z - .08, .03, .075);
  for (let a = 0; a < 6; a++) fiamma(Math.cos(a * 1.047) * .42, 2.63, .8 + Math.sin(a * 1.047) * -.42, .03, .075);
  scena.add(new T3.HemisphereLight(0xffe2bb, 0x2a1a0e, .5)); const fuoco = new T3.PointLight(0xff8a35, 1.5, 9, 1.4); fuoco.position.set(-.9, .75, -4.3); scena.add(fuoco);
  for (const [x, y, z, i] of [[0, 2.55, .8, .75], [2.2, 1.5, -1.2, .35], [-1.9, 1.5, 3, .35], [-3, 2.1, -2.6, .35], [2, 2.2, 3, .3]]) { const l = new T3.PointLight(0xffbe72, i, 7); l.position.set(x, y, z); scena.add(l); }
  /* gli avventori */
  const seduto = ruota => { for (const [l, lato] of [['s', -1], ['d', 1]]) { ruota('anca_' + l, 1.5, 0, lato * .12, 'ZXY'); ruota('ginocchio_' + l, -1.5); ruota('piede_' + l, 0); ruota('spalla_' + l, .5, 0, lato * .12, 'ZXY'); ruota('gomito_' + l, 1.05); } ruota('busto', -.1); };
  const metti = g => { const u = g.u; g.f.gesto = u.siede ? seduto : null; g.f.gruppo.position.set(u.x, u.siede ? -.4 : 0, u.y); g.f.gruppo.rotation.set(0, u.siede ? Math.PI : Math.atan2(u.x, u.y), 0); };
  const gente = UOMINI.map(u => { const f = window.creaFiguraAlta(T3); f.sempreAlta = true; f.vesti({ calze: '#3f382c', capelli: '#2b1c10', ...u.a }); f.gruppo.visible = true; scena.add(f.gruppo); const g = { u, f, chiesto: false }; metti(g); return g; });
  const pugni = [new T3.Group(), new T3.Group()]; pugni.forEach(g => { g.visible = false; cam.add(g); });
  carica(T3, 'pugni').then(g => { if (!g) return; ['pugno_s', 'pugno_d'].forEach((n, i) => { const o = g.scene.getObjectByName(n); if (o) { pugni[i].add(o); o.traverse(m => { m.frustumCulled = false; if (m.material) m.material = new T3.MeshLambertMaterial({ map: m.material.map, vertexColors: m.material.vertexColors, color: m.material.color }); }); } }); }).catch(e => console.error('pugni: ' + e.message));

  const libero = (x, z, tranne) => Math.abs(x) < 3.8 && Math.abs(z) < 4.6 && !gente.some(g => g !== tranne && Math.hypot(g.u.x - x, g.u.y - z) < .6) && ![[-2, .9], [2, -1.2], [2.1, 2.4], [-1.9, 3]].some(([a, b]) => Math.abs(x - a) < .85 && z > b - .6 && z < b + .95) && !(x < -1.4 && z < -2.4) && !(x > -2.1 && x < .4 && z < -3.9) && !(x > 2.9 && z < -1.6) && !(x < -3.1 && z > 3.4);
  /* stato della scena */
  const io = { x: 0, z: 4.2, yaw: 0, pitch: -.04 }, premuti = new Set();
  let fase = 'patti', indizi = [], errori = 0, presso = null, M = null, avversario = null, vivo = true, prima = performance.now(), ultimo = '', scarto = 0, seme = 1 + Date.now() % 9973, scritta = '';
  const dire = t => { if (detto.dataset.t !== t) detto.innerHTML = detto.dataset.t = t; };
  let suoni = null; const muta = () => window.ambiente && !window.ambiente.acceso;
  { const crea = () => { if (vivo && window.Suoni) suoni = window.Suoni.crea(); }; if (window.Suoni) crea(); else { const c = document.createElement('script'); c.src = 'gioco/suoni.js'; c.onload = crea; document.head.append(c); } }
  const suona = (nome, d) => { if (!suoni || muta()) return; suoni.sblocca(); suoni.evento(nome, d, 0); };
  const bottoni = (...v) => { const chiave = v.map(x => x[0]).join(); if (chiave === scritta) return; scritta = chiave; tasti.innerHTML = ''; for (const [t, giu, su_] of v) { const b = document.createElement('button'); b.textContent = t; b.onpointerdown = e => { e.preventDefault(); giu(); }; b.onpointerup = b.onpointerleave = () => su_ && su_(); tasti.append(b); } };
  const riparo = window.Riparo.crea(velo);
  const cartello = (titolo, testo, voci) => { velo.hidden = false; const d = velo.firstChild; d.innerHTML = `<h2 style="margin:0">${titolo}</h2><div>${testo}</div>`; for (const [t, f, uscita] of voci) { const b = document.createElement('button'); b.textContent = t; if (uscita) b.dataset.uscita = ''; b.onclick = () => { velo.hidden = true; f(); }; d.append(b); } riparo.apri(); premuti.clear(); if (document.pointerLockElement) document.exitPointerLock(); };
  function chiudi(esito) { if (!vivo) return; vivo = false; removeEventListener('keydown', tasto, true); removeEventListener('keyup', tasto, true); removeEventListener('pointerup', lascia); removeEventListener('blur', perso); suoni && suoni.muto(true); if (document.pointerLockElement) document.exitPointerLock(); gente.forEach(g => g.f.gruppo.removeFromParent()); R.dispose(); R.forceContextLoss(); radice.remove(); if (fine) fine(esito); }
  const cerca = () => { fase = 'cerca'; dire('Domanda in giro. <b>W A S D</b> per muoverti, trascina o frecce per guardare.'); };
  function chiedi() { if (!presso) return; const g = presso, u = g.u; g.chiesto = true; if (u.indizio && !indizi.includes(u.indizio)) indizi.push(u.indizio); if (!indizi.length) indizi.push('ha un cappuccio verde'); else if (u === UOMINI[0] && !indizi.includes('ha un cappuccio verde')) indizi.unshift('ha un cappuccio verde'); dire(`<b>${u.nome[0].toUpperCase() + u.nome.slice(1)}:</b> «${u.dice}»`); }
  function accusa() {
    if (!presso) return; const u = presso.u;
    if (!u.lui) { errori++; if (errori > 1) return cartello('Ti mettono alla porta', 'Due innocenti accusati in una sera: l’oste non ne vuole sapere, e l’uomo intanto è uscito dal retro.', [['Riprova', () => ricomincia()], ['Lascia perdere', () => chiudi(false), true]]); dire(`<b>${u.nome}:</b> «Io? Guardami bene, e poi chiedi scusa.» Un altro sbaglio e ti buttano fuori.`); return; }
    avversario = presso; fase = 'patti2';
    cartello('È lui', '«E va bene. Se mi vuoi, mi porti via a braccia.» Posa il boccale: niente coltelli, a mani nude.<br><br><b>clic sinistro</b> o <b>J</b>: pugno sinistro, svelto<br><b>clic destro</b> o <b>K</b>: pugno destro, lento e pesante<br><b>spazio</b>, tenuto: guardia alta (costa fiato)<br><b>W S</b>: avanti e indietro · <b>A D</b>: scarto di lato<br><br>Guardagli le spalle. Il pugno diritto si scansa di lato; quello largo gira attorno, e si para o si esce di misura. Quando manca, resta scoperto.', [['Su le mani', rissaAl]]);
  }
  /* l'avversario stringe i pugni: il corpo ha le mani aperte, che si chiudono nel polso, e al loro posto vanno i pugni modellati */
  function stringi(f) {
    if (f.pugni || !pugni[1].children.length) return; let pelle = null; f.gruppo.traverse(o => { if (!pelle && o.isSkinnedMesh && o.skeleton.bones.some(b => b.name === 'mano_d')) pelle = o; }); if (!pelle) return; f.pugni = [];
    const riposo = n => { const i = pelle.skeleton.bones.findIndex(b => b.name === n); return i < 0 ? null : { osso: pelle.skeleton.bones[i], inv: pelle.skeleton.boneInverses[i], pos: new T3.Vector3().setFromMatrixPosition(pelle.skeleton.boneInverses[i].clone().invert()) }; };
    [['s', -1], ['d', 1]].forEach(([l, s_], i) => { const go = riposo('gomito_' + l), ma = riposo('mano_' + l), c = new T3.Vector3(s_ * .16, -.17, -.46), V3 = (...v) => new T3.Vector3(...v).normalize(); if (!go || !ma) return;
      const base = (a, b) => { const z = new T3.Vector3().crossVectors(a, b).normalize(), y = new T3.Vector3().crossVectors(z, a).normalize(); return new T3.Matrix4().makeBasis(a, y, z); };
      const braccio = ma.pos.clone().sub(go.pos).normalize(), da = base(V3(-s_ * .14, .31, -.42), V3(-s_ * .25, .9, -.35)), a = base(braccio, V3(0, 0, -1));
      const M4 = new T3.Matrix4().setPosition(ma.pos.clone().addScaledVector(braccio, .07)).multiply(a).multiply(da.invert()).multiply(new T3.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
      pugni[i].children[0].updateMatrixWorld(true); const radice_ = pugni[i].matrixWorld.clone().invert();
      pugni[i].traverse(o => { if (!o.isMesh) return; const m = new T3.Matrix4().multiplyMatrices(radice_, o.matrixWorld), P = o.geometry.attributes.position, I = o.geometry.index, v = new T3.Vector3(), tieni = [];
        const dentro = k => v.fromBufferAttribute(P, k).applyMatrix4(m).distanceTo(c) < .088, n = I ? I.count : P.count;
        for (let k = 0; k < n; k += 3) { const t = [0, 1, 2].map(q => I ? I.getX(k + q) : k + q); if (t.every(dentro)) tieni.push(...t); } if (!tieni.length) return;
        const g = o.geometry.clone(); g.setIndex(tieni); const mesh = new T3.Mesh(g, o.material); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.matrix.copy(go.inv).multiply(M4).multiply(m); go.osso.add(mesh); f.pugni.push(mesh); });
      ma.osso.scale.setScalar(.02); });
  }
  /* la posa di chi sta di fronte: ogni stato dice dove vanno le ossa, e le ossa ci arrivano con il loro peso, mai di scatto */
  const OSSA = ['bx', 'by', 'tx', 'ty', 'ssx', 'ssz', 'sg', 'dsx', 'dsz', 'dg', 'as', 'gs', 'ad', 'gd', 'az', 'giu', 'ssy', 'dsy'];
  const GUARDIA = { bx: -.16, by: -.2, tx: .1, ty: .16, ssx: 1.05, ssz: .36, sg: 1.85, dsx: .8, dsz: .42, dg: 2.15, as: .44, gs: -.52, ad: -.12, gd: -.5, az: .1, giu: 0, ssy: 0, dsy: 0 };
  const corpo = { ora: { ...GUARDIA }, vel: Object.fromEntries(OSSA.map(n => [n, 0])), passi: 0, forza: 0 };
  function mira(L, t) { const p = { ...GUARDIA }, k = L.dura ? 1 - Math.max(0, L.t) / L.dura : 1, l = L.lato > 0 ? 'd' : 's', g = L.lato, largo = L.tipo === 'sventola', affanno = 1 - L.salute / L.max;
    const resp = Math.sin(t * (2.2 + affanno * 2.4)); p.bx += resp * (.012 + affanno * .035) - affanno * .1; p.ssx += resp * .03 - affanno * .22; p.dsx -= resp * .03 + affanno * .16; p.as += Math.sin(t * 3.1) * .035; p.gs -= Math.sin(t * 3.1) * .05; p.ad += Math.sin(t * 3.1 + 1) * .03; p.gd -= Math.sin(t * 3.1 + 1) * .05;
    if (L.stato === 'carica') { const q = Math.min(1, k * 1.5); /* la spalla va indietro, il peso sulla gamba dietro */
      p.by = -g * (largo ? .8 : .5) * q; p.ty = g * (largo ? .6 : .38) * q; p.gd -= .16 * q; p[l + 'sx'] = largo ? .15 : .1; p[l + 'sz'] = largo ? 1.15 : .3; p[l + 'g'] = largo ? 1.25 : 2.1; }
    else if (L.stato === 'lancio' || L.stato === 'scoperto' && k < .3 || L.stato === 'rientro' && k < .16) { /* tutto il corpo dietro al pugno */
      p.by = g * (largo ? .75 : .62); p.ty = -g * .45; p.bx = -.34; p.as = .66; p.gs = -.62; p.ad = -.4; p.gd = -.2; p[l + 'sy'] = -g * (largo ? .34 : .24); p[l + 'sx'] = largo ? 1.85 : 2.25; p[l + 'sz'] = largo ? .6 : 0; p[l + 'g'] = largo ? .85 : .08; }
    else if (L.stato === 'scoperto') { p.bx = -.42; p.by = g * .45; p.tx = .22; p.ssx = .5; p.dsx = .45; p.ssz = p.dsz = .35; p.sg = p.dg = 1; p.gs = -.75; p.as = .62; }
    else if (L.stato === 'colpito') { const f = L.dura > .6 ? 1 : .6, q = k < .55 ? 1 : .5; p.bx = .2 * f * q; p.by = -L.preso * .4 * f * q; p.tx = .38 * f * q; p.ty = -L.preso * .7 * f * q; p.ssx = .6; p.dsx = .5; p.ssz = p.dsz = .32 * f; p.sg = 1.5; p.dg = 1.6; p.ad = -.3; p.gd = -.35; }
    else if (L.stato === 'giu') { const a = 99 - L.t; /* barcolla, poi le gambe cedono e si siede a terra: alza una mano */
      if (a < .55) Object.assign(p, { bx: .26, by: -L.preso * .5, tx: .4, ty: -L.preso * .5, ssx: .35, dsx: .3, ssz: .6, dsz: .6, sg: .6, dg: .6, as: .5, gs: -.75, ad: -.25, gd: -.6 });
      else Object.assign(p, { bx: a < 1.3 ? .3 : .1, by: .1, tx: a < 1.5 ? .1 : -.22, ty: .1, ssx: a < 1.7 ? .3 : 1.25, ssz: .25, sg: a < 1.7 ? .5 : .75, dsx: -.55, dsz: .3, dg: .12, as: 1.75, gs: -.62, ad: 1.62, gd: -.5, az: .2, giu: 1 }); }
    return p; }
  const MORSA = { guardia: 11, carica: 11, lancio: 42, scoperto: 11, rientro: 12, colpito: 24, giu: 7 };
  function muovi(dt, t) { const L = M.lui, p = mira(L, t), w = MORSA[L.stato]; /* molle smorzate: partono piano e si fermano piano */
    for (let r = dt; r > 0; r -= .008) { const h = Math.min(.008, r); for (const n of OSSA) { corpo.vel[n] += (w * w * (p[n] - corpo.ora[n]) - 2 * w * .88 * corpo.vel[n]) * h; corpo.ora[n] += corpo.vel[n] * h; } } }
  function gestoRissa(ruota) { const o = corpo.ora, a = Math.sin(corpo.passi) * .2 * corpo.forza, su = f => Math.max(0, Math.cos(corpo.passi + f)) * .38 * corpo.forza;
    const as = o.as + a, ad = o.ad - a, gs = o.gs - su(0), gd = o.gd - su(Math.PI);
    ruota('busto', o.bx * .6, o.by * .5); ruota('petto', o.bx * .4, o.by * .5); ruota('collo', o.tx * .4, o.ty * .4); ruota('testa', o.tx * .6, o.ty * .6);
    for (const [l, g, A, K] of [['s', -1, as, gs], ['d', 1, ad, gd]]) { ruota('anca_' + l, A, 0, g * o.az, 'ZXY'); ruota('ginocchio_' + l, K); ruota('piede_' + l, -(A + K) * (1 - o.giu)); ruota('spalla_' + l, o[l + 'sx'], o[l + 'sy'], g * o[l + 'sz'], 'YZX'); ruota('gomito_' + l, Math.max(.05, o[l + 'g'])); }
    const alto = (A, K) => .43 * Math.cos(A) + .4 * Math.cos(A + K), piedi = Math.max(alto(as, gs), alto(ad, gd)) - .83; /* i piedi restano a terra */
    avversario.f.gruppo.position.y = piedi + (-.74 - piedi) * Math.max(0, Math.min(1, o.giu)); }
  /* chi si muove, si muove davvero: la stanza ha i tavoli, e a ridosso di un tavolo non si arretra più */
  const posto = { x: 0, z: 0, verso: 0, scarto: 0 };
  let scossa = 0, piega = 0, ondeggia = 0, fermo_ = 0;
  function rissaAl() { fase = 'rissa'; M = rissa({ seme: seme++ }); scritta = '*'; dire(''); avversario.f.gruppo.rotation.set(0, Math.PI, 0);
    Object.assign(posto, { x: 0, z: -.3, scarto: 0 }); Object.assign(corpo.ora, GUARDIA); for (const n of OSSA) corpo.vel[n] = 0; corpo.forza = 0; scossa = piega = scarto = 0;
    io.x = 0; io.z = posto.z + M.d; io.yaw = 0; io.pitch = -.1; posto.verso = Math.PI; pugni.forEach(p => { p.visible = true; }); avversario.f.gesto = gestoRissa; suona('voce', 2); }
  function scontro(dt, t) {
    const L = M.lui, Io = M.io, avanti = (premuti.has('KeyW') || premuti.has('ArrowUp') || premuti.has('avanti')) - (premuti.has('KeyS') || premuti.has('ArrowDown') || premuti.has('indietro'));
    if (L.stato === 'giu' && 99 - L.t > 1.5) apriMani(avversario.f); else stringi(avversario.f); M.para(premuti.has('Space') || premuti.has('para')); const prima_ = L.stato, d0 = M.d; if (!M.esito) M.passo(dt, avanti); else { L.t -= dt; if (Io.colpo && (Io.colpo.t += dt) >= Io.colpo.dura) Io.colpo = null; }
    if (L.stato === 'lancio' && prima_ === 'carica') { suona('fendente', M.d); }
    /* chi ha cambiato la distanza: prima quel che ho camminato io, il resto lui */
    let ux = Math.sin(io.yaw), uz = -Math.cos(io.yaw); const mio = M.esito ? 0 : avanti * (Io.colpo || Io.alta ? .55 : 1.05) * dt + (Io.colpo && !Io.colpo.fatto ? .45 * dt : 0), gira = Io.schiva > 0 ? Io.lato * 1.15 : 0;
    const prova = (o, x, z) => { if (libero(x, z, avversario)) { o.x = x; o.z = z; } }; const pz0 = posto.x, pz1 = posto.z, ix = io.x, iz = io.z;
    prova(io, io.x + ux * mio - uz * gira * dt, io.z + uz * mio + ux * gira * dt);
    const suo = d0 - mio - M.d + (L.stato === 'giu' && 99 - L.t < .7 ? -.55 * dt : 0); prova(posto, posto.x - ux * suo, posto.z - uz * suo);
    let dx = posto.x - io.x, dz = posto.z - io.z; const dist = Math.hypot(dx, dz) || 1;
    if (!M.esito) M.d = Math.max(.98, dist); if (dist < .97) { prova(io, posto.x - dx / dist * .98, posto.z - dz / dist * .98); }
    /* gli occhi seguono lui, lui segue me ma con ritardo: dopo uno scarto deve rigirarsi */
    const gira_ = (da, a, v) => da + Math.max(-v * dt, Math.min(v * dt, Math.atan2(Math.sin(a - da), Math.cos(a - da)))); dx = posto.x - io.x; dz = posto.z - io.z;
    io.pitch += ((L.stato === 'giu' && 99 - L.t > .5 ? -.5 : -.1) - io.pitch) * Math.min(1, dt * 2.5); io.yaw = gira_(io.yaw, Math.atan2(dx, -dz), 3.2); if (!M.esito) posto.verso = gira_(posto.verso, Math.atan2(dx, dz), L.stato === 'guardia' ? 2.6 : L.stato === 'carica' ? 1.3 : .3);
    const g = avversario.f.gruppo, vel = Math.hypot(posto.x - pz0, posto.z - pz1) / Math.max(dt, .001); g.position.x = posto.x; g.position.z = posto.z; g.rotation.y = posto.verso;
    corpo.forza += (Math.min(1, vel / .4) * (L.stato === 'giu' ? .4 : 1) - corpo.forza) * Math.min(1, dt * 8); corpo.passi += dt * (4 + vel * 7) * Math.min(1, corpo.forza * 3); muovi(dt, t / 1000);
    ondeggia += Math.hypot(io.x - ix, io.z - iz) * 7;
    while (M.eventi.length) { const e = M.eventi.shift();
      if (e.chi === 'io') { suona({ vuoto: 'fendente', parato: 'pugno_parato', segno: 'pugno', pieno: 'pugno' }[e.cosa], M.d); if (e.cosa === 'pieno') { suona('voce', M.d); scossa = Math.max(scossa, .25); } else if (e.cosa !== 'vuoto') scossa = Math.max(scossa, .12); }
      else { if (e.cosa === 'preso') { suona('pugno', .5); scossa = 1; piega = (e.lato > 0 ? 1 : -1) * (e.nome === 'sventola' ? 1.3 : .7); } else if (e.cosa === 'parato') { suona('pugno_parato', .5); scossa = .45; }
        if (e.cosa === 'preso' || e.cosa === 'parato') { const b = $('botta'); b.style.transition = 'none'; b.style.opacity = e.cosa === 'preso' ? 1 : .3; requestAnimationFrame(() => { b.style.transition = 'opacity .7s'; b.style.opacity = 0; }); } } }
    if (M.esito === 'vinto' && 99 - L.t >= .95 && !fermo_) { fermo_ = 1; suona('a_terra', 1.5); }
    if (Io.fiato < 1.5 && !M.esito) dire('Sei senza fiato: stai lontano e respira.'); else dire('');
    su.textContent = '';
    if (M.esito === 'perso') { giuIo = Math.min(1, giuIo + dt * 1.6); if (giuIo >= 1) cartello('Sei a terra', 'Ti ha steso, e quando ti rialzi la porta sbatte ancora.', [['Riprova', () => rissaAl()], ['Lascia perdere', () => chiudi(false), true]]); } else giuIo = 0;
    if (M.esito === 'vinto' && 99 - L.t > 3.2) cartello('Basta così', '«Fermo, fermo! Pago.» Lo tiri su per il bavero: stasera il conto torna.', [['Continua', () => chiudi(true)]]);
    if (M.esito !== 'vinto') fermo_ = 0;
  }
  let giuIo = 0; const tocco = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  /* le mie braccia: caricano indietro, partono dritte (o larghe, il destro), restano un attimo e rientrano */
  const liscio = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const braccia = [0, 1].map(() => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }));
  function mieBraccia(dt, t) { const Io = M.io, c = Io.colpo;
    pugni.forEach((p, i) => { const s_ = i ? 1 : -1, v = braccia[i], su_ = Io.alta > 0 ? 1 : 0, giu = Io.intontito > 0 ? 1 : 0, stanco = 1 - Io.fiato / 8, affanno = Math.sin(t / 1000 * (2.4 + stanco * 3) + i * .5) * (.005 + stanco * .009);
      const q = { x: -s_ * (su_ * .075 - giu * .05), y: su_ * .125 - giu * .08 - (M.esito === 'vinto' && M.lui.t < 98 ? .3 : 0) - stanco * .03 * (1 - su_) + affanno + Math.abs(Math.sin(ondeggia)) * .006, z: (i ? .035 : -.035) + su_ * .06, rx: su_ * .12, ry: 0, rz: s_ * su_ * .1 }; let w = 13;
      if (c && (c.nome === 'destro') === !!i) { const h = c.t / c.tocca, forte = i ? 1 : .8; w = 40;
        const ind = liscio(h / .5) * (1 - liscio((h - .5) / .5)), av = c.fatto ? 1 - liscio((c.t - c.tocca - .05) / (c.dura - c.tocca - .1)) : liscio((h - .45) / .55);
        q.x += s_ * ind * .05 * forte - s_ * av * .15; q.y += -ind * .04 + av * .17; q.z += ind * .12 * forte - av * .4; q.rz += -s_ * av * .5; q.ry += s_ * av * .16; q.rx += av * .1; }
      const k = 1 - Math.exp(-dt * w); for (const n in q) v[n] += (q[n] - v[n]) * k;
      /* gira attorno al pugno, che sta a (±.16, -.17, -.46) */
      p.rotation.set(v.rx, v.ry, v.rz); const c_ = new T3.Vector3(s_ * .16, -.17, -.46), r = c_.clone().applyEuler(p.rotation); p.position.set(c_.x - r.x + v.x, c_.y - r.y + v.y, c_.z - r.z + v.z); }); }
  function colpisci(nome) { if (fase === 'rissa' && velo.hidden) M.pugno(nome); }
  const schivata = l => { if (fase === 'rissa' && velo.hidden && M.schiva(l)) suona('scarto', 1); };
  function apriMani(f) { if (!f || !f.pugni) return; f.pugni.forEach(m => m.removeFromParent()); f.pugni = null; f.gruppo.traverse(o => { if (o.isBone && /^mano_/.test(o.name)) o.scale.setScalar(1); }); }
  function ricomincia() { apriMani(avversario && avversario.f); errori = 0; indizi = []; fase = 'cerca'; M = null; scarto = 0; pugni.forEach(p => { p.visible = false; }); gente.forEach(g => { g.chiesto = false; metti(g); }); io.x = 0; io.z = 4.2; io.yaw = 0; io.pitch = -.04; cerca(); }

  function tasto(e) { const giu = e.type === 'keydown'; if (!/^(Key[WASDEFJK]|Arrow|Space|Escape)/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation();
    if (!velo.hidden) return;
    if (e.code === 'Escape') { if (giu) cartello('Pausa', 'La taverna aspetta.', [['Riprendi', () => {}], ['Esci dalla taverna', () => chiudi(null), true]]); return; }
    giu ? premuti.add(e.code) : premuti.delete(e.code); if (!giu || e.repeat) return;
    if (fase === 'cerca') { if (e.code === 'KeyE') chiedi(); if (e.code === 'KeyF') accusa(); }
    else if (fase === 'rissa') { if (e.code === 'KeyJ') colpisci('sinistro'); if (e.code === 'KeyK') colpisci('destro'); if (e.code === 'KeyA' || e.code === 'ArrowLeft') schivata(-1); if (e.code === 'KeyD' || e.code === 'ArrowRight') schivata(1); } }
  addEventListener('keydown', tasto, true); addEventListener('keyup', tasto, true);
  let trascina = null;
  R.domElement.addEventListener('contextmenu', e => e.preventDefault());
  R.domElement.addEventListener('pointerdown', e => { e.preventDefault(); trascina = [e.clientX, e.clientY]; if (fase === 'rissa') { colpisci(e.button === 2 || e.ctrlKey ? 'destro' : 'sinistro'); } });
  const lascia = () => { trascina = null; }, perso = () => premuti.clear(); addEventListener('pointerup', lascia); addEventListener('blur', perso);
  R.domElement.addEventListener('pointermove', e => { if (!trascina || fase !== 'cerca') return; io.yaw += (e.clientX - trascina[0]) * .005; io.pitch = Math.max(-.8, Math.min(.6, io.pitch - (e.clientY - trascina[1]) * .004)); trascina = [e.clientX, e.clientY]; });

  let w = 0, h = 0;
  function ciclo(t) {
    if (!vivo) return; requestAnimationFrame(ciclo); const dt = Math.min(.05, Math.max(0, (t - prima) / 1000)); prima = t;
    if (radice.clientWidth !== w || radice.clientHeight !== h) { w = radice.clientWidth; h = radice.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const fermo = !velo.hidden;
    if (fase === 'cerca' && !fermo) {
      io.yaw += (premuti.has('ArrowRight') - premuti.has('ArrowLeft')) * 2.2 * dt;
      const av = (premuti.has('KeyW') || premuti.has('ArrowUp')) - (premuti.has('KeyS') || premuti.has('ArrowDown')), la = premuti.has('KeyD') - premuti.has('KeyA');
      if (av || la) { const v = 2.2 * dt / Math.hypot(av, la), nx = io.x + (Math.sin(io.yaw) * av + Math.cos(io.yaw) * la) * v, nz = io.z + (-Math.cos(io.yaw) * av + Math.sin(io.yaw) * la) * v;
        if (libero(nx, nz)) { io.x = nx; io.z = nz; } else if (libero(nx, io.z)) io.x = nx; else if (libero(io.x, nz)) io.z = nz; }
      presso = null; let m = 2.6; for (const g of gente) { const dx = g.u.x - io.x, dz = g.u.y - io.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, -dz) - io.yaw; if (d < m && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .5) { m = d; presso = g; } }
      su.textContent = 'Cerca chi ha lasciato il conto del Comune non pagato' + (indizi.length ? ' · sai che ' + indizi.join(', ') : '');
      if (presso) bottoni([`E · Chiedi ${presso.u.nome.replace(/^il /, 'al ').replace(/^l’/, 'all’')}`, chiedi], ['F · «Sei tu!»', accusa]); else bottoni();
      stato.textContent = '';
    }
    if (fase === 'rissa') {
      if (tocco) bottoni(['Sinistro', () => colpisci('sinistro')], ['Destro', () => colpisci('destro')], ['Guardia', () => premuti.add('para'), () => premuti.delete('para')], ['Scarta ◀', () => schivata(-1)], ['Scarta ▶', () => schivata(1)], ['Avanti', () => premuti.add('avanti'), () => premuti.delete('avanti')], ['Indietro', () => premuti.add('indietro'), () => premuti.delete('indietro')]); else bottoni();
      if (!fermo) scontro(dt, t);
      const barra = (nome, q, c) => `<span>${nome} <i style="display:inline-block;vertical-align:middle;width:110px;height:7px;border-radius:4px;background:#0008;overflow:hidden"><i style="display:block;height:100%;width:${Math.round(q * 100)}%;background:${c}"></i></i></span>`;
      const scritto = barra('Tu', M.io.salute / M.io.max, '#d9c9a3') + barra('Fiato', M.io.fiato / 8, '#8fb3cf') + barra('Lui', M.lui.salute / M.lui.max, '#c98a6a') + (tocco ? '' : '<span style="opacity:.65;font-size:14px">clic: sinistro · clic destro: destro · spazio: guardia · A D: scarto · W S: distanza</span>'); if (stato.innerHTML !== scritto && scritto !== ultimo) stato.innerHTML = ultimo = scritto;
      scarto += ((M.io.schiva > 0 ? M.io.lato * .16 : 0) - scarto) * Math.min(1, dt * 9); scossa *= Math.exp(-dt * 5); piega *= Math.exp(-dt * 4.5); mieBraccia(dt, t);
    }
    if (fase === 'rissa') { const c = M.io.colpo, k = c ? Math.sin(Math.min(1, c.t / c.dura) * Math.PI) : 0, b = c && c.nome === 'destro' ? 1 : -.6, tr = scossa * scossa, cx = Math.cos(io.yaw), sx = Math.sin(io.yaw);
      cam.position.set(io.x + cx * scarto + sx * k * .07, 1.6 - Math.abs(scarto) * .5 + Math.sin(ondeggia) * .012 - giuIo * 1.15, io.z + sx * scarto - cx * k * .07);
      cam.rotation.set(io.pitch + tr * .07 + Math.sin(t / 23) * tr * .012 + giuIo * .5, -io.yaw + b * k * .035 + piega * .12, -scarto * .35 + piega * .13 + giuIo * .5); }
    else { cam.position.set(io.x, 1.62, io.z); cam.rotation.set(io.pitch, -io.yaw, 0); }
    fuoco.intensity = 1.45 + Math.sin(t / 90) * .16 + Math.sin(t / 37) * .1;
    for (const o of fiamme) { const d = o.userData, k = Math.sin(t / 70 + d.f * 3) * .14 + Math.sin(t / 31 + d.f) * .1; o.scale.set(d.l * (1 - k * .4), d.h * (1 + k), 1); }
    for (const g of gente) g.f.posa(0, dt, false, false);
    R.render(scena, cam);
  }
  requestAnimationFrame(ciclo);
  cartello('La taverna', 'Un forestiero ha bevuto e giocato tre sere sul conto del Comune, ed è ancora qui dentro. Trova chi è domandando agli avventori; quando sei sicuro, affrontalo.<br><br><small>Taverna, persone e fatto sono inventati.</small>', [['Entra', cerca], ['Non stasera', () => chiudi(null)]]);
  G.Taverna.stato = { get fase() { return fase; }, get M() { return M; }, io, posto, corpo, cam, gente, get indizi() { return indizi; } };
}
G.Taverna = { apri };
if (window.Spedizioni) window.Spedizioni.aggiungi('taverna', { anno: 1376, voce: 'La taverna: cercare un uomo, e fare a pugni (inventato)', apri: fine => apri(fine) });
})(typeof window !== 'undefined' ? window : globalThis);
