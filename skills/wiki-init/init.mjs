#!/usr/bin/env node
// Deterministic part of eigengrau:wiki-init (plan step 3). Idempotent: a second run changes nothing.
//
//   node init.mjs                      steps 1-4 in the current checkout, prints a JSON report
//   node init.mjs --user-compact       also writes autoCompactWindow to ~/.claude/settings.json (ask first)
//   node init.mjs --claude-md          also adds the "## Agent skills" block to the root CLAUDE.md (ask first)
//   --plugin-key <name@marketplace>    key for enabledPlugins (default eigengrau@eigengrau)
//   --dry-run                          report what would change, write nothing
//
// It never moves existing material.
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveRepo } from '../../lib/wiki.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATES = path.resolve(here, '..', '..', 'templates');
const HEADER_START = '<!-- eigengrau:header:start';
const HEADER_END = '<!-- eigengrau:header:end -->';
const COMPACT_WINDOW = 400000;
const WIKI_DIRS = ['design', 'memory', 'advisor', 'agents', 'efforts', 'raw'];
// template file -> path inside the Wiki
const WIKI_FILES = {
  'README.md': 'README.md',
  'index.md': 'index.md',
  'decisions.md': 'decisions.md',
  'log.md': 'log.md',
  'coding-standards.md': 'coding-standards.md',
  'advisor/principles.md': 'advisor/principles.md',
  'advisor/watch.md': 'advisor/watch.md',
  'agents/issue-tracker.md': 'agents/issue-tracker.md',
  'agents/domain.md': 'agents/domain.md',
};

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f, d) => (args.includes(f) ? args[args.indexOf(f) + 1] : d);
const dryRun = flag('--dry-run');
const pluginKey = opt('--plugin-key', 'eigengrau@eigengrau');
const changes = [];

function write(file, content, why) {
  const old = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (old === content) return false;
  changes.push(`${old === null ? 'create' : 'update'} ${file}${why ? ` (${why})` : ''}`);
  if (!dryRun) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  return true;
}

function fill(text, vars) {
  return text.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
}

function readJson(file) {
  if (!existsSync(file)) return {};
  const raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  if (!raw.trim()) return {};
  return JSON.parse(raw); // a broken settings file stops the run: never overwrite what we cannot read
}

function writeJson(file, obj, why) {
  return write(file, JSON.stringify(obj, null, 2) + '\n', why);
}

function addLine(file, line, why) {
  const old = existsSync(file) ? readFileSync(file, 'utf8') : '';
  if (old.split(/\r?\n/).some((l) => l.trim() === line)) return false;
  const sep = old && !old.endsWith('\n') ? '\n' : '';
  return write(file, `${old}${sep}${line}\n`, why);
}

