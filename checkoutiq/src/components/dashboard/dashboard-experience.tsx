"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertIcon, CheckIcon, ClockIcon, RefreshIcon, ShieldIcon } from "@/components/icons";
import { SiteNav } from "@/components/site-nav";
import { calculateDashboardAnalytics, type DashboardTransaction } from "@/lib/dashboard/analytics";
import type { PaymentStatus } from "@/lib/payment/types";

type DashboardPayload = ReturnType<typeof calculateDashboardAnalytics> & {
  generatedAt: string;
  transactions: DashboardTransaction[];
};

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const statusOptions: Array<"ALL" | PaymentStatus> = ["ALL", "SUCCEEDED", "FAILED", "UNKNOWN", "PROCESSING"];

function formatLatency(value: number) {
  return value >= 1_000 ? `${(value / 1_000).toFixed(2)} seconds` : `${value} ms`;
}

function statusLabel(status: string) {
  if (status === "SUCCEEDED") return "Paid";
  if (status === "FAILED") return "Failed";
  if (status === "UNKNOWN") return "Needs checking";
  if (status === "PROCESSING") return "Processing";
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function DashboardExperience() {
  const [payload, setPayload] = useState<DashboardPayload | null>(null);
  const [statusFilter, setStatusFilter] = useState<"ALL" | PaymentStatus>("ALL");
  const [errorFilter, setErrorFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(regenerate = false) {
    setError(null);
    if (regenerate) setSeeding(true);
    else setLoading(true);
    try {
      let response = await fetch("/api/dashboard", { method: regenerate ? "POST" : "GET", cache: "no-store" });
      let next = await response.json();
      if (!response.ok) throw new Error(next.error ?? "Could not load payment data.");
      if (!regenerate && next.transactions.length < 12) {
        response = await fetch("/api/dashboard", { method: "POST" });
        next = await response.json();
        if (!response.ok) throw new Error(next.error ?? "Could not make demo data.");
      }
      setPayload(next);
      setSelectedId((current) => current && next.transactions.some((item: DashboardTransaction) => item.id === current) ? current : next.transactions[0]?.id ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Dashboard unavailable.");
    } finally {
      setLoading(false);
      setSeeding(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const errorOptions = useMemo(() => {
    if (!payload) return [];
    return [...new Set(payload.transactions.map((item) => item.errorCategory).filter((value): value is string => Boolean(value)))].sort();
  }, [payload]);

  const filtered = useMemo(() => {
    if (!payload) return [];
    const normalized = query.trim().toLowerCase();
    return payload.transactions.filter((item) =>
      (statusFilter === "ALL" || item.status === statusFilter) &&
      (errorFilter === "ALL" || item.errorCategory === errorFilter) &&
      (!normalized || item.orderNumber.toLowerCase().includes(normalized) || item.errorCode?.toLowerCase().includes(normalized)),
    );
  }, [payload, statusFilter, errorFilter, query]);

  const analytics = useMemo(() => calculateDashboardAnalytics(filtered), [filtered]);
  const selected = filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;
  const visibleTransactions = showAll ? filtered : filtered.slice(0, 8);
  const metrics = analytics.metrics;
  const needsAttention = metrics.failed + metrics.unknown + metrics.processing;
  const hasLatency = filtered.some((item) => item.latencyMs !== null);

  return (
    <main className="ops-shell">
      <SiteNav active="dashboard" />

      <section className="ops-simple-hero">
        <span className="page-step">Merchant payment health</span>
        <h1>A clear view of<br />every payment.</h1>
        <p>Green means paid. Yellow or red means someone should take a closer look.</p>
        <button onClick={() => void load(true)} disabled={seeding}><RefreshIcon />{seeding ? "Resetting…" : "Reset demo data"}</button>
      </section>

      {error && <div className="dashboard-error"><AlertIcon />{error}<button onClick={() => void load()}>Try again</button></div>}

      {loading ? (
        <div className="dashboard-loading"><span className="spinner dark" /><p>Loading payment results…</p></div>
      ) : payload && (
        <>
          <section className="simple-metric-grid" aria-label="Payment summary">
            <article className="good"><span>Payments that worked</span><strong>{metrics.successRate.toFixed(0)}%</strong><p>{metrics.succeeded} of {metrics.total} payments</p></article>
            <article className={needsAttention > 0 ? "attention" : "good"}><span>Need attention</span><strong>{needsAttention}</strong><p>Failed, unknown, or processing</p></article>
            <article><span>Extra requests stopped</span><strong>{metrics.duplicateRequestsHandled}</strong><p>Possible double charges blocked</p></article>
            <article><span>Average speed</span><strong>{hasLatency ? formatLatency(metrics.averageLatencyMs) : "—"}</strong><p>Time to get an answer</p></article>
          </section>

          <section className="simple-chart-grid">
            <article className="simple-chart-card wide">
              <div className="simple-card-heading"><div><span>Payment health</span><h2>Success over time</h2></div><span>Green line = success</span></div>
              <div className="simple-chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={analytics.reliabilityTrend} margin={{ top: 18, right: 14, left: -8, bottom: 0 }}>
                    <defs><linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ef6b32" stopOpacity={0.42}/><stop offset="100%" stopColor="#ef6b32" stopOpacity={0.04}/></linearGradient></defs>
                    <CartesianGrid stroke="#e2d3f1" vertical={false}/>
                    <XAxis dataKey="label" tick={{ fill: "#665575", fontSize: 12 }} axisLine={false} tickLine={false}/>
                    <YAxis yAxisId="rate" domain={[0, 100]} tick={{ fill: "#665575", fontSize: 12 }} axisLine={false} tickLine={false}/>
                    <YAxis yAxisId="volume" orientation="right" allowDecimals={false} hide/>
                    <Tooltip contentStyle={{ border: "1px solid #321a49", borderRadius: 0, fontSize: 14, background: "#fff9f3" }}/>
                    <Area yAxisId="volume" dataKey="volume" type="monotone" fill="url(#volumeFill)" stroke="#ef6b32" strokeWidth={2}/>
                    <Line yAxisId="rate" dataKey="successRate" type="monotone" stroke="#176b4a" strokeWidth={4} dot={{ fill: "#fff9f3", stroke: "#176b4a", r: 4 }} unit="%"/>
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="simple-chart-card">
              <div className="simple-card-heading"><div><span>Problems</span><h2>Why payments failed</h2></div></div>
              {analytics.errorCategories.length ? (
                <>
                  <div className="simple-donut-wrap">
                    <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={analytics.errorCategories} dataKey="count" nameKey="category" innerRadius={62} outerRadius={90} paddingAngle={3}>{analytics.errorCategories.map((item) => <Cell key={item.category} fill={item.color}/>)}</Pie><Tooltip contentStyle={{ border: "1px solid #321a49", borderRadius: 0, fontSize: 14, background: "#fff9f3" }}/></PieChart></ResponsiveContainer>
                    <div><strong>{analytics.errorCategories.reduce((sum, item) => sum + item.count, 0)}</strong><span>problems</span></div>
                  </div>
                  <div className="simple-error-list">{analytics.errorCategories.map((item) => <button key={item.category} onClick={() => setErrorFilter(item.category)}><i style={{ background: item.color }}/><span>{item.category.replaceAll("_", " ")}</span><strong>{item.count}</strong></button>)}</div>
                </>
              ) : <div className="simple-no-chart"><CheckIcon /><p>No problems in this view.</p></div>}
            </article>
          </section>

          <section className="simple-filter-bar" aria-label="Transaction filters">
            <div><span>Show:</span>{statusOptions.map((status) => <button key={status} className={statusFilter === status ? "active" : ""} onClick={() => setStatusFilter(status)}>{status === "ALL" ? "All" : statusLabel(status)}</button>)}</div>
            <label><span>Problem type</span><select value={errorFilter} onChange={(event) => setErrorFilter(event.target.value)}><option value="ALL">All problems</option>{errorOptions.map((category) => <option key={category}>{category}</option>)}</select></label>
            <label><span>Find order</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type an order number"/></label>
          </section>

          <section className="simple-operations-grid">
            <article className="simple-transaction-card">
              <div className="simple-card-heading"><div><span>Payment list</span><h2>Choose a payment</h2></div><span>{filtered.length} shown</span></div>
              <div className="simple-transaction-list">
                {visibleTransactions.map((transaction) => (
                  <button key={transaction.id} className={selected?.id === transaction.id ? "selected" : ""} onClick={() => setSelectedId(transaction.id)}>
                    <span><strong>{transaction.orderNumber}</strong><small>{new Date(transaction.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</small></span>
                    <span className={`simple-status ${transaction.status.toLowerCase()}`}>{statusLabel(transaction.status)}</span>
                    <strong>{money(transaction.amountCents)}</strong>
                  </button>
                ))}
                {!filtered.length && <div className="simple-empty-list"><p>No payments match these filters.</p><button onClick={() => { setStatusFilter("ALL"); setErrorFilter("ALL"); setQuery(""); }}>Clear filters</button></div>}
                {filtered.length > 8 && <button className="show-more-payments" onClick={() => setShowAll((current) => !current)}>{showAll ? "Show fewer payments" : `Show all ${filtered.length} payments`}</button>}
              </div>
            </article>

            <aside className="simple-detail-card">
              {selected ? (
                <>
                  <div className="simple-detail-heading"><div><span>Selected payment</span><h2>{selected.orderNumber}</h2></div><span className={`simple-status ${selected.status.toLowerCase()}`}>{statusLabel(selected.status)}</span></div>
                  <div className="simple-detail-numbers"><div><span>Amount</span><strong>{money(selected.amountCents)}</strong></div><div><span>Speed</span><strong>{selected.latencyMs === null ? "Waiting" : formatLatency(selected.latencyMs)}</strong></div><div><span>Charges</span><strong>{selected.simulatedChargeCount}</strong></div></div>

                  {selected.status !== "SUCCEEDED" && <div className="simple-incident"><AlertIcon /><div><strong>What happened?</strong><p>{selected.explanation}</p></div></div>}
                  <div className="simple-recovery"><ShieldIcon /><div><strong>What should happen next?</strong><p>{selected.recommendedAction}</p></div></div>

                  <details className="simple-event-details">
                    <summary>Show {selected.events.length} recorded events</summary>
                    {selected.events.map((event, index) => <div key={event.id}><span>{index + 1}</span><section><strong>{event.type.replaceAll("_", " ")}</strong><p>{event.message}</p><time>{new Date(event.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</time></section></div>)}
                  </details>
                </>
              ) : <div className="simple-empty-detail"><ClockIcon /><p>Choose a payment to see what happened.</p></div>}
            </aside>
          </section>
        </>
      )}

      <footer className="ops-footer"><span>CheckoutIQ · Simulated payments</span><span>Updated {payload ? new Date(payload.generatedAt).toLocaleString() : "—"}</span></footer>
    </main>
  );
}
