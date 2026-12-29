# Operazioni: come si tiene in piedi Parimetro

Questo documento raccoglie le procedure che servono a far funzionare Parimetro giorno per giorno. Chi lo legge dovrebbe poter mandare avanti il progetto anche senza il manutentore. Per pubblicare il sito vedi anche [DEPLOY.md](../DEPLOY.md); per i cambiamenti del metodo, [metodo-versioni.md](metodo-versioni.md).

## Com'è fatto, in breve

Parimetro ha tre pezzi:
- **Online.** Un sito statico su Cloudflare Pages (progetto `parimetro`), più alcune Pages Functions:
  - `/comune/*`, `/comuni`, `/sitemap.xml`, `/llms.txt`, `/og/*`: pagine generate al volo;
  - `/api/chat`: la chat;
  - `/api/auth`, `/api/me`, `/api/avvisi`: account e avvisi;
  - `/mcp`: il server per gli assistenti;
  - `/api/csp`: rapporti della CSP.
  Account e avvisi usano il database D1 `parimetro`. Nessun altro database è online.
- **L'officina.** Un Postgres 17 con PostGIS su un server Debian 13 (Hetzner, Helsinki, in UE), database `mappabilanci`. Lì si importano le fonti e si calcolano gli indicatori.
- **Il ponte.** `etl/05_esporta_statico.py` trasforma il database in migliaia di file JSON in `web/public/dati/`. Questi file non stanno nel repository: li produce l'export e li pubblica il deploy.

## L'officina sul server

Si entra solo con chiave SSH, come utente `parimetro`. L'indirizzo non sta nel repository: va nel proprio `~/.ssh/config`, con l'alias `officina`.

```
Host officina
  HostName INDIRIZZO
  User parimetro
  IdentityFile ~/.ssh/parimetro_officina
  IdentitiesOnly yes
```

```bash
ssh officina                                  # entrare
ssh officina psql mappabilanci                # il database, senza password
ssh -N -L 5434:localhost:5432 officina        # tunnel: il database risponde su localhost:5434
git push ssh://officina/~/parimetro HEAD:main # portare sul server i commit locali
```

**Che cosa c'è sul server.**
- Il codice in `~/parimetro`, Python in `~/venv` (`~/venv/bin/python`), i dump in `~/backup`.
- Postgres sulla porta 5432, che ascolta solo in locale: da Internet passa solo SSH.
- Gli import e l'export girano lì: `cd ~/parimetro/etl && ~/venv/bin/python controlla_anno.py --anno 2024`. Per i lavori lunghi usare `tmux` o `nohup`, così continuano anche se cade la connessione.
- Gli aggiornamenti di sicurezza di Debian si installano da soli.

**Rifarlo da zero.** Su un Debian 13 nuovo: `selfhost/officina-installa.sh`, ripristino dell'ultimo dump, `selfhost/officina-backup-automatico.sh`. Le istruzioni sono in testa agli script.

## L'officina di riserva (WSL)

Il cluster `mappabilanci` nella WSL Ubuntu del portatile, porta 5433, è la copia da cui è nato il server (28 dicembre 2026). **Non va più aggiornato**: gli import si fanno sul server, altrimenti le due copie divergono.

```bash
wsl -d Ubuntu -u root -- pg_ctlcluster 17 mappabilanci start
# La WSL si spegne da sola dopo circa un minuto senza processi, e Postgres con lei:
# per i lavori lunghi tenerla sveglia in un'altra finestra
wsl -d Ubuntu -u root -- sleep 3600
```

**Avvertenze.**
- **Non è l'unico Postgres della macchina.** Sulla 5432 di Windows ce n'è un altro, di un altro progetto. Nella stessa WSL c'è anche un cluster `17/main` con pgvector che non è nostro. Non vanno toccati.
- **Credenziali.** Stanno in `etl/.env` (`DATABASE_URL`), che non è versionato. Sul server non c'è password: `postgresql:///mappabilanci`.
- **Git Bash e WSL.** Per passare percorsi `/mnt/c/...` alla WSL serve `MSYS_NO_PATHCONV=1`.
- **Python e i caratteri speciali.** Su Windows Python scrive i log rediretti in cp1252 e si ferma sui caratteri come "→": usare `PYTHONUTF8=1`.

## Aggiornare i dati (dopo una nuova fonte o un nuovo esercizio)

L'ordine conta. Saltare un passo produce dati incoerenti. Con Claude Code, la skill `aggiornamento-dati-annuale` (in `.claude/skills/`) esegue questi passi in ordine e si ferma prima della pubblicazione.

