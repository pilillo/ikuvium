/* Missione secondaria, breve: serve anche da modello per scriverne altre. Invenzione [I]. */
Gioco.missione({
  id: 'saluto', titolo: 'Un pane per il frate', tipo: 'secondaria', anni: [1340, 1347],
  passi: [
    { id: 'porta', testo: 'Porta il pane a frate Benedetto, a San Francesco', meta: { persona: 'benedetto' } },
    { id: 'torna', testo: 'Torna dalla fornaia', meta: { persona: 'lippa' } }
  ],
  dialoghi: {
    lippa: {
      inizi: [{ se: { nuova: true }, nodo: 'offre' }, { se: { passo: 'torna' }, nodo: 'grazie' }],
      nodi: {
        offre: { testo: 'Portereste questo pane a frate Benedetto, a San Francesco?', risposte: [{ testo: 'Lo porto io.', fa: [{ passo: 'porta' }] }, { testo: 'Un’altra volta.' }] },
        grazie: { testo: 'Gli è piaciuto? Siete di parola.', risposte: [{ testo: 'Di niente.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai portato il pane di Lippa a San Francesco.' }, { fine: true }] }] }
      }
    },
    benedetto: { inizi: [{ se: { passo: 'porta' }, nodo: 'pane' }], nodi: { pane: { testo: 'Il pane di Lippa. Ditele che la ricordo nelle preghiere.', risposte: [{ testo: 'Glielo dirò.', fa: [{ passo: 'torna' }] }] } } }
  }
});
