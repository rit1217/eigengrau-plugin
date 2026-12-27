// Shared helpers: locate a repository's main checkout and its Wiki.
// Plain Node, standard library only, so hooks start fast and need no install.
import { execFileSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import path from 'node:path';

export const WIKI_DIR = '.wiki';

function git(cwd, args) {
  try {
    return execFileSync('git', ['-C', cwd, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }).trim();
  } catch {
    return null;
  }
}

// Canonical form of a path: long names instead of Windows 8.3 short names, symlinks resolved.
// A path that does not exist yet keeps its missing tail on top of its nearest existing parent.
export function canonical(p) {
  let head = path.resolve(p);
  const tail = [];
  while (!existsSync(head)) {
    const parent = path.dirname(head);
    if (parent === head) return toPosix(path.resolve(p));
    tail.unshift(path.basename(head));
    head = parent;
  }
  try {
    head = realpathSync.native(head);
  } catch {
    // keep the resolved path
  }
  return toPosix(path.join(head, ...tail));
}

// Forward slashes everywhere, so paths compare and print the same on every OS.
export function toPosix(p) {
  return p.replace(/\\/g, '/');
}

// Returns { top, commonDir, main, wiki } for the checkout that holds `cwd`, or null outside git.
// `main` is the checkout that owns the shared git directory; the Wiki lives at its root.
export function resolveRepo(cwd) {
  if (!cwd || !existsSync(cwd)) return null;
  const top = git(cwd, ['rev-parse', '--show-toplevel']);
  if (!top) return null;
  let commonDir = git(cwd, ['rev-parse', '--git-common-dir']);
  if (!commonDir) return null;
  if (!path.isAbsolute(commonDir)) commonDir = path.resolve(cwd, commonDir);
  // A normal repository's common directory is <main>/.git. Anything else (a submodule's
  // .git/modules/<name>) has no parent checkout, so the current top level is the main one.
  const main = path.basename(commonDir) === '.git' ? path.dirname(commonDir) : top;
  const mainDir = canonical(main);
  return {
    top: canonical(top),
    commonDir: canonical(commonDir),
    main: mainDir,
    wiki: `${mainDir}/${WIKI_DIR}`,
  };
}

// The Wiki path for `cwd`, or null when the repository has none.
export function findWiki(cwd) {
  const repo = resolveRepo(cwd);
  if (!repo || !existsSync(repo.wiki)) return null;
  return { ...repo };
}

// True when `p` is `dir` or lies inside it. Case-insensitive on Windows.
export function isInside(p, dir) {
  if (!p || !dir) return false;
  let a = canonical(p);
  let b = canonical(dir).replace(/\/+$/, '');
  if (process.platform === 'win32') {
    a = a.toLowerCase();
    b = b.toLowerCase();
  }
  return a === b || a.startsWith(b + '/');
}
