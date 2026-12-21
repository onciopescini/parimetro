# Accessibilità: come si verifica

La dichiarazione pubblica è in `web/app/accessibilita/page.tsx` (costante `VERIFICA` con la data dell'ultimo controllo).

## Automatico, a ogni modifica

`web/tests/accessibilita.test.ts` esegue axe-core (WCAG 2.1 A e AA) in jsdom su:

- la scheda del comune e l'elenco `/comuni`, generati dalle Functions;
- le pagine statiche in `web/out/`, se c'è la build (in CI il test si ripete dopo `npm run build`).

jsdom non calcola gli stili, quindi il **contrasto dei colori non è controllato qui**.

## Nel browser, prima di ogni rilascio che tocca l'interfaccia

1. `npm run build`, poi `npx wrangler pages dev out --port 8798` (dalla cartella `web/`).
2. Copia `node_modules/axe-core/axe.min.js` in `out/__axe.js`. È temporaneo: va tolto prima di pubblicare.
3. Per ogni pagina (home, `/comune/campobasso-070006`, `/tabella`, `/confronta?c=070006,015146,058091`, `/metodo`, `/segnala`, `/stampa`, `/privacy`, `/mappa?comune=070006`), esegui nella console:

   ```js
   await new Promise((ok) => { const s = document.createElement('script'); s.src = '/__axe.js'; s.onload = ok; document.head.appendChild(s); });
   (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] } })).violations
   ```

4. Prova con la sola tastiera il pannello del comune sulla mappa:
   - all'apertura il focus va sul nome;
   - le frecce, Home e Fine cambiano scheda;
   - Esc chiude e il focus torna dov'era.
5. Togli `out/__axe.js`, poi aggiorna `VERIFICA` nella dichiarazione.

Esito del 21 dicembre 2026: nessuna violazione su tutte le pagine elencate. Un limite noto: con il pannello del browser nascosto le animazioni di framer-motion non avanzano, quindi la chiusura del pannello si vede solo con la finestra visibile.

## Ancora da fare

- Prova con NVDA (Windows) e VoiceOver (iOS).
- Una sessione con almeno una persona che usa un lettore di schermo ogni giorno.
