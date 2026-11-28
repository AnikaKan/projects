import { DATA_SOURCES } from "@/lib/data-source";

export const LIVE_DATA_SOURCE = DATA_SOURCES.LIVE;

export type ProviderConnectionStatus = "NOT_CONNECTED" | "TESTING" | "CONNECTED" | "ERROR" | "DISABLED";
export type LivePaymentStatus = "CREATED" | "PROCESSING" | "SUCCEEDED" | "FAILED" | "UNKNOWN" | "REFUNDED";
export type ReconciliationStatus = "PENDING" | "RUNNING" | "RESOLVED" | "RETRY_SCHEDULED" | "FAILED";
export type AlertStatus = "OPEN" | "ACKNOWLEDGED" | "RESOLVED";
export type MembershipRole = "ADMIN" | "ENGINEER" | "SUPPORT" | "VIEWER";

export type LiveRecord = {
  organizationId: string;
  dataSource: typeof LIVE_DATA_SOURCE;
};

export type Organization = LiveRecord & {
  name: string;
  slug: string;
  createdAt: string;
  updatedAt: string;
};

export type User = LiveRecord & {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Membership = LiveRecord & {
  id: string;
  userId: string;
  role: MembershipRole;
  createdAt: string;
  updatedAt: string;
};

export type ProviderConnection = LiveRecord & {
  id: string;
  provider: string;
  environment: string;
  status: ProviderConnectionStatus;
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LiveTransaction = LiveRecord & {
  id: string;
  providerConnectionId: string;
  providerPaymentId: string;
  merchantOrderId: string | null;
  status: LivePaymentStatus;
  amountCents: number;
  currency: string;
  errorCode: string | null;
  errorCategory: string | null;
  occurredAt: string;
  createdAt: string;
  updatedAt: string;
};

export type LivePaymentEvent = LiveRecord & {
  id: string;
  transactionId: string;
  providerEventId: string;
  type: string;
  message: string;
  occurredAt: string;
  receivedAt: string;
  createdAt: string;
};

export type ReconciliationJob = LiveRecord & {
  id: string;
  transactionId: string;
  jobKey: string;
  status: ReconciliationStatus;
  attemptCount: number;
  runAt: string;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Alert = LiveRecord & {
  id: string;
  transactionId: string | null;
  dedupeKey: string;
  status: AlertStatus;
  category: string;
  title: string;
  message: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
};

export type AuditEvent = LiveRecord & {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
};

export type LiveTransactionListResponse = {
  dataSource: typeof LIVE_DATA_SOURCE;
  organizationId: string;
  connectionStatus: ProviderConnectionStatus;
  persistenceStatus: "AVAILABLE" | "UNAVAILABLE";
  provider: string | null;
  message: string;
  transactions: LiveTransaction[];
};
