import { DATA_SOURCES, recordsForDataSource, type DataSourcedRecord } from "@/lib/data-source";

export const LIVE_OPERATIONS_BOUNDARY = {
  dataSource: DATA_SOURCES.LIVE,
  connectionStatus: "NOT_CONNECTED",
  title: "Real payment monitoring starts here.",
  description: "Connect a payment provider to monitor real transaction events in a separate, read-only workspace.",
  privacyNotice: "CheckoutIQ will not collect card information or create charges.",
  emptyMetricsMessage: "No live metrics are shown until a provider is connected.",
} as const;

export function liveRecordsOnly<T extends DataSourcedRecord>(records: readonly T[]) {
  return recordsForDataSource(records, DATA_SOURCES.LIVE);
}
