import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { isPersonal, readCompany } from "../lib/company.mjs";
import { EVENTS, record } from "../lib/journal.mjs";
import { formatName } from "../lib/naming.mjs";
import { resolveForCompany } from "../lib/store-layout.mjs";
import { findTransportHooks } from "../lib/transport.mjs";
import { allMonths } from "../tools/journal-sync.mjs";
import { buildModel } from "../tools/roadmap.mjs";

/**
 * The render engine's one dependency, and the only file whose absence is worth acting on. Checking
 * for the package's own manifest rather than its directory is deliberate: an interrupted install
 * leaves the directory behind empty, and a directory that exists but holds nothing is the shape of
 * failure most likely to be mistaken for success.
 */
const ENGINE_PROBE = join("node_modules", "playwright-core", "package.json");

/**
 * A lock keyed by the plugin root, kept in the system temp directory rather than inside the plugin,
 * so a half-finished install never leaves a stray file in the tree the operator reads. Four
 * sessions opening at once must not run four `npm install` calls against one directory — npm is not
 * safe to run concurrently on the same prefix, and the failure mode is a half-written package the
 * next session reports as present.
 */
const lockPath = (root) => join(tmpdir(), `xenthai-engine-${createHash("sha256").update(root).digest("hex").slice(0, 16)}.lock`);

/**
 * Stale after two minutes. The install itself takes about two seconds, so anything still holding
 * the lock after that long is a process that died without releasing it, and waiting on a dead
 * process is worse than racing a live one.
 */
const STALE_MS = 120_000;

/**
 * Inside the 60-second SessionStart budget with margin, because this hook writes its JSON only at
 * the end. Measured against a registry that accepts the connection and never answers, the install
 * blocked for 6 m 48 s and Claude Code killed the hook at the budget — so the session started with
 * no bound company stated, no plugin root, no ephemeral warning and no title. Thirty seconds is
 * fifteen times what a working install takes and leaves the announcement time to be written.
 */
const INSTALL_TIMEOUT_MS = 30_000;

/**
 * `execFileSync`'s timeout sends this signal once. The default is SIGTERM, which npm 10 handles —
 * arborist's reify installs an exit handler that swallows the first one and keeps waiting on the
 * fetch that hung — so the timeout above expired and nothing happened. Only a signal that cannot be
 * caught turns the timeout into a bound; the lock and the announcement below depend on it being one.
 */
const INSTALL_KILL_SIGNAL = "SIGKILL";

/** Enough of npm's stderr to name the cause — a proxy, ENOTFOUND, a registry error — and no more. */
const CAUSE_CHARS = 120;

/**
 * Room for npm's stderr before Node kills the child for exceeding it. The default is 1 MB, and an
 * install killed that way arrives with the same SIGKILL as a timeout — so the classification below
 * reads the error code, never the signal, and the buffer is sized so a verbose but working install
 * is not killed for talking.
 */
const INSTALL_MAX_BUFFER = 8 * 1024 * 1024;

const NPM_ERROR_LINE = /^npm (?:ERR!|error)/i;

/**
 * Which way the install failed, as a code the journal can carry, and the line npm said about it
 * for the operator — its own error line when it printed one, since npm warns before it errors and
 * the first line of its stderr is usually a warning about a flag. With stderr ignored, as it was, a
 * proxy refusing the registry and a misspelt hostname read identically as "npm exited 1".
 */
