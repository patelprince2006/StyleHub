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

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#08090D] text-[#A5A5AC]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-5 lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#C9A46A]/40 bg-[#171A23] text-[#C9A46A]">
                <Scissors className="h-5 w-5" />
              </div>
              <div>
                <p className="font-heading text-xl font-semibold text-[#F8F7F4]">
                  StyleHub
                </p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#C9A46A]">
                  AI Salon &amp; Grooming Platform
                </p>
              </div>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#A5A5AC]">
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
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#11131A] text-[#A5A5AC] transition-colors hover:border-[#C9A46A]/50 hover:text-[#E8D4B0]"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Explore & Services */}
          <div className="lg:col-span-2">
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#E8D4B0]">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="transition-colors hover:text-[#F8F7F4]">
                  About
                </Link>
              </li>
              <li>
                <Link href="/#explore-style" className="transition-colors hover:text-[#F8F7F4]">
                  Services &amp; Cuts
                </Link>
              </li>
              <li>
                <Link href="/#ai-studio" className="transition-colors hover:text-[#F8F7F4]">
                  AI Hairstyle Studio
                </Link>
              </li>
              <li>
                <Link href="/#discover-salons" className="transition-colors hover:text-[#F8F7F4]">
                  Discover Salons
                </Link>
              </li>
              <li>
                <Link href="/#products" className="transition-colors hover:text-[#F8F7F4]">
                  Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Access */}
          <div className="lg:col-span-3">
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#E8D4B0]">
              Legal &amp; Onboarding
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/register" className="transition-colors hover:text-[#F8F7F4]">
                  Customer Registration
                </Link>
              </li>
              <li>
                <Link
                  href="/register?role=SALON_OWNER"
                  className="transition-colors hover:text-[#F8F7F4]"
                >
                  Partner Your Salon
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition-colors hover:text-[#F8F7F4]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-[#F8F7F4]">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Support */}
          <div className="lg:col-span-3">
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#E8D4B0]">
              Customer Support
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 text-[#E8D4B0] transition-colors hover:underline"
                >
                  <Mail className="h-4 w-4 text-[#C9A46A]" />
                  <span>Contact Concierge</span>
                </Link>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#C9A46A]" />
                <span>concierge@stylehub.dev</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#C9A46A]" />
                <span>+1 (800) 555-0199</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#C9A46A]" />
                <span>142 Mercer St, SoHo, New York</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#A5A5AC]/75 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} StyleHub Platform. All rights reserved.</p>
          <p>Precision Grooming Architecture · Next.js, Three.js, NestJS &amp; Prisma</p>
        </div>
      </div>
    </footer>
  );
}
