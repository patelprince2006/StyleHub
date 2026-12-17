'use client';

import { ArrowUpRight, Droplets, ShoppingBag, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Reveal } from '@/components/animations/Reveal';
import { TiltCard } from '@/components/animations/TiltCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SHOWCASE_PRODUCTS, ShowcaseProduct } from '@/data/showcase-data';
import { cn } from '@/lib/utils';

const PRODUCT_CATEGORIES: Array<'All' | ShowcaseProduct['category']> = [
  'All',
  'Hair Oils',
  'Hair Wax',
  'Shampoo',
  'Beard Care',
  'Styling Products',
];

export function ProductShowcase() {
  const [selectedCategory, setSelectedCategory] =
    useState<'All' | ShowcaseProduct['category']>('All');
  const [inspectProduct, setInspectProduct] = useState<ShowcaseProduct | null>(
    null,
  );

  const visibleProducts =
    selectedCategory === 'All'
      ? SHOWCASE_PRODUCTS
      : SHOWCASE_PRODUCTS.filter((p) => p.category === selectedCategory);

  return (
    <section
      id="products"
      className="relative border-t border-line bg-surface py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-champagne">
                <Droplets className="h-3.5 w-3.5" />
                <span>Atelier Apothecary · Phase 3 Marketplace Preview</span>
              </div>
              <h2 className="font-heading text-3xl font-semibold text-ink sm:text-5xl">
                Curated{' '}
                <span className="font-serif italic font-medium text-accent-ink">
                  Grooming Formulations
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                Cold-pressed oils, matte clays, scalp cleansers, and beard serums formulated for studio-grade finishing rituals.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRODUCT_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                    selectedCategory === category
                      ? 'border-champagne bg-champagne text-[#08090D]'
                      : 'border-line bg-elevated text-ink-muted hover:border-line-strong hover:text-ink',
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((product, index) => (
            <Reveal
              key={product.id}
              delay={index * 0.04}
              className={cn(
                selectedCategory === 'All' && index === 0 && 'lg:col-span-2',
              )}
            >
              <TiltCard className="h-full rounded-3xl">
                <article
                  onClick={() => setInspectProduct(product)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setInspectProduct(product);
                    }
                  }}
                  className={cn(
                    'group relative flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-line bg-elevated shadow-[var(--card-shadow)] transition-colors hover:border-champagne/55',
                    selectedCategory === 'All' && index === 0 && 'lg:flex-row',
                  )}
                >
                  <div
                    className={cn(
                      'relative overflow-hidden bg-canvas',
                      selectedCategory === 'All' && index === 0
                        ? 'h-64 lg:h-auto lg:w-1/2'
                        : 'h-64',
                    )}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#08090D]/70 via-transparent to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-[#08090D]/80 px-3 py-1 text-[11px] font-medium text-[#E8D4B0]">
                      {product.category}
                    </span>
                  </div>

                  <div
                    className={cn(
                      'flex flex-1 flex-col justify-between gap-4 p-6',
                      selectedCategory === 'All' && index === 0 && 'lg:p-8',
                    )}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-ink-muted">
                          {product.volume}
                        </span>
                        <span className="font-heading text-lg font-semibold text-accent-ink">
                          {product.price}
                        </span>
                      </div>
                      <h3 className="font-heading text-xl font-semibold text-ink">
                        {product.name}
                      </h3>
                      <p className="text-sm leading-relaxed text-ink-muted">
                        {product.tagline}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-line pt-4 text-xs font-medium text-accent-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-champagne" />
                        Inspect Formulation
                      </span>
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>
                </article>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>

      {/* Product Detail Inspection Modal */}
      <Dialog
        open={Boolean(inspectProduct)}
        onOpenChange={(open) => !open && setInspectProduct(null)}
      >
        <DialogContent className="max-w-lg">
          {inspectProduct && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="bronze">{inspectProduct.category}</Badge>
                  <Badge variant="outline">{inspectProduct.volume}</Badge>
                </div>
                <DialogTitle className="pt-2 text-2xl">
                  {inspectProduct.name}
                </DialogTitle>
                <DialogDescription>{inspectProduct.tagline}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <img
                  src={inspectProduct.image}
                  alt={inspectProduct.name}
                  className="h-52 w-full rounded-2xl object-cover"
                />

                <div className="space-y-2 rounded-2xl border border-line bg-elevated p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-champagne">
                    Key Botanical Actives
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectProduct.ingredients.map((ing) => (
                      <span
                        key={ing}
                        className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs text-ink"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-xs leading-relaxed text-ink-muted">
                  <strong className="text-accent-ink">Application Ritual: </strong>
                  {inspectProduct.ritual}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-champagne/30 bg-champagne/10 px-4 py-3 text-xs text-accent-ink">
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4 text-champagne" />
                    Marketplace checkout launches in Phase 3
                  </span>
                  <span className="font-semibold">{inspectProduct.price}</span>
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setInspectProduct(null)}
                  >
                    Close Preview
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
