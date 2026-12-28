// Uptime monitor for auresslabs.com and Himma, run by .github/workflows/uptime.yml (GitHub Actions, free on this public
// repo). Nothing is stored anywhere: the state is the open GitHub issue with the label "outage".
//   - every check fails twice in a row (two rounds RECHECK_MS apart, inside one run) before it counts as a failure;
//   - a confirmed failure with no open "outage" issue opens one (GitHub emails the repo owner);
//   - while it lasts, the same issue gets a comment when the picture changes (at most one per 15 minutes), or once an hour;
//   - when every check passes again, a "Recovered" comment closes the issue;
//   - a new failure less than an hour after that reopens the same issue instead of opening another one.
// Issues hold public facts only: the URL, the HTTP status, the time (UTC) and "busy (D1 limit)" or "down".
// Run by hand: GITHUB_TOKEN=... GITHUB_REPOSITORY=owner/repo node tools/uptime/check.mjs  (DRY_RUN=1: print, change nothing)
// Test: node --test tools/uptime/check.test.mjs
export const BASE = 'https://auresslabs.com';
export const CHECKS = [
  { id: 'home', name: 'Main site', path: '/', expect: 200 },
  // busy503: Himma answers 503 (its busy page, or {error:"busy"}) when its database is over the daily free limit.
  { id: 'himma', name: 'Himma app', path: '/solutions/education/himma/', expect: 200, busy503: true },
  { id: 'himma-dz', name: 'Himma catalogue', path: '/solutions/education/himma/dz/', expect: 200, busy503: true },
  // Signed out, a healthy API answers 401 {error:"signin"}.
  { id: 'himma-api', name: 'Himma API', path: '/solutions/education/himma/api/me', expect: 401, headers: { 'x-himma': '1' }, busy503: true },
];
export const LABEL = 'outage';
export const TIMEOUT_MS = 20000;
export const RECHECK_MS = 90000;
export const REMIND_MS = 3600000;     // the same failure: a reminder at most once an hour
export const MIN_GAP_MS = 900000;     // any comment: at most one per 15 minutes
export const REOPEN_MS = 3600000;     // a failure within an hour of a recovery reopens that issue
const BOT = 'github-actions[bot]';
const UA = 'auresslabs-uptime (+https://github.com/mehdeeGit/Test2)';

// One answer -> 'up' | 'busy' | 'down'. On the Himma checks, 503 is Himma's "busy" answer (database over the daily free
// limit). Anywhere else, any other unexpected answer, a timeout or a network error is "down".
export function classify(check, status) {
  if (status === check.expect) return 'up';
  if (status === 503 && check.busy503) return 'busy';
  return 'down';
}

export async function probe(check, fetchImpl = fetch, base = BASE) {
  const url = base + check.path, t0 = Date.now();
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    const r = await fetchImpl(url, { headers: { 'user-agent': UA, 'cache-control': 'no-cache', ...(check.headers || {}) }, redirect: 'manual', signal: ac.signal });
    try { await r.arrayBuffer(); } catch { /* the status is what counts */ }
    return { id: check.id, name: check.name, url, status: r.status, state: classify(check, r.status), ms: Date.now() - t0 };
  } catch (e) {
    return { id: check.id, name: check.name, url, status: 0, state: 'down', ms: Date.now() - t0, error: e.name === 'AbortError' ? 'timeout' : 'network error' };
  } finally { clearTimeout(timer); }
}

// Two rounds: a check is confirmed bad only if it failed in both. The second round's answer is the one reported.
export async function runChecks({ fetchImpl = fetch, sleep = ms => new Promise(r => setTimeout(r, ms)), checks = CHECKS, recheckMs = RECHECK_MS } = {}) {
  const first = await Promise.all(checks.map(c => probe(c, fetchImpl)));
  if (first.every(r => r.state === 'up')) return first;
  await sleep(recheckMs);
  const again = await Promise.all(checks.map((c, i) => first[i].state === 'up' ? first[i] : probe(c, fetchImpl)));
  return again.map((r, i) => first[i].state !== 'up' && r.state === 'up' ? { ...r, flapped: true } : r);
}

