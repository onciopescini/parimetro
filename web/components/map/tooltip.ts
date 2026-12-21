// Il riquadro che compare passando su un comune o una provincia. HTML in stringa perche' deck.gl lo vuole cosi':
// ogni valore che viene dai dati passa da escapeHtml.
import { METRIC_LABELS, type MetricKey } from "./metriche";
import { metricValue } from "./scale";

export const escapeHtml = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

const fmt = (v: number | null | undefined) =>
  v == null || !Number.isFinite(v) ? "—" : new Intl.NumberFormat("it-IT", { useGrouping: "always", maximumFractionDigits: 0 }).format(v);

/** `p` e' un comune (ha `name`) o una provincia (ha solo `province`). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function htmlTooltip(p: any, heightMetric: MetricKey, colorMetric: MetricKey, perCapita: boolean): string {
  const name = escapeHtml(p.name ?? p.province);
  const regola = escapeHtml(p.name ? p.province : p.region);
  const unit = perCapita ? " €/ab" : " €";
  const unitaDi = (m: MetricKey) => (m === "fhi" ? "" : m === "income" ? " €/contribuente" : unit);
  const riga = (m: MetricKey) => `
            <div style="display:flex;justify-content:space-between;font-size:12px;gap:12px">
              <span style="color:var(--color-grigio)">${METRIC_LABELS[m]}</span>
              <span>${fmt(metricValue(p, m, perCapita))}${unitaDi(m)}</span>
            </div>`;
  return `
          <div style="font-family:Figtree,ui-sans-serif,system-ui;min-width:190px;padding:12px 14px;border-radius:20px;
                      background:var(--color-crema);border:1px solid var(--color-bordo);color:var(--color-inchiostro);
                      box-shadow:0 8px 24px rgba(27,26,46,.25)">
            <div style="font-weight:700;font-size:15px;margin-bottom:2px">${name}</div>
            <div style="font-size:11px;color:var(--color-grigio);margin-bottom:8px">${regola} · ${fmt(p.population)} ab.</div>${riga(heightMetric)}${riga(colorMetric)}
            ${p.fhi != null ? `<div style="margin-top:8px;font-size:11px">Percentile ${fmt(p.fhi)} su 100</div>` : ""}
          </div>`;
}
