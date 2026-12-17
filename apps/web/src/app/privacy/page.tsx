import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <Badge variant="bronze" className="mb-4">
          Legal &amp; Governance
        </Badge>
        <h1 className="font-heading text-4xl font-semibold text-ink">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          StyleHub Smart Salon Platform · Data Stewardship Overview
        </p>

        <div className="mt-8 space-y-6 rounded-3xl border border-line bg-surface p-7 text-sm leading-relaxed text-ink-muted shadow-[var(--card-shadow)] sm:p-9">
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              1. Information We Collect
            </h2>
            <p>
              StyleHub collects only the account, profile, salon business, and verification records needed to authenticate users, verify studios, and manage stylist rosters securely.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              2. Authentication &amp; Session Security
            </h2>
            <p>
              Passwords are protected with Argon2 hashing. Refresh tokens are stored in HttpOnly cookies and rotated on refresh. Role-based access controls strictly scope Customer, Salon Owner, Worker, and Admin routes.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              3. AI Studio Client Previews
            </h2>
            <p>
              Photos selected inside the AI Hairstyle Studio interactive preview remain entirely in your local browser memory during the Phase 1 preview and are not transmitted to external AI servers.
            </p>
          </section>
          <div className="pt-4">
            <Link href="/contact">
              <Button variant="outline">Contact Privacy Support</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
