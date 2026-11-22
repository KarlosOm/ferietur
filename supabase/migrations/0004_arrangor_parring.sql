-- Arrangøren kan koble deltagere sammen som par/følge (om de glemte å velge det selv).
-- Kjør én gang i Supabase → SQL Editor (etter 0001–0003).

create or replace function set_party(p_user uuid, p_party uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_host uuid;
begin
  if not is_organizer() then
    raise exception 'Bare arrangøren kan koble deltagere sammen';
  end if;

  if p_party is null then
    update profiles set party_of = null where id = p_user;
    return;
  end if;

  if p_party = p_user then
    raise exception 'En deltager kan ikke kobles med seg selv';
  end if;

  -- Følget samles rundt den den andre allerede reiser med, ellers rundt den andre selv.
  select coalesce(party_of, id) into v_host from profiles where id = p_party;
  if v_host is null then
    raise exception 'Fant ikke deltageren';
  end if;
  if v_host = p_user then
    return; -- allerede sammen
  end if;

  -- Personen og alle som reiser med vedkommende flyttes inn i følget.
  update profiles set party_of = v_host where id = p_user or party_of = p_user;
end;
$$;

revoke all on function set_party(uuid, uuid) from public;
grant execute on function set_party(uuid, uuid) to authenticated;
