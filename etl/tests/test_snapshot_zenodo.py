"""Lo snapshot per Zenodo: CSV per anno, celle vuote per i mancanti, impronte verificabili."""
import csv
import hashlib
import importlib.util
import json
import sys
import zipfile
from pathlib import Path

QUI = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("snapshot", QUI / "06_snapshot_zenodo.py")
snapshot = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(snapshot)


def _dati(cartella: Path) -> None:
    cartella.mkdir(parents=True)
    (cartella / "anni.json").write_text("[2023,2024]")
    (cartella / "metodo.json").write_text(json.dumps({
        "versione": "2.0.1", "aggiornato": "2026-12-21", "percentile": "prova", "registro": "https://esempio"}))
    for anno in (2023, 2024):
        righe = [
            {"istat": "070006", "name": "Campobasso", "region": "Molise", "province": "Campobasso",
             "population": 47000, "fhi": 1, "debt_pc": None, "revenue_pc": 1500.5},
            {"istat": "015146", "name": "Milano", "region": "Lombardia", "province": "Milano",
             "population": 1370000, "fhi": None, "revenue_pc": 2500},
        ]
        (cartella / f"tabella-{anno}.json").write_text(json.dumps(righe), encoding="utf-8")


def test_lo_snapshot_ha_un_csv_per_anno_e_impronte_giuste(tmp_path, monkeypatch):
    dati = tmp_path / "dati"
    _dati(dati)
    monkeypatch.setattr(sys, "argv", ["x", "--dati", str(dati), "--dest", str(tmp_path / "out")])
    assert snapshot.main() == 0

    cartella = tmp_path / "out" / "parimetro-dati-2026-12-21"
    assert (tmp_path / "out" / "parimetro-dati-2026-12-21.zip").exists()
    with (cartella / "comuni-2024.csv").open(encoding="utf-8") as f:
        righe = list(csv.DictReader(f))
    # ordinate per codice ISTAT
    assert [r["codice_istat"] for r in righe] == ["015146", "070006"]
    # un dato mancante e' una cella vuota, non uno zero
    assert righe[0]["percentile"] == "" and righe[1]["percentile"] == "1"
    # una colonna vuota in tutti gli esercizi non si deposita, ne' si descrive
    assert "debito_per_abitante" not in righe[1]
    assert "debito" not in (cartella / "LEGGIMI.md").read_text(encoding="utf-8")

    for riga in (cartella / "SHA256SUMS").read_text().splitlines():
        impronta, nome = riga.split("  ")
        assert hashlib.sha256((cartella / nome).read_bytes()).hexdigest() == impronta

    with zipfile.ZipFile(tmp_path / "out" / "parimetro-dati-2026-12-21.zip") as z:
        nomi = {Path(n).name for n in z.namelist()}
    assert {"comuni-2023.csv", "comuni-2024.csv", "metodo.json", "NOTICE", "LEGGIMI.md", "SHA256SUMS"} <= nomi
