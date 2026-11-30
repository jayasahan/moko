# Third-party notices

This file records direct runtime and development dependencies for v0.1.0. Exact resolved versions are authoritative in `pnpm-lock.yaml` after installation.

| Project                                          | Purpose                     | License                          | Source                                                                   |
| ------------------------------------------------ | --------------------------- | -------------------------------- | ------------------------------------------------------------------------ |
| WXT / @wxt-dev/module-react                      | Extension build framework   | MIT                              | https://github.com/wxt-dev/wxt                                           |
| React / React DOM                                | UI runtime                  | MIT                              | https://github.com/facebook/react                                        |
| Lucide React                                     | Locally bundled icons       | ISC                              | https://github.com/lucide-icons/lucide                                   |
| Zod                                              | Runtime boundary validation | MIT                              | https://github.com/colinhacks/zod                                        |
| Vite / TypeScript                                | Build and language tooling  | MIT / Apache-2.0                 | https://github.com/vitejs/vite / https://github.com/microsoft/TypeScript |
| Vitest / Testing Library / Playwright / axe-core | Verification tooling        | MIT / MIT / Apache-2.0 / MPL-2.0 | Their official repositories                                              |

The moko? brand icon is original project artwork and contains no third-party asset.

Repository-local development skills are not shipped in the extension bundle. Their provenance and licenses are recorded in `docs/development/SKILLS.md`.
