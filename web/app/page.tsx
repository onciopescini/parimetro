import type { Metadata } from "next";
import Link from "next/link";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ricerca from "@/components/home/Ricerca";
import Prova, { type ProvaDati } from "@/components/home/Prova";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: "Parimetro · i bilanci dei comuni italiani",
  description: "In cosa spende il tuo comune, e come si colloca rispetto ai comuni simili. Dati ufficiali, con la fonte accanto a ogni numero.",
};

const H2 = "font-display text-2xl font-semibold leading-tight sm:text-3xl";
const CARD = "rounded-lg border border-[var(--color-bordo)] bg-carta p-5";

// La prova in home: un comune reale, letto a tempo di build dai file pubblicati (il sito resta statico)
function provaReale(): ProvaDati {
  const leggi = <T,>(p: string) => JSON.parse(readFileSync(join(process.cwd(), "public", p), "utf8")) as T;
  const indice = leggi<{ istat: string; name: string; province: string }[]>("dati/indice.json");
  // In produzione c'e' sempre Milano (015146): la prima voce dell'indice serve
  // solo alle fixture di sviluppo, per cui la build in CI non resta senza prova.
  const voce = indice.find((v) => v.istat === "015146") ?? indice[0];
  const d = leggi<{ history: { year: number; expenditure_pc: number; autonomia: number | null }[]; peers: Record<string, { expenditure_pc: number | null }> }>(
    `dati/comune/${voce.istat}.json`,
  );
  const riga = d.history.find((r) => r.year === 2024)!;
  return {
    nome: voce.name,
    provincia: voce.province,
    anno: 2024,
    spesa: Math.round(riga.expenditure_pc),
    mediana: Math.round(d.peers["2024"].expenditure_pc!),
    autonomia: riga.autonomia,
    istat: voce.istat,
  };
}

// Dati strutturati per motori di ricerca e assistenti: chi pubblica e che cosa (un dataset aperto).
// Testo fisso scritto da noi: l'escape di "<" segue comunque la guida di Next (docs/app/guides/json-ld.md).
const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://parimetro.it/#sito",
      url: "https://parimetro.it/",
      name: "Parimetro",
      inLanguage: "it",
      description: "Entrate e spese dei comuni italiani, confrontate con gli enti simili.",
    },
    {
      "@type": "Dataset",
      "@id": "https://parimetro.it/#dati",
      name: "Parimetro: entrate e spese di cassa dei comuni italiani",
      description:
        "Incassi e pagamenti di circa 7.900 comuni italiani dal 2020 al 2024 (SIOPE), per abitante e per area di spesa, con il confronto fra comuni simili, reddito IRPEF, PNRR, fondi di coesione e appalti ANAC.",
      url: "https://parimetro.it/",
      license: "https://creativecommons.org/licenses/by-sa/4.0/",
      isAccessibleForFree: true,
      inLanguage: "it",
      temporalCoverage: "2020/2024",
      spatialCoverage: { "@type": "Country", name: "Italia" },
      keywords: ["bilanci comunali", "finanza locale", "SIOPE", "comuni italiani", "spesa pubblica"],
      isBasedOn: [
        "https://www.siope.it/",
        "https://openbdap.rgs.mef.gov.it/",
        "https://www.istat.it/",
        "https://www1.finanze.gov.it/finanze/analisi_stat/",
        "https://italiadomani.gov.it/",
        "https://opencoesione.gov.it/",
        "https://dati.anticorruzione.it/",
      ],
      distribution: [
        { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: "https://parimetro.it/dati/indice.json" },
      ],
      creator: { "@type": "Organization", name: "Parimetro", url: "https://parimetro.it/" },
      measurementTechnique: "Dati di cassa SIOPE; metodo del percentile versione 2.0.1 (https://parimetro.it/metodo)",
    },
  ],
};

