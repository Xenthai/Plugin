# Delivery

Verified against 12c0c53 on 2026-12-17.

How a change reaches a client's machine from this repository. The platform's pipeline is described in the
[delivery architecture](https://github.com/Xenthai/SaaS/blob/main/docs/platform/delivery-architecture.md); this
repository is outside it, because nothing here deploys to Cloudflare. The facts below are read from the repository's
files, and the platform rules (merge, check, rollback by revert) from that architecture.

## What ships

| What | Where | Triggered by | How a client gets it |
| --- | --- | --- | --- |
| The marketplace catalogue `xenthai` | `.claude-plugin/marketplace.json` at the root | A push to `main` | `claude plugin marketplace add Xenthai/Plugin` |
| The plugin `xenthai` | `xenthai/`, manifest `xenthai/.claude-plugin/plugin.json`, entry `"source": "./xenthai"` | A push to `main` | `claude plugin install xenthai@xenthai` |
| The plugin `conecta` | `conecta/`, manifest `conecta/.claude-plugin/plugin.json`, entry `"source": "./conecta"` | A push to `main` | Not verified (below) |

The plugin is the `xenthai/` folder: its hooks, skills, tools, doctrine and scaffolds are what a client's machine
copies. Root `docs/` is not part of it. `scripts/install.ps1` installs the plugin on Windows for Cowork, Claude Code or
both, retrying the two steps that fail intermittently under Windows Defender.

The version is the commit. Neither `xenthai` manifest declares `version`, so the CLI resolves it to the commit SHA and
every push reaches an existing install. `xenthai/package.json` carries `0.2.0` for npm and the plugin system never
reads it. `conecta` does declare `version` (`1.1.0` today), so an existing `conecta` install moves only when that
string changes. `xenthai/CHANGELOG.md` is a record, written in the commit that ships the work. `xenthai/test/ops.test.mjs`
fails if a `xenthai` manifest declares a version or the changelog has an `[Unreleased]` section.

## From change to production

```mermaid
flowchart LR
    change["Branch and pull request"]
    check["npm test in xenthai<br/>run by the author, result in the pull request"]
    merge["Merge to main"]
    sync["The client's Claude Code<br/>syncs Xenthai/Plugin"]
    update["Update at the next session"]
    pinned["Checkout install<br/>moves only when the checkout does"]
    live["The client runs the new commit"]

    change --> check
    check --> merge
    merge --> sync
    sync --> update
    update --> live
    merge -.->|"installed from a local path"| pinned
```

There is no build, no migration and no upload between the merge and the client: the repository is the artifact. A
client that installed from a working copy instead of GitHub stays on that checkout.

## Checks before a merge

Run from `xenthai/`, after `npm install --ignore-scripts`:

```bash
cd xenthai && npm test
```

`npm test` runs every `test/*.test.mjs` suite, discovered by glob. It proves the repository's shape (the catalogue at
the root and the plugin at `./xenthai`, no declared version, no `[Unreleased]` section), the hooks, the journal, the
company guard, the skills' naming and the render engine. It needs Node 26.13.0 or later and a Chromium-family browser;
on an older Node `doctor.test.mjs` fails.

`--ignore-scripts` is required. Claude Code installs a plugin's dependencies that way, with a 60-second timeout. A
dependency that needs a lifecycle script installs cleanly on a developer machine and fails only on a client's. That is
why the plugin depends on `playwright-core` and never on `playwright`.

`.github/workflows/test.yml` runs the same tests and validates both manifests on every push and pull request. This
repository is public, so the workflow runs.

Nothing requires a green run before a merge: `main` has no branch protection and no ruleset (read on 2026-12-17). The
author runs the check on the commit, reads the workflow's result and pastes both in the pull request. The platform's
deploy gate is designed and not built
([decision](https://github.com/Xenthai/SaaS/blob/main/docs/platform/decisions/2026-12-17-deploy-gate-deferred.md), in a
private repository).

## Database migrations

None. This repository has no database and no Wrangler configuration. A company's documents and journal live in that
company's own store, never here.

## Rollback

The repository documents no rollback procedure of its own. The platform's rule for a change that must not return is to
revert the commit on `main` ([architecture § 8](https://github.com/Xenthai/SaaS/blob/main/docs/platform/delivery-architecture.md)).
The revert ships like any push: a client gets it at their next session. A client installed from a checkout has to
update the checkout. A journal row carries the commit the plugin was installed from, which tells which tree wrote it.

## Staging

None. The platform design has no staging for this repository, because nothing here is a Worker. A change is tried in a
working copy added with `claude plugin marketplace add <path to a checkout>`, which costs the auto-update.

## Not verified

- That `conecta` installs as `conecta@xenthai` and how an install of it updates.
- An install on a machine other than the maintainer's: `xenthai/DECISIONS.md` lists it as open.
- A Cowork session picking up a fresh install: `xenthai/DECISIONS.md` lists it as not measured.
- How long `npm test` takes.
