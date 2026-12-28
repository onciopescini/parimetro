"use client";

// Il pannello a sinistra della mappa: ricerca, anno, metriche, pro capite, livello di dettaglio, classifiche,
// tabella, account e guida.
import Link from "next/link";
import type { ReactNode } from "react";
import { Trophy, UserRound } from "lucide-react";
import Marchio from "@/components/Marchio";
import { METRIC_LABELS, type MetricKey } from "@/components/map/metriche";

// "debt" resta fuori: i dati SIOPE sono di cassa e non conoscono lo stock di indebitamento, quindi la metrica darebbe
// una mappa piatta. Torna qui il giorno in cui entrano i rendiconti di competenza.
export const METRICS: MetricKey[] = ["expenditure", "revenue", "surplus", "fhi", "income"];

/** Una metrica letta dalla URL vale solo se esiste: un link vecchio o storpiato non deve rompere la mappa. */
export function metricaDa(v: string | null, predefinita: MetricKey): MetricKey {
  return v && (METRICS as string[]).includes(v) ? (v as MetricKey) : predefinita;
}

const bottone = "w-full rounded-md border px-2 py-1.5 text-xs transition-colors";
const acceso = "border-petrolio bg-petrolio text-white";
const spento = "border-bordo bg-carta text-inchiostro hover:bg-bruma/30";

function SceltaMetrica({ id, etichetta, valore, onCambia, className }: { id: string; etichetta: string; valore: MetricKey; onCambia: (m: MetricKey) => void; className: string }) {
  return (
    <>
      <label className={`${className} block text-xs uppercase tracking-wider text-grigio`} htmlFor={id}>
        {etichetta}
      </label>
      <select
        id={id}
        value={valore}
        onChange={(e) => onCambia(e.target.value as MetricKey)}
        className="mt-1 w-full rounded-md border border-bordo bg-carta px-2 py-1 text-xs text-inchiostro"
      >
        {METRICS.map((m) => (
          <option key={m} value={m}>
            {METRIC_LABELS[m]}
          </option>
        ))}
      </select>
    </>
  );
}

export interface PropsPannello {
  /** Nascosto: le classifiche occupano lo stesso posto */
  nascosto: boolean;
  /** Su mobile il drawer copre tutto: il pannello si toglie */
  drawerAperto: boolean;
  ricerca: ReactNode;
  years: number[];
  year: number;
  setYear: (y: number) => void;
  heightMetric: MetricKey;
  setHeightMetric: (m: MetricKey) => void;
  colorMetric: MetricKey;
  setColorMetric: (m: MetricKey) => void;
  perCapita: boolean;
  setPerCapita: (f: (v: boolean) => boolean) => void;
  comuniOvunque: boolean;
  setComuniOvunque: (f: (v: boolean) => boolean) => void;
  annoTabella: number;
  onClassifiche: () => void;
  onGuida: () => void;
  /** null: account non disponibile (o in attesa) e bottone nascosto */
  account: { dentro: boolean; onClick: () => void } | null;
}

export default function PannelloControlli(p: PropsPannello) {
  return (
    <div
      className={`pointer-events-auto absolute left-4 top-4 max-h-[calc(100dvh-9rem)] w-64 overflow-y-auto rounded-md border border-bordo bg-nebbia p-3 text-inchiostro ${
        p.nascosto ? "hidden" : p.drawerAperto ? "hidden md:block" : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <h1>
          <Link href="/" className="inline-flex min-h-8 items-center" aria-label="Parimetro, torna alla home">
            <Marchio piccolo />
          </Link>
        </h1>
        <span className="text-xs uppercase tracking-wider text-grigio">3D</span>
      </div>

      <p className="mt-1 text-xs leading-snug text-grigio">Confini e popolazione ISTAT · importi SIOPE.</p>

      {/* I dati SIOPE sono di cassa, non di competenza: dirlo è doveroso, perché "avanzo" qui significa saldo di
          cassa e non risultato di amministrazione. */}
      <p className="mt-1 text-xs leading-snug text-inchiostro">
        Contabilità di cassa: incassi e pagamenti, non accertamenti e impegni.
      </p>

      {p.ricerca}

      <label className="mt-3 block text-xs uppercase tracking-wider text-grigio">Esercizio</label>
      <div className="mt-1 flex flex-wrap gap-1">
        {p.years.map((y) => (
          <button
            key={y}
            onClick={() => p.setYear(y)}
            className={`rounded-md px-2 py-1 text-xs transition-colors ${
              y === p.year ? "bg-petrolio text-white" : "text-grigio hover:bg-bruma/30 hover:text-inchiostro"
            }`}
          >
            {y}
          </button>
        ))}
      </div>

      <div data-guida="metriche">
        <SceltaMetrica id="height-metric" etichetta="Altezza" valore={p.heightMetric} onCambia={p.setHeightMetric} className="mt-3" />
        <SceltaMetrica id="color-metric" etichetta="Colore" valore={p.colorMetric} onCambia={p.setColorMetric} className="mt-2" />
      </div>

      <button data-guida="procapite" onClick={() => p.setPerCapita((v) => !v)} className={`mt-3 ${bottone} ${p.perCapita ? acceso : spento}`}>
        {p.perCapita ? "Valori pro capite" : "Valori assoluti"}
      </button>
      {(p.heightMetric === "income" || p.colorMetric === "income") && (
        <p className="mt-1.5 text-xs leading-snug text-grigio">
          Il reddito è l&apos;imponibile IRPEF medio per contribuente, non cambia con pro capite/assoluti. Grigio: dato
          non disponibile.
        </p>
      )}

      <button onClick={() => p.setComuniOvunque((v) => !v)} className={`mt-1.5 ${bottone} ${p.comuniOvunque ? acceso : spento}`}>
        {/* Niente conteggio cablato: cambia a ogni import dell'ETL (fusioni e soppressioni di comuni). */}
        {p.comuniOvunque ? "Tutti i comuni" : "107 province"}
      </button>

      <button
        data-guida="classifiche"
        onClick={p.onClassifiche}
        className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-bordo bg-carta px-2 py-1.5 text-xs text-inchiostro transition-colors hover:bg-bruma/30"
      >
        <Trophy size={12} /> Classifiche
      </button>

      {/* Alternativa accessibile alla mappa: gli stessi dati in una tabella ordinabile */}
      <a
        href={`/tabella?anno=${p.annoTabella}`}
        className="mt-1.5 flex min-h-9 w-full items-center justify-center gap-1.5 rounded-md border border-bordo bg-carta px-2 py-1.5 text-xs text-inchiostro transition-colors hover:bg-bruma/30"
      >
        Vista a tabella
      </a>

      {p.account && (
        <button
          onClick={p.account.onClick}
          className="mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-md border border-bordo bg-carta px-2 py-2 text-sm font-semibold text-inchiostro transition-colors hover:bg-bruma/30"
        >
          <UserRound size={14} /> {p.account.dentro ? "Il mio spazio" : "Accedi (facoltativo)"}
        </button>
      )}

      <button
        onClick={p.onGuida}
        className="mt-1.5 w-full rounded-md px-2 py-1.5 text-xs font-semibold text-petrolio underline underline-offset-2 hover:bg-bruma/30"
      >
        Come si legge
      </button>

      <p className="mt-3 text-xs leading-snug text-grigio">
        Trascina per ruotare · rotella per lo zoom · clicca un comune per il dettaglio. In modalità province il
        passaggio ai comuni scatta a zoom 6.3.
      </p>
    </div>
  );
}
