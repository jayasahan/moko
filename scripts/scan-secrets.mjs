import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const roots = ["entrypoints", "lib", "public", "tests"];
const patterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u,
  /\bsk-[A-Za-z0-9_-]{16,}\b/u,
  /\b(?:api[_-]?key|authorization|client[_-]?secret)\s*[:=]\s*['"][^'"]{8,}/iu,
];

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

const findings = [];
for (const root of roots) {
  for (const file of await files(root)) {
    if (/\.(?:png|ico)$/iu.test(file)) continue;
    const content = await readFile(file, "utf8");
    if (patterns.some((pattern) => pattern.test(content))) findings.push(file);
  }
}

if (findings.length) {
  console.error(`Potential secret material found in:\n${findings.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log("Secret scan passed: no credential-like material found.");
}
