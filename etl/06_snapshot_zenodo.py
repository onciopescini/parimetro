"""Pacchetto dei dati per Zenodo: un archivio citabile con DOI.

Prende i file gia' esportati (05_esporta_statico.py) e ne fa uno snapshot autosufficiente:
- un CSV per esercizio, una riga per comune (dalle tabella-{anno}.json);
- metodo.json, cioe' la versione del metodo del percentile;
- NOTICE (licenze e attribuzioni delle fonti) e un LEGGIMI;
- SHA256SUMS, per verificare che i file non siano cambiati.

Non legge il database: lo snapshot contiene esattamente quello che il sito pubblica.

    python 06_snapshot_zenodo.py --dati ../web/public/dati --dest ../snapshot
"""
import argparse
import csv
import hashlib
import json
import shutil
import sys
import zipfile
from pathlib import Path

RADICE = Path(__file__).resolve().parent.parent

# Colonne nell'ordine del CSV: (chiave nel JSON, intestazione, descrizione per il LEGGIMI)
COLONNE = [
    ("istat", "codice_istat", "codice ISTAT del comune (6 cifre)"),
    ("name", "comune", "nome del comune"),
    ("province", "provincia", "provincia o citta' metropolitana"),
    ("region", "regione", "regione"),
    ("population", "popolazione", "popolazione residente usata per i valori pro capite"),
    ("revenue_total", "entrate_euro", "incassi totali dell'esercizio (cassa, SIOPE)"),
    ("expenditure_total", "spese_euro", "pagamenti totali dell'esercizio (cassa, SIOPE)"),
    ("surplus_deficit", "saldo_euro", "incassi meno pagamenti"),
    ("revenue_pc", "entrate_per_abitante", "entrate per abitante, euro"),
    ("expenditure_pc", "spese_per_abitante", "spese per abitante, euro"),
    ("debt_total", "debito_euro", "debito residuo, dove disponibile"),
    ("debt_pc", "debito_per_abitante", "debito per abitante, euro"),
    ("reddito_medio", "reddito_medio_irpef", "reddito imponibile IRPEF medio per contribuente, euro"),
    ("fhi", "percentile", "percentile 0-100 nel gruppo di confronto; vuoto se non calcolabile"),
]


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for blocco in iter(lambda: f.read(1 << 20), b""):
            h.update(blocco)
    return h.hexdigest()


def colonne_con_dati(tabelle: list[list[dict]]) -> list[tuple[str, str, str]]:
    """Le colonne vuote in tutti gli esercizi (oggi il debito) restano fuori: un deposito e' permanente."""
    return [c for c in COLONNE if any(r.get(c[0]) is not None for t in tabelle for r in t)]


def scrivi_csv(righe: list[dict], dest: Path, elenco: list[tuple[str, str, str]]) -> int:
    righe = sorted(righe, key=lambda r: r.get("istat") or "")
    with dest.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow([c[1] for c in elenco])
        for r in righe:
            # None resta cella vuota: un dato mancante non e' uno zero
            w.writerow(["" if r.get(k) is None else r.get(k) for k, _, _ in elenco])
    return len(righe)


def leggimi(metodo: dict, conteggi: dict[int, int], elenco: list[tuple[str, str, str]]) -> str:
    anni = ", ".join(f"{a} ({n} comuni)" for a, n in sorted(conteggi.items()))
    colonne = "\n".join(f"- `{c[1]}`: {c[2]}" for c in elenco)
    return f"""# Parimetro, dati dei bilanci comunali

Snapshot dei dati pubblicati su https://parimetro.it, aggiornati al {metodo.get('aggiornato', '?')}.

Esercizi: {anni}.

Il percentile e' calcolato con il metodo {metodo['versione']} ({metodo['percentile']}).
Registro delle versioni del metodo: {metodo['registro']}

## File

- `comuni-ANNO.csv`: una riga per comune, UTF-8, separatore virgola. Celle vuote = dato non disponibile.
- `metodo.json`: versione del metodo del percentile.
- `NOTICE`: fonti, licenze e attribuzioni.
- `SHA256SUMS`: impronte dei file, da verificare con `sha256sum -c SHA256SUMS`.

## Colonne

{colonne}

## Avvertenze

- Sono dati di **cassa**, cioe' incassi e pagamenti dell'anno, non di competenza.
- Il percentile e' una posizione fra comuni dello stesso gruppo, non un giudizio sull'amministrazione.
- Le proprieta' principali del calcolo del percentile sono dimostrate in Lean 4. Un test confronta ogni
  punteggio pubblicato con la specifica: vedi la cartella `verifica/` del codice sorgente.

## Licenza

I dati sono rilasciati in CC BY-SA 4.0, perche' una delle fonti (ANAC) e' in CC BY-SA. Chi li riusa
deve mantenere le attribuzioni del NOTICE. Il codice di Parimetro e' rilasciato con licenza MIT:
https://github.com/onciopescini/parimetro
"""


def main() -> int:
    ap = argparse.ArgumentParser(description="Snapshot dei dati per Zenodo")
    ap.add_argument("--dati", required=True, help="cartella dei dati esportati (web/public/dati)")
    ap.add_argument("--dest", required=True, help="cartella in cui scrivere lo zip")
    a = ap.parse_args()

    dati = Path(a.dati)
    metodo = json.loads((dati / "metodo.json").read_text(encoding="utf-8"))
    anni = json.loads((dati / "anni.json").read_text(encoding="utf-8"))
    anni = anni.get("anni", anni) if isinstance(anni, dict) else anni

    nome = f"parimetro-dati-{metodo.get('aggiornato', 'senza-data')}"
    lavoro = Path(a.dest) / nome
    if lavoro.exists():
        shutil.rmtree(lavoro)
    lavoro.mkdir(parents=True)

    tabelle: dict[int, list[dict]] = {}
    for anno in sorted(int(x) for x in anni):
        sorgente = dati / f"tabella-{anno}.json"
        if not sorgente.exists():
            print(f"manca {sorgente}", file=sys.stderr)
            return 1
        tabelle[anno] = json.loads(sorgente.read_text(encoding="utf-8"))

    elenco = colonne_con_dati(list(tabelle.values()))
    conteggi = {a: scrivi_csv(t, lavoro / f"comuni-{a}.csv", elenco) for a, t in tabelle.items()}

    shutil.copy(dati / "metodo.json", lavoro / "metodo.json")
    shutil.copy(RADICE / "NOTICE", lavoro / "NOTICE")
    (lavoro / "LEGGIMI.md").write_text(leggimi(metodo, conteggi, elenco), encoding="utf-8", newline="\n")

    file = sorted(p for p in lavoro.iterdir() if p.is_file())
    (lavoro / "SHA256SUMS").write_text(
        "".join(f"{sha256(p)}  {p.name}\n" for p in file), encoding="utf-8", newline="\n"
    )

    archivio = Path(a.dest) / f"{nome}.zip"
    with zipfile.ZipFile(archivio, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(lavoro.iterdir()):
            z.write(p, f"{nome}/{p.name}")
    print(f"{archivio}: {archivio.stat().st_size // 1024} KB, esercizi {conteggi}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
