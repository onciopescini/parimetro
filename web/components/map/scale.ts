// Dal valore al colore e all'altezza: metriche, rampe cromatiche, quantili. Funzioni pure, senza deck.gl, provate in
// tests/mappa-scale.test.ts.
import type { MetricKey } from "./metriche";

const METRIC_KEYS: Record<"debt" | "revenue" | "expenditure", [string, string]> = {
  debt: ["debt_total", "debt_pc"],
  revenue: ["revenue_total", "revenue_pc"],
  expenditure: ["expenditure_total", "expenditure_pc"],
};

// Un dato mancante e' NaN, mai zero: zero lo colorerebbe come il valore peggiore (o il migliore) della scala,
// mentre NaN finisce in grigio ("dato mancante") e il tooltip mostra un trattino.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function metricValue(p: any, metric: MetricKey, perCapita: boolean): number {
  if (!p) return NaN;
  if (metric === "fhi") return p.fhi ?? NaN;
  // Il reddito manca dove e' oscurato: NaN, non zero, cosi' non finisce nella scala come "il piu' povero"
  if (metric === "income") return p.reddito_medio ?? NaN;
  if (metric === "surplus") {
    const v = p.surplus_deficit ?? NaN;
    return perCapita ? v / Math.max(p.population ?? 1, 1) : v;
  }
  const [abs, pc] = METRIC_KEYS[metric];
  return (perCapita ? p[pc] : p[abs]) ?? NaN;
}

// Una rampa sola per tutte le metriche: dal petrolio scuro (basso) all'arancio chiaro (alto), con la luminosita' che
// cresce sempre. Si legge anche senza distinguere i colori, e non dice "bene" o "male": spendere di piu' non e' un
// voto. Prima c'era un semaforo verde-ambra-rosso, che un giudizio lo dava.
export const RAMPA: [number, number, number][] = [
  [26, 90, 107],
  [47, 131, 148],
  [109, 175, 184],
  [169, 205, 207],
  [255, 208, 176],
];

function mix(a: number[], b: number[], t: number): number[] {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

export function rampColor(
  stops: [number, number, number][],
  t: number,
  alpha = 205,
): [number, number, number, number] {
  // Un valore non finito (dato mancante, dominio degenere) non deve far
  // esplodere il layer: lo si tratta come estremo basso della rampa.
  const x = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
  const segments = stops.length - 1;
  const i = Math.min(segments - 1, Math.floor(x * segments));
  const c = mix(stops[i], stops[i + 1], x * segments - i);
  return [c[0], c[1], c[2], alpha];
}

// Normalizzazione robusta agli outlier (5°–95° percentile di default;
// lo=0/hi=1 restituiscono il min–max reale)
export function quantiles(values: number[], lo = 0.05, hi = 0.95): [number, number] {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return [0, 1];
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
  const a = q(lo);
  const b = q(hi);
  return a === b ? [a, a + 1] : [a, b];
}

export function norm(v: number, [lo, hi]: [number, number]): number {
  return Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
}

/** Il gradiente CSS della legenda: gli stessi colori della mappa, dal minimo al massimo. */
export const GRADIENTE_LEGENDA = `linear-gradient(90deg,${RAMPA.map((c) => `rgb(${c.join(",")})`).join(",")})`;

/** I quantili su cui tagliare la scala: 1-99 in log, 5-95 robusta, min-max in "full". Il reddito non va mai in log. */
export type Scala = "robust" | "log" | "full";
export const scalaPer = (m: MetricKey, scala: Scala): Scala => (m === "income" && scala === "log" ? "robust" : scala);
export function quantiliPer(m: MetricKey, scala: Scala): [number, number] {
  const sc = scalaPer(m, scala);
  return sc === "full" ? [0, 1] : sc === "log" ? [0.01, 0.99] : [0.05, 0.95];
}
/** In log si lavora sul valore trasformato; il segno resta (l'avanzo puo' essere negativo). */
export const trasforma = (m: MetricKey, scala: Scala) => (v: number) =>
  scalaPer(m, scala) === "log" ? Math.sign(v) * Math.log10(1 + Math.abs(v)) : v;