1. **Backup prima di toccare qualcosa:** `selfhost/backup.sh` (vedi sotto).
2. **Migrazioni nuove**, se ce ne sono: `cd etl && python applica_migrazioni.py`. Sono idempotenti.
3. **Import della fonte:** `etl/04_import_siope.py` per i bilanci, oppure gli altri `0x_import_*.py`.
4. **Ricalcolo degli indicatori.**
   - `refresh_fhi()` (il percentile) lo lancia già l'import SIOPE. Se si cambia il metodo, va rilanciato a mano: `select refresh_fhi();`.
   - Sugli appalti, `select refresh_appalti();`.
5. **Controlli sull'anno:** `cd etl && python controlla_anno.py --anno ANNO`. Controlla copertura per regione, dati mancanti, salto della spesa, percentile calcolato e incassi incompleti. Se esce con 1, non si esporta.
6. **Test sul database:** `cd etl && TEST_DATABASE_URL=... python -m pytest -q`. Meglio su un database di prova con le migrazioni applicate, come fa la CI.
7. **Test differenziale Lean** (`verifica/differenziale.sh`): 0 differenze fra il database e la specifica del percentile.
8. **Nuovo backup e prova di ripristino** (vedi sotto).
9. **Pubblicazione** con `selfhost/pubblica.sh`, che esporta, controlla, costruisce, pubblica e mette il tag. Con `OFFICINA=officina` l'export gira sul server e i JSON arrivano sul PC.

Se cambia il **metodo del percentile**, servono anche:
- la versione nuova in `METODO` dentro `etl/05_esporta_statico.py`;
- una riga in `docs/metodo-versioni.md`;
- l'aggiornamento della pagina `/metodo`.

## Backup e ripristino

**In automatico.** Il server fa un dump ogni domenica alle 03:30 e subito dopo prova a ripristinarlo (`parimetro-backup.timer`). Com'è andata: `ssh officina sudo journalctl -u parimetro-backup.service -n 40`. In più Hetzner copia ogni giorno l'intero disco.

**La copia fuori da Hetzner** (Cloudflare R2) si fa a mano dal PC, dopo ogni import:

```bash
scp officina:backup/parimetro-AAAAMMGG-HHMM.dump ../backup/
./selfhost/backup.sh --carica ../backup/parimetro-AAAAMMGG-HHMM.dump
```

**Dalla WSL** (officina di riserva):

```bash
cd selfhost
# Dump + copia su Cloudflare R2 (bucket privato parimetro-backup). Col cluster WSL:
MSYS_NO_PATHCONV=1 PG_DUMP_CMD="wsl -d Ubuntu -u postgres -- pg_dump -Fc -p 5433 mappabilanci" ./backup.sh
# Prova che il dump si ripristina (database temporaneo, confronto dei conteggi, poi lo cancella):
MSYS_NO_PATHCONV=1 wsl -d Ubuntu -u postgres -- bash /mnt/c/dev/mappabilanci/parimetro/selfhost/prova-ripristino.sh
```

**Cosa aspettarsi.**
- **Dove finiscono i dump.** In `../backup/`, accanto al repository; si tengono gli ultimi 3 `parimetro-*.dump`.
- **Dimensioni e tempi.** Un dump pesa circa 200 MB. Il ripristino richiede 1–4 minuti.
- **La prova va fatta subito dopo il backup.** Se nel frattempo il database cambia (un import, `refresh_fhi`), lo script segnala "DIVERSO", come previsto.
- **Riprendere un dump da R2:** `cd web && npx wrangler r2 object get parimetro-backup/NOME.dump --file NOME.dump --remote`. Se il dump era diviso in parti, scaricarle tutte e unirle con `cat`.

**Ritmo.** Un backup dopo ogni import. Una prova di ripristino almeno al mese, e sempre dopo un cambiamento di schema.

## Protezioni su Cloudflare

Impostate a mano dal pannello il 28 dicembre 2026:
- **Limite di richieste** (Security rules, «Limite API e MCP»): oltre 20 richieste in 10 secondi dallo stesso IP su `/api/*` e `/mcp`, blocco (429) per 10 secondi. Il piano gratuito ammette una sola regola, con questi tempi fissi. I limiti orari restano nel codice (`web/lib/limite.ts`). Provato il 29 dicembre 2026 con 32 richieste ravvicinate per indirizzo: circa 20 passano, le altre ricevono 429; dopo una quindicina di secondi si torna alla normalità. La regola «MCP pubblico» (Skip) non lo scavalca.
- **Avviso di spesa** (Notifications): email oltre 1 dollaro. Avvisa soltanto, non ferma la spesa.

## Pubblicare e tornare indietro

```bash
./selfhost/pubblica.sh               # export + controlli + build + deploy + tag rilascio-AAAAMMGG-HHMM
./selfhost/pubblica.sh --solo-build  # se web/public/dati e' gia' aggiornato
```

**Come funziona.**
- Lo script si ferma prima del deploy se c'è codice non salvato in un commit, oppure se fallisce uno di questi controlli: controllo dei dati, tipi, lint, test, build.
- Il tag che mette resta locale: va pubblicato con `git push origin <tag>`.
- **La CI non pubblica mai.** Ha solo i comuni finti delle fixture: vedi DEPLOY.md.

