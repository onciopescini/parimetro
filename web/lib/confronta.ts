// Confronto libero fra 2 e 10 comuni scelti a mano: una tabella con gli indicatori in riga e i comuni in colonna.
// Solo logica, senza React, per poterla provare: la pagina e' app/confronta.
import { AREE } from "./categorie";
import type { DatiComune, VoceComune } from "./pagina/comune";

export const MAX_COMUNI = 10;

/** "?c=070006,015146": l'indirizzo condivisibile. Codici ISTAT validi, senza doppioni, al massimo 10. */
export function leggiScelta(param: string | null | undefined): string[] {
  const visti = new Set<string>();
  for (const c of (param ?? "").split(/[,\s]+/)) if (/^\d{6}$/.test(c)) visti.add(c);
  return [...visti].slice(0, MAX_COMUNI);
}

export const scriviScelta = (istat: string[]) => istat.join(",");

export interface Scheda {
  voce: VoceComune;
  dati: DatiComune;
}

type Num = number | null;
export interface Riga {
  id: string;
  etichetta: string;
  unita: "euro" | "euro per abitante" | "%" | "0-100" | "numero" | "testo";
  valori: (Num | string)[];
  /** Spiegazione breve per chi legge la tabella */
  nota?: string;
}

const numero = (v: unknown): Num => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() !== "" && Number.isFinite(+v) ? +v : null);

/** Gli anni in cui almeno un comune scelto ha un bilancio, dal piu' recente. */
export function anniDisponibili(schede: Scheda[]): number[] {
  const anni = new Set<number>();
  for (const s of schede) for (const r of s.dati.history ?? []) if (r.expenditure_pc != null || r.revenue_pc != null) anni.add(r.year);
  return [...anni].sort((a, b) => b - a);
}

export function righeConfronto(schede: Scheda[], anno: number): Riga[] {
  const storico = schede.map((s) => (s.dati.history ?? []).find((r) => r.year === anno) as unknown as Record<string, unknown> | undefined);
  const simili = schede.map((s) => s.dati.peers?.[String(anno)] as unknown as Record<string, unknown> | null | undefined);
  const reddito = schede.map((s) => s.dati.reddito?.[String(anno)] as unknown as Record<string, unknown> | null | undefined);
  const da = (fonte: (Record<string, unknown> | null | undefined)[], k: string) => fonte.map((r) => numero(r?.[k]));

  const righe: Riga[] = [
    { id: "abitanti", etichetta: "Abitanti", unita: "numero", valori: schede.map((s) => s.voce.population) },
    { id: "revenue_pc", etichetta: "Entrate per abitante", unita: "euro per abitante", valori: da(storico, "revenue_pc") },
    { id: "expenditure_pc", etichetta: "Spese per abitante", unita: "euro per abitante", valori: da(storico, "expenditure_pc") },
    { id: "revenue_total", etichetta: "Entrate totali (incassi)", unita: "euro", valori: da(storico, "revenue_total") },
    { id: "expenditure_total", etichetta: "Spese totali (pagamenti)", unita: "euro", valori: da(storico, "expenditure_total") },
    { id: "surplus_deficit", etichetta: "Saldo di cassa", unita: "euro", valori: da(storico, "surplus_deficit"), nota: "Incassi meno pagamenti dell'anno" },
    { id: "autonomia", etichetta: "Autonomia finanziaria", unita: "%", valori: da(storico, "autonomia"), nota: "Entrate proprie su entrate correnti" },
    { id: "fhi", etichetta: "Percentile nel gruppo di confronto", unita: "0-100", valori: da(storico, "fhi"), nota: "Posizione fra i comuni della stessa fascia e dello stesso regime regionale" },
    { id: "gruppo", etichetta: "Gruppo di confronto", unita: "testo", valori: simili.map((s) => (typeof s?.gruppo_percentile === "string" ? s.gruppo_percentile : null)) },
    { id: "mediana_spesa", etichetta: "Mediana dei simili: spese per abitante", unita: "euro per abitante", valori: da(simili, "expenditure_pc"), nota: "Comuni della stessa fascia di popolazione in Italia" },
    { id: "reddito_medio", etichetta: "Reddito imponibile medio per contribuente", unita: "euro", valori: da(reddito, "medio") },
  ];

  // Spesa per area, solo le aree che almeno un comune ha in quell'anno
  const perArea = new Map<string, Num[]>();
  schede.forEach((s, i) => {
    for (const a of s.dati.categorie?.[String(anno)]?.aree ?? []) {
      if (!perArea.has(a.area)) perArea.set(a.area, schede.map(() => null));
      perArea.get(a.area)![i] = numero(a.pc);
    }
  });
  for (const [area, valori] of [...perArea].sort(([a], [b]) => (AREE[a] ?? a).localeCompare(AREE[b] ?? b, "it")))
    righe.push({ id: `area:${area}`, etichetta: `Spesa per abitante: ${AREE[area] ?? area}`, unita: "euro per abitante", valori });

  return righe;
}

const cella = (v: Num | string | undefined): string => {
  if (v == null || v === "") return "";
  if (typeof v === "number") return String(v).replace(".", ",");
  return /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};

/** CSV per Excel in italiano: ";" come separatore, virgola decimale, BOM. Una riga per indicatore. */
export function csvConfronto(schede: Scheda[], anno: number, righe = righeConfronto(schede, anno)): string {
  const testa = ["Indicatore", "Unità", ...schede.map((s) => `${s.voce.name} (${s.voce.istat})`)];
  const corpo = righe.map((r) => [r.etichetta, r.unita, ...r.valori].map(cella).join(";"));
  const piede = [`Anno ${anno}. Fonte: elaborazione Parimetro su dati SIOPE (cassa), ISTAT, MEF. Licenza CC BY-SA 4.0.`];
  return "\uFEFF" + [testa.map(cella).join(";"), ...corpo, "", ...piede.map(cella)].join("\r\n") + "\r\n";
}
