// Note mensili: brevi analisi datate, con grafico, tabella e CSV. L'elenco serve all'indice /note e al feed RSS.
// Ogni nota ha la sua pagina in app/note/<slug>/ e, se ha dati, la route dati.csv accanto.
import type { RigaTabella } from "./tabella";

export interface Nota {
  slug: string;
  titolo: string;
  /** Data di pubblicazione, ISO */
  data: string;
  sommario: string;
}

export const NOTE: Nota[] = [
  {
    slug: "2026-12-spesa-per-regione",
    titolo: "Nel 2024 i comuni hanno pagato il 5,7% in più per abitante: la crescita regione per regione",
    data: "2026-12-21",
    sommario:
      "Sugli stessi comuni, la spesa di cassa per abitante passa da 1.395 a 1.474 euro. Cresce in tutte le regioni, dal 2% della Campania al 20% del Molise.",
  },
];

export const notaDa = (slug: string) => NOTE.find((n) => n.slug === slug);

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