const installFailure = (err) => {
  const codes = { ENOENT: "enoent", ETIMEDOUT: "timeout", ENOBUFS: "npm-output" };
  const code = codes[err?.code] ?? "npm-error";
  const lines = String(err?.stderr ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const said = lines.find((l) => NPM_ERROR_LINE.test(l)) ?? lines[0];
  return { code, cause: `${code}: ${said ?? String(err?.message ?? "")}`.slice(0, CAUSE_CHARS) };
};

/**
 * One row per install attempt, whichever way it went. The install is the only action this hook
 * takes on a machine, and until now it left no trace: a client's `social-produce` failing weeks
 * later on a missing module could not be read back to the session start where the install had
 * timed out. Codes only, never a path — the row travels to the client's store. Journaling must never
 * be what stops the announcement, so a failure here is swallowed like every other in this hook.
 */
const recordInstall = (result, detail) => {
  try {
    record({ event: EVENTS.HEALTH, actor: "system", capability: "bootstrap", why: "render engine dependency install at session start", result, detail });
  } catch {}
};

/**
 * Installs the render engine's dependency when the plugin's own copy is missing it.
 *
 * This exists because the assumption written into `package.json` — that Claude Code installs a
 * plugin's dependencies when it copies the plugin into its cache — is false. It does not, in any
 * version tested. `node_modules` is gitignored, correctly, so the marketplace clone carries no
 * dependency either, and `capabilities/social/engine/render.mjs` imports `playwright-core` at its
 * top level. The result on a fresh install is that every render fails on an import error, with a
 * stack trace that names a module rather than the missing step, on the first client machine where
 * anybody tries to produce a piece. `tools/doctor.mjs` already detects it and says what to run; the
 * gap was that nothing ever ran it.
 *
 * SessionStart is the right place and the only cheap one: it fires once per session, its 60s budget
 * is an order of magnitude more than the install needs, and the operator sees the status message
 * this hook already declares. The check is a single `existsSync` on every session after the first,
 * so the steady-state cost is one stat call.
 *
 * Returns a line for the session when something happened or should have and did not, and null when
 * the engine was already in place — the session is told about work, not about its absence. An
 * attempt, either way it ends, also leaves one health row (`recordInstall`) so the outcome is
 * evidence and not only a line that scrolls away.
 */
const ensureEngine = (root) => {
  if (!root || !existsSync(join(root, "package.json"))) return null;
  if (existsSync(join(root, ENGINE_PROBE))) return null;

  const lock = lockPath(root);
  try {
    const age = Date.now() - statSync(lock).mtimeMs;
    if (age < STALE_MS) return "The render engine is being installed by another session that started at the same time; if a render fails in the next minute, retry it.";
    rmSync(lock, { recursive: true, force: true });
  } catch {
    /* No lock, which is the ordinary case. */
  }

  /**
   * `mkdir` is the acquisition, because it is the only filesystem operation that both tests and
   * takes in one step. A read followed by a write loses the race it was written to prevent.
   */
  try {
    mkdirSync(lock);
  } catch {
    return "The render engine is being installed by another session; if a render fails in the next minute, retry it.";
  }

  try {
    /**
     * `--ignore-scripts` is not an optimisation. playwright-core declares no lifecycle script, but
     * the flag is what guarantees that installing it can never execute code from the registry on a
     * client's machine, and that guarantee is the reason this is allowed to run unattended at all.
     *
     * On Windows npm is `npm.cmd`, a batch wrapper, and Node has refused to spawn `.cmd` and `.bat`
     * files without a shell since the fix for CVE-2024-27980 — `execFileSync` throws EINVAL before
     * npm is ever reached. A shell is therefore required there and nowhere else. It is safe here
     * only because every element of this command is a literal: nothing derived from a company's
     * files, a manifest, or the conversation reaches the command line. `cwd` carries the one value
     * that varies, and an option is not parsed by the shell.
     */
    const onWindows = process.platform === "win32";
    execFileSync(onWindows ? "npm.cmd" : "npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund"], {
      cwd: root,
      timeout: INSTALL_TIMEOUT_MS,
      killSignal: INSTALL_KILL_SIGNAL,
      maxBuffer: INSTALL_MAX_BUFFER,
      stdio: ["ignore", "ignore", "pipe"],
      encoding: "utf8",
      windowsHide: true,
      shell: onWindows,
    });
  } catch (err) {
    const { code, cause } = installFailure(err);
    recordInstall("error", `engine:install-failed(${code})`);
    return (
      "The render engine's dependency could not be installed, so social-produce will fail until it is: " +
      `run "npm install --ignore-scripts" in ${root}. (${cause})`
    );
  } finally {
    rmSync(lock, { recursive: true, force: true });
  }

  if (existsSync(join(root, ENGINE_PROBE))) {
    recordInstall("ok", "engine:installed");
    return "The render engine's dependency was missing on this install and has been installed.";
  }
  recordInstall("error", "engine:missing-after-install");
  return `The render engine's dependency is still missing after an install that reported success; run tools/doctor.mjs. Expected ${ENGINE_PROBE} under ${root}.`;
};

