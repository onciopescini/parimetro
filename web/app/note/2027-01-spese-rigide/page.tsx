import type { Metadata } from "next";
import Link from "next/link";
import PiePagina from "@/components/pagina/PiePagina";
import Testata from "@/components/pagina/Testata";
import GraficoBarre from "@/components/pagina/GraficoBarre";
import { num } from "@/components/drawer/formato";
import { tabella } from "@/lib/dati-build";
import { slug } from "@/lib/dati";
import { FASCE } from "@/lib/chat/fasce";
import { fasciaDi } from "@/lib/tabella";
import { notaDa, parametriPer, persistenzaRigide, SOGLIA_DEBITO, SOGLIA_RIGIDE, type RigaParametri } from "@/lib/note";

const NOTA = notaDa("2027-01-spese-rigide")!;
const URL = `https://parimetro.it/note/${NOTA.slug}`;
const ANNO = 2024;
const ANNI = [2020, 2021, 2022, 2023, ANNO];

export const metadata: Metadata = {
  title: `${NOTA.titolo} · Parimetro`,
  description: NOTA.sommario,
  alternates: { canonical: `/note/${NOTA.slug}` },
  openGraph: { type: "article", publishedTime: NOTA.data, title: NOTA.titolo, description: NOTA.sommario },
  ...(NOTA.bozza ? { robots: { index: false, follow: false } } : {}),
};

const dec = (v: number) => new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(v);
const pct = (v: number) => `${dec(v)}%`;
const quota = (r: RigaParametri) => (100 * r.oltreRigide) / r.comuni;
const giorno = (iso: string) => new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });

