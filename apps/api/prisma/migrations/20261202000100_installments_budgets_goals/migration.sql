-- AlterTable
ALTER TABLE "Obligation" ADD COLUMN "cancelledAt" TIMESTAMP(3),
ADD COLUMN "installmentNumber" INTEGER,
ADD COLUMN "installmentTotal" INTEGER;

-- CreateTable
CREATE TABLE "Budget" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" "Category" NOT NULL,
    "limitAgorot" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Budget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavingsGoal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "targetAgorot" INTEGER NOT NULL,
    "savedAgorot" INTEGER NOT NULL DEFAULT 0,
    "targetDate" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavingsGoal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Budget_userId_category_key" ON "Budget"("userId", "category");

-- CreateIndex
CREATE INDEX "SavingsGoal_userId_idx" ON "SavingsGoal"("userId");

-- AddForeignKey
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsGoal" ADD CONSTRAINT "SavingsGoal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rules Prisma cannot express.
-- Installments: both set or both empty; 2 to 120 payments; the current payment is between 1 and the total.
ALTER TABLE "Obligation" ADD CONSTRAINT obligation_installments_valid CHECK (
  ("installmentNumber" IS NULL AND "installmentTotal" IS NULL)
  OR ("installmentTotal" BETWEEN 2 AND 120 AND "installmentNumber" BETWEEN 1 AND "installmentTotal")
);
-- Budget limits and goal targets are positive; saved money is never negative.
ALTER TABLE "Budget" ADD CONSTRAINT budget_limit_positive CHECK ("limitAgorot" > 0);
ALTER TABLE "SavingsGoal" ADD CONSTRAINT goal_target_positive CHECK ("targetAgorot" > 0);
ALTER TABLE "SavingsGoal" ADD CONSTRAINT goal_saved_not_negative CHECK ("savedAgorot" >= 0);
