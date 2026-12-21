import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { beforeEach, describe, expect, it } from "vitest";
import type { Ambiente } from "@/lib/account/api";
import type { D1, Stmt } from "@/lib/account/servizio";
import { linkConferma, linkDisiscrizioneNewsletter, messaggioNota, routeNewsletter, DURATA_CONFERMA_S } from "@/lib/newsletter";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");

function nuovoDb(): { db: D1; sql: InstanceType<typeof DatabaseSync> } {
  const sqlite = new DatabaseSync(":memory:");
  for (const f of ["0001_account.sql", "0003_newsletter.sql"]) sqlite.exec(readFileSync(`migrations/${f}`, "utf-8"));
  const stmt = (sql: string, v: unknown[] = []): Stmt => ({
    bind: (...x) => stmt(sql, x),
    run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...(v as never[])).changes) } }),
    first: async <T,>() => ((sqlite.prepare(sql).get(...(v as never[])) as T | undefined) ?? null),
    all: async <T,>() => ({ results: sqlite.prepare(sql).all(...(v as never[])) as T[] }),
  });
  return { db: { prepare: (sql: string) => stmt(sql) }, sql: sqlite };
}

const T0 = 1_800_000_000;
const O = "https://parimetro.it";
const SEGRETO = "segreto-di-prova";

describe("newsletter", () => {
  let env: Ambiente;
  let sql: InstanceType<typeof DatabaseSync>;
  let log: string[];
  beforeEach(() => {
    const n = nuovoDb();
    sql = n.sql;
    log = [];
    env = { DB: n.db, SEGRETO_ACCESSO: SEGRETO, ADMIN_TOKEN: "adm", ACCESSO_PROVA: "1" };
    console.log = (s: string) => log.push(s);
  });

  const iscrivi = (email: unknown, origine = O) =>
    routeNewsletter(
      new Request(`${O}/api/newsletter/iscrivi`, { method: "POST", headers: { Origin: origine, "Content-Type": "application/json" }, body: JSON.stringify({ email }) }),
      env,
      T0,
    );
  const stato = (e: string) => (sql.prepare("SELECT stato FROM iscritti_newsletter WHERE email = ?").get(e) as { stato: string } | undefined)?.stato;

  it("senza database o segreto non è attiva", async () => {
    const r = await routeNewsletter(new Request(`${O}/api/newsletter/iscrivi`, { method: "POST" }), {}, T0);
    expect(r.status).toBe(503);
  });

  it("iscrizione: in attesa, manda il link di conferma, rifiuta origini e indirizzi sbagliati", async () => {
    expect((await iscrivi("Ada@Esempio.it")).status).toBe(200);
    expect(stato("ada@esempio.it")).toBe("in_attesa");
    expect(log.join("\n")).toContain("/api/newsletter/conferma?e=ada%40esempio.it");
    expect((await iscrivi("non-una-email")).status).toBe(400);
    expect((await iscrivi("b@esempio.it", "https://altro.example")).status).toBe(403);
  });

  it("conferma: GET chiede il clic, POST attiva; link scaduti o falsi non valgono", async () => {
    await iscrivi("ada@esempio.it");
    const link = await linkConferma(O, "ada@esempio.it", T0, SEGRETO);
    expect((await routeNewsletter(new Request(link), env, T0 + 10)).status).toBe(200);
    expect(stato("ada@esempio.it")).toBe("in_attesa");
    expect((await routeNewsletter(new Request(link, { method: "POST" }), env, T0 + 10)).status).toBe(200);
    expect(stato("ada@esempio.it")).toBe("attivo");
    expect((await routeNewsletter(new Request(link, { method: "POST" }), env, T0 + DURATA_CONFERMA_S + 1)).status).toBe(400);
    expect((await routeNewsletter(new Request(link.replace("ada%40", "eva%40"), { method: "POST" }), env, T0 + 10)).status).toBe(400);
  });

  it("chi è già attivo non riceve un'altra conferma e non resta in attesa", async () => {
    sql.prepare("INSERT INTO iscritti_newsletter VALUES ('ada@esempio.it','attivo',1,1)").run();
    expect((await iscrivi("ada@esempio.it")).status).toBe(200);
    expect(log).toHaveLength(0);
    expect(stato("ada@esempio.it")).toBe("attivo");
  });

  it("le iscrizioni mai confermate si cancellano dopo 30 giorni", async () => {
    sql.prepare("INSERT INTO iscritti_newsletter VALUES ('vecchio@esempio.it','in_attesa',?,NULL), ('fedele@esempio.it','attivo',?,?)").run(T0 - 31 * 86_400, T0 - 400 * 86_400, T0 - 400 * 86_400);
    await iscrivi("nuovo@esempio.it");
    expect(stato("vecchio@esempio.it")).toBeUndefined();
    expect(stato("fedele@esempio.it")).toBe("attivo");
  });

  it("disiscrizione con un clic cancella l'indirizzo", async () => {
    sql.prepare("INSERT INTO iscritti_newsletter VALUES ('ada@esempio.it','attivo',1,1)").run();
    const via = await linkDisiscrizioneNewsletter(O, "ada@esempio.it", SEGRETO);
    expect((await routeNewsletter(new Request(via, { method: "POST" }), env, T0)).status).toBe(200);
    expect(stato("ada@esempio.it")).toBeUndefined();
    expect((await routeNewsletter(new Request(via.replace(/f=[^&]+/, "f=falso"), { method: "POST" }), env, T0)).status).toBe(400);
  });

  it("invio: solo con token, solo agli attivi, mai due volte la stessa nota", async () => {
    sql.prepare("INSERT INTO iscritti_newsletter VALUES ('a@esempio.it','attivo',1,1), ('b@esempio.it','in_attesa',1,NULL)").run();
    const corpo = JSON.stringify({ slug: "2027-01-spese-rigide", titolo: "Titolo", sommario: "Sommario." });
    const req = (token: string) => new Request(`${O}/api/newsletter/invia`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: corpo });
    expect((await routeNewsletter(req("no"), env, T0)).status).toBe(401);
    expect(await (await routeNewsletter(req("adm"), env, T0)).json()).toEqual({ destinatari: 1, inviati: 1, falliti: 0 });
    expect(await (await routeNewsletter(req("adm"), env, T0)).json()).toEqual({ destinatari: 0, inviati: 0, falliti: 0 });
  });

  it("il messaggio della nota ha il link e l'intestazione per disiscriversi", () => {
    const m = messaggioNota("a@esempio.it", { slug: "2027-01-x", titolo: "T <b>", sommario: "S" }, O, `${O}/via`);
    expect(m.html).toContain("T &lt;b&gt;");
    expect(m.testo).toContain(`${O}/note/2027-01-x`);
    expect(m.intestazioni?.["List-Unsubscribe"]).toBe(`<${O}/via>`);
  });
});
