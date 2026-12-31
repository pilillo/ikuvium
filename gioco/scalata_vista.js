/* La presa di San Leo, prova: la scena. Rilievo TINITALY (INGV, CC BY 4.0) e piante OpenStreetMap (ODbL) in scalata_dati.js.
   Rocca com'è oggi, alzata a occhio dalle foto sulla pianta vera; rupe rifinita a mano dove si arrampica. Regole in scalata_campo.js.
   ScalataVista(THREE, renderer, campo) -> Promise di { scena, passo(dt, vista), ... }. x est, y quota - 600, z sud */
window.ScalataVista = async function (T3, R, C) {
'use strict';
const K = window.ScalataCampo, D = window.SANLEO, scena = new T3.Scene(), V3 = (x, y, z) => new T3.Vector3(x, y, z);
let seme = 11; const caso = (a = 0, b = 1) => a + (seme = seme * 16807 % 2147483647) / 2147483647 * (b - a);
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), liscio = (a, b, v) => { const k = lim((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const col = c => new T3.Color(c).convertSRGBToLinear(), rum = K.rum, LUNA = V3(...K.LUNA);
const pausa = () => new Promise(r => setTimeout(r));

/* ---------- trame: altezza che si ripete, da cui rilievo e colore ---------- */
const N = 512;
function altezza(fa) { const a = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] = fa(x / N, y / N); return a; }
const reticolo = (p, s) => { const t = new Float32Array(p * p).map(() => 0); let k = s; for (let i = 0; i < t.length; i++) { k = k * 16807 % 2147483647; t[i] = k / 2147483647; } return (u, v) => { u *= p; v *= p; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), g = (x, y) => t[(y % p + p) % p * p + (x % p + p) % p]; return (g(i, j) * (1 - q) + g(i + 1, j) * q) * (1 - w) + (g(i, j + 1) * (1 - q) + g(i + 1, j + 1) * q) * w; }; };
const ottave = [4, 8, 16, 32, 64, 128].map((p, i) => reticolo(p, 7919 + i * 131)), fbm = (u, v, da = 0, a = 6) => { let s = 0, t = 0; for (let i = da; i < a; i++) { const w = Math.pow(.55, i - da); s += ottave[i](u, v) * w; t += w; } return s / t; };
const creste = (u, v, da, a) => { let s = 0, t = 0; for (let i = da; i < a; i++) { const w = Math.pow(.55, i - da); s += (1 - Math.abs(ottave[i](u, v) * 2 - 1)) * w; t += w; } return s / t; };
function tessitura(dati, srgb) { const t = new T3.DataTexture(dati, N, N, T3.RGBAFormat); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 12; if (srgb) t.encoding = T3.sRGBEncoding; t.needsUpdate = true; return t; }
const rilievo = (h, forza) => { const o = new Uint8Array(N * N * 4), g = (x, y) => h[((y + N) % N) * N + (x + N) % N]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (g(x - 1, y) - g(x + 1, y)) * forza, dy = (g(x, y - 1) - g(x, y + 1)) * forza, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; o[i] = (dx / l * .5 + .5) * 255; o[i + 1] = (dy / l * .5 + .5) * 255; o[i + 2] = (1 / l * .5 + .5) * 255; o[i + 3] = g(x, y) * 255; } return tessitura(o); };
/* roccia: nell'alfa l'altezza, che fa anche il chiaroscuro */
const ROCCIA = rilievo(altezza((u, v) => { const q = fbm(u, v, 0, 3) * .06; return lim(fbm(u + q, v, 1, 6) * .62 + creste(u, v + q, 1, 5) * .5 - .28 + (fbm(u, v, 4, 6) - .5) * .3, 0, 1); }), 9);
await pausa();
const ERBA = rilievo(altezza((u, v) => fbm(u, v, 3, 6) * .7 + fbm(u, v, 0, 3) * .3), 6);
/* muratura a corsi irregolari, 4 m per lato: piccoli conci consunti, come nelle foto */
const corsi = []; { let y = 0; while (y < 1) { const h = caso(.034, .06), c = []; let x = 0; while (x < 1) { const w = caso(.05, .15); c.push([x, Math.min(1, x + w), caso()]); x += w; } if (1 - x < .03 && c.length) c[c.length - 1][1] = 1; corsi.push([y, Math.min(1, y + h), c, caso()]); y += h; } }
const tinteMuro = new Uint8Array(N * N * 4);
const muroH = altezza((u, v) => { const r = corsi.find(c => v < c[1]) || corsi[corsi.length - 1], _ = (u = (u + r[3]) % 1), p = r[2].find(c => u < c[1]) || r[2][0], w = (fbm(u, v, 2, 6) - .5) * .022, d = Math.min(u - p[0] + w, p[1] - u + w, (v - r[0]) * 1 + w, r[1] - v + w), dentro = liscio(-.001, .009, d), g = fbm(u, v, 2, 6), macchia = fbm(u, v, 0, 3);
  const i = (Math.min(N - 1, Math.floor(v * N)) * N + Math.min(N - 1, Math.floor(u * N))) * 4, k = (.78 + p[2] * .16 + (g - .5) * .6) * (.82 + dentro * .18) * (.9 + macchia * .16); tinteMuro[i] = lim(196 * k, 0, 255); tinteMuro[i + 1] = lim((182 + p[2] * 6) * k, 0, 255); tinteMuro[i + 2] = lim((152 + (1 - p[2]) * 14) * k, 0, 255); tinteMuro[i + 3] = 255;
  return dentro * (.32 + p[2] * .16) + g * .6; });
const MURO_N = rilievo(muroH, 7), MURO_C = tessitura(tinteMuro, true); MURO_C.repeat.set(1.35, 1.35); MURO_N.repeat.set(1.35, 1.35);
await pausa();

/* ---------- materie ---------- */
/* roccia e terreno: le trame arrivano dai tre lati, così sulle pareti non si stirano; l'erba sta dove è piano */
const GLSL = `varying vec3 vP; varying vec3 vNN; uniform sampler2D tR, tE;
vec4 tre(sampler2D t, vec3 p, vec3 w) { return texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z; }
vec3 treN(sampler2D t, vec3 p, vec3 w, vec3 n, float f) { vec3 a = texture2D(t, p.zy).xyz * 2. - 1., b = texture2D(t, p.xz).xyz * 2. - 1., c = texture2D(t, p.xy).xyz * 2. - 1.;
  return normalize(n + (vec3(0., a.y, a.x) * w.x + vec3(b.x, 0., b.y) * w.y + vec3(c.x, c.y, 0.) * w.z) * f); }`;
