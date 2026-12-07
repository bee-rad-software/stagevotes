import { NextResponse } from 'next/server';
import { normalizeSongText, parseBlockedSongs } from '@/lib/blockedSongs';
import { AuthError, getSupabaseAdmin, requireStageVotesAccount } from '@/lib/server/stageVotesAuth';
import { searchSingaVersions } from '@/lib/singaCatalog';

const limit = 25;

export async function GET(request: Request, { params }: { params: Promise<{ venueId: string }> }) {
  try {
    const { account, role } = await requireStageVotesAccount(request);
    if (!['owner', 'admin', 'host'].includes(role)) {
      throw new AuthError('Only venue hosts can search this catalog.', 403);
    }
    const { venueId } = await params;
    const db = getSupabaseAdmin();
    const venue = await db.from('venues').select('settings').eq('id', venueId)
      .eq('account_id', account.id).is('deleted_at', null).maybeSingle();
    if (venue.error) throw venue.error;
    if (!venue.data) throw new AuthError('Venue not found.', 404);

    const term = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 100);
    if (term.length < 2) return NextResponse.json({ songs: [] });
    let settings = venue.data.settings;
    if (!settings) {
      const fallback = await db.from('accounts').select('singa_enabled,karafun_channel').eq('id', account.id).single();
      if (fallback.error) throw fallback.error;
      settings = fallback.data;
    }

    const channel = typeof settings?.karafun_channel === 'string'
      ? settings.karafun_channel.trim().match(/^(?:https?:\/\/(?:www\.)?karafun\.com\/)?(\d+)\/?(?:\?.*)?$/i)?.[1]
      : undefined;
    let candidates: unknown[];
    if (settings?.singa_enabled === true) {
      candidates = await searchSingaVersions(term);
    } else if (channel) {
      const url = new URL(`https://www.karafun.com/${channel}/`);
      url.search = new URLSearchParams({ type: 'search', q: term, types: 'karaoke' }).toString();
      const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
      if (!response.ok) throw new Error('KaraFun catalog is unavailable.');
      const data = await response.json();
      candidates = Array.isArray(data) ? data : [];
    } else {
      // Search both columns independently so punctuation in the term cannot change the query structure.
      const pattern = '%' + term.replace(/[\\%_]/g, '\\$&') + '%';
      async function search(table: 'songs' | 'host_song_catalog') {
        const queries = (['title', 'artist'] as const).map(column => {
          const query = db.from(table).select('title,artist');
          if (table === 'host_song_catalog') query.eq('account_id', account.id);
          return query.ilike(column, pattern).order('title').order('artist').limit(limit);
        });
        const results = await Promise.all(queries);
        for (const result of results) if (result.error) throw result.error;
        // Give both title and artist matches a place in the result list.
        const [titles, artists] = results.map(result => result.data || []);
        return Array.from({ length: Math.max(titles.length, artists.length) },
          (_, i) => [titles[i], artists[i]]).flat();
      }
      candidates = await search('host_song_catalog');
      if (!candidates.length) {
        const configured = await db.from('host_song_catalog').select('title').eq('account_id', account.id).limit(1);
        if (configured.error) throw configured.error;
        if (!configured.data?.length) candidates = await search('songs');
      }
    }

    const complete = candidates.filter((item): item is { title: string; artist: string } => {
      const song = item as { title?: unknown; artist?: unknown } | undefined;
      return typeof song?.title === 'string' && typeof song.artist === 'string'
        && song.title.length <= 200 && song.artist.length <= 200
        && Boolean(normalizeSongText(song.title) && normalizeSongText(song.artist));
    });
    return NextResponse.json({ songs: parseBlockedSongs(complete).slice(0, limit) });
  } catch (error) {
    const status = error instanceof AuthError ? error.status : 502;
    return NextResponse.json({
      error: error instanceof AuthError ? error.message : 'Catalog search is unavailable. Try again or enter the song manually.',
    }, { status });
  }
}
