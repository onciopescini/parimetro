"use client";

// ============================================================
// Map3D.tsx · Modulo 2
// Viewport Deck.gl a schermo intero: estrusione dual-metric
// (altezza = una metrica, colore = un'altra), LOD dinamico
// (colonne provinciali → poligoni comunali), luci direzionali,
// tooltip glassmorphism e fly-to al click.
//
// Dipendenze: npm i deck.gl react-map-gl maplibre-gl
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DeckGL from "@deck.gl/react";
import { ColumnLayer, GeoJsonLayer } from "@deck.gl/layers";
import {
  AmbientLight,
  DirectionalLight,
  FlyToInterpolator,
  LightingEffect,
  type MapViewState,
  type PickingInfo,
} from "@deck.gl/core";
import { Map as BaseMap } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { METRIC_LABELS, type MetricKey } from "./metriche";

// Ri-pubblicate per chi le importava da qui (le pagine leggerne la versione
// leggera, senza deck.gl)
export { METRIC_LABELS };
export type { MetricKey };

/**
 * maplibre-gl 6 cerca il worker accanto a se' stesso, ma Turbopack sposta il
 * codice in altri chunk: senza questo la mappa base non si disegna ("Worker
 * failed to load"). I file li copia scripts/copia-worker-maplibre.mjs.
 *
 * L'URL va impostato PRIMA che la mappa nasca, per questo lo si fa dentro la
 * promessa che react-map-gl aspetta come `mapLib`. Lato server non si importa
 * nulla: maplibre-gl ha bisogno del browser.
 */
let maplibrePronto: Promise<typeof import("maplibre-gl")> | null = null;
function caricaMaplibre() {
  maplibrePronto ??= import("maplibre-gl").then((m) => {
    m.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
    return m;
  });
  return maplibrePronto;
}

// ---------------------------------------------------------- //
// Tipi
// ---------------------------------------------------------- //
// MetricKey e METRIC_LABELS vivono in ./metriche (modulo leggero)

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

interface MuniFeature {
  type: "Feature";
  geometry: unknown;
  properties: MunicipalityProps;
}
interface MuniFC {
  type: "FeatureCollection";
  features: MuniFeature[];
}

interface Map3DProps {
  year: number;
  /** Metrica che guida l'ALTEZZA dell'estrusione 3D */
  heightMetric?: MetricKey;
  /** Metrica che guida il GRADIENTE cromatico */
  colorMetric?: MetricKey;
  perCapita?: boolean;
  onSelect?: (m: MunicipalityProps) => void;
  /** Cartella dei file statici (comuni-<anno>.json, province-<anno>.json) */
  dataUrl?: string;
  /**
   * Zoom oltre il quale le colonne provinciali lasciano il posto ai
   * poligoni comunali. Metti 0 per avere i comuni da subito (vista
   * nazionale "a spilli"), un valore alto per restare sulle province.
   */
  lodThreshold?: number;
  /**
   * Scala di normalizzazione di altezza e colore.
   * - "robust" (default): lineare tagliata al 5°–95° percentile. Giusta per
   *   i valori pro capite, dove pochi outlier schiaccerebbero la scala.
   * - "log": logaritmica sul 1°–99° percentile. I totali assoluti seguono
   *   una power-law (Roma vale ~10× la seconda città): in lineare si vede
   *   un solo picco e il resto piatto, in log tutta la gerarchia urbana.
   * - "full": lineare su min–max reale, per confronti senza clipping.
   */
  scale?: "robust" | "log" | "full";
  /** Rampa cromatica: "health" per l'FHI, "cost" per gli importi. */
  palette?: PaletteKey;
  /**
   * Porta la camera su un punto, con la stessa animazione del click sulla
   * mappa. Usato dalla barra di ricerca e dal ripristino da deep link.
   * `nonce` va cambiato a ogni richiesta di volo, così si può volare due
   * volte di seguito sullo stesso comune.
   */
  flyTo?: { lon: number; lat: number; nonce: number } | null;
}

// ---------------------------------------------------------- //
// Metriche: etichette, direzione e accessor unificato
// (comuni e province condividono le stesse chiavi JSON;
// le etichette stanno in ./metriche)
// ---------------------------------------------------------- //

