import { COLORI, TACCHE } from "@/lib/marchio";

/** Il segno da solo. Il corpo prende il colore del testo, la tacca resta arancio. */
export function Segno({ lato = 28, suScuro = false }: { lato?: number; suScuro?: boolean }) {
  return (
    <svg width={lato} height={lato} viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      {TACCHE.map((t) => (
        <rect key={t.x + "-" + t.y} x={t.x} y={t.y} width={t.w} height={t.h} fill={t.tacca ? (suScuro ? COLORI.segnaleChiaro : COLORI.segnale) : "currentColor"} />
      ))}
    </svg>
  );
}

/** Segno e nome. Il link alla home lo mette chi lo usa. */
export default function Marchio({ piccolo = false, suScuro = false }: { piccolo?: boolean; suScuro?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Segno lato={piccolo ? 20 : 28} suScuro={suScuro} />
      <span className={`font-display font-semibold leading-none tracking-tight ${piccolo ? "text-lg" : "text-2xl"}`}>Parimetro</span>
    </span>
  );
}
