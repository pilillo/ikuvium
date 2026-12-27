// Suoni della battaglia, sintetizzati con Web Audio (nessun file audio).
// Uso:
//   const suoni = Suoni.crea();
//   document.addEventListener('pointerdown', () => suoni.sblocca(), { once: true });
//   suoni.evento('parata', 12, -0.4);   // nome, distanza in metri, destra/sinistra da -1 a 1
//   suoni.sottofondo(140);              // quanti stanno combattendo
//   suoni.muto(true);
(function () {
  'use strict';

  const NOMI = ['affondo', 'parata', 'colpito', 'caduta', 'tiro', 'ricarica', 'impatto', 'grido', 'fuga', 'corno', 'galoppo', 'fendente', 'pugno', 'pugno_parato', 'scarto', 'voce', 'a_terra'];

  const MAX_VOCI = 28;          // voci contemporanee in tutto
  const MAX_PER_NOME = 6;       // voci contemporanee dello stesso suono
  const INTERVALLO_MIN = 0.018; // secondi minimi tra due suoni uguali
  const DISTANZA_MAX = 180;     // oltre non si sente niente
  const DISTANZA_RIF = 12;      // fino a qui volume pieno

  // Il corno e le grida devono passare anche nella mischia.
  const PRIORITA = { corno: 4, grido: 1.6, caduta: 1.3, parata: 1, colpito: 1, impatto: 1, tiro: 0.9, affondo: 0.7, fuga: 0.8, galoppo: 1.4, ricarica: 0.5 };

  function caso(min, max) { return min + Math.random() * (max - min); }
  function varia(x, quanto) { return x * (1 + (Math.random() * 2 - 1) * quanto); }
  function scegli(lista) { return lista[Math.floor(Math.random() * lista.length)]; }
  function limita(x, min, max) { return Math.min(max, Math.max(min, x)); }

  function crea(opzioni) {
    opzioni = opzioni || {};
    let ctx = opzioni.contesto || null;
    let uscita = null, bus = null, rumore = null;
    let fondo = null, numeroFondo = 0, timerFondo = null;
    let silenzio = false;
    const voci = [];
    const ultimo = {};

    function prepara() {
      if (uscita) return;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
      }
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 12;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.2;
      uscita = ctx.createGain();
      uscita.gain.value = silenzio ? 0 : 0.9;
      bus = ctx.createGain();
      bus.gain.value = 0.8;
      bus.connect(comp);
      comp.connect(uscita);
      uscita.connect(ctx.destination);

      // Due secondi di rumore bianco, riusati da tutti i suoni.
      const n = Math.floor(ctx.sampleRate * 2);
      rumore = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = rumore.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }

    function sblocca() {
      prepara();
      if (ctx && ctx.state === 'suspended' && ctx.resume) ctx.resume();
      if (numeroFondo > 0) avviaFondo();
    }

    function muto(si) {
      silenzio = !!si;
      if (uscita) uscita.gain.setTargetAtTime(silenzio ? 0 : 0.9, ctx.currentTime, 0.05);
    }

    function pronto() {
      return uscita && ctx && ctx.state !== 'closed' && (ctx.state === 'running' || opzioni.contesto);
    }

    // --- Mattoni ---

    function sorgenteRumore(t, durata) {
      const s = ctx.createBufferSource();
      s.buffer = rumore;
      s.loop = true;
      s.loopStart = 0;
      s.loopEnd = rumore.duration;
      const inizio = Math.random() * (rumore.duration - 0.1);
      s.start(t, inizio);
      s.stop(t + durata + 0.05);
      return s;
    }

    function filtro(tipo, freq, q) {
      const f = ctx.createBiquadFilter();
      f.type = tipo;
      f.frequency.value = freq;
      if (q !== undefined) f.Q.value = q;
      return f;
    }

    // Inviluppo percussivo su un guadagno: attacco breve, discesa esponenziale.
    function inviluppo(g, t, picco, attacco, discesa) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(picco, t + attacco);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attacco + discesa);
    }

    function oscillatore(tipo, freq, t, durata) {
      const o = ctx.createOscillator();
      o.type = tipo;
      o.frequency.setValueAtTime(freq, t);
      o.start(t);
      o.stop(t + durata + 0.05);
      return o;
    }

    // Colpo metallico: parziali non armonici che si spengono a velocità diverse.
    function metallo(dest, t, base, durata, volume) {
      const rapporti = [1, 2.76, 5.40, 8.93, 13.34];
      rapporti.forEach((r, i) => {
        const o = oscillatore('sine', varia(base * r, 0.02), t, durata);
        const g = ctx.createGain();
        inviluppo(g, t, volume / (1 + i * 0.8), 0.001, durata / (1 + i * 0.6));
        o.connect(g); g.connect(dest);
      });
    }

    // Tonfo: seno che scende di tono più un po' di rumore scuro.
    function tonfo(dest, t, freq, durata, volume) {
      const o = oscillatore('sine', freq * 1.8, t, durata);
      o.frequency.exponentialRampToValueAtTime(freq, t + durata * 0.5);
      const g = ctx.createGain();
      inviluppo(g, t, volume, 0.004, durata);
      o.connect(g); g.connect(dest);
      const r = sorgenteRumore(t, durata);
      const f = filtro('lowpass', freq * 6, 0.7);
      const gr = ctx.createGain();
      inviluppo(gr, t, volume * 0.6, 0.002, durata * 0.6);
      r.connect(f); f.connect(gr); gr.connect(dest);
    }

    function soffio(dest, t, da, a, durata, volume, q) {
      const r = sorgenteRumore(t, durata);
      const f = filtro('bandpass', da, q || 1.2);
      f.frequency.setValueAtTime(da, t);
      f.frequency.exponentialRampToValueAtTime(a, t + durata);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume, t + durata * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
      r.connect(f); f.connect(g); g.connect(dest);
    }

    function clic(dest, t, freq, volume) {
      const r = sorgenteRumore(t, 0.03);
      const f = filtro('bandpass', freq, 4);
      const g = ctx.createGain();
      inviluppo(g, t, volume, 0.0005, 0.025);
      r.connect(f); f.connect(g); g.connect(dest);
    }

    // Voce umana grezza: dente di sega con vibrato attraverso tre formanti.
    const VOCALI = {
      a: [800, 1150, 2900], e: [450, 1900, 2600], o: [500, 850, 2800], u: [350, 700, 2500]
    };
    function voce(dest, t, altezza, durata, volume, vocale, panico) {
      const o = oscillatore('sawtooth', altezza, t, durata);
      o.frequency.linearRampToValueAtTime(altezza * (panico ? 1.35 : 1.15), t + durata * 0.3);
      o.frequency.linearRampToValueAtTime(altezza * (panico ? 1.1 : 0.85), t + durata);
      const lfo = oscillatore('sine', caso(5, 7), t, durata);
      const lfoG = ctx.createGain();
      lfoG.gain.value = altezza * 0.025;
      lfo.connect(lfoG); lfoG.connect(o.frequency);
      const ruvido = sorgenteRumore(t, durata);
      const ruvidoG = ctx.createGain();
      ruvidoG.gain.value = 0.25;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume, t + 0.06);
      g.gain.setValueAtTime(volume * 0.85, t + durata * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + durata);
      const formanti = VOCALI[vocale];
      formanti.forEach((f, i) => {
        const bp = filtro('bandpass', varia(f, 0.06), 8 + i * 2);
        const fg = ctx.createGain();
        fg.gain.value = [1, 0.5, 0.25][i];
        o.connect(bp); ruvido.connect(ruvidoG); ruvidoG.connect(bp);
        bp.connect(fg); fg.connect(g);
      });
      g.connect(dest);
    }

    // --- I suoni ---
    // Ognuno scrive nel nodo dest a partire dal tempo t e restituisce la durata.

    const SUONI = {
      affondo(dest, t) {
        const d = caso(0.14, 0.26);
        soffio(dest, t, caso(2800, 4200), caso(500, 900), d, 0.55, 1.4);
        return d;
      },
      parata(dest, t) {
        const base = caso(520, 1100);
        const d = caso(0.35, 0.7);
        metallo(dest, t, base, d, 0.35);
        clic(dest, t, caso(3000, 5000), 0.9);
        // A volte la lama striscia sull'altra.
        if (Math.random() < 0.35) soffio(dest, t + 0.01, 6000, 2500, 0.12, 0.25, 6);
        return d;
      },
      colpito(dest, t) {
        const d = caso(0.12, 0.2);
        tonfo(dest, t, caso(80, 130), d, 0.9);
        // Maglia di ferro che tintinna.
        if (Math.random() < 0.6) {
          for (let i = 0; i < 4; i++) clic(dest, t + caso(0.005, 0.08), caso(5000, 8000), 0.18);
        }
        return d + 0.05;
      },
      caduta(dest, t) {
        const d = caso(0.35, 0.5);
        tonfo(dest, t, caso(48, 70), d, 1);
        tonfo(dest, t + caso(0.08, 0.16), caso(60, 90), d * 0.6, 0.5);
        // L'armatura e l'arma che sbattono a terra.
        const pezzi = Math.floor(caso(2, 5));
        for (let i = 0; i < pezzi; i++) metallo(dest, t + caso(0.03, 0.25), caso(900, 2200), 0.12, 0.08);
        return d + 0.25;
      },
      tiro(dest, t) {
        // Corda che vibra e si smorza, più il fruscio della freccia.
        const d = caso(0.18, 0.3);
        const f0 = caso(110, 180);
        const o = oscillatore('triangle', f0 * 1.4, t, d);
        o.frequency.exponentialRampToValueAtTime(f0, t + 0.03);
        const lp = filtro('lowpass', 3000, 2);
        lp.frequency.setValueAtTime(3000, t);
        lp.frequency.exponentialRampToValueAtTime(400, t + d);
        const g = ctx.createGain();
        inviluppo(g, t, 0.7, 0.001, d);
        o.connect(lp); lp.connect(g); g.connect(dest);
        clic(dest, t, 1800, 0.6);
        soffio(dest, t + 0.02, 5000, 2000, 0.18, 0.18, 3);
        return d;
      },
      ricarica(dest, t) {
        // Cricchetto della balestra.
        const scatti = Math.floor(caso(6, 11));
        const passo = caso(0.05, 0.075);
        for (let i = 0; i < scatti; i++) clic(dest, t + i * varia(passo, 0.15), varia(2600, 0.15), 0.9);
        clic(dest, t + scatti * passo + 0.06, 1400, 0.8);
        return scatti * passo + 0.12;
      },
      impatto(dest, t) {
        // Freccia che si pianta: schiocco secco e corpo basso.
        const d = caso(0.08, 0.14);
        clic(dest, t, caso(1200, 2000), 1);
        tonfo(dest, t, caso(150, 240), d, 0.55);
        if (Math.random() < 0.4) metallo(dest, t, caso(1500, 2500), 0.15, 0.12); // ha preso uno scudo
        return d + 0.05;
      },
      grido(dest, t) {
        const d = caso(0.45, 0.9);
        voce(dest, t, caso(105, 190), d, 0.8, scegli(['a', 'a', 'o', 'e']), false);
        return d;
      },
      fuga(dest, t) {
        // Passi di corsa irregolari, con un grido di paura a volte.
        const passi = Math.floor(caso(5, 9));
        let tt = t;
        for (let i = 0; i < passi; i++) {
          tonfo(dest, tt, caso(70, 110), 0.07, 0.45 * (1 - i / (passi + 2)));
          clic(dest, tt + 0.005, caso(600, 1000), 0.12);
          tt += caso(0.13, 0.19);
        }
        if (Math.random() < 0.5) voce(dest, t, caso(170, 260), caso(0.35, 0.6), 0.35, scegli(['a', 'u']), true);
        return tt - t + 0.1;
      },
      galoppo(dest, t) {
        // Una falcata sul selciato: tre zoccoli vicini, poi il quarto più forte.
        [0, 0.09, 0.17, 0.27].forEach((s, i) => {
          const q = t + s + caso(0, 0.012);
          tonfo(dest, q, caso(70, 100), 0.09, i === 3 ? 0.8 : 0.55);
          clic(dest, q, caso(1100, 1900), i === 3 ? 0.55 : 0.35);
        });
        return 0.42;
      },
      // La rissa a mani nude: niente ferro, solo stoffa, carne e assi.
      fendente(dest, t) { const d = caso(0.16, 0.22); soffio(dest, t, caso(900, 1300), 350, d, 0.3, 1); return d; },
      pugno(dest, t) { const d = caso(0.11, 0.16); tonfo(dest, t, caso(95, 140), d, 0.9); clic(dest, t, caso(700, 1100), 0.7); return d + 0.05; },
      pugno_parato(dest, t) { const d = caso(0.09, 0.13); tonfo(dest, t, caso(130, 180), d, 0.45); soffio(dest, t, 1500, 600, 0.1, 0.12, 1); return d + 0.05; },
      scarto(dest, t) { tonfo(dest, t, caso(70, 95), 0.08, 0.3); soffio(dest, t + 0.03, 1800, 900, 0.16, 0.1, 1); tonfo(dest, t + 0.2, caso(65, 90), 0.08, 0.25); return 0.32; },
      voce(dest, t) { const d = caso(0.16, 0.26); voce(dest, t, caso(95, 125), d, 0.35, scegli(['u', 'o']), false); return d; },
      a_terra(dest, t) { tonfo(dest, t, caso(48, 62), 0.35, 1); tonfo(dest, t + 0.12, caso(70, 95), 0.2, 0.4); clic(dest, t + 0.05, 500, 0.4); return 0.45; },
      corno(dest, t) {
        const d = caso(1.3, 1.9);
        const f0 = caso(98, 124);
        const lp = filtro('lowpass', 400, 3);
        lp.frequency.setValueAtTime(400, t);
        lp.frequency.linearRampToValueAtTime(2200, t + 0.25);
        lp.frequency.setValueAtTime(2200, t + d * 0.75);
        lp.frequency.exponentialRampToValueAtTime(500, t + d);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.45, t + 0.15);
        g.gain.setValueAtTime(0.4, t + d * 0.75);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        [1, 2, 3].forEach((armonica, i) => {
          const o = oscillatore('sawtooth', f0 * armonica * 0.94, t, d);
          o.frequency.linearRampToValueAtTime(f0 * armonica, t + 0.12);
          o.detune.value = caso(-6, 6);
          const og = ctx.createGain();
          og.gain.value = [1, 0.45, 0.2][i];
          o.connect(og); og.connect(lp);
        });
        const lfo = oscillatore('sine', 4.5, t, d);
        const lfoG = ctx.createGain();
        lfoG.gain.value = 0.03;
        lfo.connect(lfoG); lfoG.connect(g.gain);
        lp.connect(g); g.connect(dest);
        return d;
      }
    };

    // --- Gestione delle voci ---

    function liberaVoce(v) {
      const i = voci.indexOf(v);
      if (i >= 0) voci.splice(i, 1);
    }

    function zittisci(v) {
      const t = ctx.currentTime;
      v.gain.gain.cancelScheduledValues(t);
      v.gain.gain.setValueAtTime(v.gain.gain.value, t);
      v.gain.gain.linearRampToValueAtTime(0, t + 0.03);
      setTimeout(() => v.gain.disconnect(), 60);
      liberaVoce(v);
    }

    function evento(nome, distanza, destraSinistra) {
      if (!SUONI[nome] || !pronto() || silenzio) return false;
      distanza = Math.max(0, +distanza || 0);
      if (distanza > DISTANZA_MAX) return false;
      const t = ctx.currentTime;

      // Due suoni uguali troppo vicini nel tempo si confondono: ne basta uno.
      if (ultimo[nome] !== undefined && t - ultimo[nome] < INTERVALLO_MIN) return false;

      const volume = 1 / (1 + Math.pow(distanza / DISTANZA_RIF, 1.3));
      const priorita = (PRIORITA[nome] || 1) * volume;

      // Pulisci le voci già finite.
      for (let i = voci.length - 1; i >= 0; i--) if (voci[i].fine <= t) voci.splice(i, 1);

      const stessoNome = voci.filter(v => v.nome === nome);
      if (stessoNome.length >= MAX_PER_NOME) {
        const debole = stessoNome.reduce((a, b) => (a.priorita <= b.priorita ? a : b));
        if (debole.priorita >= priorita) return false;
        zittisci(debole);
      }
      if (voci.length >= MAX_VOCI) {
        const debole = voci.reduce((a, b) => (a.priorita <= b.priorita ? a : b));
        if (debole.priorita >= priorita) return false;
        zittisci(debole);
      }
      ultimo[nome] = t;

      // Catena della voce: suono -> volume -> aria (toglie gli acuti con la distanza) -> stereo.
      const gain = ctx.createGain();
      gain.gain.value = volume * varia(1, 0.12);
      const aria = filtro('lowpass', limita(18000 * Math.exp(-distanza / 45), 700, 18000), 0.5);
      gain.connect(aria);
      let ultimoNodo = aria;
      if (ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = limita(+destraSinistra || 0, -1, 1);
        aria.connect(pan);
        ultimoNodo = pan;
      }
      ultimoNodo.connect(bus);

      // Il suono arriva in ritardo con la distanza (340 m/s) e con un piccolo scarto casuale.
      const inizio = t + 0.005 + distanza / 340 + Math.random() * 0.01;
      const durata = SUONI[nome](gain, inizio);
      const v = { nome, priorita, gain, fine: inizio + durata + 0.1 };
      voci.push(v);
      setTimeout(() => { gain.disconnect(); liberaVoce(v); }, (v.fine - t) * 1000 + 200);
      return true;
    }

    // --- Sottofondo: il rumore della mischia ---

    function avviaFondo() {
      if (fondo || !pronto()) return;
      const t = ctx.currentTime;
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(bus);

      // Brusio di voci lontane.
      const brusio = ctx.createBufferSource();
      brusio.buffer = rumore; brusio.loop = true;
      const fv = filtro('bandpass', 550, 0.8);
      const gv = ctx.createGain(); gv.gain.value = 0.35;
      brusio.connect(fv); fv.connect(gv); gv.connect(g);

      // Passi e corpi che si spostano: rumore cupo.
      const passi = ctx.createBufferSource();
      passi.buffer = rumore; passi.loop = true;
      const fp = filtro('lowpass', 160, 0.7);
      const gp = ctx.createGain(); gp.gain.value = 0.9;
      passi.connect(fp); fp.connect(gp); gp.connect(g);

      // Ondeggiamenti lenti, perché una folla non è mai uniforme.
      const ondeggia = (param, freq, quanto) => {
        const o = ctx.createOscillator(); o.frequency.value = freq;
        const og = ctx.createGain(); og.gain.value = quanto;
        o.connect(og); og.connect(param); o.start(t);
        return o;
      };
      const lfo1 = ondeggia(gv.gain, 0.23, 0.12);
      const lfo2 = ondeggia(gp.gain, 0.37, 0.3);
      const lfo3 = ondeggia(fv.frequency, 0.11, 150);

      brusio.start(t, Math.random()); passi.start(t, Math.random());
      fondo = { g, sorgenti: [brusio, passi, lfo1, lfo2, lfo3] };
      regolaFondo();

      // Colpi lontani sparsi, più fitti quanto più gente combatte.
      timerFondo = setInterval(() => {
        if (!fondo || silenzio || numeroFondo <= 0) return;
        const prob = Math.min(0.9, numeroFondo / 120);
        if (Math.random() < prob) {
          evento(scegli(['parata', 'parata', 'colpito', 'grido', 'affondo']), caso(60, 150), caso(-1, 1));
        }
      }, 180);
    }

    function fermaFondo() {
      if (!fondo) return;
      const f = fondo;
      fondo = null;
      clearInterval(timerFondo);
      f.g.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      setTimeout(() => { f.sorgenti.forEach(s => s.stop()); f.g.disconnect(); }, 2000);
    }

    function regolaFondo() {
      if (!fondo) return;
      // Cresce come la radice: 200 uomini non fanno 200 volte il rumore di uno.
      const livello = numeroFondo > 0 ? 0.08 + 0.32 * Math.sqrt(Math.min(numeroFondo, 400) / 200) : 0;
      fondo.g.gain.setTargetAtTime(livello, ctx.currentTime, 0.6);
    }

    function sottofondo(quanti) {
      numeroFondo = Math.max(0, +quanti || 0);
      if (!pronto()) return;
      if (numeroFondo > 0) { avviaFondo(); regolaFondo(); }
      else fermaFondo();
    }

    // Per le prove: quante voci stanno suonando.
    function stato() {
      const t = ctx ? ctx.currentTime : 0;
      return { voci: voci.filter(v => v.fine > t).length, contesto: ctx ? ctx.state : 'assente', muto: silenzio };
    }

    if (opzioni.contesto) prepara();
    return { evento, sottofondo, muto, sblocca, stato, nomi: NOMI.slice() };
  }

  window.Suoni = { crea };
})();
