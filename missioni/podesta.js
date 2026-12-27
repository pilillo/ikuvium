/* Missione principale, capitolo 5: la casa del podestà (1300–1302). Fiora, Lello, madonna Giacoma, ser Bonagiunta e tutte le parole sono INVENZIONE NARRATIVA [I].
   Documentati [D]: i ghibellini di Uguccione della Faggiola e Federico da Montefeltro occupano Gubbio nel maggio 1300; il cardinale Napoleone Orsini e Cante Gabrielli la riprendono
   e Cante diventa capitano del popolo; Cante è podestà di Firenze tra 1301 e 1302, e sono di quei mesi le condanne che colpiscono Dante Alighieri.
   La lettera letta in casa è invenzione. Quale palazzo abitassero non è noto.
   Il salto finale porta a Tino, il protagonista del capitolo 6. */
Gioco.missione({
  id: 'podesta', titolo: 'La casa del podestà', tipo: 'principale', avvio: 'auto', anni: [1300, 1302], richiede: { conclusa: ['corsa'] },
  luoghi: {
    platea: { nome: 'la piazza del Comune', mon: 'ducale', scarto: [-34, -10] },
    cucine: { nome: 'la casa dei Gabrielli', mon: 'capitano', scarto: [10, -16] },
    scale: { nome: 'le scale di servizio', mon: 'capitano', scarto: [-16, -8] },
    fonte_casa: { nome: 'la fonte sotto la casa', mon: 'capitano', scarto: [-6, -34] },
    vicolo_ascolto: { nome: 'il vicolo dietro la casa', punto: [-184, 393.3], esatto: true },
    vicolo_attesa: { nome: 'il canto del vicolo', punto: [-177.6, 403.4], esatto: true },
    retro: { nome: 'la porta sul vicolo', mon: 'capitano', scarto: [2, 18] }
  },
  persone: {
    lello: { nome: 'Lello', ruolo: 'tuo fratello', luogo: 'platea', se: { anni: [1300, 1300] }, aspetto: { tunica: '#2f4a32', cappuccio: '#8a2b2b', calze: '#3a3228', capelli: '#2a1c10', barba: .5, testa: 'cuffia', corporatura: 1.02 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Torna in casa, Fiora.' } } } },
    lello_b: { nome: 'Lello', ruolo: 'bandito', luogo: 'retro', se: { anni: [1302, 1302] }, aspetto: { tunica: '#4a4438', cappuccio: '#2f2a22', calze: '#332d24', capelli: '#2a1c10', barba: 1.3, testa: 'cappuccio', corporatura: .9 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Non mi avete visto.' } } } },
    giacoma: { nome: 'madonna Giacoma', ruolo: 'governa la casa', luogo: 'cucine', se: { anni: [1300, 1302] }, aspetto: { tunica: '#3a2f4a', cappuccio: '#c9bfa6', barba: 0, veste: 'lunga', testa: 'velo', scala: .96, corporatura: 1.04 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'In questa casa chi sta fermo è di troppo.' } } } },
    bonagiunta: { nome: 'ser Bonagiunta', ruolo: 'scrivano', luogo: 'scale', se: { anni: [1300, 1302] }, aspetto: { tunica: '#2f3f5a', cappuccio: '#1f2a3d', barba: .2, capelli: '#8a857a', veste: 'lunga', testa: 'cuffia', corporatura: .9 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'L’inchiostro costa. Le domande no, ma fanno perdere tempo.' } } } }
  },
  passi: [
    { id: 'piazza', testo: 'C’è baccano in piazza: cerca tuo fratello', meta: { persona: 'lello' } },
    { id: 'casa', testo: 'Torna in casa da madonna Giacoma', meta: { persona: 'giacoma' } },
    { id: 'secchi', testo: 'Porta l’acqua in cucina', meta: { luogo: 'fonte_casa' }, vinta: [{ passo: 'scale' }],
      attivita: { tipo: 'raccogli', cosa: 'acqua', invito: 'Prendi i secchi', titolo: 'Acqua per la casa', intro: 'Con gli uomini di messer Cante a tavola, l’acqua non basta mai. Due secchi per volta.', da: 'fonte_casa', a: 'cucine', quanti: 4, carico: 2, raggio: 6, tempo: 100, prendi: 'Riempi i secchi', porta: 'Portali in cucina', bene: 'La cucina è servita.', male: 'La cuoca si è arrabbiata.' } },
    { id: 'scale', testo: 'Sali le scale di servizio da ser Bonagiunta', meta: { persona: 'bonagiunta' } },
    { id: 'ascolto', testo: 'Segui l’ospite e ascolta', meta: { luogo: 'vicolo_attesa' }, vinta: [{ valore: { Parte: 1 } }, { diario: 'Hai ascoltato di nascosto un ospite dei Gabrielli parlare dei banditi.' }, { passo: 'lettera' }], persa: [{ diario: 'Dell’ospite dei Gabrielli hai colto solo mezze parole.' }, { passo: 'lettera' }],
      attivita: { tipo: 'seguire', invito: 'Seguilo', titolo: 'Senza farsi vedere', intro: 'Un uomo venuto da Firenze esce con il fattore. In questa casa chi ascolta e si fa vedere non lavora più.', da: 'vicolo_ascolto', lungo: 75, chi: { tunica: '#5a2a3a', cappuccio: '#2a2a30', barba: .3, testa: 'cuffia' },
        battute: ['A Firenze il podestà firma, e altri decidono.', 'I banditi di qui li cercano anche di notte.', 'Chi li tiene in casa perde la casa.'], bene: 'Hai sentito abbastanza da avere paura.' } },
    { id: 'lettera', testo: 'Porta il lume a ser Bonagiunta: è arrivata una lettera', meta: { persona: 'bonagiunta' } },
    { id: 'porta', testo: 'Di notte bussano alla porta sul vicolo', meta: { persona: 'lello_b' } },
    { id: 'fagotto', testo: 'Prepara il fagotto', meta: { luogo: 'cucine' }, vinta: [{ passo: 'fuori' }],
      attivita: { tipo: 'composizione', oggetto: 'fagotto', invito: 'Fai il fagotto', titolo: 'Quello che ci si porta via', intro: 'Ti manderanno via, lo sai. Si parte a piedi, con un bambino in grembo: scegli che cosa portare.', regola: 'Il valore dice quanto ti servirà.', portata: 30, almeno: 24, unita: 'valore', parti: 'Lega il fagotto',
        pezzi: [{ nome: 'Il lembo di stoffa di famiglia', peso: 1, vale: 8 }, { nome: 'Il foglio con l’alfabeto', peso: 1, vale: 8 }, { nome: 'Il paiolo', peso: 18, vale: 6 }, { nome: 'La coperta', peso: 12, vale: 10 }, { nome: 'Pane e formaggio', peso: 8, vale: 8 }, { nome: 'Le scarpe buone', peso: 6, vale: 5 }], bene: 'Sta tutto in un panno annodato.' } },
    { id: 'fuori', testo: 'Parla con madonna Giacoma', meta: { persona: 'giacoma' } }
  ],
  dialoghi: {
    lello: {
      inizi: [{ se: { passo: 'piazza' }, nodo: 'festa' }],
      nodi: {
        festa: { testo: 'Fiora! Hai visto? Sono entrati, e nessuno li ha fermati. Uguccione e il conte di Montefeltro. Da oggi i Gabrielli abbassano la testa.', risposte: [
          { testo: 'Io lavoro in casa loro, Lello.', vai: 'casa' }, { testo: 'Stai attento. Questi vanno e vengono.', vai: 'attento' }] },
        casa: { testo: '«Allora esci da quella casa, finché sei in tempo.»', risposte: [{ testo: 'E dove vado, a mangiare bandiere?', fa: [{ valore: { Nome: 1 } }, { diario: 'Maggio 1300: i ghibellini sono entrati in città, e tuo fratello è con loro. Gli hai detto che non lasci il lavoro.' }, { passo: 'casa' }] }, { testo: 'Ci penserò.', fa: [{ valore: { Parte: 1 } }, { diario: 'Maggio 1300: i ghibellini sono entrati in città, e tuo fratello è con loro.' }, { passo: 'casa' }] }] },
        attento: { testo: '«Mi fai da madre?» Ride e torna fra i suoi.', risposte: [{ testo: 'Tornare in casa.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Maggio 1300: i ghibellini sono entrati in città, e tuo fratello è con loro.' }, { passo: 'casa' }] }] }
      }
    },
    giacoma: {
      inizi: [{ se: { passo: 'casa' }, nodo: 'ritorno' }, { se: { passo: 'fuori', flag: 'consegnato' }, nodo: 'resta' }, { se: { passo: 'fuori' }, nodo: 'via' }],
      nodi: {
        ritorno: { testo: 'Sono durati poco, i tuoi padroni nuovi. Il cardinale Orsini e messer Cante sono rientrati, e messer Cante è capitano del popolo. Chi ha festeggiato è bandito. Tuo fratello era in piazza, mi dicono.', risposte: [
          { testo: 'C’era. Ma io no.', fa: [{ diario: 'Cante Gabrielli ha ripreso la città. Lello è bandito.' }, { passo: 'secchi' }] }, { testo: 'Vi hanno detto male.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Cante Gabrielli ha ripreso la città. Lello è bandito; hai negato che fosse in piazza.' }, { passo: 'secchi' }] }] },
        via: { testo: 'Ti si vede la pancia, ormai, e in questa casa non si chiede di chi. Si manda via. Hai dove andare?', risposte: [{ testo: 'Al podere.', vai: 'addio' }, { testo: 'Ho una stoffa, un mestiere e so leggere.', vai: 'addio' }] },
        resta: { testo: 'Hai fatto il tuo dovere con la casa, e la casa se lo ricorda. Ma ti si vede la pancia, e nemmeno questo basta a tenerti. Messer Cante ti manda un sacco di grano.', risposte: [{ testo: 'Prendere il grano.', fa: [{ valore: { Terra: 1 } }], vai: 'addio' }, { testo: 'Lasciarlo dov’è.', fa: [{ valore: { Nome: 1 } }], vai: 'addio' }] },
        addio: { testo: 'Allora va’. E insegna a leggere a chi nasce: è l’unica cosa che in questa casa non ti possono ritirare.', risposte: [{ testo: 'Lo farò.', fa: [{ diario: 'Fiora ha lasciato la casa dei Gabrielli ed è tornata al podere.' }, { fine: true }, { salto: { anno: 1340, titolo: 'Trentotto anni dopo', testo: 'Al podere Fiora ha cresciuto un figlio da sola e gli ha insegnato a leggere. Ora Martino detto Tino va a cercare lavoro al cantiere dei palazzi nuovi.',
          protagonista: { nome: 'Martino detto Tino', eta: 18, mestiere: 'manovale', aspetto: { tunica: '#46618a', cappuccio: '#8a3226', calze: '#6a5a44', capelli: '#8a6a34', barba: 0, testa: 'cuffia', scala: .95, corporatura: .92 } },
          luogo: 'cantiere', scarto: [0, -6], avviso: 'Il capocantiere ti sta aspettando' } }] }] }
      }
    },
    bonagiunta: {
      inizi: [{ se: { passo: 'scale' }, nodo: 'lettere' }, { se: { passo: 'lettera' }, nodo: 'elenco' }],
      nodi: {
        lettere: { testo: 'Stavi ascoltando dietro la porta. Qui si ascolta una volta sola: la seconda ti frustano. Se vuoi sapere le cose, imparale dove stanno scritte.', risposte: [
          { testo: 'Insegnatemi.', vai: 'insegna' }, { testo: 'Ascoltavo per mio fratello.', vai: 'fratello' }] },
        insegna: { testo: 'Questa è una effe. La tua. Domani la emme, e se la confondi con la enne ti rimando ai paioli.', risposte: [{ testo: 'A domani.', fa: [{ valore: { Nome: 1 } }, { diario: 'Ser Bonagiunta ha cominciato a insegnarti a leggere.' }, { passo: 'ascolto' }, { salto: { anno: 1302, titolo: 'Due inverni dopo', testo: 'Messer Cante è podestà a Firenze. Fiora serve ancora in casa, e ormai compita le lettere.', protagonista: { eta: 19 } } }] }] },
        fratello: { testo: '«Allora ti insegno per tuo fratello: i bandi si leggono, e chi non li legge arriva tardi.»', risposte: [{ testo: 'Imparare.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Ser Bonagiunta ha cominciato a insegnarti a leggere.' }, { passo: 'ascolto' }, { salto: { anno: 1302, titolo: 'Due inverni dopo', testo: 'Messer Cante è podestà a Firenze. Fiora serve ancora in casa, e ormai compita le lettere.', protagonista: { eta: 19 } } }] }] },
        elenco: { testo: 'Da Firenze: un elenco di condannati, per la casa. Ho gli occhi stanchi. Leggi tu.', risposte: [{ testo: 'Compitare i nomi.', vai: 'nomi' }] },
        nomi: { testo: 'Fiora legge piano, col dito. Cognomi mai sentiti, somme di denaro, «confino». Poi: «Dan-te A-li-ghie-ri». Bonagiunta sbadiglia: «Un poeta, pare.» Di là stanno già parlando d’altro.', risposte: [{ testo: 'Posare il foglio.', fa: [{ diario: 'Hai letto in casa un elenco di condannati di Firenze. Tra gli altri un certo Dante Alighieri, «un poeta, pare».' }, { passo: 'porta' }] }] }
      }
    },
    lello_b: {
      inizi: [{ se: { passo: 'porta' }, nodo: 'notte' }],
      nodi: {
        notte: { testo: 'Fiora, sono io. Mi cercano da Cantiano a qui. Una notte sola, e un pane. Se mi trovano sotto questo tetto paghi anche tu, lo so.', risposte: [
          { testo: 'Entra. Sotto le scale.', vai: 'nasconde' }, { testo: 'Ti do il pane, ma vattene ora.', vai: 'manda' }, { testo: 'Chiamare le guardie di casa.', vai: 'consegna' }] },
        nasconde: { testo: 'Si raggomitola come da bambino. All’alba non c’è più, e sul gradino resta mezza crosta.', risposte: [{ testo: 'Raccogliere la crosta.', fa: [{ flag: 'fam.lello_salvo' }, { valore: { Sangue: 1 } }, { diario: 'Hai nascosto tuo fratello bandito in casa dei Gabrielli, per una notte.' }, { passo: 'fagotto' }] }] },
        manda: { testo: '«È giusto», dice, e prende il pane senza guardarti.', risposte: [{ testo: 'Chiudere la porta.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai dato un pane a tuo fratello e l’hai mandato via.' }, { passo: 'fagotto' }] }] },
        consegna: { testo: 'Non scappa. Ti guarda mentre lo legano, e non dice il tuo nome nemmeno una volta.', risposte: [{ testo: 'Rientrare.', fa: [{ flag: 'consegnato' }, { valore: { Parte: 1 } }, { diario: 'Hai consegnato tuo fratello agli uomini dei Gabrielli.' }, { passo: 'fagotto' }] }] }
      }
    }
  }
});
