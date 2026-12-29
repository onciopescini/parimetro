// La pagina di un comune pensata per essere letta da motori di ricerca e da assistenti AI: testo vero nell'HTML,
// numeri con il loro contesto, dati strutturati. E' una funzione pura (dati -> HTML) cosi' si prova con dei test;
// la serve functions/comune/[slug].ts leggendo gli stessi JSON che usa la mappa.
//
// Principi: solo cio' che i dati dicono, con le stesse cautele della mappa (il percentile e' una posizione fra i
// simili, non un voto; sotto 100 contribuenti la media del reddito e' instabile; gli importi dei lotti sono a
// base di gara). Niente giudizi.

import { COLORI, MENU, righelloSvg, sagomaSvg, segnoSvg } from "../marchio";
import { DOI_DATI, URL_DOI_DATI } from "../deposito";
import { SCRIPT_MISURA } from "../misura";
import { AREE } from "../categorie";
import { senzaAccenti } from "../dati";
import type { Appalti, Concorrenza } from "../appalti";
import type { Investimenti } from "../investimenti";
import type { NotizieComune } from "../notizie";
import { eConcentrata } from "../classifica";
import { FASCE } from "../chat/fasce";
import { pochiContribuenti, type RedditoAnno } from "../reddito";
import { FRASE_POSIZIONE, SOGLIE, posizione, type Parametri } from "../parametri";

export interface VoceComune {
  istat: string;
  name: string;
  region: string;
  province: string;
  population: number;
  lon: number;
  lat: number;
}

interface RigaStorico {
  year: number;
  revenue_pc: number | null;
  expenditure_pc: number | null;
  autonomia: number | null;
  fhi: number | null;
}

interface Simili {
  fascia: string;
  n: number;
  revenue_pc: number | null;
  expenditure_pc: number | null;
  pct_expenditure: number | null;
}

interface AreaDati {
  area: string;
  pc: number | null;
  importo: number | null;
  mediana_pc: number | null;
}

export interface DatiComune {
  /** Versione del metodo e data dell'export (05_esporta_statico.py) */
  metodo?: string;
  aggiornato?: string;
  /** Confine come tracciato SVG, viewBox 0 0 1000 1000 */
  sagoma?: string | null;
  history: RigaStorico[];
  peers?: Record<string, Simili | null>;
  categorie?: Record<string, { totale?: number; aree: AreaDati[]; voci?: { descrizione: string; importo: number }[] } | null>;
  reddito?: Record<string, RedditoAnno> | null;
  /** P1 e P4 del DM 28/12/2018 stimati sulla cassa */
  parametri?: Parametri | null;
  investimenti?: Investimenti | null;
  appalti?: Appalti | null;
  concorrenza?: Concorrenza | null;
  notizie?: NotizieComune | null;
}

