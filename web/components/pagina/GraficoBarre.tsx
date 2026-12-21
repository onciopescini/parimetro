// Barre orizzontali in SVG, disegnate alla build: niente JavaScript nel browser, si stampa bene.
// Il grafico e' nascosto ai lettori di schermo: accanto c'e' sempre la tabella con gli stessi numeri.
export interface Barra {
  etichetta: string;
  valore: number;
}

export default function GraficoBarre({ barre, riferimento, formato, titolo }: { barre: Barra[]; riferimento?: { etichetta: string; valore: number }; formato: (v: number) => string; titolo: string }) {
  const R = 26;
  const SX = 230;
  const L = 330;
  const max = Math.max(...barre.map((b) => b.valore), riferimento?.valore ?? 0, 0);
  const x = (v: number) => SX + (Math.max(v, 0) / (max || 1)) * L;
  const h = barre.length * R + 30;
  return (
    <figure className="mt-6">
      <svg viewBox={`0 0 640 ${h}`} className="w-full max-w-3xl" aria-hidden="true" focusable="false">
        {/* Prima la linea di riferimento, poi le barre: le etichette restano sopra la linea */}
        {riferimento && (
          <g>
            <line x1={x(riferimento.valore)} x2={x(riferimento.valore)} y1={2} y2={barre.length * R + 10} stroke="var(--color-pomodoro)" strokeDasharray="4 3" strokeWidth="1.5" />
            <text x={x(riferimento.valore)} y={barre.length * R + 25} textAnchor="middle" fontSize="12" fill="var(--color-inchiostro)">
              {riferimento.etichetta} {formato(riferimento.valore)}
            </text>
          </g>
        )}
        {barre.map((b, i) => (
          <g key={b.etichetta} transform={`translate(0 ${i * R + 6})`}>
            <text x={SX - 8} y={R / 2 + 4} textAnchor="end" fontSize="13" fill="var(--color-inchiostro)">
              {b.etichetta.length > 30 ? `${b.etichetta.slice(0, 29)}…` : b.etichetta}
            </text>
            <rect x={SX} y={4} width={x(b.valore) - SX} height={R - 8} rx="3" fill="var(--color-mirtillo)" />
            <text x={x(b.valore) + 6} y={R / 2 + 4} fontSize="12" fill="var(--color-inchiostro)">
              {formato(b.valore)}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 text-base text-grigio">{titolo}</figcaption>
    </figure>
  );
}
