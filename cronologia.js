/* Cronologia di Gubbio: un'unica città, ogni edificio ha le sue fasi.
   fase: da   anno d'inizio cantiere (0 = già presente nel 1151)
         a    anno di fine cantiere (se manca, coincide con da)
         fino anno in cui l'edificio scompare (facoltativo)
         prova: doc documentato · trad tradizione · ipo ipotesi ricostruttiva · inv invenzione narrativa
   glb: modello fatto in Blender (modelli/<nome>.js); via: parti da nascondere; senza glb vale il modello procedurale
   geo: chiave dell'impronta OSM in dati.js, oppure ll [lat, lon] + dim [largh., prof.] in metri + rot in gradi
   fronte: direzione della facciata in gradi bussola (schematica) */
window.CRONOLOGIA = [
 /* porte attestate (Key to Umbria, City Gates) entro le cinte del XII secolo */
 {id:'p_sangiovanni', nome:'Porta San Giovanni', ll:[43.351915,12.577945], dim:[7.6,6], rot:51, imp:4, fasi:[{da:0,modello:'porta',vano:true,h:10,stile:'romanico',prova:'ipo',t:'Prima del 1274 la porta non è documentata: che ci fosse è un’ipotesi, come posizione, forma e alzato.'},{da:1274,fino:1280,modello:'porta',vano:true,h:10,stile:'romanico',prova:'doc',t:'Porta del recinto della vecchia cattedrale: un documento del 1274 ricorda la strada che «esce alla porta di San Giovanni». La porta è attestata; posizione, forma e alzato sono ipotetici.'}]},
 {id:'p_castrum_no', nome:'Porta verso il borgo (ipotesi)', ll:[43.353723,12.577317], dim:[7.6,6], rot:320, imp:4, fasi:[{da:0,fino:1274,modello:'porta',vano:true,h:10,stile:'romanico',prova:'ipo',t:'Nessuna fonte ricorda qui una porta. È un’ipotesi: il recinto attorno a San Giovanni doveva avere un’uscita sulla via che porta al borgo oltre il Camignano; posizione, forma e alzato sono inventati.'}]},
 {id:'p_borgo_ponte', nome:'Terza porta del borgo (probabile)', ll:[43.354599,12.57579], dim:[7.6,6], rot:140, imp:4, fasi:[{da:0,fino:1290,modello:'porta',vano:true,h:10,stile:'romanico',prova:'ipo',t:'Il borgo oltre il Camignano sembra avesse tre porte; la terza, senza nome, si apriva probabilmente sul ponte antico. Quale ponte e che aspetto avesse è un’ipotesi.'}]},
 {id:'consoli', nome:'Palazzo dei Consoli', geo:'consoli', imp:10, fronte:125, fasi:[
  {glb:'consoli',via:['campanile'],da:1332,a:1349,modello:'consoli',stile:'gotico',prova:'doc',t:'Deciso dal Consiglio nel 1321. L’iscrizione del portale ricorda l’avvio nel 1332, l’architrave nel 1336 e la lunetta nel 1337, con il nome di Angelo da Orvieto. I magistrati vi si trasferiscono nel 1349. L’attribuzione al Gattapone è discussa. Modello 3D su pianta reale, con alzati stimati da fotografie.'},
  {glb:'consoli',via:['angolo'],da:1380,a:1389,modello:'consoli',camp:1,solo:'campanile',stile:'gotico',prova:'doc',t:'Il campanile è compiuto nel 1389. La data d’inizio qui usata (1380) è un’ipotesi.'}]},
 {id:'pretorio', nome:'Palazzo del Podestà (Pretorio)', geo:'pretorio', imp:9, fronte:305, fasi:[
  {glb:'pretorio_m',da:1338,a:1349,modello:'pretorio',stile:'gotico',prova:'doc',t:'Negli statuti del 1338 molti lavori sono ancora da fare. Nell’ottobre 1349 è dichiarato «compiuto», ma l’esterno resta visibilmente interrotto. Inizio dei lavori non noto con precisione. Le aperture medievali mostrate sono ricostruite: è un’ipotesi.'},
  {glb:'pretorio',da:1750,modello:'pretorio',stile:'gotico',prova:'ipo',t:'Aspetto di oggi, da fotografie: finestre rettangolari e archi tamponati sono modifiche posteriori, di data non nota.'}]},
 {id:'piazza', nome:'Piazza pensile', geo:'piazza', imp:8, fasi:[
  {da:1322,a:1349,modello:'piazza',liv:1,stile:'gotico',prova:'ipo',t:'Lavori preparatori dal 1322. Nel Trecento lo spazio tra i due palazzi resta incompiuto. La terrazza di terra battuta, senza arconi e alla quota dei palazzi, è un’ipotesi.'},
  {glb:'piazza',da:1480,a:1483,modello:'piazza',liv:1,archi:1,stile:'rinascimentale',prova:'doc',t:'I quattro arconi che reggono la piazza sono del 1480–83; la scalinata è del 1491. La piazza sospesa che vediamo oggi appartiene quindi al capitolo 9, non al cantiere trecentesco.'}]},
 {id:'ranghiasci', nome:'Palazzo Ranghiasci-Brancaleoni', geo:'ranghiasci', imp:7, fasi:[
  {glb:'ranghiasci',da:1839,a:1841,modello:'palazzo',piani:4,stile:'rinascimentale',prova:'doc',t:'La facciata neoclassica del 1841 unisce edifici molto più antichi: prima di allora su questo lato della piazza ci sono le singole case. Nel gioco non compare; si vede arrivando a oggi. Inizio dei lavori indicativo, misure stimate da fotografie.'}]},
 {id:'fontana', nome:'Fontana dei Matti', ll:[43.354391,12.576779], dim:[4,4], rot:0, imp:5, fasi:[
  {glb:'fontana',da:1550,modello:'palazzo',piani:1,stile:'rinascimentale',prova:'doc',t:'Del Cinquecento, rifatta verso il 1900. L’anno usato è indicativo e la forma è quella di oggi. Al suo posto, nel gioco, c’era la fonte di San Giuliano, documentata nel 1274 e non ancora modellata.'}]},
 {id:'ducale', nome:'Palazzo Ducale', geo:'ducale', imp:9, fasi:[
  {glb:'comunale',da:1192,a:1203,fino:1476,modello:'palazzo',piani:3,merli:1,stile:'romanico',nome:'Palazzo comunale antico',prova:'doc',t:'Un atto del 1203 è rogato sotto la loggia del palazzo del Comune. Gli scavi ne hanno trovato i resti sotto il Palazzo Ducale. Forma e altezza sono ipotetiche. Il Voltone, la strada coperta che passa sotto il palazzo, esiste ancora: data e misure sono stimate.'},
  {glb:'ducale',da:1476,a:1480,modello:'ducale',piani:3,stile:'rinascimentale',prova:'doc',t:'Nel 1476 Federico ottiene di trasformare il vecchio complesso comunale. Struttura conclusa verso il 1480; lo Studiolo è datato 1478–82. Progetto attribuito a Francesco di Giorgio Martini.'}]},
 {id:'duomo', nome:'Duomo (Ss. Mariano e Giacomo)', geo:'duomo', imp:9, fronte:300, fasi:[
  {glb:'duomo_r',da:1188,a:1203,modello:'chiesa',h:11,stile:'romanico',prova:'doc',t:'Nel 1188 Clemente III autorizza a spostare le reliquie nella «civitas de novo» sul monte. Nel 1203 un atto è rogato davanti alla chiesa. Nel 1151 qui non c’era la cattedrale.'},
  {glb:'duomo',da:1329,a:1345,modello:'chiesa',h:14,rosone:1,stile:'gotico',prova:'doc',t:'Il vescovo Pietro Gabrielli (1326–45) fa costruire la facciata attuale. Gli anni esatti del cantiere sono indicativi.'}]},
 {id:'duomo_v', nome:'Cattedrale vecchia di San Mariano', ll:[43.35275,12.57872], dim:[13,30], rot:35, imp:9, fronte:215, fasi:[
  {glb:'cattedrale',da:0,fino:1210,modello:'chiesa',h:9,camp:17,stile:'romanico',prova:'doc',t:'La prima cattedrale stava in basso, nel recinto presso San Giovanni (documento del 1096). Bruciò nel 1126 e fu in parte restaurata (donazione del 1141). Qui fu sepolto Ubaldo nel 1160. Posizione esatta, forma e data di scomparsa sono ipotetiche.'}]},
 {id:'sgiovanni', nome:'San Giovanni Battista', geo:'sgiovanni', imp:8, fronte:215, fasi:[
  {glb:'pieve',da:0,fino:1263,modello:'chiesa',h:7,stile:'romanico',nome:'Pieve di San Giovanni',prova:'doc',t:'La pieve è documentata dal 1137. Nel 1263 subisce un crollo.'},
  {glb:'sgiovanni',da:1270,a:1295,modello:'chiesa',h:12,camp:24,stile:'gotico',prova:'ipo',t:'La chiesa attuale è datata per stile alla fine del Duecento.'}]},
 {id:'sfrancesco', nome:'San Francesco', geo:'sfrancesco', imp:9, fronte:290, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'casaforte':undefined,da:0,fino:1259,modello:'palazzo',piani:2,stile:'romanico',nome:'Fondaco degli Spadalonga',prova:'trad',t:'Casa e magazzino della famiglia Spadalonga, che secondo la tradizione accolse Francesco nel 1206. Verso il 1240 i frati ricevono l’edificio.'},
  {glb:'sfrancesco',da:1259,a:1292,modello:'chiesa',h:16,absidi:3,camp:30,stile:'gotico',prova:'doc',t:'Cantiere aperto dopo il permesso papale del 1259 e ancora in corso nel 1292, quando un’indulgenza serve a raccogliere fondi. Il nome di fra Bevignate viene dalla tradizione locale. Quota del campanile ipotetica.'}]},
 {id:'sfrancesco_c', nome:'Convento di San Francesco', geo:'sfrancesco_conv', imp:3, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'sfrancesco_c':undefined,da:1262,a:1295,modello:'abbazia',solo_chiostro:1,stile:'gotico',prova:'ipo',t:'Il convento cresce insieme alla chiesa. Perimetro attuale, date indicative.'}]},
 {id:'sdomenico', nome:'San Domenico (già San Martino)', geo:'sdomenico', imp:7, fronte:85, fasi:[
  {glb:'sdomenico',da:1280,a:1305,modello:'chiesa',h:13,stile:'gotico',prova:'doc',t:'Chiesa dei domenicani, di fine Duecento, dove prima c’era San Martino. Gli anni precisi sono indicativi.'},
  {glb:'sdomenico',da:1339,a:1345,modello:'chiesa',h:14,camp:24,stile:'gotico',prova:'doc',t:'Allungata nel 1339. L’aspetto di oggi si deve al Quattrocento.'}]},
 {id:'sagostino', nome:'Sant’Agostino', geo:'sagostino', imp:7, fronte:290, fasi:[
  {glb:'sagostino',da:1251,a:1292,modello:'chiesa',h:13,camp:22,stile:'gotico',prova:'doc',t:'Terreno donato nel 1251, chiesa citata nel 1271, complesso finito verso il 1292. Resta fuori Porta Romana.'}]},
 {id:'spietro', nome:'Abbazia di San Pietro', geo:'spietro', imp:7, fronte:241, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'spietro':undefined,da:0,modello:'chiesa',h:14,camp:24,stile:'romanico',prova:'doc',t:'Abbazia benedettina attestata dal 1092; per tradizione la chiesa fu consacrata nel 1058. Possiede molte terre nella piana e fuori città.'}]},
 {id:'smnuova', nome:'Santa Maria Nuova', geo:'smnuova', imp:5, fronte:235, fasi:[
  {glb:'smnuova',da:1272,a:1292,modello:'chiesa',h:10,camp:16,stile:'gotico',prova:'doc',t:'Prima attestazione nel 1292. Dal 1408–13 custodisce la Madonna del Belvedere di Ottaviano Nelli.'}]},
 {id:'laici', nome:'Santa Maria dei Laici e ospedale', geo:'laici', imp:6, fasi:[
  {glb:'laici',da:1324,a:1326,modello:'palazzo',piani:2,stile:'gotico',prova:'doc',t:'Chiesa del 1325 e ospedale comunale della Misericordia del 1326. Il campanile è del 1467.'}]},
 {id:'tiratori', nome:'Logge dei Tiratori', geo:'tiratori', imp:4, fasi:[
  {glb:'spedale',da:1324,a:1326,fino:1603,modello:'palazzo',piani:2,stile:'gotico',nome:'Spedale di Santa Maria',prova:'doc',t:'Lungo edificio con portico, sede dell’ospedale della confraternita di Santa Maria, del 1326. Le logge sopra non ci sono ancora: l’Arte della Lana le vuole già dalla metà del Quattrocento. Altezza, numero degli archi e forma medievale del portico sono ipotetici.'},
  {glb:'tiratori',da:1603,a:1605,modello:'palazzo',piani:3,stile:'rinascimentale',prova:'doc',t:'Il tiratoio per asciugare e tendere i panni di lana viene costruito sopra l’ospedale solo all’inizio del Seicento. Nel gioco non deve comparire: si vede con «Oggi». Anno esatto da verificare.'}]},
 {id:'bargello', nome:'Palazzo del Bargello', geo:'bargello', imp:7, fasi:[
  {glb:'bargello',da:1300,a:1302,modello:'palazzo',piani:3,stile:'gotico',prova:'trad',t:'La data 1302 e la funzione di sede del bargello sono tradizionali: un’altra lettura lo considera un palazzo dei guelfi di primo Trecento.'}]},
 {id:'capitano', nome:'Palazzo del Capitano del Popolo', geo:'capitano', imp:6, fasi:[
  {glb:'capitano',da:1290,a:1301,modello:'palazzo',piani:3,stile:'gotico',prova:'trad',t:'Legato a Cante Gabrielli, difensore del Comune nel primo Trecento. Datazione indicativa.'}]},
 {id:'sgiuliano', nome:'San Giuliano', geo:'sgiuliano', imp:4, fronte:215, fasi:[
  {glb:'sgiuliano',da:0,modello:'chiesa',h:7,stile:'romanico',prova:'doc',t:'Cappella «sopra la porta della città» confermata nel 1182. Che esistesse già nel 1151 è probabile, non documentato.'}]},
 {id:'smarziale', nome:'Sant’Andrea (San Marziale)', geo:'smarziale', imp:4, fronte:235, fasi:[
  {glb:'smarziale',da:1185,a:1200,modello:'chiesa',h:8,stile:'romanico',prova:'ipo',t:'Dà il nome al quartiere da circa il 1200, prima attestazione propria nel 1295.'}]},
 {id:'ssecondo', nome:'San Secondo', geo:'ssecondo', imp:5, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'ssecondo':undefined,da:0,modello:'abbazia',h:9,camp:16,stile:'romanico',prova:'doc',t:'Canonica fuori le mura. Ubaldo vi studiò da ragazzo e nel 1140 le donò una vigna.'}]},
 {id:'vittorina', nome:'Santa Maria della Vittoria (Vittorina)', geo:'vittorina', imp:7, fronte:300, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'vittorina':undefined,da:0,modello:'chiesa',h:6,stile:'romanico',prova:'doc',t:'Chiesa dei benedettini di San Pietro, data ai primi francescani verso il 1213. La tradizione colloca qui vicino l’incontro con il lupo.'}]},
 {id:'basilica', nome:'Basilica di Sant’Ubaldo', geo:'basilica', imp:7, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'oratorio':undefined,da:1192,a:1194,fino:1513,modello:'oratorio',stile:'romanico',nome:'Oratorio di Sant’Ubaldo',prova:'doc',t:'Nel 1194 il corpo di Ubaldo è portato in un piccolo oratorio sul monte. La basilica di oggi è cinquecentesca.'},
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'basilica':undefined,da:1513,a:1527,modello:'palazzo',piani:3,stile:'rinascimentale',prova:'doc',t:'Fuori dall’arco del gioco.'}]},
 {id:'rocca', nome:'Rocca del Monte Ingino', ll:[43.35807,12.58448], dim:[18,24], rot:20, imp:5, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'rocca':undefined,da:0,fino:1190,modello:'palazzo',piani:3,merli:1,stile:'romanico',prova:'ipo',t:'Una rocca sul monte è distrutta nel 1190 dal partito papale. Quale delle due rocche fosse, e quando sia stata ricostruita, è da verificare.'}]},
 {id:'cassero', nome:'Cassero', geo:'cassero', imp:4, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'cassero':undefined,da:1478,a:1481,modello:'palazzo',piani:3,merli:1,stile:'rinascimentale',prova:'doc',t:'Cassero Grande, verso il 1480: la vicina Porta Sant’Agnese viene chiusa.'}]},
 {id:'teatro', nome:'Teatro romano', geo:'teatro', imp:8, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'teatro':undefined,da:0,modello:'teatro',stile:'romano',prova:'doc',t:'Del I secolo a.C., usato nel Medioevo come cava di pietra. La tradizione colloca qui vicino il ritrovamento delle Tavole nel 1444, ma un’altra tradizione indica Scheggia. L’unico documento certo è l’atto di vendita del 25 agosto 1456.'}]},
 {id:'mausoleo', nome:'Mausoleo romano', geo:'mausoleo', imp:3, fasi:[
  {glb:window.QUALITA&&window.QUALITA.livello==='alta'?'mausoleo':undefined,da:0,modello:'mausoleo',stile:'romano',prova:'doc',t:'Tomba romana, attribuita a Pomponio Grecino.'}]},
 {id:'podere', nome:'Podere di famiglia', ll:[43.35105,12.57085], dim:[7,11], rot:30, imp:10, fasi:[
  {da:0,modello:'capanna',stile:'romanico',prova:'inv',t:'Invenzione narrativa. Capanna di legno e paglia, su terra dell’abbazia di San Pietro.'},
  {da:1260,a:1262,modello:'casa',piani:2,stile:'romanico',prova:'inv',t:'Invenzione narrativa. Casa in pietra, in parte ricavata dai blocchi del teatro romano.'},
  {da:1446,a:1449,modello:'colonica',piani:2,stile:'rinascimentale',prova:'inv',t:'Invenzione narrativa. Casa colonica con torre colombaia.'}]},
 // porte
 {id:'p_metauro', nome:'Porta Metauro', geo:'metauro', imp:5, fasi:[{glb:'p_metauro',da:0,modello:'porta',h:12,stile:'romanico',prova:'doc',t:'Porta del «vicus ultra aquam», borgo fortificato attorno al X secolo. Aspetto attuale più tardo.'}]},
 {id:'p_castello', nome:'Porta Castello', geo:'castello', imp:5, fasi:[
  {glb:'p_castello',da:0,modello:'porta',h:10,stile:'romanico',prova:'doc',t:'Porta occidentale del borgo del X secolo.'},{glb:'p_castello',da:1376,a:1377,modello:'porta',h:13,stile:'gotico',prova:'doc',t:'Ricostruita nel 1377.'}]},
 {id:'p_ubaldo', nome:'Porta Sant’Ubaldo', geo:'subaldo_p', imp:5, fasi:[{glb:'p_ubaldo',da:1160,a:1190,modello:'porta',h:11,stile:'romanico',prova:'ipo',t:'Già Porta Sant’Angelo. La leggenda di Ubaldo cita le mura nuove in costruzione qui attorno al 1160.'}]},
 {id:'p_romana', nome:'Porta Romana', geo:'romana', imp:6, fasi:[{glb:'p_romana',da:1288,a:1302,modello:'porta',h:18,stile:'gotico',prova:'ipo',t:'Detta anche di Sant’Agostino. Nel 1302 le mura vicine sono in costruzione; lo stemma sulla torre è del 1324.'}]},
 {id:'p_pietro', nome:'Porta San Pietro', ll:[43.34882,12.5796], dim:[8,8], rot:55, imp:5, fasi:[{glb:'p_pietro',da:1265,a:1290,modello:'porta',h:11,stile:'gotico',prova:'ipo',t:'Porta doppia; restauro e rinforzo documentati nel 1378.'}]},
 {id:'p_ortacci', nome:'Porta degli Ortacci', geo:'ortacci', imp:4, fasi:[{glb:'p_ortacci',da:1285,a:1302,modello:'porta',h:9,stile:'gotico',prova:'ipo',t:'Si apre verso il teatro romano: è la porta di casa della famiglia.'}]},
 {id:'p_marmorea', nome:'Porta Marmorea', ll:[43.35055,12.57698], dim:[10,8], rot:10, imp:6, fasi:[{glb:'p_marmorea',da:1265,a:1290,fino:1863,modello:'porta',h:13,stile:'gotico',prova:'ipo',t:'Sul ponte del Camignano. Demolita nel 1863: oggi non esiste più. Forma ipotetica.'}]},
 {id:'arco_marziale', nome:'Arco di San Marziale', geo:'arco_marziale', imp:4, fasi:[{glb:'arco_marziale',da:0,modello:'porta',h:8,stile:'romanico',prova:'doc',t:'Riusa blocchi di una porta del II secolo a.C.: è la porta della città prima delle mura duecentesche.'}]},
 // fuori città: la pianta è in territorio.js (castello)
 {id:'petroia', nome:'Castello di Petroia', geo:'petroia', imp:20, fasi:[
  {da:0,glb:window.QUALITA&&window.QUALITA.livello==='alta'?'petroia':undefined,modello:'petroia',stile:'romanico',prova:'ipo',t:'Il luogo è documentato dal 1072. Pianta reale di oggi (OpenStreetMap), rilievo a 10 m, altezze stimate da una foto aerea. Quanto di ciò che si vede esistesse già nel XII secolo non è noto.'},
  {da:1257,glb:window.QUALITA&&window.QUALITA.livello==='alta'?'petroia':undefined,modello:'petroia',stile:'romanico',prova:'ipo',nome:'Castello di Petroia, sottomesso a Perugia',t:'Documentato: con un atto del 7 maggio 1257 il castello finisce sotto Perugia, per mano del conte Ugolino di Coccorano. L’aspetto dell’edificio resta un’ipotesi.'},
  {da:1384,glb:window.QUALITA&&window.QUALITA.livello==='alta'?'petroia':undefined,modello:'petroia',stile:'romanico',prova:'ipo',nome:'Castello di Petroia, sotto i Montefeltro',t:'Dal 1384 segue Gubbio sotto i Montefeltro. Qui il 7 giugno 1422 nasce Federico, futuro duca di Urbino. Le fonti non concordano sui passaggi di proprietà.'}]}
];
/* nomi sul territorio: posizione reale (OpenStreetMap). da: prima il nome non compare. Le date dei castelli minori sono da verificare. */
window.LUOGHI = [
 {nome:'Ponte San Martino', ll:[43.35458,12.57597], imp:8, vicino:420, basso:1},
 {nome:'Gubbio', ll:[43.3525,12.5780], imp:9, oltre:2300},
 {nome:'Monte Ingino', ll:[43.3594,12.5864], imp:6, oltre:1300}, {nome:'Monte Foce', ll:[43.3666,12.5716], imp:4, oltre:1300},
 {nome:'Monte Urbino', ll:[43.2635,12.5250], imp:4}, {nome:'Monte del Casale', ll:[43.2674,12.5525], imp:2}, {nome:'Monte Salce', ll:[43.2726,12.5843], imp:2},
 {nome:'Fiume Chiascio', ll:[43.2500,12.6080], imp:5, acqua:1}, {nome:'Torrente Saonda', ll:[43.3080,12.5850], imp:3, acqua:1}
];
/* mura: tratti di dati.js per fase */
window.MURA = {
 castrum:{nome:'Recinto dell’antica cattedrale',da:0,a:0,demolizione:[1274,1285],prova:'ipo',t:'Le cronache citano mura dal 921. Il tracciato attorno a San Giovanni segue la descrizione di Micalizzi, semplificata. Scompaiono dopo il 1274.'},
 vicus:{nome:'Mura del vicus ultra aquam',da:0,a:0,prova:'ipo',t:'Borgo fortificato a nord-ovest del Camignano, attorno al X secolo.'},
 chiusura:{nome:'Chiusura delle mura del vicus',da:0,a:0,demolizione:[1282,1304],prova:'ipo',t:'IPOTESI: i lati del borgo verso il Camignano e verso mezzogiorno. Nessuna fonte ne descrive il tracciato, ma una città del XII secolo era murata tutto attorno.'},
 alta:{nome:'Mura alte',da:1158,a:1200,prova:'ipo',t:'Seconda metà del XII secolo, con la città nuova sul monte. Percorso reale, anni indicativi.'},
 bassa:{nome:'Mura del Cavarello e di San Pietro',da:1262,a:1290,prova:'ipo',t:'Espansione duecentesca, prima fase. Percorso in gran parte reale, anni indicativi.'},
 sfran:{nome:'Mura di San Francesco',da:1282,a:1304,prova:'ipo',t:'Seconda fase duecentesca, attorno al convento. Nel 1302 si lavora ancora presso Sant’Agostino.'}
};
/* case comuni: intervalli in cui nascono e vengono rifatte, per zona. Tutto ipotesi. */
window.ZONE = {
 castrum:{n:[1040,1145],g:[1230,1330]}, consoli:{n:[1060,1190],g:[1240,1335]}, vicus:{n:[1040,1210],g:[1230,1335]},
 smartino_alto:{n:[1150,1235],g:[1265,1345]}, santandrea:{n:[1182,1270],g:[1290,1350]},
 spietro:{n:[1234,1312],g:[1300,1365]}, sgiuliano:{n:[1225,1318],g:[1295,1360]}
};
window.CAPITOLI = [
 {n:1,da:1151,a:1160,titolo:'Le undici città',chi:'Giovanni di Martino, 18 anni',dove:'duomo_v',t:'La battaglia contro la lega guidata da Perugia, la minaccia del Barbarossa, la morte del vescovo Ubaldo.'},
 {n:2,da:1206,a:1220,titolo:'Il lupo',chi:'Martino di Ubaldo, 16 anni',dove:'vittorina',t:'Un forestiero ferito sulla strada di Gubbio, una sorella al lebbrosario, una cosa che uccide nel bosco.'},
 {n:3,da:1234,a:1237,titolo:'La terra nuova',chi:'Benvenuto e Ubaldo di Martino',dove:'podere',t:'Due fratelli e un solo podere: uno resta, l’altro parte per fondare Pergola.'},
 {n:4,da:1257,a:1258,titolo:'La corsa a Petroia',chi:'Vannuccio di Ubaldo, 18 anni',dove:'petroia',t:'Un messaggero corre verso un castello che è già stato consegnato a Perugia.'},
 {n:5,da:1300,a:1302,titolo:'La casa del podestà',chi:'Fiora di Vannuccio, 17 anni',dove:'capitano',t:'A servizio dai Gabrielli, con un fratello ghibellino bandito.'},
 {n:6,da:1340,a:1354,titolo:'La pietra e la peste',chi:'Tino di Fiora, 18 anni',dove:'consoli',t:'Il cantiere del Palazzo dei Consoli, il 1348, la signoria di Giovanni Gabrielli.'},
 {n:7,da:1376,a:1384,titolo:'La rocca sulla Flaminia',chi:'Baldo di Tino, 24 anni',dove:'p_castello',t:'Guarnigione a Cantiano, un parente dall’altra parte, la città che si dà ai Montefeltro.'},
 {da:1422,a:1422,titolo:'Un bambino a Petroia',chi:'Antonio di Agnolo, 10 anni',dove:'petroia',t:'Nel castello di Petroia nasce Federico da Montefeltro. Antonio porta l’acqua.'},
 {da:1441,a:1441,titolo:'La presa di San Leo',chi:'Antonio di Agnolo, 29 anni',dove:'p_castello',t:'Federico ha diciannove anni e vuole una rocca che non si prende. Si sale dalla rupe, di notte.'},
 {n:8,da:1444,a:1456,titolo:'Il bronzo',chi:'Antonio di Agnolo, 32 anni',dove:'teatro',t:'L’aratro tocca metallo. Nessuno sa leggere quelle lettere.'},
 {da:1460,a:1461,titolo:'Il guado del Tordino',chi:'Berardo di Antonio, 18 anni',dove:'p_castello',t:'Berardo segue Filippo da Gubbio nel Regno, con Federico contro il Piccinino.'},
 {n:9,da:1470,a:1482,titolo:'Lo Studiolo',chi:'Nanni di Antonio, 14 anni',dove:'ducale',t:'Dalla capanna fuori le mura al palazzo del duca, l’ultima corsa sul monte.'}
];

