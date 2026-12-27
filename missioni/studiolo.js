/* Capitolo 9, lo Studiolo e il finale con i Ceri (gioco/ceri.js). Palazzo Ducale, tarsie della bottega di Giuliano da Maiano e arconi del 1480-83 da docs/story-bible.md [D];
   personaggi di fantasia, incontro col duca, corsa alla porta e forma dei Ceri del 1482 INVENZIONE NARRATIVA [I]. */
(function () {
'use strict';
const uomo = (eta, mestiere, barba) => ({ eta, mestiere, aspetto: { tunica: '#46618a', cappuccio: '#b08a3a', calze: '#54483a', capelli: '#1e160e', barba, testa: 'cuffia', grembiule: '#6b4a2a', scala: 1.01, corporatura: 1 } });
const d = (inizi, nodi) => ({ inizi: inizi.map(([passo, nodo]) => ({ se: { passo }, nodo })), nodi });
const casa = { anni: [1470, 1482] };
const aBottega = [{ passo: 'vecchio' }, { salto: { anno: 1476, testo: 'Al secondo rifiuto Nanni non se n’è andato. Federico ha ottenuto di trasformare il vecchio palazzo del Comune.', protagonista: uomo(20, 'scalpellino', 0), luogo: 'corte', scarto: [0, -5] } }];
const aFirenze = [{ passo: 'sigla' }, { salto: { anno: 1480, testo: 'Le tarsie prendono forma. A Gubbio si cominciano gli arconi che reggeranno la piazza.', protagonista: uomo(24, 'intarsiatore', .4), luogo: 'corte', scarto: [0, -5] } }];
const tappa = (id, testo, luogo, poi) => ({ id, testo, meta: { luogo }, arrivo: { luogo, fa: poi } });
Gioco.missione({
  id: 'studiolo', titolo: 'Lo Studiolo', tipo: 'principale', vecchi: { c2: 'c1', c3: 'c1', c4: 'c1', c5: 'c1', c6: 'c1' }, avvio: 'auto', anni: [1470, 1482], richiede: { conclusa: ['bronzo'] },
  persone: {
    piero: { nome: 'Mastro Piero', ruolo: 'maestro scalpellino', luogo: 'corte', se: { anni: [1470, 1476] }, aspetto: { tunica: '#4a4a52', cappuccio: '#5a2a22', barba: 1.2, capelli: '#8a8278', grembiule: '#5a4030', testa: 'cuffia' }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Guarda e taci.' } } } },
    lisabetta: { nome: 'Lisabetta', ruolo: 'disegnatrice', luogo: 'bottega', se: { anni: [1470, 1476] }, aspetto: { tunica: '#4a5a6a', cappuccio: '#a8997a', barba: 0, veste: 'lunga', testa: 'velo', scala: .93, corporatura: .92 }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il disegno è mio, la firma no.' } } } },
    duca: { nome: 'Federico da Montefeltro', ruolo: 'il duca', luogo: 'studio', se: { anni: [1476, 1481] }, aspetto: { tunica: '#8a2a22', cappuccio: '#6a1a18', calze: '#3a2d28', barba: 0, veste: 'lunga', testa: 'cuffia', corporatura: 1.12 }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Lavorate.' } } } }
  },
  luoghi: {
    macerie: { nome: 'le macerie del vecchio palazzo', mon: 'ducale', scarto: [22, -18] }, mucchio: { nome: 'il riparo delle pietre', mon: 'ducale', scarto: [-22, -34] },
    studio: { nome: 'la corte del Palazzo Ducale', punto: [106.9, 110.2], esatto: true, raggio: 40 }, // in mezzo alla corte, dove si entra dal lato verso il Duomo
    corte: { nome: 'il cantiere del Palazzo Ducale', mon: 'ducale', scarto: [0, -20] }, bottega: { nome: 'la bottega del legno', mon: 'sfrancesco', scarto: [20, 10] },
    terrazza: { nome: 'la terrazza', mon: 'piazza', raggio: 30 },
    portaalta: { nome: 'Porta Sant’Ubaldo', mon: 'p_ubaldo', raggio: 30 }
  },
  passi: [
    { id: 'mazzuolo', testo: 'Chiedi lavoro a Mastro Piero', meta: { persona: 'piero' } },
    { id: 'sgrossa', testo: 'Fa’ vedere a Piero come batti', meta: { luogo: 'corte' },
      attivita: { tipo: 'ritmo', oggetto: 'mazzuolo', invito: 'Prendi il mazzuolo', titolo: 'La prova del mazzuolo', intro: 'Piero non parla. Ascolta: il mazzuolo deve cadere sempre nello stesso modo.', verbo: 'Batti', colpi: 12, servono: 9, intervallo: .85, figura: [1, 1, 1, .6, .6, 1.3], bene: '«Domani vieni presto.»', male: '«Ancora. Il polso, non il braccio.»' },
      vinta: [{ valore: { Nome: 1 } }, ...aBottega], persa: [{ diario: 'Piero ti ha preso lo stesso, più per insistenza tua che per il polso.' }, ...aBottega] },
    { id: 'vecchio', testo: '1476. Si smonta il vecchio palazzo del Comune: torna da Piero', meta: { persona: 'piero' } },
    { id: 'pietre', testo: 'Sgombra le pietre dal cantiere', meta: { luogo: 'macerie' },
      attivita: { tipo: 'raccogli', cosa: 'pietra', invito: 'Comincia a sgombrare', titolo: 'Le pietre del vecchio palazzo', intro: 'Via tutto prima che arrivino i carri: una per braccio.', da: 'macerie', a: 'mucchio', quanti: 8, carico: 2, raggio: 10, tempo: 105,
        varianti: [{ se: { flag: 'salvate' }, titolo: 'Le pietre scolpite', intro: 'Hai detto che le salvi: portale al riparo prima che i carri le prendano per calcinacci.', bene: 'Le pietre scolpite sono al riparo.' }], bene: 'Il cantiere è sgombro.', male: 'I carri arrivano e la roba è ancora lì.' },
      vinta: [{ passo: 'tarsia' }], persa: [{ diario: 'Molte pietre del vecchio palazzo sono finite con i calcinacci.' }, { passo: 'tarsia' }] },
    { id: 'tarsia', testo: 'Lisabetta disegna le ombre di legno', meta: { persona: 'lisabetta' } },
    { id: 'ombre', testo: 'Prova la composizione sul banco di Lisabetta', meta: { luogo: 'bottega' },
      attivita: { tipo: 'composizione', modo: 'tarsia', oggetto: 'tarsia', invito: 'Componi la tarsia', titolo: 'Ombre di legno', intro: 'Una brocca. Lisabetta ha fatto il modello: tocca a te rifarlo coi legni. Sono contati, chi spreca il noce sulla luce resta senza per l’ombra.', bene: 'Da tre passi la brocca pare vera.', male: 'La brocca sembra piatta.' },
      vinta: [{ valore: { Nome: 1 } }, ...aFirenze], persa: [{ diario: 'Le ombre le ha rifatte Lisabetta, senza dire niente.' }, ...aFirenze] },
    tappa('sigla', '1480. Alla terrazza si aprono i nuovi arconi', 'terrazza', [{ diario: 'Sotto l’intonaco hai trovato una sigla: la stessa incisa sul mazzuolo di famiglia. L’ha lasciata Tino, il bisnonno di tuo padre.' }, { passo: 'domanda' }]),
    { id: 'domanda', testo: 'Il duca vuole vedere chi ha trovato la sigla', meta: { persona: 'duca' } },
    { id: 'c1', testo: '15 maggio 1482. Corri dal Palazzo Ducale a Porta Sant’Ubaldo', meta: { luogo: 'studio' },
      attivita: { tipo: 'corsa', invito: 'Parti di corsa', titolo: 'Alla porta', intro: 'I Ceri stanno per passare. Devi essere a Porta Sant’Ubaldo prima di loro: Maiusc per correre.', via: 'Via', tempo: 45,
        tappe: [{ luogo: 'portaalta', nome: 'Porta Sant’Ubaldo' }], bene: 'Sei alla porta, in tempo.', male: 'I Ceri non aspettano.' },
      vinta: [{ valore: { Sangue: 1 } }, { diario: 'Sei arrivato alla porta in tempo per i Ceri.' }, { passo: 'ceri' }], persa: [{ diario: 'Alla porta sei arrivato con il fiato rotto, mentre i Ceri passavano.' }, { passo: 'ceri' }] },
    { id: 'ceri', testo: 'Guarda i Ceri salire al monte', meta: { luogo: 'portaalta' }, prova: 'ceri',
      sotto: 'Alla porta arrivano i Ceri delle arti. Da qui in poi si sta a guardare.',
      vinta: [{ fine: true }] }
  ],
  dialoghi: {
    piero: d([['mazzuolo', 'a'], ['vecchio', 'v']], {
      a: { testo: 'No. Torna quando sai tenere un mazzuolo.', risposte: [{ testo: 'Ho quello di famiglia. Guardate.', fa: [{ passo: 'sgrossa' }] }] },
      v: { testo: 'Giù quei muri. Lì il popolo teneva consiglio, e in città c’è chi non perdona. Tu che fai?', risposte: [
        { testo: 'Il lavoro è lavoro.', fa: [{ valore: { Parte: 1 } }, { diario: 'Hai smontato le sale del consiglio per il palazzo del duca.' }, { passo: 'pietre' }] },
        { testo: 'Salvo almeno le pietre scolpite.', fa: [{ valore: { Nome: 1 } }, { flag: 'salvate' }, { diario: 'Hai deciso di mettere da parte le pietre scolpite.' }, { passo: 'pietre' }] }] } }),
    lisabetta: d([['tarsia', 'a']], {
      a: { testo: 'Lo studiolo lo lavorano a Firenze, nella bottega dei Maiano, e lo montano qui. Per fare un’ombra su una mensola che legno metti?', risposte: [
        { testo: 'Noce, scuro, accanto al chiaro del fusaggine.', fa: [{ valore: { Nome: 1 } }], vai: 'brava' }, { testo: 'Lo stesso legno, tinto di nero.', vai: 'no' }] },
      no: { testo: 'La tinta se ne va, il legno resta. Pensaci ancora.' },
      brava: { testo: 'Ecco. Tu vai a Firenze, io resto: il mio disegno viaggia senza il mio nome.', risposte: [{ testo: 'Lo dirò che è tuo.', fa: [{ diario: 'Hai promesso a Lisabetta di portare il suo disegno a Firenze.' }, { passo: 'ombre' }] }] } }),
    duca: d([['domanda', 'a']], {
      a: { testo: 'Una sigla nel muro, mi dicono. E tu da dove vieni?', risposte: [
        { testo: 'Dalla piana. Un mio avo corse fino a Petroia e arrivò tardi.', fa: [{ valore: { Nome: 1 } }], vai: 'petroia' }, { testo: 'Da qui, signore. Da sempre.', fa: [{ valore: { Sangue: 1 } }], vai: 'petroia' }] },
      petroia: { testo: 'A Petroia sono nato. Si arriva tardi in tanti posti: conta chi ci torna. Sali al monte per la festa?', risposte: [{ testo: 'Di corsa, signore.', fa: [{ diario: 'Hai parlato con il duca nella corte del palazzo.' }, { passo: 'c1' }, { salto: { anno: 1482, testo: 'Vigilia di Sant’Ubaldo. Oggi i Ceri salgono al monte: corri alla porta.', protagonista: uomo(26, 'intarsiatore', .5), luogo: 'studio' } }] }] } })
  }
});
})();
