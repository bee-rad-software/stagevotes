const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hasTriviaAccess, triviaSubscriptionId } = require('../lib/triviaEntitlement.ts');

test('a base subscription alone or a canceled add-on cannot grant access', () => {
  const prices = new Set(['price_trivia']);
  const subscription = (status, price) => ({ id: 'sub_base', status, items: { data: [{ price: { id: price } }] } });
  assert.equal(triviaSubscriptionId(subscription('active', 'price_base'), prices), null);
  assert.equal(triviaSubscriptionId(subscription('active', 'price_trivia'), prices), 'sub_base');
  assert.equal(triviaSubscriptionId(subscription('canceled', 'price_trivia'), prices), null);
  assert.equal(triviaSubscriptionId(subscription('past_due', 'price_trivia'), prices), null);
});

test('paid access follows the current subscription and temporary complimentary access expires', () => {
  const paid = { paid_subscription_id: 'sub_base', complimentary_until: null };
  const account = { stripe_subscription_id: 'sub_base', subscription_status: 'active' };
  assert.equal(hasTriviaAccess(null, account), false);
  assert.equal(hasTriviaAccess(paid, account), true);
  assert.equal(hasTriviaAccess(paid, { ...account, stripe_subscription_id: 'sub_new' }), false);
  assert.equal(hasTriviaAccess(paid, { ...account, subscription_status: 'past_due' }), false);
  const end = '2026-12-16T12:00:00Z';
  const trial = { paid_subscription_id: null, complimentary_until: end };
  assert.equal(hasTriviaAccess(trial, account, Date.parse(end) - 1), true);
  assert.equal(hasTriviaAccess(trial, account, Date.parse(end)), false);
});
