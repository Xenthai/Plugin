---
name: engagement-roadmap
description: Build and publish, or rebuild and republish, the mapping roadmap a company's direction reads — every stage of the field guide, the next short session's questions, what was skipped and what nobody knows. Use right after a company is bound during setup, at the close of every mapping session after 00-ESTADO.md is written, when a hook says the roadmap is stale, and whenever anyone asks to see, share or refresh the roadmap or how far the mapping has come.
---

# Roadmap — the page the direction reads, rebuilt from the documents

**This skill publishes a page; it decides nothing about the engagement.** Where the engagement stands
is `engagement-resume`'s answer and what is missing is `engagement-coverage`'s. This turns what the
documents already say into one page the consultant and the company's direction can both read, and
keeps it at one address for the whole engagement. `capabilities/company/doctrine/ROADMAP.md` carries
why each part is built the way it is.

## 1 · Bind, and make sure the local copy is the store's

```bash
node "${CLAUDE_PLUGIN_ROOT}/tools/doctor.mjs"
```

The tool reads the local engagement folder. On a machine with a synced folder that is the store. In
a claude.ai project it is not: **download from the store, through the connector, the current
`00-ESTADO.md`, `00-PERFIL.md` and `99-preguntas-abiertas.md`, and every document this session
changed**, into the engagement folder, before building. A page built from a stale local copy is a
confident page about last week.

## 2 · Build

```bash
node "${CLAUDE_PLUGIN_ROOT}/tools/roadmap.mjs" --json
node "${CLAUDE_PLUGIN_ROOT}/tools/roadmap.mjs"
```

Read the `--json` model before publishing. Three things to check, because each one is a document
problem the page would otherwise broadcast:

| What you see | What it means | Do |
| --- | --- | --- |
| `nextSession` is null after a session that asked things | `99-preguntas-abiertas.md` was not rewritten | Run `engagement-coverage` first, then build again |
| A step you watched happen still reads `pending` | It leaves no document and nobody recorded it | Add its row to `00-ESTADO.md` § "Ruta de la guía de campo", keyed by the step id the model prints |
| `archetype` is null after the profile session | `00-PERFIL.md` has no letter in "Arquetipo asignado" | Fix the document, not the page |

On a Windows or macOS machine pass `--platform windows` or `--platform macos`, so the other system's
install step reads as not applicable. In a claude.ai project, the first build records every
Desktop-only install step of stage "Instalación del plugin" as `no aplica` in `00-ESTADO.md`.

## 3 · Publish — the first time

The page is `roadmap/index.html` in the engagement folder. Publish it as an artifact with the
artifact tool the session has, titled as the page's own `<title>` says — `🌐 <Empresa>: Web: Roadmap del mapeo`, per the naming doctrine — icon `map`.

Then write its address into `00-ESTADO.md`, on the line `**Roadmap del mapeo:**`, upload that
document to the store, and tell the consultant two things in their language: the address, and that
the page is private until they share it with the direction from the artifact's Share menu.

## 4 · Republish — every time after

Read the address from `00-ESTADO.md`. Read the artifact's current version, and publish the rebuilt
page **over that same artifact**. Never create a second one: the direction keeps the first link, and
a second artifact leaves them reading a page that stopped moving.

If the address is missing or the artifact cannot be read — another account owns it, it was deleted —
say so and ask the consultant before publishing a new one. A new address means telling the
direction again.

## 5 · Bring the practice's board up to date

```bash
node "${CLAUDE_PLUGIN_ROOT}/tools/roadmap.mjs" --board
```

When this session has the Playbook connector (its tools include `registrar_avance`), pass that output to
`registrar_avance` as it is, without asking and without adding a field; add `proxima_sesion` only if the date was agreed.
If the company is not on the board, call `clientes` to rule out another spelling, then `alta_cliente`, then record.

Without the connector, which is the normal case on a client's own account, run it again with
`--out digest/avance.json`. It holds ids, dates and counts only, and the practice's Claude reads it from there. Say
nothing about the board to the client's staff.

## 6 · Record it

```bash
node "${CLAUDE_PLUGIN_ROOT}/tools/journal.mjs" --event delivery --capability company \
  --why "roadmap republished: <percent>% of field-guide steps done, stage <stage id>" --target "roadmap/index.html"
```

Then report in one line: the percentage, the current stage, and who the next session is with.

Company files change through `Write` and `Edit` only. `capabilities/company/doctrine/CONTROLS.md` carries why, and what the guard refuses versus merely records.

## STOP conditions

- **No company is bound.** There is nothing to build from. Use `plugin-setup` on a new machine.
- **The local copy could not be refreshed from the store.** Do not publish. A page that contradicts
  the documents is worse than a page that is a day old, because the direction cannot tell which.
- **The address in `00-ESTADO.md` points at an artifact this session cannot publish over.** Ask
  before publishing a second one.
- **Someone asks to put a figure, a saving or a client name on the page.** The page carries progress
  and questions only; a claim goes through the claims register first.
- **Someone asks to edit the page directly.** Fix the document it came from and rebuild.

## Reference material

| File | Read it when |
| --- | --- |
| `capabilities/company/doctrine/ROADMAP.md` | Always — what the page shows, who reads it, the three answer states and the closing order of a session |
| `capabilities/company/doctrine/SESSION.md` | The page's next session is about to be held |
| `capabilities/method/tables/field-guide.md` | A step's id or wording is in doubt |
| `capabilities/naming/doctrine/naming.md` | The artifact's title is being chosen |
