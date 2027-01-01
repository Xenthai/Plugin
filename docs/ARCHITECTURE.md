# Architecture

How the parts of the `xenthai` plugin fit: the company binding and its guard, the journal, the render engine and the
skills. The rule for where code is allowed to live is in [`AGENTS.md`](../AGENTS.md). Paths are relative to `xenthai/`.

## Company binding and the guard

A session is bound to exactly one company by a `.company.json` walked up from the working directory
(`lib/company.mjs`, `readCompany()`). Binding is never at the home directory by default — that's the
ambient-authority pattern the guard specifically avoids. `.company.json` carries a `kind`
(`"client"` or `"personal"`, default `"client"`) declaring whose store it is; an unrecognised kind
is refused rather than defaulted (same reasoning as `future-schema`).

`guard-company.mjs` (a `PreToolUse` hook, matcher `*`) vetoes exactly two things and nothing else:
- a store write when no company is bound,
- a local write outside the bound company's directory.

Everything else sensitive-but-reversible (sharing a file, trashing one) is journaled and announced,
never blocked — deliberately no allowlist of folders/emails to maintain, and no "switch company and
continue" escape hatch for the two vetoed cases. An edit through the Google Docs, Sheets or Slides connectors with no
company bound passes with one warning per session (decision 43). An announcement goes out as `systemMessage` and
`additionalContext`, since nobody sees the stderr of a hook that exits 0. Shell redirects are **not** covered by the guard;
skills forbid writing company material through the shell instead, and the journal extracts touched
paths from shell commands so a violation is at least visible.

## The journal

`lib/journal.mjs` / `hooks/journal.mjs` record **references, not content**: actor, timestamp, what
was touched, a digest of the payload, why, and (since schema 2) `store_kind`. Rows carry a `schema`
version — a version bump, never a nullable field slipped in, whenever old rows can't be told apart
from a new distinction (e.g. schema 1 rows have no `store_kind` and are read as `client`, since
schema 1 could only bind to a client). `tools/journal.mjs --event <name> --why "<reason>"` records
semantic events a hook can't infer (a review starting, a named approval, an escalation) — the
vocabulary is `EVENTS` in `lib/journal.mjs`; never add an event elsewhere. Never put client content
or a secret in `--why` or `--detail`.

## Render engine

`capabilities/social/engine/render.mjs` produces pixel-exact social assets via `playwright-core`
against the browser already on the machine, and **exits non-zero rather than shipping a bad asset**.
Seven assertions per asset, including the actually-rendered font family (catches silent OS font
substitution) and a brand colour read back from pixels in the output PNG (catches an occluded
element passing a computed-style check).

## Skills — two independent tracks

Forty-nine skills, all of ours, one directory each holding only its `SKILL.md`, one level deep (`skills/<name>/SKILL.md` — nesting is
unattested, verified against 65/65 skills elsewhere). Frontmatter is only `name` and `description`;
the description states **when** to invoke, never **how** the skill works (a summarised workflow
becomes a shortcut the model takes instead of reading the body).

Every skill is named `<category>-<responsibility>`, or is the router named after its category; the
categories and which of them need a router are `CATEGORIES` in `test/taxonomy.test.mjs`, which refuses a
skill with none. Categories: `company`, `process`, `automate`, `brand`, `social`, `design`, `engineering`,
`plugin` (the install itself: setup, doctor, feedback), `engagement` (where a client's engagement
stands: resume, coverage, report, opportunities) and `hub` (a company's internal knowledge hubs).

Comunicación and Operación are numbered independently — phase numbers are meaningless without
naming the track:
- **Comunicación** (phases 0–2): `social` (mandatory router) → `social-presence` → `brand-identity`
  → `brand-voice` → `social-plan` → `social-produce` → `social-handoff`. Phases 1–2 are owned by the
  `brand` router, which also fronts `brand-manual`; `social` hands off to it.
- **Operación** (phases 1–5): `process` (router) → `company-profile` → `company-evidence` →
  `process-map` → `process-access` → `automate-spec` → `automate-handover`.
- `engineering` and `design` are practices, not tracks: how the practice builds software and designs interfaces with an
  owner, each with its doctrine under `capabilities/<name>/doctrine/`. `design` is a router over `design-ux-*` (research,
  flow, copy, accessibility, evaluate) and `design-ui-*` (direction, system, layout, motion, polish, inspect).
- **Hubs** (`hub` router → `hub-intake` → `hub-build`, with `hub-atlas` for an engineering hub and `hub-audit` for
  maintenance): area guides published as linked artifacts on one template. Doctrine in `capabilities/hub/doctrine/`,
  es-MX templates in `capabilities/hub/templates/`, the Node CLIs (`build`, `check`, `switcher`, `audit`, `capture`) in
  `capabilities/hub/engine/`. Archify is a recommended, unshipped diagram skill; Mermaid/SVG without it.
- No third-party skill is copied or installed: other authors' ideas are rewritten here and credited in
  `xenthai/NOTICE.md`; `test/suite.test.mjs` refuses a copy.
