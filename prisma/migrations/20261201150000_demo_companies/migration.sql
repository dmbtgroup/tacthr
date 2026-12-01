-- Demo companies: only these take made-up demo data. The public demo is one.
ALTER TABLE "Organization" ADD COLUMN "isDemo" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Organization" SET "isDemo" = true WHERE "slug" = 'demo';
