-- When a period was closed: the company can reopen it for one month after.
ALTER TABLE "Period" ADD COLUMN "closedAt" TIMESTAMP(3);

-- Periods closed before this date count as closed now.
UPDATE "Period" SET "closedAt" = CURRENT_TIMESTAMP WHERE "closed";
