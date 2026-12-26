import Link from 'next/link';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { siteConfig } from '@/lib/site-config';

const EFFECTIVE_DATE = '26 December 2026';

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        <Badge variant="bronze" className="mb-4">
          Privacy &amp; DPDP Act 2023 Compliance
        </Badge>
        <h1 className="font-heading text-4xl font-bold text-ink">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-ink-muted">
          {siteConfig.legalEntity} ({siteConfig.brandName}) · Effective Date: {EFFECTIVE_DATE}
        </p>

        <div className="mt-8 space-y-7 rounded-3xl border border-line bg-surface p-7 text-sm leading-relaxed text-ink-muted shadow-[var(--card-shadow)] sm:p-9">
          <p>
            This Privacy Policy describes how {siteConfig.legalEntity} (&ldquo;{siteConfig.brandName}&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) collects, processes, stores, shares, and protects personal data when you visit or use our website, salon marketplace, booking tools, AI Style Studio, memberships, and product ordering features in India. We act as a <strong className="text-ink">Data Fiduciary</strong> under India&apos;s <strong className="text-ink">Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> and comply with applicable provisions of the Information Technology Act, 2000 and its rules.
          </p>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              1. Personal Data We Collect
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Account &amp; Profile Details:</strong> Name, email address, mobile number (+91), password (stored only as a cryptographic hash), role (Customer, Salon Owner, Stylist/Worker, or Admin), and optional profile image.
              </li>
              <li>
                <strong className="text-ink">Location &amp; Discovery Data:</strong> City, area, saved addresses, and—only when you grant browser permission—GPS latitude/longitude to find nearby salons.
              </li>
              <li>
                <strong className="text-ink">Booking, Queue &amp; Review Records:</strong> Selected salon, service, stylist, appointment date/time, special notes, cancellation reasons, ratings, and loyalty point transactions.
              </li>
              <li>
                <strong className="text-ink">Salon Business &amp; Staff Details:</strong> For Salon Owners and Stylists, business name, street address, PIN code, contact details, hours, service catalog, pricing, portfolio items, and attendance/leave records.
              </li>
              <li>
                <strong className="text-ink">AI Studio Inputs &amp; Chats:</strong> Portrait photos uploaded for Face Analysis or Virtual Try-On, face-shape estimates, hairstyle previews you choose to save, and conversation history with the AI Assistant.
              </li>
              <li>
                <strong className="text-ink">Payment &amp; Order Metadata:</strong> Order codes, amounts in INR, GST/invoice records, membership status, Razorpay order/payment/refund reference IDs (we do <strong className="text-ink">not</strong> collect or store card numbers, CVV, bank passwords, or UPI PINs).
              </li>
              <li>
                <strong className="text-ink">Support &amp; Security Logs:</strong> Messages submitted via our contact/support forms and essential technical logs (such as request timestamps and rate-limiting identifiers) needed to secure the platform.
              </li>
            </ul>
          </section>

          <section id="ai-photos" className="scroll-mt-28 space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              2. Server-Side Photo Uploads, AI Face Analysis &amp; Virtual Try-On
            </h2>
            <p>
              When you use Face Shape Analysis or Virtual Hairstyle Try-On, you must provide explicit consent before submitting a photo. Uploaded portraits are transmitted securely to the {siteConfig.brandName} backend and AI processing service for cosmetic landmark estimation and hairstyle preview generation.
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Optional Third-Party AI Providers:</strong> By default, face landmark estimation and standard try-on compositing run inside our configured AI service. Where enabled by platform configuration to provide photorealistic rendering or conversational responses, your uploaded portrait or prompt may be processed by optional third-party AI providers (such as <strong className="text-ink">Replicate</strong>, <strong className="text-ink">Hugging Face</strong>, or <strong className="text-ink">OpenAI</strong>) strictly to fulfill your request.
              </li>
              <li>
                <strong className="text-ink">No Training on Your Photos:</strong> {siteConfig.brandName} does not sell your portraits or use your uploaded photos to train our own AI models. Third-party providers, when active, process data under their respective API data-processing terms.
              </li>
              <li>
                <strong className="text-ink">Storage &amp; One-Click Deletion:</strong> Analysis outputs and generated previews are saved to your account only when you choose to save them (for example, saving to history or clicking Save). You may permanently delete saved face analyses, saved hairstyle previews (including associated image references), and AI Assistant chats at any time from{' '}
                <Link href="/ai-studio/my-styles" className="text-accent-ink underline">
                  My AI Styles
                </Link>{' '}
                or{' '}
                <Link href="/ai-studio/assistant" className="text-accent-ink underline">
                  AI Assistant
                </Link>
                , or request deletion by contacting our Grievance Officer below.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              3. Payments via Razorpay
            </h2>
            <p>
              Online payments in Indian Rupees (INR) for eligible salon memberships and product orders are processed through <strong className="text-ink">Razorpay</strong> (Razorpay Software Private Limited). When you proceed to checkout, you interact directly with Razorpay&apos;s checkout interface, and your payment instrument data is governed by Razorpay&apos;s privacy policy and PCI-DSS security standards. We receive signed verification confirmations and store order, payment, and refund reference IDs solely for reconciliation, fulfillment, invoicing, and dispute resolution.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              4. Cookies &amp; Local Storage
            </h2>
            <p>
              We use strictly necessary cookies and local browser storage to operate authentication and remember your preferences:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <code className="rounded bg-elevated px-1.5 py-0.5 text-xs text-ink">stylehub_refresh_token</code> (HttpOnly cookie): Securely maintains and rotates your signed-in session for up to 7 days.
              </li>
              <li>
                <code className="rounded bg-elevated px-1.5 py-0.5 text-xs text-ink">stylehub_session_hint</code> (Session hint cookie): Helps the interface know whether to check for an active session without unnecessary failed requests.
              </li>
              <li>
                <code className="rounded bg-elevated px-1.5 py-0.5 text-xs text-ink">stylehub-theme</code> (LocalStorage): Remembers your preferred light or dark theme.
              </li>
            </ul>
            <p>
              When you open Razorpay Checkout or map previews (such as Google Maps, if enabled), those third-party services may set their own functional cookies necessary to render payment or map interfaces. You can clear cookies or disable them in your browser settings, though disabling essential session cookies will prevent you from staying signed in.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              5. How We Share Personal Data
            </h2>
            <p>We do not sell personal data. We share limited, necessary information only with:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong className="text-ink">Partner Salons &amp; Assigned Stylists:</strong> Your name, contact details, booking time, service selection, and booking notes so they can fulfill your appointment, membership, or product order.</li>
              <li><strong className="text-ink">Infrastructure &amp; Service Providers:</strong> Hosting/database providers, Razorpay (payments), Cloudinary or object storage (uploaded salon/profile images), transactional email providers (verification/password reset emails), Google Maps (location discovery when enabled), and optional AI providers described in Section 2.</li>
              <li><strong className="text-ink">Legal &amp; Regulatory Authorities:</strong> When required under Indian law, court order, or lawful government directive, or to prevent fraud and protect user safety.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              6. Security Safeguards &amp; Data Retention
            </h2>
            <p>
              We apply reasonable technical and organizational safeguards including Argon2 password hashing, short-lived access tokens with rotating HttpOnly refresh cookies, strict role-based access control (RBAC) isolating Customer, Salon Owner, Stylist, and Admin routes, input validation, and encrypted HTTPS/TLS transport in production.
            </p>
            <p>
              We retain personal data only as long as necessary to provide your account and services, comply with tax, accounting, and legal retention obligations under Indian law, resolve disputes, or enforce our agreements. Once no longer required, data is securely deleted or anonymized.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              7. Your Rights Under India&apos;s DPDP Act, 2023
            </h2>
            <p>As a <strong className="text-ink">Data Principal</strong> under the DPDP Act, 2023, you have the right to:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li><strong className="text-ink">Access Information:</strong> Request a summary of personal data we process about you and the identities of entities with whom it is shared.</li>
              <li><strong className="text-ink">Correction &amp; Updating:</strong> Correct inaccurate or misleading data and update incomplete profile details from your dashboard or by contacting us.</li>
              <li><strong className="text-ink">Erasure &amp; Deletion:</strong> Delete saved AI analyses, hairstyle previews, and chats directly in-app, or request full erasure of your account data (subject to statutory retention requirements).</li>
              <li><strong className="text-ink">Withdraw Consent:</strong> Withdraw consent previously given (such as AI processing or browser location access) at any time, without affecting prior lawful processing.</li>
              <li><strong className="text-ink">Nominate:</strong> Nominate another individual to exercise your rights in the event of death or incapacity, in accordance with the DPDP Act.</li>
              <li><strong className="text-ink">Grievance Redressal:</strong> Lodge a complaint with our Grievance Officer below, and if unresolved, escalate to the Data Protection Board of India as notified under the Act.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              8. Children&apos;s Privacy
            </h2>
            <p>
              {siteConfig.brandName} accounts and AI features are intended for individuals aged 18 years and above. We do not knowingly collect personal data from children without verifiable consent from a parent or lawful guardian as required under Section 9 of the DPDP Act, 2023. If you believe a child has submitted personal data without appropriate consent, please contact our Grievance Officer for prompt removal.
            </p>
          </section>

          <section id="grievance" className="scroll-mt-28 space-y-3 rounded-2xl border border-champagne/35 bg-elevated p-5">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              9. Grievance Officer &amp; Contact Details
            </h2>
            <p>
              For privacy requests, consent withdrawal, data deletion, or grievances under the DPDP Act, 2023 and applicable IT Rules, please contact:
            </p>
            <div className="space-y-1 text-sm text-ink">
              <p><span className="text-ink-muted">Name / Designation:</span> {siteConfig.grievanceOfficerName}</p>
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
              <p><span className="text-ink-muted">Working Hours:</span> {siteConfig.supportHours}</p>
            </div>
            <p className="text-xs text-ink-muted">
              We aim to acknowledge privacy and grievance requests within 48 hours and resolve them within 30 days (or such shorter timeline as prescribed by applicable Indian law).
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-accent-ink">
              10. Changes to This Policy
            </h2>
            <p>
              We may update this Privacy Policy from time to time to reflect new features, third-party integrations, or regulatory requirements in India. Material updates will be reflected by updating the effective date above and, where required, notifying you via email or in-app notice.
            </p>
          </section>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/contact">
              <Button variant="outline">Contact Support</Button>
            </Link>
            <Link href="/terms">
              <Button variant="ghost">Read Terms of Service</Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