/* Castelli del comune di Gubbio. Le piante stanno in territorio.js (castelli): numeri = OpenStreetMap, c0, c1… = catasto.
   parti: [tipo, pianta | {c:[x,y] dal punto ll, d:[largh, prof]} | {c, r, n} poligono di n lati, altezza stimata, {f:[fasi in cui c'è], merli, piatto, tetto}]
   cinta con pianta null: ipotetica, attorno a tutto il resto. Posizione e pianta di oggi sono reali, ogni alzato è un'ipotesi. */
window.CASTELLI = [
 {id:'vallingegno', nome:'Castello di Vallingegno', ll:[43.2511,12.5672], imp:14, parti:[['corpo','7633',9.5],['torre',{c:[-19,11],r:4.2,n:6},21]], fasi:[
  {da:0,t:'La costruzione è probabilmente anteriore al 1300; una fonte turistica parla di un primo nucleo attorno alla torre intorno al Mille, da verificare. Fu feudo dei Gabrielli. Accanto sorgeva l’abbazia di San Verecondo.'},
  {da:1355,nome:'Castello di Vallingegno, presidio del Comune',t:'Nel 1355 il castello si ribella; Gubbio lo assedia, lo prende e vi mette una guarnigione con un capitano. La torre poligonale è documentata, il punto esatto in cui è messa qui è ipotetico.'}]},
 {id:'biscina', nome:'Castello di Biscina', ll:[43.2106,12.58653], imp:14, parti:[['corpo','6517',12,{piatto:1}],['torre',{c:[13,1],d:[10,10]},24],['torre',{c:[11,17],d:[7,7]},15,{tetto:1}]], fasi:[
  {da:0,t:'Feudo dei conti di Coccorano, sul Chiascio tra Gubbio, Perugia e Assisi. Le origini non sono note. Due torri: una ancora intera con i merli, dell’altra resta una parte.'},
  {da:1258,nome:'Castello di Biscina, sottomesso a Perugia',t:'Un anno dopo Petroia tocca a Biscina: nel 1258 anche questo castello di Ugolino di Coccorano riconosce Perugia.'},
  {da:1383,nome:'Castello di Biscina, dei Gabrielli',t:'Nel 1383 passa ai Gabrielli di Gubbio.'}]},
 {id:'carbonana', nome:'Castello di Carbonana', ll:[43.3761,12.4669], imp:14, rot:18, parti:[['corpo','5286',12,{merli:1}],['torre',{c:[-8,3],d:[8.5,8.5]},23],['torre',{c:[13,-1],r:4.6},17,{f:[2]}]], fasi:[
  {da:0,t:'La notizia più antica è del 1192: il papa lo conferma al vescovo di Gubbio. Lo tennero poi i Gabrielli. Domina la valle dell’Assino.'},
  {da:1350,nome:'Castello di Carbonana, ribelle',t:'Nel 1350 si ribella a Gubbio con Camporeggiano, Cantiano e Pergola. Verso il 1420–30 passa ai Porcelli.'},
  {da:1600,t:'La torre rotonda e l’ampliamento a sud sono dei Porcelli, tra Cinquecento e Seicento: negli anni del gioco non ci sono.'}]},
 {id:'colmollaro', nome:'Castello di Colmollaro', ll:[43.2658,12.6594], imp:13, parti:[['cinta','9115',6.5],['torre',{c:[13,-13],d:[8,8]},25],['corpo',{c:[-4,1],d:[23,8]},7.5]], fasi:[
  {da:0,nome:'Colmollaro',t:'Nel 1191 è documentata la chiesa di Sant’Angelo di Colmollaro. Il castello è nominato solo nel secondo Trecento: qui prima di allora la torre è un’ipotesi.'},
  {da:1360,t:'Castello dei Raffaelli, ghibellini. Vi si prepara il ritorno dei fuoriusciti: nel 1380 gli ambasciatori del Comune vengono derubati e incatenati. Che Dante vi sia stato ospite di Bosone è tradizione.',prova:'ipo'}]},
 {id:'castiglione', nome:'Castiglione Aldobrando', ll:[43.2814,12.4858], imp:12, parti:[['torre','9659',14,{tetto:1}],['corpo','4819',6.5],['corpo','4820',6],['corpo','9658',7.5]], fasi:[
  {da:0,t:'Documentato dal 1163, conteso per decenni tra i signori di Ascagnano, il capitolo della cattedrale e Perugia. Pianta di oggi: quanto sia medievale non è noto.'}]},
 {id:'magrano', nome:'Castello di Magrano', ll:[43.2474,12.6368], imp:13, parti:[['corpo',{c:[4,11],d:[18,10]},7,{f:[0]}],['corpo','3350',6],['corpo','7001',10,{piatto:1,f:[1]}],['torre',{c:[4,11],d:[18,10]},20,{tetto:1,f:[1]}]], fasi:[
  {da:1277,nome:'Villa di Magrano',t:'La località è documentata nel 1277. Ancora nel 1368 un atto la chiama «villa», cioè un abitato senza difese.'},
  {da:1370,a:1384,t:'Alla fine del 1384 è già un «fortilitium», cioè un luogo fortificato. Nel 1391 il suo signore si schiera contro i Montefeltro: il castello tiene, e a farne le spese è il mulino. Data d’inizio dei lavori ipotetica.'}]},
 {id:'baccaresca', nome:'Castello di Baccaresca', ll:[43.2920,12.7010], imp:12, parti:[['corpo','8145',11,{piatto:1}],['torre','3011',16]], fasi:[
  {da:0,t:'Le notizie risalgono al XII secolo secondo le guide. Sorveglia la strada verso Fabriano.'},
  {da:1389,nome:'Castello di Baccaresca, custodito dal Comune',t:'Nel 1389 è registrato il primo capitano di custodia. Nel 1406 passa ai Della Branca.'}]},
 {id:'branca', nome:'Castello di Branca', ll:[43.27186,12.69419], imp:13, parti:[['corpo','c0',8],['corpo','c1',8.5,{piatto:1}],['corpo','c2',7],['corpo','c3',6],['corpo','c4',6],['corpo','c5',5],['torre',{c:[-13,25],d:[6.5,6.5]},17]], fasi:[
  {da:0,t:'Una proprietaria è forse ricordata nel 1147. Era un castello diviso tra molti condomini, i signori della Branca.'},
  {da:1275,nome:'Castello di Branca, del Comune',t:'Nel 1275 il Comune di Gubbio completa l’acquisto della signoria.'},
  {da:1390,nome:'Castello di Branca, dopo l’attacco',t:'Assalito nel 1390, ne esce danneggiato. Qui i danni non si vedono: non si sa quali furono.'}]},
 {id:'alfiolo', nome:'Santa Maria d’Alfiolo', ll:[43.3144,12.6259], imp:14, rot:40, parti:[['corpo','0177',8.5],['corpo','8347',5],['torre',{c:[4,22],d:[8,8]},20,{f:[1]}]], fasi:[
  {da:0,prova:'ipo',t:'Abbazia di Santa Maria, nella piana verso Padule. L’origine come castello intorno al Mille è riportata senza un documento sicuro.'},
  {da:1382,nome:'Castel d’Alfiolo',t:'La torre è un’aggiunta militare del 1382; dopo quella data i documenti usano la parola «fortilitium».'}]},
 {id:'colpalombo', nome:'Castello di Colpalombo', ll:[43.2490,12.6140], imp:13, parti:[['cinta',null,5],['corpo','0659',8.5],['corpo','0660',8],['corpo','0656',7],['corpo','0657',6.5],['corpo','0655',6.5],['corpo','0654',7.5],['corpo','3525',6],['torre',{c:[4,-18],d:[6,6]},16],['torre',{c:[-52,-16],d:[5,5]},9]], fasi:[
  {da:0,t:'Borgo murato, documentato nel 1163 come castrum. Restano le basi delle torri, tratti di mura e la porta. Le case sono quelle di oggi, semplificate.'}]},
 {id:'ghigiano', nome:'Castello di Ghigiano', ll:[43.27811,12.60575], imp:12, parti:[['corpo','c0',9],['corpo','c1',8],['corpo','c2',10],['corpo','c3',7]], fasi:[
  {da:0,t:'Nel 1191 il papa conferma il «castrum Gagiani» al monastero di San Donato di Pulpiano. Oggi è in parte restaurato e in parte abbandonato.'}]},
 {id:'caresto', nome:'Castello di Caresto', ll:[43.21408,12.62200], imp:13, parti:[['cinta',{c:[4,2],d:[42,34]},6],['corpo','c0',7],['corpo','c1',6],['torre',{c:[14,10],d:[7,7]},19,{f:[2,3]}],['torre',{c:[-15,-13],d:[4,4]},10,{f:[2,3]}],['torre',{c:[23,-13],d:[4,4]},10,{f:[2,3]}]], fasi:[
  {da:0,t:'Di fronte a Biscina, sull’altro lato del Chiascio. La cinta è ipotetica: oggi restano pochi ruderi.'},
  {da:1350,a:1350,rovina:1,nome:'Castello di Caresto, distrutto',t:'Abbattuto intorno al 1350, mentre Giovanni Gabrielli si impadronisce di Gubbio.'},
  {da:1352,a:1377,t:'Di nuovo in piedi dal 1352. Nel 1377 riceve altre difese: due torri piccole e una maggiore. La posizione delle torri è ipotetica.'},
  {da:1414,t:'Ricostruito ancora nel 1414, su richiesta degli abitanti.'}]},
 {id:'camporeggiano', nome:'Castello di Camporeggiano', ll:[43.33102,12.41264], imp:13, parti:[['cinta',{c:[0,0],d:[48,30]},7],['torre',{c:[-15,5],d:[8,8]},19],['corpo',{c:[9,4],d:[20,9]},8]], fasi:[
  {da:0,t:'Nel 1057 i Gabrielli donano la «villa de Camporiano» a Fonte Avellana; nel 1139 sono nominati i castelli del monastero di San Bartolomeo. Pianta del tutto ipotetica: oggi restano muri nel bosco e il catasto non li segna.'},
  {da:1326,nome:'Castello di Camporeggiano, del Comune',t:'Dal 1326 dipende da Gubbio, che vi tiene un capitano e un notaio. Nel 1350 si ribella. Pianta ipotetica.'},
  {da:1900,rovina:1,nome:'Castello di Camporeggiano, ruderi',t:'Ruderi in mezzo al bosco, sopra l’abbazia.'}]},
 {id:'montelovesco', nome:'Castello di Montelovesco', ll:[43.3080,12.4188], imp:13, parti:[['cinta',null,5.5],['corpo','5554',9,{piatto:1}],['torre',{c:[-14,12],d:[7,7]},17],['corpo','6539',7.5],['corpo','6538',7],['corpo','7232',6.5],['corpo','6541',6],['corpo','6542',6],['corpo','6543',5.5],['corpo','7234',5.5]], fasi:[
  {da:0,nome:'Mons Episcopi (Montelovesco)',t:'«Monte del vescovo», confermato a Gubbio nel 1163, 1191 e 1211. Distrutto una prima volta nel 1217: non è mostrato, perché la durata non è nota.'},
  {da:1259,rovina:1,nome:'Montelovesco, da demolire',t:'La pace del 1259 con Perugia impone di radere al suolo il castello. Che sia avvenuto davvero è un’ipotesi.'},
  {da:1282,a:1310,t:'Nel 1282 il Comune ne riprende la giurisdizione; nel 1310 il vescovo vi ha un palazzo. Cinta, porta ogivale e case trecentesche si conservano. Le case sono quelle di oggi, semplificate.'}]},
 {id:'assino', nome:'Sant’Angelo d’Assino', ll:[43.37365,12.46029], imp:12, parti:[['cinta',null,5],['torre','c2',18],['corpo','c0',6.5],['corpo','c1',7]], fasi:[
  {da:0,t:'Fortilizio del vescovo sulla valle dell’Assino. Oggi restano la torre e parte della chiesa.'},
  {da:1300,nome:'Sant’Angelo d’Assino, del Comune',t:'Nel Trecento lo sorveglia un capitano mandato da Gubbio: se ne conosce uno del 1376. La cinta è ipotetica.'}]}
];
/* in qualità alta i castelli com'è oggi (tools/blender/castelli.py); Alfiolo e Sant'Angelo d'Assino non hanno foto di riferimento e restano generati.
   Vale per le fasi con le stesse parti di oggi: non si ricostruisce un aspetto d'epoca immaginato. */
