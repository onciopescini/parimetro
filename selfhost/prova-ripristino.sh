#!/usr/bin/env bash
# Prova che un dump si ripristina davvero: lo carica in un database nuovo, confronta i conteggi con il
# database di lavoro e cancella il database di prova. Un backup mai ripristinato non e' un backup.
#
#   ./prova-ripristino.sh                    ultimo parimetro-*.dump in ../backup
#   ./prova-ripristino.sh FILE.dump          un dump preciso (anche scaricato da R2, vedi backup.sh)
#
# Va lanciato dove ci sono psql e pg_restore, con l'utente che puo' creare database. Col cluster WSL:
#   wsl -d Ubuntu -u postgres -- bash /mnt/c/dev/mappabilanci/parimetro/selfhost/prova-ripristino.sh
# (il cluster deve essere acceso: wsl -d Ubuntu -u root -- pg_ctlcluster 17 mappabilanci start).
#
# Variabili: PGPORT (predefinita 5433), ORIGINE (database di lavoro, predefinito mappabilanci).
# Esce con codice 1 se il ripristino da' errori o se un conteggio non torna.
set -euo pipefail
export PGPORT="${PGPORT:-5433}"
ORIGINE="${ORIGINE:-mappabilanci}"
PROVA="parimetro_prova_ripristino"
DIR="$(cd "$(dirname "$0")/../.." && pwd)/backup"
DUMP="${1:-$(ls -1t "$DIR"/parimetro-*.dump 2>/dev/null | head -1)}"
[ -f "$DUMP" ] || { echo "✗ nessun dump trovato (cercato in $DIR)"; exit 1; }
echo "=== prova di ripristino: $(basename "$DUMP") ($(du -h "$DUMP" | cut -f1)) ==="

# pg_restore legge il file come utente postgres: una copia in /tmp evita i permessi di /mnt/c
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"; dropdb --if-exists "$PROVA" 2>/dev/null || true' EXIT
cp "$DUMP" "$TMP/dump"
dropdb --if-exists "$PROVA" 2>/dev/null
createdb "$PROVA"
psql -qd "$PROVA" -c "create extension if not exists postgis"

inizio=$(date +%s)
pg_restore --no-owner -d "$PROVA" "$TMP/dump" 2> "$TMP/errori" || true
errori=$(grep -c "error" "$TMP/errori" || true)
echo "ripristino in $(( $(date +%s) - inizio )) s, errori: $errori"
[ "$errori" = 0 ] || head -5 "$TMP/errori"

# Conteggi e somme di controllo: devono tornare identici. Le tabelle principali e due somme
# che cambiano se cambia anche un solo valore (spesa totale e somma dei percentili).
Q="select 'tabelle', count(*)::text from information_schema.tables where table_schema='public'
union all select 'funzioni', count(*)::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
union all select 'municipalities', count(*)::text from municipalities
union all select 'budget_records', count(*)::text from budget_records
union all select 'budget_items', count(*)::text from budget_items
union all select 'irpef_comuni', count(*)::text from irpef_comuni
union all select 'progetti_pnrr', count(*)::text from progetti_pnrr
union all select 'progetti_coesione', count(*)::text from progetti_coesione
union all select 'appalti_comuni', count(*)::text from appalti_comuni
union all select 'somma spese', round(sum(expenditure_total))::text from budget_records
union all select 'somma percentili', sum(financial_health_score)::text from budget_records"
# union all non garantisce l'ordine delle righe: si accoppiano per nome
psql -Atd "$ORIGINE" -c "$Q" | sort > "$TMP/origine"
psql -Atd "$PROVA" -c "$Q" | sort > "$TMP/prova"
diversi=0
while IFS='|' read -r nome a b; do
  if [ "$a" = "$b" ]; then esito="OK"; else esito="DIVERSO"; diversi=$((diversi + 1)); fi
  printf "  %-18s lavoro=%-14s ripristino=%-14s %s\n" "$nome" "$a" "$b" "$esito"
done < <(join -t'|' "$TMP/origine" "$TMP/prova")

# Il database di lavoro puo' essere cambiato dopo il dump (un import, refresh_fhi): un DIVERSO allora e'
# atteso. La prova vale se fatta subito dopo backup.sh.
if [ "$errori" != 0 ] || [ "$diversi" != 0 ]; then
  echo "✗ ripristino NON verificato ($errori errori, $diversi conteggi diversi)"; exit 1
fi
echo "✔ ripristino verificato: $(basename "$DUMP")"
