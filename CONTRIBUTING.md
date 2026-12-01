# Contributing

Read `AGENTS.md`, `docs/ARCHITECTURE.md`, and `docs/TESTING.md` before changing code. Keep changes focused, preserve least privilege, add regression coverage, and update behavior documentation. Never commit keys, tokens, private page content, provider responses, or real user data. For implementation changes, run `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`; run relevant browser and accessibility checks when available. Report the exact commands and outcomes, and distinguish mocked fixtures from live provider checks.

Contributions are expected to be offered under the repository's source-available license. Do not add dependencies or assets without recording their license in `THIRD_PARTY_NOTICES.md`.