if (window.QUALITA && window.QUALITA.livello === 'alta') for (const c of window.CASTELLI) { if (['alfiolo', 'assino'].includes(c.id)) continue;
  const insieme = n => c.parti.map((p, i) => !p[3] || !p[3].f || p[3].f.includes(n) ? i : '').join(), u = c.fasi.length - 1;
  c.fasi.forEach((f, n) => { if (!f.rovina === !c.fasi[u].rovina && insieme(n) === insieme(u)) f.glb = 'c_' + c.id; }); }
/* Nominati nel repertorio di F. Raggetti sui castelli in rovina, con toponimo ancora esistente: qui solo il nome */
window.LUOGHI.push(...[['Castello di Febino',43.2265,12.5154],['Pisciano',43.3502,12.4577],['Montanaldo',43.3138,12.5066],['Monteleto',43.3806,12.5096],['San Benedetto Vecchio',43.4311,12.4613],['Torre dei Calzolari',43.2954,12.6656]].map(([nome,a,b])=>({nome:nome+' (da ricostruire)',ll:[a,b],imp:2})));

/* Nomi antichi di vie, piazze e parti della città. oggi: nome in OpenStreetMap (dati.js), oppure pos [x, y] per i luoghi senza via.
   prova: doc = nome attestato in quel periodo; ipo = nome più vecchio dell'attuale, ma non si sa da quando.
   Le vie che non sono qui compaiono come «oggi …»: il nome medievale non è noto. */
