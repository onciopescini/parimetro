import type { Metadata } from "next";
import Link from "next/link";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";
import { eur, num } from "@/components/drawer/formato";
import { provinceDi, regioniDi, ultimoAnno } from "@/lib/dati-build";
import { totali } from "@/lib/territori";

export const metadata: Metadata = {
  alternates: { canonical: "/territori" },
  title: "Regioni e province: i conti dei comuni · Parimetro",
  description: "Spesa ed entrate di cassa per abitante dei comuni italiani, regione per regione e provincia per provincia.",
};

export default function Territori() {
  const anno = ultimoAnno();
  const province = provinceDi(anno);
  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Testata />
        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight">Regioni e province</h1>
        <p className="mt-4 max-w-3xl text-xl">I conti dei comuni nel {anno}, sommati per territorio. Ogni regione porta alle sue province, ogni provincia ai suoi comuni.</p>

        <div className="mt-8 overflow-x-auto rounded-lg border border-bordo bg-carta">
          <table className="w-full text-base tabular-nums">
            <caption className="sr-only">Regioni, {anno}: comuni, abitanti, spesa ed entrate per abitante</caption>
            <thead>
              <tr className="border-b border-bordo text-sm uppercase tracking-wide text-grigio">
                <th scope="col" className="px-3 py-2 text-left">Regione</th>
                <th scope="col" className="px-3 py-2 text-right">Comuni</th>
                <th scope="col" className="px-3 py-2 text-right">Abitanti</th>
                <th scope="col" className="px-3 py-2 text-right">Spesa per ab.</th>
                <th scope="col" className="px-3 py-2 text-right">Entrate per ab.</th>
                <th scope="col" className="px-3 py-2 text-left">Province</th>
              </tr>
            </thead>
            <tbody>
              {regioniDi(anno).map((r) => {
                const t = totali(r.righe);
                return (
                  <tr key={r.slug} className="border-b border-bordo align-top last:border-0">
                    <th scope="row" className="px-3 py-2 text-left font-semibold">
                      <Link href={`/regione/${r.slug}`} className="underline decoration-grigio underline-offset-2">{r.nome}</Link>
                    </th>
                    <td className="px-3 py-2 text-right">{num(t.comuni)}</td>
                    <td className="px-3 py-2 text-right">{num(t.abitanti)}</td>
                    <td className="px-3 py-2 text-right">{eur(t.spesaPc)}</td>
                    <td className="px-3 py-2 text-right">{eur(t.entratePc)}</td>
                    <td className="px-3 py-2 text-left text-base">
                      {province
                        .filter((p) => p.regione === r.nome)
                        .map((p, i) => (
                          <span key={p.slug}>
                            {i > 0 && ", "}
                            <Link href={`/provincia/${p.slug}`} className="underline decoration-grigio underline-offset-2">{p.nome}</Link>
                          </span>
                        ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-6 max-w-3xl text-base text-grigio">
          Valori per abitante calcolati sui soli comuni che hanno il dato. Dati di cassa SIOPE. <Link href="/metodo" className="underline underline-offset-2">Il metodo</Link>.
        </p>
        <PiePagina />
      </div>
    </main>
  );
}
