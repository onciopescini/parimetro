// L'identita' di Parimetro in un posto solo: colori, segno e voci di menu. Lo usano le pagine Next, le pagine servite
// dalle Functions (lib/pagina), le card, le immagini social e le email. I token CSS di app/globals.css hanno gli
// stessi valori (tests/marchio.test.ts controlla che non divergano). Regole d'uso: docs/brand.md.

export const COLORI = {
  petrolio: "#00576B",
  inchiostro: "#10222B",
  segnale: "#E4501B",
  /** L'arancio sui fondi scuri: quello pieno non avrebbe abbastanza contrasto */
  segnaleChiaro: "#FF8A5C",
  nebbia: "#EDF2F4",
  carta: "#FFFFFF",
  grigio: "#4C616B",
  bordo: "#D3DDE1",
  petrolioChiaro: "#7FB2BF",
} as const;

/** Il segno: un righello con la tacca del comune fuori scala. Riquadro 0 0 48 48. */
export const TACCHE: { x: number; y: number; w: number; h: number; tacca?: true }[] = [
  { x: 1, y: 6, w: 46, h: 6 },
  { x: 1, y: 12, w: 6, h: 19 },
  { x: 11, y: 12, w: 6, h: 10 },
  { x: 21, y: 12, w: 6, h: 10 },
  { x: 31, y: 12, w: 6, h: 30, tacca: true },
  { x: 41, y: 12, w: 6, h: 19 },
];

export function segnoSvg(lato: number, colore = "currentColor", tacca: string = COLORI.segnale, attributi = 'aria-hidden="true"'): string {
  const r = TACCHE.map((t) => `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" fill="${t.tacca ? tacca : colore}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lato}" height="${lato}" viewBox="0 0 48 48" ${attributi}>${r}</svg>`;
}

/** Le voci principali, uguali in ogni testata del sito. */
export const MENU: { href: string; nome: string }[] = [
  { href: "/comuni", nome: "Comuni" },
  { href: "/mappa", nome: "Mappa" },
  { href: "/confronta", nome: "Confronta" },
  { href: "/tabella", nome: "Tabella" },
  { href: "/territori", nome: "Regioni" },
  { href: "/note", nome: "Note" },
  { href: "/metodo", nome: "Metodo" },
];

/**
 * Il righello da 0 a 100 con la posizione di un comune: il gesto grafico del marchio usato per dire un dato vero.
 * Nessun colore di giudizio: la tacca dice dove, non se e' bene o male.
 * Con `null` resta il righello senza tacca: una posizione senza comune sarebbe un dato inventato.
 */
export function righelloSvg(posizione: number | null, o: { larghezza?: number; altezza?: number; colore?: string; tacca?: string; etichetta?: string } = {}): string {
  const { larghezza = 600, altezza = 44, colore = "currentColor", tacca = COLORI.segnale, etichetta } = o;
  const m = 4;
  const passo = (larghezza - 2 * m) / 100;
  const n = (v: number) => Number(v.toFixed(2));
  let tacche = "";
  for (let i = 0; i <= 100; i++) {
    const h = altezza * (i % 10 === 0 ? 0.62 : i % 5 === 0 ? 0.42 : 0.26);
    tacche += `M${n(m + i * passo)} ${altezza}v${n(-h)}`;
  }
  const chi = etichetta ? `role="img" aria-label="${etichetta.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")}"` : 'aria-hidden="true"';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" ${chi} width="${larghezza}" height="${altezza}" viewBox="0 0 ${larghezza} ${altezza}">` +
    `<path d="${tacche}" stroke="${colore}" stroke-width="1.5" fill="none"/>` +
    (posizione == null ? "" : `<rect x="${n(m + Math.min(100, Math.max(0, posizione)) * passo - 3)}" y="0" width="6" height="${altezza}" fill="${tacca}"/>`) +
    "</svg>"
  );
}

/** Un tracciato di confine sicuro da inserire in HTML: solo comandi e numeri (arriva dai JSON pubblicati). */
export const sagomaValida = (d: string | null | undefined): string | null => (d && /^[MLlmZz0-9 .-]+$/.test(d) ? d : null);

export function sagomaSvg(d: string | null | undefined, lato: number, colore = "currentColor", etichetta?: string): string {
  const t = sagomaValida(d);
  if (!t) return "";
  const chi = etichetta ? `role="img" aria-label="${etichetta.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" ${chi} width="${lato}" height="${lato}" viewBox="0 0 1000 1000"><path d="${t}" fill="${colore}" fill-rule="evenodd"/></svg>`;
}