window.VIE = [
 {oggi:'Piazza Quaranta Martiri',pos:[-120,-105],imp:7,nomi:[
  {da:0,nome:'Campus mercatalis',prova:'ipo',t:'Il nome è attestato per il Duecento: prima è un’ipotesi.'},
  {da:1200,fino:1300,nome:'Campus mercatalis',prova:'doc',t:'Nel Duecento è un’area sterrata per il mercato degli animali, all’inizio fuori dalle mura.'},
  {da:1300,nome:'Campus mercatalis',prova:'ipo',t:'Resta la piazza del mercato; che il nome sia ancora questo è un’ipotesi.'}]},
 {oggi:'davanti al Duomo',pos:[112,73],imp:7,nomi:[{da:1203,fino:1476,nome:'Platea communis',prova:'doc',t:'La piazza del Comune tra cattedrale e palazzo comunale, in documenti del 1203. Perde importanza con i palazzi decisi nel 1321; dal 1476 il suo posto è preso dal Palazzo Ducale.'}]},
 {oggi:'Piazza Giordano Bruno',pos:[-238,177],imp:5,nomi:[{da:0,nome:'Piazza San Martino',prova:'ipo',t:'Nome ancora in uso, dalla prima chiesa dedicata a San Martino. Da quando si chiami così non è noto.'}]},
 {oggi:'Largo del Bargello',pos:[-123,155],imp:4,nomi:[{da:1274,nome:'Fonte di San Giuliano',prova:'doc',t:'La fonte è documentata nel 1274 e non è ancora modellata. La Fontana dei Matti è del Cinquecento.'}]},
 {oggi:'Via Savelli Della Porta',imp:4,nomi:[{da:0,nome:'Via delle Fonti',prova:'ipo',t:'Vecchio nome riportato in Studi Etruschi. Il legame con «Fontaule» (1146 e 1180) è un’ipotesi di quello studio.'}]},
 {oggi:'Via Camillo Benso Conte di Cavour',imp:4,nomi:[{da:0,nome:'Via della Dogana',prova:'ipo',t:'Nome precedente secondo Key to Umbria, senza indicazione del periodo.'}]},
 {oggi:'Via Nicola Vantaggi',imp:4,nomi:[{da:0,nome:'Via Gabrielli',prova:'ipo',t:'Nome precedente, da non confondere con la via Gabrielli di oggi. Il palazzo con la torre è legato alla famiglia per tradizione.'}]},
 {oggi:'Via Federico da Montefeltro',imp:4,nomi:[{da:1480,nome:'Via Ducale',prova:'ipo',t:'Nome precedente: può valere solo dopo il Palazzo Ducale.'}]},
 {oggi:'Piazza Oderisi',imp:3,nomi:[{da:1359,nome:'Piazza Sant’Antonio',prova:'ipo',t:'La chiesa di Sant’Antonio Abate è documentata nel 1359; la piazza prende forma dal Cinquecento.'}]},
 {oggi:'Via delle Conce',imp:3,nomi:[{da:0,nome:'Via delle Conce',prova:'ipo',t:'Il nome ricorda la concia delle pelli lungo il Camignano. Attività medievale, data del nome non nota.'}]},
 {oggi:'Via dei Battilana',imp:3,nomi:[{da:0,nome:'Via dei Battilana',prova:'ipo',t:'Il nome ricorda i lavoranti della lana. Attività medievale, data del nome non nota.'}]},
 {pos:[-245,270],imp:9,zona:1,nomi:[{da:0,fino:1290,nome:'Vicus Ultra Aquam',prova:'doc',t:'Il borgo oltre il Camignano, cresciuto tra IX e XII secolo.'},{da:1290,nome:'Quartiere di San Martino',prova:'doc',t:'Uno dei quattro quartieri, di fine Duecento. L’anno esatto è indicativo.'}]},
 {pos:[-75,5],imp:9,zona:1,nomi:[{da:0,fino:1290,nome:'Vicus Platee',prova:'doc',t:'Il nucleo attorno alla prima cattedrale e poi a San Giovanni.'},{da:1290,nome:'Quartiere di San Giuliano',prova:'doc',t:'La parte sotto l’attuale via dei Consoli.'}]},
 {pos:[170,-330],imp:9,zona:1,nomi:[{da:0,fino:1290,nome:'Vicus Griconie',prova:'doc',t:'Piccolo nucleo presso l’abbazia di San Pietro, tra vigne e alberi. La posizione qui è indicativa.'},{da:1290,nome:'Quartiere di San Pietro',prova:'doc',t:'La parte sotto l’attuale via XX Settembre.'}]},
 {pos:[300,-90],imp:9,zona:1,nomi:[{da:1290,nome:'Quartiere di Sant’Andrea',prova:'doc',t:'La parte sopra l’attuale via XX Settembre, con il Duomo.'}]}
];

