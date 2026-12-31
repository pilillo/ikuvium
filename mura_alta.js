/* Ikuvium · mura in alta risoluzione: conci veri, uno per uno, su facce, merli e camminamento, solo vicino a chi guarda.
   Non tocca la città: riceve i pezzi di muro che muraK ha appena disegnato e li riveste; il muro liscio sotto fa da malta.
     window.MuraAlta(THREE, pezzi, { terra, ZERO }) -> Group, da aggiungere al gruppo delle mura
   pezzi: { p0, p1, m0, m1, n, H, s, t: { v } } come in citta.js. Misure delle pietre stimate, non rilevate. */
(function () {
'use strict';
if (window.QUALITA && window.QUALITA.livello !== 'alta') return;
const VICINO = 42 /* m entro cui ci sono i conci */, PASSO = 6 /* si ricalcola ogni tanti metri di cammino */, MASSIMO = 9000 /* conci per forma */, FORME = 4, W = 1.7;
const caso = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

/* un blocco unitario con gli spigoli tondi e le facce sbozzate */
function concio(T3, seme) {
  const g = new T3.BoxGeometry(1, 1, 1, 4, 3, 2), p = g.attributes.position, r = [.07, .13, .18];
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], dentro = v.map((c, k) => Math.max(-.5 + r[k], Math.min(.5 - r[k], c))), d = v.map((c, k) => (c - dentro[k]) / r[k]), l = Math.hypot(...d) || 1;
    const q = dentro.map((c, k) => c + d[k] / l * r[k]), h = Math.round(q[0] * 37) * 3 + Math.round(q[1] * 41) * 5 + Math.round(q[2] * 43) * 7;
    p.setXYZ(i, q[0] + (caso(h, seme) - .5) * .035, q[1] + (caso(h, seme + 1) - .5) * .07, q[2] + (caso(h, seme + 2) - .5) * .22);
  }
  g.computeVertexNormals(); return g;
}
/* grana della pietra: colore quasi bianco e rilievo, dipinti una volta */
function trame(T3) {
  const N = 512, alt = new Float32Array(N * N);
  for (const [k, peso] of [[8, .5], [32, .3], [96, .2], [192, .12]]) { const s = N / k;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = Math.floor(x / s), j = Math.floor(y / s), u = x / s - i, v = y / s - j, c = (a, b) => caso(a % k + k * 7, b % k), f = t => t * t * (3 - 2 * t);
      alt[y * N + x] += peso * ((c(i, j) * (1 - f(u)) + c(i + 1, j) * f(u)) * (1 - f(v)) + (c(i, j + 1) * (1 - f(u)) + c(i + 1, j + 1) * f(u)) * f(v)); } }
  const tela = dipinge => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), I = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4; I.data.set(dipinge(x, y), o); I.data[o + 3] = 255; } g.putImageData(I, 0, 0); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; return t; };
  const a = (x, y) => alt[((y + N) % N) * N + (x + N) % N];
  const colore = tela((x, y) => { const v = 190 + 75 * a(x, y) - (caso(x, y) > .985 ? 45 : 0); return [v, v - 2, v - 7]; });
  const rilievo = tela((x, y) => { const dx = (a(x + 1, y) - a(x - 1, y)) * 7, dy = (a(x, y + 1) - a(x, y - 1)) * 7, l = Math.hypot(dx, dy, 1); return [128 - 127 * dx / l, 128 + 127 * dy / l, 128 + 127 / l]; });
  colore.encoding = T3.sRGBEncoding; return { colore, rilievo };
}

let comune = null;
function prepara(T3) {
  if (comune) return comune;
  const { colore, rilievo } = trame(T3);
  return comune = { forme: Array.from({ length: FORME }, (_, i) => concio(T3, i * 11 + 3)), mat: new T3.MeshPhongMaterial({ map: colore, normalMap: rilievo, shininess: 3, specular: 0x111111 }) };
}

