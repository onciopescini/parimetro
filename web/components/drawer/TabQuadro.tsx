"use client";

// Scheda "Quadro": indicatori principali confrontati con i comuni simili o con la media nazionale.
import { useState } from "react";
import KpiCard from "./KpiCard";
import RedditoResidenti from "./RedditoResidenti";
import ParametriComune from "./ParametriComune";
import type { parametriAnno } from "@/lib/parametri";
import { eur, num } from "./formato";
import type { RedditoAnno } from "@/lib/reddito";
import type { BudgetYear, NationalAverages, PeerComparison } from "./tipi";

interface Props {
  corrente: BudgetYear;
  haDebito: boolean;
  nationalAvg?: NationalAverages | null;
  peerAvg?: PeerComparison | null;
  reddito?: RedditoAnno | null;
  /** Spese rigide e servizio del debito dell'anno (P1 e P4 stimati sulla cassa) */
  parametri?: ReturnType<typeof parametriAnno>;
}

const scarto = (v?: number | null, rif?: number | null) => (v == null || !rif ? null : ((v - rif) / rif) * 100);

export default function TabQuadro({ corrente, haDebito, nationalAvg, peerAvg, reddito, parametri }: Props) {
  // Default sui comuni simili: e' il confronto che dice qualcosa. Rispetto alla media nazionale un paese di 800
  // abitanti risulta sempre spendaccione, solo perche' i costi fissi si dividono per pochi residenti.
  const [base, setBase] = useState<"simili" | "nazionale">("simili");
  const usaSimili = base === "simili" && !!peerAvg;
  const confronto: NationalAverages | null | undefined = usaSimili ? peerAvg : nationalAvg;
  const etichettaBase = usaSimili ? "vs comuni simili" : "vs media nazionale";

  return (
    <>
      {peerAvg && (
        <div>
          <div role="group" aria-label="Base del confronto" className="flex gap-1 rounded-full border border-[var(--color-bordo)] bg-carta p-1">
            {(
              [
                ["simili", "Comuni simili"],
                ["nazionale", "Media nazionale (ponderata per abitanti)"],
              ] as ["simili" | "nazionale", string][]
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                aria-pressed={base === v}
                onClick={() => setBase(v)}
                className={`min-h-11 flex-1 rounded-full px-3 text-sm font-medium transition-colors ${
                  base === v ? "bg-mirtillo text-white" : "text-grigio hover:text-inchiostro"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {usaSimili && (
            <p className="mt-1.5 text-xs leading-snug text-grigio">
              Confronto con i <strong className="text-inchiostro">{num(peerAvg.n)}</strong> comuni della fascia{" "}
              <strong className="text-inchiostro">{peerAvg.fascia}</strong>, sulla mediana.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <KpiCard label="Entrate pro capite" value={eur(corrente.revenue_pc)} diff={scarto(corrente.revenue_pc, confronto?.revenue_pc)} baseline={etichettaBase} />
        <KpiCard label="Spesa pro capite" value={eur(corrente.expenditure_pc)} diff={scarto(corrente.expenditure_pc, confronto?.expenditure_pc)} baseline={etichettaBase} invert />
        {/* Senza debito la card sarebbe un "—" muto: al suo posto l'autonomia finanziaria, che e' meta' del percentile */}
        {haDebito ? (
          <KpiCard label="Debito pro capite" value={eur(corrente.debt_pc)} diff={scarto(corrente.debt_pc, confronto?.debt_pc)} baseline={etichettaBase} invert />
        ) : (
          <KpiCard label="Autonomia finanziaria" value={corrente.autonomia == null ? "—" : `${num(Number(corrente.autonomia))}%`} diff={null} />
        )}
        <KpiCard label="Avanzo / Disavanzo" value={eur(corrente.surplus_deficit, true)} diff={null} />
      </div>

      {/* Posizione dentro la fascia: dice piu' della differenza in %, perche' tiene conto di quanto e' dispersa la fascia */}
      {usaSimili && peerAvg && (
        <div className="space-y-2 rounded-3xl border border-[var(--color-bordo)] bg-carta p-3">
          <h3 className="text-xs uppercase tracking-wider text-grigio">Posizione nella fascia</h3>
          {(
            [
              ["Entrate pro capite", peerAvg.pct_revenue],
              ["Spesa pro capite", peerAvg.pct_expenditure],
            ] as [string, number | null][]
          ).map(([label, pct]) =>
            pct == null ? null : (
              <div key={label}>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-inchiostro">{label}</span>
                  <span className="text-grigio">più alto del {pct}% dei simili</span>
                </div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-sabbia/50" aria-hidden>
                  <div className="h-full rounded-full bg-mirtillo" style={{ width: `${pct}%` }} />
                </div>
              </div>
            ),
          )}
        </div>
      )}
      {corrente.revenue_total == null && (
        <p className="rounded-3xl border border-limone bg-limone/30 p-3 text-sm leading-relaxed text-inchiostro">
          Per il {corrente.year} SIOPE riporta i pagamenti di questo comune ma nessun incasso (di solito il tesoriere non ha trasmesso le riscossioni).
          Entrate, saldo e percentile non sono calcolabili: non sono zero, sono dati mancanti.
        </p>
      )}
      <ParametriComune dati={parametri ?? null} />
      <RedditoResidenti reddito={reddito ?? null} anno={corrente.year} spesaPc={corrente.expenditure_pc} />
      <div className="rounded-3xl border border-[var(--color-bordo)] bg-carta p-3 text-sm leading-relaxed text-inchiostro">
        Totali {corrente.year}: entrate {eur(corrente.revenue_total, true)} · spese {eur(corrente.expenditure_total, true)}
        {haDebito ? ` · debito ${eur(corrente.debt_total, true)}` : ""}.
      </div>
    </>
  );
}
