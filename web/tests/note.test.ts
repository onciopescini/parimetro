import { describe, expect, it } from "vitest";
import { crescitaSpesa, csvCrescita, NOTE } from "../lib/note";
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
