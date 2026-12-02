-- AlterEnum
-- A subscription is a repeating bill that can be cancelled (own migration: a new enum value cannot be used in the same transaction).
ALTER TYPE "ObligationKind" ADD VALUE 'subscription';
