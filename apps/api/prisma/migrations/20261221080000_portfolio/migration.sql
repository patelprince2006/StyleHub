-- CreateTable
CREATE TABLE "WorkerPortfolio" (
    "id" TEXT NOT NULL,
    "workerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "tags" TEXT[],
    "before" TEXT,
    "photo" TEXT NOT NULL,
    "consentAt" TIMESTAMPTZ(3) NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "WorkerPortfolio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedStylist" (
    "workerId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedStylist_pkey" PRIMARY KEY ("customerId","workerId")
);

-- CreateIndex
CREATE INDEX "WorkerPortfolio_workerId_published_createdAt_idx" ON "WorkerPortfolio"("workerId", "published", "createdAt");

-- AddForeignKey
ALTER TABLE "WorkerPortfolio" ADD CONSTRAINT "WorkerPortfolio_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "WorkerProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedStylist" ADD CONSTRAINT "SavedStylist_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "WorkerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedStylist" ADD CONSTRAINT "SavedStylist_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

