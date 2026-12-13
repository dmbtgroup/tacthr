-- Effectiveness factors for some departments or job titles only; both empty is the whole company.
ALTER TABLE "Indicator" ADD COLUMN "deptIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Indicator" ADD COLUMN "jobTitles" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "PeriodIndicator" ADD COLUMN "deptIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "PeriodIndicator" ADD COLUMN "jobTitles" TEXT[] DEFAULT ARRAY[]::TEXT[];
