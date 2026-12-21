"use client";

// Spese rigide e servizio del debito: P1 e P4 del DM 28/12/2018 stimati sulla cassa. Non e' l'esito del controllo
// ministeriale (che si fa sul rendiconto): e' un segnale da verificare, e la scheda lo dice prima del numero.

import { FRASE_POSIZIONE, posizione, type parametriAnno } from "@/lib/parametri";
import { eur, num } from "./formato";

type Dati = NonNullable<ReturnType<typeof parametriAnno>>;

function Riga({ nome, valore, soglia, mediana }: { nome: string; valore: number | null; soglia: number; mediana: number | null | undefined }) {
  const pos = posizione(valore, soglia);
  if (valore == null || pos == null) return null;
  const v = Number(valore);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-inchiostro">{nome}</span>
        <span className="font-semibold text-inchiostro">{num(v)}%</span>
      </div>
      {/* Barra su una scala fino al doppio della soglia, con la soglia segnata */}
      <div className="relative mt-1 h-2.5 overflow-hidden rounded-full bg-sabbia/50" aria-hidden>
        <div className="h-full rounded-full bg-mirtillo" style={{ width: `${Math.min(100, (v / (soglia * 2)) * 100)}%` }} />
        <div className="absolute inset-y-0 left-1/2 w-0.5 bg-inchiostro" />
      </div>
      <div className="mt-1 text-xs text-grigio">
        Soglia {soglia}%: {FRASE_POSIZIONE[pos]}
        {mediana != null && <> · mediana dei comuni {num(Number(mediana))}%</>}
      </div>
    </div>
  );
}

export default function ParametriComune({ dati }: { dati: Dati | null }) {
  if (!dati) return null;
  const { valori, soglie, nazionali, anno } = dati;
  if (valori.spese_rigide == null && !valori.incassi_incompleti) return null;

  return (
    <section className="space-y-2 rounded-3xl border border-[var(--color-bordo)] bg-carta p-3" aria-label="Parametri ministeriali stimati sulla cassa">
      <h3 className="text-xs uppercase tracking-wider text-grigio">Spese rigide e debito · {anno}</h3>
      <p className="text-xs leading-snug text-grigio">
        Due degli otto parametri del {soglie.decreto} sugli enti strutturalmente deficitari, stimati sui pagamenti e
        sugli incassi di cassa. I valori ufficiali si calcolano sul rendiconto e possono differire di alcuni punti.
      </p>

      {valori.incassi_incompleti ? (
        <p className="rounded-2xl bg-limone/30 px-2 py-1.5 text-xs leading-snug text-inchiostro">
          Per il {anno} gli incassi correnti trasmessi a SIOPE sono incompleti: le spese rigide supererebbero tutte
          le entrate correnti. I due rapporti non sono calcolabili.
        </p>
      ) : (
        <>
          <Riga
            nome="Spese rigide su entrate correnti (P1)"
            valore={valori.spese_rigide}
            soglia={soglie.spese_rigide}
            mediana={nazionali?.mediana_spese_rigide}
          />
          <Riga
            nome="Interessi e rimborso prestiti su entrate correnti (P4)"
            valore={valori.servizio_debito}
            soglia={soglie.servizio_debito}
            mediana={nazionali?.mediana_servizio_debito}
          />
        </>
      )}

      {valori.debito_pagato_pc != null && (
        <p className="text-xs leading-snug text-inchiostro">
          Interessi e rate dei prestiti pagati nell&apos;anno: <strong>{eur(valori.debito_pagato_pc)}</strong> per abitante.
          Il debito residuo non è nei dati di cassa.
        </p>
      )}
      <p className="text-xs leading-snug text-grigio">
        Spese rigide: personale, IRAP, interessi e rimborso dei prestiti. Restano fuori il ripiano del disavanzo e il
        fondo pluriennale vincolato, che non passano dalla cassa. Un parametro oltre la soglia non rende il comune
        deficitario: servono almeno quattro parametri su otto, verificati sul rendiconto.
      </p>
    </section>
  );
}
