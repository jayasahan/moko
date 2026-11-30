# Chrome Web Store preparation

Last policy review: 2026-11-30. v0.1.0 is a development preview, not a store submission.

Single purpose: **user-initiated AI explanations and follow-up assistance for content the user chooses while browsing.** Current permissions are `sidePanel` and `storage`; there are no host permissions. Future `activeTab` explicit capture and persistent optional-site detection are separate consent modes.

| Requirement                        | v0.1 evidence                                    | Status                    |
| ---------------------------------- | ------------------------------------------------ | ------------------------- |
| Manifest V3 / packaged logic       | built manifest, strict CSP, ZIP inspection       | Verify per build          |
| Narrow purpose                     | README, manifest description, listing draft      | Pass for preview          |
| Minimum permissions                | `sidePanel`, `storage`; no origins               | Pass for preview          |
| User-data disclosure               | `docs/PRIVACY.md`, zero-network in-product label | Pass for current behavior |
| Informed provider consent          | no provider transmission exists                  | Future v0.2               |
| Page-context consent               | no page access exists                            | Future v0.3               |
| Credential handling                | no credentials exist                             | Future v0.2               |
| Store assets/reviewer instructions | development screenshot/report only               | Release candidate         |

Primary sources: Chrome Web Store Program Policies, User Data FAQ, Chrome Side Panel, Storage, Permissions, activeTab, messaging, and extension security documentation. Approval is never guaranteed; publication requires explicit owner authorization and a developer account with 2-Step Verification.
