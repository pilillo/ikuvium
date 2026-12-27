/* Missione secondaria: un conto non pagato e una rissa a mani nude (gioco/taverna.js). Tutto INVENTATO [I]. */
Gioco.missione({
  id: 'conto', titolo: 'Il conto del forestiero', tipo: 'secondaria', anni: [1376, 1384],
  persone: {
    menico: { nome: 'Menico', ruolo: 'oste', luogo: 'taverna', se: { anni: [1376, 1384] }, aspetto: { tunica: '#7a5a3a', cappuccio: '#5a4a32', barba: 1, grembiule: '#b5a684', testa: 'cuffia', corporatura: 1.15 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Vino di casa, se avete di che pagarlo.' } } } }
  },
  luoghi: { taverna: { nome: 'la taverna', mon: 'piazza', scarto: [30, -24] } },
  passi: [
    { id: 'cerca', testo: 'Alla taverna: trova chi non ha pagato', prova: 'taverna', sotto: 'Taverna, persone e fatto sono inventati.',
      vinta: [{ valore: { Nome: 1 } }, { diario: 'Alla taverna di Menico il forestiero ha pagato, a mani nude.' }, { fine: true }],
      persa: [{ diario: 'Il forestiero di Menico se n’è andato senza pagare.' }, { fine: true }] }
  ],
  dialoghi: {
    menico: { inizi: [{ se: { passo: 'cerca' }, nodo: 'ancora' }, { se: { nuova: true }, nodo: 'offre' }], nodi: {
      offre: { testo: 'Ho un forestiero che beve da tre sere sul conto del Comune, e il Comune vuole i suoi soldi. Io non so più quale sia: stasera sono in cinque col boccale. Me lo trovate?', risposte: [
        { testo: 'Ci penso io.', fa: [{ passo: 'cerca' }, { segui: true }] }, { testo: 'Non stasera.' }] },
      ancora: { testo: 'È ancora dentro. Entrate quando volete.', risposte: [{ testo: 'Entro.', fa: [{ segui: true }] }, { testo: 'Più tardi.' }] }
    } }
  }
});