function terrena({ erba = 1, fuochi_ = false } = {}) { const m = new T3.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true });
  m.onBeforeCompile = s => { s.uniforms.tR = { value: ROCCIA }; s.uniforms.tE = { value: ERBA }; if (!fuochi_) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', T3.ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 1 )'));
    s.vertexShader = 'varying vec3 vP; varying vec3 vNN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position; vNN = normal;');
    s.fragmentShader = GLSL + '\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 nG = normalize(vNN), w = pow(abs(nG), vec3(4.)); w /= w.x + w.y + w.z;
      float lontano = smoothstep(60., 420., length(vViewPosition));
      vec4 r1 = tre(tR, vP / 2.6, w), r2 = tre(tR, vP / 11., w), r3 = tre(tR, vP / 47., w);
      float piano = ${erba.toFixed(1)} * smoothstep(.62, .8, nG.y + (r2.a - .5) * .28);
      float righe = tre(tR, vP * vec3(.05, .006, .05), w).a, strati = texture2D(tR, vec2((vP.x + vP.z) * .004, vP.y * .035 + r3.a * .1)).a; vec4 r4 = tre(tR, vP / 130., w);
      vec3 sasso = mix(vec3(.40, .375, .315), vec3(.74, .71, .63), smoothstep(.25, .75, r2.a * .55 + r3.a * .45)) * mix(.42 + r1.a * 1.05, .95, lontano * .6);
      sasso *= mix(1., .38, smoothstep(.46, .64, righe)) * mix(.62, 1.12, smoothstep(.32, .62, strati)) * mix(.6, 1.15, smoothstep(.3, .65, r4.a)); sasso *= mix(1., .5 + r3.a * 1., lontano); sasso = mix(sasso, vec3(.42, .33, .2) * (r1.a + .4), smoothstep(.6, .8, r3.a) * .4);
      vec4 e1 = texture2D(tE, vP.xz / 3.1), e2 = texture2D(tE, vP.xz / 170.);
      vec3 prato = mix(vec3(.036, .045, .018), vec3(.085, .078, .038), smoothstep(.35, .65, e2.a)) * (.55 + mix(e1.a, texture2D(tE, vP.xz / 23.).a, lontano) * .9);
      diffuseColor.rgb = mix(sasso, prato, piano) * vColor;`)
    .replace('#include <normal_fragment_maps>', `vec3 nP = treN(tR, vP / 2.6, w, nG, 1.0 - .6 * lontano); nP = normalize(nP + (treN(tR, vP / 11., w, nG, 1.) - nG) * .9 + (treN(tR, vP / 47., w, nG, 1.4) - nG) * (.5 + lontano) + (treN(tR, vP / 130., w, nG, 1.4) - nG) * lontano);
      nP = normalize(mix(nP, treN(tE, vP / 3.1, vec3(0., 1., 0.), nG, .7), piano)); normal = normalize((viewMatrix * vec4(nP, 0.)).xyz);`); };
  m.customProgramCacheKey = () => 'terrena' + erba + fuochi_; return m; }
/* sui muri: le torce stanno nel cortile e non passano le cinte; la luna non rischiara lo spigolo di una faccia che le volta le spalle */
const luciMuro = T3.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometry, directLight );', '$& directLight.color *= step(-32.36, vP.x) * (1. - smoothstep(50.6, 52.6, vP.y));').replace('getDirectionalLightInfo( directionalLight, geometry, directLight );', '$& directLight.color *= smoothstep(0., .22, dot(geometryNormal, directLight.direction));');
const MURATURA = new T3.MeshStandardMaterial({ map: MURO_C, normalMap: MURO_N, normalScale: new T3.Vector2(.5, .5), roughness: 1, vertexColors: true });
/* colature e macchie grandi, che non si ripetono coi conci */
MURATURA.onBeforeCompile = s => { s.uniforms.tR = { value: ROCCIA }; s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;'); s.fragmentShader = 'varying vec3 vP; uniform sampler2D tR;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', luciMuro).replace('#include <color_fragment>', `#include <color_fragment>\n float mg = texture2D(tR, vec2((vP.x + vP.z) * .031, vP.y * .02)).a, mp = texture2D(tR, vec2((vP.x - vP.z) * .11, vP.y * .13)).a; diffuseColor.rgb *= mix(.8, 1.12, smoothstep(.22, .72, mg * .7 + mp * .3)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .57, .47) * diffuseColor.g * 1.7, .45);`); };
const opaca = (c, o = {}) => new T3.MeshStandardMaterial({ color: col(c), roughness: .95, ...o }), PIETRA = opaca('#8f846d', { onBeforeCompile: s => { s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = (modelMatrix * vec4(position, 1.)).xyz;'); s.fragmentShader = 'varying vec3 vP;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', luciMuro); } }), BUIO = opaca('#0b0a09'), LEGNO = opaca('#4d3520'), LEGNO2 = opaca('#433019'), COPPI = opaca('#46291f', { normalMap: ERBA }), FERRO = opaca('#3a3835', { metalness: .3, roughness: .6 });
const metti = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T3.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
/* molte forme in una: una sola consegna alla scheda grafica */
function unisci(gg) { const nomi = ['position', 'normal', 'uv', 'color'].filter(n => gg[0].attributes[n]), out = new T3.BufferGeometry(); gg = gg.map(g => g.index ? g.toNonIndexed() : g);
  for (const n of nomi) { const k = gg[0].attributes[n].itemSize, a = new Float32Array(gg.reduce((t, g) => t + g.attributes[n].count * k, 0)); let i = 0; for (const g of gg) { a.set(g.attributes[n].array, i); i += g.attributes[n].array.length; } out.setAttribute(n, new T3.BufferAttribute(a, k)); } return out; }
const tinta = (g, f) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = f ? f(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : 1; a[i * 3] = a[i * 3 + 1] = a[i * 3 + 2] = v; } g.setAttribute('color', new T3.BufferAttribute(a, 3)); return g; };

/* ---------- il terreno ---------- */
const leggi = (G, x, y) => { const u = lim((x - G.x0) / G.passo, 0, G.nx - 1.001), v = lim((y - G.y0) / G.passo, 0, G.ny - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = (p, q) => G.h[q * G.nx + p]; return ((h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b) / 10; };
/* il rilievo a 10 m smussa le rupi: dove il salto è grande lo si raddrizza */
const FORTE = [[-32.8, 45], [-25, 51.4], [-19.4, 42], [3.6, 19], [11.5, 14], [38, -40], [24.4, -57.4], [17.5, -64.1], [14, -60], [15.7, -57.5], [.6, -54.3], [-10.3, -43], [-32.2, -48.9], [-40.4, -33.8], [-29.9, -25.9], [-27.9, 10], [-24, 31]].map(p => [p[0], -p[1]]);
function grezza(x, z) { const y = -z; let h = leggi(D.vicino, x, y), a = h, b = h; for (const r of [11, 20]) for (let i = 0; i < 8; i++) { const q = leggi(D.vicino, x + Math.cos(i * .785) * r, y + Math.sin(i * .785) * r); if (q < a) a = q; if (q > b) b = q; }
  const salto = b - a; if (salto > 16) { const k = (h - a) / salto, dritta = a + salto * liscio(.24, .76, k), w = liscio(16, 30, salto); h += (dritta - h) * w; h += (rum(x * .07, z * .07 + 5) * 7 + rum(x * .2, z * .2) * 4) * w * Math.min(1, 4 * k * (1 - k) + .15); } else h += rum(x * .05, z * .05) * 1.2;
  return h - 600; }
/* attorno alla rocca il rilievo cede il posto al ciglio, al cortile e alla parete rifinita */
function quota(x, z) { let h = grezza(x, z); const dx = x - 23;
  const d0 = K.bordo(FORTE, x, z).d, sotto = K.dentro(FORTE, x, z), in_ = sotto && d0 >= (x < -20 ? 4.6 : 2.6), d = sotto && !in_ ? 0 : d0; /* il terreno prosegue fin dentro lo spessore dei muri: nessun solco al piede */ if (in_ && d < (x < -20 ? 5.2 : 3.4) && !(z > 48 && d < 2)) return Math.min(h, 30); if (in_ && !(z > 48 && d < 2)) return z > 45 ? Math.min(h, 37) : Math.min(h, K.CORTE_Y - .6 - 2 * liscio(0, 2, d)); if (d < 9 && z < 48) h += (K.CORTE_Y - 9 + 4 * liscio(-40, 20, -z) - h) * (1 - d / 9) * .5;
  /* davanti alla porta il terreno è spianato: di lì salgono i rinforzi */
  if (x < -24 && x > -80 && z > 34 && z < 66) { const via = K.CORTE_Y - .12 - Math.max(0, -34 - x) * .1, vicino = (1 - liscio(4, 13, Math.abs(z - 44.4))) * (1 - liscio(48, 76, -x)); h += (via - h) * vicino; h = Math.min(h, K.CORTE_Y - 1 + .88 * vicino + 30 * liscio(6, 18, d)); }
  else if (d < 12 && z > 40 && x < -3) h = Math.min(h, K.CORTE_Y - 3 + 20 * liscio(5, 12, d));
  const lato = 1 - liscio(24, 36, Math.abs(dx + 2)); if (lato > 0 && z > 47) { if (z < 70.5) h += (K.suolo(x, z) + rum(x * .8, z * .8) * .12 - (z > 68.4 ? (z - 68.4) * .6 : 0) - h) * lato * liscio(47, 52, z);
    else { const v = z < 77.5 ? 30 - Math.pow((z - 70) / .15, 1 / 1.15) : 15 - (z - 70) * 2; h = Math.min(h, h + (K.CIGLIO - 30 + v - 4 - h) * lato); } }
  if (sotto && z < 48) h = Math.min(h, K.CORTE_Y - .12); return h; }
function maglia(x0, z0, x1, z1, passo, fa, salta, orlo = 14) { const nx = Math.round((x1 - x0) / passo), nz = Math.round((z1 - z0) / passo), P = new Float32Array((nx + 1) * (nz + 1) * 3), F = new Float32Array(P.length), I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = (j * (nx + 1) + i) * 3, x = x0 + i * passo, z = z0 + j * passo; P[k] = x; P[k + 1] = fa(x, z) - (i === 0 || j === 0 || i === nx || j === nz ? orlo : 0); P[k + 2] = z; F[k] = F[k + 1] = F[k + 2] = 1; }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (salta && salta(x0 + (i + .5) * passo, z0 + (j + .5) * passo)) continue; const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('color', new T3.BufferAttribute(F, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
const TERRA = terrena(), B1 = [-120, -80, 90, 160], B2 = [-740, -480, 260, 440];
metti(scena, maglia(...B1, 1.25, (x, z) => { const m = Math.min(x - B1[0], B1[2] - x, z - B1[1], B1[3] - z); return quota(x, z) + .3 * (1 - liscio(6, 14, m)); }), TERRA); await pausa();
const rado = (x, z) => { const i = Math.floor(x / 20) * 20, j = Math.floor(z / 20) * 20, a = (x - i) / 20, b = (z - j) / 20, g = (p, q) => leggi(D.vicino, p, -q) - 600; return a + b < 1 ? g(i, j) + (g(i + 20, j) - g(i, j)) * a + (g(i, j + 20) - g(i, j)) * b : g(i + 20, j + 20) + (g(i, j + 20) - g(i + 20, j + 20)) * (1 - a) + (g(i + 20, j) - g(i + 20, j + 20)) * (1 - b); };
const media = (x, z) => { const m = Math.min(x - B2[0], B2[2] - x, z - B2[1], B2[3] - z), k = liscio(0, 90, m); return k >= 1 ? grezza(x, z) : rado(x, z) + .15 + (grezza(x, z) - rado(x, z)) * k; };
metti(scena, maglia(...B2, 4, (x, z) => { const m = Math.min(x - B1[0], B1[2] - x, z - B1[1], B1[3] - z); return (m > 5 ? quota(x, z) - 12 : media(x, z)); }, (x, z) => x > B1[0] + 20 && x < B1[2] - 20 && z > B1[1] + 20 && z < B1[3] - 20), TERRA); await pausa();
metti(scena, maglia(-1500, -1500, 1500, 1500, 20, (x, z) => leggi(D.vicino, x, -z) - 600 - (x > B2[0] + 1 && x < B2[2] - 1 && z > B2[1] + 1 && z < B2[3] - 1 ? 30 : 0), null, 60), TERRA);
metti(scena, maglia(-16000, -16000, 16000, 16000, 250, (x, z) => leggi(D.largo, x, -z) - 600 - (Math.max(Math.abs(x), Math.abs(z)) < 1200 ? 160 : 3)), TERRA);

/* ---------- la parete che si sale ---------- */
const rupe = C.pareti.rupe, muro = C.pareti.muro;
{ const us = [], vs = []; for (let u = -36; u <= 36;) { us.push(u); u += Math.abs(u) < 12.6 ? .13 : .6; } for (let v = -38; v < 30.01;) { vs.push(v); v += v > -3 ? .13 : .6; } vs.push(30.4);
  const nu = us.length, P = [], F = [], I = [];
  const griglia = new Map(); for (const a of rupe.prese) { const k = Math.floor(a.u) + ',' + Math.floor(a.v); (griglia.get(k) || griglia.set(k, []).get(k)).push(a); }
  for (const v of vs) for (const u of us) { let n = K.rupe(u, v), f = 1; 
    if (v > -2 && Math.abs(u) < 14) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const a of griglia.get((Math.floor(u) + i) + ',' + (Math.floor(v) + j)) || []) { const du = (u - a.u) / (a.tipo === 'cengia' ? .95 : a.tipo === 'cima' ? .6 : .2), dv = v - a.v; if (Math.abs(du) > 2.2) continue; /* un labbro: piano sopra, sfuma sotto */
      const giu = a.tipo === 'cengia' ? .8 : .3, k = Math.exp(-du * du * 1.6) * (dv > .07 ? 0 : dv > -.03 ? .9 : Math.exp(dv / giu * 1.6)); n += k * (a.tipo === 'cengia' ? .62 : a.tipo === 'marcia' ? .13 : .17); if (dv <= .07 && dv > -giu) f = a.tipo === 'marcia' ? 1 - k * .1 : 1 + k * .22; }
    if (v > 30) n -= 3.5; const m = rupe.mondo(u, Math.min(v, 30), n); P.push(...m); F.push(f, f, f); }
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = j * nu + i, b = a + nu; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(F, 3)); g.setIndex(I); g.computeVertexNormals(); metti(scena, g, terrena({ erba: .85 })); }
/* le prese buone: labbri della stessa roccia, che sporgono dalla parete */
{ const gg = [], M0 = new T3.Matrix4(), q = new T3.Quaternion(), e = new T3.Euler(); for (const a of rupe.prese) { if (a.tipo === 'marcia') continue; const g = new T3.IcosahedronGeometry(1, a.tipo === 'buona' ? 3 : 6), p = g.attributes.position, z = caso(0, 50), c = a.tipo !== 'buona';
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), w = p.getZ(i), k = 1 + (rum(x * 1.7 + z, y * 1.7 + w * 1.3) + rum(x * 4 + z, y * 4 - w * 3) * .5) * .75; p.setXYZ(i, x * k, Math.min(y * k, .35), w * k); }
    e.set(caso(-.12, .2), caso(-.3, .3), caso(-.22, .22)); M0.compose(V3(...rupe.mondo(a.u, a.v - (c ? .14 : .05), K.rupe(a.u, a.v) + (c ? .16 : .04))), q.setFromEuler(e), c ? V3(1.05, .26, .5) : V3(caso(.17, .3), caso(.1, .15), caso(.15, .2))); g.applyMatrix4(M0); g.computeVertexNormals(); g.deleteAttribute('uv'); gg.push(tinta(g, () => c ? 1 : 1.7)); }
  metti(scena, unisci(gg), terrena({ erba: 0 })); }
/* le prese marce sono scaglie staccate, rossicce: si riconoscono, e cadono */
const scaglie = new Map(); { const g = new T3.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + rum(p.getX(i) * 2.3 + 4, p.getY(i) * 2.3 + p.getZ(i)) * .7; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); tinta(g); const M = opaca('#8c6846', { flatShading: true });
  for (const w of [rupe, muro]) for (const a of w.prese) if (a.tipo === 'marcia') { const o = metti(scena, g, M, ...w.mondo(a.u, a.v - .06, w.sporge(a.u, a.v) + .1)); o.scale.set(caso(.17, .25), caso(.07, .1), caso(.13, .17)); o.rotation.set(caso(-.2, .2), caso(-.5, .5), caso(-.35, .35)); scaglie.set(a, { o, casa: o.position.clone(), giro: o.rotation.clone(), v: 0 }); } }
await pausa();

/* ---------- la rocca ---------- */
const ROC = [], PIE = [], TET = [], NER = [];
const macchie = (y0, y1) => (x, y, z) => (.78 + .22 * liscio(y0, y0 + 4, y)) * (.86 + rum(x * .35 + z * .35, y * .08) * .5) * (1 - .16 * liscio(y1 - 1.5, y1, y));
/* un muro lungo una linea: scarpa in basso, cordone, spessore verso l'interno; verso: +1 fuori a destra di chi cammina da a a b */
function tratto(a, b, o) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz * o.fuori, nz = tx * o.fuori, P = [], U = [], I = [], prof = o.profilo, nu = Math.max(1, Math.ceil(L / 1.2)); let lungo = 0; const W = [0]; for (let i = 1; i < prof.length; i++) W.push(lungo += Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  for (let j = 0; j < prof.length; j++) for (let i = 0; i <= nu; i++) { const d = L * i / nu; P.push(a[0] + tx * d + nx * prof[j][0], prof[j][1], a[1] + tz * d + nz * prof[j][0]); U.push((d + a[0] * .7) / 4, W[j] / 4); }
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i, q = p + nu + 1; o.fuori > 0 ? I.push(p, p + 1, q, p + 1, q + 1, q) : I.push(p, q, p + 1, p + 1, q, q + 1); }
  let g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); ROC.push(tinta(g, macchie(prof[0][1], prof.reduce((m, p) => Math.max(m, p[1]), -99)))); return { L, tx, tz, nx, nz }; }
