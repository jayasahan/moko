# Agent workflow

The orchestrator fixes architecture, contracts, file ownership, dependencies, and acceptance criteria before parallel implementation. Use no more than four concurrent agents. Specialists work in non-overlapping files; root package files, WXT config, shared contracts, and status records remain orchestrator-owned unless reassigned.

Implementers return changed files and actual evidence. A different security/QA agent independently reviews the built result. Failures follow reproduce → root cause → fix → regression test → rerun → verify. Agent instructions do not create sandbox boundaries; the orchestrator must keep read-only reviews read-only.

Project agents live in `.codex/agents/`; reusable focused guidance lives in `.agents/skills/`. A fresh Codex session is recommended after these files are added so automatic discovery and `.codex/config.toml` take effect.
