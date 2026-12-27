/* Motore di gioco: mondo, missioni, dialoghi, salti di tempo. Senza grafica: funziona anche in node.
   Il mondo (luoghi e persone) non dipende dalle missioni; ogni missione si registra da sé
   e si può aggiungere o togliere senza toccare il resto. Formati in gioco/LEGGIMI.md. */
(function (radice) {
'use strict';
const G = radice.Gioco = radice.Gioco || {};
const copia = o => JSON.parse(JSON.stringify(o));
G.mondi = []; G.missioni = [];
G.mondo = m => G.mondi.push(m);
G.missione = m => G.missioni.push(m);

/* unisce al mondo i luoghi e le persone che le missioni portano con sé */
const unisci = (mondo, missioni) => ({ luoghi: Object.assign({}, mondo.luoghi, ...missioni.map(m => m.luoghi)), persone: Object.assign({}, mondo.persone, ...missioni.map(m => m.persone)) });

G.creaMotore = function (mondo, missioni, salvato) {
  const { luoghi, persone } = unisci(mondo, missioni), perId = new Map(missioni.map(m => [m.id, m]));
  const nuovo = () => ({ mondo: mondo.id, anno: mondo.inizio.anno, protagonista: copia(mondo.inizio.protagonista), valori: Object.fromEntries((mondo.valori || []).map(v => [v, 0])), flag: {}, missioni: {}, seguita: null, diario: [], conosciuti: [], raggiunti: [], cavalcatura: false, cavallo: null, posto: null });
  const stato = salvato && salvato.mondo === mondo.id ? salvato : nuovo();
  /* una partita salvata sopravvive a missioni cambiate: un passo rinominato si segue («vecchi»), uno che non esiste più si azzera */
  for (const [id, s] of Object.entries(stato.missioni)) { const v = perId.has(id) && (perId.get(id).vecchi || {})[s.passo]; if (v) s.passo = v; }
  for (const [id, s] of Object.entries(stato.missioni)) if (perId.has(id) && s.passo && !perId.get(id).passi.some(p => p.id === s.passo)) delete stato.missioni[id];

  const di = m => stato.missioni[m.id] || { passo: null, conclusa: false };
  const chiave = (f, m) => f.includes('.') || !m ? f : m.id + '.' + f; // i flag di una missione restano suoi
  const inTempo = m => !m.anni || stato.anno >= m.anni[0] && stato.anno <= m.anni[1];
  /* condizioni, viste dalla missione m (null = mondo) */
  const vale = (se, m) => !se || (!se.flag || [].concat(se.flag).every(f => stato.flag[chiave(f, m)])) && (!se.senza || [].concat(se.senza).every(f => !stato.flag[chiave(f, m)]))
    && (!se.passo || [].concat(se.passo).includes(m && di(m).passo)) && (se.nuova === undefined || se.nuova === (!!m && !di(m).passo && !di(m).conclusa))
    && (se.conclusa === undefined || (se.conclusa === true ? !!m && di(m).conclusa : [].concat(se.conclusa).every(id => stato.missioni[id] && stato.missioni[id].conclusa)))
    && (se.cavallo === undefined || se.cavallo === stato.cavalcatura) && (!se.anni || stato.anno >= se.anni[0] && stato.anno <= se.anni[1]) && Object.entries(se.almeno || {}).every(([k, n]) => (stato.valori[k] || 0) >= n);
  const attiva = m => !!di(m).passo && !di(m).conclusa && inTempo(m);
  const aperta = m => !di(m).conclusa && inTempo(m) && (!!di(m).passo || vale(m.richiede, m));
  const passoDi = m => m.passi.find(p => p.id === di(m).passo);
  const attive = () => missioni.filter(attiva);
  const seguita = () => { const l = attive(), m = l.find(x => x.id === stato.seguita) || l.find(x => x.tipo === 'principale') || l[0]; return m ? { missione: m, passo: passoDi(m) } : null; };
  const scrivi = testo => stato.diario.push({ anno: stato.anno, testo });

  /* applica gli effetti e restituisce gli avvisi per l'interfaccia */
  function applica(effetti, m) {
    const eventi = [];
    for (const e of effetti || []) {
      if (e.flag) stato.flag[chiave(e.flag, m)] = true;
      if (e.valore) for (const [k, n] of Object.entries(e.valore)) { stato.valori[k] = (stato.valori[k] || 0) + n; eventi.push({ tipo: 'valore', nome: k, n }); }
      if (e.diario) { scrivi(e.diario); eventi.push({ tipo: 'diario' }); }
      if (e.cavalcatura !== undefined) { stato.cavalcatura = !!e.cavalcatura; stato.cavallo = null; eventi.push({ tipo: 'cavallo', ha: !!e.cavalcatura, luogo: typeof e.cavalcatura === 'string' ? e.cavalcatura : null }); }
      if (e.passo && m) { if (!di(m).passo) eventi.push({ tipo: 'inizio', titolo: m.titolo }); stato.missioni[m.id] = { passo: e.passo, conclusa: false }; eventi.push({ tipo: 'passo', testo: passoDi(m).testo }); }
      if (e.segui && m) stato.seguita = m.id; /* chi accetta un favore lo ha subito davanti */
      if (e.fine && m) { stato.missioni[m.id] = { passo: null, conclusa: true }; eventi.push({ tipo: 'fine', titolo: m.titolo }); }
      if (e.salto) { const s = e.salto, anni = s.anno - stato.anno; stato.anno = s.anno; stato.protagonista = { ...stato.protagonista, ...copia(s.protagonista || {}) }; if (!(s.protagonista && s.protagonista.eta !== undefined)) stato.protagonista.eta += anni; /* un discendente porta la sua età */ eventi.push({ tipo: 'salto', anni, ...s }); }
    }
    return eventi.concat(avvia());
  }
  /* le missioni con avvio "auto" partono appena possibile */
  function avvia() {
    const eventi = [];
    for (const m of missioni) if (m.avvio === 'auto' && !di(m).passo && aperta(m)) { stato.missioni[m.id] = { passo: m.passi[0].id, conclusa: false }; eventi.push({ tipo: 'inizio', titolo: m.titolo }); }
    return eventi;
  }

  /* che cosa ha da dire una persona: le missioni che la riguardano, altrimenti le parole di sempre */
  const argomenti = id => missioni.filter(aperta).map(m => { const d = m.dialoghi && m.dialoghi[id], i = d && d.inizi.find(x => vale(x.se, m)); return i && { missione: m, nodo: i.nodo }; }).filter(Boolean);
  const dialogoDi = (id, m) => m ? m.dialoghi[id] : persone[id].dialogo;
  function entra(id, m, idNodo) {
    const nodo = dialogoDi(id, m).nodi[idNodo], eventi = applica(nodo.fa, m);
    return { persona: id, missione: m, nodo: idNodo, testo: nodo.testo, risposte: (nodo.risposte || [{ testo: nodo.vai ? 'Continua' : 'Chiudi', vai: nodo.vai }]).filter(r => vale(r.se, m)), eventi };
  }
  const ordinaria = id => { const d = persone[id].dialogo, i = d && d.inizi.find(x => vale(x.se, null)); return i ? entra(id, null, i.nodo) : null; };
  function apri(id) {
    if (!stato.conosciuti.includes(id)) stato.conosciuti.push(id);
    const a = argomenti(id);
    if (!a.length) return ordinaria(id);
    if (a.length === 1) return entra(id, a[0].missione, a[0].nodo);
    return { persona: id, missione: null, testo: 'Di che cosa volete parlare?', risposte: [...a.map(x => ({ testo: x.missione.titolo, argomento: x })), { testo: 'Di niente.' }], eventi: [] };
  }
  function scegli(battuta, k) {
    const r = battuta.risposte[k]; if (!r) return { battuta, eventi: [] };
    const m = battuta.missione, eventi = applica(r.fa, m), poi = r.argomento ? entra(battuta.persona, r.argomento.missione, r.argomento.nodo) : r.vai ? entra(battuta.persona, m, r.vai) : null;
    return { battuta: poi, eventi: eventi.concat(poi ? poi.eventi : []) };
  }
  /* il protagonista è in un luogo: avanza ogni missione che lo aspettava lì */
  function arriva(idLuogo) {
    if (!stato.raggiunti.includes(idLuogo)) stato.raggiunti.push(idLuogo);
    return attive().flatMap(m => { const p = passoDi(m); return p.arrivo && p.arrivo.luogo === idLuogo ? applica(p.arrivo.fa, m) : []; });
  }
  /* una prova superata (un passo con «prova») applica i suoi effetti; male = true: è andata male ma la storia prosegue, e valgono quelli di «persa».
     conti = com'è andata in numeri: il passo può avere una funzione conti(numeri) che ne ricava altri effetti */
  const superata = (prova, male, conti) => attive().flatMap(m => { const p = passoDi(m); return p.prova === prova ? [...conti && p.conti ? applica(p.conti(conti), m) : [], ...applica(male && p.persa || p.vinta, m)] : []; });
  /* un passo con «attivita»: riuscita valgono gli effetti di «vinta», lasciata correre quelli di «persa» */
  const risolta = (idMissione, vinta) => { const m = perId.get(idMissione); if (!m || !attiva(m)) return []; const p = passoDi(m); if (!p.attivita) return []; delete (stato.tentativi || {})[m.id + '.' + p.id]; return applica(vinta ? p.vinta : p.persa || p.vinta, m); };
  /* quante volte è andata male; con conta = true se ne aggiunge una */
  const tentativi = (idMissione, conta) => { const m = perId.get(idMissione), k = idMissione + '.' + di(m).passo; stato.tentativi = stato.tentativi || {}; if (conta) stato.tentativi[k] = (stato.tentativi[k] || 0) + 1; return stato.tentativi[k] || 0; };
  return { risolta, tentativi, superata, stato, luoghi, persone, vale, applica, avvia, apri, scegli, arriva, attive, seguita, passoDi,
    presenti: () => Object.entries(persone).filter(([, p]) => vale(p.se, null)),
    offre: id => argomenti(id).some(a => !di(a.missione).passo),
    offerte: id => argomenti(id).filter(a => !di(a.missione).passo).map(a => a.missione),
    attende: id => attive().some(m => (passoDi(m).meta || {}).persona === id),
    concluse: () => missioni.filter(m => di(m).conclusa),
    /* non resta nessuna missione principale: tutte concluse, o di un tempo ormai passato */
    finita: () => missioni.filter(m => m.tipo === 'principale').every(m => di(m).conclusa || (!di(m).passo && !!m.anni && stato.anno > m.anni[1])),
    segui: id => { stato.seguita = id; } };
};

/* controlla i riferimenti di mondo e missioni: restituisce l'elenco degli errori */
G.controlla = function (mondo, missioni) {
  const err = [], { luoghi, persone } = unisci(mondo, missioni), ids = new Set();
  const dialogo = (d, dove, passi) => {
    const effetti = l => { for (const e of l || []) { if (typeof e.cavalcatura === 'string' && !luoghi[e.cavalcatura]) err.push(`${dove}: luogo "${e.cavalcatura}"`); if (e.passo && !passi) err.push(`${dove}: un dialogo del mondo non può muovere passi`); else if (e.passo && !passi.has(e.passo)) err.push(`${dove}: passo sconosciuto "${e.passo}"`); for (const k in e.valore || {}) if (!(mondo.valori || []).includes(k)) err.push(`${dove}: valore sconosciuto "${k}"`); } };
    for (const i of d.inizi) if (!d.nodi[i.nodo]) err.push(`${dove}: inizio "${i.nodo}"`);
    for (const [n, nodo] of Object.entries(d.nodi)) { effetti(nodo.fa); if (nodo.vai && !d.nodi[nodo.vai]) err.push(`${dove}.${n}: nodo "${nodo.vai}"`); for (const r of nodo.risposte || []) { effetti(r.fa); if (r.vai && !d.nodi[r.vai]) err.push(`${dove}.${n}: nodo "${r.vai}"`); } }
  };
  for (const [id, p] of Object.entries(persone)) { if (!luoghi[p.luogo]) err.push(`persona ${id}: manca il luogo "${p.luogo}"`); if (p.dialogo) dialogo(p.dialogo, 'persona ' + id, null); }
  for (const k of ['luoghi', 'persone']) { const di = new Set(Object.keys(mondo[k])); for (const m of missioni) for (const id in m[k] || {}) { if (di.has(id)) err.push(`missione ${m.id}: "${id}" è già definito altrove (${k})`); di.add(id); } }
  const salti = o => !o || typeof o !== 'object' ? [] : Object.entries(o).flatMap(([k, v]) => k === 'salto' ? [v] : salti(v));
  for (const m of missioni) for (const s of salti([m.passi, m.dialoghi])) if (s.luogo && !luoghi[s.luogo]) err.push(`missione ${m.id}: un salto porta in "${s.luogo}", che non esiste`);
  for (const m of missioni) {
    if (ids.has(m.id)) err.push(`missione ${m.id}: id ripetuto`); ids.add(m.id);
    const passi = new Set(m.passi.map(p => p.id));
    for (const p of m.passi) { const t = p.meta || {}, dove = `missione ${m.id}, passo ${p.id}`; if (t.persona && !persone[t.persona]) err.push(`${dove}: persona "${t.persona}"`); if (t.luogo && !luoghi[t.luogo]) err.push(`${dove}: luogo "${t.luogo}"`); if (p.attivita) { for (const e of radice.Attivita ? radice.Attivita.controlla(p.attivita, luoghi) : []) err.push(`${dove}: ${e}`); if (!p.meta) err.push(`${dove}: un’attività vuole una «meta»`); if (!p.vinta) err.push(`${dove}: un’attività vuole «vinta»`); for (const l of [p.vinta, p.persa]) if (l && !l.some(e => e.passo || e.fine)) err.push(`${dove}: chi finisce l’attività deve andare avanti (passo o fine)`); for (const e of p.attivita.varianti || []) if (!e.se) err.push(`${dove}: variante senza «se»`); }
      for (const e of [...(p.vinta || []), ...(p.persa || [])]) { for (const k in e.valore || {}) if (!(mondo.valori || []).includes(k)) err.push(`${dove}: valore sconosciuto "${k}"`); if (e.passo && !passi.has(e.passo)) err.push(`${dove}: passo sconosciuto "${e.passo}"`); if (e.salto && e.salto.luogo && !luoghi[e.salto.luogo]) err.push(`${dove}: luogo "${e.salto.luogo}"`); } if (p.arrivo && !luoghi[p.arrivo.luogo]) err.push(`${dove}: luogo "${p.arrivo.luogo}"`); }
    for (const p of m.passi) if (p.arrivo && !(luoghi[p.arrivo.luogo] || {}).raggio) err.push(`missione ${m.id}, passo ${p.id}: il luogo "${p.arrivo.luogo}" non ha raggio, l’arrivo non scatta`);
    for (const [id, d] of Object.entries(m.dialoghi || {})) { if (!persone[id]) err.push(`missione ${m.id}: persona "${id}"`); dialogo(d, `missione ${m.id}, ${id}`, passi); }
  }
  return err;
};
})(typeof window === 'undefined' ? globalThis : window);
