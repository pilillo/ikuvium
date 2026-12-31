/* Capitolo breve fra la rocca e San Leo: Petroia, 7 giugno 1422.
   Documentato [D]: Federico da Montefeltro nasce quel giorno nel castello di Petroia, figlio naturale del conte Guidantonio, signore di Urbino e di Gubbio.
   Chi fosse la madre è discusso: di solito si indica Elisabetta degli Accomandugi, e c'è chi lo crede nipote del conte. Qui non si sceglie.
   INVENZIONE NARRATIVA [I]: Agnolo e Antonio col carro, l'acqua, la levatrice e tutte le parole. */
(function () {
'use strict';
const antonio = { nome: 'Antonio di Agnolo', eta: 29, mestiere: 'contadino', aspetto: { tunica: '#6a6048', cappuccio: '#4a4a32', calze: '#453b2c', capelli: '#1e160e', barba: .6, testa: 'cappuccio', scala: .99, corporatura: 1.02 } };
const d = (passo, nodi) => ({ inizi: [{ se: { passo }, nodo: 'a' }], nodi });
const poi = [{ fine: true }, { salto: { anno: 1441, testo: 'Il bambino di Petroia ha diciannove anni e comanda uomini d’arme. Antonio ha perso il padre: ara il campo sotto le pietre del teatro antico e, quando la terra riposa, prende falchi sulle rocce del monte.', protagonista: antonio, luogo: 'solco', scarto: [0, -8], avviso: 'Un caporale cerca chi sa arrampicarsi' } }];
Gioco.missione({
  id: 'nascita', titolo: 'Un bambino a Petroia', tipo: 'principale', avvio: 'auto', anni: [1422, 1422], richiede: { conclusa: ['rocca'] },
  /* la porta è quella del modello in alta: il lato verso Gubbio */
  luoghi: { carro_1422: { nome: 'la strada davanti al castello', punto: [-934, -13257] }, fosso_1422: { nome: 'il fosso sotto Petroia', punto: [-914, -13255] }, uscio_1422: { nome: 'la porta del castello', punto: [-947.5, -13274.5], esatto: true } },
  persone: {
    agnolo: { nome: 'Agnolo', ruolo: 'tuo padre', luogo: 'carro_1422', se: { anni: [1422, 1422] }, aspetto: { tunica: '#5f5a3c', cappuccio: '#6a4a2a', calze: '#453b2c', capelli: '#3a2a18', barba: 1.1, testa: 'cappuccio', scala: 1, corporatura: 1.08 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'I buoi hanno mangiato. Noi dopo.' } } } },
    pace: { nome: 'Monna Pace', ruolo: 'levatrice', luogo: 'uscio_1422', se: { anni: [1422, 1422] }, aspetto: { tunica: '#5a4a4a', cappuccio: '#b8ab8c', barba: 0, veste: 'lunga', testa: 'velo', scala: .93, corporatura: 1, grembiule: '#b5a684', capelli: '#8a8278' },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Fuori dai piedi, piccolo. Qui c’è da fare.' } } } }
  },
  passi: [
    { id: 'carro', testo: '7 giugno 1422, castello di Petroia. Parla con tuo padre', meta: { persona: 'agnolo' } },
    { id: 'acqua', testo: 'Prendi l’acqua al fosso', meta: { luogo: 'fosso_1422' },
      attivita: { tipo: 'raccogli', cosa: 'acqua', invito: 'Prendi i secchi', titolo: 'Acqua per il castello', intro: 'Dentro scaldano l’acqua appena arriva, e ne chiedono altra. Hai dieci anni: due secchi per volta sono già tanti.', da: 'fosso_1422', a: 'uscio_1422', quanti: 4, carico: 2, raggio: 7, prendi: 'Riempi i secchi', porta: 'Porta l’acqua alla porta', bene: 'Dentro qualcuno grida, poi strilla una voce nuova.', male: 'I secchi pesano.' },
      vinta: [{ passo: 'uscio' }], persa: [{ diario: 'A Petroia i secchi li ha portati quasi tutti tuo padre.' }, { passo: 'uscio' }] },
    { id: 'uscio', testo: 'Monna Pace è sulla porta del castello', meta: { persona: 'pace' } }
  ],
  dialoghi: {
    agnolo: d('carro', { a: { testo: 'Il grano è scaricato, ma non ci lasciano andare. Lì dentro una donna partorisce, e mancano braccia. Va’ al fosso e porta acqua, Antonio. E non fare domande.', risposte: [
      { testo: 'Chi è la donna?', vai: 'chi' }, { testo: 'Vado.', fa: [{ passo: 'acqua' }] }] },
      chi: { testo: 'Appunto. Questa è una domanda.', risposte: [{ testo: 'Vado.', fa: [{ passo: 'acqua' }] }] } }),
    pace: d('uscio', { a: { testo: 'È un maschio, e ha una voce che lo sentono a Gubbio. Lo chiamano Federico. Il padre è il conte Guidantonio. La madre non è la contessa, e tu non mi hai sentito dirlo.', risposte: [
      { testo: 'Non ho sentito niente.', fa: [{ valore: { Parte: 1 } }, { flag: 'nascita.acqua' }, { diario: '7 giugno 1422: a Petroia è nato Federico, figlio del conte. Tu hai portato l’acqua, e hai taciuto.' }, ...poi] },
      { testo: 'Allora poteva nascere anche da noi.', fa: [{ valore: { Sangue: 1 } }, { flag: 'nascita.acqua' }, { diario: '7 giugno 1422: a Petroia è nato Federico, figlio del conte. Tu hai portato l’acqua. Monna Pace ha riso.' }, ...poi] }] } })
  }
});
})();