window.MuraAlta = function (T3, pezzi, { terra, ZERO }) {
  const { forme, mat } = prepara(T3), gruppo = new T3.Group(); gruppo.name = 'mura_alta';
  const mesh = forme.map(f => { const m = new T3.InstancedMesh(f, mat, MASSIMO); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.raycast = () => {}; /* i clic restano al muro sotto */ m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(MASSIMO * 3), 3); gruppo.add(m); return m; });
  const M4 = new T3.Matrix4(), X = new T3.Vector3(), Y = new T3.Vector3(), Z = new T3.Vector3(), col = new T3.Color(), base = new T3.Color('#d3c5a7'), mattone = new T3.Color('#a9765a');
  const n = [0, 0, 0, 0];
  /* un concio: centro in coordinate di gioco (x, y, quota), direzione lungo il muro e versore verso fuori, misure */
  function posa(x, y, q, ex, ey, nx, ny, lungo, alto, fondo, seme, tono) {
    const f = Math.floor(caso(seme, 1) * FORME), i = n[f]; if (i >= MASSIMO) return; n[f]++;
    X.set(ex, 0, -ey).multiplyScalar(lungo); Y.set(0, alto, 0); Z.set(nx, 0, -ny); if (new T3.Vector3().crossVectors(X, Y).dot(Z) < 0) X.negate(); Z.multiplyScalar(fondo);
    M4.makeBasis(X, Y, Z).setPosition(x, q - ZERO, -y); mesh[f].setMatrixAt(i, M4);
    const c = caso(seme, 2), k = (.955 + .09 * caso(seme, 3)) * tono; col.copy(c < .004 ? mattone : base).multiplyScalar(k); if (c > .85) col.offsetHSL(0, -.02, -.015);
    col.convertSRGBToLinear(); mesh[f].setColorAt(i, col);
  }
  /* una faccia verticale da a a b: corsi orizzontali, conci sfalsati */
  function faccia(a, b, nx, ny, basso0, basso1, alto0, alto1, seme, tono) {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < .05) return; const ex = dx / L, ey = dy / L;
    let q = Math.floor(Math.min(basso0, basso1) / .5) * .5;
    for (let r = 0; q < Math.max(alto0, alto1) - .04; r++) {
      const riga = Math.round(q * 100), h = .2 + .08 * caso(riga, 5);
      let u = -caso(riga, seme) * .35;
      for (let j = 0; u < L; j++) {
        const l = .26 + .4 * caso(riga + j, seme + 9) ** 1.5, u0 = Math.max(0, u), u1 = Math.min(L, u + l), m = (u0 + u1) / 2 / L; u += l;
        const suolo = basso0 + (basso1 - basso0) * m, cima = alto0 + (alto1 - alto0) * m, q0 = Math.max(q, suolo), q1 = Math.min(q + h, cima);
        if (u1 - u0 < .07 || q1 - q0 < .06) continue;
        const sporge = .01 + .014 * caso(riga * 3 + j, seme), c = (u0 + u1) / 2;
        posa(a[0] + ex * c + nx * (sporge - .07), a[1] + ey * c + ny * (sporge - .07), (q0 + q1) / 2, ex, ey, nx, ny, u1 - u0 - .009, q1 - q0 - .009, .14, seme * 1009 + riga * 13 + j, tono);
      }
      q += h;
    }
  }
  function riveste(cx, cy, ch) {
    n.fill(0);
    const vicini = pezzi.map((z, i) => ({ z, i, d: Math.hypot((z.p0[0] + z.p1[0]) / 2 - cx, (z.p0[1] + z.p1[1]) / 2 - cy) })).filter(q => q.d < VICINO).sort((a, b) => a.d - b.d);
    for (const { z, i } of vicini) {
      const { p0, p1, m0, m1, H, e, s, t } = z, nm = z.n, h0 = z.h0 ?? terra(...p0), h1 = z.h1 ?? terra(...p1), b0 = z.g0 ?? h0, b1 = z.g1 ?? h1 /* cima in piano sul fosso, base fin dove scende */, tono = t.v ? 1 : .88, di = (p, m, k) => [p[0] + m[0] * W / 2 * k, p[1] + m[1] * W / 2 * k];
      const lato = (cx - p0[0]) * nm[0] + (cy - p0[1]) * nm[1];       /* > 0: si guarda da fuori */
      for (const k of [1, -1]) { if (lato * k < -W) continue; faccia(di(p0, m0, k), di(p1, m1, k), nm[0] * k, nm[1] * k, b0 - .3, b1 - .3, h0 + H, h1 + H, i * 2 + (k > 0 ? 1 : 0), tono); }
      /* camminamento: lastre, viste solo da chi sta in alto */
      if (ch > Math.max(h0, h1) + H) {
        const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), ex = (p1[0] - p0[0]) / L, ey = (p1[1] - p0[1]) / L;
        for (let r = 0, v = -W / 2; v < W / 2 - .05; r++) { const w = Math.min(W / 2 - v, .36 + .2 * caso(r, i));
          for (let j = 0, u = -caso(i, r) * .3; u < L; j++) { const l = .35 + .4 * caso(j + r * 7, i), u0 = Math.max(0, u), u1 = Math.min(L, u + l), c = (u0 + u1) / 2; u += l; if (u1 - u0 < .08) continue;
            /* posato di piatto: l'altezza del blocco fa da larghezza della lastra, la profondità da spessore */
            const x = p0[0] + ex * c + nm[0] * (v + w / 2), y = p0[1] + ey * c + nm[1] * (v + w / 2), q = h0 + (h1 - h0) * c / L + H;
            piatta(x, y, q - .025 + .016 * caso(j, i + r), ex, ey, u1 - u0 - .016, w - .016, i * 997 + r * 31 + j, tono * .94); }
          v += w; }
      }
      /* merli: stessa regola di muraK */
      if (s === 1) { const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), N = Math.max(1, Math.round(l / 1.5));
        for (let k = 0; k < N; k++) { const g = (k + .5) / N, qx = p0[0] + (p1[0] - p0[0]) * g + nm[0] * .5, qy = p0[1] + (p1[1] - p0[1]) * g + nm[1] * .5, hh = h0 + (h1 - h0) * g + H, lm = Math.min(1, l / N * .68) / 2, wm = .3;
          const P = [[-lm, -wm], [lm, -wm], [lm, wm], [-lm, wm]].map(([u, v]) => [qx + e[0] * u + nm[0] * v, qy + e[1] * u + nm[1] * v]);
          for (const [a, b, fx, fy] of [[0, 1, -nm[0], -nm[1]], [1, 2, e[0], e[1]], [2, 3, nm[0], nm[1]], [3, 0, -e[0], -e[1]]]) if ((cx - P[a][0]) * fx + (cy - P[a][1]) * fy > -1) faccia(P[a], P[b], fx, fy, hh, hh, hh + 1.2, hh + 1.2, i * 31 + k * 7 + a, tono);
          piatta(qx, qy, hh + 1.21, e[0], e[1], lm * 2 + .06, wm * 2 + .06, i * 131 + k, tono * 1.06); } }
    }
    mesh.forEach((m, f) => { m.count = n[f]; window.Fluidita.soloUsate(m); m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  }
  function piatta(x, y, q, ex, ey, lungo, largo, seme, tono) {
    const f = Math.floor(caso(seme, 1) * FORME), i = n[f]; if (i >= MASSIMO) return; n[f]++;
    X.set(ex, 0, -ey); Z.set(0, 1, 0); Y.crossVectors(Z, X); M4.makeBasis(X.multiplyScalar(lungo), Y.multiplyScalar(largo), Z.multiplyScalar(.07)).setPosition(x, q - ZERO, -y); mesh[f].setMatrixAt(i, M4);
    col.copy(base).multiplyScalar((.78 + .34 * caso(seme, 3)) * tono).convertSRGBToLinear(); mesh[f].setColorAt(i, col);
  }
  /* un segnaposto sempre disegnato ci dà la camera: si rifà il rivestimento quando ci si è mossi */
  const spia = new T3.Mesh(new T3.BufferGeometry().setAttribute('position', new T3.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new T3.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  spia.frustumCulled = false; spia.raycast = () => {}; spia.renderOrder = -2; let ultimo = null; const pos = new T3.Vector3();
  spia.onBeforeRender = (r, s, cam) => { pos.setFromMatrixPosition(cam.matrixWorld); if (ultimo && pos.distanceTo(ultimo) < PASSO) return; ultimo = (ultimo || new T3.Vector3()).copy(pos); riveste(pos.x, -pos.z, pos.y + ZERO); };
  gruppo.add(spia); gruppo.userData.riveste = riveste; gruppo.userData.conta = () => n.reduce((a, b) => a + b, 0);
  return gruppo;
};
})();
