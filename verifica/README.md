# Verifica formale del percentile (Lean 4)

Questa cartella contiene il calcolo del percentile di Parimetro scritto in [Lean 4](https://lean-lang.org/), alcune proprietà dimostrate e un test che confronta il database con la specifica.

## Che cosa c'è

| File | Contenuto |
|---|---|
| `Parimetro/Spec.lean` | La specifica: `refresh_fhi()` (metodo 2.0.1) tradotta in Lean, in aritmetica esatta su numeri naturali. |
| `Parimetro/Teoremi.lean` | Le dimostrazioni di L1, L4 e L5. |
| `Parimetro/Monotonia.lean` | Le dimostrazioni di L2 (monotonia) e L3 (conta solo l'ordine). |
| `Parimetro/Mediana.lean` | La mediana dei comuni simili (`percentile_cont(0.5)`) e le dimostrazioni di L6. |
| `Assiomi.lean` | `#print axioms` di ogni teorema e qualche `#eval` di controllo. |
| `Differenziale.lean` | Eseguibile che ricalcola con la specifica i punteggi esportati dal database e li confronta uno per uno. |
| `differenziale.sh` | Esporta le righe dal database e lancia l'eseguibile. |

## Che cosa è dimostrato

- **L1. Il punteggio è un intero fra 0 e 100.** Senza autonomia o senza saldo il punteggio è `none` (NULL nel database), mai 0. Un comune completo ha sempre un punteggio. Un comune incompleto non sposta il punteggio degli altri.
- **L2. Il punteggio è monotono.** Se un comune alza l'autonomia o il saldo, e gli altri comuni restano come sono, il suo punteggio non scende (`Parimetro/Monotonia.lean`, teoremi `L2_alzare_autonomia` e `L2_alzare_saldo`). L'ipotesi "non più basso" è scritta in modo che valga per qualunque confronto transitivo (`non_piu_basso`). Prima del metodo 2.0 non valeva quando mancava una delle due componenti; dal 2.0 quei comuni non sono classificati.
- **L3. Conta solo l'ordine.** Una trasformazione che conserva l'ordine dei valori lascia uguale il punteggio di ogni comune (`L3_conta_solo_l_ordine`). Caso particolare: moltiplicare tutti i valori per una costante positiva (`L3_scala`).
- **L4. I gruppi sono indipendenti.** Aggiungere un comune di un altro gruppo non cambia il punteggio di nessuno.
- **L5. I dati mancanti sono esclusi.** Un comune incompleto non entra nella classifica, in nessun gruppo. La media pesata delle due componenti sta fra il minimo e il massimo.
- **L6. La mediana dei comuni simili si comporta come una mediana** (`Parimetro/Mediana.lean`). È `percentile_cont(0.5)`: il valore centrale o, con un numero pari di valori, la media dei due centrali. Per restare sui naturali la specifica calcola il doppio della mediana. Tre teoremi:
  - sta fra il minimo e il massimo dei valori (`L6_fra_minimo_e_massimo`);
  - un comune senza il dato non la sposta (`L6_mancante_escluso`);
  - non dipende dall'ordine in cui arrivano i comuni (`L6_ordine_irrilevante`).

Nessun teorema usa `sorry`. Gli assiomi sono solo quelli standard di Lean: `propext`, `Classical.choice` e `Quot.sound`. Il CI controlla entrambe le cose a ogni push (job `lean` in `.github/workflows/ci.yml`).

## Che cosa NON è dimostrato

- **Le dimostrazioni riguardano la specifica, non il codice SQL.** Lean non legge Postgres. Che il database faccia davvero quello che dice la specifica lo controlla il test differenziale, sui dati reali di quel momento: è un test, non una dimostrazione.
- **Le componenti si prendono dal database.** Autonomia e saldo sono le stesse espressioni di `refresh_fhi` ricalcolate da `psql`. La specifica li confronta in modo esatto, come decimali, ma non verifica i dati di partenza (SIOPE) né la loro aggregazione.
- **Il metodo non diventa giusto per questo.** Le dimostrazioni dicono che il calcolo ha certe proprietà, non che il percentile sia una buona misura della salute finanziaria. Per i limiti del metodo vedi `docs/metodo-versioni.md`.

## Che cosa ha trovato

Il primo test differenziale, con il metodo 2.0, ha trovato 539 punteggi diversi dalla specifica. Le cause erano due:
- la media dei due percentili era calcolata in virgola mobile, e due medie uguali in aritmetica esatta potevano risultare diverse nell'ultima cifra;
- l'arrotondamento finale era fatto su un `double`.

La correzione è il metodo 2.0.1 (`db/migrations/20261222200000_percentile_pari_merito.sql`): ordinamento per la somma intera delle due posizioni e percentile finale in `numeric`. Sul database completo cambiano 625 punteggi su 39.470.

Ora il test dà: 39.478 righe, 115 gruppi, 39.470 classificate, **0 differenze**.

## Come si lancia

Serve elan (l'installatore di Lean). La versione di Lean è fissata in `lean-toolchain`.

```sh
lake build                      # compila specifica e dimostrazioni: se una non regge, fallisce
lake env lean Assiomi.lean      # elenca gli assiomi usati da ogni teorema
./differenziale.sh              # confronto con il database (porta 5433, database mappabilanci)
```

Lo script legge alcune variabili d'ambiente:
- `PGPORT` e `PGDATABASE`;
- `PSQL`, per esempio `"sudo -u postgres psql"`;
- `LAKE`, il percorso di `lake`.

Codici d'uscita dell'eseguibile:
- 0: nessuna differenza;
- 1: almeno una riga diversa (le prime 20 vengono stampate);
- 2: nessuna riga letta.

Il test differenziale va rilanciato dopo ogni `refresh_fhi()` e prima di ogni pubblicazione dei dati.
