import { randomUUID } from "node:crypto";
import type { Db } from "../src/db.js";

type Row = Record<string, unknown>;
type Where = Record<string, unknown>;
type Comparable = Date | number | string;

function isOp(v: unknown): v is { gt?: Comparable; gte?: Comparable; lt?: Comparable; lte?: Comparable; in?: unknown[] } {
  return typeof v === "object" && v !== null && !(v instanceof Date);
}

function matches(row: Row, where: Where = {}): boolean {
  return Object.entries(where).every(([key, cond]) => {
    const value = row[key];
    if (isOp(cond)) {
      const v = value as Comparable;
      if (cond.in !== undefined && !cond.in.includes(value)) return false;
      if (cond.gt !== undefined && !(v > cond.gt)) return false;
      if (cond.gte !== undefined && !(v >= cond.gte)) return false;
      if (cond.lt !== undefined && !(v < cond.lt)) return false;
      if (cond.lte !== undefined && !(v <= cond.lte)) return false;
      return true;
    }
    if (cond instanceof Date) return value instanceof Date && value.getTime() === cond.getTime();
    return value === cond;
  });
}

function applyData(row: Row, data: Row): void {
  for (const [key, value] of Object.entries(data)) {
    if (isOp(value) && "increment" in value) {
      row[key] = (row[key] as number) + (value as { increment: number }).increment;
    } else {
      row[key] = value;
    }
  }
}

/** Sorts like Prisma's list form of orderBy: [{ column: "asc" | "desc" }, ...]. Empty values stay where they are. */
function sorted(rows: Row[], orderBy: Row[] = []): Row[] {
  return rows.sort((a, b) => {
    for (const rule of orderBy) {
      const [key, direction] = Object.entries(rule)[0] ?? ["", "asc"];
      const left = a[key] as Comparable;
      const right = b[key] as Comparable;
      if (left < right) return direction === "desc" ? 1 : -1;
      if (left > right) return direction === "desc" ? -1 : 1;
    }
    return 0;
  });
}

class Table {
  rows: Row[] = [];
  /** `unique` lists the columns of the unique index, used by createMany with skipDuplicates. */
  constructor(
    private defaults: () => Row = () => ({}),
    private unique: string[] = [],
  ) {}

  create = async ({ data }: { data: Row }): Promise<Row> => {
    const { consents, ...rest } = data as Row & { consents?: unknown };
    void consents;
    const row = { id: randomUUID(), createdAt: new Date(), ...this.defaults(), ...rest };
    this.rows.push(row);
    return { ...row };
  };
  createMany = async ({ data, skipDuplicates = false }: { data: Row | Row[]; skipDuplicates?: boolean }): Promise<{ count: number }> => {
    let count = 0;
    // No await between the check and the insert, like a unique index.
    for (const item of Array.isArray(data) ? data : [data]) {
      const taken = this.unique.length > 0 && this.rows.some((r) => this.unique.every((key) => r[key] === item[key]));
      if (taken) {
        if (skipDuplicates) continue;
        throw Object.assign(new Error("unique constraint"), { code: "P2002" });
      }
      this.rows.push({ id: randomUUID(), createdAt: new Date(), ...this.defaults(), ...item });
      count += 1;
    }
    return { count };
  };
  findFirst = async ({ where, orderBy }: { where?: Where; orderBy?: Row | Row[] } = {}): Promise<Row | null> => {
    const found = this.rows.filter((r) => matches(r, where));
    if (orderBy && !Array.isArray(orderBy) && "createdAt" in orderBy) found.reverse();
    return found[0] ? { ...found[0] } : null;
  };
  findUnique = async ({ where }: { where: Where }): Promise<Row | null> => this.findFirst({ where });
  findMany = async ({ where, orderBy, skip = 0, take }: { where?: Where; orderBy?: Row[]; skip?: number; take?: number } = {}): Promise<Row[]> =>
    sorted(
      this.rows.filter((r) => matches(r, where)),
      orderBy,
    )
      .slice(skip, take === undefined ? undefined : skip + take)
      .map((r) => ({ ...r }));
  count = async ({ where }: { where?: Where } = {}): Promise<number> =>
    this.rows.filter((r) => matches(r, where)).length;
  update = async ({ where, data }: { where: Where; data: Row }): Promise<Row> => {
    const row = this.rows.find((r) => matches(r, where));
    if (!row) throw new Error("not found");
    applyData(row, data);
    return { ...row };
  };
  updateMany = async ({ where, data }: { where?: Where; data: Row }): Promise<{ count: number }> => {
    const hits = this.rows.filter((r) => matches(r, where));
    hits.forEach((r) => applyData(r, data));
    return { count: hits.length };
  };
  deleteMany = async ({ where }: { where?: Where } = {}): Promise<{ count: number }> => {
    const before = this.rows.length;
    this.rows = this.rows.filter((r) => !matches(r, where));
    return { count: before - this.rows.length };
  };
  delete = async ({ where }: { where: Where }): Promise<Row> => {
    const row = this.rows.find((r) => matches(r, where));
    if (!row) throw new Error("not found");
    this.rows = this.rows.filter((r) => r !== row);
    return row;
  };
}

type AsyncMethod = (args: never) => Promise<unknown>;

/** Makes every call take a moment, like a real database, so requests sent together really overlap. */
function slowDown(table: Table, delayMs: number): void {
  const methods = table as unknown as Record<string, AsyncMethod>;
  for (const [name, method] of Object.entries(methods)) {
    if (typeof method !== "function" || name === "defaults") continue;
    methods[name] = async (args: never) => {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return method(args);
    };
  }
}

/** Small in-memory stand-in for the Prisma client, enough for the API tests. */
export function createFakeDb({ delayMs = 0 }: { delayMs?: number } = {}): { db: Db; tables: Record<string, Table> } {
  const tables = {
    user: new Table(),
    loginCode: new Table(() => ({ attempts: 0, usedAt: null })),
    session: new Table(),
    obligation: new Table(() => ({
      paidAt: null,
      cancelledAt: null,
      installmentNumber: null,
      installmentTotal: null,
      previousId: null,
      repeat: "none",
    })),
    transaction: new Table(),
    budget: new Table(),
    savingsGoal: new Table(() => ({ savedAgorot: 0, targetDate: null })),
    membership: new Table(() => ({ cancelAtPeriodEnd: false, lastEventOrder: "" }), ["provider", "providerRef"]),
    paymentEvent: new Table(() => ({ amountAgorot: null }), ["provider", "providerEventId"]),
  };
  const fake = {
    ...tables,
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => fn(fake),
    // Stand-in for the one raw query there is: the lock on a user row (SELECT ... FOR KEY SHARE / FOR UPDATE).
    // It returns the row if it exists; nothing is really locked here (the real-database tests cover that).
    $queryRaw: async (_sql: unknown, id: unknown): Promise<Row[]> => tables.user.findMany({ where: { id } }),
  };
  // Deleting a user removes everything that belongs to them, like the real cascade.
  const deleteUser = tables.user.delete;
  tables.user.delete = async (args) => {
    const row = await deleteUser(args);
    const owned = [tables.session, tables.obligation, tables.transaction, tables.budget, tables.savingsGoal, tables.membership, tables.paymentEvent];
    for (const t of owned) {
      await t.deleteMany({ where: { userId: row.id } });
    }
    return row;
  };
  if (delayMs > 0) for (const table of Object.values(tables)) slowDown(table, delayMs);
  return { db: fake as unknown as Db, tables };
}
