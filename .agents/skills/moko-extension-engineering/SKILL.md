---
name: moko-extension-engineering
description: Implement or review moko? Manifest V3 entrypoints, side-panel lifecycle, permissions, content scripts, and extension messaging.
---

# moko? extension engineering

Read `docs/ARCHITECTURE.md` and the relevant Chrome/WXT official API page before changing an entrypoint or permission.

- Keep service-worker behavior restart-safe and listeners registered synchronously.
- Define and test bounded message contracts before adding privileged handlers.
- Request only permissions required by implemented behavior. Persistent selection detection and `activeTab` are different modes; explain the trade-off.
- Content scripts never receive secrets or arbitrary privileged operations. Use isolated styling for future page UI.
- Inspect the built manifest and test the unpacked extension for platform changes.
