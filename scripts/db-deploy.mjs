/**
 * Applies pending Prisma migrations at build time.
 *
 * Vercel runs the build script on every deploy in a container that can reach a
 * hosted database, so this is where the schema is brought up to date. Without
 * it, `prisma generate && next build` produces a perfectly good bundle against
 * a database that has no tables, and every query 500s at runtime with
 * "Something went wrong" - which is exactly the register/login failure this
 * fixes.
 *
 * Behaviour:
 *   - No database URL set  -> warn and skip, so the marketing site still builds
 *     and deploys (generation and auth simply stay unconfigured).
 *   - Migration fails      -> fail the build, so a broken schema is never served.
 *
 * Pooled vs direct: connection poolers such as Neon's pgBouncer endpoint cannot
 * run migrations (Prisma needs a direct connection for advisory locks). We use a
 * direct URL for the migration only; the app keeps using DATABASE_URL at runtime.
 *
 * We look for an explicit direct URL under the names different providers use:
 *   - DIRECT_DATABASE_URL / MIGRATE_DATABASE_URL (our own convention)
 *   - DATABASE_URL_UNPOOLED / POSTGRES_URL_NON_POOLING (Neon's Vercel integration)
 * If none is set but DATABASE_URL points at a Neon pooled host ("-pooler"), we
 * derive the direct host by stripping "-pooler", so a stock Vercel+Neon setup
 * migrates cleanly with no extra env vars.
 */
import { execSync } from "node:child_process";

function deriveDirectFromPooled(url) {
  if (!url || !url.includes("-pooler.")) return null;
  try {
    return url.replace("-pooler.", ".");
  } catch {
    return null;
  }
}

const migrateUrl =
  process.env.DIRECT_DATABASE_URL ||
  process.env.MIGRATE_DATABASE_URL ||
  process.env.DATABASE_URL_UNPOOLED ||
  process.env.POSTGRES_URL_NON_POOLING ||
  deriveDirectFromPooled(process.env.DATABASE_URL) ||
  process.env.DATABASE_URL;

if (!migrateUrl) {
  console.warn(
    "[db-deploy] No DATABASE_URL set - skipping `prisma migrate deploy`. " +
      "Auth and generation will be unconfigured until a database is connected.",
  );
  process.exit(0);
}

console.log(
  `[db-deploy] Migrating with a ${
    migrateUrl.includes("-pooler.") ? "POOLED" : "direct"
  } connection.`,
);

try {
  console.log("[db-deploy] Applying migrations with `prisma migrate deploy`...");
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: migrateUrl },
  });
  console.log("[db-deploy] Migrations up to date.");
} catch {
  console.error("[db-deploy] `prisma migrate deploy` failed; failing the build.");
  process.exit(1);
}
