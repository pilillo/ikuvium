/* L'inverno: neve su tutto quello che guarda in su, cielo coperto, fiocchi che cadono.
   Va caricato subito dopo three.min.js, prima che si compili il primo materiale.
   La accende il passo di missione che ha "neve: true". */
(function (T3) {
'use strict';
/* un Float32Array a due posti (vec2) e non un numero: three lo passa per riferimento a tutti i materiali
   e ne confronta il contenuto, così un cambio arriva alla scheda grafica */
const forza = new Float32Array(2);
/* solo i materiali illuminati: gli altri non hanno le normali */
const VERTICE = `#include <fog_vertex>
{ vec3 nn = objectNormal; vec4 pp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  nn = mat3(instanceMatrix) * nn; pp = instanceMatrix * pp;
  #endif
  vNeve = vec4((modelMatrix * pp).xyz, normalize(mat3(modelMatrix) * nn).y); }`;
/* dopo il colore del materiale, prima delle luci */
/* NEVE_RADA: il materiale dice punto per punto quanta neve tiene (boschi.js: gli alberi spogli) */
/* NEVE_DIPINTA: la neve sta già nel disegno (la vite spoglia), qui non se ne aggiunge */
const TINTA = `
#ifndef NEVE_DIPINTA
if (uNeve.x > 0.0) {
  float chiazza = sin(vNeve.x * 1.3) * sin(vNeve.z * 1.7) * 0.5 + sin(vNeve.x * 0.29 + vNeve.z * 0.41) * 0.5;
  float n = uNeve.x * smoothstep(0.45, 0.85, vNeve.w + chiazza * 0.14) * (0.86 + 0.1 * chiazza);
  #ifdef NEVE_RADA
  n *= neveRada;
  #endif
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.81, 0.86), n);
}
#endif
`;
for (const [k, dopo] of [['lambert', 'specularmap_fragment'], ['phong', 'specularmap_fragment'], ['standard', 'roughnessmap_fragment'], ['physical', 'roughnessmap_fragment']]) {
  const L = T3.ShaderLib[k]; if (!L) continue;
  L.uniforms.uNeve = { value: forza };
  L.vertexShader = 'varying vec4 vNeve;\n' + L.vertexShader.replace('#include <fog_vertex>', VERTICE);
  L.fragmentShader = 'uniform vec2 uNeve;\nvarying vec4 vNeve;\n' + L.fragmentShader.replace(`#include <${dopo}>`, `#include <${dopo}>` + TINTA);
}
const avvisati = []; /* chi d'inverno cambia aspetto: lo sa subito, e poi a ogni cambio */
let acceso = false, fiocchi = null, prima = null;
function imposta(citta, si) {
  if (fiocchi) fiocchi.visible = si && citta.modo !== 'alto';
  if (si === acceso) return; acceso = si; forza[0] = si ? 1 : 0; for (const f of avvisati) f(si);
  const S = citta.scena.parent || citta.scena;
  if (!prima) prima = { nebbia: S.fog.color.clone(), luci: S.children.filter(o => o.isLight).map(o => [o, o.intensity, o.color.clone()]), volta: S.children.find(o => o.isMesh && o.material.side === T3.BackSide) };
  S.fog.color.copy(prima.nebbia); if (si) S.fog.color.setRGB(.55, .58, .63);
  for (const [l, i, c] of prima.luci) { l.intensity = si ? i * (l.isDirectionalLight ? .55 : 1) : i; l.color.copy(c); if (si) l.color.multiply(new T3.Color(.88, .93, 1)); }
  if (prima.volta) prima.volta.material.color.setRGB(si ? 1.5 : 1, si ? 1.05 : 1, si ? .82 : 1);
  citta.tocca();
}
/* i fiocchi stanno in un cubo che segue chi guarda */
function nevica(citta, dt) {
  if (!acceso) return;
  const S = citta.scena.parent || citta.scena, g = citta.giocatore, lato = 36, alto = 18;
  if (!fiocchi) {
    const n = 1400, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([Math.random() * lato - lato / 2, Math.random() * alto, Math.random() * lato - lato / 2], i * 3);
    const geo = new T3.BufferGeometry(); geo.setAttribute('position', new T3.BufferAttribute(p, 3));
    fiocchi = new T3.Points(geo, new T3.PointsMaterial({ color: 0xffffff, size: .07, transparent: true, opacity: .85, depthWrite: false })); fiocchi.frustumCulled = false; S.add(fiocchi);
  }
  const a = fiocchi.geometry.attributes.position, p = a.array;
  for (let i = 0; i < p.length; i += 3) { p[i] += Math.sin(p[i + 1] + i) * dt * .25; p[i + 1] -= dt * 1.1; if (p[i + 1] < 0) p[i + 1] += alto; }
  a.needsUpdate = true; fiocchi.position.set(g.x, citta.quota(g.x, g.y) - 500 - 3, -g.y); citta.tocca();
}
window.Neve = { imposta, nevica, quando(f) { avvisati.push(f); f(acceso); }, get accesa() { return acceso; } };
})(window.THREE);
