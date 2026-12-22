-- CreateEnum
CREATE TYPE "QueueStatus" AS ENUM ('WAITING', 'CALLED', 'IN_SERVICE', 'COMPLETED', 'SKIPPED', 'CANCELLED', 'EXPIRED');

-- AlterTable
ALTER TABLE "Salon" ADD COLUMN     "queuePaused" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "QueueEntry" (
    "id" TEXT NOT NULL,
    "token" SERIAL NOT NULL,
    "salonId" TEXT NOT NULL,
    "customerId" TEXT,
    "guest" TEXT,
    "workerId" TEXT,
    "serviceId" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "day" TEXT NOT NULL,
    "status" "QueueStatus" NOT NULL DEFAULT 'WAITING',
    "startedAt" TIMESTAMPTZ(3),
    "endsAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "QueueEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QueueHistory" (
    "id" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "status" "QueueStatus" NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QueueHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QueueEntry_token_key" ON "QueueEntry"("token");

-- CreateIndex
CREATE INDEX "QueueEntry_salonId_day_status_idx" ON "QueueEntry"("salonId", "day", "status");

-- CreateIndex
CREATE INDEX "QueueEntry_customerId_createdAt_idx" ON "QueueEntry"("customerId", "createdAt");

-- CreateIndex
CREATE INDEX "QueueEntry_workerId_status_idx" ON "QueueEntry"("workerId", "status");

-- CreateIndex
CREATE INDEX "QueueHistory_entryId_createdAt_idx" ON "QueueHistory"("entryId", "createdAt");

-- AddForeignKey
ALTER TABLE "QueueEntry" ADD CONSTRAINT "QueueEntry_salonId_fkey" FOREIGN KEY ("salonId") REFERENCES "Salon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QueueEntry" ADD CONSTRAINT "QueueEntry_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QueueEntry" ADD CONSTRAINT "QueueEntry_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "WorkerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QueueEntry" ADD CONSTRAINT "QueueEntry_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QueueHistory" ADD CONSTRAINT "QueueHistory_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "QueueEntry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QueueHistory" ADD CONSTRAINT "QueueHistory_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "single_live_token" ON "QueueEntry" ("salonId","customerId","day") WHERE status IN ('WAITING','CALLED','IN_SERVICE','SKIPPED');
CREATE UNIQUE INDEX "one_service_at_a_time" ON "QueueEntry" ("workerId") WHERE status IN ('CALLED','IN_SERVICE');
