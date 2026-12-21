// Totali per regione e provincia, dalle righe di tabella-ANNO.json. Logica pura: la usano le pagine statiche
// /regione/[slug] e /provincia/[slug] e le note mensili; provata in tests/territori.test.ts.
//
// Regole (le stesse del resto del sito):
// - "per abitante" di un territorio = somma degli importi / somma degli abitanti dei SOLI comuni che hanno il dato.
//   Un comune senza incassi trasmessi non conta come zero: esce dal numeratore e dal denominatore.
// - la copertura (quanti comuni hanno il dato) si dichiara sempre accanto al valore.
// - la mediana per abitante dice com'e' il comune tipico; il valore ponderato e' dominato dalle citta'.
import { slug } from "./dati";
import type { RigaTabella } from "./tabella";

export interface Totali {
  comuni: number;
  abitanti: number;
  /** Spesa totale / abitanti dei comuni con la spesa */
  spesaPc: number | null;
  entratePc: number | null;
  medianaSpesaPc: number | null;
  medianaEntratePc: number | null;
  /** Quanti comuni hanno il dato di spesa / di entrata */
  conSpesa: number;
  conEntrate: number;
  /** Somma dei saldi di cassa dei comuni che ce l'hanno */
  saldo: number | null;
}

export function mediana(valori: number[]): number | null {
  if (!valori.length) return null;
  const v = [...valori].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

function perAbitante(righe: RigaTabella[], campo: "expenditure_total" | "revenue_total"): { pc: number | null; n: number } {
  let somma = 0;
  let abitanti = 0;
  let n = 0;
  for (const r of righe) {
    const v = r[campo];
    if (v == null || !r.population) continue;
    somma += v;
    abitanti += r.population;
    n++;
  }
  return { pc: abitanti ? somma / abitanti : null, n };
}

export function totali(righe: RigaTabella[]): Totali {
  const spesa = perAbitante(righe, "expenditure_total");
  const entrate = perAbitante(righe, "revenue_total");
  const saldi = righe.map((r) => r.surplus_deficit).filter((x): x is number => x != null);
  return {
    comuni: righe.length,
    abitanti: righe.reduce((s, r) => s + (r.population || 0), 0),
    spesaPc: spesa.pc,
    entratePc: entrate.pc,
    medianaSpesaPc: mediana(righe.map((r) => r.expenditure_pc).filter((x): x is number => x != null)),
    medianaEntratePc: mediana(righe.map((r) => r.revenue_pc).filter((x): x is number => x != null)),
    conSpesa: spesa.n,
    conEntrate: entrate.n,
    saldo: saldi.length ? saldi.reduce((a, b) => a + b, 0) : null,
  };
}

export interface Territorio<R = RigaTabella> {
  nome: string;
  slug: string;
  /** Per una provincia: la regione */
  regione?: string;
  righe: R[];
}

/** Basta che una riga sappia regione e provincia: vale anche per le voci dell'indice (sitemap). */
type Collocata = { region: string; province: string };

function raggruppa<R>(righe: R[], chiave: (r: R) => string): Map<string, R[]> {
  const m = new Map<string, R[]>();
  for (const r of righe) {
    const k = chiave(r);
    const l = m.get(k);
    if (l) l.push(r);
    else m.set(k, [r]);
  }
  return m;
}

const perNome = (a: { nome: string }, b: { nome: string }) => a.nome.localeCompare(b.nome, "it");

export function regioni<R extends Collocata>(righe: R[]): Territorio<R>[] {
  return [...raggruppa(righe, (r) => r.region)].map(([nome, r]) => ({ nome, slug: slug(nome), righe: r })).sort(perNome);
}

/**
 * Le province, con la regione. Se due province avessero lo stesso nome in regioni diverse lo slug prende anche la
 * regione: oggi non succede, ma un indirizzo che punta a due posti sarebbe un errore silenzioso.
 */
export function province<R extends Collocata>(righe: R[]): (Territorio<R> & { regione: string })[] {
  const gruppi = [...raggruppa(righe, (r) => `${r.province}\u0000${r.region}`)].map(([k, r]) => {
    const [nome, regione] = k.split("\u0000");
    return { nome, regione, righe: r };
  });
  const quanti = new Map<string, number>();
  for (const g of gruppi) quanti.set(slug(g.nome), (quanti.get(slug(g.nome)) ?? 0) + 1);
  return gruppi
    .map((g) => ({ ...g, slug: quanti.get(slug(g.nome))! > 1 ? slug(`${g.nome} ${g.regione}`) : slug(g.nome) }))
    .sort((a, b) => perNome(a, b) || a.regione.localeCompare(b.regione, "it"));
}

/** Variazione percentuale; null se manca uno dei due valori o il riferimento e' zero. */
export const variazione = (ora: number | null, prima: number | null): number | null =>
  ora == null || prima == null || prima === 0 ? null : ((ora - prima) / prima) * 100;
