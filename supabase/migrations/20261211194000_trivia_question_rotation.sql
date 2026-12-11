begin;

create index if not exists music_trivia_venue_history
  on public.music_trivia_games (account_id, venue_id, created_at desc, id desc);

-- Guard the history read and insert against two hosts preparing games together.
-- A stale caller re-reads history and builds another packet before retrying.
create or replace function public.create_rotating_trivia_game(
  p_account_id uuid,
  p_venue_id uuid,
  p_include_unassigned boolean,
  p_expected_latest uuid,
  p_title text,
  p_state jsonb
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_latest uuid;
  v_id uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_account_id::text || ':' || coalesce(p_venue_id::text, ''), 0)
  );

  if p_venue_id is not null and not exists (
    select 1 from public.venues
    where id = p_venue_id and account_id = p_account_id and deleted_at is null
  ) then
    raise exception 'The trivia venue is unavailable';
  end if;

  select id into v_latest
    from public.music_trivia_games
    where account_id = p_account_id
      and (venue_id is not distinct from p_venue_id or (p_include_unassigned and venue_id is null))
    order by created_at desc, id desc
    limit 1;

  if v_latest is distinct from p_expected_latest then
    return null;
  end if;

  insert into public.music_trivia_games (account_id, venue_id, title, state, created_at)
    values (p_account_id, p_venue_id, p_title, p_state, pg_catalog.clock_timestamp())
    returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.create_rotating_trivia_game(uuid, uuid, boolean, uuid, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_rotating_trivia_game(uuid, uuid, boolean, uuid, text, jsonb)
  to service_role;

commit;
