import { NextResponse } from 'next/server';
import { getAdapter } from '@/lib/data';
import { getStaffSession } from '@/lib/auth';
import { isPaymentSimulatorAllowed } from '@/lib/auth/demo-mode';
import { DomainError, payableOrderForDirectBill, payableSessionOrders } from '@/lib/domain/rules';
import type { Mutation } from '@/lib/domain/reducer';
import type { PaymentIntent, Snapshot } from '@/lib/domain/types';
import { getGateway } from '@/lib/payments/gateway';
import { errorResponse } from '@/lib/server/respond';
import { assertGuestPaymentTargetScope, customerScopeFromRequest } from '@/lib/server/scope';

export const dynamic = 'force-dynamic';

/** Reuses one response shape for a new intent and an idempotent replay. */
function paymentResponse(snapshot: Snapshot, intent: PaymentIntent, replay = false) {
  const orders = snapshot.orders.filter((order) => intent.orderIds.includes(order.id));
  const table = orders[0]?.tableId
    ? snapshot.tables.find((entry) => entry.id === orders[0]?.tableId)
    : null;
  const label = table
    ? `Table ${table.label}`
    : orders[0]?.fulfilmentMode === 'pickup'
      ? `Pickup ${orders[0]?.pickupCode ?? `#${orders[0]?.orderNumber}`}`
      : `Counter ${orders[0]?.pickupCode ?? `#${orders[0]?.orderNumber ?? ''}`}`;

  return {
    intent,
    intentId: intent.id,
    amountPaise: intent.amountPaise,
    outstandingPaise: intent.amountPaise,
    orderNumbers: orders.map((order) => order.orderNumber),
    gateway: intent.gateway,
    simulator: intent.gateway === 'local_simulator',
    replay,
    checkout: {
      orderId: intent.gatewayOrderId,
      keyId: intent.checkoutKeyId ?? '',
      amountPaise: intent.amountPaise,
      currency: 'INR',
      name: snapshot.restaurant.name,
      description: `${label} · ${orders.map((order) => `#${order.orderNumber}`).join(', ')}`,
      image: snapshot.restaurant.logoUrl || undefined,
      theme: { color: snapshot.restaurant.theme.primary },
    },
  };
}

