import { describe, expect, it } from "vitest";
import type { RigaTabella } from "../lib/tabella";
import { mediana, province, regioni, totali, variazione } from "../lib/territori";

const r = (x: Partial<RigaTabella>): RigaTabella => ({
  istat: "0", name: "X", region: "Molise", province: "Isernia", population: 100, revenue_total: null, expenditure_total: null,
  surplus_deficit: null, revenue_pc: null, expenditure_pc: null, fhi: null, ...x,
});

describe("totali di un territorio", () => {
  it("per abitante: solo i comuni con il dato, al numeratore e al denominatore", () => {
    const t = totali([
      r({ population: 100, expenditure_total: 100_000, expenditure_pc: 1000, revenue_total: 90_000, revenue_pc: 900 }),
      r({ population: 300, expenditure_total: 600_000, expenditure_pc: 2000 }), // senza entrate
      r({ population: 600 }), // senza dati
    ]);
    expect(t.comuni).toBe(3);
    expect(t.abitanti).toBe(1000);
    expect(t.spesaPc).toBe(700_000 / 400);
    expect(t.conSpesa).toBe(2);
    expect(t.entratePc).toBe(900); // non 90.000 / 1.000
    expect(t.conEntrate).toBe(1);
    expect(t.medianaSpesaPc).toBe(1500);
    expect(t.saldo).toBeNull();
  });
  it("senza nessun dato: null, mai zero", () => {
    const t = totali([r({})]);
    expect([t.spesaPc, t.entratePc, t.medianaSpesaPc, t.saldo]).toEqual([null, null, null, null]);
  });
  it("mediana e variazione", () => {
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([4, 1, 2, 3])).toBe(2.5);
    expect(variazione(110, 100)).toBeCloseTo(10);
    expect(variazione(110, 0)).toBeNull();
    expect(variazione(null, 100)).toBeNull();
  });
});

describe("raggruppamenti", () => {
  const righe = [
    r({ region: "Molise", province: "Isernia" }),
    r({ region: "Molise", province: "Campobasso" }),
    r({ region: "Valle d'Aosta/Vallée d'Aoste", province: "Valle d'Aosta/Vallée d'Aoste" }),
  ];
  it("regioni ordinate, con slug", () => {
    expect(regioni(righe).map((t) => [t.nome, t.slug, t.righe.length])).toEqual([
      ["Molise", "molise", 2],
      ["Valle d'Aosta/Vallée d'Aoste", "valle-d-aosta-vallee-d-aoste", 1],
    ]);
  });
  it("province con regione; omonime in regioni diverse hanno slug distinti", () => {
    const p = province([...righe, r({ region: "Lazio", province: "Isernia" })]);
    expect(p.map((t) => t.slug)).toEqual(["campobasso", "isernia-lazio", "isernia-molise", "valle-d-aosta-vallee-d-aoste"]);
  });
});
