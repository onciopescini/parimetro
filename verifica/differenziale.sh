#!/usr/bin/env bash
# Test differenziale: esporta dal database le componenti del percentile esattamente come le calcola refresh_fhi e
# le confronta con la specifica Lean. Da lanciare nella WSL, con il database locale acceso.
#   ./differenziale.sh            (porta 5433, database mappabilanci)
# Variabili: PGPORT, PGDATABASE, PSQL (es. "sudo -u postgres psql"), LAKE (percorso di lake).
set -euo pipefail
cd "$(dirname "$0")"
PORTA="${PGPORT:-5433}"
DB="${PGDATABASE:-mappabilanci}"
PSQL="${PSQL:-psql}"
LAKE="${LAKE:-$HOME/.elan/bin/lake}"

# Le stesse espressioni di refresh_fhi (db/migrations/20261221100000_percentile_per_regime.sql)
$PSQL -p "$PORTA" -d "$DB" -v ON_ERROR_STOP=1 -AtF';' -c "
  select b.year,
         gruppo_confronto(m.region, m.province, b.population),
         m.istat_code,
         case when b.revenue_current > 0 then b.own_revenue / b.revenue_current end,
         case when b.revenue_total - coalesce(b.loans_in, 0) > 0
              then coalesce(b.surplus_gestione, b.surplus_deficit) / (b.revenue_total - coalesce(b.loans_in, 0)) end,
         b.financial_health_score
  from budget_records b join municipalities m on m.id = b.municipality_id" > righe.csv

echo "righe esportate: $(wc -l < righe.csv)"
"$LAKE" build differenziale >/dev/null
# Codice d'uscita: 0 tutto uguale, 1 almeno una riga diversa, 2 nessuna riga letta
.lake/build/bin/differenziale righe.csv
