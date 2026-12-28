import type { Metadata } from "next";
import Link from "next/link";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";

export const metadata: Metadata = {
  alternates: { canonical: "/enti" },
  title: "Per enti e revisori · Parimetro",
  description:
    "Come uffici ragioneria, revisori dei conti, consiglieri e uffici studi possono usare Parimetro: confronto con comuni simili, dati scaricabili, metodo pubblico, correzioni.",
};

const H2 = "mt-12 font-display text-2xl font-semibold";

export default function Enti() {
  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Testata />
        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight">Per enti e revisori</h1>
        <p className="mt-4 text-xl">
          Parimetro mette i conti di cassa di quasi 8.000 comuni nello stesso formato, così si può vedere dove si colloca un ente rispetto a quelli
          simili. Questa pagina dice a chi lavora nei comuni, e a chi li controlla, cosa può farci, e cosa no.
        </p>

        <h2 className={H2}>A cosa può servire</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            <strong>Ufficio ragioneria e giunta</strong>: un confronto rapido con i comuni della stessa fascia di popolazione e dello stesso regime regionale,
            per area di spesa, prima di una relazione o di una variazione di bilancio.
          </li>
          <li>
            <strong>Revisori dei conti</strong>: un controllo di ragionevolezza esterno. Un comune molto lontano dai simili su un&apos;area non è un errore,
            ma è una domanda da fare.
          </li>
          <li>
            <strong>Consiglieri comunali</strong>, di maggioranza e di opposizione: gli stessi numeri per tutti, con la fonte, da portare in aula.
          </li>
          <li>
            <strong>Uffici studi</strong> di regioni, ANCI, università: dati per comune già puliti, con il metodo pubblico e il codice aperto.
          </li>
        </ul>

        <h2 className={H2}>Gli strumenti</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            la <a href="/comune/campobasso-070006" className="underline underline-offset-2">scheda di ogni comune</a>: indicatori, confronto con i simili, spesa per area,
            reddito dei residenti, opere e appalti, con CSV, stampa in PDF e testo per la citazione;
          </li>
          <li>il <Link href="/confronta" className="underline underline-offset-2">confronto libero</Link> fino a 10 comuni scelti da voi, con CSV;</li>
          <li>
            la <Link href="/tabella" className="underline underline-offset-2">tabella di tutti i comuni</Link> e le pagine per{" "}
            <Link href="/territori" className="underline underline-offset-2">regione e provincia</Link>;
          </li>
          <li>
            i <a href="https://github.com/onciopescini/parimetro" className="underline underline-offset-2">dati e il codice</a>, con licenza aperta, e un server MCP in sola lettura
            per interrogarli con un assistente (vedi la <Link href="/stampa" className="underline underline-offset-2">pagina per la stampa</Link>).
          </li>
        </ul>

        <h2 className={H2}>Cosa non è</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            <strong>Non è il rendiconto.</strong> I dati sono di cassa (SIOPE: incassi e pagamenti dell&apos;anno), non di competenza: niente impegni,
            accertamenti, residui, fondo pluriennale vincolato, risultato di amministrazione. Per quelli il riferimento resta la BDAP.
          </li>
          <li>
            <strong>Non è un giudizio.</strong> Il percentile dice dove si colloca un comune nel suo gruppo su autonomia finanziaria e saldo di gestione;
            non è un voto, non misura la qualità dei servizi e non tiene conto di tutto ciò che un ente sa di sé.
          </li>
          <li>
            <strong>Non è ufficiale.</strong> Parimetro è un progetto indipendente: rielabora dati pubblici con un metodo dichiarato, ma non sostituisce le
            fonti né i controlli previsti dalla legge.
          </li>
        </ul>

        <h2 className={H2}>Se un numero del vostro ente non torna</h2>
        <p className="mt-3">
          Può succedere: un incasso non trasmesso dal tesoriere, una codifica SIOPE diversa dal solito, un errore nostro. Scriveteci dal{" "}
          <Link href="/segnala" className="underline underline-offset-2">modulo di segnalazione</Link> indicando comune, anno e voce, e se potete il dato del
          vostro rendiconto. Verifichiamo sulla fonte; se l&apos;errore è nostro lo correggiamo e lo annotiamo nel{" "}
          <Link href="/rettifiche" className="underline underline-offset-2">registro pubblico delle correzioni</Link>. Se il dato è quello trasmesso, lo
          spieghiamo sulla scheda invece di cambiarlo.
        </p>

        <h2 className={H2}>Metodo, accessibilità, citazioni</h2>
        <p className="mt-3">
          Il <Link href="/metodo" className="underline underline-offset-2">metodo</Link> è pubblico e ha un numero di versione: quando cambia, lo scriviamo. Il
          sito è verificato sulle linee guida WCAG 2.1 AA (<Link href="/accessibilita" className="underline underline-offset-2">dichiarazione di accessibilità</Link>).
          Ogni scheda riporta il testo per citarla in una delibera, una relazione o una tesi.
        </p>

        <h2 className={H2}>Parlare con noi</h2>
        <p className="mt-3">
          Se state valutando Parimetro per il vostro ufficio, o volete un confronto che il sito non fa ancora, scrivete a{" "}
          <a href="mailto:alfonso@pescini.org" className="underline underline-offset-2">alfonso@pescini.org</a>. Ci interessa sapere cosa vi serve davvero.
        </p>
        <PiePagina />
      </div>
    </main>
  );
}
