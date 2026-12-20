'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LockKeyhole, LogIn, UserPlus } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { sanitizeNextPath } from '@/lib/auth/redirect';

interface SessionInfo {
  authenticated: boolean;
  session: { name: string; role: string } | null;
  demoMode: boolean;
  authMode: 'local' | 'supabase';
}

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const requestedNext = sanitizeNextPath(params.get('next'));
  const demoNext = requestedNext ?? '/admin';

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');

  // Sign-in state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Sign-up state
  const [signupName, setSignupName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<SessionInfo | null>(null);

  useEffect(() => {
    void fetch('/api/auth/session', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data: SessionInfo) => setInfo(data))
      .catch(() => setInfo(null));
  }, []);

  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, next: requestedNext }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error?.message ?? 'Sign-in failed. Check your details and try again.');
        return;
      }
      const target = typeof data?.redirectTo === 'string' ? data.redirectTo : '/admin';
      router.replace(target);
      router.refresh();
    } catch {
      setError('Sign-in failed. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signUp(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: signupUsername,
          name: signupName,
          password: signupPassword,
          phone: signupPhone,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.error?.message ?? 'Account creation failed. Try again.');
        return;
      }
      const target = typeof data?.redirectTo === 'string' ? data.redirectTo : '/setup';
      router.replace(target);
      router.refresh();
    } catch {
      setError('Account creation failed. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 50% -10%, rgb(var(--tf-primary) / 0.10), transparent 70%)',
        }}
      />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Link href="/" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40" aria-label="DineLoop home">
            <Logo variant="wordmark" theme="auto" size={42} priority />
          </Link>
          <p className="text-sm text-muted">Restaurant operations, calmly run.</p>
        </div>

        <div className="rounded-card border border-line bg-card p-6 shadow-elevated sm:p-7">
          {/* Mode Switcher Tabs */}
          <div className="mb-6 flex rounded-xl bg-surface p-1 border border-line">
            <button
              type="button"
              onClick={() => { setMode('signin'); setError(''); }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'signin' ? 'bg-forest text-white shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(''); }}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'signup' ? 'bg-forest text-white shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest text-white shadow-card">
              {mode === 'signin' ? <LockKeyhole size={19} /> : <UserPlus size={19} />}
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                {mode === 'signin' ? 'Staff access' : 'New Venue Owner'}
              </p>
              <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-ink">
                {mode === 'signin' ? 'Sign in to DineLoop' : 'Create your venue account'}
              </h1>
              <p className="mt-1 text-sm text-muted">
                {mode === 'signin'
                  ? 'Manage orders, tables, menu, and kitchen from one place.'
                  : 'Set up your cafe or restaurant and start taking QR orders.'}
              </p>
            </div>
          </div>

          {info?.authenticated && info.session && mode === 'signin' && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-success/25 bg-success/10 px-3 py-2.5 text-sm text-success">
              <span>Signed in as <strong className="font-semibold">{info.session.name}</strong> ({info.session.role}).</span>
              <Link href={info.session.role === 'kitchen' ? '/kitchen' : '/admin'} className="shrink-0 font-semibold underline underline-offset-2">Open</Link>
            </div>
          )}

          {mode === 'signin' ? (
            <form className="mt-6 space-y-4" onSubmit={signIn}>
              <div>
                <Label htmlFor="username">{info?.authMode === 'supabase' ? 'Staff email' : 'Username or Email'}</Label>
                <Input
                  id="username"
                  name="username"
                  type={info?.authMode === 'supabase' ? 'email' : 'text'}
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  placeholder={info?.authMode === 'supabase' ? 'you@restaurant.com' : 'e.g. owner'}
                  required
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </div>
              {error && (
                <p role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta/10 px-3 py-2.5 text-sm text-terracotta">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                <LogIn size={16} /> {busy ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          ) : (
            <form className="mt-6 space-y-4" onSubmit={signUp}>
              <div>
                <Label htmlFor="signupName">Owner Name</Label>
                <Input
                  id="signupName"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={signupName}
                  onChange={(event) => setSignupName(event.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  required
                />
              </div>
              <div>
                <Label htmlFor="signupUsername">Work email</Label>
                <Input
                  id="signupUsername"
                  name="username"
                  type="email"
                  autoComplete="email"
                  value={signupUsername}
                  onChange={(event) => setSignupUsername(event.target.value)}
                  placeholder="you@restaurant.com"
                  required
                />
              </div>
              <div>
                <Label htmlFor="signupPhone">Phone Number</Label>
                <Input
                  id="signupPhone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={signupPhone}
                  onChange={(event) => setSignupPhone(event.target.value)}
                  placeholder="+1 (555) 019-2834"
                />
              </div>
              <div>
                <Label htmlFor="signupPassword">Password (6+ characters)</Label>
                <Input
                  id="signupPassword"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={signupPassword}
                  onChange={(event) => setSignupPassword(event.target.value)}
                  placeholder="Create a secure password"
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
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                <UserPlus size={16} /> {busy ? 'Creating account & venue…' : 'Create account & Setup Café'}
              </Button>
            </form>
          )}

          {info?.demoMode && mode === 'signin' && (
            <div className="mt-6 rounded-xl border border-line bg-surface/70 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-ink">Test accounts (local demo)</div>
                  <p className="mt-0.5 text-xs text-muted">One-click sign-in for testing.</p>
                </div>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <a className="tf-btn-primary min-h-10 justify-center px-3 py-2 text-xs" href={`/api/auth/demo-login?role=owner&next=${encodeURIComponent('/admin')}`}>
                  Admin (owner)
                </a>
                <a className="tf-btn-secondary min-h-10 justify-center px-3 py-2 text-xs" href={`/api/auth/demo-login?role=manager&next=${encodeURIComponent(demoNext)}`}>
                  Manager
                </a>
                <a className="tf-btn-secondary min-h-10 justify-center px-3 py-2 text-xs" href={`/api/auth/demo-login?role=kitchen&next=${encodeURIComponent('/kitchen')}`}>
                  Kitchen
                </a>
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
            <Link href={info?.demoMode ? '/demo' : '/'} className="font-semibold text-forestText underline underline-offset-2">
              {info?.demoMode ? 'Back to demo home' : 'Back to home'}
            </Link>
            <span className="text-right">Customers order via table QR code</span>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-surface p-8 text-sm text-muted">Loading sign-in…</main>}>
      <LoginContent />
    </Suspense>
  );
}
