import { ArrowLeft, Scissors } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-ink">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-champagne/40 bg-elevated text-champagne">
        <Scissors className="h-6 w-6" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne">
        404 · Page Not Found
      </p>
      <h1 className="mt-3 font-heading text-4xl font-semibold sm:text-5xl">
        This Suite Does Not Exist
      </h1>
      <p className="mt-3 max-w-md text-sm text-ink-muted">
        The page you requested could not be located. Return to the main atelier or sign in to access your dashboard.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/">
          <Button className="rounded-full">
            <ArrowLeft className="h-4 w-4" />
            Return Home
          </Button>
        </Link>
        <Link href="/login">
          <Button variant="outline" className="rounded-full">
            Sign In
          </Button>
        </Link>
      </div>
    </div>
  );
}
