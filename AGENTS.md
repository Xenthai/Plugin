# AGENTS.md

Rules for anyone, person or agent, changing this repository; `CLAUDE.md` imports it.

## What this repository is

A Claude Code **marketplace** with two plugins. `.claude-plugin/marketplace.json` at the repo root
lists `xenthai` and `conecta`. This file is about `xenthai`: the catalogue points at `./xenthai`, which
is the plugin itself (`xenthai/.claude-plugin/plugin.json`). This split
exists because the desktop app syncs a marketplace over HTTP and cannot clone a second repository —
so catalogue and plugin must live in one repo, catalogue at the root. `xenthai/test/ops.test.mjs`
asserts this shape; do not flatten it.

All real work happens under `xenthai/`. Read `xenthai/README.md` first — it explains what the
plugin does — then `xenthai/CONTRIBUTING.md` before writing any code in it.

## Git conventions

- Commits: [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`,
  `refactor:`, `test:`, `chore:`, etc.), describing what changes.
- Branches: `feat/<description>`, `fix/<description>`, `chore/<description>`, `docs/<description>`,
  etc., matching the task.

## Commands (run from `xenthai/`)

```bash
npm install --ignore-scripts   # required flag — see "Dependencies" below
npm test                       # runs every test/*.test.mjs, discovered by glob
node test/<name>.test.mjs      # run a single suite, e.g. node test/hooks.test.mjs
node test/run.mjs <substring>  # run suites whose filename matches, e.g. node test/run.mjs doctor
npm run eval:skills            # node test/skill-eval.mjs — needs a `claude` CLI login, costs money, NOT part of npm test
npm run spike:render           # node test/spike/render-spike.mjs
```

Every CLI in `tools/` and `hooks/` answers `--help` and exits 0 doing it (e.g.
`node tools/doctor.mjs --help`, `node capabilities/social/engine/render.mjs --help`).

**Never edit `package.json`'s `test` script or add a suite there.** `test/run.mjs` discovers
`test/*.test.mjs` by glob specifically so parallel agents adding suites never race on one shared
file. A new test is a new file in `test/`, nothing else.

**`--ignore-scripts` is required, not optional.** Claude Code installs a plugin's dependencies this
way with a 60-second timeout, so any dependency needing a lifecycle script would install cleanly
here and fail only on a client's machine. This is why the plugin depends on `playwright-core` and
never on `playwright` (whose postinstall downloads a browser). Adding any new npm dependency needs a
stated reason.

## Architecture

### The three places code is allowed to live (from CONTRIBUTING.md's "vanilla" rule)

1. **Hooks** (`hooks/`) — because an instruction is followed ~99% of the time and a hook runs 100%,
   and "a journal with gaps is worse than no journal." Declared in
   `xenthai/.claude-plugin/plugin.json`:
   - `bootstrap.mjs` (SessionStart) — announces the bound company and plugin root, states the
     language rule.
   - `guard-company.mjs` (PreToolUse) — the only two vetoes in the plugin (see below).
   - `journal.mjs` (PostToolUse, PostToolUseFailure, SessionEnd, PermissionRequest) — records every
     tool call automatically.
2. **Where an exact answer exists** — pixel-exact rendering, journal aggregation, CSV parsing —
   lives in `tools/` (CLIs) and `lib/` (shared code) and `capabilities/*/engine/`.
3. **Everything that is judgement** is a skill in prose (`skills/<name>/SKILL.md`), read by Claude,
   never encoded in JavaScript. If you're about to write JS for something Claude could decide by
   reading a document, write the document instead.

### How the parts fit

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains the company binding, the journal, the render engine and the
skills: read it before changing a hook, a skill or an engine. In short:

- A session is bound to one company by `.company.json`. `guard-company.mjs` vetoes two things only: a store write with
  no company bound, and a local write outside the bound company's directory.
- The journal records references, never content. Its vocabulary is `EVENTS` in `lib/journal.mjs`.
- `render.mjs` exits non-zero rather than shipping a bad asset.
- A skill is `skills/<category>-<responsibility>/SKILL.md`, one level deep, with only `name` and `description` in its
  frontmatter; the description says when to invoke it. No third-party skill is copied.

### Where a fact belongs (one subject, one file — a fact in two is a defect)

| File | Answers |
| --- | --- |
| `xenthai/CHANGELOG.md` | What changed, per version |
| `xenthai/DECISIONS.md` | What was chosen, the evidence, the rejected alternative, what would reverse it |
| `xenthai/ROADMAP.md` | What's next / shipped / deliberately refused |
| `xenthai/CONTRIBUTING.md` | How to write code here and why |
| `xenthai/IDEAS.md` | Raw, unargued; promoted to the roadmap once it has a reason and a cost |
| `capabilities/*/doctrine/` | Why the work is done this way — read by skills, not people |

## Non-obvious rules that will cause a rejected change

- **Language**: code, comments, journal fields, plugin docs → English. Anything a client reads
  (scaffolds in `scaffold/company/`, review docs, reports) → es-MX, default *usted*. Identifiers
  are English (`company` not `empresa`); *bitácora* only appears in client-facing text.
- **Comments**: only a `/** */` JSDoc block on a module-scope declaration or class method. Never a
  standalone `//`, trailing comment, or comment inside a function body. Derivability test: if
  covering the comment and reading only the declaration teaches you nothing new, delete it.
- **Company documents are markdown, always** — never a Google Doc as the source of truth, since that
  would break the storage adapter's agnosticism. A Doc is a *derived* artefact for review (comments
  are the approval mechanism); each revision is a new file so lineage stays visible.
