/* Ikuvium · alberi con tronco, rami e fronde attorno a chi guarda (modelli: tools/blender/alberi3d.py).
   Tre livelli per distanza, con passaggio a retino: ricco fino a D1, leggero fino a D2, oltre le chiome di sempre.
   Si disegnano solo gli alberi nel campo visivo (più quelli vicinissimi, per le ombre).
   Specie e disposizione sono un'ipotesi: per il Medioevo a Gubbio non abbiamo un rilievo del verde. */
window.creaBoschi = function ({ T3, S, R, TER, ZERO, ridisegna }) {
if (window.QUALITA.livello === 'bassa') return null; // restano le chiome di prima
const QP = window.QUALITA.p, [D1, D2] = QP.bosco, PASSO = QP.passo, T = 64, VICINI = 45;
const caso = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const SPECIE = ['roverella', 'carpino', 'leccio', 'pino', 'cipresso', 'olivo', 'pioppo', 'salice'];
const ALTO = { roverella: 2.3, carpino: 2.4, leccio: 2.2, pino: 2.6, cipresso: 2.8, olivo: 2.0, pioppo: 3.1, salice: 2.2 }; // altezza per unità di chioma di prima
const occhio = { value: new T3.Vector3() }, acceso = { value: 0 }; // condivisi da tutti i materiali

/* ---------- passaggio tra i livelli: ogni pixel appartiene a uno solo ---------- */
function retino(mat, da, a, sfoltisci) { const prima = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { prima && prima.call(mat, sh, r); sh.uniforms.uOcchio = occhio; sh.uniforms.uAcceso = acceso;
    sh.vertexShader = 'uniform vec3 uOcchio; varying float vLontano; varying float vDavanti;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vDavanti = -mvPosition.z;\n#ifdef USE_INSTANCING\n vLontano = distance((modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.)).xyz, uOcchio);\n#else\n vLontano = 1e9;\n#endif');
    const h = 'float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));';
    const taglio = [sfoltisci ? 'if (vDavanti < 2.2 + 2.3 * h) discard;' : '', da ? `if (h >= clamp((vLontano - ${(da - 6).toFixed(1)}) / 12., 0., 1.)) discard;` : '', a ? `if (h < clamp((vLontano - ${(a - 6).toFixed(1)}) / 12., 0., 1.)) discard;` : ''].join(' ');
    sh.fragmentShader = 'uniform float uAcceso; varying float vLontano; varying float vDavanti;\n' + sh.fragmentShader.replace('void main() {', `void main() {\n if (uAcceso > .5) { ${h} ${taglio} }`).replace(/gl_FrontFacing/g, 'true'); };
  mat.customProgramCacheKey = () => 'bosco' + da + ':' + a + ':' + !!sfoltisci; return mat; }
const fondo = (map, taglio, da, a) => retino(new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, map, alphaTest: taglio, side: T3.DoubleSide }), da, a);

/* le chiome di prima spariscono dove c'è un albero vero (e con loro la loro ombra) */
const chioma = TER.chiomaMat(); retino(chioma, D2, 0); const ombraChioma = fondo(null, 0, D2, 0);
const coperte = new Set();
function copri(m) { if (coperte.has(m)) return; coperte.add(m); if (m.material !== chioma) retino(m.material, D2, 0); m.customDepthMaterial = ombraChioma; }

