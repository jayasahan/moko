# Chrome Web Store preparation

Policy and manifest review date: 2026-12-02. v0.2.1 is a local development preview; this document is not a store approval or legal determination. Recheck current official policy and the final package before submission.

Single purpose: **user-initiated AI explanations and follow-up help for content the user chooses.** v0.2.1 accepts text the user enters; it does not access webpage content.

| Area                         | v0.2.1 evidence to inspect                                                                                                                   | Status                                                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Manifest V3 and bundled code | Built manifest and archive; confirm no remote executable code                                                                                | Built manifest and package validation passed; see release report                                           |
| Permissions and origins      | `sidePanel`, `storage`, and direct network origins `openrouter.ai` and `generativelanguage.googleapis.com`                                   | Built manifest inspected; exact origins and permissions recorded in release report                         |
| Data disclosure              | Privacy policy and provider setup disclose direct prompt/context and key transmission to the selected provider; inspect first-use disclosure | Documentation updated; verify final in-product copy and screenshots before submission                      |
| Credential handling          | Session storage or encrypted local vault; Gemini's direct browser-held key risk and Google's server-side guidance are documented             | Local implementation and package checks recorded; Google's server-side key recommendation remains relevant |
| Narrow purpose               | README, manifest description and listing language                                                                                            | Owner review required before any store submission                                                          |
| Tracking                     | No analytics or telemetry intended                                                                                                           | No separate v0.2.1 tracking/package audit result recorded                                                  |
| Reviewer evidence            | Screenshots, test evidence, permission rationale, privacy URL                                                                                | Local screenshots and package evidence exist; submission materials remain pending                          |

Primary references: [Chrome Web Store Program Policies](https://developer.chrome.com/docs/webstore/program-policies/), [User Data FAQ](https://developer.chrome.com/docs/webstore/user_data/), [Manifest V3](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3), [Chrome permissions](https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions), and [extension security](https://developer.chrome.com/docs/extensions/develop/security-privacy/stay-secure).

Do not publish without the owner's explicit approval. Store review outcomes are not guaranteed. Update the compliance matrix using the actual built manifest and package, not source configuration alone.
