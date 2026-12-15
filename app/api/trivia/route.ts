import { NextResponse } from 'next/server';
import { initialTrivia, type GameState } from '@/lib/musicTrivia';
import { TRIVIA_FINAL_BANKS, TRIVIA_FINAL_RESERVE } from '@/lib/triviaFinalBank';
import { rotateTrivia } from '@/lib/triviaRotation';
import { TRIVIA_ROTATION_BANKS } from '@/lib/triviaRotationBank';
import { isTriviaPackId } from '@/lib/triviaGameChoices';
import { AuthError, getSupabaseAdmin } from '@/lib/server/stageVotesAuth';

import { triviaAccount } from '@/lib/server/triviaAuth';

function activeVenues(accountId: string) {
  return getSupabaseAdmin().from('venues').select('id,name')
    .eq('account_id', accountId).is('deleted_at', null).order('name');
}

export async function GET(request: Request) {
  try {
    const account = await triviaAccount(request);
    const [games, venues] = await Promise.all([
      getSupabaseAdmin().from('music_trivia_games').select('id,title,venue_id,created_at,revision,phase:state->>phase,teams:state->teams')
        .eq('account_id', account.id).is('state->>deleted', null).order('created_at', { ascending: false }).limit(30),
      activeVenues(account.id),
    ]);
    if (games.error) throw games.error;
    if (venues.error) throw venues.error;
    const history = games.data.map(({ teams, ...game }) => ({
      ...game, teamCount: Array.isArray(teams) ? teams.length : 0,
    }));
    return NextResponse.json({ games: history, venues: venues.data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof AuthError ? error.message : 'Trivia games are unavailable.' },
      { status: error instanceof AuthError ? error.status : 500 });
  }
}

export async function POST(request: Request) {
  try {
    const account = await triviaAccount(request);
    const { title, pack = 'music-mix', venueId: selectedVenue } = await request.json();
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
      return NextResponse.json({ error: 'Enter a game name of up to 100 characters.' }, { status: 400 });
    }
    if (!isTriviaPackId(pack)) {
      return NextResponse.json({ error: 'Choose a trivia game from the list.' }, { status: 400 });
    }
    const { data: venues, error: venueError } = await activeVenues(account.id);
    if (venueError) throw venueError;
    const venueId = selectedVenue ?? (venues.length === 1 ? venues[0].id : null);
    if ((venues.length > 0 && !venues.some(venue => venue.id === venueId)) || (venues.length === 0 && venueId !== null)) {
      return NextResponse.json({ error: 'Choose a venue from this account.' }, { status: 400 });
    }

    const db = getSupabaseAdmin();
    const includeUnassigned = venues.length === 1;
    for (let attempt = 0; attempt < 4; attempt++) {
      const query = db.from('music_trivia_games').select('id,rounds:state->rounds')
        .eq('account_id', account.id).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(100);
      const { data: history, error: historyError } = await (venueId === null
        ? query.is('venue_id', null)
        : includeUnassigned ? query.or(`venue_id.eq.${venueId},venue_id.is.null`) : query.eq('venue_id', venueId));
      if (historyError) throw historyError;

      const packets = history.flatMap(game => Array.isArray(game.rounds) ? [game.rounds as GameState['rounds']] : []);
      const state = rotateTrivia({ ...initialTrivia(pack), packId: pack }, { ...TRIVIA_ROTATION_BANKS[pack], final: [...TRIVIA_FINAL_BANKS[pack], ...TRIVIA_FINAL_RESERVE] }, packets);
      const { data: id, error } = await db.rpc('create_rotating_trivia_game', {
        p_account_id: account.id,
        p_venue_id: venueId,
        p_include_unassigned: includeUnassigned,
        p_expected_latest: history[0]?.id ?? null,
        p_title: title.trim(),
        p_state: state,
      });
      if (error) throw error;
      if (id) return NextResponse.json({ id });
    }
    return NextResponse.json({ error: 'Another host is creating trivia games. Please try again.' }, { status: 409 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof AuthError ? error.message : 'Could not create the trivia game.' },
      { status: error instanceof AuthError ? error.status : 500 });
  }
}
