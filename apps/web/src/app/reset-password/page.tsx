'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ResetPasswordInput, resetPasswordSchema } from '@stylehub/shared';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageTransition } from '@/components/animations/PageTransition';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError, setAccessToken, setSessionHint } from '@/lib/api-client';
import { cn } from '@/lib/utils';

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() || '';

  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: {
      token,
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    setValue('token', token);
  }, [token, setValue]);

  const passwordValue = watch('password') || '';

  const passwordChecks = [
    { label: '8+ characters', met: passwordValue.length >= 8 },
    { label: 'Uppercase letter', met: /[A-Z]/.test(passwordValue) },
    { label: 'Lowercase letter', met: /[a-z]/.test(passwordValue) },
    { label: 'Number', met: /\d/.test(passwordValue) },
  ];

  const onSubmit = async (values: ResetPasswordInput) => {
    setErrorMessage(null);
    try {
      const res = await apiClient.auth.resetPassword(values);
      setAccessToken(null);
      setSessionHint(false);
      setSuccessMessage(
        res.message ||
          'Your password has been reset. Please sign in with your new password.',
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to reset your password. The link may be invalid or expired.';
      setErrorMessage(msg);
    }
  };

  return (
    <PageTransition className="mx-auto w-full max-w-lg">
      <div className="overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-[var(--card-shadow)] sm:p-10">
        <div className="mb-7 text-center">
          <Badge variant="bronze" className="mb-3">
            Account Recovery
          </Badge>
          <h1 className="font-heading text-3xl font-bold text-ink">
            Set a New Password
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Choose a strong password to regain access to your StyleHub account.
          </p>
        </div>

        {!token ? (
          <div className="space-y-6">
            <FeedbackBanner
              type="error"
              message="This password reset link is missing a valid token. Please request a new reset link from the sign-in page."
            />
            <Link href="/login" className="block">
              <Button className="w-full" size="lg">
                <ArrowLeft className="h-4 w-4" />
                Back to Sign In
              </Button>
            </Link>
          </div>
        ) : successMessage ? (
          <div className="space-y-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <FeedbackBanner type="success" message={successMessage} />
            <p className="text-xs leading-relaxed text-ink-muted">
              For your security, all active sessions on other devices have been signed out.
            </p>
            <Link href="/login" className="block">
              <Button className="w-full" size="lg">
                Sign In with New Password
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <input type="hidden" {...register('token')} />

            {errorMessage && (
              <FeedbackBanner type="error" message={errorMessage} />
            )}

            <div className="space-y-2">
              <Label htmlFor="password">New Password</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-muted" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  className="pl-10 pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-0 top-0 grid h-11 w-11 place-items-center text-ink-muted transition-colors hover:text-ink"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-rose-500 dark:text-rose-400">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-muted" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  className="pl-10"
                  {...register('confirmPassword')}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-rose-500 dark:text-rose-400">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-elevated p-4">
              {passwordChecks.map((check) => (
                <div
                  key={check.label}
                  className={cn(
                    'flex items-center gap-1.5 text-xs',
                    check.met
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-ink-muted',
                  )}
                >
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      check.met ? 'bg-emerald-500' : 'bg-line-strong',
                    )}
                  />
                  {check.label}
                </div>
              ))}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating Password...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Reset Password
                </>
              )}
            </Button>

            <p className="pt-2 text-center text-sm text-ink-muted">
              Remembered your password?{' '}
              <Link
                href="/login"
                className="font-semibold text-accent-ink hover:text-champagne"
              >
                Back to sign in
              </Link>
            </p>
          </form>
        )}
      </div>
    </PageTransition>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-24 sm:px-6">
        <Suspense
          fallback={
            <div className="h-96 w-full max-w-lg animate-pulse rounded-3xl bg-elevated" />
          }
        >
          <ResetPasswordContent />
        </Suspense>
      </main>
    </div>
  );
}
