// Contenuto comune alle pagine di una regione e di una provincia: cifre chiave e tabella delle parti
// (province della regione, oppure comuni della provincia). Componente server: niente JavaScript nel browser.
import Link from "next/link";
import { eur, num } from "../drawer/formato";
import { slugComune } from "@/lib/pagina/comune";
import type { RigaTabella } from "@/lib/tabella";
import { variazione, type Totali } from "@/lib/territori";

const pct = (v: number | null) => (v == null ? "n.d." : `${v > 0 ? "+" : ""}${new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 }).format(v)}%`);

export function CifreChiave({ t, prima, anno }: { t: Totali; prima: Totali | null; anno: number }) {
  const voci: [string, string, string][] = [
    ["Comuni", num(t.comuni), `${num(t.abitanti)} abitanti`],
    [
      "Spesa per abitante",
      eur(t.spesaPc),
      `${prima ? `${pct(variazione(t.spesaPc, prima.spesaPc))} sul ${anno - 1} · ` : ""}comune tipico (mediana) ${eur(t.medianaSpesaPc)}`,
    ],
    [
      "Entrate per abitante",
      eur(t.entratePc),
      `${prima ? `${pct(variazione(t.entratePc, prima.entratePc))} sul ${anno - 1} · ` : ""}comune tipico (mediana) ${eur(t.medianaEntratePc)}`,
    ],
    ["Saldo di cassa, somma", eur(t.saldo, true), "incassi meno pagamenti dei comuni con entrambi i dati"],
  ];
  return (
    <>
      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {voci.map(([k, v, nota]) => (
          <div key={k} className="rounded-lg border border-[var(--color-bordo)] bg-carta p-4">
            <dt className="text-sm font-semibold uppercase tracking-wide text-grigio">{k}</dt>
            <dd className="mt-1 font-display text-3xl font-semibold tabular-nums">{v}</dd>
            <dd className="mt-1 text-sm text-grigio">{nota}</dd>
          </div>
        ))}
      </dl>
      {(t.conSpesa < t.comuni || t.conEntrate < t.comuni) && (
        <p className="mt-3 text-base text-grigio">
          Spesa disponibile per {num(t.conSpesa)} comuni su {num(t.comuni)}, entrate per {num(t.conEntrate)}: i valori per abitante usano solo i comuni con il
          dato (chi non l&apos;ha non conta come zero).
        </p>
      )}
    </>
  );
}

export interface Parte {
  nome: string;
  href: string;
  t: Totali;
}

/** Tabella delle province di una regione. */
export function TabellaParti({ parti, didascalia }: { parti: Parte[]; didascalia: string }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--color-bordo)] bg-carta">
      <table className="w-full text-base tabular-nums">
        <caption className="sr-only">{didascalia}</caption>
        <thead>
          <tr className="border-b border-[var(--color-bordo)] text-sm uppercase tracking-wide text-grigio">
            <th scope="col" className="px-3 py-2 text-left">Provincia</th>
            <th scope="col" className="px-3 py-2 text-right">Comuni</th>
            <th scope="col" className="px-3 py-2 text-right">Abitanti</th>
            <th scope="col" className="px-3 py-2 text-right">Spesa per ab.</th>
            <th scope="col" className="px-3 py-2 text-right">Entrate per ab.</th>
            <th scope="col" className="px-3 py-2 text-right">Mediana spesa</th>
          </tr>
        </thead>
        <tbody>
          {parti.map((p) => (
            <tr key={p.href} className="border-b border-[var(--color-bordo)] last:border-0">
              <th scope="row" className="px-3 py-2 text-left font-semibold">
                <Link href={p.href} className="underline decoration-grigio underline-offset-2">{p.nome}</Link>
              </th>
              <td className="px-3 py-2 text-right">{num(p.t.comuni)}</td>
              <td className="px-3 py-2 text-right">{num(p.t.abitanti)}</td>
              <td className="px-3 py-2 text-right">{eur(p.t.spesaPc)}</td>
              <td className="px-3 py-2 text-right">{eur(p.t.entratePc)}</td>
              <td className="px-3 py-2 text-right">{eur(p.t.medianaSpesaPc)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Tabella dei comuni di una provincia, con il link alla scheda di ciascuno. */
export function TabellaComuni({ righe, didascalia }: { righe: RigaTabella[]; didascalia: string }) {
  const ordinate = [...righe].sort((a, b) => a.name.localeCompare(b.name, "it"));
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--color-bordo)] bg-carta">
      <table className="w-full text-base tabular-nums">
        <caption className="sr-only">{didascalia}</caption>
        <thead>
          <tr className="border-b border-[var(--color-bordo)] text-sm uppercase tracking-wide text-grigio">
            <th scope="col" className="px-3 py-2 text-left">Comune</th>
            <th scope="col" className="px-3 py-2 text-right">Abitanti</th>
            <th scope="col" className="px-3 py-2 text-right">Spesa per ab.</th>
            <th scope="col" className="px-3 py-2 text-right">Entrate per ab.</th>
            <th scope="col" className="px-3 py-2 text-right">Percentile</th>
          </tr>
        </thead>
        <tbody>
          {ordinate.map((r) => (
            <tr key={r.istat} className="border-b border-[var(--color-bordo)] last:border-0">
              <th scope="row" className="px-3 py-2 text-left font-semibold">
                {/* <a>: la scheda del comune e' una Pages Function, non una pagina di Next */}
                <a href={`/comune/${slugComune(r.name, r.istat)}`} className="underline decoration-grigio underline-offset-2">{r.name}</a>
              </th>
              <td className="px-3 py-2 text-right">{num(r.population)}</td>
              <td className="px-3 py-2 text-right">{eur(r.expenditure_pc)}</td>
              <td className="px-3 py-2 text-right">{eur(r.revenue_pc)}</td>
              <td className="px-3 py-2 text-right">{r.fhi ?? "n.d."}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const PIE =
  "Dati di cassa SIOPE: pagamenti e incassi dell'anno, non impegni e accertamenti. Il percentile confronta ogni comune con il suo gruppo (fascia di popolazione e regime regionale).";
