'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { NewInProduct, NewInVariant } from './types';
import { NewInCard } from './components/NewInCard';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';

async function fetchNewInProducts(): Promise<NewInProduct[]> {
  try {
    const params = new URLSearchParams({
      sortBy: 'createdAt',
      sortOrder: 'desc',
      limit: '10',
      isActive: 'true',
    });
    const res = await fetch(`${API_BASE}/api/v1/products?${params}`, {
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((p: any) => {
      const variants = p.variants as NewInVariant[] | undefined;
      const variantPrices = (variants ?? [])
        .map((v) => v.price)
        .filter((price): price is number => typeof price === 'number' && price > 0);
      // Variant price wins when set; a variant price of 0 means "not priced yet".
      const displayPrice = variantPrices.length > 0 ? Math.min(...variantPrices) : p.price ?? 0;
      const firstVariant = variants?.[0];
      const variantOriginal = firstVariant?.discountPrice ?? firstVariant?.comparePrice ?? null;
      const hasVariantDiscount = typeof variantOriginal === 'number' && variantOriginal > displayPrice;

      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        price: displayPrice,
        originalPrice: hasVariantDiscount ? variantOriginal : p.originalPrice ?? undefined,
        image: p.thumbnail || p.images?.[0] || '',
        hoverImage: p.images?.[1] || p.images?.[0] || '',
        badge: p.isNew ? 'New' : p.isOnSale ? 'Sale' : undefined,
        colors: (p.selectedColors || [])?.map((c: string) => ({ name: c, hex: c })),
        patterns: (p.selectedPatterns || [])?.map((name: string) => ({ name })),
        category: p.category ?? null,
        variants,
      };
    });
  } catch {
    return [];
  }
}

export default function NewIn() {
  const [products, setProducts] = useState<NewInProduct[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchNewInProducts().then(setProducts);
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const cardWidth = card ? card.getBoundingClientRect().width : 280;
    const styles = window.getComputedStyle(el);
    const gap = parseFloat(styles.columnGap || styles.gap || '0') || 0;
    const amount = cardWidth + gap;
    el.scrollBy({ left: direction === 'left' ? -amount : amount, behavior: 'smooth' });
  };

  if (!products.length) return null;

  return (
    <section className="py-8 md:py-12 bg-[#F7F6F3] overflow-hidden">
      <div className="max-w-9xl px-4 sm:px-6 lg:px-8 mb-6">
        <h2 className="bound-regular text-xl md:text-2xl lg:text-3xl font-medium text-zinc-900 tracking-wide">
          New Arrival
        </h2>
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scroll('left')}
          aria-label="Scroll left"
          className="absolute left-2 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-300 bg-white/90 text-zinc-800 shadow-sm transition-colors hover:bg-white md:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scroll('right')}
          aria-label="Scroll right"
          className="absolute right-2 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-300 bg-white/90 text-zinc-800 shadow-sm transition-colors hover:bg-white md:inline-flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        <div
          ref={scrollRef}
          className="flex gap-1 overflow-x-auto scrollbar-hide scroll-smooth px-4 sm:px-6 lg:px-8 pb-4"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {products.map((product) => (
            <div key={product.id} className="flex-shrink-0 w-[48vw] sm:w-[45vw] md:w-[30vw] lg:w-[22vw] max-w-sm">
              <NewInCard product={product} priority={false} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
