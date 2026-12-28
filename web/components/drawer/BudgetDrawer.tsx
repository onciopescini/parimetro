"use client";

// ============================================================
// Pannello del comune sulla mappa (in basso su mobile, a destra su schermi larghi).
//
// Qui c'e' solo il guscio: apertura, accessibilita' (finestra di dialogo non modale, Escape, focus) e schede.
// Il contenuto sta nei componenti di ogni scheda; i tipi in tipi.ts, gli avvisi in avvisi.ts.
//
// Accessibilita':
// - role="dialog" non modale: la mappa resta usabile, quindi il focus non viene intrappolato;
// - all'apertura il focus va sul nome del comune, alla chiusura torna dove era;
// - Escape chiude;
// - le schede seguono il modello WAI-ARIA "tabs": frecce, Home e Fine si spostano fra le schede.
// ============================================================

import { Suspense, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import TestataComune from "./TestataComune";
import TabQuadro from "./TabQuadro";
import { calcolaAvvisi } from "./avvisi";
import type { Appalti, Concorrenza } from "@/lib/appalti";
import type { DatiCard } from "@/lib/card/contenuto";
import type { NotizieComune as NotizieDati } from "@/lib/notizie";
import type { Investimenti } from "@/lib/investimenti";
import type { RedditoAnno } from "@/lib/reddito";
import { parametriAnno, type Parametri } from "@/lib/parametri";
import type { CategorieComune } from "@/lib/categorie";
import type { MunicipalityDetail, NationalAverages, PeerComparison } from "./tipi";

export type { BudgetYear, MunicipalityDetail, NationalAverages, PeerComparison } from "./tipi";

// Le schede che l'utente apre con un clic arrivano quando servono: chi guarda il quadro non scarica appalti,
// PNRR, notizie, grafici e canvas.
const SpesaPerCategoria = dynamic(() => import("./SpesaPerCategoria"));
const InvestimentiComune = dynamic(() => import("./InvestimentiComune"));
const AppaltiComune = dynamic(() => import("./AppaltiComune"));
const NotizieComune = dynamic(() => import("./NotizieComune"));
const TabGrafici = dynamic(() => import("./TabGrafici"));
const TabAvvisi = dynamic(() => import("./TabAvvisi"));
const CreaCard = dynamic(() => import("../card/CreaCard"));

interface BudgetDrawerProps {
  data: MunicipalityDetail | null;
  year: number;
  nationalAvg?: NationalAverages | null;
  peerAvg?: PeerComparison | null;
  categorie?: CategorieComune | null;
  /** Reddito IRPEF dei residenti nell'anno mostrato */
  reddito?: RedditoAnno | null;
  /** P1 e P4 del DM 28/12/2018 stimati sulla cassa, tutti gli anni */
  parametri?: Parametri | null;
  /** PNRR e opere di coesione (non dipendono dall'anno: sono un quadro complessivo) */
  investimenti?: Investimenti | null;
  /** Appalti banditi dal comune, anno per anno */
  appalti?: Appalti | null;
  /** Notizie sui conti (titolo, fonte, data, link); null = mai cercate: la scheda non compare */
  notizie?: NotizieDati | null;
  /** Offerte e ribasso nelle gare, anno per anno */
  concorrenza?: Concorrenza | null;
  /** Confine del comune come tracciato SVG */
  sagoma?: string | null;
  open: boolean;
  onClose: () => void;
  /** Chiede di entrare (la stella lo usa quando non si e' dentro) */
  onChiediAccesso?: (motivo: string) => void;
}

type Tab = "quadro" | "spese" | "opere" | "appalti" | "notizie" | "grafici" | "debito";

export default function BudgetDrawer({
  data,
  year,
  nationalAvg,
  peerAvg,
  categorie,
  reddito,
  parametri,
  investimenti,
  appalti,
  notizie,
  concorrenza,
  sagoma,
  open,
  onClose,
  onChiediAccesso,
}: BudgetDrawerProps) {
  const [tab, setTab] = useState<Tab>("quadro");
  const [creaCard, setCreaCard] = useState(false);
  // Passando a un comune senza notizie la scheda non c'e' piu': si torna al quadro invece di mostrare il vuoto
  if (tab === "notizie" && !notizie) setTab("quadro");

  const id = useId();
  const idTitolo = `${id}-titolo`;
  const titolo = useRef<HTMLHeadingElement>(null);
  const schede = useRef<Map<Tab, HTMLButtonElement>>(new Map());

  // Metodo 2.0: il percentile si calcola nel gruppo fascia x regime regionale
  const gruppo = peerAvg?.gruppo_percentile ?? null;

  const corrente = useMemo(() => {
    if (!data?.history?.length) return null;
    return data.history.find((h) => h.year === year) ?? data.history[data.history.length - 1];
  }, [data, year]);

  // Cio' che serve a una card da condividere. Se l'anno mostrato non e' quello richiesto (scivola sull'ultimo
  // disponibile) i dati per anno non si mescolano: la card parla solo di anni coerenti.
  const datiCard = useMemo<DatiCard | null>(() => {
    if (!data || !corrente) return null;
    const coerente = corrente.year === year;
    return {
      voce: { istat: data.istat, name: data.name, province: data.province, region: data.region, population: data.population },
      anno: corrente.year,
      spesaPc: corrente.expenditure_pc,
      simili: coerente && peerAvg ? { fascia: peerAvg.fascia, n: peerAvg.n, expenditure_pc: peerAvg.expenditure_pc } : null,
      categorie: coerente ? (categorie ?? null) : null,
      investimenti: investimenti ?? null,
      appalti: appalti ?? null,
      concorrenza: concorrenza ?? null,
      reddito: coerente ? (reddito ?? null) : null,
      sagoma: sagoma ?? null,
    };
  }, [data, corrente, year, peerAvg, categorie, investimenti, appalti, concorrenza, reddito, sagoma]);

  /** La sorgente porta il debito? Con SIOPE (cassa) no: e' NULL su tutta la serie. */
  const haDebito = useMemo(() => (data?.history ?? []).some((h) => h.debt_total != null), [data]);
  const avvisi = useMemo(() => calcolaAvvisi(data?.history ?? [], corrente, nationalAvg, gruppo), [data, corrente, nationalAvg, gruppo]);

  const visibile = open && !!data && !!corrente;

  // Focus: all'apertura (o al cambio di comune) sul nome; alla chiusura torna a dove era prima
  const daDove = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!visibile) return;
    if (!daDove.current && document.activeElement instanceof HTMLElement) daDove.current = document.activeElement;
    // Dopo l'animazione d'ingresso il titolo esiste: un frame basta
    const t = requestAnimationFrame(() => titolo.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(t);
  }, [visibile, data?.istat]);
  useEffect(() => {
    if (visibile) return;
    const prima = daDove.current;
    daDove.current = null;
    if (prima?.isConnected) prima.focus({ preventScroll: true });
  }, [visibile]);

  // Escape chiude il pannello, ma non se e' aperta la finestra della card (che ha la sua chiusura)
  useEffect(() => {
    if (!visibile || creaCard) return;
    const tasto = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) onClose();
    };
    document.addEventListener("keydown", tasto);
    return () => document.removeEventListener("keydown", tasto);
  }, [visibile, creaCard, onClose]);

  const elenco = (
    [
      ["quadro", "Quadro"],
      ["spese", "Spese"],
      ["opere", "Opere"],
      ["appalti", "Appalti"],
      ...(notizie ? ([["notizie", "Notizie"]] as [Tab, string][]) : []),
      ["grafici", "Grafici"],
      ["debito", haDebito ? "Debito e avvisi" : "Avvisi"],
    ] as [Tab, string][]
  );

  // Modello "tabs" WAI-ARIA con attivazione automatica: la freccia sposta e seleziona
  const frecce = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = elenco.findIndex(([t]) => t === tab);
    const j =
      e.key === "ArrowRight" ? (i + 1) % elenco.length
      : e.key === "ArrowLeft" ? (i - 1 + elenco.length) % elenco.length
      : e.key === "Home" ? 0
      : e.key === "End" ? elenco.length - 1
      : -1;
    if (j < 0) return;
    e.preventDefault();
    const prossima = elenco[j][0];
    setTab(prossima);
    schede.current.get(prossima)?.focus();
  };

  return (
    <>
      {/* Chi ha chiesto al sistema di ridurre il movimento non vede il pannello scivolare */}
      <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {visibile && data && corrente && (
          <motion.aside
            key={data.istat}
            role="dialog"
            aria-modal="false"
            aria-labelledby={idTitolo}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 280, damping: 32 }}
            className="fixed inset-x-0 bottom-0 z-40 flex max-h-[84vh] flex-col rounded-t-lg border-t border-bordo bg-nebbia text-inchiostro shadow-[0_12px_40px_rgba(16,34,43,0.16)] md:inset-y-0 md:left-auto md:right-0 md:h-full md:max-h-none md:w-[440px] md:rounded-none md:rounded-tr-none md:border-l md:border-t-0"
          >
            <TestataComune
              data={data}
              corrente={corrente}
              peerAvg={peerAvg}
              gruppo={gruppo}
              sagoma={sagoma}
              idTitolo={idTitolo}
              refTitolo={titolo}
              onClose={onClose}
              onChiediAccesso={onChiediAccesso}
              onCreaCard={datiCard ? () => setCreaCard(true) : undefined}
            />

            <div role="tablist" aria-label={`Sezioni della scheda di ${data.name}`} onKeyDown={frecce} className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-bordo p-2.5">
              {elenco.map(([t, label]) => (
                <button
                  key={t}
                  ref={(el) => {
                    if (el) schede.current.set(t, el);
                    else schede.current.delete(t);
                  }}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${t}`}
                  aria-selected={tab === t}
                  aria-controls={`${id}-pannello`}
                  tabIndex={tab === t ? 0 : -1}
                  onClick={() => setTab(t)}
                  className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-md px-4 text-sm font-semibold transition ${
                    tab === t ? "bg-petrolio text-white" : "text-grigio hover:bg-bruma/30 hover:text-inchiostro"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div role="tabpanel" id={`${id}-pannello`} aria-labelledby={`${id}-tab-${tab}`} tabIndex={0} className="flex-1 space-y-4 overflow-y-auto p-4">
              {/* Le schede si scaricano al primo clic: senza questo confine React sospenderebbe la pagina intera mentre
                  arrivano, e il focus della tastiera finirebbe sul body */}
              <Suspense fallback={<p className="text-sm text-grigio">Caricamento…</p>}>
              {tab === "quadro" && <TabQuadro corrente={corrente} haDebito={haDebito} nationalAvg={nationalAvg} peerAvg={peerAvg} reddito={reddito} parametri={corrente ? parametriAnno(parametri, corrente.year) : null} />}
              {tab === "spese" && <SpesaPerCategoria categorie={categorie ?? null} year={corrente.year} />}
              {tab === "opere" && <InvestimentiComune inv={investimenti ?? null} />}
              {tab === "appalti" && <AppaltiComune appalti={appalti ?? null} concorrenza={concorrenza ?? null} anno={corrente.year} />}
              {tab === "notizie" && <NotizieComune notizie={notizie ?? null} />}
              {tab === "grafici" && <TabGrafici storico={data.history} haDebito={haDebito} />}
              {tab === "debito" && <TabAvvisi storico={data.history} haDebito={haDebito} avvisi={avvisi} />}
              </Suspense>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
      </MotionConfig>
      {open && creaCard && datiCard && <CreaCard key={datiCard.voce.istat} dati={datiCard} onClose={() => setCreaCard(false)} />}
    </>
  );
}
