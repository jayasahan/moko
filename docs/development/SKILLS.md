# Project skill inventory

Last reviewed: 2026-11-30.

Custom repository skills are `moko-extension-engineering`, `moko-byok-security`, `moko-provider-integration`, `moko-design-system`, `moko-localization`, `moko-release-compliance`, and `moko-quality-gate`. They contain development guidance only and are excluded from the runtime extension bundle.

Requested external sources were reviewed before installation:

| Source                     | Selected skills                                                               | License                            | Execution review                                                       |
| -------------------------- | ----------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------------------------- |
| `obra/superpowers`         | test-driven-development, systematic-debugging, verification-before-completion | MIT                                | Prescriptive workflow; supporting scripts require task-specific review |
| `anthropics/skills`        | frontend-design, webapp-testing                                               | Apache-2.0 per selected folder     | webapp-testing includes Python helper; not executed blindly            |
| `vercel-labs/agent-skills` | web-design-guidelines                                                         | MIT declaration in upstream README | Instruction/reference bundle; no executable script in selected skill   |

Installations must be pinned to an inspected full commit, use `-a codex -y --copy`, never `-g`, and run with `DISABLE_TELEMETRY=1`. Record exact commits and `skills-lock.json` here after a successful project-local install. A fresh Codex session may be required for discovery.

All six selected skills were copied to `.agents/skills` with telemetry disabled and project scope. `skills-lock.json` records the exact commits, paths, and hashes. Bundled third-party helpers were left unexecuted.
