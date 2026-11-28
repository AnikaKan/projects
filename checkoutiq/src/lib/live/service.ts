import { DATA_SOURCES } from "@/lib/data-source";
import { LiveDataBoundaryError, LivePersistenceUnavailableError, TenantBoundaryError } from "@/lib/live/errors";
import type { LiveOperationsRepository } from "@/lib/live/repository";
import type { LiveRecord, LiveTransactionListResponse, ProviderConnectionStatus } from "@/lib/live/types";

const PROVIDER_NOT_CONNECTED = "Provider not connected. Connect a read-only provider before requesting live transactions.";

function assertOrganizationId(organizationId: string) {
  if (!organizationId.trim()) throw new Error("A valid organization ID is required.");
}

function assertLiveTenant(record: LiveRecord, organizationId: string) {
  if (record.dataSource !== DATA_SOURCES.LIVE) throw new LiveDataBoundaryError();
  if (record.organizationId !== organizationId) throw new TenantBoundaryError();
}

function disconnectedResponse(
  organizationId: string,
  persistenceStatus: LiveTransactionListResponse["persistenceStatus"],
  message = PROVIDER_NOT_CONNECTED,
): LiveTransactionListResponse {
  return {
    dataSource: DATA_SOURCES.LIVE,
    organizationId,
    connectionStatus: "NOT_CONNECTED",
    persistenceStatus,
    provider: null,
    message,
    transactions: [],
  };
}

export async function listLiveTransactions(
  organizationId: string,
  repository: LiveOperationsRepository,
): Promise<LiveTransactionListResponse> {
  assertOrganizationId(organizationId);
  if (!repository.persistenceAvailable) return disconnectedResponse(organizationId, "UNAVAILABLE");

  try {
    const connection = await repository.findProviderConnection(organizationId);
    if (!connection) return disconnectedResponse(organizationId, "AVAILABLE");
    assertLiveTenant(connection, organizationId);

    if (connection.status !== "CONNECTED") {
      return {
        ...disconnectedResponse(organizationId, "AVAILABLE"),
        connectionStatus: connection.status as ProviderConnectionStatus,
        provider: connection.provider,
      };
    }

    const transactions = await repository.listTransactions(organizationId);
    for (const transaction of transactions) assertLiveTenant(transaction, organizationId);

    return {
      dataSource: DATA_SOURCES.LIVE,
      organizationId,
      connectionStatus: "CONNECTED",
      persistenceStatus: "AVAILABLE",
      provider: connection.provider,
      message: transactions.length ? "Live transactions loaded." : "No live transactions have been received.",
      transactions,
    };
  } catch (error) {
    if (error instanceof LivePersistenceUnavailableError) {
      return disconnectedResponse(organizationId, "UNAVAILABLE", `${PROVIDER_NOT_CONNECTED} Live persistence is unavailable.`);
    }
    throw error;
  }
}
