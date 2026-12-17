import type { PaymentIntentStatus, PaymentStatus } from './types';

/**
 * Server-owned payment state for the guest bill.
 *
 * The browser may render this state, but the bill endpoints calculate it from
 * the persisted snapshot. This prevents a stale screen from offering a second
 * payment while an intent is already reserved or awaiting a webhook.
 */
export interface GuestPaymentState {
  status: PaymentStatus;
  message: string;
  /** Safe to create a new checkout attempt (or retry a failed one). */
  canPay: boolean;
  /** A submitted payment is still being confirmed; never offer another charge. */
  awaitingConfirmation: boolean;
  cashPending: boolean;
  allPaid: boolean;
  /** An unsubmitted checkout the guest can resume instead of starting a new one. */
  openIntentId: string | null;
}

type BillOrderLike = { paymentStatus: PaymentStatus };
type IntentLike = {
  id: string;
  status: PaymentIntentStatus;
  amountPaise: number;
};

export function deriveGuestPaymentState({
  amountPaise,
  orders,
  latestIntent,
}: {
  amountPaise: number;
  orders: BillOrderLike[];
  latestIntent?: IntentLike | null;
}): GuestPaymentState {
  const active = orders ?? [];
  const intent = latestIntent ?? null;
  const allPaid = amountPaise === 0 && active.length > 0 && active.every((order) => order.paymentStatus === 'paid');
  const cashPending = active.some((order) => order.paymentStatus === 'cash_pending');
  const awaitingConfirmation =
    intent?.status === 'pending' ||
    (intent?.status === 'succeeded' && amountPaise > 0);
  const openIntentId = intent?.status === 'created' ? intent.id : null;
  const failed =
    intent?.status === 'failed' ||
    intent?.status === 'cancelled' ||
    (active.length > 0 && active.every((order) => order.paymentStatus === 'failed'));

  if (allPaid) {
    return {
      status: 'paid',
      message: 'Payment confirmed. Your receipt is ready.',
      canPay: false,
      awaitingConfirmation: false,
      cashPending: false,
      allPaid: true,
      openIntentId: null,
    };
  }
  if (cashPending) {
    return {
      status: 'cash_pending',
      message: 'Cash was handed to staff. The bill stays open until they confirm receipt.',
      canPay: false,
      awaitingConfirmation: false,
      cashPending: true,
      allPaid: false,
      openIntentId: null,
    };
  }
  if (awaitingConfirmation) {
    return {
      status: 'pending',
      message: 'Payment submitted. Checking confirmation — please do not pay again yet.',
      canPay: false,
      awaitingConfirmation: true,
      cashPending: false,
      allPaid: false,
      openIntentId: null,
    };
  }
  if (openIntentId) {
    return {
      status: 'unpaid',
      message: 'A checkout was started but not submitted. Resume it or cancel to change the tip.',
      canPay: false,
      awaitingConfirmation: false,
      cashPending: false,
      allPaid: false,
      openIntentId,
    };
  }
  return {
    status: failed ? 'failed' : 'unpaid',
    message: failed
      ? 'The previous attempt did not complete. You can safely retry.'
      : 'Ready to pay. Amounts are calculated on the server.',
    canPay: true,
    awaitingConfirmation: false,
    cashPending: false,
    allPaid: false,
    openIntentId: null,
  };
}
