/* Menu, riquadro dei dialoghi, obiettivo, diario e avvisi. Solo pagina: nessuna logica di storia. */
window.Gioco.creaInterfaccia = function (contenitore) {
'use strict';
const el = (tag, attr = {}, ...figli) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attr)) k === 'onclick' ? e.onclick = v : e.setAttribute(k, v); e.append(...figli.filter(f => f !== null && f !== undefined)); return e; };
const radice = el('div', { id: 'gioco' }), obiettivo = el('div', { class: 'g-obiettivo', hidden: '' }), invito = el('button', { class: 'g-invito', hidden: '' }), avvisi = el('div', { class: 'g-avvisi', 'aria-live': 'polite' }), etichette = el('div', { class: 'g-nomi' }),
  barra = el('div', { class: 'g-barra', hidden: '' }), dialogo = el('section', { class: 'g-dialogo', hidden: '', 'aria-live': 'polite' }), velo = el('div', { class: 'g-velo', hidden: '' });
const tempo = el('button', { class: 'g-tempo', hidden: '' });
radice.append(tempo, etichette, obiettivo, barra, invito, avvisi, dialogo, velo); contenitore.append(radice);
let scelte = [], chiudiMenu = null;

/* un pannello a tutto schermo: titolo, corpo, pulsanti. Esc richiama "indietro" */
function pannello({ titolo, sotto, corpo = [], voci = [], indietro = null, classe = '' }) {
  velo.textContent = ''; velo.className = 'g-velo ' + classe; chiudiMenu = indietro;
  const lista = el('nav', {}, ...voci.filter(Boolean).map(v => { const b = el('button', { onclick: v.fa }, v.testo); b.disabled = !!v.chiusa; return b; }));
  velo.append(el('div', { role: 'dialog', 'aria-label': titolo }, el('h2', {}, titolo), sotto ? el('p', { class: 'g-sotto' }, sotto) : null, ...corpo, lista));
  velo.hidden = false; const primo = lista.querySelector('button:not(:disabled)'); if (primo) primo.focus({ preventScroll: true });
}
function chiudiPannello() { velo.hidden = true; chiudiMenu = null; }

function mostraDialogo(chi, ruolo, testo, risposte, scegli) {
  dialogo.textContent = ''; scelte = risposte.map((_, k) => () => scegli(k));
  dialogo.append(el('header', {}, el('b', {}, chi), el('span', {}, ruolo || '')), el('p', {}, testo), el('ol', {}, ...risposte.map((r, k) => el('li', {}, el('button', { onclick: scelte[k] }, el('kbd', {}, String(k + 1)), r.testo)))));
  dialogo.hidden = false; dialogo.querySelector('button').focus();
}
function chiudiDialogo() { dialogo.hidden = true; scelte = []; }

function avviso(testo) { const a = el('p', {}, testo); avvisi.append(a); setTimeout(() => a.remove(), 4200); }
function bersaglio(testo, metri, angolo, aiuto) {
  obiettivo.hidden = !testo; if (!testo) return;
  if (!obiettivo.firstChild) obiettivo.append(el('i', { 'aria-hidden': 'true' }, '↑'), el('div', {}, el('b'), el('span'), el('em')));
  const [freccia, corpo] = obiettivo.children; corpo.firstChild.textContent = testo;
  corpo.lastChild.textContent = metri === null ? '' : metri > 950 ? (metri / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(metri / 5) * 5 + ' m';
  const nota = corpo.children[2]; nota.textContent = aiuto || ''; nota.hidden = !aiuto;
  freccia.hidden = angolo === null; if (angolo !== null) freccia.style.transform = `rotate(${angolo}rad)`;
}
/* l'anno sempre in vista: cifra, chi si è, e un filo con i capitoli. capitoli e segno sono percentuali; null lo nasconde */
function anno(v) {
  tempo.hidden = !v; if (!v) return; const firma = v.anno + '|' + v.chi; if (tempo.dataset.firma === firma) return; tempo.dataset.firma = firma;
  tempo.setAttribute('aria-label', `Anno ${v.anno}, ${v.chi}. Apri la Cronaca`); tempo.onclick = v.fa; tempo.textContent = '';
  tempo.append(el('b', {}, String(v.anno)), el('span', {}, v.chi), el('i', { 'aria-hidden': 'true' }, el('u', { style: `width:${v.segno}%` }), ...v.capitoli.map(c => el('s', { style: `left:${c}%`, class: c <= v.segno ? 'si' : '' }))));
}
function chiedi(testo, fa) { invito.hidden = !testo; if (testo) { invito.textContent = testo; invito.onclick = fa; } }
function pulsanti(voci) { barra.hidden = !voci.length; const firma = voci.map(v => v.testo).join('|'); if (barra.dataset.firma === firma) return; barra.dataset.firma = firma; barra.textContent = ''; barra.append(...voci.map(v => el('button', { onclick: v.fa }, v.testo))); }
function nome(id) { let e = etichette.querySelector(`[data-id="${id}"]`); if (!e) { e = el('span', { 'data-id': id }); etichette.append(e); } return e; }

return { el, anno, pannello, chiudiPannello, mostraDialogo, chiudiDialogo, avviso, bersaglio, chiedi, pulsanti, nome, etichette,
  get menuAperto() { return !velo.hidden; }, get dialogoAperto() { return !dialogo.hidden; }, indietro() { if (chiudiMenu) chiudiMenu(); }, rispondi(k) { if (scelte[k]) scelte[k](); }, radice };
};
