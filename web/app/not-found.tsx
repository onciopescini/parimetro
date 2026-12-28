import type { Metadata } from "next";
import Link from "next/link";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";

export const metadata: Metadata = { title: "Pagina non trovata · Parimetro" };

export default function NonTrovata() {
  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-10 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Testata />
        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight sm:text-5xl">Questa pagina non esiste</h1>
        <p className="mt-4">
          L&apos;indirizzo può essere cambiato o contenere un errore. Cerca il comune dalla{" "}
          <Link href="/" className="font-semibold text-petrolio underline underline-offset-2">home</Link> o dall&apos;
          <Link href="/comuni" className="font-semibold text-petrolio underline underline-offset-2">elenco dei comuni</Link>.
        </p>
        <PiePagina />
      </div>
    </main>
  );
}
