-- AlterEnum
ALTER TYPE "RewardType" ADD VALUE 'REVERSE';

-- AlterTable
ALTER TABLE "ProductOrder" ADD COLUMN     "cancelledAt" TIMESTAMPTZ(3),
ADD COLUMN     "gatewayOrderId" TEXT,
ADD COLUMN     "paidAt" TIMESTAMPTZ(3),
ADD COLUMN     "paymentId" TEXT;

-- AlterTable
ALTER TABLE "LoyaltyTransaction" ADD COLUMN     "membershipId" TEXT,
ADD COLUMN     "orderId" TEXT,
ALTER COLUMN "bookingId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "PaymentRefund" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "membershipId" TEXT,
    "amountPaise" INTEGER NOT NULL,
    "processedAt" TIMESTAMPTZ(3) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentRefund_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PaymentRefund_orderId_processedAt_idx" ON "PaymentRefund"("orderId", "processedAt");

-- CreateIndex
CREATE INDEX "PaymentRefund_membershipId_processedAt_idx" ON "PaymentRefund"("membershipId", "processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProductOrder_gatewayOrderId_key" ON "ProductOrder"("gatewayOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductOrder_paymentId_key" ON "ProductOrder"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyTransaction_accountId_orderId_kind_key" ON "LoyaltyTransaction"("accountId", "orderId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "LoyaltyTransaction_membershipId_kind_key" ON "LoyaltyTransaction"("membershipId", "kind");

-- AddForeignKey
ALTER TABLE "LoyaltyTransaction" ADD CONSTRAINT "LoyaltyTransaction_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ProductOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LoyaltyTransaction" ADD CONSTRAINT "LoyaltyTransaction_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "CustomerMembership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRefund" ADD CONSTRAINT "PaymentRefund_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "ProductOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRefund" ADD CONSTRAINT "PaymentRefund_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "CustomerMembership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

