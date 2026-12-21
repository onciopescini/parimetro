"use client";

// Una cella KPI del quadro: valore grande e scostamento in %, con il segno.
// Lo scostamento e' neutro (niente verde/rosso): spendere piu' dei simili non e' di per se' ne' bene ne' male.
// `invert` resta nella firma per chi lo passa, ma non colora piu' nulla.

import { TrendingDown, TrendingUp } from "lucide-react";

export default function KpiCard({
  label,
  value,
  diff,
  baseline = "vs media nazionale",
}: {
  label: string;
  value: string;
  diff: number | null;
  /** Contro cosa è calcolato il diff: cambia con la base di confronto scelta */
  baseline?: string;
  invert?: boolean;
}) {
  const pct = (x: number) => new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(x);
  return (
    <div className="rounded-lg border border-[var(--color-bordo)] bg-carta p-4">
      <div className="text-xs uppercase tracking-wide text-grigio">{label}</div>
      <div className="mt-1 font-display text-2xl font-semibold text-inchiostro">{value}</div>
      {diff != null && (
        <div
          className="mt-2 inline-flex items-center gap-1 rounded-sm bg-crema px-2 py-0.5 text-xs font-medium text-inchiostro"
        >
          {diff >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {diff >= 0 ? "+" : "−"}{pct(Math.abs(diff))}% {baseline}
        </div>
      )}
    </div>
  );
}
