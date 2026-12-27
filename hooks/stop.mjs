#!/usr/bin/env node
// Safety net (design 7.3). At the end of a turn, block once when work happened since the
// last Wiki write and nothing was recorded. Every error path exits 0: the hook must never
// break a session.
import { readFileSync, writeFileSync, mkdirSync, existsSync, openSync, readSync, closeSync, fstatSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findWiki, isInside } from '../lib/wiki.mjs';

export const PLANNING_SKILLS = new Set(['grilling', 'grill-with-docs', 'to-spec', 'wayfinder', 'domain-modeling']);
export const TURN_LIMIT = 3;
export const BLOCK_REASON =
  'Record this work in the Wiki: log.md, effort.md status, and the Ledger if anything was decided. ' +
  'Load eigengrau:wiki first. If nothing is worth recording, say so and stop.';

const FILE_TOOLS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const SHELL_TOOLS = new Set(['Bash', 'PowerShell']);
// A shell command that writes: redirection, tee, in-place sed, copy, move, mkdir, touch, Set-Content.
const SHELL_WRITE = /(>{1,2}|\btee\b|\bsed\s+-i|\bcp\b|\bmv\b|\bmkdir\b|\btouch\b|\b(Set|Add|Out)-(Content|File)\b|\bNew-Item\b|\bCopy-Item\b|\bMove-Item\b)/i;
const GIT_COMMIT = /\bgit\b(\s+-C\s+("[^"]*"|\S+))?\s+commit\b/;

function skillBase(name) {
  return String(name || '').replace(/^\//, '').split(':').pop().trim();
}

// A real user prompt: not a tool result, not injected meta text, not a local command echo.
function userPromptText(entry) {
  if (entry.type !== 'user' || entry.isMeta || entry.isSidechain) return null;
  const c = entry.message && entry.message.content;
  let text = null;
  if (typeof c === 'string') text = c;
  else if (Array.isArray(c)) {
    if (c.some((b) => b && b.type === 'tool_result')) return null;
    const t = c.filter((b) => b && b.type === 'text').map((b) => b.text);
    if (!t.length) return null;
    text = t.join('\n');
  }
  if (text === null) return null;
  const s = text.trimStart();
  if (s.startsWith('<local-command-') || s.startsWith('<task-notification>') || s.startsWith('[Request interrupted')) return null;
  return text;
}

// Classify transcript entries since the marker. Pure, so tests can call it directly.
export function analyze(entries, { wiki, repoDirs }) {
  const out = { wikiWrite: false, repoChange: false, planningSkill: null, userTurns: 0 };
  for (const e of entries) {
    const prompt = userPromptText(e);
    if (prompt !== null) {
      out.userTurns += 1;
      const m = prompt.match(/<command-name>\s*\/?([^<\s]+)\s*<\/command-name>/);
      if (m && PLANNING_SKILLS.has(skillBase(m[1]))) out.planningSkill = skillBase(m[1]);
      continue;
    }
    if (e.type !== 'assistant' || e.isSidechain) continue;
    const content = e.message && Array.isArray(e.message.content) ? e.message.content : [];
    for (const b of content) {
      if (!b || b.type !== 'tool_use') continue;
      const input = b.input || {};
      if (FILE_TOOLS.has(b.name)) {
        const p = input.file_path || input.notebook_path;
        if (!p) continue;
        if (isInside(p, wiki)) out.wikiWrite = true;
        else if (repoDirs.some((d) => isInside(p, d))) out.repoChange = true;
      } else if (SHELL_TOOLS.has(b.name)) {
        const cmd = String(input.command || '');
        if (/\.wiki[\\/]/.test(cmd) && SHELL_WRITE.test(cmd)) out.wikiWrite = true;
        if (GIT_COMMIT.test(cmd)) out.repoChange = true;
      } else if (b.name === 'Skill') {
        const s = skillBase(input.skill || input.name);
        if (PLANNING_SKILLS.has(s)) out.planningSkill = s;
      }
    }
  }
  return out;
}

export function decide(a) {
  if (a.wikiWrite) return { block: false, moveMarker: true };
  const why = a.repoChange || a.planningSkill || a.userTurns >= TURN_LIMIT;
  return why ? { block: true, moveMarker: true } : { block: false, moveMarker: false };
}

function stateDir() {
  const base = process.env.CLAUDE_PLUGIN_DATA || path.join(os.tmpdir(), 'eigengrau-plugin-data');
  return path.join(base, 'sessions');
}

function loadOffset(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8')).offset || 0;
  } catch {
    return 0;
  }
}

// Read complete lines from `offset`. Returns parsed entries and the offset after the last full line.
function readFrom(transcript, offset) {
  const fd = openSync(transcript, 'r');
  try {
    const size = fstatSync(fd).size;
    if (offset > size) offset = 0; // transcript was replaced or truncated
    const buf = Buffer.alloc(size - offset);
    readSync(fd, buf, 0, buf.length, offset);
    const end = buf.lastIndexOf(0x0a);
    if (end < 0) return { entries: [], next: offset };
    const entries = [];
    for (const line of buf.subarray(0, end).toString('utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        entries.push(JSON.parse(line));
      } catch {
        // a malformed line is skipped, not fatal
      }
    }
    return { entries, next: offset + end + 1 };
  } finally {
    closeSync(fd);
  }
}

export function run(input) {
  if (input.stop_hook_active) return null;
  const repo = findWiki(input.cwd || process.cwd());
  if (!repo) return null;
  const transcript = input.transcript_path;
  if (!transcript || !existsSync(transcript) || !input.session_id) return null;

  const dir = stateDir();
  const stateFile = path.join(dir, `${String(input.session_id).replace(/[^\w.-]/g, '_')}.json`);
  const { entries, next } = readFrom(transcript, loadOffset(stateFile));
  const a = analyze(entries, { wiki: repo.wiki, repoDirs: [repo.top, repo.main] });
  const d = decide(a);
  if (d.moveMarker) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(stateFile, JSON.stringify({ offset: next, updated: new Date().toISOString() }));
  }
  return d.block ? { decision: 'block', reason: BLOCK_REASON } : null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const input = JSON.parse(readFileSync(0, 'utf8') || '{}');
    const result = run(input);
    if (result) process.stdout.write(JSON.stringify(result));
  } catch {
    // never break the session
  }
  process.exit(0);
}
