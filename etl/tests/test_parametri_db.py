"""parametri_cassa: P1 e P4 del DM 28/12/2018 stimati sui pagamenti SIOPE.

Ogni test lavora in una transazione annullata. Richiede TEST_DATABASE_URL e le migrazioni applicate.
"""
import os
from decimal import Decimal

import psycopg
import pytest

URL = os.environ.get("TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not URL, reason="serve TEST_DATABASE_URL")

ANNO = 2099
POLIGONO = "MULTIPOLYGON(((0 0,1 0,1 1,0 1,0 0)))"


@pytest.fixture
def db():
    with psycopg.connect(URL) as conn:
        try:
            yield conn
        finally:
            conn.rollback()


def bilancio(c, n, correnti, voci, abitanti=1000):
    mid = c.execute(
        "insert into municipalities (istat_code, name, region, province, population, geom) "
        "values (%s, %s, 'Prova', 'Prova', %s, ST_GeomFromText(%s, 4326)) returning id",
        (f"P{n:05d}", f"Comune P{n:05d}", abitanti, POLIGONO),
    ).fetchone()[0]
    bid = c.execute(
        "insert into budget_records (municipality_id, year, population, revenue_current) "
        "values (%s, %s, %s, %s) returning id",
        (mid, ANNO, abitanti, correnti),
    ).fetchone()[0]
    for codice, importo in voci.items():
        # Le voci rimandano al piano dei conti (spese_voci): nel database di prova puo' essere vuoto
        c.execute(
            "insert into spese_voci (codice, descrizione, area, natura) values (%s, 'prova', 'prova', 'prova') "
            "on conflict (codice) do nothing",
            (codice,),
        )
        c.execute("insert into budget_items (budget_id, codice, importo) values (%s, %s, %s)", (bid, codice, importo))
    return f"P{n:05d}"


def parametri(c, istat):
    return c.execute("select get_parametri_comune(%s)", (istat,)).fetchone()[0][str(ANNO)]


VOCI = {
    "U1010101001": 200_000,  # stipendi
    "U1020101001": 15_000,   # IRAP
    "U1030102001": 500_000,  # beni e servizi: non e' spesa rigida
    "U1070501001": 30_000,   # interessi su mutui
    "U1070602001": 4_000,    # interessi di mora: in P1, non in P4
    "U4030104001": 50_000,   # rimborso prestiti
}


def test_formule_di_p1_e_p4(db):
    istat = bilancio(db, 1, 1_000_000, VOCI)
    p = parametri(db, istat)
    # P1 = (200.000 + 15.000 + 34.000 + 50.000) / 1.000.000
    assert Decimal(str(p["spese_rigide"])) == Decimal("29.90")
    # P4 = (34.000 - 4.000 + 50.000) / 1.000.000
    assert Decimal(str(p["servizio_debito"])) == Decimal("8.00")
    # Interessi e rimborsi per abitante: 84.000 / 1.000
    assert Decimal(str(p["debito_pagato_pc"])) == Decimal("84.00")
    assert p["incassi_incompleti"] is False


def test_incassi_incompleti_non_danno_rapporti(db):
    # Spese rigide maggiori di tutte le entrate correnti: riscossioni trasmesse solo in parte
    istat = bilancio(db, 2, 100_000, VOCI)
    p = parametri(db, istat)
    assert p["spese_rigide"] is None and p["servizio_debito"] is None
    assert p["incassi_incompleti"] is True


def test_senza_voci_di_spesa_niente_zero(db):
    istat = bilancio(db, 3, 1_000_000, {})
    p = parametri(db, istat)
    assert p["spese_rigide"] is None and p["servizio_debito"] is None and p["debito_pagato_pc"] is None


def test_senza_entrate_correnti_non_calcolabile(db):
    istat = bilancio(db, 4, None, VOCI)
    p = parametri(db, istat)
    assert p["spese_rigide"] is None and p["incassi_incompleti"] is False


def test_riferimento_nazionale_esclude_gli_incompleti(db):
    bilancio(db, 5, 1_000_000, VOCI)
    bilancio(db, 6, 100_000, VOCI)
    naz = db.execute("select get_parametri_nazionali(%s)", (ANNO,)).fetchone()[0]
    assert naz["n"] == 1
    assert naz["incassi_incompleti"] == 1
    assert Decimal(str(naz["mediana_spese_rigide"])) == Decimal("29.9")
