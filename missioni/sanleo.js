/* Capitolo fra la rocca e il bronzo: la presa di San Leo, 1441.
   Raccontato da fonti tarde: Federico da Montefeltro, a diciannove anni, prende la rocca dei Malatesta facendo scalare la rupe [V: fonti di divulgazione, vedi docs/san-leo.md].
   INVENZIONE NARRATIVA [I]: Antonio fra quelli che salgono, il caporale Bindo, la via, la breccia, le guardie e la porta. */
(function () {
'use strict';
const antonio = { nome: 'Antonio di Agnolo', eta: 32, mestiere: 'contadino', aspetto: { tunica: '#6a6048', cappuccio: '#4a4a32', calze: '#453b2c', capelli: '#1e160e', barba: .9, testa: 'cappuccio', scala: .99, corporatura: 1.06 } };
const d = (passo, nodo, altri) => ({ inizi: [{ se: { passo }, nodo: 'a' }], nodi: { a: nodo, ...altri } });
const poi = [{ fine: true }, { salto: { anno: 1444, testo: 'Antonio è tornato ai suoi campi, e Caterina gli ha dato un figlio, Berardo. Ora Federico è signore di Gubbio, e Antonio ara sotto le pietre del teatro antico.', protagonista: antonio, luogo: 'solco', scarto: [0, -8], avviso: 'L’aratro si è fermato' } }];
Gioco.missione({
  id: 'sanleo', titolo: 'La presa di San Leo', tipo: 'principale', avvio: 'auto', anni: [1441, 1441], richiede: { conclusa: ['rocca'] },
  persone: {
    bindo_1441: { nome: 'Bindo', ruolo: 'caporale del conte', luogo: 'raduno_1441', se: { anni: [1441, 1441] }, aspetto: { tunica: '#2f4668', cappuccio: '#2a2a30', calze: '#2a2420', capelli: '#4a3a28', barba: 1, testa: 'cuffia', scala: 1.02, corporatura: 1.1 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Si parte col buio, e si parla poco.' } } } },
    caterina_1441: { nome: 'Caterina', ruolo: 'tua moglie', luogo: 'forno', se: { anni: [1441, 1441] }, aspetto: { tunica: '#6a3a3a', cappuccio: '#a8997a', barba: 0, veste: 'lunga', testa: 'velo', scala: .94, corporatura: .96 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il campo non si ara da solo.' } } } }
  },
  luoghi: { raduno_1441: { nome: 'lo spiazzo di Porta Castello', mon: 'p_castello', scarto: [10, -8] }, corde_1441: { nome: 'le corde del caporale', mon: 'p_castello', scarto: [22, -18] } },
  passi: [
    { id: 'bindo', testo: '1441. Un caporale del conte cerca chi sa arrampicarsi: parla con Bindo', meta: { persona: 'bindo_1441' } },
    { id: 'fagotto', testo: 'Scegli che cosa portare sulla rupe', meta: { luogo: 'corde_1441' },
      attivita: { tipo: 'composizione', oggetto: 'fagotto', invito: 'Prepara il fagotto', titolo: 'Il fagotto per la rupe', intro: 'Quello che prendi lo porti su con le braccia, al buio. Bindo guarda e non dice niente.', regola: 'Porta quello che serve per salire e per non farti sentire, senza superare il peso. Il conto si fa a punti.', portata: 48, almeno: 66, unita: 'punti',
        pezzi: [{ nome: 'La corda, quaranta braccia', peso: 24, vale: 30 }, { nome: 'Le scarpe di corda', peso: 4, vale: 14 }, { nome: 'Il pugnale', peso: 3, vale: 10 }, { nome: 'Il cappuccio scuro', peso: 3, vale: 8 }, { nome: 'Una manciata di sassi', peso: 5, vale: 8 }, { nome: 'La cotta di maglia', peso: 26, vale: 9 }, { nome: 'La borraccia', peso: 8, vale: 4 }, { nome: 'Lo scudo', peso: 14, vale: 3 }, { nome: 'La lanterna', peso: 6, vale: 1 }],
        parti: 'È pronto', bene: '«Leggero, scuro e zitto. Così va bene.»', male: '«Con quella roba addosso non passi la prima cengia.»' },
      vinta: [{ valore: { Nome: 1 } }, { passo: 'saluto' }], persa: [{ diario: 'Bindo ti ha rifatto il fagotto da capo, senza una parola.' }, { passo: 'saluto' }] },
    { id: 'saluto', testo: 'Saluta Caterina, al forno', meta: { persona: 'caterina_1441' } },
    { id: 'rupe', testo: 'San Leo, di notte. Sali la rupe', prova: 'sanleo', sotto: 'Che Federico abbia preso la rocca dalla rupe è raccontato. Antonio, la via, la breccia e le guardie sono inventati.',
      vinta: [{ valore: { Nome: 1 } }, { diario: '1441, San Leo. Sei salito dalla rupe e hai tolto la sbarra alla porta: gli altri sono entrati da lì.' }, ...poi],
      persa: [{ valore: { Sangue: 1 } }, { diario: '1441, San Leo. Non sei arrivato alla porta. L’ha aperta un altro, salito dietro di te.' }, ...poi] }
  ],
  dialoghi: {
    bindo_1441: d('bindo', { testo: 'Tu sei quello che va a prendere i falchi sulle rocce del monte. Federico, il figlio del conte, vuole San Leo, e la rocca non si prende da davanti. Ci serve gente che salga da dietro, di notte.', risposte: [
      { testo: 'Quanto è alta?', fa: [{ valore: { Sangue: 1 } }, { passo: 'fagotto' }] }, { testo: 'Quando è nato, l’acqua l’ho portata io.', se: { flag: 'nascita.acqua' }, vai: 'nato' }, { testo: 'E la paga?', fa: [{ valore: { Terra: 1 } }, { passo: 'fagotto' }] }] }, { nato: { testo: 'Allora sei in debito d’acqua, non di sangue. Ma glielo dirò, se torniamo tutti e due.', risposte: [{ testo: 'Vengo.', fa: [{ valore: { Sangue: 1 } }, { passo: 'fagotto' }] }] } }),
    caterina_1441: d('saluto', { testo: 'Un falco lo posso capire: si vende. Ma per la rocca di un altro? Fra pochi mesi saremo in tre.', risposte: [
      { testo: 'Per questo mi serve la paga.', fa: [{ valore: { Terra: 1 } }, { passo: 'rupe' }] }, { testo: 'Torno prima che nasca.', fa: [{ valore: { Sangue: 1 } }, { passo: 'rupe' }] }] })
  }
});
})();
