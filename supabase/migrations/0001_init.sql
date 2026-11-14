-- Italia-tur: tabeller, tilgangsregler (RLS), nyhetslogg og standardkriterier.
-- Lim hele filen inn i Supabase → SQL Editor og kjør den én gang.

-- ---------- Tabeller ----------

create table invites (
  email text primary key check (email = lower(email)),
  is_organizer boolean not null default false,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  name text not null default '',
  adults int not null default 1 check (adults >= 0),
  children int not null default 0 check (children >= 0),
  notify boolean not null default true,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table houses (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references profiles on delete cascade,
  name text not null,
  url text,
  image_url text,
  location text,
  price_week numeric,
  beds int,
  bedrooms int,
  beach_m int,
  pool boolean not null default false,
  description text,
  created_at timestamptz not null default now()
);

create table trip_settings (
  id int primary key default 1 check (id = 1),
  period_start date,
  period_end date,
  dates_deadline date,
  house_deadline date,
  dates_locked boolean not null default false,
  houses_locked boolean not null default false,
  chosen_start date,
  chosen_end date,
  chosen_house uuid references houses on delete set null
);
insert into trip_settings (id) values (1);

create table availability (
  user_id uuid not null references profiles on delete cascade,
  day date not null,
  status text not null check (status in ('kan', 'helst', 'ikke')),
  primary key (user_id, day)
);

create table house_ratings (
  user_id uuid not null references profiles on delete cascade,
  house_id uuid not null references houses on delete cascade,
  stars int not null check (stars between 1 and 5),
  primary key (user_id, house_id)
);

create table criteria (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort int not null default 0
);

create table criteria_weights (
  user_id uuid not null references profiles on delete cascade,
  criterion_id uuid not null references criteria on delete cascade,
  weight int not null check (weight between 0 and 5),
  primary key (user_id, criterion_id)
);

create table house_criteria_scores (
  house_id uuid not null references houses on delete cascade,
  criterion_id uuid not null references criteria on delete cascade,
  score int not null check (score between 1 and 5),
  primary key (house_id, criterion_id)
);

create table comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles on delete cascade,
  house_id uuid references houses on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table budgets (
  user_id uuid primary key references profiles on delete cascade,
  max_per_person numeric not null check (max_per_person >= 0)
);

create table travel_plans (
  user_id uuid primary key references profiles on delete cascade,
  from_place text,
  arrival text,
  departure text,
  flight_info text,
  has_car boolean not null default false,
  free_seats int not null default 0,
  note text
);

create table rooms (
  id uuid primary key default gen_random_uuid(),
  house_id uuid not null references houses on delete cascade,
  name text not null,
  beds int not null default 2,
  occupant_ids uuid[] not null default '{}'
);

create table activities (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references profiles on delete cascade,
  title text not null,
  url text,
  note text,
  created_at timestamptz not null default now()
);

create table activity_votes (
  activity_id uuid not null references activities on delete cascade,
  user_id uuid not null references profiles on delete cascade,
  primary key (activity_id, user_id)
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references profiles on delete cascade,
  title text not null,
  assignee uuid references profiles on delete set null,
  due date,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

create table events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles on delete set null,
  text text not null,
  link text not null default '/',
  created_at timestamptz not null default now()
);

-- ---------- Hjelpefunksjoner ----------

create function is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from invites where email = lower(auth.jwt() ->> 'email'));
$$;

create function is_organizer() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from invites where email = lower(auth.jwt() ->> 'email') and is_organizer);
$$;

create function dates_open() returns boolean
language sql stable security definer set search_path = public as $$
  select not dates_locked from trip_settings where id = 1;
$$;

create function houses_open() returns boolean
language sql stable security definer set search_path = public as $$
  select not houses_locked from trip_settings where id = 1;
$$;

-- Anonymt budsjettspenn: viser bare laveste/høyeste, og først når minst 3 har svart.
create function budget_range() returns table (min_amount numeric, max_amount numeric, n int)
language sql stable security definer set search_path = public as $$
  select
    case when count(*) >= 3 then min(max_per_person) end,
    case when count(*) >= 3 then max(max_per_person) end,
    count(*)::int
  from budgets
  where is_member();
$$;

-- ---------- Tilgangsregler ----------

alter table invites enable row level security;
alter table profiles enable row level security;
alter table houses enable row level security;
alter table trip_settings enable row level security;
alter table availability enable row level security;
alter table house_ratings enable row level security;
alter table criteria enable row level security;
alter table criteria_weights enable row level security;
alter table house_criteria_scores enable row level security;
alter table comments enable row level security;
alter table budgets enable row level security;
alter table travel_plans enable row level security;
alter table rooms enable row level security;
alter table activities enable row level security;
alter table activity_votes enable row level security;
alter table tasks enable row level security;
alter table events enable row level security;

