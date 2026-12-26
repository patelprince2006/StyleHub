import {
  Compass,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import Link from 'next/link';
import { Reveal } from '@/components/animations/Reveal';
import { TiltCard } from '@/components/animations/TiltCard';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="flex-1 pt-24">
        <section className="relative overflow-hidden border-b border-line bg-surface py-20 sm:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(ellipse_at_top,rgba(201,164,106,0.16),transparent_70%)]"
          />
          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
            <Badge variant="bronze" className="mb-4">
              About StyleHub
            </Badge>
            <h1 className="font-heading text-4xl font-bold text-ink sm:text-5xl lg:text-6xl">
              Redefining Digital Hospitality for the{' '}
              <span className="text-accent-ink">
                Modern Grooming World
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-ink-muted sm:text-lg">
              StyleHub bridges boutique salon craftsmanship and enterprise-grade technology—uniting salon owners, master stylists, discerning guests, and platform curators in one luxury ecosystem.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-2">
            <Reveal>
              <TiltCard className="h-full rounded-3xl">
                <div className="h-full rounded-3xl border border-line bg-elevated p-8 shadow-[var(--card-shadow)] sm:p-10">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-champagne/35 bg-surface text-champagne">
                    <Target className="h-6 w-6" />
                  </div>
                  <h2 className="font-heading text-3xl font-semibold text-ink">
                    Our Mission
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                    To empower independent salons and grooming studios with verified digital storefronts, structured team management, and refined client onboarding—without sacrificing their bespoke human artistry.
                  </p>
                </div>
              </TiltCard>
            </Reveal>

            <Reveal delay={0.05}>
              <TiltCard className="h-full rounded-3xl">
                <div className="h-full rounded-3xl border border-line bg-elevated p-8 shadow-[var(--card-shadow)] sm:p-10">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-champagne/35 bg-surface text-champagne">
                    <Compass className="h-6 w-6" />
                  </div>
                  <h2 className="font-heading text-3xl font-semibold text-ink">
                    Our Vision
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                    To build the industry&apos;s most trusted AI-assisted salon platform where verified studios thrive, stylists showcase their craft, and clients discover personalized care tailored to their identity.
                  </p>
                </div>
              </TiltCard>
            </Reveal>
          </div>

          <div className="mt-20">
            <Reveal>
              <h2 className="text-center font-heading text-3xl font-semibold text-ink sm:text-4xl">
                Built for Every Role in Your Salon Journey
              </h2>
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: <Sparkles className="h-5 w-5" />,
                  title: 'For Customers',
                  points: [
                    'Verified salon listings with transparent INR pricing',
                    'Nearby GPS discovery & saved favourite studios',
                    'Instant slot booking, AI face analysis & virtual try-on',
                  ],
                },
                {
                  icon: <ShieldCheck className="h-5 w-5" />,
                  title: 'For Salon Owners',
                  points: [
                    'Structured verification & multi-branch studio management',
                    'Live schedules, holidays, memberships & Razorpay checkout',
                    'Dedicated staff onboarding & role-based workspace access',
                  ],
                },
                {
                  icon: <HeartHandshake className="h-5 w-5" />,
                  title: 'For Stylists & Teams',
                  points: [
                    'Showcase years of experience, portfolio & specialization',
                    'Clean workspace tied strictly to your salon branch',
                    'Live personal schedules, leave tracking & walk-in queues',
                  ],
                },
              ].map((benefit, idx) => (
                <Reveal key={benefit.title} delay={idx * 0.05}>
                  <div className="h-full rounded-3xl border border-line bg-surface p-7 shadow-[var(--card-shadow)]">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                      {benefit.icon}
                    </div>
                    <h3 className="font-heading text-2xl font-semibold text-ink">
                      {benefit.title}
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm text-ink-muted">
                      {benefit.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-champagne" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <div className="mt-16 text-center">
            <Link href="/register">
              <Button size="lg" className="rounded-full px-8">
                Join StyleHub Today
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
