import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { applyTriviaAction, initialTrivia, triviaHostView, triviaView, type GameState } from '@/lib/musicTrivia';
import { TRIVIA_GAME_CHOICES } from '@/lib/triviaGameChoices';
import { TRIVIA_ROTATION_BANKS } from '@/lib/triviaRotationBank';
import { AuthError, getSupabaseAdmin } from '@/lib/server/stageVotesAuth';
import { triviaAccount } from '@/lib/server/triviaAuth';

type Context = { params: Promise<{ gameId: string }> };
const json = (value: unknown, status = 200) => NextResponse.json(value, { status, headers: { 'Cache-Control': 'no-store' } });

// Older games stored the packet without its category. Each theme has its own tiebreakers.
const legacyTiebreakers = new Map(TRIVIA_GAME_CHOICES.flatMap(({ id }) =>
  [...initialTrivia(id).rounds.at(-1)!.questions, ...TRIVIA_ROTATION_BANKS[id].tiebreakers]
    .map(question => [question.prompt, id] as const),
));

async function handle(request: Request, { params }: Context) {
  try {
    const { gameId } = await params;
    if (!/^[0-9a-f-]{36}$/i.test(gameId)) return json({ error: 'Trivia game not found.' }, 404);
    const host = new URL(request.url).searchParams.get('host') === '1';
    const secret = request.headers.get('x-trivia-team') || '';
    const account = host ? await triviaAccount(request) : null;
    const db = getSupabaseAdmin();
    const read = () => {
      const query = db.from('music_trivia_games').select('title,state,revision').eq('id', gameId);
      return (account ? query.eq('account_id', account.id) : query).maybeSingle();
    };
    const action = request.method === 'POST' ? await request.json() : null;
    if (request.method === 'POST' && (!action || typeof action !== 'object' || Array.isArray(action))) {
      return json({ error: 'Invalid trivia action.' }, 400);
    }
    for (let attempt = 0; attempt < 12; attempt++) {
      const { data, error } = await read();
      if (error) throw error;
      if (!data) return json({ error: 'Trivia game not found.' }, 404);
      const state = data.state as GameState;
      if (state.deleted) return json({ error: 'This trivia game was deleted.' }, 410);
      const view = (next: GameState, token: string, revision: number) => ({
        title: data.title, revision,
        packId: next.packId ?? legacyTiebreakers.get(next.rounds.at(-1)?.questions[0]?.prompt ?? ''),
        ...(host ? triviaHostView(next) : triviaView(next, token)),
      });
      if (!action) return json(view(state, secret, data.revision));
      // Other teams can submit without invalidating a host action; changes to
      // the phase or question do invalidate an action from a stale host tab.
      const management = host && (action.type === 'restart' || action.type === 'delete');
      if (management && action.revision !== data.revision) {
        return json({ error: 'The game changed. Review the updated history and try again.' }, 409);
      }
      if (host && !management && ((action.run ?? 0) !== (state.run ?? 0) || action.phase !== state.phase || action.round !== state.round || action.question !== state.question ||
          (action.type === 'answer-page' && action.answerPage !== (state.answerPage ?? 0)))) {
        return json({ error: 'The game changed. Check the latest round and try again.' }, 409);
      }
      let mutation;
      try { mutation = applyTriviaAction(state, action, host, secret, randomUUID); }
      catch (error) { return json({ error: (error as Error).message }, 400); }
      const update = db.from('music_trivia_games').update({ state: mutation.next, revision: data.revision + 1 })
        .eq('id', gameId).eq('revision', data.revision);
      const saved = await (account ? update.eq('account_id', account.id) : update).select('revision').maybeSingle();
      if (saved.error) throw saved.error;
      if (saved.data && management) return json({ id: gameId });
      if (saved.data) return json({ ...view(mutation.next, mutation.secret || secret, saved.data.revision), secret: mutation.secret });
    }
    return json({ error: 'Game is busy. Try again now.' }, 409);
  } catch (error) {
    return json({ error: error instanceof AuthError ? error.message : 'Trivia is temporarily unavailable.' },
      error instanceof AuthError ? error.status : 500);
  }
}

export const GET = handle;
export const POST = handle;
