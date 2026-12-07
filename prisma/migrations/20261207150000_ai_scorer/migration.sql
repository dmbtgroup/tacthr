-- The company's AI as a fourth scorer: its connection, HR's switches, and reasons for its scores.
-- AlterTable
ALTER TABLE "Department" ADD COLUMN     "aiOff" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "aiOff" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "aiScoring" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "ScoreSheet" ALTER COLUMN "scorerId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "SheetScore" ADD COLUMN     "reason" TEXT;

-- CreateTable
CREATE TABLE "AiScorer" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),

    CONSTRAINT "AiScorer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiToken" (
    "id" TEXT NOT NULL,
    "aiScorerId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiAuthCode" (
    "id" TEXT NOT NULL,
    "aiScorerId" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "redirectUri" TEXT NOT NULL,
    "codeChallenge" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiAuthCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiClient" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "redirectUris" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiClient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiLog" (
    "id" TEXT NOT NULL,
    "aiScorerId" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "action" TEXT NOT NULL,
    "detail" TEXT,

    CONSTRAINT "AiLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AiScorer_organizationId_key" ON "AiScorer"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "AiScorer_codeHash_key" ON "AiScorer"("codeHash");

-- CreateIndex
CREATE UNIQUE INDEX "AiToken_tokenHash_key" ON "AiToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "AiAuthCode_codeHash_key" ON "AiAuthCode"("codeHash");

-- CreateIndex
CREATE INDEX "AiLog_aiScorerId_at_idx" ON "AiLog"("aiScorerId", "at");

-- AddForeignKey
ALTER TABLE "AiScorer" ADD CONSTRAINT "AiScorer_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiToken" ADD CONSTRAINT "AiToken_aiScorerId_fkey" FOREIGN KEY ("aiScorerId") REFERENCES "AiScorer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiAuthCode" ADD CONSTRAINT "AiAuthCode_aiScorerId_fkey" FOREIGN KEY ("aiScorerId") REFERENCES "AiScorer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiLog" ADD CONSTRAINT "AiLog_aiScorerId_fkey" FOREIGN KEY ("aiScorerId") REFERENCES "AiScorer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

