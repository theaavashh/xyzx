'use client';

import { memo, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  slug?: string;
  category?: { id: string; name: string; slug: string } | null;
}

interface WomenItemsConfig {
  image: string;
  description: string;
  buttonTitle: string;
  buttonCta: string;
  filterType: 'gender' | 'category';
  filterValue: string;
}

const HERO_IMAGE ='/banner.png';

const DEFAULT_CONFIG: WomenItemsConfig = {
  image: HERO_IMAGE,
  description:
    "Discover women's pieces in modern silhouettes, refined fabrics, and easy-to-style shades. Made for everyday comfort, from casual weekends to evenings out.",
  buttonTitle: 'View all',
  buttonCta: '/products',
  filterType: 'gender',
  filterValue: 'Women',
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';

async function fetchConfig(): Promise<WomenItemsConfig | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/women-items`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

async function fetchProducts(config: WomenItemsConfig): Promise<Product[]> {
  try {
    const params = new URLSearchParams({
      sortBy: 'createdAt',
      sortOrder: 'desc',
      limit: '6',
      isActive: 'true',
    });
    if (config.filterType === 'category') {
      params.set('categoryId', config.filterValue);
    } else {
      params.set('gender', config.filterValue);
    }

    const res = await fetch(`${API_BASE}/api/v1/products?${params}`, {
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) return [];
    return json.data.map((p: any) => {
      const variants = Array.isArray(p.variants) ? p.variants : [];
      const variantPrices = variants
        .map((v: any) => v?.price)
        .filter((price: unknown): price is number => typeof price === 'number' && price > 0);
      const displayPrice = variantPrices.length > 0 ? Math.min(...variantPrices) : (typeof p.price === 'number' ? p.price : 0);

      const firstVariant = variants[0];
      const variantOriginal = firstVariant?.discountPrice ?? firstVariant?.comparePrice ?? null;
      const hasVariantDiscount = typeof variantOriginal === 'number' && variantOriginal > displayPrice;

      return {
        id: p.id,
        name: p.name,
        price: displayPrice,
        originalPrice: hasVariantDiscount ? variantOriginal : (p.originalPrice ?? undefined),
        image: p.thumbnail || p.images?.[0] || '',
        slug: p.slug,
        category: p.category ?? null,
      };
    });
  } catch {
    return [];
  }
}

function ProductCard({ product }: { product: Product }) {
  const href = product.category?.slug && product.slug
    ? `/products/${product.category.slug}/${product.slug}`
    : product.slug
      ? `/products/all/${product.slug}`
      : `/products/all/${product.id}`;

  return (
    <Link href={href} className="group block w-[230px] flex-shrink-0">
      <div className="relative aspect-[2/3] overflow-hidden bg-zinc-100">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            unoptimized
            sizes="230px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-zinc-200" />
        )}
      </div>
      <div className="mt-3">
        <h4 className="line-clamp-2 text-sm font-medium leading-5 text-zinc-800">{product.name}</h4>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-900">${product.price.toFixed(2)}</span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-xs text-zinc-400 line-through">
              ${product.originalPrice.toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function WomenItems() {
  const [config, setConfig] = useState<WomenItemsConfig>(DEFAULT_CONFIG);
  const [products, setProducts] = useState<Product[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const cfg = await fetchConfig();
      const activeConfig = cfg ?? DEFAULT_CONFIG;
      if (!active) return;
      setConfig(activeConfig);
      const items = await fetchProducts(activeConfig);
      if (active) setProducts(items);
    })();
    return () => {
      active = false;
    };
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
    <section className="w-full bg-white py-4 sm:py-6">
      <div className="mx-auto w-full max-w-9xl px-3 sm:px-4">
        <div className="bg-[#f6f6f6]">
          <div className="px-6 pt-10 sm:px-10 sm:pt-12 lg:px-12 lg:pt-12">
            <p className="max-w-[600px] text-base leading-[1.5] text-zinc-900">
              {DEFAULT_CONFIG.description}
            </p>
          </div>

          <div className="relative mt-10 min-w-0 px-6 pb-8 sm:px-10 lg:px-12">
            <button
              type="button"
              onClick={() => scroll('left')}
              aria-label="Scroll left"
              className="absolute left-1 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-300 bg-white/90 text-zinc-800 shadow-sm transition-colors hover:bg-white md:inline-flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scroll('right')}
              aria-label="Scroll right"
              className="absolute right-1 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-zinc-300 bg-white/90 text-zinc-800 shadow-sm transition-colors hover:bg-white md:inline-flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div
              ref={scrollRef}
              className="flex gap-6 overflow-x-auto scroll-smooth pb-3"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default memo(WomenItems);