-- Invitasjoner: bare arrangør
create policy invites_all on invites for all to authenticated
  using (is_organizer()) with check (is_organizer());

-- Profiler: alle medlemmer leser, man skriver sin egen
create policy profiles_read on profiles for select to authenticated using (is_member());
create policy profiles_insert on profiles for insert to authenticated
  with check (is_member() and id = auth.uid() and email = lower(auth.jwt() ->> 'email'));
create policy profiles_update on profiles for update to authenticated
  using (is_member() and id = auth.uid())
  with check (id = auth.uid() and email = lower(auth.jwt() ->> 'email'));

-- Arrangør kan fjerne en deltager (alt personen har lagt inn slettes med profilen)
create policy profiles_delete on profiles for delete to authenticated using (is_organizer());

-- Innstillinger: alle leser, arrangør endrer
create policy settings_read on trip_settings for select to authenticated using (is_member());
create policy settings_update on trip_settings for update to authenticated
  using (is_organizer()) with check (is_organizer());

-- Datoer: alle leser, man skriver egne mens avstemningen er åpen
create policy availability_read on availability for select to authenticated using (is_member());
create policy availability_insert on availability for insert to authenticated
  with check (is_member() and user_id = auth.uid() and dates_open());
create policy availability_update on availability for update to authenticated
  using (is_member() and user_id = auth.uid() and dates_open()) with check (user_id = auth.uid());
create policy availability_delete on availability for delete to authenticated
  using (is_member() and user_id = auth.uid() and dates_open());

-- Hus: alle leser og foreslår; den som la inn huset eller arrangør endrer/sletter
create policy houses_read on houses for select to authenticated using (is_member());
create policy houses_insert on houses for insert to authenticated
  with check (is_member() and created_by = auth.uid());
create policy houses_update on houses for update to authenticated
  using (is_member() and (created_by = auth.uid() or is_organizer()));
create policy houses_delete on houses for delete to authenticated
  using (is_member() and (created_by = auth.uid() or is_organizer()));

-- Stjerner: alle leser, man skriver egne mens avstemningen er åpen
create policy ratings_read on house_ratings for select to authenticated using (is_member());
create policy ratings_insert on house_ratings for insert to authenticated
  with check (is_member() and user_id = auth.uid() and houses_open());
create policy ratings_update on house_ratings for update to authenticated
  using (is_member() and user_id = auth.uid() and houses_open()) with check (user_id = auth.uid());
create policy ratings_delete on house_ratings for delete to authenticated
  using (is_member() and user_id = auth.uid() and houses_open());

-- Kriterier: alle leser, arrangør endrer
create policy criteria_read on criteria for select to authenticated using (is_member());
create policy criteria_write on criteria for all to authenticated
  using (is_organizer()) with check (is_organizer());

-- Vekter: alle leser, man skriver egne
create policy weights_read on criteria_weights for select to authenticated using (is_member());
create policy weights_insert on criteria_weights for insert to authenticated
  with check (is_member() and user_id = auth.uid());
create policy weights_update on criteria_weights for update to authenticated
  using (is_member() and user_id = auth.uid()) with check (user_id = auth.uid());

-- Hvor godt et hus oppfyller et kriterium: felles vurdering, alle medlemmer kan justere
create policy scores_all on house_criteria_scores for all to authenticated
  using (is_member()) with check (is_member());

-- Kommentarer: alle leser, man skriver egne; egne kan slettes (arrangør kan slette alle)
create policy comments_read on comments for select to authenticated using (is_member());
create policy comments_insert on comments for insert to authenticated
  with check (is_member() and user_id = auth.uid());
create policy comments_delete on comments for delete to authenticated
  using (is_member() and (user_id = auth.uid() or is_organizer()));

-- Budsjett: helt privat – bare eieren leser og skriver (gruppen ser kun budget_range())
create policy budgets_own on budgets for all to authenticated
  using (is_member() and user_id = auth.uid())
  with check (is_member() and user_id = auth.uid());

-- Reiseplaner: alle leser, man skriver egen
create policy travel_read on travel_plans for select to authenticated using (is_member());
create policy travel_insert on travel_plans for insert to authenticated
  with check (is_member() and user_id = auth.uid());
create policy travel_update on travel_plans for update to authenticated
  using (is_member() and user_id = auth.uid()) with check (user_id = auth.uid());

-- Rom, aktiviteter, oppgaver: felles lister alle medlemmer kan redigere
create policy rooms_all on rooms for all to authenticated
  using (is_member()) with check (is_member());

