import { describe, expect, it } from "vitest";
import { GRADIENTE_LEGENDA, metricValue, norm, quantiles, quantiliPer, rampColor, RAMPA, trasforma } from "@/components/map/scale";
import { escapeHtml, htmlTooltip } from "@/components/map/tooltip";

describe("scale della mappa", () => {
  it("un dato mancante e' NaN, mai zero", () => {
    expect(metricValue({ fhi: null }, "fhi", true)).toBeNaN();
    expect(metricValue({ reddito_medio: undefined }, "income", true)).toBeNaN();
    expect(metricValue({ revenue_pc: null, revenue_total: 5 }, "revenue", true)).toBeNaN();
    expect(metricValue(null, "debt", true)).toBeNaN();
  });

  it("per abitante o in totale, e l'avanzo diviso per i residenti", () => {
    const p = { revenue_total: 1000, revenue_pc: 10, surplus_deficit: -500, population: 100 };
    expect(metricValue(p, "revenue", true)).toBe(10);
    expect(metricValue(p, "revenue", false)).toBe(1000);
    expect(metricValue(p, "surplus", true)).toBe(-5);
  });

  it("quantili robusti agli estremi e mai un dominio degenere", () => {
    const v = Array.from({ length: 101 }, (_, i) => i);
    expect(quantiles(v)).toEqual([5, 95]);
    expect(quantiles(v, 0, 1)).toEqual([0, 100]);
    expect(quantiles([7, 7, NaN])).toEqual([7, 8]);
    expect(quantiles([])).toEqual([0, 1]);
    expect(norm(200, [0, 100])).toBe(1);
    expect(norm(-5, [0, 100])).toBe(0);
  });

  it("la rampa tiene i valori fuori scala e non finiti", () => {
    expect(rampColor(RAMPA, 0)).toEqual([26, 90, 107, 205]);
    expect(rampColor(RAMPA, 1)).toEqual([255, 208, 176, 205]);
    expect(rampColor(RAMPA, NaN)).toEqual(rampColor(RAMPA, 0));
    expect(rampColor(RAMPA, 7)).toEqual(rampColor(RAMPA, 1));
  });

  it("il reddito non va mai in scala logaritmica; in log il segno resta", () => {
    expect(quantiliPer("income", "log")).toEqual([0.05, 0.95]);
    expect(quantiliPer("debt", "log")).toEqual([0.01, 0.99]);
    expect(quantiliPer("debt", "full")).toEqual([0, 1]);
    expect(trasforma("surplus", "log")(-999)).toBeCloseTo(-3);
    expect(trasforma("income", "log")(999)).toBe(999);
  });

  it("una rampa sola, senza semaforo: la luminosita' cresce sempre dal basso all'alto", () => {
    const luce = RAMPA.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b);
    expect(luce).toEqual([...luce].sort((a, b) => a - b));
    expect(GRADIENTE_LEGENDA).toContain("90deg,rgb(26,90,107)");
    expect(GRADIENTE_LEGENDA).toContain("rgb(255,208,176))");
  });
});

describe("tooltip della mappa", () => {
  it("non lascia passare HTML dai dati e dice percentile, non FHI", () => {
    const h = htmlTooltip({ name: "<b>X</b>", province: "P", population: 1200, fhi: 40, expenditure_pc: 1500 }, "expenditure", "fhi", true);
    expect(h).toContain("&lt;b&gt;X&lt;/b&gt;");
    expect(h).toContain("1.200 ab.");
    expect(h).toContain("1.500 €/ab");
    expect(h).toContain("Percentile 40 su 100");
    expect(h).not.toContain("FHI");
    expect(escapeHtml(`"'&`)).toBe("&quot;&#39;&amp;");
  });

  it("una provincia mostra la regione e un dato mancante un trattino", () => {
    const h = htmlTooltip({ province: "Torino", region: "Piemonte", population: 2_000_000, fhi: null }, "debt", "income", true);
    expect(h).toContain("Piemonte");
    expect(h).toContain("—");
  });
});

describe("vista della mappa nella URL", async () => {
  const { queryVista } = await import("@/components/mappa/vista");
  const { metricaDa } = await import("@/components/mappa/PannelloControlli");

  it("scrive la vista come prima della scomposizione", () => {
    const base = { anno: 2024, alt: "expenditure" as const, col: "fhi" as const, perCapita: true, comuniOvunque: false };
    expect(queryVista({ ...base, comune: null })).toBe("anno=2024&alt=expenditure&col=fhi&pc=1&lod=province");
    expect(queryVista({ ...base, comune: "070006" })).toBe("anno=2024&alt=expenditure&col=fhi&pc=1&lod=province&comune=070006");
  });

  it("una metrica sconosciuta nella URL torna alla predefinita; il debito non e' sulla mappa", () => {
    expect(metricaDa("income", "expenditure")).toBe("income");
    expect(metricaDa("debt", "expenditure")).toBe("expenditure");
    expect(metricaDa(null, "revenue")).toBe("revenue");
  });
});
