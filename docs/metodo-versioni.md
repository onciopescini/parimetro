# Versioni del metodo del percentile

Il percentile (0–100) è l'unico numero di Parimetro che non arriva direttamente da una fonte: lo calcoliamo noi. Ogni volta che cambia il modo di calcolarlo, la versione sale e il cambiamento viene annotato qui.

La versione in uso si trova in tre posti:
- `dati/metodo.json`;
- il campo `metodo` di ogni `dati/comune/{istat}.json`;
- il campo `metodo` del confronto con i simili.

**Come citare un percentile.** Indica il comune, l'esercizio, il valore e la versione del metodo. Esempio: "Campobasso, 2024, 1° percentile, metodo 2.0.1".

Il calcolo vive in `refresh_fhi()`, nell'ultima migrazione che la ridefinisce. Va rilanciato dopo ogni import.

| Versione | Dal | Migrazione | Che cosa cambia | Effetto |
|---|---|---|---|---|
| **2.0.1** | 2026-12-21 | `20261222200000_percentile_pari_merito.sql` | Correzione di calcolo, stesse regole. I pari merito esatti restano pari merito: la riclassifica ordina per la somma intera delle due posizioni invece che per la media dei due percentili in virgola mobile. Anche il percentile finale si calcola in aritmetica esatta, con la metà arrotondata per eccesso. L'errore l'ha trovato il test differenziale contro la specifica Lean (`verifica/`). | 625 punteggi su 39.470 (125 nel 2024); 461 si spostano di un punto. Nei gruppi piccoli una posizione vale molti punti e lo scarto arriva a 15 (Torino 2024: da 56 a 44). |
| **2.0** | 2026-12-21 | `20261221100000_percentile_per_regime.sql` | Il gruppo di confronto diventa **fascia di popolazione × regime regionale**. Nelle regioni speciali le fasce sono accorpate. Il punteggio richiede **entrambe** le componenti. | Media 2024 delle regioni speciali: da 24–32 a 50. 1 comune su 39.471 perde il punteggio. |
| 1.3 | 2026-12-03 | `20261203100000_media_nazionale_ponderata.sql` | Non tocca il percentile. La media nazionale di confronto diventa ponderata per abitanti. | Spesa media nazionale 2024: da 2.115 a 1.474 €/ab. |
| 1.2 | 2026-11-20 | `20261112100000_refresh_fhi_azzera.sql` | Chi non è più classificabile dopo un reimport perde il punteggio, invece di tenere quello vecchio. | Correzione: nessun effetto sui dati corretti. |
| 1.1 | 2026-10-01 | `20261001300000_saldo_gestione.sql` | Il saldo diventa **di gestione**, al netto di accensione e rimborso dei prestiti. | Il 10% dei comuni si sposta di almeno 10 punti nella componente saldo. |
| 1.0 | 2026-08-01 | `20260801150000_indice_relativo.sql` | Il punteggio diventa un **percentile nella fascia demografica** nazionale: 50% autonomia finanziaria e 50% saldo di cassa, poi riclassificato. Prima era un indice assoluto a quattro termini, con due sempre vuoti. | — |

## Metodo 2.0 in dettaglio (vale anche per 2.0.1)

**Componenti.** Il punteggio si calcola su due componenti, entrambe necessarie:
- **autonomia finanziaria**: entrate proprie (titoli 1 e 3) su entrate correnti (titoli 1–3);
- **saldo di gestione**: incassi meno pagamenti, senza accensione e rimborso di prestiti, diviso per gli incassi al netto dei prestiti.

**Calcolo.**
1. Per ciascuna componente si calcola il percentile del comune nel suo gruppo.
2. Si fa la media semplice dei due percentili.
3. La media viene riclassificata nel gruppo, così che "90" voglia dire "sopra il 90% del gruppo".

