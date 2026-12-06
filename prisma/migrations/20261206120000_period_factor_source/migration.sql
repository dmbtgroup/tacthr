-- Open periods follow the company's factors: each period factor remembers the factor it was copied from.
ALTER TABLE "PeriodIndicator" ADD COLUMN "sourceId" TEXT;

-- Link the factors of periods already opened by kind and name.
UPDATE "PeriodIndicator" pi
SET "sourceId" = i."id"
FROM "Period" p, "Indicator" i
WHERE pi."periodId" = p."id"
  AND i."organizationId" = p."organizationId"
  AND i."kind" = pi."kind"
  AND i."name" = pi."name";
