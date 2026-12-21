import Link from "next/link";

// Testata delle pagine di testo (territori, note, enti): marchio che riporta alla home e i link degli strumenti.
export default function Testata() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 pt-6">
      <Link href="/" className="flex min-h-11 items-center gap-2" aria-label="Parimetro, torna alla home">
        <span className="h-3.5 w-12 rounded-full bg-mirtillo" aria-hidden="true" />
        <span className="h-3.5 w-7 rounded-full bg-limone" aria-hidden="true" />
        <span className="ml-1 font-display text-xl font-bold">Parimetro</span>
      </Link>
      <nav aria-label="Strumenti" className="flex flex-wrap items-center gap-x-4 text-base font-semibold">
        <Link href="/mappa" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Mappa</Link>
        <Link href="/tabella" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Tabella</Link>
        <Link href="/confronta" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Confronta</Link>
        <Link href="/territori" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Regioni</Link>
        <Link href="/note" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Note</Link>
      </nav>
    </header>
  );
}
