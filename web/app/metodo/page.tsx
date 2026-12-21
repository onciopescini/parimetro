import type { Metadata } from "next";
import Link from "next/link";
import { AREE } from "@/lib/categorie";
import { FASCE } from "@/lib/chat/fasce";

export const metadata: Metadata = {
  alternates: { canonical: "/metodo" },
  title: "Come sono calcolati i numeri · Parimetro",
  description: "Da dove vengono i dati, come si calcolano il confronto con i comuni simili, il percentile e le spese per area, e che cosa non dicono.",
};

const H2 = "mt-12 font-display text-3xl font-semibold leading-tight";
const CARD = "mt-4 rounded-[28px] border border-[var(--color-bordo)] bg-carta p-5 sm:p-6";

export default function Metodo() {
  const aree = Object.values(AREE);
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
            <Link href="/mappa" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Mappa</Link>
            <Link href="/comuni" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Comuni</Link>
          </nav>
        </header>

        <h1 className="mt-10 font-display text-4xl font-semibold leading-tight sm:text-5xl">Come sono calcolati i numeri</h1>
        <p className="mt-4 text-xl leading-relaxed">
          Qui spieghiamo da dove vengono i dati, come li confrontiamo e che cosa non dicono. Il codice che fa i calcoli è pubblico, come le regole
          descritte in questa pagina.
        </p>

        <h2 className={H2}>I soldi: cassa, non bilancio</h2>
        <div className={CARD}>
          <p>
            I dati vengono dalla banca dati SIOPE (BDAP). Mostrano gli incassi e i pagamenti effettivi del comune nell&apos;anno: non gli accertamenti (le
            entrate dovute) né gli impegni (le spese decise ma non ancora pagate). Per questo i numeri possono sembrare diversi dai bilanci approvati.
          </p>
          <p className="mt-3">
            Per abitante vuol dire: il totale diviso per il numero di abitanti dell&apos;ISTAT.
          </p>
        </div>

        <h2 className={H2}>Con chi confrontiamo un comune</h2>
        <div className={CARD}>
          <p>
            Le mediane dei «comuni simili» (entrate, spese, debito per abitante) si calcolano sui comuni della stessa fascia di popolazione, in tutta Italia. Le fasce sono:
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-6">
            {FASCE.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="mt-3">
            Il valore di riferimento è la <strong>mediana</strong>: il valore al centro, con metà dei comuni sopra e metà sotto. Non la media, perché un
            pugno di comuni molto diversi la sposterebbe troppo.
          </p>
        </div>

        <h2 className={H2}>Il percentile (metodo 2.0.1)</h2>
        <div className={CARD}>
          <p>
            Il percentile è la posizione del comune, da 0 a 100, su un indicatore di salute finanziaria che combina due componenti: l&apos;
            <strong>autonomia finanziaria</strong> (entrate proprie su entrate correnti) e il <strong>saldo di gestione</strong> (incassi meno
            pagamenti, al netto dei prestiti). Per ciascuna si calcola la posizione del comune nel suo gruppo, si fa la media delle due e la si
            riclassifica: «90» vuol dire «sopra il 90% del gruppo». Se manca una delle due componenti il percentile non si calcola.
          </p>
          <p className="mt-3">
            Il calcolo è in <strong>aritmetica esatta</strong>: due comuni a pari merito hanno lo stesso percentile. Il calcolo è anche descritto in una
            specifica scritta in <strong>Lean 4</strong>, un linguaggio per dimostrazioni matematiche verificate dal computer. Sono dimostrate alcune
            proprietà: il percentile è un intero fra 0 e 100; un dato mancante dà «non calcolabile» e mai zero, e non sposta il percentile degli altri
            comuni; comuni di gruppi diversi non si influenzano; se un comune migliora l&apos;autonomia o il saldo e gli altri restano uguali, il suo
            percentile non scende; conta solo l&apos;ordine dei valori, non la loro scala; la mediana dei comuni simili sta fra il valore più basso e il più alto, ignora i dati
            mancanti e non dipende dall&apos;ordine dei comuni. Un test ricalcola con la specifica tutti i percentili pubblicati e li confronta uno per uno
            con quelli del sito: coincidono tutti. Questo controllo ha trovato un errore di arrotondamento, corretto nella versione 2.0.1 (vedi{" "}
            <Link href="/rettifiche" className="underline underline-offset-2">correzioni</Link>).
          </p>
          <p className="mt-3">
            Il <strong>gruppo di confronto</strong> è la fascia di popolazione <em>dentro lo stesso regime regionale</em>. In Valle d&apos;Aosta, nelle
            Province di Trento e Bolzano, in Friuli-Venezia Giulia, Sardegna e Sicilia i comuni sono finanziati in larga parte dalla Regione o dalla
            Provincia autonoma: la loro autonomia è bassa per legge, non per gestione. Per questo si confrontano solo fra loro, con fasce accorpate
            dove i comuni sono pochi. Ne segue che il percentile di un comune sardo dice come sta rispetto agli altri comuni sardi, non a quelli
            toscani.
          </p>
          <p className="mt-3">
            <strong>Non è un voto</strong>: non dice se un&apos;amministrazione sia brava o cattiva, e l&apos;indicatore lascia fuori molto di quello che
            conta. Il metodo ha una versione, indicata nei dati scaricabili; ogni cambiamento è annotato nel{" "}
            <a
              className="underline underline-offset-4"
              href="https://github.com/onciopescini/parimetro/blob/main/docs/metodo-versioni.md"
            >
              registro delle versioni del metodo
            </a>
            .
          </p>
        </div>

        <h2 className={H2}>In cosa spende</h2>
        <div className={CARD}>
          <p>
            Ogni voce del bilancio ha un codice. Una tabella, pubblica e verificabile nel codice del progetto, assegna ogni codice a un&apos;area di spesa.
            Le aree sono:
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-6">
            {aree.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <p className="mt-3">
            Le spese che non si possono assegnare con sicurezza restano in «Non attribuibile». Preferiamo non indovinare.
          </p>
        </div>

        <h2 className={H2}>Spese rigide e debito</h2>
        <div className={CARD}>
          <p>
            Il DM 28 dicembre 2018 fissa otto parametri per riconoscere un comune strutturalmente deficitario. Con i dati di cassa se ne possono stimare
            due:
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-6">
            <li>
              <strong>spese rigide</strong>: personale, interessi e rimborso dei prestiti in rapporto alle entrate correnti (P1, soglia 48%);
            </li>
            <li>
              <strong>servizio del debito</strong>: interessi e rimborso dei prestiti in rapporto alle entrate correnti (P4, soglia 16%).
            </li>
          </ul>
          <p className="mt-3">
            Il decreto li calcola sul rendiconto, cioè sulla competenza. Sulla cassa i valori possono differire di alcuni punti: per questo, entro 5 punti
            dalla soglia, la scheda dice «vicino alla soglia». Un parametro oltre la soglia, da solo, non rende un comune deficitario: ne servono quattro su
            otto. Formule, limiti e confronto con i valori pubblicati da alcuni comuni sono nella{" "}
            <a
              className="underline underline-offset-4"
              href="https://github.com/onciopescini/parimetro/blob/main/docs/parametri-ministeriali.md"
            >
              nota sui parametri ministeriali
            </a>
            . Il debito residuo non è nei dati di cassa: la scheda riporta solo interessi e rate pagati nell&apos;anno.
          </p>
        </div>

        <h2 className={H2}>Reddito, PNRR e coesione</h2>
        <div className={CARD}>
          <p>
            <strong>Reddito:</strong> è il reddito imponibile medio dei contribuenti IRPEF di ogni comune, dai dati del Ministero dell&apos;Economia. Le celle
            oscurate nei dati ufficiali non vengono usate.
          </p>
          <p className="mt-3">
            <strong>PNRR:</strong> un progetto risulta al comune solo se il comune ne è il soggetto attuatore. I progetti di regioni o di enti nazionali
            non vengono attribuiti a un comune. Un progetto (CUP) finanziato da due misure diverse del PNRR conta una volta per ciascuna misura, con il
            finanziamento di ciascuna; se nella stessa misura lo stesso progetto compare con più righe, teniamo la prima. Per questo il numero di progetti può
            superare di poco quello dei CUP distinti.
          </p>
          <p className="mt-3">
            <strong>Fondi di coesione (OpenCoesione):</strong> contiamo solo i progetti che riguardano un solo comune e che il portale pubblica; il finanziamento è il totale pubblico netto.
          </p>
        </div>

        <h2 className={H2}>Appalti (ANAC)</h2>
        <div className={CARD}>
          <ul className="list-disc space-y-2 pl-6">
            <li>Contiamo solo i lotti banditi dal comune stesso, non quelli di centrali di committenza o società partecipate.</li>
            <li>Un affidamento in adesione a una convenzione o a un accordo quadro riporta l&apos;importo massimo dell&apos;accordo, non una spesa del comune: non lo sommiamo.</li>
            <li>Gli importi che superano di oltre dieci volte la spesa annua del comune sono considerati anomali e non entrano nei valori.</li>
            <li>Dal 2024 ANAC ha cambiato il modo di rilevare i lotti: i dati degli anni precedenti non sono del tutto confrontabili con quelli successivi.</li>
            <li>La quota di affidamenti diretti conta insieme gli affidamenti diretti e gli affidamenti in house; le adesioni a convenzioni e accordi quadro sono contate a parte e restano fuori dalla quota.</li>
            <li>
              &laquo;A cosa servono le gare&raquo; e &laquo;Che cosa si compra&raquo; sono classificazioni automatiche dell&apos;oggetto del lotto, fatte con il modello Jev di
              TypeSafe (2024 e 2025): non sono un dato ANAC e possono sbagliare. Se il modello non è sicuro, il lotto resta tra i non classificabili.
            </li>
          </ul>
        </div>

        <h2 className={H2}>Notizie</h2>
        <div className={CARD}>
          <p>
            Le notizie sui conti dell&apos;ente sono una selezione automatica per parole chiave da fonti giornalistiche e istituzionali. Non le abbiamo verificate
            una per una: Parimetro le mostra come rinvii agli articoli originali.
          </p>
        </div>

        <h2 className={H2}>Che cosa non dicono questi numeri</h2>
        <div className={CARD}>
          <ul className="list-disc space-y-2 pl-6">
            <li>Dicono quanto è entrato e uscito, non se una spesa è stata utile.</li>
            <li>Un anno eccezionale (un terremoto, un grande investimento) può far sembrare un comune molto diverso dal solito.</li>
            <li>I dati sono quelli pubblicati dagli enti: se un ente ha sbagliato, lo sbaglio arriva anche qui.</li>
          </ul>
        </div>

        <h2 className={H2}>Licenze e fonti</h2>
        <div className={CARD}>
          <p>
            I dati pubblicati da Parimetro sono offerti con licenza <a className="font-semibold text-mirtillo underline underline-offset-2" href="https://creativecommons.org/licenses/by-sa/4.0/deed.it">CC BY-SA 4.0</a>.
            Il codice è pubblicato con licenza MIT. Le fonti sono ISTAT (confini e popolazione), SIOPE/BDAP (cassa), MEF (IRPEF), Italia Domani e OpenCoesione
            (PNRR e coesione), ANAC (appalti).
          </p>
        </div>

        <p className="mt-12">
          <Link href="/mappa" className="inline-flex min-h-14 items-center rounded-full bg-mirtillo px-7 text-lg font-semibold text-white">
            Torna alla mappa
          </Link>
        </p>
      </div>
    </main>
  );
}

