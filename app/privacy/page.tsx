import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/brand/logo';

export const metadata: Metadata = {
  title: 'Privacy Policy | DineLoop',
  description: 'Privacy policy for DineLoop.',
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[var(--tf-surface)] text-[var(--tf-ink)]">
      <div className="mx-auto max-w-3xl px-5 py-10 md:px-8 md:py-16">
        <Link href="/" className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tf-primary-text)]">
          <Logo variant="wordmark" theme="light" size={34} />
        </Link>
        <p className="mt-10 text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--tf-primary-text)]">Legal</p>
        <h1 className="mt-4 font-serif text-[clamp(2rem,5vw,3.2rem)] font-medium leading-[1.1] text-[var(--tf-primary)]">Privacy Policy</h1>
        <p className="mt-4 text-[15px] leading-[1.8] text-[var(--tf-muted)]">
          This is a placeholder privacy policy page for the DineLoop website. Before publishing DineLoop commercially, replace this page with your finalized privacy policy reviewed for your business, jurisdiction, and data practices.
        </p>
        <div className="mt-10 space-y-8 text-[15px] leading-[1.8] text-[var(--tf-muted)]">
          <section>
            <h2 className="font-serif text-[24px] font-medium text-[var(--tf-primary)]">What this should cover</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>What information you collect (for example, demo request details, account information, and operational data).</li>
              <li>How you use information to provide and improve the service.</li>
              <li>How you store, protect, and retain data.</li>
              <li>When and why data may be shared with service providers (such as hosting, analytics, or payment providers) as configured.</li>
              <li>How users can request access, correction, or deletion of their data.</li>
              <li>Contact details for privacy requests.</li>
            </ul>
          </section>
          <section>
            <h2 className="font-serif text-[24px] font-medium text-[var(--tf-primary)]">Demo requests</h2>
            <p className="mt-3">When someone submits the demo form on this website, DineLoop collects the information they provide (such as name, business name, email, phone, business type, and optional message) so the team can respond to the request.</p>
          </section>
          <section>
            <h2 className="font-serif text-[24px] font-medium text-[var(--tf-primary)]">Contact</h2>
            <p className="mt-3">For privacy-related questions, add your official business contact details here before public launch.</p>
          </section>
        </div>
        <div className="mt-12 border-t border-[var(--tf-line)] pt-6">
          <Link href="/" className="text-[14px] font-semibold text-[var(--tf-primary)] underline underline-offset-4">Back to home</Link>
        </div>
      </div>
    </main>
  );
}