/* Case riconoscibili sulle foto delle vie (Wikimedia Commons, categoria Streets in Gubbio). p: un punto dentro la casa.
   L'aspetto di oggi viene dalle foto; a quale lotto del catasto corrisponda ogni casa è una STIMA; l'aspetto antico è IPOTESI.
   pi piani, tx finestre medievali dal Trecento, oggi finestre dopo il 1750, int intonaco dopo il 1750, torre true = casa-torre rimasta. */
window.FACCIATE = [
 {p:[-19,100],nome:'Palazzo intonacato di giallo',pi:4,oggi:'cornice',int:'#dfb75c',t:'Oggi: quattro piani, intonaco giallo, finestre con cornice in pietra.'},
 {p:[-25,104],nome:'Palazzo intonacato di giallo',pi:4,oggi:'cornice',int:'#dfb75c',t:'Oggi: quattro piani, intonaco giallo, finestre con cornice in pietra.'},
 {p:[-32,108],nome:'Palazzo giallo con balcone',pi:4,oggi:'cornice',int:'#dfb75c',balcone:1,t:'Oggi: portone con balcone su mensole, probabilmente barocco. Prima del Settecento la facciata è ipotetica.'},
 {p:[-14,96],nome:'Casa con bottega',pi:3,oggi:'verde',t:'Oggi: muro in pietra, persiane grigie, negozio al piano terra.'},
 {p:[-37,114],nome:'Casa in pietra',pi:3,oggi:'cornice',t:'Oggi: finestre rettangolari con cornice.'},
 {p:[-44,121],nome:'Casa alta in pietra chiara',pi:4,oggi:'cornice',tinta:'#e6dfd0',t:'Oggi: quattro piani in pietra chiara, portoni ad arco, finestre rettangolari.'},
 {p:[-51,123],nome:'Casa in pietra chiara',pi:4,oggi:'cornice',tinta:'#ded6c5',t:'Oggi: pietra chiara e finestre rettangolari.'},
 {p:[-15,73],nome:'Casa d’angolo sulla piazza',pi:3,tx:'archi',oggi:'archi',t:'Oggi: grandi finestre ad arco verso la piazza. Che fossero così già nel Trecento è un’ipotesi.'},
 {p:[-28,83],nome:'Casa con botteghe',pi:3,oggi:'cornice',t:'Oggi: portoni ad arco, un arco murato, finestre con cornice.'},
 {p:[-35,86],nome:'Palazzo con le file di archi',pi:4,tx:'archi',oggi:'archi',t:'Oggi: due file di finestre ad arco una accanto all’altra. Sono forme medievali; l’anno di costruzione non è noto.'},
 {p:[-42,91],nome:'Palazzo con le file di archi',pi:4,tx:'archi',oggi:'archi',t:'Oggi: due file di finestre ad arco una accanto all’altra. Sono forme medievali; l’anno di costruzione non è noto.'},
 {p:[-50,98],nome:'Palazzo in pietra',pi:4,oggi:'cornice',t:'Oggi: quattro piani, finestre rettangolari con cornice.'},
 {p:[-59,105],nome:'Casa in pietra',pi:4,oggi:'cornice',t:'Oggi: portoni ad arco e finestre rettangolari.'},
 {p:[-69,113],nome:'Casa in pietra',pi:3,oggi:'cornice',t:'Oggi: più bassa, addossata alla torre.'},
 {p:[-81,122],nome:'Casa in pietra',pi:3,oggi:'cornice',t:'Oggi: casa in pietra accanto alla torre.'},
 {p:[-88,128],nome:'Case basse a schiera',pi:3,oggi:'cornice',t:'Oggi: fila bassa e regolare che segue la curva.'},
 {p:[-93,133],nome:'Case basse a schiera',pi:3,oggi:'cornice',t:'Oggi: fila bassa e regolare che segue la curva.'},
 {p:[-101,137],nome:'Case basse a schiera',pi:3,oggi:'cornice',t:'Oggi: fila bassa e regolare che segue la curva.'},
 {p:[-105,143],nome:'Case basse a schiera',pi:3,oggi:'cornice',t:'Oggi: fila bassa e regolare che segue la curva.'},
 {p:[-99,-47],nome:'Casa gialla su via Piccardi',pi:2,oggi:'marrone',int:'#e3bd6c',t:'Oggi: due piani, intonaco giallo, persiane marroni.'},
 {p:[-103,-40],nome:'Casa gialla su via Piccardi',pi:2,oggi:'marrone',int:'#e3bd6c',t:'Oggi: due piani, intonaco giallo, persiane marroni.'},
 {p:[-60,-6],nome:'Case in pietra di via Piccardi',pi:2,oggi:'cornice',t:'Oggi: due piani in pietra, porte ad arco e archi murati.'},
 {p:[-55,0],nome:'Case in pietra di via Piccardi',pi:2,oggi:'cornice',t:'Oggi: due piani in pietra, porte ad arco, accanto al giardino.'}];
