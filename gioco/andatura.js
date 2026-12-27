/* Il passo di chi guarda in prima persona: mani e arma oscillano a tempo, la veduta sale e scende appena; di corsa di più e più in fretta.
   Segue lo spostamento vero (contro un muro non si cammina sul posto). La mira non si tocca: la veduta si muove solo in altezza.
   const a = Andatura.crea(); a.passo(dt, x, y) -> { x, y, r (mani: di lato, in alto, rollio), occhi (altezza della veduta), v } */
(function (G) {
'use strict';
function crea() {
  let px = null, py = 0, v = 0, fase = 0; const o = { x: 0, y: 0, r: 0, occhi: 0, v: 0 };
  return { ora: o, passo(dt, x, y) {
    if (!(dt > 0)) return o; /* in pausa resta com'è */
    let ist = px === null ? 0 : Math.hypot(x - px, y - py) / dt; px = x; py = y; if (ist > 9) ist = v; /* uno spostamento di colpo non è una corsa */
    v += (ist - v) * Math.min(1, dt * 9);
    const a = Math.max(0, Math.min(1, (v - .4) / 1.8)) /* le spinte dei compagni non sono passi */, corsa = Math.max(0, Math.min(1, (v - 2.9) / 1.3));
    if (a) fase += dt * (1.25 + .32 * v) * Math.PI; /* passi al secondo */
    const su = Math.abs(Math.sin(fase)) - .6;
    o.x = Math.sin(fase) * a * (.014 + .02 * corsa); o.y = su * a * (.024 + .03 * corsa); o.r = Math.sin(fase) * a * (.012 + .022 * corsa); o.occhi = su * a * (.04 + .045 * corsa); o.v = v;
    return o;
  } };
}
G.Andatura = { crea };
})(typeof window !== 'undefined' ? window : globalThis);
