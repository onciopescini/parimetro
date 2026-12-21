import Parimetro.Spec
import Parimetro.Teoremi

/-!
# Monotonia (L2) e dipendenza dal solo ordine (L3)

* **L2** Dentro il proprio gruppo, se un comune migliora l'autonomia o il saldo e gli altri restano com'erano, il
  suo punteggio non scende. Vale per il metodo 2.0.1, che classifica solo i comuni con entrambe le componenti: e'
  il caso in cui l'analisi di dicembre aveva trovato la violazione (con una componente sola il rango non era
  dimezzato).
* **L3** Il punteggio dipende solo dall'ordine dei valori: qualunque trasformazione che conserva l'ordine (cambiare
  unita' di misura, moltiplicare tutto per una costante positiva) lascia tutti i punteggi uguali.
-/

namespace Parimetro

/-! ## Lemmi sui conteggi -/

theorem contaMinori_append (lt : α → α → Bool) (x : α) (xs ys : List α) :
    contaMinori lt x (xs ++ ys) = contaMinori lt x xs + contaMinori lt x ys := by
  induction xs with
  | nil => simp [contaMinori]
  | cons y ys' ih =>
    simp only [List.cons_append, contaMinori, ih]
    omega

/-- Due conteggi sulla stessa lista: se ogni elemento contato nel primo e' contato anche nel secondo, il primo non
supera il secondo. -/
theorem contaMinori_map_le (lt lt' : β → β → Bool) (k k' : β) (f f' : γ → β) (L : List γ)
    (h : ∀ d ∈ L, lt (f d) k = true → lt' (f' d) k' = true) :
    contaMinori lt k (L.map f) ≤ contaMinori lt' k' (L.map f') := by
  induction L with
  | nil => simp [contaMinori]
  | cons d ds ih =>
    simp only [List.map_cons, contaMinori]
    have hd := h d (List.mem_cons_self ..)
    have hrest := ih (fun e he => h e (List.mem_cons_of_mem _ he))
    have e1 : (if lt (f d) k = true then 1 else 0) ≤ (if lt' (f' d) k' = true then 1 else 0) := by
      by_cases h1 : lt (f d) k = true
      · simp [h1, hd h1]
      · simp [h1]
    omega

theorem contaMinori_mono (lt : α → α → Bool) {x x' : α} (h : ∀ y, lt y x = true → lt y x' = true)
    (xs : List α) : contaMinori lt x xs ≤ contaMinori lt x' xs := by
  have := contaMinori_map_le lt lt x x' id id xs (fun d _ hd => h d hd)
  simpa using this

/-! ## Arrotondamento e punteggio crescono con il conteggio -/

theorem arrotonda_mono {a a' b : Nat} (hb : 0 < b) (h : a ≤ a') : arrotonda a b ≤ arrotonda a' b := by
  have hq : a / b ≤ a' / b := Nat.div_le_div_right h
  have hdm := Nat.div_add_mod a b
  have hdm' := Nat.div_add_mod a' b
  have hr := Nat.mod_lt a hb
  have hr' := Nat.mod_lt a' hb
  unfold arrotonda
  by_cases hqq : a / b = a' / b
  · rw [← hqq] at hdm' ⊢
    split <;> split <;> omega
  · split <;> split <;> omega

theorem punteggio_mono {k k' : Nat} (n : Nat) (h : k ≤ k') : punteggio k n ≤ punteggio k' n := by
  unfold punteggio
  split
  · exact Nat.le_refl _
  · exact arrotonda_mono (by omega) (Nat.mul_le_mul_left 100 h)

/-! ## L2: monotonia -/

/-- Lo stesso comune con un'altra autonomia. -/
def conAutonomia (c : Completa α) (a' : α) : Completa α := { c with a := a' }

/-- Lo stesso comune con un altro saldo. -/
def conSaldo (c : Completa α) (s' : α) : Completa α := { c with s := s' }

/-- Con un confronto transitivo, "a' non e' piu' basso di a" significa: chi stava sotto a sta sotto a', e chi sta
sopra a' stava sopra a. Sono le due ipotesi dei teoremi L2. -/
theorem non_piu_basso (lt : α → α → Bool) (htrans : ∀ x y z, lt x y = true → lt y z = true → lt x z = true)
    {a a' : α} (h : a' = a ∨ lt a a' = true) :
    (∀ y, lt y a = true → lt y a' = true) ∧ (∀ y, lt a' y = true → lt a y = true) := by
  rcases h with h | h
  · subst h
    exact ⟨fun _ hy => hy, fun _ hy => hy⟩
  · exact ⟨fun y hy => htrans y a a' hy h, fun y hy => htrans a a' y h hy⟩

/-- Il conteggio dei comuni sotto un valore, nel gruppo con un elemento cambiato, si scompone in tre parti. -/
theorem conta_gruppo (lt : α → α → Bool) (x : α) (pre post : List β) (p : β → α) (v : β) :
    contaMinori lt x ((pre ++ v :: post).map p)
      = contaMinori lt x (pre.map p) + (if lt (p v) x = true then 1 else 0) + contaMinori lt x (post.map p) := by
  simp only [List.map_append, List.map_cons, contaMinori_append, contaMinori]
  omega

/-- Dalle chiavi al punteggio: se la chiave del comune non scende e quella di ogni altro non sale, il punteggio del
comune non scende. -/
theorem punteggio_da_chiavi (pre post : List γ) (v v' : γ) (K K' : γ → Nat)
    (hc : K v ≤ K' v') (ho : ∀ d, d ∈ pre ∨ d ∈ post → K' d ≤ K d) :
    punteggio (contaMinori ltN (K v) ((pre ++ v :: post).map K)) (pre ++ v :: post).length
      ≤ punteggio (contaMinori ltN (K' v') ((pre ++ v' :: post).map K')) (pre ++ v' :: post).length := by
  have hlen : (pre ++ v :: post).length = (pre ++ v' :: post).length := by simp
  rw [hlen]
  apply punteggio_mono
  rw [conta_gruppo ltN (K v) pre post K v, conta_gruppo ltN (K' v') pre post K' v']
  have hp := contaMinori_map_le ltN ltN (K v) (K' v') K K' pre (fun d hd h => by
    have := ho d (Or.inl hd); simp [ltN] at h ⊢; omega)
  have hq := contaMinori_map_le ltN ltN (K v) (K' v') K K' post (fun d hd h => by
    have := ho d (Or.inr hd); simp [ltN] at h ⊢; omega)
  have hm : (if ltN (K v) (K v) = true then 1 else 0) = 0 := by simp [ltN]
  omega

/-- **L2** Alzare l'autonomia di un comune, a parita' di tutto il resto, non abbassa il suo punteggio. -/
theorem L2_alzare_autonomia (lt : α → α → Bool) (hirr : ∀ z, lt z z = false)
    (pre post : List (Completa α)) (c : Completa α) (a' : α)
    (hsu : ∀ y, lt y c.a = true → lt y a' = true)
    (hgiu : ∀ y, lt a' y = true → lt c.a y = true) :
    punteggioNelGruppo lt (pre ++ c :: post) c
      ≤ punteggioNelGruppo lt (pre ++ conAutonomia c a' :: post) (conAutonomia c a') := by
  unfold punteggioNelGruppo
  apply punteggio_da_chiavi pre post c (conAutonomia c a')
    (chiave lt (pre ++ c :: post)) (chiave lt (pre ++ conAutonomia c a' :: post))
  · -- la chiave del comune non scende
    unfold chiave
    rw [conta_gruppo lt c.a pre post (·.a) c, conta_gruppo lt (conAutonomia c a').a pre post (·.a),
      conta_gruppo lt c.s pre post (·.s) c, conta_gruppo lt (conAutonomia c a').s pre post (·.s)]
    have h1 := contaMinori_mono lt hsu (pre.map (·.a))
    have h2 := contaMinori_mono lt hsu (post.map (·.a))
    simp [conAutonomia, hirr]
    omega
  · -- la chiave di ogni altro non sale
    intro d _
    unfold chiave
    have hs : (pre ++ conAutonomia c a' :: post).map (·.s) = (pre ++ c :: post).map (·.s) := by
      simp [conAutonomia]
    rw [hs, conta_gruppo lt d.a pre post (·.a) c, conta_gruppo lt d.a pre post (·.a) (conAutonomia c a')]
    simp only [conAutonomia]
    by_cases h1 : lt a' d.a = true
    · simp [h1, hgiu _ h1] <;> omega
    · simp [h1] <;> omega

/-- **L2** Alzare il saldo di un comune, a parita' di tutto il resto, non abbassa il suo punteggio. -/
theorem L2_alzare_saldo (lt : α → α → Bool) (hirr : ∀ z, lt z z = false)
    (pre post : List (Completa α)) (c : Completa α) (s' : α)
    (hsu : ∀ y, lt y c.s = true → lt y s' = true)
    (hgiu : ∀ y, lt s' y = true → lt c.s y = true) :
    punteggioNelGruppo lt (pre ++ c :: post) c
      ≤ punteggioNelGruppo lt (pre ++ conSaldo c s' :: post) (conSaldo c s') := by
  unfold punteggioNelGruppo
  apply punteggio_da_chiavi pre post c (conSaldo c s')
    (chiave lt (pre ++ c :: post)) (chiave lt (pre ++ conSaldo c s' :: post))
  · unfold chiave
    rw [conta_gruppo lt c.a pre post (·.a) c, conta_gruppo lt (conSaldo c s').a pre post (·.a),
      conta_gruppo lt c.s pre post (·.s) c, conta_gruppo lt (conSaldo c s').s pre post (·.s)]
    have h1 := contaMinori_mono lt hsu (pre.map (·.s))
    have h2 := contaMinori_mono lt hsu (post.map (·.s))
    simp [conSaldo, hirr]
    omega
  · intro d _
    unfold chiave
    have ha : (pre ++ conSaldo c s' :: post).map (·.a) = (pre ++ c :: post).map (·.a) := by
      simp [conSaldo]
    rw [ha, conta_gruppo lt d.s pre post (·.s) c, conta_gruppo lt d.s pre post (·.s) (conSaldo c s')]
    simp only [conSaldo]
    by_cases h1 : lt s' d.s = true
    · simp [h1, hgiu _ h1] <;> omega
    · simp [h1] <;> omega

/-! ## L3: conta solo l'ordine -/

/-- Applica `f` alle due componenti di un comune. -/
def trasforma (f : α → β) (c : Completa α) : Completa β := ⟨c.id, c.gruppo, f c.a, f c.s⟩

theorem contaMinori_trasforma (lt : α → α → Bool) (lt' : β → β → Bool) (f : α → β)
    (hf : ∀ x y, lt' (f x) (f y) = lt x y) (x : α) (xs : List α) :
    contaMinori lt' (f x) (xs.map f) = contaMinori lt x xs := by
  induction xs with
  | nil => rfl
  | cons y ys ih => simp [contaMinori, hf, ih]

/-- **L3** Una trasformazione che conserva l'ordine lascia invariato il punteggio di ogni comune del gruppo. -/
theorem L3_conta_solo_l_ordine (lt : α → α → Bool) (lt' : β → β → Bool) (f : α → β)
    (hf : ∀ x y, lt' (f x) (f y) = lt x y) (g : List (Completa α)) (c : Completa α) :
    punteggioNelGruppo lt' (g.map (trasforma f)) (trasforma f c) = punteggioNelGruppo lt g c := by
  have ha : (g.map (trasforma f)).map (·.a) = (g.map (·.a)).map f := by
    simp [List.map_map, Function.comp_def, trasforma]
  have hs : (g.map (trasforma f)).map (·.s) = (g.map (·.s)).map f := by
    simp [List.map_map, Function.comp_def, trasforma]
  have hk : ∀ d, chiave lt' (g.map (trasforma f)) (trasforma f d) = chiave lt g d := by
    intro d
    unfold chiave
    rw [ha, hs]
    simp only [trasforma]
    rw [contaMinori_trasforma lt lt' f hf, contaMinori_trasforma lt lt' f hf]
  have hl : (g.map (trasforma f)).map (chiave lt' (g.map (trasforma f))) = g.map (chiave lt g) := by
    rw [List.map_map]
    exact List.map_congr_left (fun d _ => hk d)
  unfold punteggioNelGruppo
  rw [hl, hk]
  simp

/-- **L3** Caso particolare: moltiplicare autonomia e saldo di tutti per la stessa costante positiva (per esempio
passare da frazioni a percentuali) non cambia nessun punteggio. -/
theorem L3_scala (m : Nat) (hm : 0 < m) (g : List (Completa Nat)) (c : Completa Nat) :
    punteggioNelGruppo ltN (g.map (trasforma (m * ·))) (trasforma (m * ·) c) = punteggioNelGruppo ltN g c := by
  apply L3_conta_solo_l_ordine
  intro x y
  simp only [ltN]
  exact decide_eq_decide.mpr (Nat.mul_lt_mul_left hm)

end Parimetro
