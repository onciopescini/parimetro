"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { FASCE } from "@/lib/chat/fasce";
import { leggi, URL_DATI } from "@/lib/dati";
import { slugComune } from "@/lib/pagina/comune";
import { csvTabella, filtraOrdina, type Colonna, type Filtri, type RigaTabella } from "@/lib/tabella";

const PER_PAGINA = 50;
const CAMPO = "mt-1 block w-full rounded-lg border border-[var(--color-bordo)] bg-white px-3 py-2.5 text-base text-inchiostro";
const BOTTONE = "inline-flex min-h-11 items-center rounded-lg border border-[var(--color-bordo)] bg-carta px-4 text-base font-semibold disabled:opacity-40";

// useGrouping "always": in italiano Intl non metterebbe il punto nei numeri di quattro cifre (9834)
const n0 = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0, useGrouping: "always" });
const euro = (v: number | null | undefined) => (v == null ? "n.d." : `${n0.format(v)} €`);
const mln = (v: number | null | undefined) =>
  v == null ? "n.d." : Math.abs(v) >= 1e6 ? `${new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1, useGrouping: "always" }).format(v / 1e6)} mln €` : euro(v);

const perc = (v: number | null | undefined) =>
  v == null ? "n.d." : `${new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(v)}%`;

const COLONNE: { k: Colonna; label: string; num: boolean; mostra: (r: RigaTabella) => string }[] = [
  { k: "name", label: "Comune", num: false, mostra: (r) => r.name },
  { k: "province", label: "Provincia", num: false, mostra: (r) => r.province },
  { k: "population", label: "Abitanti", num: true, mostra: (r) => n0.format(r.population) },
  { k: "revenue_pc", label: "Entrate per ab.", num: true, mostra: (r) => euro(r.revenue_pc) },
  { k: "expenditure_pc", label: "Spese per ab.", num: true, mostra: (r) => euro(r.expenditure_pc) },
  { k: "surplus_deficit", label: "Saldo di cassa", num: true, mostra: (r) => mln(r.surplus_deficit) },
  { k: "fhi", label: "Percentile", num: true, mostra: (r) => (r.fhi == null ? "n.d." : String(r.fhi)) },
  { k: "reddito_medio", label: "Reddito medio", num: true, mostra: (r) => euro(r.reddito_medio) },
  { k: "spese_rigide", label: "Spese rigide", num: true, mostra: (r) => perc(r.spese_rigide) },
  { k: "servizio_debito", label: "Servizio debito", num: true, mostra: (r) => perc(r.servizio_debito) },
];
const CHIAVI = COLONNE.map((c) => c.k);

