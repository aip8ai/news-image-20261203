import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED_BYTES = 929419;
const EXPECTED_DIGEST =
  "56de96c5bd3a49174c8b8f362dd5246b64d3b477f7f449430047febd6894d29e";

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function main(): void {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(scriptDir, "entry.png");

  if (!existsSync(sourcePath)) {
    fail(`entry.png not found at ${sourcePath}`);
  }

  const info = statSync(sourcePath);
  if (info.size !== EXPECTED_BYTES) {
    fail(
      `entry.png size mismatch: got ${info.size} bytes, expected ${EXPECTED_BYTES} bytes`,
    );
  }

  const payload = readFileSync(sourcePath);
  const digest = createHash("sha256").update(payload).digest("hex");
  if (digest !== EXPECTED_DIGEST) {
    fail(
      `entry.png sha256 mismatch: got ${digest}, expected ${EXPECTED_DIGEST}`,
    );
  }

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const destPath = join(outDir, "entry.png");
  mkdirSync(outDir, { recursive: true });
  copyFileSync(sourcePath, destPath);
  chmodSync(destPath, 0o644);

  // Re-read the written file and verify its hash, so a truncated or
  // corrupted copy is caught instead of reported as success.
  const writtenDigest = createHash("sha256")
    .update(readFileSync(destPath))
    .digest("hex");
  if (writtenDigest !== EXPECTED_DIGEST) {
    fail(
      `entry.png re-read sha256 mismatch: got ${writtenDigest}, expected ${EXPECTED_DIGEST}`,
    );
  }

  console.log(`wrote ${destPath}`);
  console.log(`bytes: ${info.size}`);
  console.log(`sha256: ${digest}`);
}

main();
