-- Expected to FAIL with obligation_amount_positive (amountAgorot must be > 0).
-- Needs at least one row in "User" (run the seed first).
-- Run from the repo root:
-- pnpm --filter api exec prisma db execute --file prisma/verify/check-constraints.sql --schema prisma/schema.prisma
INSERT INTO "Obligation" (id,"userId",kind,name,"amountAgorot","dueDate","updatedAt") SELECT 'verify-check', id, 'bill', 'verify', 0, CURRENT_DATE, now() FROM "User" LIMIT 1;
