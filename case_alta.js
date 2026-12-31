/* Ikuvium · case comuni più definite, solo in qualità alta (media e bassa non cambiano).
   Tre cose: rilievo alle trame disegnate in citta.js (mappa delle normali ricavata dalle trame stesse, più una grana);
   travetti, coppi di gronda, cantonali e marcapiani; imposte di legno, diverse da finestra a finestra. Le porte e finestre ricche stanno in modelli/kit_alta.js.
   Piante, altezze e aperture restano quelle di citta.js. I particolari sono forme correnti dell'edilizia medievale, non rilievi di case precise: IPOTESI. */
window.creaCaseAlta = function ({ T3, S, ZERO, terra, ridisegna }) {
  const caso = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ---------- grana: rumore a due scale, ripetibile ---------- */
  const grana = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), I = g.createImageData(n, n);
    const v = (x, y, p) => { const m = n / p, i = Math.floor(x / p), j = Math.floor(y / p), u = x / p - i, w = y / p - j, r = (a, b) => caso((a % m) + (b % m) * m, p), l = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t); return l(l(r(i, j), r(i + 1, j), u), l(r(i, j + 1), r(i + 1, j + 1), u), w); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = (y * n + x) * 4; I.data[k] = I.data[k + 1] = I.data[k + 2] = 255 * (v(x, y, 2) * .35 + v(x, y, 8) * .35 + v(x, y, 32) * .3); I.data[k + 3] = 255; }
    g.putImageData(I, 0, 0); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; return t; })();
  /* la grana si legge in coordinate del mondo: non dipende da come è stesa la trama, e due case vicine non mostrano la stessa macchia */
  function sporca(m, forza) { m.onBeforeCompile = h => { h.uniforms.tGrana = { value: grana };
      h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w = instanceMatrix * w;\n#endif\n vG = (modelMatrix * w).xyz; }');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tGrana; varying vec3 vG;').replace('#include <color_fragment>', `#include <color_fragment>
      { /* grana proiettata secondo l'orientamento della faccia: con una proiezione sola, sui muri di traverso si stirava in venature */
        vec3 w = abs(normalize(cross(dFdx(vG), dFdy(vG)))); w *= w; w *= w; w /= w.x + w.y + w.z;
        #define GRANA(k, o) (texture2D(tGrana, vG.zy * k + o).r * w.x + texture2D(tGrana, vG.xz * k + o).r * w.y + texture2D(tGrana, vG.xy * k + o).r * w.z)
        diffuseColor.rgb *= 1. + ${forza.toFixed(2)} * ((GRANA(1.9, 0.) - .5) * 1.1 + (GRANA(.23, .37) - .5) * .7); }`); };
    m.extensions = { derivatives: true }; m.customProgramCacheKey = () => 'grana' + forza; return m; }

  /* ---------- rilievo dalle trame: chiaro = sporgente (le pietre), scuro = incavo (fughe e vani) ---------- */
  function normali(img, forza, rumore) { const k = Math.min(1, 1024 / img.width), W = Math.round(img.width * k), H = Math.round(img.height * k), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data, a = new Float32Array(W * H), b = new Float32Array(W * H), I = g.createImageData(W, H), O = I.data;
    for (let i = 0; i < W * H; i++) a[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255 + rumore * (caso(i % 911, i / 911 | 0) - .5);
    for (let y = 0; y < H; y++) { const r = y * W, su = ((y + H - 1) % H) * W, giu = ((y + 1) % H) * W; for (let x = 0; x < W; x++) { const s = (x + W - 1) % W, t = (x + 1) % W; b[r + x] = (a[r + x] * 2 + a[r + s] + a[r + t] + a[su + x] + a[giu + x]) / 6; } }
    for (let y = 0; y < H; y++) { const r = y * W, su = ((y + H - 1) % H) * W, giu = ((y + 1) % H) * W; for (let x = 0; x < W; x++) { const nx = -(b[r + (x + 1) % W] - b[r + (x + W - 1) % W]) * forza, ny = (b[giu + x] - b[su + x]) * forza, L = Math.hypot(nx, ny, 1), o = (r + x) * 4; O[o] = 128 + 127 * nx / L; O[o + 1] = 128 + 127 * ny / L; O[o + 2] = 128 + 127 / L; O[o + 3] = 255; } }
    g.putImageData(I, 0, 0); return c; }
  let costo = 0;
  /* il rilievo si calcola dopo l'avvio, una trama per volta: nel frattempo il muro è piatto, come prima */
  const coda = [], piatta = () => { const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = 'rgb(128,128,255)'; g.fillRect(0, 0, 4, 4); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; return t; };
  function prossima() { const [t, img, f, r] = coda[0], t0 = performance.now(); t.dispose(); t.image = normali(img, f, r); t.needsUpdate = true; costo += performance.now() - t0; coda.shift(); ridisegna(); if (coda.length) setTimeout(prossima, 60); }
  const RILIEVO = { tetto: [3.2, .05], legno: [1.6, .08], calce: [1.2, .12], intonaco: [1.6, .06] }, fatti = {};
  function materiale(nome, base) { if (fatti[nome]) return fatti[nome]; const o = { color: base.color.clone(), vertexColors: true, side: T3.DoubleSide, shininess: 1, specular: 0 };
    if (base.map) { const [f, r] = RILIEVO[nome] || [1.4, .05]; o.map = base.map; o.normalMap = piatta(); o.normalScale = new T3.Vector2(.9, .9); coda.push([o.normalMap, base.map.image, f, r]); if (coda.length === 1) setTimeout(prossima, 300); }
    return fatti[nome] = sporca(new T3.MeshPhongMaterial(o), nome === 'tetto' ? .34 : .14); }

  /* ---------- pezzi ripetuti ---------- */
  const mat = sporca(new T3.MeshLambertMaterial({}), .22), gruppo = new T3.Group(); S.add(gruppo);
  const fai = (geo, n) => { const I = new T3.InstancedMesh(geo, mat, n); I.count = 0; I.frustumCulled = false; I.receiveShadow = true; I.setColorAt(0, new T3.Color(1, 1, 1)); gruppo.add(I); return I; };
  const cassa = fai(new T3.BoxGeometry(1, 1, 1), 90000);
  const coppo = fai(new T3.CylinderGeometry(.075, .095, 1, 7, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), 40000); coppo.material = mat.clone(); coppo.material.side = T3.DoubleSide; sporca(coppo.material, .26);
  const M4 = new T3.Matrix4(), col = new T3.Color(), tinte = {}; const lin = h => tinte[h] || (tinte[h] = new T3.Color(h).convertSRGBToLinear());
  let velo = [1, 1, 1];
  const colore = (h, k) => { const c = lin(h); return col.setRGB(c.r * k * velo[0], c.g * k * velo[1], c.b * k * velo[2]); };
  /* scatola: centro (x, y in pianta, z quota) e tre assi in pianta/quota: X lungo, Y in su, Z in fuori */
  function metti(I, x, y, z, X, Y, Z, c) { if (I.count >= I.instanceMatrix.count) return; M4.set(X[0], Y[0], Z[0], x, X[2], Y[2], Z[2], z - ZERO, -X[1], -Y[1], -Z[1], -y, 0, 0, 0, 1); if (M4.determinant() < 0) { const e = M4.elements; e[0] = -e[0]; e[1] = -e[1]; e[2] = -e[2]; } /* un'istanza specchiata si vedrebbe al rovescio; i pezzi sono simmetrici lungo X */ I.setMatrixAt(I.count, M4); I.setColorAt(I.count, c); I.count++; }
  const UP = h => [0, 0, h];

  function gronda(o) { const { P, G, alt, coperto, pend, povero } = o, h = o.h;
    for (let i = 0; i < G.length; i++) { if (!coperto[i]) continue; const j = (i + 1) % G.length, a = G[i], b = G[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .8) continue; const e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [e[1], -e[0]];
      // travetti: dal muro al filo di gronda, in pendenza come la falda
      const p = P[i], q = P[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]), spor = .5;
      for (let s = .3; s < l - .15; s += .56) { const u = s / l, z = alt[i] + (alt[j] - alt[i]) * u - .09, x = p[0] + (q[0] - p[0]) * u + n[0] * spor * .46, y = p[1] + (q[1] - p[1]) * u + n[1] * spor * .46;
        metti(cassa, x, y, z + pend * spor * .5, [e[0] * .09, e[1] * .09, 0], UP(.11), [n[0] * spor * .95, n[1] * spor * .95, -pend * spor * .95], colore('#8a6a48', .8 + .3 * caso(i, s * 9 | 0))); }
      if (povero) continue;
      // coppi: la fila di bordo che sporge e rompe il filo netto della falda
      for (let s = .11; s < L - .05; s += .22) { const u = s / L, x = a[0] + (b[0] - a[0]) * u - n[0] * .1, y = a[1] + (b[1] - a[1]) * u - n[1] * .1, z = alt[i] + (alt[j] - alt[i]) * u + .085 + pend * .1, k = s * 31 + i * 7 | 0;
        metti(coppo, x, y, z, [e[0], e[1], 0], [-n[0] * pend, -n[1] * pend, 1], [n[0] * .42, n[1] * .42, -.42 * pend], colore(k % 5 === 0 ? '#b98462' : k % 7 === 0 ? '#8e5038' : '#a9603f', .82 + .34 * caso(k, h * 1000 | 0))); } } }

  /* uno spigolo è libero se nessuna casa vicina gli si appoggia: altrimenti i blocchi restano mezzi sepolti e spuntano come righe */
  let intorno = [];
  const dentro = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  const occupato = (o, x, y) => intorno.some(q => q !== o && Math.abs(q.p[0] - x) < 30 && Math.abs(q.p[1] - y) < 30 && dentro(q.P, x, y));
  /* cantonali: blocchi squadrati alternati agli spigoli che danno su una via */
  function cantonali(o) { const { P, gr, aperto, h } = o; if (caso(h * 977, 1) > (o.intonaco ? .45 : .85)) return;
    const n = P.length, tono = .94 + .12 * caso(h * 977, 2);
    for (let i = 0; i < n; i++) { const p = P[(i + n - 1) % n], c = P[i], s = P[(i + 1) % n], L1 = Math.hypot(c[0] - p[0], c[1] - p[1]), L2 = Math.hypot(s[0] - c[0], s[1] - c[1]); if (L1 < 1.4 || L2 < 1.4 || !(aperto[(i + n - 1) % n] || aperto[i])) continue;
      const e1 = [(p[0] - c[0]) / L1, (p[1] - c[1]) / L1], e2 = [(s[0] - c[0]) / L2, (s[1] - c[1]) / L2], giro = (c[0] - p[0]) * (s[1] - c[1]) - (c[1] - p[1]) * (s[0] - c[0]); if (giro / (L1 * L2) < .5) continue; // solo spigoli che sporgono
      const n1 = [-e1[1], e1[0]], n2 = [e2[1], -e2[0]];
      if ([[e1, n1], [e2, n2]].some(([e, nn]) => [.06, .3, .6].some(l => occupato(o, c[0] + e[0] * l + nn[0] * .03, c[1] + e[1] * l + nn[1] * .03))) || occupato(o, c[0] - (e1[0] + e2[0]) * .2, c[1] - (e1[1] + e2[1]) * .2)) continue;
      const z0 = terra(c[0], c[1]) - .15; let k = 0;
      for (let z = z0; z + .3 <= gr - .12; z += .34, k++) for (const [e, nn, pari] of [[e1, [-e1[1], e1[0]], 0], [e2, [e2[1], -e2[0]], 1]]) { const lun = (k % 2 === pari ? .54 : .31) * (.85 + .3 * caso(k + i * 37, h * 500 | 0));
        metti(cassa, c[0] + e[0] * lun / 2 + nn[0] * .012, c[1] + e[1] * lun / 2 + nn[1] * .012, z + .16, [e[0] * lun, e[1] * lun, 0], UP(.315), [nn[0] * .06, nn[1] * .06, 0], colore(o.pietra, tono * (.94 + .12 * caso(k * 3 + pari, i + h * 300 | 0)))); } } }

  /* marcapiano sotto le finestre, in circa un terzo delle case di pietra */
  function marcapiani(o) { const { P, gr, aperto, h, piani } = o; if (!piani || o.intonaco || caso(h * 613, 3) > .34) return; const z = gr - 2.373 - .2;
    for (let i = 0; i < P.length; i++) { if (!aperto[i]) continue; const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1.7) continue; const e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [e[1], -e[0]];
      for (let s = 0; s < L; s += 1.1) { const l = Math.min(1.1, L - s); metti(cassa, a[0] + e[0] * (s + l / 2) + n[0] * .04, a[1] + e[1] * (s + l / 2) + n[1] * .04, z, [e[0] * (l - .015), e[1] * (l - .015), 0], UP(.12), [n[0] * .1, n[1] * .1, 0], colore('#c2b396', .96 + .08 * caso(s * 7 | 0, i))); } } }

  /* imposte: aperte contro il muro, una sola, socchiuse, o nessuna */
  const FINESTRE = { f_tonda: [.36, 1.08], f_ogiva: [.36, .95], f_quadra: [.45, 1.42] };
  function imposte(v) { const d = FINESTRE[v.k]; if (!d) return; const h = caso(Math.round(v.p[0] * 7) + Math.round(v.y * 3) * 101, Math.round(v.p[1] * 7)); if (h > .46) return;
    const [mezzo, alto] = d, e = v.e, n = [e[1], -e[0]], w = mezzo * v.s, legno = h < .09 ? '#6d6a55' : h < .16 ? '#7a4a34' : '#7d5c3c';
    for (const lato of [-1, 1]) { if (h > .3 && lato > 0) continue;
      const gira = h > .38 ? 1.15 + caso(h * 91, lato + 2) * .7 : 2.85 + .2 * caso(h * 53, lato + 2); // angolo dal vano: ~π = contro il muro
      const dir = [-lato * Math.cos(gira) * e[0] + n[0] * Math.sin(gira), -lato * Math.cos(gira) * e[1] + n[1] * Math.sin(gira)], sp = [-dir[1], dir[0]], cardine = w + .02;
      const cx = v.p[0] + e[0] * lato * cardine + n[0] * .17, cy = v.p[1] + e[1] * lato * cardine + n[1] * .17, pezzo = (s, z, lu, al, sf, t) => metti(cassa, cx + dir[0] * s + sp[0] * sf, cy + dir[1] * s + sp[1] * sf, v.y + z, [dir[0] * lu, dir[1] * lu, 0], UP(al), [sp[0] * t, sp[1] * t, 0], colore(legno, .85 + .3 * caso(s * 100 | 0, h * 1000 | 0)));
      for (let k = 0; k < 3; k++) pezzo(w * (k + .5) / 3, alto / 2 + .02, w / 3 - .012, alto - .04, 0, .032);
      for (const z of [.2, .78]) for (const sf of [-.026, .026]) pezzo(w / 2, alto * z, w - .03, .055, sf, .018); } }

  function vicino(vani, x, y, raggio, t) { velo = t; cassa.count = coppo.count = 0;
    intorno = vani.filter(v => v.k === 'orlo' && Math.abs(v.p[0] - x) < raggio + 30 && Math.abs(v.p[1] - y) < raggio + 30);
    if (raggio > 0 && Math.abs(x) < 1e5) for (const v of vani) { const dx = v.p[0] - x, dy = v.p[1] - y; if (dx * dx + dy * dy > raggio * raggio) continue;
      if (v.k === 'orlo') { if (v.G) gronda(v); cantonali(v); marcapiani(v); } else imposte(v); }
    for (const I of [cassa, coppo]) { window.Fluidita.soloUsate(I); I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; } }
  return { materiale, vicino, kit: m => sporca(m, .22), get quanti() { return [cassa.count, coppo.count, costo | 0]; } };
};