/* mensole e archetti sotto il coronamento */
const mensola = (() => { const f = new T3.Shape(); f.moveTo(0, 0); f.quadraticCurveTo(.12, .55, .62, .95); f.lineTo(.62, 1.15); f.lineTo(0, 1.15); return new T3.ExtrudeGeometry(f, { depth: .3, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -.15).rotateY(-Math.PI / 2); })();
const arco = l => { const f = new T3.Shape(), r = l / 2 - .13; f.moveTo(-l / 2, 0); f.lineTo(-r, 0); f.absarc(0, 0, r, Math.PI, 0, true); f.lineTo(l / 2, 0); f.lineTo(l / 2, .75); f.lineTo(-l / 2, .75); return new T3.ExtrudeGeometry(f, { depth: .24, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -.24); };
const collo = (g, x, y, z, a, l = PIE) => l.push(g.clone().rotateY(a).translate(x, y, z));
function finestra(x, y, z, ang, w, h) { const pezzo = (dx, dy, l, a, p) => PIE.push(new T3.BoxGeometry(l, a, p).translate(dx, dy, p / 2 - .03).rotateY(ang).translate(x, y, z)); NER.push(new T3.BoxGeometry(w, h, .05).rotateY(ang).translate(x, y, z)); pezzo(-w / 2 - .06, 0, .13, h, .12); pezzo(w / 2 + .06, 0, .13, h, .12); pezzo(0, h / 2 + .08, w + .26, .17, .13); pezzo(0, -h / 2 - .07, w + .34, .14, .17); }
function cinta(a, b, o) { const t = tratto(a, b, o); if (o.cordone) { const g = new T3.CylinderGeometry(.16, .16, t.L, 8).rotateZ(Math.PI / 2).rotateY(Math.atan2(-t.tz, t.tx)); g.translate((a[0] + b[0]) / 2 + t.nx * .04, o.cordone, (a[1] + b[1]) / 2 + t.nz * .04); PIE.push(g); }
  if (o.beccatelli) { const n = Math.round(t.L / .95), l = t.L / n, A = arco(l), ang = Math.atan2(t.nx, t.nz); for (let i = 0; i <= n; i++) { const d = i * l, x = a[0] + t.tx * d, z = a[1] + t.tz * d; collo(mensola, x, o.beccatelli, z, ang); if (i < n) collo(A, a[0] + t.tx * (d + l / 2) + t.nx * .62, o.beccatelli + 1.15, a[1] + t.tz * (d + l / 2) + t.nz * .62, ang); } } }
function torrione(x, z, r, y0, y1) { const h1 = y0 + (y1 - y0) * .42, h2_ = y1 - 5.6, B = h2_ + 1.15, giro = (pts) => { const g = new T3.LatheGeometry(pts.map(p => new T3.Vector2(p[0], p[1])), 72), u = g.attributes.uv; let L = 0; const W = pts.map((p, i) => i ? L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0); const n = Math.round(r * 6.28 / 4); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * n, W[Math.round(u.getY(i) * (pts.length - 1))] / 4); return g.toNonIndexed(); };
  const g = giro([[r * 1.3, y0 - 6], [r * 1.2, y0], [r, h1], [r, B + .8], [r + .62, B + .75], [r + .62, y1], [r + .1, y1]]); g.computeVertexNormals(); { const q = new T3.LatheGeometry([[r * 1.3, y0 - 6], [r * 1.2, y0], [r, h1], [r, h2_ + 1.2]].map(p => new T3.Vector2(...p)), 72); q.dispose(); } g.translate(x, 0, z); ROC.push(tinta(g, macchie(y0, y1)));
  for (const [k, y] of [[r, h1], [r + .02, h2_ - .1], [r + .64, y1 - .1]]) PIE.push(new T3.TorusGeometry(k, .17, 7, 72).rotateX(Math.PI / 2).translate(x, y, z));
  const n = Math.round(r * 6.28 / .95), A = arco((r + .62) * 6.283 / n); for (let i = 0; i < n; i++) { const t = i / n * 6.283, u = t + 3.1416 / n; collo(mensola, x + Math.sin(t) * r, h2_, z + Math.cos(t) * r, t); collo(A, x + Math.sin(u) * (r + .6), B, z + Math.cos(u) * (r + .6), u); }
  for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283 + .2; finestra(x + Math.sin(t) * (r + .62), y1 - 2, z + Math.cos(t) * (r + .62), t, .62, .85); if (i % 3 === 0) finestra(x + Math.sin(t) * r, (h1 + h2_) / 2, z + Math.cos(t) * r, t, .55, .85); }
  TET.push(new T3.ConeGeometry(r + .85, 1.5, 72).translate(x, y1 + .75, z)); }