const HIGHER_IS_WORSE: Record<MetricKey, boolean> = {
  debt: true,
  expenditure: true,
  revenue: false,
  surplus: false,
  fhi: false,
  // Non e' un giudizio: la rampa del reddito va dal basso (scuro) all'alto (chiaro), senza inversione
  income: true,
};

const METRIC_KEYS: Record<"debt" | "revenue" | "expenditure", [string, string]> = {
  debt: ["debt_total", "debt_pc"],
  revenue: ["revenue_total", "revenue_pc"],
  expenditure: ["expenditure_total", "expenditure_pc"],
};

// Un dato mancante e' NaN, mai zero: zero lo colorerebbe come il valore peggiore (o il migliore) della scala,
// mentre NaN finisce in grigio ("dato mancante") e il tooltip mostra un trattino.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function metricValue(p: any, metric: MetricKey, perCapita: boolean): number {
  if (!p) return NaN;
  if (metric === "fhi") return p.fhi ?? NaN;
  // Il reddito manca dove e' oscurato: NaN, non zero, cosi' non finisce nella scala come "il piu' povero"
  if (metric === "income") return p.reddito_medio ?? NaN;
  if (metric === "surplus") {
    const v = p.surplus_deficit ?? NaN;
    return perCapita ? v / Math.max(p.population ?? 1, 1) : v;
  }
  const [abs, pc] = METRIC_KEYS[metric];
  return (perCapita ? p[pc] : p[abs]) ?? NaN;
}

/** Una risposta HTTP non riuscita (per esempio la pagina 404 di Pages, in HTML) e' un errore, non JSON da leggere. */
function jsonOErrore(r: Response) {
  if (!r.ok) throw new Error(`${r.url}: HTTP ${r.status}`);
  return r.json();
}

// ---------------------------------------------------------- //
// Color ramp divergente dark-friendly
// #10B981 (stabilità) → #F59E0B (attenzione) → #EF4444 (criticità)
// ---------------------------------------------------------- //
export type PaletteKey = "health" | "cost" | "income";

const RAMPS: Record<PaletteKey, [number, number, number][]> = {
  // Salute finanziaria: verde stabilità → ambra attenzione → rosso criticità
  health: [
    [16, 185, 129],
    [245, 158, 11],
    [239, 68, 68],
  ],
  // Grandezze monetarie: blu/verde in basso → rosso in alto
  // Reddito: sequenziale, dal blu notte al giallo
  income: [
    [30, 41, 120],
    [37, 99, 235],
    [14, 165, 233],
    [16, 185, 129],
    [250, 204, 21],
  ],
  cost: [
    [37, 99, 235],
    [14, 165, 233],
    [16, 185, 129],
    [245, 158, 11],
    [239, 68, 68],
  ],
};

const CSS_STOPS: Record<PaletteKey, string> = {
  health: "#10B981,#F59E0B,#EF4444",
  cost: "#2563EB,#0EA5E9,#10B981,#F59E0B,#EF4444",
  income: "#1E2978,#2563EB,#0EA5E9,#10B981,#FACC15",
};

function mix(a: number[], b: number[], t: number): number[] {
  return a.map((v, i) => Math.round(v + (b[i] - v) * t));
}

function rampColor(
  stops: [number, number, number][],
  t: number,
  alpha = 205,
): [number, number, number, number] {
  // Un valore non finito (dato mancante, dominio degenere) non deve far
  // esplodere il layer: lo si tratta come estremo basso della rampa.
  const x = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
  const segments = stops.length - 1;
  const i = Math.min(segments - 1, Math.floor(x * segments));
  const c = mix(stops[i], stops[i + 1], x * segments - i);
  return [c[0], c[1], c[2], alpha];
}

// Normalizzazione robusta agli outlier (5°–95° percentile di default;
// lo=0/hi=1 restituiscono il min–max reale)
function quantiles(values: number[], lo = 0.05, hi = 0.95): [number, number] {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return [0, 1];
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
  const a = q(lo);
  const b = q(hi);
  return a === b ? [a, a + 1] : [a, b];
}

function norm(v: number, [lo, hi]: [number, number]): number {
  return Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
}

