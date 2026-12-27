// wiki-init checks (plan step 3): main checkout plus one worktree share one Wiki,
// git status stays clean, settings merge without dropping keys, a second run changes nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonical } from '../lib/wiki.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INIT = path.join(root, 'skills', 'wiki-init', 'init.mjs');
const gitEnv = { GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' };

function setup() {
  const base = mkdtempSync(path.join(os.tmpdir(), 'eg-init-'));
  const home = path.join(base, 'home');
  const main = path.join(base, 'repo');
  const wt = path.join(base, 'repo-wt');
  mkdirSync(path.join(home, '.claude'), { recursive: true });
  writeFileSync(path.join(home, '.claude', 'settings.json'), JSON.stringify({ theme: 'dark' }));
  execFileSync('git', ['init', '-q', main]);
  writeFileSync(path.join(main, 'README.md'), 'x\n');
  execFileSync('git', ['-C', main, 'add', '.']);
  execFileSync('git', ['-C', main, 'commit', '-q', '-m', 'init'], { env: { ...process.env, ...gitEnv } });
  execFileSync('git', ['-C', main, 'worktree', 'add', '-q', wt]);
  return { home, main, wt };
}

function init(cwd, home, ...flags) {
  const r = spawnSync(process.execPath, [INIT, ...flags], {
    cwd,
    env: { ...process.env, HOME: home, USERPROFILE: home },
    encoding: 'utf8',
  });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

const status = (dir) => execFileSync('git', ['-C', dir, 'status', '--porcelain'], { encoding: 'utf8' });

test('main checkout and worktree resolve the same Wiki and stay clean; reruns change nothing', () => {
  const { home, main, wt } = setup();
  // a pre-existing local settings file must keep its keys
  mkdirSync(path.join(wt, '.claude'));
  writeFileSync(path.join(wt, '.claude', 'settings.local.json'), JSON.stringify({ permissions: { allow: ['Bash(ls)'] } }));

  const a = init(main, home);
  const b = init(wt, home);
  assert.equal(a.wiki, b.wiki);
  assert.equal(a.wiki, `${canonical(main)}/.wiki`);
  assert.equal(a.wikiCreated, true);
  assert.equal(b.wikiCreated, false);

  for (const f of ['README.md', 'index.md', 'decisions.md', 'log.md', 'coding-standards.md', 'memory/MEMORY.md', 'advisor/principles.md', 'agents/issue-tracker.md', 'agents/domain.md']) {
    assert.ok(existsSync(path.join(main, '.wiki', f)), f);
  }
  const readme = readFileSync(path.join(main, '.wiki', 'README.md'), 'utf8');
  assert.doesNotMatch(readme, /\{\{\w+\}\}/, 'placeholders filled');

  assert.equal(status(main), '');
  assert.equal(status(wt), '');

  const s = JSON.parse(readFileSync(path.join(wt, '.claude', 'settings.local.json'), 'utf8'));
  assert.deepEqual(s.permissions, { allow: ['Bash(ls)'] });
  assert.equal(s.autoMemoryDirectory, `${a.wiki}/memory`);
  assert.equal(s.enabledPlugins['eigengrau@eigengrau'], true);

  assert.deepEqual(init(main, home).changes, []);
  assert.deepEqual(init(wt, home).changes, []);

  // user settings untouched without consent
  assert.deepEqual(JSON.parse(readFileSync(path.join(home, '.claude', 'settings.json'), 'utf8')), { theme: 'dark' });
});

test('MEMORY.md header goes on top and existing index lines stay below it', () => {
  const { home, main } = setup();
  mkdirSync(path.join(main, '.wiki', 'memory'), { recursive: true });
  writeFileSync(path.join(main, '.wiki', 'memory', 'MEMORY.md'), '- [Pref](pref.md) — tabs not spaces\n');
  init(main, home);
  init(main, home);
  const m = readFileSync(path.join(main, '.wiki', 'memory', 'MEMORY.md'), 'utf8');
  assert.ok(m.startsWith('<!-- eigengrau:header:start'));
  assert.ok(m.trimEnd().endsWith('- [Pref](pref.md) — tabs not spaces'));
  assert.equal(m.match(/eigengrau:header:start/g).length, 1);
  assert.ok(m.split('\n').length <= 20, 'header stays short');
});

test('consent flags write user autoCompactWindow and the CLAUDE.md block, once', () => {
  const { home, main } = setup();
  writeFileSync(path.join(main, 'CLAUDE.md'), '# Rules\n');
  init(main, home, '--user-compact', '--claude-md');
  const again = init(main, home, '--user-compact', '--claude-md');
  assert.deepEqual(again.changes, []);
  assert.deepEqual(JSON.parse(readFileSync(path.join(home, '.claude', 'settings.json'), 'utf8')), { theme: 'dark', autoCompactWindow: 400000 });
  const md = readFileSync(path.join(main, 'CLAUDE.md'), 'utf8');
  assert.ok(md.startsWith('# Rules\n'));
  assert.equal(md.match(/^## Agent skills$/gm).length, 1);
});

test('outside git it fails with a clear message', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'eg-nogit-'));
  const r = spawnSync(process.execPath, [INIT], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not inside a git repository/);
});
