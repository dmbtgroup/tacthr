-- Formal report PDFs: the company's logo and the HR user who signs them.
ALTER TABLE "Organization" ADD COLUMN "logo" TEXT;
ALTER TABLE "Organization" ADD COLUMN "reportHrId" TEXT;
