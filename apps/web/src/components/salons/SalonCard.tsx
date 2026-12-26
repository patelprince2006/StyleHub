'use client';

import { SalonDto } from '@stylehub/shared';
import {
  CalendarCheck,
  Clock,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
} from 'lucide-react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';
import { cn, formatINR } from '@/lib/utils';
import { useAuth } from '@/providers/auth-provider';
import { useToast } from '@/providers/toast-provider';

interface SalonCardProps {
  salon: SalonDto;
  isSelected?: boolean;
  onMouseEnter?: () => void;
}

export function SalonCard({ salon, isSelected, onMouseEnter }: SalonCardProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const toggleFavMutation = useMutation({
    mutationFn: async () => {
      if (salon.isFavorite) {
        return apiClient.favorites.remove(salon.id);
      }
      return apiClient.favorites.add(salon.id);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['salons-discover'] });
      await queryClient.invalidateQueries({ queryKey: ['salons-nearby'] });
      await queryClient.invalidateQueries({ queryKey: ['favorites'] });
      toast({
        variant: 'info',
        title: salon.isFavorite ? 'Removed from favorites' : 'Saved to favorites',
        message: salon.name,
      });
    },
  });

  const isOpen = Boolean(salon.isCurrentlyOpen);

  return (
    <article
      onMouseEnter={onMouseEnter}
      className={cn(
        'group flex h-full transform-gpu flex-col overflow-hidden rounded-2xl border bg-surface shadow-[var(--card-shadow)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-champagne/60',
        isSelected ? 'border-champagne ring-1 ring-champagne/40' : 'border-line',
      )}
    >
      <div className="relative h-52 overflow-hidden bg-elevated">
        <img
          src={
            salon.coverImage ||
            'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80'
          }
          alt={salon.name}
          loading="lazy"
          className="h-full w-full transform-gpu object-cover transition-transform duration-500 will-change-transform group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08090D]/80 via-[#08090D]/20 to-transparent" />

        {/* Top Badges */}
        <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
          <Badge
            className={cn(
              'text-[11px]',
              isOpen
                ? 'border-emerald-500/40 bg-emerald-950/85 text-emerald-300'
                : 'border-rose-500/40 bg-rose-950/85 text-rose-200',
            )}
          >
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                isOpen ? 'bg-emerald-400' : 'bg-rose-400',
              )}
            />
            {salon.statusLabel || (isOpen ? 'Open Now' : 'Closed')}
          </Badge>

          <div className="flex items-center gap-1.5">
            {salon.distanceKm !== undefined && salon.distanceKm !== null && (
              <span className="rounded-full border border-white/15 bg-[#08090D]/85 px-2.5 py-1 text-[11px] font-semibold text-[#E8D4B0]">
                {salon.distanceKm} km
              </span>
            )}
            {user?.role === 'CUSTOMER' && (
              <button
                type="button"
                aria-label={salon.isFavorite ? 'Remove favorite' : 'Save salon'}
                onClick={(e) => {
                  e.preventDefault();
                  toggleFavMutation.mutate();
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-[#08090D]/80 text-white transition-colors hover:border-champagne"
              >
                <Heart
                  className={cn(
                    'h-4 w-4',
                    salon.isFavorite ? 'fill-rose-500 text-rose-500' : 'text-white',
                  )}
                />
              </button>
            )}
          </div>
        </div>

        {/* Bottom Image Overlay */}
        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E8D4B0]">
              <ShieldCheck className="h-3 w-3 text-[#C9A46A]" />
              {salon.category}
            </span>
            <h3 className="truncate font-heading text-lg font-semibold text-[#F8F7F4]">
              {salon.name}
            </h3>
          </div>
          <div className="flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-[#08090D]/85 px-2 py-1 text-xs font-semibold text-[#F8F7F4]">
            <Star className="h-3.5 w-3.5 fill-[#C9A46A] text-[#C9A46A]" />
            <span>
              {salon.averageRating > 0 ? salon.averageRating.toFixed(1) : 'New'}
            </span>
            <span className="text-[10px] text-[#A5A5AC]">
              ({salon.reviewCount})
            </span>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2.5">
          <p className="flex items-center gap-1.5 text-xs text-ink-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-champagne" />
            <span className="truncate">
              {salon.address}, {salon.city}
            </span>
          </p>
          <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
            {salon.description}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            {salon.startingPrice !== null && salon.startingPrice !== undefined && (
              <span className="rounded-lg border border-line bg-elevated px-2.5 py-1 font-semibold text-ink">
                From {formatINR(salon.startingPrice)}
              </span>
            )}
            {salon.nextAvailableSlot && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-700 dark:text-emerald-300">
                <Clock className="h-3 w-3" />
                Next slot {salon.nextAvailableSlot} IST
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 border-t border-line pt-4">
          <Link href={`/salons/${salon.id}`} className="flex-1">
            <Button variant="outline" size="sm" className="w-full max-sm:h-11 max-sm:px-2">
              View Details
            </Button>
          </Link>
          <Link href={`/book?salonId=${salon.id}`} className="flex-1">
            <Button size="sm" className="w-full max-sm:h-11 max-sm:px-2">
              <CalendarCheck className="h-3.5 w-3.5" />
              Book Now
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}