const STATE_WORDS = { up: 'up', busy: 'busy (D1 limit)', down: 'down' };
// What changed is which checks fail and how (busy or down), not the exact status code (500 vs 502 is not news).
export const signature = results => results.filter(r => r.state !== 'up').map(r => r.id + ':' + r.state).join(',');
const utc = d => d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
export function table(results) {
  return ['| Check | URL | Status | Result |', '|---|---|---|---|',
    ...results.map(r => `| ${r.name} | ${r.url} | ${r.status || r.error} | ${r.state === 'up' ? 'up' : '**' + STATE_WORDS[r.state] + '**'} |`)].join('\n');
}
export function title(results) {
  const bad = results.filter(r => r.state !== 'up');
  const allBusy = bad.every(r => r.state === 'busy');
  return `Outage: ${bad.map(r => r.name).join(', ')} ${allBusy ? 'busy (D1 limit)' : 'down'}`;
}

// What to do, from the confirmed results and this bot's outage issue (null if none): the open one, or else one closed less
// than REOPEN_MS ago (state 'closed'), with its last comment by this bot.
// Returns { action: 'none' | 'open' | 'comment' | 'close' | 'reopen', title?, body? }.
export function decide({ results, issue, lastBotComment, now = new Date() }) {
  const bad = results.filter(r => r.state !== 'up'), sig = signature(results), mark = `<!-- uptime-sig:${sig} -->`;
  if (!bad.length) {
    if (!issue || issue.state === 'closed') return { action: 'none' };
    return { action: 'close', body: `**Recovered** at ${utc(now)}: every check passes again.\n\n${table(results)}\n\n${mark}` };
  }
  const why = bad.some(r => r.state === 'busy')
    ? '\n\n"busy (D1 limit)" means Himma answered 503: its database is over the free daily read limit. It comes back by itself after the daily reset (00:00 UTC), or sooner once the reads are fixed.'
    : '';
  if (!issue) {
    return { action: 'open', title: title(results), body: `Seen at ${utc(now)}, failed twice in a row ${Math.round(RECHECK_MS / 1000)} s apart.\n\n${table(results)}${why}\n\nThis issue is opened and closed by the uptime check (.github/workflows/uptime.yml). It closes itself when every check passes.\n\n${mark}` };
  }
  if (issue.state === 'closed') {
    const ago = Math.max(0, Math.round((now - new Date(issue.closed_at)) / 60000));
    return { action: 'reopen', body: `**Failing again** at ${utc(now)}, ${ago} min after it recovered: reopened.\n\n${table(results)}${why}\n\n${mark}` };
  }
  const lastSig = ((lastBotComment && lastBotComment.body) || (issue.body || '')).match(/<!-- uptime-sig:([^ ]*) -->/);
  const lastAt = new Date((lastBotComment && lastBotComment.created_at) || issue.created_at);
  const changed = !lastSig || lastSig[1] !== sig;
  if (now - lastAt < MIN_GAP_MS || (!changed && now - lastAt < REMIND_MS)) return { action: 'none' };
  const since = Math.round((now - new Date(issue.created_at)) / 60000);
  const lasted = since >= 120 ? Math.round(since / 60) + ' h' : since + ' min';
  return { action: 'comment', body: `${changed ? 'Changed' : 'Still failing'} at ${utc(now)} (open for ${lasted}).\n\n${table(results)}\n\n${mark}` };
}

