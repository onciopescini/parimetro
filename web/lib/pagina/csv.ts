// Il CSV di un comune: tutte le serie per anno, una riga per anno e indicatore.
// Formato "lungo" (anno, indicatore, valore) perche' le serie non hanno tutte gli stessi anni e le stesse unita':
// in Excel si filtra o si fa una tabella pivot. Separatore ";", virgola decimale e BOM, come l'export della chat.
import { AREE } from "../categorie";
import type { DatiComune, VoceComune } from "./comune";

type Valore = number | string | null | undefined;

const cella = (v: Valore): string => {
  if (v == null || v === "") return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v).replace(".", ",") : "";
  return /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};

const FONTE_SIOPE = "SIOPE (incassi e pagamenti di cassa)";
const FONTE_CALCOLO = "Parimetro, calcolo su dati SIOPE";

/** Indicatori dello storico: chiave nel JSON, etichetta, unita', fonte. */
const STORICO: [string, string, string, string][] = [
  ["revenue_total", "Entrate totali (incassi)", "euro", FONTE_SIOPE],
  ["expenditure_total", "Spese totali (pagamenti)", "euro", FONTE_SIOPE],
  ["revenue_current", "Entrate correnti", "euro", FONTE_SIOPE],
  ["revenue_capital", "Entrate in conto capitale", "euro", FONTE_SIOPE],
  ["own_revenue", "Entrate proprie (tributarie ed extratributarie)", "euro", FONTE_SIOPE],
  ["surplus_deficit", "Saldo di cassa (incassi meno pagamenti)", "euro", FONTE_CALCOLO],
  ["revenue_pc", "Entrate per abitante", "euro per abitante", FONTE_CALCOLO],
  ["expenditure_pc", "Spese per abitante", "euro per abitante", FONTE_CALCOLO],
  ["autonomia", "Autonomia finanziaria (entrate proprie su correnti)", "%", FONTE_CALCOLO],
  ["fhi", "Percentile nel gruppo di confronto", "0-100", FONTE_CALCOLO],
];

const SIMILI: [string, string, string][] = [
  ["revenue_pc", "Mediana dei comuni simili: entrate per abitante", "euro per abitante"],
  ["expenditure_pc", "Mediana dei comuni simili: spese per abitante", "euro per abitante"],
  ["pct_expenditure", "Spesa per abitante superiore a quella di questa quota di comuni simili", "%"],
  ["n", "Comuni simili (stessa fascia di popolazione)", "numero"],
  ["n_gruppo", "Comuni nel gruppo di confronto del percentile", "numero"],
];

const REDDITO: [string, string, string][] = [
  ["contribuenti", "Contribuenti IRPEF", "numero"],
  ["medio", "Reddito imponibile medio per contribuente", "euro"],
  ["pc", "Reddito imponibile per abitante", "euro per abitante"],
  ["addizionale_media", "Addizionale comunale IRPEF media per contribuente", "euro"],
  ["mediana_simili", "Mediana dei comuni simili: reddito medio", "euro"],
];

export const TESTA = ["Comune", "Codice ISTAT", "Anno", "Sezione", "Indicatore", "Valore", "Unità", "Note", "Fonte"];

export function csvComune(v: VoceComune, d: DatiComune & { metodo?: string }): string {
  const righe: Valore[][] = [];
  const riga = (anno: number | string, sezione: string, indicatore: string, valore: Valore, unita: string, note: string, fonte: string) => {
    if (valore == null || valore === "") return;
    righe.push([v.name, v.istat, anno, sezione, indicatore, valore, unita, note, fonte]);
  };

  for (const r of d.history ?? []) {
    const rr = r as unknown as Record<string, Valore>;
    for (const [k, etichetta, unita, fonte] of STORICO) {
      const nota = k === "fhi" && d.metodo ? `metodo ${d.metodo}` : "";
      riga(r.year, "Bilancio", etichetta, rr[k], unita, nota, fonte);
    }
  }

  for (const [anno, s] of Object.entries(d.peers ?? {})) {
    if (!s) continue;
    const ss = s as unknown as Record<string, Valore>;
    const nota = [ss.fascia, ss.gruppo_percentile].filter(Boolean).join(" · ");
    for (const [k, etichetta, unita] of SIMILI) riga(anno, "Confronto", etichetta, ss[k], unita, nota, FONTE_CALCOLO);
  }

  for (const [anno, c] of Object.entries(d.categorie ?? {})) {
    for (const a of c?.aree ?? []) {
      const nome = AREE[a.area] ?? a.area;
      riga(anno, "Spesa per area", `${nome}: pagamenti`, a.importo, "euro", "", FONTE_SIOPE);
      riga(anno, "Spesa per area", `${nome}: per abitante`, a.pc, "euro per abitante", "", FONTE_CALCOLO);
      riga(anno, "Spesa per area", `${nome}: mediana dei comuni simili`, a.mediana_pc, "euro per abitante", "", FONTE_CALCOLO);
    }
  }

  for (const [anno, r] of Object.entries(d.reddito ?? {})) {
    if (!r) continue;
    const rr = r as unknown as Record<string, Valore>;
    for (const [k, etichetta, unita] of REDDITO) {
      riga(anno, "Reddito dei residenti", etichetta, rr[k], unita, "anno d'imposta", "MEF, dichiarazioni IRPEF");
    }
  }

  for (const [anno, p] of Object.entries(d.parametri?.anni ?? {})) {
    if (!p) continue;
    const nota = p.incassi_incompleti ? "incassi correnti incompleti: non calcolabile" : "stima di cassa, non il valore ufficiale del rendiconto";
    const fonte = "Parimetro, calcolo su dati SIOPE (DM 28/12/2018)";
    riga(anno, "Parametri ministeriali", "Spese rigide su entrate correnti (P1)", p.spese_rigide, "%", nota, fonte);
    riga(anno, "Parametri ministeriali", "Interessi e rimborso prestiti su entrate correnti (P4)", p.servizio_debito, "%", nota, fonte);
    riga(anno, "Parametri ministeriali", "Interessi e rate dei prestiti pagati per abitante", p.debito_pagato_pc, "euro per abitante", "", fonte);
  }

  return "\uFEFF" + [TESTA.map(cella).join(";"), ...righe.map((r) => r.map(cella).join(";"))].join("\r\n") + "\r\n";
}
