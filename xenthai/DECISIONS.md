# Decisions

Why this plugin is the way it is, and what would change it back.

This is not a second changelog. `CHANGELOG.md` records **what changed**, per version, so a client can
trace what produced their material. This file records **what was chosen, what evidence chose it, and
what was rejected** — the reasoning that would otherwise have to be re-derived from a commit message
six months from now.

**Nothing enters without a rejected alternative.** A decision with no alternative is a description,
and descriptions belong in the changelog or in doctrine. Nothing is ever deleted here: a reversed
decision gets a new entry saying so, because why something was abandoned is information the next
engagement needs.

Every entry answers four things: the decision, the evidence, what was rejected, and **what would
reverse it** — that last one is what makes this a record rather than a defence.

---

## Blocked, and on whom

The only work that is not code. Each of these looks like a defect when it fails and is not.

| Since | What | Waiting on | Why it matters |
| --- | --- | --- | --- |
| ~~2026-09-02~~ **unblocked 2026-09-08** | `node test/skill-eval.mjs` — the routing evaluation, now 67 cases | Nothing. It ran twice, 201 calls each: **test split 90.8% then 86.2%** against an 80% gate | The only instrument that measures whether 22 skills route correctly. Two things it settled today. The **standing defect is `process`**, 2/12 then 0/12, losing to `process-map` six times in both runs — a real routing failure, now measured rather than assumed. And **the instrument's own spread is wide**: the same suite moved 4.6 points between two runs an hour apart with almost identical confusion pairs, so a single run's number is not a measurement and a change of a few points is not a result |
| 2026-09-02 | `/doctor` — Claude Code's own built-in, which rightsizes skills and CLAUDE.md | An interactive terminal; the command does not open in the desktop Code tab | Not the plugin's `doctor` skill. It is the tool for the description-length question above |
| 2026-09-02 | OAuth for seventeen MCP servers | claude.ai connector settings, or `/mcp` in an interactive session | Those capabilities are unavailable until authorised |
| ~~2026-09-03~~ **unblocked 2026-12-24** | `${CLAUDE_PLUGIN_ROOT}` resolving inside a skill | Nothing. Claude Code's plugin reference now documents that it substitutes the variable in a skill's text | A doctrine file and a later shell command still do not get it, so the root the bootstrap hook announces stays |
| 2026-09-03 | A first-session dry run against a real company | A client | The suites prove each part in isolation. **Nothing has yet proven the parts compose**, and this is the only item no suite can ever replace |
| 2026-09-03 | Installing on a client's machine from the marketplace | Nothing. The repository is public, the catalogue resolves, and decision 17 says which surface adds it | Kept until an install runs on a machine that is not this one. Verified from the outside as served bytes, never as a completed install elsewhere — and on this machine the two surfaces were added in the order that fails |
| 2026-09-03 | The plugin appearing in Cowork | A new Cowork session. Cowork keeps its own store at `~/.claude/cowork_plugins/`, reached with `--cowork`; it was empty, so the plugin was never there to be missing | Installed there now, 21 skills on disk. **Not measured in a session** — a running one mounts the store at start and will not see it |

---

## The decisions

### 1 · Doctrine lives in `capabilities/`, not inside each skill directory

Anthropic's own skill-creator puts references inside the skill's own folder. This does the opposite,
and the argument is a measurement rather than a preference: `CONTROLS.md` is read by **nine** skills,
`PROCESS.md` and `COPY.md` by four each, and eight of twelve doctrine files by two or more. The
per-skill layout would duplicate `CONTROLS.md` into nine directories.

**Rejected:** the documented per-skill layout. **Reverses if** sharing drops — a doctrine file read by
one skill has no claim on a shared directory and belongs in that skill's own.

### 2 · The plugin refuses exactly two things; everything else is advisory

A skill is a control, but only an advisory one: the model reads it and complies almost always, which
is not the same as cannot. A policy that must always hold needs something deterministic behind it, so
the hook refuses a store write with no company bound and a local write outside the company's folder,
and nothing else. A client asking "can this happen?" gets two tiers and must get the right one.

**Rejected:** enforcing more in hooks. Each addition is a permission prompt on work that is legitimate,
and the standing instruction is least restriction. **Reverses if** a client's own policy requires a
third refusal — then it is theirs, declared, not a default.

### 3 · No hash chain on the journal; the report's digest anchored in the client's store

A chain is computed by whoever writes the journal, so it detects nothing that party wants hidden. What
makes a digest mean something is where it comes to rest: `tools/report.mjs` prints the SHA-256 of the
bytes it read, and the report is written into the **client's** store, whose revision history the
practice cannot rewrite.

**Rejected:** per-row hash chaining, which would also need a lock across parallel hooks. **Reverses if**
a regulated client requires a published head — then the head must go somewhere the operator cannot
rewrite, which is the property a chain alone never had.

### 4 · Every routine is a Claude Desktop scheduled task

Cloud routines are disqualified three times over, any one sufficient: no access to local files and the
journal is the entire input; they belong to an individual account and draw down its allowance; and the
form is repository-centric while a company's material is in Drive. `/loop` and `CronCreate` are
session-scoped and expire after seven days.

**Rejected:** an operating-system task, which is technically better for the deterministic ones — free,
no app needed, cannot stall. It loses on one interface with run history, and on needing elevated
PowerShell a client's IT may refuse. **Reverses if** a client's machine cannot keep the app open, since
a Desktop task only fires while it is running.

### 5 · The engagement folder lives inside the Drive-synced company folder

The journal is written under the engagement folder. Outside a synced folder it exists on exactly one
machine, and that machine dying takes the audit trail and the ability to report with it. Worse, every
report tells the client to verify its digest against **their own copy of the journal**, and they had
none.

**Rejected:** a folder anywhere on disk, as originally documented. **Reverses if** Drive for Desktop is
unavailable — then something else has to make the journal durable before an engagement starts.

### 6 · Only the `digest` folder is shared with the practice, as Viewer

Standing access to a client's material has no upside and two costs: it makes the practice a processor
of the client's personal data under the LFPDPPP, and one compromised account becomes every client at
once. The digest carries counts, dates and verdicts and no company data, which is what makes access
to the rest unnecessary.

**Rejected:** clients sharing their whole Drive for a central view. **Reverses if** the practice takes
on operational delivery rather than enablement — and then the processor agreement comes first, not
after.

### 7 · `locale` gates rather than describes

It was declared in every manifest and read by nothing, which is worse than not having the field: it
looked like a control and was decoration. Every client-facing part is Spanish by construction, so a
manifest declaring `en-US` would have produced Spanish documents while claiming otherwise.

**Rejected:** making the toolchain locale-aware, which is a large build for a practice serving Mexican
companies. **Reverses the day a non-Spanish client arrives** — and the refusal then names exactly what
has to be built.

### 8 · Language is judged on function words OR accents, never character n-grams

Both signals are named families in the literature (Cole et al. 1997). The standard method, character
n-grams, reaches 98.6% on short documents but needs a trained profile per language and solves a harder
problem: Vatanen et al. (LREC 2010) test 281 languages on 5-to-21-character samples for 72.5% average
recall, while this task is binary with a strong prior. Validated externally — Mexican law 396 function
words per thousand, a Mexican company's buttons and taglines 219 and 188 accents, an English business
report 1 — against floors of 150 and 40.

**Rejected:** `AND` between the two signals, which reinstated the bug that found this — a real es-MX
chart piece reported as foreign. Each signal catches what the other misses. **Reverses if** a false
positive on correct Spanish appears, since crying wolf is the worse failure of the two.

### 9 · No composite score, anywhere

Not for engagement health, not for company improvement, not for automation suitability. Averaging a
silence signal against a governance defect hides whichever mattered, and a single improvement number
is indefensible with one client and no control group. `PROCESS.md` §5 keeps its three vetoes above
the score rather than blending them into it — see the narrowing below for how that score is now
computed.

**Rejected:** a headline number, which is what a client asks for. **Reverses never** on the improvement
score; a client's own process measure, before and now, is the honest substitute.

**Narrowed on 2026-09-17** (`CONFORMANCE.md` Ruling 1): this ban stays absolute for performance and
improvement claims — a client-facing "we improved X%" never comes from an average of unlike
criteria. It does not extend to every weighted ranking: `PROCESS.md` §5 adopts X3's eight-criterion,
18-weight formula for prioritisation, with three vetoes that outrank the number. That score orders
candidates for the backlog; it is never published as, and never becomes, an improvement figure. The
distinction is what the score is for — ranking what to build next, not reporting what got built —
not a loophole in the ban.

### 10 · A cadence report is scheduled as a reminder, not as the report

A report carries claims, and attribution has to be written by a person who can defend it out loud.
Everything else about it would automate cleanly, which is exactly the trap.

**Rejected:** generating the report on a schedule. **Reverses if** a cadence's report ever contains no
claim — the biweekly is closest, since it carries no outcome claim by design.

### 11 · No `argument-hint` in skill frontmatter

Sixty-seven first-party skills declare it. Two independent reasons here: it is not among the Agent
Skills spec's six portable fields, and **no skill in this plugin reads `$ARGUMENTS`** — so it would
advertise an interface that does not exist.

**Rejected:** matching first-party convention. **Reverses if** a skill actually consumes arguments.

### 12 · Hooks stay declared inline in `plugin.json`

The inline form is the working one: the caveman plugin installed on this machine declares its hooks
inline, has no `hooks/hooks.json`, and its `SessionStart` hook fires. The observation that no plugin in
`knowledge-work-plugins` declares hooks inline was a bad inference — those plugins declare no hooks.

**Rejected:** moving them to satisfy a convention that does not exist, at the risk of silently killing
the enforcement spine. **Reverses if** a documented loader change requires the file.

### 13 · `duration_ms` stays out of the journal row

`PostToolUse` inputs carry it and it is unmatched-proof in a way the manual `review_start`/`review_end`
pair is not. But it measures tool execution time, which is neither the human review time a client pays
for nor the cycle time a process improves on.

