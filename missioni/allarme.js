/* Prologo, 1151: si impara a muoversi, parlare e scegliere prima di salire sulle mura.
   Persone e fatti sono INVENZIONE NARRATIVA [I]; il percorso («traccia») è misurato sulla città del 1151. */
Gioco.missione({
  id: 'allarme', titolo: 'L’allarme', tipo: 'principale', avvio: 'auto', anni: [1151, 1151],
  luoghi: {
    piazzetta: { nome: 'la piazzetta della pieve', punto: [9, -45] },
    carretta: { nome: 'il mucchio delle pietre', punto: [-132, 103] },
    difesa: { nome: 'le mura del borgo', punto: [-279, 353], esatto: true, raggio: 12 }
  },
  persone: {
    rigo: { nome: 'il vecchio Rigo', ruolo: 'anziano del quartiere', luogo: 'piazzetta', se: { anni: [1151, 1151] }, aspetto: { tunica: '#5a5246', cappuccio: '#3f3a30', calze: '#3a3228', capelli: '#8a857a', barba: 1.5, testa: 'cappuccio', corporatura: .95, scala: .96 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Vai, ragazzo. Alle mura servono braccia.' } } } },
    berta: { nome: 'Berta', ruolo: 'popolana', luogo: 'carretta', se: { anni: [1151, 1151] }, aspetto: { tunica: '#6b4a3a', cappuccio: '#8d7f63', barba: 0, veste: 'lunga', testa: 'velo', grembiule: '#a89a78', scala: .93, corporatura: .95 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Fate presto, di sopra aspettano.' } } } }
  },
  passi: [
    { id: 'voce', testo: 'Chiedi al vecchio Rigo che cosa succede', meta: { persona: 'rigo' }, aiuto: 'Muoviti con W A S D o le frecce, trascina per guardarti intorno. Vicino a qualcuno, F per parlare.' },
    { id: 'pietre', testo: 'Cerca Berta, che raccoglie le pietre per le mura', meta: { persona: 'berta' }, aiuto: 'Segui la freccia. Maiusc per correre, M per la mappa.',
      traccia: [[5, -52], [-25, -27], [-47, 13], [-52, 53], [-92, 85], [-132, 103]] },
    { id: 'mura', testo: 'Spingi la carriola di pietre fino alle mura del borgo', carriola: true, meta: { luogo: 'difesa' }, arrivo: { luogo: 'difesa', fa: [{ fine: true }] }, aiuto: 'Alle mura, F per scaricare. Poi, sulle mura: E raccoglie e getta le pietre, F respinge le scale.',
      traccia: [[-132, 103], [-172, 138], [-195, 173], [-195, 210], [-212, 243], [-227, 283], [-257, 323], [-279, 353]] }
  ],
  dialoghi: {
    rigo: {
      inizi: [{ se: { passo: 'voce' }, nodo: 'allarme' }],
      nodi: {
        allarme: { testo: 'Non hai sentito le campane? Perugia e le sue alleate sono nella piana, undici città, dicono. Vengono dalla parte del borgo.', risposte: [{ testo: 'Che cosa devo fare?', vai: 'fare' }, { testo: 'Undici contro una?', vai: 'undici' }] },
        undici: { testo: 'Undici. Il vescovo Ubaldo dice di non avere paura. Lui può permetterselo: noi intanto chiudiamo le porte.', risposte: [{ testo: 'Che cosa devo fare?', vai: 'fare' }] },
        fare: { testo: 'Berta sta raccogliendo pietre lungo la via del borgo. Caricatene quante puoi e portale sulle mura.', risposte: [{ testo: 'Vado.', fa: [{ passo: 'pietre' }] }] }
      }
    },
    berta: {
      inizi: [{ se: { passo: 'pietre' }, nodo: 'pietre' }],
      nodi: {
        pietre: { testo: 'Prendi la carriola, è già carica. Mio padre però non cammina, e la nostra casa è addossata alle mura: se sfondano è il primo posto dove entrano.', risposte: [
          { testo: 'Prima lo portiamo al riparo.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Hai aiutato Berta a mettere al riparo il padre, prima di salire sulle mura.' }], vai: 'grazie' },
          { testo: 'Se le mura tengono, è già al riparo.', fa: [{ valore: { Parte: 1 } }, { diario: 'Hai lasciato Berta e sei corso alle mura.' }], vai: 'vai' }] },
        grazie: { testo: 'Dio te ne renda merito. Ora corri: le pietre sono tue.', risposte: [{ testo: 'Alle mura.', fa: [{ passo: 'mura' }] }] },
        vai: { testo: 'E allora falle tenere.', risposte: [{ testo: 'Alle mura.', fa: [{ passo: 'mura' }] }] }
      }
    }
  }
});
