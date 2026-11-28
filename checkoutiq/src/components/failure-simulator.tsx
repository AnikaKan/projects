"use client";

import { useRef, useState } from "react";
import { AlertIcon, ClockIcon, RefreshIcon, ShieldIcon } from "./icons";
import { SiteNav } from "./site-nav";
import type { PaymentScenario, PaymentStatus } from "@/lib/payment/types";

type Phase = "idle" | "creating" | "processing" | "pending" | "reconciling" | "complete" | "error";
type Attempt = {
  id: string;
  scenario: PaymentScenario;
  status: PaymentStatus;
  processorOutcome: string | null;
  errorCode: string | null;
  errorCategory: string | null;
  errorMessage: string | null;
};
type PaymentEvent = { id: string; type: string; message: string; createdAt: string };
type Order = {
  id: string;
  orderNumber: string;
  status: PaymentStatus;
  totalCents: number;
  simulatedChargeCount?: number;
  paymentAttempts?: Attempt[];
  events?: PaymentEvent[];
};
type ScenarioDefinition = {
  value: PaymentScenario;
  title: string;
  description: string;
  customer: string;
  classification: string;
  code: string;
  action: string;
  tone: "positive" | "negative" | "warning" | "neutral";
};

const scenarios: ScenarioDefinition[] = [
  {
    value: "SUCCESS",
    title: "Payment works",
    description: "The payment is approved right away.",
    customer: "Payment confirmed. The order is complete.",
    classification: "No error",
    code: "PAYMENT_SUCCEEDED",
    action: "Finish the order. Do not accept another payment for it.",
    tone: "positive",
  },
  {
    value: "HARD_DECLINE",
    title: "Bank says no",
    description: "The bank declines the payment. No charge is made.",
    customer: "Payment declined. Try a different payment method.",
    classification: "Bank decline",
    code: "BANK_HARD_DECLINE",
    action: "Ask the customer to use another payment method.",
    tone: "negative",
  },
  {
    value: "MERCHANT_VALIDATION_FAILURE",
    title: "Checkout connection problem",
    description: "The checkout cannot connect to the payment service. No charge is attempted.",
    customer: "Payment is unavailable. No charge was attempted.",
    classification: "Store setup",
    code: "MERCHANT_VALIDATION_FAILED",
    action: "Fix the store setup, then try again.",
    tone: "negative",
  },
  {
    value: "PROCESSOR_FAILURE",
    title: "Payment service is down",
    description: "The payment service cannot accept the request.",
    customer: "Payment could not be processed. Try again soon.",
    classification: "Service unavailable",
    code: "PROCESSOR_UNAVAILABLE",
    action: "Wait briefly, then try a new payment.",
    tone: "negative",
  },
  {
    value: "CLIENT_TIMEOUT_BACKEND_SUCCESS",
    title: "Screen times out, payment works",
    description: "The screen loses the answer, but the payment finishes in the background.",
    customer: "Payment confirmation pending. Do not pay again.",
    classification: "Unknown result",
    code: "CLIENT_TIMEOUT",
    action: "Check the first payment before allowing another one.",
    tone: "warning",
  },
  {
    value: "DUPLICATE_REQUEST",
    title: "Same payment sent twice",
    description: "A double-click or network retry sends the same order again.",
    customer: "Payment confirmed once. The second request is safely ignored.",
    classification: "Duplicate request",
    code: "DUPLICATE_REUSED",
    action: "Reuse the first result. Do not make another charge.",
    tone: "neutral",
  },
  {
    value: "CONCURRENT_DUPLICATE_REQUESTS",
    title: "Several Pay requests arrive together",
    description: "Three matching requests reach the server before the first one finishes.",
    customer: "Payment confirmed once, even with many requests.",
    classification: "Requests arrived together",
    code: "DUPLICATE_REUSED",
    action: "Use the first payment and block the rest.",
    tone: "neutral",
  },
];

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function actorFor(type: string) {
  if (type.startsWith("ORDER")) return "Store";
  if (type.startsWith("RECONCILIATION")) return "Safety check";
  if (type.includes("DUPLICATE")) return "Payment server";
  if (type.includes("OUTCOME_UNKNOWN")) return "Checkout";
  return "Payment server";
}

