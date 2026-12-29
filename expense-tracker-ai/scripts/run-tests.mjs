import { execFileSync } from "node:child_process";
import path from "node:path";

const projectRoot = process.cwd();
const tscBin = path.join(
  projectRoot,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsc.cmd" : "tsc"
);

execFileSync(tscBin, ["--noEmit", "--incremental", "false"], {
  cwd: projectRoot,
  stdio: "inherit",
});

execFileSync(
  process.execPath,
  [
    "--import",
    "./tests/register-paths.mjs",
    "--test",
    "src/lib/analytics/__tests__/analytics.test.ts",
  ],
  {
    cwd: projectRoot,
    stdio: "inherit",
  }
);
