import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/brand/logo';
import { ViewTabs } from '@/components/landing/view-tabs';
import { isDemoEntryAllowed } from '@/lib/auth/demo-mode';
import { getAdapter } from '@/lib/data';

export const dynamic = 'force-dynamic';

const howSteps = [
  {
    number: '01',
    title: 'Guests scan and order',
    body: 'No app and no account. Browse the menu, customise dishes and place the order from the table.',
  },
  {
    number: '02',
    title: 'The kitchen prepares',
    body: 'Tickets appear live with timers and notes. One tap to start, one tap to mark ready.',
  },
  {
    number: '03',
    title: 'You close the loop',
    body: 'Serve, bill, collect feedback and award loyalty stamps, all tracked in one place.',
  },
] as const;

const setupSteps = [
  '1. Sign in as owner',
  '2. Add venue details',
  '3. Import your menu',
  '4. Print table QR codes',
] as const;

async function getCompletedVenueName(): Promise<string | null> {
  try {
    const adapter = await getAdapter();
    const snapshot = await adapter.getSnapshot();
    const name = snapshot.restaurant.name.trim();
    return snapshot.restaurant.setupCompleted && name ? name : null;
  } catch {
    return null;
  }
}

export default async function LandingPage() {
  if (
    isDemoEntryAllowed({
      NODE_ENV: process.env.NODE_ENV,
      NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE,
    })
  ) {
    redirect('/demo');
  }

  const venueName = await getCompletedVenueName();

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden bg-[var(--tf-surface)] font-sans text-[var(--tf-ink)]"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <header className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 py-5 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] md:px-8 md:py-7">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tf-surface)]"
        >
          <Logo variant="wordmark" theme="light" size={34} priority />
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-6 text-[15px] font-medium text-[var(--tf-muted)] md:gap-8">
          <a
            href="#how"
            className="hidden min-h-[44px] items-center rounded-md px-1 transition-colors hover:text-[var(--tf-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tf-surface)] md:inline-flex"
          >
            How it works
          </a>
          <a
            href="#features"
            className="hidden min-h-[44px] items-center rounded-md px-1 transition-colors hover:text-[var(--tf-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tf-surface)] md:inline-flex"
          >
            What&apos;s inside
          </a>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--tf-primary)] px-[18px] text-[14px] font-semibold text-[var(--tf-surface)] transition-colors hover:bg-[var(--tf-primary-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tf-surface)] md:px-[22px] md:text-[15px]"
          >
            Sign in
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto flex max-w-[1120px] flex-col gap-10 pb-10 pt-8 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] md:flex-row md:items-center md:justify-between md:gap-12 md:px-8 md:pb-24 md:pt-14">
          <div className="flex max-w-[580px] flex-col gap-5 md:gap-7">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--tf-primary)] md:text-[14px]">
              QR ordering and live floor operations
            </p>
            <h1 className="m-0 font-serif text-[clamp(2.5rem,11vw,2.875rem)] font-medium leading-[1.04] tracking-[-0.02em] text-[var(--tf-primary)] md:text-[62px] md:leading-[1.02] lg:text-[76px]">
              Scan. Order. Come back.
            </h1>
            <p className="m-0 text-[17px] leading-[1.55] text-[var(--tf-muted)] md:text-[20px]">
              Guests order from their phone, your kitchen sees it the moment it&apos;s placed, and you run the whole floor from one calm screen. Built for cafés, restaurants and bakeries.
            </p>
            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
              <Link
                href="/login"
                className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-[var(--tf-primary)] px-7 text-[16px] font-semibold text-[var(--tf-surface)] transition-colors hover:bg-[var(--tf-primary-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tf-surface)]"
              >
                Sign in to your venue
              </Link>
              <span className="text-center text-[14px] text-[var(--tf-muted)] sm:text-left md:text-[15px]">
                Guest? Scan the QR code on your table.
              </span>
            </div>
          </div>

          <div
            aria-label="Guest order tracker preview"
            className="w-full md:w-[300px] md:flex-none md:rounded-[44px] md:bg-[var(--tf-card)] md:p-3"
          >
            <div className="flex flex-col gap-3 rounded-[24px] border border-[var(--tf-line)] bg-[var(--tf-surface)] p-5 md:min-h-[520px] md:gap-[18px] md:rounded-[34px] md:border-0 md:px-[22px] md:py-7">
              <div className="text-[12px] text-[var(--tf-muted)] md:text-[13px]">Order #105 · Table T7</div>
              <div className="font-serif text-[24px] font-medium leading-[1.1] text-[var(--tf-primary)] md:text-[28px]">
                Your food&apos;s on its way
              </div>
              <div className="h-2 rounded-full bg-[var(--tf-accent)]">
                <div className="h-2 w-2/3 rounded-full bg-[var(--tf-primary)]" />
              </div>

              <div className="text-[14px] text-[var(--tf-muted)] md:hidden">
                Placed · Preparing · <strong className="font-semibold text-[var(--tf-primary)]">Ready</strong> · Served
              </div>

              <div className="hidden flex-col gap-[14px] text-[15px] text-[var(--tf-primary)] md:flex">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full bg-[#7C9A82]" />
                  <span>Order placed</span>
                </div>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full bg-[#7C9A82]" />
                  <span>Preparing</span>
                </div>
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--tf-primary)]" />
                  <strong className="font-semibold">Ready for your table</strong>
                </div>
                <div className="flex items-center gap-3 text-[var(--tf-muted)]">
                  <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--tf-line)]" />
                  <span>Served</span>
                </div>
                <div className="flex items-center gap-3 text-[var(--tf-muted)]">
                  <span aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--tf-line)]" />
                  <span>Loyalty stamp</span>
                </div>
              </div>

              <div className="mt-auto hidden rounded-[16px] bg-[var(--tf-surface)]/90 px-4 py-3.5 text-[14px] leading-snug text-[var(--tf-muted)] md:block">
                Settle the bill, leave a review, and collect a stamp on your loyalty card.
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="border-y border-[var(--tf-line)] bg-[var(--tf-surface)]">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-8 py-12 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] md:gap-12 md:px-8 md:py-[88px]">
            <h2 className="m-0 font-serif text-[32px] font-medium leading-[1.12] tracking-[-0.01em] text-[var(--tf-primary)] md:text-[44px]">
              From scan to a closed table
            </h2>
            <div className="grid gap-8 md:grid-cols-3">
              {howSteps.map((step) => (
                <div key={step.number} className="flex flex-col gap-3">
                  <div className="font-serif text-[34px] leading-none text-[var(--tf-primary)] md:text-[40px]">{step.number}</div>
                  <h3 className="m-0 text-[19px] font-semibold text-[var(--tf-primary)] md:text-[20px]">{step.title}</h3>
                  <p className="m-0 leading-[1.6] text-[var(--tf-muted)]">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto flex max-w-[1120px] flex-col gap-6 py-12 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] md:gap-10 md:px-8 md:py-[88px]"
        >
          <h2 className="m-0 font-serif text-[32px] font-medium leading-[1.12] tracking-[-0.01em] text-[var(--tf-primary)] md:text-[44px]">
            One system, three views
          </h2>
          <ViewTabs />
        </section>

        <section className="bg-[var(--tf-primary)] text-[var(--tf-surface)]">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-8 py-12 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] md:flex-row md:items-center md:justify-between md:gap-10 md:px-8 md:py-[72px]">
            <div className="flex max-w-[520px] flex-col gap-4">
              <h2 className="m-0 font-serif text-[30px] font-medium leading-[1.14] text-[var(--tf-surface)] md:text-[40px]">
                Set up your venue in four steps
              </h2>
              <p className="m-0 leading-[1.6] text-[var(--tf-muted)]">
                Sign in, add your venue details, import your menu, then print your table QR codes.
              </p>
              <Link
                href="/login"
                className="mt-1 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[var(--tf-primary)] px-7 text-[16px] font-semibold text-[var(--tf-surface)] transition-colors hover:bg-[var(--tf-primary-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tf-surface)] sm:w-auto sm:self-start"
              >
                Sign in to start
              </Link>
            </div>
            <ol className="m-0 flex list-none flex-col gap-3 p-0 text-[16px] text-[var(--tf-surface)] md:gap-3.5 md:text-[17px]">
              {setupSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 py-6 pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] text-[13px] text-[var(--tf-muted)] md:px-8 md:py-8 md:text-[14px]">
        <div className="flex items-center gap-3">
          <Logo variant="mark" theme="light" size={24} />
          {venueName ? (
            <span className="flex flex-wrap items-center gap-x-2">
              <span className="font-medium text-[var(--tf-ink)]">{venueName}</span>
              <span aria-hidden="true">·</span>
              <span>DineLoop, by Syntex Flow</span>
            </span>
          ) : (
            <span>DineLoop, by Syntex Flow</span>
          )}
        </div>
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center rounded-md px-1 font-medium text-[var(--tf-muted)] transition-colors hover:text-[var(--tf-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--tf-surface)]"
        >
          Staff sign in
        </Link>
      </footer>
    </div>
  );
}