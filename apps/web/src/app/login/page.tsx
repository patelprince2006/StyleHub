'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LoginInput, loginSchema } from '@stylehub/shared';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Scissors,
  ShieldCheck,
  Sparkles,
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
import { ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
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

  return (
    <div className="flex min-h-screen flex-col bg-[#08090D] text-[#F8F7F4]">
      <Navbar />

      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-24 sm:px-6 lg:px-8">
        <PageTransition className="w-full max-w-5xl">
          <div className="grid overflow-hidden rounded-3xl border border-white/10 bg-[#11131A] shadow-[0_30px_100px_rgba(0,0,0,0.65)] lg:grid-cols-12">
            {/* Left Split Showcase */}
            <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/10 bg-[#08090D] p-10 lg:col-span-5 lg:flex">
              <img
                src="https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=1000&q=80"
                alt="Luxury dark salon studio interior"
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/75 to-[#08090D]/60" />

              <div className="relative z-10 space-y-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#C9A46A]/40 bg-[#171A23]/90 text-[#C9A46A]">
                  <Scissors className="h-5 w-5" />
                </div>
                <Badge variant="bronze">Role-Routed Access</Badge>
                <h2 className="font-heading text-3xl font-semibold leading-tight text-[#F8F7F4]">
                  Enter Your{' '}
                  <span className="font-serif italic font-medium text-[#E8D4B0]">
                    Private Atelier
                  </span>
                </h2>
                <p className="text-sm leading-relaxed text-[#A5A5AC]">
                  Sign in with your StyleHub credentials. Customers, Salon Owners, Stylists, and Platform Administrators are routed automatically to their dedicated workspace.
                </p>
              </div>

              <div className="relative z-10 space-y-3 rounded-2xl border border-white/10 bg-[#11131A]/85 p-5 backdrop-blur-md">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#E8D4B0]">
                  <ShieldCheck className="h-4 w-4 text-[#C9A46A]" />
                  <span>JWT &amp; HttpOnly Session Security</span>
                </div>
                <p className="text-xs leading-relaxed text-[#A5A5AC]">
                  Protected by rotating refresh tokens, Argon2 password hashing, and strict role-based isolation.
                </p>
              </div>
            </div>

            {/* Right Login Form */}
            <div className="bg-[#11131A] p-7 sm:p-11 lg:col-span-7">
              <div className="mb-8">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C9A46A]">
                  Member Access
                </span>
                <h1 className="mt-2 font-heading text-3xl font-semibold text-[#F8F7F4]">
                  Sign In to StyleHub
                </h1>
                <p className="mt-1.5 text-sm text-[#A5A5AC]">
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
                    <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#A5A5AC]" />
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
                    <p className="text-xs text-rose-400">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Dialog
                      onOpenChange={(open) => {
                        if (!open) {
                          setForgotSent(false);
                          setForgotEmail('');
                        }
                      }}
                    >
                      <DialogTrigger asChild>
                        <button
                          type="button"
                          className="text-xs font-medium text-[#C9A46A] transition-colors hover:text-[#E8D4B0]"
                        >
                          Forgot password?
                        </button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Password Recovery</DialogTitle>
                          <DialogDescription>
                            UI Preview: Automated email password reset delivery activates alongside notification services in Phase 3.
                          </DialogDescription>
                        </DialogHeader>
                        {forgotSent ? (
                          <FeedbackBanner
                            type="info"
                            message={`Password reset instructions UI preview triggered for ${forgotEmail}. Contact an administrator for manual credential resets in Phase 1.`}
                          />
                        ) : (
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="forgot-email">Account Email</Label>
                              <Input
                                id="forgot-email"
                                type="email"
                                value={forgotEmail}
                                onChange={(e) => setForgotEmail(e.target.value)}
                                placeholder="you@example.com"
                              />
                            </div>
                            <Button
                              type="button"
                              className="w-full"
                              disabled={!forgotEmail.includes('@')}
                              onClick={() => setForgotSent(true)}
                            >
                              Request Reset Link (UI Preview)
                            </Button>
                          </div>
                        )}
                      </DialogContent>
                    </Dialog>
                  </div>

                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[#A5A5AC]" />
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
                      className="absolute right-3 top-3 text-[#A5A5AC] transition-colors hover:text-[#F8F7F4]"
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
                    <p className="text-xs text-rose-400">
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

              {/* Social Sign-In Preview Notice (Explicitly marked unavailable in Phase 1) */}
              <div className="mt-7 space-y-3 border-t border-white/10 pt-6">
                <div className="flex items-center justify-between text-xs text-[#A5A5AC]">
                  <span>Social OAuth Providers</span>
                  <span className="inline-flex items-center gap-1 text-[#C9A46A]">
                    <Sparkles className="h-3 w-3" />
                    Unconfigured · Coming Phase 2
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {['Continue with Google', 'Continue with Apple'].map((label) => (
                    <button
                      key={label}
                      type="button"
                      disabled
                      title="OAuth providers are not configured in this Phase 1 release"
                      className="flex h-10 cursor-not-allowed items-center justify-center rounded-xl border border-white/10 bg-[#171A23]/60 px-3 text-xs font-medium text-[#A5A5AC]/60"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-7 text-center text-sm text-[#A5A5AC]"
              >
                New to StyleHub?{' '}
                <Link
                  href="/register"
                  className="font-semibold text-[#E8D4B0] transition-colors hover:text-[#C9A46A]"
                >
                  Create an account
                </Link>
              </motion.p>
            </div>
          </div>
        </PageTransition>
      </main>
    </div>
  );
}
