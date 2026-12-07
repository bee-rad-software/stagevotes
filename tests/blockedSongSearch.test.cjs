const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const vm = require('node:vm');

function compile(path, imports = {}, globals = {}) {
  const exports = {};
  const { outputText } = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  });
  vm.runInNewContext(outputText, { exports, require: key => imports[key], URL, URLSearchParams, AbortSignal, ...globals });
  return exports;
}

const helpers = compile('lib/blockedSongs.ts');

function setup({ settings = {}, missing = false, role = 'host', configured = true, versions = [] } = {}) {
  const calls = [];
  class AuthError extends Error {
    constructor(message, status) { super(message); this.status = status; }
  }
  const db = {
    from(table) {
      const record = { table, filters: [] };
      calls.push(record);
      return {
        select() { return this; },
        eq(key, value) { record.filters.push([key, value]); return this; },
        is(key, value) { record.filters.push([key, value]); return this; },
        ilike(column, pattern) { record.pattern = pattern; record.column = column; return this; },
        order() { return this; },
        limit() {
          return Promise.resolve({ data: table === 'songs' ? [{ title: 'Dreams', artist: 'Fleetwood Mac' }]
            : !record.column && configured ? [{ title: 'Another song' }] : [] });
        },
        async maybeSingle() { return { data: missing ? null : { settings } }; },
      };
    },
  };
  const { GET } = compile('app/api/account/venues/[venueId]/blocked-songs/search/route.ts', {
    'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
    '@/lib/blockedSongs': helpers,
    '@/lib/server/stageVotesAuth': {
      AuthError, getSupabaseAdmin: () => db,
      requireStageVotesAccount: async () => ({ role, account: { id: 'owner-account' } }),
    },
    '@/lib/singaCatalog': { searchSingaVersions: async term => { calls.push({ singa: term }); return versions; } },
  }, {
    fetch: async url => {
      calls.push({ karafun: url });
      return { ok: true, json: async () => [{ title: 'Dreams', artist: 'The Cranberries' }] };
    },
  });
  return {
    calls,
    search: (term = 'Dreams') => GET({ url: 'https://stagevotes.test/?q=' + encodeURIComponent(term) },
      { params: Promise.resolve({ venueId: 'venue' }) }),
  };
}

test('search uses the venue catalog and lists one block per song across Singa versions', async () => {
  const { search, calls } = setup({
    settings: { singa_enabled: true, karafun_channel: '12345' },
    versions: [{ title: 'Dreams', artist: 'Fleetwood Mac' }, { title: ' DREAMS ', artist: 'Fleetwood Mac' },
      { title: 'Dreams', artist: 'The Cranberries' }],
  });
  const { body } = await search();
  assert.equal(body.songs.length, 2);
  assert.equal(calls[1].singa, 'Dreams');
  assert.deepEqual(calls[0].filters, [['id', 'venue'], ['account_id', 'owner-account'], ['deleted_at', null]]);
});

test('KaraFun search uses the venue channel and preserves punctuation', async () => {
  const { search, calls } = setup({ settings: { karafun_channel: 'https://www.karafun.com/12345/' } });
  const { body } = await search("Rock & Roll");
  assert.equal(body.songs[0].artist, 'The Cranberries');
  assert.equal(calls[1].karafun.pathname, '/12345/');
  assert.equal(calls[1].karafun.searchParams.get('q'), 'Rock & Roll');
});

test('an uploaded catalog is account scoped and falls back only if no upload exists', async () => {
  const custom = setup();
  assert.equal((await custom.search('100%_')).body.songs.length, 0);
  assert.ok(custom.calls.filter(call => call.table === 'host_song_catalog')
    .every(call => call.filters.some(([key, value]) => key === 'account_id' && value === 'owner-account')));
  assert.equal(custom.calls.find(call => call.pattern).pattern, '%100\\%\\_%');
  assert.equal(custom.calls.some(call => call.table === 'songs'), false);
  const fallback = setup({ configured: false });
  assert.equal((await fallback.search()).body.songs[0].artist, 'Fleetwood Mac');
});

test('search does not reveal another account’s venue or allow non-host roles', async () => {
  const missing = setup({ missing: true });
  assert.equal((await missing.search()).status, 404);
  assert.equal(missing.calls.length, 1);
  const denied = setup({ role: 'judge' });
  assert.equal((await denied.search()).status, 403);
  assert.equal(denied.calls.length, 0);
});