function ignored(top, rel) {
  try {
    execFileSync('git', ['-C', top, 'check-ignore', '-q', rel], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// Step 1
const repo = resolveRepo(process.cwd());
if (!repo) {
  console.error('eigengrau wiki-init: not inside a git repository.');
  process.exit(1);
}
const { top, main, wiki, commonDir } = repo;
const vars = {
  REPO_NAME: path.basename(main),
  DATE: new Date().toISOString().slice(0, 10),
  WIKI_PATH: wiki,
};

// Step 2: the Wiki tree. Missing pieces are created; existing files are never touched.
const created = !existsSync(wiki);
for (const d of WIKI_DIRS) {
  const dir = path.join(wiki, d);
  if (!existsSync(dir)) {
    changes.push(`create ${dir}/`);
    if (!dryRun) mkdirSync(dir, { recursive: true });
  }
}
for (const [tpl, dest] of Object.entries(WIKI_FILES)) {
  const file = path.join(wiki, dest);
  if (!existsSync(file)) write(file, fill(readFileSync(path.join(TEMPLATES, tpl), 'utf8'), vars));
}
const exclude = path.join(commonDir, 'info', 'exclude');
addLine(exclude, '/.wiki/', 'ignore the Wiki in every worktree');

// Step 3: per-checkout settings, merged, never dropping keys.
const localSettings = path.join(top, '.claude', 'settings.local.json');
const settings = readJson(localSettings);
settings.autoMemoryDirectory = `${wiki}/memory`;
settings.enabledPlugins = { ...(settings.enabledPlugins || {}), [pluginKey]: true };
writeJson(localSettings, settings, 'autoMemoryDirectory, enabledPlugins');
if (!ignored(top, '.claude/settings.local.json')) {
  addLine(exclude, '.claude/settings.local.json', 'keep git status clean');
}

// Step 4: the MEMORY.md header on top, existing index lines kept below it.
const header = fill(readFileSync(path.join(TEMPLATES, 'MEMORY-header.md'), 'utf8'), vars).trimEnd();
const memoryFile = path.join(wiki, 'memory', 'MEMORY.md');
const memory = existsSync(memoryFile) ? readFileSync(memoryFile, 'utf8') : '';
let body = memory;
const s = memory.indexOf(HEADER_START);
const e = memory.indexOf(HEADER_END);
if (s >= 0 && e > s) body = memory.slice(0, s) + memory.slice(e + HEADER_END.length);
body = body.replace(/^\s+/, '');
write(memoryFile, body ? `${header}\n\n${body}` : `${header}\n`, 'MEMORY.md header');

// Step 5 (only with consent): autoCompactWindow at user scope.
const userSettingsFile = path.join(os.homedir(), '.claude', 'settings.json');
const userSettings = readJson(userSettingsFile);
if (flag('--user-compact') && userSettings.autoCompactWindow !== COMPACT_WINDOW) {
  userSettings.autoCompactWindow = COMPACT_WINDOW;
  writeJson(userSettingsFile, userSettings, `autoCompactWindow ${COMPACT_WINDOW}`);
}

// Step 6 (only with consent): the "## Agent skills" block in the root CLAUDE.md.
const claudeMd = path.join(main, 'CLAUDE.md');
const claudeText = existsSync(claudeMd) ? readFileSync(claudeMd, 'utf8') : null;
const hasAgentSkills = claudeText !== null && /^## Agent skills\s*$/m.test(claudeText);
if (flag('--claude-md') && !hasAgentSkills) {
  const block = [
    '## Agent skills',
    '',
    'Issues, specs and tickets are local markdown in the private Eigengrau Wiki; see `.wiki/agents/issue-tracker.md`. Domain docs are single-context (`GLOSSARY.md`, `docs/adr/`), plus the Ledger; see `.wiki/agents/domain.md`. Without a Wiki, fall back to the skills\' default tracker.',
    '',
  ].join('\n');
  const old = claudeText || '';
  write(claudeMd, `${old}${old && !old.endsWith('\n') ? '\n' : ''}${old ? '\n' : ''}${block}`, '## Agent skills block');
}

const report = {
  main,
  checkout: top,
  wiki,
  wikiCreated: created,
  dryRun,
  changes,
  pending: {
    userAutoCompactWindow: userSettings.autoCompactWindow === COMPACT_WINDOW ? 'set' : `ask (current: ${userSettings.autoCompactWindow ?? 'unset'})`,
    claudeMdAgentSkills: hasAgentSkills || flag('--claude-md') ? 'present' : claudeText === null ? 'ask (no root CLAUDE.md)' : 'ask',
  },
  existingMaterial: ['.claude/ashura', '.claude/pipeline', '.claude/sonny-boy', '.claude/handoff', '.scratch', 'docs/plans', 'docs/wayfinder', 'docs/claude']
    .filter((p) => existsSync(path.join(main, p)) && statSync(path.join(main, p)).isDirectory() && readdirSync(path.join(main, p)).length),
};
console.log(JSON.stringify(report, null, 2));