/* ---------- modelli ---------- */
let maglie = null; // maglie[specie][variante][livello]
(async () => {
  const d = await window.QUALITA.carica('alberi_bosco'); if (!d) { console.error('mancano gli alberi 3D'); return; }
  const b = atob(d.gz || d.glb), z = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) z[i] = b.charCodeAt(i);
  const a = d.gz ? await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : z.buffer;
  const g = await new Promise((ok, no) => new T3.GLTFLoader().parse(a, '', ok, no));
  const geo = {}; let map = null; g.scene.traverse(o => { if (o.isMesh) { geo[o.name] = o.geometry; map = map || o.material.map; } });
  window.QUALITA.riduci(map); map.anisotropy = Math.min(4, QP.aniso);
  const fai = (taglio, da, fino) => retino(new T3.MeshLambertMaterial({ map, alphaTest: taglio, side: T3.DoubleSide, vertexColors: true, alphaToCoverage: true }), da, fino, !da);
  const M = [fai(.4, 0, D1), fai(.3, D1, D2)], O = [fondo(map, .4, 0, D1), fondo(map, .3, D1, D2)];
  maglie = SPECIE.map(sp => [0, 1].map(v => [0, 1].map(l => { const n = l ? 1400 : 420, I = new T3.InstancedMesh(geo[`${sp}_${v}_${l}`], M[l], n); I.customDepthMaterial = O[l]; I.castShadow = true; I.receiveShadow = !l; I.frustumCulled = false; I.setColorAt(0, new T3.Color(1, 1, 1)); I.count = 0; I.userData.posti = n; S.add(I); return I; })));
  acceso.value = 1; stato = ''; R.shadowMap.needsUpdate = true; ridisegna();
})().catch(e => console.error(e));

/* ---------- dove stanno ---------- */
const acqua = new Set(); for (const a of (window.TERRITORIO || {}).acque || []) for (let i = 1; i < (a.P || []).length; i++) { const p = a.P[i - 1], q = a.P[i], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 8) || 1; for (let k = 0; k <= n; k++) { const x = p[0] + (q[0] - p[0]) * k / n, y = p[1] + (q[1] - p[1]) * k / n; for (const u of [-16, 0, 16]) for (const v of [-16, 0, 16]) acqua.add(Math.floor((x + u) / 16) + ':' + Math.floor((y + v) / 16)); } }
function specie(x, y, tipo) { const n = caso(Math.round(x * 3), Math.round(y * 3) + 5);
  if (tipo === 'ulivo') return 5;
  if (acqua.has(Math.floor(x / 16) + ':' + Math.floor(y / 16))) return n < .6 ? 6 : 7;
  if (tipo === 'cipresso') return 4;
  if (tipo === 'pineta') return n < .45 ? 3 : n < .7 ? 4 : n < .84 ? 2 : n < .93 ? 1 : 0; /* rimboschimento di pini neri e cipressi, con le latifoglie tornate sotto (le proporzioni sono STIMA) */
  if (tipo === 'bosco') { if (caso(Math.floor(x / 90), Math.floor(y / 90) + 3) < .12) return n < .85 ? 3 : 1; return n < .5 ? 0 : n < .82 ? 1 : 2; }
  if (tipo === 'giardino') return n < .4 ? 2 : n < .65 ? 4 : n < .85 ? 0 : 3;
  return n < .62 ? 0 : n < .82 ? 5 : n < .92 ? 1 : 4; }
function albero(x, y, alto, sp) { const a = Math.round(x * 7), b = Math.round(y * 7), k = .82 + .36 * caso(a, b + 1), t = caso(a + 2, b) - .5, m = new T3.Matrix4().makeRotationY(caso(a, b) * 6.283); m.scale(new T3.Vector3(alto, alto, alto)); const h = TER.terra(x, y) - ZERO - .15; m.setPosition(x, h, -y); return { x, z: -y, h, sp, v: caso(b, a) < .5 ? 0 : 1, m, c: new T3.Color(k * .9 * (1 + t * .16), k * .9, k * .9 * (1 - t * .1)) }; }

