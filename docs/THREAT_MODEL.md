# Threat model

Last reviewed: 2026-11-30. Scope: v0.1.0 foundation plus recorded future risks.

| Threat                            | v0.1 control                                                     | Residual/future risk                                          |
| --------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------- |
| Malicious webpage                 | No content script or host access                                 | v0.3 requires isolated UI, bounded capture, sender validation |
| Message forgery                   | Strict discriminated schemas, size limits, no privileged handler | Future handlers require sender/context checks                 |
| XSS / hostile AI HTML             | React text rendering; no raw HTML/eval; strict extension CSP     | Safe Markdown policy required later                           |
| Dependency/remote-code compromise | Minimal dependencies, lockfile/audit, locally bundled code       | Review updates and package output each release                |
| Credential theft                  | No credentials in v0.1                                           | Session/gateway/vault design required in v0.2                 |
| Accidental network egress         | Mock provider has no fetch path; browser test observes requests  | Live provider disclosure/consent required later               |
| Service-worker termination        | Idempotent listeners; settings in storage                        | Pending requests need restart-aware behavior later            |
| Cross-tab context mixing          | No page context in v0.1                                          | Bind future context to tab/document/navigation identity       |
| Prompt injection                  | No webpage input; future page text designated untrusted evidence | Provider prompts and preview require adversarial tests        |
| Sensitive logs                    | No prompt/key logging                                            | Central redaction needed for provider errors                  |

Chrome local storage is not encrypted. A future AES-GCM/passphrase vault can reduce at-rest exposure but cannot protect an unlocked key from a compromised extension, dependency, DevTools, malware, or local account. OpenAI and other providers may require or recommend server-side secret handling; a user-controlled local/self-hosted gateway is the preferred path where direct browser keys conflict with provider guidance.
