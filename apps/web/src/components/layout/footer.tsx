import {
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Scissors,
  Twitter,
} from 'lucide-react';
import Link from 'next/link';

export function Footer({ showWordmark = false }: { showWordmark?: boolean }) {
  return (
    <footer className="border-t border-line bg-canvas text-ink-muted">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-5 lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-champagne/40 bg-elevated text-champagne">
                <Scissors className="h-5 w-5" />
              </div>
              <div>
                <p className="font-heading text-xl font-semibold text-ink">
                  StyleHub
                </p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-champagne">
                  AI Salon &amp; Grooming Platform
                </p>
              </div>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
              Uniting discerning clients, verified luxury salons, master stylists, and next-generation grooming intelligence under one architectural platform.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {[
                { label: 'Instagram', href: 'https://instagram.com', icon: <Instagram className="h-4 w-4" /> },
                { label: 'Twitter', href: 'https://x.com', icon: <Twitter className="h-4 w-4" /> },
                { label: 'LinkedIn', href: 'https://linkedin.com', icon: <Linkedin className="h-4 w-4" /> },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted transition-colors hover:border-champagne/50 hover:text-accent-ink"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Explore & Services */}
          <div className="lg:col-span-2">
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="transition-colors hover:text-ink">
                  About
                </Link>
              </li>
              <li>
                <Link href="/salons" className="transition-colors hover:text-ink">
                  Explore Salons
                </Link>
              </li>
              <li>
                <Link href="/book" className="transition-colors hover:text-ink">
                  Book Appointment
                </Link>
              </li>
              <li>
                <Link href="/#popular-services" className="transition-colors hover:text-ink">
                  Popular Services
                </Link>
              </li>
              <li>
                <Link href="/#products" className="transition-colors hover:text-ink">
                  Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Access */}
          <div className="lg:col-span-3">
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink">
              Legal &amp; Onboarding
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/register" className="transition-colors hover:text-ink">
                  Customer Registration
                </Link>
              </li>
              <li>
                <Link
                  href="/register?role=SALON_OWNER"
                  className="transition-colors hover:text-ink"
                >
                  Partner Your Salon
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition-colors hover:text-ink">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-ink">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Support */}
          <div className="lg:col-span-3">
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent-ink">
              Customer Support
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 text-accent-ink transition-colors hover:underline"
                >
                  <Mail className="h-4 w-4 text-champagne" />
                  <span>Contact Concierge</span>
                </Link>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-champagne" />
                <span>concierge@stylehub.dev</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-champagne" />
                <span>+1 (800) 555-0199</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-champagne" />
                <span>142 Mercer St, SoHo, New York</span>
              </li>
            </ul>
          </div>
        </div>

        {showWordmark && (
          <div aria-hidden="true" className="home-wordmark">StyleHub</div>
        )}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line pt-8 text-xs text-ink-muted sm:flex-row">
          <p>&copy; {new Date().getFullYear()} StyleHub Platform. All rights reserved.</p>
          <p>Precision Grooming Architecture · Next.js, NestJS &amp; Prisma</p>
        </div>
      </div>
    </footer>
  );
}
