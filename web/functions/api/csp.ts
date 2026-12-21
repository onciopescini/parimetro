// Raccoglie i rapporti della CSP in sola osservazione (Content-Security-Policy-Report-Only): li scrive nel log
// delle Functions (`wrangler pages deployment tail`), niente database. Un rapporto contiene l'indirizzo della
// pagina e la risorsa bloccata, non dati della persona; l'IP non si registra.
import { superaLimite } from "../../lib/limite";

const MAX_BYTE = 8_000;

export async function onRequestPost({ request }: { request: Request }): Promise<Response> {
  if (await superaLimite(request, "csp", 60)) return new Response(null, { status: 429 });
  const testo = (await request.text()).slice(0, MAX_BYTE);
  try {
    const r = JSON.parse(testo) as { "csp-report"?: Record<string, unknown> };
    const c = r["csp-report"] ?? {};
    console.log(
      "csp",
      JSON.stringify({ pagina: c["document-uri"], direttiva: c["violated-directive"], bloccato: c["blocked-uri"], fonte: c["source-file"] }),
    );
  } catch {
    // rapporto non leggibile: si ignora
  }
  return new Response(null, { status: 204 });
}
