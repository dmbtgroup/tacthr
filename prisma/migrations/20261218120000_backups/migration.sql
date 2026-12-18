-- Backups: the platform's settings (one row) and each company's own backup email.
CREATE TYPE "BackupFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY');

CREATE TABLE "BackupSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "email" TEXT,
    "frequency" "BackupFrequency" NOT NULL DEFAULT 'WEEKLY',
    "password" TEXT,
    "smtpHost" TEXT,
    "smtpPort" INTEGER,
    "smtpUser" TEXT,
    "smtpPassword" TEXT,
    "smtpFrom" TEXT,
    "lastSentAt" TIMESTAMP(3),
    "lastError" TEXT,
    CONSTRAINT "BackupSettings_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Organization" ADD COLUMN "backupEmail" TEXT;
