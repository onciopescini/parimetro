import Link from "next/link";
import { Segno } from "@/components/Marchio";

const VOCI = [
  ["/enti", "Per gli enti"],
  ["/stampa", "Per la stampa"],
  ["/segnala", "Segnala un errore"],
  ["/rettifiche", "Correzioni"],
  ["/ai", "Uso dell'AI"],
  ["/accessibilita", "Accessibilità"],
  ["/privacy", "Privacy"],
  ["/scoperte", "Scoperte"],
  ["/gioco", "Quiz"],
];

/** Il piede di tutte le pagine di testo: le pagine di servizio e le licenze. */
export default function PiePagina() {
  return (
    <footer className="mt-16 border-t-2 border-inchiostro pt-4 text-sm text-grigio print:hidden">
      <nav aria-label="Pagine di servizio" className="flex flex-wrap gap-x-5">
        {VOCI.map(([href, nome]) => (
          <Link key={href} href={href} className="inline-flex min-h-11 items-center font-medium text-inchiostro underline-offset-4 hover:underline">
            {nome}
          </Link>
        ))}
        <a href="https://github.com/onciopescini/parimetro" className="inline-flex min-h-11 items-center font-medium text-inchiostro underline-offset-4 hover:underline">
          Codice su GitHub
        </a>
      </nav>
      <p className="mt-2 flex items-center gap-2">
        <span className="text-inchiostro">
          <Segno lato={18} />
        </span>
        Codice con licenza MIT, dati con licenza CC BY-SA 4.0.
      </p>
    </footer>
  );
}
