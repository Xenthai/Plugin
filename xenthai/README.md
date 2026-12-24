# Xenth AI Plugin

Applied-AI consulting, executable.

This plugin maps a company, produces its communication from that company's own documents, and
records every action it takes with the actor and the timestamp. People decide, the AI executes, and
everything is written down.

It is **company-agnostic**. No client's material lives in this repository — each company's
documents, assets and journal live in that company's own store. The plugin knows how to read and
write a store; it does not know who the clients are.

---

## Install

Two commands, in this order. The first adds the catalogue; the second installs from it.

```bash
claude plugin marketplace add Xenthai/Plugin
```

```bash
claude plugin install xenthai@xenthai
```

Three things about those two lines, each of which has cost somebody a failed attempt:

- **The repository is the catalogue.** Its `marketplace.json` sits at the root and points at
  `./xenthai`, this directory. A catalogue in one repository pointing at a plugin in another works
  from a terminal, which clones, and fails in the desktop app, which syncs over HTTP and cannot
  reach a second repository.
- **The separator is `@`, not `/`.** `xenthai/xenthai` is read as one plugin name, so it is never
  found and the error says so in a way that sounds like the marketplace is missing.
- **Both halves really are `xenthai`.** The plugin and the catalogue share a name, so the line looks
  like a typo and is not one.
- **Add the marketplace from one place only.** `claude plugin marketplace add` writes
  `{"source": "github", "repo": "Xenthai/Plugin"}` into `settings.json`; the app's dialog writes
  `{"source": "git", "url": "https://github.com/Xenthai/Plugin.git"}`. Same repository, different
  kind, and the second one is refused for disagreeing with the declaration. `claude plugin install`
  is safe from either side; only `marketplace add` overwrites.
- **That dialog says the same thing when it already worked.** `Error al sincronizar` also appears when
  the marketplace is already added. `%APPDATA%\Claude\Logs\main.log` distinguishes them:
  `Marketplace added` versus `Marketplace already present, skipping add`.

Then authorize the connectors it needs. **A plugin cannot declare or install a connector**, so this
is the one step a person has to do by hand — see [MCP.md](MCP.md) for what to authorize and how to
verify it actually works. The full first-visit runbook is [INSTALL.md](INSTALL.md), or run
`/xenthai:plugin-setup`, which reads the seven steps back before doing anything.

Updates then arrive automatically, once per session, and **every push reaches a client** — neither
manifest declares a `version`, so the CLI resolves it to the commit SHA. A declared version pins the
plugin instead: `install` becomes a no-op and `update` moves nothing while the string is unchanged,
which was verified both ways on a real install. The consequence to work with is that `main` is what
clients run, so nothing lands there that is not finished.

### From a working copy instead

```bash
claude plugin marketplace add <path to a checkout>
```

Point it at the checkout's **root**, not at this directory: the catalogue is one level up, and
`./xenthai` resolves from there the same way it resolves on GitHub. The install line afterwards is
the same one.

There is deliberately no second catalogue for development. Claude Code keeps one marketplace per
name, so a `-dev` twin meant adding either silently replaced the other, and the wrong one was live
without saying so. One catalogue, two sources, and you pick which is added.

This path costs the auto-update. The plugin then changes when that checkout changes rather than when
`main` does, so an engagement on it can silently be behind or ahead, and somebody has to know which
of the two it is on. The journal says which: a working copy stamps its rows `dev`.

## Uninstall

Plugin first, then the catalogue. **In that order** — removing the marketplace first leaves the
plugin installed with no source it can be updated or reinstalled from.

```bash
claude plugin uninstall xenthai@xenthai
```

```bash
claude plugin marketplace remove xenthai
```

Add `--keep-data` to the first command to preserve `~/.claude/plugins/data/`. Without it, the
plugin's persistent data goes too.

Two things it deliberately does **not** remove:

- **The cache**, at `~/.claude/plugins/cache/xenthai/`. Delete it by hand for a clean slate.
- **Any bound company's documents and journal.** Those live in the engagement folder, not in the
  plugin — that is a client's record, not this software's, and uninstalling must never touch it.

Check what is left:

```bash
claude plugin list && claude plugin marketplace list
```

---

## What it does today

Forty-nine skills, all of our own; ideas from other authors are rewritten and credited in `NOTICE.md`. The
routers bind the session and decide which phase a company is in; the rest do one thing each.

