import type { LiveTransaction, ProviderConnection } from "@/lib/live/types";

export interface LiveOperationsRepository {
  readonly persistenceAvailable: boolean;
  findProviderConnection(organizationId: string): Promise<ProviderConnection | null>;
  listTransactions(organizationId: string): Promise<LiveTransaction[]>;
}

export class DisconnectedLiveOperationsRepository implements LiveOperationsRepository {
  readonly persistenceAvailable = false;

  async findProviderConnection() {
    return null;
  }

  async listTransactions() {
    return [];
  }
}
