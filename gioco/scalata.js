/* La presa di San Leo, 1441, dentro il gioco: apre scalata.html a tutto schermo e intanto ferma la città.
   La prova è una pagina a sé (scena, luci e comandi suoi): qui si decide solo quando comincia e che cosa ne torna.
   Esiti: 'bene' (la porta è aperta), 'male' (si va avanti senza riuscirci), null (si torna al menu). */
(function () {
'use strict';
if (!window.Spedizioni) return;
let aperta = null;
function apri(fine, storia) {
  if (aperta) return;
  const quadro = document.createElement('iframe'); quadro.title = 'La presa di San Leo'; quadro.allow = 'autoplay; fullscreen';
  quadro.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:9999;background:#05070c';
  quadro.src = 'scalata.html?gioco=' + (storia ? 'storia' : 'menu');
  /* la città non si disegna finché dura la prova: chi chiede il prossimo fotogramma lo avrà al ritorno */
  const vero = window.requestAnimationFrame, attesa = []; window.requestAnimationFrame = f => attesa.push(f);
  document.exitPointerLock && document.exitPointerLock(); if (window.ambiente) window.ambiente.zitta = true;
  const chiudi = esito => { aperta = null; removeEventListener('message', ascolta); window.requestAnimationFrame = vero; if (window.ambiente) window.ambiente.zitta = false; quadro.remove(); attesa.forEach(f => vero.call(window, f)); window.focus(); window.citta.tocca(); fine(esito); };
  const ascolta = e => { if (e.source !== quadro.contentWindow || !e.data || e.data.prova !== 'sanleo') return; if (e.data.pronta) quadro.contentWindow.focus(); else chiudi(e.data.esito === 'bene' || e.data.esito === 'male' ? e.data.esito : null); };
  addEventListener('message', ascolta); document.body.append(quadro); aperta = quadro;
}
window.Spedizioni.aggiungi('sanleo', { voce: 'La presa di San Leo, 1441', anno: 1441, apri: async (fine, storia) => apri(fine, storia) });
})();
