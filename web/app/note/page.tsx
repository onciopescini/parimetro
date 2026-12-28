import type { Metadata } from "next";
import Link from "next/link";
import IscrizioneNote from "@/components/pagina/IscrizioneNote";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";
import { ISCRIZIONE_ATTIVA, notePubblicate } from "@/lib/note";

export const metadata: Metadata = {
  alternates: { canonical: "/note", types: { "application/rss+xml": "/feed.xml" } },
  title: "Note sui conti dei comuni · Parimetro",
  description: "Brevi analisi datate sui bilanci dei comuni italiani, con grafico, tabella e dati scaricabili.",
};

export default function Note() {
  const elenco = [...notePubblicate()].sort((a, b) => b.data.localeCompare(a.data));
  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Testata />
        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight">Note</h1>
        <p className="mt-4 text-xl">
          Una nota al mese su quello che i dati mostrano: datata, con il metodo, i limiti e i numeri da scaricare. Si possono seguire con il{" "}
          <a href="/feed.xml" className="underline underline-offset-2">feed RSS</a> o per email.
        </p>
        <ol className="mt-10 space-y-8">
          {elenco.map((n) => (
            <li key={n.slug}>
              <time dateTime={n.data} className="text-base text-grigio">
                {new Date(n.data).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}
              </time>
              <h2 className="mt-1 font-display text-2xl font-semibold leading-snug">
                <Link href={`/note/${n.slug}`} className="underline decoration-grigio underline-offset-4">{n.titolo}</Link>
              </h2>
              <p className="mt-2">{n.sommario}</p>
            </li>
          ))}
        </ol>
        {ISCRIZIONE_ATTIVA && <IscrizioneNote />}
        <PiePagina />
      </div>
    </main>
  );
}
