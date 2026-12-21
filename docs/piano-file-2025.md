# Piano: restare sotto il limite di 20.000 file su Cloudflare Pages

> **Stato, 22 dicembre 2026: risolto con una variante di B, senza secondo progetto.**
> Le classifiche nazionali restano file pronti (primi 50, uno per verso e fascia: 98 l'anno); per le
> regioni c'e' un file solo per metrica con tutti i comuni e le due posizioni `od`/`oc` (140 l'anno),
> e fascia, verso e taglio li applica il sito (`selezionaClassifica` in `web/lib/dati.ts`).
> L'ordinamento resta uno solo, `classifica_completa()` in SQL, usato anche da `get_ranking`:
> verificato identico al vecchio su tutte le 2.058 combinazioni del 2024 (61.724 righe).
> Da 2.058 a 238 file l'anno: con 5 anni circa 9.100 file in tutto, c'e' spazio per molti anni.
> Il resto del documento e' il ragionamento di allora.

## Il problema

Cloudflare Pages accetta al massimo 20.000 file per deploy. L'export 2024 ne conta **18.204**:

| Cartella | File | Note |
|---|---|---|
| `dati/classifiche/2020…2024/` | 10.290 | 2.058 per anno: 7 metriche × 294 combinazioni (fascia, regione) |
| `dati/comune/` | 7.896 | una scheda per comune, valida per tutti gli anni |
| `dati/comuni-YYYY.json`, `province-YYYY.json`, `filtri-YYYY.json` | 15 | |
| altro (`anni.json`, `indice.json`, `nazionale.json`) | 3 | |

Il 2025 aggiunge `classifiche/2025/` (2.058 file) più `comuni-2025`, `province-2025`, `filtri-2025`
(3 file): **18.204 + 2.061 = 20.265**, sopra il limite. Il conto è sul disco, non una stima.

Il limite riguarda il singolo deploy del progetto Pages, non il sito. Ogni anno nuovo, senza un
cambio di struttura, supererebbe il limite di nuovo.

## Opzioni

**A. Un secondo progetto Pages per i dati (consigliata).** Il sito resta un progetto Pages; la
cartella `dati/` va in un progetto separato, con il suo limite di 20.000 file, su un sottodominio
(per esempio `dati.parimetro.it`). Le URL pubbliche dei dati restano stabili. Modifiche: il
deploy (CI o wrangler), `URL_DATI` in `web/` e i link nella pagina `/llms.txt` e nel JSON-LD.
Pro: nessun cambio al formato dei dati, nessun download in più per l'utente. Contro: un secondo
progetto da mantenere, e il limite di 20.000 file torna se le classifiche crescono ancora.

**B. Una classifica per anno invece di 294 combinazioni.** Un file per metrica e anno, con tutti
i comuni ordinati; il filtro per regione e fascia avviene nel browser. Riduce 2.058 file a 7 per
anno. Contro: ogni file pesa di più (oggi l'intero `classifiche/` è 108 MB; i file singoli sono
piccoli perché già filtrati), quindi il primo caricamento della classifica è più pesante.

**C. Archiviare gli anni vecchi.** Tenere le classifiche solo per gli ultimi due anni e
rimuovere 2020–2022 dal deploy. Veloce, ma toglie la storia dal sito e dalle schede (`history`
resta, le classifiche no). Non consigliata come soluzione definitiva.

**D. Tenere le classifiche fuori dai file.** Servirle da una Pages Function che legge un
archivio (R2 o D1). Più flessibile, ma aggiunge una richiesta a runtime e una dipendenza in più.

## Raccomandazione

**A**, subito, perché è l'unica che non cambia i dati né l'esperienza utente. **B** come
passo successivo, se la classifica deve restare veloce anche su rete lenta. Il piano di
esecuzione per A:

1. Creare il progetto Pages `parimetro-dati` con la sola cartella `web/public/dati`.
2. Spostare la pubblicazione dei dati nel job di deploy dedicato; lasciare il sito senza `dati/`.
3. Cambiare `URL_DATI` (`web/lib/`) e aggiornare `llms.txt`, `sitemap.xml` e i JSON-LD.
4. Verificare su staging che la mappa, la scheda e le classifiche leggano i dati dal nuovo host.
5. Aggiungere un test che conta i file di `dati/` e fallisce oltre 19.000, con margine.

## Cosa non è ancora verificato

- Il conteggio 2025 è calcolato dall'export 2024 più i file attesi per il 2025, non da un export
  reale del 2025: i file per anno possono cambiare se cambiano le fasce o le regioni.
- Il limite di 25 MiB per file non è stato controllato sull'export 2025.
- La CI oggi non fa più il deploy (solo test): il secondo progetto va collegato a un job nuovo.
