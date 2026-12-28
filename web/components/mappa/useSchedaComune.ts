"use client";

// La scheda del comune aperto sulla mappa: un file per comune (storico + confronti di ogni anno) e uno per le medie
// nazionali. I dati dell'anno si ricavano dall'anno della mappa, cosi' cambiando anno a scheda aperta testata e
// confronti restano allineati.
import { useCallback, useMemo, useRef, useState } from "react";
import type { MunicipalityProps } from "@/components/map/tipi";
import type { MunicipalityDetail, NationalAverages, PeerComparison } from "@/components/drawer/BudgetDrawer";
import type { CategorieComune } from "@/lib/categorie";
import type { RedditoAnno } from "@/lib/reddito";
import type { Parametri } from "@/lib/parametri";
import type { Investimenti } from "@/lib/investimenti";
import type { Appalti, Concorrenza } from "@/lib/appalti";
import type { NotizieComune } from "@/lib/notizie";
import { URL_DATI, leggi } from "@/lib/dati";

/** Cio' che serve per aprire il drawer: anagrafica, non i bilanci. */
export type Anagrafica = Pick<MunicipalityProps, "istat" | "name" | "region" | "province" | "population">;

/** Riga della ricerca: anagrafica piu' il punto su cui volare. */
export type Risultato = Anagrafica & { lon: number; lat: number };

/** Il file di un comune (public/dati/comune/ISTAT.json): storico e dati per anno. */
export type SchedaComune = {
  history: MunicipalityDetail["history"];
  peers: Record<string, PeerComparison | null>;
  categorie?: Record<string, CategorieComune | null>;
  reddito?: Record<string, RedditoAnno> | null;
  parametri?: Parametri | null;
  investimenti?: Investimenti | null;
  appalti?: Appalti | null;
  notizie?: NotizieComune | null;
  concorrenza?: Concorrenza | null;
  /** Confine come tracciato SVG */
  sagoma?: string | null;
};

export function useSchedaComune(anno: number) {
  const [scheda, setScheda] = useState<{ anagrafica: Anagrafica; dati: SchedaComune; nazionale: Record<string, NationalAverages> } | null>(null);
  const [erroreScheda, setErroreScheda] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const ultimaRichiesta = useRef(0);

  const apri = useCallback(async (p: Anagrafica) => {
    // Clic rapidi su due comuni: vale solo l'ultimo, anche se la sua risposta arriva prima dell'altra
    const richiesta = ++ultimaRichiesta.current;
    try {
      const [dati, nazionale] = await Promise.all([
        leggi<SchedaComune>(`${URL_DATI}/comune/${p.istat}.json`),
        leggi<Record<string, NationalAverages>>(`${URL_DATI}/nazionale.json`),
      ]);
      if (richiesta !== ultimaRichiesta.current) return;
      setScheda({ anagrafica: p, dati, nazionale });
      setErroreScheda(null);
      setOpen(true);
    } catch (e) {
      if (richiesta !== ultimaRichiesta.current) return;
      console.error(`Scheda di ${p.name} non caricata:`, e);
      setErroreScheda(`Non riesco a caricare i dati di ${p.name}. Controlla la connessione e riprova.`);
    }
  }, []);

  const a = String(anno);
  const detail = useMemo<MunicipalityDetail | null>(
    () => (scheda ? { ...scheda.anagrafica, history: scheda.dati.history ?? [] } : null),
    [scheda],
  );

  return {
    apri,
    open,
    setOpen,
    erroreScheda,
    chiudiErrore: () => setErroreScheda(null),
    detail,
    avg: scheda?.nazionale[a] ?? null,
    peers: scheda?.dati.peers[a] ?? null,
    categorie: scheda?.dati.categorie?.[a] ?? null,
    reddito: scheda?.dati.reddito?.[a] ?? null,
    dati: scheda?.dati ?? null,
  };
}