// ---------- GitHub (REST, with the workflow's GITHUB_TOKEN) ----------
export function github({ token, repo, fetchImpl = fetch }) {
  const api = async (method, path, body) => {
    const r = await fetchImpl('https://api.github.com' + path, { method, headers: { authorization: 'Bearer ' + token, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': UA, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 422 && method === 'POST' && path.endsWith('/labels')) return null; // the label exists already
    if (!r.ok) throw new Error(`GitHub ${method} ${path}: ${r.status}`);
    return r.status === 204 ? null : r.json();
  };
  return {
    // This bot's open outage issue, or else its last one if it closed less than REOPEN_MS ago. Issues by this workflow
    // only (the creator filter, and the login check in case the filter is ever ignored), so a person's issue with the
    // label is never closed or reopened by mistake.
    async findIssue(now = new Date()) {
      const q = state => api('GET', `/repos/${repo}/issues?state=${state}&labels=${LABEL}&creator=${encodeURIComponent(BOT)}&per_page=10&sort=${state === 'open' ? 'created' : 'updated'}&direction=desc`);
      const mine = list => list.filter(i => !i.pull_request && i.user && i.user.login === BOT);
      const open = mine(await q('open'))[0];
      if (open) return open;
      const closed = mine(await q('closed')).filter(i => i.closed_at && now - new Date(i.closed_at) < REOPEN_MS)
        .sort((a, b) => new Date(b.closed_at) - new Date(a.closed_at))[0];
      return closed || null;
    },
    async lastBotComment(issue) {
      if (!issue.comments) return null;
      const page = Math.ceil(issue.comments / 100);
      const list = await api('GET', `/repos/${repo}/issues/${issue.number}/comments?per_page=100&page=${page}`);
      return list.filter(c => c.user && c.user.login === BOT).pop() || null;
    },
    async apply(d, issue) {
      if (d.action === 'open') {
        await api('POST', `/repos/${repo}/labels`, { name: LABEL, color: 'B60205', description: 'Opened and closed by the uptime check' });
        return api('POST', `/repos/${repo}/issues`, { title: d.title, body: d.body, labels: [LABEL] });
      }
      if (d.action === 'reopen') {
        await api('PATCH', `/repos/${repo}/issues/${issue.number}`, { state: 'open' });
        return api('POST', `/repos/${repo}/issues/${issue.number}/comments`, { body: d.body });
      }
      if (d.action === 'comment') return api('POST', `/repos/${repo}/issues/${issue.number}/comments`, { body: d.body });
      if (d.action === 'close') {
        await api('POST', `/repos/${repo}/issues/${issue.number}/comments`, { body: d.body });
        return api('PATCH', `/repos/${repo}/issues/${issue.number}`, { state: 'closed', state_reason: 'completed' });
      }
      return null;
    },
  };
}

export async function main({ env = process.env, fetchImpl = fetch, sleep, log = console.log } = {}) {
  const results = await runChecks({ fetchImpl, sleep });
  for (const r of results) log(`${r.state.padEnd(4)} ${String(r.status || r.error).padEnd(13)} ${r.ms} ms  ${r.url}${r.flapped ? '  (failed once, passed on the re-check)' : ''}`);
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPOSITORY) { log('No GITHUB_TOKEN/GITHUB_REPOSITORY: checks only.'); return { results, decision: null }; }
  const gh = github({ token: env.GITHUB_TOKEN, repo: env.GITHUB_REPOSITORY, fetchImpl });
  const issue = await gh.findIssue();
  const lastBotComment = issue ? await gh.lastBotComment(issue) : null;
  const decision = decide({ results, issue, lastBotComment });
  log(`Decision: ${decision.action}${issue ? ' (issue #' + issue.number + ', ' + issue.state + ')' : ''}`);
  if (env.DRY_RUN) { if (decision.body) log(decision.title || '', '\n' + decision.body); return { results, decision }; }
  await gh.apply(decision, issue);
  return { results, decision };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  // An outage is reported by the issue, not by a red run: a failed scheduled run emails too, every 5 minutes. The run is
  // red only when the check itself breaks (GitHub API error), which someone should look at.
  main().catch(e => { console.error(e.message); process.exitCode = 1; });
}
