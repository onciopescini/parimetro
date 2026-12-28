import Link from "next/link";
import Righello, { Sagoma } from "@/components/Righello";
import { euro } from "@/lib/viralita/genera";
import { slugComune } from "@/lib/pagina/comune";

export interface ProvaDati {
  nome: string;
  regione: string;
  abitanti: number;
  anno: number;
  spesa: number;
  mediana: number;
  /** Quota di comuni simili che spende meno, 0-100 */
  posizione: number | null;
  simili: number | null;
  autonomia: number | null;
  sagoma: string | null;
  istat: string;
}

const num = (v: number) => v.toLocaleString("it-IT", { useGrouping: "always" });

/** L'esempio reale in home: sagoma, posizione sul righello e i due numeri da confrontare. Fermo: e' un dato. */
export default function Prova({ dati }: { dati: ProvaDati }) {
  return (
    <div className="rounded-md border border-bordo bg-carta p-6 sm:p-8">
      <div className="flex items-center gap-5">
        <Sagoma tracciato={dati.sagoma} lato={88} />
        <div>
          <h3 className="font-display text-3xl font-semibold leading-tight">{dati.nome}</h3>
          <p className="text-base text-grigio">
            {dati.regione}, {num(dati.abitanti)} abitanti, esercizio {dati.anno}
          </p>
        </div>
      </div>

      {dati.posizione != null && dati.simili != null && (
        <>
          <p className="mt-6 text-lg">
            Spende più del <strong>{dati.posizione}%</strong> dei {num(dati.simili)} comuni simili.
          </p>
          <Righello
            posizione={dati.posizione}
            etichetta={`Posizione ${dati.posizione} su una scala da 0 a 100 fra i comuni simili`}
            className="mt-4 text-grigio"
          />
          <div className="mt-1 flex justify-between font-codice text-sm text-grigio" aria-hidden="true">
            <span>0</span>
            <span>50</span>
            <span>100</span>
          </div>
        </>
      )}

      <dl className="mt-6 grid gap-x-8 sm:grid-cols-3">
        {[
          ["Spesa per abitante", euro(dati.spesa)],
          ["Mediana dei comuni simili", euro(dati.mediana)],
          ...(dati.autonomia != null ? [["Autonomia finanziaria", `${dati.autonomia.toLocaleString("it-IT", { maximumFractionDigits: 1 })}%`]] : []),
        ].map(([nome, valore]) => (
          <div key={nome} className="border-t border-bordo py-3">
            <dt className="text-sm text-grigio">{nome}</dt>
            <dd className="font-display text-2xl font-semibold">{valore}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-3 text-sm text-grigio">Fonte: SIOPE, dati di cassa. Incassi e pagamenti effettivi, non il bilancio approvato.</p>
      <Link href={`/comune/${slugComune(dati.nome, dati.istat)}`} className="mt-3 inline-flex min-h-11 items-center font-semibold text-petrolio underline underline-offset-2">
        Scheda completa di {dati.nome}
      </Link>
    </div>
  );
}
