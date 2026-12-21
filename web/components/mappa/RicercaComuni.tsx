"use client";

// Ricerca dei comuni nel pannello della mappa. Gira nel browser su un indice di ~7.900 righe scaricato una volta
// sola: niente server. leggi() solleva sugli errori invece di restituire lista vuota, cosi' un download fallito non
// sembra un comune che non esiste.
import { useCallback, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { cerca } from "@/lib/dati";
import type { Risultato } from "./useSchedaComune";

export function useRicerca() {
  const [query, setQuery] = useState("");
  const [trovati, setRisultati] = useState<Risultato[]>([]);
  // Sotto i 2 caratteri non si mostra nulla, anche se restano risultati vecchi
  const risultati = query.trim().length < 2 ? [] : trovati;

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    // Debounce: senza, ogni tasto premuto è una query
    const t = setTimeout(() => {
      cerca(q)
        .then(setRisultati)
        .catch((e) => {
          // Svuotare la lista è giusto, ma l'errore va detto: altrimenti un timeout sembra un comune che non esiste.
          console.error("Ricerca fallita:", e);
          setRisultati([]);
        });
    }, 220);
    return () => clearTimeout(t);
  }, [query]);

  return {
    query,
    setQuery,
    risultati,
    svuota: useCallback(() => {
      setQuery("");
      setRisultati([]);
    }, []),
  };
}

const numero = new Intl.NumberFormat("it-IT", { useGrouping: "always" });

export function RicercaComuni({
  query,
  setQuery,
  risultati,
  onScegli,
}: {
  query: string;
  setQuery: (q: string) => void;
  risultati: Risultato[];
  onScegli: (r: Risultato) => void;
}) {
  return (
    <div className="relative mt-3" data-guida="cerca">
      <Search size={13} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-grigio" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cerca un comune…"
        aria-label="Cerca un comune per nome o codice ISTAT"
        className="w-full rounded-xl border border-[var(--color-bordo)] bg-carta py-1.5 pl-7 pr-7 text-xs text-inchiostro placeholder:text-grigio focus:border-mirtillo focus:outline-none"
      />
      {query && (
        <button
          onClick={() => setQuery("")}
          aria-label="Cancella la ricerca"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-grigio hover:text-inchiostro"
        >
          <X size={13} />
        </button>
      )}

      {risultati.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-[var(--color-bordo)] bg-crema py-1 shadow-[0_12px_40px_rgba(27,26,46,0.2)]">
          {risultati.map((r) => (
            <li key={r.istat}>
              <button onClick={() => onScegli(r)} className="w-full px-2 py-1.5 text-left hover:bg-sabbia/30">
                <div className="text-xs text-inchiostro">{r.name}</div>
                <div className="text-xs text-grigio">
                  {r.province} · {numero.format(r.population)} ab
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
