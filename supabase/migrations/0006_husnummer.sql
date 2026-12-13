-- Husnummer som i presentasjonen; standard sortering på husiden.
alter table houses add column if not exists number integer check (number > 0);
