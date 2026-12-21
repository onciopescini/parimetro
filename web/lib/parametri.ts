// Spese rigide e servizio del debito: due parametri del DM 28 dicembre 2018 ricostruiti sulla cassa SIOPE.
// Il decreto li calcola sul rendiconto (competenza); qui sono stime, da verificare sul rendiconto del comune.
// Calcolo in db/migrations/20261223100000_parametri_cassa.sql, spiegazione in docs/parametri-ministeriali.md.

export interface ParametriAnno {
  /** P1: personale, IRAP, interessi e rimborso prestiti pagati, in % degli incassi correnti */
  spese_rigide: number | null;
  /** P4: interessi (senza mora e anticipazioni) e rimborso prestiti pagati, in % degli incassi correnti */
  servizio_debito: number | null;
  /** Interessi e rimborsi pagati per abitante, in euro */
  debito_pagato_pc: number | null;
  /** Incassi correnti trasmessi solo in parte: i due rapporti non sono calcolabili */
  incassi_incompleti?: boolean;
}

export interface ParametriNazionali {
  n: number;
  mediana_spese_rigide: number | null;
  mediana_servizio_debito: number | null;
  oltre_soglia_spese_rigide: number;
  oltre_soglia_servizio_debito: number;
  incassi_incompleti?: number;
}

export interface Parametri {
  soglie: { spese_rigide: number; servizio_debito: number; decreto: string };
  anni: Record<string, ParametriAnno> | null;
  nazionali: Record<string, ParametriNazionali | null>;
}

/** Soglie dei comuni nel decreto: usate se il file non le porta (export precedenti). */
export const SOGLIE = { spese_rigide: 48, servizio_debito: 16, decreto: "DM 28 dicembre 2018" };

/** Fra la soglia e questa distanza (in punti) la stima di cassa non basta a dire da che parte sta il comune. */
export const MARGINE_INCERTEZZA = 5;

export type Posizione = "sotto" | "vicino" | "sopra";

/**
 * Dove sta la stima rispetto alla soglia del decreto. "vicino" entro MARGINE_INCERTEZZA punti, da entrambe le
 * parti: la cassa puo' scostarsi di alcuni punti dal valore ufficiale (a Palermo 37,2 contro 30,8), quindi
 * vicino alla soglia non si puo' dire da che parte cada il parametro vero.
 */
export function posizione(valore: number | null | undefined, soglia: number): Posizione | null {
  if (valore == null || !Number.isFinite(Number(valore))) return null;
  const v = Number(valore);
  if (Math.abs(v - soglia) <= MARGINE_INCERTEZZA) return "vicino";
  return v > soglia ? "sopra" : "sotto";
}

export const FRASE_POSIZIONE: Record<Posizione, string> = {
  sotto: "sotto la soglia",
  vicino: "vicino alla soglia: la stima di cassa non basta per dire da che parte sta",
  sopra: "sopra la soglia: da verificare sul rendiconto",
};

/** I parametri dell'anno richiesto, con le soglie e il riferimento nazionale dello stesso anno. */
export function parametriAnno(p: Parametri | null | undefined, anno: number | string) {
  const a = p?.anni?.[String(anno)];
  if (!a) return null;
  return { anno: String(anno), valori: a, soglie: p?.soglie ?? SOGLIE, nazionali: p?.nazionali?.[String(anno)] ?? null };
}
