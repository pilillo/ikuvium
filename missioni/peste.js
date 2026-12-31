/* Capitolo 6, seconda parte: il registro, la peste, il signore in casa. Personaggi e scelte INVENZIONE NARRATIVA [I];
   palazzi, Giovanni Gabrielli e il ritorno alla Chiesa nel 1354 come in docs/story-bible.md [D]. Sulla peste a Gubbio non ci sono cifre: non se ne danno. */
(function () {
'use strict';
const baldo = { nome: 'Ubaldo detto Baldo', eta: 24, mestiere: 'soldato', aspetto: { tunica: '#5a5f52', cappuccio: '#6d2a1f', calze: '#3f382c', capelli: '#3a2a18', barba: .6, testa: 'capo', scala: 1.01, corporatura: 1.08 } };
const tino = (eta, barba, capelli) => ({ eta, mestiere: 'scalpellino', aspetto: { tunica: '#6d2a1f', cappuccio: '#3d4632', calze: '#6a5a44', capelli, barba, testa: 'cuffia', grembiule: '#6b4a2a', scala: 1, corporatura: 1.04 } });
const baldoSoldato = [{ fine: true }, { salto: { anno: 1376, testo: 'Dopo la peste la terra c’è, ma mancano braccia e bestie. Baldo, figlio di Tino, per mangiare ha preso le armi.', protagonista: baldo, luogo: 'sfrancesco', avviso: 'La città si è sollevata' } }];
const dopoCarbonana = [{ passo: 'porte' }, { salto: { anno: 1351, testo: 'La città ha un signore, e il signore ha paura di suo cugino.', protagonista: tino(29, 1.3, '#6f5530') } }];
const d = (inizi, nodi) => ({ inizi: inizi.map(([passo, nodo]) => ({ se: { passo }, nodo })), nodi });
Gioco.missione({
  id: 'peste', titolo: 'La pietra e la peste', tipo: 'principale', avvio: 'auto', anni: [1345, 1355], richiede: { conclusa: ['calce'] },
  persone: { bartolo: { nome: 'Bartolo', ruolo: 'compagno di ponteggio', luogo: 'argano', se: { anni: [1345, 1351] }, aspetto: { tunica: '#7a6a3a', cappuccio: '#4f4432', calze: '#453b2c', barba: .8, testa: 'cuffia' }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Tira piano, che la corda è vecchia.' } } } } },
  luoghi: { argano: { nome: 'l’argano del cantiere', mon: 'piazza', scarto: [16, 14] }, baracca: { nome: 'la baracca dei conti', mon: 'piazza', scarto: [24, 4] }, pozzo: { nome: 'il pozzo', mon: 'piazza', scarto: [-6, -26] }, fosse: { nome: 'le fosse dietro San Francesco', mon: 'sfrancesco', scarto: [14, 16] }, cavapietre: { nome: 'il mucchio delle pietre', mon: 'piazza', scarto: [28, -18] } },
  passi: [
    { id: 'registro', testo: 'Il registro non torna: parla con Bartolo, all’argano', meta: { persona: 'bartolo' } },
    { id: 'sfoglia', testo: 'Guarda il registro nella baracca dei conti', meta: { luogo: 'baracca' },
      attivita: { tipo: 'conti', oggetto: 'registro', invito: 'Apri il registro', titolo: 'Le giornate di Bartolo', intro: 'Il registro è aperto sul tavolo. Tu le giornate le hai viste lavorare: controlla quali righe non tornano.', nota: 'Registro di fantasia.',
        regola: 'Bartolo ha lavorato tutte le giornate da lunedì a sabato, due settimane. La domenica il cantiere è fermo. La paga è di quattro soldi.',
        righe: [['Lunedì, prima settimana — Bartolo, presente, 4 soldi', 1], ['Martedì — Bartolo, assente', 0], ['Mercoledì — Bartolo, presente, 4 soldi', 1], ['Domenica — nessuno al lavoro', 1], ['Lunedì, seconda settimana — Bartolo, assente', 0], ['Giovedì — Bartolo, presente, 4 soldi', 1], ['Sabato — Bartolo, assente', 0]],
        bene: 'Tre giornate segnate come assenze. Non è una svista.', male: 'I conti non sono chiari, ma qualcosa di storto c’è.' },
      vinta: [{ flag: 'contato' }, { passo: 'conti' }], persa: [{ diario: 'Nel registro qualcosa non tornava, ma non sei riuscito a dire che cosa.' }, { passo: 'conti' }] },
    { id: 'conti', testo: 'Porta la faccenda a Mastro Nuccio', meta: { persona: 'nuccio' } },
    { id: 'acqua', testo: '1348. Porta l’acqua a chi puoi: Lippa ti aspetta', meta: { persona: 'lippa' } },
    { id: 'portare', testo: 'Attingi al pozzo e porta l’acqua', meta: { luogo: 'pozzo' },
      attivita: { tipo: 'raccogli', cosa: 'acqua', invito: 'Prendi i secchi', titolo: 'L’acqua', intro: 'Due secchi per volta, non di più. Fiora ha la febbre: portali a casa sua, prima che peggiori.', da: 'pozzo', a: 'forno', quanti: 6, carico: 2, raggio: 12, tempo: 100, prendi: 'Riempi i secchi', porta: 'Porta l’acqua al segno azzurro',
        varianti: [{ se: { flag: 'bambini' }, intro: 'Due secchi per volta, non di più. I due bambini della vicina sono soli: l’acqua è per loro.' }],
        bene: 'L’acqua è arrivata tutta.', male: 'I secchi pesano e la giornata è corta.' },
      vinta: [{ valore: { Sangue: 1 } }, { passo: 'seppellire' }], persa: [{ diario: 'L’acqua non è bastata.' }, { passo: 'seppellire' }] },
    { id: 'seppellire', testo: 'A San Francesco, da frate Benedetto', meta: { persona: 'benedetto' } },
    { id: 'scavo', testo: 'Scava le fosse prima che faccia buio', meta: { luogo: 'fosse' },
      attivita: { tipo: 'ritmo', oggetto: 'vanga', invito: 'Prendi la vanga', titolo: 'Prima che cali il sole', intro: 'Si scava a colpi regolari, o ci si spezza la schiena prima di finire.', verbo: 'Affonda la vanga', colpi: 12, servono: 8, intervallo: 1.05, figura: [1, 1, 1, 1.4],
        bene: 'Le fosse sono scavate.', male: 'La terra è dura e il fiato è corto.' },
      vinta: [{ passo: 'vivi' }, { salto: { anno: 1349, titolo: '1349', testo: 'Fiora non c’è più. Chi è rimasto torna al lavoro.', protagonista: tino(27, 1.3, '#7a5a2c'), luogo: 'cantiere', scarto: [0, -6] } }],
      persa: [{ diario: 'Non hai finito di scavare prima di notte: ha finito il frate, da solo.' }, { passo: 'vivi' }, { salto: { anno: 1349, titolo: '1349', testo: 'Fiora non c’è più. Chi è rimasto torna al lavoro.', protagonista: tino(27, 1.3, '#7a5a2c'), luogo: 'cantiere', scarto: [0, -6] } }] },
    { id: 'vivi', testo: '1349. Torna al cantiere da Mastro Nuccio', meta: { persona: 'nuccio' } },
    /* un giorno libero nel 1350: qui si può prendere la missione del grano (grano.js) */
    { id: 'raduno', testo: '1350. L’ariete parte domattina: parla con Bartolo, all’argano', meta: { persona: 'bartolo' } },
    { id: 'carbonana', testo: '1350. Con l’ariete sotto Carbonana ribelle', prova: 'carbonana', sotto: 'La ribellione di Carbonana del 1350 è documentata. L’assedio e Tino all’ariete sono inventati.',
      vinta: [{ valore: { Nome: 1 } }, { diario: '1350: il tuo ariete ha sfondato la porta di Carbonana.' }, ...dopoCarbonana],
      persa: [{ valore: { Sangue: 1 } }, { diario: '1350: a Carbonana la porta ha retto, e sei tornato con pochi.' }, ...dopoCarbonana] },
    { id: 'porte', testo: '1351. Il signore vuole porte murate: parla con Bartolo', meta: { persona: 'bartolo' } },
    { id: 'muro', testo: 'Porta le pietre per chiudere l’arco', meta: { luogo: 'cavapietre' },
      attivita: { tipo: 'raccogli', cosa: 'pietra', invito: 'Comincia a portare pietre', titolo: 'Murare l’arco', intro: 'L’ordine è di chiuderlo entro sera. Una pietra per braccio, non di più.', da: 'cavapietre', a: 'argano', quanti: 8, carico: 2, raggio: 10, tempo: 110,
        varianti: [{ se: { flag: 'passaggio' }, bene: 'Da fuori è un muro. Il passaggio lo sapete in pochi.', intro: 'Entro sera l’arco deve parere chiuso. Il passaggio lo lascerai dove la pietra è più piccola: porta le altre.' }],
        bene: 'L’arco è chiuso.', male: 'Il muro a sera è ancora a metà.' },
      vinta: [{ valore: { Nome: 1 } }, { passo: 'luglio' }, { salto: { anno: 1354, titolo: 'Luglio 1354', testo: 'Gubbio torna alla Chiesa senza combattere. Il cantiere della piazza resta fermo. Prima di scendere dal ponteggio, Tino ha inciso la sua sigla in un muro della terrazza.', protagonista: tino(32, 1.4, '#6a5638') } }],
      persa: [{ diario: 'Il muro nuovo è venuto storto: l’hanno finito altri.' }, { passo: 'luglio' }, { salto: { anno: 1354, titolo: 'Luglio 1354', testo: 'Gubbio torna alla Chiesa senza combattere. Il cantiere della piazza resta fermo. Prima di scendere dal ponteggio, Tino ha inciso la sua sigla in un muro della terrazza.', protagonista: tino(32, 1.4, '#6a5638') } }] },
    { id: 'luglio', testo: '1354. Va’ a sentire che cosa si dice da Lippa', meta: { persona: 'lippa' } },
    { id: 'vallingegno', testo: '1355. Con l’ariete sotto Vallingegno ribelle', prova: 'vallingegno', sotto: 'L’assedio di Vallingegno del 1355 è documentato. Tino all’ariete, e come andò, sono inventati.',
      vinta: [{ valore: { Nome: 1 } }, { diario: '1355: con il tuo ariete Vallingegno è tornato al Comune.' }, ...baldoSoldato],
      persa: [{ valore: { Sangue: 1 } }, { diario: '1355: a Vallingegno il tuo ariete non è passato. Il castello lo hanno preso dopo, altri.' }, ...baldoSoldato] }
  ],
  dialoghi: {
    bartolo: d([['registro', 'a'], ['raduno', 'r'], ['porte', 'p']], {
      r: { testo: 'La trave è pronta e la punta è ferrata. Domattina si va a Carbonana. Se hai qualcosa da sbrigare in città, sbrigalo oggi: Ceccolo, il carrettiere, cercava qualcuno.', risposte: [
        { testo: 'Ho finito. Partiamo.', fa: [{ passo: 'carbonana' }] }, { testo: 'Dammi ancora un poco.' }] },
      a: { testo: 'Tu sai leggere, no? Allora dimmi perché risulto pagato per nove giorni, se ne ho lavorati dodici.', risposte: [
        { testo: 'Ti segnano meno. Lo dico io a Nuccio.', fa: [{ flag: 'detto' }, { valore: { Nome: 1 } }, { passo: 'sfoglia' }] },
        { testo: 'Meglio non guardare i registri degli altri.', fa: [{ valore: { Parte: 1 } }, { passo: 'sfoglia' }] }] },
      p: { testo: 'Quell’arco l’abbiamo aperto noi. Adesso Giovanni Gabrielli, che si è preso la città, ci ordina di murarlo: ha il cugino Giacomo fuori con gli armati.', risposte: [
        { testo: 'Muriamolo bene: là dietro c’è gente.', fa: [{ valore: { Parte: 1 } }, { diario: 'Hai accettato di murare le porte per il signore.' }, { passo: 'muro' }] },
        { testo: 'Lasciamo un passaggio, che non si veda.', fa: [{ valore: { Sangue: 1 } }, { flag: 'passaggio' }, { diario: 'Hai deciso di lasciare nel muro un passaggio per i tuoi.' }, { passo: 'muro' }] }] } }),
    nuccio: d([['conti', 'a'], ['vivi', 'v']], {
      a: { testo: 'Hai la faccia di chi ha contato qualcosa. Sentiamo.', risposte: [
        { testo: 'A Bartolo mancano tre giornate.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai detto a Nuccio delle giornate mancanti.' }], vai: 'peste' },
        { testo: 'Niente. Volevo solo lavorare.', fa: [{ diario: 'Sulle giornate di Bartolo hai taciuto.' }], vai: 'peste' }] },
      peste: { testo: 'Ne riparliamo. Il palazzo deve salire, con tre giornate in più o in meno. Torna alla tua pietra.', risposte: [{ testo: 'Torno alla pietra.', fa: [{ passo: 'acqua' }, { salto: { anno: 1348, titolo: '1348', testo: 'Tre anni dopo, il male arrivato dal mare è entrato anche in città. Le campane suonano, finché c’è chi le suona.', protagonista: tino(26, 1.2, '#7a5a2c'), luogo: 'cantiere', scarto: [0, -6] } }] }] },
      v: { testo: 'Mezza squadra non c’è più. I magistrati entrano nel palazzo, e quello del Podestà lo dichiarano compiuto. Tu e io sappiamo che non lo è.', risposte: [
        { testo: 'Lo finiremo noi, un pezzo alla volta.', fa: [{ valore: { Nome: 1 } }, { diario: 'I palazzi sono stati consegnati. La terrazza resta grezza.' }, { passo: 'raduno' }, { salto: { anno: 1350, titolo: '1350', testo: 'Giovanni Gabrielli si impadronisce della città, e Carbonana si ribella. Partono anche gli uomini delle arti: a Tino tocca l’ariete.', protagonista: tino(28, 1.3, '#7a5a2c') } }] },
        { testo: 'Scrivano quello che vogliono. Io torno al podere.', fa: [{ valore: { Terra: 1 } }, { diario: 'Dopo la peste hai guardato di più alla terra.' }, { passo: 'raduno' }, { salto: { anno: 1350, titolo: '1350', testo: 'Giovanni Gabrielli si impadronisce della città, e Carbonana si ribella. Partono anche gli uomini delle arti: a Tino tocca l’ariete.', protagonista: tino(28, 1.3, '#7a5a2c') } }] }] } }),
    lippa: d([['acqua', 'a'], ['luglio', 'l']], {
      a: { testo: 'Fiora, tua madre, ha la febbre da ieri. E la vicina ha due bambini soli. L’acqua di un secchio non basta per tutti.', risposte: [
        { testo: 'La porto a mia madre.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Hai vegliato Fiora fino all’ultimo.' }, { passo: 'portare' }] },
        { testo: 'La porto ai bambini.', fa: [{ valore: { Nome: 1 } }, { flag: 'bambini' }, { diario: 'Hai portato l’acqua ai figli della vicina. Fiora è morta senza di te.' }, { passo: 'portare' }] }] },
      l: { testo: 'Il signore se n’è andato e nessuno ha tirato un colpo. Tino, abbiamo un figlio di due anni. Che cosa gli lasciamo?', risposte: [
        { testo: 'La terra.', fa: [{ valore: { Terra: 1 } }, { diario: 'Hai deciso che Baldo avrà la terra.' }, { passo: 'vallingegno' }, { salto: { anno: 1355, titolo: '1355', testo: 'Vallingegno si è ribellato e il Comune chiama le arti. Serve di nuovo un ariete, e chi l’ha già spinto sotto Carbonana: Tino riparte con i fanti.', protagonista: tino(33, 1.4, '#6a5638') } }] },
        { testo: 'Un mestiere e un nome.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai deciso che Baldo imparerà a farsi rispettare.' }, { passo: 'vallingegno' }, { salto: { anno: 1355, titolo: '1355', testo: 'Vallingegno si è ribellato e il Comune chiama le arti. Serve di nuovo un ariete, e chi l’ha già spinto sotto Carbonana: Tino riparte con i fanti.', protagonista: tino(33, 1.4, '#6a5638') } }] }] } }),
    benedetto: d([['seppellire', 'a']], {
      a: { testo: 'Non ho più nessuno che scavi. Ho un vecchio senza parenti e la tua vicina. Il sole cala.', risposte: [
        { testo: 'Scavo per tutti e due.', fa: [{ valore: { Nome: 1 } }, { diario: 'A San Francesco hai seppellito anche chi non aveva nessuno.' }, { passo: 'scavo' }] },
        { testo: 'Prima i miei. Gli altri, se avrò forze.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Hai pensato prima ai tuoi.' }, { passo: 'scavo' }] }] } })
  }
});
})();
