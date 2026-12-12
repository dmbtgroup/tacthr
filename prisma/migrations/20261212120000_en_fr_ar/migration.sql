-- English, French and Arabic replace Persian; prices are in dollars only.
ALTER TABLE "Organization" ALTER COLUMN "languages" SET DEFAULT ARRAY['en']::TEXT[];
UPDATE "Organization" SET "languages" = COALESCE(NULLIF(array_remove("languages", 'fa'), '{}'), ARRAY['en']::TEXT[]);

ALTER TABLE "PriceBand" DROP COLUMN "tomanYearly",
DROP COLUMN "tomanHalf",
DROP COLUMN "tomanQuarter",
DROP COLUMN "tomanMonth";