const CY = K.CORTE_Y;
/* un muro continuo su una spezzata: a ogni spigolo le due facce si incontrano sulla bisettrice, senza scalini né fessure */
function muroContinuo(L, prof, cordone) { const n = L.length, nor = L.slice(1).map((b, i) => { const a = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, l]; });
  const mit = L.map((_, i) => { const a = nor[Math.max(0, i - 1)], b = nor[Math.min(n - 2, i)], x = a[0] + b[0], z = a[1] + b[1], q = (x * x + z * z) / 2 || 1; return [x / q, z / q]; });
  const P = [], U = [], I = []; let lungo = 0, W = [0]; for (let i = 1; i < prof.length; i++) W.push(W[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  for (let s = 0; s < n - 1; s++) { const a = L[s], b = L[s + 1], ma = mit[s], mb = mit[s + 1], nu = Math.max(1, Math.ceil(nor[s][2] / 1.2)); for (let j = 0; j < prof.length - 1; j++) { const base = P.length / 3; for (const q of [j, j + 1]) for (let i = 0; i <= nu; i++) { const k = i / nu, o = prof[q][0]; P.push((a[0] + ma[0] * o) * (1 - k) + (b[0] + mb[0] * o) * k, prof[q][1], (a[1] + ma[1] * o) * (1 - k) + (b[1] + mb[1] * o) * k); U.push((lungo + nor[s][2] * k) / 4, W[q] / 4); }
      for (let i = 0; i < nu; i++) { const p = base + i, q = p + nu + 1; I.push(p, q, p + 1, p + 1, q, q + 1); } } lungo += nor[s][2]; }
  /* le due teste chiuse */
  for (const s of [0, n - 1]) { const base = P.length / 3; for (const [o, y] of prof) { P.push(L[s][0] + mit[s][0] * o, y, L[s][1] + mit[s][1] * o); U.push(o / 4, y / 4); } for (const t of T3.ShapeUtils.triangulateShape(prof.map(p => new T3.Vector2(p[0], p[1])), [])) I.push(base + t[0], base + t[1], base + t[2]); }
  let g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); ROC.push(tinta(g, macchie(38, K.GIRO_Y + 1.1)));
  const C_ = L.map((p, i) => [p[0] + mit[i][0] * .04, p[1] + mit[i][1] * .04]); C_.forEach((a, i) => { PIE.push(new T3.SphereGeometry(.16, 10, 8).translate(a[0], cordone, a[1])); const b = C_[i + 1]; if (b) PIE.push(new T3.CylinderGeometry(.16, .16, Math.hypot(b[0] - a[0], b[1] - a[1]), 10).rotateZ(Math.PI / 2).rotateY(Math.atan2(-(b[1] - a[1]), b[0] - a[0])).translate((a[0] + b[0]) / 2, cordone, (a[1] + b[1]) / 2)); }); }
{ const y = K.PIEDE_MURO + 4.6, prof = [[(y - 28) * .2, 28], [0, y], [0, K.GIRO_Y + 1.1], [-.5, K.GIRO_Y + 1.1], [-.5, K.GIRO_Y], [-1.3, K.GIRO_Y], [-1.3, CY - 1]]; for (const L of K.MURA_SUD) muroContinuo(L, prof, y); }
torrione(18.4, 60.7, 3.55, K.PIEDE_MURO, K.GIRO_Y + 3.6);
/* i due torrioni e la cortina, verso il paese */
torrione(-33.4, 33.6, 7, 37, 55.5); torrione(-26.2, -44.6, 6.9, 32, 54.5);
{ const c = { fuori: 1, cordone: 41.5, beccatelli: 46.4, profilo: [[2.6, 28], [1.7, 34], [0, 41.5], [0, 48.35], [.62, 48.3], [.62, 50], [.1, 50], [.1, 48.9], [-2.4, 48.9], [-2.4, 44]] }; cinta([-27.4, -10.4], [-27.2, 27.5], c); cinta([-23.8, -31], [-27.4, -10.4], c); cinta([-23.5, -39], [-23.8, -31], c); }
/* il lato della porta: due spalle e un arco, tra il torrione e la cinta */
{ const x = -33; for (const [z0, z1] of [[41, 42.6], [45.9, 48.8]]) ROC.push(tinta(uvMetri(new T3.BoxGeometry(1.4, 14, z1 - z0).translate(x, 44, (z0 + z1) / 2)), macchie(38, 51)));
  const f = new T3.Shape(); f.moveTo(-1.65, 0); f.lineTo(-1.65, 3.2); f.lineTo(1.65, 3.2); f.lineTo(1.65, 0); f.absarc(0, 0, 1.65, 0, Math.PI, false); ROC.push(tinta(uvMetri(new T3.ExtrudeGeometry(f, { depth: 1.4, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - .7, 47.8, 44.25)), macchie(38, 51)));
  PIE.push(new T3.TorusGeometry(1.75, .16, 7, 20, Math.PI).rotateY(Math.PI / 2).translate(x - .72, 47.8, 44.25)); }
function uvMetri(g) { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); if (b > a && b > c) { u[i * 2] = p.getX(i) / 4; u[i * 2 + 1] = p.getZ(i) / 4; } else { u[i * 2] = (a > c ? p.getZ(i) : p.getX(i)) / 4; u[i * 2 + 1] = p.getY(i) / 4; } } g.setAttribute('uv', new T3.BufferAttribute(u, 2)); return g; }
/* corpi pieni su pianta: muri e tetto a falde basse */
function corpo(P, y0, y1, o = {}) { const A = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); if (A < 0) P = P.slice().reverse(); const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, G = [], U = [];
  P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); G.push(a[0], y0, a[1], a[0], y1, a[1], b[0], y0, b[1], b[0], y0, b[1], a[0], y1, a[1], b[0], y1, b[1]); U.push(0, y0 / 4, 0, y1 / 4, L / 4, y0 / 4, L / 4, y0 / 4, 0, y1 / 4, L / 4, y1 / 4);
    const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, ang = Math.atan2(nx, nz), n = Math.floor(L / (o.passo || 4)); for (const y of o.finestre || []) for (let k = 0; k < n; k++) { const t = (k + .5) / n; const X_ = a[0] + (b[0] - a[0]) * t, Z_ = a[1] + (b[1] - a[1]) * t; if (o.semplice) NER.push(new T3.BoxGeometry(o.lf || .7, o.hf || 1, .1).rotateY(ang).translate(X_ + nx * .02, y, Z_ + nz * .02)); else finestra(X_, y, Z_, ang, o.lf || .7, o.hf || 1); }
    for (const y of o.cordoni || []) PIE.push(new T3.BoxGeometry(L + .2, .26, .26).rotateY(ang).translate((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2)); });
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(G, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); (o.in_ || ROC).push(tinta(g, macchie(y0, y1)));
  /* tetto a padiglione su qualunque pianta: sale con la distanza dalla gronda; i punti fuori si portano sul bordo */
  const sp = .45, E = P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1, nx = (p[1] - a[1]) / l1 + (b[1] - p[1]) / l2, nz = -(p[0] - a[0]) / l1 - (b[0] - p[0]) / l2, l = Math.hypot(nx, nz) || 1; return [p[0] + nx / l * sp, p[1] + nz / l * sp]; });
  const X = E.map(p => p[0]), Z = E.map(p => p[1]), x0 = Math.min(...X), z0 = Math.min(...Z), w = Math.max(...X) - x0, l_ = Math.max(...Z) - z0, st = Math.min(1.1, Math.max(.5, Math.min(w, l_) / 9)), nx = Math.ceil(w / st), nz = Math.ceil(l_ / st), H = [], T = [], pend = o.pend ?? .36, alt = o.colmo ?? 4.5;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * st, z = z0 + j * st, b = K.bordo(E, x, z), d = K.dentro(E, x, z); H.push(d && b.d > st * .3 ? [x, y1 - .1 + Math.min(alt, b.d) * pend, z, 1] : [b.q[0], y1 - .1, b.q[1], b.d < st * .3 ? 1 : 0]); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = H[j * (nx + 1) + i], b = H[j * (nx + 1) + i + 1], c = H[(j + 1) * (nx + 1) + i], e = H[(j + 1) * (nx + 1) + i + 1]; if (a[3] + b[3] + c[3] + e[3] < 1) continue; const f = (p, q, r) => T.push(p[0], p[1], p[2], q[0], q[1], q[2], r[0], r[1], r[2]); if (Math.abs(a[1] - e[1]) < Math.abs(b[1] - c[1])) { f(a, c, e); f(a, e, b); } else { f(a, c, b); f(b, c, e); } }
  const t = new T3.BufferGeometry(); t.setAttribute('position', new T3.Float32BufferAttribute(T, 3)); t.computeVertexNormals(); const u = new Float32Array(T.length / 3 * 2); for (let i = 0; i < u.length / 2; i++) { u[i * 2] = T[i * 3] / 2; u[i * 2 + 1] = T[i * 3 + 2] / 2; } t.setAttribute('uv', new T3.BufferAttribute(u, 2)); (o.tet || TET).push(t); }
