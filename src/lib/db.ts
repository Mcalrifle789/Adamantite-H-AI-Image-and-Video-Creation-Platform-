import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

/**
 * Prisma client.
 *
 * Constructed lazily behind a proxy rather than at module scope. Next imports
 * every route module during `next build` to collect its metadata, so building
 * eagerly would make a missing DATABASE_URL fail the build rather than the
 * first query - which is wrong for CI, and wrong for anyone cloning the repo
 * before setting up a database.
 *
 * The instance is cached on globalThis outside production so the dev server's
 * hot reload does not open a new connection pool on every edit.
 */

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Module-scoped cache. This has to exist separately from the globalThis cache:
 * the proxy below resolves the client on every property access, so without a
 * cache that applies in production too, each access would build a new client
 * and a new connection pool.
 */
let cached: PrismaClient | undefined;

/**
 * Resolve the Postgres connection string.
 *
 * Prefers a plain DATABASE_URL, then the common unprefixed names set by
 * Vercel/Neon. If none exist, it scans every env var for a *prefixed* variant
 * (e.g. `ADMH_DATABASE_URL`) - Vercel's native Neon integration forces an env
 * var prefix, so the injected name is not the bare `DATABASE_URL` the app
 * otherwise expects. Pooled URLs are preferred for serverless runtime; the
 * non-pooling / no-ssl variants are only used as a last resort.
 */
function resolveConnectionString(): string | undefined {
  const direct =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL;
  if (direct) return direct;

  const keys = Object.keys(process.env);
  const excluded = /(UNPOOLED|NON_POOLING|NO_SSL)$/;
  const suffixes = [/_DATABASE_URL$/, /_POSTGRES_PRISMA_URL$/, /_POSTGRES_URL$/];
  for (const suffix of suffixes) {
    const key = keys.find((k) => suffix.test(k) && !excluded.test(k));
    if (key && process.env[key]) return process.env[key];
  }
  return undefined;
}

function createClient(): PrismaClient {
  const connectionString = resolveConnectionString();
  if (!connectionString) {
    throw new Error(
      "No Postgres connection string found. Set DATABASE_URL (or a Vercel/Neon " +
        "POSTGRES_URL / *_DATABASE_URL variable). Copy .env.example to .env for local dev.",
    );
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

function getClient(): PrismaClient {
  if (cached) return cached;

  // In dev the module itself is re-evaluated on hot reload, so the instance is
  // parked on globalThis as well to keep one pool across reloads.
  cached = globalForPrisma.prisma ?? createClient();
  if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = cached;
  return cached;
}

export const db = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getClient();
    const value = Reflect.get(client, property, client);
    // Methods are bound to the real client: PrismaClient reads private fields
    // internally, and those throw if `this` is the proxy rather than the
    // instance. This matters for $transaction in particular.
    return typeof value === "function" ? value.bind(client) : value;
  },
  // `db.$transaction(...)` and friends need these to behave like the real thing.
  has(_target, property) {
    return Reflect.has(getClient(), property);
  },
  ownKeys() {
    return Reflect.ownKeys(getClient());
  },
  getOwnPropertyDescriptor(_target, property) {
    return Reflect.getOwnPropertyDescriptor(getClient(), property);
  },
});
