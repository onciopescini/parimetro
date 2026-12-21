# Parametri ministeriali stimati sulla cassa

Dal dicembre 2026 la scheda di ogni comune mostra due degli otto parametri con cui lo Stato riconosce un ente **strutturalmente deficitario**. Sono stimati sui dati di cassa SIOPE. Questa pagina spiega che cosa sono, come li calcoliamo e quanto ci si può fidare.

## Le regole ufficiali

I parametri sono fissati dal [DM 28 dicembre 2018](https://dait.interno.gov.it/documenti/decreto_fl_28-12-2018.pdf) (articolo 242 del TUEL), confermati con le stesse soglie dal [DM 4 agosto 2023](https://dait.interno.gov.it/documenti/decreto-fl-04-08-2023-all-b.pdf). Ognuno è un indicatore del piano degli indicatori di bilancio (DM 22 dicembre 2015). Un comune è strutturalmente deficitario quando **almeno quattro parametri su otto** superano la soglia.

| | Indicatore | Soglia per i comuni | Con la cassa |
|---|---|:-:|---|
| P1 | 1.1 Incidenza spese rigide (ripiano disavanzo, personale e debito) su entrate correnti | oltre 48% | **stimato** |
| P2 | 2.8 Incassi delle entrate proprie sulle previsioni definitive di parte corrente | sotto 22% | no: servono le previsioni |
| P3 | 3.2 Anticipazioni chiuse solo contabilmente | oltre 0 | no: serve il conto del tesoriere |
| P4 | 10.3 Sostenibilità debiti finanziari | oltre 16% | **stimato** |
| P5 | 12.4 Sostenibilità del disavanzo a carico dell'esercizio | oltre 1,2% | no: serve il disavanzo |
| P6 | 13.1 Debiti fuori bilancio riconosciuti e finanziati | oltre 1% | no |
| P7 | 13.2 + 13.3 Debiti fuori bilancio in corso di riconoscimento o finanziamento | oltre 0,6% | no |
| P8 | Capacità di riscossione sul totale delle entrate | sotto 47% | no: servono gli accertamenti |

## Come li stimiamo

Il decreto usa la **competenza**: impegni e accertamenti del rendiconto. Parimetro ha la **cassa**: pagamenti e incassi SIOPE dell'anno, al quinto livello del piano dei conti. Il calcolo è in `db/migrations/20261223100000_parametri_cassa.sql`.

**P1, spese rigide.** Pagamenti per personale (U.1.01), IRAP (U.1.02.01.01), interessi passivi (U.1.07) e rimborso prestiti (titolo 4), divisi per gli incassi dei titoli 1, 2 e 3. Restano fuori:
- il ripiano del disavanzo;
- il fondo pluriennale vincolato del personale.

Nessuno dei due passa dalla cassa.

**P4, servizio del debito.** Interessi passivi senza quelli di mora (U.1.07.06.02) e per anticipazioni (U.1.07.06.04), più il rimborso dei prestiti, divisi per gli incassi dei titoli 1, 2 e 3. Restano fuori:
- le estinzioni anticipate, che il decreto toglie;
- i contributi destinati al rimborso dei prestiti (E.4.02.06, E.4.03.01, E.4.03.04), perché il dettaglio delle entrate non è nel database.

**Interessi e rate per abitante.** Quanto il comune ha pagato per il debito nell'anno. È l'unico dato sul debito che la cassa dà: il debito residuo non c'è.

**Dati incompleti.** Se personale, interessi e rimborsi superano tutti gli incassi correnti dell'anno, il tesoriere ha trasmesso solo una parte delle riscossioni. I due rapporti allora non si mostrano: la scheda dice che gli incassi sono incompleti. Succede a 5 comuni nel 2020, 49 nel 2021, 1 nel 2022, 4 nel 2023 e 39 nel 2024.

## Quanto si scostano dai valori ufficiali

Cassa e competenza non coincidono: nella cassa di un anno ci sono anche pagamenti di impegni degli anni precedenti (residui). Due confronti con le tabelle pubblicate dai comuni:

| Comune | Valore ufficiale (tabella del comune) | Stima di cassa Parimetro |
|---|---|---|
| Palermo | P1 30,80%, P4 2,76% (tabella pubblicata il 26 settembre 2023) | 2022: P1 37,18%, P4 4,50% · 2021: 35,67%, 4,08% |
| Reggio nell'Emilia | P1 25,17%, P4 3,96% (anno non indicato nel documento) | 2020: 25,45%, 4,40% · 2021: 25,21%, 4,35% |

Lo scarto va da meno di un punto a oltre sei. Per questo la scheda:
- dichiara il valore come **stima di cassa**;
- dice "vicino alla soglia" quando la stima sta entro **5 punti** dalla soglia, invece di dire da che parte cade;
- ricorda che un parametro solo non rende il comune deficitario;
- non scrive mai "deficitario".

Il confronto è piccolo e gli anni delle tabelle non sono certi. Quando il catalogo open data della Ragioneria (BDAP) tornerà disponibile, andranno confrontati i nostri valori con gli indicatori ufficiali di un campione ampio, almeno 100 comuni per anno. Il risultato andrà pubblicato qui.

## Che cosa mostrano i numeri

| Anno | Comuni calcolati | Mediana P1 | Oltre il 48% | Mediana P4 | Oltre il 16% | Incassi incompleti |
|---|--:|--:|--:|--:|--:|--:|
| 2020 | 7.890 | 27,7% | 385 | 4,7% | 312 | 5 |
| 2021 | 7.840 | 29,2% | 525 | 6,0% | 497 | 49 |
| 2022 | 7.895 | 28,3% | 277 | 5,6% | 369 | 1 |
| 2023 | 7.892 | 28,5% | 334 | 5,3% | 305 | 4 |
| 2024 | 7.855 | 27,0% | 254 | 4,6% | 231 | 39 |

I comuni sopra soglia nella stima di cassa sono molti più di quelli dichiarati deficitari ogni anno, che sono poche decine. È atteso: due parametri su otto, su una base diversa. Sono un elenco da guardare, non un elenco di comuni in difficoltà.

## Nei dati

- `dati/comune/{ISTAT}.json`, chiave `parametri`:
  - `soglie`;
  - `anni`, con per ogni anno `spese_rigide`, `servizio_debito`, `debito_pagato_pc` e `incassi_incompleti`;
  - `nazionali`, con mediane e conteggi per anno.
- CSV della scheda: sezione «Parametri ministeriali», con la nota «stima di cassa».
- Database: vista `parametri_cassa`, funzioni `get_parametri_comune(istat)` e `get_parametri_nazionali(anno)`.
