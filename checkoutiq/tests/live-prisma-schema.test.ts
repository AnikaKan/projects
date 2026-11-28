import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const liveSchema = readFileSync("prisma/live/schema.prisma", "utf8");
const demoSchema = readFileSync("prisma/schema.prisma", "utf8");

const liveModels = [
  "Organization",
  "User",
  "Membership",
  "ProviderConnection",
  "LiveTransaction",
  "LivePaymentEvent",
  "ReconciliationJob",
  "Alert",
  "AuditLog",
];

describe("live PostgreSQL schema", () => {
  it("keeps demo SQLite and live PostgreSQL as separate Prisma schemas", () => {
    expect(demoSchema).toContain('provider = "sqlite"');
    expect(liveSchema).toContain('provider = "postgresql"');
    expect(liveSchema).toContain('url      = env("LIVE_DATABASE_URL")');
  });

  it("defines every required live model with a LIVE marker", () => {
    for (const model of liveModels) {
      expect(liveSchema).toContain(`model ${model} {`);
    }
    expect(liveSchema.match(/dataSource\s+LiveDataSource\s+@default\(LIVE\)/g)).toHaveLength(liveModels.length);
  });

  it("scopes operational records and uniqueness constraints by organization", () => {
    expect(liveSchema).toMatch(/organizationId\s+String\s+@id/);
    expect(liveSchema).toContain("@@unique([organizationId, providerPaymentId])");
    expect(liveSchema).toContain("@@unique([organizationId, providerEventId])");
    expect(liveSchema).toContain("@@unique([organizationId, transactionId, jobKey])");
    expect(liveSchema).toContain("@@unique([organizationId, dedupeKey])");
    expect(liveSchema).toMatch(/amountCents\s+Int/);
    expect(liveSchema).toContain("fields: [organizationId, providerConnectionId], references: [organizationId, id]");
    expect(liveSchema).toContain("fields: [organizationId, transactionId], references: [organizationId, id]");
  });

  it("does not define storage for prohibited payment credentials", () => {
    expect(liveSchema).not.toMatch(/cardNumber|securityCode|walletCryptogram|rawCredential/i);
  });
});
