begin;
create table public.music_trivia_access (
  account_id uuid primary key references public.accounts(id) on delete cascade,
  paid_subscription_id text,
  complimentary_until timestamptz
);
alter table public.music_trivia_access enable row level security;
revoke all on public.music_trivia_access from public, anon, authenticated;
grant select, insert, update on public.music_trivia_access to service_role;
commit;
