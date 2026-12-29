import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sistemaPrecaricamento } from "../scripts/sistema-precaricamento.mjs";

describe("file di precaricamento dei link", () => {
  let out: string;
  const scrivi = (p: string, testo = p) => {
    mkdirSync(dirname(join(out, p)), { recursive: true });
    writeFileSync(join(out, p), testo);
  };
  beforeEach(() => { out = mkdtempSync(join(tmpdir(), "precaricamento-")); });
  afterEach(() => rmSync(out, { recursive: true, force: true }));

  it("sposta i file dalle sottocartelle di Windows al nome con i punti", () => {
    scrivi("metodo/__next._tree.txt");
    scrivi("metodo/__next.metodo.txt");
    scrivi("metodo/__next.metodo/__PAGE__.txt");
    scrivi("regione/molise/__next.regione/$d$slug.txt");
    scrivi("regione/molise/__next.regione/$d$slug/__PAGE__.txt");
    expect(sistemaPrecaricamento(out)).toBe(3);
    expect(readdirSync(join(out, "metodo")).sort()).toEqual(["__next._tree.txt", "__next.metodo.__PAGE__.txt", "__next.metodo.txt"]);
    expect(readdirSync(join(out, "regione/molise")).sort()).toEqual(["__next.regione.$d$slug.__PAGE__.txt", "__next.regione.$d$slug.txt"]);
    expect(readFileSync(join(out, "metodo/__next.metodo.__PAGE__.txt"), "utf8")).toBe("metodo/__next.metodo/__PAGE__.txt");
  });

  it("non tocca nulla se i nomi sono gia' giusti (Linux, o seconda esecuzione)", () => {
    scrivi("metodo/__next.metodo.__PAGE__.txt");
    scrivi("_next/static/chunks/a.js");
    expect(sistemaPrecaricamento(out)).toBe(0);
    expect(existsSync(join(out, "metodo/__next.metodo.__PAGE__.txt"))).toBe(true);
  });

  it("si ferma invece di sovrascrivere un file", () => {
    scrivi("metodo/__next.metodo.__PAGE__.txt");
    scrivi("metodo/__next.metodo/__PAGE__.txt");
    expect(() => sistemaPrecaricamento(out)).toThrow(/esiste gia'/);
  });
});

describe("link alle pagine servite dalle Functions", () => {
  it("/comuni e /comune/... usano <a>: con <Link> il router precaricherebbe file che non esistono", () => {
    const tsx = (d: string): string[] =>
      readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? tsx(join(d, e.name)) : e.name.endsWith(".tsx") ? [join(d, e.name)] : []));
    const sbagliati = [...tsx("app"), ...tsx("components")].filter((f) => /<Link[^>]*href=(?:"|\{`)\/comun(?:i"|e\/)/.test(readFileSync(f, "utf8")));
    expect(sbagliati).toEqual([]);
  });
});
