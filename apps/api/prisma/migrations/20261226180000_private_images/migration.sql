CREATE TABLE "PrivateImage" (
    "ref" TEXT PRIMARY KEY,
    "ownerId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "content" BYTEA NOT NULL CHECK (octet_length("content") BETWEEN 1 AND 5242880),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "PrivateImage_ownerId_idx" ON "PrivateImage"("ownerId");