**Rejected:** adding it for completeness, at the cost of a `ROW_SCHEMA` bump. **Reverses if** `doctor`
needs it to diagnose a degrading store — that is its subject, not the report's.

### 14 · `userConfig` is not used

It prompts at enable time and the only value it would carry — the practice's digest account — is a
constant, so it would add a prompt to every install and buy nothing.

**Rejected:** using the supported configuration mechanism because it exists. **Reverses if** a value
becomes genuinely per-install and cannot be read from `.company.json`.

### 15 · A skill over its size ceiling is split, never given a bigger ceiling

`report` grew past the 12 KB body ceiling the suite enforces. Attribution and figure-reading moved to
`REPORTING.md` §10b and §10c; the skill kept the refusals and points at the evidence.

**Rejected:** raising the ceiling, which is how a skill becomes a document nobody loads deliberately.
**Reverses never.** The ceiling exists because the published finding behind this plugin's design is
that over 80% of a system prompt was removed with no measurable loss, diagnosed as overconstraining.

### 16 · One repository, catalogue at its root, plugin at `./xenthai`

The desktop app never showed this plugin, and neither did Cowork. Five explanations were measured and
disproved — a trailing slash, the branch name, the `"./"` source, non-ASCII characters in the
manifest, the repository split. Each was a guess about a closed system.

The sixth came from a working example rather than a guess: `fru-dev3/AI-Ready-Life`, confirmed working
in the app, declares its plugins as `"./health"` — a subdirectory of the same repository that carries
the catalogue. So the shapes were tested against each other instead of one at a time: one catalogue,
two entries, a URL source and a relative-path source, published together. **The relative one appeared
in the app. The URL one did not.**

The mechanism that explains it: the app syncs a marketplace over HTTP. It reads any file inside the
repository it synced and cannot clone a second one, so a plugin named by URL resolves nowhere and the
dialog reports only that the sync failed. A terminal clones, so both forms work there — which is why
this was invisible for a day.

That also retires `Xenthai/Marketplace`. A separate catalogue repository is the correct shape by every
other argument, and it cannot work in the app, so the argument loses to the measurement. It also
retires the `xenthai-dev` twin: one catalogue now serves a checkout and GitHub alike, and the twin's
whole reason was that Claude Code keeps one marketplace per name.

**Rejected:** a catalogue repository separate from the plugin, which keeps the version histories from
lying about each other. **Reverses if** a URL source is shown to resolve in the app — see the
correction below, which is why that is now an open question rather than a settled one.
`test/ops.test.mjs` asserts the shape.

**Corrected on 2026-09-03.** The mechanism above is not established. The run that produced it —
`prueba` appearing and `xenthai` not — also carried the settings mismatch of decision 17, which
alone explains why that entry never appeared. Two causes were present and only one was varied. What
survives is that a relative source **works**; that a URL source fails does not.

### 17 · The marketplace is added from one place, and the terminal is not it

The desktop app refused to add this catalogue for a day, saying only that the sync failed. Its own
log says the rest: the app sends `https://github.com/Xenthai/Plugin`, `claude plugin marketplace add`
had already written `{source: github, repo: Xenthai/Plugin}` into `settings.json` under the same name,
and the app refuses a source whose kind disagrees with what is declared for that name.

Both are correct spellings of the same repository. Neither side normalises to the other, and the
error surfaces as a URL problem, so the operator retypes the URL — which is the one thing that cannot
help.

The rule is therefore about **order, not shape**: whichever surface the client will actually use adds
the marketplace, and the other inherits the declaration from `settings.json`. For a client that is
the app, because that is where they work; the terminal picks it up afterwards. All three runbooks say
so and `test/ops.test.mjs` asserts they still do.

**Rejected:** editing `settings.json` by hand to match. It works and it teaches an operator to
hand-edit the file two surfaces write to. **Reverses if** either side normalises the source, at which
point the order stops mattering.

The exact shapes, since the error names neither: the terminal writes
`{"source": "github", "repo": "Xenthai/Plugin"}` and the dialog writes
`{"source": "git", "url": "https://github.com/Xenthai/Plugin.git"}`. `claude plugin install` touches
no declaration and is safe from either side; only `marketplace add` overwrites.

**The dialog says the same thing when it succeeded.** `Error al sincronizar el marketplace` is also
what it shows when the marketplace is **already added**, so a retry that looks like a failure is
often the first attempt having worked. `main.log` separates them — `Marketplace added: xenthai`
against `Marketplace already present, skipping add: xenthai` — and nothing on screen does.

**What this cost.** Five rounds of published probes, three renames, and one restructure, chasing a
cause the app had already written to `main.log` in one line, and then two further rounds of the
operator retrying a dialog that had already succeeded. The plugin runs inside that app. Nobody opened
its log until every remote explanation had been exhausted — see the defect below.

### 18 · A document owed by a skill is written by a command, not by a sentence

`ROUTINES.md` was instructed in bold by `company-new`, listed as owed by `tools/status.mjs`, and
still absent for two days after the session that should have created it. Nothing about that session
looked wrong, because a prose instruction leaves no trace when it is skipped — and the document in
question is the one whose whole purpose is that a routine nobody wrote down cannot be noticed
missing. `tools/scaffold.mjs` replaces the sentence with an exit code, and enforces the
never-overwrite rule that two skills state and neither could hold.

**Rejected:** a stronger wording in the skill, which is what the previous round already tried, and a
`status` check that would have reported the absence later — the point is to make the omission
impossible in the session, not legible afterwards. Also rejected: writing the store copy from the
CLI. It has no credentials, and a tool that appears to deliver and does not is worse than one that
says the session still owes the upload. **Reverses if** the document set becomes per-company, at
which point a fixed scaffold list stops being the right source.

### 19 · The escalation count means "a person had to decide", so a question is not one

`hooks/journal.mjs` recorded every `PermissionRequest` as an `escalation`, and `AskUserQuestion` —
which performs nothing and only asks — landed in the same column that `tools/report.mjs` presents to
the client as decisions that passed to a person. The inflation is silent and flatters: a larger
escalation count reads as more governance, not less, so nothing would ever have questioned it.

**Rejected:** counting every prompt and explaining the difference in the report, which pushes a
definition the reader cannot verify onto the reader. Also rejected: dropping the row entirely — the
call is still journaled by `PostToolUse`, so what changes is the label, not the record. **Reverses
if** a question-only tool starts carrying an effect, at which point it is no longer question-only.

### 20 · The browser is journaled by its verb, and governed by doctrine rather than by the guard

A browser-driving session produced 87 rows in one day, each with a null target, so the three calls
that rewrote a client's Gmail filters were indistinguishable from the 84 screenshots around them.
Copying the tool's own `action` fixes the trail without touching the content rule: the verb is the
tool's, the text is the client's and stays digested.

The guard is deliberately not extended. Decision 2 says the plugin refuses exactly two things, and a
browser click cannot be one of them — a guard cannot tell *Guardar* from *Cancelar*, since both are
a coordinate. What replaces enforcement is `MCP.md`: never `type` into a populated field, and re-read
the state after every configuration change. That is weaker, and it is what is actually available.

**Rejected:** a third veto on browser tools, which would prompt on legitimate work and still not
distinguish saving from cancelling; and journaling the typed text, which would put a client's data
in a row that exists precisely to avoid holding it. **Reverses if** a browser tool ever exposes a
structured description of the change it is about to make — that is checkable, and a coordinate is not.

### 21 · The journal's durability is a control, and the upload is a session's act

`lib/journal.mjs` writes to `<company root>/journal/execution/<YYYY-MM>.jsonl`. In a cloud container
that is a disk reclaimed when the session ends, and the loss is silent, because a deleted journal and
a quiet month leave the same empty directory. The chain is what makes it critical rather than
annoying: `opportunities` refuses below three distinct periods and the quarterly report is the first
cadence that may claim a result, so in that environment both are unreachable for ever — and both
refuse with a sentence that reads as *this engagement is young*. A refusal for the wrong reason is
worse than a failure, because nobody investigates it.

The design that was proposed — a `journal-sync` uploading a monthly digest, driven by a `SessionEnd`
hook — does not work, and both halves are worth recording. **A digest cannot restore either tool**:
`report` digests the exact bytes it reads and counts events, `opportunities` groups rows by period,
so what has to survive is the rows. **A hook cannot upload**: hooks and CLIs hold no connector
credentials, so nothing outside a session can write to a client's store, and a `SessionEnd` hook
runs when the model is already gone. What was built instead splits the work along that line — the
CLI stages the exact bytes, verifies what came back and refuses to claim a delivery it cannot prove;
the session uploads. `CONTROLS.md` §1b names the upload as an advisory control, in the same tier as
every other instruction, rather than describing the journal as automatically preserved.

**Rejected:** a monthly digest, which would have left both consumers as broken as before while
looking fixed. Also rejected at the time: uploading split parts instead of whole revisions — smaller,
but a missing part truncates a history silently while a missing revision leaves a gap in a numbered
sequence. That rejection was revisited once the arithmetic behind it was measured; see Decision 21c.
Also rejected: teaching the three readers to concatenate parts, which would have touched `report`,
`opportunities` and `watch` for a gain `--restore` already delivers by writing the canonical file.
**Reverses if** the connector ever gains a real append or content update, at which point revisions
stop being the only shape available.

### 21b · `doctor` fails on a month with no evidence in the store, not on an outstanding row

The finding asked for a FAIL whenever the current month held rows the store did not. Written that
way it cannot be satisfied, and the reason is structural: **staging writes a journal row, and the
sync check's own run writes another.** A rule failing on one outstanding row goes red the moment
after it goes green — and `company-new` STOPS on a doctor that is not green, so that rule would have
made an ephemeral engagement impossible to open at all. This was caught by running `doctor` twice in
a row while walking the lifecycle, not by reading the code.

What deserves a failure is a month with no evidence in the store at all, or a revision old enough
that the rows after it stopped being a session's tail. So: ephemeral and no revision for the month →
FAIL, which is the observed failure exactly; ephemeral and the newest revision over a day old →
FAIL; a closed month unsynced on any binding → FAIL; a session's own tail → reported in the OK line,
naming what is lost if nobody stages before the session ends.