**The two tracks are numbered independently.** Comunicación runs phases 0, 1 and 2; operación runs
phases 1 through 5. They do not depend on each other — a process inventory needs no voice document —
and a bare phase number is ambiguous, so nothing here reports one without its track. Operación's 1-5
count is the plugin's own step sequence; it does not align 1:1 with either the playbook's Fase count
(0-7, one per whole chapter A1-A8) or A2's internal Sub-fase labels (P, 0, 1, 2, 3) — it spans
chapters A2 through A4, and each phase below carries the specific chapter and section it implements.
Comunicación's phases keep no paired playbook code: no chapter A1-A9 covers that track at all, which
is a deliberate scope boundary, not a missing label.

| | Skill | When it runs |
| --- | --- | --- |
| **Setup** | `plugin-setup` | The first visit. Reads the field guide's day-one rows back before running anything, then reports which are owed and by whom |
| | `company-new` | Writes the `.company.json` that binds a session to exactly one company, and adopts whatever the store already holds |
| | `plugin-doctor` | Whether this machine and the bound company's connectors can do the work about to be promised |
| | `engagement-resume` | Where the engagement stands and what the next step is. The one entry point a client's own staff can remember |
| **Mapping** | `company-intake` | Asks for the files the company already has instead of interviewing for every fact |
| | `company-offer` | What it sells and on what terms — stock, lead times, CFDI, the discount limit and who authorises exceeding it |
| | `company-profile` | Operación phase 1 (A2 §3) — the operating archetype, the trade's vocabulary, and which processes phase 3 should hunt for |
| | `company-evidence` | Operación phase 2 (A2 §6) — real volumes and rates derived from the company's own records, contrasted against what was claimed |
| | `process-map` | Operación phase 3 (A2 §7), the *Diagnóstico*: every process it actually runs, breadth before depth |
| | `process-access` | Operación phase 4 (A3 §2), the *Mapeo integral*: pain, access, authority, and a scored shortlist |
| | `process` | The router for the operación track |
| | `engagement-coverage` | What is still missing, as questions addressed to a role — and whether the next phase may start |
| | `engagement-roadmap` | The mapping roadmap the company's direction reads: every field-guide stage, the next short session's questions, what was skipped and what nobody knows. Published at setup and republished at the close of every session |
| | `process-baseline` | The before, while it still exists. It cannot be reconstructed afterwards |
| | `engagement-audit` | The AI a company already runs (playbook G2): what each system reads and writes, access closed only on written approval, a one-page report |
| **Brand** | `brand` | The entry point for a company's identity, voice, claims register and manual; social and design read what it produces |
| | `brand-identity` | Comunicación phase 1, owned by the brand track — names, sector, regulator, who approves a public claim, who actually decides |
| | `brand-voice` | Comunicación phase 2, owned by the brand track — voice derived from what they already published, as word-level rules |
| | `brand-copy` | Copy for the pages that sell — home, landing, pricing, about — in the company's voice, with no claim outside its register |
| | `brand-manual` | The compiled brand manual as a reviewable PDF: identity from the store plus the applied specifications a printer or sign shop needs. A derived artefact, never where a fact is born |
| **Communication** | `social` | The mandatory entry point for anything published |
| | `social-presence` | The perishable before: every account that exists, dated, append-only |
| | `social-plan` | The editorial plan. Ends at an approval gate rather than producing anything |
| | `social-produce` | Copy, then render. Refuses to emit an asset that breaches a platform limit |
| | `social-handoff` | The delivery package: schedule, assets, and an honest note about what still needs a hand |
| **Engineering** | `engineering` | The practice's own way of building software in any repository: the always-on rules, the shape of a task, and the six choices a repository makes once through its engineering profile |
| **Design** | `design` | The entry point for designing a product's interface with its owner: a mockup the owner comments on, a loop that turns each comment into one change, a critique pass before each round, proof by screenshots, and a design line of tokens and motion |
| | `design-ux-*` | Research, flows and states, interface copy, accessibility and evaluation — what the person is trying to do and whether they can |
| | `design-ui-*` | Direction, system, layout, motion, polish and inspecting an existing interface — what it looks like and how it moves |
| **Hubs** | `hub` | The entry point for a company's internal knowledge hubs: which area guides it needs, in what order, and who owns each |
| | `hub-intake` | The questionnaire each area fills, and its answers turned into a hub's content |
| | `hub-build` | One hub built from the shared template, checked as the viewer shows it, published, and linked into its siblings' switcher |
| | `hub-atlas` | A repository as 8–12 evidenced diagrams and findings, for an engineering hub |
| | `hub-audit` | What the published hubs need maintained, as proposals someone approves |
| **Closing the loop** | `automate-zapier` | Operating a client's Zapier account over MCP: discover what is connected, read and write without guessing a schema, and log what was sent |
| **Building** | `automate-spec` | Operación phase 5 (A7 · X2.5) — the buildable specification for one approved candidate, platform-independent until its last section |
| | `automate-handover` | Acceptance and liability, not results. The test is whether the client can switch it off alone |
| | `engagement-report` | The journal read back, per cadence, with what the evidence cannot support |
| | `engagement-opportunities` | What recurred across periods, as questions rather than recommendations |
| | `plugin-feedback` | What to fix in **this plugin**, from evidence, carrying nothing about any company |

