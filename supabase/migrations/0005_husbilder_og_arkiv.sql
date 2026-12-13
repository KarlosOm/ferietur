-- Bildegalleri per hus og arkivering av hus som ikke lenger er aktuelle.
-- Kjør én gang i Supabase → SQL Editor (etter 0001–0004).

alter table houses
  add column if not exists images text[] not null default '{}',
  add column if not exists archived boolean not null default false;

-- Arkiverte hus skjules for alle, men stemmer og kommentarer beholdes.
-- Hent et hus fram igjen med: update houses set archived = false where id = '…';
drop policy if exists houses_read on houses;
create policy houses_read on houses for select using (is_member() and not archived);
