-- The paid plan (ARCH-20261227-subscriptions-foundation). Both tables stay empty while sales are closed.

-- CreateEnum
CREATE TYPE "PaidPlan" AS ENUM ('pro');

-- CreateEnum
CREATE TYPE "BillingPeriod" AS ENUM ('monthly', 'yearly');

-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('active', 'past_due', 'expired', 'refunded');

-- CreateEnum
CREATE TYPE "PaymentEventKind" AS ENUM ('payment', 'payment_failed', 'refund', 'change');

-- CreateTable
CREATE TABLE "Membership" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" "PaidPlan" NOT NULL,
    "period" "BillingPeriod" NOT NULL,
    "priceAgorot" INTEGER NOT NULL,
    "provider" TEXT NOT NULL,
    "providerRef" TEXT NOT NULL,
    "status" "MembershipStatus" NOT NULL,
    "paidUntil" TIMESTAMP(3) NOT NULL,
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "lastEventOrder" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Membership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerEventId" TEXT NOT NULL,
    "kind" "PaymentEventKind" NOT NULL,
    "amountAgorot" INTEGER,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Membership_provider_providerRef_key" ON "Membership"("provider", "providerRef");

-- CreateIndex
CREATE INDEX "Membership_userId_idx" ON "Membership"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentEvent_provider_providerEventId_key" ON "PaymentEvent"("provider", "providerEventId");

-- CreateIndex
CREATE INDEX "PaymentEvent_userId_occurredAt_idx" ON "PaymentEvent"("userId", "occurredAt");

-- CreateIndex
CREATE INDEX "PaymentEvent_membershipId_idx" ON "PaymentEvent"("membershipId");

-- AddForeignKey
ALTER TABLE "Membership" ADD CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentEvent" ADD CONSTRAINT "PaymentEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentEvent" ADD CONSTRAINT "PaymentEvent_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "Membership"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma cannot express.
ALTER TABLE "Membership"   ADD CONSTRAINT membership_price_positive     CHECK ("priceAgorot" > 0);
ALTER TABLE "Membership"   ADD CONSTRAINT membership_provider_set       CHECK ("provider" <> '');
ALTER TABLE "Membership"   ADD CONSTRAINT membership_provider_ref_set   CHECK ("providerRef" <> '');
ALTER TABLE "PaymentEvent" ADD CONSTRAINT payment_event_amount_positive CHECK ("amountAgorot" IS NULL OR "amountAgorot" > 0);
-- A payment or a refund always has its amount.
ALTER TABLE "PaymentEvent" ADD CONSTRAINT payment_event_amount_set      CHECK ("kind" NOT IN ('payment', 'refund') OR "amountAgorot" IS NOT NULL);
ALTER TABLE "PaymentEvent" ADD CONSTRAINT payment_event_provider_set    CHECK ("provider" <> '');
ALTER TABLE "PaymentEvent" ADD CONSTRAINT payment_event_provider_id_set CHECK ("providerEventId" <> '');
