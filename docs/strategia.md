# Strategia di Parimetro

Aggiornata il 21 dicembre 2026. Si rivede ogni trimestre insieme alla scorecard dei dipartimenti, e le decisioni prese vanno annotate in fondo al documento.

## Missione

Rendere leggibili e confrontabili le entrate e le spese di tutti i comuni italiani, con la fonte accanto a ogni numero, perché chi lavora sui conti pubblici possa usarli e citarli.

## Principi, che non si negoziano

1. **Dati, non giudizi.** Parimetro mostra posizioni e confronti, non voti agli amministratori.
2. **Il modello non scrive numeri.** Ogni cifra viene da una fonte ufficiale o da un calcolo pubblico; l'AI serve solo a capire il testo (vedi la pagina [/ai](https://parimetro.it/ai)).
3. **Un dato mancante resta mancante.** Mai trasformarlo in zero, mai stimarlo in silenzio.
4. **Il metodo è versionato.** Ogni cambiamento al calcolo ha una versione e una riga nel [registro](metodo-versioni.md); ogni errore corretto ha una voce nel [registro delle correzioni](https://parimetro.it/rettifiche).
5. **Tutto aperto.** Codice MIT, dati CC BY-SA 4.0, processo riproducibile da chiunque abbia le fonti.

## Per chi lavoriamo

| Priorità | Chi | Che cosa gli serve | Dove lo trova oggi |
|:-:|---|---|---|
| 1 | **Uffici finanziari e revisori dei conti degli enti locali** | Confrontare il proprio ente con enti simili, in fretta e con una fonte citabile | Scheda del comune, confronto con i simili, metodo |
| 2 | **Giornalisti di dati e ricercatori** | Numeri verificabili, scaricabili, con il metodo dichiarato | /stampa, JSON aperti, MCP, registro delle correzioni |
| 3 | Cittadini curiosi | Capire in cosa spende il proprio comune | Mappa, scoperte, quiz (sezione «divulgazione») |

Il prodotto si progetta per il primo gruppo. Il terzo si serve senza che detti le priorità: il tono del sito è quello di uno strumento di lavoro.

## Metrica guida (North Star)

**Schede dei comuni consultate da persone in un mese**: visite umane a `/comune/*` e aperture della scheda nella mappa, esclusi i bot.

È la misura più vicina al valore che offriamo, cioè qualcuno che guarda i conti del suo ente. Da sola non basta, quindi la affiancano tre segnali:
- **citazioni esterne**: articoli, relazioni dei revisori, tesi;
- **schede indicizzate da Google**;
- **contatti in entrata** da enti, redazioni e atenei.

**Come si misura.**
- **Oggi:** Cloudflare Web Analytics, campionato.
- **Dalla fase 2:** contatori di eventi senza cookie (Analytics Engine).
- **Punto di partenza:** circa 150 visite umane in tre mesi, 0 da Google (dicembre 2026).

## Obiettivi a 90 giorni (entro il 31 marzo 2027)

1. **1.000 schede comune indicizzate** da Google (Search Console).
2. **300 visite umane al mese** sul sito.
3. **3 citazioni o adozioni esterne documentate.**

Più due obiettivi di qualità:
- il dato 2025 online;
- il metodo con DOI.

## Posizionamento e concorrenti

Lo stato dei concorrenti va riverificato a ogni revisione trimestrale. "[da riverificare]" indica ciò che non è stato controllato di recente.

| Strumento | Chi | Che cosa fa bene | Limite rispetto a Parimetro |
|---|---|---|---|
| OpenBilanci | Openpolis | Bilanci consuntivi armonizzati, voci dettagliate, marchio noto | L'archivio storico si ferma al 2014; la versione attuale va riverificata [da riverificare]. Nessun confronto per gruppi di enti simili con percentile |
| Openpolis «Numeri» | Openpolis | Articoli e mappe su singole voci di spesa | Schede pubblicate per anni singoli (2018–2019 nelle pagine trovate); non è uno strumento di consultazione |
| OpenCivitas | MEF / SOSE | Fabbisogni standard e capacità fiscale, dato ufficiale | Difficile da usare per un non addetto; non copre cassa, PNRR e appalti insieme |
| BDAP / OpenBDAP | Ragioneria generale | La fonte ufficiale dei bilanci | Dati grezzi; nessun confronto pronto fra enti |
| SIOPE | Banca d'Italia / RGS | Incassi e pagamenti mensili | Dati grezzi per ente |

**Che cosa ha solo Parimetro**, oggi:
- **un'unica scheda per comune** che mette insieme cassa SIOPE aggiornata, reddito IRPEF, PNRR, fondi di coesione e appalti ANAC;
- **il confronto con gli enti simili** (fascia di popolazione e regime regionale), con metodo versionato;
- **dati aperti in JSON e un server MCP** per gli assistenti AI.

**Che cosa manca per essere la scelta ovvia di un ufficio finanziario:**
- dati di competenza e di debito;
- gli indicatori ufficiali del DM 2018;
- export CSV e PDF;
- confronto libero fra più enti;
- una revisione esterna del metodo.

È il contenuto delle fasi 2 e 3 del [piano](../ROADMAP.md).

## Decisioni prese

| Data | Decisione | Perché |
|---|---|---|
| 21/12/2026 | Il cliente primario sono uffici finanziari e revisori; il tono del sito diventa quello di uno strumento di ricerca | Il valore è nel confronto citabile, non nell'intrattenimento |
| 21/12/2026 | Metodo 2.0: percentile per fascia × regime regionale | Le regioni speciali erano penalizzate dall'ordinamento, non dalla gestione |
| 21/12/2026 | Gioco e quiz restano, in una sezione «divulgazione» fuori dalla navigazione principale | Servono a far conoscere il sito, non devono definirlo |
