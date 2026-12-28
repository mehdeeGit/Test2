// node --test tools/uptime/check.test.mjs   (no network: the site and the GitHub API are mocked)
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHECKS, classify, runChecks, decide, main, REMIND_MS, MIN_GAP_MS } from './check.mjs';

const HEALTHY = { '/': 200, '/solutions/education/himma/': 200, '/solutions/education/himma/dz/': 200, '/solutions/education/himma/api/me': 401 };
// A fake site: status per path, optionally a different one on the second round.
function site(rounds) {
  const calls = {};
  const f = async (url, opts) => {
    const p = new URL(url).pathname; calls[p] = (calls[p] || 0) + 1;
    const st = (rounds[calls[p] - 1] || rounds[rounds.length - 1])[p];
    if (st === 'timeout') { const e = new Error('aborted'); e.name = 'AbortError'; throw e; }
    if (p.endsWith('/api/me')) assert.equal(opts.headers['x-himma'], '1');
    return new Response(st === 503 ? '{"error":"busy"}' : 'ok', { status: st });
  };
  f.calls = calls; return f;
}
// A fake GitHub API that records what the script changes.
const BOT = { login: 'github-actions[bot]' };
function gh({ issue = null, closed = [], comments = [] } = {}) {
  const writes = [];
  const f = async (url, opts = {}) => {
    const u = new URL(url), m = opts.method || 'GET';
    if (u.hostname !== 'api.github.com') return site([HEALTHY])(url, opts);
    assert.match(opts.headers.authorization, /^Bearer t0k$/);
    if (m === 'GET' && u.pathname === '/repos/o/r/issues') {
      assert.equal(u.searchParams.get('labels'), 'outage'); assert.equal(u.searchParams.get('creator'), 'github-actions[bot]');
      return Response.json(u.searchParams.get('state') === 'open' ? (issue ? [issue] : []) : closed);
    }
    if (m === 'GET' && u.pathname.endsWith('/comments')) return Response.json(comments);
    writes.push({ m, path: u.pathname, body: opts.body && JSON.parse(opts.body) });
    if (u.pathname.endsWith('/labels')) return new Response('{}', { status: 422 });
    return Response.json({ number: 7 }, { status: m === 'POST' ? 201 : 200 });
  };
  f.writes = writes; return f;
}
const noSleep = async () => {};
const byId = (rs, id) => rs.find(r => r.id === id);

test('classify: expected status is up, 503 is busy on the Himma checks only, anything else is down', () => {
  const dz = CHECKS.find(c => c.id === 'himma-dz'), api = CHECKS.find(c => c.id === 'himma-api'), home = CHECKS.find(c => c.id === 'home');
  assert.equal(classify(home, 503), 'down'); assert.equal(classify(home, 200), 'up');
  assert.equal(classify(dz, 200), 'up'); assert.equal(classify(dz, 503), 'busy'); assert.equal(classify(dz, 500), 'down');
  assert.equal(classify(api, 401), 'up'); assert.equal(classify(api, 200), 'down'); assert.equal(classify(api, 503), 'busy');
  assert.equal(classify(dz, 0), 'down');
});

test('all healthy: one round, no second look', async () => {
  const f = site([HEALTHY]); let slept = 0;
  const rs = await runChecks({ fetchImpl: f, sleep: async () => { slept++; } });
  assert.ok(rs.every(r => r.state === 'up')); assert.equal(slept, 0); assert.equal(f.calls['/'], 1);
});

test('a single blip is not an outage (fails once, passes on the re-check)', async () => {
  const rs = await runChecks({ fetchImpl: site([{ ...HEALTHY, '/': 502 }, HEALTHY]), sleep: noSleep });
  assert.equal(byId(rs, 'home').state, 'up'); assert.equal(byId(rs, 'home').flapped, true);
});

test('confirmed: busy (503 twice) and down (timeout twice); healthy checks are not asked again', async () => {
  const bad = { ...HEALTHY, '/solutions/education/himma/dz/': 503, '/solutions/education/himma/api/me': 'timeout' };
  const f = site([bad, bad]);
  const rs = await runChecks({ fetchImpl: f, sleep: noSleep });
  assert.equal(byId(rs, 'himma-dz').state, 'busy'); assert.equal(byId(rs, 'himma-api').state, 'down');
  assert.equal(byId(rs, 'himma-api').error, 'timeout'); assert.equal(f.calls['/'], 1); assert.equal(f.calls['/solutions/education/himma/dz/'], 2);
});

const R = (over = {}) => CHECKS.map(c => ({ id: c.id, name: c.name, url: 'https://auresslabs.com' + c.path, status: c.expect, state: 'up', ...(over[c.id] || {}) }));
const now = new Date('2026-12-28T10:00:00Z');