const caselle = new Map(); // bosco: generato a caselle, solo dove si passa
function casella(i, j) { const k = i + ':' + j; let L = caselle.get(k); if (L) return L; L = [];
  for (let a = Math.ceil(i * T / PASSO); a < (i + 1) * T / PASSO; a++) for (let b = Math.ceil(j * T / PASSO); b < (j + 1) * T / PASSO; b++) { const x = (a + (caso(a, b) - .5) * .8) * PASSO, y = (b + (caso(b, a + 9) - .5) * .8) * PASSO; if (!TER.inBosco(x, y) || !TER.libero(x, y)) continue; const sp = specie(x, y, 'bosco'), grande = caso(a + 7, b) < .82; L.push(albero(x, y, (2.6 + 2.6 * caso(a, b + 3)) * ALTO[SPECIE[sp]] * .8 * (grande ? 1 : .55), sp));
    // sottobosco: polloni e cespugli tra un tronco e l'altro, solo da vicino
    if (caso(a, b + 11) < .55) { const u = x + 2.4 + 2.6 * caso(a + 1, b + 11), v = y + 2.4 + 2.6 * caso(a + 11, b + 1); if (TER.libero(u, v)) { const q = albero(u, v, 1.4 + 2.2 * caso(a, b + 13), caso(a + 13, b) < .7 ? 1 : 2); q.basso = true; q.h -= .28 * (1.4 + 2.2 * caso(a, b + 13)); q.m.elements[13] = q.h; /* il piede sta sotto terra: resta la chioma, a cespuglio */ L.push(q); } } }
  if (caselle.size > 400) caselle.delete(caselle.keys().next().value); caselle.set(k, L); return L; }

/* le chiome disegnate dal gioco (piazzate da citta.js e dal territorio): un albero vero al posto di ciascuna */
const fonti = [], mt = new T3.Matrix4(), po = new T3.Vector3(), ro = new T3.Quaternion(), sc = new T3.Vector3();
function segui(mesh, tipo, altri = []) { copri(mesh); altri.forEach(copri); fonti.push({ mesh, tipo, firma: '', griglia: new Map() }); }
const visibile = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function leggiFonte(f) { const I = f.mesh, firma = I.count + ':' + I.instanceMatrix.version; if (firma === f.firma) return false; f.firma = firma; f.griglia = new Map();
  for (let i = 0; i < I.count; i++) { I.getMatrixAt(i, mt); mt.decompose(po, ro, sc); const x = po.x, y = -po.z, s = sc.x; let tipo = f.tipo, alto;
    if (tipo === 'rado') { if (TER.inBosco(x, y)) continue; tipo = 'campo'; }
    if (tipo === 'verde') { tipo = TER.terra(x, y) > 545 ? 'ulivo' : 'giardino'; }
    let sp, giu = 0; // quanto il piede va sotto terra: resta la chioma, a cespuglio
    if (tipo === 'sponda') { const n = caso(Math.round(x * 5), Math.round(y * 5) + 9); // lungo l'acqua: cespugli di salice e carpino, ogni tanto un salice o un pioppo
      if (n < .22) { sp = n < .08 ? 6 : 7; alto = sp === 6 ? 5 + 2.5 * s : 3.2 + 1.8 * s; } else { sp = n < .7 ? 7 : 1; alto = s * 2.7; giu = .3 * alto; } }
    else if (tipo === 'orto') { sp = specie(x, y, 'giardino'); alto = 1.4 + 2 * s; }
    else if (tipo === 'pensile') { sp = s > 2 ? 4 : 2; alto = s > 2 ? 14 : 2 * s; }
    else if (tipo === 'cima') { sp = caso(Math.round(x * 5), Math.round(y * 5) + 9) < .6 ? 1 : 2; alto = 2.4 * s; giu = .34 * alto; } // cespugli in cima a un muro: il piede è alla quota della chioma di prima, non a terra
    else { sp = specie(x, y, tipo); alto = f.tipo === 'verde' ? (sp === 5 ? 1.4 + s * 1.4 : 1.6 + s * 1.8) : s * ALTO[SPECIE[sp]]; }
    const a = albero(x, y, alto, sp); if (tipo === 'pensile') { a.h = po.y - s * .5; a.m.elements[13] = a.h; a.basso = s <= 2; } if (tipo === 'cima') { a.h = po.y - s * .5; a.basso = false; } if (giu) { a.h -= giu; a.m.elements[13] = a.h; }
    const k = Math.floor(x / T) + ':' + Math.floor(y / T); (f.griglia.get(k) || (f.griglia.set(k, []), f.griglia.get(k))).push(a); }
  return true; }

