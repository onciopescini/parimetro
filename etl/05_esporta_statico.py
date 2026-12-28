#!/usr/bin/env python3
# ============================================================
# ETL 05 · Esporta il database come file statici per il sito
#
# Online non gira nessun database: il sito e' su Cloudflare Pages e legge
# JSON pre-generati. Questo script chiama le stesse funzioni Postgres che
# prima servivano le RPC e ne scrive il risultato su disco.
#
# Lo schema dei nomi DEVE restare identico a web/lib/dati.ts.
#
# Uso:
#   python 05_esporta_statico.py --dest ../web/public/dati
# ============================================================
import argparse
import datetime
import json
import os
import re
import shutil
import sys
import unicodedata
from concurrent.futures import ThreadPoolExecutor

import psycopg
from dotenv import load_dotenv

METRICHE = ("fhi", "autonomia", "expenditure_pc", "revenue_pc", "reddito_medio", "pnrr_pc", "opere_pc")
# Se ne esportano piu' di quelle mostrate (20): chi nasconde i comuni con spesa
# concentrata deve comunque trovarne venti, e il filtro lo applica il sito
LIMITE_CLASSIFICA = 50
# Cloudflare Pages accetta al massimo 20.000 file per deploy, e il resto del sito (pagine, JS, font) ne ha
# circa 450. Oltre questo numero l'export si ferma: il deploy fallirebbe o, peggio, resterebbe a meta'.
MAX_FILE_DATI = 19_000
# Versione del metodo del percentile: va cambiata insieme a refresh_fhi() e annotata in
# docs/metodo-versioni.md. Finisce in metodo.json e in ogni file comune, cosi' chi cita
# un numero sa con quale metodo e' stato calcolato.
METODO = {"versione": "2.0.1", "dal": "2026-12-21",
          "percentile": "fascia di popolazione x regime regionale; servono autonomia e saldo di gestione",
          "registro": "https://github.com/onciopescini/parimetro/blob/main/docs/metodo-versioni.md"}

# Soglie dei comuni nel DM 28/12/2018 (confermate dal DM 4/8/2023): oltre, il parametro e' "deficitario".
# Qui accompagnano stime di cassa, non l'esito ufficiale (docs/parametri-ministeriali.md).
SOGLIE_PARAMETRI = {"spese_rigide": 48, "servizio_debito": 16, "decreto": "DM 28 dicembre 2018"}


# Uguale per tutti i file di un export, anche se l'export passa la mezzanotte
AGGIORNATO = datetime.date.today().isoformat()


def conta_file(cartella: str) -> int:
    return sum(len(fs) for _, _, fs in os.walk(cartella))


def sostituisci_cartella(nuova: str, dest: str) -> None:
    """Mette `nuova` al posto di `dest` con due rinomine: chi legge `dest` vede o tutti i dati vecchi o tutti
    i nuovi, mai un export a meta'. La cartella vecchia si cancella solo alla fine."""
    vecchia = nuova + "-vecchia"
    shutil.rmtree(vecchia, ignore_errors=True)
    if os.path.exists(dest):
        os.rename(dest, vecchia)
    # Al primo export la cartella che la contiene puo' non esserci: senza, si perderebbe il lavoro all'ultimo passo
    os.makedirs(os.path.dirname(os.path.abspath(dest)), exist_ok=True)
    os.rename(nuova, dest)
    shutil.rmtree(vecchia, ignore_errors=True)


def senza_accenti(s: str) -> str:
    r"""Minuscolo e senza segni diacritici: "Forlì" -> "forli".

    Identico a senzaAccenti() in lib/dati.ts. NFKD scompone le lettere
    accentate (e le legature), poi si tolgono i soli segni combinanti non
    spaziati (categoria Mn): in JavaScript l'equivalente e' \p{Mn}, non \p{M}.
    """
    scomposto = unicodedata.normalize("NFKD", s.lower())
    return "".join(c for c in scomposto if unicodedata.category(c) != "Mn")


def slug(s: str) -> str:
    """Chiave di file: solo [a-z0-9] separati da "-". Identica a slug() in lib/dati.ts."""
    return re.sub(r"[^a-z0-9]+", "-", senza_accenti(s)).strip("-")