export function FailureSimulator() {
  const [selected, setSelected] = useState<PaymentScenario>("HARD_DECLINE");
  const [phase, setPhase] = useState<Phase>("idle");
  const [order, setOrder] = useState<Order | null>(null);
  const [duplicates, setDuplicates] = useState(0);
  const [duplicateMessage, setDuplicateMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runNumber, setRunNumber] = useState(0);
  const generation = useRef(0);
  const definition = scenarios.find((item) => item.value === selected)!;
  const attempt = order?.paymentAttempts?.[0];
  const running = ["creating", "processing", "pending", "reconciling"].includes(phase);

  async function loadOrder(orderId: string) {
    const response = await fetch(`/api/orders/${orderId}`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error ?? "Could not load the simulation.");
    return payload.order as Order;
  }

  async function run() {
    const token = ++generation.current;
    setRunNumber((current) => current + 1);
    setOrder(null);
    setDuplicates(0);
    setDuplicateMessage(null);
    setError(null);
    setPhase("creating");

    try {
      const orderResponse = await fetch("/api/orders", { method: "POST" });
      const orderPayload = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(orderPayload.error ?? "Could not create the simulated order.");
      if (generation.current !== token) return;
      setOrder(orderPayload.order);
      setPhase("processing");
      await wait(450);

      const idempotencyKey = `demo-${selected.toLowerCase()}-${orderPayload.order.id}`;
      const paymentResponse = await fetch("/api/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderId: orderPayload.order.id, idempotencyKey, scenario: selected }),
      });
      const paymentPayload = await paymentResponse.json();
      if (!paymentResponse.ok) throw new Error(paymentPayload.error ?? "The payment simulation failed.");
      if (generation.current !== token) return;
      setDuplicates(paymentPayload.result.duplicatesPrevented ?? 0);
      setDuplicateMessage(paymentPayload.result.message ?? null);
      const firstResult = await loadOrder(orderPayload.order.id);
      setOrder(firstResult);

      if (firstResult.status === "UNKNOWN") {
        setPhase("pending");
        const retryResponse = await fetch("/api/payments", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ orderId: firstResult.id, idempotencyKey: `unsafe-retry-${firstResult.id}`, scenario: "SUCCESS" }),
        });
        const retryPayload = await retryResponse.json();
        if (!retryResponse.ok) throw new Error(retryPayload.error ?? "The protected retry failed.");
        setDuplicates((current) => current + (retryPayload.result.duplicatesPrevented ?? 0));
        setDuplicateMessage(retryPayload.result.message ?? null);
        setOrder(await loadOrder(firstResult.id));
        await wait(2600);
        if (generation.current !== token) return;
        setPhase("reconciling");
        const reconcileResponse = await fetch("/api/payments/reconcile", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ orderId: firstResult.id }),
        });
        const reconcilePayload = await reconcileResponse.json();
        if (!reconcileResponse.ok) throw new Error(reconcilePayload.error ?? "Reconciliation failed.");
        await wait(650);
        if (generation.current !== token) return;
        setOrder(await loadOrder(firstResult.id));
      }
      if (generation.current === token) setPhase("complete");
    } catch (caught) {
      if (generation.current !== token) return;
      setError(caught instanceof Error ? caught.message : "The simulation failed.");
      setPhase("error");
    }
  }

  function reset() {
    generation.current += 1;
    setPhase("idle");
    setOrder(null);
    setDuplicates(0);
    setDuplicateMessage(null);
    setError(null);
  }

  const customerResult = phase === "pending" || phase === "reconciling"
    ? "Payment pending. Do not pay again."
    : order?.status === "SUCCEEDED" && selected === "CLIENT_TIMEOUT_BACKEND_SUCCESS"
      ? "Payment confirmed after the safety check."
      : definition.customer;
  const backendStatus = phase === "pending" || phase === "reconciling"
    ? "The payment may still finish. The store marks it UNKNOWN."
    : attempt
      ? `Processor: ${attempt.processorOutcome ?? attempt.status} · Saved state: ${attempt.status}`
      : "Not started";
  const statusText = phase === "pending" ? "Waiting for the answer" : phase === "reconciling" ? "Checking the first payment" : phase === "complete" ? "Finished" : phase === "error" ? "Stopped" : "Running";

  return (
    <main className="sim-shell">
      <SiteNav active="simulator" />

      <section className="sim-simple-hero">
        <span className="page-step">Payment failure lab</span>
        <h1>Things go wrong.<br />Payments shouldn’t.</h1>
        <p>Pick a problem. See what the customer, store, and payment system each know.</p>
      </section>

      <div className="sim-simple-layout">
        <section className="sim-control-card">
          <label htmlFor="scenario"><span>Choose a problem</span></label>
          <select id="scenario" value={selected} onChange={(event) => { setSelected(event.target.value as PaymentScenario); reset(); }} disabled={running}>
            {scenarios.map((item) => <option key={item.value} value={item.value}>{item.title}</option>)}
          </select>
          <div className={`simple-scenario-note ${definition.tone}`}>
            <strong>{definition.title}</strong>
            <p>{definition.description}</p>
          </div>
          <div className="sim-buttons">
            <button className="run-button" onClick={run} disabled={running}>{running ? <><span className="spinner" />Running…</> : "Run checkout"}</button>
            <button className="reset-button" onClick={reset} disabled={phase === "idle"}><RefreshIcon />Reset</button>
          </div>
          <p className="sim-safe-note"><ShieldIcon />No real money is used.</p>
        </section>

        <section className="sim-result-area">
          {phase === "idle" ? (
            <div className="simple-empty-state">
              <ShieldIcon />
              <h2>Ready when you are</h2>
              <p>Choose a problem, then press <strong>Run checkout</strong>.</p>
            </div>
          ) : (
            <>
              <div className="simple-run-bar">
                <span className={`live-indicator ${phase}`} />
                <strong>{statusText}</strong>
                <span>{order?.orderNumber ?? "Making an order…"} · Run {runNumber}</span>
              </div>

              {(phase === "pending" || phase === "reconciling") && (
                <div className="pending-banner"><ClockIcon /><div><strong>Payment confirmation pending</strong><p>We are checking the first payment. A second payment is blocked.</p></div></div>
              )}
              {error && <div className="inline-error"><AlertIcon />{error}</div>}

              <div className="simple-perspectives">
                <article><span>Customer sees</span><h3>{phase === "creating" || phase === "processing" ? "Payment processing…" : customerResult}</h3></article>
                <article><span>Store knows</span><h3>{order?.status === "UNKNOWN" ? "Wait before filling the order." : order?.status === "FAILED" ? "No payment was made." : order?.status === "SUCCEEDED" ? "The order can be filled." : "Waiting for a final answer."}</h3><p>Status: {order?.status ?? "CREATED"}</p></article>
                <article><span>Payment system says</span><h3>{backendStatus}</h3></article>
              </div>

              <div className="simple-safety-row">
                <div className="simple-charge-count"><strong>{order?.simulatedChargeCount ?? 0}</strong><span>Charges made</span></div>
                <div><ShieldIcon /><span><strong>{duplicates > 0 ? duplicateMessage ?? `${duplicates} extra charge${duplicates > 1 ? "s" : ""} stopped.` : "Duplicate-charge protection is on."}</strong><p>The same order can be charged at most once.</p></span></div>
              </div>

              <div className="simple-next-action">
                <span>What should happen next?</span>
                <p>{definition.action}</p>
              </div>

              <details className="technical-details">
                <summary>Show technical details and event history</summary>
                <div className="technical-grid">
                  <section><span>Error type</span><strong>{attempt?.errorCategory ?? definition.classification}</strong><code>{attempt?.errorCode ?? definition.code}</code></section>
                  <section><span>Order amount</span><strong>{order ? money(order.totalCents) : "—"}</strong><code>{order?.status ?? "CREATED"}</code></section>
                </div>
                <div className="simple-timeline">
                  {(order?.events ?? []).slice().reverse().map((event, index) => (
                    <div key={event.id}><span>{index + 1}</span><section><strong>{event.type.replaceAll("_", " ")}</strong><small>{actorFor(event.type)}</small><p>{event.message}</p></section></div>
                  ))}
                  {running && <div><span><span className="spinner dark" /></span><section><strong>{statusText}</strong><p>The demo is still running.</p></section></div>}
                </div>
              </details>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
