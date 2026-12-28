import type { Metadata } from "next";
import Link from "next/link";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ricerca from "@/components/home/Ricerca";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";
import Prova, { type ProvaDati } from "@/components/home/Prova";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: "Parimetro · i bilanci dei comuni italiani",
  description: "In cosa spende il tuo comune, e come si colloca rispetto ai comuni simili. Dati ufficiali, con la fonte accanto a ogni numero.",
};

const H2 = "font-display text-2xl font-semibold leading-tight sm:text-3xl";
const CARD = "flex flex-col border-t-2 border-inchiostro pt-4";

// La prova in home: un comune reale, letto a tempo di build dai file pubblicati (il sito resta statico)
function provaReale(): ProvaDati {
  const leggi = <T,>(p: string) => JSON.parse(readFileSync(join(process.cwd(), "public", p), "utf8")) as T;
  const indice = leggi<{ istat: string; name: string; region: string; population: number }[]>("dati/indice.json");
  // In produzione c'e' sempre Campobasso (070006), che sta in una fascia con piu' di 400 comuni: la prima voce
  // dell'indice serve solo alle fixture di sviluppo, per cui la build in CI non resta senza prova.
  const voce = indice.find((v) => v.istat === "070006") ?? indice[0];
  const d = leggi<{
    sagoma?: string | null;
    history: { year: number; expenditure_pc: number; autonomia: number | null }[];
    peers: Record<string, { n: number; expenditure_pc: number | null; pct_expenditure: number | null }>;
  }>(`dati/comune/${voce.istat}.json`);
  const riga = d.history.find((r) => r.year === 2024)!;
  const simili = d.peers["2024"];
  return {
    nome: voce.name,
    regione: voce.region,
    abitanti: voce.population,
    anno: 2024,
    spesa: Math.round(riga.expenditure_pc),
    mediana: Math.round(simili.expenditure_pc!),
    posizione: simili.pct_expenditure,
    simili: simili.n,
    autonomia: riga.autonomia,
    sagoma: d.sagoma ?? null,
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
    <main className="min-h-dvh bg-nebbia pb-10 font-testo text-base leading-relaxed text-inchiostro">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      {/* Ricerca: il primo gesto di chi arriva e' cercare il proprio ente */}
      <div className="bg-petrolio px-4 text-white sm:px-6">
        <div className="mx-auto max-w-5xl">
          <Testata suScuro />
          <section className="pb-10 pt-12 sm:pt-16">
            <h1 className="max-w-3xl text-balance font-display text-4xl font-semibold leading-[1.08] sm:text-6xl">Ogni comune, misurato fra i suoi pari</h1>
            <p className="mt-5 max-w-2xl text-lg">
              Entrate, spese, redditi, PNRR e appalti dei comuni italiani, confrontati con gli enti della stessa dimensione. Con la fonte accanto a ogni
              numero e nessun giudizio sulle amministrazioni.
            </p>
            <div className="mt-8 rounded-md bg-carta p-5 text-inchiostro sm:p-6">
              <Ricerca nComuni={nComuni} anni={`${anni[0]}–${anni[anni.length - 1]}`} />
            </div>
          </section>
        </div>
      </div>
      <div className="mx-auto max-w-[calc(64rem+2rem)] px-4 sm:max-w-[calc(64rem+3rem)] sm:px-6">

        {/* Tre accessi */}
        <section className="mt-12" aria-labelledby="strumenti">
          <h2 id="strumenti" className="sr-only">Strumenti</h2>
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            <li className={CARD}>
              <h3 className="text-lg font-semibold">Scheda del comune</h3>
              <p className="mt-1 text-base text-grigio">Indicatori, spesa per area, serie storica, investimenti e appalti, in testo e tabelle.</p>
              <Link href="/comuni" className="mt-auto inline-flex min-h-11 items-center pt-2 font-semibold text-petrolio underline underline-offset-2">Elenco per regione</Link>
            </li>
            <li className={CARD}>
              <h3 className="text-lg font-semibold">Mappa e classifiche</h3>
              <p className="mt-1 text-base text-grigio">Tutti i comuni su una mappa, con classifiche per indicatore, regione e fascia di popolazione.</p>
              <Link href="/mappa" className="mt-auto inline-flex min-h-11 items-center pt-2 font-semibold text-petrolio underline underline-offset-2">Apri la mappa</Link>
            </li>
            <li className={CARD}>
              <h3 className="text-lg font-semibold">Confronto libero</h3>
              <p className="mt-1 text-base text-grigio">Fino a 10 comuni a scelta, sullo stesso anno, in una tabella da scaricare in CSV.</p>
              <Link href="/confronta" className="mt-auto inline-flex min-h-11 items-center pt-2 font-semibold text-petrolio underline underline-offset-2">Confronta</Link>
            </li>
            <li className={CARD}>
              <h3 className="text-lg font-semibold">Interroga i dati</h3>
              <p className="mt-1 text-base text-grigio">
                Domande in linguaggio naturale. I numeri li calcola il codice dai dati pubblicati; il testo passa da fornitori esterni (
                <Link href="/privacy" className="underline underline-offset-2">privacy</Link>).
              </p>
              <Link href="/mappa" className="mt-auto inline-flex min-h-11 items-center pt-2 font-semibold text-petrolio underline underline-offset-2">Dalla mappa</Link>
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
        <section className="mt-14 rounded-md bg-carta p-5 sm:p-8" aria-labelledby="avvertenze">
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
          <Link href="/metodo" className="mt-4 inline-flex min-h-11 items-center font-semibold text-petrolio underline underline-offset-2">Metodo completo</Link>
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
                <tr key={nome} className="border-b border-bordo">
                  <th scope="row" className="py-2 pr-4 font-semibold">{nome}</th>
                  <td className="py-2">{descrizione}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <PiePagina />
      </div>
    </main>
  );
}
