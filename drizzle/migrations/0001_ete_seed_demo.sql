
insert into public.sampling_points (code, name, description, role, evaluate_compliance, aliases, sort_order) values
('BRUTO','Esgoto Bruto (Entrada)','Calha Parshall / gradeamento','entrada',false,'{"bruto","esgoto bruto","entrada"}',1),
('REATOR','Reator Anaeróbio UASB','Saída do reator UASB','intermediario',false,'{"reator","uasb","saída reator"}',2),
('LAGOA1','Lagoa Facultativa 1','Saída da Lagoa 1','intermediario',true,'{"lagoa 1","lagoa1","l1"}',3),
('LAGOA2','Lagoa Facultativa 2','Saída da Lagoa 2','intermediario',true,'{"lagoa 2","lagoa2","l2"}',4),
('SAIDA','Efluente Tratado (Saída ETE)','Ponto de lançamento final','saida',true,'{"saída ete","saida ete","saída","saida","efluente tratado"}',5),
('MONTANTE','Rio Braço do Norte – Montante','Corpo receptor a montante do lançamento','receptor',false,'{"montante"}',6),
('JUSANTE','Rio Braço do Norte – Jusante','Corpo receptor a jusante do lançamento','receptor',false,'{"jusante"}',7);

insert into public.parameters (acronym, name, unit, min_value, max_value, target_value, analysis_type, removal_min_pct, decimals, aliases, legislation, sort_order) values
('pH','pH','-',5,9,7.5,'interna',null,2,'{"ph"}','Consema 182 / IMA DT-01: 5 a 9',1),
('TEMP','Temperatura','°C',null,40,30,'interna',null,1,'{"temperatura"}','Consema 182: < 40 °C',2),
('VAZAO','Vazão','L/s',null,null,21,'interna',null,1,'{"vazão","vazao","vazão de lançamento","média (l/s)"}','Acompanhamento (PA)',3),
('SSED','Sólidos sedimentáveis','mL/L',null,1,0.5,'interna',null,1,'{"sólidos sedimentáveis","solidos sedimentaveis"}','Consema 182: ≤ 1 mL/L',4),
('OD','Oxigênio dissolvido','mg/L',null,null,null,'interna',null,2,'{"oxigênio dissolvido","oxigenio dissolvido","od"}','Acompanhamento (PA)',5),
('DBO','DBO 5,20','mg/L',null,60,40,'externa',80,1,'{"dbo","dbo 5,20","dbo5","dbo5,20"}','LAO 2026: 60 mg/L ou 80% de remoção',6),
('DQO','DQO','mg/L',null,200,150,'externa',null,1,'{"dqo"}','Consema 182: 200 mg/L',7),
('SST','Sólidos suspensos totais','mg/L',null,150,100,'externa',null,1,'{"sst","sólidos suspensos","sólidos suspensos totais","solidos suspensos"}','Lagoas: média anual 150 mg/L',8),
('NAMON','Nitrogênio amoniacal','mg/L',null,20,15,'externa',null,2,'{"nitrogênio amoniacal","nitrogenio amoniacal","nitrogênio amoniacal total"}','LAO 2026: 20 mg/L',9),
('NT','Nitrogênio total','mg/L',null,null,null,'externa',null,2,'{"nitrogênio total","nitrogenio total"}','Acompanhamento (PA)',10),
('PT','Fósforo total','mg/L',null,4,3,'externa',75,3,'{"fósforo total","fosforo total"}','LAO 2026: 4,0 mg/L ou 75% de remoção',11),
('OG','Óleos e graxas','mg/L',null,30,20,'externa',null,1,'{"óleos e graxas","oleos e graxas","óleos e graxas totais"}','LAO 2026: 30 mg/L',12),
('ECOLI','E. coli (Coliformes termotolerantes)','NMP/100mL',null,null,null,'externa',null,0,'{"e. coli","e.coli","escherichia coli","coliformes termotolerantes"}','Acompanhamento (PA)',13),
('CT','Coliformes totais','NMP/100mL',null,null,null,'externa',null,0,'{"coliformes totais"}','Acompanhamento (PA)',14),
('TOX','Ecotoxicidade (FT)','FT',null,1,null,'externa',null,0,'{"toxicidade","ecotoxicidade"}','IMA DT-01: FT = 1',15),
('NO3','Nitrato','mg/L',null,null,null,'externa',null,3,'{"nitrato"}','Acompanhamento (PA)',16),
('SDT','Sólidos dissolvidos totais','mg/L',null,null,null,'externa',null,1,'{"sólidos dissolvidos totais","solidos dissolvidos totais"}','Acompanhamento (PA)',17),
('SURF','Surfactantes','mg/L',null,null,null,'externa',null,2,'{"surfactantes"}','Acompanhamento (PA)',18);

