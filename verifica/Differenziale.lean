import Parimetro
import Std.Data.HashMap

/-!
# Test differenziale

Legge le righe esportate dal database (`differenziale.sh`), ricalcola ogni punteggio con la specifica di
`Parimetro.Spec` e lo confronta con `financial_health_score` salvato da `refresh_fhi`. Esce con codice 1 se anche una
sola riga differisce, NULL compresi.

I valori sono decimali esatti, come il `numeric` di Postgres: nessuna virgola mobile nel confronto.
-/

open Parimetro

/-- Decimale esatto: `m / 10^e`. -/
structure Dec where
  m : Int
  e : Nat

def Dec.lt (x y : Dec) : Bool := decide (x.m * (10 : Int) ^ y.e < y.m * (10 : Int) ^ x.e)

/-- "" e' NULL; qualunque altro testo deve essere un decimale, altrimenti e' un errore (non un NULL). -/
def leggiDec (s : String) : Except String (Option Dec) :=
  if s.isEmpty then .ok none else
  let neg := s.startsWith "-"
  -- il segno e' solo in testa: togliere tutti i "-" toglie quello
  let t : String := if neg then s.replace "-" "" else s
  let segno (n : Nat) : Int := if neg then -(n : Int) else n
  let parti : List String := t.splitOn "."
  match parti with
  | [i] => match String.toNat? i with
    | some n => .ok (some ⟨segno n, 0⟩)
    | none => .error s!"numero non valido: {s}"
  | [i, f] => match String.toNat? (i ++ f) with
    | some n => .ok (some ⟨segno n, String.length f⟩)
    | none => .error s!"numero non valido: {s}"
  | _ => .error s!"numero non valido: {s}"

structure Attesa where
  id : String
  anno : String
  fhi : Option Nat

def main (args : List String) : IO UInt32 := do
  let file := args.headD "righe.csv"
  let testo ← IO.FS.readFile file
  let mut gruppi : Std.HashMap String (Array (Riga Dec)) := {}
  let mut attese : Std.HashMap String Attesa := {}
  let mut n := 0
  for riga in testo.splitOn "\n" do
    if riga.all Char.isWhitespace then continue
    let campi : List String := riga.splitOn ";"
    match campi with
    | [anno, gruppo, istat, aut, sal, fhi] =>
      let a ← IO.ofExcept (leggiDec aut)
      let s ← IO.ofExcept (leggiDec sal)
      let chiaveGruppo := anno ++ "|" ++ gruppo
      let id := anno ++ "|" ++ istat
      let r : Riga Dec := ⟨id, chiaveGruppo, a, s⟩
      gruppi := gruppi.insert chiaveGruppo ((gruppi.getD chiaveGruppo #[]).push r)
      attese := attese.insert id ⟨istat, anno, if fhi.isEmpty then none else fhi.toNat?⟩
      n := n + 1
    | _ => throw (IO.userError s!"riga con un numero di campi sbagliato: {riga}")
  -- Ricalcolo: per ogni gruppo, i punteggi dei comuni classificabili
  let mut calcolati : Std.HashMap String Nat := {}
  for (_, righe) in gruppi.toList do
    let g := righe.toList.filterMap completa?
    for (id, p) in punteggiDelGruppo Dec.lt g do
      calcolati := calcolati.insert id p
  -- Confronto riga per riga, NULL compresi
  let mut diversi := 0
  let mut classificati := 0
  for (id, att) in attese.toList do
    let lean := calcolati.get? id
    if lean.isSome then classificati := classificati + 1
    if lean != att.fhi then
      if diversi < 20 then
        IO.println s!"DIVERSO {att.anno} {att.id}: database {att.fhi}, specifica {lean}"
      diversi := diversi + 1
  IO.println s!"righe: {n}, gruppi: {gruppi.size}, classificate: {classificati}, diverse: {diversi}"
  -- Un file vuoto non e' un successo: vorrebbe dire che l'export non ha funzionato
  if n == 0 then
    IO.eprintln "nessuna riga letta: controlla l'export"
    return 2
  return if diversi == 0 then 0 else 1
