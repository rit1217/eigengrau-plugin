// Hook tests against recorded transcript fixtures (plan step 5).
// Run: node --test tests/
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, appendFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonical } from '../lib/wiki.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const STOP = path.join(root, 'hooks', 'stop.mjs');
const PRECOMPACT = path.join(root, 'hooks', 'precompact.mjs');
const posix = (p) => p.replace(/\\/g, '/');

let repo, outside, data, transcript, session;

function makeRepo({ wiki = true } = {}) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'eg-repo-'));
  execFileSync('git', ['init', '-q', dir]);
  if (wiki) mkdirSync(path.join(dir, '.wiki'));
  return posix(dir);
}

// Append a fixture to the session transcript, with {{REPO}} and {{OUTSIDE}} filled in.
function feed(name) {
  const raw = readFileSync(path.join(here, 'fixtures', `${name}.jsonl`), 'utf8');
  appendFileSync(transcript, raw.replaceAll('{{REPO}}', repo).replaceAll('{{OUTSIDE}}', outside));
}

function hook(script, input) {
  const r = spawnSync(process.execPath, [script], {
    input: JSON.stringify(input),
    env: { ...process.env, CLAUDE_PLUGIN_DATA: data },
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

function stop(extra = {}) {
  const out = hook(STOP, {
    session_id: session,
    transcript_path: transcript,
    cwd: repo,
    hook_event_name: 'Stop',
    stop_hook_active: false,
    ...extra,
  });
  return out ? JSON.parse(out) : null;
}

beforeEach(() => {
  repo = makeRepo();
  outside = posix(mkdtempSync(path.join(os.tmpdir(), 'eg-out-')));
  data = mkdtempSync(path.join(os.tmpdir(), 'eg-data-'));
  transcript = path.join(data, 'transcript.jsonl');
  writeFileSync(transcript, '');
  session = `s-${Math.random().toString(36).slice(2)}`;
});

test('read-only turn does not block', () => {
  feed('readonly');
  assert.equal(stop(), null);
});

test('code edit without a Wiki write blocks once; the follow-up stop passes', () => {
  feed('edit-no-wiki');
  const first = stop();
  assert.equal(first.decision, 'block');
  assert.match(first.reason, /eigengrau:wiki/);
  assert.equal(stop({ stop_hook_active: true }), null);
  // the marker moved, so the same edit never blocks again
  assert.equal(stop(), null);
});

test('edit plus a Wiki write passes', () => {
  feed('edit-with-wiki');
  assert.equal(stop(), null);
});

test('a grilling Skill call blocks', () => {
  feed('grilling');
  assert.equal(stop().decision, 'block');
});

test('a /grilling slash command blocks', () => {
  feed('grilling-slash');
  assert.equal(stop().decision, 'block');
});

test('a git commit blocks', () => {
  feed('git-commit');
  assert.equal(stop().decision, 'block');
});

test('three discussion turns block on the third, not before', () => {
  feed('discussion-1');
  assert.equal(stop(), null);
  feed('discussion-2');
  assert.equal(stop(), null);
  feed('discussion-3');
  assert.equal(stop().decision, 'block');
});

test('a Wiki write resets the turn count', () => {
  feed('discussion-1');
  feed('discussion-2');
  feed('edit-with-wiki');
  assert.equal(stop(), null);
  feed('discussion-3');
  assert.equal(stop(), null);
});

test('an edit outside the repository does not block', () => {
  feed('outside-repo-edit');
  assert.equal(stop(), null);
});

test('subagent tool calls are ignored', () => {
  feed('subagent-edit');
  assert.equal(stop(), null);
});

test('a repository without a Wiki passes', () => {
  repo = makeRepo({ wiki: false });
  feed('edit-no-wiki');
  assert.equal(stop(), null);
});

test('a folder outside git passes', () => {
  feed('edit-no-wiki');
  assert.equal(stop({ cwd: outside }), null);
});

test('a worktree reaches the main checkout Wiki', () => {
  execFileSync('git', ['-C', repo, 'commit', '-q', '--allow-empty', '-m', 'init'], {
    env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' },
  });
  const wt = posix(path.join(outside, 'wt'));
  execFileSync('git', ['-C', repo, 'worktree', 'add', '-q', wt]);
  const main = repo;
  repo = wt; // edits happen in the worktree
  feed('edit-no-wiki');
  assert.equal(stop({ cwd: wt }).decision, 'block');
  repo = main;
});

test('PreCompact output names the Wiki and stays under 10,000 characters', () => {
  const out = hook(PRECOMPACT, { cwd: repo, hook_event_name: 'PreCompact', trigger: 'auto' });
  assert.ok(out.length > 0 && out.length < 10000);
  assert.ok(out.includes(`${canonical(repo)}/.wiki`));
});

test('PreCompact prints nothing without a Wiki', () => {
  repo = makeRepo({ wiki: false });
  assert.equal(hook(PRECOMPACT, { cwd: repo, trigger: 'manual' }), '');
});

test('malformed stdin never fails the hook', () => {
  const r = spawnSync(process.execPath, [STOP], { input: 'not json', encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
});
