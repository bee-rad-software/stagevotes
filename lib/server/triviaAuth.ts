import { AuthError, requireStageVotesAccount } from '@/lib/server/stageVotesAuth';

export async function triviaAccount(request: Request) {
  const { account, role } = await requireStageVotesAccount(request);
  if (!['owner', 'admin', 'host'].includes(role)) throw new AuthError('Host access required.', 403);
  return account;
}