/* ---------- ogni fotogramma ---------- */
const largo = new T3.Matrix4(); let stato = '', ult = null, ombra = null, rado = null; const dir = new T3.Vector3();
function aggiorna(cam) {
  occhio.value.copy(cam.position); if (!maglie) return;
  if (!rado) { rado = TER.gruppo.children.find(o => o.isInstancedMesh && o.material === chioma); if (rado) segui(rado, 'rado'); }
  let nuove = false, vis = ''; for (const f of fonti) { nuove = leggiFonte(f) || nuove; vis += visibile(f.mesh) ? 1 : 0; }
  cam.getWorldDirection(dir); const px = cam.position.x, pz = cam.position.z, piano = Math.hypot(dir.x, dir.z), az = Math.atan2(dir.x, dir.z);
  const s = vis + ':' + cam.aspect.toFixed(2);
  if (!nuove && s === stato && ult && Math.hypot(px - ult[0], cam.position.y - ult[1], pz - ult[2]) < 4 && Math.abs(Math.atan2(Math.sin(az - ult[3]), Math.cos(az - ult[3]))) < .14 && Math.abs(dir.y - ult[4]) < .15) return;
  stato = s; ult = [px, cam.position.y, pz, az, dir.y];
  const apertura = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + .32, soglia = piano > .6 && apertura < 1.5 ? Math.cos(apertura) * piano : -2;
  for (const a of maglie) for (const b of a) for (const I of b) I.count = 0;
  const metti = (p, l) => { const I = maglie[p.sp][p.v][l], k = I.count; if (k >= I.userData.posti) return; if (l && SPECIE[p.sp] !== 'cipresso') { largo.copy(p.m); for (const i of [0, 1, 2, 8, 9, 10]) largo.elements[i] *= 1.3; I.setMatrixAt(k, largo); } else I.setMatrixAt(k, p.m); I.setColorAt(k, p.c); I.count = k + 1; };
  const prendi = L => { for (const p of L) { const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz, p.h - cam.position.y); if (d > D2 + 12) continue; if (d > VICINI && dx * dir.x + dz * dir.z < soglia * Math.hypot(dx, dz)) continue; if (d < D1 + 12) metti(p, 0); if (d > D1 - 12 && !p.basso) metti(p, 1); } };
  const n = Math.ceil((D2 + 12) / T), ci = Math.floor(px / T), cj = Math.floor(-pz / T);
  if (cam.position.y < 1e4) for (let i = ci - n; i <= ci + n; i++) for (let j = cj - n; j <= cj + n; j++) { // dalla casella più vicina al punto più lontano
    const x = Math.max(i * T, Math.min(px, (i + 1) * T)), y = Math.max(j * T, Math.min(-pz, (j + 1) * T)), dx = x - px, dy = y + pz; if (dx * dx + dy * dy > (D2 + 12) ** 2) continue;
    const mx = (i + .5) * T - px, mz = -(j + .5) * T - pz, md = Math.hypot(mx, mz); if (md > VICINI + 50 && mx * dir.x + mz * dir.z < soglia * md - 45) continue;
    const terreno = TER.terra((i + .5) * T, (j + .5) * T) - ZERO; if (Math.abs(cam.position.y - terreno) < D2 + 60) prendi(casella(i, j));
    const k = i + ':' + j; for (const f of fonti) { const L = f.griglia.get(k); if (L && visibile(f.mesh)) prendi(L); } }
  for (const a of maglie) for (const b of a) for (const I of b) { I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; I.visible = I.count > 0; }
  if (nuove || !ombra || Math.hypot(px - ombra[0], pz - ombra[1]) > 12) { ombra = [px, pz]; R.shadowMap.needsUpdate = true; } }

return { segui, aggiorna, get quanti() { const n = [0, 0]; if (maglie) for (const a of maglie) for (const b of a) b.forEach((I, l) => n[l] += I.count); return n; } };
};
