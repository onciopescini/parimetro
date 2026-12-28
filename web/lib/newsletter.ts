// La newsletter delle note mensili: iscrizione con doppia conferma, disiscrizione con un clic, invio di una nota.
// Funzioni pure (Request + ambiente -> Response) come lib/account/api.ts: functions/api/newsletter le chiama soltanto.
import { bottonePieno, ipImpronta, json, leggiJson, pagina, stessaOrigine, type Ambiente } from "./account/api";
import { firma, firmaValida, impronta } from "./account/cripto";
import { bottone, cornice, escEmail, inviaEmail, type Messaggio } from "./account/email";
import { LIMITE_EMAIL_ORA, LIMITE_IP_ORA, superaLimite, type D1 } from "./account/servizio";
import { normalizzaEmail } from "./account/validazione";

/** Il link di conferma vale una settimana. */
export const DURATA_CONFERMA_S = 7 * 86_400;
/** Un'iscrizione mai confermata si cancella dopo 30 giorni. */
export const SCADENZA_ATTESA_S = 30 * 86_400;

const h1 = (t: string) => `<h1 style="font-family:'IBM Plex Sans Condensed',Arial Narrow,Arial,sans-serif;font-size:26px;margin:0 0 8px">${t}</h1>`;

export async function linkConferma(origine: string, email: string, t: number, segreto: string): Promise<string> {
  const f = await firma(`newsletter:conferma:${email}:${t}`, segreto);
  return `${origine}/api/newsletter/conferma?e=${encodeURIComponent(email)}&t=${t}&f=${encodeURIComponent(f)}`;
}

export async function linkDisiscrizioneNewsletter(origine: string, email: string, segreto: string): Promise<string> {
  const f = await firma(`newsletter:via:${email}`, segreto);
  return `${origine}/api/newsletter/disiscrivi?e=${encodeURIComponent(email)}&f=${encodeURIComponent(f)}`;
}

export function messaggioConferma(a: string, url: string): Messaggio {
  return {
    a,
    oggetto: "Conferma l'iscrizione alle note di Parimetro",
    testo: `Ciao,\n\nqualcuno (speriamo tu) ha chiesto di ricevere le note mensili di Parimetro a questo indirizzo.\nPer confermare apri questo link (vale 7 giorni):\n\n${url}\n\nSe non l'hai chiesto tu, ignora questa email: non riceverai niente.\n\nParimetro`,
    html: cornice(
      `${h1("Conferma l'iscrizione")}
<p style="font-size:16px;line-height:1.5;margin:0">Una nota al mese sui conti dei comuni, con i dati da scaricare. Niente altro.</p>${bottone(url, "Conferma")}
<p style="font-size:14px;color:#4C616B;line-height:1.5;margin:0">Il link vale 7 giorni. Se non l'hai chiesto tu, ignora questa email: non riceverai niente.</p>`,
    ),
  };
}

export interface NotaDaInviare {
  slug: string;
  titolo: string;
  sommario: string;
}

