import { hasComplimentaryTriviaAccess, hasIncludedTriviaAccess } from '@/lib/triviaEntitlement';
import { AuthError, getSupabaseAdmin, requireStageVotesAccount } from '@/lib/server/stageVotesAuth';

export async function triviaHostAccount(request: Request) {
  const { account, role } = await requireStageVotesAccount(request);
  if (!['owner', 'admin', 'host'].includes(role)) throw new AuthError('Host access required.', 403);
  return account;
}

export async function triviaAccount(request: Request) {
  const account = await triviaHostAccount(request);
  if (hasIncludedTriviaAccess(account)) return account;
  const { data, error } = await getSupabaseAdmin().from('music_trivia_access')
    .select('complimentary_until').eq('account_id', account.id).maybeSingle();
  if (error) throw error;
  if (!hasComplimentaryTriviaAccess(data)) {
    throw new AuthError('Music Trivia is included with an active StageVotes subscription or trial.', 402);
  }
  return account;
}
