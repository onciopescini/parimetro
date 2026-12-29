import Link from "next/link";
import Marchio from "@/components/Marchio";
import { MENU } from "@/lib/marchio";

// La testata di tutte le pagine di testo: marchio che riporta alla home e le stesse voci ovunque.
export default function Testata({ suScuro = false }: { suScuro?: boolean }) {
  return (
    <header className={`flex flex-wrap items-center justify-between gap-x-6 border-b-2 py-3 print:hidden ${suScuro ? "border-white/40" : "border-inchiostro"}`}>
      <Link href="/" className="inline-flex min-h-11 items-center" aria-label="Parimetro, torna alla home">
        <Marchio suScuro={suScuro} />
      </Link>
      <nav aria-label="Principale" className="flex flex-wrap items-center gap-x-5 text-base font-medium">
        {MENU.map((v) => {
          // /comuni la serve una Function, non Next: con <Link> il router precaricherebbe file che non esistono
          const Voce = v.href === "/comuni" ? "a" : Link;
          return (
            <Voce key={v.href} href={v.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
              {v.nome}
            </Voce>
          );
        })}
      </nav>
    </header>
  );
}