/**
 * Creates a sandbox gateway order server-side. Supports both open table
 * sessions (`sessionId`) and standalone counter/pickup orders (`orderId`).
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      sessionId?: string | null;
      orderId?: string | null;
      tipPaise?: number;
      requestId?: string;
    } | null;
    const rawSessionId = typeof body?.sessionId === 'string' && body.sessionId.trim() ? body.sessionId.trim() : null;
    const rawOrderId = typeof body?.orderId === 'string' && body.orderId.trim() ? body.orderId.trim() : null;
    const idempotencyKey =
      typeof body?.requestId === 'string' && /^[A-Za-z0-9_-]{8,120}$/.test(body.requestId.trim())
        ? body.requestId.trim()
        : '';
    if (!rawSessionId && !rawOrderId) {
      throw new DomainError('VALIDATION_ERROR', 'A table session or order is required.');
    }
    const tipInput = body?.tipPaise ?? 0;
    if (!Number.isInteger(tipInput) || tipInput < 0 || tipInput > 100_000) {
      throw new DomainError('VALIDATION_ERROR', 'Tip must be a non-negative amount under ₹1,000.');
    }

    const adapter = await getAdapter();
    const snapshot = await adapter.getSnapshot();
    const staff = await getStaffSession(request);
    if (!staff) {
      assertGuestPaymentTargetScope(
        { sessionId: rawSessionId, orderId: rawOrderId },
        snapshot,
        customerScopeFromRequest(request).guestToken,
      );
    }

    const settings = snapshot.restaurant.settings;
    if (settings.payments.provider === 'none') {
      throw new DomainError('CONFLICT', 'Payments are not configured for this restaurant.', 409);
    }
    if (
      settings.payments.provider === 'local_simulator' &&
      !isPaymentSimulatorAllowed(process.env, adapter.name)
    ) {
      throw new DomainError('NOT_FOUND', 'Payment simulator is disabled.', 404);
    }
    if (settings.payments.mode !== 'sandbox') {
      throw new DomainError('CONFLICT', 'Only sandbox payments are supported in this build.', 409);
    }

    let resolvedSessionId: string | null = rawSessionId;
    let resolvedOrderId: string | null = rawOrderId;
    let payable = [];

    if (rawSessionId) {
      const session = snapshot.sessions.find((entry) => entry.id === rawSessionId && entry.status === 'open');
      if (!session) throw new DomainError('NOT_FOUND', 'Open table session not found.', 404);
      resolvedOrderId = null;
      payable = payableSessionOrders(snapshot, session.id);
    } else {
      const targetOrder = snapshot.orders.find((entry) => entry.id === rawOrderId);
      if (!targetOrder) throw new DomainError('NOT_FOUND', 'Order not found.', 404);
      if (targetOrder.sessionId) {
        const session = snapshot.sessions.find((entry) => entry.id === targetOrder.sessionId && entry.status === 'open');
        if (!session) throw new DomainError('NOT_FOUND', 'Open table session not found.', 404);
        resolvedSessionId = session.id;
        resolvedOrderId = null;
        payable = payableSessionOrders(snapshot, session.id);
      } else {
        resolvedSessionId = null;
        resolvedOrderId = targetOrder.id;
        payable = payableOrderForDirectBill(snapshot, targetOrder.id);
      }
    }

    // Replay before touching the gateway: a retried request must not create a
    // second Razorpay order or reserve the same bill twice.
    if (idempotencyKey) {
      // Match by key + target only. Recomputing the amount from the current
      // outstanding orders would stop replaying once the intent is settled.
      const existing = snapshot.paymentIntents.find((intent) =>
        intent.idempotencyKey === idempotencyKey &&
        ['created', 'pending', 'succeeded'].includes(intent.status) &&
        (resolvedSessionId
          ? intent.sessionId === resolvedSessionId
          : intent.orderIds.includes(resolvedOrderId ?? '')),
      );
      if (existing) {
        return NextResponse.json(paymentResponse(snapshot, existing, true), {
          headers: { 'Cache-Control': 'no-store' },
        });
      }
    }

    if (payable.length === 0) {
      throw new DomainError('CONFLICT', 'This bill is settled or already has a payment in progress.', 409);
    }
    const tipPaise = settings.tippingEnabled ? tipInput : 0;
    const amountPaise = payable.reduce((sum, order) => sum + order.totalPaise, 0) + tipPaise;
    if (amountPaise < 100) throw new DomainError('VALIDATION_ERROR', 'The bill must be at least ₹1.');

    const gateway = getGateway(settings.payments.provider);
    const receipt = `tf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`.slice(0, 40);
    const created = await gateway.createOrder({
      amountPaise,
      receipt,
      notes: {
        restaurant_id: snapshot.restaurant.id,
        session_id: resolvedSessionId ?? '',
        order_id: resolvedOrderId ?? payable[0].id,
        source: 'tableflow_sandbox',
      },
    });

    const mutation: Mutation = {
      type: 'CREATE_PAYMENT_INTENT',
      role: 'customer',
      sessionId: resolvedSessionId,
      orderId: resolvedOrderId,
      tipPaise,
      gateway: gateway.kind,
      gatewayOrderId: created.id,
      expectedAmountPaise: amountPaise,
      checkoutKeyId: created.keyId,
      idempotencyKey,
    };
    const updated = await adapter.apply(mutation);
    // A concurrent retry can win the replay guard before this request commits;
    // resolve by key first so neither caller reports a false gateway error.
    const intent =
      (idempotencyKey
        ? updated.paymentIntents.find(
            (entry) =>
              entry.idempotencyKey === idempotencyKey &&
              ['created', 'pending', 'succeeded'].includes(entry.status) &&
              (resolvedSessionId
                ? entry.sessionId === resolvedSessionId
                : entry.orderIds.includes(resolvedOrderId ?? '')),
          )
        : null) ??
      updated.paymentIntents.find((entry) => entry.gatewayOrderId === created.id && entry.status === 'created');
    if (!intent) throw new DomainError('PAYMENT_GATEWAY_ERROR', 'Payment request could not be saved.', 502);

    return NextResponse.json(paymentResponse(snapshot, intent), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
