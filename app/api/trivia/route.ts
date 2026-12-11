import { NextResponse } from 'next/server';
import { initialTrivia } from '@/lib/musicTrivia';
import { isTriviaPackId } from '@/lib/triviaGameChoices';
import { AuthError, getSupabaseAdmin } from '@/lib/server/stageVotesAuth';

import { triviaAccount } from '@/lib/server/triviaAuth';

export async function GET(request: Request) {
  try {
    const account = await triviaAccount(request);
    const { data, error } = await getSupabaseAdmin().from('music_trivia_games').select('id,title')
      .eq('account_id', account.id).order('created_at', { ascending: false }).limit(30);
    if (error) throw error;
    return NextResponse.json({ games: data });
  } catch (error) {
    return NextResponse.json({ error: error instanceof AuthError ? error.message : 'Trivia games are unavailable.' },
      { status: error instanceof AuthError ? error.status : 500 });
  }
}

export async function POST(request: Request) {
  try {
    const account = await triviaAccount(request);
    const { title, pack = 'music-mix' } = await request.json();
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 100) {
      return NextResponse.json({ error: 'Enter a game name of up to 100 characters.' }, { status: 400 });
    }
    if (!isTriviaPackId(pack)) {
      return NextResponse.json({ error: 'Choose a trivia game from the list.' }, { status: 400 });
    }
    const { data, error } = await getSupabaseAdmin().from('music_trivia_games')
      .insert({ account_id: account.id, title: title.trim(), state: initialTrivia(pack) }).select('id').single();
    if (error) throw error;
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: error instanceof AuthError ? error.message : 'Could not create the trivia game.' },
      { status: error instanceof AuthError ? error.status : 500 });
  }
}
