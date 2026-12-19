'use client';

import { useQuery } from '@tanstack/react-query';
import {
  BookmarkCheck,
  Bot,
  Compass,
  Info,
  ScanFace,
  Sparkles,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/utils';

const AI_STUDIO_NAV = [
  { href: '/ai-studio', label: 'Studio Overview', icon: Sparkles },
  { href: '/ai-studio/hairstyle-try-on', label: 'Virtual Try-On', icon: Wand2 },
  { href: '/ai-studio/face-analysis', label: 'Face Shape Analysis', icon: ScanFace },
  { href: '/ai-studio/recommendations', label: 'Style & Salon Finder', icon: Compass },
  { href: '/ai-studio/my-styles', label: 'My AI Styles', icon: BookmarkCheck },
  { href: '/ai-studio/assistant', label: 'AI Assistant', icon: Bot },
];

export function AiStudioSubnav() {
  const pathname = usePathname();
  const capQuery = useQuery({
    queryKey: ['ai-capabilities'],
    queryFn: async () => (await apiClient.ai.getCapabilities()).data,
    staleTime: 60_000,
  });

  const cap = capQuery.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav
          aria-label="AI Style Studio Navigation"
          className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-surface p-1.5 shadow-sm"
        >
          {AI_STUDIO_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/ai-studio'
                ? pathname === '/ai-studio'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors',
                  active
                    ? 'bg-champagne text-[#08090D] shadow-sm'
                    : 'text-ink-muted hover:bg-elevated hover:text-ink',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {cap && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={cap.aiServiceReachable ? 'bronze' : 'outline'}
              className="px-3 py-1 text-[11px]"
            >
              {cap.aiServiceReachable ? 'FastAPI AI Connected' : 'Fallback Mode (AI Service Offline)'}
            </Badge>
            <Badge variant="outline" className="px-3 py-1 text-[11px]">
              {cap.isDemoTryOn
                ? 'Try-On: Local CV Demo Preview'
                : `Try-On: ${cap.activeTryOnProvider}`}
            </Badge>
          </div>
        )}
      </div>

      {cap && (cap.isDemoTryOn || !cap.aiServiceReachable) && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-champagne/30 bg-elevated px-4 py-3 text-xs text-ink-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
          <p>
            <span className="font-semibold text-ink">AI Transparency Notice:</span>{' '}
            {cap.aiServiceReachable
              ? 'Virtual Try-On is currently running in Local CV Preview Mode (identity-protected crown/hair composite). Connect REPLICATE_API_TOKEN or HUGGINGFACE_API_TOKEN in the Python AI service to enable external neural image generation. '
              : 'Python FastAPI service is not reachable right now; database recommendation & grounded fallback modes remain active. '}
            {cap.disclaimer}
          </p>
        </div>
      )}
    </div>
  );
}