// ---------------------------------------------------------- //
// Illuminazione e materiali (specularità minima per dark mode)
// ---------------------------------------------------------- //
const LIGHTING = new LightingEffect({
  ambient: new AmbientLight({ color: [255, 255, 255], intensity: 0.55 }),
  key: new DirectionalLight({ color: [255, 255, 255], intensity: 0.9, direction: [-1, -2, -1] }),
  fill: new DirectionalLight({ color: [176, 196, 255], intensity: 0.3, direction: [2, 1, -0.4] }),
});

const MATERIAL = {
  ambient: 0.45,
  diffuse: 0.75,
  shininess: 6,
  specularColor: [25, 25, 30] as [number, number, number],
};

const INITIAL_VIEW_STATE: MapViewState = {
  longitude: 12.5,
  latitude: 42.2,
  zoom: 5.3,
  pitch: 50,
  bearing: -8,
  minZoom: 4,
  maxZoom: 15,
};

const LOD_THRESHOLD = 6.3; // default: sotto colonne provinciali · sopra poligoni comunali
const MAX_ELEVATION = 26000; // metri al 95° percentile della metrica

const EMPTY_FC: MuniFC = { type: "FeatureCollection", features: [] };

// ---------------------------------------------------------- //
// Componente
// ---------------------------------------------------------- //
export default function Map3D({
  year,
  heightMetric = "expenditure",
  colorMetric = "fhi",
  perCapita = true,
  onSelect,
  dataUrl = "/dati",
  lodThreshold = LOD_THRESHOLD,
  scale = "robust",
  palette = "health",
  flyTo = null,
}: Map3DProps) {
  // undefined sul server (non influisce sull'HTML), la promessa nel browser
  const [mapLib] = useState(() => (typeof window === "undefined" ? undefined : caricaMaplibre()));
  const [viewState, setViewState] = useState<MapViewState>(INITIAL_VIEW_STATE);
  const [munis, setMunis] = useState<MuniFC | null>(null);
  const [provinces, setProvinces] = useState<ProvinceAgg[]>([]);
  // Quale combinazione anno/cartella ha gia' finito di caricare. "Sta
  // caricando" si deriva da qui, senza impostarlo all'inizio dell'effetto.
  const [caricatoPer, setCaricatoPer] = useState<string | null>(null);
  // L'elenco degli anni (anni.json, scritto dall'ETL): serve al prefetch
  const [anniTutti, setAnniTutti] = useState<number[] | null>(null);
  const chiaveDati = `${dataUrl}|${year}`;
  const loading = caricatoPer !== chiaveDati;
  // L'anno il cui caricamento e' fallito (per mostrarlo e riprovare) e il contatore dei tentativi
  const [errorePer, setErrorePer] = useState<string | null>(null);
  const [tentativo, setTentativo] = useState(0);

  /**
   * Gli anni gia' caricati (o gia' in arrivo in prefetch): tornare su un anno
   * gia' visto e' istantaneo, senza rifare le fetch da ~5 MB.
   */
  const cacheAnni = useRef(new Map<string, { fc: MuniFC; prov: ProvinceAgg[] }>());
  /** Prefetch partiti ma non ancora in cache: gli evita e proteffha il main fetch */
  const prefetchInCorso = useRef(new Set<string>());

  // ---- Volo comandato dall'esterno (ricerca, deep link) ----
  const ultimoVolo = useRef<number | null>(null);
  useEffect(() => {
    if (!flyTo || flyTo.nonce === ultimoVolo.current) return;
    ultimoVolo.current = flyTo.nonce;
    setViewState((v) => ({
      ...v,
      longitude: flyTo.lon,
      latitude: flyTo.lat,
      zoom: Math.max(v.zoom as number, 9.6),
      pitch: 55,
      transitionDuration: 900,
      transitionInterpolator: new FlyToInterpolator({ speed: 1.4 }),
    }));
  }, [flyTo]);

  // ---- Fetch dei due livelli LOD: file statici generati dall'ETL ----
  useEffect(() => {
    const inCache = cacheAnni.current.get(chiaveDati);
    if (inCache) {
      setMunis(inCache.fc);
      setProvinces(inCache.prov);
      setCaricatoPer(chiaveDati);
      return;
    }

    let alive = true;
    const ctrl = new AbortController();
    Promise.all([
      fetch(`${dataUrl}/comuni-${year}.json`, { signal: ctrl.signal }).then(jsonOErrore),
      fetch(`${dataUrl}/province-${year}.json`, { signal: ctrl.signal }).then(jsonOErrore),
    ])
      .then(([fc, prov]) => {
        const val = { fc: (fc ?? EMPTY_FC) as MuniFC, prov: (Array.isArray(prov) ? prov : []) as ProvinceAgg[] };
        cacheAnni.current.set(chiaveDati, val);
        if (!alive) return;
        setMunis(val.fc);
        setProvinces(val.prov);
        setErrorePer(null);
      })
      // L'abort di un cambio anno non e' un errore: e' la corsa vinta da un'altra
      .catch((e: unknown) => {
        if (alive && e instanceof Error && e.name !== "AbortError") {
          console.error(e);
          setErrorePer(chiaveDati);
        }
      })
      .finally(() => alive && setCaricatoPer(chiaveDati));
    return () => {
      alive = false;
      ctrl.abort();
    };
  }, [year, dataUrl, chiaveDati, tentativo]);

  // ---- L'elenco degli anni, per il prefetch dei vicini ----
  useEffect(() => {
    let alive = true;
    fetch(`${dataUrl}/anni.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((a) => {
        if (alive && Array.isArray(a) && a.length) setAnniTutti(a.map(Number));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [dataUrl]);

  // ---- Prefetch dell'anno vicino: il click su "2023" parte gia' a metà ----
  useEffect(() => {
    if (!anniTutti) return;
    const i = anniTutti.indexOf(year);
    for (const vicino of [anniTutti[i - 1], anniTutti[i + 1]]) {
      if (vicino == null) continue;
      const k = `${dataUrl}|${vicino}`;
      if (cacheAnni.current.has(k) || prefetchInCorso.current.has(k)) continue;
      prefetchInCorso.current.add(k);
      (async () => {
        try {
          const [r1, r2] = await Promise.all([
            fetch(`${dataUrl}/comuni-${vicino}.json`),
            fetch(`${dataUrl}/province-${vicino}.json`),
          ]);
          if (!r1.ok || !r2.ok) return;
          const [fc, prov] = await Promise.all([r1.json(), r2.json()]);
          const val = { fc: (fc ?? EMPTY_FC) as MuniFC, prov: (Array.isArray(prov) ? prov : []) as ProvinceAgg[] };
          if (!cacheAnni.current.has(k)) cacheAnni.current.set(k, val);
        } catch {
          // in prefetch gli errori non toccano l'utente: la fetch vera li mostrera'
        } finally {
          prefetchInCorso.current.delete(k);
        }
      })();
    }
  }, [anniTutti, year, dataUrl]);

  const showPolygons = viewState.zoom >= lodThreshold;

  // ---- Domini di normalizzazione condivisi tra i due LOD ----
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const source: any[] = useMemo(
    () => (munis?.features?.length ? munis.features.map((f) => f.properties) : provinces),
    [munis, provinces],
  );

  // Il reddito e' una media per contribuente: la scala logaritmica dei totali non gli si applica
  const scalaDi = useCallback((m: MetricKey) => (m === "income" && scale === "log" ? "robust" : scale), [scale]);
  const quantiliDi = (m: MetricKey): [number, number] => {
    const sc = scalaDi(m);
    return sc === "full" ? [0, 1] : sc === "log" ? [0.01, 0.99] : [0.05, 0.95];
  };
  const [hLo, hHi] = quantiliDi(heightMetric);
  const [cLo, cHi] = quantiliDi(colorMetric);

  // In log si lavora sul valore trasformato, non su quello grezzo: il
  // segno è preservato per metriche che possono andare sotto zero (avanzo).
  const txDi = useCallback(
    (m: MetricKey) => (v: number) => (scalaDi(m) === "log" ? Math.sign(v) * Math.log10(1 + Math.abs(v)) : v),
    [scalaDi],
  );
  const txH = useMemo(() => txDi(heightMetric), [txDi, heightMetric]);
  const txC = useMemo(() => txDi(colorMetric), [txDi, colorMetric]);

  const heightDomain = useMemo(
    () => quantiles(source.map((p) => txH(metricValue(p, heightMetric, perCapita))), hLo, hHi),
    [source, heightMetric, perCapita, hLo, hHi, txH],
  );
  const colorDomain = useMemo(
    () => quantiles(source.map((p) => txC(metricValue(p, colorMetric, perCapita))), cLo, cHi),
    [source, colorMetric, perCapita, cLo, cHi, txC],
  );

  const elevationOf = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (p: any) => {
      const v = metricValue(p, heightMetric, perCapita);
      // senza dato (reddito oscurato) la colonna resta bassa, non alta
      return Number.isFinite(v) ? Math.max(0, norm(txH(v), heightDomain)) * MAX_ELEVATION : 0;
    },
    [heightMetric, perCapita, heightDomain, txH],
  );

  const colorOf = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (p: any) => {
      const v = metricValue(p, colorMetric, perCapita);
      if (!Number.isFinite(v)) return [100, 108, 120, 150] as [number, number, number, number]; // dato mancante: grigio
      let t = norm(txC(v), colorDomain);
      if (!HIGHER_IS_WORSE[colorMetric]) t = 1 - t; // metriche "alto = buono" invertono la rampa
      return rampColor(RAMPS[palette], t);
    },
    [colorMetric, perCapita, colorDomain, txC, palette],
  );

  // ---- Layers con transizioni animate (timeline-ready) ----
  const layers = useMemo(
    () => [
      new ColumnLayer<ProvinceAgg>({
        id: "province-columns",
        data: provinces,
        visible: !showPolygons,
        diskResolution: 24,
        radius: 9000,
        extruded: true,
        pickable: true,
        getPosition: (d) => [d.lon, d.lat],
        getElevation: (d) => elevationOf(d) * 1.4,
        getFillColor: (d) => colorOf(d),
        material: MATERIAL,
        transitions: { getElevation: 600, getFillColor: 600 },
        updateTriggers: {
          getElevation: [heightMetric, perCapita, heightDomain],
          getFillColor: [colorMetric, perCapita, colorDomain],
        },
      }),
      new GeoJsonLayer({
        id: "municipality-polygons",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data: (munis ?? EMPTY_FC) as any,
        visible: showPolygons,
        extruded: true,
        filled: true,
        stroked: true,
        wireframe: false,
        getLineColor: [255, 255, 255, 22],
        lineWidthMinPixels: 0.5,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        getElevation: (f: any) => elevationOf(f.properties) * 0.45,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        getFillColor: (f: any) => colorOf(f.properties),
        pickable: true,
        autoHighlight: true,
        highlightColor: [255, 255, 255, 70],
        material: MATERIAL,
        transitions: { getElevation: 600, getFillColor: 600 },
        updateTriggers: {
          getElevation: [heightMetric, perCapita, heightDomain],
          getFillColor: [colorMetric, perCapita, colorDomain],
        },
      }),
    ],
    [
      provinces,
      munis,
      showPolygons,
      elevationOf,
      colorOf,
      heightMetric,
      colorMetric,
      perCapita,
      heightDomain,
      colorDomain,
    ],
  );

  // ---- Tooltip contestuale glassmorphism ----
  const escapeHtml = (v: unknown) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
  const getTooltip = useCallback(
    ({ object }: PickingInfo) => {
      if (!object) return null;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const p: any = (object as any).properties ?? object;
      const name = escapeHtml(p.name ?? p.province);
      const regola = escapeHtml(p.name ? p.province : p.region);
      const unit = perCapita ? " €/ab" : " €";
      const unitaDi = (m: MetricKey) => (m === "fhi" ? "" : m === "income" ? " €/contribuente" : unit);
      const fmt = (v: number | null | undefined) =>
        v == null || !Number.isFinite(v) ? "—" : new Intl.NumberFormat("it-IT", { useGrouping: "always", maximumFractionDigits: 0 }).format(v);
      const hVal = metricValue(p, heightMetric, perCapita);
      const cVal = metricValue(p, colorMetric, perCapita);
      return {
        html: `
          <div style="font-family:Figtree,ui-sans-serif,system-ui;min-width:190px;padding:12px 14px;border-radius:20px;
                      background:var(--color-crema);border:1px solid var(--color-bordo);color:var(--color-inchiostro);
                      box-shadow:0 8px 24px rgba(27,26,46,.25)">
            <div style="font-weight:700;font-size:15px;margin-bottom:2px">${name}</div>
            <div style="font-size:11px;color:var(--color-grigio);margin-bottom:8px">${regola} · ${fmt(p.population)} ab.</div>
            <div style="display:flex;justify-content:space-between;font-size:12px;gap:12px">
              <span style="color:var(--color-grigio)">${METRIC_LABELS[heightMetric]}</span>
              <span>${fmt(hVal)}${unitaDi(heightMetric)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:12px;gap:12px">
              <span style="color:var(--color-grigio)">${METRIC_LABELS[colorMetric]}</span>
              <span>${fmt(cVal)}${unitaDi(colorMetric)}</span>
            </div>
            ${p.fhi != null ? `<div style="margin-top:8px;font-size:11px">FHI ${fmt(p.fhi)}/100</div>` : ""}
          </div>`,
        style: { background: "transparent" },
      };
    },
    [heightMetric, colorMetric, perCapita],
  );

  // ---- Fly-to al click + notifica selezione al parent (drawer) ----
  const handleClick = useCallback(
    (info: PickingInfo) => {
      if (!info.object || !info.coordinate) return;
      const [longitude, latitude] = info.coordinate;
      setViewState((v) => ({
        ...v,
        longitude,
        latitude,
        zoom: Math.max(v.zoom as number, 9.6),
        pitch: 55,
        transitionDuration: 900,
        transitionInterpolator: new FlyToInterpolator({ speed: 1.4 }),
      }));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const p: any = (info.object as any).properties ?? info.object;
      if (p?.istat && onSelect) onSelect(p as MunicipalityProps);
    },
    [onSelect],
  );

  return (
    <div className="relative h-full w-full bg-slate-950">
      <DeckGL
        viewState={viewState}
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onViewStateChange={(e: any) => setViewState(e.viewState as MapViewState)}
        controller={{ inertia: 300, touchRotate: true }}
        layers={layers}
        effects={[LIGHTING]}
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        getTooltip={getTooltip as any}
        onClick={handleClick}
      >
        <BaseMap
          mapLib={mapLib}
          mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-nolabels-gl-style/style.json"
          reuseMaps
          attributionControl={false}
        />
      </DeckGL>

      {/* Legenda cromatica */}
      <div className="pointer-events-none absolute bottom-4 left-4 rounded-3xl border border-[var(--color-bordo)] bg-crema px-3 py-2">
        <div className="mb-1 text-xs uppercase tracking-wider text-grigio">
          {METRIC_LABELS[colorMetric]}
        </div>
        <div
          className="h-1.5 w-36 rounded-full"
          style={{
            background: `linear-gradient(90deg,${
              HIGHER_IS_WORSE[colorMetric]
                ? CSS_STOPS[palette]
                : CSS_STOPS[palette].split(",").reverse().join(",")
            })`,
          }}
        />
        <div className="mt-1 flex justify-between text-xs text-grigio">
          <span>min</span>
          <span>max</span>
        </div>
      </div>

      {loading && (
        <div className="absolute right-4 top-4 rounded-full border border-[var(--color-bordo)] bg-crema px-3 py-1.5 text-xs text-inchiostro">
          Caricamento bilanci {year}…
        </div>
      )}
      {!loading && errorePer === chiaveDati && (
        <div role="alert" className="absolute right-4 top-4 flex items-center gap-3 rounded-full border border-[var(--color-bordo)] bg-crema px-4 py-2 text-xs text-inchiostro">
          Non riesco a caricare i bilanci {year}: la mappa mostra ancora l&apos;anno precedente.
          <button
            type="button"
            onClick={() => {
              setCaricatoPer(null);
              setTentativo((t) => t + 1);
            }}
            className="rounded-full bg-inchiostro px-3 py-1 font-semibold text-crema"
          >
            Riprova
          </button>
        </div>
      )}
    </div>
  );
}

