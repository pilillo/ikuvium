/* Ikuvium · qualità grafica a tre livelli. Va caricato prima di tutti: ogni modulo legge QUALITA.p.
   Il predefinito è 'alta' (decisione dell'utente); 'media' è la resa di prima. La scelta resta in localStorage 'ikuvium.qualita'; cambiandola la pagina si ricarica.
   I modelli ricchi stanno in modelli/<id>_alta.js: si caricano solo in 'alta', e dove mancano vale quello normale. */
(function () {
'use strict';
const CHIAVE = 'ikuvium.qualita', NOMI = { bassa: 'Bassa', media: 'Media', alta: 'Alta' };
let livello; try { livello = new URLSearchParams(location.search).get('qualita') || localStorage.getItem(CHIAVE); } catch (e) { /* senza memoria del browser vale il predefinito, alta */ }
if (!NOMI[livello]) livello = 'alta';
const dpr = window.devicePixelRatio || 1;
const p = {
  /* pixel: punti disegnati per punto dello schermo · ombra: lato della mappa d'ombra · raggio: metri coperti dalle ombre
     tela: scala delle trame dipinte · aniso: filtro delle trame · modelli: lato massimo delle trame dei modelli
     bosco: alberi ricchi fino a D1, leggeri fino a D2 (m), uno ogni passo metri · chiome: distanza e fittezza di quelle lontane
     verde: un albero di città ogni n · dettaglio: distanza di porte, finestre e simili · gente: quota dei passanti */
  bassa: { pixel: Math.min(dpr, 2) * .6, antialias: false, ombra: 1024, raggio: 300, tela: .5, aniso: 2, modelli: 512, bosco: [28, 110], passo: 10, chiome: [.65, 30], verde: 2, dettaglio: .65, gente: .35 },
  media: { pixel: Math.min(dpr, 2), antialias: true, ombra: 3072, raggio: 520, tela: 1, aniso: 8, modelli: 0, bosco: [60, 220], passo: 7.5, chiome: [1, 46], verde: 1, dettaglio: 1, gente: 1 },
  alta: { pixel: Math.min(Math.max(dpr, 1.5), 2), antialias: true, ombra: 4096, raggio: 600, tela: 1.35, aniso: 16, modelli: 0, bosco: [90, 320], passo: 7.5, chiome: [1.35, 58], verde: 1, dettaglio: 1.4, gente: 1, mura: true /* mura ricche da vicino */ }
}[livello];

function scegli(l) { if (!NOMI[l] || l === livello) return; try { localStorage.setItem(CHIAVE, l); } catch (e) { /* vale fino alla ricarica */ }
  const u = new URL(location.href); if (u.searchParams.has('qualita')) { u.searchParams.set('qualita', l); location.replace(u.href); } else location.reload(); }

/* un modello, una volta sola: restituisce la voce di MODELLI_GLB, o null se il file manca */
const presi = {};
const prova = nome => new Promise(ok => { const c = document.createElement('script'); /* in locale i modelli cambiano spesso e il browser teneva i vecchi (arrivano dopo la pagina, la ricarica forzata non li tocca) */
  c.src = 'modelli/' + nome + '.js' + (/^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? '?' + Date.now() : '');
  c.onload = () => { c.remove(); const g = window.MODELLI_GLB || {}; ok(g[nome] || g[nome.replace(/_alta$/, '')] || null); delete g[nome]; delete g[nome.replace(/_alta$/, '')]; };
  c.onerror = () => { c.remove(); ok(null); }; document.head.append(c); });
/* le due prove di uno stesso modello vanno in fila: condividono il posto in MODELLI_GLB */
const carica = id => presi[id] || (presi[id] = livello === 'alta' ? prova(id + '_alta').then(d => d || prova(id)) : prova(id));

/* in 'bassa' le trame dei modelli si rimpiccioliscono */
function riduci(t) { const i = t && t.image, max = p.modelli; if (!max || !i || Math.max(i.width, i.height) <= max) return t;
  const k = max / Math.max(i.width, i.height), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; return t; }

window.QUALITA = { livello, nomi: NOMI, p, scegli, carica, riduci };

/* nell'esplorazione: una scelta accanto agli altri comandi di vista */
const barra = document.getElementById('strum');
if (barra) { const s = document.createElement('select'); s.id = 'b-qualita'; s.title = 'Qualità grafica'; s.setAttribute('aria-label', 'Qualità grafica'); s.style.cssText = 'font:inherit;font-weight:500;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:6px;min-height:44px;padding:0 8px;cursor:pointer;text-align:center;text-align-last:center';
  for (const [k, n] of Object.entries(NOMI)) s.add(new Option('Grafica: ' + n.toLowerCase(), k, k === livello, k === livello)); s.onchange = () => scegli(s.value); barra.append(s); }
})();