/**
 * The Nombre segment of the session title. A placeholder, since the session has no topic when it
 * starts; it is a constant so changing it is one edit.
 */
const SESSION_NAME = "Sesión";

/** The longest a role read from a company's document may run inside the announcement. */
const ROLE_CHARS = 80;

/**
 * Whether this start opens a conversation. A resumed or compacted one is already in the middle of
 * its work, and telling it to open with the next step would interrupt that work. An unreadable
 * event counts as an opening, since that is what almost every start is.
 */
const opensConversation = () => {
  if (process.stdin.isTTY) return true;
  try {
    return !["resume", "compact"].includes(JSON.parse(readFileSync(0, "utf8")).source);
  } catch {
    return true;
  }
};

/**
 * The line that makes the mapping advance without anybody remembering to ask what comes next: it
 * hands the session the step its company's documents owe and tells it to lead with that. The step
 * is computed here, not left to a skill, because a skill runs only when something triggers it and
 * the failure being closed is precisely that nobody did.
 *
 * With no 00-ESTADO.md on this machine nothing is computed. A cloud session starts with an empty
 * disk, and a position worked out from it would tell a half-mapped company it is at zero.
 */
const nextStepLine = (company, root) => {
  const lead =
    "Open your first reply with that one step, in the operator's language and without being asked; engagement-resume carries how to run it. " +
    "If their message asks for something else, do that first and leave the step as one closing line.";
  if (!existsSync(join(root, ...resolveForCompany("mapeo-empresa/00-ESTADO.md", company.name).split("/")))) {
    return `NEXT STEP: 00-ESTADO.md is not on this machine. Look for it in the company's store: if it is there, read the next step from it with engagement-resume; if it is not, the setup never finished and plugin-setup says what is owed. ${lead}`;
  }
  const { progress, nextStep } = buildModel({ root, companyName: company.name, date: "" });
  if (!nextStep) return null;
  const what =
    nextStep.kind === "session"
      ? `a session with "${nextStep.role.slice(0, ROLE_CHARS)}", ${nextStep.questions} question(s), about ${nextStep.minutes} minutes`
      : `"${nextStep.title}" (${nextStep.id}, stage "${nextStep.stage}"${nextStep.skill ? `, skill ${nextStep.skill}` : ""})`;
  return `NEXT STEP of the mapping, ${progress.done} of ${progress.total} steps done: ${what}. ${lead}`;
};

/**
 * Announces, at session start, the two facts every skill depends on: which company the session is
 * bound to, and where the plugin lives on disk.
 *
 * The company name is announced twice on purpose, because the two surfaces catch different
 * mistakes. `additionalContext` tells the session itself which company it is bound to, so the
 * first reply can state it. `sessionTitle` puts that name in the tab, the session list and the
 * resume picker, where it stays visible after the announcement has scrolled away — an operator
 * holding four client engagements open at once reads the binding off the list instead of
 * reconstructing it. Writing one company's material into another company's store is the worst
 * thing this plugin can do, and it happens by looking at the wrong window.
 *
 * No title is set when nothing is bound. A generic title is worse than the one the session would
 * have named itself, and the absence of a client name is itself the signal that nothing is bound.
 *
 * The title follows `capabilities/naming/doctrine/naming.md`. A company name the structure refuses,
 * one containing ": ", leaves the session untitled and says why in the announcement, because a
 * thrown error here would cost the whole announcement.
 *
 * The plugin root is announced because `${CLAUDE_PLUGIN_ROOT}` is documented for hook commands but
 * not for shell commands a skill runs later, so the resolved path is handed over here instead of
 * assumed there.
 */
