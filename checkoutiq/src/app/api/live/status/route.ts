import { NextResponse } from "next/server";
import { DATA_SOURCES } from "@/lib/data-source";
import { createLiveOperationsRepository } from "@/lib/live/repository-factory";
import { listLiveTransactions } from "@/lib/live/service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const organizationId = request.headers.get("x-checkoutiq-organization-id")?.trim();
  if (!organizationId) {
    return NextResponse.json({
      dataSource: DATA_SOURCES.LIVE,
      code: "ORGANIZATION_REQUIRED",
      error: "A CheckoutIQ organization ID is required.",
    }, { status: 400 });
  }

  const result = await listLiveTransactions(organizationId, createLiveOperationsRepository());
  return NextResponse.json({
    dataSource: result.dataSource,
    organizationId: result.organizationId,
    connectionStatus: result.connectionStatus,
    persistenceStatus: result.persistenceStatus,
    provider: result.provider,
    message: result.message,
  });
}
