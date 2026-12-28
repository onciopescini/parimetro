import type { Metadata } from "next";
import Link from "next/link";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";
import GraficoBarre from "@/components/pagina/GraficoBarre";
import { eur, num } from "@/components/drawer/formato";
import { tabella } from "@/lib/dati-build";
import { slug } from "@/lib/dati";
import { crescitaSpesa, notaDa } from "@/lib/note";

const NOTA = notaDa("2026-12-spesa-per-regione")!;
const URL = `https://parimetro.it/note/${NOTA.slug}`;

export const metadata: Metadata = {
  title: `${NOTA.titolo} · Parimetro`,
  description: NOTA.sommario,
  alternates: { canonical: `/note/${NOTA.slug}` },
  openGraph: { type: "article", publishedTime: NOTA.data, title: NOTA.titolo, description: NOTA.sommario },
};

const pct = (v: number) => `${v > 0 ? "+" : ""}${new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(v)}%`;
const giorno = (iso: string) => new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

export default function Nota() {
  const regioni = crescitaSpesa(tabella(2024), tabella(2023), (r) => r.region);
  const [italia] = crescitaSpesa(tabella(2024), tabella(2023), () => "Italia");
  const prima = regioni[0];
  const ultima = regioni[regioni.length - 1];

  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <article className="mx-auto max-w-3xl">
        <Testata />
        <p className="mt-10 text-base text-grigio">
          <Link href="/note" className="underline underline-offset-2">Note</Link> · <time dateTime={NOTA.data}>{giorno(NOTA.data)}</time>
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight">{NOTA.titolo}</h1>
        <p className="mt-4 text-xl">{NOTA.sommario}</p>

        <h2 className="mt-10 font-display text-2xl font-semibold">Cosa dicono i numeri</h2>
        <p className="mt-3">
          Sui {num(italia.comuni)} comuni che hanno trasmesso i pagamenti sia nel 2023 sia nel 2024, la spesa di cassa per abitante passa da{" "}
          <strong>{eur(italia.primaPc)}</strong> a <strong>{eur(italia.dopoPc)}</strong> ({pct(italia.variazione)}). Spende di più per abitante{" "}
          {num(italia.inCrescita)} comuni su {num(italia.comuni)}.
        </p>
        <p className="mt-3">
          La crescita riguarda ogni regione, ma con intensità molto diverse: da {pct(ultima.variazione)} in{" "}
          <Link href={`/regione/${slug(ultima.territorio)}`} className="underline underline-offset-2">{ultima.territorio}</Link> a {pct(prima.variazione)} in{" "}
          <Link href={`/regione/${slug(prima.territorio)}`} className="underline underline-offset-2">{prima.territorio}</Link>.
        </p>

        <GraficoBarre
          barre={regioni.map((r) => ({ etichetta: r.territorio, valore: r.variazione }))}
          riferimento={{ etichetta: "Italia", valore: italia.variazione }}
          formato={pct}
          titolo="Variazione della spesa di cassa per abitante, 2024 sul 2023, stessi comuni. La linea tratteggiata è il dato nazionale."
        />

        <h2 className="mt-10 font-display text-2xl font-semibold">Come leggerli, e cosa non dicono</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            Sono <strong>pagamenti di cassa</strong> (SIOPE): contano quando i soldi escono, non quando la spesa è decisa. Un anno con molti lavori pagati,
            per esempio opere finanziate dal PNRR, alza la cassa anche senza un aumento della spesa corrente. Da questi totali non si separa una cosa
            dall&apos;altra: per farlo, la scheda di ogni comune ha la spesa per area.
          </li>
          <li>Sono <strong>euro correnti</strong>, non corretti per l&apos;inflazione.</li>
          <li>
            Il valore regionale è <strong>ponderato per abitanti</strong>: pesa molto chi ha grandi città. Nelle regioni piccole bastano pochi comuni per
            spostarlo.
          </li>
          <li>Più spesa non è di per sé né un bene né un male: dipende da cosa si paga.</li>
        </ul>

        <h2 className="mt-10 font-display text-2xl font-semibold">La tabella</h2>
        <div className="mt-4 overflow-x-auto rounded-lg border border-bordo bg-carta">
          <table className="w-full text-base tabular-nums">
            <caption className="sr-only">Spesa di cassa per abitante 2023 e 2024 per regione, stessi comuni, ordinata per variazione</caption>
            <thead>
              <tr className="border-b border-bordo text-sm uppercase tracking-wide text-grigio">
                <th scope="col" className="px-3 py-2 text-left">Regione</th>
                <th scope="col" className="px-3 py-2 text-right">2023</th>
                <th scope="col" className="px-3 py-2 text-right">2024</th>
                <th scope="col" className="px-3 py-2 text-right">Variazione</th>
                <th scope="col" className="px-3 py-2 text-right">Comuni in crescita</th>
              </tr>
            </thead>
            <tbody>
              {[...regioni, italia].map((r) => (
                <tr key={r.territorio} className={`border-b border-bordo last:border-0 ${r === italia ? "font-semibold" : ""}`}>
                  <th scope="row" className="px-3 py-2 text-left">{r.territorio}</th>
                  <td className="px-3 py-2 text-right">{eur(r.primaPc)}</td>
                  <td className="px-3 py-2 text-right">{eur(r.dopoPc)}</td>
                  <td className="px-3 py-2 text-right">{pct(r.variazione)}</td>
                  <td className="px-3 py-2 text-right">{num(r.inCrescita)} su {num(r.comuni)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4">
          <a href={`/note/${NOTA.slug}/dati.csv`} download={`parimetro-${NOTA.slug}.csv`} className="font-semibold underline underline-offset-2">Scarica i dati (CSV)</a>
        </p>

        <h2 className="mt-10 font-display text-2xl font-semibold">Come citare</h2>
        <p className="mt-3 rounded-lg border border-bordo bg-carta p-4 text-base">
          Parimetro ({NOTA.data.slice(0, 4)}). {NOTA.titolo}. Nota del {giorno(NOTA.data)}, dati SIOPE. {URL}
        </p>
        <p className="mt-6 text-base text-grigio">
          Metodo: per ogni regione, somma dei pagamenti diviso somma dei residenti, sui comuni presenti con la spesa in entrambi gli anni. Se i dati di
          origine vengono corretti, i numeri di questa pagina si aggiornano e la correzione finisce nel{" "}
          <Link href="/rettifiche" className="underline underline-offset-2">registro</Link>.
        </p>
        <PiePagina />
      </article>
    </main>
  );
}
