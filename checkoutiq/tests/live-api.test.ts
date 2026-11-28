import { afterEach, describe, expect, it } from "vitest";
import { DATA_SOURCES } from "@/lib/data-source";
import { GET as getLiveStatus } from "@/app/api/live/status/route";
import { GET as getLiveTransactions } from "@/app/api/live/transactions/route";

const originalLiveDatabaseUrl = process.env.LIVE_DATABASE_URL;

afterEach(() => {
  if (originalLiveDatabaseUrl === undefined) delete process.env.LIVE_DATABASE_URL;
  else process.env.LIVE_DATABASE_URL = originalLiveDatabaseUrl;
});

describe("Live Operations HTTP boundary", () => {
  it("requires an explicit organization context", async () => {
    const response = await getLiveTransactions(new Request("http://localhost/api/live/transactions"));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ dataSource: DATA_SOURCES.LIVE, code: "ORGANIZATION_REQUIRED" });
  });

  it("returns provider not connected when live persistence is not configured", async () => {
    delete process.env.LIVE_DATABASE_URL;
    const request = new Request("http://localhost/api/live/transactions", {
      headers: { "x-checkoutiq-organization-id": "org-disconnected" },
    });
    const response = await getLiveTransactions(request);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      dataSource: DATA_SOURCES.LIVE,
      organizationId: "org-disconnected",
      connectionStatus: "NOT_CONNECTED",
      persistenceStatus: "UNAVAILABLE",
      transactions: [],
    });
  });

  it("keeps the status endpoint free of fake live metrics", async () => {
    delete process.env.LIVE_DATABASE_URL;
    const response = await getLiveStatus(new Request("http://localhost/api/live/status", {
      headers: { "x-checkoutiq-organization-id": "org-disconnected" },
    }));
    const body = await response.json();
    expect(body).toMatchObject({ dataSource: DATA_SOURCES.LIVE, connectionStatus: "NOT_CONNECTED" });
    expect(body).not.toHaveProperty("transactions");
    expect(body).not.toHaveProperty("metrics");
  });
});