export function messaggioNota(a: string, n: NotaDaInviare, origine: string, urlVia: string): Messaggio {
  const url = `${origine}/note/${n.slug}`;
  return {
    a,
    oggetto: n.titolo,
    testo: `${n.titolo}\n\n${n.sommario}\n\nLa nota, con il metodo e i dati da scaricare: ${url}\n\n—\nRicevi questa email perché ti sei iscritto alle note di Parimetro. Per non riceverle più: ${urlVia}`,
    html: cornice(
      `<p style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#4C616B;margin:0 0 8px">Nota di Parimetro</p>
${h1(escEmail(n.titolo))}
<p style="font-size:16px;line-height:1.5;margin:0">${escEmail(n.sommario)}</p>${bottone(url, "Leggi la nota")}
<p style="font-size:14px;color:#4C616B;line-height:1.5;margin:0">Ricevi questa email perché ti sei iscritto alle note. <a href="${escEmail(urlVia)}" style="color:#00576B">Non riceverle più</a>.</p>`,
    ),
    intestazioni: { "List-Unsubscribe": `<${urlVia}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}

const slugValido = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-[a-z0-9-]{3,80}$/.test(v);
const testoBreve = (v: unknown, max: number): v is string => typeof v === "string" && v.trim().length > 0 && v.length <= max;

export async function routeNewsletter(richiesta: Request, env: Ambiente, ora = Math.floor(Date.now() / 1000)): Promise<Response> {
  const url = new URL(richiesta.url);
  const percorso = url.pathname.replace(/\/+$/, "");
  const metodo = richiesta.method;
  if (!env.DB || !env.SEGRETO_ACCESSO || !(env.RESEND_API_KEY || env.EMAIL || env.ACCESSO_PROVA === "1")) {
    return json({ errore: "La newsletter non è ancora attiva su questo sito." }, 503);
  }
  const db = env.DB;
  const segreto = env.SEGRETO_ACCESSO;

  if (percorso === "/api/newsletter/invia" && metodo === "POST") return invia(richiesta, env, db, url, ora);

  if (percorso === "/api/newsletter/iscrivi" && metodo === "POST") {
    if (!stessaOrigine(richiesta)) return json({ errore: "Origine non consentita." }, 403);
    const corpo = await leggiJson(richiesta);
    const email = normalizzaEmail(corpo?.email);
    if (!email) return json({ errore: "Scrivi un indirizzo email valido." }, 400);
    if (
      (await superaLimite(db, `ip:${await ipImpronta(richiesta, segreto, ora)}`, LIMITE_IP_ORA, ora)) ||
      (await superaLimite(db, `nl:${(await impronta(email)).slice(0, 24)}`, LIMITE_EMAIL_ORA, ora))
    ) {
      return json({ errore: "Troppe richieste. Riprova fra un'ora." }, 429);
    }
    // Le iscrizioni mai confermate si cancellano dopo 30 giorni (lo promette l'informativa)
    await db.prepare("DELETE FROM iscritti_newsletter WHERE stato = 'in_attesa' AND creato_il < ?").bind(ora - SCADENZA_ATTESA_S).run();
    const gia = await db.prepare("SELECT stato FROM iscritti_newsletter WHERE email = ?").bind(email).first<{ stato: string }>();
    if (gia?.stato !== "attivo") {
      await db
        .prepare("INSERT INTO iscritti_newsletter (email, stato, creato_il) VALUES (?, 'in_attesa', ?) ON CONFLICT (email) DO UPDATE SET creato_il = excluded.creato_il")
        .bind(email, ora)
        .run();
      const e = await inviaEmail(env, messaggioConferma(email, await linkConferma(url.origin, email, ora, segreto)));
      if (!e.ok) return json({ errore: "Non siamo riusciti a mandare l'email. Riprova più tardi." }, 502);
    }
    // Stessa risposta per chi è già iscritto: non si scopre chi riceve la newsletter
    return json({ ok: true });
  }

  if (percorso === "/api/newsletter/conferma") {
    const email = normalizzaEmail(url.searchParams.get("e"));
    const t = Number(url.searchParams.get("t"));
    const f = url.searchParams.get("f") ?? "";
    const valido =
      !!email && Number.isInteger(t) && ora - t <= DURATA_CONFERMA_S && ora >= t - 60 && (await firmaValida(`newsletter:conferma:${email}:${t}`, f, segreto));
    if (!valido) return pagina("Link non valido", `${h1("Il link non vale più")}<p style="margin:0">Può essere scaduto. Iscriviti di nuovo dalla pagina delle note.</p>`, 400);
    // Aprire il link non basta: i programmi che controllano le email aprono i link prima di te
    if (metodo === "POST") {
      await db.prepare("UPDATE iscritti_newsletter SET stato = 'attivo', confermato_il = ? WHERE email = ?").bind(ora, email).run();
      return pagina("Iscrizione confermata", `${h1("Iscrizione confermata")}<p style="margin:0">Riceverai una nota al mese. Ogni email ha il link per smettere.</p>`);
    }
    return pagina("Conferma", `${h1("Conferma l'iscrizione")}<p style="margin:0 0 20px">Riceverai una nota al mese sui conti dei comuni.</p>
<form method="post" action="${url.pathname}${url.search.replace(/"/g, "&quot;")}">${bottonePieno("Conferma")}</form>`);
  }

  if (percorso === "/api/newsletter/disiscrivi") {
    const email = normalizzaEmail(url.searchParams.get("e"));
    const f = url.searchParams.get("f") ?? "";
    if (!email || !(await firmaValida(`newsletter:via:${email}`, f, segreto))) {
      return pagina("Link non valido", `${h1("Link non valido")}<p style="margin:0">Scrivi a privacy@parimetro.it e ti togliamo noi.</p>`, 400);
    }
    if (metodo === "POST") {
      await db.prepare("DELETE FROM iscritti_newsletter WHERE email = ?").bind(email).run();
      await db.prepare("DELETE FROM newsletter_invii WHERE email = ?").bind(email).run();
      return pagina("Fatto", `${h1("Non riceverai più le note")}<p style="margin:0">Abbiamo cancellato il tuo indirizzo dalla lista.</p>`);
    }
    return pagina("Smetti di ricevere le note", `${h1("Smetti di ricevere le note?")}<p style="margin:0 0 20px">Cancelliamo il tuo indirizzo dalla lista.</p>
<form method="post" action="${url.pathname}${url.search.replace(/"/g, "&quot;")}">${bottonePieno("Sì, smetti")}</form>`);
  }

  return json({ errore: "Non trovato." }, 404);
}