**Rejected:** failing on any unsynced row, which is unsatisfiable and would have blocked the skill
that opens an engagement. Also rejected on durable machines: failing on the current month, which
would put every install that had not uploaded since breakfast in the red — and this plugin's own
doctrine says a control that interrupts constantly is one the operator learns to click through.
**Reverses if** a session is ever seen losing more than its tail — then the day-old window is too
generous and it shortens.

### 21c · Parts are allowed once the expected count travels inside every part's name

Decision 21 rejected split parts for a reason that was right as stated: a missing part truncates the
history silently, while a missing revision leaves a visible gap in a numbered sequence. What changed
is not the objection but the arithmetic behind it. A revision is uploaded by a session, and a
session's only way to create a file is to reproduce its bytes inside a tool call — a channel measured
truncating a 95 KB month to 22% of itself (`fileSize: 2735` against 9,186 actual bytes) while
reporting success. An unbounded single file is therefore not the safe option `journal-sync.mjs`
assumed it was; it is the one whose failure is silent, because the store ends up holding a file with
the right name and the wrong contents.

`tools/journal-sync.mjs` now shards a month past `--shard-bytes` (default 20,000) into
`<YYYY-MM>.rev-<NNN>.part-<NN>-of-<MM>.jsonl`. The total is inside every part's own name, so a
missing part is a visible gap in a numbered sequence in exactly the way a missing revision is,
readable from the folder listing alone without opening anything — the property the original objection
required, satisfied rather than overridden. `--receipt` will not settle a month until the
concatenation of every part hashes to the month it froze, and `--restore` refuses a revision whose
part set is incomplete, naming which parts are missing. A month that fits in one part keeps the old
single-file name; the shape only appears once a month outgrows what a session can carry inside one
tool call.

**Rejected:** leaving the single-file ceiling unbounded, which is what produced the silent truncation
this decision responds to. Also rejected: teaching the three readers (`report`, `opportunities`,
`watch`) to concatenate parts themselves — the same reason Decision 21 gave for keeping `--restore`
as the one place that writes the canonical file. **Reverses if** the upload channel's measured budget
changes enough that 20,000 bytes stops being a safe margin under it, or the connector gains a real
append or content update, per Decision 21.

### 21d · A revision after the first is a delta, the receipt carries the store's byte count, and a hook can upload after all

Measured on 2026-09-19 uploading `2026-09.rev-009` of the personal store: 29 parts, of which 26 were
byte-identical to rev-008 and were copied server-side in 64 seconds for 0 tokens, while the one part
the session had to type cost about two minutes and 13,000 tokens for 20 KB. Had none matched, the
turn would have run close to an hour. And the upload wrote journal rows of its own — rev-008 left 70
rows owed, rev-009 left 33 — so the count never reached zero. Four things follow, and one earlier
sentence is corrected.

**A revision after the first is a delta.** `<YYYY-MM>.rev-<NNN>.delta-after-<R>.jsonl` holds only
the rows appended since the receipt that settled `R` rows; `rev-001` stays the whole month, and a
whole-month revision above deltas is legal and becomes the new base. The receipt still records the
whole month's row count and digest, so `--check`, `doctor` and 21b are untouched, and 21c's property
survives: a part's total is still in its name, a delta's base is in its name, and `--restore`
refuses a missing revision between the base and the newest delta by number. A typical sync is one
file under the budget, and the bytes a sync uploads stop growing with the month. The months already
in the store under the whole-month spelling are not re-uploaded; they restore as before and the first
delta after them names the row count their last receipt settled.

**The receipt carries the size the store reports.** `--receipt` hashed only the local staged bytes
and never looked at the store's copy, so the 22% truncation 21c was written against would have
settled. It now takes `<id>:<size>` per file and refuses when the size differs from the staged
bytes. Reading a file's metadata is a read the journal does not record, so the check is free; the
connector exposes no hash, so size is the whole of what can be checked without downloading.

**A hook can upload — one kind of hook, on one event.** Decision 21 said a hook cannot upload
because it holds no connector credentials. That is true of a `command` hook and of anything on
`SessionEnd`, where there is no MCP client. It is false of a `PostToolUse` hook of type `mcp_tool`,
which calls a tool on the session's own connector with `${path}` substitutions from the hook's JSON
input. Verified in a cloud session on 2026-09-19: a hook added mid-session loaded without a restart;
the connector's name arrived in the hook input as `mcp_server.name` (`Google_Drive` on that host);
a Bash call's stdout of 19,973 bytes reached the hook whole, minus its final newline, which the
hook's `"${tool_response.stdout}\n"` restored; the file Drive created reported `fileSize` 19973 and
downloaded to the same SHA-256; 1.2 seconds from hook to file, and no byte generated by the model.
`--emit` prints a staged file for exactly this, and the hook is written per company into
`<company root>/.claude/settings.json`, because `server` is host-dependent and the target folder is
per store; it does not belong in `plugin.json`. The hook's call bypasses `PreToolUse`, so the guard
does not see it: the `if` filter on the emit command and a fixed folder id are the constraint. The
credentials remain the session's, nothing is stored, and the CLI still writes nothing to a store.

**The store provider is declared.** `store.kind` names `drive` or `onedrive` and is never inferred
from an id's shape or a connector's name; an unrecognised value is refused as `future-schema` is.
OneDrive is reached through the Microsoft 365 connector, whose seven write and six read-only method
names are known and are now in the guard's and the journal's regexes as a union, since an unbound
write must be vetoed whatever the provider. Its create tool's parameter names and size ceiling are
not published: the onboarding skill reads them from the connector's schema in the session and
records them in `store.tools`, which prose reads. A Graph path is an acceptable OneDrive root.

**Rejected:** silencing the journal rows that transport itself generates, as the handoff proposed —
a title regex is spoofable, `parentId` is optional in the connector's schema, and deltas make it
moot at roughly three rows per sync, which 21b already tolerates. A manifest file rewritten per sync
naming every part, which is the N+1 problem in miniature and a second file to lose. An OAuth refresh
token or a service account inside the CLI, which is a long-lived credential outside the session, is
what the owner ruled out, and is unnecessary once the hook exists. Raising `--shard-bytes` on its
own, which would have re-cut every part already in the store. **Reverses if** Claude Code stops
handing a hook the Bash call's stdout, or the connector gains a real append, per Decision 21.

### 21e · The chain's state is uploaded with the rows, and a first revision from a machine that cannot see the store is refused

Running 0.6.0 in the environment it was written for found the flaw the delta design had left
standing. `journal/sync/<month>.json` holds the chain — which revision came last, how many rows it
settled — and it lives on the same disk the whole scheme exists because it cannot trust. A container
that loses it starts with no receipt, and `--stage` reads that as "this month has never been
uploaded" and proposes `rev-001`. The store's folder already held `2026-09.rev-001.jsonl` from
September 17th. Two different files with one name, and a month that cannot be reconstructed from
its own folder: the evidence corrupted by following the instructions, with no error anywhere.

**The state travels with the rows.** `--receipt` names `<YYYY-MM>.sync.rev-<NNN>.json` — the receipt
itself — to upload into the same folder, and `--adopt-state` resumes a chain from that
file alone. Numbered like a revision for the same reason: a store cannot overwrite, a folder
tolerates two files with one name, and the highest must be unambiguous from the listing. It needs no
receipt of its own, since its name carries the revision it records and its content is the proof.

**`--restore` was never the answer to this question.** It brings the month's *rows* back and
therefore needs every revision file — for one live month, 31 files and ~600 KB arriving as base64
through the model, which is the cost deltas removed, paid in the other direction to learn a number.
Adoption answers "where does the chain stand"; restore answers "I need the history here". Keeping
them apart is what makes the cheap path cheap.

**A first revision is refused where it cannot be proven.** On an ephemeral binding the absence of a
receipt is ignorance, not a fact, so `--stage` stops with exit 4 and names the state file to look
for; `--first-revision` is the operator saying they listed the folder and it held nothing. Declared,
never sniffed — the same rule as Decision 22, applied to the store instead of the machine.

**A digest nobody can compute is null.** A machine that adopted holds a window into the month, so
the whole-month digest is not available to it. Recording a hash of the tail under the name "month
digest" would be evidence that looks right and is not; the entry says `digest: null` and carries a
`chain` linking each revision to the one before, which such a machine *can* prove. `--restore`
recomputes the true month digest once it holds every file, and `local` records how much of this
machine's file a revision settled, so the divergence rule keeps working on a file that starts partway
through the month.

**Rejected:** uploading the state file under one name per month, which a store that cannot overwrite
turns into two files with one name — the very failure being fixed. Refusing `rev-001` on every
binding, which would put a question in front of the one case that is genuinely new: a durable
machine opening a company. Inferring "the store has this month" from anything the CLI can see, which
is nothing — it has no credentials, and that is the premise of the whole tool. **Reverses if** the
CLI is ever given a listing of the store's folder as an input, at which point the refusal becomes a
comparison and `--first-revision` retires.

### 21f · What travels is the head revision, and a pattern that cannot match is a silent fallback

The transport hook works, and the number it was built for is small: revision 011, one file, 12,260
bytes, no byte generated by the model, about 45 seconds, against six minutes for revision 009 by
hand. Getting there found two failures that share one shape — the system kept working, more
expensively or less completely, and said nothing.

**An `if` pattern anchored on the command name never matched.** A session runs the tool by absolute
path, so `Bash(node * journal-sync.mjs --emit*)` did not apply, and a hook whose `if` does not match
simply does not run: the upload fell back to the model reproducing every byte, which is the
behaviour the hook exists to remove, with no error and no difference in the transcript.
`Bash(*journal-sync.mjs --emit*)` matches both spellings. The general rule is in `INSTALL.md` §5b:
match on the part of a command that does not move.

**The state file was the local receipt, and the local receipt is a history.** Eleven revisions made
it 50 KB, past what a hook carries, and it arrived at 60% of itself with every step reporting
success. The fix is not a bigger budget: what has to travel is what resuming needs, which is the
head revision — a few hundred bytes however long the month runs. The history stays on the machine
that has no trouble holding it. `--emit` now also refuses anything over the transport budget rather
than printing it truncated, which is the guard that makes this class of failure loud from now on.

