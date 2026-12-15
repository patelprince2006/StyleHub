import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#08090D] text-[#F8F7F4]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <Badge variant="bronze" className="mb-4">
          Legal &amp; Governance
        </Badge>
        <h1 className="font-heading text-4xl font-semibold text-[#F8F7F4]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-[#A5A5AC]">
          StyleHub Smart Salon Platform · Data Stewardship Overview
        </p>

        <div className="mt-8 space-y-6 rounded-3xl border border-white/10 bg-[#11131A] p-7 text-sm leading-relaxed text-[#A5A5AC] sm:p-9">
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-[#E8D4B0]">
              1. Information We Collect
            </h2>
            <p>
              StyleHub collects only the account, profile, salon business, and verification records needed to authenticate users, verify studios, and manage stylist rosters securely.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-[#E8D4B0]">
              2. Authentication &amp; Session Security
            </h2>
            <p>
              Passwords are protected with Argon2 hashing. Refresh tokens are stored in HttpOnly cookies and rotated on refresh. Role-based access controls strictly scope Customer, Salon Owner, Worker, and Admin routes.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-[#E8D4B0]">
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
