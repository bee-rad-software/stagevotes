begin;
create table public.music_trivia_games (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  state jsonb not null,
  revision integer not null default 0,
  created_at timestamptz not null default now()
);
create index music_trivia_account_recent on public.music_trivia_games(account_id, created_at desc);
alter table public.music_trivia_games enable row level security;
revoke all on public.music_trivia_games from public, anon, authenticated;
grant select, insert, update on public.music_trivia_games to service_role;
commit;
