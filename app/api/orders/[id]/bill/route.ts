import { NextResponse } from 'next/server';
import { getAdapter } from '@/lib/data';
import { getStaffSession } from '@/lib/auth';
import { deriveGuestPaymentState } from '@/lib/domain/payment-status';
import { orderBill, sessionBill } from '@/lib/domain/rules';
import { errorResponse } from '@/lib/server/respond';
import { assertGuestPaymentTargetScope, assertTableQrScope, customerScopeFromRequest } from '@/lib/server/scope';

export const dynamic = 'force-dynamic';

/**
 * Server-calculated order bill for standalone counter / pickup / preorder
 * orders (or delegates cleanly to sessionBill if the order belongs to a table
 * session).
 */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const adapter = await getAdapter();
    const snapshot = await adapter.getSnapshot();
    const staff = await getStaffSession(request);
    const order = snapshot.orders.find((entry) => entry.id === id);
    if (!order) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Order not found.' } },
        { status: 404 },
      );
    }
    if (!staff) {
      if (order.tableId) assertTableQrScope(request, snapshot, order.tableId);
      assertGuestPaymentTargetScope(
        order.sessionId ? { sessionId: order.sessionId } : { orderId: order.id },
        snapshot,
        customerScopeFromRequest(request).guestToken,
      );
    }

    const bill = order.sessionId ? sessionBill(snapshot, order.sessionId) : orderBill(snapshot, order.id);
    const session = order.sessionId
      ? snapshot.sessions.find((entry) => entry.id === order.sessionId)
      : null;
    const intents = snapshot.paymentIntents
      .filter((intent) =>
        order.sessionId ? intent.sessionId === order.sessionId : intent.orderIds.includes(order.id),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const payment = deriveGuestPaymentState({
      amountPaise: bill.amountPaise,
      orders: bill.orders,
      latestIntent: intents[0] ?? null,
    });

    return NextResponse.json(
      {
        ...bill,
        status: session?.status ?? (order.status === 'closed' || order.status === 'cancelled' ? 'closed' : 'open'),
        tableId: order.tableId,
        fulfilmentMode: order.fulfilmentMode ?? 'table',
        latestIntent: intents[0] ?? null,
        payment,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