**Verified against the store the next day**: the pattern matches, the state file is 887 bytes, the
oversized refusal fires, and revision 012 went up as one file of 16,453 bytes in about 46 seconds
with no byte generated by the model. One more trap surfaced doing it, and it is the same shape as
the other two: **the hook copies the whole Bash call's stdout**, so a banner printed before the emit
command put 16 extra bytes inside an uploaded revision. `--receipt`'s size check caught it, which is
the second thing that check has now caught that nothing else would have. `INSTALL.md` §5b says to
run the emit line alone.

**Rejected:** giving the state file its own receipt and verification round trip, which is ceremony
for a file that is now small and whose truncation is already caught twice — by the size `--receipt`
prints, and by `--adopt-state`, since half a JSON document does not parse. Also rejected: raising
the emit budget to fit the receipt, which would have kept a file that grows without bound on the
wrong side of a fixed channel. Also rejected: having `--emit` defend against a crowded command line,
which it cannot see — the tool controls its own output and not the call's. **Reverses if** the
transport ever reports its own truncation, at which point the guard can be a check rather than a
refusal.

### 22 · The binding is explicit or declared, and never sniffed

`company-new` forbids a manifest in a home directory; the guard resolves the company by walking up
from the working directory; in a cloud session that directory is the home. Verified both ways — at
the home a store write is permitted, one level below it is refused as unbound — so the rule could not
be kept and worked, and it had already been broken in the field. A rule the mechanism makes
impossible to keep stops protecting the cases where it mattered.

`XENTHAI_COMPANY` beats the walk-up, so the rule becomes keepable rather than conditional, and it
never falls back: set and resolving to nothing, everything is refused. `"binding": "ephemeral"`
covers the case where no other directory exists, and `doctor` then declares it on every run.

**Rejected:** detecting the container (`/.dockerenv`, remote-environment variables, `cwd === homedir`
alone). A sniff is wrong in both directions, and the expensive direction is silently permitting the
ambient-authority pattern on a machine that was durable all along — the failure the rule exists for.
`atHome` is still computed, but only to decide whether a declaration is *required*, never to grant
anything. Also rejected: leaving the doctrine as an absolute and letting people keep violating it,
which is where this started. **Reverses if** the CLI ever learns which environment it is in from
something authoritative rather than inferred.

### 23 · The opportunity scan is monthly, and the daily digest is not a duplicate of it

The scaffold offered the scan semiannually. Its detectors count distinct **months**, so a pattern can
change state at most once a month and any slower cadence is latency bought for nothing. Monthly it
is, with the first two runs reporting no history — the floor is three periods — stated in the row so
that a routine which looks broken twice does not get switched off.

`tools/watch.mjs` already runs the same detectors daily into the digest, and that is a different
question rather than a duplicate: the digest publishes counts and spans with no subjects, because it
sits in a folder shared with the practice, and the scan opens those findings by name in a session
where the process, the people and the client's priorities are available. Both rows stay, and
`ROUTINES.md` now says which is which.

**Rejected:** deleting the scan and leaning on the digest, which would leave nobody interpreting what
it counts; and keeping the semiannual cadence, which the plugin's own "cadence follows the data's
refresh rate" rule does not support. **Reverses if** the monthly scan produces nothing new for two
consecutive quarters — that is the annual-review test in `ROUTINES.md` applied to this routine, and
it should be applied.

### 44 · The practice's board is kept by Claude from the documents, and holds no client content

**Decision.** `tools/roadmap.mjs --board` derives a board update from a company's documents, and `engagement-roadmap`
passes it to the Playbook connector after every publish. The update carries step ids, dates and counts. Without the
connector the same update is left in `digest/avance.json`.

**Evidence.** The only list of steps a consultant could mark lived in one browser, and nothing showed several engagements
together. The maintainer asked on 2026-12-24 that Claude move everything and nothing be done by hand.

**Rejected:** Claude composing the list of finished steps from the conversation, because the documents are the state
(decision 38) and a list retyped from memory drifts. Sending the open questions or the answers, because they are the
company's and belong in its store. A new skill for it, because nobody would remember to ask for it.

**Reverses if** the board is ever read as the state of an engagement instead of its documents.

---

## Defects this plugin committed against its own rules

Kept because each one is the plugin's own doctrine catching the plugin, and the pattern repeats.

| What | The rule it broke |
| --- | --- |
| `MATURITY.md` was read by zero skills an hour after being written | The unreachable-record failure `CONTROLS.md` warns about |
| `legible.mjs` scored the plugin's English `INSTALL.md` at 87 and *muy fácil* | A wrong answer that looks right — the class this tool exists to catch |
| The journal fell back to the working directory, creating a `journal/` tree wherever `doctor` ran | The ambient-authority pattern `company-new` refuses for manifests |
| `locale` in every manifest, read by nothing | A control that is decoration is worse than no control |
| `ROUTINES.md` was owed by phases months away while the digest routine already ran | A routine nobody wrote down cannot be noticed missing — `REPORTING.md` §2b |
| The trigger dataset expected `none` for four capabilities that existed | An evaluation that penalises the correct answer |
| The threshold self-test derived its boundary from `1 - 0.8` and was off by one | Floating point, invisible until the dataset reached an exact multiple |
| A duplicate-policy fingerprint matched any mention of `CONTROLS.md` | A check broad enough to forbid reference does not detect duplication |
| Five manifest shapes were changed in one day on a guess, before either was tested against the other | H1, zero trust. A closed system answers a comparison and not an opinion, and the comparison cost one commit |
| The desktop app wrote the cause to `main.log` and it went unread through five rounds of published probes | H5 then H8, in that order. The diagnostic priority puts misconfiguration first and anchors on raw data, and a local log **is** the raw data. Every probe was an inference about a closed system that had already answered in plain text |
| A doctor fixture reimplemented `licenceFor` instead of reading the directory | A test that copies production logic drifts from it silently, and passes while doing so |
| `AskUserQuestion` was counted as an escalation in the figure the client is handed | The report's own rule that every figure carries a definition it can be audited against |
| 87 browser calls left 87 rows saying only that a browser was used | The journal's claim to record WHAT was touched, kept for files and dropped for the one write path the guard cannot see |
| `ROUTINES.md`'s own header contradicted the skill that creates it | One fact, one owner — the rule `test/scaffold.test.mjs` enforces between documents, broken inside one |
| The journal was written to a disk that gets deleted, and every surface reported healthy | `doctor` exists to find at install what would otherwise be found at delivery — and the delivery here was a quarterly report with no evidence behind it |
| The manifest rule was stated as absolute in a place where the mechanism made it impossible | H1, zero trust: a rule nobody tested against the guard that enforces it. It was violated in the first session that met the case |
| The engine install's 45 s timeout never fired: npm catches the first SIGTERM, and the hook ran to Claude Code's 60 s budget, taking the company announcement with it | H1, zero trust: a bound nobody tested against the process it was meant to bound. The announcement is a control, and it was lost by the one hook whose job is to make it |
| `report` counted the journal's own staging rows as artefacts delivered to the client, for fourteen revisions | The report's own rule that every figure carries a definition it can be audited against — "Entregas" had one, and the count did not honour it |
| Every run of the plugin's own CLIs left a Bash row with a digest and no legible word, because the documented invocation goes through a variable the extractor did not read | The journal's claim to record WHAT was touched — the same failure as the 87 browser rows, one write path later |
| A month of the personal store was read in a client's clothes, and a handoff drew commercial conclusions from its zeros | `store_kind` was on every row and read by nothing in the report. A field written and never read is decoration, again |

### 24 · Two tracks, numbered independently, and the operación numbers do not move

Phases ran 0 to 4 in one sequence: presence 0, identity 1, voice 2, Diagnóstico 3, Mapeo integral 4.
Two things were wrong with that before anything was added to it. It asserts a dependency
`process/SKILL.md` denies in as many words — *"the process phases do not depend on `BRAND.md`,
`VOICE.md` or `PROOF.md`"* — and it has no room at either end, which is exactly where a profile
phase and a specification phase belong.

**The evidence that made the cost knowable.** The numbering is prose, not state: `status.mjs`
`OWNERS` maps documents to skills with no phase number in it, and both `process` §2 and `resume`
detect the live phase from which documents exist and which fields are pending. So renumbering is a
documentation change — 76 lines across 17 files, 40 of them the operación track. And the entry above
in *Blocked, and on whom* still reads **"A first-session dry run against a real company — Waiting on:
A client"**: no engagement has been mapped, so no journal anywhere carries a `phase 3` row whose
meaning could shift. The cost of this change will never be lower than it was on the day it was made.

**What was kept, deliberately.** The Diagnóstico stays 3 and the Mapeo integral stays 4. Inserting
the profile at 1 and the evidence sweep at 2 lands them exactly where they were, so a `--why` string
written before this release still means what it said. The specification takes 5, which was free.

**Rejected: renumbering both tracks into one sequence 0 to 7.** It doubles the churn and doubles down
on the dependency the doctrine denies. **Rejected: leaving the numbers alone and adding the new
capabilities unnumbered**, on the precedent of the nine skills that already have no number. That
precedent is real and it does not extend here: `setup`, `baseline` and `company-intake` are reached
when a condition holds, while the profile must precede the inventory and the specification must
follow the shortlist. An unnumbered mandatory step reads as optional, and the two that would have
read as optional are the two the client is most likely to want skipped.

**The cost accepted.** Both tracks now have a phase 1, so a bare number is ambiguous and every
mention has to carry its track. `resume` gained a rule about it under *What makes an answer wrong
here*.

**Reverses if** the tracks stop being independent — if some future capability genuinely requires a
voice document before a process can be mapped, one sequence becomes the honest description again.

### 25 · The playbook's chapter codes sit beside the plugin's own phase numbers, never in place of them

