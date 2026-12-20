'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DemoRequestDialog } from './demo-request-form';

type DemoModalContextValue = { openDemo: () => void; closeDemo: () => void };

const DemoModalContext = createContext<DemoModalContextValue>({ openDemo: () => {}, closeDemo: () => {} });

export function useDemoModal() {
  return useContext(DemoModalContext);
}

export function DemoModalProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openDemo = useCallback(() => setOpen(true), []);
  const closeDemo = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open]);

  // Allow any element with data-open-demo to trigger the modal (for server-rendered CTAs).
  useEffect(() => {
    function handler(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      const trigger = target?.closest?.('[data-open-demo]');
      if (trigger) {
        e.preventDefault();
        setOpen(true);
      }
    }
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  return (
    <DemoModalContext.Provider value={{ openDemo, closeDemo }}>
      {children}
      <DemoRequestDialog open={open} onClose={closeDemo} />
    </DemoModalContext.Provider>
  );
}

export function DemoTriggerButton({ children, className, variant = 'primary' }: { children: React.ReactNode; className?: string; variant?: 'primary' | 'secondary' }) {
  const { openDemo } = useDemoModal();
  const base = 'inline-flex min-h-[52px] items-center justify-center rounded-full px-7 text-[16px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2';
  const styles = variant === 'primary'
    ? 'bg-[rgb(var(--tf-primary))] text-[#1C1714] hover:bg-[rgb(var(--tf-primary-dark))] shadow-[0_10px_24px_rgba(0,0,0,0.25)] landing-cta-shimmer'
    : 'border border-[var(--tf-line)] bg-transparent text-[var(--tf-primary)] hover:bg-[var(--tf-accent)]/50 hover:text-[var(--tf-primary-text)]';
  return (
    <button type="button" onClick={openDemo} className={`${base} ${styles} ${className ?? ''}`}>
      {children}
    </button>
  );
}

