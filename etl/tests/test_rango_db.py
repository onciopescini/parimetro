"""refresh_fhi(): il rango nella fascia e il suo ricalcolo dopo un reimport.

Ogni test costruisce i propri dati dentro una transazione che viene SEMPRE
annullata: il database resta com'era. Richiede TEST_DATABASE_URL e le
migrazioni applicate; si salta da solo altrimenti.
"""
import os

import psycopg
import pytest

URL = os.environ.get("TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not URL, reason="serve TEST_DATABASE_URL")

# Esercizi che nessun dato vero usa: il rango si calcola per anno e fascia,
# quindi i comuni di prova restano soli anche col database pieno.
ANNO = 2099
ALTRO_ANNO = 2098
POLIGONO = "MULTIPOLYGON(((0 0,1 0,1 1,0 1,0 0)))"


@pytest.fixture
def db():
    """Connessione con transazione aperta, mai confermata."""
    with psycopg.connect(URL) as conn:
        try:
            yield conn
        finally:
            conn.rollback()


def comune(c, n, anni):
    """Crea un comune da 3.000 abitanti con un bilancio per anno. Ritorna {anno: id bilancio}."""
    mid = c.execute(
        "insert into municipalities (istat_code, name, region, province, population, geom) "
        "values (%s, %s, 'Prova', 'Prova', 3000, ST_GeomFromText(%s, 4326)) returning id",
        (f"R{n:05d}", f"Comune R{n:05d}", POLIGONO),
    ).fetchone()[0]
    ids = {}
    for anno, (proprie, correnti, totali, avanzo) in anni.items():
        ids[anno] = c.execute(
            "insert into budget_records (municipality_id, year, population, own_revenue, "
            "revenue_current, revenue_total, surplus_deficit, loans_in, loans_out) "
            "values (%s, %s, 3000, %s, %s, %s, %s, 0, 0) returning id",
            (mid, anno, proprie, correnti, totali, avanzo),
        ).fetchone()[0]
    return ids


def rango(c, bid):
    return c.execute(
        "select financial_health_score from budget_records where id = %s", (bid,)
    ).fetchone()[0]


def test_entrate_tornate_null_tolgono_il_rango(db):
    a = comune(db, 1, {ANNO: (500, 1000, 1200, 100)})
    b = comune(db, 2, {ANNO: (800, 1000, 1200, 300)})
    db.execute("select refresh_fhi(%s)", (ANNO,))
    assert rango(db, a[ANNO]) is not None
    assert rango(db, b[ANNO]) is not None

    # Il reimport porta le entrate di A a NULL: niente autonomia ne' saldo
    db.execute(
        "update budget_records set own_revenue = null, revenue_current = null, "
        "revenue_total = null, surplus_deficit = null where id = %s",
        (a[ANNO],),
    )
    db.execute("select refresh_fhi(%s)", (ANNO,))

    assert rango(db, a[ANNO]) is None, "il rango vecchio e' sopravvissuto al reimport"
    assert rango(db, b[ANNO]) is not None


def test_il_ricalcolo_di_un_anno_non_tocca_gli_altri(db):
    a = comune(db, 1, {ANNO: (500, 1000, 1200, 100), ALTRO_ANNO: (500, 1000, 1200, 100)})
    comune(db, 2, {ANNO: (800, 1000, 1200, 300), ALTRO_ANNO: (800, 1000, 1200, 300)})
    db.execute("select refresh_fhi(%s)", (ALTRO_ANNO,))
    prima = rango(db, a[ALTRO_ANNO])
    assert prima is not None

    db.execute(
        "update budget_records set own_revenue = null, revenue_current = null, "
        "revenue_total = null, surplus_deficit = null where id = %s",
        (a[ALTRO_ANNO],),
    )
    db.execute("select refresh_fhi(%s)", (ANNO,))

    assert rango(db, a[ALTRO_ANNO]) == prima


# --- Metodo 2.0: gruppo di confronto per regime regionale -------------------

def comune_in(c, n, regione, provincia, popolazione, proprie, correnti, avanzo):
    """Comune di una regione data, con un bilancio nell'anno di prova. Ritorna l'id del bilancio."""
    mid = c.execute(
        "insert into municipalities (istat_code, name, region, province, population, geom) "
        "values (%s, %s, %s, %s, %s, ST_GeomFromText(%s, 4326)) returning id",
        (f"G{n:05d}", f"Comune G{n:05d}", regione, provincia, popolazione, POLIGONO),
    ).fetchone()[0]
    return c.execute(
        "insert into budget_records (municipality_id, year, population, own_revenue, "
        "revenue_current, revenue_total, surplus_deficit, loans_in, loans_out) "
        "values (%s, %s, %s, %s, %s, 1200, %s, 0, 0) returning id",
        (mid, ANNO, popolazione, proprie, correnti, avanzo),
    ).fetchone()[0]


def test_le_regioni_speciali_si_confrontano_fra_loro(db):
    # Due comuni sardi con autonomia bassa (per legge) e due di una regione
    # ordinaria con autonomia alta. Nel gruppo unico i sardi finivano in fondo.
    s1 = comune_in(db, 1, "Sardegna", "Cagliari", 3000, 200, 1000, 100)
    s2 = comune_in(db, 2, "Sardegna", "Cagliari", 3000, 300, 1000, 200)
    o1 = comune_in(db, 3, "Prova", "Prova", 3000, 700, 1000, 100)
    o2 = comune_in(db, 4, "Prova", "Prova", 3000, 800, 1000, 200)
    db.execute("select refresh_fhi(%s)", (ANNO,))
    # Il migliore di ciascun gruppo e' in cima al SUO gruppo
    assert rango(db, s2) == 100 and rango(db, s1) == 0
    assert rango(db, o2) == 100 and rango(db, o1) == 0


def test_trento_e_bolzano_sono_gruppi_distinti(db):
    gruppi = db.execute(
        "select gruppo_confronto('Trentino-Alto Adige/Südtirol', 'Trento', 3000), "
        "gruppo_confronto('Trentino-Alto Adige/Südtirol', 'Bolzano/Bozen', 3000), "
        "gruppo_confronto('Valle d''Aosta/Vallée d''Aoste', 'Aosta', 34000), "
        "gruppo_confronto('Lombardia', 'Milano', 34000)"
    ).fetchone()
    assert gruppi == (
        "Provincia di Trento, da 1.000 a 5.000 abitanti",
        "Provincia di Bolzano, sotto 5.000 abitanti",
        "Valle d'Aosta, oltre 1.000 abitanti",
        "statuto ordinario, da 20.000 a 60.000 abitanti",
    )


def test_senza_una_componente_non_c_e_punteggio(db):
    # Prima, con il solo saldo, il comune riceveva quel percentile pieno:
    # il dato mancante veniva premiato.
    a = comune_in(db, 1, "Prova", "Prova", 3000, 500, 1000, 100)
    b = comune_in(db, 2, "Prova", "Prova", 3000, 600, 1000, 200)
    solo_saldo = comune_in(db, 3, "Prova", "Prova", 3000, None, None, 900)
    db.execute("select refresh_fhi(%s)", (ANNO,))
    assert rango(db, solo_saldo) is None
    assert rango(db, a) == 0 and rango(db, b) == 100


def test_il_confronto_dichiara_il_gruppo_del_percentile(db):
    comune_in(db, 1, "Sicilia", "Palermo", 30000, 300, 1000, 100)
    comune_in(db, 2, "Sicilia", "Palermo", 25000, 400, 1000, 100)
    db.execute("select refresh_fhi(%s)", (ANNO,))
    p = db.execute("select get_peer_comparison('G00001', %s)", (ANNO,)).fetchone()[0]
    assert p["gruppo_percentile"] == "Sicilia, oltre 20.000 abitanti"
    assert p["metodo"] == "2.0.1"
    assert p["n_gruppo"] >= 2


# --- Metodo 2.0.1: aritmetica esatta ----------------------------------------

def test_pari_merito_esatti_hanno_lo_stesso_percentile(db):
    # Posizioni (autonomia, saldo): (0, 2), (2, 0), (1, 1). La somma e' 2 per tutti: sono pari merito e devono avere
    # lo stesso percentile, qualunque cosa faccia la virgola mobile con la media dei due rank.
    a = comune_in(db, 1, "Prova", "Prova", 3000, 100, 1000, 300)
    b = comune_in(db, 2, "Prova", "Prova", 3000, 300, 1000, 100)
    c = comune_in(db, 3, "Prova", "Prova", 3000, 200, 1000, 200)
    db.execute("select refresh_fhi(%s)", (ANNO,))
    assert rango(db, a) == rango(db, b) == rango(db, c) == 0


def test_la_meta_si_arrotonda_per_eccesso(db):
    # Nove comuni in ordine su entrambe le componenti: posizioni 0..8 su 8, cioe' 0; 12,5; 25; 37,5; ... 100.
    # Con round(double) le meta' andavano al pari (12; 62); ora per eccesso, come round(numeric).
    ids = [comune_in(db, i, "Prova", "Prova", 3000, 100 + 10 * i, 1000, 100 + 10 * i) for i in range(9)]
    db.execute("select refresh_fhi(%s)", (ANNO,))
    assert [rango(db, x) for x in ids] == [0, 13, 25, 38, 50, 63, 75, 88, 100]