- **Nothing publishable that is not verifiable**: no outcome figure, client name, credential,
  timeline or comparison in client-facing text without a row in that company's claims register
  naming its source, who confirmed it, and a re-verification date.
- **The artefact proves the claim**: copy that asserts something must be demonstrated by the image
  or document next to it.
- **File ownership in a parallel wave**: touch only the files your brief assigns; write out an
  otherwise-needed change to a file you don't own instead of making it.
- `${CLAUDE_PLUGIN_ROOT}` works inside hooks and in the text of a skill. A doctrine file and a later shell command
  do not get it: they use the plugin root the bootstrap hook announces at session start.

## Requirements

- Node 26 LTS (26.13.0+)
- A Chromium-family browser on the machine (Windows has Edge; macOS/Linux need a one-time
  `npx playwright install chromium`) — its absence is why `doctor.test.mjs`, `render.test.mjs` and
  `template.test.mjs` report `browser:fail(none)` in a bare container.

## Delivery

A version of the plugin reaches a client's machine by being on `main`. There is no build or deploy step in this
repository, and nothing in it deploys to Cloudflare.

- **Catalogue.** `.claude-plugin/marketplace.json` at the root lists the plugins. The `xenthai` entry has
  `"source": "./xenthai"`, so the plugin is the `xenthai/` folder. The catalogue also lists `conecta` from `./conecta`.
- **What clients sync.** A client's Claude Code adds `Xenthai/Plugin` and reads `main`. Updates arrive once per session.
  Nothing lands on `main` that is not finished.
- **Version field.** Neither `xenthai` manifest declares `version`, on purpose: a declared version pins the install, and
  the CLI resolves an absent one to the commit SHA, so every push reaches a client. `xenthai/package.json` keeps its own
  number for npm; the plugin system never reads it. `test/ops.test.mjs` asserts the absence. `conecta` declares its own
  `version` in `conecta/.claude-plugin/plugin.json`.
- **Changelog.** A push is a release, so the `xenthai/CHANGELOG.md` entry is written in the commit that ships the work.
  There is no `[Unreleased]` section.
- **Check.** `npm test` in `xenthai/`. `.github/workflows/test.yml` runs it on every push and pull request, and a
  ruleset on `main` refuses a merge or a push whose `test` is not green on a branch up to date with `main`. Nobody
  bypasses it. Run the check yourself first and paste the result in the pull request. The same job refuses a credential
  anywhere in the tree (`node scripts/secrets.mjs --all`).
