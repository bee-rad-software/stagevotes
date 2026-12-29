begin;

-- Keep one durable welcome record per normalized owner email, even if an account is deleted.
create table if not exists public.host_welcome_emails (
  id uuid primary key default gen_random_uuid(),
  owner_email text not null unique check (owner_email = lower(btrim(owner_email))),
  account_id uuid,
  created_at timestamptz not null default now(),
  suppressed boolean not null default false,
  sent_at timestamptz,
  provider_id text,
  attempts integer not null default 0,
  attempts_since_safe integer not null default 0,
  first_attempt_at timestamptz,
  next_attempt_at timestamptz not null default now(),
  lock_token uuid,
  locked_until timestamptz,
  last_error text
);
alter table public.host_welcome_emails enable row level security;
revoke all on public.host_welcome_emails from public, anon, authenticated;
grant all on public.host_welcome_emails to service_role;
create index if not exists host_welcome_pending_idx on public.host_welcome_emails(next_attempt_at, created_at)
  where not suppressed and sent_at is null;

-- Serialize against signup outbox inserts during cutover. Suppress all existing owners,
-- including accounts welcomed manually or by the previous mailbox monitor.
lock table public.host_signup_notifications in share row exclusive mode;
insert into public.host_welcome_emails(owner_email, suppressed)
select lower(btrim(u.email)), true
from public.account_users au join auth.users u on u.id = au.user_id
where au.role = 'owner' and nullif(btrim(u.email), '') is not null
union
select lower(btrim(n.payload->>'email')), true
from public.host_signup_notifications n
where nullif(btrim(n.payload->>'email'), '') is not null
on conflict (owner_email) do nothing;

create or replace function public.queue_host_welcome_email()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare email text := lower(btrim(new.payload->>'email'));
begin
  if not new.suppressed and new.created_at > '2026-12-18 20:57:00+00'::timestamptz
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    and email not like '%@stagevotes.com'
    and email !~ '[.](test|invalid|example|localhost)$' then
    insert into public.host_welcome_emails(owner_email, account_id)
    values (email, new.account_id)
    on conflict (owner_email) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function public.queue_host_welcome_email() from public, anon, authenticated;
drop trigger if exists queue_host_welcome_email on public.host_signup_notifications;
create trigger queue_host_welcome_email after insert on public.host_signup_notifications
for each row execute function public.queue_host_welcome_email();

-- A 23-hour retry window is deliberately shorter than Resend's 24-hour idempotency window.
-- Expired ambiguous attempts are held for human reconciliation, never sent again automatically.
create or replace function public.claim_host_welcome_email(p_id uuid default null)
returns setof public.host_welcome_emails
language sql security definer set search_path = public, pg_temp as $$
  update public.host_welcome_emails w
  set lock_token = gen_random_uuid(), locked_until = now() + interval '10 minutes',
      attempts = attempts + 1, attempts_since_safe = attempts_since_safe + 1,
      first_attempt_at = coalesce(first_attempt_at, now())
  where w.id = (
    select candidate.id from public.host_welcome_emails candidate
    where not candidate.suppressed and candidate.sent_at is null
      and candidate.next_attempt_at <= now()
      and (candidate.first_attempt_at is null or candidate.first_attempt_at > now() - interval '23 hours')
      and (candidate.locked_until is null or candidate.locked_until < now())
      and (p_id is null or candidate.id = p_id)
    order by candidate.created_at limit 1 for update skip locked
  ) returning w.*;
$$;
revoke all on function public.claim_host_welcome_email(uuid) from public, anon, authenticated;
grant execute on function public.claim_host_welcome_email(uuid) to service_role;
commit;
