'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BellOff, BellRing, CheckCircle2, Clock3, LayoutGrid, Loader2, LogOut, Utensils } from 'lucide-react';
import { NotificationBell } from '@/components/admin/notification-bell';
import { Logo } from '@/components/brand/logo';
import { useTableFlow } from '@/components/providers/snapshot-provider';
import { useToast } from '@/components/providers/toast-provider';
import type { Order, OrderStatus } from '@/lib/domain/types';
import { cn, elapsedMinutes, formatTime } from '@/lib/utils';

const LANES = [
  {
    status: 'new',
    title: 'New',
    hint: 'Start when you begin cooking',
    accent: 'bg-kitchen-new',
    pill: 'border-kitchen-new/40 bg-kitchen-new/15 text-kitchen-new',
  },
  {
    status: 'preparing',
    title: 'Preparing',
    hint: 'Tap ready when the dish is done',
    accent: 'bg-kitchen-preparing',
    pill: 'border-kitchen-preparing/40 bg-kitchen-preparing/15 text-kitchen-preparing',
  },
  {
    status: 'ready',
    title: 'Ready',
    hint: 'Guest and floor team notified',
    accent: 'bg-kitchen-ready',
    pill: 'border-kitchen-ready/40 bg-kitchen-ready/15 text-kitchen-ready',
  },
] as const satisfies ReadonlyArray<{
  status: OrderStatus;
  title: string;
  hint: string;
  accent: string;
  pill: string;
}>;

function isActive(status: OrderStatus) {
  return status === 'new' || status === 'preparing' || status === 'ready';
}

