// Legenda cromatica della mappa e avvisi di caricamento. Niente deck.gl: solo HTML sopra la mappa.
import { METRIC_LABELS, type MetricKey } from "./metriche";
import { gradienteLegenda, type PaletteKey } from "./scale";

export function Legenda({ metrica, palette }: { metrica: MetricKey; palette: PaletteKey }) {
  return (
    <div className="pointer-events-none absolute bottom-4 left-4 rounded-3xl border border-[var(--color-bordo)] bg-crema px-3 py-2">
      <div className="mb-1 text-xs uppercase tracking-wider text-grigio">{METRIC_LABELS[metrica]}</div>
      <div className="h-1.5 w-36 rounded-full" style={{ background: gradienteLegenda(metrica, palette) }} />
      <div className="mt-1 flex justify-between text-xs text-grigio">
        <span>min</span>
        <span>max</span>
      </div>
    </div>
  );
}

export function StatoCaricamento({ anno, loading, errore, riprova }: { anno: number; loading: boolean; errore: boolean; riprova: () => void }) {
  if (loading) {
    return (
      <div className="absolute right-4 top-4 rounded-full border border-[var(--color-bordo)] bg-crema px-3 py-1.5 text-xs text-inchiostro">
        Caricamento bilanci {anno}…
      </div>
    );
  }
  if (!errore) return null;
  return (
    <div role="alert" className="absolute right-4 top-4 flex items-center gap-3 rounded-full border border-[var(--color-bordo)] bg-crema px-4 py-2 text-xs text-inchiostro">
      Non riesco a caricare i bilanci {anno}: la mappa mostra ancora l&apos;anno precedente.
      <button type="button" onClick={riprova} className="rounded-full bg-inchiostro px-3 py-1 font-semibold text-crema">
        Riprova
      </button>
    </div>
  );
}
