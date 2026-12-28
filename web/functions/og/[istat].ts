// GET /og/070006.png : l'immagine di anteprima di un comune (quella che compare quando si incolla il link in
// WhatsApp, Telegram, ecc.). Si disegna qui al volo dai JSON gia' pubblicati: nessun file in piu' nel sito
// (Cloudflare Pages ne accetta 20.000) e la risposta resta in cache per un giorno.
import { ImageResponse } from "workers-og";
import { type DatiComune, type VoceComune } from "../../lib/pagina/comune";
import { COLORI, righelloSvg, sagomaSvg, sagomaValida, segnoSvg } from "../../lib/marchio";
import type { Assets } from "../../lib/pagina/serve";

interface Ctx {
  request: Request;
  env: { ASSETS: Assets };
  params: { istat?: string | string[] };
}

/** Testo secondario sul petrolio (contrasto 5,9:1) */
const TENUE = "#C4DBE1";

const euro = (n: number) => `${Math.round(n).toLocaleString("it-IT", { useGrouping: "always" })} €`;

async function font(assets: Assets, origine: string, file: string): Promise<ArrayBuffer> {
  const r = await assets.fetch(new Request(`${origine}/fonts/${file}`));
  if (!r.ok) throw new Error(`font ${file}: HTTP ${r.status}`);
  return r.arrayBuffer();
}

