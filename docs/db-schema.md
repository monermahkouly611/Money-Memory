# Money Memory: database schema (version 1.0)

PostgreSQL + Prisma. Version 1.0 plus the Stitch screens added in D38/D42 (subscriptions, installments, budgets, savings goals). The two tables of the paid plan were added on 27 Dec 2026 (see the end of this file). AI tables come later.

```mermaid
erDiagram
  USER ||--o{ CONSENT : gives
  USER ||--o{ LOGIN_CODE : requests
  USER ||--o{ SESSION : has
  USER ||--o{ OBLIGATION : owns
  USER ||--o{ TRANSACTION : records
  OBLIGATION ||--o| OBLIGATION : "next one"
  USER ||--o{ MEMBERSHIP : "pays for"
  MEMBERSHIP ||--o{ PAYMENT_EVENT : has

  USER {
    uuid id PK
    string email UK
    string locale "he | ar | en"
    datetime ageConfirmedAt
    datetime createdAt
  }
  CONSENT {
    uuid id PK
    uuid userId FK
    string type "terms | privacy"
    string version
    datetime acceptedAt
  }
  LOGIN_CODE {
    uuid id PK
    string email
    string codeHash
    int attempts
    datetime expiresAt
    datetime usedAt
  }
  SESSION {
    uuid id PK
    uuid userId FK
    string tokenHash UK
    datetime expiresAt
  }
  OBLIGATION {
    uuid id PK
    uuid userId FK
    string kind "bill | i_owe | owed_to_me | subscription"
    string name
    int amountAgorot
    date dueDate
    string repeat "none | weekly | monthly | yearly"
    datetime paidAt
    datetime cancelledAt "subscriptions only"
    int installmentNumber "2 of 4"
    int installmentTotal
    uuid previousId FK
    datetime createdAt
  }
  TRANSACTION {
    uuid id PK
    uuid userId FK
    string type "expense | income"
    string name
    int amountAgorot
    date date
    string category
    datetime createdAt
  }
  MEMBERSHIP {
    uuid id PK
    uuid userId FK
    string plan "pro"
    string period "monthly | yearly"
    int priceAgorot
    string provider
    string providerRef
    string status "active | past_due | expired | refunded"
    datetime paidUntil
    bool cancelAtPeriodEnd
    string lastEventOrder
  }
  PAYMENT_EVENT {
    uuid id PK
    uuid userId FK
    uuid membershipId FK
    string provider
    string providerEventId
    string kind "payment | payment_failed | refund | change"
    int amountAgorot
    datetime occurredAt
  }
```

## Prisma draft

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Locale { he ar en }
enum ConsentType { terms privacy financial }
enum ObligationKind { bill i_owe owed_to_me subscription }
enum Repeat { none weekly monthly yearly }
enum TransactionType { expense income }
enum Category { groceries transport eating_out health housing fun other }

model User {
  id             String        @id @default(uuid())
  email          String        @unique
  locale         Locale        @default(he)
  ageConfirmedAt DateTime
  createdAt      DateTime      @default(now())
  consents       Consent[]
  sessions       Session[]
  obligations    Obligation[]
  transactions   Transaction[]
}

model Consent {
  id         String      @id @default(uuid())
  userId     String
  user       User        @relation(fields: [userId], references: [id], onDelete: Cascade)
  type       ConsentType
  version    String
  acceptedAt DateTime    @default(now())
  @@index([userId])
}

model LoginCode {
  id        String    @id @default(uuid())
  email     String
  codeHash  String
  attempts  Int       @default(0)
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime  @default(now())
  @@index([email])
}

model Session {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  @@index([userId])
}

model Obligation {
  id           String         @id @default(uuid())
  userId       String
  user         User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  kind         ObligationKind
  name         String
  amountAgorot Int
  dueDate      DateTime       @db.Date
  repeat       Repeat         @default(none)
  paidAt       DateTime?
  previousId   String?        @unique
  previous     Obligation?    @relation("Series", fields: [previousId], references: [id], onDelete: SetNull)
  next         Obligation?    @relation("Series")
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
  @@index([userId, dueDate])
}

model Transaction {
  id           String          @id @default(uuid())
  userId       String
  user         User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  type         TransactionType
  name         String
  amountAgorot Int
  date         DateTime        @db.Date
  category     Category        @default(other)
  createdAt    DateTime        @default(now())
  updatedAt    DateTime        @updatedAt
  @@index([userId, date])
}
```

## Notes
- **Primary metric (D31):** "missed" = an `Obligation` of kind `bill` with `dueDate` in the past and `paidAt` null. Computed from these rows; no event table in 1.0.
- `previousId @unique` makes "a paid bill creates exactly one next bill" a database rule, not just code.
- `onDelete: Cascade` on every user relation makes account deletion (task 9) remove all rows.
- Category labels are translation keys (`category.groceries`), not stored text.
- Subscriptions in 1.0 are entered as repeating bills; a dedicated subscriptions screen is 1.1.

## Added 2 Dec 2026 (D42)
Migrations `20261202000000_subscription_kind` and `20261202000100_installments_budgets_goals`. The live schema is `apps/api/prisma/schema.prisma`.

- `Obligation.kind` gains `subscription` (a monthly or yearly repeating bill that can be cancelled and restored).
- `Obligation.cancelledAt`: set when a subscription is marked cancelled. A cancelled subscription creates no next payment.
- `Obligation.installmentNumber` and `installmentTotal`: an installment plan ("payment 2 of 4"), only for `i_owe` and `owed_to_me`, always monthly. Marking one paid creates the next until the last. A check constraint keeps both set or both empty, 2 to 120 payments.
- `Budget`: one monthly limit per user and category (`@@unique([userId, category])`), `limitAgorot > 0`.
- `SavingsGoal`: `name`, `targetAgorot > 0`, `savedAgorot >= 0`, optional `targetDate`.
- Both new tables cascade-delete with the user (delete account).

## Added 27 Dec 2026: the paid plan
Migration `20261227000000_membership`. Both tables stay empty while sales are closed. The paid plan is called **Membership**: "subscription" is already a bill the person tracks, and "plan" is the budget screen.

- `Membership`: one row per standing order at a payment provider (`@@unique([provider, providerRef])`). `userId` is not unique: a person can have an ended membership and a new one. `priceAgorot` is what this person pays and stays when the list price changes. `provider` is plain text; only providers registered in code count.
- `PaymentEvent`: one row per event from the provider (`@@unique([provider, providerEventId])`), so a repeated notice changes nothing. `amountAgorot` is required for `payment` and `refund`.
- Checks in SQL: prices and amounts positive; `provider`, `providerRef` and `providerEventId` not empty.
- No name, phone, email, card digits or raw notice is stored.
- Both tables cascade-delete with the user. Account deletion stops the charges at the provider first.
