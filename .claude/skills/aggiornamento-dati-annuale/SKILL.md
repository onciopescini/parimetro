---
name: aggiornamento-dati-annuale
description: Carica in Parimetro un nuovo esercizio SIOPE (o ricarica un anno), dal download alla pubblicazione, con controlli, test Lean differenziale, backup e prova di ripristino. Usala quando l'utente chiede di "caricare il 2025", "aggiornare i dati", "importare un nuovo anno" o rifare un anno dopo una correzione della fonte.
---

# Aggiornamento dati annuale

Porta un esercizio dal catalogo SIOPE al sito. L'ordine conta: ogni passo presuppone il precedente. Se un passo fallisce ci si ferma, si spiega all'utente che cosa è successo e non si va avanti.

Riferimenti: `docs/operazioni.md` (procedure), `etl/README.md` (comandi e trappole della fonte), `verifica/README.md` (test Lean).

## Regole

- **Pubblicare richiede il sì dell'utente.** Vale per il deploy (`selfhost/pubblica.sh`), per il push e per il caricamento su R2. Prima del deploy ci si ferma e si chiede.
- **Due cose non si toccano:** il cluster `17/main` della WSL, che ha pgvector e non è nostro, e il Postgres Windows sulla porta 5432.
- **La password del database** sta in `etl/.env`. Non va mai scritta in chat né in un comando visibile.
- **Comandi da Git Bash:**
  - `MSYS_NO_PATHCONV=1` per i percorsi `/mnt/c/...` passati alla WSL;
  - `PYTHONUTF8=1` per i log di Python.

## 0. Accendere l'officina

```bash
wsl -d Ubuntu -u root -- pg_ctlcluster 17 mappabilanci start
```

La WSL si spegne dopo circa un minuto senza processi. Per tutto il lavoro tienila sveglia con un comando in background: `wsl -d Ubuntu -- sleep 3500`. Se una query dice "No such file or directory" sul socket, il cluster si è spento: riaccendilo.

## 1. La fonte c'è?

Il catalogo è `https://bdap-opendata.rgs.mef.gov.it/SpodCkanApi/api/3/action`. Se risponde con una pagina HTML "manutenzione straordinaria", è fermo: dillo all'utente e fermati.

Un anno è completo quando il file di dicembre di tutte le 20 regioni ha le righe del mese 12, perché gli importi sono cumulati. Di solito succede a marzo dell'anno dopo.

## 2. Backup prima di toccare

```bash
cd selfhost && MSYS_NO_PATHCONV=1 PG_DUMP_CMD="wsl -d Ubuntu -u postgres -- pg_dump -Fc -p 5433 mappabilanci" ./backup.sh --solo-locale
```

`--solo-locale` evita il caricamento su R2, che va chiesto all'utente.

## 3. Migrazioni, download, import

```bash
cd etl
python applica_migrazioni.py
PYTHONUTF8=1 python scarica_siope.py --anno ANNO --dest ./siope_ANNO
PYTHONUTF8=1 python 04_import_siope.py --dir ./siope_ANNO --year ANNO
```

Serve anche la popolazione dell'anno, se non c'è: `02_import_population.py` (vedi `etl/README.md`). L'import lancia `refresh_fhi()` da solo.

## 4. Controlli contro la fonte

```bash
PYTHONUTF8=1 python controlla_anno.py --anno ANNO
```

Se un controllo fallisce (esce con codice 1), fermati e mostra all'utente le righe con ✗. Poi confronta a campione 3 comuni con la fonte: un capoluogo, un comune medio e uno piccolo. Prendi da SIOPE il totale dei pagamenti di dicembre e confrontalo con `expenditure_total` in `budget_records`: devono coincidere al centesimo.

## 5. Test differenziale Lean

```bash
wsl -d Ubuntu -u root --cd /mnt/c/dev/mappabilanci/parimetro/verifica -- env ELAN_HOME=/home/alfonsopescini/.elan PSQL="sudo -u postgres psql" LAKE=/home/alfonsopescini/.elan/bin/lake bash ./differenziale.sh
```

Deve uscire con 0, cioè "0 differenze". Con 1 il database non rispetta la specifica del percentile: non si pubblica. Mostra le righe diverse e indaga.

## 6. Test

```bash
cd etl && TEST_DATABASE_URL=<database di prova con le migrazioni> python -m pytest -q
```

Il database di prova si crea con `createdb parimetro_test` più `python applica_migrazioni.py` sull'URL di prova, e alla fine si cancella.

## 7. Backup nuovo e prova di ripristino

```bash
cd selfhost && MSYS_NO_PATHCONV=1 PG_DUMP_CMD="wsl -d Ubuntu -u postgres -- pg_dump -Fc -p 5433 mappabilanci" ./backup.sh --solo-locale
MSYS_NO_PATHCONV=1 wsl -d Ubuntu -u postgres -- bash /mnt/c/dev/mappabilanci/parimetro/selfhost/prova-ripristino.sh
```

Deve finire con "✔ ripristino verificato".

## 8. Export e controlli del sito

```bash
cd etl && PYTHONUTF8=1 python 05_esporta_statico.py --dest ../web/public/dati
```

L'export si ferma da solo oltre 19.000 file, il limite di Cloudflare Pages. Con il 2025 si arriva vicino al limite: vedi `docs/piano-file-2025.md` per il progetto dati separato.

Poi apri il sito in locale (`cd web && npm run build && npx wrangler pages dev out --port 8798`). Controlla una scheda (`/comune/torino-001272`), la mappa sull'anno nuovo e `/dati/metodo.json`.

## 9. Pubblicare: solo con il sì dell'utente

Chiedi: «Pubblico il sito con i dati ANNO?». Solo dopo il sì:

```bash
./selfhost/pubblica.sh --solo-build
```

Lo script mette il tag `rilascio-AAAAMMGG-HHMM`. Il push del tag e dei commit va chiesto a parte.

## 10. Dopo

- Aggiorna `ROADMAP.md` e la data nella pagina `/stampa`, se cita l'ultimo anno.
- Scrivi una bozza di comunicato di 5 righe per l'utente: anno caricato, comuni coperti, una cifra nazionale (la spesa per abitante, verificata con una query) e il link. Non inviarla.
- Proponi lo snapshot Zenodo (`etl/06_snapshot_zenodo.py`, vedi `docs/zenodo.md`). Il deposito lo fa l'utente.
