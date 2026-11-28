import "server-only";
import { getLivePrismaClient } from "@/lib/live/db";
import { DisconnectedLiveOperationsRepository, type LiveOperationsRepository } from "@/lib/live/repository";
import { PrismaLiveOperationsRepository } from "@/lib/live/persistence/prisma-live-repository";

export function createLiveOperationsRepository(): LiveOperationsRepository {
  if (!process.env.LIVE_DATABASE_URL) return new DisconnectedLiveOperationsRepository();
  return new PrismaLiveOperationsRepository(getLivePrismaClient());
}
