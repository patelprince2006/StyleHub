'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  PublicRegisterInput,
  publicRegisterSchema,
  UserRole,
} from '@stylehub/shared';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { FieldErrors, useForm } from 'react-hook-form';
import { PageTransition } from '@/components/animations/PageTransition';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { ApiClientError } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const STEPS = [
  { id: 1, label: 'Account Type' },
  { id: 2, label: 'Identity' },
  { id: 3, label: 'Security' },
];

function RegisterFormContent() {
  const searchParams = useSearchParams();
  const { register: registerAccount } = useAuth();
  const { toast } = useToast();

  const initialRole =
    searchParams.get('role') === UserRole.SALON_OWNER
      ? UserRole.SALON_OWNER
      : UserRole.CUSTOMER;

  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    trigger,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PublicRegisterInput>({
    resolver: zodResolver(publicRegisterSchema),
    mode: 'onTouched',
    defaultValues: {
      role: initialRole,
      acceptTerms: undefined,
    },
  });

  useEffect(() => {
    setValue('role', initialRole);
  }, [initialRole, setValue]);

  const selectedRole = watch('role');
  const passwordValue = watch('password') || '';

  const handleNextStep = async () => {
    setErrorMessage(null);
    if (step === 1) {
      const ok = await trigger('role');
      if (ok) setStep(2);
    } else if (step === 2) {
      const ok = await trigger(['name', 'phone', 'email']);
      if (ok) setStep(3);
    }
  };

  const onInvalid = (fieldErrors: FieldErrors<PublicRegisterInput>) => {
    const firstMsg =
      fieldErrors.role?.message ||
      fieldErrors.name?.message ||
      fieldErrors.phone?.message ||
      fieldErrors.email?.message ||
      fieldErrors.password?.message ||
      fieldErrors.confirmPassword?.message ||
      fieldErrors.acceptTerms?.message ||
      'Please complete all required fields.';

    setErrorMessage(firstMsg);
    toast({ variant: 'error', title: 'Check Registration Details', message: firstMsg });

    if (fieldErrors.role) {
      setStep(1);
    } else if (fieldErrors.name || fieldErrors.phone || fieldErrors.email) {
      setStep(2);
    } else {
      setStep(3);
    }
  };

  const onSubmit = async (values: PublicRegisterInput) => {
    setErrorMessage(null);
    try {
      const user = await registerAccount(values);
      toast({
        variant: 'success',
        title: 'Account Created',
        message: `Welcome to StyleHub, ${user.name}! Check your inbox to verify your email address.`,
      });
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Registration failed. Please check your details and try again.';
      setErrorMessage(msg);
      toast({ variant: 'error', title: 'Registration Error', message: msg });
    }
  };

  const passwordChecks = [
    { label: '8+ characters', met: passwordValue.length >= 8 },
    { label: 'Uppercase letter', met: /[A-Z]/.test(passwordValue) },
    { label: 'Lowercase letter', met: /[a-z]/.test(passwordValue) },
    { label: 'Number', met: /\d/.test(passwordValue) },
  ];

  return (
    <PageTransition className="mx-auto w-full max-w-3xl">
      <div className="overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-[var(--card-shadow)] sm:p-10">
        <div className="mb-8 text-center">
          <Badge variant="bronze" className="mb-3">
            Guided Onboarding
          </Badge>
          <h1 className="font-heading text-3xl font-bold text-ink sm:text-4xl">
            Create Your{' '}
            <span className="text-accent-ink">
              StyleHub
            </span>{' '}
            Account
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Customers and Salon Owners register here. Stylists are provisioned directly by their salon owner.
          </p>
        </div>

        {/* Multi-Step Progress Indicator */}
        <div className="mb-9">
          <div className="relative mx-auto flex max-w-md items-center justify-between">
            <div className="absolute left-0 right-0 top-4 h-0.5 bg-line" />
            <motion.div
              className="absolute left-0 top-4 h-0.5 w-full origin-left transform-gpu bg-gradient-to-r from-[#C9A46A] to-[#E8D4B0] will-change-transform"
              animate={{ scaleX: (step - 1) / (STEPS.length - 1) }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            />

            {STEPS.map((item) => {
              const completed = step > item.id;
              const current = step === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id < step) setStep(item.id);
                  }}
                  className="relative z-10 flex flex-col items-center gap-2"
                >
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold transition-all',
                      completed
                        ? 'border-champagne bg-champagne text-[#08090D]'
                        : current
                          ? 'border-champagne bg-elevated text-accent-ink shadow-[0_0_16px_rgba(201,164,106,0.28)]'
                          : 'border-line-strong bg-surface text-ink-muted',
                    )}
                  >
                    {completed ? <Check className="h-4 w-4" /> : item.id}
                  </div>
                  <span
                    className={cn(
                      'text-[11px] font-medium uppercase tracking-[0.14em]',
                      current || completed ? 'text-accent-ink' : 'text-ink-muted',
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {errorMessage && (
          <FeedbackBanner type="error" message={errorMessage} className="mb-6" />
        )}

        <form
          onSubmit={handleSubmit(onSubmit, onInvalid)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && step < 3) {
              e.preventDefault();
              void handleNextStep();
            }
          }}
        >
          <div className={cn('space-y-6', step !== 1 && 'hidden')}>
            <div className="grid gap-4 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() =>
                      setValue('role', UserRole.CUSTOMER, { shouldValidate: true })
                    }
                    className={cn(
                      'group flex flex-col items-start rounded-2xl border p-6 text-left transition-colors',
                      selectedRole === UserRole.CUSTOMER
                        ? 'border-champagne bg-elevated shadow-[0_10px_28px_rgba(201,164,106,0.12)]'
                        : 'border-line bg-canvas hover:border-line-strong',
                    )}
                  >
                    <div
                      className={cn(
                        'mb-4 flex h-12 w-12 items-center justify-center rounded-xl border transition-colors',
                        selectedRole === UserRole.CUSTOMER
                          ? 'border-champagne/45 bg-champagne/15 text-accent-ink'
                          : 'border-line bg-elevated text-ink-muted',
                      )}
                    >
                      <User className="h-5 w-5" />
                    </div>
                    <h3 className="font-heading text-xl font-semibold text-ink">
                      Customer
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      Save your location, explore AI style blueprints, and book verified salons near you.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setValue('role', UserRole.SALON_OWNER, { shouldValidate: true })
                    }
                    className={cn(
                      'group flex flex-col items-start rounded-2xl border p-6 text-left transition-colors',
                      selectedRole === UserRole.SALON_OWNER
                        ? 'border-champagne bg-elevated shadow-[0_10px_28px_rgba(201,164,106,0.12)]'
                        : 'border-line bg-canvas hover:border-line-strong',
                    )}
                  >
                    <div
                      className={cn(
                        'mb-4 flex h-12 w-12 items-center justify-center rounded-xl border transition-colors',
                        selectedRole === UserRole.SALON_OWNER
                          ? 'border-champagne/45 bg-champagne/15 text-accent-ink'
                          : 'border-line bg-elevated text-ink-muted',
                      )}
                    >
                      <Building2 className="h-5 w-5" />
                    </div>
                    <h3 className="font-heading text-xl font-semibold text-ink">
                      Salon Owner
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      Register your studio, upload branding &amp; hours, submit for verification, and onboard stylists.
                    </p>
                  </button>
                </div>

                <div className="flex justify-end">
                  <Button type="button" size="lg" onClick={handleNextStep}>
                    Continue as{' '}
                    {selectedRole === UserRole.SALON_OWNER ? 'Salon Owner' : 'Customer'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
          </div>

          <div className={cn('space-y-5', step !== 2 && 'hidden')}>
            <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      placeholder="Priya Sharma"
                      {...register('name')}
                    />
                    {errors.name && (
                      <p className="text-xs text-rose-500 dark:text-rose-400">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+91 98200 12345"
                      {...register('phone')}
                    />
                    {errors.phone && (
                      <p className="text-xs text-rose-500 dark:text-rose-400">
                        {errors.phone.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="priya@example.com"
                    {...register('email')}
                  />
                  {errors.email && (
                    <p className="text-xs text-rose-500 dark:text-rose-400">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button type="button" size="lg" onClick={handleNextStep}>
                    Next: Security
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
          </div>

          <div className={cn('space-y-5', step !== 3 && 'hidden')}>
            <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Create strong password"
                        className="pr-10"
                        {...register('password')}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-3 text-ink-muted hover:text-ink"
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
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <Input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Re-enter password"
                      {...register('confirmPassword')}
                    />
                    {errors.confirmPassword && (
                      <p className="text-xs text-rose-500 dark:text-rose-400">
                        {errors.confirmPassword.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Live Password Strength Indicators */}
                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-elevated p-4 sm:grid-cols-4">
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

                <div className="space-y-1.5">
                  <label className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/70 p-4 text-sm text-ink-muted">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 rounded border-line-strong accent-[#C9A46A]"
                      {...register('acceptTerms')}
                    />
                    <span>
                      I agree to the{' '}
                      <Link href="/terms" className="text-accent-ink underline">
                        Terms of Service
                      </Link>{' '}
                      and{' '}
                      <Link href="/privacy" className="text-accent-ink underline">
                        Privacy Policy
                      </Link>
                      , and confirm that all registration details provided are accurate.
                    </span>
                  </label>
                  {errors.acceptTerms && (
                    <p className="text-xs text-rose-500 dark:text-rose-400">
                      {errors.acceptTerms.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(2)}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="flex-1 sm:flex-initial"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating Account...
                      </>
                    ) : selectedRole === UserRole.SALON_OWNER ? (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Create Salon Owner Account
                      </>
                    ) : (
                      'Create Customer Account'
                    )}
                  </Button>
                </div>
          </div>
        </form>

        <p className="mt-8 border-t border-line pt-6 text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-accent-ink hover:text-champagne"
          >
            Sign in
          </Link>
        </p>
      </div>
    </PageTransition>
  );
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-24 sm:px-6">
        <Suspense
          fallback={
            <div className="h-96 w-full max-w-3xl animate-pulse rounded-3xl bg-elevated" />
          }
        >
          <RegisterFormContent />
        </Suspense>
      </main>
    </div>
  );
}
