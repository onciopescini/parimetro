// Vista a tabella di tutti i comuni di un anno: l'alternativa alla mappa per chi non puo' o non vuole usarla
// (lettori di schermo, tastiera, schermi piccoli) e per chi lavora con elenchi. Solo logica: la pagina e' app/tabella.
import { senzaAccenti } from "./dati";
import { FASCE } from "./chat/fasce";

/** Una riga di dati/tabella-ANNO.json: le proprieta' di get_geo_budget, senza confini. */
export interface RigaTabella {
  istat: string;
  name: string;
  region: string;
  province: string;
  population: number;
  revenue_total: number | null;
  expenditure_total: number | null;
  surplus_deficit: number | null;
  revenue_pc: number | null;
  expenditure_pc: number | null;
  fhi: number | null;
  reddito_medio?: number | null;
  /** P1 del DM 28/12/2018 stimato sulla cassa, % delle entrate correnti (docs/parametri-ministeriali.md) */
  spese_rigide?: number | null;
  /** P4 del DM 28/12/2018 stimato sulla cassa */
  servizio_debito?: number | null;
}

/** Le stesse soglie di fascia_demografica() nel database. */
export function fasciaDi(abitanti: number): (typeof FASCE)[number] {
  if (abitanti < 1000) return FASCE[0];
  if (abitanti < 5000) return FASCE[1];
  if (abitanti < 20000) return FASCE[2];
  if (abitanti < 60000) return FASCE[3];
  if (abitanti < 250000) return FASCE[4];
  return FASCE[5];
}

export type Colonna = "name" | "province" | "population" | "revenue_pc" | "expenditure_pc" | "surplus_deficit" | "fhi" | "reddito_medio" | "spese_rigide" | "servizio_debito";

export interface Filtri {
  testo: string;
  regione: string | null;
  fascia: string | null;
  ordina: Colonna;
  verso: "asc" | "desc";
}

/**
 * Filtra e ordina. I valori mancanti vanno sempre in fondo, in qualunque verso: un "n.d." in cima a una
 * classifica crescente si leggerebbe come il valore piu' basso.
 */
export function filtraOrdina(righe: RigaTabella[], f: Filtri): RigaTabella[] {
  const t = senzaAccenti(f.testo.trim());
  const scelte = righe.filter(
    (r) =>
      (!f.regione || r.region === f.regione) &&
      (!f.fascia || fasciaDi(r.population) === f.fascia) &&
      (!t || senzaAccenti(r.name).includes(t) || senzaAccenti(r.province).includes(t) || r.istat === t),
  );
  const segno = f.verso === "asc" ? 1 : -1;
  return scelte.sort((a, b) => {
    const x = a[f.ordina];
    const y = b[f.ordina];
    if (x == null && y == null) return a.name.localeCompare(b.name, "it");
    if (x == null) return 1;
    if (y == null) return -1;
    const c = typeof x === "string" ? x.localeCompare(String(y), "it") : x - (y as number);
    return c !== 0 ? segno * c : a.name.localeCompare(b.name, "it");
  });
}

const cella = (v: string | number | null | undefined): string => {
  if (v == null || v === "") return "";
  if (typeof v === "number") return String(v).replace(".", ",");
  return /[;"\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};

/** CSV per Excel in italiano delle righe mostrate (tutte, non solo la pagina corrente). */
export function csvTabella(righe: RigaTabella[], anno: number): string {
  const testa = ["Codice ISTAT", "Comune", "Provincia", "Regione", "Abitanti", "Fascia", "Entrate per abitante", "Spese per abitante", "Saldo di cassa", "Percentile nel gruppo", "Reddito medio IRPEF", "Spese rigide % (stima di cassa)", "Servizio del debito % (stima di cassa)", "Anno"];
  const corpo = righe.map((r) =>
    [r.istat, r.name, r.province, r.region, r.population, fasciaDi(r.population), r.revenue_pc, r.expenditure_pc, r.surplus_deficit, r.fhi, r.reddito_medio ?? null, r.spese_rigide ?? null, r.servizio_debito ?? null, anno]
      .map(cella)
      .join(";"),
  );
  return "\uFEFF" + [testa.map(cella).join(";"), ...corpo].join("\r\n") + "\r\n";
}