export default function Tabella() {
  const p = useSearchParams();
  const [anni, setAnni] = useState<number[]>([]);
  const [anno, setAnno] = useState<number | null>(p.get("anno") ? Number(p.get("anno")) : null);
  const [righe, setRighe] = useState<{ anno: number; righe: RigaTabella[] } | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [f, setF] = useState<Filtri>(() => ({
    testo: p.get("q") ?? "",
    regione: p.get("regione"),
    fascia: p.get("fascia"),
    ordina: CHIAVI.includes(p.get("ordina") as Colonna) ? (p.get("ordina") as Colonna) : "name",
    verso: p.get("verso") === "desc" ? "desc" : "asc",
  }));
  const [pagina, setPagina] = useState(0);

  useEffect(() => {
    leggi<number[]>(`${URL_DATI}/anni.json`).then(setAnni, (e: Error) => setErrore(e.message));
  }, []);
  const annoUsato = anno && anni.includes(anno) ? anno : (anni[anni.length - 1] ?? null);

  useEffect(() => {
    if (!annoUsato) return;
    let vivo = true;
    leggi<RigaTabella[]>(`${URL_DATI}/tabella-${annoUsato}.json`).then(
      (r) => vivo && setRighe({ anno: annoUsato, righe: r }),
      (e: Error) => vivo && setErrore(e.message),
    );
    return () => {
      vivo = false;
    };
  }, [annoUsato]);

  // L'indirizzo conserva filtri e ordinamento: si puo' salvare o mandare
  useEffect(() => {
    const q = new URLSearchParams();
    if (annoUsato) q.set("anno", String(annoUsato));
    if (f.testo) q.set("q", f.testo);
    if (f.regione) q.set("regione", f.regione);
    if (f.fascia) q.set("fascia", f.fascia);
    if (f.ordina !== "name") q.set("ordina", f.ordina);
    if (f.verso !== "asc") q.set("verso", f.verso);
    window.history.replaceState(null, "", `?${q.toString()}`);
  }, [f, annoUsato]);

  const tutte = righe?.anno === annoUsato ? righe.righe : null;
  const regioni = useMemo(() => [...new Set((tutte ?? []).map((r) => r.region))].sort((a, b) => a.localeCompare(b, "it")), [tutte]);
  const mostrate = useMemo(() => (tutte ? filtraOrdina(tutte, f) : []), [tutte, f]);
  const pagine = Math.max(1, Math.ceil(mostrate.length / PER_PAGINA));
  const pag = Math.min(pagina, pagine - 1);
  const visibili = mostrate.slice(pag * PER_PAGINA, (pag + 1) * PER_PAGINA);

  const cambia = (x: Partial<Filtri>) => {
    setF((v) => ({ ...v, ...x }));
    setPagina(0);
  };
  const ordinaPer = (k: Colonna) =>
    cambia(f.ordina === k ? { verso: f.verso === "asc" ? "desc" : "asc" } : { ordina: k, verso: COLONNE.find((c) => c.k === k)!.num ? "desc" : "asc" });

  const scarica = () => {
    if (!annoUsato) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csvTabella(mostrate, annoUsato)], { type: "text/csv;charset=utf-8" }));
    a.download = `parimetro-comuni-${annoUsato}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (errore)
    return (
      <p role="alert" className="mt-8 text-red-700">
        Non riesco a caricare i dati: {errore}
      </p>
    );

  return (
    <div className="mt-8">
      <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5" role="search" aria-label="Filtra i comuni" onSubmit={(e) => e.preventDefault()}>
        <label className="font-semibold lg:col-span-2">
          Cerca
          <input className={CAMPO} value={f.testo} onChange={(e) => cambia({ testo: e.target.value })} placeholder="Comune, provincia o codice ISTAT" />
        </label>
        <label className="font-semibold">
          Regione
          <select className={CAMPO} value={f.regione ?? ""} onChange={(e) => cambia({ regione: e.target.value || null })}>
            <option value="">Tutte</option>
            {regioni.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          Fascia di popolazione
          <select className={CAMPO} value={f.fascia ?? ""} onChange={(e) => cambia({ fascia: e.target.value || null })}>
            <option value="">Tutte</option>
            {FASCE.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="font-semibold">
          Anno
          <select className={CAMPO} value={annoUsato ?? ""} onChange={(e) => setAnno(Number(e.target.value))}>
            {[...anni].reverse().map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {/* Annunciato dai lettori di schermo a ogni cambio di filtro */}
        <p aria-live="polite" className="text-base text-grigio">
          {tutte ? `${n0.format(mostrate.length)} comuni${mostrate.length > PER_PAGINA ? `, pagina ${pag + 1} di ${pagine}` : ""}` : "Caricamento…"}
        </p>
        <button type="button" className={BOTTONE} onClick={scarica} disabled={!mostrate.length}>
          Scarica CSV ({n0.format(mostrate.length)} righe)
        </button>
      </div>

      <div className="mt-3 overflow-x-auto rounded-lg border border-[var(--color-bordo)] bg-carta" tabIndex={0} aria-label="Tabella dei comuni, scorrevole">
        <table className="w-full border-collapse text-base tabular-nums">
          <caption className="sr-only">
            Comuni {annoUsato}, ordinati per {COLONNE.find((c) => c.k === f.ordina)?.label} {f.verso === "asc" ? "crescente" : "decrescente"}. Le
            intestazioni sono pulsanti per cambiare ordinamento.
          </caption>
          <thead>
            <tr className="border-b border-[var(--color-bordo)]">
              {COLONNE.map((c) => (
                <th
                  key={c.k}
                  scope="col"
                  aria-sort={f.ordina === c.k ? (f.verso === "asc" ? "ascending" : "descending") : "none"}
                  className={`px-3 py-2 text-sm font-semibold uppercase tracking-wide text-grigio ${c.num ? "text-right" : "text-left"}`}
                >
                  <button type="button" onClick={() => ordinaPer(c.k)} className="inline-flex min-h-11 items-center gap-1 uppercase hover:text-inchiostro">
                    {c.label}
                    <span aria-hidden>{f.ordina === c.k ? (f.verso === "asc" ? "▲" : "▼") : ""}</span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibili.map((r) => (
              <tr key={r.istat} className="border-b border-[var(--color-bordo)] last:border-0">
                {COLONNE.map((c) =>
                  c.k === "name" ? (
                    <th key={c.k} scope="row" className="px-3 py-2 text-left font-semibold">
                      {/* <a> e non <Link>: la scheda e' una Pages Function, non una pagina di Next */}
                      <a href={`/comune/${slugComune(r.name, r.istat)}`} className="underline decoration-grigio underline-offset-2">
                        {r.name}
                      </a>
                    </th>
                  ) : (
                    <td key={c.k} className={`px-3 py-2 ${c.num ? "text-right" : "text-left"}`}>
                      {c.mostra(r)}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagine > 1 && (
        <nav className="mt-4 flex items-center gap-3" aria-label="Pagine della tabella">
          <button type="button" className={BOTTONE} onClick={() => setPagina(pag - 1)} disabled={pag === 0}>
            Precedenti
          </button>
          <span className="text-base text-grigio">
            {pag + 1} / {pagine}
          </span>
          <button type="button" className={BOTTONE} onClick={() => setPagina(pag + 1)} disabled={pag >= pagine - 1}>
            Successivi
          </button>
        </nav>
      )}
    </div>
  );
}
