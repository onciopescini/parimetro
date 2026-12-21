import { describe, expect, it } from "vitest";
import { anniDisponibili, csvConfronto, leggiScelta, MAX_COMUNI, righeConfronto, type Scheda } from "../lib/confronta";

const scheda = (istat: string, name: string, spesa: number | null, extra: Partial<Scheda["dati"]> = {}): Scheda => ({
  voce: { istat, name, region: "Molise", province: "Campobasso", population: 1000, lon: 0, lat: 0 },
  dati: {
    history: [
      { year: 2023, revenue_pc: 900, expenditure_pc: 950, autonomia: 40, fhi: 20 },
      { year: 2024, revenue_pc: 1000.5, expenditure_pc: spesa, autonomia: 50, fhi: 60 },
    ],
    ...extra,
  },
});

describe("leggiScelta", () => {
  it("tiene solo codici ISTAT validi, senza doppioni, al massimo 10", () => {
    expect(leggiScelta("070006,abc,070006, 015146")).toEqual(["070006", "015146"]);
    const tanti = Array.from({ length: 14 }, (_, i) => String(100000 + i)).join(",");
    expect(leggiScelta(tanti)).toHaveLength(MAX_COMUNI);
    expect(leggiScelta(null)).toEqual([]);
  });
});

describe("righeConfronto", () => {
  const a = scheda("070006", "Campobasso", 1751, {
    peers: { "2024": { fascia: "f", n: 414, revenue_pc: 1, expenditure_pc: 1123, pct_expenditure: 91, gruppo_percentile: "statuto ordinario, f" } as never },
    categorie: { "2024": { aree: [{ area: "rifiuti", pc: 185, importo: 1, mediana_pc: 1 }] } },
  });
  const b = scheda("015146", "Milano", null);

  it("mette un valore per comune, nell'ordine scelto, e n.d. come null", () => {
    const r = righeConfronto([a, b], 2024);
    expect(r.find((x) => x.id === "expenditure_pc")!.valori).toEqual([1751, null]);
    expect(r.find((x) => x.id === "gruppo")!.valori).toEqual(["statuto ordinario, f", null]);
  });

  it("aggiunge le aree di spesa che almeno un comune ha", () => {
    const area = righeConfronto([a, b], 2024).find((x) => x.id === "area:rifiuti")!;
    expect(area.valori).toEqual([185, null]);
    expect(righeConfronto([a, b], 2023).some((x) => x.id.startsWith("area:"))).toBe(false);
  });

  it("gli anni sono quelli con un bilancio, dal piu' recente", () => {
    expect(anniDisponibili([a, b])).toEqual([2024, 2023]);
  });

  it("CSV per Excel: BOM, punto e virgola, virgola decimale, una colonna per comune", () => {
    const csv = csvConfronto([a, b], 2024);
    expect(csv.startsWith("\uFEFFIndicatore;Unità;Campobasso (070006);Milano (015146)\r\n")).toBe(true);
    expect(csv).toContain("Entrate per abitante;euro per abitante;1000,5;1000,5\r\n");
    expect(csv).toContain("Spese per abitante;euro per abitante;1751;\r\n");
  });
});
