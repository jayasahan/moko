# Chrome Web Store preparation

Policy and manifest review date: 2026-12-02. v0.2.0 is a local development preview; this document is not a store approval or legal determination. Recheck current official policy and the final package before submission.

Single purpose: **user-initiated AI explanations and follow-up help for content the user chooses.** v0.2.0 accepts text the user enters; it does not access webpage content.

| Area                         | v0.2.0 evidence to inspect                                                                                                           | Status                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- |
| Manifest V3 and bundled code | Built manifest and archive; confirm no remote executable code                                                                        | Verify final build                    |
| Permissions and origins      | `sidePanel`, `storage`, and the OpenRouter network origin required by direct requests                                                | Verify against built manifest         |
| Data disclosure              | Privacy policy identifies prompt/context and API key transmission to OpenRouter; in-product notice must be visible before first send | Verify implementation and screenshots |
| Credential handling          | Session storage or encrypted local vault; inspect extension-context boundaries and CSP                                               | Verify implementation and package     |
| Narrow purpose               | README, manifest description and listing language                                                                                    | Review before submission              |
| Tracking                     | No analytics or telemetry intended                                                                                                   | Scan package and dependencies         |
| Reviewer evidence            | Screenshots, test evidence, permission rationale, privacy URL                                                                        | Pending release preparation           |

Primary references: [Chrome Web Store Program Policies](https://developer.chrome.com/docs/webstore/program-policies/), [User Data FAQ](https://developer.chrome.com/docs/webstore/user_data/), [Manifest V3](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3), [Chrome permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions), and [extension security](https://developer.chrome.com/docs/extensions/develop/security-privacy/stay-secure).

Do not publish without the owner's explicit approval. Store review outcomes are not guaranteed. Update the compliance matrix using the actual built manifest and package, not source configuration alone.
