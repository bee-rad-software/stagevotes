begin;

alter table public.events add column if not exists blocked_songs jsonb not null default '[]'::jsonb;

create or replace function public.normalize_blocked_song_text(value text)
returns text language sql immutable set search_path = '' as $$
  select lower(btrim(regexp_replace(coalesce(value, ''), '[[:space:]]+', ' ', 'g')));
$$;

create or replace function public.validate_show_blocked_songs()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new.blocked_songs is not distinct from old.blocked_songs then return new; end if;
  elsif new.blocked_songs = '[]'::jsonb then
    return new;
  end if;

  if current_user not in ('postgres', 'supabase_admin', 'service_role') and not exists (
    select 1 from public.account_users au
    where au.account_id = new.account_id and au.user_id = auth.uid()
      and au.role in ('owner', 'admin', 'host')
      and (tg_op = 'INSERT' or au.account_id = old.account_id)
  ) then
    raise exception 'Only the host can change blocked songs.' using errcode = '42501';
  end if;

  if jsonb_typeof(new.blocked_songs) is distinct from 'array' then
    raise exception 'Blocked songs must be a list.';
  end if;
  if jsonb_array_length(new.blocked_songs) > 100 or exists (
    select 1 from jsonb_array_elements(new.blocked_songs) as entries(song)
    where jsonb_typeof(song->'title') is distinct from 'string'
       or jsonb_typeof(song->'artist') is distinct from 'string'
       or char_length(song->>'title') > 200
       or char_length(song->>'artist') > 200
       or public.normalize_blocked_song_text(song->>'title') = ''
       or public.normalize_blocked_song_text(song->>'artist') = ''
  ) then
    raise exception 'Enter a title and artist for each blocked song (up to 100 songs).';
  end if;

  return new;
end;
$$;

create trigger validate_show_blocked_songs before insert or update of blocked_songs on public.events
for each row execute function public.validate_show_blocked_songs();

create or replace function public.enforce_show_blocked_songs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if (new.event_id, new.song_title, new.artist) is not distinct from (old.event_id, old.song_title, old.artist) then
      return new;
    end if;
  end if;

  if exists (
    select 1 from public.events e
    cross join lateral jsonb_array_elements(e.blocked_songs) entries(song)
    where e.id = new.event_id
      and public.normalize_blocked_song_text(song->>'title') = public.normalize_blocked_song_text(new.song_title)
      and public.normalize_blocked_song_text(song->>'artist') = public.normalize_blocked_song_text(new.artist)
  ) then
    raise exception 'The host has blocked this song for tonight. Please choose another song.' using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke execute on function public.enforce_show_blocked_songs() from public, anon, authenticated;
create trigger enforce_show_blocked_songs before insert or update of event_id, song_title, artist on public.performances
for each row execute function public.enforce_show_blocked_songs();

commit;
