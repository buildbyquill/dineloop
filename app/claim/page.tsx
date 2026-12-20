'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { validatePasswordStrength } from '@/lib/auth/passwords';

type ClaimStage = 'code' | 'account' | 'created';

interface ApiError {
  error?: { message?: string };
}

export default function ClaimPage() {
  const router = useRouter();
  const [stage, setStage] = useState<ClaimStage>('code');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [doneForYouAllowed, setDoneForYouAllowed] = useState(false);
  const [doneForYou, setDoneForYou] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [redirectTo, setRedirectTo] = useState('/setup');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const passwordLooksReady = validatePasswordStrength(password, { email, name }).valid;

  async function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/claim/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ code }),
      });
      const data = (await response.json()) as { token?: string; doneForYouAllowed?: boolean } & ApiError;
      if (!response.ok || !data.token) {
        setError(data.error?.message ?? 'That code didn’t work. Check it or ask your Syntex Flow contact.');
        return;
      }
      setToken(data.token);
      setDoneForYouAllowed(data.doneForYouAllowed === true);
      setStage('account');
    } catch {
      setError('We couldn’t verify the code. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function createAccount(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({
          token,
          name,
          phone,
          email,
          password: doneForYou ? '' : password,
          confirmPassword: doneForYou ? '' : confirmPassword,
          doneForYou,
        }),
      });
      const data = (await response.json()) as {
        redirectTo?: string;
        temporaryPassword?: string;
      } & ApiError;
      if (!response.ok || !data.redirectTo) {
        setError(data.error?.message ?? 'We couldn’t create the account. Please try again.');
        return;
      }
      setRedirectTo(data.redirectTo);
      setTemporaryPassword(data.temporaryPassword ?? '');
      setStage('created');
    } catch {
      setError('We couldn’t create the account. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function copyLoginDetails() {
    try {
      await navigator.clipboard.writeText(`Email: ${email}\nTemporary password: ${temporaryPassword}`);
    } catch {
      setError('Clipboard access is unavailable. Select and copy the password manually.');
    }
  }

  const title = stage === 'code' ? 'Set up your café' : stage === 'account' ? 'Your account' : 'Your account is ready';

  return (
    <main className="min-h-screen bg-surface px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-lg">
        <div className="mb-7 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">DineLoop</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            {stage === 'code'
              ? 'Enter the one-time claim code shared by your Syntex Flow contact.'
              : stage === 'account'
                ? 'Create the owner login for your café.'
                : 'Your café claim code has been used and can’t be reused.'}
          </p>
        </div>

        <section className="rounded-2xl border border-line bg-card p-6 shadow-elevated sm:p-8">
          {stage === 'code' && (
            <form onSubmit={verifyCode} className="space-y-5">
              <div>
                <Label htmlFor="claim-code">Claim code</Label>
                <Input
                  id="claim-code"
                  name="claimCode"
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder="CAFE-AB12-CD34-EF56"
                  required
                  disabled={busy}
                  className="mt-1.5 font-mono tracking-wider"
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy || !code.trim()}>
                {busy ? 'Verifying…' : 'Continue'}
              </Button>
            </form>
          )}

          {stage === 'account' && (
            <form onSubmit={createAccount} className="space-y-4">
              <div>
                <Label htmlFor="owner-name">Your name</Label>
                <Input id="owner-name" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={60} required disabled={busy} className="mt-1.5" />
              </div>
              <div>
                <Label htmlFor="owner-phone">Mobile number</Label>
                <Input id="owner-phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91 98765 43210" required disabled={busy} className="mt-1.5" />
                <p className="mt-1 text-xs text-muted">Indian mobile numbers are accepted by default; international numbers need a country code.</p>
              </div>
              <div>
                <Label htmlFor="owner-email">Email (your login)</Label>
                <Input id="owner-email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={busy} className="mt-1.5" />
              </div>

              {doneForYouAllowed && (
                <label className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={doneForYou}
                    onChange={(event) => setDoneForYou(event.target.checked)}
                    disabled={busy}
                    className="mt-1 h-4 w-4 accent-[rgb(var(--tf-primary))]"
                  />
                  <span>
                    <span className="font-semibold text-ink">Set this up for me</span>
                    <span className="mt-0.5 block text-xs text-muted">We’ll generate a one-time password that you must change at first sign-in.</span>
                  </span>
                </label>
              )}

              {!doneForYou && (
                <>
                  <div>
                    <Label htmlFor="owner-password">Password</Label>
                    <div className="mt-1.5 flex gap-2">
                      <Input id="owner-password" name="new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={10} required disabled={busy} />
                      <Button type="button" variant="secondary" onClick={() => setShowPassword((value) => !value)} disabled={busy} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                        {showPassword ? 'Hide' : 'Show'}
                      </Button>
                    </div>
                    <p className={`mt-1 text-xs ${passwordLooksReady ? 'text-success' : 'text-muted'}`} aria-live="polite">
                      {passwordLooksReady ? 'Password meets the requirements.' : 'Use at least 10 characters; avoid common passwords, your name or email, and “dineloop”.'}
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="confirm-password">Confirm password</Label>
                    <Input id="confirm-password" name="confirm-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required disabled={busy} className="mt-1.5" />
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={() => { setError(''); setStage('code'); }} disabled={busy}>Back</Button>
                <Button type="submit" className="flex-1" disabled={busy || (!doneForYou && (!passwordLooksReady || password !== confirmPassword))}>
                  {busy ? 'Creating account…' : 'Create my café account'}
                </Button>
              </div>
            </form>
          )}

          {stage === 'created' && (
            <div className="space-y-5">
              {temporaryPassword ? (
                <div className="rounded-xl border border-line bg-surface p-4">
                  <p className="text-sm font-semibold text-ink">Temporary password — shown once</p>
                  <p className="mt-2 break-all rounded-lg bg-card px-3 py-2 font-mono text-lg text-ink">{temporaryPassword}</p>
                  <p className="mt-2 text-xs leading-5 text-muted">Save these details securely. You’ll be asked to change this password before continuing.</p>
                  <Button type="button" variant="secondary" className="mt-3 w-full" onClick={() => void copyLoginDetails()}>Copy login details</Button>
                </div>
              ) : (
                <p className="rounded-xl bg-success/10 p-4 text-sm text-success">Your owner account has been created and signed in.</p>
              )}
              <Button type="button" className="w-full" onClick={() => router.replace(redirectTo)}>
                {temporaryPassword ? 'Continue to change password' : 'Continue to café setup'}
              </Button>
            </div>
          )}

          {error && <p className="mt-4 rounded-lg bg-terracotta/10 px-3 py-2 text-sm text-terracotta" role="alert">{error}</p>}
        </section>

        {stage === 'code' && (
          <p className="mt-5 text-center text-sm text-muted">
            Already have an account? <Link href="/login" className="font-semibold text-forest hover:underline">Sign in</Link>
          </p>
        )}
      </div>
    </main>
  );
}
