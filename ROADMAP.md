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
- [x] Google Search Console e Bing Webmaster.
- [x] Rate Limiting di Cloudflare su `/api/*` e `/mcp`: attivo dal 28 dicembre 2026, provato il 29 ([docs/operazioni.md](docs/operazioni.md)).

## Prossimo: diventare citabili (febbraio – marzo 2027)

- [ ] **Dati 2025 online**, con un progetto Pages separato per i dati (limite dei 20.000 file): vedi [docs/piano-file-2025.md](docs/piano-file-2025.md).
- [x] **Export CSV e stampa/PDF** della scheda comune, con il riquadro «Come citare».
- [x] **Confronto libero fino a 10 enti**, con link condivisibile (`/confronta`).
- [x] **Drawer della mappa accessibile:** ruolo dialog, focus, Escape, alternativa tabellare alla mappa (`/tabella`); test axe in CI; dichiarazione di accessibilità (`/accessibilita`).
- [x] **Pagine per regione e provincia**, con collegamenti interni (`/territori`).
- [x] **Snapshot dei dati su Zenodo con DOI:** [10.5281/zenodo.25746460](https://doi.org/10.5281/zenodo.25746460), primo deposito del 29 dicembre 2026. Il codice: [10.5281/zenodo.25746867](https://doi.org/10.5281/zenodo.25746867), archiviato a ogni release ([docs/zenodo.md](docs/zenodo.md)).
- [ ] **Una nota di analisi al mese**, datata, con grafico e CSV; RSS e newsletter. Prima nota, RSS e newsletter con doppia conferma fatti (`/note`, `/feed.xml`); la newsletter va attivata con la migrazione D1.
- [x] **Pagina «Per enti e revisori»** (`/enti`).
- [x] **Proprietà del calcolo dimostrate in Lean 4**, con un test che confronta la specifica con tutti i punteggi del database ([verifica/](verifica/README.md)). Il test ha portato al metodo 2.0.1.

## Dopo: farsi adottare (aprile – dicembre 2027)

- [x] **Spese rigide e servizio del debito** (parametri P1 e P4 del DM 28/12/2018) stimati sulla cassa in ogni scheda, con soglia e mediana nazionale: [docs/parametri-ministeriali.md](docs/parametri-ministeriali.md).
- [ ] **Bilanci di competenza e debito residuo** (rendiconti BDAP): bloccati finché il catalogo open data della Ragioneria è in manutenzione.
- [ ] **Confronto dei parametri stimati con quelli ufficiali** su almeno 100 comuni per anno, appena il catalogo BDAP torna disponibile.
- [ ] **Revisione esterna del metodo**, con il parere pubblicato. Le domande per il revisore: [docs/revisione-esterna.md](docs/revisione-esterna.md).
- [ ] **Classificazione dei lotti ANAC** verificata su un campione etichettato da persone.
- [ ] **Secondo manutentore**, con accessi d'emergenza. Ruoli, percorso e lista degli accessi in [MANUTENZIONE.md](MANUTENZIONE.md); manca la persona.
- [ ] **Scheda per il catalogo del riuso** di Developers Italia: `publiccode.yml` scritto, da validare e segnalare al catalogo. **[aperta]**
- [x] **Issue per chi arriva** ([docs/issue-per-iniziare.md](docs/issue-per-iniziare.md)): cinque fatte, cinque aperte su GitHub.

## Che cosa non faremo

- **Voti o pagelle agli amministratori.**
- **Stime dei dati mancanti fatte da un modello.**
- **Pubblicità o profilazione** di chi visita il sito.
