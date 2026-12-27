/* Missione principale, capitolo 1: la difesa del 1151. La battaglia contro la lega è tradizione [T];
   Giovanni di Martino e il tratto di mura sono invenzione narrativa [I].
   Il passo è una prova (gioco/assedio_vista.js): superata, gli effetti in «vinta» mandano avanti il tempo. */
Gioco.missione({
  id: 'undici', titolo: 'Le undici città', tipo: 'principale', avvio: 'auto', anni: [1151, 1151], richiede: { conclusa: ['allarme'] },
  passi: [
    { id: 'difesa', testo: 'Difendi le mura del borgo', prova: 'assedio', vinta: [
      { valore: { Parte: 1 } }, { diario: 'Hai tenuto il tuo tratto di mura contro gli assalitori.' }, { fine: true },
      { salto: { anno: 1206, titolo: 'Cinquantacinque anni dopo', testo: 'Gubbio ha tenuto, ed è salita sul monte: duomo e palazzo del Comune stanno sulla piazza alta. Il nipote di Giovanni lavora ancora la terra di San Pietro.',
        protagonista: { nome: 'Martino di Ubaldo', eta: 16, mestiere: 'garzone di campo', aspetto: { tunica: '#7a5a34', cappuccio: '#5a3a2a', calze: '#4a4034', capelli: '#3a2414', barba: 0, testa: 'cappuccio', scala: .93, corporatura: .9 } },
        luogo: 'aia', scarto: [4, -6], avviso: 'Tuo padre ti chiama' } }
    ] }
  ],
  dialoghi: {}
});
