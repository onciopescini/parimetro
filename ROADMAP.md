# Roadmap

Che cosa stiamo facendo e che cosa viene dopo. Aggiornata il 21 dicembre 2026; si rivede ogni trimestre. Il perché delle priorità è in [docs/strategia.md](docs/strategia.md).

Vuoi dare una mano? Le voci segnate **[aperta]** sono adatte a chi arriva da fuori: apri una issue per dire che ci lavori.

## Adesso: fondamenta (dicembre 2026 – gennaio 2027)

- [x] **Metodo 2.0 del percentile:** confronto per fascia di popolazione × regime regionale, con registro delle versioni del metodo.
- [x] **Tono da strumento di lavoro:** home con ricerca, palette neutra, "percentile" ovunque.
- [x] **Indirizzi `/comune/{nome}`** che portano alla scheda (301); canonical e dati strutturati in home.
- [x] **Controlli prima di ogni pubblicazione:** tipi, lint, test, dati; tag di rilascio; Dependabot; audit in CI.
- [x] **Sicurezza:** CSP in osservazione, `security.txt`, origine obbligatoria per la chat, impronta degli IP non invertibile.
- [x] **Operazioni:** prova di ripristino automatica, controllo di disponibilità ogni 30 minuti, [docs/operazioni.md](docs/operazioni.md).
- [x] **Trasparenza:** informativa privacy completa, pagina `/ai`, registro delle correzioni `/rettifiche`.
- [ ] Google Search Console e Bing Webmaster.
- [ ] Rate Limiting di Cloudflare su `/api/*` e `/mcp`.

## Prossimo: diventare citabili (febbraio – marzo 2027)

- [ ] **Dati 2025 online**, con un progetto Pages separato per i dati (limite dei 20.000 file): vedi [docs/piano-file-2025.md](docs/piano-file-2025.md).
- [ ] **Export CSV e stampa/PDF** della scheda comune, con il riquadro «Come citare». **[aperta]**
- [ ] **Confronto libero fino a 10 enti**, con link condivisibile.
- [ ] **Drawer della mappa accessibile:** ruolo dialog, focus, Escape, alternativa tabellare alla mappa; test axe in CI; dichiarazione di accessibilità. **[aperta]**
- [ ] **Pagine per regione e provincia**, con collegamenti interni. **[aperta]**
- [ ] **Snapshot dei dati su Zenodo con DOI.**
- [ ] **Una nota di analisi al mese**, datata, con grafico e CSV; RSS e newsletter.
- [ ] **Pagina «Per enti e revisori».**
- [ ] **Proprietà del calcolo dimostrate in Lean 4**, con un test che confronta la dimostrazione con i dati esportati.

## Dopo: farsi adottare (aprile – dicembre 2027)

- [ ] **Bilanci di competenza e debito** (rendiconti BDAP).
- [ ] **Indicatori ufficiali** del piano degli indicatori (DM 2018), confrontati con quelli pubblicati.
- [ ] **Revisione esterna del metodo**, con il parere pubblicato.
- [ ] **Classificazione dei lotti ANAC** verificata su un campione etichettato da persone.
- [ ] **Secondo manutentore**, con accessi d'emergenza.
- [ ] **Scheda per il catalogo del riuso** di Developers Italia (`publiccode.yml`). **[aperta]**

## Che cosa non faremo

- **Voti o pagelle agli amministratori.**
- **Stime dei dati mancanti fatte da un modello.**
- **Pubblicità o profilazione** di chi visita il sito.
