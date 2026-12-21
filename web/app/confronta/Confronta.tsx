"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { anniDisponibili, csvConfronto, leggiScelta, MAX_COMUNI, righeConfronto, scriviScelta, type Riga, type Scheda } from "@/lib/confronta";
import { cerca, leggi, URL_DATI, type VoceIndice } from "@/lib/dati";
import { slugComune, type DatiComune } from "@/lib/pagina/comune";

const CAMPO = "mt-1 w-full rounded-lg border border-[var(--color-bordo)] bg-white px-4 py-3 text-lg text-inchiostro";
const BOTTONE = "inline-flex min-h-11 items-center rounded-lg border border-[var(--color-bordo)] bg-carta px-4 text-base font-semibold";

const n0 = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 0 });
const n1 = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 1 });

function formato(v: number | string | null, unita: Riga["unita"]): string {
  if (v == null) return "n.d.";
  if (typeof v === "string") return v;
  if (unita === "%") return `${n1.format(v)}%`;
  if (unita === "euro" && Math.abs(v) >= 1e6) return `${n1.format(v / 1e6)} mln €`;
  if (unita === "euro" || unita === "euro per abitante") return `${n0.format(v)} €`;
  return n0.format(v);
}

export default function Confronta() {
  const params = useSearchParams();
  const [scelti, setScelti] = useState<string[]>(() => leggiScelta(params.get("c")));
  const [schede, setSchede] = useState<Map<string, Scheda>>(new Map());
  const [errore, setErrore] = useState<string | null>(null);
  const [anno, setAnno] = useState<number | null>(params.get("anno") ? Number(params.get("anno")) : null);
  const [q, setQ] = useState("");
  const [proposte, setProposte] = useState<VoceIndice[]>([]);
  const [copiato, setCopiato] = useState(false);
  const idCerca = useId();

  // Carica le schede dei comuni scelti che non sono ancora in memoria
  useEffect(() => {
    const mancanti = scelti.filter((i) => !schede.has(i));
    if (!mancanti.length) return;
    let vivo = true;
    Promise.all(
      mancanti.map(async (istat) => {
        const [voce] = await cerca(istat, 1);
        if (!voce || voce.istat !== istat) throw new Error(`Comune ${istat} non trovato`);
        return { voce, dati: await leggi<DatiComune>(`${URL_DATI}/comune/${istat}.json`) };
      }),
    )
      .then((nuove) => {
        if (!vivo) return;
        setSchede((prima) => {
          const m = new Map(prima);
          for (const s of nuove) m.set(s.voce.istat, s);
          return m;
        });
      })
      .catch((e: Error) => vivo && setErrore(e.message));
    return () => {
      vivo = false;
    };
  }, [scelti, schede]);

  // L'indirizzo segue la scelta: si puo' copiare e mandare a un collega
  useEffect(() => {
    const p = new URLSearchParams();
    if (scelti.length) p.set("c", scriviScelta(scelti));
    if (anno) p.set("anno", String(anno));
    window.history.replaceState(null, "", p.size ? `?${p.toString()}` : window.location.pathname);
  }, [scelti, anno]);

  useEffect(() => {
    let vivo = true;
    if (q.trim().length < 2) return;
    cerca(q, 8).then((r) => vivo && setProposte(r.filter((v) => !scelti.includes(v.istat))));
    return () => {
      vivo = false;
    };
  }, [q, scelti]);

  // Sotto i due caratteri non si cerca: le proposte vecchie non si mostrano
  const visibili = q.trim().length < 2 ? [] : proposte;
  const pronte = useMemo(() => scelti.map((i) => schede.get(i)).filter((s): s is Scheda => !!s), [scelti, schede]);
  const anni = useMemo(() => anniDisponibili(pronte), [pronte]);
  const annoUsato = anno && anni.includes(anno) ? anno : (anni[0] ?? null);
  const righe = useMemo(() => (annoUsato ? righeConfronto(pronte, annoUsato) : []), [pronte, annoUsato]);

  const aggiungi = useCallback((v: VoceIndice) => {
    setScelti((s) => (s.includes(v.istat) || s.length >= MAX_COMUNI ? s : [...s, v.istat]));
    setQ("");
    setProposte([]);
  }, []);
  const togli = (istat: string) => setScelti((s) => s.filter((x) => x !== istat));

  const scarica = () => {
    if (!annoUsato) return;
    const blob = new Blob([csvConfronto(pronte, annoUsato, righe)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `parimetro-confronto-${annoUsato}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const copia = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopiato(true);
    setTimeout(() => setCopiato(false), 2000);
  };

  const pieno = scelti.length >= MAX_COMUNI;

  return (
    <div className="mt-8">
      <div className="relative">
        <label htmlFor={idCerca} className="block font-semibold">
          Aggiungi un comune <span className="font-normal text-grigio">({scelti.length} di {MAX_COMUNI})</span>
        </label>
        <input
          id={idCerca}
          className={CAMPO}
          value={q}
          disabled={pieno}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && visibili[0]) aggiungi(visibili[0]);
          }}
          placeholder={pieno ? "Hai già scelto 10 comuni" : "Nome del comune o codice ISTAT"}
          autoComplete="off"
          role="combobox"
          aria-expanded={visibili.length > 0}
          aria-controls={`${idCerca}-lista`}
        />
        {visibili.length > 0 && (
          <ul id={`${idCerca}-lista`} role="listbox" className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-[var(--color-bordo)] bg-white shadow-lg">
            {visibili.map((v) => (
              <li key={v.istat} role="option" aria-selected={false}>
                <button type="button" className="flex min-h-11 w-full items-center justify-between px-4 text-left hover:bg-crema" onClick={() => aggiungi(v)}>
                  <span className="font-semibold">{v.name}</span>
                  <span className="text-sm text-grigio">
                    {v.province}, {n0.format(v.population)} ab.
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {scelti.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Comuni scelti">
          {scelti.map((i) => {
            const s = schede.get(i);
            return (
              <li key={i} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--color-bordo)] bg-carta pl-3 pr-1 text-base">
                {s ? s.voce.name : i}
                <button type="button" onClick={() => togli(i)} className="inline-flex size-9 items-center justify-center rounded-md hover:bg-crema" aria-label={`Togli ${s?.voce.name ?? i}`}>
                  ×
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {errore && (
        <p role="alert" className="mt-4 text-base text-red-700">
          {errore}
        </p>
      )}

      {pronte.length < 2 ? (
        <p className="mt-8 text-grigio">Scegli almeno due comuni per vedere il confronto.</p>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap items-end gap-3">
            <label className="font-semibold">
              Anno
              <select className={`${CAMPO} w-32`} value={annoUsato ?? ""} onChange={(e) => setAnno(Number(e.target.value))}>
                {anni.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className={BOTTONE} onClick={scarica}>
              Scarica CSV
            </button>
            <button type="button" className={BOTTONE} onClick={copia}>
              {copiato ? "Link copiato" : "Copia il link"}
            </button>
            <button type="button" className={BOTTONE} onClick={() => window.print()}>
              Stampa
            </button>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--color-bordo)] bg-carta" tabIndex={0} aria-label="Tabella del confronto, scorrevole">
            <table className="w-full border-collapse text-base tabular-nums">
              <caption className="px-4 py-3 text-left text-sm text-grigio">
                Confronto {annoUsato}: dati di cassa SIOPE (incassi e pagamenti). «n.d.» vuol dire che il dato non c&apos;è.
              </caption>
              <thead>
                <tr className="border-b border-[var(--color-bordo)]">
                  <th scope="col" className="sticky left-0 bg-carta px-4 py-3 text-left text-sm font-semibold uppercase tracking-wide text-grigio">
                    Indicatore
                  </th>
                  {pronte.map((s) => (
                    <th key={s.voce.istat} scope="col" className="px-4 py-3 text-right align-bottom font-semibold">
                      <a href={`/comune/${slugComune(s.voce.name, s.voce.istat)}`} className="underline decoration-grigio underline-offset-2">
                        {s.voce.name}
                      </a>
                      <span className="block text-sm font-normal text-grigio">{s.voce.province}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {righe.map((r) => (
                  <tr key={r.id} className="border-b border-[var(--color-bordo)] last:border-0">
                    <th scope="row" className="sticky left-0 bg-carta px-4 py-2 text-left font-normal">
                      {r.etichetta}
                      {r.nota && <span className="block text-sm text-grigio">{r.nota}</span>}
                    </th>
                    {r.valori.map((v, i) => (
                      <td key={i} className={`px-4 py-2 text-right ${r.unita === "testo" ? "text-sm" : ""}`}>
                        {formato(v, r.unita)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