const est = P => P.map(p => [p[0], -p[1]]);
/* i corpi alti hanno la pianta dei solidi delle regole: ciò che si vede è ciò che ferma */
corpo(K.CORPI.mastio.P, 36, K.CORPI.mastio.y, { finestre: [58, 62.4], passo: 5.5, cordoni: [56], colmo: 5 }); corpo(K.CORPI.torre1.P, 36, K.CORPI.torre1.y, { finestre: [59, 64.5], passo: 7, colmo: 5 }); corpo(K.CORPI.torre2.P, 36, K.CORPI.torre2.y, { finestre: [59, 65], passo: 7, colmo: 5 });
corpo(K.CORPI.nord.P, 32, K.CORPI.nord.y, { finestre: [50], colmo: 5 }); corpo(K.CORPI.ovest.P, 38, K.CORPI.ovest.y, { finestre: [49.8], passo: 5, colmo: 5 });
/* il muro che chiude il cortile a nord, con la sua porta serrata */
{ const T = K.TRAVERSA; ROC.push(tinta(uvMetri(new T3.BoxGeometry(T[1][0] - T[0][0], 7, T[2][1] - T[0][1]).translate((T[0][0] + T[1][0]) / 2, 47, (T[0][1] + T[2][1]) / 2)), macchie(44, 50.5))); NER.push(new T3.BoxGeometry(1.7, 2.6, .1).translate(-20, CY + 1.3, T[2][1] + .02)); PIE.push(new T3.BoxGeometry(2.1, .3, .2).translate(-20, CY + 2.75, T[2][1] + .05)); }
const ROCCA = metti(scena, unisci(ROC), MURATURA); ROCCA.material.side = T3.DoubleSide; metti(scena, unisci(PIE.map(g => { g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (!['position', 'normal'].includes(n)) g.deleteAttribute(n); return g; })), PIETRA); metti(scena, unisci(TET), COPPI).material.side = T3.DoubleSide; metti(scena, unisci(NER), BUIO);
/* pavimento del cortile: terra battuta e lastre */
{ const f = new T3.Shape(K.PAVIMENTO.map(p => new T3.Vector2(p[0], -p[1]))), g = uvMetri(new T3.ShapeGeometry(f).rotateX(-Math.PI / 2).translate(0, CY, 0)); tinta(g, (x, y, z) => 1.5 + rum(x * .5, z * .5)); metti(scena, g, terrena({ fuochi_: true })); }
/* breccia: conci smossi, che fanno da prese */
{ const gg = []; for (const a of muro.prese) if (a.tipo === 'buona') { const g = new T3.BoxGeometry(caso(.32, .5), caso(.13, .2), .42, 2, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + caso(-.02, .02), p.getY(i) + caso(-.02, .02), p.getZ(i) + caso(-.02, .02)); g.rotateZ(caso(-.12, .12)).rotateY(Math.atan2(muro.N[0], muro.N[1]) + caso(-.15, .15)).translate(...muro.mondo(a.u, a.v - .1, muro.sporge(a.u, a.v) - .02)); gg.push(tinta(uvMetri(g), () => 1.1)); }
  for (let i = 0; i < 46; i++) { const u = caso(-1.9, 1.9), v = caso(.6, 8.2), g = new T3.BoxGeometry(caso(.25, .55), caso(.14, .3), .06).rotateY(Math.atan2(muro.N[0], muro.N[1])).translate(...muro.mondo(u, v, muro.sporge(u, v) * .97 + .0)); gg.push(tinta(uvMetri(g), () => .28)); }
  for (let i = 0; i < 40; i++) { const g = new T3.BoxGeometry(caso(.2, .5), caso(.15, .3), caso(.2, .4)).rotateY(caso(0, 3)).rotateX(caso(-.4, .4)), x = 5 + caso(-3, 3), z = 56.6 + caso(0, 2.6); g.translate(x, K.suolo(x, z) + .08, z); gg.push(tinta(uvMetri(g), () => .95)); } metti(scena, unisci(gg), MURATURA); }
/* la porta: due battenti sull'andito, con la sbarra */
const battenti = [-1, 1].map(l => { const g = new T3.Group(); g.position.set(K.PORTA.x, CY, 44.25 + l * 1.78); scena.add(g); /* chiudono da dentro, più larghi dell'arco: nessuna luce attorno */
  metti(g, new T3.BoxGeometry(.08, 3.62, 1.78), LEGNO, -.02, 1.81, -l * .89); for (let i = 0; i < 6; i++) { const L_ = 1.78 / 6, k = metti(g, new T3.BoxGeometry(.05 + (i % 2) * .012, 3.6, L_ - .016), i % 2 ? LEGNO : LEGNO2, .04, 1.8, -l * (L_ * (i + .5))); k.receiveShadow = true; } if (l > 0) metti(g, new T3.BoxGeometry(.05, 3.6, .11), LEGNO2, .085, 1.8, -1.77);
  for (const y of [.55, 1.95, 3.1]) { metti(g, new T3.BoxGeometry(.03, .11, 1.6), FERRO, .085, y, -l * .84); for (let i = 0; i < 6; i++) metti(g, new T3.SphereGeometry(.026, 8, 6), FERRO, .1, y, -l * (.15 + i * .28)); } return { g, l }; });
