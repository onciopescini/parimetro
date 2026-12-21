"use client";

// ============================================================
// app/mappa/page.tsx
// Collega Map3D (Modulo 2) e BudgetDrawer (Modulo 3).
// Online non c'e' nessun database: i dati sono file JSON in /dati,
// generati dall'ETL (05_esporta_statico.py). Vedi lib/dati.ts.
//
// Lo stato della vista vive nella query string, così ogni schermata
// è un link condivisibile.
// ============================================================

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Trophy, UserRound, X } from "lucide-react";
import dynamic from "next/dynamic";
import type { MetricKey, MunicipalityProps } from "@/components/map/Map3D";
import { METRIC_LABELS } from "@/components/map/metriche";
import type { CategorieComune } from "@/lib/categorie";
import type { RedditoAnno } from "@/lib/reddito";
import type { Parametri } from "@/lib/parametri";
import type { Investimenti } from "@/lib/investimenti";
import type { Appalti, Concorrenza } from "@/lib/appalti";
import type { NotizieComune } from "@/lib/notizie";
import Fonti from "@/components/Fonti";
import Guida from "@/components/guida/Guida";
import AccessoModal from "@/components/account/AccessoModal";
import SpazioPersonale from "@/components/account/SpazioPersonale";
import type {
  MunicipalityDetail,
  NationalAverages,
  PeerComparison,
} from "@/components/drawer/BudgetDrawer";

// Le tre cose pesanti (deck.gl, Recharts/framer-motion del drawer, la chat
// con le sue librerie) entrano solo quando servono: cambisco comune/anno e
// la prima stampa della mappa restano leggere.
const Map3D = dynamic(() => import("@/components/map/Map3D"), { ssr: false });
const BudgetDrawer = dynamic(() => import("@/components/drawer/BudgetDrawer"), { ssr: false });
const ChatPanel = dynamic(() => import("@/components/chat/ChatPanel"), { ssr: false });
import { useAccount } from "@/lib/account/client";
import RankingPanel, {
  type RankingFilters,
  type RankingQuery,
  type RankingRow,
} from "@/components/ranking/RankingPanel";
import { URL_DATI, cerca as cercaIndice, leggi, percorsoClassifica, selezionaClassifica } from "@/lib/dati";


// "debt" resta fuori: i dati SIOPE sono di cassa e non conoscono lo stock di
// indebitamento, quindi la metrica darebbe una mappa piatta. Torna qui il
// giorno in cui entrano i rendiconti di competenza.
const METRICS: MetricKey[] = ["expenditure", "revenue", "surplus", "fhi", "income"];

/** Cio' che serve per aprire il drawer: anagrafica, non i bilanci. */
type Anagrafica = Pick<MunicipalityProps, "istat" | "name" | "region" | "province" | "population">;

/** Riga della ricerca: anagrafica piu' il punto su cui volare. */
type Risultato = Anagrafica & { lon: number; lat: number };

/** Il file di un comune (public/dati/comune/ISTAT.json): storico e dati per anno. */
type SchedaComune = {
  history: MunicipalityDetail["history"];
  peers: Record<string, PeerComparison | null>;
  categorie?: Record<string, CategorieComune | null>;
  reddito?: Record<string, RedditoAnno> | null;
  parametri?: Parametri | null;
  investimenti?: Investimenti | null;
  appalti?: Appalti | null;
  notizie?: NotizieComune | null;
  concorrenza?: Concorrenza | null;
};

/** Una metrica letta dalla URL vale solo se esiste: un link vecchio o storpiato non deve rompere la mappa. */
function metricaDa(v: string | null, predefinita: MetricKey): MetricKey {
  return v && (METRICS as string[]).includes(v) ? (v as MetricKey) : predefinita;
}

// useSearchParams richiede un confine Suspense con l'export statico: il
// server prerenderizza il guscio, il browser monta la mappa con la query
// string vera. Cosi' lo stato iniziale si legge in render, senza effetti e
// senza rischio di idratazione sfasata.
export default function Home() {
  return (
    <Suspense fallback={<main className="h-dvh w-full bg-slate-950" />}>
      <Mappa />
    </Suspense>
  );
}

