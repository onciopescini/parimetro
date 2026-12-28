"use client";

// Testata del pannello: nome, dove si trova, percentile, chiusura, link alla scheda e azioni (salva, immagine, condividi).
import type { Ref } from "react";
import { Landmark, MapPin, Star, Users, X } from "lucide-react";
import Condividi from "../viralita/Condividi";
import { slugComune } from "@/lib/pagina/comune";
import { account, useAccount } from "@/lib/account/client";
import { Sagoma } from "@/components/Righello";
import { num } from "./formato";
import type { BudgetYear, MunicipalityDetail, PeerComparison } from "./tipi";

const LINK = "inline-flex min-h-11 items-center underline decoration-grigio underline-offset-2 hover:text-inchiostro";
const AZIONE =
  "inline-flex min-h-11 items-center gap-2 rounded-md border border-bordo bg-carta px-4 text-sm font-semibold text-inchiostro transition hover:bg-bruma/30";

interface Props {
  data: MunicipalityDetail;
  corrente: BudgetYear;
  peerAvg?: PeerComparison | null;
  gruppo: string | null;
  sagoma?: string | null;
  idTitolo: string;
  refTitolo: Ref<HTMLHeadingElement>;
  onClose: () => void;
  onChiediAccesso?: (motivo: string) => void;
  /** Presente solo se c'e' una card da creare */
  onCreaCard?: () => void;
}

export default function TestataComune({ data, corrente, peerAvg, gruppo, sagoma, idTitolo, refTitolo, onClose, onChiediAccesso, onCreaCard }: Props) {
  const acc = useAccount();
  const slug = slugComune(data.name, data.istat);
  const salvato = acc.comuni.some((c) => c.istat === data.istat);
  const spiegaPercentile =
    gruppo && peerAvg?.n_gruppo
      ? `Percentile fra i ${num(peerAvg.n_gruppo)} comuni del gruppo «${gruppo}»: meglio del ${corrente.fhi ?? "—"}% di loro, su autonomia finanziaria e saldo di gestione (al netto dei prestiti). Metodo 2.0.1.`
      : "Posizione del comune nel suo gruppo di confronto (fascia di popolazione e regime regionale), da 0 a 100.";

  return (
    <header className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-bordo p-4">
      <Sagoma tracciato={sagoma} lato={56} />
      <div className="min-w-0 flex-1">
        {/* tabIndex -1: all'apertura il focus arriva qui, cosi' chi usa un lettore di schermo sente il nome del comune */}
        <h2 id={idTitolo} ref={refTitolo} tabIndex={-1} className="font-display text-3xl font-semibold leading-tight outline-none">
          {data.name}
        </h2>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-grigio">
          <span className="inline-flex items-center gap-1">
            <MapPin size={12} aria-hidden /> {data.province} · {data.region}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users size={12} aria-hidden /> {num(data.population)} ab.
          </span>
          <span className="inline-flex items-center gap-1">
            <Landmark size={12} aria-hidden /> Esercizio {corrente.year}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {/* Neutro di proposito: un colore da semaforo farebbe leggere la posizione come un voto */}
        <div title={spiegaPercentile} className="rounded-md border border-bordo bg-carta px-3 py-1.5 text-center text-inchiostro">
          <div className="font-display text-xl font-bold leading-none" aria-hidden>
            {corrente.fhi != null ? `${corrente.fhi}°` : "—"}
          </div>
          <div className="text-xs text-grigio" aria-hidden>
            percentile
          </div>
          <span className="sr-only">{corrente.fhi != null ? `${corrente.fhi}° percentile. ${spiegaPercentile}` : "Percentile non disponibile."}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi il pannello (Esc)"
          className="grid size-12 place-items-center rounded-full text-grigio transition hover:bg-bruma/30 hover:text-inchiostro"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      <nav aria-label="Altre viste del comune" className="flex w-full flex-wrap gap-x-4 text-sm text-grigio">
        {/* la stessa scheda come pagina leggibile e condivisibile (testo, non mappa) */}
        <a href={`/comune/${slug}`} target="_blank" rel="noopener" className={LINK}>
          Pagina del comune
        </a>
        <a href={`/comune/${slug}.csv`} download className={LINK}>
          Scarica CSV
        </a>
        <a href={`/confronta?c=${data.istat}`} className={LINK}>
          Confronta con altri
        </a>
        <a href={`/segnala?comune=${encodeURIComponent(data.name)}`} target="_blank" rel="noopener" className={LINK}>
          Segnala un errore
        </a>
      </nav>
      <div className="flex w-full flex-wrap items-center gap-2">
        {acc.stato !== "assente" && acc.stato !== "attesa" && (
          <button
            type="button"
            onClick={async () => {
              if (acc.stato !== "dentro") return onChiediAccesso?.("Per salvare questo comune e ritrovarlo su ogni dispositivo.");
              if (salvato) await account.togli(data.istat);
              else await account.salva(data.istat, data.name, data.history.length ? data.history[data.history.length - 1].year : null);
            }}
            aria-pressed={salvato}
            className={AZIONE}
          >
            <Star size={16} className={salvato ? "fill-petrolio text-inchiostro" : ""} aria-hidden />
            {salvato ? "Salvato" : "Salva il comune"}
          </button>
        )}
        {onCreaCard && (
          <button type="button" onClick={onCreaCard} className={AZIONE}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
            </svg>
            Immagine da condividere
          </button>
        )}
        <div>
          <Condividi testo={`${data.name}: come spende il comune, con i dati ufficiali.`} url={`https://parimetro.it/comune/${slug}`} etichetta="Condividi" compatto />
        </div>
      </div>
    </header>
  );
}