// ---------------------------------------------------------------- indirizzi
/** "campobasso-070006": il nome serve a chi legge l'indirizzo, il codice ISTAT a trovare i dati. */
export function slugComune(nome: string, istat: string): string {
  const base = senzaAccenti(nome).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${base}-${istat}`;
}

/** Il codice ISTAT in coda a un indirizzo ("campobasso-070006" o solo "070006"); null se non c'e'. */
export function istatDaSlug(slug: string): string | null {
  const m = slug.match(/(?:^|-)(\d{6})$/);
  return m ? m[1] : null;
}

// ---------------------------------------------------------------- formati
export const esc = (s: unknown): string =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const nf = new Intl.NumberFormat("it-IT", { useGrouping: "always", maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("it-IT", { useGrouping: "always", maximumFractionDigits: 1 });
const n0 = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "n.d." : nf.format(v));
const eur = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "n.d." : `${nf.format(v)} €`);
const pct = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "n.d." : `${nf1.format(v)}%`);
const mln = (v: number | null | undefined) =>
  v == null ? "n.d." : Math.abs(v) >= 1e6 ? `${nf1.format(v / 1e6)} milioni di €` : eur(v);

const dataIt = (iso: string) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "long", year: "numeric" }).format(d);
};

/** "più alta della mediana" / "più bassa della mediana" / "in linea con la mediana", con tolleranza del 3%. */
function rispettoAllaMediana(v: number | null, rif: number | null, maschile = false): string | null {
  if (v == null || rif == null || rif === 0) return null;
  const r = v / rif - 1;
  if (Math.abs(r) < 0.03) return "in linea con la mediana";
  const aggettivo = r > 0 ? (maschile ? "alto" : "alta") : maschile ? "basso" : "bassa";
  return `più ${aggettivo} della mediana`;
}

const ultimo = <T>(o: Record<string, T> | null | undefined): [string, T] | null => {
  const k = Object.keys(o ?? {}).sort();
  return k.length ? [k[k.length - 1], o![k[k.length - 1]]] : null;
};

// ---------------------------------------------------------------- aspetto (l'identita' di Parimetro)
/** La testata delle pagine servite dalle Functions: stesso marchio e stesse voci delle pagine Next (Testata.tsx). */
const testata = (origine: string) =>
  `<header><a class="marchio" href="${esc(origine)}/" aria-label="Parimetro, torna alla home">${segnoSvg(28, "currentColor", "var(--tacca)")}<span>Parimetro</span></a>` +
  `<nav aria-label="Principale">${MENU.map((v) => `<a href="${esc(origine)}${v.href}">${esc(v.nome)}</a>`).join("")}</nav></header>`;

/**
 * I caratteri stanno sul nostro sito (public/fonts, licenza OFL): nessuna richiesta a terzi. I colori sono quelli di
 * lib/marchio.ts. In modalita' scura si inverte, senza cambiare voce.
 */
export const STILE = `
@font-face{font-family:"Plex";src:url(/fonts/ibm-plex-sans-latin-400.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:"Plex";src:url(/fonts/ibm-plex-sans-latin-600.woff2) format("woff2");font-weight:500 700;font-display:swap}
@font-face{font-family:"Plex Condensed";src:url(/fonts/ibm-plex-sans-condensed-latin-600.woff2) format("woff2");font-weight:500 800;font-display:swap}
:root{color-scheme:light dark;--fg:${COLORI.inchiostro};--bg:${COLORI.nebbia};--carta:${COLORI.carta};--mut:${COLORI.grigio};--line:${COLORI.bordo};--link:${COLORI.petrolio};--med:#8FA3AB;--tacca:${COLORI.segnale}}
@media (prefers-color-scheme:dark){:root{--fg:#EDF2F4;--bg:#10222B;--carta:#18303B;--mut:#A9BCC4;--line:#2F4A56;--link:#8CC9D8;--med:#6F8790;--tacca:${COLORI.segnaleChiaro}}}
body{margin:0;background:var(--bg);color:var(--fg);font:18px/1.6 Plex,system-ui,sans-serif;font-variant-numeric:tabular-nums}
main,header,footer{max-width:50rem;margin:0 auto;padding:0 1.25rem;box-sizing:border-box}
header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;column-gap:1.5rem;padding-top:.75rem}
header::after{content:"";flex-basis:100%;border-bottom:2px solid var(--fg);margin-top:.5rem}
header nav{display:flex;flex-wrap:wrap;column-gap:1.25rem;font-size:1rem;font-weight:600}header a{display:inline-flex;align-items:center;min-height:44px;color:var(--fg);text-decoration:none}header nav a:hover{text-decoration:underline}
a{color:var(--link);text-underline-offset:3px}.marchio{gap:.55rem;font:600 1.5rem/1 "Plex Condensed",system-ui,sans-serif;letter-spacing:-.01em}
h1,h2{font-family:"Plex Condensed",system-ui,sans-serif;font-weight:600;text-wrap:balance}
h1{font-size:2.9rem;line-height:1.05;margin:0}h2{font-size:1.7rem;line-height:1.15;margin:2.8rem 0 .6rem}
.capo{display:flex;align-items:center;gap:1.5rem;margin:2rem 0 1.2rem}.capo svg{flex:none;color:var(--link)}.capo p{margin:.4rem 0 0;color:var(--mut)}
.dove{margin:1.4rem 0;font-size:1.15rem}.dove p{margin:0 0 .8rem}.dove svg{display:block;width:100%;height:auto;color:var(--mut)}.estremi{display:flex;justify-content:space-between;color:var(--mut);font-size:.88rem;margin-top:.2rem}
@media (max-width:34rem){h1{font-size:2.2rem}.capo{gap:1rem}.capo svg{width:72px;height:72px}}
table{border-collapse:collapse;width:100%;font-size:1rem;margin:1rem 0;background:var(--carta);border:1px solid var(--line)}
caption{text-align:left;color:var(--mut);padding:.2rem .2rem .5rem;font-size:.92rem}
th,td{border-bottom:1px solid var(--line);padding:.55rem .8rem;text-align:right}th[scope=row],thead th:first-child{text-align:left}
thead th{color:var(--mut);font-size:.9rem;font-weight:600;border-bottom-color:var(--fg)}
.avviso{background:var(--carta);border:2px solid var(--tacca);padding:.8rem 1.1rem}
.nota{color:var(--mut);font-size:.92rem}
.barre{margin:1rem 0 1.4rem}.riga-barra{margin:.7rem 0}
.etichetta{display:flex;justify-content:space-between;gap:1rem;font-size:1rem}.etichetta b{font-weight:700}
.pista{height:.75rem;border-radius:2px;background:var(--line);overflow:hidden;margin-top:.35rem}
.riempi{height:100%;width:var(--w);border-radius:2px}
.riempi.comune{background:var(--link)}.riempi.mediana{background:var(--med)}
.breve,.avvertenze,.parole{border-radius:6px;padding:1rem 1.25rem;margin:1.2rem 0}
.breve{background:var(--carta);border:1px solid var(--line)}.breve ul{margin:.4rem 0 0;padding-left:1.2rem}.breve li{margin:.35rem 0}
.avvertenze{background:var(--carta);border:1px solid var(--line)}.avvertenze h2,.breve h2,.parole h2{margin:.2rem 0 .4rem;font-size:1.3rem}
.avvertenze ul{margin:0;padding-left:1.2rem}.avvertenze li{margin:.3rem 0}
.faq dt{font-weight:700;margin-top:.8rem}.faq dd{margin:.2rem 0 0}
.simili ul{margin:.4rem 0 0;padding-left:1.2rem}.simili li{margin:.3rem 0}
.parole dt{font-weight:700;margin-top:.7rem}.parole dd{margin:.15rem 0 0;color:var(--mut)}
.cta{display:inline-block;margin:.4rem 0 1rem;padding:.8rem 1.5rem;border-radius:6px;background:var(--link);color:#fff;text-decoration:none;font-weight:700}
@media (prefers-color-scheme:dark){.cta{color:#10222B}}
footer{padding-bottom:3.5rem;color:var(--mut);font-size:.92rem}
.azioni{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin:.4rem 0 1rem}.azioni .cta{margin:0}
.sec{display:inline-flex;align-items:center;min-height:44px;padding:0 1rem;border:1px solid var(--line);border-radius:6px;background:var(--carta);color:var(--fg);font:600 1rem Plex,system-ui,sans-serif;text-decoration:none;cursor:pointer}
.citare{background:var(--carta);border:1px solid var(--line);border-radius:6px;padding:1rem 1.25rem;margin:1.2rem 0}.citare h2{margin:.2rem 0 .4rem;font-size:1.3rem}
.cit{font-family:ui-monospace,Consolas,monospace;font-size:.92rem;background:var(--bg);padding:.6rem .8rem;border-radius:4px;user-select:all;overflow-wrap:anywhere}
@media print{
:root{--fg:#000;--bg:#fff;--carta:#fff;--mut:#333;--line:#bbb;--link:#000}
body{font-size:11pt;line-height:1.45}header,.azioni,.simili,.faq,.parole{display:none}
main,footer{max-width:none;padding:0}h1{font-size:18pt;margin:0 0 .6rem}h2{font-size:13pt;margin:1.2rem 0 .4rem;break-after:avoid}
table,.barre,.breve,.avvertenze,.citare{break-inside:avoid}.riempi{print-color-adjust:exact;-webkit-print-color-adjust:exact}
main::after{content:"Stampato da " attr(data-url);display:block;margin-top:1rem;font-size:9pt;color:#333}
}
`;

// ---------------------------------------------------------------- contenuto
// Il lessico della pagina: pochi termini, spiegati con parole semplici (la pagina si legge anche a 70 anni)
const PAROLE: [string, string][] = [
  ["Cassa", "Soldi realmente incassati e pagati dal comune nell'anno. Non sono gli accertamenti (le entrate dovute) né gli impegni (le spese decise ma non ancora pagate)."],
  ["Per abitante", "Il totale diviso per il numero di abitanti: permette di confrontare comuni di dimensioni diverse."],
  ["Comuni simili", "I comuni della stessa fascia di popolazione (per esempio da 5.000 a 20.000 abitanti)."],
  ["Mediana", "Il valore al centro: metà dei comuni simili sta sopra e metà sotto. Non è influenzata da pochi casi molto diversi."],
  ["Percentile", "La posizione del comune nel suo gruppo di confronto (fascia di popolazione e regime regionale: le regioni a statuto speciale e le province autonome si confrontano al loro interno), da 0 a 100, su un indicatore di salute finanziaria (autonomia e saldo di gestione). Non è una pagella dell'amministrazione."],
  ["Autonomia finanziaria", "La quota delle entrate correnti che il comune raccoglie da sé (tributi ed entrate proprie), invece di riceverla da altri enti."],
  ["Spesa concentrata", "Una sola voce supera il 40% della spesa dell'anno, di solito un investimento isolato. Il pro capite di quell'anno non è confrontabile."],
  ["Non attribuibile", "Le spese che il codice del bilancio non permette di assegnare con sicurezza a un'area."],
]

export interface Pagina {
  title: string;
  description: string;
  html: string;
}

/** Indice della fascia di popolazione (0..5), con le stesse soglie di FASCE. */
export function indiceFascia(abitanti: number): number {
  if (abitanti < 1000) return 0;
  if (abitanti < 5000) return 1;
  if (abitanti < 20000) return 2;
  if (abitanti < 60000) return 3;
  if (abitanti < 250000) return 4;
  return 5;
}

/** I comuni simili a `v`: stessa fascia di popolazione, quelli con la dimensione piu' vicina. */
export function comuniSimili(indice: VoceComune[], v: VoceComune, n = 8): VoceComune[] {
  const fascia = indiceFascia(v.population);
  return indice
    .filter((c) => c.istat !== v.istat && indiceFascia(c.population) === fascia)
    .sort((a, b) => Math.abs(a.population - v.population) - Math.abs(b.population - v.population))
    .slice(0, n);
}

export function paginaComune(v: VoceComune, d: DatiComune, origine: string, comuniVicini: VoceComune[] = []): Pagina {
  const url = `${origine}/comune/${slugComune(v.name, v.istat)}`;
  const mappa = `${origine}/mappa?comune=${v.istat}`;
  const storico = (d.history ?? []).filter((r) => r.expenditure_pc != null || r.revenue_pc != null);
  const ult = storico.length ? storico[storico.length - 1] : null;
  const simili = ult ? d.peers?.[String(ult.year)] ?? null : null;

  // -------- descrizione breve (meta description e prima frase)
  let spesaFrase = "";
  if (ult?.expenditure_pc != null) {
    spesaFrase = `Nel ${ult.year} ha speso ${eur(ult.expenditure_pc)} per abitante`;
    if (simili?.expenditure_pc != null) spesaFrase += `, contro una mediana di ${eur(simili.expenditure_pc)} dei comuni simili`;
    spesaFrase += ".";
  }
  const prov = v.province && v.province !== v.name ? ` (${v.province})` : "";
  const title = `Comune di ${v.name}${prov}: entrate e spese di cassa per abitante | Parimetro`;
  const description =
    `${v.name} (${v.region}), ${n0(v.population)} abitanti. ${spesaFrase} Entrate, spesa per categoria, reddito dei residenti, ` +
    `PNRR e appalti, confrontati con i comuni della stessa fascia.`.replace(/\s+/g, " ");

  const sezioni: string[] = [];

  // -------- in breve e avvertenze: la prima cosa che si legge
  if (ult) {
    const punti: string[] = [];
    // La posizione sul righello del marchio: dove sta il comune fra i simili, senza colori di giudizio
    if (simili?.pct_expenditure != null) {
      const p = Math.round(simili.pct_expenditure);
      sezioni.push(
        `<div class="dove"><p>Spende per abitante più del <strong>${p}%</strong> dei ${n0(simili.n)} comuni simili.</p>` +
          righelloSvg(p, { larghezza: 760, tacca: "var(--tacca)", etichetta: `Posizione ${p} su una scala da 0 a 100 fra i comuni simili` }) +
          `<div class="estremi" aria-hidden="true"><span>0</span><span>50</span><span>100</span></div></div>`,
      );
    }
    if (simili) {
      const c = rispettoAllaMediana(ult.expenditure_pc, simili.expenditure_pc);
      if (c) punti.push(`La spesa per abitante nel ${ult.year} è ${c} dei comuni simili: ${eur(ult.expenditure_pc)}, contro una mediana di ${eur(simili.expenditure_pc)}.`);
      if (simili.pct_expenditure != null) {
        punti.push(`Supera la spesa del ${simili.pct_expenditure}% dei ${n0(simili.n)} comuni della sua fascia demografica (${esc(simili.fascia)}).`);
      }
    }
    const top = d.categorie?.[String(ult.year)]?.aree
      ?.filter((a) => a.area !== "non_attribuibile" && a.pc != null)
      .sort((a, b) => (b.pc ?? 0) - (a.pc ?? 0))[0];
    if (top) punti.push(`La voce di spesa più pesante è «${esc(AREE[top.area] ?? top.area)}»: ${eur(top.pc)} per abitante.`);
    if (punti.length) sezioni.push(`<section class="breve"><h2>In breve</h2><ul>${punti.map((x) => `<li>${x}</li>`).join("")}</ul></section>`);
    sezioni.push(
      `<aside class="avvertenze"><h2>Prima di leggere</h2><ul>` +
        "<li>Sono dati di cassa (incassi e pagamenti SIOPE), non accertamenti e impegni del rendiconto.</li>" +
        "<li>Il confronto è con i comuni della stessa fascia di popolazione. Non è un giudizio sull'amministrazione.</li>" +
        "<li>Il percentile è una posizione da 0 a 100 nel gruppo di confronto (fascia e regime regionale), non un giudizio.</li>" +
        `</ul></aside>`,
    );
  }

  // -------- conti
  if (ult) {
    const righe: string[] = [];
    righe.push(
      `<p>${esc(v.name)} è un comune di ${n0(v.population)} abitanti in provincia di ${esc(v.province)} (${esc(v.region)}). ` +
        `Nel ${ult.year} ha incassato ${eur(ult.revenue_pc)} e pagato ${eur(ult.expenditure_pc)} per abitante ` +
        `(dati di cassa SIOPE: incassi e pagamenti, non accertamenti e impegni).</p>`,
    );
    if (simili) {
      const c = rispettoAllaMediana(ult.expenditure_pc, simili.expenditure_pc);
      const posiz =
        simili.pct_expenditure != null
          ? ` Supera la spesa del ${simili.pct_expenditure}% dei ${n0(simili.n)} comuni della sua fascia demografica (${esc(simili.fascia)}).`
          : "";
      if (c) {
        righe.push(`<p>La spesa per abitante è ${c} dei comuni simili (${eur(simili.expenditure_pc)}).${posiz}</p>`);
      }
    }
    // Una sola voce enorme (un investimento isolato) rende il pro capite di quell'anno inconfrontabile: la mappa lo
    // segnala, e una pagina letta da sola non puo' essere da meno.
    const cat = d.categorie?.[String(ult.year)];
    const prima = cat?.voci?.[0];
    if (cat?.totale && prima && eConcentrata((100 * prima.importo) / cat.totale)) {
      righe.push(
        `<p class="avviso"><strong>Attenzione:</strong> il ${n0((100 * prima.importo) / cat.totale)}% della spesa del ${ult.year} è una sola voce ` +
          `(«${esc(prima.descrizione)}», ${mln(prima.importo)}): di solito un investimento isolato. Il pro capite di quell'anno non è confrontabile con quello dei comuni simili.</p>`,
      );
    }
    if (ult.autonomia != null) {
      righe.push(`<p>L'autonomia finanziaria, cioè la quota delle entrate correnti che il comune raccoglie da sé, è ${pct(ult.autonomia)}.</p>`);
    }
    // Le barre della scheda: spesa per abitante del comune contro la mediana dei simili.
    // Crescono mentre si scorre dove il browser lo supporta (animation-timeline); altrove restano al valore finale.
    if (ult.expenditure_pc != null && simili?.expenditure_pc != null) {
      const massimo = Math.max(ult.expenditure_pc, simili.expenditure_pc) * 1.1;
      const barra = (etichetta: string, valore: number, classe: string) =>
        `<div class="riga-barra"><div class="etichetta"><span>${esc(etichetta)}</span><b>${eur(valore)}</b></div>` +
        `<div class="pista"><div class="riempi ${classe}" style="--w:${Math.round((valore / massimo) * 100)}%"></div></div></div>`;
      righe.push(
        `<div class="barre" role="img" aria-label="Spesa per abitante ${esc(v.name)}: ${eur(ult.expenditure_pc)}; mediana dei comuni simili: ${eur(simili.expenditure_pc)}.">` +
          barra(v.name, ult.expenditure_pc, "comune") +
          barra("Mediana dei comuni simili", simili.expenditure_pc, "mediana") +
          `</div>`,
      );
    }
    sezioni.push(`<h2>Entrate e spese</h2>${righe.join("")}`);

    sezioni.push(
      `<table><caption>Entrate e spese per abitante, anno per anno (euro, dati di cassa)</caption>` +
        `<thead><tr><th scope="col">Anno</th><th scope="col">Entrate</th><th scope="col">Spese</th><th scope="col">Autonomia</th></tr></thead><tbody>` +
        storico
          .map(
            (r) =>
              `<tr><th scope="row">${r.year}</th><td>${eur(r.revenue_pc)}</td><td>${eur(r.expenditure_pc)}</td><td>${pct(r.autonomia)}</td></tr>`,
          )
          .join("") +
        `</tbody></table>`,
    );
  }

  // -------- spesa per categoria
  const cat = ultimo(d.categorie ? Object.fromEntries(Object.entries(d.categorie).filter(([, x]) => x)) : null);
  if (cat?.[1]?.aree?.length) {
    const aree = [...cat[1].aree].filter((a) => a.pc != null).sort((a, b) => (b.pc ?? 0) - (a.pc ?? 0)).slice(0, 8);
    sezioni.push(
      `<h2>In cosa spende</h2><p>Le voci di spesa principali nel ${esc(cat[0])}, per abitante, confrontate con la mediana dei comuni simili. ` +
        `Le spese che non si possono assegnare con sicurezza a un'area restano in «Non attribuibile».</p>` +
        `<table><thead><tr><th scope="col">Area</th><th scope="col">Per abitante</th><th scope="col">Mediana dei simili</th></tr></thead><tbody>` +
        aree
          .map((a) => `<tr><th scope="row">${esc(AREE[a.area] ?? a.area)}</th><td>${eur(a.pc)}</td><td>${eur(a.mediana_pc)}</td></tr>`)
          .join("") +
        `</tbody></table>`,
    );
  }

  // -------- reddito
  const red = ultimo(d.reddito ?? null);
  if (red?.[1]?.medio != null) {
    const r = red[1];
    const c = rispettoAllaMediana(r.medio, r.mediana_simili, true);
    sezioni.push(
      `<h2>Reddito dei residenti</h2><p>Il reddito imponibile medio dei contribuenti IRPEF è ${eur(r.medio)} (anno d'imposta ${esc(red[0])}, ${n0(r.contribuenti)} contribuenti)` +
        (c && r.mediana_simili != null ? `, ${c} dei comuni simili (${eur(r.mediana_simili)})` : "") +
        `.` +
        (pochiContribuenti(r.contribuenti)
          ? ` Con così pochi contribuenti la media è instabile: due redditi alti bastano a spostarla.`
          : "") +
        `</p>`,
    );
  }

  // -------- spese rigide e debito (P1 e P4 del DM 28/12/2018, stimati sulla cassa)
  const par = ultimo(d.parametri?.anni ?? null);
  if (par && (par[1].spese_rigide != null || par[1].incassi_incompleti)) {
    const [anno, p] = par;
    const s = d.parametri?.soglie ?? SOGLIE;
    const naz = d.parametri?.nazionali?.[anno] ?? null;
    const frase = (v: number | null, soglia: number, med: number | null | undefined) => {
      const pos = posizione(v, soglia);
      return pos == null
        ? "n.d."
        : `${pct(v)} (soglia ${soglia}%: ${FRASE_POSIZIONE[pos]}` + (med != null ? `; mediana dei comuni ${pct(med)}` : "") + `)`;
    };
    sezioni.push(
      `<h2>Spese rigide e debito</h2><p>Due degli otto parametri del ${esc(s.decreto)} sugli enti strutturalmente deficitari, stimati sui dati di cassa del ${esc(anno)}. ` +
        `I valori ufficiali si calcolano sul rendiconto e possono differire di alcuni punti; un parametro oltre la soglia, da solo, non rende il comune deficitario.</p>` +
        (p.incassi_incompleti
          ? `<p>Per il ${esc(anno)} gli incassi correnti trasmessi a SIOPE sono incompleti: i due rapporti non sono calcolabili.</p>`
          : `<ul><li>Spese rigide (personale, interessi, rimborso prestiti) su entrate correnti, P1: ${frase(p.spese_rigide, s.spese_rigide, naz?.mediana_spese_rigide)}.</li>` +
            `<li>Interessi e rimborso prestiti su entrate correnti, P4: ${frase(p.servizio_debito, s.servizio_debito, naz?.mediana_servizio_debito)}.</li></ul>`) +
        (p.debito_pagato_pc != null ? `<p>Interessi e rate dei prestiti pagati: ${eur(p.debito_pagato_pc)} per abitante. Il debito residuo non è nei dati di cassa.</p>` : ""),
    );
  }

  // -------- PNRR e coesione
  const inv = d.investimenti;
  if (inv && (inv.pnrr.n > 0 || inv.coesione?.opere?.n > 0)) {
    const t: string[] = [];
    if (inv.pnrr.n > 0) {
      t.push(
        `${n0(inv.pnrr.n)} progetti PNRR di cui il comune è soggetto attuatore, per ${mln(inv.pnrr.fin_pnrr)} di finanziamento PNRR (${eur(inv.pnrr.pc)} per abitante)`,
      );
    }
    if (inv.coesione?.opere?.n > 0) {
      t.push(
        `${n0(inv.coesione.opere.n)} opere pubbliche finanziate dalle politiche di coesione sul suo territorio, per ${mln(inv.coesione.opere.fin)}`,
      );
    }
    sezioni.push(
      `<h2>PNRR e fondi di coesione</h2><p>Risultano ${t.join("; ")}.</p>` +
        `<p class="nota">Il PNRR è attribuito solo ai progetti in cui l'attuatore è il comune stesso; i progetti di regioni o enti nazionali non si assegnano a un comune.</p>`,
    );
  }

  // -------- appalti e concorrenza
  const app = d.appalti ? ultimo(d.appalti.anni) : null;
  if (app) {
    const [anno, a] = app;
    const conc = d.concorrenza?.[anno] ?? null;
    let p = `<p>Nel ${esc(anno)} il comune ha pubblicato ${n0(a.n)} lotti di appalto (CIG)`;
    if (a.quota_diretti != null) {
      p += `, il ${pct(a.quota_diretti)} dei quali affidati direttamente`;
      if (a.mediana_quota_diretti != null) p += ` (mediana dei comuni simili: ${pct(a.mediana_quota_diretti)})`;
    }
    p += `.`;
    if (conc?.quota_offerta_unica != null) {
      p += ` Tra le gare aggiudicate (procedure aperte, ristrette e negoziate), il ${pct(conc.quota_offerta_unica)} ha ricevuto una sola offerta` +
        (conc.mediana_quota_offerta_unica != null ? ` (mediana dei simili: ${pct(conc.mediana_quota_offerta_unica)})` : "") +
        `, con un ribasso mediano ${conc.ribasso_mediano != null ? `del ${pct(conc.ribasso_mediano)}` : "non disponibile"}.`;
    }
    p += `</p>`;
    sezioni.push(
      `<h2>Appalti</h2>${p}` +
        `<p class="nota">Solo i lotti banditi dal comune stesso, non quelli di centrali di committenza o società partecipate. ` +
        `Dal 2024 la rilevazione ANAC cambia: lotti e quota di affidamenti diretti non sono confrontabili con gli anni prima.</p>`,
    );
  }

  // -------- notizie
  if (d.notizie && d.notizie.notizie.length) {
    sezioni.push(
      `<h2>Notizie sui conti</h2><ul>` +
        d.notizie.notizie
          .map((n) => {
            let u = "";
            try {
              const x = new URL(n.url);
              if (x.protocol === "https:" || x.protocol === "http:") u = x.href;
            } catch {
              /* link non valido: si mostra solo il titolo */
            }
            return `<li>${u ? `<a href="${esc(u)}" rel="noopener noreferrer nofollow">${esc(n.titolo)}</a>` : esc(n.titolo)} <span class="nota">${esc(n.fonte)} · ${esc(dataIt(n.data))}</span></li>`;
          })
          .join("") +
        `</ul><p class="nota">Selezione automatica per parole chiave, non verificata da Parimetro. Ultima ricerca: ${esc(dataIt(d.notizie.raccolta_il))}.</p>`,
    );
  }

  // -------- domande frequenti: risposte con i numeri del comune (e lo stesso testo nei dati strutturati)
  const domande: [string, string][] = [];
  if (sezioni.length && ult) {
    if (ult.expenditure_pc != null) {
      let r = `Nel ${ult.year} ${v.name} ha speso ${eur(ult.expenditure_pc)} per abitante`;
      if (simili?.expenditure_pc != null) r += `, contro una mediana di ${eur(simili.expenditure_pc)} dei comuni della sua fascia`;
      domande.push([`Quanto spende ${v.name} per abitante?`, r + "."]);
    }
    if (ult.autonomia != null) {
      domande.push([
        `Quanta parte delle entrate di ${v.name} viene dal comune stesso?`,
        `Nel ${ult.year} l'autonomia finanziaria è ${pct(ult.autonomia)}: è la quota delle entrate correnti che il comune raccoglie da sé, invece di riceverla da altri enti.`,
      ]);
    }
    const top = d.categorie?.[String(ult.year)]?.aree
      ?.filter((a) => a.area !== "non_attribuibile" && a.pc != null)
      .sort((a, b) => (b.pc ?? 0) - (a.pc ?? 0))[0];
    if (top) {
      domande.push([`Su cosa spende di più ${v.name}?`, `Nel ${ult.year} la voce più pesante è «${AREE[top.area] ?? top.area}»: ${eur(top.pc)} per abitante.`]);
    }
    if (domande.length) {
      sezioni.push(
        `<section class="faq"><h2>Domande frequenti</h2><dl>` +
          domande.map(([q, a]) => `<dt>${esc(q)}</dt><dd>${esc(a)}</dd>`).join("") +
          `</dl></section>`,
      );
    }
  }

  // -------- comuni simili: la rete di link tra le schede (e un confronto da fare a mano)
  if (sezioni.length && comuniVicini.length) {
    const fascia = FASCE[indiceFascia(v.population)];
    sezioni.push(
      `<section class="simili"><h2>Comuni simili</h2>` +
        `<p>Comuni della stessa fascia di popolazione (${esc(fascia)}), con dimensione vicina a ${esc(v.name)}. Puoi confrontarli dalle loro schede.</p>` +
        `<ul>` +
        comuniVicini
          .map(
            (c) =>
              `<li><a href="${esc(origine)}/comune/${esc(slugComune(c.name, c.istat))}">${esc(c.name)}</a> ` +
              `<span class="nota">${esc(c.province)} · ${n0(c.population)} abitanti</span></li>`,
          )
          .join("") +
        `</ul></section>`,
    );
  }

  // -------- parole da sapere, con il link al metodo (solo se la pagina ha dati)
  if (sezioni.length) sezioni.push(
    `<section class="parole"><h2>Parole da sapere</h2><dl>` +
      PAROLE.map(([t, spiegazione]) => `<dt>${esc(t)}</dt><dd>${esc(spiegazione)}</dd>`).join("") +
      `</dl><p><a href="${esc(origine)}/metodo">Come sono calcolati i numeri</a></p></section>`,
  );

  // -------- come citare: per chi usa la scheda in una relazione, una delibera o un articolo
  if (storico.length) {
    const anni = `${storico[0].year}–${storico[storico.length - 1].year}`;
    const anno = d.aggiornato?.slice(0, 4) ?? String(new Date().getFullYear());
    const quando = d.aggiornato ? `, dati aggiornati al ${dataIt(d.aggiornato)}` : "";
    const metodo = d.metodo ? `, metodo ${d.metodo}` : "";
    const testo = `Parimetro (${anno}). Comune di ${v.name}: entrate e spese di cassa ${anni} [dati${metodo}]. ${url}`;
    sezioni.push(
      `<section class="citare" id="citare"><h2>Come citare questa scheda</h2>` +
        `<p class="nota">Formato APA, da copiare:</p><p class="cit">${esc(testo)}</p>` +
        `<p class="nota">In un testo: «Fonte: elaborazione Parimetro su dati SIOPE${esc(metodo)}${esc(quando)}». ` +
        `Licenza CC BY-SA 4.0: si possono riusare i dati citando la fonte. Se il metodo cambia, il ` +
        `<a href="${esc(origine)}/rettifiche">registro delle correzioni</a> dice quando e perché.</p>` +
        `<p class="nota">Per citare i dati di tutti i comuni c'è un archivio permanente su Zenodo: DOI <a href="${URL_DOI_DATI}">${DOI_DATI}</a>.</p></section>`,
    );
  }

  // -------- dati strutturati
  const grafo = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Place",
        "@id": `${url}#luogo`,
        name: `Comune di ${v.name}`,
        address: { "@type": "PostalAddress", addressLocality: v.name, addressRegion: v.region, addressCountry: "IT" },
        geo: { "@type": "GeoCoordinates", latitude: v.lat, longitude: v.lon },
      },
      ...(domande.length
        ? [
            {
              "@type": "FAQPage",
              "@id": `${url}#faq`,
              mainEntity: domande.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
            },
          ]
        : []),
      {
        "@type": "Dataset",
        "@id": `${url}#dati`,
        name: `Entrate e spese del Comune di ${v.name}`,
        description: description,
        url,
        spatialCoverage: { "@id": `${url}#luogo` },
        isAccessibleForFree: true,
        license: "https://creativecommons.org/licenses/by-sa/4.0/",
        inLanguage: "it",
        isBasedOn: ["https://www.siope.it", "https://www.istat.it", "https://dati.anticorruzione.it/opendata"],
        distribution: {
          "@type": "DataDownload",
          encodingFormat: "application/json",
          contentUrl: `${origine}/dati/comune/${v.istat}.json`,
        },
      },
    ],
  };
  const jsonld = JSON.stringify(grafo).replace(/</g, "\\u003c");

  const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article">
<meta property="og:locale" content="it_IT">
<meta property="og:site_name" content="Parimetro">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(origine)}/og/${esc(v.istat)}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(origine)}/og/${esc(v.istat)}.png">
<script type="application/ld+json">${jsonld}</script>
<style>${STILE}</style>
</head>
<body>
${testata(origine)}
<main data-url="${esc(url)}">
<div class="capo">${sagomaSvg(d.sagoma, 112)}<div><h1>${esc(v.name)}</h1><p>Entrate e spese di cassa del comune, per abitante. ${esc(v.province)}, ${esc(v.region)}, ${n0(v.population)} abitanti.</p></div></div>
<p class="azioni"><a class="cta" href="${esc(mappa)}">Apri sulla mappa</a> <a class="sec" href="${esc(url)}.csv" download>Scarica CSV</a> <button class="sec" type="button" onclick="window.print()">Stampa o salva PDF</button> <a class="sec" href="${esc(origine)}/confronta?c=${esc(v.istat)}">Confronta con altri</a> <a class="sec" href="#citare">Come citare</a></p>
${sezioni.length ? sezioni.join("\n") : `<p>Per questo comune non ci sono ancora dati di bilancio nella banca dati.</p>`}
</main>
<footer>
<p>Fonti: ISTAT (confini e popolazione), SIOPE/BDAP (incassi e pagamenti), MEF (IRPEF), Italia Domani e OpenCoesione, ANAC (appalti, licenza CC BY-SA 4.0).
I dati pubblicati da Parimetro sono offerti sotto licenza <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.it">CC BY-SA 4.0</a>;
il codice è MIT. Contabilità di cassa: incassi e pagamenti, non accertamenti e impegni. I confronti sono con i comuni della stessa fascia di popolazione.</p>
<p><a href="${esc(origine)}/dati/comune/${esc(v.istat)}.json" rel="nofollow">Scarica i dati di questo comune (JSON)</a> · <a href="${esc(url)}.csv" rel="nofollow">CSV</a> · <a href="${esc(origine)}/segnala?comune=${encodeURIComponent(v.name)}&amp;pagina=${encodeURIComponent(url)}" rel="nofollow">Segnala un errore</a></p>
</footer>
${SCRIPT_MISURA}
</body>
</html>`;

  return { title, description, html };
}

// ---------------------------------------------------------------- elenco, sitemap, robots, llms.txt
export function paginaElenco(indice: VoceComune[], origine: string): string {
  const perRegione = new Map<string, VoceComune[]>();
  for (const v of indice) {
    const l = perRegione.get(v.region) ?? [];
    l.push(v);
    perRegione.set(v.region, l);
  }
  const regioni = [...perRegione.keys()].sort((a, b) => a.localeCompare(b, "it"));
  const corpo = regioni
    .map(
      (r) =>
        `<h2 id="${esc(senzaAccenti(r).replace(/[^a-z0-9]+/g, "-"))}">${esc(r)}</h2><ul class="el">` +
        perRegione
          .get(r)!
          .sort((a, b) => a.name.localeCompare(b.name, "it"))
          .map((v) => `<li><a href="${esc(origine)}/comune/${esc(slugComune(v.name, v.istat))}">${esc(v.name)}</a> <span class="nota">${esc(v.province)}</span></li>`)
          .join("") +
        `</ul>`,
    )
    .join("\n");
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tutti i comuni italiani: bilanci, spese e appalti | Parimetro</title>
<meta name="description" content="Elenco dei ${indice.length} comuni italiani con i loro bilanci di cassa, la spesa per categoria, il reddito dei residenti, il PNRR e gli appalti.">
<link rel="canonical" href="${esc(origine)}/comuni">
<style>${STILE}main,header{max-width:62rem}main h1{margin:2rem 0 1rem}.el{columns:3 15rem;list-style:none;padding:0;margin:0}.el li{padding:.15rem 0}</style>
</head><body>
${testata(origine)}
<main>
<h1>Tutti i comuni italiani</h1>
<p>Ogni scheda confronta il comune con quelli della sua fascia di popolazione: entrate e spese per abitante, spesa per categoria, reddito dei residenti, PNRR e appalti.</p>
${corpo}
</main>
${SCRIPT_MISURA}</body></html>`;
}