insert into public.point_parameters (point_id, parameter_id, frequency)
select sp.id, p.id, x.freq::public.collection_frequency
from (values
 ('BRUTO','pH','diaria'),('BRUTO','TEMP','diaria'),('BRUTO','VAZAO','diaria'),('BRUTO','SSED','semanal'),
 ('BRUTO','DBO','semanal'),('BRUTO','DQO','semanal'),('BRUTO','SST','semanal'),('BRUTO','NAMON','quinzenal'),
 ('BRUTO','PT','quinzenal'),('BRUTO','NT','mensal'),('BRUTO','OG','mensal'),('BRUTO','ECOLI','mensal'),
 ('REATOR','pH','diaria'),('REATOR','TEMP','diaria'),('REATOR','SSED','semanal'),('REATOR','DQO','semanal'),
 ('REATOR','DBO','quinzenal'),('REATOR','SST','quinzenal'),
 ('LAGOA1','pH','diaria'),('LAGOA1','OD','semanal'),('LAGOA1','DBO','quinzenal'),('LAGOA1','DQO','quinzenal'),('LAGOA1','SST','quinzenal'),
 ('LAGOA2','pH','diaria'),('LAGOA2','OD','semanal'),('LAGOA2','DBO','quinzenal'),('LAGOA2','DQO','quinzenal'),('LAGOA2','SST','quinzenal'),
 ('SAIDA','pH','diaria'),('SAIDA','TEMP','diaria'),('SAIDA','VAZAO','diaria'),('SAIDA','SSED','semanal'),('SAIDA','OD','semanal'),
 ('SAIDA','DBO','semanal'),('SAIDA','DQO','semanal'),('SAIDA','SST','semanal'),('SAIDA','NAMON','quinzenal'),('SAIDA','PT','quinzenal'),
 ('SAIDA','NT','mensal'),('SAIDA','OG','mensal'),('SAIDA','ECOLI','mensal'),('SAIDA','TOX','trimestral'),
 ('MONTANTE','pH','bimestral'),('MONTANTE','TEMP','bimestral'),('MONTANTE','OD','bimestral'),('MONTANTE','DBO','bimestral'),
 ('MONTANTE','PT','bimestral'),('MONTANTE','NAMON','bimestral'),('MONTANTE','ECOLI','bimestral'),
 ('JUSANTE','pH','bimestral'),('JUSANTE','TEMP','bimestral'),('JUSANTE','OD','bimestral'),('JUSANTE','DBO','bimestral'),
 ('JUSANTE','PT','bimestral'),('JUSANTE','NAMON','bimestral'),('JUSANTE','ECOLI','bimestral')
) as x(pcode, acr, freq)
join public.sampling_points sp on sp.code = x.pcode
join public.parameters p on p.acronym = x.acr;

select setseed(0.4242);

create temp table demo_days on commit drop as
select d::date as day,
       (d::date - date '2026-08-17') as idx,
       case when r < 0.22 then 'chuva' when r < 0.50 then 'nublado' else 'sol' end::public.weather_condition as weather
from generate_series(date '2026-08-17', date '2026-11-16', interval '1 day') d,
     lateral (select random() as r) rr;

create temp table demo_due on commit drop as
select pp.point_id, pp.parameter_id, sp.code as pcode, p.acronym as acr, p.decimals, p.analysis_type, dd.day, dd.idx, dd.weather
from public.point_parameters pp
join public.sampling_points sp on sp.id = pp.point_id
join public.parameters p on p.id = pp.parameter_id
join demo_days dd on (
  (pp.frequency = 'diaria')
  or (pp.frequency = 'semanal' and extract(isodow from dd.day) = 2)
  or (pp.frequency = 'quinzenal' and (dd.day - date '2026-08-19') % 14 = 0)
  or (pp.frequency = 'mensal' and dd.day in (date '2026-08-26', date '2026-09-23', date '2026-10-21'))
  or (pp.frequency = 'bimestral' and dd.day in (date '2026-08-26', date '2026-10-21'))
  or (pp.frequency = 'trimestral' and dd.day = date '2026-09-23')
)
where not (sp.code = 'LAGOA2' and pp.frequency = 'quinzenal' and dd.day = date '2026-11-11')
  and not (sp.code = 'SAIDA' and p.acronym = 'ECOLI' and dd.day = date '2026-10-21')
  and not (sp.code = 'BRUTO' and p.acronym = 'OG' and dd.day = date '2026-10-21');

create temp table demo_coll on commit drop as
select gen_random_uuid() as id, x.point_id, x.pcode, x.day, x.weather,
       bool_or(x.analysis_type = 'externa') as has_ext,
       row_number() over (order by x.day, x.pcode) as seq
from demo_due x group by x.point_id, x.pcode, x.day, x.weather;

insert into public.collections (id, point_id, collected_at, responsible, weather, laboratory, report_number, notes, source)
select c.id, c.point_id,
       (c.day + time '08:00' + (case c.pcode when 'BRUTO' then 0 when 'REATOR' then 15 when 'LAGOA1' then 30 when 'LAGOA2' then 40 when 'SAIDA' then 55 when 'MONTANTE' then 90 else 110 end) * interval '1 minute') at time zone 'America/Sao_Paulo',
       (array['Carlos Mendes','Juliana Rocha','Anderson Kuhnen','Patrícia Schlickmann'])[1 + (c.seq % 4)::int],
       c.weather,
       case when c.has_ext then 'CISAM' else 'ETE (bancada)' end,
       case when c.has_ext then 'CISAM-' || to_char(c.day,'YYMMDD') || '-' || lpad((c.seq % 97)::text, 2, '0') else null end,
       case when c.weather = 'chuva' then 'Chuva nas últimas 48h – possível diluição.' else null end,
       'demo'
