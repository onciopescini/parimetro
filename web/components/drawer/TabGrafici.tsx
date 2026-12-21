"use client";

// Scheda "Grafici": andamento di entrate e spese e composizione delle entrate, con gli stessi numeri anche in tabella
// (un grafico non si legge con un lettore di schermo, e chi lavora sui conti vuole le cifre).
// Caricata solo quando si apre la scheda: Recharts non entra nel pannello di chi non la guarda.
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { eur } from "./formato";
import { GRID, TICK, TOOLTIP_STYLE } from "./temaGrafici";
import type { BudgetYear } from "./tipi";

const TITOLO = "mb-2 text-sm font-medium uppercase tracking-wider text-grigio";
const RIQUADRO = "h-48 rounded-3xl border border-[var(--color-bordo)] bg-carta p-2";

export function GraficoDebito({ storico }: { storico: BudgetYear[] }) {
  const dati = useMemo(() => storico.map((h) => ({ year: h.year, Debito: h.debt_total })), [storico]);
  return (
    <div className="h-40 rounded-3xl border border-[var(--color-bordo)] bg-carta p-2" role="img" aria-label={`Debito per anno: ${storico.map((h) => `${h.year} ${eur(h.debt_total, true)}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={dati}>
          <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="year" tick={TICK} axisLine={false} tickLine={false} />
          <YAxis tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v: number) => eur(v, true)} width={58} />
          <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => eur(v as number, true)} />
          <Line type="monotone" dataKey="Debito" stroke="var(--color-pomodoro)" strokeWidth={3} dot />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function TabGrafici({ storico, haDebito }: { storico: BudgetYear[]; haDebito: boolean }) {
  const andamento = useMemo(
    () => storico.map((h) => ({ year: h.year, Entrate: h.revenue_total, Spese: h.expenditure_total, Debito: h.debt_total })),
    [storico],
  );
  const composizione = useMemo(
    () => storico.map((h) => ({ year: h.year, "Entrate correnti": h.revenue_current, "Conto capitale": h.revenue_capital })),
    [storico],
  );

  return (
    <>
      <section aria-labelledby="g-andamento">
        <h3 id="g-andamento" className={TITOLO}>
          Andamento pluriennale
        </h3>
        <div className={RIQUADRO} aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={andamento}>
              <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" tick={TICK} axisLine={false} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v: number) => eur(v, true)} width={58} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => eur(v as number, true)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="Entrate" stroke="var(--color-menta)" strokeWidth={3} dot={false} />
              <Line type="monotone" dataKey="Spese" stroke="var(--color-mirtillo)" strokeWidth={2} dot={false} />
              {haDebito && <Line type="monotone" dataKey="Debito" stroke="var(--color-pomodoro)" strokeWidth={3} dot={false} />}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section aria-labelledby="g-composizione">
        <h3 id="g-composizione" className={TITOLO}>
          Composizione delle entrate
        </h3>
        <div className={RIQUADRO} aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={composizione}>
              <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" tick={TICK} axisLine={false} tickLine={false} />
              <YAxis tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v: number) => eur(v, true)} width={58} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(27,26,46,.05)" }} formatter={(v) => eur(v as number, true)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Entrate correnti" stackId="a" fill="var(--color-menta)" />
              <Bar dataKey="Conto capitale" stackId="a" fill="var(--color-mirtillo)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section aria-labelledby="g-tabella">
        <h3 id="g-tabella" className={TITOLO}>
          Gli stessi numeri in tabella
        </h3>
        <div className="overflow-x-auto rounded-3xl border border-[var(--color-bordo)] bg-carta">
          <table className="w-full text-sm tabular-nums">
            <caption className="sr-only">Entrate, spese e composizione delle entrate per anno, in euro</caption>
            <thead>
              <tr className="border-b border-[var(--color-bordo)] text-xs uppercase tracking-wide text-grigio">
                <th scope="col" className="px-3 py-2 text-left">Anno</th>
                <th scope="col" className="px-3 py-2 text-right">Entrate</th>
                <th scope="col" className="px-3 py-2 text-right">Spese</th>
                <th scope="col" className="px-3 py-2 text-right">Correnti</th>
                <th scope="col" className="px-3 py-2 text-right">Capitale</th>
                {haDebito && <th scope="col" className="px-3 py-2 text-right">Debito</th>}
              </tr>
            </thead>
            <tbody>
              {storico.map((h) => (
                <tr key={h.year} className="border-b border-[var(--color-bordo)] last:border-0">
                  <th scope="row" className="px-3 py-2 text-left font-semibold">{h.year}</th>
                  <td className="px-3 py-2 text-right">{eur(h.revenue_total, true)}</td>
                  <td className="px-3 py-2 text-right">{eur(h.expenditure_total, true)}</td>
                  <td className="px-3 py-2 text-right">{eur(h.revenue_current, true)}</td>
                  <td className="px-3 py-2 text-right">{eur(h.revenue_capital, true)}</td>
                  {haDebito && <td className="px-3 py-2 text-right">{eur(h.debt_total, true)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
