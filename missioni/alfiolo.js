/* Missione principale: la calce di Alfiolo, con il salto di cinque anni. Fatti INVENZIONE NARRATIVA [I]. */
Gioco.missione({
  id: 'calce', titolo: 'La calce di Alfiolo', tipo: 'principale', avvio: 'auto', anni: [1340, 1345],
  /* l'incontro a metà strada: un punto misurato sulla via di Alfiolo, a 1,8 km */
  luoghi: { fosso: { nome: 'il fosso sulla via di Alfiolo', punto: [1201, -1501] } },
  persone: { masseo: { nome: 'Masseo', ruolo: 'viandante', luogo: 'fosso', se: { anni: [1340, 1340] }, aspetto: { tunica: '#6a6048', cappuccio: '#4f4432', calze: '#453b2c', capelli: '#5a4a36', barba: 1.2, testa: 'cappuccio' },
    dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Andate pure. Ci arrivo, piano piano.' } } } } },
  passi: [
    { id: 'incarico', testo: 'Parla con il capocantiere', meta: { persona: 'nuccio' } },
    { id: 'cavalla', testo: 'Vai a prendere la cavalla, legata poco fuori dal cantiere', meta: { luogo: 'stalla' }, arrivo: { luogo: 'stalla', fa: [{ passo: 'andata' }] } },
    { id: 'andata', testo: 'Prendi la strada di Alfiolo', meta: { persona: 'masseo' }, strada: 'alfiolo', parlaDaSe: 16, aiuto: 'In sella puoi scegliere «Segui la strada».' },
    { id: 'avanti', testo: 'Raggiungi Alfiolo', meta: { luogo: 'alfiolo' }, strada: 'alfiolo', arrivo: { luogo: 'alfiolo', fa: [{ passo: 'frate' }] } },
    { id: 'frate', testo: 'Cerca chi ha in consegna la calce', meta: { persona: 'simone' } },
    { id: 'ritorno', testo: 'Torna dal capocantiere', meta: { persona: 'nuccio' }, rientro: true },
    { id: 'dopo', testo: 'Rivedi il capocantiere', meta: { persona: 'nuccio' } }
  ],
  dialoghi: {
    nuccio: {
      inizi: [{ se: { passo: 'incarico' }, nodo: 'incarico' }, { se: { passo: 'ritorno', flag: 'meno' }, nodo: 'ritornoMeno' }, { se: { passo: 'ritorno' }, nodo: 'ritornoTutto' },
        { se: { passo: 'dopo', flag: 'vero' }, nodo: 'dopoVero' }, { se: { passo: 'dopo' }, nodo: 'dopoTaciuto' }, { se: { passo: ['cavalla', 'andata', 'avanti', 'frate'] }, nodo: 'aspetto' }],
      nodi: {
        incarico: { testo: 'Tu sei il ragazzo di Fiora, quello che sa leggere. La calce di Alfiolo doveva arrivare tre giorni fa. Vai a vedere che succede.', risposte: [{ testo: 'Vado subito.', vai: 'mezzo' }, { testo: 'Perché proprio io?', vai: 'perche' }] },
        perche: { testo: 'Perché sul conto ci sono dei numeri, e gli altri i numeri li guardano come si guarda un muro.', risposte: [{ testo: 'Va bene, vado.', vai: 'mezzo' }] },
        mezzo: { testo: 'A piedi è un’ora buona. C’è la cavalla vecchia, legata qui sotto: valla a prendere, se prometti di riportarla intera.', risposte: [{ testo: 'La prendo.', fa: [{ cavalcatura: 'stalla' }, { passo: 'cavalla' }] }, { testo: 'Vado a piedi.', fa: [{ passo: 'andata' }] }] },
        ritornoTutto: { testo: 'Allora? La calce?', risposte: [{ testo: 'Arriva tutta, ma dopo la festa.', fa: [{ flag: 'vero' }, { valore: { Nome: 1 } }, { diario: 'Hai detto a Nuccio come stavano le cose.' }], vai: 'congedo' }, { testo: 'È già per strada.', fa: [{ valore: { Parte: 1 } }, { diario: 'Hai detto a Nuccio quello che voleva sentire.' }], vai: 'congedo' }] },
        ritornoMeno: { testo: 'Allora? La calce?', risposte: [{ testo: 'Metà carico subito. Ho accettato io.', fa: [{ flag: 'vero' }, { valore: { Nome: 1 } }, { diario: 'Hai detto a Nuccio che hai accettato metà carico.' }], vai: 'congedo' }, { testo: 'Arriva. Non preoccupatevi.', fa: [{ valore: { Parte: 1 } }, { diario: 'Hai taciuto che il carico è dimezzato.' }], vai: 'congedo' }] },
        congedo: { testo: 'Bene. Domani alle pietre, e porta le mani.', risposte: [{ testo: 'A domani.', fa: [{ cavalcatura: false }, { passo: 'dopo' }, { salto: { anno: 1345, testo: 'Il palazzo è salito. Tino ora lavora la pietra, e si è fatto crescere la barba.', protagonista: { mestiere: 'scalpellino', aspetto: { tunica: '#6d2a1f', cappuccio: '#3d4632', calze: '#6a5a44', capelli: '#7a5a2c', barba: 1, testa: 'cuffia', grembiule: '#6b4a2a', scala: 1, corporatura: 1.04 } } } }] }] },
        dopoVero: { testo: 'Tino. Cinque anni, e sei ancora l’unico che mi dice quanta calce c’è davvero. La squadra nuova la segni tu.', risposte: [{ testo: 'La segno io.', fa: [{ valore: { Nome: 1 } }, { diario: 'Nuccio ti ha affidato il conto della squadra.' }, { fine: true }] }] },
        dopoTaciuto: { testo: 'Tino. Ti ricordi la calce di Alfiolo? Io sì. Lavora pure, ma i conti li fa un altro.', risposte: [{ testo: 'Come volete.', fa: [{ diario: 'Nuccio non ti affida i conti.' }, { fine: true }] }] },
        aspetto: { testo: 'Ancora qui? La calce non cammina da sola.' }
      }
    },
    masseo: {
      inizi: [{ se: { passo: 'andata' }, nodo: 'fermo' }],
      nodi: {
        fermo: { testo: 'Ehi, voi a cavallo! Mi sono storto una caviglia nel fosso e sono qui da stamattina. Avete un sorso d’acqua?', risposte: [
          { testo: 'Tenete acqua e pane.', fa: [{ flag: 'masseo' }, { valore: { Nome: 1 } }, { diario: 'Sulla via di Alfiolo hai dato acqua e pane a un viandante ferito.' }], vai: 'grazie' },
          { testo: 'Ho fretta, mi spiace.', fa: [{ diario: 'Sulla via di Alfiolo hai tirato dritto davanti a un viandante ferito.' }, { passo: 'avanti' }], vai: 'fretta' }] },
        grazie: { testo: 'Dio ve lo renda. Vengo da Alfiolo: la fornace della calce si è crepata, non fatevi raccontare storie sul tempo che ci vuole.', risposte: [{ testo: 'Buono a sapersi.', fa: [{ passo: 'avanti' }] }] },
        fretta: { testo: 'Andate, andate. Tanto qui chi mi muove.' }
      }
    },
    simone: {
      inizi: [{ se: { passo: 'frate' }, nodo: 'calce' }, { se: { passo: 'ritorno' }, nodo: 'saluto' }],
      nodi: {
        calce: { testo: 'Venite per la calce. La fornace si è crepata: ne ho metà adesso, o tutta dopo la festa. Scegliete voi, ma scegliete.', risposte: [{ testo: 'Tutta, dopo la festa.', fa: [{ passo: 'ritorno' }, { diario: 'Ad Alfiolo hai scelto il carico intero, più tardi.' }], vai: 'saluto' }, { testo: 'Metà, ma subito.', fa: [{ flag: 'meno' }, { passo: 'ritorno' }, { diario: 'Ad Alfiolo hai accettato metà carico.' }], vai: 'saluto' }] },
        saluto: { testo: 'Riferite a Nuccio. E andate con Dio.' }
      }
    }
  }
});
