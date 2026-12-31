/* Missione secondaria del 1350: il convoglio (gioco/spedizione.js, episodio «convoglio»).
   Documentato [D]: Giacomo Gabrielli assedia per un mese la città presa dal cugino Giovanni. Convoglio, carrettiere e corsa INVENTATI [I]. */
Gioco.missione({
  id: 'grano', titolo: 'Il grano sotto assedio', tipo: 'secondaria', anni: [1350, 1350],
  luoghi: { carrettieri: { nome: 'i carrettieri', mon: 'piazza', scarto: [-20, -20] }, voce_1350: { nome: 'la casa del capitano', mon: 'sgiovanni', scarto: [0, -16] } },
  persone: {
    ceccolo: { nome: 'Ceccolo', ruolo: 'carrettiere', luogo: 'carrettieri', se: { anni: [1350, 1350] }, aspetto: { tunica: '#6a5232', cappuccio: '#3f4a3a', calze: '#3f382c', barba: 1.1, testa: 'cappuccio', corporatura: 1.1 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Un bue non ha fretta nemmeno sotto le frecce.' } } } }
  },
  passi: [
    { id: 'avviso', testo: 'Avvisa i carrettieri prima che cambi la guardia', meta: { luogo: 'carrettieri' },
      attivita: { tipo: 'corsa', invito: 'Parti di corsa', titolo: 'Prima che cambi la guardia', intro: 'Il capitano deve far aprire la porta, e poi bisogna tornare dai carrettieri a dire che si va. Maiusc per correre.', via: 'Via', tappe: [{ luogo: 'voce_1350', nome: 'il capitano' }, { luogo: 'carrettieri', nome: 'i carrettieri' }], bene: 'La porta si apre in tempo.', male: 'La guardia è già cambiata.' },
      vinta: [{ valore: { Nome: 1 } }, { passo: 'carri' }], persa: [{ diario: 'Per il grano la porta si è aperta tardi, e fuori vi aspettavano.' }, { passo: 'carri' }] },
    { id: 'carri', testo: 'Porta i carri sotto le mura', prova: 'convoglio', sotto: 'L’assedio di un mese è documentato. Il convoglio e chi lo guida sono inventati.',
      vinta: [{ valore: { Terra: 1 } }, { diario: '1350: hai portato il grano dentro la città assediata. Quella sera si è fatto il pane.' }, { fine: true }],
      persa: [{ valore: { Sangue: 1 } }, { diario: '1350: il grano è rimasto nei campi, e con il grano qualche uomo.' }, { fine: true }] }
  ],
  dialoghi: {
    ceccolo: { inizi: [{ se: { passo: ['avviso', 'carri'] }, nodo: 'ancora' }, { se: { nuova: true }, nodo: 'offre' }], nodi: {
      offre: { testo: 'Giacomo Gabrielli ci tiene chiusi, e il pane è finito. Ho quattro carri di grano fermi nella piana. I miei uomini conoscono te, Tino: ti hanno portato le pietre per anni. Se li guidi tu, vengono.', risposte: [
        { testo: 'Li guido io.', fa: [{ passo: 'avviso' }, { segui: true }] }, { testo: 'Trovane un altro.' }] },
      ancora: { testo: 'I buoi sono attaccati. Si va o no?', risposte: [{ testo: 'Si va.', fa: [{ segui: true }] }, { testo: 'Più tardi.' }] }
    } }
  }
});