/* Giardino visto nelle foto subito a sud del passaggio coperto di via Piccardi. Posizione stimata; prima di oggi è un'ipotesi (orto cintato). */
window.GIARDINI = [{nome:'Giardino di via Piccardi',da:1250,h:1.7,muro:[[-47.6,1.9],[-37.2,15.1]],alberi:[[-50,6,2.1],[-46.5,10,1.8],[-43,14.5,2.2]]},
  {nome:'Giardino in cima a via Remosetti',da:1750,h:2,muro:[[-99.8,202],[-106.2,185.2]],alberi:[[-96,200,2.1],[-98.5,194,2.2],[-100.5,188,2]]}]; // muro lungo la via (OpenStreetMap); piante, altezze ed epoca ipotetiche
/* Ponticello con ringhiera in via Galeotti: esiste (foto), posizione stimata, ringhiera moderna. */
window.PONTICELLI = [{via:/Galeotti/,vicino:[30,83],da:1750}];

/* Retro del Palazzo dei Consoli. Il corpo a L (circa 10 x 9 m) e il collegamento largo 4 m che lo unisce al palazzo sono nel catasto;
   che sotto il collegamento si passi, le altezze e le date sono IPOTESI. In OpenStreetMap via Gattapone gli gira accanto a nord:
   qui è scostata di circa un metro dal muro. Coordinate in decimetri, come in dati.js. */
{ const D = window.DATI, via = D.strade.find(s => s.n === 'Via Gattapone');
  D.case.push({ z: 'consoli', p: [-144, 522, -189, 440, -129, 409, -92, 461, -79, 485] }, { z: 'consoli', p: [-92, 461, -129, 409, -95, 388, -58, 441] });
  D.volte.push({ n: '', p: [-71, 457, -115, 392] });
  D.strade.push({ d: 1, s: 1, p: [-70, 532, -55, 490, -75, 451, -112, 398, -150, 376, -185, 374] });
  for (let i = 0; i < via.p.length; i += 2) { if (via.p[i] === -114 && via.p[i + 1] === 515) { via.p[i] = -109; via.p[i + 1] = 527; } if (via.p[i] === -70 && via.p[i + 1] === 525) via.p[i + 1] = 532; } }
