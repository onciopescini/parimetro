import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import Confronta from "./Confronta";

export const metadata: Metadata = {
  alternates: { canonical: "/confronta" },
  title: "Confronta fino a 10 comuni · Parimetro",
  description:
    "Scegli fino a 10 comuni e confronta entrate, spese, autonomia, saldo di cassa, percentile e spesa per area nello stesso anno. Con CSV e link da condividere.",
};

export default function PaginaConfronta() {
  return (
    <main className="min-h-dvh bg-crema px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between pt-6 print:hidden">
          <Link href="/" className="flex min-h-11 items-center gap-2" aria-label="Parimetro, torna alla home">
            <span className="h-3.5 w-12 rounded-full bg-mirtillo" aria-hidden="true" />
            <span className="h-3.5 w-7 rounded-full bg-limone" aria-hidden="true" />
            <span className="ml-1 font-display text-xl font-bold">Parimetro</span>
          </Link>
          <nav className="flex items-center gap-4 text-base font-semibold">
            <Link href="/mappa" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Mappa</Link>
            <Link href="/metodo" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Metodo</Link>
          </nav>
        </header>

        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight">Confronta i comuni</h1>
        <p className="mt-4 max-w-3xl text-xl leading-relaxed">
          Scegli da 2 a 10 comuni, anche lontani o di dimensioni diverse, e mettili uno accanto all&apos;altro sullo stesso anno. La tabella si
          scarica in CSV e l&apos;indirizzo della pagina conserva la scelta, per mandarla a un collega.
        </p>

        <Suspense fallback={null}>
          <Confronta />
        </Suspense>

        <p className="mt-10 max-w-3xl text-base text-grigio">
          Dati di cassa SIOPE: incassi e pagamenti, non accertamenti e impegni. Gli importi per abitante usano la popolazione ISTAT. Il percentile
          confronta ogni comune con il suo gruppo (fascia di popolazione e regime regionale), quindi due comuni di gruppi diversi non sono in una
          stessa classifica: <Link href="/metodo" className="underline underline-offset-2">come sono calcolati i numeri</Link>.
        </p>
      </div>
    </main>
  );
}
