begin;

alter table public.venues add column if not exists blocked_songs jsonb not null default '[]'::jsonb;

-- The venue list is edited through the authenticated host API. The show copy
-- remains readable by signup clients and keeps their existing realtime updates.
create or replace function public.guard_venue_blocked_songs()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') then return new; end if;
  if tg_op = 'UPDATE' then
    if new.blocked_songs is not distinct from old.blocked_songs then return new; end if;
  elsif new.blocked_songs = '[]'::jsonb then
    return new;
  end if;
  raise exception 'Use venue settings to change blocked songs.' using errcode = '42501';
end;
$$;

create trigger guard_venue_blocked_songs before insert or update of blocked_songs on public.venues
for each row execute function public.guard_venue_blocked_songs();

create or replace function public.validate_show_blocked_songs()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') then return new; end if;
  if tg_op = 'UPDATE' then
    if new.blocked_songs is not distinct from old.blocked_songs then return new; end if;
  elsif new.blocked_songs = '[]'::jsonb then
    return new;
  end if;
  raise exception 'Use venue settings to change blocked songs.' using errcode = '42501';
end;
$$;

-- Combine distinct existing rules only within the same venue and account.
with previous_rules as (
  select distinct on (e.venue_id, e.account_id, normalized.title, normalized.artist)
    e.venue_id, e.account_id, normalized.title, normalized.artist, entry.song
  from public.events e
  cross join lateral jsonb_array_elements(e.blocked_songs) entry(song)
  cross join lateral (
    select public.normalize_blocked_song_text(entry.song->>'title') as title,
           public.normalize_blocked_song_text(entry.song->>'artist') as artist
  ) normalized
  where e.venue_id is not null
  order by e.venue_id, e.account_id, normalized.title, normalized.artist, e.created_at desc, e.id
), venue_rules as (
  select venue_id, account_id, jsonb_agg(song order by title, artist) as songs
  from previous_rules group by venue_id, account_id
)
update public.venues v set blocked_songs = r.songs
from venue_rules r where v.id = r.venue_id and v.account_id = r.account_id and v.deleted_at is null;

create or replace function public.load_show_venue_blocked_songs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.venue_id is null then
    if tg_op = 'UPDATE' then
      if old.venue_id is not null then new.blocked_songs := '[]'::jsonb; end if;
    end if;
    return new;
  end if;
  select v.blocked_songs into new.blocked_songs from public.venues v
  where v.id = new.venue_id and v.account_id = new.account_id
  for share;
  new.blocked_songs := coalesce(new.blocked_songs, '[]'::jsonb);
  return new;
end;
$$;

-- Check client writes first; load the trusted venue list last.
create trigger zz_load_show_venue_blocked_songs
before insert or update of venue_id, account_id, is_show_ended, is_archived on public.events
for each row execute function public.load_show_venue_blocked_songs();

create or replace function public.sync_venue_blocked_songs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.events e set blocked_songs = new.blocked_songs
  where e.venue_id = new.id and e.account_id = new.account_id
    and e.is_show_ended is not true and e.is_archived is not true
    and e.blocked_songs is distinct from new.blocked_songs;
  return new;
end;
$$;

create trigger sync_venue_blocked_songs after update of blocked_songs on public.venues
for each row when (old.blocked_songs is distinct from new.blocked_songs)
execute function public.sync_venue_blocked_songs();

revoke execute on function public.load_show_venue_blocked_songs(), public.sync_venue_blocked_songs()
from public, anon, authenticated;

update public.events e set blocked_songs = v.blocked_songs
from public.venues v
where e.venue_id = v.id and e.account_id = v.account_id and v.deleted_at is null
  and e.is_show_ended is not true and e.is_archived is not true
  and e.blocked_songs is distinct from v.blocked_songs;

commit;
