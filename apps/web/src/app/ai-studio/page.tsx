'use client';

import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookmarkCheck,
  Bot,
  Compass,
  ScanFace,
  ShoppingBag,
  Sparkles,
  Star,
  Wand2,
} from 'lucide-react';
import Link from 'next/link';
import { AiStudioSubnav } from '@/components/ai/AiStudioSubnav';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { apiClient } from '@/lib/api-client';
import { formatINR } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';

const STUDIO_MODULES = [
  {
    href: '/ai-studio/hairstyle-try-on',
    title: 'Virtual Hairstyle Try-On',
    description:
      'Upload a cropped portrait, browse 19 Men & Women cuts, compare before & after previews, and jump straight to matching salons.',
    icon: Wand2,
    tag: 'Identity-Protected Preview',
  },
  {
    href: '/ai-studio/face-analysis',
    title: 'Face Shape Analysis',
    description:
      'Inspect landmark overlays, forehead/cheekbone/jaw proportions, confidence notes, and manual face-shape overrides.',
    icon: ScanFace,
    tag: 'Computer Vision Landmarks',
  },
  {
    href: '/ai-studio/recommendations',
    title: 'Hairstyle & Salon Finder',
    description:
      'Match hair length, texture, and maintenance to personalized styles and real open salons scored by expertise, rating & distance.',
    icon: Compass,
    tag: 'Live PostgreSQL Matching',
  },
  {
    href: '/ai-studio/assistant',
    title: 'StyleHub AI Assistant',
    description:
      'Ask styling, trim frequency, or haircare routine questions backed by verified salon services and real stocked products.',
    icon: Bot,
    tag: 'Verified Catalog & Salons',
  },
  {
    href: '/ai-studio/my-styles',
    title: 'My AI Styles History',
    description:
      'Review saved face analyses, compare favorite previews side-by-side, delete personal images anytime, or book your chosen style.',
    icon: BookmarkCheck,
    tag: 'Privacy-Controlled Vault',
  },
];

