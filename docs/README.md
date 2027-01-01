# Documentation map

This repository is a Claude Code marketplace with the catalogue at the root and the plugin in `xenthai/`
(`.claude-plugin/marketplace.json` has `"source": "./xenthai"`). The plugin ships as that folder, so its documents live
there. **The root `docs/` folder does not ship with the plugin**: it holds only the repository's map, the
architecture and the delivery guide. Read [`AGENTS.md`](../AGENTS.md) for the rules and [`xenthai/README.md`](../xenthai/README.md) for what the
plugin does.

| Path | What lives there | Naming rule |
| --- | --- | --- |
| `docs/README.md` | This map | One file |
| [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) | How the binding, the journal, the render engine and the skills fit | One file |
| `docs/operations/delivery.md` | How a change reaches a client's machine, the checks, the rollback | Living guide, no date in the name |
| [`xenthai/DECISIONS.md`](../xenthai/DECISIONS.md) | What was chosen, the evidence, the rejected alternative, what would reverse it | Numbered entries in one file |
| [`xenthai/ROADMAP.md`](../xenthai/ROADMAP.md) | What is next, shipped and deliberately refused, by horizon | One file |
| [`xenthai/CHANGELOG.md`](../xenthai/CHANGELOG.md) | What changed, dated | One file, newest first |
| [`xenthai/CONTRIBUTING.md`](../xenthai/CONTRIBUTING.md) | How to write code here and why | One file |
| [`xenthai/IDEAS.md`](../xenthai/IDEAS.md) | Raw ideas, promoted to the roadmap once argued | One file |
| `xenthai/capabilities/*/doctrine/` | Why the work is done this way, read by skills | Upper-case file per subject |
| [`xenthai/INSTALL.md`](../xenthai/INSTALL.md), [`xenthai/MCP.md`](../xenthai/MCP.md) | Installing for a client; the connectors to authorize | One file each |

## Where new documentation goes

| Kind | Where |
| --- | --- |
| A decision | A numbered entry at the end of `xenthai/DECISIONS.md`, in that file's format |
| A roadmap item | `xenthai/ROADMAP.md`, in the horizon table that fits |
| A change a client could notice | `xenthai/CHANGELOG.md`, in the commit that ships it |
| An operating guide for this repository | `docs/operations/` |
| Why a skill works as it does | `xenthai/capabilities/<name>/doctrine/` |
| An external fact | The doctrine file or decision entry that cites it, with its source |

A fact lives in one file. A change updates the document that describes it in the same pull request.

## Standard paths this repository does not have yet

| Path | Why |
| --- | --- |
| `docs/decisions/` | Decisions live in `xenthai/DECISIONS.md`; the plugin ships as `xenthai/` and its tests assert that shape |
| `docs/roadmap/README.md` | The roadmap lives in `xenthai/ROADMAP.md`, in its own format |
| `docs/research/`, `docs/security/`, `docs/spec/`, `docs/programs/`, `docs/runbooks/` | Nothing of that kind exists here |

The exceptions are recorded in `AGENTS.md`, section "Platform standard and exceptions".
