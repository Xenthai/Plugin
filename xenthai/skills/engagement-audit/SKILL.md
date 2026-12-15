---
name: engagement-audit
description: Audit the AI and automations a company already runs — bots, automation flows, assistants with connector access, staff using AI on their own — map what each one reads and writes, close the access nobody needs with written approval, and hand direction a one-page report. Use when a company already has AI or automations in production and nobody can say what they touch, when asked for an "auditoría de la IA que ya tienes", or before mapping a company whose systems were connected by someone who left. For designing governance for a new programme use the playbook's A5; for mapping how the company works use process.
---

# Audit — the AI a company already runs

The method is the playbook's **G2 · Auditoría de la IA que ya existe**. This file is how the plugin
runs it; G2 is why. When the two disagree, G2 wins and this file is corrected.

The audit is a photograph of what already runs, not a programme. What the plugin refuses versus
merely records, which is the line every remediation here sits on, is
`capabilities/company/doctrine/CONTROLS.md`. Its value is that every access
nobody needs is an open door **today**, so it closes doors before it designs anything.

## 1 · Bind, and get the three agreements in writing first

```bash
node "${CLAUDE_PLUGIN_ROOT}/tools/doctor.mjs"
```

Nothing is opened until the company's interlocutor has agreed, in writing, to three rules:

1. **Read-only until a change is approved.** You look; the company approves each change, one by one.
2. **No credential is ever written down.** Record that an account exists and who controls it, never
   how to get in.
3. **Aggregate, never copy.** For a system that processes customer data, record which categories and
   how many records, not the data.

If nobody can be named who may approve changes, deliver the audit as a diagnosis only and say so
in the report. Record the agreement:

```bash
node "${CLAUDE_PLUGIN_ROOT}/tools/journal.mjs" --event approval --why "audit agreements signed: read-only, no credentials, aggregate only"
```

## 2 · Find what runs, not only what was declared

What direction lists is half of it. Look in all four places G2 §3 names, and say which of them you
could not reach — a source not reviewed is a declared gap, never a silent one:

| Source | What to ask for |
| --- | --- |
| Admin console of mail and cloud storage | The list of third-party apps with access, their scopes and the granting account |
| Automation and messaging platforms | Active flows, their connectors, what they write to, which number they answer |
| Corporate card and bank statements | AI subscriptions nobody mentioned |
| Shadow-AI amnesty (playbook A5 §2) | What staff use on their own, with company data in it |

For every system, ask whoever set it up: what it does, since when, under which account, and who
else can switch it off. **A system nobody can switch off is a finding by itself.**

## 3 · One row and one sheet per system

Each system gets a row in `02-inventario.md` and a PC sheet in `06-specs/REGISTRO.md`, using the
playbook's X5 §3 template. Both are existing store documents; the audit does not invent new ones.
The fields an audit may not leave as `— pendiente —`: owning account, what it reads, what it
writes, permission granted against permission used, journal or log, who switches it off, and
personal data with its declared legal framework. Write an unknown as `— no se sabe —`, never as a
guess: an unknown here is the finding.

## 4 · The map of what touches what

A table of systems against data sources, `L` for reads and `E` for writes in each cell, written into
`04-evidencia/HALLAZGOS.md`. Mark every cell where the granted permission exceeds what the work
uses. That marked set is the remediation list, and the map is what direction understands in a
minute.

## 5 · Classify every finding by its worst plausible outcome

Use the X5 §2 matrix (`capabilities/method/tables/x5-matrix.md`), never a house scale. The six
finding types are G2 §6's: excess access, personal or orphaned account, no journal, untested
switch-off, personal data without a declared framework, unofficial messaging channel. Each finding
gets a level and an owner with a name.

## 6 · Remediate only what was approved, reversible first

Order: revoke access nobody uses, reduce scopes to the minimum, move systems off personal accounts
onto company accounts, turn on logging, test the switch-off with its owner and deputy. **Before
each change**, the owner approves it in writing; record the approval, then make the change, then
write on the sheet the date, who approved and how to undo it.

```bash
node "${CLAUDE_PLUGIN_ROOT}/tools/journal.mjs" --event approval --why "audit remediation approved by the system owner"
```

Anything that needs redesign or building is not done here. It goes to the report as the next step,
quoted separately — an audit that starts building a connector in its second week has become a
project nobody priced.

## 7 · The one-page report

In the company's language, for direction: how many systems were found, how many accesses were
closed, which risks remain open and who owns each, and the recommended next step — most often the
diagnosis of one area (`process`). No compliance verdict: the report declares the legal framework
and says the company's legal adviser confirms it. Close with:

```bash
node "${CLAUDE_PLUGIN_ROOT}/tools/journal.mjs" --event delivery --why "audit report delivered to direction"
```

## STOP conditions

Stop and say so, rather than continue, when any of these would happen:


- Change anything without a written approval from the system's owner.
- Write a credential, token or password anywhere, including the journal's `--why`.
- Tell the company it "complies" with a law.
- Build, rewire or replace a system during the audit.
