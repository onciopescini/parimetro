"use client";

// Scheda "Avvisi" (e debito, se la sorgente lo porta): cosa osservare nella serie storica del comune.
import dynamic from "next/dynamic";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import type { Avviso } from "./avvisi";
import type { BudgetYear } from "./tipi";

// Il grafico del debito esiste solo con fonti di competenza: con SIOPE non si scarica nemmeno Recharts
const GraficoDebito = dynamic(() => import("./TabGrafici").then((m) => m.GraficoDebito));

const TITOLO = "mb-2 text-sm font-medium uppercase tracking-wider text-grigio";
const STILE: Record<Avviso["level"], string> = {
  crit: "border-pomodoro bg-pomodoro/15",
  warn: "border-limone bg-limone/30",
  ok: "border-menta bg-menta/25",
};
const LIVELLO: Record<Avviso["level"], string> = { crit: "Attenzione", warn: "Da osservare", ok: "Nella norma" };

export default function TabAvvisi({ storico, haDebito, avvisi }: { storico: BudgetYear[]; haDebito: boolean; avvisi: Avviso[] }) {
  return (
    <>
      {haDebito ? (
        <section aria-labelledby="a-debito">
          <h3 id="a-debito" className={TITOLO}>
            Evoluzione del debito
          </h3>
          <GraficoDebito storico={storico} />
        </section>
      ) : (
        <p className="rounded-3xl border border-[var(--color-bordo)] bg-carta p-3 text-sm leading-relaxed text-grigio">
          Il debito non è disponibile per questa sorgente: SIOPE registra incassi e pagamenti, non lo stock di indebitamento.
        </p>
      )}

      <section aria-labelledby="a-osservare">
        <h3 id="a-osservare" className={TITOLO}>
          Cosa osservare
        </h3>
        <ul className="space-y-2">
          {avvisi.map((a, i) => (
            <li key={i} className={`flex items-start gap-2 rounded-3xl border p-3 text-sm leading-relaxed text-inchiostro ${STILE[a.level]}`}>
              {a.level === "ok" ? <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden /> : <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden />}
              {/* Il colore non basta: il livello e' detto anche a parole, per chi non lo vede */}
              <span>
                <span className="sr-only">{LIVELLO[a.level]}: </span>
                {a.text}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
