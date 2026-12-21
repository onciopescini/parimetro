// ============================================================
// Accesso ai dati statici.
//
// Online non c'e' un database: l'ETL (05_esporta_statico.py) scrive file
// JSON in public/dati/ e il sito li legge da li'. Questo modulo e' l'unico
// posto che conosce i percorsi, e lo schema dei nomi DEVE restare identico
// a quello dell'esportatore Python (etl/05_esporta_statico.py).
//
// La parita' e' verificata da tests/fixtures/*.json, che esiste in copia
// identica nell'altro repository: vedi i test su entrambi i lati.
// ============================================================

export const URL_DATI = "/dati";

/**
 * Minuscolo e senza segni diacritici: "Forlì" -> "forli".
 * NFKD scompone le lettere accentate (e le legature: "ﬁ" -> "fi"), poi si
 * tolgono i soli segni combinanti non spaziati (categoria Mn), che e' anche
 * cio' che fa il Python: con \p{M} (che include Mc e Me) i due potrebbero
 * divergere su alfabeti non latini.
 */
export function senzaAccenti(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/\p{Mn}/gu, "");
}

/** Chiave di file: solo [a-z0-9] separati da "-". Identica a slug() in 05_esporta_statico.py. */
export function slug(s: string): string {
  return senzaAccenti(s)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Il file da leggere per una classifica. Italia: un file per verso e fascia, gia' pronto (primi 50).
 * Regione: un file solo per metrica con tutti i comuni, da passare a selezionaClassifica.
 * Identico a percorso_classifica() in etl/05_esporta_statico.py.
 */
export function percorsoClassifica(
  anno: number,
  metric: string,
  desc: boolean,
  fascia: string | null,
  region: string | null,
): string {
  if (region) return `${URL_DATI}/classifiche/${anno}/${metric}-${slug(region)}.json`;
  const f = fascia ? slug(fascia) : "tutte";
  return `${URL_DATI}/classifiche/${anno}/${metric}-${desc ? "disc" : "cresc"}-${f}-italia.json`;
}

/** Quanti comuni mostra una classifica: come LIMITE_CLASSIFICA nell'esportatore. */
export const LIMITE_CLASSIFICA = 50;

/**
 * Dal file letto alla classifica da mostrare. Per l'Italia il file e' gia' la classifica. Per una regione
 * il file ha tutti i comuni con la posizione dal piu' alto (od) e dal piu' basso (oc), calcolate dal
 * database con lo stesso ordinamento di get_ranking: filtrare per fascia non cambia l'ordine dei comuni
 * che restano, quindi basta ordinarli e numerarli di nuovo per avere la classifica del sottoinsieme.
 */
export function selezionaClassifica<R extends { fascia?: string; od?: number; oc?: number }>(
  righe: R[],
  desc: boolean,
  fascia: string | null,
  region: string | null,
): (Omit<R, "od" | "oc"> & { posizione: number })[] {
  if (!region) return righe as unknown as (Omit<R, "od" | "oc"> & { posizione: number })[];
  const chiave = desc ? "od" : "oc";
  return righe
    .filter((r) => !fascia || r.fascia === fascia)
    .sort((a, b) => (a[chiave] ?? 0) - (b[chiave] ?? 0))
    .slice(0, LIMITE_CLASSIFICA)
    .map((r, i) => {
      const resto: Omit<R, "od" | "oc"> & { od?: number; oc?: number } = { ...r };
      delete resto.od;
      delete resto.oc;
      return { ...resto, posizione: i + 1 };
    });
}

/** Scarica un JSON e non lascia passare gli errori come risposte vuote. */
export async function leggi<T>(percorso: string): Promise<T> {
  const r = await fetch(percorso);
  if (!r.ok) throw new Error(`${percorso}: HTTP ${r.status}`);
  return r.json();
}

/** Riga dell'indice dei comuni usato dalla ricerca in browser. */
export interface VoceIndice {
  istat: string;
  name: string;
  region: string;
  province: string;
  population: number;
  lon: number;
  lat: number;
}

/** Forma di confronto: senza accenti e con ogni segno ridotto a uno spazio ("Sant'Agata" -> "sant agata"). */
const forma = (s: string) => senzaAccenti(s).replace(/[^a-z0-9]+/g, " ").trim();

let indice: Promise<{ v: VoceIndice; n: string }[]> | null = null;

/**
 * L'indice (~7.900 righe) si scarica una volta sola, alla prima ricerca, e le
 * forme di confronto si calcolano subito: a ogni tasto premuto sarebbero
 * 7.900 normalizzazioni inutili.
 */
function caricaIndice() {
  indice ??= leggi<VoceIndice[]>(`${URL_DATI}/indice.json`).then((voci) =>
    voci.map((v) => ({ v, n: forma(v.name) })),
  );
  // Se il download fallisce non si deve ricordare il fallimento per sempre
  indice.catch(() => {
    indice = null;
  });
  return indice;
}

/**
 * Ricerca in browser, stessa graduatoria di search_municipalities():
 * codice ISTAT esatto, poi chi inizia col termine, poi inizio di parola;
 * a parita' vince il piu' popoloso. Insensibile ad accenti e apostrofi.
 */
export async function cerca(q: string, limite = 8): Promise<VoceIndice[]> {
  const t = forma(q);
  if (t.length < 2) return [];
  const voci = await caricaIndice();
  const punteggio = ({ v, n }: { v: VoceIndice; n: string }) => {
    if (v.istat === t) return 0;
    if (n.startsWith(t)) return 1;
    if (n.includes(" " + t)) return 2;
    return 99;
  };
  return voci
    .map((x) => ({ x, p: punteggio(x) }))
    .filter((r) => r.p < 99)
    .sort((a, b) => a.p - b.p || b.x.v.population - a.x.v.population)
    .slice(0, limite)
    .map((r) => r.x.v);
}

/** Solo per i test: dimentica l'indice scaricato. */
export function _azzeraIndice() {
  indice = null;
}
