/* Ikuvium · le persone sono corpi solidi. Chi gioca ci scivola attorno; se una gli sbarra il passo la spinge di lato,
   e quella poi torna al suo posto; a cavallo si fanno da parte da sé. Se non c'è proprio dove scostarsi (un vicolo, una porta,
   un gruppo) dopo un attimo si passa attraverso: nessuno deve restare incastrato.
   I moduli tengono la posizione di ciascuno (p, in metri di citta.js): qui si sposta solo la figura, di quanto si è scansata.
   creaFolla({ muri(x, y), quota(x, y), ridisegna() }) -> { aggiungi(fornitore), blocca(da, a, cede), verso(x, y), passo(dt, giocatore, cede), corpi }
   fornitore(lista) aggiunge { o: gruppo three, p: [x, y], r: ingombro, fisso: non si spinge } per chi si vede. */
window.creaFolla = function ({ muri, quota, ridisegna }) {
const fornitori = [], stati = new Map(); // figura -> come si è scansata
let corpi = [], tutti = [], intento = null, io = null, fermo = null;
const IO = .28, RAGGIO = 14, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const stato = o => { let s = stati.get(o); if (!s) stati.set(o, s = { x: 0, y: 0, vuole: [0, 0], preme: 0, stallo: 0, passa: false, tocco: 0 }); return s; };
/* dove sta davvero: il suo posto più lo scarto */
const sta = c => { const s = stati.get(c.o); return s ? [c.p[0] + s.x, c.p[1] + s.y] : c.p; };
const raggio = c => (c.r || .3) + IO;

/* un passo di chi gioca da «da» ad «a»: lo ferma chi gli sta davanti (non chi ha già alle spalle, o da cui si sta allontanando) */
function blocca(da, a, cede) {
  for (const c of corpi) {
    if (Math.abs(c.p[0] - a[0]) > 3 || Math.abs(c.p[1] - a[1]) > 3) continue;
    const q = sta(c), d = dist(a, q), R = raggio(c);
    if (d >= R || d >= dist(da, q) - 1e-4) continue;
    const s = stato(c.o); if (s.passa) continue;
    s.tocco = .15; if (!cede) return true; // a cavallo (o col pilota) non si urta: si fanno da parte in passo()
  }
  return false;
}

/* c'è posto lì per chi si scosta? */
function posto(c, x, y, chi) {
  if (muri(x, y) || muri(x + .25, y) || muri(x - .25, y) || muri(x, y + .25) || muri(x, y - .25)) return false;
  if (Math.abs(quota(x, y) - quota(c.p[0], c.p[1])) > .6 || chi && Math.hypot(x - chi[0], y - chi[1]) < raggio(c)) return false;
  return !corpi.some(k => k.o !== c.o && dist([x, y], sta(k)) < (c.r || .3) + (k.r || .3) - .05);
}
/* di lato rispetto al verso di chi arriva, dalla parte dove già si trova; poi in avanti di sbieco */
function scansati(c, chi, v, largo) {
  const q = sta(c), lato = (q[0] - chi[0]) * v[1] - (q[1] - chi[1]) * v[0] >= 0 ? 1 : -1, base = Math.atan2(v[0], v[1]);
  for (const d of [largo, largo + .45]) for (const g of [1.57, -1.57, 1.05, -1.05, .6, -.6]) {
    const a = base + g * lato, x = q[0] + Math.sin(a) * d, y = q[1] + Math.cos(a) * d;
    if (Math.hypot(x - c.p[0], y - c.p[1]) < 2.4 && posto(c, x, y, chi)) return [x - c.p[0], y - c.p[1]];
  }
  return null;
}

/* per chi cammina da sé: andando da «da» ad «a» finirebbe addosso a qualcuno (o a chi gioca)? Allontanarsi si può sempre */
function occupato(o, da, a) {
  const addosso = (q, r) => Math.abs(q[0] - a[0]) < r && Math.abs(q[1] - a[1]) < r && dist(a, q) < r && dist(a, q) < dist(da, q) - 1e-4;
  return !!io && addosso(io, .85) || tutti.some(k => k.o !== o && addosso(sta(k), (k.r || .3) + .35));
}

return {
  occupato,
  aggiungi(f) { fornitori.push(f); },
  blocca,
  get chi() { return io; },
  get tutti() { return tutti.map(c => ({ p: sta(c), fisso: !!c.fisso })); }, // per le prove
  /* il verso in cui chi gioca vuole andare, anche se qualcosa lo ferma */
  verso(x, y) { intento = [x, y]; },
  get corpi() { return corpi.map(c => { const s = stati.get(c.o); return { p: sta(c), posto: c.p, scarto: s ? Math.hypot(s.x, s.y) : 0, passa: !!(s && s.passa) }; }); },
  passo(dt, chi, cede) {
    io = chi && [chi[0], chi[1]];
    tutti = []; for (const f of fornitori) f(tutti);
    for (const c of tutti) if (c.o.userData) c.o.userData.persona = true;
    corpi = chi ? tutti.filter(c => Math.abs(c.p[0] - chi[0]) < RAGGIO && Math.abs(c.p[1] - chi[1]) < RAGGIO) : [];
    const v = intento; intento = null; let mosso = false;
    if (chi && v) for (const c of corpi) {
      const q = sta(c), dx = q[0] - chi[0], dy = q[1] - chi[1], avanti = dx * v[0] + dy * v[1], fianco = Math.abs(dx * v[1] - dy * v[0]);
      const davanti = cede ? avanti > -.3 && avanti < 4.5 && fianco < 1.15 : avanti > 0 && Math.hypot(dx, dy) < raggio(c) + .3 && fianco < raggio(c);
      if (!davanti) continue;
      const s = stato(c.o); s.preme += dt; if (s.passa || !cede && s.preme < .25) continue;
      const nuovo = c.fisso ? null : scansati(c, chi, v, cede ? 1.1 : .75);
      if (nuovo) { s.vuole = nuovo; s.preme = 0; s.stallo = 0; }
      else if ((s.stallo += dt) > (cede ? .05 : .7)) s.passa = true; // non c'è dove andare: lo si lascia passare
    }
    /* garanzia: se chi gioca spinge da un pezzo e non avanza, chi gli sta addosso lo lascia passare, comunque siano messi */
    if (chi && v && !cede) { if (!fermo || dist(chi, fermo.p) > .6) fermo = { p: [chi[0], chi[1]], t: 0 };
      else if ((fermo.t += dt) > 1.6) for (const c of corpi) if (dist(chi, sta(c)) < raggio(c) + .7) { const s = stato(c.o); s.passa = true; s.tocco = .15; } }
    else fermo = null;
    /* chi si è scansato va dove vuole; quando ci si è allontanati torna al suo posto */
    const visti = new Set();
    for (const c of tutti) {
      const s = stati.get(c.o); if (!s) continue; visti.add(c.o);
      const lontano = !chi || dist(chi, c.p) > 2.2 && dist(chi, sta(c)) > 1.6;
      if (s.tocco > 0) s.tocco -= dt; else if (!v) s.preme = 0;
      if (lontano) { s.passa = false; s.stallo = 0; s.vuole = [0, 0]; }
      const dx = s.vuole[0] - s.x, dy = s.vuole[1] - s.y, d = Math.hypot(dx, dy), passo = Math.min(d, (cede ? 3.5 : lontano ? .9 : 1.7) * dt);
      if (d > .01) { s.x += dx / d * passo; s.y += dy / d * passo; mosso = true; }
      c.o.position.x = c.p[0] + s.x; c.o.position.z = -(c.p[1] + s.y);
      c.o.rotation.z = d > .05 ? Math.sin(Math.min(1, d) * Math.PI) * .09 : 0; // si piega un poco mentre si scosta
      if (d <= .01 && lontano && !s.x && !s.y) stati.delete(c.o); else if (d <= .01 && Math.hypot(s.x, s.y) < .02 && lontano) { s.x = s.y = 0; }
    }
    for (const o of stati.keys()) if (!visti.has(o)) stati.delete(o); // chi non si vede più riparte dal suo posto
    if (mosso) ridisegna();
    return mosso;
  }
};
};
