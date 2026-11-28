import { spawnSync } from "node:child_process";

const localDevelopmentUrl = "postgresql://checkoutiq:checkoutiq_local_only@127.0.0.1:5433/checkoutiq_live?schema=public";
const environment = {
  ...process.env,
  LIVE_DATABASE_URL: process.env.LIVE_DATABASE_URL ?? localDevelopmentUrl,
  RUN_LIVE_DB_TESTS: "1",
};

function run(args) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit", env: environment });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(["scripts/live-prisma.mjs", "migrate", "deploy"]);
run(["node_modules/vitest/vitest.mjs", "run", "tests/live-postgres.integration.test.ts"]);
