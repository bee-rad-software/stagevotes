// Run: node --experimental-vm-modules tests/host-welcome-email.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { stripTypeScriptTypes } = require('node:module');

(async () => {
  const env = {
    HOST_WELCOME_ENABLED: 'true', RESEND_API_KEY: 'mock-key',
    SIGNUP_NOTIFICATION_FROM: 'StageVotes <support@stagevotes.com>',
    SIGNUP_NOTIFICATION_WEBHOOK_SECRET: 'hook-secret', CRON_SECRET: 'cron-secret',
  };
  let calls = [], rows = [], updates = [], claims = 0, status = 200, networkFailure = false, saveFails = false;
  const context = vm.createContext({ process: { env }, Response, Request, Date, Buffer, AbortSignal,
    setTimeout: resolve => resolve(), console: { error: () => {} },
    fetch: async (url, options) => {
      calls.push({ url, options });
      if (networkFailure) throw new Error('timeout');
      return { ok: status === 200, status, json: async () => ({ id: 'provider-123' }) };
    },
  });
  const admin = {
    rpc: async (name, args) => {
      assert.equal(name, 'claim_host_welcome_email');
      claims++;
      return { data: rows.splice(0, 1), error: null };
    },
    from: table => {
      assert.equal(table, 'host_welcome_emails');
      return { update: values => {
        updates.push(values);
        const query = {
          eq: () => query,
          select: async () => ({ data: saveFails ? [] : [{ id: 'id' }], error: null }),
          then: resolve => Promise.resolve({ error: null }).then(resolve),
        };
        return query;
      }};
    },
  };
  const source = file => new vm.SourceTextModule(stripTypeScriptTypes(fs.readFileSync(file, 'utf8'), { mode: 'transform' }), { context });
  const email = source('lib/server/hostWelcomeEmail.ts');
  const route = source('app/api/notifications/host-welcome/route.ts');
  const crypto = new vm.SyntheticModule(['timingSafeEqual'], function () {
    this.setExport('timingSafeEqual', require('node:crypto').timingSafeEqual);
  }, { context });
  const auth = new vm.SyntheticModule(['getSupabaseAdmin'], function () {
    this.setExport('getSupabaseAdmin', () => admin);
  }, { context });
  await route.link(async name => {
    if (name === 'node:crypto') return crypto;
    if (name.endsWith('stageVotesAuth')) return auth;
    if (name.endsWith('hostWelcomeEmail')) return email;
    throw Error('Unexpected import ' + name);
  });
  await route.evaluate();
  const id = '10000000-0000-0000-0000-000000000001';
  const event = { type: 'INSERT', schema: 'public', table: 'host_welcome_emails', record: { id, owner_email: 'untrusted@example.test' } };
  const request = (body=event, token='hook-secret') => new Request('https://example.test/api', {
    method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type':'application/json' }, body: JSON.stringify(body),
  });
  const row = (n=1) => ({ id, owner_email:'owner@example.test', lock_token:'lease', attempts_since_safe:n });
  assert.equal((await route.namespace.POST(request(event, 'wrong'))).status, 401);
  assert.equal((await route.namespace.POST(request({...event,table:'singer_profiles'}))).status, 400);
  assert.equal((await route.namespace.GET(new Request('https://example.test/api'))).status, 401);
  env.HOST_WELCOME_ENABLED='false';
  assert.equal((await route.namespace.POST(request())).status, 200); assert.equal(claims, 0);
  env.HOST_WELCOME_ENABLED='true';
  delete env.RESEND_API_KEY;
  assert.equal((await route.namespace.POST(request())).status, 503); assert.equal(claims, 0);
  env.RESEND_API_KEY='mock-key';
  rows=[row()];
  assert.equal((await route.namespace.POST(request())).status, 200);
  assert.equal(calls.length, 1);
  const body = JSON.parse(calls[0].options.body);
  assert.deepEqual(body.to, ['owner@example.test']); assert.equal(body.reply_to, 'brad@stagevotes.com');
  assert.equal(body.subject, 'Welcome to StageVotes!'); assert.match(body.text, /personal walkthrough/);
  assert.doesNotMatch(body.text, /trial/); assert.equal(calls[0].options.headers['Idempotency-Key'], 'host-welcome/' + id);
  assert.equal(updates[0].provider_id,'provider-123'); assert.ok(updates[0].sent_at);
  assert.equal((await route.namespace.POST(request())).status, 200); assert.equal(calls.length,1);
  rows=[row()]; status=429;
  assert.equal((await route.namespace.POST(request())).status,502);
  assert.equal(updates.at(-1).first_attempt_at,null); assert.equal(updates.at(-1).attempts_since_safe,0);
  rows=[row(2)];
  assert.equal((await route.namespace.POST(request())).status,502);
  assert.ok(!Object.hasOwn(updates.at(-1),'first_attempt_at'));
  rows=[row()]; status=200; networkFailure=true;
  assert.equal((await route.namespace.POST(request())).status,502);
  assert.ok(!Object.hasOwn(updates.at(-1),'first_attempt_at'));
  rows=[row()]; networkFailure=false; saveFails=true;
  assert.equal((await route.namespace.POST(request())).status,502);
  assert.ok(!Object.hasOwn(updates.at(-1),'first_attempt_at'));
  assert.ok(updates.at(-1).next_attempt_at);
  assert.ok(calls.every(c=>c.options.headers['Idempotency-Key']==='host-welcome/'+id));
  console.log('Welcome route/email: auth, feature flag, trusted recipient, Reply-To, provider ID, replay, rejection and ambiguous retry passed.');
})().catch(e => { console.error(e); process.exit(1); });
