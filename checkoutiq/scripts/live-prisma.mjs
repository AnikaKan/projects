import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const prismaCli = require.resolve("prisma/build/index.js");
const args = process.argv.slice(2);

if (args.length === 0) {
  throw new Error("Pass a Prisma command, for example: generate or migrate deploy.");
}

const localDevelopmentUrl = "postgresql://checkoutiq:checkoutiq_local_only@127.0.0.1:5433/checkoutiq_live?schema=public";
const result = spawnSync(
  process.execPath,
  [prismaCli, ...args, "--schema", "prisma/live/schema.prisma"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      LIVE_DATABASE_URL: process.env.LIVE_DATABASE_URL ?? localDevelopmentUrl,
    },
  },
);

if (result.error) throw result.error;
process.exit(result.status ?? 1);
