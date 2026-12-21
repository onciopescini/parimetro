import { describe, expect, it } from "vitest";
import { csvTabella, fasciaDi, filtraOrdina, type Filtri, type RigaTabella } from "../lib/tabella";

const r = (istat: string, name: string, population: number, spesa: number | null, region = "Molise"): RigaTabella => ({
  istat, name, region, province: "Campobasso", population, revenue_total: null, expenditure_total: null,
  surplus_deficit: null, revenue_pc: null, expenditure_pc: spesa, fhi: null,
});
const righe = [r("1", "Ateleta", 900, 2000, "Abruzzo"), r("2", "Campobasso", 47000, 1750), r("3", "Agnone", 4800, null), r("4", "Forlì del Sannio", 700, 1200)];
const base: Filtri = { testo: "", regione: null, fascia: null, ordina: "name", verso: "asc" };

describe("filtraOrdina", () => {
  it("ordina per numero e lascia i mancanti in fondo in entrambi i versi", () => {
    expect(filtraOrdina(righe, { ...base, ordina: "expenditure_pc", verso: "asc" }).map((x) => x.istat)).toEqual(["4", "2", "1", "3"]);
    expect(filtraOrdina(righe, { ...base, ordina: "expenditure_pc", verso: "desc" }).map((x) => x.istat)).toEqual(["1", "2", "4", "3"]);
  });
  it("filtra per testo senza accenti, regione e fascia", () => {
    expect(filtraOrdina(righe, { ...base, testo: "forli" }).map((x) => x.istat)).toEqual(["4"]);
    expect(filtraOrdina(righe, { ...base, regione: "Abruzzo" }).map((x) => x.istat)).toEqual(["1"]);
    expect(filtraOrdina(righe, { ...base, fascia: "sotto 1.000 abitanti" }).map((x) => x.istat)).toEqual(["1", "4"]);
  });
  it("le fasce seguono le soglie del database", () => {
    expect([999, 1000, 4999, 5000, 59999, 60000, 250000].map(fasciaDi)).toEqual([
      "sotto 1.000 abitanti", "da 1.000 a 5.000 abitanti", "da 1.000 a 5.000 abitanti", "da 5.000 a 20.000 abitanti",
      "da 20.000 a 60.000 abitanti", "da 60.000 a 250.000 abitanti", "oltre 250.000 abitanti",
    ]);
  });
  it("CSV: una riga per comune, valori grezzi", () => {
    const csv = csvTabella([righe[1]], 2024);
    expect(csv).toContain("\r\n2;Campobasso;Campobasso;Molise;47000;da 20.000 a 60.000 abitanti;;1750;;;;;;2024\r\n");
  });
  it("CSV: spese rigide e servizio del debito, con la virgola decimale", () => {
    const csv = csvTabella([{ ...righe[1], spese_rigide: 43.9, servizio_debito: 18.4 }], 2024);
    expect(csv).toContain(";43,9;18,4;2024\r\n");
    expect(csv.split("\r\n")[0]).toContain("Spese rigide % (stima di cassa)");
  });
});