const sbarra = metti(scena, new T3.BoxGeometry(.16, .2, 3.5), LEGNO, K.PORTA.x + .17, CY + 1.25, 44.25);
/* ripari del cortile */
const TAVOLA = opaca('#6a4c30'), TELA = opaca('#8c744a', { normalMap: ERBA });
for (const r of K.RIPARI) { const g = new T3.Group(); g.position.set(r.x, CY, r.z); scena.add(g);
  if (r.che === 'legna') for (let y = 0; y < 5; y++) for (let i = 0; i < 6 - y; i++) metti(g, new T3.CylinderGeometry(.16, .17, 1.9, 9).rotateX(Math.PI / 2), LEGNO, (i - (5 - y) / 2) * .34, .17 + y * .29, caso(-.08, .08));
  else if (r.che === 'botti') for (const [x, z, y] of [[-.35, 0, 0], [.4, .15, 0], [0, .05, .95]]) { const b = metti(g, new T3.CylinderGeometry(.34, .3, .92, 14), LEGNO, x, .46 + y, z); for (const h of [-.28, .28]) metti(b, new T3.TorusGeometry(.335, .02, 5, 16).rotateX(Math.PI / 2), FERRO, 0, h, 0); }
  else if (r.che === 'casse') { g.rotation.y = r.x; const c = r.r / .95; for (const [x, y, z, l, h] of [[-.35, 0, .1, .8, .75], [.45, 0, -.15, .7, .6], [-.25, .75, .05, .55, .45]]) { const b = metti(g, new T3.BoxGeometry(l * c, h * c, l * c), LEGNO, x * c, (y + h / 2) * c, z * c); for (const k of [-1, 1]) metti(b, new T3.BoxGeometry(l * c * 1.04, .07, .05), TAVOLA, 0, k * h * c * .32, l * c / 2); } }
  else if (r.che === 'sacchi') for (const [x, y, z, a] of [[-.27, .15, .05, .2], [.27, .15, -.02, -.3], [0, .15, .32, 1.5], [-.1, .4, .08, .5], [.2, .38, .16, -.8]]) { const b = metti(g, new T3.SphereGeometry(.3, 14, 10), TELA, x, y, z); b.scale.set(1.12, .5, .72); b.rotation.y = a; }
  else if (r.che === 'pozzo') { const V_ = uvMetri(new T3.CylinderGeometry(.95, 1, .85, 28, 1, true)); tinta(V_, () => .95); metti(g, V_, MURATURA, 0, .42, 0); const l = new T3.RingGeometry(.68, 1.02, 28).rotateX(-Math.PI / 2); metti(g, l, PIETRA, 0, .86, 0); metti(g, new T3.CircleGeometry(.7, 24).rotateX(-Math.PI / 2), BUIO, 0, .3, 0); for (const k of [-.85, .85]) metti(g, new T3.BoxGeometry(.12, 2.1, .12), LEGNO, k, 1.05, 0); metti(g, new T3.CylinderGeometry(.07, .07, 1.8, 10).rotateZ(Math.PI / 2), LEGNO, 0, 1.95, 0); metti(g, new T3.CylinderGeometry(.012, .012, 1, 5), TELA, 0, 1.45, 0); metti(g, new T3.CylinderGeometry(.15, .12, .26, 12), LEGNO, 0, .9, 0); }
  else if (r.che === 'braciere') { metti(g, new T3.CylinderGeometry(.3, .18, .35, 12, 1, true), FERRO, 0, .85, 0).material.side = T3.DoubleSide; for (let i = 0; i < 3; i++) { const p = metti(g, new T3.CylinderGeometry(.025, .025, .95, 6), FERRO, Math.cos(i * 2.1) * .22, .45, Math.sin(i * 2.1) * .22); p.rotation.set(Math.sin(i * 2.1) * .2, 0, -Math.cos(i * 2.1) * .2); } }
  else { g.rotation.y = .5; metti(g, new T3.BoxGeometry(1.3, .1, 2.2), LEGNO, 0, .75, 0); for (const l of [-.65, .65]) { metti(g, new T3.BoxGeometry(.06, .5, 2.2), LEGNO, l, 1, 0); const w = metti(g, new T3.TorusGeometry(.55, .06, 7, 22).rotateY(Math.PI / 2), LEGNO, l * 1.2, .56, .1); for (let k = 0; k < 4; k++) metti(w, new T3.BoxGeometry(.04, 1.05, .06), LEGNO).rotation.x = k * .785; } metti(g, new T3.SphereGeometry(.8, 14, 8, 0, 6.3, 0, 1.6), opaca('#7a6a3c', { normalMap: ERBA }), 0, .78, 0).scale.set(.75, .7, 1.25); } }
await pausa();

/* ---------- il paese: piante vere ---------- */
{ const CA = [], TE = []; const TINTE = [.95, 1.1, .8, 1]; NER.length = 0; D.case.forEach((c, i) => { const P = []; for (let k = 0; k < c.p.length; k += 2) P.push([c.p[k], -c.p[k + 1]]); const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length, h = grezza(cx, cz), alt = c.chiesa ? 11 : 5.5 + (i * 7 % 4) * 1.1; corpo(P, h - 6, h + alt, { semplice: 1, in_: CA, tet: TE, finestre: c.chiesa ? [h + 7] : [h + 1.8, h + 4.6], passo: 4, lf: .7, hf: 1.05, colmo: 5 }); });
  const T = []; for (let k = 0; k < 8; k += 2) T.push([D.torre[k], -D.torre[k + 1]]); const h = grezza(-304, -66); corpo(T, h - 4, h + 31, { semplice: 1, in_: CA, tet: TE, finestre: [h + 27.5], passo: 3, lf: 1.3, hf: 2.4, cordoni: [], colmo: 5 });
  metti(scena, unisci(CA), MURATURA); metti(scena, unisci(TE), COPPI); metti(scena, unisci(NER), BUIO);
  /* poche finestre accese */
  const L = NER.filter((_, i) => i % 23 === 3).map(g => g.clone().scale(1, 1, 1)); if (L.length) { const o = metti(scena, unisci(L), new T3.MeshBasicMaterial({ color: col('#ffb35c') })); o.position.set(0, 0, .12); o.castShadow = false; } }

