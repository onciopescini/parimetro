import { existsSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  comuniSimili,
  indiceFascia,
  esc,
  istatDaSlug,
  llmsTxt,
  paginaComune,
  paginaElenco,
  robots,
  sitemap,
  slugComune,
  type DatiComune,
  type VoceComune,
} from "../lib/pagina/comune";
import { _azzeraIndice, soloLettura, serviComune, serviElenco, serviLlms, serviRobots, serviSitemap, type Assets } from "../lib/pagina/serve";

const O = "https://parimetro.test";
const VOCE: VoceComune = { istat: "070006", name: "Campobasso", region: "Molise", province: "Campobasso", population: 47418, lon: 14.659, lat: 41.565 };
const ALTRA: VoceComune = { istat: "075099", name: "Castro", region: "Puglia", province: "Lecce", population: 2300, lon: 18.4, lat: 40.0 };

const DATI: DatiComune = {
  history: [
    { year: 2023, revenue_pc: 1500, expenditure_pc: 1600, autonomia: 65, fhi: 10 },
    { year: 2024, revenue_pc: 1571.88, expenditure_pc: 1751.02, autonomia: 67.3, fhi: 3 },
  ],
  peers: { "2024": { fascia: "da 20.000 a 60.000 abitanti", n: 414, revenue_pc: 1142.86, expenditure_pc: 1123.2, pct_expenditure: 91 } },
  categorie: {
    "2022": null,
    "2024": {
      aree: [
        { area: "strade_trasporti", pc: 208.41, importo: 9_882_413, mediana_pc: 60.68 },
        { area: "rifiuti", pc: 185.01, importo: 8_772_771, mediana_pc: 179.81 },
      ],
    },
  },
  reddito: { "2024": { contribuenti: 34607, medio: 22991, pc: 16779, addizionale_media: 174, rango: 54, n_simili: 414, mediana_simili: 22605 } },
  investimenti: {
    pnrr: { n: 45, fin_pnrr: 47_647_177, fin_totale: 60_000_000, pc: 1005, mediana_pc: 300, rango: 99, n_simili: 414, conclusi: 3, missioni: [], progetti: [] },
    coesione: { opere: { n: 12, fin: 8_000_000, pagamenti: 5_000_000, pc: 400, mediana_pc: 700, rango: 30, n_simili: 414, stati: {}, cicli: [], progetti: [] }, altri: {} },
  } as unknown as DatiComune["investimenti"],
  appalti: {
    anni: { "2025": { n: 339, n_per_1000: 7.1, n_diretti: 314, quota_diretti: 92.6, mediana_quota_diretti: 89.4, rango_diretti: 72, n_simili: 409, n_adesioni: 0, n_aperte: 5, quota_piattaforma: null, n_pnrr: 10, importo: 25_819_628, importo_diretti: 9_000_000, importo_mediano: 17_440, n_importo_anomalo: 0, n_senza_importo: 3 } },
    tipi: {}, famiglie: {}, maggiori: [],
  },
  concorrenza: { "2025": { n_gare: 13, n_con_offerte: 11, n_offerta_unica: 5, quota_offerta_unica: 45.5, mediana_quota_offerta_unica: 25, rango_offerta_unica: 83, n_simili: 141, offerte_mediane: 2, ribasso_mediano: 5.5 } },
  notizie: { raccolta_il: "2026-10-03", notizie: [{ titolo: "Campobasso, approvata la variazione di bilancio", fonte: "molisenetwork.net", data: "2026-05-20", url: "https://www.molisenetwork.net/x" }] },
};

