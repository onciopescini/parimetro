"use client";

// ============================================================
// Map3D.tsx
// Viewport Deck.gl a schermo intero: estrusione dual-metric (altezza = una metrica, colore = un'altra), LOD dinamico
// (colonne provinciali -> poligoni comunali), luci direzionali, tooltip e fly-to al click.
// I pezzi stanno accanto: tipi.ts (dati), scale.ts (valori -> colori e altezze), useDatiMappa.ts (caricamento),
// tooltip.ts, Legenda.tsx.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DeckGL from "@deck.gl/react";
import { FlyToInterpolator, type MapViewState, type PickingInfo } from "@deck.gl/core";
import { Map as BaseMap } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { METRIC_LABELS, type MetricKey } from "./metriche";
import type { MunicipalityProps, ProvinceAgg } from "./tipi";
import { HIGHER_IS_WORSE, RAMPS, metricValue, norm, quantiles, quantiliPer, rampColor, trasforma, type PaletteKey, type Scala } from "./scale";
import { htmlTooltip } from "./tooltip";
import { LIGHTING, livelli } from "./livelli";
import { useDatiMappa } from "./useDatiMappa";
import { Legenda, StatoCaricamento } from "./Legenda";

// Ri-pubblicati per chi li importava da qui
export { METRIC_LABELS };
export type { MetricKey, MunicipalityProps, ProvinceAgg, PaletteKey };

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
  scale?: Scala;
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
  const { munis, provinces, loading, errore, riprova } = useDatiMappa(year, dataUrl);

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

  const showPolygons = viewState.zoom >= lodThreshold;

  // ---- Domini di normalizzazione condivisi tra i due LOD ----
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const source: any[] = useMemo(
    () => (munis?.features?.length ? munis.features.map((f) => f.properties) : provinces),
    [munis, provinces],
  );

  const [hLo, hHi] = quantiliPer(heightMetric, scale);
  const [cLo, cHi] = quantiliPer(colorMetric, scale);
  const txH = useMemo(() => trasforma(heightMetric, scale), [heightMetric, scale]);
  const txC = useMemo(() => trasforma(colorMetric, scale), [colorMetric, scale]);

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

  // ---- Livelli con transizioni animate ----
  const layers = useMemo(
    () =>
      livelli({
        provinces,
        munis,
        showPolygons,
        elevationOf,
        colorOf,
        triggerAltezza: [heightMetric, perCapita, heightDomain],
        triggerColore: [colorMetric, perCapita, colorDomain],
      }),
    [provinces, munis, showPolygons, elevationOf, colorOf, heightMetric, colorMetric, perCapita, heightDomain, colorDomain],
  );

  // ---- Tooltip ----
  const getTooltip = useCallback(
    ({ object }: PickingInfo) => {
      if (!object) return null;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const p: any = (object as any).properties ?? object;
      return { html: htmlTooltip(p, heightMetric, colorMetric, perCapita), style: { background: "transparent" } };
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

      <Legenda metrica={colorMetric} palette={palette} />
      <StatoCaricamento anno={year} loading={loading} errore={errore} riprova={riprova} />
    </div>
  );
}
