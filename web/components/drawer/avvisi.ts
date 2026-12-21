// "Cosa osservare": avvisi calcolati sulla serie storica del comune. Logica pura, provata in tests/avvisi.test.ts.
import { eur } from "./formato";
import type { BudgetYear, NationalAverages } from "./tipi";

export interface Avviso {
  level: "ok" | "warn" | "crit";
  text: string;
}

export function calcolaAvvisi(
  storico: BudgetYear[],
  corrente: BudgetYear | null,
  nazionale: NationalAverages | null | undefined,
  gruppo: string | null,
): Avviso[] {
  const list: Avviso[] = [];
  if (!storico.length || !corrente) return list;

  if (corrente.debt_pc != null) {
    if (corrente.debt_pc > 1200) {
      list.push({
        level: "crit",
        text: `Debito pro capite elevato: ${eur(corrente.debt_pc)}/ab${nazionale ? ` (media nazionale ${eur(nazionale.debt_pc)}/ab)` : ""}.`,
      });
    } else if (corrente.debt_pc > 700) {
      list.push({ level: "warn", text: `Debito pro capite sopra la soglia di attenzione (${eur(corrente.debt_pc)}/ab).` });
    }
  }

  // "Disavanzo di amministrazione" e' un concetto di competenza: sui dati di cassa il saldo negativo non lo
  // dimostra. Formulazione neutra, vera con entrambe le sorgenti.
  const ultimiDue = storico.slice(-2);
  if (ultimiDue.length === 2 && ultimiDue.every((x) => (x.surplus_deficit ?? 0) < 0)) {
    list.push({ level: "warn", text: "Saldo negativo per due esercizi consecutivi." });
  }

  const idx = storico.findIndex((x) => x.year === corrente.year);
  const prima = idx > 0 ? storico[idx - 1] : null;
  if (prima?.expenditure_total && corrente.expenditure_total) {
    const variazione = (corrente.expenditure_total - prima.expenditure_total) / prima.expenditure_total;
    if (variazione > 0.25) {
      list.push({ level: "warn", text: `Picco di spesa anomalo: +${(variazione * 100).toFixed(0)}% rispetto al ${prima.year}.` });
    }
  }

  if ((corrente.fhi ?? 0) >= 75) {
    const nel = `nel suo gruppo di confronto${gruppo ? ` (${gruppo})` : ""}`;
    list.push({
      level: "ok",
      // Al percentile 100 "meglio del 100%" si leggerebbe come "meglio di tutti, se' compreso": meglio dirlo in chiaro.
      text:
        corrente.fhi === 100
          ? `È il primo del suo gruppo di confronto${gruppo ? ` (${gruppo})` : ""} per autonomia finanziaria e saldo di gestione (al netto dei prestiti).`
          : `${nel[0].toUpperCase()}${nel.slice(1)} sta meglio del ${corrente.fhi}% dei comuni, su autonomia finanziaria e saldo di gestione (al netto dei prestiti).`,
    });
  }
  if (!list.length) list.push({ level: "ok", text: "Nessuna anomalia rilevante sugli indicatori monitorati." });
  return list;
}
