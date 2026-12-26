'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ForgotPasswordInput,
  forgotPasswordSchema,
  LoginInput,
  loginSchema,
} from '@stylehub/shared';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Scissors,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageTransition } from '@/components/animations/PageTransition';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const OAUTH_ENABLED = process.env.NEXT_PUBLIC_OAUTH_ENABLED === 'true';
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [forgotSuccessMessage, setForgotSuccessMessage] = useState<string | null>(null);
  const [forgotErrorMessage, setForgotErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const {
    register: registerForgot,
    handleSubmit: handleForgotSubmit,
    reset: resetForgotForm,
    formState: { errors: forgotErrors, isSubmitting: isForgotSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: LoginInput) => {
    setErrorMessage(null);
    try {
      const user = await login(values);
      toast({
        variant: 'success',
        title: 'Welcome back',
        message: `Signed in as ${user.name}. Redirecting to your workspace...`,
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to sign in. Please verify your credentials and try again.';
      setErrorMessage(msg);
      toast({ variant: 'error', title: 'Authentication Failed', message: msg });
    }
  };

  const onForgotSubmit = async (values: ForgotPasswordInput) => {
    setForgotErrorMessage(null);
    try {
      const res = await apiClient.auth.forgotPassword(values);
      setForgotSuccessMessage(
        res.message ||
          'If an account exists for that email address, we have sent password reset instructions.',
      );
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to submit your request right now. Please try again shortly.';
      setForgotErrorMessage(msg);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-24 sm:px-6 lg:px-8">
        <PageTransition className="w-full max-w-5xl">
          <div className="grid overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--card-shadow)] lg:grid-cols-12">
            {/* Left Split Showcase (Dark editorial photo card) */}
            <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-[#08090D] p-10 lg:col-span-5 lg:flex">
              <img
                src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1000&q=80"
                alt="Luxury salon studio interior"
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/75 to-[#08090D]/60" />

              <div className="relative z-10 space-y-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#C9A46A]/40 bg-[#171A23]/90 text-[#C9A46A]">
                  <Scissors className="h-5 w-5" />
                </div>
                <Badge className="border-[#C9A46A]/40 bg-[#C9A46A]/15 text-[#E8D4B0]">
                  Role-Routed Access
                </Badge>
                <h2 className="font-heading text-3xl font-semibold leading-tight text-[#F8F7F4]">
                  Enter Your{' '}
                  <span className="text-[#E8D4B0]">
                    Private Atelier
                  </span>
                </h2>
                <p className="text-sm leading-relaxed text-[#D4D4D8]">
                  Sign in with your StyleHub credentials. Customers, Salon Owners, Stylists, and Platform Administrators are routed automatically to their dedicated workspace.
                </p>
              </div>

              <div className="relative z-10 space-y-3 rounded-2xl border border-white/15 bg-[#11131A]/90 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#E8D4B0]">
                  <ShieldCheck className="h-4 w-4 text-[#C9A46A]" />
                  <span>Protected Session Security</span>
                </div>
                <p className="text-xs leading-relaxed text-[#A5A5AC]">
                  Safeguarded with encrypted sessions, modern password hashing, and strict role-based workspace isolation.
                </p>
              </div>
            </div>

            {/* Right Login Form */}
            <div className="min-w-0 bg-surface p-5 sm:p-11 lg:col-span-7">
              <div className="mb-8">
                <span className="section-label">
                  Member Access
                </span>
                <h1 className="mt-2 font-heading text-3xl font-bold text-ink">
                  Sign In to StyleHub
                </h1>
                <p className="mt-1.5 text-sm text-ink-muted">
                  Enter your registered email and password to continue.
                </p>
              </div>

              {errorMessage && (
                <FeedbackBanner
                  type="error"
                  message={errorMessage}
                  className="mb-6"
                />
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-muted" />
                    <Input
                      id="email"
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

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Dialog
                      onOpenChange={(open) => {
                        if (!open) {
                          setForgotSuccessMessage(null);
                          setForgotErrorMessage(null);
                          resetForgotForm();
                        }
                      }}
                    >
                      <DialogTrigger asChild>
                        <button
                          type="button"
                          className="text-xs font-medium text-champagne transition-colors hover:text-accent-ink"
                        >
                          Forgot password?
                        </button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Reset Your Password</DialogTitle>
                          <DialogDescription>
                            Enter the email address associated with your StyleHub account and we&apos;ll send you a single-use password reset link.
                          </DialogDescription>
                        </DialogHeader>
                        {forgotSuccessMessage ? (
                          <div className="space-y-4">
                            <FeedbackBanner type="success" message={forgotSuccessMessage} />
                            <p className="text-xs text-ink-muted">
                              The reset link expires in 1 hour. Be sure to check your spam folder if you don&apos;t see it right away.
                            </p>
                          </div>
                        ) : (
                          <form
                            onSubmit={(e) => {
                              e.stopPropagation();
                              void handleForgotSubmit(onForgotSubmit)(e);
                            }}
                            className="space-y-4"
                          >
                            {forgotErrorMessage && (
                              <FeedbackBanner type="error" message={forgotErrorMessage} />
                            )}
                            <div className="space-y-2">
                              <Label htmlFor="forgot-email">Account Email</Label>
                              <Input
                                id="forgot-email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                {...registerForgot('email')}
                              />
                              {forgotErrors.email && (
                                <p className="text-xs text-rose-500 dark:text-rose-400">
                                  {forgotErrors.email.message}
                                </p>
                              )}
                            </div>
                            <Button
                              type="submit"
                              className="w-full"
                              disabled={isForgotSubmitting}
                            >
                              {isForgotSubmitting ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  Sending Reset Link...
                                </>
                              ) : (
                                'Send Reset Link'
                              )}
                            </Button>
                          </form>
                        )}
                      </DialogContent>
                    </Dialog>
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-muted" />
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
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

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Authenticating...
                    </>
                  ) : (
                    <>
                      Sign In to Workspace
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              {OAUTH_ENABLED && (
                <div className="mt-7 space-y-3 border-t border-line pt-6">
                  <div className="text-xs text-ink-muted">Or continue with</div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { id: 'google', label: 'Continue with Google' },
                      { id: 'apple', label: 'Continue with Apple' },
                    ].map((provider) => (
                      <a
                        key={provider.id}
                        href={`${API_BASE_URL}/auth/oauth/${provider.id}`}
                        className="flex h-10 items-center justify-center rounded-xl border border-line bg-elevated px-3 text-xs font-medium text-ink transition-colors hover:border-champagne/60 hover:bg-surface"
                      >
                        {provider.label}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-7 text-center text-sm text-ink-muted">
                New to StyleHub?{' '}
                <Link
                  href="/register"
                  className="font-semibold text-accent-ink transition-colors hover:text-champagne"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </PageTransition>
      </main>
    </div>
  );
}
