import Parimetro.Spec

/-!
# Proprieta' dimostrate

* **L1** il punteggio e' un intero fra 0 e 100; un dato mancante da' NULL, mai 0, e un comune completo ha sempre un
  punteggio.
* **L1 bis** un comune non classificabile non sposta il punteggio di nessun altro.
* **L4** il punteggio dipende solo dal proprio gruppo: aggiungere un comune di un altro gruppo non lo cambia.
* **L5** la media ponderata per abitante sta fra il minimo e il massimo dei valori per abitante, e le righe senza
  importo escono sia dal numeratore sia dal denominatore.
-/

namespace Parimetro

/-! ## Lemmi sui conteggi -/

theorem contaMinori_le_length (lt : α → α → Bool) (x : α) (xs : List α) :
    contaMinori lt x xs ≤ xs.length := by
  induction xs with
  | nil => simp [contaMinori]
  | cons y ys ih =>
    simp only [contaMinori, List.length_cons]
    split <;> omega

/-- Se `x` sta nella lista e il confronto e' irriflessivo, al massimo `n - 1` elementi sono minori di `x`. -/
theorem contaMinori_le_pred (lt : α → α → Bool) (hirr : ∀ z, lt z z = false) {x : α} {xs : List α}
    (hx : x ∈ xs) : contaMinori lt x xs ≤ xs.length - 1 := by
  induction xs with
  | nil => cases hx
  | cons y ys ih =>
    simp only [contaMinori, List.length_cons]
    cases hx with
    | head =>
      have h0 := contaMinori_le_length lt x ys
      simp [hirr]
      omega
    | tail _ hm =>
      have h1 := ih hm
      have hpos : 0 < ys.length := List.length_pos_of_mem hm
      split <;> omega

/-! ## Arrotondamento -/

theorem arrotonda_le_100 {a b : Nat} (hb : 0 < b) (h : a ≤ 100 * b) : arrotonda a b ≤ 100 := by
  have hq : a / b ≤ 100 := Nat.div_le_of_le_mul (by omega)
  have hdm := Nat.div_add_mod a b
  have hr := Nat.mod_lt a hb
  unfold arrotonda
  by_cases h100 : a / b = 100
  · have hm : a % b = 0 := by
      rw [h100] at hdm
      omega
    simp [hm, h100, hb]
  · split <;> omega

theorem punteggio_le_100 {k n : Nat} (hk : k ≤ n - 1) : punteggio k n ≤ 100 := by
  unfold punteggio
  split
  · omega
  · exact arrotonda_le_100 (by omega) (by have := Nat.mul_le_mul_left 100 hk; omega)

theorem ltN_irr (z : Nat) : ltN z z = false := by simp [ltN]

/-! ## L1: intero fra 0 e 100, NULL mai 0 -/

theorem completa_mem_pari {righe : List (Riga α)} {r : Riga α} {c : Completa α}
    (hr : r ∈ righe) (hc : completa? r = some c) : c ∈ pari righe c.gruppo := by
  unfold pari
  rw [List.mem_filter]
  exact ⟨List.mem_filterMap.mpr ⟨r, hr, hc⟩, by simp⟩

theorem punteggioNelGruppo_le_100 (lt : α → α → Bool) {g : List (Completa α)} {c : Completa α}
    (hc : c ∈ g) : punteggioNelGruppo lt g c ≤ 100 := by
  unfold punteggioNelGruppo
  apply punteggio_le_100
  have hmem : chiave lt g c ∈ g.map (chiave lt g) := List.mem_map.mpr ⟨c, hc, rfl⟩
  have := contaMinori_le_pred ltN ltN_irr hmem
  simpa using this

/-- **L1** Ogni punteggio calcolato sta fra 0 e 100 (e' un naturale: non puo' essere negativo). -/
theorem L1_fra_0_e_100 (lt : α → α → Bool) {righe : List (Riga α)} {r : Riga α} {p : Nat}
    (hr : r ∈ righe) (h : punteggioDi lt righe r = some p) : p ≤ 100 := by
  unfold punteggioDi at h
  split at h
  · cases h
  · rename_i c hc
    cases h
    exact punteggioNelGruppo_le_100 lt (completa_mem_pari hr hc)

/-- **L1** Se manca l'autonomia il punteggio e' NULL, non 0. -/
theorem L1_senza_autonomia (lt : α → α → Bool) (righe : List (Riga α)) (r : Riga α)
    (h : r.autonomia = none) : punteggioDi lt righe r = none := by
  simp [punteggioDi, completa?, h]

