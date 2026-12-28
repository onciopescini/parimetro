// Legenda cromatica della mappa e avvisi di caricamento. Niente deck.gl: solo HTML sopra la mappa.
import { METRIC_LABELS, type MetricKey } from "./metriche";
import { GRADIENTE_LEGENDA } from "./scale";

export function Legenda({ metrica }: { metrica: MetricKey }) {
  return (
    <div className="pointer-events-none absolute bottom-4 left-4 rounded-md border border-bordo bg-nebbia px-3 py-2">
      <div className="mb-1 text-xs uppercase tracking-wider text-grigio">{METRIC_LABELS[metrica]}</div>
      <div className="h-1.5 w-36 rounded-xs" style={{ background: GRADIENTE_LEGENDA }} />
      <div className="mt-1 flex justify-between text-xs text-grigio">
        <span>basso</span>
        <span>alto</span>
      </div>
    </div>
  );
}

export function StatoCaricamento({ anno, loading, errore, riprova }: { anno: number; loading: boolean; errore: boolean; riprova: () => void }) {
  if (loading) {
    return (
      <div className="absolute right-4 top-4 rounded-md border border-bordo bg-nebbia px-3 py-1.5 text-xs text-inchiostro">
        Caricamento bilanci {anno}…
      </div>
    );
  }
  if (!errore) return null;
  return (
    <div role="alert" className="absolute right-4 top-4 flex items-center gap-3 rounded-md border border-bordo bg-nebbia px-4 py-2 text-xs text-inchiostro">
      Non riesco a caricare i bilanci {anno}: la mappa mostra ancora l&apos;anno precedente.
      <button type="button" onClick={riprova} className="rounded-md bg-inchiostro px-3 py-1 font-semibold text-nebbia">
        Riprova
      </button>
    </div>
  );
}
