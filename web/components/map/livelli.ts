// I due livelli deck.gl della mappa (colonne provinciali e poligoni comunali), con luci e materiale.
import { AmbientLight, DirectionalLight, LightingEffect } from "@deck.gl/core";
import { ColumnLayer, GeoJsonLayer } from "@deck.gl/layers";
import { EMPTY_FC, type MuniFC, type ProvinceAgg } from "./tipi";

// ---------------------------------------------------------- //
// Illuminazione e materiali (specularità minima per dark mode)
// ---------------------------------------------------------- //
export const LIGHTING = new LightingEffect({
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

type Colore = [number, number, number, number];

export interface OpzioniLivelli {
  provinces: ProvinceAgg[];
  munis: MuniFC | null;
  showPolygons: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  elevationOf: (p: any) => number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  colorOf: (p: any) => Colore;
  /** Cambiano altezza e colore: deck.gl ricalcola solo quando cambiano questi */
  triggerAltezza: unknown[];
  triggerColore: unknown[];
}

/** Transizioni animate su altezza e colore: cambiare anno o metrica fa crescere e sfumare le forme. */
export function livelli({ provinces, munis, showPolygons, elevationOf, colorOf, triggerAltezza, triggerColore }: OpzioniLivelli) {
  const updateTriggers = { getElevation: triggerAltezza, getFillColor: triggerColore };
  return [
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
      updateTriggers,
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
      updateTriggers,
    }),
  ];
}