def percorso_classifica(anno: int, metric: str, desc: bool,
                        fascia: str | None, region: str | None) -> str:
    """Percorso relativo a public/dati/. Identico a percorsoClassifica() in lib/dati.ts
    (che lo fa precedere da "/dati/").

    Italia: un file per verso e fascia, gia' tagliato ai primi 50. Regione: un file solo per metrica,
    con tutti i comuni e le posizioni od/oc; verso, fascia e taglio li applica il sito
    (selezionaClassifica in lib/dati.ts). Cosi' le classifiche sono ~240 file l'anno invece di 2.058,
    e il deploy resta sotto il limite di 20.000 file anche con gli anni nuovi."""
    if region:
        return f"classifiche/{anno}/{metric}-{slug(region)}.json"
    f = slug(fascia) if fascia else "tutte"
    return f"classifiche/{anno}/{metric}-{'disc' if desc else 'cresc'}-{f}-italia.json"


def scrivi(percorso: str, dati) -> None:
    os.makedirs(os.path.dirname(percorso), exist_ok=True)
    with open(percorso, "w", encoding="utf-8") as f:
        json.dump(dati, f, ensure_ascii=False, separators=(",", ":"), default=str)


def scalare(cur, fn: str, *args):
    cur.execute(f"select {fn}({', '.join('%s' for _ in args)})", args)
    return cur.fetchone()[0]