**Tornare indietro.**
- **Dal pannello:** Cloudflare Pages → `parimetro` → Deployments → scegli il deploy precedente → Rollback. È immediato.
- **Dal codice:** `git checkout rilascio-...` e poi `./selfhost/pubblica.sh --solo-build`. Per tornare anche ai dati di quel giorno serve il dump di quel giorno.

## Mandare una nota agli iscritti

La newsletter (`/api/newsletter/*`, tabelle in `web/migrations/0003_newsletter.sql`) usa gli stessi segreti degli avvisi: `RESEND_API_KEY`, `SEGRETO_ACCESSO`, `ADMIN_TOKEN`. La prima volta va applicata la migrazione D1:

```bash
cd web && npx wrangler d1 migrations apply parimetro --remote
```

Dopo aver pubblicato la nota, prima una prova a un solo indirizzo, poi a tutti. Titolo e sommario sono quelli di `web/lib/note.ts`. Lo stesso comando ripetuto non manda due volte la stessa nota a nessuno.

```bash
curl -X POST https://parimetro.it/api/newsletter/invia -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"slug":"AAAA-MM-slug","titolo":"...","sommario":"...","prova":"tuo@indirizzo"}'
# se la prova va bene, lo stesso senza "prova"
```

## Provare in locale

**Il sito con i dati veri.** Dopo l'export: `cd web && npm run dev`, poi aprire http://localhost:3000. Il server di sviluppo non esegue le Functions.

**Il sito come in produzione**, Functions comprese:

```bash
cd web && npm run build && npx wrangler pages dev out --port 8798
```

Va lanciato dentro `web/`: da un'altra cartella wrangler non trova `functions/`, e `/comune/*` e `/og/*` rispondono 404.

**Indirizzi delle schede.** Una scheda ha l'indirizzo `/comune/{nome}-{ISTAT}`, per esempio `/comune/campobasso-070006`. Con il solo nome, `/comune/campobasso`, si viene rimandati alla scheda con un 301.

## Monitoraggio

**Disponibilità.** Il workflow `.github/workflows/disponibilita.yml` controlla ogni 30 minuti:
- home, mappa e una scheda;
- `anni.json` e `llms.txt`;
- l'MCP.

Se qualcosa fallisce, GitHub manda una email. GitHub sospende i workflow programmati dopo 60 giorni senza commit: va riattivato dalla scheda Actions.

**Traffico e Functions.** Cloudflare → Pages → `parimetro` → Analytics e Functions metrics. Il piano gratuito concede 100.000 invocazioni al giorno.

**Rapporti della CSP:**

```bash
cd web && npx wrangler pages deployment tail --project-name parimetro
```

Cerca le righe `csp`. Quando per due settimane non compaiono rapporti dalle nostre pagine, l'intestazione si cambia da `Content-Security-Policy-Report-Only` a `Content-Security-Policy`. Va cambiata in `functions/_middleware.ts` e in `public/_headers`.

**Costi.** OpenRouter e Jev hanno credito prepagato: gli avvisi di soglia si impostano nei rispettivi pannelli.

## Se qualcosa va storto

| Sintomo | Prima cosa da fare | Poi |
|---|---|---|
| Il sito non risponde | Controllare https://www.cloudflarestatus.com e il pannello Pages | Se un deploy è rotto: rollback dal pannello |
| Le Functions rispondono 429 o 1027 (quota) | Functions metrics: da dove arrivano le richieste | Regola di Rate Limiting su `/api/*` e `/mcp`; Bot Fight Mode |
| Pubblicati dati sbagliati | Rollback dal pannello (immediato) | Correggere, rifare export e prova di ripristino, ripubblicare |
| La chat risponde "non attiva" o 503 | Credito OpenRouter o Jev esaurito, oppure segreto mancante | Ricaricare il credito; i segreti si rimettono con `wrangler pages secret put` |
| Una chiave è finita dove non doveva | Revocarla subito dal pannello del fornitore | Crearne una nuova e rimetterla come segreto Pages; mai in chiaro nel repository o in chat |
| Il percentile di un comune è sbagliato | Verificare la fonte (SIOPE) e i test di `etl/tests/test_rango_db.py` | Correzione, poi una riga nel registro delle versioni se cambia il metodo |
| Una segnalazione di errore (/segnala) | Rispondere entro 7 giorni | Se si corregge, annotarlo nel registro delle rettifiche (pagina /rettifiche) |

## Accessi

Per non dipendere da una sola persona, questi accessi dovrebbero essere custoditi in un gestore di password condiviso con un secondo manutentore:
- account Cloudflare (Pages, D1, R2, dominio, Email Routing);
- organizzazione o account GitHub;
- OpenRouter e Jev;
- Resend.

Oggi non è così: è uno dei punti aperti del piano.
