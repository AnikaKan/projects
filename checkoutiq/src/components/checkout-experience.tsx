"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertIcon, BagIcon, CheckIcon, ChevronIcon, ClockIcon, RefreshIcon, ShieldIcon } from "./icons";
import { SiteNav } from "./site-nav";
import type { PaymentStatus } from "@/lib/payment/types";
import { customerStatusFor } from "@/lib/payment/customer-status";

type Event = { id: string; type: string; message: string; createdAt: string };
type Attempt = { id: string; status: PaymentStatus; errorCode: string | null; errorMessage: string | null };
type Order = {
  id: string;
  orderNumber: string;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  status: PaymentStatus;
  simulatedChargeCount?: number;
  events?: Event[];
  paymentAttempts?: Attempt[];
};
type Result = { orderStatus: PaymentStatus; duplicatesPrevented: number; simulatedChargeCount: number; message?: string };

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const ACTIVE_ORDER_KEY = "checkoutiq.activeOrderId";

export function CheckoutExperience() {
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState<string | null>("creating");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [open, setOpen] = useState(false);
  const key = useRef<string | null>(null);

  const refresh = useCallback(async (id: string) => {
    const response = await fetch(`/api/orders/${id}`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Could not refresh the order.");
    setOrder(payload.order);
    sessionStorage.setItem(ACTIVE_ORDER_KEY, id);
    return payload.order as Order;
  }, []);

  const create = useCallback(async () => {
    setBusy("creating");
    setError(null);
    setResult(null);
    setOpen(false);
    key.current = null;
    try {
      const response = await fetch("/api/orders", { method: "POST" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setOrder(payload.order);
      sessionStorage.setItem(ACTIVE_ORDER_KEY, payload.order.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create an order.");
    } finally {
      setBusy(null);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const activeOrderId = sessionStorage.getItem(ACTIVE_ORDER_KEY);
      if (!activeOrderId) {
        void create();
        return;
      }
      void refresh(activeOrderId).catch(() => {
        sessionStorage.removeItem(ACTIVE_ORDER_KEY);
        return create();
      }).finally(() => setBusy(null));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [create, refresh]);

  useEffect(() => {
    if (order?.status !== "PROCESSING") return;
    const poll = window.setInterval(() => {
      void refresh(order.id).catch((caught) => setError(caught instanceof Error ? caught.message : "Could not refresh the order."));
    }, 400);
    return () => window.clearInterval(poll);
  }, [order?.id, order?.status, refresh]);

  async function pay() {
    if (!order) return;
    setBusy("paying");
    setError(null);
    key.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          idempotencyKey: key.current,
          scenario: "SUCCESS",
          retryOfAttemptId: order.status === "FAILED" ? order.paymentAttempts?.[0]?.id : undefined,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setResult(payload.result);
      if (payload.result.orderStatus === "FAILED") key.current = null;
      await refresh(order.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Payment failed.");
    } finally {
      setBusy(null);
    }
  }

  async function reconcile() {
    if (!order) return;
    setBusy("reconciling");
    try {
      const response = await fetch("/api/payments/reconcile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderId: order.id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      await refresh(order.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not check the payment.");
    } finally {
      setBusy(null);
    }
  }

  const state = order?.status;
  const copy = customerStatusFor(state);

  return (
    <main className="page-shell">
      <SiteNav active="checkout" />

      <section className="simple-hero" id="top">
        <span className="page-step">Step 1 of 3</span>
        <h1>Try a safe checkout.</h1>
        <p>Press Pay to see how CheckoutIQ completes one simulated payment without charging twice.</p>
      </section>

      <div className="checkout-layout">
        <section className="checkout-card">
          <div className="checkout-heading">
            <div><span className="plain-label">Your order</span><h2>Desk sculpture</h2></div>
            {order && <span className="order-number">{order.orderNumber}</span>}
          </div>

          <div className="product-row">
            <div className="product-art" aria-hidden="true"><span className="orb orb-one" /><span className="orb orb-two" /></div>
            <div className="product-info"><h3>Contour desk sculpture</h3><p>Sandstone · 1 item</p></div>
            <strong>$129.00</strong>
          </div>

          <div className="totals">
            <div><span>Item</span><span>{money(order?.subtotalCents ?? 12900)}</span></div>
            <div><span>Tax</span><span>{money(order?.taxCents ?? 1103)}</span></div>
            <div className="total-row"><span>Total</span><strong>{money(order?.totalCents ?? 14003)}</strong></div>
          </div>

          {error && <div className="inline-error"><AlertIcon />{error}</div>}

          {busy === "creating" ? (
            <div className="checkout-state loading-state"><span className="spinner dark" />Getting your order ready…</div>
          ) : copy ? (
            <div className={`checkout-state ${copy.tone}`}>
              <div className="state-icon">{state === "SUCCEEDED" ? <CheckIcon /> : state === "UNKNOWN" || state === "PROCESSING" ? <ClockIcon /> : <AlertIcon />}</div>
              <div className="state-copy"><h3>{copy.title}</h3><p>{copy.description}</p></div>
              {result && result.duplicatesPrevented > 0 && <div className="prevention-note"><ShieldIcon />{result.message ?? "A second charge was stopped."}</div>}
              <div className="state-actions">
                {state === "UNKNOWN" && <button className="primary-action" onClick={reconcile}>{busy === "reconciling" ? "Checking…" : "Check payment"}</button>}
                {state === "FAILED" && <button className="primary-action" onClick={pay}>{busy === "paying" ? "Trying again…" : "Try again"}</button>}
                {state === "SUCCEEDED" && <button className="secondary-action" onClick={create}><RefreshIcon />New order</button>}
              </div>
            </div>
          ) : (
            <button className="wallet-button" onClick={pay} disabled={Boolean(busy)}>
              {busy === "paying" ? <><span className="spinner" />Paying…</> : <><BagIcon />Pay {money(order?.totalCents ?? 14003)} <small>Simulation</small></>}
            </button>
          )}

          <div className="checkout-charge-proof">
            <strong>{order?.simulatedChargeCount ?? result?.simulatedChargeCount ?? 0}</strong>
            <span><b>Charges made</b><small>This number can never go above 1.</small></span>
          </div>

          <p className="trust-row"><ShieldIcon />This is a demo. No real money or card data is used.</p>

          {order && state !== "CREATED" && (
            <div className="details-panel">
              <button className="details-trigger" onClick={() => setOpen(!open)} aria-expanded={open}>
                <span>What happened behind the scenes?</span><ChevronIcon className={open ? "rotated" : ""} />
              </button>
              {open && <div className="event-list">{order.events?.map((event) => <div className="event" key={event.id}><span className="event-dot" /><div><strong>{event.type.replaceAll("_", " ")}</strong><p>{event.message}</p></div></div>)}</div>}
            </div>
          )}
        </section>

        <aside className="learn-card">
          <span className="plain-label">What this site does</span>
          <h2>It teaches payment safety.</h2>
          <ol>
            <li><span>1</span><div><strong>Pay</strong><p>Try a normal checkout here.</p></div></li>
            <li><span>2</span><div><strong>Try a problem</strong><p>See what happens when a payment fails.</p></div></li>
            <li><span>3</span><div><strong>See results</strong><p>Check payment health on the dashboard.</p></div></li>
          </ol>
          <Link className="next-page-link" href="/simulator">Next: Try a payment problem</Link>
        </aside>
      </div>

      <footer><span>CheckoutIQ</span><span>All payments and numbers are simulated.</span></footer>
    </main>
  );
}
