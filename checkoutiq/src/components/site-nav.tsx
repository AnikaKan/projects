import Link from "next/link";
import { ActivityIcon, ShieldIcon } from "./icons";
import {
  DEMO_NAV_ITEMS,
  DEMO_NAV_LABEL,
  LIVE_BADGE_LABEL,
  LIVE_NAV_ITEM,
  SIMULATED_BADGE_LABEL,
  type SitePage,
} from "@/lib/navigation";

export function SiteNav({ active }: { active: SitePage }) {
  const isLive = active === LIVE_NAV_ITEM.id;

  return (
    <header className="simple-header">
      <Link className="simple-brand" href="/">
        <span className="simple-brand-mark"><ActivityIcon /></span>
        <span>CheckoutIQ<small>Payment safety, made visible</small></span>
      </Link>
      <nav className="simple-nav" aria-label="CheckoutIQ sections">
        <span className="simple-nav-context">{DEMO_NAV_LABEL}</span>
        {DEMO_NAV_ITEMS.map((page) => (
          <Link key={page.id} href={page.href} className={active === page.id ? "active" : ""} aria-current={active === page.id ? "page" : undefined}>
            {page.label}
          </Link>
        ))}
        <span className="simple-nav-divider" aria-hidden="true" />
        <Link
          href={LIVE_NAV_ITEM.href}
          className={`live-nav-link${isLive ? " active" : ""}`}
          aria-current={isLive ? "page" : undefined}
        >
          {LIVE_NAV_ITEM.label}
        </Link>
      </nav>
      <span className={`simple-simulation${isLive ? " live-context" : ""}`}>
        <ShieldIcon /> {isLive ? LIVE_BADGE_LABEL : SIMULATED_BADGE_LABEL}
      </span>
    </header>
  );
}
