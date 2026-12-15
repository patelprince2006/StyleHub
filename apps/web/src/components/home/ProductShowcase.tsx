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
      className="relative border-t border-white/10 bg-[#11131A] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#C9A46A]">
                <Droplets className="h-3.5 w-3.5" />
                <span>Atelier Apothecary · Phase 3 Marketplace Preview</span>
              </div>
              <h2 className="font-heading text-3xl font-semibold text-[#F8F7F4] sm:text-5xl">
                Curated{' '}
                <span className="font-serif italic font-medium text-[#E8D4B0]">
                  Grooming Formulations
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-[#A5A5AC] sm:text-base">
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
                    'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all',
                    selectedCategory === category
                      ? 'border-[#C9A46A] bg-[#C9A46A] text-[#08090D]'
                      : 'border-white/10 bg-[#171A23] text-[#A5A5AC] hover:border-white/25 hover:text-[#F8F7F4]',
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Staggered Editorial Product Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((product, index) => (
            <Reveal
              key={product.id}
              delay={index * 0.06}
              className={cn(
                selectedCategory === 'All' && index === 0 && 'lg:col-span-2',
              )}
            >
              <TiltCard maxTilt={7} className="h-full rounded-3xl">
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
                    'group relative flex h-full cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-[#171A23] transition-colors hover:border-[#C9A46A]/50',
                    selectedCategory === 'All' && index === 0 && 'lg:flex-row',
                  )}
                >
                  <div
                    className={cn(
                      'relative overflow-hidden bg-[#08090D]',
                      selectedCategory === 'All' && index === 0
                        ? 'h-64 lg:h-auto lg:w-1/2'
                        : 'h-64',
                    )}
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#171A23]/80 via-transparent to-transparent" />
                    <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-[#08090D]/80 px-3 py-1 text-[11px] font-medium text-[#E8D4B0] backdrop-blur-md">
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
                        <span className="text-xs font-medium text-[#A5A5AC]">
                          {product.volume}
                        </span>
                        <span className="font-heading text-lg font-semibold text-[#E8D4B0]">
                          {product.price}
                        </span>
                      </div>
                      <h3 className="font-heading text-xl font-semibold text-[#F8F7F4]">
                        {product.name}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#A5A5AC]">
                        {product.tagline}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs font-medium text-[#E8D4B0]">
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-[#C9A46A]" />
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

                <div className="space-y-2 rounded-2xl border border-white/10 bg-[#171A23] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C9A46A]">
                    Key Botanical Actives
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {inspectProduct.ingredients.map((ing) => (
                      <span
                        key={ing}
                        className="rounded-lg border border-white/10 bg-[#11131A] px-2.5 py-1 text-xs text-[#F8F7F4]"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="text-xs leading-relaxed text-[#A5A5AC]">
                  <strong className="text-[#E8D4B0]">Application Ritual: </strong>
                  {inspectProduct.ritual}
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#C9A46A]/30 bg-[#C9A46A]/10 px-4 py-3 text-xs text-[#E8D4B0]">
                  <span className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4 text-[#C9A46A]" />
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
