import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#08090D] text-[#F8F7F4]">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <Badge variant="bronze" className="mb-4">
          Platform Agreement
        </Badge>
        <h1 className="font-heading text-4xl font-semibold text-[#F8F7F4]">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-[#A5A5AC]">
          StyleHub Platform Terms for Guests, Salon Owners &amp; Stylists
        </p>

        <div className="mt-8 space-y-6 rounded-3xl border border-white/10 bg-[#11131A] p-7 text-sm leading-relaxed text-[#A5A5AC] sm:p-9">
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-[#E8D4B0]">
              1. Account Roles &amp; Verification
            </h2>
            <p>
              Public registration is available for Customers and Salon Owners. Salon listings undergo administrative verification before gaining approved platform status.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-[#E8D4B0]">
              2. Accurate Studio Representation
            </h2>
            <p>
              Salon Owners agree to provide truthful business addresses, contact channels, operating hours, and authorized staff credentials.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-[#E8D4B0]">
              3. Feature Roadmap Notices
            </h2>
            <p>
              Features marked as Phase 2–4 previews (such as live GPS bookings, marketplace checkout, and neural AI rendering) are clearly designated as previews and are not active commercial transactions.
            </p>
          </section>
          <div className="pt-4">
            <Link href="/register">
              <Button>Return to Registration</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
