import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" },
  title: "Come trattiamo i dati · Parimetro",
  description: "Cosa conserva Parimetro se scegli di entrare con la tua email, per quanto tempo, e come cancellarlo.",
};

const H2 = "mt-10 font-display text-2xl font-semibold";

export default function Privacy() {
  return (
    <main className="min-h-dvh bg-crema px-5 py-10 font-testo text-lg leading-relaxed text-inchiostro">
      <div className="mx-auto max-w-2xl">
        <p className="flex items-center gap-2" aria-hidden="true">
          <span className="h-3.5 w-12 rounded-full bg-mirtillo" />
          <span className="h-3.5 w-7 rounded-full bg-limone" />
          <span className="ml-1 font-display text-xl font-bold">Parimetro</span>
        </p>
        <h1 className="mt-6 font-display text-4xl font-semibold leading-tight">Come trattiamo i dati</h1>
        <p className="mt-4">
          Parimetro si usa senza entrare e senza lasciare niente di tuo. Se scegli di entrare, conserviamo il minimo che serve a ricordarti. Qui c&apos;è tutto,
          scritto semplice.
        </p>

        <h2 className={H2}>Se non entri</h2>
        <p className="mt-3">
          Non ti chiediamo nulla e non facciamo profilazione. Il sito non usa cookie pubblicitari né strumenti che ti seguono da un sito all&apos;altro. Le visite sono misurate in forma aggregata, come spieghiamo qui sotto. Il tuo browser
          ricorda solo, sul tuo dispositivo, che hai già visto il giro guidato.
        </p>

        <h2 className={H2}>Misurare le visite</h2>
        <p className="mt-3">
          Per capire quali pagine sono utili usiamo <strong>Cloudflare Web Analytics</strong>. Non usa cookie, non riconosce le persone e non le segue da
          un sito all&apos;altro. Registra solo totali aggregati: quante visite ci sono, quali pagine si guardano, da quale paese e con quale tipo di
          dispositivo o browser si arriva. Non ci servono e non conserviamo il tuo nome o la tua email. Se il tuo browser blocca le misure di terze parti,
          la visita semplicemente non viene contata.
        </p>

        <h2 className={H2}>Se entri</h2>
        <p className="mt-3">Conserviamo:</p>
        <ul className="mt-2 list-disc space-y-1 pl-6">
          <li>la tua <strong>email</strong>, per farti entrare e per gli avvisi che chiedi;</li>
          <li>i <strong>comuni che salvi</strong> e, per ciascuno, se vuoi l&apos;avviso sui nuovi dati;</li>
          <li>l&apos;<strong>elenco delle card</strong> che crei (comune, tipo, anno: non l&apos;immagine);</li>
          <li>le <strong>domande</strong> che fai alla chat mentre sei dentro.</li>
        </ul>
        <p className="mt-3">
          Non conserviamo password: entri con un link che ti mandiamo per email, valido 15 minuti e utilizzabile una volta sola. Nel nostro archivio i link e le
          sessioni sono salvati solo come impronta, non in chiaro.
        </p>

        <h2 className={H2}>Se ti iscrivi alle note</h2>
        <p className="mt-3">
          Per ricevere le note mensili per email non serve entrare. Conserviamo solo il tuo <strong>indirizzo</strong>, la data dell&apos;iscrizione e quella della
          conferma, e quali note ti abbiamo già mandato (per non mandartele due volte). Ti scriviamo solo dopo che hai confermato con il link che ti arriva. Ogni
          email ha il link per disiscriverti: la disiscrizione cancella subito il tuo indirizzo dalla lista. Un&apos;iscrizione mai confermata si cancella dopo 30
          giorni.
        </p>

        <h2 className={H2}>A cosa serve, e cosa non facciamo</h2>
        <p className="mt-3">
          Solo a darti le funzioni che hai chiesto: ritrovare i tuoi comuni, avvisarti quando esce un nuovo anno di dati, rivedere card e domande. Non vendiamo né
          cediamo i tuoi dati, non li usiamo per pubblicità, non scriviamo il tuo nome o la tua email sulle card o sulle pagine pubbliche.
        </p>
        <p className="mt-3">
          Gli avvisi arrivano solo per i comuni che hai salvato e solo quando esce un nuovo anno di dati. Ogni messaggio ha il link per non riceverne più.
        </p>

        <h2 className={H2}>Per quanto tempo</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>L&apos;accesso resta valido 30 giorni su ciascun dispositivo, poi riesci con un nuovo link.</li>
          <li>Comuni, card e domande restano finché non li togli tu o non cancelli l&apos;account. Teniamo le ultime 50 card e le ultime 100 domande.</li>
          <li>I contatori antiabuso si cancellano da soli dopo poche ore.</li>
        </ul>

        <h2 className={H2}>I tuoi diritti, subito</h2>
        <p className="mt-3">
          Dal <strong>Il mio spazio</strong> puoi vedere tutto ciò che conserviamo, <strong>scaricarlo</strong> in un file, togliere singoli elementi o
          <strong> cancellare l&apos;intero account</strong>. La cancellazione è immediata e definitiva.
        </p>

        <h2 className={H2}>Chi ci aiuta a farlo funzionare</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>
            <strong>Cloudflare</strong> ospita il sito e il piccolo archivio degli account.
          </li>
          <li>
            <strong>Cloudflare Web Analytics</strong> misura le visite in forma aggregata, senza cookie (vedi sopra).
          </li>
          <li>
            <strong>Resend</strong> recapita le email con i link di accesso, gli avvisi e le note.
          </li>
          <li>
            Le domande alla <strong>chat</strong> sono inviate a fornitori esterni di modelli di intelligenza artificiale: <strong>TypeSafe</strong> (modello Jev, che
            capisce quale domanda stai facendo) e <strong>OpenRouter</strong> (per scrivere il testo della risposta). Succede anche se non sei entrato: per questo nella chat ti
            chiediamo di non scrivere dati personali. Le risposte di TypeSafe possono essere tenute in memoria da noi per 24 ore, senza il testo della domanda.
          </li>
        </ul>

        <h2 className={H2}>Su quale base li trattiamo</h2>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>
            <strong>Account, comuni salvati, card, domande e avvisi</strong>: servono a darti il servizio che hai chiesto entrando (art. 6, par. 1,
            lett. b del Regolamento UE 2016/679, GDPR). Gli avvisi si attivano solo se li chiedi e si tolgono con un clic.
          </li>
          <li>
            <strong>Newsletter delle note</strong>: il tuo consenso, dato confermando l&apos;iscrizione (art. 6, par. 1, lett. a GDPR). Lo ritiri quando vuoi con il
            link in fondo a ogni email.
          </li>
          <li>
            <strong>Contatori antiabuso, sicurezza e misura aggregata delle visite</strong>: nostro legittimo interesse a tenere il sito funzionante,
            protetto e utile (art. 6, par. 1, lett. f). Gli indirizzi IP non si conservano in chiaro: i contatori usano un&apos;impronta cifrata che
            cambia ogni giorno.
          </li>
          <li>
            <strong>Domande alla chat senza entrare</strong>: servono a rispondere alla domanda che hai fatto (art. 6, par. 1, lett. b). Non le
            conserviamo.
          </li>
        </ul>
        <p className="mt-3">Non trattiamo categorie particolari di dati e non prendiamo decisioni automatizzate che ti riguardano.</p>

        <h2 className={H2}>Dove vanno i dati</h2>
        <p className="mt-3">
          Alcuni dei fornitori elencati sopra hanno sede o server negli Stati Uniti. In quel caso il trasferimento avviene con le garanzie previste
          dal GDPR (capo V): la decisione di adeguatezza UE-USA per i fornitori che vi aderiscono, altrimenti le clausole contrattuali tipo approvate
          dalla Commissione europea. Puoi chiederci quale garanzia vale per ciascun fornitore.
        </p>

        <h2 className={H2}>Chi risponde e come scrivere</h2>
        <p className="mt-3">
          Il titolare del trattamento è <strong>Alfonso Pescini</strong>. Per qualsiasi richiesta sui tuoi dati scrivi a{" "}
          <a className="font-semibold text-mirtillo underline underline-offset-2" href="mailto:privacy@parimetro.it">
            privacy@parimetro.it
          </a>
          : non serve un account e non è un canale pubblico. Rispondiamo entro un mese, come prevede il GDPR.
        </p>
        <p className="mt-3">
          Hai diritto di accedere ai tuoi dati, averne una copia in un formato leggibile (portabilità), farli correggere o cancellare, limitarne il
          trattamento e opporti a quello basato sul legittimo interesse. Se ritieni che il trattamento non sia corretto puoi presentare reclamo al{" "}
          <a className="font-semibold text-mirtillo underline underline-offset-2" href="https://www.garanteprivacy.it/">
            Garante per la protezione dei dati personali
          </a>
          .
        </p>
        <p className="mt-3">
          Per segnalare un errore nei dati dei comuni (non nei tuoi dati personali) c&apos;è la pagina{" "}
          <Link className="font-semibold text-mirtillo underline underline-offset-2" href="/segnala">
            Segnala un errore
          </Link>
          . Ultimo aggiornamento di questa pagina: 21 dicembre 2026.
        </p>

        <p className="mt-10">
          <Link href="/mappa" className="inline-flex min-h-12 items-center rounded-full bg-mirtillo px-6 font-semibold text-white">
            Torna alla mappa
          </Link>
        </p>
      </div>
    </main>
  );
}
