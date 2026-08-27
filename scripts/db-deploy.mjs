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
 * run migrations. If DIRECT_DATABASE_URL (or MIGRATE_DATABASE_URL) is set it is
 * used for the migration only; the app keeps using DATABASE_URL at runtime.
 */
import { execSync } from "node:child_process";

const migrateUrl =
  process.env.DIRECT_DATABASE_URL ||
  process.env.MIGRATE_DATABASE_URL ||
  process.env.DATABASE_URL;

if (!migrateUrl) {
  console.warn(
    "[db-deploy] No DATABASE_URL set - skipping `prisma migrate deploy`. " +
      "Auth and generation will be unconfigured until a database is connected.",
  );
  process.exit(0);
}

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
