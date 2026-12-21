import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: { canonical: "/rettifiche" },
  title: "Registro delle correzioni · Parimetro",
  description: "Gli errori trovati nei dati e nei calcoli di Parimetro, quando sono stati corretti e che cosa è cambiato.",
};

const H2 = "mt-12 font-display text-3xl font-semibold leading-tight";

// Ogni correzione resta qui per sempre, anche quando il dato giusto e' online da tempo: chi ha citato un numero
// deve poter sapere se e quando e' cambiato. Le piu' recenti in alto. I cambiamenti di metodo hanno anche una
// riga in docs/metodo-versioni.md.
const CORREZIONI: { data: string; cosa: string; prima: string; ora: string; tipo: "dato" | "metodo" | "servizio" }[] = [
  {
    data: "21 dicembre 2026",
    tipo: "metodo",
    cosa: "Percentile: comuni a pari merito esatto ricevevano punteggi diversi.",
    prima:
      "La media dei due percentili era calcolata in virgola mobile: due comuni con la stessa media esatta potevano risultare diversi nell'ultima cifra decimale, e quindi avere percentili diversi. Anche l'arrotondamento finale dipendeva dalla virgola mobile. Riguardava 625 punteggi su 39.470 (125 nel 2024), quasi sempre di un punto; nei gruppi con pochi comuni fino a 15 punti (Torino 2024: 56 invece di 44).",
    ora: "Metodo 2.0.1: stesso metodo, calcolato in aritmetica esatta; i pari merito hanno lo stesso percentile. L'errore è stato trovato confrontando il database con una specifica scritta in Lean 4 (verifica formale); ora i due coincidono su tutte le 39.478 righe.",
  },
  {
    data: "21 dicembre 2026",
    tipo: "metodo",
    cosa: "Percentile: i comuni delle regioni a statuto speciale e delle province autonome erano penalizzati.",
    prima:
      "Il percentile confrontava tutti i comuni d'Italia della stessa fascia di popolazione. Dove la Regione o la Provincia autonoma finanzia i comuni, la loro autonomia finanziaria è bassa per legge: la media 2024 era 24 in Sardegna e in Valle d'Aosta, 28 in Sicilia, 29 in Friuli-Venezia Giulia, 32 in Trentino-Alto Adige. Inoltre un comune con una sola delle due componenti riceveva un percentile pieno.",
    ora: "Metodo 2.0: il confronto è fra comuni della stessa fascia e dello stesso regime regionale, e servono entrambe le componenti. Un solo comune (2024) resta senza percentile.",
  },
  {
    data: "3 dicembre 2026",
    tipo: "dato",
    cosa: "Media nazionale per abitante calcolata male.",
    prima: "Era la media dei valori per abitante dei singoli comuni: un paese di 300 abitanti pesava quanto Roma. Spesa 2024: 2.115 € per abitante.",
    ora: "È il totale nazionale diviso per la popolazione: 1.474 € per abitante nel 2024.",
  },
  {
    data: "3 dicembre 2026",
    tipo: "dato",
    cosa: "Entrate e spese dell'ultimo anno lette fino a mesi diversi.",
    prima: "Per alcuni comuni gli incassi e i pagamenti dell'anno in corso di aggiornamento arrivavano a mesi diversi della banca dati SIOPE, e il saldo ne risultava falsato.",
    ora: "Entrate e spese di un comune si fermano allo stesso mese, il più recente disponibile per entrambe.",
  },
  {
    data: "20 novembre 2026",
    tipo: "dato",
    cosa: "Percentile non aggiornato dopo un nuovo caricamento dei dati.",
    prima: "Se un nuovo caricamento portava a «non disponibili» le entrate di un comune, il comune conservava il percentile calcolato prima.",
    ora: "Chi non ha più i dati per il calcolo perde il percentile.",
  },
  {
    data: "20 novembre 2026",
    tipo: "servizio",
    cosa: "Il sito ha mostrato per errore dati di prova.",
    prima: "Una procedura automatica di controllo del codice pubblicava anche il sito, costruito con 7 comuni inventati usati per i test: in alcuni momenti è comparso al posto di quello vero.",
    ora: "La procedura automatica non pubblica più nulla; il sito si pubblica solo a mano, dopo i controlli sui dati veri.",
  },
];

const ETICHETTA = { dato: "Dato", metodo: "Metodo", servizio: "Servizio" } as const;

export default function Rettifiche() {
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
            <Link href="/segnala" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Segnala</Link>
          </nav>
        </header>

        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight sm:text-5xl">Registro delle correzioni</h1>
        <p className="mt-4 text-xl leading-relaxed">
          Qui annotiamo ogni errore trovato nei dati o nei calcoli, quando l&apos;abbiamo corretto e che cosa è cambiato. Le correzioni restano qui
          anche dopo: chi ha citato un numero di Parimetro deve poter sapere se e quando è cambiato.
        </p>
        <p className="mt-3">
          Rispondiamo alle segnalazioni entro 7 giorni. Gli errori nelle fonti (SIOPE, ISTAT, ANAC…) li segnaliamo a chi le pubblica e li indichiamo
          nella scheda del comune.
        </p>

        <h2 className={H2}>Correzioni</h2>
        <ol className="mt-4 space-y-4">
          {CORREZIONI.map((c) => (
            <li key={c.data + c.cosa} className="rounded-lg border border-[var(--color-bordo)] bg-carta p-5">
              <p className="text-sm text-grigio">
                <time>{c.data}</time> · {ETICHETTA[c.tipo]}
              </p>
              <h3 className="mt-1 text-xl font-semibold leading-snug">{c.cosa}</h3>
              <dl className="mt-3 space-y-2 text-base">
                <div>
                  <dt className="inline font-semibold">Prima: </dt>
                  <dd className="inline">{c.prima}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Ora: </dt>
                  <dd className="inline">{c.ora}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>

        <p className="mt-10">
          Hai trovato un numero che non torna?{" "}
          <Link className="font-semibold text-mirtillo underline underline-offset-2" href="/segnala">
            Segnalalo
          </Link>
          . I cambiamenti di metodo sono descritti anche nel{" "}
          <a
            className="font-semibold text-mirtillo underline underline-offset-2"
            href="https://github.com/onciopescini/parimetro/blob/main/docs/metodo-versioni.md"
          >
            registro delle versioni del metodo
          </a>
          .
        </p>
      </div>
    </main>
  );
}
