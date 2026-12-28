# Manutenzione e governance

Chi tiene in piedi Parimetro, come si decide e come si continua se il manutentore principale non c'è.

## Ruoli

| Ruolo | Chi | Che cosa fa |
|---|---|---|
| Manutentore principale | Alfonso Pescini | Decide sul metodo, pubblica, risponde delle rettifiche. |
| Co-manutentore | *da trovare* | Revisiona le pull request e pubblica i dati. In emergenza può fare tutto il resto (vedi sotto). |
| Contributori | chiunque | Issue e pull request, secondo [CONTRIBUTING.md](CONTRIBUTING.md). |

## Come si diventa co-manutentore

Il co-manutentore serve per due cose: perché il progetto non dipenda da una persona sola, e perché ogni cambiamento del metodo abbia un secondo paio d'occhi.

Il percorso:
1. almeno tre pull request accettate, di cui una sulla pipeline dei dati (`etl/` o `db/`);
2. un aggiornamento dei dati fatto insieme, seguendo `docs/operazioni.md`;
3. accesso in scrittura al repository e al progetto Cloudflare, con un account personale e l'autenticazione a due fattori;
4. la riga nella tabella qui sopra.

## Come si decide

- **Codice e pagine:** basta l'approvazione di un manutentore sulla pull request.
- **Metodo:** cioè percentile, gruppi di confronto, parametri e qualunque cosa cambi i numeri pubblicati. Servono:
  - una issue aperta almeno 7 giorni prima;
  - l'approvazione di entrambi i manutentori, quando ce ne sono due;
  - una nuova versione in `docs/metodo-versioni.md`;
  - una voce in `/rettifiche` se cambiano numeri già pubblicati.
- **Rettifiche dei dati:** si correggono appena verificate e si registrano in `/rettifiche` con la data.

## Accessi d'emergenza

Se il manutentore principale non è raggiungibile per più di 30 giorni, il co-manutentore deve poter:
- tenere il sito online;
- correggere un errore;
- rinnovare il dominio.

Questa è la lista degli accessi. **Non contiene password**: dice solo dove stanno e chi le ha. La colonna «Dove sta la credenziale» la compila il manutentore principale.

| Servizio | A che cosa serve | Scadenza o rinnovo | Dove sta la credenziale | Chi altro ha accesso |
|---|---|---|---|---|
| GitHub, repository `onciopescini/parimetro` | Codice, CI, issue | — | *da compilare* | *nessuno* |
| Cloudflare: Pages `parimetro`, D1 `parimetro`, R2 `parimetro-backup` | Sito, account e avvisi, backup | — | *da compilare* | *nessuno* |
| Registrar del dominio `parimetro.it` | Dominio | *da compilare* | *da compilare* | *nessuno* |
| Casella `privacy@parimetro.it` | Richieste GDPR | — | *da compilare* | *nessuno* |
| OpenRouter | Modello della chat | credito prepagato | *da compilare* | *nessuno* |
| Jev | Classificazione dei lotti | credito prepagato | *da compilare* | *nessuno* |
| Resend | Email degli avvisi | — | *da compilare* | *nessuno* |
| Firecrawl | Raccolta delle notizie | — | *da compilare* | *nessuno* |
| Zenodo | DOI dei dati | — | *da compilare* | *nessuno* |
| Hetzner Cloud, server `officina` | Database di lavoro (Postgres) e backup | canone mensile | account: *da compilare*; chiave SSH sul PC del manutentore | *nessuno* |

**Il minimo da fare subito:**
- un secondo membro sull'account Cloudflare;
- un secondo proprietario sull'organizzazione GitHub, o il trasferimento del repository a un'organizzazione con due proprietari;
- il dominio con rinnovo automatico e un contatto di riserva.

**Se l'officina non c'è più.** Il database si ricostruisce dall'ultimo dump su R2, seguendo `docs/operazioni.md`, sezione «Backup e ripristino». In alternativa si rifà da zero dalle fonti con `etl/README.md`: è più lento, ma non serve niente di privato.
