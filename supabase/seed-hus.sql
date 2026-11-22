-- Fire feriehus i Italia (novasol.no) som gruppen har vurdert, alle med minst 8 soveplasser.
-- (Seks andre Novasol-hus ble fjernet 22.11.2026.)
-- Ledighet og pris ble sjekket 14.11.2026 for 10.–17. juli 2027 og kan ha endret seg.
--
-- Krever at 0003_kart_og_folge.sql er kjørt (kolonnene lat/lng).
-- Kjør i Supabase → SQL Editor ETTER at du selv har logget inn på nettsiden én gang
-- (husene legges inn som foreslått av arrangøren).

insert into houses (created_by, name, url, image_url, location, price_week, beds, bedrooms, beach_m, pool, description, lat, lng)
select p.id, h.*
from (
  select pr.id from profiles pr join invites i on i.email = pr.email
  where i.is_organizer order by pr.created_at limit 1
) p
cross join (values
  ('Steinhus med havutsikt – Borgio Verezzi ved Finale Ligure', 'https://www.novasol.no/feriehus/finale-ligure-ill176?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 'https://image.novasol.com/pic/600/ill/ill176_pool_01.jpg', 'Borgio Verezzi, Liguria', 33352, 8, 4, 3000, false, 'Gammelt natursteinshus i middelalderlandsbyen Borgio Verezzi med fire terrasser og utsikt over Liguriahavet. 3 km til sandstrand. Annonsen oppgir ikke eget basseng. Gjestevurdering 4,7/5. Ledighet sjekket hos Novasol 14.11.2026: ledig 10.–17. juli 2027 (33 352 kr), også ledig to uker 10.–24. juli (68 581 kr).', 44.165, 8.3067),
  ('Villa i olivenlund med basseng – Zoagli', 'https://www.novasol.no/feriehus/zoagli-ill794?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 'https://image.novasol.com/pic/600/ill/ill794_pool_01.jpg', 'Zoagli, Liguria', 50109, 8, 4, 2300, true, 'Villa med panoramautsikt over Tigulliobukten, basseng på 24 m² og 5 bad. 2,3 km til stranden. Merk: huset nås bare til fots via en smal sti oppover – lite egnet for dårlige knær og mye bagasje. Gjestevurdering 4,5/5. Ledighet sjekket hos Novasol 14.11.2026: ledig 10.–17. juli 2027 (50 109 kr), også ledig to uker 10.–24. juli (98 491 kr).', 44.3368, 9.267),
  ('Landsted med basseng og tennisbane – Martina Franca', 'https://www.novasol.no/feriehus/martina-franca-isa127?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 'https://image.novasol.com/pic/600/isa/isa127_pool_01.jpg', 'Martina Franca / Grottaglie, Puglia', 23026, 8, 3, 25000, true, 'Feriehus på landet med 90 m² basseng og egen tennisbane, ca. 6 km fra keramikkbyen Grottaglie. Rimelig, men 25 km til sjøen og bare 3 soverom til 8 personer. Gjestevurdering 5/5. Ledighet sjekket hos Novasol 14.11.2026: ledig 10.–17. juli 2027 (23 026 kr), også ledig to uker 10.–24. juli (42 901 kr).', 40.5362, 17.4342),
  ('Hus med basseng og panoramautsikt – Corsanico (Versilia)', 'https://www.novasol.no/feriehus/corsanico-bargecchia-itd016?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 'https://image.novasol.com/pic/600/itd/itd016_outdoor_01.jpg', 'Corsanico-Bargecchia, Toscana', 43712, 8, 3, 11500, true, 'Feriehus i åsene over Versilia-kysten med basseng på 32 m² og vid utsikt. 11,5 km til sandstrendene, 3 soverom. Gjestevurdering 5/5. Ledighet sjekket hos Novasol 14.11.2026: ledig 10.–17. juli 2027 (43 712 kr), også ledig to uker 10.–24. juli (89 127 kr).', 43.91, 10.3032)
) as h (name, url, image_url, location, price_week, beds, bedrooms, beach_m, pool, description, lat, lng)
where not exists (select 1 from houses x where x.url = h.url);
