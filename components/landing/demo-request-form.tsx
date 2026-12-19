'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { CheckCircle2, Loader2, X } from 'lucide-react';

type FormState = {
  name: string;
  businessName: string;
  email: string;
  phone: string;
  businessType: string;
  message: string;
  companyWebsite: string; // honeypot
};

const initial: FormState = {
  name: '',
  businessName: '',
  email: '',
  phone: '',
  businessType: '',
  message: '',
  companyWebsite: '',
};

const businessTypes = ['Restaurant', 'Cafe', 'Bakery', 'Cloud Kitchen', 'Other'];

export function DemoRequestForm({ onSuccess, compact = false }: { onSuccess?: () => void; compact?: boolean }) {
  const [form, setForm] = useState<FormState>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [serverError, setServerError] = useState('');

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate() {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.name.trim().length < 2) next.name = 'Please enter your full name.';
    if (form.businessName.trim().length < 2) next.businessName = 'Please enter your business name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!/^[+()\-\s\d]{7,20}$/.test(form.phone.trim())) next.phone = 'Enter a valid phone number.';
    if (!form.businessType) next.businessType = 'Select a business type.';
    if (form.message.length > 1000) next.message = 'Message is too long (max 1000 characters).';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setStatus('submitting');
    try {
      const res = await fetch('/api/demo-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          businessName: form.businessName,
          email: form.email,
          phone: form.phone,
          businessType: form.businessType,
          message: form.message,
          companyWebsite: form.companyWebsite,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = data?.error?.message || 'Something went wrong. Please try again.';
        const field = data?.error?.field as keyof FormState | undefined;
        if (field) setErrors((prev) => ({ ...prev, [field]: msg }));
        setServerError(msg);
        setStatus('error');
        return;
      }
      setStatus('success');
      setForm(initial);
      onSuccess?.();
    } catch {
      setServerError('Network error. Please check your connection and try again.');
      setStatus('error');
    }
  }

  if (status === 'success') {
    return (
      <div className={cn('rounded-[24px] border border-[var(--tf-line)] bg-[var(--tf-surface)] p-8 text-center', compact ? 'p-6' : 'p-10')}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[rgb(90_120_95_/_0.12)] text-[rgb(74_102_78)]">
          <CheckCircle2 size={28} />
        </div>
        <h3 className="mt-5 font-serif text-2xl font-medium text-[var(--tf-primary)]">Demo request received</h3>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[var(--tf-muted)]">
          Thanks for your interest in DineLoop. Our team will reach out to you to schedule a walkthrough tailored to your venue.
        </p>
        <Button className="mt-6" variant="secondary" onClick={() => { setStatus('idle'); setServerError(''); }}>
          Send another request
        </Button>
      </div>
    );
  }

  const fieldClass = 'mt-1.5';
  const errClass = 'mt-1.5 text-[13px] text-[rgb(150_75_65)]';

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {/* Honeypot - hidden from humans */}
      <div className="absolute left-[-9999px] top-auto h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="companyWebsite">Website</label>
        <input id="companyWebsite" name="companyWebsite" tabIndex={-1} autoComplete="off" value={form.companyWebsite} onChange={(e) => set('companyWebsite', e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="demo-name">Full name <span className="text-[rgb(150_75_65)]">*</span></Label>
          <Input id="demo-name" name="name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} className={fieldClass} placeholder="Your name" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'demo-name-err' : undefined} required />
          {errors.name && <p id="demo-name-err" className={errClass} role="alert">{errors.name}</p>}
        </div>
        <div>
          <Label htmlFor="demo-business">Restaurant / business name <span className="text-[rgb(150_75_65)]">*</span></Label>
          <Input id="demo-business" name="businessName" autoComplete="organization" value={form.businessName} onChange={(e) => set('businessName', e.target.value)} className={fieldClass} placeholder="e.g. The Olive Kitchen" aria-invalid={!!errors.businessName} aria-describedby={errors.businessName ? 'demo-business-err' : undefined} required />
          {errors.businessName && <p id="demo-business-err" className={errClass} role="alert">{errors.businessName}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="demo-email">Work email <span className="text-[rgb(150_75_65)]">*</span></Label>
          <Input id="demo-email" name="email" type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={fieldClass} placeholder="you@restaurant.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'demo-email-err' : undefined} required />
          {errors.email && <p id="demo-email-err" className={errClass} role="alert">{errors.email}</p>}
        </div>
        <div>
          <Label htmlFor="demo-phone">Phone number <span className="text-[rgb(150_75_65)]">*</span></Label>
          <Input id="demo-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={fieldClass} placeholder="+91 98765 43210" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'demo-phone-err' : undefined} required />
          {errors.phone && <p id="demo-phone-err" className={errClass} role="alert">{errors.phone}</p>}
        </div>
      </div>

      <div>
        <Label htmlFor="demo-type">Business type <span className="text-[rgb(150_75_65)]">*</span></Label>
        <select
          id="demo-type"
          name="businessType"
          value={form.businessType}
          onChange={(e) => set('businessType', e.target.value)}
          className={cn('tf-input mt-1.5', !form.businessType && 'text-[var(--tf-muted)]')}
          aria-invalid={!!errors.businessType}
          aria-describedby={errors.businessType ? 'demo-type-err' : undefined}
          required
        >
          <option value="">Select your business type</option>
          {businessTypes.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        {errors.businessType && <p id="demo-type-err" className={errClass} role="alert">{errors.businessType}</p>}
      </div>

      <div>
        <Label htmlFor="demo-message">Message <span className="font-normal text-[var(--tf-muted)]">(optional)</span></Label>
        <Textarea id="demo-message" name="message" value={form.message} onChange={(e) => set('message', e.target.value)} className={cn(fieldClass, 'min-h-[110px]')} placeholder="Tell us about your venue, number of tables, or what you'd like to see." aria-invalid={!!errors.message} aria-describedby={errors.message ? 'demo-message-err' : undefined} />
        {errors.message && <p id="demo-message-err" className={errClass} role="alert">{errors.message}</p>}
      </div>

      {serverError && status === 'error' && (
        <div className="rounded-xl border border-[rgb(150_75_65_/_0.22)] bg-[rgb(150_75_65_/_0.06)] px-4 py-3 text-[14px] text-[rgb(150_75_65)]" role="alert">
          {serverError}
        </div>
      )}

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] leading-relaxed text-[var(--tf-muted)]">
          By submitting, you agree to be contacted about a DineLoop demo. No spam.
        </p>
        <Button type="submit" size="lg" disabled={status === 'submitting'} className="min-w-[180px]">
          {status === 'submitting' ? (<><Loader2 size={16} className="animate-spin" /> Sending...</>) : 'Book a Demo'}
        </Button>
      </div>
    </form>
  );
}

export function DemoRequestDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Book a demo">
      <div className="landing-overlay-in absolute inset-0 bg-[rgb(45_25_10_/_0.35)] backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div className="landing-modal-in relative z-10 max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-[var(--tf-line)] bg-[var(--tf-card)] p-6 shadow-elevated sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--tf-primary-text)]">Book a demo</p>
            <h2 className="mt-2 font-serif text-[28px] font-medium leading-tight text-[var(--tf-primary)] sm:text-[34px]">See DineLoop in action</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--tf-muted)]">Tell us a bit about your venue and we&apos;ll walk you through the platform.</p>
          </div>
          <button onClick={onClose} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--tf-line)] text-[var(--tf-muted)] hover:bg-[var(--tf-accent)]/30 hover:text-[var(--tf-ink)]" aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <div className="mt-6">
          <DemoRequestForm onSuccess={() => { /* keep dialog open to show success */ }} />
        </div>
      </div>
    </div>
  );
}


