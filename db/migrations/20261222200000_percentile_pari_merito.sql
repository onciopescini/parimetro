-- Metodo 2.0.1: i pari merito restano pari merito.
--
-- refresh_fhi ordinava la riclassifica per 0.5*ra + 0.5*rs, calcolato in double precision. Due comuni dello stesso
-- gruppo con la stessa media ESATTA (es. posizioni 6+23 e 27+2 su 57) potevano avere chiavi diverse nell'ultima cifra
-- (0.2589285714285714 contro 0.25892857142857145) e quindi percentili diversi (16 e 18). Dentro un gruppo i due
-- percent_rank hanno lo stesso denominatore: ordinare per la somma dei rank interi da' lo stesso ordine, senza errori
-- di arrotondamento. Anche il percentile finale si calcola in numeric (meta' per eccesso) invece che in double.
-- Gruppi, componenti e regole sui dati mancanti non cambiano.
--
-- Trovato dal test differenziale fra il database e la specifica Lean (verifica/differenziale.sh).
-- Dopo la migrazione: select refresh_fhi();

create or replace function refresh_fhi(p_year int default null)
returns int language plpgsql volatile as $$
declare n int;
begin
  with base as (
    select b.id, b.year,
           gruppo_confronto(m.region, m.province, b.population) as gruppo,
           case when b.revenue_current > 0
                then b.own_revenue / b.revenue_current end as autonomia,
           -- Saldo di GESTIONE: senza accensione e rimborso di prestiti. Dove i
           -- prestiti non sono noti si ricade sul saldo di cassa intero.
           case when b.revenue_total - coalesce(b.loans_in, 0) > 0
                then coalesce(b.surplus_gestione, b.surplus_deficit)
                     / (b.revenue_total - coalesce(b.loans_in, 0)) end as saldo
    from budget_records b
    join municipalities m on m.id = b.municipality_id
    where p_year is null or b.year = p_year
  ),
  -- Si classificano solo i comuni con ENTRAMBE le componenti: un dato
  -- mancante non deve ne' affondare ne' premiare il comune.
  completi as (
    select * from base where autonomia is not null and saldo is not null
  ),
  -- Posizioni INTERE nelle due componenti (rank: i pari merito condividono la posizione).
  componenti as (
    select id, year, gruppo,
           rank() over (partition by year, gruppo order by autonomia) as ra,
           rank() over (partition by year, gruppo order by saldo)     as rs
    from completi
  ),
  -- La media di due percentili non e' un percentile: si riclassifica, cosi'
  -- "90" vuol dire davvero "sopra il 90% del gruppo".
  -- Metodo 2.0.1: si ordina per la SOMMA delle posizioni, che dentro un gruppo da' lo stesso ordine della media
  -- dei due percentili (hanno lo stesso denominatore) ma in aritmetica intera. Prima si ordinava per
  -- 0.5*ra + 0.5*rs in virgola mobile: due comuni con la stessa media esatta potevano avere chiavi diverse
  -- nell'ultima cifra e quindi punteggi diversi (539 righe su 39.470, da 1 a 3 punti). Lo ha trovato il test
  -- differenziale contro la specifica Lean (verifica/).
  --
  -- Anche l'ultimo passo e' esatto: (posizione - 1) / (n - 1) in numeric e arrotondamento della meta' per eccesso.
  -- Con percent_rank in double, 100 * 1633/2840 (= 57,5 esatto) veniva 57,4999... e diventava 57.
  classifica as (
    select id,
           case when quanti > 1 then round(100.0 * (pos - 1) / (quanti - 1))::int else 0 end as punteggio
    from (
      select id,
             rank()   over (partition by year, gruppo order by ra + rs) as pos,
             count(*) over (partition by year, gruppo)                  as quanti
      from componenti
    ) q
  )
  -- Tutte le righe dell'anno: chi non e' piu' classificabile perde il punteggio.
  update budget_records b
     set financial_health_score = classifica.punteggio
    from base
    left join classifica on classifica.id = base.id
   where base.id = b.id
     and b.financial_health_score is distinct from classifica.punteggio;
  get diagnostics n = row_count;
  return n;
end $$;

comment on function refresh_fhi(int) is
  'Metodo 2.0.1. Ricalcola financial_health_score come percentile nel gruppo di confronto (fascia x regime regionale) su autonomia e saldo di gestione; NULL se manca una delle due. Pari merito esatti: si ordina per la somma intera delle posizioni. Va lanciata dopo ogni import.';

-- Il confronto con i simili dichiara anche il gruppo del percentile.
create or replace function get_peer_comparison(p_istat text, p_year int)
returns jsonb language sql stable as $$
  with io as (
    select b.population pop, b.revenue_per_capita rpc,
           b.expenditure_per_capita epc, b.debt_per_capita dpc,
           b.financial_health_score fhi,
           gruppo_confronto(m.region, m.province, b.population) gruppo
    from budget_records b
    join municipalities m on m.id = b.municipality_id
    where m.istat_code = p_istat and b.year = p_year
  ),
  pari as (
    select b.revenue_per_capita rpc, b.expenditure_per_capita epc,
           b.debt_per_capita dpc, b.financial_health_score fhi
    from budget_records b, io
    where b.year = p_year
      and fascia_demografica(b.population) = fascia_demografica(io.pop)
  ),
  gruppo as (
    select count(b.financial_health_score) n
    from budget_records b
    join municipalities m on m.id = b.municipality_id, io
    where b.year = p_year
      and gruppo_confronto(m.region, m.province, b.population) = io.gruppo
  )
  select case when not exists (select 1 from io) then null else jsonb_build_object(
    'fascia', (select fascia_demografica(pop) from io),
    'n',      (select count(*) from pari),
    'revenue_pc',     (select round(percentile_cont(0.5) within group (order by rpc)::numeric, 2) from pari),
    'expenditure_pc', (select round(percentile_cont(0.5) within group (order by epc)::numeric, 2) from pari),
    'debt_pc',        (select round(percentile_cont(0.5) within group (order by dpc)::numeric, 2) from pari),
    'fhi',            (select round(percentile_cont(0.5) within group (order by fhi))::int from pari),
    'pct_revenue',     (select case when (select rpc from io) is null then null else round(100.0 * count(*) filter (where p.rpc <= i.rpc) / nullif(count(p.rpc), 0)) end from pari p, io i),
    'pct_expenditure', (select case when (select epc from io) is null then null else round(100.0 * count(*) filter (where p.epc <= i.epc) / nullif(count(p.epc), 0)) end from pari p, io i),
    'pct_fhi',         (select case when (select fhi from io) is null then null else round(100.0 * count(*) filter (where p.fhi <= i.fhi) / nullif(count(p.fhi), 0)) end from pari p, io i),
    -- metodo 2.0.1: il gruppo in cui e' calcolato il percentile e quanti comuni ha
    'gruppo_percentile', (select gruppo from io),
    'n_gruppo',          (select n from gruppo),
    'metodo',            '2.0.1'
  ) end
$$;
