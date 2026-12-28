# Automatic host welcomes

Reuses the existing Resend account, verified sender and Supabase signup outbox. New host owners receive a plain-text founder welcome from the configured StageVotes sender; replies go to brad@stagevotes.com. The existing internal registration email remains unchanged. Singer signups and repeat owner email addresses do not get a welcome. No trial activation is implied.

## Production cutover (do in this order)

1. Deploy this change while HOST_WELCOME_ENABLED is unset (disabled). Ensure the original signup notification and existing server-side RESEND_API_KEY, SIGNUP_NOTIFICATION_FROM, SIGNUP_NOTIFICATION_WEBHOOK_SECRET and CRON_SECRET work. No new email provider or secrets are needed.
2. Check that the existing ChatGPT mailbox monitor has no pending sends; reconcile any unresolved signups against Outlook Sent Items, then pause that automation. Record the time.
3. Apply `supabase/migrations/20261228183000_host_welcome_emails.sql` in Supabase SQL Editor (after the original host_signup_notifications migration). It suppresses every existing owner at cutover, with the original December 18 20:57 UTC cutoff as an additional guard. Do not run a historical backfill. If any registrations occurred between pausing and applying the migration, check whether they were welcomed and handle only confirmed missed welcomes manually.
4. Create a second Supabase Database Webhook for public.host_welcome_emails, event INSERT, POST to https://app.stagevotes.com/api/notifications/host-welcome. Reuse the existing signup webhook secret as the Authorization: Bearer header; set Content-Type: application/json and 15000 ms timeout. Never paste the secret into chat or commit it. Do not alter the existing notification webhook.
5. Set HOST_WELCOME_ENABLED=true in the StageVotes app Vercel Production environment (not Preview), then redeploy. Queued signups from after the migration remain pending and can be drained via authenticated GET or the daily cron. Keep the old mailbox monitor paused.
6. Create a fresh host using an email you control, not an existing account, test domain, or @stagevotes.com address. Confirm exactly one internal notification and one customer welcome; reply to confirm Brad receives it. Replay the webhook against that row (authenticated) and confirm no second welcome. Check Resend logs and the database. A provider ID records acceptance, not guaranteed inbox delivery. Resend-sent messages are not necessarily present in Outlook Sent Items.

## Reliability

The new table is a separate durable outbox; its unique normalized email survives account deletion. Supabase inserts it in the host creation transaction, so the network send is asynchronous. Claims use a lease and lock token; the provider receives a stable UUID-based idempotency key. A definitive rejection with no earlier ambiguous attempt is retryable after 15 minutes; ambiguous sends are retried only within a conservative 23-hour provider deduplication window. The daily Vercel catch-up at 14:15 UTC drains four rows per run; a trusted authenticated GET can drain sooner, or increase the cadence on a plan that supports it. The daily fallback can miss the safe retry window for an ambiguous request: such rows intentionally need manual review rather than risk a duplicate. Inspect Resend provider logs before reconciling or resetting an expired attempt; do not reset without proof of non-acceptance. Keep the sender and content stable during pending retries.

```sql
select id, account_id, created_at, sent_at, provider_id, attempts, last_error,
  case when suppressed then 'suppressed'
       when sent_at is not null then 'accepted'
       when first_attempt_at <= now() - interval '23 hours' then 'manual review'
       else 'pending' end as state
from public.host_welcome_emails
order by created_at desc limit 30;
```

To stop new sends: disable HOST_WELCOME_ENABLED in Production and redeploy. Do not resume the old mailbox monitor for registrations processed by Resend without first reconciling the new outbox.