export default function Home() {
  const prova = provaReale();
  const pub = (f: string) => JSON.parse(readFileSync(join(process.cwd(), "public", "dati", f), "utf8"));
  const nComuni = (pub("indice.json") as unknown[]).length;
  const anni = pub("anni.json") as number[];
  return (
    <main className="min-h-dvh bg-crema px-4 pb-16 font-testo text-base leading-relaxed text-inchiostro sm:px-6">
      <div className="mx-auto max-w-4xl">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
        {/* Intestazione */}
        <header className="flex flex-wrap items-center justify-between gap-x-6 border-b border-[var(--color-bordo)] py-4">
          <p className="flex items-center gap-2" aria-label="Parimetro">
            <span className="h-3 w-9 rounded-sm bg-mirtillo" aria-hidden="true" />
            <span className="font-display text-xl font-bold tracking-tight">Parimetro</span>
            <span className="hidden text-sm text-grigio sm:inline">· finanza dei comuni italiani</span>
          </p>
          <nav aria-label="Principale" className="flex flex-wrap items-center gap-x-5 text-base font-semibold">
            <Link href="/comuni" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Comuni</Link>
            <Link href="/mappa" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Mappa e classifiche</Link>
            <Link href="/confronta" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Confronta</Link>
            <Link href="/tabella" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Tabella</Link>
            <Link href="/territori" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Regioni</Link>
            <Link href="/note" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Note</Link>
            <Link href="/metodo" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Metodo</Link>
            <Link href="/stampa" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Stampa</Link>
            <Link href="/enti" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Per enti</Link>
          </nav>
        </header>

        {/* Ricerca: il primo gesto di chi arriva e' cercare il proprio ente */}
        <section className="pt-12 sm:pt-16">
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">Entrate e spese dei comuni italiani, confrontate con gli enti simili</h1>
          <p className="mt-4 max-w-3xl text-lg text-grigio">
            Dati di cassa SIOPE, redditi IRPEF, progetti PNRR e di coesione, appalti ANAC: per ogni comune, con la fonte accanto a ogni numero e il
            confronto con i comuni della stessa fascia di popolazione. Parimetro non esprime giudizi sulle amministrazioni.
          </p>
          <div className="mt-8 rounded-lg border border-[var(--color-bordo)] bg-carta p-5 sm:p-6">
            <Ricerca nComuni={nComuni} anni={`${anni[0]}–${anni[anni.length - 1]}`} />
          </div>
        </section>

        {/* Tre accessi */}
        <section className="mt-12" aria-labelledby="strumenti">
          <h2 id="strumenti" className="sr-only">Strumenti</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <li className={CARD}>
              <h3 className="text-lg font-semibold">Scheda del comune</h3>
              <p className="mt-1 text-base text-grigio">Indicatori, spesa per area, serie storica, investimenti e appalti, in testo e tabelle.</p>
              <Link href="/comuni" className="mt-3 inline-flex min-h-11 items-center font-semibold text-mirtillo underline underline-offset-2">Elenco per regione</Link>
            </li>
            <li className={CARD}>
              <h3 className="text-lg font-semibold">Mappa e classifiche</h3>
              <p className="mt-1 text-base text-grigio">Tutti i comuni su una mappa, con classifiche per indicatore, regione e fascia di popolazione.</p>
              <Link href="/mappa" className="mt-3 inline-flex min-h-11 items-center font-semibold text-mirtillo underline underline-offset-2">Apri la mappa</Link>
            </li>
            <li className={CARD}>
              <h3 className="text-lg font-semibold">Confronto libero</h3>
              <p className="mt-1 text-base text-grigio">Fino a 10 comuni a scelta, sullo stesso anno, in una tabella da scaricare in CSV.</p>
              <Link href="/confronta" className="mt-3 inline-flex min-h-11 items-center font-semibold text-mirtillo underline underline-offset-2">Confronta</Link>
            </li>
            <li className={CARD}>
              <h3 className="text-lg font-semibold">Interroga i dati</h3>
              <p className="mt-1 text-base text-grigio">
                Domande in linguaggio naturale. I numeri li calcola il codice dai dati pubblicati; il testo passa da fornitori esterni (
                <Link href="/privacy" className="underline underline-offset-2">privacy</Link>).
              </p>
              <Link href="/mappa" className="mt-3 inline-flex min-h-11 items-center font-semibold text-mirtillo underline underline-offset-2">Dalla mappa</Link>
            </li>
          </ul>
        </section>

        {/* Un esempio reale */}
        <section className="mt-14" aria-labelledby="prova">
          <h2 id="prova" className={H2}>Come si legge un confronto</h2>
          <div className="mt-5">
            <Prova dati={prova} />
          </div>
        </section>

        {/* Avvertenze di metodo */}
        <section className="mt-14 border-l-4 border-mirtillo bg-carta p-5 sm:p-6" aria-labelledby="avvertenze">
          <h2 id="avvertenze" className={H2}>Avvertenze di metodo</h2>
          <ul className="mt-4 list-disc space-y-3 pl-5">
            <li>
              <strong>Sono dati di cassa</strong> (incassi e pagamenti SIOPE), non accertamenti e impegni del rendiconto. Un esercizio può discostarsi dalla
              competenza.
            </li>
            <li>
              <strong>Il percentile è una posizione, non un giudizio.</strong> Indica dove si colloca il comune fra quelli della stessa fascia di popolazione,
              su autonomia finanziaria e saldo di gestione.
            </li>
            <li>
              <strong>Il dato mancante resta mancante.</strong> Non viene trattato come zero né stimato.
            </li>
          </ul>
          <Link href="/metodo" className="mt-4 inline-flex min-h-11 items-center font-semibold text-mirtillo underline underline-offset-2">Metodo completo</Link>
        </section>

        {/* Fonti */}
        <section className="mt-14" aria-labelledby="fonti">
          <h2 id="fonti" className={H2}>Fonti</h2>
          <table className="mt-5 w-full border-collapse text-left text-base">
            <thead>
              <tr className="border-b border-grigio/40 text-sm text-grigio">
                <th scope="col" className="py-2 pr-4 font-semibold">Fonte</th>
                <th scope="col" className="py-2 font-semibold">Contenuto</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["SIOPE", "Incassi e pagamenti dei comuni (cassa)"],
                ["ISTAT", "Confini, popolazione e codici dei comuni"],
                ["MEF · Dipartimento delle Finanze", "Redditi IRPEF dichiarati dai residenti"],
                ["Italia Domani · OpenCoesione", "Progetti PNRR e delle politiche di coesione"],
                ["ANAC", "Lotti di gara (CIG) banditi dai comuni, licenza CC BY-SA 4.0"],
              ].map(([nome, descrizione]) => (
                <tr key={nome} className="border-b border-[var(--color-bordo)]">
                  <th scope="row" className="py-2 pr-4 font-semibold">{nome}</th>
                  <td className="py-2">{descrizione}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <footer className="mt-16 border-t border-[var(--color-bordo)] pt-6 text-sm text-grigio">
          <p>
            Per la divulgazione: <Link className="underline underline-offset-2" href="/scoperte">Scoperte dai bilanci</Link> ·{" "}
            <Link className="underline underline-offset-2" href="/gioco">Quiz sulla spesa</Link>
          </p>
          <p className="mt-2">
            Codice pubblicato con licenza MIT · dati pubblicati con licenza CC BY-SA 4.0 ·{" "}
            <a className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2" href="https://github.com/onciopescini/parimetro">GitHub</a> ·{" "}
            <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2" href="/privacy">Privacy</Link> ·{" "}
            <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2" href="/rettifiche">Correzioni</Link> ·{" "}
            <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2" href="/ai">Uso dell&apos;AI</Link> ·{" "}
            <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2" href="/accessibilita">Accessibilità</Link>
          </p>
        </footer>
      </div>
    </main>
  );
}
