import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Tabella from "./Tabella";

export const metadata: Metadata = {
  alternates: { canonical: "/tabella" },
  title: "Tutti i comuni in tabella · Parimetro",
  description:
    "Entrate e spese per abitante, saldo di cassa, percentile, reddito, spese rigide e servizio del debito di tutti i comuni italiani in una tabella ordinabile e filtrabile, con export CSV.",
};

export default function PaginaTabella() {
  return (
    <main className="min-h-dvh bg-crema px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between pt-6">
          <Link href="/" className="flex min-h-11 items-center gap-2" aria-label="Parimetro, torna alla home">
            <span className="h-3.5 w-12 rounded-full bg-mirtillo" aria-hidden="true" />
            <span className="h-3.5 w-7 rounded-full bg-limone" aria-hidden="true" />
            <span className="ml-1 font-display text-xl font-bold">Parimetro</span>
          </Link>
          <nav className="flex items-center gap-4 text-base font-semibold">
            <Link href="/mappa" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Mappa</Link>
            <Link href="/confronta" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Confronta</Link>
          </nav>
        </header>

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
      </div>
    </main>
  );
}