window.FACCIATE.push({p:[-14,46],nome:'Corpo sul retro del Palazzo dei Consoli',da:1346,pi:3,oggi:'cornice',fonte:'pianta',t:'La pianta è nel catasto. Altezza, data e finestre sono stimate. Sotto il collegamento con il palazzo il prototipo apre un passaggio: è un’ipotesi.'});

/* Torri rimaste: posizione da lotti quadrati di circa 5 m nel catasto, confrontati con foto dall'alto. alt = metri dal suolo, STIMATI dalle foto; piatto = senza tetto.
   Le date sono ipotesi: si sa solo che sono medievali. */
window.FACCIATE.push(
 {p:[-71,116],nome:'Casa-torre di via dei Consoli',torre:1,da:1200,alt:22,pi:6,tinta:'#e4ddcf',t:'Torre rimasta, coperta da un tetto. Altezza stimata, circa 22 m; anno di costruzione non noto.'},
 {p:[-69,143],nome:'Torre alta di via dei Consoli',torre:1,piatto:1,da:1200,alt:26,pi:8,tinta:'#ddd8cd',t:'Torre rimasta, senza tetto, dietro le case a monte della via. Altezza stimata, circa 26 m; anno di costruzione non noto. A quale famiglia appartenesse non risulta dalle fonti consultate.'});
