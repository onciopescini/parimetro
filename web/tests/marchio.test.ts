import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COLORI, righelloSvg, sagomaSvg, segnoSvg } from "@/lib/marchio";

const css = readFileSync("app/globals.css", "utf8");

function contrasto(a: string, b: string): number {
  const luce = (h: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [luce(a), luce(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

describe("marchio", () => {
  it("i token CSS e lib/marchio.ts hanno gli stessi colori", () => {
    for (const nome of ["petrolio", "inchiostro", "segnale", "nebbia", "carta", "grigio", "bordo"] as const) {
      expect(css).toMatch(new RegExp(`--color-${nome}: ${COLORI[nome]};`, "i"));
    }
  });

  it("i testi superano il contrasto AA sui fondi del sito", () => {
    for (const fondo of [COLORI.nebbia, COLORI.carta]) {
      for (const testo of [COLORI.inchiostro, COLORI.petrolio, COLORI.grigio]) expect(contrasto(testo, fondo)).toBeGreaterThan(4.5);
    }
    expect(contrasto(COLORI.carta, COLORI.petrolio)).toBeGreaterThan(4.5);
    expect(contrasto(COLORI.segnaleChiaro, COLORI.petrolio)).toBeGreaterThan(3);
    expect(contrasto(COLORI.segnale, COLORI.nebbia)).toBeGreaterThan(3);
  });

  it("il righello mette la tacca alla posizione vera e resta nei bordi", () => {
    expect(righelloSvg(50, { larghezza: 108, altezza: 10 })).toContain('x="51"');
    expect(righelloSvg(250, { larghezza: 108, altezza: 10 })).toContain('x="101"');
    expect(righelloSvg(1, { etichetta: '<b>"' })).toContain('aria-label="&lt;b>&quot;"');
  });

  it("una sagoma che non e' un tracciato non entra nella pagina", () => {
    expect(sagomaSvg("M0 0L10 10Z", 40)).toContain("M0 0L10 10Z");
    expect(sagomaSvg('"/><script>', 40)).toBe("");
    expect(sagomaSvg(null, 40)).toBe("");
    expect(segnoSvg(20)).toContain(COLORI.segnale);
  });
});