test('decide: healthy and no issue -> nothing', () => {
  assert.deepEqual(decide({ results: R(), issue: null, now }), { action: 'none' });
});

test('decide: confirmed failure and no issue -> open, public facts only', () => {
  const d = decide({ results: R({ 'himma-dz': { status: 503, state: 'busy' } }), issue: null, now });
  assert.equal(d.action, 'open'); assert.equal(d.title, 'Outage: Himma catalogue busy (D1 limit)');
  assert.match(d.body, /https:\/\/auresslabs\.com\/solutions\/education\/himma\/dz\/ \| 503 \| \*\*busy \(D1 limit\)\*\*/);
  assert.match(d.body, /2026-12-28 10:00 UTC/); assert.match(d.body, /<!-- uptime-sig:himma-dz:busy -->/);
  const d2 = decide({ results: R({ home: { status: 0, state: 'down', error: 'timeout' }, 'himma-dz': { status: 503, state: 'busy' } }), issue: null, now });
  assert.equal(d2.title, 'Outage: Main site, Himma catalogue down'); assert.match(d2.body, /\| timeout \| \*\*down\*\*/);
});

test('decide: same failure, issue open, last word 20 min ago -> no new comment; after an hour -> reminder', () => {
  const results = R({ 'himma-dz': { status: 503, state: 'busy' } });
  const issue = { number: 7, state: 'open', created_at: '2026-12-28T09:00:00Z', body: '<!-- uptime-sig:himma-dz:busy -->', comments: 1 };
  const recent = { body: 'x <!-- uptime-sig:himma-dz:busy -->', created_at: '2026-12-28T09:40:00Z' };
  assert.equal(decide({ results, issue, lastBotComment: recent, now }).action, 'none');
  const old = { ...recent, created_at: new Date(now - REMIND_MS - 1000).toISOString() };
  const d = decide({ results, issue, lastBotComment: old, now });
  assert.equal(d.action, 'comment'); assert.match(d.body, /^Still failing at 2026-12-28 10:00 UTC \(open for 60 min\)/);
});

test('decide: the picture changes (busy -> down) -> comment, but never twice within 15 minutes', () => {
  const issue = { number: 7, state: 'open', created_at: '2026-12-28T09:40:00Z', body: '<!-- uptime-sig:himma-dz:busy -->', comments: 0 };
  const results = R({ 'himma-dz': { status: 500, state: 'down' } });
  const d = decide({ results, issue, lastBotComment: null, now });
  assert.equal(d.action, 'comment'); assert.match(d.body, /^Changed at/);
  const justNow = { body: '<!-- uptime-sig:himma-dz:busy -->', created_at: new Date(now - MIN_GAP_MS + 60000).toISOString() };
  assert.equal(decide({ results, issue, lastBotComment: justNow, now }).action, 'none');
});

test('decide: only the status code changes (500 -> 502, still down) -> no comment', () => {
  const issue = { number: 7, state: 'open', created_at: '2026-12-28T09:00:00Z', body: '', comments: 1 };
  const last = { body: '<!-- uptime-sig:home:down -->', created_at: '2026-12-28T09:30:00Z' };
  assert.equal(decide({ results: R({ home: { status: 502, state: 'down' } }), issue, lastBotComment: last, now }).action, 'none');
});

test('decide: a 503 on the main site is down, not busy', () => {
  const d = decide({ results: R({ home: { status: 503, state: classify(CHECKS[0], 503) } }), issue: null, now });
  assert.equal(d.title, 'Outage: Main site down'); assert.doesNotMatch(d.body, /D1/);
});

test('decide: an issue closed less than an hour ago -> reopen it on a new failure; nothing while healthy', () => {
  const issue = { number: 7, state: 'closed', created_at: '2026-12-28T08:00:00Z', closed_at: '2026-12-28T09:35:00Z', body: '' };
  const d = decide({ results: R({ 'himma-dz': { status: 503, state: 'busy' } }), issue, now });
  assert.equal(d.action, 'reopen'); assert.match(d.body, /^\*\*Failing again\*\* at 2026-12-28 10:00 UTC, 25 min after it recovered/);
  assert.equal(decide({ results: R(), issue, now }).action, 'none');
});

test('decide: healthy again with an open issue -> recovered and close', () => {
  const d = decide({ results: R(), issue: { number: 7, state: 'open', created_at: '2026-12-28T09:00:00Z', body: '' }, now });
  assert.equal(d.action, 'close'); assert.match(d.body, /^\*\*Recovered\*\* at 2026-12-28 10:00 UTC/);
});

