export const DATA_SOURCES = {
  SIMULATED: "SIMULATED",
  LIVE: "LIVE",
} as const;

export type DataSource = (typeof DATA_SOURCES)[keyof typeof DATA_SOURCES];

export type DataSourcedRecord = {
  dataSource: DataSource;
};

export function recordsForDataSource<T extends DataSourcedRecord>(
  records: readonly T[],
  dataSource: DataSource,
) {
  return records.filter((record) => record.dataSource === dataSource);
}

export function isDataSource(value: unknown): value is DataSource {
  return value === DATA_SOURCES.SIMULATED || value === DATA_SOURCES.LIVE;
}
