import { NextResponse } from 'next/server';
import { AuthError, getSupabaseAdmin } from '@/lib/server/stageVotesAuth';
import { triviaAccount } from '@/lib/server/triviaAuth';
import { triviaClipKeys, triviaClipType, TRIVIA_CLIP_MAX_BYTES } from '@/lib/triviaClipStorage';
import type { GameState } from '@/lib/musicTrivia';

type Context = { params: Promise<{ gameId: string }> };
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function handle(request: Request, { params }: Context) {
  try {
    const account = await triviaAccount(request);
    const { gameId } = await params;
    if (!uuid.test(gameId)) return json({ error: 'Trivia game not found.' }, 404);
    const db = getSupabaseAdmin();
    const game = await db.from('music_trivia_games').select('venue_id,state').eq('id', gameId).eq('account_id', account.id).maybeSingle();
    if (game.error) throw game.error;
    if (!game.data) return json({ error: 'Trivia game not found.' }, 404);
    const venueResponse = await db.from('venues').select('id,name').eq('account_id', account.id).is('deleted_at', null)
      .order('name');
    if (venueResponse.error) throw venueResponse.error;
    const venues = venueResponse.data ?? [];
    const state = game.data.state as GameState;
    if (state.deleted) return json({ error: 'This trivia game was deleted.' }, 410);
    const venueLocked = state.rotationVenueLocked === true;
    let venueId: string | null = game.data.venue_id;
    if (!venueLocked && !venueId && venues.length === 1) venueId = venues[0].id;
    if (request.method === 'PATCH') {
      if (venueLocked) return json({ error: 'Create a new game to choose a different venue.' }, 409);
      const selected = (await request.json())?.venueId;
      if (typeof selected !== 'string' || !venues.some(v => v.id === selected)) return json({ error: 'Choose a venue from this account.' }, 400);
      const update = db.from('music_trivia_games').update({ venue_id: selected }).eq('id', gameId).eq('account_id', account.id);
      const result = await update.select('venue_id').maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) return json({ error: 'The venue changed. Refresh the audio setup.' }, 409);
      venueId = result.data.venue_id;
    }
    if (!venues.some(v => v.id === venueId)) venueId = null;
    const keys = triviaClipKeys(state);
    const bucket = db.storage.from('venue-trivia-audio');

    if (request.method === 'POST') {
      const form = await request.formData();
      if (!venueId || form.get('venueId') !== venueId) return json({ error: 'Choose the venue again before saving.' }, 409);
      const cue = form.get('cue');
      const key = typeof cue === 'string' ? keys.get(cue) : undefined;
      const file = form.get('file');
      if (!key || !(file instanceof File)) return json({ error: 'Choose an audio file for this question.' }, 400);
      if (!file.size || file.size > TRIVIA_CLIP_MAX_BYTES) return json({ error: 'Use a clip under 4 MB, or play the larger file locally.' }, 400);
      const contentType = triviaClipType(file.name);
      if (!contentType) return json({ error: 'Use a supported audio format such as MP3 or WAV.' }, 400);
      const path = `${account.id}/${venueId}/${key}`;
      const upload = await bucket.upload(path, file, { contentType, upsert: true, cacheControl: '0' });
      if (upload.error) throw upload.error;
      const signed = await bucket.createSignedUrl(path, 21600);
      if (signed.error) throw signed.error;
      return json({ url: signed.data.signedUrl });
    }

    const clips: Record<string, string> = {};
    if (venueId && keys.size) {
      const prefix = `${account.id}/${venueId}`;
      const names = [...new Set(keys.values())];
      const found = await Promise.all(names.map(name => bucket.list(prefix, { search: name, limit: 1 })));
      if (found.some(result => result.error)) throw new Error('Could not list the saved clips.');
      const paths = names.filter((name, i) => found[i].data?.some(item => item.name === name))
        .map(name => `${prefix}/${name}`);
      const signed = paths.length ? await bucket.createSignedUrls(paths, 21600) : { data: [], error: null };
      if (signed.error) throw signed.error;
      const urls = new Map((signed.data ?? []).filter(item => item.path && item.signedUrl).map(item => [item.path, item.signedUrl]));
      for (const [cue, key] of keys) {
        const url = urls.get(`${prefix}/${key}`);
        if (url) clips[cue] = url;
      }
    }
    return json({ venues, venueId, venueLocked, clips });
  } catch (error) {
    return json({ error: error instanceof AuthError ? error.message : 'Venue audio is unavailable. You can still play local files.' },
      error instanceof AuthError ? error.status : 500);
  }
}

export const GET = handle;
export const PATCH = handle;
export const POST = handle;
