// Local development seed. Idempotent: recreates the test user and its data.
import { PrismaClient, Category, ConsentType, Locale, ObligationKind, Repeat, TransactionType } from "@prisma/client";

const TEST_EMAIL = "test@example.com";

// Refuse to run against anything but a local database (unless ALLOW_SEED=1).
function assertSafeTarget(): void {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    console.error("Seed refused: DATABASE_URL is not set.");
    process.exit(1);
  }
  if (process.env.ALLOW_SEED === "1") return;
  let host = "";
  try {
    host = new URL(raw).hostname;
  } catch {
    console.error("Seed refused: DATABASE_URL could not be parsed.");
    process.exit(1);
  }
  const local = ["localhost", "127.0.0.1", "::1", "[::1]"];
  if (!local.includes(host)) {
    console.error("Seed refused: database host is not local. Set ALLOW_SEED=1 to override.");
    process.exit(1);
  }
}

// UTC midnight date, for @db.Date columns. Month overflow is normalized by Date.UTC.
function utcDate(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day));
}

// First month after the current one that has 31 days.
function nextMonthWith31Days(now: Date): { year: number; month: number } {
  let year = now.getUTCFullYear();
  let month = now.getUTCMonth();
  for (let i = 0; i < 13; i++) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
    if (new Date(Date.UTC(year, month + 1, 0)).getUTCDate() === 31) return { year, month };
  }
  throw new Error("No 31-day month found");
}

async function main(): Promise<void> {
  assertSafeTarget();
  const prisma = new PrismaClient();
  try {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth();

    // Idempotent reset: cascade removes consents, obligations and transactions.
    await prisma.user.deleteMany({ where: { email: TEST_EMAIL } });

    const user = await prisma.user.create({
      data: { email: TEST_EMAIL, locale: Locale.he, ageConfirmedAt: now },
    });
    const userId = user.id;

    await prisma.consent.createMany({
      data: [
        { userId, type: ConsentType.terms, version: process.env.TERMS_VERSION ?? "2026-11-v1" },
        { userId, type: ConsentType.privacy, version: process.env.PRIVACY_VERSION ?? "2026-11-v1" },
      ],
    });

    // (1) Monthly bill due on the 31st of a 31-day month.
    const m31 = nextMonthWith31Days(now);
    await prisma.obligation.create({
      data: { userId, kind: ObligationKind.bill, name: "Rent", amountAgorot: 450000, dueDate: utcDate(m31.year, m31.month, 31), repeat: Repeat.monthly },
    });

    // (2) Monthly bill already paid last month, and (3) its next bill.
    const paidDue = utcDate(y, m - 1, 15);
    const paid = await prisma.obligation.create({
      data: { userId, kind: ObligationKind.bill, name: "Internet", amountAgorot: 12900, dueDate: paidDue, repeat: Repeat.monthly, paidAt: paidDue },
    });
    await prisma.obligation.create({
      data: { userId, kind: ObligationKind.bill, name: "Internet", amountAgorot: 12900, dueDate: utcDate(y, m, 15), repeat: Repeat.monthly, previousId: paid.id },
    });

    // (4) Money I owe, (5) money owed to me. Neither repeats.
    await prisma.obligation.create({
      data: { userId, kind: ObligationKind.i_owe, name: "Loan from friend", amountAgorot: 80000, dueDate: utcDate(y, m, now.getUTCDate() + 20), repeat: Repeat.none },
    });
    await prisma.obligation.create({
      data: { userId, kind: ObligationKind.owed_to_me, name: "Shared trip", amountAgorot: 25000, dueDate: utcDate(y, m, now.getUTCDate() + 10), repeat: Repeat.none },
    });

    // (6) Overdue unpaid bill.
    await prisma.obligation.create({
      data: { userId, kind: ObligationKind.bill, name: "Electricity", amountAgorot: 31050, dueDate: utcDate(y, m, now.getUTCDate() - 10), repeat: Repeat.none, paidAt: null },
    });

    // Transactions in the current month.
    const day = Math.max(1, Math.min(now.getUTCDate(), 28));
    await prisma.transaction.createMany({
      data: [
        { userId, type: TransactionType.expense, name: "Supermarket", amountAgorot: 38700, date: utcDate(y, m, day), category: Category.groceries },
        { userId, type: TransactionType.expense, name: "Bus pass", amountAgorot: 22500, date: utcDate(y, m, day), category: Category.transport },
        { userId, type: TransactionType.expense, name: "Lunch", amountAgorot: 6400, date: utcDate(y, m, day), category: Category.eating_out },
        { userId, type: TransactionType.expense, name: "Pharmacy", amountAgorot: 9800, date: utcDate(y, m, day), category: Category.health },
        { userId, type: TransactionType.income, name: "Salary", amountAgorot: 1000000, date: utcDate(y, m, 1), category: Category.other },
      ],
    });

    // Counts only, no personal data.
    const counts = {
      users: await prisma.user.count({ where: { id: userId } }),
      consents: await prisma.consent.count({ where: { userId } }),
      obligations: await prisma.obligation.count({ where: { userId } }),
      transactions: await prisma.transaction.count({ where: { userId } }),
    };
    console.log(JSON.stringify(counts));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  if (err instanceof Error) console.error(`${err.name}: ${err.message}`);
  else console.error("Seed failed");
  process.exitCode = 1;
});
