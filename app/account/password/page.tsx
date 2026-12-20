'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';

interface SessionInfo {
  authenticated: boolean;
  session: { role: string; mustChangePassword: boolean } | null;
}

export default function ChangePasswordPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void fetch('/api/auth/session', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Could not verify your session.');
        return (await response.json()) as SessionInfo;
      })
      .then((data) => {
        if (!active) return;
        if (data.session?.mustChangePassword) {
          setChecking(false);
          return;
        }
        const destination = !data.authenticated
          ? '/login'
          : data.session?.role === 'kitchen'
            ? '/kitchen'
            : '/admin';
        router.replace(destination);
      })
      .catch(() => {
        if (active) {
          setError('Could not verify your session. Refresh the page and try again.');
          setChecking(false);
        }
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword, confirmPassword }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error?.message ?? 'Could not change your password. Please try again.');
        return;
      }
      router.replace(typeof data?.redirectTo === 'string' ? data.redirectTo : '/login');
      router.refresh();
    } catch {
      setError('Could not change your password. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return <main className="min-h-screen bg-surface p-8 text-sm text-muted">Verifying your session…</main>;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <section className="w-full max-w-md rounded-card border border-line bg-card p-6 shadow-elevated sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">Account security</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Choose a new password</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Set a new password to continue to your DineLoop workspace.
        </p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          <div>
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              name="newPassword"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="At least 6 characters"
              minLength={6}
              maxLength={128}
              required
            />
          </div>
          <div>
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Enter the new password again"
              minLength={6}
              maxLength={128}
              required
            />
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta/10 px-3 py-2.5 text-sm text-terracotta">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Updating password…' : 'Update password'}
          </Button>
        </form>
      </section>
    </main>
  );
}
