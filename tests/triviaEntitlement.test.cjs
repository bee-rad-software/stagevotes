const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hasComplimentaryTriviaAccess, hasIncludedTriviaAccess, triviaSubscriptionId } = require('../lib/triviaEntitlement.ts');

test('legacy Stripe tracking identifies only eligible add-on items', () => {
  const prices = new Set(['price_trivia']);
  const subscription = (status, price) => ({ id: 'sub_base', status, items: { data: [{ price: { id: price } }] } });
  assert.equal(triviaSubscriptionId(subscription('active', 'price_base'), prices), null);
  assert.equal(triviaSubscriptionId(subscription('active', 'price_trivia'), prices), 'sub_base');
  assert.equal(triviaSubscriptionId(subscription('canceled', 'price_trivia'), prices), null);
  assert.equal(triviaSubscriptionId(subscription('past_due', 'price_trivia'), prices), null);
});

test('Music Trivia is included with active subscriptions and trials', () => {
  for (const subscription_status of ['active', 'trialing']) {
    assert.equal(hasIncludedTriviaAccess({ subscription_status }), true);
  }
  for (const subscription_status of [null, 'canceled', 'past_due', 'unpaid', 'paused']) {
    assert.equal(hasIncludedTriviaAccess({ subscription_status }), false);
  }
});

test('complimentary access remains available until its expiration', () => {
  const end = '2026-12-16T12:00:00Z';
  const access = { complimentary_until: end };
  assert.equal(hasComplimentaryTriviaAccess(null), false);
  assert.equal(hasComplimentaryTriviaAccess(access, Date.parse(end) - 1), true);
  assert.equal(hasComplimentaryTriviaAccess(access, Date.parse(end)), false);
});
