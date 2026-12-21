-- Due parametri ministeriali, nella versione che i dati di cassa permettono.
--
-- Il DM 28 dicembre 2018 (confermato dal DM 4 agosto 2023) fissa otto parametri per riconoscere un comune
-- strutturalmente deficitario. Sono calcolati sul rendiconto, cioe' sulla COMPETENZA (impegni e accertamenti).
-- Parimetro ha i pagamenti e gli incassi SIOPE, cioe' la CASSA. Con la cassa se ne possono ricostruire due:
--
--   P1, indicatore 1.1, "incidenza spese rigide su entrate correnti", soglia 48% per i comuni:
--       (personale U.1.01 + IRAP U.1.02.01.01 + interessi U.1.07 + rimborso prestiti U.4) / incassi titoli 1-3
--       Mancano il ripiano del disavanzo e il fondo pluriennale vincolato del personale, che non passano dalla cassa.
--   P4, indicatore 10.3, "sostenibilita' debiti finanziari", soglia 16%:
--       (interessi U.1.07 - interessi di mora U.1.07.06.02 - interessi per anticipazioni U.1.07.06.04
--        + rimborso prestiti U.4) / incassi titoli 1-3
--       Mancano le estinzioni anticipate (da togliere) e i contributi destinati al rimborso dei prestiti
--       (E.4.02.06, E.4.03.01, E.4.03.04): il dettaglio delle entrate non e' nel database.
--
-- Gli altri sei (P2, P3, P5-P8) richiedono previsioni, accertamenti, residui o debiti fuori bilancio: non calcolabili.
-- I valori di cassa possono scostarsi di alcuni punti da quelli ufficiali (pagamenti di residui di anni precedenti):
-- sono un segnale da verificare sul rendiconto del comune, non l'esito del controllo ministeriale.

create or replace view parametri_cassa as
with calcolo as (
  select r.id as budget_id, r.municipality_id, r.year,
         case when s.voci > 0 and r.revenue_current > 0 then
           round(100 * (s.personale + s.interessi + s.rimborsi) / r.revenue_current, 2) end as spese_rigide,
         case when s.voci > 0 and r.revenue_current > 0 then
           round(100 * (s.interessi - s.interessi_esclusi + s.rimborsi) / r.revenue_current, 2) end as servizio_debito,
         -- Interessi e rimborsi per abitante: l'unico dato sul debito che la cassa da'
         case when s.voci > 0 and r.population > 0 then
           round((s.interessi + s.rimborsi) / r.population, 2) end as debito_pagato_pc
  from budget_records r
  cross join lateral (
    select count(*) as voci,
           coalesce(sum(i.importo) filter (where i.codice like 'U101%' or i.codice like 'U1020101%'), 0) as personale,
           coalesce(sum(i.importo) filter (where i.codice like 'U107%'), 0) as interessi,
           coalesce(sum(i.importo) filter (where i.codice like 'U1070602%' or i.codice like 'U1070604%'), 0)
             as interessi_esclusi,
           coalesce(sum(i.importo) filter (where i.codice like 'U4%'), 0) as rimborsi
    from budget_items i
    where i.budget_id = r.id
  ) s
)
-- Personale, interessi e rimborsi non possono superare TUTTI gli incassi correnti di un anno: quando succede
-- (fino a milioni di punti nel 2020-2024) il tesoriere ha trasmesso solo una parte delle riscossioni. Il valore
-- non e' un segnale sul comune ma un dato incompleto: si azzera e si segnala, come per le entrate mancanti.
select budget_id, municipality_id, year,
       case when spese_rigide <= 100 then spese_rigide end as spese_rigide,
       case when spese_rigide <= 100 then servizio_debito end as servizio_debito,
       debito_pagato_pc,
       coalesce(spese_rigide > 100, false) as incassi_incompleti
from calcolo;

comment on view parametri_cassa is
  'P1 (spese rigide) e P4 (servizio del debito) del DM 28/12/2018 ricostruiti sulla cassa SIOPE, in percentuale '
  'degli incassi correnti. Stime, non i parametri ufficiali: vedi docs/parametri-ministeriali.md.';

-- Per la scheda del comune: {anno: {spese_rigide, servizio_debito, debito_pagato_pc}}; null senza bilanci.
create or replace function get_parametri_comune(p_istat text)
returns jsonb language sql stable as $$
  select jsonb_object_agg(p.year::text, jsonb_build_object(
           'spese_rigide', p.spese_rigide,
           'servizio_debito', p.servizio_debito,
           'debito_pagato_pc', p.debito_pagato_pc,
           'incassi_incompleti', p.incassi_incompleti) order by p.year)
  from parametri_cassa p
  -- Il comune come sottoquery scalare: il filtro entra nella vista prima delle somme. Con una join il
  -- pianificatore calcolava i parametri di tutti i 39.478 bilanci e filtrava dopo (9 s a comune).
  where p.municipality_id = (select m.id from municipalities m where m.istat_code = p_istat);
$$;

-- Riferimento nazionale per anno: mediane e quanti comuni superano le soglie dei comuni (48% e 16%).
create or replace function get_parametri_nazionali(p_year int)
returns jsonb language sql stable as $$
  select jsonb_build_object(
           'n', count(*) filter (where spese_rigide is not null),
           'mediana_spese_rigide',
             round((percentile_cont(0.5) within group (order by spese_rigide))::numeric, 1),
           'mediana_servizio_debito',
             round((percentile_cont(0.5) within group (order by servizio_debito))::numeric, 1),
           'oltre_soglia_spese_rigide', count(*) filter (where spese_rigide > 48),
           'oltre_soglia_servizio_debito', count(*) filter (where servizio_debito > 16),
           'incassi_incompleti', count(*) filter (where incassi_incompleti))
  from parametri_cassa
  where year = p_year;
$$;
