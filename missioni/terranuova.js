/* Missione principale, capitolo 3: la terra nuova (1234–1237). Persone e parole sono INVENZIONE NARRATIVA [I].
   La partecipazione di Gubbio alla fondazione di Pergola è nella storia della città; le condizioni offerte ai coloni non sono note,
   e la data dell'espansione della parte bassa è una proposta degli studi. Si gioca con i due fratelli, a turno. */
Gioco.missione({
  id: 'terranuova', titolo: 'La terra nuova', tipo: 'principale', avvio: 'auto', anni: [1234, 1237], richiede: { conclusa: ['lupo'] },
  luoghi: {
    letto: { nome: 'il podere di famiglia', mon: 'podere', scarto: [-6, -12] },
    arengo: { nome: 'il palazzo del Comune', mon: 'ducale', scarto: [-30, -14] },
    fonte: { nome: 'la fonte di San Giuliano', mon: 'sgiuliano', scarto: [12, -10] },
    carro: { nome: 'l’aia del podere', mon: 'podere', scarto: [16, -16] },
    orzo: { nome: 'il campo da mietere', mon: 'podere', scarto: [-18, -26] },
    badia: { nome: 'l’abbazia di San Pietro', mon: 'spietro', scarto: [0, -28] }
  },
  persone: {
    martino_v: { nome: 'Martino di Ubaldo', ruolo: 'tuo padre', luogo: 'letto', se: { anni: [1234, 1234] }, aspetto: { tunica: '#8a8272', cappuccio: '#6e665a', barba: 1.5, capelli: '#8a857a', testa: 'capo', corporatura: .88 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Lasciami riposare.' } } } },
    banditore: { nome: 'il banditore', ruolo: 'uomo del Comune', luogo: 'arengo', se: { anni: [1235, 1235] }, aspetto: { tunica: '#8a2b2b', cappuccio: '#2f3f5a', calze: '#c0a060', barba: .5, testa: 'cuffia' },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Udite, udite. Il resto ve lo dico quando c’è gente.' } } } },
    rosa: { nome: 'Rosa', ruolo: 'giovane del borgo', luogo: 'fonte', se: { anni: [1235, 1235] }, aspetto: { tunica: '#8a4a52', cappuccio: '#c9bfa6', barba: 0, veste: 'lunga', testa: 'velo', scala: .93, corporatura: .9 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'L’acqua pesa. Se non aiutate, fate largo.' } } } },
    ubaldo_f: { nome: 'Ubaldo', ruolo: 'tuo fratello', luogo: 'carro', se: { anni: [1235, 1235] }, aspetto: { tunica: '#4f5a3a', cappuccio: '#6a4a2a', barba: .8, testa: 'cappuccio', corporatura: 1.1 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il carro è carico. Manca solo che tu ci creda.' } } } },
    camerlengo: { nome: 'il monaco camerario', ruolo: 'monaco di San Pietro', luogo: 'badia', se: { anni: [1237, 1237] }, aspetto: { tunica: '#2e2a26', cappuccio: '#24211e', barba: 0, veste: 'lunga', testa: 'tonsura' },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il canone si paga a San Michele, non quando fa comodo.' } } } }
  },
  passi: [
    { id: 'testamento', testo: 'Ascolta tuo padre', meta: { persona: 'martino_v' } },
    { id: 'banditore', testo: 'Senti il banditore al palazzo del Comune', meta: { persona: 'banditore' } },
    { id: 'carico', testo: 'Prepara il carro', meta: { luogo: 'carro' }, vinta: [{ passo: 'rosa' }],
      attivita: { tipo: 'composizione', oggetto: 'carro', invito: 'Carica il carro', titolo: 'Che cosa si porta di là dai monti', intro: 'Il bue è uno e il valico è alto. Scegli il carico che basta a cominciare senza spezzare l’asse.', regola: 'Il valore dice quanto serve una cosa nella terra nuova.', portata: 100, almeno: 70, unita: 'valore', parti: 'Lega il carico',
        pezzi: [{ nome: 'Sacco di sementi', peso: 30, vale: 30 }, { nome: 'Aratro di ferro', peso: 35, vale: 25 }, { nome: 'Cassa di famiglia', peso: 40, vale: 10 }, { nome: 'Scure e sega', peso: 15, vale: 18 }, { nome: 'Botte di vino', peso: 45, vale: 12 }, { nome: 'Coperte', peso: 10, vale: 9 }], bene: 'Il carro cigola ma regge.' } },
    { id: 'rosa', testo: 'Cerca Rosa alla fonte', meta: { persona: 'rosa' } },
    { id: 'addio', testo: 'Saluta tuo fratello al carro', meta: { persona: 'ubaldo_f' } },
    { id: 'mietitura', testo: 'Mieti il campo, da solo', meta: { luogo: 'orzo' }, vinta: [{ valore: { Terra: 1 } }, { diario: 'Hai mietuto da solo e salvato il raccolto.' }, { passo: 'canone' }], persa: [{ diario: 'Da solo non ce l’hai fatta a mietere tutto.' }, { passo: 'canone' }],
      attivita: { tipo: 'ritmo', oggetto: 'falce', invito: 'Prendi la falce', titolo: 'Il raccolto', intro: 'L’anno scorso erano in due. La falce va tenuta a un passo regolare, o a sera metà campo è ancora in piedi.', verbo: 'Falcia', colpi: 12, servono: 8, intervallo: 1, figura: [1, 1, 1, .7, 1.3], bene: 'I covoni sono in fila.', male: 'Si fa buio.' } },
    { id: 'canone', testo: 'Porta il canone all’abbazia di San Pietro', meta: { persona: 'camerlengo' } }
  ],
  dialoghi: {
    martino_v: {
      inizi: [{ se: { passo: 'testamento' }, nodo: 'voce' }],
      nodi: {
        voce: { testo: 'Ubaldo, ascolta, che non ho un notaio. Il campo dà pane per una casa, non per due. Uno di voi resta. L’altro… il Comune cerca gente da mandare di là dai monti, a fare una terra nuova.', risposte: [{ testo: 'Resto io, sono il maggiore.', vai: 'resto' }, { testo: 'Dividiamo, e si patirà in due.', vai: 'dividi' }] },
        resto: { testo: 'Allora a tuo fratello devi qualcosa. Ricordatene quando farai i conti.', risposte: [{ testo: 'Me ne ricorderò.', vai: 'fine' }] },
        dividi: { testo: 'Patireste in quattro, coi figli. No. Uno va.', risposte: [{ testo: 'Come volete.', vai: 'fine' }] },
        fine: { testo: 'Spezza una moneta, mezza a testa. Se un giorno si rivedono, le due metà lo diranno.', risposte: [{ testo: 'La spezzo.', fa: [{ diario: 'Tuo padre è morto. La moneta spezzata: mezza a te, mezza a Benvenuto.' }, { passo: 'banditore' }, { salto: { anno: 1235, titolo: 'Benvenuto', testo: 'L’anno dopo è il fratello minore a fare i conti: partire o restare a servire in casa d’altri.',
          protagonista: { nome: 'Benvenuto di Martino', eta: 20, mestiere: 'bracciante', aspetto: { tunica: '#6a4a3a', cappuccio: '#3d4a5a', calze: '#4a4034', capelli: '#6a4a22', barba: .3, testa: 'cuffia', corporatura: .96, scala: .98 } }, luogo: 'carro', scarto: [-8, -6], avviso: 'Il banditore grida al palazzo del Comune' } }] }] }
      }
    },
    banditore: {
      inizi: [{ se: { passo: 'banditore' }, nodo: 'bando' }],
      nodi: {
        bando: { testo: 'Terra da tirare a corda, di là dall’Appennino, nella valle del Cesano! Chi va avrà un lotto per la casa e campi intorno. Si parte coi carri dopo la mietitura.', risposte: [{ testo: 'Quanto si paga?', vai: 'paga' }, { testo: 'Segnatemi.', vai: 'segna' }] },
        paga: { testo: 'Si paga col sudore, per cominciare. Il resto lo scrive il notaio, e il notaio non grida.', risposte: [{ testo: 'Voglio i patti scritti, e poi mi segnate.', fa: [{ flag: 'patti' }, { valore: { Nome: 1 } }, { diario: 'Prima di farti segnare hai preteso i patti scritti.' }], vai: 'segna' }, { testo: 'Segnatemi lo stesso.', vai: 'segna' }] },
        segna: { testo: 'Benvenuto di Martino. Fatto. Avete tempo di salutare chi vi pare.', risposte: [{ testo: 'Ho qualcuno da salutare.', fa: [{ passo: 'carico' }] }] }
      }
    },
    rosa: {
      inizi: [{ se: { passo: 'rosa' }, nodo: 'fonte' }],
      nodi: {
        fonte: { testo: 'Me l’hanno detto. Tuo fratello ha chiesto di me a mio padre, lo sai? E tu te ne vai oltre i monti senza avere chiesto niente a nessuno.', risposte: [
          { testo: 'Vieni con me.', fa: [{ flag: 'rosa' }, { valore: { Parte: 1 } }, { diario: 'Hai chiesto a Rosa di seguirti, sapendo che tuo fratello la voleva.' }], vai: 'vengo' },
          { testo: 'Resta. Ubaldo ha una casa.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Hai detto a Rosa di restare con tuo fratello.' }], vai: 'resto' }] },
        vengo: { testo: '«Ci devo pensare», dice. Ma ha già posato la brocca.', risposte: [{ testo: 'Vado al carro.', fa: [{ passo: 'addio' }] }] },
        resto: { testo: '«Hai deciso tu per tutti e tre.» Riempie la brocca e non si volta.', risposte: [{ testo: 'Vado al carro.', fa: [{ passo: 'addio' }] }] }
      }
    },
    ubaldo_f: {
      inizi: [{ se: { passo: 'addio', flag: 'rosa' }, nodo: 'rosa' }, { se: { passo: 'addio' }, nodo: 'addio' }],
      nodi: {
        rosa: { testo: 'Rosa? A lei l’hai chiesto, e a me no.', risposte: [{ testo: 'Prendi il mio posto nel campo e perdonami.', vai: 'silenzio' }, { testo: 'Non è roba tua.', vai: 'lite' }] },
        addio: { testo: 'Il bue è vecchio, le sementi sono poche. Hai tutto?', risposte: [{ testo: 'Abbracciarlo.', vai: 'abbraccio' }, { testo: 'Salire sul carro senza parlare.', vai: 'silenzio' }, { testo: 'Ti lascio la parte peggiore, e lo sai.', vai: 'lite' }] },
        abbraccio: { testo: 'Ti stringe forte, poi ti batte la mano sulla tasca dove tieni mezza moneta.', risposte: [{ testo: 'Partire.', fa: [{ flag: 'fam.abbraccio' }, { valore: { Sangue: 1 } }, { diario: 'I due fratelli si sono salutati abbracciandosi.' }, { passo: 'mietitura' }, { salto: { anno: 1237, titolo: 'Intanto, a casa', testo: 'Pergola si sta tracciando di là dai monti. Al podere Ubaldo miete da solo.', protagonista: { nome: 'Ubaldo di Martino', eta: 25, mestiere: 'contadino', aspetto: { tunica: '#4f5a3a', cappuccio: '#6a4a2a', calze: '#4a3c2c', capelli: '#3a2616', barba: .9, testa: 'cappuccio', corporatura: 1.1 } }, luogo: 'letto', scarto: [6, -6], avviso: 'È tempo di mietere' } }] }] },
        silenzio: { testo: 'Regge la cavezza finché il carro non si muove. Non dice niente.', risposte: [{ testo: 'Partire.', fa: [{ flag: 'fam.silenzio' }, { diario: 'I due fratelli si sono lasciati senza una parola.' }, { passo: 'mietitura' }, { salto: { anno: 1237, titolo: 'Intanto, a casa', testo: 'Pergola si sta tracciando di là dai monti. Al podere Ubaldo miete da solo.', protagonista: { nome: 'Ubaldo di Martino', eta: 25, mestiere: 'contadino', aspetto: { tunica: '#4f5a3a', cappuccio: '#6a4a2a', calze: '#4a3c2c', capelli: '#3a2616', barba: .9, testa: 'cappuccio', corporatura: 1.1 } }, luogo: 'letto', scarto: [6, -6], avviso: 'È tempo di mietere' } }] }] },
        lite: { testo: '«Allora non tornare a chiederla.»', risposte: [{ testo: 'Partire.', fa: [{ flag: 'fam.lite' }, { valore: { Parte: 1 } }, { diario: 'I due fratelli si sono lasciati litigando.' }, { passo: 'mietitura' }, { salto: { anno: 1237, titolo: 'Intanto, a casa', testo: 'Pergola si sta tracciando di là dai monti. Al podere Ubaldo miete da solo.', protagonista: { nome: 'Ubaldo di Martino', eta: 25, mestiere: 'contadino', aspetto: { tunica: '#4f5a3a', cappuccio: '#6a4a2a', calze: '#4a3c2c', capelli: '#3a2616', barba: .9, testa: 'cappuccio', corporatura: 1.1 } }, luogo: 'letto', scarto: [6, -6], avviso: 'È tempo di mietere' } }] }] }
      }
    },
    camerlengo: {
      inizi: [{ se: { passo: 'canone' }, nodo: 'canone' }],
      nodi: {
        canone: { testo: 'Ubaldo di Martino. Il raccolto è stato scarso, lo vedo dal sacco. Manca un quarto.', risposte: [
          { testo: 'Lo pago con giornate di lavoro ai vostri cantieri.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai pagato il quarto mancante del canone con le tue braccia.' }], vai: 'bene' },
          { testo: 'Vendo il secondo paio di buoi che non ho più.', vai: 'niente' },
          { testo: 'Do in pegno il campo basso.', fa: [{ valore: { Terra: -1 } }, { diario: 'Hai dato in pegno il campo basso per il canone.' }], vai: 'pegno' }] },
        niente: { testo: 'Non fate lo spiritoso col raccolto. Braccia o terra.', risposte: [{ testo: 'Braccia, allora.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai pagato il quarto mancante del canone con le tue braccia.' }], vai: 'bene' }, { testo: 'Il campo basso in pegno.', fa: [{ valore: { Terra: -1 } }, { diario: 'Hai dato in pegno il campo basso per il canone.' }], vai: 'pegno' }] },
        bene: { testo: 'Lunedì alle pietre. La terra resta vostra da lavorare.', risposte: [{ testo: 'A lunedì.', vai: 'poi' }] },
        pegno: { testo: 'Lo scriverò. I pegni si sciolgono, se uno ci riesce.', risposte: [{ testo: 'Ci riuscirò.', vai: 'poi' }] },
        poi: { testo: 'Passano vent’anni. La casa di famiglia è ancora di legno. Di là dai monti, nessuna notizia.', risposte: [{ testo: 'Avanti.', fa: [{ fine: true }, { salto: { anno: 1257, titolo: 'Vent’anni dopo', testo: 'Il nipote di Martino, Giovanni detto Vannuccio, è il più veloce della piana. Oggi è il 6 di maggio, e il capitano del Comune lo cerca.',
          protagonista: { nome: 'Giovanni detto Vannuccio', eta: 18, mestiere: 'corriere', aspetto: { tunica: '#7a6a2e', cappuccio: '#2f4a4a', calze: '#5a4a32', capelli: '#2a1c10', barba: 0, testa: 'capo', corporatura: .9, scala: .97 } }, luogo: 'capitanato', scarto: [-4, 10], avviso: 'Il capitano Rinaldo ti aspetta' } }] }] }
      }
    }
  }
});