Onboarding is one phase per session, deliberately. A longer instrument measurably reduces both
starts and completions, and each phase ends with something the client can look at — a director who
spends an hour answering questions and leaves with a filled-in document has no reason to return.

---

## The parts that are not prose

### The render engine

`capabilities/social/engine/render.mjs` produces exact-pixel assets and **exits non-zero rather
than shipping a bad one**. It drives the browser already installed on the machine through
`playwright-core`, so on Windows there is no download at all.

Seven assertions run per asset. Two of them catch what no geometry check can see:

- **the font family that actually rendered** — a silent OS font substitution passes every size and
  position check while destroying the brand
- **a brand colour at a known pixel, read from the PNG itself** — a computed style proves the CSS
  asked for a colour, not that the colour reached the screen past an occluding element

The other five: exact output dimensions, no container overflow, nothing message-bearing inside a
platform's hard keep-out, nothing at all beyond the soft bound, and a fill floor.

`node capabilities/social/engine/render.mjs --help` for the interface.

### The journal

Every tool call is recorded by a hook, not by an instruction. That distinction is the whole point:
an instruction depends on the model remembering, in every action of every session, and **a journal
with gaps is worse than no journal** — a missing entry cannot be told apart from an action that
never happened.

It records **references, not content**: actor, timestamp, what was touched, a digest of the
payload, and why. The payload stays in the store that already holds it. That is how the journal
stays complete enough to be evidence without becoming a second copy of a client's data.

`node tools/journal.mjs --help` to record the semantic events a hook cannot know the meaning of — a
person starting a review, an approval with a named approver, an escalation.

### The company guard

A `PreToolUse` hook vetoes exactly two things, and neither needs a list to maintain: a store
write when no company is bound, and a local write outside the bound company's directory. Not a
warning — a veto, before the write happens.

Everything else that is sensitive but reversible — sharing a file, trashing one, writing to a
store folder — is journaled and announced rather than blocked. A guard that interrupts often is
one the operator learns to click through. An edit to a Google Doc, Sheet or Slides file with no company
bound is let through with one warning per session. There is deliberately no "switch company and
continue" path for the two cases it does veto.

Shell commands are not covered: a `Bash` redirect writes anywhere. Skills forbid writing company
material through the shell, and the journal extracts the paths a command touches so a violation
is visible. Visible is not prevented; that is the honest limit.

The binding lives in a `.company.json` in the working directory, never in a home directory: a
home-level default is the ambient-authority pattern that makes people act on the wrong target in
every tool that has one.

---

## Structure

```
../.claude-plugin/  the marketplace manifest, at the repository root, pointing at ./xenthai
.claude-plugin/     the plugin manifest
skills/             one directory per skill, one level deep — the only depth that loads
hooks/              journal and company guard
tools/              CLIs a skill invokes without reading their source
lib/                shared across capabilities: company binding, journal, PNG reader
capabilities/
  social/
    doctrine/       LAYOUT.md, COPY.md — the rules with numbers in them
    engine/         formats.json, render.mjs, template.html (every archetype), fonts/ (OFL palette)
  process/
    doctrine/       PROCESS.md — SIPOC boundaries, capture fields, suitability scoring
  baseline/
    doctrine/       MEASUREMENT.md — what may be measured, and what may be claimed from it
  automate/
    doctrine/       HANDOVER.md — the autonomy ladder, and why agreement is not accuracy
  report/
    doctrine/       REPORTING.md — which cadence answers which question
    templates/      one per cadence, es-MX, each declaring the question it answers
  company/
    doctrine/       CONTROLS.md, INTAKE.md, SESSION.md, SCHEDULING.md, MATURITY.md,
                    REGULATORS-MX.md, STANDARDS.md, ROADMAP.md
  method/           method.json, tables/*.md — the playbook's method vendored as data, generated
                    by the Web repository and never edited here (capabilities/method/README.md)
scaffold/company/   the blank document set created for a new company, es-MX — the A2 §2 layout:
                    mapeo-empresa/ (operación track, becomes mapeo-<nombre>/) and comunicacion/
                    (BRAND.md, VOICE.md, PROOF.md, DESIGN.md, SOCIAL.md, PRESENCE.md, CUSTOMERS.md)
test/               one suite per subsystem, discovered by glob — `npm test` runs all of them
```