/* ---------- alberi del gioco ---------- */
const BOSCO = [];
{ const d = await window.QUALITA.carica('alberi_bosco'), b = atob(d.gz || d.glb), z = Uint8Array.from(b, c => c.charCodeAt(0)), a = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer, g = await new Promise((ok, no) => new T3.GLTFLoader().parse(a, '', ok, no));
  const geo = {}; let map; g.scene.traverse(o => { if (o.isMesh) { geo[o.name] = o.geometry; map = map || o.material.map; } }); const M = new T3.MeshLambertMaterial({ map, alphaTest: .35, side: T3.DoubleSide, vertexColors: true, color: col('#8d9180') }), O = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, map, alphaTest: .35, side: T3.DoubleSide });
  const posti = {}, metti1 = (sp, liv, x, z, s) => { const k = `${sp}_${caso() < .5 ? 0 : 1}_${liv}`; (posti[k] = posti[k] || []).push([x, grezza2(x, z) - .25, z, s]); }, grezza2 = (x, z) => x > B1[0] && x < B1[2] && z > B1[1] && z < B1[3] ? quota(x, z) : x > B2[0] && x < B2[2] && z > B2[1] && z < B2[3] ? media(x, z) : leggi(D.vicino, x, -z) - 600;
  const BO = D.boschi.map(f => { const P = []; for (let i = 0; i < f.length; i += 2) P.push([f[i], -f[i + 1]]); return P; }), CASE = D.case.map(c => [c.p[0], -c.p[1]]);
  const pend = (x, z) => Math.hypot(grezza2(x + 3, z) - grezza2(x - 3, z), grezza2(x, z + 3) - grezza2(x, z - 3)) / 6;
  const prova = (x, z, fitto) => { if (K.bordo(FORTE, x, z).d < 24 || K.dentro(FORTE, x, z) || (z > 47 && z < 82 && x > -12 && x < 52)) return; const p = pend(x, z); if (p > 1.15) return; if (CASE.some(c => Math.hypot(c[0] - x, c[1] - z) < 13)) return; const v = Math.hypot(x - 23, z - 95) < 70 ? 0 : 1, r = caso(); metti1(r < .45 ? 'roverella' : r < .75 ? 'carpino' : r < .9 ? 'leccio' : 'pino', v, x, z, caso(5, 10.5) * (fitto ? 1 : 1.1)); };
  for (const P of BO) { const X = P.map(p => p[0]), Z = P.map(p => p[1]), n = 15000; for (let i = 0; i < n; i++) { const x = caso(-660, -10), z = caso(-470, 150); if (x < Math.min(...X) || x > Math.max(...X) || z < Math.min(...Z) || z > Math.max(...Z) || !K.dentro(P, x, z)) continue; prova(x, z, true); } }
  /* ai piedi della rupe e a macchie nei campi: ipotesi */
  for (let i = 0; i < 7000; i++) { const x = caso(-700, 420), z = caso(85, 1050), m = rum(x * .012, z * .012 + 3) + rum(x * .04, z * .04) * .5; if (z < 170 ? m > -.18 : m > .2) prova(x, z); }
  for (let i = 0; i < 900; i++) { const x = caso(60, 420), z = caso(-300, 90); if (rum(x * .015, z * .015) > .0) prova(x, z); }
  const o = new T3.Object3D(), c = new T3.Color(); /* a zone: si disegnano solo quelle inquadrate, e fanno ombra solo durante il volo o da vicino */
  for (const k in posti) { if (!geo[k]) continue; const zone = new Map(); for (const p of posti[k]) { const q = Math.floor(p[0] / 130) + ',' + Math.floor(p[2] / 130); (zone.get(q) || zone.set(q, []).get(q)).push(p); }
    for (const Z of zone.values()) { const G = new T3.BufferGeometry(); for (const n in geo[k].attributes) G.setAttribute(n, geo[k].attributes[n]); G.setIndex(geo[k].index); const c0 = Z.reduce((v, p) => v.add(V3(p[0], p[1] + p[3] / 2, p[2])), V3(0, 0, 0)).divideScalar(Z.length); G.boundingSphere = new T3.Sphere(c0, Math.max(...Z.map(p => Math.hypot(p[0] - c0.x, p[1] - c0.y, p[2] - c0.z) + p[3] * 1.3)));
      const I = new T3.InstancedMesh(G, M, Z.length); I.customDepthMaterial = O; I.castShadow = I.receiveShadow = true; Z.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.y = caso(0, 6.28); o.scale.set(s * caso(.95, 1.25), s, s * caso(.95, 1.25)); o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i, c.setScalar(caso(.6, 1.05))); }); scena.add(I); BOSCO.push(I); } }
  /* ciuffi e cespugli sulla parete */
  const cesp = Object.keys(geo).filter(k => /^(leccio|carpino)_._1$/.test(k)); cesp.forEach((k, q) => { const I = new T3.InstancedMesh(geo[k], M, 42); I.customDepthMaterial = O; I.castShadow = I.receiveShadow = true; I.frustumCulled = false; let i = 0, giri = 0; while (i < 42 && giri++ < 2000) { const u = caso(-34, 34), v = caso(-36, 29.5); if (rupe.prese.some(a => Math.hypot(a.u - u, a.v - v) < 1.5)) continue; o.position.set(...rupe.mondo(u, v, K.rupe(u, v) - .25)); o.rotation.set(caso(.2, .7), caso(0, 6), 0); o.scale.setScalar(caso(.7, v < -4 ? 3 : 1.5)); o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i++, c.setScalar(caso(.6, 1))); } I.count = i; scena.add(I); }); }
await pausa();