/-- **L1** Se manca il saldo il punteggio e' NULL, non 0. -/
theorem L1_senza_saldo (lt : α → α → Bool) (righe : List (Riga α)) (r : Riga α)
    (h : r.saldo = none) : punteggioDi lt righe r = none := by
  unfold punteggioDi completa?
  cases r.autonomia <;> simp [h]

/-- **L1** Con entrambe le componenti il punteggio esiste sempre. -/
theorem L1_completo_ha_punteggio (lt : α → α → Bool) (righe : List (Riga α)) (r : Riga α) {a s : α}
    (ha : r.autonomia = some a) (hs : r.saldo = some s) : (punteggioDi lt righe r).isSome := by
  simp [punteggioDi, completa?, ha, hs]

/-- **L1 bis** Un comune senza una delle componenti non cambia il punteggio di nessun altro. -/
theorem L1_mancante_non_sposta (lt : α → α → Bool) (righe : List (Riga α)) (r x : Riga α)
    (hx : completa? x = none) : punteggioDi lt (righe ++ [x]) r = punteggioDi lt righe r := by
  simp [punteggioDi, pari, List.filterMap_append, hx]

/-! ## L4: isolamento dei gruppi -/

/-- **L4** Aggiungere un comune classificabile di un ALTRO gruppo non cambia il punteggio. -/
theorem L4_altro_gruppo (lt : α → α → Bool) (righe : List (Riga α)) (r x : Riga α) {c : Completa α}
    (hx : completa? x = some c) (hg : ∀ cr, completa? r = some cr → c.gruppo ≠ cr.gruppo) :
    punteggioDi lt (righe ++ [x]) r = punteggioDi lt righe r := by
  unfold punteggioDi
  split
  · rfl
  · rename_i cr hcr
    have hne := hg cr hcr
    simp [pari, List.filterMap_append, hx, hne]

/-! ## L5: media ponderata -/

/-- **L5** I mancanti escono da numeratore e denominatore: aggiungere una riga senza importo non cambia nulla. -/
theorem L5_mancante_escluso (xs : List (Option Nat × Nat)) (p : Nat) :
    somme ((none, p) :: xs) = somme xs := rfl

theorem L5_mancante_escluso_ovunque (xs ys : List (Option Nat × Nat)) (p : Nat) :
    somme (xs ++ (none, p) :: ys) = somme (xs ++ ys) := by
  induction xs with
  | nil => rfl
  | cons z zs ih =>
    rcases z with ⟨_ | a, q⟩
    · simpa [somme] using ih
    · simp [somme, ih]

/-- **L5** Tetto: se ogni comune con il dato ha al massimo `m/d` per abitante (`d·a ≤ m·p`), anche la media
ponderata non supera `m/d`. -/
theorem L5_sotto_il_massimo (m d : Nat) (xs : List (Option Nat × Nat))
    (h : ∀ a p, (some a, p) ∈ xs → d * a ≤ m * p) : d * (somme xs).1 ≤ m * (somme xs).2 := by
  induction xs with
  | nil => simp [somme]
  | cons z zs ih =>
    have ih' := ih (fun a p hm => h a p (List.mem_cons_of_mem _ hm))
    rcases z with ⟨_ | a, q⟩
    · simpa [somme] using ih'
    · have ha := h a q List.mem_cons_self
      simp only [somme]
      rw [Nat.mul_add, Nat.mul_add]
      exact Nat.add_le_add ha ih'

/-- **L5** Pavimento: se ogni comune con il dato ha almeno `m/d` per abitante, anche la media ponderata. -/
theorem L5_sopra_il_minimo (m d : Nat) (xs : List (Option Nat × Nat))
    (h : ∀ a p, (some a, p) ∈ xs → m * p ≤ d * a) : m * (somme xs).2 ≤ d * (somme xs).1 := by
  induction xs with
  | nil => simp [somme]
  | cons z zs ih =>
    have ih' := ih (fun a p hm => h a p (List.mem_cons_of_mem _ hm))
    rcases z with ⟨_ | a, q⟩
    · simpa [somme] using ih'
    · have ha := h a q List.mem_cons_self
      simp only [somme]
      rw [Nat.mul_add, Nat.mul_add]
      exact Nat.add_le_add ha ih'

end Parimetro
