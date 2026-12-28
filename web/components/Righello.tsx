import { righelloSvg, sagomaSvg } from "@/lib/marchio";

/** Il righello da 0 a 100 del marchio, con la posizione vera di un comune. Lo stesso disegno delle pagine dei comuni. */
export default function Righello({ posizione, etichetta, colore, tacca, className = "" }: { posizione: number; etichetta?: string; colore?: string; tacca?: string; className?: string }) {
  return (
    <div className={`[&>svg]:block [&>svg]:h-auto [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: righelloSvg(posizione, { etichetta, colore, tacca }) }} />
  );
}

/** La sagoma del comune, dal tracciato pubblicato nei dati. Niente se manca. */
export function Sagoma({ tracciato, lato, className = "text-petrolio" }: { tracciato?: string | null; lato: number; className?: string }) {
  const svg = sagomaSvg(tracciato, lato);
  return svg ? <span className={`shrink-0 [&>svg]:block ${className}`} dangerouslySetInnerHTML={{ __html: svg }} /> : null;
}
