import { describe, expect, it } from "vitest";
import { calcolaAvvisi } from "../components/drawer/avvisi";
import type { BudgetYear } from "../components/drawer/tipi";

const anno = (year: number, x: Partial<BudgetYear> = {}): BudgetYear => ({
  year, revenue_total: 100, expenditure_total: 100, revenue_current: 80, revenue_capital: 20,
  debt_total: null, surplus_deficit: 0, revenue_pc: 1, expenditure_pc: 1, debt_pc: null, fhi: 50, ...x,
});

describe("calcolaAvvisi", () => {
  it("senza niente da segnalare lo dice", () => {
    const s = [anno(2023), anno(2024)];
    expect(calcolaAvvisi(s, s[1], null, null)).toEqual([{ level: "ok", text: "Nessuna anomalia rilevante sugli indicatori monitorati." }]);
  });
  it("saldo negativo due anni di fila e picco di spesa oltre il 25%", () => {
    const s = [anno(2023, { surplus_deficit: -1 }), anno(2024, { surplus_deficit: -1, expenditure_total: 130 })];
    const t = calcolaAvvisi(s, s[1], null, null).map((a) => a.text);
    expect(t).toContain("Saldo negativo per due esercizi consecutivi.");
    expect(t).toContain("Picco di spesa anomalo: +30% rispetto al 2023.");
  });
  it("percentile alto: nomina il gruppo; al 100 non dice 'meglio del 100%'", () => {
    const s = [anno(2024, { fhi: 80 })];
    expect(calcolaAvvisi(s, s[0], null, "Sardegna, oltre 5.000 abitanti")[0].text).toBe(
      "Nel suo gruppo di confronto (Sardegna, oltre 5.000 abitanti) sta meglio del 80% dei comuni, su autonomia finanziaria e saldo di gestione (al netto dei prestiti).",
    );
    const cento = [anno(2024, { fhi: 100 })];
    expect(calcolaAvvisi(cento, cento[0], null, null)[0].text).toMatch(/^È il primo del suo gruppo/);
  });
  it("debito per abitante oltre le soglie", () => {
    const s = [anno(2024, { debt_pc: 1500 })];
    expect(calcolaAvvisi(s, s[0], { revenue_pc: 0, expenditure_pc: 0, debt_pc: 800, fhi: 0 }, null)[0].level).toBe("crit");
  });
});