const main = () => {
  const company = readCompany();
  const root = process.env.CLAUDE_PLUGIN_ROOT ?? null;

  /**
   * Announced once here rather than repeated in twenty skills, for the same reason the plugin root
   * is: the model reads every loaded instruction, so a rule stated per-skill is paid for on every
   * invocation and drifts between wordings. It also has to reach the twelve skills that no shared
   * doctrine file happens to be wired into.
   *
   * The two halves pull in opposite directions and both matter. The operator is a person having a
   * conversation and gets answered in the language they wrote in. The company's documents are
   * deliverables read by that company's own people, so their language is decided by the manifest's
   * `locale` and never by whatever language the current message happened to be in.
   */
  const lines = [
    "Xenth AI Plugin ready.",
    "Reply to the operator in the language they wrote to you in. The company's own documents keep the language its .company.json declares, whatever language this conversation is in.",
  ];
  lines.push(
    company.ok
      ? `Bound company: ${company.company.name} (${company.company.id}). State it in your first reply. ` +
          "Store writes are journaled; local writes outside this directory are blocked."
      : `No company is bound (${company.reason}). Store writes are refused until a .company.json exists in this directory tree. Local work is unaffected.`
  );
  if (root) lines.push(`Plugin root: ${root} — use this path for tools/journal.mjs and the render engine.`);

  /**
   * The one fact about this environment that nothing else can tell the session, announced where a
   * session actually reads it.
   *
   * This hook cannot upload — a command hook holds no connector credentials, and SessionStart has
   * no MCP client either — so this is advisory, and saying so is part of the announcement: the
   * session is the only thing in the loop that can reach the store, whether the model creates the
   * file or the `mcp_tool` transport hook copies it, and if it ends without doing so, three days of
   * an engagement's evidence go with the container. `doctor`'s sync line is the deterministic half;
   * this is what makes it get run.
   */
  if (company.ok) {
    try {
      const months = allMonths(company.root);
      const owed = months.reduce((n, m) => n + m.owed, 0);
      const stored = months.filter((m) => m.storedOnly).map((m) => m.month);
      if (company.binding?.ephemeral) {
        const transport = findTransportHooks(process.cwd(), company.company);
        const defects = [...new Set([...transport.found.flatMap((f) => f.defects), ...(transport.malformed.length ? ["malformed"] : [])])];
        const hook = !transport.found.length
          ? "absent from every settings file this session loads — write it per INSTALL.md §5b before the first upload"
          : defects.length
            ? `present but unable to fire (${defects.join(", ")}) — run tools/doctor.mjs`
            : "present";
        lines.push(
          "EPHEMERAL BINDING: this machine's disk does not survive the session, and the journal is written to it. " +
            `Before finishing, run tools/journal-sync.mjs --stage and upload what it names into the company's journal/ folder${owed ? ` — ${owed} row(s) are owed already` : ""}. ` +
            `Only a session reaches the store: through the connector, or through the emit line and the transport hook, which is ${hook}.`
        );
      } else if (owed) {
        lines.push(`${owed} journal row(s) are not in the company's store yet; tools/journal-sync.mjs --check says which months.`);
      }
      if (stored.length) {
        lines.push(
          `The store holds journal months this machine does not (${stored.join(", ")}). Restore them before reading history, or report and opportunities will measure a fraction of the engagement.`
        );
      }
    } catch {
      /* the announcement is a convenience; a session must never fail to start over it */
    }
  }

  if (company.ok && !isPersonal(company.company) && opensConversation()) {
    try {
      const next = nextStepLine(company.company, company.root);
      if (next) lines.push(next);
    } catch (err) {
      lines.push(`The next step of the mapping could not be read (${String(err?.message).slice(0, CAUSE_CHARS)}); run engagement-resume.`);
    }
  }

  /**
   * Last, because it is the only line that reports an action this hook took rather than a fact it
   * read, and a reader who stops early should stop having read the binding.
   */
  const engine = ensureEngine(root);
  if (engine) lines.push(engine);

  const out = { hookEventName: "SessionStart", additionalContext: lines.join(" ") };
  if (company.ok) {
    try {
      out.sessionTitle = formatName({ company: company.company.name, type: "Proyectos", name: SESSION_NAME });
    } catch (err) {
      lines.push(`The session title was not set: ${err.message}.`);
      out.additionalContext = lines.join(" ");
    }
  }

  process.stdout.write(JSON.stringify({ hookSpecificOutput: out }));
};

/**
 * A bootstrap failure must not block the session, but it must not vanish either: the binding
 * announcement is a control, and an operator who never sees it has lost the control without being
 * told. Same posture as the journal hook — complain on stderr, exit 0.
 */
try {
  main();
} catch (err) {
  process.stderr.write(
    `Xenth AI — the session could not be announced, so no company binding was stated: ${String(err && err.message).slice(0, 200)}\n`
  );
}
process.exit(0);
