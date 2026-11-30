-- Old periods (half-years with one scorer and approvals) and alerts don't fit the new model: the demo is
-- reloaded from the platform page, and companies open their periods again.
DELETE FROM "Alert";
DELETE FROM "Period";
-- The department method (out of 650) is gone; its department factors go with it.
DELETE FROM "Indicator" WHERE "departmentId" IS NOT NULL;

-- CreateEnum
CREATE TYPE "EvalMode" AS ENUM ('OWN', 'STANDARD');

-- CreateEnum
CREATE TYPE "Frequency" AS ENUM ('YEARLY', 'HALF', 'QUARTER', 'MONTH');

-- AlterEnum
BEGIN;
CREATE TYPE "AlertKind_new" AS ENUM ('TWO_LOW_PERIODS');
ALTER TABLE "Alert" ALTER COLUMN "kind" TYPE "AlertKind_new" USING ("kind"::text::"AlertKind_new");
ALTER TYPE "AlertKind" RENAME TO "AlertKind_old";
ALTER TYPE "AlertKind_new" RENAME TO "AlertKind";
DROP TYPE "public"."AlertKind_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "EvaluationScore" DROP CONSTRAINT "EvaluationScore_evaluationId_fkey";

-- DropForeignKey
ALTER TABLE "EvaluationScore" DROP CONSTRAINT "EvaluationScore_indicatorId_fkey";

-- DropForeignKey
ALTER TABLE "Indicator" DROP CONSTRAINT "Indicator_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "PeriodIndicator" DROP CONSTRAINT "PeriodIndicator_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "SalaryRecord" DROP CONSTRAINT "SalaryRecord_employeeId_fkey";

-- DropForeignKey
ALTER TABLE "SalaryRecord" DROP CONSTRAINT "SalaryRecord_salaryYearId_fkey";

-- DropForeignKey
ALTER TABLE "SalaryYear" DROP CONSTRAINT "SalaryYear_organizationId_fkey";

-- DropIndex
DROP INDEX "Period_organizationId_year_half_key";

-- AlterTable
ALTER TABLE "Alert" ADD COLUMN     "decision" TEXT;

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "address" TEXT,
ADD COLUMN     "birthDate" DATE,
ADD COLUMN     "education" "EducationLevel",
ADD COLUMN     "email" TEXT,
ADD COLUMN     "fatherName" TEXT,
ADD COLUMN     "fieldOfStudy" TEXT,
ADD COLUMN     "idCardNo" TEXT,
ADD COLUMN     "married" BOOLEAN,
ADD COLUMN     "nationalId" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "priorExperience" INTEGER,
ADD COLUMN     "scorer2Id" TEXT,
ADD COLUMN     "scorer3Id" TEXT;

-- AlterTable
ALTER TABLE "Evaluation" DROP COLUMN "approvedAt",
DROP COLUMN "approvedByName",
DROP COLUMN "coefficient",
DROP COLUMN "effectivenessBand",
DROP COLUMN "effectivenessScore",
DROP COLUMN "managerApprovedAt",
DROP COLUMN "managerApprovedByName",
DROP COLUMN "notes",
DROP COLUMN "percent",
DROP COLUMN "scoredByName",
DROP COLUMN "status",
DROP COLUMN "submittedAt",
ADD COLUMN     "effectivenessMax" DOUBLE PRECISION,
ADD COLUMN     "effectivenessPoints" DOUBLE PRECISION,
ADD COLUMN     "efficiencyMax" DOUBLE PRECISION,
ADD COLUMN     "efficiencyPoints" DOUBLE PRECISION,
ADD COLUMN     "final" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "finalizedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Indicator" DROP COLUMN "departmentId",
ADD COLUMN     "locked" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "allowedStaff" INTEGER NOT NULL DEFAULT 50,
ADD COLUMN     "frequency" "Frequency" NOT NULL DEFAULT 'HALF',
ADD COLUMN     "mode" "EvalMode" NOT NULL DEFAULT 'STANDARD',
ALTER COLUMN "efficiencyShare" SET DEFAULT 50;
-- Companies on the department method keep their shared factors as their own (mode A).
UPDATE "Organization" SET "mode" = 'OWN' WHERE "method" = 'DEPARTMENT';
ALTER TABLE "Organization" DROP COLUMN "method";

-- AlterTable
ALTER TABLE "Period" DROP COLUMN "half",
DROP COLUMN "method",
ADD COLUMN     "end" DATE NOT NULL,
ADD COLUMN     "frequency" "Frequency" NOT NULL,
ADD COLUMN     "index" INTEGER NOT NULL,
ADD COLUMN     "start" DATE NOT NULL,
ALTER COLUMN "efficiencyShare" SET DEFAULT 50;

-- AlterTable
ALTER TABLE "PeriodIndicator" DROP COLUMN "departmentId";

-- DropTable
DROP TABLE "EvaluationScore";

-- DropTable
DROP TABLE "SalaryRecord";

-- DropTable
DROP TABLE "SalaryYear";

-- DropEnum
DROP TYPE "EvalMethod";

-- DropEnum
DROP TYPE "EvalStatus";

-- DropEnum
DROP TYPE "JobRank";

-- CreateTable
CREATE TABLE "ScoreSheet" (
    "id" TEXT NOT NULL,
    "evaluationId" TEXT NOT NULL,
    "scorerId" TEXT NOT NULL,
    "slot" INTEGER NOT NULL,
    "notes" TEXT,
    "completedAt" TIMESTAMP(3),
    "remindedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScoreSheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SheetScore" (
    "id" TEXT NOT NULL,
    "sheetId" TEXT NOT NULL,
    "indicatorId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,

    CONSTRAINT "SheetScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "link" TEXT,
    "key" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ScoreSheet_evaluationId_slot_key" ON "ScoreSheet"("evaluationId", "slot");

-- CreateIndex
CREATE UNIQUE INDEX "SheetScore_sheetId_indicatorId_key" ON "SheetScore"("sheetId", "indicatorId");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_userId_key_key" ON "Notification"("userId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Period_organizationId_year_frequency_index_key" ON "Period"("organizationId", "year", "frequency", "index");

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_scorer2Id_fkey" FOREIGN KEY ("scorer2Id") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_scorer3Id_fkey" FOREIGN KEY ("scorer3Id") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreSheet" ADD CONSTRAINT "ScoreSheet_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "Evaluation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScoreSheet" ADD CONSTRAINT "ScoreSheet_scorerId_fkey" FOREIGN KEY ("scorerId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SheetScore" ADD CONSTRAINT "SheetScore_sheetId_fkey" FOREIGN KEY ("sheetId") REFERENCES "ScoreSheet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SheetScore" ADD CONSTRAINT "SheetScore_indicatorId_fkey" FOREIGN KEY ("indicatorId") REFERENCES "PeriodIndicator"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