from demo_coll c;

insert into public.results (collection_id, parameter_id, value, qualifier)
select c.id, x.parameter_id,
  round((
    case x.pcode
    when 'BRUTO' then case x.acr
      when 'pH' then 6.9 + random()*0.6
      when 'TEMP' then 20.5 + x.idx*0.045 + random()*2.5
      when 'VAZAO' then case when x.weather='chuva' then 30 + random()*12 else 17 + random()*7 end
      when 'SSED' then (5 + random()*6) * rf
      when 'DBO' then (300 + random()*130) * rf
      when 'DQO' then (560 + random()*220) * rf
      when 'SST' then (220 + random()*110) * rf
      when 'NAMON' then (38 + random()*14) * rf
      when 'NT' then (55 + random()*16) * rf
      when 'PT' then (6 + random()*2.5) * rf
      when 'OG' then (22 + random()*18) * rf
      when 'ECOLI' then 2000000 + random()*8000000
      else random() end
    when 'REATOR' then case x.acr
      when 'pH' then 6.8 + random()*0.5
      when 'TEMP' then 21 + x.idx*0.045 + random()*2.2
      when 'SSED' then (0.8 + random()*1.7) * rf
      when 'DQO' then (230 + random()*110) * rf
      when 'DBO' then (120 + random()*70) * rf
      when 'SST' then (90 + random()*70) * rf
      else random() end
    when 'LAGOA1' then case x.acr
      when 'pH' then 7.3 + random()*1.0
      when 'OD' then 2 + random()*5
      when 'DBO' then (34 + random()*30) * rf
      when 'DQO' then (115 + random()*95) * rf
      when 'SST' then (70 + random()*90) * rf
      else random() end
    when 'LAGOA2' then case x.acr
      when 'pH' then 7.3 + random()*1.1
      when 'OD' then 1.8 + random()*5
      when 'DBO' then (36 + random()*32) * rf
      when 'DQO' then (120 + random()*95) * rf
      when 'SST' then (75 + random()*90) * rf
      else random() end
    when 'SAIDA' then case x.acr
      when 'pH' then case when random() < 0.02 then 9.1 + random()*0.3 else 7.2 + random()*1.15 end
      when 'TEMP' then 21.5 + x.idx*0.045 + random()*2.5
      when 'VAZAO' then case when x.weather='chuva' then 29 + random()*11 else 16.5 + random()*7 end
      when 'SSED' then case when random() < 0.08 then 1.1 + random()*0.5 else 0.1 + random()*0.7 end
      when 'OD' then 3 + random()*3.5
      when 'DBO' then case when random() < 0.1 then 61 + random()*12 else (28 + random()*30) * (0.7 + 0.3*rf) end
      when 'DQO' then case when random() < 0.08 then 202 + random()*25 else (100 + random()*90) * (0.75 + 0.25*rf) end
      when 'SST' then (60 + random()*80) * (0.8 + 0.2*rf)
      when 'NAMON' then 12 + random()*9.5
      when 'PT' then 2.4 + random()*1.8
      when 'NT' then 20 + random()*15
      when 'OG' then 8 + random()*12
      when 'ECOLI' then 50000 + random()*350000
      when 'TOX' then 1
      else random() end
    when 'MONTANTE' then case x.acr
      when 'pH' then 7.0 + random()*0.4
      when 'TEMP' then 20 + x.idx*0.04 + random()*2
      when 'OD' then 7 + random()*1.5
      when 'DBO' then 2 + random()*2
      when 'PT' then 0.05 + random()*0.05
      when 'NAMON' then 0.2 + random()*0.4
      when 'ECOLI' then 500 + random()*1500
      else random() end
    else case x.acr
      when 'pH' then 7.0 + random()*0.5
      when 'TEMP' then 20.3 + x.idx*0.04 + random()*2
      when 'OD' then 6.4 + random()*1.4
      when 'DBO' then 2.8 + random()*2.5
      when 'PT' then 0.07 + random()*0.07
      when 'NAMON' then 0.3 + random()*0.6
      when 'ECOLI' then 900 + random()*2500
      else random() end
    end
  )::numeric, x.decimals),
  null
from demo_due x
join demo_coll c on c.point_id = x.point_id and c.day = x.day
cross join lateral (select case x.weather when 'chuva' then 0.65 when 'nublado' then 0.92 else 1.0 end as rf) f;

update public.results r
set corrective_action = (array[
  'Verificada sobrecarga hidráulica após chuva; recoleta programada para a próxima semana.',
  'Inspeção do reator UASB e descarte de lodo excedente realizados.',
  'Remoção de escuma e limpeza da caixa de passagem; acompanhamento intensificado.',
  'Ajuste da distribuição de vazão entre as lagoas; recoleta solicitada ao laboratório.'
])[1 + floor(random()*4)::int]
where r.status = 'nao_conforme';