**Aritmetica esatta (2.0.1).** Dentro un gruppo i due percentili hanno lo stesso denominatore, quindi la loro media mette i comuni nello stesso ordine della somma delle due posizioni. Si ordina per questa somma, un numero intero: due comuni con la stessa media hanno lo stesso percentile. In 2.0 la media era calcolata in virgola mobile e due medie uguali potevano differire nell'ultima cifra. Il percentile finale è `round(100 × (posizione − 1) / (n − 1))` in aritmetica decimale esatta.

**Verifica formale.** In `verifica/` c'è la specifica del calcolo in Lean 4, con alcune proprietà dimostrate:
- il punteggio è un intero fra 0 e 100;
- un dato mancante dà NULL, mai 0, e non sposta il punteggio degli altri;
- un comune di un altro gruppo non cambia il punteggio;
- se un comune alza l'autonomia o il saldo e gli altri restano uguali, il suo punteggio non scende;
- conta solo l'ordine dei valori: una trasformazione che lo conserva (cambiare unità, moltiplicare per una costante positiva) lascia tutti i punteggi uguali;
- la media ponderata sta fra il minimo e il massimo;
- la mediana dei comuni simili sta fra il minimo e il massimo, ignora i dati mancanti e non dipende dall'ordine dei comuni.

Il test differenziale (`verifica/differenziale.sh`) ricalcola con quella specifica tutti i punteggi del database e li confronta uno per uno. Con 2.0.1: 39.478 righe, 0 differenze.

**Perché il regime regionale.** In Valle d'Aosta, nelle Province di Trento e Bolzano, in Friuli-Venezia Giulia, Sardegna e Sicilia i comuni sono finanziati in larga parte dalla Regione o dalla Provincia autonoma, con regole proprie. Per questo la loro autonomia finanziaria è bassa per ordinamento, non per gestione.

Con il gruppo unico nazionale, la media 2024 era:
- 24 in Sardegna e in Valle d'Aosta;
- 28 in Sicilia;
- 29 in Friuli-Venezia Giulia;
- 32 in Trentino-Alto Adige;
- 63–65 in Piemonte, Toscana e Liguria.

**Gruppi.** Conteggi dei comuni con bilancio 2024:

| Regime | Gruppi |
|---|---|
| Statuto ordinario | le sei fasce nazionali: sotto 1.000 (1.683), 1.000–5.000 (2.841), 5.000–20.000 (1.602), 20.000–60.000 (349), 60.000–250.000 (72), oltre 250.000 (10) |
| Sicilia | sotto 1.000 (39), 1.000–5.000 (173), 5.000–20.000 (125), oltre 20.000 (54) |
| Sardegna | sotto 1.000 (129), 1.000–5.000 (187), oltre 5.000 (61) |
| Friuli-Venezia Giulia | sotto 1.000 (52), 1.000–5.000 (101), oltre 5.000 (62) |
| Provincia di Trento | sotto 1.000 (57), 1.000–5.000 (89), oltre 5.000 (20) |
| Provincia di Bolzano | sotto 5.000 (95), oltre 5.000 (21) |
| Valle d'Aosta | sotto 1.000 (43), oltre 1.000 (31) |

Le fasce sono accorpate dove un gruppo avrebbe avuto pochi comuni. Aosta, per esempio, è l'unico comune valdostano oltre i 5.000 abitanti.

**Limiti dichiarati.**
- **Nessun confronto fra regimi diversi.** Ogni regione speciale ha media 50 per costruzione: il percentile dice com'è messo un comune sardo rispetto agli altri comuni sardi, non rispetto a quelli toscani.
- **Divario fra regioni ordinarie.** Fra le regioni a statuto ordinario resta una differenza (media 2024: Basilicata 28, Liguria 61). Lì le regole di finanziamento sono le stesse, quindi la differenza riflette la capacità fiscale dei territori e non un effetto dell'ordinamento. È un dato, non un errore del metodo, ma va letto sapendolo.
- **Confronti con i "comuni simili".** Mediane di entrate, spese e debito restano calcolate per fascia di popolazione nazionale: sono dati descrittivi, non un punteggio.
- **Non è una valutazione.** Il percentile è una posizione rispetto ad altri comuni. Non è un giudizio sull'amministrazione né un indicatore ufficiale.