/** Chi pubblica manda la nota agli iscritti, con il token. `prova: "indirizzo"` la manda solo a quell'indirizzo. */
async function invia(richiesta: Request, env: Ambiente, db: D1, url: URL, ora: number): Promise<Response> {
  const auth = richiesta.headers.get("Authorization") ?? "";
  if (!env.ADMIN_TOKEN || auth !== `Bearer ${env.ADMIN_TOKEN}`) return json({ errore: "Non autorizzato." }, 401);
  const c = await leggiJson(richiesta);
  if (!c || !slugValido(c.slug) || !testoBreve(c.titolo, 200) || !testoBreve(c.sommario, 600)) {
    return json({ errore: "Servono slug, titolo e sommario." }, 400);
  }
  const nota: NotaDaInviare = { slug: c.slug, titolo: c.titolo.trim(), sommario: c.sommario.trim() };
  const segreto = env.SEGRETO_ACCESSO as string;
  if (c.prova !== undefined) {
    const a = normalizzaEmail(c.prova);
    if (!a) return json({ errore: "Indirizzo di prova non valido." }, 400);
    const e = await inviaEmail(env, messaggioNota(a, nota, url.origin, await linkDisiscrizioneNewsletter(url.origin, a, segreto)));
    return json({ prova: a, inviata: e.ok });
  }
  const r = await db
    .prepare(
      "SELECT i.email AS email FROM iscritti_newsletter i WHERE i.stato = 'attivo' " +
        "AND NOT EXISTS (SELECT 1 FROM newsletter_invii v WHERE v.slug = ? AND v.email = i.email) ORDER BY i.email",
    )
    .bind(nota.slug)
    .all<{ email: string }>();
  let inviati = 0;
  let falliti = 0;
  for (const { email } of r.results) {
    const e = await inviaEmail(env, messaggioNota(email, nota, url.origin, await linkDisiscrizioneNewsletter(url.origin, email, segreto)));
    if (e.ok) {
      inviati++;
      await db.prepare("INSERT INTO newsletter_invii (slug, email, inviata_il) VALUES (?, ?, ?)").bind(nota.slug, email, ora).run();
    } else {
      falliti++;
    }
  }
  return json({ destinatari: r.results.length, inviati, falliti });
}
