// Note mensili: brevi analisi datate, con grafico, tabella e CSV. L'elenco serve all'indice /note e al feed RSS.
// Ogni nota ha la sua pagina in app/note/<slug>/ e, se ha dati, la route dati.csv accanto.
import type { RigaTabella } from "./tabella";

export interface Nota {
  slug: string;
  titolo: string;
  /** Data di pubblicazione, ISO */
  data: string;
  sommario: string;
  /** Pronta ma non pubblicata: fuori da indice, feed e sitemap, e la pagina chiede di non essere indicizzata */
  bozza?: boolean;
}

export const NOTE: Nota[] = [
  {
    slug: "2027-01-spese-rigide",
    titolo: "Spese rigide oltre il 48%: 254 comuni nella stima di cassa 2024, 232 sotto i 5.000 abitanti",
    data: "2027-01-15",
    sommario:
      "Personale, interessi e rimborsi dei prestiti superano il 48% delle entrate correnti in 254 comuni su 7.855, quasi tutti piccoli. È una stima sulla cassa, non il parametro ufficiale del rendiconto.",
    bozza: true,
  },
  {
    slug: "2026-12-spesa-per-regione",
    titolo: "Nel 2024 i comuni hanno pagato il 5,7% in più per abitante: la crescita regione per regione",
    data: "2026-12-21",
    sommario:
      "Sugli stessi comuni, la spesa di cassa per abitante passa da 1.395 a 1.474 euro. Cresce in tutte le regioni, dal 2% della Campania al 20% del Molise.",
  },
];

export const notaDa = (slug: string) => NOTE.find((n) => n.slug === slug);

/** Le note che si vedono: indice, feed e sitemap. */
export const notePubblicate = () => NOTE.filter((n) => !n.bozza);

export interface RigaCrescita {
  territorio: string;
  /** Comuni con la spesa in entrambi gli anni */
  comuni: number;
  /** Di questi, quanti hanno speso di piu' per abitante */
  inCrescita: number;
  primaPc: number;
  dopoPc: number;
  variazione: number;
}

/**
 * Spesa per abitante in due anni sugli STESSI comuni (quelli con la spesa in entrambi): cosi' un comune che entra o
 * esce dai dati non sposta il confronto. Per abitante = somma dei pagamenti / somma dei residenti di quell'anno.
 */
export function crescitaSpesa(dopo: RigaTabella[], prima: RigaTabella[], chiave: (r: RigaTabella) => string): RigaCrescita[] {
  const P = new Map(prima.map((r) => [r.istat, r]));
  const acc = new Map<string, { e1: number; p1: number; e0: number; p0: number; n: number; su: number }>();
  for (const r of dopo) {
    const p = P.get(r.istat);
    if (!p || r.expenditure_total == null || p.expenditure_total == null || !r.population || !p.population) continue;
    const k = chiave(r);
    const a = acc.get(k) ?? { e1: 0, p1: 0, e0: 0, p0: 0, n: 0, su: 0 };
    a.e1 += r.expenditure_total;
    a.p1 += r.population;
    a.e0 += p.expenditure_total;
    a.p0 += p.population;
    a.n++;
    if (r.expenditure_total / r.population > p.expenditure_total / p.population) a.su++;
    acc.set(k, a);
  }
  return [...acc]
    .map(([territorio, a]) => {
      const dopoPc = a.e1 / a.p1;
      const primaPc = a.e0 / a.p0;
      return { territorio, comuni: a.n, inCrescita: a.su, primaPc, dopoPc, variazione: (dopoPc / primaPc - 1) * 100 };
    })
    .sort((x, y) => y.variazione - x.variazione);
}

