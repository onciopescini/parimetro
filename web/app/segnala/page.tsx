import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ModuloSegnala from "./ModuloSegnala";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";

export const metadata: Metadata = {
  alternates: { canonical: "/segnala" },
  title: "Segnala un errore · Parimetro",
  description: "Un numero non ti torna? Dicci quale e dove si può verificare: lo controlliamo sulla fonte e lo correggiamo.",
};

const H2 = "mt-10 font-display text-2xl font-semibold leading-tight";

export default function Segnala() {
  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Testata />

        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight sm:text-5xl">Segnala un errore</h1>
        <p className="mt-4 text-xl leading-relaxed">
          Un numero non ti torna? Spesso la causa è il metodo (dati di cassa, fasce di popolazione), a volte è davvero un errore nella fonte o nel nostro
          calcolo. In tutti e due i casi vogliamo saperlo.
        </p>

        <Suspense fallback={null}>
          <ModuloSegnala />
        </Suspense>

        <h2 className={H2}>Che cosa succede dopo</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>Controlliamo il numero sulla fonte originale (SIOPE/BDAP, ISTAT, ANAC, MEF, Italia Domani, OpenCoesione).</li>
          <li>Rispondiamo entro 7 giorni.</li>
          <li>Se è un nostro errore, lo correggiamo e lo annotiamo nel <Link className="font-semibold text-petrolio underline underline-offset-2" href="/rettifiche">registro delle correzioni</Link>. Se è un errore della fonte, lo segnaliamo alla fonte e lo scriviamo nella scheda del comune.</li>
          <li>Se è una questione di metodo, rispondiamo con la spiegazione: trovi le regole in <Link className="font-semibold text-petrolio underline underline-offset-2" href="/metodo">Come sono calcolati i numeri</Link>.</li>
        </ul>

        <h2 className={H2}>Sei un comune o un ente?</h2>
        <p className="mt-3">
          Scrivici lo stesso: se ci indichi il documento che mostra la cifra corretta, la verifichiamo e, se serve, aggiungiamo una nota alla scheda.
          Le classificazioni dei lotti (a cosa servono le gare, che cosa si compra) sono automatiche e non un dato ANAC: se un lotto è classificato male,
          segnalalo con il codice CIG.
        </p>
        <PiePagina />
      </div>
    </main>
  );
}
