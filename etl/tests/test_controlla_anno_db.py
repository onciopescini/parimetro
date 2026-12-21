"""controlla_anno.py: un esercizio rotto non passa i controlli."""
import importlib
import os

import psycopg
import pytest

URL = os.environ.get("TEST_DATABASE_URL")
pytestmark = pytest.mark.skipif(not URL, reason="serve TEST_DATABASE_URL")

controlla = importlib.import_module("controlla_anno")


def test_anno_vuoto_non_passa():
    with psycopg.connect(URL) as conn:
        risultati = {r["controllo"]: r for r in controlla.esegui(conn, 2097)}
    assert not risultati["comuni con bilancio"]["ok"]
    assert risultati["comuni con bilancio"]["valore"] == 0


def test_ogni_controllo_ha_una_regola():
    for nome, sql, ok, regola in controlla.CONTROLLI:
        assert "%(anno)s" in sql, nome
        assert regola, nome
