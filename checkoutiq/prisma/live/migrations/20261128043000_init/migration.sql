-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LiveDataSource" AS ENUM ('LIVE');

-- CreateEnum
CREATE TYPE "MembershipRole" AS ENUM ('ADMIN', 'ENGINEER', 'SUPPORT', 'VIEWER');

-- CreateEnum
CREATE TYPE "ProviderConnectionStatus" AS ENUM ('NOT_CONNECTED', 'TESTING', 'CONNECTED', 'ERROR', 'DISABLED');

-- CreateEnum
CREATE TYPE "LivePaymentStatus" AS ENUM ('CREATED', 'PROCESSING', 'SUCCEEDED', 'FAILED', 'UNKNOWN', 'REFUNDED');

-- CreateEnum
CREATE TYPE "ReconciliationStatus" AS ENUM ('PENDING', 'RUNNING', 'RESOLVED', 'RETRY_SCHEDULED', 'FAILED');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');

-- CreateTable
CREATE TABLE "Organization" (
    "organizationId" TEXT NOT NULL,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("organizationId")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "email" TEXT NOT NULL,
    "displayName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Membership" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "role" "MembershipRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderConnection" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "provider" TEXT NOT NULL,
    "environment" TEXT NOT NULL,
    "status" "ProviderConnectionStatus" NOT NULL DEFAULT 'NOT_CONNECTED',
    "secretReference" TEXT,
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProviderConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LiveTransaction" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "providerConnectionId" TEXT NOT NULL,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "providerPaymentId" TEXT NOT NULL,
    "merchantOrderId" TEXT,
    "status" "LivePaymentStatus" NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "errorCode" TEXT,
    "errorCategory" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LiveTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LivePaymentEvent" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "providerEventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LivePaymentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReconciliationJob" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "jobKey" TEXT NOT NULL,
    "status" "ReconciliationStatus" NOT NULL DEFAULT 'PENDING',
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "runAt" TIMESTAMP(3) NOT NULL,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReconciliationJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "transactionId" TEXT,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "dedupeKey" TEXT NOT NULL,
    "status" "AlertStatus" NOT NULL DEFAULT 'OPEN',
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "dataSource" "LiveDataSource" NOT NULL DEFAULT 'LIVE',
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadataJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_slug_key" ON "Organization"("slug");

-- CreateIndex
CREATE INDEX "Organization_dataSource_createdAt_idx" ON "Organization"("dataSource", "createdAt");

-- CreateIndex
CREATE INDEX "User_organizationId_createdAt_idx" ON "User"("organizationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_organizationId_id_key" ON "User"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "User_organizationId_email_key" ON "User"("organizationId", "email");

-- CreateIndex
CREATE INDEX "Membership_organizationId_role_idx" ON "Membership"("organizationId", "role");

-- CreateIndex
CREATE INDEX "Membership_userId_idx" ON "Membership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Membership_organizationId_userId_key" ON "Membership"("organizationId", "userId");

-- CreateIndex
CREATE INDEX "ProviderConnection_organizationId_status_idx" ON "ProviderConnection"("organizationId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ProviderConnection_organizationId_id_key" ON "ProviderConnection"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ProviderConnection_organizationId_provider_environment_key" ON "ProviderConnection"("organizationId", "provider", "environment");

-- CreateIndex
CREATE INDEX "LiveTransaction_organizationId_status_createdAt_idx" ON "LiveTransaction"("organizationId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "LiveTransaction_organizationId_merchantOrderId_idx" ON "LiveTransaction"("organizationId", "merchantOrderId");

-- CreateIndex
CREATE INDEX "LiveTransaction_providerConnectionId_createdAt_idx" ON "LiveTransaction"("providerConnectionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "LiveTransaction_organizationId_id_key" ON "LiveTransaction"("organizationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "LiveTransaction_organizationId_providerPaymentId_key" ON "LiveTransaction"("organizationId", "providerPaymentId");

-- CreateIndex
CREATE INDEX "LivePaymentEvent_organizationId_occurredAt_idx" ON "LivePaymentEvent"("organizationId", "occurredAt");

-- CreateIndex
CREATE INDEX "LivePaymentEvent_transactionId_occurredAt_idx" ON "LivePaymentEvent"("transactionId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "LivePaymentEvent_organizationId_providerEventId_key" ON "LivePaymentEvent"("organizationId", "providerEventId");

-- CreateIndex
CREATE INDEX "ReconciliationJob_organizationId_status_runAt_idx" ON "ReconciliationJob"("organizationId", "status", "runAt");

-- CreateIndex
CREATE INDEX "ReconciliationJob_transactionId_createdAt_idx" ON "ReconciliationJob"("transactionId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ReconciliationJob_organizationId_transactionId_jobKey_key" ON "ReconciliationJob"("organizationId", "transactionId", "jobKey");

-- CreateIndex
CREATE INDEX "Alert_organizationId_status_createdAt_idx" ON "Alert"("organizationId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "Alert_transactionId_idx" ON "Alert"("transactionId");

-- CreateIndex
CREATE UNIQUE INDEX "Alert_organizationId_dedupeKey_key" ON "Alert"("organizationId", "dedupeKey");

-- CreateIndex
CREATE INDEX "AuditLog_organizationId_createdAt_idx" ON "AuditLog"("organizationId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorUserId_createdAt_idx" ON "AuditLog"("actorUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_organizationId_userId_fkey" FOREIGN KEY ("organizationId", "userId") REFERENCES "User"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderConnection" ADD CONSTRAINT "ProviderConnection_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiveTransaction" ADD CONSTRAINT "LiveTransaction_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiveTransaction" ADD CONSTRAINT "LiveTransaction_organizationId_providerConnectionId_fkey" FOREIGN KEY ("organizationId", "providerConnectionId") REFERENCES "ProviderConnection"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LivePaymentEvent" ADD CONSTRAINT "LivePaymentEvent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LivePaymentEvent" ADD CONSTRAINT "LivePaymentEvent_organizationId_transactionId_fkey" FOREIGN KEY ("organizationId", "transactionId") REFERENCES "LiveTransaction"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationJob" ADD CONSTRAINT "ReconciliationJob_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationJob" ADD CONSTRAINT "ReconciliationJob_organizationId_transactionId_fkey" FOREIGN KEY ("organizationId", "transactionId") REFERENCES "LiveTransaction"("organizationId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "LiveTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("organizationId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

