/* I riquadri degli scontri (pausa, fine) compaiono mentre si sta cliccando per combattere: senza riparo il colpo successivo preme un pulsante, e si esce.
   Riparo.crea(riquadro) -> { apri() }: da chiamare quando il riquadro si mostra. Finché clic e tasti non si fermano un attimo non valgono;
   i pulsanti con l'attributo data-uscita vanno premuti due volte.
   Riparo.cattura(tela, serve): cattura il mouse; subito dopo Esc il browser rifiuta, e si riprova finché serve() è vero. */
(function () {
'use strict';
const ATTESA = 700, DOMANDA = 'Uscire davvero? Clicca ancora';
function crea(riquadro) {
  let quieto = 0, chiesto = null, testo = '';
  const smorza = () => { quieto = performance.now() + ATTESA; const d = riquadro.firstElementChild; if (d) d.style.opacity = .75; setTimeout(() => { if (performance.now() >= quieto - 20 && riquadro.firstElementChild) riquadro.firstElementChild.style.opacity = ''; }, ATTESA); };
  const annulla = () => { if (chiesto) chiesto.textContent = testo; chiesto = null; };
  riquadro.addEventListener('click', e => {
    if (e.isTrusted && performance.now() < quieto) { e.stopImmediatePropagation(); e.preventDefault(); return smorza(); }
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-uscita') && b !== chiesto) { e.stopImmediatePropagation(); annulla(); chiesto = b; testo = b.textContent; b.textContent = DOMANDA; } else annulla();
  }, true);
  return { apri() { annulla(); smorza(); } };
}
let riprova = 0;
function cattura(tela, serve, volte = 3) {
  try { const p = tela.requestPointerLock && tela.requestPointerLock();
    if (p && p.catch) p.catch(() => { clearTimeout(riprova); if (volte) riprova = setTimeout(() => { if (serve() && !document.pointerLockElement) cattura(tela, serve, volte - 1); }, ATTESA); });
  } catch (e) { /* si gioca trascinando */ }
}
window.Riparo = { crea, cattura };
})();
