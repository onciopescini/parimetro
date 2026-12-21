// Tipi dei dati della mappa: le proprieta' di comuni-ANNO.json e le righe di province-ANNO.json.
// Modulo leggero (niente deck.gl): lo importano anche classifiche e pagina della mappa.

export interface MunicipalityProps {
  istat: string;
  name: string;
  region: string;
  province: string;
  population: number;
  revenue_total: number | null;
  expenditure_total: number | null;
  debt_total: number | null;
  surplus_deficit: number | null;
  revenue_pc: number | null;
  expenditure_pc: number | null;
  debt_pc: number | null;
  fhi: number | null;
  /** Reddito imponibile medio dei contribuenti (IRPEF); null se il dato e' oscurato */
  reddito_medio?: number | null;
}

export interface ProvinceAgg {
  province: string;
  region: string;
  lon: number;
  lat: number;
  population: number;
  revenue_total: number;
  expenditure_total: number;
  debt_total: number;
  surplus_deficit: number;
  revenue_pc: number;
  expenditure_pc: number;
  debt_pc: number;
  fhi: number;
  reddito_medio?: number | null;
}

export interface MuniFeature {
  type: "Feature";
  geometry: unknown;
  properties: MunicipalityProps;
}
export interface MuniFC {
  type: "FeatureCollection";
  features: MuniFeature[];
}

export const EMPTY_FC: MuniFC = { type: "FeatureCollection", features: [] };