/** Una pagina della sitemap, con la data dell'ultimo aggiornamento quando la si conosce davvero. */
export interface PaginaSitemap {
  percorso: string;
  data?: string;
}

/**
 * `aggiornato` e' la data dell'ultimo export dei dati (metodo.json) e vale solo per le pagine fatte di dati:
 * un lastmod messo a caso su tutte le pagine fa ignorare a Google anche quelli veri.
 */
export function sitemap(indice: VoceComune[], origine: string, pagineExtra: PaginaSitemap[] = [], aggiornato?: string): string {
  const url = (p: string, data?: string) => {
    const lastmod = data && /^\d{4}-\d{2}-\d{2}$/.test(data) ? `<lastmod>${data}</lastmod>` : "";
    return `<url><loc>${esc(origine)}${esc(p)}</loc>${lastmod}</url>`;
  };
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` +
    url("/") + url("/mappa", aggiornato) + url("/comuni") + url("/privacy") + url("/metodo") +
    pagineExtra.map((p) => url(p.percorso, p.data)).join("") +
    indice.map((v) => url(`/comune/${slugComune(v.name, v.istat)}`, aggiornato)).join("") +
    `</urlset>`
  );
}

// /segnala e /mappa con i parametri sono la stessa pagina per 7.900 comuni: i crawler ci passavano le giornate.
export const robots = (origine: string) =>
  `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /segnala?\nDisallow: /mappa?\n\nSitemap: ${origine}/sitemap.xml\n`;

export const llmsTxt = (origine: string, n: number) => `# Parimetro

> Mappa 3D e schede dei bilanci di ${n} comuni italiani: entrate e spese per abitante (dati di cassa SIOPE), spesa per categoria, reddito dei residenti (IRPEF), PNRR e fondi di coesione, appalti ANAC. Ogni comune è confrontato con quelli della stessa fascia di popolazione. Dati aperti; codice MIT, dati pubblicati CC BY-SA 4.0.

## Come leggere i dati
- Sono dati di CASSA (incassi e pagamenti), non di competenza.
- Il "percentile" (in alcuni dati: fhi o rango) è una posizione 0-100 fra i comuni dello stesso gruppo di confronto (fascia di popolazione e regime regionale), non un voto né un posto in classifica. Metodo 2.0.1: ${origine}/dati/metodo.json
- Gli importi degli appalti sono a base di gara; dal 2024 la rilevazione ANAC cambia e le serie non sono confrontabili.

## Pagine
- [Elenco di tutti i comuni](${origine}/comuni): un link per comune.
- Scheda di un comune: ${origine}/comune/{nome}-{codice ISTAT a 6 cifre}, per esempio ${origine}/comune/campobasso-070006
- [Sitemap](${origine}/sitemap.xml)

## Dati grezzi
- Per comune, in JSON: ${origine}/dati/comune/{codice ISTAT}.json (storico, confronto coi simili, spesa per categoria, reddito, investimenti, appalti, concorrenza)
- Indice dei comuni: ${origine}/dati/indice.json

## Per assistenti AI
- Server MCP in sola lettura (JSON-RPC, senza account): ${origine}/mcp. Strumenti: scheda_comune, confronta_comuni, classifica, spesa_area, storico_comune, investimenti_comune, appalti_comune. Istruzioni: ${origine}/stampa
`;