`CONFORMANCE.md` Ruling 4 found the plugin's operación 1-5 count answering a different question from
the playbook's own numbering — Fase 0-7 (one per whole chapter A1-A8) and A2's internal Sub-fase
labels (P, 0, 1, 2, 3) — with no row in either document saying so.

**The evidence.** `A0-marco.md` S6 maps Fase to a whole chapter; A2-mapeo.md S3-7 uses P, 0, 1, 2, 3
for its own five sub-phases; `README.md` and `tools/coverage.mjs` used a third, unrelated count that
crosses chapter boundaries (operación 3, the Diagnóstico, is A2 §7; operación 4, the Mapeo integral,
is A3 §2). Three numbering schemes answering three different questions, one of them silent about
which chapter it actually implements.

**Rejected: retiring the plugin's own 1-5 count** in favour of citing the playbook chapter alone.
Decision 24 kept that count on purpose — it is what `--why` strings already reference, what
`resume` detects from document existence, and what a returning operator remembers session to
session. Losing it to make room for a chapter code would re-litigate a decision made one release
earlier for no evidence gained: the two numbers answer different questions and a reader needs both.
**Rejected: one blanket code per track**, the shape Ruling 4's own first draft proposed
("operación 1 = A2 Mapeo"). It is imprecise in exactly the way the conflict complained about:
operación 3 and operación 4 both fall inside what a blanket "A2" would claim, when they are in fact
A2 §7 and A3 §2 respectively.

**The decision.** Every phase mention in `README.md`, `tools/coverage.mjs`'s `PHASE` table and every
skill's own description carries the playbook's specific chapter and section beside the plugin's own
number, written once per document where it helps a reader — never as a replacement, never as a
blanket per-track code. Comunicación keeps no paired code: no chapter A1-A9 covers that track, which
`README.md` now states as a deliberate scope boundary rather than leaving it to be misread as a gap
in the citation.

**Reverses if** the playbook ever restructures its own chapter numbering — at which point every
citation added here needs a coordinated update, which is the cost this decision accepts in exchange
for a citation precise enough to trust.

### 26 · The plugin adopts the A2 §2 store layout; the comunicación documents move, they do not translate

`CONFORMANCE.md` Ruling 3 found the plugin's 21 flat, English-named scaffold files holding no
relation to A2 §2's numbered, foldered layout (`mapeo-<empresa>/00-ESTADO.md` through
`99-preguntas-abiertas.md`) — a real divergence, not a restatement, confirmed by a verifier run
against the plugin's own `DECISIONS.md`, which carried no entry defending the flat English layout as
an argued choice.

**The evidence.** `packages/method/src/data/store.json` in the Web repository is the playbook's own
machine-readable statement of the layout, one row per document with its path, its signer and its
owning skill. Every plugin tool that resolved a document by name — `tools/status.mjs`'s `OWNERS`,
`tools/coverage.mjs`'s `PHASE` and `BLOCKING`, `tools/scaffold.mjs`'s file list — held its own,
independently hand-typed copy of a subset of that same information, and none of the three agreed
with the playbook's own section numbers.

**The decision.** The plugin's `scaffold/company/` is restructured into two folders mirroring A2 §2:
`mapeo-empresa/` for the operación track (renamed to `mapeo-<nombre del cliente>/` once a company is
bound) and `comunicacion/` for `BRAND.md`, `VOICE.md`, `PROOF.md`, `DESIGN.md`, `SOCIAL.md`,
`PRESENCE.md`, `CUSTOMERS.md`. `lib/store-layout.mjs` reads the vendored copy of `store.json`
(`capabilities/method/method.json`) as the single source every tool resolves a document path and an
owning skill from, so a future rename is one edit in the Web repository followed by one export, not
a hand-edit in four plugin files that can silently drift apart again.

**The comunicación documents move; they do not translate.** A2 §2 is silent on the comunicación
track — it is outside the playbook's method (X9) — so nothing in the playbook argues for translating
`BRAND.md` and its siblings to Spanish names. Moving them under `comunicacion/` is in scope for this
release because it is required to make the two-folder split real; renaming their files to Spanish is
a separate, larger cost (every cross-reference inside `capabilities/social/`, every skill that
writes them, every fixture that copies them) with no argued benefit yet.

**Rejected: renaming the comunicación files to Spanish now**, on the precedent the operación track
just set. The precedent does not extend automatically: the operación rename was argued from the
playbook's own text (A2 §2 names the files in Spanish because A2 §2 IS the operación track); no
playbook chapter names the comunicación files at all, so a Spanish rename there would be invented,
not derived. **Rejected: leaving the comunicación files at the store root**, unfoldered, on the
argument that they need no rename. Ruling 3's own layout puts every document under one of the two
folders; a root-level exception would leave the store partially migrated with no principled
boundary for what stays and what moves.

**Reverses if** the first client engagement opens the comunicación track for real — at which point
translating `BRAND.md` and its siblings to their Spanish A2-style names stops being invented and
starts being informed by what a director actually needs to read.

### 27 · `PROCESS.md` §5 adopts X3 as the scoring instrument; Wanner et al. and the judgement ceiling retire

`CONFORMANCE.md` Ruling 1 found `PROCESS.md` §5's five-criteria Wanner et al. (ICIS 2019) research
score, capped by two separately-scored judgement criteria (error cost, regulatory constraint),
contradicting the playbook's own X3 instrument — eight weighted criteria, a formula normalised to
20–100, three vetoes and four decision bands. The item's verifier run failed, so the owner ruled
directly from the plan's pre-existing resolution on 2026-09-17 rather than reissuing it to the
queue.

**The evidence.** X3 is not a competing rubric invented for this ruling: `03-portafolio/PUNTAJES.md`
and the ficha of `X3-rubrica-priorizacion.md` §4 are the playbook's own scoring artefacts, cited
from `A3-portafolio.md` §2 as the reference instrument, and `packages/method/src/data/x3-scoring.json`
in the Web repository is the machine-readable statement of its eight criteria, weights and formula
— vendored here as `capabilities/method/tables/x3-criteria.md`, `x3-scales.md` and `x3-decisions.md`.

**The decision.** `PROCESS.md` §5, `skills/process-access/SKILL.md` §4 and
`scaffold/company/mapeo-empresa/05-backlog.md` §2 replace the five Wanner criteria and the
two-criterion judgement ceiling with X3's eight criteria (C1–C8, weights summing to 18), the
`Puntaje = (Σ calificación × peso ÷ 90) × 100` formula, and the three vetoes — C3 or C5 at 1 blocks
the start; C4 at 1 or 2 forces resolving the data gap first; no frozen baseline, no start — in place
of the old research-score/ceiling split. `DECISIONS.md` #9 is narrowed, not repealed: see the entry
above.

**Rejected: keeping Wanner et al. plus the judgement ceiling** as a second, plugin-only instrument
running alongside X3. Two scoring rubrics for the same shortlist is a worse failure mode than either
alone — a client sees two numbers for one opportunity and asks which one is real, and there is no
principled way to answer that does not amount to picking X3 and pretending otherwise. **Rejected:
keeping the research/judgement framing but relabelling it "X3"** — the two instruments do not share
criteria (X3 has no "execution time" or "failure rate" criterion, and the plugin's "error cost" and
"regulatory constraint" are absorbed into X3's C5 risk veto and the committee-authorisation step,
not restated as separate columns), so this would have shipped X3's name over the old numbers rather
than the old numbers.

**Reverses if** the playbook itself revises X3 — at which point the vendored tables change under
`packages/method` and this doctrine follows them, the way it follows every other vendored number.

### 28 · Maturity doctrine re-anchors on A9's six-dimension model; the Anthropic ladder becomes a per-person usage instrument

`CONFORMANCE.md` Ruling 11 (and Ruling 5's owner decision on A9 §5 versus `MATURITY.md` §3) found
`MATURITY.md` describing itself as the company's maturity model, using an Anthropic-published 0–4
adoption ladder and a six-month Evaluate/Pilot/Scale shape, while the playbook's own A9 already
defines the company's level as the minimum of six dimensions (Gente, Datos, Gobernanza, Medición,
Liderazgo, Promesa) diagnosed against twenty yes/no statements, inside a twelve-month, four-quarter
route.

**The evidence.** The two constructs measure different axes on different subjects, not one construct
under two names: A9's M0–M4 is a company-level ceiling on what may be promised, set by the *lowest*
of six dimensions and evidenced by the statements in `capabilities/method/tables/a9-statements.md`
against the level descriptions in `a9-levels.md`; the Anthropic ladder describes what one *person*
can do with the tool, with no dimension and no minimum rule. Forcing them into one scale loses the
minimum-of-dimensions finding no company-grain scale can produce, and loses the Anthropic ladder's
own argued evidence — the artefact-per-level rule and the "whose level moved" dependency test —
which the playbook did not have and which this doctrine is not willing to discard.

**The decision.** `MATURITY.md` re-anchors on A9: the company's level is M0–M4 by the minimum of its
six dimensions, linked to `a9-levels.md` and `a9-statements.md` rather than restated by hand. The
Anthropic 0–4 ladder is retitled and demoted to a per-person **usage** ladder feeding A9's Gente
dimension (never called a "maturity level"), and its published six-month Evaluate/Pilot/Scale shape
is reframed as the per-department pace nested inside A9 §5's first two quarters (T1 diagnóstico, T2
despliegue) — the same owner decision that resolved Ruling 5. "Whose level moved" and the
artefact-per-level table (§7) carry over verbatim: the playbook has no rule of its own that would
produce either finding, so nothing here is discarded.

**Rejected: keeping the Anthropic ladder as the company-level model.** It has no dimension structure
and no minimum rule, so it cannot produce A9's central finding — that impeccable data with no
governance is not a level, because the missing dimension is what decides what can be promised. A
model that averages or ignores that finding is theatre dressed as measurement, which is exactly what
A9 §1 exists to refuse. **Rejected: discarding the Anthropic ladder outright** once A9 governs the
company level — its artefact test and dependency finding are argued evidence the playbook itself has
no equivalent for, and CONTRIBUTING.md's own rule is that argued evidence is answered in writing, not
deleted because the parent question was reassigned.

