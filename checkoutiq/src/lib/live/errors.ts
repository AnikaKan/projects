export class LiveDataBoundaryError extends Error {
  constructor() {
    super("A non-live record reached the Live Operations service.");
    this.name = "LiveDataBoundaryError";
  }
}

export class TenantBoundaryError extends Error {
  constructor() {
    super("A live record crossed its organization boundary.");
    this.name = "TenantBoundaryError";
  }
}

export class LivePersistenceUnavailableError extends Error {
  constructor() {
    super("Live Operations persistence is unavailable.");
    this.name = "LivePersistenceUnavailableError";
  }
}
