---
name: moko-quality-gate
description: Verify a moko? version with required static, unit, browser, accessibility, security, build, manifest, and package evidence before completion.
---

# moko? quality gate

Run the applicable checks from `docs/TESTING.md` and retain actual commands/results. For failures: reproduce, isolate root cause, fix, add regression coverage, rerun, then independently review. Do not disable, suppress, or relabel failing checks. A skipped mandatory check is a documented verification limitation. Critical/high security issues block production release.
