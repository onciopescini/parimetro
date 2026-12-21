"use client";

// Caricamento dei dati della mappa per anno: comuni-ANNO.json (poligoni) e province-ANNO.json (colonne), con cache
// degli anni gia' visti e prefetch degli anni vicini. Un errore lascia sulla mappa l'anno precedente e si puo' riprovare.
import { useEffect, useRef, useState } from "react";
import { EMPTY_FC, type MuniFC, type ProvinceAgg } from "./tipi";

/** Una risposta HTTP non riuscita (per esempio la pagina 404 di Pages, in HTML) e' un errore, non JSON da leggere. */
function jsonOErrore(r: Response) {
  if (!r.ok) throw new Error(`${r.url}: HTTP ${r.status}`);
  return r.json();
}

const valore = (fc: unknown, prov: unknown) => ({
  fc: (fc ?? EMPTY_FC) as MuniFC,
  prov: (Array.isArray(prov) ? prov : []) as ProvinceAgg[],
});

export interface DatiMappa {
  munis: MuniFC | null;
  provinces: ProvinceAgg[];
  loading: boolean;
  /** Il caricamento di questo anno e' fallito */
  errore: boolean;
  riprova: () => void;
}

export function useDatiMappa(year: number, dataUrl: string): DatiMappa {
  const [munis, setMunis] = useState<MuniFC | null>(null);
  const [provinces, setProvinces] = useState<ProvinceAgg[]>([]);
  // Quale combinazione anno/cartella ha gia' finito di caricare. "Sta caricando" si deriva da qui, senza impostarlo
  // all'inizio dell'effetto.
  const [caricatoPer, setCaricatoPer] = useState<string | null>(null);
  // L'elenco degli anni (anni.json, scritto dall'ETL): serve al prefetch
  const [anniTutti, setAnniTutti] = useState<number[] | null>(null);
  const chiaveDati = `${dataUrl}|${year}`;
  // L'anno il cui caricamento e' fallito (per mostrarlo e riprovare) e il contatore dei tentativi
  const [errorePer, setErrorePer] = useState<string | null>(null);
  const [tentativo, setTentativo] = useState(0);

  /** Gli anni gia' caricati (o arrivati in prefetch): tornare su un anno gia' visto e' istantaneo, senza rifare ~5 MB. */
  const cacheAnni = useRef(new Map<string, { fc: MuniFC; prov: ProvinceAgg[] }>());
  /** Prefetch partiti ma non ancora in cache */
  const prefetchInCorso = useRef(new Set<string>());

  // ---- I due livelli dell'anno scelto ----
  useEffect(() => {
    const inCache = cacheAnni.current.get(chiaveDati);
    if (inCache) {
      setMunis(inCache.fc);
      setProvinces(inCache.prov);
      setCaricatoPer(chiaveDati);
      return;
    }

    let alive = true;
    const ctrl = new AbortController();
    Promise.all([
      fetch(`${dataUrl}/comuni-${year}.json`, { signal: ctrl.signal }).then(jsonOErrore),
      fetch(`${dataUrl}/province-${year}.json`, { signal: ctrl.signal }).then(jsonOErrore),
    ])
      .then(([fc, prov]) => {
        const val = valore(fc, prov);
        cacheAnni.current.set(chiaveDati, val);
        if (!alive) return;
        setMunis(val.fc);
        setProvinces(val.prov);
        setErrorePer(null);
      })
      // L'abort di un cambio anno non e' un errore: e' la corsa vinta da un'altra
      .catch((e: unknown) => {
        if (alive && e instanceof Error && e.name !== "AbortError") {
          console.error(e);
          setErrorePer(chiaveDati);
        }
      })
      .finally(() => alive && setCaricatoPer(chiaveDati));
    return () => {
      alive = false;
      ctrl.abort();
    };
  }, [year, dataUrl, chiaveDati, tentativo]);

  // ---- L'elenco degli anni, per il prefetch dei vicini ----
  useEffect(() => {
    let alive = true;
    fetch(`${dataUrl}/anni.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((a) => {
        if (alive && Array.isArray(a) && a.length) setAnniTutti(a.map(Number));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [dataUrl]);

  // ---- Prefetch dell'anno vicino: il click su "2023" parte gia' a meta' ----
  useEffect(() => {
    if (!anniTutti) return;
    const i = anniTutti.indexOf(year);
    for (const vicino of [anniTutti[i - 1], anniTutti[i + 1]]) {
      if (vicino == null) continue;
      const k = `${dataUrl}|${vicino}`;
      if (cacheAnni.current.has(k) || prefetchInCorso.current.has(k)) continue;
      prefetchInCorso.current.add(k);
      (async () => {
        try {
          const [r1, r2] = await Promise.all([fetch(`${dataUrl}/comuni-${vicino}.json`), fetch(`${dataUrl}/province-${vicino}.json`)]);
          if (!r1.ok || !r2.ok) return;
          const [fc, prov] = await Promise.all([r1.json(), r2.json()]);
          if (!cacheAnni.current.has(k)) cacheAnni.current.set(k, valore(fc, prov));
        } catch {
          // in prefetch gli errori non toccano l'utente: la fetch vera li mostrera'
        } finally {
          prefetchInCorso.current.delete(k);
        }
      })();
    }
  }, [anniTutti, year, dataUrl]);

  const loading = caricatoPer !== chiaveDati;
  return {
    munis,
    provinces,
    loading,
    errore: !loading && errorePer === chiaveDati,
    riprova: () => {
      setCaricatoPer(null);
      setTentativo((t) => t + 1);
    },
  };
}
