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
    <div className="flex min-h-screen flex-col bg-[#08090D] text-[#F8F7F4]">
      <Navbar />

      <main className="flex-1 pt-24">
        <section className="relative overflow-hidden border-b border-white/10 bg-[#11131A] py-20 sm:py-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(ellipse_at_top,rgba(201,164,106,0.16),transparent_70%)]"
          />
          <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
            <Badge variant="bronze" className="mb-4">
              About StyleHub
            </Badge>
            <h1 className="font-heading text-4xl font-semibold text-[#F8F7F4] sm:text-5xl lg:text-6xl">
              Redefining Digital Hospitality for the{' '}
              <span className="font-serif italic font-medium text-[#E8D4B0]">
                Modern Grooming World
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-[#A5A5AC] sm:text-lg">
              StyleHub bridges boutique salon craftsmanship and enterprise-grade technology—uniting salon owners, master stylists, discerning guests, and platform curators in one luxury ecosystem.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-2">
            <Reveal>
              <TiltCard maxTilt={5} className="h-full rounded-3xl">
                <div className="h-full rounded-3xl border border-white/10 bg-[#171A23] p-8 sm:p-10">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C9A46A]/35 bg-[#08090D] text-[#C9A46A]">
                    <Target className="h-6 w-6" />
                  </div>
                  <h2 className="font-heading text-3xl font-semibold text-[#F8F7F4]">
                    Our Mission
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#A5A5AC] sm:text-base">
                    To empower independent salons and grooming studios with verified digital storefronts, structured team management, and refined client onboarding—without sacrificing their bespoke human artistry.
                  </p>
                </div>
              </TiltCard>
            </Reveal>

            <Reveal delay={0.08}>
              <TiltCard maxTilt={5} className="h-full rounded-3xl">
                <div className="h-full rounded-3xl border border-white/10 bg-[#171A23] p-8 sm:p-10">
                  <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#C9A46A]/35 bg-[#08090D] text-[#C9A46A]">
                    <Compass className="h-6 w-6" />
                  </div>
                  <h2 className="font-heading text-3xl font-semibold text-[#F8F7F4]">
                    Our Vision
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#A5A5AC] sm:text-base">
                    To build the industry&apos;s most trusted AI-assisted salon platform where verified studios thrive, stylists showcase their craft, and clients discover personalized care tailored to their identity.
                  </p>
                </div>
              </TiltCard>
            </Reveal>
          </div>

          <div className="mt-20">
            <Reveal>
              <h2 className="text-center font-heading text-3xl font-semibold text-[#F8F7F4] sm:text-4xl">
                Platform Architecture Across Every Role
              </h2>
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                {
                  icon: <Sparkles className="h-5 w-5" />,
                  title: 'For Customers',
                  points: [
                    'Verified, trusted salon profiles only',
                    'Saved addresses & location preferences',
                    'Prepared for Phase 2 booking & AI styling',
                  ],
                },
                {
                  icon: <ShieldCheck className="h-5 w-5" />,
                  title: 'For Salon Owners',
                  points: [
                    'Structured verification & studio branding',
                    'Weekly business hour & contact controls',
                    'Dedicated staff onboarding & role isolation',
                  ],
                },
                {
                  icon: <HeartHandshake className="h-5 w-5" />,
                  title: 'For Stylists & Teams',
                  points: [
                    'Showcase years of experience & specialization',
                    'Clean workspace tied strictly to your studio',
                    'Ready for Phase 2 personal schedules & queues',
                  ],
                },
              ].map((benefit, idx) => (
                <Reveal key={benefit.title} delay={idx * 0.08}>
                  <div className="h-full rounded-3xl border border-white/10 bg-[#11131A] p-7">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[#C9A46A]/35 bg-[#171A23] text-[#C9A46A]">
                      {benefit.icon}
                    </div>
                    <h3 className="font-heading text-2xl font-semibold text-[#F8F7F4]">
                      {benefit.title}
                    </h3>
                    <ul className="mt-4 space-y-2.5 text-sm text-[#A5A5AC]">
                      {benefit.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9A46A]" />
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
