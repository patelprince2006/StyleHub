'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ResendVerificationInput,
  resendVerificationSchema,
} from '@stylehub/shared';
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  MailCheck,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageTransition } from '@/components/animations/PageTransition';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { getDashboardPathForRole } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

type VerifyStatus = 'idle' | 'verifying' | 'success' | 'error';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() || '';
  const { user, refreshUser } = useAuth();

  const [status, setStatus] = useState<VerifyStatus>(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const attemptedTokenRef = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ResendVerificationInput>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: {
      email: user?.email || '',
    },
  });

  useEffect(() => {
    if (user?.email) {
      setValue('email', user.email);
    }
  }, [user?.email, setValue]);

  useEffect(() => {
    if (!token) {
      setStatus('idle');
      return;
    }
    // Guard against React StrictMode double-invoking the single-use verification endpoint
    if (attemptedTokenRef.current === token) {
      return;
    }
    attemptedTokenRef.current = token;

    let active = true;
    setStatus('verifying');
    setMessage(null);

    void (async () => {
      try {
        const res = await apiClient.auth.verifyEmail({ token });
        if (!active) return;
        setStatus('success');
        setMessage(res.message || 'Your email address has been verified.');
        if (user) {
          void refreshUser();
        }
      } catch (err) {
        if (!active) return;
        setStatus('error');
        setMessage(
          err instanceof ApiClientError
            ? err.message
            : 'This email verification link is invalid or has expired.',
        );
      }
    })();

    return () => {
      active = false;
    };
  }, [token, user, refreshUser]);

  const onResend = async (values: ResendVerificationInput) => {
    setResendError(null);
    setResendSuccess(null);
    if (!user && !values.email) {
      setResendError('Please enter your email address to receive a new verification link.');
      return;
    }
    try {
      const res = await apiClient.auth.resendVerification(
        values.email ? { email: values.email } : {},
      );
      setResendSuccess(
        res.message ||
          'If your account exists and requires verification, a verification link has been sent.',
      );
    } catch (err) {
      setResendError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to resend the verification email right now. Please try again later.',
      );
    }
  };

  return (
    <PageTransition className="mx-auto w-full max-w-lg">
      <div className="overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-[var(--card-shadow)] sm:p-10">
        <div className="mb-7 text-center">
          <Badge variant="bronze" className="mb-3">
            Email Verification
          </Badge>
          <h1 className="font-heading text-3xl font-bold text-ink">
            {status === 'success'
              ? 'Email Verified'
              : status === 'verifying'
                ? 'Verifying Your Email'
                : status === 'error'
                  ? 'Verification Failed'
                  : 'Verify Your Email'}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {status === 'verifying'
              ? 'Please wait a moment while we confirm your verification token.'
              : status === 'success'
                ? 'Your StyleHub account email is confirmed.'
                : 'Request a fresh verification link below if needed.'}
          </p>
        </div>

        {status === 'verifying' && (
          <div className="flex flex-col items-center justify-center gap-4 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-champagne/40 bg-champagne/10 text-champagne">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>
            <p className="text-sm text-ink-muted">Confirming your verification link...</p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            {message && <FeedbackBanner type="success" message={message} />}
            <Link
              href={user ? getDashboardPathForRole(user.role) : '/login'}
              className="block"
            >
              <Button className="w-full" size="lg">
                {user ? 'Go to My Dashboard' : 'Continue to Sign In'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}

        {(status === 'idle' || status === 'error') && (
          <div className="space-y-6">
            {status === 'error' && message && (
              <div className="space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-500 dark:text-rose-300">
                  <ShieldAlert className="h-7 w-7" />
                </div>
                <FeedbackBanner type="error" message={message} />
              </div>
            )}

            {resendSuccess ? (
              <div className="space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-champagne/40 bg-champagne/10 text-champagne">
                  <MailCheck className="h-7 w-7" />
                </div>
                <FeedbackBanner type="success" message={resendSuccess} />
                <p className="text-center text-xs text-ink-muted">
                  Verification links expire in 24 hours. Check your spam folder if the email does not arrive shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onResend)} className="space-y-4">
                {resendError && (
                  <FeedbackBanner type="error" message={resendError} />
                )}
                <div className="space-y-2">
                  <Label htmlFor="verify-email-input">Account Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-muted" />
                    <Input
                      id="verify-email-input"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      className="pl-10"
                      {...register('email')}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-rose-500 dark:text-rose-400">
                      {errors.email.message}
                    </p>
                  )}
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
                      Sending Link...
                    </>
                  ) : (
                    'Resend Verification Email'
                  )}
                </Button>
              </form>
            )}

            <p className="border-t border-line pt-5 text-center text-sm text-ink-muted">
              Ready to sign in?{' '}
              <Link
                href="/login"
                className="font-semibold text-accent-ink hover:text-champagne"
              >
                Go to sign in
              </Link>
            </p>
          </div>
        )}
      </div>
    </PageTransition>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-24 sm:px-6">
        <Suspense
          fallback={
            <div className="h-96 w-full max-w-lg animate-pulse rounded-3xl bg-elevated" />
          }
        >
          <VerifyEmailContent />
        </Suspense>
      </main>
    </div>
  );
}
