// @vitest-environment jsdom
//
// Controllo automatico di accessibilita' (axe-core, regole WCAG 2.1 A e AA) sulle pagine che il sito genera:
// la scheda del comune e l'elenco (fatte dalle Pages Functions) e, se c'e' la build, le pagine statiche in out/.
//
// jsdom non calcola gli stili: il contrasto dei colori non si verifica qui. Quello si controlla nel browser
// (vedi docs/accessibilita.md); questo test ferma le regressioni di struttura: etichette, titoli, ruoli ARIA,
// nomi dei pulsanti, lingua della pagina, tabelle.
import { existsSync, readFileSync } from "node:fs";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { paginaComune, paginaElenco, type DatiComune, type VoceComune } from "../lib/pagina/comune";

const O = "https://parimetro.test";
const VOCE: VoceComune = { istat: "070006", name: "Campobasso", region: "Molise", province: "Campobasso", population: 47418, lon: 14.659, lat: 41.565 };
const DATI: DatiComune = {
  history: [
    { year: 2023, revenue_pc: 1500, expenditure_pc: 1600, autonomia: 65, fhi: 10 },
    { year: 2024, revenue_pc: 1571.88, expenditure_pc: 1751.02, autonomia: 67.3, fhi: 3 },
  ],
  peers: { "2024": { fascia: "da 20.000 a 60.000 abitanti", n: 414, revenue_pc: 1142.86, expenditure_pc: 1123.2, pct_expenditure: 91 } },
  metodo: "2.0",
  aggiornato: "2026-12-21",
};

async function violazioni(html: string): Promise<string[]> {
  document.open();
  document.write(html);
  document.close();
  const r = await axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
}

describe("accessibilità (axe, WCAG 2.1 AA senza contrasto)", () => {
  it("scheda del comune", async () => {
    expect(await violazioni(paginaComune(VOCE, DATI, O).html)).toEqual([]);
  });

  it("elenco dei comuni", async () => {
    expect(await violazioni(paginaElenco([VOCE], O))).toEqual([]);
  });

  // Le pagine statiche ci sono solo dopo `npm run build`: in CI il test gira dopo la build
  const statiche = ["index", "metodo", "tabella", "confronta", "accessibilita", "segnala", "stampa", "privacy", "rettifiche", "enti", "territori", "note",
    "note/2026-12-spesa-per-regione", "regione/molise", "provincia/campobasso"].filter((p) =>
    existsSync(`out/${p}.html`),
  );
  it.skipIf(!statiche.length).each(statiche)("pagina statica %s", async (p) => {
    // Gli script non servono: axe guarda l'HTML prodotto dal prerender
    const html = readFileSync(`out/${p}.html`, "utf8").replace(/<script\b[\s\S]*?<\/script>/g, "");
    expect(await violazioni(html)).toEqual([]);
  });
});
