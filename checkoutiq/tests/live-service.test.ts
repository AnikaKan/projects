import { describe, expect, it } from "vitest";
import { DATA_SOURCES } from "@/lib/data-source";
import { LiveDataBoundaryError, TenantBoundaryError } from "@/lib/live/errors";
import { DisconnectedLiveOperationsRepository, type LiveOperationsRepository } from "@/lib/live/repository";
import { listLiveTransactions } from "@/lib/live/service";
import type { LiveTransaction, ProviderConnection } from "@/lib/live/types";

const now = "2026-11-28T00:00:00.000Z";

function connection(organizationId: string, status: ProviderConnection["status"] = "CONNECTED"): ProviderConnection {
  return {
    id: `connection-${organizationId}`,
    organizationId,
    dataSource: DATA_SOURCES.LIVE,
    provider: "DEVELOPMENT_MOCK",
    environment: "TEST",
    status,
    lastCheckedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

function transaction(organizationId: string): LiveTransaction {
  return {
    id: `transaction-${organizationId}`,
    organizationId,
    dataSource: DATA_SOURCES.LIVE,
    providerConnectionId: `connection-${organizationId}`,
    providerPaymentId: `payment-${organizationId}`,
    merchantOrderId: `order-${organizationId}`,
    status: "SUCCEEDED",
    amountCents: 10_500,
    currency: "USD",
    errorCode: null,
    errorCategory: null,
    occurredAt: now,
    createdAt: now,
    updatedAt: now,
  };
}

class MemoryRepository implements LiveOperationsRepository {
  readonly persistenceAvailable = true;

  constructor(
    private readonly providerConnection: ProviderConnection | null,
    private readonly transactions: LiveTransaction[] = [],
  ) {}

  async findProviderConnection() {
    return this.providerConnection;
  }

  async listTransactions() {
    return this.transactions;
  }
}

describe("Live Operations service boundary", () => {
  it("returns a clear disconnected response without inventing transactions", async () => {
    const result = await listLiveTransactions("org-one", new MemoryRepository(null));

    expect(result).toMatchObject({
      dataSource: DATA_SOURCES.LIVE,
      organizationId: "org-one",
      connectionStatus: "NOT_CONNECTED",
      persistenceStatus: "AVAILABLE",
      provider: null,
      transactions: [],
    });
    expect(result.message).toContain("Provider not connected");
  });

  it("keeps the disconnected page usable when PostgreSQL is unavailable", async () => {
    const result = await listLiveTransactions("org-one", new DisconnectedLiveOperationsRepository());
    expect(result).toMatchObject({ connectionStatus: "NOT_CONNECTED", persistenceStatus: "UNAVAILABLE", transactions: [] });
  });

  it("returns only validated LIVE records for the requested organization", async () => {
    const result = await listLiveTransactions("org-one", new MemoryRepository(connection("org-one"), [transaction("org-one")]));
    expect(result).toMatchObject({ connectionStatus: "CONNECTED", provider: "DEVELOPMENT_MOCK" });
    expect(result.transactions).toEqual([transaction("org-one")]);
  });

  it("rejects a repository record from another organization", async () => {
    await expect(listLiveTransactions(
      "org-one",
      new MemoryRepository(connection("org-one"), [transaction("org-two")]),
    )).rejects.toBeInstanceOf(TenantBoundaryError);
  });

  it("rejects simulated records at the live service boundary", async () => {
    const simulated = { ...transaction("org-one"), dataSource: DATA_SOURCES.SIMULATED } as unknown as LiveTransaction;
    await expect(listLiveTransactions(
      "org-one",
      new MemoryRepository(connection("org-one"), [simulated]),
    )).rejects.toBeInstanceOf(LiveDataBoundaryError);
  });
});
