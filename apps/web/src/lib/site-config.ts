const supportEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || 'support@stylehub.in';
const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim() || '+91 98200 00000';
const grievanceEmail = process.env.NEXT_PUBLIC_GRIEVANCE_EMAIL?.trim() || supportEmail;
const grievancePhone = process.env.NEXT_PUBLIC_GRIEVANCE_PHONE?.trim() || supportPhone;

function toTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned || phone}`;
}

function normalizeUrl(url?: string): string | null {
  const value = url?.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return null;
}

export const siteConfig = {
  brandName: process.env.NEXT_PUBLIC_APP_NAME?.trim() || 'StyleHub',
  legalEntity: process.env.NEXT_PUBLIC_LEGAL_ENTITY?.trim() || 'StyleHub',
  tagline: 'Verified Salons & AI Grooming Marketplace · India',
  description:
    'Discover verified salons, try hairstyles with AI, book preferred stylists in real time, and manage grooming studios across India.',
  supportEmail,
  supportPhone,
  supportPhoneHref: toTelHref(supportPhone),
  businessAddress:
    process.env.NEXT_PUBLIC_BUSINESS_ADDRESS?.trim() || 'Mumbai, Maharashtra, India',
  supportHours:
    process.env.NEXT_PUBLIC_SUPPORT_HOURS?.trim() || 'Mon – Sat · 10:00 AM – 7:00 PM IST',
  grievanceOfficerName:
    process.env.NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME?.trim() || 'Grievance Officer',
  grievanceEmail,
  grievancePhone,
  grievancePhoneHref: toTelHref(grievancePhone),
  jurisdiction:
    process.env.NEXT_PUBLIC_LEGAL_JURISDICTION?.trim() || 'Mumbai, Maharashtra, India',
  appUrl: process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://stylehub.in',
  social: [
    { label: 'Instagram', href: normalizeUrl(process.env.NEXT_PUBLIC_INSTAGRAM_URL) },
    { label: 'X', href: normalizeUrl(process.env.NEXT_PUBLIC_X_URL) },
    { label: 'LinkedIn', href: normalizeUrl(process.env.NEXT_PUBLIC_LINKEDIN_URL) },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href)),
} as const;
