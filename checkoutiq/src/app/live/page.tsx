import type { Metadata } from "next";
import { ShieldIcon } from "@/components/icons";
import { SiteNav } from "@/components/site-nav";
import { LIVE_OPERATIONS_BOUNDARY } from "@/lib/live/boundary";
import "./live.css";

export const metadata: Metadata = {
  title: "Live Operations | CheckoutIQ",
  description: "The disconnected, read-only starting point for CheckoutIQ merchant payment monitoring.",
};

export default function LiveOperationsPage() {
  return (
    <div className="live-shell" data-data-source={LIVE_OPERATIONS_BOUNDARY.dataSource}>
      <SiteNav active="live" />
      <main>
        <section className="live-hero" aria-labelledby="live-title">
          <div>
            <span className="live-eyebrow">Live product area</span>
            <h1 id="live-title">{LIVE_OPERATIONS_BOUNDARY.title}</h1>
          </div>
          <p>{LIVE_OPERATIONS_BOUNDARY.description}</p>
        </section>

        <section className="live-content" aria-label="Live Operations connection status">
          <article className="live-connection-card">
            <div className="live-status-line">
              <span className="live-status-dot" aria-hidden="true" />
              <span>Provider status</span>
              <strong>Not connected</strong>
            </div>
            <div className="live-card-copy">
              <span className="plain-label">Start here</span>
              <h2>Connect your payment provider.</h2>
              <p>Once connected, this separate workspace will organize real payment events and show which transactions need attention.</p>
            </div>
            <button
              className="live-connect-button"
              type="button"
              disabled
              aria-describedby="live-connection-note"
            >
              Connect a payment provider
            </button>
            <p className="live-connection-note" id="live-connection-note">
              Provider connections are intentionally disabled until the next milestone.
            </p>
          </article>

          <aside className="live-boundary-card" aria-label="Live product safety boundary">
            <span className="live-boundary-icon"><ShieldIcon /></span>
            <span className="plain-label">Read-only by design</span>
            <h2>Your payment system stays in control.</h2>
            <ul>
              <li>Monitors payment events</li>
              <li>Does not collect card information</li>
              <li>Does not create charges</li>
            </ul>
            <p>{LIVE_OPERATIONS_BOUNDARY.privacyNotice}</p>
          </aside>
        </section>

        <p className="live-empty-metrics" role="status">
          {LIVE_OPERATIONS_BOUNDARY.emptyMetricsMessage}
        </p>
      </main>
      <footer className="live-footer">
        <span>CheckoutIQ · Live Operations</span>
        <span>Not connected</span>
      </footer>
    </div>
  );
}
