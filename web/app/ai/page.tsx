import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: { canonical: "/ai" },
  title: "Dove usiamo l'intelligenza artificiale · Parimetro",
  description:
    "Dove Parimetro usa modelli di intelligenza artificiale (la chat, la classificazione dei lotti di gara), quali modelli, come li controlliamo e che cosa non fanno mai.",
};

const H2 = "mt-12 font-display text-3xl font-semibold leading-tight";
const CARD = "mt-4 rounded-lg border border-[var(--color-bordo)] bg-carta p-5 sm:p-6";

export default function Ai() {
  return (
    <main className="min-h-dvh bg-crema px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-2xl">
        <header className="flex items-center justify-between pt-6">
          <Link href="/" className="flex min-h-11 items-center gap-2" aria-label="Parimetro, torna alla home">
            <span className="h-3.5 w-12 rounded-full bg-mirtillo" aria-hidden="true" />
            <span className="h-3.5 w-7 rounded-full bg-limone" aria-hidden="true" />
            <span className="ml-1 font-display text-xl font-bold">Parimetro</span>
          </Link>
          <nav className="flex items-center gap-4 text-base font-semibold">
            <Link href="/metodo" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Metodo</Link>
            <Link href="/privacy" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Privacy</Link>
          </nav>
        </header>

        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight sm:text-5xl">Dove usiamo l&apos;intelligenza artificiale</h1>
        <p className="mt-4 text-xl leading-relaxed">
          La regola è una: <strong>il modello non scrive numeri</strong>. Ogni cifra che vedi su Parimetro viene dalle fonti ufficiali o da un
          calcolo fatto dal codice, che è pubblico. I modelli servono solo dove c&apos;è da capire del testo.
        </p>

        <h2 className={H2}>Dove non c&apos;è</h2>
        <div className={CARD}>
          <p>
            Entrate, spese, percentili, mediane, classifiche, reddito, PNRR, coesione e importi degli appalti: tutto calcolato dal codice sui dati
            delle fonti, senza modelli. Le schede dei comuni e la mappa non contengono testo generato.
          </p>
        </div>

        <h2 className={H2}>1. La chat</h2>
        <div className={CARD}>
          <p>La chat usa due modelli, in due passaggi controllati dal codice:</p>
          <ol className="mt-3 list-decimal space-y-2 pl-6">
            <li>
              <strong>Capire la domanda.</strong> <strong>Jev</strong> di TypeSafe sceglie fra un elenco chiuso di domande previste (scheda di un
              comune, confronto, classifica…). Se non è sicuro, lo fa un modello di testo tramite <strong>OpenRouter</strong>. In entrambi i casi la
              scelta viene verificata: una risposta fuori elenco viene scartata.
            </li>
            <li>
              <strong>Calcolare.</strong> Il codice legge i dati e prepara la tabella. Qui non c&apos;è nessun modello.
            </li>
            <li>
              <strong>Raccontare.</strong> Un modello di testo scrive due righe di commento, ma può citare i valori solo tramite segnaposto che il
              codice riempie. Se scrive una cifra di suo, il testo viene buttato e resta un riassunto scritto dal codice.
            </li>
          </ol>
          <p className="mt-3">
            La tabella accanto alla risposta è sempre la fonte di verità e si può scaricare. Le domande non vengono conservate (salvo che tu sia
            entrato e scelga di tenerle: vedi la{" "}
            <Link className="font-semibold text-mirtillo underline underline-offset-2" href="/privacy">
              pagina privacy
            </Link>
            ). Non scrivere dati personali nella chat.
          </p>
        </div>

        <h2 className={H2}>2. A cosa servono le gare</h2>
        <div className={CARD}>
          <p>
            Nella scheda di un comune, la sezione sugli appalti mostra <strong>a quale area</strong> (strade, scuole, rifiuti…) e <strong>a che tipo di
            intervento</strong> si riferiscono i lotti di gara del 2024. ANAC non pubblica questa informazione: la ricaviamo dal testo dell&apos;oggetto
            della gara con <strong>Jev</strong>.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-6">
            <li>
              Su un campione di 100 lotti mai visti prima, Jev ha indicato l&apos;area giusta nell&apos;87% dei casi, contro il 58% di un metodo a parole
              chiave. Il campione però è stato etichettato da un altro modello (Claude) e non da persone: è una misura di confronto, non una garanzia.
            </li>
            <li>
              Quando Jev non è abbastanza sicuro il lotto resta «non classificabile» invece di finire in un&apos;area a caso.
            </li>
            <li>Le classificazioni sono indicate come automatiche nella scheda. Gli importi e i conteggi restano quelli di ANAC.</li>
          </ul>
          <p className="mt-3">
            Un lotto classificato male? Segnalalo con il codice CIG dalla pagina{" "}
            <Link className="font-semibold text-mirtillo underline underline-offset-2" href="/segnala">
              Segnala un errore
            </Link>
            .
          </p>
        </div>

        <h2 className={H2}>Che cosa non facciamo</h2>
        <div className={CARD}>
          <ul className="list-disc space-y-2 pl-6">
            <li>Non generiamo giudizi sugli amministratori né valutazioni dei comuni.</li>
            <li>Non usiamo modelli per stimare o correggere dati mancanti: un dato che manca resta mancante.</li>
            <li>Non prendiamo decisioni automatizzate che riguardano persone.</li>
            <li>Non addestriamo modelli con le domande di chi usa la chat.</li>
          </ul>
        </div>

        <p className="mt-10 text-base text-grigio">
          I dettagli tecnici, con il codice, sono nel{" "}
          <a className="underline underline-offset-2" href="https://github.com/onciopescini/parimetro/blob/main/docs/chat.md">
            documento sulla chat
          </a>
          . Ultimo aggiornamento: 21 dicembre 2026.
        </p>
      </div>
    </main>
  );
}
