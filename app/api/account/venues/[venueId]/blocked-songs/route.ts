import { NextResponse } from 'next/server';
import { parseBlockedSongs } from '@/lib/blockedSongs';
import { AuthError, getSupabaseAdmin, requireStageVotesAccount } from '@/lib/server/stageVotesAuth';

type Context = { params: Promise<{ venueId: string }> };

async function handle(request: Request, { params }: Context) {
  try {
    const { account, role } = await requireStageVotesAccount(request);
    if (!['owner', 'admin', 'host'].includes(role)) {
      throw new AuthError('Only venue hosts can manage blocked songs.', 403);
    }
    const { venueId } = await params;
    const venues = getSupabaseAdmin().from('venues');
    let query;
    if (request.method === 'PUT') {
      try {
        query = venues.update({ blocked_songs: parseBlockedSongs(await request.json()) }).select('blocked_songs');
      } catch (error) {
        return NextResponse.json({ error: (error as Error).message }, { status: 400 });
      }
    } else {
      query = venues.select('blocked_songs');
    }
    const { data, error } = await query.eq('id', venueId).eq('account_id', account.id).is('deleted_at', null).maybeSingle();
    if (error) throw new Error('Could not load or save blocked songs. Please try again.');
    if (!data) throw new AuthError('Venue not found.', 404);
    return NextResponse.json({ songs: data.blocked_songs }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not manage blocked songs.' },
      { status: error instanceof AuthError ? error.status : 500 },
    );
  }
}

export const GET = handle;
export const PUT = handle;
