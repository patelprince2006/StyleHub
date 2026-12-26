'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ContactFormInput, contactFormSchema } from '@stylehub/shared';
import { Clock, Loader2, Mail, MapPin, Phone, Send, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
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
import { siteConfig } from '@/lib/site-config';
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
        'Thank you! Your inquiry has been received by our support team.';
      setStatus({ type: 'success', message: msg });
      toast({ variant: 'success', title: 'Inquiry Sent', message: msg });
      reset();
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Unable to send your message right now. Please try again in a moment.';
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
              Customer &amp; Partner Support
            </Badge>
            <h1 className="font-heading text-4xl font-bold text-ink sm:text-5xl">
              Get in Touch with{' '}
              <span className="text-accent-ink">
                {siteConfig.brandName}
              </span>
            </h1>
            <p className="mt-3 text-base text-ink-muted">
              Have questions about bookings, salon verification, studio onboarding, or privacy requests? Reach out to our support team.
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
                      <p className="font-semibold text-ink">Email Support</p>
                      <a
                        href={`mailto:${siteConfig.supportEmail}`}
                        className="text-ink-muted transition-colors hover:text-accent-ink"
                      >
                        {siteConfig.supportEmail}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      <Phone className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">Support Helpline</p>
                      <a
                        href={siteConfig.supportPhoneHref}
                        className="text-ink-muted transition-colors hover:text-accent-ink"
                      >
                        {siteConfig.supportPhone}
                      </a>
                      <p className="mt-0.5 text-xs text-ink-muted/80">
                        India (+91) calls &amp; partner queries
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">Office Address</p>
                      <p className="text-ink-muted">
                        {siteConfig.businessAddress}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      <Clock className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">Support Hours</p>
                      <p className="text-ink-muted">{siteConfig.supportHours}</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 border-t border-line pt-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">Data &amp; Grievance Desk</p>
                      <p className="text-ink-muted">
                        {siteConfig.grievanceOfficerName} ·{' '}
                        <a
                          href={`mailto:${siteConfig.grievanceEmail}`}
                          className="text-accent-ink hover:underline"
                        >
                          {siteConfig.grievanceEmail}
                        </a>
                      </p>
                      <Link
                        href="/privacy#grievance"
                        className="mt-1 inline-block text-xs text-accent-ink hover:underline"
                      >
                        View DPDP Act grievance details &rarr;
                      </Link>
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
                    <Input id="name" placeholder="Rohan Verma" {...register('name')} />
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
                      placeholder="rohan@example.com"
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
                    placeholder="Salon onboarding inquiry (+91 98200 12345)"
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
                    placeholder="Share your query and optional +91 callback number..."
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
