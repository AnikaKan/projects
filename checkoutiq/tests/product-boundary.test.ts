import { describe, expect, it } from "vitest";
import { DATA_SOURCES, isDataSource, recordsForDataSource } from "@/lib/data-source";
import { LIVE_OPERATIONS_BOUNDARY, liveRecordsOnly } from "@/lib/live/boundary";
import {
  DEMO_NAV_ITEMS,
  DEMO_NAV_LABEL,
  LIVE_NAV_ITEM,
  SIMULATED_BADGE_LABEL,
} from "@/lib/navigation";

describe("Demo Lab and Live Operations boundary", () => {
  it("keeps the three existing routes grouped and labeled as the Demo Lab", () => {
    expect(DEMO_NAV_LABEL).toBe("Demo Lab");
    expect(SIMULATED_BADGE_LABEL).toContain("Simulated");
    expect(DEMO_NAV_ITEMS.map((item) => item.href)).toEqual(["/", "/simulator", "/dashboard"]);
  });

  it("exposes Live Operations as a separate disconnected destination", () => {
    expect(LIVE_NAV_ITEM).toMatchObject({ href: "/live", label: "Live Operations" });
    expect(LIVE_OPERATIONS_BOUNDARY).toMatchObject({
      dataSource: DATA_SOURCES.LIVE,
      connectionStatus: "NOT_CONNECTED",
    });
    expect(LIVE_OPERATIONS_BOUNDARY.emptyMetricsMessage).toContain("No live metrics");
    expect(LIVE_OPERATIONS_BOUNDARY.privacyNotice).toContain("not collect card information");
  });

  it("filters mixed records before a live product can calculate metrics", () => {
    const records = [
      { id: "demo-1", dataSource: DATA_SOURCES.SIMULATED },
      { id: "live-1", dataSource: DATA_SOURCES.LIVE },
      { id: "demo-2", dataSource: DATA_SOURCES.SIMULATED },
    ];

    expect(liveRecordsOnly(records)).toEqual([{ id: "live-1", dataSource: DATA_SOURCES.LIVE }]);
    expect(recordsForDataSource(records, DATA_SOURCES.SIMULATED)).toHaveLength(2);
    expect(isDataSource("LIVE")).toBe(true);
    expect(isDataSource("OTHER")).toBe(false);
  });
});
