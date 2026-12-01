import { access, readdir, readFile } from "node:fs/promises";
import path from "node:path";

const output = path.resolve(".output/chrome-mv3");
await access(output);
const manifest = JSON.parse(
  await readFile(path.join(output, "manifest.json"), "utf8"),
);
const expectedPermissions = ["sidePanel", "storage"];
const expectedHosts = [
  "https://openrouter.ai/*",
  "https://generativelanguage.googleapis.com/*",
];
const actualPermissions = [...(manifest.permissions ?? [])].sort();

const failures = [];
if (manifest.manifest_version !== 3)
  failures.push("manifest_version must be 3");
if (
  JSON.stringify(actualPermissions) !==
  JSON.stringify([...expectedPermissions].sort())
)
  failures.push(`unexpected permissions: ${actualPermissions.join(", ")}`);
if (
  JSON.stringify([...(manifest.host_permissions ?? [])].sort()) !==
  JSON.stringify([...expectedHosts].sort())
)
  failures.push(
    `unexpected host permissions: ${(manifest.host_permissions ?? []).join(", ")}`,
  );
if (manifest.content_scripts?.length)
  failures.push("content scripts are outside the current product scope");
const csp = manifest.content_security_policy?.extension_pages ?? "";
if (
  !csp.includes(
    "connect-src 'self' https://openrouter.ai https://generativelanguage.googleapis.com",
  )
)
  failures.push("expected provider connect-src origins are missing");

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const target = path.join(directory, entry.name);
      return entry.isDirectory() ? files(target) : Promise.resolve([target]);
    }),
  );
  return nested.flat();
}

for (const file of await files(output)) {
  if (file.endsWith(".map"))
    failures.push(`source map present: ${path.relative(output, file)}`);
  if (!/\.(?:js|html|css|json)$/u.test(file)) continue;
  const content = await readFile(file, "utf8");
  if (/\beval\s*\(|\bnew\s+Function\s*\(/u.test(content))
    failures.push(`dynamic execution found: ${path.relative(output, file)}`);
  if (/<script[^>]+src=["']https?:/iu.test(content))
    failures.push(`remote script found: ${path.relative(output, file)}`);
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Built package validation passed.");
}
