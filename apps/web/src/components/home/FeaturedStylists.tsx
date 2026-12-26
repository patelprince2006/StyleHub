'use client';

import { ChevronDown, Star } from 'lucide-react';
import { useState } from 'react';
import { SHOWCASE_STYLISTS } from '@/data/showcase-data';
import { cn } from '@/lib/utils';

export function FeaturedStylists() {
  return (
    <section id="featured-stylists" className="border-t border-line bg-canvas py-16 sm:py-24">
      <div className="home-wrap">
        <span className="section-label">Meet the stylists</span>
        <h2 className="section-title mb-9 mt-3">Featured stylist portfolios</h2>
        <div className="grid items-start gap-5 md:grid-cols-3">
          {SHOWCASE_STYLISTS.map((stylist) => (
            <StylistCard key={stylist.id} stylist={stylist} />
          ))}
        </div>
      </div>
    </section>
  );
}

function StylistCard({ stylist }: { stylist: (typeof SHOWCASE_STYLISTS)[number] }) {
  const [workIndex, setWorkIndex] = useState(0);
  const work = stylist.portfolio[workIndex];

  return (
    <details className="group min-w-0 bg-surface">
      <summary className="relative block aspect-[4/5] cursor-pointer list-none overflow-hidden">
        <img
          src={stylist.avatar} loading="lazy" alt=""
          className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-500 hover:scale-105"
        />
        <span className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2 bg-surface p-4">
          <span>
            <span className="block text-xs text-accent-ink">{stylist.role}</span>
            <strong className="mt-1 block uppercase">{stylist.name}</strong>
          </span>
          <ChevronDown className="shrink-0 group-open:rotate-180" />
        </span>
      </summary>
      <div className="space-y-4 p-5 text-sm">
        <div className="flex items-center gap-2 font-bold">
          <Star className="shrink-0 fill-champagne text-champagne" size={14} />
          {stylist.rating.toFixed(2)} · {stylist.experienceYears} years · {stylist.salonName}
        </div>
        <p>{stylist.specialization}</p>
        <p className="leading-relaxed text-ink-muted">{stylist.bio}</p>
        {work && (
          <>
            <img className="aspect-square w-full object-cover" src={work.image} loading="lazy" alt={work.title} />
            <p>{work.title}</p>
            <div className="grid grid-cols-3 gap-3">
              {stylist.portfolio.map((item, index) => (
                <button key={item.title} type="button" aria-pressed={index === workIndex}
                  onClick={() => setWorkIndex(index)}
                  className={cn('aspect-square', index === workIndex && 'ring-2 ring-champagne')}>
                  <img src={item.image} loading="lazy" alt={item.title} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </details>
  );
}
