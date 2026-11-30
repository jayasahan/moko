# moko? repository guidance

moko? is a privacy-conscious Manifest V3 browser assistant. Keep its single purpose narrow: user-initiated AI explanations and follow-up help for content the user chooses.

## Engineering rules

- Use pnpm, strict TypeScript, React, WXT and the existing CSS token system.
- Keep runtime code bundled; no remote scripts, `eval`, `new Function` or unsafe HTML.
- Treat webpage content, provider output and extension messages as untrusted data.
- Never add host permissions, telemetry, credentials, network services or provider endpoints without explicit feature scope and updated privacy/threat-model evidence.
- Avoid shared-file edits during parallel work. Root package files, `wxt.config.ts`, message contracts and architecture records require orchestrator ownership.
- Preserve user changes and avoid destructive Git operations.

## Required verification

Run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` for implementation changes. Run browser E2E and accessibility checks when the affected surface is covered. Inspect the built manifest and ZIP before a release report.

## Source of truth

Read `docs/ARCHITECTURE.md`, `docs/THREAT_MODEL.md`, `docs/TESTING.md`, and `docs/development/PROJECT_STATUS.md` as relevant. Update documentation with behavior changes.
