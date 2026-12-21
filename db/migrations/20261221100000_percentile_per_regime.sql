-- ============================================================
-- Metodo 2.0: il percentile si calcola fra comuni dello stesso regime regionale.
--
-- Perche'. L'autonomia finanziaria (entrate proprie su entrate correnti) e'
-- bassa PER LEGGE dove la Regione o la Provincia autonoma finanzia i comuni
-- con trasferimenti propri: Valle d'Aosta, Trentino-Alto Adige, Friuli-Venezia
-- Giulia, Sardegna, Sicilia. Confrontandoli con i comuni delle regioni a statuto
-- ordinario, il punteggio medio 2024 veniva 24 in Sardegna e in Valle d'Aosta e
-- 63-65 in Piemonte, Toscana e Liguria: un effetto dell'ordinamento, non della
-- gestione.
--
-- Come. Il gruppo di confronto e' fascia di popolazione x regime regionale.
-- Le regioni speciali hanno pochi comuni grandi (Aosta e' l'unico oltre i
-- 20.000 abitanti in Valle d'Aosta): li' le fasce sono accorpate, cosi' che
-- ogni gruppo abbia almeno una quindicina di comuni (conteggi 2024 nel
-- commento di gruppo_confronto). Trento e Bolzano sono gruppi distinti: le due
-- Province autonome finanziano i comuni ciascuna con le proprie regole.
--
-- Secondo cambiamento. Il punteggio richiede ENTRAMBE le componenti. Prima,
-- con una sola, il comune riceveva quel percentile pieno, che dopo la
-- riclassificazione lo mandava in alto: il dato mancante veniva premiato.
-- Ora senza una delle due il punteggio e' NULL ("non calcolabile").
--
-- Le mediane dei "comuni simili" (get_peer_comparison) restano per fascia
-- nazionale: sono dati descrittivi, non un giudizio, e restano confrontabili
-- con quelle pubblicate in passato.
-- ============================================================

create or replace function regime_regionale(p_region text, p_province text)
returns text language sql immutable as $$
  select case
    when p_region like 'Valle d''Aosta%'      then 'Valle d''Aosta'
    when p_province like 'Bolzano%'           then 'Provincia di Bolzano'
    when p_province = 'Trento'                then 'Provincia di Trento'
    when p_region = 'Friuli-Venezia Giulia'   then 'Friuli-Venezia Giulia'
    when p_region = 'Sardegna'                then 'Sardegna'
    when p_region = 'Sicilia'                 then 'Sicilia'
    else 'statuto ordinario'
  end
$$;

comment on function regime_regionale(text, text) is
  'Regime che determina come il comune e'' finanziato: statuto ordinario, oppure la regione speciale o la provincia autonoma.';

-- Conteggi 2024 per gruppo (comuni con bilancio):
--   statuto ordinario: le sei fasce nazionali (1.683, 2.841, 1.602, 349, 72, 10)
--   Sicilia:      sotto 1.000 (39), 1.000-5.000 (173), 5.000-20.000 (125), oltre 20.000 (54)
--   Sardegna:     sotto 1.000 (129), 1.000-5.000 (187), oltre 5.000 (61)
--   Friuli-V.G.:  sotto 1.000 (52), 1.000-5.000 (101), oltre 5.000 (62)
--   Trento:       sotto 1.000 (57), 1.000-5.000 (89), oltre 5.000 (20)
--   Bolzano:      sotto 5.000 (95), oltre 5.000 (21)
--   Valle d'Aosta: sotto 1.000 (43), oltre 1.000 (31)
create or replace function gruppo_confronto(p_region text, p_province text, p_pop int)
returns text language sql immutable as $$
  select case regime_regionale(p_region, p_province)
    when 'statuto ordinario' then 'statuto ordinario, ' || fascia_demografica(p_pop)
    when 'Sicilia' then 'Sicilia, ' || case
      when p_pop is null or p_pop < 1000 then 'sotto 1.000 abitanti'
      when p_pop <  5000 then 'da 1.000 a 5.000 abitanti'
      when p_pop < 20000 then 'da 5.000 a 20.000 abitanti'
      else 'oltre 20.000 abitanti' end
    when 'Provincia di Bolzano' then 'Provincia di Bolzano, ' || case
      when p_pop is null or p_pop < 5000 then 'sotto 5.000 abitanti'
      else 'oltre 5.000 abitanti' end
    when 'Valle d''Aosta' then 'Valle d''Aosta, ' || case
      when p_pop is null or p_pop < 1000 then 'sotto 1.000 abitanti'
      else 'oltre 1.000 abitanti' end
    -- Sardegna, Friuli-Venezia Giulia, Provincia di Trento
    else regime_regionale(p_region, p_province) || ', ' || case
      when p_pop is null or p_pop < 1000 then 'sotto 1.000 abitanti'
      when p_pop <  5000 then 'da 1.000 a 5.000 abitanti'
      else 'oltre 5.000 abitanti' end
  end
$$;

comment on function gruppo_confronto(text, text, int) is
  'Gruppo in cui si calcola il percentile (metodo 2.0): regime regionale x fascia di popolazione, con fasce accorpate nelle regioni speciali.';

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
  componenti as (
    select id, year, gruppo,
           percent_rank() over (partition by year, gruppo order by autonomia) as ra,
           percent_rank() over (partition by year, gruppo order by saldo)     as rs
    from completi
  ),
  -- La media di due percentili non e' un percentile: si riclassifica, cosi'
  -- "90" vuol dire davvero "sopra il 90% del gruppo".
  classifica as (
    select id,
           round(100 * percent_rank() over (partition by year, gruppo order by 0.5 * ra + 0.5 * rs))::int as punteggio
    from componenti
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
  'Metodo 2.0. Ricalcola financial_health_score come percentile nel gruppo di confronto (fascia x regime regionale) su autonomia e saldo di gestione; NULL se manca una delle due. Va lanciata dopo ogni import.';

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
    -- metodo 2.0: il gruppo in cui e' calcolato il percentile e quanti comuni ha
    'gruppo_percentile', (select gruppo from io),
    'n_gruppo',          (select n from gruppo),
    'metodo',            '2.0'
  ) end
$$;