/* ---------- la notte: luna piena alle spalle di chi sale ---------- */
const FONDO = new T3.Color(.016, .025, .052); scena.fog = new T3.FogExp2(0, .00028); scena.fog.color.setRGB(.12, .19, .34); /* la foschia si applica a colori già pronti per lo schermo */
{ const cielo = new T3.Mesh(new T3.SphereGeometry(20000, 48, 32), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, fog: false, uniforms: { luna: { value: LUNA }, tE: { value: ERBA }, t: { value: 0 } }, vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 luna; uniform sampler2D tE; uniform float t; float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  void main() { vec3 v = normalize(d); float a = max(v.y, 0.); vec3 c = mix(vec3(.016, .025, .052), vec3(.0022, .0045, .014), pow(a, .5)); float m = max(dot(v, luna), 0.); c += vec3(.10, .13, .2) * pow(m, 14.) + vec3(.35, .4, .5) * pow(m, 420.);
    vec2 q = v.xz / (v.y + .16); float n = texture2D(tE, q * .035 + t * .0004).a * .6 + texture2D(tE, q * .09 + .3 + t * .0007).a * .4, nu = smoothstep(.5, .72, n) * smoothstep(.02, .22, v.y);
    vec3 g = floor(v * 260.), f = fract(v * 260.) - .5; float s = step(.9965, h(g)) * smoothstep(.32, .0, length(f)); c += vec3(.75, .82, 1.) * s * (.25 + h(g + 3.) * .9) * smoothstep(.0, .3, v.y) * (1. - nu);
    c = mix(c, vec3(.045, .058, .092) * (.7 + n * .8 + pow(m, 3.) * 2.), nu * .75); c = mix(c, vec3(1.2, 1.22, 1.15), smoothstep(.99987, .9999, m)); gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }` })); cielo.frustumCulled = false; cielo.renderOrder = -1; scena.add(cielo); scena.userData.cielo = cielo; }
scena.add(new T3.HemisphereLight(col('#6f8cc4'), col('#2b2a22'), .42));
const luna = new T3.DirectionalLight(col('#c3d4ff'), 1.05); luna.castShadow = true; luna.shadow.mapSize.set(4096, 4096); luna.shadow.bias = -.0004; luna.shadow.normalBias = .06; scena.add(luna, luna.target);
/* finito il volo l'ombra copre poco spazio: basta una mappa più piccola, e nel cortile il bosco non si vede */
let leggera = false; function alleggerisci(fase) { if (!leggera) { leggera = true; luna.shadow.mapSize.set(2048, 2048); if (luna.shadow.map) { luna.shadow.map.dispose(); luna.shadow.map = null; } } for (const I of BOSCO) { I.visible = fase === 'rupe' || fase === 'spalto' || fase === 'muro'; I.castShadow = I.geometry.boundingSphere.center.distanceTo(V3(23, 25, 75)) < I.geometry.boundingSphere.radius + 30; } }
let raggio = 0; function inquadraOmbra(c, r) { luna.target.position.copy(c); luna.position.copy(c).addScaledVector(LUNA, r * 2.2); if (r !== raggio) { raggio = r; const s = luna.shadow.camera; s.left = s.bottom = -r; s.right = s.top = r; s.near = r * .2; s.far = r * 5; s.updateProjectionMatrix(); luna.shadow.normalBias = r / 420; } luna.target.updateMatrixWorld(); }

/* fuochi: due torce alla porta, un braciere nell'andito, e le torce del finto assalto sotto il paese */
const alone = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 38, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,240,190,1)'); q.addColorStop(.22, 'rgba(255,150,45,.75)'); q.addColorStop(.6, 'rgba(255,80,10,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; return t; })();
const fuochi = [], fuoco = (x, y, z, s, luce) => { const q = new T3.Sprite(new T3.SpriteMaterial({ map: alone, blending: T3.AdditiveBlending, depthWrite: false, fog: false })); q.position.set(x, y, z); q.scale.setScalar(s); scena.add(q); let l = null; if (luce) { l = new T3.PointLight(col('#ff9440'), luce * 1.25, 10.5, 2); l.position.set(x, y + .2, z); scena.add(l); } fuochi.push({ q, l, s, luce, f: caso(0, 9), x, z }); };
fuoco(K.FUOCHI[0][0], CY + 1.15, K.FUOCHI[0][1], 1, 2.2);
fuoco(15.2, CY + 1.9, 45.3, .8, 1.6); fuoco(-31.95, CY + 2.7, 41.9, .8, 1.5); metti(scena, new T3.CylinderGeometry(.03, .02, .7, 7).rotateZ(-.22), LEGNO, -32.05, CY + 2.35, 41.9); metti(scena, new T3.BoxGeometry(.3, .04, .04), FERRO, -32.2, CY + 2.3, 41.9);
for (let i = 0; i < 26; i++) { const x = -150 + caso(-46, 30), z = 25 + caso(-16, 34); fuoco(x, grezza(x, z) + 2.3, z, 3.2, 0); fuochi[fuochi.length - 1].gira = 1; }

/* ---------- la corda di chi sale ---------- */
const NC = 46, corda = new T3.Mesh(new T3.BufferGeometry(), opaca('#a08a5e')); corda.castShadow = true; corda.frustumCulled = false; scena.add(corda);
function tendi(P) { const q = new T3.CatmullRomCurve3(P), g = new T3.TubeGeometry(q, NC, .016, 5); corda.geometry.dispose(); corda.geometry = g; }

/* presa cercata e prese a portata: piccoli segni sulla roccia */
const segnoG = new T3.CircleGeometry(.045, 14), anelloG = new T3.RingGeometry(.13, .165, 26), segni = Array.from({ length: 26 }, () => { const m = new T3.Mesh(segnoG, new T3.MeshBasicMaterial({ color: col('#ffe2a0'), transparent: true, opacity: .7, depthTest: false, fog: false })); m.visible = false; m.renderOrder = 6; scena.add(m); return m; }), scelto = new T3.Mesh(anelloG, new T3.MeshBasicMaterial({ color: col('#ffe2a0'), transparent: true, opacity: .95, depthTest: false, fog: false })); scelto.renderOrder = 7; scelto.visible = false; scena.add(scelto);
const sasso = metti(scena, new T3.IcosahedronGeometry(.07, 0), opaca('#aaa090')); sasso.visible = false;

/* ---------- che cosa vedono le guardie: disegnato a terra con la stessa regola che le fa scoprire ---------- */
const NR = 37, NP = 36, PV = .5, vista = C.guardie.map(() => { const g = new T3.BufferGeometry(), I = []; g.setAttribute('position', new T3.BufferAttribute(new Float32Array(NR * NP * 3), 3)); g.setAttribute('v', new T3.BufferAttribute(new Float32Array(NR * NP), 1)); for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NP - 1; j++) { const a = i * NP + j, b = a + NP; I.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(I);
  const m = new T3.Mesh(g, new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { c: { value: new T3.Color() }, f: { value: 1 } }, vertexShader: 'attribute float v; varying float a; void main() { a = v; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float a; uniform vec3 c; uniform float f; void main() { float d = smoothstep(.3, .5, a), o = d * (1. - smoothstep(.5, .85, a)); gl_FragColor = vec4(c, (d * .17 + o * .5) * f); }' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 3; scena.add(m); return { m, out: new Uint8Array(NR * NP) }; });
let turno = 0;
function disegnaVista(i) { const g = C.guardie[i], { m, out } = vista[i], p = m.geometry.attributes.position, v = m.geometry.attributes.v; C.ventaglio(g, NR, NP, PV, out); for (let a = 0; a < NR; a++) { const k = g.verso + (a / (NR - 1) * 2 - 1) * .68, sx = Math.sin(k), sz = -Math.cos(k); for (let j = 0; j < NP; j++) { const d = .35 + j * PV, q = a * NP + j, x = g.x + sx * d, z = g.z + sz * d, orlo = a === 0 || a === NR - 1 || j === NP - 1; p.setXYZ(q, x, g.alto ? (out[q] ? quota(x, z) : K.suolo(x, z)) + .07 : CY + .05, z); v.setX(q, orlo ? 0 : out[q]); } } p.needsUpdate = v.needsUpdate = true; }
/* la mira del sasso: arco, punto di caduta, cerchio di chi lo sente */
const punti = Array.from({ length: 22 }, () => { const m = new T3.Mesh(new T3.SphereGeometry(.035, 8, 6), new T3.MeshBasicMaterial({ color: col('#ffe2a0'), fog: false, toneMapped: false })); m.visible = false; scena.add(m); return m; });
const cerchio = (a, b, o) => { const m = new T3.Mesh(new T3.RingGeometry(a, b, 120).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: col('#ffe2a0'), transparent: true, opacity: o, depthWrite: false, side: T3.DoubleSide, fog: false, toneMapped: false })); m.visible = false; m.renderOrder = 4; scena.add(m); return m; }, cade = cerchio(.2, .32, .95), ode = cerchio(.993, 1, .55), onda = cerchio(.93, 1, .7); ode.scale.setScalar(K.SUONO);
/* dove andare: un segno sulla porta */
const metaT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); g.rotate(Math.PI / 4); g.fillStyle = '#ffdf9a'; g.strokeStyle = '#1a1206'; g.lineWidth = 6; g.strokeRect(-13, -13, 26, 26); g.fillRect(-13, -13, 26, 26); return new T3.CanvasTexture(c); })(), metaS = new T3.Sprite(new T3.SpriteMaterial({ map: metaT, depthTest: false, transparent: true, opacity: .85, fog: false, toneMapped: false, sizeAttenuation: false })); metaS.scale.setScalar(.026); metaS.position.set(K.PORTA.x, CY + 4.1, K.PORTA.z); metaS.visible = false; metaS.renderOrder = 9; scena.add(metaS);

let t = 0;
return { alleggerisci, ROCCA, scena, quota, luna, corda, tendi, inquadraOmbra, scaglie, PORTA: battenti,
  passo(dt, cam, { mira, apre = 0, punta = null, attivo = true } = {}) { t += dt;
    const f_ = C.fase, mostra = g => attivo && (g.alto ? f_ === 'spalto' : f_ === 'corte'), quali = C.guardie.map((g, i) => i).filter(i => mostra(C.guardie[i])); vista.forEach((q, i) => { q.m.visible = quali.includes(i); }); if (quali.length) disegnaVista(quali[turno++ % quali.length]);
    C.guardie.forEach((g, i) => { const u = vista[i].m.material.uniforms; u.c.value.set(g.sospetto > .45 ? '#ff4a2a' : g.sospetto > .05 || g.sente ? '#ff9a3a' : '#ffe08a'); u.f.value = g.sospetto > .05 ? 1.5 : 1; });
    metaS.visible = attivo && f_ === 'corte' && !C.aperta; metaS.position.y = CY + 4.1 + Math.sin(t * 2.4) * .12;
    cade.visible = ode.visible = !!punta; punti.forEach((m, i) => { m.visible = !!punta; if (punta) { const k = (i + 1) / 23, io = C.io; m.position.set(io.x + (punta.x - io.x) * k, CY + 1.5 * (1 - k) + Math.sin(k * Math.PI) * (.8 + punta.d * .13) + .05, io.z + (punta.z - io.z) * k); } }); if (punta) { cade.position.set(punta.x, CY + .07, punta.z); ode.position.set(punta.x, CY + .08, punta.z); }
    if (C.tonfo) { C.tonfo.t += dt; const k = C.tonfo.t / .9; onda.visible = k < 1; onda.position.set(C.tonfo.x, CY + .08, C.tonfo.z); onda.scale.setScalar(Math.max(.01, k * K.SUONO)); onda.material.opacity = .7 * (1 - k); if (k >= 1) C.tonfo = null; } else onda.visible = false; scena.userData.cielo.position.copy(cam.position); scena.userData.cielo.material.uniforms.t.value = t;
    for (const f of fuochi) { const k = 1 + .1 * Math.sin(t * 12 + f.f) + .07 * Math.sin(t * 27 + f.f * 3); f.q.scale.set(f.s * k * .8, f.s * k * 1.15, 1); if (f.l) f.l.intensity = f.luce * k; if (f.gira) { f.q.position.x = f.x + Math.sin(t * .35 + f.f) * 3; f.q.position.z = f.z + Math.cos(t * .27 + f.f) * 3; } }
    const w = C.pareti[C.fase], vic = w ? C.raggiungibili() : []; segni.forEach((m, i) => { const a = vic[i]; m.visible = !!a; if (a) { m.position.set(...w.mondo(a.u, a.v + .02, w.sporge(a.u, a.v) + .32)); m.quaternion.copy(cam.quaternion); m.material.color.set(a.tipo === 'marcia' ? '#ff8a5a' : '#ffe2a0').convertSRGBToLinear(); } });
    scelto.visible = !!(w && mira); if (scelto.visible) { scelto.position.set(...w.mondo(mira.u, mira.v + .02, w.sporge(mira.u, mira.v) + .32)); scelto.quaternion.copy(cam.quaternion); }
    for (const [a, s] of scaglie) { if (a.rotta) { s.v += 9.8 * dt; s.o.position.y -= s.v * dt; s.o.position.z += dt * .8; s.o.rotation.x += dt * 6; s.o.visible = s.v < 26; } else if (s.v) { s.v = 0; s.o.position.copy(s.casa); s.o.rotation.copy(s.giro); s.o.visible = true; } else if (C.qui === a && !C.moto) s.o.position.copy(s.casa).add(V3(Math.sin(t * 60) * .008, -C.cede * .03, 0)); }
    if (C.sasso) { const k = C.sasso.t / C.sasso.dura; sasso.visible = true; sasso.position.set(C.sasso.da.x + (C.sasso.a.x - C.sasso.da.x) * k, CY + 1.5 * (1 - k) + Math.sin(k * Math.PI) * C.sasso.h + .05, C.sasso.da.z + (C.sasso.a.z - C.sasso.da.z) * k); }
    for (const b of battenti) b.g.rotation.y = b.l * apre * 1.5; sbarra.visible = !C.aperta; sbarra.position.y = CY + 1.25 + C.sbarra * .7;
  } };
};
