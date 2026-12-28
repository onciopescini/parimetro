import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Tabella from "./Tabella";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";

export const metadata: Metadata = {
  alternates: { canonical: "/tabella" },
  title: "Tutti i comuni in tabella · Parimetro",
  description:
    "Entrate e spese per abitante, saldo di cassa, percentile, reddito, spese rigide e servizio del debito di tutti i comuni italiani in una tabella ordinabile e filtrabile, con export CSV.",
};

export default function PaginaTabella() {
  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Testata />

        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight">Tutti i comuni in tabella</h1>
        <p className="mt-4 max-w-3xl text-xl leading-relaxed">
          Gli stessi dati della mappa, in un elenco che si può ordinare per colonna, filtrare per regione e fascia di popolazione e scaricare in CSV.
        </p>

        <Suspense fallback={<p className="mt-8 text-grigio">Caricamento…</p>}>
          <Tabella />
        </Suspense>

        <p className="mt-10 max-w-3xl text-base text-grigio">
          Dati di cassa SIOPE (incassi e pagamenti). Il percentile confronta ogni comune con il suo gruppo (fascia di popolazione e regime regionale).
          Spese rigide e servizio del debito sono due parametri del DM 28 dicembre 2018 (soglie 48% e 16%) stimati sulla cassa: non sono i valori ufficiali
          del rendiconto. «n.d.» vuol dire che la stima non si può fare, di solito perché gli incassi trasmessi sono incompleti.{" "}
          <Link href="/metodo" className="underline underline-offset-2">come sono calcolati i numeri</Link>.
        </p>
        <PiePagina />
      </div>
    </main>
  );
}