window.VIE.push({oggi:'Torre detta dei Gabrielli',pos:[-212,326],imp:6,nomi:[]},{oggi:'Torre alta di via dei Consoli',pos:[-69,143],imp:5,nomi:[]});

/* San Martino. La torre dei Gabrielli è triangolata da tre foto (Umbrian town, veduta 15 e 38 su Commons) e cade su un lotto quadrato di 4,5 x 5,4 m del catasto,
   su via Gabrielli, dentro un grande palazzo. Key to Umbria dà l'indirizzo via Vantaggi 25: le due cose non coincidono, da chiarire sul posto. */
{ const t='Grande complesso su via Gabrielli, con la torre inglobata. Key to Umbria lo data alla fine del Duecento e ricorda tre grandi portali oggi murati; dà però l’indirizzo via Vantaggi 25, che non coincide con la torre vista nelle foto. Il legame con i Gabrielli è tradizione. Altezze stimate.';
  for (const p of [[-198,337],[-200,330],[-202,320],[-207,318],[-207,310]]) window.FACCIATE.push({p,nome:'Palazzo detto dei Gabrielli',da:1285,pi:4,oggi:'cornice',tinta:'#ddd5c4',portali:1,t});
  window.FACCIATE.push(
   {p:[-212,325],nome:'Torre detta dei Gabrielli',torre:1,piatto:1,da:1200,alt:35,pi:10,tinta:'#e2ddd2',t:'Secondo Key to Umbria è la torre medievale più alta rimasta a Gubbio. Posizione ricavata da tre foto e dal catasto; altezza stimata, circa 35 m; data ipotetica. Il legame con i Gabrielli è tradizione.'},
   {p:[-139.5,341],nome:'Torre di San Luca',torre:1,da:1300,alt:11,pi:3,t:'Apparteneva al monastero di San Luca, che secondo Key to Umbria lasciò il posto al parco Ranghiasci verso il 1830. Pianta dal catasto; altezza e data stimate.'},
   {p:[-156,367],nulla:1},{p:[-149,360],nulla:1}); } // questi due lotti sono il Ponte Coperto
/* Ponte Coperto: galleria in mattoni su due arcate, vista in due foto; pianta dal catasto, altezze stimate. Nasce con il parco Ranghiasci (circa 1830-1841). */
window.PONTE_COPERTO = {a:[-159.4,372.9],b:[-142.9,360.1],largo:4,da:1840};
window.PONTI_FUORI = [[-155,411]]; // ponte di Santa Croce, fuori Porta Metauro: posizione OpenStreetMap, forma ed epoca ipotetiche
window.VIE.push({oggi:'Ponte Coperto',pos:[-152,363],imp:5,da:1840,nomi:[]},{oggi:'Ponti dell’Abbondanza',pos:[-135,61],imp:5,nomi:[]},{oggi:'Torre di San Luca',pos:[-139.5,341],imp:4,nomi:[]});
