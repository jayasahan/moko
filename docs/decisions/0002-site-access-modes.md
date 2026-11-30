# ADR 0002: distinguish explicit and persistent site access

Date: 2026-11-30. Status: accepted for future implementation.

Explicit capture will use a user gesture with `activeTab`/context-menu semantics and temporary access. Automatic selection detection requires optional host permission on origins the user approves and dynamically registered content scripts. These modes have different capabilities and disclosures and must never be presented as equivalent. v0.1 requests neither.
