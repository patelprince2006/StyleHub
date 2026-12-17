'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ContactFormInput, contactFormSchema } from '@stylehub/shared';
import { Clock, Loader2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageTransition } from '@/components/animations/PageTransition';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FeedbackBanner } from '@/components/ui/toast-banner';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { useToast } from '@/providers/toast-provider';

export default function ContactPage() {
  const { toast } = useToast();
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormInput>({
    resolver: zodResolver(contactFormSchema),
  });

  const onSubmit = async (values: ContactFormInput) => {
    setStatus(null);
    try {
      const res = await apiClient.contact.submit(values);
      const msg =
        res.message ||
        'Thank you! Your inquiry has been received by our concierge team.';
      setStatus({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Inquiry Sent', message: msg });
      reset();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to send message right now. Please ensure the API server is running.';
      setStatus({ type: 'error', message: msg });
      toast({ variant: 'error', title: 'Submission Failed', message: msg });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <PageTransition>
          <div className="mb-12 max-w-2xl">
            <Badge variant="bronze" className="mb-3">
              Concierge Support
            </Badge>
            <h1 className="font-heading text-4xl font-semibold text-ink sm:text-5xl">
              Get in Touch with{' '}
              <span className="font-serif italic font-medium text-accent-ink">
                StyleHub
              </span>
            </h1>
            <p className="mt-3 text-base text-ink-muted">
              Have questions about salon verification, studio onboarding, or enterprise partnerships? Reach out to our concierge desk.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div className="rounded-3xl border border-line bg-surface p-7 shadow-[var(--card-shadow)]">
                <h2 className="font-heading text-2xl font-semibold text-ink">
                  Support Channels
                </h2>

                <div className="mt-6 space-y-5 text-sm">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      <Mail className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">Email Concierge</p>
                      <p className="text-ink-muted">concierge@stylehub.dev</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      <Phone className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">Partner Support Line</p>
                      <p className="text-ink-muted">+1 (800) 555-0199</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">Headquarters</p>
                      <p className="text-ink-muted">
                        142 Mercer Street, Suite 400, New York, NY 10012
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">Verification Hours</p>
                      <p className="text-ink-muted">Mon – Sat · 9:00 AM – 7:00 PM EST</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5 rounded-3xl border border-line bg-surface p-7 shadow-[var(--card-shadow)] sm:p-9"
              >
                <h2 className="font-heading text-2xl font-semibold text-ink">
                  Send a Message
                </h2>

                {status && (
                  <FeedbackBanner type={status.type} message={status.message} />
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" placeholder="Aria Vance" {...register('name')} />
                    {errors.name && (
                      <p className="text-xs text-rose-500 dark:text-rose-400">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="aria@example.com"
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="text-xs text-rose-500 dark:text-rose-400">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    placeholder="Salon onboarding inquiry"
                    {...register('subject')}
                  />
                  {errors.subject && (
                    <p className="text-xs text-rose-500 dark:text-rose-400">
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    placeholder="Tell us how our team can help..."
                    {...register('message')}
                  />
                  {errors.message && (
                    <p className="text-xs text-rose-500 dark:text-rose-400">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Send Inquiry
                    </>
                  )}
                </Button>
              </form>
            </div>
          </div>
        </PageTransition>
      </main>

      <Footer />
    </div>
  );
}
