// Dal valore al colore e all'altezza: metriche, rampe cromatiche, quantili. Funzioni pure, senza deck.gl, provate in
// tests/mappa-scale.test.ts.
import type { MetricKey } from "./metriche";

export const HIGHER_IS_WORSE: Record<MetricKey, boolean> = {
  debt: true,
  expenditure: true,
  revenue: false,
  surplus: false,
  fhi: false,
  // Non e' un giudizio: la rampa del reddito va dal basso (scuro) all'alto (chiaro), senza inversione
  income: true,
};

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

// ---------------------------------------------------------- //
// Color ramp divergente dark-friendly
// #10B981 (stabilità) → #F59E0B (attenzione) → #EF4444 (criticità)
// ---------------------------------------------------------- //
export type PaletteKey = "health" | "cost" | "income";

export const RAMPS: Record<PaletteKey, [number, number, number][]> = {
  // Salute finanziaria: verde stabilità → ambra attenzione → rosso criticità
  health: [
    [16, 185, 129],
    [245, 158, 11],
    [239, 68, 68],
  ],
  // Grandezze monetarie: blu/verde in basso → rosso in alto
  // Reddito: sequenziale, dal blu notte al giallo
  income: [
    [30, 41, 120],
    [37, 99, 235],
    [14, 165, 233],
    [16, 185, 129],
    [250, 204, 21],
  ],
  cost: [
    [37, 99, 235],
    [14, 165, 233],
    [16, 185, 129],
    [245, 158, 11],
    [239, 68, 68],
  ],
};

export const CSS_STOPS: Record<PaletteKey, string> = {
  health: "#10B981,#F59E0B,#EF4444",
  cost: "#2563EB,#0EA5E9,#10B981,#F59E0B,#EF4444",
  income: "#1E2978,#2563EB,#0EA5E9,#10B981,#FACC15",
};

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

/** Il gradiente CSS della legenda: per le metriche "alto = buono" la rampa va al contrario, come sulla mappa. */
export function gradienteLegenda(metrica: MetricKey, palette: PaletteKey): string {
  const stop = HIGHER_IS_WORSE[metrica] ? CSS_STOPS[palette] : CSS_STOPS[palette].split(",").reverse().join(",");
  return `linear-gradient(90deg,${stop})`;
}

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