function Tabella({ righe, didascalia, intestazione }: { righe: RigaParametri[]; didascalia: string; intestazione: string }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-bordo bg-carta">
      <table className="w-full text-base tabular-nums">
        <caption className="sr-only">{didascalia}</caption>
        <thead>
          <tr className="border-b border-bordo text-sm uppercase tracking-wide text-grigio">
            <th scope="col" className="px-3 py-2 text-left">{intestazione}</th>
            <th scope="col" className="px-3 py-2 text-right">Comuni</th>
            <th scope="col" className="px-3 py-2 text-right">Spese rigide, mediana</th>
            <th scope="col" className="px-3 py-2 text-right">Oltre {SOGLIA_RIGIDE}%</th>
            <th scope="col" className="px-3 py-2 text-right">Debito, mediana</th>
            <th scope="col" className="px-3 py-2 text-right">Oltre {SOGLIA_DEBITO}%</th>
          </tr>
        </thead>
        <tbody>
          {righe.map((r) => (
            <tr key={r.gruppo} className={`border-b border-bordo last:border-0 ${r.gruppo === "Italia" ? "font-semibold" : ""}`}>
              <th scope="row" className="px-3 py-2 text-left">{r.gruppo}</th>
              <td className="px-3 py-2 text-right">{num(r.comuni)}</td>
              <td className="px-3 py-2 text-right">{pct(r.medianaRigide)}</td>
              <td className="px-3 py-2 text-right">{num(r.oltreRigide)}</td>
              <td className="px-3 py-2 text-right">{pct(r.medianaDebito)}</td>
              <td className="px-3 py-2 text-right">{num(r.oltreDebito)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Nota() {
  const t = tabella(ANNO);
  const [italia] = parametriPer(t, () => "Italia");
  const perFascia = parametriPer(t, (r) => fasciaDi(r.population)).sort((a, b) => FASCE.indexOf(a.gruppo as never) - FASCE.indexOf(b.gruppo as never));
  const perRegione = parametriPer(t, (r) => r.region).sort((a, b) => quota(b) - quota(a) || a.gruppo.localeCompare(b.gruppo));
  const piccoli = perFascia.filter((f) => f.gruppo === FASCE[0] || f.gruppo === FASCE[1]);
  const oltrePiccoli = piccoli.reduce((s, f) => s + f.oltreRigide, 0);
  const vicini = t.filter((r) => r.spese_rigide != null && Math.abs(r.spese_rigide - SOGLIA_RIGIDE) <= 5).length;
  const pocoOltre = t.filter((r) => r.spese_rigide != null && r.spese_rigide > SOGLIA_RIGIDE && r.spese_rigide <= SOGLIA_RIGIDE + 5).length;
  const durata = persistenzaRigide(ANNI.map(tabella));
  const minimo = durata.perAnno.slice(0, -1).every((n) => n > italia.oltreRigide);
  const senzaStima = t.length - italia.comuni;
  const prima = perRegione[0];
  const grandiOltre = perFascia.filter((f) => f.gruppo === FASCE[4] || f.gruppo === FASCE[5]).reduce((s, f) => s + f.oltreRigide, 0);

  return (
    <main className="min-h-dvh bg-nebbia px-4 pb-16 font-testo text-lg leading-relaxed text-inchiostro sm:px-6">
      <article className="mx-auto max-w-3xl">
        <Testata />
        {NOTA.bozza && (
          <p role="note" className="mt-6 rounded-md border border-segnale bg-segnale/15 px-4 py-2 text-base">
            Bozza non pubblicata: non compare fra le note e i motori di ricerca non la indicizzano.
          </p>
        )}
        <p className="mt-10 text-base text-grigio">
          <Link href="/note" className="underline underline-offset-2">Note</Link> · <time dateTime={NOTA.data}>{giorno(NOTA.data)}</time>
        </p>
        <h1 className="mt-2 font-display text-4xl font-semibold leading-tight">{NOTA.titolo}</h1>
        <p className="mt-4 text-xl">{NOTA.sommario}</p>

        <h2 className="mt-10 font-display text-2xl font-semibold">Cosa misurano</h2>
        <p className="mt-3">
          Il decreto del 28 dicembre 2018 fissa otto parametri per riconoscere i comuni in condizione strutturalmente deficitaria. Due si possono stimare dagli
          incassi e dai pagamenti SIOPE:
        </p>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            <strong>spese rigide</strong>: personale, interessi e rimborsi dei prestiti in rapporto alle entrate correnti. La soglia è {SOGLIA_RIGIDE}%;
          </li>
          <li>
            <strong>servizio del debito</strong>: interessi e rimborsi dei prestiti in rapporto alle entrate correnti. La soglia è {SOGLIA_DEBITO}%.
          </li>
        </ul>

        <h2 className="mt-10 font-display text-2xl font-semibold">Cosa dicono i numeri</h2>
        <p className="mt-3">
          Nel {ANNO}, sui {num(italia.comuni)} comuni con la stima, la mediana delle spese rigide è <strong>{pct(italia.medianaRigide)}</strong> e quella del
          servizio del debito <strong>{pct(italia.medianaDebito)}</strong>: per un comune tipico, poco più di un quarto delle entrate correnti va a stipendi e
          debito.
        </p>
        <p className="mt-3">
          Oltre la soglia delle spese rigide ci sono <strong>{num(italia.oltreRigide)} comuni</strong>, oltre quella del debito {num(italia.oltreDebito)}, oltre
          entrambe {num(italia.entrambe)}. Dei {num(italia.oltreRigide)}, <strong>{num(oltrePiccoli)}</strong> hanno meno di 5.000 abitanti.
          {grandiOltre === 0 && " Nessun comune sopra i 60.000 abitanti supera la soglia delle spese rigide."}
        </p>
        <p className="mt-3">
          Di questi {num(italia.oltreRigide)}, {num(pocoOltre)} superano la soglia di non più di 5 punti. La stima di cassa può scostarsi
          altrettanto dal valore ufficiale, e a volte di più: per loro il superamento è incerto.
        </p>
        <p className="mt-3">
          Per alcuni non è un caso isolato: {num(durata.anchePrima)} erano oltre la soglia anche nel {ANNO - 1} e <strong>{num(durata.sempre)}</strong> lo sono in
          tutti e cinque gli anni dal {ANNI[0]}. Per {num(durata.soloUltimo)}, invece, il {ANNO} è l&apos;unico anno. Nel complesso i comuni oltre la soglia erano{" "}
          {ANNI.slice(0, -1).map((a, i) => `${num(durata.perAnno[i])} nel ${a}`).join(", ")}
          {minimo && `: i ${num(italia.oltreRigide)} del ${ANNO} sono il numero più basso dei cinque anni`}.
        </p>
        <p className="mt-3">
          La regione con la quota più alta di comuni oltre la soglia è{" "}
          <Link href={`/regione/${slug(prima.gruppo)}`} className="underline underline-offset-2">{prima.gruppo}</Link>: {num(prima.oltreRigide)} su{" "}
          {num(prima.comuni)} ({pct(quota(prima))}).
        </p>

        <GraficoBarre
          barre={perFascia.map((f) => ({ etichetta: f.gruppo, valore: quota(f) }))}
          riferimento={{ etichetta: "Italia", valore: quota(italia) }}
          formato={pct}
          titolo={`Quota di comuni con spese rigide oltre il ${SOGLIA_RIGIDE}% delle entrate correnti, stima di cassa ${ANNO}, per fascia di abitanti. La linea tratteggiata è il dato nazionale.`}
        />

        <h2 className="mt-10 font-display text-2xl font-semibold">Come leggerli, e cosa non dicono</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6">
          <li>
            È una <strong>stima di cassa</strong>, non il parametro ufficiale, che si calcola sul rendiconto (competenza). Nei due capoluoghi in cui li abbiamo
            confrontati, Palermo e Reggio Emilia, la stima di cassa è più alta del valore ufficiale: di oltre 6 punti a Palermo, di meno di uno a Reggio
            Emilia. Sono solo due casi, e l&apos;anno a cui si riferiscono le tabelle pubblicate dai due comuni non è certo.
            Perché i due numeri differiscono è spiegato nel <Link href="/metodo" className="underline underline-offset-2">metodo</Link>.
          </li>
          <li>
            Superare una soglia <strong>non vuol dire essere deficitari</strong>: per il decreto servono almeno quattro parametri su otto, e gli altri sei non
            si possono stimare dalla cassa.
          </li>
          <li>
            {num(vicini)} comuni sono entro 5 punti dalla soglia delle spese rigide, sopra o sotto: per loro la stima non basta a dire da che parte stanno.
          </li>
          <li>
            Nei comuni piccoli basta poco per spostare il rapporto: un mutuo estinto in anticipo o un anno di entrate basse possono alzare la quota per un solo anno.
          </li>
          <li>
            {num(senzaStima)} comuni non hanno la stima, quasi tutti perché gli incassi trasmessi sono incompleti e il rapporto verrebbe sopra il 100%.
          </li>
        </ul>

        <h2 className="mt-10 font-display text-2xl font-semibold">Per fascia di abitanti</h2>
        <Tabella righe={[...perFascia, italia]} intestazione="Fascia" didascalia={`Spese rigide e servizio del debito ${ANNO} per fascia di abitanti, stima di cassa`} />

        <h2 className="mt-10 font-display text-2xl font-semibold">Per regione</h2>
        <Tabella righe={perRegione} intestazione="Regione" didascalia={`Spese rigide e servizio del debito ${ANNO} per regione, ordinata per quota di comuni oltre la soglia delle spese rigide`} />
        <p className="mt-4">
          <a href={`/note/${NOTA.slug}/dati.csv`} download={`parimetro-${NOTA.slug}.csv`} className="font-semibold underline underline-offset-2">Scarica i dati (CSV)</a>
          . Il valore di ogni comune è nella sua scheda e nella <Link href="/tabella" className="underline underline-offset-2">vista a tabella</Link>.
        </p>

        <h2 className="mt-10 font-display text-2xl font-semibold">Come citare</h2>
        <p className="mt-3 rounded-lg border border-bordo bg-carta p-4 text-base">
          Parimetro ({NOTA.data.slice(0, 4)}). {NOTA.titolo}. Nota del {giorno(NOTA.data)}, dati SIOPE {ANNO}. {URL}
        </p>
        <p className="mt-6 text-base text-grigio">
          Metodo: spese rigide = (personale, IRAP compresa + interessi + rimborsi dei prestiti) / entrate correnti; servizio del debito = (interessi, esclusi
          quelli di mora e sulle anticipazioni di tesoreria + rimborsi dei prestiti) / entrate correnti; tutto sui valori di cassa SIOPE. Il parametro
          ufficiale delle spese rigide conta anche il ripiano del disavanzo, che nella cassa non c&apos;è; quello del debito toglie le estinzioni anticipate,
          che qui restano comprese. Le mediane sono sui comuni, non ponderate per
          abitanti. Se i dati di origine vengono corretti, i numeri di questa pagina si aggiornano e la correzione finisce nel{" "}
          <Link href="/rettifiche" className="underline underline-offset-2">registro</Link>.
        </p>
        <PiePagina />
      </article>
    </main>
  );
}
