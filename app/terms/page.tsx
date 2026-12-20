import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';

export const metadata: Metadata = {
  title: 'Terms of Service | DineLoop',
  description: 'Terms of service for DineLoop.',
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[var(--tf-surface)] text-[var(--tf-ink)]">
      <div className="mx-auto max-w-3xl px-5 py-10 md:px-8 md:py-16">
        <Link href="/" className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)]">
          <Logo variant="wordmark" theme="light" size={34} />
        </Link>
        <p className="mt-10 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--tf-primary-text)]">Legal</p>
        <h1 className="mt-4 font-serif text-[clamp(2rem,5vw,3.2rem)] font-medium leading-[1.1] text-[var(--tf-primary)]">Terms of Service</h1>
        <p className="mt-4 text-[15px] leading-[1.8] text-[var(--tf-muted)]">
          This is a placeholder terms page for the DineLoop website. Before publishing DineLoop commercially, replace this page with finalized terms reviewed for your product, pricing, support, and legal requirements.
        </p>
        <div className="mt-10 space-y-8 text-[15px] leading-[1.8] text-[var(--tf-muted)]">
          <section>
            <h2 className="font-serif text-[24px] font-medium text-[var(--tf-primary)]">What this should cover</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Service description and acceptable use.</li>
              <li>Account responsibilities and authorized users.</li>
              <li>Fees, billing, trials, and cancellation terms (if applicable).</li>
              <li>Availability, support, and change-management expectations.</li>
              <li>Data ownership, confidentiality, and security responsibilities.</li>
              <li>Limitations of liability and governing law.</li>
            </ul>
          </section>
          <section>
            <h2 className="font-serif text-[24px] font-medium text-[var(--tf-primary)]">Product configuration</h2>
            <p className="mt-3">Some DineLoop capabilities may depend on configuration or third-party integrations (for example, payment links or messaging workflows). The final terms should clearly describe which features are included and which require setup or separate agreements.</p>
          </section>
          <section>
            <h2 className="font-serif text-[24px] font-medium text-[var(--tf-primary)]">Contact</h2>
            <p className="mt-3">Add your official business contact and legal entity details here before public launch.</p>
          </section>
        </div>
        <div className="mt-12 border-t border-[var(--tf-line)] pt-6">
          <Link href="/" className="text-[14px] font-semibold text-[var(--tf-primary)] underline underline-offset-4">Back to home</Link>
        </div>
      </div>
    </main>
  );
}
