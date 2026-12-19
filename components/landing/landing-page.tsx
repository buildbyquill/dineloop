'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  Check,
  ChefHat,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  Menu as MenuIcon,
  QrCode,
  Receipt,
  Smartphone,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { cn } from '@/lib/utils';
import { DemoModalProvider, DemoTriggerButton } from './demo-modal';
import { DemoRequestForm } from './demo-request-form';
import { Reveal } from './reveal';

const navLinks = [
  { label: 'Product', href: '#product' },
  { label: 'Solutions', href: '#solutions' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
];

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const headerOffset = 88;
  const top = el.getBoundingClientRect().top + window.scrollY - headerOffset;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

function NavLink({ href, label, onClick, className }: { href: string; label: string; onClick?: () => void; className?: string }) {
  return (
    <a
      href={href}
      onClick={(e) => {
        if (href.startsWith('#')) {
          e.preventDefault();
          scrollToId(href.slice(1));
          onClick?.();
        }
      }}
      className={cn(
        'inline-flex min-h-[44px] items-center rounded-md px-1 text-[15px] font-medium text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2',
        className,
      )}
    >
      {label}
    </a>
  );
}

function Navigation() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onResize = () => { if (window.innerWidth >= 1024) setOpen(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,border-color] duration-200',
        scrolled || open
          ? 'border-b border-[var(--tf-line)]/80 bg-[rgb(28_23_20_/_0.94)] shadow-[0_1px_2px_rgb(45_25_10_/_0.04)] backdrop-blur-md'
          : 'border-b border-transparent bg-transparent',
      )}
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 py-3 md:px-8 md:py-4">
        <a
          href="#top"
          onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          className="inline-flex min-h-[44px] items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2"
          aria-label="DineLoop home"
        >
          <Logo variant="wordmark" theme="dark" size={34} priority />
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-7 lg:flex">
          {navLinks.map((l) => <NavLink key={l.href} href={l.href} label={l.label} />)}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center rounded-md px-3 text-[15px] font-medium text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2"
          >
            Sign In
          </Link>
          <DemoTriggerButton className="min-h-[44px] px-5 text-[15px]">Book a Demo</DemoTriggerButton>
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--tf-line)] bg-[var(--tf-card)] text-[var(--tf-primary)] lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <MenuIcon size={20} />}
        </button>
      </div>

      {open && (
        <div id="mobile-nav" className="border-t border-[var(--tf-line)] bg-[rgb(28_23_20_/_0.98)] px-5 pb-6 pt-4 backdrop-blur-md lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {navLinks.map((l) => (
              <NavLink key={l.href} href={l.href} label={l.label} onClick={() => setOpen(false)} className="justify-start px-0 text-[16px]" />
            ))}
            <Link href="/login" className="inline-flex min-h-[44px] items-center text-[16px] font-medium text-[var(--tf-muted)] hover:text-[var(--tf-primary)]" onClick={() => setOpen(false)}>
              Sign In
            </Link>
          </nav>
          <div className="mt-4">
            <DemoTriggerButton className="w-full">Book a Demo</DemoTriggerButton>
          </div>
        </div>
      )}
    </header>
  );
}

