# ADR 0001: v0.1 is a zero-network foundation

Date: 2026-11-30. Status: accepted.

v0.1.0 includes a useful native side-panel interaction and local mock streaming but no provider, credential, content script, host permission, or page capture. This makes design and platform behavior reviewable without prematurely creating user-data or secret-handling risk. Provider onboarding belongs to v0.2.0; page access belongs to v0.3.0 with explicit permission and context-preview UX.
