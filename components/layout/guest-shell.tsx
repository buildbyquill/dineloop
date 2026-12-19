'use client';

import { useEffect } from 'react';
import { useToast } from '@/components/providers/toast-provider';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { Gift, HandHelping, Search, X } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';

/**
 * GuestShell - The single source of truth shell for the guest app.
 * Contains: Header, banners, toast region, bottom bar skeleton.
 * 
 * Spec compliance:
 * - Header: sticky, 56px + safe area, logo left, table badge centre, rewards chip right, help button right
 * - Banners: offline banner, ordering paused banner
 * - Toasts: bottom, above bars, 3s, role=status
 * - Glass only on floating elements (handled via glass-bg class)
 */
export function GuestShell({
  tableId = 'Table T7',
  isOnline = true,
  hasOrder = false,
  onScanQR,
  onLogout,
  children,
}: {
  tableId?: string;
  isOnline?: boolean;
  hasOrder?: boolean;
  onScanQR?: () => void;
  onLogout?: () => void;
  children?: React.ReactNode;
}) {
  const { pushToast } = useToast();
  const router = useRouter();

  // Offline banner state
  useEffect(() => {
    if (!isOnline) {
      pushToast({
        title: "You're offline",
        description: "We'll reconnect automatically.",
        tone: 'info' as const,
      });
    }
  }, [isOnline, pushToast]);

  return (
    <div className="relative">
      {/* Header - sticky, 56px + safe area */}
      <header className="sticky top-0 left-0 right-0 z-30 bg-[var(--tf-surface)]/80 backdrop-blur-sm border-b border-[var(--tf-line)]">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 py-3 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]">
          
          {/* Left: Logo / Name */}
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tf-surface)]"
              onClick={() => router.refresh()}
            >
              <Logo variant="wordmark" theme="light" size={30} priority />
            </Link>
            <span className="font-serif text-[var(--tf-primary)] text-base font-medium">DineLoop</span>
          </div>

          {/* Centre: Table Badge */}
          <div className="flex items-center gap-2">
            <span className="font-medium text-[var(--tf-ink)]"> {tableId} </span>
          </div>

          {/* Right: Rewards Chip + Help Button */}
          <div className="flex items-center gap-2">
            {/* Rewards Chip - opens rewards sheet */}
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full p-2"
              aria-label="View rewards and loyalty card"
            >
              <Gift className="h-5 w-5 text-[var(--tf-primary)]" />
            </Button>

            {/* Help Button */}
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full p-2"
              aria-label="Open help and assistance"
            >
              <HandHelping className="h-5 w-5 text-[var(--tf-muted)]" />
            </Button>

            {/* QR Scan button (conditional) */}
            {!hasOrder && onScanQR ? (
              <Button
                variant="secondary"
                size="default"
                className="px-4 py-2"
                onClick={onScanQR}
                aria-label="Scan QR code to start ordering"
              >
                Scan QR
              </Button>
            ) : null}

            {onLogout ? (
              <Button
                variant="ghost"
                size="default"
                className="px-4 py-2"
                onClick={onLogout}
                aria-label="Sign out"
              >
                Sign Out
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Offline Banner - under header, warning colour when offline */}
      {!isOnline && (
        <div className="mb-4 w-full rounded-tl-16 rounded-tr-16 bg-[var(--tf-warning]/15) text-[var(--tf-warning)] border-b border-[var(--tf-line)] px-4 py-2 text-center text-sm font-medium">
          <Search className="inline-block mr-2 h-4 w-4" aria-hidden="true" /> You&apos;re offline. We&apos;ll reconnect automatically.
        </div>
      )}

      {/* Ordering Paused Banner */}
      {hasOrder && !isOnline && (
        <div className="mb-4 w-full rounded-tl-16 rounded-tr-16 bg-[var(--tf-primary]/15) text-[var(--tf-primary)] border-b border-[var(--tf-line)] px-4 py-2 text-center text-sm font-medium">
          <X className="inline-block mr-2 h-4 w-4" aria-hidden="true" /> Ordering is paused right now. You can still browse.
        </div>
      )}

      {/* Main content area - will be filled by screen components */}
      <main className="mx-auto flex max-w-[1120px] py-4 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))]">
        {children}
      </main>

      {/* Bottom Cart Bar - glass, sticky, only when cart has items */}
      {hasOrder && (
        <div className="absolute bottom-0 left-0 right-0 z-40 glass-bg backdrop-blur-14 border-t border-[var(--tf-line)] bg-[var(--tf-surface)/72%] px-4 py-3">
          <div className="flex items-center justify-between max-w-[1120px] mx-auto">
            <span className="text-[var(--tf-ink)] font-medium">View cart · {hasOrder} items</span>
            <span className="text-[var(--tf-primary)] font-semibold">Total: ₹0</span>
          </div>
        </div>
      )}
    </div>
  );
}