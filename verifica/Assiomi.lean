import Parimetro
open Parimetro
#print axioms L1_fra_0_e_100
#print axioms L1_senza_autonomia
#print axioms L1_senza_saldo
#print axioms L1_completo_ha_punteggio
#print axioms L1_mancante_non_sposta
#print axioms L4_altro_gruppo
#print axioms L5_mancante_escluso_ovunque
#print axioms L5_sotto_il_massimo
#print axioms L5_sopra_il_minimo
#print axioms L2_alzare_autonomia
#print axioms L2_alzare_saldo
#print axioms non_piu_basso
#print axioms L3_conta_solo_l_ordine
#print axioms L3_scala
-- piccoli controlli di sanita' della specifica
#eval arrotonda 5 2      -- 2,5 -> 3 (meta' per eccesso)
#eval arrotonda 4 3      -- 1,33 -> 1
#eval punteggio 0 1      -- gruppo di uno: 0
#eval punteggio 2 3      -- 2/2 -> 100
#eval punteggio 1 3      -- 1/2 -> 50
