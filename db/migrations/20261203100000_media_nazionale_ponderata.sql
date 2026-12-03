-- ============================================================
-- Media nazionale PONDERATA per abitanti.
--
-- La versione precedente faceva avg() dei rapporti per comune: ogni comune
-- pesava uguale, quindi un paese di 300 abitanti contava quanto Roma.
-- Risultato nel 2024: 2.115 €/ab di spesa contro 1.474 €/ab reali.
--
-- Ora il valore nazionale è il rapporto tra totali e popolazione, cioè
-- quanto spende in media un abitante italiano. Coerente con i totali
-- nazionali di cassa e con i pro capite dei singoli comuni.
--
-- debt_pc resta NULL finché SIOPE (cassa) non porta il debito: è la stessa
-- situazione di prima, nessun valore inventato.
-- ============================================================
create or replace function get_national_averages(p_year int)
returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'revenue_pc',
      round(sum(revenue_total)     filter (where revenue_total is not null)
            / nullif(sum(population) filter (where revenue_total is not null), 0), 2),
    'expenditure_pc',
      round(sum(expenditure_total) filter (where expenditure_total is not null)
            / nullif(sum(population) filter (where expenditure_total is not null), 0), 2),
    'debt_pc',
      round(sum(debt_total)        filter (where debt_total is not null)
            / nullif(sum(population) filter (where debt_total is not null), 0), 2),
    'fhi',            round(avg(financial_health_score))::int
  )
  from budget_records
  where year = p_year
$$;
