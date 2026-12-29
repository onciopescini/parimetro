# Depositi su Zenodo (DOI)

Zenodo è l'archivio aperto del CERN. Dà a ogni deposito un DOI permanente, e quindi chi cita Parimetro in una relazione o in un articolo può rimandare a un oggetto che non cambia più.

I depositi sono due e separati:
- **codice**: un DOI per ogni release di GitHub, in licenza MIT;
- **dati**: un DOI per ogni snapshot dei dati, in licenza CC BY-SA 4.0 (vedi `NOTICE`).

Entrambi hanno anche un *concept DOI*, che punta sempre all'ultima versione.

L'account Zenodo è del manutentore: nessuno script crea account o deposita al suo posto.

## Codice (una volta sola, poi automatico)

1. Su zenodo.org accedi con l'account GitHub.
2. Vai su *GitHub* nel menu dell'account e attiva il repository `onciopescini/parimetro`.
3. Su GitHub pubblica una release, per esempio `v2.0.1`. Zenodo la archivia e assegna il DOI.

Il titolo, gli autori e la licenza vengono da `.zenodo.json`. `CITATION.cff` fa comparire su GitHub il pulsante «Cite this repository».

## Dati (a ogni aggiornamento annuale, o a ogni cambio di metodo)

1. Esporta i dati, se non è già fatto:
   ```sh
   cd etl && python 05_esporta_statico.py --dest ../web/public/dati
   ```
2. Lancia il test differenziale: deve dare 0 differenze.
   ```sh
   verifica/differenziale.sh
   ```
3. Crea lo snapshot:
   ```sh
   cd etl && python 06_snapshot_zenodo.py --dati ../web/public/dati --dest ../snapshot
   ```
   Lo script scrive `snapshot/parimetro-dati-AAAA-MM-GG.zip` con:
   - un CSV per esercizio;
   - `metodo.json`;
   - `NOTICE`;
   - `LEGGIMI.md`;
   - `SHA256SUMS`.
4. Su Zenodo scegli *New upload* e carica lo zip. Compila così:
   - tipo: *Dataset*;
   - titolo: «Parimetro, dati dei bilanci comunali (aggiornamento AAAA-MM-GG, metodo X.Y.Z)»;
   - licenza: *CC BY-SA 4.0*;
   - descrizione: il testo di `LEGGIMI.md`.
5. Per gli aggiornamenti successivi usa *New version* sullo stesso deposito, non un deposito nuovo: così il concept DOI resta lo stesso.

## Depositi fatti

| Data | Versione dei dati | DOI della versione |
|---|---|---|
| 2026-12-29 | 2026-12-28, metodo 2.0.1 | [10.5281/zenodo.25746461](https://doi.org/10.5281/zenodo.25746461) |

DOI che vale per tutte le versioni, da usare nelle citazioni: [10.5281/zenodo.25746460](https://doi.org/10.5281/zenodo.25746460). Nel sito sta in `web/lib/deposito.ts`.

Il primo caricamento può dare un errore 504 quando Zenodo è lento: si salva la bozza, si ricarica la pagina e si riprova. Alla riapertura di una bozza controlla che alla domanda sul DOI sia scelto *No, I need one*.

**Codice.** Il repository è collegato dal 29 dicembre 2026: ogni release su GitHub viene archiviata da sola. DOI di tutte le versioni: [10.5281/zenodo.25746867](https://doi.org/10.5281/zenodo.25746867); la v2.0.1 è [10.5281/zenodo.25746868](https://doi.org/10.5281/zenodo.25746868).

## Dove si cita il DOI

- nel riquadro «Come citare» delle schede dei comuni;
- nella pagina `/metodo`;
- nella pagina `/stampa`;
- in `README.md` e `CITATION.cff`.

Le citazioni di un singolo comune usano ancora l'URL della scheda: il DOI serve per i dati nel loro insieme.