**Reverses if** the playbook adds an artefact-per-person rule of its own to A6 §2, at which point the
per-person usage ladder is redundant with playbook doctrine and is deleted rather than kept as a
second name for the same thing.

### 29 · An escalation's outcome is inferred from execution, and is never an approval

A handoff over one month of the personal store found thirteen `escalation` rows with `result:
pending` and none with an outcome, and proposed that when a permission is granted the hook write an
`approval` row with `actor: person:<name>`. The finding is right and the proposal is wrong in three
places, each verified rather than argued.

**The mechanism does not exist.** Claude Code gives a hook no view of a permission decision. Read
on 2026-09-20 at code.claude.com/docs/en/hooks, "PermissionRequest input": the event "receive[s]
tool_name and tool_input fields like PreToolUse hooks, but without tool_use_id" — the field is on
`PreToolUse` and `PostToolUse`, and the upstream issue asking for it on the prompt is closed as not
planned. No event fires when a PERSON denies; the `PermissionDenied` event on the same page fires
only when auto mode denies a call, and it does carry `tool_use_id`, which is the shape a person-side
event would need. A `PostToolUse` hook cannot tell that its call was preceded by a prompt. Nothing
outside the session knows who clicked.

**The word would be the inflation Decision 19 removed.** `approval` is a client's act — `social-plan`
and `automate-handover` record it with the person's name when the client's comments arrive — and the
report presents it as sign-off. An operator granting a Claude Code permission is a different act by a
different party, and writing it into the same column would put the operator in the client's chair.
`CONTROLS.md` §3 keeps whoever produced a thing from approving it; a hook cannot honour that and
cannot name anybody.

**The zeros were the store.** A personal store has no plan gate and no review Doc, so zero approvals
and zero review pairs is the tool reading correctly. The report rendered that store in a client's
framing because `store_kind`, stamped on every row since schema 2, was read by nothing. It is now
in the header and in a STOP.

**What was built.** `tools/report.mjs` pairs each pending escalation with the first later `ai_action`
or `error` in the same session carrying the same tool and the same digest — both rows come from
`reference(tool_input)`, so the digest is the one thing that ties them — and publishes three rows:
escalations whose tool then ran, escalations with no recorded outcome (a denial, an ended session or
a call that never ran, indistinguishable), and the minutes between. Every definition says the outcome
is inferred from execution and that who decided is unknown. No hook changed and no schema moved;
the pairing uses fields every row already had.

**Rejected:** recording the decision at `PermissionRequest` (unavailable); a marker file per prompt
that `PostToolUse` consumes, which needs a `tool_use_id` the prompt does not carry and would pair by
guesswork under parallel calls; naming the operator from the manifest, which is ambient authority
applied to a person. **Reverses if** `PermissionRequest` gains a `tool_use_id` or a decision event
exists, at which point the pairing becomes a join and the inferred rows a recorded one.

### 30 · A Bash row is journaled by the shell's vocabulary: program, script, flag

The same handoff observed that `grep report.mjs` over the month returned nothing and that a Bash
row's paths were directories, and concluded that Bash rows should be cut and that a 16-hex digest
"cannot reconstruct" the command. The observation reproduced exactly; both conclusions fail.

**The cause was the extractor, not the digest.** `pathsInCommand` read absolute, `./`, `../` and
`~/` tokens. Every skill invokes the plugin's own tools as
`node "${CLAUDE_PLUGIN_ROOT}/tools/journal-sync.mjs" --emit …`, whose quoted token starts with `$`,
and the relative form `node tools/report.mjs` matches nothing either — so a month of the plugin
running its own CLIs left rows with a digest and no word. A digest of any length reconstructs
nothing; that was never its job. It proves a command given the command and keeps the line, which
can carry a secret or a person, out of the journal.

**Cutting the rows would delete the audit of the one hole the guard has.** Bash is the write path
`guard-company.mjs` cannot see, and the agreed compromise is that the journal makes it visible. The
39% of the month that was Bash was the operator developing the plugin in a personal store, not a
property of a client engagement.

**What was built** is Decision 20 applied to the shell. `target.action` on a Bash row is the
program's basename, the basename of the first script token, and the first flag's name, per command
segment — positions where only a program, a script or an option can stand. Values never enter it: a
`--flag=value` keeps the name, a short option keeps its letters only when it is nothing but letters
(`-pSECRET` has the shape of `-la`), quoted strings become placeholders before anything is split so
a `;` inside a value cannot open a segment, and a heredoc is dropped whole. Variable-rooted tokens
are extracted as paths, kept verbatim with the variable name, because `${CLAUDE_PLUGIN_ROOT}/tools/x`
names a root the reader can resolve and `/tools/x` names a file that does not exist. `ROW_SCHEMA` is
3: a schema-2 Bash row without `action` is one where the field was not derived yet, and the version
is what says so.

**Rejected:** copying the first N characters of the command, which carries values; an allowlist of
safe programs, which is a list somebody maintains; keeping schema 2 with a nullable field, which the
bump rule forbids. **Reverses if** the Bash tool ever exposes a structured description of the
command it is about to run, per Decision 20.

### 31 · The transport hook is checked for shape by the CLI and for target by the session; the install is bounded by a signal npm cannot catch

Two findings from the same review, one the handoff made and one it did not.

**The hook that silently was not there.** On an ephemeral binding the transport hook is one `Write`
per session, and when nobody writes it nothing fails: every upload goes back through the model at
about 13,000 tokens and six minutes per 20 KB, against about 45 seconds with the hook. Decision 21f
had already recorded the sibling failure — a hook present with an `if` that never matched. Both have
the same shape: the system kept working, more expensively, and said nothing.

`doctor` gains a `transport` line and `lib/transport.mjs` the detection, shared with the bootstrap
so the EPHEMERAL BINDING line says present, absent, or present and unable to fire. It reads exactly
the files a session loads — the starting directory's `.claude/settings.local.json` and
`settings.json`, the same two at the git root, the user's — never a company folder, because a hook in
a file the session does not read is the failure being looked for. It validates what a CLI can prove:
the `if` not anchored on the program name, the emitted bytes present with the newline the channel
strips, the title the file's name, the parent not the root (the journal lives one folder below), the
tool the provider's. Absence is graded by the binding: FAIL on ephemeral, because there the session is
the only path to the store; OK on durable, saying what it costs, because `company-new` stops on a
non-green doctor and a laptop legitimately has no hook. A defective hook fails on either binding — a
control that is decoration is worse than none, because it is trusted. What needs credentials — that
`parentId` IS this company's `journal/` folder, that `server` is the connector's real name — stays
with the doctor skill and is named in the reason as left to it. On OneDrive the parameter names are
whatever `company-new` read from the connector, so the check keeps the pattern, the declared tool and
the emitted bytes, and applies none of Drive's names.

**The timeout that was not a bound.** `ensureEngine` ran `npm install` under `execFileSync` with a
45 s timeout. Measured against a registry that accepts and never answers: 6 m 48 s. `execFileSync`
sends one SIGTERM; npm 10's arborist installs an exit handler that swallows the first and schedules a
rollback after the step that hung, which never ends. Claude Code killed the hook at the 60 s
SessionStart budget, and since the hook writes its JSON last, the session started with no bound
company stated, no plugin root, no ephemeral warning and no title — the one hook whose job is the
announcement lost it — and the tmp lock stayed, so the next session within two minutes installed
nothing. The install is now killed with SIGKILL at 30 s, its stderr's first line reaches the message,
and every attempt leaves a `health` row with a code, so "never ran" and "ran and failed" stop
looking identical from a later doctor run.

The first version of the shape check knew one anchored spelling, `Bash(node `, and read no matcher;
an adversarial pass found three more hooks that never fire and passed as present — an `if` anchored
on an absolute path, one missing its trailing wildcard, one in a group scoped to `Edit` — and a hook
whose `PostToolUse` list was an object, read as absent. The rule is now the shape itself: `Bash(*`
before the mark, `*)` after it, a matcher that reaches Bash, and a hook that mentions the emit
command without that shape is `malformed`, never absent.

