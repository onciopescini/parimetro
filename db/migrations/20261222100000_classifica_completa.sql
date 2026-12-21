-- ============================================================
-- Classifiche: un ordinamento solo, usato da get_ranking e dall'export per regione.
--
-- Perche': Cloudflare Pages accetta al massimo 20.000 file per deploy. Le classifiche erano 2.058 file
-- l'anno (7 metriche x 2 versi x 7 fasce x 21 territori), e con il 2025 si superava il limite.
-- Per le regioni l'export scrive ora un file solo per metrica con TUTTI i comuni della regione e due
-- posizioni gia' calcolate: od (dal piu' alto) e oc (dal piu' basso). Il filtro per fascia e il taglio
-- ai primi 50 li fa il browser: filtrare non cambia l'ordine relativo dei comuni rimasti, quindi il
-- risultato e' identico a quello che get_ranking calcolerebbe sul sottoinsieme.
--
-- get_ranking ora parte da classifica_completa: chi lo usa (export nazionale, test) vede gli
-- stessi risultati di prima, e i due percorsi non possono piu' divergere.
-- ============================================================

create or replace function classifica_completa(
  p_year   int,
  p_metric text default 'fhi',
  p_region text default null        -- null = tutta Italia
)
returns table (
  od          int,                  -- posizione dal piu' alto, fra i comuni restituiti
  oc          int,                  -- posizione dal piu' basso
  municipality_id uuid,
  istat       varchar(10),
  name        varchar(250),
  region      varchar(100),
  province    varchar(100),
  population  int,
  valore      numeric,
  fhi         int,
  autonomia   numeric,
  fascia      text,
  concentrata numeric
)
language sql stable as $$
  with scelti as (
    select b.municipality_id,
           m.istat_code, m.name, m.region, m.province, b.population,
           case p_metric
             when 'revenue_pc'     then b.revenue_per_capita
             when 'expenditure_pc' then b.expenditure_per_capita
             when 'autonomia'      then round(100 * b.own_revenue / nullif(b.revenue_current, 0), 1)
             when 'reddito_medio'  then (select r.medio from reddito_pc r where r.istat = m.istat_code and r.year = p_year)
             -- Investimenti: solo i comuni che ne hanno (con zero progetti l'elenco "dal piu' basso" sarebbe di zeri)
             when 'pnrr_pc'        then (select nullif(v.pnrr_pc, 0) from investimenti_pc v where v.istat = m.istat_code and v.pnrr_n > 0)
             when 'opere_pc'       then (select nullif(v.opere_pc, 0) from investimenti_pc v where v.istat = m.istat_code and v.opere_n > 0)
             else b.financial_health_score::numeric
           end as valore,
           b.financial_health_score as fhi,
           -- Spareggio: a parita' di valore vince chi ha piu' autonomia (nello stesso verso), poi il nome
           b.own_revenue / nullif(b.revenue_current, 0) as autonomia_ordinamento,
           fascia_demografica(b.population) as fascia,
           b.quota_voce_max as concentrata
    from budget_records b
    join municipalities m on m.id = b.municipality_id
    where b.year = p_year
      and (p_region is null or m.region = p_region)
  )
  select row_number() over (order by s.valore desc nulls last, s.autonomia_ordinamento desc nulls last, s.name)::int,
         row_number() over (order by s.valore asc nulls last,  s.autonomia_ordinamento asc nulls last,  s.name)::int,
         s.municipality_id, s.istat_code, s.name, s.region, s.province, s.population,
         s.valore, s.fhi, round(100 * s.autonomia_ordinamento, 1), s.fascia, s.concentrata
  from scelti s
  where s.valore is not null
$$;

create or replace function get_ranking(
  p_year   int,
  p_metric text default 'fhi',      -- fhi | revenue_pc | expenditure_pc | autonomia | reddito_medio | pnrr_pc | opere_pc
  p_fascia text default null,       -- null = tutte le fasce
  p_region text default null,       -- null = tutta Italia
  p_desc   boolean default true,    -- true = dal migliore/più alto
  p_limit  int default 10
)
returns table (
  posizione  int,
  istat      varchar(10),
  name       varchar(250),
  region     varchar(100),
  province   varchar(100),
  population int,
  valore     numeric,
  fhi        int,
  autonomia  numeric,
  fascia     text,
  concentrata numeric,
  lon        double precision,
  lat        double precision
)
language sql stable as $$
  with ordinati as (
    select c.*,
           row_number() over (order by case when p_desc then c.od else c.oc end)::int as posizione
    from classifica_completa(p_year, p_metric, p_region) c
    where p_fascia is null or c.fascia = p_fascia
  )
  select t.posizione, t.istat, t.name, t.region, t.province, t.population,
         t.valore, t.fhi, t.autonomia, t.fascia, t.concentrata,
         ST_X(ST_PointOnSurface(m.geom))::double precision,
         ST_Y(ST_PointOnSurface(m.geom))::double precision
  from ordinati t
  join municipalities m on m.id = t.municipality_id
  where t.posizione <= greatest(1, least(p_limit, 100))
  order by t.posizione
$$;
