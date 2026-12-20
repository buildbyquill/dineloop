'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams, useNavigate } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { cn } from '@/lib/utils';

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(8, 'Current password is required'),
  newPassword: z.string()
    .min(10, 'Password must be at least 10 characters')
    .refine(
      (val) => !val.toLowerCase().includes('dineloop'),
      'Password must not contain "dineloop"'
    )
    .refine(
      (val) => /[A-Z]/.test(val) && /[a-z]/.test(val) && /\d/.test(val),
      'Password must contain uppercase, lowercase, and number'
    ),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type ChangePasswordFormValues = z.infer<typeof ChangePasswordSchema>;

export default function ChangePasswordPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { redirect } = enforcePasswordChange();
  
  // If not in must-change-password mode, redirect to home
  if (!redirect && pathname === '/account/password') {
    const navigate = useNavigate();
    navigate('/');
    return null;
  }

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If this is a fresh load (no form state), show the form
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(ChangePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    // Check if we need to redirect on page load
    if (redirect && pathname === '/account/password') {
      // Redirect handled by the enforcement check above
    }
  }, [redirect, pathname]);

  const onSubmit = async (data: ChangePasswordFormValues) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/password/change', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
        }),
      });
      const result = await response.json();
      
      if (!response.ok) {
        setError(result.error ?? 'Failed to change password');
        setBusy(false);
        return;
      }
      
      // Password changed successfully, clear the mustChangePassword flag
      // and redirect to home
      const navigate = useNavigate();
      navigate('/');
    } catch (err) {
      setError('Failed to change password. Please try again.');
      setBusy(false);
    }
  };

  // If mustChangePassword is set, we must show the form
  if (redirect) {
    return (
      <div className="min-h-screen bg-surface px-4 py-10">
        <div className="relative w-full max-w-md">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <h1 className="text-2xl font-semibold text-ink">
              Change your password
            </h1>
            <p className="text-muted">
              You must change your password before accessing DineLoop.
            </p>
          </div>

          <div className="rounded-card border border-line bg-card p-6 shadow-elevated sm:p-7">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {error && (
                <p role="alert" className="rounded-xl border border-terracotta/30 bg-terracotta/10 px-3 py-2.5 text-sm text-terracotta">
                  {error}
                </p>
              )}

              <div>
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  name="currentPassword"
                  {...register('currentPassword')}
                  type="password"
                  placeholder="Enter your current password"
                  required
                />
                {errors.currentPassword && (
                  <p className="text-sm text-terracotta mt-1">{errors.currentPassword.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  name="newPassword"
                  {...register('newPassword')}
                  type="password"
                  placeholder="Enter new password (10+ chars, no 'dineloop')"
                  required
                />
                {errors.newPassword && (
                  <p className="text-sm text-terracotta mt-1">{errors.newPassword.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  {...register('confirmPassword')}
                  type="password"
                  placeholder="Confirm new password"
                  required
                />
                {errors.confirmPassword && (
                  <p className="text-sm text-terracotta mt-1">{errors.confirmPassword.message}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? 'Changing…' : 'Change Password'}
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // If not in must-change mode but somehow on this page, redirect
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/');
  }, [navigate]);

  return null;
}