Every CLI answers `--help` and exits 0 doing it, because a caller reads a non-zero exit as a broken
tool and stops:

| CLI | What it answers |
| --- | --- |
| `tools/status.mjs` | Which documents exist, how many fields are pending, which phase owes each, and **whether what was written is actually in es-MX** |
| `tools/roadmap.mjs` | The mapping roadmap page, rebuilt from the documents: progress per field-guide stage, the next session's questions by role, skipped and unknown fields |
| `tools/journal.mjs` | Records a semantic event a hook cannot infer — a review, an approval with a named approver, an escalation |
| `tools/doctor.mjs` | Whether this machine and the bound company's connectors can do the work about to be promised |
| `tools/report.mjs` | Journal rows to an engagement report, with the SHA-256 of the bytes it read so the client can check it |
| `tools/watch.mjs` | Engagement health as counts, dates and verdicts, with **no company data in it** — the file the practice is given |
| `tools/opportunities.mjs` | What recurred across distinct periods, with the rows behind each pattern |
| `tools/legible.mjs` | How hard an es-MX document is to read, on the INFLESZ scale. Refuses anything that is not Spanish |
| `tools/quotes.mjs` | Whether each quote under *en sus palabras* is in the session's transcript word for word, and whether a cut dropped a negation |
| `tools/journal-sync.mjs` | The journal into the client's own store, and what is still owed to it. On a machine whose disk does not survive the session, this is the difference between an engagement with evidence and one without |
| `tools/scaffold.mjs` | One company document written from its scaffold, refusing to write over anything that exists |

---

## Two rules that outrank convenience

**Nothing publishable that is not verifiable.** No outcome figure, client name, credential,
timeline or comparison enters client-facing text without a row in that company's claims register
naming its source, who confirmed it, and when it must be re-verified. A row that expired is not
publishable until it is checked again.

**The artefact proves the claim.** If the copy asserts something, the image or document
demonstrates it. Copy that says "months of history" beside timestamps from a single night is a
contradiction the reader will find.

---

## Development

```bash
npm install --ignore-scripts
```

```bash
npm test
```

Fifteen suites. The hook suite proves the guard vetoes only what it should, that a share is
announced and journaled rather than blocked, and that the journal does not leak content — including
the paths inside a shell command. The template suite renders every archetype on all four
targets through the real template with a fixture company and requires every asset to pass every
assertion. The render suite proves the assertions **fail** when they should —
a piece pushed into a keep-out, an overflowing canvas, a substituted font, a wrong pixel colour.
Testing that an assertion catches a violation matters more than testing it passes when nothing is
wrong.

`node test/skill-eval.mjs` is deliberately outside `npm test`: it asks the `claude` CLI which skill a
query routes to, so it needs a login and costs money. It is the only instrument that measures whether
the skills route correctly, and a description is their sole trigger surface.

### Where each kind of record lives

One subject, one file. A fact in two of them is a defect.

| File | What it answers |
| --- | --- |
| [CHANGELOG.md](CHANGELOG.md) | **What changed**, per version, so a client can trace what produced their material |
| [DECISIONS.md](DECISIONS.md) | **What was chosen and what evidence chose it** — with the rejected alternative and what would reverse it. Also what is blocked, on whom, and since when |
| [ROADMAP.md](ROADMAP.md) | **What is next**, what has shipped, and what is deliberately refused |
| [CONTRIBUTING.md](CONTRIBUTING.md) | **How to write code here**, and why each rule exists |
| [IDEAS.md](IDEAS.md) | Raw and unargued. An item leaves for the roadmap once it has a reason and a cost |
| `capabilities/*/doctrine/` | **Why the work is done this way** — read by the skills, not by a person browsing |

`--ignore-scripts` is not a preference. Claude Code installs a plugin's dependencies that way, so
anything depending on a lifecycle script would install cleanly here and fail only on a client's
machine. That is why this depends on `playwright-core` and never on the full `playwright` package,
whose browser download is exactly such a script.

---

## Requirements

- Node 26 LTS (26.13.0 or later)
- A Chromium-family browser on the machine. Windows has Edge already; macOS and Linux need a
  one-time `npx playwright install chromium`
- The connectors in [MCP.md](MCP.md), authorized by a person

## License

[Functional Source License 1.1, Apache 2.0 future](LICENSE) — free to use, install and modify;
competing commercial use is not permitted; converts to Apache 2.0 two years after release.

Bundled typefaces are SIL OFL 1.1 and ship with their license text.
