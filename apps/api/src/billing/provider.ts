/**
 * What a payment provider must do to be connected. None is registered today.
 *
 * Rules for every provider:
 * - A notice is trusted only if it is signed by the provider, or after our server asked the provider about it.
 *   Never from the message alone, a redirect or the phone.
 * - The person is known only by the user id that our server put into the checkout.
 *   Never by the email or phone in the notice.
 * - An event carries the full state of the standing order at that time, not only "something changed".
 * - A provider without an event number builds one. For a payment: from its payment number and the kind of event.
 *   For an event without a payment (kind `change`) that is not enough: include the provider's time and the
 *   resulting state, or a second change would look like a repeat of the first.
 * - `refunded` only for a refund that ends access. A partial refund must not be translated to it.
 * - Names, phone, email, card digits, card expiry and the raw message are dropped inside `readNotice`.
 *   They are never stored, logged or put in an error.
 * - Money is whole agorot in ILS. Another currency is refused. Before sales open it must be settled how store
 *   purchases in other currencies are handled.
 */
export interface BillingEvent {
  eventId: string;
  /** The provider's time. */
  occurredAt: Date;
  userId: string;
  /** The provider's number for the standing order. */
  providerRef: string;
  plan: "pro";
  period: "monthly" | "yearly";
  priceAgorot: number;
  currency: "ILS";
  status: "active" | "past_due" | "expired" | "refunded";
  paidUntil: Date;
  cancelAtPeriodEnd: boolean;
  kind: "payment" | "payment_failed" | "refund" | "change";
  amountAgorot: number | null;
}

export interface BillingProvider {
  readonly id: string;
  /**
   * `server`: our server can stop future charges. `store`: only the person can, in the store's account
   * settings, so deleting the account goes ahead without a call.
   */
  readonly renewalStop: "server" | "store";
  /** Proves the notice is real, then returns what the provider says. Throws NoticeRefused if it is not. */
  readNotice(raw: Buffer, headers: Record<string, string | undefined>): Promise<BillingEvent>;
  /** Stops future charges. Resolves only after the provider confirmed, also for an order that already ended. */
  stopRenewal(providerRef: string): Promise<void>;
}

/** The notice is not proven to be from the provider. The message is fixed: it never holds anything from the notice. */
export class NoticeRefused extends Error {
  constructor() {
    super("notice_refused");
    this.name = "NoticeRefused";
  }
}
