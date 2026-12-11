export function triviaSubscriptionId(subscription: {
  id: string;
  status: string;
  items: { data: { price: { id: string }; quantity?: number | null }[] };
}, priceIds: ReadonlySet<string>) {
  return ['active', 'trialing'].includes(subscription.status) && subscription.items.data.some(
    item => priceIds.has(item.price.id) && (item.quantity ?? 1) > 0,
  ) ? subscription.id : null;
}

export function hasTriviaAccess(
  access: { paid_subscription_id: string | null; complimentary_until: string | null } | null,
  account: { stripe_subscription_id: string | null; subscription_status: string | null },
  now = Date.now(),
) {
  return Boolean(access && (
    (access.complimentary_until && Date.parse(access.complimentary_until) > now) ||
    (access.paid_subscription_id && access.paid_subscription_id === account.stripe_subscription_id &&
      ['active', 'trialing'].includes(account.subscription_status ?? ''))
  ));
}
