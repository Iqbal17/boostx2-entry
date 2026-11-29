// Boost make.fun's newest posts on X — entry program.
// Copies POSTS.json from this repository's root into the output
// directory, byte for byte, so the house can read the listed posts.
// No network, no wall clock, stdlib only. Deterministic: every run
// writes the exact same bytes and exits 0.
//
// Before copying, the list is checked against the shape the house
// expects, so a malformed POSTS.json fails here with a plain message
// instead of being copied blindly and refused later.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// One post address as X shows it: x.com or twitter.com (with or
// without www. / mobile.), /status/<digits> or /i/web/status/<digits>,
// an optional query or fragment after it is read past.
const POST_URL =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/([A-Za-z0-9_]+)\/(status|i\/web\/status)\/(\d+)(\?[^\s#]*)?(#[^\s]*)?$/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function main(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(repoRoot, "POSTS.json");

  let raw: string;
  try {
    raw = readFileSync(sourcePath, "utf8");
  } catch {
    fail("could not read POSTS.json at the repository root");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw!);
  } catch {
    fail("POSTS.json is not valid JSON");
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !("posts" in parsed) ||
    !Array.isArray((parsed as { posts: unknown }).posts)
  ) {
    fail('POSTS.json must be an object with a "posts" array');
  }
  const posts = (parsed as { posts: unknown[] }).posts;

  if (posts.length < 1 || posts.length > 4) {
    fail(`POSTS.json must list 1 to 4 posts, found ${posts.length}`);
  }

  const seen = new Set<string>();
  for (const post of posts) {
    if (typeof post !== "string" || !POST_URL.test(post)) {
      fail(`not a valid X post address: ${String(post)}`);
    }
    // The same post named twice (in any address form) counts once,
    // so catch an exact duplicate here while the list is still ours.
    const id = POST_URL.exec(post)![5];
    if (seen.has(id)) {
      fail(`post id ${id} is listed more than once`);
    }
    seen.add(id);
  }

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outputDir, { recursive: true });
  copyFileSync(sourcePath, join(outputDir, "POSTS.json"));
}

main();
