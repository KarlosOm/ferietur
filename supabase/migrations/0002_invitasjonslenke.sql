-- Invitasjonslenke: en hemmelig kode arrangøren kan dele (f.eks. i Messenger).
-- Den som åpner lenken og logger inn med e-postlenke, legges automatisk til som deltager.
-- Kjør denne én gang i Supabase → SQL Editor (etter 0001_init.sql).

create table invite_link (
  id int primary key default 1 check (id = 1),
  code text not null check (length(code) >= 16),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table invite_link enable row level security;

-- Bare arrangør kan se, lage, bytte og slå av koden
create policy invite_link_all on invite_link for all to authenticated
  using (is_organizer()) with check (is_organizer());

revoke all on invite_link from anon;
grant select, insert, update, delete on invite_link to authenticated;

-- Kalles av en innlogget bruker som har åpnet invitasjonslenken.
-- E-postadressen hentes fra innloggingen (bekreftet via e-postlenken), ikke fra brukeren selv.
create function join_with_code(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  v_email text := lower(auth.jwt() ->> 'email');
begin
  if v_email is null or v_email = '' or p_code is null then
    return false;
  end if;
  if not exists (select 1 from invite_link where id = 1 and enabled and code = p_code) then
    return false;
  end if;
  insert into invites (email) values (v_email) on conflict (email) do nothing;
  return true;
end;
$$;

revoke execute on function join_with_code(text) from public, anon;
grant execute on function join_with_code(text) to authenticated;