describe("indirizzi", () => {
  it("lo slug ha il nome senza accenti e il codice ISTAT", () => {
    expect(slugComune("Campobasso", "070006")).toBe("campobasso-070006");
    expect(slugComune("Sant'Agata de' Goti", "062067")).toBe("sant-agata-de-goti-062067");
    expect(slugComune("Forlì", "040012")).toBe("forli-040012");
    expect(slugComune("Chienes/Kiens", "021019")).toBe("chienes-kiens-021019");
  });
  it("dal codice in coda si ritrova l'ISTAT", () => {
    expect(istatDaSlug("campobasso-070006")).toBe("070006");
    expect(istatDaSlug("070006")).toBe("070006");
    expect(istatDaSlug("campobasso")).toBeNull();
    expect(istatDaSlug("campobasso-7006")).toBeNull();
    expect(istatDaSlug("campobasso-0700061")).toBeNull();
  });
});

describe("pagina di un comune", () => {
  const p = paginaComune(VOCE, DATI, O);

  it("ha titolo, descrizione e indirizzo canonico propri del comune", () => {
    expect(p.title).toContain("Comune di Campobasso: entrate e spese di cassa");
    expect(p.description).toContain("Molise");
    expect(p.description).toContain("1.751 €");
    expect(p.html).toContain(`<link rel="canonical" href="${O}/comune/campobasso-070006">`);
    expect(p.html).toContain('<html lang="it">');
  });
  it("ha l'anteprima propria del comune e il link per segnalare un errore", () => {
    expect(p.html).toContain(`<meta property="og:image" content="${O}/og/070006.png">`);
    expect(p.html).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(p.html).toContain(`${O}/segnala?comune=Campobasso`);
  });

  it("dice i numeri con il contesto dei comuni simili", () => {
    expect(p.html).toContain("47.418 abitanti");
    expect(p.html).toContain("è più alta della mediana dei comuni simili (1.123 €)");
    expect(p.html).toContain("Supera la spesa del 91% dei 414 comuni");
    expect(p.html).toContain("dati di cassa");
  });
  it("ha la tabella anno per anno e la spesa per categoria in ordine", () => {
    expect(p.html).toContain("<th scope=\"row\">2023</th>");
    expect(p.html.indexOf("Strade, illuminazione e trasporti")).toBeLessThan(p.html.indexOf("Rifiuti e igiene urbana"));
  });
  it("riporta reddito, PNRR, appalti e concorrenza", () => {
    expect(p.html).toContain("22.991 €");
    expect(p.html).toContain("in linea con la mediana dei comuni simili (22.605 €)");
    expect(p.html).toContain("45 progetti PNRR");
    expect(p.html).toContain("12 opere pubbliche");
    expect(p.html).toContain("339 lotti");
    expect(p.html).toContain("il 45,5% ha ricevuto una sola offerta");
  });
  it("non presenta il rango come un voto e avverte sui limiti", () => {
    expect(p.html).not.toMatch(/\bposto\b|\bvoto\b|classifica generale/i);
    expect(p.html).toContain("Dal 2024 la rilevazione ANAC cambia");
    expect(p.html).toContain("non verificata da Parimetro");
  });
  it("ha i dati strutturati validi, con licenza e link ai dati grezzi", () => {
    const m = p.html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)!;
    const g = JSON.parse(m[1]);
    const tipi = g["@graph"].map((x: { "@type": string }) => x["@type"]);
    expect(tipi).toEqual(["Place", "FAQPage", "Dataset"]);
    const dataset = g["@graph"][2];
    expect(dataset.license).toContain("by-sa/4.0");
    expect(dataset.distribution.contentUrl).toBe(`${O}/dati/comune/070006.json`);
    expect(g["@graph"][0].geo.latitude).toBe(41.565);
  });
  it("ha il codice di misura Cloudflare, senza cookie", () => {
    expect(p.html).toContain("https://static.cloudflareinsights.com/beacon.min.js");
    expect(p.html).toContain("2e4e8a6c62b2406ab899e715a9f15563");
  });
  it("domande frequenti con i numeri del comune, anche nei dati strutturati", () => {
    expect(p.html).toContain("<h2>Domande frequenti</h2>");
    expect(p.html).toContain("<dt>Quanto spende Campobasso per abitante?</dt>");
    const m = p.html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const g = JSON.parse(m![1].replace(/\u003c/g, "<"));
    expect(g["@graph"].map((x: { "@type": string }) => x["@type"])).toContain("FAQPage");
  });
  it("barre: spesa del comune contro la mediana dei simili, con etichetta accessibile", () => {
    expect(p.html).toContain('class="riempi comune"');
    expect(p.html).toContain('class="riempi mediana"');
    expect(p.html).toContain('role="img" aria-label="Spesa per abitante Campobasso');
  });
  it("offre CSV, stampa e una citazione pronta con versione del metodo e data", () => {
    const { html } = paginaComune(VOCE, { ...DATI, metodo: "2.0", aggiornato: "2026-12-21" }, O);
    expect(html).toContain(`href="${O}/comune/campobasso-070006.csv"`);
    expect(html).toContain("window.print()");
    expect(html).toContain(`Parimetro (2026). Comune di Campobasso: entrate e spese di cassa 2023–2024 [dati, metodo 2.0]. ${O}/comune/campobasso-070006`);
    expect(html).toContain("dati aggiornati al 21 dicembre 2026");
    expect(html).toContain("@media print");
    expect(html).toContain("https://doi.org/10.5281/zenodo.25746460");
  });
  it("rimanda alla mappa interattiva", () => {
    expect(p.html).toContain(`href="${O}/mappa?comune=070006"`);
  });
  it("in breve: riassume confronto e voce piu' pesante, prima dei conti", () => {
    const breve = p.html.indexOf('<section class="breve">');
    expect(breve).toBeGreaterThan(-1);
    expect(breve).toBeLessThan(p.html.indexOf("<h2>Entrate e spese</h2>"));
    expect(p.html).toContain("comuni simili");
  });
  it("avvertenze in primo piano, prima della tabella dei conti", () => {
    const avv = p.html.indexOf('<aside class="avvertenze">');
    expect(avv).toBeGreaterThan(-1);
    expect(avv).toBeLessThan(p.html.indexOf("<h2>Entrate e spese</h2>"));
    expect(p.html).toContain("Non è un giudizio sull&#39;amministrazione".replace("&#39;", "'"));
  });
  it("parole da sapere e link al metodo", () => {
    expect(p.html).toContain("<h2>Parole da sapere</h2>");
    expect(p.html).toContain("<dt>Mediana</dt>");
    expect(p.html).toContain(`href="${O}/metodo"`);
  });
  it("niente frasi di tono approssimativo nella sezione spesa", () => {
    expect(p.html).not.toContain("nessuna è indovinata");
  });
  it("avverte quando una sola voce pesa piu' del 40% della spesa (investimento isolato)", () => {
    const concentrata = paginaComune(
      VOCE,
      { ...DATI, categorie: { "2024": { totale: 10_000_000, aree: [], voci: [{ descrizione: "Costruzione edifici scolastici", importo: 6_000_000 }] } } },
      O,
    );
    expect(concentrata.html).toContain("Attenzione:");
    expect(concentrata.html).toContain("60%");
    expect(concentrata.html).toContain("Costruzione edifici scolastici");
    const normale = paginaComune(
      VOCE,
      { ...DATI, categorie: { "2024": { totale: 10_000_000, aree: [], voci: [{ descrizione: "Stipendi", importo: 2_000_000 }] } } },
      O,
    );
    expect(normale.html).not.toContain("Attenzione:");
  });
  it("con pochi contribuenti avverte che la media e' instabile", () => {
    const poche = paginaComune(VOCE, { ...DATI, reddito: { "2024": { ...DATI.reddito!["2024"], contribuenti: 40 } } }, O);
    expect(poche.html).toContain("la media è instabile");
    expect(p.html).not.toContain("la media è instabile");
  });
  it("un comune senza dati accessori ha comunque una pagina onesta", () => {
    const vuota = paginaComune(ALTRA, { history: [] }, O);
    expect(vuota.html).toContain("non ci sono ancora dati di bilancio");
    expect(vuota.html).not.toContain("<h2>Appalti</h2>");
  });
  it("niente dati fuori posto: nessun segnaposto rimasto", () => {
    expect(p.html).not.toMatch(/undefined|NaN|\[object/);
  });
  it("il testo dei dati e' neutralizzato: un titolo di notizia non puo' iniettare HTML", () => {
    const cattivo = paginaComune(
      VOCE,
      { ...DATI, notizie: { raccolta_il: "2026-10-03", notizie: [{ titolo: '<script>alert(1)</script>"', fonte: "x.it", data: "2026-05-20", url: "javascript:alert(1)" }] } },
      O,
    );
    expect(cattivo.html).not.toContain("<script>alert");
    expect(cattivo.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(cattivo.html).not.toContain('href="javascript:');
    expect(esc('a<b>"c"&')).toBe("a&lt;b&gt;&quot;c&quot;&amp;");
  });
});

describe("comuni simili", () => {
  const VICINO: VoceComune = { istat: "070010", name: "Larino", region: "Molise", province: "Campobasso", population: 30000, lon: 14.8, lat: 41.7 };
  const MOLTO_GRANDE: VoceComune = { istat: "058091", name: "Roma", region: "Lazio", province: "Roma", population: 2750000, lon: 12.5, lat: 41.9 };
  it("le fasce seguono le soglie della mappa", () => {
    expect(indiceFascia(999)).toBe(0);
    expect(indiceFascia(1000)).toBe(1);
    expect(indiceFascia(5000)).toBe(2);
    expect(indiceFascia(250000)).toBe(5);
  });
  it("sceglie solo comuni della stessa fascia, escluso il comune stesso, dal piu' vicino", () => {
    const indice = [VOCE, VICINO, ALTRA, MOLTO_GRANDE];
    const r = comuniSimili(indice, VOCE);
    expect(r.map((c) => c.istat)).not.toContain(VOCE.istat);
    expect(r.every((c) => indiceFascia(c.population) === indiceFascia(VOCE.population))).toBe(true);
    expect(r.map((c) => c.istat)).toEqual([VICINO.istat]);
  });
  it("la pagina elenca i comuni simili con il link alla loro scheda", () => {
    const p = paginaComune(VOCE, DATI, O, [VICINO]);
    expect(p.html).toContain("<h2>Comuni simili</h2>");
    expect(p.html).toContain(`href="${O}/comune/larino-070010"`);
  });
});

describe("elenco, sitemap, robots, llms.txt", () => {
  const indice = [VOCE, ALTRA];
  it("l'elenco ha un link per comune, per regione", () => {
    const h = paginaElenco(indice, O);
    expect(h).toContain(`href="${O}/comune/campobasso-070006"`);
    expect(h).toContain(`href="${O}/comune/castro-075099"`);
    expect(h).toContain("<h2 id=\"molise\">Molise</h2>");
  });
  it("la sitemap elenca home, mappa, elenco, privacy e ogni comune con indirizzo assoluto", () => {
    const s = sitemap(indice, O);
    expect(s).toContain(`<loc>${O}/</loc>`);
    expect(s).toContain(`<loc>${O}/mappa</loc>`);
    expect(s).toContain(`<loc>${O}/comuni</loc>`);
    expect(s).toContain(`<loc>${O}/privacy</loc>`);
    expect(s).toContain(`<loc>${O}/comune/castro-075099</loc>`);
    expect(s).toContain(`<loc>${O}/metodo</loc>`);
    expect((s.match(/<url>/g) ?? []).length).toBe(7);
  });
  it("la sitemap data solo le pagine di dati, e ignora una data malformata", () => {
    const s = sitemap(indice, O, [{ percorso: "/note" }, { percorso: "/note/x", data: "2026-12-21" }], "2026-12-28");
    expect(s).toContain(`<loc>${O}/comune/castro-075099</loc><lastmod>2026-12-28</lastmod>`);
    expect(s).toContain(`<loc>${O}/note/x</loc><lastmod>2026-12-21</lastmod>`);
    expect(s).toContain(`<loc>${O}/note</loc></url>`);
    expect(s).toContain(`<loc>${O}/privacy</loc></url>`);
    expect(sitemap(indice, O, [], "ieri")).not.toContain("lastmod");
  });
  it("robots indica la sitemap e tiene fuori l'API", () => {
    const r = robots(O);
    expect(r).toContain(`Sitemap: ${O}/sitemap.xml`);
    expect(r).toContain("Disallow: /api/");
  });
  it("llms.txt spiega cosa c'e' e le cautele sui dati", () => {
    const t = llmsTxt(O, 7896);
    expect(t.startsWith("# Parimetro")).toBe(true);
    expect(t).toContain("7896 comuni");
    expect(t).toContain("dati di CASSA");
    expect(t).toContain(`${O}/comune/campobasso-070006`);
  });
});

describe("le funzioni", () => {
  const FILE: Record<string, unknown> = { "/dati/indice.json": [VOCE, ALTRA], "/dati/comune/070006.json": DATI };
  const assets: Assets = {
    fetch: async (req) => {
      const f = FILE[new URL(req.url).pathname];
      return f === undefined ? new Response("no", { status: 404 }) : new Response(JSON.stringify(f), { status: 200 });
    },
  };
  const req = (p: string) => new Request(`${O}${p}`);
  beforeEach(() => _azzeraIndice());

  it("serve la pagina di un comune con HTML e cache", async () => {
    const r = await serviComune(req("/comune/campobasso-070006"), assets, "campobasso-070006");
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Type")).toContain("text/html");
    expect(r.headers.get("Cache-Control")).toContain("s-maxage");
    expect(await r.text()).toContain("Comune di Campobasso: entrate e spese di cassa");
  });
  it("serve il CSV del comune, da scaricare, con le serie per anno", async () => {
    const r = await serviComune(req("/comune/campobasso-070006.csv"), assets, "campobasso-070006.csv");
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Type")).toContain("text/csv");
    expect(r.headers.get("Content-Disposition")).toContain('filename="parimetro-campobasso-070006.csv"');
    // BOM UTF-8 in testa (Excel), nei byte: text() lo toglie decodificando
    const byte = new Uint8Array(await r.arrayBuffer());
    expect([...byte.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const t = new TextDecoder().decode(byte);
    const righe = t.trim().split("\r\n");
    expect(righe[0]).toBe("Comune;Codice ISTAT;Anno;Sezione;Indicatore;Valore;Unità;Note;Fonte");
    expect(righe).toContain("Campobasso;070006;2024;Bilancio;Spese per abitante;1751,02;euro per abitante;;Parimetro, calcolo su dati SIOPE");
    expect(t).toContain(";2024;Confronto;Mediana dei comuni simili: spese per abitante;1123,2;");
    expect(t).toContain(";2024;Reddito dei residenti;Contribuenti IRPEF;34607;");
    // i valori mancanti non diventano righe vuote o zeri
    expect(t).not.toMatch(/;;euro;/);
  });
  it("il CSV con un nome sbagliato rimanda al CSV giusto", async () => {
    const r = await serviComune(req("/comune/boh-070006.csv"), assets, "boh-070006.csv");
    expect(r.status).toBe(301);
    expect(r.headers.get("Location")).toBe(`${O}/comune/campobasso-070006.csv`);
  });
  it("un nome sbagliato nell'indirizzo rimanda a quello vero (301)", async () => {
    const r = await serviComune(req("/comune/boh-070006"), assets, "boh-070006");
    expect(r.status).toBe(301);
    expect(r.headers.get("Location")).toBe(`${O}/comune/campobasso-070006`);
  });
  it("un indirizzo con il solo nome rimanda alla scheda (301)", async () => {
    for (const slug of ["campobasso", "Campobasso"]) {
      const r = await serviComune(req(`/comune/${slug}`), assets, slug);
      expect(r.status).toBe(301);
      expect(r.headers.get("Location")).toBe(`${O}/comune/campobasso-070006`);
    }
  });
  it("con piu' comuni omonimi mostra la scelta e non la fa indicizzare", async () => {
    const omonimo: VoceComune = { ...ALTRA, istat: "016065", province: "Bergamo", region: "Lombardia" };
    const conOmonimo: Assets = {
      fetch: async (r) =>
        new URL(r.url).pathname === "/dati/indice.json" ? new Response(JSON.stringify([VOCE, ALTRA, omonimo])) : new Response("no", { status: 404 }),
    };
    const r = await serviComune(req("/comune/castro"), conOmonimo, "castro");
    expect(r.status).toBe(300);
    const html = await r.text();
    expect(html).toContain('content="noindex"');
    expect(html).toContain(`${O}/comune/castro-075099`);
    expect(html).toContain(`${O}/comune/castro-016065`);
  });
  it("un codice che non esiste e' 404 e non va indicizzato", async () => {
    for (const slug of ["zzz-999999", "nulla", "castro-075099"]) {
      const r = await serviComune(req(`/comune/${slug}`), assets, slug);
      expect(r.status).toBe(404);
      expect(await r.text()).toContain('content="noindex"');
    }
  });
  it("HEAD ha le stesse intestazioni e nessun corpo; gli altri metodi sono 405", async () => {
    const get = await soloLettura(req("/comune/campobasso-070006"), () => serviComune(req("/comune/campobasso-070006"), assets, "campobasso-070006"));
    const testa = await soloLettura(new Request(`${O}/comune/campobasso-070006`, { method: "HEAD" }), () =>
      serviComune(req("/comune/campobasso-070006"), assets, "campobasso-070006"),
    );
    expect(testa.status).toBe(200);
    expect(testa.headers.get("Content-Type")).toBe(get.headers.get("Content-Type"));
    expect(await testa.text()).toBe("");
    const post = await soloLettura(new Request(`${O}/comuni`, { method: "POST" }), () => serviElenco(req("/comuni"), assets));
    expect(post.status).toBe(405);
    expect(post.headers.get("Allow")).toBe("GET, HEAD");
  });
  it("sitemap, robots, llms.txt ed elenco rispondono", async () => {
    expect(await (await serviSitemap(req("/sitemap.xml"), assets)).text()).toContain("<urlset");
    expect(await (await serviRobots(req("/robots.txt"))).text()).toContain(`Sitemap: ${O}/sitemap.xml`);
    expect(await (await serviLlms(req("/llms.txt"), assets)).text()).toContain("2 comuni");
    expect(await (await serviElenco(req("/comuni"), assets)).text()).toContain("Tutti i comuni italiani");
  });
});

// Con i dati veri (solo dove l'export e' presente): ogni pagina deve reggere i casi sporchi
// Attenzione: le fixture di sviluppo hanno indice.json ma i comuni finti 99xxxx;
// il test resta legato a Campobasso, che esiste solo nell'export vero.
describe.skipIf(!existsSync("public/dati/comune/070006.json"))("sui dati veri", () => {
  it("Campobasso, un paese minuscolo e un comune senza dati accessori producono pagine complete", () => {
    const indice = JSON.parse(readFileSync("public/dati/indice.json", "utf8")) as VoceComune[];
    const prova = [indice.find((v) => v.istat === "070006")!, indice.find((v) => v.population < 120)!, indice[0]];
    for (const v of prova) {
      const d = JSON.parse(readFileSync(`public/dati/comune/${v.istat}.json`, "utf8")) as DatiComune;
      const p = paginaComune(v, d, O);
      expect(p.html).not.toMatch(/undefined|NaN|\[object/);
      expect(p.html).toContain("<h1>");
      JSON.parse(p.html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    }
  });
});
