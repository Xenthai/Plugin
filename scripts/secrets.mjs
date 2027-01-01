import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path/posix";
import { fileURLToPath } from "node:url";

const CONFIG = "gate.config.json";
const BASE = "origin/main";
const MESSAGE = "(its message)";
const NO_COMMIT = /^0+$/;
/** Only formats that a provider issues: a vague pattern would be ignored after its tenth false alarm. */
const KINDS = {
  "private key": /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----(?:\\n|\s)*[A-Za-z0-9+/=]{40,}/g,
  Anthropic: /\bsk-ant-[A-Za-z0-9_-]{32,}/g,
  OpenAI: /\bsk-(?:proj|svcacct|admin)-[A-Za-z0-9_-]{32,}/g,
  GitHub: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})/g,
  Cloudflare: /\bcf(?:ut|at|k)_[A-Za-z0-9]{36,}/g,
  "Google client": /\bGOCSPX-[A-Za-z0-9_-]{20,}/g,
  "Google key": /\bAIza[A-Za-z0-9_-]{35}\b/g,
  AWS: /\b(?:AKIA|ASIA)[A-Z2-7]{16}\b/g,
  Meta: /\bEAA[A-Za-z0-9]{80,}/g,
  "Mercado Pago": /\bAPP_USR-\d{10,}-\d{6}-[0-9a-f]{32}-\d+\b/g,
  Stripe: /\b(?:sk|rk)_live_[A-Za-z0-9]{20,}/g,
  Slack: /\bxox[abeprs]-[A-Za-z0-9-]{20,}/g,
  npm: /\bnpm_[A-Za-z0-9]{36}\b/g,
  ElevenLabs: /\bsk_[0-9a-f]{48}\b/g,
};

/** What names a find without showing it: the same text gives the same mark, and the text cannot be read from it. */
export const mark = (value) => createHash("sha256").update(value).digest("hex").slice(0, 16);

/** Every credential in a text, as its kind and its mark; a value made of one repeated character is an example. */
export function credentials(text) {
  return Object.entries(KINDS).flatMap(([kind, pattern]) =>
    [...text.matchAll(pattern)]
      .map(([value]) => value)
      .filter((value) => !/(.)\1{11}/.test(value))
      .map((value) => ({ kind, mark: mark(value) })),
  );
}

/** What each commit added, by file. A secret that a later commit deletes was still published with the branch. */
export function additions(log) {
  const found = new Map();
  let commit = "";
  let file = "";
  let header = false;
  for (const line of log.split("\n")) {
    if (line.startsWith("\0")) {
      commit = line.slice(1, 10);
      file = MESSAGE;
      header = false;
    } else if (line.startsWith("diff --git ")) {
      header = true;
      file = "";
    } else if (header && line.startsWith("+++ "))
      file = line
        .slice(4)
        .replace(/^"?b\//, "")
        .replace(/"$/, "");
    else if (line.startsWith("@@")) header = false;
    else if (!header && (file === MESSAGE || line.startsWith("+"))) {
      const key = `${commit} ${file}`;
      const lines = found.get(key);
      const text = file === MESSAGE ? line : line.slice(1);
      if (lines) lines.push(text);
      else found.set(key, [text]);
    }
  }
  return [...found].map(([where, lines]) => ({ where, text: lines.join("\n") }));
}

function report(sources, allowed) {
  const seen = new Set();
  for (const { where, text } of sources)
    for (const found of credentials(text)) {
      if (allowed.has(found.mark) || seen.has(`${where}${found.mark}`)) continue;
      seen.add(`${where}${found.mark}`);
      console.error(`secrets: ${found.kind} credential in ${where} (mark ${found.mark}).`);
    }
  if (!seen.size) return true;
  console.error(
    "secrets: take it out of the commit itself, not in a later one. If it was pushed, it is no longer secret:",
  );
  console.error(
    "  tell the owner to rotate it. Test data that is no credential goes by its mark in «secrets.allow» of",
  );
  console.error(`  ${CONFIG}, with the reason in the commit message.`);
  return false;
}

function main(args) {
  const root = dirname(dirname(fileURLToPath(import.meta.url).replaceAll("\\", "/")));
  const git = (...command) => execFileSync("git", command, { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 });
  const config = join(root, CONFIG);
  const allowed = new Set(existsSync(config) ? (JSON.parse(readFileSync(config, "utf8")).secrets?.allow ?? []) : []);
  if (args.includes("--all")) {
    const files = git("ls-files", "-z")
      .split("\0")
      .filter((file) => file && existsSync(join(root, file)));
    const ok = report(
      files.map((file) => ({ where: file, text: readFileSync(join(root, file), "latin1") })),
      allowed,
    );
    if (ok) console.log(`secrets: none in ${files.length} files.`);
    return ok;
  }
  const pushed = args.includes("--push")
    ? readFileSync(0, "utf8")
        .split("\n")
        .flatMap((line) => line.split(" ")[1] ?? [])
    : ["HEAD"];
  const tips = pushed.filter((commit) => !NO_COMMIT.test(commit));
  if (!tips.length) return true;
  const known = git("for-each-ref", "--format=%(refname)", `refs/remotes/${BASE}`).trim() ? [`^${BASE}`] : [];
  const log = git("log", "-p", "--unified=0", "--no-color", "--no-ext-diff", "--format=%x00%H%n%B", ...tips, ...known);
  const ok = report(additions(log), allowed);
  if (ok) console.log("secrets: none in what this branch adds.");
  return ok;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main(process.argv.slice(2)) ? 0 : 1;
  } catch (error) {
    console.error(`secrets: could not run: ${error.message}`);
    process.exitCode = 1;
  }
}