- **Public repository.** Everything here is readable by anyone. No client name, credential, account id or internal
  pipeline detail goes in a file, a commit or a pull request; the platform documents below are private and are linked,
  never copied.

How a change travels, and the rollback by reverting on `main`: [docs/operations/delivery.md](docs/operations/delivery.md).

## Platform standard and exceptions

This repository follows the Xenth AI platform documents, which live in a private repository, with the exceptions
below ([decision 39](xenthai/DECISIONS.md)):

- [Repository standard](https://github.com/Xenthai/SaaS/blob/main/docs/platform/repository-standard.md)
- [Delivery architecture](https://github.com/Xenthai/SaaS/blob/main/docs/platform/delivery-architecture.md)
- [Delivery roadmap](https://github.com/Xenthai/SaaS/blob/main/docs/platform/delivery-roadmap.md)

Exceptions on record:

- The documents live in `xenthai/` (`DECISIONS.md`, `ROADMAP.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `IDEAS.md`), not in
  a root `docs/decisions/` and `docs/roadmap/`. The plugin ships as the `xenthai/` folder and `xenthai/test/ops.test.mjs`
  asserts that shape. The root `docs/` holds only the map, the architecture and the delivery guide and does not ship.
- npm, not pnpm. Claude Code installs a plugin's dependencies with npm and `--ignore-scripts`.
- This file is unnumbered and keeps its own headings; it covers the standard's topics under them.

### Standing rules of the owner

These hold for every agent, from any provider, in every Xenth AI repository (owner, 2026-12-17). Every repository's
`AGENTS.md` carries this block with the same text: change it in all of them or in none.

- Answer the owner in Spanish (Mexico), briefly and to the point. Challenge a request that is wrong or weak and say
  why; do not agree in order to please.
- Run the check before every merge and, once it passes, merge your own pull request without asking. When `main` is red,
  fix it or revert the cause before anything else merges there. Never skip, disable or loosen a test to get green.
- Design what a person sees with [UI's method](https://github.com/Xenthai/UI/blob/main/docs/design-method.md): a mock-up
  before code. Show a visible change to the owner, before and after, and wait for a yes before it merges.
- Ship a finished feature turned on, for every existing and new customer, once its tests and evals pass (owner,
  2026-12-28). Leave one off only for a stated reason, such as a missing test, key or outside permission: write what is
  missing in the roadmap and tell the owner. An off switch is never the default of finished work.
- Keep the documents true without being reminded (owner, 2026-12-29). Work is not done while a document, a board or an
  artifact still tells the old state. In the same pull request, update the document that describes what you changed and,
  when a rule changes, this file. Where `docs/living.json` exists, `node scripts/living-docs.mjs` names what is missing
  and a push fails until it is fixed; never go around it with `--no-verify`. After the merge, publish again every
  artifact built from a file you changed, at its same link, before you report. Nothing an agent needs may live only in
  a provider's memory, project settings or chat.
- Leave unfinished work in its repository, never only in a chat: accounts and providers share no chat and no project,
  only the repositories. Before stopping, write the state (goal, branch or pull request, next step, open
  decisions) in a pull request to the repository that owns it, in its roadmap or a handoff document it links; a
  session from another account or provider reads that first. Work with no repository, and what no repository
  owns, goes to the private repository `Xenthai/Memory`. Never carry a client's or another employer's data, rates or
  documents across accounts.
- Run independent pieces of work in parallel when the tool allows it.
- Check your own access before asking the owner to act: the `gh` CLI, the `cf` or Wrangler CLI, the MCP connectors
  and the owner's computer when the session is linked to it. With access, do the work yourself, a GitHub release or a
  Cloudflare change included; for what cannot be undone (next rule), ask for the go, then run it yourself. Without
  access, ask for the access, not for the work, and once it is granted record it in `Xenthai/SaaS`,
  `docs/platform/agent-access.md`, so no session asks again.
- Ask before anything that cannot be undone: creating or deleting a Cloudflare resource, rotating or deleting a token
  or a key, a deploy by hand, a remote migration by hand, erasing data.
- Never paste a secret and never type one for the owner: they enter it themselves.
