/* Schede delle armi: il comportamento, separato dall'aspetto. Valori di gioco, non storici.
   tiro: gittata in metri, mira a 10 m, secondi di ricarica. Negli altri: portata in metri; colpo = secondi dall'inizio dell'affondo in cui arriva la punta; pausa = riposo tra due colpi;
   mira = probabilità di andare a segno su chi non para; parata = probabilità di fermare un colpo frontale */
(typeof window !== 'undefined' ? window : globalThis).ARMI = {
  lancia: { portata: 1.9, durata: 1.0, colpo: .52, pausa: [1.2, 3.4], mira: .45, parata: .65, danno: 1 },
  forcone: { portata: 1.8, durata: 1.0, colpo: .52, pausa: [1.4, 3.6], mira: .35, parata: .25, danno: 1 },
  pugnale: { portata: 1.2, durata: 1.27, colpo: .6, pausa: [.9, 2.4], mira: .35, parata: 0, danno: 1 },
  /* dalla sella: più lunga; in carica il colpo pesa doppio */
  lanciaCavallo: { portata: 2.6, durata: 1.3, colpo: .65, pausa: [.8, 1.5], mira: .7, parata: .35, danno: 1 },
  balestra: { tiro: true, gittata: 40, durata: 1.8, colpo: 1.0, ricarica: [3.2, 4.8], mira: .5, danno: 2 }
};
/* chi porta che cosa: arma, arma di riserva nel corpo a corpo, resistenza e coraggio (perdite sopportate prima di scappare) */
(typeof window !== 'undefined' ? window : globalThis).TRUPPE = {
  fante: { arma: 'lancia', salute: 3, coraggio: [.45, .8], scudo: true },
  cavaliere: { arma: 'lanciaCavallo', salute: 4, coraggio: [.55, .85], scudo: true, cavallo: 4 },
  popolano: { arma: 'forcone', salute: 2, coraggio: [.25, .55] },
  balestriere: { arma: 'balestra', riserva: 'pugnale', salute: 2, coraggio: [.35, .65] }
};
