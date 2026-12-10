import { hasTriviaAccess } from '@/lib/triviaEntitlement';
import { AuthError, getSupabaseAdmin, requireStageVotesAccount } from '@/lib/server/stageVotesAuth';

export async function triviaHostAccount(request: Request) {
  const { account, role } = await requireStageVotesAccount(request);
  if (!['owner', 'admin', 'host'].includes(role)) throw new AuthError('Host access required.', 403);
  return account;
}

export async function triviaAccount(request: Request) {
  const account = await triviaHostAccount(request);
  const { data, error } = await getSupabaseAdmin().from('music_trivia_access')
    .select('paid_subscription_id, complimentary_until').eq('account_id', account.id).maybeSingle();
  if (error) throw error;
  if (!hasTriviaAccess(data, account)) {
    throw new AuthError('The Music Trivia add-on is not active for this account.', 402);
  }
  return account;
}