export default function AiStudioHubPage() {
  const { user } = useAuth();

  const hairstylesQuery = useQuery({
    queryKey: ['ai-hairstyles-preview'],
    queryFn: async () => (await apiClient.ai.listHairstyles()).data,
  });

  const productsQuery = useQuery({
    queryKey: ['products-preview'],
    queryFn: async () => (await apiClient.products.list({ limit: 4 })).data,
  });

  const salonsQuery = useQuery({
    queryKey: ['salons-ai-hub'],
    queryFn: async () => (await apiClient.salons.nearby({ limit: 3 })).data,
  });

  const savedStylesQuery = useQuery({
    queryKey: ['ai-saved-styles-hub'],
    queryFn: async () => (await apiClient.ai.listSavedStyles()).data,
    enabled: Boolean(user),
  });

  const styles = hairstylesQuery.data ?? [];
  const products = productsQuery.data ?? [];
  const salons = salonsQuery.data ?? [];
  const savedStyles = savedStylesQuery.data ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 pb-20 pt-28 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="rounded-3xl border border-line bg-surface p-5 shadow-[var(--card-shadow)] sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <Badge variant="bronze" className="px-3.5 py-1">
                <Sparkles className="h-3.5 w-3.5" />
                StyleHub AI Style Studio
              </Badge>
              <h1 className="font-heading text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                Visualize Your Cut. Match Real Salons.
              </h1>
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                Analyze facial proportions, preview Men &amp; Women hairstyles on your portrait, consult our grounded Haircare Assistant, and book verified specialists with live availability.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/ai-studio/hairstyle-try-on">
                <Button size="lg" className="px-4 sm:px-7">
                  <Wand2 className="h-4 w-4" />
                  Launch Virtual Try-On
                </Button>
              </Link>
              <Link href="/ai-studio/face-analysis">
                <Button size="lg" variant="outline" className="px-4 sm:px-7">
                  <ScanFace className="h-4 w-4" />
                  Analyze Face Shape
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <AiStudioSubnav />

        {/* 5 AI Tools Grid */}
        <section className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {STUDIO_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link key={mod.href} href={mod.href} className="group block h-full">
                <Card className="flex h-full flex-col justify-between transition-all duration-200 hover:border-champagne/60 hover:shadow-md">
                  <CardHeader>
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-champagne/35 bg-elevated text-champagne">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-[11px] font-medium text-accent-ink">
                        {mod.tag}
                      </span>
                    </div>
                    <CardTitle className="text-xl group-hover:text-accent-ink transition-colors">
                      {mod.title}
                    </CardTitle>
                    <CardDescription>{mod.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-ink">
                      Open Tool <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </section>

        {/* Quick Hairstyle Catalog Preview */}
        {styles.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-heading text-2xl font-semibold text-ink">
                  Featured Men &amp; Women Styles ({styles.length})
                </h2>
                <p className="text-xs text-ink-muted">
                  Try any look on your portrait or discover salons trained in that cut.
                </p>
              </div>
              <Link href="/ai-studio/hairstyle-try-on">
                <Button variant="outline" size="sm">
                  Try On All Styles
                </Button>
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {styles.slice(0, 4).map((style) => (
                <Link
                  key={style.id}
                  href={`/ai-studio/hairstyle-try-on?style=${style.slug}`}
                  className="group overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-champagne/55"
                >
                  <div className="h-44 overflow-hidden bg-elevated">
                    <img
                      src={style.previewImage}
                      alt={style.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-heading text-base font-semibold text-ink">
                        {style.name}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {style.category}
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                      {style.description}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Saved History + Recommended Salons + Products */}
        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Top Rated Salons for AI Styles</CardTitle>
                <CardDescription>Verified studios from PostgreSQL</CardDescription>
              </div>
              <Link href="/ai-studio/recommendations">
                <Button variant="ghost" size="sm">
                  Smart Match
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {salons.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-elevated p-3.5"
                >
                  <div>
                    <p className="font-semibold text-ink">{s.name}</p>
                    <p className="text-xs text-ink-muted">
                      {s.city} · ★ {(s.averageRating || 0).toFixed(1)} ({s.reviewCount} reviews)
                    </p>
                  </div>
                  <Link href={`/salons/${s.id}`}>
                    <Button size="sm" variant="outline">
                      View Salon
                    </Button>
                  </Link>
                </div>
              ))}
              {salons.length === 0 && (
                <p className="text-xs text-ink-muted">
                  Run the database seed to populate approved studios.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>
                  {user ? `Recent My AI Styles (${savedStyles.length})` : 'Haircare Formulations'}
                </CardTitle>
                <CardDescription>
                  {user
                    ? 'Your saved previews and lookbook'
                    : 'Available salon grooming products in database'}
                </CardDescription>
              </div>
              <Link href={user ? '/ai-studio/my-styles' : '/ai-studio/assistant'}>
                <Button variant="ghost" size="sm">
                  {user ? 'Manage Vault' : 'Ask Assistant'}
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="space-y-3">
              {user && savedStyles.length > 0
                ? savedStyles.slice(0, 3).map((res) => (
                    <div
                      key={res.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-elevated p-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={res.generatedImageReference}
                          alt={res.hairstyleNameSnapshot}
                          className="h-12 w-12 rounded-xl object-cover"
                        />
                        <div>
                          <p className="text-sm font-semibold text-ink">
                            {res.hairstyleNameSnapshot}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {res.providerMode}
                          </p>
                        </div>
                      </div>
                      <Link href="/ai-studio/my-styles">
                        <Button size="sm" variant="outline">
                          Inspect
                        </Button>
                      </Link>
                    </div>
                  ))
                : products.slice(0, 3).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-elevated p-3"
                    >
                      <div className="flex items-center gap-3">
                        <ShoppingBag className="h-5 w-5 text-champagne shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-ink">{p.name}</p>
                          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                            <span>{formatINR(p.price)}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Star className="h-3 w-3 fill-champagne text-champagne" />
                              {p.rating.toFixed(1)}
                            </span>
                          </p>
                        </div>
                      </div>
                      <Link href="/ai-studio/assistant">
                        <Button size="sm" variant="outline">
                          Shop via AI
                        </Button>
                      </Link>
                    </div>
                  ))}
            </CardContent>
          </Card>
        </section>
      </main>

      <Footer />
    </div>
  );
}
