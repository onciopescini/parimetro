// Lettura dei dati esportati DURANTE LA BUILD (pagine statiche: regioni, province, note mensili, feed).
// Solo lato server: usa il filesystem. Nel browser i dati si leggono da /dati con lib/dati.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { RigaTabella } from "./tabella";
import { province, regioni, type Territorio } from "./territori";

const CARTELLA = join(process.cwd(), "public", "dati");
const cache = new Map<string, unknown>();

function json<T>(file: string): T {
  if (!cache.has(file)) cache.set(file, JSON.parse(readFileSync(join(CARTELLA, file), "utf8")));
  return cache.get(file) as T;
}

export const anni = (): number[] => json<number[]>("anni.json");
export const ultimoAnno = (): number => anni()[anni().length - 1];
export const tabella = (anno: number): RigaTabella[] => json<RigaTabella[]>(`tabella-${anno}.json`);

/** Data dell'ultimo export (scritta in metodo.json), per dire ai lettori quanto sono freschi i numeri. */
export const aggiornato = (): string | null => json<{ aggiornato?: string }>("metodo.json").aggiornato ?? null;

export const regioniDi = (anno: number): Territorio[] => regioni(tabella(anno));
export const provinceDi = (anno: number): Territorio[] => province(tabella(anno));

/** Le righe di un territorio in un altro anno (per la variazione): stessi codici ISTAT. */
export function stessiComuni(t: Territorio, anno: number): RigaTabella[] {
  const codici = new Set(t.righe.map((r) => r.istat));
  return tabella(anno).filter((r) => codici.has(r.istat));
}
