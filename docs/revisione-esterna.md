# Revisione esterna del metodo

Parimetro chiede a una persona esperta di finanza degli enti locali di esaminare il metodo e di scrivere un parere, che viene pubblicato. Il revisore può essere:
- un docente di economia o contabilità pubblica;
- un revisore dei conti di enti locali;
- un dirigente di un servizio finanziario.

Questa pagina dice che cosa si chiede, che cosa riceve il revisore e come viene usato il parere.

## Che cosa si chiede

Un parere scritto, di 2–5 pagine, che risponda alle domande qui sotto. Non serve rispondere a tutte: è utile anche un parere su una parte sola. Il parere può essere critico: lo pubblichiamo comunque.

**Sui dati**
1. Usare la **cassa** SIOPE invece della competenza del rendiconto è dichiarato in modo abbastanza chiaro? Ci sono letture sbagliate che un utente farebbe comunque?
2. Le scelte su anticipazioni di tesoreria e partite di giro sono corrette? Le anticipazioni sono escluse dai totali, le partite di giro escluse, i prestiti tolti dal saldo di gestione (`etl/README.md`, `etl/config.py`).

**Sul percentile** (`docs/metodo-versioni.md`, pagina `/metodo`)
1. Autonomia finanziaria e saldo di gestione, con lo stesso peso, sono una base difendibile per confrontare comuni simili? Che cosa manca di più importante?
2. Confrontare per fascia di popolazione dentro lo stesso regime regionale (ordinario e ogni regione o provincia autonoma speciale) basta a rendere il confronto equo?
3. Il nome «percentile», con la frase «non è un voto», evita che sia letto come un giudizio sull'amministrazione?

**Sui parametri ministeriali** (`docs/parametri-ministeriali.md`)
1. La stima di cassa di P1 (spese rigide) e P4 (servizio del debito) è utile come segnale, o è più fuorviante che utile?
2. Il margine di 5 punti attorno alla soglia, entro il quale diciamo «vicino alla soglia», è ragionevole?

**Sull'uso**
1. In quali documenti un ufficio finanziario, un revisore o un consiglio comunale potrebbe usare questi numeri? Per esempio la relazione al rendiconto, il DUP o un'interrogazione.
2. Che cosa servirebbe per poterli citare senza riserve?

## Che cosa riceve il revisore

- **Accesso a tutto:** codice, metodo e dati sono pubblici. In particolare:
  - `docs/metodo-versioni.md`, `docs/parametri-ministeriali.md` e `verifica/README.md`;
  - le funzioni SQL in `db/migrations/`: `refresh_fhi` e `parametri_cassa`;
  - lo snapshot dei dati in CSV, uno per anno (`etl/06_snapshot_zenodo.py`).
- **Un'ora di presentazione** in videochiamata, se la vuole, e risposte scritte alle domande.
- **Dieci schede di comuni** scelte dal revisore, con il dettaglio di ogni numero fino alla voce SIOPE.

Il lavoro non è retribuito, finché Parimetro non ha un finanziamento. Se un bando lo permette, la revisione è la prima voce di spesa.

## Come viene usato il parere

- **Pubblicato integralmente** su `/metodo`, con nome, qualifica e data. Su richiesta il revisore resta anonimo, indicato solo con la qualifica.
- **Ogni rilievo riceve una risposta pubblica.** O si corregge, con una nuova versione del metodo e una voce in `/rettifiche`, o si spiega perché no.
- **Non è un'approvazione.** Sul sito il parere è presentato come opinione indipendente del revisore, non come certificazione. Il revisore non risponde dei dati.