function Mappa() {
  const params = useSearchParams();
  const [year, setYear] = useState(() => Number(params.get("anno")) || 2024);
  const [heightMetric, setHeightMetric] = useState<MetricKey>(() =>
    metricaDa(params.get("alt"), "expenditure"),
  );
  const [colorMetric, setColorMetric] = useState<MetricKey>(() =>
    metricaDa(params.get("col"), "expenditure"),
  );
  const [perCapita, setPerCapita] = useState(() => params.get("pc") === "1");
  // true = i ~7.900 comuni estrusi già dalla vista nazionale
  const [comuniOvunque, setComuniOvunque] = useState(() => params.get("lod") !== "province");

  // La scheda intera del comune scelto (tutti gli anni) e le medie nazionali: i dati dell'anno si ricavano
  // piu' sotto dall'anno della mappa, cosi' cambiando anno a scheda aperta testata e confronti restano allineati.
  const [scheda, setScheda] = useState<{ anagrafica: Anagrafica; dati: SchedaComune; nazionale: Record<string, NationalAverages> } | null>(null);
  const [erroreScheda, setErroreScheda] = useState<string | null>(null);
  const ultimaRichiesta = useRef(0);
  const [open, setOpen] = useState(false);
  const [flyTo, setFlyTo] = useState<{ lon: number; lat: number; nonce: number } | null>(null);

  // Comune indicato nella URL: lo apre l'effetto piu' sotto, a dati pronti
  const comuneDaAprire = useRef<string | null>(params.get("comune"));

  // ---- Esercizi disponibili, dichiarati dalla sorgente ------------------ //
  const [years, setYears] = useState<number[]>([]);

  useEffect(() => {
    let annullato = false;
    (async () => {
      const anni = await leggi<number[]>(`${URL_DATI}/anni.json`);
      if (annullato || !anni.length) return;
      setYears(anni);
      // Se l'anno scelto non esiste in questa sorgente, scivola sull'ultimo utile
      setYear((y) => (anni.includes(y) ? y : anni[anni.length - 1]));
    })().catch((e) => {
      // Senza anni.json il sito e' vuoto per costruzione: dirlo chiaramente
      // vale piu' di una promise rifiutata anonima nella console.
      console.error(
        "Dati statici assenti in public/dati: genera i file con l'ETL (05_esporta_statico.py).",
        e,
      );
    });
    return () => {
      annullato = true;
    };
  }, []);

  // Anno passato alla mappa: avanza solo quando è confermato dalla sorgente
  // corrente. Resta null finché non lo sappiamo, così la mappa non parte con
  // un anno provvisorio e non spreca una richiesta da 5 MB.
  const [annoMappa, setAnnoMappa] = useState<number | null>(null);
  // Si aggiorna durante il render (non in un effetto): e' lo schema che React
  // indica per derivare stato da altro stato, e evita un render con l'anno vecchio.
  if (years.includes(year) && annoMappa !== year) setAnnoMappa(year);

  // ---- Selezione di un comune (dalla mappa o dalla ricerca) ------------- //
  const handleSelect = useCallback(async (p: Anagrafica) => {
    // Clic rapidi su due comuni: vale solo l'ultimo, anche se la sua risposta arriva prima dell'altra
    const richiesta = ++ultimaRichiesta.current;
    try {
      // Un file per comune (storico + confronto per ogni anno) e uno per le
      // medie nazionali di tutti gli anni: due richieste invece di tre.
      const [dati, nazionale] = await Promise.all([
        leggi<SchedaComune>(`${URL_DATI}/comune/${p.istat}.json`),
        leggi<Record<string, NationalAverages>>(`${URL_DATI}/nazionale.json`),
      ]);
      if (richiesta !== ultimaRichiesta.current) return;
      setScheda({ anagrafica: p, dati, nazionale });
      setErroreScheda(null);
      setOpen(true);
    } catch (e) {
      if (richiesta !== ultimaRichiesta.current) return;
      console.error(`Scheda di ${p.name} non caricata:`, e);
      setErroreScheda(`Non riesco a caricare i dati di ${p.name}. Controlla la connessione e riprova.`);
    }
  }, []);

  // I dati dell'anno mostrato sulla mappa, ricavati dalla scheda intera
  const annoScheda = String(annoMappa ?? year);
  const detail = useMemo<MunicipalityDetail | null>(
    () => (scheda ? { ...scheda.anagrafica, history: scheda.dati.history ?? [] } : null),
    [scheda],
  );
  const avg = scheda?.nazionale[annoScheda] ?? null;
  const peers = scheda?.dati.peers[annoScheda] ?? null;
  const categorie = scheda?.dati.categorie?.[annoScheda] ?? null;
  const reddito = scheda?.dati.reddito?.[annoScheda] ?? null;

  // ---- Ricerca --------------------------------------------------------- //
  const [query, setQuery] = useState("");
  const [trovati, setRisultati] = useState<Risultato[]>([]);
  // Sotto i 2 caratteri non si mostra nulla, anche se restano risultati vecchi
  const risultati = query.trim().length < 2 ? [] : trovati;

  // La ricerca gira in browser su un indice di ~7.900 righe scaricato una
  // volta sola: niente server. leggi() solleva sugli errori invece di
  // restituire lista vuota, cosi' un download fallito non sembra un comune
  // che non esiste.
  const cerca = useCallback((q: string): Promise<Risultato[]> => cercaIndice(q), []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    // Debounce: senza, ogni tasto premuto è una query
    const t = setTimeout(() => {
      cerca(q)
        .then(setRisultati)
        .catch((e) => {
          // Qui svuotare la lista è giusto, ma l'errore va comunque detto:
          // altrimenti un timeout sembra un comune che non esiste.
          console.error("Ricerca fallita:", e);
          setRisultati([]);
        });
    }, 220);
    return () => clearTimeout(t);
  }, [query, cerca]);

  // ---- Classifiche ------------------------------------------------------ //
  const [classifiche, setClassifiche] = useState(false);
  const [guida, setGuida] = useState(false);
  const acc = useAccount();
  const [accesso, setAccesso] = useState<string | null>(null); // il motivo con cui si apre, o null = chiuso
  const [spazio, setSpazio] = useState(false);
  const [benvenuto, setBenvenuto] = useState(false);
  // Appena entrati dal link nell'email: un saluto breve, poi si toglie il segno dall'indirizzo
  useEffect(() => {
    const u = new URL(window.location.href);
    if (u.searchParams.get("accesso") !== "ok") return;
    u.searchParams.delete("accesso");
    window.history.replaceState(null, "", u.pathname + (u.search ? u.search : ""));
    const a = setTimeout(() => setBenvenuto(true), 0);
    const b = setTimeout(() => setBenvenuto(false), 5000);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);

  // Italia: un file pre-generato per combinazione; regione: un file per metrica, filtrato qui
  const caricaFiltri = useCallback(
    () => leggi<RankingFilters>(`${URL_DATI}/classifiche/filtri-${annoMappa ?? year}.json`),
    [annoMappa, year],
  );

  const caricaClassifica = useCallback(
    (q: RankingQuery) =>
      leggi<RankingRow[]>(
        percorsoClassifica(annoMappa ?? year, q.metric, q.desc, q.fascia, q.region),
      ).then((righe) => selezionaClassifica(righe, q.desc, q.fascia, q.region) as RankingRow[]),
    [annoMappa, year],
  );

  const vaiA = useCallback(
    (r: Risultato) => {
      setFlyTo({ lon: r.lon, lat: r.lat, nonce: Date.now() });
      setQuery("");
      setRisultati([]);
      handleSelect(r);
    },
    [handleSelect],
  );

  // Dalla chat: apre un comune dato il codice ISTAT, come se fosse stato cercato
  const apriDaChat = useCallback(
    async (istat: string) => {
      const [voce] = await cercaIndice(istat);
      if (voce) vaiA(voce);
    },
    [vaiA],
  );

  // Comune indicato nella URL: lo apro appena la sorgente è pronta.
  // Un tentativo solo non basta: la prima chiamata dopo il caricamento parte a
  // cache fredda ed è la più esposta al timeout, quindi si riprova una volta.
  useEffect(() => {
    const istat = comuneDaAprire.current;
    if (!istat || annoMappa === null) return;
    comuneDaAprire.current = null;

    let annullato = false;
    (async () => {
      for (let tentativo = 1; tentativo <= 2; tentativo++) {
        try {
          const res = await cerca(istat);
          const esatto = res.find((r) => r.istat === istat);
          if (annullato) return;
          if (esatto) {
            vaiA(esatto);
            return;
          }
          console.warn(`Comune ${istat} non trovato: la URL punta a un codice inesistente.`);
          return;
        } catch (e) {
          if (annullato) return;
          if (tentativo === 2) {
            console.error(`Ripristino di ${istat} fallito dopo 2 tentativi:`, e);
            return;
          }
          await new Promise((ok) => setTimeout(ok, 600));
        }
      }
    })();

    return () => {
      annullato = true;
    };
  }, [annoMappa, cerca, vaiA]);

  // ---- Stato → query string -------------------------------------------- //
  useEffect(() => {
    if (annoMappa === null) return;
    const p = new URLSearchParams();
    p.set("anno", String(annoMappa));
    p.set("alt", heightMetric);
    p.set("col", colorMetric);
    p.set("pc", perCapita ? "1" : "0");
    p.set("lod", comuniOvunque ? "comuni" : "province");
    if (open && detail) p.set("comune", detail.istat);
    // replaceState e non push: la vista cambia in continuazione mentre si
    // regolano i controlli, e riempire la cronologia renderebbe il tasto
    // Indietro inservibile.
    window.history.replaceState(null, "", `?${p.toString()}`);
  }, [
    annoMappa,
    heightMetric,
    colorMetric,
    perCapita,
    comuniOvunque,
    open,
    detail,
  ]);

  return (
    <main className="relative h-dvh w-full bg-slate-950">
      {annoMappa !== null && (
        <Map3D
          year={annoMappa}
          heightMetric={heightMetric}
          colorMetric={colorMetric}
          perCapita={perCapita}
          onSelect={handleSelect}
          dataUrl={URL_DATI}
          lodThreshold={comuniOvunque ? 0 : undefined}
          scale={perCapita ? "robust" : "log"}
          palette={colorMetric === "fhi" ? "health" : colorMetric === "income" ? "income" : "cost"}
          flyTo={flyTo}
        />
      )}

      {/* Controlli: ricerca, anno, metriche, pro capite.
          Su schermo stretto il drawer è un bottom-sheet che parte a ~170px e
          il pannello arriva a ~540: si coprirebbero. Mentre il drawer è aperto
          i controlli spariscono, e tornano appena lo si chiude. Da md in su
          c'è spazio per entrambi e non cambia nulla. */}
      {classifiche && (
        <div className={open ? "hidden md:block" : ""}>
          <RankingPanel
            anno={annoMappa ?? year}
            onSelect={vaiA}
            onClose={() => setClassifiche(false)}
            caricaFiltri={caricaFiltri}
            caricaClassifica={caricaClassifica}
          />
        </div>
      )}

      <div
        className={`pointer-events-auto absolute left-4 top-4 max-h-[calc(100dvh-9rem)] w-64 overflow-y-auto rounded-3xl border border-[var(--color-bordo)] bg-crema p-3 text-inchiostro ${
          classifiche
            ? "hidden" // le classifiche occupano lo stesso posto
            : open
              ? "hidden md:block" // su mobile il drawer copre tutto
              : ""
        }`}
      >
        <div className="flex items-baseline justify-between">
          <h1 className="text-sm font-semibold"><Link href="/" className="hover:underline">Parimetro</Link></h1>
          <span className="text-xs uppercase tracking-wider text-grigio">3D</span>
        </div>

        <p className="mt-1 text-xs leading-snug text-grigio">
          Confini e popolazione ISTAT · importi SIOPE.
        </p>

        {/* I dati SIOPE sono di cassa, non di competenza: dirlo è doveroso,
            perché "avanzo" qui significa saldo di cassa e non risultato
            di amministrazione. */}
        <p className="mt-1 text-xs leading-snug text-inchiostro">
          Contabilità di cassa: incassi e pagamenti, non accertamenti e impegni.
        </p>

        <div className="relative mt-3" data-guida="cerca">
          <Search
            size={13}
            className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-grigio"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca un comune…"
            aria-label="Cerca un comune per nome o codice ISTAT"
            className="w-full rounded-xl border border-[var(--color-bordo)] bg-carta py-1.5 pl-7 pr-7 text-xs text-inchiostro placeholder:text-grigio focus:border-mirtillo focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              aria-label="Cancella la ricerca"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-grigio hover:text-inchiostro"
            >
              <X size={13} />
            </button>
          )}

          {risultati.length > 0 && (
            <ul className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-[var(--color-bordo)] bg-crema py-1 shadow-[0_12px_40px_rgba(27,26,46,0.2)]">
              {risultati.map((r) => (
                <li key={r.istat}>
                  <button
                    onClick={() => vaiA(r)}
                    className="w-full px-2 py-1.5 text-left hover:bg-sabbia/30"
                  >
                    <div className="text-xs text-inchiostro">{r.name}</div>
                    <div className="text-xs text-grigio">
                      {r.province} · {new Intl.NumberFormat("it-IT", { useGrouping: "always" }).format(r.population)} ab
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <label className="mt-3 block text-xs uppercase tracking-wider text-grigio">
          Esercizio
        </label>
        <div className="mt-1 flex flex-wrap gap-1">
          {years.map((y) => (
            <button
              key={y}
              onClick={() => setYear(y)}
              className={`rounded-xl px-2 py-1 text-xs transition-colors ${
                y === year
                  ? "bg-mirtillo text-white"
                  : "text-grigio hover:bg-sabbia/30 hover:text-inchiostro"
              }`}
            >
              {y}
            </button>
          ))}
        </div>

        <div data-guida="metriche">
        <label
          className="mt-3 block text-xs uppercase tracking-wider text-grigio"
          htmlFor="height-metric"
        >
          Altezza
        </label>
        <select
          id="height-metric"
          value={heightMetric}
          onChange={(e) => setHeightMetric(e.target.value as MetricKey)}
          className="mt-1 w-full rounded-xl border border-[var(--color-bordo)] bg-carta px-2 py-1 text-xs text-inchiostro"
        >
          {METRICS.map((m) => (
            <option key={m} value={m}>
              {METRIC_LABELS[m]}
            </option>
          ))}
        </select>

        <label
          className="mt-2 block text-xs uppercase tracking-wider text-grigio"
          htmlFor="color-metric"
        >
          Colore
        </label>
        <select
          id="color-metric"
          value={colorMetric}
          onChange={(e) => setColorMetric(e.target.value as MetricKey)}
          className="mt-1 w-full rounded-xl border border-[var(--color-bordo)] bg-carta px-2 py-1 text-xs text-inchiostro"
        >
          {METRICS.map((m) => (
            <option key={m} value={m}>
              {METRIC_LABELS[m]}
            </option>
          ))}
        </select>
        </div>

        <button
          data-guida="procapite"
          onClick={() => setPerCapita((v) => !v)}
          className={`mt-3 w-full rounded-xl border px-2 py-1.5 text-xs transition-colors ${
            perCapita
              ? "border-mirtillo bg-mirtillo text-white"
              : "border-[var(--color-bordo)] bg-carta text-inchiostro hover:bg-sabbia/30"
          }`}
        >
          {perCapita ? "Valori pro capite" : "Valori assoluti"}
        </button>
        {(heightMetric === "income" || colorMetric === "income") && (
          <p className="mt-1.5 text-xs leading-snug text-grigio">
            Il reddito è l&apos;imponibile IRPEF medio per contribuente, non cambia con pro capite/assoluti. Grigio:
            dato non disponibile.
          </p>
        )}

        <button
          onClick={() => setComuniOvunque((v) => !v)}
          className={`mt-1.5 w-full rounded-xl border px-2 py-1.5 text-xs transition-colors ${
            comuniOvunque
              ? "border-mirtillo bg-mirtillo text-white"
              : "border-[var(--color-bordo)] bg-carta text-inchiostro hover:bg-sabbia/30"
          }`}
        >
          {/* Niente conteggio cablato: cambia a ogni import dell'ETL
              (fusioni e soppressioni di comuni) e diventerebbe falso. */}
          {comuniOvunque ? "Tutti i comuni" : "107 province"}
        </button>

        <button
          data-guida="classifiche"
          onClick={() => setClassifiche(true)}
          className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--color-bordo)] bg-carta px-2 py-1.5 text-xs text-inchiostro transition-colors hover:bg-sabbia/30"
        >
          <Trophy size={12} /> Classifiche
        </button>

        {/* Alternativa accessibile alla mappa: gli stessi dati in una tabella ordinabile */}
        <a
          href={`/tabella?anno=${annoMappa ?? year}`}
          className="mt-1.5 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--color-bordo)] bg-carta px-2 py-1.5 text-xs text-inchiostro transition-colors hover:bg-sabbia/30"
        >
          Vista a tabella
        </a>

        {acc.stato !== "assente" && acc.stato !== "attesa" && (
          <button
            onClick={() => (acc.stato === "dentro" ? setSpazio(true) : setAccesso("Puoi usare tutto senza entrare."))}
            className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--color-bordo)] bg-carta px-2 py-2 text-sm font-semibold text-inchiostro transition-colors hover:bg-sabbia/30"
          >
            <UserRound size={14} /> {acc.stato === "dentro" ? "Il mio spazio" : "Accedi (facoltativo)"}
          </button>
        )}

        <button
          onClick={() => setGuida(true)}
          className="mt-1.5 w-full rounded-xl px-2 py-1.5 text-xs font-semibold text-mirtillo underline underline-offset-2 hover:bg-sabbia/30"
        >
          Come si legge
        </button>

        <p className="mt-3 text-xs leading-snug text-grigio">
          Trascina per ruotare · rotella per lo zoom · clicca un comune per il
          dettaglio. In modalità province il passaggio ai comuni scatta a zoom 6.3.
        </p>
      </div>

      <ChatPanel
        contesto={detail ? { istat: detail.istat, nome: detail.name, anno: annoMappa ?? year } : null}
        spostaDaDestra={open}
        onApri={apriDaChat}
      />

      <Fonti />
      <Guida aperta={guida} onChiudi={() => setGuida(false)} />
      {accesso !== null && <AccessoModal motivo={accesso} onClose={() => setAccesso(null)} />}
      {spazio && <SpazioPersonale onClose={() => setSpazio(false)} onApri={apriDaChat} />}
      {erroreScheda && (
        <div role="alert" className="fixed left-1/2 top-4 z-[70] flex -translate-x-1/2 items-center gap-3 rounded-full border border-bordo bg-white px-5 py-3 text-sm font-semibold text-inchiostro shadow-[0_8px_24px_rgba(27,26,46,0.16)]">
          {erroreScheda}
          <button type="button" onClick={() => setErroreScheda(null)} aria-label="Chiudi l'avviso" className="rounded-full p-1 hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {benvenuto && (
        <div role="status" className="pointer-events-none fixed left-1/2 top-4 z-[70] -translate-x-1/2 rounded-full border border-menta bg-menta px-6 py-3 text-base font-semibold text-inchiostro shadow-[0_8px_24px_rgba(27,26,46,0.16)]">
          Sei dentro. Bentornato!
        </div>
      )}

      <BudgetDrawer
        data={detail}
        year={annoMappa ?? year}
        nationalAvg={avg}
        peerAvg={peers}
        categorie={categorie}
        reddito={reddito}
        parametri={scheda?.dati.parametri ?? null}
        investimenti={scheda?.dati.investimenti ?? null}
        appalti={scheda?.dati.appalti ?? null}
        notizie={scheda?.dati.notizie ?? null}
        concorrenza={scheda?.dati.concorrenza ?? null}
        open={open}
        onClose={() => setOpen(false)}
        onChiediAccesso={(m) => setAccesso(m)}
      />
    </main>
  );
}

