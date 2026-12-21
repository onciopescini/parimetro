#!/usr/bin/env python3
# ============================================================
# Controlli su un esercizio importato, prima di esportarlo.
#
# Dopo ogni import SIOPE (o un refresh_fhi) dice se l'anno e' pubblicabile: copertura per regione, dati
# mancanti, salto della spesa rispetto all'anno prima, percentile calcolato, incassi incompleti. Ogni
# controllo ha una soglia; sopra la soglia il codice d'uscita e' 1 e l'aggiornamento si ferma.
# Le soglie sono larghe di proposito: servono a fermare un import rotto (una regione mancante, gli
# importi in centesimi, i cumulati sommati), non a giudicare i comuni.
#
# Uso:
#   python controlla_anno.py --anno 2025
#   python controlla_anno.py --anno 2025 --json        # risultato leggibile da uno script
# ============================================================
import argparse
import json
import os
import sys

import psycopg
from dotenv import load_dotenv

# (nome, query che restituisce un solo valore, controllo sul valore, spiegazione)
# %(anno)s e' l'esercizio controllato.
CONTROLLI = [
    (
        "comuni con bilancio",
        "select count(*) from budget_records where year = %(anno)s",
        lambda v: v >= 7800,
        "almeno 7.800 comuni su 7.896: meno vuol dire un file regionale saltato",
    ),
    (
        "regione con la copertura piu' bassa (%)",
        """select min(100.0 * coalesce(b.n, 0) / m.n) from
             (select region, count(*) n from municipalities group by region) m
             left join (select m.region, count(*) n from budget_records r join municipalities m
                        on m.id = r.municipality_id where r.year = %(anno)s group by m.region) b
             on b.region = m.region""",
        lambda v: v is not None and v >= 95,
        "ogni regione deve avere almeno il 95% dei suoi comuni",
    ),
    (
        "comuni senza incassi (%)",
        """select 100.0 * count(*) filter (where revenue_total is null) / nullif(count(*), 0)
           from budget_records where year = %(anno)s""",
        lambda v: v is not None and v <= 2,
        "al massimo il 2%: di solito il tesoriere non ha trasmesso le riscossioni",
    ),
    (
        "spesa per abitante sull'anno prima (%)",
        """select 100.0 * (sum(expenditure_total) filter (where year = %(anno)s) / nullif(sum(population) filter (where year = %(anno)s), 0))
                 / nullif(sum(expenditure_total) filter (where year = %(anno)s - 1) / nullif(sum(population) filter (where year = %(anno)s - 1), 0), 0) - 100
           from budget_records where year in (%(anno)s, %(anno)s - 1)""",
        lambda v: v is None or -20 <= v <= 20,
        "entro ±20%: un salto maggiore e' quasi sempre un errore di import (unita', cumulati); None se manca l'anno prima",
    ),
    (
        "percentile calcolato sui comuni completi (%)",
        """select 100.0 * count(*) filter (where financial_health_score is not null)
                 / nullif(count(*) filter (where revenue_current > 0 and revenue_total - coalesce(loans_in, 0) > 0
                                           and own_revenue is not null), 0)
           from budget_records where year = %(anno)s""",
        lambda v: v is not None and v >= 99,
        "almeno il 99%: se e' basso, refresh_fhi() non e' stato lanciato dopo l'import",
    ),
    (
        "incassi correnti incompleti (%)",
        """select 100.0 * count(*) filter (where p.incassi_incompleti) / nullif(count(*), 0)
           from parametri_cassa p where p.year = %(anno)s""",
        lambda v: v is not None and v <= 2,
        "al massimo il 2% dei comuni con spese rigide oltre tutte le entrate correnti",
    ),
    (
        "comuni senza voci di spesa (%)",
        """select 100.0 * count(*) filter (where not exists (select 1 from budget_items i where i.budget_id = r.id))
                 / nullif(count(*), 0)
           from budget_records r where r.year = %(anno)s""",
        lambda v: v is not None and v <= 2,
        "al massimo il 2%: senza voci non ci sono spesa per categoria ne' parametri",
    ),
]


def esegui(conn, anno: int) -> list[dict]:
    risultati = []
    with conn.cursor() as cur:
        for nome, sql, ok, spiegazione in CONTROLLI:
            cur.execute(sql, {"anno": anno})
            v = cur.fetchone()[0]
            v = float(v) if v is not None else None
            risultati.append({"controllo": nome, "valore": v, "ok": bool(ok(v)), "regola": spiegazione})
    return risultati


def main() -> None:
    ap = argparse.ArgumentParser(description="Controlli su un esercizio importato")
    ap.add_argument("--anno", type=int, required=True)
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()

    load_dotenv()
    url = os.getenv("DATABASE_URL")
    if not url:
        sys.exit("DATABASE_URL mancante: copia .env.example in .env e compilalo.")
    with psycopg.connect(url) as conn:
        risultati = esegui(conn, a.anno)

    if a.json:
        print(json.dumps(risultati, ensure_ascii=False, indent=2))
    else:
        for r in risultati:
            v = "n.d." if r["valore"] is None else f"{r['valore']:.1f}"
            print(f"{'✔' if r['ok'] else '✗'} {r['controllo']}: {v}  ({r['regola']})")
    falliti = [r for r in risultati if not r["ok"]]
    if falliti:
        print(f"✗ {len(falliti)} controlli falliti per il {a.anno}: non esportare.", file=sys.stderr)
        sys.exit(1)
    print(f"✔ {a.anno}: tutti i controlli passati")


if __name__ == "__main__":
    main()
