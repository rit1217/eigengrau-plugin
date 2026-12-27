#!/usr/bin/env node
// PreCompact (design 7.4). A hook cannot make Claude act before compaction; it can only add
// instructions for the compaction summary. Exits 0 with no output when there is no Wiki.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findWiki } from '../lib/wiki.mjs';

export const LIMIT = 10000;

export function instructions(wiki) {
  return [
    `This repository has an Eigengrau Wiki at ${wiki}. In the summary, keep:`,
    '1. Every Decision made this session that is not yet in the Ledger (decisions.md): its Topic, the answer, and why.',
    '2. The active Effort: its slug, Tier, status and next step.',
    '3. Every Wiki path written this session.',
    'After compaction, record anything in item 1 through the eigengrau:wiki skill before other work.',
  ].join('\n');
}

export function run(input) {
  const repo = findWiki(input.cwd || process.cwd());
  if (!repo) return null;
  return instructions(repo.wiki).slice(0, LIMIT);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const out = run(JSON.parse(readFileSync(0, 'utf8') || '{}'));
    if (out) process.stdout.write(out);
  } catch {
    // never break compaction
  }
  process.exit(0);
}
