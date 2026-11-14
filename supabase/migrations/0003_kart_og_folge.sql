-- Kart over husene og felles følge.
-- Kjør én gang i Supabase → SQL Editor (etter 0001 og 0002).

-- ---------- Kart: koordinater per hus ----------

alter table houses
  add column if not exists lat double precision check (lat between -90 and 90),
  add column if not exists lng double precision check (lng between -180 and 180);

-- Koordinater for de ti ferdig utvalgte husene (om seed-hus.sql er kjørt)
update houses h set lat = c.lat, lng = c.lng
from (values
  ('https://www.novasol.no/feriehus/mesagne-isa013?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 40.5598, 17.8085),
  ('https://www.novasol.no/feriehus/appignano-del-tronto-imk305?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 42.8961, 13.6570),
  ('https://www.novasol.no/feriehus/siena-murlo-its032?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 43.1608, 11.3879),
  ('https://www.novasol.no/feriehus/civitanova-marche-imk234?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 43.3055, 13.7229),
  ('https://www.novasol.no/feriehus/finale-ligure-ill176?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 44.1650, 8.3067),
  ('https://www.novasol.no/feriehus/zoagli-ill794?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 44.3368, 9.2670),
  ('https://www.novasol.no/feriehus/martina-franca-isa127?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 40.5362, 17.4342),
  ('https://www.novasol.no/feriehus/corsanico-bargecchia-itd016?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 43.9100, 10.3032),
  ('https://www.novasol.no/feriehus/montepulciano-sarteano-its347?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 42.9899, 11.8687),
  ('https://www.novasol.no/feriehus/fauglia-itp538?adult=8&child=0&pets=0&nights=7&start=10-07-2027', 43.5675, 10.5067)
) as c (url, lat, lng)
where h.url = c.url and h.lat is null;

-- ---------- Følge: «jeg reiser sammen med …» ----------
-- Den som er med i en annens følge telles ikke på nytt (følget er allerede talt hos den andre).

alter table profiles
  add column if not exists party_of uuid references profiles on delete set null;

alter table profiles drop constraint if exists profiles_party_not_self;
alter table profiles add constraint profiles_party_not_self check (party_of is null or party_of <> id);
