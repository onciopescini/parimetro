// Tipi del pannello del comune, allineati ai JSON dell'export (get_municipality_history, get_peer_comparison,
// get_national_averages). Stanno qui e non nel componente perche' li usano anche la pagina della mappa e i test.

export interface BudgetYear {
  year: number;
  revenue_total: number | null;
  expenditure_total: number | null;
  revenue_current: number | null;
  revenue_capital: number | null;
  own_revenue?: number | null;
  /** Entrate proprie su entrate correnti, in %. Una delle due componenti del percentile. */
  autonomia?: number | null;
  debt_total: number | null;
  surplus_deficit: number | null;
  revenue_pc: number | null;
  expenditure_pc: number | null;
  debt_pc: number | null;
  fhi: number | null;
}

export interface MunicipalityDetail {
  istat: string;
  name: string;
  region: string;
  province: string;
  population: number;
  history: BudgetYear[];
}

export interface NationalAverages {
  revenue_pc: number;
  expenditure_pc: number;
  debt_pc: number;
  fhi: number;
}

/**
 * Mediane dei comuni della stessa fascia demografica, piu' la posizione del comune dentro la fascia.
 * Estende NationalAverages cosi' le due basi di confronto sono intercambiabili.
 */
export interface PeerComparison extends NationalAverages {
  /** Etichetta della fascia, es. "da 1.000 a 5.000 abitanti" */
  fascia: string;
  /** Quanti comuni compongono la fascia */
  n: number;
  pct_revenue: number | null;
  pct_expenditure: number | null;
  pct_fhi: number | null;
  /** Metodo 2.0: gruppo in cui e' calcolato il percentile (fascia x regime regionale) */
  gruppo_percentile?: string;
  /** Quanti comuni di quel gruppo hanno un percentile */
  n_gruppo?: number;
}
