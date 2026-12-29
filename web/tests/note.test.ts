import { describe, expect, it } from "vitest";
import { crescitaSpesa, csvCrescita, csvParametri, mediana, NOTE, notePubblicate, parametriPer, persistenzaRigide } from "../lib/note";
import type { RigaTabella } from "../lib/tabella";

const r = (istat: string, region: string, population: number, expenditure_total: number | null): RigaTabella => ({
  istat, name: istat, region, province: "P", population, revenue_total: null, expenditure_total, surplus_deficit: null,
  revenue_pc: null, expenditure_pc: null, fhi: null,
});

describe("crescitaSpesa", () => {
  it("usa solo i comuni presenti con la spesa in entrambi gli anni", () => {
    const prima = [r("1", "A", 100, 100_000), r("2", "A", 100, null), r("3", "B", 50, 50_000)];
    const dopo = [r("1", "A", 100, 110_000), r("2", "A", 100, 999_999), r("3", "B", 50, 45_000), r("4", "B", 10, 1)];
    const c = crescitaSpesa(dopo, prima, (x) => x.region);
    expect(c.map((x) => [x.territorio, x.comuni, x.inCrescita, Math.round(x.variazione)])).toEqual([
      ["A", 1, 1, 10],
      ["B", 1, 0, -10],
    ]);
    expect(csvCrescita(c, 2023, 2024)).toContain("\r\nA;1;1;1000;1100;10\r\n");
  });
  it("le note hanno slug unici e date ISO", () => {
    expect(new Set(NOTE.map((n) => n.slug)).size).toBe(NOTE.length);
    for (const n of NOTE) expect(n.data).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("spese rigide e servizio del debito", () => {
  const p = (istat: string, region: string, rig: number | null, deb: number | null): RigaTabella => ({ ...r(istat, region, 100, 1), spese_rigide: rig, servizio_debito: deb });

  it("la mediana è quella di percentile_cont(0.5)", () => {
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([4, 1, 3, 2])).toBe(2.5);
    expect(mediana([])).toBeNaN();
  });

  it("conta solo i comuni con la stima e usa soglie strette (> 48, > 16)", () => {
    const righe = [p("1", "A", 48, 16), p("2", "A", 50, 20), p("3", "A", 49, 10), p("4", "A", null, null), p("5", "B", 20, 2)];
    const [a, b] = parametriPer(righe, (x) => x.region);
    expect(a).toEqual({ gruppo: "A", comuni: 3, medianaRigide: 49, oltreRigide: 2, medianaDebito: 16, oltreDebito: 1, entrambe: 1 });
    expect(b.comuni).toBe(1);
  });

  it("conta da quanti anni dura il superamento della soglia", () => {
    const anno = (v: Record<string, number | null>) => Object.entries(v).map(([i, x]) => p(i, "A", x, x == null ? null : 0));
    const tabelle = [anno({ a: 60, b: 48, c: 60, d: null }), anno({ a: 60, b: 60, c: 40, d: null }), anno({ a: 60, b: 60, c: 60, d: 60, e: 48 })];
    expect(persistenzaRigide(tabelle)).toEqual({ perAnno: [2, 2, 4], anchePrima: 2, sempre: 1, soloUltimo: 1 });
  });

  it("il CSV ha intestazione, decimali con la virgola e BOM", () => {
    const csv = csvParametri(parametriPer([p("1", "A", 30.25, 4)], () => "Italia"), 2024);
    expect(csv.startsWith("\uFEFFGruppo;Comuni con la stima 2024;")).toBe(true);
    expect(csv).toContain("Italia;1;30,3;0;4;0;0");
  });

  it("le bozze restano fuori dall'elenco pubblico", () => {
    expect(notePubblicate()).toEqual(NOTE.filter((n) => !n.bozza));
  });
});
