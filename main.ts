// Entry program for the make.fun bounty "Boost make.fun's newest posts on X".
//
// The entry itself is the four quote posts on X listed in POSTS.json (each one
// quoting a different @makefunai post, all from @gndrngaz17). This program does
// the one mechanical job the grader needs: it hands that list to the grader by
// writing it into the output directory. Nothing here is scored — the house reads
// POSTS.json from the repository and the posts' counts from X — so the program
// stays deliberately small, deterministic and free of network or clock use.
//
// How the grader runs it (from the kit's AGENT.md):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// It must finish with exit code 0. Outside the grader, MAKEFUN_BOT_DIR and
// MAKEFUN_OUTPUT_DIR stand in for /bot and /output.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// The repository root the grader mounts read-only, and the output directory
// the grader collects. Both come from the environment so the same file works
// in the grader and on a developer machine.
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POSTS_FILE = 'POSTS.json';

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Read the list exactly as the repository ships it. The raw text is kept and
// written out unchanged, so what the grader receives is byte-identical to
// what was submitted — no reformatting, no reordering, no dropped entries.
const sourcePath = join(BOT_DIR, POSTS_FILE);
let raw: string;
try {
  raw = readFileSync(sourcePath, 'utf8');
} catch (err) {
  fail(`could not read ${sourcePath}: ${(err as Error).message}`);
}

// A malformed list must fail loudly here, never silently hand the grader an
// empty or broken file: the entry is refused if POSTS.json names no post, so
// refuse to produce output instead of producing the wrong output.
let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}
if (
  typeof parsed !== 'object' ||
  parsed === null ||
  !Array.isArray((parsed as { posts?: unknown }).posts) ||
  (parsed as { posts: unknown[] }).posts.length === 0 ||
  (parsed as { posts: unknown[] }).posts.some((p) => typeof p !== 'string')
) {
  fail('POSTS.json must hold {"posts": [...]} with at least one post address');
}

// Every address must be a post address on X, in one of the shapes the house
// reads (https://x.com/<handle>/status/<id>, the same on twitter.com, or
// /i/web/status/<id>): the gate reads each one from X, so an address in
// another shape would be refused. Catch that here, while the entry can still
// be fixed, instead of shipping a list the house rejects.
const POST_ADDRESS =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/(i\/web\/status\/\d+|[^/]+\/status\/\d+)(\/.*)?$/;
for (const address of (parsed as { posts: string[] }).posts) {
  if (!POST_ADDRESS.test(address)) {
    fail(`not an X post address: ${address}`);
  }
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  writeFileSync(join(OUTPUT_DIR, POSTS_FILE), raw);
} catch (err) {
  fail(`could not write ${join(OUTPUT_DIR, POSTS_FILE)}: ${(err as Error).message}`);
}
