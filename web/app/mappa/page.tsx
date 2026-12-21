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

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import dynamic from "next/dynamic";
import type { MetricKey } from "@/components/map/metriche";
import Fonti from "@/components/Fonti";
import Guida from "@/components/guida/Guida";
import AccessoModal from "@/components/account/AccessoModal";
import SpazioPersonale from "@/components/account/SpazioPersonale";
import { useAccount } from "@/lib/account/client";
import RankingPanel, { type RankingFilters, type RankingQuery, type RankingRow } from "@/components/ranking/RankingPanel";
import { URL_DATI, cerca, leggi, percorsoClassifica, selezionaClassifica } from "@/lib/dati";
import { useSchedaComune, type Risultato } from "@/components/mappa/useSchedaComune";
import { RicercaComuni, useRicerca } from "@/components/mappa/RicercaComuni";
import PannelloControlli, { metricaDa } from "@/components/mappa/PannelloControlli";
import { useAnni, useBenvenuto, useVistaNellaUrl } from "@/components/mappa/vista";

// Le tre cose pesanti (deck.gl, Recharts/framer-motion del drawer, la chat con le sue librerie) entrano solo quando
// servono: cambio comune/anno e la prima stampa della mappa restano leggere.
const Map3D = dynamic(() => import("@/components/map/Map3D"), { ssr: false });
const BudgetDrawer = dynamic(() => import("@/components/drawer/BudgetDrawer"), { ssr: false });
const ChatPanel = dynamic(() => import("@/components/chat/ChatPanel"), { ssr: false });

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

  const [flyTo, setFlyTo] = useState<{ lon: number; lat: number; nonce: number } | null>(null);

  // Comune indicato nella URL: lo apre l'effetto piu' sotto, a dati pronti
  const comuneDaAprire = useRef<string | null>(params.get("comune"));

  const { years, annoMappa } = useAnni(year, setYear);

  // ---- Scheda del comune (dalla mappa o dalla ricerca) e ricerca ------- //
  const sc = useSchedaComune(annoMappa ?? year);
  const { detail, open, setOpen, apri: handleSelect } = sc;
  const ricerca = useRicerca();
  const { svuota } = ricerca;

  // ---- Classifiche ------------------------------------------------------ //
  const [classifiche, setClassifiche] = useState(false);
  const [guida, setGuida] = useState(false);
  const acc = useAccount();
  const [accesso, setAccesso] = useState<string | null>(null); // il motivo con cui si apre, o null = chiuso
  const [spazio, setSpazio] = useState(false);
  const benvenuto = useBenvenuto();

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
      svuota();
      handleSelect(r);
    },
    [handleSelect, svuota],
  );

  // Dalla chat: apre un comune dato il codice ISTAT, come se fosse stato cercato
  const apriDaChat = useCallback(
    async (istat: string) => {
      const [voce] = await cerca(istat);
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
  }, [annoMappa, vaiA]);

  useVistaNellaUrl({
    anno: annoMappa,
    alt: heightMetric,
    col: colorMetric,
    perCapita,
    comuniOvunque,
    comune: open && detail ? detail.istat : null,
  });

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

      <PannelloControlli
        nascosto={classifiche}
        drawerAperto={open}
        ricerca={<RicercaComuni query={ricerca.query} setQuery={ricerca.setQuery} risultati={ricerca.risultati} onScegli={vaiA} />}
        years={years}
        year={year}
        setYear={setYear}
        heightMetric={heightMetric}
        setHeightMetric={setHeightMetric}
        colorMetric={colorMetric}
        setColorMetric={setColorMetric}
        perCapita={perCapita}
        setPerCapita={setPerCapita}
        comuniOvunque={comuniOvunque}
        setComuniOvunque={setComuniOvunque}
        annoTabella={annoMappa ?? year}
        onClassifiche={() => setClassifiche(true)}
        onGuida={() => setGuida(true)}
        account={
          acc.stato === "assente" || acc.stato === "attesa"
            ? null
            : { dentro: acc.stato === "dentro", onClick: () => (acc.stato === "dentro" ? setSpazio(true) : setAccesso("Puoi usare tutto senza entrare.")) }
        }
      />

      <ChatPanel
        contesto={detail ? { istat: detail.istat, nome: detail.name, anno: annoMappa ?? year } : null}
        spostaDaDestra={open}
        onApri={apriDaChat}
      />

      <Fonti />
      <Guida aperta={guida} onChiudi={() => setGuida(false)} />
      {accesso !== null && <AccessoModal motivo={accesso} onClose={() => setAccesso(null)} />}
      {spazio && <SpazioPersonale onClose={() => setSpazio(false)} onApri={apriDaChat} />}
      {sc.erroreScheda && (
        <div role="alert" className="fixed left-1/2 top-4 z-[70] flex -translate-x-1/2 items-center gap-3 rounded-full border border-bordo bg-white px-5 py-3 text-sm font-semibold text-inchiostro shadow-[0_8px_24px_rgba(27,26,46,0.16)]">
          {sc.erroreScheda}
          <button type="button" onClick={sc.chiudiErrore} aria-label="Chiudi l'avviso" className="rounded-full p-1 hover:bg-slate-100">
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
        nationalAvg={sc.avg}
        peerAvg={sc.peers}
        categorie={sc.categorie}
        reddito={sc.reddito}
        parametri={sc.dati?.parametri ?? null}
        investimenti={sc.dati?.investimenti ?? null}
        appalti={sc.dati?.appalti ?? null}
        notizie={sc.dati?.notizie ?? null}
        concorrenza={sc.dati?.concorrenza ?? null}
        open={open}
        onClose={() => setOpen(false)}
        onChiediAccesso={(m) => setAccesso(m)}
      />
    </main>
  );
}

