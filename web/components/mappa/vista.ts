"use client";

// Lo stato della vista della mappa: gli esercizi disponibili, la URL che la descrive (ogni schermata e' un link
// condivisibile) e il saluto dopo l'accesso dal link nell'email.
import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import type { MetricKey } from "@/components/map/metriche";
import { URL_DATI, leggi, percorsoClassifica, selezionaClassifica } from "@/lib/dati";
import type { RankingFilters, RankingQuery, RankingRow } from "@/components/ranking/RankingPanel";

/**
 * Gli esercizi dichiarati dalla sorgente (anni.json) e l'anno da passare alla mappa. Quest'ultimo avanza solo quando
 * e' confermato dalla sorgente: resta null finche' non lo sappiamo, cosi' la mappa non parte con un anno provvisorio
 * e non spreca una richiesta da 5 MB.
 */
export function useAnni(year: number, setYear: Dispatch<SetStateAction<number>>) {
  const [years, setYears] = useState<number[]>([]);
  useEffect(() => {
    let annullato = false;
    (async () => {
      const anni = await leggi<number[]>(`${URL_DATI}/anni.json`);
      if (annullato || !anni.length) return;
      setYears(anni);
      // Se l'anno scelto non esiste in questa sorgente, scivola sull'ultimo utile
      setYear((y) => (anni.includes(y) ? y : anni[anni.length - 1]));
    })().catch((e) => {
      // Senza anni.json il sito e' vuoto per costruzione: dirlo chiaramente vale piu' di una promise rifiutata anonima.
      console.error("Dati statici assenti in public/dati: genera i file con l'ETL (05_esporta_statico.py).", e);
    });
    return () => {
      annullato = true;
    };
  }, [setYear]);

  const [annoMappa, setAnnoMappa] = useState<number | null>(null);
  // Si aggiorna durante il render (non in un effetto): e' lo schema che React indica per derivare stato da altro
  // stato, e evita un render con l'anno vecchio.
  if (years.includes(year) && annoMappa !== year) setAnnoMappa(year);
  return { years, annoMappa };
}

export interface Vista {
  anno: number | null;
  alt: MetricKey;
  col: MetricKey;
  perCapita: boolean;
  comuniOvunque: boolean;
  /** Il comune aperto nella scheda, se c'e' */
  comune: string | null;
}

/** La query string che descrive la vista. */
export function queryVista(v: Vista & { anno: number }): string {
  const p = new URLSearchParams();
  p.set("anno", String(v.anno));
  p.set("alt", v.alt);
  p.set("col", v.col);
  p.set("pc", v.perCapita ? "1" : "0");
  p.set("lod", v.comuniOvunque ? "comuni" : "province");
  if (v.comune) p.set("comune", v.comune);
  return p.toString();
}

/**
 * Stato -> query string. replaceState e non push: la vista cambia in continuazione mentre si regolano i controlli, e
 * riempire la cronologia renderebbe il tasto Indietro inservibile.
 */
export function useVistaNellaUrl({ anno, alt, col, perCapita, comuniOvunque, comune }: Vista) {
  useEffect(() => {
    if (anno === null) return;
    window.history.replaceState(null, "", `?${queryVista({ anno, alt, col, perCapita, comuniOvunque, comune })}`);
  }, [anno, alt, col, perCapita, comuniOvunque, comune]);
}

/** Appena entrati dal link nell'email: un saluto breve, poi si toglie il segno dall'indirizzo. */
export function useBenvenuto() {
  const [benvenuto, setBenvenuto] = useState(false);
  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.searchParams.get("accesso") !== "ok") return;
    u.searchParams.delete("accesso");
    window.history.replaceState(null, "", u.pathname + (u.search ? u.search : ""));
    const a = setTimeout(() => setBenvenuto(true), 0);
    const b = setTimeout(() => setBenvenuto(false), 5000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);
  return benvenuto;
}

/** Le classifiche dell'anno. Italia: un file pre-generato per combinazione; regione: un file per metrica, filtrato qui. */
export function useClassifiche(anno: number) {
  const caricaFiltri = useCallback(() => leggi<RankingFilters>(`${URL_DATI}/classifiche/filtri-${anno}.json`), [anno]);
  const caricaClassifica = useCallback(
    (q: RankingQuery) =>
      leggi<RankingRow[]>(percorsoClassifica(anno, q.metric, q.desc, q.fascia, q.region)).then(
        (righe) => selezionaClassifica(righe, q.desc, q.fascia, q.region) as RankingRow[],
      ),
    [anno],
  );
  return { caricaFiltri, caricaClassifica };
}
