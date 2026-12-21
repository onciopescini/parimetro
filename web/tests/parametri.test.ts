// Spese rigide e servizio del debito (P1 e P4 del DM 28/12/2018 stimati sulla cassa): lettura rispetto alla
// soglia, pagina HTML del comune e righe del CSV.
import { describe, expect, it } from "vitest";
import { MARGINE_INCERTEZZA, parametriAnno, posizione, type Parametri } from "../lib/parametri";
import { paginaComune, type DatiComune, type VoceComune } from "../lib/pagina/comune";
import { csvComune } from "../lib/pagina/csv";

const VOCE: VoceComune = { istat: "001272", name: "Torino", region: "Piemonte", province: "Torino", population: 846916, lon: 7.68, lat: 45.07 };

const PARAMETRI: Parametri = {
  soglie: { spese_rigide: 48, servizio_debito: 16, decreto: "DM 28 dicembre 2018" },
  anni: {
    "2023": { spese_rigide: 43.16, servizio_debito: 17.26, debito_pagato_pc: 283, incassi_incompleti: false },
    "2024": { spese_rigide: 30.1, servizio_debito: 25.4, debito_pagato_pc: 301.82, incassi_incompleti: false },
  },
  nazionali: {
    "2024": { n: 7855, mediana_spese_rigide: 27, mediana_servizio_debito: 4.6, oltre_soglia_spese_rigide: 254, oltre_soglia_servizio_debito: 231 },
  },
};

const DATI: DatiComune = {
  history: [{ year: 2024, revenue_pc: 2000, expenditure_pc: 2100, autonomia: 60, fhi: 44 }],
  parametri: PARAMETRI,
};

describe("posizione rispetto alla soglia", () => {
  it("lontano dalla soglia dice da che parte sta", () => {
    expect(posizione(30, 48)).toBe("sotto");
    expect(posizione(60, 48)).toBe("sopra");
  });

  it("vicino alla soglia non decide: la cassa puo' scostarsi di alcuni punti", () => {
    expect(posizione(48 - MARGINE_INCERTEZZA, 48)).toBe("vicino");
    expect(posizione(48 + MARGINE_INCERTEZZA, 48)).toBe("vicino");
    expect(posizione(43.16, 48)).toBe("vicino");
    expect(posizione(17.26, 16)).toBe("vicino");
  });

  it("un dato mancante non ha posizione", () => {
    expect(posizione(null, 48)).toBeNull();
    expect(posizione(undefined, 16)).toBeNull();
  });
});

describe("parametri dell'anno", () => {
  it("porta soglie e mediane dello stesso anno", () => {
    const p = parametriAnno(PARAMETRI, 2024)!;
    expect(p.valori.spese_rigide).toBe(30.1);
    expect(p.nazionali?.mediana_servizio_debito).toBe(4.6);
    expect(p.soglie.spese_rigide).toBe(48);
  });

  it("senza l'anno, o senza parametri, niente", () => {
    expect(parametriAnno(PARAMETRI, 2019)).toBeNull();
    expect(parametriAnno(null, 2024)).toBeNull();
  });

  it("un export senza soglie usa quelle del decreto", () => {
    const vecchio = { ...PARAMETRI, soglie: undefined } as unknown as Parametri;
    expect(parametriAnno(vecchio, 2024)!.soglie.servizio_debito).toBe(16);
  });
});

describe("pagina del comune", () => {
  it("mostra l'ultimo anno come stima di cassa, con soglia e mediana", () => {
    const { html } = paginaComune(VOCE, DATI, "https://parimetro.test");
    expect(html).toContain("<h2>Spese rigide e debito</h2>");
    expect(html).toContain("stimati sui dati di cassa del 2024");
    expect(html).toContain("30,1% (soglia 48%: sotto la soglia; mediana dei comuni 27%)");
    expect(html).toContain("25,4% (soglia 16%: sopra la soglia: da verificare sul rendiconto");
    expect(html).toContain("non rende il comune deficitario");
  });

  it("con incassi incompleti non mostra i rapporti", () => {
    const anni = { "2024": { spese_rigide: null, servizio_debito: null, debito_pagato_pc: 12, incassi_incompleti: true } };
    const { html } = paginaComune(VOCE, { ...DATI, parametri: { ...PARAMETRI, anni } }, "https://parimetro.test");
    expect(html).toContain("incassi correnti trasmessi a SIOPE sono incompleti");
    expect(html).not.toContain("P1:");
  });

  it("senza parametri la sezione non c'e'", () => {
    const { html } = paginaComune(VOCE, { ...DATI, parametri: null }, "https://parimetro.test");
    expect(html).not.toContain("Spese rigide e debito");
  });
});

describe("CSV", () => {
  it("una riga per parametro e anno, dichiarata come stima", () => {
    const csv = csvComune(VOCE, DATI);
    const righe = csv.split("\r\n").filter((r) => r.includes("Parametri ministeriali"));
    expect(righe).toHaveLength(6);
    expect(csv).toContain("Spese rigide su entrate correnti (P1);43,16;%;stima di cassa");
  });
});
