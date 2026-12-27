/* Missione principale, capitolo 2: il lupo (1206–1220). La famiglia, Nuta, ser Guelfo e tutte le parole sono INVENZIONE NARRATIVA [I].
   L'arrivo di Francesco d'Assisi, l'accoglienza degli Spadalonga, il servizio ai lebbrosi e il lupo sono TRADIZIONE [T] (il lupo viene dai Fioretti);
   la guerra del 1216–17 e la perdita dei castelli sono documentate [D]. L'assalto a Biscina è INVENZIONE [I] (testi e fonti in gioco/biscina.js).
   Dove fosse il lebbrosario non è noto.
   REGOLA DEL LUPO: nessun dialogo, voce di diario o obiettivo dice che cosa fosse. */
Gioco.missione({
  id: 'lupo', titolo: 'Il lupo', tipo: 'principale', avvio: 'auto', anni: [1206, 1220], richiede: { conclusa: ['undici'] },
  luoghi: {
    aia: { nome: 'il podere di famiglia', mon: 'podere', scarto: [10, -12] },
    fosso_neve: { nome: 'il fosso sulla strada di Valfabbrica', punto: [-700, -300] },
    fondaco: { nome: 'il fondaco degli Spadalonga', mon: 'sfrancesco', scarto: [0, -30] },
    lebbrosi: { nome: 'il lebbrosario', punto: [-520, -420] },
    /* dove finisce una via di quegli anni: di lì parte il pedinamento */
    nuta: { nome: 'la casa di Nuta', punto: [-48.8, -134.4], esatto: true },
    /* dove si aspetta per cominciare a seguire: a una dozzina di metri, o ci si trova addosso all’uomo */
    nuta_dietro: { nome: 'dietro la casa di Nuta', punto: [-58.7, -141.3], esatto: true },
    margine: { nome: 'il margine del bosco', punto: [-760, -420] },
    campo_covoni: { nome: 'il campo mietuto', mon: 'podere', scarto: [26, -20] },
    riparo: { nome: 'la capanna del grano', mon: 'podere', scarto: [-14, -10] },
    pozzo_lebbrosi: { nome: 'il fosso dell’acqua', punto: [-495, -400] }
  },
  persone: {
    ubaldo_g: { nome: 'Ubaldo di Giovanni', ruolo: 'tuo padre', luogo: 'aia', se: { anni: [1206, 1216] }, aspetto: { tunica: '#5b4c34', cappuccio: '#3f3a28', calze: '#3a3228', capelli: '#3a2c1c', barba: 1.4, testa: 'capo', corporatura: 1.05 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'La terra è dell’abbazia, la fatica è nostra. Vai, che fa buio presto.' } } } },
    forestiero: { nome: 'il forestiero', ruolo: 'uomo bastonato', luogo: 'fosso_neve', se: { anni: [1206, 1206] }, aspetto: { tunica: '#8a8172', cappuccio: '#6e665a', calze: '#5a5248', capelli: '#2b2118', barba: .7, testa: 'capo', corporatura: .86, scala: .95 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Il freddo passa. Andate in pace.' } } } },
    francesco: { nome: 'Francesco', ruolo: 'il forestiero di Assisi', luogo: 'fondaco', se: { anni: [1207, 1207] }, aspetto: { tunica: '#6a5438', cappuccio: '#5a4630', calze: '#5a4a38', capelli: '#2b2118', barba: .8, veste: 'lunga', testa: 'cappuccio', corporatura: .86, scala: .95 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Pace a voi.' } } } },
    agnese: { nome: 'Agnese', ruolo: 'tua sorella', luogo: 'lebbrosi', se: { anni: [1207, 1217] }, aspetto: { tunica: '#7d6f62', cappuccio: '#a59a86', barba: 0, veste: 'lunga', testa: 'velo', scala: .9, corporatura: .86 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Non state sulla porta per me. A casa hanno bisogno.' } } } },
    nuta_v: { nome: 'Nuta', ruolo: 'vedova', luogo: 'nuta', se: { anni: [1220, 1220] }, aspetto: { tunica: '#4a4248', cappuccio: '#57504a', barba: 0, veste: 'lunga', testa: 'velo', scala: .91, corporatura: .95 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Io la sera chiudo. Fate altrettanto.' } } } },
    francesco_bosco: { nome: 'Francesco', ruolo: 'frate', luogo: 'margine', se: { anni: [1220, 1220] }, aspetto: { tunica: '#6a5438', cappuccio: '#5a4630', calze: '#5a4a38', capelli: '#2b2118', barba: .9, veste: 'lunga', testa: 'cappuccio', corporatura: .84, scala: .95 },
      dialogo: { inizi: [{ nodo: 'a' }], nodi: { a: { testo: 'Pace a voi.' } } } }
  },
  passi: [
    { id: 'padre', neve: true, testo: 'Parla con tuo padre, al podere', meta: { persona: 'ubaldo_g' } },
    { id: 'covoni', neve: true, testo: 'Metti al coperto i covoni', meta: { luogo: 'campo_covoni' }, vinta: [{ passo: 'neve' }],
      attivita: { tipo: 'raccogli', cosa: 'covone', campo: true, invito: 'Raccogli i covoni', titolo: 'Il grano sotto la neve', intro: 'I covoni rimasti fuori vanno portati nella capanna prima che marciscano. Raccoglili passandoci sopra, due per volta.', da: 'campo_covoni', a: 'riparo', quanti: 6, carico: 2, raggio: 11, prendi: 'Raccogli i covoni', porta: 'Portali alla capanna', bene: 'Il grano è al coperto. Ora al mulino, per la strada di Valfabbrica.' } },
    { id: 'neve', neve: true, testo: 'Porta il grano al mulino per la strada di Valfabbrica', meta: { persona: 'forestiero' } },
    { id: 'tunica', neve: true, testo: 'Cerca il forestiero al fondaco degli Spadalonga', meta: { persona: 'francesco' } },
    { id: 'acqua', testo: 'Porta l’acqua al lebbrosario', meta: { luogo: 'pozzo_lebbrosi' }, vinta: [{ passo: 'campanello' }],
      attivita: { tipo: 'raccogli', cosa: 'acqua', invito: 'Prendi i secchi', titolo: 'L’acqua', intro: 'Per lavare i malati serve acqua pulita. Un secchio per volta, senza correre: non c’è nessuna gara.', da: 'pozzo_lebbrosi', a: 'lebbrosi', quanti: 3, carico: 1, raggio: 7, prendi: 'Riempi un secchio', porta: 'Portalo ai malati', bene: 'L’acqua basta per tutti.' } },
    { id: 'campanello', testo: 'Va’ da Agnese, al lebbrosario', meta: { persona: 'agnese' } },
    { id: 'chiamata', testo: '1216. È guerra con Perugia: tuo padre ti chiama al podere', meta: { persona: 'ubaldo_g' } },
    { id: 'biscina', testo: '1217. Difendi la porta di Biscina', prova: 'biscina', sotto: '1217. Tuo padre è già partito con quelli mandati a Biscina, e tu con lui. Stanotte vengono a bruciare la porta. L’assalto è inventato: la guerra con Perugia no.',
      vinta: [{ valore: { Nome: 1 } }, { diario: 'A Biscina la porta ha retto fino all’alba. Tuo padre era sulla soglia accanto a te.' }, { passo: 'patti' }],
      persa: [{ diario: 'La porta di Biscina non ha retto. Sei tornato a casa a piedi, con gli altri.' }, { passo: 'patti' }] },
    { id: 'patti', testo: 'Porta ad Agnese la notizia di tuo padre', meta: { persona: 'agnese' } },
    { id: 'tracce', testo: 'Chiedi a Nuta che cosa ha visto', meta: { persona: 'nuta_v' } },
    { id: 'pedina', testo: 'Segui l’uomo di ser Guelfo', meta: { luogo: 'nuta_dietro' }, vinta: [{ diario: 'Hai seguito un uomo di ser Guelfo fuori dalla casa di Nuta. Fischiava verso il fosso.' }, { passo: 'bosco' }], persa: [{ diario: 'Hai perso di vista l’uomo di ser Guelfo.' }, { passo: 'bosco' }],
      attivita: { tipo: 'seguire', invito: 'Seguilo', titolo: 'L’uomo del fosso', intro: 'Uno della gente di ser Guelfo si aggira dietro la casa. Stagli dietro e ascolta, senza farti vedere.', da: 'nuta', lungo: 80, chi: { tunica: '#4a3a2a', cappuccio: '#5a2a22', barba: 1.2, testa: 'cappuccio' },
        battute: ['Vieni, bello. Ha fame anche lui, stanotte.', 'Le scarpe servono a chi cammina.', 'Quella bestia zoppa gira ancora: non andare solo.'], bene: 'È sparito verso il bosco. Che cosa chiamasse, non lo sai.' } },
    { id: 'bosco', testo: 'Accompagna Francesco al margine del bosco', meta: { persona: 'francesco_bosco' } }
  ],
  dialoghi: {
    ubaldo_g: {
      inizi: [{ se: { passo: 'padre' }, nodo: 'legna' }, { se: { passo: 'chiamata' }, nodo: 'guerra' }],
      nodi: {
        guerra: { testo: 'Mandano gente a Biscina, il castello dei conti di Coccorano sopra il Chiascio. I perugini vogliono i castelli del confine, uno per uno. Io vado. Tu hai braccia migliori delle mie.', risposte: [
          { testo: 'Vengo con voi.', fa: [{ passo: 'biscina' }, { salto: { anno: 1217, titolo: 'A Biscina', testo: 'L’inverno è passato di guardia. Una sera, dalle finestre del castello, si vedono uomini che tagliano frasche.' } }] },
          { testo: 'Chi resta al campo, allora?', vai: 'campo' }] },
        campo: { testo: '«Il campo aspetta. Se perdiamo il confine, il prossimo che chiedono è questo.»', risposte: [{ testo: 'Vengo.', fa: [{ passo: 'biscina' }, { salto: { anno: 1217, titolo: 'A Biscina', testo: 'L’inverno è passato di guardia. Una sera, dalle finestre del castello, si vedono uomini che tagliano frasche.' } }] }] },
        legna: { testo: 'Martino. Ha nevicato tutta la notte e al mulino aspettano il grano. Metti al coperto i covoni, poi passa per la strada di Valfabbrica, e non ti fermare con chi non conosci: i briganti lavorano anche d’inverno.', risposte: [{ testo: 'Vado, padre.', fa: [{ passo: 'covoni' }] }] }
      }
    },
    forestiero: {
      inizi: [{ se: { passo: 'neve' }, nodo: 'fosso' }],
      nodi: {
        fosso: { testo: 'Nel fosso c’è un uomo pestato, mezzo nudo nella neve. Apre un occhio. «Mi hanno preso tutto. Non era molto.»', risposte: [
          { testo: 'Dargli il mantello e il pane.', fa: [{ flag: 'aiutato' }, { valore: { Nome: 1 } }, { diario: 'Hai dato mantello e pane a un uomo bastonato, sulla strada di Valfabbrica.' }], vai: 'grazie' },
          { testo: 'Frugare nel suo fagotto.', fa: [{ flag: 'frugato' }, { valore: { Terra: 1 } }, { diario: 'Hai frugato nel fagotto di un uomo ferito. C’era solo una crosta di pane.' }], vai: 'frugato' },
          { testo: 'Passare oltre.', fa: [{ diario: 'Hai tirato dritto davanti a un uomo nella neve.' }], vai: 'oltre' }] },
        grazie: { testo: '«Il Signore vi renda il doppio. Vado in città: c’è una casa, quella degli Spadalonga, dove forse si ricordano di me.»', risposte: [{ testo: 'Riposatevi prima un poco.', fa: [{ passo: 'tunica' }, { salto: { anno: 1207, titolo: 'Passato l’inverno', testo: 'In città si parla di un forestiero di Assisi che dorme dagli Spadalonga e lavora per niente.', protagonista: { eta: 17 } } }] }] },
        frugato: { testo: '«Cercate pure. Se trovate qualcosa, ditelo anche a me.» Ride, e gli costa fatica. «Vado dagli Spadalonga, se ci arrivo.»', risposte: [{ testo: 'Lasciarlo lì.', fa: [{ passo: 'tunica' }, { salto: { anno: 1207, titolo: 'Passato l’inverno', testo: 'Quell’uomo ci è arrivato, dagli Spadalonga. In città se ne parla.', protagonista: { eta: 17 } } }] }] },
        oltre: { testo: 'Alle spalle senti che si mette a cantare, piano, in una parlata di Assisi.', risposte: [{ testo: 'Continuare la strada.', fa: [{ passo: 'tunica' }, { salto: { anno: 1207, titolo: 'Passato l’inverno', testo: 'Il forestiero che cantava nella neve è vivo: sta dagli Spadalonga, e in città se ne parla.', protagonista: { eta: 17 } } }] }] }
      }
    },
    francesco: {
      inizi: [{ se: { passo: 'tunica', flag: 'aiutato' }, nodo: 'amico' }, { se: { passo: 'tunica' }, nodo: 'primo' }],
      nodi: {
        amico: { testo: 'Il mio mantello di quel giorno! Gli Spadalonga mi hanno dato questa tunica, e il vostro panno lo rendo a pezzi: tenetene un lembo, è pulito.', risposte: [{ testo: 'Lo tengo.', vai: 'agnese' }] },
        primo: { testo: 'Vi conosco: la strada, la neve. Non fate quella faccia, non ho niente da chiedervi indietro. Prendete: un lembo della tunica vecchia, per fasciare quello che serve.', risposte: [{ testo: 'Lo prendo.', vai: 'agnese' }] },
        agnese: { testo: 'Avete l’aria di chi ha un malato in casa. Dicono che vostra sorella ha le macchie, e che domani la portano fuori col campanello. Io da quelle parti ci vado. Venite?', risposte: [{ testo: 'Vengo.', fa: [{ diario: 'Hai avuto da Francesco un lembo di stoffa. Agnese è stata portata al lebbrosario.' }, { passo: 'acqua' }] }, { testo: 'Ho paura.', fa: [{ diario: 'Hai detto a Francesco che avevi paura. Agnese è stata portata al lebbrosario.' }, { passo: 'acqua' }], vai: 'paura' }] },
        paura: { testo: 'Anch’io ne avevo. Venite lo stesso, e state dove riuscite a stare.', risposte: [{ testo: 'Va bene.' }] }
      }
    },
    agnese: {
      inizi: [{ se: { passo: 'campanello' }, nodo: 'porta' }, { se: { passo: 'patti' }, nodo: 'anni' }],
      nodi: {
        porta: { testo: 'Sei venuto. C’è l’acqua da scaldare, e Francesco lava i piedi a quelli che non possono. Non toccare niente, se non vuoi.', risposte: [
          { testo: 'Reggere la bacinella e lavarle le mani.', fa: [{ flag: 'lavata' }, { valore: { Sangue: 1 } }, { diario: 'Al lebbrosario hai lavato le mani di Agnese.' }], vai: 'mani' },
          { testo: 'Lasciare il pane sulla soglia.', fa: [{ diario: 'Al lebbrosario hai lasciato il pane sulla soglia, senza entrare.' }], vai: 'soglia' }] },
        mani: { testo: 'Non dite niente, nessuno dei due. L’acqua diventa tiepida, poi fredda.', risposte: [{ testo: 'Restare ancora un poco.', fa: [{ passo: 'chiamata' }, { salto: { anno: 1216, titolo: 'Gli anni passano', testo: 'Gubbio è in guerra con Perugia per i castelli del confine. Si cercano uomini che sappiano tenere una roncola.', protagonista: { eta: 26 } } }] }] },
        soglia: { testo: '«Va bene così», dice. «A casa servono due mani sane.»', risposte: [{ testo: 'Tornare indietro.', fa: [{ passo: 'chiamata' }, { salto: { anno: 1216, titolo: 'Gli anni passano', testo: 'Gubbio è in guerra con Perugia per i castelli del confine. Si cercano uomini che sappiano tenere una roncola.', protagonista: { eta: 26 } } }] }] },
        anni: { testo: '«Lo so», dice prima che tu parli. La guerra è finita: la città ha rinunciato ai castelli del confine, e vostro padre non è tornato. «Con l’abbazia restano da decidere i patti del podere. Decidi tu, che ci vivi.»', risposte: [
          { testo: 'Accettare un canone più duro e tenere il campo grande.', fa: [{ valore: { Terra: 1 } }, { diario: 'Morto tuo padre, hai tenuto tutto il campo accettando un canone più duro.' }, { passo: 'tracce' }, { salto: { anno: 1220, titolo: 'La piana ha paura', testo: 'Pecore sbranate, e due uomini trovati morti. In piazza dicono: il lupo. Altri dicono: la gente di ser Guelfo, che dopo la guerra è rimasta senza paga.', protagonista: { mestiere: 'contadino', aspetto: { tunica: '#5b4c34', cappuccio: '#4a3c28', calze: '#3a3228', capelli: '#2a1e12', barba: 1.3, testa: 'capo', corporatura: 1.06 } } } }] },
          { testo: 'Cedere un pezzo di terra e dormire la notte.', fa: [{ valore: { Sangue: 1 } }, { diario: 'Morto tuo padre, hai reso all’abbazia un pezzo di terra per non indebitare la casa.' }, { passo: 'tracce' }, { salto: { anno: 1220, titolo: 'La piana ha paura', testo: 'Pecore sbranate, e due uomini trovati morti. In piazza dicono: il lupo. Altri dicono: la gente di ser Guelfo, che dopo la guerra è rimasta senza paga.', protagonista: { mestiere: 'contadino', aspetto: { tunica: '#5b4c34', cappuccio: '#4a3c28', calze: '#3a3228', capelli: '#2a1e12', barba: 1.3, testa: 'capo', corporatura: 1.06 } } } }] }] }
      }
    },
    nuta_v: {
      inizi: [{ se: { passo: 'tracce' }, nodo: 'visto' }],
      nodi: {
        visto: { testo: 'L’ho visto io sola. Basso, grigio, zoppo davanti. Si è fermato a guardare la porta. Poi ho sentito un fischio dal fosso, e se n’è andato da quella parte.', risposte: [{ testo: 'Un fischio?', vai: 'fischio' }, { testo: 'Zoppo davanti?', vai: 'zoppo' }] },
        fischio: { testo: 'Un fischio. O il vento nei rami. Ma quelli di ser Guelfo tengono i cani, e i cani si chiamano così.', risposte: [{ testo: 'Vado a vedere.', fa: [{ diario: 'Nuta ha visto qualcosa di grigio e zoppo, e ha sentito un fischio.' }, { passo: 'pedina' }] }] },
        zoppo: { testo: 'Zoppo, e magro da contargli le ossa. Una bestia così fa di tutto per mangiare. Ma quei due morti non li ha mangiati nessuno: erano senza scarpe.', risposte: [{ testo: 'Vado a vedere.', fa: [{ diario: 'Nuta ha visto qualcosa di grigio e zoppo. I due morti erano senza scarpe.' }, { passo: 'pedina' }] }] }
      }
    },
    francesco_bosco: {
      inizi: [{ se: { passo: 'bosco' }, nodo: 'margine' }],
      nodi: {
        margine: { testo: 'Da qui vado solo. Voi avete un bastone in mano e la faccia di chi vuole usarlo: con quella faccia non si parla a nessuno.', risposte: [
          { testo: 'Posare il bastone e aspettare.', fa: [{ valore: { Nome: 1 } }, { diario: 'Hai posato il bastone e aspettato al margine del bosco.' }], vai: 'attesa' },
          { testo: 'Seguirlo da lontano col bastone.', fa: [{ valore: { Parte: 1 } }, { diario: 'Hai seguito Francesco nel bosco da lontano, col bastone.' }], vai: 'attesa' }] },
        attesa: { testo: 'Fra i tronchi, lontano, lo vedi fermarsi. Si china. Qualcosa di scuro è davanti a lui, basso, e non si capisce se sta in quattro zampe o in ginocchio. Poi cala la sera.', risposte: [{ testo: 'Tornare a casa.', fa: [{ diario: 'Francesco è tornato dal bosco. Dopo quella sera in piazza non è morto più nessuno.' }, { fine: true }, { salto: { anno: 1234, titolo: 'Quattordici anni dopo', testo: 'La città scende verso il basso con case nuove. Al podere Martino ha due figli grandi, e una terra che non basta per due.',
          protagonista: { nome: 'Ubaldo di Martino', eta: 22, mestiere: 'contadino', aspetto: { tunica: '#4f5a3a', cappuccio: '#6a4a2a', calze: '#4a3c2c', capelli: '#3a2616', barba: .6, testa: 'cappuccio', corporatura: 1.08 } }, luogo: 'aia', scarto: [4, -5], avviso: 'Tuo padre chiede di te' } }] }] }
      }
    }
  }
});