/* ---------- Hero visual: product mockup built with real UI styles ---------- */
function HeroMockup() {
  const orders = [
    { id: '#1042', table: 'T4', items: '2 items', status: 'Preparing', tone: 'bg-[rgb(192_138_92_/_0.14)] text-[rgb(230_184_138)]' },
    { id: '#1043', table: 'T7', items: '4 items', status: 'New', tone: 'bg-[rgb(105_65_38_/_0.08)] text-[var(--tf-primary)]' },
    { id: '#1041', table: 'T2', items: '1 item', status: 'Ready', tone: 'bg-[rgb(120_160_125_/_0.14)] text-[rgb(170_210_178)]' },
  ];
  const tables = [
    { t: 'T1', s: 'occupied' }, { t: 'T2', s: 'ready' }, { t: 'T3', s: 'available' },
    { t: 'T4', s: 'occupied' }, { t: 'T5', s: 'available' }, { t: 'T6', s: 'billing' },
  ];
  const tableTone: Record<string, string> = {
    available: 'border-[var(--tf-line)] bg-[var(--tf-surface)] text-[var(--tf-muted)]',
    occupied: 'border-[rgb(105_65_38_/_0.25)] bg-[rgb(105_65_38_/_0.07)] text-[var(--tf-primary)]',
    ready: 'border-[rgb(120_160_125_/_0.24)] bg-[rgb(120_160_125_/_0.10)] text-[rgb(170_210_178)]',
    billing: 'border-[rgb(192_138_92_/_0.24)] bg-[rgb(192_138_92_/_0.10)] text-[rgb(230_184_138)]',
  };

  return (
    <div className="relative mx-auto w-full max-w-[680px] landing-float-soft">
      <div className="absolute -inset-4 -z-10 rounded-[36px] bg-[radial-gradient(ellipse_at_top,_rgb(212_165_116_/_0.10),_transparent_70%)] landing-glow-drift" />
      <div className="landing-hero-frame overflow-hidden rounded-[28px] border border-[var(--tf-line)] bg-[var(--tf-card)] shadow-[0_18px_60px_-20px_rgba(0,0,0,0.55),0_2px_10px_rgba(0,0,0,0.25)]">
        {/* Window chrome */}
        <div className="flex items-center justify-between border-b border-[var(--tf-line)] bg-[rgb(42_35_32_/_0.96)] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[rgb(120_100_84)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[rgb(120_100_84)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[rgb(120_100_84)]" />
            <span className="ml-3 text-[12px] font-medium text-[var(--tf-muted)]">DineLoop · Operations</span>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full bg-[rgb(120_160_125_/_0.14)] px-2.5 py-1 text-[10px] font-semibold text-[rgb(170_210_178)] sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-[rgb(120_160_125)] landing-pulse-dot"></span>Live</span>
        </div>

        <div className="grid gap-0 md:grid-cols-[1.1fr_0.9fr]">
          {/* Left: live orders */}
          <div className="border-b border-[var(--tf-line)] p-4 md:border-b-0 md:border-r md:p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--tf-muted)]">Live orders</p>
                <p className="mt-1 font-serif text-[22px] font-medium text-[var(--tf-primary)]">Kitchen queue</p>
              </div>
              <span className="rounded-lg bg-[var(--tf-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--tf-muted)]">3 active</span>
            </div>
            <div className="mt-4 space-y-2.5">
              {orders.map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--tf-line)] bg-[rgb(42_35_32_/_0.75)] px-3 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--tf-accent)]/40 font-serif text-[13px] font-semibold text-[var(--tf-primary)]">{o.table}</span>
                    <div>
                      <p className="text-[13px] font-semibold text-[var(--tf-ink)]">{o.id} <span className="font-normal text-[var(--tf-muted)]">· {o.items}</span></p>
                      <p className="text-[11px] text-[var(--tf-muted)]">Just now</p>
                    </div>
                  </div>
                  <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-semibold', o.tone)}>{o.status}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: stats + tables */}
          <div className="p-4 md:p-5">
            <div className="rounded-xl border border-[var(--tf-line)] bg-[var(--tf-surface)] p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--tf-muted)]">Today&apos;s revenue</p>
              <div className="mt-2 flex items-end justify-between gap-2">
                <p className="font-serif text-[28px] font-medium leading-none text-[var(--tf-primary)]">₹24,850</p>
                <span className="rounded-full bg-[rgb(120_160_125_/_0.14)] px-2 py-1 text-[10px] font-semibold text-[rgb(170_210_178)]">Recorded</span>
              </div>
              <div className="mt-3 flex gap-1 items-end h-[44px]">
                {[35, 55, 40, 70, 60, 85, 75].map((h, i) => (
                  <div key={i} className="flex-1 rounded-full bg-[rgb(105_65_38_/_0.10)]" style={{ height: 44 }}>
                    <div className="landing-bar-grow w-full rounded-full bg-[rgb(212_165_116_/_0.65)]" style={{ height: `${h}%`, animationDelay: `${120 + i * 60}ms` }} />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--tf-muted)]">Tables</p>
                <p className="text-[11px] text-[var(--tf-muted)]">6 active</p>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {tables.map((t) => (
                  <div key={t.t} className={cn('rounded-lg border px-2 py-2.5 text-center', tableTone[t.s])}>
                    <p className="text-[12px] font-semibold">{t.t}</p>
                    <p className="mt-0.5 text-[9px] capitalize opacity-80">{t.s}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* floating badge */}
      <div className="landing-soft-pop absolute -left-2 -bottom-4 hidden rounded-2xl border border-[var(--tf-line)] bg-[var(--tf-card)] px-4 py-3 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.45)] sm:flex sm:items-center sm:gap-3" style={{ animationDelay: '700ms' }}>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[rgb(120_160_125_/_0.14)] text-[rgb(170_210_178)]"><Check size={16} /></span>
        <div>
          <p className="text-[12px] font-semibold text-[var(--tf-ink)]">Order #1041 ready</p>
          <p className="text-[11px] text-[var(--tf-muted)]">Table 2 · Just now</p>
        </div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-[calc(88px+env(safe-area-inset-top))]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,_rgb(28_23_20)_0%,_rgb(36_29_25)_45%,_rgb(28_23_20)_100%)]" />
        <div className="absolute -top-24 right-[-10%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,_rgb(212_165_116_/_0.12)_0%,_transparent_70%)] landing-glow-drift" />
        <div className="absolute bottom-0 left-[-5%] h-[360px] w-[360px] rounded-full bg-[radial-gradient(circle,_rgb(212_165_116_/_0.08)_0%,_transparent_70%)] landing-glow-drift [animation-delay:2s]" />
      </div>

      <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-5 pb-16 pt-10 md:px-8 md:pb-20 md:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-16">
        <Reveal className="max-w-[640px]">
          <p className="landing-rise inline-flex items-center gap-2 rounded-full border border-[var(--tf-line)] bg-[rgb(42_35_32_/_0.9)] px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--tf-primary-text)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--tf-primary)]" />
            Restaurant operations platform
          </p>
          <h1 className="landing-rise landing-delay-1 mt-6 font-serif text-[clamp(2.4rem,7vw,4.5rem)] font-medium leading-[1.04] tracking-[-0.025em] text-[var(--tf-primary)]">
            Your Restaurant.
            <span className="block text-[var(--tf-ink)]">One Smarter System.</span>
          </h1>
          <p className="landing-rise landing-delay-2 mt-6 max-w-[560px] text-[18px] leading-[1.75] text-[var(--tf-muted)] md:text-[20px]">
            From the first customer order to the final bill, DineLoop brings your restaurant operations together in one simple platform.
          </p>
          <div className="landing-rise landing-delay-3 mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
            <DemoTriggerButton>Book a Demo</DemoTriggerButton>
            <a
              href="#product"
              onClick={(e) => { e.preventDefault(); scrollToId('product'); }}
              className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full px-2 text-[16px] font-semibold text-[var(--tf-primary)] transition-all hover:text-[var(--tf-primary-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2"
            >
              Explore the Platform
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
            </a>
          </div>
          <p className="landing-rise landing-delay-4 mt-6 text-[14px] font-medium tracking-[0.01em] text-[var(--tf-muted)]">
            Built for restaurants, cafés and bakeries.
          </p>

          <div className="landing-rise landing-delay-5 mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[var(--tf-line)] pt-6 text-[13px] text-[var(--tf-muted)]">
            {['QR ordering', 'Live kitchen board', 'Tables & billing', 'Owner analytics'].map((item) => (
              <span key={item} className="inline-flex items-center gap-2">
                <Check size={14} className="text-[var(--tf-primary)]" />
                {item}
              </span>
            ))}
          </div>
        </Reveal>

        <Reveal delay={120} className="lg:pl-4">
          <HeroMockup />
        </Reveal>
      </div>
    </section>
  );
}

function TrustStrip() {
  const items = [
    { icon: QrCode, label: 'QR Ordering' },
    { icon: ChefHat, label: 'Kitchen Display' },
    { icon: LayoutDashboard, label: 'Table Management' },
    { icon: Receipt, label: 'Digital Billing' },
    { icon: BarChart3, label: 'Revenue Analytics' },
  ];
  return (
    <section aria-label="Platform capabilities" className="border-y border-[var(--tf-line)] bg-[rgb(42_35_32_/_0.7)]">
      <div className="mx-auto max-w-[1280px] px-5 py-6 md:px-8 md:py-8">
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5 md:justify-between">
          <p className="w-full text-center text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--tf-muted)] md:w-auto md:text-left">
            One platform for
          </p>
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="landing-soft-pop flex items-center gap-2.5 text-[14px] font-medium text-[var(--tf-ink)]" style={{ animationDelay: `${i * 70}ms` }}>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--tf-accent)]/45 text-[var(--tf-primary)]">
                  <Icon size={17} />
                </span>
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ProblemSolution() {
  const problems = [
    { icon: Smartphone, text: 'Orders coming from multiple channels and conversations.' },
    { icon: BellRing, text: 'Kitchen and floor staff losing visibility during busy service.' },
    { icon: UtensilsCrossed, text: 'Manual coordination between tables, staff and requests.' },
    { icon: CreditCard, text: 'Difficulty tracking payments and settling bills cleanly.' },
    { icon: BarChart3, text: 'Limited visibility into daily performance and activity.' },
  ];
  const solutions = [
    'Guests place orders directly from a QR menu.',
    'Kitchen receives live tickets with clear statuses and timers.',
    'Floor staff see tables, requests and order progress in one place.',
    'Billing and payment status stay connected to the table session.',
    'Owners get a daily operational view of revenue and orders.',
  ];

  return (
    <section className="py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <Reveal className="mx-auto max-w-[760px] text-center">
          <p className="inline-flex items-center justify-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--tf-primary-text)]"><span className="h-px w-8 bg-[var(--tf-primary)]/50"></span>The problem<span className="h-px w-8 bg-[var(--tf-primary)]/50"></span></p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,3.5rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--tf-primary)]">
            Restaurant operations shouldn&apos;t feel disconnected.
          </h2>
          <p className="mx-auto mt-5 max-w-[640px] text-[17px] leading-[1.75] text-[var(--tf-muted)]">
            When ordering, kitchen coordination, tables and payments live in separate places, service slows down and teams lose clarity. DineLoop connects the flow in one system.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2 lg:gap-8">
          <Reveal>
            <div className="h-full rounded-[28px] border border-[var(--tf-line)] bg-[rgb(42_35_32_/_0.72)] p-7 md:p-9">
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tf-muted)]">Before</p>
              <h3 className="mt-3 font-serif text-[28px] font-medium text-[var(--tf-ink)]">Disconnected service</h3>
              <ul className="mt-7 space-y-5">
                {problems.map((p) => {
                  const Icon = p.icon;
                  return (
                    <li key={p.text} className="flex gap-4">
                      <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[rgb(120_85_60_/_0.08)] text-[var(--tf-muted)]">
                        <Icon size={18} />
                      </span>
                      <span className="text-[15px] leading-[1.7] text-[var(--tf-muted)]">{p.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div className="h-full rounded-[28px] border border-[var(--tf-line)] bg-[rgb(52_40_34)] p-7 text-[var(--tf-ink)] md:p-9">
              <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tf-primary-text)]">With DineLoop</p>
              <h3 className="mt-3 font-serif text-[28px] font-medium text-[var(--tf-ink)]">One connected flow</h3>
              <ul className="mt-7 space-y-5">
                {solutions.map((s) => (
                  <li key={s} className="flex gap-4">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[rgb(212_165_116_/_0.14)] text-[var(--tf-primary)]">
                      <Check size={18} />
                    </span>
                    <span className="text-[15px] leading-[1.7] text-[var(--tf-muted)]">{s}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-8 border-t border-[var(--tf-line)] pt-6">
                <p className="text-[14px] leading-[1.7] text-[var(--tf-muted)]">
                  Built for everyday service — calm for staff, simple for guests, clear for owners.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ---------- Product showcase visuals ---------- */
function VisualQrOrdering() {
  const items = [
    { name: 'Margherita Pizza', price: '₹420', tag: 'Popular' },
    { name: 'Cappuccino', price: '₹180', tag: 'Beverages' },
    { name: 'Tiramisu', price: '₹320', tag: 'Dessert' },
  ];
  return (
    <div className="rounded-[24px] border border-[var(--tf-line)] bg-[var(--tf-surface)] p-4 shadow-[0_10px_28px_-16px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between border-b border-[var(--tf-line)] pb-3">
        <div>
          <p className="font-serif text-[18px] font-medium text-[var(--tf-primary)]">The Olive Kitchen</p>
          <p className="text-[11px] text-[var(--tf-muted)]">Table 7 · Digital menu</p>
        </div>
        <span className="rounded-full bg-[var(--tf-accent)]/45 px-2.5 py-1 text-[10px] font-semibold text-[var(--tf-primary)]">Menu</span>
      </div>
      <div className="mt-3 flex gap-2 overflow-hidden">
        {['All', 'Pizza', 'Drinks', 'Desserts'].map((c, i) => (
          <span key={c} className={cn('rounded-full px-3 py-1.5 text-[11px] font-medium', i === 0 ? 'bg-[var(--tf-primary)] text-[#1C1714]' : 'bg-[var(--tf-card)] text-[var(--tf-muted)] border border-[var(--tf-line)]')}>{c}</span>
        ))}
      </div>
      <div className="mt-4 space-y-3">
        {items.map((it) => (
          <div key={it.name} className="flex items-center gap-3 rounded-xl border border-[var(--tf-line)] bg-[var(--tf-card)] p-3">
            <div className="h-14 w-14 shrink-0 rounded-lg bg-[linear-gradient(135deg,_rgb(74_58_46),_rgb(52_42_36))]" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[var(--tf-ink)]">{it.name}</p>
              <p className="text-[11px] text-[var(--tf-muted)]">{it.tag}</p>
              <p className="mt-1 text-[13px] font-semibold text-[var(--tf-primary)]">{it.price}</p>
            </div>
            <span className="inline-flex h-8 items-center rounded-full border border-[var(--tf-line)] px-3 text-[11px] font-semibold text-[var(--tf-primary)]">Add</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between rounded-xl bg-[var(--tf-primary)] px-4 py-3 text-[#F5EFE8]">
        <span className="text-[13px] font-medium">2 items · ₹600</span>
        <span className="text-[13px] font-semibold">View cart →</span>
      </div>
    </div>
  );
}

function VisualKitchen() {
  const tickets = [
    { id: '#1043', table: 'T7', time: '2:14', status: 'New', tone: 'border-l-[rgb(105_65_38)]', badge: 'bg-[rgb(105_65_38_/_0.1)] text-[var(--tf-primary)]', items: ['1x Margherita Pizza', '2x Cappuccino', '1x Garlic Bread'] },
    { id: '#1042', table: 'T4', time: '6:40', status: 'Preparing', tone: 'border-l-[rgb(180_120_60)]', badge: 'bg-[rgb(192_138_92_/_0.14)] text-[rgb(230_184_138)]', items: ['1x Pasta Alfredo', '1x Lemonade'] },
    { id: '#1041', table: 'T2', time: '11:05', status: 'Ready', tone: 'border-l-[rgb(90_120_95)]', badge: 'bg-[rgb(120_160_125_/_0.14)] text-[rgb(170_210_178)]', items: ['2x Tiramisu'] },
  ];
  return (
    <div className="rounded-[24px] border border-[rgb(45_25_10_/_0.12)] bg-[#1A1512] p-4 shadow-[0_10px_30px_-14px_rgb(45_25_10_/_0.22)]">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p className="font-serif text-[18px] font-medium text-[#F5EFE8]">Kitchen Display</p>
          <p className="text-[11px] text-[#C9B8A6]/80">Live order tickets</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[rgb(120_160_125)] landing-pulse-dot" />
          <span className="text-[11px] text-[#C9B8A6]/85">Live</span>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {tickets.map((t) => (
          <div key={t.id} className={cn('rounded-xl border border-white/10 border-l-4 bg-[#2E2521] p-3', t.tone)}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[13px] font-semibold text-[#F5EFE8]">{t.id}</p>
                <p className="text-[11px] text-[#C9B8A6]/80">Table {t.table}</p>
              </div>
              <span className="rounded-md bg-white/5 px-2 py-1 font-mono text-[10px] text-[#F5EFE8]">{t.time}</span>
            </div>
            <div className="mt-3 space-y-1.5">
              {t.items.map((it) => <p key={it} className="text-[11px] leading-snug text-[#E8DDD0]/90">{it}</p>)}
            </div>
            <span className={cn('mt-3 inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold', t.badge)}>{t.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VisualTables() {
  const tables = [
    { t: 'T1', status: 'Available', tone: 'bg-[var(--tf-card)] border-[var(--tf-line)] text-[var(--tf-muted)]' },
    { t: 'T2', status: 'Order ready', tone: 'bg-[rgb(120_160_125_/_0.10)] border-[rgb(120_160_125_/_0.24)] text-[rgb(170_210_178)]' },
    { t: 'T3', status: 'Occupied', tone: 'bg-[rgb(105_65_38_/_0.06)] border-[rgb(105_65_38_/_0.2)] text-[var(--tf-primary)]' },
    { t: 'T4', status: 'Preparing', tone: 'bg-[rgb(192_138_92_/_0.10)] border-[rgb(192_138_92_/_0.24)] text-[rgb(230_184_138)]' },
    { t: 'T5', status: 'Available', tone: 'bg-[var(--tf-card)] border-[var(--tf-line)] text-[var(--tf-muted)]' },
    { t: 'T6', status: 'Bill requested', tone: 'bg-[rgb(190_110_95_/_0.10)] border-[rgb(190_110_95_/_0.22)] text-[rgb(235_170_160)]' },
  ];
  return (
    <div className="rounded-[24px] border border-[var(--tf-line)] bg-[var(--tf-card)] p-5 shadow-[0_10px_28px_-16px_rgba(0,0,0,0.45)]">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-serif text-[18px] font-medium text-[var(--tf-primary)]">Floor overview</p>
          <p className="text-[11px] text-[var(--tf-muted)]">Tables and guest requests</p>
        </div>
        <span className="rounded-full bg-[rgb(190_110_95_/_0.12)] px-2.5 py-1 text-[10px] font-semibold text-[rgb(235_170_160)]">1 request</span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {tables.map((t) => (
          <div key={t.t} className={cn('landing-hover-lift rounded-xl border p-3 text-center', t.tone)}>
            <p className="font-serif text-[20px] font-medium">{t.t}</p>
            <p className="mt-1 text-[10px] font-medium leading-tight">{t.status}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 rounded-xl border border-[var(--tf-line)] bg-[var(--tf-surface)] p-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgb(190_110_95_/_0.12)] text-[rgb(235_170_160)]"><BellRing size={14} /></span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold text-[var(--tf-ink)]">Table 6 requested the bill</p>
            <p className="text-[11px] text-[var(--tf-muted)]">1 min ago · Awaiting acknowledgement</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function VisualAnalytics() {
  const bars = [40, 65, 50, 80, 72, 95, 68];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return (
    <div className="rounded-[24px] border border-[var(--tf-line)] bg-[var(--tf-card)] p-5 shadow-[0_10px_28px_-16px_rgba(0,0,0,0.45)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-serif text-[18px] font-medium text-[var(--tf-primary)]">Daily overview</p>
          <p className="text-[11px] text-[var(--tf-muted)]">Recorded activity snapshot</p>
        </div>
        <span className="rounded-lg border border-[var(--tf-line)] bg-[var(--tf-surface)] px-2.5 py-1.5 text-[10px] font-medium text-[var(--tf-muted)]">This week</span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {[
          { label: 'Revenue', value: '₹24,850' },
          { label: 'Orders', value: '86' },
          { label: 'Avg. rating', value: '4.8' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-[var(--tf-surface)] p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--tf-muted)]">{s.label}</p>
            <p className="mt-1 font-serif text-[22px] font-medium text-[var(--tf-primary)]">{s.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5">
        <div className="flex h-[120px] items-end gap-2">
          {bars.map((h, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2">
              <div className="w-full rounded-t-md bg-[rgb(105_65_38_/_0.12)]" style={{ height: '100%' }}>
                <div className="landing-bar-grow w-full rounded-t-md bg-[linear-gradient(180deg,_rgb(212_165_116_/_0.85),_rgb(212_165_116_/_0.35))]" style={{ height: `${h}%`, marginTop: `${100 - h}%`, animationDelay: `${i * 70}ms` }} />
              </div>
              <span className="text-[9px] text-[var(--tf-muted)]">{days[i]}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--tf-muted)]"><span className="h-2 w-2 rounded-full bg-[rgb(105_65_38_/_0.6)]" />Recorded sales</span>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--tf-muted)]"><span className="h-2 w-2 rounded-full bg-[rgb(90_120_95_/_0.6)]" />Paid orders</span>
      </div>
    </div>
  );
}

function ProductShowcase() {
  const blocks = [
    {
      eyebrow: 'Smart QR ordering',
      title: 'A menu guests can browse and order from instantly.',
      body: 'Let guests explore your menu and place orders directly from their phones. No app installation required.',
      points: ['Digital menu with categories and dish details', 'Customizations and order notes', 'Orders placed straight to your system'],
      visual: <VisualQrOrdering />,
      reverse: false,
    },
    {
      eyebrow: 'Live kitchen display',
      title: 'Give your kitchen a clear view of every order.',
      body: 'Orders appear in real time with statuses and preparation timers, so the team knows what to make and what’s ready.',
      points: ['Live order tickets', 'New, preparing and ready statuses', 'Preparation timers and item details'],
      visual: <VisualKitchen />,
      reverse: true,
    },
    {
      eyebrow: 'Table & floor management',
      title: 'Stay on top of every table and request.',
      body: 'Keep track of tables, active orders and guest requests from one place so floor staff can respond with confidence.',
      points: ['Table status at a glance', 'Guest assistance and bill requests', 'Connected to active orders and billing'],
      visual: <VisualTables />,
      reverse: false,
    },
    {
      eyebrow: 'Restaurant analytics',
      title: 'Understand your day with clear numbers.',
      body: 'See daily restaurant activity in a centralized dashboard, from recorded revenue to order and payment summaries.',
      points: ['Recorded revenue and order totals', 'Order status distribution', 'Payment and daily sales summaries'],
      visual: <VisualAnalytics />,
      reverse: true,
    },
  ];

  return (
    <section id="product" className="scroll-mt-24 border-y border-[var(--tf-line)] bg-[rgb(35_29_25_/_0.8)] py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <Reveal className="max-w-[720px]">
          <p className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--tf-primary-text)]"><span className="h-px w-8 bg-[var(--tf-primary)]/50"></span>The platform</p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,3.5rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--tf-primary)]">
            Everything your restaurant needs. Connected.
          </h2>
          <p className="mt-5 max-w-[620px] text-[17px] leading-[1.75] text-[var(--tf-muted)]">
            DineLoop brings guest ordering, kitchen operations, floor management and business visibility into one calm, practical system.
          </p>
        </Reveal>

        <div className="mt-16 space-y-20 md:space-y-28">
          {blocks.map((b, idx) => (
            <Reveal key={b.eyebrow} delay={idx * 50}>
              <div className={cn('grid items-center gap-10 lg:grid-cols-2 lg:gap-16', b.reverse && 'lg:[&>*:first-child]:order-2')}>
                <div className="max-w-[560px]">
                  <p className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--tf-primary-text)]">
                    <span className="h-px w-6 bg-[var(--tf-primary)]/40" />
                    {b.eyebrow}
                  </p>
                  <h3 className="mt-4 font-serif text-[clamp(1.75rem,3.5vw,2.75rem)] font-medium leading-[1.15] tracking-[-0.01em] text-[var(--tf-primary)]">
                    {b.title}
                  </h3>
                  <p className="mt-5 text-[17px] leading-[1.8] text-[var(--tf-muted)]">{b.body}</p>
                  <ul className="mt-7 space-y-3.5">
                    {b.points.map((p) => (
                      <li key={p} className="flex items-start gap-3 text-[15px] text-[var(--tf-ink)]">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[rgb(105_65_38_/_0.1)] text-[var(--tf-primary)]">
                          <Check size={12} />
                        </span>
                        <span className="leading-[1.7]">{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className={cn('w-full', b.reverse ? 'lg:pr-4' : 'lg:pl-4')}>
                  {b.visual}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { num: '01', title: 'Scan', body: 'Guests scan the QR code at their table to open your digital menu instantly.', icon: QrCode },
    { num: '02', title: 'Order', body: 'They browse dishes, add customizations and place orders from their phone.', icon: Smartphone },
    { num: '03', title: 'Prepare', body: 'Orders appear on the kitchen display so staff can manage preparation clearly.', icon: ChefHat },
    { num: '04', title: 'Serve & Settle', body: 'Staff serve orders, handle requests and manage billing when guests are ready.', icon: Receipt },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-24 py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <Reveal className="mx-auto max-w-[700px] text-center">
          <p className="inline-flex items-center justify-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--tf-primary-text)]"><span className="h-px w-8 bg-[var(--tf-primary)]/50"></span>How it works<span className="h-px w-8 bg-[var(--tf-primary)]/50"></span></p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,3.5rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--tf-primary)]">
            Simple for guests. Organized for your team.
          </h2>
          <p className="mt-5 text-[17px] leading-[1.75] text-[var(--tf-muted)]">
            A smooth flow from the table to the kitchen to the final bill.
          </p>
        </Reveal>

        <div className="relative mt-14">
          <div aria-hidden="true" className="landing-line-grow absolute left-[8%] right-[8%] top-10 hidden h-px bg-[linear-gradient(90deg,transparent,rgb(212_165_116_/_0.35),rgb(212_165_116_/_0.35),transparent)] lg:block" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {steps.map((s, i) => {
              const Icon = s.icon;
              return (
                <Reveal key={s.num} delay={i * 80}>
                  <div className="landing-card-hover relative flex h-full flex-col rounded-[24px] border border-[var(--tf-line)] bg-[var(--tf-card)] p-6 shadow-[0_2px_8px_rgb(45_25_10_/_0.03)]">
                    <div className="flex items-center justify-between">
                      <span className="landing-hover-lift flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--tf-accent)]/45 text-[var(--tf-primary)]">
                        <Icon size={24} />
                      </span>
                      <span className="font-serif text-[28px] font-medium text-[rgb(105_65_38_/_0.2)]">{s.num}</span>
                    </div>
                    <h3 className="mt-6 font-serif text-[24px] font-medium text-[var(--tf-primary)]">{s.title}</h3>
                    <p className="mt-3 text-[15px] leading-[1.75] text-[var(--tf-muted)]">{s.body}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function Solutions() {
  const solutions = [
    {
      name: 'Restaurants',
      description: 'Coordinate table service, kitchen orders and billing with a single operational view.',
      detail: 'Ideal for dine-in teams managing multiple tables, live orders and guest requests.',
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
      alt: 'Restaurant dining room with warm lighting and set tables',
      icon: UtensilsCrossed,
    },
    {
      name: 'Cafés',
      description: 'Simplify customer ordering and daily service operations with a clean, fast flow.',
      detail: 'Perfect for counter service and table ordering where speed and clarity matter.',
      image: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1200&q=80',
      alt: 'Cafe counter with coffee service and warm interior',
      icon: Smartphone,
    },
    {
      name: 'Bakeries',
      description: 'Present your menu beautifully, take orders smoothly and manage requests with ease.',
      detail: 'Great for showcasing items, handling pickup or counter orders, and staying organized.',
      image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=80',
      alt: 'Fresh bakery display with pastries and bread',
      icon: Star,
    },
  ];
  return (
    <section id="solutions" className="scroll-mt-24 border-y border-[var(--tf-line)] bg-[rgb(35_29_25_/_0.8)] py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <Reveal className="max-w-[700px]">
          <p className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--tf-primary-text)]"><span className="h-px w-8 bg-[var(--tf-primary)]/50"></span>Solutions</p>
          <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,3.5rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--tf-primary)]">
            Made for the way your venue works.
          </h2>
          <p className="mt-5 text-[17px] leading-[1.75] text-[var(--tf-muted)]">
            DineLoop adapts to different service styles while keeping operations connected behind the scenes.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {solutions.map((s, i) => {
            const Icon = s.icon;
            return (
              <Reveal key={s.name} delay={i * 80} className="h-full">
                <article className="group landing-card-hover flex h-full flex-col overflow-hidden rounded-[28px] border border-[var(--tf-line)] bg-[var(--tf-card)] shadow-[0_2px_8px_rgb(45_25_10_/_0.03)]">
                  <div className="relative aspect-[4/3] overflow-hidden bg-[var(--tf-accent)]">
                    <Image
                      src={s.image}
                      alt={s.alt}
                      fill
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      sizes="(max-width: 1024px) 100vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[rgb(10_8_7_/_0.55)] via-[rgb(10_8_7_/_0.10)] to-transparent" />
                  </div>
                  <div className="flex flex-1 flex-col p-6 md:p-7">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--tf-accent)]/45 text-[var(--tf-primary)]">
                        <Icon size={18} />
                      </span>
                      <h3 className="font-serif text-[26px] font-medium text-[var(--tf-primary)]">{s.name}</h3>
                    </div>
                    <p className="mt-4 text-[16px] leading-[1.75] text-[var(--tf-ink)]">{s.description}</p>
                    <p className="mt-3 text-[14px] leading-[1.7] text-[var(--tf-muted)]">{s.detail}</p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FeatureDetails() {
  const features = [
    { icon: UtensilsCrossed, title: 'Customizable menus', desc: 'Organize categories, items, pricing and availability to match your real menu.' },
    { icon: Smartphone, title: 'Order notes & customization', desc: 'Capture preferences and special instructions so the kitchen gets the details right.' },
    { icon: BellRing, title: 'Guest assistance requests', desc: 'Let guests request water, help or the bill without waving down staff.' },
    { icon: CreditCard, title: 'Flexible payment handling', desc: 'Confirm cash payments and use UPI/card payment link workflows where configured.' },
    { icon: Star, title: 'Loyalty stamps', desc: 'Reward returning guests with a simple stamp-based loyalty program.' },
    { icon: BarChart3, title: 'End-of-day reporting', desc: 'Review daily activity and sales summaries in one place at closing time.' },
  ];
  return (
    <section id="features" className="scroll-mt-24 py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--tf-primary-text)]"><span className="h-px w-8 bg-[var(--tf-primary)]/50"></span>Built for real service</p>
            <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,3.2rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--tf-primary)]">
              The details that make daily operations smoother.
            </h2>
            <p className="mt-5 text-[17px] leading-[1.75] text-[var(--tf-muted)]">
              Beyond the core flow, DineLoop includes practical features that help your team handle service with less friction.
            </p>
            <div className="mt-8 rounded-2xl border border-[var(--tf-line)] bg-[rgb(42_35_32_/_0.72)] p-5">
              <p className="text-[13px] font-semibold text-[var(--tf-ink)]">A note on integrations</p>
              <p className="mt-2 text-[14px] leading-[1.7] text-[var(--tf-muted)]">
                Payment links and WhatsApp notification workflows are available when configured for your setup. Core ordering, kitchen, table and billing workflows work within the platform.
              </p>
            </div>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <Reveal key={f.title} delay={i * 50}>
                  <div className="landing-card-hover group h-full rounded-[22px] border border-[var(--tf-line)] bg-[var(--tf-card)] p-5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--tf-accent)]/45 text-[var(--tf-primary)] transition-transform duration-200 group-hover:scale-105">
                      <Icon size={20} />
                    </span>
                    <h3 className="mt-4 text-[17px] font-semibold text-[var(--tf-ink)]">{f.title}</h3>
                    <p className="mt-2 text-[14px] leading-[1.7] text-[var(--tf-muted)]">{f.desc}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function DemoCtaSection() {
  return (
    <section className="px-5 py-10 md:px-8 md:py-14">
      <div className="mx-auto max-w-[1280px]">
        <Reveal>
          <div className="relative overflow-hidden rounded-[36px] border border-[var(--tf-line)] bg-[rgb(44_35_30)] px-6 py-12 text-[var(--tf-ink)] md:px-12 md:py-16">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute -right-20 -top-20 h-[340px] w-[340px] rounded-full bg-[rgb(212_165_116_/_0.08)]" />
              <div className="absolute -bottom-16 left-[20%] h-[260px] w-[260px] rounded-full bg-[rgb(212_165_116_/_0.05)]" />
              <div className="absolute inset-y-0 right-0 hidden w-1/2 opacity-20 lg:block">
                <div className="absolute right-10 top-10 w-[420px] rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
                  <div className="h-2 w-24 rounded bg-white/30" />
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    {[1,2,3].map((n) => <div key={n} className="h-20 rounded-xl bg-white/5" />)}
                  </div>
                  <div className="mt-3 h-24 rounded-xl bg-white/5" />
                </div>
              </div>
            </div>

            <div className="relative max-w-[640px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--tf-primary-text)]">See it for yourself</p>
              <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,3.5rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[#F5EFE8]">
                See DineLoop in action.
              </h2>
              <p className="mt-5 max-w-[540px] text-[18px] leading-[1.75] text-[var(--tf-muted)]">
                Discover how connected restaurant operations can fit into your everyday service.
              </p>
              <div className="landing-rise landing-delay-3 mt-8 flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
                <DemoTriggerButton className="!bg-[#E8DCCB] !text-[var(--tf-primary)] hover:!bg-white !shadow-none">Book Your Demo</DemoTriggerButton>
                <a
                  href="#product"
                  onClick={(e) => { e.preventDefault(); scrollToId('product'); }}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-[var(--tf-line)] px-7 text-[16px] font-semibold text-[var(--tf-ink)] transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgb(44_35_30)]"
                >
                  Explore the Platform
                  <ArrowRight size={18} />
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function FAQItem({ q, a, isOpen, onToggle, id }: { q: string; a: React.ReactNode; isOpen: boolean; onToggle: () => void; id: string }) {
  return (
    <div className="border-b border-[var(--tf-line)] last:border-b-0">
      <button
        type="button"
        id={`faq-btn-${id}`}
        aria-expanded={isOpen}
        aria-controls={`faq-panel-${id}`}
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-6 py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2"
      >
        <span className="text-[16px] font-semibold leading-[1.5] text-[var(--tf-ink)] md:text-[17px]">{q}</span>
        <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--tf-line)] text-[var(--tf-muted)] transition-transform duration-200', isOpen && 'rotate-180 bg-[var(--tf-accent)]/40')}>
          <ChevronDown size={16} />
        </span>
      </button>
      <div
        id={`faq-panel-${id}`}
        role="region"
        aria-labelledby={`faq-btn-${id}`}
        className={cn('grid transition-[grid-template-rows] duration-200 ease-out', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
      >
        <div className="overflow-hidden">
          <div className="pb-6 pr-10 text-[15px] leading-[1.8] text-[var(--tf-muted)]">{a}</div>
        </div>
      </div>
    </div>
  );
}

function FAQ() {
  const [openIndex, setOpenIndex] = useState<number>(0);
  const faqs: { q: string; a: React.ReactNode }[] = [
    {
      q: 'What is DineLoop?',
      a: 'DineLoop is a restaurant operations platform that connects QR ordering, kitchen workflows, table management, billing and day-to-day analytics in one system. It helps restaurants, cafés and bakeries run service with more clarity.',
    },
    {
      q: 'Which businesses can use DineLoop?',
      a: 'DineLoop is designed for restaurants, cafés, bakeries and small to medium-sized food establishments that want a simpler way to manage orders, tables and daily operations.',
    },
    {
      q: 'Do customers need to download an application?',
      a: 'No. Guests can scan a QR code, browse the menu and place an order directly from their phone browser. No app installation is required.',
    },
    {
      q: 'How does QR ordering work?',
      a: 'Each table can have a QR code that opens your digital menu. Guests browse items, add customizations or notes, and place their order. The order is then visible to your team for preparation and service.',
    },
    {
      q: 'Can staff manage kitchen orders?',
      a: 'Yes. DineLoop includes a live kitchen display where staff can see incoming orders, track preparation status (such as new, preparing and ready), and manage order progress.',
    },
    {
      q: 'Can restaurant owners track revenue?',
      a: 'Yes. The admin dashboard includes operational analytics such as recorded revenue, order totals, payment summaries and daily sales views so owners can understand business activity.',
    },
    {
      q: 'Does DineLoop support multiple payment methods?',
      a: 'DineLoop supports cash payment confirmation as part of the billing workflow. UPI/card payment link workflows and related integrations can be used where they are configured for your setup. Availability depends on your chosen configuration and integration.',
    },
    {
      q: 'Can I customize the menu?',
      a: 'Yes. You can manage menu categories, items, pricing, availability and item details from the admin side so your digital menu reflects your real offerings.',
    },
    {
      q: 'Does DineLoop support loyalty programs?',
      a: 'Yes. DineLoop includes a loyalty stamps feature that lets venues reward returning guests as part of the guest experience.',
    },
    {
      q: 'How can I request a demonstration?',
      a: <>You can request a demo using the <button type="button" data-open-demo className="font-semibold text-[var(--tf-primary)] underline underline-offset-4">Book a Demo</button> form on this page. Share your details and we&apos;ll follow up to walk you through the platform.</>,
    },
  ];

  return (
    <section id="faq" className="scroll-mt-24 border-t border-[var(--tf-line)] bg-[rgb(35_29_25_/_0.8)] py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.38fr_0.62fr] lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--tf-primary-text)]"><span className="h-px w-8 bg-[var(--tf-primary)]/50"></span>FAQ</p>
            <h2 className="mt-4 font-serif text-[clamp(2rem,4vw,3.2rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--tf-primary)]">
              Questions, answered.
            </h2>
            <p className="mt-5 text-[17px] leading-[1.75] text-[var(--tf-muted)]">
              A few common things restaurant owners ask before getting started.
            </p>
            <div className="mt-8 rounded-2xl border border-[var(--tf-line)] bg-[var(--tf-surface)] p-5">
              <p className="text-[14px] font-semibold text-[var(--tf-ink)]">Still have questions?</p>
              <p className="mt-2 text-[14px] leading-[1.7] text-[var(--tf-muted)]">Book a demo and we&apos;ll walk you through the parts that matter most to your venue.</p>
              <div className="mt-4">
                <DemoTriggerButton className="min-h-[44px] px-5 text-[14px]">Book a Demo</DemoTriggerButton>
              </div>
            </div>
          </Reveal>

          <Reveal delay={80}>
            <div className="rounded-[28px] border border-[var(--tf-line)] bg-[var(--tf-card)] px-6 md:px-8">
              {faqs.map((faq, i) => (
                <FAQItem
                  key={faq.q}
                  id={String(i)}
                  q={faq.q}
                  a={faq.a}
                  isOpen={openIndex === i}
                  onToggle={() => setOpenIndex((prev) => (prev === i ? -1 : i))}
                />
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function BookDemoSection() {
  return (
    <section id="book-demo" className="scroll-mt-24 py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-5 md:px-8">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--tf-primary-text)]"><span className="h-px w-8 bg-[var(--tf-primary)]/50"></span>Book a demo</p>
            <h2 className="mt-4 font-serif text-[clamp(2rem,5vw,3.2rem)] font-medium leading-[1.1] tracking-[-0.02em] text-[var(--tf-primary)]">
              Let&apos;s walk through DineLoop together.
            </h2>
            <p className="mt-5 text-[17px] leading-[1.75] text-[var(--tf-muted)]">
              See how QR ordering, kitchen operations, table management and analytics come together for your venue. We&apos;ll tailor the walkthrough to your business.
            </p>
            <div className="mt-8 space-y-4">
              {[
                { title: 'Built for real service', desc: 'Designed around the everyday flow of restaurants, cafés and bakeries.' },
                { title: 'No app download for guests', desc: 'Customers order from a QR code in their browser.' },
                { title: 'Clear for the whole team', desc: 'Owners, floor staff and kitchen work from the same connected system.' },
              ].map((item) => (
                <div key={item.title} className="flex gap-4">
                  <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[rgb(105_65_38_/_0.1)] text-[var(--tf-primary)]">
                    <Check size={13} />
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-[var(--tf-ink)]">{item.title}</p>
                    <p className="mt-1 text-[14px] leading-[1.7] text-[var(--tf-muted)]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-10 rounded-2xl border border-[var(--tf-line)] bg-[var(--tf-surface)] p-5">
              <p className="text-[13px] font-semibold text-[var(--tf-ink)]">Prefer to explore first?</p>
              <p className="mt-1 text-[14px] leading-[1.7] text-[var(--tf-muted)]">You can sign in to the product workspace or browse the platform overview above.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a href="#product" onClick={(e) => { e.preventDefault(); scrollToId('product'); }} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--tf-line)] px-5 text-[14px] font-semibold text-[var(--tf-primary)] hover:bg-[var(--tf-accent)]/40">
                  Explore the Platform <ArrowRight size={15} />
                </a>
                <Link href="/login" className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-2 text-[14px] font-semibold text-[var(--tf-muted)] hover:text-[var(--tf-primary)]">
                  Staff sign in
                </Link>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div className="rounded-[28px] border border-[var(--tf-line)] bg-[var(--tf-card)] p-6 shadow-[0_8px_30px_-12px_rgb(45_25_10_/_0.1)] md:p-8">
              <div className="mb-6">
                <h3 className="font-serif text-[24px] font-medium text-[var(--tf-primary)]">Request your demo</h3>
                <p className="mt-2 text-[14px] leading-[1.7] text-[var(--tf-muted)]">Fill in a few details and we&apos;ll get back to you.</p>
              </div>
              <DemoRequestForm />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Footer({ venueName }: { venueName?: string | null }) {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-[var(--tf-line)] bg-[rgb(24_20_17)]">
      <div className="mx-auto max-w-[1280px] px-5 py-12 md:px-8 md:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.1fr_0.5fr_0.5fr_0.6fr]">
          <div className="max-w-[360px]">
            <Link href="/" className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2">
              <Logo variant="wordmark" theme="dark" size={34} />
            </Link>
            <p className="mt-5 text-[15px] leading-[1.75] text-[var(--tf-muted)]">
              DineLoop is a restaurant operations platform that brings QR ordering, kitchen workflows, tables, billing and analytics together in one connected system.
            </p>
            <p className="mt-5 text-[13px] text-[var(--tf-muted)]">
              Built for restaurants, cafés and bakeries.
            </p>
          </div>

          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--tf-ink)]">Product</p>
            <ul className="mt-4 space-y-3">
              {[
                { label: 'Overview', href: '#product' },
                { label: 'How It Works', href: '#how-it-works' },
                { label: 'Features', href: '#features' },
                { label: 'Book a Demo', href: '#book-demo' },
              ].map((l) => (
                <li key={l.label}>
                  <a href={l.href} onClick={(e) => { if (l.href.startsWith('#')) { e.preventDefault(); scrollToId(l.href.slice(1)); } }} className="text-[14px] text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)]">{l.label}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--tf-ink)]">Solutions</p>
            <ul className="mt-4 space-y-3">
              {['Restaurants', 'Cafés', 'Bakeries'].map((l) => (
                <li key={l}>
                  <a href="#solutions" onClick={(e) => { e.preventDefault(); scrollToId('solutions'); }} className="text-[14px] text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)]">{l}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--tf-ink)]">Company</p>
            <ul className="mt-4 space-y-3">
              <li><button type="button" data-open-demo className="text-[14px] text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)]">Contact / Book a Demo</button></li>
              <li><Link href="/login" className="text-[14px] text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)]">Staff sign in</Link></li>
            </ul>
            <div className="mt-6 rounded-2xl border border-[var(--tf-line)] bg-[var(--tf-card)] p-4">
              <p className="text-[13px] font-semibold text-[var(--tf-ink)]">Ready to see it?</p>
              <p className="mt-1 text-[13px] leading-[1.6] text-[var(--tf-muted)]">Get a walkthrough tailored to your venue.</p>
              <div className="mt-3">
                <DemoTriggerButton className="min-h-[40px] w-full px-4 text-[13px]">Book a Demo</DemoTriggerButton>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-[var(--tf-line)] pt-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-[var(--tf-muted)]">
            <span>
              © {year}{' '}
              {venueName ? (
                <>
                  <span className="font-medium text-[var(--tf-ink)]">{venueName}</span>
                  <span aria-hidden="true"> · </span>
                </>
              ) : null}
              DineLoop, by Syntex Flow
            </span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span>All rights reserved.</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
            <Link href="/privacy" className="text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)]">Privacy Policy</Link>
            <Link href="/terms" className="text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)]">Terms of Service</Link>
            <Link href="/login" className="text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)]">Sign in</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function LandingPage({ venueName }: { venueName?: string | null }) {
  return (
    <DemoModalProvider>
      <div className="min-h-screen bg-[var(--tf-surface)] font-sans text-[var(--tf-ink)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)', '--tf-primary': '196 138 90', '--tf-primary-dark': '168 112 68', '--tf-primary-text': '232 196 154', '--tf-accent': '74 58 46', '--tf-surface': '31 24 20', '--tf-card': '43 34 29', '--tf-line': '88 70 58', '--tf-ink': '246 240 232', '--tf-muted': '206 190 174' } as React.CSSProperties}>
        <Navigation />
        <main>
          <Hero />
          <TrustStrip />
          <ProblemSolution />
          <ProductShowcase />
          <HowItWorks />
          <Solutions />
          <FeatureDetails />
          <DemoCtaSection />
          <BookDemoSection />
          <FAQ />
        </main>
        <Footer venueName={venueName} />
      </div>
    </DemoModalProvider>
  );
}























