begin;
alter table public.music_trivia_games add column if not exists venue_id uuid references public.venues(id) on delete set null;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('venue-trivia-audio', 'venue-trivia-audio', false, 4194304,
  array['audio/mpeg','audio/mp4','audio/wav','audio/aac','audio/ogg','audio/flac','audio/webm','audio/aiff'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy venue_trivia_audio_server_only on storage.objects as restrictive for all to anon, authenticated
using (bucket_id <> 'venue-trivia-audio') with check (bucket_id <> 'venue-trivia-audio');
commit;
