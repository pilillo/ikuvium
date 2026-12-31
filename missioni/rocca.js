/* Capitolo 7. Rivolta del 1376, rivolta popolare del 22 aprile 1380 e ritorno del vescovo il 2 maggio, vescovo Gabriele Gabrielli, dedizione ad Antonio da Montefeltro (1384) da docs/story-bible.md [D];
   le fonti divergono sulla cronologia 1380-84. Cantiano non è ancora modellata: la guarnigione si racconta. Personaggi di fantasia [I]. */
(function () {
'use strict';
const antonio = { nome: 'Antonio di Agnolo', eta: 10, mestiere: 'figlio di contadini', aspetto: { tunica: '#7a6a48', cappuccio: '#4a4a32', calze: '#5a4c38', capelli: '#2a1e12', barba: 0, testa: 'cuffia', scala: .74, corporatura: 1 } };
const uomo = (eta, barba) => ({ eta, aspetto: { tunica: '#5a5f52', cappuccio: '#6d2a1f', calze: '#3f382c', capelli: '#3a2a18', barba, testa: 'capo', scala: 1.01, corporatura: 1.08 } });
const d = (inizi, nodi) => ({ inizi: inizi.map(([passo, nodo]) => ({ se: { passo }, nodo })), nodi });
const casa = { anni: [1376, 1384] };
const aprile = { salto: { anno: 1380, testo: 'Quattro inverni di guarnigione. È aprile, il vescovo è a Rimini, e in città nessuno abbassa più la voce.', protagonista: uomo(28, 1) } };
/* che cosa si trova dopo il 2 maggio: la città è tornata al vescovo comunque [D] */
const dopo = testo => [{ passo: 'padrone' }, { salto: { anno: 1381, titolo: 'Un anno dopo', testo: 'Il governo del popolo è durato dieci giorni. ' + testo + ' È passato un anno.', protagonista: uomo(29, 1) } }];
const fine = [{ fine: true }, { salto: { anno: 1422, testo: 'La città è dei Montefeltro da quasi quarant’anni. Agnolo, figlio di Baldo, porta il grano fino al castello di Petroia. Quest’anno sul carro c’è anche Antonio, che ha dieci anni.', protagonista: antonio, luogo: 'carro_1422', scarto: [4, 9], avviso: 'Al castello c’è agitazione' } }];
Gioco.missione({
  id: 'rocca', titolo: 'La rocca sulla Flaminia', tipo: 'principale', avvio: 'auto', anni: [1376, 1384], richiede: { conclusa: ['peste'] },
  luoghi: { paglioni: { nome: 'il campo dei paglioni', mon: 'teatro', scarto: [-45, 35] }, portac: { nome: 'Porta Castello', mon: 'p_castello' }, solco: { nome: 'il campo presso il teatro', mon: 'teatro', scarto: [-48, -8] }, sassaia: { nome: 'la sassaia', mon: 'sfrancesco', scarto: [-26, 8] }, carri: { nome: 'il carro della rocca', mon: 'sfrancesco', scarto: [22, -20] }, posta: { nome: 'la via del forno', mon: 'piazza', scarto: [30, -24] } },
  persone: {
    berardo: { nome: 'Berardo', ruolo: 'castellano', luogo: 'sfrancesco', se: { anni: [1376, 1381] }, aspetto: { tunica: '#3d4652', cappuccio: '#2e2a26', barba: 1.4, capelli: '#6e655a', testa: 'capo' }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il turno è turno.' } } } },
    vanna: { nome: 'Vanna', ruolo: 'vivandiera', luogo: 'forno', se: { anni: [1376, 1384] }, aspetto: { tunica: '#7a5a3a', cappuccio: '#8d7f63', barba: 0, veste: 'lunga', testa: 'velo', scala: .95, corporatura: .95 }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Pane duro e vino fatto con l’acqua: scegliete.' } } } },
    cola: { nome: 'Cola di Pergola', ruolo: 'prigioniero', luogo: 'portac', se: { anni: [1376, 1381] }, aspetto: { tunica: '#6a5a4a', cappuccio: '#4a3b2c', barba: 1, testa: 'cuffia' }, dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Non ho niente da dirvi.' } } } }
  },
  vecchi: { soccorso: 'turni' }, /* chi aveva salvato al soccorso tolto riprende dal passo dopo */
  passi: [
    { id: 'rivolta', testo: '1376. La città si solleva: presentati a Berardo, a San Francesco', meta: { persona: 'berardo' } },
    { id: 'pietre', testo: 'Carica le pietre per la rocca', meta: { luogo: 'sassaia' },
      attivita: { tipo: 'raccogli', cosa: 'pietra', carro: true, invito: 'Carica le pietre', titolo: 'Pietre per la rocca', intro: 'Il carro parte per la Flaminia. Berardo vuole pietre da lancio: due per volta.', da: 'sassaia', a: 'carri', quanti: 8, carico: 2, raggio: 11, tempo: 105, porta: 'Portale al carro', bene: 'Il carro è carico.', male: 'Il carro parte mezzo vuoto se non ti muovi.' },
      vinta: [{ valore: { Parte: 1 } }, { passo: 'turni' }], persa: [{ diario: 'Il primo carro per la rocca è partito mezzo vuoto, per colpa tua.' }, { passo: 'turni' }] },
    { id: 'turni', testo: 'Ritira la razione da Vanna, al forno', meta: { persona: 'vanna' } },
    { id: 'balestra', testo: 'Al turno di guardia: prova la balestra, fuori le mura', meta: { luogo: 'paglioni' },
      attivita: { tipo: 'tiro', oggetto: 'balestra', invito: 'Prendi la balestra', titolo: 'La balestra', intro: 'Paglioni piantati nel campo, alcuni si muovono sulla corda. Chi sta alla rocca deve saperci fare. Il dardo cala: da lontano mira un poco alto.', da: 'paglioni', dardi: 8, servono: 3, bene: 'La mano ora è ferma.', male: 'I dardi sono nell’erba.' },
      vinta: [{ valore: { Nome: 1 } }, { passo: 'parte' }], persa: [{ diario: 'Con la balestra sei rimasto il peggiore del turno.' }, { passo: 'parte' }] },
    { id: 'parte', testo: 'Suonano a martello: corri da Berardo', meta: { persona: 'berardo' } },
    { id: 'via_popolo', testo: '22 aprile 1380. Con il popolo, su per via dei Consoli', prova: 'rivolta', parte: 'popolo', sotto: '22 aprile 1380. Il popolo sale da San Martino verso il palazzo. Tu sei con loro, e dall’altra parte della barricata ci sono i tuoi compagni di turno.',
      vinta: [{ valore: { Sangue: 1 } }, { diario: '22 aprile 1380: sei salito al palazzo con il popolo, contro la tua guarnigione.' }, { passo: 'maggio_popolo' }],
      persa: [{ flag: 'caduto' }, { valore: { Sangue: 1 } }, { diario: '22 aprile 1380: sei caduto in via dei Consoli, dalla parte del popolo. Ti ha curato Vanna.' }, { passo: 'maggio_popolo' }] },
    { id: 'maggio_popolo', testo: '2 maggio 1380. Porta i tuoi nel vicolo, prima dei cavalieri', prova: 'rivolta', giornata: 'maggio', parte: 'popolo', sotto: '2 maggio 1380. Per dieci giorni il palazzo è stato del popolo. Stamattina il vescovo è rientrato con i cavalieri tedeschi del signore di Rimini, e i tuoi sono rimasti nascosti lungo via dei Consoli.',
      conti: c => [{ diario: `2 maggio 1380: è tornato il vescovo. ${c.salvi ? `Hai portato in salvo ${c.salvi === 1 ? 'uno' : c.salvi} dei tuoi sei, giù per il vicolo.` : 'Dei tuoi sei non hai salvato nessuno.'}` }, ...c.salvi >= 4 ? [{ flag: 'salvati' }] : []],
      vinta: dopo('Tu ne sei uscito per i vicoli, e per l’estate sei rimasto al podere.'), persa: [{ flag: 'caduto' }, ...dopo('Quel giorno non ne sei uscito sulle tue gambe, e per l’estate sei rimasto al podere.')] },
    { id: 'via_vescovo', testo: '22 aprile 1380. Tieni via dei Consoli con la guarnigione', prova: 'rivolta', parte: 'vescovo', sotto: '22 aprile 1380. Il popolo sale da San Martino. Berardo ha fatto sbarrare via dei Consoli, e dall’altra parte della barricata c’è gente che conosci.',
      vinta: [{ valore: { Nome: 1 } }, { diario: '22 aprile 1380: hai tenuto la via con la guarnigione, finché si è potuto. Il palazzo è caduto lo stesso.' }, { passo: 'maggio_vescovo' }],
      persa: [{ flag: 'caduto' }, { valore: { Nome: 1 } }, { diario: '22 aprile 1380: la via è caduta e tu con lei. Ti ha curato Vanna, che stava dall’altra parte.' }, { passo: 'maggio_vescovo' }] },
    { id: 'maggio_vescovo', testo: '2 maggio 1380. Ferma i mercenari alle porte delle case', prova: 'rivolta', giornata: 'maggio', parte: 'vescovo', sotto: '2 maggio 1380. Il vescovo è rientrato con i cavalieri tedeschi del signore di Rimini, e tu con loro. La città non si difende più. I mercenari però hanno cominciato dalle porte delle case.',
      conti: c => [{ diario: `2 maggio 1380: sei rientrato con il vescovo. ${c.case ? `Dai mercenari hai salvato ${c.case === 1 ? 'una casa' : c.case + ' case'} su quattro.` : 'I mercenari hanno sfondato tutte le porte, e non li hai fermati.'}` }, ...c.case >= 2 ? [{ flag: 'case' }] : []],
      vinta: dopo('Il vescovo ha ripreso il palazzo, e tu il tuo turno.'), persa: [{ flag: 'caduto' }, ...dopo('Il vescovo ha ripreso il palazzo. A te sono serviti due mesi per rimetterti in piedi.')] },
    { id: 'padrone', testo: '1381. Senti da Berardo chi comanda adesso', meta: { persona: 'berardo' } },
    { id: 'ascolto', testo: 'Un messo di Berardo lascia il forno: senti che cosa dice', meta: { luogo: 'posta' },
      attivita: { tipo: 'seguire', invito: 'Vagli dietro', titolo: 'Che cosa si dice', intro: 'Il messo parla da solo per tenere a mente l’ambasciata. Stagli dietro senza farti vedere: quando si ferma, fermati anche tu, ma non troppo vicino.', via: 'Seguilo', da: 'posta', lungo: 100, min: 12, max: 34,
        chi: { tunica: '#3d4652', cappuccio: '#2e2a26', barba: .5, testa: 'cappuccio' },
        battute: ['A Porta Castello c’è uno di Pergola, preso ieri.', 'Se nessuno lo reclama, lo scambiano.', 'Porta al collo mezza moneta, e non la molla.'], bene: 'Hai sentito tutto. Ora va’ a vedere il prigioniero.', male: 'Un soldato che spia il suo capitano deve andare più cauto.' },
      vinta: [{ flag: 'sentito' }, { passo: 'prigione' }], persa: [{ diario: 'Del prigioniero non hai saputo nulla prima di vederlo.' }, { passo: 'prigione' }] },
    { id: 'prigione', testo: 'Il prigioniero è a Porta Castello', meta: { persona: 'cola' } },
    { id: 'porte', testo: '1384. Tre strade: decidi, parlando con Vanna', meta: { persona: 'vanna' } }
  ],
  dialoghi: {
    berardo: { inizi: [{ se: { passo: 'rivolta' }, nodo: 'a' }, { se: { passo: 'parte' }, nodo: 'r' }, { se: { passo: 'padrone', flag: 'popolo' }, nodo: 'pp' }, { se: { passo: 'padrone' }, nodo: 'p' }], nodi: {
      r: { testo: 'Il popolo è in strada, e il vescovo è lontano. Ho fatto sbarrare via dei Consoli: di lì al palazzo non si passa. Prendi il tuo posto.', risposte: [
        { testo: 'Ci sono. Ho dato la parola.', fa: [{ flag: 'vescovo' }, { passo: 'via_vescovo' }] },
        { testo: 'Di là c’è la mia gente. Vado con loro.', vai: 'rv' }] },
      rv: { testo: 'Allora passa adesso, prima che ti veda qualcun altro. Alla barricata non ti conosco.', risposte: [{ testo: 'Nemmeno io.', fa: [{ flag: 'popolo' }, { passo: 'via_popolo' }] }, { testo: 'No. Resto al mio posto.', fa: [{ flag: 'vescovo' }, { passo: 'via_vescovo' }] }] },
      pp: { testo: 'Ti ho visto, l’anno scorso, dall’altra parte delle botti. Ti riprendo perché mi mancano braccia: mezza paga, e il turno di notte. Il vescovo comanda di nuovo, e noi mangiamo il suo pane. Ho un prigioniero, a Porta Castello. Guardalo tu.', risposte: [{ testo: 'Mezza paga va bene.', fa: [{ diario: 'Berardo ti ha ripreso a mezza paga.' }, { passo: 'ascolto' }] }, { testo: 'Lo rifarei.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai detto a Berardo che lo rifaresti. Ti ha ripreso lo stesso.' }, { passo: 'ascolto' }] }] },
      a: { testo: 'I Gabrielli guidano la sollevazione contro i legati del papa. A me serve gente per la rocca sulla Flaminia. Paga poca, ma c’è.', risposte: [{ testo: 'Ci sto.', fa: [{ diario: 'Sei entrato nella guarnigione dei Gabrielli.' }, { passo: 'pietre' }] }] },
      p: { testo: 'Il vescovo Gabriele ha consegnato Gubbio all’uomo del papa. L’anno scorso hai tenuto la via con me, e lui se lo ricorda: è rientrato, e noi mangiamo il suo pane. Mezza città non ci saluta più. Ho un prigioniero per te, a Porta Castello.', risposte: [{ testo: 'Lo guardo io.', fa: [{ passo: 'ascolto' }] }] } } },
    vanna: { inizi: [{ se: { passo: 'turni' }, nodo: 'a' }, { se: { passo: 'porte', flag: 'salvati' }, nodo: 'fs' }, { se: { passo: 'porte', flag: 'case' }, nodo: 'fk' }, { se: { passo: 'porte', flag: 'caduto' }, nodo: 'fc' }, { se: { passo: 'porte', flag: 'popolo' }, nodo: 'fp' }, { se: { passo: 'porte' }, nodo: 'f' }], nodi: {
      fs: { testo: 'Uno di quelli che portasti giù per il vicolo viene ogni mattina a prendere il pane. Ne paga due: uno è per te.', risposte: [{ testo: 'Allora gliene devo parecchi.', vai: 'f' }] },
      fk: { testo: 'Dietro una di quelle porte, il giorno dei tedeschi, c’era mia sorella. Stavi con il vescovo, e non mi è mai piaciuto. Ma il pane te lo do buono.', risposte: [{ testo: 'Mi basta.', vai: 'f' }] },
      fc: { testo: 'La cicatrice tira ancora? Quel giorno, nel retro del forno, ne avevo tre per parte, e non ho chiesto a nessuno da dove veniva.', risposte: [{ testo: 'Me lo ricordo.', vai: 'f' }] },
      fp: { testo: 'Quattro anni fa salivi al palazzo con noi. È durata dieci giorni, ma chi c’era si saluta ancora per strada.', risposte: [{ testo: 'Dieci giorni buoni.', vai: 'f' }] },
      a: { testo: 'Turni, pedaggi, fame. C’è un mercante che passerebbe senza pagare e vi lascerebbe mezzo sacco di farina.', risposte: [
        { testo: 'Paghi il pedaggio come tutti.', fa: [{ valore: { Nome: 1 } }, { diario: 'Sulla Flaminia hai fatto pagare anche chi offriva farina.' }, { passo: 'balestra' }, aprile] },
        { testo: 'La farina serve. Passi.', fa: [{ valore: { Terra: 1 } }, { diario: 'La farina del mercante è arrivata al podere.' }, { passo: 'balestra' }, aprile] }] },
      f: { testo: 'L’anno scorso il popolo ha cacciato il vescovo: gli hanno lasciato Cantiano, e in autunno è morto. Ora suo fratello Francesco tiene Gubbio bloccata, e lì dentro si fa la fame. Il Consiglio vuole darsi ad Antonio da Montefeltro. Tu dove stai?', risposte: [
        { testo: 'Lascio Francesco e passo con la città.', fa: [{ valore: { Parte: 1 } }, { diario: '1384. Hai lasciato i Gabrielli per la tua città. Il Consiglio ha dato Gubbio ad Antonio da Montefeltro.' }, ...fine] },
        { testo: 'Torno a casa disarmato.', fa: [{ valore: { Sangue: 1 } }, { diario: '1384. Hai lasciato le armi e sei tornato dai tuoi.' }, ...fine] },
        { testo: 'Resto con chi mi ha dato il pane.', fa: [{ valore: { Nome: 1 } }, { diario: '1384. Sei rimasto a Cantiano con i Gabrielli.' }, ...fine] }] } } },
    cola: { inizi: [{ se: { passo: 'prigione', flag: 'popolo' }, nodo: 'pop' }, { se: { passo: 'prigione' }, nodo: 'a' }], nodi: {
      pop: { testo: 'Tu sei quello che ad aprile stava con il popolo. Le guardie ne ridono, io no. Con te parlo.', risposte: [{ testo: 'Parla, allora.', vai: 'a' }] },
      a: { testo: 'Mio nonno diceva che al podere di Gubbio c’è l’altra metà di questa moneta. Un Benvenuto partì per fondare Pergola.', risposte: [
        { testo: 'Eccola. Vattene stanotte.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Le due metà della moneta combaciavano. Hai liberato Cola.' }, { passo: 'porte' }, { salto: { anno: 1384, testo: 'Tre anni dopo la città deve scegliere un padrone.', protagonista: uomo(32, 1.2) } }] },
        { testo: 'Ti scambieranno con uno dei nostri.', fa: [{ valore: { Parte: 1 } }, { diario: 'Cola è stato scambiato. Della moneta non hai parlato con nessuno.' }, { passo: 'porte' }, { salto: { anno: 1384, testo: 'Tre anni dopo la città deve scegliere un padrone.', protagonista: uomo(32, 1.2) } }] }] } } }
  }
});
})();
