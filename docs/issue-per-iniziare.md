# Issue per iniziare

Lavori piccoli e utili, pensati per chi arriva da fuori. Ognuno dice dove guardare e quando è finito. Cinque sono fatti; gli altri cinque sono aperti su GitHub con l'etichetta [`good first issue`](https://github.com/onciopescini/parimetro/labels/good%20first%20issue).

Prima di cominciare leggi [CONTRIBUTING.md](../CONTRIBUTING.md), soprattutto i quattro principi non negoziabili.

---

### 1. Validare `publiccode.yml` nella CI ([issue 13](https://github.com/onciopescini/parimetro/issues/13))

**Cosa.** Aggiungere al workflow `ci.yml` un passo che valida `publiccode.yml` con il parser ufficiale di Developers Italia (`publiccode-parser-go`, disponibile anche come GitHub Action).
**Finito quando.** La CI fallisce se il file non è valido, e passa sul file attuale.
**Dove.** `.github/workflows/ci.yml`, `publiccode.yml`.

### 2. ~~Colonne «spese rigide» e «servizio del debito» nella vista a tabella~~ (fatta)

**Cosa.** La tabella `/tabella` mostra percentile e reddito, ma non i due parametri P1 e P4 stimati sulla cassa (`docs/parametri-ministeriali.md`). Servono:
- le due colonne ordinabili;
- l'export dei due valori in `tabella-ANNO.json`;
- un test.

**Finito quando.** Le colonne si ordinano, i valori vuoti si vedono come «n.d.» e il test passa.
**Dove.** `etl/05_esporta_statico.py` (o la funzione SQL `get_geo_budget`), `web/app/tabella/Tabella.tsx`, `web/tests/tabella.test.ts`.

### 3. ~~Scomporre `Map3D.tsx`~~ (fatta)

**Cosa.** Il componente ha 662 righe. Va separato in pezzi con un compito ciascuno:
- livelli;
- legenda;
- interazione;
- caricamento dei confini.

Il comportamento non deve cambiare.
**Finito quando.** Nessun file supera le 250 righe; `npm test`, `npm run lint` e `npx tsc --noEmit` passano; la mappa si comporta come prima (controllo a mano su `/mappa`).
**Dove.** `web/components/map/`.

### 4. ~~Scomporre `app/mappa/page.tsx`~~ (fatta)

**Cosa.** Come la 3, per la pagina della mappa (598 righe): ricerca, stato dell'indirizzo, caricamento della scheda e pannello in moduli separati.
**Finito quando.** Stessi criteri della 3.
**Dove.** `web/app/mappa/page.tsx`.

### 5. ~~Lean: la mediana dei comuni simili (L6)~~ (fatta)

**Cosa.** Scrivere in Lean la mediana usata nel confronto con i simili e dimostrare due proprietà:
- la mediana sta fra il minimo e il massimo;
- i valori mancanti sono esclusi.

Il modello sono L5 in `verifica/Parimetro/Teoremi.lean` e il `verifica/README.md`.
**Finito quando.** `lake build` passa senza `sorry` e `Assiomi.lean` elenca i nuovi teoremi.
**Dove.** `verifica/`. Per seguire la CI basta Lean 4 core, senza Mathlib.

### 6. ~~Controllo axe su note e territori~~ (fatta)

**Cosa.** Il test di accessibilità (`web/tests/accessibilita.test.ts`) controlla alcune pagine. Vanno aggiunte:
- `/note`;
- la nota di dicembre;
- `/territori`;
- una pagina di regione.

**Finito quando.** Il test copre le nuove pagine e passa, oppure gli errori trovati sono corretti.
**Dove.** `web/tests/accessibilita.test.ts`.

### 7. Tre comuni della tua provincia: confronto con il dato SIOPE originale ([issue 14](https://github.com/onciopescini/parimetro/issues/14))

**Cosa.** Scegli tre comuni della tua provincia. Confronta il totale dei pagamenti dell'ultimo anno sulla scheda di Parimetro con il dato SIOPE originale. Il dato si trova sul sito SIOPE o sul catalogo della Ragioneria, quando è disponibile.
**Finito quando.** Un commento alla issue riporta per ogni comune i due valori e la fonte. Se c'è una differenza, il commento dice anche il codice ISTAT e l'anno.
**Dove.** Nessun codice: serve solo attenzione.

### 8. Etichettare 50 lotti di appalto ([issue 15](https://github.com/onciopescini/parimetro/issues/15))

**Cosa.** La classificazione dei lotti ANAC per area di spesa è fatta da un modello e va verificata da persone. Leggi 50 lotti estratti a caso e per ciascuno scrivi l'area giusta.
**Finito quando.** Un CSV con le colonne `cig`, `area` e `nota` è allegato alla issue. Il campione lo prepara il manutentore su richiesta.
**Dove.** `etl/lotti_area.py` (le aree e come lavora il modello).

### 9. Pagina `/metodo` in inglese ([issue 16](https://github.com/onciopescini/parimetro/issues/16))

**Cosa.** Tradurre la pagina del metodo in inglese, come pagina statica `/en/method`. Va collegata dalla versione italiana.
**Finito quando.** La pagina esiste, ha `lang="en"` e i link all'italiano e dall'italiano, e il test axe passa.
**Dove.** `web/app/metodo/page.tsx` (fonte), `web/app/en/method/` (nuova).

### 10. Script del confronto con gli indicatori ufficiali ([issue 17](https://github.com/onciopescini/parimetro/issues/17))

**Cosa.** Preparare lo script che, quando il catalogo BDAP tornerà disponibile, confronta i parametri P1 e P4 stimati sulla cassa con gli indicatori ufficiali di un campione di comuni. Lo script:
- scarica il dataset degli indicatori;
- fa il confronto;
- calcola lo scarto medio e la sua distribuzione.

**Finito quando.** Lo script gira su un file di esempio messo in `etl/tests/fixtures/` e ha un test.
**Dove.** `etl/`, `docs/parametri-ministeriali.md`.
