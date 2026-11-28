export type SitePage = "checkout" | "simulator" | "dashboard" | "live";

export const DEMO_NAV_LABEL = "Demo Lab";
export const SIMULATED_BADGE_LABEL = "Simulated / no real money";
export const LIVE_BADGE_LABEL = "Live product / not connected";

export const DEMO_NAV_ITEMS = [
  { id: "checkout", href: "/", label: "Checkout" },
  { id: "simulator", href: "/simulator", label: "Test a problem" },
  { id: "dashboard", href: "/dashboard", label: "Payment health" },
] as const satisfies ReadonlyArray<{ id: SitePage; href: string; label: string }>;

export const LIVE_NAV_ITEM = {
  id: "live",
  href: "/live",
  label: "Live Operations",
} as const satisfies { id: SitePage; href: string; label: string };
