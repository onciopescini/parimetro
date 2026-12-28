"""Contratto tra l'esportatore Python e il sito TypeScript.

L'esportatore scrive i file, il sito li cerca per nome: se i due calcolano il
nome in modo diverso la pagina resta vuota senza nessun errore evidente.
Le tabelle sono UNA sola copia, in web/tests/fixtures/*.json: le leggono sia questi
test sia quelli TypeScript del sito, quindi non possono divergere.
"""
import json
import pathlib

import pytest

QUI = pathlib.Path(__file__).resolve().parents[2] / "web" / "tests" / "fixtures"
SLUG = json.loads((QUI / "slug-cases.json").read_text(encoding="utf-8"))
CLASSIFICHE = json.loads((QUI / "classifica-cases.json").read_text(encoding="utf-8"))


@pytest.mark.parametrize("caso", SLUG, ids=lambda c: repr(c["input"]))
def test_slug(esportatore, caso):
    assert esportatore.slug(caso["input"]) == caso["expected"]


def test_slug_idempotente(esportatore):
    for caso in SLUG:
        assert esportatore.slug(esportatore.slug(caso["input"])) == esportatore.slug(caso["input"])


@pytest.mark.parametrize("caso", CLASSIFICHE, ids=lambda c: c["expected"])
def test_percorso_classifica(esportatore, caso):
    assert (
        esportatore.percorso_classifica(
            caso["anno"], caso["metric"], caso["desc"], caso["fascia"], caso["region"]
        )
        == caso["expected"]
    )


def test_percorsi_diversi_non_collidono(esportatore):
    """Italia: un file per metrica, verso e fascia. Regione: un file per metrica (verso e fascia li
    applica il sito), quindi combinazioni che differiscono solo per verso o fascia lo condividono."""
    metriche = ("fhi", "autonomia", "expenditure_pc", "revenue_pc")
    fasce = (None, "sotto 1.000 abitanti", "da 1.000 a 5.000 abitanti")
    regioni = ("Lombardia", "Valle D'Aosta")
    italia = {esportatore.percorso_classifica(2024, m, d, f, None)
              for m in metriche for d in (True, False) for f in fasce}
    assert len(italia) == len(metriche) * 2 * len(fasce)
    per_regione = {(m, r): {esportatore.percorso_classifica(2024, m, d, f, r) for d in (True, False) for f in fasce}
                   for m in metriche for r in regioni}
    assert all(len(p) == 1 for p in per_regione.values())
    tutti = italia | set().union(*per_regione.values())
    assert len(tutti) == len(italia) + len(metriche) * len(regioni)


def test_sagome_solo_quelle_presenti(esportatore):
    """Un confine vuoto non diventa una stringa vuota nel JSON: il sito mostra la sagoma solo se c'e'."""

    class Cursore:
        def execute(self, sql):
            assert "st_assvg" in sql.lower()

        def fetchall(self):
            return [("070006", "M0 0L10 0L10 10Z"), ("999999", None), ("999998", "")]

    assert esportatore.sagome(Cursore()) == {"070006": "M0 0L10 0L10 10Z"}
