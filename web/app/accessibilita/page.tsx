import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: { canonical: "/accessibilita" },
  title: "Dichiarazione di accessibilità · Parimetro",
  description:
    "Quanto Parimetro è accessibile secondo le WCAG 2.1 livello AA, cosa abbiamo verificato, cosa non è ancora accessibile e come segnalarlo.",
};

const H2 = "mt-10 font-display text-2xl font-semibold";
// Data dell'ultima verifica: aggiornarla quando si rifà il controllo descritto in docs/accessibilita.md
const VERIFICA = "21 dicembre 2026";

export default function Accessibilita() {
  return (
    <main className="min-h-dvh bg-crema px-5 py-10 font-testo text-lg leading-relaxed text-inchiostro">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="flex min-h-11 items-center gap-2" aria-label="Parimetro, torna alla home">
          <span className="h-3.5 w-12 rounded-full bg-mirtillo" aria-hidden="true" />
          <span className="h-3.5 w-7 rounded-full bg-limone" aria-hidden="true" />
          <span className="ml-1 font-display text-xl font-bold">Parimetro</span>
        </Link>
        <h1 className="mt-6 font-display text-4xl font-semibold leading-tight">Dichiarazione di accessibilità</h1>
        <p className="mt-4">
          Parimetro vuole essere usabile da tutti, anche da chi naviga con la tastiera, con un lettore di schermo o con l&apos;ingrandimento. Il riferimento è
          lo standard <strong>WCAG 2.1 livello AA</strong>, lo stesso richiesto ai siti della pubblica amministrazione (Linee guida AgID).
        </p>
        <p className="mt-3">
          Parimetro è un progetto indipendente, non un ente pubblico: non è tenuto per legge a questa dichiarazione. La pubblichiamo lo stesso, con la stessa
          struttura, perché chi lavora negli enti deve poter sapere se lo strumento è adatto.
        </p>

        <h2 className={H2}>Stato di conformità</h2>
        <p className="mt-3">
          <strong>Parzialmente conforme.</strong> Le pagine di testo e gli strumenti di consultazione rispettano i requisiti che abbiamo verificato; la mappa 3D,
          per sua natura, non può essere usata senza vedere lo schermo, e per questo ha delle alternative complete (vedi sotto).
        </p>

        <h2 className={H2}>Come l&apos;abbiamo verificato</h2>
        <p className="mt-3">Ultima verifica: {VERIFICA}, fatta da noi (autovalutazione), non da un ente esterno.</p>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>
            controllo automatico con <strong>axe-core</strong> (regole WCAG 2.1 A e AA, contrasto dei colori compreso) su home, scheda del comune, tabella,
            confronto, metodo, segnalazioni, stampa, privacy e sulla mappa con il pannello del comune aperto: nessuna violazione;
          </li>
          <li>lo stesso controllo, senza il contrasto, gira a ogni modifica del codice nei test automatici;</li>
          <li>prova manuale con la sola tastiera del pannello del comune: apertura, schede, chiusura.</li>
        </ul>
        <p className="mt-3">
          Un controllo automatico trova circa un terzo dei problemi possibili. Non abbiamo ancora fatto una prova completa con lettori di schermo (NVDA, VoiceOver)
          né con persone che li usano ogni giorno: è il prossimo passo.
        </p>

        <h2 className={H2}>Cosa non è accessibile, e le alternative</h2>
        <ul className="mt-2 list-disc space-y-2 pl-6">
          <li>
            <strong>La mappa 3D.</strong> Altezza e colore delle colonne non si possono percepire senza vista e la mappa non si comanda con la tastiera. Gli stessi
            dati sono nella <Link href="/tabella" className="underline underline-offset-2">tabella di tutti i comuni</Link> (ordinabile, filtrabile, con CSV) e
            nella <Link href="/comuni" className="underline underline-offset-2">scheda di testo di ogni comune</Link>. Dalla mappa si arriva alla tabella con il
            pulsante «Vista a tabella».
          </li>
          <li>
            <strong>I grafici.</strong> Nel pannello del comune ogni grafico ha accanto una tabella con gli stessi numeri; la scheda del comune riporta i valori in
            testo.
          </li>
          <li>
            <strong>Le immagini da condividere</strong> (card) sono figure: il loro contenuto è anche nel testo della scheda da cui si generano.
          </li>
          <li>
            <strong>La chat</strong> risponde in testo; non è ancora stata provata con i lettori di schermo.
          </li>
        </ul>

        <h2 className={H2}>Cosa abbiamo curato</h2>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>il pannello del comune è una finestra di dialogo: il focus va sul nome del comune, Esc lo chiude, le schede si scorrono con le frecce;</li>
          <li>il movimento si riduce se lo chiedi al sistema operativo («riduci movimento»);</li>
          <li>i colori non portano mai da soli un&apos;informazione: livelli e posizioni sono detti anche a parole;</li>
          <li>i dati mancanti sono scritti come tali («n.d.», «—»), mai come zero;</li>
          <li>aree cliccabili di almeno 44 pixel, lingua della pagina dichiarata, testo ingrandibile senza perdere contenuto.</li>
        </ul>

        <h2 className={H2}>Segnala un problema</h2>
        <p className="mt-3">
          Se qualcosa non funziona con il tuo modo di navigare, scrivici dal{" "}
          <Link href="/segnala" className="underline underline-offset-2">modulo di segnalazione</Link>: indica la pagina, cosa non riesci a fare e, se vuoi,
          con quale strumento (browser, lettore di schermo). Rispondiamo entro 30 giorni e, se la segnalazione è fondata, la correzione finisce nel{" "}
          <Link href="/rettifiche" className="underline underline-offset-2">registro delle correzioni</Link>.
        </p>
        <p className="mt-3 text-base text-grigio">
          Se la risposta non ti soddisfa, per i siti pubblici esiste la procedura di attuazione presso AgID; Parimetro, non essendo un ente pubblico, non vi è
          soggetto, ma terremo conto di ogni indicazione.
        </p>
      </div>
    </main>
  );
}