create policy activities_read on activities for select to authenticated using (is_member());
create policy activities_insert on activities for insert to authenticated
  with check (is_member() and created_by = auth.uid());
create policy activities_delete on activities for delete to authenticated
  using (is_member() and (created_by = auth.uid() or is_organizer()));

create policy votes_read on activity_votes for select to authenticated using (is_member());
create policy votes_insert on activity_votes for insert to authenticated
  with check (is_member() and user_id = auth.uid());
create policy votes_delete on activity_votes for delete to authenticated
  using (is_member() and user_id = auth.uid());

create policy tasks_read on tasks for select to authenticated using (is_member());
create policy tasks_insert on tasks for insert to authenticated
  with check (is_member() and created_by = auth.uid());
create policy tasks_update on tasks for update to authenticated
  using (is_member()) with check (is_member());
create policy tasks_delete on tasks for delete to authenticated
  using (is_member() and (created_by = auth.uid() or is_organizer()));

-- Nyhetslogg: alle leser; rader lages kun av triggerne under
create policy events_read on events for select to authenticated using (is_member());

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- ---------- Nyhetslogg (triggere) ----------

create function log_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  house_name text;
begin
  if tg_table_name = 'houses' then
    insert into events (user_id, text, link)
      values (new.created_by, 'foreslo huset «' || new.name || '»', '/hus');
  elsif tg_table_name = 'comments' then
    if new.house_id is null then
      insert into events (user_id, text, link)
        values (new.user_id, 'skrev i diskusjonen', '/diskusjon');
    else
      select name into house_name from houses where id = new.house_id;
      insert into events (user_id, text, link)
        values (new.user_id, 'kommenterte huset «' || coalesce(house_name, '') || '»', '/hus');
    end if;
  elsif tg_table_name = 'activities' then
    insert into events (user_id, text, link)
      values (new.created_by, 'foreslo aktiviteten «' || new.title || '»', '/aktiviteter');
  elsif tg_table_name = 'tasks' then
    insert into events (user_id, text, link)
      values (new.created_by, 'la til oppgaven «' || new.title || '»', '/oppgaver');
  end if;
  return new;
end;
$$;

create trigger houses_event after insert on houses for each row execute function log_event();
create trigger comments_event after insert on comments for each row execute function log_event();
create trigger activities_event after insert on activities for each row execute function log_event();
create trigger tasks_event after insert on tasks for each row execute function log_event();

create function log_settings_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  house_name text;
begin
  if new.chosen_house is distinct from old.chosen_house and new.chosen_house is not null then
    select name into house_name from houses where id = new.chosen_house;
    insert into events (user_id, text, link)
      values (auth.uid(), 'markerte «' || coalesce(house_name, '') || '» som endelig valg av hus', '/hus');
  end if;
  if (new.chosen_start is distinct from old.chosen_start or new.chosen_end is distinct from old.chosen_end)
     and new.chosen_start is not null and new.chosen_end is not null then
    insert into events (user_id, text, link)
      values (auth.uid(), 'fastsatte reisedatoene: ' || to_char(new.chosen_start, 'DD.MM.YYYY') || ' – ' || to_char(new.chosen_end, 'DD.MM.YYYY'), '/datoer');
  end if;
  if new.dates_deadline is distinct from old.dates_deadline and new.dates_deadline is not null then
    insert into events (user_id, text, link)
      values (auth.uid(), 'satte frist for datoer: ' || to_char(new.dates_deadline, 'DD.MM.YYYY'), '/datoer');
  end if;
  if new.house_deadline is distinct from old.house_deadline and new.house_deadline is not null then
    insert into events (user_id, text, link)
      values (auth.uid(), 'satte frist for husavstemning: ' || to_char(new.house_deadline, 'DD.MM.YYYY'), '/hus');
  end if;
  return new;
end;
$$;

create trigger settings_event after update on trip_settings for each row execute function log_settings_event();

revoke execute on function log_event() from public, authenticated, anon;
revoke execute on function log_settings_event() from public, authenticated, anon;

-- ---------- Live oppdatering ----------

alter publication supabase_realtime add table
  profiles, houses, trip_settings, availability, house_ratings, criteria, criteria_weights,
  house_criteria_scores, comments, travel_plans, rooms, activities, activity_votes, tasks, events;

-- ---------- Standardkriterier ----------

insert into criteria (name, sort) values
  ('Kort vei til stranden', 1),
  ('Badebasseng', 2),
  ('Lav pris', 3),
  ('Nok soverom og plass', 4),
  ('Nær by og restauranter', 5),
  ('Utsikt og uteområde', 6),
  ('Klimaanlegg', 7),
  ('Kort reisevei fra flyplass', 8);
