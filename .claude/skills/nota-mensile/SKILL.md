---
name: nota-mensile
description: Scrive la nota di analisi mensile di Parimetro (pagina /note/AAAA-MM-slug con testo, grafico, tabella, CSV e citazione), con ogni numero verificato contro il database. Usala quando l'utente chiede "la nota di questo mese", "una nuova nota", "un'analisi da pubblicare" o un approfondimento datato sui dati dei comuni.
---

# Nota mensile

Una nota è una pagina breve e datata. Risponde a **una** domanda sui conti dei comuni, con:
- un grafico;
- una tabella;
- il CSV;
- il «come citare».

Il modello da seguire è `web/app/note/2026-12-spesa-per-regione/`. L'elenco delle note è in `web/lib/note.ts`, e da lì partono l'indice `/note` e il feed `/feed.xml`.

## Regole del contenuto

- **Una domanda sola**, con la risposta nel titolo, e il titolo contiene un numero. Esempio: «Nel 2024 i comuni hanno pagato il 5,7% in più per abitante». Il titolo non è una domanda.
- **Tono da strumento di lavoro.** Niente aggettivi di giudizio («virtuoso», «spendaccione»), niente classifiche di merito, niente voti agli amministratori. Si descrive che cosa dicono i numeri.
- **Sempre la sezione «Come leggerli, e cosa non dicono»**, con almeno tre punti:
  - cassa e non competenza;
  - euro correnti;
  - il tipo di media usata;
  - i comuni esclusi e perché.
- **Confronti a perimetro costante**: gli stessi comuni in tutti gli anni confrontati, come fa `crescitaSpesa`.
- **Medie per territorio ponderate per abitanti**: somma degli importi diviso somma dei residenti. Mai la media delle medie.
- **Ogni numero nel testo è calcolato alla build** dai dati (`tabella(anno)` da `@/lib/dati-build`), non scritto a mano. Fanno eccezione solo titolo e sommario in `lib/note.ts`: quelli vanno verificati (passo 3).

## Passi

1. **Scegli la domanda con l'utente.** Proponi 3 domande che i dati esportati permettono, ciascuna con la fonte del dato. Idee:
   - spesa per area;
   - parametri P1 e P4 (`docs/parametri-ministeriali.md`);
   - PNRR;
   - appalti diretti;
   - reddito e spesa;
   - divario fra regioni ordinarie e speciali.

   Evita le domande già fatte: leggi `NOTE` in `web/lib/note.ts`.
2. **Calcola nel database** con una query SQL sul cluster `mappabilanci` (porta 5433) e annota i numeri chiave.
3. **Scrivi la funzione di calcolo** in `web/lib/note.ts`, pura e testabile, con un test in `web/tests/note.test.ts`. Poi controlla che dia **gli stessi numeri della query**: lancia la funzione sui dati esportati (`web/public/dati/tabella-ANNO.json`) e confronta. Se non coincidono si cerca la causa, non si aggiusta il testo.
4. **Crea la pagina** `web/app/note/AAAA-MM-slug/page.tsx` e la route `dati.csv/route.ts` con `export const dynamic = "force-static"`. Per il grafico usa `GraficoBarre`. Metti la tabella con `caption` e `th scope`.
5. **Aggiungi la voce a `NOTE`**, in testa, con:
   - la data di pubblicazione;
   - un sommario di due frasi con due numeri.

   La data è quella in cui l'utente pubblica, non quella in cui la scrivi: se non la sai, chiedila.
6. **Verifica:**
   - `npx tsc --noEmit`, `npx vitest run`, `npm run lint`;
   - `npm run build`;
   - apri `/note`, la nota e il suo `dati.csv` in locale.
7. **Commit**, senza deploy. Alla fine chiedi all'utente se vuole pubblicare.

## Dopo la pubblicazione (lo fa l'utente)

- Il feed RSS si aggiorna da solo.
- **Newsletter:** il comando è in `docs/operazioni.md`, sezione «Mandare una nota agli iscritti». Prima la prova a un indirizzo dell'utente, poi l'invio a tutti, entrambi solo con il suo sì.
- Una bozza di messaggio per i social si può preparare. Non va inviata.
