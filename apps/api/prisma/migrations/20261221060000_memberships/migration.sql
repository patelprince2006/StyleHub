-- CreateEnum
CREATE TYPE "MembershipStatus" AS ENUM ('PENDING_PAYMENT', 'ACTIVE', 'EXPIRED', 'CANCELLED', 'SUSPENDED');

-- CreateTable
CREATE TABLE "MembershipPlan" (
    "id" TEXT NOT NULL,
    "salonId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "pricePaise" INTEGER NOT NULL,
    "validityDays" INTEGER NOT NULL,
    "credits" INTEGER NOT NULL,
    "discountPercent" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "MembershipPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerMembership" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "status" "MembershipStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "orderId" TEXT,
    "paymentId" TEXT,
    "requestId" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3),
    "expiresAt" TIMESTAMPTZ(3),
    "paidAt" TIMESTAMPTZ(3),
    "remaining" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CustomerMembership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MembershipUsage" (
    "id" TEXT NOT NULL,
    "membershipId" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "discount" DECIMAL(12,2) NOT NULL,
    "credit" BOOLEAN NOT NULL,
    "reversedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MembershipUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_MembershipPlanToService" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_MembershipPlanToService_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "MembershipPlan_salonId_active_idx" ON "MembershipPlan"("salonId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerMembership_orderId_key" ON "CustomerMembership"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerMembership_paymentId_key" ON "CustomerMembership"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerMembership_requestId_key" ON "CustomerMembership"("requestId");

-- CreateIndex
CREATE INDEX "CustomerMembership_customerId_status_idx" ON "CustomerMembership"("customerId", "status");

-- CreateIndex
CREATE INDEX "CustomerMembership_planId_status_idx" ON "CustomerMembership"("planId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "MembershipUsage_bookingId_key" ON "MembershipUsage"("bookingId");

-- CreateIndex
CREATE INDEX "MembershipUsage_membershipId_idx" ON "MembershipUsage"("membershipId");

-- CreateIndex
CREATE INDEX "_MembershipPlanToService_B_index" ON "_MembershipPlanToService"("B");

-- AddForeignKey
ALTER TABLE "MembershipPlan" ADD CONSTRAINT "MembershipPlan_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerMembership" ADD CONSTRAINT "CustomerMembership_planId_fkey" FOREIGN KEY ("planId") REFERENCES "MembershipPlan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerMembership" ADD CONSTRAINT "CustomerMembership_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembershipUsage" ADD CONSTRAINT "MembershipUsage_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "CustomerMembership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MembershipUsage" ADD CONSTRAINT "MembershipUsage_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MembershipPlanToService" ADD CONSTRAINT "_MembershipPlanToService_A_fkey" FOREIGN KEY ("A") REFERENCES "MembershipPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_MembershipPlanToService" ADD CONSTRAINT "_MembershipPlanToService_B_fkey" FOREIGN KEY ("B") REFERENCES "Service"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CustomerMembership" ADD CONSTRAINT "nonnegative_credits" CHECK (remaining >= 0);
