# Pub on the Bricks music trivia rehearsal

Create a game named **Rehearsal — Music Trivia** from the host sidebar. Make a separate game for the actual event so rehearsal teams and scores do not appear on Tuesday.

1. Open **TV display** and put that tab on the venue screen. Use its QR code to join from two actual phones; each phone represents one team.
2. Run all four short rounds and the tiebreaker. Check that the TV and phones follow the current question, and that a phone can refresh and recover its team.
3. Submit from both phones. Change one submitted answer and submit again. Lock the round, verify submissions close, and check that the host can correct a typed answer before the reveal.
4. Reveal answers, then standings. Check the total and try a tie with two different year estimates. The tiebreaker only changes the order of teams with equal points.
5. From the host screen, open **Print backup packet**. Print one answer sheet per table and keep the host copy. Open Audio setup on the host screen and assign a local file to each Name That Tune cue. Play and stop a clip through the venue speakers and confirm that advancing stops the previous clip. Keep the host tab open and use a separate player as backup.

Allow roughly 10–15 minutes per round plus a short break. The five clip questions award one point for the title and one for the artist. The other rounds award one point per question. Remind teams to tap **Submit answer sheet** before you lock each round, and wait for the host submission count before revealing.

Use the paper packet if the TV and both phones cannot reliably finish the rehearsal. For paper, collect each sheet before reading its answers; keep team totals on the host copy or a separate sheet.

## Turn on trivia access

Apply both trivia migrations, beginning with `20261210180000_music_trivia.sql`. Music Trivia is separate from the base StageVotes subscription. Players and the TV do not need accounts.

For the Pub rehearsal and launch, a StageVotes operator can grant complimentary access in Supabase. Replace the placeholder with the exact **StageVotes host account UUID**, not a venue or user ID. This example expires Wednesday morning, December 16 at 6:00 a.m. Central.

```sql
insert into public.music_trivia_access (account_id, complimentary_until)
values ('REPLACE_WITH_STAGEVOTES_ACCOUNT_UUID', '2026-12-16T12:00:00Z')
on conflict (account_id) do update
set complimentary_until = excluded.complimentary_until;
```

For paid access, create a separate recurring Music Trivia price in Stripe that matches the base plan's billing interval. Set its price ID in Vercel's `STRIPE_MUSIC_TRIVIA_PRICE_IDS` (comma-separated for multiple prices) and deploy before adding the item. After agreeing the price and proration with a customer, add the price as an item on the customer's **existing** StageVotes subscription and leave the base item in place. Stripe's existing subscription webhook enables access after sync and removes paid access when the item or eligible subscription is gone. Remove only the trivia item when the customer cancels trivia. Checkout and cancellation of the add-on are managed by StageVotes staff for this version.

### Save audio for future games

In **Audio setup**, choose the venue, select an audio file for a cue, and click **Save to venue**. Upload clips up to 4 MB in a supported format such as MP3. Future games at the same venue load saved audio for matching song and artist answers, including on another host computer. Accounts with one venue use it automatically. Local files remain available for one-time playback or clips too large to save. For deployment, apply `20261211180000_venue_trivia_clips.sql` first.
