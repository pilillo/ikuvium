/* Capitolo 8, il bronzo. Certo è l'atto del 25 agosto 1456: il Comune compra le tavole da Paolo di Gregorio, che agisce anche per Presentina [D].
   Il ritrovamento del 1444 viene da uno studio del Cinquecento [V]; che a trovarle sia stato Antonio è INVENZIONE NARRATIVA [I]. */
(function () {
'use strict';
const berardo = { nome: 'Berardo di Antonio', eta: 18, mestiere: 'uomo d’arme', aspetto: { tunica: '#5a3a30', cappuccio: '#8a8a82', calze: '#3a3028', capelli: '#2a1c10', barba: .2, testa: 'cuffia', scala: 1.02, corporatura: 1.02 } };
const antonio = { aspetto: { tunica: '#6a6048', cappuccio: '#4a4a32', calze: '#453b2c', capelli: '#3a3028', barba: 1.3, testa: 'cappuccio', scala: .99, corporatura: 1.06 } };
const d = (inizi, nodi) => ({ inizi: inizi.map(([passo, nodo]) => ({ se: { passo }, nodo })), nodi });
const casa = { anni: [1444, 1456] };
const atto = [{ diario: '25 agosto 1456: il Comune compra le tavole da Paolo di Gregorio. Per due anni gli lascia il ricavo di una gabella su monti e pascoli. Il tuo nome nell’atto non c’è.' }];
const poi = [{ fine: true }, { salto: { anno: 1460, testo: 'Berardo, il figlio grande di Antonio, ha diciotto anni e non vuole zappare.', protagonista: berardo, luogo: 'forno', avviso: 'Filippo da Gubbio cerca uomini' } }];
Gioco.missione({
  id: 'bronzo', titolo: 'Il bronzo', tipo: 'principale', avvio: 'auto', anni: [1444, 1456], richiede: { conclusa: ['rocca'] },
  persone: {
    caterina: { nome: 'Caterina', ruolo: 'la moglie', luogo: 'solco', se: { anni: [1444, 1444] }, aspetto: { tunica: '#6a3a3a', cappuccio: '#a8997a', barba: 0, veste: 'lunga', testa: 'velo', scala: .94, corporatura: .93 }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'La terra non aspetta.' } } } },
    matteo: { nome: 'Fra Matteo', ruolo: 'frate', luogo: 'sfrancesco', se: { anni: [1444, 1444] }, aspetto: { tunica: '#54483a', cappuccio: '#463b2e', calze: '#3a2d20', barba: .4, veste: 'lunga', testa: 'tonsura' }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Pace e bene.' } } } },
    fonditore: { nome: 'Cecco', ruolo: 'fonditore', luogo: 'fonderia', se: { anni: [1444, 1444] }, aspetto: { tunica: '#4f4432', cappuccio: '#2e2a26', barba: 1.1, grembiule: '#4a3020', testa: 'cuffia' }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il bronzo si paga a peso.' } } } },
    paolo: { nome: 'Paolo di Gregorio', ruolo: 'forestiero', luogo: 'forno', se: { anni: [1444, 1444] }, aspetto: { tunica: '#3d5240', cappuccio: '#6a4a2a', barba: .8, testa: 'cappuccio' }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Vengo da Scheggia per affari.' } } } }
  },
  luoghi: { campagna: { nome: 'la campagna sotto le mura', mon: 'teatro', scarto: [-95, -40] }, lastre: { nome: 'il solco', mon: 'teatro', scarto: [-52, -22] }, carro_tavole: { nome: 'il carro', mon: 'teatro', scarto: [-46, 12] }, fonderia: { nome: 'la bottega del fonditore', mon: 'sgiovanni', scarto: [18, -12] }, consoli: { nome: 'il Palazzo dei Consoli', mon: 'consoli', raggio: 35 } },
  passi: [
    { id: 'solco', testo: 'Scava dove l’aratro si è fermato: parlane con Caterina', meta: { persona: 'caterina' } },
    { id: 'scavare', testo: 'Libera le lastre dal terreno', meta: { luogo: 'lastre' },
      attivita: { tipo: 'ritmo', oggetto: 'zappa', invito: 'Prendi la zappa', titolo: 'Scavare piano', intro: 'Il bronzo è sottile ai bordi: colpi misurati, o lo spacchi.', verbo: 'Zappa', colpi: 10, servono: 7, intervallo: 1, figura: [1, 1, .6, 1.4], bene: 'Le lastre escono intere.', male: 'La zappa ha picchiato dove non doveva.' },
      vinta: [{ flag: 'intatte' }, { passo: 'peso' }], persa: [{ diario: 'Scavando hai segnato l’orlo di una tavola.' }, { passo: 'peso' }] },
    { id: 'peso', testo: 'Quanto vale quel bronzo? Chiedi a Cecco, il fonditore', meta: { persona: 'fonditore' } },
    { id: 'caccia', testo: 'In casa c’è poco: cerca una lepre nella campagna', meta: { luogo: 'campagna' },
      attivita: { tipo: 'caccia', invito: 'Segui le tracce', titolo: 'La lepre', intro: 'Ci sono tracce fresche nel campo. La balestra è vecchia ma tira ancora. Più ti muovi in fretta, da più lontano ti sente.', da: 'campagna', preda: 'lepre', dardi: 5, bene: 'Stasera si mangia.', male: 'Stasera pane e basta.' },
      vinta: [{ valore: { Sangue: 1 } }, { passo: 'leggere' }], persa: [{ diario: 'Sei tornato a casa senza niente.' }, { passo: 'leggere' }] },
    { id: 'leggere', testo: 'Chi sa leggere quei segni? Fra Matteo, a San Francesco', meta: { persona: 'matteo' } },
    { id: 'carro', testo: 'Porta via le tavole senza farti notare', meta: { luogo: 'carro_tavole' },
      attivita: { tipo: 'composizione', oggetto: 'carro', invito: 'Carica il carro', titolo: 'Il carro', intro: 'Le sette tavole vanno al forno, sotto qualcosa che le copra. L’asino è vecchio.', regola: 'Tutte le tavole, e una copertura, senza superare la portata. Il conto del viaggio si fa a punti.', portata: 84, almeno: 75, unita: 'punti',
        pezzi: [{ nome: 'Le due tavole grandi', peso: 34, vale: 20 }, { nome: 'Le tre tavole medie', peso: 30, vale: 30 }, { nome: 'Le due tavole piccole', peso: 10, vale: 20 }, { nome: 'Un sacco di grano da vendere', peso: 25, vale: 3 }, { nome: 'Fascine per coprire', peso: 14, vale: 5 }, { nome: 'Paglia per coprire', peso: 8, vale: 5 }, { nome: 'La zappa e gli arnesi', peso: 12, vale: 2 }],
        parti: 'Parti', bene: 'Sotto la paglia non si vede niente.', male: 'Così non si arriva.' },
      vinta: [{ passo: 'scheggia' }], persa: [{ diario: 'Portando via le tavole ti hanno visto in mezza contrada.' }, { passo: 'scheggia' }] },
    { id: 'scheggia', testo: 'Al forno c’è uno di Scheggia, Paolo di Gregorio', meta: { persona: 'paolo' } },
    { id: 'atto', testo: '1456. Va’ al Palazzo dei Consoli', meta: { luogo: 'consoli' },
      attivita: { tipo: 'conti', oggetto: 'minuta', invito: 'Controlla la minuta', titolo: 'La minuta dell’atto', intro: 'Prima di firmare, il notaio lascia leggere la minuta. Qualcuno ha copiato in fretta.', nota: 'Le righe sono una ricostruzione: data, parti e gabella vengono dall’atto, il resto è di fantasia.',
        regola: 'Si firma il 25 agosto 1456. Il Comune compra le tavole di bronzo da Paolo di Gregorio, che agisce anche per Presentina. In cambio gli lascia per due anni il ricavo di una gabella su monti e pascoli.',
        righe: [['Il giorno 25 di agosto dell’anno 1456', 1], ['il Comune di Gubbio compra le tavole di bronzo', 1], ['da Cecco, fonditore', 0], ['che agisce anche a nome di Presentina', 1], ['e gli concede per vent’anni', 0], ['il ricavo di una gabella sul vino', 0], ['e le tavole restano al Comune', 1]],
        bene: 'La minuta è corretta e si firma.', male: 'Il notaio non aspetta: meglio rileggere con calma.' },
      vinta: [{ valore: { Nome: 1 } }, ...atto, { diario: 'Prima della firma hai fatto correggere la minuta.' }, ...poi], persa: [...atto, ...poi] }
  ],
  dialoghi: {
    caterina: d([['solco', 'a']], { a: { testo: 'Lastre di bronzo, fitte di segni. Le hai tirate fuori di notte: perché di notte?', risposte: [
      { testo: 'Perché c’è il debito, e questo è metallo.', fa: [{ passo: 'scavare' }] }, { testo: 'Perché non so di chi sono.', fa: [{ valore: { Nome: 1 } }, { passo: 'scavare' }] }] } }),
    fonditore: d([['peso', 'a']], { a: { testo: 'Buon bronzo. Me ne basta una per farti dimenticare il debito. Domattina è già una campanella.', risposte: [
      { testo: 'No. Prima voglio sapere che cosa dicono.', fa: [{ valore: { Nome: 1 } }, { diario: 'Non hai fuso nessuna tavola.' }, { passo: 'caccia' }] },
      { testo: 'Ci penso. Intanto le tengo nascoste.', fa: [{ valore: { Terra: 1 } }, { passo: 'caccia' }] }] } }),
    matteo: d([['leggere', 'a']], { a: { testo: 'Queste… mi paiono lettere etrusche. O forse no. Un notaio ci vede conti, un ebreo di passaggio ci ha visto altro. Ognuno legge la lingua che conosce.', risposte: [
      { testo: 'Allora nessuno ha ragione.', fa: [{ diario: 'Nessuno sa leggere le tavole.' }, { passo: 'carro' }] }] } }),
    paolo: d([['scheggia', 'a']], { a: { testo: 'Datele a me. Io e la signora Presentina sappiamo a chi offrirle, e a un forestiero non chiedono dove zappa.', risposte: [
      { testo: 'Prendetele: pagatemi il debito.', fa: [{ valore: { Terra: 1 } }, { diario: 'Hai affidato le tavole a Paolo per pagare il debito.' }, { passo: 'atto' }, { salto: { anno: 1456, testo: 'Dodici anni di trattative.', protagonista: antonio } }] },
      { testo: 'Prendetele, ma che restino intere.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai affidato le tavole a Paolo perché non finissero fuse.' }, { passo: 'atto' }, { salto: { anno: 1456, testo: 'Dodici anni di trattative.', protagonista: antonio } }] }] } })
  }
});
})();