export default function KitchenPage() {
  const router = useRouter();
  const { snapshot, mutate, setRole, role, signOut } = useTableFlow();
  const { pushToast } = useToast();
  const [sound, setSound] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const previousNewCount = useRef<number | null>(null);
  const soundInitRef = useRef(false);

  useEffect(() => setRole('kitchen'), [setRole]);

  useEffect(() => {
    if (!snapshot || soundInitRef.current) return;
    soundInitRef.current = true;
    setSound(snapshot.restaurant.settings.soundAlertsDefault);
  }, [snapshot]);

  // Oldest tickets first: the cook always works the queue from the top.
  const orders = useMemo(() => {
    if (!snapshot) return [];
    return [...snapshot.orders].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }, [snapshot]);

  const activeOrders = orders.filter((order) => isActive(order.status));
  const newCount = activeOrders.filter((order) => order.status === 'new').length;
  const preparingCount = activeOrders.filter((order) => order.status === 'preparing').length;
  const readyCount = activeOrders.filter((order) => order.status === 'ready').length;
  const overdueCount = activeOrders.filter(
    (order) => order.status !== 'ready' && elapsedMinutes(order.createdAt) > order.estimatedMinutes,
  ).length;
  const oldestActiveMinutes = activeOrders
    .filter((order) => order.status !== 'ready')
    .reduce((oldest, order) => Math.max(oldest, elapsedMinutes(order.createdAt)), 0);

  useEffect(() => {
    if (!sound || previousNewCount.current === null) {
      previousNewCount.current = newCount;
      return;
    }
    if (newCount > previousNewCount.current && typeof window !== 'undefined') {
      try {
        const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const context = new AudioCtx();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = 740;
        gain.gain.value = 0.05;
        oscillator.connect(gain).connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.18);
      } catch {
        // Sound is a best-effort enhancement.
      }
    }
    previousNewCount.current = newCount;
  }, [newCount, sound]);

  async function transition(order: Order, action: 'start_preparation' | 'mark_ready') {
    setBusyId(order.id);
    const result = await mutate({ type: 'TRANSITION_ORDER', role, orderId: order.id, action });
    setBusyId(null);
    if (result.ok) {
      pushToast({
        tone: 'success',
        title: action === 'start_preparation' ? `Preparing order #${order.orderNumber}` : `Order #${order.orderNumber} ready`,
        description: action === 'mark_ready' ? 'Customer and floor team have been notified.' : undefined,
      });
    } else {
      pushToast({ tone: 'error', title: 'Update failed', description: result.error ?? 'Could not update order.' });
    }
  }

  if (!snapshot) {
    return (
      <main className="min-h-screen bg-kitchen-bg p-6 md:p-8">
        <div className="mx-auto max-w-[1500px] space-y-5">
          <div className="h-14 animate-pulse-soft rounded-xl bg-white/5" />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 animate-pulse-soft rounded-card border border-white/10 bg-kitchen-card" />
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-kitchen-bg text-kitchen-text">
      <header className="border-b border-white/10 bg-[#121614]">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-8">
          <div className="flex items-center gap-3">
            <Logo variant="mark" theme="dark" size={40} />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold tracking-tight sm:text-xl">Kitchen Display</h1>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-kitchen-secondary">
                  Live
                </span>
              </div>
              <p className="text-xs text-kitchen-secondary sm:text-sm">
                {snapshot.restaurant.name} · <span className="tabular-nums">{activeOrders.length}</span> active tickets
                {oldestActiveMinutes > 0 ? <span className="ml-2">· oldest <span className="tabular-nums">{oldestActiveMinutes}</span> min</span> : ''}
                {overdueCount > 0 ? <span className="ml-2 font-semibold text-kitchen-new">· {overdueCount} overdue</span> : ''}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <NotificationBell role="kitchen" tone="dark" />
            <button
              type="button"
              onClick={() => setSound((value) => !value)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-kitchen-secondary transition-colors hover:text-kitchen-text sm:min-h-11 sm:text-sm"
            >
              {sound ? <BellRing size={15} /> : <BellOff size={15} />} Sound {sound ? 'on' : 'off'}
            </button>
            {(role === 'owner' || role === 'manager') && (
              <Link href="/admin" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-kitchen-secondary transition-colors hover:text-kitchen-text sm:min-h-11 sm:text-sm">
                <LayoutGrid size={14} /> <span className="hidden sm:inline">Admin</span>
              </Link>
            )}
            <Link href="/" className="inline-flex min-h-10 items-center rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-kitchen-secondary transition-colors hover:text-kitchen-text sm:min-h-11 sm:text-sm">
              Home
            </Link>
            <button
              type="button"
              onClick={() => void signOut().then(() => { router.replace('/login'); router.refresh(); })}
              aria-label="Sign out"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-kitchen-secondary transition-colors hover:text-kitchen-text sm:min-h-11 sm:text-sm"
            >
              <LogOut size={14} /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8">
        {snapshot.restaurant.settings.operations.orderingPaused && (
          <div className="mb-4 rounded-card border border-kitchen-new/40 bg-kitchen-new/15 px-4 py-3 text-sm text-kitchen-new">
            New customer ordering is currently paused from Admin. Finish active tickets in the queue below.
          </div>
        )}

        {activeOrders.length === 0 ? (
          <div className="mt-10 rounded-card border border-dashed border-white/15 bg-kitchen-card/50 p-10 text-center">
            <Utensils className="mx-auto text-kitchen-secondary" size={28} />
            <h2 className="mt-3 text-lg font-semibold">Kitchen is clear</h2>
            <p className="mt-1 text-sm text-kitchen-secondary">New orders will appear automatically. No buttons to switch.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {LANES.map((lane) => {
              const laneOrders = activeOrders.filter((order) => order.status === lane.status);
              const laneCount = lane.status === 'new' ? newCount : lane.status === 'preparing' ? preparingCount : readyCount;
              return (
                <section
                  key={lane.status}
                  data-kitchen-lane={lane.status}
                  aria-label={`${lane.title} orders`}
                  className="flex min-h-[420px] flex-col overflow-hidden rounded-card border border-white/10 bg-kitchen-card/40"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                    <div>
                      <h2 className="flex items-center gap-2 text-base font-semibold">
                        <span className={cn('h-2.5 w-2.5 rounded-full', lane.accent)} />
                        {lane.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-kitchen-secondary">{lane.hint}</p>
                    </div>
                    <span className={cn('min-w-[2.25rem] rounded-lg border px-2 py-1 text-center text-sm font-bold tabular-nums', lane.pill)}>
                      {laneCount}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-3">
                    {laneOrders.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-kitchen-secondary">
                        No {lane.title.toLowerCase()} tickets
                      </div>
                    ) : (
                      laneOrders.map((order) => {
                        const table = order.tableId ? snapshot.tables.find((entry) => entry.id === order.tableId) : null;
                        const channelLabel = table
                          ? `Table ${table.label}`
                          : order.fulfilmentMode === 'pickup'
                            ? `Pickup ${order.pickupCode || `#${order.orderNumber}`}${order.customerName ? ` · ${order.customerName}` : ''}`
                            : `Counter ${order.pickupCode || `#${order.orderNumber}`}${order.customerName ? ` · ${order.customerName}` : ''}`;
                        const timerFrom = order.status === 'ready'
                          ? order.readyAt ?? order.createdAt
                          : order.startedPreparingAt ?? order.createdAt;
                        const isOverdue = order.status !== 'ready' && elapsedMinutes(order.createdAt) > order.estimatedMinutes;
                        return (
                          <article
                            key={order.id}
                            data-order-number={order.orderNumber}
                            data-order-status={order.status}
                            className={cn(
                              'rounded-card border bg-kitchen-card p-4',
                              isOverdue || order.delayed ? 'border-kitchen-new/55' : 'border-white/10',
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xl font-bold tabular-nums tracking-tight">#{order.orderNumber}</span>
                                  {order.isComplimentary && (
                                    <span className="rounded-md bg-kitchen-new/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-kitchen-new">
                                      Reward
                                    </span>
                                  )}
                                  {order.isPreorder && (
                                    <span className="rounded-md bg-kitchen-preparing/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-kitchen-preparing">
                                      Preorder
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 truncate text-sm font-medium">{channelLabel}</p>
                              </div>
                              <span className={cn('shrink-0 rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wide', lane.pill)}>
                                {lane.title}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-kitchen-secondary">
                              <span className="flex items-center gap-1.5">
                                <Clock3 size={14} />
                                {elapsedMinutes(timerFrom)} min {order.status === 'ready' ? 'ready' : order.startedPreparingAt ? 'in prep' : 'waiting'}
                              </span>
                              <span>{formatTime(order.createdAt)}</span>
                            </div>

                            {order.pickupAt && (
                              <div className="mt-2 text-xs font-semibold text-kitchen-preparing">
                                Pickup target: {new Date(order.pickupAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                              </div>
                            )}
                            {(isOverdue || order.delayed) && (
                              <div className="mt-2 rounded-md bg-kitchen-new/15 px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-kitchen-new">
                                {order.delayed ? 'Flagged by admin' : 'Overdue'}
                              </div>
                            )}

                            <div className="mt-3 divide-y divide-white/10 border-y border-white/10">
                              {order.items.map((item) => (
                                <div key={item.id} className="py-2.5">
                                  <div className="text-base font-semibold leading-snug">{item.quantity} × {item.name}</div>
                                  {item.options.length > 0 && (
                                    <div className="mt-0.5 text-xs font-medium text-kitchen-ready">
                                      {item.options.map((option) => option.optionName).join(' · ')}
                                    </div>
                                  )}
                                  {item.notes && (
                                    <div className="mt-1 rounded-md bg-kitchen-error/15 px-2 py-1 text-sm font-medium text-kitchen-error">
                                      Note: {item.notes}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>

                            {order.notes && (
                              <div className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-sm">
                                <span className="font-semibold text-kitchen-preparing">Order note:</span> {order.notes}
                              </div>
                            )}

                            <div className="mt-4">
                              {order.status === 'new' && (
                                <button
                                  onClick={() => void transition(order, 'start_preparation')}
                                  disabled={busyId === order.id}
                                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-kitchen-new font-bold text-[#1a150b] transition-opacity hover:opacity-95 disabled:opacity-50"
                                >
                                  {busyId === order.id && <Loader2 size={16} className="animate-spin" />}
                                  {busyId === order.id ? 'Starting…' : 'Start preparation'}
                                </button>
                              )}
                              {order.status === 'preparing' && (
                                <button
                                  onClick={() => void transition(order, 'mark_ready')}
                                  disabled={busyId === order.id}
                                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-kitchen-ready font-bold text-[#0e1d16] transition-opacity hover:opacity-95 disabled:opacity-50"
                                >
                                  {busyId === order.id && <Loader2 size={16} className="animate-spin" />}
                                  {busyId === order.id ? 'Updating…' : 'Mark ready'}
                                </button>
                              )}
                              {order.status === 'ready' && (
                                <div className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-kitchen-ready/40 bg-kitchen-ready/10 font-bold text-kitchen-ready">
                                  <CheckCircle2 size={18} /> Ready for service
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
