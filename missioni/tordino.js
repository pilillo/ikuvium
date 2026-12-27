/* Capitolo fra il bronzo e lo Studiolo: il guado del Tordino, 1460.
   Documentato: la battaglia del 22 luglio 1460 presso San Flaviano, fra Federico da Montefeltro e Jacopo Piccinino, e la vittoria degli angioini [V: una voce di Wikipedia senza fonti];
   la presenza di Filippo da Gubbio (Filippo Gabrielli) con Federico [V: la sola scheda di condottieridiventura.it].
   INVENZIONE NARRATIVA [I]: Berardo, figlio di Antonio, tutto ciò che dice e fa, le parole di Filippo, e come va la sua giornata. */
(function () {
'use strict';
const nanni = { nome: 'Giovanni detto Nanni', eta: 14, mestiere: 'apprendista scalpellino', aspetto: { tunica: '#46618a', cappuccio: '#b08a3a', calze: '#54483a', capelli: '#1e160e', barba: 0, testa: 'cuffia', scala: .9, corporatura: .9 } };
const d = (passo, nodo) => ({ inizi: [{ se: { passo }, nodo: 'a' }], nodi: { a: nodo } });
const poi = [{ fine: true }, { salto: { anno: 1470, testo: 'Berardo è rimasto nelle armi e a casa torna di rado. Suo fratello Nanni, nato l’anno dell’atto, adesso va a bottega.', protagonista: nanni, luogo: 'corte', scarto: [0, -5], avviso: 'Mastro Piero non prende chiunque' } }];
Gioco.missione({
  id: 'tordino', titolo: 'Il guado del Tordino', tipo: 'principale', avvio: 'auto', anni: [1460, 1461], richiede: { conclusa: ['bronzo'] },
  persone: {
    antonio_t: { nome: 'Antonio', ruolo: 'tuo padre', luogo: 'forno', se: { anni: [1460, 1461] }, aspetto: { tunica: '#6a6048', cappuccio: '#4a4a32', calze: '#453b2c', capelli: '#8a8278', barba: 1.3, testa: 'cappuccio', scala: .98, corporatura: 1.06 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Torna intero.' } } } },
    filippo: { nome: 'Filippo da Gubbio', ruolo: 'uomo d’arme', luogo: 'armi_1460', se: { anni: [1460, 1461] }, aspetto: { tunica: '#8a2a22', cappuccio: '#2a2a30', calze: '#2a2420', capelli: '#2a2018', barba: .7, testa: 'cuffia', scala: 1.03, corporatura: 1.12 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'I cavalli mangiano prima di noi.' } } } }
  },
  luoghi: { armi_1460: { nome: 'il piazzale dove si radunano gli uomini d’arme', mon: 'p_castello', scarto: [10, -8] }, stalla_1460: { nome: 'la stalla', mon: 'p_castello', scarto: [22, -18] } },
  passi: [
    { id: 'padre', testo: '1460. Di’ a tuo padre che parti', meta: { persona: 'antonio_t' } },
    { id: 'filippo', testo: 'Presentati a Filippo da Gubbio', meta: { persona: 'filippo' } },
    { id: 'bisacce', testo: 'Prepara il cavallo per il Regno', meta: { luogo: 'stalla_1460' },
      attivita: { tipo: 'composizione', oggetto: 'carro', invito: 'Sella il cavallo', titolo: 'Il cavallo per il Regno', intro: 'La strada è lunga e il destriero va risparmiato. Filippo guarda che cosa gli metti addosso.', regola: 'Le armi ci vogliono tutte, più quello che serve per strada, senza superare il carico. Il conto si fa a punti.', portata: 80, almeno: 72, unita: 'punti',
        pezzi: [{ nome: 'La corazza e l’elmo', peso: 30, vale: 30 }, { nome: 'La lancia e la spada', peso: 14, vale: 25 }, { nome: 'La biada per il cavallo', peso: 22, vale: 14 }, { nome: 'Ferri e chiodi di scorta', peso: 7, vale: 8 }, { nome: 'Il mantello', peso: 7, vale: 6 }, { nome: 'La cassa di panni buoni', peso: 24, vale: 3 }, { nome: 'Un orcio di vino di casa', peso: 16, vale: 3 }],
        parti: 'Parti', bene: '«Così. Il cavallo ti ringrazierà.»', male: '«Lo ammazzi prima di Ancona.»' },
      vinta: [{ valore: { Nome: 1 } }, { passo: 'guado' }], persa: [{ diario: 'Sei partito col cavallo troppo carico, e Filippo se n’è accorto.' }, { passo: 'guado' }] },
    { id: 'guado', testo: '22 luglio 1460. Il guado del Tordino', prova: 'tordino', sotto: 'La battaglia è documentata, e la vinsero gli angioini. Berardo e la sua giornata sono inventati.',
      vinta: [{ valore: { Nome: 1 } }, { diario: '1460, sul Tordino: giornata perduta, ma i tuoi li hai riportati indietro.' }, ...poi],
      persa: [{ valore: { Sangue: 1 } }, { diario: '1460, sul Tordino: giornata perduta. Ti hanno raccolto a notte, e di quelli che erano con te ne mancano molti.' }, ...poi] }
  ],
  dialoghi: {
    antonio_t: d('padre', { testo: 'Con Filippo? Ho passato dodici anni a tener in piedi un campo, e tu lo lasci per la paga di un altro.', risposte: [
      { testo: 'La paga è buona, e a casa c’è Nanni.', fa: [{ valore: { Terra: 1 } }, { passo: 'filippo' }] }, { testo: 'Voglio che il nostro nome valga qualcosa.', fa: [{ valore: { Nome: 1 } }, { passo: 'filippo' }] }] }),
    filippo: d('filippo', { testo: 'Si va nel Regno, col conte d’Urbino. Re Ferrante ha contro i suoi baroni, e Piccinino con loro. Sai stare in sella?', risposte: [
      { testo: 'Abbastanza da non cadere.', fa: [{ passo: 'bisacce' }] }, { testo: 'So stare dove mi mettete.', fa: [{ valore: { Sangue: 1 } }, { passo: 'bisacce' }] }] })
  }
});
})();
