/-!
# Specifica del percentile di Parimetro (metodo 2.0)

Traduce in Lean `refresh_fhi` (metodo 2.0, db/migrations/20261221100000_percentile_per_regime.sql):

1. per ogni comune dell'anno si calcolano autonomia e saldo di gestione; chi non li ha entrambi non e' classificato;
2. dentro il gruppo di confronto ciascuna componente diventa un `percent_rank`;
3. la media dei due rank si riclassifica: `round(100 * percent_rank() over (order by 0.5*ra + 0.5*rs))`.

Metodo 2.0.1 (db/migrations/20261222200000_percentile_pari_merito.sql): la riclassifica ordina per la somma intera
delle posizioni e il percentile finale e' `round(100.0 * (posizione - 1) / (n - 1))` in numeric.

`percent_rank` di un valore e' `(rank - 1) / (n - 1)`, dove `rank - 1` e' quanti valori del gruppo sono STRETTAMENTE
minori (i pari merito condividono il rank) e vale 0 se il gruppo ha un solo elemento.

Dentro un gruppo i due rank hanno lo stesso denominatore `n - 1`, quindi ordinare per `0.5*ra + 0.5*rs` equivale a
ordinare per la somma intera dei due conteggi: tutto il calcolo diventa aritmetica sui naturali, senza virgola mobile.

Il tipo dei valori (`α`) e' generico: basta un confronto `lt`. Nel test differenziale e' un decimale esatto, come il
`numeric` di Postgres.
-/

namespace Parimetro

/-- Quanti elementi di `xs` sono strettamente minori di `x`: e' il `rank - 1` di `percent_rank`. -/
def contaMinori (lt : α → α → Bool) (x : α) : List α → Nat
  | [] => 0
  | y :: ys => (if lt y x then 1 else 0) + contaMinori lt x ys

/-- Arrotondamento di `a / b` all'intero piu' vicino, meta' per eccesso: e' `round(numeric)` di Postgres sui valori
non negativi. Per `b = 0` vale 0 (non succede: `punteggio` lo esclude). -/
def arrotonda (a b : Nat) : Nat :=
  if 2 * (a % b) < b then a / b else a / b + 1

/-- `round(100 * percent_rank)` per un elemento con `k` minori in un gruppo di `n`. -/
def punteggio (k n : Nat) : Nat :=
  if n ≤ 1 then 0 else arrotonda (100 * k) (n - 1)

/-- Confronto stretto fra naturali, per le chiavi. -/
def ltN (a b : Nat) : Bool := decide (a < b)

/-- Una riga dell'anno: un comune con il suo gruppo di confronto e le due componenti, ciascuna forse mancante. -/
structure Riga (α : Type) where
  id : String
  gruppo : String
  autonomia : Option α
  saldo : Option α

/-- Un comune classificabile: ha entrambe le componenti. -/
structure Completa (α : Type) where
  id : String
  gruppo : String
  a : α
  s : α

def completa? (r : Riga α) : Option (Completa α) :=
  match r.autonomia, r.saldo with
  | some a, some s => some ⟨r.id, r.gruppo, a, s⟩
  | _, _ => none

/-- I comuni classificabili di un gruppo. -/
def pari (righe : List (Riga α)) (g : String) : List (Completa α) :=
  (righe.filterMap completa?).filter (fun c => c.gruppo == g)

/-- Chiave di riclassifica: minori per autonomia + minori per saldo, nel gruppo. -/
def chiave (lt : α → α → Bool) (g : List (Completa α)) (c : Completa α) : Nat :=
  contaMinori lt c.a (g.map (·.a)) + contaMinori lt c.s (g.map (·.s))

/-- Punteggio di `c` dentro il suo gruppo `g`. -/
def punteggioNelGruppo (lt : α → α → Bool) (g : List (Completa α)) (c : Completa α) : Nat :=
  punteggio (contaMinori ltN (chiave lt g c) (g.map (chiave lt g))) g.length

/-- Il punteggio di una riga, come lo scrive `refresh_fhi`: `none` (NULL) se manca una componente. -/
def punteggioDi (lt : α → α → Bool) (righe : List (Riga α)) (r : Riga α) : Option Nat :=
  match completa? r with
  | none => none
  | some c => some (punteggioNelGruppo lt (pari righe c.gruppo) c)

/-- I punteggi di tutto un gruppo, con le chiavi calcolate una volta sola (e' quello che esegue il test
differenziale). Coincide per definizione con `punteggioNelGruppo`: vedi `punteggiDelGruppo_spec`. -/
def punteggiDelGruppo (lt : α → α → Bool) (g : List (Completa α)) : List (String × Nat) :=
  let chiavi := g.map (chiave lt g)
  g.map fun c => (c.id, punteggio (contaMinori ltN (chiave lt g c) chiavi) g.length)

theorem punteggiDelGruppo_spec (lt : α → α → Bool) (g : List (Completa α)) :
    punteggiDelGruppo lt g = g.map (fun c => (c.id, punteggioNelGruppo lt g c)) := rfl

/-! ## Media ponderata per abitante (pagine di regione e provincia, media nazionale) -/

/-- Somma degli importi e degli abitanti sulle sole righe con l'importo. -/
def somme : List (Option Nat × Nat) → Nat × Nat
  | [] => (0, 0)
  | (none, _) :: xs => somme xs
  | (some a, p) :: xs => (a + (somme xs).1, p + (somme xs).2)

end Parimetro
