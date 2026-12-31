/* Missione principale, capitolo 4: la corsa a Petroia (6–7 maggio 1257). Vannuccio, Rinaldo, Ghita, Neri e tutte le parole sono INVENZIONE NARRATIVA [I].
   Documentato [D]: il 7 maggio 1257 il conte Ugolino di Coccorano sottomette Petroia a Perugia. I suoi motivi non sono noti, e le parole che dice qui sono inventate.
   La strada è quella calcolata sul rilievo del prototipo, non un percorso storico; il cavallo prestato accorcia il viaggio per il gioco. */
Gioco.missione({
  id: 'corsa', titolo: 'La corsa a Petroia', tipo: 'principale', avvio: 'auto', anni: [1257, 1258], richiede: { conclusa: ['terranuova'] },
  luoghi: {
    /* all'imbocco della strada di Petroia: il pulsante «Segui la strada» compare solo lì vicino */
    capitanato: { nome: 'il posto di guardia verso la piana', punto: [-104, -252] },
    /* due punti misurati sulla strada di Petroia, a un quinto e a metà circa */
    ponte_strada: { nome: 'il guado sulla via', punto: [1281, -3131], esatto: true },
    torre_strada: { nome: 'la torre di segnale', punto: [2202, -9037], esatto: true },
    pieve_c: { nome: 'la piazzetta della pieve', punto: [9, -45] },
    porta_petroia: { nome: 'davanti al castello di Petroia', punto: [-946.5, -13271], esatto: true }
  },
  persone: {
    rinaldo: { nome: 'il capitano Rinaldo', ruolo: 'capitano del Comune', luogo: 'capitanato', se: { anni: [1257, 1258] }, aspetto: { tunica: '#5a2a26', cappuccio: '#2f2a26', calze: '#3a3228', capelli: '#3a2c1c', barba: 1.1, testa: 'cuffia', corporatura: 1.1 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Non ora.' } } } },
    neri: { nome: 'Neri', ruolo: 'messaggero', luogo: 'ponte_strada', se: { anni: [1257, 1257] }, aspetto: { tunica: '#2f3f5a', cappuccio: '#7a6a2e', barba: .3, testa: 'capo', corporatura: .9 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Ognuno per la sua strada. È la stessa, pazienza.' } } } },
    ghita: { nome: 'Ghita', ruolo: 'campanara', luogo: 'torre_strada', se: { anni: [1257, 1257] }, aspetto: { tunica: '#5f5a46', cappuccio: '#a89a78', barba: 0, veste: 'lunga', testa: 'velo', scala: .94 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'La campana la suono quando c’è da suonarla.' } } } },
    ugolino: { nome: 'il conte Ugolino', ruolo: 'conte di Coccorano', luogo: 'porta_petroia', se: { anni: [1257, 1257] }, aspetto: { tunica: '#3a2f4a', cappuccio: '#8a2b2b', calze: '#2a2630', capelli: '#4a3a2a', barba: .9, testa: 'capo', manto: '#6a1f24', corporatura: 1.06 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Ho detto quello che avevo da dire.' } } } }
  },
  passi: [
    { id: 'sigillo', testo: 'Presentati al capitano Rinaldo, dove comincia la strada della piana', meta: { persona: 'rinaldo' } },
    { id: 'guado', testo: 'Corri a Petroia: segui la strada', meta: { persona: 'neri' }, strada: 'petroia', parlaDaSe: 18, aiuto: 'In sella scegli «Segui la strada»; un tasto di movimento ferma. C per salire e scendere.' },
    { id: 'torre', testo: 'Avanti verso Petroia', meta: { persona: 'ghita' }, strada: 'petroia', parlaDaSe: 18, aiuto: 'In sella scegli «Segui la strada».' },
    { id: 'porta', testo: 'Raggiungi Petroia e cerca il conte', meta: { persona: 'ugolino' }, strada: 'petroia', parlaDaSe: 14, aiuto: 'In sella scegli «Segui la strada».' },
    { id: 'ritorno', testo: 'Corri dal capitano prima che lo sappia da altri', meta: { luogo: 'pieve_c' }, rientro: true, vinta: [{ valore: { Nome: 1 } }, { diario: 'Hai portato la notizia prima di ogni altro.' }, { passo: 'rapporto' }], persa: [{ diario: 'La notizia è arrivata in città prima di te.' }, { passo: 'rapporto' }],
      attivita: { tipo: 'corsa', invito: 'Parti di corsa', titolo: 'La notizia corre', intro: 'Il cavallo è sfinito: l’ultimo tratto a piedi, per la città.', via: 'Via', tempo: 90, tappe: [{ luogo: 'pieve_c', nome: 'la pieve' }, { luogo: 'capitanato', nome: 'il capitano' }], bene: 'Arrivi senza fiato, ma primo.', male: 'In piazza lo sanno già.' } },
    { id: 'rapporto', testo: 'Riferisci al capitano Rinaldo', meta: { persona: 'rinaldo' } }
  ],
  dialoghi: {
    rinaldo: {
      inizi: [{ se: { passo: 'sigillo' }, nodo: 'sigillo' }, { se: { passo: 'rapporto' }, nodo: 'ritorno' }],
      nodi: {
        sigillo: { testo: 'Sei tu il veloce? Questo è il sigillo del Comune. Lo mostri al conte Ugolino a Petroia e gli ricordi a chi ha dato la parola. Ci sono voci, e le voci camminano di notte. Che cosa ti porti?', risposte: [
          { testo: 'Il lume.', fa: [{ flag: 'lume' }], vai: 'va' }, { testo: 'Il coltello.', fa: [{ flag: 'coltello' }, { valore: { Parte: 1 } }], vai: 'va' }, { testo: 'Il mantello e l’acqua.', fa: [{ flag: 'acqua' }], vai: 'va' }] },
        va: { testo: 'Il cavallo del Comune è qui sotto: te lo presto, e lo rivoglio. Per la valle del Chiascio, e non fermarti a fare conversazione.', risposte: [{ testo: 'Parto.', fa: [{ cavalcatura: true }, { diario: '6 maggio 1257: il capitano ti affida il sigillo del Comune per il conte Ugolino.' }, { passo: 'guado' }] }] },
        ritorno: { testo: 'Allora? Il conte?', risposte: [
          { testo: 'Ha giurato a Perugia. Sono arrivato tardi.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai detto al capitano la verità: il conte ha giurato a Perugia e sei arrivato tardi.' }], vai: 'verita' },
          { testo: 'Ha giurato a Perugia. Ma l’avevano già deciso: nessuno poteva fermarlo.', fa: [{ valore: { Parte: 1 } }, { diario: 'Hai detto al capitano che il giuramento era già deciso e che nessuno poteva fermarlo.' }], vai: 'scusa' }] },
        verita: { testo: 'Mi guardi in faccia mentre lo dici. Te ne costerà il posto, e a me pure. Il sigillo tienilo: non lo voglio vedere. Un giorno servirà a dire che c’eri.', risposte: [{ testo: 'Tenerlo.', vai: 'fine' }] },
        scusa: { testo: 'Comodo. Lascia il sigillo… no, tienilo. Se è tutto deciso, è deciso anche che resti tuo.', risposte: [{ testo: 'Tenerlo.', vai: 'fine' }] },
        fine: { testo: 'Riporta il cavallo alla stalla e sparisci per un poco.', risposte: [{ testo: 'Andare.', fa: [{ cavalcatura: false }, { fine: true }, { salto: { anno: 1300, titolo: 'Quarantatré anni dopo', testo: 'La città si è fatta di pietra. Vannuccio ha costruito una casa al podere; sua figlia Fiora è andata a servire dentro le mura, in casa dei Gabrielli.',
          protagonista: { nome: 'Fiora di Vannuccio', eta: 17, mestiere: 'serva di cucina', aspetto: { tunica: '#7a4a3a', cappuccio: '#c9bfa6', calze: '#3a3228', capelli: '#5a3418', barba: 0, veste: 'lunga', testa: 'velo', grembiule: '#a89a78', scala: .93, corporatura: .9 } }, luogo: 'platea', scarto: [-6, -8], avviso: 'In piazza c’è baccano' } }] }] }
      }
    },
    neri: {
      inizi: [{ se: { passo: 'guado' }, nodo: 'rivale' }],
      nodi: {
        rivale: { testo: 'Ferma il cavallo, eugubino. Porto lo stesso avviso che porti tu, ma all’altra parte. Il guado è guardato: se ci dividiamo il lume, passiamo tutti e due. Se no, uno resta nell’acqua.', risposte: [
          { testo: 'Passiamo insieme.', fa: [{ flag: 'neri' }, { valore: { Sangue: 1 } }, { diario: 'Al guado hai passato il Chiascio insieme al messaggero dell’altra parte.' }, { passo: 'torre' }], vai: 'insieme' },
          { testo: 'Tu per la tua strada.', fa: [{ valore: { Parte: 1 } }, { diario: 'Al guado hai lasciato indietro il messaggero dell’altra parte.' }, { passo: 'torre' }], vai: 'solo' }] },
        insieme: { testo: '«Bravo. Domani torniamo nemici.»', risposte: [{ testo: 'Avanti.' }] },
        solo: { testo: '«Corri, allora. Vedremo chi arriva primo.»', risposte: [{ testo: 'Avanti.' }] }
      }
    },
    ghita: {
      inizi: [{ se: { passo: 'torre' }, nodo: 'campana' }],
      nodi: {
        campana: { testo: 'Ho visto i fuochi giù verso Perugia. Se suono, Gubbio sa; ma sa anche chi è per strada che tu stai passando. Che faccio?', risposte: [
          { testo: 'Suonate.', fa: [{ flag: 'campana' }, { valore: { Nome: 1 } }, { diario: 'Hai fatto suonare la campana: Gubbio è avvisata, e tutti sanno che sei per strada.' }, { passo: 'porta' }], vai: 'suona' },
          { testo: 'Tacete finché non sono arrivato.', fa: [{ valore: { Parte: 1 } }, { diario: 'Hai chiesto alla campanara di tacere per non farti scoprire.' }, { passo: 'porta' }], vai: 'tace' }] },
        suona: { testo: '«Allora corri più forte di lei.»', risposte: [{ testo: 'Via.' }] },
        tace: { testo: '«Il silenzio è tuo. Lo metto da parte.»', risposte: [{ testo: 'Via.' }] }
      }
    },
    ugolino: {
      inizi: [{ se: { passo: 'porta' }, nodo: 'giura' }],
      nodi: {
        giura: { testo: 'Il ponte è abbassato, nessuno di guardia. Il conte ha ancora la mano sul libro e il notaio di Perugia sta asciugando l’inchiostro. «Un sigillo di Gubbio. Arrivate tardi, ragazzo.»', risposte: [
          { testo: 'Mostrare il sigillo: avevate dato la parola.', fa: [{ flag: 'accusa' }, { valore: { Nome: 1 } }, { diario: '7 maggio 1257: davanti al conte Ugolino hai alzato il sigillo del Comune. Petroia era già di Perugia.' }], vai: 'risposta' },
          { testo: 'Nascondere il sigillo e guardare.', fa: [{ valore: { Sangue: 1 } }, { diario: '7 maggio 1257: hai visto il conte Ugolino sottomettere Petroia a Perugia, e hai tenuto nascosto il sigillo.' }], vai: 'muto' }] },
        risposta: { testo: '«La parola la do a chi può difendere queste mura. Ditelo al vostro capitano, se avete fiato.»', risposte: [{ testo: 'Voltare il cavallo.', fa: [{ passo: 'ritorno' }] }] },
        muto: { testo: 'Nessuno ti bada. Un servo ti porge da bere, come a uno di casa.', risposte: [{ testo: 'Voltare il cavallo.', fa: [{ passo: 'ritorno' }] }] }
      }
    }
  }
});
