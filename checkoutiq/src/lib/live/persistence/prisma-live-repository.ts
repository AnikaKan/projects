import "server-only";
import type { PrismaClient } from "@checkoutiq/live-prisma-client";
import { DATA_SOURCES } from "@/lib/data-source";
import { LivePersistenceUnavailableError } from "@/lib/live/errors";
import type { LiveOperationsRepository } from "@/lib/live/repository";
import type { LiveTransaction, ProviderConnection } from "@/lib/live/types";

export class PrismaLiveOperationsRepository implements LiveOperationsRepository {
  readonly persistenceAvailable = true;

  constructor(private readonly database: PrismaClient) {}

  async findProviderConnection(organizationId: string): Promise<ProviderConnection | null> {
    try {
      const connection = await this.database.providerConnection.findFirst({
        where: { organizationId },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          organizationId: true,
          provider: true,
          environment: true,
          status: true,
          lastCheckedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      if (!connection) return null;
      return {
        ...connection,
        dataSource: DATA_SOURCES.LIVE,
        lastCheckedAt: connection.lastCheckedAt?.toISOString() ?? null,
        createdAt: connection.createdAt.toISOString(),
        updatedAt: connection.updatedAt.toISOString(),
      };
    } catch {
      throw new LivePersistenceUnavailableError();
    }
  }

  async listTransactions(organizationId: string): Promise<LiveTransaction[]> {
    try {
      const transactions = await this.database.liveTransaction.findMany({
        where: { organizationId },
        orderBy: { occurredAt: "desc" },
        take: 100,
      });
      return transactions.map((transaction) => ({
        id: transaction.id,
        organizationId: transaction.organizationId,
        providerConnectionId: transaction.providerConnectionId,
        dataSource: DATA_SOURCES.LIVE,
        providerPaymentId: transaction.providerPaymentId,
        merchantOrderId: transaction.merchantOrderId,
        status: transaction.status,
        amountCents: transaction.amountCents,
        currency: transaction.currency,
        errorCode: transaction.errorCode,
        errorCategory: transaction.errorCategory,
        occurredAt: transaction.occurredAt.toISOString(),
        createdAt: transaction.createdAt.toISOString(),
        updatedAt: transaction.updatedAt.toISOString(),
      }));
    } catch {
      throw new LivePersistenceUnavailableError();
    }
  }
}
