import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

/**
 * The routing evaluation needs a signed-in CLI, so it stays outside the gate; what it reads does
 * not. A skill renamed or added without its queries leaves the evaluation refusing to start, and
 * nobody learns it until the day a measure is needed. Its self-test makes no call.
 */
const res = spawnSync(process.execPath, [join(HERE, "skill-eval.mjs"), "--self-test"], { encoding: "utf8" });
process.stdout.write(res.stdout ?? "");
process.stderr.write(res.stderr ?? "");
process.exit(res.status ?? 1);
