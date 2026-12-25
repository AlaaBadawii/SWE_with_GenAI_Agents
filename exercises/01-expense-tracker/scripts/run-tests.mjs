import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const projectRoot = process.cwd();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "expense-analytics-test-"));
const tscBin = path.join(
  projectRoot,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsc.cmd" : "tsc"
);

function collectTestFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTestFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".test.js")) {
      results.push(full);
    }
  }
  return results;
}

try {
  execFileSync(
    tscBin,
    [
      "--module",
      "commonjs",
      "--moduleResolution",
      "node",
      "--target",
      "ES2020",
      "--lib",
      "ES2020,DOM",
      "--strict",
      "--esModuleInterop",
      "--skipLibCheck",
      "--outDir",
      tmpDir,
      "src/lib/analytics/__tests__/analytics.test.ts",
    ],
    { cwd: projectRoot, stdio: "inherit" }
  );

  const testFiles = collectTestFiles(tmpDir);
  if (testFiles.length === 0) {
    throw new Error("No compiled test files found.");
  }

  execFileSync(process.execPath, ["--test", ...testFiles], {
    cwd: projectRoot,
    stdio: "inherit",
  });
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
