/* Missione secondaria del 1381: lo scontro a cavallo nel piano (gioco/spedizione.js, episodio «scorreria»). Tutto INVENTATO [I]. */
Gioco.missione({
  id: 'campi', titolo: 'Bruciano i campi', tipo: 'secondaria', anni: [1381, 1381],
  luoghi: { meo_1381: { nome: 'la strada della piana', mon: 'sfrancesco', scarto: [-24, -14] }, stoppia_1381: { nome: 'il campo di Meo', mon: 'teatro', scarto: [-70, -30] }, capanna_1381: { nome: 'la capanna di Meo', mon: 'teatro', scarto: [-46, -58] } },
  persone: {
    meo: { nome: 'Meo', ruolo: 'contadino', luogo: 'meo_1381', se: { anni: [1381, 1381] }, aspetto: { tunica: '#6a6048', cappuccio: '#7a5a34', calze: '#453b2c', capelli: '#8a8278', barba: 1.4, testa: 'cappuccio', scala: .97 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'La terra non scappa. È quello che ha di buono, e di cattivo.' } } } }
  },
  passi: [
    { id: 'covoni', testo: 'Metti al riparo i covoni di Meo', meta: { luogo: 'stoppia_1381' },
      attivita: { tipo: 'raccogli', cosa: 'covone', campo: true, invito: 'Raccogli i covoni', titolo: 'Prima che arrivino', intro: 'Si vede il fumo, giù nella piana. Quello che resta nel campo bruciato è perso.', da: 'stoppia_1381', a: 'capanna_1381', quanti: 8, carico: 2, raggio: 11, tempo: 110, prendi: 'Raccogli i covoni', porta: 'Portali alla capanna', bene: 'Il grano di Meo è al coperto.', male: 'Il fumo è vicino e il campo è ancora pieno.' },
      vinta: [{ valore: { Terra: 1 } }, { passo: 'piano' }], persa: [{ diario: 'Metà dei covoni di Meo è rimasta nel campo.' }, { passo: 'piano' }] },
    { id: 'piano', testo: 'Esci a cavallo contro la compagnia', prova: 'scorreria', sotto: 'La compagnia di ventura e lo scontro sono inventati.',
      vinta: [{ valore: { Nome: 1 } }, { diario: '1381: hai rotto la compagnia che bruciava i campi sotto la città.' }, { fine: true }],
      persa: [{ valore: { Sangue: 1 } }, { diario: '1381: la compagnia se n’è andata col bottino. Di Meo sono rimasti i muri.' }, { fine: true }] }
  ],
  dialoghi: {
    meo: { inizi: [{ se: { passo: ['covoni', 'piano'] }, nodo: 'ancora' }, { se: { nuova: true }, nodo: 'offre' }], nodi: {
      offre: { testo: 'Tu sei della guarnigione, e tuo padre lavorava la terra accanto alla mia. C’è una compagnia che brucia i campi, uno al giorno. Domani tocca a me. Mi dai una mano?', risposte: [
        { testo: 'Prima il grano, poi loro.', fa: [{ passo: 'covoni' }, { segui: true }] }, { testo: 'Non posso lasciare il posto.' }] },
      ancora: { testo: 'Il fumo si avvicina.', risposte: [{ testo: 'Vengo.', fa: [{ segui: true }] }, { testo: 'Più tardi.' }] }
    } }
  }
});