const cella = (v: string | number) => (typeof v === "number" ? (Math.round(v * 10) / 10).toString().replace(".", ",") : /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function csvCrescita(righe: RigaCrescita[], annoPrima: number, annoDopo: number): string {
  const testa = ["Territorio", "Comuni confrontati", "Comuni con spesa per abitante in crescita", `Spesa per abitante ${annoPrima}`, `Spesa per abitante ${annoDopo}`, "Variazione %"];
  return (
    "\uFEFF" +
    [testa, ...righe.map((r) => [r.territorio, r.comuni, r.inCrescita, r.primaPc, r.dopoPc, r.variazione])].map((l) => l.map(cella).join(";")).join("\r\n") +
    "\r\n"
  );
}

// ------------------------------------------------------------------ spese rigide e servizio del debito (P1 e P4)
export const SOGLIA_RIGIDE = 48;
export const SOGLIA_DEBITO = 16;

export interface RigaParametri {
  gruppo: string;
  /** Comuni con la stima (incassi completi) */
  comuni: number;
  medianaRigide: number;
  oltreRigide: number;
  medianaDebito: number;
  oltreDebito: number;
  /** Oltre entrambe le soglie */
  entrambe: number;
}

/** Mediana come percentile_cont(0.5) di Postgres: con un numero pari di valori, la media dei due centrali. */
export function mediana(v: number[]): number {
  if (!v.length) return NaN;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * P1 e P4 per gruppo (regione, fascia...): conta solo i comuni con la stima, cioe' con entrambi i valori non nulli
 * (i comuni con incassi incompleti hanno null, vedi parametri_cassa). Ordinato per quota oltre la soglia P1.
 */
export function parametriPer(righe: RigaTabella[], chiave: (r: RigaTabella) => string): RigaParametri[] {
  const acc = new Map<string, { r: number[]; d: number[]; e: number }>();
  for (const x of righe) {
    if (x.spese_rigide == null || x.servizio_debito == null) continue;
    const k = chiave(x);
    const a = acc.get(k) ?? { r: [], d: [], e: 0 };
    a.r.push(x.spese_rigide);
    a.d.push(x.servizio_debito);
    if (x.spese_rigide > SOGLIA_RIGIDE && x.servizio_debito > SOGLIA_DEBITO) a.e++;
    acc.set(k, a);
  }
  return [...acc].map(([gruppo, a]) => ({
    gruppo,
    comuni: a.r.length,
    medianaRigide: mediana(a.r),
    oltreRigide: a.r.filter((v) => v > SOGLIA_RIGIDE).length,
    medianaDebito: mediana(a.d),
    oltreDebito: a.d.filter((v) => v > SOGLIA_DEBITO).length,
    entrambe: a.e,
  }));
}

export interface PersistenzaRigide {
  /** Comuni oltre la soglia P1 in ogni anno, nell'ordine delle tabelle ricevute */
  perAnno: number[];
  /** Di quelli oltre la soglia nell'ultimo anno, quanti lo erano anche in quello prima */
  anchePrima: number;
  /** ... in tutti gli anni */
  sempre: number;
  /** ... in nessuno degli anni precedenti (un anno senza stima non conta come oltre) */
  soloUltimo: number;
}

/** Quanto dura il superamento della soglia delle spese rigide. Le tabelle vanno dalla piu' vecchia alla piu' recente. */
export function persistenzaRigide(tabelle: RigaTabella[][]): PersistenzaRigide {
  const oltre = tabelle.map((t) => new Set(t.filter((x) => x.spese_rigide != null && x.spese_rigide > SOGLIA_RIGIDE).map((x) => x.istat)));
  const precedenti = oltre.slice(0, -1);
  const ultimi = [...(oltre.at(-1) ?? [])];
  return {
    perAnno: oltre.map((s) => s.size),
    anchePrima: ultimi.filter((i) => precedenti.at(-1)?.has(i)).length,
    sempre: ultimi.filter((i) => precedenti.every((s) => s.has(i))).length,
    soloUltimo: ultimi.filter((i) => !precedenti.some((s) => s.has(i))).length,
  };
}

export function csvParametri(righe: RigaParametri[], anno: number): string {
  const testa = ["Gruppo", `Comuni con la stima ${anno}`, "Spese rigide, mediana %", `Oltre ${SOGLIA_RIGIDE}%`, "Servizio del debito, mediana %", `Oltre ${SOGLIA_DEBITO}%`, "Oltre entrambe"];
  return (
    "\uFEFF" +
    [testa, ...righe.map((r) => [r.gruppo, r.comuni, r.medianaRigide, r.oltreRigide, r.medianaDebito, r.oltreDebito, r.entrambe])].map((l) => l.map(cella).join(";")).join("\r\n") +
    "\r\n"
  );
}

/** Il modulo d'iscrizione compare solo quando la newsletter e' attiva: prima serve migrations/0003_newsletter.sql sul D1 vero. */
export const ISCRIZIONE_ATTIVA: boolean = false;
