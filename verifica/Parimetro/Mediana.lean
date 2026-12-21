import Parimetro.Spec

/-!
# L6: la mediana dei comuni simili

Nel confronto con i simili (`get_peer_comparison`, db/migrations/20261001400000_confronto_simili_dati_mancanti.sql)
e nelle note (`mediana` in web/lib/note.ts) la mediana e' `percentile_cont(0.5)` di Postgres: si ordinano i valori
presenti; con un numero dispari di valori e' quello centrale, con un numero pari la media dei due centrali. I NULL
non entrano.

Per restare sui naturali, senza virgola mobile, la specifica calcola il **doppio** della mediana: con un numero pari
di valori e' la somma dei due centrali, quindi non serve dividere. I valori sono naturali (importi in centesimi,
percentuali in centesimi di punto): tutti i valori di cui il sito mostra la mediana sono non negativi.

* **L6a** la mediana sta fra il minimo e il massimo dei valori.
* **L6b** i dati mancanti sono esclusi: un comune senza il dato non sposta la mediana.
* **L6c** la mediana non dipende dall'ordine in cui arrivano i comuni.
-/

namespace Parimetro

/-- Confronto per l'ordinamento. -/
def leN (a b : Nat) : Bool := decide (a ≤ b)

/-- Il doppio della mediana di `percentile_cont(0.5)`; 0 per una lista vuota (il database darebbe NULL). -/
def mediana2 (xs : List Nat) : Nat :=
  let s := xs.mergeSort leN
  if s.length = 0 then 0
  else if s.length % 2 = 1 then 2 * s.getD (s.length / 2) 0
  else s.getD (s.length / 2 - 1) 0 + s.getD (s.length / 2) 0

/-- La mediana di una colonna con valori mancanti (NULL = `none`): si calcola sui soli valori presenti. -/
def medianaColonna2 (xs : List (Option Nat)) : Nat :=
  mediana2 (xs.filterMap id)

/-! ## Lemmi -/

/-- Un elemento letto a un indice valido della lista ordinata e' uno dei valori di partenza. -/
theorem getD_mergeSort_mem {xs : List Nat} {i : Nat} (hi : i < (xs.mergeSort leN).length) :
    (xs.mergeSort leN).getD i 0 ∈ xs := by
  rw [List.getD_eq_getElem?_getD, List.getElem?_eq_getElem hi, Option.getD_some]
  exact (List.mergeSort_perm xs leN).mem_iff.mp (List.getElem_mem hi)

/-! ## L6a: fra il minimo e il massimo -/

theorem L6_fra_minimo_e_massimo {xs : List Nat} {lo hi : Nat} (hne : xs ≠ [])
    (hb : ∀ x ∈ xs, lo ≤ x ∧ x ≤ hi) : 2 * lo ≤ mediana2 xs ∧ mediana2 xs ≤ 2 * hi := by
  have hlen : (xs.mergeSort leN).length = xs.length := List.length_mergeSort xs
  have hpos : 0 < xs.length := List.length_pos_iff.mpr hne
  unfold mediana2
  simp only
  rw [hlen]
  have h0 : ¬ xs.length = 0 := by omega
  simp only [h0, ite_false]
  have hm : xs.length / 2 < (xs.mergeSort leN).length := by rw [hlen]; omega
  have b1 := hb _ (getD_mergeSort_mem hm)
  split
  · omega
  · have hm1 : xs.length / 2 - 1 < (xs.mergeSort leN).length := by rw [hlen]; omega
    have b0 := hb _ (getD_mergeSort_mem hm1)
    omega

/-! ## L6b: i dati mancanti sono esclusi -/

theorem L6_mancante_escluso (xs : List (Option Nat)) (pre : List (Option Nat)) :
    medianaColonna2 (pre ++ none :: xs) = medianaColonna2 (pre ++ xs) := by
  simp [medianaColonna2, List.filterMap_append]

theorem L6_solo_presenti (xs : List (Option Nat)) :
    medianaColonna2 xs = mediana2 (xs.filterMap id) := rfl

/-! ## L6c: l'ordine di arrivo non conta -/

/-- Due liste con gli stessi valori (una permutazione dell'altra) hanno la stessa mediana. -/
theorem L6_ordine_irrilevante {xs ys : List Nat} (h : xs.Perm ys) : mediana2 xs = mediana2 ys := by
  have trans : ∀ a b c : Nat, leN a b → leN b c → leN a c := by
    intro a b c h1 h2; simp only [leN, decide_eq_true_eq] at *; omega
  have tot : ∀ a b : Nat, (leN a b || leN b a) := by
    intro a b; simp only [leN, Bool.or_eq_true, decide_eq_true_eq]; omega
  have hs : xs.mergeSort leN = ys.mergeSort leN := by
    apply List.Perm.eq_of_pairwise (le := fun a b => leN a b = true)
    · intro a b _ _ h1 h2; simp only [leN, decide_eq_true_eq] at h1 h2; omega
    · exact List.pairwise_mergeSort trans tot xs
    · exact List.pairwise_mergeSort trans tot ys
    · exact ((List.mergeSort_perm xs leN).trans h).trans (List.mergeSort_perm ys leN).symm
  unfold mediana2
  rw [hs]

end Parimetro