**Rejected:** failing `transport` on absence everywhere, which blocks opening an engagement on every
durable machine for a cost saver; having the CLI verify the parent folder, which needs credentials it
does not hold (Decision 21's premise); running the install detached and not waiting, which loses the
outcome the row now carries; narrowing the hook matchers in `plugin.json` to skip read-only tools —
the two hooks cost about 115 ms per tool call, Node's start and the library imports, and a matcher is
an exclude-list that misses the next write tool, which the in-process `READ_ONLY` set does not.
**Reverses if** Claude Code lets a hook write partial output before it ends, or gives a CLI a listing
of the store, per 21e.


### 32 · One name structure for routines, chats, sessions and artifacts, enforced in code

**Decision.** Everything the plugin names follows `Emoji Empresa: Tipo: [Subtipo:] Nombre`, with the
Type and its emoji in one table, `TYPES` in `lib/naming.mjs`. `parseName` is the only validator.
`hooks/bootstrap.mjs` titles a bound session `📚 <Empresa>: Proyectos: Sesión` and still sets no
title when nothing is bound. Skills that name a routine or a review Doc cite
`capabilities/naming/doctrine/naming.md`; `brand-manual` names its artifacts the same way and keeps
`<Empresa> - <FORMATO> - …` for files, which cannot carry `:`.

**Evidence.** Before this there were three structures: `<Empresa> — Xenth AI` for sessions,
`Rutina: Gmail - Nombre` for chats and routines, and `<Empresa>: <Tipo>: …` in the new brand-manual
skill. Operator rule from Derian, 2026-10-03: one format, so a name is found without guessing which
applies. A company name containing ": " cannot be read back, so the session is left untitled and the
announcement says why instead of the hook failing.

**Rejected:** two structures, one for sessions and one for artifacts, which makes the reader guess
and breaks ordering by Empresa; the rule only in the operator's user memory, which travels with no
install and cannot be tested; the emoji table copied into each skill, which drifts, hence one
`TYPES`; a regular expression at each call site, hence one `parseName`.

**Exports.** The emoji lives in the title inside the app only; `fileName` derives the exported file
name without it, with ` - ` between segments, because `:` is refused in Windows and Drive names.

**Settled by the maintainer's delegation (2026-10-03).** The emojis are confirmed. The session's Nombre
stays `Sesión`: `Inicio` is already a project name in the doctrine's own example
(`📚 Capital X: Proyectos: Inicio`), and two different things reading alike is what this rule exists
to prevent. Work that belongs to no company takes the Empresa of the store it is bound to, which for
a personal store is that store's name, and otherwise `Xenth AI` passed explicitly by the caller;
`formatName` keeps refusing an empty Empresa rather than defaulting, because a default would hide the
omission. The Design System stays under `Canvas` as `Canvas: Sistema de diseño`: an eleventh Tipo for
one artifact would grow the table every skill reads.

**Reverses if** Cowork or Claude Code impose
their own title format, or Derian changes the structure.

### 33 · The practice's engineering doctrine ships as a skill, with the per-repository choices as a profile

**Decision.** `skills/engineering` carries how the practice builds software — asking and deciding,
planning, layout, architecture by blast radius, code and tests, delegation, one verification at the
end, reporting, git and screens — as twenty always-on rules in the skill and nine doctrine files
under `capabilities/engineering/doctrine/`. Six choices are not decided by the doctrine: git
authority, feature flags, scope stance, exact-number representation, what to do in a repository
that violates the doctrine, and who runs the dev server. `PROFILE.md` lists each with its options
and the moment it must be resolved; the session asks once through AskUserQuestion, records the
answer as `engineering-profile`, and never asks again.

**Evidence.** The rules were mined from the maintainer's session memories across every repository
the practice has built, about five hundred recorded corrections and confirmed approaches, and the
same six questions were answered differently in different repositories: one forbade any commit
without a current-turn instruction while another granted standing merges on green CI; one treated
rollout flags as dead code while another shipped features dark behind a variable until a live proof
existed. A doctrine that picked one answer would be wrong in half the repositories; a doctrine that
asked every session would re-ask what was already settled, which the maintainer has refused
repeatedly ("decide, don't surface", decision-making memory of 2026-09-03).

**Rejected:** keeping the doctrine only in the maintainer's user-level skill directory, which
travels with no install and cannot be tested; one doctrine file per rule inside the skill directory,
which the skills suite forbids and which would nest; encoding the always-on rules as hooks, because
"never guess" and "reply terse" are judgement, and the vanilla rule puts judgement in prose; a
Spanish body, because plugin documentation is English and the client never reads this skill.

**Reverses if** the plugin stops being used to build software for clients, or the profile knobs
converge to one answer across every repository for a year, at which point they become doctrine.

### 34 · The practice's interface design loop ships inside the plugin as a skill, with the owner's approved patterns as doctrine

**Decision.** `skills/design` carries how the practice designs user experience and interfaces with an owner on a
product that ships: mockup first, the owner's comments as the review loop, proof by screenshots, a design line of
tokens and motion. Seven doctrine files under `capabilities/design/doctrine/` hold the process, the mockup contract,
the loop, the approved patterns, motion, proof and delegation. Twenty UX and UI skills by other authors ship beside
it under `skills/`, copied whole under their own licences and attributed in `NOTICE.md`, because the design skill
names them as lenses and a lens that is not installed is a dead reference. `engineering` routes the design of a
screen here. Research and strategy stay with the `intent` family.

**Evidence.** The loop and the patterns were mined from a long run of mockup rounds with one owner on one product:
comments anchored on elements, each one change, two misreadings that cost a round each, and a taste that converged on
cleaner and simpler. Written once, they apply to the next product without repeating the rounds. The vendored skills
were checked for licence at their sources on 2026-10-15: MIT at each author's repository, Apache-2.0 for
`frontend-design` with its licence text in the folder, and an MIT statement in the README of the publisher of
`web-design-guidelines`. The maintainer ruled that design belongs inside this plugin ("no es un plugin nuevo, va
dentro del plugin de xenthai") and not in a repository of its own.

**Rejected:** a separate repository and plugin for design, which the maintainer refused and which would have split one
practice across two installs; adding only the `design` skill and listing the twenty others as external, which leaves
its lens table pointing at skills the session may not have; vendoring a skill with no licence found, which none of the
twenty needed; rewriting a vendored skill's frontmatter to fit the portable six fields, which would change when two of
them load; extending `engineering`'s `DESIGN.md` instead, because the loop is a process with its own stop conditions
and a reference table, not a screen rule.

**Reverses if** the vendored skills' sources change licence or disappear, at which point the copies stay under the
licence they were taken under and the skill table is revisited; or the practice stops designing with an owner in the
loop.

### 35 · Every skill is named for its category, and brand is a track with its own router

**Decision.** A skill is `<category>-<responsibility>`, or it is the router named after its category. Nine categories:
`company`, `process`, `automate`, `brand`, `social`, `design`, `engineering`, `plugin` and `engagement`;
`test/taxonomy.test.mjs` holds the list, which of them need a router, and refuses a skill with neither. Eleven skills
were renamed: the install's own skills to `plugin-*`, the engagement read-backs to `engagement-*`, the before-measure to
`process-baseline`, the Zapier operator to `automate-zapier`, identity and voice to `brand-*`. Brand gets a router of its
own because BRAND.md, VOICE.md and PROOF.md are read by social and design alike, and a router named `social`
owning them hid that. Comunicación's phase numbers are unchanged: phases 1 and 2 are still Comunicación phases, now
reached through `brand`.

**Evidence.** Before this, twelve of thirty skills had no category, so the name of `report` or `setup` said nothing about
which track owned it or what it touched; the four prefixed families (`social-*`, `process-*`, `automate-*`,
`company-*`) were the ones an operator could place without reading a description. The maintainer chose the whole plugin
over design alone, accepting that every old `/xenthai:<name>` stops resolving (session of 2026-10-15).

**Rejected:** renaming only the design suite, which leaves the twelve uncategorised; folding the install and
engagement skills into `company-*`, which already means the company's own documents and would have stopped meaning
it; renaming the CLIs, capability folders and journal capability names to match, which would split the journal's
history at a schema boundary for a cosmetic gain.

**Reverses if** a skill appears whose responsibility fits no category and adding one would hold a single skill for
good; at that point the categories are revisited rather than the skill left bare.

### 36 · The design suite is written here, in two families under one router, and no third-party skill ships

**Decision.** The twenty vendored UX and UI skills and the external `intent` family are replaced by eleven skills of
our own under the `design` router: `design-ux-research`, `-flow`, `-copy`, `-accessibility`, `-evaluate`, and
`design-ui-direction`, `-system`, `-layout`, `-motion`, `-polish`, `-inspect`; persuasive page copy becomes
`brand-copy` under `brand`. Their knowledge lives in flat `UX-*` and `UI-*` doctrine files beside the owner's seven,
plus `REVIEW.md` for the critique pass the router runs before the owner looks. Each rule lives in one file: contrast in
the system's colour file, target size in accessibility, reduced motion and animation performance in motion. Ideas from
the former copies and from primary sources (WCAG 2.2, WAI-ARIA APG, NN/g, ISO 9241-210, platform guidelines) were
rewritten in the plugin's words; nothing was copied, and `NOTICE.md` credits every source. This reverses the vendoring
half of decision 34; the loop and its doctrine stand.

**Evidence.** The copies overlapped: seven covered motion, four were competing whole-interface reviews, one fetched its
rules from GitHub on every run, one shipped a Python engine over a thousand catalogue rows, and one linked files that
did not exist. None could be edited here, so a duplicate or a contradiction could only be routed around. `intent` had no
licence and could not ship at all, which left research-stage work pointing outside the plugin. The maintainer chose
rewritten over copied, one router over two, and replacing `intent` (session of 2026-10-15).

**Rejected:** keeping the copies and only renaming them, which their licences permit but which keeps every overlap and
the remote fetch; deriving edited copies under MIT and Apache notices, which keeps other authors' text as the substance;
porting the catalogue engine to Node, which encodes judgement in code against `CONTRIBUTING.md`'s rule; two routers,
`design-ux` and `design-ui`, which would compete for every request that is both.

**Reverses if** a skill elsewhere becomes the maintained reference for a craft area and following it beats keeping our
own file current; that area is then credited and linked from its skill rather than rewritten again.

### 37 · Internal knowledge hubs are a category of their own, with their builder ported to Node

**Decision.** A company's internal hubs — area guides published as linked artifacts with one design — ship as a `hub`
category: the `hub` router (which hubs, in what order) and `hub-intake`, `hub-build`, `hub-atlas`, `hub-audit`. The
skills arrived as five Spanish skills with `references/`, `assets/` and Python scripts; they were rewritten to the
plugin's shape: one `SKILL.md` each in English, doctrine in `capabilities/hub/doctrine/`, client-facing templates in
es-MX under `capabilities/hub/templates/`, and the scripts ported to `.mjs` under `capabilities/hub/engine/`, where an
exact answer exists (token derivation and contrast, HTML assembly, a switcher edit verified byte-for-byte outside its
two blocks, link and pattern checks). Hub files live in the company store under `hubs/`; the map, the questionnaire and
the audit report are markdown, and `content.json` and the built HTML are derived from them. Archify is recommended for
diagrams and installed only when the operator says yes; Mermaid or SVG is the default without it.

**Evidence.** The skills are the practice's own (maintainer, session of 2026-10-18), so they are adapted, not credited.
The Python build and the Node port produce the same HTML for the shipped example, apart from colour tokens one unit
apart where Python rounds half to even. Python would have been a second runtime on every client machine for code with
no judgement in it.

**Rejected:** shipping the folders as they came, which `test/suite.test.mjs` refuses and which nests files a skill
does not load; keeping the Python scripts beside Node; spreading the skills across `engineering` and `design`, which
would hide one track behind two routers; shipping Archify, which the no-third-party-skill rule forbids.

**Reverses if** the vendored store table (`capabilities/method/method.json`) gains a `hubs/` entry from the Web
repository's export, in which case `hubs/` paths follow it; or if hubs move to a first-party documents connector, in
which case the engine's HTML step is replaced by that connector.

### 38 · The mapping roadmap is a derived page, published at setup and republished over itself after every session

**Decision.** Setup publishes a roadmap of the whole field guide as an artifact, for the consultant and the company's
direction, and every mapping session closes by rebuilding it with `tools/roadmap.mjs` and publishing it over the same
artifact, whose address is kept in `00-ESTADO.md`. The page is view-only: questions are answered in the conversation
and written into the markdown documents, which stay the source of truth. A person may skip a question
(`— omitido —`) or say nobody knows (`— no se sabe —`); both are written into the field, and the second is a finding
rather than a question to repeat. Sessions are cut to 45 minutes and 12 questions for one role. Step states that no
document can prove live in `00-ESTADO.md` rather than in a new store document, because the store layout is vendored
from the playbook and a new document would have to come from the Web repository's export.

**Evidence.** The maintainer's request of 2026-12-15: the engagement runs in a claude.ai project synced to the client's
Drive, the direction sees the roadmap, it covers the whole field guide, and nobody should have to remember what to ask
next. A tap on the decision card chose view-only over a form inside the artifact.

**Rejected:** a form inside the artifact backed by its own database, which would be a second source of truth to
reconcile with the store; a roadmap document in the store, which the vendored layout does not have; a hook that
publishes, which cannot exist — no hook holds a connector — so the hook only says the page is stale, and in chat on the
web, where hooks do not run, the skill's closing order is the whole control.

**Reverses if** the playbook's field guide or store layout gains its own roadmap or session record, in which case the
tool reads that instead of `00-ESTADO.md`; or if artifacts gain a way to be republished without a session.

### 39 · This repository follows the Xenth AI repository standard, with its documents kept in `xenthai/`

**Decision.** The repository adopts the platform's repository standard and delivery architecture
(`Xenthai/SaaS`, `docs/platform/`): `AGENTS.md` holds the rules and `CLAUDE.md` is the single line `@AGENTS.md`;
`.editorconfig` and `.github/pull_request_template.md` sit at the root; a root `docs/README.md` maps the documents and
`docs/operations/delivery.md` describes how a change reaches a client. Two exceptions are taken. The documents stay in
`xenthai/` (`DECISIONS.md`, `ROADMAP.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `IDEAS.md`), and the toolchain is npm, not
pnpm. There is no `docs/ARCHITECTURE.md`: the Architecture section of `AGENTS.md` is the architecture document
(until 2027-01-01, when it moved to `docs/ARCHITECTURE.md` to keep `AGENTS.md` a short map).

**Evidence.** The organization's repositories adopted one standard on 2026-12-17, so each is read the same way. The
plugin ships as the `xenthai/` folder and `xenthai/test/ops.test.mjs` asserts the shape of the repository (the catalogue
at the root, the plugin at `./xenthai`). Claude Code installs a plugin's dependencies with npm and `--ignore-scripts`,
which is why `CONTRIBUTING.md` forbids a dependency that needs a lifecycle script. The platform standard records both
exceptions in its § 9.

**Rejected:** moving the plugin's documents into a root `docs/` tree (`docs/decisions/`, `docs/roadmap/`). It would
split this file, the roadmap and the changelog from the plugin that cites them by path, and it would change the shipped
shape the tests assert. Also rejected: switching to pnpm for uniformity, because the install path a client runs is npm.

**Reverses if** the platform standard drops or changes these exceptions, or if the plugin stops shipping as one folder,
for example when the catalogue and the plugin move to separate repositories because the desktop app can resolve a
plugin in another repository.

### 40 · A client's quotes are checked by code against the transcript, when there is one

**Decision.** `tools/quotes.mjs` compares the quotes of an interview entry with the session's transcript and fails on
one that is not there word for word, or on a cut that drops a negation. It runs as a step of the session doctrine, not
as a hook. The transcript is read where it is and never copied into the store.

**Evidence.** `04-evidencia/ENTREVISTAS.md` asks for what a person said in their own words and other documents cite it,
but nothing compared the two. Whether a string is in a file has an exact answer, which is where this plugin allows
code. The idea comes from RinDig's icm-architect, reviewed on 2026-12-23 and credited in `NOTICE.md`; the code is ours.

**Rejected:** adopting icm-architect whole, because its entry file, stages and maps duplicate `AGENTS.md`, the tracks
and the store layout; copying its Python script, which would add a second runtime to every client machine; requiring a
transcript, because many sessions are not recorded; judging whether a quote is fair, which stays with a person.

**Reverses if** the check fails faithful quotes often enough that people stop reading it, for example because the
transcripts clients export are too inaccurate to compare word for word.

### 41 · What the plugin says about Claude is re-read against its documentation, and a public link needs a yes, not a pair of hands

**Decision.** The passages that describe Claude Code, the desktop app and the Drive connector were re-read against their
documentation and tool definitions of 2026-12-24, and corrected where the product had moved. One changes who does the
work: the session may open the assets folder to "anyone with the link" and share the `digest` folder, after the operator
says yes to that folder by name. The guard still announces a share and never blocks it, and now says when the recipient
is anyone with the link.

**Evidence.** `share_file` takes `permissionId: "anyoneWithLink"`, which the documents said did not exist; the call was
read in the tool's definition and not made against a client's folder. Eight descriptions sent work to a skill by a name it
lost in the renaming (`use doctor`), and `test/skills.test.mjs` now refuses that. Scheduled tasks in the cloud no longer
need a repository, and a session's recurring jobs expire after thirty days, not seven; the choice of a Desktop task stands
on the two reasons left.

**Rejected:** letting the session open the folder without asking, because the link reaches everyone and Drive does not
say who used it. Also rejected: shortening the 49 descriptions in the same change. They cost about 7,200 tokens in every
session, but they are the only trigger surface, and no routing measure could be run before and after.

**Reverses if** the connector drops the public link, or Drive refuses it on clients' folders often enough that the manual
step is the honest default.

### 42 · Every new conversation opens with the next step of the mapping

**Decision.** The SessionStart hook computes the one thing a client's engagement owes next (`nextStep` in
`tools/roadmap.mjs`) and tells the session to open its first reply with it. A claude.ai project, where hooks do not run,
gets the same order from a project-instructions template that `plugin-setup` fills in and a person pastes once. Between
sessions, a weekly routine active from day one prepares the next session for the consultant; it writes and sends nothing.

**Evidence.** With a company bound, the hook announced the binding and the plugin root and nothing about where the
mapping stood, so the session advanced only if somebody asked. The field guide asks for the company's project "con sus
instrucciones" (step `setup-11`), and no text for those instructions existed. The maintainer chose the weekly routine on
2026-12-24. It is the one exception to decision 4: its input is the documents in the store and not the journal, so it can
run in the company's Claude project.

**Rejected:** leaving it to `engagement-resume`'s description, because a skill runs only when something triggers it.
Computing a position when `00-ESTADO.md` is not on the machine, because a cloud session starts with an empty disk and
would report a half-mapped company at zero. Repeating the order on a resumed or compacted conversation, which would
interrupt work under way.

**Reverses if** operators ask for silence at the start of a session, or if hooks start running in projects on the web, in
which case the template's opening half is redundant.

### 43 · Editing a Google document with no company open warns once and is never blocked

**Decision.** With no company bound, a write through the Google Docs, Sheets or Slides connectors goes through with one
warning per session, to the person and to Claude. The two vetoes stay as they were. What the guard announces now travels
as `systemMessage` and `additionalContext`.

**Evidence.** Run with no binding, the guard refused `create_file` in Drive and let `update_doc` and `update_values`
through in silence. The hooks reference says Claude never sees the stderr of a hook that exits 0 and a person sees it
only in debug logging, so the notice of a share, written there, had reached nobody.

**Rejected:** vetoing those writes as Drive's are, the owner's call on 2026-12-24: the plugin is installed for a person's
every session, and it would stop them from editing any document outside a client's folder. Also rejected: warning on every
call, which teaches people to stop reading it.

**Reverses if** a client's document is edited from an unbound session after the warning.

### 45 · The skill descriptions are half as long, and routing decided whether that shipped

**Decision.** The 49 descriptions go from 27,792 to 13,959 characters. They keep when to invoke a skill and which
neighbour it is not, and lose how it works. They ship because, over the same requests, they route no worse than the long
ones did.

**Evidence.** A description is the only thing that triggers a skill, and all of them load in every session. 138 labelled
requests, three shuffled orders per version, the same order for both, classified by Sonnet from the descriptions alone:

| Requests | Long | Short |
| --- | --- | --- |
| Test split, 59 | 163 of 177 (92.1%) | 165 of 177 (93.2%) |
| Train split, 79 | 221 of 237 (93.2%) | 228 of 237 (96.2%) |

A first round over 118 requests had the short ones ahead overall, 327 against 323 of 354, and behind on the test split,
134 against 137 of 150. That failed the bar. Three descriptions got a trigger back, two of them after reading a test miss, so
the test split is no longer blind to them. Twenty new requests were written for triggers the trimming had dropped; both
versions got all of them right, so they show no loss and no gain.

**What this does not show.** The differences are a few answers wide: read them as no worse, not as better. A classifier
agent read each list whole and answered every request in one batch. `test/skill-eval.mjs`, one call per request, was not
run, because it needs a signed-in CLI. In a real session other plugins' skills compete too.

**Rejected:** trimming with no measure; and publishing after the first round on the strength of its total.

**Reverses if** `skill-eval.mjs`, or use, shows a request the long descriptions routed and these do not. Give that skill
its trigger back rather than restoring them all.

### 46 · GitHub refuses a red change to `main`

**Decision.** A ruleset on `main` requires the job `test`, on a branch up to date with `main`, with no bypass (owner,
2026-12-30).

**Evidence.** A push to `main` is a release to every client, and until now nothing but the author's care stood before
it. This repository is public, so the workflow runs and rulesets are available at no cost.

**Rejected:** a receipt of the author's own run in the commit message. Something has to read it before the change ships,
and here nothing runs between a merge and a client.

**Reverses if** the workflow stops running, which would block every merge.
