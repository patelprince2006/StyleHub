'use client';

import { ProductDto, UserRole } from '@stylehub/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Droplets, ShoppingBag, Sparkles, Star } from 'lucide-react';
import Link from 'next/link';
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
import { SHOWCASE_PRODUCTS } from '@/data/showcase-data';
import { apiClient, ApiClientError } from '@/lib/api-client';
import { cn, formatINR } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

const PRODUCT_CATEGORIES = [
  'All',
  'Hair Wax',
  'Hair Oils',
  'Shampoo',
  'Beard Care',
  'Styling Products',
  'Scalp Serum',
] as const;

export function ProductShowcase() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [inspectProduct, setInspectProduct] = useState<ProductDto | null>(null);

  const productsQuery = useQuery({
    queryKey: ['products-marketplace', selectedCategory],
    queryFn: async () =>
      (
        await apiClient.products.list({
          category: selectedCategory === 'All' ? undefined : selectedCategory,
          limit: 9,
        })
      ).data,
  });

  const addToCartMutation = useMutation({
    mutationFn: (productId: string) => apiClient.products.addToCart({ productId, quantity: 1 }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['product-cart'] });
      toast({ variant: 'success', title: 'Added to Cart', message: 'Product added to your bag.' });
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Cart Action',
        message: err instanceof ApiClientError ? err.message : 'Sign in as Customer to shop.',
      });
    },
  });

  const buyNowMutation = useMutation({
    mutationFn: (productId: string) => apiClient.products.buyNow({ productId, quantity: 1 }),
    onSuccess: (res) => {
      toast({
        variant: 'success',
        title: 'Order Confirmed',
        message: `Order ${res.data.orderCode} placed (${formatINR(res.data.totalAmount)}).`,
      });
      setInspectProduct(null);
    },
    onError: (err) => {
      toast({
        variant: 'error',
        title: 'Order Failed',
        message: err instanceof ApiClientError ? err.message : 'Unable to place order.',
      });
    },
  });

  const fallbackProducts: ProductDto[] = SHOWCASE_PRODUCTS.filter(
    (p) => selectedCategory === 'All' || p.category === selectedCategory,
  ).map((p) => ({
    id: p.id,
    salonId: null,
    name: p.name,
    brand: 'StyleHub Apothecary',
    category: p.category,
    description: p.tagline,
    price: Number(p.price.replace(/[^\d.]/g, '')) || 850,
    volume: p.volume,
    stock: 15,
    image: p.image,
    rating: 4.8,
    reviewCount: 24,
    suitableHairTypes: ['MEDIUM'],
    suitableHairstyles: [],
    isActive: true,
  }));

  const dbProducts = productsQuery.data ?? [];
  const visibleProducts = dbProducts.length > 0 ? dbProducts : fallbackProducts;
  const isLiveDb = dbProducts.length > 0;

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
                <span>StyleHub Apothecary · Grooming Formulations</span>
              </div>
              <h2 className="font-heading text-3xl font-semibold text-ink sm:text-5xl">
                Curated{' '}
                <span className="font-serif italic font-medium text-accent-ink">
                  Salon Formulations
                </span>
              </h2>
              <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                Partner salon waxes, cold-pressed oils, keratin cleansers, and curl creams — ask StyleHub AI Assistant to match your hair type.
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
                          {product.volume || product.brand}
                        </span>
                        <span className="font-heading text-lg font-semibold text-accent-ink">
                          {formatINR(product.price)}
                        </span>
                      </div>
                      <h3 className="font-heading text-xl font-semibold text-ink">
                        {product.name}
                      </h3>
                      <p className="line-clamp-2 text-sm leading-relaxed text-ink-muted">
                        {product.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-line pt-4 text-xs font-medium text-accent-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-champagne" />
                        View &amp; Order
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
                  {inspectProduct.volume && (
                    <Badge variant="outline">{inspectProduct.volume}</Badge>
                  )}
                </div>
                <DialogTitle className="pt-2 text-2xl">
                  {inspectProduct.name}
                </DialogTitle>
                <DialogDescription>{inspectProduct.brand}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <img
                  src={inspectProduct.image}
                  alt={inspectProduct.name}
                  className="h-52 w-full rounded-2xl object-cover"
                />

                <div className="flex items-center justify-between text-sm">
                  <span className="text-xl font-bold text-accent-ink">
                    {formatINR(inspectProduct.price)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                    <Star className="h-3.5 w-3.5 fill-champagne text-champagne" />
                    {inspectProduct.rating.toFixed(1)} · Stock: {inspectProduct.stock}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-ink-muted">
                  {inspectProduct.description}
                </p>

                {isLiveDb && user?.role === UserRole.CUSTOMER ? (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <Button
                      variant="outline"
                      disabled={inspectProduct.stock <= 0 || addToCartMutation.isPending}
                      onClick={() => addToCartMutation.mutate(inspectProduct.id)}
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Add to Cart
                    </Button>
                    <Button
                      disabled={inspectProduct.stock <= 0 || buyNowMutation.isPending}
                      onClick={() => buyNowMutation.mutate(inspectProduct.id)}
                    >
                      Buy Now
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <Link href="/ai-studio/assistant" className="flex-1">
                      <Button className="w-full" variant="outline">
                        Ask AI Assistant About This Product
                      </Button>
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setInspectProduct(null)}
                    >
                      Close
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
