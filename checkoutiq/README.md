# CheckoutIQ

CheckoutIQ contains two deliberately separate product areas:

- **Demo Lab:** a local, full-stack payment reliability and recovery simulator.
- **Live Operations:** a disconnected shell for a future read-only merchant product. It currently has no provider connection, transactions, or metrics.

> CheckoutIQ uses simulated payment processing only. It does not collect card data, create charges, connect to a payment gateway, or claim an Apple Pay integration.

## Demo and live boundary

The current checkout (`/`), failure simulator (`/simulator`), and payment-health dashboard (`/dashboard`) form the **Demo Lab**. Their SQLite orders, payment attempts, simulated charges, events, charts, and metrics are all tagged `SIMULATED` at the domain and API boundaries.

`/live` is a separate **Live Operations** destination with a `LIVE` data-source identity and an explicit `NOT_CONNECTED` state. It intentionally displays no transactions or metrics. Live Operations has its own PostgreSQL Prisma schema, generated client, server-only repository, service boundary, and `/api/live` routes. It never queries the Demo Lab SQLite tables or calls the simulated processor.

## Current milestone

The initial working application includes:

- A polished customer checkout with a sample cart and integer-cent totals.
- Deterministic success, decline, validation, processor-failure, timeout, and duplicate-request scenarios.
- Persistent `Order`, `PaymentAttempt`, `SimulatedCharge`, and `PaymentEvent` records in SQLite.
- A server-owned state machine: `CREATED → PROCESSING → SUCCEEDED | FAILED | UNKNOWN`.
- Server-side idempotency, unique database constraints, order-level request serialization, and duplicate-charge guards.
- Reconciliation of an `UNKNOWN` timeout before any new attempt is allowed.
- Automated state-transition and duplicate-prevention tests.
- A dedicated interactive failure simulator at `/simulator` with customer, merchant, and backend perspectives.
- Deterministic error classification, recovery guidance, and a persisted event-by-event timeline.
- A visible `UNKNOWN → reconciliation → SUCCEEDED` demonstration for client timeouts followed by backend success.
- A visible per-order simulated charge counter backed by a one-charge-per-order database constraint.
- An explicit controlled-retry contract for confirmed failures (`retryOfAttemptId`).
- A payment reliability dashboard at `/dashboard` with calculated KPIs, interactive Recharts visualizations, state/error filters, transaction drill-down, and persisted event history.
- A deterministic 36-transaction demonstration dataset covering processor latency, issuer declines, integration errors, timeouts, and safely handled duplicates.
- An explicit `SIMULATED | LIVE` data-source boundary with source-filtered analytics.
- A separate `/live` route that explains the future read-only product and shows an honest disconnected state without fake metrics.
- A PostgreSQL-backed live domain foundation with organization-scoped records, source enforcement, repository isolation, and provider-not-connected API responses.

The checkout, failure simulator, and demo dashboard use the same server-owned state machine and SQLite event history. Live provider connectivity, authentication, and live persistence are future milestones and are not implemented.

## Architecture

The Demo Lab UI calls route handlers under `/api`. Route handlers delegate to a payment domain service, which is the only layer allowed to change simulated payment state. The service creates a durable `PROCESSING` attempt before invoking a deterministic processor. SQLite uniqueness protects both idempotency keys and the one-charge-per-order ledger. An order-scoped server queue plus compare-and-swap database updates serialize local concurrent requests, while immutable event records make every decision inspectable.

`src/lib/data-source.ts` owns the shared source discriminator. Demo APIs return `dataSource: "SIMULATED"`; demo dashboard transactions carry the same marker; and analytics filter by source before calculating metrics.

Live Operations uses a separate data-access layer:

- `src/lib/live/types.ts`: safe domain and DTO types for organizations, users, memberships, provider connections, transactions, events, reconciliation jobs, alerts, and audit events.
- `src/lib/live/service.ts`: organization and `LIVE` source enforcement before records can reach an API response.
- `src/lib/live/repository.ts`: persistence interface plus a disconnected fallback.
- `src/lib/live/persistence/prisma-live-repository.ts`: PostgreSQL implementation with organization-scoped queries.
- `src/lib/live/db.ts`: server-only access to the separate generated live Prisma client.
- `src/app/api/live/status` and `src/app/api/live/transactions`: live-only route handlers. They never import the simulator.

The demo client is generated from `prisma/schema.prisma`; the live client is generated from `prisma/live/schema.prisma`. Live migrations are stored under `prisma/live/migrations`.

## Live PostgreSQL setup

The application continues to show the disconnected `/live` page when PostgreSQL is absent or `LIVE_DATABASE_URL` is unset.

For a local live database:

```bash
# Start the isolated PostgreSQL 16 container on port 5433.
npm run live:db:up

# Add this local-only URL to .env.
LIVE_DATABASE_URL="postgresql://checkoutiq:checkoutiq_local_only@127.0.0.1:5433/checkoutiq_live?schema=public"

# Generate the separate client and apply committed live migrations.
npm run db:live:generate
npm run db:live:migrate

# Run the PostgreSQL constraint and tenant-isolation tests.
npm run test:live-db

# Stop the local container. The named volume is retained.
npm run live:db:down
```

Useful checks:

```bash
npm run db:live:validate
npm run db:live:studio
```

`.env.example` contains placeholders only. The Docker Compose defaults are local-development credentials, not production secrets. Production must supply `LIVE_DATABASE_URL` through a secret manager.

The current live APIs require an `x-checkoutiq-organization-id` header. This is only a development tenant context, not authentication. Do not expose these routes publicly until the authentication milestone binds the organization ID to a verified server-side session.

## Run locally

```bash
npm install
cp .env.example .env
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Test

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Tests use a separate SQLite database at `prisma/test.db`, reset on every run.

The current correctness audit and scenario-by-scenario results are documented in [`TEST_REPORT.md`](./TEST_REPORT.md).

`npm run db:seed` replaces only orders prefixed `DEMO-REL-`; simulator-created orders are preserved. The dashboard can also regenerate this dataset from its toolbar.

## Safety model

- A timeout is recorded as `UNKNOWN`; it is not treated as a decline.
- A new idempotency key is rejected while an order is `PROCESSING`, `UNKNOWN`, or `SUCCEEDED`.
- Reusing an idempotency key returns the existing attempt rather than invoking the processor again.
- Reconciliation resolves the processor's stored deterministic outcome and only then finalizes the order.
- A succeeded order is terminal and cannot be charged again.
- A definitive failure accepts a new processor operation only when the request explicitly references the failed attempt.
- Delayed processor completion is applied by attempt ID, and its transaction creates the simulated charge before reconciliation finalizes the order.
