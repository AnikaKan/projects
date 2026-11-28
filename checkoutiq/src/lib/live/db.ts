import "server-only";
import { PrismaClient } from "@checkoutiq/live-prisma-client";
import { LivePersistenceUnavailableError } from "@/lib/live/errors";

const globalForLivePrisma = globalThis as unknown as { checkoutIQLivePrisma?: PrismaClient };

export function getLivePrismaClient() {
  if (!process.env.LIVE_DATABASE_URL) throw new LivePersistenceUnavailableError();
  const client = globalForLivePrisma.checkoutIQLivePrisma ?? new PrismaClient();
  if (process.env.NODE_ENV !== "production") globalForLivePrisma.checkoutIQLivePrisma = client;
  return client;
}
