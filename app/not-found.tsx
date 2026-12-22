import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#faf8f3] px-6 py-16 text-ink">
      <div className="mx-auto flex max-w-xl flex-col items-start gap-4 rounded-[28px] border border-line/60 bg-white p-8 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-muted">DineLoop</p>
        <h1 className="font-display text-4xl font-semibold tracking-tight text-forest">Page not found</h1>
        <p className="text-sm leading-6 text-muted">
          The page you requested does not exist or may have moved. Check the address, or go back to a known
          workspace.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-xl bg-forest px-5 text-sm font-semibold text-white transition hover:bg-forest/92"
          >
            Go to home
          </Link>
          <Link
            href="/login"
            className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-5 text-sm font-semibold text-forest transition hover:bg-[#faf8f3]"
          >
            Staff login
          </Link>
        </div>
      </div>
    </main>
  );
}