def tabella(cur, fn: str, *args) -> list[dict]:
    cur.execute(f"select * from {fn}({', '.join('%s' for _ in args)})", args)
    cols = [d.name for d in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


def parametri_anno(cur, anno: int) -> dict[str, dict]:
    """P1 e P4 stimati sulla cassa per tutti i comuni di un anno (vista parametri_cassa), per codice ISTAT."""
    cur.execute("""
        select m.istat_code, p.spese_rigide, p.servizio_debito
        from parametri_cassa p join municipalities m on m.id = p.municipality_id
        where p.year = %s
    """, (anno,))
    num = lambda v: None if v is None else float(v)  # numeric di Postgres -> numero JSON, non stringa
    return {r[0]: {"spese_rigide": num(r[1]), "servizio_debito": num(r[2])} for r in cur.fetchall()}


def righe_tabella(geo, parametri: dict[str, dict]) -> list[dict]:
    """Le proprieta' della mappa senza confini, piu' i due parametri (null se non stimabili)."""
    vuoto = {"spese_rigide": None, "servizio_debito": None}
    return [{**f["properties"], **parametri.get(f["properties"].get("istat"), vuoto)}
            for f in (geo or {}).get("features", [])]


def classifica_regione(cur, anno: int, metric: str, region: str) -> list[dict]:
    """Tutti i comuni della regione con un valore, con le due posizioni od (dal piu' alto) e oc
    (dal piu' basso) calcolate da classifica_completa: lo stesso ordinamento di get_ranking."""
    cur.execute("""
        select c.od, c.oc, c.istat, c.name, c.region, c.province, c.population, c.valore, c.fhi,
               c.autonomia, c.fascia, c.concentrata,
               ST_X(ST_PointOnSurface(m.geom))::double precision as lon,
               ST_Y(ST_PointOnSurface(m.geom))::double precision as lat
        from classifica_completa(%s, %s, %s) c
        join municipalities m on m.id = c.municipality_id
        order by c.od
    """, (anno, metric, region))
    cols = [d.name for d in cur.description]
    return [dict(zip(cols, r)) for r in cur.fetchall()]


# La sagoma del comune come tracciato SVG in un riquadro 1000x1000 (viewBox "0 0 1000 1000"): serve alla scheda e
# alle immagini social, non alle misure. In UTM 32 (metri), cosi' le proporzioni sono quelle vere; semplificata a
# 7 millesimi del lato e a coordinate intere, pesa circa 300 byte. Le parti sotto il 2% dell'area (scogli, enclave
# minute) si tolgono: a queste dimensioni sarebbero punti. Il contorno resta centrato nel riquadro.
# I pezzi vanno dal piu' grande al piu' piccolo: senza un ordine, due export degli stessi confini erano diversi.
SQL_SAGOME = """
    with parti as (
        select istat_code, (st_dump(st_transform(geom, 32632))).geom as g from municipalities
    ), pesate as (
        select istat_code, g, st_area(g) as a, sum(st_area(g)) over (partition by istat_code) as tot from parti
    ), unite as (
        select istat_code, st_collect(g order by a desc, st_xmin(g), st_ymin(g)) as g from pesate where a >= 0.02 * tot group by istat_code
    ), misure as (
        select istat_code, g, greatest(st_xmax(g) - st_xmin(g), st_ymax(g) - st_ymin(g)) as lato,
               (st_xmin(g) + st_xmax(g)) / 2 as cx, (st_ymin(g) + st_ymax(g)) / 2 as cy
        from unite
    )
    select istat_code, st_assvg(st_snaptogrid(st_simplifypreservetopology(
               st_translate(st_scale(st_translate(g, -cx, -cy), 1000 / lato, 1000 / lato), 500, -500), 7), 1), 1, 0)
    from misure
"""


def sagome(cur) -> dict[str, str]:
    """Il tracciato SVG del confine di ogni comune, per codice ISTAT."""
    cur.execute(SQL_SAGOME)
    return {istat: d for istat, d in cur.fetchall() if d}


def main() -> None:
    ap = argparse.ArgumentParser(description="Esporta i dati come JSON statici")
    ap.add_argument("--dest", required=True, help="Cartella di destinazione (public/dati)")
    ap.add_argument("--connessioni", type=int, default=8)
    a = ap.parse_args()

    load_dotenv()
    url = os.getenv("DATABASE_URL")
    if not url:
        sys.exit("DATABASE_URL mancante: copia .env.example in .env e compilalo.")

    finale = os.path.abspath(a.dest)
    # Si rigenera tutto: un file vecchio che sopravvive (un comune soppresso,
    # una classifica di un anno rimosso) sarebbe un dato falso servito online.
    if os.path.basename(finale) != "dati":
        sys.exit(f"Per sicurezza la destinazione deve chiamarsi 'dati', non {finale}")
    # Si scrive in una cartella a parte, FUORI da public/ (la build la pubblicherebbe), e la si mette al
    # posto di quella vera solo alla fine: un errore a meta' lascia intatti i dati di prima.
    dest = os.path.join(os.path.dirname(os.path.dirname(finale)), ".dati-in-corso")
    shutil.rmtree(dest, ignore_errors=True)
    os.makedirs(dest)

    with psycopg.connect(url) as conn, conn.cursor() as cur:
        anni: list[int] = scalare(cur, "get_available_years") or []
        if not anni:
            sys.exit("Nessun esercizio in budget_records: prima l'ETL.")
        scrivi(f"{dest}/anni.json", anni)
        scrivi(f"{dest}/metodo.json", {**METODO, "aggiornato": AGGIORNATO})
        print(f"→ esercizi: {anni}")

        scrivi(f"{dest}/nazionale.json",
               {str(y): scalare(cur, "get_national_averages", y) for y in anni})
        # P1 e P4 del DM 28/12/2018 ricostruiti sulla cassa: mediane e conteggi nazionali, uguali per tutti i comuni
        parametri_naz = {str(y): scalare(cur, "get_parametri_nazionali", y) for y in anni}

        for y in anni:
            geo = scalare(cur, "get_geo_budget", y)
            scrivi(f"{dest}/comuni-{y}.json", geo)
            # Le stesse righe senza confini, per la vista a tabella (alternativa accessibile alla mappa): pochi
            # centinaia di KB invece di diversi MB. Con spese rigide e servizio del debito, che sulla mappa non ci sono.
            scrivi(f"{dest}/tabella-{y}.json", righe_tabella(geo, parametri_anno(cur, y)))
            scrivi(f"{dest}/province-{y}.json", scalare(cur, "get_province_aggregates", y))
            print(f"→ mappa {y}: {os.path.getsize(f'{dest}/comuni-{y}.json')/1e6:.1f} MB")

        # Indice per la ricerca in browser: le stesse colonne di search_municipalities
        cur.execute("""
            select istat_code, name, region, province, population,
                   ST_X(ST_PointOnSurface(geom)), ST_Y(ST_PointOnSurface(geom))
            from municipalities order by istat_code
        """)
        indice = [dict(istat=i, name=n, region=r, province=p, population=pop,
                       lon=round(lon, 5), lat=round(lat, 5))
                  for i, n, r, p, pop, lon, lat in cur.fetchall()]
        scrivi(f"{dest}/indice.json", indice)
        print(f"→ indice: {len(indice)} comuni")

        contorni = sagome(cur)
        print(f"→ sagome: {len(contorni)} comuni")

        # Classifiche: tutte le combinazioni che il pannello puo' chiedere
        n_cl = 0
        for y in anni:
            filtri = scalare(cur, "get_ranking_filters", y)
            scrivi(f"{dest}/classifiche/filtri-{y}.json", filtri)
            fasce = [None] + [f["fascia"] for f in filtri["fasce"]]
            regioni = [None] + list(filtri["regioni"])
            for m in METRICHE:
                for desc in (True, False):
                    for fa in fasce:
                        righe = tabella(cur, "get_ranking", y, m, fa, None, desc, LIMITE_CLASSIFICA)
                        scrivi(f"{dest}/{percorso_classifica(y, m, desc, fa, None)}", righe)
                        n_cl += 1
                for re_ in regioni[1:]:
                    scrivi(f"{dest}/{percorso_classifica(y, m, True, None, re_)}", classifica_regione(cur, y, m, re_))
                    n_cl += 1
            print(f"→ classifiche {y}: {n_cl} file finora")

    # Un file per comune: storico + confronto per fascia per ogni anno.
    # get_peer_comparison scandisce l'intero anno a ogni chiamata (~50 ms):
    # 7.900 comuni x 5 anni in serie sarebbero mezz'ora, in parallelo pochi minuti.
    def esporta_comune(istat: str) -> None:
        with psycopg.connect(url) as c, c.cursor() as k:
            scrivi(f"{dest}/comune/{istat}.json", {
                "metodo": METODO["versione"],
                # Data dell'export: entra nella citazione della scheda ("dati aggiornati al ...")
                "aggiornato": AGGIORNATO,
                # Confine come tracciato SVG (viewBox 0 0 1000 1000), per la scheda e le immagini social
                "sagoma": contorni.get(istat),
                "history": scalare(k, "get_municipality_history", istat),
                "peers": {str(y): scalare(k, "get_peer_comparison", istat, y) for y in anni},
                # Spesa per area/natura/voce; null per gli anni senza dettaglio
                "categorie": {str(y): scalare(k, "get_categorie_comune", istat, y) for y in anni},
                # Reddito IRPEF per anno d'imposta (null se il comune non ha dati)
                "reddito": scalare(k, "get_reddito_comune", istat),
                # PNRR (progetti di cui il comune e' attuatore) e opere di coesione sul suo territorio
                "investimenti": scalare(k, "get_investimenti_comune", istat),
                # Appalti banditi dal comune (ANAC), anno per anno
                "appalti": scalare(k, "get_appalti_comune", istat),
                # Concorrenza nelle gare (offerte, ribasso) anno per anno; null senza gare aggiudicate
                "concorrenza": scalare(k, "get_concorrenza_comune", istat),
                # Notizie sui conti (titolo, fonte, data, link); null se non si e' mai cercato
                "notizie": scalare(k, "get_notizie_comune", istat),
                # Spese rigide e servizio del debito (P1 e P4 del DM 28/12/2018) stimati sulla cassa
                "parametri": {
                    "soglie": SOGLIE_PARAMETRI,
                    "anni": scalare(k, "get_parametri_comune", istat),
                    "nazionali": parametri_naz,
                },
            })

    codici = [v["istat"] for v in indice]
    with ThreadPoolExecutor(max_workers=a.connessioni) as ex:
        for i, _ in enumerate(ex.map(esporta_comune, codici), 1):
            if i % 1000 == 0:
                print(f"→ comuni: {i}/{len(codici)}")

    tot = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(dest) for f in fs)
    n = conta_file(dest)
    if n > MAX_FILE_DATI:
        sys.exit(f"✗ {n} file: troppi per Cloudflare Pages (al massimo {MAX_FILE_DATI} per i dati, 20.000 in tutto). "
                 f"I dati di prima sono rimasti in {finale}; l'export incompleto e' in {dest}. "
                 "Servono meno file (per esempio meno combinazioni di classifiche), non un deploy a meta'.")
    sostituisci_cartella(dest, finale)
    print(f"✔ {n} file, {tot/1e6:.0f} MB in {finale}")


if __name__ == "__main__":
    main()
