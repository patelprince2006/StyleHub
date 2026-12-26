import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { siteConfig } from '@/lib/site-config';

const EFFECTIVE_DATE = '26 December 2026';

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <Badge variant="bronze" className="mb-4">
          Platform Agreement · India
        </Badge>
        <h1 className="font-heading text-4xl font-bold text-ink">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {siteConfig.legalEntity} ({siteConfig.brandName}) · Effective Date: {EFFECTIVE_DATE}
        </p>

        <div className="mt-8 space-y-7 rounded-3xl border border-line bg-surface p-7 text-sm leading-relaxed text-ink-muted shadow-[var(--card-shadow)] sm:p-9">
          <p>
            Welcome to {siteConfig.brandName}. By accessing or using our platform, booking appointments, purchasing salon memberships or grooming products, or using the AI Style Studio, you agree to be bound by these Terms of Service and our{' '}
            <Link href="/privacy" className="text-accent-ink underline">
              Privacy Policy
            </Link>
            . If you do not agree, please discontinue use of the platform.
          </p>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              1. Eligibility, Accounts &amp; Roles
            </h2>
            <p>
              You must be at least 18 years old and legally competent to enter into a contract under the Indian Contract Act, 1872 to create an account or make payments. Public registration is available for <strong className="text-ink">Customers</strong> and <strong className="text-ink">Salon Owners</strong>; <strong className="text-ink">Stylist/Worker</strong> accounts are provisioned by authorized Salon Owners. You are responsible for keeping your credentials confidential and for all activity under your account.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              2. Marketplace Role &amp; Salon Verification
            </h2>
            <p>
              {siteConfig.brandName} operates as a technology platform and intermediary connecting customers with independent partner salons and grooming studios across India. In-person salon services, hygiene, staff qualifications, and product fulfillment are provided directly by the respective partner salon.
            </p>
            <p>
              Salon Owners agree to submit accurate business names, addresses, PIN codes, +91 phone numbers, operating hours, GST/tax details (where applicable), service pricing in INR, and authorized staff information. Platform administrators reserve the right to review, approve, reject, or suspend any listing that violates these Terms or misrepresents its services.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              3. Appointments, Cancellation &amp; Rescheduling Windows
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Booking Confirmation:</strong> Appointment requests are subject to stylist availability and salon acceptance. Please arrive on time for confirmed slots.
              </li>
              <li>
                <strong className="text-ink">Cancellation Window:</strong> Each partner salon configures its own cancellation policy and free cancellation window, which defaults to <strong className="text-ink">120 minutes (2 hours)</strong> before the scheduled appointment start time unless a different window is displayed on the salon profile or booking screen.
              </li>
              <li>
                <strong className="text-ink">Late Cancellations &amp; No-Shows:</strong> Cancellations or reschedules requested inside the salon&apos;s cutoff window may be restricted or declined through the platform. Repeated no-shows may result in booking restrictions at the salon&apos;s or platform&apos;s discretion.
              </li>
              <li>
                <strong className="text-ink">Loyalty Points &amp; Coupons:</strong> Promotional codes apply strictly according to published eligibility rules (minimum spend, selected services, first-visit, or member-only terms). Points earned or redeemed on a cancelled or refunded booking are automatically reversed.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              4. Pricing &amp; Online Payments via Razorpay
            </h2>
            <p>
              All prices on {siteConfig.brandName} are displayed in <strong className="text-ink">Indian Rupees (INR)</strong>. Where online checkout is enabled for salon memberships or grooming products, payments are processed securely through <strong className="text-ink">Razorpay</strong> (UPI, cards, net banking, or supported wallets). Orders and membership benefits are activated only after server-side signature verification and payment capture confirmation.
            </p>
            <p>
              Closing the checkout window before confirmation does not constitute a completed payment. Applicable taxes, including GST where levied by the fulfilling salon or seller, will be reflected on the invoice/order record.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              5. Refunds, Returns &amp; Dispute Resolution
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Razorpay Refund Processing:</strong> Approved refunds for online membership or product payments are initiated back to the original payment method through Razorpay. Settlement timelines depend on your bank/UPI issuer (typically <strong className="text-ink">5–7 business days</strong> after processing).
              </li>
              <li>
                <strong className="text-ink">Memberships:</strong> Once a membership refund is processed, associated membership benefits are suspended pending review.
              </li>
              <li>
                <strong className="text-ink">Product Orders:</strong> Physical product returns, damaged-item claims, or exchanges must be coordinated with the fulfilling salon or via our support desk within 7 days of receipt/collection. Inventory adjustments are handled separately from payment refunds.
              </li>
              <li>
                <strong className="text-ink">Service Quality Issues:</strong> Concerns regarding an in-salon service should first be raised with the salon; unresolved billing or platform issues may be escalated to our Grievance Officer below.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              6. AI Style Studio &amp; Virtual Try-On Terms
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Informational &amp; Cosmetic Purpose Only:</strong> Face-shape estimates, hairstyle previews, and AI Assistant responses are intended purely for cosmetic inspiration and general grooming guidance. They do not constitute medical, dermatological, or guaranteed styling outcomes; actual salon results vary with hair texture, density, growth pattern, lighting, and stylist execution.
              </li>
              <li>
                <strong className="text-ink">Photo Rights &amp; Consent:</strong> You represent that you own or have explicit permission to upload any portrait submitted to our AI features. Do not upload photos of minors or other individuals without lawful authorization, nor unlawful, explicit, or abusive content.
              </li>
              <li>
                <strong className="text-ink">Processing &amp; Deletion:</strong> Photo uploads may be processed on our servers and, where enabled, optional third-party AI providers. You can permanently delete saved AI records anytime as explained in our{' '}
                <Link href="/privacy#ai-photos" className="text-accent-ink underline">
                  Privacy Policy
                </Link>
                .
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              7. Acceptable Use &amp; Platform Security
            </h2>
            <p>
              You agree not to misuse the platform, attempt unauthorized access, scrape listings or user data, bypass role-based restrictions or payment verification, submit fraudulent reviews or bookings, or interfere with platform availability. Violations may result in immediate account suspension or termination.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              8. Intellectual Property
            </h2>
            <p>
              The {siteConfig.brandName} brand, software, UI design, and original content are owned by or licensed to {siteConfig.legalEntity}. Salon Owners retain rights to their studio logos, images, and descriptions, and grant {siteConfig.brandName} a non-exclusive license to display them on the platform to promote and operate listings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              9. Limitation of Liability
            </h2>
            <p>
              To the extent permitted by Indian law, {siteConfig.legalEntity} is not liable for indirect, incidental, or consequential damages arising from third-party salon services, product reactions, missed appointments, AI preview variations, or temporary service outages. Nothing in these Terms limits any statutory rights available to consumers under the Consumer Protection Act, 2019 or data principals under the DPDP Act, 2023.
            </p>
          </section>

          <section id="grievance" className="scroll-mt-28 space-y-3 rounded-2xl border border-champagne/35 bg-elevated p-5">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              10. Grievance Redressal &amp; Contact
            </h2>
            <div className="space-y-1 text-sm text-ink">
              <p><span className="text-ink-muted">Grievance Officer:</span> {siteConfig.grievanceOfficerName}</p>
              <p><span className="text-ink-muted">Entity:</span> {siteConfig.legalEntity}</p>
              <p>
                <span className="text-ink-muted">Email:</span>{' '}
                <a href={`mailto:${siteConfig.grievanceEmail}`} className="text-accent-ink underline">
                  {siteConfig.grievanceEmail}
                </a>
              </p>
              <p>
                <span className="text-ink-muted">Phone:</span>{' '}
                <a href={siteConfig.grievancePhoneHref} className="text-accent-ink underline">
                  {siteConfig.grievancePhone}
                </a>
              </p>
              <p><span className="text-ink-muted">Address:</span> {siteConfig.businessAddress}</p>
              <p><span className="text-ink-muted">Hours:</span> {siteConfig.supportHours}</p>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              11. Governing Law &amp; Jurisdiction
            </h2>
            <p>
              These Terms are governed by the laws of India. Subject to applicable consumer protection remedies, any dispute arising out of or relating to these Terms or the platform shall be subject to the exclusive jurisdiction of the competent courts in <strong className="text-ink">{siteConfig.jurisdiction}</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              12. Updates to These Terms
            </h2>
            <p>
              We may revise these Terms periodically as platform features or Indian regulatory requirements evolve. Continued use of {siteConfig.brandName} after updated Terms are posted constitutes acceptance of the revised Terms.
            </p>
          </section>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/privacy">
              <Button variant="outline">View Privacy Policy</Button>
            </Link>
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