export const onRequest = async ({ request, env, params }: Ctx): Promise<Response> => {
  if (request.method !== "GET" && request.method !== "HEAD") return new Response("Metodo non consentito", { status: 405 });
  const origine = new URL(request.url).origin;
  const istat = String(Array.isArray(params.istat) ? params.istat[0] : params.istat ?? "").replace(/\.png$/, "");
  const generica = istat === "parimetro";
  if (!generica && !/^\d{6}$/.test(istat)) return new Response("Non trovato", { status: 404 });

  try {
    const [indice, dati] = generica
      ? [[] as VoceComune[], null]
      : await Promise.all([
          env.ASSETS.fetch(new Request(`${origine}/dati/indice.json`)).then((r) => r.json() as Promise<VoceComune[]>),
          env.ASSETS.fetch(new Request(`${origine}/dati/comune/${istat}.json`)).then((r) => (r.ok ? (r.json() as Promise<DatiComune>) : null)),
        ]);
    const v: VoceComune | undefined = generica
      ? { istat: "", name: "I bilanci dei comuni italiani", region: "", province: "", population: 0, lon: 0, lat: 0 }
      : indice.find((c) => c.istat === istat);
    if (!v || (!generica && !dati)) return new Response("Non trovato", { status: 404 });
    const ultimo = generica || !dati ? undefined : [...dati.history].reverse().find((h) => h.expenditure_pc != null);
    const anno = ultimo?.year ?? null;

    type No = { type: string; props: Record<string, unknown> & { style: Record<string, string | number>; children?: No[] | string } };
    const d = (style: Record<string, string | number>, children: No[] | string): No => ({ type: "div", props: { style: { display: "flex", ...style }, children } });
    const svg = (codice: string, width: number, height: number): No => ({ type: "img", props: { src: `data:image/svg+xml;base64,${btoa(codice)}`, width, height, style: { width, height } } });
    const marchio = (colore: string) =>
      d({ alignItems: "center" }, [
        svg(segnoSvg(48, colore, COLORI.segnaleChiaro), 48, 48),
        d({ fontFamily: "Plex Condensed", fontSize: 44, marginLeft: 14, color: colore }, "Parimetro"),
      ]);
    const telaio = { flexDirection: "column", justifyContent: "space-between", width: 1200, height: 630, background: COLORI.petrolio, color: COLORI.carta, fontFamily: "Plex" };
    const simili = anno ? dati?.peers?.[String(anno)] ?? null : null;
    const posizione = simili?.pct_expenditure != null ? Math.round(simili.pct_expenditure) : null;
    const numero = (etichetta: string, valore: string) =>
      d({ flexDirection: "column", marginRight: 56 }, [d({ fontSize: 26, color: TENUE }, etichetta), d({ fontFamily: "Plex Condensed", fontSize: 72, lineHeight: 1.1 }, valore)]);

    const html = generica
      ? d({ ...telaio, padding: "64px 64px 0" }, [
          marchio(COLORI.carta),
          d({ flexDirection: "column" }, [
            d({ flexDirection: "column", fontFamily: "Plex Condensed", fontSize: 108, lineHeight: 1.02 }, [d({}, "Ogni comune,"), d({}, "misurato fra i suoi pari")]),
            d({ fontSize: 32, color: TENUE, marginTop: 20 }, "Entrate, spese, PNRR e appalti dei comuni italiani, con le fonti."),
          ]),
          svg(righelloSvg(null, { larghezza: 1072, altezza: 80, colore: COLORI.petrolioChiaro, tacca: COLORI.segnaleChiaro }), 1072, 80),
        ])
      : d({ ...telaio, padding: "56px 64px 0" }, [
          d({ justifyContent: "space-between", alignItems: "flex-start" }, [
            d({ flexDirection: "column", width: 760 }, [
              marchio(COLORI.carta),
              d({ fontFamily: "Plex Condensed", fontSize: v.name.length > 24 ? 64 : v.name.length > 15 ? 80 : 112, lineHeight: 1.02, marginTop: 28 }, v.name),
              d({ fontSize: 28, color: TENUE, marginTop: 10 }, `${v.province}, ${v.region}, ${v.population.toLocaleString("it-IT", { useGrouping: "always" })} abitanti`),
            ]),
            ...(sagomaValida(dati?.sagoma) ? [svg(sagomaSvg(dati!.sagoma, 270, COLORI.segnaleChiaro), 270, 270)] : []),
          ]),
          ultimo && anno
            ? d({}, [
                numero(`Spesa per abitante, ${anno}`, euro(ultimo.expenditure_pc!)),
                ...(simili?.expenditure_pc != null ? [numero("Mediana dei comuni simili", euro(simili.expenditure_pc))] : []),
              ])
            : d({ fontSize: 34 }, "Dati dei bilanci non disponibili"),
          d({ flexDirection: "column" }, [
            d({ justifyContent: "space-between", fontSize: 24, marginBottom: 12 }, [
              d({}, posizione != null ? `Spende più del ${posizione}% dei ${simili!.n} comuni simili` : "parimetro.it"),
              d({ color: TENUE }, "Fonte: SIOPE, dati di cassa"),
            ]),
            ...(posizione != null ? [svg(righelloSvg(posizione, { larghezza: 1072, altezza: 60, colore: COLORI.petrolioChiaro, tacca: COLORI.segnaleChiaro }), 1072, 60)] : [d({ height: 40 }, "")]),
          ]),
        ]);

    const [f400, f600, fr] = await Promise.all([font(env.ASSETS, origine, "ibm-plex-sans-latin-400.ttf"), font(env.ASSETS, origine, "ibm-plex-sans-latin-600.ttf"), font(env.ASSETS, origine, "ibm-plex-sans-condensed-latin-600.ttf")]);
    const img = new ImageResponse(html as unknown as string, {
      width: 1200,
      height: 630,
      format: "png",
      fonts: [
        { name: "Plex", data: f400, weight: 400, style: "normal" },
        { name: "Plex", data: f600, weight: 600, style: "normal" },
        { name: "Plex Condensed", data: fr, weight: 400, style: "normal" },
      ],
    });
    const corpo = await img.arrayBuffer();
    return new Response(request.method === "HEAD" ? null : corpo, {
      headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    });
  } catch (e) {
    console.warn("og", e instanceof Error ? e.message : "errore");
    return new Response("Immagine non disponibile", { status: 500, headers: { "Cache-Control": "no-store" } });
  }
};
