"use client";

// Iscrizione alle note mensili: una email al mese, doppia conferma, nessun account.
import { useState } from "react";

export default function IscrizioneNote() {
  const [email, setEmail] = useState("");
  const [fase, setFase] = useState<"form" | "invio" | "inviato">("form");
  const [errore, setErrore] = useState("");

  async function manda(e: React.FormEvent) {
    e.preventDefault();
    setErrore("");
    setFase("invio");
    try {
      const r = await fetch("/api/newsletter/iscrivi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (r.ok) return setFase("inviato");
      const j = (await r.json().catch(() => null)) as { errore?: string } | null;
      setErrore(j?.errore ?? "Non è andata. Riprova più tardi.");
    } catch {
      setErrore("Non riusciamo a raggiungere il sito. Riprova più tardi.");
    }
    setFase("form");
  }

  return (
    <section aria-labelledby="iscrizione-note" className="mt-12 rounded-lg border border-[var(--color-bordo)] bg-carta p-5">
      <h2 id="iscrizione-note" className="font-display text-2xl font-semibold">Ricevi le note per email</h2>
      {fase === "inviato" ? (
        <p role="status" className="mt-3">
          Ti abbiamo mandato un link per confermare. Finché non lo apri non ti scriviamo niente. Non lo vedi? Guarda nella posta indesiderata.
        </p>
      ) : (
        <form onSubmit={manda} className="mt-3">
          <p>Una email al mese, quando esce una nota. Nient&apos;altro, e ogni email ha il link per smettere.</p>
          <label htmlFor="iscrizione-email" className="mt-4 block text-base font-semibold">La tua email</label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <input
              id="iscrizione-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nome@esempio.it"
              className="min-h-12 w-full rounded-md border border-[var(--color-bordo)] bg-crema px-4 text-lg text-inchiostro placeholder:text-grigio focus:border-mirtillo focus:outline-none sm:flex-1"
            />
            <button type="submit" disabled={fase === "invio"} className="min-h-12 rounded-md bg-mirtillo px-6 text-base font-semibold text-white disabled:opacity-60">
              {fase === "invio" ? "Un attimo…" : "Iscrivimi"}
            </button>
          </div>
          {errore && (
            <p role="alert" className="mt-3 rounded-md border border-pomodoro bg-pomodoro/15 px-4 py-2 text-base">
              {errore}
            </p>
          )}
          <p className="mt-3 text-sm text-grigio">
            Conserviamo solo l&apos;indirizzo, finché non ti disiscrivi. <a href="/privacy" className="underline underline-offset-2">Come trattiamo i dati</a>.
          </p>
        </form>
      )}
    </section>
  );
}