test('main end to end: opens one labelled issue on a confirmed outage', async () => {
  const f = gh(); const down = { ...HEALTHY, '/solutions/education/himma/': 503, '/solutions/education/himma/dz/': 503, '/solutions/education/himma/api/me': 503 };
  const fetchImpl = (url, o) => new URL(url).hostname === 'api.github.com' ? f(url, o) : siteDown(url, o);
  const siteDown = site([down, down]);
  const { decision } = await main({ env: { GITHUB_TOKEN: 't0k', GITHUB_REPOSITORY: 'o/r' }, fetchImpl, sleep: noSleep, log: () => {} });
  assert.equal(decision.action, 'open');
  const created = f.writes.find(w => w.path === '/repos/o/r/issues');
  assert.deepEqual(created.body.labels, ['outage']); assert.equal(created.body.title, 'Outage: Himma app, Himma catalogue, Himma API busy (D1 limit)');
  assert.doesNotMatch(JSON.stringify(f.writes), /t0k|token|secret/i);
});

test('main end to end: closes the open issue when everything is back', async () => {
  const f = gh({ issue: { number: 7, state: 'open', user: BOT, created_at: '2026-12-28T09:00:00Z', body: '<!-- uptime-sig:home:down -->', comments: 0 } });
  const { decision } = await main({ env: { GITHUB_TOKEN: 't0k', GITHUB_REPOSITORY: 'o/r' }, fetchImpl: f, sleep: noSleep, log: () => {} });
  assert.equal(decision.action, 'close');
  assert.deepEqual(f.writes.map(w => w.m + ' ' + w.path), ['POST /repos/o/r/issues/7/comments', 'PATCH /repos/o/r/issues/7']);
  assert.equal(f.writes[1].body.state, 'closed');
});

test('main: DRY_RUN changes nothing on GitHub', async () => {
  const f = gh(); const down = { ...HEALTHY, '/': 500 };
  const s = site([down, down]);
  const fetchImpl = (url, o) => new URL(url).hostname === 'api.github.com' ? f(url, o) : s(url, o);
  const { decision } = await main({ env: { GITHUB_TOKEN: 't0k', GITHUB_REPOSITORY: 'o/r', DRY_RUN: '1' }, fetchImpl, sleep: noSleep, log: () => {} });
  assert.equal(decision.action, 'open'); assert.equal(f.writes.length, 0);
});

const busyAll = { ...HEALTHY, '/solutions/education/himma/dz/': 503 };
const withSite = (f, s) => (url, o) => new URL(url).hostname === 'api.github.com' ? f(url, o) : s(url, o);

test('main end to end: recently closed issue -> reopened with a comment, no new issue', async () => {
  const closedAt = new Date(Date.now() - 30 * 60000).toISOString();
  const f = gh({ closed: [{ number: 9, state: 'closed', user: BOT, created_at: closedAt, closed_at: closedAt, body: '', comments: 1 }] });
  const { decision } = await main({ env: { GITHUB_TOKEN: 't0k', GITHUB_REPOSITORY: 'o/r' }, fetchImpl: withSite(f, site([busyAll, busyAll])), sleep: noSleep, log: () => {} });
  assert.equal(decision.action, 'reopen');
  assert.deepEqual(f.writes.map(w => w.m + ' ' + w.path), ['PATCH /repos/o/r/issues/9', 'POST /repos/o/r/issues/9/comments']);
  assert.equal(f.writes[0].body.state, 'open');
});

test('main end to end: issue closed more than an hour ago -> a new issue', async () => {
  const closedAt = new Date(Date.now() - 2 * 3600000).toISOString();
  const f = gh({ closed: [{ number: 9, state: 'closed', user: BOT, created_at: closedAt, closed_at: closedAt, body: '', comments: 1 }] });
  const { decision } = await main({ env: { GITHUB_TOKEN: 't0k', GITHUB_REPOSITORY: 'o/r' }, fetchImpl: withSite(f, site([busyAll, busyAll])), sleep: noSleep, log: () => {} });
  assert.equal(decision.action, 'open'); assert.ok(f.writes.some(w => w.m === 'POST' && w.path === '/repos/o/r/issues'));
});

test('main: an outage issue by a person is never touched, even if the API ignores the creator filter', async () => {
  const f = gh({ issue: { number: 3, state: 'open', user: { login: 'someone' }, created_at: '2026-12-28T09:00:00Z', body: '', comments: 0 } });
  const { decision } = await main({ env: { GITHUB_TOKEN: 't0k', GITHUB_REPOSITORY: 'o/r' }, fetchImpl: f, sleep: noSleep, log: () => {} });
  assert.equal(decision.action, 'none'); assert.equal(f.writes.length, 0);
});
