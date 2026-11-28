import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Prisma, PrismaClient } from "@checkoutiq/live-prisma-client";
import { PrismaLiveOperationsRepository } from "@/lib/live/persistence/prisma-live-repository";
import { listLiveTransactions } from "@/lib/live/service";

const runDatabaseTests = process.env.RUN_LIVE_DB_TESTS === "1";
const databaseSuite = runDatabaseTests ? describe : describe.skip;
const database = new PrismaClient();
const suffix = randomUUID().slice(0, 8);
const organizationA = `tenant-a-${suffix}`;
const organizationB = `tenant-b-${suffix}`;
let connectionA = "";
let connectionB = "";
let transactionA = "";
let transactionB = "";

databaseSuite("live PostgreSQL tenant isolation", () => {
  beforeAll(async () => {
    await database.organization.createMany({
      data: [
        { organizationId: organizationA, name: "Tenant A", slug: organizationA },
        { organizationId: organizationB, name: "Tenant B", slug: organizationB },
      ],
    });
    const [providerA, providerB] = await Promise.all([
      database.providerConnection.create({ data: { organizationId: organizationA, provider: "DEVELOPMENT_MOCK", environment: "TEST", status: "CONNECTED" } }),
      database.providerConnection.create({ data: { organizationId: organizationB, provider: "DEVELOPMENT_MOCK", environment: "TEST", status: "CONNECTED" } }),
    ]);
    connectionA = providerA.id;
    connectionB = providerB.id;
    const [paymentA, paymentB] = await Promise.all([
      database.liveTransaction.create({ data: { organizationId: organizationA, providerConnectionId: connectionA, providerPaymentId: "shared-payment", status: "SUCCEEDED", amountCents: 10_501, currency: "USD", occurredAt: new Date() } }),
      database.liveTransaction.create({ data: { organizationId: organizationB, providerConnectionId: connectionB, providerPaymentId: "shared-payment", status: "FAILED", amountCents: 20_502, currency: "USD", occurredAt: new Date() } }),
    ]);
    transactionA = paymentA.id;
    transactionB = paymentB.id;
  });

  afterAll(async () => {
    if (runDatabaseTests) {
      await database.organization.deleteMany({ where: { organizationId: { in: [organizationA, organizationB] } } });
    }
    await database.$disconnect();
  });

  it("returns only the requested organization's transactions", async () => {
    const repository = new PrismaLiveOperationsRepository(database);
    const resultA = await listLiveTransactions(organizationA, repository);
    const resultB = await listLiveTransactions(organizationB, repository);

    expect(resultA.transactions).toHaveLength(1);
    expect(resultA.transactions[0]).toMatchObject({ organizationId: organizationA, amountCents: 10_501 });
    expect(resultB.transactions).toHaveLength(1);
    expect(resultB.transactions[0]).toMatchObject({ organizationId: organizationB, amountCents: 20_502 });
  });

  it("enforces provider-event uniqueness inside each organization", async () => {
    await database.livePaymentEvent.create({
      data: { organizationId: organizationA, transactionId: transactionA, providerEventId: "shared-event", type: "PAYMENT_UPDATED", message: "Tenant A event", occurredAt: new Date() },
    });
    await expect(database.livePaymentEvent.create({
      data: { organizationId: organizationA, transactionId: transactionA, providerEventId: "shared-event", type: "PAYMENT_UPDATED", message: "Duplicate event", occurredAt: new Date() },
    })).rejects.toMatchObject({ code: "P2002" } satisfies Partial<Prisma.PrismaClientKnownRequestError>);
    await expect(database.livePaymentEvent.create({
      data: { organizationId: organizationB, transactionId: transactionB, providerEventId: "shared-event", type: "PAYMENT_UPDATED", message: "Tenant B event", occurredAt: new Date() },
    })).resolves.toMatchObject({ organizationId: organizationB });
  });
});
