export function triviaSubscriptionId(subscription: {
  id: string;
  status: string;
  items: { data: { price: { id: string }; quantity?: number | null }[] };
}, priceIds: ReadonlySet<string>) {
  return ['active', 'trialing'].includes(subscription.status) && subscription.items.data.some(
    item => priceIds.has(item.price.id) && (item.quantity ?? 1) > 0,
  ) ? subscription.id : null;
}

export function hasIncludedTriviaAccess(account: { subscription_status: string | null }) {
  return account.subscription_status === 'active' || account.subscription_status === 'trialing';
}

export function hasComplimentaryTriviaAccess(
  access: { complimentary_until: string | null } | null,
  now = Date.now(),
) {
  return Boolean(access?.complimentary_until && Date.parse(access.complimentary_until) > now);
}
