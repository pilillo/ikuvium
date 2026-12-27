/* Il mondo di Gubbio: luoghi e persone che esistono anche senza missioni.
   Personaggi INVENZIONE NARRATIVA [I], tratti dalla story bible. */
Gioco.mondo({
  id: 'gubbio', titolo: 'Ikuvium',
  valori: ['Terra', 'Nome', 'Parte', 'Sangue'],
  inizio: { anno: 1151, luogo: 'pieve', scarto: [0, -14], avviso: 'Le campane suonano l’allarme',
    protagonista: { nome: 'Giovanni di Martino', eta: 18, mestiere: 'popolano', aspetto: { tunica: '#6e5638', cappuccio: '#4a4a32', calze: '#35302a', capelli: '#120d09', barba: 1.5, testa: 'capo', scala: 1.02, corporatura: 1.12 } } },
  luoghi: {
    pieve: { nome: 'la pieve di San Giovanni', mon: 'sgiovanni' },
    cantiere: { nome: 'il cantiere di Gubbio', mon: 'piazza', raggio: 30 },
    forno: { nome: 'il forno', mon: 'piazza', scarto: [14, -10] },
    alfiolo: { nome: 'Alfiolo', mon: 'alfiolo', raggio: 45 },
    stalla: { nome: 'la posta dei cavalli', mon: 'piazza', scarto: [-24, -12], raggio: 6 },
    sfrancesco: { nome: 'San Francesco', mon: 'sfrancesco' },
    /* stallaggio al Campo Mercatale (mercato.js, citta.mercato.punti): luogo e nolo sono invenzione [I] */
    stallaggio: { nome: 'lo stallaggio del Campo Mercatale', punto: [-160.6, -89], esatto: true },
    nolo: { nome: 'il palo dei cavalli a nolo', punto: [-158.2, -86.2], esatto: true, verso: -2.03 }
  },
  persone: {
    nuccio: { nome: 'Mastro Nuccio', ruolo: 'capocantiere', luogo: 'cantiere', se: { anni: [1338, 1354] }, aspetto: { tunica: '#44556a', cappuccio: '#7a2e22', barba: 1.3, capelli: '#6e655a' },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il palazzo non si alza a chiacchiere.' } } } },
    lippa: { nome: 'Lippa', ruolo: 'fornaia', luogo: 'forno', se: { anni: [1338, 1354] }, aspetto: { tunica: '#7a4a5a', cappuccio: '#8d7f63', barba: 0, scala: .94, corporatura: .93, veste: 'lunga', testa: 'velo', grembiule: '#b5a684' },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il pane è quasi pronto. Voi del cantiere avete sempre fame.' } } } },
    benedetto: { nome: 'Frate Benedetto', ruolo: 'frate', luogo: 'sfrancesco', se: { anni: [1338, 1354] }, aspetto: { tunica: '#54483a', cappuccio: '#463b2e', calze: '#3a2d20', barba: .8, veste: 'lunga', testa: 'tonsura' },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Pace e bene.' } } } },
    vanni: { nome: 'Vanni', ruolo: 'stalliere', luogo: 'stallaggio', se: { anni: [1338, 1354] }, aspetto: { tunica: '#5f5236', cappuccio: '#7a5a34', calze: '#3f382c', barba: .9, testa: 'cappuccio', grembiule: '#6b4a2a' },
      dialogo: { inizi: [{ se: { cavallo: true }, nodo: 'rendi' }, { nodo: 'offre' }], nodi: {
        offre: { testo: 'Vi serve un cavallo? Lo trovate legato al palo qui davanti. Riportatelo quando avete finito.', risposte: [{ testo: 'Lo prendo.', fa: [{ cavalcatura: 'nolo' }], vai: 'buon' }, { testo: 'Non adesso.' }] },
        buon: { testo: 'Buon viaggio. E fatelo bere, al ritorno.' },
        rendi: { testo: 'Mi riportate il cavallo? Se l’avete lasciato in giro, mando il garzone a riprenderlo.', risposte: [{ testo: 'Ve lo rendo.', fa: [{ cavalcatura: false }], vai: 'grazie' }, { testo: 'Lo tengo ancora.' }] },
        grazie: { testo: 'Sta bene. Quando vi serve, sapete dove sono.' } } } },
    simone: { nome: 'Frate Simone', ruolo: 'monaco', luogo: 'alfiolo', se: { anni: [1338, 1354] }, aspetto: { tunica: '#4a3b2c', cappuccio: '#3a2d20', calze: '#3a2d20', barba: 0, veste: 'lunga', testa: 'tonsura' },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'La pace sia con voi.' } } } }
  }
});
