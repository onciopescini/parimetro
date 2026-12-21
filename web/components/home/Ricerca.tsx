"use client";

// La ricerca in testa alla home: nome del comune o codice ISTAT, risultati sotto.
// Ogni risultato porta alla scheda del comune (testo e tabelle) e, a parte, alla mappa.

import { useEffect, useId, useState } from "react";
import { cerca, type VoceIndice } from "@/lib/dati";
import { slugComune } from "@/lib/pagina/comune";

const num = new Intl.NumberFormat("it-IT", { useGrouping: "always" });

export default function Ricerca({ nComuni, anni }: { nComuni: number; anni: string }) {
  const id = useId();
  const [q, setQ] = useState("");
  const [voci, setVoci] = useState<VoceIndice[]>([]);
  const [errore, setErrore] = useState(false);

  useEffect(() => {
    let valida = true;
    const t = setTimeout(() => {
      cerca(q, 8)
        .then((r) => valida && (setVoci(r), setErrore(false)))
        .catch(() => valida && setErrore(true));
    }, 120);
    return () => {
      valida = false;
      clearTimeout(t);
    };
  }, [q]);

  return (
    <div role="search">
      <label htmlFor={id} className="block text-base font-semibold">
        Cerca un comune
      </label>
      <input
        id={id}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Nome del comune o codice ISTAT, per esempio Campobasso o 070006"
        autoComplete="off"
        className="mt-2 block min-h-14 w-full rounded-md border border-grigio/50 bg-carta px-4 text-lg placeholder:text-grigio/70 focus:border-mirtillo"
        aria-describedby={`${id}-nota`}
      />
      <p id={`${id}-nota`} className="mt-2 text-sm text-grigio">
        {num.format(nComuni)} comuni · esercizi {anni} · dati di cassa SIOPE
      </p>
      {errore && <p className="mt-3 text-base">L&apos;elenco dei comuni non si è caricato. Riprova tra poco.</p>}
      {voci.length > 0 && (
        <ul className="mt-3 divide-y divide-[var(--color-bordo)] rounded-md border border-[var(--color-bordo)] bg-carta">
          {voci.map((v) => (
            <li key={v.istat} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
              <a href={`/comune/${slugComune(v.name, v.istat)}`} className="inline-flex min-h-11 items-center font-semibold text-mirtillo underline underline-offset-2">
                {v.name}
              </a>
              <span className="text-sm text-grigio">
                {v.province} · {num.format(v.population)} ab. · ISTAT {v.istat} ·{" "}
                <a href={`/mappa?comune=${v.istat}`} className="underline underline-offset-2 hover:text-inchiostro">
                  sulla mappa
                </a>
              </span>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && voci.length === 0 && !errore && <p className="mt-3 text-base text-grigio">Nessun comune trovato.</p>}
    </div>
  );
}
